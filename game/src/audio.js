// Tiny synthesized sound: no files, no library, one WebAudio graph created lazily on the first
// gesture (browsers refuse audio before that). Every effect is a short oscillator plus a gain
// envelope, a filtered noise burst for splashes, and a click train for the reel. Muted, the graph
// still exists but makes no sound; the toggle is remembered here only.

export function createAudio() {
  let ctx = null;
  let master = null;
  let noise = null;
  let muted = false;

  function ensure() {
    if (ctx !== null) return ctx;
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (Ctor === undefined) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    const frames = Math.floor(ctx.sampleRate * 0.5);
    noise = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let seed = 9;
    for (let i = 0; i < frames; i += 1) {
      seed = (Math.imul(seed, 1103515245) + 12345) | 0;
      data[i] = ((seed >>> 16) & 0xffff) / 32768 - 1;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (ac === null || ac.state === 'suspended') ac?.resume?.();
    if (ac === null) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    const now = ac.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(amp);
    amp.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function burst(dur, gain, filterFreq, q) {
    if (muted) return;
    const ac = ensure();
    if (ac === null) return;
    const src = ac.createBufferSource();
    src.buffer = noise;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = q ?? 0.8;
    const amp = ac.createGain();
    const now = ac.currentTime;
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  return {
    get muted() {
      return muted;
    },
    toggle() {
      muted = !muted;
      if (muted && ctx !== null) master.gain.value = 0.0;
      else if (!muted && ctx !== null) master.gain.value = 0.55;
      return muted;
    },
    unlock() {
      const ac = ensure();
      if (ac !== null && ac.state === 'suspended') ac.resume();
    },
    plip() {
      tone(880, 0.09, 'sine', 0.16, 520);
    },
    splash() {
      burst(0.35, 0.5, 1100, 0.7);
      tone(180, 0.18, 'sine', 0.1, 90);
    },
    castWhoosh() {
      burst(0.24, 0.25, 2400, 1.4);
    },
    nibble() {
      tone(1320, 0.05, 'triangle', 0.07, 1180);
    },
    bite() {
      tone(660, 0.12, 'square', 0.12, 420);
      burst(0.12, 0.3, 900, 1.2);
    },
    hook() {
      tone(240, 0.14, 'sawtooth', 0.16, 380);
      burst(0.18, 0.4, 1400, 0.8);
    },
    snap() {
      burst(0.22, 0.6, 2600, 0.9);
      tone(1400, 0.3, 'triangle', 0.12, 120);
    },
    reelTick() {
      tone(2100 + Math.random() * 300, 0.02, 'square', 0.04);
    },
    land() {
      tone(523, 0.16, 'triangle', 0.16);
      window.setTimeout(() => tone(659, 0.16, 'triangle', 0.16), 90);
      window.setTimeout(() => tone(784, 0.26, 'triangle', 0.16), 180);
      window.setTimeout(() => tone(1047, 0.3, 'sine', 0.09), 260);
    },
    coin() {
      tone(1568, 0.06, 'square', 0.06);
      window.setTimeout(() => tone(2093, 0.12, 'square', 0.05), 60);
    },
    click() {
      tone(720, 0.04, 'triangle', 0.08);
    },
    low() {
      tone(220, 0.3, 'sine', 0.1, 150);
    },
  };
}
