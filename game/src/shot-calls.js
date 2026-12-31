// Shot calls: the skip's vocabulary, picked before release (keys 1–5 or click
// the chip). A call is a real plan — it sets the suggested aim line and weight
// for the current ice, and FREEZE / HIT-AND-ROLL change how the stone behaves
// on contact in physics.js. You can still nudge aim and weight after calling.
import { HACK, HOUSE, STONE_RADIUS, clamp, distanceBetween, speedToStopAfter } from './config.js';
import { effectiveFriction } from './ice-conditions.js';
import { stonesInHouse } from './physics.js';

export const SHOT_CALLS = [
  { key: 'draw', label: 'DRAW', hint: 'slide it onto the lid' },
  { key: 'guard', label: 'GUARD', hint: 'park a wall out front' },
  { key: 'freeze', label: 'FREEZE', hint: 'die touching their stone' },
  { key: 'take-out', label: 'TAKE-OUT', hint: 'remove their stone, full hit' },
  { key: 'hit-and-roll', label: 'HIT & ROLL', hint: 'thin hit, roll to cover' },
];
export const shotCallByKey = (key) => SHOT_CALLS.find((c) => c.key === key) || SHOT_CALLS[0];

// Where a call wants the stone to arrive, and how fast, on this end's ice.
export function planShotCall(state, callKey, team = 'red') {
  const friction = effectiveFriction(state);
  const opponent = team === 'red' ? 'gold' : 'red';
  const inHouse = stonesInHouse(state);
  const theirBest = inHouse.find((s) => s.team === opponent) || null;
  const anyTarget = theirBest || inHouse[0] || null;
  let aimPoint = { x: HOUSE.x, y: HOUSE.y };
  let speed;
  if (callKey === 'guard') {
    aimPoint = { x: HOUSE.x - HOUSE.outer - 58, y: HOUSE.y + (state.curlDirection < 0 ? 26 : -26) };
    speed = speedToStopAfter(distanceBetween(HACK, aimPoint), friction);
  } else if (callKey === 'freeze' && anyTarget) {
    // Arrive with almost nothing left, stopping dead against the target stone:
    // aim at its front face and give the stone exactly the weight to get there.
    aimPoint = { x: anyTarget.x - STONE_RADIUS * 2, y: anyTarget.y };
    speed = speedToStopAfter(distanceBetween(HACK, aimPoint), friction) * 1.045;
  } else if (callKey === 'take-out' && anyTarget) {
    aimPoint = { x: anyTarget.x, y: anyTarget.y };
    speed = clamp(speedToStopAfter(distanceBetween(HACK, aimPoint), friction) * 1.38, 480, 625);
  } else if (callKey === 'hit-and-roll' && anyTarget) {
    // Thin contact: aim a stone-width off centre so the shooter keeps its
    // sideways momentum and rolls behind cover after the hit.
    const rollSide = anyTarget.y <= HOUSE.y ? 1 : -1;
    aimPoint = { x: anyTarget.x, y: anyTarget.y + rollSide * STONE_RADIUS * 1.25 };
    speed = clamp(speedToStopAfter(distanceBetween(HACK, aimPoint), friction) * 1.24, 455, 600);
  } else {
    // DRAW (also the fallback when a hit/freeze has nothing to hit yet).
    aimPoint = { x: HOUSE.x - 4, y: HOUSE.y + (state.curlDirection < 0 ? 18 : -18) };
    speed = speedToStopAfter(distanceBetween(HACK, aimPoint), friction) * 1.005;
  }
  // Aim off-line against the curl so the late break brings it back.
  const curlAllowance = (callKey === 'take-out' || callKey === 'hit-and-roll' ? 14 : 42)
    * (state.ice ? state.ice.curlMult : 1);
  aimPoint = { x: aimPoint.x, y: aimPoint.y - state.curlDirection * curlAllowance };
  return {
    callKey,
    aimAngle: Math.atan2(aimPoint.y - HACK.y, aimPoint.x - HACK.x),
    speed: clamp(speed, 250, 625),
    target: anyTarget,
  };
}
