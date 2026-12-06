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

  /* ---------- Demo player ----------
     Each [data-at] element appears that many ms into the demo. Optional per
     element: data-off (hide again), data-status (new header text). The demo
     root sets data-loop (length) and, for calls, data-end (hang up). */
  function makePlayer(demo, onDone) {
    var items = demo.querySelectorAll('[data-at]');
    var statusEl = demo.querySelector('.cd-status');
    var timeEl = demo.querySelector('.cd-time');
    var callEnd = +demo.getAttribute('data-end') || 0;
    var loop = +demo.getAttribute('data-loop') || 14600;
    var label = function (k, fallback) { return (statusEl && statusEl.getAttribute('data-' + k)) || fallback; };
    var timers = [], clock = null, secs = 0;
    var later = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
    var setStatus = function (t) { if (statusEl && t) statusEl.textContent = t; };
    var api = { loop: loop, playing: false };
    api.stop = function () { timers.forEach(clearTimeout); timers = []; clearInterval(clock); api.playing = false; };
    api.reset = function () {
      api.stop();
      Array.prototype.forEach.call(items, function (el) { el.classList.remove('show'); });
      setStatus(label('start', 'Incoming call'));
      if (timeEl) timeEl.textContent = '0:00';
      secs = 0;
      demo.classList.remove('live', 'fading', 'ended', 'phase-b');
    };
    api.play = function () {
      api.reset(); api.playing = true;
      later(700, function () {
        demo.classList.add('live');
        if (timeEl) {
          setStatus(label('run', 'On call'));
          clock = setInterval(function () { secs++; timeEl.textContent = Math.floor(secs / 60) + ':' + ('0' + secs % 60).slice(-2); }, 1000);
        }
      });
      Array.prototype.forEach.call(items, function (el) {
        later(+el.getAttribute('data-at'), function () {
          el.classList.add('show');
          if (el.hasAttribute('data-status')) setStatus(el.getAttribute('data-status'));
          if (el.classList.contains('cd-pane-b')) demo.classList.add('phase-b');
        });
        if (el.hasAttribute('data-off')) later(+el.getAttribute('data-off'), function () { el.classList.remove('show'); });
      });
      if (callEnd) later(callEnd, function () {
        clearInterval(clock); demo.classList.remove('live'); demo.classList.add('ended');
        if (!demo.querySelector('.cd-pane-b.show')) setStatus(label('done', 'Call ended'));
      });
      later(loop - 600, function () { demo.classList.add('fading'); });
      later(loop, function () { api.playing = false; if (onDone) onDone(); });
    };
    return api;
  }

  /* ---------- Hero demo: loops while on screen ---------- */
  document.querySelectorAll('.call-demo:not(.sc-demo)').forEach(function (demo) {
    var visible = false;
    var player = makePlayer(demo, function () { if (visible && !document.hidden) player.play(); });
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) { if (!player.playing) player.play(); } else player.reset();
    }, { threshold: 0.25 }).observe(demo);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) player.reset(); else if (visible) player.play();
    });
  });

  /* ---------- Window reveals ("See it in action", "How it works") ----------
     You look through a narrow window between the words; scrolling opens it until
     the dark band behind fills the screen. If the band holds process steps, the
     last stretch of the pinned scroll fills them in one by one. */
  var bigScreen = window.matchMedia('(min-height: 560px)'); // any screen tall enough, phones included
  document.querySelectorAll('.sc-reveal').forEach(function (reveal) {
    var pin = reveal.querySelector('.sc-pin');
    var steps = reveal.querySelectorAll('.steps .step');
    var openShare = steps.length ? 0.62 : 0.8; // part of the pinned scroll spent opening the window
    var target = 0, shown = 0, gliding = false, last = 0;
    var measure = function () {
      var r = reveal.getBoundingClientRect();
      target = Math.max(0, Math.min(1, (68 - r.top) / (r.height - pin.clientHeight)));
    };
    var paint = function (q) {
      var p = Math.min(1, q / openShare);
      var vw = pin.clientWidth, ph = pin.clientHeight;
      var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; // ease in-out
      var fs = parseFloat(getComputedStyle(pin.querySelector('.sc-title')).fontSize);
      var w0 = fs * 1.5, h0 = fs * 2.3;
      var w = w0 + (vw - w0) * e, h = h0 + (ph - h0) * e;
      pin.style.setProperty('--p', p.toFixed(3));
      pin.style.setProperty('--ix', ((vw - w) / 2).toFixed(1) + 'px');
      pin.style.setProperty('--iy', ((ph - h) / 2).toFixed(1) + 'px');
      pin.style.setProperty('--wr', (16 * (1 - e)).toFixed(1) + 'px');
      pin.style.setProperty('--sc', (0.82 + 0.18 * e).toFixed(3));
      if (steps.length) {
        var f = Math.max(0, Math.min(1, (q - openShare) / ((1 - openShare) * 0.85)));
        Array.prototype.forEach.call(steps, function (st, i) {
          var v = Math.max(0, Math.min(1, f * steps.length - i));
          st.style.setProperty('--fill', v.toFixed(3));
          st.classList.toggle('done', v >= 1);
        });
      }
    };
    var glide = function (now) {
      var dt = last ? Math.min(64, now - last) : 16;
      last = now;
      var diff = target - shown;
      if (Math.abs(diff) < 0.001) { shown = target; paint(shown); gliding = false; last = 0; return; }
      shown += diff * (1 - Math.exp(-dt / 130)); // glides instead of jumping; same feel at 60 or 120 Hz
      paint(shown);
      requestAnimationFrame(glide);
    };
    var onScroll = function () {
      if (!bigScreen.matches) return;
      measure();
      if (!gliding) { gliding = true; last = 0; requestAnimationFrame(glide); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { if (bigScreen.matches) { measure(); shown = target; paint(shown); } });
    if (bigScreen.matches) { measure(); shown = target; paint(shown); }
  });

  /* ---------- Showcase: cylinder carousel ---------- */
  var band = document.querySelector('.showcase .sc-band');
  if (band) (function () {
    var stage = band.querySelector('.sc-stage');
    var ring = band.querySelector('.sc-ring');
    var originals = Array.prototype.slice.call(ring.querySelectorAll('.sc-face'));
    var services = originals.length;
    // fill the cylinder with a second copy of every card so the curve stays gentle
    originals.forEach(function (f) { var c = f.cloneNode(true); c.setAttribute('data-clone', ''); ring.appendChild(c); });
    var faces = Array.prototype.slice.call(ring.querySelectorAll('.sc-face'));
    var tabsEl = band.querySelector('.sc-tabs');
    var n = faces.length, step = 360 / n;
    var current = 0, rot = 0, radius = 0, userPicked = false, inView = false;
    var more = document.createElement('a');
    more.className = 'sc-more';
    stage.insertAdjacentElement('afterend', more);

    var tabs = originals.map(function (f, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sc-tab'; b.setAttribute('role', 'tab');
      b.innerHTML = '<span></span><i class="bar"></i>';
      b.firstChild.textContent = f.getAttribute('data-name');
      b.addEventListener('click', function () { pickService(i); });
      tabsEl.appendChild(b);
      return b;
    });

    var players = faces.map(function (f, i) {
      return makePlayer(f.querySelector('.sc-demo'), function () {
        if (!inView || document.hidden) return;
        if (userPicked) start(); else go(current + 1);
      });
    });

    var layout = function () {
      var fw = Math.min(380, Math.round(window.innerWidth * 0.8));
      ring.style.setProperty('--fw', fw + 'px');
      radius = Math.round(fw / 2 / Math.tan(Math.PI / n)) + (window.innerWidth < 821 ? 30 : 70);
      faces.forEach(function (f, i) { f.style.transform = 'rotateY(' + (i * step) + 'deg) translateZ(' + radius + 'px)'; });
      place();
    };
    var place = function () {
      ring.style.transform = 'translateZ(' + (-radius) + 'px) rotateX(-4deg) rotateY(' + rot + 'deg)';
    };
    var bar = function () {
      var sv = current % services;
      tabs.forEach(function (t, i) {
        var b = t.querySelector('.bar');
        b.classList.remove('run');
        t.setAttribute('aria-selected', i === sv ? 'true' : 'false');
        t.tabIndex = i === sv ? 0 : -1;
      });
      if (tabsEl.scrollWidth > tabsEl.clientWidth) tabsEl.scrollTo({ left: tabs[sv].offsetLeft - 24, behavior: 'smooth' });
      var b2 = tabs[sv].querySelector('.bar');
      tabs[sv].style.setProperty('--dur', players[current].loop + 'ms');
      void b2.offsetWidth;
      if (inView) b2.classList.add('run');
    };
    var start = function () {
      players.forEach(function (p, i) { if (i !== current) p.reset(); });
      bar();
      if (inView && !document.hidden) setTimeout(function () { players[current].play(); bar(); }, 450);
    };
    var go = function (j) {
      j = ((j % n) + n) % n;
      var d = j - current;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      rot -= d * step;
      current = j;
      faces.forEach(function (f, i) { f.classList.toggle('is-active', i === current); f.setAttribute('aria-hidden', i === current ? 'false' : 'true'); });
      more.href = faces[current].getAttribute('data-href');
      more.textContent = 'Explore ' + faces[current].getAttribute('data-name') + ' →';
      place();
      start();
    };
    var pick = function (j) { userPicked = true; go(j); };
    // jump to the nearest card showing that service
    var pickService = function (sv) {
      var best = null;
      for (var k = 0; k < n; k++) {
        if (k % services !== sv) continue;
        var d = k - current; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
        if (best === null || Math.abs(d) < Math.abs(best)) best = d;
      }
      pick(current + best);
    };

    faces.forEach(function (f, i) { f.addEventListener('click', function () { if (i !== current) pick(i); }); });
    band.querySelector('.sc-arrow.prev').addEventListener('click', function () { pick(current - 1); });
    band.querySelector('.sc-arrow.next').addEventListener('click', function () { pick(current + 1); });
    tabsEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault(); pick(current + (e.key === 'ArrowRight' ? 1 : -1)); tabs[current % services].focus();
      }
    });
    // swipe
    var sx = null, sy = null;
    stage.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) pick(current + (dx < 0 ? 1 : -1));
      sx = null;
    });

    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) start(); else players.forEach(function (p) { p.reset(); });
    }, { threshold: 0.35 }).observe(stage);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) players.forEach(function (p) { p.reset(); }); else if (inView) start();
    });
    var lw = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== lw) { lw = window.innerWidth; layout(); } });

    layout();
    go(0);
  })();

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
  var stepLists = Array.prototype.filter.call(document.querySelectorAll('.steps'), function (l) { return !l.closest('.sc-pin'); });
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
