// Informations publiques uniquement. Ne jamais ajouter de secret à ce fichier.
export const site = {
  email: '', // Adresse qui recevra les demandes, par exemple : contact@votre-domaine.fr
  phone: '',
  address: 'Saint-Cirgues, Lot, France',
  capacity: 15,
  // Remplacer null par le tarif réel en euros par semaine.
  prices: { low: null, mid: null, high: null },
  // Dates indisponibles au format AAAA-MM-JJ. Le calendrier reste indicatif.
  blockedDates: [],
  // false : aucune disponibilité n'est annoncée avant validation du propriétaire.
  availabilityPublished: false,
  // Coordonnées précises à ajouter après vérification. null : carte du village.
  coordinates: null,
  instagram: '',
  facebook: '',
  content: { fr: {}, en: {}, nl: {} },
};
