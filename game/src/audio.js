// Tiny WebAudio sound kit, all synthesized: footsteps, shard chimes,
// quest fanfares, cart putter and a soft coastal wind bed. Nothing loads
// from the network; the context starts on the first click or key press.

export function createAudio() {
  let ctx = null;
  let master = null;
  let windGain = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWind();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(master);
    src.start();
  }

  function startWind() {
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    windGain = ctx.createGain();
    windGain.gain.value = 0.05;
    src.connect(filter).connect(windGain).connect(master);
    src.start();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(windGain.gain);
    lfo.start();
  }

  return {
    unlock: ensure,
    step(onRoad) {
      if (!ctx) return;
      noiseBurst(0.07, onRoad ? 0.10 : 0.06, onRoad ? 900 : 520);
    },
    shard() {
      tone(1180, 0.22, 'sine', 0.16);
      tone(1760, 0.3, 'sine', 0.12, null, 0.07);
    },
    questDone() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42, 'triangle', 0.18, null, i * 0.11));
    },
    mount() {
      tone(180, 0.16, 'square', 0.05, 320);
      noiseBurst(0.12, 0.08, 700);
    },
    engine(speedRatio) {
      if (!ctx || Math.random() > 0.5) return;
      tone(64 + speedRatio * 55, 0.09, 'sawtooth', 0.028);
    },
    bell() {
      tone(880, 1.1, 'sine', 0.10);
      tone(1318, 0.8, 'sine', 0.05);
    },
  };
}
