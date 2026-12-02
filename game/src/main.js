// Kebun Hujan & Lebah — main: boot the canvas, run the frame loop, wire input.
// One clear job: start the game and keep it drawing. Rules live in world.js.

import { VIEW_H, VIEW_W } from './config.js';
import { createWorld } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { makeSound } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
window.__world = world; // debug handle: lets a play-test read the state.
const sound = makeSound(world);
const mouse = attachInput(canvas, world, sound);

if (shot) {
  applyShot(world, shot);
  // Shots skip the help screen: the scene itself is the screenshot.
} else {
  world.phase = 'help';
}

const status = document.getElementById('status');
function announce() {
  status.textContent = `Kebun Hujan dan Lebah. Hari ${world.day} dari 28, ${world.coins} koin. ` +
    `Alat: ${world.tool}. Kaleng ${world.can.pours} dari ${world.can.max} tuangan.`;
}

let last = performance.now();
function frame(now) {
  const t = now / 1000;
  render(ctx, world, mouse, t);
  if (now - last > 1000) { announce(); last = now; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Water tool shows the can at the cursor: hide the system pointer over the beds.
canvas.addEventListener('mousemove', () => {
  canvas.style.cursor = world.tool === 'water' && world.phase === 'play' ? 'none' : 'pointer';
});
