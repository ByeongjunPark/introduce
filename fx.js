/* ==========================================================================
   FUTURISTIC LAYER: interactions (v4, light)
   Spinning research universe in the hero, role typer, stat counters, scroll progress,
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

    /* ---------------- Research universe (hero): a 3D sphere you can spin ----------------
       Points: the page's own research-interest tags (green) and the vibe apps listed in
       data-apps (cyan), spread evenly on a sphere around the core question (data-center).
       It turns slowly on its own; drag (or swipe sideways on a phone) to spin it.
       Tap a research point to jump to the agenda, an app point to open the Vibe Apps page. */
    var mapCanvas = document.querySelector('.map-canvas');
    if (mapCanvas && mapCanvas.getContext) {
        var stage = mapCanvas.parentElement;
        var S = setupCanvas(mapCanvas, stage);
        var ctx = S.ctx;
        var tags = Array.prototype.slice.call(document.querySelectorAll('.interest-tag'));
        var research = tags.map(function (t) { return t.textContent.trim(); }).filter(Boolean);
        var apps = (stage.getAttribute('data-apps') || '').split('|').filter(Boolean);
        var appsHref = stage.getAttribute('data-apps-href') || 'vibe-portfolio.html';
        var coreLabel = stage.getAttribute('data-center') || 'Cognitive Residue';

        // interleave so research points spread across the globe
        var items = [], ri = 0, ai = 0, step = Math.max(1, Math.round(apps.length / Math.max(1, research.length)));
        while (ri < research.length || ai < apps.length) {
            if (ri < research.length) items.push({ label: research[ri], kind: 'r', tagIndex: ri++ });
            for (var k = 0; k < step && ai < apps.length; k++) items.push({ label: apps[ai++], kind: 'a' });
        }
        var N = items.length, GOLD = Math.PI * (3 - Math.sqrt(5));
        items.forEach(function (it, i) {
            var y = 1 - (i / Math.max(1, N - 1)) * 2, r = Math.sqrt(1 - y * y), th = GOLD * i;
            it.x = Math.cos(th) * r; it.y = y * 0.92; it.z = Math.sin(th) * r;
        });

        var rotY = 0.6, rotX = -0.28, velY = reduced ? 0 : 0.003, velX = 0;
        var AUTO = 0.003, intro = reduced ? 1 : 0, introStarted = false, hover = null, projected = [];
        var dragging = false, moved = 0, lastX = 0, lastY = 0, lastT = 0;

        var rr = function (x, y, w, h, r) {
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
        };
        var label = function (p, text, style) {
            ctx.font = style.font;
            var w = ctx.measureText(text).width + style.pad * 2, h = style.h;
            var x = Math.max(4, Math.min(S.W - w - 4, p.sx - w / 2));
            var y = p.sy + style.dy;
            if (y + h > S.H - 4) y = p.sy - h - style.dy;
            ctx.globalAlpha = style.alpha;
            rr(x, y, w, h, h / 2);
            ctx.fillStyle = style.bg; ctx.fill();
            if (style.border) { ctx.lineWidth = 1; ctx.strokeStyle = style.border; ctx.stroke(); }
            ctx.fillStyle = style.ink; ctx.textBaseline = 'middle';
            ctx.fillText(text, x + style.pad, y + h / 2 + 0.5);
            ctx.globalAlpha = 1;
        };

        var drawSphere = function (dt) {
            if (S.changed()) S.resize();
            var W = S.W, H = S.H, cx = W / 2, cy = H / 2;
            var R = Math.min(W, H) * (W < 480 ? 0.36 : 0.38);
            ctx.clearRect(0, 0, W, H);

            if (dt) {
                if (!introStarted) { introStarted = true; intro = reduced ? 1 : 0; }
                if (intro < 1) intro = Math.min(1, intro + dt / 1300);
                if (!dragging) {
                    var target = reduced ? 0 : AUTO;
                    velY += (target - velY) * 0.02;
                    velX *= 0.94;
                    rotY += velY * dt / 16;
                    rotX += velX * dt / 16;
                    rotX += (-0.28 - rotX) * 0.01;
                }
            }
            // ease-out for the opening burst; a still frame (no animation running yet) shows the whole sphere
            var e = introStarted ? 1 - Math.pow(1 - intro, 3) : 1;
            var spin = rotY + (1 - e) * 2.4;
            var cyR = Math.cos(spin), syR = Math.sin(spin), cxR = Math.cos(rotX), sxR = Math.sin(rotX);
            var scale = 0.25 + 0.75 * e;

            // orbit rings (equator + two tilted) for the globe silhouette
            ctx.lineWidth = 1;
            [[0, 'rgba(69,175,118,0.28)'], [1.05, 'rgba(56,189,248,0.18)'], [-1.05, 'rgba(13,27,42,0.10)']].forEach(function (ring) {
                ctx.beginPath();
                for (var a = 0; a <= 64; a++) {
                    var t = (a / 64) * Math.PI * 2;
                    var x = Math.cos(t), y = 0, z = Math.sin(t);
                    var ty = y * Math.cos(ring[0]) - x * Math.sin(ring[0]), tx = x * Math.cos(ring[0]) + y * Math.sin(ring[0]);
                    x = tx; y = ty;
                    var x1 = x * cyR + z * syR, z1 = -x * syR + z * cyR;
                    var y1 = y * cxR - z1 * sxR, z2 = y * sxR + z1 * cxR;
                    var f = 2.6 / (2.6 - z2 * 0.6);
                    var px = cx + x1 * R * f * scale, py = cy + y1 * R * f * scale;
                    a ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
                }
                ctx.strokeStyle = ring[1]; ctx.stroke();
            });

            // project points
            projected = items.map(function (it) {
                var x1 = it.x * cyR + it.z * syR, z1 = -it.x * syR + it.z * cyR;
                var y1 = it.y * cxR - z1 * sxR, z2 = it.y * sxR + z1 * cxR;
                var f = 2.6 / (2.6 - z2 * 0.6);
                return { it: it, sx: cx + x1 * R * f * scale, sy: cy + y1 * R * f * scale, z: z2, f: f };
            }).sort(function (a, b) { return a.z - b.z; });

            // spokes to the core
            projected.forEach(function (p) {
                var front = (p.z + 1) / 2, on = hover === p.it;
                ctx.strokeStyle = p.it.kind === 'r'
                    ? 'rgba(69,175,118,' + (on ? 0.9 : 0.08 + front * 0.32).toFixed(3) + ')'
                    : 'rgba(14,116,144,' + (on ? 0.8 : 0.04 + front * 0.18).toFixed(3) + ')';
                ctx.lineWidth = on ? 2 : 1;
                ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.sx, p.sy); ctx.stroke();
            });

            // core
            var pulse = reduced ? 0.4 : ((performance.now() * 0.0006) % 1);
            ctx.strokeStyle = 'rgba(69,175,118,' + (0.45 * (1 - pulse)).toFixed(2) + ')';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(cx, cy, 14 + pulse * 30, 0, 6.283); ctx.stroke();
            var g = ctx.createRadialGradient(cx - 4, cy - 4, 1, cx, cy, 14);
            g.addColorStop(0, '#9be3bb'); g.addColorStop(1, '#45AF76');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 6.283); ctx.fill();

            // points + labels, back to front
            projected.forEach(function (p) {
                var front = (p.z + 1) / 2, on = hover === p.it, isR = p.it.kind === 'r';
                var r = (isR ? 6 : 4) * p.f * (on ? 1.35 : 1);
                ctx.globalAlpha = 0.25 + front * 0.75;
                ctx.fillStyle = isR ? '#45AF76' : '#0e7490';
                ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, 6.283); ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 0.42, 0, 6.283); ctx.fill();
                ctx.globalAlpha = 1;
                var showLabel = on || (isR && p.z > -0.15) || (!isR && p.z > 0.55);
                if (showLabel && e > 0.85) {
                    var a = on ? 1 : Math.min(1, (p.z + (isR ? 0.15 : -0.55)) * 3);
                    label(p, p.it.label, isR
                        ? { font: '600 12px Inter, system-ui, sans-serif', pad: 9, h: 24, dy: 9, alpha: a, bg: on ? '#e7f5ed' : 'rgba(255,255,255,0.94)', border: on ? 'rgba(69,175,118,0.9)' : 'rgba(69,175,118,0.45)', ink: '#185e3b' }
                        : { font: '500 11px Inter, system-ui, sans-serif', pad: 7, h: 20, dy: 7, alpha: a * 0.95, bg: on ? '#e6f4f8' : 'rgba(255,255,255,0.86)', border: on ? 'rgba(14,116,144,0.8)' : 'rgba(13,27,42,0.10)', ink: '#0b5a70' });
                }
            });
            // core label on top
            label({ sx: cx, sy: cy }, coreLabel, { font: '700 13px Inter, system-ui, sans-serif', pad: 11, h: 28, dy: 18, alpha: 1, bg: '#0d1b2a', border: null, ink: '#ffffff' });
        };

        var pick = function (x, y) {
            var best = null, bd = 22 * 22;
            for (var i = projected.length - 1; i >= 0; i--) {
                var p = projected[i];
                if (p.z < -0.2) continue;
                var dx = p.sx - x, dy = p.sy - y, d = dx * dx + dy * dy;
                if (d < bd) { bd = d; best = p.it; }
            }
            return best;
        };
        var localXY = function (e) { var r = mapCanvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
        var setHover = function (it) {
            if (hover === it) return;
            hover = it;
            mapCanvas.classList.toggle('is-hover', !!it);
            tags.forEach(function (t, i) { t.classList.toggle('is-lit', !!it && it.kind === 'r' && it.tagIndex === i); });
            if (!loop.isRunning()) drawSphere(0);
        };

        mapCanvas.addEventListener('pointerdown', function (e) {
            dragging = true; moved = 0;
            lastX = e.clientX; lastY = e.clientY; lastT = performance.now();
            velY = 0; velX = 0;
            mapCanvas.classList.add('is-dragging');
            if (e.pointerType === 'mouse' && mapCanvas.setPointerCapture) mapCanvas.setPointerCapture(e.pointerId);
        });
        mapCanvas.addEventListener('pointermove', function (e) {
            var p = localXY(e);
            if (dragging) {
                var now = performance.now(), dtm = Math.max(8, now - lastT);
                var dx = e.clientX - lastX, dy = e.clientY - lastY;
                moved += Math.abs(dx) + Math.abs(dy);
                rotY += dx * 0.008;
                if (e.pointerType === 'mouse') rotX = Math.max(-1.1, Math.min(1.1, rotX + dy * 0.006));
                velY = (dx * 0.008) * 16 / dtm;
                velX = e.pointerType === 'mouse' ? (dy * 0.006) * 16 / dtm : 0;
                lastX = e.clientX; lastY = e.clientY; lastT = now;
                if (!loop.isRunning()) drawSphere(0);
                return;
            }
            if (e.pointerType === 'mouse') setHover(pick(p.x, p.y));
        });
        var endDrag = function (e) {
            if (!dragging) return;
            dragging = false;
            mapCanvas.classList.remove('is-dragging');
            velY = Math.max(-0.08, Math.min(0.08, velY));
            velX = Math.max(-0.05, Math.min(0.05, velX));
            if (e && e.type === 'pointerup' && moved < 6) {
                var p = localXY(e), it = pick(p.x, p.y);
                if (it) {
                    if (it.kind === 'a') window.location.href = appsHref + '#projects';
                    else { location.hash = 'research-agenda'; }
                }
            }
        };
        mapCanvas.addEventListener('pointerup', endDrag);
        mapCanvas.addEventListener('pointercancel', function () { dragging = false; mapCanvas.classList.remove('is-dragging'); });
        mapCanvas.addEventListener('pointerleave', function () { if (!dragging) setHover(null); });

        S.resize();
        var loop = runLoop(stage, drawSphere);
        drawSphere(0);
        loop.start();
        S.watch(function () { drawSphere(0); loop.start(); });
        var sphereResize = 0;
        window.addEventListener('resize', function () { clearTimeout(sphereResize); sphereResize = setTimeout(function () { S.resize(); drawSphere(0); }, 150); });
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
