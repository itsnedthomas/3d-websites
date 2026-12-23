// Makes a light copy of a model for the wide view of the room.
//   node scripts/shrink-models.mjs public/assets/furniture.glb public/assets/furniture-far.glb
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { readGlb, weld, writeGlb } from './glb.mjs';

await MeshoptSimplifier.ready;
const [, , input, output] = process.argv;
const parts = readGlb(input).map((raw) => {
  const part = weld(raw),
    before = part.index.length / 3,
    target = Math.max(300, Math.round(before * 0.2));
  if (before <= 1000) return part;
  const [index] = MeshoptSimplifier.simplify(part.index, part.position, 3, target * 3, 0.05);
  console.log(part.name.padEnd(18), before, '->', index.length / 3);
  return weld({ ...part, index });
});
console.log(output, (writeGlb(output, parts) / 1000) | 0, 'KB');
