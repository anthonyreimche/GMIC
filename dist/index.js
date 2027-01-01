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
var m = /^\s*"?\s*(?:<(?:small|i|u|font[^>]*|span[^>]*)>\s*)*<b>([^<]{1,60})<\/b>(?:\s*<\/(?:small|i|u|font|span)>)*\s*"?\s*$/i;
function h(e) {
	let t = m.exec(e);
	return t ? {
		kind: "heading",
		text: i(t[1]).replace(/\s*:$/, "")
	} : {
		kind: "note",
		text: i(e)
	};
}
var g = /\s*,?\s*([^=,]+?)\s*=\s*[_~]*([A-Za-z]+)\s*([([{])/y;
function _(e) {
	let t = [], n = /* @__PURE__ */ new Map(), r = 1;
	for (let a of e) {
		let e = 0;
		for (; e < a.length;) {
			g.lastIndex = e;
			let o = g.exec(a);
			if (!o) break;
			let [, u, d, f] = o, m = c(a, g.lastIndex, s[f]);
			if (m < 0) break;
			let _ = a.slice(g.lastIndex, m), v = l(_), y = i(u);
			if (e = m + 1, d === "separator") t.push({ kind: "separator" });
			else if (d === "note") t.push(h(v.join(",")));
			else if (d === "link") t.push({
				kind: "link",
				name: v.length > 1 ? i(v[v.length - 2]) : y,
				url: v[v.length - 1] ?? ""
			});
			else {
				let e = p(y, d, v, r, _);
				if (!e) continue;
				let i = (n.get(y) ?? 0) + 1;
				n.set(y, i), t.push(i > 1 ? {
					...e.param,
					key: `${y}#${i}`
				} : e.param), r += e.slots;
			}
		}
	}
	return t;
}
//#endregion
//#region src/gmic/catalogue.ts
function v(e) {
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
function y(e) {
	let t = /\(\s*([\d.]+)\s*\)\s*([+*]?)\s*$/.exec((e ?? "").split(":")[0]);
	return !t || t[2] ? "any" : Number(t[1]) === 0 ? "actual" : "whole";
}
var b = /* @__PURE__ */ new Set([
	"",
	"_none_",
	"gui_no_preview"
]);
function ee(e, t) {
	if (e === void 0) return t;
	let n = e.split(":")[0].replace(/\(.*$/, "").trim();
	return b.has(n) ? null : n;
}
function te(e) {
	return new Set([...e.matchAll(/^([A-Za-z_][A-Za-z0-9_]*)\s*:[^\n]*\bgui_check_x11_gdi32\s+0\b/gm)].map((e) => e[1]));
}
function ne(e) {
	let t = /for version (\d+(?:\.\d+)*)/.exec(e.slice(0, 2e3))?.[1] ?? "", n = /* @__PURE__ */ new Map(), r = [], o = te(e), s = v(e), c = null, l = () => {
		if (!c) return;
		let { name: e, category: t, command: r, preview: i, previewScale: a, lines: l } = c;
		if (c = null, !r || r === "_none_" || !t) return;
		let u = n.get(t) ?? [], d = {
			name: e,
			category: t,
			command: r,
			params: _(l),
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
			previewScale: y(o[1]),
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
function re(e) {
	return e.categories.flatMap((e) => e.filters);
}
function ie(e, t) {
	let n = t.trim().toLowerCase(), r = re(e);
	return r.find((e) => e.name.toLowerCase() === n) ?? r.find((e) => e.command.toLowerCase() === n) ?? null;
}
var ae = (e, t) => e.command === t.command && e.name === t.name;
function x(e, t) {
	let n = re(e).filter((e) => e.command === t.command);
	return n.find((e) => e.name === t.name) ?? n[0] ?? null;
}
function oe(e, t) {
	let n = t.toLowerCase().split(/\s+/).filter(Boolean);
	return re(e).filter((e) => {
		let t = `${e.name} ${e.category} ${e.command}`.toLowerCase();
		return n.every((e) => t.includes(e));
	});
}
//#endregion
//#region src/gmic/cimg.ts
var S = {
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
S.uint8 = S.uchar, S.int8 = S.char, S.uint16 = S.ushort, S.int16 = S.short, S.uint32 = S.uint, S.int32 = S.int, S.float32 = S.float, S.float64 = S.double;
var se = 10;
function ce(e, t) {
	let n = e.indexOf(se, t);
	if (n < 0) throw Error("G'MIC's image file ends early.");
	return {
		text: new TextDecoder().decode(e.subarray(t, n)).trim(),
		next: n + 1
	};
}
function le(e) {
	let t = new TextEncoder().encode(`1 float little_endian\n${e.width} ${e.height} 1 ${e.channels}\n`), n = new Uint8Array(t.length + e.data.length * 4);
	n.set(t, 0);
	let r = new DataView(n.buffer, t.length);
	for (let t = 0; t < e.data.length; t++) r.setFloat32(t * 4, e.data[t], !0);
	return n;
}
function ue(e) {
	let t = ce(e, 0), n = /^(\d+)\s+(unsigned char|[a-z0-9_]+)\s+(little_endian|big_endian)/.exec(t.text);
	if (!n) throw Error("G'MIC's result isn't an image file Safelight can read.");
	let r = Number(n[1]), i = S[n[2]];
	if (!i) throw Error(`G'MIC's result holds ${n[2]} values, which Safelight can't read.`);
	let a = n[3] === "little_endian", o = new DataView(e.buffer, e.byteOffset, e.byteLength), s = [], c = t.next;
	for (let t = 0; t < r; t++) {
		let t = ce(e, c);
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
function de(e, t, n, r) {
	let i = t * n, a = new Float32Array(i * 3);
	for (let t = 0; t < i; t++) a[t] = e[t * 4] * r, a[i + t] = e[t * 4 + 1] * r, a[2 * i + t] = e[t * 4 + 2] * r;
	return {
		width: t,
		height: n,
		channels: 3,
		data: a
	};
}
function fe(e, t) {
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
var pe = "_safelight_run", me = "_safelight_job", he = /^[A-Za-z_][A-Za-z0-9_]*\s*:/m;
function ge(e) {
	return he.test(e);
}
var C = (e, t) => t ? `${e} ${t}` : e, w = (e) => e.split(/\r?\n/).map((e) => e.trim() === "" ? "" : `  ${e}`).join("\n");
function _e(e, t) {
	return [
		`${pe} :`,
		...t === 16 ? ["  div 257"] : [],
		`  ${e}`,
		"  foreach { cut 0,255 mul 257 }",
		""
	].join("\n");
}
function ve(e, t = 16) {
	let n = (e) => _e(e, t);
	if (e.kind === "line") return `${n(me)}\n${me} :\n${w(e.line)}\n`;
	if (ge(e.source)) {
		if (!/^main\s*:/m.test(e.source)) throw Error("This script defines commands, so it needs one called main: that's where it starts.");
		return `${n(C("main", e.args))}\n${e.source}\n`;
	}
	let r = `${me}_body`;
	return `${n(C(r, e.args))}\n${r} :\n${w(e.source)}\n`;
}
var ye = "_safelight_stack", be = /^main(\s*:)/m;
function xe(e, t = {}) {
	return Se(e, t).text;
}
function Se(e, t) {
	let n = [], r = [], i = [];
	e.forEach((e, t) => {
		let a = e.kind === "script" ? {
			...e,
			source: e.source.replace(/\r\n?/g, "\n")
		} : e, o = `_sl_step_${t + 1}`;
		if (a.kind === "line") n.push(o), i.push(1), r.push(`${o} :\n${w(a.line)}\n`);
		else if (ge(a.source)) {
			if (!be.test(a.source)) throw Error("A script that defines commands needs one called main: that's where it starts.");
			let e = `_sl_main_${t + 1}`;
			n.push(C(e, a.args)), i.push(0), r.push(`${a.source.replace(be, `${e}$1`).replace(/\s*$/, "")}\n`);
		} else n.push(C(o, a.args)), i.push(1), r.push(`${o} :\n${w(a.source)}\n`);
	});
	let a = Object.entries(t).map(([e, t]) => `  ${e}=${t}`), o = [
		`${ye} :`,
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
var Ce = /\*\*\* Error in \.\/_safelight_stack\/_sl_(?:step|main)_(\d+)\/\S*(?: \(file 'job\.gmic', line #(\d+)\))?/g;
function we(e, t, n = {}) {
	let { starts: r } = Se(t, n);
	return e.replace(Ce, (e, n, i) => {
		let a = Number(n) - 1, o = t[a];
		if (!o?.name) return e;
		let s = i === void 0 ? 0 : Number(i) - r[a] + 1, c = o.kind === "script" && o.own && s >= 1 ? `, line ${s}` : "";
		return `*** Error in ${o.name}${c}`;
	});
}
function Te() {
	return [
		"-v",
		"0",
		"-m",
		"job.gmic",
		"input.cimg",
		ye,
		"-o",
		"out.cimg,float32"
	];
}
function Ee(e, t, n = !1) {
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
var De = "_safelight_catalogue";
function Oe() {
	return [
		`${De} :`,
		"  l[] { i cimgz:${_path_rc}update$_version.gmic onfail l[] { it ${_path_rc}update$_version.gmic onfail } }",
		"  if $! o[-1] raw:filters.gmic,uint8 fi",
		""
	].join("\n");
}
function ke() {
	return [
		"-v",
		"0",
		"-m",
		"job.gmic",
		"input.png",
		pe,
		"-o",
		"out.png,16"
	];
}
function T(e) {
	return _(o(e));
}
//#endregion
//#region src/gmic/engine.ts
var Ae = class extends Error {
	constructor() {
		super("G'MIC isn't set up. Set it up in Preferences ▸ G'MIC, or from the G'MIC store."), this.name = "NotSetUpError";
	}
}, je = class extends Error {
	constructor() {
		super("G'MIC has no filter list yet: it comes with G'MIC's update. Run gmic update, or choose Download filters in the G'MIC store."), this.name = "NeedsUpdateError";
	}
}, Me = [
	137,
	80,
	78,
	71,
	13,
	10,
	26,
	10
], Ne = 36e5, E = 3e5;
function Pe(e) {
	if (!(e.length > 24 && Me.every((t, n) => e[n] === t))) throw Error("Safelight's render isn't a PNG.");
	return e[24];
}
var Fe = /\u001b\[[0-9;]*[A-Za-z]/g, Ie = (e) => e.replace(Fe, "").replace(/\r/g, "");
function Le(e) {
	if (e.killed === "timeout") return "G'MIC took too long and was stopped.";
	if (e.killed === "cancelled") return "Stopped.";
	let t = Ie(e.stderr).split("\n").map((e) => e.replace(/^\s*\[gmic\]\s?/, "").trim()).filter(Boolean), n = t.filter((e) => e.includes("***")), r = n.length > 0 ? n : t.slice(-6);
	return r.length > 0 ? `G'MIC: ${r.join("\n")}` : `G'MIC stopped with exit code ${e.exitCode ?? "unknown"}.`;
}
var Re = (e) => new TextEncoder().encode(e);
function ze(e) {
	return Object.keys(e).filter((e) => /^out(_\d+)?\.png$/.test(e)).sort().map((t) => e[t]);
}
function Be(e, t = () => {}) {
	let n = null;
	async function r() {
		let [t] = await e.list();
		return t ?? null;
	}
	async function i() {
		let e = await r();
		if (!e) throw new Ae();
		return e.token;
	}
	async function a(t, n) {
		let r = await e.run(await i(), t, n);
		if (r.killed === "cancelled") throw new DOMException("Stopped.", "AbortError");
		if (r.exitCode !== 0 || r.killed) throw Error(Le(r));
		return r;
	}
	async function o(e) {
		let t = (await a([
			"-v",
			"0",
			"-m",
			"catalogue.gmic",
			De
		], {
			files: { "catalogue.gmic": Re(Oe()) },
			outputs: ["filters.gmic"],
			timeoutMs: E,
			signal: e.signal
		})).files["filters.gmic"], n = t ? ne(new TextDecoder().decode(t)) : null;
		if (!n || n.categories.length === 0) throw new je();
		return n;
	}
	async function s(e = {}) {
		let t = await i();
		if (n?.token !== t) {
			let r = o(e);
			n = {
				token: t,
				catalogue: r
			}, r.catch(() => {
				n?.catalogue === r && (n = null);
			});
		}
		return n.catalogue;
	}
	return {
		program: r,
		async run(e, t, n = {}) {
			let r = Pe(e) === 16 ? 16 : 8, i = ze((await a(ke(), {
				files: {
					"input.png": e,
					"job.gmic": Re(ve(t, r))
				},
				outputs: ["out.png", "out_*"],
				timeoutMs: Ne,
				signal: n.signal,
				onOutput: n.onOutput
			})).files);
			if (i.length === 0) throw Error("G'MIC left no image to save.");
			return i;
		},
		async runStack(e, t, n = {}) {
			let r = (await a(Te(), {
				files: {
					"input.cimg": le(e),
					"job.gmic": Re(xe(t, n.vars))
				},
				outputs: ["out.cimg"],
				timeoutMs: Ne,
				signal: n.signal,
				onOutput: n.onOutput
			}).catch((e) => {
				throw e instanceof Error && e.constructor === Error ? Error(we(e.message, t, n.vars)) : e;
			})).files["out.cimg"], [i] = r ? ue(r) : [];
			if (!i) throw Error("G'MIC left no image.");
			return i;
		},
		catalogue: s,
		async update(e = {}) {
			await a([
				"-v",
				"0",
				"update"
			], {
				timeoutMs: E,
				signal: e.signal,
				onOutput: e.onOutput
			}), n = null;
			let r = await s(e);
			return t(), r;
		},
		async version() {
			let e = await a(["version"], { timeoutMs: E });
			return /(\d+\.\d+\.\d+)/.exec(Ie(e.stdout + e.stderr))?.[1] ?? "unknown";
		},
		async help(e) {
			let t = await a(["help", e], { timeoutMs: E });
			return Ie(t.stdout || t.stderr).replace(/^\n+|\s+$/g, "");
		},
		reset() {
			n = null, t();
		}
	};
}
//#endregion
//#region src/gmic/params.ts
function D(e) {
	return e.kind !== "fixed" && e.kind !== "note" && e.kind !== "heading" && e.kind !== "link" && e.kind !== "separator";
}
var O = (e) => e.key ?? e.name;
function Ve(e) {
	let t = {};
	for (let n of e) D(n) && (t[O(n)] = Array.isArray(n.default) ? [...n.default] : n.default);
	return t;
}
function k(e) {
	return Number.isFinite(e) ? Number.isInteger(e) ? String(e) : e.toFixed(10).replace(/0+$/, "").replace(/\.$/, "") : "0";
}
function He(e) {
	return e !== "" && !/[\s",]/.test(e) ? e : `"${e.replace(/\\/g, "\\\\").replace(/"/g, "\\\"")}"`;
}
function Ue(e) {
	return `"${e.replace(/\\/g, "\\\\").replace(/"/g, "\\\"")}"`;
}
function We(e) {
	return e.map((e) => /[\s"]/.test(e) || e === "" ? He(e) : e).join(" ");
}
function Ge(e, t, n) {
	return Math.min(n, Math.max(t, e));
}
function Ke(e, t) {
	if (e.kind === "fixed") return [e.value];
	if (!D(e)) return [];
	let n = t[O(e)] ?? e.default;
	switch (e.kind) {
		case "float": return [k(Ge(Number(n), e.min, e.max))];
		case "int": return [k(Math.round(Ge(Number(n), e.min, e.max)))];
		case "bool": return [n === !0 ? "1" : "0"];
		case "choice": return [k(Ge(Math.round(Number(n)), 0, e.choices.length - 1))];
		case "color":
		case "point": return (Array.isArray(n) ? n : e.default).map(k);
		case "text": return [Ue(String(n))];
	}
}
function qe(e, t) {
	return e.filter((e) => "pos" in e).sort((e, t) => e.pos - t.pos).flatMap((e) => Ke(e, t));
}
function Je(e, t) {
	return qe(e, t).join(",");
}
var A = (e) => e.toLowerCase().replace(/[^a-z0-9]/g, ""), Ye = (e) => e.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
function Xe(e, t) {
	let n = A(t), r = e.filter((e) => e.key !== void 0 && A(e.key) === n);
	if (r.length > 0) return r;
	let i = e.filter((e) => A(e.name) === n);
	return i.length > 0 ? i : e.filter((e) => A(e.name).startsWith(n) || Ye(e.name).some((e) => e.startsWith(n)));
}
function Ze(e, t) {
	let n = Number(t);
	if (t.trim() === "" || !Number.isFinite(n)) throw Error(`${e.name} takes a number, not "${t}".`);
	return n;
}
function Qe(e, t, n) {
	let r = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(t);
	if (r) return r[1].match(/../g).map((e) => parseInt(e, 16));
	let i = t.split(",").map((e) => Number(e));
	if (i.some((e) => !Number.isFinite(e)) || n !== null && i.length !== n) {
		let r = n === 2 ? "x,y" : "#rrggbb or r,g,b";
		throw Error(`${e.name} takes ${r}, not "${t}".`);
	}
	return i;
}
var $e = /* @__PURE__ */ new Set([
	"1",
	"on",
	"yes",
	"true"
]), et = /* @__PURE__ */ new Set([
	"0",
	"off",
	"no",
	"false"
]);
function tt(e, t) {
	switch (e.kind) {
		case "float":
		case "int": return Ze(e, t);
		case "bool": {
			let n = t.toLowerCase();
			if ($e.has(n)) return !0;
			if (et.has(n)) return !1;
			throw Error(`${e.name} takes on or off, not "${t}".`);
		}
		case "choice": {
			let n = e.choices.findIndex((e) => A(e) === A(t));
			if (n >= 0) return n;
			let r = Number(t);
			if (Number.isInteger(r) && r >= 0 && r < e.choices.length) return r;
			throw Error(`${e.name} takes one of ${e.choices.join(", ")}.`);
		}
		case "color": return Qe(e, t, null);
		case "point": {
			let [n, r] = Qe(e, t, 2);
			return [n, r];
		}
		case "text": return t;
	}
}
function nt(e, t) {
	let n = e.filter(D), r = Ve(e);
	for (let e of t) {
		let t = e.indexOf("=");
		if (t <= 0) throw Error(`"${e}" isn't a value: write Name=value.`);
		let i = e.slice(0, t), a = Xe(n, i);
		if (a.length === 0) {
			let e = n.map(O).join(", ");
			throw Error(`No parameter "${i}".${e ? ` It has: ${e}.` : " It has none."}`);
		}
		if (a.length > 1) throw Error(`"${i}" could be ${a.map(O).join(" or ")}.`);
		r[O(a[0])] = tt(a[0], e.slice(t + 1));
	}
	return r;
}
//#endregion
//#region src/gmic/words.ts
var rt = [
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
], it = [
	"gmic <G'MIC words…>",
	"gmic filters [search]",
	"gmic filter <name> [Name=value…]",
	"gmic script <name> [Name=value…]",
	"gmic scripts",
	"gmic help [command]",
	"gmic status",
	"gmic update"
], at = (e) => e.indexOf("=") > 0;
function ot(e) {
	let t = e.findIndex(at);
	return {
		name: (t < 0 ? e : e.slice(0, t)).join(" ").trim(),
		assignments: t < 0 ? [] : e.slice(t)
	};
}
function st(e) {
	if (e.length === 0) return { kind: "usage" };
	let [t, ...n] = e;
	switch (t) {
		case "run": return n.length === 0 ? { kind: "usage" } : {
			kind: "pipeline",
			line: We(n)
		};
		case "filters": return {
			kind: "filters",
			search: n.join(" ")
		};
		case "filter": {
			let { name: e, assignments: t } = ot(n);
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
			let { name: e, assignments: t } = ot(n);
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
			line: We(e)
		};
	}
}
//#endregion
//#region src/scripts.ts
var ct = "scripts";
function lt(e) {
	if (typeof e != "object" || !e) return !1;
	let t = e;
	return typeof t.id == "string" && typeof t.name == "string" && typeof t.source == "string";
}
function ut(e) {
	let t = e.get(ct, []);
	return Array.isArray(t) ? t.filter(lt) : [];
}
function dt(e, t) {
	let n = t.trim().replace(/\s+/g, " ").toLowerCase();
	return e.find((e) => e.name.trim().replace(/\s+/g, " ").toLowerCase() === n) ?? null;
}
var ft = "#@gui : Strength = float(2,0,10)\n# A G'MIC script. Each line is G'MIC words, run on the photo in turn;\n# #@gui lines above give it settings, read here as $1, $2 and on.\nblur $1\n", j = "gmic", pt = "installed", M = (e) => `${j}.f.${e}`, mt = (e) => typeof e == "object" && !!e && !Array.isArray(e);
function ht(e) {
	return !mt(e) || typeof e.id != "string" || !/^[A-Za-z0-9_-]+$/.test(e.id) || typeof e.name != "string" ? !1 : e.kind === "filter" ? typeof e.command == "string" : e.kind === "script" && typeof e.source == "string";
}
function N(e) {
	let t = e.get(pt, []);
	if (!Array.isArray(t)) return [];
	let n = /* @__PURE__ */ new Set();
	return t.filter((e) => ht(e) && !n.has(e.id) && !!n.add(e.id));
}
function gt(e, t) {
	e.set(pt, t.map((e) => e.kind === "filter" ? {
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
var _t = () => crypto.randomUUID().replace(/-/g, "").slice(0, 12);
function vt(e, t, n = _t) {
	return e.some((e) => e.kind === "filter" && ae(e, t)) ? [...e] : [...e, {
		id: n(),
		kind: "filter",
		name: t.name,
		command: t.command
	}];
}
function yt(e, t, n, r = _t) {
	return [...e, {
		id: r(),
		kind: "script",
		name: t,
		source: n
	}];
}
var bt = (e, t) => e.filter((e) => e.id !== t);
function xt(e, t, n) {
	let r = e.find((e) => e.id === t);
	if (!r) return [...e];
	let i = e.filter((e) => e.id !== t), a = Math.max(0, Math.min(i.length, n));
	return [
		...i.slice(0, a),
		r,
		...i.slice(a)
	];
}
function St(e, t, n) {
	return e.map((e) => e.id === t && e.kind === "script" ? {
		...e,
		...n
	} : e);
}
function P(e, t) {
	let n = e?.[M(t)];
	return !mt(n) || typeof n.on != "boolean" || !mt(n.values) ? null : n.data === void 0 ? {
		on: n.on,
		values: n.values
	} : {
		on: n.on,
		values: n.values,
		data: n.data
	};
}
var Ct = (e, t) => ({ [M(e)]: t });
function wt(e, t, n) {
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
function Tt(e, t) {
	return {
		on: !0,
		values: e?.values ?? {},
		data: t
	};
}
function F(e, t, n) {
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
var I = (e) => e.filter((e) => e.on), Et = [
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
].join("\n"), Dt = [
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
].join("\n"), Ot = [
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
].join("\n"), kt = (e) => typeof e == "object" && !!e && !Array.isArray(e), At = (e) => typeof e == "number" && Number.isFinite(e), jt = (e, t, n) => Math.min(n, Math.max(t, e)), Mt = (e, t) => ({
	kind: "script",
	source: `${e}\nmain :\n  ${t}\n`,
	args: ""
}), Nt = (e) => `"\\"${e.map(k).join(",")}\\""`, Pt = [
	0,
	0,
	100,
	100
], Ft = .5, It = [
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
function Lt(e) {
	if (!Array.isArray(e) || e.length < 4 || e.length % 2 != 0 || !e.every(At)) return !1;
	for (let t = 2; t < e.length; t += 2) if (e[t] <= e[t - 2]) return !1;
	return e[0] === 0 && e[e.length - 2] === 100;
}
function Rt(e) {
	let t = kt(e) && Array.isArray(e.curves) ? e.curves : [];
	return Array.from({ length: 5 }, (e, n) => Lt(t[n]) ? [...t[n]] : [...Pt]);
}
var zt = (e) => e.filter((e, t) => t % 2 == 0), Bt = (e) => e.filter((e, t) => t % 2 == 1);
function Vt(e, t) {
	let n = zt(e), r = Bt(e), i = n.length;
	if (t <= n[0]) return r[0];
	if (t >= n[i - 1]) return r[i - 1];
	let a = 0;
	for (; n[a + 1] < t;) a++;
	let o = n[a], s = n[a + 1], c = r[a], l = r[a + 1], u = s - o, d = (t - o) / u;
	if (u < 1) return c + (l - c) * d;
	let f = (e) => e === 0 ? (r[1] - r[0]) / (n[1] - n[0]) : e === i - 1 ? (r[e] - r[e - 1]) / (n[e] - n[e - 1]) : (r[e + 1] - r[e - 1]) / (n[e + 1] - n[e - 1]), p = f(a) * u, m = f(a + 1) * u, h = d * d, g = h * d;
	return (2 * g - 3 * h + 1) * c + (g - 2 * h + d) * p + (-2 * g + 3 * h) * l + (g - h) * m;
}
var Ht = "Color Space";
function Ut(e, t) {
	return Mt(Et, `_sl_curves ${jt(Math.round(Number(e["Color Space"] ?? 0)) || 0, 0, 8)},${Nt(Rt(t).flatMap((e, t) => t === 0 ? e : [-1, ...e]))}`);
}
function L(e, t) {
	return (kt(e) && Array.isArray(e.points) ? e.points : []).filter((e) => Array.isArray(e) && e.length === t && e.every(At)).map((e) => [...e]);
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
	return Mt(Dt, `_sl_warp ${Nt([...Gt, ...L(e, 4)].flatMap(([e, n, r, i]) => [...Wt(t, e, n), ...Wt(t, r, i)]))}`);
}
var qt = "Input Type";
function Jt(e, t, n) {
	let r = +(Number(e["Input Type"] ?? 0) === 1), i = L(t, 5);
	return Mt(Ot, `_sl_colorize ${r},${Nt((i.length === 1 ? [i[0], i[0]] : i).flatMap(([e, t, r, i, a]) => [
		...Wt(n, e, t),
		r,
		i,
		a
	]))}`);
}
//#endregion
//#region src/interactive/CurvesEditor.tsx
var Yt = (e) => Array.from({ length: e.length / 2 }, (t, n) => ({
	x: e[n * 2] / 100,
	y: e[n * 2 + 1] / 100
})), Xt = (e, t, n) => Math.min(n, Math.max(t, e)), Zt = (e) => Math.round(e * 1e6) / 1e6;
function Qt(e, t) {
	let n = e.length - 1;
	return e.length < t.length / 2 && (e[0].x > 0 || e[n].x < 1) ? null : e.flatMap((e, t) => [t === 0 ? 0 : t === n ? 100 : Zt(Xt(e.x * 100, 0, 100)), Zt(Xt(e.y * 100, 0, 100))]);
}
function $t(n) {
	let r = t.ui, i = t.i18n.useT(), { NodeCurveEditor: a } = t.components, [o, s] = e.useState(0), c = e.useRef(!1), l = It[Math.min(8, Math.max(0, Math.round(Number(n.values["Color Space"] ?? 0)) || 0))], u = Math.min(o, l.length - 1), d = Rt(n.data), f = d[u], p = e.useRef(f);
	p.current = f;
	let m = `${n.name}: ${l[u].toLowerCase()} curve`, h = (e) => {
		p.current = e, n.setData({ curves: d.map((t, n) => n === u ? e : t) });
	};
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.SegmentedControl, {
		size: "sm",
		value: String(u),
		onChange: (e) => s(Number(e)),
		options: l.map((e, t) => ({
			value: String(t),
			label: i(e)
		}))
	}), /* @__PURE__ */ e.createElement("div", { title: i("Drag a point to move it, drag on the curve to add one, right-click a point to remove it, double-click to reset the curve.") }, /* @__PURE__ */ e.createElement(a, {
		label: i("{channel} curve", { channel: i(l[u]) }),
		nodes: Yt(f),
		evaluate: (e) => Xt(Vt(p.current, e * 100) / 100, 0, 1),
		minGap: Ft / 100,
		onChange: (e) => {
			let t = Qt(e, p.current);
			t && (c.current = !0, h(t));
		},
		onCommit: () => {
			c.current && (c.current = !1, n.commit(m));
		},
		onReset: () => {
			c.current = !1, h([...Pt]), n.commit(`${m} reset`);
		}
	})), /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		justify: "flex-end"
	}, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => {
			h([...Pt]), n.commit(`${m} reset`);
		}
	}, i("Reset curve"))));
}
//#endregion
//#region src/state.ts
var en = "gmic.store", tn = null, nn = null;
function rn(e) {
	tn = null, nn = e;
}
function an() {
	let { catalogue: e, loading: t, problem: n } = R().getState();
	nn && !e && !t && !n && z(nn);
}
function R() {
	return tn ??= t.stores.create()(() => ({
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
	})), tn;
}
var on = (e) => e instanceof Error ? e.message : String(e);
async function z(e, t = !1) {
	let n = R();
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
				needsUpdate: e instanceof je,
				text: on(e)
			}
		}), null;
	}
}
var sn = 1e4;
function cn(e) {
	let t = R();
	return e.aborted || !t.getState().status.busy ? Promise.resolve() : new Promise((n) => {
		let r = () => {
			clearTimeout(i), a(), e.removeEventListener("abort", r), n();
		}, i = setTimeout(r, sn), a = t.subscribe((e) => {
			e.status.busy || r();
		});
		e.addEventListener("abort", r);
	});
}
function B(e) {
	return R()(e);
}
function V() {
	let [n, r] = e.useState(() => N(t.settings));
	return e.useEffect(() => t.settings.onChange((e) => {
		e === "installed" && r(N(t.settings));
	}), []), n;
}
function H(e) {
	gt(t.settings, e);
}
function ln(e, n = null) {
	R().setState({
		storeTab: e,
		storeScript: n
	}), t.windows.open(en);
}
//#endregion
//#region src/interactive/handles.ts
function un(e, n, r, i) {
	let a = t.develop.framePoint(e, n.clientX, n.clientY), o = (e) => Math.min(i[1], Math.max(i[0], e));
	return [o((a.x - r.x) / r.w * 100), o((a.y - r.y) / r.h * 100)];
}
//#endregion
//#region src/colour.ts
var dn = { paramBag: {} };
function fn(e) {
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
function pn(e) {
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
var mn = (e, t) => [
	0,
	1,
	2
].every((n) => e[n] === t[n]);
function hn(t) {
	let [n, r] = e.useState(() => fn(t)), i = mn(pn(n), t) ? n : fn(t);
	return [i, (e) => {
		let t = {
			hue: e.hue,
			saturation: e.saturation ?? i.saturation,
			lightness: e.lightness ?? i.lightness
		};
		return r(t), pn(t);
	}];
}
//#endregion
//#region src/interactive/PointsEditor.tsx
var gn = {
	warp: 4,
	colour: 5
}, _n = [0, 100], vn = (e) => `#${e.map((e) => Math.round(Math.min(255, Math.max(0, e))).toString(16).padStart(2, "0")).join("")}`;
function yn(t) {
	return [B((e) => e.placing === t), e.useCallback((e) => R().setState(e ? {
		placing: t,
		focus: t
	} : { placing: null }), [t])];
}
function bn(n) {
	let [r, i] = hn(n.value);
	return /* @__PURE__ */ e.createElement(t.ui.ColourField, {
		label: n.label,
		...r,
		pick: dn,
		onChange: (e) => n.onChange(i(e)),
		onCommit: n.onCommit
	});
}
function xn(n) {
	return function(r) {
		let i = t.ui, a = t.i18n.useT(), [o, s] = yn(r.id), c = B((e) => e.brush), l = L(r.data, gn[n]), u = (e) => r.setData({ points: e }), d = n === "warp" ? "keypoints" : "colours";
		return /* @__PURE__ */ e.createElement(i.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(i.Row, {
			gap: 6,
			wrap: !0
		}, /* @__PURE__ */ e.createElement(i.Button, {
			size: "sm",
			active: o,
			"aria-pressed": o,
			title: a(o ? "Esc when done." : n === "warp" ? "Press on what to move and drag it where it goes. Drag a keypoint to change it; double-click it to remove it." : "Press on the photo to place the colour below there; drag a point to move it, double-click it to remove it."),
			onClick: () => s(!o)
		}, a(o ? "Done" : n === "warp" ? "Add keypoints on the photo" : "Place colours on the photo")), l.length > 0 && /* @__PURE__ */ e.createElement(i.Button, {
			size: "sm",
			variant: "ghost",
			onClick: () => {
				u([]), r.commit(`${r.name}: ${d} cleared`);
			}
		}, a("Clear"))), n === "colour" && /* @__PURE__ */ e.createElement(bn, {
			label: a("Colour to place"),
			value: c,
			onChange: (e) => R().setState({ brush: e })
		}), n === "colour" && l.map((t, n) => /* @__PURE__ */ e.createElement(i.Row, {
			key: n,
			gap: 6
		}, /* @__PURE__ */ e.createElement("div", { style: {
			flex: 1,
			minWidth: 0
		} }, /* @__PURE__ */ e.createElement(bn, {
			label: a("Colour {number}", { number: n + 1 }),
			value: t.slice(2),
			onChange: (e) => u(l.map((t, r) => r === n ? [
				t[0],
				t[1],
				...e
			] : t)),
			onCommit: () => r.commit(`${r.name}: colour`)
		})), /* @__PURE__ */ e.createElement(i.Button, {
			size: "sm",
			variant: "ghost",
			"aria-label": a("Remove colour {number}", { number: n + 1 }),
			onClick: () => {
				u(l.filter((e, t) => t !== n)), r.commit(`${r.name}: colour removed`);
			}
		}, "×"))), n === "warp" && /* @__PURE__ */ e.createElement(i.Text, { tone: "muted" }, a("{count} keypoints", { count: l.length })));
	};
}
function Sn(n) {
	return function(r) {
		let i = t.i18n.useT(), a = e.useRef(null), o = B((e) => e.placing === r.id), s = B((e) => e.brush), [c, l] = e.useState(null), u = e.useRef(!1), d = L(r.data, gn[n]), { image: f } = r, p = (e) => r.setData({ points: e }), m = n === "warp" ? "keypoint" : "colour", h = (e) => un(a.current, e, f, _n), g = (e, t) => ({
			x: f.x + e / 100 * f.w,
			y: f.y + t / 100 * f.h
		}), _ = (e, t) => p(d.map((n, r) => r === e ? [...t, ...n.slice(2)] : n)), { HandleDot: v, HandleLine: y } = t.develop, b = {
			onPointerMove: (e) => {
				c !== null && (u.current = !0, _(c, h(e)));
			},
			onPointerUp: () => {
				c !== null && (l(null), u.current && r.commit(`${r.name}: ${m}`));
			},
			onPointerCancel: () => l(null)
		};
		return /* @__PURE__ */ e.createElement("div", {
			ref: a,
			style: {
				position: "absolute",
				inset: 0,
				pointerEvents: "none"
			}
		}, o && /* @__PURE__ */ e.createElement("div", {
			"data-testid": "gmic-place-layer",
			style: {
				position: "absolute",
				left: f.x,
				top: f.y,
				width: f.w,
				height: f.h,
				pointerEvents: "auto",
				cursor: t.cursors.resolve("crosshair"),
				touchAction: "none"
			},
			onPointerDown: (e) => {
				let t = h(e);
				e.currentTarget.setPointerCapture?.(e.pointerId), p([...d, n === "warp" ? [...t, ...t] : [...t, ...s]]), u.current = !0, l(d.length);
			},
			...b
		}), /* @__PURE__ */ e.createElement("svg", { style: {
			position: "absolute",
			inset: 0,
			width: "100%",
			height: "100%",
			overflow: "visible",
			pointerEvents: "none"
		} }, n === "warp" && d.map(([t, n, r, i], a) => /* @__PURE__ */ e.createElement(y, {
			key: `shift${a}`,
			from: g(r, i),
			to: g(t, n),
			dashed: !0
		})), d.map((t, a) => /* @__PURE__ */ e.createElement(v, {
			key: a,
			at: g(t[0], t[1]),
			swatch: n === "colour" ? vn(t.slice(2)) : void 0,
			hot: c === a,
			label: i(n === "warp" ? "{name}: keypoint {number}" : "{name}: colour {number}", {
				name: r.name,
				number: a + 1
			}),
			role: "slider",
			valueText: `${Math.round(t[0])} %, ${Math.round(t[1])} %`,
			title: i("Drag to move; double-click to remove"),
			onPointerDown: (e) => {
				e.stopPropagation(), e.currentTarget.setPointerCapture?.(e.pointerId), u.current = !1, l(a);
			},
			onDoubleClick: () => {
				p(d.filter((e, t) => t !== a)), r.commit(`${r.name}: ${m} removed`);
			},
			...b
		}))));
	};
}
//#endregion
//#region src/interactive/index.ts
var Cn = [
	{
		command: "fx_curves_interactive",
		settings: [Ht],
		job: (e, t, n) => Ut(t, n),
		Panel: $t
	},
	{
		command: "fx_warp_interactive",
		settings: [],
		job: (e, t, n, r) => Kt(n, r),
		Panel: xn("warp"),
		Canvas: Sn("warp")
	},
	{
		command: "fx_colorize_interactive",
		settings: [qt],
		job: (e, t, n, r) => Jt(t, n, r),
		previewScale: "whole",
		Panel: xn("colour"),
		Canvas: Sn("colour")
	}
], wn = new Map(Cn.map((e) => [e.command, e]));
function U(e) {
	return wn.get(e);
}
function Tn(e) {
	return !e.interactive || wn.has(e.command);
}
//#endregion
//#region src/jobs.ts
function En(e, t, n = e.command) {
	let r = qe(e.params, t), i = r.length > 0 ? `${n} ${r.join(",")}` : n, a = e.settingsFile;
	return a ? {
		kind: "line",
		line: `${Dn(a, r.slice(0, -2))}\n${i}`
	} : {
		kind: "line",
		line: i
	};
}
function Dn(e, t) {
	return `m "${e.reader} : ${e.empty} sh. ${e.row},${e.row},0,0 f. ${t.join(",")} rm."`;
}
function On(e, t) {
	return {
		kind: "script",
		source: e,
		args: Je(T(e), t)
	};
}
function kn(e, t, n) {
	let r = ie(e, t);
	if (!r) throw Error(`No filter "${t}". gmic filters <words> searches them.`);
	return En(r, nt(r.params, n));
}
function An(e, t, n, r) {
	let i = n;
	if (i === null) {
		let n = dt(e, t ?? "");
		if (!n) throw Error(`No script "${t}". gmic scripts lists them.`);
		i = n.source;
	}
	return On(i, nt(T(i), r));
}
function jn(e, t) {
	return e.kind === "script" ? T(e.source) : t && x(t, e)?.params || [];
}
var Mn = (e, t) => Array.isArray(e) && e.every((e) => typeof e == "number" && Number.isFinite(e)) && (t === void 0 || e.length === t);
function Nn(e, t) {
	switch (e.kind) {
		case "float":
		case "int":
		case "choice": return typeof t == "number" && Number.isFinite(t);
		case "bool": return typeof t == "boolean";
		case "text": return typeof t == "string";
		case "color": return Mn(t) && t.length >= 3;
		case "point": return Mn(t, 2);
	}
}
function W(e, t) {
	let n = Ve(e);
	for (let r of e) D(r) && Nn(r, t[O(r)]) && (n[O(r)] = t[O(r)]);
	return n;
}
function Pn(e, t, n) {
	if (!n) return t;
	let r = { ...t };
	for (let t of e) t.kind === "point" && Mn(r[O(t)], 2) && (r[O(t)] = n(r[O(t)]));
	return r;
}
function Fn(e, t, n) {
	return I(e).map((e) => {
		if (e.kind === "script") {
			let t = T(e.source);
			return {
				kind: "script",
				source: e.source,
				args: Je(t, Pn(t, W(t, e.values), n)),
				name: e.name,
				own: !0
			};
		}
		if (!t) throw Error("G'MIC's filter list isn't loaded.");
		let r = x(t, e);
		if (!r) throw Error(`This G'MIC has no "${e.name}" filter. Update G'MIC's filters in Preferences.`);
		let i = W(r.params, e.values);
		if (r.interactive) {
			let t = U(r.command);
			if (!t) throw Error(`"${r.name}" only works in G'MIC's own window, which Safelight doesn't open.`);
			return {
				...t.job(r, i, e.data, n),
				name: e.name
			};
		}
		return {
			...En(r, Pn(r.params, i, n)),
			name: e.name
		};
	});
}
function In(e, t) {
	return t ? I(e).some((e) => {
		if (e.kind !== "filter") return !1;
		let n = x(t, e);
		return n?.interactive === !0 && U(n.command)?.previewScale === "whole";
	}) : !1;
}
//#endregion
//#region src/command.ts
var Ln = "gmic", Rn = (e) => e instanceof Error ? e.message : String(e), zn = (e) => e instanceof DOMException && e.name === "AbortError";
async function Bn(e, t, n) {
	let { photos: r } = t;
	if (r.length === 0) throw Error(t.caller === "cli" ? "No photo to run on: open one, or name photos after --." : "No photo to run on: open one in Develop, or select some in the Library.");
	for (let n of r) {
		let r = await t.canSaveBeside(n);
		if (r) throw Error(`${e.displayName(n)}: ${r}`);
	}
	if (!await e.engine.program()) throw new Ae();
	let i = [], a = [];
	for (let [o, s] of r.entries()) {
		t.signal.throwIfAborted();
		let c = e.displayName(s), l = r.length > 1 ? ` (${o + 1} of ${r.length})` : "", u = t.progress(`${c}${l}: rendering`);
		try {
			let r = await e.render(s, t.signal);
			u.update(`${c}${l}: running G'MIC`);
			let a = await e.engine.run(r, n, { signal: t.signal }), o = [];
			for (let e of a) o.push(await t.saveBeside(s, new Blob([new Uint8Array(e)], { type: "image/png" }), Ln, "png"));
			i.push(...o), u.done(`${c} → ${o.join(", ")}`);
		} catch (e) {
			if (u.done(), zn(e) || t.signal.aborted) throw e;
			a.push({
				photo: c,
				error: Rn(e)
			}), t.warn(`${c}: ${Rn(e)}`);
		}
	}
	if (t.result({
		saved: i,
		failed: a
	}), a.length === r.length) throw Error(a.length === 1 ? a[0].error : `G'MIC failed on every photo. The first: ${a[0].error}`);
}
function Vn(e) {
	return {
		name: "gmic",
		summary: "Run G'MIC filters and scripts on photos, each result saved beside its photo",
		usage: [...it],
		examples: [
			"gmic blur 3 sharpen 50",
			"gmic filters sharpen",
			"gmic filter \"Sharpen [Unsharp Mask]\" radius=2",
			"gmic script Soft Glow strength=0.4"
		],
		subcommands: rt.map((e) => ({ ...e })),
		async run(t) {
			let n = st(t.words);
			switch (n.kind) {
				case "usage":
					for (let e of it) t.print(e);
					return;
				case "status": {
					let n = await e.engine.program();
					if (!n) throw new Ae();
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
						for (let e of it) t.print(e);
						return;
					}
					t.print(await e.engine.help(n.topic));
					return;
				case "filters": {
					let r = oe(await e.engine.catalogue({ signal: t.signal }), n.search);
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
						let n = T(e.source).filter(D).map((e) => e.name);
						t.print(n.length > 0 ? `${e.name}   ${n.join(", ")}` : e.name);
					}
					t.result(n.map((e) => ({ name: e.name })));
					return;
				}
				case "pipeline": return Bn(e, t, {
					kind: "line",
					line: n.line
				});
				case "filter": return Bn(e, t, kn(await e.engine.catalogue({ signal: t.signal }), n.name, n.assignments));
				case "script": return Bn(e, t, An(e.scripts(), n.name, n.source, n.assignments));
			}
		}
	};
}
var G = (e) => `${j}.${e}`, Hn = "\nif (mode > 0) {\n  vec2 t = (viewUv - area.xy) / area.zw;\n  bool ready = texture(gmicOut, vec2(0.5)).a > 1.5 && (mode == 1 || texture(gmicIn, vec2(0.5)).a > 1.5);\n  if (ready && t.x >= 0.0 && t.y >= 0.0 && t.x <= 1.0 && t.y <= 1.0) {\n    vec2 r = (t - place.xy) / place.zw;\n    bool inside = r.x >= 0.0 && r.y >= 0.0 && r.x <= 1.0 && r.y <= 1.0;\n    vec3 shown = inside ? texture(gmicOut, r).rgb : vec3(0.0);\n    c = mode == 2 ? c + (shown - texture(gmicIn, t).rgb) : shown;\n  }\n}";
function Un() {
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
		glsl: Hn
	};
}
function Wn(e, t, n, r) {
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
var K = [
	0,
	0,
	1,
	1
], Gn = 1048576, Kn = {
	texture: 64 * Gn,
	held: 256 * Gn
}, qn = (e, t) => e * t * 16;
function Jn(e, t = Kn.texture) {
	let n = Math.max(e, 1 / e), r = Math.floor(Math.sqrt(t / 16 * n));
	for (; r > 1 && qn(r, Math.ceil(r / n)) > t;) r--;
	return r;
}
var Yn = ([e, t, n, r]) => e <= .001 && t <= .001 && e + n >= .999 && t + r >= .999, Xn = (e) => e.whole === !0 && !Yn(e.area);
function q(e) {
	let t = Xn(e) ? "whole" : e.area;
	return JSON.stringify([
		I(e.stack),
		e.frame,
		e.upstream,
		t,
		e.maxEdge
	]);
}
function Zn(e) {
	let [t, n, r, i] = e;
	return ([e, a]) => [(e / 100 - t) / r * 100, (a / 100 - n) / i * 100];
}
function Qn(e, t, n) {
	let r = t / n;
	return Math.abs(r - e) < 1e-6 ? K : r > e ? [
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
function $n(e, t) {
	let n = fe(e, 1 / 255), r = e.width === t.width && e.height === t.height;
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
var er = (e) => e instanceof Error ? e.message : String(e), tr = 4, nr = class {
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
	constructor(e, t = Kn) {
		this.io = e, this.limits = t;
	}
	view(e, t) {
		let n = t?.area ?? K, r = t?.place ?? K, i = e === 0 ? null : t?.variant ?? null, a = e === 0 ? "" : JSON.stringify([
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
	viewHeld(e) {
		e.sameSize ? this.view(2, e) : this.view(0, null);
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
		for (this.kept.push(e); this.kept.length > tr;) this.io.forget(this.kept.shift().variant);
	}
	update(e) {
		if (this.stopped) return;
		if (!e || I(e.stack).length === 0) {
			this.request = null, this.clearTimer(), this.generation++, this.hide(), this.status({
				busy: !1,
				error: null
			});
			return;
		}
		this.request = e, this.kept.length > 0 && this.kept[0].frame !== e.frame && this.forgetAll();
		let t = this.shown;
		if (e.held) {
			this.clearTimer(), t && this.viewHeld(t);
			return;
		}
		let n = this.kept.find((t) => t.key === q(e));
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
		let t = q(e), n = this.kept.find((e) => e.key === t);
		if (n) return this.show(n);
		this.running = !0;
		let r = this.generation;
		this.status({
			busy: !0,
			error: null
		});
		try {
			let n = Xn(e), i = n ? await this.io.captureWhole() : await this.io.capture(e.maxEdge);
			if (r !== this.generation) return;
			if (!i) {
				this.status({
					busy: !1,
					error: null
				});
				return;
			}
			let a = await this.io.run(de(i.rgba, i.width, i.height, 255), e.stack, Zn(i.area));
			if (r !== this.generation) return;
			let o = qn(a.width, a.height), s = qn(i.width, i.height), c = o + s;
			if (Math.max(o, s) > this.limits.texture || c > this.limits.held) throw Error(`G'MIC's result, ${a.width} × ${a.height}, is too big to preview. Choose a smaller Preview size in Preferences ▸ G'MIC.`);
			let l = a.width === i.width && a.height === i.height, u = l ? K : Qn(i.width / i.height, a.width, a.height), d = `r${++this.made}`, f = $n(a, i);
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
			let m = this.request, h = m !== null && q(m) !== t && m.upstream !== e.upstream && l;
			m?.held ? this.viewHeld(p) : this.view(h || p.overlaid ? 2 : 1, p), this.status({
				busy: !1,
				error: null
			});
		} catch (e) {
			if (r !== this.generation) return;
			this.hide(), this.status({
				busy: !1,
				error: er(e)
			});
		} finally {
			this.running = !1;
			let e = this.request;
			e && !e.held && r === this.generation && q(e) !== t ? this.schedule(0) : e && !e.held && r !== this.generation && this.schedule(this.io.delay);
		}
	}
};
//#endregion
//#region src/apply.ts
async function rr(e, t, n, r = {}) {
	let { data: i, width: a, height: o, max: s } = n, c = t.some((e) => e.kind === "filter") ? await e.catalogue() : null;
	r.signal?.throwIfAborted();
	let l = Fn(t, c), u = await e.runStack(de(i, a, o, 255 / s), l, {
		vars: Ee(a, o, r.preview),
		signal: r.signal
	}), d = new Float32Array(i.length);
	for (let e = 0; e < d.length; e++) d[e] = i[e] / s;
	return $n(u, {
		rgba: d,
		width: a,
		height: o
	});
}
//#endregion
//#region src/export.ts
var ir = 65535;
function ar(e) {
	if (!e || e.stack.length === 0) return null;
	let t = typeof e.currentIndex == "number" ? Math.trunc(e.currentIndex) : NaN, n = Number.isNaN(t) ? e.stack.length - 1 : Math.min(Math.max(t, 0), e.stack.length - 1);
	return e.stack[n].paramBag ?? null;
}
function or(e) {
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
			let i = F(e.installed(), ar(await e.editState(n.id)));
			if (i.length === 0) return;
			let { data: a, width: o, height: s } = t, c = await rr(e, i, {
				data: a,
				width: o,
				height: s,
				max: ir
			}), l = new Uint16Array(c.rgba.length);
			for (let e = 0; e < l.length; e++) l[e] = Math.round(Math.min(1, Math.max(0, c.rgba[e])) * ir);
			return {
				...t,
				data: l,
				width: c.width,
				height: c.height
			};
		}
	};
}
//#endregion
//#region src/render.ts
var sr = [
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
function cr(e) {
	let t = e.get("size", null);
	return typeof t == "number" && t > 0 ? t : null;
}
function lr(e, t) {
	e.set("size", t === "full" ? null : Number(t));
}
async function ur(e, t, n) {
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
var J = "https://gmic.eu/download.html", dr = "brew install gmic";
function fr(e, t) {
	let n = e ?? "";
	return n === "win32" || !n && /Windows/i.test(t) ? "windows" : n === "darwin" || !n && /Mac OS X|Macintosh/i.test(t) ? "mac" : "linux";
}
function pr() {
	return fr(window.safelightNative?.platform, navigator.userAgent);
}
var mr = (e) => e.split(".").map(Number);
function hr(e, t) {
	let [n, r] = [mr(e), mr(t)];
	for (let e = 0; e < Math.max(n.length, r.length); e++) if ((n[e] ?? 0) !== (r[e] ?? 0)) return (n[e] ?? 0) > (r[e] ?? 0);
	return !1;
}
function gr(e) {
	let t = null;
	for (let n of e.matchAll(/windows\/gmic_(\d+(?:\.\d+)+)_cli_win64\.zip/g)) (!t || hr(n[1], t)) && (t = n[1]);
	return t ? `https://gmic.eu/get_file.php?file=windows/gmic_${t}_cli_win64.zip` : null;
}
async function _r(e) {
	try {
		let t = await e(J);
		return t.ok ? gr(await t.text()) ?? "https://gmic.eu/download.html" : J;
	} catch {
		return J;
	}
}
//#endregion
//#region src/Setup.tsx
var vr = (e) => e instanceof Error ? e.message : String(e);
function yr(t) {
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
function br(n) {
	let r = t.ui, i = t.i18n.useT(), [a, o] = e.useState(null), s = (e) => async () => {
		o(null);
		try {
			await e(), n.deps.engine.reset(), n.onChange();
		} catch (e) {
			o(vr(e));
		}
	}, c = s(async () => {
		await t.programs.locate("gmic") || o(i("No gmic program was found where programs usually are, or it wasn't allowed. Choose it yourself."));
	}), l = s(() => t.programs.pick({
		title: i("Choose the gmic program"),
		replacing: n.program?.token ?? null
	})), u = s(async () => {
		n.program && await t.programs.forget(n.program.token);
	});
	return /* @__PURE__ */ e.createElement(r.Section, { title: i("G'MIC program") }, /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, n.program ? /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement("div", { style: {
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
		onClick: l
	}, i("Change…")), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: u
	}, i("Forget")))) : /* @__PURE__ */ e.createElement(Cr, {
		find: c,
		choose: l
	}), a && /* @__PURE__ */ e.createElement(r.Text, {
		role: "alert",
		selectable: !0
	}, a)));
}
var xr = {
	margin: 0,
	paddingLeft: 18,
	listStyleType: "decimal",
	display: "grid",
	gap: 6
}, Sr = (e) => void window.open(e, "_blank", "noopener,noreferrer");
function Cr(n) {
	let r = t.ui, i = t.i18n.useT(), a = e.useMemo(pr, []), [o, s] = e.useState(null), [c, l] = e.useState(!1), u = {
		...xr,
		fontSize: r.tokens.textSm
	}, d = async () => {
		s(i("Looking up the newest G'MIC…"));
		let e = await _r((e) => t.network.fetch(e));
		Sr(e), s(i(e === "https://gmic.eu/download.html" ? "gmic.eu's download page is open in your browser: get the command-line (CLI) zip for Windows." : "Your browser is downloading the zip."));
	}, f = async () => {
		await navigator.clipboard.writeText(dr), l(!0);
	}, p = /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("G'MIC is a free program, from gmic.eu, that this panel runs. Set it up once:"));
	return a === "windows" ? /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, p, /* @__PURE__ */ e.createElement("ol", { style: u }, /* @__PURE__ */ e.createElement("li", null, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "primary",
		onClick: () => void d()
	}, i("Download G'MIC"))), /* @__PURE__ */ e.createElement("li", null, i("Unzip it into a folder you keep, such as Documents\\G'MIC.")), /* @__PURE__ */ e.createElement("li", null, i("Choose gmic.exe in that folder."), /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		onClick: n.choose
	}, i("Choose…")), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: n.find
	}, i("Find G'MIC"))))), o && /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, o)) : a === "mac" ? /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, p, /* @__PURE__ */ e.createElement("ol", { style: u }, /* @__PURE__ */ e.createElement("li", null, i("Install it with Homebrew: in the Terminal app, run"), /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement("div", { style: {
		flex: 1,
		minWidth: 0
	} }, /* @__PURE__ */ e.createElement(r.TextArea, {
		mono: !0,
		readOnly: !0,
		rows: 1,
		"aria-label": i("Homebrew command"),
		value: dr,
		onChange: () => {}
	})), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => void f()
	}, i(c ? "Copied" : "Copy")))), /* @__PURE__ */ e.createElement("li", null, i("Then find it here."), /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "primary",
		onClick: n.find
	}, i("Find G'MIC")), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		onClick: n.choose
	}, i("Choose…"))))), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("No Homebrew yet? It installs from brew.sh."))) : /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, p, /* @__PURE__ */ e.createElement("ol", { style: u }, /* @__PURE__ */ e.createElement("li", null, i("Install your distribution's gmic package, such as {apt} or {dnf}.", {
		apt: "sudo apt install gmic",
		dnf: "sudo dnf install gmic"
	})), /* @__PURE__ */ e.createElement("li", null, i("Then find it here."), /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "primary",
		onClick: n.find
	}, i("Find G'MIC")), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		onClick: n.choose
	}, i("Choose…")), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => Sr(J)
	}, i("Download page"))))));
}
//#endregion
//#region src/Prefs.tsx
var Y = "previewSize", wr = [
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
], Tr = "thumbnails", Er = (e) => e.get(Tr, !0) !== !1;
function Dr(e, t) {
	let n = e.get(Y, "screen"), r = typeof n == "string" && /^\d+$/.test(n) ? Number(n) : Infinity;
	return Math.max(64, Math.round(Math.min(t, r)));
}
function Or(n) {
	let r = t.ui, i = t.i18n.useT(), a = B((e) => e.catalogue), o = B((e) => e.problem), s = B((e) => e.loading), c = a?.categories.reduce((e, t) => e + t.filters.length, 0) ?? 0, l = s ? void 0 : a ? a.version ? i("{count} filters, for G'MIC {version}.", {
		count: c,
		version: a.version
	}) : i("{count} filters.", { count: c }) : o ? o.needsUpdate ? i("G'MIC's filter list comes with its update, which hasn't been downloaded yet.") : o.text : void 0;
	return /* @__PURE__ */ e.createElement(r.Section, { title: i("Filters") }, /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, s && /* @__PURE__ */ e.createElement(r.ProgressBar, {
		indeterminate: !0,
		label: i("Reading G'MIC's filters…")
	}), /* @__PURE__ */ e.createElement(r.Field, { hint: l }, /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		disabled: s,
		onClick: () => void z(n.deps, !0)
	}, i(a ? "Update filters" : "Download filters"))))));
}
function kr(n) {
	let r = t.ui, i = t.i18n.useT(), [a, o] = e.useState(n.value);
	return /* @__PURE__ */ e.createElement(r.Field, {
		label: i(n.label),
		hint: i(n.hint)
	}, /* @__PURE__ */ e.createElement(r.Select, {
		ariaLabel: i(n.label),
		value: a,
		options: n.options.map((e) => ({
			...e,
			label: i(e.label)
		})),
		onChange: (e) => {
			o(e), n.onChange(e);
		}
	}));
}
function Ar() {
	let n = t.i18n.useT(), [r, i] = e.useState(() => Er(t.settings));
	return /* @__PURE__ */ e.createElement(t.ui.Toggle, {
		label: n("Show filters on thumbnails"),
		title: n("Runs G'MIC on a photo's thumbnail once you stop editing it. A change here reaches a photo when you next edit it or open it in Develop."),
		checked: r,
		onChange: (e) => {
			i(e), t.settings.set(Tr, e);
		}
	});
}
function jr(n) {
	let r = t.ui, i = t.i18n.useT(), { program: a, version: o, refresh: s } = yr(n.deps);
	return a === void 0 ? null : /* @__PURE__ */ e.createElement(r.Stack, { gap: 12 }, /* @__PURE__ */ e.createElement(br, {
		deps: n.deps,
		program: a,
		version: o,
		onChange: () => {
			s(), z(n.deps);
		}
	}), a && /* @__PURE__ */ e.createElement(Or, { deps: n.deps }), /* @__PURE__ */ e.createElement(r.Section, { title: i("Preview") }, /* @__PURE__ */ e.createElement(kr, {
		label: "Preview size",
		hint: "How large a picture G'MIC previews in Develop. Smaller is faster; exports always run at full size.",
		value: String(t.settings.get(Y, "screen")),
		options: wr,
		onChange: (e) => t.settings.set(Y, e)
	}), /* @__PURE__ */ e.createElement(Ar, null)), /* @__PURE__ */ e.createElement(r.Section, { title: i("gmic command") }, /* @__PURE__ */ e.createElement(kr, {
		label: "Render at",
		hint: "The size the gmic command in the Terminal and at the command line runs at, each result saved beside its photo.",
		value: String(cr(t.settings) ?? "full"),
		options: sr,
		onChange: (e) => lr(t.settings, e)
	})));
}
//#endregion
//#region src/ParamControls.tsx
function Mr(n) {
	let r = t.ui, i = t.i18n.useT(), [a, o] = hn(n.value), s = n.value.length > 3 ? n.value[3] : null;
	return /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement("div", { style: {
		flex: 1,
		minWidth: 0
	} }, /* @__PURE__ */ e.createElement(r.ColourField, {
		label: n.name,
		hue: a.hue,
		saturation: a.saturation,
		lightness: a.lightness,
		pick: dn,
		onChange: (e) => {
			let t = o(e);
			n.onChange(s === null ? t : [...t, s]);
		},
		onCommit: n.onCommit
	})), s !== null && /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("Opacity")), /* @__PURE__ */ e.createElement(r.NumberInput, {
		value: s,
		min: 0,
		max: 255,
		width: "4.5em",
		"aria-label": i("{name} opacity", { name: n.name }),
		onBlur: n.onCommit,
		onChange: (e) => n.onChange([...n.value.slice(0, 3), Math.max(0, Math.min(255, e))])
	})));
}
function Nr(e) {
	if (e.kind === "int") return 1;
	let t = Math.max((e.max - e.min) / 200, 1e-4), n = 10 ** Math.floor(Math.log10(t)), r = Number(([
		1,
		2,
		5
	].map((e) => e * n).find((e) => e >= t) ?? 10 * n).toPrecision(1)), i = (e) => Math.abs(e - Math.round(e / r) * r) > r * 1e-6;
	for (; (i(e.min) || i(e.default)) && r > 1e-4;) r = Number((r / 10).toPrecision(1));
	return r;
}
function Pr(e, t, n) {
	let r = (String(n).split(".")[1] ?? "").length;
	return Number((Math.round((e - t) / n) * n + t).toFixed(r));
}
var Fr = .01, Ir = (e) => Number(e.toFixed(2)), Lr = (e) => e.includes("%") ? e : `${e} (%)`, Rr = (e) => e.kind === "float" || e.kind === "int", zr = (e) => e.kind === "note" || e.kind === "fixed" || e.kind === "link" || e.kind === "heading";
function Br(e) {
	let t = [];
	for (let n of e) {
		if (zr(n.p)) continue;
		let e = t.at(-1);
		e && Rr(n.p) && Rr(e[0].p) ? e.push(n) : t.push([n]);
	}
	return t;
}
function Vr(e) {
	let t = [{
		title: null,
		at: 0,
		params: []
	}];
	return e.forEach((e, n) => {
		e.kind === "heading" ? t.push({
			title: e.text,
			at: n,
			params: []
		}) : e.kind === "separator" && t.at(-1).title !== null ? t.push({
			title: null,
			at: n,
			params: [{
				p: e,
				i: n
			}]
		}) : t.at(-1).params.push({
			p: e,
			i: n
		});
	}), t;
}
function Hr(n) {
	let r = t.ui, { Slider: i } = t.components, a = (e, t) => {
		n.onChange(e, t), n.onCommit(e);
	}, o = ({ p: t, i: o }) => {
		if (zr(t)) return null;
		if (t.kind === "separator") return /* @__PURE__ */ e.createElement("div", {
			key: o,
			style: { height: 4 }
		});
		let s = O(t);
		switch (t.kind) {
			case "float":
			case "int": {
				let r = Nr(t);
				return /* @__PURE__ */ e.createElement(i, {
					key: o,
					label: t.name,
					value: Pr(Number(n.values[s] ?? t.default), t.min, r),
					min: t.min,
					max: t.max,
					step: r,
					defaultValue: t.default,
					onChange: (e) => n.onChange(s, t.kind === "int" ? Math.round(e) : e),
					onCommit: () => n.onCommit(s)
				});
			}
			case "bool": return /* @__PURE__ */ e.createElement(r.Toggle, {
				key: o,
				label: t.name,
				checked: n.values[s] === !0,
				onChange: (e) => a(s, e)
			});
			case "choice": return /* @__PURE__ */ e.createElement(r.Field, {
				key: o,
				label: t.name
			}, /* @__PURE__ */ e.createElement(r.Select, {
				ariaLabel: t.name,
				value: String(n.values[s] ?? t.default),
				options: t.choices.map((e, t) => ({
					value: String(t),
					label: e
				})),
				onChange: (e) => a(s, Number(e))
			}));
			case "color": {
				let r = n.values[s];
				return /* @__PURE__ */ e.createElement(Mr, {
					key: o,
					name: t.name,
					value: Array.isArray(r) ? r : t.default,
					onChange: (e) => n.onChange(s, e),
					onCommit: () => n.onCommit(s)
				});
			}
			case "point": {
				let i = n.values[s], [a, c] = (Array.isArray(i) ? i : t.default).map(Ir);
				return /* @__PURE__ */ e.createElement(r.Field, {
					key: o,
					label: Lr(t.name)
				}, /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "X"), /* @__PURE__ */ e.createElement(r.NumberInput, {
					value: a,
					step: Fr,
					width: "5em",
					"aria-label": `${t.name} x`,
					onBlur: () => n.onCommit(s),
					onChange: (e) => n.onChange(s, [e, c])
				}), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "Y"), /* @__PURE__ */ e.createElement(r.NumberInput, {
					value: c,
					step: Fr,
					width: "5em",
					"aria-label": `${t.name} y`,
					onBlur: () => n.onCommit(s),
					onChange: (e) => n.onChange(s, [a, e])
				})));
			}
			case "text": return /* @__PURE__ */ e.createElement(r.Field, {
				key: o,
				label: t.name
			}, /* @__PURE__ */ e.createElement(r.TextInput, {
				"aria-label": t.name,
				value: String(n.values[s] ?? t.default),
				onBlur: () => n.onCommit(s),
				onChange: (e) => n.onChange(s, e)
			}));
		}
	}, s = (t) => Br(t).map((t) => Rr(t[0].p) ? /* @__PURE__ */ e.createElement(r.Stack, {
		key: `s${t[0].i}`,
		gap: 2
	}, t.map(o)) : o(t[0]));
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, Vr(n.params).map((t) => t.title === null ? /* @__PURE__ */ e.createElement(e.Fragment, { key: `g${t.at}` }, s(t.params)) : t.params.some(({ p: e }) => !zr(e) && e.kind !== "separator") ? /* @__PURE__ */ e.createElement(r.Section, {
		key: `g${t.at}`,
		title: t.title
	}, /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, s(t.params))) : null));
}
//#endregion
//#region src/Overlay.tsx
var Ur = {
	encoding: "perceptual",
	primaries: "rec709"
};
function Wr(e, t) {
	return [
		(e.x - t.x) / t.w,
		(e.y - t.y) / t.h,
		e.w / t.w,
		e.h / t.h
	];
}
function Gr(e, t) {
	return JSON.stringify([
		e,
		t.crop,
		t.straighten,
		t.transform,
		t.uprightMode,
		t.guidedLines
	]);
}
var Kr = (e) => Object.entries(e).some(([e, t]) => t && !e.startsWith("gmic.f."));
function qr(e, t, n) {
	let r = Object.keys(n).filter((e) => !e.startsWith(`${j}.`)).sort().map((e) => [e, n[e]]);
	return JSON.stringify([
		e,
		t,
		r
	]);
}
function Jr(n, r) {
	let i = e.useRef(r);
	i.current = r;
	let a = e.useRef(null);
	e.useEffect(() => {
		let e = 0, r = new nr({
			delay: 120,
			async capture(e) {
				let { rect: n, imageRect: r } = i.current;
				if (!n || !r) return null;
				let a = t.stores.useDevelopStore.getState().params, o = await t.develop.captureFloatFrame(a, {
					point: "pre-output",
					space: Ur,
					maxEdge: e
				});
				return o ? {
					rgba: o.data,
					width: o.width,
					height: o.height,
					area: Wr(n, r)
				} : null;
			},
			async captureWhole() {
				let { photoId: e, params: n, paramBag: r } = t.stores.useDevelopStore.getState();
				if (!e) return null;
				let i = await t.develop.renderPhotoFloatFrame(e, n, {
					point: "pre-output",
					space: Ur,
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
				let i = Fn(t, R().getState().catalogue, r);
				return n.engine.runStack(e, i, { vars: Ee(e.width, e.height, !0) });
			},
			upload(n, r, i) {
				e++, t.setStageTexture(j, "gmicOut", Wn(r.rgba, r.width, r.height, e), n), t.setStageTexture(j, "gmicIn", Wn(i.rgba, i.width, i.height, e), n);
			},
			forget(e) {
				t.setStageTexture(j, "gmicOut", null, e), t.setStageTexture(j, "gmicIn", null, e);
			},
			view(e, n, r, i) {
				t.develop.setViewValues(e === 0 ? null : {
					[G("mode")]: e,
					[G("area")]: [...n],
					[G("place")]: [...r],
					[G("gmicOut")]: i,
					[G("gmicIn")]: i
				});
			},
			status: (e) => R().setState({ status: e })
		});
		return a.current = r, () => {
			r.dispose(), a.current = null, t.develop.setViewValues(null);
		};
	}, [n]);
	let o = V(), s = t.stores.useDevelopStore((e) => e.photoId), c = t.stores.useDevelopStore((e) => e.params), l = t.stores.useDevelopStore((e) => e.paramBag), u = t.stores.useDevelopStore((e) => e.bypassedPanels), d = B((e) => e.catalogue), [f, p] = e.useState(() => t.settings.get(Y, "screen"));
	e.useEffect(() => t.settings.onChange((e, t) => e === "previewSize" && p(t)), []);
	let { rect: m, imageRect: h, nonce: g } = r;
	e.useEffect(() => {
		let e = a.current;
		if (!e) return;
		let n = F(o, l, (e) => u[M(e)] === !0);
		if (!s || !m || !h || n.length === 0) return e.update(null);
		if (!d && n.some((e) => e.kind === "filter")) return an(), e.update(null);
		let r = Math.max(m.w, m.h) * (window.devicePixelRatio || 1);
		e.update({
			stack: n,
			frame: Gr(s, c),
			upstream: qr(s, c, l),
			held: Kr(u),
			area: Wr(m, h),
			maxEdge: Math.min(Dr(t.settings, r), Jn(m.w / m.h)),
			whole: In(n, d)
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
var Yr = [-200, 300];
function Xr(n) {
	let r = e.useRef(null), [i, a] = e.useState(null), o = t.stores.useDevelopStore((e) => e.paramBag[M(n.item.id)]), s = B((e) => e.catalogue), c = P({ [M(n.item.id)]: o }, n.item.id), l = jn(n.item, s), u = W(l, c?.values ?? {}), d = l.filter((e) => e.kind === "point");
	if (!c?.on || d.length === 0) return null;
	let f = (e) => {
		let t = r.current;
		return t ? un(t, e, n.image, Yr) : null;
	}, p = (e, r) => {
		let i = f(r);
		if (!i) return;
		let a = P(t.stores.useDevelopStore.getState().paramBag, n.item.id);
		t.stores.useDevelopStore.getState().setDynParams(Ct(n.item.id, wt(a, e, i.map(Ir))));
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
		let o = O(r), [s, c] = u[o];
		return /* @__PURE__ */ e.createElement(m, {
			key: o,
			at: {
				x: n.image.x + s / 100 * n.image.w,
				y: n.image.y + c / 100 * n.image.h
			},
			hot: i === o,
			label: `${n.item.name}: ${r.name}`,
			role: "slider",
			valueText: `${Math.round(s)} %, ${Math.round(c)} %`,
			title: r.name,
			onPointerDown: (e) => {
				e.stopPropagation(), e.currentTarget.setPointerCapture(e.pointerId), a(o);
			},
			onPointerMove: (e) => i === o && p(o, e),
			onPointerUp: (e) => {
				i === o && (p(o, e), a(null), t.stores.useDevelopStore.getState().commitEdit(`G'MIC: ${n.item.name}: ${r.name.toLowerCase()}`));
			},
			onPointerCancel: () => a(null)
		});
	})));
}
function Zr(n) {
	let r = t.develop.useDevelopOverlay();
	Jr(n.deps, r);
	let i = B((e) => e.focus), a = V().find((e) => e.id === i), o = $r();
	return /* @__PURE__ */ e.createElement(e.Fragment, null, r.rect && /* @__PURE__ */ e.createElement(ti, { shown: r.rect }), a && r.imageRect && !o && /* @__PURE__ */ e.createElement(ni, {
		item: a,
		image: r.imageRect
	}));
}
var Qr = {
	overlay: ei,
	zoomable: !0,
	onEscape: () => R().setState({ placing: null })
};
function $r() {
	let n = B((e) => e.placing !== null), r = t.develop.useCanvasToolHeld(), i = e.useRef(!1);
	return e.useEffect(() => {
		!r && i.current && R().setState({ placing: null });
	}, [r]), e.useEffect(() => {
		if (n) return t.develop.setCanvasTool(Qr), i.current = !0, () => {
			i.current = !1, t.develop.setCanvasTool(null);
		};
	}, [n]), n;
}
function ei() {
	let n = t.develop.useDevelopOverlay(), r = B((e) => e.placing), i = V().find((e) => e.id === r);
	return i && n.imageRect ? /* @__PURE__ */ e.createElement(ni, {
		item: i,
		image: n.imageRect
	}) : null;
}
function ti(n) {
	let r = t.i18n.useT(), i = B((e) => e.status.busy);
	if (!t.ui.useDelayedFlag(i, 250)) return null;
	let { x: a, y: o, w: s } = n.shown, { tokens: c } = t.ui;
	return /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement("div", {
		role: "progressbar",
		"aria-label": r("G'MIC is working on the preview"),
		className: "sl-enter-fade",
		style: {
			position: "absolute",
			left: a,
			top: o,
			width: s,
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
			background: c.sliderFill
		}
	})), /* @__PURE__ */ e.createElement("div", {
		"aria-hidden": !0,
		className: "sl-enter-fade",
		style: {
			position: "absolute",
			left: a + s - 8,
			top: o + 8,
			transform: "translateX(-100%)",
			pointerEvents: "none"
		}
	}, /* @__PURE__ */ e.createElement(t.ui.Badge, null, /* @__PURE__ */ e.createElement(t.ui.LoadingDots, { label: "G'MIC" }))));
}
function ni(n) {
	let { item: r, image: i } = n, a = t.stores.useDevelopStore((e) => e.paramBag[M(r.id)]), o = B((e) => e.catalogue), s = r.kind === "filter" && o ? x(o, r) ?? void 0 : void 0, c = s?.interactive ? U(s.command) : void 0, l = B((e) => e.placing === r.id);
	if (!c?.Canvas || !s) return /* @__PURE__ */ e.createElement(Xr, {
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
		values: W(s.params, u?.values ?? {}),
		data: u?.data,
		image: i,
		setData: (e) => {
			let n = P(t.stores.useDevelopStore.getState().paramBag, r.id);
			t.stores.useDevelopStore.getState().setDynParams(Ct(r.id, Tt(n, e)));
		},
		commit: (e) => void t.stores.useDevelopStore.getState().commitEdit(`G'MIC: ${e}`)
	});
}
//#endregion
//#region src/FilterPanel.tsx
function X(e, n) {
	t.stores.useDevelopStore.getState().setDynParams(Ct(e, n));
}
function Z(e, n) {
	t.stores.useDevelopStore.getState().commitEdit(`G'MIC: ${e}`, { detail: n });
}
function ri(e) {
	if (e !== void 0) return typeof e == "boolean" ? e ? "On" : "Off" : Array.isArray(e) ? e.map((e) => String(+e.toFixed(4))).join(", ") : typeof e == "number" ? String(+e.toFixed(4)) : e;
}
function ii(e) {
	X(e.id, {
		on: !1,
		values: {}
	}), Z(`${e.name} reset`);
}
function ai(n) {
	let r = t.ui, i = t.i18n.useT(), { item: a } = n, o = t.stores.useDevelopStore((e) => e.paramBag[M(a.id)]), s = B((e) => e.catalogue), c = B((e) => e.problem), l = B((e) => e.status.error), u = P({ [M(a.id)]: o }, a.id), d = e.useMemo(() => jn(a, s), [a, s]), f = e.useMemo(() => W(d, u?.values ?? {}), [d, u?.values]);
	e.useEffect(() => {
		a.kind === "filter" && an();
	}, [a.kind]);
	let p = a.kind === "filter" && s ? x(s, a) ?? void 0 : void 0;
	if (a.kind === "filter" && !s) return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, c ? c.text : i("Reading G'MIC's filters…")), c && /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		onClick: () => ln("filters")
	}, i("Open the G'MIC store")));
	if (a.kind === "filter" && !p) return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("This G'MIC has no \"{name}\" filter. Update G'MIC's filters in Preferences, or remove it in the G'MIC store.", { name: a.name })));
	let m = p?.interactive ? U(p.command) : void 0, h = m ? d.filter((e) => "name" in e && m.settings.includes(e.name)) : d, g = (e, t) => X(a.id, wt(Q(a.id), e, t)), _ = (e) => d.filter(D).find((t) => O(t) === e)?.name ?? e, v = h.flatMap((e) => e.kind === "note" && e.text ? [e.text] : []).join("\n\n"), y = m?.previewScale ?? p?.previewScale ?? "any", b = y === "any" ? null : y;
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 8 }, /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		justify: "space-between"
	}, /* @__PURE__ */ e.createElement(r.Toggle, {
		label: i("On"),
		checked: u?.on === !0,
		onChange: (e) => {
			let t = Q(a.id);
			X(a.id, {
				...t,
				on: e,
				values: t?.values ?? f
			}), Z(`${a.name} ${e ? "on" : "off"}`);
		}
	}), (b || v !== "") && /* @__PURE__ */ e.createElement(r.Row, { gap: 4 }, b && /* @__PURE__ */ e.createElement("span", { title: i(b === "actual" ? "Its settings are in pixels: judge it at 100 %." : "Judge it with the whole photo in view: zoomed in, its preview can differ from the export.") }, /* @__PURE__ */ e.createElement(r.Badge, null, b === "actual" ? "100 %" : i("Whole photo"))), v !== "" && /* @__PURE__ */ e.createElement("span", { title: v }, /* @__PURE__ */ e.createElement(r.Badge, null, i("Notes"))))), /* @__PURE__ */ e.createElement(Hr, {
		params: h,
		values: f,
		onChange: g,
		onCommit: (e) => Z(`${a.name}: ${_(e).toLowerCase()}`, ri(W(d, Q(a.id)?.values ?? {})[e]))
	}), m?.Panel && p && /* @__PURE__ */ e.createElement(m.Panel, {
		id: a.id,
		name: a.name,
		filter: p,
		values: f,
		data: u?.data,
		setData: (e) => X(a.id, Tt(Q(a.id), e)),
		commit: (e) => Z(e.replace(/^G'MIC: /, ""))
	}), h.length === 0 && !m && /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("No settings.")), a.kind === "script" && /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => ln("scripts", a.id)
	}, i("Edit script…")), u?.on && l && /* @__PURE__ */ e.createElement("div", { style: {
		display: "grid",
		whiteSpace: "pre-wrap"
	} }, /* @__PURE__ */ e.createElement(r.Text, {
		role: "alert",
		selectable: !0
	}, l)));
}
function Q(e) {
	return P(t.stores.useDevelopStore.getState().paramBag, e);
}
function oi(t) {
	let n = V().find((e) => e.id === t.id);
	return n ? /* @__PURE__ */ e.createElement("div", {
		style: { padding: 12 },
		onPointerDownCapture: () => R().setState({ focus: t.id })
	}, /* @__PURE__ */ e.createElement(ai, { item: n })) : null;
}
//#endregion
//#region src/panels.ts
function si(t) {
	let n = /* @__PURE__ */ new Map();
	return { sync(r, i) {
		let a = new Set(r.map((e) => e.id));
		for (let [e] of n) a.has(e) || (t.dock.isPanelOpen(M(e)) && t.dock.togglePanel(M(e)), t.unregisterPanel(M(e)), n.delete(e));
		r.forEach((r, a) => {
			let o = n.get(r.id);
			o !== r.name && (t.registerPanel({
				id: M(r.id),
				title: r.name,
				component: () => e.createElement(oi, { id: r.id }),
				order: 200 + a,
				defaultDock: {
					module: "develop",
					direction: "right"
				},
				modules: ["develop"],
				onReset: () => ii(r),
				ownsBag: [M(r.id)]
			}), n.set(r.id, r.name), o === void 0 && i && !t.dock.isPanelOpen(M(r.id)) && t.dock.togglePanel(M(r.id)));
		});
	} };
}
//#endregion
//#region src/Store.tsx
var ci = 150, $ = "", li = {
	flex: 1,
	minWidth: 0,
	display: "flex",
	flexWrap: "wrap",
	alignItems: "baseline",
	columnGap: 6
};
function ui(e, t, n) {
	let r = (t) => e.some((e) => e.id !== n && e.kind === "script" && e.name.trim().toLowerCase() === t.toLowerCase());
	if (!r(t)) return t;
	for (let e = 2;; e++) if (!r(`${t} ${e}`)) return `${t} ${e}`;
}
function di(e) {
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
function fi(e) {
	return [...new Set(e.categories.map((e) => e.name.split(" › ")[0]))];
}
function pi(n) {
	let r = t.ui, i = t.i18n.useT(), a = B((e) => e.catalogue), [o, s] = e.useState(""), { category: c } = n, l = e.useMemo(() => a ? oe(a, o).filter((e) => c === $ || e.category === c || e.category.startsWith(`${c} › `)) : [], [
		a,
		o,
		c
	]);
	if (!a) return null;
	let u = (e) => n.items.find((t) => t.kind === "filter" && ae(t, e)), d = l.slice(0, ci), f = di(d);
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.TextInput, {
		value: o,
		placeholder: c === $ ? i("Search filters") : i("Search {category}", { category: c }),
		"aria-label": i("Search filters"),
		onChange: s
	}), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("{count} filters", { count: l.length })), /* @__PURE__ */ e.createElement("div", {
		role: "list",
		"aria-label": i("Filters"),
		style: {
			display: "grid",
			gap: 2
		}
	}, d.map((t, a) => {
		let o = u(t);
		return /* @__PURE__ */ e.createElement("div", {
			key: f[a],
			role: "listitem",
			style: {
				display: "flex",
				alignItems: "center",
				gap: 6
			}
		}, /* @__PURE__ */ e.createElement("div", {
			style: li,
			title: `${t.category} › ${t.name}`
		}, /* @__PURE__ */ e.createElement(r.Text, null, t.name), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, t.category)), o ? /* @__PURE__ */ e.createElement(r.Button, {
			size: "sm",
			variant: "ghost",
			"aria-label": i("Remove {name}", { name: t.name }),
			onClick: () => H(bt(n.items, o.id))
		}, i("Remove")) : Tn(t) ? /* @__PURE__ */ e.createElement(r.Button, {
			size: "sm",
			"aria-label": i("Install {name}", { name: t.name }),
			onClick: () => H(vt(n.items, t))
		}, i("Install")) : /* @__PURE__ */ e.createElement(r.Text, {
			tone: "muted",
			title: i("It only works in G'MIC's own window, which Safelight doesn't open.")
		}, i("Not available")));
	})), l.length > ci && /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("{count} more: narrow the search.", { count: l.length - ci })));
}
function mi(n) {
	let r = t.ui, i = t.i18n.useT(), a = n.items.filter((e) => e.kind === "script"), o = B((e) => e.storeScript), [s, c] = e.useState(o ?? a[0]?.id ?? null);
	e.useEffect(() => {
		o && c(o);
	}, [o]);
	let l = a.find((e) => e.id === s) ?? null, u = l ? T(l.source).filter(D).map((e) => e.name) : [], d = () => {
		let e = yt(n.items, ui(n.items, i("New script")), ft);
		H(e), c(e[e.length - 1].id);
	}, f = (e) => l && H(St(n.items, l.id, e));
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 8 }, /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, a.length > 0 && /* @__PURE__ */ e.createElement(r.Select, {
		ariaLabel: i("Script"),
		value: l?.id ?? "",
		options: a.map((e) => ({
			value: e.id,
			label: e.name
		})),
		onChange: c
	}), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		title: i("A script is G'MIC words run on the photo, each a Develop panel of its own. #@gui lines give it settings, which reach it as $1, $2 and on."),
		onClick: d
	}, i("New script")), l && /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => H(bt(n.items, l.id))
	}, i("Delete"))), l && /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement(r.Field, { label: i("Name") }, /* @__PURE__ */ e.createElement(r.TextInput, {
		"aria-label": i("Script name"),
		value: l.name,
		onChange: (e) => f({ name: e }),
		onBlur: () => f({ name: ui(n.items, l.name.trim() || i("Script"), l.id) })
	})), /* @__PURE__ */ e.createElement(r.TextArea, {
		mono: !0,
		rows: 20,
		"aria-label": i("Script source"),
		title: i("Changes show in Develop as you type."),
		spellCheck: !1,
		value: l.source,
		onChange: (e) => f({ source: e })
	}), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, u.length > 0 ? i("Settings: {names}.", { names: u.join(", ") }) : i("No settings."))));
}
var hi = {
	display: "flex",
	alignItems: "center",
	gap: 6,
	padding: "2px 0"
}, gi = {
	cursor: "grab",
	touchAction: "none",
	padding: "0 4px",
	opacity: .6,
	userSelect: "none"
};
function _i(n) {
	let r = t.ui, i = t.i18n.useT(), a = e.useRef(null), [o, s] = e.useState(null), c = (e, t) => H(xt(n.items, e, t)), l = (e) => {
		let t = [...a.current?.querySelectorAll("[data-row]") ?? []], n = t.findIndex((t) => {
			let n = t.getBoundingClientRect();
			return e < n.top + n.height / 2;
		});
		return n < 0 ? t.length - 1 : n;
	};
	return n.items.length === 0 ? /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("Nothing installed yet. Install filters, or write a script, and each becomes a Develop panel."))) : /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement("div", {
		ref: a,
		role: "list",
		"aria-label": i("Installed"),
		title: i("They apply in this order, top first.")
	}, n.items.map((t, a) => /* @__PURE__ */ e.createElement("div", {
		key: t.id,
		"data-row": !0,
		role: "listitem",
		style: {
			...hi,
			opacity: o?.id === t.id ? .5 : 1
		}
	}, /* @__PURE__ */ e.createElement("span", {
		"aria-hidden": !0,
		title: i("Drag to reorder"),
		style: gi,
		onPointerDown: (e) => {
			e.currentTarget.setPointerCapture(e.pointerId), s({
				id: t.id,
				to: a
			});
		},
		onPointerMove: (e) => o?.id === t.id && s({
			id: t.id,
			to: l(e.clientY)
		}),
		onPointerUp: () => {
			o?.id === t.id && o.to !== a && c(t.id, o.to > a ? o.to - 1 : o.to), s(null);
		},
		onPointerCancel: () => s(null)
	}, "⠿"), /* @__PURE__ */ e.createElement("div", { style: li }, /* @__PURE__ */ e.createElement(r.Text, null, t.name), t.kind === "script" && /* @__PURE__ */ e.createElement(r.Badge, null, i("script"))), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		"aria-label": i("Move {name} up", { name: t.name }),
		disabled: a === 0,
		onClick: () => c(t.id, a - 1)
	}, "↑"), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		"aria-label": i("Move {name} down", { name: t.name }),
		disabled: a === n.items.length - 1,
		onClick: () => c(t.id, a + 1)
	}, "↓"), /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		"aria-label": i("Remove {name}", { name: t.name }),
		onClick: () => H(bt(n.items, t.id))
	}, i("Remove"))))));
}
function vi(n) {
	let r = t.ui, i = t.i18n.useT(), a = B((e) => e.catalogue), o = B((e) => e.problem), s = B((e) => e.loading);
	return e.useEffect(an, []), s ? /* @__PURE__ */ e.createElement(r.ProgressBar, {
		indeterminate: !0,
		label: i("Reading G'MIC's filters…")
	}) : o || !a ? /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, o?.needsUpdate ? i("G'MIC's filter list comes with its update, which hasn't been downloaded yet.") : o?.text ?? ""), /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: o?.needsUpdate ? "primary" : void 0,
		onClick: () => void z(n.deps, o?.needsUpdate === !0)
	}, o?.needsUpdate ? i("Download filters") : i("Try again")))) : null;
}
var yi = {
	width: 190,
	flex: "none",
	display: "grid",
	alignContent: "start",
	gap: 2,
	paddingRight: 12,
	overflowY: "auto"
}, bi = {
	justifyContent: "flex-start",
	textAlign: "left"
}, xi = {
	...bi,
	paddingLeft: 18
};
function Si(n) {
	let r = t.ui, i = t.i18n.useT(), a = B((e) => e.catalogue), o = (e) => R().setState({
		storeTab: e,
		storeScript: null
	}), s = (t, i) => /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		full: !0,
		style: bi,
		role: "tab",
		"aria-selected": n.tab === t,
		active: n.tab === t && (t !== "filters" || n.category === $),
		onClick: () => {
			o(t), t === "filters" && n.onCategory($);
		}
	}, i);
	return /* @__PURE__ */ e.createElement("div", {
		role: "tablist",
		"aria-orientation": "vertical",
		style: yi
	}, s("filters", i("Filters")), n.tab === "filters" && a && fi(a).map((t) => /* @__PURE__ */ e.createElement(r.Button, {
		key: t,
		size: "sm",
		variant: "ghost",
		full: !0,
		active: n.category === t,
		style: xi,
		onClick: () => n.onCategory(t)
	}, t)), s("scripts", i("Scripts")), s("installed", i("Installed ({count})", { count: n.installed })));
}
function Ci(n) {
	let r = t.ui, i = V(), a = B((e) => e.storeTab), [o, s] = e.useState($), { program: c, version: l, refresh: u } = yr(n.deps);
	return c === void 0 ? null : c ? /* @__PURE__ */ e.createElement("div", { style: {
		display: "flex",
		flex: 1,
		minHeight: 0,
		padding: 16
	} }, /* @__PURE__ */ e.createElement(Si, {
		tab: a,
		category: o,
		installed: i.length,
		onCategory: s
	}), /* @__PURE__ */ e.createElement("div", { style: {
		flex: 1,
		minWidth: 0,
		overflowY: "auto",
		paddingRight: 4
	} }, a === "filters" && /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(vi, { deps: n.deps }), /* @__PURE__ */ e.createElement(pi, {
		items: i,
		category: o
	})), a === "scripts" && /* @__PURE__ */ e.createElement(mi, { items: i }), a === "installed" && /* @__PURE__ */ e.createElement(_i, { items: i }))) : /* @__PURE__ */ e.createElement("div", { style: {
		maxWidth: 560,
		padding: 16
	} }, /* @__PURE__ */ e.createElement(br, {
		deps: n.deps,
		program: null,
		version: l,
		onChange: () => {
			u(), z(n.deps);
		}
	}));
}
//#endregion
//#region src/thumbnail.ts
var wi = (e) => [
	e.kind === "filter" ? e.command : e.source,
	e.values,
	e.data ?? null
];
function Ti(e) {
	return {
		id: "gmic.thumbnail",
		describe({ paramBag: t }) {
			let n = e.enabled() ? F(e.installed(), t) : [];
			return n.length > 0 ? JSON.stringify(n.map(wi)) : null;
		},
		async finish({ data: t, width: n, height: r }, { edit: i, signal: a }) {
			let o = F(e.installed(), i.paramBag);
			if (o.length === 0) return;
			await e.previewIdle(a), a.throwIfAborted();
			let s = await rr(e, o, {
				data: t,
				width: n,
				height: r,
				max: 255
			}, {
				preview: !0,
				signal: a
			});
			return {
				data: Uint8ClampedArray.from(s.rgba, (e) => e * 255),
				width: s.width,
				height: s.height
			};
		}
	};
}
//#endregion
//#region src/index.tsx
var Ei = "gmic.store-button", Di = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\"><path fill=\"black\" d=\"M3 2h10a1 1 0 0 1 1 1v3h-1.5V3.5h-9v9h9V10H8V8.5h6V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z\"/><circle cx=\"8\" cy=\"8\" r=\"1.6\" fill=\"black\"/></svg>";
function Oi(e, t) {
	return {
		engine: Be(e.programs, t),
		scripts: () => N(e.settings).filter((e) => e.kind === "script"),
		render: (t, n) => ur(e, t, {
			longEdge: cr(e.settings),
			bits: 16,
			signal: n
		}),
		displayName: (t) => e.catalog.photoDisplayName(t)
	};
}
function ki(e) {
	let t = ut(e.settings);
	if (t.length === 0) return;
	let n = N(e.settings);
	for (let e of t) n = yt(n, e.name, e.source);
	gt(e.settings, n), e.settings.set(ct, null);
}
function Ai(t) {
	n(t), ki(t);
	let r = Oi(t, () => o());
	rn(r);
	let i = {
		installed: () => N(t.settings),
		catalogue: () => r.engine.catalogue(),
		runStack: r.engine.runStack
	};
	t.registerProcessingStage(Un()), t.registerExportProcessor(or({
		...i,
		editState: (e) => t.catalog.getEditState(e)
	}));
	let a = Ti({
		...i,
		enabled: () => Er(t.settings),
		previewIdle: cn
	}), o = () => t.registerThumbnailFinisher(a);
	o(), t.commands.register(Vn(r)), t.registerSettings({
		title: "G'MIC",
		fields: [],
		component: () => /* @__PURE__ */ e.createElement(jr, { deps: r }),
		keywords: [
			"gmic",
			"g'mic",
			"filters",
			"scripts"
		]
	}), t.registerWindow({
		id: en,
		title: "G'MIC store",
		component: () => /* @__PURE__ */ e.createElement(Ci, { deps: r }),
		maximizable: !0
	}), t.registerTopBarButton({
		id: Ei,
		label: "G'MIC store",
		svg: Di,
		onClick: () => t.windows.toggle(en)
	}), t.registerSlot({
		id: "gmic.canvas",
		slot: "develop-canvas-overlay",
		component: () => /* @__PURE__ */ e.createElement(Zr, { deps: r })
	});
	let s = si(t);
	s.sync(N(t.settings), !1), t.settings.onChange((e) => {
		e === "installed" && s.sync(N(t.settings), !0);
	});
}
//#endregion
export { Di as ICON, Ei as STORE_BUTTON, Ai as activate, Oi as createDeps };

//# sourceMappingURL=index.js.map