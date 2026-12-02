// Kebun Hujan & Lebah — config: crops, seasons, weather, prices, layout.
// One clear job: every tunable number of the game lives here, nowhere else.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT; // 28
export const FESTIVAL_GOAL_COINS = 120;
export const START_COINS = 40;
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const CAN_MAX_POURS = 6;
export const WATER_PER_POUR = 45;
export const MOISTURE_DECAY_PER_DAY = 15;
export const MOISTURE_GROWTH_MIN = 25;

// Seasons in order. label: short name shown on the calendar strip.
export const SEASONS = [
  { id: 'semi', label: 'SEMI', full: 'Musim Semi', color: '#7fb069', dark: '#4a7c3a', weather: { cerah: 30, berawan: 30, hujan: 30, badai: 10 } },
  { id: 'panas', label: 'PANAS', full: 'Musim Panas', color: '#f4a259', dark: '#c47a2e', weather: { cerah: 45, berawan: 20, hujan: 15, badai: 10, kemarau: 10 } },
  { id: 'gugur', label: 'GUGUR', full: 'Musim Gugur', color: '#bc6c25', dark: '#8a4d16', weather: { cerah: 30, berawan: 30, hujan: 30, badai: 10 } },
  { id: 'dingin', label: 'DINGIN', full: 'Musim Dingin', color: '#8ecae6', dark: '#4a7fa5', weather: { cerah: 35, berawan: 35, hujan: 20, badai: 10 } },
];

export function seasonOfDay(day) {
  return SEASONS[Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

// Weather table: what each kind of day does when the day begins.
export const WEATHER = {
  cerah: { label: 'Cerah', icon: '☀', moisture: -5, blurb: 'Matahari terik, tanah cepat kering.' },
  berawan: { label: 'Berawan', icon: '☁', moisture: 0, blurb: 'Awan teduh, tanah tenang.' },
  hujan: { label: 'Hujan', icon: '🌧', moisture: 45, blurb: 'Hujan menyiram semua bedeng gratis!' },
  badai: { label: 'Badai', icon: '⛈', moisture: 20, blurb: 'Badai merusak 2 tanaman!' },
  kemarau: { label: 'Kemarau', icon: '🔥', moisture: -25, blurb: 'Kemarau mengeringkan tanah!' },
};

// Crops. need = growth points to ripen. seasons = where it grows full speed.
// Off-season it grows at half speed; in Dingin only hardy crops grow at all.
export const CROPS = [
  { id: 'lobak', name: 'Lobak', emoji: '🥕', leaf: '#5da24a', fruit: '#e4572e', need: 2, seasons: ['semi', 'panas', 'gugur', 'dingin'], hardy: true, seedPrice: 2, sellPrice: 5, blurb: 'Paling cepat panen.' },
  { id: 'selada', name: 'Selada', emoji: '🥬', leaf: '#7fbf5a', fruit: '#a8d88a', need: 3, seasons: ['semi', 'gugur'], hardy: false, seedPrice: 3, sellPrice: 7, blurb: 'Suka sejuk Semi & Gugur.' },
  { id: 'matahari', name: 'Bunga Matahari', short: 'Matahari', emoji: '🌻', leaf: '#4e9b47', fruit: '#f7c948', need: 3, seasons: ['semi', 'panas'], hardy: false, seedPrice: 4, sellPrice: 6, blurb: 'Mekar memanggil lebah!' },
  { id: 'wortel', name: 'Wortel', emoji: '🥕', leaf: '#3e8e41', fruit: '#f4842c', need: 4, seasons: ['gugur', 'dingin'], hardy: true, seedPrice: 3, sellPrice: 8, blurb: 'Tahan dingin, manis di Gugur.' },
  { id: 'cabai', name: 'Cabai', emoji: '🌶', leaf: '#2f7d32', fruit: '#d7263d', need: 4, seasons: ['panas'], hardy: false, seedPrice: 5, sellPrice: 12, blurb: 'Pedas, cuma mau Panas.' },
  { id: 'tomat', name: 'Tomat', emoji: '🍅', leaf: '#3a7d44', fruit: '#e63946', need: 5, seasons: ['panas'], hardy: false, seedPrice: 6, sellPrice: 15, blurb: 'Primadona Musim Panas.' },
  { id: 'stroberi', name: 'Stroberi', emoji: '🍓', leaf: '#4c9a4c', fruit: '#ef476f', need: 6, seasons: ['semi', 'panas'], hardy: false, seedPrice: 8, sellPrice: 18, blurb: 'Manis, lambat, mahal.' },
  { id: 'labu', name: 'Labu', emoji: '🎃', leaf: '#55803a', fruit: '#f48c06', need: 7, seasons: ['gugur'], hardy: false, seedPrice: 9, sellPrice: 22, blurb: 'Raja Gugur, panen paling lama.' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

// Short display name for tight spaces (bed headers, shop rows).
export function cropShort(crop) {
  return crop.short || crop.name;
}

// Layout (canvas pixels, 1280x800). Beds are the hero: big and left.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 96 },
  beds: { x: 24, y: 112, cellW: 206, cellH: 168, gapX: 10, gapY: 12 },
  side: { x: 884, y: 112, w: 372 },
  toolbar: { x: 24, y: 700, w: 832, h: 84 },
};

// Palette: warm terracotta + deep green, the garden's own colours.
export const PALETTE = {
  bg: '#f6ead1',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#3b2f23',
  muted: '#8a7a63',
  green: '#2f6b3a',
  greenLight: '#7fb069',
  terracotta: '#c96f3f',
  gold: '#e9a319',
  soil: '#7a5230',
  soilDark: '#5d3d22',
  soilWet: '#4a2f1a',
  water: '#4a90d9',
  red: '#d7263d',
};
