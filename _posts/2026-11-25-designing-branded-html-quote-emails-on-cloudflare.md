---
layout: post
title: "From Raw Pre Tags to Branded HTML Quote Emails"
date: 2026-11-25 16:00:00 -06:00
description: "Planning a server-escaped HTML email layout with Markdown and logo attachments using Cloudflare Email Service."
tags: [Cloudflare, Email, Architecture]
---

Getting transactional email working is milestone one; making those emails actually pleasant to read in an inbox is milestone two. Our first quote notifications wrapped the Markdown summary in a plain `<pre>` block — functional, sure, but miles away from the polish of the web app that generated it.

Today I mapped out the upgrade for our Cloudflare Email Service worker endpoint (`/api/send-quote`). Instead of trusting raw HTML from the browser, the Worker constructs and escapes a table-based, email-client-safe HTML layout server-side — complete with the client's chosen brand colors, KPI summary cards, and an itemized estimate breakdown.

Alongside the formatted HTML body, the upgraded flow attaches both the portable `.md` quote file and any uploaded brand logo file, keeps full quote JSON clean in D1 without base64 truncation, and routes copies cleanly across To, CC, and BCC.
