/* Espace hôte : devenir hôte, tableau de bord, réservations, annonces, création, calendrier, revenus, statut, réponses enregistrées. */
(function () {
  var S = function () { return Store.state; };
  var esc = U.esc;
  var KINDS = ['apartment', 'house', 'villa', 'loft', 'chalet', 'cabin', 'heritage', 'tent', 'room'];
  var WIZ_AMENITIES = ['wifi', 'kitchen', 'washer', 'ac', 'heating', 'pool', 'hottub', 'parking', 'workspace', 'tv', 'gym', 'bbq', 'fireplace', 'seaview', 'garden', 'breakfast', 'crib', 'ev', 'smoke_alarm', 'co_alarm', 'first_aid', 'extinguisher'];

  function payout(hb) { var l = Store.listing(hb.listingId); return Pricing.quote(l, hb.checkin, hb.checkout, Store.guestCount(hb)).payout; }
  function hostTabs(active) {
    var tabs = [['', 'nav_today'], ['reservations', 'reservations'], ['annonces', 'nav_listings'], ['calendrier', 'nav_calendar'], ['revenus', 'nav_earnings'], ['statut', 'exceptional_status'], ['reponses', 'saved_replies']];
    return '<nav class="subtabs">' + tabs.map(function (x) { return '<a href="#/hote' + (x[0] ? '/' + x[0] : '') + '" class="' + (active === x[0] ? 'on' : '') + '">' + t(x[1]) + '</a>'; }).join('') + '</nav>';
  }
  function ensureHost(main) {
    if (!S().user) { main.innerHTML = loginPrompt('hosting', 'host_login'); return false; }
    if (S().mode !== 'host') { S().mode = 'host'; Store.save(); App.chrome(); }
    return true;
  }

  /* ---------- Devenir hôte ---------- */
  function viewBecome(main) {
    var cities = Store.publicListings().reduce(function (acc, l) { var k = tr(l.city); if (!acc[k]) acc[k] = []; acc[k].push(l.price); return acc; }, {});
    var names = Object.keys(cities).sort();
    main.innerHTML = '<div class="page become"><div class="become-hero"><h1>' + t('become_title', { brand: CONFIG.brand }) + '</h1><p class="lead">' + t('become_lead') + '</p>' +
      (names.length ? '<div class="estimator"><label class="field"><span>' + t('your_city') + '</span><select class="select" id="ec">' + names.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span id="en-l"></span><input type="range" min="1" max="30" value="10" id="en"></label><div class="estimate" id="est"></div></div>' : '') +
      '<button class="btn primary lg" data-start>' + t('get_started') + '</button></div>' +
      '<div class="steps3"><div><b>1</b><h3>' + t('become_s1') + '</h3><p class="muted">' + t('become_s1d') + '</p></div><div><b>2</b><h3>' + t('become_s2') + '</h3><p class="muted">' + t('become_s2d') + '</p></div><div><b>3</b><h3>' + t('become_s3') + '</h3><p class="muted">' + t('become_s3d') + '</p></div></div>' +
      '<div class="note">🛡️ ' + t('host_protection') + '</div></div>';
    function est() {
      var c = main.querySelector('#ec').value, n = +main.querySelector('#en').value, arr = cities[c];
      var avg = arr.reduce(function (a, b) { return a + b; }, 0) / arr.length;
      main.querySelector('#en-l').textContent = t('nights_per_month', { n: n });
      main.querySelector('#est').innerHTML = '<b>' + U.money(avg * n * (1 - CONFIG.hostFeeRate)) + '</b> ' + t('per_month_estimate');
    }
    if (names.length) { est(); main.querySelector('#ec').onchange = est; main.querySelector('#en').oninput = est; }
    main.querySelector('[data-start]').onclick = function () { U.requireLogin(function () { S().mode = 'host'; Store.save(); App.go(S().myListings.length ? '#/hote' : '#/hote/nouvelle'); }); };
  }

  /* ---------- Aujourd'hui ---------- */
  function viewToday(main) {
    var hbs = S().hostBookings, today = U.today();
    var pending = hbs.filter(function (b) { return b.status === 'pending'; });
    var current = hbs.filter(function (b) { return b.status === 'confirmed' && b.checkin <= today && b.checkout > today; });
    var soon = hbs.filter(function (b) { return b.status === 'confirmed' && b.checkin > today; }).sort(function (a, b) { return a.checkin < b.checkin ? -1 : 1; });
    var month = hbs.filter(function (b) { return (b.status === 'confirmed' || b.status === 'completed') && b.checkin.slice(0, 7) === today.slice(0, 7); }).reduce(function (s, b) { return s + payout(b); }, 0);
    var pendingL = S().myListings.filter(function (l) { return l.status === 'pending'; });
    function card(b) { var l = Store.listing(b.listingId); return '<div class="hb-card">' + U.avatar(b.guestName, 44) + '<div><b>' + esc(b.guestName) + '</b><div class="muted small">' + esc(tr(l.title)) + '</div><div class="small">' + U.range(b.checkin, b.checkout) + ' · ' + t('n_guests', { n: Store.guestCount(b) }) + ' · ' + U.money(payout(b)) + '</div></div>' +
      (b.status === 'pending' ? '<div class="col-actions"><button class="btn primary small" data-dec="confirmed" data-id="' + b.id + '">' + t('accept') + '</button><button class="btn ghost small" data-dec="declined" data-id="' + b.id + '">' + t('decline') + '</button></div>' : '<button class="btn ghost small" data-chat="' + b.id + '">💬</button>') + '</div>'; }
    main.innerHTML = '<div class="page">' + hostTabs('') + '<h1>' + t('welcome_back', { name: esc(S().user.name) }) + '</h1>' +
      (pendingL.length ? '<div class="note">🕵️ ' + t('listings_under_review', { n: pendingL.length }) + '</div>' : '') +
      '<div class="kpis"><div><small>' + t('earnings_this_month') + '</small><b>' + U.money(month) + '</b></div><div><small>' + t('pending_requests') + '</small><b>' + pending.length + '</b></div><div><small>' + t('currently_hosting') + '</small><b>' + current.length + '</b></div><div><small>' + t('upcoming') + '</small><b>' + soon.length + '</b></div></div>' +
      '<h2 class="h3">' + t('pending_requests') + '</h2>' + (pending.length ? pending.map(card).join('') : '<p class="muted">' + t('no_pending') + '</p>') +
      '<h2 class="h3">' + t('currently_hosting') + '</h2>' + (current.length ? current.map(card).join('') : '<p class="muted">' + t('no_current') + '</p>') +
      '<h2 class="h3">' + t('upcoming') + '</h2>' + (soon.length ? soon.map(card).join('') : '<p class="muted">' + t('no_upcoming') + '</p>') +
      '<div class="row"><a class="btn outline" href="#/hote/nouvelle">➕ ' + t('create_listing') + '</a><a class="btn outline" href="#/hote/statut">🏅 ' + t('exceptional_status') + '</a></div></div>';
    main.addEventListener('click', hostActions);
  }

  function hostActions(e) {
    var d = e.target.closest('[data-dec]');
    if (d) { hostDecide(Store.hostBooking(d.dataset.id), d.dataset.dec); App.render(); return; }
    var c = e.target.closest('[data-chat]');
    if (c) { var hb = Store.hostBooking(c.dataset.chat), th = Store.root.threads.find(function (x) { return x.bookingId === hb.id; }); if (!th) { th = Store.threadFor(hb.listingId, hb.guestId, Store.myId()); th.bookingId = hb.id; Store.save(); } App.go('#/messages/' + th.id); }
  }

  /* ---------- Réservations ---------- */
  function viewReservations(main, parts, q) {
    var f = q.f || 'upcoming', today = U.today();
    var groups = {
      pending: function (b) { return b.status === 'pending'; },
      upcoming: function (b) { return b.status === 'confirmed' && b.checkout >= today; },
      completed: function (b) { return b.status === 'completed' || (b.status === 'confirmed' && b.checkout < today); },
      cancelled: function (b) { return b.status === 'cancelled' || b.status === 'declined'; }
    };
    var list = S().hostBookings.filter(groups[f]);
    main.innerHTML = '<div class="page">' + hostTabs('reservations') + '<h1>' + t('reservations') + '</h1><div class="seg">' + Object.keys(groups).map(function (k) { return '<a href="#/hote/reservations?f=' + k + '" class="' + (k === f ? 'on' : '') + '">' + t('status_' + k) + ' (' + S().hostBookings.filter(groups[k]).length + ')</a>'; }).join('') + '</div>' +
      (list.length ? '<div class="table-wrap"><table class="table"><thead><tr><th>' + t('guest') + '</th><th>' + t('listing') + '</th><th>' + t('dates') + '</th><th>' + t('payout') + '</th><th>' + t('status') + '</th><th></th></tr></thead><tbody>' + list.map(function (b) {
        var l = Store.listing(b.listingId);
        return '<tr><td>' + U.avatar(b.guestName, 28) + ' ' + esc(b.guestName) + '</td><td>' + esc(tr(l.title)) + '</td><td>' + U.range(b.checkin, b.checkout) + '</td><td>' + U.money(payout(b)) + '</td><td><span class="status st-' + b.status + '">' + t('status_' + b.status) + '</span></td><td class="nowrap">' +
          (b.status === 'pending' ? '<button class="btn primary small" data-dec="confirmed" data-id="' + b.id + '">' + t('accept') + '</button> <button class="btn ghost small" data-dec="declined" data-id="' + b.id + '">' + t('decline') + '</button>' : '<button class="btn ghost small" data-chat="' + b.id + '">💬</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="muted">' + t('nothing_here') + '</p>') + '</div>';
    main.addEventListener('click', hostActions);
  }

  /* ---------- Annonces ---------- */
  function viewListings(main) {
    var ls = S().myListings;
    main.innerHTML = '<div class="page">' + hostTabs('annonces') + '<div class="row-between"><h1>' + t('your_listings') + '</h1><a class="btn primary" href="#/hote/nouvelle">➕ ' + t('create_listing') + '</a></div>' +
      (ls.length ? '<div class="my-listings">' + ls.map(function (l) {
        var st = l.paused ? 'paused' : l.status;
        return '<div class="my-l"><span class="trip-img" style="' + U.bg(l) + '"></span><div><b>' + esc(tr(l.title)) + '</b><div class="muted small">' + esc(U.place(l)) + '</div><span class="status st-' + st + '">' + t('lstatus_' + st) + '</span>' + (l.status === 'rejected' && l.rejectReason ? '<div class="small error">' + t(l.rejectReason) + '</div>' : '') + '</div>' +
          '<div class="col-actions"><a class="btn outline small" href="#/hote/annonce/' + l.id + '">✎ ' + t('edit') + '</a><a class="btn ghost small" href="#/hote/calendrier/' + l.id + '">📅</a>' + (l.status === 'approved' ? '<a class="btn ghost small" href="#/logement/' + l.id + '">👁</a><button class="btn ghost small" data-pause="' + l.id + '">' + t(l.paused ? 'reactivate' : 'pause') + '</button>' : '') + '</div></div>';
      }).join('') + '</div>' : '<div class="empty left"><h2>' + t('no_listings') + '</h2><a class="btn primary" href="#/hote/nouvelle">' + t('create_listing') + '</a></div>') + '</div>';
    main.addEventListener('click', function (e) { var p = e.target.closest('[data-pause]'); if (p) { var l = Store.listing(p.dataset.pause); Store.updateListing(l.id, { paused: !l.paused }); U.toast(t(l.paused ? 'listing_paused' : 'listing_reactivated')); App.render(); } });
  }

  /* ---------- Modifier une annonce ---------- */
  function viewEdit(main, parts, q) {
    var l = Store.listing(parts[2]); if (!l || !U.isMine(l)) return App.go('#/hote/annonces');
    var tab = q.tab || 'details';
    var tabs = ['details', 'photos', 'pricing', 'availability', 'policy', 'rules', 'guide', 'cohosts', 'sync'];
    var body = '';
    var sugg = suggestedPrice(l);
    if (tab === 'details') body = '<label class="field"><span>' + t('title') + ' (' + I18N.lang.toUpperCase() + ')</span><input name="title" value="' + esc(tr(l.title)) + '" maxlength="60"></label><label class="field"><span>' + t('description') + ' (' + I18N.lang.toUpperCase() + ')</span><textarea class="textarea" name="desc">' + esc(tr(l.desc)) + '</textarea></label><p class="muted small">' + t('translate_note') + '</p>' +
      '<div class="row"><label class="field"><span>' + t('guests') + '</span><input type="number" name="guests" min="1" max="16" value="' + l.guests + '"></label><label class="field"><span>' + t('bedrooms') + '</span><input type="number" name="bedrooms" min="0" value="' + l.bedrooms + '"></label><label class="field"><span>' + t('beds') + '</span><input type="number" name="beds" min="1" value="' + l.beds + '"></label><label class="field"><span>' + t('bathrooms') + '</span><input type="number" name="baths" min="0" value="' + l.baths + '"></label></div>';
    else if (tab === 'photos') body = photosEditor(l.photos || []);
    else if (tab === 'pricing') body = (sugg ? '<div class="note">💡 ' + t('suggested_price', { a: U.money(sugg) }) + ' <button type="button" class="link" data-sugg>' + t('apply') + '</button></div>' : '') +
      '<div class="row"><label class="field"><span>' + t('nightly_price') + ' (' + U.cur() + ')</span><input type="number" name="price" min="1" value="' + U.fromEur(l.price) + '"></label><label class="field"><span>' + t('weekend_price') + ' (' + U.cur() + ')</span><input type="number" name="weekendPrice" min="1" value="' + U.fromEur(l.weekendPrice) + '"></label></div>' +
      '<div class="row"><label class="field"><span>' + t('cleaning_fee') + ' (' + U.cur() + ')</span><input type="number" name="cleaning" min="0" value="' + U.fromEur(l.cleaning) + '"></label><label class="field"><span>' + t('extra_guest_fee') + ' (' + U.cur() + ')</span><input type="number" name="extraGuest" min="0" value="' + U.fromEur(l.extraGuest) + '"></label></div>' +
      '<div class="row"><label class="field"><span>' + t('weekly_discount') + ' (%)</span><input type="number" name="weeklyDiscount" min="0" max="80" value="' + Math.round(l.weeklyDiscount * 100) + '"></label><label class="field"><span>' + t('monthly_discount') + ' (%)</span><input type="number" name="monthlyDiscount" min="0" max="80" value="' + Math.round(l.monthlyDiscount * 100) + '"></label><label class="field"><span>' + t('tourist_tax') + ' (%)</span><input type="number" name="taxRate" min="0" max="30" value="' + Math.round(l.taxRate * 100) + '"></label></div>' +
      '<p class="muted small">' + t('host_fee_note', { p: U.pct(CONFIG.hostFeeRate) }) + '</p>';
    else if (tab === 'availability') body = '<div class="row"><label class="field"><span>' + t('min_nights') + '</span><input type="number" name="minN" min="1" value="' + l.minN + '"></label><label class="field"><span>' + t('max_nights') + '</span><input type="number" name="maxN" min="1" value="' + l.maxN + '"></label></div>' +
      '<label class="field"><span>' + t('advance_notice') + '</span><select class="select" name="notice">' + [0, 1, 2, 7].map(function (n) { return '<option value="' + n + '"' + ((l.notice || 0) == n ? ' selected' : '') + '>' + (n ? t('n_days', { n: n }) : t('same_day')) + '</option>'; }).join('') + '</select></label>' +
      '<label class="switch-row"><span><b>' + t('instant_book') + '</b><small class="muted block">' + t('instant_book_host_desc') + '</small></span><input type="checkbox" name="instant" ' + (l.instant ? 'checked' : '') + '></label>' +
      '<label class="switch-row"><span><b>' + t('self_checkin') + '</b></span><input type="checkbox" name="self" ' + (l.self ? 'checked' : '') + '></label>';
    else if (tab === 'policy') body = Object.keys(CONFIG.policies).map(function (p) { return '<label class="radio-card"><input type="radio" name="policy" value="' + p + '" ' + (l.policy === p ? 'checked' : '') + '><span><b>' + t('policy_' + p) + '</b><small class="muted block">' + t('policy_' + p + '_desc') + '</small></span></label>'; }).join('');
    else if (tab === 'rules') body = '<div class="row"><label class="field"><span>' + t('checkin') + '</span><input type="time" name="r_checkin" value="' + l.rules.checkin + '"></label><label class="field"><span>' + t('checkout') + '</span><input type="time" name="r_checkout" value="' + l.rules.checkout + '"></label><label class="field"><span>' + t('quiet_from') + '</span><input type="time" name="r_quiet" value="' + l.rules.quiet + '"></label></div>' +
      '<label class="switch-row"><span>' + t('pets_ok') + '</span><input type="checkbox" name="r_pets" ' + (l.rules.pets ? 'checked' : '') + '></label><label class="switch-row"><span>' + t('events_ok') + '</span><input type="checkbox" name="r_parties" ' + (l.rules.parties ? 'checked' : '') + '></label><label class="switch-row"><span>' + t('smoking_ok') + '</span><input type="checkbox" name="r_smoking" ' + (l.rules.smoking ? 'checked' : '') + '></label>';
    else if (tab === 'guide') body = '<p class="muted">' + t('guide_desc') + '</p><div class="row"><label class="field"><span>' + t('wifi_name') + '</span><input name="m_wifiName" value="' + esc(l.manual.wifiName) + '"></label><label class="field"><span>' + t('wifi_pass') + '</span><input name="m_wifiPass" value="' + esc(l.manual.wifiPass) + '"></label><label class="field"><span>' + t('door_code_label') + '</span><input name="m_code" value="' + esc(l.manual.code) + '"></label></div><label class="field"><span>' + t('house_manual') + '</span><textarea class="textarea" name="m_notes">' + esc(l.manual.notes) + '</textarea></label>';
    else if (tab === 'cohosts') body = '<p class="muted">' + t('cohosts_desc') + '</p>' + (l.cohosts.length ? l.cohosts.map(function (c, i) { return '<div class="set-row"><div>' + U.avatar(c) + ' <b>' + esc(c) + '</b><small class="muted block">' + t('invite_sent') + '</small></div><button type="button" class="btn ghost small" data-rmco="' + i + '">✕</button></div>'; }).join('') : '') +
      '<div class="row"><input class="input" type="email" id="co-mail" placeholder="email@exemple.com"><button type="button" class="btn outline" data-addco>' + t('invite') + '</button></div>';
    else if (tab === 'sync') body = '<p class="muted">' + t('sync_desc') + '</p><label class="field"><span>' + t('export_link') + '</span><input readonly value="https://dar-saphir.example/ical/' + l.id + '.ics"></label><label class="field"><span>' + t('import_link') + '</span><input name="ical" value="' + esc(l.ical) + '" placeholder="https://…/calendar.ics"></label>';

    main.innerHTML = '<div class="page">' + hostTabs('annonces') + '<a class="back" href="#/hote/annonces">‹ ' + t('your_listings') + '</a><h1>' + esc(tr(l.title)) + '</h1>' +
      '<nav class="subtabs small">' + tabs.map(function (x) { return '<a href="#/hote/annonce/' + l.id + '?tab=' + x + '" class="' + (x === tab ? 'on' : '') + '">' + t('etab_' + x) + '</a>'; }).join('') + '</nav>' +
      '<form class="stack form-narrow" id="ef">' + body + '<button class="btn primary">' + t('save') + '</button></form></div>';

    var form = main.querySelector('#ef');
    if (tab === 'photos') bindPhotos(form, l.photos || [], function (ph) { l.photos = ph; }, { keepMin: l.status === 'approved' });
    form.onsubmit = function (e) {
      e.preventDefault();
      var g = function (n) { return form.elements[n]; }, patch = {};
      if (tab === 'details') { patch.title = Object.assign({}, l.title); patch.title[I18N.lang] = g('title').value; patch.desc = Object.assign({}, l.desc); patch.desc[I18N.lang] = g('desc').value; ['guests', 'bedrooms', 'beds', 'baths'].forEach(function (k) { patch[k] = +g(k).value; }); }
      if (tab === 'photos') { if (l.photos.length < CONFIG.minPhotos) { U.toast(t('photos_min', { min: CONFIG.minPhotos, left: CONFIG.minPhotos - l.photos.length })); return; } patch.photos = l.photos; }
      if (tab === 'pricing') { ['price', 'weekendPrice', 'cleaning', 'extraGuest'].forEach(function (k) { patch[k] = Math.round(U.toEur(+g(k).value)); }); ['weeklyDiscount', 'monthlyDiscount', 'taxRate'].forEach(function (k) { patch[k] = (+g(k).value || 0) / 100; }); }
      if (tab === 'availability') { patch.minN = +g('minN').value; patch.maxN = +g('maxN').value; patch.notice = +g('notice').value; patch.instant = g('instant').checked; patch.self = g('self').checked; }
      if (tab === 'policy') patch.policy = form.querySelector('[name=policy]:checked').value;
      if (tab === 'rules') patch.rules = { checkin: g('r_checkin').value, checkout: g('r_checkout').value, quiet: g('r_quiet').value, pets: g('r_pets').checked, parties: g('r_parties').checked, smoking: g('r_smoking').checked };
      if (tab === 'guide') patch.manual = { wifiName: g('m_wifiName').value, wifiPass: g('m_wifiPass').value, code: g('m_code').value, notes: g('m_notes').value };
      if (tab === 'sync') patch.ical = g('ical').value;
      Store.updateListing(l.id, patch); U.toast(t('saved')); App._keepScroll = true; App.render();
    };
    main.addEventListener('click', function (e) {
      if (e.target.closest('[data-sugg]')) { form.elements.price.value = U.fromEur(sugg); }
      if (e.target.closest('[data-addco]')) { var v = main.querySelector('#co-mail').value.trim(); if (/\S+@\S+\.\S+/.test(v)) { l.cohosts.push(v); Store.save(); U.toast(t('invite_sent')); App._keepScroll = true; App.render(); } else U.toast(t('email_invalid')); }
      var rm = e.target.closest('[data-rmco]'); if (rm) { l.cohosts.splice(+rm.dataset.rmco, 1); Store.save(); App.render(); }
    });
  }

  function suggestedPrice(l) {
    var near = Store.publicListings().filter(function (x) { return x.id !== l.id && x.country === l.country && x.type === l.type; });
    if (!near.length) near = Store.publicListings().filter(function (x) { return x.type === l.type; });
    if (!near.length) return null;
    var avg = near.reduce(function (s, x) { return s + x.price / Math.max(1, x.guests); }, 0) / near.length;
    return Math.round(avg * Math.max(1, l.guests) * 0.95);
  }

  /* Photos : envoi depuis l'appareil, réduites avant stockage. */
  function photoGrid(ph) {
    return '<div id="pg"><p class="muted small photo-count">' + t('photo_count', { n: ph.length, min: CONFIG.minPhotos, max: CONFIG.maxPhotos }) + (ph.length < CONFIG.minPhotos ? ' · <b class="photo-left">' + t('photos_left', { left: CONFIG.minPhotos - ph.length }) + '</b>' : ' · ✓') + '</p>' +
      '<div class="photo-grid">' + ph.map(function (ref, i) { return '<div class="ph" style="background-image:url(' + Img.src(ref) + ')"><button type="button" data-rmph="' + i + '" aria-label="' + t('delete') + '">✕</button>' + (i === 0 ? '<span class="tag">' + t('cover_photo') + '</span>' : '<button type="button" class="ph-cover" data-cover="' + i + '">★ ' + t('make_cover') + '</button>') + '</div>'; }).join('') +
      (ph.length < CONFIG.maxPhotos ? '<label class="ph add"><input type="file" accept="image/*" multiple data-phin hidden>＋<small>' + t('add_photos') + '</small></label>' : '') + '</div></div>';
  }
  function photosEditor(ph) {
    return '<p class="muted">' + t('photos_desc', { min: CONFIG.minPhotos, max: CONFIG.maxPhotos }) + '</p>' + photoGrid(ph) + '<p class="muted small">' + t('photos_auto_note') + '</p>';
  }
  function bindPhotos(root, ph, onChange, opts) {
    opts = opts || {};
    root.addEventListener('change', function (e) {
      if (!e.target.matches('[data-phin]')) return;
      var chosen = Array.prototype.slice.call(e.target.files), room = CONFIG.maxPhotos - ph.length;
      var files = chosen.slice(0, room);
      if (!files.length) return;
      var grid = root.querySelector('#pg');
      if (grid) grid.classList.add('loading');
      U.toast(t('photos_saving'));
      /* Les photos sont traitées une par une (plus sûr sur téléphone), réduites à 1600 px, puis rangées dans la base du navigateur. */
      var refs = [];
      files.reduce(function (p, f) {
        return p.then(function () { return PhotoStore.add(f).then(function (r) { refs.push(r); }, function () { refs.push(null); }); });
      }, Promise.resolve()).then(function () {
        var ok = refs.filter(Boolean);
        Array.prototype.push.apply(ph, ok);
        onChange(ph);
        root.querySelector('#pg').outerHTML = photoGrid(ph);
        if (chosen.length > room) U.toast(t('photos_too_many', { max: CONFIG.maxPhotos }));
        else U.toast(ok.length === refs.length ? t('photos_saved', { n: ok.length }) : t('photo_error'));
      });
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rmph]');
      if (b && opts.keepMin && ph.length <= CONFIG.minPhotos) { U.toast(t('photos_keep_min', { min: CONFIG.minPhotos })); return; }
      if (b) { var removed = ph.splice(+b.dataset.rmph, 1)[0]; PhotoStore.remove(removed); onChange(ph); root.querySelector('#pg').outerHTML = photoGrid(ph); return; }
      var c = e.target.closest('[data-cover]');
      if (c) { var moved = ph.splice(+c.dataset.cover, 1)[0]; ph.unshift(moved); onChange(ph); root.querySelector('#pg').outerHTML = photoGrid(ph); U.toast(t('cover_set')); }
    });
  }

  /* ---------- Création d'annonce (pas à pas) ---------- */
  function viewNew(main) {
    var d = S().draft || { step: 0, kind: 'apartment', type: 'entire', city: '', country: '', lat: 20, lng: 0, pinned: false, guests: 2, bedrooms: 1, beds: 1, baths: 1, am: ['wifi', 'kitchen', 'smoke_alarm'], photos: [], theme: 'ville', title: '', desc: '', price: 100, weeklyDiscount: 10, monthlyDiscount: 20, instant: true, policy: 'moderate' };
    S().draft = d;
    var steps = ['wiz_type', 'wiz_location', 'wiz_basics', 'wiz_amenities', 'wiz_photos', 'wiz_describe', 'wiz_price', 'wiz_booking', 'wiz_review'];
    var body = '';
    var s = d.step;
    if (s === 0) body = '<h2>' + t('wiz_type_q') + '</h2><div class="choice-grid">' + KINDS.map(function (k) { return '<button type="button" class="choice' + (d.kind === k ? ' on' : '') + '" data-kind="' + k + '">' + t('kind_' + k) + '</button>'; }).join('') + '</div>' +
      '<h3>' + t('wiz_space_q') + '</h3>' + ['entire', 'private'].map(function (x) { return '<label class="radio-card"><input type="radio" name="type" value="' + x + '" ' + (d.type === x ? 'checked' : '') + '><span><b>' + t('type_' + x) + '</b><small class="muted block">' + t('type_' + x + '_desc') + '</small></span></label>'; }).join('');
    if (s === 1) body = '<h2>' + t('wiz_location_q') + '</h2>' +
      '<label class="field"><span>' + t('street_address') + '</span><input name="address" value="' + esc(d.address || '') + '" autocomplete="street-address" placeholder="' + t('street_ph') + '"></label>' +
      '<div class="row"><label class="field"><span>' + t('city') + '</span><input name="city" value="' + esc(d.city) + '" required autocomplete="address-level2"></label><label class="field"><span>' + t('country') + '</span><select class="select" name="country" required><option value="">' + t('choose_country') + '</option>' + Object.keys(COUNTRIES).sort(function (a, b) { return tr(COUNTRIES[a]).localeCompare(tr(COUNTRIES[b]), I18N.locale()); }).map(function (c) { return '<option value="' + c + '"' + (d.country === c ? ' selected' : '') + '>' + esc(tr(COUNTRIES[c])) + '</option>'; }).join('') + '</select></label></div><p class="geo-status muted small" id="geo-status" aria-live="polite">' + (d.pinned ? '📍 ' + t('geo_placed') : t('wiz_pin')) + '</p><div id="wmap" class="map small-map"></div>';
    if (s === 2) body = '<h2>' + t('wiz_basics_q') + '</h2>' + ['guests', 'bedrooms', 'beds', 'baths'].map(function (k) { return '<div class="counter-row"><b>' + t(k === 'baths' ? 'bathrooms' : k) + '</b><div class="counter"><button type="button" data-c="' + k + '" data-d="-1">−</button><span>' + d[k] + '</span><button type="button" data-c="' + k + '" data-d="1">+</button></div></div>'; }).join('');
    if (s === 3) body = '<h2>' + t('wiz_amenities_q') + '</h2><div class="chips">' + WIZ_AMENITIES.map(function (a) { return '<button type="button" class="chip' + (d.am.indexOf(a) !== -1 ? ' on' : '') + '" data-am="' + a + '">' + AMENITIES[a] + ' ' + t('am_' + a) + '</button>'; }).join('') + '</div>';
    if (s === 3) body += '<h3>' + t('wiz_setting_q') + '</h3><div class="chips">' + ['ville', 'mer', 'montagne', 'campagne', 'desert', 'tropical', 'neige', 'medina'].map(function (th) { return '<button type="button" class="chip' + (d.theme === th ? ' on' : '') + '" data-theme="' + th + '">' + t('theme_' + th) + '</button>'; }).join('') + '</div>';
    if (s === 4) body = '<h2>' + t('wiz_photos_q') + '</h2>' + photosEditor(d.photos);
    if (s === 5) body = '<h2>' + t('wiz_describe_q') + '</h2><label class="field"><span>' + t('title') + '</span><input name="title" value="' + esc(d.title) + '" maxlength="60" required placeholder="' + t('title_ph') + '"></label><label class="field"><span>' + t('description') + '</span><textarea class="textarea" name="desc" maxlength="500" required placeholder="' + t('desc_ph') + '">' + esc(d.desc) + '</textarea></label><p class="muted small">' + t('translate_note') + '</p>';
    if (s === 6) { var sg = suggestedPrice({ id: 'draft', country: d.country, type: d.type, guests: d.guests }); body = '<h2>' + t('wiz_price_q') + '</h2>' + (sg ? '<div class="note">💡 ' + t('suggested_price', { a: U.money(sg) }) + ' <button type="button" class="link" data-sg="' + sg + '">' + t('apply') + '</button></div>' : '') + '<label class="field big-price"><span>' + t('nightly_price') + ' (' + U.cur() + ')</span><input type="number" name="price" min="1" value="' + U.fromEur(d.price) + '"></label><p class="muted small">' + t('guest_pays', { a: U.money(d.price * (1 + CONFIG.guestFeeRate)) }) + ' · ' + t('you_earn', { a: U.money(d.price * (1 - CONFIG.hostFeeRate)) }) + '</p><div class="row"><label class="field"><span>' + t('weekly_discount') + ' (%)</span><input type="number" name="weeklyDiscount" min="0" max="80" value="' + d.weeklyDiscount + '"></label><label class="field"><span>' + t('monthly_discount') + ' (%)</span><input type="number" name="monthlyDiscount" min="0" max="80" value="' + d.monthlyDiscount + '"></label></div>'; }
    if (s === 7) body = '<h2>' + t('wiz_booking_q') + '</h2><label class="radio-card"><input type="radio" name="instant" value="1" ' + (d.instant ? 'checked' : '') + '><span><b>' + t('instant_book') + '</b><small class="muted block">' + t('instant_book_host_desc') + '</small></span></label><label class="radio-card"><input type="radio" name="instant" value="0" ' + (!d.instant ? 'checked' : '') + '><span><b>' + t('approve_requests') + '</b><small class="muted block">' + t('approve_requests_desc') + '</small></span></label>' +
      '<h3>' + t('cancellation_policy') + '</h3>' + Object.keys(CONFIG.policies).map(function (p) { return '<label class="radio-card"><input type="radio" name="policy" value="' + p + '" ' + (d.policy === p ? 'checked' : '') + '><span><b>' + t('policy_' + p) + '</b><small class="muted block">' + t('policy_' + p + '_desc') + '</small></span></label>'; }).join('');
    if (s === 8) { var preview = { id: 'draft', theme: d.theme, palette: { wall: '#eef3ef', floor: '#c9b89c', accent: '#2f8f83', deep: '#21423d' }, photos: d.photos }; body = '<h2>' + t('wiz_review_q') + '</h2><div class="sum-card"><span class="sum-img lg" style="' + U.bg(preview) + '"></span><b>' + esc(d.title) + '</b><div class="muted">' + esc(d.city) + ', ' + esc(tr(COUNTRIES[d.country])) + '</div><div>' + U.money(d.price) + ' ' + t('per_night') + '</div><div class="muted small">' + t('kind_' + d.kind) + ' · ' + t('n_guests', { n: d.guests }) + ' · ' + t('n_bedrooms', { n: d.bedrooms }) + '</div></div><div class="note">🕵️ ' + t('review_moderation_note') + '</div><label class="radio-row"><input type="checkbox" id="wiz-legal"> ' + t('wiz_legal') + '</label>'; }

    main.innerHTML = '<div class="page narrow wizard"><div class="row-between"><a class="back" href="#/hote/annonces">‹ ' + t('save_exit') + '</a><small class="muted">' + t('step_n_of', { n: s + 1, total: steps.length }) + ' · ' + t(steps[s]) + '</small></div>' +
      '<div class="progress"><b style="width:' + ((s + 1) / steps.length * 100) + '%"></b></div><form id="wf" class="stack">' + body +
      '<div class="modal-foot">' + (s ? '<button type="button" class="btn ghost" data-back>' + t('back') + '</button>' : '<span></span>') + '<button class="btn primary">' + t(s === steps.length - 1 ? 'submit_listing' : 'next') + '</button></div></form></div>';

    var form = main.querySelector('#wf');
    var locate = function () { return Promise.resolve(false); };
    if (s === 1) {
      var map = U.makeMap(main.querySelector('#wmap'), [d.lat, d.lng], d.pinned ? (d.address ? 16 : 12) : 2), mk;
      var status = main.querySelector('#geo-status');
      function setStatus(txt) { status.textContent = txt; }
      /* Place (ou déplace) le repère ; il reste déplaçable à la main pour ajuster. */
      function pin(lat, lng, zoom) {
        d.lat = +(+lat).toFixed(5); d.lng = +(+lng).toFixed(5); d.pinned = true; Store.save();
        if (!map) return;
        if (mk) mk.setLatLng([d.lat, d.lng]);
        else { mk = L.marker([d.lat, d.lng], { draggable: true, icon: U.mapPin() }).addTo(map); mk.on('dragend', function () { var p = mk.getLatLng(); d.lat = +p.lat.toFixed(5); d.lng = +p.lng.toFixed(5); d.manualPin = true; Store.save(); setStatus('📍 ' + t('geo_adjusted')); }); }
        if (zoom) map.setView([d.lat, d.lng], zoom);
      }
      if (map) {
        if (d.pinned) pin(d.lat, d.lng);
        map.on('click', function (e) { pin(e.latlng.lat, e.latlng.lng); d.manualPin = true; Store.save(); setStatus('📍 ' + t('geo_adjusted')); });
        setTimeout(function () { map.invalidateSize(); }, 300);
      }
      /* Recherche automatique des coordonnées à partir de l'adresse, de la ville et du pays. */
      var seq = 0;
      locate = function () {
        var addr = form.elements.address.value.trim(), city = form.elements.city.value.trim(), cc = form.elements.country.value;
        if (!city || !cc) return Promise.resolve(false);
        var my = ++seq;
        setStatus('⏳ ' + t('geo_searching'));
        return U.geocode([addr, city].filter(Boolean).join(', '), cc).then(function (r) {
          if (my !== seq) return false;
          if (!r && addr) return U.geocode(city, cc).then(function (r2) { return { r: r2, approx: true }; });
          return { r: r, approx: !addr };
        }).then(function (res) {
          if (!res || my !== seq) return false;
          if (!res.r) { setStatus('⚠️ ' + t('geo_not_found')); return false; }
          d.manualPin = false;
          pin(res.r.lat, res.r.lon, res.approx ? 13 : 17);
          setStatus('📍 ' + t(res.approx ? 'geo_found_city' : 'geo_found', { place: res.r.label }));
          return true;
        });
      };
      var timer;
      form.addEventListener('input', function (e) { if (e.target.name === 'address' || e.target.name === 'city') { clearTimeout(timer); timer = setTimeout(locate, 900); } });
      form.addEventListener('change', function (e) { if (e.target.name === 'country' || e.target.name === 'address' || e.target.name === 'city') { clearTimeout(timer); locate(); } });
    }
    if (s === 4) bindPhotos(form, d.photos, function (ph) { d.photos = ph; Store.save(); });
    main.addEventListener('click', function (e) {
      var k = e.target.closest('[data-kind]'); if (k) { d.kind = k.dataset.kind; if (d.kind === 'room') d.type = 'private'; Store.save(); App._keepScroll = true; App.render(); }
      var c = e.target.closest('[data-c]'); if (c) { d[c.dataset.c] = Math.max(c.dataset.c === 'guests' || c.dataset.c === 'beds' ? 1 : 0, Math.min(16, d[c.dataset.c] + (+c.dataset.d))); Store.save(); App._keepScroll = true; App.render(); }
      var a = e.target.closest('[data-am]'); if (a) { var i = d.am.indexOf(a.dataset.am); if (i === -1) d.am.push(a.dataset.am); else d.am.splice(i, 1); a.classList.toggle('on'); Store.save(); }
      var th = e.target.closest('[data-theme]'); if (th) { d.theme = th.dataset.theme; main.querySelectorAll('[data-theme]').forEach(function (b) { b.classList.toggle('on', b === th); }); Store.save(); }
      var sg = e.target.closest('[data-sg]'); if (sg) form.elements.price.value = U.fromEur(+sg.dataset.sg);
      if (e.target.closest('[data-back]')) { d.step--; Store.save(); App.render(); }
    });
    form.onsubmit = function (e) {
      e.preventDefault();
      var g = function (n) { return form.elements[n]; };
      if (s === 0) d.type = (form.querySelector('[name=type]:checked') || {}).value || d.type;
      if (s === 1) {
        d.address = g('address').value.trim(); d.city = g('city').value.trim(); d.country = g('country').value;
        if (!d.country) { U.toast(t('country_required')); return; }
        if (!d.pinned) {
          /* Pas encore placé : on cherche l'adresse avant de continuer. */
          locate().then(function (ok) {
            if (ok || !U.mapOk()) { d.step++; Store.save(); App.render(); }
            else U.toast(t('geo_not_found'));
          });
          return;
        }
      }
      if (s === 4 && d.photos.length < CONFIG.minPhotos) { U.toast(t('photos_min', { min: CONFIG.minPhotos, left: CONFIG.minPhotos - d.photos.length })); return; }
      if (s === 5) { d.title = g('title').value.trim(); d.desc = g('desc').value.trim(); }
      if (s === 6) { d.price = Math.max(1, Math.round(U.toEur(+g('price').value))); d.weeklyDiscount = +g('weeklyDiscount').value || 0; d.monthlyDiscount = +g('monthlyDiscount').value || 0; }
      if (s === 7) { d.instant = form.querySelector('[name=instant]:checked').value === '1'; d.policy = form.querySelector('[name=policy]:checked').value; }
      if (s === 8) {
        if (!main.querySelector('#wiz-legal').checked) { U.toast(t('wiz_legal_required')); return; }
        var txt = function (v) { return { fr: v, en: v, ar: v, zh: v }; };
        var themeCat = { ville: 'city', mer: 'beach', montagne: 'mountain', campagne: 'countryside', desert: 'desert', tropical: 'tropical', neige: 'ski', medina: 'heritage' };
        var l = Store.addListing({ title: txt(d.title), desc: txt(d.desc), address: d.address || '', city: txt(d.city), country: d.country, type: d.type, kind: d.kind, cat: [themeCat[d.theme] || 'city'].concat(d.am.indexOf('pool') !== -1 ? ['pool'] : []).concat(d.type === 'private' ? ['rooms'] : []),
          theme: d.theme, palette: { wall: '#eef3ef', floor: '#c9b89c', accent: '#2f8f83', deep: '#21423d' }, photos: d.photos, lat: d.lat, lng: d.lng, price: d.price, cleaning: Math.round(d.price * 0.2),
          guests: d.guests, bedrooms: d.bedrooms, beds: d.beds, baths: d.baths, host: { name: '', since: new Date().getFullYear(), ex: false, langs: S().user.langs || ['fr'] },
          am: d.am.filter(function (a) { return SAFETY.indexOf(a) === -1; }), instant: d.instant, self: false, fav: false, policy: d.policy, minN: 1, weeklyDiscount: d.weeklyDiscount / 100, monthlyDiscount: d.monthlyDiscount / 100 });
        l.am = d.am.slice();
        delete S().draft; Store.save();
        U.modal('<div class="center"><div class="big">🕵️</div><h2>' + t('listing_submitted') + '</h2><p class="muted">' + t('listing_submitted_desc') + '</p><a class="btn primary" href="#/hote/annonces">' + t('your_listings') + '</a></div>');
        return;
      }
      d.step++; Store.save(); App.render();
    };
  }

  /* ---------- Calendrier ---------- */
  function viewCalendar(main, parts) {
    var ls = S().myListings; if (!ls.length) { main.innerHTML = '<div class="page">' + hostTabs('calendrier') + '<p class="muted">' + t('no_listings') + '</p></div>'; return; }
    var l = Store.listing(parts[2]) || ls[0], sel = [];
    var hb = S().hostBookings.filter(function (b) { return b.listingId === l.id && (b.status === 'confirmed' || b.status === 'pending'); });
    main.innerHTML = '<div class="page">' + hostTabs('calendrier') + '<div class="row-between"><h1>' + t('nav_calendar') + '</h1><select class="select" id="lsel">' + ls.map(function (x) { return '<option value="' + x.id + '"' + (x.id === l.id ? ' selected' : '') + '>' + esc(tr(x.title)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="legend"><span class="lg-booked">' + t('booked') + '</span><span class="lg-blocked">' + t('blocked') + '</span><span class="lg-custom">' + t('custom_price') + '</span></div>' +
      '<div class="cal-layout"><div id="hcal" class="host-cal"></div><aside class="cal-panel" id="cp"></aside></div></div>';
    main.querySelector('#lsel').onchange = function (e) { App.go('#/hote/calendrier/' + e.target.value); };
    function info(d) {
      var b = hb.find(function (x) { return d >= x.checkin && d < x.checkout; });
      var ext = (l.booked || []).some(function (r) { return d >= r[0] && d < r[1]; });
      return { booked: b ? b.guestName : ext ? t('ext_booking') : '', blocked: !!l.blocked[d], custom: !!l.prices[d], price: Pricing.nightPrice(l, d) };
    }
    function panel() {
      var cp = main.querySelector('#cp');
      if (!sel.length) { cp.innerHTML = '<p class="muted">' + t('cal_select_hint') + '</p><div class="breakdown"><div><span>' + t('nightly_price') + '</span><span>' + U.money(l.price) + '</span></div><div><span>' + t('weekend_price') + '</span><span>' + U.money(l.weekendPrice) + '</span></div></div><a class="btn outline" href="#/hote/annonce/' + l.id + '?tab=pricing">' + t('edit_prices') + '</a> <a class="btn ghost" href="#/hote/annonce/' + l.id + '?tab=sync">🔄 ' + t('etab_sync') + '</a>'; return; }
      var allBlocked = sel.every(function (d) { return l.blocked[d]; });
      cp.innerHTML = '<b>' + t('n_days_selected', { n: sel.length }) + '</b><p class="muted small">' + sel.slice().sort().map(function (d) { return U.date(d); }).join(', ') + '</p>' +
        '<button class="btn outline block" data-block>' + t(allBlocked ? 'open_nights' : 'block_nights') + '</button>' +
        '<label class="field"><span>' + t('price_for_nights') + ' (' + U.cur() + ')</span><input type="number" min="1" id="cpp" value="' + U.fromEur(Pricing.nightPrice(l, sel[0])) + '"></label><button class="btn primary block" data-setp>' + t('apply') + '</button><button class="btn ghost block" data-clr>' + t('clear_selection') + '</button>';
    }
    var cal = Cal.mount(main.querySelector('#hcal'), { mode: 'host', months: window.innerWidth > 900 ? 2 : 1, sel: sel, hostInfo: info, onDay: function (d) { if (info(d).booked) return; var i = sel.indexOf(d); if (i === -1) sel.push(d); else sel.splice(i, 1); panel(); } });
    panel();
    main.querySelector('#cp').addEventListener('click', function (e) {
      if (e.target.closest('[data-block]')) { var all = sel.every(function (d) { return l.blocked[d]; }); sel.forEach(function (d) { if (all) delete l.blocked[d]; else l.blocked[d] = true; }); Store.save(); U.toast(t('calendar_updated')); }
      else if (e.target.closest('[data-setp]')) { var v = Math.round(U.toEur(+main.querySelector('#cpp').value)); sel.forEach(function (d) { l.prices[d] = v; }); Store.save(); U.toast(t('calendar_updated')); }
      else if (!e.target.closest('[data-clr]')) return;
      sel.length = 0; cal.redraw(); panel();
    });
  }

  /* ---------- Revenus et statistiques ---------- */
  function viewEarnings(main) {
    var hbs = S().hostBookings.filter(function (b) { return b.status === 'confirmed' || b.status === 'completed'; }), today = U.today();
    var paid = hbs.filter(function (b) { return b.checkin <= today; }), upcoming = hbs.filter(function (b) { return b.checkin > today; });
    var sum = function (a) { return a.reduce(function (s, b) { return s + payout(b); }, 0); };
    var months = [];
    for (var i = -5; i <= 2; i++) { var d = new Date(); d.setDate(15); d.setMonth(d.getMonth() + i); months.push(d.toISOString().slice(0, 7)); }
    var per = months.map(function (m) { return sum(hbs.filter(function (b) { return b.checkin.slice(0, 7) === m; })); }), max = Math.max.apply(null, per.concat([1]));
    var nightsBooked = hbs.reduce(function (s, b) { return s + U.nights(b.checkin, b.checkout); }, 0);
    var views = S().myListings.reduce(function (s, l) { return s + (l.views || 0); }, 0);
    var po = S().payout;
    main.innerHTML = '<div class="page">' + hostTabs('revenus') + '<h1>' + t('nav_earnings') + '</h1>' +
      '<div class="kpis"><div><small>' + t('paid_out') + '</small><b>' + U.money(sum(paid)) + '</b></div><div><small>' + t('expected') + '</small><b>' + U.money(sum(upcoming)) + '</b></div><div><small>' + t('occupancy') + '</small><b>' + U.pct(Math.min(1, nightsBooked / (S().myListings.length * 90))) + '</b></div><div><small>' + t('views_90d') + '</small><b>' + U.num(views) + '</b></div></div>' +
      '<div class="chart" role="img" aria-label="' + t('earnings_chart') + '">' + months.map(function (m, k) { return '<div class="bar' + (m > today.slice(0, 7) ? ' future' : '') + '"><i style="height:' + Math.max(2, per[k] / max * 100) + '%"></i><small>' + new Date(m + '-15').toLocaleDateString(I18N.locale(), { month: 'short' }) + '</small><b>' + (per[k] ? U.money(per[k]) : '') + '</b></div>'; }).join('') + '</div>' +
      '<h2 class="h3">' + t('payout_method') + '</h2>' + (po ? '<div class="set-row"><div><b>' + t('po_' + po.type) + '</b><small class="muted block">' + esc(po.label) + ' · ' + t('payout_timing') + '</small></div><button class="btn outline" data-po>' + t('change') + '</button></div>' : '<div class="note">' + t('no_payout_method') + ' <button class="btn primary small" data-po>' + t('add_payout') + '</button></div>') +
      '<h2 class="h3">' + t('payout_history') + '</h2><div class="table-wrap"><table class="table"><thead><tr><th>' + t('date') + '</th><th>' + t('guest') + '</th><th>' + t('listing') + '</th><th>' + t('amount') + '</th><th>' + t('status') + '</th></tr></thead><tbody>' +
      hbs.slice().sort(function (a, b) { return a.checkin < b.checkin ? 1 : -1; }).map(function (b) { var l = Store.listing(b.listingId); var done = b.checkin <= today; return '<tr><td>' + U.date(Store.addDays(b.checkin, 1)) + '</td><td>' + esc(b.guestName) + '</td><td>' + esc(tr(l.title)) + '</td><td>' + U.money(payout(b)) + '</td><td><span class="status st-' + (done ? 'completed' : 'upcoming') + '">' + t(done ? 'po_sent' : 'po_scheduled') + '</span></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h2 class="h3">' + t('tax_docs') + '</h2><div class="set-row"><div><b>' + t('annual_summary', { y: new Date().getFullYear() }) + '</b><small class="muted block">' + t('tax_docs_desc') + '</small></div><button class="btn outline" data-csv>⬇ CSV</button></div></div>';
    main.addEventListener('click', function (e) {
      if (e.target.closest('[data-po]')) payoutModal();
      if (e.target.closest('[data-csv]')) {
        var rows = [['date', 'guest', 'listing', 'payout_' + U.cur()]].concat(hbs.map(function (b) { return [b.checkin, b.guestName, tr(Store.listing(b.listingId).title), U.fromEur(payout(b))]; }));
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(function (r) { return r.join(';'); }).join('\n')], { type: 'text/csv' })); a.download = 'revenus.csv'; a.click();
      }
    });
  }

  function payoutModal() {
    var m = U.modal('<p class="muted">' + t('payout_desc') + '</p><div class="stack">' + ['bank', 'paypal', 'payoneer'].map(function (x, i) { return '<label class="radio-card"><input type="radio" name="po" value="' + x + '" ' + (i ? '' : 'checked') + '><span><b>' + t('po_' + x) + '</b><small class="muted block">' + t('po_' + x + '_desc') + '</small></span></label>'; }).join('') + '</div>' +
      '<label class="field"><span>' + t('account_holder') + '</span><input id="po-name" value="' + esc(S().user.name) + '"></label><div class="note small">🧪 ' + t('payout_demo_note') + '</div><div class="row-end"><button class="btn primary" data-ok>' + t('save') + '</button></div>', { title: t('add_payout') });
    m.el.querySelector('[data-ok]').onclick = function () { var type = m.el.querySelector('[name=po]:checked').value; S().payout = { type: type, label: m.el.querySelector('#po-name').value.trim() }; Store.save(); m.close(); U.toast(t('saved')); App.render(); };
  }

  /* ---------- Statut d'hôte d'exception ---------- */
  function viewStatus(main) {
    var done = S().hostBookings.filter(function (b) { return b.status === 'completed' || (b.status === 'confirmed' && b.checkout < U.today()); }).length;
    var rated = S().myListings.filter(function (l) { return l.reviews; });
    var rating = rated.length ? rated.reduce(function (s, l) { return s + l.rating; }, 0) / rated.length : 0;
    var crit = [['crit_rating', rating, 4.8, U.num(rating, 2), '4,8'], ['crit_stays', done, 10, done, 10], ['crit_cancel', 1, 1, '0 %', '< 1 %'], ['crit_response', 1, 1, '100 %', '90 %']];
    var ok = crit.every(function (c) { return c[1] >= c[2]; });
    main.innerHTML = '<div class="page narrow">' + hostTabs('statut') + '<h1>🏅 ' + t('exceptional_status') + '</h1><p class="muted">' + t('exceptional_intro') + '</p>' +
      '<div class="note ' + (ok ? 'ok' : '') + '">' + t(ok ? 'status_reached' : 'status_progress') + ' · ' + t('next_review', { d: U.date(Store.iso(30), { day: 'numeric', month: 'long' }) }) + '</div>' +
      crit.map(function (c) { var p = Math.min(1, c[1] / c[2]); return '<div class="crit"><div class="row-between"><b>' + t(c[0]) + '</b><span>' + c[3] + ' / ' + c[4] + '</span></div><div class="progress"><b style="width:' + p * 100 + '%"></b></div></div>'; }).join('') +
      '<h2 class="h3">' + t('benefits') + '</h2><ul class="bullets"><li>' + t('benefit_1') + '</li><li>' + t('benefit_2') + '</li><li>' + t('benefit_3') + '</li></ul></div>';
  }

  /* ---------- Réponses enregistrées ---------- */
  function viewReplies(main) {
    var rs = S().savedReplies;
    main.innerHTML = '<div class="page narrow">' + hostTabs('reponses') + '<h1>' + t('saved_replies') + '</h1><p class="muted">' + t('saved_replies_desc') + '</p>' +
      rs.map(function (r) { return '<div class="set-row"><p>' + esc(r.key ? t(r.key) : r.text) + '</p><button class="btn ghost small" data-rm="' + r.id + '">✕</button></div>'; }).join('') +
      '<form id="rf" class="stack"><textarea class="textarea" name="txt" required placeholder="' + t('new_reply_ph') + '"></textarea><button class="btn primary">' + t('add') + '</button></form></div>';
    main.querySelector('#rf').onsubmit = function (e) { e.preventDefault(); rs.push({ id: Store.uid('sr'), text: e.target.txt.value.trim() }); Store.save(); App.render(); };
    main.addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) { S().savedReplies = rs.filter(function (r) { return r.id !== b.dataset.rm; }); Store.save(); App.render(); } });
  }

  App.route('hote', function (main, parts, q) {
    if (parts[1] === 'devenir') return viewBecome(main);
    if (!ensureHost(main)) return;
    var v = { reservations: viewReservations, annonces: viewListings, annonce: viewEdit, nouvelle: viewNew, calendrier: viewCalendar, revenus: viewEarnings, statut: viewStatus, reponses: viewReplies }[parts[1]] || viewToday;
    v(main, parts, q);
  });
})();
