import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { color, standard } from './materials';
import type { LoadAsset } from './types';

/* Every piece here was designed in Claude 3D Builds, then made web-ready by scripts/from-3d-builds.mjs:
   metres, standing on the floor at 0,0,0, facing +Z. */
export const PIECES = {
  chair: ['chair_frame', 'chair_pad'],
  placeSetting: ['dinner_plate', 'napkin', 'inner_fork', 'knife', 'wine_glass', 'water_glass'],
} as const;
export type Piece = keyof typeof PIECES;
export interface Part {
  near: THREE.BufferGeometry;
  far: THREE.BufferGeometry;
  material: THREE.Material;
  shadow: boolean;
  glass: boolean;
}

export async function loadFurniture(load: LoadAsset): Promise<Record<string, Part>> {
  const glass = standard('#f3f8f8', 0.04, { transparent: true, opacity: 0.17, envMapIntensity: 2.6, depthWrite: false }),
    steel = standard('#d9d6cf', 0.2, { metalness: 1, envMapIntensity: 1.3 });
  const materials: Record<string, THREE.Material> = {
    chair_frame: standard('#6e4c30', 0.5),
    chair_pad: standard('#a87a4c', 0.7),
    dinner_plate: standard('#fbf9f4', 0.18),
    napkin: standard('#7f9070', 0.95),
    inner_fork: steel,
    knife: steel,
    wine_glass: glass,
    water_glass: glass,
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
  return Object.fromEntries(
    Object.keys(near).map((id) => [
      id,
      {
        near: near[id],
        far: far[id],
        material: materials[id] ?? standard(color('#888'), 0.7),
        shadow: !/fork|knife|spoon|glass|plate|cups/.test(id),
        glass: /glass/.test(id),
      },
    ]),
  );
}
