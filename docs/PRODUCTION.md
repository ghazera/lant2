# Mise en production sur un VPS

Architecture retenue : Nginx sert le site statique sur `domainedelantuejouls.fr`. Supabase hébergé gère la base, les comptes et les photos. Une fonction Supabase enregistre les demandes et Resend envoie le récapitulatif au propriétaire. Aucun service Docker ou secret Supabase n’est exposé par Nginx.

## 1. Préparer le nom de domaine

Après avoir réservé le domaine, créez chez le registrar :

- un enregistrement `A` pour `domainedelantuejouls.fr` vers l’adresse IPv4 du VPS ;
- un enregistrement `A` pour `www` vers cette même adresse ;
- facultativement, les enregistrements `AAAA` si le VPS dispose d’IPv6 correctement configuré.

Attendez que le DNS réponde avant de demander le certificat HTTPS.

## 2. Créer et migrer Supabase

Créez un projet sur [supabase.com](https://supabase.com), puis relevez dans **Project Settings → API** :

- l’URL du projet, sous la forme `https://VOTRE_REF.supabase.co` ;
- la clé publique `anon` ou `publishable` ;
- la clé `service_role`, à utiliser uniquement dans le terminal de création du compte.

Depuis le dossier du projet, avec Node.js 24 :

```bash
npm ci
npx supabase login
npx supabase link --project-ref VOTRE_REF
npm run db:push
```

La commande `db:push` applique les migrations sans effacer les données existantes. Ne lancez pas `supabase db reset` sur la base de production.

## 3. Activer l’e-mail de notification

Créez un compte sur [resend.com](https://resend.com). Pour la production, ajoutez et vérifiez `domainedelantuejouls.fr` dans Resend, puis créez une clé API d’envoi. L’adresse d’expédition doit appartenir au domaine vérifié, par exemple `reservations@domainedelantuejouls.fr`.

Dans le terminal :

```bash
read -rsp "Clé API Resend : " RESEND_API_KEY; echo
export RESEND_API_KEY
npx supabase secrets set \
  RESEND_API_KEY="$RESEND_API_KEY" \
  EMAIL_FROM="Domaine de Lantuejouls <reservations@domainedelantuejouls.fr>" \
  PUBLIC_SITE_URL="https://domainedelantuejouls.fr" \
  --project-ref VOTRE_REF
unset RESEND_API_KEY
npm run functions:deploy -- --project-ref VOTRE_REF
```

Le destinataire est l’adresse enregistrée dans **Le site & les tarifs → E-mail de contact**. La demande reste enregistrée et visible dans le panel si Resend est indisponible. Pour un premier essai sans domaine vérifié, Resend fournit une adresse d’expédition de test avec des restrictions de destinataire.

## 4. Créer l’accès administrateur

Utilisez la clé `service_role` uniquement dans ce terminal, jamais dans `.env.production.local`, Git ou une variable `VITE_*` :

```bash
export SUPABASE_URL="https://VOTRE_REF.supabase.co"
read -rsp "Clé service_role Supabase : " SUPABASE_SERVICE_ROLE_KEY; echo
export SUPABASE_SERVICE_ROLE_KEY
export PUBLIC_SITE_URL="https://domainedelantuejouls.fr"
npm run admin:create -- --production
unset SUPABASE_SERVICE_ROLE_KEY
```

Saisissez votre e-mail, puis un mot de passe d’au moins 12 caractères. Le script affiche l’identifiant et l’UUID du propriétaire. Il peut aussi attribuer l’accès à un compte Auth existant et réinitialiser son mot de passe.

Connexion : **https://domainedelantuejouls.fr/admin.html**.

## 5. Installer le VPS

Commandes pour Ubuntu/Debian, à exécuter sur le VPS :

```bash
sudo apt update
sudo apt install -y nginx git rsync curl
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
sudo mkdir -p /var/www/lantuejouls/current
sudo git clone https://github.com/ghazera/location.git /var/www/lantuejouls/app
cd /var/www/lantuejouls/app
npm ci
npx playwright install --with-deps chromium
cp .env.example .env.production.local
nano .env.production.local
```

Dans `.env.production.local`, renseignez uniquement les trois valeurs **publiques** :

```dotenv
VITE_SUPABASE_URL=https://VOTRE_REF.supabase.co
VITE_SUPABASE_ANON_KEY=VOTRE_CLE_PUBLIQUE
VITE_SITE_ORIGIN=https://domainedelantuejouls.fr
```

Compilez et publiez :

```bash
cd /var/www/lantuejouls/app
npm test
npm run test:db
npm run build
sudo rsync -a --delete dist/ /var/www/lantuejouls/current/
sudo cp deploy/nginx.conf /etc/nginx/sites-available/lantuejouls.conf
sudo ln -sfn /etc/nginx/sites-available/lantuejouls.conf /etc/nginx/sites-enabled/lantuejouls.conf
sudo nginx -t
sudo systemctl reload nginx
```

Si la configuration par défaut de Nginx intercepte le domaine, désactivez-la avec `sudo rm /etc/nginx/sites-enabled/default`, puis rechargez Nginx.

## 6. Activer HTTPS

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d domainedelantuejouls.fr -d www.domainedelantuejouls.fr
sudo certbot renew --dry-run
```

Ouvrez ensuite l’accueil, envoyez une demande depuis **Tarifs & réservation**, vérifiez sa réception dans le panel et dans la boîte e-mail du propriétaire, puis ajoutez les vraies photos, les tarifs, l’adresse et les liens sociaux.

## 7. Mettre à jour le site

```bash
cd /var/www/lantuejouls/app
git pull
npm ci
npm test
npm run test:db
npm run build
sudo rsync -a --delete dist/ /var/www/lantuejouls/current/
```

Après l’ajout de migrations ou de modifications de la fonction e-mail :

```bash
npx supabase link --project-ref VOTRE_REF
npm run db:push
npm run functions:deploy -- --project-ref VOTRE_REF
```

Sauvegardez la base et le bucket `domain-photos` depuis Supabase. Les fichiers du VPS peuvent être reconstruits depuis Git ; les demandes, comptes et photographies du domaine se trouvent chez Supabase.
