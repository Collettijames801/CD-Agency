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

  /* ---------- Hero headline: the last phrase rotates through what we handle ---------- */
  var rot = document.querySelector('.hero h1 .rot');
  if (rot) (function () {
    var words = ['booked work.', 'answered calls.', 'closed orders.', '5-star reviews.'], k = 0;
    var rw = rot.querySelector('.rw') || rot;
    var size = function () {
      var w = 0, keep = rw.textContent;
      words.forEach(function (t) { rw.textContent = t; w = Math.max(w, rw.getBoundingClientRect().width); });
      rw.textContent = keep; rot.style.minWidth = Math.ceil(w) + 'px';
    };
    size();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    setInterval(function () {
      if (document.hidden) return;
      rot.classList.add('out');
      setTimeout(function () {
        k = (k + 1) % words.length;
        rw.textContent = words[k];
        rot.classList.remove('out'); rot.classList.add('in0');
        void rot.offsetWidth;
        rot.classList.remove('in0');
      }, 360);
    }, 3000);
  })();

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
    // first visible step (not a typing dot, not a typed reply) shows from the start
    var first = Array.prototype.slice.call(items).filter(function (el) {
      return !el.classList.contains('cd-typing') && !el.classList.contains('ai') && !el.hasAttribute('data-off');
    }).sort(function (a, b) { return a.getAttribute('data-at') - b.getAttribute('data-at'); })[0];
    if (first && +first.getAttribute('data-at') > 2500) first = null;
    // green (business side) messages type out word by word, like a chat reply
    var typed = Array.prototype.map.call(demo.querySelectorAll('.cd-msg.ai[data-at]'), function (msg) {
      var who = msg.querySelector('.who');
      var text = '';
      Array.prototype.slice.call(msg.childNodes).forEach(function (n) {
        if (n !== who) { text += n.textContent; msg.removeChild(n); }
      });
      var out = document.createElement('span');
      out.className = 'typed';
      out.textContent = text.trim();
      msg.appendChild(out);
      return { msg: msg, out: out, words: text.trim().split(/\s+/) };
    });
    var typeOut = function (t) {
      var i = 0;
      t.out.textContent = '';
      var step = function () {
        i++;
        t.out.textContent = t.words.slice(0, i).join(' ');
        if (i < t.words.length) timers.push(setTimeout(step, 55));
      };
      step();
    };
    api.stop = function () { timers.forEach(clearTimeout); timers = []; clearInterval(clock); api.playing = false; };
    api.reset = function () {
      api.stop();
      Array.prototype.forEach.call(items, function (el) { el.classList.remove('show'); });
      if (first) first.classList.add('show');
      typed.forEach(function (t) { t.out.textContent = t.words.join(' '); });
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
          typed.forEach(function (t) { if (t.msg === el) typeOut(t); });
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
      // the window starts on the title (near the top) and drifts to the centre as it opens
      var tEl = pin.querySelector('.sc-title');
      var cy0 = tEl.offsetTop + tEl.offsetHeight / 2, cy = cy0 + (ph / 2 - cy0) * e;
      pin.style.setProperty('--it', Math.max(0, cy - h / 2).toFixed(1) + 'px');
      pin.style.setProperty('--ib', Math.max(0, ph - cy - h / 2).toFixed(1) + 'px');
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

  /* ---------- Homepage hero: faint dot network + n8n-style workflows ----------
     A web of faint dots fills the hero. On the open right side, three small
     workflows (boxes joined by curved links, like an n8n canvas) take turns
     running: a gold signal flows from box to box and each box lights up. */
  var net = document.querySelector('.hero-net');
  if (net && net.getContext) (function () {
    var mainCtx = net.getContext('2d'), ctx = mainCtx;
    // phones: the workflows get their own small, full-sharpness layer; the dot web is drawn once
    var flowCv = null, flowCtx = null, fdpr = 1, stripTop = 0, stripH = 0;
    var hero = net.parentElement;
    var hasPath = typeof Path2D === 'function';
    var ICON = {
      phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
      ai: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
      cal: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
      text: 'M4 5h16v11H8l-4 3z',
      mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
      list: 'M4 7h9M4 12h9M4 17h9M16 6.5l1.6 1.6L21 4.7M16 16.5l1.6 1.6 3.4-3.4',
      books: 'M6 4h12v16H6zM9 8h6M9 12h6M9 16h4',
      done: 'M5 12.5l4.5 4.5L19 7.5',
      star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z'
    };
    // workflows: boxes placed by fraction of the free area, links by index
    var FLOWS = [
      { boxes: [['Incoming call', 'phone', 0, .18], ['AI agent', 'ai', .36, .18], ['Calendar', 'cal', .74, .04], ['Text owner', 'text', .74, .32]],
        links: [[0, 1], [1, 2], [1, 3]] },
      { boxes: [['Order email', 'mail', .06, .55], ['Check items', 'list', .42, .55], ['Accounting app', 'books', .80, .55]],
        links: [[0, 1], [1, 2]] },
      { boxes: [['Job done', 'done', 0, .9], ['Review request', 'star', .38, .9], ['5-star review', 'star', .76, .82]],
        links: [[0, 1], [1, 2]] }
    ];
    var nodes = [], edges = [], dotPulses = [], W = 0, H = 0, dpr = 1;
    var boxes = [], links = [], flowPulses = [], box = 44, flowArea = null;
    var compact = false, activeFlow = 0, flowAlpha = [1, 1, 1], fireAt = 0;
    var still = false; // phones: has the still dot web been drawn yet
    var running = false, raf = 0, lastT = 0, nextDot = 0, nextFlow = 600, flowTurn = 0;
    var phone = window.matchMedia('(max-width: 820px)').matches;
    var heroDotPulses = false; // calm background: the workflows are the one moving thing here

    var build = function () {
      // phones draw at a lower resolution (the lines are faint, so it looks the same)
      still = false;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = hero.clientWidth; H = hero.clientHeight;
      net.width = Math.round(W * dpr); net.height = Math.round(H * dpr);
      var gap = W < 700 ? 92 : 104;
      nodes = []; edges = [];
      for (var y = gap * 0.5; y < H + gap * 0.5; y += gap) {
        for (var x = gap * 0.5; x < W + gap * 0.5; x += gap) {
          nodes.push({ x: x + (Math.random() - .5) * gap * .7, y: y + (Math.random() - .5) * gap * .7,
                       a: Math.random() * 6.28, s: .25 + Math.random() * .35, r: 4 + Math.random() * 6, glow: 0, links: [] });
        }
      }
      nodes.forEach(function (n, i) {
        var near = nodes.map(function (m, j) { return { j: j, d: (m.x - n.x) * (m.x - n.x) + (m.y - n.y) * (m.y - n.y) }; })
          .filter(function (o) { return o.j !== i && o.d < gap * gap * 2.2; })
          .sort(function (a, b) { return a.d - b.d; }).slice(0, 2 + (i % 2));
        near.forEach(function (o) {
          var a = Math.min(i, o.j), b = Math.max(i, o.j);
          if (!edges.some(function (e) { return e[0] === a && e[1] === b; })) { edges.push([a, b]); nodes[a].links.push(b); nodes[b].links.push(a); }
        });
      });
      dotPulses = [];
      // place the workflows in the free space to the right of the text
      boxes = []; links = []; flowPulses = []; flowArea = null;
      var copy = hero.querySelector('.wrap');
      var textRight = 0;
      Array.prototype.forEach.call(copy.querySelectorAll('h1, p, .hero-ctas, .hero-spec, .hero-live'), function (el) {
        var r = el.getBoundingClientRect(), h = hero.getBoundingClientRect();
        // reserve the full width of the text, including the headline's longest rotating phrase
        var w = measureText(el);
        textRight = Math.max(textRight, r.left - h.left + w);
      });
      var left = textRight + 100, right = W - 40, top = 72, bottom = H - 50;
      var free = right - left;
      if (!hasPath) return;
      flowArea = null;
      compact = free < 300;
      var spanX, x0, yFor;
      if (compact) {
        // phones and narrow windows: one workflow at a time in the strip under the buttons
        // start the strip below the last thing in the hero copy (the status line, if there is one)
        var lastEl = hero.querySelector('.hero-live') || hero.querySelector('.hero-ctas');
        var hr = hero.getBoundingClientRect();
        top = lastEl.getBoundingClientRect().bottom - hr.top + 30;
        bottom = H - 34;
        if (bottom - top < 80) return;
        box = 36;
        left = 24; right = W - 24;
        spanX = right - left - box; x0 = left;
        yFor = function (f, v) {
          var ys = f.boxes.map(function (b) { return b[3]; }), lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
          var room = bottom - top - box - 18;
          return top + (hi > lo ? (v - lo) / (hi - lo) * room : room / 2);
        };
        activeFlow = 0; flowAlpha = [1, 0, 0];
      } else {
        box = free > 520 ? 52 : 44;
        spanX = Math.min(free - box - 40, 560); x0 = left + (free - box - spanX) / 2;
        yFor = function (f, v) { return top + v * (bottom - top - box); };
        flowAlpha = [1, 1, 1];
      }
      FLOWS.forEach(function (f, fi) {
        var start = boxes.length;
        f.boxes.forEach(function (bx) {
          boxes.push({ label: bx[0], icon: new Path2D(ICON[bx[1]]), x: x0 + bx[2] * spanX, y: yFor(f, bx[3]), lit: 0, flow: fi, out: [], gold: bx[0] === '5-star review' });
        });
        f.links.forEach(function (l) {
          links.push({ a: start + l[0], b: start + l[1] });
          boxes[start + l[0]].out.push(links.length - 1);
        });
        f.first = start;
      });
      var xs = boxes.map(function (b) { return b.x; }), ys = boxes.map(function (b) { return b.y; });
      var pad = compact ? 14 : 34;
      flowArea = { x: Math.min.apply(null, xs) - pad, y: Math.min.apply(null, ys) - pad,
                   x2: Math.max.apply(null, xs) + box + pad, y2: Math.max.apply(null, ys) + box + pad + (compact ? 8 : 0) };
      // the dot web runs straight through the workflow area; the boxes sit on top of it
      nodes.forEach(function (n) { n.hide = false; });
      if (phone) {
        if (!flowCv) {
          flowCv = document.createElement('canvas');
          flowCv.className = 'hero-net-flow';
          flowCv.setAttribute('aria-hidden', 'true');
          net.insertAdjacentElement('afterend', flowCv);
          flowCtx = flowCv.getContext('2d');
        }
        fdpr = Math.min(2, window.devicePixelRatio || 1);
        stripTop = Math.max(0, flowArea.y - 24);
        stripH = Math.min(H - stripTop, flowArea.y2 - flowArea.y + 48);
        flowCv.style.top = stripTop + 'px';
        flowCv.style.height = stripH + 'px';
        flowCv.width = Math.round(W * fdpr); flowCv.height = Math.round(stripH * fdpr);
      }
    };
    // width of the headline's longest line (the h1 box is wider than its text)
    var measureText = function (el) {
      var range = document.createRange(); range.selectNodeContents(el);
      var w = 0; Array.prototype.forEach.call(range.getClientRects(), function (r) { w = Math.max(w, r.right - el.getBoundingClientRect().left); });
      return w || el.getBoundingClientRect().width;
    };
    var ease = function (a) { return a * a * (3 - 2 * a); }; // smooth in and out for the crossfade
    var pos = function (n, t) { return { x: n.x + Math.cos(n.a + t * n.s) * n.r, y: n.y + Math.sin(n.a * 1.3 + t * n.s * .8) * n.r }; };
    // n8n-style curve: leaves the right side of one box, enters the left side of the next
    var curve = function (A, B) {
      var x1 = A.x + box, y1 = A.y + box / 2, x2 = B.x, y2 = B.y + box / 2, dx = Math.max(30, (x2 - x1) * .5);
      return [x1, y1, x1 + dx, y1, x2 - dx, y2, x2, y2];
    };
    var bez = function (c, t) {
      var u = 1 - t;
      return { x: u * u * u * c[0] + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6],
               y: u * u * u * c[1] + 3 * u * u * t * c[3] + 3 * u * t * t * c[5] + t * t * t * c[7] };
    };
    var roundRect = function (x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    };
    var fire = function (bi, into) {
      boxes[bi].lit = 1;
      boxes[bi].out.forEach(function (li) { (into || flowPulses).push({ link: li, k: 0 }); });
    };

    var frame = function (now) {
      raf = requestAnimationFrame(frame);
      if (phone && now - lastT < 14) return; // full frame rate on phones (only the small workflow layer redraws)
      var dt = lastT ? Math.min(60, now - lastT) : 16;
      lastT = now;
      var t = now / 1000;
      // 1. faint dot network (runs behind the workflows too)
      var P = phone ? nodes : nodes.map(function (n) { return pos(n, t); });
      if (phone) {
        if (!still) {
          still = true;
          mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          mainCtx.clearRect(0, 0, W, H);
          mainCtx.lineWidth = 1; mainCtx.strokeStyle = 'rgba(31,77,58,0.14)';
          mainCtx.beginPath();
          edges.forEach(function (e) { mainCtx.moveTo(nodes[e[0]].x, nodes[e[0]].y); mainCtx.lineTo(nodes[e[1]].x, nodes[e[1]].y); });
          mainCtx.stroke();
          mainCtx.fillStyle = 'rgba(31,77,58,0.3)'; mainCtx.beginPath();
          nodes.forEach(function (n) { if (!n.hide) { mainCtx.moveTo(n.x + 2, n.y); mainCtx.arc(n.x, n.y, 2, 0, 6.283); } });
          mainCtx.fill();
        }
        if (!flowCv || !boxes.length) return;
        ctx = flowCtx;
        ctx.setTransform(fdpr, 0, 0, fdpr, 0, -stripTop * fdpr);
        ctx.clearRect(0, stripTop, W, stripH);
      } else {
      ctx = mainCtx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(31,77,58,0.14)';
      ctx.beginPath();
      edges.forEach(function (e) { ctx.moveTo(P[e[0]].x, P[e[0]].y); ctx.lineTo(P[e[1]].x, P[e[1]].y); });
      ctx.stroke();
      ctx.fillStyle = 'rgba(31,77,58,0.3)';
      ctx.beginPath();
      nodes.forEach(function (n, i) { if (!n.hide) { ctx.moveTo(P[i].x + 2, P[i].y); ctx.arc(P[i].x, P[i].y, 2, 0, 6.283); } });
      ctx.fill();
      // a few background dots carry small service icons on their own layer (so the left-side fade doesn't wash them out),
      // spread evenly around the headline and the workflows; they flash gold when a pulse reaches them
      if (hasPath) {
        if (!hero.__icCv) {
          var cv = document.createElement('canvas'); cv.className = 'hero-icons'; cv.setAttribute('aria-hidden', 'true');
          cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:0';
          net.parentNode.insertBefore(cv, net.nextSibling); hero.__icCv = cv; hero.__icCtx = cv.getContext('2d');
        }
        var icv = hero.__icCv, ic = hero.__icCtx;
        if (icv.width !== Math.round(W * dpr) || icv.height !== Math.round(H * dpr)) { icv.width = Math.round(W * dpr); icv.height = Math.round(H * dpr); icv.style.width = W + 'px'; icv.style.height = H + 'px'; }
        if (nodes.__icKeyed !== true) {
          nodes.__icKeyed = true;
          var hr = hero.getBoundingClientRect(), rects = [];
          hero.querySelectorAll('.wrap h1, .wrap .hero-ctas, .wrap .hero-live, .wrap p').forEach(function (el) {
            var r = el.getBoundingClientRect(); rects.push([r.left - hr.left - 30, r.top - hr.top - 30, r.right - hr.left + 30, r.bottom - hr.top + 30]);
          });
          if (flowArea) rects.push([flowArea.x - 25, flowArea.y - 25, flowArea.x2 + 25, flowArea.y2 + 25]);
          var cand = [];
          nodes.forEach(function (n) {
            n.ic = null;
            var blocked = n.hide || rects.some(function (r) { return n.x > r[0] && n.x < r[2] && n.y > r[1] && n.y < r[3]; });
            if (!blocked && n.x > 60 && n.x < W - 60 && n.y > 28 && n.y < H - 24) cand.push(n);
          });
          var keys = ['phone', 'cal', 'mail', 'star', 'text', 'done'], picked = [];
          var want = Math.min(keys.length, W < 900 ? 3 : 5);
          if (cand.length) {
            cand.sort(function (a, b) { return a.y - b.y; }); picked.push(cand[0]);
            while (picked.length < want && picked.length < cand.length) {
              var best = null, bd = -1;
              cand.forEach(function (c) {
                if (picked.indexOf(c) >= 0) return;
                var d = Math.min.apply(null, picked.map(function (p) { return (p.x - c.x) * (p.x - c.x) + (p.y - c.y) * (p.y - c.y); }));
                if (d > bd) { bd = d; best = c; }
              });
              picked.push(best);
            }
          }
          picked.forEach(function (n, j) { n.ic = new Path2D(ICON[keys[j]]); });
        }
        ic.setTransform(dpr, 0, 0, dpr, 0, 0); ic.clearRect(0, 0, W, H);
        nodes.forEach(function (n, i) {
          if (!n.ic) return;
          var x = P[i].x, y = P[i].y, g = n.glow || 0;
          ic.beginPath(); ic.arc(x, y, 15, 0, 6.283);
          ic.fillStyle = '#faf8f4'; ic.fill();
          ic.lineWidth = 1; ic.strokeStyle = g > 0 ? 'rgba(184,137,58,' + (0.35 + 0.5 * g).toFixed(3) + ')' : 'rgba(31,77,58,0.2)'; ic.stroke();
          ic.save(); ic.translate(x - 7.8, y - 7.8); ic.scale(0.65, 0.65);
          ic.lineWidth = 2; ic.lineJoin = 'round'; ic.lineCap = 'round';
          ic.strokeStyle = g > 0 ? 'rgba(184,137,58,' + (0.6 + 0.4 * g).toFixed(3) + ')' : 'rgba(31,77,58,0.5)';
          ic.stroke(n.ic); ic.restore();
        });
      }
      }
      if (!phone) nodes.forEach(function (n, i) {
        n.glow = Math.max(0, n.glow - dt / 900);
        if (n.glow > 0) { ctx.fillStyle = 'rgba(184,137,58,' + (0.5 * n.glow).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(P[i].x, P[i].y, 2 + 6 * n.glow, 0, 6.283); ctx.fill(); }
      });
      if (!phone && heroDotPulses && now > nextDot) {
        var st = Math.floor(Math.random() * nodes.length);
        if (nodes[st] && nodes[st].hide) st = -1;
        if (nodes[st] && nodes[st].links.length) dotPulses.push({ a: st, b: nodes[st].links[Math.floor(Math.random() * nodes[st].links.length)], k: 0, hops: 2 });
        nextDot = now + (boxes.length ? 1400 : 800) + Math.random() * 800;
      }
      var moreDots = [];
      dotPulses = dotPulses.filter(function (p) {
        p.k += dt / 1100;
        var A = P[p.a], B = P[p.b], k = Math.min(1, p.k);
        ctx.fillStyle = 'rgba(184,137,58,0.8)';
        ctx.beginPath(); ctx.arc(A.x + (B.x - A.x) * k, A.y + (B.y - A.y) * k, 2.2, 0, 6.283); ctx.fill();
        if (p.k >= 1) {
          nodes[p.b].glow = 1;
          if (p.hops > 1) { var nb = nodes[p.b].links.filter(function (j) { return j !== p.a; }); if (nb.length) moreDots.push({ a: p.b, b: nb[Math.floor(Math.random() * nb.length)], k: 0, hops: p.hops - 1 }); }
          return false;
        }
        return true;
      }).concat(moreDots);

      if (!boxes.length) return;

      // 2. workflow links
      ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(31,77,58,0.45)';
      links.forEach(function (l) {
        ctx.globalAlpha = ease(flowAlpha[boxes[l.a].flow]);
        if (ctx.globalAlpha < 0.01) return;
        var c = curve(boxes[l.a], boxes[l.b]);
        ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.bezierCurveTo(c[2], c[3], c[4], c[5], c[6], c[7]); ctx.stroke();
        ctx.fillStyle = 'rgba(31,77,58,0.55)';
        ctx.beginPath(); ctx.arc(c[0], c[1], 2.6, 0, 6.283); ctx.arc(c[6], c[7], 2.6, 0, 6.283); ctx.fill();
      });

      // 3. signals flowing along the links
      if (now > nextFlow) {
        if (compact) { activeFlow = flowTurn % FLOWS.length; fireAt = now + 620; }
        else fire(FLOWS[flowTurn % FLOWS.length].first);
        flowTurn++; nextFlow = now + (compact ? 3600 : 3200);
      }
      if (fireAt && now > fireAt) { fire(FLOWS[activeFlow].first); fireAt = 0; }
      // eased 520 ms crossfade, so the previous workflow is fully gone before the next one runs
      if (compact) flowAlpha = flowAlpha.map(function (a, i) { var to = i === activeFlow ? 1 : 0, st = dt / 520; return to > a ? Math.min(1, a + st) : Math.max(0, a - st); });
      var nextHops = [];
      flowPulses = flowPulses.filter(function (p) {
        p.k += dt / 900;
        var l = links[p.link], c = curve(boxes[l.a], boxes[l.b]), k = Math.min(1, p.k);
        ctx.globalAlpha = ease(flowAlpha[boxes[l.a].flow]);
        for (var i = 6; i >= 0; i--) {
          var q = bez(c, Math.max(0, k - i * 0.035));
          ctx.fillStyle = 'rgba(232,163,23,' + (1 - i * 0.13).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(q.x, q.y, 3.6 - i * 0.3, 0, 6.283); ctx.fill();
        }
        if (p.k >= 1) { fire(l.b, nextHops); return false; }
        return true;
      }).concat(nextHops);

      // 4. boxes, icons and labels
      ctx.font = (compact ? '500 10.5px' : '500 12px') + ' Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      boxes.forEach(function (bx) {
        bx.lit = Math.max(0, bx.lit - dt / 1400);
        ctx.globalAlpha = ease(flowAlpha[bx.flow]);
        if (ctx.globalAlpha < 0.01) return;
        var L = bx.lit;
        if (L > 0.02) {
          var gw = 9 * L;
          roundRect(bx.x - gw, bx.y - gw, box + gw * 2, box + gw * 2, 10 + gw);
          ctx.fillStyle = 'rgba(232,163,23,' + (0.26 * L).toFixed(3) + ')'; ctx.fill();
        }
        roundRect(bx.x, bx.y, box, box, 10);
        ctx.shadowColor = 'rgba(20,35,28,0.10)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
        ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowColor = 'transparent';
        ctx.lineWidth = 1.2 + L; ctx.strokeStyle = L > 0.02 ? 'rgba(232,163,23,' + (0.4 + 0.6 * L).toFixed(2) + ')' : 'rgba(31,77,58,0.32)';
        ctx.stroke();
        ctx.save();
        var sc = box * 0.5 / 24;
        ctx.translate(bx.x + box * 0.25, bx.y + box * 0.25); ctx.scale(sc, sc);
        ctx.lineWidth = 1.8 / sc * sc * 1.1; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        if (bx.gold) { ctx.fillStyle = 'rgba(184,137,58,' + (0.55 + 0.45 * L).toFixed(2) + ')'; ctx.fill(bx.icon); }
        else { ctx.strokeStyle = 'rgba(31,77,58,' + (0.8 + 0.2 * L).toFixed(2) + ')'; ctx.stroke(bx.icon); }
        ctx.restore();
        ctx.fillStyle = 'rgba(40,46,56,' + (0.8 + 0.2 * L).toFixed(2) + ')';
        ctx.fillText(bx.label, bx.x + box / 2, bx.y + box + 7);
      });
      ctx.globalAlpha = 1;
    };
    var start = function () { if (!running && !document.hidden) { running = true; lastT = 0; raf = requestAnimationFrame(frame); } };
    var stop = function () { running = false; cancelAnimationFrame(raf); };
    var heroVisible = true;
    var go = function () { build(); net.classList.add('on'); start(); };
    // wait for the hero text to finish sliding in so the free space is measured correctly
    setTimeout(go, 1200);
    new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; if (heroVisible) start(); else stop(); }).observe(hero);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (heroVisible) start(); });
    var nw = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== nw) { nw = window.innerWidth; phone = window.matchMedia('(max-width: 820px)').matches; build(); } });
  })();

  /* Live status line: removed Dec 2026. The hero keeps the static
     "Online 24/7. Everything is handled, day and night." from the HTML. */

  /* ---------- Section titles write in behind a gold cursor the first time they appear ---------- */
  var decodeOnce = function (h) {
    if (!h || h.__decoded) return;
    h.__decoded = true;
    h.classList.add('write-in');
    setTimeout(function () { h.classList.add('written'); }, 1300);
  };

  /* ---------- AI demos: "Thinking" shimmer before the AI receptionist replies ---------- */
  document.querySelectorAll('.cd-typing').forEach(function (t) {
    var next = t.nextElementSibling;
    var who = next && next.querySelector('.who');
    if (who && /AI/.test(who.textContent)) {
      t.innerHTML = '<span class="think">Thinking…</span>';
      t.classList.add('has-think');
    }
  });

  /* ---------- Missed-calls calculator ---------- */
  var calc = document.getElementById('calc');
  if (calc) (function () {
    var $ = function (id) { return document.getElementById(id); };
    var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
    var shown = { m: 0, y: 0, j: 0 }, anim = 0;
    var fill = function (inp) { inp.style.setProperty('--fill', ((inp.value - inp.min) / (inp.max - inp.min) * 100) + '%'); };
    var run = function (instant) {
      var calls = +$('c-calls').value, value = +$('c-value').value, rate = +$('c-rate').value;
      ['c-calls', 'c-value', 'c-rate'].forEach(function (id) { fill($(id)); });
      $('o-calls').textContent = calls;
      $('o-value').textContent = money(value);
      $('o-rate').textContent = rate + '%';
      var jobs = calls * 52 / 12 * rate / 100;
      var target = { m: jobs * value, y: jobs * value * 12, j: jobs };
      $('r-math').textContent = calls + ' calls a week × ' + rate + '% booking × ' + money(value) + ' per job';
      $('r-meter').style.setProperty('--m', Math.min(1, Math.sqrt(target.m / 60000)).toFixed(3));
      cancelAnimationFrame(anim);
      var from = { m: shown.m, y: shown.y, j: shown.j }, t0 = performance.now(), dur = instant ? 0 : 450;
      var step = function (now) {
        var k = dur ? Math.min(1, (now - t0) / dur) : 1;
        var e = 1 - Math.pow(1 - k, 3);
        shown = { m: from.m + (target.m - from.m) * e, y: from.y + (target.y - from.y) * e, j: from.j + (target.j - from.j) * e };
        $('r-month').textContent = money(shown.m);
        $('r-year').textContent = money(shown.y);
        $('r-jobs').textContent = Math.round(shown.j);
        if (k < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    };
    ['c-calls', 'c-value', 'c-rate'].forEach(function (id) { $(id).addEventListener('input', function () { run(false); }); });
    // count up from zero the first time the panel comes into view
    run(true); shown = { m: 0, y: 0, j: 0 };
    $('r-month').textContent = '$0'; $('r-year').textContent = '$0'; $('r-jobs').textContent = '0';
    new IntersectionObserver(function (en, ob) {
      if (en[0].isIntersecting) { ob.disconnect(); run(false); }
    }, { threshold: 0.4 }).observe(calc.querySelector('.calc-panel'));
  })();

  /* ---------- Phones: Call / Text bar after the top section ---------- */
  (function () {
    var bar = document.createElement('div');
    bar.className = 'callbar';
    bar.innerHTML = '<a class="call" href="tel:+17322994366"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>Call</a>' +
      '<a href="sms:+17322994366"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 5h16v11H8l-4 3z"/></svg>Text</a>';
    document.body.appendChild(bar);
    var heroEl = document.querySelector('.hero');
    var heroGone = !heroEl, endSeen = false;
    if (heroEl) new IntersectionObserver(function (en) { heroGone = !en[0].isIntersecting; set(); }).observe(heroEl);
    var ends = document.querySelectorAll('#contact, footer');
    var visibleEnds = 0;
    var endIO = new IntersectionObserver(function (en) {
      en.forEach(function (e) { visibleEnds += e.isIntersecting ? 1 : (e.target.__seen ? -1 : 0); e.target.__seen = e.isIntersecting; });
      endSeen = visibleEnds > 0; set();
    });
    ends.forEach(function (e) { endIO.observe(e); });
    function set() { bar.classList.toggle('show', heroGone && !endSeen); }
  })();

  /* ---------- Computers: soft glow follows the cursor in the dark sections ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.sc-band').forEach(function (bandEl) {
      var g = document.createElement('div');
      g.className = 'band-glow';
      bandEl.insertBefore(g, bandEl.firstChild);
      if (getComputedStyle(bandEl).position === 'static') bandEl.style.position = 'relative';
      var x = 0, y = 0, pending = false;
      bandEl.addEventListener('pointermove', function (e) {
        var r = bandEl.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top;
        if (!pending) { pending = true; requestAnimationFrame(function () { pending = false; g.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }); }
        g.classList.add('on');
      });
      bandEl.addEventListener('pointerleave', function () { g.classList.remove('on'); });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var groups = [
    '.section-head',
    '.grid > .card', '.grid2 > *',
    '.steps > .step',
    '.faq > details',
    '.policies > .policy',
    '.pricing', '.other', '.cta-box',
    '.calc-inputs', '.calc-panel'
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
        // line up with the first line of the card title (icons were removed Dec 2026)
        var h = state.cards[i].querySelector('h3');
        var off = h ? (h.offsetTop - (h.offsetParent === state.cards[i] ? 0 : a.top)) + (parseFloat(getComputedStyle(h).lineHeight) || 34) / 2 : 51;
        y1 = y2 = a.top - g0.top + off;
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

  // Tied to scroll position: items rise in as they come up from the bottom of the
  // screen and sink back out as you scroll up, so any back-and-forth plays it
  // forward or backward. The extras (gold underline, decoding title, card
  // connectors) switch on once an item is mostly in, and off once it has sunk away.
  var rvTick = false;
  var rvUpdate = function () {
    rvTick = false;
    var vh = window.innerHeight;
    var rects = targets.map(function (el) { return el.getBoundingClientRect(); });
    targets.forEach(function (el, n) {
      var r = rects[n];
      if (r.top > vh * 1.4 || r.bottom < -vh * 0.5) { if (el.__rv !== 0 && r.top > vh) setRv(el, 0); return; }
      var i = +el.style.getPropertyValue('--i') || 0;
      var p = (vh * 1.04 - r.top) / (vh * 0.16) - i * 0.08;
      p = Math.max(0, Math.min(1, p));
      if (r.top < 0) p = 1; // already scrolled past: stay shown
      setRv(el, p);
    });
  };
  var setRv = function (el, p) {
    if (Math.abs((el.__rv || 0) - p) < 0.004 && p !== 0 && p !== 1) return;
    el.__rv = p;
    el.style.setProperty('--rv', p.toFixed(3));
    if (p > 0.6 && !el.classList.contains('in')) {
      el.classList.add('in');
      if (el.classList.contains('section-head')) decodeOnce(el.querySelector('h2'));
      linkGrids.forEach(function (s) {
        var k = s.cards.indexOf(el);
        if (k > -1) setTimeout(function () { refreshLinks(s); }, 300);
      });
    } else if (p < 0.15 && el.classList.contains('in')) {
      el.classList.remove('in');
      linkGrids.forEach(function (s) {
        var k = s.cards.indexOf(el);
        if (k > -1) s.links.forEach(function (l) { if (l.a === k || l.b === k) l.g.classList.remove('on'); });
      });
    }
  };
  var rvScroll = function () { if (!rvTick) { rvTick = true; requestAnimationFrame(rvUpdate); } };
  window.addEventListener('scroll', rvScroll, { passive: true });
  window.addEventListener('resize', rvScroll);
  rvUpdate();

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
