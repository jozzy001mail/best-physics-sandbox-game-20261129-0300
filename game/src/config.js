// Gravity Forge — shared constants, tool definitions and challenge scenes.
// Every number here is a design choice for this game alone.
export const WORLD = {
  width: 1280,
  height: 720,
  gravity: 980,
  airDrag: 0.999,
  maxBodies: 220,
  solverIterations: 8,
  groundHeight: 46,
};

export const TOOLS = [
  { id: 'grab', key: '1', label: 'Grab', hint: 'Drag & throw parts' },
  { id: 'ball', key: '2', label: 'Ball', hint: 'Click to drop a bouncy ball' },
  { id: 'box', key: '3', label: 'Box', hint: 'Click to drop a wooden crate' },
  { id: 'plank', key: '4', label: 'Plank', hint: 'Click to drop a long beam' },
  { id: 'wheel', key: '5', label: 'Wheel', hint: 'Click to drop a rolling wheel' },
  { id: 'bomb', key: '6', label: 'Bomb', hint: 'Click to blast everything nearby' },
  { id: 'pin', key: '7', label: 'Pin', hint: 'Click a part to pin it in place' },
  { id: 'erase', key: '8', label: 'Erase', hint: 'Click a part to remove it' },
];

export const PALETTE = {
  skyTop: '#1b2a4a',
  skyBottom: '#0d1526',
  ground: '#3a2c1e',
  groundTop: '#6b4f2e',
  ball: '#ff5d5d',
  box: '#e0a458',
  plank: '#c98a4b',
  wheel: '#7dd3fc',
  bomb: '#2b2b33',
  star: '#ffd94a',
  flag: '#4ade80',
  steel: '#9aa7b8',
};

export const CHALLENGES = [
  {
    id: 'tower',
    name: 'Topple the Tower',
    goal: 'Knock the gold star off the top of the tower.',
    par: 3,
    build(world) { world.buildTowerChallenge(); },
  },
  {
    id: 'bridge',
    name: 'Bridge the Gap',
    goal: 'Span the pit with planks, then roll the ball to the flag.',
    par: 6,
    build(world) { world.buildBridgeChallenge(); },
  },
  {
    id: 'castle',
    name: 'Wreck the Castle',
    goal: 'Smash the castle wall and drop the crown to the ground.',
    par: 4,
    build(world) { world.buildCastleChallenge(); },
  },
];

export const SOUND_NAMES = ['thud', 'pop', 'boom', 'click', 'win', 'pin'];
