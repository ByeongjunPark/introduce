/* ==========================================================================
   FUTURISTIC LAYER: interactions (v4, light)
   Research trajectory in the hero, role typer, stat counters, scroll progress,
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

    /* ---------------- Research trajectory (hero) ----------------
       Past work (done) leads to the research gap, which forks into the three PhD
       studies. Lines are drawn between the node centers, so the layout can
       change freely with the screen. Each node opens its detail below. */
    var trajStage = document.querySelector('.traj-stage');
    if (trajStage) {
        var svgNS = 'http://www.w3.org/2000/svg';
        var svg = trajStage.querySelector('.traj-lines');
        var tNodes = Array.prototype.slice.call(trajStage.querySelectorAll('.traj-node')).sort(function (a, b) { return (+a.getAttribute('data-i')) - (+b.getAttribute('data-i')); });
        var detail = document.getElementById('traj-detail');
        var EDGES = [[0, 10, 'field'], [10, 2, 'field'], [0, 3, 'field'], [10, 4, 'done'], [3, 4, 'done'], [4, 5, 'done'], [5, 6, 'done'], [3, 6, 'done'], [1, 9, 'field'], [6, 7, 'plan'], [6, 8, 'plan'], [6, 9, 'plan']];
        var ORDER = [0, 10, 2, 3, 4, 5, 6, 7, 8, 1, 9];
        var paths = [], current = -1, autoTimer = 0, userTouched = false;

        var narrowCheck = function () { trajStage.classList.toggle('traj-narrow', trajStage.clientWidth < 560); };
        var box = function (li) {
            var r = li.querySelector('.traj-btn').getBoundingClientRect(), s0 = trajStage.getBoundingClientRect();
            var x = r.left - s0.left, y = r.top - s0.top;
            return { l: x, r: x + r.width, t: y, b: y + r.height, cx: x + r.width / 2, cy: y + r.height / 2 };
        };
        var ARROW = { field: '#b06c16', done: '#2f9a62', plan: '#0e7490' };
        var drawLines = function () {
            if (!svg) return;
            narrowCheck();
            var s0 = trajStage.getBoundingClientRect();
            svg.setAttribute('viewBox', '0 0 ' + Math.max(1, s0.width) + ' ' + Math.max(1, s0.height));
            svg.setAttribute('width', s0.width); svg.setAttribute('height', s0.height);
            while (svg.firstChild) svg.removeChild(svg.firstChild);
            var defs = document.createElementNS(svgNS, 'defs');
            Object.keys(ARROW).forEach(function (k) {
                var m = document.createElementNS(svgNS, 'marker');
                m.setAttribute('id', 'traj-arrow-' + k);
                m.setAttribute('viewBox', '0 0 10 10');
                m.setAttribute('refX', '9'); m.setAttribute('refY', '5');
                m.setAttribute('markerUnits', 'userSpaceOnUse'); m.setAttribute('markerWidth', '7'); m.setAttribute('markerHeight', '7');
                m.setAttribute('orient', 'auto-start-reverse');
                var tri = document.createElementNS(svgNS, 'path');
                tri.setAttribute('d', 'M0,0 L10,5 L0,10 z');
                tri.setAttribute('fill', ARROW[k]);
                m.appendChild(tri); defs.appendChild(m);
            });
            svg.appendChild(defs);
            [['.traj-col-field', 0], ['.traj-col-done', 3], ['.traj-col-gap', 6], ['.traj-col-plan', 7]].forEach(function (cl) {
                var lab = trajStage.querySelector(cl[0]);
                if (lab && lab.style) lab.style.left = Math.round(box(tNodes[cl[1]]).l) + 'px';
            });
            paths = EDGES.map(function (e) {
                var A = box(tNodes[e[0]]), B = box(tNodes[e[1]]);
                var p = document.createElementNS(svgNS, 'path');
                var d, gap = 4;
                if (Math.abs(A.cx - B.cx) < 24) {
                    // same column
                    var down = B.cy > A.cy;
                    var adjacent = down ? (B.t - A.b) < 40 : (A.t - B.b) < 40;
                    if (adjacent) {
                        var y1 = down ? A.b + gap : A.t - gap, y2 = down ? B.t - gap : B.b + gap;
                        d = 'M' + A.cx + ' ' + y1 + ' L' + B.cx + ' ' + y2;
                    } else {
                        var bx = Math.min(A.l, B.l) - 22;
                        d = 'M' + (A.l - gap) + ' ' + A.cy + ' C' + bx + ' ' + A.cy + ' ' + bx + ' ' + B.cy + ' ' + (B.l - gap) + ' ' + B.cy;
                    }
                } else if (Math.abs(B.cx - A.cx) > 1.6 * (A.r - A.l + 40)) {
                    // spans more than one column: run along the bottom channel so it never passes behind other cards
                    var listBox = trajStage.querySelector('.traj-list').getBoundingClientRect();
                    var yb = listBox.bottom - s0.top + 14;
                    var ra = B.cx > A.cx, xa = ra ? A.r + gap : A.l - gap, xb = ra ? B.l - gap : B.r + gap, k = ra ? 18 : -18;
                    d = 'M' + xa + ' ' + A.cy + ' C' + (xa + k) + ' ' + A.cy + ' ' + (xa + k) + ' ' + yb + ' ' + (xa + 2 * k) + ' ' + yb +
                        ' L' + (xb - 2 * k) + ' ' + yb + ' C' + (xb - k) + ' ' + yb + ' ' + (xb - k) + ' ' + B.cy + ' ' + xb + ' ' + B.cy;
                } else {
                    var right = B.cx > A.cx;
                    var x1 = right ? A.r + gap : A.l - gap, x2 = right ? B.l - gap : B.r + gap;
                    var mx = (x1 + x2) / 2;
                    d = 'M' + x1 + ' ' + A.cy + ' C' + mx + ' ' + A.cy + ' ' + mx + ' ' + B.cy + ' ' + x2 + ' ' + B.cy;
                }
                p.setAttribute('d', d);
                p.setAttribute('class', 'traj-path traj-path-' + e[2]);
                p.setAttribute('marker-end', 'url(#traj-arrow-' + e[2] + ')');
                svg.appendChild(p);
                return { el: p, kind: e[2], from: e[0], to: e[1], len: p.getTotalLength ? p.getTotalLength() : 0 };
            });
            // travelling sparks
            if (!reduced) paths.forEach(function (pp, k) {
                var c = document.createElementNS(svgNS, 'circle');
                c.setAttribute('r', pp.kind === 'plan' ? 3 : 3.5);
                c.setAttribute('class', 'traj-spark traj-spark-' + pp.kind);
                svg.appendChild(c);
                pp.spark = c; pp.off = k * 0.17;
            });
            if (current >= 0) lightPaths(current);
        };
        var t0 = 0, sparkRaf = 0;
        var animate = function (ts) {
            t0 = ts;
            paths.forEach(function (pp) {
                if (!pp.spark || !pp.len) return;
                var u = ((ts / 3200) + pp.off) % 1;
                var pt = pp.el.getPointAtLength(u * pp.len);
                pp.spark.setAttribute('cx', pt.x); pp.spark.setAttribute('cy', pt.y);
                pp.spark.setAttribute('opacity', (Math.sin(u * Math.PI)).toFixed(2));
            });
            sparkRaf = requestAnimationFrame(animate);
        };
        var lightPaths = function (i) { trajStage.classList.toggle('has-active', i >= 0); paths.forEach(function (pp) { pp.el.classList.toggle('is-lit', pp.to === i || pp.from === i); }); };
        var show = function (i) {
            if (i === current) return;
            current = i;
            tNodes.forEach(function (li, k) {
                var on = k === i;
                li.classList.toggle('is-active', on);
                li.querySelector('.traj-btn').setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            lightPaths(i);
            var tpl = tNodes[i].querySelector('.traj-tpl');
            if (detail && tpl) {
                detail.innerHTML = '';
                detail.appendChild(tpl.content.cloneNode(true));
                if (!reduced) { detail.classList.remove('view-enter'); void detail.offsetWidth; detail.classList.add('view-enter'); }
            }
        };
        tNodes.forEach(function (li, k) {
            var btn = li.querySelector('.traj-btn');
            btn.addEventListener('click', function () { userTouched = true; clearInterval(autoTimer); show(k); });
            btn.addEventListener('mouseenter', function () { if (window.matchMedia('(hover: hover)').matches) { userTouched = true; clearInterval(autoTimer); show(k); } });
        });

        drawLines();
        show(0);
        if (!reduced) {
            sparkRaf = requestAnimationFrame(animate);
            autoTimer = setInterval(function () { if (!userTouched && !document.hidden) show(ORDER[(ORDER.indexOf(current) + 1) % ORDER.length]); }, 4800);
        }
        if ('ResizeObserver' in window) new ResizeObserver(function () { drawLines(); }).observe(trajStage);
        window.addEventListener('load', drawLines);
        window.addEventListener('resize', drawLines);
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
