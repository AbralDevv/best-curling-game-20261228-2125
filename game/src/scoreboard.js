// Scoring and the scoreboard: end, hammer, score, rival and ice always on
// screen, per-end marks for all eight ends, and the final board. Closest
// stone scores; only stones in the house count, only those closer than the
// opponent's best. Blank end keeps the hammer where it is.
import { ENDS_IN_MATCH, HOUSE, PALETTE, STONES_PER_TEAM_PER_END, TEAMS, VIEW_WIDTH, distanceBetween, otherTeam } from './config.js';
import { stonesInHouse } from './physics.js';
import { RIVALS } from './rivals.js';

export function scoreEndFromHouse(state) {
  const inHouse = stonesInHouse(state);
  if (!inHouse.length) return { winner: null, points: 0, countingStones: [] };
  const winner = inHouse[0].team;
  const bestOpponent = inHouse.find((s) => s.team !== winner);
  const limit = bestOpponent ? distanceBetween(bestOpponent, HOUSE) : Infinity;
  const countingStones = inHouse.filter((s) => s.team === winner && distanceBetween(s, HOUSE) < limit);
  return { winner, points: countingStones.length, countingStones };
}

export function recordEndScoreAndMoveHammer(state, result) {
  state.endScores.push({ end: state.end, winner: result.winner, points: result.points });
  if (result.winner) {
    state.totalScore[result.winner] += result.points;
    state.hammerTeam = otherTeam(result.winner); // hammer goes to the team that lost the end
  }
  // Blank end (nobody in the house): hammer stays where it is.
  return state.hammerTeam;
}

export function matchWinner(state) {
  if (state.totalScore.red === state.totalScore.gold) return null;
  return state.totalScore.red > state.totalScore.gold ? 'red' : 'gold';
}

function drawStonePips(ctx, x, y, team, remaining) {
  for (let i = 0; i < STONES_PER_TEAM_PER_END; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 17, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < remaining ? TEAMS[team].stone : 'rgba(255,247,230,0.16)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.2; ctx.stroke();
  }
}

export function drawEndHammerScoreBar(ctx, state) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, VIEW_WIDTH, 58);
  ctx.fillStyle = PALETTE.brass; ctx.fillRect(0, 56, VIEW_WIDTH, 3);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = '900 27px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('COLD LEDGER', 22, 24);
  ctx.font = '700 12px Arial, sans-serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('EIGHT ENDS · THREE RIVALS · SHIFTING ICE', 24, 46);

  const cx = 640;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink; ctx.font = '900 23px Arial, sans-serif';
  const endLabel = state.end > ENDS_IN_MATCH ? 'EXTRA END' : `END ${state.end}/${ENDS_IN_MATCH}`;
  ctx.fillText(endLabel, cx - 255, 24);
  ctx.font = '700 12px Arial, sans-serif'; ctx.fillStyle = '#9fd8ef';
  ctx.fillText(state.ice ? `❄ ${state.ice.label}` : '', cx - 255, 46);
  ctx.font = '900 25px Arial, sans-serif';
  ctx.fillStyle = TEAMS.red.light; ctx.fillText(`YOU ${state.totalScore.red}`, cx - 105, 29);
  ctx.fillStyle = PALETTE.muted; ctx.fillText('—', cx, 29);
  ctx.fillStyle = TEAMS.gold.light;
  ctx.fillText(`${state.totalScore.gold} ${state.rival ? state.rival.short : 'GOLD'}`, cx + 112, 29);
  const hammerIsRed = state.hammerTeam === 'red';
  ctx.font = '900 17px Arial, sans-serif';
  ctx.fillStyle = hammerIsRed ? TEAMS.red.light : TEAMS.gold.light;
  ctx.fillText(`LAST STONE: ${hammerIsRed ? 'YOU' : (state.rival ? state.rival.short : 'GOLD')}`, cx + 268, 24);
  ctx.font = '700 12px Arial, sans-serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(state.rival ? `${state.rival.name} · ${state.rival.styleLabel}` : '', cx + 268, 46);

  drawStonePips(ctx, 1128, 20, 'red', state.stonesLeft.red);
  drawStonePips(ctx, 1128, 42, 'gold', state.stonesLeft.gold);
  ctx.restore();
}

export function drawPerEndScoreStrip(ctx, state, x, y) {
  ctx.save();
  ctx.font = '800 13px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const ends = Math.max(ENDS_IN_MATCH, state.endScores.length);
  for (let end = 1; end <= ends; end++) {
    const record = state.endScores.find((r) => r.end === end);
    const cellX = x + (end - 1) * 54;
    ctx.fillStyle = end === state.end && state.phase !== 'match-over' ? 'rgba(201,151,63,0.4)' : 'rgba(255,247,230,0.08)';
    ctx.fillRect(cellX - 25, y - 15, 50, 30);
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1; ctx.strokeRect(cellX - 25, y - 15, 50, 30);
    ctx.fillStyle = PALETTE.muted; ctx.fillText(end > ENDS_IN_MATCH ? 'EX' : `E${end}`, cellX - 12, y);
    ctx.fillStyle = record && record.winner ? TEAMS[record.winner].light : PALETTE.ink;
    ctx.fillText(record ? (record.winner ? `${record.points}` : '0') : '·', cellX + 13, y);
  }
  ctx.restore();
}

// Rival select: pick who sits across the sheet for this match (click / 1–3).
export function drawRivalSelect(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,8,2,0.55)';
  ctx.fillRect(0, 58, VIEW_WIDTH, 422);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.brassBright; ctx.font = '900 36px Georgia, serif';
  ctx.fillText('WHO SITS ACROSS THE SHEET?', VIEW_WIDTH / 2, 112);
  ctx.fillStyle = PALETTE.ink; ctx.font = '700 17px Arial, sans-serif';
  ctx.fillText('Eight ends · eight stones a team · the ice changes every end', VIEW_WIDTH / 2, 146);
  RIVALS.forEach((rival, i) => {
    const cardX = 130 + i * 360, cardY = 180, cardW = 320, cardH = 210;
    ctx.fillStyle = '#2b1808'; ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; ctx.strokeRect(cardX, cardY, cardW, cardH);
    ctx.fillStyle = TEAMS.gold.light; ctx.font = '900 15px Arial, sans-serif';
    ctx.fillText(rival.tier, cardX + cardW / 2, cardY + 30);
    ctx.fillStyle = PALETTE.ink; ctx.font = '900 30px Georgia, serif';
    ctx.fillText(rival.name, cardX + cardW / 2, cardY + 68);
    ctx.fillStyle = '#9fd8ef'; ctx.font = '900 19px Arial, sans-serif';
    ctx.fillText(rival.styleLabel, cardX + cardW / 2, cardY + 104);
    ctx.fillStyle = PALETTE.muted; ctx.font = 'italic 700 15px Georgia, serif';
    ctx.fillText(rival.motto, cardX + cardW / 2, cardY + 140);
    ctx.fillStyle = PALETTE.brassBright; ctx.font = '900 20px Arial, sans-serif';
    ctx.fillText(`PRESS ${i + 1} · CLICK TO PLAY`, cardX + cardW / 2, cardY + 180);
  });
  ctx.restore();
  return state;
}

export function drawFinalScoreboard(ctx, state) {
  const winner = matchWinner(state);
  const rival = state.rival;
  ctx.save();
  ctx.fillStyle = 'rgba(16,8,2,0.45)';
  ctx.fillRect(0, 58, VIEW_WIDTH, 422);
  const boxX = 300, boxY = 88, boxW = 680, boxH = 312;
  ctx.fillStyle = '#2b1808'; ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 4; ctx.strokeRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 1; ctx.strokeRect(boxX + 10, boxY + 10, boxW - 20, boxH - 20);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.brassBright; ctx.font = '900 34px Georgia, serif';
  ctx.fillText(
    winner === 'red' ? `🏆 YOU BEAT ${rival ? rival.name : 'GOLD'}`
      : winner === 'gold' ? `${rival ? rival.name : 'GOLD'} TAKES THE LEDGER` : 'A DEAD HEAT',
    VIEW_WIDTH / 2, boxY + 48);
  ctx.font = '700 16px Arial, sans-serif'; ctx.fillStyle = '#9fd8ef';
  ctx.fillText(rival ? `${rival.tier} · ${rival.styleLabel} — ${rival.motto}` : '', VIEW_WIDTH / 2, boxY + 80);
  ctx.font = '900 54px Arial, sans-serif';
  ctx.fillStyle = TEAMS.red.light; ctx.fillText(`YOU ${state.totalScore.red}`, VIEW_WIDTH / 2 - 165, boxY + 128);
  ctx.fillStyle = PALETTE.muted; ctx.fillText('—', VIEW_WIDTH / 2, boxY + 128);
  ctx.fillStyle = TEAMS.gold.light;
  ctx.fillText(`${state.totalScore.gold} ${rival ? rival.short : 'GOLD'}`, VIEW_WIDTH / 2 + 165, boxY + 128);
  drawPerEndScoreStrip(ctx, state, VIEW_WIDTH / 2 - 189, boxY + 188);
  ctx.fillStyle = PALETTE.ink; ctx.font = '700 17px Arial, sans-serif';
  ctx.fillText('8 ends · 16 stones an end · last stone to the loser · blank end keeps it', VIEW_WIDTH / 2, boxY + 230);
  ctx.fillStyle = PALETTE.brassBright; ctx.font = '900 21px Arial, sans-serif';
  ctx.fillText('Press R or click for a rematch · N for a new rival', VIEW_WIDTH / 2, boxY + 268);
  ctx.restore();
}
