(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Floating nav turns solid and sticks once the hero scrolls away.
  const mast = document.querySelector('header.mast');
  if (mast) {
    const onScroll = () => mast.classList.toggle('scrolled', scrollY > 140);
    addEventListener('scroll', onScroll, {passive: true});
    onScroll();
  }

  // Cursor spotlight on bento cards.
  document.querySelectorAll('.bcard').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  if (reduced || !('IntersectionObserver' in window)) return;

  // Staggered reveal for new sections.
  const targets = document.querySelectorAll('.metric, .bcard, .bento .secHead, .ctacard, .supply .list details');
  const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    reveal.unobserve(entry.target);
  }), {rootMargin: '0px 0px -6% 0px'});
  targets.forEach(el => {
    const siblings = [...el.parentElement.children];
    el.style.transitionDelay = Math.min(siblings.indexOf(el), 5) * 70 + 'ms';
    el.classList.add('reveal');
    reveal.observe(el);
  });

  // Count-up for metrics.
  const counters = document.querySelectorAll('[data-count]');
  const count = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target, end = +el.dataset.count, start = performance.now();
    const tick = now => {
      const t = Math.min((now - start) / 1400, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    count.unobserve(el);
  }), {threshold: .6});
  counters.forEach(el => count.observe(el));
})();
