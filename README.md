# Domaine de Lantuejouls

Une vitrine immersive et un espace propriétaire pour gérer l’accueil au domaine. Français, anglais et néerlandais côté visiteurs ; administration en français.

## Essayer immédiatement

Avec Node.js 24 :

```sh
npm ci
npm run dev
```

Sur **votre ordinateur**, ouvrez http://localhost:5173/ pour le site et http://localhost:5173/admin pour le panel.

Sans configuration Supabase, l’administration fonctionne en **démonstration** : demandes fictives, réservations, calendrier, modifications des tarifs, import de photos, export CSV. Les changements sont enregistrés dans IndexedDB, uniquement sur cet appareil. « Voir le site » ouvre leur aperçu explicite ; les données fictives ne modifient pas la vitrine publique.

## Tester avec une vraie base locale

Le guide pas à pas est dans **[docs/LOCAL.md](docs/LOCAL.md)**.

Docker Desktop démarré et au moins 15 Go libres :

```sh
npm run db:start
npm run setup:local
npm run admin:create
npm run dev
```

Le premier démarrage applique la migration SQL. Le script de création de compte demande votre e-mail et un mot de passe masqué ; aucun compte ou mot de passe par défaut n’existe. Relancez Vite après avoir créé `.env.local`.

## Ce que fait le panel

- Vue d’ensemble : indicateurs, graphique d’occupation sur six mois, répartition des demandes et prochaines arrivées.
- Demandes : recherche, filtres, ajout manuel, devis, notes privées, statuts, réponse préparée par e-mail et export CSV.
- Calendrier : périodes manuelles, nuits confirmées, libération des dates. Une exclusion PostgreSQL empêche deux séjours de se chevaucher, y compris lors de confirmations simultanées.
- Photothèque : ajout JPG/PNG/WebP, prévisualisation, titres, catégories, ordre, visibilité et suppression. La première photographie publiée de chaque catégorie habille le site.
- Contenu du site : édition de chaque page en français, anglais et néerlandais, aperçu ordinateur/mobile pendant la saisie, publication explicite, liens Instagram et Facebook.
- Réglages : coordonnées, capacité, tarifs saisonniers et publication du calendrier.

Une demande publique reste **À traiter** jusqu’à l’intervention du propriétaire. La confirmation est manuelle et n’envoie pas d’e-mail automatiquement au voyageur. En production, la fonction `submit-enquiry` envoie un récapitulatif au propriétaire via Resend ; la demande reste dans le panel si la notification échoue. Aucun paiement n’est encaissé par le site.

## Hébergement

```sh
npm run build
```

Le dossier `dist/` contient les 18 pages publiques et l’administration. Les liens publics utilisent des URL sans `.html` ; la configuration Nginx fournie sert ces adresses et redirige les anciennes URL. Le workflow GitHub Pages compile avec le préfixe `/location/`.

**Le guide complet de mise en production sur VPS, avec Supabase, Resend, Nginx, HTTPS et la création du compte propriétaire, est dans [docs/PRODUCTION.md](docs/PRODUCTION.md).**

Supabase fournit les données, Auth et Storage. Configurer uniquement les clés publiques `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`, ainsi que `VITE_SITE_ORIGIN`, dans `.env.production.local` ou dans les variables GitHub Actions avant compilation. Ne jamais utiliser une clé secrète ou `service_role` dans le navigateur.

## Référencement

Le site génère six pages statiques dans trois langues, avec URL canoniques, `hreflang`, données structurées Schema.org, aperçus sociaux, sitemap, règles d’indexation et fichier `llms.txt` pour les moteurs génératifs. Les pages publiques restent lisibles sans JavaScript. Les images WebP réduisent le poids initial et le client Supabase public est chargé uniquement lorsqu’une base est configurée.

Les étapes de soumission aux moteurs et les informations locales encore nécessaires sont détaillées dans **[docs/SEO.md](docs/SEO.md)**.

Les tables sont protégées par des règles d’accès : un compte connecté n’est administrateur que si son identifiant figure dans `admin_users`, table non modifiable depuis le site. Les visiteurs ne lisent que les informations du domaine, les photographies publiées et une vue des dates indisponibles sans données de voyageurs. Les demandes publiques passent par une fonction contrôlée, avec validation, identifiant anti-doublon, honeypot et limite de trois demandes par adresse e-mail et par heure.

## Expérience et contenu

Apparitions au défilement, ouverture douce de l’accueil, navigation fixe, galerie au clavier, FAQ et animations respectant la préférence « réduire les mouvements ». Les polices sont locales, aucun outil de suivi publicitaire n’est ajouté.

Le préparateur de séjour sur l’accueil transmet les dates et le nombre de voyageurs au formulaire, qui affiche un récapitulatif actualisé. Des accès directs aux photos, tarifs et itinéraires facilitent la visite. Le raccourci flottant de réservation s’efface devant les formulaires et le menu mobile. Reflets au survol, léger mouvement de la photo d’ouverture sur ordinateur et transitions de pages compatibles avec le navigateur complètent l’expérience, sans animation en boucle ni défilement imposé.

Les illustrations actuelles représentent un domaine imaginaire. Elles doivent être remplacées par les vraies photographies avant la présentation définitive du lieu. Les tarifs, coordonnées précises, histoire détaillée et conditions de séjour restent à renseigner. Les valeurs de repli de la vitrine sont dans `src/site.config.js`, les textes dans `src/translations.js`. Une fois Supabase connecté, les réglages du panel prennent priorité.

## Vérifications

```sh
npx playwright install chromium
npm test
npm run test:db
npm run build -- --base=/location/
```

Les tests navigateur couvrent la vitrine, le panel, les données locales, les formulaires, les photos, les changements de langue et le mobile. La connexion et les demandes sont également vérifiées avec une API simulée. Les tests SQL exécutent la migration réelle sous PostgreSQL PGlite, avec des contrats d’identité et de stockage simulant les schémas fournis par Supabase.

Le démarrage complet de Supabase Auth et Storage avec Docker doit être vérifié sur la machine locale : le cloud de développement a rencontré une limite d’espace pendant l’extraction des images. Les tests SQL ne sont pas présentés comme une validation de ces serveurs.
