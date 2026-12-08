/* NONATI — audio.js
 * أصوات 8-bit مولّدة برمجياً عبر Web Audio API (بدون ملفات).
 */
(function (NP) {
  'use strict';

  let ctx = null, master = null, muted = false;

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, dur, o = {}) {
    if (muted || !ctx) return;
    const t0 = ctx.currentTime + (o.at || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
    const v = o.vol || 1;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.008);
    g.gain.setValueAtTime(v, t0 + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function seq(notes, step, o = {}) {
    notes.forEach((n, i) => { if (n) tone(n, step * 0.92, Object.assign({}, o, { at: i * step })); });
  }

  const SFX = {
    nav:    () => tone(880, 0.04, { vol: 0.6 }),
    ok:     () => seq([660, 990], 0.06),
    back:   () => seq([660, 440], 0.06),
    tap:    () => tone(1046, 0.05, { type: 'triangle' }),
    eat:    () => seq([330, 0, 300, 0, 330, 0, 300], 0.08, { type: 'triangle' }),
    happy:  () => seq([523, 659, 784, 1047], 0.07),
    sad:    () => seq([392, 349, 330, 262], 0.13, { type: 'triangle' }),
    refuse: () => seq([196, 0, 196], 0.07),
    alert:  () => seq([1319, 0, 1319, 0, 1319], 0.06),
    poop:   () => tone(150, 0.16, { type: 'triangle', slide: 80 }),
    clean:  () => tone(300, 0.6, { type: 'triangle', slide: 1400 }),
    heal:   () => seq([784, 988, 1175, 1568], 0.07, { type: 'triangle' }),
    sleep:  () => seq([523, 392, 330, 262], 0.14, { type: 'triangle' }),
    wake:   () => seq([392, 523, 659, 784], 0.08),
    hatch:  () => seq([523, 659, 784, 1047, 0, 784, 1047, 1319], 0.08),
    evolve: () => seq([392, 523, 659, 784, 659, 784, 1047, 0, 1047, 1319, 1568], 0.085),
    death:  () => seq([523, 494, 466, 440, 415, 392, 370, 349, 0, 262], 0.17, { type: 'triangle' }),
    coin:   () => seq([988, 1319], 0.05),
    hit:    () => tone(180, 0.22, { type: 'sawtooth', slide: 60 }),
    miss:   () => tone(260, 0.18, { slide: 120 }),
    signal: () => tone(1568, 0.14),
    win:    () => seq([523, 659, 784, 1047, 784, 1047], 0.08),
    lose:   () => seq([440, 415, 392, 330], 0.12, { type: 'triangle' })
  };

  NP.Audio = {
    unlock,
    play(name) { try { if (SFX[name]) SFX[name](); } catch (e) { /* تجاهل */ } },
    setMuted(m) { muted = !!m; },
    isMuted() { return muted; }
  };
})(window.NP);
