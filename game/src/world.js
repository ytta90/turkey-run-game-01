// The world: the turkey, the farmer, the obstacles and the run itself.
// Pure state plus a step function, so the screenshot scenes can fast-forward
// a real game and the main loop just calls step() every frame.
import { VIEW, TURKEY, FARMER, PX_PER_METRE, ESCAPE_METRES, ZONES, LIVES, SCORE, SPAWN } from './config.js';
import { makeRng } from './rng.js';

export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_OVEN = 'oven';
export const KIND_LINE = 'line';
export const KIND_KNIFE_GROUND = 'knifeGround';
export const KIND_KNIFE_FALL = 'knifeFall';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_HAYSTACK = 'haystack';
export const KIND_CORN = 'corn';
export const KIND_CRANBERRY = 'cranberry';
export const KIND_FEATHER = 'feather';
export const KIND_GATE = 'gate';

export const EVENT_NONE = 0;
export const EVENT_PICKUP = 1;
export const EVENT_HIT = 2;
export const EVENT_HIDE = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_CLEAN_JUMP = 32;

const OBSTACLE_KINDS = [KIND_FENCE, KIND_BALE, KIND_OVEN, KIND_LINE, KIND_PUMPKIN];

function zoneFor(metres) {
  for (const zone of ZONES) {
    if (metres >= zone.from && metres < zone.to) return zone;
  }
  return ZONES[ZONES.length - 1];
}

function obstacleSize(kind) {
  switch (kind) {
    case KIND_FENCE: return { w: 46, h: 74 };
    case KIND_BALE: return { w: 66, h: 62 };
    case KIND_OVEN: return { w: 96, h: 110 };
    case KIND_LINE: return { w: 70, h: 96 };
    case KIND_PUMPKIN: return { w: 78, h: 54 };
    case KIND_KNIFE_GROUND: return { w: 26, h: 58 };
    default: return { w: 50, h: 60 };
  }
}

function pickObstacle(rng, metres) {
  const table = [KIND_FENCE, KIND_FENCE, KIND_BALE, KIND_PUMPKIN, KIND_LINE];
  if (metres > 250) table.push(KIND_FENCE, KIND_BALE);
  if (metres > 850) table.push(KIND_OVEN, KIND_OVEN, KIND_KNIFE_GROUND);
  if (metres > 1200) table.push(KIND_OVEN, KIND_KNIFE_GROUND, KIND_KNIFE_GROUND);
  return rng.pick(table);
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const state = freshState();
  let spawnX = VIEW.width + SPAWN.firstGapPx;
  let knifeTimer = 6;
  let hideTimer = 0;
  let lastObstacleKind = null;
  let gateSpawned = false;

  function freshState() {
    return {
      metres: 0,
      score: 0,
      lives: LIVES,
      gap: FARMER.startGap,
      farmerState: 'chase',
      turkey: {
        y: VIEW.groundY - TURKEY.height,
        vy: 0,
        onGround: true,
        sliding: false,
        slideTimer: 0,
        hidden: false,
        invulnerableTimer: 0,
        stumbleTimer: 0,
        runPhase: 0,
      },
      obstacles: [],
      pickups: [],
      particles: [],
      floats: [],
      speed: TURKEY.baseSpeed,
      zone: ZONES[0],
      time: 0,
      over: false,
      escaped: false,
      caught: false,
      best: 0,
    };
  }

  function reset(best = 0) {
    Object.assign(state, freshState());
    state.best = best;
    spawnX = VIEW.width + SPAWN.firstGapPx;
    knifeTimer = 6;
    hideTimer = 0;
    lastObstacleKind = null;
    gateSpawned = false;
    seedPickups();
  }

  function seedPickups() {
    for (let i = 0; i < 3; i += 1) {
      state.pickups.push({
        kind: KIND_CORN,
        x: 560 + i * 130,
        y: VIEW.groundY - 96,
        taken: false,
        bob: i * 1.3,
      });
    }
  }

  function addObstacle(kind, x) {
    const size = obstacleSize(kind);
    state.obstacles.push({
      kind,
      x,
      y: VIEW.groundY - size.h,
      w: size.w,
      h: size.h,
      passed: false,
      seed: rng.next() * 10,
    });
  }

  function addPickup(kind, x, y) {
    state.pickups.push({ kind, x, y, taken: false, bob: rng.next() * 6 });
  }

  function spawnAhead() {
    const metres = state.metres;
    if (metres >= ESCAPE_METRES - 60) {
      // The home straight: no more obstacles, only the forest gate.
      if (!gateSpawned) {
        state.obstacles.push({
          kind: KIND_GATE, x: VIEW.width + 260, y: VIEW.groundY - 210, w: 90, h: 210, passed: false, seed: 0,
        });
        gateSpawned = true;
      }
      // Keep the spawner ahead of the screen so the spawn loop can finish.
      spawnX = VIEW.width + 1200;
      return;
    }
    if (metres >= ESCAPE_METRES - 180) {
      // Quiet run-up: nothing new spawns, so the last stretch to the gate
      // is a clean sprint instead of a final ambush.
      spawnX = VIEW.width + 1200;
      return;
    }
    const difficulty = Math.min(1, metres / 1200);
    const gap = SPAWN.maxGapPx - difficulty * (SPAWN.maxGapPx - SPAWN.minGapPx);
    const x = spawnX;
    // Every placement advances the next spawn past it, so two obstacles can
    // never land on top of each other: the next spawn starts after the
    // furthest thing placed here.
    let furthest = x;
    const roll = rng.next();
    if (roll < 0.14 && metres > 120) {
      // A haystack to hide behind: the stealth choice.
      state.obstacles.push({
        kind: KIND_HAYSTACK, x, y: VIEW.groundY - 150, w: 120, h: 150, passed: false, seed: rng.next() * 10,
      });
      spawnX = x + 120 + gap + rng.range(0, 220);
      return;
    }
    let kind = pickObstacle(rng, metres);
    if (kind === lastObstacleKind && rng.chance(0.6)) kind = KIND_FENCE;
    lastObstacleKind = kind;
    addObstacle(kind, x);
    // Sometimes a second low obstacle right behind the first, for a combo.
    // It sits further than one jump's travel past the first, so the turkey
    // lands before it and can jump it too: a tighter pair is unjumpable.
    if (rng.chance(0.22 + difficulty * 0.2)) {
      const secondX = x + 340 + rng.range(0, 80);
      addObstacle(rng.chance(0.5) ? KIND_PUMPKIN : KIND_FENCE, secondX);
      furthest = Math.max(furthest, secondX);
    }
    // Pickups arc over low obstacles, or sit on the ground between them.
    if (rng.chance(0.55)) {
      const kind2 = rng.chance(0.12) ? KIND_FEATHER : rng.chance(0.3) ? KIND_CRANBERRY : KIND_CORN;
      addPickup(kind2, x + 90, kind === KIND_OVEN ? VIEW.groundY - 210 : VIEW.groundY - 96);
    } else if (rng.chance(0.5)) {
      addPickup(KIND_CORN, x + 260, VIEW.groundY - 96);
      addPickup(KIND_CORN, x + 320, VIEW.groundY - 96);
    }
    spawnX = furthest + gap + rng.range(0, 220);
  }

  function spawnKnife() {
    // Land well ahead of the turkey: it must be stuck in the ground, a
    // jumpable obstacle, before the turkey can reach it.
    const ahead = TURKEY.x + rng.range(620, 1000);
    state.obstacles.push({
      kind: KIND_KNIFE_FALL, x: ahead, y: -90, w: 26, h: 58, vy: SPAWN.knifeFallSpeed, passed: false, seed: rng.next() * 10,
    });
  }

  function turkeyBox() {
    const t = state.turkey;
    const h = t.sliding ? TURKEY.slideHeight : TURKEY.height;
    return { x: TURKEY.x, y: t.hidden ? -9999 : VIEW.groundY - h + (t.onGround ? 0 : t.y - (VIEW.groundY - TURKEY.height)), w: TURKEY.width, h };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function burstParticles(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: rng.range(-140, 140),
        vy: rng.range(-260, -40),
        life: rng.range(0.35, 0.8),
        maxLife: 0.8,
        color,
        size: rng.range(3, 8),
      });
    }
  }

  // One fixed step of the run. `move` is -1, 0 or 1 (slow, cruise, burst),
  // `jump` and `slide` are the intents for this step. Returns event flags.
  function step(dt, move, jump, slide) {
    if (state.over) return EVENT_NONE;
    let events = EVENT_NONE;
    const t = state.turkey;
    state.time += dt;

    // Speed and distance.
    let target = TURKEY.baseSpeed;
    if (move > 0) target = Math.min(TURKEY.maxSpeed, TURKEY.baseSpeed + TURKEY.burstBonus);
    if (move < 0) target = Math.max(TURKEY.minSpeed, TURKEY.baseSpeed - FARMER.slowPenalty);
    if (t.stumbleTimer > 0) target *= 0.55;
    if (t.hidden) target = 0;
    state.speed += (target - state.speed) * Math.min(1, dt * 6);
    const dx = state.speed * dt;
    state.metres += dx / PX_PER_METRE;
    state.score += dx / PX_PER_METRE * SCORE.perMetre;
    state.zone = zoneFor(state.metres);

    // The farmer closes in when the turkey dawdles, opens up when it runs.
    if (!t.hidden) {
      if (state.speed >= TURKEY.baseSpeed) state.gap += FARMER.recoverPerSecond * dt;
      else state.gap -= (FARMER.recoverPerSecond * 0.6) * dt;
      if (move > 0) state.gap += (FARMER.burstRecoverPerSecond - FARMER.recoverPerSecond) * dt;
    }
    state.gap = Math.min(900, state.gap);
    state.farmerState = state.gap < FARMER.closeWarning ? 'close' : 'chase';

    // Hiding.
    if (hideTimer > 0) {
      hideTimer -= dt;
      if (hideTimer <= 0) {
        t.hidden = false;
        state.gap += FARMER.hideBonus;
      }
    }

    // Jump / slide.
    if (jump && t.onGround && !t.hidden) {
      t.vy = -TURKEY.jumpSpeed;
      t.onGround = false;
      t.sliding = false;
    }
    if (slide && t.onGround && !t.hidden) {
      t.sliding = true;
      t.slideTimer = 0.55;
    }
    if (t.slideTimer > 0) {
      t.slideTimer -= dt;
      if (t.slideTimer <= 0) t.sliding = false;
    }
    if (!t.onGround) {
      t.vy += TURKEY.gravity * dt;
      t.y += t.vy * dt;
      if (t.y >= VIEW.groundY - TURKEY.height) {
        t.y = VIEW.groundY - TURKEY.height;
        t.vy = 0;
        t.onGround = true;
      }
    }
    t.runPhase += dt * (state.speed / 40);
    if (t.invulnerableTimer > 0) t.invulnerableTimer -= dt;
    if (t.stumbleTimer > 0) t.stumbleTimer -= dt;

    // Spawning ahead of the screen.
    spawnX -= dx;
    while (spawnX < VIEW.width + 240) spawnAhead();
    if (state.metres > 350) {
      knifeTimer -= dt;
      if (knifeTimer <= 0) {
        spawnKnife();
        knifeTimer = Math.max(3.0, 6.5 - state.metres / 500);
      }
    }

    // Move everything with the world.
    const box = turkeyBox();
    for (const o of state.obstacles) {
      o.x -= dx;
      if (o.kind === KIND_KNIFE_FALL) {
        o.y += o.vy * dt;
        if (o.y >= VIEW.groundY - o.h) {
          o.y = VIEW.groundY - o.h;
          o.kind = KIND_KNIFE_GROUND;
          o.stickTimer = SPAWN.knifeStickSeconds;
        }
      }
      if (o.kind === KIND_KNIFE_GROUND && o.stickTimer !== undefined) {
        o.stickTimer -= dt;
      }
    }
    for (const p of state.pickups) {
      p.x -= dx;
      p.bob += dt * 3;
    }
    state.obstacles = state.obstacles.filter((o) => o.x > -220 && !(o.kind === KIND_KNIFE_GROUND && o.stickTimer !== undefined && o.stickTimer <= 0));
    state.pickups = state.pickups.filter((p) => p.x > -60 && !p.taken);

    // Pickups.
    for (const p of state.pickups) {
      if (p.taken || t.hidden) continue;
      const py = p.y + Math.sin(p.bob) * 5;
      if (overlaps(box, { x: p.x - 14, y: py - 14, w: 28, h: 28 })) {
        p.taken = true;
        const value = p.kind === KIND_CORN ? SCORE.corn : p.kind === KIND_FEATHER ? SCORE.feather : SCORE.cranberry;
        state.score += value;
        state.gap = Math.min(900, state.gap + (p.kind === KIND_CORN ? FARMER.cornBonus : 12));
        state.floats.push({ x: p.x, y: py - 10, text: `+${value}`, life: 0.9, color: p.kind === KIND_FEATHER ? '#ffd94a' : '#fff2c0' });
        burstParticles(p.x, py, '#ffd94a', 6);
        events |= EVENT_PICKUP;
      }
    }

    // Hiding: sliding into a haystack tucks the turkey away.
    if (slide && !t.hidden) {
      for (const o of state.obstacles) {
        if (o.kind === KIND_HAYSTACK && Math.abs(o.x + o.w / 2 - (TURKEY.x + TURKEY.width / 2)) < 90) {
          t.hidden = true;
          hideTimer = 1.6;
          state.score += SCORE.hide;
          state.floats.push({ x: TURKEY.x + 20, y: VIEW.groundY - 170, text: 'HIDDEN! +30', life: 1.1, color: '#bfe8a0' });
          events |= EVENT_HIDE;
          break;
        }
      }
    }

    // Collisions with obstacles.
    if (!t.hidden && t.invulnerableTimer <= 0) {
      for (const o of state.obstacles) {
        if (o.kind === KIND_HAYSTACK || o.kind === KIND_GATE) continue;
        const obstacleBox = { x: o.x + 6, y: o.y + 4, w: o.w - 12, h: o.h - 4 };
        if (o.kind === KIND_LINE) {
          // A clothesline: only a sliding turkey passes under it.
          if (t.sliding) continue;
          obstacleBox.y = o.y + 52;
          obstacleBox.h = 18;
        }
        if (overlaps(box, obstacleBox)) {
          state.lives -= 1;
          t.invulnerableTimer = 1.8;
          t.stumbleTimer = FARMER.stumbleSeconds;
          state.gap -= FARMER.hitPenalty;
          burstParticles(TURKEY.x + 30, box.y + 20, '#ffffff', 14);
          burstParticles(TURKEY.x + 30, box.y + 20, '#8a5a2e', 8);
          events |= EVENT_HIT;
          break;
        }
      }
    }

    // Clean jumps over obstacles earn a little bonus.
    for (const o of state.obstacles) {
      if (!o.passed && o.x + o.w < TURKEY.x && OBSTACLE_KINDS.includes(o.kind)) {
        o.passed = true;
        if (!t.onGround || t.y < VIEW.groundY - TURKEY.height - 30) {
          state.score += SCORE.cleanJump;
          events |= EVENT_CLEAN_JUMP;
        }
      }
    }

    // Particles and floating texts.
    for (const p of state.particles) {
      p.x += p.vx * dt - dx * 0.4;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floats) {
      f.y -= 34 * dt;
      f.life -= dt;
    }
    state.floats = state.floats.filter((f) => f.life > 0);

    // Caught or escaped.
    if (state.lives <= 0 || state.gap <= FARMER.catchGap) {
      state.over = true;
      state.caught = true;
      events |= EVENT_CAUGHT;
    }
    const gate = state.obstacles.find((o) => o.kind === KIND_GATE);
    if ((gate && gate.x + gate.w < TURKEY.x + TURKEY.width) || state.metres >= ESCAPE_METRES + 60) {
      state.over = true;
      state.escaped = true;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  return { state, reset, step, turkeyBox };
}
