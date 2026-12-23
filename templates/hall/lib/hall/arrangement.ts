import * as THREE from 'three';
import { DANCE, FRONT, measureViews, plan } from './layouts';
import { color, random, reseed, standard } from './materials';
import { longCloth, rose, roundCloth, sprig } from './flowers';
import { PIECES, type Part, type Piece } from './furniture';
import type { People, Rig } from './people';
import type { EventKind, Seat } from './types';
import { GUESTS } from './types';

interface Placed {
  x: number;
  y: number;
  z: number;
  angle?: number;
}
type Handle = { mesh: THREE.InstancedMesh; index: number; base: THREE.Matrix4 } | { node: THREE.Object3D; base: THREE.Vector3 };

/** One thing that rises out of the floor and sinks back: a chair, a guest, a table with its flowers. */
class Item {
  progress = 0;
  target = 0;
  wait = 0;
  speed = 1.3;
  glide = 0;
  hidden = false;
  private shown = -1;
  constructor(
    readonly z: number,
    readonly when: (guests: number) => boolean,
    readonly order: number,
    readonly handles: Handle[],
    readonly depth = 2.1,
  ) {}
  aim(target: number, wait: number, seconds: number, glide: number) {
    if (target === this.target) return;
    this.target = target;
    this.wait = wait;
    this.speed = 1 / seconds;
    if (this.progress === 0 || this.progress === 1) this.glide = glide;
  }
  /** Returns true while it is still moving. */
  step(dt: number) {
    if (this.progress !== this.target) {
      if (this.wait > 0) this.wait -= dt;
      else
        this.progress = this.target ? Math.min(1, this.progress + dt * this.speed) : Math.max(0, this.progress - dt * this.speed);
    }
    this.draw();
    return this.progress !== this.target;
  }
  draw() {
    const p = this.progress;
    if (p === this.shown) return;
    this.shown = p;
    // starts and stops gently in both directions, so it can change its mind half way without a jump
    const e = p * p * p * (p * (p * 6 - 15) + 10),
      y = (e - 1) * this.depth,
      z = (1 - e) * this.glide;
    for (const h of this.handles) {
      if ('node' in h) {
        h.node.position.set(h.base.x, h.base.y + y, h.base.z + z);
        h.node.visible = p > 0 && !this.hidden;
        continue;
      }
      moved.copy(h.base);
      moved.elements[13] += y;
      moved.elements[14] += z;
      h.mesh.setMatrixAt(h.index, moved);
      h.mesh.instanceMatrix.needsUpdate = true;
    }
  }
  hide(hidden: boolean) {
    this.hidden = hidden;
    for (const h of this.handles) if ('node' in h) h.node.visible = this.progress > 0 && !hidden;
  }
}
const CLOSE = 28,
  NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);
const moved = new THREE.Matrix4(),
  turn = new THREE.Quaternion(),
  UP = new THREE.Vector3(0, 1, 0);
const always = () => true,
  matrix = (p: Placed) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(p.x, p.y, p.z),
      turn.setFromAxisAngle(UP, p.angle ?? 0),
      new THREE.Vector3(1, 1, 1),
    );

const PETALS = ['#fbf3ea', '#f4ddd2', '#eac0b3', '#fffaf3', '#dba293'],
  LEAVES = ['#6f8560', '#879b74', '#5b7050', '#a3b08d'];
export interface Kit {
  parts: Record<string, Part>;
  people: People;
  rigs: Map<string, Rig>;
  brass: THREE.Material;
  danceFloor: THREE.Mesh;
  stage: THREE.Mesh;
}

/** Builds one setup once, for the most guests it can hold. After that, guests only come and go. */
export class Arrangement {
  readonly group = new THREE.Group();
  readonly seats: Seat[];
  readonly rings: THREE.InstancedMesh;
  readonly targets: THREE.InstancedMesh;
  private items: Item[] = [];
  private guestsOf: Item[] = [];
  private figures: THREE.SkinnedMesh[] = [];
  private swaps: { far: THREE.InstancedMesh; near: THREE.InstancedMesh; bases: THREE.Matrix4[] }[] = [];
  private eye: THREE.Vector3 | null = null;
  private trims: { mesh: THREE.InstancedMesh; from: number[] }[] = [];
  moving = false;
  guests = 0;

  constructor(
    readonly event: EventKind,
    private kit: Kit,
  ) {
    reseed(event.length * 31 + 5);
    const { seats, tables, steps } = plan(event);
    this.seats = seats;
    const chair: Piece = event === 'cinema' ? 'cinemaSeat' : 'chair';
    const chairs = this.furniture(
      chair,
      seats.map((s) => ({ x: s.x, y: s.y, z: s.z, angle: s.angle })),
      seats.map((s) => s.from),
    );
    seats.forEach((s, i) => this.items.push(new Item(s.z, (g) => g >= s.from, s.from, chairs(i))));
    this.seatPeople();
    if (event === 'wedding') this.wedding(tables);
    if (event === 'cinema') this.cinema(steps);
    if (event === 'conference') this.conference();

    this.rings = new THREE.InstancedMesh(
      new THREE.RingGeometry(0.33, 0.45, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
      seats.length,
    );
    this.targets = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(0.27, 0.85, 3, 8),
      new THREE.MeshBasicMaterial({ visible: false }),
      seats.length,
    );
    seats.forEach((s, i) => {
      this.rings.setMatrixAt(i, moved.makeTranslation(s.x, s.y + 0.03, s.z));
      this.rings.setColorAt(i, color('#fff'));
      this.targets.setMatrixAt(i, moved.makeTranslation(s.x, s.y + 0.72, s.z));
    });
    this.rings.renderOrder = 2;
    this.rings.frustumCulled = false;
    this.targets.computeBoundingSphere();
    this.group.add(this.rings, this.targets);
    this.group.visible = false;
  }

  private instanced(geometry: THREE.BufferGeometry, material: THREE.Material, count: number, shadow = true) {
    const m = new THREE.InstancedMesh(geometry, material, count);
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.group.add(m);
    return m;
  }
  private furniture(piece: Piece, places: Placed[], from: number[]) {
    const bases = places.map(matrix),
      meshes = PIECES[piece].map((id) => {
        const part = this.kit.parts[id],
          mesh = this.instanced(part.far, part.material, places.length, part.shadow);
        const near = this.instanced(part.near, part.material, Math.min(CLOSE, places.length), part.shadow);
        near.count = 0;
        if (part.glass) mesh.renderOrder = near.renderOrder = 3;
        this.swaps.push({ far: mesh, near, bases });
        this.trims.push({ mesh, from });
        return mesh;
      });
    return (i: number): Handle[] => meshes.map((mesh) => ({ mesh, index: i, base: bases[i] }));
  }
  private stand(
    node: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    when: (g: number) => boolean = always,
    order = 0,
    depth = 2.1,
  ) {
    node.position.set(x, y, z);
    this.group.add(node);
    this.items.push(new Item(z, when, order, [{ node, base: node.position.clone() }], depth));
    return node;
  }
  private solid(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  private seatPeople() {
    const { people, rigs } = this.kit,
      sitting = { f: people.clips.filter((c) => c.startsWith('f_sit')), m: people.clips.filter((c) => c.startsWith('m_sit')) };
    const recent: number[] = [];
    for (const s of this.seats) {
      let k = 0;
      do k = Math.floor(random() * people.names.length);
      while (recent.includes(k));
      recent.push(k);
      if (recent.length > 5) recent.shift();
      const name = people.names[k],
        version = Math.floor(random() * 3),
        key = name + version,
        moves = sitting[people.bodies[name].sex];
      if (!rigs.has(key)) rigs.set(key, people.rig(name, moves[(k + version * 2) % moves.length], version * 2.7 + k * 0.6));
      const figure = rigs.get(key)!.mesh(),
        forward = this.event === 'cinema' ? 0.03 : -0.02;
      figure.userData.body = name;
      figure.rotation.y = s.angle;
      figure.scale.setScalar(0.96 + random() * 0.06);
      this.stand(figure, s.x + Math.sin(s.angle) * forward, s.y, s.z + Math.cos(s.angle) * forward, (g) => g >= s.from, s.from);
      this.guestsOf.push(this.items[this.items.length - 1]);
      this.figures.push(figure);
    }
  }

  /** Flowers for several tables share two meshes, but each table's flowers move with that table. */
  private flowers(
    beds: { z: number; when: (g: number) => boolean; order: number; depth?: number; fill: (flower: Add, leaf: Add) => void }[],
  ) {
    type Bit = { x: number; y: number; z: number; r: number; turn: THREE.Euler; tint: string; bed: number };
    const roses: Bit[] = [],
      leaves: Bit[] = [];
    beds.forEach((bed, b) =>
      bed.fill(
        (x, y, z, r) =>
          roses.push({
            x,
            y,
            z,
            r,
            bed: b,
            turn: new THREE.Euler((random() - 0.5) * 1.5, random() * 6, (random() - 0.5) * 1.5),
            tint: PETALS[Math.floor(random() * PETALS.length)],
          }),
        (x, y, z, r) =>
          leaves.push({
            x,
            y,
            z,
            r,
            bed: b,
            turn: new THREE.Euler((random() - 0.5) * 2.2, random() * 6, (random() - 0.5) * 2.2),
            tint: LEAVES[Math.floor(random() * LEAVES.length)],
          }),
      ),
    );
    const handles: Handle[][] = beds.map(() => []);
    for (const [bits, geometry] of [
      [roses, rose()],
      [leaves, sprig()],
    ] as const) {
      if (!bits.length) continue;
      const mesh = this.instanced(geometry, standard('#ffffff', 0.85, { side: THREE.DoubleSide }), bits.length);
      bits.forEach((b, i) => {
        mesh.setColorAt(i, color(b.tint));
        handles[b.bed].push({
          mesh,
          index: i,
          base: new THREE.Matrix4().compose(
            new THREE.Vector3(b.x, b.y, b.z),
            turn.setFromEuler(b.turn),
            new THREE.Vector3(b.r, b.r, b.r),
          ),
        });
      });
    }
    beds.forEach((bed, b) => this.items.push(new Item(bed.z, bed.when, bed.order, handles[b], bed.depth)));
  }

  private wedding(tables: ReturnType<typeof plan>['tables']) {
    const linen = standard('#fbf7ef', 0.95, { side: THREE.DoubleSide }),
      round = roundCloth(0.9, 0.745),
      smallTables = tables.filter((t) => !t.long);
    for (const t of tables)
      this.stand(this.solid(t.long ? longCloth(t.long, 0.86, 0.745) : round, linen), t.x, 0, t.z, (g) => g >= t.from, t.from);
    this.flowers([
      ...tables.map((t) => ({
        z: t.z,
        when: (g: number) => g >= t.from,
        order: t.from,
        fill: (flower: Add, leaf: Add) => {
          if (t.long)
            for (let i = 0; i < 150; i++) {
              const x = (random() - 0.5) * (t.long - 0.3),
                z = t.z + 0.14 + (random() - 0.5) * 0.24;
              if (i % 3) leaf(x, 0.76 + random() * 0.06, z, 0.07 + random() * 0.04);
              else flower(x, 0.79 + random() * 0.05, z, 0.05 + random() * 0.025);
            }
          else
            for (let i = 0; i < 54; i++) {
              const a = random() * 6.283,
                r = 0.1 + random() * 0.16;
              if (i % 5 < 2)
                flower(t.x + Math.cos(a) * r, 0.775 + random() * 0.05, t.z + Math.sin(a) * r, 0.045 + random() * 0.022);
              else
                leaf(
                  t.x + Math.cos(a) * r * 1.15,
                  0.755 + random() * 0.05,
                  t.z + Math.sin(a) * r * 1.15,
                  0.075 + random() * 0.04,
                );
            }
        },
      })),
      {
        z: FRONT,
        when: always,
        order: 0,
        depth: 4,
        fill: (flower, leaf) => {
          for (let i = 0; i < 1500; i++) {
            const a = random() * Math.PI,
              r = 2.05 + (random() - 0.5) * (0.5 + 0.5 * Math.abs(Math.cos(a))),
              x = Math.cos(a) * r * 1.12,
              y = Math.sin(a) * r * 1.5 + 0.02,
              z = FRONT + 0.75 + (random() - 0.5) * 0.5;
            if (i % 5 < 2) flower(x, y, z, 0.08 + random() * 0.07);
            else leaf(x, y, z, 0.13 + random() * 0.09);
          }
        },
      },
    ]);
    const settings = this.furniture(
      'placeSetting',
      this.seats.map((s) => {
        const d = s.top ? 0.52 : 0.64;
        return { x: s.x + Math.sin(s.angle) * d, y: 0.747, z: s.z + Math.cos(s.angle) * d, angle: s.angle + Math.PI };
      }),
      this.seats.map((s) => s.from),
    );
    this.seats.forEach((s, i) => this.items.push(new Item(s.z, (g) => g >= s.from, s.from, settings(i))));
    const angles = smallTables.map(() => random() * 6),
      candles = this.furniture(
        'candles',
        smallTables.map((t, i) => ({ x: t.x, y: 0.747, z: t.z, angle: angles[i] })),
        smallTables.map((t) => t.from),
      );
    const wicks = this.wicks(),
      flames = this.instanced(
        new THREE.SphereGeometry(0.0085, 8, 8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.25, 0.75), toneMapped: false }),
        smallTables.length * wicks.length,
        false,
      );
    smallTables.forEach((t, i) =>
      this.items.push(
        new Item(t.z, (g) => g >= t.from, t.from, [
          ...candles(i),
          ...wicks.map((w, k) => {
            const p = w.clone().applyAxisAngle(UP, angles[i]);
            return {
              mesh: flames,
              index: i * wicks.length + k,
              base: new THREE.Matrix4().makeScale(1, 2.4, 1).setPosition(t.x + p.x, 0.759 + p.y, t.z + p.z),
            };
          }),
        ]),
      ),
    );
    this.stand(this.kit.danceFloor, 0, 0.012, DANCE.z, (g) => g <= DANCE.upTo, 0, 0.4);
  }
  /** The tip of each candle, read off the model itself. */
  private wicks() {
    const p = this.kit.parts.candles.near.getAttribute('position'),
      tips = new Map<number, THREE.Vector3>();
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      if (Math.hypot(v.x, v.z) < 0.05) continue;
      const k = (Math.round(Math.atan2(v.z, v.x) / 1.2566) + 5) % 5,
        best = tips.get(k);
      if (!best || v.y > best.y) tips.set(k, v);
    }
    return [...tips.values()];
  }
  private cinema(steps: ReturnType<typeof plan>['steps']) {
    const carpet = standard('#3a2a24', 0.9),
      strip = new THREE.MeshBasicMaterial({ color: '#ffb35e' });
    for (const s of steps) {
      const when = (g: number) => g >= s.from;
      if (s.y > 0)
        this.stand(this.solid(new THREE.BoxGeometry(13.6, s.y, 1.715), carpet), 0, s.y / 2, s.z + 0.12, when, s.from, 2.8);
      for (const side of [-1, 1])
        this.stand(
          new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 1.6), strip),
          side * 6.76,
          s.y + 0.016,
          s.z + 0.12,
          when,
          s.from,
          2.8,
        );
    }
  }
  private conference() {
    this.stand(this.kit.stage, 0, 0.152, FRONT + 1.75, always, 0, 0.5);
    const x = -4.3,
      z = FRONT + 2.35,
      lectern = this.furniture('lectern', [{ x, y: 0.302, z, angle: 0.3 }], [0]);
    this.items.push(new Item(z, always, 0, lectern(0)));
    const speaker = this.kit.people.rig('Business_Female_01', 'f_idle_neutral_01', 1);
    this.kit.rigs.set('speaker', speaker);
    const figure = speaker.mesh();
    figure.geometry = speaker.body.near;
    figure.rotation.y = 0.35;
    this.stand(figure, x - 0.22, 0.302, z - 0.52, always, 0, 2.6);
    this.flowers([
      {
        z: FRONT,
        when: always,
        order: 0,
        depth: 2.6,
        fill: (_, leaf) => {
          for (const side of [-1, 1])
            for (let i = 0; i < 90; i++) {
              const a = random() * 6.283,
                r = random() * 0.32;
              leaf(side * 5.7 + Math.cos(a) * r, 0.75 + random() * 0.75, FRONT + 1 + Math.sin(a) * r, 0.16 + random() * 0.13);
            }
        },
      },
    ]);
    for (const side of [-1, 1])
      this.stand(
        this.solid(new THREE.CylinderGeometry(0.22, 0.17, 0.46, 32), standard('#8d8f86', 0.7)),
        side * 5.7,
        0.532,
        FRONT + 1,
        always,
        0,
        2.6,
      );
  }

  /** `arriving`: the whole room is changing. Otherwise only the guests who differ come or go, from the back. */
  show(active: boolean, guests: number, arriving: boolean) {
    if (this.eye) this.focus(null);
    const before = this.guests;
    this.guests = guests;
    if (active) {
      measureViews(this.seats, this.event, guests);
      this.seats.forEach((s, i) => {
        const v = s.clear;
        this.rings.setColorAt(
          i,
          color('#c8553d')
            .lerp(color('#e2b04a'), THREE.MathUtils.clamp(v / 0.55, 0, 1))
            .lerp(color('#5f8a4b'), THREE.MathUtils.clamp((v - 0.55) / 0.4, 0, 1)),
        );
      });
      this.rings.instanceColor!.needsUpdate = true;
      this.targets.count = this.rings.count = this.seats.filter((s) => s.from <= guests).length;
    }
    for (const item of this.items) {
      const target = active && item.when(guests) ? 1 : 0,
        depth = THREE.MathUtils.clamp((item.z - FRONT) / 24, 0, 1);
      if (arriving) item.aim(target, target ? 0.7 + depth * 0.75 : depth * 0.3, target ? 0.95 : 0.65, 0);
      else item.aim(target, item.order ? Math.min(0.9, Math.abs(item.order - Math.min(before, guests)) * 0.022) : 0, 0.8, 0.7);
    }
    this.moving = true;
    if (active) this.group.visible = true;
  }
  /** Skips the movement: used on the first frame and for warming up. */
  settle(on: boolean) {
    for (const i of this.items) {
      i.progress = i.target = on ? 1 : 0;
      i.draw();
    }
    this.group.visible = on;
  }
  step(dt: number) {
    if (!this.moving) return false;
    let busy = false,
      any = false;
    for (const i of this.items) {
      if (i.step(dt)) busy = true;
      if (i.progress > 0) any = true;
    }
    // draw only the seats that are out
    const last = this.seats.reduce((n, s, i) => (this.guestsOf[i].progress > 0 ? Math.max(n, s.from) : n), 0);
    for (const t of this.trims) t.mesh.count = t.from.filter((f) => f <= Math.max(last, 1) || f === 0).length;
    this.group.visible = any;
    this.moving = busy;
    if (!busy && this.eye) this.focus(this.eye);
    return busy;
  }
  hideGuest(i: number, hidden: boolean) {
    this.guestsOf[i].hide(hidden);
  }
  /** Full detail close to where you sit, light copies everywhere else. */
  detail(eye: THREE.Vector3 | null) {
    this.eye = eye;
    this.focus(eye);
  }
  private focus(eye: THREE.Vector3 | null) {
    for (const { far, near, bases } of this.swaps) {
      const close = eye
        ? bases
            .map((m, i) => ({ i, d: Math.hypot(m.elements[12] - eye.x, m.elements[14] - eye.z) }))
            .filter((b) => b.d < 4 && b.i < far.count)
            .sort((a, b) => a.d - b.d)
            .slice(0, near.instanceMatrix.count)
        : [];
      const picked = new Set(close.map((c) => c.i)),
        was = far.userData.picked as Set<number> | undefined;
      was?.forEach((i) => {
        if (!picked.has(i)) far.setMatrixAt(i, bases[i]);
      });
      picked.forEach((i) => far.setMatrixAt(i, NOWHERE));
      close.forEach((c, n) => near.setMatrixAt(n, bases[c.i]));
      near.count = close.length;
      far.userData.picked = picked;
      if (picked.size || was?.size) far.instanceMatrix.needsUpdate = near.instanceMatrix.needsUpdate = true;
    }
    this.figures.forEach((f, i) => {
      const body = this.bodyOf(f),
        s = this.seats[i];
      f.geometry = eye && Math.hypot(s.x - eye.x, s.z - eye.z) < 6.5 ? body.near : body.far;
    });
  }
  private bodyOf(f: THREE.SkinnedMesh) {
    return this.kit.people.bodies[f.userData.body as string];
  }
}
type Add = (x: number, y: number, z: number, radius: number) => void;
