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
