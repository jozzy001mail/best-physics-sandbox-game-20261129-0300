// Gravity Forge — the world: bodies, spawns, challenge scenes and scoring.
import { WORLD, PALETTE } from './config.js';
import { explode, makeBox, makeCircle, stepPhysics } from './physics.js';
import { mulberry32, range } from './random.js';

export class ForgeWorld {
  constructor() {
    this.bodies = [];
    this.gravity = WORLD.gravity;
    this.gravityFlipped = false;
    this.paused = false;
    this.score = 0;
    this.partsPlaced = 0;
    this.shotsFired = 0;
    this.challenge = null;
    this.challengeWon = false;
    this.challengeMessage = '';
    this.star = null;
    this.flag = null;
    this.crown = null;
    this.impacts = [];
    this.rand = mulberry32(20261129);
    this.buildGround();
  }

  buildGround() {
    const floorY = WORLD.height - WORLD.groundHeight;
    this.bodies.push(makeBox(WORLD.width / 2, floorY + WORLD.groundHeight / 2, WORLD.width, WORLD.groundHeight, { static: true, color: PALETTE.ground }));
    this.bodies.push(makeBox(-30, WORLD.height / 2, 60, WORLD.height, { static: true, color: PALETTE.ground }));
    this.bodies.push(makeBox(WORLD.width + 30, WORLD.height / 2, 60, WORLD.height, { static: true, color: PALETTE.ground }));
  }

  clearDynamic() {
    this.bodies = this.bodies.filter((b) => b.static);
    this.star = null;
    this.flag = null;
    this.crown = null;
    this.challengeWon = false;
    this.challengeMessage = '';
    this.partsPlaced = 0;
    this.shotsFired = 0;
  }

  addBody(body) {
    if (this.bodies.length >= WORLD.maxBodies) return null;
    this.bodies.push(body);
    return body;
  }

  spawnBall(x, y, radius = 26) {
    const ball = makeCircle(x, y, radius, { color: PALETTE.ball, restitution: 0.6 });
    this.addBody(ball);
    this.partsPlaced++;
    return ball;
  }

  spawnBox(x, y, size = 52) {
    const box = makeBox(x, y, size, size, { color: PALETTE.box, angle: (this.rand() - 0.5) * 0.2 });
    this.addBody(box);
    this.partsPlaced++;
    return box;
  }

  spawnPlank(x, y, angle = 0) {
    const plank = makeBox(x, y, 170, 20, { color: PALETTE.plank, angle, friction: 0.7 });
    this.addBody(plank);
    this.partsPlaced++;
    return plank;
  }

  spawnWheel(x, y, radius = 34) {
    const wheel = makeCircle(x, y, radius, { color: PALETTE.wheel, restitution: 0.35, friction: 0.15 });
    this.addBody(wheel);
    this.partsPlaced++;
    return wheel;
  }

  spawnStar(x, y) {
    const star = makeCircle(x, y, 20, { color: PALETTE.star, restitution: 0.3, label: 'star' });
    this.addBody(star);
    this.star = star;
    return star;
  }

  spawnFlag(x, y) {
    const flag = makeBox(x, y, 14, 90, { static: true, color: PALETTE.flag, label: 'flag' });
    this.addBody(flag);
    this.flag = flag;
    return flag;
  }

  spawnCrown(x, y) {
    const crown = makeBox(x, y, 44, 30, { color: PALETTE.star, restitution: 0.2, label: 'crown' });
    this.addBody(crown);
    this.crown = crown;
    return crown;
  }

  blast(x, y) {
    this.shotsFired++;
    return explode(this.bodies, x, y, 240, 620);
  }

  removeBody(body) {
    const index = this.bodies.indexOf(body);
    if (index >= 0) this.bodies.splice(index, 1);
    if (this.star === body) this.star = null;
    if (this.crown === body) this.crown = null;
  }

  pinBody(body) {
    body.pinned = !body.pinned;
    body.vx = 0;
    body.vy = 0;
    body.angVel = 0;
    return body.pinned;
  }

  flipGravity() {
    this.gravityFlipped = !this.gravityFlipped;
    this.gravity = this.gravityFlipped ? -WORLD.gravity : WORLD.gravity;
  }

  // --- Challenge scenes -------------------------------------------------
  buildTowerChallenge() {
    this.clearDynamic();
    const floorY = WORLD.height - WORLD.groundHeight;
    const cx = 640;
    for (let row = 0; row < 6; row++) {
      const y = floorY - 26 - row * 52;
      const count = row < 2 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const x = cx + (i - (count - 1) / 2) * 56;
        this.addBody(makeBox(x, y, 52, 52, { color: row % 2 ? '#d98a4a' : '#e0a458' }));
      }
    }
    this.addBody(makeBox(cx, floorY - 26 - 6 * 52, 170, 20, { color: PALETTE.plank }));
    this.spawnStar(cx, floorY - 26 - 6 * 52 - 34);
    this.challengeMessage = 'Knock the star off the tower!';
  }

  buildBridgeChallenge() {
    this.clearDynamic();
    const floorY = WORLD.height - WORLD.groundHeight;
    // A pit in the middle: two ground blocks with a gap between them.
    this.bodies = this.bodies.filter((b) => !(b.static && b.y > floorY));
    this.addBody(makeBox(280, floorY + 23, 560, 46, { static: true, color: PALETTE.ground }));
    this.addBody(makeBox(1000, floorY + 23, 560, 46, { static: true, color: PALETTE.ground }));
    // Side walls stay from buildGround (left/right) — keep them.
    // A stone pier rises from the pit so planks can rest on it mid-span.
    this.addBody(makeBox(640, 674 + 45, 44, 90, { static: true, color: '#6c7a89', label: 'pier' }));
    this.spawnBall(140, floorY - 60, 28);
    this.spawnFlag(1120, floorY - 45);
    // A few starter planks on the left bank, side by side.
    this.spawnPlank(240, floorY - 12, 0);
    this.spawnPlank(420, floorY - 12, 0);
    this.challengeMessage = 'Span the pit, then roll the ball to the flag!';
  }

  buildCastleChallenge() {
    this.clearDynamic();
    const floorY = WORLD.height - WORLD.groundHeight;
    const cx = 880;
    for (let row = 0; row < 5; row++) {
      const y = floorY - 26 - row * 52;
      for (let i = 0; i < 4; i++) {
        const x = cx + (i - 1.5) * 56;
        this.addBody(makeBox(x, y, 52, 52, { color: row % 2 ? '#8d99ae' : '#9aa7b8' }));
      }
    }
    this.spawnCrown(cx, floorY - 26 - 5 * 52 - 20);
    // A wrecking ball on a chain, pinned at the top, swinging from the left.
    const ball = makeCircle(300, 220, 44, { color: '#5b6b7f', restitution: 0.4, density: 3 });
    this.addBody(ball);
    this.wreckingBall = ball;
    this.challengeMessage = 'Swing the wrecking ball — drop the crown!';
  }

  buildFreePlayScene(seed = 7) {
    this.clearDynamic();
    const rand = mulberry32(seed);
    const floorY = WORLD.height - WORLD.groundHeight;
    // A starter tower to play with.
    for (let row = 0; row < 4; row++) {
      const y = floorY - 26 - row * 52;
      for (let i = 0; i < 3; i++) {
        this.addBody(makeBox(820 + (i - 1) * 56, y, 52, 52, { color: '#e0a458' }));
      }
    }
    this.spawnStar(820, floorY - 26 - 4 * 52 - 30);
    for (let i = 0; i < 5; i++) {
      this.spawnBall(range(rand, 120, 420), range(rand, 120, 300), range(rand, 18, 30));
    }
    this.spawnWheel(520, 200, 34);
    this.spawnPlank(520, 420, 0.4);
    this.spawnPlank(600, 500, -0.3);
  }

  // --- Simulation -------------------------------------------------------
  step(dt) {
    if (this.paused) return;
    this.impacts = [];
    const onImpact = (a, b, speed, point) => {
      this.impacts.push({ speed, point, body: b ?? a });
    };
    stepPhysics(this.bodies, dt, this.gravity, onImpact);
    // Parts that fall out of the world (down the bridge pit) are gone.
    this.bodies = this.bodies.filter((b) => b.static || b.y < WORLD.height + 120);
    if (this.star && this.star.y > WORLD.height + 120) this.star = null;
    if (this.crown && this.crown.y > WORLD.height + 120) this.crown = null;
    // Score loud impacts.
    for (const impact of this.impacts) {
      if (impact.speed > 260) this.score += Math.min(25, Math.round(impact.speed / 40));
    }
    this.checkChallengeWin();
  }

  checkChallengeWin() {
    if (!this.challenge || this.challengeWon) return;
    const floorY = WORLD.height - WORLD.groundHeight;
    if (this.challenge.id === 'tower' && this.star) {
      if (this.star.y > floorY - 60 || Math.abs(this.star.x - 640) > 160) {
        this.winChallenge('Star down! The tower falls to you.');
      }
    }
    if (this.challenge.id === 'bridge' && this.flag) {
      const ball = this.bodies.find((b) => b.kind === 'circle' && !b.static && b.label !== 'star');
      if (ball && Math.abs(ball.x - this.flag.x) < 60 && ball.y > floorY - 120) {
        this.winChallenge('The ball reached the flag — bridge built!');
      }
    }
    if (this.challenge.id === 'castle' && this.crown) {
      if (this.crown.y > floorY - 40) {
        this.winChallenge('The crown hit the ground — castle wrecked!');
      }
    }
  }

  winChallenge(message) {
    this.challengeWon = true;
    this.challengeMessage = message;
    this.score += 500;
  }

  startChallenge(challenge) {
    this.challenge = challenge;
    challenge.build(this);
    this.score = 0;
  }

  dynamicCount() {
    return this.bodies.filter((b) => !b.static).length;
  }
}
