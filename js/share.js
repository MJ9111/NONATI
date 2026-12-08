/* NONATI — share.js
 * بطاقة المخلوق: صورة بكسل بالمقاس الكبير (المشهد + الاسم + المعلومات) تُشارك أو تُحفظ.
 */
(function (NP) {
  'use strict';
  const C = NP.CONFIG, S = NP.Sprites, E = NP.Engine;
  const CW = 360, CH = 560;
  const FONT = 'system-ui, -apple-system, "Segoe UI", Tahoma, "Noto Sans Arabic", sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /** يرسم المشهد المصغّر 80×60 مع المخلوق */
  function lcdScene(save) {
    const cv = document.createElement('canvas');
    cv.width = C.LCD_W; cv.height = C.LCD_H;
    const ctx = cv.getContext('2d');
    const period = NP.Scene.periodAt(Date.now());
    const pal = NP.PALETTES[period];
    NP.Scene.drawBackground(ctx, pal, period, 1.3, save.meta.bg);
    const p = save.pet;
    const id = p.stage === 'egg' ? 'egg' : p.species;
    S.drawCreature(ctx, id, 24, C.GROUND_Y - 32, 2, pal, { mood: p.stage === 'dead' ? 'sleep' : 'happy', t: 0.5, hat: save.meta.hat });
    S.drawObj(ctx, 'heart', 60, 18, 1, pal);
    S.drawObj(ctx, 'sparkle', 8, 22, 1, pal);
    return { cv, pal };
  }

  function makeCard(save) {
    const p = save.pet, m = save.meta;
    const cv = document.createElement('canvas');
    cv.width = CW * 2; cv.height = CH * 2;
    const ctx = cv.getContext('2d');
    ctx.scale(2, 2);
    ctx.imageSmoothingEnabled = false;

    // إطار الجهاز
    const g = ctx.createLinearGradient(0, 0, CW, CH);
    g.addColorStop(0, '#fff8ec'); g.addColorStop(1, '#f1d9c4');
    ctx.fillStyle = '#2b2440'; ctx.fillRect(0, 0, CW, CH);
    roundRect(ctx, 10, 10, CW - 20, CH - 20, 34); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#d9b79e'; ctx.stroke();

    ctx.textAlign = 'center'; ctx.direction = 'rtl'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#e4572e'; ctx.font = `900 26px "Courier New", monospace`;
    ctx.fillText('NONATI', CW / 2, 50);
    ctx.fillStyle = '#3a2b2b'; ctx.font = `700 13px ${FONT}`;
    ctx.fillText('نوناتي · بطاقة صديقي', CW / 2, 70);

    // الشاشة
    const { cv: lcd, pal } = lcdScene(save);
    roundRect(ctx, 24, 84, CW - 48, 236, 16); ctx.fillStyle = '#2f3546'; ctx.fill();
    ctx.drawImage(lcd, 36, 96, 288, 216);

    // المعلومات
    const sp = NP.SPECIES[p.species];
    const name = p.stage === 'egg' ? 'بيضة' : (p.name || (sp ? sp.name : '؟'));
    ctx.fillStyle = '#3a2b2b'; ctx.font = `900 30px ${FONT}`;
    ctx.fillText(name + (sp && sp.elite ? ' ★' : ''), CW / 2, 364);
    ctx.font = `600 14px ${FONT}`; ctx.fillStyle = '#6b5555';
    if (sp) ctx.fillText(p.name ? `${sp.name} · ${sp.desc}` : sp.desc, CW / 2, 388);

    const path = p.path ? `${NP.PATHS[p.path].icon} ${NP.PATHS[p.path].name.replace('مسار ', '')}` : '—';
    const trait = p.trait ? `${NP.TRAITS[p.trait].icon} ${NP.TRAITS[p.trait].name}` : '—';
    const rows = [
      ['المرحلة', NP.STAGES[p.stage]], ['المسار', path],
      ['العمر', E.formatAge(p.ageHours)], ['الجيل', String(p.generation)],
      ['الصفة', trait], ['الأوسمة', `🏅 ${NP.Achievements.count(save)}/${NP.ACHIEVEMENTS.length}`]
    ];
    ctx.font = `700 14px ${FONT}`;
    rows.forEach(([k, v], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = col === 0 ? CW - 40 : CW / 2 - 8, y = 420 + row * 30;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#8a7070'; ctx.fillText(k, x, y);
      ctx.fillStyle = '#3a2b2b'; ctx.fillText(v, x - 58, y);
    });

    // تذييل
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.mid; ctx.fillRect(40, 510, CW - 80, 2);
    ctx.fillStyle = '#6b5555'; ctx.font = `700 12px ${FONT}`;
    const found = NP.DEX_ORDER.filter(id => m.dex[id]).length;
    ctx.fillText(`📖 ${found}/${NP.DEX_ORDER.length} شخصية مكتشفة · ربّيته في نوناتي`, CW / 2, 534);
    return cv;
  }

  const toBlob = cv => new Promise(res => cv.toBlob(res, 'image/png'));

  /** يشارك البطاقة عبر قائمة المشاركة في الهاتف، أو يحفظها إن لم تتوفر */
  async function share(save, cv) {
    const blob = await toBlob(cv || makeCard(save));
    const file = new File([blob], 'nonati-card.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'نوناتي', text: 'تعرّف على صديقي في نوناتي! 🐣' });
        return { ok: true, method: 'share' };
      } catch (e) {
        if (e && e.name === 'AbortError') return { ok: false, reason: 'cancel' };
      }
    }
    download(blob);
    return { ok: true, method: 'download' };
  }

  function download(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'nonati-card.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  NP.Share = { makeCard, share, download, toBlob };
})(window.NP);
