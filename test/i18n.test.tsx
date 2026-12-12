// G'MIC in the interface's language (Safelight 3.2.11, #326). Its text is keyed
// by the English: its views read it through api.i18n, and what it registers
// (Preferences ▸ G'MIC, the store's window and top-bar button, the export
// step) Safelight translates under the same keys. Every locale file translates
// every key the extension shows; en.json holds only the English plural forms.
// G'MIC's own words (filter, category and setting names, its messages) and the
// gmic command stay as G'MIC and the command line give them.

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ComponentType } from "react";
import manifest from "../safelight.json";
import { activate } from "../src/index";
import { CURVE_CHANNELS } from "../src/interactive/models";
import { STORE_ID, shared } from "../src/state";
import { INSTALLED, type Item } from "../src/stack";
import { fakeApi, type Message, type Rig } from "./support/fake-api";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = join(ROOT, "locales");
const TRANSLATIONS = manifest.languages.available.filter((code) => code !== "en");
const locale = (code: string): Record<string, Message> => JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));

const placeholders = (message: Message) => {
  const texts = typeof message === "string" ? [message] : Object.values(message).filter((t) => t !== undefined);
  return [...new Set(texts.flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].sort();
};

/** Every t("…") literal in the source, so a state no render below reaches (an
 *  error, another platform's set-up steps) is still checked. */
function sourceKeys(dir = join(ROOT, "src")): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceKeys(path);
    if (!/\.tsx?$/.test(entry.name) || entry.name.endsWith(".d.ts")) return [];
    return [...readFileSync(path, "utf8").matchAll(/\bt\(("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]) as string);
  });
}

const FILE = [
  "#@gui <b>Colors</b>",
  "#@gui Curves:fx_curves_interactive,fx_curves_interactive_preview",
  '#@gui :Color Space=choice("RGB","CMY","CMYK","HSI","HSL","HSV","Lab","Lch","YCbCr")',
  '#@gui :Output Preset as a HaldCLUT Layer=_choice("Disable","Lowres CLUT","Highres CLUT")',
  "#@gui :_=value(0)",
  "#@gui :_=value(0,0,100,100)",
  "#@gui Colorize [Interactive]:fx_colorize_interactive,fx_colorize_interactive_preview",
  '#@gui :Input Type=_choice("B&W Photograph","Lineart")',
  '#@gui :View Resolution=_choice{1,"Small (Faster)","Medium"}',
  "#@gui Color Mask [Interactive]:fx_mask_color,gui_no_preview",
  "#@gui _<b>Deformations</b>",
  '#@gui Warp [Interactive]:fx_warp_interactive,fx_warp_interactive_preview(1)',
  '#@gui :Preview Precision=choice{1,"Coarsest (faster)","Coarse"}',
  "fx_curves_interactive : gui_check_x11_gdi32 0",
  "fx_colorize_interactive : skip \"${4=}\" gui_check_x11_gdi32 0",
  "fx_mask_color : gui_check_x11_gdi32 0",
  "fx_warp_interactive : gui_check_x11_gdi32 0",
].join("\n");
const KEPT = { token: "t1", path: "C:\\gmic\\gmic.exe", name: "gmic.exe" };
const ITEMS: Item[] = [
  { id: "c", kind: "filter", name: "Curves", command: "fx_curves_interactive" },
  { id: "z", kind: "filter", name: "Colorize [Interactive]", command: "fx_colorize_interactive" },
  { id: "w", kind: "filter", name: "Warp [Interactive]", command: "fx_warp_interactive" },
  { id: "s", kind: "script", name: "Glow", source: "#@gui : Radius = float(2,0,10)\nblur $1" },
];

afterEach(cleanup);

function start(options?: Parameters<typeof fakeApi>[0], installed: Item[] = ITEMS, program = true): Rig {
  const rig = fakeApi(options);
  if (program) rig.kept.push(KEPT);
  rig.answer = (call) => (call.args.includes("_safelight_catalogue") ? { files: { "filters.gmic": new TextEncoder().encode(FILE) } } : {});
  rig.settings.set(INSTALLED, installed);
  activate(rig.api);
  return rig;
}

const mount = (c: ComponentType) => render(React.createElement(c));
const component = (rig: Rig, id: string) => [...rig.panels].reverse().find((p) => p.id === id)!.component;
const storeWindow = (rig: Rig) => rig.windows.find((w) => w.id === STORE_ID)!.component;

/** Every key G'MIC shows: what it registers, and what its views ask for in
 *  the states a render reaches, with the literals the rest hold. */
async function shownKeys(): Promise<Set<string>> {
  const keys = new Set<string>([manifest.name, ...sourceKeys(), ...CURVE_CHANNELS.flat()]);
  const rigs: Rig[] = [];

  const rig = start();
  rigs.push(rig);
  for (const s of rig.settingsSections) if (s.title) keys.add(s.title);
  for (const w of rig.windows) keys.add(w.title);
  for (const b of rig.buttons) keys.add(b.label);
  for (const p of rig.processors) {
    keys.add(p.label);
    // Safelight 3.2.11 translates a processor's settings fields too.
    for (const f of p.settings ?? []) {
      keys.add(f.label);
      if (f.hint) keys.add(f.hint);
    }
  }
  mount(rig.settingsSections[0].component!);
  await screen.findByRole("combobox", { name: "Preview size" });
  cleanup();
  for (const tab of ["filters", "scripts", "installed"] as const) {
    shared().setState({ storeTab: tab });
    mount(storeWindow(rig));
    await screen.findAllByRole("tab");
    cleanup();
  }
  for (const item of ITEMS) {
    mount(component(rig, `gmic.f.${item.id}`));
    cleanup();
  }

  const unset = start(undefined, [], false);
  rigs.push(unset);
  mount(storeWindow(unset));
  await screen.findByText(/Set it up once/);

  for (const r of rigs) for (const k of r.asked) keys.add(k);
  return keys;
}

describe("G'MIC in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", async () => {
    const keys = [...(await shownKeys())].sort();
    expect(keys).toContain("1024 px at most (fastest)");
    for (const code of TRANSLATIONS) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
    const en = locale("en");
    expect(Object.keys(en).filter((k) => !keys.includes(k)), "en has unused").toEqual([]);
    for (const [k, message] of Object.entries(en)) {
      expect(typeof message, `en ${k} is a plural message`).toBe("object");
      expect(placeholders(message), `en ${k}`).toEqual(placeholders(k));
    }
  });

  it("shows the store in the language in use, and keeps G'MIC's own filter names", async () => {
    const de = locale("de");
    const rig = start({ language: "de", messages: de });
    shared().setState({ storeTab: "filters" });
    mount(storeWindow(rig));
    expect(await screen.findByRole("tab", { name: "Filter" })).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Curves entfernen" })).toBeTruthy();
    expect(screen.getByText("4 Filter")).toBeTruthy();
  });

  it("labels a curve's channels in the language in use, and keeps Undo's step names in English", async () => {
    const fr = locale("fr");
    const rig = start({ language: "fr", messages: fr });
    rig.develop.getState().setDynParams({ "gmic.f.c": { on: true, values: {} } });
    mount(component(rig, "gmic.f.c"));
    expect(await screen.findByRole("tab", { name: fr.Red as string })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Courbe Rouge" })).toBeTruthy();
    const editor = rig.curveEditors.get("Courbe Rouge");
    expect(editor).toBeTruthy();
    editor!.onReset?.();
    expect(rig.commits).toEqual(["G'MIC: Curves: red curve reset"]);
  });
});
