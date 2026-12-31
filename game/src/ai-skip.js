// The rival skip (GOLD): reads the house every shot and calls a real shot —
// draw, guard, freeze, take-out or hit-and-roll — through the same shot-call
// planner the player uses. Which call it makes is its style (rivals.js):
// Maren draws/freezes, Bruno hits, Ines builds a guard wall first.
import { HOUSE, clamp, distanceBetween } from './config.js';
import { stonesInHouse } from './physics.js';
import { planShotCall } from './shot-calls.js';

export function chooseAiShotPlan(state, random) {
  const rival = state.rival;
  const inHouse = stonesInHouse(state);
  const shotStone = inHouse[0] || null;
  const redBest = inHouse.find((s) => s.team === 'red') || null;
  const aiStonesLeft = state.stonesLeft.gold;
  const isLastAiStone = aiStonesLeft === 1;
  const early = aiStonesLeft >= 6;
  const guards = state.stones.filter((s) => !s.out && s.x > 620 && s.x < HOUSE.x - HOUSE.outer - 10 && Math.abs(s.y - HOUSE.y) < 80);
  const call = (kind, label) => ({ kind, label });

  if (redBest && distanceBetween(redBest, HOUSE) < rival.hitThreshold) {
    // Bruno clears anything; the others only hit when it really counts, and
    // Maren would rather freeze onto it than risk the miss.
    if (rival.style === 'draw-artist' && !isLastAiStone && random() < rival.freezeAppetite) {
      return call('freeze', 'FREEZE onto your shot stone');
    }
    if (rival.style === 'take-out-bully' && random() < 0.4) {
      return call('hit-and-roll', 'HIT & ROLL off your stone');
    }
    return call('take-out', 'TAKE-OUT on your shot stone');
  }
  if (shotStone && shotStone.team === 'gold' && !isLastAiStone
      && guards.length === 0 && random() < rival.guardAppetite) {
    return call('guard', 'GUARD in front of the house');
  }
  if (early && rival.style === 'guard-tactician' && guards.length < 2) {
    return call('guard', 'GUARD — building the wall');
  }
  if (redBest && rival.style === 'draw-artist' && random() < rival.freezeAppetite) {
    return call('freeze', 'FREEZE onto your counter');
  }
  if (redBest && isLastAiStone) {
    return rival.style === 'draw-artist'
      ? call('freeze', 'LAST STONE — freeze for the point')
      : call('take-out', 'LAST STONE — take-out attempt');
  }
  return call('draw', rival.style === 'draw-artist' ? 'DRAW to the lid' : 'DRAW to the house');
}

// Turn the call into aim + weight + curl via the shared planner, with
// human-sized execution error scaled by how good this rival is at that shot.
export function aimAiShotAtPlan(state, plan, random) {
  const rival = state.rival;
  state.curlDirection = random() < 0.5 ? -1 : 1;
  const planned = planShotCall(state, plan.kind, 'gold');
  const skill = plan.kind === 'take-out' || plan.kind === 'hit-and-roll'
    ? rival.hitError
    : plan.kind === 'guard' ? rival.guardError : rival.drawError;
  const errorAngle = (random() - 0.5) * 0.015 * skill;
  const errorSpeed = 1 + (random() - 0.5) * 0.05 * skill;
  return {
    aimAngle: planned.aimAngle + errorAngle,
    speed: clamp(planned.speed * errorSpeed, 250, 625),
    curlDirection: state.curlDirection,
    kind: plan.kind, label: plan.label,
  };
}

export function describeAiPlanForBanner(state, plan) {
  return `${state.rival.name} CALLS: ${plan.label}`;
}
