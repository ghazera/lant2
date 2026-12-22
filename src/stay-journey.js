import './stay-journey.css';

const copy = {
  fr: { label: 'VOTRE PROCHAINE PARENTHÈSE', title: 'Et si on se retrouvait ici ?', arrival: 'Arrivée', departure: 'Départ', guests: 'Voyageurs', action: 'Préparer mon séjour', flexible: 'Dates encore ouvertes ? Voir les tarifs', note: 'Une demande, un échange personnel. La réservation se confirme ensemble.', capacity: n => `Jusqu’à ${n} personnes`, place: 'Saint-Cirgues · Lot', rates: 'Dates & tarifs', dock: 'Une maison, vos retrouvailles.', request: 'Faire ma demande', navigate: 'Préparer votre séjour', links: ['Le domaine en images', 'Tarifs & disponibilités', 'Venir au domaine'], datesError: 'Choisissez un départ après votre arrivée.', summary: 'Votre séjour', empty: 'Choisissez vos dates dans le calendrier ou le formulaire.', nights: n => `${n} nuit${n > 1 ? 's' : ''}`, people: n => `${n} voyageur${n > 1 ? 's' : ''}`, steps: ['Vos dates & vos envies', 'Un échange avec nous', 'Votre séjour confirmé ensemble'] },
  en: { label: 'YOUR NEXT ESCAPE', title: 'What if we all met here?', arrival: 'Arrival', departure: 'Departure', guests: 'Guests', action: 'Plan my stay', flexible: 'Dates still flexible? View rates', note: 'An enquiry, a personal conversation. Your booking is confirmed together.', capacity: n => `Up to ${n} guests`, place: 'Saint-Cirgues · Lot', rates: 'Dates & rates', dock: 'A house to come together.', request: 'Make an enquiry', navigate: 'Plan your stay', links: ['Explore the estate', 'Rates & availability', 'Getting here'], datesError: 'Choose a departure after your arrival.', summary: 'Your stay', empty: 'Choose your dates in the calendar or the form.', nights: n => `${n} night${n > 1 ? 's' : ''}`, people: n => `${n} guest${n > 1 ? 's' : ''}`, steps: ['Your dates & wishes', 'A conversation with us', 'Your stay confirmed together'] },
  nl: { label: 'EVEN HELEMAAL WEG', title: 'Zullen we hier samenkomen?', arrival: 'Aankomst', departure: 'Vertrek', guests: 'Gasten', action: 'Mijn verblijf plannen', flexible: 'Data nog flexibel? Bekijk de tarieven', note: 'Een aanvraag, een persoonlijk gesprek. We bevestigen je boeking samen.', capacity: n => `Tot ${n} gasten`, place: 'Saint-Cirgues · Lot', rates: 'Data & tarieven', dock: 'Een huis om samen te komen.', request: 'Een aanvraag doen', navigate: 'Plan je verblijf', links: ['Bekijk het domein', 'Tarieven & beschikbaarheid', 'Route naar het domein'], datesError: 'Kies een vertrek na je aankomst.', summary: 'Je verblijf', empty: 'Kies je data in de kalender of het formulier.', nights: n => `${n} nacht${n > 1 ? 'en' : ''}`, people: n => `${n} gast${n > 1 ? 'en' : ''}`, steps: ['Je data & wensen', 'Een gesprek met ons', 'Je verblijf samen bevestigd'] },
};
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
const isoDate = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const nextDate = value => { const date = new Date(`${value}T12:00:00`); date.setDate(date.getDate() + 1); return isoDate(date); };
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && isoDate(new Date(`${value}T12:00:00`)) === value;

// Carry only validated stay details; no personal information goes into the URL.
export function readStayDetails(search, capacity) {
  const params = new URLSearchParams(search);
  const arrival = params.get('arrival'), departure = params.get('departure'), people = Number(params.get('people'));
  const result = {};
  if (isDate(arrival) && isDate(departure) && arrival >= isoDate(new Date()) && departure > arrival) Object.assign(result, { arrival, departure });
  if (Number.isInteger(people) && people >= 1 && people <= capacity) result.people = String(people);
  return result;
}

let controller;
export function enhanceStayJourney({ lang, page, base, preview, editor, capacity, formState }) {
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller, w = copy[lang], languageRoot = lang === 'fr' ? base : `${base}${lang}/`;
  const query = preview ? `?preview=demo${editor ? '&editor=1' : ''}` : editor ? '?preview=admin&editor=1' : '';
  const href = (target, hash = '') => `${languageRoot}${target === 'index' ? '' : target}${query}${hash}`;
  const media = matchMedia('(prefers-reduced-motion: reduce)');

  if (page === 'index') {
    const panel = document.createElement('section');
    panel.id = 'preparer'; panel.className = 'stay-planner section-wrap';
    panel.setAttribute('aria-labelledby', 'stay-title');
    panel.innerHTML = `<div class="stay-heading"><div><span class="eyebrow">${w.label}</span><h2 id="stay-title">${w.title}</h2></div><span class="stay-capacity">${w.capacity(capacity)}<span>${w.place}</span></span></div>
      <form class="stay-fields" id="quick-stay" action="${languageRoot}tarifs" method="get">
        ${preview || editor ? `<input type="hidden" name="preview" value="${preview ? 'demo' : 'admin'}">` : ''}
        ${editor ? '<input type="hidden" name="editor" value="1">' : ''}
        <label><span>${w.arrival}</span><input type="date" name="arrival" min="${isoDate(new Date())}" required></label>
        <label><span>${w.departure}</span><input type="date" name="departure" min="${nextDate(isoDate(new Date()))}" required></label>
        <label><span>${w.guests}</span><select name="people">${Array.from({ length: capacity }, (_, i) => `<option value="${i + 1}" ${i === 1 ? 'selected' : ''}>${w.people(i + 1)}</option>`).join('')}</select></label>
        <button class="button" type="submit">${w.action}${arrow}</button>
      </form><div class="stay-footnote"><p>${w.note}</p><a href="${href('tarifs')}">${w.flexible}${arrow}</a></div>`;
    (document.querySelector('.facts') || document.querySelector('.hero')).after(panel);
    const form = panel.querySelector('form'), arrival = form.elements.arrival, departure = form.elements.departure;
    for (const key of ['arrival', 'departure', 'people']) if (formState[key]) form.elements[key].value = formState[key];
    const validate = () => {
      departure.min = arrival.value ? nextDate(arrival.value) : nextDate(isoDate(new Date()));
      departure.setCustomValidity(departure.value && arrival.value && departure.value <= arrival.value ? w.datesError : '');
    };
    form.addEventListener('input', validate, { signal }); validate();
    form.addEventListener('submit', event => {
      event.preventDefault();
      validate(); if (!form.reportValidity()) return;
      location.assign(`${form.action}?${new URLSearchParams(new FormData(form))}#demande`);
    }, { signal });
    const primary = document.querySelector('.hero-content > .button');
    const secondary = document.querySelector('.hero-secondary');
    secondary.href = primary.href; secondary.innerHTML = primary.innerHTML;
    primary.href = '#preparer'; primary.innerHTML = `${w.action}${arrow}`;
    document.querySelector('.hero-gallery-link > span:last-child').innerHTML = arrow;

    const shortcuts = document.createElement('nav'); shortcuts.className = 'stay-shortcuts'; shortcuts.setAttribute('aria-label', w.navigate);
    shortcuts.innerHTML = ['domaine', 'tarifs', 'contact'].map((target, i) => `<a href="${href(target)}"><span class="shortcut-number" aria-hidden="true">0${i + 1}</span>${w.links[i]}${arrow}</a>`).join('');
    panel.append(shortcuts);
  }

  if (page === 'tarifs') {
    const steps = document.createElement('ol'); steps.className = 'booking-steps section-wrap'; steps.setAttribute('aria-label', w.navigate);
    steps.innerHTML = w.steps.map((text, i) => `<li><span aria-hidden="true">0${i + 1}</span>${text}</li>`).join('');
    document.querySelector('.page-heading').after(steps);
    document.querySelector('.calendar-section').id = 'calendrier';
    const summary = document.createElement('div'); summary.className = 'stay-summary'; summary.setAttribute('role', 'status');
    summary.innerHTML = `<span class="eyebrow">${w.summary}</span><p></p><span class="stay-summary-detail"></span>`;
    document.querySelector('#enquiry-form').before(summary);
    const form = document.querySelector('#enquiry-form');
    const updateSummary = () => {
      const { arrival, departure, people } = form.elements;
      const valid = isDate(arrival.value) && isDate(departure.value) && departure.value > arrival.value;
      const formatter = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' });
      summary.querySelector('p').textContent = valid ? `${formatter.format(new Date(`${arrival.value}T12:00:00`))} — ${formatter.format(new Date(`${departure.value}T12:00:00`))}` : w.empty;
      const nights = valid ? Math.round((Date.parse(`${departure.value}T00:00:00Z`) - Date.parse(`${arrival.value}T00:00:00Z`)) / 86400000) : 0;
      summary.querySelector('.stay-summary-detail').textContent = valid ? `${w.nights(nights)} · ${w.people(Number(people.value))}` : '';
      summary.classList.toggle('has-dates', valid);
    };
    form.addEventListener('input', updateSummary, { signal });
    document.querySelector('#calendar-days').addEventListener('click', updateSummary, { signal });
    updateSummary();
  }

  // This shortcut gives way to forms and open menus, including the mobile keyboard.
  const dock = document.createElement('aside'); dock.className = 'booking-dock'; dock.hidden = true; dock.setAttribute('aria-label', w.navigate);
  dock.innerHTML = `<div><strong>${w.dock}</strong><span>${w.capacity(capacity)}<span class="dock-location"> · ${w.place}</span></span></div><a class="dock-details" href="${href('domaine')}">${w.links[0]}</a><a class="button" href="${page === 'tarifs' ? '#demande' : href('tarifs')}">${page === 'tarifs' ? w.request : w.rates}${arrow}</a>`;
  document.querySelector('#app').append(dock);
  const hero = document.querySelector('.hero'), photo = document.querySelector('.hero-image');
  const blockers = [...document.querySelectorAll('.stay-planner, .enquiry, .cta')];
  let frame;
  const paint = () => {
    frame = undefined;
    const inView = blockers.some(el => { const rect = el.getBoundingClientRect(); return rect.top < innerHeight - 70 && rect.bottom > 110; });
    const editing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    dock.hidden = window.scrollY < (hero ? hero.offsetHeight : 180) || inView || editing || document.querySelector('.menu-toggle')?.getAttribute('aria-expanded') === 'true';
    if (photo) {
      const rect = hero.getBoundingClientRect();
      // A small desktop-only drift, with no timer or continuous animation loop.
      photo.style.translate = !media.matches && document.documentElement.dataset.motion !== 'reduce' && innerWidth > 1020 ? `0 ${Math.max(0, Math.min(-rect.top * .09, 48))}px` : 'none';
    }
  };
  const schedule = () => { if (frame === undefined) frame = requestAnimationFrame(paint); };
  for (const event of ['scroll', 'resize']) window.addEventListener(event, schedule, { passive: true, signal });
  for (const event of ['focusin', 'focusout']) document.addEventListener(event, schedule, { signal });
  document.querySelector('.menu-toggle')?.addEventListener('click', schedule, { signal });
  // Native pointer focus on a sticky header can scroll back to its original position.
  document.querySelector('.menu-toggle')?.addEventListener('pointerdown', event => {
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
  }, { signal });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') schedule(); }, { signal });
  media.addEventListener('change', schedule, { signal });
  document.addEventListener('lantuejouls:motionchange', schedule, { signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true });
  paint();
}
