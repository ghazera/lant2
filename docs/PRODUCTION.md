# Mise en production sur un VPS vierge avec Supabase auto-hébergé

Architecture : Nginx sert le site statique. Docker Compose exécute Supabase, PostgreSQL, Auth, Storage et la fonction de demande de réservation. Les photos sont stockées sur le VPS. Resend envoie uniquement la notification e-mail au propriétaire.

Le site peut d’abord être utilisé avec `http://IP_DU_VPS`. Le nom de domaine et HTTPS sont ajoutés ensuite. Remplacez `IP_DU_VPS` dans toutes les commandes par l’adresse IPv4 publique du serveur.

## 1. Vérifier le serveur

Système conseillé : Ubuntu 24.04 LTS ou Debian 12/13, avec un utilisateur disposant de `sudo`.

```bash
free -h
nproc
df -h /
```

Supabase demande au minimum 4 Go de RAM, 2 CPU et 40 Go SSD. Pour une marge confortable : 8 Go de RAM, 4 CPU et 80 Go SSD.

## 2. Installer les outils et télécharger le site

La version du dépôt GitHub doit contenir `supabase/functions/submit-enquiry/index.ts`, `deploy/nginx.conf` et l’option `--allow-http` de `scripts/create-admin.mjs`.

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
```

## 3. Installer Supabase auto-hébergé

Les commandes suivantes utilisent la version `self-hosted/v0.8.6`, conformément au guide officiel de Supabase.

```bash
sudo mkdir -p /opt/supabase
sudo chown "$USER":"$USER" /opt/supabase
cd /opt/supabase
curl -fsSL https://supabase.link/setup.sh -o setup.sh
less setup.sh
sh setup.sh --ref self-hosted/v0.8.6
```

Répondre aux questions avec les valeurs suivantes :

```text
SUPABASE_PUBLIC_URL : http://IP_DU_VPS
API_EXTERNAL_URL    : http://IP_DU_VPS/auth/v1
SITE_URL            : http://IP_DU_VPS
PROXY_DOMAIN        : valeur proposée, sans effet tant que le proxy Docker n’est pas activé
```

Le script installe Docker, télécharge Supabase et génère les mots de passe et clés. Si le compte vient d’être ajouté au groupe `docker`, fermer la session SSH et se reconnecter avant de continuer.

Avant le premier démarrage, désactiver les inscriptions publiques et limiter les ports PostgreSQL au VPS :

```bash
cd /opt/supabase/supabase-project
sed -i 's/^DISABLE_SIGNUP=.*/DISABLE_SIGNUP=true/' .env
sed -i \
  -e 's|- ${POSTGRES_PORT}:5432|- 127.0.0.1:${POSTGRES_PORT}:5432|' \
  -e 's|- ${POOLER_PROXY_PORT_TRANSACTION}:6543|- 127.0.0.1:${POOLER_PROXY_PORT_TRANSACTION}:6543|' \
  docker-compose.yml
sed -i 's|- ${API_GW_HTTP_PORT:-${KONG_HTTP_PORT:-8000}}:8000/tcp|- 127.0.0.1:${API_GW_HTTP_PORT:-${KONG_HTTP_PORT:-8000}}:8000/tcp|' docker-compose.yml
docker compose config >/dev/null
sh run.sh start
docker compose ps
sh run.sh secrets
```

Les services doivent passer à `Up (healthy)`. Conserver précieusement la sortie de `sh run.sh secrets` dans un gestionnaire de mots de passe :

- `DASHBOARD_PASSWORD` : Studio, avec l’utilisateur `supabase` par défaut ;
- `SUPABASE_PUBLISHABLE_KEY` : clé publique du site ;
- `SUPABASE_SECRET_KEY` : clé secrète pour la création de l’administrateur ;
- `POSTGRES_PASSWORD` : sauvegarde et administration de PostgreSQL.

Studio reste limité au VPS. Pour l’ouvrir, lancer `ssh -L 8000:127.0.0.1:8000 root@IP_DU_VPS` depuis son ordinateur, puis visiter **http://127.0.0.1:8000**. Ne jamais lancer `reset.sh` sur une installation contenant des données : cette commande supprime la base et les photos.

## 4. Appliquer les migrations du domaine

Le port 5432 est celui du pooler Supavisor. Son identifiant de locataire doit être ajouté au nom d’utilisateur PostgreSQL.

```bash
cd /opt/supabase/supabase-project
POSTGRES_PASSWORD=$(sed -n 's/^POSTGRES_PASSWORD=//p' .env)
POOLER_TENANT_ID=$(sed -n 's/^POOLER_TENANT_ID=//p' .env)
cd /var/www/lantuejouls/app
npx supabase db push \
  --db-url "postgresql://postgres.${POOLER_TENANT_ID}:${POSTGRES_PASSWORD}@127.0.0.1:5432/postgres?sslmode=disable" \
  --yes
unset POSTGRES_PASSWORD POOLER_TENANT_ID
```

Cette commande applique les tables, politiques de sécurité, fonctions SQL et le bucket `domain-photos`. Ne pas lancer `supabase db reset` en production.

Créer ensuite la configuration publique du site :

```bash
cd /var/www/lantuejouls/app
cp .env.example .env.production.local
nano .env.production.local
```

Contenu :

```dotenv
VITE_SUPABASE_URL=http://IP_DU_VPS
VITE_SUPABASE_ANON_KEY=CLE_SUPABASE_PUBLISHABLE_KEY
VITE_SITE_ORIGIN=http://IP_DU_VPS
```

Ce fichier ne doit contenir aucune clé secrète ou `service_role`.

## 5. Créer l’accès propriétaire

```bash
cd /var/www/lantuejouls/app
export SUPABASE_URL="http://IP_DU_VPS"
read -rsp "Clé SUPABASE_SECRET_KEY : " SUPABASE_SERVICE_ROLE_KEY; echo
export SUPABASE_SERVICE_ROLE_KEY
export PUBLIC_SITE_URL="http://IP_DU_VPS"
npm run admin:create -- --production --allow-http
unset SUPABASE_SERVICE_ROLE_KEY
```

Saisir l’adresse e-mail du propriétaire, puis un mot de passe d’au moins 12 caractères. Le script confirme le compte, l’ajoute à `admin_users` et affiche son UUID.

Identifiants du panel :

- adresse : **http://IP_DU_VPS/admin.html** après la publication du site ;
- identifiant : l’adresse e-mail saisie ;
- mot de passe : celui choisi dans le terminal.

L’option `--allow-http` sert uniquement à cette installation initiale par IP. Elle doit disparaître des commandes une fois HTTPS actif.

## 6. Activer la fonction de réservation et Resend

Créer un compte sur [resend.com](https://resend.com), puis une clé API avec la permission d’envoi. Sans nom de domaine, utiliser l’expéditeur de test `onboarding@resend.dev` : Resend limite alors l’envoi à l’adresse associée au compte Resend.

Copier la fonction dans Supabase :

```bash
mkdir -p /opt/supabase/supabase-project/volumes/functions/submit-enquiry
cp /var/www/lantuejouls/app/supabase/functions/submit-enquiry/index.ts \
  /opt/supabase/supabase-project/volumes/functions/submit-enquiry/index.ts
cd /opt/supabase/supabase-project
nano .env.functions
```

Contenu :

```dotenv
RESEND_API_KEY=re_VOTRE_CLE_RESEND
PUBLIC_SITE_URL=http://IP_DU_VPS
EMAIL_FROM=Domaine de Lantuejouls <onboarding@resend.dev>
```

Puis :

```bash
chmod 600 .env.functions
nano docker-compose.yml
```

Dans le service `functions:`, juste sous `container_name: supabase-edge-functions`, ajouter :

```yaml
    env_file:
      - .env.functions
```

Supabase fournit déjà `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` à la fonction via le réseau Docker. Recréer le service pour charger le fichier d’environnement :

```bash
cd /opt/supabase/supabase-project
docker compose config >/dev/null
sh run.sh recreate functions
docker compose ps functions
```

Le destinataire des notifications est l’adresse renseignée dans **Le site & les tarifs → E-mail de contact** du panel. Une demande reste enregistrée dans le panel même si Resend ne peut pas envoyer l’e-mail.

## 7. Compiler et publier le site

```bash
cd /var/www/lantuejouls/app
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
sudo ufw status verbose
```

La liaison de PostgreSQL à `127.0.0.1` est indispensable : Docker peut publier ses ports indépendamment d’UFW. Ne pas ouvrir 5432 ou 6543.

Adresses temporaires :

- site : **http://IP_DU_VPS** ;
- administration du domaine : **http://IP_DU_VPS/admin.html** ;
- API Supabase : **http://IP_DU_VPS** via Nginx ;
- Studio : **http://127.0.0.1:8000** pendant le tunnel SSH indiqué plus haut.

Le HTTP convient seulement à la mise en route. Les identifiants du panel et de Studio doivent être protégés par HTTPS avant une utilisation régulière.

## 8. Vérifier le fonctionnement réel

Dans le panel, renseigner d’abord l’e-mail de contact, le téléphone, l’adresse et les tarifs. Puis vérifier :

1. connexion au panel avec l’e-mail et le mot de passe choisis ;
2. ajout d’une photo et affichage sur le site après publication ;
3. envoi d’une demande depuis **Tarifs & réservation** ;
4. présence de la demande dans le panel et réception de l’e-mail Resend ;
5. confirmation manuelle de la demande ;
6. apparition des dates dans le calendrier public et impossibilité de réserver un chevauchement ;
7. affichage correct en français, anglais et néerlandais, sur téléphone et ordinateur.

En cas d’erreur :

```bash
cd /opt/supabase/supabase-project
docker compose ps
sh run.sh logs functions
sh run.sh logs storage
sh run.sh logs auth
```

Pour vérifier que la fonction démarre sans créer de demande :

```bash
read -rp "Clé SUPABASE_PUBLISHABLE_KEY : " SUPABASE_PUBLISHABLE_KEY
curl -X POST http://127.0.0.1:8000/functions/v1/submit-enquiry \
  -H "apikey: ${SUPABASE_PUBLISHABLE_KEY}" \
  -H 'Content-Type: application/json' \
  -d '{"website":"controle-technique"}'
unset SUPABASE_PUBLISHABLE_KEY
```

La réponse attendue est `{"ok":true}`.

## 9. Sauvegarder la base, les photos et les clés

```bash
sudo install -d -m 700 /var/backups/lantuejouls
cd /opt/supabase/supabase-project
docker compose exec -T db pg_dump -U postgres -d postgres \
  | sudo tee "/var/backups/lantuejouls/database-$(date +%F).sql" >/dev/null
sudo tar -C /opt/supabase/supabase-project/volumes \
  -czf "/var/backups/lantuejouls/photos-$(date +%F).tar.gz" storage
sudo cp .env "/var/backups/lantuejouls/supabase-env-$(date +%F)"
```

Copier régulièrement ces sauvegardes sur une autre machine. Le fichier `.env` contient tous les secrets et doit rester dans le répertoire de sauvegarde accessible au seul administrateur.

## 10. Ajouter ensuite le nom de domaine et HTTPS

Créer chez le registrar trois enregistrements `A` vers l’IPv4 du VPS :

- `domainedelantuejouls.fr` ;
- `www.domainedelantuejouls.fr` ;
- `api.domainedelantuejouls.fr`.

Dans `/etc/nginx/sites-available/lantuejouls.conf`, remplacer `server_name _;` par :

```nginx
server_name domainedelantuejouls.fr www.domainedelantuejouls.fr;
```

Créer `/etc/nginx/sites-available/supabase.conf` :

```nginx
server {
    listen 80;
    server_name api.domainedelantuejouls.fr;
    client_max_body_size 10m;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Activer ce site et limiter la passerelle Supabase au loopback. Dans `/opt/supabase/supabase-project/docker-compose.yml`, remplacer le port du service `api-gw` :

```yaml
      - ${API_GW_HTTP_PORT:-${KONG_HTTP_PORT:-8000}}:8000/tcp
```

par :

```yaml
      - 127.0.0.1:${API_GW_HTTP_PORT:-${KONG_HTTP_PORT:-8000}}:8000/tcp
```

Puis mettre à jour toutes les URL :

```bash
sudo ln -sfn /etc/nginx/sites-available/supabase.conf /etc/nginx/sites-enabled/supabase.conf
sudo nginx -t
sudo systemctl reload nginx

cd /opt/supabase/supabase-project
nano .env
```

```dotenv
SUPABASE_PUBLIC_URL=https://api.domainedelantuejouls.fr
API_EXTERNAL_URL=https://api.domainedelantuejouls.fr/auth/v1
SITE_URL=https://domainedelantuejouls.fr
PROXY_DOMAIN=api.domainedelantuejouls.fr
```

Dans `.env.functions`, remplacer `PUBLIC_SITE_URL` par `https://domainedelantuejouls.fr`. Après vérification du domaine dans Resend, remplacer également `EMAIL_FROM` par `Domaine de Lantuejouls <reservations@domainedelantuejouls.fr>`.

Dans `/var/www/lantuejouls/app/.env.production.local` :

```dotenv
VITE_SUPABASE_URL=https://api.domainedelantuejouls.fr
VITE_SUPABASE_ANON_KEY=CLE_SUPABASE_PUBLISHABLE_KEY
VITE_SITE_ORIGIN=https://domainedelantuejouls.fr
```

Appliquer la configuration et les certificats :

```bash
cd /opt/supabase/supabase-project
sh run.sh recreate

cd /var/www/lantuejouls/app
npm run build
rsync -a --delete dist/ /var/www/lantuejouls/current/

sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx \
  -d domainedelantuejouls.fr \
  -d www.domainedelantuejouls.fr \
  -d api.domainedelantuejouls.fr
sudo certbot renew --dry-run
```

Vérifier ensuite le site, Studio et une nouvelle demande en HTTPS. L’administration devient **https://domainedelantuejouls.fr/admin.html** et Studio **https://api.domainedelantuejouls.fr**.

## 11. Mettre à jour le site

```bash
cd /var/www/lantuejouls/app
git pull
npm ci
npm run test:db
npm run build
rsync -a --delete dist/ /var/www/lantuejouls/current/
```

Après ajout d’une migration, reprendre la commande `supabase db push` de la section 4. Après modification de la fonction, la copier à nouveau dans `volumes/functions/submit-enquiry/` puis exécuter `sh run.sh restart functions`. Après modification de `.env.functions`, utiliser `sh run.sh recreate functions`.
