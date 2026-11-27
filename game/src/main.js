// Gobble Dash: the entry point. Owns the screen state machine (title, play,
// pause, over), the animation loop, input wiring and sound cues, and hands
// the world itself to world.js and all drawing to render.js.
import { VIEW, FARMER } from './config.js';
import { createWorld, EVENT_PICKUP, EVENT_HIT, EVENT_HIDE, EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { drawTitle, drawOver, drawPause, drawWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_PAUSE } from './render.js';
import { stageShot, SHOT_SEED } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const audio = makeAudio();
const input = makeInput(canvas);
const world = createWorld((Date.now() % 2147483647) || 1);

const BEST_KEY = 'gobble-dash-best';
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
} catch {
  best = 0;
}

let screen = SCREEN_TITLE;
let paused = false;
let lastTime = performance.now();
let titleTime = 0;
let overAt = 0;

const START_BUTTON = { x: 440, y: 430, w: 400, h: 64 };
const AGAIN_BUTTON = { x: 440, y: 470, w: 400, h: 64 };

function inside(button, point) {
  return point && point.x >= button.x && point.x <= button.x + button.w
    && point.y >= button.y && point.y <= button.y + button.h;
}

function saveBest() {
  const score = Math.floor(world.state.score);
  if (score > best) {
    best = score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Storage may be unavailable; the best score is a nicety.
    }
  }
}

function startRun() {
  audio.unlock();
  audio.click();
  world.reset(best);
  screen = SCREEN_PLAY;
  setStatus('Running! Jump the fences, dodge the knives, reach the forest gate.');
}

function endRun() {
  saveBest();
  overAt = performance.now();
  screen = SCREEN_OVER;
  if (world.state.escaped) {
    audio.stopAlarm();
    audio.escaped();
    setStatus(`Escaped! Score ${Math.floor(world.state.score)}. Press R to run again.`);
  } else {
    audio.stopAlarm();
    audio.caught();
    setStatus(`Caught! Score ${Math.floor(world.state.score)}. Press R to run again.`);
  }
}

function setStatus(message) {
  if (statusLine) statusLine.textContent = message;
}

function handleEvents(events) {
  if (events & EVENT_PICKUP) audio.pickup();
  if (events & EVENT_HIDE) {
    audio.hide();
    audio.gobble();
  }
  if (events & EVENT_HIT) {
    audio.hurt();
    setStatus(`Ouch! ${world.state.lives} ${world.state.lives === 1 ? 'life' : 'lives'} left. The farmer is closer!`);
  }
  if (events & EVENT_CAUGHT) endRun();
  if (events & EVENT_ESCAPED) endRun();
}

function stepPlay(dt) {
  const move = input.burstHeld ? 1 : input.slowHeld ? -1 : 0;
  const click = input.takeClick();
  const jump = input.wasPressed('Space', 'ArrowUp', 'KeyW') || click !== null;
  const slide = input.slideHeld || input.wasPressed('ArrowDown', 'KeyS');
  const events = world.step(dt, move, jump, slide);
  handleEvents(events);
  // The alarm sounds while the farmer is on the turkey's tail.
  if (world.state.gap < FARMER.closeWarning && !world.state.over) audio.startAlarm();
  else audio.stopAlarm();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (input.wasPressed('KeyM')) {
    const muted = audio.toggleMute();
    setStatus(muted ? 'Sound off.' : 'Sound on.');
  }

  if (screen === SCREEN_TITLE) {
    titleTime += dt;
    world.state.time = titleTime;
    const clicked = input.takeClick();
    if (input.wasPressed('Space', 'Enter', 'NumpadEnter') || inside(START_BUTTON, clicked)) {
      startRun();
    }
    drawTitle(ctx, world, best);
  } else if (screen === SCREEN_PLAY) {
    if (input.wasPressed('KeyP', 'Escape')) {
      paused = !paused;
      setStatus(paused ? 'Paused. Press P to keep running.' : 'Running!');
    }
    if (!paused) stepPlay(dt);
    drawWorld(ctx, world, now / 1000);
    if (paused) drawPause(ctx);
  } else if (screen === SCREEN_OVER) {
    const clicked = input.takeClick();
    if ((input.wasPressed('KeyR', 'Enter', 'Space', 'NumpadEnter') && now - overAt > 600) || inside(AGAIN_BUTTON, clicked)) {
      startRun();
    }
    drawOver(ctx, world, best);
  }

  input.endFrame();
  requestAnimationFrame(frame);
}

// Screenshot scenes: ?shot=title|play|chase|end stages a real run and
// freezes it, so the screenshots are renders of the game's own code.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const shotWorld = createWorld(SHOT_SEED);
  screen = stageShot(shot, shotWorld);
  world.state = shotWorld.state;
  world.reset = shotWorld.reset;
  world.step = shotWorld.step;
  best = 1250;
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  else if (screen === SCREEN_OVER) drawOver(ctx, world, best);
  else drawWorld(ctx, world, 0);
  document.title = `Gobble Dash - ${shot}`;
  window.__shotReady = true;
} else {
  world.reset(best);
  screen = SCREEN_TITLE;
  requestAnimationFrame(frame);
}

// Hooks the playtest driver uses: the live screen, score and state.
window.__game = {
  get screen() {
    return screen;
  },
  get paused() {
    return paused;
  },
  get state() {
    return world.state;
  },
  get best() {
    return best;
  },
  start: startRun,
};
