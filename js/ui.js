/* NONATI — ui.js
 * طبقة العرض والتحكم: الشاشات (رئيسية، قوائم، حالة، دفتر، ألعاب، نهاية)، الأيقونات، والإدخال.
 * تستدعي NP.Engine للأفعال ولا تحسب المنطق بنفسها.
 */
(function (NP) {
  'use strict';
  const E = NP.Engine, A = E.Actions, Au = NP.Audio, C = NP.CONFIG;

  const ICON_LIST = [
    { id: 'feed', label: 'طعام' }, { id: 'play', label: 'لعب' }, { id: 'clean', label: 'تنظيف' }, { id: 'light', label: 'نوم' }, { id: 'med', label: 'دواء' },
    { id: 'shop', label: 'المتجر' }, { id: 'stats', label: 'الحالة' }, { id: 'dex', label: 'الدفتر' }, { id: 'family', label: 'العائلة' }, { id: 'sitter', label: 'المربّي' }
  ];
  const ICONS_PER_ROW = 5;

  const REASONS = {
    asleep: 'صديقك نائم… شششش 💤', full: 'شبعان! لا يريد المزيد', coins: 'لا تملك عملات كافية 🪙',
    alreadyClean: 'المكان نظيف أصلاً ✨', notTired: 'ليس متعباً الآن', notSick: 'ليس مريضاً! لا يحتاج دواء',
    egg: 'البيضة لم تفقس بعد 🥚', sick: 'مريض! أعطه الدواء أولاً 💊', tired: 'متعب جداً للعب، دعه ينام',
    noItem: 'لا تملك هذا الطعام، اشترِه من المتجر 🛍', expired: 'انتهت المناسبة، هذا الزي غير متاح الآن',
    hungry: 'جائع جداً للتدريب، أطعمه أولاً 🍙', emptyName: 'اكتب اسماً أولاً', owned: 'تملكه مسبقاً', tooYoung: `يجب أن يكون بالغاً وعمره ${C.RETIRE_HOURS / 24} أيام على الأقل`
  };
  const STAT_INFO = [
    ['hunger', '🍙', 'الشبع'], ['happy', '💛', 'السعادة'], ['hygiene', '🫧', 'النظافة'], ['energy', '⚡', 'الطاقة'], ['health', '❤', 'الصحة']
  ];
  const ALERT_TEXT = { hunger: 'جائع! 🍙', happy: 'يشعر بالملل والحزن 😢', hygiene: 'المكان متّسخ! 🫧' };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const speciesName = id => (NP.SPECIES[id] ? NP.SPECIES[id].name : 'بيضة');
  /** اسم المخلوق الذي اختاره اللاعب، أو اسم شخصيته */
  const petName = p => (p.name ? esc(p.name) : speciesName(p.species));
  const traitLabel = t => (t && NP.TRAITS[t] ? `${NP.TRAITS[t].icon} ${NP.TRAITS[t].name}` : '—');
  const shopItem = (cat, id) => (NP.SHOP[cat] || []).find(x => x.id === id);

  // ================= الشاشة الرئيسية =================
  class MainScreen {
    constructor(ui) {
      this.ui = ui; this.sel = -1;
      this.view = { x: 24, dir: -1, anim: null, walkT: 0 };
    }
    get save() { return this.ui.app.save; }
    enter() { this.ui.hideOverlay(); this.ui.setIconSel(this.sel); }
    play(type, dur, extra) { this.view.anim = Object.assign({ type, t: 0, dur }, extra || {}); }

    update(dt) {
      const v = this.view, p = this.save.pet;
      if (v.anim) {
        v.anim.t += dt;
        if (v.anim.t >= v.anim.dur) { const a = v.anim; v.anim = null; if (a.onEnd) a.onEnd(); }
        return;
      }
      if (p.asleep || p.stage === 'egg' || p.stage === 'dead') return;
      v.walkT -= dt;
      if (v.walkT <= 0) {
        v.walkT = p.sick ? 1.2 : 0.55;
        if (Math.random() < 0.18) v.dir = -v.dir;
        const maxX = Math.max(12, 46 - Math.max(0, p.poops - 1) * 7);
        v.x += v.dir * 3;
        if (v.x < 2) { v.x = 2; v.dir = 1; }
        if (v.x > maxX) { v.x = maxX; v.dir = -1; }
      }
    }
    render(ctx, t) { return NP.Scene.drawMain(ctx, this.save, this.view, t); }

    press(btn) {
      if (this.view.anim && this.view.anim.block) return;
      if (btn === 'A') { this.sel = (this.sel + 1) % ICON_LIST.length; Au.play('nav'); this.ui.setIconSel(this.sel); }
      else if (btn === 'B') { if (this.sel < 0) this.petIt(); else this.activate(ICON_LIST[this.sel].id); }
      else if (btn === 'C') { if (this.sel >= 0) { this.sel = -1; Au.play('back'); this.ui.setIconSel(-1); } }
    }
    touch(x, y, down) {
      if (!down) return;
      const vb = NP.Scene.visitorBounds(this.save, this.ui.t || 0);
      if (vb && x >= vb.x && x <= vb.x + vb.w && y >= vb.y && y <= vb.y + vb.h) return this.greet();
      const b = NP.Scene.creatureBounds(this.save, this.view);
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) this.petIt();
    }
    iconTap(i) { this.sel = i; this.ui.setIconSel(i); this.activate(ICON_LIST[i].id); }

    refuse(reason) {
      Au.play('refuse');
      if (this.save.pet.stage !== 'egg') this.play('refuse', 0.9);
      this.ui.toast(REASONS[reason] || 'لا يمكن الآن');
    }

    petIt() {
      if (this.save.pet.visitor && !this.save.pet.asleep) return this.greet();
      const r = A.pet(this.save, Date.now());
      if (!r.ok) { if (r.reason === 'egg') { Au.play('tap'); this.ui.toast('البيضة دافئة… 🥚'); } else this.refuse(r.reason); return; }
      Au.play(r.cooldown ? 'tap' : 'happy');
      this.play('hearts', 1.1);
      this.wishDone(r);
      this.ui.app.persist();
    }

    greet() {
      const r = A.greet(this.save);
      if (!r.ok) return;
      const v = NP.VISITORS[r.kind];
      Au.play('win');
      this.play('hearts', 1.3);
      let gift = '';
      if (r.gift === 'coins') gift = `+${r.amount} 🪙`;
      else if (r.gift === 'food') { const f = shopItem('food', r.food); gift = `${f.icon} ${f.name} في الحقيبة`; }
      else gift = `💛 +${r.amount}`;
      this.ui.showInfo(`<h3>👋 ${v.name}</h3><p class="desc">${v.desc}</p><p class="reward">${gift}</p>`);
      this.ui.app.persist();
    }

    trainMenu() {
      const ui = this.ui, save = this.save, p = save.pet, keys = Object.keys(NP.SKILLS);
      ui.push(new MenuScreen(ui, {
        title: '🏋 تدريب',
        desc: `كل تدريب يكلّف ⚡15 و🍙8. مهارة تصل إلى ${NP.SECRET_SKILL} قبل البلوغ تفتح تطوراً سرياً!`,
        items: keys.map(k => ({ label: `${NP.SKILLS[k].icon} ${NP.SKILLS[k].name} · ${NP.SKILLS[k].train}`, sub: `${p.skills[k] || 0}/100` })),
        onSelect: i => {
          ui.pop();
          const k = keys[i], r = A.train(save, k);
          if (!r.ok) return this.refuse(r.reason);
          Au.play('ok');
          this.play('train', 2, { skill: k, block: true, onEnd: () => {
            Au.play('happy');
            const hint = p.stage !== 'adult' && r.level >= NP.SECRET_SKILL ? ' 🔮 جاهز لتطور سري!' : '';
            ui.toast(`${NP.SKILLS[k].icon} ${NP.SKILLS[k].name} +${r.gain} (${r.level}/100)${hint}`, 2600);
          } });
          ui.app.persist();
        }
      }));
    }

    wishDone(r) {
      if (r && r.wish) { Au.play('win'); this.ui.toast('حقّقت أمنيته! 💭 💛+15 🪙+5', 2600); }
    }

    activate(id) {
      const ui = this.ui, save = this.save, p = save.pet;
      const eggOk = ['stats', 'dex', 'sitter', 'shop', 'family'];
      if (p.stage === 'egg' && !eggOk.includes(id)) return this.refuse('egg');
      Au.play('ok');
      switch (id) {
        case 'feed': {
          const owned = NP.SHOP.food.filter(f => save.meta.inv[f.id] > 0);
          const items = [
            { label: '🍙 وجبة', sub: 'الشبع +30' },
            { label: '🍬 حلوى', sub: `السعادة +15 · ${C.SNACK_COST} 🪙 (لديك ${save.meta.coins})` }
          ].concat(owned.map(f => ({ label: `${f.icon} ${f.name} ×${save.meta.inv[f.id]}`, sub: f.desc })));
          if (!owned.length) items.push({ label: '🛍 أطعمة خاصة', sub: 'من المتجر' });
          ui.push(new MenuScreen(ui, {
            title: '🍙 إطعام',
            items,
            onSelect: i => {
              ui.pop();
              if (i >= 2 && !owned.length) return ui.push(new ShopScreen(ui, 'food'));
              const food = i >= 2 ? owned[i - 2] : null;
              const r = food ? A.useFood(save, food.id) : i === 0 ? A.feedMeal(save) : A.feedSnack(save);
              if (!r.ok) return this.refuse(r.reason);
              Au.play('eat');
              const sprite = food ? food.sprite : i === 0 ? 'meal' : 'candy';
              this.play('eat', 1.6, { item: sprite, block: true, onEnd: () => {
                if (i >= 1) { Au.play('happy'); this.play('hearts', 1); }
                if (r.cured) ui.toast('الحساء الدافئ شفاه! 🍲');
                this.wishDone(r);
              } });
              ui.app.persist();
            }
          }));
          break;
        }
        case 'play': {
          const r = A.canPlay(save);
          if (!r.ok) return this.refuse(r.reason);
          ui.push(new MenuScreen(ui, {
            title: '🎮 اختر لعبة',
            items: [{ label: '🏋 تدريب المهارات', sub: '💪 🧠 💨' }].concat(NP.MiniGames.map(G => ({ label: G.info.name, sub: save.meta.gamesPlayed[G.info.id] ? `×${save.meta.gamesPlayed[G.info.id]}` : 'جديدة!' }))),
            onSelect: i => { ui.pop(); if (i === 0) this.trainMenu(); else ui.push(new GameScreen(ui, NP.MiniGames[i - 1])); }
          }));
          break;
        }
        case 'clean': {
          const r = A.clean(save);
          if (!r.ok) return this.refuse(r.reason);
          Au.play('clean');
          this.play('clean', 1.3, { poops: r.poops, block: true, onEnd: () => { ui.toast('نظيف ولامع! ✨'); this.wishDone(r); } });
          ui.app.persist();
          break;
        }
        case 'light': {
          const r = A.toggleSleep(save);
          if (!r.ok) return this.refuse(r.reason);
          Au.play(r.asleep ? 'sleep' : 'wake');
          ui.toast(r.asleep ? 'أُطفئت الأنوار… تصبح على خير 🌙' : 'صباح الخير! ☀');
          ui.app.persist();
          break;
        }
        case 'med': {
          const r = A.medicine(save);
          if (!r.ok) return this.refuse(r.reason);
          Au.play('heal');
          this.play('heal', 1.6, { block: true, onEnd: () => ui.toast(r.seasonal ? 'تعافى من المرض الموسمي! 💊' : 'تعافى تماماً! 💊') });
          ui.app.persist();
          break;
        }
        case 'stats': ui.push(new StatsScreen(ui)); break;
        case 'shop': ui.push(new ShopScreen(ui)); break;
        case 'family': ui.push(new FamilyScreen(ui)); break;
        case 'dex':
          ui.push(new MenuScreen(ui, {
            title: '📖 الدفتر',
            items: [
              { label: '📖 الشخصيات', sub: `${NP.DEX_ORDER.filter(k => save.meta.dex[k]).length}/${NP.DEX_ORDER.length}` },
              { label: '🏅 الأوسمة', sub: `${NP.Achievements.count(save)}/${NP.ACHIEVEMENTS.length}` },
              { label: '📔 اليوميات', sub: 'ماذا كتب صديقك' },
              { label: '✏ تسمية صديقك', sub: p.name ? esc(p.name) : 'بلا اسم' }
            ],
            onSelect: i => { ui.pop(); ui.push([() => new DexScreen(ui), () => new AchScreen(ui), () => new DiaryScreen(ui), () => new NameScreen(ui)][i]()); }
          }));
          break;
        case 'sitter':
          if (save.sitter) {
            A.toggleSitter(save); ui.app.persist(); ui.refreshBadges();
            ui.toast('انتهى وضع المربّي، عاد الوقت يجري ⏵');
          } else {
            ui.push(new MenuScreen(ui, {
              title: '⏸ وضع المربّي',
              desc: 'المربّي الآلي يعتني بصديقك أثناء انشغالك: تتجمّد المؤشرات والعمر تماماً حتى تُلغيه.',
              items: [{ label: '✔ تفعيل المربّي' }, { label: '✖ إلغاء' }],
              onSelect: i => {
                ui.pop();
                if (i === 0) { A.toggleSitter(save); ui.app.persist(); ui.refreshBadges(); Au.play('sleep'); ui.toast('المربّي يعتني به الآن ⏸'); }
              }
            }));
          }
          break;
      }
    }
  }

  // ================= قائمة عامة =================
  class MenuScreen {
    constructor(ui, opts) { this.ui = ui; this.o = opts; this.sel = 0; }
    enter() { this.draw(); }
    draw() {
      const o = this.o;
      const items = o.items.map((it, i) =>
        `<li data-idx="${i}" class="${i === this.sel ? 'sel' : ''}"><span>${it.label}</span>${it.sub ? `<small>${it.sub}</small>` : ''}</li>`).join('');
      this.ui.showOverlay(`<h3>${o.title}</h3>${o.desc ? `<p class="desc">${o.desc}</p>` : ''}<ul class="menu">${items}</ul><p class="hint">A تنقّل · B اختيار · C رجوع</p>`);
    }
    press(btn) {
      if (btn === 'A') { this.sel = (this.sel + 1) % this.o.items.length; Au.play('nav'); this.draw(); }
      else if (btn === 'B') { Au.play('ok'); this.o.onSelect(this.sel); }
      else if (btn === 'C') { Au.play('back'); this.ui.pop(); }
    }
    overlayTap(i) { this.sel = i; Au.play('ok'); this.o.onSelect(i); }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= شاشة الحالة =================
  class StatsScreen {
    constructor(ui) { this.ui = ui; this.page = 0; this.live = true; }
    enter() { this.draw(); }
    draw() {
      const save = this.ui.app.save, p = save.pet;
      let html;
      if (this.page === 0) {
        const rows = STAT_INFO.map(([k, ic, name]) => {
          const v = Math.round(p.stats[k]);
          return `<div class="stat ${v < 25 ? 'low' : ''}"><span>${ic} ${name}</span><div class="bar"><i style="width:${v}%"></i></div><b>${v}</b></div>`;
        }).join('');
        const flags = [p.sick ? (p.illness ? `${NP.SEASONS[p.illness].icon} ${NP.SEASONS[p.illness].illness}` : '🤒 مريض') : '', p.wish ? '💭 لديه أمنية' : '', p.visitor ? '👋 زائر' : '', p.asleep ? '💤 نائم' : '', p.poops ? `💩 ×${p.poops}` : '', save.sitter ? '⏸ المربّي' : ''].filter(Boolean).join(' · ');
        html = `<h3>📊 المؤشرات</h3>${rows}<p class="flags">${flags || '😊 كل شيء على ما يرام'}</p>`;
      } else {
        const path = p.path ? `${NP.PATHS[p.path].icon} ${NP.PATHS[p.path].name}` : '— لم يتحدد بعد';
        const ev = p.stage !== 'egg' && p.stage !== 'dead' ? E.evaluate(p.care) : null;
        html = `<h3>📜 البطاقة</h3>
          <dl class="info">
            <dt>الاسم</dt><dd>${petName(p)}${p.name ? ` <small>(${speciesName(p.species)})</small>` : ''}</dd>
            <dt>المرحلة</dt><dd>${NP.STAGES[p.stage]}</dd>
            <dt>المسار</dt><dd>${path}</dd>
            <dt>العمر</dt><dd>${E.formatAge(p.ageHours)}</dd>
            <dt>الجيل</dt><dd>${p.generation}</dd>
            <dt>الوزن</dt><dd>${p.weight} غ</dd>
            <dt>العملات</dt><dd>🪙 ${save.meta.coins}</dd>
            <dt>الصفة الموروثة</dt><dd>${traitLabel(p.trait)}</dd>
            ${p.parent ? `<dt>الأب</dt><dd>${speciesName(p.parent.species)} (ج${p.parent.gen})</dd>` : ''}
            ${p.wish ? `<dt>أمنيته</dt><dd>${NP.WISHES[p.wish.kind].text}</dd>` : ''}
            ${p.sick && p.illness ? `<dt>المرض</dt><dd>${NP.SEASONS[p.illness].icon} ${NP.SEASONS[p.illness].illness}</dd>` : ''}
            <dt>اتجاه النمو</dt><dd>${ev ? `⚡${ev.active} · 🍰${ev.comfy} · ⚠${ev.mistakes}` : '—'}</dd>
          </dl>`;
      }
      if (this.page === 2) {
        const rows = Object.keys(NP.SKILLS).map(k => {
          const v = p.skills[k] || 0, sk = NP.SKILLS[k];
          return `<div class="stat"><span>${sk.icon} ${sk.name}</span><div class="bar"><i style="width:${v}%"></i></div><b>${v}</b></div>`;
        }).join('');
        const best = E.bestSkill(p);
        const tip = p.stage === 'adult' ? 'المهارات لا تزال تنمو، لكن التطور انتهى لهذا الجيل.'
          : best && p.skills[best] >= NP.SECRET_SKILL ? `🔮 إن بقي ${NP.SKILLS[best].name} الأعلى عند البلوغ سيصبح ${speciesName(NP.SKILLS[best].secret)}!`
          : `درّبه من قائمة اللعب. مهارة ${NP.SECRET_SKILL}+ عند البلوغ تفتح تطوراً سرياً.`;
        html = `<h3>🏋 المهارات</h3>${rows}<p class="desc">${tip}</p>`;
      }
      this.ui.showOverlay(`${html}<p class="hint">B الصفحة التالية (${this.page + 1}/3) · C رجوع</p>`);
    }
    press(btn) {
      if (btn === 'A' || btn === 'B') { this.page = (this.page + 1) % 3; Au.play('nav'); this.draw(); }
      else if (btn === 'C') { Au.play('back'); this.ui.pop(); }
    }
    overlayTap() { this.press('B'); }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= دفتر التجميع =================
  const thumbCache = {};
  function thumb(id, pal, sil) {
    const key = id + pal.bg + sil;
    if (!thumbCache[key]) thumbCache[key] = NP.Sprites.thumbnail(id, pal, sil).toDataURL();
    return thumbCache[key];
  }

  class DexScreen {
    constructor(ui) { this.ui = ui; this.sel = 0; this.detail = false; }
    enter() { this.draw(); }
    draw() {
      const save = this.ui.app.save, dex = save.meta.dex;
      const pal = NP.PALETTES.day;
      const found = NP.DEX_ORDER.filter(id => dex[id]).length;
      const id = NP.DEX_ORDER[this.sel], sp = NP.SPECIES[id], d = dex[id];
      if (this.detail) {
        const body = d
          ? `<img class="big" src="${thumb(id, pal, false)}" alt="">
             <h3>${sp.name}</h3><p class="desc">${sp.desc}</p>
             <dl class="info"><dt>المرحلة</dt><dd>${NP.STAGES[sp.stage]}</dd>
             <dt>المسار</dt><dd>${sp.secret ? `🔮 سري · ${NP.SKILLS[sp.secret].icon} ${NP.SKILLS[sp.secret].name}` : sp.path ? NP.PATHS[sp.path].icon + ' ' + NP.PATHS[sp.path].name + (sp.elite ? ' ★' : '') : 'مشترك'}</dd>
             <dt>أعلى عمر</dt><dd>${E.formatAge(d.bestAge)}</dd>
             <dt>أول ظهور</dt><dd>الجيل ${d.firstGen}</dd>
             <dt>مرات التربية</dt><dd>${d.count}</dd></dl>`
          : `<img class="big" src="${thumb(id, pal, true)}" alt=""><h3>؟؟؟</h3>
             <p class="desc">شخصية غامضة لم تُكتشف بعد.${sp.secret ? `<br>تلميح سري: درّب ${NP.SKILLS[sp.secret].name} ${NP.SKILLS[sp.secret].icon} كثيراً قبل البلوغ.` : sp.path ? `<br>تلميح: ${NP.PATHS[sp.path].hint}${sp.elite ? ' بلا أي إهمال' : ''}.` : ''}</p>`;
        this.ui.showOverlay(`<div class="dex-detail">${body}</div><p class="hint">B/C رجوع للدفتر</p>`);
        return;
      }
      const cells = NP.DEX_ORDER.map((k, i) => {
        const has = !!dex[k];
        return `<div class="cell ${i === this.sel ? 'sel' : ''} ${has ? '' : 'unknown'}" data-idx="${i}">
          <img src="${thumb(k, pal, !has)}" alt=""><span>${has ? NP.SPECIES[k].name : '؟؟؟'}</span></div>`;
      }).join('');
      this.ui.showOverlay(`<h3>📖 دفتر التجميع <small>${found}/${NP.DEX_ORDER.length}</small></h3><div class="dex">${cells}</div><p class="hint">A تنقّل · B تفاصيل · C رجوع</p>`);
      const el = this.ui.overlay.querySelector('.cell.sel');
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    }
    press(btn) {
      if (this.detail) { if (btn === 'B' || btn === 'C') { this.detail = false; Au.play('back'); this.draw(); } return; }
      if (btn === 'A') { this.sel = (this.sel + 1) % NP.DEX_ORDER.length; Au.play('nav'); this.draw(); }
      else if (btn === 'B') { this.detail = true; Au.play('ok'); this.draw(); }
      else if (btn === 'C') { Au.play('back'); this.ui.pop(); }
    }
    overlayTap(i) {
      if (this.detail) return this.press('C');
      if (i === undefined) return;
      this.sel = i; this.detail = true; Au.play('ok'); this.draw();
    }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= شاشة لعبة مصغرة =================
  class GameScreen {
    constructor(ui, G) {
      this.ui = ui; this.G = G; this.info = G.info; this.phase = 'intro';
      this.game = new G({ species: ui.app.save.pet.species });
    }
    enter() {
      this.ui.showOverlay(`<h3>🎮 ${this.info.name}</h3><p class="desc">${this.info.help}</p>
        <ul class="menu"><li data-idx="0" class="sel"><span>▶ ابدأ</span></li></ul><p class="hint">B ابدأ · C خروج</p>`);
    }
    begin() { this.phase = 'play'; this.ui.hideOverlay(); this.game.start(); Au.play('ok'); }
    finish() {
      this.phase = 'result';
      const r = this.game.result();
      A.applyGame(this.ui.app.save, r, this.info.id);
      this.ui.app.persist();
      this.ui.hud('');
      Au.play(r.won ? 'win' : 'lose');
      this.ui.showOverlay(`<h3>${r.won ? '🏆 فوز رائع!' : '🙂 محاولة جيدة'}</h3><p class="desc">${r.summary}</p>
        <p class="reward">💛 +${r.happy} سعادة &nbsp; 🪙 +${r.coins}</p>${r.wish ? '<p class="desc center">💭 حقّقت أمنيته باللعب معه! 🪙+5</p>' : ''}
        <ul class="menu"><li data-idx="0" class="sel"><span>↩ عودة</span></li></ul>`);
    }
    exit() { this.ui.hud(''); }
    press(btn) {
      if (this.phase === 'intro') { if (btn === 'C') { Au.play('back'); this.ui.pop(); } else this.begin(); }
      else if (this.phase === 'play') { if (btn === 'C') { Au.play('back'); this.ui.pop(); this.ui.toast('انسحبت من اللعبة'); } else this.game.press(btn); }
      else { Au.play('ok'); this.ui.pop(); NP.Store.afterGame(); }
    }
    release(btn) { if (this.phase === 'play') this.game.release(btn); }
    touch(x, y, down) { if (this.phase === 'play') this.game.touch(x, y, down); }
    overlayTap() { if (this.phase === 'intro') this.begin(); else if (this.phase === 'result') this.press('B'); }
    update(dt) {
      if (this.phase !== 'play') return;
      this.game.update(dt);
      this.ui.hud(this.game.hud());
      if (this.game.done) this.finish();
    }
    render(ctx, t) {
      if (this.phase === 'intro') return this.ui.main.render(ctx, t);
      const { pal } = NP.Scene.paletteFor({ pet: { asleep: false } }, Date.now());
      this.game.render(ctx, pal, t);
      return pal;
    }
  }

  // ================= شاشة النهاية =================
  class DeadScreen {
    constructor(ui) { this.ui = ui; }
    enter() {
      const p = this.ui.app.save.pet;
      this.ui.showOverlay(`<div class="dead"><h3>🕊 وداعاً ${petName(p)}</h3>
        <p class="desc">رحل بسبب ${p.cause || 'الإهمال'} بعد ${E.formatAge(p.ageHours)} — الجيل ${p.generation}.<br>بقي في دفتر التجميع إلى الأبد.</p>
        <ul class="menu"><li data-idx="0" class="sel"><span>🥚 ابدأ جيلاً جديداً</span></li></ul></div>`, 'dim');
    }
    press(btn) { if (btn === 'B') this.restart(); }
    overlayTap() { this.restart(); }
    restart() {
      const ui = this.ui;
      const r = A.newGeneration(ui.app.save);
      ui.app.persist();
      ui.main.view.anim = null; ui.main.view.x = 24;
      ui.stack = [ui.main];
      ui.main.enter();
      ui.refreshBadges();
      Au.play('hatch');
      ui.toast(`الجيل ${ui.app.save.meta.generation}: بيضة جديدة! 🥚${r.trait ? ` ورثت صفة ${NP.TRAITS[r.trait].name} ${NP.TRAITS[r.trait].icon}` : ''}`, 3400);
    }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= المتجر =================
  const imgCache = {};
  function cached(key, make) { if (!imgCache[key]) imgCache[key] = make().toDataURL(); return imgCache[key]; }
  function bgThumb(bg) {
    return cached('bg:' + bg, () => {
      const cv = document.createElement('canvas'); cv.width = C.LCD_W; cv.height = C.LCD_H;
      NP.Scene.drawBackground(cv.getContext('2d'), NP.PALETTES.day, 'day', 0.5, bg);
      return cv;
    });
  }
  const SHOP_CATS = [
    { id: 'food', label: '🍰 أطعمة خاصة', sub: 'تُضاف إلى قائمة الإطعام' },
    { id: 'hat', label: '🎩 قبعات', sub: 'يلبسها صديقك في كل المراحل' },
    { id: 'bg', label: '🌷 خلفيات', sub: 'تزيّن شاشة اللعبة' },
    { id: 'decor', label: '🛋 أثاث الغرفة', sub: 'كل مكان مزيّن يبطئ الملل 5%' }
  ];
  /** فئات المتجر، ومعها في تطبيق أندرويد: العملات المجانية ومتجر العملات */
  const shopCats = () => {
    if (!NP.Store.available()) return SHOP_CATS;
    return SHOP_CATS.concat([
      { id: 'freeCoins', label: '🎬 عملات مجانية', sub: `شاهد إعلاناً واحصل على ${NP.Store.AD_REWARD} 🪙 (${NP.Store.adsLeft()} متبقية اليوم)`, action: true },
      { id: 'premium', label: '💎 متجر العملات', sub: 'حزم عملات وإزالة الإعلانات', action: true }
    ]);
  };
  const ownedList = (m, cat) => (cat === 'hat' ? m.hats : cat === 'bg' ? m.bgs : cat === 'decor' ? m.decor : null);
  const isActive = (m, cat, it) => (cat === 'decor' ? m.room[it.slot] === it.id : m[cat] === it.id);

  class ShopScreen {
    constructor(ui, cat) { this.ui = ui; this.cat = cat || null; this.sel = 0; }
    get save() { return this.ui.app.save; }
    enter() { this.draw(); }
    list() {
      if (!this.cat) return shopCats();
      const m = this.save.meta, ev = E.eventOn(Date.now());
      // الأزياء المحدودة تظهر أثناء مناسبتها فقط، أو إن كنت تملكها
      return NP.SHOP[this.cat].filter(it => !it.event || it.event === ev || (ownedList(m, this.cat) || []).includes(it.id));
    }
    thumb(it) {
      const pal = NP.PALETTES.day, p = this.save.pet;
      if (this.cat === 'food') return cached('food:' + it.sprite, () => NP.Sprites.objThumb(it.sprite, pal, 4));
      if (this.cat === 'hat') {
        const id = p.stage === 'egg' || p.stage === 'dead' ? 'nona' : p.species;
        return cached(`hat:${id}:${it.id}`, () => NP.Sprites.thumbnail(id, pal, false, 3, it.id));
      }
      if (this.cat === 'decor') return cached('decor:' + it.id, () => NP.Sprites.objThumb(it.id, pal, 3));
      return bgThumb(it.id);
    }
    status(it) {
      const m = this.save.meta;
      if (this.cat === 'food') return `${it.price} 🪙 · لديك ×${m.inv[it.id] || 0}`;
      const owned = ownedList(m, this.cat).includes(it.id);
      if (isActive(m, this.cat, it)) return '✔ مفعّلة · اضغط للإزالة';
      if (owned) return 'تملكها · اضغط للتفعيل';
      return `${it.price} 🪙`;
    }
    draw() {
      const m = this.save.meta;
      let body;
      if (!this.cat) {
        body = `<ul class="menu">${shopCats().map((c, i) => `<li data-idx="${i}" class="${i === this.sel ? 'sel' : ''}"><span>${c.label}</span><small>${c.sub}</small></li>`).join('')}</ul>`;
      } else {
        const ev = E.eventOn(Date.now());
        const banner = ev && this.cat === 'hat' ? `<p class="desc center event-banner">${NP.EVENTS[ev].icon} ${NP.EVENTS[ev].name}: زي محدود متاح الآن!</p>` : '';
        body = banner + `<ul class="menu shop">${this.list().map((it, i) => {
          const owned = this.cat !== 'food' && ownedList(m, this.cat).includes(it.id);
          const poor = !owned && m.coins < it.price ? ' poor' : '';
          return `<li data-idx="${i}" class="${i === this.sel ? 'sel' : ''}${poor}"><img src="${this.thumb(it)}" alt="" class="${this.cat}"><span>${it.icon} ${it.name}<em>${it.desc}</em></span><small>${this.status(it)}</small></li>`;
        }).join('')}</ul>`;
      }
      this.ui.showOverlay(`<h3>🛍 المتجر <small>🪙 ${m.coins}</small></h3>${body}<p class="hint">A تنقّل · B ${this.cat ? 'شراء/تفعيل' : 'اختيار'} · C رجوع</p>`);
      const el = this.ui.overlay.querySelector('li.sel');
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    }
    choose(i) {
      if (!this.cat) {
        const c = shopCats()[i];
        if (c.id === 'freeCoins') return this.watchAd();
        if (c.id === 'premium') { Au.play('ok'); return this.ui.push(new PremiumScreen(this.ui)); }
        this.cat = c.id; this.sel = 0; Au.play('ok'); return this.draw();
      }
      const it = this.list()[i], save = this.save, m = save.meta;
      const owned = this.cat !== 'food' && ownedList(m, this.cat).includes(it.id);
      const r = owned ? A.equip(save, this.cat, it.id) : A.buy(save, this.cat, it.id);
      if (!r.ok) { Au.play('refuse'); this.ui.toast(REASONS[r.reason] || 'لا يمكن الآن'); return; }
      Au.play(owned ? 'ok' : 'coin');
      if (!owned) this.ui.toast(this.cat === 'food' ? `اشتريت ${it.name} ${it.icon} — تجده في قائمة الإطعام` : `اشتريت ${it.name} ${it.icon} وفعّلتها!`);
      else this.ui.toast(r.on ? `${it.icon} ${it.name} مفعّلة` : 'أُزيلت');
      this.ui.app.persist();
      this.draw();
    }
    async watchAd() {
      if (this.adBusy) return;
      if (NP.Store.adsLeft() <= 0) { Au.play('refuse'); return this.ui.toast('انتهت إعلانات اليوم، عُد غداً 🌙'); }
      this.adBusy = true;
      this.ui.toast('جارٍ تحميل الإعلان… 🎬', 4000);
      const r = await NP.Store.watchAd();
      this.adBusy = false;
      if (r.ok) { Au.play('coin'); this.ui.toast(`شكراً! 🪙 +${r.coins}`); }
      else if (r.reason === 'noad') { Au.play('refuse'); this.ui.toast('لا يوجد إعلان الآن، جرّب بعد قليل'); }
      else if (r.reason === 'cancel') this.ui.toast('أُغلق الإعلان قبل نهايته');
      if (this.ui.screen === this) this.draw();
    }
    press(btn) {
      if (btn === 'A') { this.sel = (this.sel + 1) % this.list().length; Au.play('nav'); this.draw(); }
      else if (btn === 'B') this.choose(this.sel);
      else if (btn === 'C') { Au.play('back'); if (this.cat) { this.sel = shopCats().findIndex(c => c.id === this.cat); this.cat = null; this.draw(); } else this.ui.pop(); }
    }
    overlayTap(i) { if (i === undefined) return; this.sel = i; this.choose(i); }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= متجر العملات (Google Play) =================
  class PremiumScreen {
    constructor(ui) {
      this.ui = ui; this.sel = 0;
      this.onEvent = ev => {
        if (ev.type === 'purchase') {
          Au.play('win');
          this.ui.toast(ev.product.removeAds ? 'أُزيلت الإعلانات للأبد 🎉 شكراً لدعمك!' : `شكراً لدعمك! 🪙 +${ev.product.coins}`, 3000);
        } else if (ev.type === 'failed' && ev.reason !== 'cancel') {
          Au.play('refuse');
          this.ui.toast(ev.reason === 'pending' ? 'الدفع قيد المعالجة، ستصلك العملات عند اكتماله' : 'تعذّر الشراء، حاول لاحقاً');
        }
        if (this.ui.screen === this) this.draw();
      };
    }
    items() { return NP.Store.products().filter(p => !(p.removeAds && NP.Store.adsRemoved())); }
    enter() { NP.Store.on(this.onEvent); NP.Store.refresh(); this.draw(); }
    exit() { NP.Store.off(this.onEvent); }
    draw() {
      const m = this.ui.app.save.meta;
      const list = this.items().map((p, i) => `<li data-idx="${i}" class="${i === this.sel ? 'sel' : ''}"><span>${p.icon} ${p.name}</span><small>${p.price ? esc(p.price) : '…'}${p.tag ? ` · ${p.tag}` : ''}</small></li>`).join('');
      const removed = NP.Store.adsRemoved() ? '<p class="desc center">✔ الإعلانات مُزالة. إعلانات العملات المجانية تبقى اختيارية.</p>' : '';
      this.ui.showOverlay(`<h3>💎 متجر العملات <small>🪙 ${m.coins}</small></h3>${removed}<ul class="menu">${list}</ul>
        <p class="desc">الدفع عبر Google Play. العملات تُحفظ في هذا الجهاز، فصدّر نسخة احتياطية قبل تغيير هاتفك 💾</p><p class="hint">A تنقّل · B شراء · C رجوع</p>`);
    }
    choose(i) {
      const p = this.items()[i];
      if (!p) return;
      if (!p.price) { Au.play('refuse'); NP.Store.refresh(); return this.ui.toast('المتجر غير متاح الآن، تأكد من الإنترنت'); }
      Au.play('ok');
      NP.Store.buy(p.id);
    }
    press(btn) {
      const n = this.items().length;
      if (btn === 'A') { this.sel = (this.sel + 1) % n; Au.play('nav'); this.draw(); }
      else if (btn === 'B') this.choose(this.sel);
      else if (btn === 'C') { Au.play('back'); this.ui.pop(); }
    }
    overlayTap(i) { if (i === undefined) return; this.sel = i; this.choose(i); }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= شجرة العائلة =================
  class FamilyScreen {
    constructor(ui) { this.ui = ui; }
    enter() { this.draw(); }
    draw() {
      const save = this.ui.app.save, fam = save.meta.family, p = save.pet, pal = NP.PALETTES.day;
      const node = (f, current) => {
        const id = f.species === 'egg' ? 'egg' : f.species;
        const img = thumb(id, pal, false);
        const path = f.path ? NP.PATHS[f.path].icon : '';
        return `<div class="fam-node${current ? ' current' : ''}">
          <img src="${img}" alt=""><div><b>ج${f.gen} · ${f.name ? esc(f.name) + ' · ' : ''}${speciesName(f.species)} ${path}${f.elite ? ' ★' : ''}</b>
          <small>${current ? 'الآن' : `${E.formatAge(f.age)} · ${f.cause || ''}`} · صفة: ${traitLabel(f.trait)}</small></div></div>`;
      };
      const nodes = fam.slice().sort((a, b) => a.gen - b.gen).map(f => node(f, false));
      if (p.stage !== 'dead' || !fam.some(f => f.gen === p.generation)) {
        nodes.push(node({ gen: p.generation, species: p.stage === 'egg' ? 'egg' : p.species, path: p.path, trait: p.trait, elite: (NP.SPECIES[p.species] || {}).elite, name: p.name }, true));
      }
      const tree = nodes.join('<div class="fam-link">┃<span>يورّث</span></div>');
      const can = A.canRetire(save);
      const retire = p.stage === 'adult'
        ? (can ? `<ul class="menu"><li data-idx="0" class="sel"><span>🥚 سلّم بيضة للجيل التالي</span><small>يتقاعد بسعادة</small></li></ul>`
               : `<p class="desc center">عندما يبلغ عمره ${C.RETIRE_HOURS / 24} أيام يستطيع تسليم بيضة للجيل التالي.</p>`)
        : '';
      const tips = Object.keys(NP.TRAITS).map(k => `${NP.TRAITS[k].icon} <b>${NP.TRAITS[k].name}</b>: ${NP.TRAITS[k].desc}`).join('<br>');
      this.ui.showOverlay(`<h3>🌳 شجرة العائلة <small>${fam.length + (p.stage === 'dead' ? 0 : 1)} جيل</small></h3>
        <div class="fam">${tree}</div>${retire}
        <details class="desc"><summary>الصفات الموروثة</summary>${tips}<br>⚡ النشاط يورّث «رشيق»، 🍰 الرفاهية «هادئ»، 🌀 الشقاوة «صلب»، والشكل النادر «محظوظ».</details>
        <p class="hint">${can ? 'B تسليم البيضة · ' : ''}C رجوع</p>`);
      const cur = this.ui.overlay.querySelector('.fam-node.current');
      if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    }
    retire() {
      const ui = this.ui, save = ui.app.save;
      if (!A.canRetire(save)) return;
      ui.push(new MenuScreen(ui, {
        title: '🥚 جيل جديد',
        desc: `سيتقاعد ${speciesName(save.pet.species)} بسعادة ويبقى في شجرة العائلة، وتبدأ بيضة جديدة ترث منه صفة.`,
        items: [{ label: '✔ نعم، سلّم البيضة' }, { label: '✖ ليس الآن' }],
        onSelect: i => {
          if (i !== 0) return ui.pop();
          const r = A.retire(save);
          ui.app.persist();
          ui.main.view.anim = null; ui.main.view.x = 24;
          ui.popToMain(); ui.refreshBadges();
          Au.play('hatch');
          ui.toast(`الجيل ${save.meta.generation}: بيضة جديدة! 🥚${r.trait ? ` ورثت صفة ${NP.TRAITS[r.trait].name} ${NP.TRAITS[r.trait].icon}` : ''}`, 3400);
        }
      }));
    }
    press(btn) {
      if (btn === 'B') { if (A.canRetire(this.ui.app.save)) { Au.play('ok'); this.retire(); } }
      else if (btn === 'A') { const o = this.ui.overlay; o.scrollTop += o.clientHeight * 0.6; if (o.scrollTop + o.clientHeight >= o.scrollHeight - 2) o.scrollTop = 0; Au.play('nav'); }
      else if (btn === 'C') { Au.play('back'); this.ui.pop(); }
    }
    overlayTap(i) { if (i === 0) { Au.play('ok'); this.retire(); } }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= الأوسمة =================
  class AchScreen {
    constructor(ui) { this.ui = ui; this.sel = 0; }
    enter() { this.draw(); }
    draw() {
      const save = this.ui.app.save, got = save.meta.ach;
      const rows = NP.ACHIEVEMENTS.map((a, i) => `<div class="ach ${got[a.id] ? 'got' : 'locked'} ${i === this.sel ? 'sel' : ''}" data-idx="${i}">
        <i>${got[a.id] ? a.icon : '🔒'}</i><div><b>${a.name}</b><small>${a.desc}</small></div><em>${a.coins ? `🪙${a.coins}` : ''}</em></div>`).join('');
      this.ui.showOverlay(`<h3>🏅 الأوسمة <small>${NP.Achievements.count(save)}/${NP.ACHIEVEMENTS.length}</small></h3><div class="achs">${rows}</div><p class="hint">A تنقّل · C رجوع</p>`);
      const el = this.ui.overlay.querySelector('.ach.sel');
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    }
    press(btn) {
      if (btn === 'A' || btn === 'B') { this.sel = (this.sel + 1) % NP.ACHIEVEMENTS.length; Au.play('nav'); this.draw(); }
      else if (btn === 'C') { Au.play('back'); this.ui.pop(); }
    }
    overlayTap(i) { if (i !== undefined) { this.sel = i; this.draw(); } }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= مشاركة البطاقة =================
  class ShareScreen {
    constructor(ui) { this.ui = ui; this.sel = 0; this.card = NP.Share.makeCard(ui.app.save); this.url = this.card.toDataURL('image/png'); }
    enter() { this.draw(); }
    draw() {
      const items = ['📤 مشاركة', '⬇ حفظ الصورة'].map((l, i) => `<li data-idx="${i}" class="${i === this.sel ? 'sel' : ''}"><span>${l}</span></li>`).join('');
      this.ui.showOverlay(`<h3>📸 بطاقة صديقك</h3><img class="card-preview" src="${this.url}" alt="بطاقة المخلوق"><ul class="menu row">${items}</ul><p class="hint">A تنقّل · B تأكيد · C رجوع</p>`);
    }
    async choose(i) {
      const save = this.ui.app.save;
      let r;
      if (i === 0) r = await NP.Share.share(save, this.card);
      else { NP.Share.download(await NP.Share.toBlob(this.card)); r = { ok: true, method: 'download' }; }
      if (!r.ok) return;
      save.meta.shared++;
      this.ui.app.persist();
      Au.play('win');
      this.ui.toast(r.method === 'share' ? 'تمت المشاركة! 📸' : 'حُفظت الصورة في التنزيلات ⬇');
    }
    press(btn) {
      if (btn === 'A') { this.sel = (this.sel + 1) % 2; Au.play('nav'); this.draw(); }
      else if (btn === 'B') { Au.play('ok'); this.choose(this.sel); }
      else if (btn === 'C') { Au.play('back'); this.ui.pop(); }
    }
    overlayTap(i) { if (i !== undefined) { this.sel = i; this.choose(i); } }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= تسمية المخلوق =================
  class NameScreen {
    constructor(ui, opts) { this.ui = ui; this.o = opts || {}; }
    enter() {
      const p = this.ui.app.save.pet;
      this.ui.showOverlay(`<h3>✏ ${this.o.welcome ? 'سمِّ صديقك الجديد!' : 'تسمية صديقك'}</h3>
        <p class="desc">اختر اسماً (حتى 14 حرفاً). يظهر في البطاقة واليوميات وشجرة العائلة.</p>
        <input class="name-input" id="nameInput" maxlength="14" autocomplete="off" enterkeyhint="done" placeholder="${speciesName(p.species === 'egg' ? 'nona' : p.species)}" value="${p.name ? esc(p.name) : ''}">
        <ul class="menu row"><li data-idx="0" class="sel"><span>✔ حفظ</span></li><li data-idx="1"><span>${this.o.welcome ? 'لاحقاً' : '✖ إلغاء'}</span></li></ul>`);
      this.input = this.ui.overlay.querySelector('#nameInput');
      this.input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); this.save(); } });
      this.input.addEventListener('click', e => e.stopPropagation());
      if (!this.o.welcome) setTimeout(() => this.input.focus(), 60);
    }
    save() {
      const r = A.rename(this.ui.app.save, this.input.value);
      if (!r.ok) { Au.play('refuse'); this.ui.toast(REASONS[r.reason]); return; }
      this.input.blur();
      Au.play('happy');
      this.ui.app.persist();
      this.ui.pop();
      this.ui.main.play('hearts', 1.2);
      this.ui.toast(`أهلاً يا ${esc(r.name)}! 💛`);
    }
    press(btn) {
      if (btn === 'B') this.save();
      else if (btn === 'C') { Au.play('back'); this.input.blur(); this.ui.pop(); }
    }
    overlayTap(i) { if (i === 0) this.save(); else if (i === 1) this.press('C'); }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= اليوميات =================
  function fmtDate(key) {
    const [y, m, d] = key.split('-').map(Number);
    try { return new Date(y, m - 1, d).toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long' }); }
    catch (e) { return key; }
  }
  class DiaryScreen {
    constructor(ui) { this.ui = ui; }
    enter() {
      const save = this.ui.app.save, p = save.pet;
      E.rollDiary(save);
      const today = p.log && p.stage !== 'egg' ? `<div class="diary today"><b>📝 اليوم · ${fmtDate(p.log.date)}</b><p>${E.diaryText(p.log, p)}</p></div>` : '';
      const past = (p.diary || []).map(d => `<div class="diary"><b>${fmtDate(d.date)}</b><p>${d.text}</p></div>`).join('');
      this.ui.showOverlay(`<h3>📔 يوميات ${petName(p)}</h3>${today || past ? today + past : '<p class="desc center">لا توجد صفحات بعد. اعتنِ بصديقك وسيكتب عن يومه هنا.</p>'}<p class="hint">A تمرير · C رجوع</p>`);
    }
    press(btn) {
      if (btn === 'A' || btn === 'B') { const o = this.ui.overlay; o.scrollTop += o.clientHeight * 0.6; if (o.scrollTop + o.clientHeight >= o.scrollHeight - 2) o.scrollTop = 0; Au.play('nav'); }
      else if (btn === 'C') { Au.play('back'); this.ui.pop(); }
    }
    overlayTap() {}
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= المكافأة اليومية =================
  class DailyScreen {
    constructor(ui, r) { this.ui = ui; this.r = r; }
    enter() {
      const r = this.r, n = NP.DAILY.length;
      const days = NP.DAILY.map((c, i) => `<div class="day ${i + 1 < r.day ? 'past' : i + 1 === r.day ? 'now' : ''}"><small>يوم ${i + 1}</small><b>${i + 1 === NP.DAILY_FOOD_DAY ? '🎁' : '🪙'}</b><span>${c * (r.event ? 2 : 1)}</span></div>`).join('');
      const food = r.food ? (() => { const f = NP.SHOP.food.find(x => x.id === r.food); return ` + ${f.icon} ${f.name}`; })() : '';
      const ev = r.event ? `<p class="desc center event-banner">${NP.EVENTS[r.event].greet}</p>` : '';
      this.ui.showOverlay(`<h3>🎁 هدية اليوم <small>🔥 ${r.streak} ${r.streak === 1 ? 'يوم' : 'أيام'} متتالية</small></h3>${ev}
        <div class="daily">${days}</div>
        <p class="reward">🪙 +${r.coins}${food}</p>
        <p class="desc center">${r.day < n ? 'عُد غداً لتكبر الهدية!' : 'أكملت الأسبوع! تبدأ دورة جديدة غداً.'}</p>
        <ul class="menu"><li data-idx="0" class="sel"><span>شكراً!</span></li></ul>`);
    }
    press(btn) { if (btn === 'B' || btn === 'C') { Au.play('ok'); this.ui.pop(); } }
    overlayTap() { this.press('B'); }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= نافذة معلومات =================
  class InfoScreen {
    constructor(ui, html) { this.ui = ui; this.html = html; }
    enter() { this.ui.showOverlay(`${this.html}<ul class="menu"><li data-idx="0" class="sel"><span>حسناً</span></li></ul>`); }
    press(btn) { if (btn === 'B' || btn === 'C') { Au.play('back'); this.ui.pop(); } }
    overlayTap() { this.press('B'); }
    render(ctx, t) { return this.ui.main.render(ctx, t); }
    update(dt) { this.ui.main.update(dt); }
  }

  // ================= مدير الواجهة =================
  const UI = {
    init(app) {
      this.app = app;
      this.canvas = document.getElementById('lcdCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.lcd = document.getElementById('lcd');
      this.overlay = document.getElementById('overlay');
      this.hudEl = document.getElementById('hud');
      this.toastEl = document.getElementById('toast');
      this.badge = document.getElementById('sitterBadge');
      this.muteBtn = document.getElementById('muteBtn');
      this.notifyBtn = document.getElementById('notifyBtn');
      this.toastQueue = [];
      this.t = 0;
      this.main = new MainScreen(this);
      this.stack = [this.main];
      this.buildIcons();
      this.bindInput();
      this.refreshBadges();
      this.lastPal = null;
      this.liveT = 0;
      if (app.save.pet.stage === 'dead') this.push(new DeadScreen(this));
    },

    get screen() { return this.stack[this.stack.length - 1]; },
    push(s) { this.stack.push(s); if (s.enter) s.enter(); },
    pop() {
      if (this.stack.length > 1) { const s = this.stack.pop(); if (s.exit) s.exit(); }
      const top = this.screen;
      if (top === this.main) this.main.enter(); else if (top.enter) top.enter();
    },
    popToMain() { while (this.stack.length > 1) { const s = this.stack.pop(); if (s.exit) s.exit(); } this.main.enter(); },

    buildIcons() {
      const top = document.getElementById('iconsTop'), bottom = document.getElementById('iconsBottom');
      this.iconEls = ICON_LIST.map((ic, i) => {
        const b = document.createElement('button');
        b.className = 'icon'; b.type = 'button';
        b.innerHTML = `${NP.Sprites.iconSVG(ic.id)}<span>${ic.label}</span>`;
        b.setAttribute('aria-label', ic.label);
        b.addEventListener('click', e => {
          e.preventDefault(); Au.unlock();
          if (this.screen !== this.main) this.popToMain();
          this.main.iconTap(i);
        });
        (i < ICONS_PER_ROW ? top : bottom).appendChild(b);
        return b;
      });
    },
    setIconSel(i) { this.iconEls.forEach((el, k) => el.classList.toggle('sel', k === i)); },

    bindInput() {
      const press = btn => { Au.unlock(); if (navigator.vibrate) navigator.vibrate(8); this.screen.press(btn); };
      const release = btn => { if (this.screen.release) this.screen.release(btn); };
      document.querySelectorAll('[data-btn]').forEach(el => {
        const btn = el.dataset.btn;
        el.addEventListener('pointerdown', e => { e.preventDefault(); el.classList.add('down'); try { el.setPointerCapture(e.pointerId); } catch (_) { /* */ } press(btn); });
        const up = e => { e.preventDefault(); if (el.classList.contains('down')) { el.classList.remove('down'); release(btn); } };
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        el.addEventListener('lostpointercapture', up);
        el.addEventListener('contextmenu', e => e.preventDefault());
      });
      const keyMap = { a: 'A', ArrowLeft: 'A', s: 'B', Enter: 'B', ' ': 'B', ArrowRight: 'B', d: 'C', Escape: 'C', Backspace: 'C' };
      const held = {};
      const typing = e => e.target && e.target.closest && e.target.closest('input,textarea');
      window.addEventListener('keydown', e => {
        if (typing(e)) return;
        const btn = keyMap[e.key] || keyMap[e.key.toLowerCase && e.key.toLowerCase()];
        if (!btn) return;
        e.preventDefault();
        if (held[btn]) return;
        held[btn] = true;
        const el = document.querySelector(`[data-btn="${btn}"]`); if (el) el.classList.add('down');
        press(btn);
      });
      window.addEventListener('keyup', e => {
        const btn = keyMap[e.key] || keyMap[e.key.toLowerCase && e.key.toLowerCase()];
        if (!btn) return;
        held[btn] = false;
        const el = document.querySelector(`[data-btn="${btn}"]`); if (el) el.classList.remove('down');
        release(btn);
      });

      const toLcd = e => {
        const r = this.canvas.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * C.LCD_W, ((e.clientY - r.top) / r.height) * C.LCD_H];
      };
      this.canvas.addEventListener('pointerdown', e => {
        e.preventDefault(); Au.unlock();
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_) { /* */ }
        const [x, y] = toLcd(e); if (this.screen.touch) this.screen.touch(x, y, true);
      });
      const cup = e => { const [x, y] = toLcd(e); if (this.screen.touch) this.screen.touch(x, y, false); };
      this.canvas.addEventListener('pointerup', cup);
      this.canvas.addEventListener('pointercancel', cup);

      this.overlay.addEventListener('click', e => {
        e.preventDefault(); Au.unlock();
        const li = e.target.closest('[data-idx]');
        if (this.screen.overlayTap) this.screen.overlayTap(li ? Number(li.dataset.idx) : undefined);
      });

      this.muteBtn.addEventListener('click', () => {
        Au.unlock();
        const m = !this.app.save.meta.muted;
        this.app.save.meta.muted = m; Au.setMuted(m); this.app.persist(); this.refreshBadges();
        if (!m) Au.play('ok');
      });
      document.getElementById('helpBtn').addEventListener('click', () => { Au.unlock(); Au.play('ok'); if (!(this.screen instanceof DeadScreen)) this.showMenu(); });
      document.getElementById('shareBtn').addEventListener('click', () => {
        Au.unlock(); Au.play('ok');
        if (this.screen instanceof DeadScreen) return;
        this.popToMain(); this.push(new ShareScreen(this));
      });
      this.notifyBtn.addEventListener('click', () => { Au.unlock(); Au.play('ok'); if (!(this.screen instanceof DeadScreen)) this.showNotifySettings(); });
      // منع التكبير بالنقر المزدوج والقائمة الطويلة
      document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
      document.addEventListener('gesturestart', e => e.preventDefault());
      document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
      document.addEventListener('selectstart', e => { if (!e.target.closest || !e.target.closest('input,textarea')) e.preventDefault(); });
    },

    /** قائمة زر ؟ : المساعدة والنسخ الاحتياطي */
    showMenu() {
      this.popToMain();
      const save = this.app.save;
      this.push(new MenuScreen(this, {
        title: '⚙ القائمة',
        items: [
          { label: '❓ كيف ألعب' },
          { label: '💾 تصدير نسخة احتياطية', sub: 'ملف تحفظه في هاتفك' },
          { label: '📂 استيراد نسخة احتياطية', sub: 'من هاتف أو متصفح آخر' }
        ],
        onSelect: i => {
          this.pop();
          if (i === 0) return this.showHelp();
          if (i === 1) {
            NP.Backup.exportSave(save);
            this.app.persist();
            return this.showInfo(`<h3>💾 تم التصدير</h3><p class="desc">نُزّل ملف <b>nonati-backup</b> إلى هاتفك (مجلد التنزيلات). انقله إلى الهاتف الجديد، ثم افتح نوناتي هناك واختر «استيراد نسخة احتياطية».</p>`);
          }
          NP.Backup.pickFile().then(({ save: incoming, exportedAt }) => {
            const ip = incoming.pet;
            const name = ip.name ? esc(ip.name) : speciesName(ip.species);
            const when = exportedAt ? new Date(exportedAt).toLocaleString('ar') : '—';
            this.push(new MenuScreen(this, {
              title: '📂 استيراد',
              desc: `النسخة فيها <b>${name}</b> (الجيل ${incoming.meta.generation}، 🪙 ${incoming.meta.coins}) — صُدّرت ${when}.<br>⚠ ستحلّ محل تقدّمك الحالي على هذا الجهاز.`,
              items: [{ label: '✔ استبدل واستورد' }, { label: '✖ إلغاء' }],
              onSelect: k => { this.pop(); if (k === 0) { Au.play('win'); NP.Backup.apply(this.app, incoming); } }
            }));
          }).catch(err => { if (err && err.message !== 'cancel') { Au.play('refuse'); this.toast(err.message, 3000); } });
        }
      }));
    },

    /** هدية الدخول اليومية (مرة كل يوم) */
    checkDaily() {
      if (this.app.save.pet.stage === 'dead') return;
      const r = E.claimDaily(this.app.save, Date.now());
      if (!r) return;
      this.app.persist();
      Au.play('win');
      this.push(new DailyScreen(this, r));
    },

    showHelp() {
      this.popToMain();
      this.push(new InfoScreen(this, `<h3>❓ كيف ألعب</h3>
        <p class="desc"><b>A</b> تنقّل بين الأيقونات · <b>B</b> تأكيد أو مداعبة صديقك · <b>C</b> رجوع.<br>
        يمكنك لمس الأيقونات والمخلوق مباشرة. على الحاسوب: ← أو A، → أو S/Enter، Esc أو D.</p>
        <p class="desc">🌱 المراحل: بيضة ← رضيع (ساعة) ← طفل (12 س) ← مراهق (36 س) ← بالغ.</p>
        <p class="desc">⚡ لعب كثير وسعادة عالية = شخصية رياضية.<br>🍰 إطعام ونوم ونظافة مثالية = شخصية ممتلئة لطيفة.<br>🌀 عناية متذبذبة = شخصية مشاغبة.<br>★ رعاية بلا أي إهمال تفتح الشكل النادر.</p>
        <p class="desc">🛍 اجمع العملات من الألعاب واشترِ أطعمة خاصة وقبعات وخلفيات. 🏅 الأوسمة تمنحك عملات إضافية.</p>
        <p class="desc">💭 أحياناً يتمنى صديقك شيئاً بعينه، حقّقه لتنال مكافأة. 👋 والمس الزوّار لتحصل على هدية. 🤧 الأمراض الموسمية تتبع فصل السنة.</p>
        <p class="desc">🌳 كل جيل جديد يرث صفة من أبيه. البالغ الكبير يستطيع تسليم بيضة للجيل التالي من شاشة العائلة.</p>
        <p class="desc">🔔 فعّل التنبيهات من الزر أعلى الجهاز، و📸 شارك بطاقة صديقك.</p>
        <p class="desc">🏋 درّب القوة أو الذكاء أو السرعة من قائمة اللعب. مهارة ${NP.SECRET_SKILL}+ عند البلوغ تفتح تطوراً سرياً 🔮.</p>
        <p class="desc">🛋 زيّن الغرفة بالأثاث من المتجر. 🎁 هدية كل يوم تكبر مع الأيام المتتالية. 🌙 في رمضان والعيدين ورأس السنة زينة وأزياء محدودة.</p>
        <p class="desc">✏ سمِّ صديقك واقرأ 📔 يومياته من الدفتر. 💾 صدّر نسخة احتياطية من زر ⚙ قبل تغيير هاتفك.</p>
        <p class="desc">⏸ وضع المربّي يجمّد كل شيء أثناء انشغالك. الغياب الطويل يُحسب بلطف، ولا يموت صديقك في غياب أقل من 48 ساعة.</p>`));
    },

    showInfo(html) { this.push(new InfoScreen(this, html)); },

    showNotifySettings() {
      const save = this.app.save, N = NP.Notify;
      this.popToMain();
      if (!N.supported()) {
        const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
        return this.showInfo(`<h3>🔔 التنبيهات</h3><p class="desc">${ios
          ? 'على آيفون تعمل التنبيهات بعد تثبيت نوناتي على الشاشة الرئيسية (زر المشاركة ← «إضافة إلى الشاشة الرئيسية») ثم فتحه من هناك.'
          : 'هذا المتصفح لا يدعم التنبيهات.'}</p>`);
      }
      const on = N.enabled(save);
      this.push(new MenuScreen(this, {
        title: '🔔 التنبيهات',
        desc: on ? 'التنبيهات مفعّلة: يصلك إشعار حين يجوع صديقك أو يمرض أو يتّسخ المكان.'
                 : 'فعّل التنبيهات ليصلك إشعار على الهاتف حين يجوع صديقك أو يمرض. تعمل أفضل حين يكون نوناتي مثبّتاً على الشاشة الرئيسية.',
        items: on ? [{ label: '🔕 إيقاف التنبيهات' }, { label: '🔔 إشعار تجريبي' }] : [{ label: '🔔 تفعيل التنبيهات' }, { label: '✖ ليس الآن' }],
        onSelect: async i => {
          this.pop();
          if (on && i === 0) { N.disable(save); this.app.persist(); this.refreshBadges(); return this.toast('أُوقفت التنبيهات 🔕'); }
          if (on && i === 1) { N.show('نوناتي 🐣', 'هكذا ستصلك التنبيهات!', 'test'); return; }
          if (i !== 0) return;
          const r = await N.enable(save);
          this.app.persist(); this.refreshBadges();
          if (r.ok) { this.toast('فُعّلت التنبيهات 🔔'); N.show('نوناتي 🐣', 'ستصلك التنبيهات عندما يحتاجك صديقك.', 'test'); }
          else this.toast(r.reason === 'denied' ? 'رُفض الإذن. فعّله من إعدادات المتصفح للموقع' : 'التنبيهات غير مدعومة هنا');
        }
      }));
    },

    /** يفحص الأوسمة بعد كل حفظ */
    checkAchievements() {
      const got = NP.Achievements.check(this.app.save);
      got.forEach(a => this.queueToast(`🏅 وسام جديد: ${a.name}${a.coins ? ` · 🪙+${a.coins}` : ''}`));
    },
    queueToast(msg) {
      this.toastQueue.push(msg);
      if (!this.toastBusy) this.flushToasts();
    },
    flushToasts() {
      const msg = this.toastQueue.shift();
      if (!msg) { this.toastBusy = false; return; }
      this.toastBusy = true;
      const delay = this.toastEl.classList.contains('show') ? 2300 : 0;
      setTimeout(() => { Au.play('coin'); this.toast(msg, 2600); setTimeout(() => this.flushToasts(), 2700); }, delay);
    },

    showOverlay(html, cls) {
      this.overlay.innerHTML = html;
      this.overlay.className = 'overlay show' + (cls ? ' ' + cls : '');
    },
    hideOverlay() { this.overlay.className = 'overlay'; this.overlay.innerHTML = ''; },
    hud(text) { this.hudEl.textContent = text; this.hudEl.classList.toggle('show', !!text); },
    toast(msg, ms = 2200) {
      this.toastEl.textContent = msg;
      this.toastEl.classList.add('show');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), ms);
    },
    refreshBadges() {
      const s = this.app.save;
      this.badge.classList.toggle('show', !!s.sitter);
      this.muteBtn.textContent = s.meta.muted ? '🔇' : '🔊';
      this.muteBtn.setAttribute('aria-label', s.meta.muted ? 'تشغيل الصوت' : 'كتم الصوت');
      this.iconEls[ICON_LIST.findIndex(i => i.id === 'sitter')].classList.toggle('on', !!s.sitter);
      const nOn = NP.Notify.enabled(s);
      this.notifyBtn.textContent = nOn ? '🔔' : '🔕';
      this.notifyBtn.setAttribute('aria-label', nOn ? 'التنبيهات مفعّلة' : 'تفعيل التنبيهات');
    },

    applyPalette(pal) {
      if (!pal || pal === this.lastPal) return;
      this.lastPal = pal;
      const st = this.lcd.style;
      st.setProperty('--lcd-bg', pal.bg); st.setProperty('--lcd-fill', pal.fill);
      st.setProperty('--lcd-mid', pal.mid); st.setProperty('--lcd-dark', pal.dark); st.setProperty('--lcd-glow', pal.glow);
      const key = Object.keys(NP.PALETTES).find(k => NP.PALETTES[k] === pal) || 'day';
      document.body.dataset.period = key === 'lightsOff' ? NP.Scene.periodAt(Date.now()) : key;
      this.lcd.dataset.lights = key === 'lightsOff' ? 'off' : 'on';
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', { day: '#7fb0d6', sunset: '#c8775a', night: '#141a33' }[document.body.dataset.period] || '#141a33');
    },

    frame(dt, t) {
      this.t = t;
      const s = this.screen;
      if (s.update) s.update(dt);
      const pal = s.render(this.ctx, t);
      this.applyPalette(pal);
      if (s.live) { this.liveT += dt; if (this.liveT > 1) { this.liveT = 0; s.draw(); } }
    },

    /** يعرض أحداث المحرك للمستخدم */
    onEvents(events, opts = {}) {
      const quiet = !!opts.quiet;
      let evolved = null, died = false;
      events.forEach(ev => {
        switch (ev.type) {
          case 'hatch':
            Au.play('hatch'); this.main.play('hatch', 1.4); this.toast('فقست البيضة! مرحباً نونا 🐣');
            if (!quiet && !this.app.save.pet.name) setTimeout(() => { if (this.screen === this.main) this.push(new NameScreen(this, { welcome: true })); }, 1600);
            break;
          case 'evolve': evolved = ev; break;
          case 'discover': if (ev.id !== 'nona') this.toast(`📖 شخصية جديدة في الدفتر: ${speciesName(ev.id)}`); break;
          case 'sick': if (!quiet) { Au.play('alert'); this.toast('صديقك مريض! 🤒 أعطه الدواء'); } break;
          case 'alert': if (!quiet) { Au.play('alert'); this.toast(ALERT_TEXT[ev.stat]); } break;
          case 'poop': if (!quiet) Au.play('poop'); break;
          case 'exhausted': if (!quiet) { Au.play('sleep'); this.toast('غلبه النعاس فنام 💤'); } break;
          case 'wake': if (!quiet) { Au.play('wake'); this.toast('استيقظ نشيطاً! ☀'); } break;
          case 'death': died = true; break;
          case 'wish': if (!quiet) { Au.play('signal'); this.toast(`💭 ${NP.WISHES[ev.kind].text}`, 2800); } break;
          case 'wishFail': if (!quiet) this.toast('لم تتحقق أمنيته… 😔'); break;
          case 'visitor': if (!quiet) { Au.play('alert'); this.toast(`👋 جاء زائر: ${NP.VISITORS[ev.kind].name}! المسه للترحيب`, 3000); } break;
          case 'visitorLeft': if (!quiet) this.toast(`غادر ${NP.VISITORS[ev.kind].name} 👋`); break;
        }
      });
      // إشعار المرض الموسمي باسمه
      const seasonal = events.find(ev => ev.type === 'sick' && ev.seasonal);
      if (seasonal && !quiet) this.toast(`${NP.SEASONS[seasonal.seasonal].icon} أصابه ${NP.SEASONS[seasonal.seasonal].illness}! الدواء أو الحساء الدافئ يشفيه`, 3200);
      NP.Notify.onEvents(this.app.save, events);
      if (evolved && !died) {
        Au.play('evolve');
        const name = speciesName(evolved.to);
        const path = evolved.path ? ` ${NP.PATHS[evolved.path].icon}` : '';
        if (this.screen === this.main || quiet) {
          this.main.play('evolve', 2.6, { from: evolved.from, to: evolved.to, block: true, onEnd: () => this.toast(`تطوّر إلى ${name}!${path}`, 3000) });
        } else this.toast(`تطوّر إلى ${name}!${path}`, 3000);
      }
      if (died) {
        Au.play('death');
        this.popToMain();
        this.main.view.anim = null;
        this.push(new DeadScreen(this));
      }
      if (events.length) this.app.persist();
    },

    showWelcome(hours, before, after) {
      const rows = STAT_INFO.map(([k, ic, name]) => {
        const d = Math.round(after.stats[k] - before.stats[k]);
        return `<div class="stat"><span>${ic} ${name}</span><div class="bar"><i style="width:${Math.round(after.stats[k])}%"></i></div><b>${d > 0 ? '+' : ''}${d}</b></div>`;
      }).join('');
      this.push(new InfoScreen(this, `<h3>👋 أهلاً بعودتك!</h3><p class="desc">غبت ${E.formatAge(hours)}. هذا ما تغيّر:</p>${rows}`));
    }
  };

  NP.UI = UI;
})(window.NP);
