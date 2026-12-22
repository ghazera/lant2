import { absolutePageUrl, PUBLIC_PAGES, seoContent } from './seo-content.js';

function setMeta(selector, attribute, value) {
  document.querySelector(selector)?.setAttribute(attribute, value);
}

export function applyRuntimeSeo(page, lang) {
  const language = seoContent[lang], content = language.pages[page];
  if (!content) return;
  const canonical = absolutePageUrl(page, lang);
  document.title = content.title;
  setMeta('meta[name="description"]', 'content', content.description);
  setMeta('link[rel="canonical"]', 'href', canonical);
  setMeta('meta[property="og:locale"]', 'content', language.locale);
  setMeta('meta[property="og:title"]', 'content', content.title);
  setMeta('meta[property="og:description"]', 'content', content.description);
  setMeta('meta[property="og:url"]', 'content', canonical);
  setMeta('meta[name="twitter:title"]', 'content', content.title);
  setMeta('meta[name="twitter:description"]', 'content', content.description);
  setMeta('meta[property="og:image:alt"]', 'content', language.imageAlt);
  setMeta('meta[name="twitter:image:alt"]', 'content', language.imageAlt);
  const script = document.querySelector('#structured-data');
  if (!script) return;
  try {
    const data = JSON.parse(script.textContent), webPage = data['@graph']?.find(item => item['@type'] === 'WebPage');
    if (webPage) Object.assign(webPage, { '@id': `${canonical}#webpage`, url: canonical, name: content.title, description: content.description, inLanguage: language.language });
    const breadcrumb = data['@graph']?.find(item => item['@type'] === 'BreadcrumbList');
    if (breadcrumb) breadcrumb.itemListElement = page === 'index' ? [{ '@type': 'ListItem', position: 1, name: language.nav[0], item: canonical }] : [{ '@type': 'ListItem', position: 1, name: language.nav[0], item: absolutePageUrl('index', lang) }, { '@type': 'ListItem', position: 2, name: language.nav[PUBLIC_PAGES.indexOf(page)], item: canonical }];
    const faq = data['@graph']?.find(item => item['@type'] === 'FAQPage');
    if (faq && page === 'tarifs') faq.mainEntity = language.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
    if (faq && page !== 'tarifs') data['@graph'] = data['@graph'].filter(item => item !== faq);
    script.textContent = JSON.stringify(data).replaceAll('<', '\\u003c');
  } catch {}
}
