// Gravity Forge — everything drawn: the yard, the parts, the toolbar and HUD.
import { WORLD, TOOLS, PALETTE } from './config.js';

export class ForgeRender {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.toolbarButtons = [];
    this.explosions = [];
  }

  addExplosion(x, y) {
    this.explosions.push({ x, y, age: 0 });
  }

  drawSky() {
    const { ctx } = this;
    const gradient = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    // Distant hills and a moon, for depth.
    ctx.fillStyle = '#16233d';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(320, 430, 640, 540);
    ctx.quadraticCurveTo(980, 640, 1280, 500);
    ctx.lineTo(1280, 674);
    ctx.lineTo(0, 674);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5e9c8';
    ctx.beginPath();
    ctx.arc(1120, 90, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9c48f';
    ctx.beginPath();
    ctx.arc(1108, 82, 7, 0, Math.PI * 2);
    ctx.arc(1132, 100, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGround(world) {
    const { ctx } = this;
    const floorY = WORLD.height - WORLD.groundHeight;
    // The bridge challenge has a pit in the middle: leave the ground open
    // there so the gap reads as a gap.
    const segments = world.challenge && world.challenge.id === 'bridge'
      ? [[0, 560], [720, WORLD.width]]
      : [[0, WORLD.width]];
    for (const [x0, x1] of segments) {
      ctx.fillStyle = PALETTE.groundTop;
      ctx.fillRect(x0, floorY, x1 - x0, 8);
      ctx.fillStyle = PALETTE.ground;
      ctx.fillRect(x0, floorY + 8, x1 - x0, WORLD.groundHeight - 8);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let x = x0 + 20; x < x1 - 40; x += 90) {
        ctx.fillRect(x, floorY + 18, 46, 4);
      }
    }
    if (world.challenge && world.challenge.id === 'bridge') {
      // The pit's dark depths, below the banks.
      ctx.fillStyle = '#05080f';
      ctx.fillRect(560, floorY, 160, WORLD.groundHeight);
    }
  }

  drawStarShape(x, y, radius, rotation) {
    const { ctx } = this;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? radius : radius * 0.45;
      const angle = rotation + (i * Math.PI) / 5 - Math.PI / 2;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  drawBody(body) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(body.x, body.y);
    ctx.rotate(body.angle);
    if (body.kind === 'circle') {
      const gradient = ctx.createRadialGradient(-body.radius * 0.3, -body.radius * 0.3, body.radius * 0.1, 0, 0, body.radius);
      gradient.addColorStop(0, '#ffffff33');
      gradient.addColorStop(0.25, body.color);
      gradient.addColorStop(1, '#00000055');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, body.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // A highlight dot so spin is visible.
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(-body.radius * 0.35, -body.radius * 0.35, Math.max(3, body.radius * 0.14), 0, Math.PI * 2);
      ctx.fill();
      if (body.label === 'star') {
        ctx.fillStyle = '#fff7c0';
        this.drawStarShape(0, 0, body.radius * 0.8, 0);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = body.color;
      ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-body.w / 2, -body.h / 2, body.w, body.h);
      // Wood grain for planks and crates, rivets for steel.
      if (body.h <= 22) {
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.moveTo(-body.w / 2 + 8, 0);
        ctx.lineTo(body.w / 2 - 8, 0);
        ctx.stroke();
      } else if (body.w >= 40 && body.h >= 40) {
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.strokeRect(-body.w / 2 + 6, -body.h / 2 + 6, body.w - 12, body.h - 12);
        ctx.beginPath();
        ctx.moveTo(-body.w / 2, -body.h / 2);
        ctx.lineTo(body.w / 2, body.h / 2);
        ctx.moveTo(body.w / 2, -body.h / 2);
        ctx.lineTo(-body.w / 2, body.h / 2);
        ctx.stroke();
      }
      if (body.label === 'flag') {
        ctx.fillStyle = PALETTE.flag;
        ctx.beginPath();
        ctx.moveTo(7, -45);
        ctx.lineTo(52, -32);
        ctx.lineTo(7, -19);
        ctx.closePath();
        ctx.fill();
      }
      if (body.label === 'crown') {
        ctx.fillStyle = '#fff3a0';
        ctx.beginPath();
        ctx.moveTo(-18, 8);
        ctx.lineTo(-18, -10);
        ctx.lineTo(-9, -2);
        ctx.lineTo(0, -14);
        ctx.lineTo(9, -2);
        ctx.lineTo(18, -10);
        ctx.lineTo(18, 8);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (body.pinned) {
      ctx.fillStyle = '#ff4757';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawExplosions(dt) {
    const { ctx } = this;
    this.explosions = this.explosions.filter((e) => e.age < 0.45);
    for (const e of this.explosions) {
      e.age += dt;
      const t = e.age / 0.45;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 30 + t * 150, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffeaa7';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 16 + t * 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawToolbar(tool, screen) {
    const { ctx } = this;
    const barY = 12;
    const barH = 52;
    const buttonW = 86;
    const gap = 8;
    const totalW = TOOLS.length * buttonW + (TOOLS.length - 1) * gap;
    const startX = (WORLD.width - totalW) / 2;
    ctx.fillStyle = 'rgba(8, 14, 28, 0.82)';
    ctx.beginPath();
    ctx.roundRect(startX - 10, barY, totalW + 20, barH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
    this.toolbarButtons = [];
    TOOLS.forEach((t, i) => {
      const x = startX + i * (buttonW + gap);
      const active = tool === t.id;
      ctx.fillStyle = active ? '#ffb142' : 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.roundRect(x, barY + 6, buttonW, barH - 12, 7);
      ctx.fill();
      ctx.fillStyle = active ? '#1a1206' : '#f1f2f6';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.label, x + buttonW / 2, barY + 22);
      ctx.fillStyle = active ? '#1a1206' : '#a4b0be';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(`[${t.key}] ${t.hint.split(' ')[0]}`, x + buttonW / 2, barY + 40);
      this.toolbarButtons.push({ id: t.id, x, y: barY + 6, w: buttonW, h: barH - 12 });
    });
    ctx.fillStyle = '#f1f2f6';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(screen === 'title' ? 'GRAVITY FORGE' : 'GRAVITY FORGE', 16, 30);
    ctx.fillStyle = '#a4b0be';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Physics Sandbox', 16, 48);
  }

  drawHud(world, screen) {
    const { ctx } = this;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(8, 14, 28, 0.82)';
    ctx.beginPath();
    ctx.roundRect(12, 76, 250, 84, 10);
    ctx.fill();
    ctx.fillStyle = '#f1f2f6';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`Score  ${world.score}`, 26, 96);
    ctx.fillStyle = '#a4b0be';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`Parts  ${world.dynamicCount()} / ${WORLD.maxBodies}`, 26, 120);
    ctx.fillText(`Gravity  ${world.gravityFlipped ? 'UP' : 'DOWN'}  [G]`, 26, 142);
    if (world.challenge) {
      ctx.fillStyle = 'rgba(8, 14, 28, 0.82)';
      ctx.beginPath();
      ctx.roundRect(1018, 76, 250, 84, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(world.challenge.name, 1032, 96);
      ctx.fillStyle = '#f1f2f6';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(world.challengeWon ? '★ COMPLETE!' : world.challengeMessage, 1032, 120, 222);
      ctx.fillStyle = '#a4b0be';
      ctx.fillText('Press R to restart', 1032, 142);
    }
    if (world.paused && screen === 'play') {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, WORLD.width, WORLD.height);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', WORLD.width / 2, WORLD.height / 2 - 10);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText('Space to resume · R to restart', WORLD.width / 2, WORLD.height / 2 + 30);
    }
  }

  drawTitle(world) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(5, 8, 18, 0.72)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb142';
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText('GRAVITY FORGE', WORLD.width / 2, 210);
    ctx.fillStyle = '#f1f2f6';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('A physics sandbox — build it, break it, fling it.', WORLD.width / 2, 262);
    ctx.fillStyle = '#a4b0be';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Drop balls, crates and planks. Grab anything and throw it.', WORLD.width / 2, 300);
    ctx.fillText('Blast it with bombs, pin it, flip gravity, topple towers.', WORLD.width / 2, 328);
    ctx.fillStyle = '#ffb142';
    ctx.beginPath();
    ctx.roundRect(WORLD.width / 2 - 190, 380, 380, 58, 12);
    ctx.fill();
    ctx.fillStyle = '#1a1206';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('▶  CLICK TO PLAY — FREE PLAY', WORLD.width / 2, 410);
    ctx.fillStyle = '#f1f2f6';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Challenges:  1 Tower   2 Bridge   3 Castle', WORLD.width / 2, 480);
    ctx.fillStyle = '#a4b0be';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Keys 1–8 pick a tool · G flips gravity · Space pauses · M mutes · R restarts', WORLD.width / 2, 516);
    ctx.fillText('Mouse: grab, drag and throw any part', WORLD.width / 2, 542);
  }

  drawWin(world) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(5, 8, 18, 0.55)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('★ CHALLENGE COMPLETE ★', WORLD.width / 2, 300);
    ctx.fillStyle = '#f1f2f6';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(world.challengeMessage, WORLD.width / 2, 350);
    ctx.fillText(`Score: ${world.score}   ·   Parts placed: ${world.partsPlaced}`, WORLD.width / 2, 388);
    ctx.fillStyle = '#ffb142';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Click for free play · Press 1–3 for another challenge · R to retry', WORLD.width / 2, 440);
  }

  render(world, screen, dt) {
    const { ctx } = this;
    ctx.clearRect(0, 0, WORLD.width, WORLD.height);
    this.drawSky();
    this.drawGround(world);
    for (const body of world.bodies) {
      if (body.static && body.color === PALETTE.ground) continue;
      this.drawBody(body);
    }
    this.drawExplosions(dt);
    this.drawToolbar(this.currentTool ?? 'grab', screen);
    this.drawHud(world, screen);
    if (screen === 'title') this.drawTitle(world);
    if (screen === 'win') this.drawWin(world);
  }
}
