/* Référentiels de la plateforme. AUCUNE donnée fictive : pas de logement, d'hôte ni d'avis inventés.
   Les logements sont créés par les hôtes depuis l'espace hôte. Prix enregistrés en euros. */
(function () {
  function L(fr, en, ar, zh) { return { fr: fr, en: en, ar: ar, zh: zh }; }

  window.CATEGORIES = [
    { id: 'all', icon: '✦' }, { id: 'beach', icon: '🏖️' }, { id: 'pool', icon: '🏊' },
    { id: 'city', icon: '🏙️' }, { id: 'countryside', icon: '🌾' }, { id: 'mountain', icon: '⛰️' }, { id: 'ski', icon: '⛷️' },
    { id: 'desert', icon: '🏜️' }, { id: 'tropical', icon: '🌴' }, { id: 'heritage', icon: '🏛️' }, { id: 'cabins', icon: '🛖' },
    { id: 'luxe', icon: '💎' }, { id: 'rooms', icon: '🛏️' }
  ];

  window.AMENITIES = {
    wifi: '📶', kitchen: '🍳', washer: '🧺', ac: '❄️', heating: '🔥', pool: '🏊', hottub: '🛁', parking: '🅿️',
    workspace: '💻', tv: '📺', gym: '🏋️', bbq: '🍖', fireplace: '🪵', seaview: '🌊', garden: '🌿', breakfast: '🥐',
    crib: '👶', ev: '🔌', hammam: '♨️', concierge: '🛎️', smoke_alarm: '🚨', co_alarm: '⚠️', first_aid: '🩹', extinguisher: '🧯'
  };
  window.SAFETY = ['smoke_alarm', 'co_alarm', 'first_aid', 'extinguisher'];

  /* Tous les pays (codes ISO 3166). Les noms sont fournis par le navigateur dans chaque langue. */
  var CODES = ('AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ ' +
    'DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP ' +
    'KE KG KH KI KM KN KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP ' +
    'NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR ' +
    'TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW').split(' ');
  var LOCALES = { fr: 'fr', en: 'en', ar: 'ar', zh: 'zh-CN' };
  window.COUNTRIES = {};
  CODES.forEach(function (c) {
    var o = {};
    Object.keys(LOCALES).forEach(function (lg) {
      try { o[lg] = new Intl.DisplayNames([LOCALES[lg]], { type: 'region' }).of(c); } catch (e) { o[lg] = c; }
    });
    window.COUNTRIES[c] = o;
  });

  /* Complète une annonce créée par un hôte : valeurs par défaut, règles, notes. */
  window.buildListing = function (r) {
    r.countryName = window.COUNTRIES[r.country] || L(r.country, r.country, r.country, r.country);
    r.weekendPrice = r.weekendPrice || r.price;
    r.extraGuest = r.extraGuest != null ? r.extraGuest : 0;
    r.weeklyDiscount = r.weeklyDiscount != null ? r.weeklyDiscount : 0;
    r.monthlyDiscount = r.monthlyDiscount != null ? r.monthlyDiscount : 0;
    r.taxRate = r.taxRate != null ? r.taxRate : 0;
    r.minN = r.minN || 1;
    r.maxN = r.maxN || 60;
    r.rules = r.rules || { checkin: '15:00', checkout: '11:00', smoking: false, parties: false, pets: false, quiet: '22:00' };
    r.rating = r.rating || 0;
    r.reviews = r.reviews || 0;
    r.reviewList = r.reviewList || [];
    r.sub = r.sub || { clean: 0, accuracy: 0, checkin: 0, comm: 0, location: 0, value: 0 };
    r.booked = r.booked || [];
    r.blocked = r.blocked || {};
    r.prices = r.prices || {};
    r.cohosts = r.cohosts || [];
    r.manual = r.manual || { wifiName: '', wifiPass: '', code: '', notes: '' };
    r.views = r.views || 0;
    r.fav = false;
    return r;
  };

  /* Expériences : aucune pour le moment (pas de contenu inventé). */
  window.EXPERIENCES = [];

  /* Centre d'aide : contenu de la plateforme (pas des données fictives). */
  window.HELP = [
    { id: 'h1', cat: 'guest', title: L('Comment annuler une réservation ?', 'How do I cancel a booking?', 'كيف ألغي حجزًا؟', '如何取消预订？'), body: L('Ouvrez Voyages, choisissez la réservation puis « Annuler ». Le montant remboursé dépend de la politique d’annulation affichée sur l’annonce et rappelée avant la confirmation.', 'Open Trips, choose the booking, then “Cancel”. The refund depends on the cancellation policy shown on the listing and before you confirm.', 'افتح الرحلات، اختر الحجز ثم «إلغاء». يعتمد المبلغ المسترد على سياسة الإلغاء المعروضة في الإعلان وقبل التأكيد.', '打开“行程”，选择预订，然后点击“取消”。退款金额取决于房源页面及确认前显示的取消政策。') },
    { id: 'h2', cat: 'payment', title: L('Quels moyens de paiement sont acceptés ?', 'Which payment methods are accepted?', 'ما وسائل الدفع المقبولة؟', '接受哪些支付方式？'), body: L('Carte bancaire, PayPal, Apple Pay, Google Pay, Alipay, WeChat Pay et paiement en plusieurs fois selon le pays. Vous pouvez aussi payer une partie maintenant et le reste plus tard.', 'Cards, PayPal, Apple Pay, Google Pay, Alipay, WeChat Pay and instalments depending on your country. You can also pay part now and the rest later.', 'البطاقة البنكية وباي بال وآبل باي وغوغل باي وأليباي ووي تشات باي والدفع بالتقسيط حسب البلد. يمكنك أيضًا دفع جزء الآن والباقي لاحقًا.', '银行卡、PayPal、Apple Pay、Google Pay、支付宝、微信支付，部分国家支持分期付款。也可以先付一部分，其余稍后支付。') },
    { id: 'h3', cat: 'payment', title: L('Quand serai-je remboursé ?', 'When will I get my refund?', 'متى سأسترد أموالي؟', '何时能收到退款？'), body: L('Le remboursement est lancé dès l’annulation. Il apparaît sous 5 à 10 jours ouvrés selon votre banque ou votre moyen de paiement.', 'Refunds are issued as soon as you cancel. They appear within 5 to 10 business days depending on your bank or payment method.', 'يبدأ الاسترداد فور الإلغاء ويظهر خلال 5 إلى 10 أيام عمل حسب البنك أو وسيلة الدفع.', '取消后立即退款，根据银行或支付方式，5至10个工作日内到账。') },
    { id: 'h4', cat: 'guest', title: L('Comment contacter mon hôte ?', 'How do I contact my host?', 'كيف أتواصل مع مضيفي؟', '如何联系房东？'), body: L('Depuis l’annonce ou votre réservation, touchez « Contacter l’hôte ». Gardez vos échanges et vos paiements sur la plateforme : c’est ce qui vous protège.', 'From the listing or your booking, tap “Contact host”. Keep messages and payments on the platform: that is what protects you.', 'من الإعلان أو حجزك، اضغط «تواصل مع المضيف». احتفظ بالرسائل والمدفوعات على المنصة لأن ذلك يحميك.', '在房源或预订页面点击“联系房东”。请在平台内沟通和付款，这样才能保障您的权益。') },
    { id: 'h5', cat: 'host', title: L('Comment publier mon logement ?', 'How do I list my place?', 'كيف أنشر سكني؟', '如何发布我的房源？'), body: L('Passez en mode hôte puis « Créer une annonce ». Comptez une dizaine de minutes. Chaque annonce est vérifiée par notre équipe sous 48 heures avant d’être publiée.', 'Switch to hosting, then “Create a listing”. It takes about ten minutes. Every listing is reviewed by our team within 48 hours before going live.', 'انتقل إلى وضع المضيف ثم «إنشاء إعلان». يستغرق ذلك نحو عشر دقائق. يراجع فريقنا كل إعلان خلال 48 ساعة قبل نشره.', '切换到房东模式，点击“创建房源”，大约需要十分钟。每个房源在上线前都会在48小时内由我们的团队审核。') },
    { id: 'h6', cat: 'host', title: L('Quand vais-je recevoir mes versements ?', 'When do I get paid?', 'متى أستلم أرباحي؟', '我什么时候能收到款项？'), body: L('Le versement est envoyé 24 heures après l’arrivée du voyageur, sur le mode de versement choisi dans votre espace hôte.', 'Payouts are sent 24 hours after the guest checks in, to the payout method set in your hosting space.', 'يُرسل المبلغ بعد 24 ساعة من وصول الضيف، إلى وسيلة الاستلام المحددة في مساحة المضيف.', '款项将在房客入住24小时后发送到您在房东空间设置的收款方式。') },
    { id: 'h7', cat: 'safety', title: L('Que faire en cas de problème sur place ?', 'What if something goes wrong during my stay?', 'ماذا أفعل إذا واجهت مشكلة أثناء الإقامة؟', '入住期间遇到问题怎么办？'), body: L('Contactez d’abord votre hôte. Si le problème n’est pas résolu, notre ligne d’urgence est joignable 24 h/24 : nous pouvons vous reloger ou vous rembourser.', 'Contact your host first. If it isn’t solved, our emergency line is available 24/7: we can rebook or refund you.', 'تواصل أولًا مع مضيفك. إن لم تُحل المشكلة، خط الطوارئ متاح على مدار الساعة ويمكننا إعادة إسكانك أو رد أموالك.', '请先联系房东。如果问题未解决，我们的紧急热线全天候服务，可为您重新安排住宿或退款。') },
    { id: 'h8', cat: 'safety', title: L('Comment fonctionnent les avis ?', 'How do reviews work?', 'كيف تعمل التقييمات؟', '评价是如何运作的？'), body: L('Après le séjour, voyageur et hôte ont 14 jours pour s’évaluer. Les avis sont publiés quand les deux ont écrit, pour que chacun soit sincère.', 'After the stay, guest and host have 14 days to review each other. Reviews are published once both have written, so everyone stays honest.', 'بعد الإقامة، لدى الضيف والمضيف 14 يومًا لتقييم بعضهما. تُنشر التقييمات عندما يكتب الطرفان، ليبقى الجميع صادقًا.', '入住结束后，房客和房东有14天时间互评。双方都提交后才会公开评价，以确保真实。') }
  ];
})();
