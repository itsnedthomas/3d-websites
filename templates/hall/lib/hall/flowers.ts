import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function petal(width: number, height: number, curl: number, cup: number) {
  const g = new THREE.PlaneGeometry(1, 1, 3, 3),
    p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 2,
      y = p.getY(i) + 0.5,
      s = Math.sin(Math.min(1, y * 0.86 + 0.14) * Math.PI * 0.72);
    p.setXYZ(i, x * width * 0.5 * s, y * height, cup * x * x * width * 0.5 * s + curl * y * y * height);
  }
  return g;
}
export function rose() {
  const petals: THREE.BufferGeometry[] = [];
  for (const [count, radius, w, h, tilt, curl] of [
    [3, 0.05, 0.5, 0.62, 0.1, -0.1],
    [5, 0.12, 0.62, 0.66, 0.34, 0.05],
    [6, 0.18, 0.74, 0.7, 0.72, 0.18],
    [7, 0.2, 0.82, 0.74, 1.08, 0.28],
  ])
    for (let i = 0; i < count; i++)
      petals.push(
        petal(w, h, curl, -0.55)
          .rotateX(tilt)
          .translate(0, 0, radius)
          .rotateY((i / count) * Math.PI * 2 + radius * 20),
      );
  const g = mergeGeometries(petals);
  g.computeVertexNormals();
  return g;
}
export function sprig() {
  const g = mergeGeometries(
    Array.from({ length: 5 }, (_, i) =>
      petal(0.34, 0.95, 0.35, 0.3)
        .rotateX(0.75 + (i % 2) * 0.35)
        .rotateY(i * 1.257),
    ),
  );
  g.computeVertexNormals();
  return g;
}
export function roundCloth(radius: number, height: number) {
  const profile = [
    [0, height],
    [radius, height],
    [radius + 0.012, height - 0.012],
    ...Array.from({ length: 9 }, (_, i) => [radius + 0.012, height - 0.012 - ((i + 1) / 9) * (height - 0.03)]),
  ];
  const g = new THREE.LatheGeometry(
      profile.map((p) => new THREE.Vector2(p[0], p[1])),
      96,
    ),
    p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const k = THREE.MathUtils.clamp((height - 0.03 - p.getY(i)) / height, 0, 1),
      a = Math.atan2(p.getZ(i), p.getX(i)),
      f = 1 + k * (0.045 * Math.sin(a * 17) + 0.03 * Math.sin(a * 7 + 1) + 0.03);
    p.setX(i, p.getX(i) * f);
    p.setZ(i, p.getZ(i) * f);
  }
  g.computeVertexNormals();
  return g;
}
export function longCloth(w: number, d: number, h: number) {
  const N = 220,
    around = 2 * (w + d),
    ring = Array.from({ length: N }, (_, i) => {
      const s = (i / N) * around;
      if (s < w) return [-w / 2 + s, d / 2];
      if (s < w + d) return [w / 2, d / 2 - (s - w)];
      if (s < 2 * w + d) return [w / 2 - (s - w - d), -d / 2];
      return [-w / 2, -d / 2 + (s - 2 * w - d)];
    });
  const position: number[] = [],
    index: number[] = [];
  for (let j = 0; j <= 6; j++)
    ring.forEach(([x, z], i) => {
      const k = j / 6,
        f = k * (0.028 * Math.sin(i * 1.1) + 0.015 * Math.sin(i * 0.37));
      position.push(
        x + (Math.abs(x) > w / 2 - 0.01 ? Math.sign(x) * f : 0),
        h - k * (h - 0.02),
        z + (Math.abs(z) > d / 2 - 0.01 ? Math.sign(z) * f : 0),
      );
    });
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < N; i++) {
      const a = j * N + i,
        b = j * N + ((i + 1) % N);
      index.push(a, a + N, b, b, a + N, b + N);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const top = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, h, 0);
  top.deleteAttribute('uv');
  return mergeGeometries([g.toNonIndexed(), top.toNonIndexed()]);
}
