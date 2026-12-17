{
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ----- Mobile menu ----- */
    const menuButton = document.querySelector('.menu-toggle');
    const navigation = document.querySelector('#navigation');
    const compact = window.matchMedia('(max-width: 960px)');
    const setMenu = (open) => {
        menuButton.setAttribute('aria-expanded', String(open));
        navigation.hidden = compact.matches && !open;
    };
    const syncLayout = () => { menuButton.hidden = !compact.matches; setMenu(false); };
    menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
    navigation.addEventListener('click', (e) => { if (e.target.closest('a') && compact.matches) setMenu(false); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') { setMenu(false); menuButton.focus(); }
    });
    compact.addEventListener('change', syncLayout);
    syncLayout();

    /* ----- No lone last words: bind the last two words ----- */
    document.querySelectorAll('main p:not(.hero-sentence), main h2, main h3, main li, main dd span, main dd strong, summary, .site-footer p').forEach((el) => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let last = null;
        while (walker.nextNode()) { if (walker.currentNode.textContent.trim()) last = walker.currentNode; }
        if (!last) return;
        const txt = last.textContent.replace(/\s+$/, '');
        const i = txt.lastIndexOf(' ');
        if (i > 0) last.textContent = txt.slice(0, i) + '\u00A0' + txt.slice(i + 1) + last.textContent.slice(txt.length);
    });

    /* ----- Headings: wrap each word so it can rise into place ----- */
    if (!reduce) {
        document.querySelectorAll('main h2').forEach((h) => {
            let i = 0;
            const walk = (node) => {
                [...node.childNodes].forEach((n) => {
                    if (n.nodeType === 3) {
                        const frag = document.createDocumentFragment();
                        n.textContent.split(/( +)/).forEach((part) => {
                            if (!part) return;
                            if (/^ +$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
                            const w = document.createElement('span'); w.className = 'w';
                            const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
                            w.appendChild(inner); frag.appendChild(w);
                        });
                        n.replaceWith(frag);
                    } else if (n.nodeType === 1) walk(n);
                });
            };
            walk(h);
            h.classList.add('split');
            h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
        });
    }

    /* ----- Hero: keyword chips that change, one at a time ----- */
    const chips = [...document.querySelectorAll('[data-chip]')].map((el) => ({ el, items: [...el.querySelectorAll('.chip-item')], i: 0 }));
    const setChip = (chip, next) => {
        chip.items.forEach((item, k) => {
            if (k === next) { item.classList.remove('is-off'); item.classList.add('is-on'); }
            else if (item.classList.contains('is-on')) { item.classList.remove('is-on'); item.classList.add('is-off'); }
            else item.classList.remove('is-off');
        });
        chip.el.style.width = chip.items[next].offsetWidth + 'px';
        chip.i = next;
    };
    const sizeChips = () => chips.forEach((c) => { c.el.style.width = c.items[c.i].offsetWidth + 'px'; });
    chips.forEach((c) => setChip(c, 0));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeChips);
    window.addEventListener('resize', sizeChips);
    if (!reduce && chips.length) {
        let turn = 0;
        setInterval(() => {
            const c = chips[turn % chips.length];
            setChip(c, (c.i + 1) % c.items.length);
            turn++;
        }, 1500);
    }

    /* ----- Photo: opens up and drifts on scroll ----- */
    const parallax = [...document.querySelectorAll('[data-parallax]')];
    const bends = [...document.querySelectorAll('.u')];
    const floater = document.querySelector('[data-float]');
    const root = document.documentElement;
    const heroInner = document.querySelector('.hero-inner');
    const skewEl = document.querySelector('[data-skew]');
    let lastY = window.scrollY, skewTimer;
    const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
    const onScroll = () => {
        const vh = window.innerHeight;
        /* full-bleed photos: drift slower than the page and settle from a slight zoom */
        parallax.forEach((img) => {
            const r = img.parentElement.getBoundingClientRect();
            const centre = (r.top + r.height / 2 - vh / 2) / vh;
            img.style.setProperty('--para', (Math.min(Math.max(centre, -1), 1) * 8).toFixed(2) + '%');
            img.style.setProperty('--zoom', (1 + Math.min(Math.abs(centre), 1) * 0.08).toFixed(3));
        });
        /* reading progress */
        const max = root.scrollHeight - vh;
        root.style.setProperty('--progress', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
        /* hero eases back and fades as it leaves */
        if (heroInner) {
            const h = clamp01(window.scrollY / (vh * 0.8));
            heroInner.style.setProperty('--hero-y', (h * 90).toFixed(1) + 'px');
            heroInner.style.setProperty('--hero-s', (1 - h * 0.06).toFixed(3));
            heroInner.style.setProperty('--hero-o', (1 - h * 0.85).toFixed(3));
        }
        /* marquee leans with scroll speed, then settles */
        if (skewEl) {
            const v = window.scrollY - lastY;
            skewEl.style.setProperty('--skew', Math.max(Math.min(v * -0.25, 8), -8).toFixed(2) + 'deg');
            clearTimeout(skewTimer);
            skewTimer = setTimeout(() => skewEl.style.setProperty('--skew', '0deg'), 120);
        }
        lastY = window.scrollY;
        /* U joins: the bowl deepens as a section's bottom edge rises up the screen */
        bends.forEach((el) => {
            const b = el.getBoundingClientRect().bottom;
            el.style.setProperty('--bend', (0.45 + 0.55 * clamp01((vh - b) / (vh * 0.5))).toFixed(3));
        });
        /* Doctor cut-out floats up a little slower than the page */
        if (floater) {
            const r = floater.getBoundingClientRect();
            const centre = (r.top + r.height / 2 - vh / 2) / vh;
            floater.style.setProperty('--float', (Math.min(Math.max(centre, -1), 1) * 40).toFixed(1) + 'px');
        }
    };
    if (!reduce) {
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; }
        }, { passive: true });
        onScroll();
    }

    /* ----- Symptoms row: endless loop, centre card is big, buttons move one card, autoplay ----- */
    document.querySelectorAll('[data-rail]').forEach((rail) => {
        const track = rail.querySelector('.rail-track');
        const originals = [...track.children];
        const n = originals.length;
        /* a copy of the set on each side lets the row wrap around without a visible jump */
        const copy = () => originals.map((c) => {
            const k = c.cloneNode(true);
            k.removeAttribute('data-reveal');
            k.setAttribute('aria-hidden', 'true');
            k.inert = true;
            return k;
        });
        track.prepend(...copy());
        track.append(...copy());
        const cards = [...track.children];
        const prev = rail.querySelector('.rail-prev');
        const next = rail.querySelector('.rail-next');
        prev.disabled = false;
        const gap = () => parseFloat(getComputedStyle(track).columnGap) || 16;
        const step = () => cards[0].offsetWidth + gap();
        const centreOn = (i, smooth) => {
            const c = cards[i];
            track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2, behavior: smooth && !reduce ? 'smooth' : 'auto' });
        };
        const current = () => {
            const mid = track.scrollLeft + track.clientWidth / 2;
            let best = 0, bestD = Infinity;
            cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bestD) { bestD = d; best = i; } });
            return best;
        };
        const focus = () => {
            const tr = track.getBoundingClientRect();
            const mid = tr.left + tr.width / 2;
            cards.forEach((c) => {
                const r = c.getBoundingClientRect();
                const d = Math.min(Math.abs(r.left + r.width / 2 - mid) / step(), 1.5);
                c.style.setProperty('--s', (1 - 0.14 * Math.min(d, 1)).toFixed(3));
                c.style.setProperty('--o', (1 - 0.4 * Math.min(d, 1)).toFixed(3));
                c.classList.toggle('is-center', d < 0.5);
            });
        };
        /* once scrolling settles in a copy, jump to the same card in the middle set */
        const wrap = () => {
            const i = current();
            if (i < n || i >= 2 * n) centreOn(i < n ? i + n : i - n, false);
        };
        let raf = 0, settle = 0;
        track.addEventListener('scroll', () => {
            cancelAnimationFrame(raf); raf = requestAnimationFrame(focus);
            clearTimeout(settle); settle = setTimeout(wrap, 140);
        }, { passive: true });
        const move = (dir) => centreOn(Math.max(0, Math.min(current() + dir, cards.length - 1)), true);
        prev.addEventListener('click', () => move(-1));
        next.addEventListener('click', () => move(1));
        window.addEventListener('resize', () => { centreOn(n + 1, false); focus(); });
        centreOn(n + 1, false);
        focus();

        if (!reduce) {
            let paused = false, visible = false;
            ['mouseenter', 'focusin', 'touchstart'].forEach((e) => rail.addEventListener(e, () => { paused = true; }, { passive: true }));
            ['mouseleave', 'focusout', 'touchend'].forEach((e) => rail.addEventListener(e, () => { paused = false; }, { passive: true }));
            new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.4 }).observe(track);
            setInterval(() => { if (!paused && visible && !document.hidden) move(1); }, 3200);
        }
    });

    /* ----- WhatsApp floater: slides in once the hero is behind you ----- */
    const wa = document.querySelector('.wa-float');
    if (wa) {
        const hero = document.querySelector('.hero');
        if (reduce || !hero || !('IntersectionObserver' in window)) wa.classList.add('is-shown');
        else new IntersectionObserver(([en]) => wa.classList.toggle('is-shown', !en.isIntersecting), { threshold: 0.35 }).observe(hero);
    }

    /* ----- Reveal on scroll, staggered within a group ----- */
    const revealEls = [...document.querySelectorAll('[data-reveal], .split')];
    if (reduce || !('IntersectionObserver' in window)) {
        revealEls.forEach((el) => el.classList.add('in'));
    } else {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                const group = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
                el.style.transitionDelay = (Math.max(group.indexOf(el), 0) * 80) + 'ms';
                el.classList.add('in');
                io.unobserve(el);
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
        revealEls.forEach((el) => io.observe(el));
    }
}
