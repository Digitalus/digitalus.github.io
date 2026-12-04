(function () {
    var root = document.documentElement;
    var themeToggle = document.getElementById('theme-toggle');
    var menuToggle = document.getElementById('menu-toggle');
    var menu = document.getElementById('site-menu');
    var contactForm = document.getElementById('contactForm');

    if (themeToggle) {
        themeToggle.addEventListener('click', function () {
            var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            root.setAttribute('data-theme', next);
            localStorage.setItem('theme', next);
        });
    }

    if (menuToggle && menu) {
        var setMenu = function (open) {
            menu.classList.toggle('hidden', !open);
            menuToggle.setAttribute('aria-expanded', String(open));
        };

        menuToggle.addEventListener('click', function () {
            setMenu(menu.classList.contains('hidden'));
        });

        // Following a link should dismiss the menu, otherwise it stays open
        // over the page (and reappears that way when going back).
        menu.addEventListener('click', function (event) {
            if (event.target.closest('a')) {
                setMenu(false);
            }
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !menu.classList.contains('hidden')) {
                setMenu(false);
                menuToggle.focus();
            }
        });
    }

    // Contact form handler - posts JSON to the Cloudflare Worker in
    // contact-worker.js. The worker answers with { success: true } or
    // { success: false, error, fields? }.
    if (contactForm) {
        var statusEl = document.getElementById('contactStatus');
        var submitBtn = contactForm.querySelector('button[type="submit"]');
        var submitLabel = submitBtn ? submitBtn.textContent : 'Send message';
        var workerUrl = (contactForm.getAttribute('data-worker-url') || '').trim();
        var fieldLabels = { name: 'name', email: 'email address', topic: 'topic', message: 'message' };

        var setStatus = function (message, isError) {
            if (!statusEl) return;
            statusEl.textContent = message || '';
            statusEl.classList.toggle('hidden', !message);
            statusEl.classList.toggle('text-accent', Boolean(message) && isError);
            statusEl.classList.toggle('text-muted', Boolean(message) && !isError);
        };

        var setSending = function (sending) {
            if (!submitBtn) return;
            submitBtn.disabled = sending;
            submitBtn.textContent = sending ? 'Sending…' : submitLabel;
        };

        // Success callout lives in the intro paragraph next to the form.
        // The original copy is kept so it returns if the visitor writes again.
        var intro = document.getElementById('contactIntro');
        var introDefault = intro ? intro.innerHTML : '';
        var introSuccess =
            '<strong class="font-medium text-ink">Message sent — it just landed in my inbox! 🎉</strong> ' +
            'Thanks for reaching out; I usually reply within a day, so keep an eye on your mailbox.';

        var celebrate = function () {
            if (!intro) return;
            intro.innerHTML = introSuccess;
            launchFireworks(submitBtn || intro);
            // Let the first bursts fly off the button before the page moves.
            window.setTimeout(function () {
                intro.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 600);
        };

        // Sprite fireworks erupting from the given element: three short
        // bursts on a fixed, untouchable canvas, removed again once every
        // spark is gone.
        var launchFireworks = function (origin) {
            var reducedMotion = window.matchMedia &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!origin || reducedMotion || !window.requestAnimationFrame) return;

            var box = origin.getBoundingClientRect();
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            var canvas = document.createElement('canvas');
            var ctx = canvas.getContext('2d');
            canvas.width = window.innerWidth * dpr;
            canvas.height = window.innerHeight * dpr;
            canvas.style.cssText =
                'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60;';
            document.body.appendChild(canvas);
            ctx.scale(dpr, dpr);

            var palette = ['#fb923c', '#38bdf8', '#fde68a', '#f87171', '#a7f3d0'];
            var cx = box.left + box.width / 2;
            var cy = box.top + window.scrollY;
            // Burst points in page coordinates so they track the smooth scroll.
            var bursts = [
                { x: cx, y: cy, at: 80 },
                { x: cx - 80, y: cy - 40, at: 260 },
                { x: cx + 80, y: cy - 60, at: 440 }
            ];
            var pieces = [];

            var spawn = function (x, y, color) {
                for (var i = 0; i < 28; i++) {
                    var angle = Math.random() * Math.PI * 2;
                    var speed = 2 + Math.random() * 4.5;
                    pieces.push({
                        x: x, y: y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed - 1.5,
                        size: 2 + Math.random() * 3,
                        life: 0,
                        ttl: 55 + Math.random() * 25,
                        color: color,
                        spin: Math.random() * Math.PI,
                        star: Math.random() < 0.35
                    });
                }
            };

            var start = null;
            var nextBurst = 0;
            var frame = function (now) {
                if (start === null) start = now;
                var elapsed = now - start;
                while (nextBurst < bursts.length && elapsed >= bursts[nextBurst].at) {
                    spawn(bursts[nextBurst].x, bursts[nextBurst].y, palette[nextBurst % palette.length]);
                    nextBurst++;
                }

                ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
                ctx.globalCompositeOperation = 'lighter';
                var scrollY = window.scrollY;
                for (var i = pieces.length - 1; i >= 0; i--) {
                    var p = pieces[i];
                    p.life++;
                    if (p.life > p.ttl) { pieces.splice(i, 1); continue; }
                    p.vy += 0.06;
                    p.vx *= 0.985;
                    p.vy *= 0.985;
                    p.x += p.vx;
                    p.y += p.vy;
                    ctx.globalAlpha = 1 - (p.life / p.ttl);
                    ctx.fillStyle = p.color;
                    if (p.star) {
                        ctx.save();
                        ctx.translate(p.x, p.y - scrollY);
                        ctx.rotate(p.spin);
                        ctx.fillRect(-p.size * 2, -p.size * 0.5, p.size * 4, p.size);
                        ctx.fillRect(-p.size * 0.5, -p.size * 2, p.size, p.size * 4);
                        ctx.restore();
                    } else {
                        ctx.beginPath();
                        ctx.arc(p.x, p.y - scrollY, p.size, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
                ctx.globalAlpha = 1;

                if (nextBurst < bursts.length || pieces.length) {
                    requestAnimationFrame(frame);
                } else if (canvas.parentNode) {
                    canvas.parentNode.removeChild(canvas);
                }
            };
            requestAnimationFrame(frame);
        };

        var fieldValue = function (name) {
            var field = contactForm.elements[name];
            return field && typeof field.value === 'string' ? field.value.trim() : '';
        };

        var firstFieldError = function (fields) {
            if (!fields) return '';
            var keys = Object.keys(fields);
            if (!keys.length) return '';
            return fields[keys[0]] || 'Please check the ' + (fieldLabels[keys[0]] || 'form') + '.';
        };

        contactForm.addEventListener('submit', function (event) {
            event.preventDefault();

            if (!workerUrl || workerUrl.indexOf('YOUR_WORKER') !== -1) {
                setStatus('The form is not connected yet — please use the email link instead.', true);
                return;
            }

            var payload = {
                name: fieldValue('name'),
                email: fieldValue('email'),
                topic: fieldValue('topic'),
                message: fieldValue('message'),
                company: fieldValue('company')
            };

            setSending(true);
            if (intro && intro.innerHTML !== introDefault) intro.innerHTML = introDefault;
            setStatus('Sending…', false);

            fetch(workerUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
                .then(function (response) {
                    return response.json()
                        .catch(function () { return {}; })
                        .then(function (data) {
                            return { ok: response.ok, status: response.status, data: data };
                        });
                })
                .then(function (result) {
                    if (result.ok && result.data && result.data.success) {
                        contactForm.reset();
                        celebrate();
                        setStatus('Thanks so much — your message is on its way. I’ll reply very soon.', false);
                        return;
                    }
                    if (result.data && result.data.error === 'validation_failed') {
                        setStatus(firstFieldError(result.data.fields), true);
                        return;
                    }
                    if (result.data && result.data.message) {
                        setStatus(result.data.message, true);
                        return;
                    }
                    console.error('Contact form error:', result.status, result.data);
                    setStatus('Sorry, that did not send. Please use the email link instead.', true);
                })
                .catch(function (error) {
                    console.error('Contact form error:', error);
                    setStatus('Network trouble — please use the email link instead.', true);
                })
                .finally(function () {
                    setSending(false);
                });
        });
    }
})();
