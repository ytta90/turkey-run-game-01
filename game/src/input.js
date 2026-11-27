// Keyboard and mouse input, translated into game intents.
// Keys: Space / ArrowUp / W jump, ArrowDown / S slide or hide, ArrowRight / D
// burst, ArrowLeft / A slow down, P pause, M mute, R restart, Enter confirm.
// Mouse: click jumps during play, and clicks the on-screen buttons on the
// title and end screens. Touch taps behave like clicks.
export function makeInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let click = null;
  let clickConsumed = true;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    click = toLogical(event);
    clickConsumed = false;
  });

  return {
    held(code) {
      return keys.has(code);
    },
    wasPressed(...codes) {
      return codes.some((code) => pressed.has(code));
    },
    endFrame() {
      pressed.clear();
    },
    takeClick() {
      if (click === null || clickConsumed) return null;
      clickConsumed = true;
      return click;
    },
    get jumpHeld() {
      return keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW');
    },
    get slideHeld() {
      return keys.has('ArrowDown') || keys.has('KeyS');
    },
    get burstHeld() {
      return keys.has('ArrowRight') || keys.has('KeyD');
    },
    get slowHeld() {
      return keys.has('ArrowLeft') || keys.has('KeyA');
    },
  };
}
