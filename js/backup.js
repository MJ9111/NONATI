/* NONATI — backup.js
 * النسخ الاحتياطي: تصدير الحفظ كملف JSON واستيراده على جهاز آخر.
 */
(function (NP) {
  'use strict';
  const FORMAT = 'nonati-backup';

  function stamp() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /** ينزّل ملف النسخة الاحتياطية */
  function exportSave(save) {
    save.meta.exported = (save.meta.exported || 0) + 1;
    const data = { format: FORMAT, version: 1, exportedAt: new Date().toISOString(), save };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `nonati-backup-${stamp()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /** يتحقق من ملف ويعيد الحفظ الذي فيه، أو يرمي خطأً بالعربية */
  function parse(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new Error('الملف ليس نسخة احتياطية صالحة'); }
    const save = data && data.format === FORMAT ? data.save : data;
    if (!save || save.v !== 1 || !save.pet || !save.meta || typeof save.meta.generation !== 'number') {
      throw new Error('الملف ليس نسخة احتياطية من نوناتي');
    }
    return { save, exportedAt: data.exportedAt || null };
  }

  /** يفتح نافذة اختيار ملف ويعيد محتواه بعد التحقق */
  function pickFile() {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file'; input.accept = '.json,application/json';
      input.style.display = 'none';
      input.addEventListener('change', () => {
        const f = input.files && input.files[0];
        input.remove();
        if (!f) return reject(new Error('cancel'));
        if (f.size > 2 * 1024 * 1024) return reject(new Error('الملف كبير جداً'));
        f.text().then(t => { try { resolve(parse(t)); } catch (e) { reject(e); } }, reject);
      });
      document.body.appendChild(input);
      input.click();
    });
  }

  /** يستبدل الحفظ الحالي ويعيد تحميل اللعبة */
  function apply(app, save) {
    save.lastTick = Date.now();
    app.save = save;
    NP.Storage.save(save);
    location.reload();
  }

  NP.Backup = { exportSave, parse, pickFile, apply };
})(window.NP);
