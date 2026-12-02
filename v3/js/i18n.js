/* Traductions : chaque langue a son fichier dans js/lang/ (fr, en, ar, zh).
   t('cle', {param}) renvoie le texte dans la langue choisie ; tr({fr, en, ar, zh}) choisit la bonne version d'un contenu. */
(function () {
  var I18N = window.I18N = {
    dicts: {},
    lang: 'fr',
    missing: {},
    set: function (lang) {
      var def = CONFIG.languages.find(function (l) { return l.id === lang; }) || CONFIG.languages[0];
      this.lang = def.id;
      document.documentElement.lang = def.id;
      document.documentElement.dir = def.dir;
    },
    locale: function () { return (CONFIG.languages.find(function (l) { return l.id === I18N.lang; }) || CONFIG.languages[0]).locale; },
    t: function (key, p) {
      var v = (this.dicts[this.lang] || {})[key];
      if (v == null) { v = (this.dicts.fr || {})[key]; if (this.lang !== 'fr' || v == null) this.missing[this.lang + ':' + key] = true; }
      if (v == null) return key;
      if (typeof v === 'function') return v(p || {});
      return p ? v.replace(/\{(\w+)\}/g, function (m, k) { return p[k] != null ? p[k] : m; }) : v;
    },
    tr: function (o) {
      if (o == null) return '';
      if (typeof o === 'string') return o;
      return o[this.lang] || o.fr || o.en || '';
    }
  };
  window.t = function (k, p) { return I18N.t(k, p); };
  window.tr = function (o) { return I18N.tr(o); };
})();
