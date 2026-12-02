/* Administration de la plateforme (réservée à l'équipe) : modération, utilisateurs, paiements, litiges, avis, fraude, contenus, journal. */
(function () {
  var S = function () { return Store.state; };
  var esc = U.esc;
  var TABS = ['overview', 'listings', 'users', 'payments', 'disputes', 'reviews', 'fraud', 'content', 'log'];

  function view(main, parts) {
    var tab = parts[1] || 'overview', A = S().admin;
    var pending = Store.allListings().filter(function (l) { return l.status === 'pending'; });
    var counts = { listings: pending.length, disputes: A.disputes.filter(function (d) { return d.status === 'open'; }).length, reviews: A.flagged.filter(function (f) { return f.status === 'pending'; }).length, fraud: A.fraud.filter(function (f) { return f.status === 'open'; }).length };
    var body = (sections[tab] || sections.overview)(A, pending);
    main.innerHTML = '<div class="page admin"><div class="note small">🛠️ ' + t('admin_banner') + '</div><h1>' + t('admin_space') + '</h1>' +
      '<nav class="subtabs">' + TABS.map(function (x) { return '<a href="#/admin/' + x + '" class="' + (x === tab ? 'on' : '') + '">' + t('adm_' + x) + (counts[x] ? ' <i class="count">' + counts[x] + '</i>' : '') + '</a>'; }).join('') + '</nav>' + body + '</div>';
    main.addEventListener('click', function (e) { actions(e, A); });
  }

  function lname(id) { var l = Store.listing(id); return l ? esc(tr(l.title)) : id; }

  var sections = {
    overview: function (A, pending) {
      var live = Store.root.bookings.filter(function (b) { return b.status === 'confirmed' || b.status === 'completed'; });
      var all = live.length;
      var gmv = live.reduce(function (s, b) { return s + b.total; }, 0);
      var rev = gmv * (CONFIG.guestFeeRate + CONFIG.hostFeeRate) / (1 + CONFIG.guestFeeRate);
      return '<div class="kpis"><div><small>' + t('adm_live_listings') + '</small><b>' + Store.publicListings().length + '</b></div><div><small>' + t('adm_bookings') + '</small><b>' + all + '</b></div><div><small>' + t('adm_gmv') + '</small><b>' + U.money(gmv) + '</b></div><div><small>' + t('adm_revenue') + '</small><b>' + U.money(rev) + '</b></div></div>' +
        '<h2 class="h3">' + t('adm_todo') + '</h2><div class="todo">' +
        '<a href="#/admin/listings">🕵️ ' + t('adm_todo_listings', { n: pending.length }) + '</a><a href="#/admin/disputes">⚖️ ' + t('adm_todo_disputes', { n: A.disputes.filter(function (d) { return d.status === 'open'; }).length }) + '</a>' +
        '<a href="#/admin/reviews">🚩 ' + t('adm_todo_reviews', { n: A.flagged.filter(function (f) { return f.status === 'pending'; }).length }) + '</a><a href="#/admin/fraud">🛡️ ' + t('adm_todo_fraud', { n: A.fraud.filter(function (f) { return f.status === 'open'; }).length }) + '</a></div>' +
        '<h2 class="h3">' + t('adm_by_country') + '</h2>' + byCountry();
    },
    listings: function (A, pending) {
      var checks = ['chk_identity', 'chk_address', 'chk_photos', 'chk_price', 'chk_law', 'chk_content'];
      return '<p class="muted">' + t('adm_listings_desc') + '</p>' + (pending.length ? pending.map(function (l) {
        return '<div class="mod-card"><span class="trip-img" style="' + U.bg(l) + '"></span><div class="grow"><b>' + esc(tr(l.title)) + '</b><div class="muted small">' + esc(U.place(l)) + ' · ' + t('host') + ' : ' + esc(U.hostName(l)) + ' · ' + U.money(l.price) + ' ' + t('per_night') + '</div>' +
          (l.flags ? '<div class="small error">⚠ ' + t('adm_flag_photos') + '</div>' : '') +
          '<div class="checks">' + checks.map(function (c) { return '<label><input type="checkbox"> ' + t(c) + '</label>'; }).join('') + '</div></div>' +
          '<div class="col-actions"><button class="btn primary small" data-approve="' + l.id + '">' + t('approve') + '</button><button class="btn danger small" data-reject="' + l.id + '">' + t('reject') + '</button></div></div>';
      }).join('') : '<p class="muted">' + t('adm_none_pending') + '</p>');
    },
    users: function (A) {
      var users = Store.accounts().filter(function (a) { return a.status !== 'deleted'; });
      if (!users.length) return '<p class="muted">' + t('nothing_here') + '</p>';
      return '<div class="table-wrap"><table class="table"><thead><tr><th>' + t('name') + '</th><th>' + t('role') + '</th><th>' + t('email') + '</th><th>' + t('member_since_short') + '</th><th>' + t('identity') + '</th><th>' + t('status') + '</th><th></th></tr></thead><tbody>' + users.map(function (u) {
        var isHost = Store.allListings().some(function (l) { return l.hostId === u.id; });
        var idCell = u.idStatus === 'verified' ? '✔' : '<button class="btn ghost small" data-verify="' + u.id + '">' + t('verify') + '</button>' + (u.idStatus === 'pending' ? ' <span class="status st-pending">' + t('status_pending') + '</span>' : '');
        return '<tr><td>' + U.avatar(u.name, 28) + ' ' + esc(u.name) + '</td><td>' + t(isHost ? 'role_host' : 'role_guest') + '</td><td>' + esc(u.email || u.phone) + '</td><td>' + u.since + '</td><td>' + idCell + '</td><td><span class="status st-' + (u.status === 'active' ? 'upcoming' : 'cancelled') + '">' + t('ustatus_' + u.status) + '</span></td><td>' + (u.id === Store.myId() ? '' : '<button class="btn ghost small" data-suspend="' + u.id + '">' + t(u.status === 'active' ? 'suspend' : 'reactivate') + '</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    },
    payments: function () {
      var rows = Store.root.bookings.map(function (b) { return { id: b.id, who: b.guestName, l: b.listingId, d: b.createdAt, total: b.total, status: b.status, method: b.payMethod }; });
      if (!rows.length) return '<p class="muted">' + t('nothing_here') + '</p>';
      return '<div class="table-wrap"><table class="table"><thead><tr><th>' + t('reference') + '</th><th>' + t('guest') + '</th><th>' + t('listing') + '</th><th>' + t('amount') + '</th><th>' + t('adm_commission') + '</th><th>' + t('method') + '</th><th>' + t('status') + '</th></tr></thead><tbody>' + rows.map(function (r) {
        return '<tr><td>' + r.id.toUpperCase() + '</td><td>' + esc(r.who) + '</td><td>' + lname(r.l) + '</td><td>' + U.money(r.total) + '</td><td>' + U.money(r.total * (CONFIG.guestFeeRate + CONFIG.hostFeeRate) / (1 + CONFIG.guestFeeRate)) + '</td><td>' + t('pay_' + r.method) + '</td><td><span class="status st-' + r.status + '">' + t('status_' + r.status) + '</span></td></tr>';
      }).join('') + '</tbody></table></div>';
    },
    disputes: function (A) {
      return '<p class="muted">' + t('adm_disputes_desc') + '</p>' + (A.disputes.length ? '' : '<p class="muted">' + t('nothing_here') + '</p>') + A.disputes.map(function (d) {
        return '<div class="mod-card"><div class="grow"><b>' + d.id + ' · ' + t(d.reason) + '</b><div class="muted small">' + lname(d.listingId) + ' · ' + t('guest') + ' : ' + esc(d.guest) + ' · ' + t('host') + ' : ' + esc(d.host) + ' · ' + U.money(d.amount) + '</div><span class="status st-' + (d.status === 'open' ? 'pending' : 'completed') + '">' + t('dstatus_' + d.status) + '</span></div>' +
          (d.status === 'open' ? '<div class="col-actions"><button class="btn primary small" data-dres="' + d.id + '" data-r="refund">' + t('refund_guest') + '</button><button class="btn outline small" data-dres="' + d.id + '" data-r="host">' + t('pay_host_damage') + '</button><button class="btn ghost small" data-dres="' + d.id + '" data-r="closed">' + t('close_case') + '</button></div>' : '') + '</div>';
      }).join('');
    },
    reviews: function (A) {
      return '<p class="muted">' + t('adm_reviews_desc') + '</p>' + (A.flagged.length ? A.flagged.map(function (f) {
        return '<div class="mod-card"><div class="grow"><b>' + t(f.reason) + '</b><div class="muted small">' + lname(f.listingId) + ' · ' + esc(f.author) + (f.kind === 'listing' ? ' · ' + t('adm_listing_report') : '') + '</div>' + (f.text ? '<blockquote>' + esc(t(f.text)) + '</blockquote>' : '') + '<span class="status st-' + (f.status === 'pending' ? 'pending' : 'completed') + '">' + t('fstatus_' + f.status) + '</span></div>' +
          (f.status === 'pending' ? '<div class="col-actions"><button class="btn danger small" data-flag="' + f.id + '" data-r="removed">' + t(f.kind === 'listing' ? 'suspend_listing' : 'remove_review') + '</button><button class="btn ghost small" data-flag="' + f.id + '" data-r="kept">' + t('keep') + '</button></div>' : '') + '</div>';
      }).join('') : '<p class="muted">' + t('nothing_here') + '</p>');
    },
    fraud: function (A) {
      return '<p class="muted">' + t('adm_fraud_desc') + '</p>' + (A.fraud.length ? '' : '<p class="muted">' + t('nothing_here') + '</p>') + A.fraud.map(function (f) {
        return '<div class="mod-card"><div class="grow"><b>' + t(f.type) + '</b><div class="muted small">' + esc(f.user) + '</div><span class="status st-' + (f.status === 'open' ? 'pending' : 'completed') + '">' + t('rstatus_' + f.status) + '</span></div>' +
          (f.status === 'open' ? '<div class="col-actions"><button class="btn danger small" data-fraud="' + f.id + '" data-r="suspended">' + t('suspend_account') + '</button><button class="btn ghost small" data-fraud="' + f.id + '" data-r="dismissed">' + t('dismiss') + '</button></div>' : '') + '</div>';
      }).join('');
    },
    content: function () {
      return '<p class="muted">' + t('adm_content_desc') + '</p>' + HELP.map(function (h) { return '<div class="set-row"><div><b>' + esc(tr(h.title)) + '</b><small class="muted block">' + t('help_cat_' + h.cat) + ' · FR · EN · AR · ZH</small></div><a class="btn ghost small" href="#/aide/' + h.id + '">👁</a></div>'; }).join('') +
        '<div class="set-row"><div><b>' + t('terms') + ' · ' + t('privacy_policy') + ' · ' + t('cookie_policy') + '</b></div><a class="btn ghost small" href="#/legal/cgu">👁</a></div>';
    },
    log: function (A) {
      return A.log.length ? '<div class="table-wrap"><table class="table"><tbody>' + A.log.map(function (x) { return '<tr><td class="nowrap">' + U.date(x.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</td><td>' + esc(t(x.key, x.params)) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">' + t('adm_log_empty') + '</p>';
    }
  };

  function byCountry() {
    var c = {};
    Store.publicListings().forEach(function (l) { c[l.country] = (c[l.country] || 0) + 1; });
    if (!Object.keys(c).length) return '<p class="muted">' + t('nothing_here') + '</p>';
    var max = Math.max.apply(null, Object.keys(c).map(function (k) { return c[k]; }));
    return '<div class="hbars">' + Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).map(function (k) { return '<div><span>' + esc(tr(COUNTRIES[k])) + '</span><i><b style="width:' + c[k] / max * 100 + '%"></b></i><small>' + c[k] + '</small></div>'; }).join('') + '</div>';
  }

  function actions(e, A) {
    var b;
    if ((b = e.target.closest('[data-approve]'))) {
      var l = Store.listing(b.dataset.approve); l.status = 'approved'; Store.save();
      Store.adminLog('log_approved', { t: tr(l.title) });
      Store.notifyUser(l.hostId, 'notif_listing_approved', { title: l.title }, '#/logement/' + l.id, true);
      U.toast(t('listing_approved')); return App.render();
    }
    if ((b = e.target.closest('[data-reject]'))) {
      var lr = Store.listing(b.dataset.reject), reasons = ['rej_photos', 'rej_address', 'rej_content', 'rej_price'];
      var m = U.modal('<div class="stack">' + reasons.map(function (r, i) { return '<label class="radio-row"><input type="radio" name="r" value="' + r + '" ' + (i ? '' : 'checked') + '> ' + t(r) + '</label>'; }).join('') + '</div><div class="row-end"><button class="btn danger" data-ok>' + t('reject') + '</button></div>', { title: t('reject_reason') });
      m.el.querySelector('[data-ok]').onclick = function () {
        var r = m.el.querySelector('[name=r]:checked').value; lr.status = 'rejected'; lr.rejectReason = r; Store.save();
        Store.adminLog('log_rejected', { t: tr(lr.title), r: t(r) });
        Store.notifyUser(lr.hostId, 'notif_listing_rejected', { title: lr.title }, '#/hote/annonces', true);
        m.close(); App.render();
      };
      return;
    }
    if ((b = e.target.closest('[data-verify]'))) { var u = Store.account(b.dataset.verify); u.idStatus = 'verified'; Store.notifyUser(u.id, 'notif_id_verified', {}, '#/compte'); Store.adminLog('log_verified', { n: u.name }); Store.save(); return App.render(); }
    if ((b = e.target.closest('[data-suspend]'))) { var us = Store.account(b.dataset.suspend); us.status = us.status === 'active' ? 'suspended' : 'active'; Store.adminLog(us.status === 'active' ? 'log_reactivated' : 'log_suspended', { n: us.name }); Store.save(); return App.render(); }
    if ((b = e.target.closest('[data-dres]'))) { var d = A.disputes.find(function (x) { return x.id === b.dataset.dres; }); d.status = b.dataset.r; Store.adminLog('log_dispute', { id: d.id, r: t('dstatus_' + d.status) }); Store.save(); return App.render(); }
    if ((b = e.target.closest('[data-flag]'))) {
      var f = A.flagged.find(function (x) { return x.id === b.dataset.flag; }); f.status = b.dataset.r;
      if (f.kind === 'listing' && f.status === 'removed') { var fl = Store.listing(f.listingId); if (fl) fl.paused = true; }
      Store.adminLog('log_flag', { r: t('fstatus_' + f.status) }); Store.save(); return App.render();
    }
    if ((b = e.target.closest('[data-fraud]'))) {
      var fr = A.fraud.find(function (x) { return x.id === b.dataset.fraud; }); fr.status = b.dataset.r;
      if (fr.status === 'suspended') { var uu = Store.accounts().find(function (x) { return x.name === fr.user; }); if (uu) uu.status = 'suspended'; }
      Store.adminLog('log_fraud', { n: fr.user, r: t('rstatus_' + fr.status) }); Store.save(); return App.render();
    }
  }

  App.route('admin', view);
})();
