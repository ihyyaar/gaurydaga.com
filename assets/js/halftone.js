/* Breathing halftone (approved motion study 2, round 2).
   halftone(canvas, { src: 'path/to/dots.json', dur }) prints the image dot by dot along the 45° screen,
   then keeps a slow wave running through the dots; dots under the cursor swell like a lens.
   It pauses when the canvas is off screen. canvas.dataset.boost can raise the lens (used on row hover). */
window.halftone = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cache = {};
  const load = src => cache[src] || (cache[src] = fetch(src).then(r => r.json()));
  const over = t => { const c = 1.6; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

  return function halftone(cv, opts = {}) {
    const cx = cv.getContext('2d');
    let pts = [], ink = '#000', t0 = 0, raf = 0, visible = false, started = false, mx = -1e4, my = -1e4, lensR = 0, D = null;
    cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; mx = (e.clientX - r.left) * d; my = (e.clientY - r.top) * d; });
    cv.addEventListener('pointerleave', () => { mx = my = -1e4; });

    function layout() {
      if (!D) return;
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr);
      const W = cv.width, H = cv.height, s = Math.max(W / D.w, H / D.h), ox = (W - D.w * s) / 2, oy = (H - D.h * s) / 2, cell = D.cell / 1000 * D.w * s;
      lensR = Math.max(W, H) * .2; ink = `rgb(${D.ink.join(',')})`;
      pts = [];
      for (const [x, y, rr] of D.p) {
        const px = ox + x / 1000 * D.w * s, py = oy + y / 1000 * D.h * s;
        if (px < -cell || py < -cell || px > W + cell || py > H + cell) continue;
        pts.push([px, py, cell * .72 * rr / 100, (px / W + py / H) / 2 * (opts.dur || 900) + Math.random() * 120, (px + py) / Math.max(W, H)]);
      }
    }
    function frame(now) {
      raf = 0;
      const W = cv.width, H = cv.height, t = now - t0, boost = +(cv.dataset.boost || 0);
      cx.clearRect(0, 0, W, H); cx.fillStyle = ink;
      for (const [x, y, r, d, ph] of pts) {
        const p = reduce ? 1 : (t - d) / 520; if (p <= 0) continue;
        let rr = r * over(Math.min(1, p));
        if (!reduce) {
          rr *= 1 + (.14 + .06 * boost) * Math.sin(now / 900 - ph * 9);
          const dd = Math.hypot(x - mx, y - my); if (dd < lensR) rr *= 1 + (.7 + .3 * boost) * (1 - dd / lensR) ** 2;
        }
        if (rr > .3) { cx.beginPath(); cx.arc(x, y, rr, 0, 6.2832); cx.fill(); }
      }
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    }
    const io = new IntersectionObserver(async es => {
      visible = es[0].isIntersecting;
      if (visible && !started) { started = true; cv._ht = load(opts.src); D = await cv._ht; layout(); if (window.siteReady) await window.siteReady; t0 = performance.now() - (opts.instant ? 6000 : 0); }
      if (visible && pts.length && !raf) raf = requestAnimationFrame(frame);
    }, { rootMargin: '120px' });
    io.observe(cv);
    let lw = 0;
    new ResizeObserver(() => { const w = cv.clientWidth; if (Math.abs(w - lw) < 2) return; lw = w; layout(); if (!raf && pts.length) raf = requestAnimationFrame(frame); }).observe(cv);
    return { replay() { t0 = performance.now(); if (!raf) raf = requestAnimationFrame(frame); } };
  };
})();
