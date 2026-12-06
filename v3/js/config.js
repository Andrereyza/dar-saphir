/* Réglages de la plateforme. Pour changer le nom, la devise de référence ou les frais : c'est ici, et seulement ici. */
window.CONFIG = {
  brand: 'Dar Saphir',
  baseCurrency: 'EUR',

  /* Frais de service (hypothèses de la maquette) : payés par le voyageur et par l'hôte. */
  guestFeeRate: 0.14,
  hostFeeRate: 0.03,

  /* Devises proposées : euro et dollar uniquement (décision du 2026-12-02).
     Taux indicatif : combien de dollars pour 1 €. En production : mis à jour automatiquement chaque jour.
     Pour ajouter une devise plus tard : une ligne ici + son nom dans les fichiers de langue (clé cur_XXX). */
  currencies: {
    EUR: { symbol: '€', rate: 1 },
    USD: { symbol: '$', rate: 1.08 }
  },

  languages: [
    { id: 'fr', label: 'Français', locale: 'fr-FR', dir: 'ltr' },
    { id: 'en', label: 'English', locale: 'en-GB', dir: 'ltr' },
    { id: 'ar', label: 'العربية', locale: 'ar-u-nu-latn', dir: 'rtl' },
    { id: 'zh', label: '中文', locale: 'zh-CN', dir: 'ltr' }
  ],

  /* Moyens de paiement proposés (simulés dans la maquette). */
  paymentMethods: ['card', 'paypal', 'applepay', 'googlepay', 'alipay', 'wechat', 'installments'],

  /* Codes promo de démonstration. */
  coupons: { BIENVENUE10: 0.10, WELCOME10: 0.10 },

  /* Politiques d'annulation : part remboursée selon le nombre de jours avant l'arrivée. */
  policies: {
    flexible: [[1, 1], [0, 0]],
    moderate: [[5, 1], [0, 0.5]],
    strict: [[14, 1], [7, 0.5], [0, 0]]
  },

  /* Paiement en deux fois : possible si l'arrivée est dans plus de 14 jours. */
  splitPaymentMinDays: 14,

  referralCredit: 25,

  /* Photos par logement : au moins 5 pour publier (comme Airbnb), 30 au maximum. */
  minPhotos: 5,
  maxPhotos: 30
};
