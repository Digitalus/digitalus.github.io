# Contact form: Cloudflare Worker + Resend

The contact form is a static page, so it needs a small server to send mail. That
server is a Cloudflare Worker that accepts JSON from the browser, validates it,
and hands the message to [Resend](https://resend.com), which delivers it to your
inbox.

```
browser (js/scripts.js)
   │  POST application/json  (CORS-checked)
   ▼
Worker (contact-worker.js)
   │  POST https://api.resend.com/emails  (Bearer key)
   ▼
Resend  ──►  your inbox
```

There is no PHP, no form service, and nothing secret in this repository. The
API key lives in Cloudflare as a Worker secret.

## What you need

- A Cloudflare account (the free plan is enough)
- A [Resend](https://resend.com) account
- A domain you control, verified in Resend — for example `mediagroup.dev`
- Node.js 18+ so you can run Wrangler through `npx`

## 1. Verify your sending domain in Resend

1. In Resend, open **Domains → Add Domain** and enter your domain.
2. Add the DNS records Resend shows you (SPF, DKIM, and usually a DMARC entry).
   If the domain is on Cloudflare, this is the same DNS panel you already use.
3. Wait for the domain to show **Verified**.

Cloudflare **Email Routing** is a different feature and does not count here: it
only receives mail for your zone (MX records on the domain itself). Resend needs
its own records on a `send.` subdomain plus a DKIM key, so a domain that already
receives mail through Cloudflare still has to be added to Resend.

Until this step is done, Resend rejects every send with a 403. That is the most
common cause of a `502 send_failed` from the Worker.

## 2. Create an API key

In Resend, open **API Keys → Create API Key**, scope it to **Sending access**,
and copy the value. It is shown once. Do not put it in any file in this repo.

## 3. Configure the Worker

`wrangler.toml` already points at `contact-worker.js`. Edit the `[vars]` block:

```toml
[vars]
MAIL_TO = "you@example.com"                                  # where messages land
MAIL_FROM = "Website Contact <no-reply@example.com>"          # verified domain
```

Then store the key as a secret and log in:

```powershell
npx wrangler login
npx wrangler secret put RESEND_API_KEY
```

Paste the key when prompted. Secrets are encrypted at Cloudflare and are never
written to `wrangler.toml`.

### Environment variables

| Name | Where | Required | Purpose |
|---|---|---|---|
| `RESEND_API_KEY` | secret | yes | Authenticates the send |
| `MAIL_TO` | `[vars]` | yes | Destination mailbox |
| `MAIL_FROM` | `[vars]` | yes | Sender; must be on a Resend-verified domain |
| `MAIL_SUBJECT` | `[vars]` | no | Defaults to `:GitHub-CONTACT` |
| `ALLOWED_ORIGINS` | `[vars]` | no | Comma-separated browser origins; defaults to `https://digitalus.github.io`, `http://localhost:4000`, `http://127.0.0.1:4000` |

## 4. Deploy

```powershell
npm run worker:deploy
```

Wrangler prints the Worker URL, something like
`https://digitalus-contact.your-subdomain.workers.dev`. If that hostname ends in
`.workers.dev`, it is public and reachable from any origin — the Worker's own
CORS check is what keeps other sites out.

## 5. Point the site at it

In `index.html`, set the form's `data-worker-url` to the deployed URL:

```html
<form id="contactForm" action="#" method="post" class="space-y-5"
      data-worker-url="https://digitalus-contact.your-subdomain.workers.dev">
```

Commit and push. No rebuild is needed: `js/scripts.js` reads that attribute at
runtime. While the attribute is empty, the form shows "not connected yet" and
points visitors at the email link instead of failing silently.

## 6. Test it

Preflight (what the browser sends first):

```powershell
curl.exe -i -X OPTIONS "https://digitalus-contact.YOUR-SUBDOMAIN.workers.dev" `
  -H "Origin: https://digitalus.github.io" `
  -H "Access-Control-Request-Method: POST" `
  -H "Access-Control-Request-Headers: content-type"
```

Expect `204` with `Access-Control-Allow-Origin: https://digitalus.github.io`.

A real submission:

```powershell
curl.exe -i -X POST "https://digitalus-contact.YOUR-SUBDOMAIN.workers.dev" `
  -H "Content-Type: application/json" `
  -H "Origin: https://digitalus.github.io" `
  -d '{\"name\":\"Test Person\",\"email\":\"test@example.com\",\"topic\":\"Hello\",\"message\":\"Testing the contact form.\"}'
```

Expect `200 {"success":true}` and mail in the `MAIL_TO` inbox within a few
seconds, with `Reply-To` set to the address the visitor typed. Watch the Worker
logs with `npx wrangler tail` while testing.

## Local development

```powershell
npm run worker:dev      # serves the Worker on http://127.0.0.1:8787
```

For secrets during local dev, create a `.dev.vars` file next to
`wrangler.toml` (it is git-ignored):

```
RESEND_API_KEY=re_your_key_here
```

Then temporarily set `data-worker-url="http://127.0.0.1:8787"` on the form, run
Jekyll, and submit. `127.0.0.1:4000` is already in the default origin allowlist,
so the browser will accept the response. Revert the attribute before committing.

## How the Worker behaves

| Request | Response |
|---|---|
| `OPTIONS` from an allowed origin | `204` with CORS headers |
| `OPTIONS`/`POST` from any other origin | `403 origin_not_allowed` |
| `GET`, `PUT`, … | `405` with `Allow: POST, OPTIONS` |
| Body that is not JSON | `415` or `400 invalid_json` |
| Missing or oversized fields, bad email | `422` with a `fields` object |
| Honeypot field `company` filled | `200 success` and the message is dropped |
| `RESEND_API_KEY`, `MAIL_TO`, or `MAIL_FROM` missing | `500 not_configured` |
| Resend rejects the send | `502 send_failed` (details go to the Worker log) |

Limits: name 100 characters, email 254, topic 120, message 5000. Control
characters are stripped so nothing can inject mail headers.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Console: "blocked by CORS policy" | The origin is not in `ALLOWED_ORIGINS`. Add it, redeploy, reload |
| `403 origin_not_allowed` | Same as above — check scheme, host, and port match exactly |
| `500 not_configured` | A secret or `[vars]` value is missing; run `npx wrangler secret list` and re-check `wrangler.toml` |
| `502 send_failed` | Run `npx wrangler tail`. Usually the Resend domain is unverified or `MAIL_FROM` is not on that domain |
| `200 success` but no mail | Check the spam folder; then Resend's **Emails** log for delivery status |
| Form says "not connected yet" | `data-worker-url` is empty in `index.html` |
| Works with curl, fails in the browser | CORS, not the Worker: compare the preflight response with the origin your browser sends |

## Security notes

- The API key exists only as a Worker secret. Rotate it in Resend and re-run
  `npx wrangler secret put RESEND_API_KEY` if it is ever exposed.
- `[vars]` values are visible to anyone who can read this repo — keep addresses
  there, never keys.
- CORS is an allowlist, not authentication. The honeypot and size limits cut
  ordinary bot traffic; if the form gets targeted, put Cloudflare Turnstile in
  front of it and verify the token in `contact-worker.js` before sending.
- Resend enforces its own sending limits and will suspend a domain that spams.
- Worker source, `wrangler.toml`, and this document are excluded from the
  published site in `_config.yml`, so they are not served from GitHub Pages.

## Why the earlier plan did not work

The previous version of this document had the browser POST `multipart/form-data`
while labelling it `application/json`, asked a Worker to parse it as a form, had
no CORS headers, and relied on Cloudflare **Email Routing** to deliver the mail.
Two of those are impossible:

- **Email Routing is inbound only.** It accepts mail addressed to your zone and
  forwards it to a verified destination. It cannot be triggered by a Worker
  `fetch` to send a message outward.
- **`digitalus.github.io` cannot be added as a Cloudflare zone.** `github.io`
  belongs to GitHub; you can only add domains you own.

If you want Cloudflare to do the sending instead of Resend, that is possible
with an Email Workers `send_email` binding on a zone you own — see
[the custom domain guide](CLOUDFLARE-CONTACT-SETUP-CUSTOM-DOMAIN.md) for the
trade-offs.
