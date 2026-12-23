// Small helpers for reading and writing .glb model files.
import fs from 'node:fs';

export function readGlb(file) {
  const data = fs.readFileSync(file),
    jsonLength = data.readUInt32LE(12),
    gltf = JSON.parse(data.subarray(20, 20 + jsonLength)),
    bin = data.subarray(28 + jsonLength);
  const read = (i) => {
    const a = gltf.accessors[i],
      v = gltf.bufferViews[a.bufferView],
      at = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0),
      T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType],
      n = a.count * (a.type === 'VEC3' ? 3 : 1);
    return new T(bin.buffer.slice(at, at + n * T.BYTES_PER_ELEMENT));
  };
  return gltf.nodes
    .filter((n) => n.mesh !== undefined)
    .map((node) => {
      const p = gltf.meshes[node.mesh].primitives[0],
        position = read(p.attributes.POSITION),
        color = gltf.materials?.[p.material]?.pbrMetallicRoughness?.baseColorFactor ?? [0.6, 0.6, 0.6, 1];
      return {
        name: node.name,
        color,
        position,
        index:
          p.indices === undefined
            ? Uint32Array.from({ length: position.length / 3 }, (_, i) => i)
            : Uint32Array.from(read(p.indices)),
      };
    });
}
/** Joins points that sit in the same place, so nothing cracks open when it is thinned. */
export function weld({ position, index, ...rest }, decimals = 5) {
  const seen = new Map(),
    out = [],
    next = Uint32Array.from(index, (i) => {
      const key = [0, 1, 2].map((k) => position[i * 3 + k].toFixed(decimals)).join();
      if (!seen.has(key)) {
        seen.set(key, out.length / 3);
        out.push(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]);
      }
      return seen.get(key);
    });
  return { ...rest, position: new Float32Array(out), index: next };
}
export function writeGlb(file, parts) {
  const chunks = [],
    bufferViews = [],
    accessors = [];
  let offset = 0;
  const add = (array, componentType, type, extra) => {
    const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength),
      pad = (4 - (bytes.length % 4)) % 4;
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length });
    chunks.push(bytes, Buffer.alloc(pad));
    offset += bytes.length + pad;
    return (
      accessors.push({
        bufferView: bufferViews.length - 1,
        componentType,
        count: array.length / (type === 'VEC3' ? 3 : 1),
        type,
        ...extra,
      }) - 1
    );
  };
  const meshes = parts.map((p, i) => {
    const min = [Infinity, Infinity, Infinity],
      max = [-Infinity, -Infinity, -Infinity];
    p.position.forEach((v, k) => {
      min[k % 3] = Math.min(min[k % 3], v);
      max[k % 3] = Math.max(max[k % 3], v);
    });
    return {
      name: p.name,
      primitives: [
        {
          attributes: { POSITION: add(p.position, 5126, 'VEC3', { min, max }) },
          indices: add(p.index, 5125, 'SCALAR'),
          material: i,
        },
      ],
    };
  });
  const bin = Buffer.concat(chunks);
  let json = Buffer.from(
    JSON.stringify({
      asset: { version: '2.0' },
      scene: 0,
      scenes: [{ nodes: parts.map((_, i) => i) }],
      nodes: parts.map((p, i) => ({ name: p.name, mesh: i })),
      meshes,
      materials: parts.map((p) => ({
        name: p.name,
        pbrMetallicRoughness: { baseColorFactor: p.color, metallicFactor: 0, roughnessFactor: 0.7 },
      })),
      accessors,
      bufferViews,
      buffers: [{ byteLength: bin.length }],
    }),
  );
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
  const head = Buffer.alloc(20),
    mid = Buffer.alloc(8);
  head.write('glTF');
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(28 + json.length + bin.length, 8);
  head.writeUInt32LE(json.length, 12);
  head.writeUInt32LE(0x4e4f534a, 16);
  mid.writeUInt32LE(bin.length, 0);
  mid.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(file, Buffer.concat([head, json, mid, bin]));
  return fs.statSync(file).size;
}
