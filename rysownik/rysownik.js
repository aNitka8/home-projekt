(function () {
  'use strict';
  var READ = 'https://swiat-efki-zdjecia.aanita.workers.dev/plan', busy = false;
  var PHONE = '+48 602 847 698', MAIL = 'aanita@onet.pl';
  /* pierwsze 13 widać od razu, reszta pod „Więcej…” */
  var TYPES = [['salon', 'Salon', 5, 4], ['kuchnia', 'Kuchnia', 3.5, 3], ['lazienka', 'Łazienka', 2.5, 2], ['sypialnia', 'Sypialnia', 3.5, 3.5], ['pokoj', 'Pokój', 3, 3.5],
    ['garderoba', 'Garderoba', 2, 1.8], ['kotlownia', 'Pom. techniczne', 2, 2], ['wc', 'WC', 1.2, 1.5], ['korytarz', 'Korytarz', 1.5, 4], ['hol', 'Hol', 2.5, 3], ['wiatrolap', 'Wiatrołap', 2, 1.8], ['schody', 'Schody', 1.2, 3],
    ['garaz', 'Garaż', 3.5, 6], ['taras', 'Taras', 4, 3], ['spizarnia', 'Spiżarnia', 1.5, 1.5], ['gabinet', 'Gabinet', 3, 2.5], ['jadalnia', 'Jadalnia', 3, 3]];
  var COLORS = { salon: '#d8efe9', jadalnia: '#d8efe9', kuchnia: '#fdeccb', spizarnia: '#fdeccb', lazienka: '#dbe8f8', wc: '#dbe8f8', sypialnia: '#f6e0e6', pokoj: '#e8e2f4', gabinet: '#e8e2f4',
    garderoba: '#e4f0d4', taras: '#e4f0d4', korytarz: '#eeeeea', wiatrolap: '#eeeeea', hol: '#eeeeea', schody: '#eeeeea', kotlownia: '#f1ead9', garaz: '#e3e6e8' };
  var ASK = ['plot', 'roof', 'heat', 'when'];
  /* gotowe domy: lista pomieszczeń na piętrach; układ liczy arrange() */
  var SAMPLES = {
    parter: ['salon kuchnia sypialnia pokoj garderoba wiatrolap lazienka kotlownia'],
    pietro: ['salon kuchnia wiatrolap lazienka kotlownia pokoj schody', 'sypialnia pokoj pokoj lazienka garderoba schody']
  };
  var KEY = 'rysownik-klienta', NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var outline = null, floor = 0, rooms = [], sel = null, past = [], next = 1, view = null, drag = null, rec = null, ready = null, timer = null;
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s) { rooms = s.rooms; next = s.next; outline = s.outline || null; $('who').value = s.who || ''; $('notes').value = s.notes || ''; ASK.forEach(function (id) { $(id).value = (s.ask || {})[id] || ''; }); rooms.forEach(function (r) { r.f = r.f || 0; }); } } catch (e) {}

  function answers() { var a = {}; ASK.forEach(function (id) { a[id] = $(id).value; }); return a; }
  function onFloor(f) { return rooms.filter(function (r) { return r.f === f; }); }
  function store() { try { localStorage.setItem(KEY, JSON.stringify({ rooms: rooms, outline: outline, next: next, who: $('who').value, notes: $('notes').value, ask: answers() })); } catch (e) {} }
  /* każda zmiana zapamiętuje stan do „cofnij” i kończy samoczynne układanie (arrange włącza je z powrotem) */
  function snapshot() { past.push(JSON.stringify({ rooms: rooms, outline: outline })); if (past.length > 40) past.shift(); rooms.forEach(function (r) { delete r.auto; }); }
  function isAuto(f) { return !outline && onFloor(f).every(function (r) { return r.auto; }); }
  /* układa piętro w porządny prostokąt: większe pokoje u góry, mniejsze na dole, w środku korytarz */
  function arrange(f) {
    var here = onFloor(f).filter(function (r) { return !r.corr; });
    var outside = { garaz: 1, taras: 1 }, small = { lazienka: 1, wc: 1, kotlownia: 1, garderoba: 1, spizarnia: 1, wiatrolap: 1, hol: 1, schody: 1 };
    var top = [], bottom = [], extra = [];
    here.forEach(function (r) { (outside[r.key] ? extra : small[r.key] ? bottom : top).push(r); });
    var HT = 4, HB = 3;
    here.forEach(function (r) { if (!r.area) r.area = r.w * r.h; });
    function width(list, h) { return list.reduce(function (a, r) { return a + r.area / h; }, 0); }
    for (var i = top.length - 1; i >= 0 && top.length > (bottom.length ? 1 : 2); i--) { /* wyrównaj długość obu pasów */
      var r = top[i]; if (r.key === 'salon') continue;
      var now = Math.abs(width(top, HT) - width(bottom, HB));
      var then = Math.abs(width(top, HT) - r.area / HT - width(bottom, HB) - r.area / HB);
      if (then < now) bottom.push(top.splice(i, 1)[0]);
    }
    var two = top.length && bottom.length;
    var W = two ? (width(top, HT) * HT + width(bottom, HB) * HB) / (HT + HB) : top.length ? width(top, HT) : width(bottom, HB);
    var low = f ? onFloor(0).filter(function (r) { return !outside[r.key]; }) : []; /* piętro tak szerokie jak parter */
    if (low.length) W = Math.max.apply(0, low.map(function (r) { return r.x + r.w; })) - Math.min.apply(0, low.map(function (r) { return r.x; }));
    W = Math.max(3, r1(W));
    function row(list, y, h, inner, outer) {
      var sum = width(list, h), at = 0, x = 0;
      list.forEach(function (r) {
        at += r.area / h; var end = r1(at / sum * W);
        r.x = x; r.y = y; r.w = r1(end - x); r.h = h; x = end; r.o = [];
        if (two) r.o.push({ type: 'drzwi', side: inner });
        if (r.key === 'wiatrolap') r.o.push({ type: 'drzwi', side: outer });
        else if (!{ garderoba: 1, spizarnia: 1, wc: 1, schody: 1, kotlownia: 1 }[r.key]) r.o.push({ type: 'okno', side: outer });
      });
    }
    rooms = rooms.filter(function (r) { return !(r.f === f && r.corr); });
    var yb = top.length ? HT + (two ? 1.2 : 0) : 0;
    if (top.length) row(top, 0, HT, 'dol', 'gora');
    if (bottom.length) row(bottom, yb, HB, 'gora', 'dol');
    if (two) rooms.push({ id: next++, f: f, key: 'korytarz', name: 'Korytarz', x: 0, y: HT, w: W, h: 1.2, o: [], corr: 1 });
    var salon = top.filter(function (r) { return r.key === 'salon'; })[0];
    if (salon && salon.x === 0) salon.o.push({ type: 'okno', side: 'lewo' });
    var total = (top.length ? HT : 0) + (two ? 1.2 : 0) + (bottom.length ? HB : 0), gx = two || top.length || bottom.length ? W : 0, tx = salon ? salon.x : 0;
    extra.forEach(function (r) {
      if (r.key === 'garaz') { r.x = gx; r.y = 0; r.w = 3.5; r.h = Math.max(6, r1(total)); gx = r1(gx + 3.5); }
      else { r.x = tx; r.y = -3; r.w = 4; r.h = 3; tx += 4; }
      r.o = [];
    });
    onFloor(f).forEach(function (r) { r.auto = 1; });
  }
  function r1(n) { return Math.round(n * 10) / 10; }
  function num(n) { return n.toFixed(2).replace('.', ','); }
  function len(n) { return String(Math.round(n * 100) / 100).replace('.', ','); }
  function byId(id) { return rooms.filter(function (r) { return r.id === id; })[0]; }
  function pick(q) {
    if (!q) return byId(sel) || onFloor(floor).slice(-1)[0];
    var list = rooms.filter(function (r) { return r.key === q.key; }), here = list.filter(function (r) { return r.f === floor; });
    if (!q.no && here.length) list = here;
    return q.no ? list[q.no - 1] : list.filter(function (r) { return r.id === sel; })[0] || list[list.length - 1];
  }
  function hits(a, b) { return a.f === b.f && a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01; }
  function place(room, ref, side) {
    if (!ref) { room.x = 0; room.y = 0; return; }
    side = side || 'prawo';
    room.x = side === 'prawo' ? ref.x + ref.w : side === 'lewo' ? ref.x - room.w : ref.x;
    room.y = side === 'dol' ? ref.y + ref.h : side === 'gora' ? ref.y - room.h : ref.y;
    function busy() { return rooms.filter(function (r) { return r !== room && hits(room, r); })[0]; }
    for (var i = 0, other; i < 60 && (other = busy()); i++) {
      if (side === 'prawo') room.x = other.x + other.w; else if (side === 'lewo') room.x = other.x - room.w;
      else if (side === 'dol') room.y = other.y + other.h; else room.y = other.y - room.h;
    }
  }
  function label(r) {
    var same = rooms.filter(function (x) { return x.name === r.name; });
    return r.name + (same.length > 1 ? ' ' + (same.indexOf(r) + 1) : '');
  }
  function sizeOk(w, h) { return w >= 0.8 && h >= 0.8 && w <= 30 && h <= 30; }
  var BAD = 'Bok pomieszczenia musi mieć od 0,8 do 30 m.';

  /* bez wskazanej strony: miejsce przy którejś ścianie, po którym dom zostaje najbardziej zwarty */
  function fit(room) {
    var here = onFloor(room.f), best = null;
    if (!here.length) { var low = room.f ? onFloor(0) : []; room.x = low.length ? bounds(low).x : 0; room.y = low.length ? bounds(low).y : 0; return; }
    here.forEach(function (q) {
      [[q.x + q.w, q.y], [q.x + q.w, q.y + q.h - room.h], [q.x, q.y + q.h], [q.x + q.w - room.w, q.y + q.h], [q.x - room.w, q.y], [q.x, q.y - room.h]].forEach(function (p) {
        room.x = r1(p[0]); room.y = r1(p[1]);
        if (here.some(function (r) { return hits(room, r); })) return;
        var b = bounds(here.concat(room)), score = b.w * b.h + Math.pow(b.w - b.h * 1.3, 2) + (q.id === sel ? -0.5 : 0);
        if (!best || score < best.score) best = { x: room.x, y: room.y, score: score };
      });
    });
    if (best) { room.x = best.x; room.y = best.y; } else place(room, here[here.length - 1], 'prawo');
  }
  /* ---------- obrys budynku: pomieszczenia muszą się w nim mieścić (taras może być na zewnątrz) ---------- */
  function within(r) { return !outline || r.key === 'taras' || (r.x >= -0.01 && r.y >= -0.01 && r.x + r.w <= outline.w + 0.01 && r.y + r.h <= outline.h + 0.01); }
  function free(r) { return within(r) && !onFloor(r.f).some(function (q) { return q !== r && hits(r, q); }); }
  function clamp(r) {
    if (!outline || r.key === 'taras') return;
    r.w = Math.min(r.w, outline.w); r.h = Math.min(r.h, outline.h);
    r.x = r1(Math.max(0, Math.min(r.x, outline.w - r.w))); r.y = r1(Math.max(0, Math.min(r.y, outline.h - r.h)));
  }
  function left(f) { return Math.max(0, outline.w * outline.h - area(onFloor(f))); }
  /* szuka miejsca: róg, strona innego pomieszczenia, ściana budynku albo pierwsza wolna luka od góry */
  function inOutline(room, base, side, corner, flex, near) {
    var W = outline.w, H = outline.h, w0 = room.w, h0 = room.h;
    function spots(w, h) {
      if (corner) return [[corner.h === 'prawo' ? W - w : 0, corner.v === 'dol' ? H - h : 0]];
      if (base) {
        var by = { prawo: [[base.x + base.w, base.y], [base.x + base.w, base.y + base.h - h]], dol: [[base.x, base.y + base.h], [base.x + base.w - w, base.y + base.h]],
          lewo: [[base.x - w, base.y], [base.x - w, base.y + base.h - h]], gora: [[base.x, base.y - h], [base.x + base.w - w, base.y - h]] };
        if (side) return by[side];
        if (near) return by.prawo.concat(by.dol, by.lewo, by.gora);
      }
      if (side) return [[side === 'prawo' ? W - w : 0, side === 'dol' ? H - h : 0]];
      var xs = [0, W - w], ys = [0, H - h], out = [];
      onFloor(room.f).forEach(function (q) { xs.push(q.x, q.x + q.w, q.x - w); ys.push(q.y, q.y + q.h, q.y - h); });
      ys.forEach(function (y) { xs.forEach(function (x) { out.push([x, y]); }); });
      return out.sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
    }
    var sizes = [[w0, h0]];
    if (flex) { /* bez podanych wymiarów: można obrócić albo zmniejszyć */
      sizes.push([h0, w0]);
      if (base && side) sizes.push([side === 'prawo' ? Math.min(w0, W - base.x - base.w) : side === 'lewo' ? Math.min(w0, base.x) : Math.min(w0, W - base.x),
        side === 'dol' ? Math.min(h0, H - base.y - base.h) : side === 'gora' ? Math.min(h0, base.y) : Math.min(h0, H - base.y)]);
      [0.85, 0.7, 0.55].forEach(function (k) { sizes.push([w0 * k, h0 * k], [h0 * k, w0 * k]); });
    }
    for (var i = 0; i < sizes.length; i++) {
      var w = r1(sizes[i][0]), h = r1(sizes[i][1]);
      if (w < 0.8 || h < 0.8) continue;
      var list = spots(w, h);
      for (var j = 0; j < list.length; j++) {
        room.w = w; room.h = h; room.x = r1(list[j][0]); room.y = r1(list[j][1]);
        if (free(room)) return true;
      }
    }
    room.w = w0; room.h = h0; return false;
  }
  /* nowe wymiary: pokoje przyległe idą za ścianą, a kolidujące są odsuwane; false = nie mieści się w obrysie */
  function resize(r, w, h) {
    var before = JSON.stringify(rooms), here = onFloor(r.f).filter(function (q) { return q.key !== 'taras'; });
    [['x', 'w', 'y', 'h', w], ['y', 'h', 'x', 'w', h]].forEach(function (a) {
      var p = a[0], size = a[1], o = a[2], other = a[3], d = r1(a[4] - r[size]);
      if (!d) return;
      var chain = [r];
      for (var i = 0; i < chain.length; i++) here.forEach(function (q) {
        var c = chain[i];
        if (chain.indexOf(q) < 0 && Math.abs(q[p] - (c[p] + c[size])) < 0.05 && Math.min(c[o] + c[other], q[o] + q[other]) - Math.max(c[o], q[o]) > 0.05) chain.push(q);
      });
      r[size] = a[4];
      var moved = chain.slice(1);
      moved.forEach(function (q) { q[p] = r1(q[p] + d); });
      /* przy zmniejszaniu: jeśli dosunięcie coś by nałożyło, sąsiedzi zostają (robi się przerwa) */
      if (d < 0 && moved.some(function (q) { return here.some(function (z) { return z !== q && hits(q, z); }); })) moved.forEach(function (q) { q[p] = r1(q[p] - d); });
      if (d > 0) { /* odsuń to, na co pokoje teraz weszły */
        var queue = chain.slice();
        for (var j = 0; j < queue.length && j < 200; j++) here.forEach(function (z) {
          var q = queue[j];
          if (z !== r && z !== q && hits(q, z) && z[p] >= q[p]) { z[p] = r1(q[p] + q[size]); queue.push(z); }
        });
      }
    });
    if (rooms.every(within)) return true;
    var old = JSON.parse(before);
    rooms.forEach(function (q, i) { q.x = old[i].x; q.y = old[i].y; q.w = old[i].w; q.h = old[i].h; });
    return false;
  }
  function add(type, w, h, side, ref, corner) {
    var given = w != null;
    var d = TYPES.filter(function (t) { return t[0] === type.key; })[0];
    if (w == null) { w = d[2]; h = d[3]; }
    if (!sizeOk(w, h)) return BAD;
    var room = { id: next++, f: floor, key: type.key, name: type.name, w: w, h: h, x: 0, y: 0, o: [], area: w * h };
    var base = ref || byId(sel) || onFloor(floor).slice(-1)[0];
    if (base && base.f !== floor) base = null;
    if (outline && room.key !== 'taras') {
      if (!inOutline(room, ref || side ? base : null, side, corner, !given, !!ref))
        return 'Nie mieści się: ' + type.name + ' ' + len(w) + ' × ' + len(h) + ' m. Wolne zostało ' + num(left(floor)) + ' m². Powiedz mniejszy wymiar albo inne miejsce.';
    } else {
      if (!side && ref && base) side = ['prawo', 'dol', 'lewo', 'gora'].filter(function (s) { place(room, base, s); return Math.abs(room.x - base.x) <= base.w + 0.01 && Math.abs(room.y - base.y) <= base.h + 0.01; })[0] || 'prawo';
      if (side && base) place(room, base, side); else fit(room);
    }
    rooms.push(room); sel = room.id;
    return 'Dodałam: ' + label(room) + ' ' + len(room.w) + ' × ' + len(room.h) + ' m.';
  }
  function neighbour(r, side) {
    return rooms.filter(function (q) {
      if (q === r || q.f !== r.f) return false;
      var ox = Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x), oy = Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y);
      return side === 'prawo' ? Math.abs(r.x + r.w - q.x) < 0.05 && oy > 0.5 : side === 'lewo' ? Math.abs(q.x + q.w - r.x) < 0.05 && oy > 0.5 :
        side === 'dol' ? Math.abs(r.y + r.h - q.y) < 0.05 && ox > 0.5 : Math.abs(q.y + q.h - r.y) < 0.05 && ox > 0.5;
    })[0];
  }
  var SIDES = { gora: 'na górze', dol: 'na dole', lewo: 'po lewej', prawo: 'po prawej' };
  function opening(r, type, side) {
    if (!side) {
      var used = r.o.map(function (o) { return o.side; });
      var free = ['dol', 'prawo', 'gora', 'lewo'].filter(function (s) { return used.indexOf(s) < 0; });
      var good = free.filter(function (s) { return type === 'drzwi' ? neighbour(r, s) : !neighbour(r, s); });
      side = good[0] || free[0] || 'dol';
    }
    r.o = r.o.filter(function (o) { return o.side !== side; });
    r.o.push({ type: type, side: side });
    sel = r.id;
    return (type === 'okno' ? 'Okno ' : 'Drzwi ') + SIDES[side] + ' – ' + label(r) + '.';
  }

  function act(c) {
    if (c.do === 'cofnij') return undo();
    if (c.do === 'nieznane') return 'Nie zrozumiałam: „' + c.text + '”. Powiedz np. „salon 5 na 4”.';
    if (c.do === 'pietro') { floor = c.f; sel = null; return floor ? 'Piętro.' : 'Parter.'; }
    if (c.f != null && c.f !== floor) { floor = c.f; sel = null; }
    if (c.do === 'skala') {
      if (!rooms.length) return 'Najpierw narysuj albo wczytaj dom.';
      var box = bounds(rooms), k = c.m / (c.axis === 'w' ? box.w : box.h);
      if (!(c.m >= 3 && c.m <= 60)) return 'Podaj wymiar domu od 3 do 60 m.';
      snapshot(); if (outline) outline = { w: r1(outline.w * k), h: r1(outline.h * k) };
      rooms.forEach(function (r) { var x2 = r1((r.x + r.w - box.x) * k), y2 = r1((r.y + r.h - box.y) * k); r.x = r1((r.x - box.x) * k); r.y = r1((r.y - box.y) * k); r.w = r1(x2 - r.x); r.h = r1(y2 - r.y); });
      return 'Przeskalowałam dom: ' + (c.axis === 'w' ? 'szerokość ' : 'długość ') + len(c.m) + ' m.';
    }
    if (c.do === 'obrys') {
      if (c.w == null) { if (!outline) return 'Nie ma obrysu.'; snapshot(); outline = null; return 'Usunęłam obrys budynku.'; }
      if (!(c.w >= 3 && c.w <= 60 && c.h >= 3 && c.h <= 60)) return 'Bok budynku musi mieć od 3 do 60 m.';
      snapshot();
      var inside = rooms.filter(function (r) { return r.key !== 'taras'; });
      if (inside.length) {
        var mx = Math.min.apply(0, inside.map(function (r) { return r.x; })), my = Math.min.apply(0, inside.map(function (r) { return r.y; }));
        rooms.forEach(function (r) { r.x = r1(r.x - mx); r.y = r1(r.y - my); });
      }
      outline = { w: c.w, h: c.h };
      return 'Budynek ' + len(c.w) + ' × ' + len(c.h) + ' m. ' + (rooms.every(within) ? 'Teraz dyktuj pomieszczenia, np. „salon 5 na 4 w lewym górnym rogu”.' : 'Uwaga: część pomieszczeń wystaje poza obrys.');
    }
    if (c.do === 'wyczysc') { snapshot(); outline = null; rooms = []; sel = null; return 'Wyczyściłam rysunek. „Cofnij” przywróci.'; }
    if (c.do === 'dodaj') {
      var tidy = c.w == null && !c.side && !c.ref && !c.corner && isAuto(floor); snapshot(); var said = [];
      for (var i = 0; i < (c.n || 1); i++) said.push(add(c.room, c.w, c.h, i ? null : c.side, c.ref ? pick(c.ref) : null, i ? null : c.corner));
      if (tidy) arrange(floor);
      return said.join(' ');
    }
    var r = pick(c.room);
    var keep = c.do === 'usun' && r && isAuto(r.f);
    if (!r) return 'Nie ma jeszcze takiego pomieszczenia.';
    if (c.do === 'rozmiar' && !sizeOk(c.w, c.h)) return BAD;
    if (c.do === 'przesun' && !c.side) return 'W którą stronę? Np. „przesuń kuchnię w prawo o metr”.';
    snapshot(); if (r.f !== floor) floor = r.f;
    if (c.do === 'obroc') { var t = r.w; r.w = r.h; r.h = t; r.o.forEach(function (o) { o.side = { gora: 'lewo', lewo: 'gora', dol: 'prawo', prawo: 'dol' }[o.side]; }); clamp(r); sel = r.id; return 'Obróciłam: ' + label(r) + '.'; }
    if (c.do === 'usun') { var gone = label(r); rooms.splice(rooms.indexOf(r), 1); sel = null; if (keep) arrange(floor); return 'Usunęłam: ' + gone + '.'; }
    if (c.do === 'usunOtwory') { r.o = []; return 'Usunęłam okna i drzwi – ' + label(r) + '.'; }
    if (c.do === 'otwor') return opening(r, c.type, c.side);
    if (c.do === 'rozmiar') {
      sel = r.id;
      if (!resize(r, c.w, c.h)) { past.pop(); return 'Nie mieści się w budynku. Zmniejsz inny pokój albo powiększ budynek.'; }
      r.area = c.w * c.h; return label(r) + ': ' + len(c.w) + ' × ' + len(c.h) + ' m.';
    }
    if (c.do === 'przestaw') {
      var to = pick(c.ref);
      if (!to || to === r) return 'Nie wiem, obok czego przestawić.';
      if (outline) { var was = [r.x, r.y]; if (!inOutline(r, to, c.side, null, false)) { r.x = was[0]; r.y = was[1]; return 'Po tej stronie się nie mieści.'; } } else place(r, to, c.side);
      sel = r.id; return 'Przestawiłam: ' + label(r) + '.';
    }
    r.x = r1(r.x + (c.side === 'prawo' ? c.by : c.side === 'lewo' ? -c.by : 0));
    r.y = r1(r.y + (c.side === 'dol' ? c.by : c.side === 'gora' ? -c.by : 0));
    clamp(r); sel = r.id; return 'Przesunęłam: ' + label(r) + '.';
  }
  /* strzałki: o pół metra, a gdy obok stoi inny pokój – zamiana miejscami (albo przeskok za niego) */
  var DIR = { lewo: [-1, 0], prawo: [1, 0], gora: [0, -1], dol: [0, 1] };
  function step(r, side) {
    var d = DIR[side], x = r.x, y = r.y, n = neighbour(r, side);
    if (!n) {
      r.x = r1(x + d[0] * 0.5); r.y = r1(y + d[1] * 0.5);
      var other = onFloor(r.f).filter(function (q) { return q !== r && hits(r, q); })[0];
      if (!other) return within(r);
      n = other; r.x = x; r.y = y;
    }
    var nx = n.x, ny = n.y; /* 1. zamiana kolejności w rzędzie */
    if (side === 'lewo') { r.x = nx; n.x = r1(nx + r.w); } else if (side === 'prawo') { n.x = x; r.x = r1(x + n.w); }
    else if (side === 'gora') { r.y = ny; n.y = r1(ny + r.h); } else { n.y = y; r.y = r1(y + n.h); }
    if (free(r) && free(n)) return true;
    n.x = nx; n.y = ny; r.x = x; r.y = y;
    place(r, n, side); r.x = r1(r.x); r.y = r1(r.y); /* 2. przeskok za sąsiada */
    if (within(r)) return true;
    r.x = x; r.y = y; return false;
  }
  function undo() { if (!past.length) return 'Nie ma czego cofać.'; var last = JSON.parse(past.pop()); rooms = last.rooms; outline = last.outline; sel = null; return 'Cofnęłam.'; }
  function command(text) { say(window.parse(text).map(act).join(' ')); draw(); }
  function say(m) { $('msg').textContent = m; }

  /* ---------- rysunek ---------- */
  function node(tag, a, text) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; return e; }
  function bounds(rooms) {
    if (outline) rooms = rooms.concat({ x: 0, y: 0, w: outline.w, h: outline.h });
    if (!rooms.length) return { x: 0, y: 0, w: 8, h: 6 };
    var x = Math.min.apply(0, rooms.map(function (r) { return r.x; })), y = Math.min.apply(0, rooms.map(function (r) { return r.y; }));
    return { x: x, y: y, w: Math.max.apply(0, rooms.map(function (r) { return r.x + r.w; })) - x, h: Math.max.apply(0, rooms.map(function (r) { return r.y + r.h; })) - y };
  }
  function plan(svg, b, marked, f, under, brief) {
    var all = onFloor(f), S = 100, u = Math.max(b.w, b.h, 6) * S / 500; /* wielkość napisów zależy od wielkości domu */
    if (outline) svg.appendChild(node('rect', { x: 0, y: 0, width: outline.w * S, height: outline.h * S, fill: '#eef7f7', stroke: '#1c6f7a', 'stroke-width': 12, 'stroke-dasharray': '40 22', 'pointer-events': 'none' }));
    (under || []).forEach(function (r) { svg.appendChild(node('rect', { x: r.x * S, y: r.y * S, width: r.w * S, height: r.h * S, fill: 'none', stroke: '#9dbcc0', 'stroke-width': 5, 'stroke-dasharray': '22 16', 'pointer-events': 'none' })); });
    all.forEach(function (r) {
      var g = node('g', { 'data-id': r.id }), x = r.x * S, y = r.y * S, w = r.w * S, h = r.h * S;
      g.appendChild(node('rect', { x: x, y: y, width: w, height: h, fill: COLORS[r.key] || '#eeeeea', stroke: '#17353a', 'stroke-width': 14 }));
      if (marked === r.id) g.appendChild(node('rect', { x: x + 9, y: y + 9, width: Math.max(0, w - 18), height: Math.max(0, h - 18), fill: 'none', stroke: '#1c6f7a', 'stroke-width': 6, 'stroke-dasharray': '30 18', 'pointer-events': 'none' }));
      if (r.key === 'schody') for (var k = 1, n = Math.round(Math.max(w, h) / 28); k < n; k++)
        g.appendChild(node('path', { d: h > w ? 'M' + x + ' ' + (y + k * h / n) + 'h' + w : 'M' + (x + k * w / n) + ' ' + y + 'v' + h, stroke: '#9aa5a8', 'stroke-width': 4, fill: 'none' }));
      svg.appendChild(g);
    });
    all.forEach(function (r) {
      r.o.forEach(function (o) {
        var flat = o.side === 'gora' || o.side === 'dol', n = neighbour(r, o.side);
        var from = flat ? r.x : r.y, to = from + (flat ? r.w : r.h);
        if (n && o.type === 'drzwi') { from = Math.max(from, flat ? n.x : n.y); to = Math.min(to, flat ? n.x + n.w : n.y + n.h); }
        var size = Math.min(o.type === 'okno' ? 1.5 : 0.9, (to - from) * 0.8) * S, a = (from + to) / 2 * S - size / 2;
        var line = (o.side === 'gora' ? r.y : o.side === 'dol' ? r.y + r.h : o.side === 'lewo' ? r.x : r.x + r.w) * S;
        var P = function (along, off) { return flat ? along + ' ' + (line + off) : (line + off) + ' ' + along; };
        if (o.type === 'okno') {
          svg.appendChild(node('path', { d: 'M' + P(a, -10) + 'L' + P(a + size, -10) + 'L' + P(a + size, 10) + 'L' + P(a, 10) + 'Z M' + P(a, 0) + 'L' + P(a + size, 0), fill: '#cfeaf0', stroke: '#14302f', 'stroke-width': 3 }));
        } else {
          var inward = o.side === 'gora' || o.side === 'lewo' ? 1 : -1, sweep = (flat ? inward < 0 : inward > 0) ? 1 : 0;
          svg.appendChild(node('path', { d: 'M' + P(a, 0) + 'L' + P(a + size, 0), stroke: '#ffffff', 'stroke-width': 18, fill: 'none' }));
          svg.appendChild(node('path', { d: 'M' + P(a, 0) + 'L' + P(a, inward * size) + 'A' + size + ' ' + size + ' 0 0 ' + sweep + ' ' + P(a + size, 0), stroke: '#1c6f7a', 'stroke-width': 5, fill: 'none' }));
        }
      });
    });
    /* wymiary pokoju przy ścianach, w stylu wymiaru zewnętrznego. Same wybierają ścianę i miejsce, gdzie nie ma drzwi, okna ani napisu pokoju. */
    function ovl(A, B) { return Math.max(0, Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x)) * Math.max(0, Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y)); }
    function blockers(r) { /* miejsca zajęte przy ścianach: łuk drzwi, okno, napis pokoju */
      var x = r.x * S, y = r.y * S, w = r.w * S, h = r.h * S, out = [];
      r.o.forEach(function (o) {
        var flat = o.side === 'gora' || o.side === 'dol', n = neighbour(r, o.side), from = flat ? r.x : r.y, to = from + (flat ? r.w : r.h);
        if (n && o.type === 'drzwi') { from = Math.max(from, flat ? n.x : n.y); to = Math.min(to, flat ? n.x + n.w : n.y + n.h); }
        var size = Math.min(o.type === 'okno' ? 1.5 : 0.9, (to - from) * 0.8) * S, a = (from + to) / 2 * S - size / 2, depth = o.type === 'okno' ? 16 : size + 10;
        out.push(flat ? { x: a - 6, y: o.side === 'gora' ? y : y + h - depth, w: size + 12, h: depth } : { x: o.side === 'lewo' ? x : x + w - depth, y: a - 6, w: depth, h: size + 12 });
      });
      var name = label(r), rows = (name.length > 11 && name.indexOf(' ') > 0 ? 2 : 1) + 1, size = Math.min(16 * u, w / 7.5, h / (rows + 1.2)), tw = Math.max(name.length / (rows > 2 ? 2 : 1), 9) * 0.6 * size;
      out.push({ x: x + w / 2 - tw / 2, y: y + h / 2 - rows * size * 0.65, w: tw, h: rows * size * 1.3 });
      return out;
    }
    all.forEach(function (r) {
      var x = r.x * S, y = r.y * S, w = r.w * S, h = r.h * S, fs = Math.min(12 * u, w / 7, h / 7), e = 17 * u + 14, t = 4 * u, k = 10 * u, gap = t + 2 * u;
      if (fs < 6 * u) return; /* pokój za mały na wymiary */
      var bl = blockers(r), tx = len(r.w) + ' m', ty = len(r.h) + ' m', twx = tx.length * 0.6 * fs, twy = ty.length * 0.6 * fs, best = null;
      function hit(rc) { return bl.reduce(function (a, b) { return a + ovl(rc, b); }, 0); }
      ['T', 'B'].forEach(function (hs) { ['L', 'R'].forEach(function (vs) {
        var hy = hs === 'T' ? y + e : y + h - e, vx = vs === 'L' ? x + e : x + w - e, y0 = hs === 'T' ? y + e + k : y + k, y1 = hs === 'T' ? y + h - k : y + h - e - k;
        var lines = hit({ x: x + k, y: hy - t, w: w - 2 * k, h: 2 * t }) + hit({ x: vx - t, y: y0, w: 2 * t, h: y1 - y0 }), pick = function (n, make) { /* najlepsze miejsce napisu wzdłuż linii */
          var bestF = null; [0.5, 0.35, 0.65, 0.2, 0.8].forEach(function (f, i) { var c = hit(make(f)) * 4 + i * 30; if (!bestF || c < bestF.c) bestF = { f: f, c: c }; }); return bestF; };
        var ph = pick(0, function (f) { var cx = x + k + f * (w - 2 * k); return { x: cx - twx / 2, y: hs === 'T' ? hy - gap - fs : hy + gap, w: twx, h: fs }; });
        var pv = pick(0, function (f) { var cy = y0 + f * (y1 - y0); return { x: vs === 'L' ? vx - gap - fs : vx + gap, y: cy - twy / 2, w: fs, h: twy }; });
        var score = lines + ph.c + pv.c + (hs === 'B' ? 20 : 0) + (vs === 'R' ? 20 : 0);
        if (!best || score < best.score) best = { score: score, hs: hs, vs: vs, hy: hy, vx: vx, y0: y0, y1: y1, fh: ph.f, fv: pv.f };
      }); });
      var col = '#a33a10', halo = COLORS[r.key] || '#eeeeea', ft = { 'font-size': fs, 'font-family': 'sans-serif', fill: col, 'text-anchor': 'middle', stroke: halo, 'stroke-width': fs / 3.5, 'stroke-linejoin': 'round', 'paint-order': 'stroke', 'pointer-events': 'none' };
      svg.appendChild(node('path', { d: 'M' + (x + k) + ' ' + best.hy + 'H' + (x + w - k) + 'M' + (x + k) + ' ' + (best.hy - t) + 'v' + 2 * t + 'M' + (x + w - k) + ' ' + (best.hy - t) + 'v' + 2 * t +
        'M' + best.vx + ' ' + best.y0 + 'V' + best.y1 + 'M' + (best.vx - t) + ' ' + best.y0 + 'h' + 2 * t + 'M' + (best.vx - t) + ' ' + best.y1 + 'h' + 2 * t, stroke: col, 'stroke-width': 1.6 * u, fill: 'none', 'pointer-events': 'none' }));
      svg.appendChild(node('text', Object.assign({ x: x + k + best.fh * (w - 2 * k), y: best.hs === 'T' ? best.hy - gap : best.hy + gap + fs * 0.8 }, ft), tx));
      svg.appendChild(node('text', Object.assign({ transform: 'translate(' + (best.vs === 'L' ? best.vx - gap : best.vx + gap + fs * 0.8) + ' ' + (best.y0 + best.fv * (best.y1 - best.y0)) + ') rotate(-90)' }, ft), ty));
    });
    /* napisy na wierzchu, z białą obwódką, żeby łuk drzwi ich nie przecinał */
    all.forEach(function (r) {
      var x = r.x * S, y = r.y * S, w = r.w * S, h = r.h * S, name = label(r), cut = name.length > 11 ? name.indexOf(' ') : -1;
      var rows = (cut > 0 ? [name.slice(0, cut), name.slice(cut + 1)] : [name]).map(function (t) { return [t, 400]; }); /* długa nazwa w dwóch linijkach */
      rows.push([num(r.w * r.h) + ' m²', brief ? 400 : 700]);
      var size = Math.min((brief ? 16 : 15) * u, w / 7.5, h / (rows.length + 1.2));
      rows.forEach(function (t, i) {
        svg.appendChild(node('text', { x: x + w / 2, y: y + h / 2 + (i - rows.length / 2 + 0.8) * size * 1.2, 'font-size': size, 'font-weight': t[1], 'font-family': 'sans-serif', 'text-anchor': 'middle', fill: '#14302f',
          stroke: COLORS[r.key] || '#eeeeea', 'stroke-width': size / 3, 'stroke-linejoin': 'round', 'paint-order': 'stroke', 'pointer-events': 'none' }, t[0]));
      });
    });
    if (all.length || outline) {
      var x = b.x * S, y = b.y * S, w = b.w * S, h = b.h * S, d = 32 * u, t = 10 * u;
      svg.appendChild(node('path', { d: 'M' + x + ' ' + (y - d) + 'h' + w + 'M' + x + ' ' + (y - d - t) + 'v' + 2 * t + 'M' + (x + w) + ' ' + (y - d - t) + 'v' + 2 * t +
        'M' + (x - d) + ' ' + y + 'v' + h + 'M' + (x - d - t) + ' ' + y + 'h' + 2 * t + 'M' + (x - d - t) + ' ' + (y + h) + 'h' + 2 * t, stroke: '#a33a10', 'stroke-width': 2 * u, fill: 'none' }));
      var font = { 'font-size': 15 * u, 'font-family': 'sans-serif', fill: '#a33a10', 'text-anchor': 'middle' };
      svg.appendChild(node('text', Object.assign({ x: x + w / 2, y: y - d - 7 * u }, font), len(b.w) + ' m'));
      svg.appendChild(node('text', Object.assign({ transform: 'translate(' + (x - d - 7 * u) + ' ' + (y + h / 2) + ') rotate(-90)' }, font), len(b.h) + ' m'));
    }
    var picked = all.filter(function (r) { return r.id === marked; })[0];
    if (picked) { /* uchwyt do powiększania palcem */
      var hx = (picked.x + picked.w) * S, hy = (picked.y + picked.h) * S, hand = node('g', { 'data-size': picked.id });
      hand.appendChild(node('circle', { cx: hx, cy: hy, r: 34 * u, fill: 'transparent' }));
      hand.appendChild(node('circle', { cx: hx, cy: hy, r: 15 * u, fill: '#f2b705', stroke: '#0b4f58', 'stroke-width': 3 * u }));
      hand.appendChild(node('path', { d: 'M' + (hx - 6 * u) + ' ' + (hy - 6 * u) + 'L' + (hx + 6 * u) + ' ' + (hy + 6 * u) + 'M' + (hx - 6 * u) + ' ' + hy + 'v' + (-6 * u) + 'h' + 6 * u + 'M' + (hx + 6 * u) + ' ' + hy + 'v' + 6 * u + 'h' + (-6 * u), stroke: '#14302f', 'stroke-width': 2.5 * u, fill: 'none' }));
      svg.appendChild(hand);
    }
    var m = 65 * u;
    return { x: b.x * S - m, y: b.y * S - m, w: b.w * S + m + 20 * u, h: b.h * S + m + 20 * u };
  }
  function draw() {
    var svg = $('plan'); svg.textContent = '';
    var low = floor ? onFloor(0) : [];
    var v = plan(svg, bounds(onFloor(floor).concat(low)), sel, floor, low, true);
    if (!drag) view = v; /* podczas przeciągania widok stoi w miejscu */
    svg.setAttribute('viewBox', view.x + ' ' + view.y + ' ' + view.w + ' ' + view.h);
    $('empty').hidden = onFloor(floor).length > 0 || !!outline;
    $('outOff').hidden = !outline;
    if (outline && document.activeElement !== $('outW') && document.activeElement !== $('outH')) { $('outW').value = len(outline.w); $('outH').value = len(outline.h); }
    if (!outline) $('outInfo').textContent = ''; else $('outInfo').textContent = 'Budynek ' + num(outline.w * outline.h) + ' m² · zajęte ' + num(area(onFloor(floor))) + ' m² · wolne ' + num(left(floor)) + ' m²';
    Array.prototype.forEach.call(document.querySelectorAll('[data-floor]'), function (b) { b.classList.toggle('on', +b.getAttribute('data-floor') === floor); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-count]'), function (e) {
      var n = onFloor(floor).filter(function (r) { return r.key === e.getAttribute('data-count'); }).length;
      e.textContent = n; e.previousSibling.disabled = !n; e.parentNode.classList.toggle('has', n > 0);
    });
    var r = byId(sel);
    $('selected').hidden = !r;
    $('hint').hidden = !!r;
    $('quick').hidden = !r; if (r) $('quickName').textContent = label(r);
    if (r) { $('selName').textContent = label(r); $('nameIn').value = r.name; $('selW').value = len(r.w); $('selH').value = len(r.h); $('selType').value = r.key; }
    var n = rooms.filter(function (r) { return r.key !== 'taras'; }).length, taras = rooms.filter(function (r) { return r.key === 'taras'; }).reduce(function (a, r) { return a + r.w * r.h; }, 0);
    $('total').textContent = 'Powierzchnia razem: ' + num(area(rooms)) + ' m²';
    var small = document.createElement('small');
    small.textContent = 'Pomieszczeń: ' + n + (onFloor(1).length ? ' · parter ' + num(area(onFloor(0))) + ' m² · piętro ' + num(area(onFloor(1))) + ' m²' : '') + (taras ? ' · taras osobno ' + num(taras) + ' m²' : '');
    $('total').appendChild(small);
    $('badge').textContent = 'Razem ' + num(area(rooms)) + ' m²'; $('badge').hidden = !rooms.length;
    var list = $('list'); list.textContent = '';
    function row(a, b, cls) { var tr = list.insertRow(); tr.className = cls || ''; tr.insertCell().textContent = a; tr.insertCell().textContent = b; }
    [0, 1].forEach(function (f) {
      var here = onFloor(f); if (!here.length) return;
      if (onFloor(1).length) row(f ? 'Piętro' : 'Parter', num(area(here)) + ' m²', 'sum');
      here.forEach(function (r) {
        row(label(r), len(r.w) + ' × ' + len(r.h) + ' m · ' + num(r.w * r.h) + ' m²  ✏️', 'edit');
        list.rows[list.rows.length - 1].addEventListener('click', function () { sel = r.id; floor = r.f; draw(); $('selected').scrollIntoView({ block: 'center' }); });
      });
    });
    if (rooms.length) row('Razem (bez tarasu)', num(area(rooms)) + ' m²', 'sum');
    else row('Jeszcze nic tu nie ma.', '');
    store();
    if (!drag) prepare();
  }

  function area(list) { return list.reduce(function (a, r) { return a + (r.key === 'taras' ? 0 : r.w * r.h); }, 0); }

  /* ---------- gotowy rzut ze zdjęcia ---------- */
  /* prostokąty z obrazka (0–1000) -> metry; ściany wyrównane i dopasowane do podanych metraży */
  function fromPlan(data, iw, ih) {
    var list = data.pokoje.map(function (p) { return { n: p.n, a: p.a, x1: p.x1 / 1000 * iw, x2: p.x2 / 1000 * iw, y1: p.y1 / 1000 * ih, y2: p.y2 / 1000 * ih }; });
    var ks = list.filter(function (p) { return p.a > 0.5; }).map(function (p) { return Math.sqrt(p.a / ((p.x2 - p.x1) * (p.y2 - p.y1))); }).sort(function (a, b) { return a - b; });
    var left = Math.min.apply(0, list.map(function (p) { return p.x1; })), top = Math.min.apply(0, list.map(function (p) { return p.y1; }));
    var width = Math.max.apply(0, list.map(function (p) { return p.x2; })) - left;
    var how = ks.length ? 'metraze' : data.szerokosc ? 'szerokosc' : 'zgadniete';
    var k = ks.length ? ks[Math.floor(ks.length / 2)] : (data.szerokosc || 10) / width;
    list.forEach(function (p) { p.x1 = (p.x1 - left) * k; p.x2 = (p.x2 - left) * k; p.y1 = (p.y1 - top) * k; p.y2 = (p.y2 - top) * k; });
    function lines(a, b) { /* bliskie krawędzie to ta sama ściana */
      var all = [];
      list.forEach(function (p, i) { all.push({ v: p[a], i: i, k: a }, { v: p[b], i: i, k: b }); });
      all.sort(function (m, n) { return m.v - n.v; });
      var out = [];
      all.forEach(function (e) {
        var g = out[out.length - 1];
        if (!g || e.v - g.last > 0.35) out.push(g = { sum: 0, n: 0 });
        g.sum += e.v; g.n++; g.last = e.v; list[e.i][e.k + 'i'] = out.length - 1;
      });
      return out.map(function (g) { return g.sum / g.n; });
    }
    var X = lines('x1', 'x2'), Y = lines('y1', 'y2'), X0 = X.slice(), Y0 = Y.slice();
    for (var step = 0; step < 600; step++) {
      var gx = X.map(function (v, i) { return 0.05 * (v - X0[i]); }), gy = Y.map(function (v, i) { return 0.05 * (v - Y0[i]); });
      list.forEach(function (p) {
        var w = X[p.x2i] - X[p.x1i], h = Y[p.y2i] - Y[p.y1i];
        if (!(p.a > 0.5) || w < 0.3 || h < 0.3) return;
        var e = Math.log(w * h / p.a);
        if (Math.abs(e) > 0.7) return; /* metraż zupełnie nie pasuje (np. pomieszczenie w kształcie L) */
        gx[p.x2i] += e / w; gx[p.x1i] -= e / w; gy[p.y2i] += e / h; gy[p.y1i] -= e / h;
      });
      X = X.map(function (v, i) { return v - 0.2 * gx[i]; }); Y = Y.map(function (v, i) { return v - 0.2 * gy[i]; });
    }
    var out = [];
    list.forEach(function (p) {
      var t = window.roomType(p.n), x = r1(X[p.x1i]), y = r1(Y[p.y1i]);
      var r = { key: t ? t.key : 'inne-' + p.n.toLowerCase(), name: t ? t.name : p.n, x: x, y: y, w: r1(X[p.x2i] - x), h: r1(Y[p.y2i] - y), o: [], f: floor };
      out.forEach(function (q) { /* gdyby dwa pomieszczenia zachodziły na siebie, przytnij nowe */
        if (!hits(r, q)) return;
        var ox = Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x), oy = Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y);
        if (ox < oy) { if (r.x < q.x) r.w = r1(q.x - r.x); else { r.w = r1(r.x + r.w - q.x - q.w); r.x = r1(q.x + q.w); } }
        else if (r.y < q.y) r.h = r1(q.y - r.y); else { r.h = r1(r.y + r.h - q.y - q.h); r.y = r1(q.y + q.h); }
      });
      if (r.w >= 0.6 && r.h >= 0.6) out.push(r);
    });
    return { rooms: out, how: how };
  }
  function useplan(data, iw, ih) {
    if (!data.pokoje || !data.pokoje.length) return say('Nie widzę tu rzutu. Zrób zdjęcie prosto z góry, wyraźne, z samym rzutem.');
    var got = fromPlan(data, iw, ih);
    snapshot(); outline = null; sel = null;
    rooms = rooms.filter(function (r) { return r.f !== floor; }).concat(got.rooms.map(function (r) { r.id = next++; return r; }));
    say('Przeniosłam ' + got.rooms.length + ' pomieszczeń. Wymiary są przybliżone – porównaj ze zdjęciem i popraw.' +
      (got.how === 'zgadniete' ? ' Nie znalazłam wymiarów: powiedz np. „dom ma 12 metrów szerokości”.' : ''));
    draw();
  }
  function readPlan(file) {
    if (busy) return;
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      $('photo').src = url; $('photoBox').hidden = false;
      c.toBlob(function (b) {
        var f = new FormData(); f.append('images', b, 'rzut.jpg');
        busy = true; $('planBtn').disabled = true; say('Czytam rzut… to może potrwać kilkanaście sekund.');
        fetch(READ, { method: 'POST', body: f }).then(function (r) { if (!r.ok) throw r.status; return r.json(); })
          .then(function (d) { useplan(d, c.width, c.height); })
          .catch(function (e) { say(e === 429 ? 'Za dużo prób naraz. Poczekaj minutę.' : navigator.onLine === false ? 'Brak internetu.' : 'Nie udało się odczytać rzutu. Spróbuj później.'); })
          .then(function () { busy = false; $('planBtn').disabled = false; });
      }, 'image/jpeg', 0.9);
    };
    img.onerror = function () { URL.revokeObjectURL(url); say('Nie mogę otworzyć tego pliku. Wybierz zdjęcie (JPG lub PNG).'); };
    img.src = url;
  }
  $('planBtn').addEventListener('click', function () { $('planFile').click(); });
  $('planFile').addEventListener('change', function () { if ($('planFile').files[0]) readPlan($('planFile').files[0]); $('planFile').value = ''; });

  /* przeciąganie palcem */
  function point(e) { var svg = $('plan'), p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  $('plan').addEventListener('pointerdown', function (e) {
    var grip = e.target.closest('g[data-size]'), g = grip || e.target.closest('g[data-id]');
    sel = g ? +g.getAttribute(grip ? 'data-size' : 'data-id') : null;
    var r = byId(sel);
    if (r) { var p = point(e); drag = { r: r, size: !!grip, px: p.x, py: p.y, x: r.x, y: r.y, w: r.w, h: r.h, moved: false }; try { $('plan').setPointerCapture(e.pointerId); } catch (err) {} }
    draw();
  });
  $('plan').addEventListener('pointermove', function (e) {
    if (!drag) return;
    var p = point(e), x = r1(drag.x + (p.x - drag.px) / 100), y = r1(drag.y + (p.y - drag.py) / 100), r = drag.r;
    if (drag.size) {
      var w = Math.min(30, Math.max(0.8, r1(drag.w + (p.x - drag.px) / 100))), h = Math.min(30, Math.max(0.8, r1(drag.h + (p.y - drag.py) / 100)));
      onFloor(r.f).forEach(function (q) {
        if (q === r) return;
        [q.x, q.x + q.w].forEach(function (v) { if (Math.abs(r.x + w - v) < 0.25 && v - r.x >= 0.8) w = r1(v - r.x); });
        [q.y, q.y + q.h].forEach(function (v) { if (Math.abs(r.y + h - v) < 0.25 && v - r.y >= 0.8) h = r1(v - r.y); });
      });
      if (outline && r.key !== 'taras') { w = r1(Math.min(w, outline.w - r.x)); h = r1(Math.min(h, outline.h - r.y)); }
      if (w === r.w && h === r.h) return;
      if (!drag.moved) { snapshot(); drag.moved = true; }
      r.w = w; r.h = h; draw(); return;
    }
    onFloor(r.f).forEach(function (q) { /* przyciąganie do sąsiednich ścian */
      if (q === r) return;
      [q.x, q.x + q.w, q.x - r.w, q.x + q.w - r.w].forEach(function (v) { if (Math.abs(x - v) < 0.25) x = v; });
      [q.y, q.y + q.h, q.y - r.h, q.y + q.h - r.h].forEach(function (v) { if (Math.abs(y - v) < 0.25) y = v; });
    });
    if (outline && r.key !== 'taras') { x = r1(Math.max(0, Math.min(x, outline.w - r.w))); y = r1(Math.max(0, Math.min(y, outline.h - r.h))); }
    if (x === r.x && y === r.y) return;
    if (!drag.moved) { snapshot(); drag.moved = true; }
    r.x = x; r.y = y; draw();
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { $('plan').addEventListener(n, function () { if (drag) { drag = null; draw(); } }); });

  /* głos */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function micLabel(icon, text) { var i = document.createElement('span'); i.textContent = icon; $('mic').textContent = text; $('mic').prepend(i); }
  $('addBtn').addEventListener('click', function () { $('chips').parentNode.scrollIntoView({ block: 'center' }); });
  $('photoBtn').addEventListener('click', function () { $('planBtn').click(); });
  $('sizeBtn').addEventListener('click', function () {
    var r = byId(sel) || onFloor(floor)[0]; if (!r) return say('Najpierw dodaj pomieszczenie.');
    sel = r.id; draw(); $('selected').scrollIntoView({ block: 'center' }); say('Zmień nazwę lub wymiary. Inny pokój: dotknij go na rysunku.');
  });
  $('mic').addEventListener('click', function () {
    if (!SR) { say('Ta przeglądarka nie słyszy mowy. Dotknij pola poniżej i użyj mikrofonu na klawiaturze telefonu.'); return; }
    if (rec) { rec.stop(); return; }
    var r = rec = new SR(), words = '', failed = '';
    r.lang = 'pl-PL'; r.interimResults = true;
    micLabel('🔴', 'Słucham…');
    r.onresult = function (e) { words = Array.prototype.map.call(e.results, function (x) { return x[0].transcript; }).join(''); say(words); };
    r.onerror = function (e) { failed = e.error; };
    r.onend = function () {
      rec = null; micLabel('🎙️', 'Powiedz, co dodać');
      if (words.trim()) command(words); else say(failed === 'not-allowed' ? 'Zezwól na mikrofon (kłódka obok adresu strony).' : 'Nic nie usłyszałam. Spróbuj jeszcze raz.');
    };
    try { r.start(); } catch (e) { rec = null; micLabel('🎙️', 'Powiedz, co dodać'); }
  });
  $('textForm').addEventListener('submit', function (e) { e.preventDefault(); if ($('text').value.trim()) command($('text').value); $('text').value = ''; });

  /* ręcznie: jedno dotknięcie = pomieszczenie typowej wielkości */
  function val(id) { return parseFloat($(id).value.replace(',', '.')) || 0; }
  TYPES.filter(function (t) { return t[0] !== 'korytarz'; }).forEach(function (t, i) {
    var row = document.createElement('div'); row.className = i > 9 ? 'pm more' : 'pm';
    function mk(tag, text, attr) { var e = document.createElement(tag); e.textContent = text; if (attr) e.setAttribute(attr, t[0]); row.appendChild(e); return e; }
    mk('span', t[1]); row.title = t[1];
    var less = mk('button', '−', 'data-del'), n = mk('b', '0', 'data-count'), more = mk('button', '+', 'data-add');
    less.type = more.type = 'button'; less.setAttribute('aria-label', 'Usuń: ' + t[1]); more.setAttribute('aria-label', 'Dodaj: ' + t[1]);
    less.addEventListener('click', function () {
      var list = onFloor(floor).filter(function (r) { return r.key === t[0]; }); if (!list.length) return;
      sel = list[list.length - 1].id; say(act({ do: 'usun', room: null })); draw();
    });
    more.addEventListener('click', function () { sel = null; say(act({ do: 'dodaj', room: { key: t[0], name: t[1] } })); draw(); });
    $('chips').appendChild(row);
  });
  $('moreBtn').addEventListener('click', function () { var on = $('chips').classList.toggle('all'); this.textContent = on ? 'Mniej' : 'Więcej…'; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-floor]'), function (b) {
    b.addEventListener('click', function () { say(act({ do: 'pietro', f: +b.getAttribute('data-floor') })); draw(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-sample]'), function (b) {
    b.addEventListener('click', function () {
      snapshot(); outline = null; floor = 0; sel = null; rooms = [];
      SAMPLES[b.getAttribute('data-sample')].forEach(function (list, f) {
        list.split(' ').forEach(function (key) {
          var t = TYPES.filter(function (x) { return x[0] === key; })[0], w = key === 'salon' ? 6 : t[2], h = key === 'salon' ? 4 : t[3];
          rooms.push({ id: next++, f: f, key: key, name: t[1], x: 0, y: 0, w: w, h: h, o: [], area: w * h });
        });
        arrange(f);
      });
      say('To przykład – zmień go po swojemu. „↶” przywraca poprzedni rysunek.'); draw();
    });
  });
  $('outForm').addEventListener('submit', function (e) { e.preventDefault(); $('outW').blur(); $('outH').blur(); say(act({ do: 'obrys', w: val('outW'), h: val('outH') })); draw(); });
  $('outOff').addEventListener('click', function () { say(act({ do: 'obrys', w: null })); $('outW').value = $('outH').value = ''; draw(); });
  TYPES.forEach(function (t) { var o = document.createElement('option'); o.value = t[0]; o.textContent = t[1]; $('selType').appendChild(o); $('newType').appendChild(o.cloneNode(true)); });
  $('selType').addEventListener('change', function () {
    var r = byId(sel), t = TYPES.filter(function (x) { return x[0] === $('selType').value; })[0];
    if (!r || !t) return;
    snapshot(); r.key = t[0]; r.name = t[1]; say('Zmieniłam na: ' + label(r) + '.'); draw();
  });
  $('nameForm').addEventListener('submit', function (e) {
    e.preventDefault(); $('nameIn').blur();
    var r = byId(sel), name = $('nameIn').value.trim().slice(0, 24); if (!r) return;
    if (!name) { $('nameIn').value = r.name; return say('Wpisz nazwę pomieszczenia.'); }
    snapshot(); byId(sel).name = name; say('Nazwa zmieniona na: ' + label(byId(sel)) + '.'); draw();
  });
  $('selForm').addEventListener('submit', function (e) { e.preventDefault(); $('selW').blur(); $('selH').blur(); say(act({ do: 'rozmiar', room: null, w: val('selW'), h: val('selH') })); draw(); });
  $('quickEdit').addEventListener('click', function () { $('selected').scrollIntoView({ block: 'center' }); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-move]'), function (b) {
    b.addEventListener('click', function () {
      var r = byId(sel); if (!r) return;
      snapshot(); r = byId(sel);
      if (step(r, b.getAttribute('data-move'))) say('Przesunęłam: ' + label(r) + '.'); else { past.pop(); say('Nie ma tam miejsca w budynku.'); }
      draw();
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-beside]'), function (b) {
    b.addEventListener('click', function () {
      var r = byId(sel); if (!r) return;
      var t = TYPES.filter(function (x) { return x[0] === $('newType').value; })[0];
      snapshot(); var said = add({ key: t[0], name: t[1] }, null, null, b.getAttribute('data-beside'), byId(r.id), null);
      if (sel === r.id) past.pop();
      say(said); draw();
    });
  });
  $('selTurn').addEventListener('click', function () { say(act({ do: 'obroc', room: null })); draw(); });
  $('selCopy').addEventListener('click', function () {
    var r = byId(sel); if (!r) return;
    say(act({ do: 'dodaj', room: { key: r.key, name: r.name }, w: r.w, h: r.h })); draw();
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (b) {
    b.addEventListener('click', function () { say(act({ do: 'otwor', room: null, type: b.getAttribute('data-open'), side: $('openSide').value })); draw(); });
  });
  $('selClear').addEventListener('click', function () { say(act({ do: 'usunOtwory', room: null })); draw(); });
  $('selDel').addEventListener('click', function () { say(act({ do: 'usun', room: null })); draw(); });
  $('undo').addEventListener('click', function () { say(undo()); draw(); });
  $('clear').addEventListener('click', function () { if (rooms.length) { floor = 0; say(act({ do: 'wyczysc' })); draw(); } });
  ['who', 'notes'].concat(ASK).forEach(function (id) { $(id).addEventListener('input', function () { store(); prepare(); }); });

  /* kartka do wysłania: rysunek + zestawienie + uwagi */
  function sheet() {
    var W = 1240, svg = node('svg', { xmlns: NS }), floors = [0, 1].filter(function (f) { return onFloor(f).length; }), two = floors.indexOf(1) >= 0;
    var box = bounds(rooms), top = 150, plans = floors.map(function (f) {
      var inner = node('svg', { x: 40, width: W - 80, height: 900 }), v = plan(inner, box, null, f);
      inner.setAttribute('viewBox', v.x + ' ' + v.y + ' ' + v.w + ' ' + v.h);
      var at = top + (two ? 50 : 0); inner.setAttribute('y', at); top = at + 920;
      return { svg: inner, name: f ? 'Piętro' : 'Parter', at: at - 10 };
    });
    var lines = [];
    floors.forEach(function (f) {
      if (two) lines.push((f ? 'Piętro' : 'Parter') + ' – ' + num(area(onFloor(f))) + ' m²');
      onFloor(f).forEach(function (r) { lines.push(label(r) + ': ' + len(r.w) + ' × ' + len(r.h) + ' m = ' + num(r.w * r.h) + ' m²'); });
    });
    lines.push('Razem (bez tarasu): ' + num(area(rooms)) + ' m²');
    if (outline) lines.push('Wymiary zewnętrzne budynku: ' + len(outline.w) + ' × ' + len(outline.h) + ' m');
    var info = ASK.filter(function (id) { return $(id).value; }).map(function (id) { return $(id).getAttribute('data-name') + ': ' + $(id).value; });
    if (info.length) lines = lines.concat([''], info);
    var notes = [], line = '';
    $('notes').value.split(/\s+/).filter(Boolean).forEach(function (word) { if (line && (line + ' ' + word).length > 75) { notes.push(line); line = word; } else line = (line + ' ' + word).trim(); });
    if (line) notes.push(line);
    if (notes.length) lines = lines.concat(['', 'Moje uwagi:'], notes);
    var H = top + 30 + lines.length * 38 + 80;
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.appendChild(node('rect', { width: W, height: H, fill: '#ffffff' }));
    svg.appendChild(node('rect', { width: W, height: 120, fill: '#1c6f7a' }));
    function t(x, y, size, color, text) { svg.appendChild(node('text', { x: x, y: y, 'font-size': size, 'font-family': 'sans-serif', fill: color }, text)); }
    t(40, 58, 40, '#ffffff', 'Rysownik HOME PROJEKT – mój pomysł na dom');
    t(40, 98, 28, '#ffffff', ($('who').value.trim() || 'Klient') + ' · ' + new Date().toLocaleDateString('pl-PL'));
    plans.forEach(function (p) { if (two) t(40, p.at, 32, '#1c6f7a', p.name); svg.appendChild(p.svg); });
    lines.forEach(function (text, i) { t(60, top + 40 + i * 38, 28, '#14302f', text); });
    t(40, H - 30, 22, '#56706f', 'Szkic pomysłu klienta – to nie jest projekt budowlany.');
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
      img.onload = function () { var c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(img, 0, 0); URL.revokeObjectURL(url); c.toBlob(ok, 'image/png'); };
      img.onerror = function () { URL.revokeObjectURL(url); no(); };
      img.src = url;
    });
  }
  /* obrazek przygotowujemy zawczasu: udostępnianie działa tylko od razu po dotknięciu */
  function prepare() { ready = null; clearTimeout(timer); timer = setTimeout(function () { if (rooms.length) sheet().then(function (b) { ready = b; }); }, 300); }
  function download(blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'moj-pomysl-na-dom.png'; a.click(); }
  $('save').addEventListener('click', function () { if (!rooms.length) return say('Najpierw dodaj pomieszczenie.'); if (ready) download(ready); else sheet().then(download); });
  $('send').addEventListener('click', function () {
    if (!rooms.length) return say('Najpierw dodaj pomieszczenie.');
    if (!ready) { prepare(); return say('Przygotowuję obrazek – dotknij „Wyślij” jeszcze raz.'); }
    var files = [new File([ready], 'moj-pomysl-na-dom.png', { type: 'image/png' })];
    if (navigator.canShare && navigator.canShare({ files: files })) navigator.share({ files: files, title: 'Mój pomysł na dom', text: 'Pomysł dla HOME PROJEKT, tel. ' + PHONE }).catch(function () {});
    else { download(ready); say('Obrazek jest w Pobranych. Wyślij go do HOME PROJEKT (tel. ' + PHONE + ').'); }
  });
  $('mail').addEventListener('click', function () {
    if (!rooms.length) return say('Najpierw dodaj pomieszczenie.');
    var body = 'Dzień dobry,\nprzesyłam mój pomysł na dom.\n\n' + rooms.map(function (r) { return (r.f ? 'Piętro: ' : '') + label(r) + ' ' + len(r.w) + ' × ' + len(r.h) + ' m'; }).join('\n') +
      '\n\nRazem: ' + num(area(rooms)) + ' m²\n' + ASK.filter(function (id) { return $(id).value; }).map(function (id) { return $(id).getAttribute('data-name') + ': ' + $(id).value; }).join('\n') +
      '\n' + $('notes').value + '\n\n' + $('who').value + '\n(Obrazek dołączę z Pobranych.)';
    if (ready) download(ready);
    location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Mój pomysł na dom – Rysownik') + '&body=' + encodeURIComponent(body.slice(0, 1500));
  });
  draw();
})();
