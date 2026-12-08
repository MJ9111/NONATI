/* NONATI — config.js
 * كل الثوابت القابلة للضبط في مكان واحد: سرعات التراجع، مدد المراحل، الشخصيات، والألوان.
 */
window.NP = window.NP || {};
(function (NP) {
  'use strict';

  const params = new URLSearchParams(location.search);
  // ?speed=60 يجعل الدقيقة الحقيقية = ساعة لعب (مفيد للاختبار)
  const speed = Math.max(1, Math.min(3600, Number(params.get('speed')) || 1));

  NP.CONFIG = {
    SAVE_KEY: 'nonati.save.v1',
    SPEED: speed,
    // ?period=day|sunset|night لتجربة ألوان الشاشة دون انتظار الوقت الحقيقي
    FORCE_PERIOD: ['day', 'sunset', 'night'].includes(params.get('period')) ? params.get('period') : null,
    HATCH_SECONDS: 8,            // ثوانٍ حقيقية حتى تفقس البيضة
    LCD_W: 80,
    LCD_H: 60,
    GROUND_Y: 52,
    // العمر (بساعات اللعب) الذي ينتقل عنده المخلوق من المرحلة الحالية
    STAGE_HOURS: { baby: 1, child: 12, teen: 36 },
    MAX_CATCHUP_HOURS: 24 * 7,   // أقصى غياب يُحسب
    OFFLINE_FACTOR: 0.55,        // التراجع أبطأ أثناء الغياب (عدالة)
    OFFLINE_GRACE_HOURS: 48,     // غياب أقل من هذا لا يمكن أن يقتل المخلوق
    OFFLINE_HEALTH_FLOOR: 15,
    START_COINS: 20,
    SNACK_COST: 5,
    PET_COOLDOWN_MS: 3500,
    // معدلات التغيّر لكل ساعة لعب
    RATES: {
      hunger: 6, hungerSleep: 2,
      happy: 5, happySleep: 1, happyPenalty: 3,
      energy: 5, energyRegen: 12,
      hygiene: 3, hygienePerPoop: 3,
      sickDrain: 5, starveDrain: 4, dirtyDrain: 3, healthRegen: 2
    }
  };

  NP.STAGES = { egg: 'بيضة', baby: 'رضيع', child: 'طفل', teen: 'مراهق', adult: 'بالغ', dead: 'راحل' };

  NP.PATHS = {
    active:   { name: 'مسار النشاط',  icon: '⚡', hint: 'سعادة عالية ولعب كثير' },
    comfy:    { name: 'مسار الرفاهية', icon: '🍰', hint: 'إطعام وراحة ونظافة مثالية' },
    mischief: { name: 'مسار الشقاوة',  icon: '🌀', hint: 'عناية متذبذبة' }
  };

  // كل الشخصيات أصلية. sprite = مفتاح الرسم في sprites.js
  NP.SPECIES = {
    nona:    { name: 'نونا',   stage: 'baby',  path: null,       desc: 'رضيعة فضولية خرجت للتو من البيضة.' },
    piko:    { name: 'بيكو',   stage: 'child', path: null,       desc: 'طفل بأذنين صغيرتين يحب كل شيء.' },
    sprint:  { name: 'سبرنت',  stage: 'teen',  path: 'active',   desc: 'مراهق رياضي لا يتوقف عن القفز.' },
    mochi:   { name: 'موتشي',  stage: 'teen',  path: 'comfy',    desc: 'طريّ كالعجين ويحب القيلولة.' },
    grimmy:  { name: 'غريمي',  stage: 'teen',  path: 'mischief', desc: 'شعر منكوش ومقالب لا تنتهي.' },
    volt:    { name: 'فولت',   stage: 'adult', path: 'active',   elite: false, desc: 'بطل سرعة بذراعين مشحونتين.' },
    star:    { name: 'نجم',    stage: 'adult', path: 'active',   elite: true,  desc: 'بطل الأبطال! يلمع بنجمة فوق رأسه.' },
    pudding: { name: 'بودنغ',  stage: 'adult', path: 'comfy',    elite: false, desc: 'ممتلئ وسعيد ويعانق الجميع.' },
    cloudy:  { name: 'غيمة',   stage: 'adult', path: 'comfy',    elite: true,  desc: 'ناعمة كالسحاب وتطفو بهالة ذهبية.' },
    bomba:   { name: 'بومبا',  stage: 'adult', path: 'mischief', elite: false, desc: 'بقرنين وذيل وضحكة مشاغبة.' },
    zigzag:  { name: 'زِكزاك', stage: 'adult', path: 'mischief', elite: true,  desc: 'مهرّج غريب الأطوار، لا أحد يتوقعه.' }
  };

  NP.DEX_ORDER = ['nona', 'piko', 'sprint', 'mochi', 'grimmy', 'volt', 'star', 'pudding', 'cloudy', 'bomba', 'zigzag'];

  NP.EVOLUTION = {
    teen:  { active: 'sprint', comfy: 'mochi', mischief: 'grimmy' },
    adult: {
      active:   { normal: 'volt',    elite: 'star' },
      comfy:    { normal: 'pudding', elite: 'cloudy' },
      mischief: { normal: 'bomba',   elite: 'zigzag' }
    }
  };

  // ألوان شاشة LCD: bg خلفية، fill حشوة المخلوق، mid ظل، dark الخطوط
  NP.PALETTES = {
    day:       { bg: '#b9d08e', sky: '#cfe0a6', fill: '#e3efc6', mid: '#7f9a5c', dark: '#22301d', glow: 'rgba(200,240,150,.45)' },
    sunset:    { bg: '#e9b48a', sky: '#f3cda4', fill: '#fbe6cf', mid: '#b86e52', dark: '#3b1f1e', glow: 'rgba(255,170,110,.45)' },
    night:     { bg: '#1f2a4a', sky: '#18213c', fill: '#33436e', mid: '#6d80b8', dark: '#dfe7ff', glow: 'rgba(120,150,255,.35)' },
    lightsOff: { bg: '#0c0f1a', sky: '#0a0d16', fill: '#1a2033', mid: '#2e3756', dark: '#7c87ad', glow: 'rgba(60,70,120,.2)' }
  };
})(window.NP);
