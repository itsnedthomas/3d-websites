import * as THREE from 'three';

export const color = (c: THREE.ColorRepresentation) => new THREE.Color(c);
export const standard = (c: THREE.ColorRepresentation, roughness = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: c, roughness, envMapIntensity: 0.7, ...extra });

/** The same "random" every time, so the room looks identical on every visit. */
let seed = 7;
export const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const reseed = (n: number) => {
  seed = n;
};

export function drawTexture(
  width: number,
  height: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat?: [number, number],
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  return texture;
}

export const planks = (base: string, count: number, repeat: [number, number], upright = false) =>
  drawTexture(
    1024,
    1024,
    (g, w) => {
      const size = w / count;
      for (let i = 0; i < count; i++) {
        g.fillStyle = color(base)
          .multiplyScalar(0.88 + random() * 0.22)
          .getStyle();
        if (upright) g.fillRect(i * size, 0, size, w);
        else g.fillRect(0, i * size, w, size);
        g.strokeStyle = 'rgba(50,30,14,.10)';
        for (let k = 0; k < 22; k++) {
          const at = (i + random()) * size,
            bend = () => at + random() * 8 - 4;
          g.lineWidth = 0.5 + random() * 1.6;
          g.beginPath();
          if (upright) {
            g.moveTo(at, 0);
            g.bezierCurveTo(bend(), 340, bend(), 680, at, w);
          } else {
            g.moveTo(0, at);
            g.bezierCurveTo(340, bend(), 680, bend(), w, at);
          }
          g.stroke();
        }
        g.fillStyle = 'rgba(35,20,10,.5)';
        if (upright) g.fillRect(i * size, 0, 2, w);
        else g.fillRect(0, i * size, w, 2);
      }
    },
    repeat,
  );

export const herringbone = () =>
  drawTexture(
    2048,
    2048,
    (g, w) => {
      g.fillStyle = '#5b412a';
      g.fillRect(0, 0, w, w);
      g.translate(w / 2, w / 2);
      g.rotate(Math.PI / 4);
      const long = 290,
        wide = 58;
      const plank = (x: number, y: number, pw: number, ph: number) => {
        const c = color('#b69a7a').multiplyScalar(0.86 + random() * 0.24);
        c.offsetHSL((random() - 0.5) * 0.014, (random() - 0.5) * 0.05, 0);
        g.fillStyle = c.getStyle();
        g.fillRect(x + 1, y + 1, pw - 2, ph - 2);
        g.strokeStyle = 'rgba(70,42,20,.13)';
        g.lineWidth = 1;
        for (let k = 0; k < 6; k++) {
          g.beginPath();
          if (pw > ph) {
            const Y = y + random() * ph;
            g.moveTo(x, Y);
            g.lineTo(x + pw, Y + random() * 4 - 2);
          } else {
            const X = x + random() * pw;
            g.moveTo(X, y);
            g.lineTo(X + random() * 4 - 2, y + ph);
          }
          g.stroke();
        }
      };
      for (let r = -40; r < 40; r++)
        for (let c = -7; c < 8; c++) {
          const x = r * wide + c * long,
            y = r * wide - c * long;
          plank(x, y, long, wide);
          plank(x + long, y - long + wide, wide, long);
        }
    },
    [3.2, 4.9],
  );
