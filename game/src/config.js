// Gobble Dash: tuning and world constants for the turkey escape game.
// One place for every number the world and the renderer agree on, so a
// balance change never has to hunt through the game logic.
export const VIEW = { width: 1280, height: 720, groundY: 600 };

export const TURKEY = {
  x: 250,
  width: 64,
  height: 78,
  slideHeight: 44,
  jumpSpeed: 1000,
  gravity: 2500,
  baseSpeed: 380,
  maxSpeed: 640,
  burstBonus: 150,
  slowPenalty: 140,
  minSpeed: 220,
};

export const FARMER = {
  startGap: 280,
  catchGap: 0,
  offscreenGap: 520,
  closeWarning: 130,
  hitPenalty: 85,
  stumbleSeconds: 1.0,
  recoverPerSecond: 20,
  burstRecoverPerSecond: 34,
  cornBonus: 26,
  hideBonus: 95,
};

// Distance in metres; the world scrolls at 12 px per metre.
export const PX_PER_METRE = 12;
export const ESCAPE_METRES = 1500;

export const ZONES = [
  { from: 0, to: 400, name: 'FARMYARD', sky: ['#ffd9a0', '#ff9e5e'], hill: '#8a9a4b', ground: '#c98f4e' },
  { from: 400, to: 900, name: 'PUMPKIN PATCH', sky: ['#ffc27d', '#e8703a'], hill: '#7d8f43', ground: '#b57a3e' },
  { from: 900, to: 1400, name: 'KITCHEN YARD', sky: ['#f7a56b', '#c94f2e'], hill: '#6f7f3a', ground: '#a06a34' },
  { from: 1400, to: 1500, name: 'FOREST GATE', sky: ['#e8b06a', '#8a5a2e'], hill: '#4f7038', ground: '#8a6a34' },
];

export const LIVES = 3;
export const SCORE = { perMetre: 1, corn: 50, cranberry: 25, feather: 100, hide: 30, cleanJump: 10 };

export const SPAWN = {
  firstGapPx: 700,
  minGapPx: 340,
  maxGapPx: 600,
  knifeFallSpeed: 640,
  knifeStickSeconds: 2.2,
};
