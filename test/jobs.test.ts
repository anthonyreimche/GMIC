import { describe, expect, it } from "vitest";
import { needsWholePhoto, stepJobs, stepParams } from "../src/jobs";
import type { Catalogue } from "../src/gmic/catalogue";
import type { Step } from "../src/stack";

const catalogue: Catalogue = {
  version: "4.0.7",
  categories: [
    {
      name: "Details",
      filters: [
        {
          name: "Sharpen [Unsharp Mask]",
          category: "Details",
          command: "fx_unsharp",
          previewScale: "actual",
          params: [
            { kind: "float", name: "Radius", pos: 1, default: 1.25, min: 0, max: 20 },
            { kind: "point", name: "Centre", pos: 2, default: [50, 50] },
            { kind: "int", name: "Iterations", pos: 4, default: 1, min: 1, max: 10 },
          ],
        },
      ],
    },
  ],
};

const filter = (values: Step["values"], on = true): Step => ({ id: "f", on, kind: "filter", name: "Sharpen [Unsharp Mask]", command: "fx_unsharp", values });

describe("stepJobs", () => {
  it("runs the enabled steps only, each filter with its values and the defaults of the rest", () => {
    const steps: Step[] = [
      filter({ Radius: 3 }),
      filter({ Radius: 9 }, false),
      { id: "s", on: true, kind: "script", name: "Glow", source: "#@gui : Strength = float(2,0,10)\nblur $1", values: { Strength: 4 } },
    ];
    expect(stepJobs(steps, catalogue)).toEqual([
      { kind: "line", line: "fx_unsharp 3,50,50,1", name: "Sharpen [Unsharp Mask]" },
      { kind: "script", source: "#@gui : Strength = float(2,0,10)\nblur $1", args: "4", name: "Glow", own: true },
    ]);
  });

  it("ignores a stored value of the wrong kind, and values for settings the filter no longer has", () => {
    expect(stepJobs([filter({ Radius: "big", Gone: 4, Iterations: 3 })], catalogue)).toEqual([{ kind: "line", line: "fx_unsharp 1.25,50,50,3", name: "Sharpen [Unsharp Mask]" }]);
  });

  it("maps points from the frame to the window G'MIC is shown, for a zoomed preview", () => {
    const toWindow = ([x, y]: number[]) => [(x - 25) * 2, (y - 50) * 2];
    expect(stepJobs([filter({ Centre: [30, 60] })], catalogue, toWindow)).toEqual([{ kind: "line", line: "fx_unsharp 1.25,10,20,1", name: "Sharpen [Unsharp Mask]" }]);
  });

  it("gives settings that share a name their own values", () => {
    const source = "#@gui : Density = int(30,1,256)\n#@gui : Density = int(40,1,256)\nblur $1";
    const step: Step = { id: "s", on: true, kind: "script", name: "Two", source, values: { Density: 5, "Density#2": 9 } };
    expect(stepJobs([step], null)).toEqual([{ kind: "script", source, args: "5,9", name: "Two", own: true }]);
  });

  it("leaves a repeated setting nothing was stored for at its own default, not the first one's value", () => {
    const source = "#@gui : Density = int(30,1,256)\n#@gui : Density = int(40,1,256)\nblur $1";
    const step: Step = { id: "s", on: true, kind: "script", name: "Two", source, values: { Density: 5 } };
    expect(stepJobs([step], null)).toEqual([{ kind: "script", source, args: "5,40", name: "Two", own: true }]);
  });

  it("names a filter this G'MIC doesn't have", () => {
    const missing: Step = { id: "m", on: true, kind: "filter", name: "Gone Filter", command: "fx_gone", values: {} };
    expect(() => stepJobs([missing], catalogue)).toThrow(/Gone Filter/);
  });

  it("needs no filter list for scripts alone", () => {
    const script: Step = { id: "s", on: true, kind: "script", name: "S", source: "blur 1", values: {} };
    expect(stepJobs([script], null)).toEqual([{ kind: "script", source: "blur 1", args: "", name: "S", own: true }]);
    expect(() => stepJobs([filter({})], null)).toThrow(/filter list/);
  });
});

describe("stepParams", () => {
  it("are a filter's from the list, or a script's from its own lines", () => {
    expect(stepParams(filter({}), catalogue).map((p) => ("name" in p ? p.name : p.kind))).toEqual(["Radius", "Centre", "Iterations"]);
    const script: Step = { id: "s", on: true, kind: "script", name: "S", source: "#@gui : A = int(1,0,5)\nblur $1", values: {} };
    expect(stepParams(script, null).map((p) => ("name" in p ? p.name : p.kind))).toEqual(["A"]);
    expect(stepParams(filter({}), null)).toEqual([]);
  });
});

describe("interactive filters in a stack", () => {
  const interactive: Catalogue = {
    version: "4.0.7",
    categories: [
      {
        name: "Colors",
        filters: [
          { name: "Curves", category: "Colors", command: "fx_curves_interactive", preview: "fx_curves_interactive_preview", interactive: true, previewScale: "any", params: [{ kind: "fixed", name: "_", pos: 1, value: "0,0,100,100" }] },
          { name: "Color Mask", category: "Colors", command: "fx_mask_color", preview: null, interactive: true, previewScale: "any", params: [] },
        ],
      },
    ],
  };
  const step = (command: string, name: string): Step => ({ id: command, on: true, kind: "filter", name, command, values: {} });

  it("run what their editor drew, through Safelight's own command, never G'MIC's window", () => {
    const [job] = stepJobs([{ ...step("fx_curves_interactive", "Curves"), data: { curves: [[0, 100, 100, 0]] } }], interactive);
    expect(job.kind).toBe("script");
    if (job.kind !== "script") return;
    expect(job.source).toContain('_sl_curves 0,"\\"0,100,100,0,-1,0,0,100,100');
    expect(job.source).not.toContain("fx_curves_interactive");
    expect([job.name, job.own]).toEqual(["Curves", undefined]);
  });

  it("without one, say they need G'MIC's own window", () => {
    expect(() => stepJobs([step("fx_mask_color", "Color Mask")], interactive)).toThrow(/Color Mask.*G'MIC's own window/);
  });
});

describe("whether a stack's preview needs the whole photo", () => {
  const colours: Catalogue = {
    version: "4.0.7",
    categories: [
      {
        name: "Black & White",
        filters: [
          { name: "Colorize [Interactive]", category: "Black & White", command: "fx_colorize_interactive", preview: null, interactive: true, previewScale: "any", params: [] },
          { name: "Curves", category: "Colors", command: "fx_curves_interactive", preview: null, interactive: true, previewScale: "any", params: [] },
        ],
      },
    ],
  };
  const step = (command: string, name: string, on = true): Step => ({ id: command, on, kind: "filter", name, command, values: {} });

  it("does for an enabled Colorize, whose colours fill regions reaching past the view", () => {
    expect(needsWholePhoto([step("fx_colorize_interactive", "Colorize [Interactive]")], colours)).toBe(true);
  });

  it("doesn't for Colorize switched off, for other filters, or without the filter list", () => {
    expect(needsWholePhoto([step("fx_colorize_interactive", "Colorize [Interactive]", false)], colours)).toBe(false);
    expect(needsWholePhoto([step("fx_curves_interactive", "Curves")], colours)).toBe(false);
    expect(needsWholePhoto([step("fx_colorize_interactive", "Colorize [Interactive]")], null)).toBe(false);
  });
});

describe("filters whose command reads its settings from a file only G'MIC-Qt's preview writes", () => {
  const curve = (name: string, pos: number, def: number, min: number) => ({ kind: "int" as const, name, pos, default: def, min, max: 255 });
  const lab: Catalogue = {
    version: "4.0.7",
    categories: [
      {
        name: "Colors",
        filters: [
          {
            name: "A-Color",
            category: "Colors",
            command: "fx_apply_Labcurve",
            preview: "fx_apply_acurve_preview",
            previewScale: "any",
            settingsFile: { reader: "fx_apply_Labcurve_configfile", row: 1, empty: "(0,-1,128,-1,128,-1,128,-1,128,-1,128,255,1) r. 100%,3" },
            params: [
              curve("Starting Y", 1, 0, 0),
              ...[1, 2, 3, 4, 5].flatMap((i) => [curve(`X-Coord(${i})`, i * 2, -1, -1), curve(`Y-Coord(${i})`, i * 2 + 1, 128, 0)]),
              curve("Ending Y", 12, 255, 0),
              { kind: "float", name: "Curve Smoothness", pos: 13, default: 1, min: 0, max: 1 },
              { kind: "float", name: "Display Histogram", pos: 14, default: 0, min: 0, max: 100 },
              { kind: "choice", name: "Preview Type", pos: 15, default: 0, choices: ["Full", "Forward Horizontal"] },
            ],
          },
        ],
      },
    ],
  };

  it("hand the command its settings by standing in for that file, the filter's row filled and the others left straight", () => {
    const [job] = stepJobs([{ id: "a", on: true, kind: "filter", name: "A-Color", command: "fx_apply_Labcurve", values: { "Starting Y": 60 } }], lab);
    expect(job).toEqual({
      kind: "line",
      name: "A-Color",
      line: [
        'm "fx_apply_Labcurve_configfile : (0,-1,128,-1,128,-1,128,-1,128,-1,128,255,1) r. 100%,3 sh. 1,1,0,0 f. 60,-1,128,-1,128,-1,128,-1,128,-1,128,255,1 rm."',
        "fx_apply_Labcurve 60,-1,128,-1,128,-1,128,-1,128,-1,128,255,1,0,0",
      ].join("\n"),
    });
  });
});
