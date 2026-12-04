---
layout: post
title: "Building an Interactive Project Quote Wizard for MediaDev"
date: 2026-11-23 10:00:00 -06:00
description: "Turning the awkward 'how much does a website cost?' conversation into a tactile React and Tailwind quote configurator."
tags: [React, Tailwind CSS, Web Apps]
---

"How much would it cost to build my site?" is the hardest question to answer in a blank email thread. Scope, timeline, branding, and hosting all tug on each other, and clients deserve a clearer starting point than a guessing game.

To make that first conversation genuinely helpful, I scaffolded and built an interactive Project Quote Builder for [MediaDev.app](https://mediadev.app) using React, Vite, and Tailwind CSS v4. Visitors pick their industry and sub-category, test out three-color brand palettes and live Google Fonts, upload a logo, set a target budget slider, and choose start and due dates.

Everything saves automatically to `localStorage` so nobody loses progress mid-thought, and finished quotes export cleanly as JSON, Markdown, printable PDF, or a self-contained HTML report — complete with one-click email and phone links when they are ready to talk shop.
