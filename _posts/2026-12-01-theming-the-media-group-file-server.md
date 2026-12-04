---
layout: post
title: "Theming The Media Group File Server"
date: 2026-12-01 12:00:00 -06:00
description: "Four CSS themes for a plain file server page, from calm Forest Mist to a loud Neon Arcade."
tags: [CSS, Design]
---

The Media Group's file server does its job well, but out of the box its pages are about as plain as a page can be: a logo, a login link, and a bulleted list. Since clients see it, I spent a day giving it some personality with a set of drop-in themes.

There are four so far:

- **Default.** The plain look, kept as a fallback.
- **Forest Mist.** Soft greens and calm spacing, for when you just want to find your file.
- **Neon Arcade.** The loud one. Poppins type, glowing pink, blue, and purple gradients on a deep night background, a rainbow stripe sliding across the top, and buttons with a little bounce.
- **Custom.** A starting point for client-branded versions.

Each theme is just CSS custom properties (background, text, accent, surface, border, radius) plus a few rules on top. Switching the whole look means swapping a handful of variables, the same approach I use for [dark mode on this site](/blog/understanding-css-custom-properties-for-theming/).

It's a small project, but I love how much a few colors and a good font change the feel of something people use every day.
