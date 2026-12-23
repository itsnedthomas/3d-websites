import * as THREE from 'three';
import { DANCE, FRONT, HALL, SCREEN } from './layouts';
import { color, drawTexture, herringbone, planks, standard } from './materials';
import { filmMaterial } from './film';

const { width: W, length: L, height: H } = HALL;
const WINDOWS = [-9.6, -4.8, 0, 4.8, 9.6];

/** The empty hall. `near` and `lid` are the walls and ceiling hidden while you look in from outside. */
export function buildRoom(scene: THREE.Scene) {
  const room = new THREE.Group(),
    near = new THREE.Group(),
    lid = new THREE.Group();
  scene.add(room, near, lid);
  const plaster = standard('#efe7da', 0.95, { envMapIntensity: 0.45 }),
    trim = standard('#f8f3ea', 0.7),
    dark = standard('#2a2826', 0.6);
  const brass = standard('#b8904f', 0.28, { metalness: 0.95, envMapIntensity: 1.3 });
  const box = (
    parent: THREE.Object3D,
    material: THREE.Material,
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

  // One solid floor. Two thin sheets on top of each other is what made it flicker before.
  const floorTop = standard('#ffffff', 0.42, { map: herringbone(), envMapIntensity: 0.9 }),
    edge = standard('#cdbfa9');
  const base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.7, 0.3, L + 0.7), edge);
  base.position.y = -0.36;
  base.receiveShadow = true;
  room.add(base);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 0.7, 0.21, L + 0.7), [edge, edge, floorTop, edge, edge, edge]);
  floor.position.y = -0.105;
  floor.receiveShadow = true;
  room.add(floor);

  const sky = new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: drawTexture(64, 512, (g, w, h) => {
      const fade = g.createLinearGradient(0, 0, 0, h);
      [
        [0, '#dfeaf0'],
        [0.55, '#f7f1e2'],
        [0.72, '#cfd6b4'],
        [1, '#93a274'],
      ].forEach(([at, c]) => fade.addColorStop(at as number, c as string));
      g.fillStyle = fade;
      g.fillRect(0, 0, w, h);
    }),
  });
  const linen = standard('#e4d8c4', 0.95, { side: THREE.DoubleSide }),
    velvet = standard('#5c1420', 0.9, { side: THREE.DoubleSide });
  const cloth = new THREE.PlaneGeometry(1, 4.55, 56, 1);
  {
    const p = cloth.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 0.5;
      p.setZ(i, Math.sin(x * Math.PI * 14) * 0.05 + Math.sin(x * 23) * 0.012);
    }
    cloth.translate(0.5, 2.36, 0);
    cloth.computeVertexNormals();
  }
  const curtains: THREE.Mesh[] = [],
    sconces: THREE.MeshStandardMaterial[] = [];

  function sideWall(side: 1 | -1, parent: THREE.Group) {
    const shape = new THREE.Shape(
      [
        [-L / 2, 0],
        [L / 2, 0],
        [L / 2, H],
        [-L / 2, H],
      ].map((p) => new THREE.Vector2(...(p as [number, number]))),
    );
    for (const z of WINDOWS) {
      const hole = new THREE.Path();
      hole.moveTo(z - 1, 0.55);
      hole.lineTo(z + 1, 0.55);
      hole.lineTo(z + 1, 3.3);
      hole.absarc(z, 3.3, 1, 0, Math.PI, false);
      hole.lineTo(z - 1, 0.55);
      shape.holes.push(hole);
    }
    const wall = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.32, bevelEnabled: false, curveSegments: 28 }),
      plaster,
    );
    wall.rotation.y = Math.PI / 2;
    wall.position.x = side > 0 ? W / 2 : -W / 2 - 0.32;
    wall.castShadow = wall.receiveShadow = true;
    parent.add(wall);
    const X = (side * W) / 2,
      inward = -side;
    box(parent, trim, 0.05, 0.22, L, X + inward * 0.025, 0.11, 0);
    box(parent, trim, 0.16, 0.16, L, X + inward * 0.08, H - 0.08, 0);
    box(parent, trim, 0.09, 0.05, L, X + inward * 0.045, H - 0.32, 0);
    for (const z of WINDOWS) {
      const view = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.1), sky);
      view.position.set(X + side * 0.3, 2.5, z);
      view.rotation.y = (-side * Math.PI) / 2;
      parent.add(view);
      for (const d of [-0.34, 0.34]) box(parent, dark, 0.04, 3.75, 0.035, X + side * 0.16, 2.43, z + d);
      for (const y of [1.45, 2.35, 3.25]) box(parent, dark, 0.05, 0.03, 2, X + side * 0.16, y, z);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.4, 12), brass);
      rod.rotation.x = Math.PI / 2;
      rod.position.set(X + inward * 0.15, 4.68, z);
      parent.add(rod);
      for (const d of [-1, 1]) {
        const c = new THREE.Mesh(cloth, linen);
        c.position.set(X + inward * (d > 0 ? 0.13 : 0.17), 0, z + d * 1.62);
        c.rotation.y = d > 0 ? Math.PI / 2 : -Math.PI / 2;
        c.castShadow = true;
        parent.add(c);
        curtains.push(c);
      }
    }
    for (let i = 0; i < 6; i++) {
      const z = -12 + i * 4.8,
        w = i === 0 || i === 5 ? 0.72 : 1.3,
        x = X + inward * 0.014;
      // a picture-frame moulding: four strips, nothing overlapping
      for (const y of [1.15, 4.05]) box(parent, trim, 0.028, 0.06, w, x, y, z, false);
      for (const d of [-1, 1]) box(parent, trim, 0.028, 2.84, 0.06, x, 2.6, z + d * (w / 2 - 0.03), false);
      const shade = standard('#fff3dc', 0.6, { emissive: '#ffcf8f', emissiveIntensity: 0, side: THREE.DoubleSide });
      sconces.push(shade);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.26, 20, 1, true), shade);
      lamp.position.set(X + inward * 0.12, 3, z);
      parent.add(lamp);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), brass);
      stem.position.set(X + inward * 0.12, 2.8, z);
      parent.add(stem);
      box(parent, brass, 0.12, 0.02, 0.02, X + inward * 0.06, 2.75, z, false);
    }
  }
  sideWall(-1, room);
  sideWall(1, near);
  box(room, plaster, W + 0.64, H, 0.32, 0, H / 2, FRONT - 0.16);
  box(room, trim, W, 0.16, 0.16, 0, H - 0.08, FRONT + 0.08);
  box(room, trim, W, 0.22, 0.05, 0, 0.11, FRONT + 0.025);
  box(near, plaster, W + 0.64, H, 0.32, 0, H / 2, L / 2 + 0.16);
  box(near, standard('#ffffff', 0.55, { map: planks('#8a6848', 6, [1, 1], true) }), 2.6, 3.1, 0.08, 0, 1.55, L / 2 - 0.03);
  const ceilingPaint = standard('#f3ede2', 0.95),
    beams = standard('#ffffff', 0.7, { map: planks('#a07a53', 5, [3, 1]) });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ceilingPaint);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  lid.add(ceiling);
  for (let i = 0; i < 9; i++) box(lid, beams, W, 0.34, 0.2, 0, H - 0.18, -L / 2 + 1.6 + i * 2.85, false);
  // keeps daylight coming through the windows only, even while the ceiling is hidden
  const shade = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.6, 0.1, L + 0.6),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  shade.position.y = H + 0.06;
  shade.castShadow = true;
  scene.add(shade);

  const film = filmMaterial(),
    screen = new THREE.Group();
  screen.add(new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.width, SCREEN.height), film));
  box(screen, dark, SCREEN.width + 0.18, SCREEN.height + 0.18, 0.06, 0, 0, -0.05);
  scene.add(screen);
  const drapes = [-1, 1].map((side) => {
    const c = new THREE.Mesh(cloth, velvet);
    c.scale.set(2.5, 1.17, 2.6);
    c.position.set(side * (W / 2 - 0.02), 0.02, FRONT + 0.34);
    c.rotation.y = side > 0 ? Math.PI : 0;
    c.castShadow = c.receiveShadow = true;
    scene.add(c);
    return c;
  });

  const danceFloor = new THREE.Mesh(
    new THREE.BoxGeometry(DANCE.width, 0.05, DANCE.depth),
    standard('#ffffff', 0.25, {
      map: drawTexture(
        512,
        512,
        (g) => {
          for (let i = 0; i < 8; i++)
            for (let j = 0; j < 8; j++) {
              g.fillStyle = (i + j) % 2 ? '#e9e0d0' : '#3b332c';
              g.fillRect(i * 64, j * 64, 64, 64);
            }
        },
        [1.5, 1],
      ),
    }),
  );
  danceFloor.receiveShadow = true;
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(12.4, 0.3, 3.2),
    standard('#ffffff', 0.5, { map: planks('#8b6a49', 8, [2, 1]) }),
  );
  stage.castShadow = stage.receiveShadow = true;

  const paint = { plaster: color('#efe7da'), linen: color('#e4d8c4'), ceiling: color('#f3ede2') };
  return {
    near,
    lid,
    shade,
    film,
    brass,
    dark,
    danceFloor,
    stage,
    /** `screenDown` and `night` go from 0 to 1. */
    set(o: { curtain: number; screenDown: number; night: number; sky: number; lamps: number }) {
      const mix = THREE.MathUtils.lerp,
        down = o.screenDown * o.screenDown * (3 - 2 * o.screenDown);
      curtains.forEach((c) => {
        c.scale.x = o.curtain;
      });
      screen.position.set(0, mix(H + SCREEN.height, SCREEN.y, down), FRONT + 0.42);
      screen.visible = o.screenDown > 0.02;
      drapes.forEach((c) => {
        c.visible = o.night > 0.02;
        c.scale.x = Math.max(0.05, o.night * 2.7);
      });
      sky.color.setScalar(o.sky);
      sconces.forEach((m) => {
        m.emissiveIntensity = o.lamps;
      });
      plaster.color.copy(paint.plaster).multiplyScalar(mix(1, 0.3, o.night));
      linen.color.copy(paint.linen).multiplyScalar(mix(1, 0.35, o.night));
      ceilingPaint.color.copy(paint.ceiling).multiplyScalar(mix(1, 0.22, o.night));
      floorTop.color.setScalar(mix(1, 0.4, o.night));
      floorTop.roughness = mix(0.42, 0.8, o.night);
      return down;
    },
  };
}
