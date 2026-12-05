// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is drawn at its logical size; main.js scales the
// canvas to the window. Flat shapes and canvas text, night-sky gradient,
// the target word as tiles across the top, falling letter tiles, and the
// basket catcher along the floor. Every screen (title, play, pause, game
// over) is drawn here, so a screenshot is always a real frame of the game.

import {
  CATCHER, FIELD, FONT, HEARTS, LANES, LANE_WIDTH, LETTER, PALETTE,
  laneCenter,
} from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

/** Clickable buttons, in logical coordinates, shared with main.js. */
export const START_BUTTON = { x: 490, y: 508, w: 300, h: 76 };
export const AGAIN_BUTTON = { x: 490, y: 500, w: 300, h: 76 };

// Ninety stars, fixed by seed so every frame (and every screenshot) agrees.
const starRandom = createRandom(20261205);
const STARS = [];
for (let i = 0; i < 90; i += 1) {
  STARS.push({
    x: starRandom() * FIELD.width,
    y: starRandom() * 560,
    r: 0.8 + starRandom() * 1.8,
    phase: starRandom() * Math.PI * 2,
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const star of STARS) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.2 + star.phase));
    ctx.fillStyle = `rgba(255,255,255,${(0.75 * twinkle).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // A sleepy moon, upper right, drawn, never an image.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(1150, 150, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d488';
  ctx.beginPath();
  ctx.arc(1140, 142, 7, 0, Math.PI * 2);
  ctx.arc(1160, 158, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawLanes(ctx) {
  ctx.strokeStyle = PALETTE.laneLine;
  ctx.lineWidth = 2;
  for (let lane = 1; lane < LANES; lane += 1) {
    const x = lane * LANE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(x, 120);
    ctx.lineTo(x, FIELD.groundY);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 3);
}

function drawWordTiles(ctx, world, time) {
  const { word, caught } = world.state;
  const tile = 54;
  const gap = 8;
  const total = word.length * tile + (word.length - 1) * gap;
  const startX = (FIELD.width - total) / 2;
  const y = 22;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < word.length; i += 1) {
    const x = startX + i * (tile + gap);
    const isCaught = i < caught;
    const isNext = i === caught;
    const pulse = isNext ? 1 + 0.06 * Math.sin(time * 5) : 1;
    const size = tile * pulse;
    const cx = x + tile / 2;
    const cy = y + tile / 2;
    ctx.fillStyle = isCaught ? PALETTE.tileLit : PALETTE.tileDark;
    roundRect(ctx, cx - size / 2, cy - size / 2, size, size, 10);
    ctx.fill();
    if (isNext) {
      ctx.strokeStyle = PALETTE.tileNext;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.fillStyle = isCaught ? '#3a2a00' : PALETTE.tileTextDim;
    ctx.font = `800 ${Math.round(size * 0.62)}px ${FONT}`;
    ctx.fillText(word[i], cx, cy + 2);
  }
  // The label under the tiles, so the goal reads at a glance.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('SPELL THIS WORD — CATCH THE LETTERS IN ORDER', FIELD.width / 2, 98);
}

// The HUD lives in the ground strip along the bottom (660-720), so falling
// letters never cross the score, the hearts or the controls on their way
// down — the whole upper field stays clean for the word tiles and the rain.
function drawHud(ctx, world, best) {
  const { score, lives, level, wordsDone, streak } = world.state;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText(`LEVEL ${level}  ·  WORDS ${wordsDone}  ·  BEST ${Math.max(best, score)}`, 24, 684);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 26px ${FONT}`;
  const scoreText = `SCORE ${score}`;
  ctx.fillText(scoreText, 24, 710);
  if (streak >= 2) {
    const width = ctx.measureText(scoreText).width;
    ctx.fillStyle = PALETTE.tileLit;
    ctx.fillText(`  STREAK x${Math.min(streak, 5)}`, 24 + width, 710);
  }
  // Hearts, bottom right.
  ctx.textAlign = 'right';
  ctx.font = `800 32px ${FONT}`;
  for (let i = 0; i < HEARTS; i += 1) {
    ctx.fillStyle = i < lives ? PALETTE.heart : PALETTE.heartEmpty;
    ctx.fillText('♥', FIELD.width - 24 - i * 42, 710);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('P pause · M mute · R restart', FIELD.width / 2, 706);
}

function drawLetter(ctx, item, time) {
  const half = LETTER.size / 2;
  const wobble = Math.sin(item.spin) * 3;
  ctx.save();
  ctx.translate(item.x + wobble, item.y);
  ctx.rotate(Math.sin(item.spin * 0.7) * 0.06);
  ctx.fillStyle = PALETTE.letterTile;
  roundRect(ctx, -half, -half, LETTER.size, LETTER.size, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(27,35,80,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.letterText;
  ctx.font = `800 40px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.letter, 0, 3);
  ctx.restore();
}

function drawCatcher(ctx, world, time) {
  const { catcherX } = world.state;
  const x = catcherX;
  const y = CATCHER.y;
  const w = CATCHER.width;
  const h = CATCHER.height;
  // The next letter to catch, floating above the basket as a bubble.
  const next = world.state.word[world.state.caught];
  if (next) {
    const bob = Math.sin(time * 3) * 4;
    const bx = x + w / 2;
    const by = y - 52 + bob;
    ctx.fillStyle = PALETTE.tileNext;
    ctx.beginPath();
    ctx.arc(bx, by, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b3d16';
    ctx.font = `800 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(next, bx, by + 2);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('NEXT', bx, by - 38);
  }
  // Basket: a trapezoid with a bright rim and net lines.
  ctx.fillStyle = PALETTE.catcher;
  ctx.beginPath();
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + w - 6, y);
  ctx.lineTo(x + w - 18, y + h);
  ctx.lineTo(x + 18, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    const lx = x + (w / 4) * i;
    ctx.beginPath();
    ctx.moveTo(lx, y + 4);
    ctx.lineTo(x + 18 + ((w - 36) / 4) * i, y + h - 2);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.catcherRim;
  roundRect(ctx, x, y - 6, w, 12, 6);
  ctx.fill();
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawButton(ctx, rect, label, sub) {
  ctx.fillStyle = PALETTE.tileLit;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.fillStyle = '#3a2a00';
  ctx.font = `800 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + (sub ? -10 : 2));
  if (sub) {
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 22);
  }
}

function drawTitle(ctx, best, time) {
  // A few decorative letters drift down behind the panel.
  const decor = ['W', 'O', 'R', 'D', 'R', 'O', 'P'];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  decor.forEach((letter, i) => {
    const lane = i % LANES;
    const speed = 26 + (i % 3) * 8;
    const y = ((time * speed + i * 97) % 640) - 40;
    ctx.fillStyle = 'rgba(244,246,255,0.28)';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(letter, laneCenter(lane), y);
  });

  drawPanel(ctx, 290, 96, 700, 470);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `900 96px ${FONT}`;
  ctx.fillText('WORDROP', FIELD.width / 2, 178);
  ctx.fillStyle = PALETTE.tileLit;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText('Catch the letters. Spell the word.', FIELD.width / 2, 232);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 21px ${FONT}`;
  ctx.fillText('← → or mouse to move the basket', FIELD.width / 2, 296);
  ctx.fillText('Catch the NEXT letter of the word, in order', FIELD.width / 2, 330);
  ctx.fillText('Wrong letter = lose a heart · 3 hearts · streaks pay x5', FIELD.width / 2, 364);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText('Words grow 3 → 8 letters and the rain gets faster.', FIELD.width / 2, 404);
  ctx.fillText('P pause · M mute · R restart', FIELD.width / 2, 432);
  drawButton(ctx, START_BUTTON, '▶  START', 'or press Enter');
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText(best > 0 ? `BEST SCORE  ${best}` : 'No best score yet — be the first!', FIELD.width / 2, 600);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8,10,28,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawPanel(ctx, 440, 250, 400, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `900 52px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', FIELD.width / 2, 310);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('Press P (or click) to keep playing', FIELD.width / 2, 372);
  ctx.fillText('M mute · R restart', FIELD.width / 2, 404);
}

function drawOver(ctx, world, best) {
  const { score, wordsDone, bestStreak } = world.state;
  ctx.fillStyle = 'rgba(8,10,28,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawPanel(ctx, 340, 110, 600, 470);
  ctx.fillStyle = PALETTE.danger;
  ctx.font = `900 64px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GAME OVER', FIELD.width / 2, 172);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(`SCORE  ${score}`, FIELD.width / 2, 250);
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(`Words spelled: ${wordsDone}`, FIELD.width / 2, 296);
  ctx.fillText(`Best streak: x${Math.min(bestStreak, 5)}  (${bestStreak} catches in a row)`, FIELD.width / 2, 332);
  ctx.fillStyle = score >= best && score > 0 ? PALETTE.tileLit : PALETTE.muted;
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText(score >= best && score > 0 ? '★ NEW BEST SCORE! ★' : `Best score: ${best}`, FIELD.width / 2, 372);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('The rain keeps falling. The words keep coming.', FIELD.width / 2, 420);
  drawButton(ctx, AGAIN_BUTTON, '↻  PLAY AGAIN', 'or press R');
}

function drawCelebrate(ctx, world) {
  const { lastBonus } = world.state;
  ctx.fillStyle = 'rgba(8,10,28,0.35)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.tileLit;
  ctx.font = `900 72px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WORD COMPLETE!', FIELD.width / 2, 320);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(`+${lastBonus} bonus — next word is longer`, FIELD.width / 2, 384);
}

/** Paint one frame. `screen` is one of SCREEN_TITLE/PLAY/PAUSE/OVER. */
export function draw(ctx, world, screen, best, time) {
  drawSky(ctx, time);
  drawLanes(ctx);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, best, time);
    return;
  }
  // Letters first: the word tiles, HUD and catcher paint over them, so the
  // goal and the score stay readable even as the rain crosses the top.
  for (const item of world.state.letters) {
    if (item.active) drawLetter(ctx, item, time);
  }
  drawWordTiles(ctx, world, time);
  drawHud(ctx, world, best);
  drawCatcher(ctx, world, time);
  if (world.state.celebrate > 0 && screen === SCREEN_PLAY) drawCelebrate(ctx, world);
  if (world.state.flash > 0) {
    ctx.fillStyle = `rgba(255,77,109,${(0.22 * world.state.flash).toFixed(3)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  if (screen === SCREEN_PAUSE) drawPause(ctx);
  if (screen === SCREEN_OVER) drawOver(ctx, world, best);
}

/** Short line for the screen-reader status element. */
export function statusText(screen, world) {
  if (screen === SCREEN_TITLE) return 'WORDROP: catch the falling letters to spell the word. Press Enter to start.';
  if (screen === SCREEN_OVER) return `Game over. Score ${world.state.score}, ${world.state.wordsDone} words spelled. Press R to play again.`;
  if (screen === SCREEN_PAUSE) return 'Paused. Press P to resume.';
  const next = world.nextLetter();
  return `Playing: spell ${world.state.word}, ${world.state.caught} of ${world.state.word.length} caught. Next letter ${next}. Score ${world.state.score}, ${world.state.lives} hearts.`;
}
