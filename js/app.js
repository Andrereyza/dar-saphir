/* Dar Saphir : prototype d'application de location entre particuliers.
   Application d'une seule page : chaque écran est une « vue » choisie selon l'adresse (#/...). */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var currentMap = null;
  var installPrompt = null;

  /* ---------- Outils ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
  /* Montants : enregistrés en monnaie de référence (DZD), affichés dans la devise choisie. */
  function cur() { var c = (Store.state.prefs && Store.state.prefs.currency) || 'EUR'; return window.CURRENCIES[c] ? c : 'EUR'; }
  function toDisplay(n) { return n / window.CURRENCIES[cur()].rate; }
  function fromDisplay(n) { return n * window.CURRENCIES[cur()].rate; }
  function euros(n) {
    var c = cur(), v = toDisplay(n);
    v = c === 'DZD' ? Math.round(v / 100) * 100 : Math.round(v);
    var en = I18N.lang() === 'en';
    var s = v.toLocaleString(I18N.locale());
    var sym = window.CURRENCIES[c].symbol;
    if (en && (sym === '€' || sym === '$' || sym === '£' || sym === 'CA$')) return sym + s;
    return (sym === '$' || sym === '£' || sym === 'CA$') ? sym + ' ' + s : s + ' ' + sym;
  }
  function todayISO() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function addDays(iso, n) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function nights(a, b) { if (!a || !b) return 0; return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000); }
  function fmtDate(iso, withYear) {
    if (!iso) return '';
    var o = { day: 'numeric', month: 'short' };
    if (withYear) o.year = 'numeric';
    return new Date(iso + 'T12:00:00').toLocaleDateString(I18N.locale(), o);
  }
  function fmtTime(iso) { return new Date(iso).toLocaleTimeString(I18N.locale(), { hour: '2-digit', minute: '2-digit' }); }
  function overlaps(a, b, ranges) { return ranges.some(function (r) { return a < r[1] && b > r[0]; }); }
  function qs(obj) {
    var parts = [];
    Object.keys(obj).forEach(function (k) { if (obj[k] !== '' && obj[k] != null) parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])); });
    return parts.length ? '?' + parts.join('&') : '';
  }
  function bg(l, type) { return Img.style(l, type); }
  function isInstant(l) { return l.instant !== undefined ? l.instant : l.rating >= 4.88; }
  function rating(l) { return l.reviewsCount ? '★ ' + l.rating.toFixed(2).replace('.', ',') : '★ Nouveau'; }
  function initial(name) { return esc((name || '?').charAt(0).toUpperCase()); }
  function go(hash) { location.hash = hash; }

  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function priceBreakdown(l, checkin, checkout) {
    var n = nights(checkin, checkout);
    var base = n * l.price;
    var service = Math.round(base * window.SERVICE_FEE_RATE);
    return { nights: n, base: base, cleaning: n > 0 ? l.cleaning : 0, service: service, total: n > 0 ? base + l.cleaning + service : 0 };
  }

  function servicesCost(ids, n) {
    return (window.SERVICES || []).filter(function (s) { return ids.indexOf(s.id) !== -1; })
      .reduce(function (sum, s) { return sum + (s.per === 'nuit' ? s.price * n : s.price); }, 0);
  }

  function validateStay(l, checkin, checkout, guests) {
    if (!checkin || !checkout) return 'Choisissez vos dates d’arrivée et de départ.';
    if (checkin < todayISO()) return 'La date d’arrivée est déjà passée.';
    if (checkout <= checkin) return 'Le départ doit être après l’arrivée.';
    if (l.minNights && nights(checkin, checkout) < l.minNights) return 'Séjour de ' + l.minNights + ' nuits minimum pour ce logement.';
    if (overlaps(checkin, checkout, Store.bookedRangesFor(l.id))) return 'Le logement n’est pas disponible à ces dates.';
    if (guests > l.guests) return 'Ce logement accueille ' + l.guests + ' voyageurs maximum.';
    return '';
  }

  /* ---------- Morceaux réutilisés ---------- */
  function card(l, query) {
    var fav = Store.isFavorite(l.id);
    var link = '#/annonce/' + l.id + qs({ arrivee: query.arrivee, depart: query.depart, voyageurs: query.voyageurs });
    var n = nights(query.arrivee, query.depart);
    var priceTxt = n > 0
      ? '<strong>' + euros(priceBreakdown(l, query.arrivee, query.depart).total) + '</strong> au total · ' + n + ' nuit' + (n > 1 ? 's' : '')
      : '<strong>' + euros(l.price) + '</strong> par nuit';
    return '<a class="card" href="' + link + '">' +
      '<div class="card-media" style="' + bg(l) + '">' +
        (l.host.superhost ? '<span class="badge">✦ Sélection Prestige</span>' : (l.mine ? '<span class="badge">Mon annonce</span>' : '')) +
      '</div>' +
      '<button type="button" class="fav-btn' + (fav ? ' on' : '') + '" data-fav="' + l.id + '" aria-pressed="' + fav + '" aria-label="' + (fav ? 'Retirer des favoris' : 'Ajouter aux favoris') + '">' + (fav ? '♥' : '♡') + '</button>' +
      '<div class="card-body">' +
        '<div class="card-row"><span class="card-title">' + esc(l.city) + ', ' + esc(l.region) + '</span><span class="card-rating">' + rating(l) + '</span></div>' +
        '<div class="card-sub">' + esc(l.title) + '</div>' +
        '<div class="card-sub">' + esc(l.type) + ' · ' + l.guests + ' voyageurs</div>' +
        '<div class="card-price">' + priceTxt + '</div>' +
      '</div></a>';
  }

  function emptyState(icon, title, text, cta) {
    return '<div class="empty"><div class="big" aria-hidden="true">' + icon + '</div><h2>' + title + '</h2><p>' + text + '</p>' + (cta || '') + '</div>';
  }

  /* Texte utilisé par la recherche : ville, titre, type, description, et grande zone (littoral, Sahara…). */
  var ZONES = { mer: 'littoral mer plage mediterranee', desert: 'sahara desert dunes sud', oasis: 'sahara desert oasis sud', medina: 'patrimoine historique', montagne: 'montagne neige foret', ville: 'ville urbain' };
  function searchText(l) {
    var cats = l.category.map(function (c) { var x = window.CATEGORIES.find(function (k) { return k.id === c; }); return x ? x.label : c; }).join(' ');
    return [l.city, l.region, l.title, l.type, l.description, cats, ZONES[l.theme] || '', I18N.extra([l.title, l.type, l.description, l.region])].join(' ');
  }

  function mapAvailable() { return typeof window.L !== 'undefined'; }
  function tiles() {
    /* Si le fond de carte est bloqué (aperçu en ligne sécurisé), on l'explique au lieu de laisser une zone grise. */
    return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' })
      .on('tileerror', function () {
        var el = this._map && this._map.getContainer();
        if (!el || el.querySelector('.tile-note')) return;
        var n = document.createElement('div');
        n.className = 'tile-note';
        n.textContent = 'Le fond de carte ne peut pas s’afficher dans cet aperçu en ligne. Les logements restent placés à leur position.';
        el.appendChild(n);
      });
  }

  function pinIcon(l) {
    return L.divIcon({ className: 'pin-wrap', html: '<div class="price-pin">' + euros(l.price) + '</div>', iconSize: [96, 28], iconAnchor: [48, 14] });
  }

  function destinationsBlock() {
    var all = Store.allListings();
    return '<section class="destinations"><div class="results-head"><h2>Destinations</h2><span class="small muted">De nouveaux pays rejoignent la collection chaque saison</span></div><div class="dest-row">' +
      window.DESTINATIONS.map(function (d, i) {
        var n = all.filter(function (l) { return l.region === d.country && !l.paused; }).length;
        var fake = { id: 'dest' + i, theme: d.theme, palette: window.PALETTES.azur };
        var open = d.status === 'open';
        /* Photo de destination (images/logements/dest_<pays>.jpg) si elle existe, sinon illustration. */
        var photo = Img.photo('dest_' + norm(d.country).split(' ')[0]);
        var imgStyle = photo ? 'background:#e9e2d6 url(' + photo + ') center/cover no-repeat'
          : (open && window.LISTINGS[0] ? Img.style(window.LISTINGS[0]) : Img.style(fake));
        return '<button type="button" class="dest' + (open ? ' open' : '') + '" data-dest="' + esc(d.country) + '" data-open="' + (open ? 1 : 0) + '">' +
          '<span class="dest-img" style="' + imgStyle + '"></span>' +
          '<span class="dest-name">' + esc(d.country) + '</span>' +
          '<span class="dest-sub">' + (open ? n + ' demeures · ' + esc(d.tagline) : 'Bientôt · ' + esc(d.tagline)) + '</span></button>';
      }).join('') + '</div></section>';
  }

  /* ---------- Vue : accueil et recherche ---------- */
  function viewHome(query) {
    var cat = query.cat || 'tout';
    var guests = parseInt(query.voyageurs, 10) || 0;
    var term = norm(query.q);
    var list = Store.allListings().filter(function (l) {
      if (l.paused) return false;
      if (cat !== 'tout' && l.category.indexOf(cat) === -1) return false;
      if (guests && l.guests < guests) return false;
      if (term && norm(searchText(l)).indexOf(term) === -1) return false;
      if (query.arrivee && query.depart && query.depart > query.arrivee && overlaps(query.arrivee, query.depart, Store.bookedRangesFor(l.id))) return false;
      return true;
    });

    var chips = window.CATEGORIES.map(function (c) {
      return '<button type="button" class="chip' + (c.id === cat ? ' active' : '') + '" data-cat="' + c.id + '"><span aria-hidden="true">' + c.icon + '</span>' + c.label + '</button>';
    }).join('');

    var title = list.length + ' logement' + (list.length > 1 ? 's' : '') + (term ? ' pour « ' + esc(query.q) + ' »' : ' disponibles');

    app.innerHTML =
      '<p class="proto-banner">Prototype de démonstration : nom provisoire, données fictives, aucun paiement réel.</p>' +
      '<section class="hero" style="' + Img.hero() + '">' +
        '<div class="hero-veil"></div><div class="hero-content">' +
        '<p class="eyebrow">Collection privée · Destination à la une : Algérie</p>' +
        '<h1>Des demeures d’exception, partout dans le monde</h1>' +
        '<p>Villas, palais et lodges sélectionnés un à un, avec une conciergerie à votre service. Notre collection s’ouvre sur l’Algérie, du littoral au Sahara.</p>' +
        '<form class="searchbar" id="search" role="search">' +
          '<div class="sb-cell"><label for="s-q">Destination</label><input id="s-q" name="q" placeholder="Pays, ville, région…" value="' + esc(query.q) + '" autocomplete="off"></div>' +
          '<div class="sb-cell"><label for="s-in">Arrivée</label><input id="s-in" name="arrivee" type="date" min="' + todayISO() + '" value="' + esc(query.arrivee) + '"></div>' +
          '<div class="sb-cell"><label for="s-out">Départ</label><input id="s-out" name="depart" type="date" min="' + todayISO() + '" value="' + esc(query.depart) + '"></div>' +
          '<div class="sb-cell"><label for="s-g">Voyageurs</label><input id="s-g" name="voyageurs" type="number" min="1" max="16" placeholder="Combien ?" value="' + esc(query.voyageurs) + '"></div>' +
          '<button class="btn sb-submit" type="submit">Rechercher</button>' +
        '</form>' +
      '</div></section>' +
      ((term || guests || query.arrivee || cat !== 'tout') ? '' : destinationsBlock()) +
      '<div class="chips" role="toolbar" aria-label="Catégories">' + chips + '</div>' +
      '<div class="results-head"><h2>' + title + '</h2>' +
        ((term || guests || query.arrivee || cat !== 'tout') ? '<a href="#/" class="link-btn">Effacer les filtres</a>' : '<a href="#/carte" class="link-btn">Voir sur la carte</a>') +
      '</div>' +
      (list.length
        ? '<div class="grid">' + list.map(function (l) { return card(l, query); }).join('') + '</div>'
        : emptyState('🔎', 'Aucun logement trouvé', 'Essayez d’autres dates, une autre destination ou moins de filtres.', '<a class="btn" href="#/">Tout afficher</a>'));

    var form = document.getElementById('search');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      go('#/' + qs({ q: f.q.value.trim(), arrivee: f.arrivee.value, depart: f.depart.value, voyageurs: f.voyageurs.value, cat: cat === 'tout' ? '' : cat }));
    });
    form.elements.arrivee.addEventListener('change', function () {
      var out = form.elements.depart;
      out.min = this.value ? addDays(this.value, 1) : todayISO();
      if (this.value && (!out.value || out.value <= this.value)) out.value = addDays(this.value, 1);
    });
    app.querySelectorAll('[data-dest]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.open === '1') go('#/' + qs({ q: b.dataset.dest }));
        else toast(b.dataset.dest + ' : bientôt dans la collection');
      });
    });
    app.querySelectorAll('[data-cat]').forEach(function (b) {
      b.addEventListener('click', function () {
        var q = Object.assign({}, query, { cat: b.dataset.cat === 'tout' ? '' : b.dataset.cat });
        go('#/' + qs(q));
      });
    });
  }

  /* ---------- Vue : fiche logement ---------- */
  function viewListing(id, query) {
    var l = Store.listing(id);
    if (!l) { app.innerHTML = emptyState('🏚️', 'Annonce introuvable', 'Elle a peut-être été retirée.', '<a class="btn" href="#/">Retour à l’accueil</a>'); return; }
    var fav = Store.isFavorite(l.id);
    var guestsOpts = '';
    for (var i = 1; i <= l.guests; i++) guestsOpts += '<option value="' + i + '"' + (String(i) === String(query.voyageurs || 1) ? ' selected' : '') + '>' + i + ' voyageur' + (i > 1 ? 's' : '') + '</option>';

    var amenities = l.amenities.map(function (a) {
      var am = window.AMENITIES[a]; return am ? '<li><span aria-hidden="true">' + am.icon + '</span>' + am.label + '</li>' : '';
    }).join('');
    var reviews = l.reviews.length ? l.reviews.map(function (r) {
      return '<div class="review"><div class="who"><span class="avatar">' + initial(r.name) + '</span><div><strong>' + esc(r.name) + '</strong><div class="small muted">' + esc(r.date) + ' · ' + '★'.repeat(r.rating) + '</div></div></div><p>' + esc(r.text) + '</p></div>';
    }).join('') : '<p class="muted">Pas encore d’avis : soyez le premier à séjourner ici.</p>';

    app.innerHTML =
      '<a class="back" href="#/">← Retour</a>' +
      '<div class="listing-head"><div><h1>' + esc(l.title) + '</h1>' +
        '<div class="muted">' + rating(l) + (l.reviewsCount ? ' · ' + l.reviewsCount + ' avis' : '') + ' · ' + esc(l.city) + ', ' + esc(l.region) + '</div></div>' +
        '<button type="button" class="btn ghost" data-fav="' + l.id + '" aria-pressed="' + fav + '">' + (fav ? '♥ Enregistré' : '♡ Enregistrer') + '</button>' +
      '</div>' +
      '<div class="gallery" aria-label="Photos (illustrations provisoires)">' +
        '<div style="' + bg(l) + '"></div>' +
        ['salon', 'chambre', 'piscine', 'terrasse'].map(function (t) {
          return '<div style="' + bg(l, t) + '"></div>';
        }).join('') +
      '</div>' +
      '<div class="listing-layout"><div>' +
        '<div class="section"><h2>' + esc(l.type) + ' · hôte : ' + esc(l.host.name) + '</h2>' +
          '<div class="facts">' + l.guests + ' voyageurs · ' + l.bedrooms + ' chambre' + (l.bedrooms > 1 ? 's' : '') + ' · ' + l.beds + ' lit' + (l.beds > 1 ? 's' : '') + ' · ' + l.baths + ' salle' + (l.baths > 1 ? 's' : '') + ' de bain</div></div>' +
        '<div class="section host-row"><span class="avatar">' + initial(l.host.name) + '</span><div><strong>' + esc(l.host.name) + (l.host.superhost ? ' · Sélection Prestige' : '') + '</strong><div class="small muted">Hôte depuis ' + l.host.since + ' · ' + (isInstant(l) ? 'Réservation instantanée' : 'Réservation sur demande') + '</div></div></div>' +
        '<div class="section"><h2>À propos du logement</h2><p>' + esc(l.description) + '</p></div>' +
        '<div class="section"><h2>Équipements</h2><ul class="amenities">' + amenities + '</ul></div>' +
        '<div class="section"><h2>' + rating(l) + (l.reviewsCount ? ' · ' + l.reviewsCount + ' avis' : '') + '</h2><div class="reviews">' + reviews + '</div></div>' +
        '<div class="section"><h2>Où se situe le logement</h2><p class="muted">' + esc(l.city) + ', ' + esc(l.region) + '. L’adresse exacte est communiquée après la réservation.</p><div class="mini-map" id="mini-map"></div></div>' +
        '<div class="section"><h2>Une question ?</h2><a class="btn ghost" href="#/messages/' + l.id + '">Contacter ' + esc(l.host.name) + '</a></div>' +
      '</div>' +
      '<aside class="booking-card" id="booking-card" aria-label="Réserver">' +
        '<button type="button" class="sheet-close" aria-label="Fermer">✕</button>' +
        '<div class="price-line"><strong>' + euros(l.price) + '</strong> <span class="muted">/ nuit</span></div>' +
        '<form id="book-form" novalidate>' +
          '<div class="dates-box"><div class="row">' +
            '<div class="cell"><label for="b-in">Arrivée</label><input id="b-in" name="arrivee" type="date" min="' + todayISO() + '" value="' + esc(query.arrivee) + '" required></div>' +
            '<div class="cell"><label for="b-out">Départ</label><input id="b-out" name="depart" type="date" min="' + todayISO() + '" value="' + esc(query.depart) + '" required></div>' +
          '</div><div class="cell"><label for="b-g">Voyageurs</label><select id="b-g" name="voyageurs">' + guestsOpts + '</select></div></div>' +
          '<button class="btn accent block" type="submit">' + (isInstant(l) ? 'Réserver' : 'Demander à réserver') + '</button>' +
          '<p class="error-text" id="book-error" role="alert"></p>' +
          '<p class="small muted" style="text-align:center;margin:0">Aucun montant ne sera débité pour le moment</p>' +
          '<div class="breakdown" id="breakdown"></div>' +
        '</form>' +
      '</aside></div>' +
      '<div class="mobile-book"><div><strong>' + euros(l.price) + '</strong> <span class="muted">/ nuit</span><div class="small">' + rating(l) + '</div></div><button type="button" class="btn accent" id="open-sheet">Réserver</button></div>';

    var form = document.getElementById('book-form');
    var errorEl = document.getElementById('book-error');
    function refresh() {
      var f = form.elements;
      var b = priceBreakdown(l, f.arrivee.value, f.depart.value);
      document.getElementById('breakdown').innerHTML = b.nights > 0
        ? '<div class="line"><span>' + euros(l.price) + ' × ' + b.nights + ' nuit' + (b.nights > 1 ? 's' : '') + '</span><span>' + euros(b.base) + '</span></div>' +
          '<div class="line"><span>Frais de ménage</span><span>' + euros(b.cleaning) + '</span></div>' +
          '<div class="line"><span>Frais de service</span><span>' + euros(b.service) + '</span></div>' +
          '<div class="line total"><span>Total</span><span>' + euros(b.total) + '</span></div>'
        : '';
      errorEl.textContent = '';
    }
    form.elements.arrivee.addEventListener('change', function () {
      var out = form.elements.depart;
      out.min = this.value ? addDays(this.value, 1) : todayISO();
      if (this.value && (!out.value || out.value <= this.value)) out.value = addDays(this.value, 1);
      refresh();
    });
    form.elements.depart.addEventListener('change', refresh);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      var err = validateStay(l, f.arrivee.value, f.depart.value, parseInt(f.voyageurs.value, 10));
      if (err) { errorEl.textContent = err; return; }
      closeSheet();
      go('#/reserver/' + l.id + qs({ arrivee: f.arrivee.value, depart: f.depart.value, voyageurs: f.voyageurs.value }));
    });
    refresh();

    var cardEl = document.getElementById('booking-card');
    function closeSheet() {
      cardEl.classList.remove('open');
      var bd = document.querySelector('.sheet-backdrop'); if (bd) bd.remove();
    }
    document.getElementById('open-sheet').addEventListener('click', function () {
      cardEl.classList.add('open');
      var bd = document.createElement('div'); bd.className = 'sheet-backdrop'; bd.addEventListener('click', closeSheet);
      document.body.appendChild(bd);
    });
    cardEl.querySelector('.sheet-close').addEventListener('click', closeSheet);

    var mapEl = document.getElementById('mini-map');
    if (mapAvailable()) {
      currentMap = L.map(mapEl, { scrollWheelZoom: false }).setView([l.lat, l.lng], 12);
      tiles().addTo(currentMap);
      L.circle([l.lat, l.lng], { radius: 900, color: '#a8834a', fillOpacity: .2 }).addTo(currentMap);
    } else {
      mapEl.innerHTML = '<div class="map-fallback">La carte s’affichera avec une connexion internet.</div>';
    }
  }

  /* ---------- Vue : réservation ---------- */
  function viewCheckout(id, query) {
    var l = Store.listing(id);
    if (!l) { go('#/'); return; }
    var guests = parseInt(query.voyageurs, 10) || 1;
    var err = validateStay(l, query.arrivee, query.depart, guests);
    if (err) { toast(err); go('#/annonce/' + id + qs(query)); return; }
    var b = priceBreakdown(l, query.arrivee, query.depart);
    var instant = isInstant(l);
    var user = Store.state.user;

    app.innerHTML =
      '<a class="back" href="#/annonce/' + l.id + qs(query) + '">← Retour à l’annonce</a>' +
      '<h1>' + (instant ? 'Confirmer et payer' : 'Demande de réservation') + '</h1>' +
      '<div class="checkout"><div>' +
        '<div class="section"><h2>Votre voyage</h2>' +
          '<p><strong>Dates</strong><br>' + fmtDate(query.arrivee, true) + ' → ' + fmtDate(query.depart, true) + ' (' + b.nights + ' nuit' + (b.nights > 1 ? 's' : '') + ')</p>' +
          '<p><strong>Voyageurs</strong><br>' + guests + ' voyageur' + (guests > 1 ? 's' : '') + '</p></div>' +
        '<form id="checkout-form" class="section" novalidate>' +
          '<h2>Vos coordonnées</h2>' +
          '<div class="field-row">' +
            '<div class="field"><label for="c-name">Nom complet</label><input id="c-name" name="name" required autocomplete="name" value="' + (user.name !== 'Vous' ? esc(user.name) : '') + '"></div>' +
            '<div class="field"><label for="c-mail">E-mail</label><input id="c-mail" name="email" type="email" required autocomplete="email" value="' + esc(user.email) + '"></div>' +
          '</div>' +
          '<div class="field"><label for="c-msg">Message pour ' + esc(l.host.name) + (instant ? ' (facultatif)' : '') + '</label>' +
            '<textarea id="c-msg" name="message" rows="4" placeholder="Présentez-vous et dites ce qui vous amène.">' + '</textarea></div>' +
          '<h2>Conciergerie</h2><p class="muted small">Ajoutez des services à votre séjour. Notre équipe s’occupe de tout.</p>' +
          '<div class="services">' + window.SERVICES.map(function (s) {
            return '<label class="service"><input type="checkbox" name="services" value="' + s.id + '"><span class="grow">' + esc(s.label) + '</span><span class="muted small">' + euros(s.price) + (s.per === 'nuit' ? ' / nuit' : '') + '</span></label>';
          }).join('') + '</div>' +
          '<h2>Paiement</h2>' +
          '<div class="notice info">Prototype : le paiement est simulé. Dans la vraie application, il passera par un prestataire international sécurisé (carte bancaire, plusieurs devises) et l’argent ne sera versé à l’hôte qu’après l’arrivée du voyageur. Montants affichés en ' + window.CURRENCIES[cur()].label.toLowerCase() + ' à titre indicatif.</div>' +
          (l.deposit ? '<div class="notice"><strong>Caution : ' + euros(l.deposit) + '</strong>. Elle est bloquée à l’arrivée puis libérée après l’état des lieux, sans être débitée.</div>' : '') +
          '<div class="notice"><strong>Annulation gratuite</strong> jusqu’à 14 jours avant l’arrivée (politique provisoire, à définir avec le client).</div>' +
          '<p class="error-text" id="checkout-error" role="alert"></p>' +
          '<button class="btn accent" type="submit" id="pay-btn">' + (instant ? 'Confirmer et payer ' + euros(b.total) : 'Envoyer la demande') + '</button>' +
          (instant ? '' : '<p class="small muted" style="margin-top:8px">L’hôte a 24 heures pour accepter. Vous ne payez qu’en cas d’acceptation.</p>') +
        '</form>' +
      '</div>' +
      '<aside class="summary-card">' +
        '<div class="summary-top"><div class="thumb" style="' + bg(l) + '"></div><div><div class="small muted">' + esc(l.type) + '</div><strong>' + esc(l.title) + '</strong><div class="small">' + rating(l) + '</div></div></div>' +
        '<h3>Détail du prix</h3><div class="breakdown">' +
          '<div class="line"><span>' + euros(l.price) + ' × ' + b.nights + ' nuit' + (b.nights > 1 ? 's' : '') + '</span><span>' + euros(b.base) + '</span></div>' +
          '<div class="line"><span>Frais de ménage</span><span>' + euros(b.cleaning) + '</span></div>' +
          '<div class="line"><span>Frais de service</span><span>' + euros(b.service) + '</span></div>' +
          '<div class="line" id="svc-line" hidden><span>Conciergerie</span><span id="svc-amount"></span></div>' +
          '<div class="line total"><span>Total</span><span id="grand-total">' + euros(b.total) + '</span></div>' +
        '</div></aside></div>';

    var form = document.getElementById('checkout-form');
    function selectedServices() {
      return Array.prototype.slice.call(form.querySelectorAll('input[name="services"]:checked')).map(function (i) { return i.value; });
    }
    function grandTotal() { return b.total + servicesCost(selectedServices(), b.nights); }
    form.addEventListener('change', function (e) {
      if (e.target.name !== 'services') return;
      var extra = servicesCost(selectedServices(), b.nights);
      document.getElementById('svc-line').hidden = !extra;
      document.getElementById('svc-amount').textContent = euros(extra);
      document.getElementById('grand-total').textContent = euros(grandTotal());
      if (instant) document.getElementById('pay-btn').textContent = 'Confirmer et payer ' + euros(grandTotal());
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      var errEl = document.getElementById('checkout-error');
      if (f.name.value.trim().length < 2) { errEl.textContent = 'Indiquez votre nom.'; f.name.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) { errEl.textContent = 'Indiquez une adresse e-mail valide.'; f.email.focus(); return; }
      if (!instant && f.message.value.trim().length < 10) { errEl.textContent = 'Écrivez quelques mots à l’hôte pour accompagner votre demande.'; f.message.focus(); return; }
      Store.setUser({ name: f.name.value.trim(), email: f.email.value.trim() });
      Store.addBooking({ listingId: l.id, checkin: query.arrivee, checkout: query.depart, guests: guests, total: grandTotal(), services: selectedServices(), instant: instant });
      if (f.message.value.trim()) Store.addMessage(l.id, 'me', f.message.value.trim());
      Store.addMessage(l.id, 'host', instant
        ? 'Bonjour ' + f.name.value.trim().split(' ')[0] + ', merci pour votre réservation ! Je vous envoie les informations d’arrivée quelques jours avant votre séjour.'
        : 'Bonjour, merci pour votre demande. Je reviens vers vous très vite pour la confirmer.');
      toast(instant ? 'Réservation confirmée !' : 'Demande envoyée à ' + l.host.name);
      go('#/voyages');
    });
  }

  /* ---------- Vue : favoris ---------- */
  function viewFavorites() {
    var list = Store.allListings().filter(function (l) { return Store.isFavorite(l.id); });
    app.innerHTML = '<h1>Favoris</h1>' + (list.length
      ? '<div class="grid">' + list.map(function (l) { return card(l, {}); }).join('') + '</div>'
      : emptyState('♡', 'Aucun favori pour l’instant', 'Touchez le cœur d’un logement pour le retrouver ici.', '<a class="btn" href="#/">Explorer les logements</a>'));
  }

  /* ---------- Vue : voyages ---------- */
  function viewTrips(query) {
    var tab = query.onglet || 'avenir';
    var today = todayISO();
    var all = Store.state.bookings;
    var groups = {
      avenir: all.filter(function (b) { return b.status !== 'annulée' && b.checkout >= today; }),
      passes: all.filter(function (b) { return b.status !== 'annulée' && b.checkout < today; }),
      annules: all.filter(function (b) { return b.status === 'annulée'; })
    };
    var labels = { avenir: 'À venir', passes: 'Passés', annules: 'Annulés' };
    var list = groups[tab] || [];
    var rows = list.map(function (b) {
      var l = Store.listing(b.listingId);
      if (!l) return '';
      var cls = b.status === 'confirmée' ? '' : (b.status === 'annulée' ? ' off' : ' wait');
      return '<div class="row-card"><div class="thumb" style="' + bg(l) + '"></div><div class="grow">' +
        '<strong>' + esc(l.title) + '</strong><div class="small muted">' + esc(l.city) + ' · ' + fmtDate(b.checkin) + ' → ' + fmtDate(b.checkout, true) + ' · ' + b.guests + ' voy. · ' + euros(b.total) + '</div>' +
        '<span class="status' + cls + '">' + esc(b.status.charAt(0).toUpperCase() + b.status.slice(1)) + '</span></div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">' +
          '<a class="link-btn small" href="#/messages/' + l.id + '">Message</a>' +
          (tab === 'avenir' ? '<button type="button" class="link-btn small" data-cancel="' + b.id + '" style="color:var(--danger)">Annuler</button>' : '') +
        '</div></div>';
    }).join('');

    app.innerHTML = '<h1>Voyages</h1>' +
      '<div class="tabs" role="tablist">' + Object.keys(labels).map(function (k) {
        return '<button type="button" role="tab" aria-selected="' + (k === tab) + '" class="' + (k === tab ? 'active' : '') + '" data-tab="' + k + '">' + labels[k] + ' (' + groups[k].length + ')</button>';
      }).join('') + '</div>' +
      (list.length ? '<div class="list">' + rows + '</div>'
        : emptyState('🧳', tab === 'avenir' ? 'Aucun voyage prévu' : 'Rien ici', tab === 'avenir' ? 'Votre prochaine demeure d’exception vous attend.' : '', tab === 'avenir' ? '<a class="btn" href="#/">Trouver un logement</a>' : ''));

    app.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { go('#/voyages?onglet=' + b.dataset.tab); }); });
    app.querySelectorAll('[data-cancel]').forEach(function (b) {
      b.addEventListener('click', function () {
        askConfirm('Annuler cette réservation ?', 'Annuler la réservation', function () { Store.cancelBooking(b.dataset.cancel); toast('Réservation annulée'); route(); });
      });
    });
  }

  /* ---------- Vue : messages ---------- */
  function viewInbox() {
    var threads = Object.keys(Store.state.threads).filter(function (id) { return Store.state.threads[id].length && Store.listing(id); });
    threads.sort(function (a, b) {
      var ta = Store.state.threads[a], tb = Store.state.threads[b];
      return tb[tb.length - 1].at.localeCompare(ta[ta.length - 1].at);
    });
    app.innerHTML = '<h1>Messages</h1>' + (threads.length
      ? '<div class="list">' + threads.map(function (id) {
          var l = Store.listing(id), t = Store.state.threads[id], last = t[t.length - 1];
          return '<a class="row-card" href="#/messages/' + id + '"><span class="avatar" style="width:52px;height:52px;font-size:1.2rem">' + initial(l.host.name) + '</span><div class="grow">' +
            '<strong>' + esc(l.host.name) + ' · ' + esc(l.title) + '</strong><div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (last.from === 'me' ? 'Vous : ' : '') + esc(last.text) + '</div></div>' +
            '<span class="small muted">' + fmtDate(last.at.slice(0, 10)) + '</span></a>';
        }).join('') + '</div>'
      : emptyState('💬', 'Aucun message', 'Contactez un hôte depuis la page d’un logement pour poser vos questions.', '<a class="btn" href="#/">Explorer les logements</a>'));
  }

  function viewChat(id) {
    var l = Store.listing(id);
    if (!l) { go('#/messages'); return; }
    app.innerHTML = '<a class="back" href="#/messages">← Messages</a>' +
      '<div class="chat"><div class="chat-head"><span class="avatar">' + initial(l.host.name) + '</span><div><strong>' + esc(l.host.name) + '</strong><div class="small muted"><a href="#/annonce/' + l.id + '">' + esc(l.title) + '</a> · répond en général en moins d’une heure</div></div></div>' +
      '<div class="chat-body" id="chat-body"></div>' +
      '<form class="chat-form" id="chat-form"><label class="sr-only" for="chat-input">Votre message</label><input id="chat-input" name="text" placeholder="Écrivez un message…" autocomplete="off"><button class="btn" type="submit">Envoyer</button></form></div>';

    var body = document.getElementById('chat-body');
    function draw() {
      var t = Store.thread(l.id);
      body.innerHTML = t.length ? t.map(function (m) {
        return '<div class="bubble' + (m.from === 'me' ? ' me' : '') + '">' + esc(m.text) + '<span class="time">' + fmtTime(m.at) + '</span></div>';
      }).join('') : '<p class="muted" style="text-align:center;margin:auto">Posez votre question à ' + esc(l.host.name) + ' : disponibilités, accès, équipements…</p>';
      body.scrollTop = body.scrollHeight;
    }
    draw();
    document.getElementById('chat-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = this.elements.text, text = input.value.trim();
      if (!text) return;
      Store.addMessage(l.id, 'me', text);
      input.value = '';
      draw();
      setTimeout(function () {
        Store.addMessage(l.id, 'host', 'Merci pour votre message, je vous réponds au plus vite !');
        if (location.hash === '#/messages/' + l.id) draw();
      }, 1200);
    });
  }

  /* ---------- Vue : espace hôte ---------- */
  function viewHost() {
    var mine = Store.state.userListings;
    var received = Store.state.bookings.filter(function (b) { var l = Store.listing(b.listingId); return l && l.mine && b.status !== 'annulée'; });
    var revenue = received.reduce(function (s, b) { return s + b.total; }, 0);

    app.innerHTML = '<div class="results-head"><h1 style="margin:0">Espace hôte</h1><a class="btn" href="#/hote/nouvelle">+ Créer une annonce</a></div>' +
      '<div class="stats">' +
        '<div class="stat"><div class="num">' + mine.length + '</div><div class="muted small">Annonce' + (mine.length > 1 ? 's' : '') + '</div></div>' +
        '<div class="stat"><div class="num">' + mine.filter(function (l) { return !l.paused; }).length + '</div><div class="muted small">En ligne</div></div>' +
        '<div class="stat"><div class="num">' + received.length + '</div><div class="muted small">Réservations reçues</div></div>' +
        '<div class="stat"><div class="num">' + euros(revenue) + '</div><div class="muted small">Montant réservé</div></div>' +
      '</div>' +
      '<h2>Mes annonces</h2>' +
      (mine.length ? '<div class="list">' + mine.map(function (l) {
        return '<div class="row-card"><div class="thumb" style="' + bg(l) + '"></div><div class="grow"><strong>' + esc(l.title) + '</strong>' +
          '<div class="small muted">' + esc(l.city) + ' · ' + euros(l.price) + ' / nuit · ' + l.guests + ' voyageurs</div>' +
          '<span class="status' + (l.paused ? ' off' : '') + '">' + (l.paused ? 'En pause' : 'En ligne') + '</span></div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end"><a class="link-btn small" href="#/annonce/' + l.id + '">Voir</a>' +
          '<button type="button" class="link-btn small" data-pause="' + l.id + '">' + (l.paused ? 'Remettre en ligne' : 'Mettre en pause') + '</button></div></div>';
      }).join('') + '</div>'
        : emptyState('🏠', 'Vous n’avez pas encore d’annonce', 'Publiez votre logement en quelques minutes et commencez à recevoir des voyageurs.', '<a class="btn" href="#/hote/nouvelle">Créer ma première annonce</a>'));

    app.querySelectorAll('[data-pause]').forEach(function (b) {
      b.addEventListener('click', function () { Store.toggleListingActive(b.dataset.pause); route(); });
    });
  }

  var PLACES = {
    'alger': [36.7538, 3.0588], 'oran': [35.6971, -0.6308], 'constantine': [36.365, 6.6147], 'annaba': [36.9, 7.7667],
    'tipaza': [36.5897, 2.4475], 'bejaia': [36.752, 5.084], 'tlemcen': [34.878, -1.315], 'setif': [36.19, 5.41],
    'blida': [36.47, 2.83], 'jijel': [36.82, 5.77], 'skikda': [36.88, 6.9], 'mostaganem': [35.93, 0.09],
    'tizi ouzou': [36.71, 4.05], 'ghardaia': [32.49, 3.673], 'timimoun': [29.263, 0.231], 'taghit': [30.916, -2.03],
    'djanet': [24.555, 9.485], 'tamanrasset': [22.785, 5.5228], 'biskra': [34.85, 5.73], 'el oued': [33.37, 6.86]
  };
  var THEME_BY_CAT = { mer: 'mer', desert: 'desert', patrimoine: 'medina', montagne: 'montagne', piscine: 'mer', ville: 'ville' };

  function viewHostNew() {
    var amen = Object.keys(window.AMENITIES).map(function (k) {
      return '<label><input type="checkbox" name="amenities" value="' + k + '"> ' + window.AMENITIES[k].icon + ' ' + window.AMENITIES[k].label + '</label>';
    }).join('');
    var cats = window.CATEGORIES.filter(function (c) { return c.id !== 'tout'; }).map(function (c) {
      return '<label><input type="checkbox" name="category" value="' + c.id + '"> ' + c.icon + ' ' + c.label + '</label>';
    }).join('');
    app.innerHTML = '<a class="back" href="#/hote">← Espace hôte</a><h1>Créer une annonce</h1>' +
      '<form class="form-card" id="new-form" novalidate>' +
        '<div class="field"><label for="n-title">Titre de l’annonce</label><input id="n-title" name="title" maxlength="60" placeholder="Ex. : Villa contemporaine face à la mer" required></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="n-type">Type de logement</label><select id="n-type" name="type"><option>Villa entière</option><option>Demeure historique</option><option>Appartement de prestige</option><option>Riad</option><option>Chalet entier</option><option>Lodge privé</option><option>Tente de prestige</option></select></div>' +
          '<div class="field"><label for="n-city">Ville</label><input id="n-city" name="city" placeholder="Ex. : Oran" required></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="n-region">Pays</label><input id="n-region" name="region" list="n-countries" value="Algérie" required>' +
            '<datalist id="n-countries">' + window.DESTINATIONS.map(function (d) { return '<option value="' + esc(d.country) + '">'; }).join('') + '</datalist></div>' +
          '<div class="field"><label for="n-price">Prix par nuit (' + window.CURRENCIES[cur()].symbol + ')</label><input id="n-price" name="price" type="number" min="1" required></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="n-guests">Voyageurs max.</label><input id="n-guests" name="guests" type="number" min="1" max="16" value="2" required></div>' +
          '<div class="field"><label for="n-bed">Chambres</label><input id="n-bed" name="bedrooms" type="number" min="1" max="10" value="1" required></div>' +
        '</div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="n-clean">Frais de ménage (' + window.CURRENCIES[cur()].symbol + ')</label><input id="n-clean" name="cleaning" type="number" min="0" value="' + Math.round(toDisplay(5000)) + '"></div>' +
          '<div class="field"><label for="n-instant">Mode de réservation</label><select id="n-instant" name="instant"><option value="1">Réservation instantanée</option><option value="0">Sur demande (je valide chaque réservation)</option></select></div>' +
        '</div>' +
        '<div class="field"><label for="n-desc">Description</label><textarea id="n-desc" name="description" rows="5" placeholder="Décrivez le logement, le quartier, ce qui le rend unique…" required></textarea><span class="hint">50 caractères minimum.</span></div>' +
        '<fieldset class="field" style="border:0;padding:0"><legend style="font-weight:600;font-size:.9rem;margin-bottom:8px">Catégories</legend><div class="checks">' + cats + '</div></fieldset>' +
        '<fieldset class="field" style="border:0;padding:0"><legend style="font-weight:600;font-size:.9rem;margin-bottom:8px">Équipements</legend><div class="checks">' + amen + '</div></fieldset>' +
        '<div class="notice info">Les photos de l’annonce seront ajoutées dans une prochaine version. Une illustration provisoire est générée selon la catégorie choisie.</div>' +
        '<p class="error-text" id="new-error" role="alert"></p>' +
        '<button class="btn" type="submit">Publier l’annonce</button>' +
      '</form>';

    document.getElementById('new-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = this.elements, errEl = document.getElementById('new-error');
      var title = f.title.value.trim(), city = f.city.value.trim(), price = parseInt(f.price.value, 10);
      if (title.length < 5) { errEl.textContent = 'Donnez un titre d’au moins 5 caractères.'; f.title.focus(); return; }
      if (!city) { errEl.textContent = 'Indiquez la ville.'; f.city.focus(); return; }
      if (!(fromDisplay(price) >= 5000)) { errEl.textContent = 'Indiquez un prix par nuit (' + euros(5000) + ' minimum).'; f.price.focus(); return; }
      price = Math.round(fromDisplay(price));
      if (f.description.value.trim().length < 50) { errEl.textContent = 'La description doit faire au moins 50 caractères.'; f.description.focus(); return; }
      var checked = function (name) { return Array.prototype.slice.call(this.querySelectorAll('input[name="' + name + '"]:checked')).map(function (i) { return i.value; }); }.bind(this);
      var coords = PLACES[norm(city)] || [36.6 + (Math.random() - .5) * .6, 3.2 + (Math.random() - .5) * 2];
      var cat = checked('category');
      var palettes = Object.keys(window.PALETTES);
      var guests = parseInt(f.guests.value, 10) || 1, bedrooms = parseInt(f.bedrooms.value, 10) || 1;
      var l = Store.addListing({
        title: title, type: f.type.value, city: city, region: f.region.value.trim() || 'Algérie', minNights: 2,
        theme: THEME_BY_CAT[cat[0]] || 'ville', palette: window.PALETTES[palettes[Store.state.userListings.length % palettes.length]],
        category: cat.length ? cat : ['ville'], lat: coords[0], lng: coords[1], price: price,
        cleaning: Math.round(fromDisplay(parseInt(f.cleaning.value, 10) || 0)), guests: guests, bedrooms: bedrooms, beds: bedrooms, baths: 1,
        host: { name: Store.state.user.name === 'Vous' ? 'Vous' : Store.state.user.name, since: new Date().getFullYear(), superhost: false },
        amenities: checked('amenities'),
        description: f.description.value.trim(), instant: f.instant.value === '1'
      });
      toast('Annonce publiée !');
      go('#/annonce/' + l.id);
    });
  }

  /* Confirmation intégrée à la page (les fenêtres confirm() du navigateur sont bloquées dans certains affichages). */
  function askConfirm(message, okLabel, onOk) {
    var wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = '<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="cf-msg">' +
      '<p id="cf-msg" style="font-size:1.05rem;margin-bottom:20px">' + esc(message) + '</p>' +
      '<div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap">' +
      '<button type="button" class="btn ghost" data-cf="no">Retour</button>' +
      '<button type="button" class="btn" data-cf="yes">' + esc(okLabel) + '</button></div></div>';
    function close() { wrap.remove(); }
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cf]');
      if (e.target === wrap || (b && b.dataset.cf === 'no')) { close(); return; }
      if (b && b.dataset.cf === 'yes') { close(); onOk(); }
    });
    document.body.appendChild(wrap);
    wrap.querySelector('[data-cf="no"]').focus();
  }

  /* ---------- Vue : carte ---------- */
  function viewMap() {
    app.innerHTML = '<div class="results-head"><h1 style="margin:0">Carte des logements</h1><div style="display:flex;gap:8px">' +
      '<button type="button" class="chip" data-zone="monde">Monde</button><button type="button" class="chip active" data-zone="tout">Algérie</button><button type="button" class="chip" data-zone="littoral">Littoral</button><button type="button" class="chip" data-zone="sahara">Sahara</button></div></div>' +
      '<div class="map-full" id="map-full"></div>';
    var el = document.getElementById('map-full');
    if (!mapAvailable()) { el.innerHTML = '<div class="map-fallback">La carte nécessite une connexion internet.</div>'; return; }
    var zones = { monde: [[-45, -120], [65, 140]], tout: [[22.5, -3.5], [37.3, 10.5]], littoral: [[34.6, -1.8], [37.2, 7.2]], sahara: [[23.5, -3.5], [33.5, 10.5]] };
    currentMap = L.map(el).fitBounds(zones.tout);
    tiles().addTo(currentMap);
    Store.allListings().filter(function (l) { return !l.paused; }).forEach(function (l) {
      L.marker([l.lat, l.lng], { icon: pinIcon(l) }).addTo(currentMap)
        .bindPopup('<strong>' + esc(l.title) + '</strong><br>' + esc(l.city) + ' · ' + rating(l) + '<br>' + euros(l.price) + ' / nuit<br><a href="#/annonce/' + l.id + '">Voir le logement →</a>');
    });
    app.querySelectorAll('[data-zone]').forEach(function (b) {
      b.addEventListener('click', function () {
        app.querySelectorAll('[data-zone]').forEach(function (x) { x.classList.toggle('active', x === b); });
        currentMap.fitBounds(zones[b.dataset.zone]);
      });
    });
  }

  /* ---------- Vue : profil ---------- */
  function viewProfile() {
    var u = Store.state.user;
    app.innerHTML = '<div class="profile-head"><span class="avatar">' + initial(u.name) + '</span><div><h1 style="margin:0">' + esc(u.name) + '</h1><div class="muted">' + (u.email ? esc(u.email) : 'Profil voyageur') + '</div></div></div>' +
      '<ul class="menu-list">' +
        '<li><a href="#/voyages">Mes voyages <span aria-hidden="true">›</span></a></li>' +
        '<li><a href="#/favoris">Mes favoris <span aria-hidden="true">›</span></a></li>' +
        '<li><a href="#/messages">Mes messages <span aria-hidden="true">›</span></a></li>' +
        '<li><a href="#/hote">Espace hôte : proposer mon logement <span aria-hidden="true">›</span></a></li>' +
        '<li><a href="#/carte">Carte des logements <span aria-hidden="true">›</span></a></li>' +
        (installPrompt ? '<li><button type="button" id="install-btn">Installer l’application sur cet appareil <span aria-hidden="true">⤓</span></button></li>' : '') +
        '<li><button type="button" data-locale>Langue et devise : ' + (Store.state.prefs.lang || 'fr').toUpperCase() + ' · ' + window.CURRENCIES[cur()].label + ' <span aria-hidden="true">🌐</span></button></li>' +
        '<li><button type="button" id="reset-btn">Réinitialiser la démonstration <span aria-hidden="true">↺</span></button></li>' +
      '</ul>' +
      '<p class="small muted" style="margin-top:20px">Prototype Dar Saphir · nom provisoire · les données sont enregistrées uniquement dans ce navigateur.</p>';
    var ib = document.getElementById('install-btn');
    if (ib) ib.addEventListener('click', function () { installPrompt.prompt(); installPrompt = null; });
    document.getElementById('reset-btn').addEventListener('click', function () {
      askConfirm('Effacer vos réservations, favoris, messages et annonces de démonstration ?', 'Tout effacer', function () { Store.reset(); toast('Démonstration réinitialisée'); route(); });
    });
  }

  /* ---------- Langue et devise ---------- */
  function updateLocaleBtn() {
    var b = document.getElementById('locale-btn');
    if (b) b.textContent = '🌐 ' + (Store.state.prefs.lang || 'fr').toUpperCase() + ' · ' + window.CURRENCIES[cur()].symbol;
  }
  function openLocale() {
    var p = Store.state.prefs;
    var wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="loc-title">' +
      '<button type="button" class="modal-close" aria-label="Fermer">✕</button>' +
      '<h2 id="loc-title">Langue et devise</h2>' +
      '<h3>Langue</h3><div class="opt-grid">' + window.LANGUAGES.map(function (l) {
        return '<button type="button" class="opt' + (l.id === p.lang ? ' on' : '') + '" data-lang="' + l.id + '"' + (l.ready ? '' : ' disabled') + '>' + esc(l.label) + (l.ready ? '' : '<small>bientôt</small>') + '</button>';
      }).join('') + '</div>' +
      '<h3>Devise</h3><div class="opt-grid">' + Object.keys(window.CURRENCIES).map(function (c) {
        return '<button type="button" class="opt' + (c === cur() ? ' on' : '') + '" data-cur="' + c + '">' + esc(window.CURRENCIES[c].label) + '<small>' + c + ' · ' + esc(window.CURRENCIES[c].symbol) + '</small></button>';
      }).join('') + '</div>' +
      '<p class="small muted" style="margin-top:14px">Conversion à titre indicatif (taux fictifs du prototype). Le montant exact est confirmé au paiement.</p></div>';
    function close() { wrap.remove(); }
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.closest('.modal-close')) { close(); return; }
      var c = e.target.closest('[data-cur]');
      if (c) { Store.setPrefs({ currency: c.dataset.cur }); close(); updateLocaleBtn(); route(); toast('Prix affichés en ' + window.CURRENCIES[c.dataset.cur].label.toLowerCase()); }
      var l = e.target.closest('[data-lang]:not([disabled])');
      if (l) { var changed = l.dataset.lang !== Store.state.prefs.lang; Store.setPrefs({ lang: l.dataset.lang }); close(); updateLocaleBtn(); if (changed) location.reload(); }
    });
    document.addEventListener('keydown', function onKey(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } });
    document.body.appendChild(wrap);
    wrap.querySelector('.opt.on, .opt').focus();
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-locale]')) { e.preventDefault(); openLocale(); } });

  /* ---------- Routeur ---------- */
  function parseHash() {
    var h = location.hash.replace(/^#/, '') || '/';
    var qi = h.indexOf('?');
    var path = qi === -1 ? h : h.slice(0, qi);
    var query = {};
    if (qi !== -1) h.slice(qi + 1).split('&').forEach(function (p) {
      if (!p) return;
      var kv = p.split('=');
      query[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
    });
    return { parts: path.split('/').filter(Boolean), query: query };
  }

  function setActive(section) {
    document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('active', a.dataset.nav === section); });
  }

  function route() {
    if (currentMap) { currentMap.remove(); currentMap = null; }
    var bd = document.querySelector('.sheet-backdrop'); if (bd) bd.remove();
    var r = parseHash(), p = r.parts, q = r.query;
    var section = 'explorer';
    switch (p[0]) {
      case undefined: viewHome(q); break;
      case 'annonce': viewListing(p[1], q); break;
      case 'reserver': viewCheckout(p[1], q); break;
      case 'favoris': section = 'favoris'; viewFavorites(); break;
      case 'voyages': section = 'voyages'; viewTrips(q); break;
      case 'messages': section = 'messages'; if (p[1]) viewChat(p[1]); else viewInbox(); break;
      case 'hote': section = 'hote'; if (p[1] === 'nouvelle') viewHostNew(); else viewHost(); break;
      case 'carte': section = 'carte'; viewMap(); break;
      case 'profil': section = 'profil'; viewProfile(); break;
      default: viewHome({});
    }
    setActive(section);
  }

  /* Favoris : un seul écouteur pour toutes les pages. */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-fav]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    var on = Store.toggleFavorite(btn.dataset.fav);
    toast(on ? 'Ajouté aux favoris' : 'Retiré des favoris');
    if (btn.classList.contains('fav-btn')) {
      btn.classList.toggle('on', on);
      btn.textContent = on ? '♥' : '♡';
      btn.setAttribute('aria-label', on ? 'Retirer des favoris' : 'Ajouter aux favoris');
    } else {
      btn.textContent = on ? '♥ Enregistré' : '♡ Enregistrer';
    }
    btn.setAttribute('aria-pressed', on);
    if (location.hash.indexOf('#/favoris') === 0) route();
  });

  var lastPath = null;
  window.addEventListener('hashchange', function () {
    var path = parseHash().parts.join('/');
    route();
    if (path !== lastPath) window.scrollTo(0, 0);
    lastPath = path;
  });

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installPrompt = e; });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }

  lastPath = parseHash().parts.join('/');
  updateLocaleBtn();
  route();
})();
