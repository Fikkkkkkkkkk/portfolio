// Tiny synthesized sound: no audio files. Off until the visitor turns on the jukebox.
// World sounds (clock, fires, animals, rain, thunder) are positional: the scene works out how loud and how
// muffled each one is from the listener's distance and the walls in between (see WorldScene.hear).
type Sfx = 'mine' | 'break' | 'jump' | 'chest' | 'click' | 'pickup' | 'door' | 'stepWood' | 'stepStone' | 'stepGrass';
/** level 0..1, cutoff = low-pass Hz (lower = more muffled), pan -1..1 */
export interface Hearing { level: number; cutoff: number; pan: number }
type Emitter = { gain: GainNode; filter: BiquadFilterNode; pan: StereoPannerNode; input: GainNode };
export type CallKind = 'chicken' | 'bird' | 'mouse';

class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicGain!: GainNode;
  private rainGain!: GainNode;
  private rainFilter!: BiquadFilterNode;
  private em: Record<'clock' | 'fireplace' | 'campfire', Emitter> = {} as never;
  private nextPop = 0;
  private nextTick = 0;
  private tickN = 0;
  private timer = 0;
  private step = 0;
  private nextTime = 0;
  on = false;

  private ensure() {
    if (this.ctx) return this.ctx;
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    // looping filtered noise for rain
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    this.rainFilter = ctx.createBiquadFilter();
    this.rainFilter.type = 'lowpass';
    this.rainFilter.frequency.value = 1400;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    src.connect(this.rainFilter).connect(this.rainGain).connect(this.master);
    src.start();
    for (const k of ['clock', 'fireplace', 'campfire'] as const) this.em[k] = this.emitter(0);
    // fires: a soft looping hiss under the crackle pops scheduled in schedule()
    for (const k of ['fireplace', 'campfire'] as const) {
      const hiss = ctx.createBufferSource();
      hiss.buffer = buf;
      hiss.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 700;
      const g = ctx.createGain();
      g.gain.value = 0.05;
      hiss.connect(bp).connect(g).connect(this.em[k].input);
      hiss.start();
    }
    return ctx;
  }

  /** Jukebox: music and sound effects. */
  setOn(on: boolean) {
    this.on = on;
    this.refresh();
  }

  /** Grandfather clock ticking — its own switch, independent of the jukebox. */
  clockOn = false;
  setClockOn(on: boolean) {
    this.clockOn = on;
    this.refresh();
  }

  private refresh() {
    if (this.on || this.clockOn) {
      const ctx = this.ensure();
      void ctx.resume();
      if (!this.timer) {
        this.nextTime = this.nextTick = this.nextPop = ctx.currentTime + 0.1;
        this.timer = window.setInterval(() => this.schedule(), 100);
      }
    } else {
      clearInterval(this.timer);
      this.timer = 0;
      void this.ctx?.suspend();
    }
  }

  /** input -> low-pass -> pan -> gain -> master */
  private emitter(level: number): Emitter {
    const ctx = this.ctx!;
    const input = ctx.createGain(), filter = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), gain = ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.value = 8000;
    gain.gain.value = level;
    input.connect(filter).connect(pan).connect(gain).connect(this.master);
    return { input, filter, pan, gain };
  }

  private apply(e: Emitter, h: Hearing, vol: number, smooth = 0.15) {
    const t = this.ctx!.currentTime;
    e.gain.gain.setTargetAtTime(h.level * vol, t, smooth);
    e.filter.frequency.setTargetAtTime(h.cutoff, t, smooth);
    e.pan.pan.setTargetAtTime(h.pan, t, smooth);
  }

  /** Rain level 0..1; indoors it is quieter and muffled by the roof. */
  setRain(level: number, cutoff: number) {
    if (!this.ctx) return;
    this.rainGain.gain.setTargetAtTime(this.on ? level * 0.22 : 0, this.ctx.currentTime, 0.6);
    this.rainFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.6);
  }

  /** Where the clock and the two fires are, as heard by the player. */
  place(k: 'clock' | 'fireplace' | 'campfire', h: Hearing) {
    if (!this.ctx) return;
    const on = k === 'clock' ? this.clockOn : this.on;
    this.apply(this.em[k], on ? h : { ...h, level: 0 }, k === 'clock' ? 0.9 : 0.8);
  }

  /** A rumble, muffled when heard from indoors. */
  thunder(h: Hearing) {
    if (!this.on || !this.ctx) return;
    const e = this.emitter(0);
    this.apply(e, h, 1, 0.001);
    this.noise(this.ctx.currentTime, 2.2, 220, 1.2, e.input);
  }

  /** A one-off animal call at a position. */
  call(kind: CallKind, h: Hearing) {
    if (!this.on || !this.ctx || h.level < 0.01) return;
    const t = this.ctx.currentTime;
    const e = this.emitter(0);
    this.apply(e, h, 1, 0.001);
    const sweep = (f0: number, f1: number, at: number, dur: number, type: OscillatorType, vol: number) => {
      const o = this.ctx!.createOscillator(), g = this.ctx!.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, at);
      o.frequency.exponentialRampToValueAtTime(f1, at + dur);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(vol, at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, at + dur);
      o.connect(g).connect(e.input);
      o.start(at);
      o.stop(at + dur + 0.02);
    };
    if (kind === 'chicken') {
      sweep(520, 760, t, 0.09, 'square', 0.05);
      sweep(700, 560, t + 0.12, 0.16, 'square', 0.05);
    } else if (kind === 'bird') for (let i = 0; i < 3; i++) sweep(2800, 4300, t + i * 0.09, 0.06, 'sine', 0.12);
    else for (let i = 0; i < 2; i++) sweep(5200, 6600, t + i * 0.1, 0.05, 'sine', 0.06);
  }

  /** One tick (or tock): a woody click plus a short ring. */
  private tick(t: number, tock: boolean) {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.03), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = tock ? 1500 : 2300;
    bp.Q.value = 3;
    src.connect(bp).connect(this.em.clock.input);
    src.start(t);
    this.tone(tock ? 88 : 93, t, 0.06, 'sine', 0.25, this.em.clock.input);
  }

  // gentle pentatonic arpeggio over a I–vi–IV–V loop
  private schedule() {
    const ctx = this.ctx!;
    const chords = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]];
    // whichever is switched off just keeps its clock moving so it restarts cleanly
    if (!this.clockOn) this.nextTick = Math.max(this.nextTick, ctx.currentTime + 0.1);
    else
      while (this.nextTick < ctx.currentTime + 0.4) {
        this.tick(this.nextTick, this.tickN++ % 2 === 1);
        this.nextTick += 1;
      }
    if (!this.on) {
      this.nextTime = Math.max(this.nextTime, ctx.currentTime + 0.1);
      return;
    }
    // fire crackle: random pops into both fire emitters (each is muted when far away)
    while (this.nextPop < ctx.currentTime + 0.4) {
      const k = Math.random() < 0.5 ? 'fireplace' : 'campfire';
      this.noise(this.nextPop, 0.02 + Math.random() * 0.03, 2500 + Math.random() * 3000, 0.5 + Math.random() * 0.6, this.em[k].input);
      this.nextPop = Math.max(this.nextPop, ctx.currentTime) + 0.05 + Math.random() * 0.22;
    }
    while (this.nextTime < ctx.currentTime + 0.4) {
      const bar = Math.floor(this.step / 8) % 4;
      const chord = chords[bar];
      const i = this.step % 8;
      const note = chord[[0, 1, 2, 3, 2, 1, 2, 3][i]] + (i === 7 ? 12 : 0);
      this.tone(note, this.nextTime, 0.42, 'triangle', 0.5);
      if (i === 0) this.tone(chord[0] - 24, this.nextTime, 1.9, 'sine', 0.7);
      this.nextTime += 0.25;
      this.step++;
    }
  }

  private tone(midi: number, t: number, dur: number, type: OscillatorType, vol: number, dest?: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(dest ?? this.musicGain);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(t: number, dur: number, freq: number, vol: number, dest?: AudioNode) {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(dest ?? this.master);
    src.start(t);
  }

  /** Old door hinge: a rough, wavering squeak. */
  private creak(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(240, t);
    o.frequency.linearRampToValueAtTime(420, t + 0.18);
    o.frequency.linearRampToValueAtTime(300, t + 0.35);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 38;
    const lg = ctx.createGain();
    lg.gain.value = 40;
    lfo.connect(lg).connect(o.frequency);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    o.connect(bp).connect(g).connect(this.master);
    o.start(t);
    lfo.start(t);
    o.stop(t + 0.4);
    lfo.stop(t + 0.4);
  }

  sfx(name: Sfx) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime;
    switch (name) {
      case 'mine': this.noise(t, 0.06, 2200, 0.35); break;
      case 'break': this.noise(t, 0.18, 900, 0.6); this.tone(45, t, 0.12, 'square', 0.12, this.master); break;
      case 'jump': this.tone(67, t, 0.12, 'square', 0.06, this.master); break;
      case 'chest': [72, 76, 79, 84].forEach((n, i) => this.tone(n, t + i * 0.07, 0.3, 'triangle', 0.25, this.master)); break;
      case 'click': this.tone(84, t, 0.05, 'square', 0.08, this.master); break;
      case 'pickup': this.tone(88, t, 0.08, 'triangle', 0.18, this.master); break;
      case 'door': this.creak(t); break;
      case 'stepWood': this.noise(t, 0.05, 700, 0.22); this.tone(50, t, 0.05, 'sine', 0.12, this.master); break;
      case 'stepStone': this.noise(t, 0.04, 2600, 0.16); break;
      case 'stepGrass': this.noise(t, 0.06, 1500, 0.09); break;
    }
  }
}

export const sound = new Sound();
