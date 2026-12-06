/* Écrans du compte : voyages, reçus, avis, messages, notifications, profil, réglages, parrainage, aide, pages légales. */
(function () {
  var S = function () { return Store.state; };
  var esc = U.esc;

  function tripStatus(b) {
    if (b.status === 'cancelled' || b.status === 'declined' || b.status === 'pending') return b.status;
    var today = U.today();
    if (b.checkout < today || (b.kind === 'experience' && b.checkin < today)) return 'completed';
    if (b.checkin <= today) return 'ongoing';
    return 'upcoming';
  }
  window.tripStatus = tripStatus;

  /* ---------- Voyages ---------- */
  function viewTrips(main) {
    if (!S().user) { main.innerHTML = loginPrompt('nav_trips', 'trips_login'); return; }
    var groups = { upcoming: [], past: [], cancelled: [] };
    S().bookings.forEach(function (b) {
      var s = tripStatus(b);
      (s === 'cancelled' || s === 'declined' ? groups.cancelled : s === 'completed' ? groups.past : groups.upcoming).push(b);
    });
    function row(b) {
      var l = Store.listing(b.listingId); if (!l) return '';
      var s = tripStatus(b);
      return '<a class="trip" href="#/voyage/' + b.id + '"><span class="trip-img" style="' + U.bg(l) + '"></span><div><b>' + esc(tr(l.city)) + '</b><div class="muted small">' + esc(tr(l.title)) + '</div><div class="small">' + (b.kind === 'experience' ? U.date(b.checkin) : U.range(b.checkin, b.checkout)) + '</div><span class="status st-' + s + '">' + t('status_' + s) + '</span>' +
        (s === 'completed' && !b.reviewed && b.kind === 'stay' ? ' <span class="status st-pending">' + t('review_waiting') + '</span>' : '') + '</div></a>';
    }
    main.innerHTML = '<div class="page"><h1>' + t('nav_trips') + '</h1>' +
      (groups.upcoming.length ? '<h2 class="h3">' + t('upcoming_trips') + '</h2><div class="trips">' + groups.upcoming.map(row).join('') + '</div>' : '<div class="empty left"><h2>' + t('no_trips') + '</h2><p class="muted">' + t('no_trips_desc') + '</p><a class="btn primary" href="#/">' + t('start_searching') + '</a></div>') +
      (groups.past.length ? '<h2 class="h3">' + t('past_trips') + '</h2><div class="trips">' + groups.past.map(row).join('') + '</div>' : '') +
      (groups.cancelled.length ? '<h2 class="h3">' + t('cancelled_trips') + '</h2><div class="trips">' + groups.cancelled.map(row).join('') + '</div>' : '') +
      '<p class="muted small">' + t('trips_help') + ' <a class="link" href="#/aide">' + t('help_center') + '</a></p></div>';
  }

  function viewTrip(main, parts) {
    var b = Store.booking(parts[1]);
    if (!b || !S().user || b.guestId !== Store.myId()) return App.go('#/voyages');
    var man = (Store.listing(b.listingId) || {}).manual || {}, np = '<span class="muted">' + t('not_provided') + '</span>';
    var l = Store.listing(b.listingId), s = tripStatus(b), exp = b.kind === 'experience';
    var hostName = exp ? '' : U.hostName(l);
    var info = exp ? '' :
      '<section class="sec"><h2 class="h3">' + t('checkin_info') + '</h2>' +
      (s === 'pending' ? '<p class="muted">' + t('info_after_confirm') + '</p>' :
        '<div class="info-grid"><div><small class="muted">' + t('checkin') + '</small><b>' + U.dateLong(b.checkin) + '</b><span>' + t('from_h', { h: l.rules.checkin }) + '</span></div><div><small class="muted">' + t('checkout') + '</small><b>' + U.dateLong(b.checkout) + '</b><span>' + t('before_h', { h: l.rules.checkout }) + '</span></div>' +
        '<div><small class="muted">' + t('address') + '</small><b>' + (l.address ? esc(l.address) : np) + '</b><span>' + esc(U.place(l)) + '</span></div>' +
        '<div><small class="muted">' + t('arrival_method') + '</small><b>' + t(l.self ? 'self_checkin' : 'host_greets') + '</b><span>' + (l.self ? (man.code ? t('door_code', { c: esc(man.code) }) : np) : t('host_greets_desc')) + '</span></div>' +
        '<div><small class="muted">Wi-Fi</small><b>' + (man.wifiName ? esc(man.wifiName) : np) + '</b><span>' + (man.wifiPass ? t('password') + ' : ' + esc(man.wifiPass) : '') + '</span></div>' +
        '<div><small class="muted">' + t('house_manual') + '</small><b>' + t('house_rules') + '</b><span>' + (man.notes ? esc(man.notes) : t('quiet_hours', { h: l.rules.quiet })) + '</span></div></div>' +
        '<a class="btn outline" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + l.lat + '&mlon=' + l.lng + '#map=15/' + l.lat + '/' + l.lng + '">🧭 ' + t('get_directions') + '</a>') + '</section>';

    main.innerHTML = '<div class="page trip-page"><a class="back" href="#/voyages">‹ ' + t('nav_trips') + '</a>' +
      '<div class="trip-hero" style="' + U.bg(l) + '"><div><span class="status st-' + s + '">' + t('status_' + s) + '</span><h1>' + esc(tr(l.title)) + '</h1><p>' + (exp ? U.dateLong(b.checkin) : U.range(b.checkin, b.checkout) + ' · ' + U.guestsLabel(b.guests)) + '</p></div></div>' +
      (s === 'pending' ? '<div class="note">⏳ ' + t('waiting_host', { name: esc(hostName) }) + '</div>' : '') +
      info +
      (s === 'completed' && !exp ? reviewBlock(b, l) : '') +
      '<section class="sec"><h2 class="h3">' + t('payment_info') + '</h2><div class="breakdown"><div><span>' + t('total_cost') + '</span><span>' + U.money(b.total) + '</span></div><div><span>' + t('amount_paid') + ' · ' + t('pay_' + b.payMethod) + '</span><span>' + U.money(b.paid) + '</span></div>' +
      (b.due && b.paid < b.total ? '<div><span>' + t('due_on', { d: U.date(b.due.date) }) + '</span><span>' + U.money(b.total - b.paid) + '</span></div>' : '') +
      (b.refund != null ? '<div><span>' + t('refunded') + '</span><span>' + U.money(b.refund) + '</span></div>' : '') + '</div>' +
      '<div class="row">' + (b.due && b.paid < b.total && s !== 'cancelled' ? '<button class="btn primary" data-paynow>' + t('pay_remaining') + '</button>' : '') + '<a class="btn outline" href="#/recu/' + b.id + '">🧾 ' + t('get_receipt') + '</a></div></section>' +
      '<section class="sec actions-list">' +
      (!exp ? '<button class="action" data-msg>💬 ' + t('message_host_name', { name: esc(hostName) }) + '</button>' : '') +
      (!exp ? '<a class="action" href="#/logement/' + l.id + '">🏠 ' + t('show_listing') + '</a>' : '') +
      ((s === 'upcoming' || s === 'pending') && !exp ? '<button class="action" data-modify>📅 ' + t('change_dates') + '</button>' : '') +
      ((s === 'upcoming' || s === 'pending') ? '<button class="action danger" data-cancel>✖ ' + t('cancel_booking') + '</button>' : '') +
      ((s === 'ongoing' || s === 'completed') && !exp ? '<button class="action" data-problem>⚠️ ' + t('report_problem') + '</button>' : '') +
      '<a class="action" href="#/aide">🛟 ' + t('get_help') + '</a></section></div>';

    main.addEventListener('click', function (e) {
      if (e.target.closest('[data-msg]')) { var th2 = Store.threadFor(l.id, Store.myId(), l.hostId); App.go('#/messages/' + th2.id); return; }
      if (e.target.closest('[data-problem]')) {
        var reasons = ['dispute_dirty', 'dispute_not_described', 'dispute_access'];
        var pm = U.modal('<p class="muted">' + t('report_problem_desc') + '</p><div class="stack">' + reasons.map(function (r, i) { return '<label class="radio-row"><input type="radio" name="r" value="' + r + '" ' + (i ? '' : 'checked') + '> ' + t(r) + '</label>'; }).join('') + '</div><textarea class="textarea" id="pb-txt" placeholder="' + t('details_optional') + '"></textarea><div class="row-end"><button class="btn primary" data-ok>' + t('send') + '</button></div>', { title: t('report_problem') });
        pm.el.querySelector('[data-ok]').onclick = function () {
          S().admin.disputes.unshift({ id: 'L-' + Store.uid('').slice(-5).toUpperCase(), listingId: l.id, guest: S().user.name, host: hostName, reason: pm.el.querySelector('[name=r]:checked').value, details: pm.el.querySelector('#pb-txt').value, amount: b.paid, status: 'open', at: new Date().toISOString() });
          Store.save(); pm.close(); U.toast(t('dispute_sent'));
        };
        return;
      }
      if (e.target.closest('[data-paynow]')) { U.confirm(t('pay_remaining_q', { a: U.money(b.total - b.paid) }), t('pay'), function () { b.paid = b.total; Store.save(); Store.notify('notif_payment_done', {}, '#/recu/' + b.id); U.toast(t('payment_done')); App.render(); }); return; }
      if (e.target.closest('[data-cancel]')) {
        var r = exp ? { ratio: 1, amount: b.paid } : Pricing.refund(b, l);
        U.confirm(t('cancel_q') + '<br><br><b>' + t('refund_amount', { a: U.money(r.amount) }) + '</b><br><small class="muted">' + (exp ? '' : t('policy_' + l.policy + '_desc')) + '</small>', t('cancel_booking'), function () {
          b.status = 'cancelled'; b.refund = r.amount; Store.save();
          Store.notify('notif_cancelled', { a: U.money(r.amount) }, '#/voyage/' + b.id);
          if (b.hostId) Store.notifyUser(b.hostId, 'notif_booking_cancelled_host', { name: S().user.name, title: l.title }, '#/hote/reservations', true);
          U.toast(t('booking_cancelled')); App.render();
        }, true);
        return;
      }
      if (e.target.closest('[data-modify]')) {
        var booked = Store.bookedRanges(l).filter(function (rg) { return !(rg[0] === b.checkin && rg[1] === b.checkout); });
        datesModal({ ci: b.checkin, co: b.checkout, minNights: l.minN, isNightBooked: function (d) { return booked.some(function (rg) { return d >= rg[0] && d < rg[1]; }); }, onApply: function (a, c) {
          if (!a || !c) return;
          var q2 = Pricing.quote(l, a, c, (b.guests.adults || 1) + (b.guests.children || 0)), diff = q2.total - b.total;
          U.confirm(t('modify_q', { d: U.range(a, c) }) + '<br><b>' + (diff >= 0 ? t('extra_to_pay', { a: U.money(diff) }) : t('refund_amount', { a: U.money(-diff) })) + '</b>', t('confirm'), function () {
            b.checkin = a; b.checkout = c; b.quote = q2; b.total = q2.total; b.paid = Math.max(b.paid, 0) + (diff > 0 ? diff : 0); if (diff < 0) b.paid = q2.total;
            Store.save(); Store.notify('notif_modified', { title: l.title }, '#/voyage/' + b.id); U.toast(t('trip_updated')); App.render();
          });
        } });
        return;
      }
      var star = e.target.closest('[data-star]');
      if (star) { var grp = star.parentNode; grp.dataset.v = star.dataset.star; grp.querySelectorAll('[data-star]').forEach(function (x) { x.classList.toggle('on', +x.dataset.star <= +star.dataset.star); }); return; }
      if (e.target.closest('[data-send-review]')) {
        var vals = {}; main.querySelectorAll('.stars-input').forEach(function (g) { vals[g.dataset.k] = +g.dataset.v || 0; });
        var txt = main.querySelector('#rev-text').value.trim();
        if (!vals.overall || txt.length < 10) { U.toast(t('review_incomplete')); return; }
        S().reviewsWritten[b.id] = { ratings: vals, text: txt, private: main.querySelector('#rev-private').value.trim(), at: new Date().toISOString() };
        b.reviewed = true;
        /* L'avis réel est ajouté à l'annonce et met à jour ses notes. */
        l.reviewList.unshift({ name: S().user.name, date: new Date().toISOString().slice(0, 7), rating: vals.overall, text: txt });
        var n = l.reviewList.length;
        l.rating = l.reviewList.reduce(function (sum, x) { return sum + x.rating; }, 0) / n;
        ['clean', 'accuracy', 'checkin', 'comm', 'location', 'value'].forEach(function (k) { l.sub[k] = ((l.sub[k] || 0) * (n - 1) + (vals[k] || vals.overall)) / n; });
        l.reviews = n;
        Store.save();
        if (l.hostId) Store.notifyUser(l.hostId, 'notif_new_review', { name: S().user.name, title: l.title }, '#/logement/' + l.id, true);
        Store.notify('notif_review_sent', {}, '#/voyage/' + b.id);
        U.toast(t('review_thanks')); App.render();
      }
    });
  }

  function reviewBlock(b, l) {
    if (b.reviewed) { var r = S().reviewsWritten[b.id]; return '<section class="sec"><h2 class="h3">' + t('your_review') + '</h2>' + (r ? '<div class="stars">' + '★'.repeat(r.ratings.overall) + '</div><p>' + esc(r.text) + '</p>' : '') + '<p class="muted small">' + t('review_publish_note') + '</p></section>'; }
    var deadline = Store.addDays(b.checkout, 14);
    function stars(k, label) { return '<div class="star-line"><span>' + label + '</span><div class="stars-input" data-k="' + k + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-star="' + n + '" aria-label="' + n + '">★</button>'; }).join('') + '</div></div>'; }
    return '<section class="sec review-form"><h2 class="h3">' + t('leave_review', { name: esc(U.hostName(l)) }) + '</h2><p class="muted small">' + t('review_deadline', { d: U.date(deadline) }) + '</p>' +
      stars('overall', '<b>' + t('overall') + '</b>') + ['clean', 'accuracy', 'checkin', 'comm', 'location', 'value'].map(function (k) { return stars(k, t('sub_' + k)); }).join('') +
      '<label class="field"><span>' + t('public_review') + '</span><textarea class="textarea" id="rev-text" placeholder="' + t('public_review_ph') + '"></textarea></label>' +
      '<label class="field"><span>' + t('private_note') + '</span><textarea class="textarea" id="rev-private" placeholder="' + t('private_note_ph') + '"></textarea></label>' +
      '<button class="btn primary" data-send-review>' + t('publish_review') + '</button><p class="muted small">' + t('review_publish_note') + '</p></section>';
  }

  /* Reçu imprimable. */
  function viewReceipt(main, parts) {
    var b = Store.booking(parts[1]); if (!b) return App.go('#/voyages');
    var l = Store.listing(b.listingId), q2 = b.quote;
    main.innerHTML = '<div class="page receipt"><div class="row-between noprint"><a class="back" href="#/voyage/' + b.id + '">‹ ' + t('back') + '</a><button class="btn outline" onclick="window.print()">🖨 ' + t('print_pdf') + '</button></div>' +
      '<div class="receipt-box"><div class="row-between"><div class="logo"><img src="icons/icon.svg" width="28" alt=""><span>' + CONFIG.brand + '</span></div><small class="muted">' + t('receipt_no', { n: b.id.toUpperCase() }) + '</small></div>' +
      '<h1>' + t('receipt') + '</h1><p class="muted">' + t('issued_on', { d: U.dateLong(b.createdAt.slice(0, 10)) }) + '</p>' +
      '<h3>' + esc(tr(l.title)) + '</h3><p>' + esc(tr(l.city)) + ' · ' + (b.kind === 'experience' ? U.dateLong(b.checkin) : U.range(b.checkin, b.checkout) + ' · ' + U.guestsLabel(b.guests)) + '</p>' +
      (q2 ? breakdown(q2, l) : '<div class="breakdown"><div class="total"><span>' + t('total') + '</span><span>' + U.money(b.total) + '</span></div></div>') +
      '<div class="breakdown"><div><span>' + t('amount_paid') + ' (' + t('pay_' + b.payMethod) + ')</span><span>' + U.money(b.paid) + '</span></div>' + (b.refund != null ? '<div><span>' + t('refunded') + '</span><span>−' + U.money(b.refund) + '</span></div>' : '') + '</div>' +
      '<p class="muted small">' + t('receipt_note') + '</p></div></div>';
  }

  /* ---------- Messages ---------- */
  function msgText(m) {
    if (!m.key) return esc(m.text);
    var p = Object.assign({}, m.params || {});
    if (p.dates) { var d = p.dates.split('|'); p.dates = U.range(d[0], d[1]); }
    return esc(t(m.key, p));
  }

  function viewInbox(main, parts) {
    if (!S().user) { main.innerHTML = loginPrompt('nav_messages', 'messages_login'); return; }
    var role = S().mode === 'host' ? 'host' : 'guest';
    var threads = Store.threadsFor(role);
    if (parts[1]) return viewChat(main, parts[1]);
    main.innerHTML = '<div class="page"><h1>' + t('nav_messages') + '</h1>' + (threads.length ? '<div class="inbox">' + threads.map(function (th) {
      var l = Store.listing(th.listingId), last = th.messages[th.messages.length - 1];
      var nm = Store.threadName(th);
      return '<a class="thread' + (Store.isUnread(th) ? ' unread' : '') + '" href="#/messages/' + th.id + '">' + U.avatar(nm, 48) + '<div><div class="row-between"><b>' + esc(nm) + '</b><small class="muted">' + (last ? U.date(last.at) : '') + '</small></div><div class="muted small">' + esc(l ? tr(l.title) : '') + '</div><div class="small ellipsis">' + (last ? msgText(last) : t('no_messages_yet')) + '</div></div></a>';
    }).join('') + '</div>' : '<div class="empty left"><h2>' + t('no_messages') + '</h2><p class="muted">' + t('no_messages_desc') + '</p></div>') + '</div>';
  }

  function viewChat(main, id) {
    var th = Store.thread(id), uid = Store.myId();
    if (!th || (th.guestId !== uid && th.hostId !== uid)) return App.go('#/messages');
    Store.markRead(th);
    var l = Store.listing(th.listingId), host = th.hostId === uid, nm = Store.threadName(th);
    var hb = host && th.bookingId ? Store.hostBooking(th.bookingId) : null;
    var replies = S().savedReplies;
    main.innerHTML = '<div class="page chat-page"><a class="back" href="#/messages">‹ ' + t('nav_messages') + '</a>' +
      '<div class="chat-head">' + U.avatar(nm, 40) + '<div><b>' + esc(nm) + '</b><div class="muted small">' + esc(l ? tr(l.title) : '') + '</div></div>' + (l && !host ? '<a class="btn ghost small" href="#/logement/' + l.id + '">' + t('show_listing') + '</a>' : '') + '</div>' +
      (hb ? '<div class="note">' + t('request_from', { name: esc(hb.guestName), dates: U.range(hb.checkin, hb.checkout), n: Store.guestCount(hb) }) + (hb.status === 'pending' ? '<div class="row"><button class="btn primary small" data-hb="confirmed">' + t('accept') + '</button><button class="btn ghost small" data-hb="declined">' + t('decline') + '</button></div>' : ' · <b>' + t('status_' + hb.status) + '</b>') + '</div>' : '') +
      '<div class="chat" id="chat"></div>' +
      (host ? '<div class="chips replies">' + replies.map(function (r) { return '<button class="chip" data-reply="' + r.id + '">' + esc(r.key ? t(r.key) : r.text).slice(0, 40) + '…</button>'; }).join('') + '</div>' : '') +
      '<form class="chat-form" id="chat-form"><input class="input" name="m" placeholder="' + t('write_message') + '" autocomplete="off" required><button class="btn primary">' + t('send') + '</button></form>' +
      '<p class="muted small">🛡️ ' + t('chat_safety') + '</p></div>';
    var box = main.querySelector('#chat');
    function draw() {
      box.innerHTML = th.messages.map(function (m) {
        if (m.from === 'system') return '<div class="msg sys">' + msgText(m) + '</div>';
        return '<div class="msg ' + (m.fromId === uid ? 'me' : 'them') + '"><p>' + msgText(m) + '</p><small>' + U.time(m.at) + '</small></div>';
      }).join('') || '<p class="muted center">' + t('start_conversation') + '</p>';
      box.scrollTop = box.scrollHeight;
    }
    draw();
    var form = main.querySelector('#chat-form');
    form.onsubmit = function (e) {
      e.preventDefault(); var v = form.m.value.trim(); if (!v) return;
      /* Détection simple des coordonnées pour payer hors plateforme (modération). */
      if (/(\+?\d[\d .-]{8,}\d)|(iban)|(@\w+\.\w+)/i.test(v)) {
        U.toast(t('offplatform_warning'));
        S().admin.fraud.unshift({ id: Store.uid('r'), user: S().user.name, type: 'fraud_offplatform', status: 'open', at: new Date().toISOString() });
      }
      Store.addMessage(th.id, { from: 'me', text: v }); form.m.value = ''; draw();
      Store.notifyUser(host ? th.guestId : th.hostId, 'notif_new_message', { name: S().user.name }, '#/messages/' + th.id, !host);
    };
    main.addEventListener('click', function (e) {
      var r = e.target.closest('[data-reply]');
      if (r) { var rep = replies.find(function (x) { return x.id === r.dataset.reply; }); form.m.value = rep.key ? t(rep.key) : rep.text; form.m.focus(); }
      var a = e.target.closest('[data-hb]');
      if (a) { hostDecide(hb, a.dataset.hb); App.render(); }
    });
  }

  window.hostDecide = function (hb, status) {
    hb.status = status;
    if (status === 'declined') hb.refund = hb.paid;
    Store.save();
    var th = Store.root.threads.find(function (x) { return x.bookingId === hb.id; });
    if (th) Store.addMessage(th.id, { from: 'system', key: status === 'confirmed' ? 'sys_request_accepted' : 'sys_request_declined' });
    var l = Store.listing(hb.listingId);
    Store.notifyUser(hb.guestId, status === 'confirmed' ? 'notif_request_accepted' : 'notif_request_declined', { title: l.title }, '#/voyage/' + hb.id);
    U.toast(t(status === 'confirmed' ? 'request_accepted' : 'request_declined'));
  };

  /* ---------- Notifications ---------- */
  function viewNotifications(main) {
    if (!S().user) { main.innerHTML = loginPrompt('notifications', 'messages_login'); return; }
    var list = S().notifications;
    main.innerHTML = '<div class="page"><div class="row-between"><h1>' + t('notifications') + '</h1><div class="row"><button class="btn ghost" data-read>' + t('mark_all_read') + '</button><a class="btn ghost" href="#/compte/notifications">⚙ ' + t('settings') + '</a></div></div>' +
      (list.length ? '<div class="notifs">' + list.map(function (n) {
        var p = Object.assign({}, n.params); Object.keys(p).forEach(function (k) { if (p[k] && typeof p[k] === 'object') p[k] = tr(p[k]); });
        return '<a class="notif' + (n.read ? '' : ' unread') + '" href="' + (n.link || '#/notifications') + '" data-n="' + n.id + '"><span>' + (n.host ? '🏠' : '🔔') + '</span><div><p>' + esc(t(n.key, p)) + '</p><small class="muted">' + U.date(n.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</small></div></a>';
      }).join('') + '</div>' : '<p class="muted">' + t('no_notifications') + '</p>') + '</div>';
    main.querySelector('[data-read]').onclick = function () { list.forEach(function (n) { n.read = true; }); Store.save(); App.render(); };
    main.addEventListener('click', function (e) { var a = e.target.closest('[data-n]'); if (a) { var n = list.find(function (x) { return x.id === a.dataset.n; }); n.read = true; Store.save(); } });
  }

  /* ---------- Profil (menu principal) ---------- */
  function viewProfile(main) {
    var u = S().user;
    function item(href, icon, key, extra) { return '<a class="menu-item" href="' + href + '"' + (extra || '') + '><span>' + icon + '</span>' + t(key) + '<i>›</i></a>'; }
    main.innerHTML = '<div class="page narrow"><h1>' + t('nav_profile') + '</h1>' +
      (u ? '<a class="profile-card" href="#/compte">' + U.avatar(u.name, 56) + '<div><b>' + esc(u.name) + '</b><small class="muted block">' + t('show_profile') + '</small></div><i>›</i></a>'
        : '<div class="empty left"><p class="muted">' + t('login_prompt_profile') + '</p><button class="btn primary" data-login>' + t('nav_login') + '</button></div>') +
      (u ? '<a class="promo" href="#/hote/devenir"><div><b>' + t(S().myListings.length ? 'switch_host' : 'become_host') + '</b><small class="block muted">' + t('become_host_desc') + '</small></div><span>🏡</span></a>' : '') +
      (u ? '<h2 class="h3">' + t('account_settings') + '</h2>' +
        item('#/compte/infos', '👤', 'personal_info') + item('#/compte/securite', '🔒', 'login_security') + item('#/compte/verification', '🪪', 'identity_verification') +
        item('#/compte/paiements', '💳', 'payments_payouts') + item('#/compte/notifications', '🔔', 'notifications') + item('#/compte/confidentialite', '🛡️', 'privacy_sharing') : '') +
      item('#', '🌐', 'language_currency', ' data-locale') +
      (u ? '<h2 class="h3">' + t('hosting') + '</h2>' + item('#', '🔁', S().mode === 'host' ? 'switch_guest' : 'switch_host', ' data-switch') + item('#/hote/nouvelle', '➕', 'create_listing') + item('#/parrainage', '🎁', 'referral') : '') +
      '<h2 class="h3">' + t('support') + '</h2>' + item('#/aide', '🛟', 'help_center') + item('#/aide/contact', '☎️', 'contact_support') + item('#', '🤖', 'ai_assistant', ' data-assistant') +
      '<h2 class="h3">' + t('legal') + '</h2>' + item('#/legal/cgu', '📄', 'terms') + item('#/legal/confidentialite', '📄', 'privacy_policy') + item('#/legal/cookies', '🍪', 'cookie_policy') +
      '<h2 class="h3">' + t('demo') + '</h2>' + item('#/admin', '🛠️', 'admin_space') +
      (Store.accounts().length ? '<button class="menu-item" data-switch-acc><span>👥</span>' + t('switch_account') + '<i>›</i></button>' : '') +
      '<button class="menu-item" data-reset><span>↺</span>' + t('reset_demo') + '<i></i></button>' +
      (u ? '<button class="menu-item" data-logout><span>⎋</span>' + t('logout') + '<i></i></button>' : '') +
      '<p class="muted small center">' + CONFIG.brand + ' · ' + t('demo_version') + '</p></div>';
    main.addEventListener('click', function (e) {
      if (e.target.closest('[data-login]')) U.loginModal();
      if (e.target.closest('[data-switch-acc]')) { U.loginModal(); return; }
      if (e.target.closest('[data-logout]')) { Store.logout(); U.toast(t('logged_out')); App.go('#/'); }
      if (e.target.closest('[data-reset]')) U.confirm(t('reset_q'), t('reset_demo'), function () { var lang = S().prefs.lang; Store.reset(); Store.setPrefs({ lang: lang }); U.toast(t('demo_reset_done')); App.go('#/'); }, true);
      if (e.target.closest('[data-assistant]')) { e.preventDefault(); Assistant.open(); }
    });
  }

  /* ---------- Compte ---------- */
  function viewAccount(main, parts) {
    var u = S().user; if (!u) { main.innerHTML = loginPrompt('nav_profile', 'messages_login'); return; }
    var sub = parts[1] || 'public';
    var back = '<a class="back" href="#/profil">‹ ' + t('nav_profile') + '</a>';
    var html = '';
    if (sub === 'public') {
      html = '<div class="pub-profile"><div class="host-id">' + U.avatar(u.name, 96) + '<b>' + esc(u.name) + '</b><small>' + t('member_since', { y: u.since }) + '</small>' + (u.idStatus === 'verified' ? '<small>✔ ' + t('identity_verified') + '</small>' : '') + '</div>' +
        '<div><h2 class="h3">' + t('about_me') + '</h2><p>' + (u.bio ? esc(u.bio) : '<span class="muted">' + t('bio_empty') + '</span>') + '</p><p>🗣 ' + t('speaks', { langs: (u.langs || []).map(function (x) { return (CONFIG.languages.find(function (c) { return c.id === x; }) || {}).label || x; }).join(', ') }) + '</p><a class="btn outline" href="#/compte/infos">' + t('edit_profile') + '</a>' +
        '<h2 class="h3">' + t('reviews_about_you') + '</h2><p class="muted">' + t('no_reviews_yet') + '</p></div></div>';
    } else if (sub === 'infos') {
      html = '<h1>' + t('personal_info') + '</h1><form class="stack form-narrow" id="f"><label class="field"><span>' + t('first_name') + '</span><input name="name" value="' + esc(u.name) + '" required></label>' +
        '<label class="field"><span>' + t('email') + '</span><input name="email" type="email" value="' + esc(u.email) + '"></label><label class="field"><span>' + t('phone') + '</span><input name="phone" type="tel" value="' + esc(u.phone) + '"></label>' +
        '<label class="field"><span>' + t('about_me') + '</span><textarea class="textarea" name="bio" maxlength="400">' + esc(u.bio) + '</textarea></label>' +
        '<fieldset class="field"><span>' + t('languages_spoken') + '</span><div class="chips">' + CONFIG.languages.map(function (l) { return '<label class="chip"><input type="checkbox" name="langs" value="' + l.id + '" ' + ((u.langs || []).indexOf(l.id) !== -1 ? 'checked' : '') + '> ' + l.label + '</label>'; }).join('') + '</div></fieldset>' +
        '<button class="btn primary">' + t('save') + '</button></form>';
    } else if (sub === 'securite') {
      html = '<h1>' + t('login_security') + '</h1><div class="form-narrow"><div class="set-row"><div><b>' + t('password') + '</b><small class="muted block">' + t('password_demo') + '</small></div><button class="btn outline" data-pw>' + t('update') + '</button></div>' +
        '<label class="switch-row"><span><b>' + t('two_factor') + '</b><small class="muted block">' + t('two_factor_desc') + '</small></span><input type="checkbox" data-2fa ' + (u.twoFA ? 'checked' : '') + '></label>' +
        '<div class="set-row"><div><b>' + t('devices') + '</b><small class="muted block">' + t('this_device') + '</small></div></div>' +
        '<div class="set-row"><div><b>' + t('deactivate_account') + '</b><small class="muted block">' + t('deactivate_desc') + '</small></div><button class="btn danger" data-deact>' + t('deactivate') + '</button></div></div>';
    } else if (sub === 'verification') {
      var stx = u.idStatus;
      html = '<h1>' + t('identity_verification') + '</h1><div class="form-narrow"><p>' + t('id_why') + '</p>' +
        (stx === 'verified' ? '<div class="note ok">✔ ' + t('id_verified_done') + '</div>' : stx === 'pending' ? '<div class="note">⏳ ' + t('id_pending') + '</div>' :
          '<ol class="steps"><li>' + t('id_step1') + '</li><li>' + t('id_step2') + '</li><li>' + t('id_step3') + '</li></ol><label class="field"><span>' + t('id_upload') + '</span><input type="file" accept="image/*" data-idfile></label><p class="muted small">' + t('id_privacy') + '</p><button class="btn primary" data-idsend>' + t('submit') + '</button>') + '</div>';
    } else if (sub === 'paiements') {
      var pays = S().bookings.filter(function (b) { return b.paid; });
      html = '<h1>' + t('payments_payouts') + '</h1><div class="form-narrow"><h2 class="h3">' + t('payment_methods') + '</h2><div class="set-row"><div><b>💳 Visa •••• 4242</b><small class="muted block">' + t('expires', { d: '12/29' }) + '</small></div><span class="status st-upcoming">' + t('default') + '</span></div>' +
        '<p class="muted small">' + t('accepted_methods') + ' : ' + CONFIG.paymentMethods.map(function (m) { return t('pay_' + m); }).join(', ') + '</p>' +
        '<h2 class="h3">' + t('credit_coupons') + '</h2><div class="set-row"><div><b>' + U.money(S().credit) + '</b><small class="muted block">' + t('credit_balance') + '</small></div><a class="btn outline" href="#/parrainage">' + t('earn_credit') + '</a></div>' +
        '<h2 class="h3">' + t('payment_history') + '</h2>' + (pays.length ? pays.map(function (b) { var l = Store.listing(b.listingId); return '<a class="set-row" href="#/recu/' + b.id + '"><div><b>' + esc(tr(l.title)) + '</b><small class="muted block">' + U.date(b.createdAt) + ' · ' + t('pay_' + b.payMethod) + '</small></div><b>' + U.money(b.paid) + '</b></a>'; }).join('') : '<p class="muted">' + t('no_payments') + '</p>') +
        '<h2 class="h3">' + t('payouts') + '</h2><p class="muted">' + t('payouts_host_note') + ' <a class="link" href="#/hote/revenus">' + t('nav_earnings') + '</a></p></div>';
    } else if (sub === 'notifications') {
      var n = S().prefs.notif;
      html = '<h1>' + t('notifications') + '</h1><div class="form-narrow"><p class="muted">' + t('notif_settings_desc') + '</p>' +
        [['email', 'notif_email'], ['sms', 'notif_sms'], ['push', 'notif_push']].map(function (x) { return '<label class="switch-row"><span>' + t(x[1]) + '</span><input type="checkbox" data-notif="' + x[0] + '" ' + (n[x[0]] ? 'checked' : '') + '></label>'; }).join('') + '</div>';
    } else if (sub === 'confidentialite') {
      html = '<h1>' + t('privacy_sharing') + '</h1><div class="form-narrow"><div class="set-row"><div><b>' + t('download_data') + '</b><small class="muted block">' + t('download_data_desc') + '</small></div><button class="btn outline" data-export>' + t('download') + '</button></div>' +
        '<div class="set-row"><div><b>' + t('cookie_prefs') + '</b><small class="muted block">' + t('cookie_current', { v: t(S().cookie === 'all' ? 'cookie_all' : 'cookie_essential') }) + '</small></div><button class="btn outline" data-cookie>' + t('change') + '</button></div>' +
        '<div class="set-row"><div><b>' + t('delete_account') + '</b><small class="muted block">' + t('delete_account_desc') + '</small></div><button class="btn danger" data-delacc>' + t('delete') + '</button></div></div>';
    }
    main.innerHTML = '<div class="page narrow">' + back + html + '</div>';

    var f = main.querySelector('#f');
    if (f) f.onsubmit = function (e) { e.preventDefault(); Store.setUser({ name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), bio: f.bio.value.trim(), langs: Array.prototype.map.call(f.querySelectorAll('[name=langs]:checked'), function (x) { return x.value; }) }); U.toast(t('saved')); App.go('#/compte'); };
    main.addEventListener('change', function (e) {
      if (e.target.matches('[data-2fa]')) { Store.setUser({ twoFA: e.target.checked }); U.toast(t(e.target.checked ? 'two_factor_on' : 'two_factor_off')); }
      if (e.target.matches('[data-notif]')) { S().prefs.notif[e.target.dataset.notif] = e.target.checked; Store.save(); U.toast(t('saved')); }
    });
    main.addEventListener('click', function (e) {
      if (e.target.closest('[data-pw]')) U.toast(t('password_demo'));
      if (e.target.closest('[data-deact]') || e.target.closest('[data-delacc]')) U.confirm(t('delete_account_q'), t('confirm'), function () { Store.deleteAccount(); U.toast(t('account_closed')); App.go('#/'); }, true);
      if (e.target.closest('[data-idsend]')) { var file = main.querySelector('[data-idfile]'); if (!file.files.length) { U.toast(t('id_choose_file')); return; } Store.setUser({ idStatus: 'pending' }); Store.notify('notif_id_pending', {}, '#/compte/verification'); App.render(); }
      if (e.target.closest('[data-export]')) {
        var blob = new Blob([JSON.stringify({ user: u, bookings: S().bookings, wishlists: S().wishlists }, null, 2)], { type: 'application/json' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mes-donnees.json'; a.click();
      }
      if (e.target.closest('[data-cookie]')) { S().cookie = null; Store.save(); U.cookieBanner(); }
    });
  }

  /* ---------- Parrainage ---------- */
  function viewReferral(main) {
    if (!S().user) { main.innerHTML = loginPrompt('referral', 'messages_login'); return; }
    var code = S().referralCode;
    main.innerHTML = '<div class="page narrow"><a class="back" href="#/profil">‹ ' + t('nav_profile') + '</a><div class="hero-card"><div class="big">🎁</div><h1>' + t('referral_title', { a: U.money(CONFIG.referralCredit) }) + '</h1><p>' + t('referral_desc', { a: U.money(CONFIG.referralCredit) }) + '</p>' +
      '<div class="code-box"><b>' + code + '</b><button class="btn primary" data-copy>' + t('copy_link') + '</button></div><p class="muted small">' + t('credit_balance') + ' : <b>' + U.money(S().credit) + '</b></p>' +
      '</div></div>';
    main.querySelector('[data-copy]').onclick = function () { try { navigator.clipboard.writeText(location.origin + location.pathname + '#/?ref=' + code); } catch (e) { /* indisponible */ } U.toast(t('link_copied')); };
  }

  /* ---------- Centre d'aide ---------- */
  function viewHelp(main, parts) {
    if (parts[1] === 'contact') return viewContact(main);
    if (parts[1]) {
      var a = HELP.find(function (h) { return h.id === parts[1]; }); if (!a) return App.go('#/aide');
      main.innerHTML = '<div class="page narrow"><a class="back" href="#/aide">‹ ' + t('help_center') + '</a><h1>' + esc(tr(a.title)) + '</h1><p class="desc">' + esc(tr(a.body)) + '</p><div class="note"><b>' + t('was_helpful') + '</b><div class="row"><button class="btn outline small" data-yes>👍 ' + t('yes') + '</button><a class="btn ghost small" href="#/aide/contact">👎 ' + t('no_contact') + '</a></div></div></div>';
      main.querySelector('[data-yes]').onclick = function () { U.toast(t('thanks_feedback')); };
      return;
    }
    var cats = ['guest', 'host', 'payment', 'safety'];
    main.innerHTML = '<div class="page"><div class="help-hero"><h1>' + t('help_hi', { name: S().user ? esc(S().user.name) : '' }) + '</h1><input class="input lg" id="hs" placeholder="' + t('help_search_ph') + '"><div class="row"><button class="btn primary" data-ai>🤖 ' + t('ask_assistant') + '</button><a class="btn outline" href="#/aide/contact">☎️ ' + t('contact_support') + '</a></div></div>' +
      '<div class="note danger-note">🚨 ' + t('emergency_line') + '</div>' +
      '<div id="hl">' + cats.map(function (c) { var arts = HELP.filter(function (h) { return h.cat === c; }); return '<h2 class="h3">' + t('help_cat_' + c) + '</h2><div class="help-list">' + arts.map(function (h) { return '<a class="help-item" href="#/aide/' + h.id + '">' + esc(tr(h.title)) + '<i>›</i></a>'; }).join('') + '</div>'; }).join('') + '</div>' +
      (S().tickets.length ? '<h2 class="h3">' + t('your_requests') + '</h2>' + S().tickets.map(function (tk) { return '<div class="set-row"><div><b>#' + tk.id.toUpperCase() + ' · ' + esc(tk.subject) + '</b><small class="muted block">' + U.date(tk.at) + ' · ' + t('channel_' + tk.channel) + '</small></div><span class="status st-' + (tk.status === 'open' ? 'pending' : 'completed') + '">' + t('ticket_' + tk.status) + '</span></div>'; }).join('') : '') + '</div>';
    main.querySelector('[data-ai]').onclick = function () { Assistant.open(); };
    main.querySelector('#hs').oninput = function (e) {
      var v = U.norm(e.target.value);
      main.querySelectorAll('.help-item').forEach(function (a) { a.style.display = !v || U.norm(a.textContent).indexOf(v) !== -1 ? '' : 'none'; });
    };
  }

  function viewContact(main) {
    main.innerHTML = '<div class="page narrow"><a class="back" href="#/aide">‹ ' + t('help_center') + '</a><h1>' + t('contact_support') + '</h1><p class="muted">' + t('contact_desc') + '</p>' +
      '<div class="channels"><div><b>💬 ' + t('channel_chat') + '</b><small>' + t('delay_chat') + '</small></div><div><b>✉️ ' + t('channel_email') + '</b><small>' + t('delay_email') + '</small></div><div><b>📞 ' + t('channel_phone') + '</b><small>' + t('delay_phone') + '</small></div></div>' +
      '<form class="stack" id="tf"><label class="field"><span>' + t('topic') + '</span><select class="select" name="topic">' + ['topic_booking', 'topic_payment', 'topic_listing', 'topic_account', 'topic_safety', 'topic_other'].map(function (k) { return '<option value="' + k + '">' + t(k) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>' + t('channel') + '</span><select class="select" name="channel"><option value="chat">' + t('channel_chat') + '</option><option value="email">' + t('channel_email') + '</option><option value="phone">' + t('channel_phone') + '</option></select></label>' +
      '<label class="field"><span>' + t('describe_issue') + '</span><textarea class="textarea" name="body" required minlength="10"></textarea></label><button class="btn primary">' + t('send') + '</button></form></div>';
    main.querySelector('#tf').onsubmit = function (e) {
      e.preventDefault();
      U.requireLogin(function () {
        var f = e.target, tk = { id: Store.uid('t').slice(-6), subject: t(f.topic.value), channel: f.channel.value, body: f.body.value, status: 'open', at: new Date().toISOString() };
        S().tickets.unshift(tk); Store.save();
        Store.notify('notif_ticket', { n: tk.id.toUpperCase() }, '#/aide');
        U.toast(t('ticket_sent')); App.go('#/aide');
      });
    };
  }

  /* ---------- Pages légales (modèles à faire valider par un juriste) ---------- */
  function viewLegal(main, parts) {
    var page = parts[1] || 'cgu';
    var keys = { cgu: ['terms', 'legal_cgu'], confidentialite: ['privacy_policy', 'legal_privacy'], cookies: ['cookie_policy', 'legal_cookies'] }[page] || ['terms', 'legal_cgu'];
    main.innerHTML = '<div class="page narrow legal"><a class="back" href="#/profil">‹ ' + t('nav_profile') + '</a><h1>' + t(keys[0]) + '</h1><div class="note small">' + t('legal_draft_note') + '</div>' +
      [1, 2, 3, 4].map(function (i) { return '<h2 class="h3">' + t(keys[1] + '_h' + i) + '</h2><p>' + t(keys[1] + '_p' + i, { brand: CONFIG.brand }) + '</p>'; }).join('') + '</div>';
  }

  App.route('voyages', viewTrips);
  App.route('voyage', viewTrip);
  App.route('recu', viewReceipt);
  App.route('messages', viewInbox);
  App.route('notifications', viewNotifications);
  App.route('profil', viewProfile);
  App.route('compte', viewAccount);
  App.route('parrainage', viewReferral);
  App.route('aide', viewHelp);
  App.route('legal', viewLegal);
})();
