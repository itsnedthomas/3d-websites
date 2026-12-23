import * as THREE from 'three';
import { sprig } from './flowers';
import { PIECES, type Part, type Piece } from './furniture';
import { BACK, BAR, DESKS, HALL, MEETING, MEETING_SEATS, SEATS, STREET, TOP } from './layouts';
import { color, drawTexture, planks, random, reseed, standard } from './materials';
import type { People, Rig } from './people';
import type { Seat } from './types';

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
}

/** Everything that stands in the room. Desks never move: only the person at your desk makes way for you. */
export class Workspace {
  readonly group = new THREE.Group();
  readonly targets: THREE.InstancedMesh;
  readonly tops: THREE.InstancedMesh;
  private figures: { mesh: THREE.SkinnedMesh; seat: Seat; desk: number }[] = [];
  private swaps: { far: THREE.InstancedMesh; near: THREE.InstancedMesh; bases: THREE.Matrix4[] }[] = [];

  constructor(private kit: Kit) {
    reseed(191);
    this.furniture(
      'chair',
      [...SEATS, ...MEETING_SEATS].map((s) => ({ x: s.x, y: 0, z: s.z, angle: s.angle })),
    );
    this.desks();
    this.meetingTable();
    this.stools();
    this.seatPeople();
    this.barista();
    this.plants();

    const unseen = new THREE.MeshBasicMaterial({ visible: false });
    this.targets = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.27, 0.85, 3, 8), unseen, SEATS.length);
    SEATS.forEach((s, i) => this.targets.setMatrixAt(i, at.makeTranslation(s.x, 0.72, s.z)));
    this.tops = new THREE.InstancedMesh(new THREE.BoxGeometry(TOP.width, 0.95, TOP.depth), unseen, DESKS.length);
    DESKS.forEach((d, i) => this.tops.setMatrixAt(i, at.makeTranslation(d.x, 0.475, d.z)));
    this.targets.computeBoundingSphere();
    this.tops.computeBoundingSphere();
    this.group.add(this.targets, this.tops);
  }

  private instanced(geometry: THREE.BufferGeometry, material: THREE.Material, count: number, shadow = true) {
    const m = new THREE.InstancedMesh(geometry, material, count);
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.frustumCulled = false;
    this.group.add(m);
    return m;
  }
  /** The same thing in many places, drawn in one go. */
  private many(geometry: THREE.BufferGeometry, material: THREE.Material, places: Placed[], shadow = true) {
    const m = this.instanced(geometry, material, places.length, shadow);
    places.forEach((p, i) => m.setMatrixAt(i, matrix(p)));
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

  /** Light wood tops on white legs, a blue felt screen between facing pairs, and what people leave on a desk. */
  private desks() {
    const wood = standard('#ffffff', 0.5, { map: planks('#d9c3a0', 3, [1, 1]) }),
      metal = standard('#eceae5', 0.45, { metalness: 0.1 }),
      felt = standard('#5f80b5', 0.95),
      silver = standard('#c9ccd0', 0.35, { metalness: 0.6 }),
      black = standard('#1d2126', 0.4),
      white = standard('#f7f6f2', 0.35),
      blue = standard('#2f5cb8', 0.6);
    const on = (d: (typeof DESKS)[number], x: number, y: number, towardsYou: number, turn = 0): Placed => {
      const s = d.facesWindow ? -1 : 1;
      return { x: d.x + s * x, y: TOP.height + y, z: d.z + s * towardsYou, angle: (d.facesWindow ? 0 : Math.PI) + turn };
    };
    const all = DESKS;
    this.many(
      new THREE.BoxGeometry(TOP.width, 0.03, TOP.depth),
      wood,
      all.map((d) => ({ x: d.x, y: TOP.height - 0.015, z: d.z })),
    );
    this.many(
      new THREE.BoxGeometry(0.045, TOP.height - 0.03, 0.045),
      metal,
      all.flatMap((d) =>
        [-1, 1].flatMap((a) => [-1, 1].map((b) => ({ x: d.x + a * 0.64, y: (TOP.height - 0.03) / 2, z: d.z + b * 0.29 }))),
      ),
    );
    this.many(
      new THREE.BoxGeometry(0.03, 0.045, 0.53),
      metal,
      all.flatMap((d) => [-1, 1].map((a) => ({ x: d.x + a * 0.64, y: 0.66, z: d.z }))),
    );
    this.many(
      new THREE.BoxGeometry(TOP.width - 0.04, 0.27, 0.022),
      felt,
      all.filter((d) => d.facesWindow).map((d) => ({ x: d.x, y: TOP.height + 0.145, z: d.z + 0.35 })),
    );
    // laptops: one on every desk, so your own is there when you sit down
    const lid = new THREE.BoxGeometry(0.32, 0.215, 0.008).translate(0, 0.1075, 0).rotateX(0.3).translate(0, 0.016, 0),
      face = new THREE.PlaneGeometry(0.3, 0.19).rotateY(Math.PI).translate(0, 0.108, -0.0055).rotateX(0.3).translate(0, 0.016, 0),
      screen = new THREE.MeshBasicMaterial({ map: laptopScreen(), color: '#dfe3e8' });
    this.many(
      new THREE.BoxGeometry(0.32, 0.016, 0.22),
      silver,
      all.map((d) => on(d, 0, 0.008, 0.08)),
    );
    this.many(
      new THREE.BoxGeometry(0.27, 0.002, 0.1),
      black,
      all.map((d) => on(d, 0, 0.0175, 0.05)),
      false,
    );
    this.many(
      lid,
      silver,
      all.map((d) => on(d, 0, 0, -0.03)),
    );
    this.many(
      face,
      screen,
      all.map((d) => on(d, 0, 0, -0.03)),
      false,
    );
    // a second screen on some, a mug, a notebook and a small plant on others
    const big = all.filter((d) => d.number % 5 === 2);
    this.many(
      new THREE.BoxGeometry(0.55, 0.33, 0.02),
      silver,
      big.map((d) => on(d, 0.38, 0.27, -0.2, -0.25)),
    );
    this.many(
      new THREE.PlaneGeometry(0.52, 0.3).rotateY(Math.PI).translate(0, 0, -0.012),
      screen,
      big.map((d) => on(d, 0.38, 0.27, -0.2, -0.25)),
      false,
    );
    this.many(
      new THREE.CylinderGeometry(0.015, 0.09, 0.13, 20),
      silver,
      big.map((d) => on(d, 0.38, 0.065, -0.22)),
    );
    const mugs = all.filter((d) => d.number % 4 !== 0);
    [white, blue].forEach((m, k) =>
      this.many(
        new THREE.CylinderGeometry(0.04, 0.036, 0.09, 24),
        m,
        mugs.filter((d) => d.number % 2 === k).map((d) => on(d, -0.3, 0.045, 0.02)),
      ),
    );
    this.many(
      new THREE.BoxGeometry(0.15, 0.014, 0.21),
      blue,
      all.filter((d) => d.number % 3 === 0).map((d) => on(d, -0.42, 0.007, 0.16, 0.2)),
    );
    const potted = all.filter((d) => d.number % 6 === 1);
    this.many(
      new THREE.CylinderGeometry(0.05, 0.04, 0.09, 24),
      white,
      potted.map((d) => on(d, 0.52, 0.045, -0.2)),
    );
    const leaves = this.instanced(sprig(), standard('#ffffff', 0.85, { side: THREE.DoubleSide }), potted.length * 12);
    potted.forEach((d, i) => {
      const p = on(d, 0.52, 0.12, -0.2);
      for (let k = 0; k < 12; k++) this.leaf(leaves, i * 12 + k, p.x, p.y, p.z, 0.06, 0.08);
    });
  }
  private leaf(leaves: THREE.InstancedMesh, n: number, x: number, y: number, z: number, spread: number, size: number) {
    const a = random() * 6.283,
      b = Math.acos(random() * 2 - 1),
      r = spread * Math.cbrt(random());
    leaves.setColorAt(n, color(['#5f8a5c', '#7ba06f', '#4c7550', '#93b184'][n % 4]));
    leaves.setMatrixAt(
      n,
      new THREE.Matrix4().compose(
        new THREE.Vector3(x + Math.sin(b) * Math.cos(a) * r, y + Math.cos(b) * r * 1.3, z + Math.sin(b) * Math.sin(a) * r),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 6, random() * 6, random() * 6)),
        new THREE.Vector3().setScalar(size * (0.7 + random() * 0.6)),
      ),
    );
  }
  private meetingTable() {
    const { middle: m, table: t } = MEETING,
      wood = standard('#ffffff', 0.45, { map: planks('#d9c3a0', 5, [1, 1]) }),
      white = standard('#eceae5', 0.45);
    this.solid(new THREE.BoxGeometry(t.width, 0.04, t.depth), wood, m.x, TOP.height - 0.02, m.z);
    for (const s of [-1, 1]) {
      this.solid(new THREE.BoxGeometry(0.07, 0.68, 0.5), white, m.x + s * 0.85, 0.36, m.z);
      this.solid(new THREE.BoxGeometry(0.1, 0.025, 0.8), white, m.x + s * 0.85, 0.0125, m.z);
    }
    const paper = standard('#fdfcf8', 0.9),
      blue = standard('#2f5cb8', 0.6);
    this.many(
      new THREE.BoxGeometry(0.21, 0.008, 0.29),
      paper,
      MEETING_SEATS.slice(0, 4).map((s, i) => ({
        x: s.x,
        y: TOP.height + 0.004,
        z: s.z - Math.sign(s.z - m.z) * 0.46,
        angle: i * 0.2 - 0.3,
      })),
    );
    this.many(
      new THREE.CylinderGeometry(0.04, 0.036, 0.09, 24),
      blue,
      MEETING_SEATS.slice(0, 4).map((s) => ({ x: s.x + 0.22, y: TOP.height + 0.045, z: s.z - Math.sign(s.z - m.z) * 0.45 })),
    );
  }
  private stools() {
    const wood = standard('#d8b88c', 0.55),
      blue = standard('#2f5cb8', 0.5),
      places = [1.95, 2.8, 3.65].map((x) => ({ x, z: BAR.z + 0.62 }));
    this.many(
      new THREE.CylinderGeometry(0.17, 0.16, 0.045, 32),
      wood,
      places.map((p) => ({ ...p, y: 0.74 })),
    );
    this.many(
      new THREE.CylinderGeometry(0.013, 0.013, 0.72, 10),
      blue,
      places.flatMap((p) => [-1, 1].flatMap((a) => [-1, 1].map((b) => ({ x: p.x + a * 0.115, y: 0.36, z: p.z + b * 0.115 })))),
    );
    this.many(
      new THREE.TorusGeometry(0.16, 0.009, 8, 32).rotateX(Math.PI / 2),
      blue,
      places.map((p) => ({ ...p, y: 0.24 })),
    );
  }
  private seatPeople() {
    const { people, rigs } = this.kit,
      sitting = { f: people.clips.filter((c) => c.startsWith('f_sit')), m: people.clips.filter((c) => c.startsWith('m_sit')) },
      recent: number[] = [];
    const everyone = [
      ...SEATS.map((seat, desk) => ({ seat, desk })).filter((p) => DESKS[p.desk].shown),
      ...MEETING_SEATS.slice(0, 4).map((seat) => ({ seat, desk: -1 })),
    ];
    for (const { seat: s, desk } of everyone) {
      let k = 0;
      // dressed for work, and not the barista's twin
      do k = Math.floor(random() * people.names.length);
      while (recent.includes(k) || /Party|Business_Male_0[13]|Male_Adult_08/.test(people.names[k]));
      recent.push(k);
      if (recent.length > 4) recent.shift();
      const name = people.names[k],
        version = Math.floor(random() * 2),
        key = name + version,
        moves = sitting[people.bodies[name].sex];
      if (!rigs.has(key)) rigs.set(key, people.rig(name, moves[(k + version * 2) % moves.length], version * 2.7 + k * 0.6));
      const mesh = rigs.get(key)!.mesh();
      mesh.userData.body = name;
      mesh.rotation.y = s.angle;
      mesh.scale.setScalar(0.96 + random() * 0.06);
      mesh.position.set(s.x, 0, s.z - Math.cos(s.angle) * 0.02);
      this.group.add(mesh);
      this.figures.push({ mesh, seat: s, desk });
    }
  }
  private barista() {
    const rig = this.kit.people.rig('Male_Adult_08', 'm_idle_neutral_01', 0);
    this.kit.rigs.set('barista', rig);
    const mesh = rig.mesh();
    mesh.userData.body = 'Male_Adult_08';
    mesh.position.set(3.1, 0, BAR.z - 0.75);
    this.group.add(mesh);
    this.figures.push({ mesh, seat: { x: 3.1, z: BAR.z - 0.75, angle: 0 }, desk: -1 });
  }
  /** Tall plants in the window corners, beside the glass room and by the wall. */
  private plants() {
    const pot = standard('#2f5cb8', 0.55),
      pale = standard('#f2f0ea', 0.6),
      stem = standard('#6c5a45', 0.95),
      spots = [
        [-HALL.width / 2 + 0.42, STREET - 0.55, 1],
        [HALL.width / 2 - 0.42, STREET - 0.55, 1],
        [-HALL.width / 2 + 0.36, MEETING.z + 0.4, 0.75],
        [MEETING.x + 0.42, BACK + 0.5, 1.1],
      ],
      leaves = this.instanced(sprig(), standard('#ffffff', 0.85, { side: THREE.DoubleSide }), spots.length * 200);
    spots.forEach(([x, z, size], i) => {
      this.solid(new THREE.CylinderGeometry(0.21, 0.17, 0.42, 36), i % 2 ? pale : pot, x, 0.21, z);
      this.solid(new THREE.CylinderGeometry(0.016, 0.024, size, 10), stem, x, 0.4 + size / 2, z);
      for (let k = 0; k < 200; k++) this.leaf(leaves, i * 200 + k, x, 0.75 + size * 0.7, z, 0.33 * size, 0.13);
    });
  }

  /** The person at your desk makes way for you. Everyone else carries on. */
  company(seated: number) {
    this.figures.forEach((f) => {
      f.mesh.visible = f.desk < 0 || f.desk !== seated;
    });
  }
  /** Full detail close to where you are, light copies everywhere else. */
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
    this.figures.forEach(({ mesh, seat }) => {
      const body = this.kit.people.bodies[mesh.userData.body as string];
      mesh.geometry = eye && Math.hypot(seat.x - eye.x, seat.z - eye.z) < 6.5 ? body.near : body.far;
    });
  }
}

/** A page of writing beside a picture, so a screen looks like work and not like an advert. */
const laptopScreen = () =>
  drawTexture(512, 324, (g, w, h) => {
    g.fillStyle = '#f7f8fa';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e4e8ee';
    g.fillRect(0, 0, w, 26);
    g.fillStyle = '#2f5cb8';
    g.fillRect(34, 56, 190, 20);
    g.fillStyle = '#b9c0ca';
    for (let i = 0; i < 8; i++) g.fillRect(34, 98 + i * 24, [230, 214, 236, 180, 226, 238, 200, 120][i], 9);
    g.fillStyle = '#c9d8f0';
    g.fillRect(300, 56, 178, 120);
    g.fillStyle = '#d9c3a0';
    g.fillRect(300, 190, 84, 84);
    g.fillStyle = '#8fb0e0';
    g.fillRect(394, 190, 84, 84);
  });
