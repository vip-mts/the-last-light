/* The Last Light — audio.js
   Every sound in the game is synthesised here with the Web Audio API:
   no audio files, no network. A music-box melody, rain, thunder and
   small interaction sounds, all original. Audio starts only after the
   player's first pointer gesture, as browsers require. */

'use strict';

const AudioEngine = (function () {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let rainGain = null;
  let muted = false;
  let musicTimer = null;
  let melodyStep = 0;
  let rainNodes = null;

  // A gentle music-box melody in A minor, written for this game.
  // Each entry: [midi note, beats]. 0 means rest.
  const MELODY = [
    [69, 1], [72, 1], [76, 1], [79, 2], [76, 1], [72, 1],
    [74, 1], [76, 1], [77, 2], [76, 1], [74, 1], [72, 1],
    [71, 1], [69, 2], [0, 1], [67, 1], [69, 1], [71, 2],
    [72, 1], [74, 1], [76, 1], [79, 2], [81, 1], [79, 1],
    [76, 2], [74, 1], [72, 1], [71, 1], [69, 3], [0, 1],
  ];
  const BEAT_MS = 340;

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function ensureContext() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      rainGain = ctx.createGain();
      rainGain.gain.value = 0.0;
      rainGain.connect(master);
      return true;
    } catch (e) {
      return false;
    }
  }

  function resume() {
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () {});
  }

  function tone(freq, startAt, dur, type, vol, dest) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, startAt);
    g.gain.linearRampToValueAtTime(vol, startAt + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
    osc.connect(g);
    g.connect(dest || master);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.05);
  }

  function noiseBurst(startAt, dur, filterFreq, vol, dest) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(dest || master);
    src.start(startAt);
  }

  function startRain() {
    if (rainNodes || !ctx) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.4;
    src.connect(filter);
    filter.connect(rainGain);
    src.start();
    rainGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 2);
    rainNodes = { src };
  }

  function playMelodyStep() {
    if (!ctx) return;
    const entry = MELODY[melodyStep % MELODY.length];
    melodyStep++;
    const midi = entry[0];
    const beats = entry[1];
    if (midi > 0) {
      const t = ctx.currentTime + 0.02;
      const f = midiToFreq(midi);
      tone(f, t, beats * BEAT_MS / 1000 * 1.6, 'sine', 0.5, musicGain);
      tone(f * 2, t, beats * BEAT_MS / 1000 * 0.8, 'sine', 0.12, musicGain);
      tone(f * 3, t, 0.12, 'triangle', 0.05, musicGain);
    }
    musicTimer = window.setTimeout(playMelodyStep, beats * BEAT_MS);
  }

  function startMusic() {
    if (musicTimer !== null || !ctx) return;
    playMelodyStep();
  }

  return {
    /** Call from the first pointer gesture. Safe to call repeatedly. */
    unlock: function () {
      if (!ensureContext()) return;
      resume();
      startRain();
      startMusic();
    },

    setMuted: function (value) {
      muted = !!value;
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.05);
      return muted;
    },

    isMuted: function () { return muted; },

    click: function () {
      if (!ctx) return;
      tone(660, ctx.currentTime, 0.07, 'triangle', 0.18);
    },

    step: function () {
      if (!ctx) return;
      tone(190 + Math.random() * 40, ctx.currentTime, 0.05, 'sine', 0.05);
    },

    pickup: function () {
      if (!ctx) return;
      const t = ctx.currentTime;
      tone(523.25, t, 0.18, 'sine', 0.3);
      tone(783.99, t + 0.09, 0.28, 'sine', 0.3);
    },

    success: function () {
      if (!ctx) return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone(f, t + i * 0.11, 0.5, 'sine', 0.28);
        tone(f * 2, t + i * 0.11, 0.2, 'sine', 0.08);
      });
    },

    fail: function () {
      if (!ctx) return;
      const t = ctx.currentTime;
      tone(220, t, 0.16, 'triangle', 0.2);
      tone(174, t + 0.1, 0.24, 'triangle', 0.18);
    },

    meow: function () {
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.linearRampToValueAtTime(880, t + 0.12);
      osc.frequency.linearRampToValueAtTime(540, t + 0.34);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.05);
      g.gain.linearRampToValueAtTime(0.0001, t + 0.38);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.4);
    },

    thunder: function () {
      if (!ctx) return;
      noiseBurst(ctx.currentTime, 1.6, 220, 0.5);
      noiseBurst(ctx.currentTime + 0.15, 1.1, 120, 0.35);
    },

    lampLit: function () {
      if (!ctx) return;
      const t = ctx.currentTime;
      tone(392, t, 0.4, 'sine', 0.25);
      tone(523.25, t + 0.15, 0.4, 'sine', 0.25);
      tone(659.25, t + 0.3, 0.7, 'sine', 0.3);
      tone(783.99, t + 0.45, 0.9, 'sine', 0.28);
      tone(1046.5, t + 0.6, 1.2, 'sine', 0.22);
    },

    pageTurn: function () {
      if (!ctx) return;
      noiseBurst(ctx.currentTime, 0.18, 3000, 0.12);
    },
  };
})();
