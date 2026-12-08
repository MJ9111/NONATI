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
    // ?event=ramadan|eidFitr|eidAdha|newYear لتجربة المناسبات
    FORCE_EVENT: params.get('event') || null,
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
    WISH_HOURS: 2,               // مدة طلب المخلوق (ساعات لعب)
    WISH_CHANCE: 0.22,           // احتمال ظهور طلب في كل ساعة لعب
    VISITOR_HOURS: 0.75,         // مدة بقاء الزائر
    VISITOR_CHANCE: 0.12,
    SEASONAL_CHANCE: 0.03,       // احتمال المرض الموسمي في كل ساعة
    RETIRE_HOURS: 72,            // عمر يمكن عنده للبالغ أن يسلّم بيضة للجيل التالي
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

  // تطورات سرية تفتحها المهارات المدرَّبة (بدل الشكل العادي عند البلوغ)
  Object.assign(NP.SPECIES, {
    golem: { name: 'صخرون', stage: 'adult', path: null, secret: 'str', desc: 'قوي كالجبل، يحمل الصخور كأنها ريش.' },
    sage:  { name: 'حكيم',  stage: 'adult', path: null, secret: 'int', desc: 'نظاراته تلمع كلما خطرت له فكرة.' },
    comet: { name: 'شهاب',  stage: 'adult', path: null, secret: 'spd', desc: 'أسرع من ظلّه، يترك خطوطاً خلفه.' }
  });

  NP.DEX_ORDER = ['nona', 'piko', 'sprint', 'mochi', 'grimmy', 'volt', 'star', 'pudding', 'cloudy', 'bomba', 'zigzag', 'golem', 'sage', 'comet'];

  // ===== المهارات =====
  NP.SKILLS = {
    str: { name: 'القوة',  icon: '💪', train: 'رفع الأثقال', secret: 'golem' },
    int: { name: 'الذكاء', icon: '🧠', train: 'قراءة كتاب', secret: 'sage' },
    spd: { name: 'السرعة', icon: '💨', train: 'الركض',       secret: 'comet' }
  };
  NP.SECRET_SKILL = 60;           // مستوى المهارة الذي يفتح التطور السري
  NP.GAME_SKILL = { direction: 'int', catch: 'spd', reaction: 'spd', memory: 'int', jump: 'str' };

  // ===== المناسبات (تُحسب من التقويم الحقيقي، هجري وميلادي) =====
  NP.EVENTS = {
    ramadan: { name: 'رمضان كريم',   icon: '🌙', hat: 'taqiya',  greet: 'رمضان كريم! زيّنّا الشاشة بالفوانيس 🏮' },
    eidFitr: { name: 'عيد الفطر',     icon: '🎉', hat: 'tarbush', greet: 'عيد فطر سعيد! 🎈 العيدية مضاعفة اليوم' },
    eidAdha: { name: 'عيد الأضحى',    icon: '🐑', hat: 'starhat', greet: 'عيد أضحى مبارك! 🎈 العيدية مضاعفة اليوم' },
    newYear: { name: 'رأس السنة',     icon: '🎆', hat: 'firehat', greet: 'سنة سعيدة! 🎆 ألعاب نارية في السماء' }
  };

  // ===== المكافأة اليومية (تتكرر كل 7 أيام متتالية) =====
  NP.DAILY = [5, 8, 10, 12, 15, 20, 30];
  NP.DAILY_FOOD_DAY = 7;           // اليوم السابع يضيف طعاماً خاصاً

  NP.EVOLUTION = {
    teen:  { active: 'sprint', comfy: 'mochi', mischief: 'grimmy' },
    adult: {
      active:   { normal: 'volt',    elite: 'star' },
      comfy:    { normal: 'pudding', elite: 'cloudy' },
      mischief: { normal: 'bomba',   elite: 'zigzag' }
    }
  };

  // ===== المتجر =====
  // food: يُخزَّن في الحقيبة ويُستخدم من قائمة الإطعام. hat / bg: تُشترى مرة وتُلبس أو تُفعّل.
  NP.SHOP = {
    food: [
      { id: 'cake',  name: 'كعكة',        icon: '🍰', price: 12, sprite: 'cake',  fx: { hunger: 20, happy: 20, health: -1 }, weight: 2, desc: 'السعادة +20 · الشبع +20' },
      { id: 'salad', name: 'سلطة',        icon: '🥗', price: 8,  sprite: 'salad', fx: { hunger: 25, health: 8 },             weight: 0, desc: 'الشبع +25 · الصحة +8' },
      { id: 'juice', name: 'عصير طاقة',   icon: '🧃', price: 10, sprite: 'juice', fx: { energy: 35, happy: 5 },              weight: 0, desc: 'الطاقة +35' },
      { id: 'soup',  name: 'حساء دافئ',   icon: '🍲', price: 14, sprite: 'soup',  fx: { hunger: 20, health: 15 }, cures: true, weight: 1, desc: 'يشفي المرض الموسمي · الصحة +15' }
    ],
    hat: [
      { id: 'party',  name: 'قبعة حفلة',  icon: '🎉', price: 30, desc: 'مخروط ملوّن للاحتفالات' },
      { id: 'beanie', name: 'قبعة صوف',   icon: '🧶', price: 35, desc: 'دافئة في ليالي الشتاء' },
      { id: 'flower', name: 'زهرة',       icon: '🌼', price: 25, desc: 'زهرة صغيرة فوق الرأس' },
      { id: 'bow',    name: 'فيونكة',     icon: '🎀', price: 30, desc: 'أنيقة دائماً' },
      { id: 'tophat', name: 'قبعة رسمية', icon: '🎩', price: 50, desc: 'للمناسبات الكبرى' },
      { id: 'crown',  name: 'تاج',        icon: '👑', price: 90, desc: 'للأبطال فقط' },
      // أزياء محدودة: تظهر في المتجر أثناء مناسبتها فقط، وتبقى لك إلى الأبد بعد شرائها
      { id: 'taqiya',  name: 'طاقية رمضان',    icon: '🌙', price: 25, event: 'ramadan', desc: 'محدودة: رمضان فقط' },
      { id: 'tarbush', name: 'طربوش العيد',    icon: '🎉', price: 25, event: 'eidFitr', desc: 'محدودة: عيد الفطر فقط' },
      { id: 'starhat', name: 'قبعة النجوم',    icon: '⭐', price: 25, event: 'eidAdha', desc: 'محدودة: عيد الأضحى فقط' },
      { id: 'firehat', name: 'قبعة الألعاب النارية', icon: '🎆', price: 25, event: 'newYear', desc: 'محدودة: رأس السنة فقط' }
    ],
    // أثاث الغرفة: لكل قطعة مكان (جدار، يسار، يمين). كل مكان مزيّن يبطئ هبوط السعادة 5%
    decor: [
      { id: 'clock',    name: 'ساعة حائط',   icon: '🕰', price: 30, slot: 'wall',  desc: 'على الجدار' },
      { id: 'window',   name: 'نافذة',        icon: '🪟', price: 35, slot: 'wall',  desc: 'على الجدار' },
      { id: 'painting', name: 'لوحة',         icon: '🖼', price: 40, slot: 'wall',  desc: 'على الجدار' },
      { id: 'plant',    name: 'نبتة',         icon: '🪴', price: 25, slot: 'left',  desc: 'الزاوية اليسرى' },
      { id: 'lamp',     name: 'مصباح',        icon: '💡', price: 30, slot: 'left',  desc: 'الزاوية اليسرى' },
      { id: 'toybox',   name: 'صندوق ألعاب',  icon: '🧸', price: 35, slot: 'right', desc: 'الزاوية اليمنى' },
      { id: 'teddy',    name: 'دبدوب',        icon: '🐻', price: 30, slot: 'right', desc: 'الزاوية اليمنى' },
      { id: 'cushion',  name: 'وسادة نوم',    icon: '🛏', price: 25, slot: 'right', desc: 'الزاوية اليمنى' }
    ],
    bg: [
      { id: 'garden', name: 'حديقة',      icon: '🌷', price: 40, desc: 'أزهار وسياج خشبي' },
      { id: 'sea',    name: 'شاطئ',       icon: '🌊', price: 45, desc: 'أمواج ونخلة' },
      { id: 'city',   name: 'مدينة',      icon: '🏙', price: 50, desc: 'أبراج ونوافذ مضيئة' },
      { id: 'space',  name: 'فضاء',       icon: '🪐', price: 70, desc: 'كواكب ومذنّب' }
    ]
  };

  // ===== الوراثة: صفة ينقلها المخلوق إلى الجيل التالي حسب مساره =====
  NP.TRAITS = {
    swift:  { name: 'رشيق',   icon: '🏃', desc: 'الطاقة تنفد أبطأ بـ 20%' },
    calm:   { name: 'هادئ',   icon: '🍃', desc: 'الجوع أبطأ بـ 20%' },
    tough:  { name: 'صلب',    icon: '🛡', desc: 'خطر المرض أقل بـ 35%' },
    lucky:  { name: 'محظوظ',  icon: '🍀', desc: 'عملات إضافية 25% من الألعاب' },
    cheery: { name: 'مرِح',   icon: '☀', desc: 'السعادة تنخفض أبطأ بـ 20%' }
  };
  NP.PATH_TRAIT = { active: 'swift', comfy: 'calm', mischief: 'tough' };

  // ===== الأمراض الموسمية حسب شهر السنة الحقيقي =====
  NP.SEASONS = {
    winter: { months: [11, 0, 1], illness: 'زكام الشتاء',      icon: '🤧', weather: 'snow' },
    spring: { months: [2, 3, 4],  illness: 'حساسية الربيع',    icon: '🌸', weather: 'petals' },
    summer: { months: [5, 6, 7],  illness: 'ضربة شمس',         icon: '🥵', weather: null },
    autumn: { months: [8, 9, 10], illness: 'إنفلونزا الخريف',  icon: '🍂', weather: 'leaves' }
  };

  // ===== طلبات المخلوق =====
  NP.WISHES = {
    meal:  { text: 'يشتهي وجبة 🍙',          icon: 'meal' },
    snack: { text: 'يريد حلوى 🍬',           icon: 'candy' },
    play:  { text: 'يريد أن يلعب 🎮',        icon: 'ball' },
    pet:   { text: 'يريد مداعبة 💛',          icon: 'heart' },
    cake:  { text: 'يحلم بكعكة من المتجر 🍰', icon: 'cake' },
    clean: { text: 'يريد حمّاماً 🫧',         icon: 'bubble' }
  };

  // ===== الزوّار =====
  NP.VISITORS = {
    bird:  { name: 'سنونو ساعي البريد', gift: 'coins', desc: 'أحضر لك رسالة فيها عملات!' },
    snail: { name: 'الحلزون بطّوط',     gift: 'food',  desc: 'ترك لك طعاماً من حديقته.' },
    ghost: { name: 'الشبح اللطيف بوّو',  gift: 'happy', desc: 'لعب معه الغمّيضة فضحك كثيراً.' }
  };

  // ===== الأوسمة =====
  NP.ACHIEVEMENTS = [
    { id: 'hatch',     icon: '🐣', name: 'أول فقس',        desc: 'افقس أول بيضة',                 coins: 5 },
    { id: 'teen',      icon: '🌱', name: 'يكبر بسرعة',     desc: 'وصول مخلوق إلى المراهقة',        coins: 10 },
    { id: 'adult',     icon: '🌳', name: 'بالغ أخيراً',     desc: 'وصول مخلوق إلى البلوغ',          coins: 20 },
    { id: 'elite',     icon: '★',  name: 'الشكل النادر',    desc: 'اكتشف شخصية نادرة',             coins: 40 },
    { id: 'dexAll',    icon: '📖', name: 'الدفتر الكامل',   desc: 'اكتشف كل الشخصيات',             coins: 100 },
    { id: 'games10',   icon: '🎮', name: 'لاعب متحمّس',     desc: 'العب 10 ألعاب',                  coins: 10 },
    { id: 'games50',   icon: '🕹', name: 'محترف الألعاب',    desc: 'العب 50 لعبة',                   coins: 30 },
    { id: 'allGames',  icon: '🎲', name: 'جرّب كل شيء',     desc: 'العب كل الألعاب الخمس',          coins: 15 },
    { id: 'memory',    icon: '🧠', name: 'ذاكرة فولاذية',   desc: 'أنهِ لعبة الذاكرة بـ 10 محاولات أو أقل', coins: 20 },
    { id: 'jumper',    icon: '🦘', name: 'قفّاز ماهر',      desc: 'اقفز فوق 15 عقبة في لعبة واحدة',  coins: 20 },
    { id: 'rich',      icon: '🪙', name: 'كنز صغير',        desc: 'اجمع 150 عملة في وقت واحد',      coins: 0 },
    { id: 'shopper',   icon: '🛍', name: 'أول مشترياتك',    desc: 'اشترِ أي شيء من المتجر',          coins: 5 },
    { id: 'fashion',   icon: '🎩', name: 'خزانة أنيقة',     desc: 'امتلك 3 قبعات',                  coins: 20 },
    { id: 'wishes5',   icon: '💭', name: 'قارئ الأفكار',    desc: 'حقّق 5 طلبات لصديقك',            coins: 20 },
    { id: 'visitor',   icon: '👋', name: 'مضياف',           desc: 'رحّب بزائر',                     coins: 10 },
    { id: 'seasonal',  icon: '🤧', name: 'طبيب المواسم',     desc: 'اشفِ مرضاً موسمياً',              coins: 15 },
    { id: 'gen3',      icon: '🌳', name: 'سلالة عريقة',     desc: 'ربِّ ثلاثة أجيال',               coins: 25 },
    { id: 'share',     icon: '📸', name: 'نجم المشاركة',    desc: 'شارك بطاقة مخلوقك',              coins: 10 },
    { id: 'named',     icon: '✏', name: 'اسم على مسمّى',    desc: 'سمِّ صديقك',                     coins: 5 },
    { id: 'trainer',   icon: '🏋', name: 'مدرّب',            desc: 'ارفع أي مهارة إلى 50',            coins: 15 },
    { id: 'secret',    icon: '🔮', name: 'التطور السري',     desc: 'اكتشف شخصية سرية',               coins: 50 },
    { id: 'decorator', icon: '🛋', name: 'مصمّم ديكور',      desc: 'زيّن الأماكن الثلاثة في الغرفة',  coins: 20 },
    { id: 'streak7',   icon: '📅', name: 'أسبوع كامل',       desc: 'ادخل 7 أيام متتالية',             coins: 25 },
    { id: 'eventHat',  icon: '🎁', name: 'زيّ المناسبة',      desc: 'اشترِ زياً محدوداً',              coins: 10 },
    { id: 'backup',    icon: '💾', name: 'في أمان',          desc: 'صدّر نسخة احتياطية',              coins: 5 }
  ];

  // ألوان شاشة LCD: bg خلفية، fill حشوة المخلوق، mid ظل، dark الخطوط
  NP.PALETTES = {
    day:       { bg: '#b9d08e', sky: '#cfe0a6', fill: '#e3efc6', mid: '#7f9a5c', dark: '#22301d', glow: 'rgba(200,240,150,.45)' },
    sunset:    { bg: '#e9b48a', sky: '#f3cda4', fill: '#fbe6cf', mid: '#b86e52', dark: '#3b1f1e', glow: 'rgba(255,170,110,.45)' },
    night:     { bg: '#1f2a4a', sky: '#18213c', fill: '#33436e', mid: '#6d80b8', dark: '#dfe7ff', glow: 'rgba(120,150,255,.35)' },
    lightsOff: { bg: '#0c0f1a', sky: '#0a0d16', fill: '#1a2033', mid: '#2e3756', dark: '#7c87ad', glow: 'rgba(60,70,120,.2)' }
  };
})(window.NP);
