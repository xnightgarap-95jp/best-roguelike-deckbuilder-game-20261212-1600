// input.js — mouse and keyboard, mapped into the game's 1280x720 stage.
// Clicks resolve against the hit regions the last drawn frame registered,
// topmost last-drawn first, so what you see is exactly what you can click.

export function attachInput(canvas, stage, handlers) {
  const toStage = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / stage.w, rect.height / stage.h);
    const ox = (rect.width - stage.w * scale) / 2;
    const oy = (rect.height - stage.h * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  };

  canvas.addEventListener("pointermove", (event) => handlers.onMove(toStage(event)));
  canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    handlers.onClick(toStage(event));
  });
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    handlers.onKey(event.key);
  });
}

export function hitTest(regions, point) {
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h) return r;
  }
  return null;
}
