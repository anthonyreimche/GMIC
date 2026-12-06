//#region src/rt.ts
var e, t;
function n(n) {
	t = n, e = n.react;
}
//#endregion
//#region src/gmic/gui.ts
var r = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: "\"",
	apos: "'",
	nbsp: " "
};
function i(e) {
	return e.replace(/<[^>]*>/g, "").replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (e, t) => {
		if (t[0] === "#") {
			let n = t[1] === "x" || t[1] === "X" ? parseInt(t.slice(2), 16) : parseInt(t.slice(1), 10);
			return Number.isFinite(n) ? String.fromCodePoint(n) : e;
		}
		return r[t.toLowerCase()] ?? e;
	}).replace(/\s+/g, " ").trim();
}
function a(e) {
	return e.replace(/\\\r?\n#\s?/g, "").split(/\r?\n/);
}
function o(e) {
	return a(e).map((e) => /^#@gui\s*:(.*)$/.exec(e)?.[1]).filter((e) => e !== void 0);
}
var s = {
	"(": ")",
	"[": "]",
	"{": "}"
};
function c(e, t, n) {
	let r = !1;
	for (let i = t; i < e.length; i++) {
		let t = e[i];
		if (t === "\\") i++;
		else if (t === "\"") r = !r;
		else if (!r && t === n) return i;
	}
	let i = e.lastIndexOf(n);
	return i >= t ? i : -1;
}
function l(e) {
	let t = [], n = "", r = !1;
	for (let i = 0; i < e.length; i++) {
		let a = e[i];
		a === "\\" && i + 1 < e.length ? n += e[++i] : a === "\"" ? r = !r : a === "," && !r ? (t.push(n.trim()), n = "") : n += a;
	}
	return (n.trim() !== "" || t.length > 0) && t.push(n.trim()), t;
}
var u = (e, t) => {
	let n = Number(e);
	return e !== void 0 && e.trim() !== "" && Number.isFinite(n) ? n : t;
};
function d(e) {
	let t = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(e[0] ?? "");
	if (t) return t[1].match(/../g).map((e) => parseInt(e, 16));
	let n = e.map((e) => u(e, 0));
	return n.length >= 3 ? n.slice(0, 4) : [
		0,
		0,
		0
	];
}
var f = (e) => e.length >= 2 && e.startsWith("\"") && e.endsWith("\"") ? e.slice(1, -1) : e;
function p(e, t, n, r, a) {
	switch (t) {
		case "float":
		case "int": return {
			param: {
				kind: t,
				name: e,
				pos: r,
				default: u(n[0], 0),
				min: u(n[1], 0),
				max: u(n[2], 1)
			},
			slots: 1
		};
		case "bool": {
			let t = (n[0] ?? "").toLowerCase();
			return {
				param: {
					kind: "bool",
					name: e,
					pos: r,
					default: t === "1" || t === "true"
				},
				slots: 1
			};
		}
		case "choice": {
			let t = n.length > 0 && /^\d+$/.test(n[0]), a = (t ? n.slice(1) : n).map(i);
			return {
				param: {
					kind: "choice",
					name: e,
					pos: r,
					default: t ? Number(n[0]) : 0,
					choices: a
				},
				slots: 1
			};
		}
		case "color": {
			let t = d(n);
			return {
				param: {
					kind: "color",
					name: e,
					pos: r,
					default: t
				},
				slots: t.length
			};
		}
		case "point": return {
			param: {
				kind: "point",
				name: e,
				pos: r,
				default: [u(n[0], 50), u(n[1], 50)]
			},
			slots: 2
		};
		case "text": return {
			param: {
				kind: "text",
				name: e,
				pos: r,
				default: n.length >= 2 && /^[01]$/.test(n[0]) ? n[1] : n[0] ?? ""
			},
			slots: 1
		};
		case "file":
		case "filein":
		case "fileout":
		case "folder": return {
			param: {
				kind: "fixed",
				name: e,
				pos: r,
				value: `"${(n[0] ?? "").replace(/"/g, "\\\"")}"`
			},
			slots: 1
		};
		case "button": return {
			param: {
				kind: "fixed",
				name: e,
				pos: r,
				value: "0"
			},
			slots: 1
		};
		case "value": return {
			param: {
				kind: "fixed",
				name: e,
				pos: r,
				value: `"${f(a.trim()).replace(/(^|[^\\])"/g, "$1\\\"")}"`
			},
			slots: 1
		};
		default: return null;
	}
}
var m = /\s*,?\s*([^=,]+?)\s*=\s*[_~]*([A-Za-z]+)\s*([([{])/y;
function h(e) {
	let t = [], n = 1;
	for (let r of e) {
		let e = 0;
		for (; e < r.length;) {
			m.lastIndex = e;
			let a = m.exec(r);
			if (!a) break;
			let [, o, u, d] = a, f = c(r, m.lastIndex, s[d]);
			if (f < 0) break;
			let h = r.slice(m.lastIndex, f), g = l(h), _ = i(o);
			if (e = f + 1, u === "separator") t.push({ kind: "separator" });
			else if (u === "note") t.push({
				kind: "note",
				text: i(g.join(","))
			});
			else if (u === "link") t.push({
				kind: "link",
				name: g.length > 1 ? i(g[g.length - 2]) : _,
				url: g[g.length - 1] ?? ""
			});
			else {
				let e = p(_, u, g, n, h);
				if (!e) continue;
				t.push(e.param), n += e.slots;
			}
		}
	}
	return t;
}
//#endregion
//#region src/gmic/catalogue.ts
function g(e) {
	let t = e.replace(/\r\n?/g, "\n"), n = /* @__PURE__ */ new Map();
	for (let e of t.matchAll(/^([A-Za-z_]\w*_configfile)\s*:\s*\n[^\n]*\n\s*if isfile\([^\n]*\)\s+\$filename\s+else\s+([^"\n]+?)\s+fi\s*$/gm)) n.set(e[1], e[2]);
	let r = /* @__PURE__ */ new Map();
	for (let e of t.matchAll(/^([A-Za-z_]\w*)\s*:[^\n]*\n\s*([A-Za-z_]\w*_configfile)\s*$/gm)) n.has(e[2]) && r.set(e[1], e[2]);
	let i = /* @__PURE__ */ new Map();
	for (let e of t.matchAll(/^([A-Za-z_]\w*)\s*:\s*\n\s*([A-Za-z_]\w*_configfile)\s*\n\s*sh\.\s*(\d+),\3,0,0\s+f\.\s*\$\{1--3\}\s+rm\.\s*$/gm)) {
		let [, t, a, o] = e, s = n.get(a);
		if (s !== void 0) for (let [e, n] of r) n === a && e !== t && i.set(`${e} ${t}`, {
			reader: a,
			row: Number(o),
			empty: s
		});
	}
	return i;
}
function _(e) {
	let t = /\(\s*([\d.]+)\s*\)\s*([+*]?)\s*$/.exec((e ?? "").split(":")[0]);
	return !t || t[2] ? "any" : Number(t[1]) === 0 ? "actual" : "whole";
}
var v = /* @__PURE__ */ new Set([
	"",
	"_none_",
	"gui_no_preview"
]);
function ee(e, t) {
	if (e === void 0) return t;
	let n = e.split(":")[0].replace(/\(.*$/, "").trim();
	return v.has(n) ? null : n;
}
function te(e) {
	return new Set([...e.matchAll(/^([A-Za-z_][A-Za-z0-9_]*)\s*:[^\n]*\bgui_check_x11_gdi32\s+0\b/gm)].map((e) => e[1]));
}
function ne(e) {
	let t = /for version (\d+(?:\.\d+)*)/.exec(e.slice(0, 2e3))?.[1] ?? "", n = /* @__PURE__ */ new Map(), r = [], o = te(e), s = g(e), c = null, l = () => {
		if (!c) return;
		let { name: e, category: t, command: r, preview: i, previewScale: a, lines: l } = c;
		if (c = null, !r || r === "_none_" || !t) return;
		let u = n.get(t) ?? [], d = {
			name: e,
			category: t,
			command: r,
			params: h(l),
			previewScale: a,
			preview: i,
			interactive: o.has(r)
		}, f = s.get(`${r} ${i}`);
		u.push(f ? {
			...d,
			settingsFile: f
		} : d), n.set(t, u);
	};
	for (let t of a(e)) {
		let e = /^#@gui (.*)$/.exec(t);
		if (!e) continue;
		let n = e[1];
		if (/^\s*:/.test(n)) {
			c?.lines.push(n.replace(/^\s*:/, ""));
			continue;
		}
		l();
		let a = n.indexOf(":");
		if (a < 0) {
			let e = /^_*/.exec(n)[0].length;
			r.length = Math.max(0, r.length - e);
			let t = i(n.slice(e));
			t && r.push(t);
			continue;
		}
		let o = n.slice(a + 1).split(","), s = o[0].split(":")[0].trim();
		c = {
			name: i(n.slice(0, a)),
			category: r.join(" › "),
			command: s,
			preview: ee(o[1], s),
			previewScale: _(o[1]),
			lines: []
		};
	}
	return l(), {
		version: t,
		categories: [...n].map(([e, t]) => ({
			name: e,
			filters: t
		}))
	};
}
function y(e) {
	return e.categories.flatMap((e) => e.filters);
}
function re(e, t) {
	let n = t.trim().toLowerCase(), r = y(e);
	return r.find((e) => e.name.toLowerCase() === n) ?? r.find((e) => e.command.toLowerCase() === n) ?? null;
}
var ie = (e, t) => e.command === t.command && e.name === t.name;
function b(e, t) {
	let n = y(e).filter((e) => e.command === t.command);
	return n.find((e) => e.name === t.name) ?? n[0] ?? null;
}
function ae(e, t) {
	let n = t.toLowerCase().split(/\s+/).filter(Boolean);
	return y(e).filter((e) => {
		let t = `${e.name} ${e.category} ${e.command}`.toLowerCase();
		return n.every((e) => t.includes(e));
	});
}
//#endregion
//#region src/gmic/cimg.ts
var x = {
	bool: {
		bytes: 1,
		read: (e, t) => e.getUint8(t)
	},
	uchar: {
		bytes: 1,
		read: (e, t) => e.getUint8(t)
	},
	"unsigned char": {
		bytes: 1,
		read: (e, t) => e.getUint8(t)
	},
	char: {
		bytes: 1,
		read: (e, t) => e.getInt8(t)
	},
	ushort: {
		bytes: 2,
		read: (e, t, n) => e.getUint16(t, n)
	},
	short: {
		bytes: 2,
		read: (e, t, n) => e.getInt16(t, n)
	},
	uint: {
		bytes: 4,
		read: (e, t, n) => e.getUint32(t, n)
	},
	int: {
		bytes: 4,
		read: (e, t, n) => e.getInt32(t, n)
	},
	uint64: {
		bytes: 8,
		read: (e, t, n) => Number(e.getBigUint64(t, n))
	},
	ulong: {
		bytes: 8,
		read: (e, t, n) => Number(e.getBigUint64(t, n))
	},
	int64: {
		bytes: 8,
		read: (e, t, n) => Number(e.getBigInt64(t, n))
	},
	long: {
		bytes: 8,
		read: (e, t, n) => Number(e.getBigInt64(t, n))
	},
	float: {
		bytes: 4,
		read: (e, t, n) => e.getFloat32(t, n)
	},
	double: {
		bytes: 8,
		read: (e, t, n) => e.getFloat64(t, n)
	}
};
x.uint8 = x.uchar, x.int8 = x.char, x.uint16 = x.ushort, x.int16 = x.short, x.uint32 = x.uint, x.int32 = x.int, x.float32 = x.float, x.float64 = x.double;
var oe = 10;
function se(e, t) {
	let n = e.indexOf(oe, t);
	if (n < 0) throw Error("G'MIC's image file ends early.");
	return {
		text: new TextDecoder().decode(e.subarray(t, n)).trim(),
		next: n + 1
	};
}
function ce(e) {
	let t = new TextEncoder().encode(`1 float little_endian\n${e.width} ${e.height} 1 ${e.channels}\n`), n = new Uint8Array(t.length + e.data.length * 4);
	n.set(t, 0);
	let r = new DataView(n.buffer, t.length);
	for (let t = 0; t < e.data.length; t++) r.setFloat32(t * 4, e.data[t], !0);
	return n;
}
function le(e) {
	let t = se(e, 0), n = /^(\d+)\s+(unsigned char|[a-z0-9_]+)\s+(little_endian|big_endian)/.exec(t.text);
	if (!n) throw Error("G'MIC's result isn't an image file Safelight can read.");
	let r = Number(n[1]), i = x[n[2]];
	if (!i) throw Error(`G'MIC's result holds ${n[2]} values, which Safelight can't read.`);
	let a = n[3] === "little_endian", o = new DataView(e.buffer, e.byteOffset, e.byteLength), s = [], c = t.next;
	for (let t = 0; t < r; t++) {
		let t = se(e, c);
		if (t.text.includes("#")) throw Error("G'MIC's result is compressed, which Safelight can't read.");
		let [n, r, l, u] = t.text.split(/\s+/).map(Number);
		c = t.next;
		let d = n * r * l * u;
		if (!(d >= 0) || c + d * i.bytes > e.length) throw Error("G'MIC's image file ends early.");
		let f = new Float32Array(n * r * u), p = n * r * l, m = n * r;
		for (let e = 0; e < u; e++) for (let t = 0; t < m; t++) f[e * m + t] = i.read(o, c + (e * p + t) * i.bytes, a);
		c += d * i.bytes, s.push({
			width: n,
			height: r,
			channels: u,
			data: f
		});
	}
	return s;
}
function ue(e, t, n, r) {
	let i = t * n, a = new Float32Array(i * 3);
	for (let t = 0; t < i; t++) a[t] = e[t * 4] * r, a[i + t] = e[t * 4 + 1] * r, a[2 * i + t] = e[t * 4 + 2] * r;
	return {
		width: t,
		height: n,
		channels: 3,
		data: a
	};
}
function de(e, t) {
	let n = e.width * e.height, r = new Float32Array(n * 4), i = e.channels, a = i >= 3 ? [
		0,
		1,
		2
	] : [
		0,
		0,
		0
	], o = i === 2 ? 1 : i >= 4 ? 3 : -1;
	for (let i = 0; i < n; i++) r[i * 4] = e.data[a[0] * n + i] * t, r[i * 4 + 1] = e.data[a[1] * n + i] * t, r[i * 4 + 2] = e.data[a[2] * n + i] * t, r[i * 4 + 3] = o < 0 ? 1 : e.data[o * n + i] * t;
	return r;
}
//#endregion
//#region src/gmic/script.ts
var fe = "_safelight_run", pe = "_safelight_job", me = /^[A-Za-z_][A-Za-z0-9_]*\s*:/m;
function he(e) {
	return me.test(e);
}
var S = (e, t) => t ? `${e} ${t}` : e, C = (e) => e.split(/\r?\n/).map((e) => e.trim() === "" ? "" : `  ${e}`).join("\n");
function ge(e, t) {
	return [
		`${fe} :`,
		...t === 16 ? ["  div 257"] : [],
		`  ${e}`,
		"  foreach { cut 0,255 mul 257 }",
		""
	].join("\n");
}
function _e(e, t = 16) {
	let n = (e) => ge(e, t);
	if (e.kind === "line") return `${n(pe)}\n${pe} :\n${C(e.line)}\n`;
	if (he(e.source)) {
		if (!/^main\s*:/m.test(e.source)) throw Error("This script defines commands, so it needs one called main: that's where it starts.");
		return `${n(S("main", e.args))}\n${e.source}\n`;
	}
	let r = `${pe}_body`;
	return `${n(S(r, e.args))}\n${r} :\n${C(e.source)}\n`;
}
var ve = "_safelight_stack", ye = /^main(\s*:)/m;
function be(e, t = {}) {
	return xe(e, t).text;
}
function xe(e, t) {
	let n = [], r = [], i = [];
	e.forEach((e, t) => {
		let a = e.kind === "script" ? {
			...e,
			source: e.source.replace(/\r\n?/g, "\n")
		} : e, o = `_sl_step_${t + 1}`;
		if (a.kind === "line") n.push(o), i.push(1), r.push(`${o} :\n${C(a.line)}\n`);
		else if (he(a.source)) {
			if (!ye.test(a.source)) throw Error("A script that defines commands needs one called main: that's where it starts.");
			let e = `_sl_main_${t + 1}`;
			n.push(S(e, a.args)), i.push(0), r.push(`${a.source.replace(ye, `${e}$1`).replace(/\s*$/, "")}\n`);
		} else n.push(S(o, a.args)), i.push(1), r.push(`${o} :\n${C(a.source)}\n`);
	});
	let a = Object.entries(t).map(([e, t]) => `  ${e}=${t}`), o = [
		`${ve} :`,
		...a,
		...n.flatMap((e) => [`  ${e}`, "  k[0]"]),
		"  cut 0,255",
		""
	].join("\n"), s = [o, ...r].join("\n"), c = (e) => e.split("\n").length - 1, l = c(o) + 2;
	return {
		text: s,
		starts: r.map((e, t) => {
			let n = l + i[t];
			return l += c(e) + 1, n;
		})
	};
}
var Se = /\*\*\* Error in \.\/_safelight_stack\/_sl_(?:step|main)_(\d+)\/\S*(?: \(file 'job\.gmic', line #(\d+)\))?/g;
function Ce(e, t, n = {}) {
	let { starts: r } = xe(t, n);
	return e.replace(Se, (e, n, i) => {
		let a = Number(n) - 1, o = t[a];
		if (!o?.name) return e;
		let s = i === void 0 ? 0 : Number(i) - r[a] + 1, c = o.kind === "script" && o.own && s >= 1 ? `, line ${s}` : "";
		return `*** Error in ${o.name}${c}`;
	});
}
function we() {
	return [
		"-v",
		"0",
		"-m",
		"job.gmic",
		"input.cimg",
		ve,
		"-o",
		"out.cimg,float32"
	];
}
function Te(e, t, n = !1) {
	let r = {
		_host: "safelight",
		_input_layers: 1,
		_output_mode: 0,
		_output_messages: 0,
		_preview_x0: 0,
		_preview_y0: 0,
		_preview_x1: e - 1,
		_preview_y1: t - 1,
		_preview_width: e,
		_preview_height: t
	};
	return n && Object.assign(r, {
		_preview_area_width: e,
		_preview_area_height: t,
		_preview_enabled: 1
	}), r;
}
var Ee = "_safelight_catalogue";
function De() {
	return [
		`${Ee} :`,
		"  l[] { i cimgz:${_path_rc}update$_version.gmic onfail l[] { it ${_path_rc}update$_version.gmic onfail } }",
		"  if $! o[-1] raw:filters.gmic,uint8 fi",
		""
	].join("\n");
}
function Oe() {
	return [
		"-v",
		"0",
		"-m",
		"job.gmic",
		"input.png",
		fe,
		"-o",
		"out.png,16"
	];
}
function w(e) {
	return h(o(e));
}
//#endregion
//#region src/gmic/engine.ts
var ke = class extends Error {
	constructor() {
		super("G'MIC isn't set up. Set it up in Preferences ▸ G'MIC, or from the G'MIC store."), this.name = "NotSetUpError";
	}
}, Ae = class extends Error {
	constructor() {
		super("G'MIC has no filter list yet: it comes with G'MIC's update. Run gmic update, or choose Download filters in the G'MIC store."), this.name = "NeedsUpdateError";
	}
}, je = [
	137,
	80,
	78,
	71,
	13,
	10,
	26,
	10
], Me = 36e5, T = 3e5;
function Ne(e) {
	if (!(e.length > 24 && je.every((t, n) => e[n] === t))) throw Error("Safelight's render isn't a PNG.");
	return e[24];
}
var Pe = /\u001b\[[0-9;]*[A-Za-z]/g, E = (e) => e.replace(Pe, "").replace(/\r/g, "");
function Fe(e) {
	if (e.killed === "timeout") return "G'MIC took too long and was stopped.";
	if (e.killed === "cancelled") return "Stopped.";
	let t = E(e.stderr).split("\n").map((e) => e.replace(/^\s*\[gmic\]\s?/, "").trim()).filter(Boolean), n = t.filter((e) => e.includes("***")), r = n.length > 0 ? n : t.slice(-6);
	return r.length > 0 ? `G'MIC: ${r.join("\n")}` : `G'MIC stopped with exit code ${e.exitCode ?? "unknown"}.`;
}
var Ie = (e) => new TextEncoder().encode(e);
function Le(e) {
	return Object.keys(e).filter((e) => /^out(_\d+)?\.png$/.test(e)).sort().map((t) => e[t]);
}
function Re(e) {
	let t = null;
	async function n() {
		let [t] = await e.list();
		return t ?? null;
	}
	async function r() {
		let e = await n();
		if (!e) throw new ke();
		return e.token;
	}
	async function i(t, n) {
		let i = await e.run(await r(), t, n);
		if (i.killed === "cancelled") throw new DOMException("Stopped.", "AbortError");
		if (i.exitCode !== 0 || i.killed) throw Error(Fe(i));
		return i;
	}
	async function a(e) {
		let t = (await i([
			"-v",
			"0",
			"-m",
			"catalogue.gmic",
			Ee
		], {
			files: { "catalogue.gmic": Ie(De()) },
			outputs: ["filters.gmic"],
			timeoutMs: T,
			signal: e.signal
		})).files["filters.gmic"], n = t ? ne(new TextDecoder().decode(t)) : null;
		if (!n || n.categories.length === 0) throw new Ae();
		return n;
	}
	async function o(e = {}) {
		let n = await r();
		if (t?.token !== n) {
			let r = a(e);
			t = {
				token: n,
				catalogue: r
			}, r.catch(() => {
				t?.catalogue === r && (t = null);
			});
		}
		return t.catalogue;
	}
	return {
		program: n,
		async run(e, t, n = {}) {
			let r = Ne(e) === 16 ? 16 : 8, a = Le((await i(Oe(), {
				files: {
					"input.png": e,
					"job.gmic": Ie(_e(t, r))
				},
				outputs: ["out.png", "out_*"],
				timeoutMs: Me,
				signal: n.signal,
				onOutput: n.onOutput
			})).files);
			if (a.length === 0) throw Error("G'MIC left no image to save.");
			return a;
		},
		async runStack(e, t, n = {}) {
			let r = (await i(we(), {
				files: {
					"input.cimg": ce(e),
					"job.gmic": Ie(be(t, n.vars))
				},
				outputs: ["out.cimg"],
				timeoutMs: Me,
				signal: n.signal,
				onOutput: n.onOutput
			}).catch((e) => {
				throw e instanceof Error && e.constructor === Error ? Error(Ce(e.message, t, n.vars)) : e;
			})).files["out.cimg"], [a] = r ? le(r) : [];
			if (!a) throw Error("G'MIC left no image.");
			return a;
		},
		catalogue: o,
		async update(e = {}) {
			return await i([
				"-v",
				"0",
				"update"
			], {
				timeoutMs: T,
				signal: e.signal,
				onOutput: e.onOutput
			}), t = null, o(e);
		},
		async version() {
			let e = await i(["version"], { timeoutMs: T });
			return /(\d+\.\d+\.\d+)/.exec(E(e.stdout + e.stderr))?.[1] ?? "unknown";
		},
		async help(e) {
			let t = await i(["help", e], { timeoutMs: T });
			return E(t.stdout || t.stderr).replace(/^\n+|\s+$/g, "");
		},
		reset() {
			t = null;
		}
	};
}
//#endregion
//#region src/gmic/params.ts
function D(e) {
	return e.kind !== "fixed" && e.kind !== "note" && e.kind !== "link" && e.kind !== "separator";
}
function ze(e) {
	let t = {};
	for (let n of e) D(n) && (t[n.name] = Array.isArray(n.default) ? [...n.default] : n.default);
	return t;
}
function O(e) {
	return Number.isFinite(e) ? Number.isInteger(e) ? String(e) : e.toFixed(10).replace(/0+$/, "").replace(/\.$/, "") : "0";
}
function Be(e) {
	return e !== "" && !/[\s",]/.test(e) ? e : `"${e.replace(/\\/g, "\\\\").replace(/"/g, "\\\"")}"`;
}
function Ve(e) {
	return `"${e.replace(/\\/g, "\\\\").replace(/"/g, "\\\"")}"`;
}
function He(e) {
	return e.map((e) => /[\s"]/.test(e) || e === "" ? Be(e) : e).join(" ");
}
function k(e, t, n) {
	return Math.min(n, Math.max(t, e));
}
function Ue(e, t) {
	if (e.kind === "fixed") return [e.value];
	if (!D(e)) return [];
	let n = t[e.name] ?? e.default;
	switch (e.kind) {
		case "float": return [O(k(Number(n), e.min, e.max))];
		case "int": return [O(Math.round(k(Number(n), e.min, e.max)))];
		case "bool": return [n === !0 ? "1" : "0"];
		case "choice": return [O(k(Math.round(Number(n)), 0, e.choices.length - 1))];
		case "color":
		case "point": return (Array.isArray(n) ? n : e.default).map(O);
		case "text": return [Ve(String(n))];
	}
}
function We(e, t) {
	return e.filter((e) => "pos" in e).sort((e, t) => e.pos - t.pos).flatMap((e) => Ue(e, t));
}
function Ge(e, t) {
	return We(e, t).join(",");
}
var A = (e) => e.toLowerCase().replace(/[^a-z0-9]/g, ""), Ke = (e) => e.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
function qe(e, t) {
	let n = A(t), r = e.filter((e) => A(e.name) === n);
	return r.length > 0 ? r : e.filter((e) => A(e.name).startsWith(n) || Ke(e.name).some((e) => e.startsWith(n)));
}
function Je(e, t) {
	let n = Number(t);
	if (t.trim() === "" || !Number.isFinite(n)) throw Error(`${e.name} takes a number, not "${t}".`);
	return n;
}
function Ye(e, t, n) {
	let r = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(t);
	if (r) return r[1].match(/../g).map((e) => parseInt(e, 16));
	let i = t.split(",").map((e) => Number(e));
	if (i.some((e) => !Number.isFinite(e)) || n !== null && i.length !== n) {
		let r = n === 2 ? "x,y" : "#rrggbb or r,g,b";
		throw Error(`${e.name} takes ${r}, not "${t}".`);
	}
	return i;
}
var Xe = /* @__PURE__ */ new Set([
	"1",
	"on",
	"yes",
	"true"
]), Ze = /* @__PURE__ */ new Set([
	"0",
	"off",
	"no",
	"false"
]);
function Qe(e, t) {
	switch (e.kind) {
		case "float":
		case "int": return Je(e, t);
		case "bool": {
			let n = t.toLowerCase();
			if (Xe.has(n)) return !0;
			if (Ze.has(n)) return !1;
			throw Error(`${e.name} takes on or off, not "${t}".`);
		}
		case "choice": {
			let n = e.choices.findIndex((e) => A(e) === A(t));
			if (n >= 0) return n;
			let r = Number(t);
			if (Number.isInteger(r) && r >= 0 && r < e.choices.length) return r;
			throw Error(`${e.name} takes one of ${e.choices.join(", ")}.`);
		}
		case "color": return Ye(e, t, null);
		case "point": {
			let [n, r] = Ye(e, t, 2);
			return [n, r];
		}
		case "text": return t;
	}
}
function $e(e, t) {
	let n = e.filter(D), r = ze(e);
	for (let e of t) {
		let t = e.indexOf("=");
		if (t <= 0) throw Error(`"${e}" isn't a value: write Name=value.`);
		let i = e.slice(0, t), a = qe(n, i);
		if (a.length === 0) {
			let e = n.map((e) => e.name).join(", ");
			throw Error(`No parameter "${i}".${e ? ` It has: ${e}.` : " It has none."}`);
		}
		if (a.length > 1) throw Error(`"${i}" could be ${a.map((e) => e.name).join(" or ")}.`);
		r[a[0].name] = Qe(a[0], e.slice(t + 1));
	}
	return r;
}
//#endregion
//#region src/gmic/words.ts
var et = [
	{
		name: "filters",
		summary: "List G'MIC's filters, or those matching a search"
	},
	{
		name: "filter",
		summary: "Run a filter by name, with Name=value settings"
	},
	{
		name: "script",
		summary: "Run a saved script by name, with Name=value settings"
	},
	{
		name: "scripts",
		summary: "List the saved scripts"
	},
	{
		name: "run",
		summary: "Run G'MIC words, even ones named like a subcommand"
	},
	{
		name: "help",
		summary: "G'MIC's own help for one of its commands"
	},
	{
		name: "status",
		summary: "Which gmic program runs, and its version"
	},
	{
		name: "update",
		summary: "Download G'MIC's latest filter definitions"
	}
], tt = [
	"gmic <G'MIC words…>",
	"gmic filters [search]",
	"gmic filter <name> [Name=value…]",
	"gmic script <name> [Name=value…]",
	"gmic scripts",
	"gmic help [command]",
	"gmic status",
	"gmic update"
], nt = (e) => e.indexOf("=") > 0;
function rt(e) {
	let t = e.findIndex(nt);
	return {
		name: (t < 0 ? e : e.slice(0, t)).join(" ").trim(),
		assignments: t < 0 ? [] : e.slice(t)
	};
}
function it(e) {
	if (e.length === 0) return { kind: "usage" };
	let [t, ...n] = e;
	switch (t) {
		case "run": return n.length === 0 ? { kind: "usage" } : {
			kind: "pipeline",
			line: He(n)
		};
		case "filters": return {
			kind: "filters",
			search: n.join(" ")
		};
		case "filter": {
			let { name: e, assignments: t } = rt(n);
			if (!e) throw Error("Name a filter: gmic filter <name> [Name=value…]. gmic filters lists them.");
			return {
				kind: "filter",
				name: e,
				assignments: t
			};
		}
		case "script": {
			if (n[0] === "--source") {
				if (n.length < 2) throw Error("Give the script's text after --source.");
				return {
					kind: "script",
					name: null,
					source: n[1],
					assignments: n.slice(2)
				};
			}
			let { name: e, assignments: t } = rt(n);
			if (!e) throw Error("Name a script: gmic script <name>. gmic scripts lists them.");
			return {
				kind: "script",
				name: e,
				source: null,
				assignments: t
			};
		}
		case "scripts": return { kind: "scripts" };
		case "help": return {
			kind: "help",
			topic: n.join(" ")
		};
		case "status": return { kind: "status" };
		case "update": return { kind: "update" };
		default: return {
			kind: "pipeline",
			line: He(e)
		};
	}
}
//#endregion
//#region src/scripts.ts
var at = "scripts";
function ot(e) {
	if (typeof e != "object" || !e) return !1;
	let t = e;
	return typeof t.id == "string" && typeof t.name == "string" && typeof t.source == "string";
}
function st(e) {
	let t = e.get(at, []);
	return Array.isArray(t) ? t.filter(ot) : [];
}
function ct(e, t) {
	let n = t.trim().replace(/\s+/g, " ").toLowerCase();
	return e.find((e) => e.name.trim().replace(/\s+/g, " ").toLowerCase() === n) ?? null;
}
var lt = "#@gui : Strength = float(2,0,10)\n# A G'MIC script. Each line is G'MIC words, run on the photo in turn;\n# #@gui lines above give it settings, read here as $1, $2 and on.\nblur $1\n", j = "gmic", ut = "installed", M = (e) => `${j}.f.${e}`, dt = (e) => typeof e == "object" && !!e && !Array.isArray(e);
function ft(e) {
	return !dt(e) || typeof e.id != "string" || !/^[A-Za-z0-9_-]+$/.test(e.id) || typeof e.name != "string" ? !1 : e.kind === "filter" ? typeof e.command == "string" : e.kind === "script" && typeof e.source == "string";
}
function N(e) {
	let t = e.get(ut, []);
	if (!Array.isArray(t)) return [];
	let n = /* @__PURE__ */ new Set();
	return t.filter((e) => ft(e) && !n.has(e.id) && !!n.add(e.id));
}
function pt(e, t) {
	e.set(ut, t.map((e) => e.kind === "filter" ? {
		id: e.id,
		kind: e.kind,
		name: e.name,
		command: e.command
	} : {
		id: e.id,
		kind: e.kind,
		name: e.name,
		source: e.source
	}));
}
var mt = () => crypto.randomUUID().replace(/-/g, "").slice(0, 12);
function ht(e, t, n = mt) {
	return e.some((e) => e.kind === "filter" && ie(e, t)) ? [...e] : [...e, {
		id: n(),
		kind: "filter",
		name: t.name,
		command: t.command
	}];
}
function gt(e, t, n, r = mt) {
	return [...e, {
		id: r(),
		kind: "script",
		name: t,
		source: n
	}];
}
var _t = (e, t) => e.filter((e) => e.id !== t);
function vt(e, t, n) {
	let r = e.find((e) => e.id === t);
	if (!r) return [...e];
	let i = e.filter((e) => e.id !== t), a = Math.max(0, Math.min(i.length, n));
	return [
		...i.slice(0, a),
		r,
		...i.slice(a)
	];
}
function yt(e, t, n) {
	return e.map((e) => e.id === t && e.kind === "script" ? {
		...e,
		...n
	} : e);
}
function P(e, t) {
	let n = e?.[M(t)];
	return !dt(n) || typeof n.on != "boolean" || !dt(n.values) ? null : n.data === void 0 ? {
		on: n.on,
		values: n.values
	} : {
		on: n.on,
		values: n.values,
		data: n.data
	};
}
var bt = (e, t) => ({ [M(e)]: t });
function xt(e, t, n) {
	let r = {
		...e?.values ?? {},
		[t]: n
	};
	return e?.data === void 0 ? {
		on: !0,
		values: r
	} : {
		on: !0,
		values: r,
		data: e.data
	};
}
function St(e, t) {
	return {
		on: !0,
		values: e?.values ?? {},
		data: t
	};
}
function Ct(e, t, n) {
	let r = [];
	for (let i of e) {
		let e = P(t, i.id);
		e?.on && !n?.(i.id) && r.push({
			...i,
			...e
		});
	}
	return r;
}
var F = (e) => e.filter((e) => e.on), wt = [
	"_sl_curves : check \"isint($1,0,8)\"",
	"  repeat 5 { _slc$>=0,0,100,100 }",
	"  if narg($2)",
	"    l[] { ($2) s -,-1 repeat $! { _slc$>={$>,^} } rm }",
	"  fi",
	"  cs=${arg0\\ $1,rgb,cmy,cmyk,hsi,hsl,hsv,lab,lch,ycbcr}",
	"  if ['$cs']=='rgb' m \"_slgo:\" m \"_slback:\"",
	"  elif ['$cs']=='cmy' m \"_slgo: s c,-3 rgb2cmy[0] a c\" m \"_slback: s c,-3 cmy2rgb[0] a c\"",
	"  elif ['$cs']=='cmyk' m \"_slgo: s c,-3 rgb2cmyk[0] a c\" m \"_slback: s c,-4 cmyk2rgb[0] a c\"",
	"  elif ['$cs']=='hsi' m \"_slgo: s c,-3 rgb2hsi8[0] a c\" m \"_slback: s c,-3 hsi82rgb[0] a c\"",
	"  elif ['$cs']=='hsl' m \"_slgo: s c,-3 rgb2hsl8[0] a c\" m \"_slback: s c,-3 hsl82rgb[0] a c\"",
	"  elif ['$cs']=='hsv' m \"_slgo: s c,-3 rgb2hsv8[0] a c\" m \"_slback: s c,-3 hsv82rgb[0] a c\"",
	"  elif ['$cs']=='lab' m \"_slgo: s c,-3 srgb2rgb[0] apo[0] rgb2lab8,0,4 a c\" m \"_slback: s c,-3 apo[0] lab82rgb,0,4 rgb2srgb[0] a c\"",
	"  elif ['$cs']=='lch' m \"_slgo: s c,-3 srgb2rgb[0] apo[0] rgb2lch8[0],0,4 a c\" m \"_slback: s c,-3 apo[0] lch82rgb[0],0,4 rgb2srgb[0] a c\"",
	"  else m \"_slgo: s c,-3 rgb2ycbcr[0] a c\" m \"_slback: s c,-3 ycbcr2rgb[0] a c\"",
	"  fi",
	"  to_color",
	"  foreach {",
	"    _slgo",
	"    repeat s { function1d[] 1,${_slc$>} *. {255%} r. 256,1,1,1,5 c. 0,255 sh[0] $> map. .. rm[-2,-1] }",
	"    _slback",
	"  }",
	"  um _slgo,_slback"
].join("\n"), Tt = [
	"_sl_warp : check \"isint(${2=1},1)\"",
	"  if narg($1)>=16",
	"    foreach {",
	"      ($1) r. 4,{w/4},1,1,-1 permute. zycx",
	"      _x_warp_rbf[1] {0,round([w,h]/$2)}",
	"      if $2>1 *[1] $2 r[1] {0,[w,h]},1,100%,3 fi",
	"      +[1] '[x,y]'",
	"      warp[0] [1],0,2,3",
	"      rm[1]",
	"    }",
	"  fi"
].join("\n"), Et = [
	"_sl_colorize : check \"isint($1,0,1)\"",
	"  if narg($2)>=5",
	"    foreach {",
	"      w,h={w},{h}",
	"      if $1 +channels 0,0 n. 0,255",
	"      elif s==1 +. 0",
	"      else +luminance.",
	"      fi",
	"      => img",
	"      l[] {",
	"        ($2) r. 5,{w/5},1,1,-1",
	"        {h},6,1,1,\"y==2?0:y==0?round(i(#0,0,x)*($w-1)/100):y==1?round(i(#0,1,x)*($h-1)/100):i(#0,y-1,x)+1\"",
	"        k.",
	"      }",
	"      => points",
	"      [img] __x_colorize. $1",
	"      pointcloud[points] -1,$w,$h",
	"      +compose_channels[points] max !=. 0 distance. 1 *. 0.02 +. 1 ^. -1 +[potential,-1]",
	"      if !$1 dilate[points] 3 fi",
	"      watershed[points] [potential] -[points] 1 =>[points] colors",
	"      k[img,colors]",
	"      if $1 +*[img] -1 +. 255 channels. -3,0 blend[colors,-1] alpha rm[img]",
	"      else rgb2ycbcr[colors] j[colors] [img],0,0,0,0 rm[img] ycbcr2rgb[colors]",
	"      fi",
	"      k[colors]",
	"    }",
	"  fi"
].join("\n"), Dt = (e) => typeof e == "object" && !!e && !Array.isArray(e), Ot = (e) => typeof e == "number" && Number.isFinite(e), I = (e, t, n) => Math.min(n, Math.max(t, e)), kt = (e, t) => ({
	kind: "script",
	source: `${e}\nmain :\n  ${t}\n`,
	args: ""
}), At = (e) => `"\\"${e.map(O).join(",")}\\""`, jt = [
	0,
	0,
	100,
	100
], Mt = .5, Nt = [
	[
		"Red",
		"Green",
		"Blue"
	],
	[
		"Cyan",
		"Magenta",
		"Yellow"
	],
	[
		"Cyan",
		"Magenta",
		"Yellow",
		"Key"
	],
	[
		"Hue",
		"Saturation",
		"Intensity"
	],
	[
		"Hue",
		"Saturation",
		"Lightness"
	],
	[
		"Hue",
		"Saturation",
		"Value"
	],
	[
		"Lightness",
		"a",
		"b"
	],
	[
		"Lightness",
		"Chroma",
		"Hue"
	],
	[
		"Luma",
		"Blue difference",
		"Red difference"
	]
];
function Pt(e) {
	if (!Array.isArray(e) || e.length < 4 || e.length % 2 != 0 || !e.every(Ot)) return !1;
	for (let t = 2; t < e.length; t += 2) if (e[t] <= e[t - 2]) return !1;
	return e[0] === 0 && e[e.length - 2] === 100;
}
function Ft(e) {
	let t = Dt(e) && Array.isArray(e.curves) ? e.curves : [];
	return Array.from({ length: 5 }, (e, n) => Pt(t[n]) ? [...t[n]] : [...jt]);
}
var It = (e) => e.filter((e, t) => t % 2 == 0), Lt = (e) => e.filter((e, t) => t % 2 == 1);
function Rt(e, t) {
	let n = It(e), r = Lt(e), i = n.length;
	if (t <= n[0]) return r[0];
	if (t >= n[i - 1]) return r[i - 1];
	let a = 0;
	for (; n[a + 1] < t;) a++;
	let o = n[a], s = n[a + 1], c = r[a], l = r[a + 1], u = s - o, d = (t - o) / u;
	if (u < 1) return c + (l - c) * d;
	let f = (e) => e === 0 ? (r[1] - r[0]) / (n[1] - n[0]) : e === i - 1 ? (r[e] - r[e - 1]) / (n[e] - n[e - 1]) : (r[e + 1] - r[e - 1]) / (n[e + 1] - n[e - 1]), p = f(a) * u, m = f(a + 1) * u, h = d * d, g = h * d;
	return (2 * g - 3 * h + 1) * c + (g - 2 * h + d) * p + (-2 * g + 3 * h) * l + (g - h) * m;
}
function zt(e, t, n) {
	let r = It(e), i = I(t, 0, 100);
	if (r.some((e) => Math.abs(e - i) < .5)) return {
		curve: e,
		index: -1
	};
	let a = r.findIndex((e) => e > i), o = [...e];
	return o.splice(a * 2, 0, i, I(n, 0, 100)), {
		curve: o,
		index: a
	};
}
function Bt(e, t, n, r) {
	let i = e.length / 2, a = [...e], o = t === 0 ? 0 : t === i - 1 ? 100 : e[(t - 1) * 2] + Mt, s = t === 0 ? 0 : t === i - 1 ? 100 : e[(t + 1) * 2] - Mt;
	return a[t * 2] = I(n, o, s), a[t * 2 + 1] = I(r, 0, 100), a;
}
function Vt(e, t) {
	if (t <= 0 || t >= e.length / 2 - 1) return e;
	let n = [...e];
	return n.splice(t * 2, 2), n;
}
var Ht = "Color Space";
function Ut(e, t) {
	return kt(wt, `_sl_curves ${I(Math.round(Number(e["Color Space"] ?? 0)) || 0, 0, 8)},${At(Ft(t).flatMap((e, t) => t === 0 ? e : [-1, ...e]))}`);
}
function L(e, t) {
	return (Dt(e) && Array.isArray(e.points) ? e.points : []).filter((e) => Array.isArray(e) && e.length === t && e.every(Ot)).map((e) => [...e]);
}
var Wt = (e, t, n) => e ? e([t, n]) : [t, n], Gt = [
	[
		0,
		0,
		0,
		0
	],
	[
		100,
		0,
		100,
		0
	],
	[
		0,
		100,
		0,
		100
	],
	[
		100,
		100,
		100,
		100
	]
];
function Kt(e, t) {
	return kt(Tt, `_sl_warp ${At([...Gt, ...L(e, 4)].flatMap(([e, n, r, i]) => [...Wt(t, e, n), ...Wt(t, r, i)]))}`);
}
var qt = "Input Type";
function Jt(e, t, n) {
	let r = +(Number(e["Input Type"] ?? 0) === 1), i = L(t, 5);
	return kt(Et, `_sl_colorize ${r},${At((i.length === 1 ? [i[0], i[0]] : i).flatMap(([e, t, r, i, a]) => [
		...Wt(n, e, t),
		r,
		i,
		a
	]))}`);
}
//#endregion
//#region src/interactive/CurvesEditor.tsx
var Yt = 4, Xt = {
	width: "100%",
	aspectRatio: "1",
	display: "block",
	touchAction: "none",
	userSelect: "none",
	cursor: "crosshair",
	borderRadius: 4
};
function Zt(e) {
	let t = [];
	for (let n = 0; n <= 100; n += .5) t.push(`${n === 0 ? "M" : "L"}${n},${100 - Math.min(100, Math.max(0, Rt(e, n)))}`);
	return t.join(" ");
}
function Qt(n) {
	let r = t.ui, i = e.useRef(null), [a, o] = e.useState(0), [s, c] = e.useState(null), l = e.useRef(!1), u = Nt[Math.min(8, Math.max(0, Math.round(Number(n.values["Color Space"] ?? 0)) || 0))], d = Math.min(a, u.length - 1), f = Ft(n.data), p = f[d], m = (e) => n.setData({ curves: f.map((t, n) => n === d ? e : t) }), h = (e) => {
		let t = i.current.getBoundingClientRect();
		return [(e.clientX - t.left) / t.width * 100, 100 - (e.clientY - t.top) / t.height * 100];
	}, g = (e, t) => {
		let n = -1, r = Yt;
		for (let i = 0; i < p.length / 2; i++) {
			let a = Math.hypot(p[i * 2] - e, p[i * 2 + 1] - t);
			a < r && ([n, r] = [i, a]);
		}
		return n;
	};
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.SegmentedControl, {
		size: "sm",
		value: String(d),
		onChange: (e) => o(Number(e)),
		options: u.map((e, t) => ({
			value: String(t),
			label: e
		}))
	}), /* @__PURE__ */ e.createElement("div", { title: "Press to add a point, drag to move it, double-click to remove it." }, /* @__PURE__ */ e.createElement("svg", {
		ref: i,
		role: "img",
		"aria-label": `${u[d]} curve`,
		viewBox: "-2 -2 104 104",
		style: Xt,
		onMouseDown: (e) => e.preventDefault(),
		onPointerDown: (e) => {
			let [t, n] = h(e), r = g(t, n);
			if (l.current = r < 0, r < 0) {
				let e = zt(p, t, n);
				if (e.index < 0) return;
				m(e.curve), r = e.index;
			}
			e.currentTarget.setPointerCapture?.(e.pointerId), c(r);
		},
		onPointerMove: (e) => {
			if (s === null) return;
			let [t, n] = h(e);
			l.current = !0, m(Bt(p, s, t, n));
		},
		onPointerUp: () => {
			s !== null && (c(null), l.current && n.commit(`${n.name}: ${u[d].toLowerCase()} curve`));
		},
		onDoubleClick: (e) => {
			let [t, r] = h(e), i = g(t, r);
			i <= 0 || (m(Vt(p, i)), n.commit(`${n.name}: ${u[d].toLowerCase()} curve`));
		}
	}, /* @__PURE__ */ e.createElement("rect", {
		x: 0,
		y: 0,
		width: 100,
		height: 100,
		fill: "currentColor",
		opacity: .06
	}), [
		25,
		50,
		75
	].map((t) => /* @__PURE__ */ e.createElement("g", {
		key: t,
		stroke: "currentColor",
		opacity: .15,
		strokeWidth: .3
	}, /* @__PURE__ */ e.createElement("line", {
		x1: t,
		y1: 0,
		x2: t,
		y2: 100
	}), /* @__PURE__ */ e.createElement("line", {
		x1: 0,
		y1: t,
		x2: 100,
		y2: t
	}))), /* @__PURE__ */ e.createElement("line", {
		x1: 0,
		y1: 100,
		x2: 100,
		y2: 0,
		stroke: "currentColor",
		opacity: .25,
		strokeWidth: .3,
		strokeDasharray: "1.5 1.5"
	}), /* @__PURE__ */ e.createElement("path", {
		d: Zt(p),
		fill: "none",
		stroke: "currentColor",
		strokeWidth: .8
	}), Array.from({ length: p.length / 2 }, (t, n) => /* @__PURE__ */ e.createElement("circle", {
		key: n,
		cx: p[n * 2],
		cy: 100 - p[n * 2 + 1],
		r: s === n ? 2.2 : 1.8,
		fill: "currentColor"
	})))), /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		justify: "flex-end"
	}, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => {
			m([...jt]), n.commit(`${n.name}: ${u[d].toLowerCase()} curve reset`);
		}
	}, "Reset curve")));
}
//#endregion
//#region src/state.ts
var $t = "gmic.store", en = null, tn = null;
function nn(e) {
	en = null, tn = e;
}
function R() {
	let { catalogue: e, loading: t, problem: n } = z().getState();
	tn && !e && !t && !n && B(tn);
}
function z() {
	return en ??= t.stores.create()(() => ({
		status: {
			busy: !1,
			error: null
		},
		focus: null,
		catalogue: null,
		problem: null,
		loading: !1,
		storeTab: "filters",
		storeScript: null,
		placing: null,
		brush: [
			220,
			120,
			60
		]
	})), en;
}
var rn = (e) => e instanceof Error ? e.message : String(e);
async function B(e, t = !1) {
	let n = z();
	n.setState({
		loading: !0,
		problem: null
	});
	try {
		let r = t ? await e.engine.update() : await e.engine.catalogue();
		return n.setState({
			catalogue: r,
			loading: !1
		}), r;
	} catch (e) {
		return n.setState({
			catalogue: null,
			loading: !1,
			problem: {
				needsUpdate: e instanceof Ae,
				text: rn(e)
			}
		}), null;
	}
}
function V(e) {
	return z()(e);
}
function H() {
	let [n, r] = e.useState(() => N(t.settings));
	return e.useEffect(() => t.settings.onChange((e) => {
		e === "installed" && r(N(t.settings));
	}), []), n;
}
function U(e) {
	pt(t.settings, e);
}
function an(e, n = null) {
	z().setState({
		storeTab: e,
		storeScript: n
	}), t.windows.open($t);
}
//#endregion
//#region src/interactive/handles.ts
function on(e, n, r, i) {
	let a = t.develop.framePoint(e, n.clientX, n.clientY), o = (e) => Math.min(i[1], Math.max(i[0], e));
	return [o((a.x - r.x) / r.w * 100), o((a.y - r.y) / r.h * 100)];
}
//#endregion
//#region src/colour.ts
var sn = { paramBag: {} };
function cn(e) {
	let [t, n, r] = [
		0,
		1,
		2
	].map((t) => Math.max(0, Math.min(255, e[t] ?? 0)) / 255), i = Math.max(t, n, r), a = Math.min(t, n, r), o = (i + a) / 2, s = i - a;
	if (s === 0) return {
		hue: 0,
		saturation: 0,
		lightness: o * 100
	};
	let c = s / (1 - Math.abs(2 * o - 1));
	return {
		hue: (i === t ? ((n - r) / s + 6) % 6 : i === n ? (r - t) / s + 2 : (t - n) / s + 4) * 60,
		saturation: c * 100,
		lightness: o * 100
	};
}
function ln(e) {
	let t = Math.max(0, Math.min(100, e.saturation)) / 100, n = Math.max(0, Math.min(100, e.lightness)) / 100, r = t * Math.min(n, 1 - n), i = (t) => {
		let i = (t + (e.hue % 360 + 360) % 360 / 30) % 12;
		return Math.round(255 * (n - r * Math.max(-1, Math.min(i - 3, 9 - i, 1))));
	};
	return [
		i(0),
		i(8),
		i(4)
	];
}
var un = (e, t) => [
	0,
	1,
	2
].every((n) => e[n] === t[n]);
function dn(t) {
	let [n, r] = e.useState(() => cn(t)), i = un(ln(n), t) ? n : cn(t);
	return [i, (e) => {
		let t = {
			hue: e.hue,
			saturation: e.saturation ?? i.saturation,
			lightness: e.lightness ?? i.lightness
		};
		return r(t), ln(t);
	}];
}
//#endregion
//#region src/interactive/PointsEditor.tsx
var fn = {
	warp: 4,
	colour: 5
}, pn = [0, 100], mn = (e) => `#${e.map((e) => Math.round(Math.min(255, Math.max(0, e))).toString(16).padStart(2, "0")).join("")}`;
function hn(t) {
	return [V((e) => e.placing === t), e.useCallback((e) => z().setState(e ? {
		placing: t,
		focus: t
	} : { placing: null }), [t])];
}
function gn(n) {
	let [r, i] = dn(n.value);
	return /* @__PURE__ */ e.createElement(t.ui.ColourField, {
		label: n.label,
		...r,
		pick: sn,
		onChange: (e) => n.onChange(i(e)),
		onCommit: n.onCommit
	});
}
function _n(n) {
	return function(r) {
		let i = t.ui, [a, o] = hn(r.id), s = V((e) => e.brush), c = L(r.data, fn[n]), l = (e) => r.setData({ points: e }), u = n === "warp" ? "keypoints" : "colours";
		return /* @__PURE__ */ e.createElement(i.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(i.Row, {
			gap: 6,
			wrap: !0
		}, /* @__PURE__ */ e.createElement(i.Button, {
			size: "sm",
			active: a,
			"aria-pressed": a,
			title: a ? "Esc when done." : n === "warp" ? "Press on what to move and drag it where it goes. Drag a keypoint to change it; double-click it to remove it." : "Press on the photo to place the colour below there; drag a point to move it, double-click it to remove it.",
			onClick: () => o(!a)
		}, a ? "Done" : n === "warp" ? "Add keypoints on the photo" : "Place colours on the photo"), c.length > 0 && /* @__PURE__ */ e.createElement(i.Button, {
			size: "sm",
			variant: "ghost",
			onClick: () => {
				l([]), r.commit(`${r.name}: ${u} cleared`);
			}
		}, "Clear")), n === "colour" && /* @__PURE__ */ e.createElement(gn, {
			label: "Colour to place",
			value: s,
			onChange: (e) => z().setState({ brush: e })
		}), n === "colour" && c.map((t, n) => /* @__PURE__ */ e.createElement(i.Row, {
			key: n,
			gap: 6
		}, /* @__PURE__ */ e.createElement("div", { style: {
			flex: 1,
			minWidth: 0
		} }, /* @__PURE__ */ e.createElement(gn, {
			label: `Colour ${n + 1}`,
			value: t.slice(2),
			onChange: (e) => l(c.map((t, r) => r === n ? [
				t[0],
				t[1],
				...e
			] : t)),
			onCommit: () => r.commit(`${r.name}: colour`)
		})), /* @__PURE__ */ e.createElement(i.Button, {
			size: "sm",
			variant: "ghost",
			"aria-label": `Remove colour ${n + 1}`,
			onClick: () => {
				l(c.filter((e, t) => t !== n)), r.commit(`${r.name}: colour removed`);
			}
		}, "×"))), n === "warp" && /* @__PURE__ */ e.createElement(i.Text, { tone: "muted" }, c.length === 1 ? "1 keypoint" : `${c.length} keypoints`));
	};
}
function vn(n) {
	return function(r) {
		let i = e.useRef(null), a = V((e) => e.placing === r.id), o = V((e) => e.brush), [s, c] = e.useState(null), l = e.useRef(!1), u = L(r.data, fn[n]), { image: d } = r, f = (e) => r.setData({ points: e }), p = n === "warp" ? "keypoint" : "colour", m = (e) => on(i.current, e, d, pn), h = (e, t) => ({
			x: d.x + e / 100 * d.w,
			y: d.y + t / 100 * d.h
		}), g = (e, t) => f(u.map((n, r) => r === e ? [...t, ...n.slice(2)] : n)), { HandleDot: _, HandleLine: v } = t.develop, ee = {
			onPointerMove: (e) => {
				s !== null && (l.current = !0, g(s, m(e)));
			},
			onPointerUp: () => {
				s !== null && (c(null), l.current && r.commit(`${r.name}: ${p}`));
			},
			onPointerCancel: () => c(null)
		};
		return /* @__PURE__ */ e.createElement("div", {
			ref: i,
			style: {
				position: "absolute",
				inset: 0,
				pointerEvents: "none"
			}
		}, a && /* @__PURE__ */ e.createElement("div", {
			"data-testid": "gmic-place-layer",
			style: {
				position: "absolute",
				left: d.x,
				top: d.y,
				width: d.w,
				height: d.h,
				pointerEvents: "auto",
				cursor: t.cursors.resolve("crosshair"),
				touchAction: "none"
			},
			onPointerDown: (e) => {
				let t = m(e);
				e.currentTarget.setPointerCapture?.(e.pointerId), f([...u, n === "warp" ? [...t, ...t] : [...t, ...o]]), l.current = !0, c(u.length);
			},
			...ee
		}), /* @__PURE__ */ e.createElement("svg", { style: {
			position: "absolute",
			inset: 0,
			width: "100%",
			height: "100%",
			overflow: "visible",
			pointerEvents: "none"
		} }, n === "warp" && u.map(([t, n, r, i], a) => /* @__PURE__ */ e.createElement(v, {
			key: `shift${a}`,
			from: h(r, i),
			to: h(t, n),
			dashed: !0
		})), u.map((t, i) => /* @__PURE__ */ e.createElement(_, {
			key: i,
			at: h(t[0], t[1]),
			swatch: n === "colour" ? mn(t.slice(2)) : void 0,
			hot: s === i,
			label: `${r.name}: ${p} ${i + 1}`,
			role: "slider",
			valueText: `${Math.round(t[0])} %, ${Math.round(t[1])} %`,
			title: "Drag to move; double-click to remove",
			onPointerDown: (e) => {
				e.stopPropagation(), e.currentTarget.setPointerCapture?.(e.pointerId), l.current = !1, c(i);
			},
			onDoubleClick: () => {
				f(u.filter((e, t) => t !== i)), r.commit(`${r.name}: ${p} removed`);
			},
			...ee
		}))));
	};
}
//#endregion
//#region src/interactive/index.ts
var yn = [
	{
		command: "fx_curves_interactive",
		settings: [Ht],
		job: (e, t, n) => Ut(t, n),
		Panel: Qt
	},
	{
		command: "fx_warp_interactive",
		settings: [],
		job: (e, t, n, r) => Kt(n, r),
		Panel: _n("warp"),
		Canvas: vn("warp")
	},
	{
		command: "fx_colorize_interactive",
		settings: [qt],
		job: (e, t, n, r) => Jt(t, n, r),
		previewScale: "whole",
		Panel: _n("colour"),
		Canvas: vn("colour")
	}
], bn = new Map(yn.map((e) => [e.command, e]));
function W(e) {
	return bn.get(e);
}
function xn(e) {
	return !e.interactive || bn.has(e.command);
}
//#endregion
//#region src/jobs.ts
function Sn(e, t, n = e.command) {
	let r = We(e.params, t), i = r.length > 0 ? `${n} ${r.join(",")}` : n, a = e.settingsFile;
	return a ? {
		kind: "line",
		line: `${Cn(a, r.slice(0, -2))}\n${i}`
	} : {
		kind: "line",
		line: i
	};
}
function Cn(e, t) {
	return `m "${e.reader} : ${e.empty} sh. ${e.row},${e.row},0,0 f. ${t.join(",")} rm."`;
}
function wn(e, t) {
	return {
		kind: "script",
		source: e,
		args: Ge(w(e), t)
	};
}
function Tn(e, t, n) {
	let r = re(e, t);
	if (!r) throw Error(`No filter "${t}". gmic filters <words> searches them.`);
	return Sn(r, $e(r.params, n));
}
function En(e, t, n, r) {
	let i = n;
	if (i === null) {
		let n = ct(e, t ?? "");
		if (!n) throw Error(`No script "${t}". gmic scripts lists them.`);
		i = n.source;
	}
	return wn(i, $e(w(i), r));
}
function Dn(e, t) {
	return e.kind === "script" ? w(e.source) : t && b(t, e)?.params || [];
}
var On = (e, t) => Array.isArray(e) && e.every((e) => typeof e == "number" && Number.isFinite(e)) && (t === void 0 || e.length === t);
function kn(e, t) {
	switch (e.kind) {
		case "float":
		case "int":
		case "choice": return typeof t == "number" && Number.isFinite(t);
		case "bool": return typeof t == "boolean";
		case "text": return typeof t == "string";
		case "color": return On(t) && t.length >= 3;
		case "point": return On(t, 2);
	}
}
function G(e, t) {
	let n = ze(e);
	for (let r of e) D(r) && kn(r, t[r.name]) && (n[r.name] = t[r.name]);
	return n;
}
function An(e, t, n) {
	if (!n) return t;
	let r = { ...t };
	for (let t of e) t.kind === "point" && On(r[t.name], 2) && (r[t.name] = n(r[t.name]));
	return r;
}
function jn(e, t, n) {
	return F(e).map((e) => {
		if (e.kind === "script") {
			let t = w(e.source);
			return {
				kind: "script",
				source: e.source,
				args: Ge(t, An(t, G(t, e.values), n)),
				name: e.name,
				own: !0
			};
		}
		if (!t) throw Error("G'MIC's filter list isn't loaded.");
		let r = b(t, e);
		if (!r) throw Error(`This G'MIC has no "${e.name}" filter. Update G'MIC's filters in Preferences.`);
		let i = G(r.params, e.values);
		if (r.interactive) {
			let t = W(r.command);
			if (!t) throw Error(`"${r.name}" only works in G'MIC's own window, which Safelight doesn't open.`);
			return {
				...t.job(r, i, e.data, n),
				name: e.name
			};
		}
		return {
			...Sn(r, An(r.params, i, n)),
			name: e.name
		};
	});
}
function Mn(e, t) {
	return t ? F(e).some((e) => {
		if (e.kind !== "filter") return !1;
		let n = b(t, e);
		return n?.interactive === !0 && W(n.command)?.previewScale === "whole";
	}) : !1;
}
//#endregion
//#region src/command.ts
var Nn = "gmic", Pn = (e) => e instanceof Error ? e.message : String(e), Fn = (e) => e instanceof DOMException && e.name === "AbortError";
async function In(e, t, n) {
	let { photos: r } = t;
	if (r.length === 0) throw Error(t.caller === "cli" ? "No photo to run on: open one, or name photos after --." : "No photo to run on: open one in Develop, or select some in the Library.");
	for (let n of r) {
		let r = await t.canSaveBeside(n);
		if (r) throw Error(`${e.displayName(n)}: ${r}`);
	}
	if (!await e.engine.program()) throw new ke();
	let i = [], a = [];
	for (let [o, s] of r.entries()) {
		t.signal.throwIfAborted();
		let c = e.displayName(s), l = r.length > 1 ? ` (${o + 1} of ${r.length})` : "", u = t.progress(`${c}${l}: rendering`);
		try {
			let r = await e.render(s, t.signal);
			u.update(`${c}${l}: running G'MIC`);
			let a = await e.engine.run(r, n, { signal: t.signal }), o = [];
			for (let e of a) o.push(await t.saveBeside(s, new Blob([new Uint8Array(e)], { type: "image/png" }), Nn, "png"));
			i.push(...o), u.done(`${c} → ${o.join(", ")}`);
		} catch (e) {
			if (u.done(), Fn(e) || t.signal.aborted) throw e;
			a.push({
				photo: c,
				error: Pn(e)
			}), t.warn(`${c}: ${Pn(e)}`);
		}
	}
	if (t.result({
		saved: i,
		failed: a
	}), a.length === r.length) throw Error(a.length === 1 ? a[0].error : `G'MIC failed on every photo. The first: ${a[0].error}`);
}
function Ln(e) {
	return {
		name: "gmic",
		summary: "Run G'MIC filters and scripts on photos, each result saved beside its photo",
		usage: [...tt],
		examples: [
			"gmic blur 3 sharpen 50",
			"gmic filters sharpen",
			"gmic filter \"Sharpen [Unsharp Mask]\" radius=2",
			"gmic script Soft Glow strength=0.4"
		],
		subcommands: et.map((e) => ({ ...e })),
		async run(t) {
			let n = it(t.words);
			switch (n.kind) {
				case "usage":
					for (let e of tt) t.print(e);
					return;
				case "status": {
					let n = await e.engine.program();
					if (!n) throw new ke();
					t.print(`G'MIC ${await e.engine.version()}: ${n.path}`);
					return;
				}
				case "update": {
					let n = t.progress("Downloading G'MIC's filter definitions");
					try {
						let n = (await e.engine.update({ signal: t.signal })).categories.reduce((e, t) => e + t.filters.length, 0);
						t.print(`G'MIC's filters are up to date: ${n} filters.`);
					} finally {
						n.done();
					}
					return;
				}
				case "help":
					if (!n.topic) {
						for (let e of tt) t.print(e);
						return;
					}
					t.print(await e.engine.help(n.topic));
					return;
				case "filters": {
					let r = ae(await e.engine.catalogue({ signal: t.signal }), n.search);
					r.length === 0 && t.info(n.search ? `No filter matches "${n.search}".` : "G'MIC lists no filters.");
					for (let e of r) t.print(`${e.category} › ${e.name}   ${e.command}`);
					t.result(r.map((e) => ({
						category: e.category,
						name: e.name,
						command: e.command
					})));
					return;
				}
				case "scripts": {
					let n = e.scripts();
					n.length === 0 && t.info("No scripts yet. Write one in the G'MIC store's Scripts tab.");
					for (let e of n) {
						let n = w(e.source).filter(D).map((e) => e.name);
						t.print(n.length > 0 ? `${e.name}   ${n.join(", ")}` : e.name);
					}
					t.result(n.map((e) => ({ name: e.name })));
					return;
				}
				case "pipeline": return In(e, t, {
					kind: "line",
					line: n.line
				});
				case "filter": return In(e, t, Tn(await e.engine.catalogue({ signal: t.signal }), n.name, n.assignments));
				case "script": return In(e, t, En(e.scripts(), n.name, n.source, n.assignments));
			}
		}
	};
}
var K = (e) => `${j}.${e}`, Rn = "\nif (mode > 0) {\n  vec2 t = (viewUv - area.xy) / area.zw;\n  bool ready = texture(gmicOut, vec2(0.5)).a > 1.5 && (mode == 1 || texture(gmicIn, vec2(0.5)).a > 1.5);\n  if (ready && t.x >= 0.0 && t.y >= 0.0 && t.x <= 1.0 && t.y <= 1.0) {\n    vec2 r = (t - place.xy) / place.zw;\n    bool inside = r.x >= 0.0 && r.y >= 0.0 && r.x <= 1.0 && r.y <= 1.0;\n    vec3 shown = inside ? texture(gmicOut, r).rgb : vec3(0.0);\n    c = mode == 2 ? c + (shown - texture(gmicIn, t).rgb) : shown;\n  }\n}";
function zn() {
	return {
		id: j,
		name: "G'MIC",
		phase: "output-encode",
		priority: 1e5,
		viewOnly: !0,
		space: {
			encoding: "perceptual",
			primaries: "rec709"
		},
		uniforms: [
			{
				key: "mode",
				glslType: "int",
				default: 0
			},
			{
				key: "area",
				glslType: "vec4",
				default: [
					0,
					0,
					1,
					1
				]
			},
			{
				key: "place",
				glslType: "vec4",
				default: [
					0,
					0,
					1,
					1
				]
			}
		],
		textures: [{
			key: "gmicOut",
			kind: "dynamic",
			format: "rgba16f"
		}, {
			key: "gmicIn",
			kind: "dynamic",
			format: "rgba16f"
		}],
		dormantWhen: { mode: 0 },
		glsl: Rn
	};
}
function Bn(e, t, n, r) {
	for (let t = 3; t < e.length; t += 4) e[t] = 2;
	return {
		data: e,
		width: t,
		height: n,
		format: "rgba16f",
		version: r
	};
}
//#endregion
//#region src/preview.ts
var q = [
	0,
	0,
	1,
	1
], Vn = 1048576, Hn = {
	texture: 64 * Vn,
	held: 256 * Vn
}, Un = (e, t) => e * t * 16;
function Wn(e, t = Hn.texture) {
	let n = Math.max(e, 1 / e), r = Math.floor(Math.sqrt(t / 16 * n));
	for (; r > 1 && Un(r, Math.ceil(r / n)) > t;) r--;
	return r;
}
var Gn = ([e, t, n, r]) => e <= .001 && t <= .001 && e + n >= .999 && t + r >= .999, Kn = (e) => e.whole === !0 && !Gn(e.area);
function J(e) {
	let t = Kn(e) ? "whole" : e.area;
	return JSON.stringify([
		F(e.stack),
		e.frame,
		e.upstream,
		t,
		e.maxEdge
	]);
}
function qn(e) {
	let [t, n, r, i] = e;
	return ([e, a]) => [(e / 100 - t) / r * 100, (a / 100 - n) / i * 100];
}
function Jn(e, t, n) {
	let r = t / n;
	return Math.abs(r - e) < 1e-6 ? q : r > e ? [
		0,
		(1 - e / r) / 2,
		1,
		e / r
	] : [
		(1 - r / e) / 2,
		0,
		r / e,
		1
	];
}
function Yn(e, t) {
	let n = de(e, 1 / 255), r = e.width === t.width && e.height === t.height;
	for (let e = 0; e < n.length; e += 4) {
		let i = Math.min(1, Math.max(0, n[e + 3]));
		if (i < 1) for (let a = 0; a < 3; a++) n[e + a] = n[e + a] * i + (r ? t.rgba[e + a] * (1 - i) : 0);
		n[e + 3] = 1;
	}
	return {
		rgba: n,
		width: e.width,
		height: e.height
	};
}
var Xn = (e) => e instanceof Error ? e.message : String(e), Zn = 4, Qn = class {
	io;
	limits;
	request = null;
	shown = null;
	kept = [];
	made = 0;
	timer = null;
	running = !1;
	generation = 0;
	stopped = !1;
	drawn = "";
	failed = !1;
	constructor(e, t = Hn) {
		this.io = e, this.limits = t;
	}
	view(e, t) {
		let n = t?.area ?? q, r = t?.place ?? q, i = e === 0 ? null : t?.variant ?? null, a = e === 0 ? "" : JSON.stringify([
			e,
			n,
			r,
			i
		]);
		a !== this.drawn && (this.drawn = a, this.io.view(e, n, r, i));
	}
	hide() {
		this.view(0, null), this.shown = null;
	}
	forgetAll() {
		this.hide();
		for (let e of this.kept) this.io.forget(e.variant);
		this.kept = [];
	}
	show(e) {
		this.kept = [...this.kept.filter((t) => t !== e), e], this.shown = e, this.view(e.overlaid ? 2 : 1, e), this.failed && this.status({
			busy: !1,
			error: null
		});
	}
	status(e) {
		this.failed = e.error !== null, this.io.status(e);
	}
	makeRoom(e) {
		let t = this.kept.reduce((e, t) => e + t.bytes, 0);
		for (; this.kept.length > 0 && t + e > this.limits.held;) {
			let e = this.kept.shift();
			t -= e.bytes, this.io.forget(e.variant);
		}
	}
	keep(e) {
		for (this.kept.push(e); this.kept.length > Zn;) this.io.forget(this.kept.shift().variant);
	}
	update(e) {
		if (this.stopped) return;
		if (!e || F(e.stack).length === 0) {
			this.request = null, this.clearTimer(), this.generation++, this.hide(), this.status({
				busy: !1,
				error: null
			});
			return;
		}
		this.request = e, this.kept.length > 0 && this.kept[0].frame !== e.frame && this.forgetAll();
		let t = this.shown;
		if (e.held) {
			this.clearTimer(), t?.sameSize && this.view(2, t);
			return;
		}
		let n = this.kept.find((t) => t.key === J(e));
		n ? (this.clearTimer(), this.running || this.show(n)) : (t && t.upstream !== e.upstream && t.sameSize && this.view(2, t), this.schedule(this.io.delay));
	}
	dispose() {
		this.update(null), this.forgetAll(), this.stopped = !0;
	}
	clearTimer() {
		this.timer !== null && clearTimeout(this.timer), this.timer = null;
	}
	schedule(e) {
		this.clearTimer(), this.timer = setTimeout(() => {
			this.timer = null, this.start();
		}, e);
	}
	async start() {
		let e = this.request;
		if (this.running || !e || e.held) return;
		let t = J(e), n = this.kept.find((e) => e.key === t);
		if (n) return this.show(n);
		this.running = !0;
		let r = this.generation;
		this.status({
			busy: !0,
			error: null
		});
		try {
			let n = Kn(e), i = n ? await this.io.captureWhole() : await this.io.capture(e.maxEdge);
			if (r !== this.generation) return;
			if (!i) {
				this.status({
					busy: !1,
					error: null
				});
				return;
			}
			let a = await this.io.run(ue(i.rgba, i.width, i.height, 255), e.stack, qn(i.area));
			if (r !== this.generation) return;
			let o = Un(a.width, a.height), s = Un(i.width, i.height), c = o + s;
			if (Math.max(o, s) > this.limits.texture || c > this.limits.held) throw Error(`G'MIC's result, ${a.width} × ${a.height}, is too big to preview. Choose a smaller Preview size in Preferences ▸ G'MIC.`);
			let l = a.width === i.width && a.height === i.height, u = l ? q : Jn(i.width / i.height, a.width, a.height), d = `r${++this.made}`, f = Yn(a, i);
			this.makeRoom(c), this.io.upload(d, f, {
				rgba: i.rgba,
				width: i.width,
				height: i.height
			});
			let p = {
				key: t,
				frame: e.frame,
				upstream: e.upstream,
				area: i.area,
				place: u,
				sameSize: l,
				overlaid: n && l,
				variant: d,
				bytes: c
			};
			this.keep(p), this.shown = p;
			let m = this.request, h = m !== null && (m.held || J(m) !== t && m.upstream !== e.upstream) && l;
			this.view(h || p.overlaid ? 2 : 1, p), this.status({
				busy: !1,
				error: null
			});
		} catch (e) {
			if (r !== this.generation) return;
			this.hide(), this.status({
				busy: !1,
				error: Xn(e)
			});
		} finally {
			this.running = !1;
			let e = this.request;
			e && !e.held && r === this.generation && J(e) !== t ? this.schedule(0) : e && !e.held && r !== this.generation && this.schedule(this.io.delay);
		}
	}
}, $n = 65535;
function er(e) {
	if (!e || e.stack.length === 0) return null;
	let t = typeof e.currentIndex == "number" ? Math.trunc(e.currentIndex) : NaN, n = Number.isNaN(t) ? e.stack.length - 1 : Math.min(Math.max(t, 0), e.stack.length - 1);
	return e.stack[n].paramBag ?? null;
}
function tr(e) {
	return {
		id: "gmic.export",
		label: "G'MIC",
		settings: [{
			key: "enabled",
			label: "Apply G'MIC filters",
			hint: "Each photo's G'MIC panels, as it shows them in Develop.",
			type: "boolean",
			default: !0
		}],
		async processPixels(t, n, r) {
			if (r.enabled === !1) return;
			let i = Ct(e.installed(), er(await e.editState(n.id)));
			if (i.length === 0) return;
			let a = jn(i, i.some((e) => e.kind === "filter") ? await e.catalogue() : null), { width: o, height: s } = t, c = ue(t.data, o, s, 255 / $n), l = await e.runStack(c, a, { vars: Te(o, s) }), u = new Float32Array(t.data.length);
			for (let e = 0; e < u.length; e++) u[e] = t.data[e] / $n;
			let d = Yn(l, {
				rgba: u,
				width: o,
				height: s
			}), f = new Uint16Array(d.rgba.length);
			for (let e = 0; e < f.length; e++) f[e] = Math.round(Math.min(1, Math.max(0, d.rgba[e])) * $n);
			return {
				...t,
				data: f,
				width: d.width,
				height: d.height
			};
		}
	};
}
//#endregion
//#region src/render.ts
var nr = [
	{
		value: "full",
		label: "Full size"
	},
	{
		value: "4096",
		label: "4096 px"
	},
	{
		value: "2048",
		label: "2048 px"
	},
	{
		value: "1024",
		label: "1024 px"
	}
];
function rr(e) {
	let t = e.get("size", null);
	return typeof t == "number" && t > 0 ? t : null;
}
function ir(e, t) {
	e.set("size", t === "full" ? null : Number(t));
}
async function ar(e, t, n) {
	let [r] = await e.export.renderPhotos([t], {
		format: "image/png",
		pngBitDepth: n.bits,
		colorSpace: "srgb",
		includeMetadata: !1,
		sharpenAmount: 0,
		longEdge: n.longEdge
	}, void 0, {
		processors: !1,
		signal: n.signal
	});
	if (n.signal?.aborted) throw new DOMException("Stopped", "AbortError");
	if (!r?.blob) throw Error("Safelight couldn't render the photo.");
	return new Uint8Array(await r.blob.arrayBuffer());
}
//#endregion
//#region src/download.ts
var Y = "https://gmic.eu/download.html", or = "brew install gmic";
function sr(e, t) {
	let n = e ?? "";
	return n === "win32" || !n && /Windows/i.test(t) ? "windows" : n === "darwin" || !n && /Mac OS X|Macintosh/i.test(t) ? "mac" : "linux";
}
function cr() {
	return sr(window.safelightNative?.platform, navigator.userAgent);
}
var lr = (e) => e.split(".").map(Number);
function ur(e, t) {
	let [n, r] = [lr(e), lr(t)];
	for (let e = 0; e < Math.max(n.length, r.length); e++) if ((n[e] ?? 0) !== (r[e] ?? 0)) return (n[e] ?? 0) > (r[e] ?? 0);
	return !1;
}
function dr(e) {
	let t = null;
	for (let n of e.matchAll(/windows\/gmic_(\d+(?:\.\d+)+)_cli_win64\.zip/g)) (!t || ur(n[1], t)) && (t = n[1]);
	return t ? `https://gmic.eu/get_file.php?file=windows/gmic_${t}_cli_win64.zip` : null;
}
async function fr(e) {
	try {
		let t = await e(Y);
		return t.ok ? dr(await t.text()) ?? "https://gmic.eu/download.html" : Y;
	} catch {
		return Y;
	}
}
//#endregion
//#region src/Setup.tsx
var pr = (e) => e instanceof Error ? e.message : String(e);
function mr(t) {
	let [n, r] = e.useState(void 0), [i, a] = e.useState(""), o = e.useCallback(async () => {
		let e = await t.engine.program();
		r(e), a(""), e && t.engine.version().then(a, () => a(""));
	}, [t]);
	return e.useEffect(() => void o(), [o]), {
		program: n,
		version: i,
		refresh: o
	};
}
function hr(n) {
	let r = t.ui, [i, a] = e.useState(null), o = (e) => async () => {
		a(null);
		try {
			await e(), n.deps.engine.reset(), n.onChange();
		} catch (e) {
			a(pr(e));
		}
	}, s = o(async () => {
		await t.programs.locate("gmic") || a("No gmic program was found where programs usually are, or it wasn't allowed. Choose it yourself.");
	}), c = o(() => t.programs.pick({
		title: "Choose the gmic program",
		replacing: n.program?.token ?? null
	})), l = o(async () => {
		n.program && await t.programs.forget(n.program.token);
	});
	return /* @__PURE__ */ e.createElement(r.Section, { title: "G'MIC program" }, /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, n.program ? /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement("div", { style: {
		display: "grid",
		wordBreak: "break-all"
	} }, /* @__PURE__ */ e.createElement(r.Text, {
		tone: "muted",
		selectable: !0
	}, n.version ? `G'MIC ${n.version}` : "G'MIC", " · ", n.program.path)), /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		onClick: c
	}, "Change…"), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: l
	}, "Forget"))) : /* @__PURE__ */ e.createElement(vr, {
		find: s,
		choose: c
	}), i && /* @__PURE__ */ e.createElement(r.Text, {
		role: "alert",
		selectable: !0
	}, i)));
}
var gr = {
	margin: 0,
	paddingLeft: 18,
	listStyleType: "decimal",
	display: "grid",
	gap: 6
}, _r = (e) => void window.open(e, "_blank", "noopener,noreferrer");
function vr(n) {
	let r = t.ui, i = e.useMemo(cr, []), [a, o] = e.useState(null), [s, c] = e.useState(!1), l = {
		...gr,
		fontSize: r.tokens.textSm
	}, u = async () => {
		o("Looking up the newest G'MIC…");
		let e = await fr((e) => t.network.fetch(e));
		_r(e), o(e === "https://gmic.eu/download.html" ? "gmic.eu's download page is open in your browser: get the command-line (CLI) zip for Windows." : "Your browser is downloading the zip.");
	}, d = async () => {
		await navigator.clipboard.writeText(or), c(!0);
	}, f = /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "G'MIC is a free program, from gmic.eu, that this panel runs. Set it up once:");
	return i === "windows" ? /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, f, /* @__PURE__ */ e.createElement("ol", { style: l }, /* @__PURE__ */ e.createElement("li", null, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "primary",
		onClick: () => void u()
	}, "Download G'MIC")), /* @__PURE__ */ e.createElement("li", null, "Unzip it into a folder you keep, such as Documents\\G'MIC."), /* @__PURE__ */ e.createElement("li", null, "Choose gmic.exe in that folder.", /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		onClick: n.choose
	}, "Choose…"), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: n.find
	}, "Find G'MIC")))), a && /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, a)) : i === "mac" ? /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, f, /* @__PURE__ */ e.createElement("ol", { style: l }, /* @__PURE__ */ e.createElement("li", null, "Install it with Homebrew: in the Terminal app, run", /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement("div", { style: {
		flex: 1,
		minWidth: 0
	} }, /* @__PURE__ */ e.createElement(r.TextArea, {
		mono: !0,
		readOnly: !0,
		rows: 1,
		"aria-label": "Homebrew command",
		value: or,
		onChange: () => {}
	})), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => void d()
	}, s ? "Copied" : "Copy"))), /* @__PURE__ */ e.createElement("li", null, "Then find it here.", /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "primary",
		onClick: n.find
	}, "Find G'MIC"), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		onClick: n.choose
	}, "Choose…")))), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "No Homebrew yet? It installs from brew.sh.")) : /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, f, /* @__PURE__ */ e.createElement("ol", { style: l }, /* @__PURE__ */ e.createElement("li", null, "Install your distribution's gmic package, such as sudo apt install gmic or sudo dnf install gmic."), /* @__PURE__ */ e.createElement("li", null, "Then find it here.", /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "primary",
		onClick: n.find
	}, "Find G'MIC"), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		onClick: n.choose
	}, "Choose…"), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => _r(Y)
	}, "Download page")))));
}
//#endregion
//#region src/Prefs.tsx
var X = "previewSize", yr = [
	{
		value: "screen",
		label: "As shown on screen"
	},
	{
		value: "2048",
		label: "2048 px at most"
	},
	{
		value: "1024",
		label: "1024 px at most (fastest)"
	}
];
function br(e, t) {
	let n = e.get(X, "screen"), r = typeof n == "string" && /^\d+$/.test(n) ? Number(n) : Infinity;
	return Math.max(64, Math.round(Math.min(t, r)));
}
function xr(n) {
	let r = t.ui, i = V((e) => e.catalogue), a = V((e) => e.problem), o = V((e) => e.loading), s = i?.categories.reduce((e, t) => e + t.filters.length, 0) ?? 0, c = o ? void 0 : i ? `${s} filters${i.version ? `, for G'MIC ${i.version}` : ""}.` : a ? a.needsUpdate ? "G'MIC's filter list comes with its update, which hasn't been downloaded yet." : a.text : void 0;
	return /* @__PURE__ */ e.createElement(r.Section, { title: "Filters" }, /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, o && /* @__PURE__ */ e.createElement(r.ProgressBar, {
		indeterminate: !0,
		label: "Reading G'MIC's filters…"
	}), /* @__PURE__ */ e.createElement(r.Field, { hint: c }, /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		disabled: o,
		onClick: () => void B(n.deps, !0)
	}, i ? "Update filters" : "Download filters")))));
}
function Sr(n) {
	let r = t.ui, [i, a] = e.useState(n.value);
	return /* @__PURE__ */ e.createElement(r.Field, {
		label: n.label,
		hint: n.hint
	}, /* @__PURE__ */ e.createElement(r.Select, {
		ariaLabel: n.label,
		value: i,
		options: n.options.map((e) => ({ ...e })),
		onChange: (e) => {
			a(e), n.onChange(e);
		}
	}));
}
function Cr(n) {
	let r = t.ui, { program: i, version: a, refresh: o } = mr(n.deps);
	return i === void 0 ? null : /* @__PURE__ */ e.createElement(r.Stack, { gap: 12 }, /* @__PURE__ */ e.createElement(hr, {
		deps: n.deps,
		program: i,
		version: a,
		onChange: () => {
			o(), B(n.deps);
		}
	}), i && /* @__PURE__ */ e.createElement(xr, { deps: n.deps }), /* @__PURE__ */ e.createElement(r.Section, { title: "Preview" }, /* @__PURE__ */ e.createElement(Sr, {
		label: "Preview size",
		hint: "How large a picture G'MIC previews in Develop. Smaller is faster; exports always run at full size.",
		value: String(t.settings.get(X, "screen")),
		options: yr,
		onChange: (e) => t.settings.set(X, e)
	})), /* @__PURE__ */ e.createElement(r.Section, { title: "gmic command" }, /* @__PURE__ */ e.createElement(Sr, {
		label: "Render at",
		hint: "The size the gmic command in the Terminal and at the command line runs at, each result saved beside its photo.",
		value: String(rr(t.settings) ?? "full"),
		options: nr,
		onChange: (e) => ir(t.settings, e)
	})));
}
//#endregion
//#region src/ParamControls.tsx
function wr(n) {
	let r = t.ui, [i, a] = dn(n.value), o = n.value.length > 3 ? n.value[3] : null;
	return /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement("div", { style: {
		flex: 1,
		minWidth: 0
	} }, /* @__PURE__ */ e.createElement(r.ColourField, {
		label: n.name,
		hue: i.hue,
		saturation: i.saturation,
		lightness: i.lightness,
		pick: sn,
		onChange: (e) => {
			let t = a(e);
			n.onChange(o === null ? t : [...t, o]);
		},
		onCommit: n.onCommit
	})), o !== null && /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "Opacity"), /* @__PURE__ */ e.createElement(r.NumberInput, {
		value: o,
		min: 0,
		max: 255,
		width: "4.5em",
		"aria-label": `${n.name} opacity`,
		onBlur: n.onCommit,
		onChange: (e) => n.onChange([...n.value.slice(0, 3), Math.max(0, Math.min(255, e))])
	})));
}
function Tr(e) {
	if (e.kind === "int") return 1;
	let t = Math.max((e.max - e.min) / 200, 1e-4), n = 10 ** Math.floor(Math.log10(t)), r = Number(([
		1,
		2,
		5
	].map((e) => e * n).find((e) => e >= t) ?? 10 * n).toPrecision(1)), i = (e) => Math.abs(e - Math.round(e / r) * r) > r * 1e-6;
	for (; (i(e.min) || i(e.default)) && r > 1e-4;) r = Number((r / 10).toPrecision(1));
	return r;
}
function Er(e, t, n) {
	let r = (String(n).split(".")[1] ?? "").length;
	return Number((Math.round((e - t) / n) * n + t).toFixed(r));
}
var Dr = .01, Or = (e) => Number(e.toFixed(2)), kr = (e) => e.includes("%") ? e : `${e} (%)`, Ar = (e) => e.kind === "float" || e.kind === "int", jr = (e) => e.kind === "note" || e.kind === "fixed" || e.kind === "link";
function Mr(e) {
	let t = [];
	return e.forEach((e, n) => {
		if (jr(e)) return;
		let r = t.at(-1);
		r && Ar(e) && Ar(r[0].p) ? r.push({
			p: e,
			i: n
		}) : t.push([{
			p: e,
			i: n
		}]);
	}), t;
}
function Nr(n) {
	let r = t.ui, { Slider: i } = t.components, a = (e, t) => {
		n.onChange(e, t), n.onCommit(e);
	}, o = ({ p: t, i: o }) => {
		switch (t.kind) {
			case "float":
			case "int": {
				let r = Tr(t);
				return /* @__PURE__ */ e.createElement(i, {
					key: o,
					label: t.name,
					value: Er(Number(n.values[t.name] ?? t.default), t.min, r),
					min: t.min,
					max: t.max,
					step: r,
					defaultValue: t.default,
					onChange: (e) => n.onChange(t.name, t.kind === "int" ? Math.round(e) : e),
					onCommit: () => n.onCommit(t.name)
				});
			}
			case "bool": return /* @__PURE__ */ e.createElement(r.Toggle, {
				key: o,
				label: t.name,
				checked: n.values[t.name] === !0,
				onChange: (e) => a(t.name, e)
			});
			case "choice": return /* @__PURE__ */ e.createElement(r.Field, {
				key: o,
				label: t.name
			}, /* @__PURE__ */ e.createElement(r.Select, {
				ariaLabel: t.name,
				value: String(n.values[t.name] ?? t.default),
				options: t.choices.map((e, t) => ({
					value: String(t),
					label: e
				})),
				onChange: (e) => a(t.name, Number(e))
			}));
			case "color": {
				let r = n.values[t.name];
				return /* @__PURE__ */ e.createElement(wr, {
					key: o,
					name: t.name,
					value: Array.isArray(r) ? r : t.default,
					onChange: (e) => n.onChange(t.name, e),
					onCommit: () => n.onCommit(t.name)
				});
			}
			case "point": {
				let i = n.values[t.name], [a, s] = (Array.isArray(i) ? i : t.default).map(Or);
				return /* @__PURE__ */ e.createElement(r.Field, {
					key: o,
					label: kr(t.name)
				}, /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "X"), /* @__PURE__ */ e.createElement(r.NumberInput, {
					value: a,
					step: Dr,
					width: "5em",
					"aria-label": `${t.name} x`,
					onBlur: () => n.onCommit(t.name),
					onChange: (e) => n.onChange(t.name, [e, s])
				}), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "Y"), /* @__PURE__ */ e.createElement(r.NumberInput, {
					value: s,
					step: Dr,
					width: "5em",
					"aria-label": `${t.name} y`,
					onBlur: () => n.onCommit(t.name),
					onChange: (e) => n.onChange(t.name, [a, e])
				})));
			}
			case "text": return /* @__PURE__ */ e.createElement(r.Field, {
				key: o,
				label: t.name
			}, /* @__PURE__ */ e.createElement(r.TextInput, {
				"aria-label": t.name,
				value: String(n.values[t.name] ?? t.default),
				onBlur: () => n.onCommit(t.name),
				onChange: (e) => n.onChange(t.name, e)
			}));
			case "separator": return /* @__PURE__ */ e.createElement("div", {
				key: o,
				style: { height: 4 }
			});
			case "note":
			case "fixed":
			case "link": return null;
		}
	};
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, Mr(n.params).map((t) => Ar(t[0].p) ? /* @__PURE__ */ e.createElement(r.Stack, {
		key: `s${t[0].i}`,
		gap: 2
	}, t.map(o)) : o(t[0])));
}
//#endregion
//#region src/Overlay.tsx
var Pr = {
	encoding: "perceptual",
	primaries: "rec709"
};
function Fr(e, t) {
	return [
		(e.x - t.x) / t.w,
		(e.y - t.y) / t.h,
		e.w / t.w,
		e.h / t.h
	];
}
function Ir(e, t) {
	return JSON.stringify([
		e,
		t.crop,
		t.straighten,
		t.transform,
		t.uprightMode,
		t.guidedLines
	]);
}
var Lr = (e) => Object.entries(e).some(([e, t]) => t && !e.startsWith("gmic.f."));
function Rr(e, t, n) {
	let r = Object.keys(n).filter((e) => !e.startsWith(`${j}.`)).sort().map((e) => [e, n[e]]);
	return JSON.stringify([
		e,
		t,
		r
	]);
}
function zr(n, r) {
	let i = e.useRef(r);
	i.current = r;
	let a = e.useRef(null);
	e.useEffect(() => {
		let e = 0, r = new Qn({
			delay: 120,
			async capture(e) {
				let { rect: n, imageRect: r } = i.current;
				if (!n || !r) return null;
				let a = t.stores.useDevelopStore.getState().params, o = await t.develop.captureFloatFrame(a, {
					point: "pre-output",
					space: Pr,
					maxEdge: e
				});
				return o ? {
					rgba: o.data,
					width: o.width,
					height: o.height,
					area: Fr(n, r)
				} : null;
			},
			async captureWhole() {
				let { photoId: e, params: n, paramBag: r } = t.stores.useDevelopStore.getState();
				if (!e) return null;
				let i = await t.develop.renderPhotoFloatFrame(e, n, {
					point: "pre-output",
					space: Pr,
					paramBag: r
				});
				return i ? {
					rgba: i.data,
					width: i.width,
					height: i.height,
					area: [
						0,
						0,
						1,
						1
					]
				} : null;
			},
			run(e, t, r) {
				let i = jn(t, z().getState().catalogue, r);
				return n.engine.runStack(e, i, { vars: Te(e.width, e.height, !0) });
			},
			upload(n, r, i) {
				e++, t.setStageTexture(j, "gmicOut", Bn(r.rgba, r.width, r.height, e), n), t.setStageTexture(j, "gmicIn", Bn(i.rgba, i.width, i.height, e), n);
			},
			forget(e) {
				t.setStageTexture(j, "gmicOut", null, e), t.setStageTexture(j, "gmicIn", null, e);
			},
			view(e, n, r, i) {
				t.develop.setViewValues(e === 0 ? null : {
					[K("mode")]: e,
					[K("area")]: [...n],
					[K("place")]: [...r],
					[K("gmicOut")]: i,
					[K("gmicIn")]: i
				});
			},
			status: (e) => z().setState({ status: e })
		});
		return a.current = r, () => {
			r.dispose(), a.current = null, t.develop.setViewValues(null);
		};
	}, [n]);
	let o = H(), s = t.stores.useDevelopStore((e) => e.photoId), c = t.stores.useDevelopStore((e) => e.params), l = t.stores.useDevelopStore((e) => e.paramBag), u = t.stores.useDevelopStore((e) => e.bypassedPanels), d = V((e) => e.catalogue), [f, p] = e.useState(() => t.settings.get(X, "screen"));
	e.useEffect(() => t.settings.onChange((e, t) => e === "previewSize" && p(t)), []);
	let { rect: m, imageRect: h, nonce: g } = r;
	e.useEffect(() => {
		let e = a.current;
		if (!e) return;
		let n = Ct(o, l, (e) => u[M(e)] === !0);
		if (!s || !m || !h || n.length === 0) return e.update(null);
		if (!d && n.some((e) => e.kind === "filter")) return R(), e.update(null);
		let r = Math.max(m.w, m.h) * (window.devicePixelRatio || 1);
		e.update({
			stack: n,
			frame: Ir(s, c),
			upstream: Rr(s, c, l),
			held: Lr(u),
			area: Fr(m, h),
			maxEdge: Math.min(br(t.settings, r), Wn(m.w / m.h)),
			whole: Mn(n, d)
		});
	}, [
		n,
		o,
		s,
		c,
		l,
		u,
		d,
		m,
		h,
		g,
		f
	]);
}
var Br = [-200, 300];
function Vr(n) {
	let r = e.useRef(null), [i, a] = e.useState(null), o = t.stores.useDevelopStore((e) => e.paramBag[M(n.item.id)]), s = V((e) => e.catalogue), c = P({ [M(n.item.id)]: o }, n.item.id), l = Dn(n.item, s), u = G(l, c?.values ?? {}), d = l.filter((e) => e.kind === "point");
	if (!c?.on || d.length === 0) return null;
	let f = (e) => {
		let t = r.current;
		return t ? on(t, e, n.image, Br) : null;
	}, p = (e, r) => {
		let i = f(r);
		if (!i) return;
		let a = P(t.stores.useDevelopStore.getState().paramBag, n.item.id);
		t.stores.useDevelopStore.getState().setDynParams(bt(n.item.id, xt(a, e, i.map(Or))));
	}, { HandleDot: m } = t.develop;
	return /* @__PURE__ */ e.createElement("div", {
		ref: r,
		style: {
			position: "absolute",
			inset: 0,
			pointerEvents: "none"
		}
	}, /* @__PURE__ */ e.createElement("svg", { style: {
		position: "absolute",
		inset: 0,
		width: "100%",
		height: "100%",
		overflow: "visible",
		pointerEvents: "none"
	} }, d.map((r) => {
		let [o, s] = u[r.name];
		return /* @__PURE__ */ e.createElement(m, {
			key: r.name,
			at: {
				x: n.image.x + o / 100 * n.image.w,
				y: n.image.y + s / 100 * n.image.h
			},
			hot: i === r.name,
			label: `${n.item.name}: ${r.name}`,
			role: "slider",
			valueText: `${Math.round(o)} %, ${Math.round(s)} %`,
			title: r.name,
			onPointerDown: (e) => {
				e.stopPropagation(), e.currentTarget.setPointerCapture(e.pointerId), a(r.name);
			},
			onPointerMove: (e) => i === r.name && p(r.name, e),
			onPointerUp: (e) => {
				i === r.name && (p(r.name, e), a(null), t.stores.useDevelopStore.getState().commitEdit(`G'MIC: ${n.item.name}: ${r.name.toLowerCase()}`));
			},
			onPointerCancel: () => a(null)
		});
	})));
}
function Hr(n) {
	let r = t.develop.useDevelopOverlay();
	zr(n.deps, r);
	let i = V((e) => e.focus), a = H().find((e) => e.id === i), o = Wr();
	return /* @__PURE__ */ e.createElement(e.Fragment, null, r.rect && /* @__PURE__ */ e.createElement(Kr, { shown: r.rect }), a && r.imageRect && !o && /* @__PURE__ */ e.createElement(qr, {
		item: a,
		image: r.imageRect
	}));
}
var Ur = {
	overlay: Gr,
	zoomable: !0,
	onEscape: () => z().setState({ placing: null })
};
function Wr() {
	let n = V((e) => e.placing !== null), r = t.develop.useCanvasToolHeld(), i = e.useRef(!1);
	return e.useEffect(() => {
		!r && i.current && z().setState({ placing: null });
	}, [r]), e.useEffect(() => {
		if (n) return t.develop.setCanvasTool(Ur), i.current = !0, () => {
			i.current = !1, t.develop.setCanvasTool(null);
		};
	}, [n]), n;
}
function Gr() {
	let n = t.develop.useDevelopOverlay(), r = V((e) => e.placing), i = H().find((e) => e.id === r);
	return i && n.imageRect ? /* @__PURE__ */ e.createElement(qr, {
		item: i,
		image: n.imageRect
	}) : null;
}
function Kr(n) {
	let r = V((e) => e.status.busy);
	if (!t.ui.useDelayedFlag(r, 250)) return null;
	let { x: i, y: a, w: o } = n.shown, { tokens: s } = t.ui;
	return /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement("div", {
		role: "progressbar",
		"aria-label": "G'MIC is working on the preview",
		className: "sl-enter-fade",
		style: {
			position: "absolute",
			left: i,
			top: a,
			width: o,
			height: 2,
			overflow: "hidden",
			pointerEvents: "none"
		}
	}, /* @__PURE__ */ e.createElement("div", {
		className: "sl-indeterminate",
		style: {
			position: "absolute",
			top: 0,
			bottom: 0,
			width: "33.333%",
			background: s.sliderFill
		}
	})), /* @__PURE__ */ e.createElement("div", {
		"aria-hidden": !0,
		className: "sl-enter-fade",
		style: {
			position: "absolute",
			left: i + o - 8,
			top: a + 8,
			transform: "translateX(-100%)",
			pointerEvents: "none"
		}
	}, /* @__PURE__ */ e.createElement(t.ui.Badge, null, /* @__PURE__ */ e.createElement(t.ui.LoadingDots, { label: "G'MIC" }))));
}
function qr(n) {
	let { item: r, image: i } = n, a = t.stores.useDevelopStore((e) => e.paramBag[M(r.id)]), o = V((e) => e.catalogue), s = r.kind === "filter" && o ? b(o, r) ?? void 0 : void 0, c = s?.interactive ? W(s.command) : void 0, l = V((e) => e.placing === r.id);
	if (!c?.Canvas || !s) return /* @__PURE__ */ e.createElement(Vr, {
		item: r,
		image: i
	});
	let u = P({ [M(r.id)]: a }, r.id);
	if (!u?.on && !l) return null;
	let d = c.Canvas;
	return /* @__PURE__ */ e.createElement(d, {
		id: r.id,
		name: r.name,
		filter: s,
		values: G(s.params, u?.values ?? {}),
		data: u?.data,
		image: i,
		setData: (e) => {
			let n = P(t.stores.useDevelopStore.getState().paramBag, r.id);
			t.stores.useDevelopStore.getState().setDynParams(bt(r.id, St(n, e)));
		},
		commit: (e) => void t.stores.useDevelopStore.getState().commitEdit(`G'MIC: ${e}`)
	});
}
//#endregion
//#region src/FilterPanel.tsx
var Jr = {
	actual: "Its settings are in pixels: judge it at 100 %.",
	whole: "Judge it with the whole photo in view: zoomed in, its preview can differ from the export."
};
function Z(e, n) {
	t.stores.useDevelopStore.getState().setDynParams(bt(e, n));
}
function Q(e) {
	t.stores.useDevelopStore.getState().commitEdit(`G'MIC: ${e}`);
}
function Yr(e) {
	Z(e.id, {
		on: !1,
		values: {}
	}), Q(`${e.name} reset`);
}
function Xr(n) {
	let r = t.ui, { item: i } = n, a = t.stores.useDevelopStore((e) => e.paramBag[M(i.id)]), o = V((e) => e.catalogue), s = V((e) => e.problem), c = V((e) => e.status.error), l = P({ [M(i.id)]: a }, i.id), u = e.useMemo(() => Dn(i, o), [i, o]), d = e.useMemo(() => G(u, l?.values ?? {}), [u, l?.values]);
	e.useEffect(() => {
		i.kind === "filter" && R();
	}, [i.kind]);
	let f = i.kind === "filter" && o ? b(o, i) ?? void 0 : void 0;
	if (i.kind === "filter" && !o) return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, s ? s.text : "Reading G'MIC's filters…"), s && /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		onClick: () => an("filters")
	}, "Open the G'MIC store"));
	if (i.kind === "filter" && !f) return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "This G'MIC has no \"", i.name, "\" filter. Update G'MIC's filters in Preferences, or remove it in the G'MIC store."));
	let p = f?.interactive ? W(f.command) : void 0, m = p ? u.filter((e) => "name" in e && p.settings.includes(e.name)) : u, h = (e, t) => Z(i.id, xt(Zr(i.id), e, t)), g = m.flatMap((e) => e.kind === "note" && e.text ? [e.text] : []).join("\n\n"), _ = p?.previewScale ?? f?.previewScale ?? "any", v = _ === "any" ? null : _;
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 8 }, /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		justify: "space-between"
	}, /* @__PURE__ */ e.createElement(r.Toggle, {
		label: "On",
		checked: l?.on === !0,
		onChange: (e) => {
			let t = Zr(i.id);
			Z(i.id, {
				...t,
				on: e,
				values: t?.values ?? d
			}), Q(`${i.name} ${e ? "on" : "off"}`);
		}
	}), (v || g !== "") && /* @__PURE__ */ e.createElement(r.Row, { gap: 4 }, v && /* @__PURE__ */ e.createElement("span", { title: Jr[v] }, /* @__PURE__ */ e.createElement(r.Badge, null, v === "actual" ? "100 %" : "Whole photo")), g !== "" && /* @__PURE__ */ e.createElement("span", { title: g }, /* @__PURE__ */ e.createElement(r.Badge, null, "Notes")))), /* @__PURE__ */ e.createElement(Nr, {
		params: m,
		values: d,
		onChange: h,
		onCommit: (e) => Q(`${i.name}: ${e.toLowerCase()}`)
	}), p?.Panel && f && /* @__PURE__ */ e.createElement(p.Panel, {
		id: i.id,
		name: i.name,
		filter: f,
		values: d,
		data: l?.data,
		setData: (e) => Z(i.id, St(Zr(i.id), e)),
		commit: (e) => Q(e.replace(/^G'MIC: /, ""))
	}), m.length === 0 && !p && /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "No settings."), i.kind === "script" && /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => an("scripts", i.id)
	}, "Edit script…"), l?.on && c && /* @__PURE__ */ e.createElement("div", { style: {
		display: "grid",
		whiteSpace: "pre-wrap"
	} }, /* @__PURE__ */ e.createElement(r.Text, {
		role: "alert",
		selectable: !0
	}, c)));
}
function Zr(e) {
	return P(t.stores.useDevelopStore.getState().paramBag, e);
}
function Qr(t) {
	let n = H().find((e) => e.id === t.id);
	return n ? /* @__PURE__ */ e.createElement("div", {
		style: { padding: 12 },
		onPointerDownCapture: () => z().setState({ focus: t.id })
	}, /* @__PURE__ */ e.createElement(Xr, { item: n })) : null;
}
//#endregion
//#region src/panels.ts
function $r(t) {
	let n = /* @__PURE__ */ new Map();
	return { sync(r, i) {
		let a = new Set(r.map((e) => e.id));
		for (let [e] of n) a.has(e) || (t.dock.isPanelOpen(M(e)) && t.dock.togglePanel(M(e)), t.unregisterPanel(M(e)), n.delete(e));
		r.forEach((r, a) => {
			let o = n.get(r.id);
			o !== r.name && (t.registerPanel({
				id: M(r.id),
				title: r.name,
				component: () => e.createElement(Qr, { id: r.id }),
				order: 200 + a,
				defaultDock: {
					module: "develop",
					direction: "right"
				},
				modules: ["develop"],
				onReset: () => Yr(r),
				ownsBag: [M(r.id)]
			}), n.set(r.id, r.name), o === void 0 && i && !t.dock.isPanelOpen(M(r.id)) && t.dock.togglePanel(M(r.id)));
		});
	} };
}
//#endregion
//#region src/Store.tsx
var ei = 150, $ = "", ti = {
	flex: 1,
	minWidth: 0,
	display: "flex",
	flexWrap: "wrap",
	alignItems: "baseline",
	columnGap: 6
};
function ni(e, t, n) {
	let r = (t) => e.some((e) => e.id !== n && e.kind === "script" && e.name.trim().toLowerCase() === t.toLowerCase());
	if (!r(t)) return t;
	for (let e = 2;; e++) if (!r(`${t} ${e}`)) return `${t} ${e}`;
}
function ri(e) {
	let t = /* @__PURE__ */ new Map();
	return e.map((e) => {
		let n = JSON.stringify([
			e.category,
			e.name,
			e.command
		]), r = t.get(n) ?? 0;
		return t.set(n, r + 1), r === 0 ? n : `${n}#${r}`;
	});
}
function ii(e) {
	return [...new Set(e.categories.map((e) => e.name.split(" › ")[0]))];
}
function ai(n) {
	let r = t.ui, i = V((e) => e.catalogue), [a, o] = e.useState(""), { category: s } = n, c = e.useMemo(() => i ? ae(i, a).filter((e) => s === $ || e.category === s || e.category.startsWith(`${s} › `)) : [], [
		i,
		a,
		s
	]);
	if (!i) return null;
	let l = (e) => n.items.find((t) => t.kind === "filter" && ie(t, e)), u = c.slice(0, ei), d = ri(u);
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.TextInput, {
		value: a,
		placeholder: s === $ ? "Search filters" : `Search ${s}`,
		"aria-label": "Search filters",
		onChange: o
	}), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, c.length === 1 ? "1 filter" : `${c.length} filters`), /* @__PURE__ */ e.createElement("div", {
		role: "list",
		"aria-label": "Filters",
		style: {
			display: "grid",
			gap: 2
		}
	}, u.map((t, i) => {
		let a = l(t);
		return /* @__PURE__ */ e.createElement("div", {
			key: d[i],
			role: "listitem",
			style: {
				display: "flex",
				alignItems: "center",
				gap: 6
			}
		}, /* @__PURE__ */ e.createElement("div", {
			style: ti,
			title: `${t.category} › ${t.name}`
		}, /* @__PURE__ */ e.createElement(r.Text, null, t.name), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, t.category)), a ? /* @__PURE__ */ e.createElement(r.Button, {
			size: "sm",
			variant: "ghost",
			"aria-label": `Remove ${t.name}`,
			onClick: () => U(_t(n.items, a.id))
		}, "Remove") : xn(t) ? /* @__PURE__ */ e.createElement(r.Button, {
			size: "sm",
			"aria-label": `Install ${t.name}`,
			onClick: () => U(ht(n.items, t))
		}, "Install") : /* @__PURE__ */ e.createElement(r.Text, {
			tone: "muted",
			title: "It only works in G'MIC's own window, which Safelight doesn't open."
		}, "Not available"));
	})), c.length > ei && /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, c.length - ei, " more: narrow the search."));
}
function oi(n) {
	let r = t.ui, i = n.items.filter((e) => e.kind === "script"), a = V((e) => e.storeScript), [o, s] = e.useState(a ?? i[0]?.id ?? null);
	e.useEffect(() => {
		a && s(a);
	}, [a]);
	let c = i.find((e) => e.id === o) ?? null, l = c ? w(c.source).filter(D).map((e) => e.name) : [], u = () => {
		let e = gt(n.items, ni(n.items, "New script"), lt);
		U(e), s(e[e.length - 1].id);
	}, d = (e) => c && U(yt(n.items, c.id, e));
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 8 }, /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, i.length > 0 && /* @__PURE__ */ e.createElement(r.Select, {
		ariaLabel: "Script",
		value: c?.id ?? "",
		options: i.map((e) => ({
			value: e.id,
			label: e.name
		})),
		onChange: s
	}), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		title: "A script is G'MIC words run on the photo, each a Develop panel of its own. #@gui lines give it settings, which reach it as $1, $2 and on.",
		onClick: u
	}, "New script"), c && /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => U(_t(n.items, c.id))
	}, "Delete")), c && /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement(r.Field, { label: "Name" }, /* @__PURE__ */ e.createElement(r.TextInput, {
		"aria-label": "Script name",
		value: c.name,
		onChange: (e) => d({ name: e }),
		onBlur: () => d({ name: ni(n.items, c.name.trim() || "Script", c.id) })
	})), /* @__PURE__ */ e.createElement(r.TextArea, {
		mono: !0,
		rows: 20,
		"aria-label": "Script source",
		title: "Changes show in Develop as you type.",
		spellCheck: !1,
		value: c.source,
		onChange: (e) => d({ source: e })
	}), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, l.length > 0 ? `Settings: ${l.join(", ")}.` : "No settings.")));
}
var si = {
	display: "flex",
	alignItems: "center",
	gap: 6,
	padding: "2px 0"
}, ci = {
	cursor: "grab",
	touchAction: "none",
	padding: "0 4px",
	opacity: .6,
	userSelect: "none"
};
function li(n) {
	let r = t.ui, i = e.useRef(null), [a, o] = e.useState(null), s = (e, t) => U(vt(n.items, e, t)), c = (e) => {
		let t = [...i.current?.querySelectorAll("[data-row]") ?? []], n = t.findIndex((t) => {
			let n = t.getBoundingClientRect();
			return e < n.top + n.height / 2;
		});
		return n < 0 ? t.length - 1 : n;
	};
	return n.items.length === 0 ? /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "Nothing installed yet. Install filters, or write a script, and each becomes a Develop panel.")) : /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement("div", {
		ref: i,
		role: "list",
		"aria-label": "Installed",
		title: "They apply in this order, top first."
	}, n.items.map((t, i) => /* @__PURE__ */ e.createElement("div", {
		key: t.id,
		"data-row": !0,
		role: "listitem",
		style: {
			...si,
			opacity: a?.id === t.id ? .5 : 1
		}
	}, /* @__PURE__ */ e.createElement("span", {
		"aria-hidden": !0,
		title: "Drag to reorder",
		style: ci,
		onPointerDown: (e) => {
			e.currentTarget.setPointerCapture(e.pointerId), o({
				id: t.id,
				to: i
			});
		},
		onPointerMove: (e) => a?.id === t.id && o({
			id: t.id,
			to: c(e.clientY)
		}),
		onPointerUp: () => {
			a?.id === t.id && a.to !== i && s(t.id, a.to > i ? a.to - 1 : a.to), o(null);
		},
		onPointerCancel: () => o(null)
	}, "⠿"), /* @__PURE__ */ e.createElement("div", { style: ti }, /* @__PURE__ */ e.createElement(r.Text, null, t.name), t.kind === "script" && /* @__PURE__ */ e.createElement(r.Badge, null, "script")), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		"aria-label": `Move ${t.name} up`,
		disabled: i === 0,
		onClick: () => s(t.id, i - 1)
	}, "↑"), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		"aria-label": `Move ${t.name} down`,
		disabled: i === n.items.length - 1,
		onClick: () => s(t.id, i + 1)
	}, "↓"), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		"aria-label": `Remove ${t.name}`,
		onClick: () => U(_t(n.items, t.id))
	}, "Remove")))));
}
function ui(n) {
	let r = t.ui, i = V((e) => e.catalogue), a = V((e) => e.problem), o = V((e) => e.loading);
	return e.useEffect(R, []), o ? /* @__PURE__ */ e.createElement(r.ProgressBar, {
		indeterminate: !0,
		label: "Reading G'MIC's filters…"
	}) : a || !i ? /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, a?.needsUpdate ? "G'MIC's filter list comes with its update, which hasn't been downloaded yet." : a?.text ?? ""), /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: a?.needsUpdate ? "primary" : void 0,
		onClick: () => void B(n.deps, a?.needsUpdate === !0)
	}, a?.needsUpdate ? "Download filters" : "Try again"))) : null;
}
var di = {
	width: 190,
	flex: "none",
	display: "grid",
	alignContent: "start",
	gap: 2,
	paddingRight: 12,
	overflowY: "auto"
}, fi = {
	justifyContent: "flex-start",
	textAlign: "left"
}, pi = {
	...fi,
	paddingLeft: 18
};
function mi(n) {
	let r = t.ui, i = V((e) => e.catalogue), a = (e) => z().setState({
		storeTab: e,
		storeScript: null
	}), o = (t, i) => /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		full: !0,
		style: fi,
		role: "tab",
		"aria-selected": n.tab === t,
		active: n.tab === t && (t !== "filters" || n.category === $),
		onClick: () => {
			a(t), t === "filters" && n.onCategory($);
		}
	}, i);
	return /* @__PURE__ */ e.createElement("div", {
		role: "tablist",
		"aria-orientation": "vertical",
		style: di
	}, o("filters", "Filters"), n.tab === "filters" && i && ii(i).map((t) => /* @__PURE__ */ e.createElement(r.Button, {
		key: t,
		size: "sm",
		variant: "ghost",
		full: !0,
		active: n.category === t,
		style: pi,
		onClick: () => n.onCategory(t)
	}, t)), o("scripts", "Scripts"), o("installed", `Installed (${n.installed})`));
}
function hi(n) {
	let r = t.ui, i = H(), a = V((e) => e.storeTab), [o, s] = e.useState($), { program: c, version: l, refresh: u } = mr(n.deps);
	return c === void 0 ? null : c ? /* @__PURE__ */ e.createElement("div", { style: {
		display: "flex",
		flex: 1,
		minHeight: 0,
		padding: 16
	} }, /* @__PURE__ */ e.createElement(mi, {
		tab: a,
		category: o,
		installed: i.length,
		onCategory: s
	}), /* @__PURE__ */ e.createElement("div", { style: {
		flex: 1,
		minWidth: 0,
		overflowY: "auto",
		paddingRight: 4
	} }, a === "filters" && /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(ui, { deps: n.deps }), /* @__PURE__ */ e.createElement(ai, {
		items: i,
		category: o
	})), a === "scripts" && /* @__PURE__ */ e.createElement(oi, { items: i }), a === "installed" && /* @__PURE__ */ e.createElement(li, { items: i }))) : /* @__PURE__ */ e.createElement("div", { style: {
		maxWidth: 560,
		padding: 16
	} }, /* @__PURE__ */ e.createElement(hr, {
		deps: n.deps,
		program: null,
		version: l,
		onChange: () => {
			u(), B(n.deps);
		}
	}));
}
//#endregion
//#region src/index.tsx
var gi = "gmic.store-button", _i = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\"><path fill=\"black\" d=\"M3 2h10a1 1 0 0 1 1 1v3h-1.5V3.5h-9v9h9V10H8V8.5h6V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z\"/><circle cx=\"8\" cy=\"8\" r=\"1.6\" fill=\"black\"/></svg>";
function vi(e) {
	return {
		engine: Re(e.programs),
		scripts: () => N(e.settings).filter((e) => e.kind === "script"),
		render: (t, n) => ar(e, t, {
			longEdge: rr(e.settings),
			bits: 16,
			signal: n
		}),
		displayName: (t) => e.catalog.photoDisplayName(t)
	};
}
function yi(e) {
	let t = st(e.settings);
	if (t.length === 0) return;
	let n = N(e.settings);
	for (let e of t) n = gt(n, e.name, e.source);
	pt(e.settings, n), e.settings.set(at, null);
}
function bi(t) {
	n(t), yi(t);
	let r = vi(t);
	nn(r), t.registerProcessingStage(zn()), t.registerExportProcessor(tr({
		installed: () => N(t.settings),
		editState: (e) => t.catalog.getEditState(e),
		catalogue: () => r.engine.catalogue(),
		runStack: (e, t, n) => r.engine.runStack(e, t, n)
	})), t.commands.register(Ln(r)), t.registerSettings({
		title: "G'MIC",
		fields: [],
		component: () => /* @__PURE__ */ e.createElement(Cr, { deps: r }),
		keywords: [
			"gmic",
			"g'mic",
			"filters",
			"scripts"
		]
	}), t.registerWindow({
		id: $t,
		title: "G'MIC store",
		component: () => /* @__PURE__ */ e.createElement(hi, { deps: r }),
		maximizable: !0
	}), t.registerTopBarButton({
		id: gi,
		label: "G'MIC store",
		svg: _i,
		onClick: () => t.windows.toggle($t)
	}), t.registerSlot({
		id: "gmic.canvas",
		slot: "develop-canvas-overlay",
		component: () => /* @__PURE__ */ e.createElement(Hr, { deps: r })
	});
	let i = $r(t);
	i.sync(N(t.settings), !1), t.settings.onChange((e) => {
		e === "installed" && i.sync(N(t.settings), !0);
	});
}
//#endregion
export { _i as ICON, gi as STORE_BUTTON, bi as activate, vi as createDeps };

//# sourceMappingURL=index.js.map