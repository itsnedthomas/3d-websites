// Uses the page like a visitor would, then reports speed and flicker and saves pictures to look at.
//   npm run check                      (with "npm run dev" running)
//   npm run check -- http://localhost:4320 pictures
// It relies on: window.__hall, ".segments button" for the setups, ".seat" for the bar shown while seated, one range slider, and one form.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [, , url = 'http://localhost:3000', out = 'checks'] = process.argv,
  port = 9300 + (process.pid % 600);
const chrome = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find((p) => p && existsSync(p));
if (!chrome) {
  console.error('Google Chrome was not found. Set CHROME to where it is.');
  process.exit(1);
}
const profile = await mkdtemp(path.join(tmpdir(), 'hall-check-')),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
await mkdir(out, { recursive: true });
const browser = spawn(
  chrome,
  [
    '--headless=new',
    '--hide-scrollbars',
    '--force-device-scale-factor=2',
    '--window-size=1440,987',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);
let problems = 0;
const report = (ok, text) => {
  console.log(ok ? '  ok  ' : ' LOOK ', text);
  if (!ok) problems++;
};
try {
  let tab;
  for (let i = 0; i < 50 && !tab; i++) {
    await wait(200);
    tab = await fetch(`http://127.0.0.1:${port}/json`)
      .then((r) => r.json())
      .then((l) => l.find((t) => t.type === 'page'))
      .catch(() => null);
  }
  const socket = new WebSocket(tab.webSocketDebuggerUrl),
    waiting = new Map();
  let id = 0;
  await new Promise((r) => {
    socket.onopen = r;
  });
  socket.onmessage = (m) => {
    const d = JSON.parse(m.data);
    waiting.get(d.id)?.(d.result);
    if (d.method === 'Runtime.exceptionThrown')
      report(false, `the page threw an error: ${d.params.exceptionDetails.exception?.description?.split('\n')[0]}`);
  };
  const send = (method, params = {}) =>
    new Promise((r) => {
      waiting.set(++id, r);
      socket.send(JSON.stringify({ id, method, params }));
    });
  const js = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
  const picture = async (name) =>
    writeFile(
      path.join(out, `${name}.jpg`),
      Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data, 'base64'),
    );
  const settle = async () => {
    for (let i = 0; i < 40; i++) {
      await wait(200);
      if (await js('!__hall.busy()')) break;
    }
    await wait(2100);
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url });
  for (let i = 0; i < 100 && !(await js('!!window.__hall')); i++) await wait(200);
  if (!(await js('!!window.__hall'))) throw new Error('The room did not load within 20 seconds.');
  const speed = async (label) => {
    let s = await js('__hall.stats');
    if (s.fps < 45) {
      await wait(2500);
      const again = await js('__hall.stats');
      if (again.fps > s.fps) s = again;
    } // a busy computer can cause one bad second
    report(s.fps >= 45, `${label}: ${s.fps} frames a second, slowest frame ${s.longest} ms`);
  };
  await settle();
  // walk the whole page the way a visitor scrolls it, a little at a time
  if (await js('!!document.querySelector(".walk")')) {
    await picture('page-1');
    const stops = await js('[...document.querySelectorAll(".walk>section")].map(s=>s.offsetTop)');
    let slow = 0;
    for (let i = 1; i < stops.length; i++) {
      for (let k = 1; k <= 24; k++) {
        await js(`scrollTo(0,${stops[i - 1] + ((stops[i] - stops[i - 1]) * k) / 24})`);
        await wait(70);
      }
      slow = Math.max(slow, await js('__hall.stats.longest'));
      await settle();
      if (i < stops.length - 1) await picture(`page-${i + 1}`);
    }
    report(slow < 60, `scrolling through the page: slowest frame ${slow} ms`);
    report(
      await js('document.querySelector("main").classList.contains("room")'),
      'the page ends in the room, ready to pick a table',
    );
  }
  await picture('room');
  await speed('whole room');

  console.log('       page title:', await js('document.title'));

  // click three real seats, far apart, with a real mouse
  const findSeats = (left, right, top, bottom) =>
    js(
      `(()=>{const c=document.querySelector('canvas'),found=[];for(let y=${top};y<${bottom};y+=9)for(let x=${left};x<${right};x+=9){c.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,bubbles:true}));if(c.style.cursor==='pointer'&&found.every(f=>Math.hypot(f[0]-x,f[1]-y)>190))found.push([x,y]);}return [found[0],found[Math.floor(found.length/2)],found[found.length-1]].filter((f,i,l)=>f&&l.indexOf(f)===i);})()`,
    );
  const press = async ([x, y]) => {
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
    await wait(300);
    await settle();
  };
  const spots = await findSeats(260, 1240, 240, 760);
  report(spots.length > 0, `${spots.length} seats found to click`);
  for (const [i, spot] of spots.entries()) {
    await press(spot);
    const where = await js('document.querySelector(".seat")?.innerText.replace(/\\n+/g," ")');
    report(!!where, `clicking a seat sits you down: ${where ?? 'nothing happened'}`);
    await picture(`seat-${i + 1}`);
    if (i === 0) await speed('from a seat');
    await js('__hall.stand()');
    await wait(300);
    await settle();
  }

  const slide = (value) =>
    js(
      `(()=>{const e=document.querySelector('input[type=range]');if(!e)return false;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,e.${value});e.dispatchEvent(new Event('input',{bubbles:true}));return e.value;})()`,
    );
  for (const end of ['min', 'max']) {
    const at = await slide(end);
    if (at === false) break;
    await wait(200);
    await settle();
    await picture(`slider-${end}`);
    report(true, `slider at ${at}`);
  }

  // open the form, and check it stops an empty one. Some businesses need a seat or table chosen first
  const openForm = async () => {
    await js(`document.querySelector('header button').click()`);
    await wait(500);
    return js('!!document.querySelector("form")');
  };
  let form = await openForm();
  if (!form && spots.length) {
    await js(`document.querySelector('.close')?.click()`);
    await settle();
    await press(spots[0]);
    form = await openForm();
  }
  report(form, 'the main button opens the form');
  if (form) report(await js('!document.querySelector("form").checkValidity()'), 'an empty form cannot be sent');
  await picture('form');
  await js(`document.querySelector('.close')?.click()`);
  await js('__hall.stand()');
  await settle();

  const events = await js('[...document.querySelectorAll(".segments button")].map(b=>b.textContent)');
  let slowest = 0;
  for (let i = 1; i < events.length; i++) {
    await js(`document.querySelectorAll('.segments button')[${i}].click()`);
    for (let k = 0; k < 4; k++) {
      await wait(900);
      slowest = Math.max(slowest, await js('__hall.stats.longest'));
    }
    await settle();
    await picture(events[i].toLowerCase().replace(/\W+/g, '-'));
  }
  if (events.length > 1) report(slowest < 60, `changing the room: slowest frame ${slowest} ms`);

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await wait(400);
  await js(`document.querySelectorAll('.segments button')[0]?.click()`);
  await settle();
  // the whole visit again at phone size: every stop, the room, a seat and the form
  const cutOff = [];
  const phone = async (name) => {
    await picture(`phone-${name}`);
    const over = await js(
      `(()=>{const seen=e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&!e.closest('[inert]');if(document.documentElement.scrollWidth>innerWidth)return ['the page itself'];return [...document.querySelectorAll('button,a,input,select,h1,h2,.bar,.panel,.card')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.bottom>0&&r.top<innerHeight&&(r.left<-1||r.right>innerWidth+1)&&seen(e)}).map(e=>e.textContent.trim().replace(/\\s+/g,' ').slice(0,40)||e.name||e.tagName);})()`,
    );
    cutOff.push(...over.map((what) => `"${what}" (phone-${name})`));
  };
  const parts = await js('document.querySelectorAll(".walk>section").length');
  for (let i = 0; i < parts; i++) {
    await js(`scrollTo({top:document.querySelectorAll('.walk>section')[${i}].offsetTop,behavior:'instant'})`);
    await wait(300);
    await settle();
    if (i < parts - 1) await phone(i + 1);
  }
  await phone('room');
  // any extra button beside the slider, such as Best Seats
  const extra = `document.querySelector('.dock>.button')`;
  if (await js(`!!${extra}`)) {
    await js(`${extra}.click()`);
    await settle();
    await phone('extra');
    await js(`${extra}.click()`);
    await settle();
  }
  const seats = await findSeats(20, 370, 120, 680),
    seat = seats[1] ?? seats[0];
  if (seat) {
    await press(seat);
    await phone('seat');
    if (await openForm()) await phone('form');
    await js(`document.querySelector('.close')?.click()`);
    await js('__hall.stand()');
    await settle();
  }
  report(!!seat, 'a seat can be tapped at phone size');
  report(
    !cutOff.length,
    cutOff.length ? `runs past the edge of a phone: ${[...new Set(cutOff)].join(', ')}` : 'nothing runs past the edge of a phone',
  );
  await send('Emulation.clearDeviceMetricsOverride');
  await wait(600);

  // creep the camera along: anything that flashes on and off is two surfaces fighting for the same place
  const flash = await js(
    `(async()=>{__hall.freeze();const c=document.querySelector('canvas'),k=document.createElement('canvas'),w=k.width=960,h=k.height=600,g=k.getContext('2d',{willReadFrequently:true}),{camera,orbit}=__hall.parts;orbit.enabled=orbit.enableDamping=orbit.autoRotate=false;const p=camera.position.clone(),f=[];for(let i=0;i<7;i++){camera.position.copy(p).applyAxisAngle({x:0,y:1,z:0},i*0.0006);__hall.advance(0);g.drawImage(c,0,0,w,h);const d=g.getImageData(0,0,w,h).data,l=new Uint8Array(w*h);for(let j=0;j<l.length;j++)l[j]=(d[j*4]*3+d[j*4+1]*6+d[j*4+2])/10;f.push(l);}let n=0;for(let j=0;j<w*h;j++)for(let i=1;i<6;i++){const a=f[i-1][j],b=f[i][j],e=f[i+1][j];if(b-Math.max(a,e)>24||Math.min(a,e)-b>24){n++;break;}}return n/(w*h)*100;})()`,
  );
  report(flash < 0.15, `flicker while moving: ${flash?.toFixed(3)}% of the picture`);
  socket.close();
  console.log(
    `\n${problems ? `${problems} to look at.` : 'No faults found.'} That does not mean it looks good. Open every picture in ${out}/ and ask:\n  1. Is anything floating, sunk in, cropped, too dark or the wrong size?\n  2. From each seat, is the view worth seeing, or is someone filling it?\n  3. Would the business owner be proud of it?`,
  );
} catch (e) {
  console.error(e.message);
  problems++;
} finally {
  browser.kill();
  await wait(400);
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
process.exitCode = problems ? 1 : 0;
