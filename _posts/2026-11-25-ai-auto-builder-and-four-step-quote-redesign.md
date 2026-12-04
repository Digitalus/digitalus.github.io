---
layout: post
title: "Redesigning the Quote Builder Around a Live Sidebar and AI Briefs"
date: 2026-11-25 10:00:00 -06:00
description: "Flattening nested wizard steps into a clean four-step flow with Gemini structured output and a post-send confirmation modal."
tags: [AI, UI Design, React, Cloudflare]
---

Once I started clicking through the first version of the quote wizard myself, two things jumped out: nested sub-steps made jumping back and forth harder than it needed to be, and staring at empty brand fields can still feel intimidating when a project is brand new.

First, I added an AI Project & Brand Auto-Builder powered by Gemini structured output on a Cloudflare Worker (with automatic multi-model fallback if a provider is busy). Describe a project idea in plain English and it suggests fitting slogans, a three-color palette, a Google Font pairing, and a budget-aware feature set to kick things off.

Then I flattened the entire interface into a single four-step workflow — *Business & Brand*, *Scope & Pricing*, *Budget & Timeline*, and *Review & Share* — paired with an always-visible live quote summary sidebar on desktop and a compact drawer on mobile. Rounding it out, clicking "Email Quote" now locks the send buttons against double-clicks and pops up a clean confirmation modal before resetting for the next estimate.
