// COLD LEDGER — match flow: eight ends, eight stones per team per end (16 a
// end), alternating throws with the hammer throwing last, hammer to the loser
// of each end, blank end keeps it, extra end if tied. You are RED; a named
// rival skip (draw artist / guard tactician / take-out bully) sits across the
// sheet, the ice changes every end, and every shot starts with a call:
// DRAW / GUARD / FREEZE / TAKE-OUT / HIT & ROLL.
import {
  ENDS_IN_MATCH, HACK, STONES_PER_TEAM_PER_END, VIEW_HEIGHT, VIEW_WIDTH,
  clamp, makeSeededRandom, otherTeam, speedToWeight, weightToSpeed,
} from './config.js';
import {
  anyStoneMoving, createStone, launchStone, predictShotPath,
  removeOutOfPlayStones, stepStonePhysics,
} from './physics.js';
import { applySweepStroke, resetSweepForShot, updateSweepPowerAndTrail } from './sweep.js';
import { aimAiShotAtPlan, chooseAiShotPlan, describeAiPlanForBanner } from './ai-skip.js';
import { recordEndScoreAndMoveHammer, scoreEndFromHouse, drawFinalScoreboard, drawRivalSelect } from './scoreboard.js';
import { drawWholeSheet, shotCallChipAt } from './render-sheet.js';
import { aimAngleFromPointer, bindMouseAndKeyboard } from './input.js';
import { playReleaseSlide, playScoreChime, playStoneClack, playSweepBrush, unlockRinkAudio } from './sound.js';
import { stageScreenshotShot } from './shots.js';
import { RIVALS, rivalByKey } from './rivals.js';
import { iceForEnd } from './ice-conditions.js';
import { SHOT_CALLS, planShotCall, shotCallByKey } from './shot-calls.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261228;

const state = {
  stones: [], brushTrail: [], impactRings: [], activeStone: null,
  end: 1, totalScore: { red: 0, gold: 0 }, endScores: [],
  hammerTeam: 'red', turnTeam: 'gold',
  stonesLeft: { red: STONES_PER_TEAM_PER_END, gold: STONES_PER_TEAM_PER_END },
  phase: 'rival-select', aimAngle: 0, weight01: speedToWeight(408), curlDirection: -1,
  prediction: null, banner: '', bannerUntil: 0,
  sweepPower: 0, sweepStrokes: 0, sweepingStoneId: -1,
  aiTimer: 0, aiPlan: null, aiSweepTimer: 0, endTimer: 0, shotFrozen: false,
  rival: RIVALS[2], ice: iceForEnd(1, seed), shotCall: 'draw', seed,
  random: makeSeededRandom(seed), onStoneImpact: null,
};

function announce(message, holdMs = 3400) {
  state.banner = message;
  state.bannerUntil = performance.now() + holdMs;
  statusLine.textContent = message;
}

state.onStoneImpact = (a, b, strength) => {
  const shooter = Math.hypot(a.vx, a.vy) >= Math.hypot(b.vx, b.vy) ? a : b;
  state.impactRings.push({
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, radius: 24, alpha: 1,
    label: shooter.frozeOnto ? 'FROZEN ON!' : shooter.rolledAfterHit ? 'HIT & ROLL!'
      : strength > 150 ? 'TAKE-OUT!' : strength > 60 ? 'CLACK!' : '',
  });
  if (!state.shotFrozen) playStoneClack(strength);
};

function refreshAimPrediction() {
  if (state.phase !== 'aim') { state.prediction = null; return; }
  state.prediction = predictShotPath(state, HACK, state.aimAngle, weightToSpeed(state.weight01), state.curlDirection);
}

// Picking a call sets the suggested line and weight for this ice; the player
// can still nudge both before releasing.
function selectShotCall(callKey) {
  if (state.phase !== 'aim') return;
  state.shotCall = callKey;
  const plan = planShotCall(state, callKey, 'red');
  state.aimAngle = plan.aimAngle;
  state.weight01 = speedToWeight(plan.speed);
  const call = shotCallByKey(callKey);
  announce(`CALL: ${call.label} — ${call.hint}`, 2200);
  refreshAimPrediction();
}

function startEnd() {
  state.stones = [];
  state.brushTrail = [];
  state.impactRings = [];
  state.activeStone = null;
  state.ice = iceForEnd(state.end, seed);
  state.stonesLeft = { red: STONES_PER_TEAM_PER_END, gold: STONES_PER_TEAM_PER_END };
  state.turnTeam = otherTeam(state.hammerTeam); // hammer throws last
  resetSweepForShot(state);
  const endName = state.end > ENDS_IN_MATCH ? 'EXTRA END' : `END ${state.end} OF ${ENDS_IN_MATCH}`;
  announce(`${endName} — ${state.ice.label}: ${state.ice.note}`, 4200);
  beginTurn(true);
}

function beginTurn(keepBanner = false) {
  if (state.stonesLeft.red === 0 && state.stonesLeft.gold === 0) { finishEnd(); return; }
  if (state.turnTeam === 'red') {
    state.phase = 'aim';
    state.shotCall = 'draw';
    const plan = planShotCall(state, 'draw', 'red');
    state.aimAngle = plan.aimAngle;
    state.weight01 = speedToWeight(plan.speed);
    const lastStone = state.stonesLeft.red === 1 && state.hammerTeam === 'red';
    if (!keepBanner) {
      announce(lastStone
        ? `LAST STONE — HAMMER IN YOUR HAND vs ${state.rival.name}`
        : `YOUR SHOT — CALL IT (1–5), AIM, RELEASE`);
    }
    refreshAimPrediction();
  } else {
    state.phase = 'ai-aim';
    state.aiTimer = 0.7;
    state.aiPlan = chooseAiShotPlan(state, state.random);
    state.shotCall = state.aiPlan.kind;
    if (!keepBanner) announce(describeAiPlanForBanner(state, state.aiPlan));
    state.prediction = null;
  }
}

function releaseStoneForTeam(team, aimAngle, speed, curlDirection, shotCall) {
  const stone = createStone(team, HACK.x, HACK.y);
  state.stones.push(stone);
  state.activeStone = stone;
  state.stonesLeft[team] -= 1;
  resetSweepForShot(state);
  launchStone(stone, aimAngle, speed, curlDirection, shotCall);
  state.phase = 'sliding';
  state.prediction = null;
  state.aiSweepTimer = 0.4;
  playReleaseSlide();
  return stone;
}

function releasePlayerShot() {
  if (state.phase !== 'aim') return;
  const call = shotCallByKey(state.shotCall);
  announce(`${call.label} — RED AWAY!`, 2000);
  releaseStoneForTeam('red', state.aimAngle, weightToSpeed(state.weight01), state.curlDirection, state.shotCall);
}

function releaseAiShot() {
  const shot = aimAiShotAtPlan(state, state.aiPlan, state.random);
  state.weight01 = speedToWeight(shot.speed);
  releaseStoneForTeam('gold', shot.aimAngle, shot.speed, shot.curlDirection, shot.kind);
}

function sweepActiveStone() {
  if (state.phase !== 'sliding' || !state.activeStone) return;
  if (state.activeStone.team !== 'red') return; // you sweep your own stone
  if (applySweepStroke(state, state.activeStone, performance.now())) {
    playSweepBrush();
    if (state.sweepStrokes === 1) announce('SWEEPING — LINE STRAIGHTENS, STONE RUNS LONGER', 2200);
  }
}

function finishShotAndAlternateTurn() {
  const removed = removeOutOfPlayStones(state);
  if (removed.length) announce(removed.some((s) => s.team === state.turnTeam) ? 'OUT OF PLAY — STONE REMOVED' : 'STONE REMOVED FROM THE SHEET', 2200);
  state.activeStone = null;
  state.turnTeam = otherTeam(state.turnTeam);
  beginTurn();
}

function finishEnd() {
  const result = scoreEndFromHouse(state);
  const previousHammer = state.hammerTeam;
  recordEndScoreAndMoveHammer(state, result);
  state.phase = 'end-over';
  state.endTimer = 2.6;
  const endName = state.end > ENDS_IN_MATCH ? 'EXTRA END' : `END ${state.end}`;
  if (result.winner === 'red') announce(`${endName}: YOU SCORE ${result.points} — LAST STONE TO ${state.rival.short}`);
  else if (result.winner === 'gold') announce(`${endName}: ${state.rival.name} SCORES ${result.points} — LAST STONE TO YOU`);
  else announce(`${endName} BLANK — LAST STONE STAYS WITH ${previousHammer === 'red' ? 'YOU' : state.rival.short}`);
  playScoreChime(result.winner === 'red');
}

function advanceAfterEnd() {
  const tied = state.totalScore.red === state.totalScore.gold;
  if (state.end >= ENDS_IN_MATCH && !tied) {
    state.phase = 'match-over';
    announce(state.totalScore.red > state.totalScore.gold
      ? `YOU BEAT ${state.rival.name}` : `${state.rival.name} TAKES THE LEDGER`, 60000);
    return;
  }
  state.end += 1; // tied after eight: extra end decides it
  startEnd();
}

export function restartMatch(rival = state.rival) {
  state.rival = rival;
  state.end = 1;
  state.totalScore = { red: 0, gold: 0 };
  state.endScores = [];
  state.hammerTeam = 'red';
  state.shotFrozen = false;
  state.random = makeSeededRandom(seed);
  startEnd();
}

function chooseRival(index) {
  const rival = RIVALS[clamp(index, 0, RIVALS.length - 1)];
  announce(`${rival.name} · ${rival.styleLabel} — ${rival.motto}`, 3000);
  restartMatch(rival);
}

function updateSimulation(dt) {
  if (state.shotFrozen) return;
  const now = performance.now();
  if (state.banner && now > state.bannerUntil && state.phase !== 'match-over') state.banner = '';
  for (const ring of state.impactRings) { ring.radius += dt * 130; ring.alpha -= dt * 1.7; }
  state.impactRings = state.impactRings.filter((ring) => ring.alpha > 0);
  updateSweepPowerAndTrail(state, dt, now);

  if (state.phase === 'ai-aim') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) releaseAiShot();
    return;
  }
  if (state.phase === 'end-over') {
    state.endTimer -= dt;
    if (state.endTimer <= 0) advanceAfterEnd();
    return;
  }
  if (state.phase !== 'sliding') return;

  // The rival sweeps its own draws and freezes when they look light.
  if (state.activeStone && state.activeStone.team === 'gold' && state.activeStone.moving) {
    state.aiSweepTimer -= dt;
    const speed = Math.hypot(state.activeStone.vx, state.activeStone.vy);
    if (state.aiSweepTimer <= 0 && speed < 310 && state.activeStone.x < 900) {
      applySweepStroke(state, state.activeStone, now);
      state.aiSweepTimer = 0.22;
    }
  }
  const subSteps = 3;
  for (let i = 0; i < subSteps; i++) stepStonePhysics(state, (dt * 1.4) / subSteps, state.onStoneImpact);
  if (!anyStoneMoving(state)) finishShotAndAlternateTurn();
}

function renderFrame() {
  const counting = new Set(scoreEndFromHouse(state).countingStones.map((s) => s.id));
  drawWholeSheet(ctx, state, counting);
  if (state.phase === 'rival-select') drawRivalSelect(ctx, state);
  if (state.phase === 'match-over') drawFinalScoreboard(ctx, state);
}

let lastTimestamp = performance.now();
function gameLoop(timestamp) {
  const dt = clamp((timestamp - lastTimestamp) / 1000, 0, 0.05);
  lastTimestamp = timestamp;
  updateSimulation(dt);
  renderFrame();
  requestAnimationFrame(gameLoop);
}

bindMouseAndKeyboard(canvas, {
  onAimPointer(x, y) {
    unlockRinkAudio();
    if (state.phase === 'aim' && y > 130) { state.aimAngle = aimAngleFromPointer(x, y); refreshAimPrediction(); }
  },
  onNudgeAim(delta) {
    if (state.phase === 'aim') { state.aimAngle = clamp(state.aimAngle + delta, -0.34, 0.34); refreshAimPrediction(); }
  },
  onAdjustWeight(delta) {
    if (state.phase === 'aim') { state.weight01 = clamp(state.weight01 + delta, 0, 1); refreshAimPrediction(); }
  },
  onToggleCurl() {
    unlockRinkAudio();
    if (state.phase === 'aim') {
      state.curlDirection *= -1;
      const plan = planShotCall(state, state.shotCall, 'red');
      state.aimAngle = plan.aimAngle;
      refreshAimPrediction();
    }
  },
  onPrimaryPress(x, y) {
    unlockRinkAudio();
    if (state.phase === 'rival-select') {
      const index = Math.floor((x - 130) / 360);
      if (y >= 180 && y <= 390 && index >= 0 && index < 3) chooseRival(index);
      return;
    }
    const chip = shotCallChipAt(x, y);
    if (state.phase === 'aim' && chip) { selectShotCall(chip); return; }
    if (state.phase === 'aim') releasePlayerShot();
    else if (state.phase === 'sliding') sweepActiveStone();
    else if (state.phase === 'match-over') restartMatch();
  },
  onReleaseKey() { unlockRinkAudio(); releasePlayerShot(); },
  onSweepKey() {
    unlockRinkAudio();
    if (state.phase === 'aim') releasePlayerShot();
    else sweepActiveStone();
  },
  onRestartKey() { if (state.phase === 'match-over' || state.phase === 'end-over') restartMatch(); },
  onNewRivalKey() {
    if (state.phase === 'match-over') { state.phase = 'rival-select'; state.banner = ''; }
  },
  onNumberKey(number) {
    unlockRinkAudio();
    if (state.phase === 'rival-select' && number >= 1 && number <= 3) chooseRival(number - 1);
    else if (state.phase === 'aim' && SHOT_CALLS[number - 1]) selectShotCall(SHOT_CALLS[number - 1].key);
  },
});

const shotNumber = Number(params.get('shot'));
if (shotNumber >= 1 && shotNumber <= 4) {
  stageScreenshotShot(state, shotNumber);
  refreshAimPrediction();
  renderFrame();
} else if (rivalByKey(params.get('rival'))) {
  restartMatch(rivalByKey(params.get('rival')));
} else {
  state.phase = 'rival-select';
  announce('PICK YOUR RIVAL — KEYS 1–3 OR CLICK A CARD', 60000);
  state.banner = ''; // the cards say it; keep the sheet clean behind them
}
window.__coldLedger = { state, restartMatch, chooseRival, selectShotCall, releasePlayerShot, sweepActiveStone, VIEW_WIDTH, VIEW_HEIGHT };
requestAnimationFrame(gameLoop);
