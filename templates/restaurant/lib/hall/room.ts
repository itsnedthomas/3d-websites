import * as THREE from 'three';
import { SITE } from '@/lib/site';
import { HALL, KITCHEN, PASS, STREET, TABLES } from './layouts';
import { color, drawTexture, herringbone, planks, random, reseed, standard } from './materials';

const { width: W, length: L, height: H } = HALL;
const GREEN = '#3a4d42',
  DEEP = '#2f4037';

/** The empty restaurant. `near` and `lid` are the wall, street and ceiling hidden while you look in from outside. */
export function buildRoom(scene: THREE.Scene) {
  reseed(23);
  const room = new THREE.Group(),
    near = new THREE.Group(),
    lid = new THREE.Group();
  scene.add(room, near, lid);
  const wall = standard(GREEN, 0.92, { envMapIntensity: 0.4 }),
    deep = standard(DEEP, 0.75),
    dark = standard('#23231f', 0.55, { metalness: 0.3 }),
    brass = standard('#b8904f', 0.3, { metalness: 0.9, envMapIntensity: 1.3 }),
    steel = standard('#c4c5c1', 0.4, { metalness: 0.35, envMapIntensity: 1 }),
    white = standard('#f6f2e9', 0.4);
  const box = (
    parent: THREE.Object3D,
    material: THREE.Material | THREE.Material[],
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    shadow = true,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = shadow;
    parent.add(m);
    return m;
  };
  const tube = (
    parent: THREE.Object3D,
    material: THREE.Material,
    top: number,
    bottom: number,
    h: number,
    x: number,
    y: number,
    z: number,
    shadow = true,
  ) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, 28), material);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = shadow;
    parent.add(m);
    return m;
  };

  // One solid floor, with the kitchen's tiles standing 3 cm proud of it.
  const floorTop = standard('#ffffff', 0.45, { map: herringbone(), envMapIntensity: 0.8 }),
    edge = standard('#8d7a62');
  floorTop.map!.repeat.set(1.4, 2.7);
  const base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.21, L + 0.4), [edge, edge, floorTop, edge, edge, edge]);
  base.position.y = -0.105;
  base.receiveShadow = true;
  room.add(base);
  const slab = PASS.z - 0.3 - KITCHEN;
  box(room, standard('#6b6e69', 0.6), W, 0.03, slab, 0, 0.015, KITCHEN + slab / 2, false);

  // side walls: panelling made of strips, pictures and lamps
  const shades: THREE.MeshStandardMaterial[] = [];
  function sideWall(side: 1 | -1, parent: THREE.Group) {
    const X = (side * W) / 2,
      x = (d: number) => X - side * d;
    box(parent, wall, 0.2, H, L + 0.4, X + side * 0.1, H / 2, 0);
    const from = PASS.z + 0.35,
      to = STREET,
      run = to - from,
      mid = (from + to) / 2;
    box(parent, deep, 0.03, 0.16, run, x(0.015), 0.08, mid, false);
    box(parent, deep, 0.05, 0.05, run, x(0.025), 1.02, mid, false);
    for (let i = 0; i <= 10; i++)
      box(parent, deep, 0.022, 0.83, 0.06, x(0.011), 0.576, from + 0.05 + (i / 10) * (run - 0.1), false);
    const prints = [5.2, 3.2, 1.2, -0.8, -2.8];
    prints.forEach((z, i) => {
      box(parent, brass, 0.025, 0.74, 0.56, x(0.0125), 1.75, z, false);
      const print = new THREE.Mesh(
        new THREE.PlaneGeometry(0.5, 0.68),
        standard('#ffffff', 0.8, { map: olivePrint(i + (side > 0 ? 5 : 0)) }),
      );
      print.position.set(x(0.037), 1.75, z);
      print.rotation.y = (-side * Math.PI) / 2;
      print.receiveShadow = true;
      parent.add(print);
      if (i === 4) return;
      const shade = standard('#fff3dc', 0.6, { emissive: '#ffc77f', emissiveIntensity: 0, side: THREE.DoubleSide });
      shades.push(shade);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.16, 24, 1, true), shade);
      lamp.position.set(x(0.13), 1.88, z - 1);
      parent.add(lamp);
      box(parent, brass, 0.13, 0.018, 0.018, x(0.065), 1.79, z - 1, false);
      tube(parent, brass, 0.012, 0.012, 0.08, x(0.13), 1.82, z - 1, false);
    });
  }
  sideWall(-1, room);
  sideWall(1, near);

  // the street end: two big windows either side of a glass door
  const glass = standard('#eef5f4', 0.05, { transparent: true, opacity: 0.08, envMapIntensity: 1.6, depthWrite: false }),
    z = STREET + 0.08,
    gap = 0.52,
    side = W / 2 - gap;
  box(room, deep, W + 0.4, 0.5, 0.2, 0, H - 0.25, z);
  for (const s of [-1, 1]) {
    const mid = s * (gap + side / 2);
    box(room, deep, side, 0.45, 0.2, mid, 0.225, z);
    box(room, standard('#ffffff', 0.5, { map: planks('#a87b4f', 2, [1, 1]) }), side - 0.1, 0.04, 0.34, mid, 0.47, STREET - 0.05);
    box(room, deep, 0.1, H - 0.95, 0.14, s * (W / 2 - 0.05), 1.575, z);
    box(room, deep, 0.09, 2.7, 0.14, s * (gap - 0.045), 1.35, z);
    for (const k of [1, 2]) box(room, deep, 0.045, 2.23, 0.07, s * (gap + (side * k) / 3), 1.585, z);
    box(room, deep, side - 0.1, 0.045, 0.07, mid, 2.2, z);
    const pane = box(room, glass, side - 0.1, 2.2, 0.012, mid, 1.585, z, false);
    pane.receiveShadow = false;
    pane.renderOrder = 4;
  }
  // the door swings on its left edge
  const door = new THREE.Group();
  door.position.set(-0.43, 0, z);
  room.add(door);
  box(door, deep, 0.86, 0.24, 0.05, 0.43, 0.13, 0);
  box(door, deep, 0.86, 0.09, 0.05, 0.43, 2.6, 0);
  for (const s of [-1, 1]) box(door, deep, 0.08, 2.3, 0.05, 0.43 + s * 0.39, 1.4, 0);
  for (const s of [-1, 1]) tube(door, brass, 0.012, 0.012, 0.5, 0.79, 1.15, s * 0.07, false);
  const pane = box(door, glass, 0.7, 2.3, 0.012, 0.43, 1.4, 0, false);
  pane.renderOrder = 4;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.425),
    new THREE.MeshStandardMaterial({
      transparent: true,
      roughness: 0.5,
      map: drawTexture(1024, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = '#e9d5a4';
        g.font = '500 92px "New York",Georgia,serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(SITE.name, w / 2, h / 2 + 4, w - 40);
      }),
    }),
  );
  sign.position.set(0, H - 0.25, z + 0.115);
  room.add(sign);

  // the view out: only there once you are inside
  const street = new THREE.MeshBasicMaterial({ toneMapped: false, map: streetPicture() }),
    view = new THREE.Mesh(new THREE.PlaneGeometry(30, 8.4), street);
  view.position.set(0, 4, STREET + 8.5);
  view.rotation.y = Math.PI;
  near.add(view);
  // the top of the shopfront, which lifts off with the roof
  box(lid, deep, W + 0.5, 0.1, 0.34, 0, H + 0.05, z + 0.02, false);
  box(lid, standard('#cfc6b4', 0.8), W + 0.4, 0.42, 0.2, 0, H + 0.31, z, false);
  box(lid, deep, W + 0.6, 0.08, 0.4, 0, H + 0.56, z + 0.02, false);
  // a brass lantern each side of the door
  const flame = standard('#fff3dc', 0.6, { emissive: '#ffc77f', emissiveIntensity: 0 });
  shades.push(flame);
  for (const s of [-1, 1]) {
    box(room, brass, 0.02, 0.02, 0.16, s * 0.5, 2.36, z + 0.15, false);
    tube(room, flame, 0.055, 0.042, 0.17, s * 0.5, 2.24, z + 0.22, false);
    tube(room, brass, 0.02, 0.075, 0.05, s * 0.5, 2.35, z + 0.22, false);
  }

  // the kitchen: tiled wall, steel, and a wooden counter you can see over
  const tiles = drawTexture(
    512,
    512,
    (g, w) => {
      g.fillStyle = '#cfc7b6';
      g.fillRect(0, 0, w, w);
      for (let r = 0; r < 8; r++)
        for (let c = -1; c < 4; c++) {
          g.fillStyle = color('#f4efe3')
            .multiplyScalar(0.93 + random() * 0.1)
            .getStyle();
          g.fillRect(c * 128 + (r % 2) * 64 + 2, r * 64 + 2, 124, 60);
        }
    },
    [7, 6.4],
  );
  box(room, standard('#ffffff', 0.3, { map: tiles }), W + 0.4, H, 0.2, 0, H / 2, KITCHEN - 0.1);
  box(room, steel, W - 0.1, 0.86, 0.62, 0, 0.47, KITCHEN + 0.32);
  box(room, steel, 2.2, 0.42, 0.72, -1.1, 2.12, KITCHEN + 0.37);
  box(room, steel, 0.5, H - 2.33, 0.4, -1.1, (H + 2.33) / 2, KITCHEN + 0.21);
  for (const x of [-1.75, -1.1, -0.45]) {
    box(room, dark, 0.5, 0.4, 0.02, x, 0.45, KITCHEN + 0.645, false);
    box(room, brass, 0.4, 0.02, 0.03, x, 0.7, KITCHEN + 0.66, false);
  }
  [
    [-1.7, 0.15, 0.2],
    [-1.15, 0.12, 0.13],
    [-0.6, 0.17, 0.11],
  ].forEach(([x, r, h], i) => tube(room, i === 1 ? brass : dark, r, r, h, x, 0.91 + h / 2, KITCHEN + 0.34));
  for (const y of [1.45, 1.85])
    for (const [x, w] of [
      [1.75, 2.8],
      [-2.9, 1],
    ]) {
      box(room, standard('#a87b4f', 0.6), w, 0.035, 0.26, x, y, KITCHEN + 0.13);
      for (let i = 0; i < w * 3.4; i++) {
        const h = 0.07 + random() * 0.17,
          r = 0.05 + random() * 0.05;
        tube(
          room,
          [white, standard('#c98d52', 0.6), standard('#6f8560', 0.6), white][Math.floor(random() * 4)],
          r,
          r,
          h,
          x - w / 2 + 0.16 + i * 0.29,
          y + 0.018 + h / 2,
          KITCHEN + 0.13,
          false,
        );
      }
    }
  const wide = PASS.to - PASS.from,
    middle = (PASS.to + PASS.from) / 2,
    oak = standard('#ffffff', 0.45, { map: planks('#a87b4f', 4, [3, 1]) });
  box(
    room,
    standard('#ffffff', 0.7, { map: planks('#3d5a48', 24, [1, 1], true) }),
    wide,
    1.02,
    PASS.depth - 0.1,
    middle,
    0.51,
    PASS.z,
  );
  box(room, oak, wide + 0.02, 0.05, PASS.depth, middle, 1.045, PASS.z);
  for (let i = 0; i < 6; i++) tube(room, white, 0.135, 0.09, 0.022, PASS.from + 0.5 + i * 0.86, 1.082, PASS.z + 0.05, false);

  // ceiling, with a lamp hanging over every table
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W, L),
    standard('#efe9dc', 0.95, { emissive: '#efe4d0', emissiveIntensity: 0.16 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  lid.add(ceiling);
  const beam = standard('#ffffff', 0.75, { map: planks('#6e4c30', 3, [3, 1]) });
  for (let i = 0; i < 6; i++) box(lid, beam, W, 0.18, 0.14, 0, H - 0.09, -5.4 + i * 2.2, false);
  const bulb = new THREE.MeshBasicMaterial({ toneMapped: false, color: '#ffe2b0' }),
    dome = new THREE.SphereGeometry(0.17, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    inside = standard('#d8b878', 0.5, { side: THREE.DoubleSide, emissive: '#ffb765', emissiveIntensity: 0.2 });
  const hang = (x: number, z: number, y: number) => {
    const m = new THREE.Mesh(dome, inside);
    m.position.set(x, y, z);
    lid.add(m);
    tube(lid, dark, 0.004, 0.004, H - y - 0.16, x, (H + y + 0.16) / 2, z, false);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), bulb);
    b.position.set(x, y + 0.04, z);
    lid.add(b);
  };
  TABLES.forEach((t) => hang(t.x, t.z, 1.98));
  for (let i = 0; i < 4; i++) hang(PASS.from + 0.8 + i * 1.25, PASS.z, 1.95);
  // keeps daylight coming through the windows only, even while the ceiling is hidden
  const shade = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.4, 0.1, L + 0.4),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  shade.position.y = H + 0.06;
  shade.castShadow = true;
  scene.add(shade);

  const day = new THREE.Color('#ffffff'),
    night = new THREE.Color('#1f2a40');
  return {
    near,
    lid,
    shade,
    brass,
    /** 0 is shut, 1 is wide open. */
    door(o: number) {
      door.rotation.y = o * 1.75;
    },
    /** `dusk` goes from 0 at lunch to 1 in the evening. */
    set(dusk: number) {
      street.color.lerpColors(day, night, dusk);
      shades.forEach((m) => {
        m.emissiveIntensity = 0.25 + dusk * 1.3;
      });
      inside.emissiveIntensity = 0.2 + dusk * 0.9;
    },
  };
}

/** A different olive branch in each frame. */
const olivePrint = (n: number) =>
  drawTexture(256, 348, (g, w, h) => {
    g.fillStyle = '#f1ead9';
    g.fillRect(0, 0, w, h);
    g.translate(w / 2, h * 0.86);
    g.rotate(((n % 3) - 1) * 0.16);
    g.strokeStyle = '#6c5a45';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(n % 2 ? 26 : -26, -h * 0.35, 0, -h * 0.7);
    g.stroke();
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1]) {
        const y = -24 - i * 25,
          x = (n % 2 ? 1 : -1) * 13 * Math.sin((i / 9) * Math.PI);
        g.save();
        g.translate(x, y);
        g.rotate(s * (0.95 - i * 0.05));
        g.fillStyle = ['#6f8560', '#8b9c7c', '#5b7050'][(i + n + (s > 0 ? 1 : 0)) % 3];
        g.beginPath();
        g.ellipse(0, -30, 8, 30, 0, 0, 7);
        g.fill();
        g.restore();
        if ((i * 3 + n) % 4 === 0) {
          g.fillStyle = '#4a3f4c';
          g.beginPath();
          g.ellipse(x + s * 13, y + 9, 8, 11, 0, 0, 7);
          g.fill();
        }
      }
  });
/** A made-up terrace across the road. Swap for a photo of the real street. */
const streetPicture = () =>
  drawTexture(2048, 574, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.5);
    sky.addColorStop(0, '#cfe0ea');
    sky.addColorStop(1, '#f3efe4');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const bricks = ['#a89082', '#cfc7b9', '#9c8578', '#c0b5a4', '#aa9c8e', '#c5bbae', '#9f8a7d'];
    for (let i = 0; i < 9; i++) {
      const x = i * 228,
        top = 70 + ((i * 37) % 50);
      g.fillStyle = bricks[i % 7];
      g.fillRect(x, top, 228, h);
      g.fillStyle = 'rgba(60,50,40,.25)';
      g.fillRect(x, top, 228, 8);
      g.fillRect(x, top, 2, h);
      for (const y of [top + 45, top + 160])
        for (const k of [40, 138]) {
          g.fillStyle = '#f4efe6';
          g.fillRect(x + k - 5, y - 5, 60, 84);
          g.fillStyle = '#6f8088';
          g.fillRect(x + k, y, 50, 74);
          g.fillStyle = '#f4efe6';
          g.fillRect(x + k, y + 35, 50, 4);
          g.fillRect(x + k + 23, y, 4, 74);
        }
      g.fillStyle = ['#52616a', '#74544f', '#58635a', '#a9997a'][i % 4];
      g.fillRect(x + 8, 372, 212, 170);
      g.fillStyle = '#8fa0a3';
      g.fillRect(x + 22, 408, 120, 104);
      g.fillRect(x + 158, 408, 46, 134);
    }
    g.fillStyle = '#8a8780';
    g.fillRect(0, 542, w, 40);
  });
