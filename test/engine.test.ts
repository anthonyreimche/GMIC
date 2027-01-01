import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { NeedsUpdateError, NotSetUpError, TooLargeError, createEngine, gmicError, pngBitDepth, type Programs } from "../src/gmic/engine";
import type { KeptProgram, ProgramRunOptions, ProgramRunResult } from "../src/safelight";
import { decodeCimg, encodeCimg } from "../src/gmic/cimg";
import { stackArgs, stackFile, type Job } from "../src/gmic/script";

const PROGRAM: KeptProgram = { token: "t1", path: "C:\\gmic\\gmic.exe", name: "gmic.exe" };
const fixture = readFileSync(join(__dirname, "fixtures", "filters.gmic"), "utf8");
const enc = (s: string) => new TextEncoder().encode(s);
const dec = (b: Uint8Array) => new TextDecoder().decode(b);

/** A PNG header with the given bit depth: signature, then the IHDR chunk. */
function png(bits: number): Uint8Array {
  const b = new Uint8Array(33);
  b.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82], 0);
  b[24] = bits;
  return b;
}

type Call = { token: string; args: string[]; options: ProgramRunOptions };

function fakePrograms(answer: (call: Call) => Partial<ProgramRunResult>, kept: KeptProgram[] = [PROGRAM]) {
  const calls: Call[] = [];
  const programs: Programs = {
    list: async () => kept,
    run: async (token, args, options = {}) => {
      const call = { token, args, options };
      calls.push(call);
      return { exitCode: 0, killed: null, stdout: "", stderr: "", files: {}, ...answer(call) };
    },
  };
  return { programs, calls };
}

describe("pngBitDepth", () => {
  it("reads the bit depth from the IHDR chunk", () => {
    expect(pngBitDepth(png(16))).toBe(16);
    expect(pngBitDepth(png(8))).toBe(8);
  });

  it("refuses bytes that aren't a PNG", () => {
    expect(() => pngBitDepth(enc("GIF89a............................"))).toThrow(/PNG/);
  });
});

describe("gmicError", () => {
  it("keeps G'MIC's own error lines, without terminal colours", () => {
    const stderr = "[gmic]./ Start G'MIC interpreter.\n\u001b[31m[gmic] *** Error in ./_safelight_job/ *** Unknown command 'blurr'.\u001b[0m\n";
    expect(gmicError({ exitCode: 1, killed: null, stdout: "", stderr, files: {} })).toBe(
      "G'MIC: *** Error in ./_safelight_job/ *** Unknown command 'blurr'.",
    );
  });

  it("says when the run was stopped", () => {
    expect(gmicError({ exitCode: null, killed: "timeout", stdout: "", stderr: "", files: {} })).toMatch(/took too long/);
  });
});

describe("createEngine", () => {
  it("runs a job from a command file on the input, and returns its images in order", async () => {
    const { programs, calls } = fakePrograms(() => ({
      files: { "out_000001.png": enc("b"), "out_000000.png": enc("a") },
    }));
    const engine = createEngine(programs);
    const out = await engine.run(png(16), { kind: "line", line: "blur 3" });
    expect(out.map(dec)).toEqual(["a", "b"]);
    const [call] = calls;
    expect(call.token).toBe("t1");
    expect(call.args).toEqual(["-v", "0", "-m", "job.gmic", "input.png", "_safelight_run", "-o", "out.png,16"]);
    expect(Object.keys(call.options.files ?? {}).sort()).toEqual(["input.png", "job.gmic"]);
    expect(dec(call.options.files!["job.gmic"])).toContain("div 257");
    expect(call.options.outputs).toEqual(["out.png", "out_*"]);
  });

  it("scales only 16-bit input", async () => {
    const { programs, calls } = fakePrograms(() => ({ files: { "out.png": enc("x") } }));
    await createEngine(programs).run(png(8), { kind: "line", line: "blur 3" });
    expect(dec(calls[0].options.files!["job.gmic"])).not.toContain("div 257");
  });

  it("passes the signal and the output callback through", async () => {
    const { programs, calls } = fakePrograms(() => ({ files: { "out.png": enc("x") } }));
    const signal = new AbortController().signal;
    const onOutput = vi.fn();
    await createEngine(programs).run(png(16), { kind: "line", line: "blur 3" }, { signal, onOutput });
    expect(calls[0].options.signal).toBe(signal);
    expect(calls[0].options.onOutput).toBe(onOutput);
  });

  it("fails with G'MIC's message when it fails or writes nothing", async () => {
    const failing = fakePrograms(() => ({ exitCode: 1, stderr: "[gmic] *** Error *** Unknown command 'x'." }));
    await expect(createEngine(failing.programs).run(png(16), { kind: "line", line: "x" })).rejects.toThrow(/Unknown command 'x'/);
    const empty = fakePrograms(() => ({}));
    await expect(createEngine(empty.programs).run(png(16), { kind: "line", line: "rm" })).rejects.toThrow(/no image/);
  });

  it("says G'MIC isn't set up when no program is kept", async () => {
    const { programs } = fakePrograms(() => ({}), []);
    await expect(createEngine(programs).run(png(16), { kind: "line", line: "blur 3" })).rejects.toBeInstanceOf(NotSetUpError);
  });

  it("reads the filter list once per program", async () => {
    const { programs, calls } = fakePrograms(() => ({ files: { "filters.gmic": enc(fixture) } }));
    const engine = createEngine(programs);
    const catalogue = await engine.catalogue();
    await engine.catalogue();
    expect(catalogue.categories.map((c) => c.name)).toEqual(["Details", "Artistic", "Artistic › Frames", "Corvo"]);
    expect(calls).toHaveLength(1);
    expect(calls[0].args).toEqual(["-v", "0", "-m", "catalogue.gmic", "_safelight_catalogue"]);
    expect(calls[0].options.outputs).toEqual(["filters.gmic"]);
  });

  it("asks for G'MIC's update when it has no filter definitions yet", async () => {
    const { programs } = fakePrograms(() => ({}));
    await expect(createEngine(programs).catalogue()).rejects.toBeInstanceOf(NeedsUpdateError);
  });

  it("updates, then reads the list again", async () => {
    let updated = false;
    const { programs, calls } = fakePrograms((call) => {
      if (call.args.includes("update")) {
        updated = true;
        return {};
      }
      return updated ? { files: { "filters.gmic": enc(fixture) } } : {};
    });
    const engine = createEngine(programs);
    await expect(engine.catalogue()).rejects.toBeInstanceOf(NeedsUpdateError);
    const catalogue = await engine.update();
    expect(calls[1].args).toEqual(["-v", "0", "update"]);
    expect(catalogue.categories).toHaveLength(4);
  });

  it("reads the version and a command's help", async () => {
    const { programs } = fakePrograms((call) =>
      call.args[0] === "version"
        ? { stdout: "\n  G'MIC-4.0.7\n  GREYC's Magic for Image Computing\n" }
        : { stdout: "\u001b[1m  blur:\u001b[0m\n    Blur selected images.\n" },
    );
    const engine = createEngine(programs);
    expect(await engine.version()).toBe("4.0.7");
    expect(await engine.help("blur")).toBe("  blur:\n    Blur selected images.");
  });
});

describe("runStack", () => {
  it("sends the image as a float CImg with the stack's command file, and reads back the first result", async () => {
    const out = encodeCimg({ width: 1, height: 1, channels: 3, data: new Float32Array([255, 0, 127.5]) });
    const { programs, calls } = fakePrograms(() => ({ files: { "out.cimg": out } }));
    const engine = createEngine(programs);
    const input = { width: 1, height: 1, channels: 3, data: new Float32Array([1, 2, 3]) };
    const result = await engine.runStack(input, [{ kind: "line", line: "blur 1" }], { vars: { _host: "safelight" } });
    expect(calls[0].args).toEqual(stackArgs());
    expect(calls[0].options.outputs).toEqual(["out.cimg"]);
    expect(decodeCimg(calls[0].options.files!["input.cimg"])[0]).toEqual(input);
    const file = dec(calls[0].options.files!["job.gmic"]);
    expect(file).toContain("_host=safelight");
    expect(file).toContain("_sl_step_1 :\n  blur 1");
    expect(result).toEqual({ width: 1, height: 1, channels: 3, data: new Float32Array([255, 0, 127.5]) });
  });

  it("places an error in a script at the script's own line, by its panel's name", async () => {
    const stderr = (line: number, path: string) => `[gmic] *** Error in ./_safelight_stack/${path}/ (file 'job.gmic', line #${line}) *** Unknown command or filename 'nonsense'.\n`;
    const jobs: Job[] = [
      { kind: "line", line: "blur 1", name: "Blur" },
      { kind: "script", source: "#@gui : A = float(1,0,2)\nblur $1\nnonsense", args: "1", name: "Glow", own: true },
      { kind: "script", source: "foo :\n  nonsense\nmain :\n  foo", args: "", name: "Defs", own: true },
    ];
    const input = { width: 1, height: 1, channels: 3, data: new Float32Array(3) };
    const run = async (line: number, path: string) => {
      const { programs, calls } = fakePrograms(() => ({ exitCode: 127, stderr: stderr(line, path) }));
      const error = await createEngine(programs).runStack(input, jobs).catch((e: Error) => e);
      return { message: (error as Error).message, file: dec(calls[0].options.files!["job.gmic"]).split("\n") };
    };
    const { file } = await run(1, "_sl_step_2");
    expect((await run(file.indexOf("  nonsense") + 1, "_sl_step_2")).message).toBe("G'MIC: *** Error in Glow, line 3 *** Unknown command or filename 'nonsense'.");
    expect((await run(file.lastIndexOf("  nonsense") + 1, "_sl_main_3/foo")).message).toBe("G'MIC: *** Error in Defs, line 2 *** Unknown command or filename 'nonsense'.");
    expect((await run(file.indexOf("  blur 1") + 1, "_sl_step_1")).message).toBe("G'MIC: *** Error in Blur *** Unknown command or filename 'nonsense'.");
  });

  it("says so when G'MIC leaves nothing", async () => {
    const { programs } = fakePrograms(() => ({}));
    const input = { width: 1, height: 1, channels: 3, data: new Float32Array(3) };
    await expect(createEngine(programs).runStack(input, [{ kind: "line", line: "rm" }])).rejects.toThrow(/no image/);
  });

  it("passes the signal on, and a cancelled run rejects as an abort", async () => {
    const { programs, calls } = fakePrograms(() => ({ killed: "cancelled", exitCode: null }));
    const signal = new AbortController().signal;
    const input = { width: 1, height: 1, channels: 3, data: new Float32Array(3) };
    await expect(createEngine(programs).runStack(input, [{ kind: "line", line: "blur 1" }], { signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(calls[0].options.signal).toBe(signal);
  });
});

/** A gmic image file of `channels` planes of 16-bit codes. */
function codesFile(width: number, height: number, channels: number, codes: number[], type = "uint16"): Uint8Array {
  const head = enc(`1 ${type} little_endian\n${width} ${height} 1 ${channels}\n`);
  const out = new Uint8Array(head.length + codes.length * 2);
  out.set(head);
  codes.forEach((v, i) => new DataView(out.buffer).setUint16(head.length + i * 2, v, true));
  return out;
}

describe("runCodes", () => {
  const blur: Job[] = [{ kind: "line", line: "blur 1", name: "Blur" }];
  // Two pixels of RGBA codes.
  const input = { data: new Uint16Array([65535, 0, 257, 65535, 300, 40000, 1, 65535]), width: 2, height: 1, max: 65535 };

  it("sends the codes as 16-bit planes, without alpha, and hands back RGBA codes", async () => {
    const { programs, calls } = fakePrograms(() => ({ files: { "out.cimg": codesFile(1, 2, 3, [1, 2, 300, 400, 65535, 65534]) } }));
    const out = await createEngine(programs).runCodes(input, blur, { vars: { _host: "safelight" } });
    expect(calls[0].args).toEqual(stackArgs("codes"));
    expect(calls[0].options.files!["input.cimg"]).toEqual(codesFile(2, 1, 3, [65535, 300, 0, 40000, 257, 1]));
    expect(dec(calls[0].options.files!["job.gmic"])).toBe(stackFile(blur, { _host: "safelight" }, "codes"));
    expect(out).toEqual({ width: 1, height: 2, data: new Uint16Array([1, 300, 65535, 65535, 2, 400, 65534, 65535]) });
  });

  it("widens codes of a smaller range", async () => {
    const { programs, calls } = fakePrograms(() => ({ files: { "out.cimg": codesFile(1, 1, 1, [500]) } }));
    const out = await createEngine(programs).runCodes({ data: new Uint8ClampedArray([255, 1, 0, 255]), width: 1, height: 1, max: 255 }, blur);
    expect(calls[0].options.files!["input.cimg"]).toEqual(codesFile(1, 1, 3, [65535, 257, 0]));
    expect([...out.data]).toEqual([500, 500, 500, 65535]);
  });

  it("lays a see-through result of the photo's size over the photo", async () => {
    const { programs } = fakePrograms(() => ({ files: { "out.cimg": codesFile(2, 1, 4, [1000, 1000, 2000, 2000, 3000, 3000, 0, 65535]) } }));
    const out = await createEngine(programs).runCodes(input, blur);
    expect([...out.data]).toEqual([65535, 0, 257, 65535, 1000, 2000, 3000, 65535]);
  });

  it("says what size a result too large to read back came out at", async () => {
    const { programs, calls } = fakePrograms(() => ({
      files: { "too-large.cimg": encodeCimg({ width: 2, height: 1, channels: 1, data: new Float32Array([15499, 14249]) }) },
    }));
    const error = await createEngine(programs).runCodes(input, blur).catch((e: unknown) => e);
    expect(calls[0].options.outputs).toEqual(["out.cimg", "too-large.cimg"]);
    expect(error).toBeInstanceOf(TooLargeError);
    expect(error).toMatchObject({ width: 15499, height: 14249 });
  });

  it("places an error at the script's own line, and says so when G'MIC leaves nothing", async () => {
    const jobs: Job[] = [{ kind: "script", source: "blur 1\nnonsense", args: "", name: "Glow", own: true }];
    const line = stackFile(jobs, {}, "codes").split("\n").indexOf("  nonsense") + 1;
    const { programs } = fakePrograms(() => ({ exitCode: 1, stderr: `[gmic] *** Error in ./_safelight_stack/_sl_step_1/ (file 'job.gmic', line #${line}) *** Unknown command 'nonsense'.\n` }));
    await expect(createEngine(programs).runCodes(input, jobs)).rejects.toThrow("G'MIC: *** Error in Glow, line 2 *** Unknown command 'nonsense'.");
    const nothing = fakePrograms(() => ({}));
    await expect(createEngine(nothing.programs).runCodes(input, blur)).rejects.toThrow(/no image/);
  });
});
