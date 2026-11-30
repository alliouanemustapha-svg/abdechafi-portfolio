import { projects, img, filters } from './projects.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const lerp = (a, b, t) => a + (b - a) * t;
const pad = (n) => String(n).padStart(2, '0');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ */
/* Smooth scroll (Lenis, loaded from CDN; native scroll if it fails)   */
/* ------------------------------------------------------------------ */
let lenis = null;
async function initSmoothScroll() {
  if (reduced) return;
  try {
    const { default: Lenis } = await import('https://cdn.jsdelivr.net/npm/lenis@1.1.13/+esm');
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    if (document.body.classList.contains('is-loading') || caseEl.classList.contains('is-open')) lenis.stop();
  } catch { lenis = null; }
}
function scrollToTarget(target, immediate = false, offset = 0) {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el && target !== 0) return;
  const y = el ? el.getBoundingClientRect().top + window.scrollY + offset : 0;
  if (lenis) lenis.scrollTo(y, { duration: 1.5, immediate, force: true });
  else window.scrollTo({ top: y, behavior: immediate || reduced ? 'auto' : 'smooth' });
}
function lockScroll(lock) {
  document.body.classList.toggle('is-locked', lock);
  if (lenis) lock ? lenis.stop() : lenis.start();
}

/* ------------------------------------------------------------------ */
/* Text splitting                                                       */
/* ------------------------------------------------------------------ */
function split(el) {
  if (el.dataset.splitDone) return;
  el.dataset.splitDone = '1';
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const inner = document.createElement('i');
          inner.style.setProperty('--i', i++);
          inner.textContent = part;
          w.append(inner);
          frag.append(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && /^(EM|STRONG|B)$/.test(child.tagName)) {
        walk(child);
      } else if (child.nodeType === 1 && child.classList.contains('pill')) {
        // keep image pills glued to the word before them so they never start a line
        const prev = child.previousSibling;
        if (prev && prev.classList?.contains('w')) { prev.classList.add('w--pill'); prev.append(child); }
      }
    });
  };
  walk(el);
}

/* ------------------------------------------------------------------ */
/* Reveal on scroll                                                     */
/* ------------------------------------------------------------------ */
function makeObserver(rootEl = null) {
  return new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); obs.unobserve(e.target); }
    });
  }, { root: rootEl, threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
}
const pageObserver = makeObserver();
function observe(scope, observer = pageObserver) {
  $$('[data-split]', scope).forEach((el) => { split(el); if (!el.closest('.hero')) observer.observe(el); });
  $$('[data-reveal], .reveal', scope).forEach((el) => observer.observe(el));
}

/* ------------------------------------------------------------------ */
/* Hero 3D stage                                                        */
/* ------------------------------------------------------------------ */
const stageEl = $('[data-stage]');
const scene = $('.stage__scene');
const stageProjects = ['sama', 'kacm', 'party-555', 'thabat-alhijaz', 'menara-mall-social'].map((s) => projects.find((p) => p.slug === s));
const slots = [ // x/y as fraction of stage size, z in px, rotation in deg
  { x: 0.02, y: 0.02, z: 140, r: -2 },
  { x: -0.30, y: -0.16, z: -60, r: -9 },
  { x: 0.31, y: -0.20, z: -160, r: 8 },
  { x: -0.24, y: 0.22, z: -260, r: 5 },
  { x: 0.30, y: 0.18, z: -340, r: -6 },
];
let stageOrder = stageProjects.map((_, i) => i);
const stageCards = stageProjects.map((p, i) => {
  const im = img(p.cover);
  const card = document.createElement('div');
  card.className = 'stage__card';
  card.style.setProperty('--i', i);
  card.style.setProperty('--ar', `${im.w} / ${im.h}`);
  card.innerHTML = `<div class="stage__float"><img src="${im.src}" alt="" width="${im.w}" height="${im.h}" ${i === 0 ? 'fetchpriority="high"' : ''} decoding="async"></div>`;
  scene.append(card);
  return card;
});
function layoutStage() {
  const { width: W, height: H } = stageEl.getBoundingClientRect();
  stageCards.forEach((card, ci) => {
    const slotIndex = stageOrder.indexOf(ci);
    const s = slots[slotIndex];
    const im = img(stageProjects[ci].cover);
    const ratio = im.h / im.w;
    let w = Math.min(W * (W < 600 ? 0.5 : 0.4), (H * 0.66) / ratio);
    if (ratio < 1) w = Math.min(W * (W < 600 ? 0.62 : 0.5), (H * 0.6) / ratio);
    card.style.setProperty('--w', `${w}px`);
    card.style.setProperty('--x', `${s.x * W}px`);
    card.style.setProperty('--y', `${s.y * H}px`);
    card.style.setProperty('--z', `${s.z}px`);
    card.style.setProperty('--r', `${s.r}deg`);
    card.style.zIndex = String(10 - slotIndex);
    card.classList.toggle('is-front', slotIndex === 0);
  });
  const front = stageOrder[0];
  $('[data-stage-index]').textContent = pad(projects.indexOf(stageProjects[front]) + 1);
  $('[data-stage-title]').textContent = `${stageProjects[front].title} — ${stageProjects[front].subtitle}`;
}
function cycleStage() { stageOrder.push(stageOrder.shift()); layoutStage(); }
let stageTimer = null;
function startStage() {
  layoutStage();
  if (!reduced) stageTimer = setInterval(() => { if (!document.hidden && !caseEl.classList.contains('is-open')) cycleStage(); }, 3400);
}
stageEl.addEventListener('click', () => { location.hash = `#/work/${stageProjects[stageOrder[0]].slug}`; });
stageEl.dataset.cursor = 'view';

/* ------------------------------------------------------------------ */
/* Work grid                                                            */
/* ------------------------------------------------------------------ */
const grid = $('[data-grid]');
grid.innerHTML = projects.map((p, i) => {
  const c = img(p.cover), h = img(p.hover);
  const ar = c.h / c.w > 1.05 ? '4 / 5' : '4 / 3';
  return `
  <article class="card" data-cat="${p.category}">
    <a class="card__link" href="#/work/${p.slug}" data-cursor="view" aria-label="${p.title}: ${p.subtitle}. View project">
      <div class="card__media" style="--ar:${ar}">
        <div class="card__tilt">
          <div class="reveal"><img class="card__img" src="${c.src}" alt="${p.title} — ${p.subtitle}" width="${c.w}" height="${c.h}" loading="lazy" decoding="async"></div>
          <div class="card__hover"><img src="${h.src}" alt="" width="${h.w}" height="${h.h}" loading="lazy" decoding="async"></div>
          <span class="card__tag">${p.discipline}</span>
        </div>
      </div>
      <div class="card__info">
        <span class="card__n">${pad(i + 1)}</span>
        <h3 class="card__title">${p.title} <em>${p.subtitle}</em></h3>
        <span class="card__year">${p.year}</span>
        <span class="card__cat">${p.discipline} <span class="card__arrow" aria-hidden="true">→</span></span>
      </div>
    </a>
  </article>`;
}).join('');

const filterBar = $('.filters');
filterBar.innerHTML = filters.map((f, i) => {
  const n = f.key === 'all' ? projects.length : projects.filter((p) => p.category === f.key).length;
  return `<button class="chip" type="button" data-filter="${f.key}" aria-pressed="${i === 0}">${f.label}<sup>${n}</sup></button>`;
}).join('');
filterBar.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-filter]');
  if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
  $$('[data-filter]', filterBar).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  const key = btn.dataset.filter;
  grid.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(16px)' }], { duration: reduced ? 0 : 260, easing: 'ease-in', fill: 'forwards' });
  await wait(reduced ? 0 : 260);
  grid.classList.toggle('is-filtered', key !== 'all');
  $$('.card', grid).forEach((c) => c.classList.toggle('is-out', key !== 'all' && c.dataset.cat !== key));
  grid.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: reduced ? 0 : 600, easing: 'cubic-bezier(.2,.7,0,1)', fill: 'forwards' });
  lenis?.resize();
});

// Hover: circular wipe from the pointer + subtle 3D tilt
if (finePointer) {
  $$('.card__media', grid).forEach((m) => {
    const tilt = $('.card__tilt', m);
    m.addEventListener('pointermove', (e) => {
      const r = m.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      m.style.setProperty('--mx', `${x * 100}%`);
      m.style.setProperty('--my', `${y * 100}%`);
      tilt.style.transform = `rotateY(${(x - 0.5) * 6}deg) rotateX(${(0.5 - y) * 6}deg)`;
    });
    m.addEventListener('pointerleave', () => { tilt.style.transform = ''; });
  });
}

/* ------------------------------------------------------------------ */
/* About: image pills inside the statement                             */
/* ------------------------------------------------------------------ */
const pillImgs = [img(projects[0].hover), img(projects[1].gallery[0]), img(projects[3].cover)];
$$('[data-pill]').forEach((el) => {
  const im = pillImgs[+el.dataset.pill];
  el.innerHTML = `<img src="${im.src}" alt="" loading="lazy" decoding="async">`;
});

/* ------------------------------------------------------------------ */
/* Services                                                             */
/* ------------------------------------------------------------------ */
const icon = (d) => `<svg class="svc__icon" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">${d}</svg>`;
const bySlug = (s) => projects.find((p) => p.slug === s);
const services = [
  { title: 'Brand Identity', desc: 'Logos, monograms and complete visual systems that give a brand one recognisable voice, in Arabic and Latin.',
    list: ['Logo & symbol', 'Typography', 'Colour system', 'Guidelines', 'Packaging'], thumb: bySlug('sama').hover,
    icon: icon('<circle cx="22" cy="22" r="18"/><path d="M22 8 36 22 22 36 8 22Z"/><path d="M22 15 29 22 22 29 15 22Z" fill="currentColor"/>') },
  { title: 'Social Media Design', desc: 'Content systems built for the feed: consistent enough to recognise instantly, flexible enough to post every day.',
    list: ['Post & story templates', 'Matchday & events', 'Carousels', 'Launch content'], thumb: bySlug('kacm').cover,
    icon: icon('<rect x="6" y="6" width="14" height="14" rx="2"/><rect x="24" y="6" width="14" height="14" rx="2" fill="currentColor"/><rect x="6" y="24" width="14" height="14" rx="2"/><rect x="24" y="24" width="14" height="14" rx="2"/>') },
  { title: 'Art Direction', desc: 'Setting the concept, mood and image style for a campaign or launch, then keeping every piece true to it.',
    list: ['Concept & moodboards', 'Photo direction', 'Key visuals'], thumb: bySlug('menara-mall-social').cover,
    icon: icon('<circle cx="22" cy="22" r="16"/><circle cx="22" cy="22" r="6" fill="currentColor"/><path d="M22 2v8M22 34v8M2 22h8M34 22h8"/>') },
  { title: 'Digital Design', desc: 'Visuals for screens of every size, from app promos and web banners to digital billboards and façade displays.',
    list: ['Digital billboards', 'App promo visuals', 'Web banners'], thumb: bySlug('menara-mall-billboard').hover,
    icon: icon('<rect x="4" y="8" width="36" height="22" rx="2"/><path d="M16 36h12M22 30v6"/><path d="M10 24l7-7 5 5 4-4 8 8" />') },
  { title: 'Creative Campaigns', desc: 'Big-idea campaigns that travel from a single key visual to posters, social content and out-of-home.',
    list: ['Campaign concept', 'Poster series', 'Teasers & reveals'], thumb: bySlug('party-555').cover,
    icon: icon('<path d="M22 4v36M4 22h36M9 9l26 26M35 9 9 35"/><circle cx="22" cy="22" r="5" fill="currentColor"/>') },
  { title: 'Visual Communication', desc: 'Turning information into clear, persuasive visuals: announcements, print, signage and everything a brand says in public.',
    list: ['Print & editorial', 'Announcements', 'Advertising'], thumb: bySlug('ctm-messagerie').cover,
    icon: icon('<path d="M6 10h32v20H18l-8 7v-7H6Z"/><path d="M13 18h18M13 23h11"/>') },
];
const svcWrap = $('[data-services]');
svcWrap.innerHTML = services.map((s, i) => {
  const t = img(s.thumb);
  return `
  <div class="svc" data-reveal style="--d:${(i % 3) * 90}">
    <article class="svc__card">
      <div class="svc__top"><span class="svc__n">${pad(i + 1)}</span>${s.icon}</div>
      <div class="svc__thumb" aria-hidden="true"><img src="${t.src}" alt="" loading="lazy" decoding="async"></div>
      <div class="svc__body">
        <h3 class="svc__title">${s.title}</h3>
        <p class="svc__desc">${s.desc}</p>
        <ul class="svc__list">${s.list.map((l) => `<li>${l}</li>`).join('')}</ul>
      </div>
    </article>
  </div>`;
}).join('');
if (finePointer && !reduced) {
  $$('.svc__card', svcWrap).forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.transform = `rotateY(${(x - 0.5) * 10}deg) rotateX(${(0.5 - y) * 10}deg)`;
      card.style.setProperty('--gx', `${x * 100}%`);
      card.style.setProperty('--gy', `${y * 100}%`);
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

/* ------------------------------------------------------------------ */
/* Case study (project page) + router + curtain transition             */
/* ------------------------------------------------------------------ */
const caseEl = $('#case');
const caseContent = $('[data-case-content]');
const curtain = $('.curtain');
const curtainLabel = $('.curtain__label');
let caseObserver = null;
let lastTrigger = null;
let busy = Promise.resolve();

function galleryHTML(list) {
  const items = list.map(img);
  const out = [];
  let i = 0;
  let landscapeRun = 0;
  while (i < items.length) {
    const it = items[i];
    const portrait = it.h / it.w > 1.05;
    if (portrait) {
      landscapeRun = 0;
      let j = i;
      while (j < items.length && items[j].h / items[j].w > 1.05) j++;
      const run = items.slice(i, j);
      let k = 0;
      while (k < run.length) {
        const left = run.length - k;
        const size = left === 1 ? 1 : left === 2 || left === 4 ? 2 : 3;
        run.slice(k, k + size).forEach((r) => out.push({ ...r, cls: size === 3 ? 'is-third' : size === 2 ? 'is-half' : 'is-solo' }));
        k += size;
      }
      i = j;
    } else {
      // first landscape in a run goes full-bleed; following ones pair up
      const next = items[i + 1];
      if (landscapeRun > 0 && next && next.h / next.w <= 1.05) {
        out.push({ ...it, cls: 'is-half' }, { ...next, cls: 'is-half' });
        i += 2;
      } else { out.push({ ...it, cls: '' }); i += 1; }
      landscapeRun++;
    }
  }
  return out.map((o) => `<figure class="case__fig reveal ${o.cls}" ${o.cls === 'is-solo' ? 'style="grid-column:2 / span 3"' : ''}><img src="${o.src}" alt="" width="${o.w}" height="${o.h}" loading="lazy" decoding="async"></figure>`).join('');
}

function renderCase(p) {
  const i = projects.indexOf(p);
  const next = projects[(i + 1) % projects.length];
  const cover = img(p.gallery[0]);
  const nextImg = img(next.cover);
  caseEl.style.setProperty('--tone', p.tone);
  $('[data-case-count]').textContent = `${pad(i + 1)} / ${pad(projects.length)}`;
  caseContent.innerHTML = `
    <header class="case__hero" style="--tone:${p.tone}">
      <p class="case__kicker"><span>${p.discipline}</span><span>—</span><span>${p.year}</span></p>
      <h2 class="case__title" id="case-title" data-split>${p.title}</h2>
      <span class="case__sub" data-reveal style="--d:300">${p.subtitle}</span>
      <div class="case__cover reveal"><img src="${cover.src}" alt="${p.title} — ${p.subtitle}" width="${cover.w}" height="${cover.h}" decoding="async"></div>
    </header>
    <div class="case__info">
      <dl class="case__meta">
        <div data-reveal><dt>Client</dt><dd>${p.client}</dd></div>
        <div data-reveal style="--d:60"><dt>Year</dt><dd>${p.year}</dd></div>
        <div data-reveal style="--d:120"><dt>Discipline</dt><dd>${p.discipline}</dd></div>
        <div data-reveal style="--d:180"><dt>Tools</dt><dd>${p.tools.join(', ')}</dd></div>
        <div data-reveal style="--d:240;grid-column:1/-1"><dt>Scope</dt><dd>${p.services.join(' · ')}</dd></div>
      </dl>
      <div>
        <p class="case__intro" data-reveal>${p.intro}</p>
        <a class="btn btn--ghost" href="${p.behance}" target="_blank" rel="noopener" data-reveal style="--d:120" data-magnetic>
          <span>View on Behance</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
        </a>
      </div>
    </div>
    <div class="case__gallery">${galleryHTML(p.gallery.slice(1))}</div>
    <a class="case__next" href="#/work/${next.slug}" data-cursor="view">
      <small>Next project — ${pad(projects.indexOf(next) + 1)}</small>
      <strong>${next.title} <em>${next.subtitle}</em></strong>
      <div class="case__next-img" aria-hidden="true"><img src="${nextImg.src}" alt="" loading="lazy" decoding="async"></div>
    </a>`;
  caseObserver?.disconnect();
  caseObserver = makeObserver(caseEl);
  observe(caseContent, caseObserver);
  bindMagnetic(caseContent);
  document.title = `${p.title} — ${p.subtitle} · Abdechafi Benidal`;
}

async function curtainIn(color, label) {
  if (reduced) return;
  curtain.style.background = color;
  curtainLabel.textContent = label;
  curtain.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 750, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' });
  curtainLabel.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 300, easing: 'cubic-bezier(.2,.7,0,1)', fill: 'forwards' });
  await wait(780);
}
async function curtainOut() {
  if (reduced) return;
  curtainLabel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
  const a = curtain.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: 800, delay: 120, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' });
  await a.finished;
}

async function openCase(slug, { animate = true } = {}) {
  const p = projects.find((x) => x.slug === slug);
  if (!p) { history.replaceState(null, '', location.pathname); return; }
  const isOpen = caseEl.classList.contains('is-open');
  if (animate) await curtainIn(p.tone, p.title);
  renderCase(p);
  caseEl.scrollTop = 0;
  if (!isOpen) {
    caseEl.classList.add('is-open');
    caseEl.setAttribute('aria-hidden', 'false');
    $('#main').setAttribute('inert', '');
    lockScroll(true);
  }
  caseEl.focus({ preventScroll: true });
  if (animate) await curtainOut();
  const title = $('#case-title', caseEl);
  requestAnimationFrame(() => title?.classList.add('in'));
}

async function closeCase({ animate = true } = {}) {
  if (!caseEl.classList.contains('is-open')) return;
  if (animate) await curtainIn('#0d0c0b', '');
  caseEl.classList.remove('is-open');
  caseEl.setAttribute('aria-hidden', 'true');
  $('#main').removeAttribute('inert');
  lockScroll(false);
  document.title = 'Abdechafi Benidal — Graphic Designer, Marrakech';
  if (lastTrigger) scrollToTarget(lastTrigger, true, -120);
  if (animate) await curtainOut();
  lastTrigger?.focus({ preventScroll: true });
  caseContent.innerHTML = '';
}

function route({ animate = true } = {}) {
  const m = location.hash.match(/^#\/work\/([\w-]+)/);
  busy = busy.then(() => (m ? openCase(m[1], { animate }) : closeCase({ animate }))).catch(console.error);
}
window.addEventListener('hashchange', () => route());

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#/work/"]');
  if (a) {
    if (!caseEl.contains(a)) lastTrigger = a.classList.contains('card__link') ? a : null;
    return; // hashchange does the rest
  }
  const closeLink = e.target.closest('.case__back, .case__close');
  if (closeLink) { e.preventDefault(); leaveCase(); }
});
function leaveCase() {
  // Drop the #/work/... hash without a jump; the browser Back button still returns to the project.
  history.pushState(null, '', location.pathname + location.search);
  route();
}
window.addEventListener('popstate', () => route());

/* ------------------------------------------------------------------ */
/* In-page anchors, nav, menu                                           */
/* ------------------------------------------------------------------ */
const nav = $('.nav');
const toggle = $('.nav__toggle');
const menu = $('#menu');
function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menu.setAttribute('aria-hidden', String(!open));
  lockScroll(open);
}
toggle.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));

$$('a[data-scroll]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  if (!id.startsWith('#') || id.startsWith('#/')) return;
  e.preventDefault();
  const wasOpen = document.body.classList.contains('menu-open');
  if (wasOpen) setMenu(false);
  setTimeout(() => scrollToTarget(id === '#home' ? 0 : id), wasOpen ? 350 : 0);
}));
$('[data-top]').addEventListener('click', () => scrollToTarget(0));

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (caseEl.classList.contains('is-open')) leaveCase();
  else if (document.body.classList.contains('menu-open')) setMenu(false);
});

let lastY = 0;
function onScroll(y) {
  const down = y > lastY && y > 240;
  if (!document.body.classList.contains('menu-open')) nav.classList.toggle('is-hidden', down);
  lastY = y;
}

/* ------------------------------------------------------------------ */
/* Cursor + magnetic                                                    */
/* ------------------------------------------------------------------ */
const cursor = $('.cursor');
const dot = $('.cursor__dot');
const ring = $('.cursor__ring');
const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
const ringPos = { ...mouse };
const tiltTarget = { x: 0, y: 0 }, tiltNow = { x: 0, y: 0 };
if (finePointer) {
  root.classList.add('has-cursor');
  window.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    dot.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
    tiltTarget.x = e.clientX / innerWidth - 0.5;
    tiltTarget.y = e.clientY / innerHeight - 0.5;
    cursor.classList.remove('is-hidden');
  }, { passive: true });
  document.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));
  document.addEventListener('pointerover', (e) => {
    const view = e.target.closest('[data-cursor="view"]');
    const link = e.target.closest('a, button, [data-magnetic], label');
    cursor.classList.toggle('is-view', !!view);
    cursor.classList.toggle('is-link', !view && !!link);
  });
}
function bindMagnetic(scope = document) {
  if (!finePointer || reduced) return;
  $$('[data-magnetic]', scope).forEach((el) => {
    if (el.dataset.magBound) return;
    el.dataset.magBound = '1';
    el.style.transition = 'transform .6s cubic-bezier(.2,.7,0,1)';
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

/* ------------------------------------------------------------------ */
/* Main loop: smooth scroll, cursor ring, stage tilt, hero parallax    */
/* ------------------------------------------------------------------ */
const heroName = $('.hero__name');
const heroBody = $('.hero__body');
function loop(t) {
  lenis?.raf(t);
  if (finePointer) {
    ringPos.x = lerp(ringPos.x, mouse.x, 0.18);
    ringPos.y = lerp(ringPos.y, mouse.y, 0.18);
    ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
  }
  const y = window.scrollY;
  if (y !== lastY) onScroll(y);
  if (!reduced && y < innerHeight * 1.2) {
    tiltNow.x = lerp(tiltNow.x, tiltTarget.x, 0.06);
    tiltNow.y = lerp(tiltNow.y, tiltTarget.y, 0.06);
    scene.style.transform = `rotateY(${tiltNow.x * 16}deg) rotateX(${-tiltNow.y * 12}deg)`;
    heroName.style.transform = `translate3d(0, ${y * 0.06}px, 0)`;
    heroBody.style.transform = `translate3d(0, ${y * 0.14}px, 0)`;
    heroBody.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.55)));
  }
  requestAnimationFrame(loop);
}

/* ------------------------------------------------------------------ */
/* Small things: clock, copy, year                                      */
/* ------------------------------------------------------------------ */
const clock = $('[data-clock]');
const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Casablanca' });
const tick = () => { clock.textContent = fmt.format(new Date()); };
tick(); setInterval(tick, 15000);
$('[data-year]').textContent = new Date().getFullYear();

$$('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
  const txt = $('.copy__txt', btn);
  try {
    await navigator.clipboard.writeText(btn.dataset.copy);
    txt.textContent = 'Copied ✓';
  } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: btn.dataset.copy });
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand?.('copy');
    ta.remove();
    txt.textContent = ok ? 'Copied ✓' : btn.dataset.copy;
  }
  btn.classList.add('is-done');
  setTimeout(() => { txt.textContent = 'Copy email'; btn.classList.remove('is-done'); }, 2200);
}));

/* ------------------------------------------------------------------ */
/* Boot: preloader → hero → router                                      */
/* ------------------------------------------------------------------ */
async function boot() {
  observe(document);
  bindMagnetic();
  const loader = $('.loader');
  const countEl = $('[data-count]');
  const firstImgs = $$('.stage__card img');
  const loaded = Promise.all(firstImgs.map((im) => (im.complete ? 1 : new Promise((r) => { im.onload = im.onerror = r; }))));
  const fonts = document.fonts?.ready ?? Promise.resolve();
  const ready = Promise.race([Promise.all([loaded, fonts]), wait(3500)]);
  const start = performance.now();
  const minTime = reduced ? 0 : 1300;
  let done = false;
  ready.then(() => { done = true; });
  await new Promise((resolve) => {
    const step = (now) => {
      const p = Math.min(1, (now - start) / minTime);
      const shown = Math.floor((done ? p : Math.min(p, 0.86)) * 100);
      countEl.textContent = shown;
      loader.style.setProperty('--p', shown / 100);
      if (done && p >= 1) resolve(); else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  initSmoothScroll(); // fire and forget; native scroll until it is ready
  loader.classList.add('is-done');
  document.body.classList.remove('is-loading');
  startStage();
  await wait(reduced ? 0 : 350);
  root.classList.add('is-ready');
  $$('.hero [data-split]').forEach((el) => el.classList.add('in'));
  requestAnimationFrame(loop);
  if (location.hash.startsWith('#/work/')) route({ animate: false });
  setTimeout(() => loader.remove(), 1400);
}
window.addEventListener('resize', () => { layoutStage(); });
boot();
