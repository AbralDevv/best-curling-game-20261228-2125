// Screenshot staging (?shot=1..4): each scene is built by placing real stones,
// launching through the real physics and sweeping through the real sweep code,
// then freezing mid-action — no mock artwork, the game rendering itself.
// v2 scenes prove the new depth: last-stone decider vs a named rival, a
// FREEZE call, a take-out with sweep trail, and the final ledger.
import { HACK, speedToWeight } from './config.js';
import { createStone, launchStone, placeRestingStone, stepStonePhysics } from './physics.js';
import { applySweepStroke } from './sweep.js';
import { recordEndScoreAndMoveHammer } from './scoreboard.js';
import { rivalByKey } from './rivals.js';
import { ICE_CONDITIONS } from './ice-conditions.js';
import { planShotCall } from './shot-calls.js';

function setMatchContext(state, { end, hammerTeam, endScores, totals, rival, ice, shotCall }) {
  state.end = end;
  state.hammerTeam = hammerTeam;
  state.endScores = endScores;
  state.totalScore = { ...totals };
  state.rival = rivalByKey(rival);
  state.ice = ICE_CONDITIONS[ice];
  state.shotCall = shotCall;
}
function simulateSeconds(state, seconds, sweepEverySeconds = 0) {
  const step = 1 / 120;
  let sweptAt = -1;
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
  for (const ring of state.impactRings) { ring.radius += 34; ring.alpha = Math.max(0.5, ring.alpha - 0.4); }
  const now = performance.now();
  for (const mark of state.brushTrail) {
    mark.alpha = Math.max(0.25, 0.95 - ((now - mark.bornAt) / 1000) * 0.14);
  }
}
function launchStagedCall(state, team, callKey) {
  const plan = planShotCall(state, callKey, team);
  const stone = createStone(team, HACK.x, HACK.y);
  state.stones.push(stone);
  state.activeStone = stone;
  state.stonesLeft[team] -= 1;
  state.weight01 = speedToWeight(plan.speed);
  launchStone(stone, plan.aimAngle, plan.speed, state.curlDirection, callKey);
  state.phase = 'sliding';
  return stone;
}

// Cover: last stone of the eighth end, hammer in the player's hand, tied 6–6
// against Bruno Kett, house packed with both colours, sweepers scrubbing the
// sliding red stone in on swingy ice.
export function stageShot1LastStoneDecider(state) {
  setMatchContext(state, {
    end: 8, hammerTeam: 'red', rival: 'bruno', ice: 'swingy', shotCall: 'draw',
    endScores: [
      { end: 1, winner: 'red', points: 2 }, { end: 2, winner: 'gold', points: 2 },
      { end: 3, winner: 'red', points: 1 }, { end: 4, winner: 'gold', points: 1 },
      { end: 5, winner: 'gold', points: 2 }, { end: 6, winner: 'red', points: 2 },
      { end: 7, winner: 'red', points: 1 },
    ],
    totals: { red: 6, gold: 6 },
  });
  placeRestingStone(state, 'gold', 1002, 222);
  placeRestingStone(state, 'red', 1044, 232);
  placeRestingStone(state, 'gold', 958, 282);
  placeRestingStone(state, 'red', 966, 196);
  placeRestingStone(state, 'gold', 1052, 286);
  placeRestingStone(state, 'red', 1090, 252);
  placeRestingStone(state, 'gold', 920, 214);
  placeRestingStone(state, 'red', 916, 286);
  placeRestingStone(state, 'gold', 1088, 196);
  placeRestingStone(state, 'red', 1018, 318);
  placeRestingStone(state, 'gold', 1104, 300);
  placeRestingStone(state, 'red', 838, 196);
  placeRestingStone(state, 'gold', 872, 308);
  state.stonesLeft = { red: 1, gold: 0 };
  state.turnTeam = 'red';
  state.curlDirection = -1;
  launchStagedCall(state, 'red', 'draw');
  simulateSeconds(state, 1.85, 0.13);
  state.banner = 'LAST STONE — TIED 6–6 vs BRUNO KETT';
  state.shotFrozen = true;
}

// FREEZE call before release: chip lit, predicted line dying on Maren's shot
// stone, keen-ice indicator in the top bar.
export function stageShot2FreezeCall(state) {
  setMatchContext(state, {
    end: 5, hammerTeam: 'gold', rival: 'maren', ice: 'keen', shotCall: 'freeze',
    endScores: [
      { end: 1, winner: 'red', points: 2 }, { end: 2, winner: 'gold', points: 1 },
      { end: 3, winner: 'gold', points: 2 }, { end: 4, winner: 'red', points: 2 },
    ],
    totals: { red: 4, gold: 3 },
  });
  placeRestingStone(state, 'gold', 1006, 236);
  placeRestingStone(state, 'red', 1058, 282);
  placeRestingStone(state, 'gold', 962, 300);
  placeRestingStone(state, 'red', 880, 178);
  placeRestingStone(state, 'gold', 852, 302);
  placeRestingStone(state, 'red', 1086, 204);
  state.stonesLeft = { red: 3, gold: 3 };
  state.turnTeam = 'red';
  state.phase = 'aim';
  state.curlDirection = 1;
  const plan = planShotCall(state, 'freeze', 'red');
  state.aimAngle = plan.aimAngle;
  state.weight01 = speedToWeight(plan.speed);
  state.banner = 'FREEZE CALL — DIE ON VOSS’S SHOT STONE';
  state.shotFrozen = true;
}

// Take-out impact: the red shooter has just smashed Kett's shot stone out,
// sweep trail scrubbed down the sheet behind it, heavy ice.
export function stageShot3TakeOutImpact(state) {
  setMatchContext(state, {
    end: 6, hammerTeam: 'red', rival: 'bruno', ice: 'heavy', shotCall: 'take-out',
    endScores: [
      { end: 1, winner: 'red', points: 2 }, { end: 2, winner: 'gold', points: 2 },
      { end: 3, winner: 'gold', points: 1 }, { end: 4, winner: 'red', points: 1 },
      { end: 5, winner: 'gold', points: 2 },
    ],
    totals: { red: 3, gold: 5 },
  });
  placeRestingStone(state, 'gold', 1008, 238);
  placeRestingStone(state, 'red', 1062, 296);
  placeRestingStone(state, 'red', 848, 296);
  placeRestingStone(state, 'gold', 1112, 308);
  placeRestingStone(state, 'gold', 884, 182);
  state.stonesLeft = { red: 2, gold: 2 };
  state.turnTeam = 'red';
  state.curlDirection = 1;
  let impactSeen = false;
  const previousHandler = state.onStoneImpact;
  state.onStoneImpact = (a, b, strength) => { impactSeen = true; if (previousHandler) previousHandler(a, b, strength); };
  launchStagedCall(state, 'red', 'take-out');
  for (let t = 0; t < 5 && !impactSeen; t += 1 / 120) {
    stepStonePhysics(state, 1 / 120, state.onStoneImpact);
    if (Math.round(t * 120) % 16 === 0 && state.activeStone.moving) {
      applySweepStroke(state, state.activeStone, performance.now() - (2.2 - t) * 500);
    }
  }
  simulateSeconds(state, 0.32, 0);
  state.impactRings = state.impactRings.slice(-1);
  for (const mark of state.brushTrail) mark.alpha = Math.max(mark.alpha, 0.55);
  state.banner = 'TAKE-OUT! KETT’S SHOT STONE REMOVED';
  state.shotFrozen = true;
}

// Final ledger: eighth end scored through the real scoring path, named rival
// and all eight per-end marks on the board.
export function stageShot4FinalLedger(state) {
  setMatchContext(state, {
    end: 8, hammerTeam: 'red', rival: 'bruno', ice: 'keen', shotCall: 'draw',
    endScores: [
      { end: 1, winner: 'red', points: 2 }, { end: 2, winner: 'gold', points: 2 },
      { end: 3, winner: 'red', points: 1 }, { end: 4, winner: 'gold', points: 1 },
      { end: 5, winner: 'gold', points: 2 }, { end: 6, winner: 'red', points: 2 },
      { end: 7, winner: 'red', points: 1 },
    ],
    totals: { red: 6, gold: 5 },
  });
  placeRestingStone(state, 'gold', 958, 202);
  placeRestingStone(state, 'gold', 1072, 296);
  placeRestingStone(state, 'red', 1052, 198);
  placeRestingStone(state, 'gold', 862, 302);
  placeRestingStone(state, 'red', 916, 286);
  state.stonesLeft = { red: 1, gold: 0 };
  state.turnTeam = 'red';
  state.curlDirection = -1;
  launchStagedCall(state, 'red', 'draw');
  simulateSeconds(state, 7, 0.3);
  state.stonesLeft = { red: 0, gold: 0 };
  recordEndScoreAndMoveHammer(state, { winner: 'red', points: 1 });
  state.phase = 'match-over';
  state.banner = '';
  state.shotFrozen = true;
}

export function stageScreenshotShot(state, shotNumber) {
  if (shotNumber === 1) stageShot1LastStoneDecider(state);
  else if (shotNumber === 2) stageShot2FreezeCall(state);
  else if (shotNumber === 3) stageShot3TakeOutImpact(state);
  else if (shotNumber === 4) stageShot4FinalLedger(state);
}
