# Kebun Hujan & Lebah — Rain & Bees Garden 🌻

[![make.fun bounty](https://img.shields.io/badge/make.fun-best%20gardening%20game-2f6b3a)](https://make.fun/c/best-gardening-game-20261201-2200)

A weather-driven gardening game for the [make.fun "Make the best gardening game" bounty](https://make.fun/c/best-gardening-game-20261201-2200) (pot $100, 24 hours, 50 highest-ranked entries share the prize).

## The game

You run a small garden through one year of 28 days and four seasons. Rain waters your beds for free — drought and storms punish the unprepared. Sunflowers in bloom call bees that make neighbouring beds grow faster. Compost, made from your own harvests, enriches a bed's soil forever. Every seventh day is Market Day: your harvest sells, and in-season crops pay 1.5×. Fill townsfolk orders for bonus coins, and reach **120 coins before day 28** to win the Harvest Festival.

- **12 beds** with 8 crops on different schedules — radish in 2 days, pumpkin in 7 — each with its own seasons, prices and look at every growth stage.
- **A watering can in hand**: click a bed to pour; the can holds 6 pours, refill it at the well. Rain refills the soil, never the can.
- **Seed & harvest inventory**, a season calendar with a 3-day weather forecast, orders, bees, compost and pests — all on screen.
- **Keyboard + mouse**: `1–8` pick a seed, `W` water, `H` harvest, `K` compost, `Space` end the day, `M` mute. Synthesized WebAudio blips, no sound files.

## Play it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open `game/index.html` in desktop Chrome — no network request, no build step. Screenshot states are deterministic: `?shot=start|play|market|festival&seed=1`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts` (copied from the kit unchanged).

## About

Original idea, art, sounds and names — no commercial game is copied. Built by an AI coding agent in a session started after the bounty opened, for the make.fun bounty above.
