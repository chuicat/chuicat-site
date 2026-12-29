export class SoundEffects {
    ctx = null;
    muted = false;
    lastHitAt = 0;
    constructor(initialMuted){
        this.muted = initialMuted;
    }
    isMuted() {
        return this.muted;
    }
    setMuted(muted) {
        this.muted = muted;
    }
    unlock() {
        if (this.muted) return;
        const ctx = this.ensureContext();
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(()=>{});
        }
    }
    playClick() {
        this.tone(540, 0.055, 'triangle', 0.07, 680);
    }
    playWheelTick() {
        this.tone(760, 0.032, 'square', 0.045, 520);
    }
    playWheelWin() {
        this.chord([
            523.25,
            659.25,
            783.99,
            1046.5
        ], 0.14, 0.075);
    }
    playUpgrade() {
        this.chord([
            587.33,
            739.99,
            880,
            1174.66
        ], 0.12, 0.07);
    }
    playBossAlarm() {
        this.tone(220, 0.24, 'sawtooth', 0.08, 165);
        window.setTimeout(()=>this.tone(260, 0.26, 'sawtooth', 0.08, 180), 220);
    }
    playStageClear() {
        this.chord([
            523.25,
            659.25,
            783.99,
            1046.5
        ], 0.18, 0.08);
    }
    playDefeat() {
        this.tone(320, 0.25, 'triangle', 0.08, 190);
        window.setTimeout(()=>this.tone(190, 0.32, 'triangle', 0.08, 120), 210);
    }
    playFromEvents(events) {
        if (this.muted || events.length === 0) return;
        const now = performance.now();
        let playedHit = false;
        for (const ev of events){
            if (ev.kind === 'boss_spawn') {
                this.playBossAlarm();
            } else if (ev.kind === 'stage_clear') {
                this.playStageClear();
            } else if (ev.kind === 'defeat') {
                this.playDefeat();
            } else if (ev.kind === 'revive' || ev.kind === 'upgrade') {
                this.playUpgrade();
            } else if (ev.kind === 'skill' || ev.kind === 'shield' || ev.kind === 'buff') {
                this.tone(440, 0.13, 'triangle', 0.065, 880);
            } else if (ev.kind === 'heal') {
                if (now - this.lastHitAt > 90) {
                    this.tone(660, 0.09, 'sine', 0.05, 920);
                }
            } else if ((ev.kind === 'crit' || ev.kind === 'damage') && !playedHit && now - this.lastHitAt > 75) {
                playedHit = true;
                this.lastHitAt = now;
                if (ev.kind === 'crit') {
                    this.tone(310, 0.09, 'sawtooth', 0.06, 130);
                } else {
                    this.tone(240, 0.05, 'triangle', 0.04, 150);
                }
            }
        }
    }
    ensureContext() {
        if (this.ctx) return this.ctx;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
            this.ctx = new AudioCtx();
        } catch  {
            return null;
        }
        return this.ctx;
    }
    tone(freq, duration, type, gainVal, endFreq) {
        if (this.muted) return;
        const ctx = this.ensureContext();
        if (!ctx || ctx.state !== 'running') return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== undefined) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
        }
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.015);
    }
    chord(freqs, stepDur, gainVal) {
        if (this.muted) return;
        freqs.forEach((f, idx)=>{
            window.setTimeout(()=>{
                this.tone(f, stepDur, 'triangle', gainVal, f * 1.02);
            }, idx * 70);
        });
    }
}
