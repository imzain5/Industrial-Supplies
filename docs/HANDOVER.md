# Handover

Static HTML, CSS and JavaScript on Vercel, with small serverless functions in `api/`. There is no build step: what is in the repository is what is served. `main` is the live site; every other branch gets a private Vercel preview.

## Settings in Vercel

| Variable | Needed for | Notes |
|---|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Enquiry desk storage | Added by the Upstash Redis integration (Vercel Marketplace). |
| `ADMIN_PASSWORD` | Signing in at `/admin.html` | Use a long passphrase. Changing it signs everyone out. |
| `ADMIN_SECRET` | Optional | A long random string. If it is not set, the site creates one in the store automatically. |
| `RESEND_API_KEY`, `ENQUIRY_FROM` | Optional email copy of each enquiry | See `ENQUIRIES.md`. |

Never put any of these in a file in the repository or in client JavaScript.

## Enquiry desk

- Website enquiries are saved first, and emailed too if Resend is set up. If the store is unreachable and email is not set up, the visitor is told the enquiry was not sent and keeps their draft.
- Attachments are kept for 180 days, then deleted automatically so the free database (about 256 MB) cannot fill up. Download anything you need to keep.
- If an attachment cannot be stored, the enquiry is still saved, with a note asking the team to request the file by email.
- Sign-in is limited to 8 attempts per connection and 60 in total every 15 minutes.

## Security headers

`vercel.json` sends a Content-Security-Policy and related headers on every page. Two consequences for anyone editing:

1. **Inline scripts are allowed by hash.** The two small inline scripts at the top of every page are listed by their SHA-256 hash. If you change one, or add a new inline script, update the hash in `vercel.json` or browsers will block it. `node --test docs/csp.test.cjs` tells you if they do not match.
2. **No inline event handlers** (`onclick="..."`, `onsubmit="..."`). Attach events in the `.js` files instead.

Images from other websites are blocked except `images.unsplash.com` (Energy desk). Add a host to `img-src` in `vercel.json` if you need another.

## Tests

```
node --test docs/*.test.cjs
```

Covers enquiry validation and routing, admin sign-in, cookie tampering, rate limiting, attachment fallback and the policy hashes. Nothing leaves the machine.

## Content you can edit

| What | Where |
|---|---|
| Leadership on the About page | `leadership-data.js`. Only people with a name appear on the live site. Add portraits to `media/`. |
| Project register | `projects-data.js` |
| Product search index | `products-index.js` |
| Arabic text | `translations.js`. Each English sentence on the page is looked up exactly; add the Arabic beside it. |
| HF alkylation page | `hf-alkylation.html`; the unit map content is in `services.js` (`ZONES`). |
| Shutdowns page | `shutdowns.html`; the turnaround clock stages are in `services.js` (`P`). |
| Sitemap | `sitemap.xml`. Update the address if a custom domain is added, and in `robots.txt`. |

## When a custom domain is added

Update the address in `sitemap.xml` and `robots.txt`. The leadership section treats `industrialsupplies.vercel.app` and any `.ae` domain as the live site; add another live domain to the check near the end of `services.js` if needed.
