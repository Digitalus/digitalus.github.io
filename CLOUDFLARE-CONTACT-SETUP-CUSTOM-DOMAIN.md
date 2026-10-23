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

Requires the domain (`mediagroup.dev` or similar) to be an active zone in your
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

## Option C: send with Cloudflare Email Workers instead of Resend

Cloudflare can send mail from a Worker without a third party, but only from a
zone you own with Email Routing enabled, and the code has to change:

1. Enable **Email Routing** on your zone and verify the destination address.
   This step is inbound mail; it is **not** the sender.
2. Add a `send_email` binding in `wrangler.toml`:

```toml
[[send_email]]
name = "SEND_EMAIL"
```

3. In `contact-worker.js`, replace the Resend call with an `EmailMessage` built
   from `cloudflare:email` and `env.SEND_EMAIL.send(message)`. The binding only
   accepts addresses on your verified zone.
4. The destination must be a verified Email Routing address, and deliverability
   depends on your domain's SPF/DKIM records.

Resend is the default here because it needs no zone, works from any host, and
gives a delivery log. Cloudflare's binding avoids a third party but ties the
Worker to a domain you must own and verify.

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
