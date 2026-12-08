/* NONATI — scene.js
 * رسم شاشة LCD: الخلفية حسب وقت اليوم الحقيقي، المخلوق، الفضلات، والمؤثرات.
 */
(function (NP) {
  'use strict';
  const C = NP.CONFIG, S = NP.Sprites;
  const W = C.LCD_W, H = C.LCD_H, GY = C.GROUND_Y;

  function periodAt(ts) {
    if (C.FORCE_PERIOD) return C.FORCE_PERIOD;
    const d = new Date(ts);
    const h = d.getHours() + d.getMinutes() / 60;
    if (h >= 6.5 && h < 17) return 'day';
    if ((h >= 17 && h < 19.5) || (h >= 5 && h < 6.5)) return 'sunset';
    return 'night';
  }

  function paletteFor(save, ts) {
    if (save.pet.asleep && save.pet.stage !== 'dead') return { pal: NP.PALETTES.lightsOff, period: 'lightsOff' };
    const period = periodAt(ts);
    return { pal: NP.PALETTES[period], period };
  }

  // نجوم ثابتة الموضع
  const STARS = [[6, 5], [14, 11], [23, 4], [31, 9], [40, 3], [47, 12], [55, 6], [12, 20], [36, 17], [52, 21], [4, 15], [60, 14]];

  function drawBackground(ctx, pal, period, t) {
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    // تدرّج سماء بتنقيط (dithering)
    ctx.fillStyle = pal.sky;
    for (let y = 0; y < 26; y++) {
      const density = 1 - y / 26;
      for (let x = (y % 2); x < W; x += 2) {
        if (((x * 7 + y * 13) % 10) / 10 < density) ctx.fillRect(x, y, 1, 1);
      }
    }
    if (period === 'day') {
      S.drawObj(ctx, 'sun', 68, 4, 1, pal);
      const ray = Math.floor(t * 2) % 2;
      ctx.fillStyle = pal.mid;
      [[71, 1 - ray], [71, 12 + ray], [65 - ray, 7], [76 + ray, 7]].forEach(([x, y]) => ctx.fillRect(x, y, 1, 1));
      // غيمة متحركة
      const cx = Math.floor((t * 2) % (W + 20)) - 14;
      ctx.fillStyle = pal.fill;
      ctx.fillRect(cx, 9, 10, 2); ctx.fillRect(cx + 2, 7, 5, 2);
    } else if (period === 'sunset') {
      // شمس تغرب عند الأفق مع خطوط
      ctx.fillStyle = pal.mid;
      for (let r = 0; r < 9; r++) {
        const w = Math.round(Math.sqrt(81 - r * r) * 2);
        if (r % 3 === 2) continue;
        ctx.fillRect(66 - w / 2, GY - 1 - r, w, 1);
      }
      ctx.fillStyle = pal.fill;
      for (let i = 0; i < 3; i++) ctx.fillRect(4 + i * 9, 10 + i * 3, 14, 1);
    } else if (period === 'night') {
      S.drawObj(ctx, 'moon', 67, 4, 1, pal);
      STARS.forEach(([x, y], i) => {
        const on = (Math.floor(t * 1.5 + i * 0.7) % 4) !== 0;
        ctx.fillStyle = on ? pal.dark : pal.mid;
        ctx.fillRect(x, y, 1, 1);
      });
    }
    // الأرض
    ctx.fillStyle = pal.mid;
    ctx.fillRect(0, GY, W, 1);
    ctx.fillStyle = pal.dark;
    for (let x = 1; x < W; x += 6) ctx.fillRect(x, GY + 2 + (x % 4 === 1 ? 1 : 0), 2, 1);
    for (let x = 4; x < W; x += 11) { ctx.fillRect(x, GY - 1, 1, 1); ctx.fillRect(x + 2, GY - 1, 1, 1); ctx.fillRect(x + 1, GY - 2, 1, 1); }
  }

  /**
   * يرسم المشهد الرئيسي.
   * view: { x, dir, anim, t } حالة العرض التي تملكها الواجهة
   */
  function drawMain(ctx, save, view, t) {
    const p = save.pet;
    const { pal, period } = paletteFor(save, Date.now());
    drawBackground(ctx, pal, period, t);
    const anim = view.anim;

    // البيضة
    if (p.stage === 'egg') {
      const prog = p.hatchProgress / C.HATCH_SECONDS;
      const shake = prog > 0.3 ? Math.round(Math.sin(t * (10 + prog * 30)) * (prog > 0.7 ? 2 : 1)) : 0;
      const ex = 24 + shake, ey = GY - 28;
      S.drawCreature(ctx, 'egg', ex, ey, 2, pal);
      if (prog > 0.55) S.drawObj(ctx, 'crack', ex + 12, ey + 12, 2, pal);
      if (prog > 0.8) S.drawObj(ctx, 'crack', ex + 18, ey + 18, 1, pal);
      return pal;
    }

    // الموت
    if (p.stage === 'dead') {
      S.drawCreature(ctx, 'grave', 24, GY - 32 + 4, 2, pal);
      const gy = 6 + Math.round(Math.sin(t * 2) * 2);
      S.drawCreature(ctx, p.species, 56, gy, 1, pal, { mood: 'sleep', t, silhouette: true, silColor: pal.mid });
      return pal;
    }

    let mood = NP.Engine.moodOf(p);
    let species = p.species;
    let x = Math.round(view.x), flip = view.dir > 0;
    let y = GY - 32 + ((Math.floor(t * 2) % 2) && !p.asleep ? -1 : 0);
    if (p.asleep) { x = 24; y = GY - 32; }

    if (anim) {
      const k = anim.t / anim.dur;
      switch (anim.type) {
        case 'eat': mood = 'eat'; break;
        case 'hearts': case 'happy': mood = 'happy'; break;
        case 'refuse': mood = 'refuse'; flip = Math.floor(anim.t * 8) % 2 === 0; break;
        case 'heal': mood = k < 0.5 ? 'sick' : 'happy'; break;
        case 'evolve':
          species = (Math.floor(anim.t * (6 + k * 14)) % 2 === 0) ? anim.from : anim.to;
          if (k > 0.85) species = anim.to;
          mood = 'happy';
          x = 24; y = GY - 32;
          break;
        case 'hatch': mood = 'happy'; x = 24; break;
      }
    }

    // الفضلات
    const poopCount = anim && anim.type === 'clean' ? anim.poops : p.poops;
    for (let i = 0; i < poopCount; i++) {
      const px = 74 - i * 7, py = GY - 5;
      if (anim && anim.type === 'clean' && px > W - (anim.t / anim.dur) * (W + 10)) continue;
      S.drawObj(ctx, 'poop', px, py, 1, pal);
      if (Math.floor(t * 2 + i) % 2) { ctx.fillStyle = pal.mid; ctx.fillRect(px + 1, py - 3, 1, 1); ctx.fillRect(px + 3, py - 4, 1, 1); }
    }

    S.drawCreature(ctx, species, x, y, 2, pal, { mood, t, flip });

    // مؤثرات فوق المخلوق
    if (p.asleep) {
      const zt = (t * 0.8) % 1;
      S.drawObj(ctx, 'zz', 50 + Math.round(zt * 6), 18 - Math.round(zt * 10), 1, pal);
      S.drawObj(ctx, 'zz', 58, 8, 1, pal, { mono: pal.mid });
    }
    if (p.sick && !p.asleep && Math.floor(t * 2) % 2 === 0) S.drawObj(ctx, 'skull', x + 30, y - 2, 1, pal);

    if (anim) drawAnimFx(ctx, anim, pal, x, y, t);

    // تنبيه
    if (NP.Engine.needsAttention(p) && !anim && Math.floor(t * 2) % 2 === 0) S.drawObj(ctx, 'excl', 2, 2, 1, pal);
    return pal;
  }

  function drawAnimFx(ctx, anim, pal, x, y, t) {
    const k = anim.t / anim.dur;
    switch (anim.type) {
      case 'eat': {
        const item = anim.item || 'meal';
        const bites = Math.min(3, Math.floor(k * 4));
        const fx = x < 20 ? x + 33 : x - 9, fy = y + 18;
        ctx.save();
        ctx.beginPath(); ctx.rect(fx, fy, 7 - bites * 2, 8); ctx.clip();
        S.drawObj(ctx, item, fx, fy, 1, pal);
        ctx.restore();
        break;
      }
      case 'hearts':
        for (let i = 0; i < 3; i++) {
          const hk = (k + i * 0.3) % 1;
          S.drawObj(ctx, 'heart', x + 4 + i * 10, y - 2 - Math.round(hk * 14), 1, pal);
        }
        break;
      case 'clean': {
        const wx = Math.round(W - k * (W + 10));
        ctx.fillStyle = pal.dark;
        for (let yy = 0; yy < GY; yy += 2) ctx.fillRect(wx + ((yy / 2) % 2), yy, 1, 1);
        ctx.fillStyle = pal.mid;
        for (let i = 0; i < 5; i++) ctx.fillRect(wx + 3 + ((i * 7 + Math.floor(t * 10)) % 6), 10 + i * 9, 2, 2);
        break;
      }
      case 'heal': {
        const py = Math.round(4 + k * 14);
        if (k < 0.5) S.drawObj(ctx, 'pill', x + 13, py, 1, pal);
        else S.drawObj(ctx, 'sparkle', x + 30, y, 1, pal);
        break;
      }
      case 'evolve':
      case 'hatch':
        if (Math.floor(t * 8) % 2) {
          S.drawObj(ctx, 'sparkle', x - 6, y + 4, 1, pal);
          S.drawObj(ctx, 'sparkle', x + 33, y + 10, 1, pal);
          S.drawObj(ctx, 'sparkle', x + 14, y - 6, 1, pal);
        }
        break;
      case 'refuse':
        ctx.fillStyle = pal.dark;
        ctx.fillRect(x - 4, y + 4, 2, 1); ctx.fillRect(x + 34, y + 4, 2, 1);
        break;
    }
  }

  /** مستطيل المخلوق لاكتشاف اللمس */
  function creatureBounds(save, view) {
    const p = save.pet;
    const x = p.asleep || p.stage === 'egg' ? 24 : view.x;
    return { x: x - 3, y: GY - 36, w: 38, h: 38 };
  }

  NP.Scene = { drawMain, drawBackground, paletteFor, periodAt, creatureBounds };
})(window.NP);
