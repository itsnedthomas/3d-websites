import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { color, planks, standard } from './materials';
import type { LoadAsset } from './types';

/* Every piece here was designed in Claude 3D Builds, then made web-ready by scripts/from-3d-builds.mjs:
   metres, standing on the floor at 0,0,0, facing +Z. */
export const PIECES = {
  chair: ['chair_frame', 'chair_pad'],
  cinemaSeat: ['cinema_velvet', 'cinema_cups', 'cinema_plinth'],
  placeSetting: [
    'dinner_plate',
    'starter_plate',
    'napkin',
    'outer_fork',
    'inner_fork',
    'knife',
    'spoon',
    'wine_glass',
    'water_glass',
  ],
  candles: ['candelabra', 'candles'],
  lectern: ['lectern', 'microphone'],
} as const;
export type Piece = keyof typeof PIECES;
export interface Part {
  near: THREE.BufferGeometry;
  far: THREE.BufferGeometry;
  material: THREE.Material;
  shadow: boolean;
  glass: boolean;
}

export async function loadFurniture(load: LoadAsset, brass: THREE.Material, dark: THREE.Material): Promise<Record<string, Part>> {
  const glass = standard('#f3f8f8', 0.04, { transparent: true, opacity: 0.17, envMapIntensity: 2.6, depthWrite: false }),
    steel = standard('#d9d6cf', 0.2, { metalness: 1, envMapIntensity: 1.3 });
  const materials: Record<string, THREE.Material> = {
    chair_frame: standard('#c19a57', 0.36, { metalness: 0.35, envMapIntensity: 1 }),
    chair_pad: standard('#f3ead8', 0.95),
    cinema_velvet: standard('#8a1a29', 0.88, { envMapIntensity: 0.5 }),
    cinema_cups: standard('#6a645f', 0.5),
    cinema_plinth: standard('#4a4542', 0.8),
    dinner_plate: standard('#fbf9f4', 0.18),
    starter_plate: standard('#ffffff', 0.18),
    napkin: standard('#93a083', 0.95),
    outer_fork: steel,
    inner_fork: steel,
    knife: steel,
    spoon: steel,
    wine_glass: glass,
    water_glass: glass,
    candelabra: brass,
    candles: standard('#fbf3e2', 0.6, { emissive: '#ffb45e', emissiveIntensity: 0.07 }),
    lectern: standard('#ffffff', 0.55, { map: planks('#c8a171', 5, [1, 1], true) }),
    microphone: dark,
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
