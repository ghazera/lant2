import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import './style.css';
import { site } from './site.config.js';
import { translations } from './translations.js';
import { backendConfigured, loadPublicContent, sendEnquiry } from './public-backend.js';
import { enhanceExperience } from './experience.js';
import { enhanceStayJourney, readStayDetails } from './stay-journey.js';
import { applyRuntimeSeo } from './seo-runtime.js';
import { createId } from './uuid.js';
import './interface.css';

const pages = ['index', 'domaine', 'histoire', 'tarifs', 'alentours', 'contact'];
const base = import.meta.env.BASE_URL;
const demoPreview = new URLSearchParams(location.search).get('preview') === 'demo';
const adminPreview = new URLSearchParams(location.search).get('editor') === '1';
let publicPhotos = [];
let contentError = false;
let enquirySent = false;
let ambientLoaded = false, ambientObserver;
const requestId = createId();
const pathParts = location.pathname.split('/').filter(Boolean);
const filename = pathParts.at(-1)?.replace('.html', '');
const currentPage = pages.includes(filename) ? filename : 'index';
const pathLang = ['en', 'nl'].find(code => pathParts.includes(code));
let lang = new URLSearchParams(location.search).get('lang') || pathLang;
try { lang ||= localStorage.getItem('lantuejouls-lang'); } catch {}
if (!translations[lang]) lang = 'fr';
let t = translations[lang];
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let formState = readStayDetails(location.search, site.capacity);
if (formState.arrival) calendarMonth = new Date(`${formState.arrival.slice(0, 7)}-01T12:00:00`);
const escape = value => String(value ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const lines = value => escape(value).replaceAll('\n', '<br>');
const url = (page, hash = '') => {
 const root=lang==='fr'?base:`${base}${lang}/`, path=page==='index'?'':page, query=demoPreview?`?preview=demo${adminPreview?'&editor=1':''}`:adminPreview?'?preview=admin&editor=1':'';
 return `${root}${path}${query}${hash}`;
};
const iconPaths = {
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>', chevron: '<path d="m9 5 7 7-7 7"/>',
  people: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 5a5 5 0 0 1 3 5"/>',
  house: '<path d="m3 10 9-7 9 7v11H3zM9 21v-7h6v7M7 9h2m6 0h2"/>',
  pool: '<path d="M3 20q3-4 6 0t6 0 6 0M3 15q3-4 6 0t6 0 6 0M7 12V4a2 2 0 0 1 4 0m3 8V4a2 2 0 0 1 4 0M7 7h7"/>',
  leaf: '<path d="M20 3C9 1 3 7 4 14s14 9 16-11ZM4 21 16 8"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 6 9 7 9-7"/>',
  phone: '<path d="m8 3 3 5-3 3q2 4 5 5l3-3 5 3q0 6-6 5C8 19 4 15 3 8q-1-5 5-5Z"/>',
  drop: '<path d="M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  game: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r=".5"/><circle cx="16" cy="16" r=".5"/><circle cx="12" cy="12" r=".5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>', menu: '<path d="M3 6h18M3 12h18M3 18h18"/>', external: '<path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7"/>', bed: '<path d="M3 20V6m18 14V10H3m0 7h18M7 10V5h10v5"/>', check: '<path d="m5 12 4 4L19 6"/>'
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.leaf}</svg>`;
const manorLogo = `<svg class="manor-logo" viewBox="0 0 72 58" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><path d="M5 52h62M11 52V27h50v25M7 27l29-16 29 16M25 17v-6h5v3m12 0v-3h5v6M30 52V39h12v13M18 33h5v7h-5zM49 33h5v7h-5zM31 25h10v7H31zM6 52V37h5m50 0h5v15M36 3v8m-3-5h6"/></svg>`;
const brand = () => `<a class="brand" href="${url('index')}" aria-label="Domaine de Lantuejouls — ${t.home}">${manorLogo}<span><span class="brand-small">DOMAINE DE</span><span class="brand-name">Lantuejouls</span></span></a>`;
const button = (text, page = 'tarifs', cls = '') => `<a class="button ${cls}" href="${url(page)}">${escape(text)}${icon('arrow')}</a>`;
const label = text => `<span class="eyebrow">${escape(text)}</span>`;
const image = (kind, extra = '') => `<div class="photo photo-${kind} ${extra}" role="img" aria-label="${escape(t.illustration)}"></div>`;
const internalLink = (text, page) => `<a class="text-link" href="${url(page)}">${escape(text)}${icon('arrow')}</a>`;

function prepareAmbientImages() {
 ambientObserver?.disconnect();
 const source=`url("${base}images/ambiance.webp")`;
 if(ambientLoaded){document.documentElement.style.setProperty('--ambiance-url',source);return;}
 document.documentElement.style.setProperty('--ambiance-url','none');
 const targets=[...document.querySelectorAll('.photo-living,.photo-pool,.photo-bedroom,.photo-village')];
 const load=()=>{ambientLoaded=true;document.documentElement.style.setProperty('--ambiance-url',source);ambientObserver?.disconnect();};
 if(!targets.length)return;
 if(!('IntersectionObserver'in window)){load();return;}
 ambientObserver=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))load();},{rootMargin:'600px 0px'});
 targets.forEach(target=>ambientObserver.observe(target));
}

function header() {
 const navigation=lang==='fr'?'Navigation principale':lang==='nl'?'Hoofdnavigatie':'Main navigation';
 return `<a class="skip-link" href="#main">${lang === 'fr' ? 'Aller au contenu' : lang === 'nl' ? 'Naar inhoud' : 'Skip to content'}</a><header class="site-header"><div class="header-inner">${brand()}<nav class="desktop-nav" aria-label="${navigation}">${pages.map((p,i) => `<a href="${url(p)}" ${p===currentPage?'aria-current="page"':''}>${t.nav[i]}</a>`).join('')}</nav><div class="header-actions"><label class="language"><span class="sr-only">${lang==='fr'?'Langue':lang==='nl'?'Taal':'Language'}</span><select id="language">${['fr','en','nl'].map(l=>`<option value="${l}" ${l===lang?'selected':''}>${l.toUpperCase()}</option>`).join('')}</select></label><a class="header-book" href="${url('tarifs')}">${t.book}${icon('arrow')}</a><button class="menu-toggle" aria-label="${t.menu}" aria-expanded="false" aria-controls="mobile-nav"><span class="menu-lines" aria-hidden="true"><i></i><i></i></span></button></div></div><nav id="mobile-nav" class="mobile-nav" aria-label="${navigation}" hidden>${pages.map((p,i) => `<a href="${url(p)}" ${p===currentPage?'aria-current="page"':''}><span>0${i+1}</span>${t.nav[i]}${icon('arrow')}</a>`).join('')}<a class="mobile-book" href="${url('tarifs')}">${t.book}${icon('arrow')}</a></nav></header>`;
}
function cta() { return `<section class="cta"><div class="cta-decoration" aria-hidden="true">${icon('leaf')}</div>${label(t.ctaLabel)}<h2>${lines(t.cta)}</h2><p>${t.ctaText}</p>${button(t.book,'tarifs','light')}</section>`; }
function footer() {
 const socials=[['Instagram',site.instagram],['Facebook',site.facebook]].filter(([,href])=>href);
 return `<footer><div class="footer-top"><div class="footer-intro">${brand()}<p>${t.footerText}<br><span>${t.footerLocation}</span></p>${socials.length?`<nav class="footer-social" aria-label="${lang==='fr'?'Réseaux sociaux':lang==='nl'?'Sociale media':'Social media'}">${socials.map(([name,href])=>`<a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${name}${icon('external')}<span class="sr-only">${t.external}</span></a>`).join('')}</nav>`:''}</div><nav class="footer-nav" aria-label="${lang==='fr'?'Explorer le site':lang==='nl'?'De website verkennen':'Explore the website'}">${pages.map((page,index)=>`<a href="${url(page)}" ${page===currentPage?'aria-current="page"':''}>${t.nav[index]}</a>`).join('')}</nav><a class="footer-contact" href="${url('contact')}"><span>${lang==='fr'?'VOTRE SÉJOUR COMMENCE ICI':lang==='nl'?'JE VERBLIJF BEGINT HIER':'YOUR STAY STARTS HERE'}</span><strong>${t.nav[5]}</strong>${icon('arrow')}</a></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} ${t.copyright}</span><button class="privacy-link">${t.footerLegal}</button></div></footer><dialog id="privacy-dialog" aria-labelledby="privacy-title"><button class="dialog-close" aria-label="${t.close}">${icon('close')}</button><h2 id="privacy-title">${t.privacyTitle}</h2><p>${t.privacyText}</p></dialog><dialog id="photo-dialog" aria-label="${t.gallery?.[0]||t.illustrationShort}"><button class="dialog-close" aria-label="${t.close}">${icon('close')}</button><div id="lightbox-photo"></div><p>${t.illustration}</p></dialog>`;
}
function homeFacts() {
 const items=t.facts.map((text,index)=>({text,icon:['people','house','pool','leaf'][index]})).filter(({text})=>text.trim());
 if(!items.length)return '';
 return `<div class="facts">${items.map(item=>`<div><span class="fact-icon">${icon(item.icon)}</span><span>${escape(item.text)}</span></div>`).join('')}</div>`;
}
function home() {
 return `<section class="hero"><div class="hero-image"></div><div class="hero-shade"></div><div class="hero-content"><span class="hero-eyebrow">${icon('leaf')}${t.eyebrow}</span><h1>${lines(t.hero)}</h1><p>${lines(t.heroText)}</p>${button(t.discover,'domaine','light')}<a class="hero-secondary" href="${url('tarifs')}">${t.book}${icon('arrow')}</a></div><span class="hero-location">${icon('pin')}${t.location}</span><span class="hero-illustration">${t.illustrationShort}</span><a href="#bienvenue" class="scroll-cue" aria-label="${t.discover}">↓</a></section>${homeFacts()}<section class="intro section-wrap" id="bienvenue"><div class="intro-copy">${label(t.introLabel)}<h2>${lines(t.introTitle)}</h2><p>${escape(t.intro)}</p>${internalLink(t.introLink,'domaine')}</div><div class="intro-visual">${image('manor')}<span class="photo-note">${t.illustrationShort}</span><div class="visual-stamp">${icon('leaf')}<span>${lang === 'fr' ? 'La vie<br><em>au vert.</em>' : lang === 'en' ? 'Life<br><em>in nature.</em>' : 'Het leven<br><em>in het groen.</em>'}</span></div></div></section><section class="experiences section-wrap"><div class="section-heading">${label(t.little)}<h2>${t.littleTitle}</h2><span class="section-ornament" aria-hidden="true">${icon('leaf')}</span></div><div class="experience-grid">${t.cards.map((x,i)=>`<article class="experience-card"><a class="card-photo" href="${url(['domaine','domaine','alentours'][i])}" aria-label="${x}">${image(['living','pool','village'][i])}<span class="card-index">0${i+1}</span><span class="card-icon">${icon(['house','pool','pin'][i])}</span></a><h3>${x}</h3><p>${t.cardTexts[i]}</p>${internalLink(t.explore,['domaine','domaine','alentours'][i])}</article>`).join('')}</div></section><section class="history-teaser"><div class="history-visual">${image('manor')}<span class="photo-note">${t.illustrationShort}</span></div><div class="history-copy">${label(t.historyLabel)}<h2>${lines(t.historyTitle)}</h2><p>${t.historyText}</p>${internalLink(t.historyLink,'histoire')}</div></section>${cta()}`;
}
function pageHeading(eyebrow,title,text) {
 const breadcrumb=lang==='fr'?'Fil d’Ariane':lang==='nl'?'Kruimelpad':'Breadcrumb';
 return `<section class="page-heading section-wrap"><nav class="breadcrumb" aria-label="${breadcrumb}"><a href="${url('index')}">${t.home}</a><span aria-hidden="true">/</span><span aria-current="page">${t.nav[pages.indexOf(currentPage)]}</span></nav>${label(eyebrow)}<h1>${lines(title)}</h1><p>${text}</p></section>`;
}
function domain() {
 return `${pageHeading(t.domainLabel,t.domainTitle,t.domainText)}<section class="gallery section-wrap">${t.gallery.map((name,i)=>`<article><button class="gallery-photo" data-photo="${['manor','pool','bedroom','living','bedroom','living'][i]}" aria-label="${name}">${i<4?image(['manor','pool','bedroom','living'][i]):`<div class="photo-placeholder">${icon(i===4?'drop':'game')}<span>${t.photoSoon}</span></div>`}<span>${icon('external')}</span></button><h2>${name}</h2><p>${t.galleryTexts[i]}</p></article>`).join('')}</section><section class="amenities section-wrap"><h2>${t.amenities}</h2><div>${t.amenityItems.map((x,i)=>`<span class="amenity-item"><span class="amenity-icon">${icon(['people','house','pool','leaf','bed','game'][i])}</span><span>${x}</span></span>`).join('')}</div></section>${cta()}`;
}
function history() {
 return `${pageHeading(t.historyPageLabel,t.historyPageTitle,t.historyLead)}<div class="history-banner section-wrap">${image('manor')}<span class="photo-note">${t.illustrationShort}</span></div><section class="story section-wrap"><span class="story-decoration">${manorLogo}</span><div>${t.historyParagraphs.slice(0,2).map(p=>`<p>${escape(p)}</p>`).join('')}<blockquote>${lines(t.historyQuote)}</blockquote></div></section>${cta()}`;
}
const todayISO = () => {const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
function field(name,text,type='text',required=true) { return `<label class="field"><span>${text}</span><input name="${name}" type="${type}" ${required?'required':''} ${type==='date'?`min="${todayISO()}"`:''} ${name==='email'?'autocomplete="email"':name==='name'?'autocomplete="name"':name==='phone'?'autocomplete="tel"':''} ${name==='name'?'maxlength="100"':''} value="${escape(formState[name])}"></label>`; }
function form(booking=true) {
 return `<section class="enquiry" id="demande"><h2>${booking?t.formTitle:t.contactFormTitle}</h2><p>${t.formText}</p><form id="enquiry-form" data-booking="${booking}">${booking?`<div class="form-row">${field('arrival',t.arrival,'date')}${field('departure',t.departure,'date')}</div><label class="field"><span>${t.people}</span><select name="people" required>${Array.from({length:site.capacity},(_,i)=>`<option value="${i+1}" ${Number(formState.people||2)===i+1?'selected':''}>${i+1}</option>`).join('')}</select></label>`:''}<div class="form-row">${field('name',t.name)}${field('email',t.email,'email')}</div>${field('phone',t.phone,'tel',false)}<label class="field"><span>${t.message}</span><textarea name="message" rows="4" maxlength="3000" placeholder="${t.messagePlaceholder}" ${!booking?'required':''}>${escape(formState.message)}</textarea></label><label class="consent"><input type="checkbox" name="consent" required ${formState.consent?'checked':''}><span>${t.consent}</span></label><p class="form-error" role="alert" id="form-error"></p><button class="button" type="submit">${site.email?t.send:t.copy}${icon(site.email?'mail':'arrow')}</button><p class="form-note">${site.email?t.formNote:t.missingEmail}</p><p id="form-status" role="status"></p><div id="summary" hidden><h3>${t.summary}</h3><textarea readonly rows="9" aria-label="${t.summary}"></textarea></div></form></section>`;
}
function rates() {
 return `${pageHeading(t.ratesLabel,t.ratesTitle,t.ratesText)}<section class="rates section-wrap"><div class="rate-grid">${t.seasons.map((s,i)=>`<article><span class="rate-icon">${icon(['leaf','sun','pool'][i])}</span><h2>${s}</h2><p>${t.seasonTexts[i]}</p><strong>${site.prices[['low','mid','high'][i]]===null?t.onRequest:new Intl.NumberFormat(lang,{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(site.prices[['low','mid','high'][i]])}</strong>${site.prices[['low','mid','high'][i]]!==null?`<span>${t.perWeek}</span>`:''}</article>`).join('')}</div><p class="rates-note">${t.ratesNote}</p></section><div class="booking-layout section-wrap"><section class="calendar-section"><span class="eyebrow">${t.location}</span><h2>${t.calendarTitle}</h2><p>${t.calendarText}</p><div class="calendar-card"><div class="calendar-heading"><button id="prev-month" aria-label="${t.previous}">${icon('chevron','rotate')}</button><h3 id="month-title"></h3><button id="next-month" aria-label="${t.next}">${icon('chevron')}</button></div><div class="calendar-weekdays"></div><div id="calendar-days"></div><div class="calendar-legend"><span><i></i>${t.available}</span><span><i class="blocked"></i>${t.blocked}</span><span><i class="picked"></i>${t.selected}</span></div></div>${!site.availabilityPublished?`<p class="calendar-disclaimer">${t.calendarUnpublished}</p>`:''}</section>${form()}</div>`;
}
const places = [
 {url:'https://www.tourisme-lot.com/', coords:[44.783,2.143]},
 {url:'https://www.tourisme-figeac.com/',coords:[44.608,2.032]},
 {url:'https://www.tourisme-lot.com/les-incontournables-du-lot/rocamadour',coords:[44.799,1.618]},
 {url:'https://www.tourisme-lot.com/',coords:[44.542,1.742]}
];
function mapPanel() { return `<div class="map-panel"><div class="map-art" aria-hidden="true"><svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice"><rect width="800" height="400" fill="#e9e9de"/><path d="M0 40Q160 210 300 80T800 40V0H0ZM0 330Q150 160 300 320T800 260V400H0" fill="#d4dfca"/><path d="M-40 50Q120 390 310 200T850 350" fill="none" stroke="#b6cfd0" stroke-width="15"/><path d="M100-10Q140 170 390 240T620 440M-10 140Q220 70 330 150T810 140" fill="none" stroke="#fffaf1" stroke-width="13"/><path d="M100-10Q140 170 390 240T620 440M-10 140Q220 70 330 150T810 140" fill="none" stroke="#d7cbb3" stroke-width="2"/><g fill="#6c785e"><circle cx="440" cy="150" r="8"/><circle cx="290" cy="260" r="6"/><circle cx="145" cy="120" r="6"/></g><g fill="#4c5746" font-size="17" font-family="sans-serif"><text x="455" y="155">Saint-Cirgues</text><text x="304" y="265">Figeac</text><text x="160" y="125">Rocamadour</text></g></svg></div><div class="map-overlay">${icon('pin')}<button class="button load-map">${t.loadMap}${icon('external')}</button><small>${t.mapPrivacy}</small></div></div><p class="map-caption">${t.mapNote}</p>`; }
function surroundings() {
 return `${pageHeading(t.surroundingsLabel,t.surroundingsTitle,t.surroundingsText)}<section class="area-feature section-wrap">${image('village')}<span class="photo-note">${t.illustrationShort}</span></section><section class="area-layout section-wrap"><div><h2>${t.map}</h2>${mapPanel()}</div><div class="places-list">${t.places.map((name,i)=>`<article><span>0${i+1}</span><div><div class="place-heading">${icon(['house','pin','pin','leaf'][i])}<h3>${name}</h3></div><p>${t.placeDescriptions[i]}</p><a href="https://www.openstreetmap.org/?mlat=${places[i].coords[0]}&mlon=${places[i].coords[1]}#map=13/${places[i].coords[0]}/${places[i].coords[1]}" target="_blank" rel="noopener noreferrer">${t.map}${icon('external')}<span class="sr-only">${t.external}</span></a></div></article>`).join('')}</div></section><section class="useful section-wrap"><h2>${t.useful}</h2><div>${[t.tourism,t.figeacTourism,t.restaurants,t.walks].map((name,i)=>`<a href="${i===1?'https://www.tourisme-figeac.com/':'https://www.tourisme-lot.com/'}" target="_blank" rel="noopener noreferrer"><span class="useful-label">${icon(['pin','pin','house','leaf'][i])}${name}</span>${icon('external')}<span class="sr-only">${t.external}</span></a>`).join('')}</div></section>${cta()}`;
}
function contact() {
 return `${pageHeading(t.contactLabel,t.contactTitle,t.contactText)}<div class="contact-layout section-wrap"><section class="contact-info"><h2>${t.contactDetails}</h2>${[['pin',t.address,site.address],['mail',t.emailLabel,site.email],['phone',t.phoneLabel,site.phone]].map(([i,k,v])=>`<div class="contact-item">${icon(i)}<div><span>${k}</span>${v?i==='mail'?`<a href="mailto:${escape(v)}">${escape(v)}</a>`:i==='phone'?`<a href="tel:${escape(v.replaceAll(' ',''))}">${escape(v)}</a>`:`<p>${escape(v)}</p>`:`<p class="muted">${t.toComplete}</p>`}</div></div>`).join('')}<h3>${t.accessTitle}</h3><p>${t.accessText}</p><a class="text-link" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.address)}" target="_blank" rel="noopener noreferrer">${t.directions}${icon('external')}<span class="sr-only">${t.external}</span></a></section>${form(false)}</div><section class="contact-map section-wrap">${mapPanel()}</section>`;
}
function render() {
 t={...translations[lang]};
 const custom=site.content?.[lang]||{};
 const plainText=value=>value.replace(/[<>"']/g,char=>({'<':'','>':'','"':'”',"'":'’'}[char])).trim();
 for(const [key,value] of Object.entries(custom)){
  if(typeof t[key]==='string'&&typeof value==='string')t[key]=plainText(value);
  else if(Array.isArray(t[key])&&Array.isArray(value))t[key]=t[key].map((fallback,index)=>typeof value[index]==='string'?plainText(value[index]):fallback);
 }
 document.documentElement.lang=lang;
 document.documentElement.style.setProperty('--manor-url', `url("${base}images/manoir.webp")`);
 applyRuntimeSeo(currentPage,lang);
 const app=document.querySelector('#app');app.removeAttribute('data-static-content');document.querySelector('#static-content-style')?.remove();
 app.innerHTML=`${header()}<main id="main">${({index:home,domaine:domain,histoire:history,tarifs:rates,alentours:surroundings,contact})[currentPage]()}</main>${footer()}`;
 prepareAmbientImages();
 bindEvents();
 if(currentPage==='tarifs') { updateDates(); renderCalendar(); }
 enhanceExperience({lang,page:currentPage,base,photos:publicPhotos,preview:demoPreview,editor:adminPreview});
 enhanceStayJourney({lang,page:currentPage,base,preview:demoPreview,editor:adminPreview,capacity:site.capacity,formState});
 const f=document.querySelector('#enquiry-form');
 if(f){
  const trap=document.createElement('label');trap.className='honey-field';trap.setAttribute('aria-hidden','true');trap.innerHTML='<span>Website</span><input name="website" tabindex="-1" autocomplete="off">';f.prepend(trap);
  if(backendConfigured&&!demoPreview){
   f.querySelector('button[type=submit]').innerHTML=`${{fr:'Envoyer ma demande',en:'Send my enquiry',nl:'Mijn aanvraag versturen'}[lang]}${icon('arrow')}`;
   f.querySelector('.form-note').textContent={fr:'Votre demande est transmise au domaine. Nous vous répondrons personnellement ; aucune réservation n’est confirmée automatiquement.',en:'Your enquiry is sent to the estate. We reply personally; no booking is confirmed automatically.',nl:'Je aanvraag wordt naar het domein verstuurd. We antwoorden persoonlijk; geen reservering wordt automatisch bevestigd.'}[lang];
   if(enquirySent)f.querySelector('button[type=submit]').disabled=true;
  }
 }
 if(backendConfigured&&!demoPreview){document.querySelector('#privacy-dialog p').textContent={fr:'Les informations du formulaire sont enregistrées pour répondre à votre demande et préparer votre séjour. Seuls les administrateurs autorisés du domaine peuvent consulter vos coordonnées et vos messages. Aucun outil de suivi publicitaire n’est utilisé. Vos préférences de langue et d’animation sont mémorisées dans votre navigateur et la carte externe est chargée uniquement à votre demande. Contactez le domaine pour exercer vos droits sur vos données.',en:'Form details are stored to answer your enquiry and prepare your stay. Only authorised estate administrators can access your contact details and messages. No advertising trackers are used. Your language and animation preferences are stored in your browser and the external map loads only on request. Contact the estate to exercise your data rights.',nl:'Formuliergegevens worden opgeslagen om je aanvraag te beantwoorden en je verblijf voor te bereiden. Alleen bevoegde beheerders kunnen je contactgegevens en berichten inzien. Er worden geen advertentietrackers gebruikt. Je taal- en animatievoorkeuren worden in je browser onthouden en de externe kaart wordt alleen op verzoek geladen. Neem contact op met het domein voor je rechten op je gegevens.'}[lang];}
 if(contentError){const notice=document.createElement('p');notice.className='public-error';notice.setAttribute('role','status');notice.textContent={fr:'Les informations en direct sont temporairement indisponibles. Les tarifs et les dates doivent être confirmés auprès du domaine.',en:'Live information is temporarily unavailable. Please confirm rates and dates with the estate.',nl:'Actuele informatie is tijdelijk niet beschikbaar. Bevestig tarieven en data met het domein.'}[lang];document.querySelector('main').prepend(notice);}
}
function renderCalendar() {
 const locale={fr:'fr-FR',en:'en-GB',nl:'nl-NL'}[lang];
 document.querySelector('#month-title').textContent=new Intl.DateTimeFormat(locale,{month:'long',year:'numeric'}).format(calendarMonth);
 document.querySelector('.calendar-weekdays').innerHTML=Array.from({length:7},(_,i)=>`<span>${new Intl.DateTimeFormat(locale,{weekday:'short'}).format(new Date(2024,0,1+i))}</span>`).join('');
 const year=calendarMonth.getFullYear(), month=calendarMonth.getMonth(), offset=(calendarMonth.getDay()+6)%7;
 const count=new Date(year,month+1,0).getDate();
 const arrival=document.querySelector('[name="arrival"]').value, departure=document.querySelector('[name="departure"]').value;
 document.querySelector('#calendar-days').innerHTML='<span></span>'.repeat(offset)+Array.from({length:count},(_,i)=>{
  const date=`${year}-${String(month+1).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`;
  const blocked=site.availabilityPublished&&site.blockedDates.includes(date), past=date<todayISO(), picked=date===arrival||date===departure, range=arrival&&departure&&date>arrival&&date<departure;
  return `<button type="button" data-date="${date}" class="day ${blocked?'unavailable':''} ${picked?'picked':''} ${range?'in-range':''}" ${blocked||past?'disabled':''} aria-label="${new Intl.DateTimeFormat(locale,{dateStyle:'long'}).format(new Date(year,month,i+1))}${blocked?' — '+t.blocked:''}" aria-pressed="${!!picked}">${i+1}</button>`;
 }).join('');
 document.querySelector('#prev-month').disabled=calendarMonth<=new Date(new Date().getFullYear(),new Date().getMonth(),1);
 document.querySelectorAll('[data-date]').forEach(el=>el.addEventListener('click',()=>{
  const a=document.querySelector('[name="arrival"]'), d=document.querySelector('[name="departure"]');
  if(!a.value||d.value||el.dataset.date<=a.value) {a.value=el.dataset.date;d.value='';} else {d.value=el.dataset.date;}
  updateDates(); renderCalendar();
 }));
}
function updateDates() {
 const a=document.querySelector('[name="arrival"]'), d=document.querySelector('[name="departure"]');
 if(a?.value) {const next=new Date(`${a.value}T12:00:00`); next.setDate(next.getDate()+1); d.min=`${next.getFullYear()}-${String(next.getMonth()+1).padStart(2,'0')}-${String(next.getDate()).padStart(2,'0')}`;}
 d?.setCustomValidity(d.value&&a.value&&d.value<=a.value?t.badDates:'');
}
function bindEvents() {
 document.querySelector('#language').addEventListener('change',event=>{
  const f=document.querySelector('form'); if(f) formState=Object.fromEntries(new FormData(f));
  lang=event.target.value; try{localStorage.setItem('lantuejouls-lang',lang);}catch{}
  const next=new URL(url(currentPage),location.origin);window.history.replaceState(null,'',`${next.pathname}${next.search}${next.hash}`);render();
 });
 const menuButton=document.querySelector('.menu-toggle'),mobileNav=document.querySelector('#mobile-nav');
 const setMenu=open=>{mobileNav.hidden=!open;menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?t.close:t.menu);if(open)requestAnimationFrame(()=>mobileNav.querySelector('a')?.focus({preventScroll:true}));};
 menuButton.addEventListener('click',()=>setMenu(mobileNav.hidden));
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!mobileNav.hidden){setMenu(false);menuButton.focus({preventScroll:true});}});
 document.querySelector('.privacy-link').addEventListener('click',()=>document.querySelector('#privacy-dialog').showModal());
 document.querySelectorAll('.dialog-close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
 document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close();}));
 document.querySelectorAll('[data-photo]').forEach(b=>b.addEventListener('click',()=>{document.querySelector('#lightbox-photo').innerHTML=b.querySelector('.photo-placeholder')?b.querySelector('.photo-placeholder').outerHTML:image(b.dataset.photo);document.querySelector('#photo-dialog').showModal();}));
 document.querySelectorAll('.load-map').forEach(b=>b.addEventListener('click',()=>{
  const panel=b.closest('.map-panel'), coords=site.coordinates;
  const bbox=coords?[coords[1]-.035,coords[0]-.02,coords[1]+.035,coords[0]+.02]:[2.05,44.73,2.23,44.84];
  const frame=document.createElement('iframe');frame.title=t.map;frame.src=`https://www.openstreetmap.org/export/embed.html?bbox=${bbox.join('%2C')}&layer=mapnik${coords?'&marker='+coords.join('%2C'):''}`;frame.loading='lazy';frame.referrerPolicy='no-referrer';panel.replaceChildren(frame);
 }));
 document.querySelector('#prev-month')?.addEventListener('click',()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1);renderCalendar();});
 document.querySelector('#next-month')?.addEventListener('click',()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1);renderCalendar();});
 document.querySelectorAll('input[type=date]').forEach(el=>el.addEventListener('input',()=>{updateDates();renderCalendar();}));
 document.querySelector('#enquiry-form')?.addEventListener('submit',submitEnquiry);
}
async function submitEnquiry(event) {
 event.preventDefault();const f=event.target, data=Object.fromEntries(new FormData(f)), error=document.querySelector('#form-error');error.textContent='';
 if(f.dataset.booking==='true') {
  if(data.departure<=data.arrival) {error.textContent=t.badDates;return;}
  if(site.blockedDates.some(d=>d>=data.arrival&&d<data.departure)) {error.textContent=t.blockedDates;return;}
 }
 if(backendConfigured&&!demoPreview){
  if(enquirySent)return;
  const submit=f.querySelector('button[type=submit]');submit.disabled=true;
  try{
   await sendEnquiry({...data,language:lang,requestId});enquirySent=true;
   const status=document.querySelector('#form-status');status.classList.add('submission-success');status.textContent={fr:'Votre demande a bien été transmise. Nous vous répondrons personnellement pour préparer votre séjour. Elle ne constitue pas une réservation confirmée.',en:'Your enquiry has been received. We will reply personally to prepare your stay. This is not a confirmed booking.',nl:'Je aanvraag is ontvangen. We antwoorden persoonlijk om je verblijf voor te bereiden. Dit is nog geen bevestigde reservering.'}[lang];
  }catch(err){error.textContent={fr:'Votre demande n’a pas pu être envoyée. Vérifiez les dates et réessayez dans un instant, ou contactez directement le domaine.',en:'Your enquiry could not be sent. Check your dates and try again shortly, or contact the estate directly.',nl:'Je aanvraag kon niet worden verstuurd. Controleer je data en probeer het later opnieuw, of neem rechtstreeks contact op met het domein.'}[lang];submit.disabled=false;}
  return;
 }
 const body=[t.subject,'',`${t.name} : ${data.name}`,`${t.email} : ${data.email}`,data.phone?`${t.phone} : ${data.phone}`:'',f.dataset.booking==='true'?`${t.arrival} : ${data.arrival}\n${t.departure} : ${data.departure}\n${t.people} : ${data.people}`:'', '', `${t.message}\n${data.message||'—'}`].filter(v=>v!==null).join('\n');
 const summary=document.querySelector('#summary'); summary.hidden=false;summary.querySelector('textarea').value=body;
 if(site.email) {location.href=`mailto:${encodeURIComponent(site.email)}?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(body)}`;document.querySelector('#form-status').textContent=t.formNote;}
 else {try{await navigator.clipboard.writeText(body);document.querySelector('#form-status').textContent=t.copied;}catch{document.querySelector('#form-status').textContent=t.copyError;summary.querySelector('textarea').select();}}
}
if(adminPreview)window.addEventListener('message',event=>{
 if(event.origin!==location.origin||event.data?.type!=='lantuejouls:preview')return;
 const settings=event.data.settings;
 if(!settings||typeof settings!=='object')return;
 for(const key of ['email','phone','address','capacity','prices','availabilityPublished','coordinates','instagram','facebook','content']){if(settings[key]!==undefined)site[key]=settings[key];}
 const currentForm=document.querySelector('form');if(currentForm)formState=Object.fromEntries(new FormData(currentForm));
 render();
});
render();
async function hydrateContent(){
 if(!backendConfigured&&!demoPreview)return;
 try{
  const content=demoPreview?await (await import('./admin/data.js')).loadDemo():await loadPublicContent();
  const settings=content.settings||{};
  for(const key of ['email','phone','address','capacity','prices','availabilityPublished','coordinates','instagram','facebook','content']){if(settings[key]!==undefined)site[key]=settings[key];}
  publicPhotos=content.photos||[];
  site.blockedDates=[...site.blockedDates];
  for(const b of content.blocks||[]){for(let d=new Date(`${b.start_date}T12:00:00`),i=0;d<new Date(`${b.end_date}T12:00:00`)&&i<366;d.setDate(d.getDate()+1),i++){site.blockedDates.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);}}
 }catch{contentError=true;}
 const f=document.querySelector('form');if(f)formState=Object.fromEntries(new FormData(f));
 render();
}
hydrateContent();
