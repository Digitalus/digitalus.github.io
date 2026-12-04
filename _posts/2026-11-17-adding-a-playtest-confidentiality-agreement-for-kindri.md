---
layout: post
title: "Protecting Early Builds: Adding a Playtest NDA Checkbox"
date: 2026-11-17 16:00:00 -06:00
description: "Adding a friendly, readable confidentiality agreement and server-side check to the Kindri: Woodvale beta signup page."
tags: [Game Dev, Web Development, Side Projects]
---

Inviting early playtesters into a game you are still shaping is equal parts exciting and nerve-wracking. You want honest feedback on rough edges before launch, while keeping half-finished surprises off public feeds until they are ready.

For the **Kindri: Woodvale** beta signup page, I added a built-in Confidentiality Agreement right above the submit button. Rather than burying testers in pages of legalese, it sits in a clean, keyboard-scrollable card written in plain English: share all the feedback and bug reports you want with the dev team, just hold off on public streams, screenshots, or posts until launch day.

On the technical side, both the React form and the Cloudflare Worker endpoint validate that the agreement box is checked before recording a signup. Small guardrails like that let us focus on tuning gameplay with testers instead of worrying about accidental leaks.
