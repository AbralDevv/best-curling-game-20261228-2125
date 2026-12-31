// Mouse + keyboard controls: aim with the pointer (or arrows), set weight with
// the wheel / W-S, flip curl with C or right-click, release with click / Enter,
// then sweep with repeated clicks or Space while the stone slides.
import { HACK, clamp } from './config.js';

export function aimAngleFromPointer(pointerX, pointerY) {
  return clamp(Math.atan2(pointerY - HACK.y, Math.max(60, pointerX - HACK.x)), -0.34, 0.34);
}

export function bindMouseAndKeyboard(canvas, handlers) {
  const toCanvasPoint = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvasPoint(event);
    handlers.onAimPointer(point.x, point.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const point = toCanvasPoint(event);
    if (event.button === 2) handlers.onToggleCurl();
    else handlers.onPrimaryPress(point.x, point.y);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    handlers.onAdjustWeight(event.deltaY < 0 ? 0.035 : -0.035);
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (key === 'arrowup' || key === 'a') handlers.onNudgeAim(-0.006);
    else if (key === 'arrowdown' || key === 'd') handlers.onNudgeAim(0.006);
    else if (key === 'arrowright' || key === 'w') handlers.onAdjustWeight(0.025);
    else if (key === 'arrowleft' || key === 's') handlers.onAdjustWeight(-0.025);
    else if (key === 'c' || key === 'q' || key === 'e') handlers.onToggleCurl();
    else if (key === 'enter') handlers.onReleaseKey();
    else if (key === ' ') handlers.onSweepKey();
    else if (key === 'r') handlers.onRestartKey();
    else if (key === 'n') handlers.onNewRivalKey();
    else if (['1', '2', '3', '4', '5'].includes(key)) handlers.onNumberKey(Number(key));
  });
}
