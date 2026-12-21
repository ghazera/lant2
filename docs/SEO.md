# Référencement SEO et GEO

Le build publie 18 pages indexables : six pages en français, six en anglais sous `/en/` et six en néerlandais sous `/nl/`. Chaque page possède un titre, une description, une URL canonique, les liens `hreflang`, des balises Open Graph/Twitter, un contenu HTML disponible avant JavaScript et des données structurées Schema.org.

## Après chaque mise en ligne

1. Vérifier que `https://ghazera.github.io/location/sitemap.xml` répond correctement.
2. Ajouter la propriété `https://ghazera.github.io/location/` dans Google Search Console puis soumettre `sitemap.xml`.
3. Importer la propriété dans Bing Webmaster Tools et soumettre le même sitemap.
4. Demander l’indexation de l’accueil, de la page Domaine et de la page Tarifs après une modification importante.

Le fichier `llms.txt` fournit aux moteurs génératifs une synthèse factuelle, les pages officielles et les limites des informations encore provisoires. Il complète le contenu visible et les données structurées ; il ne remplace pas une page claire et vérifiable.

## Informations qui manquent encore

Le référencement local progressera nettement lorsque le domaine disposera de coordonnées vérifiées, de vraies photographies, de tarifs, de l’adresse précise et, si possible, d’une fiche Google Business Profile. Ne pas publier une adresse, un téléphone, des avis ou des coordonnées GPS approximatifs.

Les images actuelles sont explicitement déclarées comme illustrations d’ambiance. Dès que les photographies officielles sont disponibles, les remplacer dans l’administration et créer une nouvelle image sociale `public/images/social.jpg` au format 1200 × 630.

## Changement de domaine

Les URL officielles utilisent actuellement `https://ghazera.github.io/location`. Lors du passage à un nom de domaine propre, modifier `SITE_ORIGIN` dans `src/seo-content.js`, les URL de `public/robots.txt`, `public/sitemap.xml` et `public/llms.txt`, puis reconstruire le site.

## Contrôle local

```sh
npm test -- tests/seo.spec.js
npm run build -- --base=/location/
```

Les tests contrôlent les 18 titres et URL canoniques, les trois langues, le contenu statique, les données structurées, les fichiers destinés aux robots et le poids des images optimisées.
