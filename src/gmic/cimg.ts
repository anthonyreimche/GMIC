// CImg files, G'MIC's own image format: a line naming the image count, value
// type and byte order, then each image's `width height depth channels` line
// and its values, channel by channel (all of red, then all of green …). Pixels
// cross to and from gmic this way, as floats for the preview and as 16-bit codes
// for an export or a thumbnail, and no image codec runs in the window.

/** One planar image: `channels` planes of `width × height` values (depth 1). */
export interface Planar {
  width: number;
  height: number;
  channels: number;
  data: Float32Array;
}

/** RGBA rows of codes, 0 to `max`. */
export interface Codes {
  data: ArrayLike<number>;
  width: number;
  height: number;
  max: number;
}

/** Opaque RGBA rows of 16-bit codes. */
export interface Codes16 {
  data: Uint16Array;
  width: number;
  height: number;
}

interface ValueType {
  bytes: number;
  read(view: DataView, at: number, little: boolean): number;
}

const TYPES: Record<string, ValueType> = {
  bool: { bytes: 1, read: (v, at) => v.getUint8(at) },
  uchar: { bytes: 1, read: (v, at) => v.getUint8(at) },
  "unsigned char": { bytes: 1, read: (v, at) => v.getUint8(at) },
  char: { bytes: 1, read: (v, at) => v.getInt8(at) },
  ushort: { bytes: 2, read: (v, at, le) => v.getUint16(at, le) },
  short: { bytes: 2, read: (v, at, le) => v.getInt16(at, le) },
  uint: { bytes: 4, read: (v, at, le) => v.getUint32(at, le) },
  int: { bytes: 4, read: (v, at, le) => v.getInt32(at, le) },
  uint64: { bytes: 8, read: (v, at, le) => Number(v.getBigUint64(at, le)) },
  ulong: { bytes: 8, read: (v, at, le) => Number(v.getBigUint64(at, le)) },
  int64: { bytes: 8, read: (v, at, le) => Number(v.getBigInt64(at, le)) },
  long: { bytes: 8, read: (v, at, le) => Number(v.getBigInt64(at, le)) },
  float: { bytes: 4, read: (v, at, le) => v.getFloat32(at, le) },
  double: { bytes: 8, read: (v, at, le) => v.getFloat64(at, le) },
};
// The names G'MIC 4 writes.
TYPES.uint8 = TYPES.uchar;
TYPES.int8 = TYPES.char;
TYPES.uint16 = TYPES.ushort;
TYPES.int16 = TYPES.short;
TYPES.uint32 = TYPES.uint;
TYPES.int32 = TYPES.int;
TYPES.float32 = TYPES.float;
TYPES.float64 = TYPES.double;

const NEWLINE = 10;

function line(bytes: Uint8Array, from: number): { text: string; next: number } {
  const end = bytes.indexOf(NEWLINE, from);
  if (end < 0) throw new Error("G'MIC's image file ends early.");
  return { text: new TextDecoder().decode(bytes.subarray(from, end)).trim(), next: end + 1 };
}

export function encodeCimg(image: Planar): Uint8Array {
  const head = new TextEncoder().encode(`1 float little_endian\n${image.width} ${image.height} 1 ${image.channels}\n`);
  const out = new Uint8Array(head.length + image.data.length * 4);
  out.set(head, 0);
  const view = new DataView(out.buffer, head.length);
  for (let i = 0; i < image.data.length; i++) view.setFloat32(i * 4, image.data[i], true);
  return out;
}

/** Where an image's values are in the file, `plane` of them a channel. */
interface StoredImage {
  width: number;
  height: number;
  channels: number;
  /** Values a channel takes, every depth slice of it. */
  stride: number;
  at: number;
}

function readLayout(bytes: Uint8Array): { type: ValueType; little: boolean; view: DataView; images: StoredImage[] } {
  const first = line(bytes, 0);
  const head = /^(\d+)\s+(unsigned char|[a-z0-9_]+)\s+(little_endian|big_endian)/.exec(first.text);
  if (!head) throw new Error("G'MIC's result isn't an image file Safelight can read.");
  const count = Number(head[1]);
  const type = TYPES[head[2]];
  if (!type) throw new Error(`G'MIC's result holds ${head[2]} values, which Safelight can't read.`);
  const little = head[3] === "little_endian";
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const images: StoredImage[] = [];
  let at = first.next;
  for (let n = 0; n < count; n++) {
    const sizes = line(bytes, at);
    if (sizes.text.includes("#")) throw new Error("G'MIC's result is compressed, which Safelight can't read.");
    const [width, height, depth, channels] = sizes.text.split(/\s+/).map(Number);
    at = sizes.next;
    const values = width * height * depth * channels;
    if (!(values >= 0) || at + values * type.bytes > bytes.length) throw new Error("G'MIC's image file ends early.");
    images.push({ width, height, channels, stride: width * height * depth, at });
    at += values * type.bytes;
  }
  return { type, little, view, images };
}

export function decodeCimg(bytes: Uint8Array): Planar[] {
  const { type, little, view, images } = readLayout(bytes);
  return images.map(({ width, height, channels, stride, at }) => {
    const plane = width * height;
    const data = new Float32Array(plane * channels);
    for (let c = 0; c < channels; c++) {
      for (let i = 0; i < plane; i++) data[c * plane + i] = type.read(view, at + (c * stride + i) * type.bytes, little);
    }
    return { width, height, channels, data };
  });
}

const CODE_MAX = 65535;

/** The red, green and blue of `image` as 16-bit planes. */
export function encodeCodes({ data, width, height, max }: Codes): Uint8Array {
  const plane = width * height;
  const head = new TextEncoder().encode(`1 uint16 little_endian\n${width} ${height} 1 3\n`);
  const out = new Uint8Array(head.length + plane * 6);
  out.set(head, 0);
  const view = new DataView(out.buffer, head.length);
  const scale = CODE_MAX / max;
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < plane; i++) view.setUint16((c * plane + i) * 2, Math.round(data[i * 4 + c] * scale), true);
  }
  return out;
}

/** The first image of a file of 16-bit codes, straight from its bytes: a large
 *  result is never in memory as floats too. Grey spreads to red, green and blue,
 *  and a see-through result of `under`'s size is laid over it (of another size,
 *  over black). Null when the file holds no image. */
export function decodeCodes(bytes: Uint8Array, under: Codes): Codes16 | null {
  const { little, type, view, images } = readLayout(bytes);
  const [image] = images;
  if (!image || image.channels === 0) return null;
  if (type !== TYPES.uint16) throw new Error("G'MIC's result isn't in 16-bit codes.");
  const { width, height, channels, stride, at } = image;
  const plane = width * height;
  const data = new Uint16Array(plane * 4);
  const planeAt = (channel: number) => at + channel * stride * 2;
  for (let c = 0; c < 3; c++) {
    const from = planeAt(channels >= 3 ? c : 0);
    for (let i = 0; i < plane; i++) data[i * 4 + c] = view.getUint16(from + i * 2, little);
  }
  const alpha = channels === 2 ? 1 : channels >= 4 ? 3 : null;
  const same = width === under.width && height === under.height;
  const scale = CODE_MAX / under.max;
  for (let i = 0; i < plane; i++) {
    const a = alpha === null ? 1 : view.getUint16(planeAt(alpha) + i * 2, little) / CODE_MAX;
    if (a < 1) {
      for (let c = i * 4; c < i * 4 + 3; c++) data[c] = Math.round(data[c] * a + (same ? under.data[c] * scale * (1 - a) : 0));
    }
    data[i * 4 + 3] = CODE_MAX;
  }
  return { data, width, height };
}

/** RGBA rows (alpha ignored) as planar RGB, each value times `scale`. */
export function fromRgba(rgba: ArrayLike<number>, width: number, height: number, scale: number): Planar {
  const plane = width * height;
  const data = new Float32Array(plane * 3);
  for (let i = 0; i < plane; i++) {
    data[i] = rgba[i * 4] * scale;
    data[plane + i] = rgba[i * 4 + 1] * scale;
    data[2 * plane + i] = rgba[i * 4 + 2] * scale;
  }
  return { width, height, channels: 3, data };
}

/** A planar image as RGBA rows, each value times `scale`: grey spreads to
 *  red, green and blue; an image without alpha is opaque. */
export function toRgba(image: Planar, scale: number): Float32Array {
  const plane = image.width * image.height;
  const out = new Float32Array(plane * 4);
  const ch = image.channels;
  const colour = ch >= 3 ? [0, 1, 2] : [0, 0, 0];
  const alpha = ch === 2 ? 1 : ch >= 4 ? 3 : -1;
  for (let i = 0; i < plane; i++) {
    out[i * 4] = image.data[colour[0] * plane + i] * scale;
    out[i * 4 + 1] = image.data[colour[1] * plane + i] * scale;
    out[i * 4 + 2] = image.data[colour[2] * plane + i] * scale;
    out[i * 4 + 3] = alpha < 0 ? 1 : image.data[alpha * plane + i] * scale;
  }
  return out;
}
