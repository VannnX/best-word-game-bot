// Keyboard and pointer input for WORDROP. Held keys steer the catcher;
// one-shot presses (start, pause, restart, mute) are queued as flags and
// taken once by the loop, so a press between two frames is never lost and
// never counted twice. The mouse (or a finger) steers by position: move the
// pointer and the catcher follows it.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let queued = 0;
  /** Pointer x in logical 1280-wide coordinates, or null when untouched. */
  let pointerX = null;
  let pointerDown = false;
  let click = null;

  function logicalX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 1280;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') queued |= ACTION_CONFIRM;
    if (event.code === 'KeyP') queued |= ACTION_PAUSE;
    if (event.code === 'KeyR') queued |= ACTION_RESTART;
    if (event.code === 'KeyM') queued |= ACTION_MUTE;
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    pointerX = logicalX(event.clientX);
  });
  canvas.addEventListener('pointerdown', (event) => {
    pointerX = logicalX(event.clientX);
    pointerDown = true;
    click = { x: logicalX(event.clientX), y: ((event.clientY - canvas.getBoundingClientRect().top) / canvas.getBoundingClientRect().height) * 720 };
  });
  window.addEventListener('pointerup', () => {
    pointerDown = false;
  });

  return {
    /** -1, 0 or 1 from the arrow keys / A / D. */
    keyMove() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** Take and clear the queued one-shot actions. */
    takeActions() {
      const taken = queued;
      queued = 0;
      return taken;
    },
    /** Pointer x (logical) while the pointer is over the canvas. */
    pointerX() {
      return pointerX;
    },
    pointerDown() {
      return pointerDown;
    },
    /** Take and clear the last click position (logical), if any. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
