# Contact form: Cloudflare Worker + Email Service binding

The contact form is a static page, so it needs a small server to send mail. That
server is a Cloudflare Worker that accepts JSON from the browser, validates it,
and sends the message through the Cloudflare Email Service `send_email`
binding — no third-party provider and no API keys involved.

```
browser (js/scripts.js)
   │  POST application/json  (CORS-checked)
   ▼
Worker (contact-worker.js)
   │  env.EMAIL.send(EmailMessage)   ← `send_email` binding in wrangler.toml
   ▼
Cloudflare Email Service  ──►  your inbox
```

There is no PHP, no form service, and nothing secret anywhere: not in this
repository and not in the Cloudflare account either. The binding is an
authorization by configuration — a Worker with the binding can only mail
addresses on your verified zone.

## What you need

- A Cloudflare account (the free plan is enough)
- A domain you own, active as a zone in that account — for example
  `mediadev.app`
- Node.js 18+ so you can run Wrangler through `npx`

## 1. Enable Email Routing and verify the destination

1. In the Cloudflare dashboard, open your zone → **Email → Email Routing** and
   enable it if it is not already on.
2. Add the mailbox that should receive contact messages as a **destination
   address** and verify it (the inbox receives a confirmation link).

The `send_email` binding delivers to verified destination addresses only.
Until this step is done, every send fails and the Worker answers `502
send_failed`. That is the most common cause of that error.

This step also puts SPF/DKIM records for the domain in place, which the
outbound side needs for deliverability.

## 2. Onboard the domain for sending

The binding sends from an address on the same zone, and the zone has to be
onboarded to Email Service sending. Check from the repo root:

```powershell
npx wrangler email sending list
```

The dashboard path is your zone → **Email → Email Sending**. Some zones are
enrolled automatically when Email Routing is enabled; others need sending
enabled there first.

## 3. Configure the Worker

`wrangler.toml` already contains the vars and the binding. Edit to match your
zone:

```toml
[vars]
MAIL_TO = "you@example.com"                                  # verified destination mailbox
MAIL_FROM = "Website Contact <no-reply@example.com>"          # address on the zone

# Email Service binding. This must stay a top-level array of tables: putting it
# under [vars] turns it into a plain string variable and env.EMAIL disappears.
[[send_email]]
name = "EMAIL"
remote = true
```

Both addresses must be on the zone that sends the mail. `MAIL_TO` has to be a
mailbox you can actually read — the reply-to address of each message is the
visitor's address, never your own.

### Environment variables

| Name | Where | Required | Purpose |
|---|---|---|---|
| `MAIL_TO` | `[vars]` | yes | Destination mailbox (verified destination address) |
| `MAIL_FROM` | `[vars]` | yes | Sender; must be on the onboarded zone |
| `MAIL_SUBJECT` | `[vars]` | no | Defaults to `:GitHub-CONTACT` |
| `ALLOWED_ORIGINS` | `[vars]` | no | Comma-separated browser origins; defaults to `https://digitalus.github.io`, `http://localhost:4000`, `http://127.0.0.1:4000` |

There are **no secrets**. If a key of any kind is ever asked for, the setup has
gone off the rails.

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

With `remote = true`, Wrangler proxies binding calls to the real Email Service,
so a local run can send mail for real — keep that in mind before pointing the
form at localhost. Temporarily set
`data-worker-url="http://127.0.0.1:8787"` on the form, run Jekyll, and submit.
`127.0.0.1:4000` is already in the default origin allowlist, so the browser
accepts the response. Revert the attribute before committing.

## How the Worker behaves

| Request | Response |
|---|---|
| `OPTIONS` from an allowed origin | `204` with CORS headers |
| `OPTIONS`/`POST` from any other origin | `403 origin_not_allowed` |
| `GET`, `PUT`, … | `405` with `Allow: POST, OPTIONS` |
| Body that is not JSON | `415` or `400 invalid_json` |
| Missing or oversized fields, bad email | `422` with a `fields` object |
| Honeypot field `company` filled | `200 success` and the message is dropped |
| `EMAIL` binding, `MAIL_TO`, or `MAIL_FROM` missing | `500 not_configured` |
| The send itself fails | `502 send_failed` (details go to the Worker log) |

Limits: name 100 characters, email 254, topic 120, message 5000. Control
characters are stripped so nothing can inject mail headers.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Console: "blocked by CORS policy" | The origin is not in `ALLOWED_ORIGINS`. Add it, redeploy, reload |
| `403 origin_not_allowed` | Same as above — check scheme, host, and port match exactly |
| `500 not_configured` | `EMAIL` binding or a `[vars]` value is missing; check `wrangler.toml` and redeploy |
| `502 send_failed` | Run `npx wrangler tail`. Usually the zone is not onboarded for sending (`wrangler email sending list`) or `MAIL_TO` is not a verified destination |
| `200 success` but no mail | Check the spam folder; then Email Routing logs in the dashboard |
| Form says "not connected yet" | `data-worker-url` is empty in `index.html` |
| Works with curl, fails in the browser | CORS, not the Worker: compare the preflight response with the origin your browser sends |

## Security notes

- There are no keys to rotate: nothing secret exists in this setup. The
  addresses are the only configuration values.
- `[vars]` values are visible to anyone who can read this repo — keep addresses
  there; there is nothing else to keep.
- CORS is an allowlist, not authentication. The honeypot and size limits cut
  ordinary bot traffic; if the form gets targeted, put Cloudflare Turnstile in
  front of it and verify the token in `contact-worker.js` before sending.
- The binding only accepts addresses on the verified zone, which bounds what a
  bad deployment could do. Free sending quotas still apply; abusive sending
  will get the domain flagged.
- Worker source, `wrangler.toml`, and this document are excluded from the
  published site in `_config.yml`, so they are not served from GitHub Pages.
