// Keyboard and mouse state, sampled once per frame by the game loop.
// Movement: WASD or arrow keys. Aim: mouse. Fire: mouse button or Space.
// Dash: Shift. Pause: P. Restart / confirm: R or Enter. Mute: M.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    mouseX: 640,
    mouseY: 360,
    firing: false,
    dashPressed: false,
    pausePressed: false,
    confirmPressed: false,
    mutePressed: false,
    moveX: 0,
    moveY: 0,
  };

  function onKeyDown(e) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === 'shift' && !keys.has('shift')) state.dashPressed = true;
    if (k === 'p' && !keys.has('p')) state.pausePressed = true;
    if ((k === 'r' || k === 'enter') && !keys.has(k)) state.confirmPressed = true;
    if (k === 'm' && !keys.has('m')) state.mutePressed = true;
    keys.add(k);
  }

  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    state.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  }

  function onMouseDown(e) {
    if (e.button === 0) state.firing = true;
  }

  function onMouseUp(e) {
    if (e.button === 0) state.firing = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', () => { keys.clear(); state.firing = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Fold the held keys into an axis pair and clear one-shot presses.
  function sample() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y) || 1;
    state.moveX = x / len;
    state.moveY = y / len;
    state.firing = state.firing || keys.has(' ');
    return state;
  }

  function clearPresses() {
    state.dashPressed = false;
    state.pausePressed = false;
    state.confirmPressed = false;
    state.mutePressed = false;
  }

  return { state, sample, clearPresses };
}
