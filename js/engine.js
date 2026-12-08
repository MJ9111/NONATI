/* NONATI — engine.js
 * منطق اللعبة الخالص: المؤشرات، الوقت، المرض، الموت، التطور، والأفعال.
 * لا يلمس DOM ولا الرسم. كل دالة تعيد قائمة أحداث (events) تعرضها الواجهة.
 */
(function (NP) {
  'use strict';
  const C = NP.CONFIG;
  const STAT_KEYS = ['hunger', 'happy', 'hygiene', 'energy', 'health'];
  const clamp = v => Math.max(0, Math.min(100, v));

  function newCare() {
    return { samples: 0, sumHappy: 0, sumCare: 0, games: 0, careActions: 0, mistakes: 0, low: {} };
  }

  function createPet(generation, inherit) {
    inherit = inherit || {};
    return {
      stage: 'egg', species: 'egg', path: null, lineage: [],
      trait: inherit.trait || null, parent: inherit.parent || null,
      name: null, skills: { str: 0, int: 0, spd: 0 }, log: null, diary: [],
      wish: null, visitor: null, illness: null,
      stats: { hunger: 80, happy: 80, hygiene: 100, energy: 100, health: 100 },
      sick: false, asleep: false, poops: 0, weight: 5,
      ageHours: 0, hatchProgress: 0, nextPoop: 2,
      care: newCare(), generation,
      bornAt: Date.now(), diedAt: null, cause: null, lastPet: 0
    };
  }

  function createSave() {
    return {
      v: 1,
      pet: createPet(1),
      meta: {
        generation: 1, coins: C.START_COINS, muted: false, dex: {}, totalGames: 0, history: [],
        inv: {}, hats: [], bgs: [], hat: null, bg: null, notify: false, ach: {}, family: [],
        wishesDone: 0, visitorsMet: 0, gamesPlayed: {}, bought: 0, curedSeasonal: 0, shared: 0, flags: {},
        decor: [], room: { wall: null, left: null, right: null }, daily: { last: null, streak: 0, best: 0 }, exported: 0
      },
      sitter: false,
      lastTick: Date.now()
    };
  }

  /** الفصل الحالي من شهر السنة الحقيقي */
  function seasonOf(ts) {
    const m = new Date(ts || Date.now()).getMonth();
    return Object.keys(NP.SEASONS).find(k => NP.SEASONS[k].months.includes(m)) || 'winter';
  }

  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const hasTrait = (p, t) => p.trait === t;

  const roomCount = save => Object.values(save.meta.room || {}).filter(Boolean).length;

  function bestSkill(p) {
    const sk = p.skills || {};
    let best = null;
    Object.keys(NP.SKILLS).forEach(k => { if ((sk[k] || 0) > 0 && (!best || sk[k] > sk[best])) best = k; });
    return best;
  }

  // ---------- اليوميات ----------
  function dayKey(ts) {
    const d = new Date(ts || Date.now());
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /** يغلق صفحة اليوم السابق ويفتح صفحة جديدة عند تغيّر التاريخ */
  function rollDiary(save, ts) {
    const p = save.pet;
    if (!p.diary) p.diary = [];
    const today = dayKey(ts);
    if (p.log && p.log.date !== today) {
      const text = diaryText(p.log, p);
      if (text) p.diary.unshift({ date: p.log.date, text });
      p.diary = p.diary.slice(0, 21);
      p.log = null;
    }
    if (!p.log) p.log = { date: today };
    return p.log;
  }

  function logEv(save, key, val) {
    const p = save.pet;
    if (p.stage === 'egg' && key !== 'hatched') return;
    const log = rollDiary(save);
    if (typeof val === 'number' || val === undefined) log[key] = (log[key] || 0) + (val === undefined ? 1 : val);
    else if (key === 'visitors') (log.visitors = log.visitors || []).push(val);
    else log[key] = val;
  }

  /** يحوّل سجل اليوم إلى فقرة قصيرة بصوت المخلوق */
  function diaryText(log, p) {
    if (!log) return '';
    const parts = [];
    const n = (k) => log[k] || 0;
    if (log.hatched) parts.push('اليوم خرجت من البيضة ورأيت العالم لأول مرة! 🐣');
    const food = n('meals') + n('snacks') + n('foods');
    if (food >= 4) parts.push(`أكلت كثيراً (${food} مرات)، بطني ممتلئ 😋`);
    else if (food > 0) parts.push(`أكلت ${food === 1 ? 'مرة واحدة' : food === 2 ? 'مرتين' : food + ' مرات'}${n('foods') ? ' ومنها طعام خاص من المتجر' : ''}.`);
    if (n('games')) parts.push(`لعبنا ${n('games') === 1 ? 'لعبة واحدة' : n('games') + ' ألعاب'}${n('wins') ? ` وفزت ${n('wins') === 1 ? 'مرة' : n('wins') + ' مرات'}` : ''} 🎮`);
    if (n('trained')) parts.push(`تدرّبت ${n('trained')} ${n('trained') === 1 ? 'مرة' : 'مرات'} وصرت أقوى 💪`);
    if (n('pets') >= 3) parts.push('داعبتني كثيراً، أحبك 💛');
    if (n('wishes')) parts.push('وتحققت أمنيتي! 💭');
    if (n('wishFails')) parts.push('تمنيت شيئاً ولم يحدث… 😔');
    (log.visitors || []).forEach(v => parts.push(`زارني ${(NP.VISITORS[v] || {}).name || 'ضيف'} 👋`));
    if (n('sick')) parts.push(n('cured') ? 'مرضت قليلاً لكنك عالجتني 💊' : 'شعرت بالمرض 🤒');
    if (n('cleans')) parts.push('أصبح بيتي نظيفاً ✨');
    if (log.evolved && NP.SPECIES[log.evolved]) parts.push(`وأهم شيء: تطوّرت وأصبحت ${NP.SPECIES[log.evolved].name}! ✨`);
    if (log.event && NP.EVENTS[log.event]) parts.push(`احتفلنا بـ${NP.EVENTS[log.event].name} ${NP.EVENTS[log.event].icon}`);
    if (!parts.length) parts.push('يوم هادئ… انتظرتك طويلاً 🙂');
    return parts.join(' ');
  }

  // ---------- المناسبات ----------
  /** المناسبة الجارية اليوم (أو null) */
  function eventOn(ts) {
    if (C.FORCE_EVENT && NP.EVENTS[C.FORCE_EVENT]) return C.FORCE_EVENT;
    const d = new Date(ts || Date.now());
    const m = d.getMonth(), day = d.getDate();
    if ((m === 11 && day === 31) || (m === 0 && day <= 2)) return 'newYear';
    try {
      const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric' }).formatToParts(d);
      const hm = Number(parts.find(x => x.type === 'month').value), hd = Number(parts.find(x => x.type === 'day').value);
      if (hm === 9) return 'ramadan';
      if (hm === 10 && hd <= 3) return 'eidFitr';
      if (hm === 12 && hd >= 10 && hd <= 13) return 'eidAdha';
    } catch (e) { /* المتصفح لا يدعم التقويم الهجري */ }
    return null;
  }

  // ---------- المكافأة اليومية ----------
  /** يمنح هدية اليوم مرة واحدة يومياً، وتكبر مع الأيام المتتالية */
  function claimDaily(save, ts) {
    const m = save.meta, d = m.daily, today = dayKey(ts);
    if (d.last === today) return null;
    const y = new Date(ts || Date.now()); y.setDate(y.getDate() - 1);
    d.streak = d.last === dayKey(y.getTime()) ? d.streak + 1 : 1;
    d.best = Math.max(d.best || 0, d.streak);
    d.last = today;
    const idx = (d.streak - 1) % NP.DAILY.length;
    const ev = eventOn(ts);
    let coins = NP.DAILY[idx] * (ev ? 2 : 1);
    m.coins += coins;
    let food = null;
    if (idx + 1 === NP.DAILY_FOOD_DAY) { food = pick(NP.SHOP.food).id; m.inv[food] = (m.inv[food] || 0) + 1; }
    if (ev && save.pet.stage !== 'egg') logEv(save, 'event', ev);
    return { streak: d.streak, day: idx + 1, coins, food, event: ev };
  }

  function isNight(ts) {
    const h = new Date(ts).getHours();
    return h >= 22 || h < 7;
  }

  // ---------- دفتر التجميع ----------
  function discover(save, id, events) {
    const dex = save.meta.dex;
    if (!dex[id]) {
      dex[id] = { firstGen: save.pet.generation, bestAge: 0, count: 0, path: save.pet.path };
      events && events.push({ type: 'discover', id });
    }
    dex[id].count++;
  }

  function recordAge(save) {
    const p = save.pet, d = save.meta.dex[p.species];
    if (d && p.ageHours > d.bestAge) d.bestAge = p.ageHours;
  }

  // ---------- التطور ----------
  /** يقرّر مسار الشخصية من سجل العناية في المرحلة الحالية */
  function evaluate(care) {
    const n = care.samples || 1;
    const avgHappy = care.samples ? care.sumHappy / n : 60;
    const avgCare = care.samples ? care.sumCare / n : 60;
    const active = avgHappy * 0.5 + Math.min(care.games, 8) * 6;
    const comfy = avgCare * 0.5 + Math.min(care.careActions, 16) * 3;
    let path;
    if (care.mistakes >= 3 || Math.max(active, comfy) < 55) path = 'mischief';
    else path = active >= comfy ? 'active' : 'comfy';
    const elite = care.mistakes === 0 && (avgHappy + avgCare) / 2 >= 70;
    return { path, elite, active: Math.round(active), comfy: Math.round(comfy), mistakes: care.mistakes };
  }

  function evolve(save, events) {
    const p = save.pet, from = p.species;
    let to;
    if (p.stage === 'baby') { p.stage = 'child'; to = 'piko'; }
    else if (p.stage === 'child') {
      const r = evaluate(p.care);
      p.path = r.path; p.stage = 'teen'; to = NP.EVOLUTION.teen[r.path];
    } else if (p.stage === 'teen') {
      const r = evaluate(p.care);
      p.path = r.path; p.stage = 'adult'; to = NP.EVOLUTION.adult[r.path][r.elite ? 'elite' : 'normal'];
      // التطور السري: مهارة مدرَّبة إلى 60 فأكثر مع عناية معقولة
      const sk = bestSkill(p);
      if (sk && p.skills[sk] >= NP.SECRET_SKILL && r.mistakes <= 2) to = NP.SKILLS[sk].secret;
    } else return;
    p.species = to;
    p.lineage.push(to);
    logEv(save, 'evolved', to);
    p.care = newCare();
    discover(save, to, events);
    events.push({ type: 'evolve', from, to, path: p.path });
  }

  function hatch(save, events) {
    const p = save.pet;
    p.stage = 'baby'; p.species = 'nona'; p.lineage = ['nona'];
    p.bornAt = Date.now();
    discover(save, 'nona', events);
    logEv(save, 'hatched', true);
    events.push({ type: 'hatch' });
  }

  function die(save, ts, events) {
    const p = save.pet;
    p.stage = 'dead';
    p.diedAt = ts;
    p.cause = p.sick ? 'المرض' : (p.stats.hunger < 15 ? 'الجوع' : 'الإهمال');
    recordAge(save);
    save.meta.history.unshift({ gen: p.generation, species: p.species, age: p.ageHours, cause: p.cause });
    save.meta.history = save.meta.history.slice(0, 20);
    recordFamily(save);
    events.push({ type: 'death' });
  }

  /** يسجّل المخلوق الحالي في شجرة العائلة */
  function recordFamily(save) {
    const p = save.pet, fam = save.meta.family;
    if (p.stage === 'egg' || fam.some(f => f.gen === p.generation)) return;
    fam.push({
      gen: p.generation, species: p.species, path: p.path, age: p.ageHours,
      cause: p.cause, trait: p.trait, hat: save.meta.hat, elite: !!(NP.SPECIES[p.species] || {}).elite, name: p.name || null
    });
  }

  // ---------- خطوة محاكاة واحدة ----------
  function step(save, h, ctx, events) {
    const p = save.pet, s = p.stats, R = C.RATES;
    const f = ctx.offline ? C.OFFLINE_FACTOR : 1;
    const fHunger = hasTrait(p, 'calm') ? 0.8 : 1, fEnergy = hasTrait(p, 'swift') ? 0.8 : 1;
    const fHappy = (hasTrait(p, 'cheery') ? 0.8 : 1) * (1 - 0.05 * roomCount(save));
    const simTime = ctx.startTime + (ctx.elapsed * 3600000) / C.SPEED;

    if (p.asleep) {
      s.hunger -= R.hungerSleep * h * f;
      s.happy -= R.happySleep * h * f;
      s.energy += R.energyRegen * h;
      if (s.energy >= 100) {
        s.energy = 100;
        if (!ctx.offline || !isNight(simTime)) { p.asleep = false; events.push({ type: 'wake' }); }
      }
    } else {
      s.hunger -= R.hunger * h * f * fHunger;
      s.happy -= R.happy * h * f * fHappy;
      s.energy -= R.energy * h * f * fEnergy;
      p.nextPoop -= h;
      if (p.nextPoop <= 0) {
        if (p.poops < 4) { p.poops++; events.push({ type: 'poop' }); }
        p.nextPoop = 2.5 + Math.random() * 2;
      }
      if (s.energy <= 3) { p.asleep = true; events.push({ type: 'exhausted' }); }
      else if (ctx.offline && isNight(simTime) && s.energy < 70) p.asleep = true;
    }

    s.hygiene -= (R.hygiene + R.hygienePerPoop * p.poops) * h * f;
    if (s.hunger < 25 || s.hygiene < 25) s.happy -= R.happyPenalty * h * f;

    // المرض
    if (!p.sick) {
      let risk = 0;
      if (s.hygiene < 30 || p.poops >= 3) risk += 0.25;
      if (s.hunger < 20) risk += 0.15;
      if (s.health < 40) risk += 0.3;
      if (ctx.offline) risk *= 0.5;
      if (hasTrait(p, 'tough')) risk *= 0.65;
      if (risk > 0 && Math.random() < risk * h) { p.sick = true; p.illness = null; logEv(save, 'sick'); events.push({ type: 'sick' }); }
      else {
        // مرض موسمي نادر حسب فصل السنة الحقيقي
        let sr = C.SEASONAL_CHANCE * (ctx.offline ? 0.5 : 1) * (hasTrait(p, 'tough') ? 0.65 : 1);
        if (Math.random() < sr * h) {
          p.sick = true; p.illness = seasonOf(simTime); logEv(save, 'sick');
          events.push({ type: 'sick', seasonal: p.illness });
        }
      }
    }

    // الصحة
    let dh = 0;
    if (p.sick) dh -= R.sickDrain;
    if (s.hunger < 15) dh -= R.starveDrain;
    if (s.hygiene < 15) dh -= R.dirtyDrain;
    if (s.happy < 10) dh -= 1;
    if (!p.sick && s.hunger >= 50 && s.hygiene >= 50 && s.happy >= 40) dh += R.healthRegen;
    s.health += dh * h * (dh < 0 ? f : 1);

    STAT_KEYS.forEach(k => { s[k] = clamp(s[k]); });
    if (ctx.offline && ctx.totalHours <= C.OFFLINE_GRACE_HOURS) s.health = Math.max(s.health, ctx.healthFloor);

    randomEvents(save, h, ctx, events);

    // العمر وسجل العناية
    p.ageHours += h;
    const c = p.care;
    c.samples += h;
    c.sumHappy += s.happy * h;
    c.sumCare += ((s.hunger + s.hygiene + s.energy) / 3) * h;
    ['hunger', 'happy', 'hygiene'].forEach(k => {
      if (s[k] < 20 && !c.low[k]) { c.low[k] = true; c.mistakes++; events.push({ type: 'alert', stat: k }); }
      else if (s[k] >= 40) c.low[k] = false;
    });
    recordAge(save);

    if (s.health <= 0) { die(save, simTime, events); return; }
    const lim = C.STAGE_HOURS[p.stage];
    if (lim && p.ageHours >= lim) evolve(save, events);
  }

  // ---------- الطلبات والزوّار ----------
  function randomEvents(save, h, ctx, events) {
    const p = save.pet;
    if (p.wish && p.ageHours >= p.wish.until) {
      p.wish = null;
      p.stats.happy = clamp(p.stats.happy - 6);
      logEv(save, 'wishFails');
      events.push({ type: 'wishFail' });
    }
    if (p.visitor && p.ageHours >= p.visitor.until) {
      const kind = p.visitor.kind; p.visitor = null;
      events.push({ type: 'visitorLeft', kind });
    }
    // لا أحداث عشوائية أثناء الغياب أو النوم أو المرض أو في مرحلة الرضاعة الأولى
    if (ctx.offline || p.asleep || p.sick || p.ageHours < 0.1) return;
    if (!p.wish && Math.random() < C.WISH_CHANCE * h) {
      const kinds = Object.keys(NP.WISHES).filter(k => {
        if (k === 'cake') return (save.meta.inv.cake || 0) > 0 || save.meta.coins >= 12;
        if (k === 'clean') return p.poops > 0 || p.stats.hygiene < 70;
        if (k === 'snack') return save.meta.coins >= C.SNACK_COST;
        if (k === 'meal') return p.stats.hunger < 85;
        return true;
      });
      if (kinds.length) {
        p.wish = { kind: pick(kinds), until: p.ageHours + C.WISH_HOURS };
        events.push({ type: 'wish', kind: p.wish.kind });
      }
    }
    if (!p.visitor && Math.random() < C.VISITOR_CHANCE * h) {
      p.visitor = { kind: pick(Object.keys(NP.VISITORS)), until: p.ageHours + C.VISITOR_HOURS };
      events.push({ type: 'visitor', kind: p.visitor.kind });
    }
  }

  /** يحقق طلب المخلوق إن كان يطابق الفعل */
  function fulfill(save, kind) {
    const p = save.pet;
    if (!p.wish || p.wish.kind !== kind) return false;
    p.wish = null;
    logEv(save, 'wishes');
    p.stats.happy = clamp(p.stats.happy + 15);
    save.meta.coins += 5;
    save.meta.wishesDone++;
    return true;
  }

  /**
   * يحدّث اللعبة بمقدار realMs من الوقت الحقيقي.
   * opts.offline = true عند حساب فترة الغياب (تراجع أخف + حماية من الموت).
   */
  function update(save, realMs, opts = {}) {
    const events = [];
    const p = save.pet;
    if (realMs <= 0 || p.stage === 'dead') return events;

    if (p.stage === 'egg') {
      p.hatchProgress += realMs / 1000;
      if (p.hatchProgress >= C.HATCH_SECONDS) hatch(save, events);
      return events;
    }
    if (save.sitter) return events; // وضع المربّي: كل شيء متجمّد

    let hours = (realMs / 3600000) * C.SPEED;
    if (opts.offline) hours = Math.min(hours, C.MAX_CATCHUP_HOURS);
    const ctx = {
      offline: !!opts.offline,
      totalHours: hours,
      startTime: opts.startTime || Date.now() - realMs,
      elapsed: 0,
      healthFloor: Math.min(C.OFFLINE_HEALTH_FLOOR, p.stats.health)
    };
    const STEP = 1 / 60; // دقيقة لعب
    while (hours > 1e-9 && save.pet.stage !== 'dead') {
      const h = Math.min(STEP, hours);
      hours -= h;
      step(save, h, ctx, events);
      ctx.elapsed += h;
    }
    return events;
  }

  // ---------- الأفعال ----------
  const fail = reason => ({ ok: false, reason });
  const alive = p => p.stage !== 'egg' && p.stage !== 'dead';

  const Actions = {
    feedMeal(save) {
      const p = save.pet, s = p.stats;
      if (!alive(p)) return fail('egg');
      if (p.asleep) return fail('asleep');
      if (s.hunger >= 95) return fail('full');
      s.hunger = clamp(s.hunger + 30);
      s.happy = clamp(s.happy + 2);
      p.weight++;
      p.nextPoop = Math.max(0.2, p.nextPoop - 0.6);
      p.care.careActions++;
      logEv(save, 'meals');
      return { ok: true, wish: fulfill(save, 'meal') };
    },
    feedSnack(save) {
      const p = save.pet, s = p.stats;
      if (!alive(p)) return fail('egg');
      if (p.asleep) return fail('asleep');
      if (save.meta.coins < C.SNACK_COST) return fail('coins');
      if (s.hunger >= 100 && s.happy >= 100) return fail('full');
      save.meta.coins -= C.SNACK_COST;
      s.hunger = clamp(s.hunger + 10);
      s.happy = clamp(s.happy + 15);
      s.health = clamp(s.health - 1);
      p.weight += 2;
      logEv(save, 'snacks');
      return { ok: true, wish: fulfill(save, 'snack') };
    },
    /** طعام خاص من الحقيبة */
    useFood(save, id) {
      const p = save.pet, s = p.stats, inv = save.meta.inv;
      const item = NP.SHOP.food.find(f => f.id === id);
      if (!item) return fail('unknown');
      if (!alive(p)) return fail('egg');
      if (p.asleep) return fail('asleep');
      if (!inv[id]) return fail('noItem');
      inv[id]--;
      Object.keys(item.fx).forEach(k => { s[k] = clamp(s[k] + item.fx[k]); });
      p.weight += item.weight;
      let cured = false;
      if (item.cures && p.sick && p.illness) { p.sick = false; p.illness = null; cured = true; save.meta.curedSeasonal++; logEv(save, 'cured'); }
      logEv(save, 'foods');
      p.care.careActions++;
      return { ok: true, cured, wish: fulfill(save, id) };
    },
    clean(save) {
      const p = save.pet, s = p.stats;
      if (!alive(p)) return fail('egg');
      if (p.poops === 0 && s.hygiene >= 95) return fail('alreadyClean');
      const poops = p.poops;
      p.poops = 0;
      s.hygiene = 100;
      s.happy = clamp(s.happy + 3);
      p.care.careActions++;
      logEv(save, 'cleans');
      return { ok: true, poops, wish: fulfill(save, 'clean') };
    },
    toggleSleep(save) {
      const p = save.pet, s = p.stats;
      if (!alive(p)) return fail('egg');
      if (p.asleep) {
        p.asleep = false;
        if (s.energy < 50) s.happy = clamp(s.happy - 5);
        return { ok: true, asleep: false };
      }
      if (s.energy >= 95) return fail('notTired');
      if (s.energy < 70) p.care.careActions++;
      p.asleep = true;
      return { ok: true, asleep: true };
    },
    medicine(save) {
      const p = save.pet, s = p.stats;
      if (!alive(p)) return fail('egg');
      if (!p.sick) { s.happy = clamp(s.happy - 3); return fail('notSick'); }
      p.sick = false;
      const seasonal = !!p.illness;
      if (seasonal) save.meta.curedSeasonal++;
      p.illness = null;
      logEv(save, 'cured');
      s.health = clamp(s.health + 20);
      s.happy = clamp(s.happy - 4);
      p.care.careActions++;
      return { ok: true, seasonal };
    },
    pet(save, now) {
      const p = save.pet, s = p.stats;
      if (!alive(p)) return fail('egg');
      if (p.asleep) return fail('asleep');
      if (now - p.lastPet < C.PET_COOLDOWN_MS) return { ok: true, cooldown: true };
      p.lastPet = now;
      s.happy = clamp(s.happy + 3);
      logEv(save, 'pets');
      return { ok: true, wish: fulfill(save, 'pet') };
    },
    /** الترحيب بالزائر يمنح هدية */
    greet(save) {
      const p = save.pet;
      if (!p.visitor) return fail('noVisitor');
      const kind = p.visitor.kind, gift = NP.VISITORS[kind].gift;
      p.visitor = null;
      save.meta.visitorsMet++;
      logEv(save, 'visitors', kind);
      p.stats.happy = clamp(p.stats.happy + 8);
      const r = { ok: true, kind, gift };
      if (gift === 'coins') { r.amount = 5 + Math.floor(Math.random() * 8); save.meta.coins += r.amount; }
      else if (gift === 'food') { const f = pick(NP.SHOP.food); r.food = f.id; save.meta.inv[f.id] = (save.meta.inv[f.id] || 0) + 1; }
      else { p.stats.happy = clamp(p.stats.happy + 15); r.amount = 15; }
      return r;
    },
    /** شراء من المتجر */
    buy(save, cat, id) {
      const item = (NP.SHOP[cat] || []).find(x => x.id === id), m = save.meta;
      if (!item) return fail('unknown');
      const list = cat === 'hat' ? m.hats : cat === 'bg' ? m.bgs : cat === 'decor' ? m.decor : null;
      if (list && list.includes(id)) return fail('owned');
      if (item.event && eventOn() !== item.event) return fail('expired');
      if (m.coins < item.price) return fail('coins');
      m.coins -= item.price;
      m.bought++;
      if (cat === 'decor') { list.push(id); m.room[item.slot] = id; }
      else if (list) { list.push(id); m[cat] = id; }
      else m.inv[id] = (m.inv[id] || 0) + 1;
      return { ok: true, item };
    },
    /** لبس قبعة أو تفعيل خلفية (أو خلعها إن كانت مفعّلة) */
    equip(save, cat, id) {
      const m = save.meta;
      if (cat === 'decor') {
        const item = NP.SHOP.decor.find(x => x.id === id);
        if (!item || !m.decor.includes(id)) return fail('notOwned');
        m.room[item.slot] = m.room[item.slot] === id ? null : id;
        return { ok: true, on: m.room[item.slot] === id };
      }
      const list = cat === 'hat' ? m.hats : m.bgs;
      if (id && !list.includes(id)) return fail('notOwned');
      m[cat] = m[cat] === id ? null : id;
      return { ok: true, on: m[cat] === id };
    },
    /** تدريب مهارة: يكلّف طاقة وشبعاً ويرفع المهارة */
    train(save, skill) {
      const p = save.pet, s = p.stats;
      if (!NP.SKILLS[skill]) return fail('unknown');
      if (!alive(p)) return fail('egg');
      if (p.asleep) return fail('asleep');
      if (p.sick) return fail('sick');
      if (s.energy < 15) return fail('tired');
      if (s.hunger < 15) return fail('hungry');
      s.energy = clamp(s.energy - 15);
      s.hunger = clamp(s.hunger - 8);
      const gain = 3 + Math.floor(Math.random() * 4) + (s.happy >= 70 ? 2 : 0) + (p.stage === 'teen' ? 1 : 0);
      const before = p.skills[skill] || 0;
      p.skills[skill] = Math.min(100, before + gain);
      s.happy = clamp(s.happy + (s.happy >= 40 ? 2 : -3));
      p.weight = Math.max(1, p.weight - (skill === 'str' ? 0 : 1));
      if (skill === 'str') p.weight += 1;
      logEv(save, 'trained');
      return { ok: true, gain: p.skills[skill] - before, level: p.skills[skill] };
    },
    rename(save, name) {
      const p = save.pet;
      const clean = String(name || '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
      if (!clean) return fail('emptyName');
      p.name = clean;
      save.meta.flags.named = true;
      return { ok: true, name: clean };
    },
    canRetire(save) {
      const p = save.pet;
      return p.stage === 'adult' && p.ageHours >= C.RETIRE_HOURS;
    },
    /** البالغ يسلّم بيضة للجيل التالي ويتقاعد بسعادة */
    retire(save) {
      const p = save.pet;
      if (!Actions.canRetire(save)) return fail('tooYoung');
      p.cause = 'تقاعد سعيد';
      recordAge(save);
      save.meta.history.unshift({ gen: p.generation, species: p.species, age: p.ageHours, cause: p.cause });
      save.meta.history = save.meta.history.slice(0, 20);
      recordFamily(save);
      return Actions.newGeneration(save);
    },
    canPlay(save) {
      const p = save.pet;
      if (!alive(p)) return fail('egg');
      if (p.asleep) return fail('asleep');
      if (p.sick) return fail('sick');
      if (p.stats.energy < 15) return fail('tired');
      return { ok: true };
    },
    applyGame(save, r, gameId) {
      const p = save.pet, s = p.stats;
      if (hasTrait(p, 'lucky')) r.coins = Math.round(r.coins * 1.25);
      if (gameId) save.meta.gamesPlayed[gameId] = (save.meta.gamesPlayed[gameId] || 0) + 1;
      if (r.flag) save.meta.flags[r.flag] = true;
      r.wish = fulfill(save, 'play');
      s.happy = clamp(s.happy + r.happy);
      s.energy = clamp(s.energy - 8);
      s.hunger = clamp(s.hunger - 5);
      p.weight = Math.max(1, p.weight - 1);
      save.meta.coins += r.coins;
      save.meta.totalGames++;
      p.care.games++;
      logEv(save, 'games');
      if (r.won) logEv(save, 'wins');
      const sk = NP.GAME_SKILL[gameId];
      if (sk) { const g = r.won ? 3 : 1; p.skills[sk] = Math.min(100, (p.skills[sk] || 0) + g); r.skill = { id: sk, gain: g }; }
    },
    toggleSitter(save) {
      save.sitter = !save.sitter;
      return { ok: true, sitter: save.sitter };
    },
    newGeneration(save) {
      const old = save.pet;
      recordFamily(save);
      const inherit = inheritFrom(old);
      save.meta.generation++;
      save.pet = createPet(save.meta.generation, inherit);
      save.sitter = false;
      return { ok: true, trait: inherit.trait };
    }
  };

  /** يختار الصفة الموروثة من الأب */
  function inheritFrom(old) {
    if (!old || old.stage === 'egg') return {};
    let trait;
    const sp = NP.SPECIES[old.species] || {};
    if (sp.elite) trait = 'lucky';
    else if (old.path && Math.random() < 0.8) trait = NP.PATH_TRAIT[old.path];
    else trait = pick(Object.keys(NP.TRAITS));
    return { trait, parent: { gen: old.generation, species: old.species } };
  }

  function moodOf(p) {
    if (p.stage === 'dead') return 'dead';
    if (p.asleep) return 'sleep';
    if (p.sick) return 'sick';
    const s = p.stats;
    if (p.wish && s.hunger >= 30 && s.happy >= 30) return 'wish';
    if (s.hunger < 30) return 'hungry';
    if (s.happy < 30 || s.hygiene < 25 || s.health < 40) return 'sad';
    if (s.happy >= 70) return 'happy';
    return 'normal';
  }

  function needsAttention(p) {
    if (p.stage === 'egg' || p.stage === 'dead' || p.asleep) return false;
    const s = p.stats;
    return p.sick || p.poops >= 2 || s.hunger < 25 || s.happy < 25 || s.hygiene < 25 || s.energy < 15;
  }

  function formatAge(hours) {
    const d = Math.floor(hours / 24), h = Math.floor(hours % 24), m = Math.floor((hours * 60) % 60);
    if (d > 0) return `${d} يوم ${h} س`;
    if (h > 0) return `${h} س ${m} د`;
    return `${m} د`;
  }

  NP.Engine = { createSave, createPet, update, evaluate, moodOf, needsAttention, formatAge, Actions, isNight, seasonOf,
    eventOn, claimDaily, rollDiary, diaryText, dayKey, bestSkill, roomCount, logEv };
})(window.NP);
