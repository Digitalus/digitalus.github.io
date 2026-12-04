---
layout: post
title: "Switching to Linux Mint for Daily Development"
date: 2026-11-27 10:00:00 -06:00
description: "Why my main development machine now runs Linux Mint 22.3, and what moving the toolchain over looked like."
tags: [Linux, Workflow, Tools]
---

This week I did the thing I'd been threatening to do for a while: I wiped my main machine and installed **Linux Mint 22.3 "Zena"** as my everyday development computer.

Mint felt like the gentle choice. The Cinnamon desktop looks and behaves enough like what I was used to that I wasn't fighting muscle memory on day one, and underneath it's Ubuntu, so almost every guide and package I need just works. The first afternoon was mostly an install spree: Git, Node (through nvm), Godot for game work, and Wrangler for the Cloudflare Workers behind my sites.

The biggest everyday change is the shell. My notes for this very site used to say things like "PowerShell doesn't support `&&`." Now it's plain bash again, and commands copied from docs just work without translating them first. Small thing, big quality-of-life boost.

Not everything was plug-and-play — my laptop's fingerprint reader needed some real work, which deserves its own post — but a week in, I'm not looking back. Everything I build ends up on Linux servers anyway; now my desk matches.
