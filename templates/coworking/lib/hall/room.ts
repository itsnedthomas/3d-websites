import * as THREE from 'three';
import { SITE } from '../site';
import { BACK, BAR, HALL, MEETING, STREET } from './layouts';
import { color, drawTexture, planks, random, reseed, standard } from './materials';

const { width: W, length: L, height: H } = HALL;
const BLUE = '#2f5cb8',
  OAK = '#d9c3a0';

/** The empty room. `near` and `lid` are the wall, street and ceiling hidden while you look in from outside. */
export function buildRoom(scene: THREE.Scene) {
  reseed(23);
  const room = new THREE.Group(),
    near = new THREE.Group(),
    lid = new THREE.Group();
  scene.add(room, near, lid);
  const wall = standard('#f1f0ec', 0.92, { envMapIntensity: 0.4 }),
    trim = standard('#e2e0da', 0.7),
    blue = standard(BLUE, 0.6),
    front = standard('#27498c', 0.6),
    deep = standard('#3a66ad', 0.9, { envMapIntensity: 0.4 }),
    oak = standard('#ffffff', 0.5, { map: planks(OAK, 3, [1, 1]) }),
    plain = standard('#cdb28a', 0.55),
    dark = standard('#24282d', 0.5, { metalness: 0.3 }),
    steel = standard('#c4c7c8', 0.35, { metalness: 0.45, envMapIntensity: 1 }),
    white = standard('#f8f7f3', 0.35);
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

  // one solid floor of light boards, running from the street to the back
  const floorTop = standard('#ffffff', 0.5, { map: planks('#cbb692', 8, [5, 5], true), envMapIntensity: 0.7 }),
    edge = standard('#b99b72');
  const base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.21, L + 0.4), [edge, edge, floorTop, edge, edge, edge]);
  base.position.y = -0.105;
  base.receiveShadow = true;
  room.add(base);

  // side walls: white, with a skirting, two long shelves and three big prints
  function sideWall(side: 1 | -1, parent: THREE.Group) {
    const X = (side * W) / 2,
      x = (d: number) => X - side * d;
    box(parent, wall, 0.2, H, L + 0.4, X + side * 0.1, H / 2, 0);
    const from = side < 0 ? MEETING.z + 0.1 : BACK,
      run = STREET - from;
    box(parent, trim, 0.03, 0.12, run, x(0.015), 0.06, from + run / 2, false);
    [4.55, 1.45, -1.65].forEach((z, i) => {
      box(parent, plain, 0.03, 1.24, 0.94, x(0.015), 1.85, z, false);
      const print = new THREE.Mesh(
        new THREE.PlaneGeometry(0.88, 1.18),
        standard('#ffffff', 0.85, { map: shapes(i + (side > 0 ? 3 : 0)) }),
      );
      print.position.set(x(0.042), 1.85, z);
      print.rotation.y = (-side * Math.PI) / 2;
      print.receiveShadow = true;
      parent.add(print);
    });
    for (const z of [3, -0.1]) {
      box(parent, oak, 0.24, 0.035, 1.5, x(0.12), 1.62, z);
      for (let i = 0; i < 9; i++) {
        const h = 0.17 + random() * 0.1,
          paint = [white, blue, plain, trim, dark][Math.floor(random() * 5)];
        if (i !== 4 && i !== 5)
          box(parent, paint, 0.15, h, 0.035 + random() * 0.02, x(0.11), 1.638 + h / 2, z - 0.62 + i * 0.075, false);
      }
      tube(parent, white, 0.07, 0.055, 0.13, x(0.12), 1.703, z + 0.42, false);
      tube(parent, blue, 0.05, 0.05, 0.18, x(0.12), 1.728, z + 0.62, false);
    }
  }
  sideWall(-1, room);
  sideWall(1, near);

  // the street end: two big windows either side of a glass door
  const glass = standard('#eef5f8', 0.05, { transparent: true, opacity: 0.08, envMapIntensity: 1.6, depthWrite: false }),
    z = STREET + 0.08,
    gap = 0.52,
    side = W / 2 - gap,
    head = H - 0.55;
  box(room, front, W + 0.4, 0.55, 0.2, 0, H - 0.275, z);
  for (const s of [-1, 1]) {
    const mid = s * (gap + side / 2);
    box(room, front, side, 0.3, 0.2, mid, 0.15, z);
    box(room, oak, side - 0.1, 0.04, 0.34, mid, 0.32, STREET - 0.05);
    box(room, front, 0.1, head - 0.34, 0.14, s * (W / 2 - 0.05), (head + 0.34) / 2, z);
    box(room, front, 0.09, head, 0.14, s * (gap - 0.045), head / 2, z);
    for (const k of [1, 2]) box(room, front, 0.05, head - 0.3, 0.08, s * (gap + (side * k) / 3), (head + 0.3) / 2, z);
    const pane = box(room, glass, side - 0.1, head - 0.32, 0.012, mid, (head + 0.32) / 2, z, false);
    pane.receiveShadow = false;
    pane.renderOrder = 4;
  }
  // the door swings on its left edge
  const door = new THREE.Group();
  door.position.set(-0.43, 0, z);
  room.add(door);
  box(door, front, 0.86, 0.24, 0.05, 0.43, 0.13, 0);
  box(door, front, 0.86, 0.09, 0.05, 0.43, head - 0.06, 0);
  for (const s of [-1, 1]) box(door, front, 0.08, head - 0.35, 0.05, 0.43 + s * 0.39, (head + 0.15) / 2, 0);
  for (const s of [-1, 1]) tube(door, steel, 0.012, 0.012, 0.5, 0.79, 1.15, s * 0.07, false);
  const doorPane = box(door, glass, 0.7, head - 0.35, 0.012, 0.43, (head + 0.15) / 2, 0, false);
  doorPane.renderOrder = 4;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.45),
    new THREE.MeshStandardMaterial({
      transparent: true,
      roughness: 0.6,
      map: drawTexture(1024, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = '#ffffff';
        g.font = '600 88px "Avenir Next","Segoe UI",Helvetica,Arial,sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(SITE.name, w / 2, h / 2 + 4, w - 40);
      }),
    }),
  );
  sign.position.set(0, H - 0.27, z + 0.115);
  room.add(sign);

  // the view out: only there once you are inside
  const view = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 9.4),
    new THREE.MeshBasicMaterial({ toneMapped: false, map: streetPicture() }),
  );
  view.position.set(0, 4.4, STREET + 9.5);
  view.rotation.y = Math.PI;
  near.add(view);
  // the top of the front, which lifts off with the roof
  box(lid, wall, W + 0.5, 0.1, 0.34, 0, H + 0.05, z + 0.02, false);
  box(lid, standard('#dedcd4', 0.85), W + 0.4, 0.62, 0.2, 0, H + 0.41, z, false);
  box(lid, wall, W + 0.6, 0.08, 0.4, 0, H + 0.76, z + 0.02, false);

  // the back wall, and the glass meeting room in its left corner
  box(room, wall, W + 0.4, H, 0.2, 0, H / 2, BACK - 0.1);
  const mw = MEETING.x + W / 2,
    md = MEETING.z - BACK,
    top = 2.55;
  box(room, deep, mw - 0.06, top, 0.03, -W / 2 + mw / 2 - 0.03, top / 2, BACK + 0.015, false);
  // a wall screen, showing nothing in particular
  box(room, dark, 1.7, 0.98, 0.05, MEETING.middle.x, 1.55, BACK + 0.06, false);
  const slide = new THREE.Mesh(
    new THREE.PlaneGeometry(1.64, 0.92),
    new THREE.MeshBasicMaterial({ map: slidePicture(), color: '#e6e8ec' }),
  );
  slide.position.set(MEETING.middle.x, 1.55, BACK + 0.095);
  room.add(slide);
  // timber frames with one sheet of glass in each wall
  const post = (x: number, zz: number) => box(room, plain, 0.06, top, 0.06, x, top / 2, zz);
  const doorway = MEETING.x - 1.05;
  for (const x of [-W / 2 + 0.03, -W / 2 + mw * 0.36, doorway, MEETING.x]) post(x, MEETING.z);
  for (const zz of [BACK + 0.06, BACK + md / 2]) post(MEETING.x, zz);
  box(room, plain, mw + 0.03, 0.08, 0.08, -W / 2 + mw / 2 + 0.015, top + 0.04, MEETING.z);
  box(room, plain, 0.08, 0.08, md - 0.04, MEETING.x, top + 0.04, BACK + md / 2 - 0.02);
  box(room, plain, doorway + W / 2, 0.06, 0.05, (doorway - W / 2) / 2, 0.03, MEETING.z);
  box(room, plain, 0.05, 0.06, md, MEETING.x, 0.03, BACK + md / 2);
  const sheet = (w: number, d: number, x: number, zz: number) => {
    const m = box(room, glass, w, top - 0.07, d, x, (top + 0.06) / 2, zz, false);
    m.receiveShadow = false;
    m.renderOrder = 5;
  };
  sheet(doorway + W / 2 - 0.06, 0.012, (doorway - W / 2) / 2, MEETING.z);
  sheet(0.012, md - 0.1, MEETING.x, BACK + md / 2);
  // its door stands open, into the room
  const leaf = new THREE.Group();
  leaf.position.set(doorway + 0.04, 0, MEETING.z);
  leaf.rotation.y = 1.15;
  room.add(leaf);
  const leafPane = box(leaf, glass, 0.92, top - 0.1, 0.012, 0.48, top / 2, 0, false);
  leafPane.renderOrder = 5;
  for (const [w, h, x, y] of [
    [0.05, top - 0.04, 0.025, top / 2],
    [0.05, top - 0.04, 0.94, top / 2],
    [0.88, 0.07, 0.48, 0.055],
    [0.88, 0.05, 0.48, top - 0.045],
  ])
    box(leaf, plain, w, h, 0.045, x, y, 0);

  // the coffee bar: slatted front, wooden top, shelves of cups behind
  const bw = BAR.to - BAR.from,
    bx = (BAR.to + BAR.from) / 2;
  const tiles = drawTexture(
    512,
    512,
    (g, w) => {
      g.fillStyle = '#dcdad3';
      g.fillRect(0, 0, w, w);
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++) {
          g.fillStyle = color('#fbfaf6')
            .multiplyScalar(0.95 + random() * 0.06)
            .getStyle();
          g.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
        }
    },
    [4, 1.6],
  );
  box(room, standard('#ffffff', 0.3, { map: tiles }), bw + 0.3, 1.25, 0.02, bx, 1.525, BACK + 0.01, false);
  box(room, white, bw + 0.2, 0.86, 0.6, bx, 0.43, BACK + 0.31);
  box(room, oak, bw + 0.24, 0.04, 0.64, bx, 0.88, BACK + 0.32);
  for (let i = 0; i < 4; i++) box(room, plain, 0.16, 0.014, 0.02, bx - 1.12 + i * 0.75, 0.72, BACK + 0.62, false);
  box(room, blue, bw, 1.02, BAR.depth - 0.1, bx, 0.51, BAR.z);
  for (let i = 0; i < 38; i++)
    box(room, plain, 0.035, 1, 0.022, BAR.from + 0.04 + (i / 37) * (bw - 0.08), 0.51, BAR.z + BAR.depth / 2 - 0.039, false);
  box(room, oak, bw + 0.06, 0.05, BAR.depth, bx, 1.045, BAR.z);
  // the coffee machine and a grinder
  const mx = BAR.from + 0.6,
    my = 1.07;
  for (const a of [-1, 1])
    for (const b of [-1, 1]) tube(room, dark, 0.018, 0.018, 0.05, mx + a * 0.31, my + 0.025, BAR.z + b * 0.16);
  box(room, steel, 0.74, 0.07, 0.44, mx, my + 0.085, BAR.z);
  box(room, white, 0.74, 0.36, 0.26, mx, my + 0.3, BAR.z + 0.09);
  box(room, white, 0.74, 0.17, 0.18, mx, my + 0.395, BAR.z - 0.13);
  box(room, blue, 0.6, 0.05, 0.006, mx, my + 0.3, BAR.z + 0.223, false);
  box(room, steel, 0.76, 0.02, 0.46, mx, my + 0.49, BAR.z);
  for (const d of [-0.17, 0.17]) tube(room, dark, 0.035, 0.035, 0.07, mx + d, my + 0.27, BAR.z - 0.1);
  for (let i = 0; i < 5; i++) tube(room, white, 0.036, 0.03, 0.06, mx - 0.24 + i * 0.12, my + 0.53, BAR.z + 0.02);
  tube(room, dark, 0.075, 0.075, 0.26, mx + 0.56, my + 0.13, BAR.z);
  tube(room, glass, 0.085, 0.05, 0.16, mx + 0.56, my + 0.34, BAR.z, false);
  for (let i = 0; i < 4; i++)
    tube(room, i % 2 ? blue : white, 0.04, 0.034, 0.08, BAR.to - 0.75 + i * 0.13, my + 0.04, BAR.z + 0.05, false);
  for (const y of [1.45, 1.85]) {
    box(room, oak, bw, 0.035, 0.24, bx, y, BACK + 0.14);
    for (let i = 0; i < 15; i++) {
      const h = 0.08 + random() * 0.13,
        r = 0.045 + random() * 0.025;
      tube(
        room,
        [white, plain, blue, white][Math.floor(random() * 4)],
        r,
        r * 0.9,
        h,
        BAR.from + 0.14 + i * 0.187,
        y + 0.018 + h / 2,
        BACK + 0.14,
        false,
      );
    }
  }
  // a clock that keeps the time on the slider
  const cx = MEETING.x + 0.75,
    face = tube(room, white, 0.3, 0.3, 0.04, cx, 2.62, BACK + 0.03, false),
    rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 12, 64), blue);
  face.rotation.x = Math.PI / 2;
  rim.position.set(cx, 2.62, BACK + 0.05);
  room.add(rim);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2,
      m = box(
        room,
        dark,
        0.012,
        i % 3 ? 0.025 : 0.05,
        0.006,
        cx + Math.sin(a) * 0.245,
        2.62 + Math.cos(a) * 0.245,
        BACK + 0.055,
        false,
      );
    m.rotation.z = -a;
  }
  const hand = (long: number, wide: number, dz: number) => {
    const g = new THREE.Group();
    g.position.set(cx, 2.62, BACK + dz);
    box(g, dark, wide, long, 0.006, 0, long / 2 - 0.02, 0, false);
    room.add(g);
    return g;
  };
  const hourHand = hand(0.16, 0.02, 0.066),
    minuteHand = hand(0.23, 0.013, 0.078);

  // ceiling: white, white beams, long lamps over the desks and blue shades over the bar and the meeting table
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W, L),
    standard('#f6f5f1', 0.95, { emissive: '#f4f2ec', emissiveIntensity: 0.22 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  lid.add(ceiling);
  for (const bz of [6.1, 3, -0.1, -3.2]) box(lid, wall, W, 0.2, 0.16, 0, H - 0.1, bz, false);
  const tubeLight = new THREE.MeshBasicMaterial({ color: '#fffaf0' }),
    bulb = new THREE.MeshBasicMaterial({ color: '#fff0d2' });
  for (const lz of [4.55, 1.45, -1.65])
    for (const lx of [-2.75, 2.75]) {
      box(lid, white, 2.5, 0.05, 0.08, lx, 2.42, lz, false);
      box(lid, tubeLight, 2.44, 0.012, 0.055, lx, 2.388, lz, false);
      for (const d of [-1, 1]) tube(lid, dark, 0.003, 0.003, H - 2.44, lx + d, (H + 2.44) / 2, lz, false);
    }
  const dome = new THREE.SphereGeometry(0.17, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    shell = standard(BLUE, 0.45, { side: THREE.DoubleSide });
  const hang = (x: number, zz: number, y: number) => {
    const m = new THREE.Mesh(dome, shell);
    m.position.set(x, y, zz);
    lid.add(m);
    tube(lid, dark, 0.004, 0.004, H - y - 0.16, x, (H + y + 0.16) / 2, zz, false);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), bulb);
    b.position.set(x, y + 0.04, zz);
    lid.add(b);
  };
  for (const x of [1.9, 2.8, 3.7]) hang(x, BAR.z, 2.02);
  for (const x of [-0.7, 0, 0.7]) hang(MEETING.middle.x + x, MEETING.middle.z, 1.98);

  // keeps daylight coming through the windows only, even while the ceiling and the right-hand wall are hidden
  const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    shade = new THREE.Group();
  for (const [w, h, d, x, y] of [
    [W + 0.4, 0.1, L + 0.4, 0, H + 0.06],
    [0.1, H + 0.1, L + 0.4, W / 2 + 0.06, H / 2],
  ]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    m.position.set(x, y, 0);
    m.castShadow = true;
    shade.add(m);
  }
  scene.add(shade);

  return {
    near,
    lid,
    shade,
    /** 0 is shut, 1 is wide open. */
    door(o: number) {
      door.rotation.y = o * 1.75;
    },
    /** Sets the clock on the wall. 13.5 is half past one. */
    time(hour: number) {
      hourHand.rotation.z = (-hour / 12) * Math.PI * 2;
      minuteHand.rotation.z = -(hour % 1) * Math.PI * 2;
    },
  };
}

/** Plain shapes in blue, wood and white, a different set in each frame. */
const shapes = (n: number) =>
  drawTexture(440, 590, (g, w, h) => {
    g.fillStyle = '#f7f4ec';
    g.fillRect(0, 0, w, h);
    const round = (x: number, y: number, r: number, c: string, from = 0, to = 7) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, r, from, to);
      g.fill();
    };
    const block = (x: number, y: number, a: number, b: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x, y, a, b);
    };
    if (n % 3 === 0) {
      round(220, 210, 120, BLUE);
      block(70, 330, 300, 60, '#d3b084');
      block(70, 410, 300, 26, '#1f2f4d');
    } else if (n % 3 === 1) {
      round(110, 420, 260, '#c9d8f0', -Math.PI / 2, 0);
      round(110, 420, 170, BLUE, -Math.PI / 2, 0);
      round(110, 420, 80, '#d3b084', -Math.PI / 2, 0);
      block(110, 440, 260, 14, '#1f2f4d');
    } else {
      block(90, 100, 120, 380, '#d3b084');
      block(230, 220, 120, 260, BLUE);
      round(290, 150, 58, '#1f2f4d');
    }
  });
const slidePicture = () =>
  drawTexture(820, 460, (g, w, h) => {
    g.fillStyle = '#f7f8fa';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f2f4d';
    g.fillRect(60, 64, 300, 26);
    [130, 210, 170, 270, 240].forEach((v, i) => {
      g.fillStyle = i === 3 ? '#2f5cb8' : '#c9d8f0';
      g.fillRect(80 + i * 138, 400 - v, 92, v);
    });
  });
/** A made-up terrace across the road. Swap for a photo of the real street. */
const streetPicture = () =>
  drawTexture(2048, 506, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.5);
    sky.addColorStop(0, '#c6ddec');
    sky.addColorStop(1, '#eef2f0');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const paint = ['#b59d8d', '#d6d0c3', '#a9958a', '#c9c0b0', '#b5a99b', '#cdc5b8', '#ab978a', '#c4bcae'];
    for (let i = 0; i < 12; i++) {
      const x = i * 171,
        top = 60 + ((i * 37) % 50);
      g.fillStyle = paint[i % 8];
      g.fillRect(x, top, 171, h);
      g.fillStyle = 'rgba(60,50,40,.22)';
      g.fillRect(x, top, 171, 6);
      g.fillRect(x, top, 2, h);
      for (const y of [top + 36, top + 134])
        for (const k of [30, 104]) {
          g.fillStyle = '#f4efe6';
          g.fillRect(x + k - 4, y - 4, 46, 68);
          g.fillStyle = '#7c8f99';
          g.fillRect(x + k, y, 38, 60);
          g.fillStyle = '#f4efe6';
          g.fillRect(x + k, y + 28, 38, 3);
          g.fillRect(x + k + 18, y, 3, 60);
        }
      g.fillStyle = ['#52616a', '#74544f', '#58635a', '#a9997a'][i % 4];
      g.fillRect(x + 8, 332, 155, 146);
      g.fillStyle = '#9fb0b5';
      g.fillRect(x + 18, 358, 88, 92);
      g.fillRect(x + 118, 358, 34, 118);
    }
    g.fillStyle = '#8a8780';
    g.fillRect(0, 474, w, 40);
  });
