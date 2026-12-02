// Kebun Hujan & Lebah — render: everything the player sees, drawn on one canvas.
// One clear job: turn world state into pixels. No rules live here, only drawing.

import {
  BED_COLS, BED_ROWS, CROPS, LAYOUT, MOISTURE_GROWTH_MIN, PALETTE, SEASONS, VIEW_H, VIEW_W,
  cropById, cropShort, seasonOfDay,
} from './config.js';
import { beeCount, beeBoosted, bedColRow, growthStage, isReady } from './world.js';
import { forecastFor } from './weather.js';

// Geometry shared with input.js: every clickable rect, computed once per frame.
export function computeZones(world) {
  const zones = { beds: [], seeds: [], buys: [], tools: [], buttons: {}, overlay: null };
  const b = LAYOUT.beds;
  for (let i = 0; i < BED_COLS * BED_ROWS; i += 1) {
    const { col, row } = bedColRow(i);
    zones.beds.push({ x: b.x + col * (b.cellW + b.gapX), y: b.y + row * (b.cellH + b.gapY), w: b.cellW, h: b.cellH });
  }
  const side = LAYOUT.side;
  const seedTop = 142;
  for (let k = 0; k < CROPS.length; k += 1) {
    const col = k % 2;
    const row = Math.floor(k / 2);
    const x = side.x + 8 + col * 182;
    const y = seedTop + row * 54;
    zones.seeds.push({ x, y, w: 178, h: 50, crop: CROPS[k].id });
    zones.buys.push({ x: x + 132, y: y + 8, w: 40, h: 34, crop: CROPS[k].id });
  }
  const tb = LAYOUT.toolbar;
  const tools = ['seed', 'water', 'harvest', 'compost'];
  tools.forEach((tool, k) => {
    zones.tools.push({ x: tb.x + 12 + k * 158, y: tb.y + 10, w: 148, h: 64, tool });
  });
  zones.buttons.refill = { x: side.x + 8, y: 700, w: 176, h: 40 };
  zones.buttons.endDay = { x: side.x + 188, y: 700, w: 176, h: 40 };
  zones.buttons.mute = { x: VIEW_W - 44, y: 12, w: 32, h: 32 };
  zones.buttons.helpStart = { x: VIEW_W / 2 - 110, y: 560, w: 220, h: 52 };
  zones.buttons.nightNext = { x: VIEW_W / 2 - 110, y: 560, w: 220, h: 52 };
  zones.buttons.marketNext = { x: VIEW_W / 2 - 110, y: 560, w: 220, h: 52 };
  zones.buttons.festivalAgain = { x: VIEW_W / 2 - 110, y: 560, w: 220, h: 52 };
  return zones;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "DejaVu Sans", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One plant, drawn by crop and growth stage. Stage 0 sprout, 1 bush, 2 buds, 3 fruiting.
export function drawPlant(ctx, crop, stage, cx, baseY, s) {
  const leafC = crop.leaf;
  const fruitC = crop.fruit;
  if (stage === 0) {
    leaf(ctx, cx - 4, baseY, 16 * s, -0.5, leafC);
    leaf(ctx, cx + 4, baseY, 16 * s, 0.5, '#8fce6e');
    ctx.fillStyle = '#2f6b3a';
    ctx.fillRect(cx - 1, baseY - 8 * s, 2, 8 * s);
    return;
  }
  // Stem.
  ctx.strokeStyle = '#2f6b3a';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - (stage === 1 ? 22 : stage === 2 ? 34 : 40) * s);
  ctx.stroke();
  if (stage === 1) {
    for (let k = -2; k <= 2; k += 1) leaf(ctx, cx + k * 9 * s, baseY - 12 * s, 20 * s, k * 0.45, k % 2 ? leafC : '#6db35e');
    return;
  }
  if (crop.id === 'matahari') {
    leaf(ctx, cx - 12 * s, baseY - 14 * s, 22 * s, -0.7, leafC);
    leaf(ctx, cx + 12 * s, baseY - 14 * s, 22 * s, 0.7, leafC);
    const hy = baseY - 52 * s;
    ctx.fillStyle = '#f7c948';
    for (let p = 0; p < 10; p += 1) {
      const a = (p / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 15 * s, hy + Math.sin(a) * 15 * s, 9 * s, 5 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(cx, hy, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (crop.id === 'labu') {
    ctx.fillStyle = fruitC;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12 * s, 26 * s, 19 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d97b06';
    ctx.lineWidth = 2 * s;
    for (let k = -1; k <= 1; k += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + k * 9 * s, baseY - 12 * s, 8 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    leaf(ctx, cx - 20 * s, baseY - 4 * s, 18 * s, -0.8, leafC);
    leaf(ctx, cx + 20 * s, baseY - 4 * s, 18 * s, 0.8, leafC);
    return;
  }
  // Leafy crops: a bush, then fruit dots.
  for (let k = -2; k <= 2; k += 1) leaf(ctx, cx + k * 10 * s, baseY - 16 * s, 26 * s, k * 0.4, k % 2 ? leafC : '#6db35e');
  if (stage === 2) {
    ctx.fillStyle = fruitC;
    for (const [dx, dy] of [[-12, -26], [10, -30], [0, -20]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stage 3: unmistakable fruit.
  ctx.fillStyle = fruitC;
  const fruits = crop.id === 'lobak' || crop.id === 'wortel'
    ? [[0, -6]]
    : [[-14, -24], [12, -28], [0, -18], [-4, -34], [16, -14]];
  for (const [dx, dy] of fruits) {
    if (crop.id === 'lobak' || crop.id === 'wortel') {
      ctx.beginPath();
      ctx.moveTo(cx - 9 * s, baseY - 2 * s);
      ctx.lineTo(cx + 9 * s, baseY - 2 * s);
      ctx.lineTo(cx, baseY + 14 * s);
      ctx.closePath();
      ctx.fill();
    } else if (crop.id === 'cabai') {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, baseY + dy * s, 4 * s, 10 * s, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + dx * s - 2 * s, baseY + dy * s - 2 * s, 2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fruitC;
    }
  }
  if (crop.id === 'selada') {
    ctx.fillStyle = '#a8d88a';
    ctx.beginPath();
    ctx.arc(cx, baseY - 18 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWateringCan(ctx, x, y, s, tilt = -0.35) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#4a90d9';
  rr(ctx, -16 * s, -10 * s, 30 * s, 20 * s, 5 * s);
  ctx.fill();
  ctx.fillStyle = '#3570ad';
  ctx.fillRect(-16 * s, -10 * s, 30 * s, 5 * s);
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(12 * s, -4 * s);
  ctx.lineTo(30 * s, -14 * s);
  ctx.stroke();
  ctx.fillStyle = '#7fb8ec';
  ctx.beginPath();
  ctx.arc(31 * s, -15 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(-20 * s, 0, 9 * s, Math.PI * 0.4, Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();
}

function drawBee(ctx, x, y, t, s = 1) {
  const bob = Math.sin(t * 6 + x) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-3 * s, -5 * s, 5 * s, 3 * s, -0.6, 0, Math.PI * 2);
  ctx.ellipse(3 * s, -5 * s, 5 * s, 3 * s, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.ellipse(0, 0, 6 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b2f23';
  ctx.fillRect(-2 * s, -4 * s, 2 * s, 8 * s);
  ctx.fillRect(2 * s, -4 * s, 2 * s, 8 * s);
  ctx.restore();
}

function drawBed(ctx, world, i, rect, t) {
  const bed = world.beds[i];
  const wet = bed.moisture > 60;
  ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soil;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  rr(ctx, rect.x + 6, rect.y + 6, rect.w - 12, 26, 8);
  ctx.fill();
  // Crop name + stage label.
  if (bed.crop) {
    const crop = cropById(bed.crop);
    text(ctx, `${crop.emoji} ${cropShort(crop)}`, rect.x + 12, rect.y + 20, 14, '#ffe9c4');
    const stage = growthStage(bed);
    const stageNames = ['Kecambah', 'Tumbuh', 'Berbunga', 'SIAP PANEN'];
    text(ctx, stageNames[stage], rect.x + rect.w - 12, rect.y + 20, 12, stage === 3 ? '#ffe066' : '#d9c49a', 'bold', 'right');
    drawPlant(ctx, crop, stage, rect.x + rect.w / 2, rect.y + rect.h - 42, 1.15);
    if (isReady(bed)) {
      ctx.fillStyle = '#e9a319';
      rr(ctx, rect.x + rect.w / 2 - 52, rect.y + rect.h - 96, 104, 24, 12);
      ctx.fill();
      text(ctx, '✦ PANEN! ✦', rect.x + rect.w / 2, rect.y + rect.h - 84, 13, '#3b2f23', 'bold', 'center');
    }
  } else {
    text(ctx, 'Bedeng kosong', rect.x + rect.w / 2, rect.y + 62, 14, '#c9a582', 'bold', 'center');
    text(ctx, 'pilih benih, lalu klik', rect.x + rect.w / 2, rect.y + 86, 12, '#b08d5f', 'normal', 'center');
  }
  // Pest.
  if (bed.pest) {
    ctx.fillStyle = '#d7263d';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 22, rect.y + 48, 13, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '🐛', rect.x + rect.w - 22, rect.y + 49, 15, '#fff', 'bold', 'center');
    text(ctx, 'HAMA! klik!', rect.x + rect.w - 10, rect.y + 72, 10, '#ff8a96', 'bold', 'right');
  }
  // Soil quality stars.
  if (bed.quality > 0) text(ctx, '★'.repeat(bed.quality), rect.x + 12, rect.y + rect.h - 30, 13, '#ffe066');
  if (beeBoosted(world, i) && bed.crop) text(ctx, '🐝 +cepat', rect.x + rect.w - 12, rect.y + rect.h - 30, 11, '#ffe066', 'bold', 'right');
  // Moisture bar.
  const barX = rect.x + 10;
  const barW = rect.w - 20;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, barX, rect.y + rect.h - 18, barW, 10, 5);
  ctx.fill();
  ctx.fillStyle = bed.moisture < MOISTURE_GROWTH_MIN ? '#d7263d' : PALETTE.water;
  const mw = Math.max(0, Math.min(1, bed.moisture / 100)) * barW;
  if (mw > 2) { rr(ctx, barX, rect.y + rect.h - 18, mw, 10, 5); ctx.fill(); }
}

function drawTopBar(ctx, world) {
  const tb = LAYOUT.topBar;
  ctx.fillStyle = PALETTE.green;
  ctx.fillRect(tb.x, tb.y, tb.w, tb.h);
  ctx.fillStyle = '#24512c';
  ctx.fillRect(tb.x, tb.y + tb.h - 6, tb.w, 6);
  text(ctx, '🌻 KEBUN HUJAN & LEBAH', 24, 34, 21, '#fff8e7');
  text(ctx, 'Hujan • Lebah • Kompos • Pasar', 24, 66, 13, '#cfe3b0', 'normal');
  // Season calendar: 4 blocks x 7 day dots.
  const calX = 372;
  const calW = 100;
  SEASONS.forEach((season, si) => {
    const x = calX + si * (calW + 6);
    const current = seasonOfDay(world.day).id === season.id;
    ctx.fillStyle = current ? '#fff8e7' : 'rgba(255,248,231,0.25)';
    rr(ctx, x, 12, calW, 72, 10);
    ctx.fill();
    text(ctx, season.label, x + calW / 2, 30, 14, current ? season.dark : '#fff8e7', 'bold', 'center');
    for (let d = 0; d < 7; d += 1) {
      const dayNum = si * 7 + d + 1;
      const dx = x + 14 + d * 13;
      const dy = 58;
      ctx.fillStyle = dayNum === world.day ? '#e9a319' : dayNum < world.day ? season.dark : 'rgba(59,47,35,0.35)';
      ctx.beginPath();
      ctx.arc(dx, dy, dayNum === world.day ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      if (dayNum === world.day) {
        ctx.strokeStyle = '#3b2f23';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx, dy, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });
  // Weather forecast: today + next two days.
  const fc = forecastFor(world.seed, world.day);
  fc.forEach((w, k) => {
    const x = 802 + k * 66;
    ctx.fillStyle = k === 0 ? '#fff8e7' : 'rgba(255,248,231,0.25)';
    rr(ctx, x, 12, 60, 72, 10);
    ctx.fill();
    text(ctx, k === 0 ? 'HARI INI' : k === 1 ? 'BESOK' : 'LUSA', x + 30, 26, 9, k === 0 ? PALETTE.ink : '#fff8e7', 'bold', 'center');
    text(ctx, w.icon, x + 30, 48, 20, '#3b2f23', 'normal', 'center');
    text(ctx, w.label, x + 30, 72, 10, k === 0 ? PALETTE.ink : '#fff8e7', 'bold', 'center');
  });
  // Coins, day, festival goal.
  text(ctx, `🪙 ${world.coins}`, 998, 30, 22, '#ffe066');
  text(ctx, `Hari ${world.day} / 28`, 998, 60, 14, '#fff8e7');
  const goalW = 132;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  rr(ctx, 1096, 46, goalW, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffe066';
  rr(ctx, 1096, 46, goalW * Math.min(1, world.coins / world.goal), 12, 6);
  ctx.fill();
  text(ctx, `Festival: ${world.coins}/${world.goal}`, 1096, 30, 12, '#fff8e7');
}

function drawSidePanel(ctx, world, zones) {
  const side = LAYOUT.side;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, side.x, side.y, side.w, 672, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, side.x, side.y, side.w, 672, 14);
  ctx.stroke();
  // Seed shop.
  text(ctx, '🌱 BENIH — klik untuk memilih', side.x + 12, side.y + 16, 14, PALETTE.ink);
  zones.seeds.forEach((z) => {
    const crop = cropById(z.crop);
    const selected = world.tool === 'seed' && world.selectedCrop === z.crop;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fff';
    rr(ctx, z.x, z.y, z.w, z.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.terracotta : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 1;
    rr(ctx, z.x, z.y, z.w, z.h, 8);
    ctx.stroke();
    text(ctx, crop.emoji, z.x + 8, z.y + 16, 18, '#000', 'normal', 'left');
    text(ctx, cropShort(crop), z.x + 34, z.y + 14, 13, PALETTE.ink);
    text(ctx, `🪙${crop.seedPrice} • punya ${world.seeds[crop.id]}`, z.x + 34, z.y + 34, 11, PALETTE.muted, 'normal');
  });
  zones.buys.forEach((z) => {
    ctx.fillStyle = PALETTE.green;
    rr(ctx, z.x, z.y, z.w, z.h, 6);
    ctx.fill();
    text(ctx, '+BELI', z.x + z.w / 2, z.y + z.h / 2 + 1, 10, '#fff', 'bold', 'center');
  });
  // Harvest inventory.
  const harY = side.y + 268;
  text(ctx, '🧺 HASIL PANEN (dijual tiap Hari Pasar)', side.x + 12, harY, 14, PALETTE.ink);
  CROPS.forEach((crop, k) => {
    const col = k % 4;
    const row = Math.floor(k / 4);
    const x = side.x + 8 + col * 91;
    const y = harY + 14 + row * 40;
    ctx.fillStyle = '#fff';
    rr(ctx, x, y, 86, 34, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    rr(ctx, x, y, 86, 34, 8);
    ctx.stroke();
    text(ctx, `${crop.emoji} ×${world.harvest[crop.id]}`, x + 43, y + 17, 13, PALETTE.ink, 'bold', 'center');
  });
  // Orders.
  const ordY = harY + 108;
  text(ctx, '📋 PESANAN WARGA', side.x + 12, ordY, 14, PALETTE.ink);
  world.orders.forEach((order, k) => {
    const crop = cropById(order.crop);
    const y = ordY + 14 + k * 46;
    ctx.fillStyle = order.done ? '#e2f0d9' : '#fff';
    rr(ctx, side.x + 8, y, side.w - 16, 40, 8);
    ctx.fill();
    ctx.strokeStyle = order.done ? PALETTE.green : PALETTE.panelEdge;
    rr(ctx, side.x + 8, y, side.w - 16, 40, 8);
    ctx.stroke();
    text(ctx, order.done ? '✅' : '📦', side.x + 22, y + 20, 15, '#000', 'normal', 'left');
    text(ctx, `${crop.emoji} ${crop.name} ${order.have}/${order.need}`, side.x + 46, y + 13, 13, PALETTE.ink);
    text(ctx, `hadiah 🪙${order.reward}${order.done ? ' — SELESAI' : ''}`, side.x + 46, y + 30, 11, order.done ? PALETTE.green : PALETTE.muted, 'normal');
  });
  // Bees + compost.
  const bcY = ordY + 14 + 3 * 46 + 10;
  ctx.fillStyle = '#fff8e7';
  rr(ctx, side.x + 8, bcY, 172, 52, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  rr(ctx, side.x + 8, bcY, 172, 52, 8);
  ctx.stroke();
  text(ctx, `🐝 Lebah: ${beeCount(world)}`, side.x + 18, bcY + 16, 13, PALETTE.ink);
  text(ctx, 'tanam 🌻 mekar = +cepat', side.x + 18, bcY + 36, 11, PALETTE.muted, 'normal');
  ctx.fillStyle = '#fff8e7';
  rr(ctx, side.x + 188, bcY, 176, 52, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  rr(ctx, side.x + 188, bcY, 176, 52, 8);
  ctx.stroke();
  text(ctx, `♻ Kompos: ${world.compost}`, side.x + 198, bcY + 16, 13, PALETTE.ink);
  text(ctx, 'panen 2× = +1 kompos', side.x + 198, bcY + 36, 11, PALETTE.muted, 'normal');
  // Buttons.
  const rb = zones.buttons.refill;
  ctx.fillStyle = PALETTE.water;
  rr(ctx, rb.x, rb.y, rb.w, rb.h, 10);
  ctx.fill();
  text(ctx, `💧 Isi Kaleng (${world.can.pours}/${world.can.max})`, rb.x + rb.w / 2, rb.y + rb.h / 2, 13, '#fff', 'bold', 'center');
  const eb = zones.buttons.endDay;
  ctx.fillStyle = PALETTE.terracotta;
  rr(ctx, eb.x, eb.y, eb.w, eb.h, 10);
  ctx.fill();
  text(ctx, '🌙 Akhiri Hari ⏎', eb.x + eb.w / 2, eb.y + eb.h / 2, 13, '#fff', 'bold', 'center');
  const mb = zones.buttons.mute;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, mb.x, mb.y, mb.w, mb.h, 8);
  ctx.fill();
  text(ctx, world.muted ? '🔇' : '🔊', mb.x + 16, mb.y + 17, 15, '#fff', 'normal', 'center');
}

function drawToolbar(ctx, world, zones) {
  const tb = LAYOUT.toolbar;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, tb.x, tb.y, tb.w, tb.h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  rr(ctx, tb.x, tb.y, tb.w, tb.h, 14);
  ctx.stroke();
  const tools = [
    { id: 'seed', icon: '🌱', label: 'Tanam (1-8)', hint: world.selectedCrop ? cropById(world.selectedCrop).name : '' },
    { id: 'water', icon: '🚿', label: 'Siram (W)', hint: `kaleng ${world.can.pours}/${world.can.max}` },
    { id: 'harvest', icon: '🧺', label: 'Panen (H)', hint: 'tanaman siap' },
    { id: 'compost', icon: '♻', label: 'Kompos (K)', hint: `punya ${world.compost}` },
  ];
  zones.tools.forEach((z, k) => {
    const tool = tools[k];
    const active = world.tool === tool.id;
    ctx.fillStyle = active ? '#ffe9a8' : '#fff';
    rr(ctx, z.x, z.y, z.w, z.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.terracotta : PALETTE.panelEdge;
    ctx.lineWidth = active ? 3 : 1;
    rr(ctx, z.x, z.y, z.w, z.h, 10);
    ctx.stroke();
    if (tool.id === 'water') drawWateringCan(ctx, z.x + 26, z.y + 32, 0.9);
    else text(ctx, tool.icon, z.x + 26, z.y + 32, 22, '#000', 'normal', 'center');
    text(ctx, tool.label, z.x + 52, z.y + 22, 14, PALETTE.ink);
    text(ctx, tool.hint, z.x + 52, z.y + 44, 11, active ? PALETTE.terracotta : PALETTE.muted, 'bold');
    if (tool.id === 'water' && active) text(ctx, 'DI TANGAN ✋', z.x + z.w - 10, z.y + 14, 10, PALETTE.terracotta, 'bold', 'right');
  });
  text(ctx, 'Spasi = akhiri hari', tb.x + 664, tb.y + 30, 11, PALETTE.muted, 'normal', 'left');
  text(ctx, 'Siram saat tanah kering.', tb.x + 664, tb.y + 52, 11, PALETTE.muted, 'normal', 'left');
}

function drawBees(ctx, world, zones, t) {
  const bees = beeCount(world);
  if (bees === 0) return;
  const suns = [];
  world.beds.forEach((b, i) => {
    if (b.crop === 'matahari' && growthStage(b) >= 2) suns.push(zones.beds[i]);
  });
  for (let k = 0; k < bees; k += 1) {
    const home = suns[k % suns.length];
    const cx = home.x + home.w / 2;
    const cy = home.y + 78;
    const a = t * 0.9 + k * 2.1;
    drawBee(ctx, cx + Math.cos(a) * 46, cy + Math.sin(a * 1.3) * 16, t + k, 1);
  }
  // Hive on the side of the beds.
  ctx.fillStyle = '#e9a319';
  rr(ctx, 856, 120, 20, 46, 6);
  ctx.fill();
  ctx.fillStyle = '#8a5a12';
  ctx.fillRect(856, 134, 20, 3);
  ctx.fillRect(856, 150, 20, 3);
  text(ctx, '🐝', 866, 108, 16, '#000', 'normal', 'center');
}

function drawToasts(ctx, world) {
  const now = Date.now();
  world.toasts = world.toasts.filter((toast) => now - toast.at < 4000);
  world.toasts.forEach((toast, k) => {
    const age = now - toast.at;
    const alpha = age > 3000 ? 1 - (age - 3000) / 1000 : 1;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(59,47,35,0.9)';
    const w = ctx.measureText(toast.text).width + 24;
    rr(ctx, 24, 648 - k * 30, Math.min(560, 200 + toast.text.length * 7), 24, 12);
    ctx.fill();
    text(ctx, toast.text, 36, 648 - k * 30 + 12, 13, '#fff8e7', 'normal');
    ctx.globalAlpha = 1;
  });
}

function overlayBox(ctx, title, lines, buttonLabel, buttonRect) {
  ctx.fillStyle = 'rgba(30,20,10,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 640;
  const h = 150 + lines.length * 30;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2 - 30;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.terracotta;
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 16);
  ctx.stroke();
  text(ctx, title, x + w / 2, y + 44, 26, PALETTE.ink, 'bold', 'center');
  lines.forEach((line, k) => {
    text(ctx, line, x + w / 2, y + 88 + k * 30, 15, PALETTE.ink, 'normal', 'center');
  });
  ctx.fillStyle = PALETTE.terracotta;
  rr(ctx, buttonRect.x, buttonRect.y, buttonRect.w, buttonRect.h, 10);
  ctx.fill();
  text(ctx, buttonLabel, buttonRect.x + buttonRect.w / 2, buttonRect.y + buttonRect.h / 2, 16, '#fff', 'bold', 'center');
}

export function render(ctx, world, mouse, t) {
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const zones = computeZones(world);
  drawTopBar(ctx, world);
  zones.beds.forEach((rect, i) => drawBed(ctx, world, i, rect, t));
  drawSidePanel(ctx, world, zones);
  drawToolbar(ctx, world, zones);
  drawBees(ctx, world, zones, t);
  drawToasts(ctx, world);
  // Watering can follows the mouse while the water tool is in hand.
  if (world.tool === 'water' && mouse.inside) {
    drawWateringCan(ctx, mouse.x, mouse.y - 6, 1.1);
    if (mouse.overBed >= 0) {
      ctx.fillStyle = 'rgba(74,144,217,0.5)';
      for (let d = 0; d < 3; d += 1) {
        ctx.beginPath();
        ctx.arc(mouse.x + 26 + d * 7, mouse.y + 12 + ((t * 40 + d * 13) % 26), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (world.phase === 'help') {
    overlayBox(ctx, '🌻 Selamat datang di Kebun Hujan & Lebah!',
      ['Tanam benih, siram dengan kaleng, panen saat siap — lalu jual di Hari Pasar.',
       'Hujan menyiram gratis. Lebah dari bunga matahari bikin tetangga tumbuh lebih cepat.',
       'Kompos menyuburkan tanah selamanya. Hati-hati hama & badai!',
       'Kumpulkan 120 koin sebelum Hari ke-28 untuk memenangkan Festival Panen.'],
      '🌱 Mulai Berkebun', zones.buttons.helpStart);
  } else if (world.phase === 'night') {
    overlayBox(ctx, `🌙 Malam Hari ke-${world.day - 1} — besok ${forecastFor(world.seed, world.day)[0].label}`,
      world.nightReport.length ? world.nightReport.slice(0, 5) : ['Semua tanaman tidur nyenyak.'],
      `☀ Lanjut ke Hari ${world.day}`, zones.buttons.nightNext);
  } else if (world.phase === 'market' && world.marketReport) {
    overlayBox(ctx, `🧺 Hari Pasar — ${world.marketReport.season}`,
      [...world.marketReport.lines.slice(0, 4),
       world.marketReport.sold === 0 ? 'Tidak ada panen terjual hari ini.' : `Terjual ${world.marketReport.sold} hasil panen.`,
       `Total: +${world.marketReport.total} koin  •  Saldo: 🪙${world.coins}`],
      'Lanjut Berkebun →', zones.buttons.marketNext);
  } else if (world.phase === 'festival') {
    overlayBox(ctx, world.festivalWon ? '🎉 FESTIVAL PANEN — KAMU MENANG!' : '🌾 Festival Panen selesai',
      [world.festivalWon
        ? `Kamu mengumpulkan 🪙${world.coins} — target ${world.goal} tercapai!`
        : `Kamu mengumpulkan 🪙${world.coins} dari target ${world.goal} — coba lagi!`,
       `Ditanam: ${world.stats.planted} • Disiram: ${world.stats.watered} • Dipanen: ${world.stats.harvested}`,
       `Koin dari jualan & pesanan: 🪙${world.stats.earned}`],
      '🔄 Main Lagi', zones.buttons.festivalAgain);
  }
  return zones;
}
