---
layout: post
title: "The Media Group Site Gets a New Name and a New Home"
date: 2026-11-27 16:00:00 -06:00
description: "Renaming Tri-State Media Group to The Media Group and moving the site from GitHub Pages to Cloudflare Workers."
tags: [Cloudflare, Web Development]
---

Busy week for the company site. The biggest change is the name: **Tri-State Media Group** is now simply **The Media Group**, and I went through every page, title, and social tag to make it consistent.

At the same time, I moved hosting from GitHub Pages to **Cloudflare Workers static assets**. A small `wrangler.jsonc`, an `.assetsignore` to keep repo clutter out of the deploy, and a `_headers` file for caching and security headers were all it took. As a bonus, Contact now lives at a clean `/contact` URL, and the sitemap points there too.

The content got some love as well. Earlier in the week I added a section for **Kindri: Woodvale** and punched up the Frogger 3D and Model Viewer cards. Then I added a card for the new **MediaDev Quote Builder**, the project I've been writing about all week, so visitors can go straight from "what do you build?" to "what would mine cost?"

Finally, a little cleanup: unused vendor bundles and leftover images are gone, so the site is lighter than it's been in a long time.
