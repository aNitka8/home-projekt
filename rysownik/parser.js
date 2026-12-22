/* Zamienia polskie zdanie („salon pięć na cztery”) na polecenia dla rysunku. Bez internetu i bez AI. */
(function (g) {
  'use strict';
  var TYPES = [['salon', /salon/, 'Salon'], ['kuchnia', /kuchni/, 'Kuchnia'], ['lazienka', /łazien|lazien/, 'Łazienka'], ['wc', /\bwc\b|toalet|ubikac/, 'WC'],
    ['sypialnia', /sypialn/, 'Sypialnia'], ['pokoj', /pok[oó]j|pokoik/, 'Pokój'], ['garaz', /gara[żz]/, 'Garaż'], ['korytarz', /korytarz|przedpok|\bsień\b/, 'Korytarz'], ['hol', /\bhol(u|em)?\b/, 'Hol'],
    ['wiatrolap', /wiatro[łl]ap/, 'Wiatrołap'], ['gabinet', /gabine|biur/, 'Gabinet'], ['jadalnia', /jadaln/, 'Jadalnia'], ['spizarnia', /spi[żz]a/, 'Spiżarnia'],
    ['garderoba', /garderob/, 'Garderoba'], ['kotlownia', /technicz|kot[łl]owni|gospodarcz|pralni/, 'Pom. techniczne'], ['taras', /taras|balkon/, 'Taras'], ['schody', /schod/, 'Schody']];
  var NUM = { jeden: 1, jedna: 1, dwa: 2, dwie: 2, trzy: 3, cztery: 4, 'pięć': 5, 'sześć': 6, siedem: 7, osiem: 8, 'dziewięć': 9, 'dziesięć': 10, jedenaście: 11, 'dwanaście': 12, trzynaście: 13, czternaście: 14, 'piętnaście': 15, 'dwadzieścia': 20, 'pół': 0.5, 'półtora': 1.5 };

  function numbers(s) {
    s = s.replace(/[a-ząćęłńóśźż]+/g, function (w) { return Object.prototype.hasOwnProperty.call(NUM, w) ? NUM[w] : w; });
    s = s.replace(/(\d),(\d)/g, '$1.$2').replace(/(\d+)\s*(?:przecinek|kropka)\s*(\d+)/g, '$1.$2');
    s = s.replace(/(\d+)\s*i\s*0\.5/g, function (m, a) { return String(+a + 0.5); });
    s = s.replace(/(\d+)\s*(?:m|metry|metrów|metr)\s+(?:i\s+)?(\d{2})(?!\d|\.)(?:\s*(?:cm|centymetr[a-zó]*))?/g, function (m, a, b) { return String(+a + b / 100); });
    return s;
  }
  function meters(n, unit) { n = parseFloat(n); return /^c/.test(unit || '') || n > 30 ? n / 100 : n; }

  function find(s) {
    var out = [];
    TYPES.forEach(function (t) {
      var re = new RegExp(t[1].source, 'g'), m;
      while ((m = re.exec(s))) {
        var after = s.slice(m.index).match(/^\S+\s+(?:(?:nr|numer)\s*)?([1-9])(?!\d|\.|\s*(?:na|x|×|razy|m\b|metr))/);
        out.push({ key: t[0], name: t[2], at: m.index, no: after ? +after[1] : 0 });
      }
    });
    return out.sort(function (a, b) { return a.at - b.at; });
  }

  function where(s) {
    if (/praw/.test(s)) return 'prawo';
    if (/lew/.test(s)) return 'lewo';
    if (/(^|\s)pod(\s|$)|poni[żz]ej|na dole|od dołu|w dół|dole|południ/.test(s)) return 'dol';
    if (/(^|\s)nad(\s|$)|powy[żz]ej|g[óo]r|północ/.test(s)) return 'gora';
    return null;
  }

  function one(s) {
    if (/^(cofnij|wróć|cofnąć)/.test(s)) return { do: 'cofnij' };
    if (/(wyczyść|usuń|skasuj) (wszystko|całość|rysunek)|od nowa|zacznij od początku/.test(s)) return { do: 'wyczysc' };
    var lvl = s.match(/^(?:pokaż |przejdź na |idź na )?(parter|piętro|poddasze)$/);
    if (lvl) return { do: 'pietro', f: lvl[1] === 'parter' ? 0 : 1 };
    var scale = s.match(/(szerokość|długość)\s+(?:domu|budynku)\D*?(\d+(?:\.\d+)?)/) || s.match(/(?:dom|budynek) (?:ma )?(\d+(?:\.\d+)?)\s*(?:m\b|metr[a-zó]*)?\s*(szerokości|długości)/);
    if (scale) { var first = /^\d/.test(scale[1]); return { do: 'skala', axis: /szer/.test(scale[first ? 2 : 1]) ? 'w' : 'h', m: +scale[first ? 1 : 2] }; }
    var rooms = find(s), dim = s.match(/(\d+(?:\.\d+)?)\s*(metr[a-zó]*|cm|centymetr[a-zó]*|m(?![a-z]))?\s*(?:na|x|×|razy|\*)\s*(\d+(?:\.\d+)?)\s*(cm|centymetr[a-zó]*)?/);
    var size = dim ? { w: meters(dim[1], dim[2] || dim[4]), h: meters(dim[3], dim[4]) } : null;
    var open = /okn|oknem/.test(s) ? 'okno' : /drzwi|wejści/.test(s) ? 'drzwi' : null;
    if (!rooms.length && /budyn|obrys|dom\b|domu|zewnętrz/.test(s)) { /* wymiary zewnętrzne */
      if (/usuń|skasuj|bez obrysu/.test(s)) return { do: 'obrys', w: null };
      if (size) return { do: 'obrys', w: size.w, h: size.h };
    }
    if (/^(usuń|skasuj|wyrzuć|zlikwiduj)/.test(s)) return { do: open ? 'usunOtwory' : 'usun', room: rooms[0] || null };
    if (open) return { do: 'otwor', type: open, room: rooms[0] || null, side: where(s) };
    if (/przesuń|przenieś|przestaw/.test(s) && rooms.length) {
      if (rooms.length > 1) return { do: 'przestaw', room: rooms[0], ref: rooms[1], side: where(s) || 'prawo' };
      var by = s.match(/(\d+(?:\.\d+)?)\s*(cm|centymetr[a-zó]*|metr[a-zó]*|m(?![a-z]))/);
      return { do: 'przesun', room: rooms[0], side: where(s), by: by ? meters(by[1], by[2]) : /o metr/.test(s) ? 1 : 0.5 };
    }
    if (/obróć|odwróć|przekręć/.test(s)) return { do: 'obroc', room: rooms[0] || null };
    if (/powiększ|pomniejsz|zmień|zmniejsz|popraw/.test(s) && size) return { do: 'rozmiar', room: rooms[0] || null, w: size.w, h: size.h };
    if (rooms.length && size) return { do: 'dodaj', room: rooms[0], w: size.w, h: size.h, side: where(s), ref: rooms[1] || null };
    if (rooms.length) { /* bez wymiarów: typowa wielkość, także „dwie sypialnie” */
      var many = s.slice(0, rooms[0].at).match(/([2-6])\s*$/);
      return { do: 'dodaj', room: rooms[0], n: many ? +many[1] : 1, side: where(s), ref: rooms[1] || null };
    }
    return { do: 'nieznane', text: s };
  }

  /* „garaż 4x7, kuchnia 3 na 4 i łazienka 2x2” → osobne polecenia. Kawałek bez własnego pokoju (np. „po prawej”) dopina się do poprzedniego. */
  var DIMS = /\d\s*(?:metr[a-zó]*|cm|centymetr[a-zó]*|m(?![a-z]))?\s*(?:na|x|×|razy|\*)\s*\d/;
  function pieces(x) {
    var out = [];
    x.split(/(\s*,\s*|\n|\s+i\s+)/).forEach(function (p, i, all) {
      if (i % 2) return; /* nieparzyste to separatory */
      p = p.trim(); if (!p) return;
      var sep = all[i - 1] || '', r = find(p), withRoom = r.length > 0, startsRoom = withRoom && /^([2-6]\s*)?$/.test(p.slice(0, r[0].at));
      var begin = !out.length || (withRoom && DIMS.test(p)) || (startsRoom && !/^\s+i\s+$/.test(sep));
      if (begin) out.push(p); else out[out.length - 1] += ' ' + p;
    });
    return out;
  }

  g.roomType = function (name) {
    var s = String(name).toLowerCase();
    if (/dzienn/.test(s)) return { key: 'salon', name: 'Salon' };
    return find(s)[0] || null;
  };
  g.parse = function (text) {
    var s = numbers(String(text).toLowerCase());
    return s.split(/\.(?!\d)|;|potem|następnie|oraz|i dodaj|dodaj jeszcze/).map(function (x) { return x.trim(); }).filter(Boolean).reduce(function (acc, x) { return acc.concat(pieces(x)); }, []).map(function (x) {
      var c = one(x);
      if (c.do === 'dodaj' && !c.ref) { /* „w lewym górnym rogu”, „na dole po prawej” */
        var v = /g[óo]r/.test(x) ? 'gora' : /dol|dół/.test(x) ? 'dol' : null, h = /lew/.test(x) ? 'lewo' : /praw/.test(x) ? 'prawo' : null;
        if ((v && h) || (/rog|róg|naroż/.test(x) && (v || h))) { c.corner = { v: v || 'gora', h: h || 'lewo' }; c.side = null; }
      }
      if (c.do !== 'pietro' && /na piętrze|na poddaszu/.test(x)) c.f = 1; else if (c.do !== 'pietro' && /na parterze/.test(x)) c.f = 0;
      return c;
    });
  };
})(typeof window === 'undefined' ? module.exports : window);
