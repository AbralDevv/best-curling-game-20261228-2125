// Rendering the sheet from above: bright pebbled ice, the big house rings,
// stones with handles and shadows, sweeper figures scrubbing beside the
// sliding stone, boards and crowd silhouettes, shot-call chips, aim line,
// weight meter and impact rings. Legible first, character second.
import {
  BACK_LINE_X, DRAW_WEIGHT, GUARD_WEIGHT, HACK, HOG_LINE_X, HOUSE, ICE, PALETTE,
  STONE_RADIUS, TAKEOUT_WEIGHT, TEAMS, VIEW_HEIGHT, VIEW_WIDTH, clamp, speedToWeight,
} from './config.js';
import { drawBrushTrail } from './sweep.js';
import { drawEndHammerScoreBar, drawPerEndScoreStrip } from './scoreboard.js';
import { SHOT_CALLS, shotCallByKey } from './shot-calls.js';

// Shot-call chips sit on the ice under the top bar; game.js hit-tests clicks
// against this same geometry.
export const SHOT_CHIP = { x: 44, y: 84, w: 148, h: 34, gap: 8 };
export function shotCallChipAt(x, y) {
  for (let i = 0; i < SHOT_CALLS.length; i++) {
    const chipX = SHOT_CHIP.x + i * (SHOT_CHIP.w + SHOT_CHIP.gap);
    if (x >= chipX && x <= chipX + SHOT_CHIP.w && y >= SHOT_CHIP.y && y <= SHOT_CHIP.y + SHOT_CHIP.h) {
      return SHOT_CALLS[i].key;
    }
  }
  return null;
}

function drawBoardsAndCrowd(ctx) {
  ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (let plank = 0; plank < VIEW_WIDTH; plank += 86) {
    ctx.fillStyle = plank % 172 === 0 ? PALETTE.wood : PALETTE.woodLight;
    ctx.globalAlpha = 0.4; ctx.fillRect(plank, 58, 84, VIEW_HEIGHT - 58); ctx.globalAlpha = 1;
  }
  // Crowd silhouettes behind the boards, top and bottom, heads and shoulders.
  for (const rowY of [70, 412]) {
    for (let i = 0; i < 46; i++) {
      const x = 24 + i * 28 + ((i * 37) % 9);
      const bob = ((i * 53) % 5) - 2;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(20,10,4,0.95)' : 'rgba(43,24,8,0.9)';
      ctx.beginPath(); ctx.arc(x, rowY + bob, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 9, rowY + 6 + bob, 18, 9);
    }
  }
  // Brass lamps over the sheet.
  for (const lampX of [220, 560, 900, 1150]) {
    const glow = ctx.createRadialGradient(lampX, 84, 4, lampX, 84, 170);
    glow.addColorStop(0, 'rgba(255,214,140,0.20)'); glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow; ctx.fillRect(lampX - 170, 58, 340, 240);
    ctx.beginPath(); ctx.arc(lampX, 66, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe6a8'; ctx.fill();
  }
}

function drawIceSheetAndLines(ctx) {
  const gradient = ctx.createLinearGradient(ICE.left, ICE.top, ICE.right, ICE.bottom);
  gradient.addColorStop(0, PALETTE.iceLight); gradient.addColorStop(0.5, PALETTE.ice); gradient.addColorStop(1, PALETTE.iceDeep);
  ctx.fillStyle = gradient;
  ctx.fillRect(ICE.left, ICE.top, ICE.right - ICE.left, ICE.bottom - ICE.top);
  // Pebbled texture: dense deterministic speckle, light and shadow grains.
  for (let i = 0; i < 1500; i++) {
    const x = ICE.left + ((i * 173 + ((i * i) % 61)) % (ICE.right - ICE.left));
    const y = ICE.top + ((i * 97 + ((i * 31) % 47)) % (ICE.bottom - ICE.top));
    ctx.fillStyle = i % 3 === 0 ? 'rgba(70,130,165,0.20)' : 'rgba(255,255,255,0.55)';
    ctx.fillRect(x, y, 2.4, 2.4);
  }
  ctx.strokeStyle = 'rgba(90,150,185,0.25)'; ctx.lineWidth = 1;
  for (let i = 0; i < 22; i++) {
    const y = ICE.top + 14 + ((i * 61) % (ICE.bottom - ICE.top - 28));
    ctx.beginPath(); ctx.moveTo(ICE.left + ((i * 211) % 500), y); ctx.lineTo(ICE.left + 420 + ((i * 211) % 700), y + 8); ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.woodLight; ctx.lineWidth = 4;
  ctx.strokeRect(ICE.left, ICE.top, ICE.right - ICE.left, ICE.bottom - ICE.top);
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(23,58,77,0.4)';
  ctx.beginPath(); ctx.moveTo(ICE.left, ICE.centreY); ctx.lineTo(ICE.right, ICE.centreY); ctx.stroke();
  const labelledLine = (x, label, colour) => {
    ctx.strokeStyle = colour; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, ICE.top); ctx.lineTo(x, ICE.bottom); ctx.stroke();
    ctx.fillStyle = colour; ctx.font = '900 14px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x, ICE.bottom - 14);
  };
  labelledLine(HOG_LINE_X, 'HOG', '#b8860b');
  labelledLine(HOUSE.x, 'TEE', 'rgba(23,58,77,0.75)');
  labelledLine(BACK_LINE_X, 'BACK', '#c12745');
  ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(HACK.x - 38, HACK.y - 28, 24, 56);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; ctx.strokeRect(HACK.x - 38, HACK.y - 28, 24, 56);
  ctx.fillStyle = PALETTE.iceInk; ctx.font = '900 13px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HACK', HACK.x - 26, HACK.y + 46);
}

export function drawHouseRings(ctx) {
  const rings = [
    [HOUSE.outer, PALETTE.ringTeal], [HOUSE.middle, PALETTE.ringCream],
    [HOUSE.inner, PALETTE.ringCrimson], [HOUSE.button, PALETTE.ringCream],
  ];
  ctx.save();
  for (const [radius, colour] of rings) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = colour; ctx.fill();
    ctx.strokeStyle = 'rgba(20,10,4,0.5)'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 7, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brass; ctx.fill();
  ctx.restore();
}

export function drawGraniteStone(ctx, stone, isCounting, isMovingStone) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.beginPath(); ctx.ellipse(6, 9, STONE_RADIUS + 2, STONE_RADIUS - 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(23,58,77,0.35)'; ctx.fill();
  if (isCounting) {
    ctx.beginPath(); ctx.arc(0, 0, STONE_RADIUS + 7, 0, Math.PI * 2);
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3.5; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
  }
  const body = ctx.createRadialGradient(-7, -8, 3, 0, 0, STONE_RADIUS + 2);
  body.addColorStop(0, '#f0ead9'); body.addColorStop(0.55, '#a39a86'); body.addColorStop(1, '#57503f');
  ctx.beginPath(); ctx.arc(0, 0, STONE_RADIUS, 0, Math.PI * 2); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#2e2a20'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, STONE_RADIUS - 4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.rotate(stone.angle || 0);
  ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, Math.PI * 2); ctx.fillStyle = team.stone; ctx.fill();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = team.handle;
  ctx.fillRect(-12, -3.6, 24, 7.2);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; ctx.strokeRect(-12, -3.6, 24, 7.2);
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fillStyle = team.dark; ctx.fill();
  ctx.restore();
  if (isMovingStone) {
    ctx.save();
    ctx.strokeStyle = 'rgba(23,58,77,0.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_RADIUS + 10, -0.7, 0.7); ctx.stroke();
    ctx.restore();
  }
}

// Two sweeper figures flanking the sliding stone, brooms scrubbing the ice
// just ahead of it — harder and faster when sweep power is up.
function drawSweeperFigures(ctx, state) {
  const stone = state.activeStone;
  if (!stone || !stone.moving) return;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  const team = TEAMS[stone.team];
  const scrub = Math.sin(performance.now() / (state.sweepPower > 0.05 ? 45 : 130)) * (state.sweepPower > 0.05 ? 9 : 4);
  ctx.save();
  for (const side of [-1, 1]) {
    const fx = stone.x + ux * 6 - uy * side * (STONE_RADIUS + 26);
    const fy = stone.y + uy * 6 + ux * side * (STONE_RADIUS + 26);
    // Legs in stride.
    ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fx, fy);
    ctx.lineTo(fx - ux * 16 - uy * side * 7, fy - uy * 16 + ux * side * 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(fx, fy);
    ctx.lineTo(fx - ux * 10 + uy * side * 10, fy - uy * 10 - ux * side * 10); ctx.stroke();
    // Torso in team colours, leaning into the scrub.
    ctx.strokeStyle = team.stone; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(fx, fy);
    ctx.lineTo(fx + ux * 13, fy + uy * 13); ctx.stroke();
    // Head.
    ctx.beginPath(); ctx.arc(fx + ux * 21, fy + uy * 21, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e8b98d'; ctx.fill();
    ctx.strokeStyle = team.dark; ctx.lineWidth = 2; ctx.stroke();
    // Broom shaft down to the ice ahead of the stone, head scrubbing sideways.
    const brushX = stone.x + ux * (STONE_RADIUS + 16) - uy * (side * 12 + scrub);
    const brushY = stone.y + uy * (STONE_RADIUS + 16) + ux * (side * 12 + scrub);
    ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(fx + ux * 13, fy + uy * 13); ctx.lineTo(brushX, brushY); ctx.stroke();
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(brushX - uy * 11, brushY + ux * 11);
    ctx.lineTo(brushX + uy * 11, brushY - ux * 11);
    ctx.stroke();
  }
  ctx.restore();
}

function drawImpactRings(ctx, state) {
  ctx.save();
  for (const ring of state.impactRings) {
    ctx.globalAlpha = clamp(ring.alpha, 0, 1);
    ctx.strokeStyle = '#c12745'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PALETTE.iceInk; ctx.font = '900 20px Arial, sans-serif'; ctx.textAlign = 'center';
    if (ring.label) ctx.fillText(ring.label, ring.x, ring.y - ring.radius - 14);
  }
  ctx.restore();
}

export function drawAimLineAndPredictedPath(ctx, state) {
  if (state.phase !== 'aim' || !state.prediction) return;
  const { points, hitStone } = state.prediction;
  ctx.save();
  ctx.fillStyle = PALETTE.iceInk;
  points.forEach((point, index) => {
    if (index === 0) return;
    ctx.globalAlpha = 0.95 - index / (points.length + 4);
    ctx.beginPath(); ctx.arc(point.x, point.y, index % 3 === 0 ? 4.6 : 3, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  const rest = points[points.length - 1];
  const call = shotCallByKey(state.shotCall);
  ctx.strokeStyle = hitStone ? '#c12745' : '#0f7a72'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(hitStone ? hitStone.x : rest.x, hitStone ? hitStone.y : rest.y, STONE_RADIUS + 6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = hitStone ? '#c12745' : '#0b5a53';
  ctx.font = '900 18px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const labelX = clamp(hitStone ? hitStone.x : rest.x, 120, 1160);
  const labelY = Math.max(145, (hitStone ? hitStone.y : rest.y) - 62);
  ctx.fillText(hitStone ? `${call.label} LINE` : `${call.label} RESTS HERE`, labelX, labelY);
  ctx.restore();
}

// The five calls as big chips; the active call is lit. Keys 1–5 or click.
export function drawShotCallChips(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  SHOT_CALLS.forEach((call, i) => {
    const chipX = SHOT_CHIP.x + i * (SHOT_CHIP.w + SHOT_CHIP.gap);
    const active = state.shotCall === call.key;
    ctx.fillStyle = active ? '#c12745' : 'rgba(24,12,4,0.82)';
    ctx.fillRect(chipX, SHOT_CHIP.y, SHOT_CHIP.w, SHOT_CHIP.h);
    ctx.strokeStyle = active ? '#ffe27a' : PALETTE.brass;
    ctx.lineWidth = active ? 3.5 : 1.5;
    ctx.strokeRect(chipX, SHOT_CHIP.y, SHOT_CHIP.w, SHOT_CHIP.h);
    ctx.fillStyle = active ? '#ffffff' : PALETTE.muted;
    ctx.font = '900 17px Arial, sans-serif';
    ctx.fillText(`${i + 1} ${call.label}`, chipX + SHOT_CHIP.w / 2, SHOT_CHIP.y + SHOT_CHIP.h / 2);
  });
  const active = shotCallByKey(state.shotCall);
  ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.iceInk;
  ctx.font = '900 16px Arial, sans-serif';
  ctx.fillText(
    state.phase === 'aim' ? `CALL: ${active.label} — ${active.hint}` : `LAST CALL: ${active.label}`,
    SHOT_CHIP.x + 2, SHOT_CHIP.y + SHOT_CHIP.h + 17);
  ctx.restore();
}

export function drawWeightMeterAndControls(ctx, state) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel; ctx.fillRect(0, 420, VIEW_WIDTH, 60);
  ctx.fillStyle = PALETTE.brass; ctx.fillRect(0, 420, VIEW_WIDTH, 3);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.brassBright; ctx.font = '900 16px Arial, sans-serif';
  ctx.fillText('WEIGHT', 24, 438);
  const barX = 118, barW = 400, barY = 430, barH = 20;
  const gradient = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  gradient.addColorStop(0, '#2a9d8f'); gradient.addColorStop(0.55, '#f2b705'); gradient.addColorStop(1, '#d7263d');
  ctx.fillStyle = 'rgba(255,247,230,0.14)'; ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = gradient; ctx.fillRect(barX, barY, barW * state.weight01, barH);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.strokeRect(barX, barY, barW, barH);
  ctx.font = '900 12px Arial, sans-serif'; ctx.textAlign = 'center';
  for (const [speed, label] of [[GUARD_WEIGHT, 'GUARD'], [DRAW_WEIGHT, 'DRAW'], [TAKEOUT_WEIGHT, 'TAKE-OUT']]) {
    const markerX = barX + barW * speedToWeight(speed);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(markerX, barY - 3); ctx.lineTo(markerX, barY + barH + 3); ctx.stroke();
    ctx.fillStyle = PALETTE.ink; ctx.fillText(label, markerX, barY + barH + 14);
  }
  const needleX = barX + barW * state.weight01;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(needleX, barY - 8); ctx.lineTo(needleX - 7, barY - 18); ctx.lineTo(needleX + 7, barY - 18); ctx.closePath(); ctx.fill();

  ctx.textAlign = 'left'; ctx.font = '900 17px Arial, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(state.curlDirection < 0 ? 'CURL ↖ IN' : 'CURL ↙ OUT', 540, 438);
  ctx.font = '700 13px Arial, sans-serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(state.phase === 'sliding'
    ? 'SWEEP! Click / SPACE — straightens'
    : '1–5 call · aim · wheel · C curl', 540, 462);
  drawPerEndScoreStrip(ctx, state, 800, 450);
  ctx.restore();
}

export function drawBannerMessage(ctx, state) {
  if (!state.banner) return;
  ctx.save();
  ctx.font = '900 23px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const width = ctx.measureText(state.banner).width + 44;
  ctx.fillStyle = 'rgba(24,12,4,0.9)';
  ctx.fillRect(VIEW_WIDTH / 2 - width / 2, 356, width, 40);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
  ctx.strokeRect(VIEW_WIDTH / 2 - width / 2, 356, width, 40);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.fillText(state.banner, VIEW_WIDTH / 2, 377);
  ctx.restore();
}

export function drawWholeSheet(ctx, state, countingStoneIds) {
  drawBoardsAndCrowd(ctx);
  drawIceSheetAndLines(ctx);
  drawHouseRings(ctx);
  drawBrushTrail(ctx, state);
  drawAimLineAndPredictedPath(ctx, state);
  for (const stone of state.stones) {
    drawGraniteStone(ctx, stone, countingStoneIds.has(stone.id), stone.moving);
  }
  if (state.phase === 'aim') {
    drawGraniteStone(ctx, { x: HACK.x, y: HACK.y, team: state.turnTeam, angle: state.curlDirection * 0.4 }, false, false);
  }
  drawSweeperFigures(ctx, state);
  drawImpactRings(ctx, state);
  drawEndHammerScoreBar(ctx, state);
  drawWeightMeterAndControls(ctx, state);
  if (state.phase !== 'rival-select') drawShotCallChips(ctx, state);
  drawBannerMessage(ctx, state);
}
