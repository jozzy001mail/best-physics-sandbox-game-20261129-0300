// Gravity Forge — deterministic screenshot scenes: same seed, same frame, every run.
import { CHALLENGES } from './config.js';
import { mulberry32, range } from './random.js';

export const SHOT_STEPS = {
  title: 40,
  play: 80,
  tower: 95,
  bridge: 130,
};

export function setupShot(game, name, seed = 1) {
  const { world } = game;
  if (name === 'title') {
    game.screen = 'title';
    world.buildFreePlayScene(seed);
    world.paused = true;
    return SHOT_STEPS.title;
  }
  if (name === 'play') {
    game.screen = 'play';
    world.challenge = null;
    world.buildFreePlayScene(seed);
    // A lively mid-air moment: balls raining, planks tumbling, one bomb going off.
    const rand = mulberry32(seed * 31 + 5);
    for (let i = 0; i < 6; i++) {
      const ball = world.spawnBall(range(rand, 150, 1100), range(rand, 60, 220), range(rand, 18, 30));
      ball.vx = range(rand, -120, 120);
      ball.vy = range(rand, 0, 160);
    }
    world.spawnPlank(420, 180, 0.6);
    world.spawnPlank(700, 140, -0.5);
    world.spawnWheel(980, 120, 36);
    world.blast(640, 300);
    game.renderer.addExplosion(640, 300);
    world.paused = false;
    return SHOT_STEPS.play;
  }
  if (name === 'tower') {
    game.screen = 'play';
    world.startChallenge(CHALLENGES[0]);
    // Three balls already in flight toward the tower.
    const ball1 = world.spawnBall(300, 480, 30);
    ball1.vx = 520; ball1.vy = -260;
    const ball2 = world.spawnBall(340, 380, 26);
    ball2.vx = 560; ball2.vy = -180;
    const ball3 = world.spawnBall(280, 300, 24);
    ball3.vx = 480; ball3.vy = -320;
    world.paused = false;
    return SHOT_STEPS.tower;
  }
  if (name === 'bridge') {
    game.screen = 'play';
    world.startChallenge(CHALLENGES[1]);
    // A near-finished bridge: planks resting flat on the banks and the pier,
    // with the ball rolling across it toward the flag.
    world.spawnPlank(560, 664, 0);
    world.spawnPlank(720, 664, 0);
    const ball = world.bodies.find((b) => b.kind === 'circle' && !b.static && b.label !== 'star');
    if (ball) {
      ball.x = 620;
      ball.y = 620;
      ball.vx = 130;
    }
    world.paused = false;
    return SHOT_STEPS.bridge;
  }
  return 0;
}
