import './experience.css';

const words={
 fr:{label:'LES JOURS HEUREUX',title:'Ici, le temps vous appartient.',text:'Du premier café aux longues soirées d’été, le plaisir de n’avoir rien d’autre à faire que d’être ensemble.',moments:[['09:00','Le jour se lève doucement.','Un café, les volets ouverts et le calme de la campagne.'],['15:00','L’après-midi s’étire.','Au bord de l’eau ou à l’ombre, chacun trouve son rythme.'],['20:00','La table rassemble.','Une belle soirée, des histoires, encore un peu de temps.']],gallery:'Voir les photographies',previous:'Photo précédente',next:'Photo suivante',photo:'Photographie',preview:'Aperçu de démonstration · modifications visibles uniquement sur cet appareil.',admin:'Espace propriétaire',proof:['Réponse personnelle','Demande sans engagement','Maison entière pour votre groupe'],faq:'Avant de faire vos valises',faqLabel:'LE SÉJOUR, EN TOUTE SIMPLICITÉ',questions:[['Comment réserver mon séjour ?','Envoyez vos dates et le nombre de voyageurs. Nous vous répondons personnellement pour préciser les disponibilités et les tarifs. La réservation est confirmée uniquement après cet échange.'],['Peut-on venir avec toute la famille ?','Le domaine accueille des séjours jusqu’à 15 personnes. Précisez la composition de votre groupe et vos besoins pour que nous puissions préparer votre accueil.'],['Où se trouve le domaine ?','À Saint-Cirgues, dans le Lot. L’adresse exacte et les informations d’arrivée vous sont communiquées lors de la confirmation.'],['Quelles sont les conditions du séjour ?','Les horaires, équipements, conditions d’annulation et éventuels frais seront précisés avant toute confirmation. N’hésitez pas à nous faire part de vos questions.']]},
 en:{label:'THE HAPPY DAYS',title:'Here, time is yours.',text:'From the first coffee to long summer evenings, the joy of having nothing to do but be together.',moments:[['09:00','A gentle start.','Coffee, open shutters and the quiet of the countryside.'],['15:00','An unhurried afternoon.','By the water or in the shade, everyone finds their rhythm.'],['20:00','Around the table.','A lovely evening, a few stories, a little more time.']],gallery:'View the photographs',previous:'Previous photograph',next:'Next photograph',photo:'Photograph',preview:'Demo preview · changes are visible on this device only.',admin:'Owner space',proof:['A personal reply','No-obligation enquiry','The whole house for your group'],faq:'Before you pack your bags',faqLabel:'YOUR STAY, MADE SIMPLE',questions:[['How do I book my stay?','Send us your dates and guest count. We reply personally to discuss availability and rates. Your booking is confirmed only after this exchange.'],['Can the whole family come?','The estate welcomes groups of up to 15 guests. Tell us about your group and any requirements so we can prepare your welcome.'],['Where is the estate?','In Saint-Cirgues, in the Lot. The exact address and arrival details are shared when your booking is confirmed.'],['What are the conditions of the stay?','Arrival times, equipment, cancellation terms and any additional fees will be provided before confirmation. Please share any questions with us.']]},
 nl:{label:'DE MOOIE DAGEN',title:'Hier is de tijd van jou.',text:'Van het eerste kopje koffie tot lange zomeravonden: het plezier van niets anders te hoeven dan samen te zijn.',moments:[['09:00','Een zacht begin.','Koffie, open luiken en de rust van het platteland.'],['15:00','Een ontspannen middag.','Bij het water of in de schaduw, ieder op zijn eigen ritme.'],['20:00','Samen aan tafel.','Een mooie avond, verhalen en nog een beetje tijd.']],gallery:'Bekijk de foto’s',previous:'Vorige foto',next:'Volgende foto',photo:'Foto',preview:'Demovoorbeeld · wijzigingen zijn alleen op dit apparaat zichtbaar.',admin:'Eigenaarsruimte',proof:['Persoonlijk antwoord','Vrijblijvende aanvraag','Het hele huis voor je groep'],faq:'Voor je je koffers pakt',faqLabel:'JE VERBLIJF, HEEL EENVOUDIG',questions:[['Hoe reserveer ik mijn verblijf?','Stuur ons je data en het aantal gasten. We antwoorden persoonlijk over beschikbaarheid en tarieven. Je boeking wordt pas na dit contact bevestigd.'],['Kan de hele familie komen?','Het domein verwelkomt groepen tot 15 gasten. Vertel ons over je gezelschap en je wensen zodat we je ontvangst kunnen voorbereiden.'],['Waar ligt het domein?','In Saint-Cirgues, in de Lot. Het exacte adres en de aankomstinformatie ontvang je bij bevestiging van je boeking.'],['Wat zijn de verblijfsvoorwaarden?','Aankomsttijden, voorzieningen, annuleringsvoorwaarden en eventuele kosten worden vóór bevestiging meegedeeld. Stel gerust je vragen.']]},
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const motionWords={fr:['Suspendre les animations','Reprendre les animations'],en:['Pause animations','Resume animations'],nl:['Animaties pauzeren','Animaties hervatten']};
try{if(localStorage.getItem('lantuejouls-motion')==='reduce')document.documentElement.dataset.motion='reduce';}catch{}
let controller,observer;

export function enhanceExperience({lang,page,base,photos=[],preview=false,editor=false}){
 controller?.abort();observer?.disconnect();controller=new AbortController();const signal=controller.signal,w=words[lang],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='reduce';
 const footer=document.querySelector('.footer-bottom');
 const motionButton=document.createElement('button');motionButton.type='button';motionButton.className='motion-toggle';
 const syncMotion=()=>{const paused=document.documentElement.dataset.motion==='reduce';motionButton.textContent=motionWords[lang][paused?1:0];motionButton.setAttribute('aria-pressed',String(paused));};
 motionButton.addEventListener('click',()=>{const paused=document.documentElement.dataset.motion==='reduce';if(paused)delete document.documentElement.dataset.motion;else document.documentElement.dataset.motion='reduce';try{localStorage.setItem('lantuejouls-motion',paused?'auto':'reduce');}catch{}syncMotion();document.dispatchEvent(new CustomEvent('lantuejouls:motionchange'));},{signal});syncMotion();
 const admin=document.createElement('a');admin.href=`${base}admin`;admin.className='owner-link';admin.textContent=w.admin;footer.append(motionButton,admin);
 if(preview||editor){const banner=document.createElement('div');banner.className='site-preview-banner';banner.textContent=editor?({fr:'Aperçu du contenu · les modifications restent privées jusqu’à leur publication.',en:'Content preview · changes remain private until published.',nl:'Inhoudsvoorbeeld · wijzigingen blijven privé tot publicatie.'}[lang]):w.preview;document.querySelector('header').before(banner);}
 if(page==='index'){
  const link=document.createElement('a');link.className='hero-gallery-link';link.href=`${lang==='fr'?base:`${base}${lang}/`}domaine${preview?'?preview=demo':editor?'?preview=admin&editor=1':''}`;link.innerHTML=`<span>▦</span>${w.gallery}<span>↗</span>`;document.querySelector('.hero').append(link);
 }
 if(page==='tarifs'){
  const faq=document.createElement('section');faq.className='faq section-wrap';faq.innerHTML=`<div><span class="eyebrow">${w.faqLabel}</span><h2>${w.faq}</h2></div><div class="faq-list">${w.questions.map(([q,a])=>`<details><summary>${q}<span aria-hidden="true">+</span></summary><p>${a}</p></details>`).join('')}</div>`;
  if(page==='index')document.querySelector('.cta').before(faq);else document.querySelector('main').append(faq);
 }
 const cta=document.querySelector('.cta');
 if(cta){
  const ambient=document.createElement('div');ambient.className='cta-ambient';ambient.setAttribute('aria-hidden','true');ambient.innerHTML='<span></span><span></span><span></span>';cta.prepend(ambient);
  const proof=document.createElement('div');proof.className='cta-proof';proof.innerHTML=w.proof.map(item=>`<span><i aria-hidden="true"></i>${esc(item)}</span>`).join('');cta.querySelector('.button')?.after(proof);
  if(!reduced&&matchMedia('(hover: hover) and (pointer: fine)').matches){
   cta.addEventListener('pointermove',event=>{const box=cta.getBoundingClientRect();cta.style.setProperty('--glow-x',`${((event.clientX-box.left)/box.width)*100}%`);cta.style.setProperty('--glow-y',`${((event.clientY-box.top)/box.height)*100}%`);},{passive:true,signal});
   cta.addEventListener('pointerleave',()=>{cta.style.removeProperty('--glow-x');cta.style.removeProperty('--glow-y');},{signal});
  }
 }
 if(!reduced&&matchMedia('(hover: hover) and (pointer: fine)').matches){
  document.querySelectorAll('.card-photo,.gallery-photo').forEach(frame=>{
   frame.addEventListener('pointermove',event=>{if(document.documentElement.dataset.motion==='reduce')return;const rect=frame.getBoundingClientRect();frame.style.setProperty('--photo-x',`${((event.clientX-rect.left)/rect.width-.5)*-7}px`);frame.style.setProperty('--photo-y',`${((event.clientY-rect.top)/rect.height-.5)*-7}px`);},{passive:true,signal});
   frame.addEventListener('pointerleave',()=>{frame.style.removeProperty('--photo-x');frame.style.removeProperty('--photo-y');},{signal});
  });
 }
 document.querySelectorAll('.facts .icon,.amenities .icon,.card-icon .icon,.rate-icon .icon,.place-heading .icon').forEach(icon=>icon.classList.add('motion-icon'));
 const published=photos.filter(x=>x.published).sort((a,b)=>a.position-b.position);
 const validURL=p=>{if(!p.url)return null;try{const u=new URL(p.url,location.origin);const configuredOrigin=import.meta.env.VITE_SUPABASE_URL?new URL(import.meta.env.VITE_SUPABASE_URL).origin:null;if(u.protocol==='https:'||u.origin===location.origin||u.origin===configuredOrigin||(preview&&/^data:image\/(png|jpeg|webp);base64,/.test(p.url)))return p.url;}catch{}return null;};
 function paint(el,p){const url=validURL(p);if(!url)return;el.style.backgroundImage=`url("${url.replaceAll('"','%22')}")`;el.style.backgroundSize='cover';el.style.backgroundPosition='center';el.setAttribute('role','img');el.setAttribute('aria-label',p.title);el.dataset.realPhoto='true';}
 for(const kind of ['manor','pool','bedroom','living','village']){
  const p=published.find(x=>x.category===kind&&validURL(x));if(!p)continue;
  document.querySelectorAll(`.photo-${kind}${kind==='manor'?',.hero-image':''}`).forEach(el=>paint(el,p));
  if(kind==='manor')document.querySelector('.hero-illustration')?.remove();
 }
 document.querySelectorAll('.photo-note').forEach(note=>{if(note.parentElement.querySelector('[data-real-photo]'))note.remove();});
 const gallery=document.querySelector('.gallery');
 if(gallery){
  ['manor','pool','bedroom','living','bathroom','games'].forEach((kind,i)=>{
   const p=published.find(x=>x.category===kind&&validURL(x));if(!p)return;
   const btn=gallery.children[i].querySelector('button');btn.dataset.photo=kind;btn.dataset.photoTitle=p.title;
   btn.innerHTML='<div class="photo"></div><span aria-hidden="true">↗</span>';paint(btn.querySelector('.photo'),p);
  });
  const seen=new Set();published.filter(x=>validURL(x)).forEach(p=>{if(!seen.has(p.category)&&p.category!=='village'){seen.add(p.category);return;}const article=document.createElement('article');const btn=document.createElement('button');btn.className='gallery-photo';btn.dataset.photo=p.category;btn.dataset.photoTitle=p.title;btn.setAttribute('aria-label',p.title);btn.innerHTML='<div class="photo"></div><span aria-hidden="true">↗</span>';paint(btn.firstElementChild,p);const title=document.createElement('h2');title.textContent=p.title;article.append(btn,title);gallery.append(article);});
  const buttons=[...gallery.querySelectorAll('[data-photo]')];let index=0;
  const modal=document.querySelector('#photo-dialog');
  const show=i=>{index=(i+buttons.length)%buttons.length;const source=buttons[index];const area=document.querySelector('#lightbox-photo');area.replaceChildren(source.firstElementChild.cloneNode(true));modal.querySelector('p').textContent=source.dataset.photoTitle||source.getAttribute('aria-label');modal.querySelector('.lightbox-count').textContent=`${String(index+1).padStart(2,'0')} / ${String(buttons.length).padStart(2,'0')}`;};
  const nav=document.createElement('div');nav.className='lightbox-controls';nav.innerHTML=`<button aria-label="${w.previous}" class="lightbox-prev">←</button><span class="lightbox-count" aria-live="polite"></span><button aria-label="${w.next}" class="lightbox-next">→</button>`;modal.append(nav);
  buttons.forEach((btn,i)=>btn.addEventListener('click',e=>{e.stopImmediatePropagation();show(i);modal.showModal();},{capture:true,signal}));
  nav.querySelector('.lightbox-prev').addEventListener('click',()=>show(index-1),{signal});nav.querySelector('.lightbox-next').addEventListener('click',()=>show(index+1),{signal});
  document.addEventListener('keydown',e=>{if(!modal.open)return;if(e.key==='ArrowLeft'){e.preventDefault();show(index-1);}if(e.key==='ArrowRight'){e.preventDefault();show(index+1);}},{signal});
 }
 const header=document.querySelector('.site-header');
 const progress=document.createElement('div');progress.className='reading-progress';progress.setAttribute('aria-hidden','true');document.querySelector('header').append(progress);
 let queued=false;const onScroll=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{header.classList.toggle('is-scrolled',window.scrollY>30);const max=document.documentElement.scrollHeight-window.innerHeight;progress.style.transform=`scaleX(${max>0?window.scrollY/max:0})`;queued=false;});};window.addEventListener('scroll',onScroll,{passive:true,signal});onScroll();
 if(!reduced&&'IntersectionObserver'in window){
  observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}),{threshold:.08,rootMargin:'0px 0px -20px 0px'});
  document.querySelectorAll('.intro-copy,.intro-visual,.section-heading,.experience-card,.history-copy,.slow-heading,.moment,.faq>div,.cta,.gallery article,.story,.rate-grid article,.area-layout,.contact-info,.facts>div,.stay-planner,.stay-shortcuts,.amenities .amenity-item,.useful a,.contact-item').forEach((el,i)=>{el.classList.add('reveal');el.style.setProperty('--delay',`${Math.min(i%3,2)*65}ms`);observer.observe(el);});
 }
 document.querySelector('.menu-toggle')?.addEventListener('click',e=>header.classList.toggle('menu-is-open',e.currentTarget.getAttribute('aria-expanded')==='true'),{signal});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const menu=document.querySelector('#mobile-nav');menu.hidden=true;document.querySelector('.menu-toggle')?.setAttribute('aria-expanded','false');header.classList.remove('menu-is-open');}},{signal});
}
