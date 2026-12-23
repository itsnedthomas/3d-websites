// Turns parts exported from Claude 3D Builds into one web model, in metres, standing on the floor and facing the viewer.
// In 3D Builds: Share > Export > Just the shape (STL), one file per part. STL has no colours, so give each part its colour here.
//   node scripts/from-3d-builds.mjs public/assets/stool.glb stool_frame=frame.stl:#c19a57 stool_pad=pad.stl:#f3ead8
// Add --triangles 9000 to change the most any one part may have.
import fs from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { weld, writeGlb } from './glb.mjs';

await MeshoptSimplifier.ready;
const args = process.argv.slice(2),
  at = args.indexOf('--triangles'),
  most = at < 0 ? 9000 : Number(args.splice(at, 2)[1]),
  [output, ...inputs] = args;
if (!output || !inputs.length) {
  console.error('Usage: node scripts/from-3d-builds.mjs out.glb name=part.stl:#colour ...');
  process.exit(1);
}
const linear = (h) => {
  const c = parseInt(h, 16) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const parts = inputs.map((input) => {
  const found = /^([\w-]+)=(.+):#([0-9a-f]{6})$/i.exec(input);
  if (!found) {
    console.error(`Could not read "${input}". It should look like name=part.stl:#c19a57`);
    process.exit(1);
  }
  const [, name, file, hex] = found,
    stl = fs.readFileSync(file),
    count = stl.length > 84 ? stl.readUInt32LE(80) : -1;
  if (stl.length !== 84 + count * 50) {
    console.error(`${file} is not a binary STL file.`);
    process.exit(1);
  }
  const position = new Float32Array(count * 9); // STL is in mm with Z up: turn it upright and into metres
  for (let t = 0; t < count; t++)
    for (let v = 0; v < 3; v++) {
      const o = 84 + t * 50 + 12 + v * 12,
        x = stl.readFloatLE(o),
        y = stl.readFloatLE(o + 4),
        z = stl.readFloatLE(o + 8);
      position.set([x / 1000, z / 1000, -y / 1000], (t * 3 + v) * 3);
    }
  let part = weld({
    name,
    color: [linear(hex.slice(0, 2)), linear(hex.slice(2, 4)), linear(hex.slice(4, 6)), 1],
    position,
    index: Uint32Array.from({ length: count * 3 }, (_, i) => i),
  });
  if (part.index.length / 3 > most) {
    const [index] = MeshoptSimplifier.simplify(part.index, part.position, 3, most * 3, 0.02);
    part = weld({ ...part, index });
  }
  console.log(name.padEnd(18), count, '->', part.index.length / 3, 'triangles');
  return part;
});
// centre the whole piece and stand it on the floor
const low = [Infinity, Infinity, Infinity],
  high = [-Infinity, -Infinity, -Infinity];
for (const p of parts)
  p.position.forEach((v, i) => {
    low[i % 3] = Math.min(low[i % 3], v);
    high[i % 3] = Math.max(high[i % 3], v);
  });
for (const p of parts)
  for (let i = 0; i < p.position.length; i += 3) {
    p.position[i] -= (low[0] + high[0]) / 2;
    p.position[i + 1] -= low[1];
    p.position[i + 2] -= (low[2] + high[2]) / 2;
  }
console.log(
  output,
  (writeGlb(output, parts) / 1000) | 0,
  'KB. Size in metres:',
  high.map((h, i) => (h - low[i]).toFixed(2)).join(' x '),
  '(wide x tall x deep)',
);
