# Domaine de Lantuejouls

Site vitrine statique en français, anglais et néerlandais. Six pages, galerie, calendrier indicatif et formulaire de demande. Aucun serveur applicatif, aucune base de données, aucun compte, aucune réservation automatique.

## Démarrer

Node.js 20.19+ ou 22.12+ est nécessaire (environnement préparé avec Node.js 24).

```sh
npm ci
npm run dev
```

Le serveur de développement écoute sur le port 5173. Pour produire le site déployable :

```sh
npm run build
npm run preview
```

Publier le contenu de `dist/` sur un hébergement statique. Les six fichiers HTML permettent l’accès direct à chaque page. Aucun secret ni service supplémentaire n’est nécessaire.

## Ajouter vos informations

Modifier **`src/site.config.js`**, puis relancer `npm run build` :

- `email` : l’adresse publique qui recevra les demandes. Tant qu’elle est vide, les formulaires permettent uniquement de copier le récapitulatif et indiquent explicitement qu’aucun e-mail n’a été envoyé.
- `phone`, `address` : vos coordonnées publiques. La localisation actuelle indique le village de Saint-Cirgues, pas une adresse précise du domaine.
- `prices.low`, `prices.mid`, `prices.high` : tarifs hebdomadaires en euros. `null` affiche « Sur demande ». Les périodes saisonnières exactes doivent être précisées dans les trois langues dans `src/translations.js` avant publication des tarifs.
- `blockedDates` : tableau de dates indisponibles au format `AAAA-MM-JJ`, par exemple `['2027-07-10', '2027-07-11']`. Ajouter chaque nuit indisponible. Le jour de départ n’est pas considéré comme une nuit réservée.
- `availabilityPublished` : laisser `false` jusqu’à ce que votre calendrier soit renseigné. Même une fois publié, toutes les demandes restent soumises à votre confirmation personnelle.
- `coordinates` : `[latitude, longitude]` exactes, après vérification. `null` affiche une carte de la zone de Saint-Cirgues sans repère prétendant localiser la propriété.

Les données ne sont pas synchronisées avec un calendrier extérieur : toute mise à jour exige une recompilation et une nouvelle publication des fichiers statiques.

## Demandes de séjour

Lorsque `email` est renseigné, le bouton ouvre **le logiciel de messagerie du visiteur** avec le destinataire, l’objet et le récapitulatif. Le visiteur doit envoyer lui-même son e-mail. Le site ne peut ni envoyer ni confirmer une réservation sans service d’envoi. Le récapitulatif reste également affiché pour pouvoir être copié si aucune messagerie n’est configurée.

L’arrivée, le départ, le nombre de voyageurs (1 à 15), le nom, l’e-mail et le consentement sont obligatoires. Les dates passées, les séjours inversés et les nuits signalées indisponibles sont refusés.

## Photographies et textes

Les images actuelles sont des **illustrations générées d’un lieu imaginaire** ; elles ne représentent pas le domaine ni nécessairement les lieux touristiques cités. Leur nature illustrative est signalée sur le site. Remplacer `public/images/manoir.png` par la véritable façade. `ambiance.png` est une planche de quatre images : salon en haut à gauche, piscine en haut à droite, chambre en bas à gauche, village en bas à droite. Pour installer des photographies indépendantes, modifier les arrière-plans `.photo-*` dans `src/style.css`. Les salles de bain et la salle de jeux ont des emplacements explicitement « Photographie à venir ».

Le texte historique reprend uniquement les éléments du cahier des charges. Compléter avec les informations familiales vérifiées, sans inventer de dates ou d’événements. Le nombre de chambres, les lits, les équipements détaillés et les conditions de séjour restent à préciser.

Avant une publication publique, renseigner les coordonnées, remplacer les illustrations par vos photographies et compléter les mentions légales de l’exploitant selon sa situation réelle.

## Vie privée et accessibilité

Polices hébergées localement, aucun outil de suivi. La langue est conservée dans `localStorage`, sans données personnelles. Aucun formulaire ne transmet de données à une base de données. OpenStreetMap n’est chargé qu’au clic explicite. Les liens d’itinéraire et les offices de tourisme sont externes. Navigation au clavier, menus mobiles, champs associés à leurs labels, réduction des animations selon les préférences système.

## Vérification

```sh
npm test
```

Les tests Playwright vérifient les six pages dans les trois langues, la navigation, la persistance de la langue, les formulaires, les erreurs de dates, la copie du récapitulatif, les dialogues et le rendu mobile. Dans cet environnement, Chromium est installé à `/usr/bin/chromium`. Sur une autre machine, remplacer `executablePath` dans `playwright.config.js` par le chemin de Chromium ou supprimer cette option et lancer `npx playwright install chromium`.
