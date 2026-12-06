/* Cœur de la maquette : outils, navigation, fenêtres, calendrier, cartes de logement, connexion, langue et devise. */
(function () {
  var S = function () { return Store.state; };

  var U = window.U = {
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    norm: function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); },
    cur: function () { var c = S().prefs.currency; return CONFIG.currencies[c] ? c : 'EUR'; },
    /* Montant en euros -> affiché dans la devise choisie. */
    money: function (eur, dec) {
      var c = U.cur(), v = eur * CONFIG.currencies[c].rate;
      try {
        return new Intl.NumberFormat(I18N.locale(), { style: 'currency', currency: c, maximumFractionDigits: dec ? 2 : 0, minimumFractionDigits: dec ? 2 : 0 }).format(v);
      } catch (e) { return Math.round(v) + ' ' + CONFIG.currencies[c].symbol; }
    },
    toEur: function (v) { return v / CONFIG.currencies[U.cur()].rate; },
    fromEur: function (v) { return Math.round(v * CONFIG.currencies[U.cur()].rate); },
    num: function (n, d) { return new Intl.NumberFormat(I18N.locale(), { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).format(n); },
    pct: function (r) { return new Intl.NumberFormat(I18N.locale(), { style: 'percent', maximumFractionDigits: 0 }).format(r); },
    date: function (iso, o) { if (!iso) return ''; return new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso).toLocaleDateString(I18N.locale(), o || { day: 'numeric', month: 'short' }); },
    dateLong: function (iso) { return U.date(iso, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); },
    month: function (ym) { return new Date(ym + (ym.length === 7 ? '-15' : '') + 'T12:00:00').toLocaleDateString(I18N.locale(), { month: 'long', year: 'numeric' }); },
    time: function (iso) { return new Date(iso).toLocaleTimeString(I18N.locale(), { hour: '2-digit', minute: '2-digit' }); },
    range: function (a, b) { return a && b ? U.date(a) + ' – ' + U.date(b) : ''; },
    today: function () { return Store.iso(0); },
    nights: function (a, b) { return a && b ? Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000) : 0; },
    rating: function (r) { return r ? U.num(r, 2) : t('new'); },
    qs: function (o) { var p = []; Object.keys(o).forEach(function (k) { if (o[k] !== '' && o[k] != null && o[k] !== false) p.push(encodeURIComponent(k) + '=' + encodeURIComponent(o[k])); }); return p.length ? '?' + p.join('&') : ''; },
    initial: function (n) { return U.esc((n || '?').charAt(0).toUpperCase()); },
    avatar: function (n, size) { var colors = ['#0e4f63', '#b5532f', '#2f8f83', '#7a4fa0', '#c9861a', '#3b5bdb']; var c = colors[(n || '').length % colors.length]; return '<span class="avatar" style="background:' + c + (size ? ';width:' + size + 'px;height:' + size + 'px;font-size:' + (size / 2.4) + 'px' : '') + '">' + U.initial(n) + '</span>'; },
    title: function (l) { return tr(l.title); },
    place: function (l) { var sep = { ar: '، ', zh: '，' }[I18N.lang] || ', '; return tr(l.city) + sep + tr(l.countryName || (window.COUNTRIES[l.country] || {})); },
    hostName: function (l) { return Store.accountName(l.hostId); },
    isMine: function (l) { return !!(l && Store.myId() && l.hostId === Store.myId()); },
    bg: function (l, type) { return 'background-image:url(' + Img.url(l, type) + ')'; },
    guestsLabel: function (g) {
      var n = (g.adults || 0) + (g.children || 0);
      var s = t('n_guests', { n: n || 1 });
      if (g.infants) s += ', ' + t('n_infants', { n: g.infants });
      if (g.pets) s += ', ' + t('n_pets', { n: g.pets });
      return s;
    }
  };

  /* ---------- Fenêtres, messages ---------- */
  U.toast = function (msg) {
    var el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(U._tt); U._tt = setTimeout(function () { el.classList.remove('show'); }, 2800);
  };
  U.modal = function (html, opts) {
    opts = opts || {};
    var wrap = document.createElement('div');
    wrap.className = 'modal-wrap' + (opts.full ? ' full' : '') + (opts.side ? ' side' : '');
    wrap.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><button type="button" class="modal-x" aria-label="' + t('close') + '">✕</button>' + (opts.title ? '<h2 class="modal-title">' + opts.title + '</h2>' : '') + '<div class="modal-body">' + html + '</div></div>';
    document.body.appendChild(wrap);
    document.body.classList.add('noscroll');
    function close() { wrap.remove(); if (!document.querySelector('.modal-wrap')) document.body.classList.remove('noscroll'); document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', function (e) { if (e.target === wrap || e.target.closest('.modal-x')) close(); });
    var first = wrap.querySelector('input, button:not(.modal-x), select, textarea');
    if (first && !opts.noFocus) setTimeout(function () { first.focus(); }, 30);
    return { el: wrap.querySelector('.modal-body'), close: close };
  };
  U.confirm = function (msg, ok, cb, danger) {
    var m = U.modal('<p class="lead">' + msg + '</p><div class="row-end"><button class="btn ghost" data-no>' + t('cancel') + '</button><button class="btn ' + (danger ? 'danger' : 'primary') + '" data-yes>' + ok + '</button></div>');
    m.el.querySelector('[data-no]').onclick = m.close;
    m.el.querySelector('[data-yes]').onclick = function () { m.close(); cb(); };
  };

  /* ---------- Navigation ---------- */
  var App = window.App = {
    routes: {},
    route: function (name, fn) { this.routes[name] = fn; },
    go: function (h) { if (location.hash === h) App.render(); else location.hash = h; },
    parse: function () {
      var h = location.hash.replace(/^#\/?/, ''), q = {}, i = h.indexOf('?');
      if (i !== -1) { h.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, i); }
      return { parts: h.split('/').filter(Boolean), q: q };
    },
    render: function () {
      var r = App.parse(), main = document.getElementById('app');
      var name = r.parts[0] || 'home';
      var fn = App.routes[name] || App.routes.home;
      document.querySelectorAll('.modal-wrap').forEach(function (m) { m.remove(); });
      document.body.classList.remove('noscroll');
      App.current = r;
      /* Un conteneur neuf à chaque écran : les écouteurs de l'écran précédent disparaissent avec lui. */
      var view = document.createElement('div');
      view.className = 'view view-' + name;
      main.innerHTML = '';
      main.appendChild(view);
      fn(view, r.parts, r.q);
      App.chrome();
      if (!App._keepScroll) window.scrollTo(0, 0);
      App._keepScroll = false;
    }
  };

  /* Exige une connexion avant une action (réserver, favoris, messages...). */
  U.requireLogin = function (cb) { if (S().user) cb(); else U.loginModal(cb); };

  U.loginModal = function (cb) {
    var others = Store.accounts().filter(function (a) { return a.status === 'active'; });
    var m = U.modal(
      '<p class="muted small">' + t('login_demo_note') + '</p>' +
      (others.length ? '<h3>' + t('accounts_on_device') + '</h3><div class="stack">' + others.map(function (a) { return '<button class="set-row acc-pick" data-acc="' + a.id + '">' + U.avatar(a.name) + ' <b class="grow">' + U.esc(a.name) + '</b><small class="muted">' + U.esc(a.email || a.phone) + '</small></button>'; }).join('') + '</div><h3>' + t('add_account') + '</h3>' : '') +
      '<div class="seg" role="tablist"><button class="on" data-tab="email">' + t('email') + '</button><button data-tab="phone">' + t('phone') + '</button></div>' +
      '<form class="stack" id="login-form">' +
      '<label class="field"><span>' + t('first_name') + '</span><input name="name" required autocomplete="given-name" value=""></label>' +
      '<label class="field" data-f="email"><span>' + t('email') + '</span><input name="email" type="email" autocomplete="email" placeholder="nom@exemple.com"></label>' +
      '<label class="field hidden" data-f="phone"><span>' + t('phone') + '</span><input name="phone" type="tel" autocomplete="tel" placeholder="+33 6 12 34 56 78"></label>' +
      '<label class="field"><span>' + t('referral_code_optional') + '</span><input name="ref" autocomplete="off" placeholder="DS-XXXXX"></label>' +
      '<button class="btn primary block" type="submit">' + t('continue') + '</button></form>' +
      '<div class="or"><span>' + t('or') + '</span></div>' +
      '<div class="stack">' + ['google', 'apple', 'facebook'].map(function (p) { return '<button class="btn outline block" data-social="' + p + '">' + t('continue_with', { p: p.charAt(0).toUpperCase() + p.slice(1) }) + '</button>'; }).join('') + '</div>',
      { title: t('login_title') });
    m.el.querySelectorAll('[data-tab]').forEach(function (b) {
      b.onclick = function () {
        m.el.querySelectorAll('[data-tab]').forEach(function (x) { x.classList.toggle('on', x === b); });
        m.el.querySelector('[data-f=email]').classList.toggle('hidden', b.dataset.tab !== 'email');
        m.el.querySelector('[data-f=phone]').classList.toggle('hidden', b.dataset.tab !== 'phone');
      };
    });
    function finish(name) {
      m.close();
      U.toast(t('welcome_name', { name: name }));
      App.chrome();
      if (cb) cb(); else App.render();
    }
    function done(u) {
      if (!u.name) { U.toast(t('name_required')); m.el.querySelector('[name=name]').focus(); return; }
      var r = Store.login(u);
      if (r.created) Store.notify('notif_account', { name: r.account.name }, '#/compte');
      if (r.account.refApplied) { Store.notify('notif_credit', { a: U.money(CONFIG.referralCredit) }, '#/compte/paiements'); delete r.account.refApplied; Store.save(); }
      finish(r.account.name);
    }
    m.el.querySelector('#login-form').onsubmit = function (e) {
      e.preventDefault(); var f = e.target;
      done({ name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), ref: f.ref.value });
    };
    /* Connexion sociale simulée : utilise le prénom saisi. En production : Google, Apple et Facebook via leurs services officiels. */
    m.el.querySelectorAll('[data-social]').forEach(function (b) {
      b.onclick = function () { var f = m.el.querySelector('#login-form'), n = f.name.value.trim(); done({ name: n, email: n ? n.toLowerCase().replace(/\s+/g, '.') + '@' + b.dataset.social + '.demo' : '', ref: f.ref.value }); };
    });
    m.el.querySelectorAll('[data-acc]').forEach(function (b) { b.onclick = function () { Store.switchTo(b.dataset.acc); finish(Store.state.user.name); }; });
  };

  U.localeModal = function () {
    var p = S().prefs;
    var m = U.modal(
      '<h3>' + t('language') + '</h3><div class="choice-grid">' + CONFIG.languages.map(function (l) { return '<button class="choice' + (p.lang === l.id ? ' on' : '') + '" data-lang="' + l.id + '">' + l.label + '</button>'; }).join('') + '</div>' +
      '<label class="switch-row"><span>' + t('auto_translate') + '<small class="muted block">' + t('auto_translate_desc') + '</small></span><input type="checkbox" data-translate ' + (p.translate ? 'checked' : '') + '></label>' +
      '<h3>' + t('currency') + '</h3><div class="choice-grid">' + Object.keys(CONFIG.currencies).map(function (c) { return '<button class="choice' + (U.cur() === c ? ' on' : '') + '" data-cur="' + c + '"><b>' + c + '</b> · ' + CONFIG.currencies[c].symbol + '<small class="block muted">' + t('cur_' + c) + '</small></button>'; }).join('') + '</div>' +
      '<p class="muted small">' + t('rates_note') + '</p>',
      { title: t('language_currency') });
    m.el.addEventListener('click', function (e) {
      var l = e.target.closest('[data-lang]'), c = e.target.closest('[data-cur]');
      if (l) { Store.setPrefs({ lang: l.dataset.lang }); I18N.set(l.dataset.lang); m.close(); App.render(); }
      if (c) { Store.setPrefs({ currency: c.dataset.cur }); m.close(); App._keepScroll = true; App.render(); }
    });
    m.el.querySelector('[data-translate]').onchange = function (e) { Store.setPrefs({ translate: e.target.checked }); };
  };

  U.cookieBanner = function () {
    if (S().cookie || document.getElementById('cookie')) return;
    var d = document.createElement('div');
    d.id = 'cookie'; d.className = 'cookie';
    d.innerHTML = '<p>' + t('cookie_text') + ' <a href="#/legal/cookies">' + t('learn_more') + '</a></p><div class="row-end"><button class="btn ghost" data-c="essential">' + t('cookie_refuse') + '</button><button class="btn primary" data-c="all">' + t('cookie_accept') + '</button></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b) { Store.state.cookie = b.dataset.c; Store.save(); d.remove(); } });
  };

  /* ---------- En-tête et barre de navigation ---------- */
  App.chrome = function () {
    var st = S(), host = st.mode === 'host', sec = (App.current && App.current.parts[0]) || 'home';
    var unreadMsg = Store.threadsFor(host ? 'host' : 'guest').filter(function (x) { return Store.isUnread(x); }).length;
    var unread = Store.unreadCount();
    var nav = host
      ? [['#/hote', 'hote', 'nav_today', '🏠'], ['#/hote/calendrier', 'calendrier', 'nav_calendar', '📅'], ['#/hote/annonces', 'annonces', 'nav_listings', '🗂️'], ['#/messages', 'messages', 'nav_messages', '💬'], ['#/profil', 'profil', 'nav_menu', '☰']]
      : [['#/', 'home', 'nav_explore', '🔍'], ['#/favoris', 'favoris', 'nav_wishlists', '♡'], ['#/voyages', 'voyages', 'nav_trips', '🧳'], ['#/messages', 'messages', 'nav_messages', '💬'], ['#/profil', 'profil', st.user ? 'nav_profile' : 'nav_login', '👤']];
    var hp = App.current ? App.current.parts : [];
    function active(key) {
      if (host) { if (key === 'hote') return sec === 'hote' && !hp[1]; if (key === 'calendrier' || key === 'annonces') return sec === 'hote' && hp[1] && hp[1].indexOf(key.slice(0, 5)) === 0; }
      return key === sec || (key === 'home' && (sec === 'recherche' || sec === 'experiences'));
    }
    document.getElementById('topbar').innerHTML =
      '<div class="topbar-inner">' +
      '<a href="#/" class="logo" aria-label="' + CONFIG.brand + '"><img src="icons/icon.svg" width="32" height="32" alt=""><span>' + CONFIG.brand + '</span></a>' +
      (host ? '<nav class="topnav">' + nav.slice(0, 4).map(function (n) { return '<a href="' + n[0] + '" class="' + (active(n[1]) ? 'on' : '') + '">' + t(n[2]) + '</a>'; }).join('') + '<a href="#/hote/revenus">' + t('nav_earnings') + '</a></nav>' : '<div class="topnav"></div>') +
      '<div class="top-actions">' +
      (st.user ? '<a class="pill-link" href="#" data-switch>' + t(host ? 'switch_guest' : 'switch_host') + '</a>' : '<a class="pill-link" href="#/hote/devenir">' + t('become_host') + '</a>') +
      '<button class="icon-btn" data-locale aria-label="' + t('language_currency') + '">🌐 <small>' + I18N.lang.toUpperCase() + ' · ' + U.cur() + '</small></button>' +
      (st.user ? '<a class="icon-btn" href="#/notifications" aria-label="' + t('notifications') + '">🔔' + (unread ? '<i class="badge">' + unread + '</i>' : '') + '</a>' : '') +
      '<a class="menu-btn" href="#/profil" aria-label="' + t('nav_profile') + '">☰ ' + (st.user ? U.avatar(st.user.name) : '<span class="avatar ghost">👤</span>') + '</a>' +
      '</div></div>';
    document.getElementById('bottomnav').innerHTML = nav.map(function (n) {
      return '<a href="' + n[0] + '" class="' + (active(n[1]) ? 'on' : '') + '"><span aria-hidden="true">' + n[3] + '</span>' + t(n[2]) + (n[1] === 'messages' && unreadMsg ? '<i class="dot"></i>' : '') + '</a>';
    }).join('');
    document.title = CONFIG.brand + ' · ' + t('tagline');
  };

  /* ---------- Calendrier ---------- */
  var Cal = window.Cal = {
    weekdays: function () {
      var base = new Date('2026-01-05T12:00:00'), out = [];
      for (var i = 0; i < 7; i++) { var d = new Date(base); d.setDate(base.getDate() + i); out.push(d.toLocaleDateString(I18N.locale(), { weekday: 'narrow' })); }
      return out;
    },
    month: function (ym, o) {
      var first = new Date(ym + '-01T12:00:00'), y = first.getFullYear(), m = first.getMonth();
      var offset = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
      var h = '<div class="cal-month"><div class="cal-title">' + U.month(ym) + '</div><div class="cal-grid">' +
        Cal.weekdays().map(function (w) { return '<span class="cal-wd">' + w + '</span>'; }).join('');
      for (var i = 0; i < offset; i++) h += '<span></span>';
      for (var d = 1; d <= days; d++) {
        var iso = ym + '-' + (d < 10 ? '0' : '') + d, cls = ['cal-day'], extra = '';
        var past = iso < U.today(), night = o.isNightBooked ? o.isNightBooked(iso) : false;
        if (past) cls.push('past');
        if (o.mode === 'host') {
          var hb = o.hostInfo(iso);
          if (hb.booked) cls.push('booked'); if (hb.blocked) cls.push('blocked'); if (hb.custom) cls.push('custom');
          if (o.sel && o.sel.indexOf(iso) !== -1) cls.push('sel');
          extra = '<small>' + (hb.booked ? U.esc(hb.booked) : hb.blocked ? '—' : U.money(hb.price)) + '</small>';
        } else {
          if (night && !past) cls.push('booked');
          if (o.ci === iso) cls.push('start'); if (o.co === iso) cls.push('end');
          if (o.ci && o.co && iso > o.ci && iso < o.co) cls.push('inrange');
        }
        h += '<button type="button" class="' + cls.join(' ') + '" data-day="' + iso + '"' + (past ? ' disabled' : '') + '><span>' + d + '</span>' + extra + '</button>';
      }
      return h + '</div></div>';
    },
    addMonths: function (ym, n) { var d = new Date(ym + '-15T12:00:00'); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 7); },
    /* Calendrier de sélection d'un séjour. o = { ci, co, months, isNightBooked(iso), onChange(ci, co) } */
    mount: function (el, o) {
      o.start = o.start || (o.ci || U.today()).slice(0, 7);
      function draw() {
        var h = '<div class="cal-nav"><button type="button" class="icon-btn" data-prev aria-label="' + t('prev') + '">‹</button><button type="button" class="icon-btn" data-next aria-label="' + t('next') + '">›</button></div><div class="cal-months">';
        for (var i = 0; i < (o.months || 2); i++) h += Cal.month(Cal.addMonths(o.start, i), o);
        el.innerHTML = h + '</div>';
      }
      el.onclick = function (e) {
        if (e.target.closest('[data-prev]')) { if (o.start > U.today().slice(0, 7)) o.start = Cal.addMonths(o.start, -1); return draw(); }
        if (e.target.closest('[data-next]')) { o.start = Cal.addMonths(o.start, 1); return draw(); }
        var b = e.target.closest('[data-day]'); if (!b || b.disabled) return;
        var d = b.dataset.day;
        if (o.mode === 'host') { o.onDay(d); return draw(); }
        if (!o.ci || o.co || d <= o.ci) { if (o.isNightBooked && o.isNightBooked(d)) return; o.ci = d; o.co = null; }
        else {
          var ok = true;
          for (var x = o.ci; x < d; x = Store.addDays(x, 1)) if (o.isNightBooked && o.isNightBooked(x)) ok = false;
          if (ok) o.co = d; else { o.ci = d; o.co = null; }
        }
        draw();
        if (o.onChange) o.onChange(o.ci, o.co);
      };
      draw();
      return { redraw: draw, state: o };
    }
  };

  /* ---------- Carte de logement (vignette) ---------- */
  U.card = function (l, q) {
    q = q || {};
    var link = '#/logement/' + l.id + U.qs({ in: q.in, out: q.out, adults: q.adults, children: q.children, infants: q.infants, pets: q.pets });
    var nights = U.nights(q.in, q.out), priceHtml;
    if (nights > 0) { var qt = Pricing.quote(l, q.in, q.out, +q.adults || 1); priceHtml = '<b>' + U.money(qt.total) + '</b> ' + t('total_for_nights', { n: nights }); }
    else priceHtml = '<b>' + U.money(l.price) + '</b> ' + t('per_night');
    var imgs = Img.hasPhotos(l) ? l.photos.slice(0, 10).map(function (p) { return Img.src(p); }) : [Img.placeholder];
    return '<article class="card">' +
      '<div class="card-media" data-imgs=\'' + U.esc(JSON.stringify(imgs)) + '\' data-i="0">' +
      '<a href="' + link + '" class="card-img" style="background-image:url(' + imgs[0] + ')" aria-label="' + U.esc(U.title(l)) + '"></a>' +
      (l.fav ? '<span class="tag">' + t('guest_favorite') + '</span>' : '') +
      '<button type="button" class="heart' + (Store.isFavorite(l.id) ? ' on' : '') + '" data-fav="' + l.id + '" aria-label="' + t('save') + '">♥</button>' +
      (imgs.length > 1 ? '<button type="button" class="car-btn prev" data-car="-1" aria-label="' + t('prev') + '">‹</button><button type="button" class="car-btn next" data-car="1" aria-label="' + t('next') + '">›</button>' +
      '<div class="car-dots">' + imgs.map(function (x, i) { return '<i class="' + (i ? '' : 'on') + '"></i>'; }).join('') + '</div>' : '') + '</div>' +
      '<a href="' + link + '" class="card-body"><div class="card-line"><b>' + U.esc(U.place(l)) + '</b><span>★ ' + U.rating(l.rating) + '</span></div>' +
      '<div class="muted">' + U.esc(U.title(l)) + '</div>' +
      '<div class="muted small">' + t('type_' + l.type) + ' · ' + t('n_beds', { n: l.beds }) + (l.host.ex ? ' · ' + t('exceptional_host') : '') + '</div>' +
      '<div class="price">' + priceHtml + '</div></a></article>';
  };

  /* Favoris : choisir ou créer une liste. */
  U.saveToWishlist = function (id, onDone) {
    U.requireLogin(function () {
      if (Store.isFavorite(id)) { Store.removeFavorite(id); U.toast(t('removed_from_wishlist')); return onDone && onDone(false); }
      var lists = S().wishlists;
      var m = U.modal(
        (lists.length ? '<div class="wl-pick">' + lists.map(function (w) { var f = w.items[0] && Store.listing(w.items[0]); return '<button class="wl-item" data-w="' + w.id + '"><span class="wl-thumb" style="' + (f ? U.bg(f) : '') + '"></span><b>' + U.esc(w.name) + '</b><small class="muted">' + t('n_saved', { n: w.items.length }) + '</small></button>'; }).join('') + '</div>' : '') +
        '<form class="row" id="wl-new"><input name="n" placeholder="' + t('wishlist_name_ph') + '" maxlength="50" required><button class="btn primary">' + t('create') + '</button></form>',
        { title: t('save_to_wishlist') });
      m.el.addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (b) { Store.addToWishlist(b.dataset.w, id); m.close(); U.toast(t('saved_to', { name: lists.find(function (w) { return w.id === b.dataset.w; }).name })); onDone && onDone(true); } });
      m.el.querySelector('#wl-new').onsubmit = function (e) { e.preventDefault(); var w = Store.createWishlist(e.target.n.value.trim(), id); m.close(); U.toast(t('saved_to', { name: w.name })); onDone && onDone(true); };
    });
  };

  /* ---------- Carte géographique ---------- */
  U.mapOk = function () { return typeof window.L !== 'undefined'; };
  U.makeMap = function (el, center, zoom) {
    if (!U.mapOk()) { el.innerHTML = '<div class="map-off">' + t('map_offline') + '</div>'; return null; }
    var map = L.map(el, { scrollWheelZoom: false }).setView(center, zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap' }).addTo(map);
    return map;
  };
  /* Géocodage : adresse -> coordonnées, via le service gratuit d'OpenStreetMap (Nominatim).
     L'adresse saisie par l'hôte est envoyée à ce service. Usage modéré (une recherche à la fois).
     En production : prestataire de géocodage sous contrat, appelé depuis le serveur.
     Renvoie { lat, lon, label } ou null. */
  U.geocode = function (query, countryCode) {
    if (!query || !window.fetch) return Promise.resolve(null);
    var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=' + encodeURIComponent(query) +
      (countryCode ? '&countrycodes=' + countryCode.toLowerCase() : '') + '&accept-language=' + I18N.lang;
    return fetch(url, { headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (a) { return a && a[0] ? { lat: +a[0].lat, lon: +a[0].lon, label: a[0].display_name } : null; })
      .catch(function () { return null; });
  };
  /* Repère dessiné en CSS (la bibliothèque de carte chercherait sinon une image absente). */
  U.mapPin = function () { return L.divIcon({ className: 'map-pin', html: '<span></span>', iconSize: [36, 44], iconAnchor: [18, 42] }); };
  U.pricePin = function (l, label) { return L.divIcon({ className: 'pin', html: '<span>' + (label || U.money(l.price)) + '</span>', iconSize: null }); };

  /* ---------- Événements globaux ---------- */
  document.addEventListener('click', function (e) {
    var fav = e.target.closest('[data-fav]');
    if (fav) { e.preventDefault(); U.saveToWishlist(fav.dataset.fav, function (on) { fav.classList.toggle('on', on); }); return; }
    var car = e.target.closest('[data-car]');
    if (car) {
      e.preventDefault();
      var media = car.closest('[data-imgs]'), imgs = JSON.parse(media.dataset.imgs), i = (+media.dataset.i + (+car.dataset.car) + imgs.length) % imgs.length;
      media.dataset.i = i; media.querySelector('.card-img').style.backgroundImage = 'url(' + imgs[i] + ')';
      media.querySelectorAll('.car-dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
      return;
    }
    if (e.target.closest('[data-locale]')) { e.preventDefault(); U.localeModal(); return; }
    var sw = e.target.closest('[data-switch]');
    if (sw) { e.preventDefault(); var st = S(); st.mode = st.mode === 'host' ? 'guest' : 'host'; Store.save(); App.go(st.mode === 'host' ? '#/hote' : '#/'); }
  });

  window.addEventListener('hashchange', App.render);

  App.start = function () {
    I18N.set(S().prefs.lang);
    /* Les photos sont chargées depuis la base du navigateur avant le premier affichage. */
    PhotoStore.init().then(function () {
      var refs = [];
      Store.allListings().forEach(function (l) { refs = refs.concat(l.photos || []); });
      Store.accounts().forEach(function (a) { if (a.data.draft) refs = refs.concat(a.data.draft.photos || []); });
      if (Store.root.visitor.draft) refs = refs.concat(Store.root.visitor.draft.photos || []);
      PhotoStore.cleanup(refs);
      App.render();
    });
    U.cookieBanner();
    if (window.Assistant) Assistant.mount();
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () {});
  };
})();
