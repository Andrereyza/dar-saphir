/* Données de démonstration (fictives).
   Plateforme internationale : l'Algérie est la première destination présentée (vitrine).
   Les prix sont enregistrés dans la monnaie de référence (DZD) puis affichés dans la devise choisie par le visiteur. */
window.BASE_CURRENCY = 'DZD';

/* Taux indicatifs et fictifs : combien de DZD pour 1 unité de chaque devise. En production : taux mis à jour automatiquement. */
window.CURRENCIES = {
  EUR: { label: 'Euro', symbol: '€', rate: 145 },
  USD: { label: 'Dollar américain', symbol: '$', rate: 134 },
  GBP: { label: 'Livre sterling', symbol: '£', rate: 170 },
  AED: { label: 'Dirham des Émirats', symbol: 'AED', rate: 36.5 },
  CAD: { label: 'Dollar canadien', symbol: 'CA$', rate: 98 },
  DZD: { label: 'Dinar algérien', symbol: 'DA', rate: 1 }
};

window.LANGUAGES = [
  { id: 'fr', label: 'Français', ready: true },
  { id: 'en', label: 'English', ready: true },
  { id: 'ar', label: 'العربية', ready: false },
  { id: 'es', label: 'Español', ready: false }
];

/* Destinations : l'Algérie est ouverte, les autres sont annoncées (exemples à valider avec le client). */
window.DESTINATIONS = [
  { country: 'Algérie', status: 'open', theme: 'mer', tagline: 'Du littoral au Sahara' },
  { country: 'Maroc', status: 'soon', theme: 'medina', tagline: 'Riads et palais' },
  { country: 'Tunisie', status: 'soon', theme: 'mer', tagline: 'Villas méditerranéennes' },
  { country: 'France', status: 'soon', theme: 'ville', tagline: 'Côte d’Azur et Paris' },
  { country: 'Espagne', status: 'soon', theme: 'mer', tagline: 'Andalousie et Baléares' },
  { country: 'Émirats arabes unis', status: 'soon', theme: 'desert', tagline: 'Dubaï et désert' }
];

window.CATEGORIES = [
  { id: 'tout', label: 'Toute la collection', icon: '✦' },
  { id: 'mer', label: 'Bord de mer', icon: '🌊' },
  { id: 'desert', label: 'Désert', icon: '🏜️' },
  { id: 'patrimoine', label: 'Demeures historiques', icon: '🏛️' },
  { id: 'montagne', label: 'Montagne', icon: '🌲' },
  { id: 'piscine', label: 'Piscine privée', icon: '🏊' },
  { id: 'ville', label: 'Prestige urbain', icon: '🏙️' }
];

window.AMENITIES = {
  piscine: { label: 'Piscine privée', icon: '🏊' },
  vue: { label: 'Vue mer', icon: '🌊' },
  chef: { label: 'Chef sur demande', icon: '👨‍🍳' },
  majordome: { label: 'Majordome', icon: '🛎️' },
  hammam: { label: 'Hammam', icon: '♨️' },
  spa: { label: 'Spa et jacuzzi', icon: '🛁' },
  sport: { label: 'Salle de sport', icon: '🏋️' },
  clim: { label: 'Climatisation', icon: '❄️' },
  wifi: { label: 'Wi-Fi haut débit', icon: '📶' },
  parking: { label: 'Parking sécurisé', icon: '🅿️' },
  jardin: { label: 'Jardin paysager', icon: '🌿' },
  securite: { label: 'Gardiennage 24 h/24', icon: '🛡️' },
  cheminee: { label: 'Cheminée', icon: '🪵' },
  terrasse: { label: 'Terrasse panoramique', icon: '🌅' }
};

/* Services de conciergerie proposés à la réservation (prix fictifs). */
window.SERVICES = [
  { id: 'transfert', label: 'Transfert aéroport avec chauffeur', price: 12000, per: 'séjour' },
  { id: 'chef', label: 'Dîner préparé par un chef privé', price: 25000, per: 'séjour' },
  { id: 'menage', label: 'Ménage quotidien', price: 6000, per: 'nuit' },
  { id: 'guide', label: 'Excursion avec guide privé', price: 18000, per: 'séjour' },
  { id: 'spa', label: 'Massage à domicile', price: 9000, per: 'séjour' }
];

window.PALETTES = {
  azur: { wall: '#f3ede3', floor: '#d9cbb3', accent: '#b08d57', deep: '#1f3a4d' },
  sable: { wall: '#f1e4d0', floor: '#c9a77c', accent: '#a0522d', deep: '#3b2a20' },
  ivoire: { wall: '#f6f1e8', floor: '#cdb99a', accent: '#8c6d3f', deep: '#2b2b2b' },
  cedre: { wall: '#ebe6dc', floor: '#a88e6c', accent: '#6b7f5a', deep: '#2a3a2e' },
  nuit: { wall: '#ece5da', floor: '#b8a48a', accent: '#c19a5b', deep: '#1c2440' }
};
var P = window.PALETTES;

window.LISTINGS = [
  {
    id: 'a1', title: 'Villa Azur, piscine à débordement', type: 'Villa entière', city: 'Tipaza', region: 'Algérie',
    category: ['mer', 'piscine'], theme: 'mer', palette: P.azur, lat: 36.5897, lng: 2.4475,
    price: 85000, cleaning: 8000, deposit: 150000, minNights: 3,
    guests: 10, bedrooms: 5, beds: 6, baths: 5, rating: 4.96, reviewsCount: 41,
    host: { name: 'Samia', since: 2021, superhost: true },
    amenities: ['piscine', 'vue', 'chef', 'clim', 'wifi', 'parking', 'securite', 'jardin'],
    description: 'Face à la Méditerranée et aux ruines romaines de Tipaza, une villa contemporaine de 450 m² avec piscine à débordement, cinq suites et un personnel discret à votre service.',
    booked: [['2026-12-24', '2027-01-02']],
    reviews: [
      { name: 'Karim', date: 'octobre 2026', rating: 5, text: 'Une adresse d’exception. Le service est irréprochable et la vue au coucher du soleil est inoubliable.' },
      { name: 'Claire', date: 'septembre 2026', rating: 5, text: 'Nous avons fêté un anniversaire en famille : tout était parfait, jusqu’au dîner préparé par le chef.' }
    ]
  },
  {
    id: 'a2', title: 'Palais mauresque sur les hauteurs', type: 'Demeure historique', city: 'Alger', region: 'Algérie',
    category: ['patrimoine', 'piscine'], theme: 'medina', palette: P.ivoire, lat: 36.7650, lng: 3.0330,
    price: 120000, cleaning: 12000, deposit: 250000, minNights: 2,
    guests: 12, bedrooms: 6, beds: 7, baths: 6, rating: 4.98, reviewsCount: 23,
    host: { name: 'Mourad', since: 2019, superhost: true },
    amenities: ['piscine', 'majordome', 'hammam', 'jardin', 'clim', 'wifi', 'securite', 'terrasse'],
    description: 'Une demeure ottomane du XVIIIᵉ siècle restaurée avec soin : patio à colonnes, zelliges d’origine, hammam privé et jardin d’orangers dominant la baie d’Alger.',
    booked: [],
    reviews: [{ name: 'Yasmine', date: 'novembre 2026', rating: 5, text: 'On voyage dans le temps sans renoncer au confort. Le majordome a organisé une visite privée de la Casbah.' }]
  },
  {
    id: 'a3', title: 'Penthouse face à la baie', type: 'Appartement de prestige', city: 'Alger', region: 'Algérie',
    category: ['ville'], theme: 'ville', palette: P.nuit, lat: 36.7480, lng: 3.0440,
    price: 65000, cleaning: 6000, deposit: 100000, minNights: 2,
    guests: 4, bedrooms: 2, beds: 2, baths: 2, rating: 4.9, reviewsCount: 58,
    host: { name: 'Nadia', since: 2020, superhost: true },
    amenities: ['vue', 'terrasse', 'spa', 'sport', 'clim', 'wifi', 'parking', 'securite'],
    description: 'Au dernier étage d’une résidence de standing à Hydra, un penthouse de 220 m² avec terrasse panoramique et jacuzzi. Idéal pour un séjour d’affaires haut de gamme.',
    booked: [['2026-12-10', '2026-12-14']],
    reviews: [{ name: 'Olivier', date: 'octobre 2026', rating: 5, text: 'Parfait pour un déplacement professionnel, avec une vue spectaculaire sur la baie.' }]
  },
  {
    id: 'a4', title: 'Lodge du Tassili sous les étoiles', type: 'Lodge privé', city: 'Djanet', region: 'Algérie',
    category: ['desert'], theme: 'desert', palette: P.sable, lat: 24.5550, lng: 9.4850,
    price: 70000, cleaning: 5000, deposit: 80000, minNights: 3,
    guests: 6, bedrooms: 3, beds: 3, baths: 3, rating: 4.97, reviewsCount: 19,
    host: { name: 'Amine', since: 2022, superhost: true },
    amenities: ['chef', 'majordome', 'terrasse', 'clim', 'securite'],
    description: 'Aux portes du Tassili n’Ajjer, un lodge de pierre et de toile où le silence du désert est le premier luxe. Bivouacs privés et guides touaregs sur demande.',
    booked: [],
    reviews: [{ name: 'Sophie', date: 'mars 2026', rating: 5, text: 'Le plus beau ciel étoilé de ma vie. Un accueil d’une grande élégance.' }]
  },
  {
    id: 'a5', title: 'Camp de luxe face aux dunes', type: 'Tente de prestige', city: 'Taghit', region: 'Algérie',
    category: ['desert'], theme: 'desert', palette: P.sable, lat: 30.9160, lng: -2.0300,
    price: 55000, cleaning: 4000, deposit: 60000, minNights: 2,
    guests: 2, bedrooms: 1, beds: 1, baths: 1, rating: 4.93, reviewsCount: 36,
    host: { name: 'Lakhdar', since: 2021, superhost: false },
    amenities: ['chef', 'terrasse', 'securite'],
    description: 'Une tente de prestige au pied du Grand Erg occidental, avec salle de bain privée, dîner aux chandelles et lever de soleil sur les dunes.',
    booked: [['2026-12-28', '2027-01-01']],
    reviews: [{ name: 'Inès', date: 'février 2026', rating: 5, text: 'Romantique et dépaysant. Le dîner sous les étoiles est un moment unique.' }]
  },
  {
    id: 'a6', title: 'Ksar rénové au cœur de l’oasis', type: 'Maison d’hôtes privatisée', city: 'Timimoun', region: 'Algérie',
    category: ['desert', 'patrimoine', 'piscine'], theme: 'oasis', palette: P.sable, lat: 29.2630, lng: 0.2310,
    price: 48000, cleaning: 5000, deposit: 60000, minNights: 2,
    guests: 8, bedrooms: 4, beds: 5, baths: 4, rating: 4.88, reviewsCount: 27,
    host: { name: 'Fatima', since: 2020, superhost: true },
    amenities: ['piscine', 'hammam', 'jardin', 'chef', 'clim'],
    description: 'Un ksar en terre rouge entièrement privatisé, avec patio, bassin et palmeraie. L’architecture saharienne réinventée pour un séjour hors du temps.',
    booked: [],
    reviews: [{ name: 'Hugo', date: 'janvier 2026', rating: 5, text: 'Architecture magnifique, calme absolu, cuisine délicieuse.' }]
  },
  {
    id: 'a7', title: 'Villa sur la falaise', type: 'Villa entière', city: 'Béjaïa', region: 'Algérie',
    category: ['mer', 'piscine'], theme: 'mer', palette: P.azur, lat: 36.7520, lng: 5.0840,
    price: 75000, cleaning: 7000, deposit: 120000, minNights: 3,
    guests: 8, bedrooms: 4, beds: 5, baths: 4, rating: 4.91, reviewsCount: 33,
    host: { name: 'Rachid', since: 2018, superhost: true },
    amenities: ['piscine', 'vue', 'terrasse', 'clim', 'wifi', 'parking', 'jardin'],
    description: 'Accrochée à la falaise entre le cap Carbon et le parc national de Gouraya, une villa lumineuse avec accès privé à une crique.',
    booked: [],
    reviews: [{ name: 'Lina', date: 'août 2026', rating: 5, text: 'La crique privée est un rêve. Rachid nous a recommandé les meilleures tables de la région.' }]
  },
  {
    id: 'a8', title: 'Chalet des cèdres', type: 'Chalet entier', city: 'Chréa', region: 'Algérie',
    category: ['montagne'], theme: 'montagne', palette: P.cedre, lat: 36.4250, lng: 2.8800,
    price: 42000, cleaning: 4000, deposit: 60000, minNights: 2,
    guests: 6, bedrooms: 3, beds: 4, baths: 2, rating: 4.86, reviewsCount: 45,
    host: { name: 'Youcef', since: 2019, superhost: false },
    amenities: ['cheminee', 'spa', 'jardin', 'wifi', 'parking'],
    description: 'Au milieu de la cédraie de Chréa, un chalet de bois et de pierre avec cheminée et bain nordique. À une heure d’Alger, la montagne en toute intimité.',
    booked: [],
    reviews: [{ name: 'Mehdi', date: 'janvier 2026', rating: 5, text: 'Sous la neige, c’était magique. Le bain chaud dehors, un vrai luxe.' }]
  },
  {
    id: 'a9', title: 'Demeure de maître au-dessus des gorges', type: 'Maison entière', city: 'Constantine', region: 'Algérie',
    category: ['ville', 'patrimoine'], theme: 'ville', palette: P.ivoire, lat: 36.3650, lng: 6.6147,
    price: 50000, cleaning: 5000, deposit: 80000, minNights: 2,
    guests: 6, bedrooms: 3, beds: 3, baths: 3, rating: 4.89, reviewsCount: 21,
    host: { name: 'Leïla', since: 2021, superhost: true },
    amenities: ['terrasse', 'majordome', 'clim', 'wifi', 'securite'],
    description: 'Une maison de maître restaurée avec vue sur les ponts suspendus du Rhumel. Moulures, mobilier d’époque et terrasse sur la ville des ponts.',
    booked: [],
    reviews: [{ name: 'Paul', date: 'mai 2026', rating: 5, text: 'Vue vertigineuse, décoration raffinée, accueil chaleureux.' }]
  },
  {
    id: 'a10', title: 'Riad andalou', type: 'Demeure historique', city: 'Tlemcen', region: 'Algérie',
    category: ['patrimoine'], theme: 'medina', palette: P.cedre, lat: 34.8780, lng: -1.3150,
    price: 45000, cleaning: 5000, deposit: 60000, minNights: 2,
    guests: 6, bedrooms: 3, beds: 4, baths: 3, rating: 4.92, reviewsCount: 18,
    host: { name: 'Omar', since: 2022, superhost: false },
    amenities: ['hammam', 'jardin', 'chef', 'clim', 'wifi'],
    description: 'Dans la perle du Maghreb, un riad d’inspiration andalouse avec fontaine, hammam et terrasse sur les minarets. Cuisine tlemcénienne sur demande.',
    booked: [],
    reviews: [{ name: 'Emma', date: 'avril 2026', rating: 5, text: 'Un écrin de calme et de beauté, avec un petit-déjeuner royal.' }]
  },
  {
    id: 'a11', title: 'Villa Les Andalouses', type: 'Villa entière', city: 'Oran', region: 'Algérie',
    category: ['mer', 'piscine'], theme: 'mer', palette: P.nuit, lat: 35.7460, lng: -0.8990,
    price: 90000, cleaning: 9000, deposit: 150000, minNights: 3,
    guests: 10, bedrooms: 5, beds: 6, baths: 5, rating: 4.95, reviewsCount: 29,
    host: { name: 'Sofiane', since: 2020, superhost: true },
    amenities: ['piscine', 'vue', 'spa', 'sport', 'chef', 'clim', 'wifi', 'parking', 'securite'],
    description: 'Les pieds dans l’eau sur la corniche oranaise, une villa d’architecte avec piscine chauffée, spa et accès direct à la plage.',
    booked: [['2026-12-19', '2026-12-26']],
    reviews: [{ name: 'Nassim', date: 'juillet 2026', rating: 5, text: 'Prestations d’hôtel cinq étoiles avec l’intimité d’une maison.' }]
  },
  {
    id: 'a12', title: 'Dar mozabite et sa palmeraie', type: 'Maison entière', city: 'Ghardaïa', region: 'Algérie',
    category: ['desert', 'patrimoine'], theme: 'oasis', palette: P.ivoire, lat: 32.4900, lng: 3.6730,
    price: 38000, cleaning: 4000, deposit: 50000, minNights: 2,
    guests: 5, bedrooms: 2, beds: 3, baths: 2, rating: 4.87, reviewsCount: 24,
    host: { name: 'Brahim', since: 2019, superhost: false },
    amenities: ['jardin', 'terrasse', 'clim', 'chef'],
    description: 'Dans la vallée du M’zab classée par l’UNESCO, une maison traditionnelle au cœur d’une palmeraie privée, entre architecture millénaire et confort contemporain.',
    booked: [],
    reviews: [{ name: 'Camille', date: 'mars 2026', rating: 5, text: 'Une immersion rare dans une culture fascinante, avec un confort parfait.' }]
  }
];

/* Frais de service de la plateforme (hypothèse, à valider avec le client). */
window.SERVICE_FEE_RATE = 0.10;
