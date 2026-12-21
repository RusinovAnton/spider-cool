// Synthesized "paper & soft glass" sound effects via Web Audio — no audio files needed.
// Built for long sessions: dry, low, soft-edged. Card sounds are filtered noise (paper),
// chimes are low sine tones with slow attacks, and a master low-pass keeps highs gentle.
const Sound = (() => {
  'use strict';
  const PREF = 'spiderAero.sound.v1';
  let ctx = null, master, reverb, white, brown;
  let enabled = true;
  try { enabled = localStorage.getItem(PREF) !== '0'; } catch (e) {}

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.7;
    // nothing harsh gets through: everything is rolled off above ~5 kHz
    const tame = ctx.createBiquadFilter();
    tame.type = 'lowpass';
    tame.frequency.value = 5200;
    tame.Q.value = 0.5;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    master.connect(tame);
    tame.connect(comp);
    comp.connect(ctx.destination);
    // a small, dark room rather than a big glassy hall
    reverb = ctx.createConvolver();
    reverb.buffer = impulse(1.3, 4);
    const wet = ctx.createGain();
    wet.gain.value = 0.3;
    reverb.connect(wet);
    wet.connect(master);
    // noise is made once and reused from random offsets
    white = noiseBuffer(false);
    brown = noiseBuffer(true);
    return true;
  }

  function impulse(sec, decay) {
    const rate = ctx.sampleRate, len = Math.floor(rate * sec);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        lp += ((Math.random() * 2 - 1) - lp) * 0.25; // darker tail
        d[i] = lp * 2 * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function noiseBuffer(isBrown) {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (isBrown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }

  function out(g, pan, rev) {
    let node = g;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      node = p;
    }
    node.connect(master);
    if (rev) {
      const s = ctx.createGain();
      s.gain.value = rev;
      node.connect(s);
      s.connect(reverb);
    }
  }

  function tone({ type = 'sine', f = 440, f2 = 0, t = 0, dur = 0.2, vol = 0.1, attack = 0.01, rev = 0.2, pan = 0 }) {
    const now = ctx.currentTime + t;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, now);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + dur * 0.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g);
    out(g, pan, rev);
    o.start(now);
    o.stop(now + dur + 0.05);
  }

  // Filtered noise: paper rustle, slides and taps. `attack` is a fraction of dur.
  function noise({ t = 0, dur = 0.1, vol = 0.1, f = 1500, f2 = 0, q = 0.7, type = 'bandpass', attack = 0.2, rev = 0.05, pan = 0, soft = false }) {
    const now = ctx.currentTime + t;
    const src = ctx.createBufferSource();
    src.buffer = soft ? brown : white;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(f, now);
    if (f2) flt.frequency.exponentialRampToValueAtTime(f2, now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + Math.max(0.002, dur * attack));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(flt);
    flt.connect(g);
    out(g, pan, rev);
    src.start(now, Math.random() * 1.5, dur + 0.05);
  }

  // Soft glass: a low sine with a slow-ish attack and one quiet octave — no bright partials.
  function chime(f, t = 0, vol = 0.06, dur = 1.2, pan = 0) {
    tone({ f, t, vol, dur, attack: 0.02, rev: 0.5, pan });
    tone({ f: f * 2, t, vol: vol * 0.18, dur: dur * 0.45, attack: 0.02, rev: 0.5, pan });
  }

  // A card landing: felt-soft thump plus a short papery tap.
  function tap(pan = 0, pitch = 1, vol = 1, t = 0) {
    tone({ f: 150 * pitch, f2: 90 * pitch, t, dur: 0.09, vol: 0.09 * vol, attack: 0.003, rev: 0, pan });
    noise({ t, dur: 0.05, vol: 0.07 * vol, f: 1100 * pitch, q: 0.9, attack: 0.08, rev: 0.03, pan });
  }

  // A card sliding across paper/felt.
  function slide(pan = 0, t = 0, dur = 0.12, vol = 0.05) {
    noise({ t, dur, vol, f: 700, f2: 2200, q: 0.5, attack: 0.5, rev: 0.03, pan, soft: true, type: 'lowpass' });
    noise({ t, dur: dur * 0.9, vol: vol * 0.5, f: 1800, q: 1.2, attack: 0.5, rev: 0, pan });
  }

  // Low pentatonic for chimes (A3–A5): warm, nothing piercing.
  const PENTA = [220, 246.94, 293.66, 329.63, 392, 440, 493.88, 587.33, 659.25, 783.99, 880];

  const fx = {
    pick() {
      noise({ dur: 0.045, vol: 0.05, f: 1400, q: 0.8, attack: 0.1, rev: 0 });
    },
    place(rank = 7, pan = 0) {
      // a touch of pitch by rank, so long runs don't sound robotic
      slide(pan, 0, 0.07, 0.035);
      tap(pan, Math.pow(2, (rank - 7) / 36), 1, 0.05);
    },
    flip(pan = 0) {
      // a quick flick: two paper edges
      noise({ dur: 0.05, vol: 0.06, f: 1600, f2: 2600, q: 0.8, attack: 0.15, rev: 0.03, pan });
      noise({ t: 0.035, dur: 0.06, vol: 0.04, f: 900, q: 0.7, attack: 0.1, rev: 0.03, pan, soft: true, type: 'lowpass' });
    },
    deal(i = 0) {
      const pan = (i / 9) * 1.2 - 0.6;
      slide(pan, i * 0.055, 0.1, 0.05);
      tap(pan, 1 + (i % 3) * 0.03, 0.55, i * 0.055 + 0.08);
    },
    shuffle() {
      // riffle: many tiny paper flaps, then a soft squaring tap
      for (let i = 0; i < 22; i++) {
        noise({ t: i * 0.028 + Math.random() * 0.01, dur: 0.035, vol: 0.035 + Math.random() * 0.02, f: 900 + Math.random() * 900, q: 0.9, attack: 0.1, rev: 0.02, pan: (i / 21) - 0.5 });
      }
      tap(0, 0.9, 0.8, 0.7);
    },
    // Quiet enough to sit under the card sounds. A move hint rises; a deal hint falls
    // and has a soft stock rustle, so you can tell them apart without looking.
    hint(deal = false) {
      if (deal) {
        noise({ dur: 0.14, vol: 0.025, f: 600, f2: 1400, q: 0.5, attack: 0.5, rev: 0.03, soft: true, type: 'lowpass' });
        chime(329.63, 0.04, 0.03, 0.9);
        chime(246.94, 0.15, 0.026, 1.0);
      } else {
        chime(392, 0, 0.03, 0.9);
        chime(587.33, 0.11, 0.024, 1.0);
      }
    },
    // UI buttons: a classic desktop click, short and dry, so it reads as "interface" not "card".
    click() {
      noise({ dur: 0.012, vol: 0.09, f: 2600, q: 1.4, attack: 0.05, rev: 0 });
      tone({ type: 'triangle', f: 1150, f2: 700, dur: 0.025, vol: 0.05, attack: 0.001, rev: 0 });
      noise({ t: 0.03, dur: 0.01, vol: 0.04, f: 1900, q: 1.4, attack: 0.05, rev: 0 });
    },
    invalid() {
      tone({ f: 150, f2: 105, dur: 0.16, vol: 0.09, attack: 0.005, rev: 0 });
      noise({ dur: 0.06, vol: 0.04, f: 500, q: 0.7, attack: 0.1, rev: 0, soft: true, type: 'lowpass' });
    },
    undo() {
      // card slides back
      noise({ dur: 0.16, vol: 0.05, f: 2000, f2: 600, q: 0.5, attack: 0.4, rev: 0.03, soft: true, type: 'lowpass' });
      tap(0, 0.85, 0.6, 0.14);
    },
    complete() {
      // the suit gathers up (paper) and a soft low arpeggio rings
      for (let i = 0; i < 6; i++) slide((i / 5) - 0.5, i * 0.04, 0.08, 0.025);
      [0, 2, 4, 5, 7].forEach((n, i) => chime(PENTA[n], 0.25 + i * 0.09, 0.05, 1.3, (i / 4) - 0.5));
    },
    win() {
      const seq = [0, 2, 4, 7, 5, 7, 8, 9];
      seq.forEach((n, i) => chime(PENTA[n], i * 0.14, 0.055, 1.5, Math.sin(i) * 0.5));
      [220, 277.18, 329.63, 440].forEach(f => tone({ f, t: 1.1, dur: 2.6, vol: 0.03, attack: 0.4, rev: 0.7 }));
    },
    pop(r = 15) {
      // bubble popped: a soft low plop, not a squeak
      const f = 260 - Math.min(r, 40) * 2.5;
      tone({ f, f2: f * 0.6, dur: 0.08, vol: 0.08, attack: 0.003, rev: 0.15 });
    },
    reveal() {
      chime(523.25, 0, 0.03, 0.6);
    },
    // achievement unlocked: a soft rising three-note glass chime, warmer than a hint
    achieve() {
      noise({ dur: 0.1, vol: 0.02, f: 900, f2: 1800, q: 0.6, attack: 0.4, rev: 0.05, soft: true, type: 'lowpass' });
      [261.63, 329.63, 392].forEach((f, i) => chime(f, 0.05 + i * 0.1, 0.035, 1.2, (i - 1) * 0.3));
    },
  };

  function play(name, ...args) {
    if (!enabled) return;
    if (!init()) return;
    try { fx[name](...args); } catch (e) { /* audio is best-effort */ }
  }

  return {
    play,
    unlock() { if (enabled) init(); },
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      try { localStorage.setItem(PREF, enabled ? '1' : '0'); } catch (e) {}
      if (enabled) { init(); fx.click(); }
      return enabled;
    },
  };
})();
