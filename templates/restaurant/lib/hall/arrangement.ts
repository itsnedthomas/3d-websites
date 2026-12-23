import * as THREE from 'three';
import { sprig } from './flowers';
import { PIECES, type Part, type Piece } from './furniture';
import { companions, HALL, PASS, SEATS, STREET, TABLES, TOP } from './layouts';
import { color, planks, random, reseed, standard } from './materials';
import type { People, Rig } from './people';

interface Placed {
  x: number;
  y: number;
  z: number;
  angle?: number;
}
const CLOSE = 16,
  NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0),
  UP = new THREE.Vector3(0, 1, 0),
  at = new THREE.Matrix4();
const matrix = (p: Placed) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(p.x, p.y, p.z),
    new THREE.Quaternion().setFromAxisAngle(UP, p.angle ?? 0),
    new THREE.Vector3(1, 1, 1),
  );
export interface Kit {
  parts: Record<string, Part>;
  people: People;
  rigs: Map<string, Rig>;
  brass: THREE.Material;
}

/** Everything that stands in the room. Tables never move: only people come and go. */
export class Dining {
  readonly group = new THREE.Group();
  readonly targets: THREE.InstancedMesh;
  readonly tops: THREE.InstancedMesh;
  readonly flame: THREE.MeshBasicMaterial;
  private figures: THREE.SkinnedMesh[] = [];
  private swaps: { far: THREE.InstancedMesh; near: THREE.InstancedMesh; bases: THREE.Matrix4[] }[] = [];

  constructor(private kit: Kit) {
    reseed(191);
    this.furniture(
      'chair',
      SEATS.map((s) => ({ x: s.x, y: 0, z: s.z, angle: s.angle })),
    );
    this.furniture(
      'placeSetting',
      SEATS.map((s) => ({ x: s.x, y: TOP.height, z: s.z + Math.cos(s.angle) * 0.47, angle: s.angle + Math.PI })),
    );
    this.tables();
    this.seatPeople();
    this.cooks();
    this.olives();

    const unseen = new THREE.MeshBasicMaterial({ visible: false });
    this.targets = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.27, 0.85, 3, 8), unseen, SEATS.length);
    SEATS.forEach((s, i) => this.targets.setMatrixAt(i, at.makeTranslation(s.x, 0.72, s.z)));
    this.tops = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.85, TOP.depth), unseen, TABLES.length);
    TABLES.forEach((t, i) => this.tops.setMatrixAt(i, at.makeScale(t.width, 1, 1).setPosition(t.x, 0.43, t.z)));
    this.targets.computeBoundingSphere();
    this.tops.computeBoundingSphere();
    this.group.add(this.targets, this.tops);
    this.flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, 0.7), toneMapped: false });
    const flames = this.instanced(new THREE.SphereGeometry(0.008, 8, 8), this.flame, TABLES.length, false);
    TABLES.forEach((t, i) => flames.setMatrixAt(i, at.makeScale(1, 2.2, 1).setPosition(t.x, TOP.height + 0.069, t.z)));
  }

  private instanced(geometry: THREE.BufferGeometry, material: THREE.Material, count: number, shadow = true) {
    const m = new THREE.InstancedMesh(geometry, material, count);
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.frustumCulled = false;
    this.group.add(m);
    return m;
  }
  private furniture(piece: Piece, places: Placed[]) {
    const bases = places.map(matrix);
    for (const id of PIECES[piece]) {
      const part = this.kit.parts[id],
        far = this.instanced(part.far, part.material, places.length, part.shadow),
        near = this.instanced(part.near, part.material, Math.min(CLOSE, places.length), part.shadow);
      bases.forEach((b, i) => far.setMatrixAt(i, b));
      near.count = 0;
      if (part.glass) far.renderOrder = near.renderOrder = 3;
      this.swaps.push({ far, near, bases });
    }
  }
  private solid(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    this.group.add(m);
    return m;
  }

  private tables() {
    const oak = standard('#ffffff', 0.5, { map: planks('#a87b4f', 5, [1, 1]) }),
      iron = standard('#23231f', 0.55, { metalness: 0.4 });
    const cup = standard('#e8b06a', 0.25, { transparent: true, opacity: 0.5, depthWrite: false }),
      wax = standard('#fbf3e2', 0.6, { emissive: '#ffb45e', emissiveIntensity: 0.35 });
    for (const t of TABLES) {
      this.solid(new THREE.BoxGeometry(t.width, 0.04, TOP.depth), oak, t.x, TOP.height - 0.021, t.z);
      for (const d of t.seats === 4 ? [-0.42, 0.42] : [0]) {
        this.solid(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 16), iron, t.x + d, 0.365, t.z);
        this.solid(new THREE.BoxGeometry(t.seats === 4 ? 0.08 : 0.44, 0.025, 0.5), iron, t.x + d, 0.0125, t.z);
      }
      const glass = this.solid(new THREE.CylinderGeometry(0.034, 0.03, 0.075, 24, 1, true), cup, t.x, TOP.height + 0.0385, t.z);
      glass.castShadow = false;
      glass.renderOrder = 3;
      this.solid(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 20), wax, t.x, TOP.height + 0.026, t.z);
    }
  }
  private seatPeople() {
    const { people, rigs } = this.kit,
      sitting = { f: people.clips.filter((c) => c.startsWith('f_sit')), m: people.clips.filter((c) => c.startsWith('m_sit')) },
      recent: number[] = [];
    for (const s of SEATS) {
      let k = 0;
      do k = Math.floor(random() * people.names.length);
      while (recent.includes(k));
      recent.push(k);
      if (recent.length > 7) recent.shift();
      const name = people.names[k],
        version = Math.floor(random() * 2),
        key = name + version,
        moves = sitting[people.bodies[name].sex];
      if (!rigs.has(key)) rigs.set(key, people.rig(name, moves[(k + version * 2) % moves.length], version * 2.7 + k * 0.6));
      const figure = rigs.get(key)!.mesh();
      figure.userData.body = name;
      figure.rotation.y = s.angle;
      figure.scale.setScalar(0.96 + random() * 0.06);
      figure.position.set(s.x, 0, s.z - Math.cos(s.angle) * 0.02);
      this.group.add(figure);
      this.figures.push(figure);
    }
  }
  private cooks() {
    [
      ['Male_Adult_08', 'm_idle_neutral_01', -2.1, 0.25],
      ['Male_Adult_02', 'm_idle_neutral_01', 0.4, -0.35],
    ].forEach(([name, clip, x, angle], i) => {
      const rig = this.kit.people.rig(name as string, clip as string, i * 2);
      this.kit.rigs.set(`cook${i}`, rig);
      const figure = rig.mesh();
      figure.position.set(x as number, 0.03, PASS.z - 0.85);
      figure.rotation.y = angle as number;
      this.group.add(figure);
    });
  }
  /** Two small olive trees in the window. */
  private olives() {
    const clay = standard('#a4694a', 0.85),
      bark = standard('#6c5a45', 0.95),
      leaves = this.instanced(sprig(), standard('#ffffff', 0.85, { side: THREE.DoubleSide }), 520);
    let n = 0;
    for (const side of [-1, 1]) {
      const x = side * (HALL.width / 2 - 0.36),
        z = STREET - 0.42;
      this.solid(new THREE.CylinderGeometry(0.21, 0.16, 0.4, 32), clay, x, 0.2, z);
      this.solid(new THREE.CylinderGeometry(0.018, 0.028, 0.95, 10), bark, x, 0.85, z);
      for (let i = 0; i < 260; i++, n++) {
        const a = random() * 6.283,
          b = Math.acos(random() * 2 - 1),
          r = 0.3 * Math.cbrt(random());
        leaves.setColorAt(n, color(['#6f8560', '#8b9c7c', '#5b7050', '#a3b08d'][i % 4]));
        leaves.setMatrixAt(
          n,
          new THREE.Matrix4().compose(
            new THREE.Vector3(
              x + Math.sin(b) * Math.cos(a) * r * 0.9,
              1.5 + Math.cos(b) * r * 1.35,
              z + Math.sin(b) * Math.sin(a) * r * 0.9,
            ),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 6, random() * 6, random() * 6)),
            new THREE.Vector3().setScalar(0.06 + random() * 0.05),
          ),
        );
      }
    }
  }

  /** At your own table you see only your party. Everywhere else, the usual crowd. */
  company(seated: number, party: number) {
    const mine = seated < 0 ? -1 : SEATS[seated].table,
      withYou = new Set(seated < 0 ? [] : companions(seated).slice(0, party - 1));
    this.figures.forEach((f, i) => {
      f.visible = SEATS[i].table === mine ? withYou.has(i) : SEATS[i].shown;
    });
  }
  /** Full detail close to where you sit, light copies everywhere else. */
  detail(eye: THREE.Vector3 | null) {
    for (const { far, near, bases } of this.swaps) {
      const close = eye
          ? bases
              .map((m, i) => ({ i, d: Math.hypot(m.elements[12] - eye.x, m.elements[14] - eye.z) }))
              .filter((b) => b.d < 4)
              .sort((a, b) => a.d - b.d)
              .slice(0, near.instanceMatrix.count)
          : [],
        picked = new Set(close.map((c) => c.i));
      bases.forEach((b, i) => far.setMatrixAt(i, picked.has(i) ? NOWHERE : b));
      close.forEach((c, n) => near.setMatrixAt(n, bases[c.i]));
      near.count = close.length;
      far.instanceMatrix.needsUpdate = near.instanceMatrix.needsUpdate = true;
    }
    this.figures.forEach((f, i) => {
      const body = this.kit.people.bodies[f.userData.body as string],
        s = SEATS[i];
      f.geometry = eye && Math.hypot(s.x - eye.x, s.z - eye.z) < 6.5 ? body.near : body.far;
    });
  }
}
