(function () {
  var pages = ['about', 'projects', 'contact'];
  var PATHS = { about: '/about', projects: '/projects', contact: '/contact' };
  var TITLES = { about: 'Alpin | Student & software builder', projects: 'Projects - Alpin', contact: 'Contact - Alpin' };
  var canonEl = document.querySelector('link[rel="canonical"]');
  var SITE = canonEl ? canonEl.getAttribute('href').replace(/\/+$/, '') : '';
  var links = document.querySelectorAll('nav a');
  var focusOnSwap = false;

  function markNav(id) {
    links.forEach(function (link) {
      var on = link.dataset.p === id;
      link.classList.toggle('on', on);
      if (on) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function swap(id) {
    pages.forEach(function (page) {
      document.getElementById(page).classList.toggle('active', page === id);
    });
    markNav(id);
    document.querySelectorAll('.rv').forEach(function (element) {
      element.classList.remove('in');
      io.observe(element);
    });
    window.scrollTo(0, 0);
    if (focusOnSwap) {
      focusOnSwap = false;
      var mainEl = document.getElementById('main');
      if (mainEl) mainEl.focus({ preventScroll: true });
    }
    upd();
    document.dispatchEvent(new CustomEvent('page-change', { detail: { page: id } }));
  }

  var leaveT;

  function show() {
    var path = location.pathname.replace(/\/+$/, '') || '/';
    var id = 'about';
    pages.forEach(function (page) {
      if (PATHS[page] === path) id = page;
    });
    // old links like /#projects keep working
    var legacy = (location.hash || '').replace('#', '');
    if (path === '/' && pages.indexOf(legacy) >= 0) id = legacy;

    // normalise the address bar (trailing slash, #hash, unknown path)
    if ((location.pathname !== PATHS[id] || location.hash) && history.replaceState) {
      history.replaceState(null, '', PATHS[id] + location.search);
    }

    document.title = TITLES[id];
    var canon = document.querySelector('link[rel="canonical"]');
    if (canon) canon.setAttribute('href', SITE + PATHS[id]);

    var currentPage = document.querySelector('.page.active');
    markNav(id);
    clearTimeout(leaveT);

    if (currentPage && currentPage.id === id) {
      currentPage.classList.remove('leaving');
      focusOnSwap = false;
      return;
    }

    if (!currentPage || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll('.page.leaving').forEach(function (page) {
        page.classList.remove('leaving');
      });
      swap(id);
      return;
    }

    currentPage.classList.add('leaving');
    document.dispatchEvent(new CustomEvent('page-leave', { detail: { from: currentPage.id, to: id } }));
    leaveT = setTimeout(function () {
      currentPage.classList.remove('leaving');
      swap(id);
    }, 300);
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });

  var wEl = document.getElementById('words');
  var txt = wEl.textContent.trim().split(/\s+/);
  var frag = document.createDocumentFragment();
  txt.forEach(function (word, index) {
    if (index) frag.appendChild(document.createTextNode(' '));
    var span = document.createElement('span');
    span.textContent = word;
    frag.appendChild(span);
  });
  wEl.replaceChildren(frag);

  var ws = wEl.querySelectorAll('span');
  var tick = false;

  function upd() {
    tick = false;
    var vh = innerHeight;
    var rect = wEl.getBoundingClientRect();
    var progress = (vh * 0.8 - rect.top) / (rect.height + vh * 0.2);
    progress = Math.max(0, Math.min(1, progress));
    var count = Math.round(progress * ws.length);
    for (var i = 0; i < ws.length; i++) {
      ws[i].classList.toggle('on', i < count);
    }
  }

  addEventListener('scroll', function () {
    if (!tick) {
      tick = true;
      requestAnimationFrame(upd);
    }
  }, { passive: true });
  addEventListener('popstate', function () {
    focusOnSwap = true;
    show();
  });

  // Page links switch pages without a reload
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[data-p]');
    if (!a || !PATHS[a.dataset.p]) return;
    e.preventDefault();
    var target = PATHS[a.dataset.p];
    focusOnSwap = true;
    if (location.pathname !== target) history.pushState(null, '', target);
    else window.scrollTo(0, 0);
    show();
  });

  var root = document.documentElement;
  var tb = document.getElementById('theme');
  var schemeMeta = document.querySelector('meta[name="color-scheme"]');
  var themeColors = document.querySelectorAll('meta[name="theme-color"]');
  var darkMQ = matchMedia('(prefers-color-scheme: dark)');
  var THEME_BG = { light: '#f1ecdf', dark: '#121214' };

  function storedTheme() {
    try {
      var value = localStorage.getItem('theme');
      return value === 'light' || value === 'dark' ? value : null;
    } catch (error) { return null; }
  }

  // null follows the system; 'light' / 'dark' is a user override. The meta is
  // kept in sync so native UI and the browser chrome match the page.
  function applyTheme(theme) {
    if (theme) root.setAttribute('data-theme', theme);
    else root.removeAttribute('data-theme');
    if (schemeMeta) schemeMeta.setAttribute('content', theme || 'light dark');
    var shown = theme || (darkMQ.matches ? 'dark' : 'light');
    themeColors.forEach(function (meta) {
      meta.setAttribute('content', THEME_BG[shown]);
    });
    tb.textContent = shown === 'dark' ? '☀︎' : '☾';
    tb.setAttribute('aria-label', shown === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    // canvases (the projects flythrough) repaint their own surfaces from these tokens
    document.dispatchEvent(new CustomEvent('theme-change', { detail: { theme: shown } }));
  }

  tb.addEventListener('click', function () {
    var system = darkMQ.matches ? 'dark' : 'light';
    var current = storedTheme() || system;
    var nextTheme = current === 'dark' ? 'light' : 'dark';
    var pin = nextTheme === system ? null : nextTheme;   // toggling onto the system value un-pins
    root.classList.add('theming');
    applyTheme(pin);
    clearTimeout(window.__tt);
    window.__tt = setTimeout(function () {
      root.classList.remove('theming');
    }, 700);
    try {
      if (pin) localStorage.setItem('theme', pin);
      else localStorage.removeItem('theme');
    } catch (error) {}
  });

  // follow the system again while no override is stored, and stay in sync across tabs
  if (darkMQ.addEventListener) darkMQ.addEventListener('change', function () { applyTheme(storedTheme()); });
  addEventListener('storage', function (e) {
    if (e.key === 'theme') applyTheme(storedTheme());
  });
  applyTheme(storedTheme());

  var vio = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var video = entry.target;
      if (entry.isIntersecting) {
        var playback = video.play();
        if (playback && playback.catch) playback.catch(function () {});
      } else {
        video.pause();
      }
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('video[data-auto]').forEach(function (video) {
    vio.observe(video);
  });

  addEventListener('resize', upd);
  show();

  // safety net: never leave the hero copy hidden if the ASCII field fails to start
  setTimeout(function () {
    var hero = document.getElementById('hero');
    if (hero && !hero.classList.contains('is-lit')) {
      hero.classList.add('is-lit');
    }
  }, 1400);
})();

(function () {
  var root = document.documentElement, ticking = false;

  function progress() {
    ticking = false;
    var max = root.scrollHeight - innerHeight;
    root.style.setProperty('--progress', max > 0 ? Math.min(1, scrollY / max) : 0);
  }

  function queue() {
    if (!ticking) { ticking = true; requestAnimationFrame(progress); }
  }

  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('popstate', function () { setTimeout(progress, 400); });
  progress();
})();