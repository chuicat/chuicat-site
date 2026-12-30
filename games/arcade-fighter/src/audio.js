/* ==========================================================================
   復古街機 Web Audio API 音效引擎 + 預留 MP3 替換路徑
   - 將下方 SFX_MP3_PATHS 任意欄位填上 MP3/WAV 網址即自動載入替換合成音效
   - 無背景合成音樂，保留最爽快清脆嘅 90s 街機打擊／氣功／K.O. 音效
   ========================================================================== */

export const SFX_MP3_PATHS = {
  cursor: null,       // e.g. 'assets/sfx/cursor.mp3'
  confirm: null,      // e.g. 'assets/sfx/confirm.mp3'
  vsFlash: null,      // e.g. 'assets/sfx/vs_flash.mp3'
  round: null,        // e.g. 'assets/sfx/round.mp3'
  fight: null,        // e.g. 'assets/sfx/fight.mp3'
  whooshLight: null,  // e.g. 'assets/sfx/whoosh_light.mp3'
  whooshHeavy: null,  // e.g. 'assets/sfx/whoosh_heavy.mp3'
  hitLight: null,     // e.g. 'assets/sfx/hit_light.mp3'
  hitHeavy: null,     // e.g. 'assets/sfx/hit_heavy.mp3'
  block: null,        // e.g. 'assets/sfx/block.mp3'
  projectile: null,   // e.g. 'assets/sfx/hadouken.mp3'
  rush: null,         // e.g. 'assets/sfx/rush.mp3'
  jump: null,         // e.g. 'assets/sfx/jump.mp3'
  land: null,         // e.g. 'assets/sfx/land.mp3'
  ko: null,           // e.g. 'assets/sfx/ko_boom.mp3'
  victory: null,      // e.g. 'assets/sfx/victory.mp3'
};

export class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.buffers = new Map();
    this.noiseBuffer = null;
  }

  unlock() {
    if (!this.enabled) return null;
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          this.ctx = new AC();
          this.buildNoiseBuffer();
          this.preloadConfiguredMp3s();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch (_) {
      return null;
    }
    return this.ctx;
  }

  buildNoiseBuffer() {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 0.6);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  async preloadConfiguredMp3s() {
    if (!this.ctx || typeof fetch !== 'function') return;
    for (const [key, url] of Object.entries(SFX_MP3_PATHS)) {
      if (!url || this.buffers.has(key)) continue;
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const arr = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(arr);
        this.buffers.set(key, decoded);
      } catch (_) {
        // Fallback smoothly to synthesized SFX
      }
    }
  }

  setEnabled(flag) {
    this.enabled = !!flag;
  }

  play(name) {
    if (!this.enabled) return;
    const ac = this.unlock();
    if (!ac) return;

    // 1. Use loaded MP3/WAV buffer if configured!
    const customBuf = this.buffers.get(name);
    if (customBuf) {
      try {
        const src = ac.createBufferSource();
        src.buffer = customBuf;
        const g = ac.createGain();
        g.gain.value = 0.72;
        src.connect(g);
        g.connect(ac.destination);
        src.start(ac.currentTime);
        return;
      } catch (_) {}
    }

    // 2. Otherwise synthesize crisp 90s arcade SFX!
    try {
      const t = ac.currentTime;
      switch (name) {
        case 'cursor':
          this.tone(ac, 780, 960, 0.045, 'square', 0.08, t);
          break;
        case 'confirm':
          this.tone(ac, 520, 780, 0.07, 'square', 0.1, t);
          this.tone(ac, 780, 1180, 0.11, 'triangle', 0.11, t + 0.055);
          break;
        case 'vsFlash':
          this.noise(ac, 0.22, 1600, 0.14, t);
          this.tone(ac, 260, 90, 0.28, 'sawtooth', 0.14, t);
          break;
        case 'round':
          this.tone(ac, 330, 330, 0.16, 'sawtooth', 0.09, t);
          this.tone(ac, 440, 440, 0.22, 'triangle', 0.11, t + 0.12);
          break;
        case 'fight':
          this.noise(ac, 0.14, 2400, 0.13, t);
          this.tone(ac, 523, 880, 0.16, 'square', 0.12, t);
          this.tone(ac, 659, 1046, 0.22, 'sawtooth', 0.1, t + 0.05);
          break;
        case 'whooshLight':
          this.noise(ac, 0.07, 1900, 0.06, t);
          break;
        case 'whooshHeavy':
          this.noise(ac, 0.12, 1100, 0.1, t);
          this.tone(ac, 260, 110, 0.1, 'triangle', 0.07, t);
          break;
        case 'hitLight':
          this.noise(ac, 0.09, 2600, 0.16, t);
          this.tone(ac, 240, 75, 0.09, 'square', 0.15, t);
          break;
        case 'hitHeavy':
          this.noise(ac, 0.16, 1400, 0.24, t);
          this.tone(ac, 180, 42, 0.18, 'sawtooth', 0.22, t);
          this.tone(ac, 520, 160, 0.10, 'square', 0.12, t);
          break;
        case 'block':
          this.tone(ac, 1280, 820, 0.07, 'square', 0.12, t);
          this.tone(ac, 1760, 1320, 0.06, 'triangle', 0.10, t + 0.015);
          break;
        case 'projectile':
          // Iconic rising + sweeping energy wave sound!
          this.tone(ac, 240, 880, 0.18, 'sawtooth', 0.12, t);
          this.tone(ac, 420, 1240, 0.22, 'triangle', 0.10, t + 0.04);
          this.noise(ac, 0.22, 1800, 0.11, t + 0.04);
          break;
        case 'rush':
          this.noise(ac, 0.18, 1500, 0.15, t);
          this.tone(ac, 190, 620, 0.16, 'sawtooth', 0.14, t);
          break;
        case 'jump':
          this.tone(ac, 210, 460, 0.09, 'triangle', 0.08, t);
          break;
        case 'land':
          this.tone(ac, 110, 52, 0.06, 'sine', 0.1, t);
          break;
        case 'ko':
          // Dramatic echoing 90s arcade K.O. boom!
          for (let echo = 0; echo < 3; echo++) {
            const d = echo * 0.24;
            const amp = 0.25 * Math.pow(0.55, echo);
            this.noise(ac, 0.34, 750 - echo * 120, amp, t + d);
            this.tone(ac, 140 - echo * 18, 32, 0.38, 'sawtooth', amp, t + d);
          }
          break;
        case 'victory':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this.tone(ac, f, f, 0.18, 'triangle', 0.12, t + i * 0.095);
          });
          break;
      }
    } catch (_) {}
  }

  tone(ac, f0, f1, dur, type, vol, startTime) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), startTime);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), startTime + dur);
    }
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), startTime + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  noise(ac, dur, cutoffFreq, vol, startTime) {
    if (!this.noiseBuffer) return;
    const src = ac.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.max(120, cutoffFreq), startTime);
    filter.Q.value = 0.9;
    const g = ac.createGain();
    g.gain.setValueAtTime(Math.max(0.001, vol), startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(startTime);
    src.stop(startTime + dur + 0.02);
  }
}
