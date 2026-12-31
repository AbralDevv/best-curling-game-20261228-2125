// Ice conditions change every end and change the physics, not just the label:
// keen ice runs long and straight, heavy ice kills weight early, swingy ice
// curls hard late. The end banner announces it; the HUD keeps it on screen.
export const ICE_CONDITIONS = {
  keen: {
    key: 'keen', label: 'KEEN ICE', frictionMult: 0.8, curlMult: 0.72,
    note: 'stones run long, curl stays late and small — ease off the weight',
  },
  heavy: {
    key: 'heavy', label: 'HEAVY ICE', frictionMult: 1.24, curlMult: 0.9,
    note: 'weight dies early — hit it harder or sweep it home',
  },
  swingy: {
    key: 'swingy', label: 'SWINGY ICE', frictionMult: 0.97, curlMult: 1.65,
    note: 'the late break is big — aim wide and let it bend in',
  },
};
const ROTATION = ['keen', 'swingy', 'heavy', 'keen', 'heavy', 'swingy', 'keen', 'swingy', 'heavy'];
export function iceForEnd(end, seed = 0) {
  const offset = Math.abs(seed) % 3;
  return ICE_CONDITIONS[ROTATION[(end - 1 + offset) % ROTATION.length]];
}
export const effectiveFriction = (state) => 96 * (state.ice ? state.ice.frictionMult : 1);
