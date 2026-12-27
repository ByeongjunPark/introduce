/* ==========================================================================
   FUTURISTIC LAYER: interactions (v4, light)
   Research map in the hero, role typer, stat counters, scroll progress,
   card spotlight + tilt, magnetic buttons, staggered reveal, and a faint
   neural canvas on pages without a map. No external libraries.
   Everything honors prefers-reduced-motion and pauses when off-screen.
   ========================================================================== */
(function () {
    'use strict';

    var root = document.documentElement;
    var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
    var reduced = reduceMQ.matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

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

    /* ---------------- Hero stats (publication count read from the page) ---------------- */
    var pubCount = document.querySelectorAll('.pub-item').length;
    document.querySelectorAll('[data-count="publications"]').forEach(function (el) {
        if (pubCount) el.textContent = String(pubCount);
    });
    function countUp(el) {
        var m = el.textContent.trim().match(/^(\d+)(.*)$/);
        if (!m || reduced) return;
        var target = parseInt(m[1], 10), suffix = m[2], start = null, dur = 1200;
        function step(ts) {
            if (!start) start = ts;
            var k = Math.min(1, (ts - start) / dur);
            el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))) + suffix;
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
        var ri = 0, ci = roles[0] ? roles[0].length : 0, deleting = true, wait = 2200;
        var tick = function () {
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
        };
        if (roles.length > 1) setTimeout(tick, wait);
    }

    /* ---------------- Section underline grows when in view ---------------- */
    if ('IntersectionObserver' in window) {
        var titleObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { en.target.classList.add('in-view'); titleObserver.unobserve(en.target); }
            });
        }, { threshold: 0.6 });
        document.querySelectorAll('.section-title').forEach(function (t) { titleObserver.observe(t); });
    }

    /* ---------------- Stagger reveal (script.js adds .reveal-element) ---------------- */
    if (!reduced) {
        var groups = new Map();
        document.querySelectorAll('.reveal-element').forEach(function (el) {
            var parent = el.parentElement;
            var i = groups.get(parent) || 0;
            el.style.transitionDelay = Math.min(i, 6) * 70 + 'ms';
            el.addEventListener('transitionend', function clear() {
                if (el.classList.contains('revealed')) {
                    el.style.transitionDelay = '';
                    el.removeEventListener('transitionend', clear);
                }
            });
            groups.set(parent, i + 1);
        });
    }

    /* ---------------- Card spotlight + gentle tilt ---------------- */
    var CARD_SEL = '.profile-sidebar-card,.academic-callout,.research-agenda-block,.agenda-card-item,.secondary-card-item,.skill-item-card,.pub-item,.timeline-content,.leader-card,.award-item,.grant-card,.media-card,.vibe-card';
    var TILT_SEL = '.agenda-card-item,.skill-item-card,.leader-card,.grant-card,.vibe-card,.secondary-card-item,.award-item,.media-card';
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
                        var rx = ((y / r.height) - 0.5) * -4;
                        var ry = ((x / r.width) - 0.5) * 5;
                        card.style.transform = 'perspective(1000px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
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

        /* Magnetic hero buttons */
        if (!reduced) {
            document.querySelectorAll('.hero-cta .btn').forEach(function (b) {
                b.classList.add('btn-magnetic');
                b.addEventListener('pointermove', function (e) {
                    var r = b.getBoundingClientRect();
                    var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
                    b.style.transform = 'translate(' + (dx * 0.18).toFixed(1) + 'px,' + (dy * 0.28).toFixed(1) + 'px)';
                });
                b.addEventListener('pointerleave', function () { b.style.transform = ''; });
            });
        }
    }

    /* ---------------- Shared canvas helpers ---------------- */
    function setupCanvas(canvas, box) {
        var ctx = canvas.getContext('2d');
        var state = { ctx: ctx, W: 1, H: 1 };
        state.resize = function () {
            var r = box.getBoundingClientRect();
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            state.W = Math.max(1, r.width); state.H = Math.max(1, r.height);
            canvas.width = Math.round(state.W * dpr); canvas.height = Math.round(state.H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        return state;
    }
    function runLoop(box, frame) {
        var running = false, visible = true, last = 0;
        function loop(ts) {
            if (!running) return;
            var dt = last ? Math.min(48, ts - last) : 16;
            last = ts;
            frame(dt);
            requestAnimationFrame(loop);
        }
        function start() { if (running || reduced || !visible || document.hidden) return; running = true; last = 0; requestAnimationFrame(loop); }
        function stop() { running = false; }
        document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }).observe(box);
        }
        if (reduceMQ.addEventListener) {
            reduceMQ.addEventListener('change', function (e) { reduced = e.matches; if (reduced) { stop(); frame(0); } else { start(); } });
        }
        return { start: start, isRunning: function () { return running; } };
    }

    /* ---------------- Research map (hero) ----------------
       Center: the research core named in data-center. Topics: the page's own
       "Primary Research Interests" tags. Signals flow from topics to the center. */
    var mapCanvas = document.querySelector('.map-canvas');
    if (mapCanvas && mapCanvas.getContext) {
        var stage = mapCanvas.parentElement;
        var M = setupCanvas(mapCanvas, stage);
        var ctx = M.ctx;
        var topicLabels = Array.prototype.map.call(document.querySelectorAll('.interest-tag'), function (t) { return t.textContent.trim(); }).filter(Boolean).slice(0, 8);
        var tags = Array.prototype.slice.call(document.querySelectorAll('.interest-tag'));
        var center, topics = [], sats = [], signals = [];
        var pointer = { x: -999, y: -999, in: false }, hover = null, drag = null, t0 = 0;

        var layout = function () {
            M.resize();
            var W = M.W, H = M.H, rx = W * 0.36, ry = H * 0.34;
            center = { x: W / 2, y: H / 2, hx: W / 2, hy: H / 2, label: stage.getAttribute('data-center') || 'Cognitive Residue', center: true, r: 9 };
            topics = topicLabels.map(function (label, i) {
                var a = (i / topicLabels.length) * Math.PI * 2 - Math.PI / 2 + 0.25;
                var hx = W / 2 + Math.cos(a) * rx, hy = H / 2 + Math.sin(a) * ry;
                return { x: hx, y: hy, hx: hx, hy: hy, vx: 0, vy: 0, label: label, r: 5.5, phase: Math.random() * 6.28, idx: i };
            });
            sats = [];
            var n = W < 420 ? 14 : 24;
            for (var i = 0; i < n; i++) {
                var host = topics[i % topics.length] || center;
                var ang = Math.random() * 6.28, dist = 26 + Math.random() * 30;
                sats.push({ host: host, ang: ang, dist: dist, speed: (Math.random() * 0.6 + 0.2) * (Math.random() < 0.5 ? -1 : 1), r: Math.random() * 1.4 + 1, x: 0, y: 0 });
            }
            signals = [];
        };

        var pill = function (x, y, text, lit, isCenter) {
            ctx.font = (isCenter ? '700 13px ' : '600 11.5px ') + 'Inter, system-ui, sans-serif';
            var w = ctx.measureText(text).width + (isCenter ? 22 : 16), h = isCenter ? 28 : 22;
            var bx = Math.max(4, Math.min(M.W - w - 4, x - w / 2)), by = y + (isCenter ? 14 : 10);
            if (by + h > M.H - 4) by = y - h - (isCenter ? 14 : 10);
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(bx, by, w, h, h / 2); else ctx.rect(bx, by, w, h);
            ctx.fillStyle = isCenter ? '#0d1b2a' : (lit ? '#e7f5ed' : 'rgba(255,255,255,0.92)');
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = isCenter ? '#0d1b2a' : (lit ? 'rgba(69,175,118,0.8)' : 'rgba(13,27,42,0.12)');
            ctx.stroke();
            ctx.fillStyle = isCenter ? '#ffffff' : (lit ? '#185e3b' : '#2b3a4d');
            ctx.textBaseline = 'middle';
            ctx.fillText(text, bx + (isCenter ? 11 : 8), by + h / 2 + 0.5);
        };

        var drawMap = function (dt) {
            var W = M.W, H = M.H, i, n, p;
            t0 += dt;
            ctx.clearRect(0, 0, W, H);

            // physics: topics spring to home, bob gently, get nudged by pointer
            for (i = 0; i < topics.length; i++) {
                n = topics[i];
                if (n === drag) continue;
                var bob = reduced ? 0 : Math.sin(t0 * 0.0012 + n.phase) * 6;
                var tx = n.hx + bob * 0.6, ty = n.hy + bob;
                n.vx += (tx - n.x) * 0.02; n.vy += (ty - n.y) * 0.02;
                if (pointer.in && !drag) {
                    var dx = n.x - pointer.x, dy = n.y - pointer.y, d2 = dx * dx + dy * dy;
                    if (d2 < 6400 && d2 > 1) { var f = 0.9 / Math.sqrt(d2); n.vx += dx * f * 0.2; n.vy += dy * f * 0.2; }
                }
                n.vx *= 0.84; n.vy *= 0.84;
                n.x += n.vx * (dt ? dt / 16 : 0); n.y += n.vy * (dt ? dt / 16 : 0);
            }
            if (!dt) { topics.forEach(function (t) { if (t !== drag) { t.x = t.hx; t.y = t.hy; } }); }

            // edges: center to every topic, plus a ring between neighbours
            for (i = 0; i < topics.length; i++) {
                n = topics[i];
                var lit = hover === n;
                var g = ctx.createLinearGradient(center.x, center.y, n.x, n.y);
                g.addColorStop(0, lit ? 'rgba(69,175,118,0.85)' : 'rgba(69,175,118,0.35)');
                g.addColorStop(1, lit ? 'rgba(56,189,248,0.85)' : 'rgba(56,189,248,0.25)');
                ctx.strokeStyle = g; ctx.lineWidth = lit ? 2 : 1.2;
                ctx.beginPath(); ctx.moveTo(center.x, center.y); ctx.lineTo(n.x, n.y); ctx.stroke();
                var nb = topics[(i + 1) % topics.length];
                ctx.strokeStyle = 'rgba(13,27,42,0.08)'; ctx.lineWidth = 1;
                ctx.setLineDash([3, 4]);
                ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(nb.x, nb.y); ctx.stroke();
                ctx.setLineDash([]);
                if (dt && Math.random() < 0.012) signals.push({ from: n, t: 0, speed: 0.0006 + Math.random() * 0.0005 });
            }

            // satellites orbit their topic
            for (i = 0; i < sats.length; i++) {
                p = sats[i];
                p.ang += p.speed * (dt || 0) * 0.0015;
                p.x = p.host.x + Math.cos(p.ang) * p.dist; p.y = p.host.y + Math.sin(p.ang) * p.dist * 0.8;
                ctx.strokeStyle = 'rgba(13,27,42,0.07)'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(p.host.x, p.host.y); ctx.lineTo(p.x, p.y); ctx.stroke();
                ctx.fillStyle = hover === p.host ? 'rgba(69,175,118,0.9)' : 'rgba(13,27,42,0.28)';
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
            }

            // signals: feedback travelling to the center
            for (i = signals.length - 1; i >= 0; i--) {
                var s = signals[i];
                s.t += s.speed * dt;
                if (s.t >= 1) { signals.splice(i, 1); continue; }
                var sx = s.from.x + (center.x - s.from.x) * s.t, sy = s.from.y + (center.y - s.from.y) * s.t;
                ctx.fillStyle = 'rgba(69,175,118,' + (0.9 - s.t * 0.4).toFixed(2) + ')';
                ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, 6.283); ctx.fill();
            }

            // center pulse
            var pulse = reduced ? 0 : (t0 * 0.0006) % 1;
            ctx.strokeStyle = 'rgba(69,175,118,' + (0.5 * (1 - pulse)).toFixed(2) + ')';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(center.x, center.y, 12 + pulse * 26, 0, 6.283); ctx.stroke();
            ctx.fillStyle = '#45AF76';
            ctx.beginPath(); ctx.arc(center.x, center.y, center.r, 0, 6.283); ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(center.x, center.y, 3.2, 0, 6.283); ctx.fill();

            // topic nodes + labels
            for (i = 0; i < topics.length; i++) {
                n = topics[i];
                var on = hover === n;
                ctx.fillStyle = '#fff';
                ctx.strokeStyle = on ? '#45AF76' : 'rgba(13,27,42,0.35)';
                ctx.lineWidth = on ? 3 : 2;
                ctx.beginPath(); ctx.arc(n.x, n.y, on ? n.r + 2 : n.r, 0, 6.283); ctx.fill(); ctx.stroke();
                pill(n.x, n.y, n.label, on, false);
            }
            pill(center.x, center.y, center.label, false, true);
        };

        var pick = function (x, y) {
            var best = null, bd = 900;
            topics.forEach(function (n) { var dx = n.x - x, dy = n.y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = n; } });
            return best;
        };
        var localXY = function (e) { var r = mapCanvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
        var setHover = function (n) {
            if (hover === n) return;
            hover = n;
            mapCanvas.classList.toggle('is-hover', !!n);
            tags.forEach(function (t, i) { t.classList.toggle('is-lit', !!n && n.idx === i); });
            if (!loop.isRunning()) drawMap(0);
        };

        mapCanvas.addEventListener('pointermove', function (e) {
            var p = localXY(e);
            pointer.x = p.x; pointer.y = p.y; pointer.in = true;
            if (drag) { drag.x = p.x; drag.y = p.y; if (!loop.isRunning()) drawMap(0); return; }
            setHover(pick(p.x, p.y));
        });
        mapCanvas.addEventListener('pointerleave', function () { pointer.in = false; if (!drag) setHover(null); });
        mapCanvas.addEventListener('pointerdown', function (e) {
            if (e.pointerType !== 'mouse') return;
            var p = localXY(e), n = pick(p.x, p.y);
            if (n) { drag = n; drag.moved = false; mapCanvas.classList.add('is-dragging'); mapCanvas.setPointerCapture(e.pointerId); }
        });
        mapCanvas.addEventListener('pointerup', function () {
            if (drag) { drag.vx = drag.vy = 0; drag = null; mapCanvas.classList.remove('is-dragging'); }
        });

        layout();
        var loop = runLoop(stage, drawMap);
        drawMap(0);
        loop.start();
        var mapResize = 0;
        window.addEventListener('resize', function () { clearTimeout(mapResize); mapResize = setTimeout(function () { layout(); drawMap(0); }, 150); });
    }

    /* ---------------- Faint neural canvas (pages without a map) ---------------- */
    var canvas = document.querySelector('.neural-canvas');
    if (canvas && canvas.getContext) {
        var hero = canvas.closest('section') || canvas.parentElement;
        var N = setupCanvas(canvas, hero), nctx = N.ctx, nodes = [], mouse = { x: 0, y: 0, active: false };
        var build = function () {
            N.resize();
            var count = Math.round(Math.min(80, Math.max(24, (N.W * N.H) / 17000)));
            nodes = [];
            for (var i = 0; i < count; i++) {
                nodes.push({ x: (N.W < 768 ? Math.random() : 0.4 + Math.random() * 0.6) * N.W, y: Math.random() * N.H, vx: (Math.random() - 0.5) * 0.2, vy: (Math.random() - 0.5) * 0.2, r: Math.random() * 1.5 + 1, g: Math.random() < 0.3 });
            }
        };
        var LINK = 130;
        var drawNet = function (dt) {
            var W = N.W, H = N.H, i, j, a, b, dx, dy, d2;
            nctx.clearRect(0, 0, W, H);
            for (i = 0; i < nodes.length; i++) {
                a = nodes[i];
                a.x += a.vx * dt * 0.06; a.y += a.vy * dt * 0.06;
                if (a.x < -20) a.x = W + 20; else if (a.x > W + 20) a.x = -20;
                if (a.y < -20) a.y = H + 20; else if (a.y > H + 20) a.y = -20;
                if (mouse.active && dt) { dx = mouse.x - a.x; dy = mouse.y - a.y; d2 = dx * dx + dy * dy; if (d2 < 30000 && d2 > 1) { var f = 0.016 / Math.sqrt(d2); a.x += dx * f; a.y += dy * f; } }
            }
            for (i = 0; i < nodes.length; i++) {
                a = nodes[i];
                for (j = i + 1; j < nodes.length; j++) {
                    b = nodes[j]; dx = a.x - b.x; dy = a.y - b.y; d2 = dx * dx + dy * dy;
                    if (d2 < LINK * LINK) {
                        nctx.strokeStyle = 'rgba(31,122,77,' + ((1 - Math.sqrt(d2) / LINK) * 0.2).toFixed(3) + ')';
                        nctx.lineWidth = 1;
                        nctx.beginPath(); nctx.moveTo(a.x, a.y); nctx.lineTo(b.x, b.y); nctx.stroke();
                    }
                }
            }
            for (i = 0; i < nodes.length; i++) {
                a = nodes[i];
                nctx.fillStyle = a.g ? 'rgba(14,116,144,0.6)' : 'rgba(69,175,118,0.75)';
                nctx.beginPath(); nctx.arc(a.x, a.y, a.r, 0, 6.283); nctx.fill();
            }
        };
        build();
        drawNet(0);
        var netLoop = runLoop(hero, drawNet);
        netLoop.start();
        var netResize = 0;
        window.addEventListener('resize', function () { clearTimeout(netResize); netResize = setTimeout(function () { build(); drawNet(0); }, 150); });
        if (finePointer) {
            hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = true; });
            hero.addEventListener('pointerleave', function () { mouse.active = false; });
        }
    }
})();
