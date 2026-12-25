/* Home: one pinned stage.
   1. The yellow ink fades off the portrait.
   2. The blue ink fades off and the second sentence comes in next to the red print.
   3. The top of the page peels back from the left like tape, folding over itself and tearing along the
      perforation, and ABOUT ME is pressed into the paper underneath. The red print fades into the blue,
      which stays put as the passport photo, the words of the hello sentences travel into the passport fields,
      the passport fills in around them and the seal is stamped on the photo.
   Below 900px there is no pin: the inks fade over the first screen and the passport sits below. */
(() => {
  const stage = document.querySelector('.stage');
  if (!stage) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desk = matchMedia('(min-width: 900px)');
  const $ = s => stage.querySelector(s), $$ = s => [...stage.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const pin = $('.pin'), yellow = $('.yellow'), red = $('.red'), blue = $('.blue'), two = $('.two'), cue = $('.cue');
  const layers = $('.layers'), name = $('.name'), word = $('.word'), seal = $('.seal'), stub = $('.stub');
  const fadeOut = $$('.notch');
  const perf = $('.perf');
  const mphs = $$('.hello .mph');
  const targets = {}; $$('[data-id]').forEach(t => targets[t.dataset.id] = t);
  const fields = $$('.field');
  const rl = $$('.rl');
  const intBits = $$('.int .label');
  const mrzCh = $$('.mrz i');

  /* the words of the first sentence that don't travel, so they can fade on their own */
  const one = $('.hello .one');
  [...one.childNodes].forEach(n => {
    if (n.nodeType !== 3) return;
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(w => {
      if (!w) return;
      if (/^\s+$/.test(w)) frag.append(w);
      else { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; frag.append(s); }
    });
    n.replaceWith(frag);
  });
  const loose = $$('.hello .w');

  /* ABOUT ME letters, stamped in when the moment comes */
  const wtxt = word.textContent; word.setAttribute('aria-label', wtxt);
  word.innerHTML = [...wtxt].map(c => c === ' ' ? ' ' : `<span class="ch" aria-hidden="true">${c}</span>`).join('');
  word.querySelectorAll('.ch').forEach((s, i) => s.style.animationDelay = (i * 80) + 'ms');

  /* GAURY DAGA is stamped on load by site.js; once that is done, scrolling takes over its letters */
  let nameChs = [];
  const nameFree = () => { if (name.classList.contains('stamped') || name.classList.contains('pending')) name.classList.remove('stamped', 'pending'); nameChs = [...name.querySelectorAll('.ch')]; };
  name.addEventListener('animationend', e => { const c = name.querySelectorAll('.ch'); if (e.target === c[c.length - 1]) nameFree(); });

  word.addEventListener('animationend', e => { const c = word.querySelectorAll('.ch'); if (e.target === c[c.length - 1] && word.classList.contains('stamped')) { word.classList.remove('stamped'); word.classList.add('done'); } });

  /* the stub peels back like tape: left of the fold line it is flipped over onto the right (the back of the
     paper, with the letters faintly showing through), lifts and tilts; the bottom edge is torn along the perforation */
  const flapWrap = document.createElement('div'); flapWrap.className = 'flapwrap at'; flapWrap.style.cssText = '--x:0;--y:0;--w:1440';
  const flap = stub.cloneNode(true); flap.className = 'flap'; flap.setAttribute('aria-hidden', 'true');
  flap.querySelectorAll('[data-stamp]').forEach(el => el.removeAttribute('data-stamp'));
  flap.querySelectorAll('.pending, .stamped').forEach(el => el.classList.remove('pending', 'stamped'));
  flap.querySelectorAll('h1').forEach(el => { const d = document.createElement('div'); d.className = el.className; d.innerHTML = el.innerHTML; el.replaceWith(d); });
  flapWrap.append(flap); stub.after(flapWrap);
  let peelQ = 0;
  function peel(q) {
    peelQ = q;
    if (!desk.matches) { stub.style.clipPath = ''; flap.style.visibility = 'hidden'; return; }
    const W = stub.offsetWidth, H = stub.offsetHeight, edgeY = H - 4 * (W / 1440), x = q * W * 1.04, step = 9 * (W / 1440);
    const zig = (from, to) => { const pts = []; const dir = from > to ? -1 : 1; for (let X = from; dir < 0 ? X >= to - step : X <= to + step; X += dir * step) { const c = Math.min(Math.max(X, Math.min(from, to)), Math.max(from, to)); pts.push(`${c.toFixed(1)}px ${(edgeY + (Math.round(X / step) % 2 ? 3 : -1)).toFixed(1)}px`); } return pts; };
    stub.style.clipPath = x >= W ? 'inset(0 0 100% 0)' : `polygon(${[`${x.toFixed(1)}px 0`, `${W}px 0`, ...zig(W, x)].join(',')})`;
    if (q <= 0) { flap.style.visibility = 'hidden'; return; }
    flap.style.visibility = 'visible';
    flap.style.height = H + 'px';
    flap.style.clipPath = `polygon(${['0 0', `${x.toFixed(1)}px 0`, ...zig(x, 0)].join(',')})`;
    const lift = Math.pow(q, 1.6) * H * .35, a = 5 * q;
    flap.style.setProperty('--fx', x + 'px');
    flap.style.transform = `translate(${x}px, ${H}px) rotate(${-a}deg) translate(${-x}px, ${-H - lift}px) translate(${2 * x}px, 0) scaleX(-1)`;
  }
  const cutStub = () => peel(peelQ);
  /* keep the stub's paper lined up with the page's paper while it sits still */
  function alignPaper() { const r = pin.getBoundingClientRect(); stub.style.backgroundPosition = `${-r.left}px ${-r.top}px`; }

  /* pressed letters sink a little deeper near the cursor */
  let px = -1e4, py = -1e4, sx = -1e4, sy = -1e4;
  if (!reduce && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', () => { px = py = -1e4; });
  }
  function dent() {
    sx += (px - sx) * .15; sy += (py - sy) * .15;
    const R = Math.min(innerWidth, 1440) * .12;
    const chs = [...(word.classList.contains('done') ? word.querySelectorAll('.ch') : []), ...(nameChs.length && !stub.classList.contains('moving') ? nameChs : [])];
    chs.forEach(c => {
      const b = c.getBoundingClientRect(), dx = b.left + b.width / 2 - sx, dy = b.top + b.height / 2 - sy;
      const f = Math.exp(-(dx * dx + dy * dy) / (R * R));
      c.style.setProperty('--d', (1 + 3.2 * f).toFixed(3));
    });
  }


  /* ---------- after the passport: show the passport code, fly through the O, ride the Experience route ----------
     The stage scroll is counted in screen heights (vh):
       0-300   masthead to passport (above)
       300-340 the stage slides up so the passport code and CV link come into view
       360-470 the O of ABOUT ME opens and you fly through it
       470-800 the camera follows the dotted route; each stamp lands as the line reaches it
       800-830 the whole map, then the page scrolls on to Work */
  const frameEl = $('.frame'), ride = $('.ride'), world = $('.ride .world'), sheet = $('.sheet');
  const ROUTE = 'M 0 0 C 21.294642857142858 7.5714286434146025 36.4375 176.7928590042479 111.20535714285714 187.86607321472482 C 185.97321428571428 198.93928742520174 370.2428542545863 102.87678673752514 446.2410714285714 104.5803581371642 C 522.2392886025565 106.28392953680326 555.6482146467481 188.7178590273674 585.3660714285714 182.18750173216387 C 615.0839282103948 175.5625016691761 621.4250231512956 119.53392988842496 625.0214516775949 110.73214390993856 C 628.6178802038942 101.93035793145215 609.8785945347377 86.21965520740243 603.2535945347377 86.78751237822314 C 596.6285945347377 87.26072666843655 580.4446430376598 105.62144076768311 585.3660714285714 113.76072692038765 C 590.2874998194831 121.9000130730922 602.2125245503017 133.8250243785196 632.5928802490234 135.71788153937325 C 662.9732359477451 137.70538146801113 694.6785714285714 158.52678722149324 767.5535714285714 125.40178690655435 C 840.4285714285714 92.27678659161546 999.9017857142856 97.95535807417642 1087.4464285714284 187.86607321472482 C 1174.9910714285713 277.7767883552732 1042.9642857142858 329.83036027874857 1048.642857142857 386.6160751043581 C 1054.3214285714284 443.40178992996766 1186.5374971117292 546.5625051964917 1117.2589285714284 565.4910768050281 C 827.1785714285713 603.8214343123145 921.8214285714286 449.95322144803845 664.8660714285714 452.8660757342359 C 547.9821428571429 454.19107572426884 493.4678585869925 548.7392911119903 450.9732142857143 542.3035765845709 C 408.38392857142856 535.8678620571516 381.88392270462856 470.0910991846876 378.00356565202986 461.2893132062012 C 374.2178513663156 452.58217044679134 392.5785598754883 436.49283818104414 399.2035598754883 436.87140961885603 C 405.8285598754883 437.1553382042664 422.39106574228833 455.1374814016107 417.75356565202986 463.37140987080716 C 413.02142279488703 471.69998155908013 413.9678585869925 484.57141016262653 371 486.5589100912644 C 328.0321414130075 488.5464100199023 169.88392857142856 479.4607174000943 132.97321428571428 519.5892906543271 C 96.0625 559.7178639085599 152.65892852629932 669.5982206519789 149.53571428571428 727.3303640580152 C 146.41250004512924 785.0625074640516 57.258928571428555 868.1589361034592 131.55357142857142 886.8035798599353 C 205.84821428571428 905.4482236164115 276.8303571428571 791.072943519636 542.7767857142857 794.5267932683198 C 652.0892857142857 795.94643613896 711.4303578649248 879.9892942613792 752.4107142857142 874.0267940241732 C 793.3910707065037 868.0642937869673 837.3053804295404 811.8464130034473 841.2803802490234 803.1392702440374 C 845.1607373016221 794.5267698011195 826.8946313943181 778.2482216821579 820.3642741612025 778.4375074010638 C 813.7392741612025 778.7214359864741 796.892880158765 796.5143162128658 801.5303802490234 804.8428879011387 C 806.1678803392819 813.1714595894117 858.2214278493608 865.3196510391172 899.5803571428571 867.8750082513989 C 940.9392864363534 870.4303654636806 998.7660743168422 761.6857217080259 1087.4464285714284 768.5000073065821 C 1367.1160714285713 768.5000073065821 1181.142857142857 867.8750082513989 1378 917.0892944335938';
  const COUNTER = 'M501 308Q581 308 581 463V1322Q581 1452 503 1452Q415 1452 415 1319V461Q415 379 435.0 343.5Q455 308 501 308Z';
  const geoPath = ride.querySelector('.geo'), maskPath = ride.querySelector('.mp');
  geoPath.setAttribute('d', ROUTE); maskPath.setAttribute('d', ROUTE);
  const L = geoPath.getTotalLength();
  maskPath.style.strokeDasharray = L; maskPath.style.strokeDashoffset = L;
  const rpt = l => { const q = geoPath.getPointAtLength(clamp(l, 0, L)); return [q.x + 66.68, q.y + 383.03]; };
  const stampEls = [...ride.querySelectorAll('.st')];
  const stampAt = stampEls.map(s => {
    const x = parseFloat(s.style.left), y = parseFloat(s.style.top), cx = x + parseFloat(s.style.width) * .45, cy = y + parseFloat(s.style.height) * .45;
    let best = 0, bd = 1e9; for (let l = 0; l <= L; l += 6) { const [px, py] = rpt(l), d = Math.hypot(px - cx, py - cy); if (d < bd) { bd = d; best = l; } }
    return best;
  });
  for (let i = 1; i < stampAt.length; i++) stampAt[i] = Math.max(stampAt[i], stampAt[i - 1] + 40);
  const maskURL = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='415 308 166 1144'><path transform='translate(0 1760) scale(1 -1)' d='${COUNTER}'/></svg>`)}")`;
  let og = null, cam = null, V = 0;
  function measureO() {
    if (!desk.matches) { og = null; return; }
    const keepF = frameEl.style.transform; frameEl.style.transform = 'none';
    const fr = frameEl.getBoundingClientRect(), pr = pin.getBoundingClientRect();
    const oCh = word.querySelectorAll('.ch')[2], r = oCh.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(word).fontSize), k = fs / 2048;
    const base = r.top + (r.height - 3083 * k) / 2 + 2409 * k;
    const x0 = r.left - fr.left + 415 * k, y0 = base - fr.top - 1452 * k, w = 166 * k, h = 1144 * k;
    const top = parseFloat(getComputedStyle(pin).top) || 0;
    const shift = Math.max(0, top + frameEl.offsetHeight - innerHeight + 24);
    const P = 1600, cx = x0 + w / 2, cy = y0 + h / 2;
    const fl = fr.left - pr.left;
    // the hole has to grow until it covers the whole screen
    const sMax = Math.max((Math.max(cx + fl, innerWidth - cx - fl) + 40) / (w * .42), (innerHeight + 200) / (h * .45));
    og = { x0, y0, w, h, cx, cy, P, fl, shift, sMax, top };
    sheet.style.left = (fl - P) + 'px'; sheet.style.top = -P + 'px';
    sheet.style.width = (frameEl.offsetWidth + 2 * P) + 'px'; sheet.style.height = (frameEl.offsetHeight + 2 * P) + 'px';
    const m = `linear-gradient(#000, #000), ${maskURL}`, pos = `0 0, ${x0 + P}px ${y0 + P}px`, size = `100% 100%, ${w}px ${h}px`;
    sheet.style.webkitMaskImage = sheet.style.maskImage = m;
    sheet.style.webkitMaskPosition = sheet.style.maskPosition = pos;
    sheet.style.webkitMaskSize = sheet.style.maskSize = size;
    sheet.style.webkitMaskRepeat = sheet.style.maskRepeat = 'no-repeat';
    sheet.style.webkitMaskComposite = 'xor'; sheet.style.maskComposite = 'exclude';
    sheet.style.transformOrigin = `${cx + P}px ${cy + P}px`;
    frameEl.style.transformOrigin = `${cx}px ${cy}px`;
    ride.style.top = -og.top + 'px'; ride.style.height = innerHeight + 'px';
    frameEl.style.transform = keepF;
    lastV = -1;
  }
  let lastV = -1;
  function beyond() {
    if (!og) return;
    const eB = ease(seg(V, 300, 340)), z = seg(V, 360, 470), ez = ease(z);
    const sh = og.shift * eB;
    const s = z > 0 ? Math.exp(Math.log(og.sMax) * ez) : 1;
    const tf = s > 1 || sh ? `translateY(${(-sh).toFixed(1)}px) scale(${s.toFixed(4)})` : '';
    frameEl.style.transform = tf;
    const zooming = z > 0 && z < 1;
    sheet.style.display = zooming ? 'block' : 'none';
    sheet.style.transform = tf;
    frameEl.style.visibility = z >= 1 ? 'hidden' : '';
    ride.style.visibility = z > 0 ? 'visible' : 'hidden';
    if (zooming) { const pr = pin.getBoundingClientRect(); sheet.style.backgroundPosition = `${-(pr.left + og.fl - og.P)}px ${-(pr.top - og.P)}px`; }
    if (z <= 0) return;

    // the camera: starts on the EXPERIENCE heading, drops to the start of the route, follows it, then pulls back
    const W = innerWidth, H = innerHeight, visTop = 64, cxS = W / 2;
    const d = seg(V, 470, 800), toRoute = ease(seg(d, 0, .14)), ride01 = seg(d, .14, .86), out = ease(seg(d, .86, 1));
    const Lt = L * ride01;
    maskPath.style.strokeDashoffset = L - Lt;
    stampEls.forEach((el, i) => el.classList.toggle('on', Lt >= stampAt[i] - 30 || d >= 1));
    const headS = Math.min(W / 1420, (H - visTop) / 460), near = Math.min(1, W / 1250), fit = Math.min(W / 1500, (H - visTop) / 1200);
    const dolly = 1 + .25 * (1 - ez);
    // the heading block (label, rule, word, legend) is centred across and sits a little above the middle
    const HX = 740, HY = 205;
    let tx = HX, ty = HY, ts = headS * dolly;
    if (toRoute > 0) { const [rx, ry] = rpt(Math.max(1, Lt)); tx = HX + (rx - HX) * toRoute; ty = HY + (ry - HY) * toRoute; ts = headS + (near - headS) * toRoute; }
    if (out > 0) { tx = tx + (720 - tx) * out; ty = ty + (930 - ty) * out; ts = ts + (fit - ts) * out; }
    if (!cam || z < 1) cam = [tx, ty, ts];
    else cam = cam.map((c, i) => c + ([tx, ty, ts][i] - c) * .07);
    const cyS = visTop + (H - visTop) * (.42 + .08 * toRoute);
    world.style.transform = `translate(${(cxS - cam[0] * cam[2]).toFixed(1)}px, ${(cyS - cam[1] * cam[2]).toFixed(1)}px) scale(${cam[2].toFixed(4)})`;
  }

  /* geometry, in screen pixels, from each travelling piece to where it lands */
  let geo = null;
  function measure() {
    if (!desk.matches) { geo = null; return; }
    const keep = [...mphs, two].map(el => [el, el.style.transform]);
    keep.forEach(([el]) => el.style.transform = 'none');
    const g = {};
    mphs.forEach(m => {
      const a = m.getBoundingClientRect(), t = targets[m.dataset.to].getBoundingClientRect();
      const s = parseFloat(getComputedStyle(targets[m.dataset.to]).fontSize) / parseFloat(getComputedStyle(m).fontSize);
      g[m.dataset.to] = { dx: t.left - a.left, dy: t.top - a.top, s };
    });
    const a = two.getBoundingClientRect(), t = targets.int.getBoundingClientRect();
    g.two = { dx: t.left - a.left, dy: t.top - a.top, s: parseFloat(getComputedStyle(targets.int).fontSize) / parseFloat(getComputedStyle(two).fontSize) };
    keep.forEach(([el, v]) => el.style.transform = v);
    geo = g;
    last = -1;
  }

  function progress() {
    if (!desk.matches) { V = 0; return clamp(scrollY / (innerHeight * .8)); }
    const r = stage.getBoundingClientRect();
    const top = parseFloat(getComputedStyle(pin).top) || 0;
    V = Math.max(0, (top - r.top) / innerHeight * 100);
    return seg(V, 0, 300);
  }

  const op = (el, v) => el.style.opacity = v.toFixed(3);
  function travel(el, g, t) { el.style.transform = `translate(${(g.dx * t).toFixed(1)}px, ${(g.dy * t).toFixed(1)}px) scale(${(1 + (g.s - 1) * t).toFixed(4)})`; }

  function clearAll() {
    [yellow, red, blue, two, cue, layers, seal, ...rl, ...$$('.rest'), ...fadeOut, ...mphs, ...loose, ...fields, ...intBits, ...mrzCh, ...Object.values(targets), ...name.querySelectorAll('.ch')]
      .forEach(el => { el.style.opacity = ''; el.style.transform = '';  el.style.removeProperty('--d'); });
    $$('.field dt').forEach(el => { el.style.opacity = ''; el.style.transform = ''; });
    word.classList.remove('stamped', 'done'); seal.classList.remove('on'); peel(0); stub.classList.remove('moving');
    frameEl.style.transform = ''; frameEl.style.visibility = ''; sheet.style.display = 'none'; ride.style.visibility = 'hidden';
  }

  let last = -1, wasDesk = desk.matches;
  function frame() {
    if (desk.matches !== wasDesk) { wasDesk = desk.matches; clearAll(); measure(); cutStub(); measureO(); }
    if (desk.matches) { alignPaper(); dent(); }
    const p = progress();
    if (desk.matches && (Math.abs(V - lastV) > .02 || cam)) { lastV = V; beyond(); }
    if (Math.abs(p - last) > .0004) {
      last = p;
      // steps 1 and 2: the inks fade, nothing moves sideways
      // yellow lifts first, then blue, so the second sentence sits next to the red print alone;
      // in the passport the red gives way to the blue
      op(yellow, 1 - seg(p, .04, .18));
      if (!desk.matches) { op(blue, 1 - seg(p, .22, .36)); op(red, 1); requestAnimationFrame(frame); return; }
      // red and blue fade across each other with a long overlap, so the two inks merge on the way
      const Mi = seg(p, .44, .86), xf = seg(Mi, .08, .5);
      op(red, 1 - ease(seg(xf, .35, 1)));
      op(blue, Math.max(1 - seg(p, .22, .36), ease(seg(xf, 0, .65))));
      const t2 = seg(p, .22, .34);
      if (cue) op(cue, 1 - seg(p, .01, .08));

      // step 3: the masthead becomes the passport
      const M = seg(p, .44, .86);
      fadeOut.forEach(el => op(el, 1 - seg(M, 0, .25)));

      // the stub peels off left to right; ABOUT ME is already pressed into the paper underneath
      const T = seg(M, 0, .4);
      if (T > 0 && !nameChs.length) nameFree();
      peel(ease(T));
      stub.classList.toggle('moving', T > 0);
      op(perf, 1 - seg(M, .4, .6));
      word.classList.remove('stamped'); word.classList.toggle('done', T > 0);

      if (geo) {
        loose.forEach(w => op(w, 1 - seg(M, .04, .22)));
        // the key words travel and land; the longer sentence lifts away before the interests text appears
        const mt = ease(seg(M, .12, .7));
        mphs.forEach(m => { travel(m, geo[m.dataset.to], mt); op(m, 1 - seg(M, .64, .74)); op(targets[m.dataset.to], seg(M, .66, .78)); });
        travel(two, geo.two, ease(seg(M, .12, .6)) * .35);
        op(two, Math.min(t2, 1 - seg(M, .18, .42)));
        two.style.transform += ` translateY(${((1 - t2) * 20).toFixed(1)}px)`;
        op(targets.int, seg(M, .56, .74));
      }

      rl.forEach(el => op(el, seg(M, .25, .55)));
      fields.forEach((f, i) => {
        const v = seg(M, .42 + i * .025, .62 + i * .025);
        const els = f.querySelector('[data-id]') ? f.querySelectorAll('dt, .rest') : [f];
        els.forEach(el => { op(el, v); el.style.transform = `translateY(${((1 - v) * 8).toFixed(1)}px)`; });
      });
      intBits.forEach(el => op(el, seg(M, .6, .8)));
      const n = Math.round(seg(M, .62, .97) * mrzCh.length);
      mrzCh.forEach((c, i) => c.style.opacity = i < n ? 1 : 0);
      seal.classList.toggle('on', M > .92);
    }
    requestAnimationFrame(frame);
  }

  /* the About link lands on the finished passport */
  const aboutY = () => {
    if (desk.matches) {
      const r = stage.getBoundingClientRect(), top = parseFloat(getComputedStyle(pin).top) || 0;
      return scrollY + r.top - top + innerHeight * 2.76;
    }
    return scrollY + word.getBoundingClientRect().top - 80;
  };
  window.site = window.site || {};
  window.site.land = Object.assign(window.site.land || {}, { '#about': () => { const y = aboutY(), l = window.site.lenis; if (l) l.scrollTo(y, { immediate: true }); else scrollTo(0, y); } });
  document.querySelectorAll('a[data-about]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    let y;
    if (desk.matches) {
      const r = stage.getBoundingClientRect(), top = parseFloat(getComputedStyle(pin).top) || 0;
      y = scrollY + r.top - top + innerHeight * 2.76;
    } else y = scrollY + word.getBoundingClientRect().top - 80;
    const l = window.site && window.site.lenis;
    l ? l.scrollTo(y) : scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }));

  if (!desk.matches) clearAll();
  measure(); cutStub(); measureO();
  if (document.fonts) document.fonts.ready.then(() => { measure(); measureO(); });
  addEventListener('load', () => { measure(); measureO(); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { measure(); cutStub(); measureO(); }, 120); });
  requestAnimationFrame(frame);
})();

/* The opening, first visit only: wait until the three ink images are ready, then let them fade in */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('first')) return;
  const imgs = [...document.querySelectorAll('.layers img')];
  const ready = Promise.all(imgs.map(i => i.decode ? i.decode().catch(() => {}) : Promise.resolve()));
  const go = () => { if (root.classList.contains('opening')) return; root.classList.add('opening'); document.dispatchEvent(new Event('opening')); };
  Promise.all([Promise.race([ready, new Promise(r => setTimeout(r, 2500))]), window.siteReady]).then(go);
})();

/* Work rows: breathing halftone thumbnails; hovering a row lifts the lens a little.
   On touch screens the row nearest the middle of the screen answers instead of hover. */
(() => {
  document.querySelectorAll('.prow').forEach(row => {
    const cv = row.querySelector('canvas[data-ht]');
    if (cv && window.halftone) window.halftone(cv, { src: cv.dataset.ht });
    row.addEventListener('pointerenter', () => { if (cv) cv.dataset.boost = 1; });
    row.addEventListener('pointerleave', () => { if (cv) cv.dataset.boost = 0; });
  });
  if (matchMedia('(hover: none)').matches) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('near', e.isIntersecting)), { rootMargin: '-40% 0px -40% 0px' });
    document.querySelectorAll('.prow').forEach(r => io.observe(r));
  }
})();

/* The skip button: appears once the passport is finished and stays until the work list is on screen */
(() => {
  const skip = document.querySelector('.skip'), stage = document.querySelector('.stage'), work = document.getElementById('work');
  if (!skip || !stage || !work) return;
  let workSeen = false;
  new IntersectionObserver(es => { workSeen = es[0].isIntersecting || es[0].boundingClientRect.top < 0; }, { rootMargin: '0px 0px -30% 0px' }).observe(work);
  const desk = matchMedia('(min-width: 900px)');
  function tick() {
    let past;
    if (desk.matches) { const r = stage.getBoundingClientRect(); past = -r.top > innerHeight * 2.8; }
    else { const m = document.querySelector('.int'); past = m && m.getBoundingClientRect().bottom < innerHeight; }
    skip.classList.toggle('show', past && !workSeen);
    skip.tabIndex = past && !workSeen ? 0 : -1;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  skip.addEventListener('click', e => {
    e.preventDefault(); e.stopImmediatePropagation();
    const l = window.site && window.site.lenis, y = work.getBoundingClientRect().top + scrollY - 40;
    l ? l.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' });
  }, true);
})();

/* Contact form: checks the fields, posts to /api/contact, stamps RECEIVED when it lands */
(() => {
  const f = document.getElementById('cform');
  if (!f) return;
  const status = f.querySelector('.cstatus'), btn = f.querySelector('.sendbtn');
  const say = (t, err) => { status.textContent = t; status.classList.toggle('err', !!err); };
  f.addEventListener('submit', async e => {
    e.preventDefault();
    f.querySelectorAll('.bad').forEach(el => el.classList.remove('bad'));
    const d = Object.fromEntries(new FormData(f));
    const miss = [];
    if (!d.name || !d.name.trim()) miss.push(f.querySelector('#cf-name'));
    if (!d.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) miss.push(f.querySelector('#cf-email'));
    if (!d.message || !d.message.trim()) miss.push(f.querySelector('#cf-msg'));
    if (miss.length) { miss.forEach(el => el.classList.add('bad')); say('Please fill in the marked fields.', true); miss[0].focus(); return; }
    btn.disabled = true; say('Sending…');
    try {
      const r = await fetch(f.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      const out = await r.json().catch(() => ({}));
      if (!r.ok || !out.ok) throw new Error(out.error || 'failed');
      f.classList.add('done'); say('Thanks, ' + d.name.trim().split(' ')[0] + '. Your message is with me and I\u2019ll reply soon.');
      f.querySelectorAll('input, textarea').forEach(el => el.value = '');
    } catch (err) {
      say('That didn\u2019t go through. Please try again in a minute, or reach me on LinkedIn.', true);
    } finally { btn.disabled = false; }
  });
})();
