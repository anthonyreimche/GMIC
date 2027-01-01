import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import * as React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { activate } from "../src/index";
import { STORE_ID } from "../src/state";
import { INSTALLED, type Item } from "../src/stack";
import { stackArgs } from "../src/gmic/script";
import { encodeCimg } from "../src/gmic/cimg";
import { fakeApi, type ProgramCall, type Rig } from "./support/fake-api";
import type { ComponentType } from "react";
import type { DevelopParams, ProgramRunResult } from "../src/safelight";

const fixture = readFileSync(join(__dirname, "fixtures", "filters.gmic"), "utf8");
const enc = (s: string) => new TextEncoder().encode(s);
const KEPT = { token: "t1", path: "C:\\gmic\\gmic.exe", name: "gmic.exe" };
const UNSHARP: Item = { id: "u1", kind: "filter", name: "Sharpen [Unsharp Mask]", command: "fx_unsharp" };

let rig: Rig;

function onPlatform(platform: string) {
  window.safelightNative = { platform } as Window["safelightNative"];
}

function start(installed: Item[] = []) {
  if (installed.length) rig.settings.set(INSTALLED, installed);
  activate(rig.api);
}

const lastPanel = (id: string) => [...rig.panels].reverse().find((p) => p.id === id)!;
const mountComponent = (c: ComponentType) => render(React.createElement(c));
const mountPanel = (id: string) => mountComponent(lastPanel(id).component);
const mountStore = () => mountComponent(rig.windows.find((w) => w.id === STORE_ID)!.component);

beforeEach(() => {
  rig = fakeApi();
  onPlatform("win32");
  rig.answer = (call: ProgramCall): Partial<ProgramRunResult> => {
    if (call.args.includes("_safelight_catalogue")) return { files: { "filters.gmic": enc(fixture) } };
    if (call.args[0] === "version") return { stdout: "G'MIC 4.0.7" };
    if (call.args.includes("_safelight_stack")) return { files: { "out.cimg": encodeCimg({ width: 2, height: 1, channels: 3, data: new Float32Array(6).fill(255) }) } };
    return {};
  };
});
afterEach(cleanup);

describe("activate", () => {
  it("registers the preview stage, the export step, the thumbnail step, Preferences, the store, its top-bar button, the canvas layer and the command", () => {
    start();
    expect(rig.stages.map((s) => [s.id, s.viewOnly, s.phase])).toEqual([["gmic", true, "output-encode"]]);
    expect(rig.processors.map((p) => p.id)).toEqual(["gmic.export"]);
    expect(rig.finishers.map((f) => f.id)).toEqual(["gmic.thumbnail"]);
    expect(rig.settingsSections.map((s) => s.title)).toEqual(["G'MIC"]);
    expect(rig.panels).toEqual([]);
    expect(rig.windows.map((w) => [w.id, w.title, w.maximizable])).toEqual([[STORE_ID, "G'MIC store", true]]);
    expect(rig.buttons.map((b) => b.label)).toEqual(["G'MIC store"]);
    expect(rig.buttons[0].svg).toMatch(/^<svg /);
    expect(rig.slots.map((s) => s.slot)).toEqual(["develop-canvas-overlay"]);
    expect(rig.commands.map((c) => c.name)).toEqual(["gmic"]);
  });

  it("the top-bar button opens the store's window, and closes it again", () => {
    start();
    rig.buttons[0].onClick();
    expect(rig.openWindow).toBe(STORE_ID);
    rig.buttons[0].onClick();
    expect(rig.openWindow).toBeNull();
  });

  it("registers a Develop panel for each installed item, whose eye holds off its own key only", () => {
    start([UNSHARP, { id: "s1", kind: "script", name: "Glow", source: "blur 1" }]);
    expect(rig.panels.map((p) => p.id)).toEqual(["gmic.f.u1", "gmic.f.s1"]);
    expect(lastPanel("gmic.f.u1")).toMatchObject({ title: "Sharpen [Unsharp Mask]", ownsBag: ["gmic.f.u1"], defaultDock: { module: "develop", direction: "right" } });
    expect(rig.toggled).toEqual([]);
  });

  it("brings G'MIC 1.0's saved scripts in as installed scripts", () => {
    rig.settings.set("scripts", [{ id: "x", name: "Old", source: "blur 2" }]);
    start();
    expect((rig.settings.get(INSTALLED) as Item[]).map((i) => [i.kind, i.name])).toEqual([["script", "Old"]]);
    expect(rig.settings.get("scripts")).toBeNull();
  });
});

describe("the store", () => {
  it("walks through setting G'MIC up when there is no program", async () => {
    start();
    mountStore();
    fireEvent.click(await screen.findByRole("button", { name: "Find G'MIC" }));
    expect(rig.located).toEqual(["gmic"]);
    expect(await screen.findByRole("tab", { name: "Filters" })).toBeTruthy();
  });

  it("installs a filter as a Develop panel and opens it; Remove takes it away", async () => {
    rig.kept.push(KEPT);
    start();
    mountStore();
    expect(await screen.findByText("5 filters")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Search filters"), { target: { value: "unsharp" } });
    expect(screen.getByText("1 filter")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Install Sharpen [Unsharp Mask]" }));
    const [item] = rig.settings.get(INSTALLED) as Item[];
    expect(item).toMatchObject({ kind: "filter", command: "fx_unsharp" });
    expect(lastPanel(`gmic.f.${item.id}`).title).toBe("Sharpen [Unsharp Mask]");
    expect(rig.toggled).toEqual([`gmic.f.${item.id}`]);
    fireEvent.click(await screen.findByRole("button", { name: "Remove Sharpen [Unsharp Mask]" }));
    expect(rig.settings.get(INSTALLED)).toEqual([]);
    expect(rig.unregistered).toEqual([`gmic.f.${item.id}`]);
    expect(rig.toggled).toEqual([`gmic.f.${item.id}`, `gmic.f.${item.id}`]);
  });

  it("offers to download G'MIC's filters when it has none yet", async () => {
    rig.kept.push(KEPT);
    let updated = false;
    rig.answer = (call) => {
      if (call.args.includes("update")) {
        updated = true;
        return {};
      }
      if (call.args.includes("_safelight_catalogue")) return updated ? { files: { "filters.gmic": enc(fixture) } } : {};
      return {};
    };
    start();
    mountStore();
    fireEvent.click(await screen.findByRole("button", { name: "Download filters" }));
    expect(await screen.findByText("5 filters")).toBeTruthy();
  });

  it("orders the installed items, which is the order they apply in", async () => {
    rig.kept.push(KEPT);
    start([UNSHARP, { id: "s1", kind: "script", name: "Glow", source: "blur 1" }]);
    mountStore();
    fireEvent.click(await screen.findByRole("tab", { name: "Installed (2)" }));
    fireEvent.click(screen.getByRole("button", { name: "Move Sharpen [Unsharp Mask] down" }));
    expect((rig.settings.get(INSTALLED) as Item[]).map((i) => i.id)).toEqual(["s1", "u1"]);
  });

  it("drags an item down to just above the row it's dropped on", async () => {
    rig.kept.push(KEPT);
    const items: Item[] = ["A", "B", "C"].map((n) => ({ id: n, kind: "script", name: n, source: "blur 1" }));
    start(items);
    mountStore();
    fireEvent.click(await screen.findByRole("tab", { name: "Installed (3)" }));
    const rows = screen.getAllByRole("listitem");
    rows.forEach((row, i) => {
      row.getBoundingClientRect = () => ({ top: i * 20, height: 20, bottom: i * 20 + 20, left: 0, right: 100, width: 100, x: 0, y: i * 20, toJSON: () => ({}) }) as DOMRect;
    });
    const grip = rows[0].querySelector("span")!;
    grip.setPointerCapture = () => {};
    fireEvent.pointerDown(grip, { pointerId: 1 });
    fireEvent.pointerMove(grip, { pointerId: 1, clientY: 45 });
    fireEvent.pointerUp(grip, { pointerId: 1, clientY: 45 });
    expect((rig.settings.get(INSTALLED) as Item[]).map((i) => i.id)).toEqual(["B", "A", "C"]);
  });

  it("writes a new script, installed as a panel, and edits its source", async () => {
    rig.kept.push(KEPT);
    start();
    mountStore();
    fireEvent.click(await screen.findByRole("tab", { name: "Scripts" }));
    fireEvent.click(screen.getByRole("button", { name: "New script" }));
    const [script] = rig.settings.get(INSTALLED) as Item[];
    expect(script).toMatchObject({ kind: "script", name: "New script" });
    expect(lastPanel(`gmic.f.${script.id}`).title).toBe("New script");
    fireEvent.change(screen.getByLabelText("Script source"), { target: { value: "#@gui : Amount = int(4,1,9)\nblur $1" } });
    await waitFor(() => expect(screen.getByText(/Settings: Amount\./)).toBeTruthy());
    expect((rig.settings.get(INSTALLED) as { source: string }[])[0].source).toContain("blur $1");
  });

  it("explains scripts and the installed order in tooltips, not in the window", async () => {
    rig.kept.push(KEPT);
    start([{ id: "s1", kind: "script", name: "Glow", source: "blur 1" }]);
    mountStore();
    fireEvent.click(await screen.findByRole("tab", { name: "Scripts" }));
    expect(screen.getByLabelText("Script source").title).toBe("Changes show in Develop as you type.");
    expect(screen.queryByText(/as you type/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    const newScript = screen.getByRole("button", { name: "New script" });
    expect(newScript.title).toMatch(/^A script is G'MIC words run on the photo/);
    expect(newScript.title).not.toMatch(/G'MIC-Qt/);
    expect(screen.queryByText(/A script is G'MIC words/)).toBeNull();
    fireEvent.click(newScript);
    fireEvent.click(screen.getByRole("tab", { name: "Installed (1)" }));
    expect(screen.getByRole("list", { name: "Installed" }).title).toBe("They apply in this order, top first.");
    expect(screen.getByTitle("Drag to reorder")).toBeTruthy();
    expect(screen.queryByText(/Drag to reorder/)).toBeNull();
  });
});

describe("setting up G'MIC in Preferences", () => {
  const ZIP = "https://gmic.eu/get_file.php?file=windows/gmic_4.0.9_cli_win64.zip";
  const mountPrefs = () => {
    start();
    return mountComponent(rig.settingsSections[0].component!);
  };

  it("on Windows, downloads the newest command-line zip in the browser and says what to do with it", async () => {
    rig.downloadPage = '<a href="get_file.php?file=windows/gmic_4.0.9_cli_win64.zip">CLI</a>';
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    mountPrefs();
    fireEvent.click(await screen.findByRole("button", { name: "Download G'MIC" }));
    await waitFor(() => expect(open).toHaveBeenCalledWith(ZIP, "_blank", "noopener,noreferrer"));
    expect(screen.getByText(/Unzip it into a folder you keep/)).toBeTruthy();
    open.mockRestore();
  });

  it("on Windows, opens the download page when gmic.eu can't be read", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    mountPrefs();
    fireEvent.click(await screen.findByRole("button", { name: "Download G'MIC" }));
    await waitFor(() => expect(open).toHaveBeenCalledWith("https://gmic.eu/download.html", "_blank", "noopener,noreferrer"));
    open.mockRestore();
  });

  it("on macOS, gives the Homebrew command to copy", async () => {
    onPlatform("darwin");
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    mountPrefs();
    expect(((await screen.findByLabelText("Homebrew command")) as HTMLTextAreaElement).readOnly).toBe(true);
    expect(screen.getByDisplayValue("brew install gmic")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    expect(writeText).toHaveBeenCalledWith("brew install gmic");
  });

  it("on Linux, names the package to install", async () => {
    onPlatform("linux");
    mountPrefs();
    expect(await screen.findByText(/sudo apt install gmic/)).toBeTruthy();
  });

  it("shows the program and the filter count, and keeps the preview size", async () => {
    rig.kept.push(KEPT);
    mountPrefs();
    expect(await screen.findByText(/G'MIC 4\.0\.7 · C:\\gmic\\gmic\.exe/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Download filters" }));
    expect(await screen.findByText(/5 filters/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Preview size"), { target: { value: "1024" } });
    expect(rig.settings.get("previewSize")).toBe("1024");
  });

  it("leaves the filters off thumbnails when asked to", async () => {
    mountPrefs();
    const params = {} as DevelopParams;
    const paramBag = { "gmic.f.u1": { on: true, values: {} } };
    rig.settings.set("installed", [UNSHARP]);
    expect(rig.finishers[0].describe({ params, paramBag })).not.toBeNull();
    fireEvent.click(await screen.findByLabelText("Show filters on thumbnails"));
    expect(rig.finishers[0].describe({ params, paramBag })).toBeNull();
  });

  it("has thumbnails that failed tried again once a program is chosen or the filters are downloaded", async () => {
    onPlatform("linux");
    mountPrefs();
    fireEvent.click(await screen.findByRole("button", { name: "Find G'MIC" }));
    await waitFor(() => expect(rig.finishers).toHaveLength(2));
    fireEvent.click(await screen.findByRole("button", { name: /(Download|Update) filters/ }));
    await waitFor(() => expect(rig.finishers).toHaveLength(3));
  });
});

describe("a filter's panel", () => {
  beforeEach(() => rig.kept.push(KEPT));

  it("a script's Edit script… opens the store's window on that script", async () => {
    start([{ id: "s1", kind: "script", name: "Glow", source: "blur 1" }]);
    mountPanel("gmic.f.s1");
    fireEvent.click(await screen.findByRole("button", { name: "Edit script…" }));
    expect(rig.openWindow).toBe(STORE_ID);
    cleanup();
    mountStore();
    expect(((await screen.findByLabelText("Script name")) as HTMLInputElement).value).toBe("Glow");
  });

  it("narrows the store's filters to a category picked in its sidebar", async () => {
    start();
    mountStore();
    expect(await screen.findByText("5 filters")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Artistic" }));
    expect(screen.getByText("2 filters")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Filters" }));
    expect(screen.getByText("5 filters")).toBeTruthy();
  });

  it("shows the filter's settings at their defaults, off, with its preview note", async () => {
    start([UNSHARP]);
    mountPanel("gmic.f.u1");
    expect(((await screen.findByLabelText("Spatial Radius")) as HTMLInputElement).value).toBe("1.25");
    expect((screen.getByLabelText("On") as HTMLInputElement).checked).toBe(false);
    expect(screen.getByTitle(/judge it at 100 %/).textContent).toBe("100 %");
  });

  it("keeps the filter's notes in a tooltip, not printed in the panel", async () => {
    start([UNSHARP]);
    mountPanel("gmic.f.u1");
    expect((await screen.findByTitle(/Classic unsharp mask sharpening/)).textContent).toBe("Notes");
    expect(screen.queryByText(/Classic unsharp mask sharpening/)).toBeNull();
  });

  it("steps a slider in round numbers that keep its default, and shows its value snapped to them", async () => {
    start([UNSHARP]);
    rig.develop.setState({ paramBag: { "gmic.f.u1": { on: true, values: { "Spatial Radius": 1.23456 } } } });
    mountPanel("gmic.f.u1");
    const slider = (await screen.findByLabelText("Spatial Radius")) as HTMLInputElement;
    expect(slider.step).toBe("0.01");
    expect(slider.value).toBe("1.23");
    expect((screen.getByLabelText("Iterations") as HTMLInputElement).step).toBe("1");
  });

  it("heads each group of settings G'MIC titles, and moves a repeated setting on its own", async () => {
    const source = [
      "#@gui : sep = separator()",
      '#@gui : note = note{"<small><b>Starting parameters:</b></small>"}',
      "#@gui : Density = int(30,1,256)",
      "#@gui : sep = separator()",
      '#@gui : note = note{"<small><b>Ending parameters:</b></small>"}',
      "#@gui : Density = int(40,1,256)",
      "blur $1",
    ].join("\n");
    start([{ id: "b1", kind: "script", name: "Bokeh", source }]);
    mountPanel("gmic.f.b1");
    expect(await screen.findByText("Starting parameters")).toBeTruthy();
    expect(screen.getByText("Ending parameters")).toBeTruthy();
    const [first, second] = screen.getAllByLabelText("Density") as HTMLInputElement[];
    expect([first.value, second.value]).toEqual(["30", "40"]);
    fireEvent.change(second, { target: { value: "90" } });
    const values = (rig.develop.getState().paramBag["gmic.f.b1"] as { values: Record<string, number> }).values;
    expect(values).toEqual({ "Density#2": 90 });
    expect([first.value, second.value]).toEqual(["30", "90"]);
  });

  it("groups consecutive sliders tightly, as the core panels do", async () => {
    start([UNSHARP]);
    mountPanel("gmic.f.u1");
    const radius = await screen.findByLabelText("Spatial Radius");
    expect(radius.parentElement).toBe(screen.getByLabelText("Iterations").parentElement);
    expect(radius.parentElement!.dataset.gap).toBe("2");
  });

  it("edits a colour setting with the colour field, keeping its opacity and its hue through grey", async () => {
    const caption: Item = { id: "c1", kind: "filter", name: "Caption & Frame", command: "fx_caption" };
    start([caption]);
    mountPanel("gmic.f.c1");
    const field = (await screen.findByLabelText("Colour")) as HTMLInputElement;
    expect(field.value).toBe("30,100,50");
    expect(JSON.parse(field.dataset.pick!)).toEqual({ paramBag: {} });
    fireEvent.change(field, { target: { value: "120,100,50" } });
    const colour = () => (rig.develop.getState().paramBag["gmic.f.c1"] as { values: Record<string, unknown> }).values.Colour;
    expect(colour()).toEqual([0, 255, 0, 255]);
    fireEvent.change(field, { target: { value: "200,0,50" } });
    expect(colour()).toEqual([128, 128, 128, 255]);
    expect(field.value).toBe("200,0,50");
    fireEvent.blur(field);
    expect(rig.commits.at(-1)).toBe("G'MIC: Caption & Frame: colour");
  });

  it("a setting moved switches it on in the photo's bag, one undo step on release", async () => {
    start([UNSHARP]);
    mountPanel("gmic.f.u1");
    const slider = await screen.findByLabelText("Spatial Radius");
    fireEvent.change(slider, { target: { value: "3" } });
    expect(rig.develop.getState().paramBag["gmic.f.u1"]).toEqual({ on: true, values: { "Spatial Radius": 3 } });
    expect(rig.commits).toEqual([]);
    fireEvent.pointerUp(slider);
    expect(rig.commits).toEqual(["G'MIC: Sharpen [Unsharp Mask]: spatial radius"]);
    expect(rig.details).toEqual(["3"]);
  });

  it("switches off keeping its values; Reset turns it off at its defaults", async () => {
    start([UNSHARP]);
    rig.develop.setState({ paramBag: { "gmic.f.u1": { on: true, values: { "Spatial Radius": 5 } } } });
    mountPanel("gmic.f.u1");
    fireEvent.click(await screen.findByLabelText("On"));
    expect(rig.develop.getState().paramBag["gmic.f.u1"]).toEqual({ on: false, values: { "Spatial Radius": 5 } });
    expect(rig.commits.at(-1)).toBe("G'MIC: Sharpen [Unsharp Mask] off");
    act(() => lastPanel("gmic.f.u1").onReset!());
    expect(rig.develop.getState().paramBag["gmic.f.u1"]).toEqual({ on: false, values: {} });
    expect(rig.commits.at(-1)).toBe("G'MIC: Sharpen [Unsharp Mask] reset");
  });
});

describe("Develop's canvas", () => {
  beforeEach(() => rig.kept.push(KEPT));

  it("previews the switched-on items through the stage once the edit settles", async () => {
    start([UNSHARP]);
    rig.develop.setState({ paramBag: { "gmic.f.u1": { on: true, values: { "Spatial Radius": 2 } } } });
    mountComponent(rig.slots[0].component);
    await waitFor(() => expect(rig.viewValues.at(-1)).toEqual({ "gmic.mode": 1, "gmic.area": [0, 0, 1, 1], "gmic.place": [0, 0, 1, 1], "gmic.gmicOut": "r1", "gmic.gmicIn": "r1" }), { timeout: 3000 });
    const run = rig.calls.find((c) => c.args.includes("_safelight_stack"))!;
    expect(run.args).toEqual(stackArgs());
    expect(new TextDecoder().decode(run.options.files!["job.gmic"])).toContain("fx_unsharp 1,2,1,0");
    expect(rig.textures.map((t) => t.key)).toEqual(["gmicOut", "gmicIn"]);
    expect(rig.textures.map((t) => t.variant)).toEqual(["r1", "r1"]);
  });

  it("shows a loading bar along the photo's top while G'MIC works on the preview, gone with the result", async () => {
    let release!: () => void;
    const working = new Promise<void>((r) => (release = r));
    const answer = rig.answer;
    rig.answer = async (call) => {
      if (call.args.includes("_safelight_stack")) await working;
      return answer(call);
    };
    start([UNSHARP]);
    rig.develop.setState({ paramBag: { "gmic.f.u1": { on: true, values: {} } } });
    mountComponent(rig.slots[0].component);
    const bar = await screen.findByRole("progressbar", { name: "G'MIC is working on the preview" }, { timeout: 3000 });
    expect(bar.style.left).toBe("0px");
    expect(bar.style.width).toBe("200px");
    expect(screen.getByText("G'MIC").parentElement!.dataset.badge).toBe("");
    expect(rig.viewValues.some((v) => v !== null)).toBe(false);
    release();
    await waitFor(() => expect(screen.queryByRole("progressbar")).toBeNull(), { timeout: 3000 });
    expect(rig.viewValues.at(-1)).toMatchObject({ "gmic.mode": 1, "gmic.gmicOut": "r1" });
  });

  it("leaves a panel held off out of the preview", async () => {
    start([UNSHARP]);
    rig.develop.setState({ paramBag: { "gmic.f.u1": { on: true, values: {} } }, bypassedPanels: { "gmic.f.u1": true } });
    mountComponent(rig.slots[0].component);
    await new Promise((r) => setTimeout(r, 400));
    expect(rig.calls.some((c) => c.args.includes("_safelight_stack"))).toBe(false);
  });

  it("draws the touched panel's points as handles, and a drag sets the point", async () => {
    const caption: Item = { id: "c1", kind: "filter", name: "Caption & Frame", command: "fx_caption" };
    start([caption]);
    rig.develop.setState({ paramBag: { "gmic.f.c1": { on: true, values: {} } } });
    mountPanel("gmic.f.c1");
    fireEvent.pointerDown(await screen.findByLabelText("On"));
    cleanup();
    mountComponent(rig.slots[0].component);
    const handle = await screen.findByRole("slider", { name: "Caption & Frame: Position" });
    expect(handle.getAttribute("data-handle")).toBe("dot");
    expect([handle.getAttribute("cx"), handle.getAttribute("cy")]).toEqual(["100", "90"]);
    expect(handle.getAttribute("aria-valuetext")).toBe("50 %, 90 %");
    expect(handle.querySelector("title")?.textContent).toBe("Position");
    expect(handle.closest("div")!.innerHTML).not.toMatch(/rgba?\(|\bwhite\b/i);
    const root = handle.closest("div")!;
    root.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    Object.defineProperty(root, "offsetWidth", { value: 200 });
    Object.defineProperty(root, "offsetHeight", { value: 100 });
    handle.setPointerCapture = () => {};
    fireEvent.pointerDown(handle, { pointerId: 1 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 50, clientY: 25 });
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 50, clientY: 25 });
    expect((rig.develop.getState().paramBag["gmic.f.c1"] as { values: Record<string, unknown> }).values.Position).toEqual([25, 25]);
    expect(rig.commits.at(-1)).toBe("G'MIC: Caption & Frame: position");
  });
});

describe("small text", () => {
  const sources = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sources(join(dir, e.name)) : /\.tsx?$/.test(e.name) && e.name !== "safelight.d.ts" ? [join(dir, e.name)] : []));

  it("sets no type of its own: no inline font sizes anywhere in the interface", () => {
    for (const file of sources(join(__dirname, "..", "src"))) expect(readFileSync(file, "utf8"), file).not.toMatch(/fontSize\s*:\s*["'`]?\d/);
  });

  it("prints the store's counts and categories in the kit's muted text", async () => {
    rig.kept.push(KEPT);
    start();
    mountStore();
    expect((await screen.findByText("5 filters")).dataset.text).toBe("muted");
    expect(screen.getByText("Sharpen [Unsharp Mask]").dataset.text).toBe("primary");
  });

  it("prints a missing filter's message in the kit's muted text", async () => {
    rig.kept.push(KEPT);
    start([{ id: "x1", kind: "filter", name: "Gone", command: "fx_gone" }]);
    mountPanel("gmic.f.x1");
    expect((await screen.findByText(/has no "Gone" filter/)).dataset.text).toBe("muted");
  });

  it("numbers the set-up steps at the kit's small size, which grows with Larger text", async () => {
    onPlatform("linux");
    start();
    mountComponent(rig.settingsSections[0].component!);
    const step = await screen.findByText(/sudo apt install gmic/);
    expect((step.closest("ol") as HTMLElement).style.fontSize).toBe("var(--sl-text-sm)");
    expect((step.closest("ol") as HTMLElement).style.listStyleType).toBe("decimal");
  });
});

describe("panel layout", () => {
  it("pads a filter panel's content as the other panels do", async () => {
    rig.kept.push(KEPT);
    start([UNSHARP]);
    const { container } = mountPanel("gmic.f.u1");
    await screen.findByLabelText("Spatial Radius");
    expect((container.firstElementChild as HTMLElement).style.padding).toBe("12px");
  });

  it("lines the store's rail up on the left, its categories indented under Filters", async () => {
    rig.kept.push(KEPT);
    start();
    mountStore();
    await screen.findByText("5 filters");
    const filters = screen.getByRole("tab", { name: "Filters" });
    const artistic = screen.getByRole("button", { name: "Artistic" });
    expect(filters.style.justifyContent).toBe("flex-start");
    expect(artistic.style.justifyContent).toBe("flex-start");
    expect(artistic.style.paddingLeft).toBe("18px");
  });
});

describe("point and colour settings", () => {
  const CENTRE: Item = { id: "p1", kind: "script", name: "Spot", source: ["#@gui : Centre (%) = point(50,50)", "blur 1"].join("\n") };

  it("names the unit once, labels X and Y, and shows the point on its steps", async () => {
    rig.kept.push(KEPT);
    start([CENTRE]);
    rig.develop.setState({ paramBag: { "gmic.f.p1": { on: true, values: { "Centre (%)": [23.832970520835037, 31.19688884623451] } } } });
    mountPanel("gmic.f.p1");
    const x = (await screen.findByLabelText("Centre (%) x")) as HTMLInputElement;
    expect(screen.queryByText(/\(%\) \(%\)/)).toBeNull();
    expect(screen.getByText("Centre (%)")).toBeTruthy();
    expect(screen.getByText("X")).toBeTruthy();
    expect(screen.getByText("Y")).toBeTruthy();
    expect(x.value).toBe("23.83");
    expect((screen.getByLabelText("Centre (%) y") as HTMLInputElement).value).toBe("31.2");
  });

  it("still names the unit of a point whose name doesn't", async () => {
    rig.kept.push(KEPT);
    start([{ id: "c1", kind: "filter", name: "Caption & Frame", command: "fx_caption" }]);
    mountPanel("gmic.f.c1");
    expect(await screen.findByText("Position (%)")).toBeTruthy();
  });

  it("a handle dragged on the photo sets the point on its steps", async () => {
    rig.kept.push(KEPT);
    start([CENTRE]);
    rig.develop.setState({ paramBag: { "gmic.f.p1": { on: true, values: {} } } });
    mountPanel("gmic.f.p1");
    fireEvent.pointerDown(await screen.findByLabelText("On"));
    cleanup();
    mountComponent(rig.slots[0].component);
    const handle = await screen.findByRole("slider", { name: "Spot: Centre (%)" });
    const root = handle.closest("div")!;
    root.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    Object.defineProperty(root, "offsetWidth", { value: 200 });
    Object.defineProperty(root, "offsetHeight", { value: 100 });
    handle.setPointerCapture = () => {};
    fireEvent.pointerDown(handle, { pointerId: 1 });
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 47.665941, clientY: 31.19688884623451 });
    expect((rig.develop.getState().paramBag["gmic.f.p1"] as { values: Record<string, unknown> }).values["Centre (%)"]).toEqual([23.83, 31.2]);
  });

  it("labels a colour's opacity box", async () => {
    rig.kept.push(KEPT);
    start([{ id: "c1", kind: "filter", name: "Caption & Frame", command: "fx_caption" }]);
    mountPanel("gmic.f.c1");
    await screen.findByLabelText("Colour opacity");
    expect(screen.getByText("Opacity")).toBeTruthy();
  });
});
