// HAMMER & HOUSE — match flow: 4 ends, 4 stones per team per end, alternating
// throws with the hammer throwing last, hammer to the loser of each end.
// You are RED; the GOLD skip answers every stone with a plan of its own.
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
import { recordEndScoreAndMoveHammer, scoreEndFromHouse, drawFinalScoreboard } from './scoreboard.js';
import { drawWholeSheet } from './render-sheet.js';
import { aimAngleFromPointer, bindMouseAndKeyboard } from './input.js';
import { playReleaseSlide, playScoreChime, playStoneClack, playSweepBrush, unlockRinkAudio } from './sound.js';
import { stageScreenshotShot } from './shots.js';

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
  phase: 'aim', aimAngle: 0, weight01: speedToWeight(408), curlDirection: -1,
  prediction: null, banner: '', bannerUntil: 0,
  sweepPower: 0, sweepStrokes: 0, sweepingStoneId: -1,
  aiTimer: 0, aiPlan: null, aiSweepTimer: 0, endTimer: 0, shotFrozen: false,
  random: makeSeededRandom(seed), onStoneImpact: null,
};

function announce(message) {
  state.banner = message;
  state.bannerUntil = performance.now() + 3400;
  statusLine.textContent = message;
}

state.onStoneImpact = (a, b, strength) => {
  state.impactRings.push({
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, radius: 22, alpha: 1,
    label: strength > 150 ? 'TAKE-OUT!' : strength > 60 ? 'CLACK!' : '',
  });
  if (!state.shotFrozen) playStoneClack(strength);
};

function refreshAimPrediction() {
  if (state.phase !== 'aim') { state.prediction = null; return; }
  state.prediction = predictShotPath(state, HACK, state.aimAngle, weightToSpeed(state.weight01), state.curlDirection);
}

function startEnd() {
  state.stones = [];
  state.brushTrail = [];
  state.impactRings = [];
  state.activeStone = null;
  state.stonesLeft = { red: STONES_PER_TEAM_PER_END, gold: STONES_PER_TEAM_PER_END };
  state.turnTeam = otherTeam(state.hammerTeam); // hammer throws last
  resetSweepForShot(state);
  beginTurn();
}

function beginTurn() {
  if (state.stonesLeft.red === 0 && state.stonesLeft.gold === 0) { finishEnd(); return; }
  if (state.turnTeam === 'red') {
    state.phase = 'aim';
    state.aimAngle = 0;
    const lastStone = state.stonesLeft.red === 1 && state.hammerTeam === 'red';
    announce(lastStone ? 'LAST STONE — HAMMER IN YOUR HAND' : `END ${state.end} — YOUR SHOT, RED`);
    refreshAimPrediction();
  } else {
    state.phase = 'ai-aim';
    state.aiTimer = 0.85;
    state.aiPlan = chooseAiShotPlan(state, state.random);
    announce(describeAiPlanForBanner(state.aiPlan));
    state.prediction = null;
  }
}

function releaseStoneForTeam(team, aimAngle, speed, curlDirection) {
  const stone = createStone(team, HACK.x, HACK.y);
  state.stones.push(stone);
  state.activeStone = stone;
  state.stonesLeft[team] -= 1;
  resetSweepForShot(state);
  launchStone(stone, aimAngle, speed, curlDirection);
  state.phase = 'sliding';
  state.prediction = null;
  state.aiSweepTimer = 0.4;
  playReleaseSlide();
  return stone;
}

function releasePlayerShot() {
  if (state.phase !== 'aim') return;
  announce(state.weight01 > 0.78 ? 'TAKE-OUT WEIGHT — RED AWAY!' : state.weight01 < 0.34 ? 'GUARD WEIGHT — RED AWAY' : 'DRAW WEIGHT — RED AWAY');
  releaseStoneForTeam('red', state.aimAngle, weightToSpeed(state.weight01), state.curlDirection);
}

function releaseAiShot() {
  const shot = aimAiShotAtPlan(state.aiPlan, state.random);
  state.weight01 = speedToWeight(shot.speed);
  state.curlDirection = shot.curlDirection;
  releaseStoneForTeam('gold', shot.aimAngle, shot.speed, shot.curlDirection);
}

function sweepActiveStone() {
  if (state.phase !== 'sliding' || !state.activeStone) return;
  if (state.activeStone.team !== 'red') return; // you sweep your own stone
  if (applySweepStroke(state, state.activeStone, performance.now())) {
    playSweepBrush();
    if (state.sweepStrokes === 1) announce('SWEEPING — LINE STRAIGHTENS, STONE RUNS LONGER');
  }
}

function finishShotAndAlternateTurn() {
  const removed = removeOutOfPlayStones(state);
  if (removed.length) announce(removed.some((s) => s.team === state.turnTeam) ? 'OUT OF PLAY — STONE REMOVED' : 'STONE REMOVED FROM THE SHEET');
  state.activeStone = null;
  state.turnTeam = otherTeam(state.turnTeam);
  beginTurn();
}

function finishEnd() {
  const result = scoreEndFromHouse(state);
  const previousHammer = state.hammerTeam;
  recordEndScoreAndMoveHammer(state, result);
  state.phase = 'end-over';
  state.endTimer = 3.0;
  if (result.winner === 'red') announce(`END ${state.end}: RED SCORES ${result.points} — HAMMER TO GOLD`);
  else if (result.winner === 'gold') announce(`END ${state.end}: GOLD SCORES ${result.points} — HAMMER TO YOU`);
  else announce(`END ${state.end} BLANK — HAMMER STAYS WITH ${previousHammer === 'red' ? 'YOU' : 'GOLD'}`);
  playScoreChime(result.winner === 'red');
}

function advanceAfterEnd() {
  if (state.end >= ENDS_IN_MATCH) {
    state.phase = 'match-over';
    announce(state.totalScore.red > state.totalScore.gold ? 'YOU WIN THE RINK' : state.totalScore.gold > state.totalScore.red ? 'GOLD TAKES THE RINK' : 'A DEAD HEAT');
    return;
  }
  state.end += 1;
  startEnd();
}

export function restartMatch() {
  state.end = 1;
  state.totalScore = { red: 0, gold: 0 };
  state.endScores = [];
  state.hammerTeam = 'red';
  state.shotFrozen = false;
  state.random = makeSeededRandom(seed);
  startEnd();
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

  // The gold skip sweeps its own draws when they look light.
  if (state.activeStone && state.activeStone.team === 'gold' && state.activeStone.moving) {
    state.aiSweepTimer -= dt;
    const speed = Math.hypot(state.activeStone.vx, state.activeStone.vy);
    if (state.aiSweepTimer <= 0 && speed < 310 && state.activeStone.x < 900) {
      applySweepStroke(state, state.activeStone, now);
      state.aiSweepTimer = 0.22;
    }
  }
  const subSteps = 3;
  for (let i = 0; i < subSteps; i++) stepStonePhysics(state, (dt * 1.22) / subSteps, state.onStoneImpact);
  if (!anyStoneMoving(state)) finishShotAndAlternateTurn();
}

function renderFrame() {
  const counting = new Set(scoreEndFromHouse(state).countingStones.map((s) => s.id));
  drawWholeSheet(ctx, state, counting);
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
    if (state.phase === 'aim') { state.aimAngle = aimAngleFromPointer(x, y); refreshAimPrediction(); }
  },
  onNudgeAim(delta) {
    if (state.phase === 'aim') { state.aimAngle = clamp(state.aimAngle + delta, -0.34, 0.34); refreshAimPrediction(); }
  },
  onAdjustWeight(delta) {
    if (state.phase === 'aim') { state.weight01 = clamp(state.weight01 + delta, 0, 1); refreshAimPrediction(); }
  },
  onToggleCurl() {
    unlockRinkAudio();
    if (state.phase === 'aim') { state.curlDirection *= -1; refreshAimPrediction(); }
  },
  onPrimaryPress() {
    unlockRinkAudio();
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
});

const shotNumber = Number(params.get('shot'));
if (shotNumber >= 1 && shotNumber <= 4) {
  stageScreenshotShot(state, shotNumber);
  refreshAimPrediction();
  renderFrame();
} else {
  restartMatch();
}
window.__hammerHouse = { state, restartMatch, releasePlayerShot, sweepActiveStone, VIEW_WIDTH, VIEW_HEIGHT };
requestAnimationFrame(gameLoop);
