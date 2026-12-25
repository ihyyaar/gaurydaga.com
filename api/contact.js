// Contact form backend (Vercel serverless function, Node runtime).
// The site posts JSON here; this sends it to Gaury by email through Resend and sets Reply-To to the visitor,
// so pressing Reply in Gmail answers them directly. Gaury's address lives only in the environment variables.
//
// Environment variables to set in Vercel (Project > Settings > Environment Variables):
//   RESEND_API_KEY   the key from resend.com (API Keys)
//   CONTACT_TO       the inbox that receives messages, e.g. gaury.daga2007@gmail.com
//   CONTACT_FROM     optional; defaults to "Portfolio <onboarding@resend.dev>".
//                    Once gaurydaga.com is verified in Resend, use e.g. "Portfolio <hello@gaurydaga.com>".

const recent = new Map(); // light rate limit per warm instance: 5 messages per 10 minutes per address

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false, error: 'method' }); }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  // the hidden "website" field is a trap for bots; pretend it worked
  if (body.website) return res.status(200).json({ ok: true });

  const name = clean(body.name, 120);
  const organisation = clean(body.organisation, 160);
  const email = clean(body.email, 200);
  const message = String(body.message ?? '').replace(/\r/g, '').trim().slice(0, 4000);

  if (!name || !message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'missing' });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now(), list = (recent.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  if (list.length >= 5) return res.status(429).json({ ok: false, error: 'slow down' });
  list.push(now); recent.set(ip, list);

  const key = process.env.RESEND_API_KEY, to = process.env.CONTACT_TO;
  if (!key || !to) return res.status(500).json({ ok: false, error: 'not set up' });

  const subject = `Portfolio message from ${name}${organisation ? ` (${organisation})` : ''}`;
  const text = `Name: ${name}\nOrganisation: ${organisation || '-'}\nEmail: ${email}\n\nPurpose:\n${message}\n\nSent from the contact form on gaurydaga.com`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#161616">
    <p style="margin:0 0 4px"><b>${esc(name)}</b>${organisation ? `, ${esc(organisation)}` : ''}</p>
    <p style="margin:0 0 16px">${esc(email)}</p>
    <p style="margin:0 0 24px;white-space:pre-wrap">${esc(message)}</p>
    <p style="margin:0;color:#5e5b55;font-size:12px">Sent from the contact form on gaurydaga.com. Reply to this email to answer ${esc(name)} directly.</p></div>`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>', to: [to], reply_to: email, subject, text, html })
    });
    if (!r.ok) { console.error('resend', r.status, await r.text()); return res.status(502).json({ ok: false, error: 'send failed' }); }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ ok: false, error: 'send failed' });
  }
}
