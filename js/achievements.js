/* NONATI — achievements.js
 * الأوسمة: شروط بسيطة تُفحص بعد كل حفظ، وكل وسام يمنح عملات مرة واحدة.
 */
(function (NP) {
  'use strict';
  const has = (dex, pred) => Object.keys(dex).some(id => NP.SPECIES[id] && pred(NP.SPECIES[id]));

  const RULES = {
    hatch:    m => !!m.dex.nona,
    teen:     m => has(m.dex, s => s.stage === 'teen'),
    adult:    m => has(m.dex, s => s.stage === 'adult'),
    elite:    m => has(m.dex, s => s.elite),
    dexAll:   m => NP.DEX_ORDER.every(id => m.dex[id]),
    games10:  m => m.totalGames >= 10,
    games50:  m => m.totalGames >= 50,
    allGames: m => Object.keys(m.gamesPlayed).length >= NP.MiniGames.length,
    memory:   m => !!m.flags.memory,
    jumper:   m => !!m.flags.jumper,
    rich:     m => m.coins >= 150,
    shopper:  m => m.bought >= 1,
    fashion:  m => m.hats.length >= 3,
    wishes5:  m => m.wishesDone >= 5,
    visitor:  m => m.visitorsMet >= 1,
    seasonal: m => m.curedSeasonal >= 1,
    gen3:     m => m.generation >= 3,
    share:    m => m.shared >= 1,
    named:    m => !!m.flags.named,
    trainer:  (m, save) => Object.values(save.pet.skills || {}).some(v => v >= 50),
    secret:   m => has(m.dex, s => !!s.secret),
    decorator:m => Object.values(m.room || {}).filter(Boolean).length >= 3,
    streak7:  m => (m.daily.best || 0) >= 7,
    eventHat: m => NP.SHOP.hat.some(h => h.event && m.hats.includes(h.id)),
    backup:   m => m.exported >= 1
  };

  /** يفحص الشروط ويعيد الأوسمة الجديدة (ويضيف مكافأتها) */
  function check(save) {
    const m = save.meta, got = [];
    NP.ACHIEVEMENTS.forEach(a => {
      if (m.ach[a.id] || !RULES[a.id] || !RULES[a.id](m, save)) return;
      m.ach[a.id] = Date.now();
      m.coins += a.coins;
      got.push(a);
    });
    return got;
  }

  const count = save => NP.ACHIEVEMENTS.filter(a => save.meta.ach[a.id]).length;

  NP.Achievements = { check, count };
})(window.NP);
