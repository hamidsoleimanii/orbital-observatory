/* Orbital Observatory — generative soundscape (Web Audio, no samples)
 *  - deep-space drone + slowly breathing pad in D (pentatonic-friendly)
 *  - every body has its own note; orbit chimes ring when a planet crosses the reference direction
 *  - a "time-rush" whoosh follows the simulation speed
 */
(function () {
  const PENT = { // note per body (D major pentatonic; slower orbit = lower note)
    mercury: 369.99, venus: 329.63, earth: 293.66, mars: 246.94, jupiter: 220,
    saturn: 185, uranus: 164.81, neptune: 146.83, pluto: 110, halley: 440, sun: 73.42
  };

  class Soundscape {
    constructor() {
      this.ctx = null; this.on = false; this.volume = 0.55; this.chimesOn = true;
      this._last = {}; this._burst = 0; this._burstT = 0;
    }

    _noise(kind) {
      const c = this.ctx, len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      let b = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'brown') { b = (b + 0.02 * w) / 1.02; d[i] = b * 3.5; } else d[i] = w;
      }
      const s = c.createBufferSource(); s.buffer = buf; s.loop = true; return s;
    }

    _build() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = 0;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 4;
      this.master.connect(comp); comp.connect(c.destination);

      // reverb
      const irLen = c.sampleRate * 4, ir = c.createBuffer(2, irLen, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < irLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6);
      }
      this.verb = c.createConvolver(); this.verb.buffer = ir;
      const wet = c.createGain(); wet.gain.value = 0.55;
      this.verb.connect(wet); wet.connect(this.master);
      this.send = c.createGain(); this.send.gain.value = 1; this.send.connect(this.verb);

      // pad: D2 A2 D3 F#3 A3 E4, each voice doubled and detuned
      this.padFilter = c.createBiquadFilter(); this.padFilter.type = 'lowpass'; this.padFilter.frequency.value = 650; this.padFilter.Q.value = 0.8;
      const padGain = c.createGain(); padGain.gain.value = 0.5;
      this.padFilter.connect(padGain); padGain.connect(this.master); padGain.connect(this.send);
      [[73.42, 0.9], [110, 0.7], [146.83, 0.55], [185, 0.35], [220, 0.35], [329.63, 0.14]].forEach(([f, g], i) => {
        [-7, 7].forEach(det => {
          const o = c.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'triangle';
          o.frequency.value = f; o.detune.value = det;
          const og = c.createGain(); og.gain.value = g * (i < 2 ? 0.025 : 0.06);
          o.connect(og); og.connect(this.padFilter); o.start();
        });
      });
      const lfo = c.createOscillator(); lfo.frequency.value = 0.045;
      const lg = c.createGain(); lg.gain.value = 260;
      lfo.connect(lg); lg.connect(this.padFilter.frequency); lfo.start();

      // planet voice (note of the selected body)
      this.voice = c.createOscillator(); this.voice.type = 'sine'; this.voice.frequency.value = 146.83;
      this.voiceGain = c.createGain(); this.voiceGain.gain.value = 0;
      this.voice.connect(this.voiceGain); this.voiceGain.connect(this.master); this.voiceGain.connect(this.send); this.voice.start();

      // rumble (brown noise) and time-rush whoosh (band-passed noise)
      const rum = this._noise('brown'), rf = c.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 110;
      this.rumGain = c.createGain(); this.rumGain.gain.value = 0.18;
      rum.connect(rf); rf.connect(this.rumGain); this.rumGain.connect(this.master); rum.start();

      const wh = this._noise('white'); this.whF = c.createBiquadFilter(); this.whF.type = 'bandpass'; this.whF.frequency.value = 300; this.whF.Q.value = 0.9;
      this.whG = c.createGain(); this.whG.gain.value = 0;
      wh.connect(this.whF); this.whF.connect(this.whG); this.whG.connect(this.master); wh.start();

      document.addEventListener('visibilitychange', () => {
        if (!this.ctx || !this.on) return;
        if (document.hidden) this.ctx.suspend(); else this.ctx.resume();
      });
      return true;
    }

    async enable() {
      if (!this.ctx && !this._build()) return false;
      await this.ctx.resume();
      this.on = true;
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.8);
      return true;
    }

    disable() {
      this.on = false;
      if (!this.ctx) return;
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
    }

    setVolume(v) {
      this.volume = v;
      if (this.on) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
    }

    /** Timbre follows the focused body. */
    setBody(def) {
      if (!this.on) return;
      const t = this.ctx.currentTime, f = (PENT[def.id] || 146.83);
      const bright = { sun: 380, mercury: 1200, venus: 700, earth: 1100, mars: 900, jupiter: 520, saturn: 560, uranus: 850, neptune: 480, pluto: 420, halley: 1500 }[def.id] || 650;
      this.padFilter.frequency.setTargetAtTime(bright, t, 1.4);
      let vf = f; while (vf > 200) vf /= 2; while (vf < 90) vf *= 2;
      this.voice.frequency.setTargetAtTime(vf, t, 0.8);
      this.voiceGain.gain.setTargetAtTime(0.09, t, 0.6);
      this.rumGain.gain.setTargetAtTime(def.id === 'sun' ? 0.5 : 0.18, t, 1.2);
    }

    /** days of simulated time per real second (absolute) */
    setRate(absDays) {
      if (!this.on) return;
      const t = this.ctx.currentTime;
      const x = absDays <= 0.05 ? 0 : Math.min(1, Math.log10(1 + absDays) / 3.3);
      this.whG.gain.setTargetAtTime(x * 0.16, t, 0.3);
      this.whF.frequency.setTargetAtTime(220 + x * 2400, t, 0.3);
    }

    _tone(freq, { type = 'sine', dur = 2.4, gain = 0.2, partial = 0, attack = 0.006, wet = 1 }) {
      if (!this.on) return;
      const c = this.ctx, t = c.currentTime;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const o = c.createOscillator(); o.type = type; o.frequency.value = freq; o.connect(g);
      o.start(t); o.stop(t + dur + 0.05);
      if (partial) {
        const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * partial;
        const g2 = c.createGain(); g2.gain.value = 0.28; o2.connect(g2); g2.connect(g); o2.start(t); o2.stop(t + dur * 0.6);
      }
      g.connect(this.master);
      if (wet) { const s = c.createGain(); s.gain.value = wet; g.connect(s); s.connect(this.send); }
    }

    /** soft bell, used for orbit chimes */
    chime(id, vel = 1) {
      if (!this.on || !this.chimesOn) return;
      const now = performance.now();
      if (now - (this._last[id] || 0) < 350) return;
      if (now - this._burstT > 400) { this._burst = 0; this._burstT = now; }
      if (++this._burst > 4) return;
      this._last[id] = now;
      this._tone(PENT[id] || 220, { gain: 0.16 * vel, dur: 3.2, partial: 2.76, wet: 1 });
    }

    /** selection sound: a plucked note of that body */
    pluck(id) {
      const f = PENT[id] || 220;
      this._tone(f, { type: 'triangle', gain: 0.22, dur: 1.4, partial: 2, wet: 0.8 });
      this._tone(f * 1.5, { type: 'sine', gain: 0.07, dur: 1.8, wet: 1 });
    }

    tick(up = true) { this._tone(up ? 1500 : 1100, { gain: 0.05, dur: 0.07, attack: 0.002, wet: 0.2 }); }

    sweep(up = true) {
      if (!this.on) return;
      const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(up ? 180 : 700, t); o.frequency.exponentialRampToValueAtTime(up ? 760 : 160, t + 0.7);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      o.connect(g); g.connect(this.master); g.connect(this.send); o.start(t); o.stop(t + 0.9);
    }

    good() { [523.25, 659.25, 783.99].forEach((f, i) => setTimeout(() => this._tone(f, { gain: 0.12, dur: 1.2, partial: 2 }), i * 90)); }
    bad() { this._tone(160, { type: 'triangle', gain: 0.14, dur: 0.6, wet: 0.3 }); }
  }

  window.Soundscape = Soundscape;
  window.NOTES = PENT;
})();
