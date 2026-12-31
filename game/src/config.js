// COLD LEDGER — shared rink geometry, teams and palette (bright pebbled sheet,
// big house, boards and crowd; eight ends, eight stones a team).
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 480;
export const ICE = { left: 28, right: 1252, top: 76, bottom: 404, centreY: 240 };
export const HOUSE = { x: 1002, y: 240, outer: 150, middle: 100, inner: 56, button: 18 };
export const HACK = { x: 150, y: 240 };
export const HOG_LINE_X = 345;
export const BACK_LINE_X = 1178;
export const STONE_RADIUS = 20;
export const STONES_PER_TEAM_PER_END = 8;
export const ENDS_IN_MATCH = 8;
export const ICE_FRICTION = 96; // px/s^2 — a draw to the button needs weight ≈ 405
export const WEIGHT_MIN_SPEED = 255;
export const WEIGHT_MAX_SPEED = 625;
export const DRAW_WEIGHT = 408;
export const GUARD_WEIGHT = 335;
export const TAKEOUT_WEIGHT = 545;

export const TEAMS = {
  red: { key: 'red', name: 'YOU · RED', short: 'RED', stone: '#d7263d', dark: '#8f1224', light: '#ff7a86', handle: '#f3d9a4' },
  gold: { key: 'gold', name: 'RIVAL · GOLD', short: 'GOLD', stone: '#f2b705', dark: '#9a7200', light: '#ffe27a', handle: '#5a3418' },
};
export const otherTeam = (team) => (team === 'red' ? 'gold' : 'red');

export const PALETTE = {
  woodDark: '#241407', wood: '#3a2110', woodLight: '#5a3418', brass: '#c9973f', brassBright: '#f3d9a4',
  iceDeep: '#a8d4ea', ice: '#d7eef8', iceLight: '#f4fbfe', frost: '#ffffff',
  ringTeal: '#0f7a72', ringCream: '#f6ead2', ringCrimson: '#c12745',
  ink: '#fff7e6', iceInk: '#173a4d', muted: '#d8c49a', panel: 'rgba(24,12,4,0.88)',
};

// Deterministic RNG so AI errors and shot staging are reproducible.
export function makeSeededRandom(seed) {
  let a = seed >>> 0 || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function weightToSpeed(weight01) {
  return WEIGHT_MIN_SPEED + clamp(weight01, 0, 1) * (WEIGHT_MAX_SPEED - WEIGHT_MIN_SPEED);
}
export function speedToWeight(speed) {
  return clamp((speed - WEIGHT_MIN_SPEED) / (WEIGHT_MAX_SPEED - WEIGHT_MIN_SPEED), 0, 1);
}
// Speed that friction alone brings to rest after travelling `distance` px.
export function speedToStopAfter(distance, friction = ICE_FRICTION) {
  return Math.sqrt(2 * friction * Math.max(0, distance));
}
