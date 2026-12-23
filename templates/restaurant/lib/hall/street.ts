import * as THREE from 'three';
import { sprig } from './flowers';
import { HALL, STREET } from './layouts';
import { color, drawTexture, random, reseed, standard } from './materials';

const FRONT = STREET + 0.18;

/** The street you arrive on: pavement, road, and the houses either side. `houses` sink away when the roof comes off. */
export function buildStreet(scene: THREE.Scene) {
  reseed(77);
  const ground = new THREE.Group(),
    houses = new THREE.Group();
  scene.add(ground, houses);

  const slabs = drawTexture(512, 512, (g, w) => {
    g.fillStyle = '#8d8678';
    g.fillRect(0, 0, w, w);
    for (let r = 0; r < 4; r++)
      for (let c = -1; c < 3; c++) {
        g.fillStyle = color('#aea697')
          .multiplyScalar(0.94 + random() * 0.09)
          .getStyle();
        g.fillRect(c * 170 + (r % 2) * 85 + 2, r * 128 + 2, 167, 124);
      }
  });
  slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping;
  slabs.repeat.set(26, 2.2);
  const flat = (material: THREE.Material, depth: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(60, depth).rotateX(-Math.PI / 2), material);
    m.position.set(0, y, z + depth / 2);
    m.receiveShadow = true;
    ground.add(m);
  };
  const paving = standard('#ffffff', 0.9, { map: slabs, envMapIntensity: 0.5 }),
    stone = standard('#b9b2a4', 0.9),
    road = standard('#77746e', 0.95, { envMapIntensity: 0.4 });
  flat(paving, 3.6, -0.03, STREET + 0.2);
  flat(stone, 0.22, -0.028, STREET + 3.8);
  const kerb = new THREE.Mesh(new THREE.PlaneGeometry(60, 0.14), stone);
  kerb.position.set(0, -0.09, STREET + 4.02);
  ground.add(kerb);
  flat(road, 34, -0.13, STREET + 4.02);

  // houses: rendered fronts, sash windows, a door each
  const box = (material: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    houses.add(m);
    return m;
  };
  const trim = standard('#d8d2c5', 0.75),
    lit: THREE.MeshStandardMaterial[] = [];
  const pane = (glow: number) => {
    const m = standard('#6d7d82', 0.18, { envMapIntensity: 1.1, emissive: '#ffc27a', emissiveIntensity: 0 });
    m.userData.glow = glow;
    lit.push(m);
    return m;
  };
  const panes = [pane(0.9), pane(0), pane(0.5)];
  const sash = (x: number, y: number, w: number, h: number) => {
    box(trim, w + 0.16, h + 0.16, 0.06, x, y, FRONT + 0.03);
    box(panes[Math.floor(random() * 3)], w, h, 0.03, x, y, FRONT + 0.06);
    box(trim, w, 0.05, 0.03, x, y, FRONT + 0.085);
    box(trim, 0.035, h, 0.03, x, y, FRONT + 0.083);
    box(trim, w + 0.3, 0.07, 0.16, x, y - h / 2 - 0.1, FRONT + 0.08);
  };
  const house = (from: number, width: number, height: number, paint: string, door: string, doorSide: 1 | -1) => {
    const mid = from + width / 2,
      wall = standard(paint, 0.92, { envMapIntensity: 0.4 });
    box(wall, width, height, 1.4, mid, height / 2, FRONT - 0.7);
    box(trim, width + 0.06, 0.2, 0.26, mid, height - 0.35, FRONT + 0.1);
    box(standard('#8b8478', 0.9), width, 0.5, 0.05, mid, 0.25, FRONT + 0.025);
    const dx = mid + doorSide * (width / 2 - 0.95),
      wx = mid - doorSide * 0.75;
    box(trim, 1.24, 2.62, 0.08, dx, 1.31, FRONT + 0.04);
    box(standard(door, 0.45), 0.94, 2.1, 0.05, dx, 1.07, FRONT + 0.08);
    box(panes[0], 0.94, 0.26, 0.04, dx, 2.34, FRONT + 0.075);
    sash(wx, 1.65, 1.3, 1.6);
    for (let y = 4.25; y < height - 1.2; y += 2.75) for (const k of [-1, 1]) sash(mid + k * width * 0.24, y, 0.95, 1.55);
  };
  const side = HALL.width / 2 + 0.22;
  house(side, 5, 7.1, '#a89078', '#39505a', 1);
  house(side + 5.02, 5.2, 7.9, '#8b9486', '#6d4038', -1);
  house(side + 10.24, 5.4, 7.2, '#b3a994', '#3e4a3c', 1);
  house(-side - 5, 5, 7.6, '#98a19b', '#7a3f35', -1);
  house(-side - 10.22, 5.2, 7, '#ae957e', '#34463f', 1);
  house(-side - 15.64, 5.4, 7.8, '#a2988a', '#39505a', -1);

  // olive trees in pots beside the door, and planters under the windows
  const clay = standard('#a4694a', 0.85),
    bark = standard('#6c5a45', 0.95),
    planter = standard('#2f4037', 0.7),
    leaves = new THREE.InstancedMesh(sprig(), standard('#ffffff', 0.85, { side: THREE.DoubleSide }), 1240);
  leaves.castShadow = leaves.receiveShadow = true;
  leaves.frustumCulled = false;
  ground.add(leaves);
  let n = 0;
  const leaf = (x: number, y: number, z: number, size: number) => {
    leaves.setColorAt(n, color(['#6f8560', '#8b9c7c', '#5b7050', '#a3b08d'][n % 4]));
    leaves.setMatrixAt(
      n++,
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 6, random() * 6, random() * 6)),
        new THREE.Vector3().setScalar(size),
      ),
    );
  };
  const solid = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    ground.add(m);
  };
  for (const s of [-1, 1]) {
    const x = s * 0.98,
      z = STREET + 0.62;
    solid(new THREE.CylinderGeometry(0.25, 0.18, 0.46, 32), clay, x, 0.2, z);
    solid(new THREE.CylinderGeometry(0.02, 0.032, 1, 10), bark, x, 0.9, z);
    for (let i = 0; i < 320; i++) {
      const a = random() * 6.283,
        b = Math.acos(random() * 2 - 1),
        r = 0.38 * Math.cbrt(random());
      leaf(
        x + Math.sin(b) * Math.cos(a) * r,
        1.62 + Math.cos(b) * r * 1.2,
        z + Math.sin(b) * Math.sin(a) * r,
        0.07 + random() * 0.06,
      );
    }
    solid(new THREE.BoxGeometry(1.9, 0.34, 0.3), planter, s * 2.5, 0.14, STREET + 0.42);
    for (let i = 0; i < 300; i++)
      leaf(
        s * 2.5 + (random() - 0.5) * 1.8,
        0.34 + random() * 0.2,
        STREET + 0.42 + (random() - 0.5) * 0.24,
        0.05 + random() * 0.05,
      );
  }

  const fading = [paving, stone, road];
  return {
    ground,
    houses,
    /** 0 is the whole street, 1 is only the restaurant, open like a doll's house. */
    open(o: number) {
      houses.position.y = -8.6 * o;
      houses.visible = o < 0.995;
      ground.visible = o < 0.995;
      leaves.visible = o < 0.5;
      ground.children.forEach((c) => {
        if ((c as THREE.Mesh).castShadow) c.visible = o < 0.5;
      });
      fading.forEach((m) => {
        m.transparent = o > 0.001;
        m.opacity = 1 - o;
      });
    },
    dusk(d: number) {
      lit.forEach((m) => {
        m.emissiveIntensity = d * m.userData.glow;
      });
    },
  };
}
