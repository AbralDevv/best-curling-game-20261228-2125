// Rendering the sheet from above: night-rink ice, the big house rings, granite
// stones with handles and shadows, aim line, weight meter and impact rings.
import {
  BACK_LINE_X, DRAW_WEIGHT, GUARD_WEIGHT, HACK, HOG_LINE_X, HOUSE, ICE, PALETTE,
  STONE_RADIUS, TAKEOUT_WEIGHT, TEAMS, VIEW_HEIGHT, VIEW_WIDTH, clamp, speedToWeight,
} from './config.js';
import { drawBrushTrail } from './sweep.js';
import { drawEndHammerScoreBar, drawPerEndScoreStrip } from './scoreboard.js';

function drawWoodenRinkFrame(ctx) {
  ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (let plank = 0; plank < VIEW_WIDTH; plank += 86) {
    ctx.fillStyle = plank % 172 === 0 ? PALETTE.wood : PALETTE.woodLight;
    ctx.globalAlpha = 0.35; ctx.fillRect(plank, 58, 84, VIEW_HEIGHT - 58); ctx.globalAlpha = 1;
  }
  // Brass lamps along the top of the ice.
  for (const lampX of [180, 470, 760, 1050]) {
    const glow = ctx.createRadialGradient(lampX, 70, 4, lampX, 70, 150);
    glow.addColorStop(0, 'rgba(255,214,140,0.30)'); glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow; ctx.fillRect(lampX - 150, 58, 300, 220);
  }
}

function drawIceSheetAndLines(ctx) {
  const gradient = ctx.createLinearGradient(ICE.left, ICE.top, ICE.right, ICE.bottom);
  gradient.addColorStop(0, PALETTE.iceLight); gradient.addColorStop(0.45, PALETTE.ice); gradient.addColorStop(1, PALETTE.iceDeep);
  ctx.fillStyle = gradient;
  ctx.fillRect(ICE.left, ICE.top, ICE.right - ICE.left, ICE.bottom - ICE.top);
  // Pebble speckle + skate scratches, deterministic pattern.
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  for (let i = 0; i < 340; i++) {
    const x = ICE.left + ((i * 173) % (ICE.right - ICE.left));
    const y = ICE.top + ((i * 97) % (ICE.bottom - ICE.top));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(191,230,242,0.20)'; ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const y = ICE.top + 14 + ((i * 61) % (ICE.bottom - ICE.top - 28));
    ctx.beginPath(); ctx.moveTo(ICE.left + ((i * 211) % 500), y); ctx.lineTo(ICE.left + 420 + ((i * 211) % 700), y + 8); ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
  ctx.strokeRect(ICE.left, ICE.top, ICE.right - ICE.left, ICE.bottom - ICE.top);
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(246,234,210,0.75)';
  ctx.beginPath(); ctx.moveTo(ICE.left, ICE.centreY); ctx.lineTo(ICE.right, ICE.centreY); ctx.stroke();
  const labelledLine = (x, label, colour) => {
    ctx.strokeStyle = colour; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, ICE.top); ctx.lineTo(x, ICE.bottom); ctx.stroke();
    ctx.fillStyle = colour; ctx.font = '900 14px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x, ICE.top + 16);
  };
  labelledLine(HOG_LINE_X, 'HOG', '#ffcf5c');
  labelledLine(HOUSE.x, 'TEE', 'rgba(246,234,210,0.9)');
  labelledLine(BACK_LINE_X, 'BACK', '#ff8a94');
  // Hack at delivery end.
  ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(HACK.x - 34, HACK.y - 26, 22, 52);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; ctx.strokeRect(HACK.x - 34, HACK.y - 26, 22, 52);
  ctx.fillStyle = PALETTE.brassBright; ctx.font = '900 13px Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HACK', HACK.x - 23, HACK.y + 42);
}

export function drawHouseRings(ctx, countingStoneIds) {
  const rings = [
    [HOUSE.outer, PALETTE.ringTeal], [HOUSE.middle, PALETTE.ringCream],
    [HOUSE.inner, PALETTE.ringCrimson], [HOUSE.button, PALETTE.ringCream],
  ];
  ctx.save();
  for (const [radius, colour] of rings) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = colour; ctx.fill();
    ctx.strokeStyle = 'rgba(20,10,4,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brass; ctx.fill();
  ctx.fillStyle = 'rgba(255,247,230,0.92)'; ctx.font = '900 15px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('THE HOUSE', HOUSE.x, HOUSE.y + HOUSE.outer + 17);
  ctx.restore();
  return countingStoneIds;
}

export function drawGraniteStone(ctx, stone, isCounting, isMovingStone) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  // Soft shadow first — stones sit on the ice, not in it.
  ctx.beginPath(); ctx.ellipse(5, 8, STONE_RADIUS + 2, STONE_RADIUS - 3, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fill();
  if (isCounting) {
    ctx.beginPath(); ctx.arc(0, 0, STONE_RADIUS + 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
  }
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_RADIUS + 2);
  body.addColorStop(0, '#e8e2d4'); body.addColorStop(0.55, '#9b9484'); body.addColorStop(1, '#57503f');
  ctx.beginPath(); ctx.arc(0, 0, STONE_RADIUS, 0, Math.PI * 2); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#2e2a20'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, STONE_RADIUS - 4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  // Coloured top + handle, rotated by the stone's spin.
  ctx.rotate(stone.angle || 0);
  ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, Math.PI * 2); ctx.fillStyle = team.stone; ctx.fill();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = team.handle;
  ctx.fillRect(-10, -3.2, 20, 6.4);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; ctx.strokeRect(-10, -3.2, 20, 6.4);
  ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fillStyle = team.dark; ctx.fill();
  ctx.restore();
  if (isMovingStone) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_RADIUS + 9, -0.7, 0.7); ctx.stroke();
    ctx.restore();
  }
}

function drawImpactRings(ctx, state) {
  ctx.save();
  for (const ring of state.impactRings) {
    ctx.globalAlpha = clamp(ring.alpha, 0, 1);
    ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 19px Arial, sans-serif'; ctx.textAlign = 'center';
    if (ring.label) ctx.fillText(ring.label, ring.x, ring.y - ring.radius - 12);
  }
  ctx.restore();
}

export function drawAimLineAndPredictedPath(ctx, state) {
  if (state.phase !== 'aim' || !state.prediction) return;
  const { points, hitStone } = state.prediction;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  points.forEach((point, index) => {
    if (index === 0) return;
    ctx.globalAlpha = 0.95 - index / (points.length + 4);
    ctx.beginPath(); ctx.arc(point.x, point.y, index % 3 === 0 ? 4.2 : 2.8, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  const rest = points[points.length - 1];
  ctx.strokeStyle = hitStone ? '#ff5c5c' : '#ffe27a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(hitStone ? hitStone.x : rest.x, hitStone ? hitStone.y : rest.y, STONE_RADIUS + 5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = hitStone ? '#ff8a94' : '#ffe27a';
  ctx.font = '900 17px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(hitStone ? 'TAKE-OUT LINE' : 'RESTS HERE', hitStone ? hitStone.x : rest.x - 62, (hitStone ? hitStone.y : rest.y) - 38);
  ctx.restore();
}

export function drawWeightMeterAndControls(ctx, state) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel; ctx.fillRect(0, 420, VIEW_WIDTH, 60);
  ctx.fillStyle = PALETTE.brass; ctx.fillRect(0, 420, VIEW_WIDTH, 3);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.brassBright; ctx.font = '900 16px Arial, sans-serif';
  ctx.fillText('WEIGHT', 24, 438);
  const barX = 118, barW = 470, barY = 430, barH = 20;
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

  ctx.textAlign = 'left'; ctx.font = '900 19px Arial, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  const curlLabel = state.curlDirection < 0 ? 'CURL ↖ IN-TURN' : 'CURL ↙ OUT-TURN';
  ctx.fillText(curlLabel, 622, 440);
  ctx.font = '700 14px Arial, sans-serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(state.phase === 'sliding'
    ? 'SWEEP! Click / SPACE — straightens + extends'
    : 'Mouse aim · wheel weight · C curl · click release', 622, 463);
  drawPerEndScoreStrip(ctx, state, 1002, 450);
  ctx.restore();
}

export function drawBannerMessage(ctx, state) {
  if (!state.banner) return;
  ctx.save();
  ctx.font = '900 24px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const width = ctx.measureText(state.banner).width + 44;
  ctx.fillStyle = 'rgba(24,12,4,0.88)';
  ctx.fillRect(VIEW_WIDTH / 2 - width / 2, 70, width, 40);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
  ctx.strokeRect(VIEW_WIDTH / 2 - width / 2, 70, width, 40);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.fillText(state.banner, VIEW_WIDTH / 2, 91);
  ctx.restore();
}

export function drawWholeSheet(ctx, state, countingStoneIds) {
  drawWoodenRinkFrame(ctx);
  drawIceSheetAndLines(ctx);
  drawHouseRings(ctx, countingStoneIds);
  drawBrushTrail(ctx, state);
  drawAimLineAndPredictedPath(ctx, state);
  for (const stone of state.stones) {
    drawGraniteStone(ctx, stone, countingStoneIds.has(stone.id), stone.moving);
  }
  if (state.phase === 'aim') {
    drawGraniteStone(ctx, { x: HACK.x, y: HACK.y, team: state.turnTeam, angle: state.curlDirection * 0.4 }, false, false);
  }
  drawImpactRings(ctx, state);
  drawEndHammerScoreBar(ctx, state);
  drawWeightMeterAndControls(ctx, state);
  drawBannerMessage(ctx, state);
}
