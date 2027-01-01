// The engine against a real gmic program, through a stand-in for core's
// api.programs runner: a fresh folder, the files written, no shell, the named
// outputs read back. Skipped unless GMIC_EXE names the program:
//   GMIC_EXE=C:\path\to\gmic.exe npx vitest run test/real-gmic.test.ts
// Downloading the filter list (gmic update) needs the internet once.

import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findFilter } from "../src/gmic/catalogue";
import { NeedsUpdateError, createEngine, pngBitDepth, type Programs } from "../src/gmic/engine";
import { defaultsOf } from "../src/gmic/params";
import { filterJob, scriptJob, stepJobs } from "../src/jobs";
import { fromRgba } from "../src/gmic/cimg";
import { composite } from "../src/preview";
import { gmicVars, type Job } from "../src/gmic/script";
import type { ProgramRunOptions, ProgramRunResult } from "../src/safelight";

const EXE = process.env.GMIC_EXE ?? "";

function realPrograms(exe: string): Programs {
  return {
    list: async () => [{ token: "real", path: exe, name: "gmic" }],
    run: (_token, args, options: ProgramRunOptions = {}) =>
      new Promise<ProgramRunResult>((resolve, reject) => {
        const dir = mkdtempSync(join(tmpdir(), "gmic-test-"));
        for (const [name, bytes] of Object.entries(options.files ?? {})) writeFileSync(join(dir, name), bytes);
        const child = spawn(exe, args, { cwd: dir, shell: false, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
        let stdout = "";
        let stderr = "";
        child.stdout.on("data", (c: Buffer) => (stdout += c.toString("utf8")));
        child.stderr.on("data", (c: Buffer) => (stderr += c.toString("utf8")));
        child.once("error", reject);
        child.once("close", (code) => {
          const files: Record<string, Uint8Array> = {};
          for (const name of readdirSync(dir)) {
            const wanted = (options.outputs ?? []).some((o) => (o.endsWith("*") ? name.startsWith(o.slice(0, -1)) : name === o));
            if (wanted) files[name] = new Uint8Array(readFileSync(join(dir, name)));
          }
          rmSync(dir, { recursive: true, force: true });
          resolve({ exitCode: code, killed: null, stdout, stderr, files });
        });
      }),
  };
}

/** A test photo as Safelight renders one: a PNG, made by gmic itself. */
async function photo(programs: Programs, bits: 8 | 16): Promise<Uint8Array> {
  const scale = bits === 16 ? ["mul", "257"] : [];
  const r = await programs.run("real", ["-v", "0", "sp", "lena,256", ...scale, "o", `p.png,${bits}`], { outputs: ["p.png"] });
  const png = r.files["p.png"];
  if (!png) throw new Error(`gmic made no test photo: ${r.stderr}`);
  return png;
}

/** The mean of a PNG's values on 0–255, worked out by gmic. */
async function mean(programs: Programs, png: Uint8Array): Promise<number> {
  const r = await programs.run("real", ["-v", "0", "a.png", "div", "257", "e", "{ia}"], { files: { "a.png": png } });
  const value = Number(r.stderr.trim());
  if (!Number.isFinite(value) || r.stderr.trim() === "") throw new Error(`gmic gave no mean: ${r.stderr}`);
  return value;
}

describe.skipIf(!EXE)("a real gmic", { timeout: 300_000 }, () => {
  const programs = realPrograms(EXE);
  const engine = createEngine(programs);

  it("reads its version", async () => {
    expect(await engine.version()).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("reads the filter list, downloading G'MIC's update first when it has none", async () => {
    let catalogue;
    try {
      catalogue = await engine.catalogue();
    } catch (e) {
      if (!(e instanceof NeedsUpdateError)) throw e;
      catalogue = await engine.update();
    }
    const count = catalogue.categories.reduce((n, c) => n + c.filters.length, 0);
    expect(count).toBeGreaterThan(1000);
    const empty = catalogue.categories.flatMap((c) => c.filters).filter((f) => f.params.length === 0);
    expect(empty.length / count).toBeLessThan(0.1);
    expect(catalogue.categories.some((c) => c.name.startsWith("Testing › "))).toBe(true);
    const unsharp = findFilter(catalogue, "fx_unsharp");
    expect(unsharp?.params.some((p) => p.kind === "float")).toBe(true);
  });

  it("runs a pipeline on a 16-bit photo and gives back a 16-bit photo of the same brightness", async () => {
    const input = await photo(programs, 16);
    expect(pngBitDepth(input)).toBe(16);
    const [out] = await engine.run(input, { kind: "line", line: "blur 2" });
    expect(pngBitDepth(out)).toBe(16);
    expect(Math.abs((await mean(programs, out)) - (await mean(programs, input)))).toBeLessThan(2);
  });

  it("scales an 8-bit photo up to 16 bits without darkening it", async () => {
    const input = await photo(programs, 8);
    const [out] = await engine.run(input, { kind: "line", line: "blur 1" });
    expect(pngBitDepth(out)).toBe(16);
    expect(await mean(programs, out)).toBeGreaterThan(50);
  });

  it("runs a GUI filter with its default settings", async () => {
    const catalogue = await engine.catalogue();
    const unsharp = findFilter(catalogue, "fx_unsharp")!;
    const [out] = await engine.run(await photo(programs, 16), filterJob(unsharp, defaultsOf(unsharp.params)));
    expect(pngBitDepth(out)).toBe(16);
  });

  it("runs a script with #@gui settings, and one that defines main", async () => {
    const input = await photo(programs, 16);
    const flat = "#@gui : Radius = float(3,0,20)\nblur $1\nsharpen 20";
    expect(await engine.run(input, scriptJob(flat, { Radius: 4 }))).toHaveLength(1);
    const defined = "#@gui : Gain = float(1.1,0,2)\nmain :\n  my_gain $1\n\nmy_gain :\n  mul $1";
    const [out] = await engine.run(input, scriptJob(defined, { Gain: 0.5 }));
    expect(await mean(programs, out)).toBeLessThan((await mean(programs, input)) * 0.6);
  });

  it("saves every image a job leaves", async () => {
    const out = await engine.run(await photo(programs, 16), { kind: "line", line: "+mirror x" });
    expect(out).toHaveLength(2);
  });

  it("fails with G'MIC's own message", async () => {
    await expect(engine.run(await photo(programs, 16), { kind: "line", line: "blurr 3" })).rejects.toThrow(/blurr/);
  });

  it("reads a command's help", async () => {
    expect((await engine.help("blur")).toLowerCase()).toContain("blur");
  });

  it("runs a stack on float pixels: a filter with G'MIC-Qt's variables, then a script with its own main", async () => {
    const width = 64;
    const height = 32;
    const data = new Float32Array(width * height * 3);
    for (let i = 0; i < data.length; i++) data[i] = (i * 37) % 256;
    const catalogue = await engine.catalogue();
    const unsharp = findFilter(catalogue, "fx_unsharp")!;
    const jobs = [
      filterJob(unsharp, defaultsOf(unsharp.params)),
      { kind: "script" as const, source: ["main :", "  half", "half :", "  mul 0.5"].join("\n"), args: "" },
    ];
    const out = await engine.runStack({ width, height, channels: 3, data }, jobs, { vars: gmicVars(width, height, true) });
    expect([out.width, out.height, out.channels]).toEqual([width, height, 3]);
    const mean = out.data.reduce((a, b) => a + b, 0) / out.data.length;
    const inMean = data.reduce((a, b) => a + b, 0) / data.length;
    expect(mean).toBeGreaterThan(inMean * 0.35);
    expect(mean).toBeLessThan(inMean * 0.65);
    expect(Math.max(...out.data)).toBeLessThanOrEqual(255);
  });

  it("runs an interactive filter (Curves) through its editor job, opening no window", async () => {
    const catalogue = await engine.catalogue();
    const curves = catalogue.categories.flatMap((c) => c.filters).find((f) => f.command === "fx_curves_interactive")!;
    expect(curves.interactive).toBe(true);
    const interactive = catalogue.categories.flatMap((c) => c.filters).filter((f) => f.interactive).map((f) => f.command).sort();
    expect(interactive).toEqual(["fx_colorize_interactive", "fx_curves_interactive", "fx_extract_foreground", "fx_mask_color", "fx_morph_interactive", "fx_warp_interactive"]);
    const data = new Float32Array(16 * 16 * 3).fill(100);
    const [job] = stepJobs([{ id: "c", on: true, kind: "filter", name: curves.name, command: curves.command, values: {} }], catalogue);
    const out = await engine.runStack({ width: 16, height: 16, channels: 3, data }, [job], { vars: gmicVars(16, 16, true) });
    expect([out.width, out.height]).toEqual([16, 16]);
  });

  it("applies a Curves [Lab] filter, whose command reads settings only G'MIC-Qt's preview writes", async () => {
    const catalogue = await engine.catalogue();
    const filters = catalogue.categories.flatMap((c) => c.filters);
    const reading = filters.flatMap((f) => (f.settingsFile ? [`${f.command} ${f.settingsFile.row}`] : [])).sort();
    expect(reading).toEqual(["fx_apply_Labcurve 0", "fx_apply_Labcurve 1", "fx_apply_Labcurve 2", "fx_apply_RGBcurve 0", "fx_apply_RGBcurve 1", "fx_apply_RGBcurve 2", "fx_apply_YCbCrcurve 0", "fx_apply_YCbCrcurve 1", "fx_apply_YCbCrcurve 2"]);
    const a = filters.find((f) => f.name === "A-Color" && f.command === "fx_apply_Labcurve")!;
    const input = await photo(programs, 16);
    const [straight] = await engine.run(input, filterJob(a, defaultsOf(a.params)));
    const [shifted] = await engine.run(input, filterJob(a, { ...defaultsOf(a.params), "Starting Y": 60 }));
    expect(Math.abs((await mean(programs, shifted)) - (await mean(programs, straight)))).toBeGreaterThan(1);
  });

  it("hands back a result G'MIC resized", async () => {
    const data = new Float32Array(8 * 8 * 3).fill(100);
    const out = await engine.runStack({ width: 8, height: 8, channels: 3, data }, [{ kind: "line", line: "resize 12,12" }]);
    expect([out.width, out.height]).toEqual([12, 12]);
  });

  const codesOf = (width: number, height: number) => {
    const data = new Uint16Array(width * height * 4).map((_, i) => (i % 4 === 3 ? 65535 : (i * 7919) % 65536));
    return { data, width, height, max: 65535 };
  };

  it("hands 16-bit codes back exactly when a step changes nothing", async () => {
    const input = codesOf(256, 256);
    const out = await engine.runCodes(input, [{ kind: "line", line: "mul 1" }], { vars: gmicVars(256, 256) });
    expect([out.width, out.height]).toEqual([256, 256]);
    expect(out.data).toEqual(input.data);
  });

  it("gives codes the same picture as floats, for a frame larger than the photo and a see-through result of its size", async () => {
    const catalogue = await engine.catalogue();
    const polaroid = findFilter(catalogue, "fx_polaroid")!;
    const input = codesOf(300, 200);
    const planar = fromRgba(input.data, 300, 200, 255 / 65535);
    const basis = { rgba: Float32Array.from(input.data, (v) => v / 65535), width: 300, height: 200 };
    const jobs: Job[][] = [[filterJob(polaroid, defaultsOf(polaroid.params))], [{ kind: "line", line: "to_rgba sh 3 mul. 0.3 rm." }], [{ kind: "line", line: "to_gray" }]];
    for (const job of jobs) {
      const vars = { vars: gmicVars(300, 200) };
      const floats = composite(await engine.runStack(planar, job, vars), basis);
      const codes = await engine.runCodes(input, job, vars);
      expect([codes.width, codes.height]).toEqual([floats.width, floats.height]);
      let furthest = 0;
      for (let i = 0; i < codes.data.length; i++) furthest = Math.max(furthest, Math.abs(codes.data[i] - floats.rgba[i] * 65535));
      expect(furthest).toBeLessThanOrEqual(1);
    }
  });

  it("gives the size of a result too large to read back, without writing it", async () => {
    const big = engine.runCodes(codesOf(4, 4), [{ kind: "line", line: "r 16000,12000,1,3" }]);
    await expect(big).rejects.toMatchObject({ name: "TooLargeError", width: 16000, height: 12000 });
  }, 120_000);

  it("places a stack's error at the line of the person's script it came from", async () => {
    const data = new Float32Array(4 * 4 * 3).fill(100);
    const jobs: Job[] = [
      { kind: "line", line: "blur 1", name: "Blur" },
      { kind: "script", source: "#@gui : A = float(1,0,2)\nblur $1\n\nblurr 3", args: "1", name: "Glow", own: true },
    ];
    await expect(engine.runStack({ width: 4, height: 4, channels: 3, data }, jobs, { vars: gmicVars(4, 4, true) })).rejects.toThrow(/Error in Glow, line 4 \*\*\*.*blurr/);
  });
});
