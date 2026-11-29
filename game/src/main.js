// Gravity Forge — the game loop, screens, toolbar clicks and challenge picks.
import { WORLD, CHALLENGES } from './config.js';
import { ForgeWorld } from './world.js';
import { ForgeInput } from './input.js';
import { ForgeAudio } from './audio.js';
import { ForgeRender } from './render.js';
import { setupShot } from './shots.js';

export class GravityForgeGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.world = new ForgeWorld();
    this.audio = new ForgeAudio();
    this.renderer = new ForgeRender(canvas);
    this.screen = 'title';
    this.lastTime = 0;
    this.accumulator = 0;
    this.shotMode = null;
    this.input = new ForgeInput(canvas, this.world, (sound, info) => {
      if (sound === 'boom' && info) this.renderer.addExplosion(info.x, info.y);
      this.audio.play(sound);
    });
    this.world.buildFreePlayScene(7);
    this.attachUi();
  }

  attachUi() {
    this.canvas.addEventListener('click', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * (this.canvas.width / rect.width);
      const y = (event.clientY - rect.top) * (this.canvas.height / rect.height);
      // Toolbar buttons first.
      for (const button of this.renderer.toolbarButtons) {
        if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) {
          this.input.selectTool(button.id);
          this.audio.play('click');
          return;
        }
      }
      if (this.screen === 'title') {
        this.screen = 'play';
        this.world.paused = false;
        this.audio.ensure();
        this.audio.play('click');
        return;
      }
      if (this.screen === 'win') {
        this.screen = 'play';
        this.world.challenge = null;
        this.world.buildFreePlayScene(11);
        return;
      }
    });
    window.addEventListener('keydown', (event) => {
      if (event.key === 'r' || event.key === 'R') {
        this.restart();
        return;
      }
      if (event.key === 'm' || event.key === 'M') {
        this.audio.toggleMute();
        return;
      }
      if (this.screen !== 'play') return;
      if (event.key === '1' && event.shiftKey) return;
      // Number keys 1-3 on the title screen pick a challenge; in play they are tools.
    });
    // Challenge shortcuts: press T, B or C anywhere to jump into a challenge.
    window.addEventListener('keydown', (event) => {
      const map = { t: 0, b: 1, c: 2 };
      const index = map[event.key.toLowerCase()];
      if (index === undefined) return;
      this.world.startChallenge(CHALLENGES[index]);
      this.screen = 'play';
      this.world.paused = false;
      this.audio.play('click');
    });
  }

  restart() {
    if (this.world.challenge) {
      this.world.startChallenge(this.world.challenge);
    } else {
      this.world.buildFreePlayScene(7);
    }
    this.screen = 'play';
    this.world.paused = false;
    this.world.challengeWon = false;
  }

  step(dt) {
    this.input.updateDrag(dt);
    const before = this.world.score;
    this.world.step(dt);
    if (this.world.challengeWon && this.screen === 'play') {
      this.screen = 'win';
      this.audio.play('win');
    }
    // Impact sounds, throttled to the loudest few per frame.
    const loud = this.world.impacts.filter((i) => i.speed > 240).sort((a, b) => b.speed - a.speed).slice(0, 3);
    for (const impact of loud) {
      this.audio.play('thud', Math.min(1, impact.speed / 700));
    }
    if (this.world.score !== before) {
      // Score changed from impacts; nothing else to do here.
    }
  }

  frame(timestamp) {
    const dt = Math.min(0.05, (timestamp - this.lastTime) / 1000 || 0.016);
    this.lastTime = timestamp;
    if (this.shotMode) {
      // Deterministic screenshot mode: fixed steps, one render, then signal ready.
      const steps = setupShot(this, this.shotMode.name, this.shotMode.seed);
      for (let i = 0; i < steps; i++) this.step(1 / 60);
      this.renderer.currentTool = 'ball';
      this.renderer.render(this.world, this.screen, 1 / 60);
      window.__shotReady = true;
      this.shotMode = null;
      return;
    }
    this.accumulator += dt;
    const fixed = 1 / 60;
    let guard = 0;
    while (this.accumulator >= fixed && guard < 4) {
      this.step(fixed);
      this.accumulator -= fixed;
      guard++;
    }
    this.renderer.currentTool = this.input.tool;
    this.renderer.render(this.world, this.screen, dt);
    requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    const seed = Number(params.get('seed') ?? 1) || 1;
    if (shot) {
      this.shotMode = { name: shot, seed };
      // Render one frame through the normal loop so fonts and layout settle.
      requestAnimationFrame((t) => this.frame(t));
      return;
    }
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }
}

const canvas = document.getElementById('game');
canvas.width = WORLD.width;
canvas.height = WORLD.height;
const game = new GravityForgeGame(canvas);
window.__forge = game;
game.start();
