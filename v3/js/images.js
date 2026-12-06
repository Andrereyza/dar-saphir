/* Photos des logements.
   Aucune image fictive : seules les photos envoyées par les hôtes s'affichent.
   Tant qu'un logement n'a pas de photo, un emplacement neutre « photo à venir » est montré.

   Stockage : les photos sont rangées dans la base de données du navigateur (IndexedDB), qui accepte
   des centaines de Mo, et non plus dans le petit espace de 5 Mo utilisé pour le reste des données.
   Une annonce garde seulement une référence « idb:<identifiant> » vers chaque photo.
   Les anciennes photos enregistrées directement (data:…) restent lisibles. */
(function () {
  var PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">' +
    '<rect width="800" height="600" fill="#eceff1"/>' +
    '<g fill="none" stroke="#b6bec5" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M300 330 L400 250 L500 330"/><path d="M325 312 V400 H475 V312"/><path d="M380 400 V350 H420 V400"/></g></svg>'
  ).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');

  /* Qualité des photos enregistrées : plus grand côté et compression JPEG. */
  var MAX_SIDE = 1600, QUALITY = 0.82;

  var DB_NAME = 'darsaphir-photos', STORE = 'photos';
  var cache = {};        /* identifiant -> adresse affichable (blob: ou data:) */
  var dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      if (!window.indexedDB) return resolve(null);
      try {
        var req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return dbPromise;
  }
  function tx(db, mode) { return db.transaction(STORE, mode).objectStore(STORE); }
  function done(req) { return new Promise(function (res, rej) { req.onsuccess = function () { res(req.result); }; req.onerror = function () { rej(req.error); }; }); }

  /* Réduit une image choisie par l'utilisateur. Renvoie un Blob JPEG. */
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var rd = new FileReader();
      rd.onerror = reject;
      rd.onload = function () {
        var img = new Image();
        img.onerror = reject;
        img.onload = function () {
          var k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          if (c.toBlob) c.toBlob(function (b) { b ? resolve(b) : reject(new Error('toBlob')); }, 'image/jpeg', QUALITY);
          else resolve(c.toDataURL('image/jpeg', QUALITY));
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }

  window.PhotoStore = {
    /* Charge toutes les photos en mémoire au démarrage (avant le premier affichage). */
    init: function () {
      return openDb().then(function (db) {
        if (!db) return;
        return new Promise(function (resolve) {
          var req = tx(db, 'readonly').openCursor();
          req.onsuccess = function () {
            var cur = req.result;
            if (!cur) return resolve();
            var v = cur.value;
            cache[cur.key] = (v instanceof Blob) ? URL.createObjectURL(v) : v;
            cur.continue();
          };
          req.onerror = function () { resolve(); };
        });
      }).catch(function () { /* base indisponible : on continue sans */ });
    },
    /* Enregistre une photo choisie par l'utilisateur. Renvoie une référence « idb:… » (ou, à défaut de base, l'image elle-même). */
    add: function (file) {
      return shrink(file).then(function (blob) {
        return openDb().then(function (db) {
          if (!db) return typeof blob === 'string' ? blob : new Promise(function (r) { var fr = new FileReader(); fr.onload = function () { r(fr.result); }; fr.readAsDataURL(blob); });
          var id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
          return done(tx(db, 'readwrite').put(blob, id)).then(function () {
            cache[id] = (blob instanceof Blob) ? URL.createObjectURL(blob) : blob;
            return 'idb:' + id;
          });
        });
      });
    },
    remove: function (ref) {
      if (typeof ref !== 'string' || ref.indexOf('idb:') !== 0) return;
      var id = ref.slice(4);
      if (cache[id] && cache[id].indexOf('blob:') === 0) URL.revokeObjectURL(cache[id]);
      delete cache[id];
      openDb().then(function (db) { if (db) tx(db, 'readwrite').delete(id); });
    },
    /* Supprime les photos qui ne sont plus utilisées par aucune annonce ni aucun brouillon. */
    cleanup: function (usedRefs) {
      var keep = {};
      usedRefs.forEach(function (r) { if (typeof r === 'string' && r.indexOf('idb:') === 0) keep[r.slice(4)] = 1; });
      Object.keys(cache).forEach(function (id) { if (!keep[id]) PhotoStore.remove('idb:' + id); });
    },
    clear: function () {
      Object.keys(cache).forEach(function (id) { if (cache[id].indexOf('blob:') === 0) URL.revokeObjectURL(cache[id]); });
      cache = {};
      return openDb().then(function (db) { if (db) return done(tx(db, 'readwrite').clear()); }).catch(function () {});
    },
    count: function () { return Object.keys(cache).length; }
  };

  window.Img = {
    types: ['ext', 'salon', 'chambre', 'piscine', 'terrasse'],
    placeholder: PLACEHOLDER,
    /* Adresse affichable d'une photo (référence « idb:… » ou image directe). */
    src: function (ref) {
      if (typeof ref !== 'string') return PLACEHOLDER;
      if (ref.indexOf('idb:') === 0) return cache[ref.slice(4)] || PLACEHOLDER;
      return ref;
    },
    /* Photo n° i du logement (dans l'ordre choisi par l'hôte), ou l'emplacement neutre. */
    url: function (l, type) {
      var i = Math.max(0, this.types.indexOf(type || 'ext'));
      if (l && l.photos && l.photos.length) return this.src(l.photos[i] || l.photos[0]);
      return PLACEHOLDER;
    },
    hasPhotos: function (l) { return !!(l && l.photos && l.photos.length); },
    style: function (l, type) { return 'background:#eceff1 url(' + this.url(l, type) + ') center/cover no-repeat'; }
  };
})();
