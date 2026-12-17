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
    const onScroll = () => {
        if (!photo) return;
        const vh = window.innerHeight;
        const r = photo.getBoundingClientRect();
        const p = Math.min(Math.max((vh - r.top) / (vh * 0.9), 0), 1);
        photo.style.setProperty('--inset', ((1 - p) * 8).toFixed(2) + '%');
        photo.style.setProperty('--shift', (-p * 10).toFixed(2) + '%');
    };
    if (!reduce) {
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; }
        }, { passive: true });
        onScroll();
    }

    /* ----- Reveal on scroll, staggered within a group ----- */
    const revealEls = [...document.querySelectorAll('[data-reveal]')];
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
