/* NONATI — ui.js
 * طبقة العرض والتحكم: الشاشات (رئيسية، قوائم، حالة، دفتر، ألعاب، نهاية)، الأيقونات، والإدخال.
 * تستدعي NP.Engine للأفعال ولا تحسب المنطق بنفسها.
 */
(function (NP) {
  'use strict';
  const E = NP.Engine, A = E.Actions, Au = NP.Audio, C = NP.CONFIG;

  const ICON_LIST = [
    { id: 'feed', label: 'طعام' }, { id: 'play', label: 'لعب' }, { id: 'clean', label: 'تنظيف' }, { id: 'light', label: 'نوم' },
    { id: 'med', label: 'دواء' }, { id: 'stats', label: 'الحالة' }, { id: 'dex', label: 'الدفتر' }, { id: 'sitter', label: 'المربّي' }
  ];

  const REASONS = {
    asleep: 'صديقك نائم… شششش 💤', full: 'شبعان! لا يريد المزيد', coins: 'لا تملك عملات كافية 🪙',
    alreadyClean: 'المكان نظيف أصلاً ✨', notTired: 'ليس متعباً الآن', notSick: 'ليس مريضاً! لا يحتاج دواء',
    egg: 'البيضة لم تفقس بعد 🥚', sick: 'مريض! أعطه الدواء أولاً 💊', tired: 'متعب جداً للعب، دعه ينام'
  };
  const STAT_INFO = [
    ['hunger', '🍙', 'الشبع'], ['happy', '💛', 'السعادة'], ['hygiene', '🫧', 'النظافة'], ['energy', '⚡', 'الطاقة'], ['health', '❤', 'الصحة']
  ];
  const ALERT_TEXT = { hunger: 'جائع! 🍙', happy: 'يشعر بالملل والحزن 😢', hygiene: 'المكان متّسخ! 🫧' };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const speciesName = id => (NP.SPECIES[id] ? NP.SPECIES[id].name : 'بيضة');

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
      const r = A.pet(this.save, Date.now());
      if (!r.ok) { if (r.reason === 'egg') { Au.play('tap'); this.ui.toast('البيضة دافئة… 🥚'); } else this.refuse(r.reason); return; }
      Au.play(r.cooldown ? 'tap' : 'happy');
      this.play('hearts', 1.1);
      this.ui.app.persist();
    }

    activate(id) {
      const ui = this.ui, save = this.save, p = save.pet;
      const eggOk = ['stats', 'dex', 'sitter'];
      if (p.stage === 'egg' && !eggOk.includes(id)) return this.refuse('egg');
      Au.play('ok');
      switch (id) {
        case 'feed':
          ui.push(new MenuScreen(ui, {
            title: '🍙 إطعام',
            items: [
              { label: '🍙 وجبة', sub: 'الشبع +30' },
              { label: '🍬 حلوى', sub: `السعادة +15 · ${C.SNACK_COST} 🪙 (لديك ${save.meta.coins})` }
            ],
            onSelect: i => {
              ui.pop();
              const r = i === 0 ? A.feedMeal(save) : A.feedSnack(save);
              if (!r.ok) return this.refuse(r.reason);
              Au.play('eat');
              this.play('eat', 1.6, { item: i === 0 ? 'meal' : 'candy', block: true, onEnd: () => { if (i === 1) { Au.play('happy'); this.play('hearts', 1); } } });
              ui.app.persist();
            }
          }));
          break;
        case 'play': {
          const r = A.canPlay(save);
          if (!r.ok) return this.refuse(r.reason);
          ui.push(new MenuScreen(ui, {
            title: '🎮 اختر لعبة',
            items: NP.MiniGames.map(G => ({ label: G.info.name, sub: '' })),
            onSelect: i => { ui.pop(); ui.push(new GameScreen(ui, NP.MiniGames[i])); }
          }));
          break;
        }
        case 'clean': {
          const r = A.clean(save);
          if (!r.ok) return this.refuse(r.reason);
          Au.play('clean');
          this.play('clean', 1.3, { poops: r.poops, block: true, onEnd: () => { ui.toast('نظيف ولامع! ✨'); } });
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
          this.play('heal', 1.6, { block: true, onEnd: () => ui.toast('تعافى تماماً! 💊') });
          ui.app.persist();
          break;
        }
        case 'stats': ui.push(new StatsScreen(ui)); break;
        case 'dex': ui.push(new DexScreen(ui)); break;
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
        const flags = [p.sick ? '🤒 مريض' : '', p.asleep ? '💤 نائم' : '', p.poops ? `💩 ×${p.poops}` : '', save.sitter ? '⏸ المربّي' : ''].filter(Boolean).join(' · ');
        html = `<h3>📊 المؤشرات</h3>${rows}<p class="flags">${flags || '😊 كل شيء على ما يرام'}</p>`;
      } else {
        const path = p.path ? `${NP.PATHS[p.path].icon} ${NP.PATHS[p.path].name}` : '— لم يتحدد بعد';
        const ev = p.stage !== 'egg' && p.stage !== 'dead' ? E.evaluate(p.care) : null;
        html = `<h3>📜 البطاقة</h3>
          <dl class="info">
            <dt>الاسم</dt><dd>${speciesName(p.species)}</dd>
            <dt>المرحلة</dt><dd>${NP.STAGES[p.stage]}</dd>
            <dt>المسار</dt><dd>${path}</dd>
            <dt>العمر</dt><dd>${E.formatAge(p.ageHours)}</dd>
            <dt>الجيل</dt><dd>${p.generation}</dd>
            <dt>الوزن</dt><dd>${p.weight} غ</dd>
            <dt>العملات</dt><dd>🪙 ${save.meta.coins}</dd>
            <dt>اتجاه النمو</dt><dd>${ev ? `⚡${ev.active} · 🍰${ev.comfy} · ⚠${ev.mistakes}` : '—'}</dd>
          </dl>`;
      }
      this.ui.showOverlay(`${html}<p class="hint">B الصفحة التالية (${this.page + 1}/2) · C رجوع</p>`);
    }
    press(btn) {
      if (btn === 'A' || btn === 'B') { this.page = (this.page + 1) % 2; Au.play('nav'); this.draw(); }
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
             <dt>المسار</dt><dd>${sp.path ? NP.PATHS[sp.path].icon + ' ' + NP.PATHS[sp.path].name + (sp.elite ? ' ★' : '') : 'مشترك'}</dd>
             <dt>أعلى عمر</dt><dd>${E.formatAge(d.bestAge)}</dd>
             <dt>أول ظهور</dt><dd>الجيل ${d.firstGen}</dd>
             <dt>مرات التربية</dt><dd>${d.count}</dd></dl>`
          : `<img class="big" src="${thumb(id, pal, true)}" alt=""><h3>؟؟؟</h3>
             <p class="desc">شخصية غامضة لم تُكتشف بعد.${sp.path ? `<br>تلميح: ${NP.PATHS[sp.path].hint}${sp.elite ? ' بلا أي إهمال' : ''}.` : ''}</p>`;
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
      A.applyGame(this.ui.app.save, r);
      this.ui.app.persist();
      this.ui.hud('');
      Au.play(r.won ? 'win' : 'lose');
      this.ui.showOverlay(`<h3>${r.won ? '🏆 فوز رائع!' : '🙂 محاولة جيدة'}</h3><p class="desc">${r.summary}</p>
        <p class="reward">💛 +${r.happy} سعادة &nbsp; 🪙 +${r.coins}</p>
        <ul class="menu"><li data-idx="0" class="sel"><span>↩ عودة</span></li></ul>`);
    }
    exit() { this.ui.hud(''); }
    press(btn) {
      if (this.phase === 'intro') { if (btn === 'C') { Au.play('back'); this.ui.pop(); } else this.begin(); }
      else if (this.phase === 'play') { if (btn === 'C') { Au.play('back'); this.ui.pop(); this.ui.toast('انسحبت من اللعبة'); } else this.game.press(btn); }
      else { Au.play('ok'); this.ui.pop(); }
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
      this.ui.showOverlay(`<div class="dead"><h3>🕊 وداعاً ${speciesName(p.species)}</h3>
        <p class="desc">رحل بسبب ${p.cause || 'الإهمال'} بعد ${E.formatAge(p.ageHours)} — الجيل ${p.generation}.<br>بقي في دفتر التجميع إلى الأبد.</p>
        <ul class="menu"><li data-idx="0" class="sel"><span>🥚 ابدأ جيلاً جديداً</span></li></ul></div>`, 'dim');
    }
    press(btn) { if (btn === 'B') this.restart(); }
    overlayTap() { this.restart(); }
    restart() {
      const ui = this.ui;
      A.newGeneration(ui.app.save);
      ui.app.persist();
      ui.main.view.anim = null; ui.main.view.x = 24;
      ui.stack = [ui.main];
      ui.main.enter();
      ui.refreshBadges();
      Au.play('hatch');
      ui.toast(`الجيل ${ui.app.save.meta.generation}: بيضة جديدة! 🥚`);
    }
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
        (i < 4 ? top : bottom).appendChild(b);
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
      window.addEventListener('keydown', e => {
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
      document.getElementById('helpBtn').addEventListener('click', () => { Au.unlock(); Au.play('ok'); this.showHelp(); });
      // منع التكبير بالنقر المزدوج والقائمة الطويلة
      document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
      document.addEventListener('gesturestart', e => e.preventDefault());
      document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
      document.addEventListener('selectstart', e => e.preventDefault());
    },

    showHelp() {
      this.popToMain();
      this.push(new InfoScreen(this, `<h3>❓ كيف ألعب</h3>
        <p class="desc"><b>A</b> تنقّل بين الأيقونات · <b>B</b> تأكيد أو مداعبة صديقك · <b>C</b> رجوع.<br>
        يمكنك لمس الأيقونات والمخلوق مباشرة. على الحاسوب: ← أو A، → أو S/Enter، Esc أو D.</p>
        <p class="desc">🌱 المراحل: بيضة ← رضيع (ساعة) ← طفل (12 س) ← مراهق (36 س) ← بالغ.</p>
        <p class="desc">⚡ لعب كثير وسعادة عالية = شخصية رياضية.<br>🍰 إطعام ونوم ونظافة مثالية = شخصية ممتلئة لطيفة.<br>🌀 عناية متذبذبة = شخصية مشاغبة.<br>★ رعاية بلا أي إهمال تفتح الشكل النادر.</p>
        <p class="desc">⏸ وضع المربّي يجمّد كل شيء أثناء انشغالك. الغياب الطويل يُحسب بلطف، ولا يموت صديقك في غياب أقل من 48 ساعة.</p>`));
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
      this.iconEls[7].classList.toggle('on', !!s.sitter);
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
            break;
          case 'evolve': evolved = ev; break;
          case 'discover': if (ev.id !== 'nona') this.toast(`📖 شخصية جديدة في الدفتر: ${speciesName(ev.id)}`); break;
          case 'sick': if (!quiet) { Au.play('alert'); this.toast('صديقك مريض! 🤒 أعطه الدواء'); } break;
          case 'alert': if (!quiet) { Au.play('alert'); this.toast(ALERT_TEXT[ev.stat]); } break;
          case 'poop': if (!quiet) Au.play('poop'); break;
          case 'exhausted': if (!quiet) { Au.play('sleep'); this.toast('غلبه النعاس فنام 💤'); } break;
          case 'wake': if (!quiet) { Au.play('wake'); this.toast('استيقظ نشيطاً! ☀'); } break;
          case 'death': died = true; break;
        }
      });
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
