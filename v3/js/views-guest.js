/* Écrans voyageur : accueil et recherche, filtres, carte, fiche logement, réservation, expériences, favoris. */
(function () {
  var S = function () { return Store.state; };
  var esc = U.esc;
  var FILTER_AMENITIES = ['wifi', 'kitchen', 'washer', 'ac', 'heating', 'pool', 'hottub', 'parking', 'workspace', 'tv', 'gym', 'bbq', 'fireplace', 'seaview', 'breakfast', 'crib', 'ev'];

  function guestsOf(q) { return { adults: +q.adults || 0, children: +q.children || 0, infants: +q.infants || 0, pets: +q.pets || 0 }; }

  function matchDest(l, d) {
    if (!d) return true;
    d = U.norm(d);
    var hay = [l.city, l.countryName, l.title].map(function (o) { return Object.keys(o || {}).map(function (k) { return o[k]; }).join(' '); }).join(' ');
    return U.norm(hay).indexOf(d) !== -1;
  }

  function availableFlex(l, q) {
    if (!q.in || !q.out) return true;
    var flex = +q.flex || 0;
    for (var s = -flex; s <= flex; s++) if (Store.isAvailable(l, Store.addDays(q.in, s), Store.addDays(q.out, s))) return true;
    return false;
  }

  window.filterListings = function (q, ignoreBounds) {
    var g = guestsOf(q), n = g.adults + g.children, am = q.am ? q.am.split(',') : [];
    var min = q.min ? U.toEur(+q.min) : 0, max = q.max ? U.toEur(+q.max) : Infinity;
    var list = Store.publicListings().filter(function (l) {
      if (!matchDest(l, q.dest)) return false;
      if (q.cat && q.cat !== 'all' && l.cat.indexOf(q.cat) === -1) return false;
      if (n && l.guests < n) return false;
      if (g.pets && !l.rules.pets) return false;
      if (q.type && l.type !== q.type) return false;
      if (l.price < min || l.price > max) return false;
      if (q.bedrooms && l.bedrooms < +q.bedrooms) return false;
      if (q.beds && l.beds < +q.beds) return false;
      if (q.baths && l.baths < +q.baths) return false;
      if (am.some(function (a) { return l.am.indexOf(a) === -1; })) return false;
      if (q.instant && !l.instant) return false;
      if (q.self && !l.self) return false;
      if (q.accessible && !l.accessible) return false;
      if (q.ex && !l.host.ex) return false;
      if (q.gfav && !l.fav) return false;
      if (q.hlang && l.host.langs.indexOf(q.hlang) === -1) return false;
      if (!ignoreBounds && q.bounds) { var b = q.bounds.split(',').map(Number); if (l.lat < b[0] || l.lat > b[2] || l.lng < b[1] || l.lng > b[3]) return false; }
      return availableFlex(l, q);
    });
    if (q.sort === 'price_asc') list.sort(function (a, b) { return a.price - b.price; });
    else if (q.sort === 'price_desc') list.sort(function (a, b) { return b.price - a.price; });
    else if (q.sort === 'rating') list.sort(function (a, b) { return b.rating - a.rating; });
    return list;
  };

  function activeFilterCount(q) {
    return ['type', 'min', 'max', 'bedrooms', 'beds', 'baths', 'instant', 'self', 'accessible', 'ex', 'gfav', 'hlang'].filter(function (k) { return q[k]; }).length + (q.am ? q.am.split(',').length : 0);
  }

  /* ---------- Barre de recherche ---------- */
  function searchBar(q, target) {
    var g = guestsOf(q);
    var dates = q.in && q.out ? U.range(q.in, q.out) + (q.flex ? ' ±' + q.flex : '') : t('add_dates');
    return '<form class="searchbar" id="searchbar" role="search">' +
      '<label class="sb-field"><span>' + t('where') + '</span><input name="dest" list="dest-list" value="' + esc(q.dest || '') + '" placeholder="' + t('search_destinations') + '" autocomplete="off"></label>' +
      '<datalist id="dest-list">' + suggestions().map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist>' +
      '<button type="button" class="sb-field" data-dates><span>' + t('dates') + '</span><b>' + dates + '</b></button>' +
      '<button type="button" class="sb-field" data-guests><span>' + t('who') + '</span><b>' + (g.adults + g.children ? U.guestsLabel(g) : t('add_guests')) + '</b></button>' +
      '<button class="sb-go" aria-label="' + t('search') + '">🔍<span>' + t('search') + '</span></button></form>';
  }
  function suggestions() {
    var set = {};
    Store.publicListings().forEach(function (l) { set[tr(l.city)] = 1; set[tr(l.countryName)] = 1; });
    return Object.keys(set).sort();
  }

  /* Fenêtre de choix des dates (avec option dates flexibles). */
  window.datesModal = function (o) {
    var flex = o.flex || 0;
    var m = U.modal('<div class="seg" id="flex">' + [0, 1, 3, 7].map(function (f) { return '<button type="button" data-flex="' + f + '" class="' + (flex === f ? 'on' : '') + '">' + (f ? '± ' + t('n_days', { n: f }) : t('exact_dates')) + '</button>'; }).join('') + '</div>' +
      '<div id="cal"></div><p class="muted small" id="cal-sum"></p><div class="row-end"><button type="button" class="btn ghost" data-clear>' + t('clear') + '</button><button type="button" class="btn primary" data-ok>' + t('apply') + '</button></div>',
      { title: t('choose_dates') });
    if (!o.withFlex) m.el.querySelector('#flex').remove();
    var sum = m.el.querySelector('#cal-sum');
    function writeSum(ci, co) { sum.textContent = ci && co ? U.range(ci, co) + ' · ' + t('n_nights', { n: U.nights(ci, co) }) : ci ? t('choose_checkout') : t('choose_checkin'); }
    var cal = Cal.mount(m.el.querySelector('#cal'), { ci: o.ci, co: o.co, months: window.innerWidth > 760 ? 2 : 1, isNightBooked: o.isNightBooked, onChange: writeSum });
    writeSum(o.ci, o.co);
    m.el.addEventListener('click', function (e) {
      var f = e.target.closest('[data-flex]');
      if (f) { flex = +f.dataset.flex; m.el.querySelectorAll('[data-flex]').forEach(function (b) { b.classList.toggle('on', b === f); }); }
      if (e.target.closest('[data-clear]')) { cal.state.ci = cal.state.co = null; cal.redraw(); writeSum(); }
      if (e.target.closest('[data-ok]')) {
        var st = cal.state;
        if (o.minNights && st.ci && st.co && U.nights(st.ci, st.co) < o.minNights) { U.toast(t('min_nights_err', { n: o.minNights })); return; }
        m.close(); o.onApply(st.ci || '', st.co || '', flex);
      }
    });
  };

  /* Fenêtre de choix des voyageurs. */
  window.guestsModal = function (g, max, petsAllowed, onApply) {
    g = Object.assign({ adults: 1, children: 0, infants: 0, pets: 0 }, g);
    if (!g.adults) g.adults = 1;
    var rows = [['adults', 'adults_desc', 1], ['children', 'children_desc', 0], ['infants', 'infants_desc', 0], ['pets', 'pets_desc', 0]];
    var m = U.modal('<div id="gl"></div>' + (max ? '<p class="muted small">' + t('max_guests_note', { n: max }) + '</p>' : '') + '<div class="row-end"><button class="btn primary" data-ok>' + t('apply') + '</button></div>', { title: t('who') });
    function draw() {
      m.el.querySelector('#gl').innerHTML = rows.map(function (r) {
        var off = r[0] === 'pets' && petsAllowed === false;
        return '<div class="counter-row"><div><b>' + t(r[0]) + '</b><small class="muted block">' + (off ? t('pets_not_allowed') : t(r[1])) + '</small></div>' +
          '<div class="counter"><button type="button" data-k="' + r[0] + '" data-d="-1" ' + (g[r[0]] <= r[2] ? 'disabled' : '') + ' aria-label="−">−</button><span>' + g[r[0]] + '</span>' +
          '<button type="button" data-k="' + r[0] + '" data-d="1" ' + (off || (max && (r[0] === 'adults' || r[0] === 'children') && g.adults + g.children >= max) || g[r[0]] >= 16 ? 'disabled' : '') + ' aria-label="+">+</button></div></div>';
      }).join('');
    }
    draw();
    m.el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (b && !b.disabled) { g[b.dataset.k] += +b.dataset.d; draw(); }
      if (e.target.closest('[data-ok]')) { m.close(); onApply(g); }
    });
  };

  function bindSearchBar(root, q, base) {
    var form = root.querySelector('#searchbar');
    function go(patch) { var nq = Object.assign({}, q, patch); delete nq.bounds; App.go((base || '#/recherche') + U.qs(nq)); }
    form.onsubmit = function (e) { e.preventDefault(); go({ dest: form.dest.value.trim() }); };
    form.querySelector('[data-dates]').onclick = function () { datesModal({ ci: q.in, co: q.out, flex: +q.flex || 0, withFlex: true, onApply: function (a, b, f) { go({ dest: form.dest.value.trim(), in: a, out: b, flex: f || '' }); } }); };
    form.querySelector('[data-guests]').onclick = function () { guestsModal(guestsOf(q), 0, null, function (g) { go({ dest: form.dest.value.trim(), adults: g.adults, children: g.children || '', infants: g.infants || '', pets: g.pets || '' }); }); };
  }

  /* ---------- Filtres ---------- */
  function filtersModal(q) {
    var f = Object.assign({}, q), am = q.am ? q.am.split(',') : [];
    var langs = CONFIG.languages;
    function counterSel(k) { return '<div class="chips">' + ['', 1, 2, 3, 4, 5].map(function (v) { return '<button type="button" class="chip' + ((f[k] || '') == v ? ' on' : '') + '" data-set="' + k + '" data-v="' + v + '">' + (v === '' ? t('any') : v + (v === 5 ? '+' : '')) + '</button>'; }).join('') + '</div>'; }
    function toggle(k, label, desc) { return '<label class="switch-row"><span>' + t(label) + (desc ? '<small class="muted block">' + t(desc) + '</small>' : '') + '</span><input type="checkbox" data-tog="' + k + '" ' + (f[k] ? 'checked' : '') + '></label>'; }
    var m = U.modal(
      '<h3>' + t('type_of_place') + '</h3><div class="seg">' + [['', 'any_type'], ['entire', 'type_entire'], ['private', 'type_private']].map(function (o) { return '<button type="button" data-set="type" data-v="' + o[0] + '" class="' + ((f.type || '') === o[0] ? 'on' : '') + '">' + t(o[1]) + '</button>'; }).join('') + '</div>' +
      '<h3>' + t('price_range') + '</h3><p class="muted small">' + t('price_range_desc') + '</p><div class="row"><label class="field"><span>' + t('minimum') + ' (' + U.cur() + ')</span><input type="number" min="0" data-num="min" value="' + esc(f.min || '') + '"></label><label class="field"><span>' + t('maximum') + ' (' + U.cur() + ')</span><input type="number" min="0" data-num="max" value="' + esc(f.max || '') + '"></label></div>' +
      '<h3>' + t('rooms_beds') + '</h3><div class="filter-line"><span>' + t('bedrooms') + '</span>' + counterSel('bedrooms') + '</div><div class="filter-line"><span>' + t('beds') + '</span>' + counterSel('beds') + '</div><div class="filter-line"><span>' + t('bathrooms') + '</span>' + counterSel('baths') + '</div>' +
      '<h3>' + t('amenities') + '</h3><div class="chips">' + FILTER_AMENITIES.map(function (a) { return '<button type="button" class="chip' + (am.indexOf(a) !== -1 ? ' on' : '') + '" data-am="' + a + '">' + AMENITIES[a] + ' ' + t('am_' + a) + '</button>'; }).join('') + '</div>' +
      '<h3>' + t('booking_options') + '</h3>' + toggle('instant', 'instant_book', 'instant_book_desc') + toggle('self', 'self_checkin', 'self_checkin_desc') + toggle('pets', 'allows_pets') +
      '<h3>' + t('standout') + '</h3>' + toggle('gfav', 'guest_favorite', 'guest_favorite_desc') + toggle('ex', 'exceptional_host', 'exceptional_host_desc') +
      '<h3>' + t('accessibility') + '</h3>' + toggle('accessible', 'accessible_filter') +
      '<h3>' + t('host_language') + '</h3><div class="chips">' + [{ id: '' }].concat(langs).map(function (l) { return '<button type="button" class="chip' + ((f.hlang || '') === l.id ? ' on' : '') + '" data-set="hlang" data-v="' + l.id + '">' + (l.id ? l.label : t('any')) + '</button>'; }).join('') + '</div>' +
      '<div class="modal-foot"><button type="button" class="btn ghost" data-clear>' + t('clear_all') + '</button><button type="button" class="btn primary" data-ok></button></div>',
      { title: t('filters'), noFocus: true });
    function count() { var nq = Object.assign({}, f, { am: am.join(',') }); if (f.pets) nq.pets = 1; m.el.querySelector('[data-ok]').textContent = t('show_n_places', { n: filterListings(nq).length }); }
    count();
    m.el.addEventListener('click', function (e) {
      var s = e.target.closest('[data-set]');
      if (s) { f[s.dataset.set] = s.dataset.v; s.parentNode.querySelectorAll('[data-set]').forEach(function (b) { b.classList.toggle('on', b === s); }); count(); }
      var a = e.target.closest('[data-am]');
      if (a) { var i = am.indexOf(a.dataset.am); if (i === -1) am.push(a.dataset.am); else am.splice(i, 1); a.classList.toggle('on'); count(); }
      if (e.target.closest('[data-clear]')) { m.close(); App.go('#/recherche' + U.qs({ dest: q.dest, in: q.in, out: q.out, adults: q.adults, children: q.children, cat: q.cat, map: q.map })); }
      if (e.target.closest('[data-ok]')) { var nq = Object.assign({}, f, { am: am.join(',') }); if (f.pets) nq.pets = nq.pets || 1; m.close(); App.go('#/recherche' + U.qs(nq)); }
    });
    m.el.addEventListener('change', function (e) {
      var tg = e.target.closest('[data-tog]'); if (tg) { f[tg.dataset.tog] = tg.checked ? 1 : ''; count(); }
    });
    m.el.addEventListener('input', function (e) { var n = e.target.closest('[data-num]'); if (n) { f[n.dataset.num] = n.value; count(); } });
  }

  /* ---------- Accueil et résultats ---------- */
  function viewHome(main, parts, q) {
    var list = filterListings(q), nf = activeFilterCount(q), split = q.map === '1';
    var searching = q.dest || q.in || q.cat || nf || q.adults;
    main.innerHTML =
      '<section class="search-wrap">' + searchBar(q) +
      '<div class="tabs-line"><a href="#/" class="on">🏠 ' + t('homes') + '</a><a href="#/experiences">🎈 ' + t('experiences') + '</a></div></section>' +
      '<div class="cat-bar"><div class="cats" role="tablist">' + CATEGORIES.map(function (c) {
        var on = (q.cat || 'all') === c.id;
        return '<a role="tab" class="cat' + (on ? ' on' : '') + '" href="#/recherche' + U.qs(Object.assign({}, q, { cat: c.id === 'all' ? '' : c.id, bounds: '' })) + '"><span>' + c.icon + '</span>' + t('cat_' + c.id) + '</a>';
      }).join('') + '</div><button class="btn outline filter-btn" data-filters>⚙ ' + t('filters') + (nf ? ' <i class="count">' + nf + '</i>' : '') + '</button></div>' +
      (!searching ? destinationsStrip() : '') +
      (!Store.publicListings().length ? '<div class="results-head hidden">' : '<div class="results-head">') + '<h1 class="h2">' + (searching ? t('n_places', { n: list.length }) + (q.dest ? ' · ' + esc(q.dest) : '') : t('home_title')) + '</h1>' +
      '<div class="row"><select class="select" data-sort aria-label="' + t('sort') + '">' + [['', 'sort_relevance'], ['price_asc', 'sort_price_asc'], ['price_desc', 'sort_price_desc'], ['rating', 'sort_rating']].map(function (o) { return '<option value="' + o[0] + '"' + ((q.sort || '') === o[0] ? ' selected' : '') + '>' + t(o[1]) + '</option>'; }).join('') + '</select>' +
      '<button class="btn outline" data-map>' + (split ? '▦ ' + t('show_list') : '🗺️ ' + t('show_map')) + '</button></div></div>' +
      (q.in && q.out ? '<p class="muted small results-note">' + t('prices_include_fees') + '</p>' : '') +
      '<div class="results' + (split ? ' split' : '') + '"><div class="grid">' + (list.length ? list.map(function (l) { return U.card(l, q); }).join('')
        : !Store.publicListings().length
          ? '<div class="empty"><div class="big">🏡</div><h2>' + t('empty_home_title') + '</h2><p class="muted">' + t('empty_home_desc') + '</p><a class="btn primary" href="#/hote/devenir">' + t('become_host') + '</a></div>'
          : '<div class="empty"><div class="big">🔎</div><h2>' + t('no_results') + '</h2><p class="muted">' + t('no_results_desc') + '</p><a class="btn primary" href="#/">' + t('clear_all') + '</a></div>') + '</div>' +
      (split ? '<div class="map-col"><div id="map" class="map"></div><button class="btn primary map-zone hidden" data-zone>' + t('search_this_area') + '</button></div>' : '') + '</div>';
    bindSearchBar(main, q);
    main.querySelector('[data-filters]').onclick = function () { filtersModal(q); };
    main.querySelector('[data-sort]').onchange = function (e) { App.go('#/recherche' + U.qs(Object.assign({}, q, { sort: e.target.value }))); };
    main.querySelector('[data-map]').onclick = function () { App.go('#/recherche' + U.qs(Object.assign({}, q, { map: split ? '' : '1', bounds: '' }))); };
    if (split) drawResultsMap(main, list, q);
  }

  function destinationsStrip() {
    /* Destinations calculées à partir des logements réellement publiés (aucune liste inventée). */
    var counts = {};
    Store.publicListings().forEach(function (l) { counts[l.country] = (counts[l.country] || 0) + 1; });
    var codes = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    if (!codes.length) return '';
    return '<section class="dest-strip"><h2 class="h3">' + t('popular_destinations') + '</h2><div class="chips dest-chips">' + codes.map(function (c) {
      var name = tr(COUNTRIES[c]);
      return '<a class="chip" href="#/recherche' + U.qs({ dest: name }) + '">📍 ' + esc(name) + ' <small class="muted">' + counts[c] + '</small></a>';
    }).join('') + '</div></section>';
  }

  function drawResultsMap(main, list, q) {
    var el = main.querySelector('#map'), map = U.makeMap(el, [30, 10], 2);
    if (!map) return;
    var pts = [];
    list.forEach(function (l) {
      var label = q.in && q.out ? U.money(Pricing.quote(l, q.in, q.out, 1).total) : U.money(l.price);
      L.marker([l.lat, l.lng], { icon: U.pricePin(l, label) }).addTo(map).bindPopup('<a class="mini" href="#/logement/' + l.id + U.qs({ in: q.in, out: q.out, adults: q.adults }) + '"><span style="' + U.bg(l) + '"></span><b>' + esc(U.title(l)) + '</b><small>★ ' + U.rating(l.rating) + ' · ' + label + '</small></a>');
      pts.push([l.lat, l.lng]);
    });
    if (q.bounds) { var b = q.bounds.split(',').map(Number); map.fitBounds([[b[0], b[1]], [b[2], b[3]]]); }
    else if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 12 });
    var zone = main.querySelector('[data-zone]'), ready = false;
    setTimeout(function () { ready = true; map.invalidateSize(); }, 400);
    map.on('moveend', function () { if (ready) zone.classList.remove('hidden'); });
    zone.onclick = function () { var b = map.getBounds(); App.go('#/recherche' + U.qs(Object.assign({}, q, { bounds: [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map(function (x) { return x.toFixed(3); }).join(',') }))); };
  }

  /* ---------- Fiche logement ---------- */
  function viewListing(main, parts, q) {
    var l = Store.listing(parts[1]);
    if (!l || !l.title || (l.status !== 'approved' && !U.isMine(l))) { main.innerHTML = '<div class="empty"><h2>' + t('not_found') + '</h2><a class="btn primary" href="#/">' + t('back_home') + '</a></div>'; return; }
    var st = { ci: q.in || '', co: q.out || '', g: guestsOf(q) };
    if (!st.g.adults) st.g.adults = 1;
    var booked = Store.bookedRanges(l);
    function nightBooked(d) { return (l.blocked && l.blocked[d]) || booked.some(function (r) { return d >= r[0] && d < r[1]; }); }
    /* Toutes les photos de l'hôte ; la grille en montre 5, la visionneuse les montre toutes. */
    var imgs = Img.hasPhotos(l) ? l.photos.map(function (p) { return Img.src(p); }) : [Img.placeholder];
    var grid5 = [0, 1, 2, 3, 4].map(function (i) { return imgs[i] || imgs[i % imgs.length]; });
    var amList = l.am.filter(function (a) { return SAFETY.indexOf(a) === -1; });
    var hostName = U.hostName(l);
    var years = new Date().getFullYear() - l.host.since;

    main.innerHTML =
      '<div class="page listing">' +
      '<div class="listing-head"><h1>' + esc(U.title(l)) + '</h1><div class="row-between"><div class="muted">★ ' + U.rating(l.rating) + ' · <a href="#reviews" class="link">' + t('n_reviews', { n: l.reviews }) + '</a> · ' + esc(U.place(l)) + '</div>' +
      '<div class="row"><button class="btn ghost" data-share>⇪ ' + t('share') + '</button><button class="btn ghost" data-fav="' + l.id + '">♡ ' + t('save') + '</button></div></div></div>' +
      (Img.hasPhotos(l)
        ? '<div class="gallery">' + grid5.map(function (src, i) { return '<button class="g' + i + '" data-photo="' + i + '" style="background-image:url(' + src + ')" aria-label="' + t('photo_n', { n: i + 1 }) + '"></button>'; }).join('') + '<button class="btn light all-photos" data-photo="0">▦ ' + t('show_n_photos', { n: imgs.length }) + '</button></div>'
        : '<div class="no-photo" style="background-image:url(' + Img.placeholder + ')"><span>' + t('photos_coming') + '</span></div>') +
      '<div class="listing-cols"><div class="listing-main">' +
      '<section class="sec"><h2 class="h3">' + t('kind_' + l.kind) + ' · ' + esc(U.place(l)) + '</h2><p class="muted">' + [t('n_guests', { n: l.guests }), t('n_bedrooms', { n: l.bedrooms }), t('n_beds', { n: l.beds }), t('n_baths', { n: l.baths })].join(' · ') + '</p></section>' +
      (l.fav ? '<section class="sec gfav"><b>🏅 ' + t('guest_favorite') + '</b><span class="muted">' + t('guest_favorite_long') + '</span><span class="big-rating">' + U.rating(l.rating) + '</span></section>' : '') +
      '<section class="sec host-mini">' + U.avatar(hostName, 44) + '<div><b>' + t('hosted_by', { name: esc(hostName) }) + '</b><div class="muted small">' + (l.host.ex ? t('exceptional_host') + ' · ' : '') + (years >= 1 ? t('n_years_hosting', { n: years }) : t('new_host')) + '</div></div></section>' +
      '<section class="sec highlights">' +
      (l.self ? '<div><span>🔑</span><b>' + t('self_checkin') + '</b><small class="muted">' + t('self_checkin_desc') + '</small></div>' : '') +
      (l.host.ex ? '<div><span>🏅</span><b>' + t('host_is_exceptional', { name: esc(hostName) }) + '</b><small class="muted">' + t('exceptional_host_desc') + '</small></div>' : '') +
      '<div><span>📅</span><b>' + t('policy_' + l.policy) + '</b><small class="muted">' + t('policy_' + l.policy + '_desc') + '</small></div></section>' +
      '<section class="sec"><p class="desc">' + esc(tr(l.desc)) + '</p>' + (S().prefs.translate && I18N.lang !== 'fr' ? '<p class="muted small">🌐 ' + t('translated_auto') + '</p>' : '') + '</section>' +
      '<section class="sec"><h2 class="h3">' + t('where_you_sleep') + '</h2><div class="rooms">' + Array.apply(null, { length: Math.min(l.bedrooms, 3) }).map(function (x, i) { return '<div class="room"><span style="background-image:url(' + Img.url(l, i ? 'salon' : 'chambre') + ')"></span><b>' + t('bedroom_n', { n: i + 1 }) + '</b><small class="muted">' + t(i ? 'bed_double' : 'bed_king') + '</small></div>'; }).join('') + '</div></section>' +
      '<section class="sec"><h2 class="h3">' + t('what_offers') + '</h2><ul class="am-list">' + amList.slice(0, 10).map(function (a) { return '<li><span>' + AMENITIES[a] + '</span>' + t('am_' + a) + '</li>'; }).join('') + '</ul>' +
      '<button class="btn outline" data-all-am>' + t('show_all_amenities', { n: l.am.length }) + '</button></section>' +
      '<section class="sec"><h2 class="h3" id="cal-title">' + t('select_dates') + '</h2><p class="muted small" id="cal-sub"></p><div id="lcal" class="inline-cal"></div></section>' +
      '<section class="sec" id="reviews"><h2 class="h3">★ ' + U.rating(l.rating) + ' · ' + t('n_reviews', { n: l.reviews }) + '</h2>' +
      (l.reviews ? '<div class="subratings">' + ['clean', 'accuracy', 'checkin', 'comm', 'location', 'value'].map(function (k) { return '<div><span>' + t('sub_' + k) + '</span><i><b style="width:' + (l.sub[k] / 5 * 100) + '%"></b></i><small>' + U.num(l.sub[k], 1) + '</small></div>'; }).join('') + '</div>' +
        '<div class="reviews">' + l.reviewList.map(reviewHtml).join('') + '</div><button class="btn outline" data-all-rev>' + t('show_all_reviews', { n: l.reviews }) + '</button>' : '<p class="muted">' + t('no_reviews_yet') + '</p>') + '</section>' +
      '<section class="sec"><h2 class="h3">' + t('where_you_be') + '</h2><p class="muted">' + esc(U.place(l)) + '</p><div id="lmap" class="map small-map"></div><p class="muted small">' + t('exact_location_note') + '</p></section>' +
      '<section class="sec host-card"><h2 class="h3">' + t('meet_host') + '</h2><div class="host-box"><div class="host-id">' + U.avatar(hostName, 72) + '<b>' + esc(hostName) + '</b>' + (l.host.ex ? '<small>🏅 ' + t('exceptional_host') + '</small>' : '') + '<div class="host-stats"><span><b>' + U.num(l.reviews) + '</b>' + t('reviews') + '</span><span><b>' + U.rating(l.rating) + '</b>' + t('rating') + '</span>' + (years >= 1 ? '<span><b>' + years + '</b>' + t('years_hosting') + '</span>' : '') + '</div></div>' +
      '<div><p>' + t('host_langs', { langs: l.host.langs.map(function (x) { return (CONFIG.languages.find(function (c) { return c.id === x; }) || {}).label || x; }).join(', ') }) + '</p>' +
      ((Store.account(l.hostId) || {}).idStatus === 'verified' ? '<p class="muted small">✔ ' + t('identity_verified') + '</p>' : '') +
      (U.isMine(l) ? '' : '<button class="btn outline" data-contact>' + t('contact_host') + '</button>') + '<p class="muted small">🛡️ ' + t('protect_payment') + '</p></div></div></section>' +
      '<section class="sec"><h2 class="h3">' + t('things_to_know') + '</h2><div class="know">' +
      '<div><b>' + t('house_rules') + '</b><p>' + t('checkin_after', { h: l.rules.checkin }) + '</p><p>' + t('checkout_before', { h: l.rules.checkout }) + '</p><p>' + t('max_n_guests', { n: l.guests }) + '</p><p>' + t(l.rules.pets ? 'pets_ok' : 'no_pets') + '</p><p>' + t('no_parties') + '</p><p>' + t('no_smoking') + '</p></div>' +
      '<div><b>' + t('safety_property') + '</b>' + SAFETY.map(function (a) { return '<p>' + (l.am.indexOf(a) !== -1 ? '✔ ' : '✖ ') + t('am_' + a) + '</p>'; }).join('') + '</div>' +
      '<div><b>' + t('cancellation_policy') + '</b><p>' + t('policy_' + l.policy + '_desc') + '</p><button class="link" data-policy>' + t('learn_more') + '</button></div></div>' +
      '<button class="link small" data-report>🚩 ' + t('report_listing') + '</button></section>' +
      '</div>' +
      '<aside class="book-box" id="book-box"></aside></div></div>' +
      '<div class="mobile-book" id="mobile-book"></div>';

    var calTitle = main.querySelector('#cal-title'), calSub = main.querySelector('#cal-sub');
    var cal = Cal.mount(main.querySelector('#lcal'), { ci: st.ci, co: st.co, months: window.innerWidth > 900 ? 2 : 1, isNightBooked: nightBooked, onChange: function (a, b) { st.ci = a; st.co = b || ''; refresh(); } });

    function refresh() {
      var n = U.nights(st.ci, st.co), gTotal = st.g.adults + st.g.children;
      calTitle.textContent = n ? t('n_nights_in', { n: n, city: tr(l.city) }) : t('select_dates');
      calSub.textContent = n ? U.range(st.ci, st.co) : t('add_dates_for_price');
      var box = main.querySelector('#book-box'), q2 = n ? Pricing.quote(l, st.ci, st.co, gTotal) : null;
      var err = n && n < l.minN ? t('min_nights_err', { n: l.minN }) : '';
      box.innerHTML = '<div class="bb-price">' + (q2 ? '<b>' + U.money(q2.total) + '</b> ' + t('total_for_nights', { n: n }) : '<b>' + U.money(l.price) + '</b> ' + t('per_night')) + '</div>' +
        '<div class="bb-fields"><button type="button" data-bdates><small>' + t('checkin') + '</small>' + (st.ci ? U.date(st.ci, { day: 'numeric', month: 'numeric', year: 'numeric' }) : t('add_date')) + '</button><button type="button" data-bdates><small>' + t('checkout') + '</small>' + (st.co ? U.date(st.co, { day: 'numeric', month: 'numeric', year: 'numeric' }) : t('add_date')) + '</button>' +
        '<button type="button" class="wide" data-bguests><small>' + t('guests') + '</small>' + U.guestsLabel(st.g) + '</button></div>' +
        (err ? '<p class="error">' + err + '</p>' : '') +
        '<button class="btn primary block lg" data-reserve ' + (err ? 'disabled' : '') + '>' + (n ? t(l.instant ? 'reserve' : 'request_book') : t('check_availability')) + '</button>' +
        (n ? '<p class="center muted small">' + t('not_charged_yet') + '</p>' + breakdown(q2, l) : '') +
        '<p class="muted small center">' + t('min_stay', { n: l.minN }) + '</p>';
      main.querySelector('#mobile-book').innerHTML = '<div><b>' + (q2 ? U.money(q2.total) : U.money(l.price)) + '</b> <small>' + (q2 ? t('total_for_nights', { n: n }) : t('per_night')) + '</small>' + (n ? '<br><small class="link">' + U.range(st.ci, st.co) + '</small>' : '') + '</div><button class="btn primary" data-reserve ' + (err ? 'disabled' : '') + '>' + (n ? t(l.instant ? 'reserve' : 'request_book') : t('check_availability')) + '</button>';
      history.replaceState(null, '', '#/logement/' + l.id + U.qs({ in: st.ci, out: st.co, adults: st.g.adults, children: st.g.children || '', infants: st.g.infants || '', pets: st.g.pets || '' }));
    }
    refresh();

    main.addEventListener('click', function (e) {
      if (e.target.closest('[data-bdates]') || (e.target.closest('[data-reserve]') && !U.nights(st.ci, st.co))) {
        datesModal({ ci: st.ci, co: st.co, isNightBooked: nightBooked, minNights: l.minN, onApply: function (a, b) { st.ci = a; st.co = b; cal.state.ci = a; cal.state.co = b; cal.redraw(); refresh(); } });
        return;
      }
      if (e.target.closest('[data-bguests]')) { guestsModal(st.g, l.guests, l.rules.pets, function (g) { st.g = g; refresh(); }); return; }
      if (e.target.closest('[data-reserve]')) { if (U.isMine(l)) { U.toast(t('own_listing')); return; } App.go('#/reserver/' + l.id + U.qs({ in: st.ci, out: st.co, adults: st.g.adults, children: st.g.children || '', infants: st.g.infants || '', pets: st.g.pets || '' })); return; }
      var ph = e.target.closest('[data-photo]');
      if (ph) {
        var tour = U.modal('<div class="photo-tour">' + imgs.map(function (s, i) { return '<img id="tour-' + i + '" src="' + s + '" alt="' + t('photo_n', { n: i + 1 }) + '" loading="lazy">'; }).join('') + '</div>', { full: true, title: esc(U.title(l)) + ' · ' + t('show_n_photos', { n: imgs.length }) });
        var target = tour.el.querySelector('#tour-' + Math.min(+ph.dataset.photo, imgs.length - 1));
        if (target && +ph.dataset.photo > 0) setTimeout(function () { target.scrollIntoView({ block: 'start' }); }, 50);
        return;
      }
      if (e.target.closest('[data-all-am]')) { U.modal('<ul class="am-list full">' + l.am.map(function (a) { return '<li><span>' + AMENITIES[a] + '</span>' + t('am_' + a) + '</li>'; }).join('') + '</ul>', { title: t('what_offers') }); return; }
      if (e.target.closest('[data-all-rev]')) { U.modal('<div class="reviews col">' + l.reviewList.map(reviewHtml).join('') + '</div>', { title: '★ ' + U.rating(l.rating) + ' · ' + t('n_reviews', { n: l.reviews }) }); return; }
      if (e.target.closest('[data-policy]')) { policyModal(l, st.ci); return; }
      if (e.target.closest('[data-share]')) { shareModal(location.href, U.title(l)); return; }
      if (e.target.closest('[data-contact]')) { U.requireLogin(function () { if (U.isMine(l)) { U.toast(t('own_listing')); return; } var th = Store.threadFor(l.id, Store.myId(), l.hostId); App.go('#/messages/' + th.id); }); return; }
      if (e.target.closest('[data-report]')) { reportModal(l); return; }
    });

    var map = U.makeMap(main.querySelector('#lmap'), [l.lat, l.lng], 13);
    if (map) { L.circle([l.lat, l.lng], { radius: 500, color: '#0e4f63', fillOpacity: .15 }).addTo(map); setTimeout(function () { map.invalidateSize(); }, 300); }
    if (!U.isMine(l)) { l.views = (l.views || 0) + 1; Store.save(); }
  }

  function reviewHtml(r) {
    return '<div class="review"><div class="row">' + U.avatar(r.name, 40) + '<div><b>' + esc(r.name) + '</b><small class="muted block">' + U.month(r.date) + '</small></div></div><div class="stars">' + '★'.repeat(r.rating) + '</div><p>' + esc(tr(r.text)) + '</p></div>';
  }

  window.breakdown = function (q2, l) {
    var rows = [[t('price_x_nights', { p: U.money(q2.avg), n: q2.nights }), q2.subtotal]];
    if (q2.discount) rows.push([t(q2.discountRate === l.monthlyDiscount && q2.nights >= 28 ? 'monthly_discount' : 'weekly_discount'), -q2.discount]);
    if (q2.extra) rows.push([t('extra_guest_fee'), q2.extra]);
    if (q2.cleaning) rows.push([t('cleaning_fee'), q2.cleaning]);
    rows.push([t('service_fee'), q2.fee]);
    if (q2.taxes) rows.push([t('taxes'), q2.taxes]);
    if (q2.coupon) rows.push([t('coupon'), -q2.coupon]);
    if (q2.credit) rows.push([t('credit_used'), -q2.credit]);
    return '<div class="breakdown">' + rows.map(function (r) { return '<div><span>' + r[0] + '</span><span>' + (r[1] < 0 ? '−' + U.money(-r[1]) : U.money(r[1])) + '</span></div>'; }).join('') + '<div class="total"><span>' + t('total') + ' (' + U.cur() + ')</span><span>' + U.money(q2.total) + '</span></div></div>';
  };

  window.policyModal = function (l, ci) {
    var steps = CONFIG.policies[l.policy];
    U.modal('<p>' + t('policy_' + l.policy + '_desc') + '</p><div class="timeline">' + steps.map(function (s) {
      var label = s[0] ? (ci ? t('before_date', { d: U.date(Store.addDays(ci, -s[0])) }) : t('n_days_before', { n: s[0] })) : t('after_that');
      return '<div><b>' + label + '</b><span>' + (s[1] === 1 ? t('full_refund') : s[1] ? t('partial_refund', { p: U.pct(s[1]) }) : t('no_refund')) + '</span></div>';
    }).join('') + '</div><p class="muted small">' + t('policy_fee_note') + '</p>', { title: t('cancellation_policy') + ' · ' + t('policy_' + l.policy) });
  };

  window.shareModal = function (url, title) {
    var m = U.modal('<p class="muted">' + esc(title) + '</p><div class="stack"><button class="btn outline block" data-copy>🔗 ' + t('copy_link') + '</button><a class="btn outline block" target="_blank" rel="noopener" href="mailto:?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(url) + '">✉️ ' + t('email') + '</a><a class="btn outline block" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(title + ' ' + url) + '">💬 WhatsApp</a></div>', { title: t('share') });
    m.el.querySelector('[data-copy]').onclick = function () { try { navigator.clipboard.writeText(url); } catch (e) { /* presse-papiers indisponible */ } U.toast(t('link_copied')); m.close(); };
  };

  function reportModal(l) {
    var reasons = ['report_inaccurate', 'report_scam', 'report_offensive', 'report_other'];
    var m = U.modal('<p class="muted">' + t('report_desc') + '</p><div class="stack">' + reasons.map(function (r) { return '<label class="radio-row"><input type="radio" name="r" value="' + r + '"> ' + t(r) + '</label>'; }).join('') + '</div><textarea class="textarea" placeholder="' + t('details_optional') + '"></textarea><div class="row-end"><button class="btn primary" data-send>' + t('send') + '</button></div>', { title: t('report_listing') });
    m.el.querySelector('[data-send]').onclick = function () {
      var r = m.el.querySelector('input[name=r]:checked'); if (!r) { U.toast(t('choose_reason')); return; }
      S().admin.flagged.unshift({ id: Store.uid('f'), listingId: l.id, author: S().user ? S().user.name : t('anonymous'), reason: r.value, text: '', status: 'pending', kind: 'listing' });
      Store.save(); m.close(); U.toast(t('report_sent'));
    };
  }

  /* ---------- Réservation et paiement ---------- */
  function viewCheckout(main, parts, q) {
    var l = Store.listing(parts[1]);
    if (!l || !q.in || !q.out || l.status !== 'approved') { App.go('#/logement/' + parts[1]); return; }
    if (U.isMine(l)) { U.toast(t('own_listing')); App.go('#/logement/' + l.id); return; }
    var g = guestsOf(q); if (!g.adults) g.adults = 1;
    var ps = { method: 'card', plan: 'full', coupon: '', useCredit: false, message: '' };
    var days = U.nights(U.today(), q.in), canSplit = days >= CONFIG.splitPaymentMinDays;

    function quote() { return Pricing.quote(l, q.in, q.out, g.adults + g.children, { coupon: ps.coupon, credit: ps.useCredit ? S().credit : 0 }); }

    function draw() {
      var q2 = quote(), half = Math.round(q2.total / 2);
      main.innerHTML = '<div class="page checkout"><a class="back" href="#/logement/' + l.id + U.qs(q) + '">‹ ' + t('back') + '</a><h1>' + t(l.instant ? 'confirm_pay' : 'request_to_book') + '</h1>' +
        '<div class="co-cols"><div class="co-main">' +
        (!l.instant ? '<div class="note">⏳ ' + t('request_note', { name: esc(U.hostName(l)) }) + '</div>' : '') +
        '<section class="sec"><h2 class="h3">' + t('your_trip') + '</h2><div class="row-between"><div><b>' + t('dates') + '</b><div class="muted">' + U.range(q.in, q.out) + '</div></div><button class="link" data-edit-dates>' + t('edit') + '</button></div>' +
        '<div class="row-between"><div><b>' + t('guests') + '</b><div class="muted">' + U.guestsLabel(g) + '</div></div><button class="link" data-edit-guests>' + t('edit') + '</button></div></section>' +
        '<section class="sec"><h2 class="h3">' + t('choose_when_pay') + '</h2>' +
        '<label class="radio-card"><input type="radio" name="plan" value="full" ' + (ps.plan === 'full' ? 'checked' : '') + '><span><b>' + t('pay_full', { a: U.money(q2.total) }) + '</b></span></label>' +
        '<label class="radio-card' + (canSplit ? '' : ' disabled') + '"><input type="radio" name="plan" value="split" ' + (ps.plan === 'split' ? 'checked' : '') + (canSplit ? '' : ' disabled') + '><span><b>' + t('pay_part', { a: U.money(half) }) + '</b><small class="muted block">' + (canSplit ? t('pay_part_desc', { a: U.money(q2.total - half), d: U.date(Store.addDays(q.in, -7)) }) : t('pay_part_unavailable', { n: CONFIG.splitPaymentMinDays })) + '</small></span></label></section>' +
        '<section class="sec"><h2 class="h3">' + t('pay_with') + '</h2><div class="pay-methods">' + CONFIG.paymentMethods.map(function (pm) { return '<label class="pay-m' + (ps.method === pm ? ' on' : '') + '"><input type="radio" name="pm" value="' + pm + '" ' + (ps.method === pm ? 'checked' : '') + '><span class="pm-ico">' + payIcon(pm) + '</span>' + t('pay_' + pm) + '</label>'; }).join('') + '</div>' +
        '<div id="pm-detail">' + payDetail(ps.method, q2.total) + '</div>' +
        '<div class="row coupon"><input class="input" id="coupon" placeholder="' + t('coupon_code') + '" value="' + esc(ps.coupon) + '"><button class="btn outline" data-coupon>' + t('apply') + '</button></div>' +
        (S().credit ? '<label class="switch-row"><span>' + t('use_credit', { a: U.money(S().credit) }) + '</span><input type="checkbox" data-credit ' + (ps.useCredit ? 'checked' : '') + '></label>' : '') + '</section>' +
        '<section class="sec"><h2 class="h3">' + t('message_host') + '</h2><p class="muted small">' + t('message_host_desc', { name: esc(U.hostName(l)) }) + '</p><textarea class="textarea" id="msg" placeholder="' + t('message_host_ph') + '">' + esc(ps.message) + '</textarea></section>' +
        '<section class="sec"><h2 class="h3">' + t('cancellation_policy') + '</h2><p>' + t('policy_' + l.policy + '_desc') + ' <button class="link" data-policy>' + t('learn_more') + '</button></p></section>' +
        '<section class="sec"><h2 class="h3">' + t('ground_rules') + '</h2><ul class="bullets"><li>' + t('rule_follow') + '</li><li>' + t('rule_treat') + '</li></ul></section>' +
        '<p class="muted small">' + t('legal_confirm') + '</p>' +
        '<button class="btn primary lg" data-confirm>' + t(l.instant ? 'confirm_and_pay' : 'send_request') + '</button>' +
        '</div><aside class="co-side"><div class="sum-card"><div class="row"><span class="sum-img" style="' + U.bg(l) + '"></span><div><b>' + esc(U.title(l)) + '</b><div class="muted small">' + t('type_' + l.type) + '</div><div class="small">★ ' + U.rating(l.rating) + ' (' + l.reviews + ')' + (l.host.ex ? ' · 🏅 ' + t('exceptional_host') : '') + '</div></div></div>' +
        '<h3>' + t('price_details') + '</h3>' + breakdown(q2, l) + (ps.plan === 'split' ? '<div class="breakdown"><div><span>' + t('due_now') + '</span><span>' + U.money(half) + '</span></div><div><span>' + t('due_on', { d: U.date(Store.addDays(q.in, -7)) }) + '</span><span>' + U.money(q2.total - half) + '</span></div></div>' : '') + '</div></aside></div></div>';
    }
    draw();

    main.addEventListener('change', function (e) {
      if (e.target.name === 'plan') { ps.plan = e.target.value; keep(); draw(); }
      if (e.target.name === 'pm') { ps.method = e.target.value; keep(); draw(); }
      if (e.target.matches('[data-credit]')) { ps.useCredit = e.target.checked; keep(); draw(); }
    });
    function keep() { var m = main.querySelector('#msg'); if (m) ps.message = m.value; }
    main.addEventListener('click', function (e) {
      if (e.target.closest('[data-edit-dates]')) { var booked = Store.bookedRanges(l); datesModal({ ci: q.in, co: q.out, minNights: l.minN, isNightBooked: function (d) { return booked.some(function (r) { return d >= r[0] && d < r[1]; }); }, onApply: function (a, b) { if (a && b) App.go('#/reserver/' + l.id + U.qs(Object.assign({}, q, { in: a, out: b }))); } }); }
      if (e.target.closest('[data-edit-guests]')) guestsModal(g, l.guests, l.rules.pets, function (ng) { App.go('#/reserver/' + l.id + U.qs(Object.assign({}, q, { adults: ng.adults, children: ng.children || '', infants: ng.infants || '', pets: ng.pets || '' }))); });
      if (e.target.closest('[data-policy]')) policyModal(l, q.in);
      if (e.target.closest('[data-coupon]')) {
        keep(); var c = main.querySelector('#coupon').value.trim().toUpperCase();
        if (!CONFIG.coupons[c]) U.toast(t('coupon_invalid'));
        else if (S().couponsUsed.indexOf(c) !== -1) U.toast(t('coupon_used'));
        else { ps.coupon = c; U.toast(t('coupon_applied')); draw(); }
      }
      if (e.target.closest('[data-confirm]')) {
        keep();
        if (!l.instant && !ps.message.trim()) { U.toast(t('message_required')); main.querySelector('#msg').focus(); return; }
        if (ps.method === 'card') {
          var num = (main.querySelector('#cc-num') || {}).value || '';
          if (num.replace(/\s/g, '').length < 12) { U.toast(t('card_invalid')); return; }
        }
        U.requireLogin(function () { pay(); });
      }
    });

    function pay() {
      var btn = main.querySelector('[data-confirm]');
      btn.disabled = true; btn.textContent = t('processing');
      setTimeout(function () {
        var q2 = quote(), half = Math.round(q2.total / 2);
        var b = Store.addBooking({ kind: 'stay', listingId: l.id, checkin: q.in, checkout: q.out, guests: g, quote: q2, total: q2.total,
          paid: ps.plan === 'split' ? half : q2.total, due: ps.plan === 'split' ? { amount: q2.total - half, date: Store.addDays(q.in, -7) } : null,
          payMethod: ps.method, coupon: ps.coupon, creditUsed: q2.credit, status: l.instant ? 'confirmed' : 'pending', message: ps.message });
        var th = Store.threadFor(l.id, Store.myId(), l.hostId);
        th.bookingId = b.id;
        if (ps.message.trim()) Store.addMessage(th.id, { from: 'me', text: ps.message.trim() });
        Store.addMessage(th.id, { from: 'system', key: l.instant ? 'sys_booking_confirmed' : 'sys_request_sent', params: { dates: q.in + '|' + q.out } });
        Store.notify(l.instant ? 'notif_booking_confirmed' : 'notif_request_sent', { title: l.title }, '#/voyage/' + b.id);
        Store.notify('notif_email_receipt', { email: S().user.email || S().user.name }, '#/recu/' + b.id);
        var m = U.modal('<div class="center"><div class="big">' + (l.instant ? '🎉' : '⏳') + '</div><h2>' + t(l.instant ? 'booking_confirmed' : 'request_sent') + '</h2><p class="muted">' + t(l.instant ? 'booking_confirmed_desc' : 'request_sent_desc', { name: esc(U.hostName(l)) }) + '</p><a class="btn primary" href="#/voyage/' + b.id + '">' + t('view_trip') + '</a></div>');
        m.el.querySelector('a').onclick = function () { m.close(); };
      }, 1200);
    }
  }

  function payIcon(pm) { return { card: '💳', paypal: '🅿️', applepay: '', googlepay: 'G', alipay: '支', wechat: '💚', installments: '➗' }[pm]; }
  function payDetail(pm, total) {
    if (pm === 'card') return '<div class="note small">🧪 ' + t('test_payment_note') + '</div><div class="card-form"><label class="field wide"><span>' + t('card_number') + '</span><input id="cc-num" inputmode="numeric" value="4242 4242 4242 4242" autocomplete="off"></label><label class="field"><span>' + t('expiry') + '</span><input value="12/29" autocomplete="off"></label><label class="field"><span>CVV</span><input value="123" autocomplete="off"></label><label class="field wide"><span>' + t('country_region') + '</span><select class="select">' + Object.keys(window.COUNTRIES).map(function (c) { return '<option>' + esc(tr(COUNTRIES[c])) + '</option>'; }).join('') + '</select></label></div>';
    if (pm === 'installments') return '<div class="note small">' + t('installments_desc', { a: U.money(total / 4, true) }) + '</div>';
    return '<div class="note small">' + t('redirect_note', { p: t('pay_' + pm) }) + '</div>';
  }

  /* ---------- Expériences ---------- */
  function viewExperiences(main) {
    if (!EXPERIENCES.length) {
      main.innerHTML = '<section class="search-wrap"><div class="tabs-line"><a href="#/">🏠 ' + t('homes') + '</a><a href="#/experiences" class="on">🎈 ' + t('experiences') + '</a></div></section>' +
        '<div class="page"><div class="empty"><div class="big">🎈</div><h2>' + t('no_experiences') + '</h2><p class="muted">' + t('no_experiences_desc') + '</p></div></div>';
      return;
    }
    main.innerHTML = '<section class="search-wrap"><div class="tabs-line"><a href="#/">🏠 ' + t('homes') + '</a><a href="#/experiences" class="on">🎈 ' + t('experiences') + '</a></div></section>' +
      '<div class="page"><h1 class="h2">' + t('experiences_title') + '</h1><p class="muted">' + t('experiences_desc') + '</p><div class="grid">' +
      EXPERIENCES.map(function (x) {
        return '<article class="card"><a href="#/experience/' + x.id + '" class="card-img tall" style="' + U.bg(x) + '"></a><a href="#/experience/' + x.id + '" class="card-body"><div class="card-line"><b>' + esc(tr(x.title)) + '</b></div><div class="muted small">★ ' + U.num(x.rating, 2) + ' (' + x.reviews + ') · ' + esc(tr(x.city)) + '</div><div class="price">' + t('from_per_person', { a: U.money(x.price) }) + '</div></a></article>';
      }).join('') + '</div></div>';
  }
  function viewExperience(main, parts) {
    var x = EXPERIENCES.find(function (e) { return e.id === parts[1]; });
    if (!x) return App.go('#/experiences');
    var slots = [1, 2, 3, 4, 5, 6].map(function (i) { return Store.iso(i); }), sel = { d: slots[0], n: 2 };
    main.innerHTML = '<div class="page listing"><a class="back" href="#/experiences">‹ ' + t('experiences') + '</a><h1>' + esc(tr(x.title)) + '</h1><p class="muted">★ ' + U.num(x.rating, 2) + ' · ' + t('n_reviews', { n: x.reviews }) + ' · ' + esc(tr(x.city)) + '</p>' +
      '<div class="exp-hero" style="' + U.bg(x) + '"></div><div class="listing-cols"><div class="listing-main"><section class="sec"><p>' + t('exp_duration', { n: U.num(x.hours, x.hours % 1 ? 1 : 0) }) + ' · ' + t('exp_langs') + ' · ' + t('exp_group') + '</p><p class="desc">' + t('exp_generic_desc') + '</p></section>' +
      '<section class="sec"><h2 class="h3">' + t('choose_date') + '</h2><div class="slots">' + slots.map(function (d) { return '<button class="slot' + (d === sel.d ? ' on' : '') + '" data-slot="' + d + '"><b>' + U.date(d, { weekday: 'short', day: 'numeric', month: 'short' }) + '</b><small>10:00</small></button>'; }).join('') + '</div></section></div>' +
      '<aside class="book-box"><div class="bb-price"><b>' + U.money(x.price) + '</b> ' + t('per_person') + '</div><div class="counter-row"><b>' + t('participants') + '</b><div class="counter"><button data-p="-1">−</button><span id="pn">2</span><button data-p="1">+</button></div></div><div class="breakdown"><div class="total"><span>' + t('total') + '</span><span id="ptot">' + U.money(x.price * 2) + '</span></div></div><button class="btn primary block lg" data-book>' + t('reserve') + '</button></aside></div></div>';
    main.addEventListener('click', function (e) {
      var s = e.target.closest('[data-slot]'); if (s) { sel.d = s.dataset.slot; main.querySelectorAll('[data-slot]').forEach(function (b) { b.classList.toggle('on', b === s); }); }
      var p = e.target.closest('[data-p]'); if (p) { sel.n = Math.max(1, Math.min(10, sel.n + (+p.dataset.p))); main.querySelector('#pn').textContent = sel.n; main.querySelector('#ptot').textContent = U.money(x.price * sel.n); }
      if (e.target.closest('[data-book]')) U.requireLogin(function () {
        var b = Store.addBooking({ kind: 'experience', listingId: x.id, checkin: sel.d, checkout: sel.d, guests: { adults: sel.n }, total: x.price * sel.n, paid: x.price * sel.n, payMethod: 'card', status: 'confirmed' });
        Store.notify('notif_booking_confirmed', { title: x.title }, '#/voyage/' + b.id);
        U.toast(t('booking_confirmed')); App.go('#/voyage/' + b.id);
      });
    });
  }

  /* ---------- Favoris ---------- */
  function viewWishlists(main, parts) {
    if (!S().user) { main.innerHTML = loginPrompt('nav_wishlists', 'wishlists_login'); return; }
    if (parts[1]) return viewWishlist(main, parts[1]);
    var lists = S().wishlists;
    main.innerHTML = '<div class="page"><h1>' + t('nav_wishlists') + '</h1>' + (lists.length ? '<div class="grid wl-grid">' + lists.map(function (w) {
      var ls = w.items.map(Store.listing).filter(Boolean);
      return '<a class="wl-card" href="#/favoris/' + w.id + '"><span class="wl-cover">' + [0, 1, 2].map(function (i) { return '<i style="' + (ls[i] ? U.bg(ls[i]) : '') + '"></i>'; }).join('') + '</span><b>' + esc(w.name) + '</b><small class="muted">' + t('n_saved', { n: w.items.length }) + '</small></a>';
    }).join('') + '</div>' : '<div class="empty"><div class="big">♡</div><h2>' + t('no_wishlists') + '</h2><p class="muted">' + t('no_wishlists_desc') + '</p><a class="btn primary" href="#/">' + t('start_exploring') + '</a></div>') + '</div>';
  }
  function viewWishlist(main, id) {
    var w = S().wishlists.find(function (x) { return x.id === id; });
    if (!w) return App.go('#/favoris');
    var ls = w.items.map(Store.listing).filter(Boolean);
    main.innerHTML = '<div class="page"><a class="back" href="#/favoris">‹ ' + t('nav_wishlists') + '</a><div class="row-between"><h1>' + esc(w.name) + '</h1><div class="row"><button class="btn ghost" data-share>⇪ ' + t('share') + '</button><button class="btn ghost" data-rename>✎ ' + t('rename') + '</button><button class="btn ghost" data-del>🗑 ' + t('delete') + '</button></div></div>' +
      (ls.length ? '<div class="grid">' + ls.map(function (l) { return U.card(l); }).join('') + '</div>' : '<p class="muted">' + t('wishlist_empty') + '</p>') + '</div>';
    main.querySelector('[data-share]').onclick = function () { shareModal(location.href, w.name); };
    main.querySelector('[data-rename]').onclick = function () {
      var m = U.modal('<form class="row"><input class="input" name="n" value="' + esc(w.name) + '" required maxlength="50"><button class="btn primary">' + t('save') + '</button></form>', { title: t('rename') });
      m.el.querySelector('form').onsubmit = function (e) { e.preventDefault(); w.name = e.target.n.value.trim(); Store.save(); m.close(); App.render(); };
    };
    main.querySelector('[data-del]').onclick = function () { U.confirm(t('delete_wishlist_q'), t('delete'), function () { Store.deleteWishlist(w.id); App.go('#/favoris'); }, true); };
  }

  window.loginPrompt = function (titleKey, descKey) {
    setTimeout(function () { var b = document.querySelector('[data-login]'); if (b) b.onclick = function () { U.loginModal(); }; });
    return '<div class="page"><h1>' + t(titleKey) + '</h1><div class="empty left"><h2>' + t('login_to_continue') + '</h2><p class="muted">' + t(descKey) + '</p><button class="btn primary" data-login>' + t('nav_login') + '</button></div></div>';
  };

  App.route('home', viewHome);
  App.route('recherche', viewHome);
  App.route('logement', viewListing);
  App.route('reserver', viewCheckout);
  App.route('experiences', viewExperiences);
  App.route('experience', viewExperience);
  App.route('favoris', viewWishlists);
})();
