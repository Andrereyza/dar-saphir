/* Stockage local du prototype (dans le navigateur). Une vraie base de données le remplacera. */
(function () {
  var KEY = 'darsaphir-proto-v2';
  var defaults = {
    user: { name: 'Vous', email: '' },
    favorites: [],
    bookings: [],
    threads: {},
    userListings: [],
    prefs: { currency: 'EUR', lang: 'fr' }
  };

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return JSON.parse(JSON.stringify(defaults));
      var data = JSON.parse(raw);
      return Object.assign(JSON.parse(JSON.stringify(defaults)), data);
    } catch (e) {
      return JSON.parse(JSON.stringify(defaults));
    }
  }

  var state = load();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* stockage indisponible : on continue en mémoire */ }
  }

  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  window.Store = {
    get state() { return state; },

    allListings: function () { return state.userListings.concat(window.LISTINGS); },
    listing: function (id) { return this.allListings().find(function (l) { return l.id === id; }); },

    isFavorite: function (id) { return state.favorites.indexOf(id) !== -1; },
    toggleFavorite: function (id) {
      var i = state.favorites.indexOf(id);
      if (i === -1) state.favorites.push(id); else state.favorites.splice(i, 1);
      save();
      return i === -1;
    },

    addBooking: function (b) {
      b.id = uid('r');
      b.createdAt = new Date().toISOString();
      b.status = b.instant ? 'confirmée' : 'en attente';
      state.bookings.unshift(b);
      save();
      return b;
    },
    cancelBooking: function (id) {
      var b = state.bookings.find(function (x) { return x.id === id; });
      if (b) { b.status = 'annulée'; save(); }
    },
    bookedRangesFor: function (listingId) {
      var l = this.listing(listingId);
      var ranges = (l && l.booked ? l.booked.slice() : []);
      state.bookings.forEach(function (b) {
        if (b.listingId === listingId && b.status !== 'annulée') ranges.push([b.checkin, b.checkout]);
      });
      return ranges;
    },

    thread: function (listingId) {
      if (!state.threads[listingId]) state.threads[listingId] = [];
      return state.threads[listingId];
    },
    addMessage: function (listingId, from, text) {
      this.thread(listingId).push({ from: from, text: text, at: new Date().toISOString() });
      save();
    },

    addListing: function (l) {
      l.id = uid('u');
      l.mine = true;
      l.rating = 0;
      l.reviewsCount = 0;
      l.reviews = [];
      l.booked = [];
      state.userListings.unshift(l);
      save();
      return l;
    },
    toggleListingActive: function (id) {
      var l = state.userListings.find(function (x) { return x.id === id; });
      if (l) { l.paused = !l.paused; save(); }
    },

    setUser: function (u) { state.user = Object.assign(state.user, u); save(); },
    setPrefs: function (p) { state.prefs = Object.assign({}, state.prefs, p); save(); },
    reset: function () { state = JSON.parse(JSON.stringify(defaults)); save(); }
  };
})();
