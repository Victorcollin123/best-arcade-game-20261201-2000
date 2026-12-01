// Keyboard and mouse state, read once per frame by the world update.
// Keys are tracked as a set of codes so holding two directions at once works,
// and "pressed" edges fire exactly once (menus, pause, restart, mute).
const TRACKED = [
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'KeyA', 'KeyD', 'KeyW', 'KeyS',
  'Space', 'KeyZ', 'KeyX', 'KeyP', 'KeyM', 'KeyR', 'KeyH', 'Enter', 'Escape',
];

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false, inside: false };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (TRACKED.includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.down = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });

  return {
    held,
    pressed,
    mouse,
    isDown(code) { return held.has(code); },
    wasPressed(code) { return pressed.has(code); },
    steerAxis() {
      let axis = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) axis -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) axis += 1;
      return axis;
    },
    thrustAxis() {
      let axis = 0;
      if (held.has('ArrowUp') || held.has('KeyW')) axis -= 1;
      if (held.has('ArrowDown') || held.has('KeyS')) axis += 1;
      return axis;
    },
    firing() {
      return held.has('Space') || held.has('KeyZ') || mouse.down;
    },
    endFrame() { pressed.clear(); mouse.clicked = false; },
  };
}
