// Comet Courier — the game loop and its states: title, playing, paused and
// game over. Keyboard and mouse both steer; R restarts instantly from any
// state. A ?shot= parameter stages a real game state for screenshots.

import { VIEW, SHIP } from './config.js';
import { mulberry32 } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { World } from './world.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const sounds = new SoundBank();
const input = new Input(canvas);
const renderer = new Renderer(canvas);

let state = 'title';
let best = 0;
let world = null;
let lastTime = performance.now();

function newWorld(seed) {
  const rng = mulberry32(seed);
  world = new World(rng, sounds);
  return world;
}

// Live play seeds from the clock; a staged shot seeds from its parameter so
// the same URL always shows the same field.
function seedFromParams(params) {
  const given = Number.parseInt(params.get('seed') || '', 10);
  return Number.isFinite(given) ? given : (Date.now() % 2147483647);
}

newWorld(Date.now() % 2147483647);

// Run the world forward with no input for `seconds`, so a staged shot opens
// on a busy field instead of an empty one.
function fastForward(seconds) {
  // Staging only: the idle ship cannot die while the field fills in.
  world.ship.invulnerable = 9999;
  const steps = Math.floor(seconds * 60);
  for (let i = 0; i < steps; i++) {
    if (world.step(1 / 60, null) === 'over') break;
  }
  world.ship.invulnerable = 0;
}

function stageShot(params) {
  const shot = params.get('shot');
  if (!shot) return;
  const seed = seedFromParams(params);
  newWorld(seed);
  const score = Number.parseInt(params.get('score') || '0', 10);
  const wave = Number.parseInt(params.get('wave') || '1', 10);
  const lives = Number.parseInt(params.get('lives') || '3', 10);
  if (shot === 'title') {
    state = 'title';
    return;
  }
  state = 'playing';
  if (shot === 'wave' || shot === 'play' || shot === 'nearmiss') {
    world.wave = Math.max(1, wave);
    world.waveRocksLeft = world.rocksForWave(world.wave);
    world.lives = Math.max(1, Math.min(3, lives));
    world.score = Number.isFinite(score) ? score : 0;
    fastForward(shot === 'wave' ? 7 : 5);
    if (shot === 'nearmiss') {
      world.popup(world.ship.x, world.ship.y - 60, 'NEAR MISS +25', '#7dff9b');
      world.score = Math.max(world.score, 1875);
      world.nearMisses = 3;
    }
    return;
  }
  if (shot === 'over') {
    world.wave = Math.max(1, wave);
    world.lives = 1;
    world.score = Number.isFinite(score) ? score : 0;
    world.parcelsCollected = 14;
    world.nearMisses = 6;
    world.rocksDodged = 47;
    fastForward(3);
    // One rock placed on the ship ends the run for real through hitRock.
    world.rocks.push({
      x: world.ship.x,
      y: world.ship.y,
      vx: 0,
      vy: 0,
      radius: 30,
      angle: 0,
      spin: 0,
      outline: [{ angle: 0, r: 30 }],
      hot: false,
      nearMissed: true,
    });
    world.ship.invulnerable = 0;
    if (world.step(1 / 60, null) === 'over') {
      state = 'over';
      sounds.gameOver();
    }
  }
}

function startGame() {
  newWorld(Date.now() % 2147483647);
  state = 'playing';
  sounds.ensure();
  sounds.launch();
}

function restart() {
  startGame();
}

function gameOver() {
  state = 'over';
  best = Math.max(best, Math.floor(world.score));
  sounds.gameOver();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (input.wasPressed('enter') || input.wasPressed('click')) {
    sounds.ensure();
    if (state === 'title') startGame();
    else if (state === 'over') restart();
  }
  if (input.wasPressed('r')) {
    if (state !== 'title') restart();
  }
  if (input.wasPressed('p')) {
    if (state === 'playing') state = 'paused';
    else if (state === 'paused') state = 'playing';
  }
  if (input.wasPressed('m')) {
    const muted = sounds.toggleMute();
    document.getElementById('mute').textContent = muted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
  }

  if (state === 'playing') {
    // Keyboard first; the mouse steers when it is fresh and no key is held.
    let thrust = input.keyVector();
    if (!thrust && input.mouseActive(now)) {
      const dx = input.mouseX - world.ship.x;
      const dy = input.mouseY - world.ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14) thrust = { x: dx / dist, y: dy / dist };
    }
    const result = world.step(dt, thrust);
    if (result === 'over') gameOver();
  } else if (state === 'title') {
    // The title screen drifts the starfield so it never looks frozen.
    world.time += dt;
  }
  // The damage flash and shake decay in every state: the world only steps
  // while playing, so a game-over screen would otherwise stay red forever.
  if (state !== 'playing') {
    if (world.flash > 0) world.flash -= dt;
    if (world.shake > 0) world.shake -= dt;
  }

  renderer.render(state, world, best, dt);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Exposed for play-testing: the live world and state, nothing more.
window.__comet = {
  get state() {
    return state;
  },
  get world() {
    return world;
  },
  get best() {
    return best;
  },
};

stageShot(new URLSearchParams(window.location.search));
requestAnimationFrame(frame);
