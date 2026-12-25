/* Loading sheet: a plain paper page with the name and a thin rule that fills as the page loads.
   It lifts once the fonts, the images and the first halftone prints are ready, so nobody sees a half-built page.
   Pages reached through the project-to-project transition skip it (html.arrive). CSS hides it after 9s whatever happens. */
(() => {
  const root = document.documentElement;
  if (root.classList.contains('arrive') || root.classList.contains('lr')) { root.classList.add('lr'); window.siteReady = Promise.resolve(); return; }
  const fontsOk = !!document.fonts;
  if (fontsOk) document.fonts.load('500 15px Jost').then(() => root.classList.add('lf'), () => root.classList.add('lf')); else root.classList.add('lf');
  const faces = ['400 1em Anton', '400 1em Jost', '500 1em Jost', '400 1em "Libre Bodoni"', '500 1em "Libre Bodoni"', 'italic 400 1em "Libre Bodoni"'];
  const fonts = fontsOk ? Promise.all(faces.map(f => document.fonts.load(f).catch(() => {}))).then(() => document.fonts.ready) : Promise.resolve();
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
  // progress: images that load up front, plus the fonts
  const imgs = [...document.images].filter(i => i.loading !== 'lazy');
  const total = imgs.length + 1; let done = 0;
  const tick = () => { done++; root.style.setProperty('--lp', Math.min(.94, done / total).toFixed(3)); };
  imgs.forEach(i => i.complete ? tick() : (i.addEventListener('load', tick, { once: true }), i.addEventListener('error', tick, { once: true })));
  fonts.then(tick);
  const frames = n => new Promise(r => { const f = () => (--n ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); });
  // halftone canvases already on screen (halftone.js keeps each canvas's data request on cv._ht)
  const prints = () => Promise.all([...document.querySelectorAll('canvas[data-ht]')].map(c => c._ht).filter(Boolean)).catch(() => {});
  const ready = Promise.all([fonts, loaded]).then(prints).then(() => frames(3)).then(() => new Promise(r => setTimeout(r, 80)));
  window.siteReady = Promise.race([ready, new Promise(r => setTimeout(r, 8000))]).then(() => {
    root.style.setProperty('--lp', 1);
    root.classList.add('lr');
  });
})();

/* Gaury Daga portfolio — shared motion.
   Every effect respects prefers-reduced-motion and works with touch. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const root = document.documentElement;

  /* Smooth scroll with a little weight */
  let lenis = null;
  try {
    if (!reduce && window.Lenis) {
      lenis = new Lenis({ lerp: 0.1 });
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
      document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        if (id.length > 1 && document.querySelector(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -72 }); history.replaceState(null, '', id); }
      }));
    }
  } catch (e) { lenis = null; }
  window.site = { lenis, reduce };

  /* Coming in from another page with #work, #contact or #about: land on that section once the layout has settled
     (home.js can register a custom landing for a hash, e.g. the About passport) */
  const landOnHash = () => {
    const h = location.hash; if (!h || h.length < 2) return;
    const custom = window.site.land && window.site.land[h];
    if (custom) return custom();
    const el = document.querySelector(h); if (!el) return;
    const y = el.getBoundingClientRect().top + scrollY - 64;
    if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo(0, y);
  };
  if ('scrollRestoration' in history && location.hash) history.scrollRestoration = 'manual';
  addEventListener('load', () => requestAnimationFrame(() => requestAnimationFrame(landOnHash)));

  /* Light over pressed type: follows the cursor, or the scroll on touch screens */
  let tx = 1, ty = 1, lx = 1, ly = 1;
  if (!reduce) {
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      tx = (e.clientX / innerWidth - .5) * -3; ty = (e.clientY / innerHeight - .5) * -3;
    }, { passive: true });
    if (touch) addEventListener('scroll', () => { ty = Math.sin(scrollY / 320) * 1.5; tx = Math.cos(scrollY / 440) * 1.1; }, { passive: true });
    const light = () => {
      lx += (tx - lx) * .08; ly += (ty - ly) * .08;
      root.style.setProperty('--lx', lx.toFixed(3)); root.style.setProperty('--ly', ly.toFixed(3));
      requestAnimationFrame(light);
    };
    requestAnimationFrame(light);
  }

  /* Stamped words: split into letters, press them in when they reach the screen */
  const stampEls = [...document.querySelectorAll('[data-stamp]')];
  stampEls.forEach(el => {
    const txt = el.textContent;
    el.setAttribute('aria-label', txt.trim());
    el.innerHTML = [...txt].map(c => c === ' ' ? ' ' : `<span class="ch" aria-hidden="true">${c}</span>`).join('');
    if (!reduce) el.classList.add('pending');
  });
  const stamp = el => {
    const gap = +el.dataset.stamp || 90;
    el.querySelectorAll('.ch').forEach((s, i) => s.style.animationDelay = (i * gap) + 'ms');
    el.classList.remove('pending'); el.classList.add('stamped');
  };
  if (!reduce) {
    // data-stamp-delay holds a stamp back on a first visit, so the opening can finish first
    const first = root.classList.contains('first');
    // (home.js fires 'opening' once the portrait images are ready and the inks start)
    let opened = !first;
    document.addEventListener('opening', () => { opened = true; });
    const later = (el, d) => opened ? setTimeout(() => stamp(el), d) : document.addEventListener('opening', () => setTimeout(() => stamp(el), d), { once: true });
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const d = first ? +(e.target.dataset.stampDelay || 0) : 0; d ? later(e.target, d) : stamp(e.target); io.unobserve(e.target); } }), { threshold: .3 });
    window.siteReady.then(() => stampEls.forEach(el => io.observe(el)));
  }

  /* Gentle rise for marked blocks */
  const rises = document.querySelectorAll('[data-rise]');
  if (!reduce && rises.length) {
    rises.forEach(el => el.classList.add('rise'));
    const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -8% 0px' });
    window.siteReady.then(() => rises.forEach(el => io2.observe(el)));
  }

  /* Contact: the frame is sized to the screen, but the form has fixed-size labels and fields, so on short screens
     the frame grows to hold the form and the reply line under it. When a reply appears, it is scrolled into view. */
  const cframe = document.querySelector('.cframe'), cform = cframe && cframe.querySelector('form');
  if (cform) {
    const st = cform.querySelector('.cstatus');
    const fit = () => {
      cframe.style.removeProperty('--u'); cframe.style.removeProperty('height');
      if (innerWidth < 900) return;
      // shrink the whole frame a little at a time until the form and its reply line fit under the header
      const avail = innerHeight - 64 - 20;
      let u = cframe.offsetWidth / 1440;
      const need = () => Math.max(cframe.offsetHeight, cform.offsetTop + cform.offsetHeight + (st && st.textContent ? st.offsetHeight + 26 : 70));
      for (let i = 0; i < 10 && need() > avail; i++) { u *= .97; cframe.style.setProperty('--u', u + 'px'); }
      const n = need(); if (n > cframe.offsetHeight) cframe.style.height = n + 'px';
    };
    fit(); addEventListener('resize', fit); window.siteReady.then(fit);
    if (st) new MutationObserver(() => {
      if (!st.textContent) return;
      fit();
      const b = st.getBoundingClientRect(), over = b.bottom + 24 - innerHeight;
      if (over > 0) lenis ? lenis.scrollTo(scrollY + over) : scrollBy({ top: over, behavior: reduce ? 'auto' : 'smooth' });
    }).observe(st, { childList: true, characterData: true, subtree: true });
  }
})();
