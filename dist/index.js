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
		let [n, r, a, o] = t.text.split(/\s+/).map(Number);
		c = t.next;
		let l = n * r * a * o;
		if (!(l >= 0) || c + l * i.bytes > e.length) throw Error("G'MIC's image file ends early.");
		s.push({
			width: n,
			height: r,
			channels: o,
			stride: n * r * a,
			at: c
		}), c += l * i.bytes;
	}
	return {
		type: i,
		little: a,
		view: o,
		images: s
	};
}
function de(e) {
	let { type: t, little: n, view: r, images: i } = ue(e);
	return i.map(({ width: e, height: i, channels: a, stride: o, at: s }) => {
		let c = e * i, l = new Float32Array(c * a);
		for (let e = 0; e < a; e++) for (let i = 0; i < c; i++) l[e * c + i] = t.read(r, s + (e * o + i) * t.bytes, n);
		return {
			width: e,
			height: i,
			channels: a,
			data: l
		};
	});
}
var C = 65535;
function fe({ data: e, width: t, height: n, max: r }) {
	let i = t * n, a = new TextEncoder().encode(`1 uint16 little_endian\n${t} ${n} 1 3\n`), o = new Uint8Array(a.length + i * 6);
	o.set(a, 0);
	let s = new DataView(o.buffer, a.length), c = C / r;
	for (let t = 0; t < 3; t++) for (let n = 0; n < i; n++) s.setUint16((t * i + n) * 2, Math.round(e[n * 4 + t] * c), !0);
	return o;
}
function pe(e, t) {
	let { little: n, type: r, view: i, images: a } = ue(e), [o] = a;
	if (!o || o.channels === 0) return null;
	if (r !== S.uint16) throw Error("G'MIC's result isn't in 16-bit codes.");
	let { width: s, height: c, channels: l, stride: u, at: d } = o, f = s * c, p = new Uint16Array(f * 4), m = (e) => d + e * u * 2;
	for (let e = 0; e < 3; e++) {
		let t = m(l >= 3 ? e : 0);
		for (let r = 0; r < f; r++) p[r * 4 + e] = i.getUint16(t + r * 2, n);
	}
	let h = l === 2 ? 1 : l >= 4 ? 3 : null, g = s === t.width && c === t.height, _ = C / t.max;
	for (let e = 0; e < f; e++) {
		let r = h === null ? 1 : i.getUint16(m(h) + e * 2, n) / C;
		if (r < 1) for (let n = e * 4; n < e * 4 + 3; n++) p[n] = Math.round(p[n] * r + (g ? t.data[n] * _ * (1 - r) : 0));
		p[e * 4 + 3] = C;
	}
	return {
		data: p,
		width: s,
		height: c
	};
}
function me(e, t, n, r) {
	let i = t * n, a = new Float32Array(i * 3);
	for (let t = 0; t < i; t++) a[t] = e[t * 4] * r, a[i + t] = e[t * 4 + 1] * r, a[2 * i + t] = e[t * 4 + 2] * r;
	return {
		width: t,
		height: n,
		channels: 3,
		data: a
	};
}
function he(e, t) {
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
var ge = "_safelight_run", _e = "_safelight_job", ve = /^[A-Za-z_][A-Za-z0-9_]*\s*:/m;
function ye(e) {
	return ve.test(e);
}
var w = (e, t) => t ? `${e} ${t}` : e, T = (e) => e.split(/\r?\n/).map((e) => e.trim() === "" ? "" : `  ${e}`).join("\n");
function be(e, t) {
	return [
		`${ge} :`,
		...t === 16 ? ["  div 257"] : [],
		`  ${e}`,
		"  foreach { cut 0,255 mul 257 }",
		""
	].join("\n");
}
function xe(e, t = 16) {
	let n = (e) => be(e, t);
	if (e.kind === "line") return `${n(_e)}\n${_e} :\n${T(e.line)}\n`;
	if (ye(e.source)) {
		if (!/^main\s*:/m.test(e.source)) throw Error("This script defines commands, so it needs one called main: that's where it starts.");
		return `${n(w("main", e.args))}\n${e.source}\n`;
	}
	let r = `${_e}_body`;
	return `${n(w(r, e.args))}\n${r} :\n${T(e.source)}\n`;
}
var Se = "_safelight_stack", Ce = /^main(\s*:)/m, we = [
	"  if d>1 slices 0 fi",
	"  if s>4 channels 0,3 fi",
	"  if (s==2||s==4)&&(w!=$_sl_width||h!=$_sl_height)",
	"    sh[0] 0,{s-2} sh[0] {0,s-1} div[2] 255 mul[1] [2] rm[1,2] channels 0,{s-2}",
	"  fi",
	"  mul 257 round",
	`  if w*h*s*2>${1024 ** 3 - 1024} ({w},{h}) o[-1] too-large.cimg,uint32 else o[0] out.cimg,uint16 fi`,
	"  rm"
];
function Te(e, t = {}, n = "floats") {
	return Ee(e, t, n).text;
}
function Ee(e, t, n) {
	let r = [], i = [], a = [];
	e.forEach((e, t) => {
		let n = e.kind === "script" ? {
			...e,
			source: e.source.replace(/\r\n?/g, "\n")
		} : e, o = `_sl_step_${t + 1}`;
		if (n.kind === "line") r.push(o), a.push(1), i.push(`${o} :\n${T(n.line)}\n`);
		else if (ye(n.source)) {
			if (!Ce.test(n.source)) throw Error("A script that defines commands needs one called main: that's where it starts.");
			let e = `_sl_main_${t + 1}`;
			r.push(w(e, n.args)), a.push(0), i.push(`${n.source.replace(Ce, `${e}$1`).replace(/\s*$/, "")}\n`);
		} else r.push(w(o, n.args)), a.push(1), i.push(`${o} :\n${T(n.source)}\n`);
	});
	let o = Object.entries(t).map(([e, t]) => `  ${e}=${t}`), s = n === "codes", c = [
		`${Se} :`,
		...s ? ["  div 257", "  _sl_width={w} _sl_height={h}"] : [],
		...o,
		...r.flatMap((e) => [`  ${e}`, "  k[0]"]),
		"  cut 0,255",
		...s ? we : [],
		""
	].join("\n"), l = [c, ...i].join("\n"), u = (e) => e.split("\n").length - 1, d = u(c) + 2;
	return {
		text: l,
		starts: i.map((e, t) => {
			let n = d + a[t];
			return d += u(e) + 1, n;
		})
	};
}
var De = /\*\*\* Error in \.\/_safelight_stack\/_sl_(?:step|main)_(\d+)\/\S*(?: \(file 'job\.gmic', line #(\d+)\))?/g;
function Oe(e, t, n = {}, r = "floats") {
	let { starts: i } = Ee(t, n, r);
	return e.replace(De, (e, n, r) => {
		let a = Number(n) - 1, o = t[a];
		if (!o?.name) return e;
		let s = r === void 0 ? 0 : Number(r) - i[a] + 1, c = o.kind === "script" && o.own && s >= 1 ? `, line ${s}` : "";
		return `*** Error in ${o.name}${c}`;
	});
}
function ke(e = "floats") {
	let t = [
		"-v",
		"0",
		"-m",
		"job.gmic",
		"input.cimg",
		Se
	];
	return e === "codes" ? t : [
		...t,
		"-o",
		"out.cimg,float32"
	];
}
function Ae(e, t, n = !1) {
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
var je = "_safelight_catalogue";
function Me() {
	return [
		`${je} :`,
		"  l[] { i cimgz:${_path_rc}update$_version.gmic onfail l[] { it ${_path_rc}update$_version.gmic onfail } }",
		"  if $! o[-1] raw:filters.gmic,uint8 fi",
		""
	].join("\n");
}
function Ne() {
	return [
		"-v",
		"0",
		"-m",
		"job.gmic",
		"input.png",
		ge,
		"-o",
		"out.png,16"
	];
}
function E(e) {
	return _(o(e));
}
//#endregion
//#region src/gmic/engine.ts
var Pe = class extends Error {
	constructor() {
		super("G'MIC isn't set up. Set it up in Preferences ▸ G'MIC, or from the G'MIC store."), this.name = "NotSetUpError";
	}
}, Fe = class extends Error {
	constructor() {
		super("G'MIC has no filter list yet: it comes with G'MIC's update. Run gmic update, or choose Download filters in the G'MIC store."), this.name = "NeedsUpdateError";
	}
}, Ie = class extends Error {
	width;
	height;
	constructor(e, t) {
		super(`G'MIC's result is ${e} × ${t} pixels, too large to bring back.`), this.width = e, this.height = t, this.name = "TooLargeError";
	}
}, Le = [
	137,
	80,
	78,
	71,
	13,
	10,
	26,
	10
], Re = 36e5, D = 3e5;
function ze(e) {
	if (!(e.length > 24 && Le.every((t, n) => e[n] === t))) throw Error("Safelight's render isn't a PNG.");
	return e[24];
}
var Be = /\u001b\[[0-9;]*[A-Za-z]/g, Ve = (e) => e.replace(Be, "").replace(/\r/g, "");
function He(e) {
	if (e.killed === "timeout") return "G'MIC took too long and was stopped.";
	if (e.killed === "cancelled") return "Stopped.";
	let t = Ve(e.stderr).split("\n").map((e) => e.replace(/^\s*\[gmic\]\s?/, "").trim()).filter(Boolean), n = t.filter((e) => e.includes("***")), r = n.length > 0 ? n : t.slice(-6);
	return r.length > 0 ? `G'MIC: ${r.join("\n")}` : `G'MIC stopped with exit code ${e.exitCode ?? "unknown"}.`;
}
var Ue = (e) => new TextEncoder().encode(e);
function We(e) {
	return Object.keys(e).filter((e) => /^out(_\d+)?\.png$/.test(e)).sort().map((t) => e[t]);
}
function Ge(e, t = () => {}) {
	let n = null;
	async function r() {
		let [t] = await e.list();
		return t ?? null;
	}
	async function i() {
		let e = await r();
		if (!e) throw new Pe();
		return e.token;
	}
	async function a(t, n) {
		let r = await e.run(await i(), t, n);
		if (r.killed === "cancelled") throw new DOMException("Stopped.", "AbortError");
		if (r.exitCode !== 0 || r.killed) throw Error(He(r));
		return r;
	}
	async function o(e, t, n, r) {
		return (await a(ke(r), {
			files: {
				"input.cimg": e,
				"job.gmic": Ue(Te(t, n.vars, r))
			},
			outputs: r === "codes" ? ["out.cimg", "too-large.cimg"] : ["out.cimg"],
			timeoutMs: Re,
			signal: n.signal,
			onOutput: n.onOutput
		}).catch((e) => {
			throw e instanceof Error && e.constructor === Error ? Error(Oe(e.message, t, n.vars, r)) : e;
		})).files;
	}
	async function s(e) {
		let t = (await a([
			"-v",
			"0",
			"-m",
			"catalogue.gmic",
			je
		], {
			files: { "catalogue.gmic": Ue(Me()) },
			outputs: ["filters.gmic"],
			timeoutMs: D,
			signal: e.signal
		})).files["filters.gmic"], n = t ? ne(new TextDecoder().decode(t)) : null;
		if (!n || n.categories.length === 0) throw new Fe();
		return n;
	}
	async function c(e = {}) {
		let t = await i();
		if (n?.token !== t) {
			let r = s(e);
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
			let r = ze(e) === 16 ? 16 : 8, i = We((await a(Ne(), {
				files: {
					"input.png": e,
					"job.gmic": Ue(xe(t, r))
				},
				outputs: ["out.png", "out_*"],
				timeoutMs: Re,
				signal: n.signal,
				onOutput: n.onOutput
			})).files);
			if (i.length === 0) throw Error("G'MIC left no image to save.");
			return i;
		},
		async runStack(e, t, n = {}) {
			let r = (await o(le(e), t, n, "floats"))["out.cimg"], [i] = r ? de(r) : [];
			if (!i) throw Error("G'MIC left no image.");
			return i;
		},
		async runCodes(e, t, n = {}) {
			let r = await o(fe(e), t, n, "codes"), i = r["too-large.cimg"];
			if (i) {
				let [e, t] = de(i)[0].data;
				throw new Ie(e, t);
			}
			let a = r["out.cimg"], s = a ? pe(a, e) : null;
			if (!s) throw Error("G'MIC left no image.");
			return s;
		},
		catalogue: c,
		async update(e = {}) {
			await a([
				"-v",
				"0",
				"update"
			], {
				timeoutMs: D,
				signal: e.signal,
				onOutput: e.onOutput
			}), n = null;
			let r = await c(e);
			return t(), r;
		},
		async version() {
			let e = await a(["version"], { timeoutMs: D });
			return /(\d+\.\d+\.\d+)/.exec(Ve(e.stdout + e.stderr))?.[1] ?? "unknown";
		},
		async help(e) {
			let t = await a(["help", e], { timeoutMs: D });
			return Ve(t.stdout || t.stderr).replace(/^\n+|\s+$/g, "");
		},
		reset() {
			n = null, t();
		}
	};
}
//#endregion
//#region src/gmic/params.ts
function O(e) {
	return e.kind !== "fixed" && e.kind !== "note" && e.kind !== "heading" && e.kind !== "link" && e.kind !== "separator";
}
var k = (e) => e.key ?? e.name;
function Ke(e) {
	let t = {};
	for (let n of e) O(n) && (t[k(n)] = Array.isArray(n.default) ? [...n.default] : n.default);
	return t;
}
function A(e) {
	return Number.isFinite(e) ? Number.isInteger(e) ? String(e) : e.toFixed(10).replace(/0+$/, "").replace(/\.$/, "") : "0";
}
function qe(e) {
	return e !== "" && !/[\s",]/.test(e) ? e : `"${e.replace(/\\/g, "\\\\").replace(/"/g, "\\\"")}"`;
}
function Je(e) {
	return `"${e.replace(/\\/g, "\\\\").replace(/"/g, "\\\"")}"`;
}
function Ye(e) {
	return e.map((e) => /[\s"]/.test(e) || e === "" ? qe(e) : e).join(" ");
}
function Xe(e, t, n) {
	return Math.min(n, Math.max(t, e));
}
function Ze(e, t) {
	if (e.kind === "fixed") return [e.value];
	if (!O(e)) return [];
	let n = t[k(e)] ?? e.default;
	switch (e.kind) {
		case "float": return [A(Xe(Number(n), e.min, e.max))];
		case "int": return [A(Math.round(Xe(Number(n), e.min, e.max)))];
		case "bool": return [n === !0 ? "1" : "0"];
		case "choice": return [A(Xe(Math.round(Number(n)), 0, e.choices.length - 1))];
		case "color":
		case "point": return (Array.isArray(n) ? n : e.default).map(A);
		case "text": return [Je(String(n))];
	}
}
function Qe(e, t) {
	return e.filter((e) => "pos" in e).sort((e, t) => e.pos - t.pos).flatMap((e) => Ze(e, t));
}
function $e(e, t) {
	return Qe(e, t).join(",");
}
var j = (e) => e.toLowerCase().replace(/[^a-z0-9]/g, ""), et = (e) => e.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
function tt(e, t) {
	let n = j(t), r = e.filter((e) => e.key !== void 0 && j(e.key) === n);
	if (r.length > 0) return r;
	let i = e.filter((e) => j(e.name) === n);
	return i.length > 0 ? i : e.filter((e) => j(e.name).startsWith(n) || et(e.name).some((e) => e.startsWith(n)));
}
function nt(e, t) {
	let n = Number(t);
	if (t.trim() === "" || !Number.isFinite(n)) throw Error(`${e.name} takes a number, not "${t}".`);
	return n;
}
function rt(e, t, n) {
	let r = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(t);
	if (r) return r[1].match(/../g).map((e) => parseInt(e, 16));
	let i = t.split(",").map((e) => Number(e));
	if (i.some((e) => !Number.isFinite(e)) || n !== null && i.length !== n) {
		let r = n === 2 ? "x,y" : "#rrggbb or r,g,b";
		throw Error(`${e.name} takes ${r}, not "${t}".`);
	}
	return i;
}
var it = /* @__PURE__ */ new Set([
	"1",
	"on",
	"yes",
	"true"
]), at = /* @__PURE__ */ new Set([
	"0",
	"off",
	"no",
	"false"
]);
function ot(e, t) {
	switch (e.kind) {
		case "float":
		case "int": return nt(e, t);
		case "bool": {
			let n = t.toLowerCase();
			if (it.has(n)) return !0;
			if (at.has(n)) return !1;
			throw Error(`${e.name} takes on or off, not "${t}".`);
		}
		case "choice": {
			let n = e.choices.findIndex((e) => j(e) === j(t));
			if (n >= 0) return n;
			let r = Number(t);
			if (Number.isInteger(r) && r >= 0 && r < e.choices.length) return r;
			throw Error(`${e.name} takes one of ${e.choices.join(", ")}.`);
		}
		case "color": return rt(e, t, null);
		case "point": {
			let [n, r] = rt(e, t, 2);
			return [n, r];
		}
		case "text": return t;
	}
}
function st(e, t) {
	let n = e.filter(O), r = Ke(e);
	for (let e of t) {
		let t = e.indexOf("=");
		if (t <= 0) throw Error(`"${e}" isn't a value: write Name=value.`);
		let i = e.slice(0, t), a = tt(n, i);
		if (a.length === 0) {
			let e = n.map(k).join(", ");
			throw Error(`No parameter "${i}".${e ? ` It has: ${e}.` : " It has none."}`);
		}
		if (a.length > 1) throw Error(`"${i}" could be ${a.map(k).join(" or ")}.`);
		r[k(a[0])] = ot(a[0], e.slice(t + 1));
	}
	return r;
}
//#endregion
//#region src/gmic/words.ts
var ct = [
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
], lt = [
	"gmic <G'MIC words…>",
	"gmic filters [search]",
	"gmic filter <name> [Name=value…]",
	"gmic script <name> [Name=value…]",
	"gmic scripts",
	"gmic help [command]",
	"gmic status",
	"gmic update"
], ut = (e) => e.indexOf("=") > 0;
function dt(e) {
	let t = e.findIndex(ut);
	return {
		name: (t < 0 ? e : e.slice(0, t)).join(" ").trim(),
		assignments: t < 0 ? [] : e.slice(t)
	};
}
function ft(e) {
	if (e.length === 0) return { kind: "usage" };
	let [t, ...n] = e;
	switch (t) {
		case "run": return n.length === 0 ? { kind: "usage" } : {
			kind: "pipeline",
			line: Ye(n)
		};
		case "filters": return {
			kind: "filters",
			search: n.join(" ")
		};
		case "filter": {
			let { name: e, assignments: t } = dt(n);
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
			let { name: e, assignments: t } = dt(n);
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
			line: Ye(e)
		};
	}
}
//#endregion
//#region src/scripts.ts
var pt = "scripts";
function mt(e) {
	if (typeof e != "object" || !e) return !1;
	let t = e;
	return typeof t.id == "string" && typeof t.name == "string" && typeof t.source == "string";
}
function ht(e) {
	let t = e.get(pt, []);
	return Array.isArray(t) ? t.filter(mt) : [];
}
function gt(e, t) {
	let n = t.trim().replace(/\s+/g, " ").toLowerCase();
	return e.find((e) => e.name.trim().replace(/\s+/g, " ").toLowerCase() === n) ?? null;
}
var _t = "#@gui : Strength = float(2,0,10)\n# A G'MIC script. Each line is G'MIC words, run on the photo in turn;\n# #@gui lines above give it settings, read here as $1, $2 and on.\nblur $1\n", M = "gmic", vt = "installed", N = (e) => `${M}.f.${e}`, yt = (e) => typeof e == "object" && !!e && !Array.isArray(e);
function bt(e) {
	return !yt(e) || typeof e.id != "string" || !/^[A-Za-z0-9_-]+$/.test(e.id) || typeof e.name != "string" ? !1 : e.kind === "filter" ? typeof e.command == "string" : e.kind === "script" && typeof e.source == "string";
}
function P(e) {
	let t = e.get(vt, []);
	if (!Array.isArray(t)) return [];
	let n = /* @__PURE__ */ new Set();
	return t.filter((e) => bt(e) && !n.has(e.id) && !!n.add(e.id));
}
function xt(e, t) {
	e.set(vt, t.map((e) => e.kind === "filter" ? {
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
var St = () => crypto.randomUUID().replace(/-/g, "").slice(0, 12);
function Ct(e, t, n = St) {
	return e.some((e) => e.kind === "filter" && ae(e, t)) ? [...e] : [...e, {
		id: n(),
		kind: "filter",
		name: t.name,
		command: t.command
	}];
}
function wt(e, t, n, r = St) {
	return [...e, {
		id: r(),
		kind: "script",
		name: t,
		source: n
	}];
}
var Tt = (e, t) => e.filter((e) => e.id !== t);
function Et(e, t, n) {
	let r = e.find((e) => e.id === t);
	if (!r) return [...e];
	let i = e.filter((e) => e.id !== t), a = Math.max(0, Math.min(i.length, n));
	return [
		...i.slice(0, a),
		r,
		...i.slice(a)
	];
}
function Dt(e, t, n) {
	return e.map((e) => e.id === t && e.kind === "script" ? {
		...e,
		...n
	} : e);
}
function F(e, t) {
	let n = e?.[N(t)];
	return !yt(n) || typeof n.on != "boolean" || !yt(n.values) ? null : n.data === void 0 ? {
		on: n.on,
		values: n.values
	} : {
		on: n.on,
		values: n.values,
		data: n.data
	};
}
var Ot = (e, t) => ({ [N(e)]: t });
function kt(e, t, n) {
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
function At(e, t) {
	return {
		on: !0,
		values: e?.values ?? {},
		data: t
	};
}
function I(e, t, n) {
	let r = [];
	for (let i of e) {
		let e = F(t, i.id);
		e?.on && !n?.(i.id) && r.push({
			...i,
			...e
		});
	}
	return r;
}
var L = (e) => e.filter((e) => e.on), jt = [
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
].join("\n"), Mt = [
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
].join("\n"), Nt = [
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
].join("\n"), Pt = (e) => typeof e == "object" && !!e && !Array.isArray(e), Ft = (e) => typeof e == "number" && Number.isFinite(e), It = (e, t, n) => Math.min(n, Math.max(t, e)), Lt = (e, t) => ({
	kind: "script",
	source: `${e}\nmain :\n  ${t}\n`,
	args: ""
}), Rt = (e) => `"\\"${e.map(A).join(",")}\\""`, zt = [
	0,
	0,
	100,
	100
], Bt = .5, Vt = [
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
function Ht(e) {
	if (!Array.isArray(e) || e.length < 4 || e.length % 2 != 0 || !e.every(Ft)) return !1;
	for (let t = 2; t < e.length; t += 2) if (e[t] <= e[t - 2]) return !1;
	return e[0] === 0 && e[e.length - 2] === 100;
}
function Ut(e) {
	let t = Pt(e) && Array.isArray(e.curves) ? e.curves : [];
	return Array.from({ length: 5 }, (e, n) => Ht(t[n]) ? [...t[n]] : [...zt]);
}
var Wt = (e) => e.filter((e, t) => t % 2 == 0), Gt = (e) => e.filter((e, t) => t % 2 == 1);
function Kt(e, t) {
	let n = Wt(e), r = Gt(e), i = n.length;
	if (t <= n[0]) return r[0];
	if (t >= n[i - 1]) return r[i - 1];
	let a = 0;
	for (; n[a + 1] < t;) a++;
	let o = n[a], s = n[a + 1], c = r[a], l = r[a + 1], u = s - o, d = (t - o) / u;
	if (u < 1) return c + (l - c) * d;
	let f = (e) => e === 0 ? (r[1] - r[0]) / (n[1] - n[0]) : e === i - 1 ? (r[e] - r[e - 1]) / (n[e] - n[e - 1]) : (r[e + 1] - r[e - 1]) / (n[e + 1] - n[e - 1]), p = f(a) * u, m = f(a + 1) * u, h = d * d, g = h * d;
	return (2 * g - 3 * h + 1) * c + (g - 2 * h + d) * p + (-2 * g + 3 * h) * l + (g - h) * m;
}
var qt = "Color Space";
function Jt(e, t) {
	return Lt(jt, `_sl_curves ${It(Math.round(Number(e["Color Space"] ?? 0)) || 0, 0, 8)},${Rt(Ut(t).flatMap((e, t) => t === 0 ? e : [-1, ...e]))}`);
}
function R(e, t) {
	return (Pt(e) && Array.isArray(e.points) ? e.points : []).filter((e) => Array.isArray(e) && e.length === t && e.every(Ft)).map((e) => [...e]);
}
var Yt = (e, t, n) => e ? e([t, n]) : [t, n], Xt = [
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
function Zt(e, t) {
	return Lt(Mt, `_sl_warp ${Rt([...Xt, ...R(e, 4)].flatMap(([e, n, r, i]) => [...Yt(t, e, n), ...Yt(t, r, i)]))}`);
}
var Qt = "Input Type";
function $t(e, t, n) {
	let r = +(Number(e["Input Type"] ?? 0) === 1), i = R(t, 5);
	return Lt(Nt, `_sl_colorize ${r},${Rt((i.length === 1 ? [i[0], i[0]] : i).flatMap(([e, t, r, i, a]) => [
		...Yt(n, e, t),
		r,
		i,
		a
	]))}`);
}
//#endregion
//#region src/interactive/CurvesEditor.tsx
var en = (e) => Array.from({ length: e.length / 2 }, (t, n) => ({
	x: e[n * 2] / 100,
	y: e[n * 2 + 1] / 100
})), tn = (e, t, n) => Math.min(n, Math.max(t, e)), nn = (e) => Math.round(e * 1e6) / 1e6;
function rn(e, t) {
	let n = e.length - 1;
	return e.length < t.length / 2 && (e[0].x > 0 || e[n].x < 1) ? null : e.flatMap((e, t) => [t === 0 ? 0 : t === n ? 100 : nn(tn(e.x * 100, 0, 100)), nn(tn(e.y * 100, 0, 100))]);
}
function an(n) {
	let r = t.ui, i = t.i18n.useT(), { NodeCurveEditor: a } = t.components, [o, s] = e.useState(0), c = e.useRef(!1), l = Vt[Math.min(8, Math.max(0, Math.round(Number(n.values["Color Space"] ?? 0)) || 0))], u = Math.min(o, l.length - 1), d = Ut(n.data), f = d[u], p = e.useRef(f);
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
		nodes: en(f),
		evaluate: (e) => tn(Kt(p.current, e * 100) / 100, 0, 1),
		minGap: Bt / 100,
		onChange: (e) => {
			let t = rn(e, p.current);
			t && (c.current = !0, h(t));
		},
		onCommit: () => {
			c.current && (c.current = !1, n.commit(m));
		},
		onReset: () => {
			c.current = !1, h([...zt]), n.commit(`${m} reset`);
		}
	})), /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		justify: "flex-end"
	}, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => {
			h([...zt]), n.commit(`${m} reset`);
		}
	}, i("Reset curve"))));
}
//#endregion
//#region src/state.ts
var on = "gmic.store", sn = null, cn = null;
function ln(e) {
	sn = null, cn = e;
}
function un() {
	let { catalogue: e, loading: t, problem: n } = z().getState();
	cn && !e && !t && !n && B(cn);
}
function z() {
	return sn ??= t.stores.create()(() => ({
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
	})), sn;
}
var dn = (e) => e instanceof Error ? e.message : String(e);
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
				needsUpdate: e instanceof Fe,
				text: dn(e)
			}
		}), null;
	}
}
var fn = 1e4;
function pn(e) {
	let t = z();
	return e.aborted || !t.getState().status.busy ? Promise.resolve() : new Promise((n) => {
		let r = () => {
			clearTimeout(i), a(), e.removeEventListener("abort", r), n();
		}, i = setTimeout(r, fn), a = t.subscribe((e) => {
			e.status.busy || r();
		});
		e.addEventListener("abort", r);
	});
}
function V(e) {
	return z()(e);
}
function H() {
	let [n, r] = e.useState(() => P(t.settings));
	return e.useEffect(() => t.settings.onChange((e) => {
		e === "installed" && r(P(t.settings));
	}), []), n;
}
function U(e) {
	xt(t.settings, e);
}
function mn(e, n = null) {
	z().setState({
		storeTab: e,
		storeScript: n
	}), t.windows.open(on);
}
//#endregion
//#region src/interactive/handles.ts
function hn(e, n, r, i) {
	let a = t.develop.framePoint(e, n.clientX, n.clientY), o = (e) => Math.min(i[1], Math.max(i[0], e));
	return [o((a.x - r.x) / r.w * 100), o((a.y - r.y) / r.h * 100)];
}
//#endregion
//#region src/colour.ts
var gn = { paramBag: {} };
function _n(e) {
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
function vn(e) {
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
var yn = (e, t) => [
	0,
	1,
	2
].every((n) => e[n] === t[n]);
function bn(t) {
	let [n, r] = e.useState(() => _n(t)), i = yn(vn(n), t) ? n : _n(t);
	return [i, (e) => {
		let t = {
			hue: e.hue,
			saturation: e.saturation ?? i.saturation,
			lightness: e.lightness ?? i.lightness
		};
		return r(t), vn(t);
	}];
}
//#endregion
//#region src/interactive/PointsEditor.tsx
var xn = {
	warp: 4,
	colour: 5
}, Sn = [0, 100], Cn = (e) => `#${e.map((e) => Math.round(Math.min(255, Math.max(0, e))).toString(16).padStart(2, "0")).join("")}`;
function wn(t) {
	return [V((e) => e.placing === t), e.useCallback((e) => z().setState(e ? {
		placing: t,
		focus: t
	} : { placing: null }), [t])];
}
function Tn(n) {
	let [r, i] = bn(n.value);
	return /* @__PURE__ */ e.createElement(t.ui.ColourField, {
		label: n.label,
		...r,
		pick: gn,
		onChange: (e) => n.onChange(i(e)),
		onCommit: n.onCommit
	});
}
function En(n) {
	return function(r) {
		let i = t.ui, a = t.i18n.useT(), [o, s] = wn(r.id), c = V((e) => e.brush), l = R(r.data, xn[n]), u = (e) => r.setData({ points: e }), d = n === "warp" ? "keypoints" : "colours";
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
		}, a("Clear"))), n === "colour" && /* @__PURE__ */ e.createElement(Tn, {
			label: a("Colour to place"),
			value: c,
			onChange: (e) => z().setState({ brush: e })
		}), n === "colour" && l.map((t, n) => /* @__PURE__ */ e.createElement(i.Row, {
			key: n,
			gap: 6
		}, /* @__PURE__ */ e.createElement("div", { style: {
			flex: 1,
			minWidth: 0
		} }, /* @__PURE__ */ e.createElement(Tn, {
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
function Dn(n) {
	return function(r) {
		let i = t.i18n.useT(), a = e.useRef(null), o = V((e) => e.placing === r.id), s = V((e) => e.brush), [c, l] = e.useState(null), u = e.useRef(!1), d = R(r.data, xn[n]), { image: f } = r, p = (e) => r.setData({ points: e }), m = n === "warp" ? "keypoint" : "colour", h = (e) => hn(a.current, e, f, Sn), g = (e, t) => ({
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
			swatch: n === "colour" ? Cn(t.slice(2)) : void 0,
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
var On = [
	{
		command: "fx_curves_interactive",
		settings: [qt],
		job: (e, t, n) => Jt(t, n),
		Panel: an
	},
	{
		command: "fx_warp_interactive",
		settings: [],
		job: (e, t, n, r) => Zt(n, r),
		Panel: En("warp"),
		Canvas: Dn("warp")
	},
	{
		command: "fx_colorize_interactive",
		settings: [Qt],
		job: (e, t, n, r) => $t(t, n, r),
		previewScale: "whole",
		Panel: En("colour"),
		Canvas: Dn("colour")
	}
], kn = new Map(On.map((e) => [e.command, e]));
function W(e) {
	return kn.get(e);
}
function An(e) {
	return !e.interactive || kn.has(e.command);
}
//#endregion
//#region src/jobs.ts
function jn(e, t, n = e.command) {
	let r = Qe(e.params, t), i = r.length > 0 ? `${n} ${r.join(",")}` : n, a = e.settingsFile;
	return a ? {
		kind: "line",
		line: `${Mn(a, r.slice(0, -2))}\n${i}`
	} : {
		kind: "line",
		line: i
	};
}
function Mn(e, t) {
	return `m "${e.reader} : ${e.empty} sh. ${e.row},${e.row},0,0 f. ${t.join(",")} rm."`;
}
function Nn(e, t) {
	return {
		kind: "script",
		source: e,
		args: $e(E(e), t)
	};
}
function Pn(e, t, n) {
	let r = ie(e, t);
	if (!r) throw Error(`No filter "${t}". gmic filters <words> searches them.`);
	return jn(r, st(r.params, n));
}
function Fn(e, t, n, r) {
	let i = n;
	if (i === null) {
		let n = gt(e, t ?? "");
		if (!n) throw Error(`No script "${t}". gmic scripts lists them.`);
		i = n.source;
	}
	return Nn(i, st(E(i), r));
}
function In(e, t) {
	return e.kind === "script" ? E(e.source) : t && x(t, e)?.params || [];
}
var Ln = (e, t) => Array.isArray(e) && e.every((e) => typeof e == "number" && Number.isFinite(e)) && (t === void 0 || e.length === t);
function Rn(e, t) {
	switch (e.kind) {
		case "float":
		case "int":
		case "choice": return typeof t == "number" && Number.isFinite(t);
		case "bool": return typeof t == "boolean";
		case "text": return typeof t == "string";
		case "color": return Ln(t) && t.length >= 3;
		case "point": return Ln(t, 2);
	}
}
function G(e, t) {
	let n = Ke(e);
	for (let r of e) O(r) && Rn(r, t[k(r)]) && (n[k(r)] = t[k(r)]);
	return n;
}
function zn(e, t, n) {
	if (!n) return t;
	let r = { ...t };
	for (let t of e) t.kind === "point" && Ln(r[k(t)], 2) && (r[k(t)] = n(r[k(t)]));
	return r;
}
function Bn(e, t, n) {
	return L(e).map((e) => {
		if (e.kind === "script") {
			let t = E(e.source);
			return {
				kind: "script",
				source: e.source,
				args: $e(t, zn(t, G(t, e.values), n)),
				name: e.name,
				own: !0
			};
		}
		if (!t) throw Error("G'MIC's filter list isn't loaded.");
		let r = x(t, e);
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
			...jn(r, zn(r.params, i, n)),
			name: e.name
		};
	});
}
function Vn(e, t) {
	return t ? L(e).some((e) => {
		if (e.kind !== "filter") return !1;
		let n = x(t, e);
		return n?.interactive === !0 && W(n.command)?.previewScale === "whole";
	}) : !1;
}
//#endregion
//#region src/command.ts
var Hn = "gmic", Un = (e) => e instanceof Error ? e.message : String(e), Wn = (e) => e instanceof DOMException && e.name === "AbortError";
async function Gn(e, t, n) {
	let { photos: r } = t;
	if (r.length === 0) throw Error(t.caller === "cli" ? "No photo to run on: open one, or name photos after --." : "No photo to run on: open one in Develop, or select some in the Library.");
	for (let n of r) {
		let r = await t.canSaveBeside(n);
		if (r) throw Error(`${e.displayName(n)}: ${r}`);
	}
	if (!await e.engine.program()) throw new Pe();
	let i = [], a = [];
	for (let [o, s] of r.entries()) {
		t.signal.throwIfAborted();
		let c = e.displayName(s), l = r.length > 1 ? ` (${o + 1} of ${r.length})` : "", u = t.progress(`${c}${l}: rendering`);
		try {
			let r = await e.render(s, t.signal);
			u.update(`${c}${l}: running G'MIC`);
			let a = await e.engine.run(r, n, { signal: t.signal }), o = [];
			for (let e of a) o.push(await t.saveBeside(s, new Blob([new Uint8Array(e)], { type: "image/png" }), Hn, "png"));
			i.push(...o), u.done(`${c} → ${o.join(", ")}`);
		} catch (e) {
			if (u.done(), Wn(e) || t.signal.aborted) throw e;
			a.push({
				photo: c,
				error: Un(e)
			}), t.warn(`${c}: ${Un(e)}`);
		}
	}
	if (t.result({
		saved: i,
		failed: a
	}), a.length === r.length) throw Error(a.length === 1 ? a[0].error : `G'MIC failed on every photo. The first: ${a[0].error}`);
}
function Kn(e) {
	return {
		name: "gmic",
		summary: "Run G'MIC filters and scripts on photos, each result saved beside its photo",
		usage: [...lt],
		examples: [
			"gmic blur 3 sharpen 50",
			"gmic filters sharpen",
			"gmic filter \"Sharpen [Unsharp Mask]\" radius=2",
			"gmic script Soft Glow strength=0.4"
		],
		subcommands: ct.map((e) => ({ ...e })),
		async run(t) {
			let n = ft(t.words);
			switch (n.kind) {
				case "usage":
					for (let e of lt) t.print(e);
					return;
				case "status": {
					let n = await e.engine.program();
					if (!n) throw new Pe();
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
						for (let e of lt) t.print(e);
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
						let n = E(e.source).filter(O).map((e) => e.name);
						t.print(n.length > 0 ? `${e.name}   ${n.join(", ")}` : e.name);
					}
					t.result(n.map((e) => ({ name: e.name })));
					return;
				}
				case "pipeline": return Gn(e, t, {
					kind: "line",
					line: n.line
				});
				case "filter": return Gn(e, t, Pn(await e.engine.catalogue({ signal: t.signal }), n.name, n.assignments));
				case "script": return Gn(e, t, Fn(e.scripts(), n.name, n.source, n.assignments));
			}
		}
	};
}
//#endregion
//#region src/apply.ts
async function qn(e, t, n, r = {}) {
	let i = t.some((e) => e.kind === "filter") ? await e.catalogue() : null;
	r.signal?.throwIfAborted();
	let a = Bn(t, i);
	return e.runCodes(n, a, {
		vars: Ae(n.width, n.height, r.preview),
		signal: r.signal
	});
}
//#endregion
//#region src/export.ts
var Jn = 65535;
function Yn(e) {
	if (!e || e.stack.length === 0) return null;
	let t = typeof e.currentIndex == "number" ? Math.trunc(e.currentIndex) : NaN, n = Number.isNaN(t) ? e.stack.length - 1 : Math.min(Math.max(t, 0), e.stack.length - 1);
	return e.stack[n].paramBag ?? null;
}
function Xn(e, n) {
	return e instanceof Ie ? Error(t.i18n.t("{filters}: the photo comes out at {width} × {height} pixels, too large to bring back from G'MIC. Export it smaller.", {
		filters: n.map((e) => e.name).join(", "),
		width: e.width,
		height: e.height
	})) : (e instanceof Error && e.constructor === Error && (e.message = e.message.replace(/^G'MIC: /, "")), e);
}
function Zn(e) {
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
			let i = I(e.installed(), Yn(await e.editState(n.id)));
			if (i.length === 0) return;
			let { data: a, width: o, height: s } = t, c = await qn(e, i, {
				data: a,
				width: o,
				height: s,
				max: Jn
			}).catch((e) => {
				throw Xn(e, i);
			});
			return {
				...t,
				...c
			};
		}
	};
}
var K = (e) => `${M}.${e}`, Qn = "\nif (mode > 0) {\n  vec2 t = (viewUv - area.xy) / area.zw;\n  bool ready = texture(gmicOut, vec2(0.5)).a > 1.5 && (mode == 1 || texture(gmicIn, vec2(0.5)).a > 1.5);\n  if (ready && t.x >= 0.0 && t.y >= 0.0 && t.x <= 1.0 && t.y <= 1.0) {\n    vec2 r = (t - place.xy) / place.zw;\n    bool inside = r.x >= 0.0 && r.y >= 0.0 && r.x <= 1.0 && r.y <= 1.0;\n    vec3 shown = inside ? texture(gmicOut, r).rgb : vec3(0.0);\n    c = mode == 2 ? c + (shown - texture(gmicIn, t).rgb) : shown;\n  }\n}";
function $n() {
	return {
		id: M,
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
		glsl: Qn
	};
}
function er(e, t, n, r) {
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
], tr = 1048576, nr = {
	texture: 64 * tr,
	held: 256 * tr
}, rr = (e, t) => e * t * 16;
function ir(e, t = nr.texture) {
	let n = Math.max(e, 1 / e), r = Math.floor(Math.sqrt(t / 16 * n));
	for (; r > 1 && rr(r, Math.ceil(r / n)) > t;) r--;
	return r;
}
var ar = ([e, t, n, r]) => e <= .001 && t <= .001 && e + n >= .999 && t + r >= .999, or = (e) => e.whole === !0 && !ar(e.area);
function J(e) {
	let t = or(e) ? "whole" : e.area;
	return JSON.stringify([
		L(e.stack),
		e.frame,
		e.upstream,
		t,
		e.maxEdge
	]);
}
function sr(e) {
	let [t, n, r, i] = e;
	return ([e, a]) => [(e / 100 - t) / r * 100, (a / 100 - n) / i * 100];
}
function cr(e, t, n) {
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
function lr(e, t) {
	let n = he(e, 1 / 255), r = e.width === t.width && e.height === t.height;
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
var ur = (e) => e instanceof Error ? e.message : String(e), dr = 4, fr = class {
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
	constructor(e, t = nr) {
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
		for (this.kept.push(e); this.kept.length > dr;) this.io.forget(this.kept.shift().variant);
	}
	update(e) {
		if (this.stopped) return;
		if (!e || L(e.stack).length === 0) {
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
			let n = or(e), i = n ? await this.io.captureWhole() : await this.io.capture(e.maxEdge);
			if (r !== this.generation) return;
			if (!i) {
				this.status({
					busy: !1,
					error: null
				});
				return;
			}
			let a = await this.io.run(me(i.rgba, i.width, i.height, 255), e.stack, sr(i.area));
			if (r !== this.generation) return;
			let o = rr(a.width, a.height), s = rr(i.width, i.height), c = o + s;
			if (Math.max(o, s) > this.limits.texture || c > this.limits.held) throw Error(`G'MIC's result, ${a.width} × ${a.height}, is too big to preview. Choose a smaller Preview size in Preferences ▸ G'MIC.`);
			let l = a.width === i.width && a.height === i.height, u = l ? q : cr(i.width / i.height, a.width, a.height), d = `r${++this.made}`, f = lr(a, i);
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
			let m = this.request, h = m !== null && J(m) !== t && m.upstream !== e.upstream && l;
			m?.held ? this.viewHeld(p) : this.view(h || p.overlaid ? 2 : 1, p), this.status({
				busy: !1,
				error: null
			});
		} catch (e) {
			if (r !== this.generation) return;
			this.hide(), this.status({
				busy: !1,
				error: ur(e)
			});
		} finally {
			this.running = !1;
			let e = this.request;
			e && !e.held && r === this.generation && J(e) !== t ? this.schedule(0) : e && !e.held && r !== this.generation && this.schedule(this.io.delay);
		}
	}
}, pr = [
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
function mr(e) {
	let t = e.get("size", null);
	return typeof t == "number" && t > 0 ? t : null;
}
function hr(e, t) {
	e.set("size", t === "full" ? null : Number(t));
}
async function gr(e, t, n) {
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
var Y = "https://gmic.eu/download.html", _r = "brew install gmic";
function vr(e, t) {
	let n = e ?? "";
	return n === "win32" || !n && /Windows/i.test(t) ? "windows" : n === "darwin" || !n && /Mac OS X|Macintosh/i.test(t) ? "mac" : "linux";
}
function yr() {
	return vr(window.safelightNative?.platform, navigator.userAgent);
}
var br = (e) => e.split(".").map(Number);
function xr(e, t) {
	let [n, r] = [br(e), br(t)];
	for (let e = 0; e < Math.max(n.length, r.length); e++) if ((n[e] ?? 0) !== (r[e] ?? 0)) return (n[e] ?? 0) > (r[e] ?? 0);
	return !1;
}
function Sr(e) {
	let t = null;
	for (let n of e.matchAll(/windows\/gmic_(\d+(?:\.\d+)+)_cli_win64\.zip/g)) (!t || xr(n[1], t)) && (t = n[1]);
	return t ? `https://gmic.eu/get_file.php?file=windows/gmic_${t}_cli_win64.zip` : null;
}
async function Cr(e) {
	try {
		let t = await e(Y);
		return t.ok ? Sr(await t.text()) ?? "https://gmic.eu/download.html" : Y;
	} catch {
		return Y;
	}
}
//#endregion
//#region src/Setup.tsx
var wr = (e) => e instanceof Error ? e.message : String(e);
function Tr(t) {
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
function Er(n) {
	let r = t.ui, i = t.i18n.useT(), [a, o] = e.useState(null), s = (e) => async () => {
		o(null);
		try {
			await e(), n.deps.engine.reset(), n.onChange();
		} catch (e) {
			o(wr(e));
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
	}, i("Forget")))) : /* @__PURE__ */ e.createElement(kr, {
		find: c,
		choose: l
	}), a && /* @__PURE__ */ e.createElement(r.Text, {
		role: "alert",
		selectable: !0
	}, a)));
}
var Dr = {
	margin: 0,
	paddingLeft: 18,
	listStyleType: "decimal",
	display: "grid",
	gap: 6
}, Or = (e) => void window.open(e, "_blank", "noopener,noreferrer");
function kr(n) {
	let r = t.ui, i = t.i18n.useT(), a = e.useMemo(yr, []), [o, s] = e.useState(null), [c, l] = e.useState(!1), u = {
		...Dr,
		fontSize: r.tokens.textSm
	}, d = async () => {
		s(i("Looking up the newest G'MIC…"));
		let e = await Cr((e) => t.network.fetch(e));
		Or(e), s(i(e === "https://gmic.eu/download.html" ? "gmic.eu's download page is open in your browser: get the command-line (CLI) zip for Windows." : "Your browser is downloading the zip."));
	}, f = async () => {
		await navigator.clipboard.writeText(_r), l(!0);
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
		value: _r,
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
		onClick: () => Or(Y)
	}, i("Download page"))))));
}
//#endregion
//#region src/Prefs.tsx
var X = "previewSize", Ar = [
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
], jr = "thumbnails", Mr = (e) => e.get(jr, !0) !== !1;
function Nr(e, t) {
	let n = e.get(X, "screen"), r = typeof n == "string" && /^\d+$/.test(n) ? Number(n) : Infinity;
	return Math.max(64, Math.round(Math.min(t, r)));
}
function Pr(n) {
	let r = t.ui, i = t.i18n.useT(), a = V((e) => e.catalogue), o = V((e) => e.problem), s = V((e) => e.loading), c = a?.categories.reduce((e, t) => e + t.filters.length, 0) ?? 0, l = s ? void 0 : a ? a.version ? i("{count} filters, for G'MIC {version}.", {
		count: c,
		version: a.version
	}) : i("{count} filters.", { count: c }) : o ? o.needsUpdate ? i("G'MIC's filter list comes with its update, which hasn't been downloaded yet.") : o.text : void 0;
	return /* @__PURE__ */ e.createElement(r.Section, { title: i("Filters") }, /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, s && /* @__PURE__ */ e.createElement(r.ProgressBar, {
		indeterminate: !0,
		label: i("Reading G'MIC's filters…")
	}), /* @__PURE__ */ e.createElement(r.Field, { hint: l }, /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		disabled: s,
		onClick: () => void B(n.deps, !0)
	}, i(a ? "Update filters" : "Download filters"))))));
}
function Fr(n) {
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
function Ir() {
	let n = t.i18n.useT(), [r, i] = e.useState(() => Mr(t.settings));
	return /* @__PURE__ */ e.createElement(t.ui.Toggle, {
		label: n("Show filters on thumbnails"),
		title: n("Runs G'MIC on a photo's thumbnail once you stop editing it. A change here reaches a photo when you next edit it or open it in Develop."),
		checked: r,
		onChange: (e) => {
			i(e), t.settings.set(jr, e);
		}
	});
}
function Lr(n) {
	let r = t.ui, i = t.i18n.useT(), { program: a, version: o, refresh: s } = Tr(n.deps);
	return a === void 0 ? null : /* @__PURE__ */ e.createElement(r.Stack, { gap: 12 }, /* @__PURE__ */ e.createElement(Er, {
		deps: n.deps,
		program: a,
		version: o,
		onChange: () => {
			s(), B(n.deps);
		}
	}), a && /* @__PURE__ */ e.createElement(Pr, { deps: n.deps }), /* @__PURE__ */ e.createElement(r.Section, { title: i("Preview") }, /* @__PURE__ */ e.createElement(Fr, {
		label: "Preview size",
		hint: "How large a picture G'MIC previews in Develop. Smaller is faster; exports always run at full size.",
		value: String(t.settings.get(X, "screen")),
		options: Ar,
		onChange: (e) => t.settings.set(X, e)
	}), /* @__PURE__ */ e.createElement(Ir, null)), /* @__PURE__ */ e.createElement(r.Section, { title: i("gmic command") }, /* @__PURE__ */ e.createElement(Fr, {
		label: "Render at",
		hint: "The size the gmic command in the Terminal and at the command line runs at, each result saved beside its photo.",
		value: String(mr(t.settings) ?? "full"),
		options: pr,
		onChange: (e) => hr(t.settings, e)
	})));
}
//#endregion
//#region src/ParamControls.tsx
function Rr(n) {
	let r = t.ui, i = t.i18n.useT(), [a, o] = bn(n.value), s = n.value.length > 3 ? n.value[3] : null;
	return /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement("div", { style: {
		flex: 1,
		minWidth: 0
	} }, /* @__PURE__ */ e.createElement(r.ColourField, {
		label: n.name,
		hue: a.hue,
		saturation: a.saturation,
		lightness: a.lightness,
		pick: gn,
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
function zr(e) {
	if (e.kind === "int") return 1;
	let t = Math.max((e.max - e.min) / 200, 1e-4), n = 10 ** Math.floor(Math.log10(t)), r = Number(([
		1,
		2,
		5
	].map((e) => e * n).find((e) => e >= t) ?? 10 * n).toPrecision(1)), i = (e) => Math.abs(e - Math.round(e / r) * r) > r * 1e-6;
	for (; (i(e.min) || i(e.default)) && r > 1e-4;) r = Number((r / 10).toPrecision(1));
	return r;
}
function Br(e, t, n) {
	let r = (String(n).split(".")[1] ?? "").length;
	return Number((Math.round((e - t) / n) * n + t).toFixed(r));
}
var Vr = .01, Hr = (e) => Number(e.toFixed(2)), Ur = (e) => e.includes("%") ? e : `${e} (%)`, Wr = (e) => e.kind === "float" || e.kind === "int", Gr = (e) => e.kind === "note" || e.kind === "fixed" || e.kind === "link" || e.kind === "heading";
function Kr(e) {
	let t = [];
	for (let n of e) {
		if (Gr(n.p)) continue;
		let e = t.at(-1);
		e && Wr(n.p) && Wr(e[0].p) ? e.push(n) : t.push([n]);
	}
	return t;
}
function qr(e) {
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
function Jr(n) {
	let r = t.ui, { Slider: i } = t.components, a = (e, t) => {
		n.onChange(e, t), n.onCommit(e);
	}, o = ({ p: t, i: o }) => {
		if (Gr(t)) return null;
		if (t.kind === "separator") return /* @__PURE__ */ e.createElement("div", {
			key: o,
			style: { height: 4 }
		});
		let s = k(t);
		switch (t.kind) {
			case "float":
			case "int": {
				let r = zr(t);
				return /* @__PURE__ */ e.createElement(i, {
					key: o,
					label: t.name,
					value: Br(Number(n.values[s] ?? t.default), t.min, r),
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
				return /* @__PURE__ */ e.createElement(Rr, {
					key: o,
					name: t.name,
					value: Array.isArray(r) ? r : t.default,
					onChange: (e) => n.onChange(s, e),
					onCommit: () => n.onCommit(s)
				});
			}
			case "point": {
				let i = n.values[s], [a, c] = (Array.isArray(i) ? i : t.default).map(Hr);
				return /* @__PURE__ */ e.createElement(r.Field, {
					key: o,
					label: Ur(t.name)
				}, /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "X"), /* @__PURE__ */ e.createElement(r.NumberInput, {
					value: a,
					step: Vr,
					width: "5em",
					"aria-label": `${t.name} x`,
					onBlur: () => n.onCommit(s),
					onChange: (e) => n.onChange(s, [e, c])
				}), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, "Y"), /* @__PURE__ */ e.createElement(r.NumberInput, {
					value: c,
					step: Vr,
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
	}, s = (t) => Kr(t).map((t) => Wr(t[0].p) ? /* @__PURE__ */ e.createElement(r.Stack, {
		key: `s${t[0].i}`,
		gap: 2
	}, t.map(o)) : o(t[0]));
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, qr(n.params).map((t) => t.title === null ? /* @__PURE__ */ e.createElement(e.Fragment, { key: `g${t.at}` }, s(t.params)) : t.params.some(({ p: e }) => !Gr(e) && e.kind !== "separator") ? /* @__PURE__ */ e.createElement(r.Section, {
		key: `g${t.at}`,
		title: t.title
	}, /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, s(t.params))) : null));
}
//#endregion
//#region src/Overlay.tsx
var Yr = {
	encoding: "perceptual",
	primaries: "rec709"
};
function Xr(e, t) {
	return [
		(e.x - t.x) / t.w,
		(e.y - t.y) / t.h,
		e.w / t.w,
		e.h / t.h
	];
}
function Zr(e, t) {
	return JSON.stringify([
		e,
		t.crop,
		t.straighten,
		t.transform,
		t.uprightMode,
		t.guidedLines
	]);
}
var Qr = (e) => Object.entries(e).some(([e, t]) => t && !e.startsWith("gmic.f."));
function $r(e, t, n) {
	let r = Object.keys(n).filter((e) => !e.startsWith(`${M}.`)).sort().map((e) => [e, n[e]]);
	return JSON.stringify([
		e,
		t,
		r
	]);
}
function ei(n, r) {
	let i = e.useRef(r);
	i.current = r;
	let a = e.useRef(null);
	e.useEffect(() => {
		let e = 0, r = new fr({
			delay: 120,
			async capture(e) {
				let { rect: n, imageRect: r } = i.current;
				if (!n || !r) return null;
				let a = t.stores.useDevelopStore.getState().params, o = await t.develop.captureFloatFrame(a, {
					point: "pre-output",
					space: Yr,
					maxEdge: e
				});
				return o ? {
					rgba: o.data,
					width: o.width,
					height: o.height,
					area: Xr(n, r)
				} : null;
			},
			async captureWhole() {
				let { photoId: e, params: n, paramBag: r } = t.stores.useDevelopStore.getState();
				if (!e) return null;
				let i = await t.develop.renderPhotoFloatFrame(e, n, {
					point: "pre-output",
					space: Yr,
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
				let i = Bn(t, z().getState().catalogue, r);
				return n.engine.runStack(e, i, { vars: Ae(e.width, e.height, !0) });
			},
			upload(n, r, i) {
				e++, t.setStageTexture(M, "gmicOut", er(r.rgba, r.width, r.height, e), n), t.setStageTexture(M, "gmicIn", er(i.rgba, i.width, i.height, e), n);
			},
			forget(e) {
				t.setStageTexture(M, "gmicOut", null, e), t.setStageTexture(M, "gmicIn", null, e);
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
		let n = I(o, l, (e) => u[N(e)] === !0);
		if (!s || !m || !h || n.length === 0) return e.update(null);
		if (!d && n.some((e) => e.kind === "filter")) return un(), e.update(null);
		let r = Math.max(m.w, m.h) * (window.devicePixelRatio || 1);
		e.update({
			stack: n,
			frame: Zr(s, c),
			upstream: $r(s, c, l),
			held: Qr(u),
			area: Xr(m, h),
			maxEdge: Math.min(Nr(t.settings, r), ir(m.w / m.h)),
			whole: Vn(n, d)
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
var ti = [-200, 300];
function ni(n) {
	let r = e.useRef(null), [i, a] = e.useState(null), o = t.stores.useDevelopStore((e) => e.paramBag[N(n.item.id)]), s = V((e) => e.catalogue), c = F({ [N(n.item.id)]: o }, n.item.id), l = In(n.item, s), u = G(l, c?.values ?? {}), d = l.filter((e) => e.kind === "point");
	if (!c?.on || d.length === 0) return null;
	let f = (e) => {
		let t = r.current;
		return t ? hn(t, e, n.image, ti) : null;
	}, p = (e, r) => {
		let i = f(r);
		if (!i) return;
		let a = F(t.stores.useDevelopStore.getState().paramBag, n.item.id);
		t.stores.useDevelopStore.getState().setDynParams(Ot(n.item.id, kt(a, e, i.map(Hr))));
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
		let o = k(r), [s, c] = u[o];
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
function ri(n) {
	let r = t.develop.useDevelopOverlay();
	ei(n.deps, r);
	let i = V((e) => e.focus), a = H().find((e) => e.id === i), o = ai();
	return /* @__PURE__ */ e.createElement(e.Fragment, null, r.rect && /* @__PURE__ */ e.createElement(si, { shown: r.rect }), a && r.imageRect && !o && /* @__PURE__ */ e.createElement(ci, {
		item: a,
		image: r.imageRect
	}));
}
var ii = {
	overlay: oi,
	zoomable: !0,
	onEscape: () => z().setState({ placing: null })
};
function ai() {
	let n = V((e) => e.placing !== null), r = t.develop.useCanvasToolHeld(), i = e.useRef(!1);
	return e.useEffect(() => {
		!r && i.current && z().setState({ placing: null });
	}, [r]), e.useEffect(() => {
		if (n) return t.develop.setCanvasTool(ii), i.current = !0, () => {
			i.current = !1, t.develop.setCanvasTool(null);
		};
	}, [n]), n;
}
function oi() {
	let n = t.develop.useDevelopOverlay(), r = V((e) => e.placing), i = H().find((e) => e.id === r);
	return i && n.imageRect ? /* @__PURE__ */ e.createElement(ci, {
		item: i,
		image: n.imageRect
	}) : null;
}
function si(n) {
	let r = t.i18n.useT(), i = V((e) => e.status.busy);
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
function ci(n) {
	let { item: r, image: i } = n, a = t.stores.useDevelopStore((e) => e.paramBag[N(r.id)]), o = V((e) => e.catalogue), s = r.kind === "filter" && o ? x(o, r) ?? void 0 : void 0, c = s?.interactive ? W(s.command) : void 0, l = V((e) => e.placing === r.id);
	if (!c?.Canvas || !s) return /* @__PURE__ */ e.createElement(ni, {
		item: r,
		image: i
	});
	let u = F({ [N(r.id)]: a }, r.id);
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
			let n = F(t.stores.useDevelopStore.getState().paramBag, r.id);
			t.stores.useDevelopStore.getState().setDynParams(Ot(r.id, At(n, e)));
		},
		commit: (e) => void t.stores.useDevelopStore.getState().commitEdit(`G'MIC: ${e}`)
	});
}
//#endregion
//#region src/FilterPanel.tsx
function Z(e, n) {
	t.stores.useDevelopStore.getState().setDynParams(Ot(e, n));
}
function li(e, n) {
	t.stores.useDevelopStore.getState().commitEdit(`G'MIC: ${e}`, { detail: n });
}
function ui(e) {
	if (e !== void 0) return typeof e == "boolean" ? e ? "On" : "Off" : Array.isArray(e) ? e.map((e) => String(+e.toFixed(4))).join(", ") : typeof e == "number" ? String(+e.toFixed(4)) : e;
}
function di(e) {
	Z(e.id, {
		on: !1,
		values: {}
	}), li(`${e.name} reset`);
}
function fi(n) {
	let r = t.ui, i = t.i18n.useT(), { item: a } = n, o = t.stores.useDevelopStore((e) => e.paramBag[N(a.id)]), s = V((e) => e.catalogue), c = V((e) => e.problem), l = V((e) => e.status.error), u = F({ [N(a.id)]: o }, a.id), d = e.useMemo(() => In(a, s), [a, s]), f = e.useMemo(() => G(d, u?.values ?? {}), [d, u?.values]);
	e.useEffect(() => {
		a.kind === "filter" && un();
	}, [a.kind]);
	let p = a.kind === "filter" && s ? x(s, a) ?? void 0 : void 0;
	if (a.kind === "filter" && !s) return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, c ? c.text : i("Reading G'MIC's filters…")), c && /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		onClick: () => mn("filters")
	}, i("Open the G'MIC store")));
	if (a.kind === "filter" && !p) return /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("This G'MIC has no \"{name}\" filter. Update G'MIC's filters in Preferences, or remove it in the G'MIC store.", { name: a.name })));
	let m = p?.interactive ? W(p.command) : void 0, h = m ? d.filter((e) => "name" in e && m.settings.includes(e.name)) : d, g = (e, t) => Z(a.id, kt(Q(a.id), e, t)), _ = (e) => d.filter(O).find((t) => k(t) === e)?.name ?? e, v = h.flatMap((e) => e.kind === "note" && e.text ? [e.text] : []).join("\n\n"), y = m?.previewScale ?? p?.previewScale ?? "any", b = y === "any" ? null : y;
	return /* @__PURE__ */ e.createElement(r.Stack, { gap: 8 }, /* @__PURE__ */ e.createElement(r.Row, {
		gap: 6,
		justify: "space-between"
	}, /* @__PURE__ */ e.createElement(r.Toggle, {
		label: i("On"),
		checked: u?.on === !0,
		onChange: (e) => {
			let t = Q(a.id);
			Z(a.id, {
				...t,
				on: e,
				values: t?.values ?? f
			}), li(`${a.name} ${e ? "on" : "off"}`);
		}
	}), (b || v !== "") && /* @__PURE__ */ e.createElement(r.Row, { gap: 4 }, b && /* @__PURE__ */ e.createElement("span", { title: i(b === "actual" ? "Its settings are in pixels: judge it at 100 %." : "Judge it with the whole photo in view: zoomed in, its preview can differ from the export.") }, /* @__PURE__ */ e.createElement(r.Badge, null, b === "actual" ? "100 %" : i("Whole photo"))), v !== "" && /* @__PURE__ */ e.createElement("span", { title: v }, /* @__PURE__ */ e.createElement(r.Badge, null, i("Notes"))))), /* @__PURE__ */ e.createElement(Jr, {
		params: h,
		values: f,
		onChange: g,
		onCommit: (e) => li(`${a.name}: ${_(e).toLowerCase()}`, ui(G(d, Q(a.id)?.values ?? {})[e]))
	}), m?.Panel && p && /* @__PURE__ */ e.createElement(m.Panel, {
		id: a.id,
		name: a.name,
		filter: p,
		values: f,
		data: u?.data,
		setData: (e) => Z(a.id, At(Q(a.id), e)),
		commit: (e) => li(e.replace(/^G'MIC: /, ""))
	}), h.length === 0 && !m && /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("No settings.")), a.kind === "script" && /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		onClick: () => mn("scripts", a.id)
	}, i("Edit script…")), u?.on && l && /* @__PURE__ */ e.createElement("div", { style: {
		display: "grid",
		whiteSpace: "pre-wrap"
	} }, /* @__PURE__ */ e.createElement(r.Text, {
		role: "alert",
		selectable: !0
	}, l)));
}
function Q(e) {
	return F(t.stores.useDevelopStore.getState().paramBag, e);
}
function pi(t) {
	let n = H().find((e) => e.id === t.id);
	return n ? /* @__PURE__ */ e.createElement("div", {
		style: { padding: 12 },
		onPointerDownCapture: () => z().setState({ focus: t.id })
	}, /* @__PURE__ */ e.createElement(fi, { item: n })) : null;
}
//#endregion
//#region src/panels.ts
function mi(t) {
	let n = /* @__PURE__ */ new Map();
	return { sync(r, i) {
		let a = new Set(r.map((e) => e.id));
		for (let [e] of n) a.has(e) || (t.dock.isPanelOpen(N(e)) && t.dock.togglePanel(N(e)), t.unregisterPanel(N(e)), n.delete(e));
		r.forEach((r, a) => {
			let o = n.get(r.id);
			o !== r.name && (t.registerPanel({
				id: N(r.id),
				title: r.name,
				component: () => e.createElement(pi, { id: r.id }),
				order: 200 + a,
				defaultDock: {
					module: "develop",
					direction: "right"
				},
				modules: ["develop"],
				onReset: () => di(r),
				ownsBag: [N(r.id)]
			}), n.set(r.id, r.name), o === void 0 && i && !t.dock.isPanelOpen(N(r.id)) && t.dock.togglePanel(N(r.id)));
		});
	} };
}
//#endregion
//#region src/Store.tsx
var hi = 150, $ = "", gi = {
	flex: 1,
	minWidth: 0,
	display: "flex",
	flexWrap: "wrap",
	alignItems: "baseline",
	columnGap: 6
};
function _i(e, t, n) {
	let r = (t) => e.some((e) => e.id !== n && e.kind === "script" && e.name.trim().toLowerCase() === t.toLowerCase());
	if (!r(t)) return t;
	for (let e = 2;; e++) if (!r(`${t} ${e}`)) return `${t} ${e}`;
}
function vi(e) {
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
function yi(e) {
	return [...new Set(e.categories.map((e) => e.name.split(" › ")[0]))];
}
function bi(n) {
	let r = t.ui, i = t.i18n.useT(), a = V((e) => e.catalogue), [o, s] = e.useState(""), { category: c } = n, l = e.useMemo(() => a ? oe(a, o).filter((e) => c === $ || e.category === c || e.category.startsWith(`${c} › `)) : [], [
		a,
		o,
		c
	]);
	if (!a) return null;
	let u = (e) => n.items.find((t) => t.kind === "filter" && ae(t, e)), d = l.slice(0, hi), f = vi(d);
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
			style: gi,
			title: `${t.category} › ${t.name}`
		}, /* @__PURE__ */ e.createElement(r.Text, null, t.name), /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, t.category)), o ? /* @__PURE__ */ e.createElement(r.Button, {
			size: "sm",
			variant: "ghost",
			"aria-label": i("Remove {name}", { name: t.name }),
			onClick: () => U(Tt(n.items, o.id))
		}, i("Remove")) : An(t) ? /* @__PURE__ */ e.createElement(r.Button, {
			size: "sm",
			"aria-label": i("Install {name}", { name: t.name }),
			onClick: () => U(Ct(n.items, t))
		}, i("Install")) : /* @__PURE__ */ e.createElement(r.Text, {
			tone: "muted",
			title: i("It only works in G'MIC's own window, which Safelight doesn't open.")
		}, i("Not available")));
	})), l.length > hi && /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, i("{count} more: narrow the search.", { count: l.length - hi })));
}
function xi(n) {
	let r = t.ui, i = t.i18n.useT(), a = n.items.filter((e) => e.kind === "script"), o = V((e) => e.storeScript), [s, c] = e.useState(o ?? a[0]?.id ?? null);
	e.useEffect(() => {
		o && c(o);
	}, [o]);
	let l = a.find((e) => e.id === s) ?? null, u = l ? E(l.source).filter(O).map((e) => e.name) : [], d = () => {
		let e = wt(n.items, _i(n.items, i("New script")), _t);
		U(e), c(e[e.length - 1].id);
	}, f = (e) => l && U(Dt(n.items, l.id, e));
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
		onClick: () => U(Tt(n.items, l.id))
	}, i("Delete"))), l && /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement(r.Field, { label: i("Name") }, /* @__PURE__ */ e.createElement(r.TextInput, {
		"aria-label": i("Script name"),
		value: l.name,
		onChange: (e) => f({ name: e }),
		onBlur: () => f({ name: _i(n.items, l.name.trim() || i("Script"), l.id) })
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
var Si = {
	display: "flex",
	alignItems: "center",
	gap: 6,
	padding: "2px 0"
}, Ci = {
	cursor: "grab",
	touchAction: "none",
	padding: "0 4px",
	opacity: .6,
	userSelect: "none"
};
function wi(n) {
	let r = t.ui, i = t.i18n.useT(), a = e.useRef(null), [o, s] = e.useState(null), c = (e, t) => U(Et(n.items, e, t)), l = (e) => {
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
			...Si,
			opacity: o?.id === t.id ? .5 : 1
		}
	}, /* @__PURE__ */ e.createElement("span", {
		"aria-hidden": !0,
		title: i("Drag to reorder"),
		style: Ci,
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
	}, "⠿"), /* @__PURE__ */ e.createElement("div", { style: gi }, /* @__PURE__ */ e.createElement(r.Text, null, t.name), t.kind === "script" && /* @__PURE__ */ e.createElement(r.Badge, null, i("script"))), /* @__PURE__ */ e.createElement(r.Button, {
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
		onClick: () => U(Tt(n.items, t.id))
	}, i("Remove"))))));
}
function Ti(n) {
	let r = t.ui, i = t.i18n.useT(), a = V((e) => e.catalogue), o = V((e) => e.problem), s = V((e) => e.loading);
	return e.useEffect(un, []), s ? /* @__PURE__ */ e.createElement(r.ProgressBar, {
		indeterminate: !0,
		label: i("Reading G'MIC's filters…")
	}) : o || !a ? /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Text, { tone: "muted" }, o?.needsUpdate ? i("G'MIC's filter list comes with its update, which hasn't been downloaded yet.") : o?.text ?? ""), /* @__PURE__ */ e.createElement(r.Row, { gap: 6 }, /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: o?.needsUpdate ? "primary" : void 0,
		onClick: () => void B(n.deps, o?.needsUpdate === !0)
	}, o?.needsUpdate ? i("Download filters") : i("Try again")))) : null;
}
var Ei = {
	width: 190,
	flex: "none",
	display: "grid",
	alignContent: "start",
	gap: 2,
	paddingRight: 12,
	overflowY: "auto"
}, Di = {
	justifyContent: "flex-start",
	textAlign: "left"
}, Oi = {
	...Di,
	paddingLeft: 18
};
function ki(n) {
	let r = t.ui, i = t.i18n.useT(), a = V((e) => e.catalogue), o = (e) => z().setState({
		storeTab: e,
		storeScript: null
	}), s = (t, i) => /* @__PURE__ */ e.createElement(r.Button, {
		size: "sm",
		variant: "ghost",
		full: !0,
		style: Di,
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
		style: Ei
	}, s("filters", i("Filters")), n.tab === "filters" && a && yi(a).map((t) => /* @__PURE__ */ e.createElement(r.Button, {
		key: t,
		size: "sm",
		variant: "ghost",
		full: !0,
		active: n.category === t,
		style: Oi,
		onClick: () => n.onCategory(t)
	}, t)), s("scripts", i("Scripts")), s("installed", i("Installed ({count})", { count: n.installed })));
}
function Ai(n) {
	let r = t.ui, i = H(), a = V((e) => e.storeTab), [o, s] = e.useState($), { program: c, version: l, refresh: u } = Tr(n.deps);
	return c === void 0 ? null : c ? /* @__PURE__ */ e.createElement("div", { style: {
		display: "flex",
		flex: 1,
		minHeight: 0,
		padding: 16
	} }, /* @__PURE__ */ e.createElement(ki, {
		tab: a,
		category: o,
		installed: i.length,
		onCategory: s
	}), /* @__PURE__ */ e.createElement("div", { style: {
		flex: 1,
		minWidth: 0,
		overflowY: "auto",
		paddingRight: 4
	} }, a === "filters" && /* @__PURE__ */ e.createElement(r.Stack, { gap: 6 }, /* @__PURE__ */ e.createElement(Ti, { deps: n.deps }), /* @__PURE__ */ e.createElement(bi, {
		items: i,
		category: o
	})), a === "scripts" && /* @__PURE__ */ e.createElement(xi, { items: i }), a === "installed" && /* @__PURE__ */ e.createElement(wi, { items: i }))) : /* @__PURE__ */ e.createElement("div", { style: {
		maxWidth: 560,
		padding: 16
	} }, /* @__PURE__ */ e.createElement(Er, {
		deps: n.deps,
		program: null,
		version: l,
		onChange: () => {
			u(), B(n.deps);
		}
	}));
}
//#endregion
//#region src/thumbnail.ts
var ji = (e) => [
	e.kind === "filter" ? e.command : e.source,
	e.values,
	e.data ?? null
];
function Mi(e) {
	return {
		id: "gmic.thumbnail",
		describe({ paramBag: t }) {
			let n = e.enabled() ? I(e.installed(), t) : [];
			return n.length > 0 ? JSON.stringify(n.map(ji)) : null;
		},
		async finish({ data: t, width: n, height: r }, { edit: i, signal: a }) {
			let o = I(e.installed(), i.paramBag);
			if (o.length === 0) return;
			await e.previewIdle(a), a.throwIfAborted();
			let s = await qn(e, o, {
				data: t,
				width: n,
				height: r,
				max: 255
			}, {
				preview: !0,
				signal: a
			});
			return {
				data: Uint8ClampedArray.from(s.data, (e) => e / 257),
				width: s.width,
				height: s.height
			};
		}
	};
}
//#endregion
//#region src/index.tsx
var Ni = "gmic.store-button", Pi = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\"><path fill=\"black\" d=\"M3 2h10a1 1 0 0 1 1 1v3h-1.5V3.5h-9v9h9V10H8V8.5h6V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z\"/><circle cx=\"8\" cy=\"8\" r=\"1.6\" fill=\"black\"/></svg>";
function Fi(e, t) {
	return {
		engine: Ge(e.programs, t),
		scripts: () => P(e.settings).filter((e) => e.kind === "script"),
		render: (t, n) => gr(e, t, {
			longEdge: mr(e.settings),
			bits: 16,
			signal: n
		}),
		displayName: (t) => e.catalog.photoDisplayName(t)
	};
}
function Ii(e) {
	let t = ht(e.settings);
	if (t.length === 0) return;
	let n = P(e.settings);
	for (let e of t) n = wt(n, e.name, e.source);
	xt(e.settings, n), e.settings.set(pt, null);
}
function Li(t) {
	n(t), Ii(t);
	let r = Fi(t, () => o());
	ln(r);
	let i = {
		installed: () => P(t.settings),
		catalogue: () => r.engine.catalogue(),
		runCodes: r.engine.runCodes
	};
	t.registerProcessingStage($n()), t.registerExportProcessor(Zn({
		...i,
		editState: (e) => t.catalog.getEditState(e)
	}));
	let a = Mi({
		...i,
		enabled: () => Mr(t.settings),
		previewIdle: pn
	}), o = () => t.registerThumbnailFinisher(a);
	o(), t.commands.register(Kn(r)), t.registerSettings({
		title: "G'MIC",
		fields: [],
		component: () => /* @__PURE__ */ e.createElement(Lr, { deps: r }),
		keywords: [
			"gmic",
			"g'mic",
			"filters",
			"scripts"
		]
	}), t.registerWindow({
		id: on,
		title: "G'MIC store",
		component: () => /* @__PURE__ */ e.createElement(Ai, { deps: r }),
		maximizable: !0
	}), t.registerTopBarButton({
		id: Ni,
		label: "G'MIC store",
		svg: Pi,
		onClick: () => t.windows.toggle(on)
	}), t.registerSlot({
		id: "gmic.canvas",
		slot: "develop-canvas-overlay",
		component: () => /* @__PURE__ */ e.createElement(ri, { deps: r })
	});
	let s = mi(t);
	s.sync(P(t.settings), !1), t.settings.onChange((e) => {
		e === "installed" && s.sync(P(t.settings), !0);
	});
}
//#endregion
export { Pi as ICON, Ni as STORE_BUTTON, Li as activate, Fi as createDeps };

//# sourceMappingURL=index.js.map