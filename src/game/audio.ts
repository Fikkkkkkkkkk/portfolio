// Sound: off until the visitor turns on the jukebox. Music and UI effects are synthesised; world sounds use the
// Pixabay recordings in public/sounds/ (falling back to the old synthesised versions if a file fails to load).
// World sounds (clock, fires, animals, rain, wind, thunder) are positional: the scene works out how loud and how
// muffled each one is from the listener's distance and the walls in between (see WorldScene.hear).
type Sfx = 'mine' | 'break' | 'jump' | 'chest' | 'click' | 'pickup' | 'door' | 'stepWood' | 'stepStone' | 'stepGrass';
/** level 0..1, cutoff = low-pass Hz (lower = more muffled), pan -1..1 */
export interface Hearing { level: number; cutoff: number; pan: number }
type Emitter = { gain: GainNode; filter: BiquadFilterNode; pan: StereoPannerNode; input: GainNode };
export type CallKind = 'chicken' | 'bird' | 'mouse';
/** Short clips, decoded once. The number evens out how loud each was recorded (the bird is very soft). */
const CLIPS = { fire: 3, 'fire-ignite': 0.5, 'fire-stop': 0.18, thunder: 1, chicken: 1.2, bird: 6, mouse: 0.4 };
type Clip = keyof typeof CLIPS;
/** Long loops, streamed only while they can be heard so the 8 MB of rain is never downloaded up front. */
const STREAMS = { rain: 2, wind: 3, clock: 0.9 };
type StreamName = keyof typeof STREAMS;
interface Stream { el: HTMLAudioElement; playing: boolean; quietSince: number }
/** Per-sound switches from the sound settings panel, all under the master `on`. Saved per device. */
export type SoundPref = 'music' | 'clock' | 'fire' | 'weather' | 'chicken' | 'bird' | 'mouse';
const PREFS_KEY = 'fikri-sound';

class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicGain!: GainNode;
  private rainGain!: GainNode;
  private rainFilter!: BiquadFilterNode;
  private windGain!: GainNode;
  private windFilter!: BiquadFilterNode;
  private em: Record<'clock' | 'fireplace' | 'campfire', Emitter> = {} as never;
  private nextPop = 0;
  private clips: Partial<Record<Clip, AudioBuffer>> = {};
  private streams = {} as Record<StreamName, Stream>;
  /** The synthesised rain / wind / fire hiss, silenced once the recording is playing. */
  private synth = {} as Record<'rain' | 'wind' | 'fire', GainNode>;
  private nextTick = 0;
  private tickN = 0;
  private timer = 0;
  private step = 0;
  private nextTime = 0;
  on = false;
  prefs: Record<SoundPref, boolean> = { music: true, clock: true, fire: true, weather: true, chicken: true, bird: true, mouse: true, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') };

  setPref(k: SoundPref, v: boolean) {
    this.prefs[k] = v;
    localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs));
  }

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
    this.synth.rain = ctx.createGain();
    src.connect(this.synth.rain).connect(this.rainFilter).connect(this.rainGain).connect(this.master);
    src.start();
    // wind: band-passed noise whose pitch and loudness drift with two slow LFOs (gusts)
    const wsrc = ctx.createBufferSource();
    wsrc.buffer = buf;
    wsrc.loop = true;
    wsrc.playbackRate.value = 0.5;
    const wbp = ctx.createBiquadFilter();
    wbp.type = 'bandpass';
    wbp.frequency.value = 420;
    wbp.Q.value = 1.4;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 1800;
    const gust = ctx.createGain();
    gust.gain.value = 0.6;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.synth.wind = ctx.createGain();
    wsrc.connect(wbp).connect(this.synth.wind).connect(this.windFilter).connect(gust).connect(this.windGain).connect(this.master);
    for (const [hz, depth, target] of [[0.13, 0.4, gust.gain], [0.07, 260, wbp.frequency]] as const) {
      const lfo = ctx.createOscillator(), amt = ctx.createGain();
      lfo.frequency.value = hz;
      amt.gain.value = depth;
      lfo.connect(amt).connect(target);
      lfo.start();
    }
    wsrc.start();
    for (const k of ['clock', 'fireplace', 'campfire'] as const) this.em[k] = this.emitter(0);
    // fires: a soft looping hiss under the crackle pops scheduled in schedule()
    this.synth.fire = ctx.createGain();
    for (const k of ['fireplace', 'campfire'] as const) {
      const hiss = ctx.createBufferSource();
      hiss.buffer = buf;
      hiss.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 700;
      const g = ctx.createGain();
      g.gain.value = 0.05;
      hiss.connect(bp).connect(g).connect(this.synth.fire).connect(this.em[k].input);
      hiss.start();
    }
    this.streams = {
      rain: this.stream('rain', this.tame(this.rainFilter)),
      wind: this.stream('wind', this.windFilter, () => (this.synth.wind.gain.value = 0)),
      clock: this.stream('clock', this.em.clock.input),
    };
    void this.loadClips();
    return ctx;
  }

  /** A fast compressor in front of dest: flattens the sharp, crackly spikes in a recording. */
  private tame(dest: AudioNode) {
    const c = this.ctx!.createDynamicsCompressor();
    c.threshold.value = -30;
    c.knee.value = 6;
    c.ratio.value = 12;
    c.attack.value = 0.001;
    c.release.value = 0.12;
    c.connect(dest);
    return c;
  }

  /** A short-lived positional emitter for one sound; it is unplugged after `life` seconds so nodes never pile up. */
  private oneShot(h: Hearing, life: number) {
    const e = this.emitter(0);
    this.apply(e, h, 1, 0.001);
    setTimeout(() => e.gain.disconnect(), life * 1000);
    return e;
  }

  private async loadClips() {
    const ctx = this.ctx!;
    await Promise.all(
      (Object.keys(CLIPS) as Clip[]).map(async (k) => {
        try {
          this.clips[k] = await ctx.decodeAudioData(await (await fetch(`/sounds/${k}.mp3`)).arrayBuffer());
        } catch {
          /* keep the synthesised version */
        }
      }),
    );
    const fire = this.clips.fire;
    if (!fire) return;
    // one endless crackle loop per fire, started at different points so the two never sound in step
    this.synth.fire.gain.value = 0.6; // keep a soft hiss under the recording so it isn't pops over silence
    (['fireplace', 'campfire'] as const).forEach((k, i) => {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = fire;
      src.loop = true;
      g.gain.value = CLIPS.fire;
      src.connect(g).connect(this.tame(this.em[k].input));
      src.start(0, (i * fire.duration) / 2);
    });
  }

  private stream(name: StreamName, dest: AudioNode, onPlaying?: () => void): Stream {
    const el = new Audio(`/sounds/${name}.mp3`);
    el.loop = true;
    el.preload = 'none';
    const g = this.ctx!.createGain();
    g.gain.value = STREAMS[name];
    this.ctx!.createMediaElementSource(el).connect(g).connect(dest);
    const st: Stream = { el, playing: false, quietSince: 0 };
    el.addEventListener('playing', () => ((st.playing = true), onPlaying?.()), { once: true });
    return st;
  }

  /** Plays a stream while it is wanted; pauses it after 3 s of not being wanted (its gain has faded by then). */
  private run(st: Stream, want: boolean) {
    const now = performance.now();
    if (want) {
      st.quietSince = 0;
      if (st.el.paused) st.el.play().catch(() => {});
    } else if (!st.el.paused) {
      st.quietSince ||= now;
      if (now - st.quietSince > 3000) st.el.pause();
    }
  }

  /** Master switch (Sound in the settings panel): music, effects and every world sound. */
  setOn(on: boolean) {
    this.on = on;
    this.refresh();
  }

  /** Grandfather clock ticking (clicking the clock, or the settings panel). Heard only while Sound is on. */
  get clockOn() {
    return this.prefs.clock;
  }
  setClockOn(on: boolean) {
    this.setPref('clock', on);
  }

  private refresh() {
    if (this.on) {
      const ctx = this.ensure();
      void ctx.resume();
      if (!this.timer) {
        this.nextTime = this.nextTick = this.nextPop = ctx.currentTime + 0.1;
        this.timer = window.setInterval(() => this.schedule(), 100);
      }
    } else {
      clearInterval(this.timer);
      this.timer = 0;
      for (const st of Object.values(this.streams)) st.el.pause();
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
  /**
   * Rain level 0..1, muffled indoors. heavy (thunderstorm): the recording plays slower and deeper (bigger drops)
   * with the synthesised rain roar mixed in underneath; light rain is the recording alone.
   */
  setRain(level: number, cutoff: number, heavy = false) {
    if (!this.ctx) return;
    const on = this.on && this.prefs.weather, t = this.ctx.currentTime, st = this.streams.rain;
    this.rainGain.gain.setTargetAtTime(on ? level * 0.22 : 0, t, 0.6);
    this.run(st, on && level > 0.01);
    this.rainFilter.frequency.setTargetAtTime(cutoff, t, 0.6);
    // without the recording the synth rain carries it all; with it, the synth is only the storm's roar
    this.synth.rain.gain.setTargetAtTime(!st.playing ? 1 : heavy ? 0.9 : 0, t, 0.8);
    const rate = heavy ? 0.8 : 1;
    if (st.el.playbackRate !== rate) {
      st.el.preservesPitch = false; // slower = lower: heavier drops
      st.el.playbackRate = rate;
    }
  }

  /** Wind level 0..1, muffled indoors. */
  setWind(level: number, cutoff: number) {
    if (!this.ctx) return;
    const on = this.on && this.prefs.weather;
    this.windGain.gain.setTargetAtTime(on ? level * 0.35 : 0, this.ctx.currentTime, 0.8);
    this.run(this.streams.wind, on && level > 0.01);
    this.windFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.8);
  }

  /** Where the clock and the two fires are, as heard by the player. */
  place(k: 'clock' | 'fireplace' | 'campfire', h: Hearing) {
    if (!this.ctx) return;
    const on = this.on && (k === 'clock' ? this.prefs.clock : this.prefs.fire);
    this.apply(this.em[k], on ? h : { ...h, level: 0 }, k === 'clock' ? 0.9 : 0.8);
    if (k === 'clock') this.run(this.streams.clock, on && h.level > 0.003);
  }

  /** A rumble, muffled when heard from indoors. */
  thunder(h: Hearing) {
    if (!this.on || !this.prefs.weather || !this.ctx) return;
    const e = this.oneShot(h, 6);
    if (!this.playClip('thunder', e.input)) this.noise(this.ctx.currentTime, 2.2, 220, 1.2, e.input);
  }

  /** A fire catching (match strike, then a rising whoosh) or going out (a falling hiss), at a position. */
  fireSfx(kind: 'ignite' | 'douse', h: Hearing) {
    if (!this.on || !this.prefs.fire || !this.ctx || h.level < 0.01) return;
    const t = this.ctx.currentTime, e = this.oneShot(h, 3);
    if (kind === 'ignite') {
      if (this.playClip('fire-ignite', e.input)) return;
      this.noise(t, 0.09, 6500, 0.5, e.input); // match strike (synthesised fallback)
      this.swell(t + 0.12, 1.1, 250, 1600, 1.1, e.input); // whoomp as it catches
    } else if (!this.playClip('fire-stop', e.input)) this.swell(t, 1.3, 7000, 2500, 0.45, e.input, true); // hiss
  }

  /** Filtered noise that swells up and back down (or, with fall, starts loud and fades), its filter gliding f0 -> f1. */
  private swell(t: number, dur: number, f0: number, f1: number, vol: number, dest: AudioNode, fall = false) {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const p = i / d.length;
      d[i] = (Math.random() * 2 - 1) * (fall ? (1 - p) ** 2 : Math.sin(Math.PI * p) ** 1.5);
    }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.value = vol;
    src.connect(f).connect(g).connect(dest);
    src.start(t);
  }

  /** Plays a decoded clip once (slightly re-pitched so repeats differ). False if it isn't loaded. */
  private playClip(k: Clip, dest: AudioNode, rate = 1) {
    const buf = this.clips[k];
    if (!buf) return false;
    const src = this.ctx!.createBufferSource(), g = this.ctx!.createGain();
    src.buffer = buf;
    src.playbackRate.value = rate;
    g.gain.value = CLIPS[k];
    src.connect(g).connect(dest);
    src.start();
    return true;
  }

  /** A one-off animal call at a position. */
  call(kind: CallKind, h: Hearing) {
    if (!this.on || !this.prefs[kind] || !this.ctx || h.level < 0.01) return;
    const t = this.ctx.currentTime;
    const e = this.oneShot(h, 6);
    if (this.playClip(kind, e.input, 0.9 + Math.random() * 0.2)) return;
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
    // the recorded clock replaces these synthesised ticks once it is playing
    if (!this.clockOn || this.streams.clock?.playing) this.nextTick = Math.max(this.nextTick, ctx.currentTime + 0.1);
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
    // only while the fire recording isn't loaded (pushing nextPop past the 0.4 s window really skips the loop)
    if (this.clips.fire) this.nextPop = ctx.currentTime + 0.5;
    while (this.nextPop < ctx.currentTime + 0.4) {
      const k = Math.random() < 0.5 ? 'fireplace' : 'campfire';
      this.noise(this.nextPop, 0.02 + Math.random() * 0.03, 2500 + Math.random() * 3000, 0.5 + Math.random() * 0.6, this.em[k].input);
      this.nextPop = Math.max(this.nextPop, ctx.currentTime) + 0.05 + Math.random() * 0.22;
    }
    if (!this.prefs.music) this.nextTime = Math.max(this.nextTime, ctx.currentTime + 0.1);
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
