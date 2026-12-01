# Comet Courier

[![best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/hermansto/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/hermansto/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Comet Courier** is a complete original arcade game that runs offline in
desktop Chrome from static files: pilot a courier ship through an asteroid
field, collect parcels, dodge the rocks, and survive waves that get faster
and denser. One rule learned in ten seconds — grab the glowing parcels,
don't touch the rocks — with a scoring system that pays for risk: chain
parcels into a combo up to x5, graze a rock for a NEAR MISS bonus, and hunt
gold parcels that pay triple.

- **Controls:** Arrows / WASD or mouse — steer the ship. Enter or click to
  launch, R for instant restart, P to pause, M to mute.
- **Depth:** 3 lives, escalating waves with a clear bonus, near-miss risk
  scoring, combo window, gold parcels, and a cause of death on the game-over
  screen ("ROCK IMPACT" / "MOLTEN ROCK IMPACT") so every death is explained.
- **Look:** high-contrast neon-on-dark — a cyan courier dart with an engine
  flame, tumbling polygon rocks, glowing parcels, parallax starfield and
  nebula, screen shake and a damage flash on every hit. All art is drawn in
  code on canvas; all sounds are tiny synthesised WebAudio blips.
- **Tech:** no libraries, no network requests, no eval, no service worker,
  no cookies. Static files under `game/` only.

## Play it

Serve `game/` with any static server and open `index.html`, for example:

```sh
cd game && python3 -m http.server 8080
```

then open http://localhost:8080 in desktop Chrome.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with `buildDossier`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html` — the page; loads `src/main.js` as a module.
- `game/src/config.js` — every tuning number in one place.
- `game/src/random.js` — seeded RNG and rock outlines.
- `game/src/audio.js` — synthesised WebAudio sound effects.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/world.js` — ship, rocks, parcels, waves, collisions, scoring.
- `game/src/render.js` — all canvas drawing, including the HUD.
- `game/src/main.js` — the game loop and its states.
- `screenshots/` — real renders of the game's own code in a browser.

## Screenshots

`?shot=` stages a real game state for a screenshot: `title`, `play`,
`wave` (with `&wave=5&score=…`), `nearmiss`, and `over` (with
`&score=…&wave=…`), each with an optional `&seed=` for a reproducible field.
