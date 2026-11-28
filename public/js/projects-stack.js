/* Projects page: stacked full-screen cards.
   Native scrolling + position:sticky for the stage; GSAP ScrollTrigger (scrub) drives
   the slide / scale / brightness. Without GSAP or with reduced motion you get a plain list. */
(function () {
  'use strict';

  var DATA = window.PROJECTS;
  var root = document.getElementById('stack');
  if (!root || !DATA || !DATA.length) return;

  var N = DATA.length;
  var HOLD = 0.4;                 // rest before a card moves (in screens of scroll)
  var MOVE = 1;                   // scroll distance of one slide (in screens)
  var CYCLE = HOLD + MOVE;
  var TOTAL = N * HOLD + (N - 1) * MOVE;
  var SCALE_FROM = 0.95, DIM_FROM = 0.5;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isExternal(href) {
    try { return new URL(href, location.href).origin !== location.origin; } catch (e) { return false; }
  }

  /* ---------- render from the data array ---------- */
  function cardHTML(p, i) {
    var img = p.image || {};
    var media = (p.video && p.video.src)
      ? '<video class="pc-el" muted loop playsinline preload="none" aria-label="' + esc(img.alt || p.title) + '"' +
        ' data-src="' + esc(p.video.src) + '" data-poster="' + esc(p.video.poster || img.src || '') + '"></video>'
      : '<img class="pc-el" alt="' + esc(img.alt || '') + '" decoding="async" data-src="' + esc(img.src || '') + '"' +
        ' style="object-position:' + esc(img.position || '50% 50%') + '">';
    var ext = isExternal(p.href || '#');
    var tags = (p.tags || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    return '<div class="pc-body">' +
      '<div class="pc-media">' + media + '</div>' +
      '<div class="pc-panel">' +
        '<p class="pc-kicker"><b>' + pad(i + 1) + '</b><span>' + esc(p.kind || '') + '</span></p>' +
        '<div class="pc-main"><h2 class="pc-title" id="pc-title-' + i + '">' + esc(p.title) + '</h2>' +
        '<p class="pc-blurb">' + esc(p.blurb) + '</p></div>' +
        '<div class="pc-foot">' +
          '<dl class="pc-meta"><div><dt>Role</dt><dd>' + esc(p.role) + '</dd></div><div><dt>Year</dt><dd>' + esc(p.year) + '</dd></div></dl>' +
          (tags ? '<ul class="pc-tags" aria-label="Technologies and skills">' + tags + '</ul>' : '') +
          '<a class="pc-link" href="' + esc(p.href || '#') + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' +
            esc(p.linkLabel || 'View project') + '<span aria-hidden="true">\u2197</span>' +
            '<span class="sr-only">: ' + esc(p.title) + '</span></a>' +
        '</div>' +
      '</div></div>' +
      '<span class="pc-dim" aria-hidden="true"></span><span class="pc-shade" aria-hidden="true"></span>';
  }

  root.innerHTML = '<h1 class="sr-only">Projects</h1><div class="stack-track"><div class="stack-pin"></div></div>';
  var track = root.querySelector('.stack-track');
  var pin = root.querySelector('.stack-pin');

  var cards = DATA.map(function (p, i) {
    var el = document.createElement('article');
    el.className = 'pcard';
    el.dataset.index = i;
    el.setAttribute('aria-labelledby', 'pc-title-' + i);
    el.style.setProperty('--i', i);
    el.style.setProperty('--bg', p.bg || '#ddd');
    el.style.setProperty('--ink', p.ink || '#111');
    el.innerHTML = cardHTML(p, i);
    pin.appendChild(el);
    var m = el.querySelector('.pc-el');
    return {
      el: el, media: m, wrap: el.querySelector('.pc-media'),
      video: m && m.tagName === 'VIDEO' ? m : null,
      dim: el.querySelector('.pc-dim'), shade: el.querySelector('.pc-shade'),
      loaded: false, visible: false
    };
  });

  var nav = document.createElement('nav');
  nav.className = 'pstack-nav';
  nav.setAttribute('aria-label', 'Project navigation');
  nav.innerHTML = '<span class="pn-count"><b class="pn-cur">01</b> / ' + pad(N) + '</span><ol class="pn-segs">' +
    DATA.map(function (p, i) {
      return '<li><button type="button" data-go="' + i + '" aria-label="Go to project ' + (i + 1) + ': ' + esc(p.title) + '"></button></li>';
    }).join('') + '</ol>';
  pin.appendChild(nav);
  var curEl = nav.querySelector('.pn-cur');
  var segs = [].slice.call(nav.querySelectorAll('button'));

  /* ---------- keep --header-h equal to the real header ---------- */
  var header = document.querySelector('header');
  var lastHeader = 0;
  function syncHeader() {
    if (!header) return false;
    var h = header.offsetHeight;
    if (!h || h === lastHeader) return false;
    lastHeader = h;
    root.style.setProperty('--header-h', h + 'px');
    return true;
  }
  syncHeader();
  if (window.ResizeObserver && header) {
    new ResizeObserver(function () { if (syncHeader()) refresh(); }).observe(header);
  }

  /* ---------- media loading ---------- */
  function load(i, light) {
    var c = cards[i];
    if (!c || !c.media) return;
    var m = c.media, done = function () { c.wrap.classList.add('is-loaded'); };
    if (c.video) {
      if (!c.posterSet) {                        // the poster is cheap: always get it
        c.posterSet = true;
        if (m.dataset.poster) m.poster = m.dataset.poster;
        done();
      }
      if (light || c.loaded) return;             // the video file itself only for the visible card and its neighbours
      c.loaded = true;
      m.preload = 'auto';
      m.src = m.dataset.src;
      return;
    }
    if (c.loaded) return;
    c.loaded = true;
    m.addEventListener('load', done, { once: true });
    m.addEventListener('error', done, { once: true });
    if (i === 0) m.fetchPriority = 'high';
    m.src = m.dataset.src;
    if (m.complete && m.naturalWidth) done();
  }

  // resolves once the image is downloaded AND decoded, so its first appearance costs nothing
  function decoded(i) {
    var c = cards[i];
    return new Promise(function (res) {
      if (!c || !c.media || c.video) return res();
      load(i, true);
      var m = c.media;
      if (m.decode) m.decode().then(res, res);
      else if (m.complete) res();
      else { m.addEventListener('load', res, { once: true }); m.addEventListener('error', res, { once: true }); }
    });
  }

  var autoplay = true;
  function syncVideos() {
    cards.forEach(function (c) {
      var v = c.video;
      if (!v) return;
      if (autoplay && c.visible && !document.hidden) {
        var pr = v.play();
        if (pr && pr.catch) pr.catch(function () {});
      } else if (!v.paused) {
        v.pause();
      }
    });
  }
  document.addEventListener('visibilitychange', syncVideos);

  /* ---------- list mode: reduced motion, or GSAP missing ---------- */
  var lio;
  function startList(reduce) {
    autoplay = !reduce;
    root.classList.remove('is-live');
    cards.forEach(function (c) {
      if (c.video) { c.video.controls = reduce; }
    });
    lio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var i = +e.target.dataset.index;
        cards[i].visible = e.intersectionRatio >= 0.5;
        if (e.isIntersecting) { load(i); load(i + 1); }
      });
      syncVideos();
    }, { threshold: [0, 0.5] });
    cards.forEach(function (c) { lio.observe(c.el); });
    return function () {
      lio.disconnect();
      cards.forEach(function (c) { c.visible = false; if (c.video) c.video.controls = false; });
      syncVideos();
    };
  }

  /* ---------- live mode ---------- */
  var active = -1, live = false, tl = null, stackVisible = false;

  function indexAt(t) {
    var i = Math.min(N - 1, Math.max(0, Math.floor(t / CYCLE)));
    if (i < N - 1 && t - i * CYCLE > HOLD + MOVE / 2) i++;
    return i;
  }

  function setActive(i) {
    if (i === active) return;
    active = i;
    curEl.textContent = pad(i + 1);
    segs.forEach(function (b, k) {
      if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    load(i); load(i + 1); load(i - 1);          // the next card is ready before it is uncovered
    cards.forEach(function (c, k) { c.visible = stackVisible && k === i; });
    syncVideos();
  }

  function onScroll(self) {
    if (!pin.offsetHeight) return;              // Projects page is hidden right now
    setActive(indexAt(self.progress * TOTAL));
  }

  function pinTop() { return parseFloat(getComputedStyle(pin).top) || 0; }

  function scrollToCard(j, smooth) {
    var st = tl && tl.scrollTrigger;
    if (!st) return;
    var p = (j * CYCLE + HOLD / 2) / TOTAL;      // middle of that card's rest stretch
    window.scrollTo({ top: st.start + p * (st.end - st.start), behavior: smooth ? 'smooth' : 'auto' });
  }

  function startLive() {
    live = true;
    root.classList.add('is-live');
    root.style.setProperty('--n', N);
    root.style.setProperty('--hold', HOLD);
    root.style.setProperty('--move', MOVE);

    tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: track,
        start: function () { return 'top ' + pinTop() + 'px'; },
        end: function () { return '+=' + Math.max(1, track.offsetHeight - pin.offsetHeight); },
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: onScroll,
        onRefresh: onScroll
      }
    });

    for (var i = 0; i < N - 1; i++) {
      var at = i * CYCLE + HOLD, cur = cards[i], next = cards[i + 1];
      tl.fromTo(cur.el, { yPercent: 0 }, { yPercent: -100, duration: MOVE }, at)
        .fromTo(cur.shade, { opacity: 0 }, { opacity: 1, duration: 0.06 }, at)
        .fromTo(next.el, { scale: SCALE_FROM }, { scale: 1, duration: MOVE }, at)
        .fromTo(next.dim, { opacity: DIM_FROM }, { opacity: 0, duration: MOVE }, at);
    }
    tl.to({}, { duration: HOLD }, TOTAL - HOLD);  // the last card rests before the page moves on

    if (window.IntersectionObserver) {
      var sio = new IntersectionObserver(function (e) {
        stackVisible = e[0].isIntersecting;
        cards.forEach(function (c, k) { c.visible = stackVisible && k === active; });
        syncVideos();
      });
      sio.observe(pin);
      startLive.sio = sio;
    }

    return function () {                         // reduced motion switched on: back to a list
      live = false; active = -1;
      if (startLive.sio) startLive.sio.disconnect();
      root.classList.remove('is-live');
      ['--n', '--hold', '--move'].forEach(function (v) { root.style.removeProperty(v); });
    };
  }

  /* ---------- warm-up: do the first-time work before the visitor scrolls ---------- */
  var warmed = false;
  function warmUp() {
    if (warmed || !live || !tl || !tl.scrollTrigger || !pin.offsetHeight) return;
    warmed = true;
    var st = tl.scrollTrigger;
    root.classList.add('is-warming');            // solid cover in the first card's colour
    var all = cards.map(function (c, i) { return decoded(i); });
    var timeout = new Promise(function (r) { setTimeout(r, 2500); });
    Promise.race([Promise.all(all), timeout]).then(function () {
      var steps = Math.max(12, N * 6), k = 0;    // play the whole animation once, a frame at a time
      (function step() {
        if (!live) { root.classList.remove('is-warming'); return; }
        tl.progress(Math.min(1, k / steps));
        if (k++ < steps) return requestAnimationFrame(step);
        tl.progress(st.progress);                // back to wherever the page really is
        ST_update();
        requestAnimationFrame(function () { root.classList.remove('is-warming'); });
      })();
    });
  }
  function ST_update() { if (window.ScrollTrigger) ScrollTrigger.update(); }
  function kickWarm() {
    function go() { requestAnimationFrame(function () { warmUp(); }); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  }

  /* ---------- interactions ---------- */
  nav.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-go]');
    if (b && live) scrollToCard(+b.dataset.go, true);
  });

  // Tabbing to a link in a covered card brings that card to the front
  root.addEventListener('focusin', function (e) {
    if (!live) return;
    var card = e.target.closest && e.target.closest('.pcard');
    if (card && +card.dataset.index !== active) scrollToCard(+card.dataset.index, false);
  });

  /* ---------- start up ---------- */
  function refresh() { if (window.ScrollTrigger) ScrollTrigger.refresh(); }

  load(0); load(1);
  (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(function () {
    for (var i = 2; i < N; i++) load(i, true);
  });
  root.style.setProperty('--warm-bg', DATA[0].bg || '#ddd');

  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });   // collapsing mobile toolbar must not re-measure
    var mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', startLive);
    mm.add('(prefers-reduced-motion: reduce)', function () { return startList(true); });
  } else {
    startList(false);
  }

  // The Projects page starts hidden (display:none) and fades in: measure when it is really there
  var page = document.getElementById('projects');
  if (page) {
    new MutationObserver(function () {
      if (page.classList.contains('active')) { requestAnimationFrame(refresh); kickWarm(); }
    }).observe(page, { attributes: true, attributeFilter: ['class'] });
    page.addEventListener('animationend', function (e) { if (e.target === page) refresh(); });
  }
  addEventListener('load', function () { refresh(); kickWarm(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();