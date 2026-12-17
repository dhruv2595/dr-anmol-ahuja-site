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
    const photo = document.querySelector('[data-grow]');
    const rise = document.querySelector('[data-rise]');
    const bends = [...document.querySelectorAll('.u')];
    const floater = document.querySelector('[data-float]');
    const root = document.documentElement;
    const heroInner = document.querySelector('.hero-inner');
    const skewEl = document.querySelector('[data-skew]');
    let lastY = window.scrollY, skewTimer;
    const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
    const onScroll = () => {
        const vh = window.innerHeight;
        if (photo) {
            const r = photo.getBoundingClientRect();
            const p = clamp01((vh - r.top) / (vh * 0.9));
            photo.style.setProperty('--inset', ((1 - p) * 8).toFixed(2) + '%');
            photo.style.setProperty('--shift', (-p * 10).toFixed(2) + '%');
        }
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
        /* Visit photo: rises in from below and opens out to full width, image drifts slower than the page */
        if (rise) {
            const r = rise.getBoundingClientRect();
            const enter = clamp01((vh - r.top) / (vh * 0.85));
            const eased = 1 - Math.pow(1 - enter, 3);
            rise.style.setProperty('--rise', ((1 - eased) * 140).toFixed(1) + 'px');
            rise.style.setProperty('--clip', ((1 - eased) * 5).toFixed(2) + '%');
            const centre = (r.top + r.height / 2 - vh / 2) / vh;
            const drift = Math.min(Math.max(centre, -1), 1);
            rise.style.setProperty('--para', (drift * 9).toFixed(2) + '%');
            rise.style.setProperty('--zoom', (1 + (1 - eased) * 0.08).toFixed(3));
        }
    };
    if (!reduce) {
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; }
        }, { passive: true });
        onScroll();
    }

    /* ----- Symptoms row: edge buttons scroll by a page of cards ----- */
    document.querySelectorAll('[data-rail]').forEach((rail) => {
        const track = rail.querySelector('.rail-track');
        const prev = rail.querySelector('.rail-prev');
        const next = rail.querySelector('.rail-next');
        const sync = () => {
            prev.disabled = track.scrollLeft <= 4;
            next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
        };
        const page = (dir) => track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
        prev.addEventListener('click', () => page(-1));
        next.addEventListener('click', () => page(1));
        track.addEventListener('scroll', sync, { passive: true });
        window.addEventListener('resize', sync);
        sync();
    });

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
