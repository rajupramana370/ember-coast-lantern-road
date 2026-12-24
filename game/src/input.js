// Keyboard and mouse input: WASD/arrows to move, Shift to sprint, E to
// mount the cart, M for the full map, P to pause, drag to look around,
// mouse wheel to zoom.

export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = {
    keys,
    lookX: 0,
    lookY: 0,
    dragging: false,
    axis() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
    },
    sprinting() {
      return keys.has('shift');
    },
  };

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(key);
    if (key === 'e') hooks.onInteract();
    if (key === 'm') hooks.onToggleMap();
    if (key === 'p' || key === 'escape') hooks.onTogglePause();
    if (key === 'enter' || key === ' ') hooks.onConfirm();
    if (key === 'r') hooks.onRestart();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  let lastX = 0, lastY = 0;
  canvas.addEventListener('pointerdown', (e) => {
    input.dragging = true;
    lastX = e.clientX; lastY = e.clientY;
    hooks.onConfirm();
  });
  window.addEventListener('pointermove', (e) => {
    if (!input.dragging) return;
    input.lookX = Math.max(-260, Math.min(260, input.lookX - (e.clientX - lastX) * 1.6));
    input.lookY = Math.max(-190, Math.min(190, input.lookY - (e.clientY - lastY) * 1.6));
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener('pointerup', () => { input.dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    hooks.onZoom(e.deltaY < 0 ? 1.1 : 0.9);
  }, { passive: false });

  return input;
}
