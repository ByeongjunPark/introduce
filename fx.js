/* ==========================================================================
   FUTURISTIC LAYER: interactions (v3)
   Neural-network hero canvas, role typer, scroll progress, card spotlight
   and tilt, staggered reveal, theme toggle. No external libraries.
   Everything honors prefers-reduced-motion.
   ========================================================================== */
(function () {
    'use strict';

    var root = document.documentElement;
    var body = document.body;
    var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var reduced = reduceMQ.matches;

    /* ---------------- Theme toggle (dark by default) ---------------- */
    var THEME_KEY = 'bjp-theme';
    function applyTheme(t) {
        body.setAttribute('data-theme', t);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', t === 'dark' ? '#070b14' : '#f5f8fb');
        var btn = document.getElementById('theme-toggle');
        if (btn) {
            btn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
            btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
        }
        document.dispatchEvent(new CustomEvent('fx:theme', { detail: t }));
    }
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    applyTheme(saved === 'light' ? 'light' : 'dark');

    var toggle = document.getElementById('theme-toggle');
    if (toggle) {
        toggle.addEventListener('click', function () {
            var next = body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
        });
    }

    /* ---------------- Scroll progress + navbar state ---------------- */
    var bar = document.querySelector('.scroll-progress');
    var nav = document.getElementById('navbar');
    var ticking = false;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
            var max = root.scrollHeight - window.innerHeight;
            var p = max > 0 ? window.scrollY / max : 0;
            if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
            if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 12);
            ticking = false;
        });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------------- Hero stats: count from the page itself ---------------- */
    var pubCount = document.querySelectorAll('.pub-item').length;
    document.querySelectorAll('[data-count="publications"]').forEach(function (el) {
        if (pubCount) el.textContent = String(pubCount);
    });
    function countUp(el) {
        var raw = el.textContent.trim();
        var m = raw.match(/^(\d+)(.*)$/);
        if (!m || reduced) return;
        var target = parseInt(m[1], 10), suffix = m[2], start = null, dur = 1100;
        function step(ts) {
            if (!start) start = ts;
            var k = Math.min(1, (ts - start) / dur);
            var eased = 1 - Math.pow(1 - k, 3);
            el.textContent = Math.round(target * eased) + suffix;
            if (k < 1) requestAnimationFrame(step);
        }
        el.textContent = '0' + suffix;
        requestAnimationFrame(step);
    }
    document.querySelectorAll('.hero-stat strong').forEach(countUp);

    /* ---------------- Role typer ---------------- */
    var rot = document.querySelector('.role-rotator');
    if (rot && !reduced) {
        var roles = (rot.getAttribute('data-roles') || '').split('|').filter(Boolean);
        var ri = 0, ci = roles[0] ? roles[0].length : 0, deleting = true;
        var wait = 2200;
        function tick() {
            var word = roles[ri];
            if (deleting) {
                ci--;
                rot.textContent = word.slice(0, ci);
                if (ci <= 0) { deleting = false; ri = (ri + 1) % roles.length; setTimeout(tick, 300); return; }
                setTimeout(tick, 35);
            } else {
                word = roles[ri];
                ci++;
                rot.textContent = word.slice(0, ci);
                if (ci >= word.length) { deleting = true; setTimeout(tick, wait); return; }
                setTimeout(tick, 65);
            }
        }
        if (roles.length > 1) setTimeout(tick, wait);
    }

    /* ---------------- Section underline grows when in view ---------------- */
    if ('IntersectionObserver' in window) {
        var tio = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { en.target.classList.add('in-view'); tio.unobserve(en.target); }
            });
        }, { threshold: 0.6 });
        document.querySelectorAll('.section-title').forEach(function (t) { tio.observe(t); });
    }

    /* ---------------- Stagger reveal (script.js adds .reveal-element) ---------------- */
    function stagger() {
        var groups = new Map();
        document.querySelectorAll('.reveal-element').forEach(function (el) {
            var p = el.parentElement;
            if (!groups.has(p)) groups.set(p, 0);
            var i = groups.get(p);
            el.style.transitionDelay = Math.min(i, 6) * 70 + 'ms';
            // drop the delay once revealed so hover feedback stays instant
            el.addEventListener('transitionend', function clear() {
                if (el.classList.contains('revealed')) {
                    el.style.transitionDelay = '';
                    el.removeEventListener('transitionend', clear);
                }
            });
            groups.set(p, i + 1);
        });
    }
    if (!reduced) stagger();

    /* ---------------- Card spotlight + gentle tilt ---------------- */
    var CARD_SEL = '.profile-sidebar-card,.academic-callout,.research-agenda-block,.agenda-card-item,.secondary-card-item,.skill-item-card,.pub-item,.timeline-content,.leader-card,.award-item,.grant-card,.media-card,.vibe-card';
    var TILT_SEL = '.agenda-card-item,.skill-item-card,.leader-card,.grant-card,.vibe-card,.secondary-card-item';
    if (finePointer) {
        document.querySelectorAll(CARD_SEL).forEach(function (card) {
            var canTilt = !reduced && card.matches(TILT_SEL);
            if (canTilt) card.classList.add('fx-tilt');
            var raf = 0;
            card.addEventListener('pointermove', function (e) {
                var r = card.getBoundingClientRect();
                var x = e.clientX - r.left, y = e.clientY - r.top;
                cancelAnimationFrame(raf);
                raf = requestAnimationFrame(function () {
                    card.style.setProperty('--mx', x + 'px');
                    card.style.setProperty('--my', y + 'px');
                    if (canTilt && (!card.classList.contains('reveal-element') || card.classList.contains('revealed'))) {
                        var rx = ((y / r.height) - 0.5) * -5;
                        var ry = ((x / r.width) - 0.5) * 6;
                        card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
                    }
                });
            });
            card.addEventListener('pointerleave', function () {
                cancelAnimationFrame(raf);
                card.style.removeProperty('--mx');
                card.style.removeProperty('--my');
                if (canTilt) card.style.transform = '';
            });
        });
    }

    /* ---------------- Neural network hero canvas ---------------- */
    var canvas = document.querySelector('.neural-canvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var hero = canvas.closest('section') || canvas.parentElement;
    var W = 0, H = 0, DPR = 1, nodes = [], pulses = [];
    var mouse = { x: -9999, y: -9999, active: false };
    var running = false, visible = true, last = 0;
    var palette = {};

    function readPalette() {
        var dark = body.getAttribute('data-theme') !== 'light';
        palette = dark
            ? { node: '111,211,156', alt: '103,232,249', line: '148,197,255', lineA: 0.16, nodeA: 0.85 }
            : { node: '35,119,75', alt: '14,116,144', line: '15,60,90', lineA: 0.14, nodeA: 0.7 };
    }

    function resize() {
        var r = hero.getBoundingClientRect();
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = Math.max(1, r.width); H = Math.max(1, r.height);
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        var target = Math.round(Math.min(95, Math.max(28, (W * H) / 15000)));
        nodes = [];
        for (var i = 0; i < target; i++) {
            // denser on the right side, where the text isn't
            var bias = Math.random() < 0.65 ? 0.45 + Math.random() * 0.55 : Math.random();
            nodes.push({
                x: (W < 768 ? Math.random() : bias) * W,
                y: Math.random() * H,
                vx: (Math.random() - 0.5) * 0.22,
                vy: (Math.random() - 0.5) * 0.22,
                r: Math.random() * 1.6 + 0.8,
                alt: Math.random() < 0.22
            });
        }
        pulses = [];
        if (!running) draw(0);
    }

    var LINK = 132;
    function draw(dt) {
        ctx.clearRect(0, 0, W, H);
        var n = nodes.length, i, j, a, b, dx, dy, d2, d;
        var link2 = LINK * LINK;
        // move
        for (i = 0; i < n; i++) {
            a = nodes[i];
            if (dt) {
                a.x += a.vx * dt * 0.06; a.y += a.vy * dt * 0.06;
                if (a.x < -20) a.x = W + 20; else if (a.x > W + 20) a.x = -20;
                if (a.y < -20) a.y = H + 20; else if (a.y > H + 20) a.y = -20;
                if (mouse.active) {
                    dx = mouse.x - a.x; dy = mouse.y - a.y; d2 = dx * dx + dy * dy;
                    if (d2 < 32000 && d2 > 1) { var f = 0.018 / Math.sqrt(d2); a.x += dx * f; a.y += dy * f; }
                }
            }
        }
        // links
        ctx.lineWidth = 1;
        for (i = 0; i < n; i++) {
            a = nodes[i];
            for (j = i + 1; j < n; j++) {
                b = nodes[j];
                dx = a.x - b.x; dy = a.y - b.y; d2 = dx * dx + dy * dy;
                if (d2 < link2) {
                    d = Math.sqrt(d2);
                    var alpha = (1 - d / LINK) * palette.lineA;
                    if (mouse.active) {
                        var mx = (a.x + b.x) / 2 - mouse.x, my = (a.y + b.y) / 2 - mouse.y;
                        if (mx * mx + my * my < 22000) alpha *= 2.6;
                    }
                    ctx.strokeStyle = 'rgba(' + palette.line + ',' + alpha.toFixed(3) + ')';
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                    // occasionally fire a signal along a link
                    if (dt && pulses.length < 14 && Math.random() < 0.0006) pulses.push({ a: a, b: b, t: 0 });
                }
            }
        }
        // signals travelling along links ("feedback" flowing through the network)
        for (i = pulses.length - 1; i >= 0; i--) {
            var p = pulses[i];
            p.t += dt * 0.0011;
            if (p.t >= 1) { pulses.splice(i, 1); continue; }
            var px = p.a.x + (p.b.x - p.a.x) * p.t, py = p.a.y + (p.b.y - p.a.y) * p.t;
            ctx.fillStyle = 'rgba(' + palette.alt + ',0.9)';
            ctx.beginPath(); ctx.arc(px, py, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        // nodes
        for (i = 0; i < n; i++) {
            a = nodes[i];
            ctx.fillStyle = 'rgba(' + (a.alt ? palette.alt : palette.node) + ',' + palette.nodeA + ')';
            ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
        }
        // cursor halo
        if (mouse.active) {
            var g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 140);
            g.addColorStop(0, 'rgba(' + palette.node + ',0.10)');
            g.addColorStop(1, 'rgba(' + palette.node + ',0)');
            ctx.fillStyle = g;
            ctx.fillRect(mouse.x - 140, mouse.y - 140, 280, 280);
        }
    }

    function loop(ts) {
        if (!running) return;
        var dt = last ? Math.min(48, ts - last) : 16;
        last = ts;
        draw(dt);
        requestAnimationFrame(loop);
    }
    function start() {
        if (running || reduced || !visible || document.hidden) return;
        running = true; last = 0; requestAnimationFrame(loop);
    }
    function stop() { running = false; }

    readPalette();
    resize();
    start();

    var rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
    document.addEventListener('fx:theme', function () { readPalette(); if (!running) draw(0); });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) {
            visible = en[0].isIntersecting;
            visible ? start() : stop();
        }).observe(hero);
    }
    if (finePointer) {
        hero.addEventListener('pointermove', function (e) {
            var r = hero.getBoundingClientRect();
            mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = true;
        });
        hero.addEventListener('pointerleave', function () { mouse.active = false; });
    }
    reduceMQ.addEventListener && reduceMQ.addEventListener('change', function (e) {
        reduced = e.matches;
        if (reduced) { stop(); draw(0); } else { start(); }
    });
})();
