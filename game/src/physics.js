// Stone physics: ice friction, late curl, equal-mass stone collisions, out-of-play rules.
import { BACK_LINE_X, HOG_LINE_X, HOUSE, ICE, ICE_FRICTION, STONE_RADIUS, clamp, distanceBetween } from './config.js';

let nextStoneId = 1;
export function createStone(team, x, y) {
  return { id: nextStoneId++, team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, moving: false, out: false, delivered: false };
}
export function placeRestingStone(state, team, x, y) {
  const stone = createStone(team, x, y);
  stone.delivered = true;
  state.stones.push(stone);
  return stone;
}
export function launchStone(stone, aimAngle, speed, curlDirection, shotCall = 'draw') {
  stone.shotCall = shotCall;
  stone.vx = Math.cos(aimAngle) * speed;
  stone.vy = Math.sin(aimAngle) * speed;
  stone.spin = curlDirection; // -1 curls up-screen, +1 curls down-screen
  stone.moving = true;
  stone.delivered = true;
  stone.touchedAnotherStone = false;
  return stone;
}
export const stoneSpeed = (stone) => Math.hypot(stone.vx, stone.vy);
export const anyStoneMoving = (state) => state.stones.some((s) => s.moving && !s.out);

// One fixed physics step. Curl is lateral acceleration that grows as the stone
// slows (the classic late break); active sweeping straightens that line.
export function stepStonePhysics(state, dt, onImpact) {
  for (const stone of state.stones) {
    if (!stone.moving || stone.out) continue;
    const speed = stoneSpeed(stone);
    if (speed <= 0) { stone.moving = false; continue; }
    const ux = stone.vx / speed, uy = stone.vy / speed;
    const swept = state.sweepingStoneId === stone.id ? state.sweepPower : 0;
    const ice = state.ice || { frictionMult: 1, curlMult: 1 };
    const friction = ICE_FRICTION * ice.frictionMult * (1 - 0.22 * swept);
    const curlStrength = 17 * ice.curlMult * stone.spin * (1 - clamp(speed / 680, 0, 1)) * (1 - 0.78 * swept);
    // Lateral axis is perpendicular to travel; spin sign picks the side.
    stone.vx += (-uy * curlStrength - ux * friction) * dt;
    stone.vy += (ux * curlStrength - uy * friction) * dt;
    const newSpeed = stoneSpeed(stone);
    if (newSpeed < 7 && speed < 26) { stone.vx = 0; stone.vy = 0; stone.moving = false; continue; }
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.angle += stone.spin * dt * 1.6;
    if (stone.y < ICE.top + STONE_RADIUS || stone.y > ICE.bottom - STONE_RADIUS) {
      stone.out = true; stone.moving = false; stone.vx = 0; stone.vy = 0;
    }
  }
  resolveStoneCollisions(state, onImpact);
  for (const stone of state.stones) {
    if (stone.moving && stoneSpeed(stone) < 6) { stone.vx = 0; stone.vy = 0; stone.moving = false; }
  }
}

// Equal-mass elastic collisions: a take-out transfers momentum along the line
// of centres, so hitting a stone thin leaves the shooter rolling out (or in).
export function resolveStoneCollisions(state, onImpact) {
  const live = state.stones.filter((s) => !s.out);
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = STONE_RADIUS * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const relativeAlongNormal = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (relativeAlongNormal <= 0) continue;
      // The faster stone is the shooter. A FREEZE shooter arriving at draw
      // weight dies against the target instead of moving it; a HIT-AND-ROLL
      // shooter keeps its sideways line and extra spin to roll to cover.
      const shooter = stoneSpeed(a) >= stoneSpeed(b) ? a : b;
      const isFreeze = shooter.shotCall === 'freeze' && relativeAlongNormal < 210;
      const restitution = isFreeze ? 0.05 : 0.93;
      let impulse = ((1 + restitution) / 2) * relativeAlongNormal;
      if (isFreeze) impulse *= 0.22;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      if (isFreeze) { shooter.vx *= 0.12; shooter.vy *= 0.12; shooter.frozeOnto = true; }
      if (shooter.shotCall === 'hit-and-roll') { shooter.spin *= 1.7; shooter.rolledAfterHit = true; }
      a.moving = stoneSpeed(a) > 6; b.moving = stoneSpeed(b) > 6;
      b.spin = a.spin * 0.35;
      a.touchedAnotherStone = true; b.touchedAnotherStone = true;
      if (onImpact) onImpact(a, b, relativeAlongNormal);
    }
  }
}

// After everything stops: past the back line, off the sides, or short of the
// hog line without touching anything = out of play and removed from the sheet.
export function removeOutOfPlayStones(state) {
  const removed = [];
  for (const stone of state.stones) {
    if (stone.out) { removed.push(stone); continue; }
    if (stone.x - STONE_RADIUS > BACK_LINE_X) { stone.out = true; removed.push(stone); }
    else if (stone.x < HOG_LINE_X && !stone.touchedAnotherStone && stone.delivered) { stone.out = true; removed.push(stone); }
  }
  state.stones = state.stones.filter((s) => !s.out);
  return removed;
}

export function stonesInHouse(state) {
  return state.stones
    .filter((s) => !s.out && distanceBetween(s, HOUSE) <= HOUSE.outer + STONE_RADIUS)
    .sort((a, b) => distanceBetween(a, HOUSE) - distanceBetween(b, HOUSE));
}

// Dotted preview path: the same integrator, run ahead on a ghost stone, so the
// weight and curl the player sets are exactly the shot that gets played.
export function predictShotPath(state, start, aimAngle, speed, curlDirection) {
  const ghostState = { stones: [], sweepingStoneId: -1, sweepPower: 0, ice: state.ice };
  const ghost = createStone('red', start.x, start.y);
  launchStone(ghost, aimAngle, speed, curlDirection);
  ghostState.stones.push(ghost);
  const points = [{ x: ghost.x, y: ghost.y }];
  let hitStone = null;
  for (let step = 0; step < 900 && ghost.moving; step++) {
    stepStonePhysics(ghostState, 1 / 60, null);
    if (step % 9 === 0) points.push({ x: ghost.x, y: ghost.y });
    for (const other of state.stones) {
      if (!other.out && distanceBetween(ghost, other) < STONE_RADIUS * 2 + 2) { hitStone = other; break; }
    }
    if (hitStone) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, restX: ghost.x, restY: ghost.y, hitStone };
}
