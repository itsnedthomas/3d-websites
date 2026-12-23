import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Arrangement } from './arrangement';
import { loadFurniture } from './furniture';
import { DANCE, EYE, FOCUS, FRONT, HALL } from './layouts';
import { loadPeople, type Rig } from './people';
import { buildRoom } from './room';
import type { EventKind, Facts, LoadAsset, SeatInfo } from './types';
import { EVENTS } from './types';

const { clamp, lerp } = THREE.MathUtils;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const MOOD = {
  wedding: {
    back: '#ebe2d3',
    fill: 1.25,
    reflections: 0.5,
    sun: 6,
    screen: 0,
    key: 0,
    exposure: 0.86,
    curtain: 0.42,
    down: 0,
    slide: 0,
    night: 0,
    glow: 0.16,
    sky: 1,
  },
  cinema: {
    back: '#0f0d10',
    fill: 0.16,
    reflections: 0.05,
    sun: 0,
    screen: 110,
    key: 0,
    exposure: 1.22,
    curtain: 1.66,
    down: 1,
    slide: 0,
    night: 1,
    glow: 0.34,
    sky: 0.02,
  },
  conference: {
    back: '#e6e3da',
    fill: 1.25,
    reflections: 0.55,
    sun: 3,
    screen: 7,
    key: 45,
    exposure: 0.86,
    curtain: 0.42,
    down: 1,
    slide: 1,
    night: 0,
    glow: 0.1,
    sky: 0.9,
  },
};
type Mood = Omit<(typeof MOOD)['wedding'], 'back'>;
const VIEW: Record<EventKind, { from: THREE.Vector3; at: THREE.Vector3 }> = {
  wedding: { from: v3(16.6, 14.6, 24.2), at: v3(-0.2, -0.5, -0.6) },
  cinema: { from: v3(14.6, 13.2, 23), at: v3(-0.2, 0.2, -1.6) },
  conference: { from: v3(16.2, 13.6, 21.6), at: v3(-0.2, -0.3, -2.4) },
};

export interface HallOptions {
  element: HTMLElement;
  load: LoadAsset;
  event: EventKind;
  guests: number;
  onHover(seat: SeatInfo | null, x: number, y: number): void;
  onSeat(seat: SeatInfo | null): void;
  onFacts(facts: Facts): void;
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
  const back = new THREE.Color(MOOD[options.event].back);
  scene.background = back;
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 120),
    orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, {
    enableDamping: true,
    dampingFactor: 0.06,
    minDistance: 9,
    maxDistance: 48,
    minPolarAngle: 0.25,
    maxPolarAngle: 1.36,
    enablePan: false,
    autoRotateSpeed: 0.35,
  });
  // the walls at +X and +Z are hidden while you look in, so stay on that side of the room
  orbit.minAzimuthAngle = -0.2;
  orbit.maxAzimuthAngle = 1.7;

  // light
  const fill = new THREE.HemisphereLight('#fff7ea', '#d6c3a6', 1),
    sun = new THREE.DirectionalLight('#ffecd2', 6);
  sun.position.set(-20, 15, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  sun.shadow.autoUpdate = false;
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 14, bottom: -14, near: 1, far: 60 });
  scene.add(fill, sun);
  const fromScreen = new THREE.SpotLight('#ffcfae', 0, 34, 1.35, 1, 1.15);
  fromScreen.position.set(0, 4.4, FRONT + 0.6);
  fromScreen.target.position.set(0, 0.6, 5);
  scene.add(fromScreen, fromScreen.target);
  const key = new THREE.SpotLight('#fff1dc', 0, 16, 0.42, 0.7, 1.4);
  key.position.set(3.5, 5.3, -5.5);
  key.target.position.set(-3.9, 1.1, -10.1);
  scene.add(key, key.target);

  const room = buildRoom(scene),
    [people, parts] = await Promise.all([loadPeople(load), loadFurniture(load, room.brass, room.dark)]),
    rigs = new Map<string, Rig>();
  const setups = Object.fromEntries(
    EVENTS.map(({ id }) => {
      const a = new Arrangement(id, { parts, people, rigs, brass: room.brass, danceFloor: room.danceFloor, stage: room.stage });
      scene.add(a.group);
      return [id, a];
    }),
  ) as Record<EventKind, Arrangement>;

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

  let event = options.event,
    guests = options.guests,
    best = false,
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
  const mood: Mood = { ...MOOD[event] },
    current = () => setups[event];
  const wide = () => (camera.aspect < 1 ? 1.75 : camera.aspect < 1.4 ? 1.2 : 1);
  /** On a phone held upright, look along the room instead of across it, so both ends fit. */
  const overview = () =>
    camera.aspect < 0.8
      ? VIEW[event].at.clone().add(v3(7, 27, 40))
      : VIEW[event].at.clone().add(VIEW[event].from.clone().sub(VIEW[event].at).multiplyScalar(wide()));
  const facing = (from: THREE.Vector3, at: THREE.Vector3) => {
    const o = new THREE.PerspectiveCamera();
    o.position.copy(from);
    o.lookAt(at);
    return o.quaternion.clone();
  };
  const info = (i: number): SeatInfo => {
    const s = current().seats[i];
    return { group: s.group, number: s.number, top: s.top, clear: s.clear, distance: s.distance };
  };
  const facts = (): Facts => {
    const s = current().seats.filter((x) => x.from <= guests && !x.top);
    return {
      event,
      guests,
      averageClear: s.reduce((a, x) => a + x.clear, 0) / (s.length || 1),
      danceFloor: event === 'wedding' ? guests <= DANCE.upTo : null,
    };
  };

  function fly(
    to: THREE.Vector3,
    turnTo: THREE.Quaternion,
    lensTo: number,
    seconds: number,
    more: { lift?: number; cross?: () => void; done?: () => void } = {},
  ) {
    orbit.enabled = false;
    orbit.autoRotate = false;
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
  function indoors(on: boolean, eye: THREE.Vector3 | null) {
    room.near.visible = room.lid.visible = on;
    current().detail(eye);
  }
  const home = (seconds: number, cross?: () => void) => {
    const p = overview();
    fly(p, facing(p, VIEW[event].at), 30, seconds, {
      cross,
      done: () => {
        orbit.target.copy(VIEW[event].at);
        orbit.enabled = true;
      },
    });
  };

  function sit(i: number) {
    if (i < 0 || i === seated) return;
    const s = current().seats[i],
      hop = seated >= 0;
    if (hop) current().hideGuest(seated, false);
    seated = i;
    const eye = v3(s.x, s.y + EYE, s.z),
      f = FOCUS[event],
      aim = s.top ? v3(s.x * 0.2, 0.9, 3) : v3(f.x, event === 'wedding' ? 1.25 : 2.35, f.z),
      d = aim.sub(eye);
    look = { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
    eye.addScaledVector(d.clone().setY(0).normalize(), 0.06);
    fly(eye, new THREE.Quaternion().setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ')), wide() > 1.3 ? 74 : 56, 2.3, {
      lift: hop ? 0.5 : 0,
      cross: () => {
        resize();
        indoors(true, eye);
        current().hideGuest(i, true);
      },
    });
    options.onSeat(info(i));
  }
  function stand() {
    if (seated < 0) return;
    const i = seated,
      setup = current();
    seated = -1;
    options.onSeat(null);
    home(2, () => {
      resize();
      indoors(false, null);
      setup.hideGuest(i, false);
    });
  }
  function setEvent(next: EventKind) {
    if (next === event) return;
    if (seated >= 0) {
      current().hideGuest(seated, false);
      seated = -1;
      options.onSeat(null);
      indoors(false, null);
    }
    current().show(false, guests, true);
    event = next;
    current().show(true, guests, true);
    home(2.4);
    options.onHover(null, 0, 0);
    options.onFacts(facts());
  }
  function setGuests(next: number) {
    if (next === guests) return;
    guests = next;
    current().show(true, guests, false);
    if (seated >= 0) {
      if (current().seats[seated].from > guests) stand();
      else options.onSeat(info(seated));
    }
    options.onFacts(facts());
  }

  // pointing and clicking
  const ray = new THREE.Raycaster(),
    pointer = new THREE.Vector2();
  let press: null | { x: number; y: number; yaw: number; pitch: number } = null;
  const seatAt = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObject(current().targets, false)[0]?.instanceId ?? -1;
  };
  const onDown = (e: PointerEvent) => {
    orbit.autoRotate = false;
    press = { x: e.clientX, y: e.clientY, ...look };
  };
  const onUp = (e: PointerEvent) => {
    if (press && e.target === canvas && !flight && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) sit(seatAt(e));
    press = null;
  };
  const onMove = (e: PointerEvent) => {
    if (seated >= 0) {
      if (press && !flight) {
        look.yaw = press.yaw + (e.clientX - press.x) * 0.003;
        look.pitch = clamp(press.pitch + (e.clientY - press.y) * 0.003, -0.8, 0.8);
      }
      options.onHover(null, 0, 0);
      return;
    }
    if (press || flight) return options.onHover(null, 0, 0);
    const i = seatAt(e);
    canvas.style.cursor = i >= 0 ? 'pointer' : 'grab';
    options.onHover(i >= 0 ? info(i) : null, e.clientX, e.clientY);
  };
  const onLeave = () => options.onHover(null, 0, 0);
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
    /* from far away soft effects look the same at half size, and cost a quarter */ const soft = seated >= 0 ? 0.8 : 0.5;
    contact.setSize(w * ratio * soft, h * ratio * soft);
    glow.setSize((w * ratio) / 2, (h * ratio) / 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(element);

  /** Keeps the near and far limits tight around the room, so nothing far away flickers. */
  function fitDepth() {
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
    fromScreen.intensity = mood.screen * (0.92 + 0.08 * Math.sin(time * 0.9));
    fromScreen.color.set(mood.slide > 0.5 ? '#fff4e2' : '#ffcfae');
    key.intensity = mood.key;
    renderer.toneMappingExposure = mood.exposure;
    glow.strength = mood.glow;
    const down = room.set({
      curtain: mood.curtain,
      screenDown: clamp(mood.down, 0, 1),
      night: clamp(mood.night, 0, 1),
      sky: mood.sky,
      lamps: 1.2,
    });
    room.film.uniforms.time.value = time;
    room.film.uniforms.on.value = down;
    room.film.uniforms.slide.value = mood.slide;
  }
  function step(dt: number) {
    time += dt;
    rigs.forEach((r) => r.tick(dt));
    const goal = MOOD[event],
      ease = 1 - Math.exp(-dt * 2.6);
    back.lerp(new THREE.Color(goal.back), ease);
    for (const k of Object.keys(mood) as (keyof Mood)[]) mood[k] += (goal[k] - mood[k]) * ease;
    let moving = false;
    for (const { id } of EVENTS) if (setups[id].step(dt)) moving = true;
    paint();
    if (mood.sun > 0.05 && (moving || ++ticks % 2 === 0)) sun.shadow.needsUpdate = true;
    for (const { id } of EVENTS) {
      const m = setups[id].rings.material as THREE.MeshBasicMaterial;
      m.opacity += ((best && id === event && seated < 0 ? 0.92 : 0) - m.opacity) * ease * 1.8;
      setups[id].rings.visible = m.opacity > 0.01;
    }
    if (flight) {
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
    else {
      const a = orbit.getAzimuthalAngle();
      if (a > 1.5) orbit.autoRotateSpeed = Math.abs(orbit.autoRotateSpeed);
      if (a < 0) orbit.autoRotateSpeed = -Math.abs(orbit.autoRotateSpeed);
      orbit.update(dt);
    }
    fitDepth();
    composer.render(dt);
    return moving;
  }

  // draw every setup once behind the loading screen, so the first change is as smooth as the tenth
  resize();
  camera.position.copy(overview());
  camera.lookAt(VIEW[event].at);
  indoors(true, v3(0, 1, 0));
  paint();
  for (const { id } of EVENTS) {
    setups[id].settle(true);
    setups[id].detail(v3(0, 1, 0));
    renderer.compile(scene, camera);
    sun.shadow.needsUpdate = true;
    composer.render(0);
    setups[id].detail(null);
    composer.render(0);
    setups[id].settle(false);
  }
  room.near.visible = room.lid.visible = false;
  current().show(true, guests, true);
  options.onFacts(facts());
  camera.position
    .copy(overview())
    .multiplyScalar(1.28)
    .setY(overview().y * 0.72);
  camera.lookAt(VIEW[event].at);
  home(calm ? 0.1 : 3.2);
  const begin = flight as unknown as { done?: () => void };
  const done = begin.done;
  begin.done = () => {
    done?.();
    orbit.autoRotate = !calm;
  };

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
    setEvent,
    setGuests,
    sit,
    stand,
    stats,
    facts,
    setBest: (on: boolean) => {
      best = on;
    },
    busy: () => !!flight || EVENTS.some((e) => setups[e.id].moving),
    resize,
    find: (group: string, number: number) =>
      current().seats.findIndex((s) => s.group === group && s.number === number && s.from <= guests),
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
    parts: { contact, glow, sun, renderer, setups, camera, orbit },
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
