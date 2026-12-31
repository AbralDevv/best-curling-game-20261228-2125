// The three rival skips you can draw for a match, weakest to strongest.
// Each has a real playing style the AI follows, not just a name: Maren draws
// and freezes, Bruno hits everything, Ines guards first and asks later.
export const RIVALS = [
  {
    key: 'maren', name: 'MAREN VOSS', short: 'VOSS', tier: 'TIER I · CLUB',
    style: 'draw-artist', styleLabel: 'DRAW ARTIST',
    motto: '“I don’t hit stones. I out-draw them.”',
    drawError: 0.55, hitError: 1.5, guardError: 0.9,
    hitThreshold: 42, guardAppetite: 0.35, freezeAppetite: 0.8,
  },
  {
    key: 'ines', name: 'INES HALDEN', short: 'HALDEN', tier: 'TIER II · PROVINCIAL',
    style: 'guard-tactician', styleLabel: 'GUARD TACTICIAN',
    motto: '“First the wall. Then the point behind it.”',
    drawError: 0.85, hitError: 1.05, guardError: 0.55,
    hitThreshold: 70, guardAppetite: 0.9, freezeAppetite: 0.55,
  },
  {
    key: 'bruno', name: 'BRUNO KETT', short: 'KETT', tier: 'TIER III · NATIONAL',
    style: 'take-out-bully', styleLabel: 'TAKE-OUT BULLY',
    motto: '“Your stone is in my house. Was.”',
    drawError: 1.0, hitError: 0.5, guardError: 1.25,
    hitThreshold: 130, guardAppetite: 0.12, freezeAppetite: 0.15,
  },
];
export const rivalByKey = (key) => RIVALS.find((r) => r.key === key) || null;
export const rivalBannerName = (rival) => `${rival.name} · ${rival.styleLabel}`;
