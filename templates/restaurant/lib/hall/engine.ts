import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Dining } from './arrangement';
import { loadFurniture } from './furniture';
import { companions, EYE, HALL, KITCHEN, SEATS, seatOf, TABLES } from './layouts';
import { loadPeople, type Rig } from './people';
import { buildRoom } from './room';
import { buildStreet } from './street';
import type { LightKind, LoadAsset } from './types';

const { clamp, lerp } = THREE.MathUtils;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** The street under an evening sky. */
const NIGHT = new THREE.Color('#22313b'),
  DAY = new THREE.Color('#e6e1d5');
/** One stop for each part of the page. The last one is the open room, where you pick a table. */
export const STOPS = 5;
const smooth = (from: number, to: number, x: number) => THREE.MathUtils.smootherstep(x, from, to);

const MOOD = {
  lunch: { back: '#e6e1d5', fill: 1.5, reflections: 0.5, sun: 6, lamps: 0, kitchen: 5, exposure: 1, dusk: 0, glow: 0.12 },
  evening: {
    back: '#171c18',
    fill: 0.34,
    reflections: 0.16,
    sun: 0,
    lamps: 7.5,
    kitchen: 6,
    exposure: 1.15,
    dusk: 1,
    glow: 0.2,
  },
};
type Mood = Omit<(typeof MOOD)['lunch'], 'back'>;
/** From across the open side, a little towards the street, so both the windows and the kitchen show. */
const VIEW = { from: v3(14.6, 10.8, 8.2), at: v3(0, 0.2, 0.2) };
/** On a phone held upright, the room runs up the screen instead of across it. */
const PHONE = v3(6, 34, 25);

export interface HallOptions {
  element: HTMLElement;
  load: LoadAsset;
  light: LightKind;
  party: number;
  /** The number badge for each table. The engine keeps them above the tables. */
  labels(): (HTMLElement | null)[];
  onTable(table: number | null): void;
  /** Where on the page you are when it opens, from 0 to STOPS. */
  at: number;
  /** The open room, where you pick a table, has just started or finished. */
  onRoom(open: boolean, light: LightKind): void;
}
export type Hall = Awaited<ReturnType<typeof createHall>>;

export async function createHall(options: HallOptions) {
  const { element, load } = options,
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.clippingPlanes = [new THREE.Plane(v3(0, 1, 0), 0.15)];
  const canvas = renderer.domElement;
  element.append(canvas);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  const back = new THREE.Color(MOOD[options.light].back);
  scene.background = back;
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 120),
    orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, {
    enableDamping: true,
    dampingFactor: 0.06,
    minDistance: 7,
    maxDistance: 44,
    minPolarAngle: 0.2,
    maxPolarAngle: 1.3,
    /* the open side only: from anywhere else you would be looking at the back of a wall */ minAzimuthAngle: 0.2,
    maxAzimuthAngle: 2.3,
    enablePan: false,
    /* the wheel scrolls the page */ enableZoom: false,
    enabled: false,
  });
  canvas.style.touchAction = 'pan-y';

  // light
  const fill = new THREE.HemisphereLight('#fff7ea', '#d6c3a6', 1),
    sun = new THREE.DirectionalLight('#ffecd2', 6);
  sun.position.set(-7, 9, 17);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  sun.shadow.autoUpdate = false;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 40 });
  scene.add(fill, sun);
  // these sit among the hanging lamps, so the light always has a lamp to come from
  const lamps = [4.2, 1.2, -1.8].map((z) => {
    const l = new THREE.PointLight('#ffd9a8', 0, 9, 1.6);
    l.position.set(-0.4, 1.95, z);
    scene.add(l);
    return l;
  });
  const stove = new THREE.PointLight('#ffe9c8', 0, 7, 1.6);
  stove.position.set(-1.1, 1.85, KITCHEN + 0.9);
  scene.add(stove);

  const porch = new THREE.PointLight('#ffcf94', 0, 7, 1.7);
  porch.position.set(0, 2.5, HALL.length / 2 + 1.1);
  scene.add(porch);

  const room = buildRoom(scene),
    street = buildStreet(scene),
    [people, parts] = await Promise.all([loadPeople(load), loadFurniture(load)]),
    rigs = new Map<string, Rig>();
  const dining = new Dining({ parts, people, rigs, brass: room.brass });
  scene.add(dining.group);

  // picture finish: soft contact shadows, a little glow
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })),
    contact = new GTAOPass(scene, camera, 4, 4),
    glow = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.55, 0.92);
  contact.blendIntensity = 0.75;
  contact.updateGtaoMaterial({ radius: 0.32, distanceExponent: 1.4, thickness: 1, scale: 1.15, samples: 8 });
  // see-through things must not cast contact shadows
  Object.assign(contact, {
    _overrideVisibility(this: { _visibilityCache: THREE.Object3D[] }) {
      scene.traverseVisible((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (m && !Array.isArray(m) && (m.transparent || !m.visible || o === room.shade)) this._visibilityCache.push(o);
      });
      this._visibilityCache.forEach((o) => {
        o.visible = false;
      });
    },
  });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(contact);
  composer.addPass(glow);
  composer.addPass(new OutputPass());

  let light = options.light,
    party = options.party,
    seated = -1,
    time = 0,
    ticks = 0,
    alive = true,
    raf = 0;
  let look = { yaw: 0, pitch: 0 },
    ratio = Math.min(devicePixelRatio, 1.25),
    slow = 0;
  let flight: null | {
    t: number;
    seconds: number;
    from: THREE.Vector3;
    to: THREE.Vector3;
    turnFrom: THREE.Quaternion;
    turnTo: THREE.Quaternion;
    lensFrom: number;
    lensTo: number;
    lift: number;
    cross?: () => void;
    done?: () => void;
  } = null;
  const mood: Mood = { ...MOOD[light] };
  // the walk: `goal` is where the page is scrolled to, `walk` follows it
  let walking = options.at < STOPS,
    goal = options.at,
    walk = options.at,
    opened = options.at >= STOPS ? 1 : 0,
    near = -9;
  const blend = { t: 1, seconds: 1, from: v3(0, 0, 0), turn: new THREE.Quaternion(), lens: 30 };
  const wide = () => (camera.aspect < 1 ? 1.75 : camera.aspect < 1.4 ? 1.2 : 1);
  const overview = () =>
    camera.aspect < 0.8 ? PHONE.clone() : VIEW.at.clone().add(VIEW.from.clone().sub(VIEW.at).multiplyScalar(wide()));
  const facing = (from: THREE.Vector3, at: THREE.Vector3) => {
    const o = new THREE.PerspectiveCamera();
    o.position.copy(from);
    o.lookAt(at);
    return o.quaternion.clone();
  };
  function fly(
    to: THREE.Vector3,
    turnTo: THREE.Quaternion,
    lensTo: number,
    seconds: number,
    more: { lift?: number; cross?: () => void; done?: () => void } = {},
  ) {
    orbit.enabled = false;
    flight = {
      t: 0,
      seconds: calm ? 0.4 : seconds,
      from: camera.position.clone(),
      to,
      turnFrom: camera.quaternion.clone(),
      turnTo,
      lensFrom: camera.fov,
      lensTo,
      lift: more.lift ?? 0,
      cross: more.cross,
      done: more.done,
    };
  }
  interface Key {
    at: number;
    from: THREE.Vector3;
    look: THREE.Vector3;
    lens: number;
  }
  /** The camera's route. Whole numbers are the places the page rests. */
  function route(): Key[] {
    const tall = camera.aspect < 0.8,
      half = Math.tan(THREE.MathUtils.degToRad(17)),
      away = Math.max(12.6, (tall ? 6.6 : 9.4) / (2 * half * camera.aspect)),
      eye = 2.9 + (away - 12.6) * 0.07,
      lens = tall ? 70 : camera.aspect < 1.3 ? 60 : 50,
      k = (at: number, from: number[], look: number[], fov: number): Key => ({
        at,
        from: v3(from[0], from[1], from[2]),
        look: v3(look[0], look[1], look[2]),
        lens: fov,
      });
    const top = overview();
    return [
      k(0, [0, eye, 7 + away], [0, eye, 7], 34),
      k(0.45, [0, 1.66, 9.7], [0, 1.6, 4], 44),
      k(0.62, [-0.02, 1.62, 7.2], [-0.35, 1.5, 1], lens),
      k(1, [-0.92, 1.62, 5.7], tall ? [-1.3, 1.2, -2] : [-1.35, 1.25, -2], lens),
      k(2, tall ? [-1.25, 1.95, 2.3] : [-0.95, 1.72, 2.35], tall ? [-2.5, 0.2, 1.0] : [-1.72, 0.76, 0.75], lens),
      k(2.5, [-1.05, 1.6, 0.6], [-1.05, 1.3, -4], lens),
      k(3, [-0.95, 1.58, -1.5], tall ? [-0.9, 1.2, -6] : [-1.35, 1.32, -6], lens),
      k(3.55, [-1.05, 1.62, 3.4], [-0.8, 1.45, -4], lens),
      k(3.72, [-0.04, 1.62, 7.3], [-0.3, 1.5, 0], lens),
      k(4, [0, eye, 7 + away * 1.02], [0, eye, 7], 34),
      k(4.5, [top.x * 0.62, 7 + top.y * 0.12, Math.max(17, top.z)], [0, 1.4, 3], 34),
      k(5, [top.x, top.y, top.z], [VIEW.at.x, VIEW.at.y, VIEW.at.z], 30),
    ];
  }
  let keys: Key[] = [];
  const spotFrom = v3(0, 0, 0),
    spotLook = v3(0, 0, 0),
    dummy = new THREE.PerspectiveCamera();
  /** Smooth between keys, coming to rest at every whole number. */
  function follow(p: number) {
    const i = clamp(keys.findIndex((x) => x.at > p) - 1, 0, keys.length - 2),
      n = p >= STOPS ? keys.length - 2 : i,
      a = keys[n],
      b = keys[n + 1],
      span = b.at - a.at,
      t = clamp((p - a.at) / span, 0, 1);
    const slope = (j: number, get: (x: Key) => number) =>
      Number.isInteger(keys[j].at) ? 0 : (get(keys[j + 1]) - get(keys[j - 1])) / (keys[j + 1].at - keys[j - 1].at);
    const mix = (get: (x: Key) => number) => {
      const t2 = t * t,
        t3 = t2 * t;
      return (
        (2 * t3 - 3 * t2 + 1) * get(a) +
        (t3 - 2 * t2 + t) * span * slope(n, get) +
        (3 * t2 - 2 * t3) * get(b) +
        (t3 - t2) * span * slope(n + 1, get)
      );
    };
    spotFrom.set(
      mix((x) => x.from.x),
      mix((x) => x.from.y),
      mix((x) => x.from.z),
    );
    spotLook.set(
      mix((x) => x.look.x),
      mix((x) => x.look.y),
      mix((x) => x.look.z),
    );
    dummy.position.copy(spotFrom);
    dummy.lookAt(spotLook);
    return mix((x) => x.lens);
  }
  const duskAt = (p: number) => smooth(2.05, 2.95, p);
  /** Takes the roof, the right-hand wall and the street away, from 0 to 1. */
  function unroof(o: number) {
    room.lid.position.y = o * 15;
    room.near.position.y = -o * 3.6;
    room.lid.visible = room.near.visible = o < 0.995;
    street.open(o);
  }
  function indoors(on: boolean, eye: THREE.Vector3 | null) {
    opened = on ? 0 : 1;
    unroof(opened);
    dining.detail(eye);
  }
  const home = (seconds: number, cross?: () => void) => {
    const p = overview();
    fly(p, facing(p, VIEW.at), 30, seconds, {
      cross,
      done: () => {
        orbit.target.copy(VIEW.at);
        orbit.enabled = true;
      },
    });
  };

  function sit(i: number) {
    if (i < 0 || i === seated) return;
    if (walking) {
      walking = false;
      light = duskAt(walk) > 0.5 ? 'evening' : 'lunch';
      goal = walk = STOPS;
      room.door(0);
      options.onRoom(true, light);
    }
    const s = SEATS[i],
      hop = seated >= 0,
      ahead = Math.cos(s.angle);
    seated = i;
    // look past the person opposite, into the middle of the room
    const eye = v3(s.x - (Math.abs(s.x) < 1 ? 0.1 : 0), EYE, s.z),
      central = Math.abs(s.x) < 1,
      aim = v3(central ? s.x - 1.5 : s.x * 0.25, 1.02, s.z + ahead * 5),
      d = aim.sub(eye);
    look = { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
    fly(
      eye,
      new THREE.Quaternion().setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ')),
      wide() > 1.3 ? 74 : 58,
      hop ? 1.7 : 2.3,
      {
        lift: hop ? 0.45 : 0,
        cross: () => {
          resize();
          indoors(true, eye);
          dining.company(i, party);
        },
      },
    );
    canvas.style.touchAction = 'none';
    options.onTable(s.table);
  }
  function stand() {
    if (seated < 0) return;
    seated = -1;
    canvas.style.touchAction = 'pan-y';
    options.onTable(null);
    home(2, () => {
      resize();
      indoors(false, null);
      dining.company(-1, party);
    });
  }
  /** Sits you at a table, on the side that looks down the length of the room. */
  function sitAt(table: number) {
    const t = TABLES[table];
    if (seated >= 0 && SEATS[seated].table === table) return;
    sit(seatOf(table, t.z > 0 ? (t.seats === 4 ? 3 : 1) : t.seats === 4 ? 1 : 0));
  }
  const otherSide = () => {
    if (seated >= 0) sit(companions(seated)[0]);
  };
  /** Tells the camera how far down the page you are. `leap` goes straight there instead of walking past everything. */
  function scrollTo(p: number, leap = false) {
    goal = clamp(p, 0, STOPS);
    if (!walking && goal > STOPS - 0.06) return;
    if (!walking || leap) {
      if (seated >= 0) {
        seated = -1;
        canvas.style.touchAction = 'pan-y';
        options.onTable(null);
        dining.company(-1, party);
      }
      flight = null;
      orbit.enabled = false;
      if (!walking) {
        walking = true;
        resize();
        options.onRoom(false, light);
      }
      hover = -1;
      canvas.style.cursor = 'default';
      blend.from.copy(camera.position);
      blend.turn.copy(camera.quaternion);
      blend.lens = camera.fov;
      blend.t = 0;
      blend.seconds = calm ? 0.01 : leap ? 1.7 : 0.7;
      walk = leap ? goal : STOPS;
    }
  }
  function setLight(next: LightKind) {
    light = next;
  }
  function setParty(next: number) {
    party = next;
    dining.company(seated, party);
  }

  // pointing and clicking
  const ray = new THREE.Raycaster(),
    pointer = new THREE.Vector2();
  let hover = -1;
  let press: null | { x: number; y: number; yaw: number; pitch: number } = null;
  const pickAt = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects([dining.targets, dining.tops], false)[0];
    return hit
      ? {
          seat: hit.object === dining.targets ? hit.instanceId! : -1,
          table: hit.object === dining.targets ? SEATS[hit.instanceId!].table : hit.instanceId!,
        }
      : null;
  };
  const onDown = (e: PointerEvent) => {
    if (walking) return;
    press = { x: e.clientX, y: e.clientY, ...look };
  };
  const onUp = (e: PointerEvent) => {
    if (press && e.target === canvas && !flight && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) {
      const p = pickAt(e);
      if (p && seated < 0) {
        if (p.seat >= 0) sit(p.seat);
        else sitAt(p.table);
      }
    }
    press = null;
  };
  const onMove = (e: PointerEvent) => {
    if (seated >= 0) {
      canvas.style.cursor = 'grab';
      if (press && !flight) {
        look.yaw = press.yaw + (e.clientX - press.x) * 0.003;
        look.pitch = clamp(press.pitch + (e.clientY - press.y) * 0.003, -0.8, 0.8);
      }
      return;
    }
    if (walking) canvas.style.cursor = 'default';
    if (press || flight || walking) return;
    const p = pickAt(e);
    canvas.style.cursor = p ? 'pointer' : 'grab';
    hover = p ? p.table : -1;
  };
  const onLeave = () => {
    hover = -1;
  };
  canvas.addEventListener('pointerdown', onDown);
  addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  function resize() {
    const w = element.clientWidth || 1,
      h = element.clientHeight || 1;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    /* from far away soft effects look the same at half size, and cost a quarter */ const soft =
      seated >= 0 || walking ? 0.8 : 0.5;
    contact.setSize(w * ratio * soft, h * ratio * soft);
    glow.setSize((w * ratio) / 2, (h * ratio) / 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    keys = route();
  }
  let shape = 0;
  const observer = new ResizeObserver(() => {
    resize();
    // a turned phone or a very different window needs the room framed again
    if (shape && !walking && seated < 0 && Math.abs(camera.aspect / shape - 1) > 0.15) {
      flight = null;
      home(0.8);
    }
    shape = camera.aspect;
  });
  observer.observe(element);

  /** Keeps the near and far limits tight around the room, so nothing far away flickers. */
  function fitDepth() {
    if (walking || opened < 1) {
      const outside = camera.position.z > HALL.length / 2 + 1 || camera.position.y > HALL.height;
      camera.near = outside ? 0.6 : 0.08;
      camera.far = 110;
      camera.updateProjectionMatrix();
      return;
    }
    const dx = Math.max(Math.abs(camera.position.x) - HALL.width / 2 - 0.5, 0),
      dy = Math.max(camera.position.y - HALL.height - 0.2, 0),
      dz = Math.max(Math.abs(camera.position.z) - HALL.length / 2 - 0.5, 0),
      gap = Math.hypot(dx, dy, dz);
    camera.near = Math.max(0.08, gap * 0.8);
    camera.far = gap + 46;
    camera.updateProjectionMatrix();
  }
  function paint() {
    fill.intensity = mood.fill;
    scene.environmentIntensity = mood.reflections;
    sun.intensity = mood.sun;
    lamps.forEach((l) => {
      l.intensity = mood.lamps;
    });
    stove.intensity = mood.kitchen;
    porch.intensity = mood.dusk * 9 * (1 - opened);
    street.dusk(mood.dusk);
    renderer.toneMappingExposure = mood.exposure;
    glow.strength = mood.glow;
    room.set(mood.dusk);
  }
  const spot = v3(0, 0, 0),
    sky = new THREE.Color();
  function placeLabels() {
    const w = element.clientWidth,
      h = element.clientHeight,
      show = seated < 0 && !flight && !walking;
    options.labels().forEach((el, i) => {
      if (!el) return;
      el.classList.toggle('shown', show);
      el.classList.toggle('hover', i === hover);
      if (seated >= 0) return;
      spot.set(TABLES[i].x, 1.5, TABLES[i].z).project(camera);
      el.style.transform = `translate(${((spot.x + 1) / 2) * w}px, ${((1 - spot.y) / 2) * h}px) translate(-50%, -50%)`;
    });
  }
  function step(dt: number) {
    time += dt;
    rigs.forEach((r) => r.tick(dt));
    walk += (goal - walk) * (calm ? 1 : 1 - Math.exp(-dt * 4.2));
    if (Math.abs(goal - walk) < 0.0004) walk = goal;
    const d = duskAt(walk),
      ease = 1 - Math.exp(-dt * (walking ? 7 : 2.6));
    if (walking) back.lerp(sky.copy(DAY).lerp(NIGHT, d), ease);
    else back.lerp(sky.set(MOOD[light].back), ease);
    for (const k of Object.keys(mood) as (keyof Mood)[])
      mood[k] += ((walking ? lerp(MOOD.lunch[k], MOOD.evening[k], d) : MOOD[light][k]) - mood[k]) * ease;
    paint();
    if (mood.sun > 0.05 && ++ticks % 2 === 0) sun.shadow.needsUpdate = true;
    if (walking) {
      const lens = follow(walk),
        want = smooth(4.03, 4.5, walk);
      opened += (want - opened) * (calm ? 1 : 1 - Math.exp(-dt * 9));
      if (Math.abs(want - opened) < 0.002) opened = want;
      unroof(opened);
      room.door(smooth(0.28, 0.5, walk) * (1 - smooth(3.82, 3.98, walk)));
      blend.t = Math.min(1, blend.t + dt / blend.seconds);
      const e = inOut(blend.t);
      camera.position.lerpVectors(blend.from, spotFrom, e);
      camera.quaternion.slerpQuaternions(blend.turn, dummy.quaternion, e);
      camera.fov = lerp(blend.lens, lens, e);
      const inside = walk > 0.5 && walk < 3.8;
      if (inside ? near < -8 || Math.abs(camera.position.z - near) > 0.7 : near > -8) {
        near = inside ? camera.position.z : -9;
        dining.detail(inside ? camera.position : null);
      }
      if (goal >= STOPS && walk > STOPS - 0.004 && blend.t >= 1) {
        walking = false;
        walk = STOPS;
        opened = 1;
        unroof(1);
        room.door(0);
        light = 'evening';
        resize();
        orbit.target.copy(VIEW.at);
        orbit.enabled = true;
        options.onRoom(true, light);
      }
    } else if (flight) {
      const f = flight;
      f.t += dt / f.seconds;
      const e = inOut(Math.min(1, f.t));
      camera.position.lerpVectors(f.from, f.to, e);
      camera.position.y += Math.sin(e * Math.PI) * f.lift;
      camera.quaternion.slerpQuaternions(f.turnFrom, f.turnTo, e);
      camera.fov = lerp(f.lensFrom, f.lensTo, e);
      const p = camera.position,
        inside = p.x < HALL.width / 2 - 0.4 && p.y < HALL.height - 0.5 && p.z < HALL.length / 2 - 0.5;
      if (f.cross && (e > 0.97 || (seated >= 0 ? inside : !inside || p.y > HALL.height - 0.7))) {
        f.cross();
        f.cross = undefined;
      }
      if (f.t >= 1) {
        flight = null;
        f.cross?.();
        f.done?.();
      }
    } else if (seated >= 0)
      camera.quaternion.setFromEuler(
        new THREE.Euler(
          look.pitch + (calm ? 0 : Math.sin(time * 0.7) * 0.003),
          look.yaw + (calm ? 0 : Math.sin(time * 0.43) * 0.004),
          0,
          'YXZ',
        ),
      );
    else orbit.update(dt);
    fitDepth();
    composer.render(dt);
    placeLabels();
  }

  // draw it once from inside and once from outside behind the loading screen, so the first click is as smooth as the tenth
  resize();
  camera.position.copy(overview());
  camera.lookAt(VIEW.at);
  indoors(true, v3(0, 1, 0));
  paint();
  dining.group.traverse((o) => {
    o.visible = true;
  });
  renderer.compile(scene, camera);
  sun.shadow.needsUpdate = true;
  composer.render(0);
  indoors(false, null);
  dining.company(-1, party);
  composer.render(0);
  street.open(0.5);
  composer.render(0);
  if (walking) {
    const d = duskAt(walk);
    for (const k of Object.keys(mood) as (keyof Mood)[]) mood[k] = lerp(MOOD.lunch[k], MOOD.evening[k], d);
    back.copy(DAY).lerp(NIGHT, d);
    opened = smooth(4.03, 4.5, walk);
    unroof(opened);
    // arrive from a little further down the street
    const lens = follow(walk);
    blend.from.copy(spotFrom).add(v3(0, 0, walk < 0.3 && !calm ? 3.2 : 0));
    blend.turn.copy(dummy.quaternion);
    blend.lens = lens;
    blend.t = 0;
    blend.seconds = calm ? 0.01 : 2.6;
    camera.position.copy(blend.from);
    camera.quaternion.copy(blend.turn);
  } else {
    camera.position
      .copy(overview())
      .multiplyScalar(1.22)
      .setY(overview().y * 0.75);
    camera.lookAt(VIEW.at);
    home(calm ? 0.1 : 2.8);
    options.onRoom(true, light);
  }

  let last = performance.now(),
    counted = last,
    frames = 0,
    longest = 0;
  const stats = { fps: 0, longest: 0 };
  function loop(now: number) {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const gap = now - last;
    last = now;
    longest = Math.max(longest, gap);
    step(Math.min(0.05, gap / 1000));
    frames++;
    if (now - counted > 1000) {
      stats.fps = Math.round((frames * 1000) / (now - counted));
      stats.longest = Math.round(longest);
      longest = 0;
      frames = 0;
      counted = now;
      if (stats.fps < 45 && ratio > 1 && ++slow > 2) {
        ratio = Math.max(1, ratio - 0.25);
        slow = 0;
        resize();
      }
    }
  }
  raf = requestAnimationFrame(loop);

  return {
    scrollTo,
    /** Where the camera has got to, from 0 to STOPS. */
    where: () => walk,
    setLight,
    setParty,
    sitAt,
    otherSide,
    stand,
    stats,
    busy: () =>
      !!flight || (walking ? Math.abs(goal - walk) > 0.004 || blend.t < 1 : Math.abs(mood.dusk - MOOD[light].dusk) > 0.02),
    resize,
    /** For checks: draws exact moments instead of real time. */
    freeze: () => {
      cancelAnimationFrame(raf);
      alive = false;
    },
    advance: (dt: number) => step(dt),
    ratio: () => ratio,
    setRatio: (r: number) => {
      ratio = r;
      resize();
    },
    parts: { contact, glow, sun, renderer, dining, camera, orbit },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      removeEventListener('pointerup', onUp);
      orbit.dispose();
      composer.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
