/* CD Automate motion layer. Pairs with motion.css. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var root = document.documentElement;
  root.classList.add('motion');

  /* ---------- Logo: plays once per visit ---------- */
  var logoSvg = document.querySelector('nav .logo svg, .logo svg');
  var played = false;
  try { played = sessionStorage.getItem('cdLogoPlayed') === '1'; } catch (e) {}
  if (logoSvg && !played) {
    var shapes = logoSvg.querySelectorAll('path, rect');
    if (shapes.length === 5) {
      var d = shapes[0], gap = shapes[1], c = shapes[2], lockRect = shapes[3], lockStem = shapes[4];
      d.classList.add('lk-d');
      c.classList.add('lk-c');
      gap.classList.add('lk-gap', 'lk-mask');
      lockRect.classList.add('lk-lock', 'lk-mask');
      lockStem.classList.add('lk-lock', 'lk-mask');
      [d, c].forEach(function (p) {
        var len = Math.ceil(p.getTotalLength()) + 2;
        p.style.strokeDasharray = len + ' ' + len;
        p.style.strokeDashoffset = len;
      });
      logoSvg.classList.add('logo-anim');
      requestAnimationFrame(function () { logoSvg.classList.add('play'); });
      try { sessionStorage.setItem('cdLogoPlayed', '1'); } catch (e) {}
    }
  }

  /* ---------- Hero intro ---------- */
  var hero = document.querySelector('.hero');
  if (hero) requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add('in'); }); });

  /* ---------- Reveal on scroll ---------- */
  var groups = [
    '.section-head',
    '.grid > .card', '.grid2 > *',
    '.steps > .step',
    '.faq > details',
    '.policies > .policy',
    '.pricing', '.other', '.cta-box'
  ];
  var targets = [];
  groups.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el) {
      if (el.closest('.hero') || el.hasAttribute('data-reveal')) return;
      var siblings = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (s) { return s.matches(sel); }) : [el];
      var i = siblings.indexOf(el);
      el.setAttribute('data-reveal', '');
      el.style.setProperty('--i', Math.min(i < 0 ? 0 : i, 6));
      targets.push(el);
    });
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  targets.forEach(function (el) { io.observe(el); });

  /* ---------- Process timeline: fill tied to scroll position ---------- */
  var stepLists = document.querySelectorAll('.steps');
  if (stepLists.length) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight;
      stepLists.forEach(function (list) {
        var steps = list.querySelectorAll('.step');
        var n = steps.length;
        if (!n) return;
        var r = list.getBoundingClientRect();
        // 0 when the list's top hits 85% of the screen, 1 when its bottom reaches 55%
        var start = vh * 0.85, end = vh * 0.55;
        var p = (start - r.top) / ((start - end) + r.height);
        p = Math.max(0, Math.min(1, p));
        steps.forEach(function (s, i) {
          var f = Math.max(0, Math.min(1, p * n - i));
          s.style.setProperty('--fill', f.toFixed(3));
          s.classList.toggle('done', f >= 1);
        });
      });
    };
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }
})();
