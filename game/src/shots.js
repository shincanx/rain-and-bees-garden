// Kebun Hujan & Lebah — shots: deterministic canned states for screenshots.
// One clear job: given ?shot=start|play|market|festival, preset the world so the
// screenshot always shows the same rich scene. Real play never calls this.

import { cropById } from './config.js';
import { emptyBed } from './world.js';
import { weatherForDay } from './weather.js';

function setBed(world, i, cropId, growth, moisture, quality = 0, pest = false) {
  const bed = world.beds[i];
  bed.crop = cropId;
  bed.growth = growth;
  bed.moisture = moisture;
  bed.quality = quality;
  bed.pest = pest;
}

export function applyShot(world, name) {
  world.phase = 'play';
  world.toasts = [];
  if (name === 'start') {
    world.day = 1;
    world.coins = 40;
    world.weather = weatherForDay(world.seed, 1);
    setBed(world, 0, 'lobak', 0.4, 80);
    setBed(world, 1, 'selada', 1.2, 55);
    setBed(world, 4, 'wortel', 0.6, 40);
    world.tool = 'water';
    world.can.pours = 6;
    world.toasts.push({ text: '🌱 Tanam benih, lalu siram dengan kaleng!', at: Date.now() });
    return;
  }
  if (name === 'market') {
    world.day = 14;
    world.coins = 104;
    world.weather = weatherForDay(world.seed, 14);
    setBed(world, 0, 'tomat', 5, 70, 1);
    setBed(world, 1, 'cabai', 4, 60);
    setBed(world, 2, 'matahari', 3, 75, 0);
    setBed(world, 5, 'stroberi', 4.5, 45);
    setBed(world, 6, 'labu', 2, 65, 2);
    setBed(world, 9, 'lobak', 2, 80);
    world.harvest.tomat = 4;
    world.harvest.cabai = 3;
    world.harvest.lobak = 5;
    world.harvest.stroberi = 2;
    world.orders = [
      { crop: 'tomat', need: 4, have: 4, reward: 66, done: true },
      { crop: 'cabai', need: 3, have: 2, reward: 42, done: false },
      { crop: 'labu', need: 2, have: 0, reward: 50, done: false },
    ];
    world.marketReport = {
      lines: ['🍅 Tomat ×4 @ 22 = 88 koin (musim! ×1.5)', '🌶 Cabai ×3 @ 18 = 54 koin (musim! ×1.5)', '🥕 Lobak ×5 @ 5 = 25 koin', '🍓 Stroberi ×2 @ 27 = 54 koin (musim! ×1.5)'],
      total: 221, sold: 14, season: 'Musim Panas',
    };
    world.phase = 'market';
    return;
  }
  if (name === 'festival') {
    world.day = 28;
    world.coins = 134;
    world.weather = weatherForDay(world.seed, 28);
    setBed(world, 0, 'wortel', 4, 60, 1);
    setBed(world, 1, 'lobak', 2, 70);
    setBed(world, 4, 'labu', 7, 55, 2);
    setBed(world, 5, 'stroberi', 6, 65);
    setBed(world, 8, 'matahari', 3, 75);
    world.stats = { planted: 34, watered: 41, harvested: 29, earned: 212, sold: 26 };
    world.festivalWon = true;
    world.phase = 'festival';
    return;
  }
  // Default: 'play' — the cover. Day 11, Musim Panas, beds at every stage.
  world.day = 11;
  world.coins = 86;
  world.weather = weatherForDay(world.seed, 11);
  setBed(world, 0, 'tomat', 5, 70, 1); // ready
  setBed(world, 1, 'cabai', 2.5, 35); // growing, thirsty
  setBed(world, 2, 'matahari', 3, 75); // blooming, calls bees
  setBed(world, 3, 'stroberi', 1.5, 50);
  setBed(world, 4, 'lobak', 2, 80, 0); // ready
  setBed(world, 5, 'matahari', 2.2, 60); // blooming
  setBed(world, 6, 'labu', 3.5, 45, 2); // composted soil
  setBed(world, 7, 'selada', 0.8, 30, 0, true); // pest!
  setBed(world, 8, 'wortel', 3, 65);
  setBed(world, 9, 'tomat', 3.2, 55);
  world.harvest.tomat = 3;
  world.harvest.lobak = 4;
  world.harvest.cabai = 1;
  world.compost = 2;
  world.can.pours = 4;
  world.orders = [
    { crop: 'tomat', need: 3, have: 3, reward: 51, done: true },
    { crop: 'cabai', need: 4, have: 1, reward: 54, done: false },
    { crop: 'stroberi', need: 2, have: 0, reward: 42, done: false },
  ];
  world.tool = 'water';
  world.selectedCrop = 'tomat';
  world.toasts.push({ text: '🐝 Lebah membantu bedeng tetangga tumbuh!', at: Date.now() });
}
