/* NONATI — store.js
 * الربح داخل تطبيق أندرويد فقط: إعلانات بالمكافأة، إعلان بين الألعاب، وشراء العملات و«إزالة الإعلانات» عبر Google Play.
 * في المتصفح (نسخة الويب) لا يوجد NonatiAndroid فتبقى كل هذه الميزات مخفية.
 */
(function (NP) {
  'use strict';
  const B = window.NonatiAndroid;
  const native = !!(B && typeof B.buy === 'function');

  const AD_REWARD = 20;        // عملات كل إعلان بالمكافأة
  const AD_DAILY_LIMIT = 5;    // أقصى عدد إعلانات بالمكافأة في اليوم

  // المنتجات كما تُنشأ في Play Console (المعرّف يجب أن يطابق تماماً)
  const PRODUCTS = [
    { id: 'coins_100',  coins: 100,  icon: '🪙', name: '100 عملة' },
    { id: 'coins_300',  coins: 300,  icon: '💰', name: '300 عملة', tag: 'الأكثر طلباً' },
    { id: 'coins_1000', coins: 1000, icon: '💎', name: '1000 عملة', tag: 'أفضل قيمة' },
    { id: 'remove_ads', removeAds: true, icon: '🚫', name: 'إزالة الإعلانات', tag: 'مرة واحدة للأبد' }
  ];

  let prices = {};           // productId -> السعر المحلي من Google Play
  let pendingAd = null;      // resolve لإعلان المكافأة الجاري
  const listeners = [];

  const today = () => new Date().toISOString().slice(0, 10);
  function meta() { return NP.app.save.meta; }
  function iap() {
    const m = meta();
    if (!m.iap) m.iap = { tokens: [], adDay: null, adCount: 0 };
    return m.iap;
  }

  function adsLeft() {
    const s = iap();
    if (s.adDay !== today()) return AD_DAILY_LIMIT;
    return Math.max(0, AD_DAILY_LIMIT - s.adCount);
  }

  /** يعرض إعلاناً بالمكافأة، ويعيد {ok, coins} أو {ok:false, reason} */
  function watchAd() {
    if (!native) return Promise.resolve({ ok: false, reason: 'web' });
    if (adsLeft() <= 0) return Promise.resolve({ ok: false, reason: 'limit' });
    if (pendingAd) return Promise.resolve({ ok: false, reason: 'busy' });
    return new Promise(resolve => {
      pendingAd = resolve;
      B.showRewarded();
    });
  }

  function onRewarded(earned, reason) {
    const done = pendingAd; pendingAd = null;
    if (!done) return;
    if (!earned) return done({ ok: false, reason: reason || 'cancel' });
    const s = iap();
    if (s.adDay !== today()) { s.adDay = today(); s.adCount = 0; }
    s.adCount++;
    meta().coins += AD_REWARD;
    NP.app.persist();
    done({ ok: true, coins: AD_REWARD });
  }

  function buy(id) {
    if (!native) return false;
    B.buy(id);
    return true;
  }

  /** يستدعيه أندرويد عند اكتمال شراء. token يمنع منح العملات مرتين */
  function onPurchase(id, token) {
    const p = PRODUCTS.find(x => x.id === id);
    const s = iap();
    if (p && !s.tokens.includes(token)) {
      s.tokens.push(token);
      if (s.tokens.length > 200) s.tokens = s.tokens.slice(-200);
      if (p.coins) meta().coins += p.coins;
      NP.app.persist();
      listeners.forEach(fn => fn({ type: 'purchase', product: p }));
    }
    // بعد الحفظ فقط نخبر Google Play بإنهاء الشراء
    B.finishPurchase(id, token);
  }

  function onPurchaseFailed(id, reason) {
    listeners.forEach(fn => fn({ type: 'failed', id, reason }));
  }

  function onProducts(json) {
    try { prices = JSON.parse(json) || {}; } catch (e) { prices = {}; }
    listeners.forEach(fn => fn({ type: 'products' }));
  }

  function onAdsRemoved() { listeners.forEach(fn => fn({ type: 'adsRemoved' })); }

  /** يُستدعى بعد انتهاء لعبة مصغرة: قد يعرض أندرويد إعلاناً بينياً (بحد أدنى للفاصل الزمني) */
  function afterGame() { if (native) B.maybeShowInterstitial(); }

  /** بعد تحميل الحفظ: يبدأ أندرويد بتسليم المشتريات المعلّقة وجلب الأسعار */
  function init() { if (native) B.ready(); }

  NP.Store = {
    init,
    available: () => native,
    adsRemoved: () => native && B.adsRemoved(),
    products: () => PRODUCTS.map(p => Object.assign({ price: prices[p.id] || null }, p)),
    refresh: () => { if (native) B.queryProducts(); },
    adsLeft, watchAd, buy, afterGame,
    on: fn => listeners.push(fn),
    off: fn => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); },
    AD_REWARD, AD_DAILY_LIMIT,
    // نقاط دخول يستدعيها الكود الأصلي في أندرويد
    _native: { onRewarded, onPurchase, onPurchaseFailed, onProducts, onAdsRemoved }
  };
})(window.NP);
