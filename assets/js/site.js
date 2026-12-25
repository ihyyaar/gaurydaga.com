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
    stampEls.forEach(el => io.observe(el));
  }

  /* Gentle rise for marked blocks */
  const rises = document.querySelectorAll('[data-rise]');
  if (!reduce && rises.length) {
    rises.forEach(el => el.classList.add('rise'));
    const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -8% 0px' });
    rises.forEach(el => io2.observe(el));
  }
})();
