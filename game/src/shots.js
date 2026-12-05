// Screenshot scenes for ?shot=cover|play|win|end. Each scene is a real world
// state — staged by the game's own rules (the play scene is played forward
// by an autopilot that chases the next letter and dodges wrong ones) —
// frozen and painted by the real renderer, so a screenshot is what a short
// game really looks like and the same seed always gives the same frame.

import { CATCHER, FIELD, STEP, laneCenter } from './config.js';
import { EVENT_GOOD, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Steer toward the lowest needed letter; dodge a wrong letter overhead. */
function autopilot(world) {
  const state = world.state;
  const centre = state.catcherX + CATCHER.width / 2;
  let needed = null;
  for (const item of state.letters) {
    if (!item.active || item.letter !== world.nextLetter()) continue;
    if (needed === null || item.y > needed.y) needed = item;
  }
  // A wrong letter about to land on the basket: step aside from it. The
  // threat window is generous, and the pilot only chases a needed letter
  // that is already low — rushing across the field under a wrong letter is
  // how baskets lose hearts.
  for (const item of state.letters) {
    if (!item.active || item.letter === world.nextLetter()) continue;
    const overCatcher = item.x > state.catcherX - 40 && item.x < state.catcherX + CATCHER.width + 40;
    if (overCatcher && item.y > CATCHER.y - 320 && item.y < CATCHER.y) {
      return item.x < centre ? 1 : -1;
    }
  }
  // A wrong letter in the SAME lane as the needed one, but lower (it lands
  // first): stand off to the side until it has fallen past. Chasing the
  // needed letter while its lane is blocked is how baskets lose hearts.
  if (needed !== null) {
    for (const item of state.letters) {
      if (!item.active || item.letter === world.nextLetter()) continue;
      if (Math.abs(item.x - needed.x) < 60 && item.y > needed.y && item.y < CATCHER.y) {
        return centre <= item.x ? -1 : 1;
      }
    }
  }
  if (needed === null || needed.y < 150) return 0;
  const diff = needed.x - centre;
  return diff > 10 ? 1 : diff < -10 ? -1 : 0;
}

/** Play the world forward until the word is half spelled, or 40 seconds. */
function playForward(world) {
  for (let i = 0; i < 40 / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world), null);
    if (events & EVENT_OVER) return false;
    const active = world.state.letters.filter((item) => item.active).length;
    if (world.state.caught >= 2 && active >= 3) return true;
  }
  return world.state.caught >= 1;
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show. Unknown names stage the title.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.reset();
    if (playForward(world)) {
      return { screen: SCREEN_PLAY, best: Math.max(0, world.state.score) };
    }
    // The pilot lost all three hearts (a bad run of decoys): fall back to a
    // hand-staged mid-game frame, same state the rules produce.
    world.reset();
    world.state.word = 'PLANET';
    world.state.caught = 2;
    world.state.score = 120;
    world.state.streak = 3;
    world.state.bestStreak = 3;
    world.state.level = 2;
    world.state.wordsDone = 1;
    world.dropLetter('A', 2);
    world.dropLetter('Z', 0);
    world.dropLetter('M', 4);
    world.dropLetter('E', 1);
    for (const item of world.state.letters) {
      if (item.active) item.y = 180 + (item.lane % 3) * 110;
    }
    world.state.catcherX = laneCenter(2) - CATCHER.width / 2;
    return { screen: SCREEN_PLAY, best: 120 };
  }
  if (name === 'win') {
    // A word just completed: all six tiles lit, the bonus banner up.
    world.reset();
    world.state.word = 'PLANET';
    world.state.caught = 6;
    world.state.score = 340;
    world.state.streak = 6;
    world.state.bestStreak = 6;
    world.state.level = 2;
    world.state.wordsDone = 1;
    world.state.lastBonus = 110;
    world.state.celebrate = 1.0;
    return { screen: SCREEN_PLAY, best: 340 };
  }
  if (name === 'end') {
    // Out of hearts after three words: the game-over panel, real totals.
    world.reset();
    world.state.word = 'GARDEN';
    world.state.caught = 3;
    world.state.score = 480;
    world.state.wordsDone = 3;
    world.state.bestStreak = 7;
    world.state.lives = 0;
    world.state.over = true;
    return { screen: SCREEN_OVER, best: 480 };
  }
  // cover / start / anything else: the title screen.
  world.reset();
  return { screen: SCREEN_TITLE, best: name === 'cover' ? 1230 : 0 };
}
