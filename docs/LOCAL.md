# Tester le domaine sur votre ordinateur

## 1. Voir le site et le panel tout de suite

Installez Node.js 24, puis ouvrez un terminal sur votre ordinateur :

```sh
git clone https://github.com/ghazera/location.git
cd location
npm ci
npm run dev
```

Si vous avez déjà le dépôt, utilisez `git pull` à la place de `git clone`.

- Site : http://localhost:5173/
- Administration : http://localhost:5173/admin.html

Sans configuration de base, le panel démarre en **démonstration**, sans compte. Les noms et séjours sont fictifs. Vous pouvez ajouter et confirmer une demande, changer les tarifs, bloquer des dates, importer une photo et la masquer. Les modifications persistent dans votre navigateur grâce à IndexedDB.

Le bouton **Voir le site** ouvre l’aperçu de ces modifications. Elles ne changent pas le site public et ne sont jamais copiées dans la vraie base. Pour recommencer la démonstration à zéro, effacez les données du site dans les paramètres de votre navigateur.

## 2. Tester la vraie base et la connexion administrateur

Installez **Docker Desktop**, démarrez-le et prévoyez au moins 15 Go d’espace libre pour les images et la base. Aucun compte Supabase hébergé n’est nécessaire.

Dans le dossier `location`, lancez :

```sh
npm run db:start
npm run setup:local
npm run admin:create
```

Le premier lancement télécharge les services Supabase et peut prendre quelques minutes. Le schéma SQL et les protections d’accès sont appliqués automatiquement.

`setup:local` crée `.env.local` avec l’adresse et la clé **publique** de la base locale. Le script ne remplace pas une configuration distante existante. Ce fichier est ignoré par Git.

`admin:create` vous demande un e-mail et un mot de passe d’au moins 12 caractères. Le mot de passe est saisi de manière masquée ; aucun compte par défaut n’est créé. Ce script n’accepte qu’une base sur `localhost` ou `127.0.0.1`. Il utilise la clé d’administration locale uniquement côté Node.js, puis ajoute explicitement votre compte à la liste des propriétaires autorisés.

Arrêtez le serveur du site avec **Ctrl+C**, puis relancez :

```sh
npm run dev
```

Ouvrez http://localhost:5173/admin.html et connectez-vous avec le compte créé. La page n’affiche plus les données fictives.

Pour consulter les tables depuis l’interface locale Supabase, ouvrez http://127.0.0.1:54323. Le formulaire public est sur http://localhost:5173/tarifs.html.

## 3. Un test complet en quelques minutes

1. Ouvrez l’administration et ajoutez vos coordonnées dans **Le site & les tarifs**.
2. Dans un autre onglet, remplissez le formulaire public avec des dates futures et envoyez la demande.
3. Rechargez l’administration : la demande apparaît **À traiter**.
4. Ouvrez la demande, ajoutez un devis et des notes privées, choisissez **Confirmée**, puis enregistrez.
5. Consultez **Disponibilités** : les nuits sont bloquées. Rechargez le site public : elles sont également indisponibles, sans aucun nom de voyageur affiché.
6. Annulez la demande : les nuits redeviennent libres.
7. Dans **Photothèque**, ajoutez une photo dans la catégorie **Le manoir**, puis rechargez l’accueil public : la nouvelle image habille la page.

Deux confirmations qui se chevauchent sont refusées par la base, même si elles arrivent simultanément. Le jour de départ reste disponible pour un autre séjour. Les notes, motifs de fermeture et coordonnées des voyageurs sont privés.

Les formulaires enregistrent une **demande**, jamais une réservation confirmée automatiquement. Le bouton **Répondre par e-mail** prépare une réponse dans votre messagerie. En production, la fonction Supabase et Resend envoient aussi un récapitulatif de chaque nouvelle demande au propriétaire ; leur configuration est décrite dans [PRODUCTION.md](PRODUCTION.md). Le montant affiché sur le tableau de bord correspond aux devis confirmés, pas à des paiements encaissés.

## 4. Arrêter ou mettre à jour

```sh
npm run db:stop
```

Les données locales sont conservées. Après une mise à jour du code, appliquez les nouvelles migrations sans effacer vos données :

```sh
git pull
npm ci
npm run db:start
npm run db:migrate
```

Ne lancez pas `supabase db reset` sur une base contenant des données à conserver.

## 5. Tests et production

```sh
npx playwright install chromium
npm test
npm run test:db
npm run build
```

Les tests navigateur lancent leurs propres serveurs sur 5180 et 5181. Les tests de connexion utilisent une API simulée ; les tests SQL exécutent la migration et les règles d’accès avec le moteur PostgreSQL PGlite. Ils ne remplacent pas le test complet de Supabase Auth et Storage avec Docker.

Pour héberger les vraies données ultérieurement, créez un projet Supabase, appliquez la migration et créez un compte dans Auth. Ajoutez son UUID à `public.admin_users` depuis l’éditeur SQL, avec un compte autorisé. Dans les variables GitHub Actions du dépôt, renseignez uniquement `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (clé publique/publishable). Relancez ensuite le workflow Pages. Ne placez jamais une clé `service_role` ou secrète dans les variables `VITE_*`.

Sans ces deux variables, GitHub Pages continue de servir la vitrine et le panel de démonstration. Une base locale n’est jamais accessible depuis le site public GitHub Pages.
