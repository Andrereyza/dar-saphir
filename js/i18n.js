/* Traduction du prototype (anglais).
   Le prototype est écrit en français. Quand la langue choisie est l'anglais, ce module traduit
   l'interface au moment de l'affichage, à partir d'un dictionnaire et de règles pour les textes variables.
   En production, chaque texte aura une clé de traduction et des fichiers de langue (fr, en, ar…). */
(function () {
  function readLang() {
    try { var s = JSON.parse(localStorage.getItem('darsaphir-proto-v2') || '{}'); return (s.prefs && s.prefs.lang) || 'fr'; } catch (e) { return 'fr'; }
  }
  var LANG = readLang();

  /* ---------- Dictionnaire : texte français exact → anglais ---------- */
  var D = {
    /* Navigation et en-tête */
    'Explorer': 'Explore', 'Carte': 'Map', 'Favoris': 'Wishlist', 'Voyages': 'Trips', 'Messages': 'Messages',
    'Espace hôte': 'Host space', 'Profil': 'Profile', 'Navigation principale': 'Main navigation', 'Navigation mobile': 'Mobile navigation',
    'Langue et devise': 'Language and currency', 'Dar Saphir, accueil': 'Dar Saphir, home',

    /* Accueil */
    'Prototype de démonstration : nom provisoire, données fictives, aucun paiement réel.': 'Demo prototype: working name, fictitious data, no real payment.',
    'Collection privée · Destination à la une : Algérie': 'Private collection · Featured destination: Algeria',
    'Des demeures d’exception, partout dans le monde': 'Exceptional homes, all over the world',
    'Villas, palais et lodges sélectionnés un à un, avec une conciergerie à votre service. Notre collection s’ouvre sur l’Algérie, du littoral au Sahara.': 'Villas, palaces and lodges selected one by one, with a concierge at your service. Our collection opens with Algeria, from the coast to the Sahara.',
    'Destination': 'Destination', 'Arrivée': 'Check-in', 'Départ': 'Check-out', 'Voyageurs': 'Guests',
    'Pays, ville, région…': 'Country, city, region…', 'Combien ?': 'How many?', 'Rechercher': 'Search',
    'Destinations': 'Destinations', 'De nouveaux pays rejoignent la collection chaque saison': 'New countries join the collection every season',
    'Catégories': 'Categories', 'Effacer les filtres': 'Clear filters', 'Voir sur la carte': 'Show on map',
    'Aucun logement trouvé': 'No homes found', 'Essayez d’autres dates, une autre destination ou moins de filtres.': 'Try other dates, another destination or fewer filters.',
    'Tout afficher': 'Show all', '✦ Sélection Prestige': '✦ Prestige Selection', 'Mon annonce': 'My listing',
    'par nuit': 'per night', 'Retirer des favoris': 'Remove from wishlist', 'Ajouter aux favoris': 'Add to wishlist',
    'Ajouté aux favoris': 'Added to wishlist', 'Retiré des favoris': 'Removed from wishlist',

    /* Fiche logement */
    '← Retour': '← Back', 'Annonce introuvable': 'Listing not found', 'Elle a peut-être été retirée.': 'It may have been removed.',
    'Retour à l’accueil': 'Back to home', 'Pas encore d’avis : soyez le premier à séjourner ici.': 'No reviews yet: be the first to stay here.',
    '♥ Enregistré': '♥ Saved', '♡ Enregistrer': '♡ Save', 'Photos (illustrations provisoires)': 'Photos (temporary illustrations)',
    'À propos du logement': 'About this home', 'Équipements': 'Amenities', 'Où se situe le logement': 'Where you’ll be',
    'Une question ?': 'Any questions?', 'Réserver': 'Reserve', 'Fermer': 'Close', '/ nuit': '/ night',
    'Demander à réserver': 'Request to book', 'Aucun montant ne sera débité pour le moment': 'You won’t be charged yet',
    'Frais de ménage': 'Cleaning fee', 'Frais de service': 'Service fee', 'Total': 'Total', 'Conciergerie': 'Concierge',
    'La carte s’affichera avec une connexion internet.': 'The map will appear with an internet connection.',
    'Réservation instantanée': 'Instant booking', 'Réservation sur demande': 'Booking on request',
    'Choisissez vos dates d’arrivée et de départ.': 'Choose your check-in and check-out dates.',
    'La date d’arrivée est déjà passée.': 'The check-in date has already passed.',
    'Le départ doit être après l’arrivée.': 'Check-out must be after check-in.',
    'Le logement n’est pas disponible à ces dates.': 'This home is not available on these dates.',

    /* Réservation */
    '← Retour à l’annonce': '← Back to listing', 'Confirmer et payer': 'Confirm and pay', 'Demande de réservation': 'Booking request',
    'Votre voyage': 'Your trip', 'Dates': 'Dates', 'Vos coordonnées': 'Your details', 'Nom complet': 'Full name', 'E-mail': 'Email',
    'Présentez-vous et dites ce qui vous amène.': 'Introduce yourself and tell the host about your trip.',
    'Ajoutez des services à votre séjour. Notre équipe s’occupe de tout.': 'Add services to your stay. Our team takes care of everything.',
    'Paiement': 'Payment', 'Annulation gratuite': 'Free cancellation',
    ' jusqu’à 14 jours avant l’arrivée (politique provisoire, à définir avec le client).': ' up to 14 days before check-in (provisional policy, to be defined with the client).',
    'jusqu’à 14 jours avant l’arrivée (politique provisoire, à définir avec le client).': 'up to 14 days before check-in (provisional policy, to be defined with the client).',
    '. Elle est bloquée à l’arrivée puis libérée après l’état des lieux, sans être débitée.': '. It is held at check-in and released after the inspection, without being charged.',
    'Envoyer la demande': 'Send request', 'L’hôte a 24 heures pour accepter. Vous ne payez qu’en cas d’acceptation.': 'The host has 24 hours to accept. You only pay if the request is accepted.',
    'Détail du prix': 'Price details', 'Indiquez votre nom.': 'Please enter your name.', 'Indiquez une adresse e-mail valide.': 'Please enter a valid email address.',
    'Écrivez quelques mots à l’hôte pour accompagner votre demande.': 'Write a few words to the host with your request.',
    'Réservation confirmée !': 'Booking confirmed!',
    'Bonjour, merci pour votre demande. Je reviens vers vous très vite pour la confirmer.': 'Hello, thank you for your request. I will get back to you very soon to confirm it.',

    /* Favoris, voyages */
    'Aucun favori pour l’instant': 'No saved homes yet', 'Touchez le cœur d’un logement pour le retrouver ici.': 'Tap the heart on a home to find it here.',
    'Explorer les logements': 'Explore homes', 'Message': 'Message', 'Annuler': 'Cancel', 'Aucun voyage prévu': 'No trips booked',
    'Rien ici': 'Nothing here', 'Votre prochaine demeure d’exception vous attend.': 'Your next exceptional home awaits.',
    'Trouver un logement': 'Find a home', 'Annuler cette réservation ?': 'Cancel this booking?', 'Réservation annulée': 'Booking cancelled',
    'Confirmée': 'Confirmed', 'En attente': 'Pending', 'Annulée': 'Cancelled',

    /* Messages */
    'Aucun message': 'No messages', 'Contactez un hôte depuis la page d’un logement pour poser vos questions.': 'Contact a host from a listing page to ask your questions.',
    '← Messages': '← Messages', '· répond en général en moins d’une heure': '· usually replies within an hour',
    'Votre message': 'Your message', 'Écrivez un message…': 'Write a message…', 'Envoyer': 'Send',
    'Merci pour votre message, je vous réponds au plus vite !': 'Thank you for your message, I will reply as soon as possible!',

    /* Espace hôte */
    '+ Créer une annonce': '+ Create a listing', 'Annonce': 'Listing', 'Annonces': 'Listings', 'En ligne': 'Live',
    'Réservations reçues': 'Bookings received', 'Montant réservé': 'Booked amount', 'Mes annonces': 'My listings',
    'En pause': 'Paused', 'Voir': 'View', 'Remettre en ligne': 'Put back online', 'Mettre en pause': 'Pause',
    'Vous n’avez pas encore d’annonce': 'You don’t have any listings yet',
    'Publiez votre logement en quelques minutes et commencez à recevoir des voyageurs.': 'Publish your home in minutes and start welcoming guests.',
    'Créer ma première annonce': 'Create my first listing', '← Espace hôte': '← Host space', 'Créer une annonce': 'Create a listing',
    'Titre de l’annonce': 'Listing title', 'Ex. : Villa contemporaine face à la mer': 'E.g. Contemporary villa facing the sea',
    'Type de logement': 'Property type', 'Ville': 'City', 'Ex. : Oran': 'E.g. Oran', 'Pays': 'Country', 'Voyageurs max.': 'Max. guests',
    'Chambres': 'Bedrooms', 'Mode de réservation': 'Booking mode', 'Sur demande (je valide chaque réservation)': 'On request (I approve each booking)',
    'Description': 'Description', 'Décrivez le logement, le quartier, ce qui le rend unique…': 'Describe the home, the area, what makes it unique…',
    '50 caractères minimum.': '50 characters minimum.',
    'Les photos de l’annonce seront ajoutées dans une prochaine version. Une illustration provisoire est générée selon la catégorie choisie.': 'Listing photos will be added in a future version. A temporary illustration is generated based on the chosen category.',
    'Publier l’annonce': 'Publish listing', 'Donnez un titre d’au moins 5 caractères.': 'Enter a title of at least 5 characters.',
    'Indiquez la ville.': 'Please enter the city.', 'La description doit faire au moins 50 caractères.': 'The description must be at least 50 characters long.',
    'Annonce publiée !': 'Listing published!',

    /* Carte */
    'Carte des logements': 'Map of homes', 'Monde': 'World', 'Littoral': 'Coast', 'Sahara': 'Sahara',
    'La carte nécessite une connexion internet.': 'The map requires an internet connection.', 'Voir le logement →': 'View home →',
    'Le fond de carte ne peut pas s’afficher dans cet aperçu en ligne. Les logements restent placés à leur position.': 'The map background can’t be displayed in this online preview. Homes are still shown at their location.',
    'Retour': 'Back', 'Annuler la réservation': 'Cancel booking', 'Tout effacer': 'Delete everything',

    /* Profil, langue et devise */
    'Vous': 'You', 'Profil voyageur': 'Guest profile', 'Mes voyages': 'My trips', 'Mes favoris': 'My wishlist', 'Mes messages': 'My messages',
    'Espace hôte : proposer mon logement': 'Host space: list my home', 'Installer l’application sur cet appareil': 'Install the app on this device',
    'Réinitialiser la démonstration': 'Reset the demo',
    'Prototype Dar Saphir · nom provisoire · les données sont enregistrées uniquement dans ce navigateur.': 'Dar Saphir prototype · working name · data is stored only in this browser.',
    'Effacer vos réservations, favoris, messages et annonces de démonstration ?': 'Delete your demo bookings, wishlist, messages and listings?',
    'Démonstration réinitialisée': 'Demo reset', 'Langue': 'Language', 'Devise': 'Currency', 'bientôt': 'coming soon',
    'Conversion à titre indicatif (taux fictifs du prototype). Le montant exact est confirmé au paiement.': 'Indicative conversion (fictitious prototype rates). The exact amount is confirmed at payment.',

    /* Données : catégories, équipements, services, devises, destinations, types */
    'Toute la collection': 'Entire collection', 'Bord de mer': 'Seaside', 'Désert': 'Desert', 'Demeures historiques': 'Historic homes',
    'Montagne': 'Mountains', 'Piscine privée': 'Private pool', 'Prestige urbain': 'Urban prestige',
    'Vue mer': 'Sea view', 'Chef sur demande': 'Chef on request', 'Majordome': 'Butler', 'Hammam': 'Hammam', 'Spa et jacuzzi': 'Spa and jacuzzi',
    'Salle de sport': 'Gym', 'Climatisation': 'Air conditioning', 'Wi-Fi haut débit': 'High-speed Wi-Fi', 'Parking sécurisé': 'Secure parking',
    'Jardin paysager': 'Landscaped garden', 'Gardiennage 24 h/24': '24/7 security', 'Cheminée': 'Fireplace', 'Terrasse panoramique': 'Panoramic terrace',
    'Transfert aéroport avec chauffeur': 'Airport transfer with driver', 'Dîner préparé par un chef privé': 'Dinner by a private chef',
    'Ménage quotidien': 'Daily housekeeping', 'Excursion avec guide privé': 'Excursion with a private guide', 'Massage à domicile': 'In-villa massage',
    'Euro': 'Euro', 'Dollar américain': 'US dollar', 'Livre sterling': 'Pound sterling', 'Dirham des Émirats': 'UAE dirham',
    'Dollar canadien': 'Canadian dollar', 'Dinar algérien': 'Algerian dinar',
    'Du littoral au Sahara': 'From the coast to the Sahara', 'Riads et palais': 'Riads and palaces', 'Villas méditerranéennes': 'Mediterranean villas',
    'Côte d’Azur et Paris': 'French Riviera and Paris', 'Andalousie et Baléares': 'Andalusia and the Balearics', 'Dubaï et désert': 'Dubai and the desert',
    'Villa entière': 'Entire villa', 'Demeure historique': 'Historic residence', 'Appartement de prestige': 'Luxury apartment', 'Lodge privé': 'Private lodge',
    'Tente de prestige': 'Luxury tent', 'Maison d’hôtes privatisée': 'Private guesthouse', 'Chalet entier': 'Entire chalet', 'Maison entière': 'Entire house',
    'Riad': 'Riad',

    /* Données : logements */
    'Villa Azur, piscine à débordement': 'Villa Azur, infinity pool',
    'Palais mauresque sur les hauteurs': 'Moorish palace on the heights',
    'Penthouse face à la baie': 'Penthouse facing the bay',
    'Lodge du Tassili sous les étoiles': 'Tassili lodge under the stars',
    'Camp de luxe face aux dunes': 'Luxury camp facing the dunes',
    'Ksar rénové au cœur de l’oasis': 'Restored ksar in the heart of the oasis',
    'Villa sur la falaise': 'Cliffside villa',
    'Chalet des cèdres': 'Cedar chalet',
    'Demeure de maître au-dessus des gorges': 'Mansion above the gorges',
    'Riad andalou': 'Andalusian riad',
    'Villa Les Andalouses': 'Villa Les Andalouses',
    'Dar mozabite et sa palmeraie': 'Mozabite house and palm grove',
    'Face à la Méditerranée et aux ruines romaines de Tipaza, une villa contemporaine de 450 m² avec piscine à débordement, cinq suites et un personnel discret à votre service.': 'Facing the Mediterranean and the Roman ruins of Tipaza, a 450 m² contemporary villa with an infinity pool, five suites and discreet staff at your service.',
    'Une demeure ottomane du XVIIIᵉ siècle restaurée avec soin : patio à colonnes, zelliges d’origine, hammam privé et jardin d’orangers dominant la baie d’Alger.': 'A carefully restored 18th-century Ottoman residence: colonnaded patio, original zellige tiles, private hammam and an orange-tree garden overlooking the bay of Algiers.',
    'Au dernier étage d’une résidence de standing à Hydra, un penthouse de 220 m² avec terrasse panoramique et jacuzzi. Idéal pour un séjour d’affaires haut de gamme.': 'On the top floor of an upscale residence in Hydra, a 220 m² penthouse with a panoramic terrace and jacuzzi. Ideal for a high-end business stay.',
    'Aux portes du Tassili n’Ajjer, un lodge de pierre et de toile où le silence du désert est le premier luxe. Bivouacs privés et guides touaregs sur demande.': 'At the gateway to Tassili n’Ajjer, a lodge of stone and canvas where the silence of the desert is the ultimate luxury. Private bivouacs and Tuareg guides on request.',
    'Une tente de prestige au pied du Grand Erg occidental, avec salle de bain privée, dîner aux chandelles et lever de soleil sur les dunes.': 'A luxury tent at the foot of the Grand Erg Occidental, with a private bathroom, candlelit dinner and sunrise over the dunes.',
    'Un ksar en terre rouge entièrement privatisé, avec patio, bassin et palmeraie. L’architecture saharienne réinventée pour un séjour hors du temps.': 'A fully private red-earth ksar with a patio, pool and palm grove. Saharan architecture reinvented for a timeless stay.',
    'Accrochée à la falaise entre le cap Carbon et le parc national de Gouraya, une villa lumineuse avec accès privé à une crique.': 'Perched on the cliff between Cap Carbon and Gouraya National Park, a bright villa with private access to a cove.',
    'Au milieu de la cédraie de Chréa, un chalet de bois et de pierre avec cheminée et bain nordique. À une heure d’Alger, la montagne en toute intimité.': 'In the middle of the Chréa cedar forest, a wood and stone chalet with a fireplace and Nordic hot tub. One hour from Algiers, the mountains in complete privacy.',
    'Une maison de maître restaurée avec vue sur les ponts suspendus du Rhumel. Moulures, mobilier d’époque et terrasse sur la ville des ponts.': 'A restored mansion overlooking the suspension bridges of the Rhumel. Mouldings, period furniture and a terrace over the city of bridges.',
    'Dans la perle du Maghreb, un riad d’inspiration andalouse avec fontaine, hammam et terrasse sur les minarets. Cuisine tlemcénienne sur demande.': 'In the pearl of the Maghreb, an Andalusian-inspired riad with a fountain, hammam and a terrace overlooking the minarets. Tlemcen cuisine on request.',
    'Les pieds dans l’eau sur la corniche oranaise, une villa d’architecte avec piscine chauffée, spa et accès direct à la plage.': 'Right on the Oran coastline, an architect-designed villa with a heated pool, spa and direct beach access.',
    'Dans la vallée du M’zab classée par l’UNESCO, une maison traditionnelle au cœur d’une palmeraie privée, entre architecture millénaire et confort contemporain.': 'In the UNESCO-listed M’zab valley, a traditional house in the heart of a private palm grove, blending ancient architecture and contemporary comfort.',

    /* Données : avis */
    'Une adresse d’exception. Le service est irréprochable et la vue au coucher du soleil est inoubliable.': 'An exceptional address. The service is flawless and the sunset view is unforgettable.',
    'Nous avons fêté un anniversaire en famille : tout était parfait, jusqu’au dîner préparé par le chef.': 'We celebrated a family birthday: everything was perfect, right down to the chef’s dinner.',
    'On voyage dans le temps sans renoncer au confort. Le majordome a organisé une visite privée de la Casbah.': 'You travel back in time without giving up comfort. The butler arranged a private tour of the Casbah.',
    'Parfait pour un déplacement professionnel, avec une vue spectaculaire sur la baie.': 'Perfect for a business trip, with a spectacular view of the bay.',
    'Le plus beau ciel étoilé de ma vie. Un accueil d’une grande élégance.': 'The most beautiful starry sky of my life. A very elegant welcome.',
    'Romantique et dépaysant. Le dîner sous les étoiles est un moment unique.': 'Romantic and exotic. Dinner under the stars is a unique moment.',
    'Architecture magnifique, calme absolu, cuisine délicieuse.': 'Magnificent architecture, absolute calm, delicious food.',
    'La crique privée est un rêve. Rachid nous a recommandé les meilleures tables de la région.': 'The private cove is a dream. Rachid recommended the best restaurants in the area.',
    'Sous la neige, c’était magique. Le bain chaud dehors, un vrai luxe.': 'Under the snow, it was magical. The outdoor hot tub is a real luxury.',
    'Vue vertigineuse, décoration raffinée, accueil chaleureux.': 'Breathtaking view, refined decor, warm welcome.',
    'Un écrin de calme et de beauté, avec un petit-déjeuner royal.': 'A haven of calm and beauty, with a royal breakfast.',
    'Prestations d’hôtel cinq étoiles avec l’intimité d’une maison.': 'Five-star hotel service with the privacy of a home.',
    'Une immersion rare dans une culture fascinante, avec un confort parfait.': 'A rare immersion in a fascinating culture, with perfect comfort.'
  };

  var COUNTRIES = [[/Émirats arabes unis/g, 'United Arab Emirates'], [/\bAlgérie\b/g, 'Algeria'], [/\bMaroc\b/g, 'Morocco'], [/\bTunisie\b/g, 'Tunisia'], [/\bEspagne\b/g, 'Spain']];
  var MONTHS = { janvier: 'January', février: 'February', mars: 'March', avril: 'April', mai: 'May', juin: 'June', juillet: 'July', août: 'August', septembre: 'September', octobre: 'October', novembre: 'November', décembre: 'December' };
  function pl(n, one, many) { return n + ' ' + (Number(n) > 1 ? many : one); }
  function T(s) { return D[s] || s; }
  function curEn(lower) { var k = Object.keys(D).find(function (x) { return x.toLowerCase() === lower; }); return k ? D[k].toLowerCase().replace(/^us /, 'US ').replace(/^uae /, 'UAE ') : lower; }

  /* ---------- Règles pour les textes qui contiennent des valeurs ---------- */
  var RULES = [
    [/^(\d+) logements? disponibles$/, function (m) { return pl(m[1], 'home', 'homes') + ' available'; }],
    [/^(\d+) logements? pour « (.+) »$/, function (m) { return pl(m[1], 'home', 'homes') + ' for “' + m[2] + '”'; }],
    [/^(\d+) demeures · (.+)$/, function (m) { return m[1] + ' residences · ' + T(m[2]); }],
    [/^Bientôt · (.+)$/, function (m) { return 'Coming soon · ' + T(m[1]); }],
    [/^(.+) : bientôt dans la collection$/, function (m) { return m[1] + ': coming soon to the collection'; }],
    [/^au total · (\d+) nuits?$/, function (m) { return 'total · ' + pl(m[1], 'night', 'nights'); }],
    [/^(\d+) voyageurs? · (\d+) chambres? · (\d+) lits? · (\d+) salles? de bain$/, function (m) { return pl(m[1], 'guest', 'guests') + ' · ' + pl(m[2], 'bedroom', 'bedrooms') + ' · ' + pl(m[3], 'bed', 'beds') + ' · ' + pl(m[4], 'bathroom', 'bathrooms'); }],
    [/^(.+) · (\d+) voyageurs$/, function (m) { return T(m[1]) + ' · ' + m[2] + ' guests'; }],
    [/^(.+) · hôte : (.+)$/, function (m) { return T(m[1]) + ' · hosted by ' + m[2]; }],
    [/^(.+) · Sélection Prestige$/, function (m) { return m[1] + ' · Prestige Selection'; }],
    [/^Hôte depuis (\d{4}) · (.+)$/, function (m) { return 'Host since ' + m[1] + ' · ' + T(m[2]); }],
    [/^(.+)\. L’adresse exacte est communiquée après la réservation\.$/, function (m) { return m[1] + '. The exact address is shared after booking.'; }],
    [/^Contacter (.+)$/, function (m) { return 'Contact ' + m[1]; }],
    [/^(\d+) voyageurs?$/, function (m) { return pl(m[1], 'guest', 'guests'); }],
    [/^Séjour de (\d+) nuits minimum pour ce logement\.$/, function (m) { return 'This home requires a minimum stay of ' + m[1] + ' nights.'; }],
    [/^Ce logement accueille (\d+) voyageurs maximum\.$/, function (m) { return 'This home accommodates up to ' + m[1] + ' guests.'; }],
    [/^Confirmer et payer (.+)$/, function (m) { return 'Confirm and pay ' + m[1]; }],
    [/^Message pour (.+?)( \(facultatif\))?$/, function (m) { return 'Message for ' + m[1] + (m[2] ? ' (optional)' : ''); }],
    [/^Caution : (.+)$/, function (m) { return 'Security deposit: ' + m[1]; }],
    [/^Prototype : le paiement est simulé\..*Montants affichés en (.+) à titre indicatif\.$/, function (m) { return 'Prototype: payment is simulated. In the real app, it will go through a secure international payment provider (bank card, multiple currencies) and the money will only be paid to the host after the guest’s arrival. Amounts shown in ' + curEn(m[1]) + ' for information only.'; }],
    [/^Demande envoyée à (.+)$/, function (m) { return 'Request sent to ' + m[1]; }],
    [/^Bonjour (.+), merci pour votre réservation ! Je vous envoie les informations d’arrivée quelques jours avant votre séjour\.$/, function (m) { return 'Hello ' + m[1] + ', thank you for your booking! I will send you the arrival details a few days before your stay.'; }],
    [/^(.+) × (\d+) nuits?$/, function (m) { return m[1] + ' × ' + pl(m[2], 'night', 'nights'); }],
    [/^(À venir|Passés|Annulés) \((\d+)\)$/, function (m) { return { 'À venir': 'Upcoming', 'Passés': 'Past', 'Annulés': 'Cancelled' }[m[1]] + ' (' + m[2] + ')'; }],
    [/^Vous : (.*)$/, function (m) { return 'You: ' + translate(m[1]); }],
    [/^Posez votre question à (.+) : disponibilités, accès, équipements…$/, function (m) { return 'Ask ' + m[1] + ' a question: availability, access, amenities…'; }],
    [/^Prix par nuit \((.+)\)$/, function (m) { return 'Price per night (' + m[1] + ')'; }],
    [/^Frais de ménage \((.+)\)$/, function (m) { return 'Cleaning fee (' + m[1] + ')'; }],
    [/^Indiquez un prix par nuit \((.+) minimum\)\.$/, function (m) { return 'Enter a nightly price (' + m[1] + ' minimum).'; }],
    [/^Langue et devise : ([A-Z]{2}) · (.+)$/, function (m) { return 'Language and currency: ' + m[1] + ' · ' + T(m[2]); }],
    [/^Prix affichés en (.+)$/, function (m) { return 'Prices shown in ' + curEn(m[1]); }],
    [/^(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) (\d{4})( · .*)?$/, function (m) { return MONTHS[m[1]] + ' ' + m[2] + (m[3] || ''); }],
    /* « Hôte · Titre du logement » (messages) : on traduit la partie connue. */
    [/^(.+) · (.+)$/, function (m) { return (D[m[1]] || m[1]) + ' · ' + (D[m[2]] || m[2]); }]
  ];

  /* Remplacements appliqués à tous les textes (notes, pays, nuits, voyageurs). */
  var GENERIC = [
    [/★ (\d),(\d+)/g, '★ $1.$2'], [/★ Nouveau/g, '★ New'], [/(\d+) avis\b/g, '$1 reviews'],
    [/ \/ nuit\b/g, ' / night'], [/(\d+) voy\./g, function (_, n) { return pl(n, 'guest', 'guests'); }],
    [/\((\d+) nuits?\)/g, function (_, n) { return '(' + pl(n, 'night', 'nights') + ')'; }]
  ].concat(COUNTRIES, [[/\bAlger(?![A-Za-zÀ-ÿ])/g, 'Algiers']]);

  function translate(s) {
    if (D[s]) return D[s];
    var icon = s.match(/^([^A-Za-zÀ-ÿ0-9+←→♥♡★✦(]+)\s(.+)$/);
    if (icon && D[icon[2]]) return icon[1] + ' ' + D[icon[2]];
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var m = s.match(RULES[i][0]);
      if (m) { out = RULES[i][1](m); break; }
    }
    GENERIC.forEach(function (g) { out = out.replace(g[0], g[1]); });
    return out;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title'];
  function translateText(node) {
    var v = node.nodeValue, core = v.trim();
    if (!core || !/[A-Za-zÀ-ÿ★]/.test(core)) return;
    var t = translate(core);
    if (t !== core) node.nodeValue = v.replace(core, t);
  }
  function translateEl(el) {
    ATTRS.forEach(function (a) {
      var v = el.getAttribute && el.getAttribute(a);
      if (v) { var t = translate(v.trim()); if (t !== v.trim()) el.setAttribute(a, t); }
    });
  }
  function walk(root) {
    if (root.nodeType === 3) { translateText(root); return; }
    if (root.nodeType !== 1 || root.tagName === 'SCRIPT' || root.tagName === 'STYLE') return;
    translateEl(root);
    var it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    var n;
    while ((n = it.nextNode())) { if (n.nodeType === 3) translateText(n); else translateEl(n); }
  }

  window.I18N = {
    lang: function () { return LANG; },
    locale: function () { return LANG === 'en' ? 'en-GB' : 'fr-FR'; },
    t: function (s) { return LANG === 'en' ? translate(s) : s; },
    /* Texte anglais ajouté à la recherche, pour qu'on puisse chercher « beach villa » en anglais. */
    extra: function (parts) { return LANG === 'en' ? parts.map(translate).join(' ') : ''; }
  };

  if (LANG !== 'en') return;

  document.documentElement.lang = 'en';
  document.title = 'Dar Saphir · Exceptional homes worldwide';
  var nativeConfirm = window.confirm.bind(window);
  window.confirm = function (msg) { return nativeConfirm(translate(msg)); };

  function start() {
    walk(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (mu) {
        if (mu.type === 'characterData') translateText(mu.target);
        else mu.addedNodes.forEach(walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
