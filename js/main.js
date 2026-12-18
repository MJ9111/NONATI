/* NONATI — main.js
 * نقطة البداية: تحميل الحفظ، حساب وقت الغياب، حلقة الرسم والمنطق، والحفظ الدوري.
 */
(function (NP) {
  'use strict';
  const E = NP.Engine;
  const OFFLINE_GAP_MS = 2 * 60 * 1000;   // فجوة أكبر من دقيقتين تُعامل كغياب
  const WELCOME_MIN_MS = 10 * 60 * 1000;  // نعرض ملخص العودة بعد غياب 10 دقائق فأكثر

  const app = {
    save: NP.Storage.load() || E.createSave(),
    persist() {
      if (NP.UI.app) NP.UI.checkAchievements();
      NP.Storage.save(this.save);
    }
  };
  NP.app = app;

  const clone = o => JSON.parse(JSON.stringify(o));

  /** يُحدّث المحرك بالوقت المنقضي منذ آخر تحديث */
  function syncTime(isStartup) {
    const save = app.save, now = Date.now();
    const gap = now - save.lastTick;
    if (gap <= 0) { save.lastTick = now; return; }
    const offline = gap > OFFLINE_GAP_MS;
    const before = clone(save.pet);
    const events = E.update(save, gap, { offline, startTime: save.lastTick });
    save.lastTick = now;
    if (offline) {
      NP.Storage.save(save);
      const alive = save.pet.stage !== 'dead' && save.pet.stage !== 'egg' && before.stage !== 'egg';
      NP.UI.onEvents(events, { quiet: true });
      if (alive && !save.sitter && gap >= WELCOME_MIN_MS) {
        NP.UI.popToMain();
        NP.UI.showWelcome((gap / 3600000) * NP.CONFIG.SPEED, before, save.pet);
      } else if (save.sitter && gap >= WELCOME_MIN_MS && !isStartup) {
        NP.UI.toast('المربّي اعتنى به أثناء غيابك ⏸');
      }
    } else if (events.length) {
      NP.UI.onEvents(events);
    }
  }

  function boot() {
    NP.Audio.setMuted(app.save.meta.muted);
    NP.UI.init(app);
    syncTime(true);
    app.persist(); // يفحص الأوسمة المستحقة من الحفظ القديم
    NP.UI.checkDaily();
    if (app.save.sitter) setTimeout(() => NP.UI.toast('وضع المربّي مفعّل ⏸ — أوقفه من أيقونة المربّي'), 600);

    let last = performance.now(), logicAcc = 0, saveAcc = 0;
    const t0 = last;
    function loop(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      logicAcc += dt; saveAcc += dt;
      if (logicAcc >= 0.5) { logicAcc = 0; syncTime(false); }
      if (saveAcc >= 10) { saveAcc = 0; app.persist(); }
      NP.UI.frame(dt, (now - t0) / 1000);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { app.persist(); NP.Notify.schedule(app.save); }
      else { NP.Notify.resume(app.save); syncTime(false); NP.UI.checkDaily(); }
    });
    window.addEventListener('pagehide', () => { app.persist(); NP.Notify.schedule(app.save); });

    NP.Store.init();

    if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !NP.Store.available()) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* غير متاح في هذه البيئة */ });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.NP);
