// Kebun Hujan & Lebah — input: mouse + keyboard, mapped onto the zones render.js draws.
// One clear job: turn clicks and keys into world actions. No drawing lives here.

import { CROPS, cropById } from './config.js';
import {
  buySeed, closeOverlay, compostBed, endDay, harvestBed, plantSeed, refillCan,
  squashPest, startDay, waterBed,
} from './world.js';
import { computeZones } from './render.js';

function inside(x, y, r) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, world, sound) {
  const mouse = { x: 0, y: 0, inside: false, overBed: -1 };
  let zones = computeZones(world);

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function overlayButton() {
    if (world.phase === 'help') return zones.buttons.helpStart;
    if (world.phase === 'night') return zones.buttons.nightNext;
    if (world.phase === 'market') return zones.buttons.marketNext;
    if (world.phase === 'festival') return zones.buttons.festivalAgain;
    return null;
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
    mouse.overBed = -1;
    zones.beds.forEach((r, i) => { if (inside(p.x, p.y, r)) mouse.overBed = i; });
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; mouse.overBed = -1; });

  canvas.addEventListener('click', (event) => {
    const p = toCanvas(event);
    zones = computeZones(world);
    // Overlay buttons first: they sit above everything.
    const ob = overlayButton();
    if (ob && inside(p.x, p.y, ob)) {
      sound.blip('ok');
      if (world.phase === 'help') { world.phase = 'play'; startDay(world); }
      else if (world.phase === 'festival') window.location.reload();
      else closeOverlay(world);
      return;
    }
    if (world.phase !== 'play') return;
    if (inside(p.x, p.y, zones.buttons.mute)) { world.muted = !world.muted; return; }
    if (inside(p.x, p.y, zones.buttons.refill)) { refillCan(world); sound.blip('water'); return; }
    if (inside(p.x, p.y, zones.buttons.endDay)) { sound.blip('ok'); endDay(world); return; }
    for (const z of zones.tools) {
      if (inside(p.x, p.y, z)) { world.tool = z.tool; sound.blip('click'); return; }
    }
    for (const z of zones.buys) {
      if (inside(p.x, p.y, z)) {
        if (buySeed(world, z.crop)) { world.selectedCrop = z.crop; world.tool = 'seed'; sound.blip('coin'); }
        else sound.blip('bad');
        return;
      }
    }
    for (const z of zones.seeds) {
      if (inside(p.x, p.y, z)) { world.selectedCrop = z.crop; world.tool = 'seed'; sound.blip('click'); return; }
    }
    for (let i = 0; i < zones.beds.length; i += 1) {
      if (!inside(p.x, p.y, zones.beds[i])) continue;
      const bed = world.beds[i];
      if (bed.pest) { squashPest(world, i); sound.blip('ok'); return; }
      if (world.tool === 'seed') {
        if (plantSeed(world, i)) sound.blip('plant');
        else sound.blip('bad');
      } else if (world.tool === 'water') {
        if (waterBed(world, i)) sound.blip('water');
        else sound.blip('bad');
      } else if (world.tool === 'harvest') {
        if (harvestBed(world, i)) sound.blip('coin');
        else sound.blip('bad');
      } else if (world.tool === 'compost') {
        if (compostBed(world, i)) sound.blip('plant');
        else sound.blip('bad');
      }
      return;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (world.phase === 'play') {
      if (key >= '1' && key <= '8') {
        world.selectedCrop = CROPS[Number(key) - 1].id;
        world.tool = 'seed';
        sound.blip('click');
      } else if (key === 'w') { world.tool = 'water'; sound.blip('click'); }
      else if (key === 'h') { world.tool = 'harvest'; sound.blip('click'); }
      else if (key === 'k') { world.tool = 'compost'; sound.blip('click'); }
      else if (key === ' ' || key === 'enter') { event.preventDefault(); sound.blip('ok'); endDay(world); }
      else if (key === 'm') { world.muted = !world.muted; }
    } else if (key === ' ' || key === 'enter') {
      event.preventDefault();
      sound.blip('ok');
      if (world.phase === 'help') { world.phase = 'play'; startDay(world); }
      else if (world.phase === 'festival') window.location.reload();
      else closeOverlay(world);
    }
  });

  return mouse;
}
