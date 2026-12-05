// WORDROP tuning: every number and colour in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no
// rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 660 };

/** Five lanes; a letter always falls down the middle of one lane. */
export const LANES = 5;
export const LANE_WIDTH = FIELD.width / LANES;
export function laneCenter(lane) {
  return LANE_WIDTH * lane + LANE_WIDTH / 2;
}

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const CATCHER = {
  width: 128,
  height: 36,
  y: 606,
  speed: 640,
};

export const LETTER = {
  size: 64,
  baseSpeed: 150,
  speedPerLevel: 26,
  maxSpeed: 340,
};

/** Spawn pacing: a new letter every interval seconds (shrinks per level). */
export const SPAWN = {
  interval: 0.85,
  perLevel: 0.05,
  minInterval: 0.42,
  /** Chance a spawn is the letter the player needs next. */
  neededChance: 0.55,
};

export const HEARTS = 3;
export const POINTS_PER_LETTER = 10;
/** Word bonus: flat 50 plus 10 per letter of the finished word. */
export const WORD_BONUS = 50;
export const WORD_BONUS_PER_LETTER = 10;
/** Streak multiplier caps at x5. */
export const MAX_MULTIPLIER = 5;
/** Seconds of grace after a wrong catch (no second heart lost). */
export const GRACE_AFTER_WRONG = 0.7;
/** Seconds the WORD COMPLETE banner stays up. */
export const CELEBRATE_SECONDS = 1.4;

/** Word length by words completed: 3, 4, 5, 6, 7, then 8 forever. */
export function wordLengthFor(wordsDone) {
  return Math.min(3 + wordsDone, 8);
}

export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#1b2a5e',
  skyBottom: '#3a2a6e',
  laneLine: 'rgba(255,255,255,0.07)',
  ground: '#241a4d',
  tileDark: '#2c3560',
  tileLit: '#ffd23f',
  tileNext: '#7dff8a',
  tileText: '#ffffff',
  tileTextDim: '#9aa5c8',
  letterTile: '#f4f6ff',
  letterTileNeeded: '#ffe9a8',
  letterText: '#1b2350',
  catcher: '#ff7a59',
  catcherRim: '#ffd23f',
  heart: '#ff4d6d',
  heartEmpty: '#3a4266',
  text: '#f4f6ff',
  muted: '#aab3d6',
  danger: '#ff4d6d',
  good: '#7dff8a',
  panel: 'rgba(10,14,38,0.82)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordrop.best';
