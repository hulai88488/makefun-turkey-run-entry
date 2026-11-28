// Input: keyboard and mouse, read once a frame. Jump is Space, Up or W (or a click /
// tap); duck is Down or S while on the ground. Confirm is Space, Enter or a click.
// Pause is P or Escape. The game never reads a key it did not ask for.
export const ACTION_JUMP = 1 << 0;
export const ACTION_DUCK = 1 << 1;
export const ACTION_CONFIRM = 1 << 2;
export const ACTION_PAUSE = 1 << 3;

export function createInput(canvas) {
  let held = 0;
  let pressed = 0;

  function keyDown(e) {
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      pressed |= ACTION_JUMP | ACTION_CONFIRM;
      held |= ACTION_JUMP;
      e.preventDefault();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      held |= ACTION_DUCK;
      e.preventDefault();
    } else if (e.code === 'Enter') {
      pressed |= ACTION_CONFIRM;
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      pressed |= ACTION_PAUSE;
    }
  }

  function keyUp(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') held &= ~ACTION_JUMP;
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') held &= ~ACTION_DUCK;
  }

  function pointerDown(e) {
    // A click is a jump (and a confirm on a menu). A click low on the screen ducks.
    const rect = canvas.getBoundingClientRect();
    const y = (e.clientY - rect.top) / rect.height;
    if (y > 0.75) held |= ACTION_DUCK;
    else pressed |= ACTION_JUMP | ACTION_CONFIRM;
    e.preventDefault();
  }

  function pointerUp() {
    held &= ~ACTION_DUCK;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);

  return {
    /** The held jump/duck flags for this frame's step. */
    held() {
      return held;
    },
    /** The pressed actions since the last call; each is reported once. */
    takeActions() {
      const a = pressed;
      pressed = 0;
      return a;
    },
  };
}
