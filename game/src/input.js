// Comet Courier — keyboard and mouse input. The ship answers in the same
// frame: keys set a thrust vector, the mouse steers toward the pointer when
// it was moved recently or a button is held, and taps start or restart.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseSeenAt = -Infinity;
    this.mouseDown = false;
    this.pressed = new Set();
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.key.toLowerCase());
      this.keys.add(event.key.toLowerCase());
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });

    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.mouseX = (event.clientX - rect.left) * scaleX;
      this.mouseY = (event.clientY - rect.top) * scaleY;
      this.mouseSeenAt = performance.now();
    });
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.mouseDown = true;
      this.pressed.add('click');
    });
    window.addEventListener('pointerup', () => {
      this.mouseDown = false;
    });
  }

  // True once for a key or click pressed since the last frame, then cleared.
  wasPressed(name) {
    return this.pressed.has(name);
  }

  endFrame() {
    this.pressed.clear();
  }

  // Unit thrust vector from WASD / arrows, or null when no key is held.
  keyVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) x -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) x += 1;
    if (this.keys.has('arrowup') || this.keys.has('w')) y -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) y += 1;
    if (x === 0 && y === 0) return null;
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length };
  }

  // The mouse steers only while it is fresh (moved in the last 2.5 seconds)
  // or a button is held, so keyboard players are never fought by a stale pointer.
  mouseActive(nowMs) {
    return this.mouseDown || nowMs - this.mouseSeenAt < 2500;
  }
}
