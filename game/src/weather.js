// Kebun Hujan & Lebah — weather: one kind of day per day, forecast for 3 days.
// One clear job: turn (seed, day) into weather, and say what that weather does.

import { SEASONS, WEATHER, seasonOfDay } from './config.js';
import { pickWeighted, rngFor } from './random.js';

export function weatherForDay(seed, day) {
  const season = seasonOfDay(day);
  return pickWeighted(rngFor(seed, day, 7), season.weather);
}

// Today's weather plus the next two days, for the forecast strip.
export function forecastFor(seed, day) {
  const out = [];
  for (let d = day; d < day + 3; d += 1) {
    const key = d > 28 ? 'cerah' : weatherForDay(seed, d);
    out.push({ day: d, key, ...WEATHER[key] });
  }
  return out;
}

export function seasonLabel(day) {
  return seasonOfDay(day).full;
}

export function isMarketDay(day) {
  return day % 7 === 0;
}

export { SEASONS, WEATHER };
