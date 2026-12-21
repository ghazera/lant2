# Mise en production sur un VPS vierge

Architecture retenue : Nginx sert le site statique. Supabase hébergé gère la base, les comptes et les photos. Une fonction Supabase enregistre les demandes et Resend envoie le récapitulatif au propriétaire. Docker n’est pas nécessaire sur le VPS.

Le site peut d’abord être utilisé avec `http://IP_DU_VPS`. Le nom de domaine et HTTPS sont ajoutés à la fin, lorsque le domaine est réservé.

## 1. Installer Ubuntu/Debian et télécharger le projet

Remplacez `IP_DU_VPS` dans toutes les commandes par l’adresse IPv4 publique du serveur. Connectez-vous au VPS avec un utilisateur disposant de `sudo`, puis exécutez :

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y nginx git rsync curl ufw
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
node --version
npm --version

sudo mkdir -p /var/www/lantuejouls/current
sudo chown -R "$USER":"$USER" /var/www/lantuejouls
git clone https://github.com/ghazera/lant2.git /var/www/lantuejouls/app
cd /var/www/lantuejouls/app
npm ci
npx playwright install --with-deps chromium
```

## 2. Créer et migrer Supabase

Créez un projet sur [supabase.com](https://supabase.com), puis relevez dans **Project Settings → API** :

- l’URL du projet, sous la forme `https://VOTRE_REF.supabase.co` ;
- la clé publique `anon` ou `publishable` ;
- la clé `service_role`, utilisée uniquement dans le terminal de création du compte.

Toujours sur le VPS :

```bash
cd /var/www/lantuejouls/app
npx supabase login
npx supabase link --project-ref VOTRE_REF
npm run db:push
cp .env.example .env.production.local
nano .env.production.local
```

`npx supabase login` affiche une adresse et un code à utiliser dans votre navigateur. Dans `.env.production.local`, renseignez uniquement les trois valeurs **publiques** :

```dotenv
VITE_SUPABASE_URL=https://VOTRE_REF.supabase.co
VITE_SUPABASE_ANON_KEY=VOTRE_CLE_PUBLIQUE
VITE_SITE_ORIGIN=http://IP_DU_VPS
```

La commande `db:push` applique les migrations sans effacer les données existantes. Ne lancez pas `supabase db reset` sur la base de production.

## 3. Créer l’accès administrateur

Utilisez la clé `service_role` uniquement dans ce terminal, jamais dans `.env.production.local`, Git ou une variable `VITE_*` :

```bash
cd /var/www/lantuejouls/app
export SUPABASE_URL="https://VOTRE_REF.supabase.co"
read -rsp "Clé service_role Supabase : " SUPABASE_SERVICE_ROLE_KEY; echo
export SUPABASE_SERVICE_ROLE_KEY
export PUBLIC_SITE_URL="http://IP_DU_VPS"
npm run admin:create -- --production
unset SUPABASE_SERVICE_ROLE_KEY
```

Saisissez votre e-mail, puis un mot de passe d’au moins 12 caractères. Le script affiche l’identifiant et l’UUID du propriétaire. Il peut aussi attribuer l’accès à un compte Auth existant et réinitialiser son mot de passe.

Connexion temporaire : **http://IP_DU_VPS/admin.html**.

## 4. Activer l’e-mail de notification

Créez un compte sur [resend.com](https://resend.com) et une clé API d’envoi. Sans nom de domaine, conservez l’expéditeur de test `Domaine de Lantuejouls <onboarding@resend.dev>` utilisé par défaut. Resend limite alors les destinataires, généralement à l’adresse du compte Resend.

```bash
cd /var/www/lantuejouls/app
read -rsp "Clé API Resend : " RESEND_API_KEY; echo
export RESEND_API_KEY
npx supabase secrets set \
  RESEND_API_KEY="$RESEND_API_KEY" \
  PUBLIC_SITE_URL="http://IP_DU_VPS" \
  --project-ref VOTRE_REF
unset RESEND_API_KEY
npm run functions:deploy -- --project-ref VOTRE_REF
```

Le destinataire est l’adresse enregistrée dans **Le site & les tarifs → E-mail de contact**. La demande reste enregistrée et visible dans le panel si Resend est indisponible.

Après la réservation du domaine, vérifiez-le dans Resend et définissez un expéditeur définitif :

```bash
npx supabase secrets set \
  EMAIL_FROM="Domaine de Lantuejouls <reservations@domainedelantuejouls.fr>" \
  PUBLIC_SITE_URL="https://domainedelantuejouls.fr" \
  --project-ref VOTRE_REF
```

## 5. Compiler et configurer Nginx

```bash
cd /var/www/lantuejouls/app
npm test
npm run test:db
npm run build
rsync -a --delete dist/ /var/www/lantuejouls/current/

sudo rm -f /etc/nginx/sites-enabled/default
sudo cp deploy/nginx.conf /etc/nginx/sites-available/lantuejouls.conf
sudo ln -sfn /etc/nginx/sites-available/lantuejouls.conf /etc/nginx/sites-enabled/lantuejouls.conf
sudo nginx -t
sudo systemctl reload nginx

sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable
```

La configuration `deploy/nginx.conf` utilise `server_name _;` et répond donc à l’adresse IP comme au futur domaine. Ouvrez **http://IP_DU_VPS**, puis envoyez une demande depuis **Tarifs & réservation** et vérifiez sa présence dans le panel.

L’accès administrateur par simple HTTP convient uniquement à la configuration initiale. Activez HTTPS avant d’utiliser régulièrement le panel ou de communiquer l’adresse publiquement.

## 6. Ajouter le nom de domaine et HTTPS

Après avoir réservé le domaine, créez chez le registrar :

- un enregistrement `A` pour `domainedelantuejouls.fr` vers l’adresse IPv4 du VPS ;
- un enregistrement `A` pour `www` vers cette même adresse ;
- facultativement, les enregistrements `AAAA` si le VPS dispose d’IPv6 correctement configuré.

Modifiez `server_name` dans la configuration Nginx :

```bash
sudo nano /etc/nginx/sites-available/lantuejouls.conf
```

Remplacez :

```nginx
server_name _;
```

par :

```nginx
server_name domainedelantuejouls.fr www.domainedelantuejouls.fr;
```

Puis configurez l’adresse publique, recompilez et activez le certificat :

```bash
cd /var/www/lantuejouls/app
nano .env.production.local
# VITE_SITE_ORIGIN=https://domainedelantuejouls.fr
npm run build
rsync -a --delete dist/ /var/www/lantuejouls/current/

sudo nginx -t
sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d domainedelantuejouls.fr -d www.domainedelantuejouls.fr
sudo certbot renew --dry-run

npx supabase secrets set PUBLIC_SITE_URL="https://domainedelantuejouls.fr" --project-ref VOTRE_REF
```

L’administration devient **https://domainedelantuejouls.fr/admin.html**. Ajoutez ensuite les vraies photos, les tarifs, l’adresse et les liens sociaux.

## 7. Mettre à jour le site

```bash
cd /var/www/lantuejouls/app
git pull
npm ci
npm test
npm run test:db
npm run build
rsync -a --delete dist/ /var/www/lantuejouls/current/
```

Après l’ajout de migrations ou de modifications de la fonction e-mail :

```bash
npx supabase link --project-ref VOTRE_REF
npm run db:push
npm run functions:deploy -- --project-ref VOTRE_REF
```

Sauvegardez la base et le bucket `domain-photos` depuis Supabase. Les fichiers du VPS peuvent être reconstruits depuis Git ; les demandes, comptes et photographies du domaine se trouvent chez Supabase.
