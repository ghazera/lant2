import { basename, dirname } from 'node:path';
import { absolutePageUrl, LANGUAGES, pagePath, PUBLIC_PAGES, seoContent, SITE_ORIGIN } from '../src/seo-content.js';

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const safeJson = value => JSON.stringify(value).replaceAll('<', '\\u003c');

function contextFor(filename) {
  const page = basename(filename, '.html');
  const parent = basename(dirname(filename));
  return { page, lang: LANGUAGES.includes(parent) ? parent : 'fr' };
}

function snapshot(page, lang) {
  const language = seoContent[lang], content = language.pages[page];
  const links = PUBLIC_PAGES.map((item, index) => `<a href="${absolutePageUrl(item, lang)}">${escapeHtml(language.nav[index])}</a>`).join('');
  return `<div id="app" data-static-content>
    <a class="seo-skip" href="#seo-main">${lang === 'fr' ? 'Aller au contenu' : lang === 'nl' ? 'Naar inhoud' : 'Skip to content'}</a>
    <header class="seo-header"><a href="${absolutePageUrl('index', lang)}" class="seo-brand">Domaine de Lantuejouls</a><nav aria-label="Navigation">${links}</nav></header>
    <main id="seo-main" class="seo-main"><article><p class="seo-place">Saint-Cirgues · Lot · France</p><h1>${escapeHtml(content.h1)}</h1><p class="seo-lead">${escapeHtml(content.lead)}</p><section><h2>${escapeHtml(content.section[0])}</h2><p>${escapeHtml(content.section[1])}</p><ul>${content.facts.map(fact => `<li>${escapeHtml(fact)}</li>`).join('')}</ul></section><a class="seo-action" href="${absolutePageUrl('tarifs', lang)}">${escapeHtml(language.nav[3])}</a></article></main>
    <footer class="seo-footer"><p>Domaine de Lantuejouls · Saint-Cirgues · Lot (46) · France</p></footer>
  </div>`;
}

function schema(page, lang) {
  const language = seoContent[lang], content = language.pages[page], url = absolutePageUrl(page, lang);
  const amenities = {
    fr: ['Piscine', 'Espaces extérieurs', 'Salon commun', 'Salle de jeux'],
    en: ['Swimming pool', 'Outdoor spaces', 'Shared living room', 'Games room'],
    nl: ['Zwembad', 'Buitenruimtes', 'Gemeenschappelijke woonkamer', 'Speelkamer'],
  }[lang];
  const lodging = {
    '@type': 'LodgingBusiness', '@id': `${SITE_ORIGIN}/#domaine`, name: 'Domaine de Lantuejouls', url: `${SITE_ORIGIN}/`,
    description: language.pages.index.description,
    image: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/images/manoir.webp`, width: 1536, height: 1024, caption: 'Illustration d’ambiance du Domaine de Lantuejouls' },
    address: { '@type': 'PostalAddress', addressLocality: 'Saint-Cirgues', addressRegion: 'Lot, Occitanie', addressCountry: 'FR' },
    knowsLanguage: ['fr', 'en', 'nl'],
    amenityFeature: amenities.map(name => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
    additionalProperty: { '@type': 'PropertyValue', name: lang === 'fr' ? 'Capacité maximale indicative' : lang === 'nl' ? 'Indicatieve maximale capaciteit' : 'Indicative maximum capacity', value: lang === 'fr' ? '15 personnes' : lang === 'nl' ? '15 gasten' : '15 guests' },
    potentialAction: { '@type': 'CommunicateAction', name: language.nav[3], target: { '@type': 'EntryPoint', urlTemplate: absolutePageUrl('tarifs', lang), inLanguage: language.language } },
  };
  const graph = [
    lodging,
    { '@type': 'WebSite', '@id': `${SITE_ORIGIN}/#website`, url: `${SITE_ORIGIN}/`, name: 'Domaine de Lantuejouls', inLanguage: ['fr-FR', 'en-GB', 'nl-NL'], publisher: { '@id': `${SITE_ORIGIN}/#domaine` } },
    { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: content.title, description: content.description, dateModified: '2026-10-13', inLanguage: language.language, isPartOf: { '@id': `${SITE_ORIGIN}/#website` }, about: { '@id': `${SITE_ORIGIN}/#domaine` }, primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/images/manoir.webp`, width: 1536, height: 1024, caption: 'Illustration d’ambiance du Domaine de Lantuejouls' }, breadcrumb: { '@id': `${url}#breadcrumb` } },
    { '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`, itemListElement: page === 'index' ? [{ '@type': 'ListItem', position: 1, name: language.nav[0], item: url }] : [{ '@type': 'ListItem', position: 1, name: language.nav[0], item: absolutePageUrl('index', lang) }, { '@type': 'ListItem', position: 2, name: language.nav[PUBLIC_PAGES.indexOf(page)], item: url }] },
  ];
  if (page === 'index' || page === 'tarifs') graph.push({ '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: language.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) });
  return { '@context': 'https://schema.org', '@graph': graph };
}

function head(page, lang) {
  const language = seoContent[lang], content = language.pages[page], canonical = absolutePageUrl(page, lang), hero = `${SITE_ORIGIN}/images/manoir.webp`, social = `${SITE_ORIGIN}/images/social.jpg`;
  const alternates = LANGUAGES.map(code => `<link rel="alternate" hreflang="${seoContent[code].language}" href="${absolutePageUrl(page, code)}">`).join('\n');
  return `<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
  <meta name="author" content="Domaine de Lantuejouls">
  <meta name="geo.region" content="FR-46"><meta name="geo.placename" content="Saint-Cirgues, Lot">
  <link rel="canonical" href="${canonical}">
  ${alternates}
  <link rel="alternate" hreflang="x-default" href="${absolutePageUrl(page, 'fr')}">
  <link rel="sitemap" type="application/xml" href="${SITE_ORIGIN}/sitemap.xml">
  <link rel="preload" as="image" href="${hero}" type="image/webp" fetchpriority="high">
  <meta property="og:type" content="website"><meta property="og:site_name" content="Domaine de Lantuejouls">
  ${LANGUAGES.filter(code => code !== lang).map(code => `<meta property="og:locale:alternate" content="${seoContent[code].locale}">`).join('')}
  <meta property="og:locale" content="${language.locale}"><meta property="og:title" content="${escapeHtml(content.title)}">
  <meta property="og:description" content="${escapeHtml(content.description)}"><meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${social}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Illustration d’ambiance du Domaine de Lantuejouls dans le Lot">
  <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(content.title)}"><meta name="twitter:description" content="${escapeHtml(content.description)}"><meta name="twitter:image" content="${social}"><meta name="twitter:image:alt" content="Illustration d’ambiance du Domaine de Lantuejouls dans le Lot">
  <script type="application/ld+json" id="structured-data">${safeJson(schema(page, lang))}</script>
  <style id="static-content-style">[data-static-content]{font:16px/1.65 Georgia,serif;color:#303c2d;background:#f8f6f0;min-height:100vh}.seo-skip{position:absolute;left:-9999px}.seo-skip:focus{left:1rem;top:1rem}.seo-header{display:flex;align-items:center;justify-content:space-between;gap:2rem;padding:1.4rem max(5vw,1rem);background:#fffefa;border-bottom:1px solid #e4e3d9}.seo-brand{font-size:1.6rem;color:inherit;text-decoration:none}.seo-header nav{display:flex;flex-wrap:wrap;gap:1.4rem}.seo-header nav a,.seo-action{color:inherit}.seo-main{max-width:74rem;margin:auto;padding:clamp(4rem,9vw,8rem) max(5vw,1rem)}.seo-main article{max-width:52rem}.seo-place{font:600 .7rem sans-serif;letter-spacing:.16em;text-transform:uppercase}.seo-main h1{font-size:clamp(2.7rem,7vw,5.2rem);line-height:1.02;font-weight:400;margin:.6rem 0 1.5rem}.seo-lead{font-size:1.2rem}.seo-main section{margin:4rem 0 2rem}.seo-main li{margin:.45rem 0}.seo-action{display:inline-block;background:#4c583f;color:white;padding:1rem 1.4rem;text-decoration:none}.seo-footer{padding:2rem max(5vw,1rem);border-top:1px solid #e4e3d9}@media(max-width:760px){.seo-header nav{display:none}}</style>`;
}

export function seoPlugin() {
  return {
    name: 'lantuejouls-static-seo',
    enforce: 'pre',
    transformIndexHtml(html, context) {
      const { page, lang } = contextFor(context.filename);
      if (!PUBLIC_PAGES.includes(page)) return html;
      const content = seoContent[lang].pages[page];
      return html
        .replace(/<html lang="[^"]+">/, `<html lang="${lang}">`)
        .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(content.title)}</title>`)
        .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(content.description)}">`)
        .replace('</head>', `${head(page, lang)}\n</head>`)
        .replace('<div id="app"></div>', snapshot(page, lang));
    },
  };
}
