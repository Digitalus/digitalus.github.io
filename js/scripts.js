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
            intro.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
                        setStatus('Thanks — your message is on its way. I’ll reply soon.', false);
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
