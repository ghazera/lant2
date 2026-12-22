import { translations } from '../translations.js';

const text = (key, label) => ({ key, label, type: 'text' });
const area = (key, label, rows = 4) => ({ key, label, type: 'textarea', rows });
const list = (key, labels, type = 'text') => labels.map((label, index) => ({ key: `${key}.${index}`, label, type }));

export const contentPages = [
  {
    id: 'index', label: 'Accueil', description: 'La première impression et les principaux appels à l’action.',
    groups: [
      { label: 'Ouverture', fields: [text('eyebrow', 'Sur-titre'), area('hero', 'Titre principal', 2), area('heroText', 'Texte d’introduction', 2), text('location', 'Localisation'), ...list('facts', ['Atout 1', 'Atout 2', 'Atout 3', 'Atout 4'])] },
      { label: 'Bienvenue', fields: [text('introLabel', 'Sur-titre'), area('introTitle', 'Titre', 2), area('intro', 'Présentation'), text('introLink', 'Lien vers le domaine')] },
      { label: 'Les atouts', fields: [text('little', 'Sur-titre'), text('littleTitle', 'Titre'), ...list('cards', ['Premier atout', 'Deuxième atout', 'Troisième atout']), ...list('cardTexts', ['Description du premier atout', 'Description du deuxième atout', 'Description du troisième atout'], 'textarea')] },
      { label: 'Histoire', fields: [text('historyLabel', 'Sur-titre'), area('historyTitle', 'Titre', 2), area('historyText', 'Texte'), text('historyLink', 'Texte du lien')] },
    ],
  },
  {
    id: 'domaine', label: 'Le domaine', description: 'La présentation du manoir, ses espaces et ses équipements.',
    groups: [
      { label: 'Introduction', fields: [text('domainLabel', 'Sur-titre'), area('domainTitle', 'Titre', 2), area('domainText', 'Introduction', 3)] },
      { label: 'Galeries', fields: [...list('gallery', ['Manoir', 'Piscine et extérieurs', 'Chambres', 'Salon', 'Salles de bain', 'Salle de jeux']), ...list('galleryTexts', ['Description du manoir', 'Description des extérieurs', 'Description des chambres', 'Description du salon', 'Description des salles de bain', 'Description de la salle de jeux'], 'textarea')] },
      { label: 'Équipements', fields: [text('amenities', 'Titre de la section'), ...list('amenityItems', ['Équipement 1', 'Équipement 2', 'Équipement 3', 'Équipement 4', 'Équipement 5', 'Équipement 6'])] },
    ],
  },
  {
    id: 'histoire', label: 'Notre histoire', description: 'Le récit du manoir et les éléments que vous souhaitez partager.',
    groups: [
      { label: 'Introduction', fields: [text('historyPageLabel', 'Sur-titre'), area('historyPageTitle', 'Titre', 2), area('historyLead', 'Introduction', 3)] },
      { label: 'Le récit', fields: [...list('historyParagraphs', ['Premier paragraphe', 'Deuxième paragraphe'], 'textarea'), area('historyQuote', 'Citation', 2)] },
    ],
  },
  {
    id: 'tarifs', label: 'Tarifs & réservation', description: 'Les saisons, les informations de réservation et le formulaire.',
    groups: [
      { label: 'Introduction', fields: [text('ratesLabel', 'Sur-titre'), text('ratesTitle', 'Titre'), area('ratesText', 'Introduction', 3)] },
      { label: 'Saisons', fields: [...list('seasons', ['Basse saison', 'Moyenne saison', 'Haute saison']), ...list('seasonTexts', ['Description de la basse saison', 'Description de la moyenne saison', 'Description de la haute saison']), area('ratesNote', 'Note sous les tarifs', 2)] },
      { label: 'Disponibilités et demande', fields: [text('calendarTitle', 'Titre du calendrier'), area('calendarText', 'Texte du calendrier', 2), text('formTitle', 'Titre du formulaire'), area('formText', 'Texte du formulaire', 2)] },
    ],
  },
  {
    id: 'alentours', label: 'Les alentours', description: 'Les lieux à découvrir et les informations pour préparer les visites.',
    groups: [
      { label: 'Introduction', fields: [text('surroundingsLabel', 'Sur-titre'), text('surroundingsTitle', 'Titre'), area('surroundingsText', 'Introduction', 3)] },
      { label: 'Destinations', fields: [...list('places', ['Lieu 1', 'Lieu 2', 'Lieu 3', 'Lieu 4']), ...list('placeDescriptions', ['Description du lieu 1', 'Description du lieu 2', 'Description du lieu 3', 'Description du lieu 4'], 'textarea'), area('mapNote', 'Note sous la carte', 2)] },
      { label: 'Liens utiles', fields: [text('useful', 'Titre de la section'), text('tourism', 'Lien Lot Tourisme'), text('figeacTourism', 'Lien office de tourisme'), text('restaurants', 'Lien restaurants'), text('walks', 'Lien randonnées')] },
    ],
  },
  {
    id: 'contact', label: 'Contact & accès', description: 'Les informations d’accueil, d’accès et le formulaire de contact.',
    groups: [
      { label: 'Introduction', fields: [text('contactLabel', 'Sur-titre'), area('contactTitle', 'Titre', 2), area('contactText', 'Introduction', 2)] },
      { label: 'Accès', fields: [text('contactDetails', 'Titre des coordonnées'), text('accessTitle', 'Titre de l’accès'), area('accessText', 'Informations d’accès'), text('directions', 'Texte du lien itinéraire')] },
      { label: 'Formulaire', fields: [text('contactFormTitle', 'Titre du formulaire'), area('formText', 'Texte du formulaire', 2), text('message', 'Libellé du message'), area('consent', 'Consentement', 2)] },
    ],
  },
  {
    id: 'shared', label: 'Éléments communs', description: 'Les boutons, l’invitation finale et le pied de page présents sur le site.',
    groups: [
      { label: 'Navigation', fields: [...list('nav', ['Accueil', 'Le domaine', 'Notre histoire', 'Tarifs et réservation', 'Les alentours', 'Contact et accès']), text('book', 'Bouton de réservation'), text('discover', 'Bouton de découverte'), text('explore', 'Libellé des liens de découverte')] },
      { label: 'Invitation finale', fields: [text('ctaLabel', 'Sur-titre'), area('cta', 'Titre', 2), area('ctaText', 'Texte', 2)] },
      { label: 'Pied de page', fields: [area('footerText', 'Présentation courte', 2), text('footerLocation', 'Localisation'), text('footerLegal', 'Lien de confidentialité')] },
    ],
  },
];

export function contentValue(settings, lang, path) {
  const custom = settings.content?.[lang] || {};
  const read = source => path.split('.').reduce((value, key) => value?.[key], source);
  return read(custom) ?? read(translations[lang]) ?? '';
}

export function setContentValue(settings, lang, path, value) {
  settings.content ||= {};
  settings.content[lang] ||= {};
  const keys = path.split('.');
  let target = settings.content[lang];
  while (keys.length > 1) {
    const key = keys.shift();
    target[key] ||= Number.isInteger(Number(keys[0])) ? [] : {};
    target = target[key];
  }
  target[keys[0]] = value;
}
