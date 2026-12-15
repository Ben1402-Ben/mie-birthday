/* Original generative "music box + piano" waltz, synthesized live with Web Audio.
 * No audio files and no copyrighted melody — just a gentle, nostalgic tune
 * in the spirit of hand-drawn anime films. */
(function () {
  const BPM = 78;
  const BEAT = 60 / BPM;

  // Chords: [bass, [chord tones]] (MIDI numbers). One chord per 3/4 bar.
  const CHORDS = [
    [41, [57, 60, 64]], // Fmaj7
    [43, [59, 62, 67]], // G
    [40, [55, 59, 62]], // Em7
    [45, [57, 60, 64]], // Am
    [38, [53, 57, 60]], // Dm7
    [43, [53, 59, 62]], // G7
    [48, [52, 55, 59]], // Cmaj7
    [48, [52, 55, 60]], // C
  ];
  // Melody: per bar, list of [midi, beats]
  const MELODY = [
    [[69, 1], [72, 1], [76, 1]],
    [[74, 2], [71, 1]],
    [[71, 1], [74, 1], [79, 1]],
    [[76, 3]],
    [[77, 1], [76, 1], [74, 1]],
    [[74, 1.5], [72, 0.5], [71, 1]],
    [[72, 1], [71, 1], [67, 1]],
    [[72, 3]],
    [[81, 1], [79, 1], [76, 1]],
    [[79, 2], [74, 1]],
    [[76, 1], [79, 1], [83, 1]],
    [[81, 2], [76, 1]],
    [[77, 1], [81, 1], [84, 1]],
    [[83, 1.5], [81, 0.5], [79, 1]],
    [[76, 1], [74, 1], [71, 1]],
    [[72, 3]],
  ];

  let ctx, master, dry, wet, playing = false, muted = false;
  let nextBarTime = 0, bar = 0, timer = null;

  const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function makeReverb() {
    const len = ctx.sampleRate * 3.2;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    const conv = ctx.createConvolver();
    conv.buffer = buf;
    return conv;
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 5200;
    master.connect(lp).connect(ctx.destination);
    dry = ctx.createGain(); dry.gain.value = 0.75; dry.connect(master);
    const rev = makeReverb();
    wet = ctx.createGain(); wet.gain.value = 0.55;
    rev.connect(wet).connect(master);
    dry.rev = rev;
  }

  // Soft piano-ish voice: triangle + sine harmonics with a natural decay
  function note(m, t, dur, vel, bright = 0) {
    const out = ctx.createGain();
    out.connect(dry); out.connect(dry.rev);
    const f = freq(m);
    const partials = [[1, 'triangle', 1], [2, 'sine', 0.28 + bright * 0.25], [3, 'sine', 0.08 + bright * 0.12]];
    const decay = Math.min(3.2, dur + 1.6);
    for (const [mult, type, g] of partials) {
      const o = ctx.createOscillator();
      const gn = ctx.createGain();
      o.type = type; o.frequency.value = f * mult;
      o.detune.value = (Math.random() - 0.5) * 6;
      gn.gain.setValueAtTime(0, t);
      gn.gain.linearRampToValueAtTime(vel * g, t + 0.008);
      gn.gain.exponentialRampToValueAtTime(vel * g * 0.35, t + 0.25);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(gn).connect(out);
      o.start(t); o.stop(t + decay + 0.05);
    }
  }

  function scheduleBar(t, i) {
    const [bass, chord] = CHORDS[i % 8];
    // left hand waltz: bass on 1, chord on 2 & 3
    note(bass, t, BEAT * 2.5, 0.16);
    note(bass + 12, t + BEAT * 0.02, BEAT * 2.5, 0.05);
    for (const b of [1, 2]) chord.forEach((m, k) => note(m, t + b * BEAT + k * 0.012, BEAT * 0.9, 0.045));
    // right hand melody
    let off = 0;
    for (const [m, beats] of MELODY[i % 16]) {
      note(m, t + off * BEAT, beats * BEAT, 0.13, 0.4);
      // music-box sparkle an octave up, on the second time round
      if (i % 32 >= 16 && Math.random() < 0.55) note(m + 12, t + off * BEAT + 0.01, beats * BEAT, 0.035, 1);
      off += beats;
    }
  }

  function tick() {
    while (nextBarTime < ctx.currentTime + 0.6) {
      scheduleBar(nextBarTime, bar);
      nextBarTime += BEAT * 3;
      bar++;
    }
  }

  function fadeTo(v, s = 1.5) {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(v, now + s);
  }

  const Music = {
    start() {
      if (playing) return;
      if (!ctx) init();
      ctx.resume();
      playing = true;
      nextBarTime = ctx.currentTime + 0.15;
      timer = setInterval(tick, 120);
      tick();
      if (!muted) fadeTo(0.9, 2.5);
    },
    toggle() {
      if (!ctx) return false;
      muted = !muted;
      fadeTo(muted ? 0 : 0.9, 0.8);
      return !muted;
    },
    get muted() { return muted; },
  };

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !playing) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  window.Music = Music;
})();
