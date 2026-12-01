// Comet Courier — tuning constants. One place holds every number that
// shapes how the game feels, so a balance pass touches this file only.

export const VIEW = {
  width: 960,
  height: 640,
  hudHeight: 64,
};

export const SHIP = {
  radius: 16,
  accel: 2400,
  maxSpeed: 380,
  drag: 0.86,
  startLives: 3,
  invulnerableSeconds: 2.0,
  respawnX: 480,
  respawnY: 520,
};

export const ROCKS = {
  // Spawn pacing per wave: interval shrinks and speed grows as waves climb.
  baseInterval: 1.45,
  intervalPerWave: 0.11,
  minInterval: 0.5,
  baseSpeed: 95,
  speedPerWave: 20,
  maxSpeed: 340,
  baseRadius: 34,
  radiusJitter: 16,
  // How many rocks a wave throws before the wave-clear bonus lands.
  rocksPerWave: 12,
  rocksPerWaveExtra: 4,
};

export const PARCELS = {
  interval: 2.1,
  radius: 15,
  fallSpeed: 70,
  basePoints: 100,
  comboWindow: 4.0,
  comboMax: 5,
};

export const SCORING = {
  nearMissPoints: 25,
  nearMissRadius: 52,
  waveClearBase: 250,
  survivalPerSecond: 2,
};

export const PALETTE = {
  backgroundTop: '#070a1e',
  backgroundBottom: '#12082e',
  nebulaA: 'rgba(88, 40, 180, 0.20)',
  nebulaB: 'rgba(20, 120, 160, 0.16)',
  nebulaC: 'rgba(200, 60, 120, 0.12)',
  ship: '#37f6e8',
  shipCore: '#eafffb',
  flame: '#ff9a2e',
  rock: '#8d7f9e',
  rockDark: '#5c5170',
  rockHot: '#ff5d3a',
  parcel: '#ffc93a',
  parcelGlow: 'rgba(255, 201, 58, 0.55)',
  hudText: '#f2f6ff',
  hudDim: '#8fa3c8',
  danger: '#ff4d6d',
  good: '#7dff9b',
  banner: '#ffd23a',
};
