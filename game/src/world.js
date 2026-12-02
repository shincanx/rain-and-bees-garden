// Kebun Hujan & Lebah — world: the whole game state and every rule that changes it.
// One clear job: state + rules. Drawing lives in render.js, input in input.js.

import {
  BED_COLS, BED_ROWS, CAN_MAX_POURS, CROPS, FESTIVAL_GOAL_COINS, MOISTURE_DECAY_PER_DAY,
  MOISTURE_GROWTH_MIN, SEASONS, START_COINS, TOTAL_DAYS, WATER_PER_POUR, WEATHER,
  cropById, seasonOfDay,
} from './config.js';
import { pickIndex, rngFor } from './random.js';
import { isMarketDay, weatherForDay } from './weather.js';

export function emptyBed() {
  return { crop: null, growth: 0, moisture: 55, quality: 0, pest: false };
}

export function createWorld(seed) {
  const world = {
    seed,
    day: 1,
    coins: START_COINS,
    goal: FESTIVAL_GOAL_COINS,
    beds: [],
    seeds: {},
    harvest: {},
    can: { pours: CAN_MAX_POURS, max: CAN_MAX_POURS },
    compost: 1,
    compostProgress: 0,
    orders: [],
    weather: weatherForDay(seed, 1),
    phase: 'help', // help | play | night | market | festival
    nightReport: [],
    marketReport: null,
    festivalWon: false,
    toasts: [],
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 },
    muted: false,
    selectedCrop: 'lobak',
    tool: 'seed', // seed | water | harvest | compost
  };
  for (let i = 0; i < BED_COLS * BED_ROWS; i += 1) world.beds.push(emptyBed());
  for (const crop of CROPS) {
    world.seeds[crop.id] = crop.id === 'lobak' ? 3 : crop.id === 'selada' ? 2 : 1;
    world.harvest[crop.id] = 0;
  }
  world.orders = makeOrders(seed, 1);
  return world;
}

// --- bees ------------------------------------------------------------------
// A sunflower at stage 2+ blooms and calls one bee. Bees speed up neighbours.
export function bloomingSunflowers(world) {
  return world.beds.filter((b) => b.crop === 'matahari' && growthStage(b) >= 2).length;
}
export function beeCount(world) {
  return bloomingSunflowers(world);
}

export function bedIndex(col, row) {
  return row * BED_COLS + col;
}
export function bedColRow(i) {
  return { col: i % BED_COLS, row: Math.floor(i / BED_COLS) };
}

export function neighbours(i) {
  const { col, row } = bedColRow(i);
  const out = [];
  if (col > 0) out.push(bedIndex(col - 1, row));
  if (col < BED_COLS - 1) out.push(bedIndex(col + 1, row));
  if (row > 0) out.push(bedIndex(col, row - 1));
  if (row < BED_ROWS - 1) out.push(bedIndex(col, row + 1));
  return out;
}

export function beeBoosted(world, i) {
  return neighbours(i).some((n) => world.beds[n].crop === 'matahari' && growthStage(world.beds[n]) >= 2);
}

export function growthStage(bed) {
  if (!bed.crop) return -1;
  const crop = cropById(bed.crop);
  const ratio = Math.min(1, bed.growth / crop.need);
  if (ratio >= 1) return 3;
  if (ratio >= 0.66) return 2;
  if (ratio >= 0.33) return 1;
  return 0;
}

export function isReady(bed) {
  return bed.crop !== null && bed.growth >= cropById(bed.crop).need;
}

// Growth speed: 1 in-season, 0.5 off-season, 0 in Dingin for non-hardy crops.
export function seasonFactor(world, bed) {
  const crop = cropById(bed.crop);
  const season = seasonOfDay(world.day);
  if (season.id === 'dingin' && !crop.hardy) return 0;
  return crop.seasons.includes(season.id) ? 1 : 0.5;
}

export function toast(world, text) {
  world.toasts.push({ text, at: Date.now() });
  if (world.toasts.length > 4) world.toasts.shift();
}

// --- actions ---------------------------------------------------------------
export function plantSeed(world, i) {
  const bed = world.beds[i];
  const crop = cropById(world.selectedCrop);
  if (bed.crop) { toast(world, 'Bedeng sudah ditanami.'); return false; }
  if (world.seeds[crop.id] <= 0) { toast(world, `Benih ${crop.name} habis — beli dulu.`); return false; }
  world.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.growth = 0;
  bed.pest = false;
  world.stats.planted += 1;
  toast(world, `${crop.emoji} ${crop.name} ditanam.`);
  return true;
}

export function waterBed(world, i) {
  const bed = world.beds[i];
  if (world.can.pours <= 0) { toast(world, 'Kaleng kosong — isi di sumur.'); return false; }
  world.can.pours -= 1;
  bed.moisture = Math.min(100, bed.moisture + WATER_PER_POUR);
  world.stats.watered += 1;
  return true;
}

export function refillCan(world) {
  world.can.pours = world.can.max;
  toast(world, 'Kaleng penuh lagi. 💧');
}

export function harvestBed(world, i) {
  const bed = world.beds[i];
  if (!isReady(bed)) { toast(world, 'Belum siap panen.'); return false; }
  const crop = cropById(bed.crop);
  world.harvest[crop.id] += 1;
  world.stats.harvested += 1;
  world.compostProgress += 1;
  if (world.compostProgress >= 2) {
    world.compostProgress = 0;
    world.compost += 1;
    toast(world, `Sisa panen jadi kompos! (+1 kompos)`);
  }
  bed.crop = null;
  bed.growth = 0;
  bed.pest = false;
  checkOrders(world, crop.id);
  return true;
}

export function compostBed(world, i) {
  const bed = world.beds[i];
  if (world.compost <= 0) { toast(world, 'Kompos habis — panen lagi untuk membuat kompos.'); return false; }
  if (bed.quality >= 2) { toast(world, 'Tanah bedeng ini sudah subur maksimal.'); return false; }
  world.compost -= 1;
  bed.quality += 1;
  toast(world, 'Kompos disebar — tanah makin subur! 🌱');
  return true;
}

export function squashPest(world, i) {
  const bed = world.beds[i];
  if (!bed.pest) return false;
  bed.pest = false;
  toast(world, 'Hama dibasmi! 🐛');
  return true;
}

export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (world.coins < crop.seedPrice) { toast(world, 'Koin tidak cukup.'); return false; }
  world.coins -= crop.seedPrice;
  world.seeds[cropId] += 1;
  return true;
}

// --- orders ----------------------------------------------------------------
function makeOrders(seed, seasonNumber) {
  const rng = rngFor(seed, seasonNumber * 31, 3);
  const pool = [...CROPS];
  const orders = [];
  for (let k = 0; k < 3; k += 1) {
    const crop = pool.splice(pickIndex(rng, pool.length), 1)[0];
    const need = 2 + pickIndex(rng, 3); // 2..4
    orders.push({ crop: crop.id, need, have: 0, reward: need * crop.sellPrice + 6, done: false });
  }
  return orders;
}

export function checkOrders(world, cropId) {
  for (const order of world.orders) {
    if (order.done || order.crop !== cropId) continue;
    order.have += 1;
    if (order.have >= order.need) {
      order.done = true;
      world.coins += order.reward;
      world.stats.earned += order.reward;
      toast(world, `Pesanan selesai! +${order.reward} koin 🎉`);
    }
  }
}

// --- the day ---------------------------------------------------------------
function applyMorningWeather(world) {
  const key = world.weather;
  const w = WEATHER[key];
  const report = [];
  for (const bed of world.beds) {
    bed.moisture = Math.max(0, Math.min(100, bed.moisture + w.moisture));
  }
  if (key === 'hujan') report.push('🌧 Hujan menyiram semua bedeng (+45 air).');
  if (key === 'badai') {
    const rng = rngFor(world.seed, world.day, 11);
    const planted = world.beds.map((b, i) => (b.crop ? i : -1)).filter((i) => i >= 0);
    for (let k = 0; k < Math.min(2, planted.length); k += 1) {
      const i = planted.splice(pickIndex(rng, planted.length), 1)[0];
      world.beds[i].growth = Math.max(0, world.beds[i].growth - 1);
    }
    report.push('⛈ Badai merusak 2 tanaman!');
  }
  if (key === 'kemarau') report.push('🔥 Kemarau: tanah mengering (-25 air).');
  if (key === 'cerah') report.push('☀ Cerah: tanah sedikit mengering.');
  return report;
}

export function startDay(world) {
  world.weather = weatherForDay(world.seed, world.day);
  world.nightReport = applyMorningWeather(world);
  world.phase = 'play';
}

export function endDay(world) {
  const report = [...world.nightReport];
  let grew = 0;
  let thirsty = 0;
  for (let i = 0; i < world.beds.length; i += 1) {
    const bed = world.beds[i];
    if (!bed.crop) continue;
    if (bed.pest) {
      bed.growth = Math.max(0, bed.growth - 1);
      bed.pest = false;
      report.push(`🐛 Hama memakan ${cropById(bed.crop).name} semalaman.`);
      continue;
    }
    if (bed.moisture < MOISTURE_GROWTH_MIN) { thirsty += 1; continue; }
    const factor = seasonFactor(world, bed);
    if (factor === 0) {
      report.push(`❄ ${cropById(bed.crop).name} membeku — terlalu dingin.`);
      continue;
    }
    let gain = factor * (1 + 0.25 * bed.quality);
    if (beeBoosted(world, i)) gain *= 1.5;
    bed.growth = Math.min(cropById(bed.crop).need, bed.growth + gain);
    grew += 1;
    if (isReady(bed)) report.push(`✅ ${cropById(bed.crop).name} siap panen!`);
  }
  for (const bed of world.beds) {
    bed.moisture = Math.max(0, bed.moisture - MOISTURE_DECAY_PER_DAY);
  }
  // A pest may move in overnight.
  const rng = rngFor(world.seed, world.day, 5);
  if (rng() < 0.3) {
    const planted = world.beds.map((b, i) => (b.crop && !b.pest ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0) {
      const i = planted[pickIndex(rng, planted.length)];
      world.beds[i].pest = true;
      report.push(`🐛 Hama muncul di bedeng ${cropById(world.beds[i].crop).name}! Klik untuk membasmi.`);
    }
  }
  if (grew === 0 && thirsty > 0) report.push('💧 Tanaman kehausan — siram sebelum tidur.');
  world.nightReport = report;

  if (world.day >= TOTAL_DAYS) {
    finishMarketDay(world, true);
    return;
  }
  if (isMarketDay(world.day)) {
    finishMarketDay(world, false);
    return;
  }
  world.day += 1;
  startDay(world);
  world.phase = 'night';
}

function finishMarketDay(world, isFinal) {
  const season = seasonOfDay(world.day);
  const lines = [];
  let total = 0;
  let sold = 0;
  for (const crop of CROPS) {
    const n = world.harvest[crop.id];
    if (n <= 0) continue;
    const inSeason = crop.seasons.includes(season.id);
    const price = Math.round(crop.sellPrice * (inSeason ? 1.5 : 1));
    const value = n * price;
    total += value;
    sold += n;
    lines.push(`${crop.emoji} ${crop.name} ×${n} @ ${price} = ${value} koin${inSeason ? ' (musim! ×1.5)' : ''}`);
    world.harvest[crop.id] = 0;
  }
  world.coins += total;
  world.stats.earned += total;
  world.stats.sold += sold;
  world.marketReport = { lines, total, sold, season: season.full };
  if (isFinal) {
    world.festivalWon = world.coins >= world.goal;
    world.phase = 'festival';
    return;
  }
  world.day += 1;
  world.orders = makeOrders(world.seed, Math.floor((world.day - 1) / 7) + 1);
  startDay(world);
  world.phase = 'market';
}

export function closeOverlay(world) {
  world.phase = 'play';
  world.marketReport = null;
}
