// LSLOL — movimento do visual 2026 (página inicial). Tudo opcional: se falhar, a página continua igual.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;

  // topo mais transparente enquanto a página está no começo
  const top = () => body.classList.toggle('lz-top', scrollY < 40);
  addEventListener('scroll', top, { passive: true }); top();

  // brilho que acompanha o mouse nos cartões
  if (matchMedia('(pointer:fine)').matches) {
    document.addEventListener('pointermove', ev => {
      const c = ev.target.closest && ev.target.closest('.team-card,.champion-card,.regional-home-facts>div');
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
      c.style.setProperty('--my', (ev.clientY - r.top) + 'px');
    }, { passive: true });
  }
  if (calm || !('IntersectionObserver' in window)) return;

  // números do herói contam até o valor
  const countUp = el => {
    const m = el.textContent.match(/^(\D*)(\d+)(\D*)$/); if (!m) return;
    const [, pre, num, suf] = m, end = +num, t0 = performance.now(), dur = 1100;
    const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + Math.round(end * e) + suf; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const facts = document.querySelectorAll('.regional-home-facts strong');
  if (facts.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); countUp(e.target); } }), { threshold: .6 });
    facts.forEach(f => io.observe(f));
  }

  // seções entram suavemente ao rolar (só as que não têm animação própria); espera a página montar
  setTimeout(() => {
  const targets = document.querySelectorAll('.po-next,.agenda-grid,.partners-strip,.league-faq details,.regional-community-footer .social-chip');
  const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('sp-on'); ro.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  targets.forEach((t, i) => {
    if (t.getBoundingClientRect().top < innerHeight) return; // já visível: não esconde
    t.classList.add('sp-in'); t.style.transitionDelay = (t.matches('details,.social-chip') ? (i % 4) * 70 : 0) + 'ms'; ro.observe(t);
  });
  }, 1200);
})();
