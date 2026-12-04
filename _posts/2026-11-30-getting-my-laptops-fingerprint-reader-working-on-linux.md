---
layout: post
title: "Getting My Laptop's Fingerprint Reader Working on Linux"
date: 2026-11-30 16:00:00 -06:00
description: "Building a community prototype driver and a patched fprintd for a Synaptics match-on-chip sensor."
tags: [Linux, Hardware]
---

After switching to Linux Mint, there was one piece of hardware that just sat there doing nothing: the fingerprint reader. It's a Synaptics sensor (USB ID `06CB:00C9`), and running `lsusb` was about as far as Linux got with it.

The reason turns out to be interesting. Most readers send a picture of your fingerprint to the computer, and the computer does the matching. This one is **match-on-chip**: the sensor stores your prints and does the matching itself, and it never hands over a raw image. The standard `libfprint` library doesn't know how to talk to it.

Luckily, someone has done the hard work. The [synaTudorMiS](https://github.com/vojtapl/synaTudorMiS) project is a reverse-engineered prototype driver for exactly this family of sensors. To use it, I built its cleaned-up `libfprint` and a patched `fprintd` 1.94.3 that can load and store enrollment data on the device. A community fix to that persistent storage had been merged just a week earlier, which helped a lot.

A few `meson` builds later (and a backup of the original packages, just in case), I could enroll a finger. Big thanks to the people who reverse-engineered this sensor. Their README is clear that it's experimental, so if you try it, read their notes first. It's a nice reminder of how much of the Linux desktop runs on people sharing what they figured out.
