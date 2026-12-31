// Sweeping: repeated click / Space strokes in front of a sliding stone.
// Each stroke leaves a visible brush trail on the ice, cuts friction (the stone
// runs longer) and straightens the curl — hard sweeping bends the line back.
import { clamp } from './config.js';

export function resetSweepForShot(state) {
  state.sweepPower = 0;
  state.sweepStrokes = 0;
  state.sweepingStoneId = -1;
  state.brushTrail = state.brushTrail.filter((mark) => mark.alpha > 0.25);
}

export function applySweepStroke(state, stone, nowMs) {
  if (!stone || !stone.moving) return false;
  state.sweepingStoneId = stone.id;
  state.sweepPower = clamp(state.sweepPower + 0.34, 0, 1);
  state.sweepStrokes += 1;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  // Two brush heads scrubbing just ahead of the stone, angled across its path.
  for (const side of [-1, 1]) {
    state.brushTrail.push({
      x: stone.x + ux * 30 - uy * side * 13,
      y: stone.y + uy * 30 + ux * side * 13,
      angle: Math.atan2(uy, ux) + side * 0.5,
      bornAt: nowMs, alpha: 0.95, side,
    });
  }
  if (state.brushTrail.length > 260) state.brushTrail.splice(0, state.brushTrail.length - 260);
  return true;
}

export function updateSweepPowerAndTrail(state, dt, nowMs) {
  state.sweepPower = clamp(state.sweepPower - dt * 0.55, 0, 1);
  if (state.sweepPower <= 0.02) state.sweepingStoneId = -1;
  for (const mark of state.brushTrail) {
    const ageSeconds = (nowMs - mark.bornAt) / 1000;
    mark.alpha = clamp(0.95 - ageSeconds * 0.055, 0, 0.95);
  }
  state.brushTrail = state.brushTrail.filter((mark) => mark.alpha > 0.03);
}

// Brush marks drawn as short frosted strokes with bristle ticks — the trail a
// judge can see from across the sheet, newest strokes brightest.
export function drawBrushTrail(ctx, state) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const mark of state.brushTrail) {
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.angle);
    ctx.globalAlpha = mark.alpha;
    ctx.strokeStyle = 'rgba(23,90,130,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2;
    for (let tick = -8; tick <= 8; tick += 4) {
      ctx.beginPath(); ctx.moveTo(tick, -5); ctx.lineTo(tick + 2, 5); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
