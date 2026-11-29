// Gravity Forge — synthesised sound effects with plain WebAudio, no assets.
export class ForgeAudio {
  constructor() {
    this.context = null;
    this.muted = false;
    this.enabled = true;
  }

  ensure() {
    if (!this.context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.context = new AudioContext();
      } catch {
        this.context = null;
      }
    }
    if (this.context && this.context.state === 'suspended') {
      this.context.resume().catch(() => {});
    }
    return this.context;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(frequency, duration, type, gainValue, slideTo = null) {
    if (!this.enabled || this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo !== null) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  noise(duration, gainValue, lowpass = 1200) {
    if (!this.enabled || this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(now);
  }

  play(name, strength = 1) {
    switch (name) {
      case 'thud':
        this.blip(90 + strength * 40, 0.12, 'sine', 0.25 * strength, 45);
        break;
      case 'pop':
        this.blip(520, 0.09, 'triangle', 0.22, 900);
        break;
      case 'boom':
        this.noise(0.5, 0.5, 700);
        this.blip(70, 0.45, 'sine', 0.5, 30);
        break;
      case 'click':
        this.blip(700, 0.05, 'square', 0.08, 900);
        break;
      case 'pin':
        this.blip(300, 0.08, 'square', 0.15, 180);
        break;
      case 'win':
        [523, 659, 784, 1047].forEach((freq, i) => {
          setTimeout(() => this.blip(freq, 0.22, 'triangle', 0.25), i * 110);
        });
        break;
      default:
        break;
    }
  }
}
