/* NONATI — notify.js
 * تنبيهات الهاتف: إشعار فوري حين يحدث شيء والتطبيق في الخلفية،
 * وإشعارات مجدولة متوقَّعة (الجوع، الاتساخ، الملل) تُسلَّم من الصفحة أو من عامل الخدمة.
 * ملاحظة: دون خادم Push لا يمكن ضمان الوصول بعد إغلاق التطبيق تماماً؛ نستخدم أفضل ما يتيحه المتصفح.
 */
(function (NP) {
  'use strict';
  const C = NP.CONFIG;
  const ICON = 'icons/icon-192.png';
  let timers = [];

  const supported = () => 'Notification' in window;
  const permitted = () => supported() && Notification.permission === 'granted';
  const enabled = save => !!save.meta.notify && permitted();

  async function show(title, body, tag) {
    if (!permitted()) return;
    const opts = { body, icon: ICON, badge: ICON, tag: tag || 'nonati', renotify: true, lang: 'ar', dir: 'rtl' };
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) { await reg.showNotification(title, opts); return; }
      }
      new Notification(title, opts);
    } catch (e) { /* بعض المتصفحات تمنع الإشعار من الصفحة */ }
  }

  async function enable(save) {
    if (!supported()) return { ok: false, reason: 'unsupported' };
    let perm = Notification.permission;
    if (perm === 'default') perm = await Notification.requestPermission();
    if (perm !== 'granted') return { ok: false, reason: 'denied' };
    save.meta.notify = true;
    // مزامنة دورية في الخلفية (كروم أندرويد للتطبيق المثبّت)
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg.periodicSync) await reg.periodicSync.register('nonati-check', { minInterval: 30 * 60 * 1000 });
    } catch (e) { /* غير متاح */ }
    return { ok: true };
  }

  function disable(save) {
    save.meta.notify = false;
    cancel();
    postSchedule([]);
  }

  const name = save => save.pet.name || (NP.SPECIES[save.pet.species] || { name: 'صديقك' }).name;

  /** إشعار فوري لأحداث المحرك عندما تكون الصفحة مخفية */
  function onEvents(save, events) {
    if (!enabled(save) || !document.hidden) return;
    const n = name(save);
    events.forEach(ev => {
      if (ev.type === 'sick') show(`${n} مريض 🤒`, ev.seasonal ? `أصابه ${NP.SEASONS[ev.seasonal].illness}. أعطه الدواء أو حساءً دافئاً.` : 'يحتاج إلى دواء.', 'sick');
      else if (ev.type === 'alert' && ev.stat === 'hunger') show(`${n} جائع 🍙`, 'حان وقت الطعام!', 'hunger');
      else if (ev.type === 'alert' && ev.stat === 'hygiene') show(`${n} يحتاج تنظيفاً 🫧`, 'المكان متّسخ.', 'hygiene');
      else if (ev.type === 'death') show('وداعاً 🕊', `رحل ${n}…`, 'death');
      else if (ev.type === 'evolve') show('تطوّر! ✨', `أصبح ${(NP.SPECIES[ev.to] || {}).name || ''}`, 'evolve');
    });
  }

  /** يتوقع متى سيحتاج المخلوق إلى عناية أثناء الغياب */
  function predict(save) {
    const p = save.pet, s = p.stats, R = C.RATES, f = C.OFFLINE_FACTOR;
    if (save.sitter || p.stage === 'egg' || p.stage === 'dead') return [];
    const n = name(save), out = [];
    const toMs = h => (h * 3600000) / C.SPEED;
    const add = (hours, title, body, tag) => { if (hours > 0) out.push({ at: Date.now() + toMs(hours), title, body, tag }); };
    const fh = p.trait === 'calm' ? 0.8 : 1, fp = p.trait === 'cheery' ? 0.8 : 1;
    add((s.hunger - 25) / (R.hunger * f * fh), `${n} جائع 🍙`, 'حان وقت الطعام!', 'hunger');
    add((s.hygiene - 25) / ((R.hygiene + R.hygienePerPoop * Math.max(1, p.poops)) * f), `${n} يحتاج تنظيفاً 🫧`, 'المكان متّسخ.', 'hygiene');
    add((s.happy - 20) / (R.happy * f * fp), `${n} يشعر بالملل 😢`, 'تعال العب معه قليلاً.', 'happy');
    if (p.sick) out.push({ at: Date.now() + 20 * 60000, title: `${n} ما زال مريضاً 🤒`, body: 'لا تنسَ الدواء.', tag: 'sick' });
    return out.sort((a, b) => a.at - b.at);
  }

  function postSchedule(list) {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return;
    navigator.serviceWorker.controller.postMessage({ type: 'schedule', list });
  }

  /** عند إخفاء الصفحة: جدولة الإشعارات المتوقعة */
  function schedule(save) {
    cancel();
    if (!enabled(save)) return;
    const list = predict(save);
    list.forEach(n => {
      const ms = n.at - Date.now();
      if (ms < 2 ** 31 - 1) timers.push(setTimeout(() => show(n.title, n.body, n.tag), ms));
    });
    postSchedule(list);
  }

  /** عند العودة: إلغاء ما لم يُرسل */
  function cancel() {
    timers.forEach(clearTimeout); timers = [];
  }

  function resume(save) { cancel(); if (enabled(save)) postSchedule([]); }

  NP.Notify = { supported, permitted, enabled, enable, disable, onEvents, schedule, resume, show, predict };
})(window.NP);
