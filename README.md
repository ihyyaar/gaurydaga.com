# gaurydaga.com

Portfolio site of Gaury Daga. Plain HTML, CSS and JavaScript, with no build step, hosted on Vercel.

- `index.html`: home (masthead, About passport, Experience, Work, Contact)
- `floorum/`, `co-mic/`, `humnava/`: the three project pages
- `assets/`: shared styles, scripts, fonts and images
- `api/contact.js`: the contact form. It sends each message by email through Resend.

## Settings in Vercel

| Name | What it is |
| --- | --- |
| `RESEND_API_KEY` | API key from resend.com |
| `CONTACT_TO` | The email address that receives contact messages |
| `CONTACT_FROM` | Optional. The sender, once gaurydaga.com is verified in Resend, e.g. `Gaury Daga <hello@gaurydaga.com>` |

Every push to `main` goes live on its own.
