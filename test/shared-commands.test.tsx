// Several of G'MIC's filters share a command, and some share a category as
// well: each is still its own filter, with its own settings.

import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { activate } from "../src/index";
import { STORE_ID } from "../src/state";
import { INSTALLED, installFilter, type Item, type Step } from "../src/stack";
import { filterOf, parseFilterFile } from "../src/gmic/catalogue";
import { stepJobs } from "../src/jobs";
import { fakeApi, type Rig } from "./support/fake-api";
import type { ComponentType } from "react";

const FILE = [
  "#@gui <b>Repair</b>",
  "#@gui Smooth [Anisotropic]:fx_smooth_anisotropic",
  "#@gui :Sharpness=float(0.7,0,2)",
  "#@gui :Anisotropy=float(0.3,0,1)",
  "#@gui Smooth [Thin Brush]:fx_smooth_anisotropic",
  "#@gui :Sharpness=float(0.9,0,2)",
  "#@gui :Anisotropy=float(0.64,0,1)",
  "#@gui _<b>Testing</b>",
  "#@gui <i>Ronounours</i>",
  "#@gui A-Color:fx_curves_lab",
  "#@gui :Amount=float(1,0,2)",
  "#@gui B-Color:fx_curves_lab",
  "#@gui :Amount=float(1,0,2)",
  "#@gui Pencil Portrait:fx_pencil",
].join("\n");

const catalogue = parseFilterFile(FILE);
const enc = (s: string) => new TextEncoder().encode(s);
const THIN: Item = { id: "t1", kind: "filter", name: "Smooth [Thin Brush]", command: "fx_smooth_anisotropic" };

let rig: Rig;
const mount = (c: ComponentType) => render(React.createElement(c));
const lastPanel = (id: string) => [...rig.panels].reverse().find((p) => p.id === id)!;
const rows = () => screen.getAllByRole("listitem").map((r) => r.textContent);

beforeEach(() => {
  rig = fakeApi();
  rig.kept.push({ token: "t1", path: "C:\\gmic\\gmic.exe", name: "gmic.exe" });
  rig.answer = (call) => (call.args.includes("_safelight_catalogue") ? { files: { "filters.gmic": enc(FILE) } } : {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function start(items: Item[]) {
  rig.settings.set(INSTALLED, items);
  activate(rig.api);
}

describe("filters that share a command", () => {
  it("each is found by its own name", () => {
    expect(filterOf(catalogue, THIN)?.params.map((p) => ("default" in p ? p.default : null))).toEqual([0.9, 0.64]);
    expect(filterOf(catalogue, { name: "Smooth [Anisotropic]", command: "fx_smooth_anisotropic" })?.name).toBe("Smooth [Anisotropic]");
  });

  it("an item whose filter G'MIC renamed still finds it by its command", () => {
    expect(filterOf(catalogue, { name: "Smooth [Old Name]", command: "fx_smooth_anisotropic" })?.name).toBe("Smooth [Anisotropic]");
  });

  it("installs each of them", () => {
    const [anisotropic, thin] = catalogue.categories[0].filters;
    let n = 0;
    const items = installFilter(installFilter([], anisotropic, () => `i${++n}`), thin, () => `i${++n}`);
    expect(items.map((i) => i.name)).toEqual(["Smooth [Anisotropic]", "Smooth [Thin Brush]"]);
  });

  it("runs with the installed filter's own settings", () => {
    const step: Step = { ...THIN, on: true, values: {} };
    expect(stepJobs([step], catalogue)).toEqual([expect.objectContaining({ kind: "line", line: "fx_smooth_anisotropic 0.9,0.64" })]);
  });

  it("the store marks only the installed one as installed", async () => {
    start([THIN]);
    mount(rig.windows.find((w) => w.id === STORE_ID)!.component);
    expect(await screen.findByRole("button", { name: "Remove Smooth [Thin Brush]" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Install Smooth [Anisotropic]" })).toBeTruthy();
  });

  it("the panel shows the installed filter's settings and defaults", async () => {
    start([THIN]);
    mount(lastPanel("gmic.f.t1").component);
    expect(((await screen.findByLabelText("Sharpness")) as HTMLInputElement).value).toBe("0.9");
    expect((screen.getByLabelText("Anisotropy") as HTMLInputElement).value).toBe("0.64");
  });

  it("the store's list keeps no stale rows between searches", async () => {
    const error = vi.spyOn(console, "error");
    start([]);
    mount(rig.windows.find((w) => w.id === STORE_ID)!.component);
    fireEvent.change(await screen.findByLabelText("Search filters"), { target: { value: "curves_lab" } });
    expect(rows()).toHaveLength(2);
    fireEvent.change(screen.getByLabelText("Search filters"), { target: { value: "pencil" } });
    expect(rows()).toEqual([expect.stringContaining("Pencil Portrait")]);
    fireEvent.change(screen.getByLabelText("Search filters"), { target: { value: "" } });
    expect(rows()).toHaveLength(5);
    expect(error.mock.calls.flat().join(" ")).not.toMatch(/same key/);
  });
});
