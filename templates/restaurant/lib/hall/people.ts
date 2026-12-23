import * as THREE from 'three';
import type { LoadAsset } from './types';

/* Realistic people from Microsoft Rocketbox (MIT licence, see public/assets/PEOPLE-LICENCE.txt),
   already shrunk for the web. Everyone with the same body and movement shares one skeleton. */
interface Packed {
  at: [number, number];
  groups: [number, number][];
}
interface BoneData {
  n: string;
  p: number;
  t: number[];
  w?: number[];
}
interface PersonData {
  sex: 'f' | 'm';
  n: number;
  R: number;
  pos: [number, number];
  nor: [number, number];
  uv: [number, number];
  si: [number, number];
  sw: [number, number];
  hi: Packed;
  lo: Packed;
  bones: BoneData[];
  inv: [number, number];
}
interface ClipData {
  d: number;
  tr: [string, 'q' | 'p', number, [number, number]][];
}

export interface Body {
  name: string;
  sex: 'f' | 'm';
  near: THREE.BufferGeometry;
  far: THREE.BufferGeometry;
  materials: THREE.Material[];
  data: PersonData;
}
export interface Rig {
  body: Body;
  skeleton: THREE.Skeleton;
  tick(dt: number): void;
  mesh(): THREE.SkinnedMesh;
}

export async function loadPeople(load: LoadAsset) {
  const [meta, bin] = await Promise.all([
    load('people.json').then(
      (b) => JSON.parse(new TextDecoder().decode(b)) as { people: Record<string, PersonData>; clips: Record<string, ClipData> },
    ),
    load('people.bin'),
  ]);
  const image = async (name: string, isColor: boolean) => {
    const picture = await createImageBitmap(new Blob([await load(name)], { type: 'image/webp' }), {
      imageOrientation: 'flipY',
      premultiplyAlpha: 'none',
    });
    const t = new THREE.Texture(picture);
    t.flipY = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };

  const clips: Record<string, THREE.AnimationClip> = {};
  for (const [name, c] of Object.entries(meta.clips))
    clips[name] = new THREE.AnimationClip(
      name,
      c.d,
      c.tr.map(([bone, kind, frames, [at, n]]) => {
        const times = Float32Array.from({ length: frames }, (_, i) => i / 12);
        if (kind === 'p')
          return new THREE.VectorKeyframeTrack(
            `${bone}.position`,
            times as unknown as number[],
            new Float32Array(bin, at, n) as unknown as number[],
          );
        const values = Float32Array.from(new Int16Array(bin, at, n), (v) => v / 32767);
        for (let i = 0; i < n; i += 4) {
          const l = Math.hypot(values[i], values[i + 1], values[i + 2], values[i + 3]) || 1;
          for (let j = 0; j < 4; j++) values[i + j] /= l;
        }
        return new THREE.QuaternionKeyframeTrack(
          `${bone}.quaternion`,
          times as unknown as number[],
          values as unknown as number[],
        );
      }),
    );

  const bodies: Record<string, Body> = {};
  await Promise.all(
    Object.entries(meta.people).map(async ([name, p]) => {
      const packed = new Int16Array(bin, ...p.pos),
        normals = new Int8Array(bin, ...p.nor),
        position = new Float32Array(p.n * 3),
        normal = new Int8Array(p.n * 3);
      for (let i = 0; i < p.n; i++)
        for (let j = 0; j < 3; j++) {
          position[i * 3 + j] = (packed[i * 4 + j] / 32767) * p.R;
          normal[i * 3 + j] = normals[i * 4 + j];
        }
      const shared = {
        position: new THREE.BufferAttribute(position, 3),
        normal: new THREE.BufferAttribute(normal, 3, true),
        uv: new THREE.BufferAttribute(new Float32Array(bin, ...p.uv), 2),
        skinIndex: new THREE.BufferAttribute(new Uint8Array(bin, ...p.si), 4),
        skinWeight: new THREE.BufferAttribute(new Uint8Array(bin, ...p.sw), 4, true),
      };
      const geometry = (l: Packed) => {
        const g = new THREE.BufferGeometry();
        Object.entries(shared).forEach(([k, a]) => g.setAttribute(k, a));
        g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, ...l.at), 1));
        l.groups.forEach((r, i) => g.addGroup(r[0], r[1], i));
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.3);
        g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1));
        return g;
      };
      const hasHair = p.hi.groups[2][1] > 0;
      const [skin, face, relief, hair] = await Promise.all([
        image(`${name}.body.webp`, true),
        image(`${name}.head.webp`, true),
        image(`${name}.headN.webp`, false),
        hasHair ? image(`${name}.opacity.webp`, true) : null,
      ]);
      bodies[name] = {
        name,
        sex: p.sex,
        data: p,
        near: geometry(p.hi),
        far: geometry(p.lo),
        materials: [
          new THREE.MeshStandardMaterial({ map: skin, roughness: 0.88, envMapIntensity: 0.8 }),
          new THREE.MeshStandardMaterial({
            map: face,
            normalMap: relief,
            normalScale: new THREE.Vector2(0.7, 0.7),
            roughness: 0.62,
            envMapIntensity: 0.8,
          }),
          hair
            ? new THREE.MeshStandardMaterial({
                map: hair,
                alphaTest: 0.42,
                side: THREE.DoubleSide,
                roughness: 0.7,
                envMapIntensity: 0.8,
              })
            : new THREE.MeshBasicMaterial({ visible: false }),
        ],
      };
    }),
  );

  function rig(name: string, clip: string, start: number): Rig {
    const body = bodies[name],
      root = new THREE.Group();
    root.scale.setScalar(0.01);
    const bones = body.data.bones.map((b) => {
      const o = new THREE.Bone();
      o.name = b.n;
      o.position.fromArray(b.t, 0);
      o.quaternion.fromArray(b.t, 3);
      o.scale.fromArray(b.t, 7);
      return o;
    });
    body.data.bones.forEach((b, i) => {
      if (b.p >= 0) {
        bones[b.p].add(bones[i]);
        return;
      }
      const holder = new THREE.Group();
      holder.applyMatrix4(new THREE.Matrix4().fromArray(b.w!));
      holder.add(bones[i]);
      root.add(holder);
    });
    const skin = bones.slice(0, -1),
      inverse = new Float32Array(bin, ...body.data.inv);
    const skeleton = new THREE.Skeleton(
      skin,
      skin.map((_, i) => new THREE.Matrix4().fromArray(inverse, i * 16)),
    );
    const mixer = new THREE.AnimationMixer(root);
    mixer.clipAction(clips[clip]).setLoop(THREE.LoopPingPong, Infinity).play();
    mixer.setTime(start);
    root.updateMatrixWorld(true);
    return {
      body,
      skeleton,
      tick(dt) {
        mixer.update(dt);
        root.updateMatrixWorld(true);
      },
      mesh() {
        const m = new THREE.SkinnedMesh(body.far, body.materials);
        m.bindMode = THREE.DetachedBindMode;
        m.bind(skeleton, new THREE.Matrix4());
        m.boundingSphere = body.far.boundingSphere!;
        m.castShadow = m.receiveShadow = true;
        return m;
      },
    };
  }
  return { bodies, names: Object.keys(bodies).sort(), clips: Object.keys(clips), rig };
}
export type People = Awaited<ReturnType<typeof loadPeople>>;
