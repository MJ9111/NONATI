/* NONATI — storage.js
 * الحفظ والتحميل من LocalStorage (المؤشرات، المسار، العمر، الطابع الزمني، وضع المربّي، الدفتر).
 */
(function (NP) {
  'use strict';
  const KEY = NP.CONFIG.SAVE_KEY;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.v !== 1 || !data.pet || !data.meta) return null;
      // ترقية بسيطة لحقول ناقصة
      const fresh = NP.Engine.createSave();
      data.meta = Object.assign({}, fresh.meta, data.meta);
      data.pet = Object.assign(NP.Engine.createPet(data.meta.generation), data.pet);
      if (typeof data.lastTick !== 'number') data.lastTick = Date.now();
      return data;
    } catch (e) {
      console.warn('NONATI: تعذّر قراءة الحفظ', e);
      return null;
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      console.warn('NONATI: تعذّر الحفظ', e);
      return false;
    }
  }

  function wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* */ } }

  NP.Storage = { load, save, wipe };
})(window.NP);
