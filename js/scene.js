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

  /** طبقة الخلفية المشتراة من المتجر (تُرسم خلف المخلوق وفوق السماء) */
  function drawScenery(ctx, pal, bg, period, t) {
    switch (bg) {
      case 'garden': {
        ctx.fillStyle = pal.mid;
        ctx.fillRect(0, GY - 9, W, 1); ctx.fillRect(0, GY - 5, W, 1);
        for (let x = 2; x < W; x += 8) { ctx.fillStyle = pal.mid; ctx.fillRect(x, GY - 11, 2, 11); ctx.fillStyle = pal.dark; ctx.fillRect(x, GY - 11, 2, 1); }
        for (let x = 5; x < W; x += 13) {
          const sway = Math.floor(t + x) % 2;
          ctx.fillStyle = pal.dark; ctx.fillRect(x + sway, GY - 4, 1, 1); ctx.fillRect(x - 1 + sway, GY - 3, 3, 1);
          ctx.fillStyle = pal.mid; ctx.fillRect(x, GY - 2, 1, 2);
        }
        break;
      }
      case 'sea': {
        const hz = GY - 14;
        ctx.fillStyle = pal.mid; ctx.fillRect(0, hz, W, 1);
        for (let y = hz + 2; y < GY; y += 3) {
          const off = Math.floor(t * 3 + y) % 6;
          for (let x = -6 + off; x < W; x += 6) { ctx.fillRect(x, y, 2, 1); ctx.fillStyle = pal.fill; ctx.fillRect(x + 2, y - 1, 1, 1); ctx.fillStyle = pal.mid; }
        }
        S.drawObj(ctx, 'palm', 2, GY - 8, 1, pal);
        break;
      }
      case 'city': {
        const blds = [[0, 18, 9], [10, 26, 8], [19, 14, 10], [30, 22, 7], [38, 30, 9], [48, 17, 8], [57, 24, 10], [68, 20, 12]];
        blds.forEach(([x, h, w], i) => {
          ctx.fillStyle = pal.mid; ctx.fillRect(x, GY - h, w, h);
          for (let wy = GY - h + 2; wy < GY - 2; wy += 3) for (let wx = x + 1; wx < x + w - 1; wx += 3) {
            const lit = period === 'night' ? ((wx * 3 + wy * 7 + i) % 5 !== 0) : ((wx + wy) % 4 === 0);
            ctx.fillStyle = lit ? pal.fill : pal.dark;
            ctx.fillRect(wx, wy, 1, 1);
          }
        });
        break;
      }
      case 'space': {
        ctx.fillStyle = pal.dark;
        for (let i = 0; i < 26; i++) {
          const x = (i * 37) % W, y = (i * 23) % (GY - 8);
          if ((Math.floor(t * 2) + i) % 5) ctx.fillRect(x, y, 1, 1);
        }
        S.drawObj(ctx, 'planet', 6, 6, 1, pal);
        const cx = W - Math.floor((t * 9) % (W + 30));
        ctx.fillStyle = pal.dark; ctx.fillRect(cx, 20, 2, 2);
        ctx.fillStyle = pal.mid; ctx.fillRect(cx + 2, 20, 6, 1); ctx.fillRect(cx + 2, 21, 4, 1);
        break;
      }
    }
  }

  /** أثاث الغرفة في أماكنه الثلاثة */
  function drawRoom(ctx, pal, room) {
    if (!room) return;
    const put = (id, place) => {
      const o = S.OBJ[id]; if (!o) return;
      const w = o[0].length, h = o.length;
      if (place === 'wall') S.drawObj(ctx, id, 34 - Math.floor(w / 2), 6, 1, pal);
      else if (place === 'left') S.drawObj(ctx, id, 1, GY - h, 1, pal);
      else S.drawObj(ctx, id, W - 1 - w, GY - h, 1, pal);
    };
    ['wall', 'left', 'right'].forEach(k => { if (room[k]) put(room[k], k); });
  }

  /** زينة المناسبة الجارية */
  function drawEvent(ctx, pal, ev, t) {
    if (ev === 'ramadan') {
      ctx.fillStyle = pal.mid;
      for (let x = 0; x < 62; x++) ctx.fillRect(x, 1 + Math.round(Math.sin(x / 9) * 1), 1, 1);
      [6, 20, 34, 48].forEach((x, i) => {
        const sw = Math.round(Math.sin(t * 2 + i) * 1);
        S.drawObj(ctx, 'lantern', x + sw, 3, 1, pal);
        if (Math.floor(t * 3 + i) % 3 === 0) { ctx.fillStyle = pal.fill; ctx.fillRect(x + 2 + sw, 6, 1, 1); }
      });
    } else if (ev === 'eidFitr' || ev === 'eidAdha') {
      [[4, 0], [12, 1.3], [58, 2.1]].forEach(([x, ph]) => S.drawObj(ctx, 'balloon', x, 6 + Math.round(Math.sin(t * 1.5 + ph) * 2), 1, pal));
      ctx.fillStyle = pal.dark;
      for (let i = 0; i < 8; i++) { const fx = (i * 23 + Math.floor(t * 6)) % W, fy = (Math.floor(t * 14) + i * 9) % (GY - 6); ctx.fillRect(fx, fy, 1, 1); }
    } else if (ev === 'newYear') {
      [[16, 12, 0], [44, 8, 0.7], [60, 16, 1.4]].forEach(([cx, cy, ph]) => {
        const k = ((t + ph) % 2.1) / 2.1;
        if (k < 0.25) { ctx.fillStyle = pal.mid; ctx.fillRect(cx, cy + Math.round((0.25 - k) * 120), 1, 2); return; }
        const r = Math.round((k - 0.25) * 12);
        ctx.fillStyle = k > 0.8 ? pal.mid : pal.dark;
        for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4; ctx.fillRect(cx + Math.round(Math.cos(ang) * r), cy + Math.round(Math.sin(ang) * r), 1, 1); }
      });
    }
  }

  /** طقس الفصل: ثلج أو بتلات أو أوراق */
  function drawWeather(ctx, pal, t) {
    const season = NP.SEASONS[NP.Engine.seasonOf(Date.now())];
    if (!season || !season.weather) return;
    const n = season.weather === 'snow' ? 14 : 7;
    for (let i = 0; i < n; i++) {
      const sp = season.weather === 'snow' ? 7 : 5;
      const y = ((t * sp + i * 17) % (GY + 4)) - 2;
      const x = (i * 29 + Math.round(Math.sin(t * 1.3 + i) * 3)) % W;
      if (season.weather === 'snow') { ctx.fillStyle = pal.fill; ctx.fillRect(x, y, 1, 1); ctx.fillStyle = pal.mid; ctx.fillRect(x + 1, y, 1, 1); }
      else { ctx.fillStyle = season.weather === 'leaves' ? pal.mid : pal.dark; ctx.fillRect(x, y, 2, 1); ctx.fillRect(x + (Math.floor(t * 3 + i) % 2), y + 1, 1, 1); }
    }
  }

  function drawBackground(ctx, pal, period, t, bg) {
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
    if (bg) drawScenery(ctx, pal, bg, period, t);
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
    drawBackground(ctx, pal, period, t, save.meta.bg);
    const anim = view.anim;
    const hat = save.meta.hat;
    drawRoom(ctx, pal, save.meta.room);
    const ev = NP.Engine.eventOn(Date.now());
    if (ev && !p.asleep) drawEvent(ctx, pal, ev, t);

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
        case 'train':
          mood = k > 0.85 ? 'happy' : 'normal';
          if (anim.skill === 'spd') { x = 4 + Math.round(Math.abs(Math.sin(anim.t * 5)) * 40); flip = Math.cos(anim.t * 5) * Math.sin(anim.t * 5) > 0; }
          else { x = 24; if (anim.skill === 'str') y += Math.floor(anim.t * 4) % 2; }
          break;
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

    // الزائر
    if (p.visitor && !p.asleep) drawVisitor(ctx, p.visitor.kind, pal, t);

    S.drawCreature(ctx, species, x, y, 2, pal, { mood: mood === 'wish' ? 'normal' : mood, t, flip, hat });

    // فقاعة الطلب
    if (p.wish && !p.asleep && !p.sick && !anim) drawWish(ctx, p.wish.kind, pal, x, y, t);
    if (!p.asleep) drawWeather(ctx, pal, t);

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

  function visitorPos(kind, t) {
    if (kind === 'bird') return { x: 58 + Math.round(Math.sin(t * 1.4) * 6), y: 10 + Math.round(Math.sin(t * 3) * 2), w: 10, h: 8 };
    if (kind === 'ghost') return { x: 64, y: 14 + Math.round(Math.sin(t * 2) * 3), w: 9, h: 10 };
    return { x: 60 + Math.round(Math.sin(t * 0.3) * 4), y: GY - 7, w: 12, h: 7 };
  }

  function drawVisitor(ctx, kind, pal, t) {
    const v = visitorPos(kind, t);
    let spr = kind;
    if (kind === 'bird' && Math.floor(t * 4) % 2) spr = 'birdUp';
    S.drawObj(ctx, spr, v.x, v.y, 1, pal, { flip: kind !== 'ghost' });
    if (Math.floor(t * 2) % 2) S.drawObj(ctx, 'excl', v.x + Math.floor(v.w / 2) - 1, v.y - 8, 1, pal, { mono: pal.mid });
  }

  function drawWish(ctx, kind, pal, x, y, t) {
    const w = NP.WISHES[kind]; if (!w) return;
    const bx = x < 30 ? x + 30 : x - 14, by = Math.max(1, y - 4) + (Math.floor(t * 2) % 2);
    ctx.fillStyle = pal.dark; ctx.fillRect(bx, by, 13, 11);
    ctx.fillStyle = pal.fill; ctx.fillRect(bx + 1, by + 1, 11, 9);
    const tx = x < 30 ? bx - 1 : bx + 13;
    ctx.fillStyle = pal.dark; ctx.fillRect(tx, by + 11, 1, 1); ctx.fillRect(x < 30 ? tx - 2 : tx + 2, by + 13, 1, 1);
    const o = S.OBJ[w.icon];
    S.drawObj(ctx, w.icon, bx + Math.floor((13 - o[0].length) / 2), by + Math.floor((11 - o.length) / 2), 1, pal);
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
      case 'train':
        if (anim.skill === 'str') S.drawObj(ctx, 'dumbbell', x + 7, y - 12 + (Math.floor(anim.t * 4) % 2 ? 0 : 4), 2, pal);
        else if (anim.skill === 'int') {
          S.drawObj(ctx, 'book', x + 9, y + 19, 2, pal);
          if (Math.floor(anim.t * 3) % 2) S.drawObj(ctx, 'sparkle', x + 26, y - 2, 1, pal);
        } else {
          ctx.fillStyle = pal.mid;
          const right = Math.cos(anim.t * 5) * Math.sin(anim.t * 5) > 0;
          for (let i = 0; i < 3; i++) ctx.fillRect(x + (right ? -6 : 34), y + 12 + i * 5, 5, 1);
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

  /** مستطيل الزائر لاكتشاف اللمس */
  function visitorBounds(save, t) {
    const p = save.pet;
    if (!p.visitor || p.asleep) return null;
    const v = visitorPos(p.visitor.kind, t);
    return { x: v.x - 4, y: v.y - 6, w: v.w + 8, h: v.h + 10 };
  }

  NP.Scene = { drawMain, drawBackground, paletteFor, periodAt, creatureBounds, visitorBounds };
})(window.NP);
