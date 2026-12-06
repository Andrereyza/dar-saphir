/* Stockage de la maquette (dans le navigateur) et calcul des prix.
   Le site démarre VIDE : aucun compte, aucun logement, aucune réservation.
   Plusieurs comptes peuvent coexister sur un même appareil (pour une démonstration hôte + voyageur).
   Données partagées entre les comptes : logements, réservations, conversations, administration.
   Données propres à chaque compte : favoris, notifications, demandes d'aide, crédit, versements…
   Dans la vraie application, tout cela sera sur un serveur. */
(function () {
  var KEY = 'darsaphir-plateforme-v3';
  var PRIVATE = ['wishlists', 'notifications', 'tickets', 'savedReplies', 'reviewsWritten', 'credit', 'payout', 'couponsUsed', 'referralCode', 'mode', 'draft'];

  function iso(offset) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  function accountData() {
    return { wishlists: [], notifications: [], tickets: [], savedReplies: [{ id: 'sr1', key: 'reply_checkin' }, { id: 'sr2', key: 'reply_thanks' }],
      reviewsWritten: {}, credit: 0, payout: null, couponsUsed: [], referralCode: 'DS-' + Math.random().toString(36).slice(2, 7).toUpperCase(), mode: 'guest' };
  }
  function defaults() {
    return { accounts: [], currentId: null, prefs: { lang: 'fr', currency: 'EUR', notif: { email: true, sms: false, push: true }, translate: true },
      cookie: null, listings: [], bookings: [], threads: [], admin: { log: [], flagged: [], disputes: [], fraud: [] }, visitor: accountData() };
  }

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var d = JSON.parse(raw); if (d && d.accounts) return Object.assign(defaults(), d); } } catch (e) { /* stockage indisponible */ }
    return defaults();
  }
  var root = load();
  /* En cas d'espace plein, on prévient au lieu de perdre les données sans rien dire. */
  var warned = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(root)); warned = false; }
    catch (e) { if (!warned && window.U && window.t) { warned = true; U.toast(t('storage_full')); } }
  }
  function me() { return root.accounts.find(function (a) { return a.id === root.currentId; }) || null; }
  function myId() { var a = me(); return a ? a.id : null; }
  function bag() { var a = me(); return a ? a.data : root.visitor; }

  /* Vue de l'état pour l'utilisateur connecté : les écrans lisent S().bookings, S().wishlists… sans se soucier des comptes. */
  var view = new Proxy({}, {
    get: function (t, k) {
      if (k === 'user') return me();
      if (PRIVATE.indexOf(k) !== -1) return bag()[k];
      var id = myId();
      if (k === 'myListings') return root.listings.filter(function (l) { return id && l.hostId === id; });
      if (k === 'bookings') return root.bookings.filter(function (b) { return id && b.guestId === id; });
      if (k === 'hostBookings') return root.bookings.filter(function (b) { return id && b.hostId === id && b.kind === 'stay'; });
      return root[k];
    },
    set: function (t, k, v) { if (PRIVATE.indexOf(k) !== -1) bag()[k] = v; else root[k] = v; return true; },
    deleteProperty: function (t, k) { if (PRIVATE.indexOf(k) !== -1) delete bag()[k]; else delete root[k]; return true; }
  });

  window.Store = {
    get state() { return view; },
    get root() { return root; },
    save: save,
    uid: uid,
    iso: iso,
    myId: myId,

    /* ----- Comptes ----- */
    accounts: function () { return root.accounts; },
    account: function (id) { return root.accounts.find(function (a) { return a.id === id; }); },
    accountName: function (id) { var a = this.account(id); return a ? a.name : '—'; },
    /* Connexion : retrouve le compte par e-mail ou téléphone, sinon en crée un. Renvoie { account, created }. */
    login: function (u) {
      var key = (u.email || u.phone || '').trim().toLowerCase();
      var a = key && root.accounts.find(function (x) { return (x.email || x.phone || '').toLowerCase() === key; });
      var created = false;
      if (!a) {
        a = { id: uid('u'), name: u.name || 'Alex', email: u.email || '', phone: u.phone || '', bio: '', langs: [root.prefs.lang], idStatus: 'none', twoFA: false,
          since: new Date().getFullYear(), status: 'active', data: accountData() };
        root.accounts.push(a); created = true;
        var ref = (u.ref || '').trim().toUpperCase();
        var sponsor = ref && root.accounts.find(function (x) { return x.data.referralCode === ref && x.id !== a.id; });
        if (sponsor) { a.data.credit += CONFIG.referralCredit; sponsor.data.credit += CONFIG.referralCredit; this.notifyUser(sponsor.id, 'notif_credit', { a: U.money(CONFIG.referralCredit) }, '#/compte/paiements'); a.refApplied = true; }
      }
      root.currentId = a.id; save();
      return { account: a, created: created };
    },
    switchTo: function (id) { if (this.account(id)) { root.currentId = id; save(); } },
    logout: function () { root.currentId = null; save(); },
    setUser: function (p) { Object.assign(me(), p); save(); },
    deleteAccount: function () {
      var id = myId(); if (!id) return;
      root.listings.forEach(function (l) { if (l.hostId === id) l.paused = true; });
      var a = me(); a.status = 'deleted'; a.name = a.name + ' (supprimé)'; root.currentId = null; save();
    },
    setPrefs: function (p) { root.prefs = Object.assign({}, root.prefs, p); save(); },

    /* ----- Logements ----- */
    allListings: function () { return root.listings; },
    publicListings: function () {
      return root.listings.filter(function (l) { var h = Store.account(l.hostId); return l.status === 'approved' && !l.paused && h && h.status === 'active'; });
    },
    listing: function (id) { return root.listings.find(function (l) { return l.id === id; }) || window.EXPERIENCES.find(function (e) { return e.id === id; }); },
    bookedRanges: function (l) {
      return root.bookings.filter(function (b) { return b.listingId === l.id && (b.status === 'confirmed' || b.status === 'pending'); }).map(function (b) { return [b.checkin, b.checkout]; });
    },
    isAvailable: function (l, ci, co) {
      if (!ci || !co) return true;
      for (var d = ci; d < co; d = Store.addDays(d, 1)) if (l.blocked && l.blocked[d]) return false;
      return !this.bookedRanges(l).some(function (r) { return ci < r[1] && co > r[0]; });
    },
    addDays: function (d, n) { var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); },
    addListing: function (l) {
      l.id = uid('l'); l.hostId = myId(); l.status = 'pending'; l.submittedAt = iso(0); l.createdAt = new Date().toISOString();
      l = window.buildListing(l);
      root.listings.unshift(l);
      this.notify('notif_listing_submitted', { title: l.title }, '#/hote/annonces', true);
      this.adminLog('log_submitted', { t: l.title.fr, n: me().name });
      save();
      return l;
    },
    updateListing: function (id, patch) { var l = root.listings.find(function (x) { return x.id === id; }); if (l) { Object.assign(l, patch); save(); } return l; },

    /* ----- Favoris (propres au compte) ----- */
    isFavorite: function (id) { return (bag().wishlists || []).some(function (w) { return w.items.indexOf(id) !== -1; }); },
    addToWishlist: function (wid, id) { var w = bag().wishlists.find(function (x) { return x.id === wid; }); if (w && w.items.indexOf(id) === -1) w.items.push(id); save(); },
    createWishlist: function (name, firstId) { var w = { id: uid('w'), name: name, items: firstId ? [firstId] : [] }; bag().wishlists.push(w); save(); return w; },
    removeFavorite: function (id) { bag().wishlists.forEach(function (w) { w.items = w.items.filter(function (x) { return x !== id; }); }); save(); },
    deleteWishlist: function (wid) { bag().wishlists = bag().wishlists.filter(function (w) { return w.id !== wid; }); save(); },

    /* ----- Réservations (partagées entre voyageur et hôte) ----- */
    addBooking: function (b) {
      var l = this.listing(b.listingId), u = me();
      b.id = uid('b'); b.createdAt = new Date().toISOString(); b.reviewed = false;
      b.guestId = u.id; b.guestName = u.name; b.hostId = l.hostId || null;
      root.bookings.unshift(b);
      if (b.coupon) bag().couponsUsed.push(b.coupon);
      if (b.creditUsed) bag().credit = Math.max(0, bag().credit - b.creditUsed);
      if (b.hostId) this.notifyUser(b.hostId, b.status === 'pending' ? 'notif_request' : 'notif_new_booking', { name: u.name, title: l.title }, '#/hote/reservations', true);
      save();
      return b;
    },
    booking: function (id) { return root.bookings.find(function (b) { return b.id === id; }); },
    hostBooking: function (id) { return root.bookings.find(function (b) { return b.id === id; }); },
    guestCount: function (b) { var g = b.guests || {}; return typeof g === 'number' ? g : (g.adults || 0) + (g.children || 0); },

    /* ----- Conversations (partagées) ----- */
    threadFor: function (listingId, guestId, hostId) {
      var t = root.threads.find(function (x) { return x.listingId === listingId && x.guestId === guestId; });
      if (!t) { t = { id: uid('t'), listingId: listingId, guestId: guestId, hostId: hostId, messages: [] }; root.threads.unshift(t); save(); }
      return t;
    },
    thread: function (id) { return root.threads.find(function (t) { return t.id === id; }); },
    threadsFor: function (role) { var id = myId(); return root.threads.filter(function (t) { return id && (role === 'host' ? t.hostId === id : t.guestId === id); }); },
    threadName: function (t) { return this.accountName(t.guestId === myId() ? t.hostId : t.guestId); },
    isUnread: function (t) { return t.unreadFor === myId(); },
    markRead: function (t) { if (t.unreadFor === myId()) { t.unreadFor = null; save(); } },
    addMessage: function (tid, msg) {
      var t = this.thread(tid), id = myId();
      msg.at = msg.at || new Date().toISOString();
      if (msg.from !== 'system') { msg.fromId = id; t.unreadFor = t.guestId === id ? t.hostId : t.guestId; }
      t.messages.push(msg); save();
      return msg;
    },

    /* ----- Notifications ----- */
    notify: function (key, params, link, host) { var id = myId(); if (id) this.notifyUser(id, key, params, link, host); },
    notifyUser: function (userId, key, params, link, host) {
      var a = this.account(userId); if (!a) return;
      a.data.notifications.unshift({ id: uid('n'), key: key, params: params || {}, at: new Date().toISOString(), read: false, link: link || '', host: !!host }); save();
    },
    unreadCount: function () { return (bag().notifications || []).filter(function (n) { return !n.read; }).length; },

    /* ----- Administration ----- */
    adminLog: function (key, params) { root.admin.log.unshift({ key: key, params: params || {}, at: new Date().toISOString() }); save(); },

    /* Efface tout (comptes, logements, réservations…), sauf la langue et la devise choisies. */
    reset: function () { var p = root.prefs; root = defaults(); root.prefs = p; save(); if (window.PhotoStore) PhotoStore.clear(); }
  };

  /* ----- Calcul des prix ----- */
  window.Pricing = {
    nightPrice: function (l, d) {
      if (l.prices && l.prices[d]) return l.prices[d];
      var day = new Date(d + 'T12:00:00').getDay();
      return (day === 5 || day === 6) ? l.weekendPrice : l.price;
    },
    quote: function (l, ci, co, guests, opts) {
      opts = opts || {};
      var nights = 0, subtotal = 0;
      for (var d = ci; d < co; d = Store.addDays(d, 1)) { nights++; subtotal += this.nightPrice(l, d); }
      var discountRate = nights >= 28 ? l.monthlyDiscount : nights >= 7 ? l.weeklyDiscount : 0;
      var discount = Math.round(subtotal * discountRate);
      var extra = Math.max(0, (guests || 1) - Math.max(1, l.guests - 2)) * (l.extraGuest || 0) * nights;
      var lodging = subtotal - discount + extra;
      var cleaning = l.cleaning || 0;
      var fee = Math.round((lodging + cleaning) * CONFIG.guestFeeRate);
      var taxes = Math.round(lodging * (l.taxRate || 0));
      var couponRate = opts.coupon ? (CONFIG.coupons[opts.coupon] || 0) : 0;
      var couponAmount = Math.round(lodging * couponRate);
      var total = lodging + cleaning + fee + taxes - couponAmount;
      var credit = Math.min(opts.credit || 0, total);
      total -= credit;
      return { nights: nights, subtotal: subtotal, avg: nights ? Math.round(subtotal / nights) : 0, discount: discount, discountRate: discountRate, extra: extra,
        cleaning: cleaning, fee: fee, taxes: taxes, coupon: couponAmount, credit: credit, total: total,
        payout: Math.round((lodging + cleaning) * (1 - CONFIG.hostFeeRate)) };
    },
    refundRatio: function (policy, checkin) {
      var days = Math.floor((new Date(checkin + 'T12:00:00') - new Date()) / 86400000);
      var steps = CONFIG.policies[policy] || CONFIG.policies.moderate;
      for (var i = 0; i < steps.length; i++) if (days >= steps[i][0]) return steps[i][1];
      return 0;
    },
    refund: function (b, l) {
      var ratio = this.refundRatio(l.policy, b.checkin);
      var q = b.quote || { fee: 0, total: b.total };
      var amount = ratio === 1 ? b.paid : Math.max(0, Math.round((b.paid - (q.fee || 0)) * ratio));
      return { ratio: ratio, amount: amount };
    }
  };
})();
