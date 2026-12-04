# Custom domains around the contact form

Two different domains are involved in the contact form, and mixing them up is
what broke the earlier setup:

- **The page the form lives on** — `https://digitalus.github.io`. This is the
  *browser origin*, and it is the only thing CORS cares about.
- **The Worker that receives the POST** — a `*.workers.dev` hostname by default,
  optionally served from a domain you own.

`ALLOWED_ORIGINS` in `wrangler.toml` lists origins of the **page**, not the
Worker. Moving the Worker to your own domain does not change it.

The main walkthrough lives in [CLOUDFLARE-CONTACT-SETUP.md](CLOUDFLARE-CONTACT-SETUP.md).

## Option A: serve the Worker from your own domain

Requires the domain (`mediadev.app` or similar) to be an active zone in your
Cloudflare account.

1. Deploy the Worker first and confirm it works on its `*.workers.dev` URL.
2. In the Cloudflare dashboard: **Workers & Pages → your Worker → Settings →
   Domains & Routes → Add → Custom domain**, and enter
   `contact.your-domain.com`.
3. Cloudflare creates the DNS record and certificate for you. Keep the record
   proxied (orange cloud); an unproxied record cannot serve a Worker.
4. Update `data-worker-url` in `index.html` to
   `https://contact.your-domain.com`.

Nothing else changes: the Worker still receives `Origin: https://digitalus.github.io`
and still answers with that origin in `Access-Control-Allow-Origin`.

Prefer the CLI? The same thing is one block in `wrangler.toml`:

```toml
routes = [
  { pattern = "contact.your-domain.com", custom_domain = true }
]
```

`custom_domain = true` makes Wrangler create the DNS record and certificate. A
plain `{ pattern = "your-domain.com/contact" }` route instead keeps the Worker on
a path of an existing hostname, which is handy if you would rather not add a
subdomain.

## Option B: put the whole site on your own domain

This is about where the site is served, not about the form, but it changes every
value in `ALLOWED_ORIGINS`.

1. In Cloudflare DNS for your zone, point the apex at GitHub Pages with the four
   `A` records GitHub publishes (`185.199.108.153`, `.109.153`, `.110.153`,
   `.111.153`) and add `CNAME www → digitalus.github.io`.
2. Keep the records **DNS only** (grey cloud) for GitHub Pages, or keep them
   proxied if you have set Cloudflare's SSL mode to **Full** — GitHub already
   serves valid certificates, so proxying adds a hop without adding anything for
   a static site.
3. In the repository, set `url:` in `_config.yml` and add the custom domain in
   the GitHub Pages settings so the `CNAME` file is generated.
4. Add the new origin to `ALLOWED_ORIGINS`, for example:

```toml
ALLOWED_ORIGINS = "https://your-domain.com,https://www.your-domain.com,http://localhost:4000"
```

Redeploy the Worker. Visitors on the old `digitalus.github.io` origin will now be
rejected unless you keep both origins in the list.

## Option C: the send panel — already the default

The Worker no longer uses Resend. Sending goes through the Cloudflare Email
Service `send_email` binding, which is already the implemented default — see
[CLOUDFLARE-CONTACT-SETUP.md](CLOUDFLARE-CONTACT-SETUP.md). This section only
records the requires-what:

```toml
[[send_email]]
name = "EMAIL"
remote = true
```

1. Email Routing enabled on the zone, with the destination address verified.
   This step is inbound mail; the binding is the sender.
2. The zone onboarded for Email Service sending (`npx wrangler email sending list`).
3. `env.EMAIL.send()` in `contact-worker.js` builds an `EmailMessage` from
   `cloudflare:email` and a MIME message from `mimetext`.
4. Both `MAIL_FROM` and `MAIL_TO` must be addresses on the verified zone; the
   destination has to be a mailbox that can read mail, since replies go to the
   visitor's address via `Reply-To`.

## Things that do not work

- **Adding `digitalus.github.io` to Cloudflare as a zone.** `github.io` is
  GitHub's domain; Cloudflare only accepts domains you control.
- **Using Email Routing as an outbound API.** It forwards inbound mail to a
  verified address. It cannot be invoked by a Worker `fetch` to send a message.
- **Pointing the Worker at the GitHub Pages hostname.** `contact.digitalus.github.io`
  is not yours to create; only the domain owner can publish DNS for it.

## Checklist

- [ ] Domain active in Cloudflare (Option A or B only)
- [ ] Worker deployed and answering on its `*.workers.dev` URL
- [ ] Custom domain or route attached, certificate issued
- [ ] `data-worker-url` in `index.html` updated
- [ ] `ALLOWED_ORIGINS` lists every origin visitors actually use
- [ ] `npx wrangler tail` clean during a test submission
- [ ] Preflight `OPTIONS` returns `204` with the matching origin
