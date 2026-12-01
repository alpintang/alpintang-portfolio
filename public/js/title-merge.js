// The name in the hero travels up into the header: as you scroll it shrinks and
// settles, centred, in the nav bar. It stays there on the other pages, and when
// you leave while it is still in the hero it flies up with the page swap.
//
// A fixed copy does the flying (the hero clips its own children). While it is in
// flight it tracks the geometry exactly, so the hand-over from the real h1 and
// back never jumps; once it rests in the bar it renders at the bar's own type
// size, so it stays sharp and survives resizes without the hero.
(function () {
  var header = document.querySelector('header');
  var hero = document.getElementById('hero');
  if (!header || !hero) return;
  var title = hero.querySelector('h1.jump');
  if (!title) return;

  var reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  // below this the bar has no free centre: the nav would run into the name
  var narrowMQ = matchMedia('(max-width: 560px)');

  var FLY_MS = 420;   // hero <-> bar
  var FADE_MS = 220;  // bar only, on a page that never saw the hero

  var fly = document.createElement('div');
  fly.className = 'title-fly';
  fly.setAttribute('aria-hidden', 'true');
  var copy = document.createElement('div');
  copy.className = 'jump';
  copy.setAttribute('aria-hidden', 'true');
  for (var i = 0; i < title.children.length; i++) {
    copy.appendChild(title.children[i].cloneNode(true));
  }
  fly.appendChild(copy);
  document.body.appendChild(fly);

  var flying = false;   // the copy is carrying the name
  var inBar = false;    // it is resting in the bar (no hero on this page)
  var hold = false;     // a flight owns the copy, so keep it on at p = 0 too
  var tween = null;     // { raf } while a page change flies the name
  var p = 0;            // 0 = in the hero, 1 = settled in the bar
  var W = 0, H = 0, cx = 0, startY = 0, endY = 0, endScroll = 1, endScale = 1, heroPx = 0, lineRatio = 1;

  function pageId() {
    var page = document.querySelector('.page.active');
    return page ? page.id : 'about';
  }

  // Put the copy's hop on the same beat as the hero's. The two animations start
  // at different moments, so without this a letter can be mid-hop on one side of
  // the hand-over and still on the other.
  function syncHop() {
    var from = title.querySelectorAll('span');
    var to = copy.querySelectorAll('span');
    for (var i = 0; i < to.length; i++) {
      var src = from[i] && from[i].getAnimations ? from[i].getAnimations() : null;
      var dst = to[i].getAnimations ? to[i].getAnimations() : null;
      if (!src || !dst || !src.length || !dst.length) continue;
      dst[0].currentTime = src[0].currentTime;
    }
  }

  function setVisible(on) {
    if (on === flying) return;
    flying = on;
    if (on) syncHop();
    fly.classList.toggle('is-on', on);
    title.classList.toggle('is-flying', on);
  }

  function scrollP() {
    var y = window.scrollY || window.pageYOffset || 0;
    return Math.min(1, Math.max(0, y / endScroll));
  }

  // the bar's type size, resolved through the copy so the clamp() is evaluated
  function navSize() {
    copy.style.fontSize = 'var(--nav-title-size)';
    return parseFloat(getComputedStyle(copy).fontSize) || 23;
  }

  /* ---------- geometry: the hero end of the flight ---------- */
  function measureHero() {
    var cs = getComputedStyle(title);
    var navPx = navSize();                       // sets the font size while it measures
    copy.style.fontFamily = cs.fontFamily;
    copy.style.fontStyle = cs.fontStyle;
    copy.style.fontWeight = cs.fontWeight;
    if (cs.fontSynthesis) copy.style.fontSynthesis = cs.fontSynthesis;
    copy.style.lineHeight = cs.lineHeight;
    copy.style.letterSpacing = cs.letterSpacing;
    copy.style.textAlign = cs.textAlign;
    copy.style.fontSize = cs.fontSize;

    var tr = title.getBoundingClientRect();
    if (!tr.width || !tr.height) { W = 0; return; }

    W = tr.width;
    H = copy.offsetHeight || tr.height;
    cx = tr.left + W / 2;
    heroPx = parseFloat(cs.fontSize) || 24;
    lineRatio = (parseFloat(cs.lineHeight) || heroPx) / heroPx;   // the hero's line-height, as a ratio
    endScale = Math.max(0.06, navPx / heroPx);

    var hb = header.getBoundingClientRect();
    endY = hb.top + hb.height / 2;
    startY = tr.top + (window.scrollY || window.pageYOffset || 0) + H / 2;
    endScroll = Math.max(1, startY - endY);

    syncHop();
  }

  /* ---------- the two ways of drawing the name ---------- */

  // in flight (or merged by scroll): hero type size, scaled by p
  function renderFlight(value) {
    inBar = false;
    p = value;
    fly.classList.remove('is-bar');
    fly.style.transition = '';
    var s = 1 + (endScale - 1) * (value * value * (3 - 2 * value));   // settles as it lands
    var cy = endY + (1 - value) * endScroll;                          // no faster than the scroll
    fly.style.width = W + 'px';
    copy.style.fontSize = heroPx + 'px';
    copy.style.lineHeight = (heroPx * lineRatio) + 'px';
    fly.style.transform = 'translate3d(' + (cx - W * s / 2) + 'px,' + (cy - H * s / 2) + 'px,0) scale(' + s + ')';
    setVisible(hold || value > 0.002);
  }

  // resting in the bar: the bar's own type size, no transform scale
  function renderBar() {
    inBar = true;
    p = 1;
    fly.classList.add('is-bar');
    var navPx = navSize();
    copy.style.fontSize = navPx + 'px';
    copy.style.lineHeight = (navPx * lineRatio) + 'px';
    fly.style.width = 'auto';
    var hb = header.getBoundingClientRect();
    var w = fly.offsetWidth || 1;
    var h = copy.offsetHeight || 1;
    fly.style.transform = 'translate3d(' +
      (hb.left + hb.width / 2 - w / 2) + 'px,' + (hb.top + hb.height / 2 - h / 2) + 'px,0)';
  }

  /* ---------- flights and states ---------- */

  function stopTween() {
    if (!tween) return;
    cancelAnimationFrame(tween.raf);
    tween = null;
    hold = false;
  }

  function flyTo(target, dur, done) {
    stopTween();
    var from = p;
    if (Math.abs(from - target) < 0.001) {
      renderFlight(target);
      if (done) done();
      return;
    }
    hold = true;
    var t0 = 0;
    tween = { raf: 0 };
    function step(now) {
      if (!t0) t0 = now;
      var k = Math.min(1, (now - t0) / dur);
      renderFlight(from + (target - from) * (k * k * (3 - 2 * k)));
      if (k < 1) { tween.raf = requestAnimationFrame(step); return; }
      tween = null;
      hold = false;
      renderFlight(target);
      if (done) done();
    }
    tween.raf = requestAnimationFrame(step);
  }

  function enterBar(fade) {
    stopTween();
    renderBar();
    if (!fade) {
      fly.style.transition = '';
      setVisible(true);
      return;
    }
    fly.style.transition = 'opacity ' + FADE_MS + 'ms cubic-bezier(.2,.7,.2,1)';
    fly.classList.remove('is-on');
    flying = true;
    title.classList.add('is-flying');
    syncHop();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { fly.classList.add('is-on'); });
    });
  }

  function park() {
    stopTween();
    inBar = false;
    p = 0;
    fly.classList.remove('is-bar');
    fly.style.transition = '';
    fly.classList.remove('is-on');
    title.classList.remove('is-flying');
    flying = false;
  }

  /* ---------- page state ---------- */

  function apply(animate) {
    if (narrowMQ.matches) { park(); return; }

    if (reduceMQ.matches) {
      if (pageId() === 'about') park();
      else enterBar(false);
      return;
    }

    if (pageId() === 'about') {
      var fromBar = flying || inBar;
      measureHero();
      if (!W) { park(); return; }
      if (animate && fromBar) {
        renderFlight(1);                       // matches the bar exactly, then descends
        flyTo(0, FLY_MS);
      } else {
        renderFlight(scrollP());
      }
      return;
    }

    // a page without the hero
    if (W && !inBar && animate) {
      if (tween) return;                                     // page-leave already flying it home
      flyTo(1, FLY_MS, function () { enterBar(false); });    // it was in the hero: fly it home
      return;
    }
    enterBar(!inBar);                                        // otherwise it just fades in
  }

  function update() {
    if (tween || narrowMQ.matches || reduceMQ.matches) return;
    if (pageId() !== 'about' || !W) return;
    var value = scrollP();
    if (inBar && value >= 0.999) return;          // already resting
    if (value >= 0.999) renderBar();              // landed: draw at the bar's own size
    else renderFlight(value);
  }

  function measure() {
    if (narrowMQ.matches) { park(); return; }

    if (reduceMQ.matches) {
      if (pageId() === 'about') park();
      else enterBar(false);
      return;
    }

    if (pageId() !== 'about') {
      if (inBar || flying) renderBar();
      else enterBar(false);
      return;
    }

    measureHero();
    if (!W) { park(); return; }
    if (tween) return;
    if (scrollP() >= 0.999) renderBar();
    else renderFlight(scrollP());
  }

  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; update(); });
  }

  // start lifting the name out of the hero as the old page starts to fade, not
  // after it has gone: it stays in view the whole way across
  document.addEventListener('page-leave', function (e) {
    if (narrowMQ.matches || reduceMQ.matches) return;
    if (!e.detail || e.detail.from !== 'about' || !W || inBar) return;
    if (p > 0.999) return;
    flyTo(1, FLY_MS, function () { if (pageId() !== 'about') enterBar(false); });
  });

  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', measure);
  document.addEventListener('page-change', function () { apply(true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', measure);
  else if (reduceMQ.addListener) reduceMQ.addListener(measure);
  if (narrowMQ.addEventListener) narrowMQ.addEventListener('change', measure);
  else if (narrowMQ.addListener) narrowMQ.addListener(measure);

  apply(false);
})();
