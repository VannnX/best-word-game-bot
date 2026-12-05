// WORDROP rules and state, with no drawing and no browser in it: the
// catcher, the pool of falling letters, spawning, catches, score, hearts and
// levels. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react (sounds, banners) without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
//
// The twist: you do not type the word, you CATCH it. Letters rain down five
// lanes; only the NEXT letter of the target word, in order, scores. Catch
// the right one and its tile lights up; catch a wrong one and you lose a
// heart. A needed letter that falls past the floor simply rains again later.

import {
  CATCHER, CELEBRATE_SECONDS, FIELD, GRACE_AFTER_WRONG, HEARTS, LANES,
  LANE_WIDTH, LETTER, MAX_MULTIPLIER, POINTS_PER_LETTER, SPAWN,
  WORD_BONUS, WORD_BONUS_PER_LETTER, laneCenter, wordLengthFor,
} from './config.js';
import { pickWord } from './words.js';
import { randomInt } from './random.js';

export const EVENT_GOOD = 1;
export const EVENT_BAD = 2;
export const EVENT_WORD = 4;
export const EVENT_OVER = 8;

const POOL_SIZE = 24;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function newLetter() {
  return { active: false, lane: 0, x: 0, y: 0, letter: 'A', needed: false, speed: 0, spin: 0 };
}

export function createWorld(random) {
  const letters = [];
  for (let i = 0; i < POOL_SIZE; i += 1) letters.push(newLetter());

  const state = {
    letters,
    catcherX: (FIELD.width - CATCHER.width) / 2,
    word: 'CAT',
    caught: 0,
    score: 0,
    lives: HEARTS,
    level: 1,
    wordsDone: 0,
    streak: 0,
    bestStreak: 0,
    spawnTimer: 0.6,
    elapsed: 0,
    grace: 0,
    flash: 0,
    celebrate: 0,
    lastBonus: 0,
    over: false,
  };

  function nextLetter() {
    return state.word[state.caught];
  }

  function fallSpeed() {
    return Math.min(
      LETTER.baseSpeed + LETTER.speedPerLevel * (state.level - 1),
      LETTER.maxSpeed,
    );
  }

  function spawnInterval() {
    return Math.max(SPAWN.interval - SPAWN.perLevel * (state.level - 1), SPAWN.minInterval);
  }

  function neededOnScreen() {
    for (const item of letters) if (item.active && item.needed) return true;
    return false;
  }

  function freeLetter() {
    for (const item of letters) if (!item.active) return item;
    return null;
  }

  function spawnLetter() {
    const item = freeLetter();
    if (item === null) return;
    const wantNeeded = !neededOnScreen() && random() < SPAWN.neededChance;
    item.active = true;
    item.lane = randomInt(random, LANES);
    item.x = laneCenter(item.lane);
    item.y = -LETTER.size;
    item.speed = fallSpeed() * (0.9 + random() * 0.25);
    item.spin = random() * Math.PI * 2;
    if (wantNeeded) {
      item.letter = nextLetter();
      item.needed = true;
    } else {
      // A decoy: any letter except the one needed right now.
      let decoy = LETTERS[randomInt(random, 26)];
      while (decoy === nextLetter()) decoy = LETTERS[randomInt(random, 26)];
      item.letter = decoy;
      item.needed = false;
    }
  }

  function startWord() {
    state.word = pickWord(random, wordLengthFor(state.wordsDone), state.word);
    state.caught = 0;
    state.level = state.wordsDone + 1;
  }

  function reset() {
    state.catcherX = (FIELD.width - CATCHER.width) / 2;
    for (const item of letters) item.active = false;
    state.score = 0;
    state.lives = HEARTS;
    state.level = 1;
    state.wordsDone = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.spawnTimer = 0.6;
    state.elapsed = 0;
    state.grace = 0;
    state.flash = 0;
    state.celebrate = 0;
    state.lastBonus = 0;
    state.over = false;
    state.word = pickWord(random, 3, '');
  }

  /** Test hook: drop one letter of `letter` right above the catcher. */
  function dropLetter(letter, lane) {
    const item = freeLetter();
    if (item === null) return null;
    item.active = true;
    item.lane = lane;
    item.x = laneCenter(lane);
    item.y = CATCHER.y - LETTER.size - 4;
    item.speed = 60;
    item.spin = 0;
    item.letter = letter;
    item.needed = letter === nextLetter();
    return item;
  }

  /**
   * Advance one fixed step. `move` is -1..1 (keys) or a steer toward the
   * pointer; the catcher also eases toward `targetX` when it is given.
   * Returns EVENT_* flags for what happened this step.
   */
  function step(dt, move, targetX) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    if (state.grace > 0) state.grace -= dt;
    if (state.flash > 0) state.flash -= dt;
    if (state.celebrate > 0) {
      state.celebrate -= dt;
      // The banner plays while the field clears; nothing falls meanwhile.
      for (const item of letters) item.active = false;
      return 0;
    }

    // Steer: keys first, then ease toward the pointer when it is held or
    // has moved recently (pointer steering beats keys only when the pointer
    // is clearly off-centre from the catcher).
    if (move !== 0) {
      state.catcherX += move * CATCHER.speed * dt;
    } else if (targetX !== null && targetX !== undefined) {
      const centre = state.catcherX + CATCHER.width / 2;
      const diff = targetX - centre;
      if (Math.abs(diff) > 6) {
        state.catcherX += Math.sign(diff) * Math.min(Math.abs(diff), CATCHER.speed * dt);
      }
    }
    state.catcherX = Math.max(0, Math.min(FIELD.width - CATCHER.width, state.catcherX));

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnLetter();
      state.spawnTimer = spawnInterval() * (0.75 + random() * 0.5);
    }

    const catchTop = CATCHER.y;
    const catchBottom = CATCHER.y + CATCHER.height + 10;
    const catchLeft = state.catcherX - 14;
    const catchRight = state.catcherX + CATCHER.width + 14;
    for (const item of letters) {
      if (!item.active) continue;
      item.y += item.speed * dt;
      item.spin += dt * 2;
      if (item.y - LETTER.size / 2 > FIELD.height) {
        // Falls past the floor: no penalty, a needed letter just rains again.
        item.active = false;
        continue;
      }
      const overlaps = item.y + LETTER.size / 2 >= catchTop
        && item.y - LETTER.size / 2 <= catchBottom
        && item.x >= catchLeft && item.x <= catchRight;
      if (!overlaps) continue;
      item.active = false;
      if (item.letter === nextLetter()) {
        state.caught += 1;
        state.streak += 1;
        if (state.streak > state.bestStreak) state.bestStreak = state.streak;
        const multiplier = Math.min(state.streak, MAX_MULTIPLIER);
        state.score += POINTS_PER_LETTER * multiplier;
        events |= EVENT_GOOD;
        if (state.caught >= state.word.length) {
          const bonus = WORD_BONUS + WORD_BONUS_PER_LETTER * state.word.length;
          state.score += bonus;
          state.lastBonus = bonus;
          state.wordsDone += 1;
          state.celebrate = CELEBRATE_SECONDS;
          events |= EVENT_WORD;
          startWord();
        }
      } else if (state.grace <= 0) {
        state.lives -= 1;
        state.streak = 0;
        state.grace = GRACE_AFTER_WRONG;
        state.flash = 0.45;
        events |= EVENT_BAD;
        if (state.lives <= 0) {
          state.over = true;
          events |= EVENT_OVER;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, nextLetter, dropLetter, startWord };
}
