/* Home page: the Selected work files.
   Builds a rack of 3D folders from the ids in window.SELECTED_WORK (resolved
   against window.PROJECTS in js/projects-data.js). Edit that data file, never
   this one, to change what is shown or in what order.

   Opening a file pulls it forward and swings its cover; the page inside is
   real DOM. Everything animates with transform/opacity, so the section never
   reflows. */
(function () {
  'use strict';

  var root = document.querySelector('.files');
  if (!root) return;

  var stage = root.querySelector('.files-stage');
  var rack = root.querySelector('.files-rack');
  var more = root.querySelector('.files-more');

  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var fineMQ = window.matchMedia ? window.matchMedia('(pointer: fine)') : { matches: true };
  var deckMQ = window.matchMedia ? window.matchMedia('(max-width: 760px)') : { matches: false };

  var DATA = resolveData();
  var N = DATA.length;
  if (!N) { root.hidden = true; return; }

  var files = [];
  var byIndex = {};
  var openIndex = -1;
  var lastFocus = null;
  var built = false;
  var liveT = 0;
  var closeT = 0;
  var movingT = 0;

  /* ---------- data ---------- */

  function resolveData() {
    var pool = window.PROJECTS || [];
    var pick = window.SELECTED_WORK;
    var out = [];

    if (!pool.length) return out;

    if (!pick || !pick.length) return pool.slice(0, 4);

    pick.forEach(function (entry) {
      if (typeof entry === 'string') {
        for (var i = 0; i < pool.length; i++) {
          if (pool[i].id === entry) { out.push(pool[i]); break; }
        }
      } else if (entry && entry.title) {
        out.push(entry);   // a full object still works
      }
    });

    return out.length ? out : pool.slice(0, 4);
  }

  function mediaOf(p) { return (p.media && p.media[0]) || null; }

  /* every link in project.links becomes a button; the first is the main one.
     The old single-link shape (href / linkLabel) still works. */
  function linksOf(p) {
    var list = (p.links || []).filter(function (l) { return l && l.href; });
    if (!list.length && p.href) list = [{ label: p.linkLabel || 'View project', href: p.href }];
    return list;
  }

  /* ---------- helpers ---------- */

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function emit(name, detail) {
    document.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }

  var ICON = {
    close: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>',
    prev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5"/></svg>',
    next: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>'
  };

  /* ---------- build ---------- */

  function build() {
    if (built) return;
    built = true;

    root.style.setProperty('--n', N);

    var frag = document.createDocumentFragment();

    DATA.forEach(function (project, i) {
      var li = el('li', 'file');
      li.style.setProperty('--i', i);
      li.dataset.i = String(i);

      /* the cover is the button: closed it reads as a tab, open it swings */
      var cover = el('button', 'file-cover');
      cover.type = 'button';
      cover.id = 'file-tab-' + i;
      cover.setAttribute('aria-expanded', 'false');
      cover.setAttribute('aria-controls', 'file-body-' + i);

      var out = el('span', 'cover-out');

      var tab = el('span', 'file-tab');
      tab.appendChild(el('span', 'file-no', pad(i + 1)));
      tab.appendChild(el('span', 'file-nm', project.title));
      out.appendChild(tab);

      var face = el('span', 'cover-face');
      face.setAttribute('aria-hidden', 'true');
      face.appendChild(el('span', 'cover-num', pad(i + 1)));
      face.appendChild(el('span', 'cover-kind', project.kind || 'Project'));
      out.appendChild(face);

      var inner = el('span', 'cover-in');
      inner.setAttribute('aria-hidden', 'true');

      cover.appendChild(out);
      cover.appendChild(inner);

      /* the page inside */
      var page = el('div', 'file-body');
      page.id = 'file-body-' + i;
      page.setAttribute('role', 'region');
      page.setAttribute('aria-labelledby', 'file-tab-' + i);
      page.tabIndex = -1;
      page.setAttribute('inert', '');

      var closeBtn = el('button', 'file-close');
      closeBtn.type = 'button';
      closeBtn.setAttribute('aria-label', 'Close ' + project.title);
      closeBtn.innerHTML = ICON.close;
      page.appendChild(closeBtn);

      var media = mediaOf(project);
      var video = project.video && project.video.src ? project.video : null;

      if (media || video) {
        var fig = el('figure', 'file-media');
        if (video) {
          var vid = document.createElement('video');
          vid.muted = true;
          vid.defaultMuted = true;
          vid.loop = true;
          vid.playsInline = true;
          vid.setAttribute('muted', '');
          vid.setAttribute('playsinline', '');
          vid.preload = 'none';
          vid.setAttribute('aria-hidden', 'true');
          vid.dataset.src = video.src;
          if (video.poster || media) vid.poster = video.poster || media.src;
          fig.appendChild(vid);
        } else {
          var img = document.createElement('img');
          img.alt = media.alt || project.title;
          img.width = 900;
          img.height = 474;
          img.decoding = 'async';
          img.loading = 'lazy';
          img.dataset.src = media.src;
          fig.appendChild(img);
        }
        page.appendChild(fig);
      }

      var copy = el('div', 'file-copy');
      if (project.kind) copy.appendChild(el('p', 'file-kicker', project.kind));
      copy.appendChild(el('h3', 'file-title', project.title));
      var meta = [project.role, project.year].filter(Boolean).join(' \u00b7 ');
      if (meta) copy.appendChild(el('p', 'file-meta', meta));
      if (project.blurb) copy.appendChild(el('p', 'file-blurb', project.blurb));

      if (project.tags && project.tags.length) {
        var tags = el('ul', 'file-tags');
        project.tags.slice(0, 4).forEach(function (tag) {
          tags.appendChild(el('li', null, tag));
        });
        copy.appendChild(tags);
      }
      page.appendChild(copy);

      var foot = el('div', 'file-foot');
      var links = el('div', 'file-links');
      linksOf(project).forEach(function (link) {
        var a = document.createElement('a');
        a.href = link.href;
        if (/^https?:/i.test(link.href)) { a.target = '_blank'; a.rel = 'noopener'; }
        a.appendChild(document.createTextNode(link.label || 'View project'));
        var arrow = el('span', null, '\u2197');
        arrow.setAttribute('aria-hidden', 'true');
        a.appendChild(arrow);
        links.appendChild(a);
      });

      var nav = el('div', 'file-nav');
      var prev = el('button', null);
      prev.type = 'button';
      prev.setAttribute('aria-label', 'Previous file');
      prev.innerHTML = ICON.prev;
      var count = el('span', 'file-count', pad(i + 1) + ' / ' + pad(N));
      var next = el('button', null);
      next.type = 'button';
      next.setAttribute('aria-label', 'Next file');
      next.innerHTML = ICON.next;
      nav.appendChild(prev);
      nav.appendChild(count);
      nav.appendChild(next);

      foot.appendChild(links);
      foot.appendChild(nav);
      page.appendChild(foot);

      var spine = el('span', 'file-spine');
      spine.setAttribute('aria-hidden', 'true');
      var shadow = el('span', 'file-shadow');
      shadow.setAttribute('aria-hidden', 'true');
      var halo = el('span', 'file-halo');
      halo.setAttribute('aria-hidden', 'true');

      li.appendChild(shadow);
      li.appendChild(halo);
      li.appendChild(cover);
      li.appendChild(page);
      li.appendChild(spine);

      frag.appendChild(li);

      var entry = {
        i: i,
        el: li,
        cover: cover,
        page: page,
        media: page.querySelector('img, video'),
        project: project
      };
      files.push(entry);
      byIndex[i] = entry;

      /* clicks are resolved by the stage (see below): Chrome's hit test can
         report the wrong file for 3D-transformed covers */
      closeBtn.addEventListener('click', function () { close(); });
      prev.addEventListener('click', function () { step(-1); });
      next.addEventListener('click', function () { step(1); });
      page.addEventListener('keydown', trapKey);
      li.addEventListener('pointerenter', function () { warm(entry); });
      cover.addEventListener('focus', function () { warm(entry); });
    });

    rack.appendChild(frag);
    rack.setAttribute('role', 'list');
    root.classList.add('is-built');
  }

  /* ---------- media: load on open, release on close ---------- */

  function warm(entry) {
    var node = entry.media;
    if (!node || node.tagName !== 'IMG' || node.dataset.warm) return;
    node.dataset.warm = '1';
    var pre = new Image();
    pre.src = node.dataset.src;
  }

  function loadMedia(entry) {
    var node = entry.media;
    if (!node) return;
    if (!node.getAttribute('src')) node.src = node.dataset.src;
    if (node.tagName === 'VIDEO') {
      var playback = node.play();
      if (playback && playback.catch) playback.catch(function () {});
    }
  }

  function pauseMedia(entry) {
    var node = entry.media;
    if (node && node.tagName === 'VIDEO') node.pause();
  }

  function releaseMedia(entry) {
    var node = entry.media;
    if (!node || node.tagName !== 'VIDEO') return;
    node.pause();
    node.removeAttribute('src');
    node.load();
  }

  /* ---------- open / close / step ---------- */

  function open(index) {
    if (index < 0 || index >= N) return;
    build();

    var entry = byIndex[index];
    if (!entry) return;

    var was = openIndex;
    if (was === index) return;

    clearTimeout(closeT);
    clearTimeout(movingT);

    if (was >= 0) {
      var old = byIndex[was];
      old.el.classList.remove('is-open');
      old.cover.setAttribute('aria-expanded', 'false');
      releaseMedia(old);
      setTimeout(function () {
        if (openIndex !== was) old.page.setAttribute('inert', '');
        old.el.classList.remove('is-moving');
      }, 800);
    }

    openIndex = index;
    lastFocus = entry.cover;
    root.classList.add('is-open');

    entry.el.removeAttribute('inert');
    entry.el.classList.add('is-open');
    entry.el.classList.add('is-moving');
    entry.cover.setAttribute('aria-expanded', 'true');
    entry.page.removeAttribute('inert');
    loadMedia(entry);

    /* while a file is open the others are out of play: no click, no focus,
       no hover. Only the X (or Esc) closes it. */
    for (var k = 0; k < files.length; k++) {
      if (files[k].i !== index) files[k].el.setAttribute('inert', '');
    }

    requestAnimationFrame(function () {
      if (!entry.page.contains(document.activeElement)) {
        entry.page.focus({ preventScroll: true });
      }
    });

    movingT = setTimeout(function () { entry.el.classList.remove('is-moving'); }, 920);

    document.addEventListener('keydown', onOpenKey);

    emit('work-open', { index: index, id: entry.project.id || 'file-' + index });
  }

  function close() {
    if (openIndex < 0) return;

    var index = openIndex;
    var entry = byIndex[index];
    openIndex = -1;

    clearTimeout(closeT);

    root.classList.remove('is-open');
    entry.el.classList.remove('is-open');
    entry.cover.setAttribute('aria-expanded', 'false');
    releaseMedia(entry);

    for (var k = 0; k < files.length; k++) files[k].el.removeAttribute('inert');

    document.removeEventListener('keydown', onOpenKey);

    var target = lastFocus || entry.cover;
    target.focus({ preventScroll: true });

    closeT = setTimeout(function () {
      if (openIndex < 0) entry.page.setAttribute('inert', '');
    }, 800);

    emit('work-close', { index: index, id: entry.project.id || 'file-' + index });
  }

  function step(dir) {
    if (openIndex < 0) return;
    open((openIndex + dir + N) % N);
  }

  function onOpenKey(event) {
    if (openIndex < 0) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    if (event.metaKey || event.ctrlKey || event.altKey) return;

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  }

  /* keep Tab inside the open file */
  function focusables(page) {
    var nodes = page.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
    return Array.prototype.filter.call(nodes, function (node) {
      return node.offsetParent !== null || node === document.activeElement;
    });
  }

  function trapKey(event) {
    if (event.key !== 'Tab' || openIndex < 0) return;

    var page = files[openIndex].page;
    var list = focusables(page);
    if (!list.length) return;

    var first = list[0];
    var last = list[list.length - 1];
    var active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || active === page) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* arrows move between the files while the rack has focus */
  rack.addEventListener('keydown', function (event) {
    if (openIndex >= 0) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    var key = event.key;
    if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'ArrowDown' && key !== 'ArrowUp') return;

    var found = -1;
    for (var i = 0; i < files.length; i++) {
      if (files[i].cover === document.activeElement) { found = i; break; }
    }
    if (found < 0) return;

    var dir = (key === 'ArrowRight' || key === 'ArrowDown') ? 1 : -1;
    event.preventDefault();
    files[(found + dir + N) % N].cover.focus();
  });

  /* leaving the page closes whatever is open (and stops its video) */
  document.addEventListener('click', function (event) {
    if (openIndex < 0) return;
    var a = event.target.closest && event.target.closest('a[data-p]');
    if (a) close();
  });

  document.addEventListener('visibilitychange', function () {
    if (openIndex < 0) return;
    var node = files[openIndex].media;
    if (!node || node.tagName !== 'VIDEO') return;
    if (document.hidden) node.pause();
    else {
      var playback = node.play();
      if (playback && playback.catch) playback.catch(function () {});
    }
  });

  /* ---------- pointer tilt on the whole rack ---------- */

  var tilt = { x: 0, y: 0, tx: 0, ty: 0, raf: 0 };

  function kickTilt() {
    if (!tilt.raf) tilt.raf = requestAnimationFrame(stepTilt);
  }

  function stepTilt() {
    tilt.raf = 0;
    tilt.x += (tilt.tx - tilt.x) * 0.1;
    tilt.y += (tilt.ty - tilt.y) * 0.1;
    rack.style.setProperty('--tx', tilt.x.toFixed(2) + 'deg');
    rack.style.setProperty('--ty', tilt.y.toFixed(2) + 'deg');
    if (Math.abs(tilt.tx - tilt.x) > 0.02 || Math.abs(tilt.ty - tilt.y) > 0.02) kickTilt();
  }

  if (stage) {
    stage.addEventListener('pointermove', function (event) {
      if (!fineMQ.matches || reduceMQ.matches) return;
      var rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tilt.tx = ((event.clientY - rect.top) / rect.height - 0.5) * -4;
      tilt.ty = ((event.clientX - rect.left) / rect.width - 0.5) * 7;
      kickTilt();
    }, { passive: true });

    stage.addEventListener('pointerleave', function () {
      tilt.tx = 0;
      tilt.ty = 0;
      kickTilt();
    }, { passive: true });

    /* Chrome's compositor mis-hit-tests 3D-transformed children, so the left
       files never receive the pointer even though they are painted there.
       The stage resolves the pointer itself instead: each file owns the strip
       from its own left edge to the next file's, which is exactly the visible
       width of the file in the rack. */
    function fileAt(clientX, clientY) {
      if (!files.length) return -1;

      /* on a phone the files are a deck stacked in depth, so each one owns the
         band from its own top edge down to the next tab: tap a tab, get that
         project, even though the cards lie on top of one another */
      if (deckMQ.matches) {
        var card = -1, cardTop = -Infinity;
        for (var d = 0; d < files.length; d++) {
          var cb = files[d].el.getBoundingClientRect();
          if (!cb.width) continue;
          if (clientX < cb.left - 2 || clientX > cb.right + 2) continue;
          if (cb.top <= clientY + 2 && cb.top > cardTop) { cardTop = cb.top; card = files[d].i; }
        }
        return card;
      }

      var best = -1;
      var bestLeft = -Infinity;
      var bestTop = -Infinity;
      var strip = -1;
      var stripLeft = -Infinity;
      var top = Infinity;
      var bottom = -Infinity;
      for (var k = 0; k < files.length; k++) {
        var box = files[k].el.getBoundingClientRect();
        if (!box.width) continue;
        if (box.top < top) top = box.top;
        if (box.bottom > bottom) bottom = box.bottom;
        if (box.left <= clientX + 2 && box.left > stripLeft) {
          stripLeft = box.left;
          strip = files[k].i;
        }
        var inside = clientX >= box.left - 2 && clientX <= box.right + 2 &&
          clientY >= box.top - 2 && clientY <= box.bottom + 2;
        if (inside && (box.left > bestLeft || (box.left === bestLeft && box.top > bestTop))) {
          bestLeft = box.left;
          bestTop = box.top;
          best = files[k].i;
        }
      }
      if (best >= 0) return best;
      if (strip < 0 || clientY < top || clientY > bottom) return -1;
      return strip;
    }

    var hovIndex = -1;
    function setHover(index) {
      if (index === hovIndex) return;
      hovIndex = index;
      for (var k = 0; k < files.length; k++) {
        files[k].el.classList.toggle('is-hov', files[k].i === index);
      }
      root.classList.toggle('is-pointing', index >= 0);
    }

    stage.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.closest) return;

      /* a touch browser can report the wrong element for a tap on the open
         page, so a tap on the X closes even when it is not the target */
      if (openIndex >= 0) {
        var closeBtn = byIndex[openIndex].page.querySelector('.file-close');
        if (closeBtn) {
          var xb = closeBtn.getBoundingClientRect();
          if (event.clientX >= xb.left - 10 && event.clientX <= xb.right + 10 &&
              event.clientY >= xb.top - 10 && event.clientY <= xb.bottom + 10) {
            close();
          }
        }
        return;                        // open: only the X closes it
      }

      if (target.closest('.file-body')) return;

      var index;
      var cover = target.closest('.file-cover');
      if (reduceMQ.matches || event.detail === 0) {
        /* the accordion buttons, and keyboard activation: the target is exact */
        if (!cover) return;
        index = Number(cover.parentElement.dataset.i);
      } else {
        index = fileAt(event.clientX, event.clientY);
      }
      if (!(index >= 0)) return;
      open(index);
    });

    stage.addEventListener('pointermove', function (event) {
      if (reduceMQ.matches) return;
      if (openIndex >= 0) { setHover(-1); return; }
      if (event.target.closest && event.target.closest('.file-body')) { setHover(-1); return; }
      setHover(fileAt(event.clientX, event.clientY));
    }, { passive: true });

    stage.addEventListener('pointerleave', function () { setHover(-1); }, { passive: true });
  }

  /* ---------- resize: hold the open file steady ---------- */

  var resizeT = 0;
  function holdStill() {
    root.classList.add('is-resizing');
    clearTimeout(resizeT);
    resizeT = setTimeout(function () { root.classList.remove('is-resizing'); }, 200);
  }

  addEventListener('resize', holdStill);
  addEventListener('orientationchange', holdStill);

  /* ---------- boot: build near the viewport, play the entrance once ---------- */

  function buildNow() {
    build();
    if (reduceMQ.matches) {
      root.classList.add('is-in', 'is-live');
    }
  }

  if (!('IntersectionObserver' in window)) {
    buildNow();
    return;
  }

  var nearIO = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    nearIO.disconnect();
    buildNow();
  }, { rootMargin: '300px 0px' });
  nearIO.observe(root);

  function reveal() {
    build();
    if (reduceMQ.matches) { root.classList.add('is-in', 'is-live'); return; }
    requestAnimationFrame(function () {
      root.classList.add('is-in');
      clearTimeout(liveT);
      liveT = setTimeout(function () { root.classList.add('is-live'); }, 1500);
    });
  }

  var inIO = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    inIO.disconnect();
    reveal();
  }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });
  inIO.observe(root);

  /* Safety net: some mobile browsers deliver the first intersection callback
     late, which left the rack invisible until a reload. If the section is on
     screen by the time the page has loaded, show it now. */
  addEventListener('load', function () {
    if (root.classList.contains('is-in')) return;
    var box = root.getBoundingClientRect();
    if (box.top >= innerHeight || box.bottom <= 0) return;
    inIO.disconnect();
    reveal();
  });

  onMQ(reduceMQ, function (event) {
    if (!event.matches) return;
    close();
    tilt.tx = 0;
    tilt.ty = 0;
    rack.style.setProperty('--tx', '0deg');
    rack.style.setProperty('--ty', '0deg');
    root.classList.add('is-in', 'is-live');
  });

  function onMQ(mq, fn) {
    if (mq.addEventListener) mq.addEventListener('change', fn);
    else if (mq.addListener) mq.addListener(fn);
  }
})();
