/* ==========================================================================
   FUTURISTIC LAYER: interactions (v4, light)
   Fading simulator in the hero, role typer, stat counters, scroll progress,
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
    var TILT_SEL = '.skill-item-card,.leader-card,.grant-card,.vibe-card,.secondary-card-item,.award-item,.media-card';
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

    /* ---------------- One section at a time (index) ----------------
       Home shows the hero and a tile for each section. A menu item, tile or link
       shows only that section, with previous/next buttons at its end.
       Without JavaScript every section stays visible as before. */
    var heroSec = document.getElementById('hero');
    var pageSections = Array.prototype.filter.call(document.querySelectorAll('section'), function (s) { return s !== heroSec && s.id; });
    if (heroSec && document.querySelector('.hero-split') && pageSections.length) {
        document.body.classList.add('views-on');
        var ICONS = { about: 'fa-user', skills: 'fa-microchip', 'leadership-plcs': 'fa-people-group', publications: 'fa-book-bookmark', experience: 'fa-timeline', awards: 'fa-award', media: 'fa-newspaper' };
        var COUNT = {
            skills: function (s) { return s.querySelectorAll('.skill-item-card').length; },
            'leadership-plcs': function (s) { return s.querySelectorAll('.leader-card').length; },
            publications: function (s) { return s.querySelectorAll('.pub-item').length; },
            experience: function (s) { return s.querySelectorAll('.timeline-item').length; },
            awards: function (s) { return s.querySelectorAll('.award-item, .grant-card').length; },
            media: function (s) { return s.querySelectorAll('.media-card').length; }
        };
        var navLabel = function (id) {
            var a = document.querySelector('.nav-links a[href="#' + id + '"]');
            return a ? a.textContent.trim() : '';
        };
        var esc = function (t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; };

        // thin sections share one view so no view looks empty
        var GROUPS = [['about'], ['skills', 'leadership-plcs'], ['publications'], ['experience'], ['awards'], ['media']];
        var groups = [];
        GROUPS.forEach(function (ids) {
            var secs = ids.map(function (id) { return document.getElementById(id); }).filter(function (el) { return el && pageSections.indexOf(el) > -1; });
            if (secs.length) groups.push(secs);
        });
        pageSections.forEach(function (s) { if (!groups.some(function (g) { return g.indexOf(s) > -1; })) groups.push([s]); });
        var groupOf = function (sec) { for (var i = 0; i < groups.length; i++) if (groups[i].indexOf(sec) > -1) return groups[i]; return null; };
        var groupLabel = function (g) { return g.map(function (s) { return navLabel(s.id) || s.id; }).join(' & '); };

        // tiles
        var explore = document.createElement('div');
        explore.className = 'home-explore';
        explore.id = 'explore';
        // bento tiles: every preview line is read from the section itself
        var txt = function (root, sel) { var el = root && root.querySelector(sel); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; };
        var all = function (root, sel) { return root ? Array.prototype.map.call(root.querySelectorAll(sel), function (el) { return el.textContent.replace(/\s+/g, ' ').trim(); }).filter(Boolean) : []; };
        var firstSentence = function (t) { var m = t.match(/^.*?[.!?](\s|$)/); return m ? m[0].trim() : t; };
        var chips = function (list, cls) { return '<span class="b-chips">' + list.map(function (c) { return '<span class="b-chip ' + (cls || '') + '">' + esc(c) + '</span>'; }).join('') + '</span>'; };
        var tile = function (o) {
            return '<a class="home-tile bento ' + o.cls + '" href="' + o.href + '">' +
                '<span class="b-glow" aria-hidden="true"></span>' +
                '<span class="tile-top"><i class="fa-solid ' + o.icon + '" aria-hidden="true"></i>' +
                '<span class="b-label">' + esc(o.label) + '</span>' +
                '<span class="tile-num" aria-hidden="true">' + o.num + '</span></span>' +
                (o.stat ? '<span class="b-stat"><b>' + esc(o.stat) + '</b><small>' + esc(o.statLabel || '') + '</small></span>' : '') +
                (o.lead ? '<span class="b-lead">' + esc(o.lead) + '</span>' : '') +
                (o.meta ? '<span class="b-meta">' + esc(o.meta) + '</span>' : '') +
                (o.extra || '') +
                '<span class="tile-go" aria-hidden="true"><i class="fa-solid ' + (o.ext ? 'fa-arrow-up-right-from-square' : 'fa-arrow-right') + '"></i></span></a>';
        };
        var byId = function (id) { return document.getElementById(id); };
        var num = function (i) { return String(i).padStart(2, '0'); };
        var tilesHTML = groups.map(function (g, i) {
            var first = g[0], id = first.id, label = groupLabel(g), n = i + 1;
            if (id === 'about') {
                return tile({ cls: 'b-about', href: '#about', icon: ICONS.about, label: label, num: num(n),
                    lead: firstSentence(txt(first, '.about-academic-text p:not(.lead)')),
                    extra: chips(all(first, '.interest-tag'), 'b-chip-green') });
            }
            if (id === 'skills') {
                var plc = byId('leadership-plcs');
                return tile({ cls: 'b-skills', href: '#skills', icon: ICONS.skills, label: label, num: num(n),
                    stat: String(first.querySelectorAll('.skill-item-card').length + (plc ? plc.querySelectorAll('.leader-card').length : 0)), statLabel: 'skill areas & communities',
                    extra: chips(all(first, '.skill-item-card h4').concat(all(plc, '.leader-card h4'))) });
            }
            if (id === 'publications') {
                return tile({ cls: 'b-pubs', href: '#publications', icon: ICONS.publications, label: label, num: num(n),
                    stat: String(first.querySelectorAll('.pub-item').length), statLabel: 'publications',
                    lead: txt(first, '.pub-title'), meta: txt(first, '.pub-journal') });
            }
            if (id === 'experience') {
                return tile({ cls: 'b-exp', href: '#experience', icon: ICONS.experience, label: label, num: num(n),
                    stat: String(first.querySelectorAll('.timeline-item').length), statLabel: 'roles & initiatives',
                    lead: txt(first, '.timeline-role'), meta: txt(first, '.timeline-date') });
            }
            if (id === 'awards') {
                return tile({ cls: 'b-awards', href: '#awards', icon: ICONS.awards, label: label, num: num(n),
                    stat: first.querySelectorAll('.award-item').length + ' + ' + first.querySelectorAll('.grant-card').length, statLabel: 'awards + grants',
                    lead: txt(first, '.award-name'), meta: txt(first, '.award-giver') });
            }
            if (id === 'media') {
                return tile({ cls: 'b-media', href: '#media', icon: ICONS.media, label: label, num: num(n),
                    stat: String(first.querySelectorAll('.media-card').length), statLabel: 'coverages & talks',
                    lead: txt(first, '.media-card h4'), meta: txt(first, '.media-source') });
            }
            return tile({ cls: '', href: '#' + id, icon: ICONS[id] || 'fa-circle', label: label, num: num(n), lead: txt(first, '.section-subtitle') });
        }).join('');
        var appNames = ((document.querySelector('.map-stage') && document.querySelector('.map-stage').getAttribute('data-apps')) || '').split('|').filter(Boolean);
        var marquee = appNames.length ? '<span class="b-marquee" aria-hidden="true"><span>' + appNames.map(function (a) { return '<i>' + esc(a) + '</i>'; }).join('') + appNames.map(function (a) { return '<i>' + esc(a) + '</i>'; }).join('') + '</span></span>' : '';
        tilesHTML += tile({ cls: 'b-vibe tile-vibe', href: 'vibe-portfolio.html', icon: 'fa-code', label: 'Vibe Apps', num: num(groups.length + 1), ext: true,
            stat: appNames.length ? String(appNames.length) : '', statLabel: 'AI-Human Prototyped Solutions', extra: marquee });
        explore.innerHTML = '<div class="section-container"><div class="explore-grid">' + tilesHTML + '</div></div>';
        heroSec.insertAdjacentElement('afterend', explore);

        // prev / next at the end of each view
        groups.forEach(function (g, i) {
            var last = g[g.length - 1];
            var body = last.querySelector('.section-body') || last.querySelector('.section-container');
            if (!body) return;
            var prev = groups[i - 1], next = groups[i + 1];
            var navEl = document.createElement('nav');
            navEl.className = 'section-pager';
            navEl.setAttribute('aria-label', 'Section navigation');
            navEl.innerHTML =
                (prev ? '<a class="pager-btn" href="#' + prev[0].id + '"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> ' + esc(groupLabel(prev)) + '</a>' : '<a class="pager-btn" href="#hero"><i class="fa-solid fa-house" aria-hidden="true"></i> Home</a>') +
                '<a class="pager-btn pager-home" href="#hero"><i class="fa-solid fa-table-cells-large" aria-hidden="true"></i> All sections</a>' +
                (next ? '<a class="pager-btn pager-next" href="#' + next[0].id + '">' + esc(groupLabel(next)) + ' <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>' : '<a class="pager-btn pager-next" href="vibe-portfolio.html">Vibe Apps <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>');
            body.appendChild(navEl);
        });

        var showView = function (fromHash) {
            var id = (location.hash || '').replace(/^#/, '');
            var target = id ? document.getElementById(id) : null;
            var sec = target ? (target.tagName === 'SECTION' ? target : target.closest('section')) : null;
            var home = !sec || sec === heroSec;
            heroSec.classList.toggle('view-hidden', !home);
            explore.classList.toggle('view-hidden', !home);
            var group = home ? [] : (groupOf(sec) || [sec]);
            pageSections.forEach(function (s) {
                var on = group.indexOf(s) > -1;
                s.classList.toggle('view-hidden', !on);
                if (on && fromHash && !reduced) { s.classList.remove('view-enter'); void s.offsetWidth; s.classList.add('view-enter'); }
            });
            document.querySelectorAll('.nav-link, .mobile-nav-link').forEach(function (a) {
                var on = !home && group.some(function (g) { return a.getAttribute('href') === '#' + g.id; });
                a.classList.toggle('active', on);
                if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
            });
            if (fromHash) {
                if (!home && target && (target !== sec || sec !== group[0])) {
                    requestAnimationFrame(function () { target.scrollIntoView({ behavior: 'auto', block: 'start' }); });
                } else if (home && id === 'explore') {
                    requestAnimationFrame(function () { explore.scrollIntoView({ behavior: 'auto' }); });
                } else {
                    window.scrollTo(0, 0);
                }
            }
            window.dispatchEvent(new Event('scroll'));
        };
        window.addEventListener('hashchange', function () { showView(true); });
        showView(!!location.hash);
    }

    /* ---------------- Vibe Apps: filter by category ---------------- */
    var vibeGrid = document.querySelector('.vibe-grid');
    if (vibeGrid) {
        document.body.classList.add('vibe-page');
        var cards = Array.prototype.slice.call(vibeGrid.querySelectorAll('.vibe-card'));
        var cats = [];
        cards.forEach(function (c) {
            var b = c.querySelector('.vibe-category-badge');
            var key = b ? b.className.replace('vibe-category-badge', '').trim() : 'other';
            c.setAttribute('data-cat', key);
            if (!cats.some(function (x) { return x.key === key; })) cats.push({ key: key, label: b ? b.textContent.trim() : key, n: 0 });
            cats.filter(function (x) { return x.key === key; })[0].n++;
        });
        var bar = document.createElement('div');
        bar.className = 'vibe-filter';
        bar.setAttribute('role', 'group');
        bar.setAttribute('aria-label', 'Filter apps by category');
        bar.innerHTML = '<button type="button" class="vf-btn active" data-cat="all" aria-pressed="true">All <span>' + cards.length + '</span></button>' +
            cats.map(function (c) { return '<button type="button" class="vf-btn vf-' + c.key + '" data-cat="' + c.key + '" aria-pressed="false">' + c.label + ' <span>' + c.n + '</span></button>'; }).join('');
        vibeGrid.parentNode.insertBefore(bar, vibeGrid);
        bar.addEventListener('click', function (e) {
            var btn = e.target.closest('.vf-btn');
            if (!btn) return;
            var cat = btn.getAttribute('data-cat');
            bar.querySelectorAll('.vf-btn').forEach(function (b) { var on = b === btn; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
            cards.forEach(function (c) {
                var show = cat === 'all' || c.getAttribute('data-cat') === cat;
                c.classList.toggle('vf-hidden', !show);
                if (show && !reduced) { c.classList.remove('view-enter'); void c.offsetWidth; c.classList.add('view-enter'); }
            });
        });
    }

    /* ---------------- Shared canvas helpers ---------------- */
    function setupCanvas(canvas, box) {
        var ctx = canvas.getContext('2d');
        var state = { ctx: ctx, W: 1, H: 1 };
        state.resize = function () {
            var r = box.getBoundingClientRect();
            state.bw = box.clientWidth; state.bh = box.clientHeight;
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            state.W = Math.max(1, r.width); state.H = Math.max(1, r.height);
            canvas.width = Math.round(state.W * dpr); canvas.height = Math.round(state.H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        // Re-measure whenever the box changes size (the page may load inside a frame
        // that is still hidden or zero-sized, which left the canvas at 1x1 px).
        state.changed = function () { return box.clientWidth !== state.bw || box.clientHeight !== state.bh; };
        state.watch = function (cb) {
            if ('ResizeObserver' in window) {
                var ro = new ResizeObserver(function () { if (state.changed()) { state.resize(); cb(); } });
                ro.observe(box);
            }
            window.addEventListener('load', function () { state.resize(); cb(); });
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

    /* ---------------- Fading simulator (hero) ----------------
       A concept illustration of the research, not data: an AI scaffold (cyan)
       surrounds a learner's network. As AI support is withdrawn, the scaffold
       fades; what the learner internalized stays lit (cognitive residue), what
       depended on AI dims. The slider drives it; it also plays on its own. */
    var mapCanvas = document.querySelector('.fade-canvas');
    if (mapCanvas && mapCanvas.getContext) {
        var stage = mapCanvas.parentElement;
        var S = setupCanvas(mapCanvas, stage);
        var ctx = S.ctx;
        var slider = document.getElementById('ai-support');
        var out = document.getElementById('ai-support-out');
        var playBtn = document.getElementById('fade-play');
        var phaseEl = stage.querySelector('.fade-phase');
        var coreEl = stage.querySelector('.fade-core');

        // deterministic pseudo-random so the picture is the same on every visit
        var seed = 7;
        var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

        var learner = [], scaffold = [], lLinks = [], sLinks = [];
        var LN = 30, SN = 34;
        for (var i = 0; i < LN; i++) {
            var a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.5;
            learner.push({ ux: Math.cos(a) * r, uy: Math.sin(a) * r * 0.85, kept: rnd() < 0.62, ph: rnd() * 6.28, r: 3 + rnd() * 2.6 });
        }
        for (i = 0; i < SN; i++) {
            var t = (i / SN) * Math.PI * 2 + rnd() * 0.12, ring = 0.72 + rnd() * 0.2;
            scaffold.push({ ux: Math.cos(t) * ring, uy: Math.sin(t) * ring * 0.85, fade: (i * 0.618034) % 1, ph: rnd() * 6.28 });
        }
        for (i = 0; i < LN; i++) for (var j = i + 1; j < LN; j++) {
            var dx = learner[i].ux - learner[j].ux, dy = learner[i].uy - learner[j].uy;
            if (dx * dx + dy * dy < 0.07) lLinks.push([i, j]);
        }
        scaffold.forEach(function (s, si) {
            var best = [], k;
            for (k = 0; k < LN; k++) {
                var ddx = s.ux - learner[k].ux, ddy = s.uy - learner[k].uy;
                best.push({ k: k, d: ddx * ddx + ddy * ddy });
            }
            best.sort(function (p, q) { return p.d - q.d; });
            sLinks.push([si, best[0].k]); sLinks.push([si, best[1].k]);
            sLinks.push([si, (si + 1) % SN, true]);
        });

        var support = 1, target = 1, auto = !reduced, dir = -1, hold = 1800, t0 = 0, pulses = [];
        var clamp01 = function (v) { return Math.max(0, Math.min(1, v)); };
        var smooth = function (e0, e1, x) { var u = clamp01((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };

        var setUI = function () {
            var pct = Math.round(support * 100);
            if (out) out.textContent = pct + '%';
            if (slider && document.activeElement !== slider) slider.value = pct;
            if (phaseEl) phaseEl.textContent = support > 0.66 ? 'S1 · With AI' : (support > 0.2 ? 'S2 · Fading AI support' : 'S2 · Without AI');
            if (coreEl) coreEl.classList.toggle('on', support < 0.22);
        };

        var draw = function (dt) {
            if (S.changed()) S.resize();
            var W = S.W, H = S.H, cx = W / 2, cy = H / 2 - 4, R = Math.min(W * 0.46, H * 0.5);
            t0 += dt;
            // auto play: glide down, hold, glide up, hold
            if (dt && auto) {
                if (hold > 0) hold -= dt;
                else {
                    target += dir * dt / 5200;
                    if (target <= 0) { target = 0; dir = 1; hold = 2600; }
                    if (target >= 1) { target = 1; dir = -1; hold = 1800; }
                }
            }
            support += (target - support) * (dt ? Math.min(1, dt / 160) : 1);
            setUI();
            ctx.clearRect(0, 0, W, H);

            var wob = reduced ? 0 : 1;
            var P = function (n, amp) {
                return { x: cx + (n.ux + Math.sin(t0 * 0.0008 + n.ph) * 0.012 * amp * wob) * R * 1.9, y: cy + (n.uy + Math.cos(t0 * 0.0007 + n.ph) * 0.012 * amp * wob) * R * 1.9 };
            };
            var lp = learner.map(function (n) { return P(n, 1); });
            var sp = scaffold.map(function (n) { return P(n, 1.6); });
            var sAlpha = scaffold.map(function (n) { return smooth(n.fade * 0.85, n.fade * 0.85 + 0.15, support); });
            var lBright = learner.map(function (n) { return n.kept ? 1 : 0.18 + 0.82 * smooth(0.05, 0.6, support); });

            // scaffold shell
            sLinks.forEach(function (lk) {
                var al = sAlpha[lk[0]];
                if (al <= 0.01) return;
                var b = lk[2] ? sp[lk[1]] : lp[lk[1]], a2 = sp[lk[0]];
                ctx.strokeStyle = lk[2] ? 'rgba(14,116,144,' + (0.28 * al).toFixed(3) + ')' : 'rgba(56,189,248,' + (0.3 * al).toFixed(3) + ')';
                ctx.lineWidth = lk[2] ? 1.4 : 1;
                ctx.beginPath(); ctx.moveTo(a2.x, a2.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                if (!lk[2] && dt && !reduced && Math.random() < 0.004 * al) pulses.push({ a: a2, bi: lk[1], t: 0, ai: true });
            });
            // learner links
            lLinks.forEach(function (lk) {
                var b1 = lBright[lk[0]], b2 = lBright[lk[1]], both = learner[lk[0]].kept && learner[lk[1]].kept;
                var al = Math.min(b1, b2) * (both ? 0.5 : 0.3);
                ctx.strokeStyle = both ? 'rgba(31,122,77,' + al.toFixed(3) + ')' : 'rgba(95,110,130,' + al.toFixed(3) + ')';
                ctx.lineWidth = both ? 1.4 : 1;
                ctx.beginPath(); ctx.moveTo(lp[lk[0]].x, lp[lk[0]].y); ctx.lineTo(lp[lk[1]].x, lp[lk[1]].y); ctx.stroke();
                if (both && dt && !reduced && Math.random() < 0.0035 * (1.2 - support)) pulses.push({ a: lp[lk[0]], bi: lk[1], t: 0, ai: false });
            });
            // pulses: AI feedback flowing in while support is high, the learner's own activity once it fades
            for (var pi = pulses.length - 1; pi >= 0; pi--) {
                var pu = pulses[pi];
                pu.t += dt * 0.0014;
                if (pu.t >= 1) { pulses.splice(pi, 1); continue; }
                var bpt = lp[pu.bi];
                ctx.fillStyle = pu.ai ? 'rgba(56,189,248,0.95)' : 'rgba(69,175,118,0.95)';
                ctx.beginPath(); ctx.arc(pu.a.x + (bpt.x - pu.a.x) * pu.t, pu.a.y + (bpt.y - pu.a.y) * pu.t, 2.4, 0, 6.283); ctx.fill();
            }
            // residue glow when support is low
            var res = 1 - smooth(0.05, 0.45, support);
            if (res > 0.01) {
                var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.95);
                g.addColorStop(0, 'rgba(69,175,118,' + (0.22 * res).toFixed(3) + ')');
                g.addColorStop(1, 'rgba(69,175,118,0)');
                ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
            }
            // scaffold nodes (hollow squares read as "support structure")
            scaffold.forEach(function (n, k) {
                var al = sAlpha[k];
                if (al <= 0.01) return;
                var q = sp[k], sz = 7;
                ctx.globalAlpha = al;
                ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0e7490'; ctx.lineWidth = 1.6;
                ctx.beginPath();
                if (ctx.roundRect) ctx.roundRect(q.x - sz / 2, q.y - sz / 2, sz, sz, 2); else ctx.rect(q.x - sz / 2, q.y - sz / 2, sz, sz);
                ctx.fill(); ctx.stroke();
                ctx.globalAlpha = 1;
            });
            // learner nodes
            learner.forEach(function (n, k) {
                var q = lp[k], b = lBright[k];
                if (n.kept) {
                    ctx.fillStyle = 'rgba(69,175,118,' + (0.35 + 0.65 * b).toFixed(3) + ')';
                    ctx.beginPath(); ctx.arc(q.x, q.y, n.r + res * 1.4, 0, 6.283); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(q.x, q.y, (n.r + res * 1.4) * 0.38, 0, 6.283); ctx.fill();
                } else {
                    ctx.fillStyle = 'rgba(95,110,130,' + (0.2 + 0.6 * b).toFixed(3) + ')';
                    ctx.beginPath(); ctx.arc(q.x, q.y, n.r * (0.7 + 0.3 * b), 0, 6.283); ctx.fill();
                }
            });
        };

        S.resize();
        var loop = runLoop(stage, draw);
        draw(0);
        loop.start();
        S.watch(function () { draw(0); loop.start(); });

        var pause = function (yes) {
            auto = !yes;
            if (playBtn) {
                playBtn.setAttribute('aria-pressed', auto ? 'true' : 'false');
                playBtn.setAttribute('aria-label', auto ? 'Pause the animation' : 'Play the animation');
                playBtn.innerHTML = '<i class="fa-solid ' + (auto ? 'fa-pause' : 'fa-play') + '" aria-hidden="true"></i>';
            }
            if (auto) { dir = target > 0.5 ? -1 : 1; hold = 0; }
        };
        if (reduced) pause(true);
        if (slider) {
            slider.addEventListener('input', function () {
                pause(true);
                target = slider.value / 100;
                if (!loop.isRunning()) { support = target; draw(0); }
            });
        }
        if (playBtn) playBtn.addEventListener('click', function () { pause(auto); if (auto) loop.start(); });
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
            if (N.changed()) build();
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
        N.watch(function () { build(); drawNet(0); netLoop.start(); });
        var netResize = 0;
        window.addEventListener('resize', function () { clearTimeout(netResize); netResize = setTimeout(function () { build(); drawNet(0); }, 150); });
        if (finePointer) {
            hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = true; });
            hero.addEventListener('pointerleave', function () { mouse.active = false; });
        }
    }
})();
