// Comet Courier — the world: ship, rocks, parcels, particles, waves and
// scoring. One step() advances everything a fixed slice of time; the
// renderer only reads this state, it never mutates it.

import { VIEW, SHIP, ROCKS, PARCELS, SCORING } from './config.js';
import { range, pick, chance, rockOutline } from './random.js';

export class World {
  constructor(rng, sounds) {
    this.rng = rng;
    this.sounds = sounds;
    this.reset();
  }

  reset() {
    this.score = 0;
    this.wave = 1;
    this.lives = SHIP.startLives;
    this.parcelsCollected = 0;
    this.nearMisses = 0;
    this.rocksDodged = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.waveRocksLeft = this.rocksForWave(1);
    this.rockTimer = 0.6;
    this.parcelTimer = 1.2;
    this.waveBanner = 0;
    this.bannerText = '';
    this.shake = 0;
    this.flash = 0;
    this.time = 0;
    this.deathCause = '';
    this.ship = {
      x: SHIP.respawnX,
      y: SHIP.respawnY,
      vx: 0,
      vy: 0,
      angle: 0,
      invulnerable: 0,
      thrusting: false,
    };
    this.rocks = [];
    this.parcels = [];
    this.particles = [];
    this.popups = [];
    this.stars = [];
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i < 42; i++) {
        this.stars.push({
          x: this.rng() * VIEW.width,
          y: this.rng() * VIEW.height,
          layer,
          size: 0.6 + layer * 0.7,
          twinkle: this.rng() * Math.PI * 2,
        });
      }
    }
    this.showWaveBanner(`WAVE ${this.wave}`);
  }

  rocksForWave(wave) {
    return ROCKS.rocksPerWave + ROCKS.rocksPerWaveExtra * (wave - 1);
  }

  rockInterval() {
    return Math.max(
      ROCKS.minInterval,
      ROCKS.baseInterval - ROCKS.intervalPerWave * (this.wave - 1),
    );
  }

  rockSpeed() {
    return Math.min(
      ROCKS.maxSpeed,
      ROCKS.baseSpeed + ROCKS.speedPerWave * (this.wave - 1),
    );
  }

  showWaveBanner(text) {
    this.bannerText = text;
    this.waveBanner = 2.2;
  }

  spawnRock() {
    const radius = ROCKS.baseRadius + range(this.rng, -ROCKS.radiusJitter, ROCKS.radiusJitter);
    const speed = this.rockSpeed() * range(this.rng, 0.85, 1.25);
    const fromLeft = chance(this.rng, 0.5);
    this.rocks.push({
      x: fromLeft ? -radius : range(this.rng, 60, VIEW.width - 60),
      y: fromLeft ? range(this.rng, 90, 300) : -radius,
      vx: fromLeft ? speed * range(this.rng, 0.5, 0.9) : range(this.rng, -30, 30),
      vy: speed * range(this.rng, 0.75, 1.1),
      radius,
      angle: this.rng() * Math.PI * 2,
      spin: range(this.rng, -1.4, 1.4),
      outline: rockOutline(this.rng, 9, radius),
      hot: chance(this.rng, 0.12),
      nearMissed: false,
    });
  }

  spawnParcel() {
    this.parcels.push({
      x: range(this.rng, 50, VIEW.width - 50),
      y: -20,
      vy: PARCELS.fallSpeed * range(this.rng, 0.8, 1.2),
      vx: range(this.rng, -18, 18),
      radius: PARCELS.radius,
      bob: this.rng() * Math.PI * 2,
      kind: pick(this.rng, ['standard', 'standard', 'standard', 'gold']),
    });
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = this.rng() * Math.PI * 2;
      const v = speed * range(this.rng, 0.3, 1);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: range(this.rng, 0.3, 0.8),
        maxLife: 0.8,
        size: range(this.rng, 1.5, 3.5),
        color,
      });
    }
  }

  popup(x, y, text, color) {
    this.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  collectParcel(parcel) {
    this.combo = this.comboTimer > 0 ? Math.min(this.combo + 1, PARCELS.comboMax) : 1;
    this.comboTimer = PARCELS.comboWindow;
    const value = PARCELS.basePoints * this.combo * (parcel.kind === 'gold' ? 3 : 1);
    this.score += value;
    this.parcelsCollected++;
    const label = parcel.kind === 'gold' ? `GOLD PARCEL +${value}` : `PARCEL +${value}`;
    this.popup(parcel.x, parcel.y - 18, this.combo > 1 ? `${label}  x${this.combo}` : label, '#ffc93a');
    this.burst(parcel.x, parcel.y, '#ffc93a', 14, 160);
    this.sounds.pickup(this.combo);
  }

  hitRock(rock) {
    this.lives--;
    this.deathCause = rock.hot ? 'MOLTEN ROCK IMPACT' : 'ROCK IMPACT';
    this.shake = 0.55;
    this.flash = 0.6;
    this.combo = 0;
    this.comboTimer = 0;
    this.burst(this.ship.x, this.ship.y, '#ff4d6d', 34, 300);
    this.burst(this.ship.x, this.ship.y, '#37f6e8', 18, 200);
    this.sounds.hit();
    if (this.lives > 0) {
      this.ship.x = SHIP.respawnX;
      this.ship.y = SHIP.respawnY;
      this.ship.vx = 0;
      this.ship.vy = 0;
      this.ship.invulnerable = SHIP.invulnerableSeconds;
      this.popup(this.ship.x, this.ship.y - 40, `HULL HIT — ${this.lives} ${this.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`, '#ff4d6d');
    }
  }

  // Advances the world dt seconds. Returns 'over' the moment the last life
  // is lost, 'wave' when a wave clears, and 'playing' otherwise.
  step(dt, thrust) {
    this.time += dt;
    if (this.waveBanner > 0) this.waveBanner -= dt;
    if (this.shake > 0) this.shake -= dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    // Survival trickles points so staying alive always pays a little.
    this.score += SCORING.survivalPerSecond * dt;

    const ship = this.ship;
    if (ship.invulnerable > 0) ship.invulnerable -= dt;

    // Steering: thrust accelerates the ship, drag bleeds speed off.
    if (thrust) {
      ship.vx += thrust.x * SHIP.accel * dt;
      ship.vy += thrust.y * SHIP.accel * dt;
      ship.angle = Math.atan2(thrust.y, thrust.x) + Math.PI / 2;
      ship.thrusting = true;
      if (chance(this.rng, 0.7)) {
        this.particles.push({
          x: ship.x - Math.sin(ship.angle) * 18,
          y: ship.y + Math.cos(ship.angle) * 18,
          vx: -thrust.x * 90 + range(this.rng, -20, 20),
          vy: -thrust.y * 90 + range(this.rng, -20, 20),
          life: 0.35,
          maxLife: 0.35,
          size: range(this.rng, 2, 4),
          color: '#ff9a2e',
        });
      }
    } else {
      ship.thrusting = false;
    }
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.vx *= Math.pow(SHIP.drag, dt * 60);
    ship.vy *= Math.pow(SHIP.drag, dt * 60);
    ship.x = Math.max(20, Math.min(VIEW.width - 20, ship.x + ship.vx * dt));
    ship.y = Math.max(VIEW.hudHeight + 16, Math.min(VIEW.height - 20, ship.y + ship.vy * dt));

    // Spawning.
    this.rockTimer -= dt;
    if (this.rockTimer <= 0 && this.waveRocksLeft > 0) {
      this.spawnRock();
      this.waveRocksLeft--;
      this.rockTimer = this.rockInterval() * range(this.rng, 0.8, 1.25);
    }
    this.parcelTimer -= dt;
    if (this.parcelTimer <= 0) {
      this.spawnParcel();
      this.parcelTimer = PARCELS.interval * range(this.rng, 0.8, 1.3);
    }

    // Rocks drift, spin and leave the field at the bottom or the sides.
    for (const rock of this.rocks) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      const gap = Math.hypot(rock.x - ship.x, rock.y - ship.y);
      if (!rock.nearMissed && gap < rock.radius + SCORING.nearMissRadius && gap > rock.radius + SHIP.radius) {
        rock.nearMissed = true;
        this.nearMisses++;
        this.score += SCORING.nearMissPoints;
        this.popup(ship.x, ship.y - 34, `NEAR MISS +${SCORING.nearMissPoints}`, '#7dff9b');
        this.sounds.nearMiss();
      }
      if (ship.invulnerable <= 0 && gap < rock.radius + SHIP.radius - 4) {
        this.hitRock(rock);
        if (this.lives <= 0) return 'over';
      }
    }
    this.rocks = this.rocks.filter((rock) => {
      const out = rock.y - rock.radius > VIEW.height || rock.x - rock.radius > VIEW.width || rock.x + rock.radius < 0;
      if (out) this.rocksDodged++;
      return !out;
    });

    // Parcels drift down and bob; touching one collects it.
    for (const parcel of this.parcels) {
      parcel.bob += dt * 3;
      parcel.x += parcel.vx * dt;
      parcel.y += parcel.vy * dt;
      if (Math.hypot(parcel.x - ship.x, parcel.y - ship.y) < parcel.radius + SHIP.radius) {
        this.collectParcel(parcel);
        parcel.taken = true;
      }
    }
    this.parcels = this.parcels.filter((p) => !p.taken && p.y - p.radius < VIEW.height + 40);

    // Particles and popups fade.
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.popups) {
      p.y -= 34 * dt;
      p.life -= dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);

    // The wave clears once its rocks are all spawned and none remain.
    if (this.waveRocksLeft <= 0 && this.rocks.length === 0) {
      const bonus = SCORING.waveClearBase * this.wave;
      this.score += bonus;
      this.sounds.waveClear();
      this.wave++;
      this.waveRocksLeft = this.rocksForWave(this.wave);
      this.rockTimer = 1.0;
      this.showWaveBanner(`WAVE ${this.wave} — CLEAR BONUS +${bonus}`);
      return 'wave';
    }
    return 'playing';
  }
}
