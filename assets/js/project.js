/* Project pages: reading rail, breathing halftones, and the small motions on reach. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = () => innerWidth >= 1100;

  /* Breathing halftones (hero and the next project) */
  document.querySelectorAll('canvas[data-ht]').forEach(cv => window.halftone && window.halftone(cv, { src: cv.dataset.ht, dur: 1100, instant: document.documentElement.classList.contains('arrive') && !!cv.closest('.hero') }));

  /* Reading rail: one number per section, the current one large and in the project colour,
     the next one small, the rest folded into short dashes */
  const rail = document.querySelector('.rail ol');
  const steps = [];
  document.querySelectorAll('[data-step]').forEach(sec => {
    const n = sec.dataset.step;
    let s = steps.find(x => x.n === n);
    if (!s) {
      s = { n, secs: [] };
      const li = document.createElement('li');
      li.innerHTML = `<a href="#${sec.id}" aria-label="Section ${n}"><span>${n}</span><i></i></a>`;
      li.querySelector('a').addEventListener('click', e => {
        e.preventDefault();
        if (window.site && site.lenis) site.lenis.scrollTo(sec, { offset: -40, duration: 1.2 });
        else sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      });
      rail.appendChild(li); s.li = li; steps.push(s);
    }
    s.secs.push(sec);
  });
  const railBox = document.querySelector('.rail');
  const hero = document.querySelector('.hero');
  const next = document.querySelector('.next');
  let cur = -1;
  function setRail() {
    const mid = innerHeight * .42;
    let c = 0;
    steps.forEach((s, i) => { if (s.secs[0].getBoundingClientRect().top < mid) c = i; });
    const heroGone = hero.getBoundingClientRect().bottom < innerHeight * .55;
    const endBand = next || document.querySelector('#contact');
    const nextIn = endBand && endBand.getBoundingClientRect().top < innerHeight * .6;
    railBox.classList.toggle('on', heroGone && !nextIn);
    const rr = railBox.getBoundingClientRect(), ym = rr.top + rr.height / 2;
    railBox.classList.toggle('dark', [...document.querySelectorAll('.hmw, .darkband')].some(h => { const b = h.getBoundingClientRect(); return b.top < ym && b.bottom > ym; }));
    if (c !== cur) {
      cur = c;
      steps.forEach((s, i) => {
        s.li.className = i === c ? 'cur' : i === c + 1 ? 'nxt' : 'far';
        s.li.querySelector('a').toggleAttribute('aria-current', i === c);
      });
    }
  }

  /* Dotted flow lines (05) draw down with the scroll */
  const lines = [...document.querySelectorAll('.flowline')];
  function draw() {
    lines.forEach(l => {
      const r = l.getBoundingClientRect();
      const p = reduce ? 1 : Math.min(1, Math.max(0, (innerHeight * .8 - r.top) / (r.height * .9)));
      l.style.setProperty('--draw', p.toFixed(3));
    });
  }

  let ticking = false;
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; setRail(); draw(); }); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  setRail(); draw();

  /* ---------- Reveals ----------
     Everything arrives as you reach it: pictures fade in from a soft blur once they have loaded,
     headlines rise word by word, the synopsis card and the photos drop onto the page like prints,
     tags and step numbers stamp on, rules and poll bars draw across. Items that arrive together
     are staggered in reading order. */
  const root = document.documentElement;
  if (!reduce) {
    root.classList.add('js');
    const all = [];
    const add = (el, ...cls) => { if (!el || el.classList.contains('rv')) return; el.classList.add('rv', ...cls); all.push(el); };
    const splitWords = el => {
      const walk = n => [...n.childNodes].forEach(c => {
        if (c.nodeType === 3) {
          const parts = c.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(t => { if (!t) return; if (/^\s+$/.test(t)) frag.appendChild(document.createTextNode(t)); else { const w = document.createElement('span'); w.className = 'w'; w.textContent = t; frag.appendChild(w); } });
          c.replaceWith(frag);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
      });
      walk(el);
      el.querySelectorAll('.w').forEach((w, i) => w.style.transitionDelay = (i * 38) + 'ms');
    };

    document.querySelectorAll('.fsec').forEach(sec => {
      const hmw = sec.closest('.hmw');
      sec.querySelectorAll('.at').forEach(el => {
        if (el.matches('canvas')) return;
        if (hmw) { if (el.classList.contains('t')) splitWords(el); return; }
        if (el.classList.contains('hr')) return add(el, 'rv-rule');
        if (el.classList.contains('bar')) return add(el, 'rv-bar');
        if (el.classList.contains('tag')) return add(el, 'rv-tag');
        if (el.classList.contains('card')) return add(el, 'rv-drop');
        if (el.classList.contains('pic')) {
          if (el.classList.contains('deco') && !el.classList.contains('flowline')) return add(el, 'rv-up');
          if (el.classList.contains('flowline')) return;
          return add(el, 'rv-pic');
        }
        if (el.classList.contains('t')) {
          if (el.closest('.golink')) return;
          if (el.classList.contains('press')) return;           // stamped by site.js
          const st = getComputedStyle(el);
          const fs = +el.style.getPropertyValue('--fs');
          if (st.fontFamily.includes('Anton')) return add(el, 'rv-stamp');
          if (el.matches('h1, h2')) { splitWords(el); return add(el, 'rv-words'); }
          if (st.fontStyle === 'italic' && fs >= 24) { splitWords(el); return add(el, 'rv-words', 'soft'); }
          return add(el, 'rv-up');
        }
        if (el.classList.contains('golink')) return add(el, 'rv-up');
        if (el.classList.contains('framed') || el.classList.contains('shape')) return add(el, 'rv-up');
      });
    });

    // stagger what arrives together, in reading order
    const indexOf = new Map(all.map((el, i) => [el, i]));
    const ready = el => el.tagName !== 'IMG' || el.complete ? Promise.resolve() : Promise.race([new Promise(r => { el.addEventListener('load', r, { once: true }); el.addEventListener('error', r, { once: true }); }), new Promise(r => setTimeout(r, 1200))]);
    const io = new IntersectionObserver(es => {
      const hits = es.filter(e => e.isIntersecting).map(e => e.target).sort((x, y) => indexOf.get(x) - indexOf.get(y));
      hits.forEach((el, i) => {
        io.unobserve(el);
        const d = Math.min(i, 10) * 85 + (el.closest('.card') ? 450 : 0);
        ready(el).then(() => setTimeout(() => el.classList.add('in'), d));
      });
    }, { threshold: .15, rootMargin: '0px 0px -7% 0px' });
    (window.siteReady || Promise.resolve()).then(() => all.forEach(el => io.observe(el)));

    // numbers in the testing results count up
    document.querySelectorAll('h2.at').forEach(h => {
      const m = h.textContent.trim().match(/^(~?)(\d+)$/); if (!m) return;
      const target = +m[2], pre2 = m[1], ws = h.querySelector('.w');
      const o2 = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; o2.disconnect();
        const t0 = performance.now(), run = t => { const k = Math.min(1, (t - t0) / 1400), v = Math.round(target * (1 - (1 - k) ** 3)); (ws || h).textContent = pre2 + v; if (k < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); }, { threshold: .6 });
      o2.observe(h);
    });
  }

  /* The How might we band lights up word by word as you scroll through it */
  const hmwWords = [...document.querySelectorAll('.hmw .w')];
  function lightHmw() {
    if (!hmwWords.length) return;
    const band = document.querySelector('.hmw').getBoundingClientRect();
    const p = reduce ? 1 : Math.min(1, Math.max(0, (innerHeight * .9 - band.top) / (band.height * .9 + innerHeight * .25)));
    const n = Math.round(p * hmwWords.length);
    hmwWords.forEach((w, i) => w.classList.toggle('lit', i < n));
  }

  addEventListener('scroll', () => requestAnimationFrame(lightHmw), { passive: true });
  lightHmw();

  /* Arrows: the scroll cue bobs, the next-project arrow slides on hover */
  document.querySelectorAll('.scrollcue, .nextlink').forEach(el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n; while ((n = walker.nextNode())) {
      const i = n.textContent.search(/[↓→]/); if (i < 0) continue;
      const after = n.splitText(i); after.splitText(1);
      const sp = document.createElement('span'); sp.className = el.classList.contains('scrollcue') ? 'bob' : 'nudge'; sp.textContent = after.textContent; after.replaceWith(sp); break;
    }
  });


  /* Pinned card: scale it down just enough to fit the screen */
  function fitPins() {
    document.querySelectorAll('.pinbox').forEach(b => {
      const u = Math.min(innerWidth, 1440) / 1440, bh = +b.style.getPropertyValue('--bh');
      b.style.setProperty('--pins', Math.min(1, (innerHeight - 64 - 56) / (bh * u)).toFixed(3));
    });
  }
  fitPins(); addEventListener('resize', fitPins);

  let goNext = null;
  /* Next project: while the band holds, the Co-Mic picture grows from its square to the whole screen */
  const nb = document.querySelector('.next'), npic = nb && nb.querySelector('.next-pic');
  if (nb && npic) {
    const cue = document.createElement('span'); cue.className = 'opencue'; cue.textContent = 'Keep scrolling'; nb.querySelector('.fsec').appendChild(cue);
    const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    const openUp = () => {
      if (!wide() || reduce) { ['left', 'top', 'width', 'height'].forEach(k => npic.style[k] = ''); nb.classList.remove('open'); return; }
      const r = nb.getBoundingClientRect(), stage = innerHeight - 64;
      const p = Math.min(1, Math.max(0, (64 - r.top) / Math.max(1, r.height - stage)));
      const e = ease(Math.min(1, p / .85));
      const u = Math.min(innerWidth, 1440) / 1440, side = Math.max(0, (innerWidth - 1440 * u) / 2);
      const a = { l: 831 * u, t: 0, w: 609 * u + side, h: stage };
      const z = { l: -side, t: -0, w: innerWidth, h: stage };
      npic.style.left = (a.l + (z.l - a.l) * e) + 'px';
      npic.style.top = (a.t + (z.t - a.t) * e) + 'px';
      npic.style.width = (a.w + (z.w - a.w) * e) + 'px';
      npic.style.height = (a.h + (z.h - a.h) * e) + 'px';
      npic.style.zIndex = e > 0 ? 0 : '';
      nb.classList.toggle('open', e > .55);
      const down = scrollY > lastY; lastY = scrollY;
      if (down && p >= .97 && !went && typeof goNext === 'function' && performance.now() - lastInput < 900 && performance.now() - shownAt > 900) { went = true; goNext(); }
    };
    let lastY = scrollY, went = false, lastInput = -1e9, shownAt = performance.now();
    ['wheel', 'touchmove', 'keydown'].forEach(t => addEventListener(t, () => { lastInput = performance.now(); }, { passive: true }));
    addEventListener('pageshow', e => {
      went = false; lastY = scrollY; shownAt = performance.now();
      if (e.persisted) {
        document.body.classList.remove('leaving');
        document.querySelectorAll('.fly').forEach(f => f.remove());
        npic.style.visibility = ''; npic.style.viewTransitionName = '';
        openUp();
      }
    });
    addEventListener('scroll', () => requestAnimationFrame(openUp), { passive: true });
    addEventListener('resize', openUp); openUp();
  }

  /* The service film plays in place on the real site. Hosts that refuse frames from other sites
     (like the preview) get a play button that opens the film on YouTube instead. */
  const canEmbed = /(^|\.)gaurydaga\.com$|\.vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
  document.querySelectorAll('.film').forEach(f => {
    const btn = f.querySelector('.play'), id = f.dataset.yt;
    if (!canEmbed) {
      const a = document.createElement('a');
      a.className = 'play'; a.href = `https://youtu.be/${id}`; a.target = '_blank'; a.rel = 'noopener';
      a.setAttribute('aria-label', 'Play the service film on YouTube'); a.innerHTML = '<span></span>';
      btn.replaceWith(a); return;
    }
    btn.addEventListener('click', () => {
      const ifr = document.createElement('iframe');
      ifr.src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
      ifr.title = 'Co-Mic service film'; ifr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      ifr.referrerPolicy = 'strict-origin-when-cross-origin'; ifr.allowFullscreen = true;
      f.appendChild(ifr); f.classList.add('playing');
    });
  });

  /* 04 system map: while the card is pinned, the steps come in one by one with the scroll */
  document.querySelectorAll('.pinrail').forEach(rail => {
    const items = [...rail.querySelectorAll('[data-seq]')]; if (!items.length) return;
    const n = Math.max(...items.map(i => +i.dataset.seq));
    if (reduce) return;
    rail.classList.add('seqwait');
    const box = rail.querySelector('.pinbox');
    const step = () => {
      const r = rail.getBoundingClientRect(), b = box.getBoundingClientRect();
      const travel = Math.max(1, r.height - b.height);
      const p = Math.min(1, Math.max(0, (b.top - r.top) / travel));
      const k = Math.floor(p * (n + .6) + .25);
      items.forEach(i => i.classList.toggle('on', +i.dataset.seq <= k));
    };
    addEventListener('scroll', () => requestAnimationFrame(step), { passive: true }); addEventListener('resize', step); step();
  });

  /* Go deeper: the sheets straighten a little under the cursor */
  document.querySelectorAll('.deeper .pic').forEach(p => {
    p.addEventListener('pointerenter', () => { p.style.translate = '0 -8px'; p.style.scale = '1.03'; });
    p.addEventListener('pointerleave', () => { p.style.translate = ''; p.style.scale = ''; });
    if (p.dataset.href) { p.style.cursor = 'pointer'; p.addEventListener('click', () => { const a = document.createElement('a'); a.href = p.dataset.href; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }); }
  });

  /* The whole next-project band is a link. On click the picture travels into the next page's opening
     (a cross-page view transition where the browser has one, otherwise it flies there first). */
  if (next) {
    const a = next.querySelector('.nextlink'), pic = next.querySelector('.next-pic');
    const go = e => {
      if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return;
      if (e) e.preventDefault();
      const url = new URL(a.href, location.href);
      try { sessionStorage.setItem('arrive', url.pathname); } catch (_) {}
      if (reduce || !wide() || !pic || url.hash) { location.href = url.href; return; }
      if ('onpagereveal' in window) { pic.style.viewTransitionName = 'hero'; location.href = url.href; return; }
      const r = pic.getBoundingClientRect(), u = Math.min(innerWidth, 1440) / 1440, side = Math.max(0, (innerWidth - 1440 * u) / 2);
      const fly = pic.cloneNode(); fly.className = 'fly'; fly.removeAttribute('style');
      Object.assign(fly.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      document.body.appendChild(fly); pic.style.visibility = 'hidden'; document.body.classList.add('leaving');
      const w = 680 * u + side;
      requestAnimationFrame(() => requestAnimationFrame(() => Object.assign(fly.style, { left: (innerWidth - w) + 'px', top: '64px', width: w + 'px', height: Math.max(967 * u, innerHeight - 64) + 'px' })));
      setTimeout(() => { location.href = url.href; }, 820);
    };
    a.addEventListener('click', go);
    goNext = () => go(null);
    next.querySelector('.fsec').addEventListener('click', e => { if (!e.target.closest('a')) go(e); });
  }
})();
