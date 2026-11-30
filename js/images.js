/* Images fictives générées en SVG (aucune photo réelle).
   Chaque logement a un thème (mer, desert, medina, montagne, oasis, ville) et une palette.
   Img.url(listing, type) renvoie une image : 'ext', 'salon', 'chambre', 'piscine' ou 'terrasse'. */
(function () {
  var cache = {};

  function rng(seed) {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  }

  var SKIES = {
    jour: ['#7fb3d5', '#cfe3ef', '#f4e9d8'],
    aube: ['#f2b880', '#f6d6b3', '#fbeee0'],
    soir: ['#2c3e66', '#c4706b', '#f3b27a'],
    nuit: ['#0d1630', '#25305a', '#5b4a72']
  };

  function sky(id, k) {
    var c = SKIES[k];
    return '<defs><linearGradient id="s' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".6" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient></defs>' +
      '<rect width="800" height="600" fill="url(#s' + id + ')"/>';
  }
  function sun(x, y, r, col) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 1.8) + '" fill="' + col + '" opacity=".18"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + col + '"/>'; }
  function stars(R) { var s = ''; for (var i = 0; i < 60; i++) s += '<circle cx="' + (R() * 800).toFixed(0) + '" cy="' + (R() * 300).toFixed(0) + '" r="' + (R() * 1.6 + .3).toFixed(1) + '" fill="#fff" opacity="' + (R() * .6 + .3).toFixed(2) + '"/>'; return s; }
  function palm(x, y, h, col) {
    var t = '<path d="M' + x + ' ' + y + ' Q' + (x + 12) + ' ' + (y - h / 2) + ' ' + (x + 6) + ' ' + (y - h) + '" stroke="' + col + '" stroke-width="7" fill="none"/>';
    var tx = x + 6, ty = y - h, f = '';
    [[-70, 10], [-40, -18], [0, -26], [40, -18], [70, 10], [-55, 28], [55, 28]].forEach(function (p) {
      f += '<path d="M' + tx + ' ' + ty + ' Q' + (tx + p[0] / 2) + ' ' + (ty + p[1] - 22) + ' ' + (tx + p[0]) + ' ' + (ty + p[1] + 14) + '" stroke="' + col + '" stroke-width="6" fill="none" stroke-linecap="round"/>';
    });
    return t + f;
  }
  function arches(x, y, w, h, n, wall, hole) {
    var s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + wall + '"/>';
    var aw = w / n;
    for (var i = 0; i < n; i++) {
      var ax = x + i * aw + aw * .18, ww = aw * .64, top = y + h * .3;
      s += '<path d="M' + ax + ' ' + (y + h) + ' V' + (top + ww / 2) + ' A' + (ww / 2) + ' ' + (ww / 2) + ' 0 0 1 ' + (ax + ww) + ' ' + (top + ww / 2) + ' V' + (y + h) + ' Z" fill="' + hole + '"/>';
    }
    return s;
  }
  function cedar(x, y, s, col) {
    return '<path d="M' + x + ' ' + (y - s) + ' L' + (x - s * .45) + ' ' + (y - s * .45) + ' H' + (x - s * .2) + ' L' + (x - s * .55) + ' ' + y + ' H' + (x + s * .55) + ' L' + (x + s * .2) + ' ' + (y - s * .45) + ' H' + (x + s * .45) + ' Z" fill="' + col + '"/>';
  }

  /* ---------- Extérieurs ---------- */
  var EXT = {
    mer: function (l, R, id) {
      var k = R() < .5 ? 'aube' : 'jour';
      return sky(id, k) + sun(620, 150, 46, '#fff3d6') +
        '<rect y="300" width="800" height="300" fill="#2f7fa3"/>' +
        '<rect y="300" width="800" height="40" fill="#5aa6c4" opacity=".7"/>' +
        [330, 360, 395, 440].map(function (y, i) { return '<path d="M0 ' + y + ' Q200 ' + (y - 6) + ' 400 ' + y + ' T800 ' + y + '" stroke="#bfe3ef" stroke-width="' + (2 + i) + '" fill="none" opacity=".45"/>'; }).join('') +
        '<path d="M0 420 L260 360 L520 390 L520 600 L0 600 Z" fill="#c8b48f"/>' +
        '<path d="M0 470 L520 430 L520 600 L0 600 Z" fill="#a8916a"/>' +
        arches(110, 250, 300, 130, 4, '#fbf8f2', '#2d3b45') +
        '<rect x="96" y="236" width="328" height="18" fill="#efe7da"/>' +
        '<rect x="80" y="400" width="360" height="52" fill="#3fb3c9"/><rect x="80" y="400" width="360" height="10" fill="#8bdbe6"/>' +
        palm(470, 450, 210, '#1f3b2d') + palm(40, 440, 170, '#1f3b2d');
    },
    desert: function (l, R, id) {
      var night = R() < .45, k = night ? 'nuit' : 'soir';
      return sky(id, k) + (night ? stars(R) + sun(640, 120, 30, '#f5ecd2') : sun(560, 330, 70, '#ffd08a')) +
        '<path d="M0 360 Q160 300 340 350 T800 330 V600 H0 Z" fill="' + (night ? '#5b4334' : '#d9955b') + '"/>' +
        '<path d="M0 420 Q220 360 460 420 T800 400 V600 H0 Z" fill="' + (night ? '#7a5640' : '#e7ad70') + '"/>' +
        '<path d="M0 500 Q260 440 540 500 T800 480 V600 H0 Z" fill="' + (night ? '#94694c' : '#f1c48a') + '"/>' +
        '<path d="M250 470 L360 380 L470 470 Z" fill="#f5ead8"/><path d="M360 380 L360 470" stroke="#c9a978" stroke-width="3"/>' +
        '<path d="M335 470 Q360 430 385 470 Z" fill="#7b4a2c"/>' +
        [270, 450].map(function (x) { return '<circle cx="' + x + '" cy="488" r="6" fill="#ffcf73"/><circle cx="' + x + '" cy="488" r="16" fill="#ffcf73" opacity=".25"/>'; }).join('');
    },
    medina: function (l, R, id) {
      var s = sky(id, R() < .5 ? 'jour' : 'aube') + sun(150, 120, 34, '#fff6e0');
      var cols = ['#fbf7f0', '#f1e6d4', '#e9dcc4', '#fdfbf6'];
      for (var row = 0; row < 4; row++) {
        for (var i = 0; i < 7; i++) {
          var w = 90 + R() * 60, x = i * 120 - 30 + row * 25, y = 260 + row * 85 - R() * 30, h = 120;
          s += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + h + '" fill="' + cols[(i + row) % 4] + '" stroke="#d8c7aa" stroke-width="1"/>';
          s += '<rect x="' + (x + w * .35).toFixed(0) + '" y="' + (y + 30).toFixed(0) + '" width="16" height="26" rx="8" fill="#2f5d73"/>';
        }
      }
      s += '<path d="M560 250 Q620 170 680 250 Z" fill="#f4ecdf"/><rect x="556" y="250" width="128" height="120" fill="#f4ecdf"/>' +
        '<rect x="700" y="150" width="34" height="220" fill="#efe3cf"/><path d="M700 150 L717 118 L734 150 Z" fill="#c7a76d"/>';
      return s;
    },
    montagne: function (l, R, id) {
      var s = sky(id, 'jour') + sun(640, 110, 32, '#fff8e8') +
        '<path d="M0 320 L140 170 L260 290 L400 140 L560 300 L680 190 L800 280 V600 H0 Z" fill="#7f97a8"/>' +
        '<path d="M380 160 L400 140 L420 162 L408 170 Z M120 190 L140 170 L158 190 Z" fill="#fff"/>' +
        '<path d="M0 400 L180 300 L360 390 L560 310 L800 400 V600 H0 Z" fill="#4f6f5b"/>' +
        '<path d="M0 470 Q400 420 800 470 V600 H0 Z" fill="#3b5646"/>';
      for (var i = 0; i < 14; i++) s += cedar(20 + i * 58 + R() * 20, 520 + R() * 40, 70 + R() * 40, '#22382c');
      s += '<rect x="300" y="390" width="200" height="110" fill="#b9a68a"/><path d="M285 392 L400 330 L515 392 Z" fill="#5a3d2b"/>' +
        '<rect x="330" y="420" width="40" height="40" fill="#ffd98a"/><rect x="430" y="420" width="40" height="40" fill="#ffd98a"/>';
      return s;
    },
    oasis: function (l, R, id) {
      var s = sky(id, 'soir') + sun(400, 300, 60, '#ffcf8a') +
        '<path d="M0 380 Q400 340 800 380 V600 H0 Z" fill="#d79a62"/>' +
        '<rect x="80" y="300" width="640" height="130" fill="#c47f4a"/>';
      for (var i = 0; i < 9; i++) s += '<rect x="' + (80 + i * 76) + '" y="286" width="34" height="18" fill="#c47f4a"/>';
      s += '<rect x="340" y="330" width="120" height="100" fill="#8a4f2a"/><path d="M360 430 V370 A40 40 0 0 1 440 370 V430 Z" fill="#3c2416"/>' +
        '<ellipse cx="400" cy="510" rx="300" ry="40" fill="#3f8f8a"/><ellipse cx="400" cy="505" rx="260" ry="26" fill="#6cc0b6" opacity=".6"/>';
      [60, 160, 640, 740, 230].forEach(function (x, j) { s += palm(x, 470 + (j % 2) * 20, 200 + R() * 60, '#2b3b22'); });
      return s;
    },
    ville: function (l, R, id) {
      var s = sky(id, R() < .5 ? 'soir' : 'jour') +
        '<rect y="330" width="800" height="270" fill="#2a6a8c"/>' +
        '<path d="M0 330 Q200 320 400 330 T800 330" stroke="#9fd0e6" stroke-width="3" fill="none" opacity=".5"/>';
      for (var row = 0; row < 3; row++) {
        for (var i = 0; i < 9; i++) {
          var w = 70 + R() * 30, h = 120 + R() * 80, x = i * 92 - 10, y = 330 - h + row * 70;
          s += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + h.toFixed(0) + '" fill="' + (row % 2 ? '#f3efe7' : '#ffffff') + '" stroke="#d6cfc2"/>';
          for (var f = 0; f < 3; f++) for (var c = 0; c < 2; c++) s += '<rect x="' + (x + 12 + c * (w / 2)).toFixed(0) + '" y="' + (y + 18 + f * 32).toFixed(0) + '" width="14" height="20" fill="#3b6f8f"/>';
        }
      }
      s += '<rect y="520" width="800" height="80" fill="#1f4f6b"/>';
      return s;
    }
  };

  /* ---------- Intérieurs ---------- */
  function windowView(l, x, y, w, h, id) {
    var view = { mer: '#3a8fb3', desert: '#e3a86a', medina: '#f3eadb', montagne: '#5f7f6a', oasis: '#d79a62', ville: '#2a6a8c' }[l.theme] || '#88a';
    return '<defs><clipPath id="w' + id + '"><path d="M' + x + ' ' + (y + h) + ' V' + (y + w / 2) + ' A' + (w / 2) + ' ' + (w / 2) + ' 0 0 1 ' + (x + w) + ' ' + (y + w / 2) + ' V' + (y + h) + ' Z"/></clipPath></defs>' +
      '<g clip-path="url(#w' + id + ')"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#cfe4ee"/>' +
      '<rect x="' + x + '" y="' + (y + h * .55) + '" width="' + w + '" height="' + (h * .45) + '" fill="' + view + '"/></g>' +
      '<path d="M' + x + ' ' + (y + h) + ' V' + (y + w / 2) + ' A' + (w / 2) + ' ' + (w / 2) + ' 0 0 1 ' + (x + w) + ' ' + (y + w / 2) + ' V' + (y + h) + '" fill="none" stroke="' + l.palette.accent + '" stroke-width="8"/>';
  }
  function lamp(x, y, col) { return '<rect x="' + (x - 3) + '" y="' + (y - 60) + '" width="6" height="60" fill="#3a3027"/><path d="M' + (x - 26) + ' ' + (y - 60) + ' L' + (x - 16) + ' ' + (y - 100) + ' H' + (x + 16) + ' L' + (x + 26) + ' ' + (y - 60) + ' Z" fill="' + col + '"/><circle cx="' + x + '" cy="' + (y - 64) + '" r="40" fill="#ffe2a8" opacity=".25"/>'; }
  function plant(x, y) { return '<rect x="' + (x - 22) + '" y="' + (y - 50) + '" width="44" height="50" rx="6" fill="#c9b79b"/>' + [-30, -10, 10, 30].map(function (d) { return '<ellipse cx="' + (x + d) + '" cy="' + (y - 90 + Math.abs(d)) + '" rx="14" ry="40" fill="#3d6b4a" transform="rotate(' + d + ' ' + (x + d) + ' ' + (y - 60) + ')"/>'; }).join(''); }

  var INT = {
    salon: function (l, R, id) {
      var p = l.palette;
      return '<rect width="800" height="600" fill="' + p.wall + '"/><rect y="440" width="800" height="160" fill="' + p.floor + '"/>' +
        windowView(l, 300, 90, 200, 300, id) +
        '<ellipse cx="400" cy="530" rx="300" ry="50" fill="' + p.accent + '" opacity=".35"/>' +
        '<rect x="170" y="380" width="460" height="90" rx="22" fill="' + p.deep + '"/><rect x="190" y="340" width="420" height="60" rx="20" fill="' + p.deep + '" opacity=".85"/>' +
        '<rect x="220" y="355" width="70" height="44" rx="12" fill="' + p.accent + '"/><rect x="510" y="355" width="70" height="44" rx="12" fill="' + p.accent + '"/>' +
        '<rect x="330" y="490" width="140" height="18" rx="6" fill="#3a3027"/>' +
        lamp(110, 470, p.accent) + plant(700, 470);
    },
    chambre: function (l, R, id) {
      var p = l.palette;
      return '<rect width="800" height="600" fill="' + p.wall + '"/><rect y="450" width="800" height="150" fill="' + p.floor + '"/>' +
        windowView(l, 600, 110, 140, 240, id) +
        '<rect x="180" y="250" width="360" height="160" rx="16" fill="' + p.deep + '"/>' +
        '<rect x="160" y="390" width="400" height="90" rx="12" fill="#fbf8f2"/><rect x="160" y="430" width="400" height="50" rx="10" fill="' + p.accent + '" opacity=".75"/>' +
        '<rect x="200" y="360" width="140" height="44" rx="18" fill="#ffffff"/><rect x="380" y="360" width="140" height="44" rx="18" fill="#ffffff"/>' +
        '<rect x="70" y="420" width="70" height="60" fill="#5a4636"/>' + lamp(105, 420, p.accent);
    },
    piscine: function (l, R, id) {
      var dark = l.theme === 'desert' || l.theme === 'oasis';
      return sky(id, dark ? 'soir' : 'jour') +
        '<rect y="300" width="800" height="300" fill="' + (dark ? '#d6a776' : '#efe6d6') + '"/>' +
        '<path d="M140 330 H660 L760 560 H40 Z" fill="#2aa7bf"/><path d="M140 330 H660 L680 380 H120 Z" fill="#7fd6e3" opacity=".7"/>' +
        [400, 450, 500].map(function (y) { return '<path d="M' + (90 - (y - 400) / 4) + ' ' + y + ' Q400 ' + (y - 12) + ' ' + (710 + (y - 400) / 4) + ' ' + y + '" stroke="#c8f1f7" stroke-width="3" fill="none" opacity=".5"/>'; }).join('') +
        '<rect x="30" y="300" width="90" height="26" rx="6" fill="#fbf8f2"/><rect x="680" y="300" width="90" height="26" rx="6" fill="#fbf8f2"/>' +
        '<path d="M60 300 L75 220 L90 300" stroke="#3a3027" stroke-width="4" fill="none"/><path d="M20 230 Q75 170 130 230 Z" fill="' + l.palette.accent + '"/>' +
        palm(720, 310, 200, '#24402f');
    },
    terrasse: function (l, R, id) {
      var p = l.palette, bgScene = (EXT[l.theme] || EXT.mer)(l, rng(l.id + 'v'), id + 'v');
      return bgScene + '<rect y="430" width="800" height="170" fill="' + p.floor + '"/>' +
        '<rect y="400" width="800" height="10" fill="#f4efe6"/>' +
        [40, 140, 240, 340, 440, 540, 640, 740].map(function (x) { return '<rect x="' + x + '" y="400" width="8" height="40" fill="#f4efe6"/>'; }).join('') +
        '<ellipse cx="400" cy="500" rx="90" ry="20" fill="#f4efe6"/><rect x="394" y="500" width="12" height="60" fill="#3a3027"/>' +
        '<rect x="250" y="470" width="70" height="80" rx="10" fill="' + p.deep + '"/><rect x="480" y="470" width="70" height="80" rx="10" fill="' + p.deep + '"/>' +
        '<circle cx="380" cy="488" r="7" fill="#ffcf73"/><rect x="410" y="478" width="10" height="16" fill="' + p.accent + '"/>';
    }
  };

  function svg(l, type) {
    var R = rng(l.id + type), id = (l.id + type).replace(/[^a-z0-9]/gi, '');
    var body = type === 'ext' ? (EXT[l.theme] || EXT.ville)(l, R, id) : INT[type](l, R, id);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">' + body + '</svg>';
  }

  /* Vraies images (déposées puis intégrées par integrer-images.ps1) : elles remplacent l'illustration quand elles existent. */
  var SLOT = { ext: 'ext', salon: 'salon', chambre: 'chambre', piscine: 'detail', terrasse: 'vue' };

  window.Img = {
    photo: function (key) { var p = window.PHOTOS || {}; return p[key] ? 'images/logements/' + p[key] : null; },
    hero: function () { var p = this.photo('hero'); return p ? 'background:#14213d url(' + p + ') center/cover no-repeat' : this.style(window.LISTINGS[0]); },
    url: function (l, type) {
      type = type || 'ext';
      var real = this.photo(l.id + '_' + SLOT[type]);
      if (real) return real;
      var key = l.id + ':' + type;
      if (!cache[key]) {
        cache[key] = 'data:image/svg+xml,' + encodeURIComponent(svg(l, type)).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');
      }
      return cache[key];
    },
    style: function (l, type) { return 'background:#e9e2d6 url(' + this.url(l, type) + ') center/cover no-repeat'; }
  };
})();
