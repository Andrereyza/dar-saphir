/* Photos des logements.
   Aucune image fictive : seules les photos envoyées par les hôtes s'affichent.
   Tant qu'un logement n'a pas de photo, un emplacement neutre « photo à venir » est montré. */
(function () {
  var PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">' +
    '<rect width="800" height="600" fill="#eceff1"/>' +
    '<g fill="none" stroke="#b6bec5" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M300 330 L400 250 L500 330"/><path d="M325 312 V400 H475 V312"/><path d="M380 400 V350 H420 V400"/></g></svg>'
  ).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');

  window.Img = {
    types: ['ext', 'salon', 'chambre', 'piscine', 'terrasse'],
    placeholder: PLACEHOLDER,
    /* Photo n° i du logement (dans l'ordre choisi par l'hôte), ou l'emplacement neutre. */
    url: function (l, type) {
      var i = Math.max(0, this.types.indexOf(type || 'ext'));
      if (l && l.photos && l.photos.length) return l.photos[i] || l.photos[0];
      return PLACEHOLDER;
    },
    hasPhotos: function (l) { return !!(l && l.photos && l.photos.length); },
    style: function (l, type) { return 'background:#eceff1 url(' + this.url(l, type) + ') center/cover no-repeat'; }
  };
})();
