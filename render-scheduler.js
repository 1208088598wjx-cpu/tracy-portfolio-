/** Decides when a frame is necessary. No Three.js, DOM or application state. */
export function createRenderScheduler({ render }) {
  let dirty = true;
  let paused = false;
  let visible = true;
  return {
    invalidate() { dirty = true; },
    pause() { paused = true; },
    resume() { paused = false; },
    setVisible(value) { visible = value; if (visible) dirty = true; },
    tick() {
      if (paused || !visible || !dirty) return false;
      dirty = false;
      render();
      return true;
    },
  };
}
