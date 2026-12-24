// Something made of numbers, words, lists and long arrays, packed into one block of bytes so that it can be sent, and unpacked at the other end exactly as it was.
const KINDS = { Uint8Array, Uint8ClampedArray, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array };
const through = async (bytes, how) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(how)).arrayBuffer());
export async function pack(o) {
  const parts = [], known = new Map(); let n = 0;
  const walk = v => {
    // a long array is kept aside and named by where it lies. One that turns up twice is sent once
    if (ArrayBuffer.isView(v)) { let q = known.get(v); if (!q) { n = (n + 7) & ~7; known.set(v, q = { $a: [v.constructor.name, n, v.length] }); parts.push([n, v]); n += v.byteLength; } return q; }
    if (Array.isArray(v)) return Array.from(v, walk); if (v && typeof v === 'object') { const r = {}; for (const k in v) if (v[k] !== undefined && typeof v[k] !== 'function') r[k] = walk(v[k]); return r; }
    return typeof v === 'number' && !Number.isFinite(v) ? { $n: String(v) } : v ?? null;
  };
  const head = new TextEncoder().encode(JSON.stringify(walk(o))), at = (4 + head.length + 7) & ~7, out = new Uint8Array(at + n); new DataView(out.buffer).setUint32(0, head.length); out.set(head, 4); for (const [q, v] of parts) out.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), at + q);
  try { return await through(out, new CompressionStream('gzip')); } catch { return out; /* an older browser: it is only longer */ }
}
export async function unpack(bytes) {
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = await through(bytes, new DecompressionStream('gzip')); else if (bytes.byteOffset & 7) bytes = bytes.slice();
  const B = bytes.buffer, o = bytes.byteOffset, len = new DataView(B, o).getUint32(0), at = o + ((4 + len + 7) & ~7), known = new Map();
  return JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + len)), (_, v) => { if (v?.$a) { const [kind, q, n] = v.$a; if (!KINDS[kind]) return null; if (!known.has(q + kind)) known.set(q + kind, new KINDS[kind](B, at + q, n)); return known.get(q + kind); } return v?.$n ? Number(v.$n) : v; });
}
