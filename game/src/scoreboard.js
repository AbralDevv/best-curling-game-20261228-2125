// Scoring and the brass scoreboard: end, hammer and score always on screen,
// per-end marks, and the final board. Closest stone scores; only stones in
// the house count, and only those closer than the opponent's best.
import { ENDS_IN_MATCH, HOUSE, PALETTE, TEAMS, VIEW_WIDTH, distanceBetween, otherTeam } from './config.js';
import { stonesInHouse } from './physics.js';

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

function drawStonePips(ctx, x, y, team, remaining, total) {
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 22, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < remaining ? TEAMS[team].stone : 'rgba(255,247,230,0.16)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.5; ctx.stroke();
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
  ctx.fillText('HAMMER & HOUSE', 22, 29);
  ctx.font = '700 13px Arial, sans-serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('GRANITE & BRASS NIGHT RINK', 24, 49);

  // Centre board: END n/4 · RED score — GOLD score · HAMMER holder.
  const cx = VIEW_WIDTH / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink; ctx.font = '900 25px Arial, sans-serif';
  ctx.fillText(`END ${state.end}/${ENDS_IN_MATCH}`, cx - 250, 29);
  ctx.fillStyle = TEAMS.red.light; ctx.fillText(`RED ${state.totalScore.red}`, cx - 105, 29);
  ctx.fillStyle = PALETTE.muted; ctx.fillText('—', cx, 29);
  ctx.fillStyle = TEAMS.gold.light; ctx.fillText(`${state.totalScore.gold} GOLD`, cx + 105, 29);
  const hammerIsRed = state.hammerTeam === 'red';
  ctx.font = '900 20px Arial, sans-serif';
  ctx.fillStyle = hammerIsRed ? TEAMS.red.light : TEAMS.gold.light;
  ctx.fillText(`⚒ HAMMER: ${hammerIsRed ? 'YOU' : 'GOLD'}`, cx + 262, 29);

  drawStonePips(ctx, 1046, 20, 'red', state.stonesLeft.red, 4);
  drawStonePips(ctx, 1046, 42, 'gold', state.stonesLeft.gold, 4);
  ctx.font = '700 11px Arial, sans-serif'; ctx.fillStyle = PALETTE.muted; ctx.textAlign = 'left';
  ctx.fillText('stones left', 1142, 31);
  ctx.restore();
}

export function drawPerEndScoreStrip(ctx, state, x, y) {
  ctx.save();
  ctx.font = '800 15px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let end = 1; end <= ENDS_IN_MATCH; end++) {
    const record = state.endScores.find((r) => r.end === end);
    const cellX = x + (end - 1) * 74;
    ctx.fillStyle = end === state.end && state.phase !== 'match-over' ? 'rgba(201,151,63,0.35)' : 'rgba(255,247,230,0.08)';
    ctx.fillRect(cellX - 33, y - 17, 66, 34);
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1; ctx.strokeRect(cellX - 33, y - 17, 66, 34);
    ctx.fillStyle = PALETTE.muted; ctx.fillText(`E${end}`, cellX - 18, y);
    ctx.fillStyle = record && record.winner ? TEAMS[record.winner].light : PALETTE.ink;
    ctx.fillText(record ? (record.winner ? `${record.points}` : '0') : '·', cellX + 14, y);
  }
  ctx.restore();
}

export function drawFinalScoreboard(ctx, state) {
  const winner = matchWinner(state);
  ctx.save();
  ctx.fillStyle = 'rgba(16,8,2,0.45)';
  ctx.fillRect(0, 58, VIEW_WIDTH, 422);
  const boxX = 340, boxY = 96, boxW = 600, boxH = 300;
  ctx.fillStyle = '#2b1808'; ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 4; ctx.strokeRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 1; ctx.strokeRect(boxX + 10, boxY + 10, boxW - 20, boxH - 20);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.brassBright; ctx.font = '900 34px Georgia, serif';
  ctx.fillText(winner === 'red' ? '🏆 YOU WIN THE RINK' : winner === 'gold' ? 'GOLD TAKES THE RINK' : 'A DEAD HEAT', VIEW_WIDTH / 2, boxY + 52);
  ctx.font = '900 54px Arial, sans-serif';
  ctx.fillStyle = TEAMS.red.light; ctx.fillText(`RED ${state.totalScore.red}`, VIEW_WIDTH / 2 - 150, boxY + 122);
  ctx.fillStyle = PALETTE.muted; ctx.fillText('—', VIEW_WIDTH / 2, boxY + 122);
  ctx.fillStyle = TEAMS.gold.light; ctx.fillText(`${state.totalScore.gold} GOLD`, VIEW_WIDTH / 2 + 150, boxY + 122);
  drawPerEndScoreStrip(ctx, state, VIEW_WIDTH / 2 - 111, boxY + 182);
  ctx.fillStyle = PALETTE.ink; ctx.font = '700 19px Arial, sans-serif';
  ctx.fillText('4 ends · hammer to the loser of each end · closest stone scores', VIEW_WIDTH / 2, boxY + 228);
  ctx.fillStyle = PALETTE.brassBright; ctx.font = '900 22px Arial, sans-serif';
  ctx.fillText('Press R or click PLAY AGAIN for a new match', VIEW_WIDTH / 2, boxY + 264);
  ctx.restore();
}
