// Screenshot scenes behind ?shot=title|play|chase|end. Each one plays the
// real rules forward from a fresh world with a fixed seed, steered by a
// simple autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame. Nothing here is a mock: the
// title, play and end frames all come out of world.step().
import { VIEW, TURKEY } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const SHOT_SEED = 20261127;

/** The nearest solid obstacle ahead of the turkey, or null. */
function nearestThreat(world) {
  const s = world.state;
  let best = null;
  for (const o of s.obstacles) {
    if (o.kind === 'haystack' || o.kind === 'gate') continue;
    const front = o.x + o.w;
    if (front < TURKEY.x - 10) continue;
    if (o.x > TURKEY.x + 520) continue;
    if (best === null || o.x < best.x) best = o;
  }
  return best;
}

/** Obstacles close behind the first, near enough that one arc must clear
 * them together: a pair 100 px apart is jumped late, as one wide obstacle. */
function clusterBack(world, first) {
  let back = first.x + first.w;
  let last = first;
  for (const o of world.state.obstacles) {
    if (o === first || o.kind === 'haystack' || o.kind === 'gate') continue;
    if (o.x < first.x || o.x > TURKEY.x + 520) continue;
    if (o.x - (last.x + last.w) > 260) continue;
    // Only merge while one arc can still cover the whole cluster.
    if (o.x + o.w - first.x > 240) break;
    if (o.x + o.w > back) back = o.x + o.w;
    last = o;
  }
  return back;
}

/** Jump over fences, bales, ovens, pumpkins and stuck knives; slide under
 * washing lines; hide when the farmer is close and a haystack is at hand. */
function autopilot(world) {
  const s = world.state;
  const t = s.turkey;
  const threat = nearestThreat(world);
  if (threat) {
    const dist = threat.x - (TURKEY.x + TURKEY.width);
    const speed = Math.max(220, world.state.speed);
    // Jump by timing, not distance: the obstacle must pass fully under the
    // turkey while the arc is above its top. A falling knife is left alone
    // until it sticks in the ground.
    if (threat.kind === 'line') {
      if (dist < 200 && t.onGround) return { move: 0, jump: false, slide: true };
    } else if (threat.kind !== 'knifeFall') {
      const frontIn = dist / speed;
      // A cluster of close obstacles is one wide obstacle: the arc must
      // stay above them until the last one's back edge has passed.
      const back = clusterBack(world, threat);
      const clearIn = (back - (TURKEY.x + TURKEY.width) + TURKEY.width) / speed;
      if (frontIn > 0.07 && clearIn < 0.66 && t.onGround) {
        return { move: 0, jump: true, slide: false };
      }
      if (dist < 30 && t.onGround) {
        return { move: 0, jump: true, slide: false };
      }
    }
  }
  for (const o of s.obstacles) {
    if (o.kind === 'haystack' && s.gap < 170 && Math.abs(o.x + o.w / 2 - (TURKEY.x + TURKEY.width / 2)) < 80) {
      return { move: 0, jump: false, slide: true };
    }
  }
  // Burst on a clear straight to open up the gap again.
  if (!threat && s.gap < 500) return { move: 1, jump: false, slide: false };
  return { move: 0, jump: false, slide: false };
}

function runFor(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = pilot(world);
    world.step(STEP, input.move, input.jump, input.slide);
    if (world.state.over) return true;
  }
  return world.state.over;
}

/**
 * Stage the named scene and return the screen to draw over it.
 * title: a few seconds of farmyard ambience behind the title panel.
 * play: a mid-run farmyard frame with corn, a fence and the farmer behind.
 * chase: deep in the kitchen yard, farmer close, a knife in the air.
 * end: a full run played to the forest gate.
 */
export function stageShot(name, world) {
  world.reset(1250);
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    runFor(world, 3, () => ({ move: 0, jump: false, slide: false }));
    return SCREEN_TITLE;
  }
  if (name === 'play') {
    runFor(world, 17, autopilot);
    return world.state.over ? SCREEN_OVER : SCREEN_PLAY;
  }
  if (name === 'chase') {
    // Play into the kitchen yard, then put the farmer right on the turkey's
    // tail for one hot frame: close enough to see, far enough to survive it.
    runFor(world, 40, autopilot);
    if (world.state.over) return SCREEN_OVER;
    world.state.gap = 120;
    runFor(world, 0.3, autopilot);
    return world.state.over ? SCREEN_OVER : SCREEN_PLAY;
  }
  // end: play the whole escape. The pilot is steady, so it gets there.
  runFor(world, 120, autopilot);
  return SCREEN_OVER;
}

export { SHOT_SEED };
export { VIEW };
