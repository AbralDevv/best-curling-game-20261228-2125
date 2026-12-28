// The opposing skip (GOLD): reads the house every shot and picks a plan —
// take out the shot stone, guard its own counter, or draw to the button.
import { HACK, HOUSE, STONE_RADIUS, clamp, distanceBetween, otherTeam, speedToStopAfter } from './config.js';
import { stonesInHouse } from './physics.js';

export function chooseAiShotPlan(state, random) {
  const inHouse = stonesInHouse(state);
  const shotStone = inHouse[0] || null;
  const aiStonesLeft = state.stonesLeft.gold;
  const isLastAiStone = aiStonesLeft === 1;
  const guards = state.stones.filter((s) => !s.out && s.x > 620 && s.x < HOUSE.x - HOUSE.outer - 10 && Math.abs(s.y - HOUSE.y) < 70);

  if (shotStone && shotStone.team === 'red' && distanceBetween(shotStone, HOUSE) < 95) {
    return { kind: 'take-out', target: shotStone, label: 'TAKE-OUT on your shot stone' };
  }
  if (shotStone && shotStone.team === 'gold' && !isLastAiStone && guards.length === 0 && random() < 0.75) {
    return { kind: 'guard', target: { x: HOUSE.x - HOUSE.outer - 62, y: shotStone.y }, label: 'GUARD in front of the house' };
  }
  if (shotStone && shotStone.team === 'red' && isLastAiStone) {
    return { kind: 'take-out', target: shotStone, label: 'LAST STONE — take-out attempt' };
  }
  const openSide = inHouse.length && inHouse[0].y < HOUSE.y ? 34 : -34;
  return { kind: 'draw', target: { x: HOUSE.x - 6, y: HOUSE.y + openSide * random() }, label: 'DRAW to the button' };
}

// Turn a plan into aim + weight + curl, with human-sized execution error.
// Curl is aimed off-line so the late break brings the stone back to target.
export function aimAiShotAtPlan(plan, random) {
  const errorAngle = (random() - 0.5) * 0.016;
  const errorSpeed = 1 + (random() - 0.5) * 0.055;
  const curlDirection = random() < 0.5 ? -1 : 1;
  let aimPoint = { x: plan.target.x, y: plan.target.y };
  let speed;
  if (plan.kind === 'take-out') {
    speed = clamp(speedToStopAfter(distanceBetween(HACK, aimPoint)) * 1.34, 470, 610);
    aimPoint = { x: aimPoint.x, y: aimPoint.y - curlDirection * 16 };
  } else if (plan.kind === 'guard') {
    speed = speedToStopAfter(distanceBetween(HACK, aimPoint));
    aimPoint = { x: aimPoint.x, y: aimPoint.y - curlDirection * 30 };
  } else {
    speed = speedToStopAfter(distanceBetween(HACK, aimPoint)) * 1.01;
    aimPoint = { x: aimPoint.x, y: aimPoint.y - curlDirection * 44 };
  }
  const aimAngle = Math.atan2(aimPoint.y - HACK.y, aimPoint.x - HACK.x) + errorAngle;
  return { aimAngle, speed: speed * errorSpeed, curlDirection, kind: plan.kind, label: plan.label };
}

export function describeAiPlanForBanner(plan) {
  return `GOLD SKIP CALLS: ${plan.label}`;
}
export { otherTeam, STONE_RADIUS };
