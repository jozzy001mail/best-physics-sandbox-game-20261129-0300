// Gravity Forge — keyboard and mouse: tool selection, dragging and throwing.
import { topBodyAt } from './physics.js';
import { TOOLS } from './config.js';

export class ForgeInput {
  constructor(canvas, world, onToolUse) {
    this.canvas = canvas;
    this.world = world;
    this.onToolUse = onToolUse;
    this.tool = 'grab';
    this.mouse = { x: 0, y: 0, down: false };
    this.dragged = null;
    this.dragPoint = { x: 0, y: 0 };
    this.dragHistory = [];
    this.lastClick = null;
    this.attach();
  }

  attach() {
    this.canvas.addEventListener('mousedown', (e) => this.press(e));
    this.canvas.addEventListener('mousemove', (e) => this.move(e));
    window.addEventListener('mouseup', () => this.release());
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.key(e));
  }

  canvasPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (event.clientY - rect.top) * (this.canvas.height / rect.height),
    };
  }

  press(event) {
    const point = this.canvasPoint(event);
    this.mouse = { ...point, down: true };
    this.lastClick = point;
    if (this.tool === 'grab') {
      const body = topBodyAt(this.world.bodies, point.x, point.y);
      if (body) {
        this.dragged = body;
        this.dragPoint = { x: point.x - body.x, y: point.y - body.y };
        this.dragHistory = [{ x: point.x, y: point.y, t: performance.now() }];
      }
      return;
    }
    this.useTool(point);
  }

  move(event) {
    const point = this.canvasPoint(event);
    this.mouse = { ...point, down: this.mouse.down };
    if (this.dragged) {
      this.dragHistory.push({ x: point.x, y: point.y, t: performance.now() });
      if (this.dragHistory.length > 8) this.dragHistory.shift();
    }
  }

  release() {
    if (this.dragged) {
      // Throw: fling the body along the recent mouse motion.
      const history = this.dragHistory;
      if (history.length >= 2) {
        const first = history[0];
        const last = history[history.length - 1];
        const dt = Math.max(16, last.t - first.t) / 1000;
        const body = this.dragged;
        body.vx = ((last.x - first.x) / dt) * 0.55;
        body.vy = ((last.y - first.y) / dt) * 0.55;
        const speed = Math.hypot(body.vx, body.vy);
        if (speed > 1400) {
          body.vx *= 1400 / speed;
          body.vy *= 1400 / speed;
        }
      }
      this.dragged = null;
      this.dragHistory = [];
    }
    this.mouse.down = false;
  }

  useTool(point) {
    const world = this.world;
    switch (this.tool) {
      case 'ball': world.spawnBall(point.x, point.y); break;
      case 'box': world.spawnBox(point.x, point.y); break;
      case 'plank': world.spawnPlank(point.x, point.y); break;
      case 'wheel': world.spawnWheel(point.x, point.y); break;
      case 'bomb': {
        const hits = world.blast(point.x, point.y);
        this.onToolUse?.('boom', { x: point.x, y: point.y, hits });
        return;
      }
      case 'pin': {
        const body = topBodyAt(world.bodies, point.x, point.y);
        if (body) {
          const pinned = world.pinBody(body);
          this.onToolUse?.(pinned ? 'pin' : 'click', { x: point.x, y: point.y });
        }
        return;
      }
      case 'erase': {
        const body = topBodyAt(world.bodies, point.x, point.y);
        if (body) {
          world.removeBody(body);
          this.onToolUse?.('pop', { x: point.x, y: point.y });
        }
        return;
      }
      default: break;
    }
    this.onToolUse?.('click', { x: point.x, y: point.y });
  }

  updateDrag(dt) {
    if (!this.dragged) return;
    const body = this.dragged;
    const targetX = this.mouse.x - this.dragPoint.x;
    const targetY = this.mouse.y - this.dragPoint.y;
    // A stiff spring pulls the grabbed body toward the cursor.
    const stiffness = 42;
    const damping = 10;
    const ax = (targetX - body.x) * stiffness - body.vx * damping;
    const ay = (targetY - body.y) * stiffness - body.vy * damping;
    body.vx += ax * dt;
    body.vy += ay * dt;
    body.angVel *= 0.9;
  }

  selectTool(id) {
    if (TOOLS.some((t) => t.id === id)) {
      this.tool = id;
      if (this.dragged) this.dragged = null;
      return true;
    }
    return false;
  }

  key(event) {
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) {
      this.selectTool(tool.id);
      this.onToolUse?.('click', null);
      return;
    }
    if (event.key === 'g' || event.key === 'G') {
      this.world.flipGravity();
      this.onToolUse?.('click', null);
    }
    if (event.key === ' ') {
      this.world.paused = !this.world.paused;
      event.preventDefault();
    }
  }
}
