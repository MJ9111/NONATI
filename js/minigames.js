/* NONATI — minigames.js
 * ثلاث ألعاب مصغرة بواجهة موحّدة:
 *   start() / update(dt) / render(ctx, pal, t) / press(btn) / release(btn) / touch(x, y, down)
 *   hud() → نص أعلى الشاشة،  done → انتهت،  result() → { won, coins, happy, summary }
 */
(function (NP) {
  'use strict';
  const C = NP.CONFIG, S = NP.Sprites;
  const W = C.LCD_W, H = C.LCD_H, GY = C.GROUND_Y;
  const rand = (a, b) => a + Math.random() * (b - a);

  function clearBg(ctx, pal) {
    ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = pal.mid; ctx.fillRect(0, GY, W, 1);
  }

  // ===== 1) يمين أم يسار =====
  class DirectionGame {
    constructor(env) {
      this.species = env.species; this.total = 5; this.round = 0; this.wins = 0;
      this.results = []; this.state = 'guess'; this.t = 0; this.face = 0; this.guessDir = 0; this.done = false;
    }
    static get info() { return { id: 'direction', name: 'يمين أم يسار؟', help: 'خمّن إلى أين سيلتفت صديقك.<br>A = يسار ⬅ · B = يمين ➡<br>أو المس نصف الشاشة.' }; }
    start() { this.state = 'guess'; }
    hud() { return `الجولة ${Math.min(this.round + 1, this.total)}/${this.total} · ✔ ${this.wins}`; }
    guess(d) {
      if (this.state !== 'guess') return;
      this.guessDir = d;
      this.face = Math.random() < 0.5 ? -1 : 1;
      const win = d === this.face;
      this.results.push(win);
      if (win) this.wins++;
      NP.Audio.play(win ? 'coin' : 'miss');
      this.state = 'reveal'; this.t = 0;
    }
    press(btn) { if (btn === 'A') this.guess(-1); else if (btn === 'B') this.guess(1); }
    release() {}
    touch(x, y, down) { if (down) this.guess(x < W / 2 ? -1 : 1); }
    update(dt) {
      this.t += dt;
      if (this.state === 'reveal' && this.t > 1.2) {
        this.round++;
        if (this.round >= this.total) this.done = true; else this.state = 'guess';
      }
    }
    render(ctx, pal, t) {
      clearBg(ctx, pal);
      for (let i = 0; i < this.total; i++) {
        const r = this.results[i], dx = 24 + i * 7, dy = 10;
        ctx.fillStyle = pal.dark;
        if (r === true) ctx.fillRect(dx, dy, 4, 4);
        else if (r === false) { ctx.fillRect(dx, dy, 4, 1); ctx.fillRect(dx, dy + 3, 4, 1); ctx.fillRect(dx, dy, 1, 4); ctx.fillRect(dx + 3, dy, 1, 4); }
        else ctx.fillRect(dx + 1, dy + 1, 2, 2);
      }
      if (this.state === 'guess') {
        S.drawCreature(ctx, this.species, 24, GY - 32, 2, pal, { mood: 'normal', t });
        if (Math.floor(t * 3) % 2) S.drawObj(ctx, 'quest', 56, 14, 1, pal);
        S.drawObj(ctx, 'arrowL', 3, 26, 2, pal);
        S.drawObj(ctx, 'arrowR', 67, 26, 2, pal);
      } else {
        const win = this.results[this.results.length - 1];
        const shift = Math.min(1, this.t * 4) * 14 * this.face;
        S.drawCreature(ctx, this.species, 24 + shift, GY - 32, 2, pal, { mood: win ? 'happy' : 'sad', t, flip: this.face > 0 });
        S.drawObj(ctx, this.face < 0 ? 'arrowL' : 'arrowR', this.face < 0 ? 3 : 67, 26, 2, pal);
        S.drawObj(ctx, this.guessDir < 0 ? 'arrowL' : 'arrowR', this.guessDir < 0 ? 5 : 70, 40, 1, pal, { mono: pal.mid });
      }
    }
    result() {
      const w = this.wins;
      return { won: w >= 3, coins: w * 2, happy: 6 + w * 4, summary: `أصبت ${w} من ${this.total}` };
    }
  }

  // ===== 2) التقاط الطعام =====
  class CatchGame {
    constructor(env) {
      this.species = env.species; this.px = 32; this.lives = 3; this.score = 0; this.items = [];
      this.spawn = 0.4; this.time = 25; this.elapsed = 0; this.left = false; this.right = false;
      this.touchDir = 0; this.flash = 0; this.done = false;
    }
    static get info() { return { id: 'catch', name: 'مطر الطعام', help: 'التقط الطعام 🍎 وتجنّب الصخور.<br>اضغط مطوّلاً: A يسار · B يمين<br>أو المس نصف الشاشة. لديك 3 قلوب.' }; }
    start() {}
    hud() { return `🍎 ${this.score} · ❤ ${this.lives} · ⏱ ${Math.ceil(this.time)}`; }
    press(btn) { if (btn === 'A') this.left = true; if (btn === 'B') this.right = true; }
    release(btn) { if (btn === 'A') this.left = false; if (btn === 'B') this.right = false; }
    touch(x, y, down) { this.touchDir = down ? (x < W / 2 ? -1 : 1) : 0; }
    update(dt) {
      if (this.done) return;
      this.time -= dt; this.elapsed += dt; this.flash = Math.max(0, this.flash - dt);
      const dir = (this.right ? 1 : 0) - (this.left ? 1 : 0) || this.touchDir;
      this.px = Math.max(0, Math.min(W - 16, this.px + dir * 52 * dt));
      this.spawn -= dt;
      if (this.spawn <= 0) {
        this.spawn = Math.max(0.33, 0.85 - this.elapsed * 0.018);
        const rock = Math.random() < 0.28 + this.elapsed * 0.008;
        this.items.push({ x: Math.round(rand(1, W - 6)), y: -5, vy: 16 + this.elapsed * 1.1 + rand(0, 7), rock });
      }
      const top = GY - 14;
      this.items = this.items.filter(it => {
        it.y += it.vy * dt;
        if (it.y + 5 >= top && it.y <= GY && it.x + 4 >= this.px + 1 && it.x <= this.px + 14) {
          if (it.rock) { this.lives--; this.flash = 0.4; NP.Audio.play('hit'); if (navigator.vibrate) navigator.vibrate(60); }
          else { this.score++; NP.Audio.play('coin'); }
          return false;
        }
        return it.y < H;
      });
      if (this.lives <= 0 || this.time <= 0) { this.time = Math.max(0, this.time); this.done = true; }
    }
    render(ctx, pal, t) {
      clearBg(ctx, pal);
      this.items.forEach(it => S.drawObj(ctx, it.rock ? 'rock' : 'apple', it.x, Math.round(it.y), 1, pal));
      if (!(this.flash > 0 && Math.floor(t * 16) % 2)) {
        S.drawCreature(ctx, this.species, Math.round(this.px), GY - 16, 1, pal, { mood: this.flash > 0 ? 'sad' : 'happy', t });
      }
      for (let i = 0; i < this.lives; i++) S.drawObj(ctx, 'heart', 2 + i * 6, 2, 1, pal);
    }
    result() {
      const s = this.score;
      return { won: s >= 10, coins: Math.floor(s / 2), happy: Math.min(25, 5 + Math.round(s * 1.5)), summary: `التقطت ${s} حبة طعام` };
    }
  }

  // ===== 3) ردّ الفعل السريع =====
  class ReactionGame {
    constructor(env) {
      this.species = env.species; this.total = 5; this.round = 0; this.stars = 0; this.done = false;
      this.state = 'wait'; this.timer = rand(1.2, 3.4); this.goAt = 0; this.ms = 0; this.msg = ''; this.last = 0; this.best = null;
    }
    static get info() { return { id: 'reaction', name: 'أسرع ردّ فعل', help: 'انتظر علامة <b>!</b> ثم اضغط B بأسرع ما يمكن (أو المس الشاشة).<br>الضغط المبكر يُحسب خطأ.' }; }
    start() {}
    hud() { return this.state === 'result' ? this.msg : `الجولة ${Math.min(this.round + 1, this.total)}/${this.total} · ⭐ ${this.stars}`; }
    hit() {
      if (this.state === 'wait') {
        this.last = 0; this.msg = 'مبكر جداً! ✋'; NP.Audio.play('miss'); this.toResult();
      } else if (this.state === 'go') {
        this.ms = Math.round(performance.now() - this.goAt);
        this.last = this.ms < 300 ? 3 : this.ms < 450 ? 2 : this.ms < 700 ? 1 : 0;
        this.stars += this.last;
        if (this.best === null || this.ms < this.best) this.best = this.ms;
        this.msg = `${this.ms} ملّي ثانية ${'⭐'.repeat(this.last)}`;
        NP.Audio.play(this.last ? 'coin' : 'miss');
        this.toResult();
      }
    }
    toResult() { this.state = 'result'; this.timer = 1.3; }
    press(btn) { if (btn === 'B' || btn === 'A') this.hit(); }
    release() {}
    touch(x, y, down) { if (down) this.hit(); }
    update(dt) {
      this.timer -= dt;
      if (this.state === 'wait' && this.timer <= 0) { this.state = 'go'; this.goAt = performance.now(); this.timer = 1.0; NP.Audio.play('signal'); }
      else if (this.state === 'go' && this.timer <= 0) { this.last = 0; this.msg = 'بطيء! 🐢'; NP.Audio.play('miss'); this.toResult(); }
      else if (this.state === 'result' && this.timer <= 0) {
        this.round++;
        if (this.round >= this.total) this.done = true;
        else { this.state = 'wait'; this.timer = rand(1.2, 3.4); }
      }
    }
    render(ctx, pal, t) {
      if (this.state === 'go') {
        ctx.fillStyle = pal.dark; ctx.fillRect(0, 0, W, H);
        S.drawObj(ctx, 'excl', 34, 14, 6, pal, { mono: pal.bg });
        return;
      }
      clearBg(ctx, pal);
      const mood = this.state === 'result' ? (this.last ? 'happy' : 'sad') : 'normal';
      S.drawCreature(ctx, this.species, 24, GY - 32, 2, pal, { mood, t });
      if (this.state === 'wait') {
        const dots = Math.floor(t * 3) % 4;
        ctx.fillStyle = pal.dark;
        for (let i = 0; i < dots; i++) ctx.fillRect(58 + i * 4, 18, 2, 2);
      } else {
        for (let i = 0; i < 3; i++) S.drawObj(ctx, i < this.last ? 'starS' : 'starE', 26 + i * 10, 6, 1, pal);
      }
    }
    result() {
      const s = this.stars;
      return { won: s >= 8, coins: s, happy: Math.round(4 + s * 1.4), summary: `جمعت ${s} نجمة${this.best ? ` · أفضل زمن ${this.best}ms` : ''}` };
    }
  }

  NP.MiniGames = [DirectionGame, CatchGame, ReactionGame];
})(window.NP);
