// WORDROP boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between four
// screens: title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=cover|play|win|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?test=1 runs the deterministic
// self-test and reports TEST PASS / TEST FAIL in the page title.

import { BEST_KEY, CATCHER, FIELD, STEP, laneCenter } from './config.js';
import { ALL_WORDS } from './words.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BAD, EVENT_GOOD, EVENT_OVER, EVENT_WORD } from './world.js';
import { createSound } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { AGAIN_BUTTON, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, START_BUTTON, draw, statusText } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const testEl = document.getElementById('test-results');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);
const shotName = params.get('shot');
const isTest = params.get('test') === '1';

const random = createRandom(seed);
const world = createWorld(random);
const sound = createSound();
const input = createInput(canvas);
// Test hook: the headless driver steers the real game through this.
window.__wordrop = { world, get screen() { return screen; } };

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(localStorage.getItem(BEST_KEY)) || 0;
} catch {
  best = 0;
}
let lastStatus = '';

function saveBest() {
  if (world.state.score <= best) return;
  best = world.state.score;
  try {
    localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Private mode: the score just does not persist.
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function setStatus() {
  const text = statusText(screen, world);
  if (text !== lastStatus) {
    lastStatus = text;
    statusEl.textContent = text;
  }
}

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  sound.unlock();
  sound.click();
  setStatus();
}

function endGame() {
  screen = SCREEN_OVER;
  saveBest();
  sound.gameOver();
  setStatus();
}

/** The deterministic self-test: rules only, no rendering luck involved. */
function runSelfTest() {
  const lines = [];
  let pass = true;
  const check = (name, ok) => {
    lines.push(`${ok ? 'ok' : 'FAIL'} ${name}`);
    if (!ok) pass = false;
  };

  check('word list holds 140+ words', ALL_WORDS.length >= 140);
  check('every word is 3-8 capital letters', ALL_WORDS.every((w) => /^[A-Z]{3,8}$/.test(w)));

  const testWorld = createWorld(createRandom(7));
  const t = testWorld.state;
  const lane = 2;
  t.catcherX = laneCenter(lane) - CATCHER.width / 2;
  const stepUntil = (mask, maxSteps) => {
    let events = 0;
    for (let i = 0; i < maxSteps; i += 1) {
      events |= testWorld.step(STEP, 0, null);
      if (events & mask) return events;
    }
    return events;
  };
  const waitGrace = () => {
    for (let i = 0; i < 120 && t.grace > 0; i += 1) testWorld.step(STEP, 0, null);
  };

  check('a fresh game starts on a 3-letter word with 3 hearts', t.word.length === 3 && t.lives === 3);
  t.spawnTimer = 999;
  testWorld.dropLetter(testWorld.nextLetter(), lane);
  let events = stepUntil(EVENT_GOOD, 150);
  check('catching the next letter scores and lights a tile', (events & EVENT_GOOD) !== 0 && t.caught === 1 && t.score > 0);

  const livesBefore = t.lives;
  const wrong = testWorld.nextLetter() === 'Z' ? 'Q' : 'Z';
  waitGrace();
  testWorld.dropLetter(wrong, lane);
  events = stepUntil(EVENT_BAD, 150);
  check('a wrong letter loses one heart and resets the streak', (events & EVENT_BAD) !== 0 && t.lives === livesBefore - 1 && t.streak === 0);

  // Finish the word by feeding it its remaining letters, in order.
  waitGrace();
  let guard = 0;
  while (t.wordsDone === 0 && guard < 12) {
    guard += 1;
    t.spawnTimer = 999;
    testWorld.dropLetter(testWorld.nextLetter(), lane);
    stepUntil(EVENT_GOOD | EVENT_WORD, 150);
    waitGrace();
  }
  check('spelling the whole word pays a bonus and starts a longer word', t.wordsDone === 1 && t.lastBonus > 0 && t.word.length === 4);

  // Lose the remaining hearts with wrong letters.
  guard = 0;
  while (!t.over && guard < 12) {
    guard += 1;
    waitGrace();
    t.spawnTimer = 999;
    const bad = testWorld.nextLetter() === 'Z' ? 'Q' : 'Z';
    testWorld.dropLetter(bad, lane);
    stepUntil(EVENT_BAD | EVENT_OVER, 300);
  }
  check('three wrong catches end the game at 0 hearts', t.over && t.lives === 0);

  // A needed letter that falls past the floor costs nothing.
  const fresh = createWorld(createRandom(11));
  fresh.state.spawnTimer = 999;
  fresh.state.catcherX = laneCenter(4) - CATCHER.width / 2;
  fresh.dropLetter(fresh.nextLetter(), 0);
  for (let i = 0; i < 600; i += 1) {
    fresh.step(STEP, 0, null);
    if (!fresh.state.letters.some((item) => item.active)) break;
  }
  check('a missed needed letter costs no heart and just rains again', fresh.state.lives === 3 && fresh.state.caught === 0);

  try {
    draw(ctx, world, SCREEN_TITLE, 0, 0);
    draw(ctx, world, SCREEN_PLAY, 0, 0);
    draw(ctx, world, SCREEN_OVER, 0, 0);
    check('title, play and game-over screens all render', true);
  } catch (err) {
    check(`rendering throws: ${err.message}`, false);
  }

  return { pass, lines };
}

if (isTest) {
  const result = runSelfTest();
  testEl.textContent = result.lines.join('\n');
  document.title = result.pass ? 'TEST PASS' : 'TEST FAIL';
  window.__shotReady = true;
} else if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  draw(ctx, world, screen, staged.best, 1.2);
  draw(ctx, world, screen, staged.best, 1.2);
  document.title = `SHOT:${shotName}`;
  setStatus();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  let time = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += elapsed;

    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      lastStatus = '';
      statusEl.textContent = muted ? 'Sound off.' : 'Sound on.';
    }
    const click = input.takeClick();
    if (click) {
      sound.unlock();
      if (screen === SCREEN_TITLE && click.x >= START_BUTTON.x && click.x <= START_BUTTON.x + START_BUTTON.w
        && click.y >= START_BUTTON.y && click.y <= START_BUTTON.y + START_BUTTON.h) {
        startGame();
      } else if (screen === SCREEN_OVER && click.x >= AGAIN_BUTTON.x && click.x <= AGAIN_BUTTON.x + AGAIN_BUTTON.w
        && click.y >= AGAIN_BUTTON.y && click.y <= AGAIN_BUTTON.y + AGAIN_BUTTON.h) {
        startGame();
      } else if (screen === SCREEN_PAUSE) {
        screen = SCREEN_PLAY;
      } else if (screen === SCREEN_TITLE) {
        startGame();
      }
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_RESTART) {
      if (screen !== SCREEN_TITLE) startGame();
    }
    if ((actions & ACTION_PAUSE) && (screen === SCREEN_PLAY || screen === SCREEN_PAUSE)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSE : SCREEN_PLAY;
    }

    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      let guard = 0;
      while (accumulator >= STEP && guard < 5) {
        const move = input.keyMove();
        const target = input.pointerDown() ? input.pointerX() : input.pointerX();
        const events = world.step(STEP, move, target);
        if (events & EVENT_GOOD) sound.good(world.state.streak);
        if (events & EVENT_BAD) sound.bad();
        if (events & EVENT_WORD) sound.word();
        if (events & EVENT_OVER) endGame();
        accumulator -= STEP;
        guard += 1;
      }
      if (guard >= 5) accumulator = 0;
    }

    draw(ctx, world, screen, best, time);
    setStatus();
  }

  draw(ctx, world, SCREEN_TITLE, best, 0);
  setStatus();
  requestAnimationFrame(frame);
}
