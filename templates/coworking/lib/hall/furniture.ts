import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { color, standard } from './materials';
import type { LoadAsset } from './types';

/* Every piece here was designed in Claude 3D Builds, then made web-ready by scripts/from-3d-builds.mjs:
   metres, standing on the floor at 0,0,0, facing +Z. */
export const PIECES = {
  chair: ['chair_frame', 'chair_pad'],
} as const;
export type Piece = keyof typeof PIECES;
export interface Part {
  near: THREE.BufferGeometry;
  far: THREE.BufferGeometry;
  material: THREE.Material;
  shadow: boolean;
}

export async function loadFurniture(load: LoadAsset): Promise<Record<string, Part>> {
  const materials: Record<string, THREE.Material> = {
    chair_frame: standard('#c9ab80', 0.5),
    chair_pad: standard('#3d68b0', 0.85),
  };
  const open = async (name: string) => {
    const gltf = await new GLTFLoader().parseAsync(await load(name), ''),
      out: Record<string, THREE.BufferGeometry> = {};
    gltf.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = (o.geometry as THREE.BufferGeometry).clone();
      g.deleteAttribute('normal');
      const smooth = toCreasedNormals(g, 0.62),
        p = smooth.getAttribute('position'),
        uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        uv[i * 2] = p.getX(i) * 1.4 + p.getZ(i);
        uv[i * 2 + 1] = p.getY(i);
      }
      smooth.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out[o.name] = smooth;
    });
    return out;
  };
  const [near, far] = await Promise.all([open('furniture.glb'), open('furniture-far.glb')]);
  // the file also holds a few pieces this room does not use
  return Object.fromEntries(
    Object.values(PIECES)
      .flat()
      .map((id) => [
        id,
        {
          near: near[id],
          far: far[id],
          material: materials[id] ?? standard(color('#888'), 0.7),
          shadow: true,
        },
      ]),
  );
}
