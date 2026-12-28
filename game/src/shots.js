// Screenshot staging (?shot=1..4): each scene is built by placing real stones,
// launching through the real physics and sweeping through the real sweep code,
// then freezing mid-action — no mock artwork, the game rendering itself.
import { HACK, speedToWeight } from './config.js';
import { createStone, launchStone, placeRestingStone, stepStonePhysics } from './physics.js';
import { applySweepStroke } from './sweep.js';
import { recordEndScoreAndMoveHammer } from './scoreboard.js';

function setMatchContext(state, { end, hammerTeam, endScores, totals }) {
  state.end = end;
  state.hammerTeam = hammerTeam;
  state.endScores = endScores;
  state.totalScore = { ...totals };
}
function simulateSeconds(state, seconds, sweepEverySeconds = 0) {
  const step = 1 / 120;
  let sweptAt = 0;
  for (let t = 0; t < seconds; t += step) {
    state.sweepPower = Math.max(0, state.sweepPower - step * 0.55);
    if (state.sweepPower <= 0.02) state.sweepingStoneId = -1;
    stepStonePhysics(state, step, state.onStoneImpact);
    if (sweepEverySeconds && state.activeStone && state.activeStone.moving && t - sweptAt >= sweepEverySeconds) {
      applySweepStroke(state, state.activeStone, performance.now() - (seconds - t) * 1000);
      sweptAt = t;
    }
    if (state.activeStone && !state.activeStone.moving) break;
  }
  for (const ring of state.impactRings) { ring.radius += 34; ring.alpha = Math.max(0.45, ring.alpha - 0.4); }
  const now = performance.now();
  for (const mark of state.brushTrail) {
    mark.alpha = Math.max(0.18, 0.95 - ((now - mark.bornAt) / 1000) * 0.16);
  }
}
function launchStagedStone(state, team, aimAngle, speed, curlDirection) {
  const stone = createStone(team, HACK.x, HACK.y);
  state.stones.push(stone);
  state.activeStone = stone;
  state.stonesLeft[team] -= 1;
  launchStone(stone, aimAngle, speed, curlDirection);
  state.phase = 'sliding';
  return stone;
}

// Cover: last stone of the last end, hammer in the player's hand, score tied,
// house full of both colours, brush trail scrubbing the sliding red stone in.
export function stageShot1LastStoneHammer(state) {
  setMatchContext(state, {
    end: 4, hammerTeam: 'red',
    endScores: [
      { end: 1, winner: 'red', points: 2 },
      { end: 2, winner: 'gold', points: 3 },
      { end: 3, winner: 'red', points: 1 },
    ],
    totals: { red: 3, gold: 3 },
  });
  placeRestingStone(state, 'gold', 1004, 230);
  placeRestingStone(state, 'red', 1046, 266);
  placeRestingStone(state, 'gold', 962, 278);
  placeRestingStone(state, 'red', 1082, 204);
  placeRestingStone(state, 'gold', 1096, 288);
  placeRestingStone(state, 'red', 818, 176);
  placeRestingStone(state, 'gold', 884, 308);
  state.stonesLeft = { red: 1, gold: 0 };
  state.turnTeam = 'red';
  state.weight01 = speedToWeight(415);
  state.curlDirection = -1;
  launchStagedStone(state, 'red', -0.028, 415, -1);
  simulateSeconds(state, 1.82, 0.13);
  state.banner = 'LAST STONE — HAMMER IN YOUR HAND · TIED 3–3';
  state.shotFrozen = true;
}

// Aim / weight / curl decision before a draw, guards and counters already set.
export function stageShot2AimWeightCurl(state) {
  setMatchContext(state, {
    end: 2, hammerTeam: 'gold',
    endScores: [{ end: 1, winner: 'red', points: 2 }],
    totals: { red: 2, gold: 0 },
  });
  placeRestingStone(state, 'gold', 852, 302);
  placeRestingStone(state, 'red', 985, 288);
  placeRestingStone(state, 'gold', 1048, 218);
  placeRestingStone(state, 'red', 1076, 292);
  state.stonesLeft = { red: 2, gold: 2 };
  state.turnTeam = 'red';
  state.phase = 'aim';
  state.aimAngle = -0.04;
  state.weight01 = speedToWeight(412);
  state.curlDirection = 1;
  state.banner = 'YOUR SHOT — AIM · WEIGHT · CURL, THEN RELEASE';
  state.shotFrozen = true;
}

// Take-out: the red shooter has just smashed gold's shot stone out of the house.
export function stageShot3TakeOutCollision(state) {
  setMatchContext(state, {
    end: 3, hammerTeam: 'red',
    endScores: [
      { end: 1, winner: 'red', points: 2 },
      { end: 2, winner: 'gold', points: 3 },
    ],
    totals: { red: 2, gold: 3 },
  });
  placeRestingStone(state, 'gold', 1008, 238);
  placeRestingStone(state, 'red', 1058, 286);
  placeRestingStone(state, 'gold', 954, 196);
  placeRestingStone(state, 'red', 850, 286);
  placeRestingStone(state, 'gold', 1104, 300);
  state.stonesLeft = { red: 2, gold: 1 };
  state.turnTeam = 'red';
  state.weight01 = speedToWeight(565);
  state.curlDirection = 1;
  let impactSeen = false;
  const previousHandler = state.onStoneImpact;
  state.onStoneImpact = (a, b, strength) => { impactSeen = true; if (previousHandler) previousHandler(a, b, strength); };
  launchStagedStone(state, 'red', -0.012, 565, 1);
  for (let t = 0; t < 4 && !impactSeen; t += 1 / 120) stepStonePhysics(state, 1 / 120, state.onStoneImpact);
  simulateSeconds(state, 0.58, 0);
  state.banner = 'TAKE-OUT! GOLD SHOT STONE REMOVED';
  state.shotFrozen = true;
}

// Final board: a swept draw came to rest counting, end 4 scored through the
// real scoring path, and the brass scoreboard declares the winner.
export function stageShot4FinalScoreboard(state) {
  setMatchContext(state, {
    end: 4, hammerTeam: 'red',
    endScores: [
      { end: 1, winner: 'red', points: 2 },
      { end: 2, winner: 'gold', points: 3 },
      { end: 3, winner: 'red', points: 1 },
    ],
    totals: { red: 3, gold: 3 },
  });
  placeRestingStone(state, 'gold', 958, 202);
  placeRestingStone(state, 'gold', 1072, 292);
  placeRestingStone(state, 'red', 1052, 196);
  placeRestingStone(state, 'gold', 862, 300);
  state.stonesLeft = { red: 1, gold: 0 };
  state.turnTeam = 'red';
  state.weight01 = speedToWeight(398);
  state.curlDirection = -1;
  launchStagedStone(state, 'red', 0.055, 398, -1);
  simulateSeconds(state, 6, 0.3);
  state.stonesLeft = { red: 0, gold: 0 };
  const result = { winner: 'red', points: 2 };
  recordEndScoreAndMoveHammer(state, result);
  state.phase = 'match-over';
  state.banner = '';
  state.shotFrozen = true;
}

export function stageScreenshotShot(state, shotNumber) {
  if (shotNumber === 1) stageShot1LastStoneHammer(state);
  else if (shotNumber === 2) stageShot2AimWeightCurl(state);
  else if (shotNumber === 3) stageShot3TakeOutCollision(state);
  else if (shotNumber === 4) stageShot4FinalScoreboard(state);
}
