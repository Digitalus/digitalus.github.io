---
layout: post
title: "Ditching a Third-Party Profanity API for a Simple JSON Dictionary"
date: 2026-11-23 16:00:00 -06:00
description: "Why I swapped network calls on every keystroke for a fast, local 364-word clean-replacement dictionary."
tags: [JavaScript, Performance, Web Apps]
---

Public forms on the internet eventually meet creative typists. Originally, the MediaDev quote builder checked business names and project notes against an external profanity API — which worked, right up until you noticed the network round-trip on every debounced edit and wondered why a simple text check needed a third-party server at all.

I replaced that external dependency with a static `cusswords.json` dictionary mapping 364 terms directly to clean alternatives. A small Node parser extracted and normalized the HTML entity list once, and now both the browser UI and the Cloudflare Worker run instant, zero-latency regex checks locally.

Fewer moving parts, zero external API outages, and faster feedback while typing — my favorite kind of refactor is the one that deletes a network request.
