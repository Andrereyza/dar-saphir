/* Assistant IA (maquette) : comprend des demandes simples en français, anglais, arabe et chinois, et répond dans la langue de l'interface.
   Dans la vraie application, ce module sera relié à un modèle de langage via une API, avec accès aux annonces, aux réservations
   de l'utilisateur et au centre d'aide, et passera la main à un conseiller humain quand c'est nécessaire. */
(function () {
  var S = function () { return Store.state; };
  var esc = U.esc;
  var history = [];
  var panel;

  var INTENTS = {
    emergency: ['urgence', 'urgent', 'danger', 'police', 'emergency', 'unsafe', 'طوارئ', 'خطر', 'عاجل', '紧急', '危险', '报警'],
    human: ['conseiller', 'humain', 'agent', 'quelqu\'un', 'personne reelle', 'service client', 'human', 'real person', 'support', 'representative', 'موظف', 'شخص حقيقي', 'خدمة العملاء', '客服', '人工', '真人'],
    cancel: ['annul', 'cancel', 'إلغاء', 'الغاء', 'ألغي', '取消'],
    refund: ['rembours', 'refund', 'money back', 'استرداد', 'استرجاع', '退款'],
    payment: ['payment', 'paying', 'pay with', 'how to pay', 'paiement', 'payer', 'carte', 'paypal', 'alipay', 'wechat', 'plusieurs fois', 'installment', 'دفع', 'بطاقة', '支付', '付款', '支付宝', '微信', '分期'],
    checkin: ['arrivee', 'arriver', 'cle', 'check-in', 'checkin', 'code', 'wifi', 'wi-fi', 'adresse', 'arrival', 'key', 'address', 'وصول', 'مفتاح', 'عنوان', '入住', '钥匙', '地址', '密码'],
    host: ['hote', 'heberger', 'publier', 'mon logement', 'louer mon', 'annonce', 'versement', 'host', 'list my', 'listing', 'payout', 'مضيف', 'أعلن', 'اعلان', 'إعلان', 'سكني', '房东', '发布', '出租我的', '收款'],
    trips: ['ma reservation', 'mes reservations', 'mon voyage', 'mes voyages', 'my booking', 'my trip', 'my reservation', 'حجزي', 'رحلتي', 'حجوزاتي', '我的预订', '我的行程'],
    thanks: ['merci', 'thanks', 'thank you', 'شكرا', 'شكرًا', '谢谢'],
    greeting: ['bonjour', 'salut', 'bonsoir', 'hello', 'hi', 'hey', 'مرحبا', 'السلام', 'أهلا', '你好', '您好'],
    search: ['cherche', 'trouve', 'logement', 'villa', 'appartement', 'maison', 'chalet', 'riad', 'sejour', 'louer', 'dormir', 'nuit', 'find', 'looking', 'search', 'stay', 'apartment', 'house', 'place', 'room', 'أبحث', 'ابحث', 'شقة', 'فيلا', 'منزل', 'سكن', 'إقامة', '找', '搜索', '公寓', '别墅', '房子', '住宿', '民宿', '房间']
  };
  var FEATURES = {
    pool: ['piscine', 'pool', 'مسبح', '泳池', '游泳'],
    beach: ['mer', 'plage', 'beach', 'sea', 'ocean', 'بحر', 'شاطئ', '海', '沙滩'],
    mountain: ['montagne', 'ski', 'neige', 'mountain', 'snow', 'جبل', 'ثلج', '山', '滑雪'],
    desert: ['desert', 'dune', 'صحراء', '沙漠'],
    city: ['ville', 'centre', 'city', 'downtown', 'مدينة', '城市', '市中心'],
    luxe: ['luxe', 'luxury', 'prestige', 'haut de gamme', 'فاخر', 'فخم', '豪华', '奢华'],
    cheap: ['pas cher', 'petit prix', 'budget', 'cheap', 'affordable', 'رخيص', '便宜', '实惠'],
    pets: ['chien', 'chat', 'animal', 'dog', 'cat', 'pet', 'كلب', 'قطة', 'حيوان', '狗', '猫', '宠物']
  };

  function normalize(s) {
    return U.norm(s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[’']/g, '\'');
  }
  function has(text, words) { return words.some(function (w) { return text.indexOf(U.norm(w)) !== -1; }); }

  function findDestination(text) {
    var found = null;
    Store.publicListings().forEach(function (l) {
      [l.city, l.countryName].forEach(function (o) {
        Object.keys(o).forEach(function (k) { var v = U.norm(o[k]); if (v.length > 1 && text.indexOf(v) !== -1 && (!found || v.length > found.len)) found = { q: o.fr, len: v.length }; });
      });
    });
    return found && found.q;
  }

  function understand(raw) {
    var text = normalize(raw);
    var dest = findDestination(text);
    var m = text.match(/(\d+)\s*(personnes|personne|pers|adultes|voyageurs|people|persons|guests|adults|اشخاص|أشخاص|شخص|افراد|أفراد|人|位)/);
    var guests = m ? +m[1] : 0;
    var feats = Object.keys(FEATURES).filter(function (f) { return has(text, FEATURES[f]); });
    var order = ['emergency', 'human', 'refund', 'cancel', 'payment', 'checkin', 'trips', 'host', 'thanks'];
    for (var i = 0; i < order.length; i++) if (has(text, INTENTS[order[i]])) return { intent: order[i], dest: dest, guests: guests, feats: feats };
    if (dest || feats.length || guests || has(text, INTENTS.search)) return { intent: 'search', dest: dest, guests: guests, feats: feats };
    if (has(text, INTENTS.greeting)) return { intent: 'greeting' };
    return { intent: 'fallback' };
  }

  function search(u) {
    var q = { dest: u.dest || '', adults: u.guests || '' };
    var cat = { pool: 'pool', beach: 'beach', mountain: 'mountain', desert: 'desert', city: 'city', luxe: 'luxe' };
    var catF = u.feats.find(function (f) { return cat[f]; });
    if (catF) q.cat = cat[catF];
    if (u.feats.indexOf('pets') !== -1) q.pets = 1;
    var list = filterListings(q);
    if (u.feats.indexOf('cheap') !== -1) list.sort(function (a, b) { return a.price - b.price; });
    else list.sort(function (a, b) { return b.rating - a.rating; });
    return { q: q, list: list };
  }

  function reply(raw) {
    var u = understand(raw), html;
    switch (u.intent) {
      case 'search':
        var r = search(u);
        if (!r.list.length) { html = '<p>' + t('ai_search_none') + '</p>'; break; }
        html = '<p>' + t('ai_search_results', { n: r.list.length }) + '</p><div class="ai-cards">' + r.list.slice(0, 3).map(function (l) {
          return '<a class="ai-card" href="#/logement/' + l.id + U.qs({ adults: r.q.adults }) + '"><span style="' + U.bg(l) + '"></span><div><b>' + esc(U.title(l)) + '</b><small>' + esc(U.place(l)) + '</small><small>★ ' + U.rating(l.rating) + ' · ' + U.money(l.price) + ' ' + t('per_night') + '</small></div></a>';
        }).join('') + '</div><a class="link" href="#/recherche' + U.qs(r.q) + '">' + t('ai_see_all') + ' ›</a>';
        break;
      case 'cancel':
        var up = S().user ? S().bookings.filter(function (b) { var s = tripStatus(b); return s === 'upcoming' || s === 'pending'; }) : [];
        html = '<p>' + t('ai_cancel') + '</p>' + (up.length ? '<p>' + t('ai_your_next_trip') + '</p><a class="link" href="#/voyage/' + up[0].id + '">' + esc(tr(Store.listing(up[0].listingId).title)) + ' ›</a>' : '');
        break;
      case 'refund': html = '<p>' + t('ai_refund') + '</p><a class="link" href="#/aide/h3">' + t('learn_more') + ' ›</a>'; break;
      case 'payment': html = '<p>' + t('ai_payment', { methods: CONFIG.paymentMethods.map(function (p) { return t('pay_' + p); }).join(', ') }) + '</p>'; break;
      case 'checkin': html = '<p>' + t('ai_checkin') + '</p><a class="link" href="#/voyages">' + t('nav_trips') + ' ›</a>'; break;
      case 'host': html = '<p>' + t('ai_host') + '</p><a class="link" href="#/hote/devenir">' + t('become_host') + ' ›</a>'; break;
      case 'trips':
        var n = S().user ? S().bookings.length : 0;
        html = '<p>' + (S().user ? t('ai_trips', { n: n }) : t('ai_login_needed')) + '</p><a class="link" href="#/voyages">' + t('nav_trips') + ' ›</a>';
        break;
      case 'human': html = humanHandoff(); break;
      case 'emergency': html = '<p><b>' + t('ai_emergency') + '</b></p>' + humanHandoff(true); break;
      case 'thanks': html = '<p>' + t('ai_thanks') + '</p>'; break;
      case 'greeting': html = '<p>' + t('ai_greeting', { name: S().user ? esc(S().user.name) : '' }) + '</p>'; break;
      default: html = '<p>' + t('ai_fallback') + '</p>';
    }
    return html;
  }

  function humanHandoff(urgent) {
    if (!S().user) return '<p>' + t('ai_human_login') + '</p><button class="btn primary small" data-ai-login>' + t('nav_login') + '</button>';
    var tk = { id: Store.uid('t').slice(-6), subject: t(urgent ? 'topic_safety' : 'ai_ticket_subject'), channel: 'chat', body: history.filter(function (h) { return h.from === 'me'; }).map(function (h) { return h.text; }).join('\n'), status: 'open', at: new Date().toISOString() };
    S().tickets.unshift(tk); Store.save();
    Store.notify('notif_ticket', { n: tk.id.toUpperCase() }, '#/aide');
    return '<p>' + t('ai_human', { n: tk.id.toUpperCase() }) + '</p>';
  }

  function draw() {
    var box = panel.querySelector('.ai-msgs');
    box.innerHTML = history.map(function (h) { return '<div class="ai-msg ' + h.from + '">' + (h.from === 'me' ? '<p>' + esc(h.text) + '</p>' : h.html) + '</div>'; }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function send(text) {
    text = text.trim(); if (!text) return;
    history.push({ from: 'me', text: text });
    history.push({ from: 'bot', html: '<p class="typing"><i></i><i></i><i></i></p>' });
    draw();
    setTimeout(function () { history.pop(); history.push({ from: 'bot', html: reply(text) }); draw(); }, 700);
  }

  window.Assistant = {
    mount: function () {
      var b = document.createElement('button');
      b.className = 'ai-fab'; b.id = 'ai-fab'; b.type = 'button';
      b.innerHTML = '✨<span></span>';
      b.onclick = function () { Assistant.toggle(); };
      document.body.appendChild(b);
      panel = document.createElement('section');
      panel.className = 'ai-panel'; panel.id = 'ai-panel'; panel.setAttribute('aria-label', 'AI');
      document.body.appendChild(panel);
      Assistant.label();
      window.addEventListener('hashchange', function () { Assistant.label(); });
    },
    label: function () {
      document.querySelector('#ai-fab span').textContent = t('ai_fab');
      document.querySelector('#ai-fab').setAttribute('aria-label', t('ai_assistant'));
    },
    open: function () {
      panel.innerHTML = '<header><div><b>✨ ' + t('ai_assistant') + '</b><small>' + t('ai_demo_badge') + '</small></div><button class="icon-btn" data-ai-close aria-label="' + t('close') + '">✕</button></header>' +
        '<div class="ai-msgs" aria-live="polite"></div>' +
        '<div class="chips ai-chips">' + ['ai_chip_search', 'ai_chip_cancel', 'ai_chip_pay', 'ai_chip_host', 'ai_chip_human'].map(function (k) { return '<button class="chip" data-ai-chip="' + k + '">' + t(k) + '</button>'; }).join('') + '</div>' +
        '<form class="ai-form"><input class="input" name="q" placeholder="' + t('ai_placeholder') + '" autocomplete="off"><button class="btn primary" aria-label="' + t('send') + '">➤</button></form>';
      if (!history.length) history.push({ from: 'bot', html: '<p>' + t('ai_welcome', { brand: CONFIG.brand }) + '</p>' });
      panel.classList.add('open');
      draw();
      var form = panel.querySelector('form');
      form.onsubmit = function (e) { e.preventDefault(); send(form.q.value); form.q.value = ''; };
      panel.onclick = function (e) {
        if (e.target.closest('[data-ai-close]')) Assistant.close();
        var c = e.target.closest('[data-ai-chip]'); if (c) send(t(c.dataset.aiChip + '_q'));
        if (e.target.closest('[data-ai-login]')) U.loginModal(function () { App.render(); });
        if (e.target.closest('a[href^="#"]') && window.innerWidth < 760) Assistant.close();
      };
      setTimeout(function () { form.q.focus(); }, 50);
    },
    close: function () { panel.classList.remove('open'); },
    toggle: function () { if (panel.classList.contains('open')) Assistant.close(); else Assistant.open(); }
  };
})();
