# WORDROP — build notes

## The twist
Most word games ask you to type or tap letters you already know. WORDROP
makes spelling physical: the letters fall, and you have to be under the
right one at the right moment. The skill is scanning a rain of decoys for
the one letter you need next, while the word's tiles across the top show
exactly where you are. A missed needed letter costs nothing — it rains
again — so the game is forgiving to read, and the tension comes from the
wrong-letter hearts and the rising speed, not from a timer.

## What is in the game
- 5 lanes, ~150 common English words (3–8 letters), words grow longer and
  the rain faster as you clear words.
- Streak multiplier x1–x5, word-completion bonus, 3 hearts, best score in
  localStorage, pause (P), restart (R), mute (M).
- Keyboard (arrows / A D / Enter), mouse (move to steer, click to start)
  and touch (drag to steer).
- Canvas art (night-sky gradient, stars, moon, basket catcher) and
  synthesized WebAudio bleeps only — no external assets of any kind.

## Files
- `game/index.html` — page shell, canvas + screen-reader status line.
- `game/src/config.js` — tuning numbers, palette, lane math.
- `game/src/words.js` — the word list, grouped by length.
- `game/src/random.js` — seeded RNG (repeatable shots and tests).
- `game/src/world.js` — rules: spawning, catches, score, hearts, levels.
- `game/src/audio.js` — WebAudio bleeps (catch / wrong / word / game over).
- `game/src/input.js` — keyboard + pointer input.
- `game/src/render.js` — all drawing: title, play, pause, game over.
- `game/src/shots.js` — deterministic screenshot scenes (?shot=cover|play|win|end).
- `game/src/main.js` — boot, fixed-step loop, screens, ?test=1 self-test.

## Testing
`node test-headless.mjs` serves game/, runs the in-page self-test (?test=1,
10 rule checks), takes the 4 screenshots from shots.json, and drives a live
playthrough (Enter to start, arrow keys move the catcher, frame changes).
It exits 0 only when every check passes with 0 console errors.
