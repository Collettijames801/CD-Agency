/* CD Automate motion layer. Pairs with motion.css. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var root = document.documentElement;
  root.classList.add('motion');

  /* ---------- Logo: plays on every page load, and again on hover ---------- */
  var logoSvg = document.querySelector('nav .logo svg, .logo svg');
  if (logoSvg) {
    var shapes = logoSvg.querySelectorAll('path, rect');
    if (shapes.length === 5) {
      var lockup = logoSvg.parentElement;
      var d = shapes[0], gap = shapes[1], c = shapes[2], lockRect = shapes[3], lockStem = shapes[4];
      d.classList.add('lk-d');
      c.classList.add('lk-c');
      gap.classList.add('lk-gap', 'lk-mask');
      lockRect.classList.add('lk-lock', 'lk-mask');
      lockStem.classList.add('lk-lock', 'lk-mask');
      var busy = false;
      var playLogo = function () {
        if (busy) return;
        busy = true;
        [d, c].forEach(function (p) {
          var len = Math.ceil(p.getTotalLength()) + 2;
          p.style.strokeDasharray = len + ' ' + len;
          p.style.strokeDashoffset = len;
        });
        logoSvg.classList.add('logo-anim');
        void logoSvg.getBoundingClientRect(); // restart cleanly
        logoSvg.classList.add('play');
        lockup.classList.add('lockup-play');
        // the finished frame matches the normal logo, so this swap is invisible
        setTimeout(function () {
          logoSvg.classList.remove('logo-anim', 'play');
          lockup.classList.remove('lockup-play');
          [d, c].forEach(function (p) { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; });
          busy = false;
        }, 2300);
      };
      requestAnimationFrame(playLogo); // every page load
      if (window.matchMedia('(hover: hover)').matches) lockup.addEventListener('mouseenter', playLogo);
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

  /* ---------- Services cards: small connectors link each card to the next ---------- */
  var linkGrids = [];
  document.querySelectorAll('.grid').forEach(function (grid) {
    var cards = Array.prototype.filter.call(grid.children, function (c) { return c.classList.contains('card'); });
    if (cards.length < 2) return;
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'card-links');
    svg.setAttribute('aria-hidden', 'true');
    grid.appendChild(svg);
    var state = { grid: grid, cards: cards, svg: svg, links: [] };
    linkGrids.push(state);

    var canHover = window.matchMedia('(hover: hover)').matches;
    cards.forEach(function (card, i) {
      if (!canHover) return;
      card.addEventListener('mouseenter', function () {
        state.links.forEach(function (l) { if (l.a === i || l.b === i) l.g.classList.add('hot'); });
      });
      card.addEventListener('mouseleave', function () {
        state.links.forEach(function (l) { l.g.classList.remove('hot'); });
      });
    });
  });

  function layoutLinks(state, instant) {
    var NS = 'http://www.w3.org/2000/svg';
    // offsets ignore the reveal transform, so positions match the settled layout
    var box = function (el) { return { left: el.offsetLeft, top: el.offsetTop, right: el.offsetLeft + el.offsetWidth, bottom: el.offsetTop + el.offsetHeight }; };
    var g0 = { left: 0, top: 0 };
    var svg = state.svg;
    svg.setAttribute('width', state.grid.offsetWidth);
    svg.setAttribute('height', state.grid.offsetHeight);
    svg.innerHTML = '';
    state.links = [];
    for (var i = 0; i < state.cards.length - 1; i++) {
      var a = box(state.cards[i]);
      var b = box(state.cards[i + 1]);
      var x1, y1, x2, y2;
      if (Math.abs(a.top - b.top) < 4) {            // same row: link across the gap
        y1 = y2 = a.top - g0.top + 51;
        x1 = a.right - g0.left; x2 = b.left - g0.left;
      } else if (Math.abs(a.left - b.left) < 4) {   // stacked (phones): link down the gap
        x1 = x2 = a.left - g0.left + 51;
        y1 = a.bottom - g0.top; y2 = b.top - g0.top;
      } else continue;                               // end of a row: no link
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'lk');
      var line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', x1); line.setAttribute('y1', y1);
      line.setAttribute('x2', x2); line.setAttribute('y2', y2);
      var len = Math.hypot(x2 - x1, y2 - y1);
      line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
      g.appendChild(line);
      [[x1, y1], [x2, y2]].forEach(function (p) {
        var c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); c.setAttribute('r', 4);
        g.appendChild(c);
      });
      svg.appendChild(g);
      state.links.push({ g: g, a: i, b: i + 1 });
    }
    if (instant) svg.classList.add('instant');
    refreshLinks(state);
    if (instant) requestAnimationFrame(function () { svg.classList.remove('instant'); });
  }

  function refreshLinks(state) {
    state.links.forEach(function (l) {
      if (state.cards[l.a].classList.contains('in') && state.cards[l.b].classList.contains('in')) l.g.classList.add('on');
    });
  }

  linkGrids.forEach(function (s) { layoutLinks(s, false); });
  // Phones fire "resize" every time the address bar slides in or out while scrolling.
  // Only rebuild the connectors when the width really changes.
  var rt, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(function () { linkGrids.forEach(function (s) { layoutLinks(s, true); }); }, 150);
  });

  /* "Learn more ->" arrows nudge on hover */
  document.querySelectorAll('.card .price a').forEach(function (a) {
    a.innerHTML = a.innerHTML.replace(/(&rarr;|→)/, '<span class="arr">$1</span>');
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
        linkGrids.forEach(function (s) {
          var k = s.cards.indexOf(entry.target);
          if (k > -1) setTimeout(function () { refreshLinks(s); }, 420 + Math.min(k, 6) * 70);
        });
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  targets.forEach(function (el) { io.observe(el); });

  /* ---------- FAQ: answers slide open and closed ---------- */
  document.querySelectorAll('.faq details').forEach(function (det) {
    var summary = det.querySelector('summary');
    if (!summary || !det.animate) return;
    var anim = null;
    var finish = function (open) {
      det.open = open;
      det.classList.remove('closing');
      det.style.height = det.style.overflow = '';
      anim = null;
    };
    summary.addEventListener('click', function (e) {
      e.preventDefault();
      if (anim) anim.cancel();
      var start = det.offsetHeight;
      det.style.overflow = 'hidden';
      if (!det.open || det.classList.contains('closing')) {
        det.classList.remove('closing');
        det.style.height = start + 'px';
        det.open = true;
        det.style.height = '';
        var end = det.offsetHeight;
        anim = det.animate({ height: [start + 'px', end + 'px'] }, { duration: 320, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' });
        anim.onfinish = function () { finish(true); };
      } else {
        det.classList.add('closing');
        var endC = summary.offsetHeight;
        anim = det.animate({ height: [start + 'px', endC + 'px'] }, { duration: 260, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
        anim.onfinish = function () { finish(false); };
      }
      anim.oncancel = function () { det.style.height = ''; };
    });
  });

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
    update();
  }
})();
