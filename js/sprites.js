/* NONATI — sprites.js
 * رسومات بكسل أصلية (16×16) + رسم الوجه حسب المزاج + أيقونات SVG.
 * رموز الخريطة: '.' فارغ، '#' خط داكن، '+' ظل، 'o' حشوة فاتحة
 */
(function (NP) {
  'use strict';

  const E = '................';
  const SPR = {
    egg: { rows: [E, E, E,
      '......####......',
      '.....#oooo#.....',
      '....#oo+ooo#....',
      '....#o+++oo#....',
      '...#oooooooo#...',
      '...#ooooo+oo#...',
      '...#oooo+++o#...',
      '...#oooooooo#...',
      '...#o+oooooo#...',
      '....#oooooo#....',
      '.....######.....', E, E] },

    grave: { rows: [E, E, E,
      '.....######.....',
      '....#oooooo#....',
      '...#oooooooo#...',
      '...#ooo##ooo#...',
      '...#oo####oo#...',
      '...#ooo##ooo#...',
      '...#ooo##ooo#...',
      '...#oooooooo#...',
      '...#oooooooo#...',
      '..############..',
      '.#++++++++++++#.',
      '################', E] },

    nona: { eyes: [[6, 9], [9, 9]], mouth: [7, 12], rows: [E, E, E, E, E, E, E,
      '.....######.....',
      '....#oooooo#....',
      '...#oooooooo#...',
      '...#oooooooo#...',
      '...#oooooooo#...',
      '...#oooooooo#...',
      '....#oooooo#....',
      '.....######.....', E] },

    piko: { eyes: [[5, 7], [10, 7]], mouth: [7, 10], rows: [E, E, E,
      '....#......#....',
      '...#+#....#+#...',
      '...#oo####oo#...',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '...#oooooooo#...',
      '....########....',
      '....##....##....', E] },

    sprint: { eyes: [[5, 7], [10, 7]], mouth: [7, 10], rows: [E,
      '.......##.......',
      '......#++#......',
      '.....######.....',
      '....#oooooo#....',
      '...#oooooooo#...',
      '...#++++++++#...',
      '...#oooooooo#...',
      '...#oooooooo#...',
      '..##oooooooo##..',
      '.#.#oooooooo#.#.',
      '...#oooooooo#...',
      '....#oooooo#....',
      '.....######.....',
      '.....#....#.....',
      '....##....##....'] },

    mochi: { eyes: [[5, 8], [10, 8]], mouth: [7, 11], rows: [E, E, E, E,
      '......####......',
      '....##oooo##....',
      '...#oooooooo#...',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '.#oooooooooooo#.',
      '.#o++oooooo++o#.',
      '.#oooooooooooo#.',
      '.#oooooooooooo#.',
      '..#oooooooooo#..',
      '...##########...', E] },

    grimmy: { eyes: [[5, 6], [10, 6]], mouth: [7, 9], rows: [E,
      '..#...#..#...#..',
      '..##.##..##.##..',
      '..#+#++##++#+#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '...#oooooooo#...',
      '...#oo+oo+oo#...',
      '....#oooooo#....',
      '.....######.....',
      '....#.#..#.#....', E] },

    volt: { eyes: [[5, 5], [10, 5]], mouth: [7, 8], rows: [
      '.....#....#.....',
      '....#+#..#+#....',
      '....#++##++#....',
      '...#oooooooo#...',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '##.#oooooooo#.##',
      '#+##oooooooo##+#',
      '.#.#oooooooo#.#.',
      '...#++++++++#...',
      '...#oooooooo#...',
      '....########....',
      '....##....##....',
      '...###....###...'] },

    star: { eyes: [[5, 6], [10, 6]], mouth: [7, 9], rows: [
      '.......##.......',
      '......#++#......',
      '...####++####...',
      '....#++++++#....',
      '...#oooooooo#...',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '.##oooooooooo##.',
      '#+#oooooooooo#+#',
      '.##oooooooooo##.',
      '..#oo++++++oo#..',
      '..#oooooooooo#..',
      '...##########...',
      '...##......##...',
      '..###......###..'] },

    pudding: { eyes: [[5, 6], [10, 6]], mouth: [7, 9], rows: [E, E,
      '....##....##....',
      '...#oo#..#oo#...',
      '...#oooooooo#...',
      '..#oooooooooo#..',
      '.#oooooooooooo#.',
      '.#oooooooooooo#.',
      '#oooooooooooooo#',
      '#oo++oooooo++oo#',
      '#oooooooooooooo#',
      '#oooo++++++oooo#',
      '#ooo++++++++ooo#',
      '.#oooooooooooo#.',
      '..############..', E] },

    cloudy: { eyes: [[5, 6], [10, 6]], mouth: [7, 9], rows: [
      '.....######.....',
      '....#......#....',
      '.....######.....',
      '...###oooo###...',
      '..##oooooooo##..',
      '.#oooooooooooo#.',
      '#oooooooooooooo#',
      '#oooooooooooooo#',
      '#oooooooooooooo#',
      '#oo++oooooo++oo#',
      '#oooooooooooooo#',
      '.#oooooooooooo#.',
      '..#oooooooooo#..',
      '.#oo##oooo##oo#.',
      '..##..####..##..', E] },

    bomba: { eyes: [[5, 6], [10, 6]], mouth: [7, 8], rows: [E,
      '..#..........#..',
      '..##........##..',
      '...##......##...',
      '...#oooooooo#...',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#o+oo+oo+oo#..',
      '..#oooooooooo#.#',
      '...#oooooooo#.#.',
      '....########.#..',
      '....#.#..#.#....', E] },

    zigzag: { eyes: [[5, 6], [10, 6]], mouth: [7, 9], rows: [E,
      '.##..........##.',
      '#++#........#++#',
      '.#++#......#++#.',
      '..#++######++#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '...#o+o+o+o+#...',
      '...#oooooooo#...',
      '....########....',
      '...##......##...',
      '..##........##..'] },

    golem: { eyes: [[5, 4], [10, 4]], mouth: [7, 7], rows: [E,
      '....########....',
      '...#oooooooo#...',
      '..#oo+oooo+oo#..',
      '..#oooooooooo#..',
      '.##oooooooooo##.',
      '#+#oooooooooo#+#',
      '#+#o+oooooo+o#+#',
      '#+#oooooooooo#+#',
      '.##oooo++oooo##.',
      '..#oooooooooo#..',
      '..#o+oooooo+o#..',
      '..#oooooooooo#..',
      '..############..',
      '..###......###..',
      '..###......###..'] },

    sage: { eyes: [[5, 7], [10, 7]], mouth: [7, 10], rows: [
      '.......##.......',
      '......#oo#......',
      '.......##.......',
      '.......#........',
      '....########....',
      '...#oooooooo#...',
      '..#o###oo###o#..',
      '..##ooo##ooo##..',
      '..#o###oo###o#..',
      '..#oooooooooo#..',
      '..#oooooooooo#..',
      '...#oooooooo#...',
      '...#++++++++#...',
      '...#++++++++#...',
      '....########....',
      '....##....##....'] },

    comet: { eyes: [[5, 6], [10, 6]], mouth: [7, 9], rows: [E, E,
      '.....######.....',
      '....#oooooo#....',
      '...#oooooooo##..',
      '..#oooooooooo+#.',
      '..#oooooooooo++#',
      '#.#oooooooooo#..',
      '.##oooooooooo#..',
      '#.#oooooooooo#..',
      '..#o++++++++o#..',
      '..#oooooooooo#..',
      '...#oooooooo#...',
      '....########....',
      '...##......##...', E] }
  };

  // أشياء صغيرة داخل المشهد
  const OBJ = {
    poop:   ['.#...', '..#..', '.###.', '#+#+#', '#####'],
    heart:  ['.#.#.', '#####', '#####', '.###.', '..#..'],
    skull:  ['.###.', '#o#o#', '#####', '.#.#.'],
    zz:     ['####', '..#.', '.#..', '####'],
    meal:   ['...#...', '..#o#..', '.#ooo#.', '#ooooo#', '#+++++#', '#######'],
    candy:  ['#.###.#', '##+o+##', '#.###.#'],
    pill:   ['.####.', '#oo++#', '.####.'],
    apple:  ['..#..', '.###.', '#ooo#', '#ooo#', '.###.'],
    rock:   ['.#.#.', '#+#+#', '.#+#.', '#+#+#', '.#.#.'],
    excl:   ['##', '##', '##', '##', '..', '##'],
    sparkle:['..#..', '.....', '#.#.#', '.....', '..#..'],
    arrowL: ['..#..', '.##..', '#####', '.##..', '..#..'],
    arrowR: ['..#..', '..##.', '#####', '..##.', '..#..'],
    quest:  ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'],
    starS:  ['..#..', '.###.', '#####', '.###.', '.#.#.'],
    starE:  ['..#..', '.#.#.', '#...#', '.#.#.', '.#.#.'],
    sun:    ['..###..', '.#ooo#.', '#ooooo#', '#ooooo#', '#ooooo#', '.#ooo#.', '..###..'],
    moon:   ['..###.', '.#oo#.', '#oo#..', '#oo#..', '#ooo#.', '.####.'],
    crack:  ['#..#', '.##.', '#..#'],
    // أطعمة المتجر
    cake:   ['...#...', '.#####.', '#ooooo#', '#+++++#', '#ooooo#', '#######'],
    salad:  ['.#.#.#.', '#+#+#+#', '#######', '#ooooo#', '.#ooo#.', '..###..'],
    juice:  ['.....#.', '.####..', '.#oo#..', '.#++#..', '.#++#..', '.####..'],
    soup:   ['.#.#.#.', '..#.#..', '#######', '#+++++#', '.#ooo#.', '..###..'],
    ball:   ['.###.', '#o#o#', '##o##', '#o#o#', '.###.'],
    bubble: ['.###.', '#o..#', '#...#', '#...#', '.###.'],
    // الزوّار
    bird:   ['..####....', '.#oooo#...', '#o#ooo#...', '#oooooo##.', '.#++ooooo#', '.#+++ooo#.', '..#####...', '...#..#...'],
    birdUp: ['..####.##.', '.#oooo#+#.', '#o#ooo#+#.', '#oooooo##.', '.#ooooooo#', '.#oooooo#.', '..#####...', '...#..#...'],
    snail:  ['......####..', '.....#o++o#.', '#.#..#+oo+#.', '.#...#+o+o#.', '#o#...####..', '#oo########.', '.##########.'],
    ghost:  ['..#####..', '.#ooooo#.', '#ooooooo#', '#o#ooo#o#', '#ooooooo#', '#oo###oo#', '#ooooooo#', '#ooooooo#', '#o#o#o#o#', '.#.#.#.#.'],
    planet: ['...####...', '..#oooo#..', '.#oo++oo#.', '##########', '.#oooooo#.', '..#oooo#..', '...####...'],
    // أثاث الغرفة
    clock:    ['.#####.', '#ooooo#', '#oo#oo#', '#oo#oo#', '#oo##o#', '#ooooo#', '.#####.', '...#...', '..###..'],
    window:   ['############', '#oooo##oooo#', '#oooo##oooo#', '#oooo##oooo#', '############', '#oooo##oooo#', '#oooo##oooo#', '############', '+##########+'],
    painting: ['############', '#oooooooooo#', '#oo##oooooo#', '#oo##ooo#oo#', '#oooooo###o#', '#o#oo#####o#', '#++++++++++#', '############'],
    plant:    ['..#.#..', '.#o#o#.', '#oo#oo#', '.#o#o#.', '..###..', '.#####.', '.#+++#.', '.#+++#.', '..###..'],
    lamp:     ['.#####.', '#ooooo#', '#ooooo#', '#######', '...#...', '...#...', '...#...', '...#...', '...#...', '...#...', '..###..', '.#####.'],
    toybox:   ['....#..#....', '...#o##o#...', '...#oooo#...', '############', '#++++++++++#', '#+o+o+o+o++#', '#++++++++++#', '#++++++++++#', '############'],
    teddy:    ['##.....##', '#o#####o#', '.#ooooo#.', '.#o#o#o#.', '.#oo#oo#.', '..#####..', '.#ooooo#.', '#ooooooo#', '#oo#o#oo#', '.##...##.'],
    cushion:  ['..##########..', '.#oooooooooo#.', '#oo++oooo++oo#', '#oooooooooooo#', '.#oooooooooo#.', '..##########..'],
    // زينة المناسبات والتدريب
    lantern:  ['..#..', '.###.', '#o+o#', '#+o+#', '#o+o#', '.###.', '..#..'],
    balloon:  ['.###.', '#oo+#', '#ooo#', '#ooo#', '.###.', '..#..', '..#..', '.#...', '..#..'],
    dumbbell: ['##.....##', '#########', '##.....##'],
    book:     ['.##.##.', '#oo#oo#', '#oo#oo#', '#oo#oo#', '#######'],
    gift:     ['.#.#.', '#####', '#o#o#', '#o#o#', '#####'],
    palm:   ['.##..##.', '#++##++#', '.#.##.#.', '...#....', '...#....', '...#....', '...#....', '..###...']
  };

  // القبعات: الصف الأخير يجلس فوق أعلى صف في رسم المخلوق
  const HATS = {
    party:  ['...#...', '..#o#..', '..#+#..', '.#ooo#.', '.#+++#.', '#ooooo#', '#######'],
    beanie: ['...##...', '..#++#..', '.#oooo#.', '#oooooo#', '#+#+#+##'],
    flower: ['.#.#.', '#o#o#', '.#+#.', '#o#o#', '.#.#.', '..#..'],
    bow:    ['##.....##', '#o#...#o#', '#oo#+#oo#', '#o#...#o#', '##.....##'],
    tophat: ['..####..', '..#oo#..', '..#oo#..', '..#++#..', '########'],
    crown:  ['#..#..#', '##.#.##', '#o#o#o#', '#ooooo#', '#######'],
    taqiya:  ['...##...', '....#...', '..####..', '.#oooo#.', '#o+o+o+#', '########'],
    tarbush: ['..####.', '..#++#.', '..#++##', '.#++++#', '.#++++#', '.######'],
    starhat: ['...#...', '..###..', '...#...', '..#o#..', '.#ooo#.', '#+o+o+#', '#######'],
    firehat: ['#..#..#', '.#.#.#.', '..###..', '..#o#..', '.#o+o#.', '#o+o+o#', '#######']
  };

  // أعلى صف ومركزه في كل رسم (لتثبيت القبعة)
  const headCache = {};
  function headOf(id) {
    if (headCache[id]) return headCache[id];
    const rows = SPR[id].rows;
    for (let r = 0; r < rows.length; r++) {
      // نتجاهل الزوائد الرفيعة (أذن أو قرن أو شعر) ونبحث عن أول صف فيه رأس متصل
      if (/####|oooo/.test(rows[r])) {
        const a = rows[r].indexOf('#'), b = rows[r].lastIndexOf('#');
        return (headCache[id] = { row: r, cx: (a + b + 1) / 2 });
      }
    }
    return (headCache[id] = { row: 0, cx: 8 });
  }

  function drawHat(ctx, id, hat, x, y, scale, pal) {
    const rows = HATS[hat];
    if (!rows || !SPR[id]) return;
    const h = headOf(id), w = rows[0].length;
    const hx = x + Math.round((h.cx - w / 2) * scale);
    const hy = y + (h.row - rows.length + 1) * scale;
    drawBitmap(ctx, rows, hx, hy, scale, pal);
  }

  function colorOf(ch, pal) {
    if (ch === '#') return pal.dark;
    if (ch === '+') return pal.mid;
    if (ch === 'o') return pal.fill;
    return null;
  }

  /** يرسم خريطة بكسل عامة */
  function drawBitmap(ctx, rows, x, y, scale, pal, opts = {}) {
    const w = rows[0].length;
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < w; c++) {
        const ch = rows[r][c];
        if (ch === '.') continue;
        let col = opts.silhouette ? (opts.silColor || pal.mid) : colorOf(ch, pal);
        if (opts.mono) col = opts.mono;
        const cc = opts.flip ? (w - 1 - c) : c;
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(x + cc * scale), Math.round(y + r * scale), scale, scale);
      }
    }
  }

  /** وجه المخلوق: يُرسم فوق الجسم حسب المزاج */
  function drawFace(ctx, sp, mood, x, y, scale, pal, t, flip) {
    if (!sp.eyes) return;
    const put = (px, py, col) => {
      const cx = flip ? 15 - px : px;
      ctx.fillStyle = col || pal.dark;
      ctx.fillRect(x + cx * scale, y + py * scale, scale, scale);
    };
    const [[e1, ey], [e2]] = sp.eyes;
    const [mx, my] = sp.mouth;
    const both = fn => { fn(e1); fn(e2); };
    const blink = (Math.floor(t * 1000) % 3800) < 140;

    switch (mood) {
      case 'happy':
        both(e => { put(e - 1, ey + 1); put(e, ey); put(e + 1, ey + 1); });
        put(mx - 1, my); put(mx + 2, my); put(mx, my + 1); put(mx + 1, my + 1);
        break;
      case 'eat': {
        both(e => { put(e - 1, ey + 1); put(e, ey); put(e + 1, ey + 1); });
        const open = Math.floor(t * 6) % 2 === 0;
        put(mx, my); put(mx + 1, my);
        if (open) { put(mx, my + 1); put(mx + 1, my + 1); }
        break;
      }
      case 'sleep':
        both(e => { put(e - 1, ey + 1); put(e, ey + 1); put(e + 1, ey + 1); });
        put(mx, my);
        break;
      case 'sick':
      case 'dead':
        both(e => { put(e - 1, ey); put(e + 1, ey); put(e, ey + 1); put(e - 1, ey + 2); put(e + 1, ey + 2); });
        put(mx - 1, my + 1); put(mx, my); put(mx + 1, my + 1); put(mx + 2, my);
        break;
      case 'sad':
        both(e => { put(e, ey); put(e, ey + 1); });
        put(e1 - 1, ey + 2 + (Math.floor(t * 2) % 2), pal.mid);
        put(mx - 1, my + 1); put(mx, my); put(mx + 1, my); put(mx + 2, my + 1);
        break;
      case 'hungry':
        both(e => { if (blink) { put(e, ey + 1); } else { put(e, ey); put(e, ey + 1); } });
        put(mx, my); put(mx + 1, my); put(mx, my + 1); put(mx + 1, my + 1);
        break;
      case 'refuse':
        both(e => { put(e - 1, ey); put(e, ey + 1); put(e + 1, ey); });
        put(mx - 1, my); put(mx, my); put(mx + 1, my); put(mx + 2, my);
        break;
      default:
        both(e => { if (blink) { put(e, ey + 1); } else { put(e, ey); put(e, ey + 1); } });
        put(mx, my); put(mx + 1, my);
    }
  }

  /** يرسم مخلوقاً كاملاً (جسم + وجه) */
  function drawCreature(ctx, id, x, y, scale, pal, opts = {}) {
    const sp = SPR[id];
    if (!sp) return;
    drawBitmap(ctx, sp.rows, x, y, scale, pal, opts);
    if (!opts.silhouette) drawFace(ctx, sp, opts.mood || 'normal', x, y, scale, pal, opts.t || 0, opts.flip);
    if (opts.hat && !opts.silhouette && id !== 'egg' && id !== 'grave') drawHat(ctx, id, opts.hat, x, y, scale, pal);
  }

  function drawObj(ctx, name, x, y, scale, pal, opts) {
    drawBitmap(ctx, OBJ[name], x, y, scale || 1, pal, opts);
  }

  /** صورة مصغرة لدفتر التجميع */
  function thumbnail(id, pal, silhouette, scale = 4, hat) {
    const pad = hat ? 7 : 0;
    const cv = document.createElement('canvas');
    cv.width = 16 * scale; cv.height = (16 + pad) * scale;
    const ctx = cv.getContext('2d');
    drawCreature(ctx, id, 0, pad * scale, scale, pal, { silhouette, silColor: pal.dark, mood: 'happy', hat });
    return cv;
  }

  /** أيقونة شيء صغير (طعام أو قبعة) كصورة */
  function objThumb(name, pal, scale = 4, isHat) {
    const rows = isHat ? HATS[name] : OBJ[name];
    const cv = document.createElement('canvas');
    cv.width = rows[0].length * scale; cv.height = rows.length * scale;
    drawBitmap(cv.getContext('2d'), rows, 0, 0, scale, pal);
    return cv;
  }

  // أيقونات القائمة 8×8 → SVG بلون currentColor
  const ICONS = {
    feed:  ['...#....', '..#.....', '.##.##..', '#######.', '#######.', '#######.', '.#####..', '..#.#...'],
    play:  ['..####..', '.#....#.', '#.#..#.#', '#..##..#', '#..##..#', '#.#..#.#', '.#....#.', '..####..'],
    clean: ['...#....', '...#....', '..###...', '.#####..', '##.####.', '##..###.', '.#####..', '..###...'],
    light: ['..####..', '.#....#.', '#..##..#', '#......#', '.#....#.', '..####..', '..####..', '...##...'],
    med:   ['..####..', '..#..#..', '###..###', '#......#', '#......#', '###..###', '..#..#..', '..####..'],
    stats: ['........', '......#.', '......#.', '....#.#.', '....#.#.', '..#.#.#.', '..#.#.#.', '########'],
    dex:   ['.##..##.', '#..##..#', '#..##..#', '#..##..#', '#..##..#', '#..##..#', '.##..##.', '...##...'],
    sitter:['..####..', '.#....#.', '#..#...#', '#..#...#', '#..###.#', '#......#', '.#....#.', '..####..'],
    shop:  ['..####..', '.#....#.', '########', '#......#', '#.#..#.#', '#......#', '#......#', '########'],
    family:['...##...', '..####..', '...##...', '#######.', '#..#..#.', '#..#..#.', '##.##.##', '##.##.##']
  };

  function iconSVG(name) {
    const rows = ICONS[name];
    let rects = '';
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '#') rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`;
    }));
    return `<svg viewBox="0 0 8 8" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }

  NP.Sprites = { SPR, OBJ, HATS, drawBitmap, drawCreature, drawFace, drawObj, drawHat, thumbnail, objThumb, iconSVG };
})(window.NP);
