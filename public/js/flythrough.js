/* ==========================================================
   Projects page: a scroll-driven camera flythrough.

   The section is a tall track with a sticky, full-viewport stage. Scroll
   progress flies a camera along a Catmull-Rom spline that eases to a stop in
   front of each station and glides on to the next. Panels and the space
   around them are WebGL; the copy is real DOM laid over the canvas, so it
   stays selectable, focusable and indexable.

   three.js is vendored (js/vendor/, pinned) and imported only when the
   Projects tab opens or its nav link is hovered. Reduced motion or no WebGL
   never imports it: the section is then the plain stacked list from the CSS.

   Content lives in js/projects-data.js; nothing here needs editing to add a
   project.
   ========================================================== */
(function () {
  'use strict';

  var root = document.getElementById('stack');
  var DATA = window.PROJECTS;
  if (!root || !DATA || !DATA.length) return;

  var N = DATA.length;
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var fineMQ = window.matchMedia ? window.matchMedia('(pointer: fine)') : { matches: false };
  var coarseMQ = window.matchMedia ? window.matchMedia('(pointer: coarse)') : { matches: false };

  /* ---------- scene constants ---------- */
  var SPACING = 26;        // world units between one station's camera and the next
  var VIEW_DIST = 13;      // camera distance to a panel at its station
                           // (a long dolly: the panel you leave stays in frame,
                           // shrinking into fog, instead of filling the screen)
  var PANEL_W = 5;         // design width of the main panel
  var FOV = 42;            // vertical field of view (deg)
  var DWELL = 0.055;       // share of the scroll held at a station
  var TAU = 0.16;          // camera smoothing time (s)
  var SWAY = 0.24;         // pointer parallax, world units

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smoothstep(a, b, x) {
    var t = clamp01((x - a) / ((b - a) || 1));
    return t * t * (3 - 2 * t);
  }
  function smoother(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function isExternal(href) {
    try { return new URL(href, location.href).origin !== location.origin; }
    catch (e) { return false; }
  }
  function onMQ(mq, fn) {
    if (!mq) return;
    if (mq.addEventListener) mq.addEventListener('change', fn);
    else if (mq.addListener) mq.addListener(fn);
  }
  function noop() {}
  function idle(fn) { (window.requestIdleCallback || function (f) { setTimeout(f, 220); })(fn); }

  /* Cached copies of projects-data.js may predate `media`; keep the page working. */
  function mediaOf(p) {
    if (p.media && p.media.length) return p.media;
    if (p.image && p.image.src) {
      return [{ src: p.image.src, alt: p.image.alt || '', aspect: 16 / 10 }];
    }
    return [{ src: '', alt: '' }];
  }
  function aspectOf(m) {
    var a = m && m.aspect;
    return a > 0 ? a : 16 / 10;
  }

  /* ---------- DOM: stations, copy, progress nav ---------- */
  var stations = [];
  var ticks = [];
  var stage, track, copy, nav;

  buildDom();

  function buildDom() {
    root.classList.add('ft');
    root.classList.add('is-list');
    root.setAttribute('aria-label', 'Projects');
    root.replaceChildren();

    var heading = el('h1', 'sr-only', 'Projects');

    track = el('div', 'ft-track');
    stage = el('div', 'ft-stage');
    copy = el('div', 'ft-copy');
    nav = el('nav', 'ft-nav');
    nav.setAttribute('aria-label', 'Project navigation');

    DATA.forEach(function (project, index) {
      var station = el('article', 'ft-station');
      station.dataset.i = index;
      station.setAttribute('aria-labelledby', 'ft-title-' + index);

      var first = mediaOf(project)[0];
      var figure = el('figure', 'ft-figure');
      figure.style.aspectRatio = String(aspectOf(first));
      var img = el('img');
      img.src = first.src || '';
      img.alt = first.alt || '';
      img.decoding = 'async';
      img.loading = index < 2 ? 'eager' : 'lazy';
      figure.appendChild(img);

      var text = el('div', 'ft-text');

      var kicker = el('p', 'ft-kicker');
      kicker.appendChild(el('b', null, pad(index + 1)));
      if (project.kind) kicker.appendChild(el('span', null, project.kind));

      var title = el('h2', 'ft-title', project.title || '');
      title.id = 'ft-title-' + index;

      var blurb = el('p', 'ft-blurb', project.blurb || '');

      var foot = el('div', 'ft-foot');
      var meta = el('dl', 'ft-meta');
      if (project.role) meta.appendChild(metaRow('Role', project.role));
      if (project.year) meta.appendChild(metaRow('Year', project.year));
      foot.appendChild(meta);

      if (project.tags && project.tags.length) {
        var tags = el('ul', 'ft-tags');
        tags.setAttribute('aria-label', 'Technologies and skills');
        project.tags.forEach(function (tag) { tags.appendChild(el('li', null, tag)); });
        foot.appendChild(tags);
      }

      var links = el('div', 'ft-links');
      var linkData = (project.links && project.links.length)
        ? project.links
        : (project.href ? [{ label: project.linkLabel || 'View project', href: project.href }] : []);
      linkData.forEach(function (link) {
        if (!link || !link.href) return;
        var a = el('a', 'ft-link', link.label || 'View project');
        a.href = link.href;
        if (isExternal(link.href)) {
          a.target = '_blank';
          a.rel = 'noopener';
          a.appendChild(el('span', 'sr-only', ' (opens in a new tab)'));
        }
        var arrow = el('span', null, '\u2197');
        arrow.setAttribute('aria-hidden', 'true');
        a.appendChild(arrow);
        links.appendChild(a);
      });
      if (links.childNodes.length) foot.appendChild(links);

      text.appendChild(kicker);
      text.appendChild(title);
      if (project.blurb) text.appendChild(blurb);
      text.appendChild(foot);

      station.appendChild(figure);
      station.appendChild(text);
      copy.appendChild(station);
      stations.push(station);
    });

    var list = el('ol', 'ft-ticks');
    DATA.forEach(function (project, index) {
      var item = el('li');
      var button = el('button', null, pad(index + 1));
      button.type = 'button';
      button.dataset.go = index;
      button.tabIndex = index === 0 ? 0 : -1;
      button.setAttribute('aria-label', 'Go to project ' + (index + 1) + ': ' + (project.title || ''));
      item.appendChild(button);
      list.appendChild(item);
      ticks.push(button);
    });

    var bar = el('span', 'ft-bar');
    bar.setAttribute('aria-hidden', 'true');
    bar.appendChild(el('i'));

    nav.appendChild(list);
    nav.appendChild(bar);

    stage.appendChild(copy);
    stage.appendChild(nav);
    track.appendChild(stage);
    root.appendChild(heading);
    root.appendChild(track);
  }

  function metaRow(key, value) {
    var row = el('div');
    row.appendChild(el('dt', null, key));
    row.appendChild(el('dd', null, value));
    return row;
  }

  /* ---------- scroll state ---------- */
  var anchors = DATA.map(function (_, i) { return N === 1 ? 0.5 : i / (N - 1); });
  var state = { p: 0, active: -1, start: 0, range: 1, inView: true, pinned: false };
  var phase = 'hold';
  var heldIndex = 0;
  var synced = false;

  function pageActive() {
    var page = document.getElementById('projects');
    return !!page && page.classList.contains('active');
  }

  function nearest(p) {
    var best = 0;
    var bestD = Infinity;
    for (var i = 0; i < N; i++) {
      var d = Math.abs(p - anchors[i]);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  // The copy changes as the camera turns away from a station's panel, not at
  // the midpoint between stations, so the text always describes the work that
  // is actually on screen.
  function activeIndex(p) {
    return nearest(Math.min(1, p + 0.035));
  }

  function targetP() {
    return clamp01(((window.scrollY || window.pageYOffset || 0) - state.start) / state.range);
  }

  function measure(keepProgress) {
    if (!stage || !stage.offsetHeight) return;
    var before = state.range;
    var rect = track.getBoundingClientRect();
    var scroll = window.scrollY || window.pageYOffset || 0;
    state.start = rect.top + scroll;
    state.range = Math.max(1, track.offsetHeight - stage.offsetHeight);
    state.pinned = rect.top <= 0.5 && rect.bottom >= stage.offsetHeight - 0.5;

    // A resize changes the section's height, so hold the same moment of the
    // flythrough instead of jumping as the scroll range changes under you.
    if (keepProgress && state.pinned && Math.abs(state.range - before) > 2) {
      window.scrollTo(0, Math.max(0, state.start + state.p * state.range));
    }
  }

  function goTo(index, smooth) {
    var top = state.start + anchors[index] * state.range;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: smooth && !reduceMQ.matches ? 'smooth' : 'auto'
    });
  }

  /* ---------- copy state ---------- */
  function setActive(index, force) {
    if (!force && index === state.active) return;
    state.active = index;
    root.dataset.station = String(index);

    for (var i = 0; i < stations.length; i++) {
      stations[i].classList.toggle('on', i === index);
    }
    if (window.glitchText && stations[index]) window.glitchText(stations[index]);
    for (var k = 0; k < ticks.length; k++) {
      var on = k === index;
      ticks[k].tabIndex = on ? 0 : -1;
      if (on) ticks[k].setAttribute('aria-current', 'true');
      else ticks[k].removeAttribute('aria-current');
    }
    syncVideos();
  }

  function emit(name, detail) {
    if (!built || !pageActive() || reduceMQ.matches) return;
    document.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }

  function updatePhase(p) {
    var index = nearest(p);
    var holding = Math.abs(p - anchors[index]) <= DWELL;
    var next = holding ? 'hold' : 'travel';
    if (next === phase) return;
    phase = next;
    if (next === 'hold') {
      heldIndex = index;
      emit('project-step', { index: index, total: N });
    } else {
      emit('project-travel', { from: heldIndex, to: index });
    }
  }

  /* ---------- keyboard and click navigation ---------- */
  nav.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('button[data-go]');
    if (button) goTo(+button.dataset.go, true);
  });

  nav.addEventListener('keydown', function (event) {
    var button = event.target.closest && event.target.closest('button[data-go]');
    if (!button) return;
    var i = +button.dataset.go;
    var next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (i + 1) % N;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (i - 1 + N) % N;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = N - 1;
    if (next === null) return;
    event.preventDefault();
    ticks[next].focus();
    goTo(next, true);
  });

  // Tab reaches the links in every station, so a covered station must come forward.
  root.addEventListener('focusin', function (event) {
    if (!root.classList.contains('is-live')) return;
    var station = event.target.closest && event.target.closest('.ft-station');
    if (!station) return;
    var index = +station.dataset.i;
    if (index === state.active) return;
    goTo(index, false);
    setActive(index, true);   // the copy follows focus at once; the camera eases over
  });

  /* ---------- three.js ---------- */
  var T = null;
  var built = false;
  var live = false;
  var threePromise = null;

  var renderer = null;
  var scene = null;
  var camera = null;
  var curve = null;
  var canvasEl = null;
  var sio = null;

  var stationsData = [];
  var panels = [];
  var arcU = [];
  var dust = null;
  var floor = null;

  var geoPlane = null;
  var geoBag = [];
  var matBag = [];
  var texBag = [];
  var texGlow = null;
  var texVignette = null;
  var texDust = null;
  var texGrid = null;
  var glowMat = null;
  var dustMat = null;
  var floorMat = null;

  var tmpPos = null, tmpAhead = null, tmpLook = null;
  var tmpT1 = null, tmpT2 = null, tmpFwd = null, tmpDelta = null;

  var running = false;
  var raf = 0;
  var last = 0;
  var pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  function hasWebGL() {
    try {
      var probe = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (probe.getContext('webgl2') || probe.getContext('webgl')));
    } catch (e) { return false; }
  }

  function loadThree() {
    if (!threePromise) {
      threePromise = import('/js/vendor/three.module.min.js').then(function (mod) {
        T = mod;
        return mod;
      }).catch(function (error) {
        threePromise = null;
        throw error;
      });
    }
    return threePromise;
  }

  // Prefetch the module when the Projects link is about to be used.
  document.addEventListener('pointerover', function (event) {
    var link = event.target.closest && event.target.closest('a[data-p="projects"]');
    if (link && !reduceMQ.matches && hasWebGL()) loadThree().catch(noop);
  }, { passive: true });

  function startLive() {
    if (live || built) return;
    if (reduceMQ.matches || !hasWebGL()) { showList(); return; }
    live = true;
    loadThree().then(function () {
      if (!live || reduceMQ.matches) return;
      buildScene();
      if (!built) { showList(); return; }
      root.classList.add('is-live');
      root.classList.remove('is-list');
      root.style.setProperty('--n', String(N));
      resize();
      state.p = targetP();
      synced = true;
      setActive(activeIndex(state.p), true);
      observeStage();
      start();
    }).catch(function () {
      live = false;
      showList();
    });
  }

  function showList() {
    live = false;
    pause();
    disposeScene();
    root.classList.remove('is-live');
    root.classList.add('is-list');
  }

  /* ---------- build ---------- */
  function buildScene() {
    if (built) return;
    built = true;

    var bg = cssVar('--bg', '#121214');

    scene = new T.Scene();
    scene.fog = new T.FogExp2(new T.Color(bg), 0.021);

    camera = new T.PerspectiveCamera(FOV, 1.6, 0.1, 220);
    camera.position.set(0, 0, 0);

    canvasEl = document.createElement('canvas');
    canvasEl.className = 'ft-canvas';
    canvasEl.setAttribute('aria-hidden', 'true');
    renderer = new T.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setClearColor(new T.Color(bg), 0);
    stage.insertBefore(canvasEl, copy);

    canvasEl.addEventListener('webglcontextlost', function (event) {
      event.preventDefault();
      showList();
    }, false);

    tmpPos = new T.Vector3();
    tmpAhead = new T.Vector3();
    tmpLook = new T.Vector3();
    tmpT1 = new T.Vector3();
    tmpT2 = new T.Vector3();
    tmpFwd = new T.Vector3();
    tmpDelta = new T.Vector3();

    geoPlane = new T.PlaneGeometry(1, 1);
    geoBag.push(geoPlane);

    texGlow = makeGlowTexture();
    texVignette = makeVignetteTexture();
    texDust = makeDustTexture();
    texGrid = makeGridTexture();

    glowMat = new T.MeshBasicMaterial({
      map: texGlow, transparent: true, opacity: 0.14,
      depthWrite: false, blending: T.AdditiveBlending
    });
    matBag.push(glowMat);

    buildStations();
    buildDust();
    buildFloor();
    applyTheme();

    // Textures: the first two stations now, the rest when the browser is idle.
    panels.forEach(function (panel, index) { if (index < 2) panel.load(); });
    idle(function () {
      panels.forEach(function (panel, index) { if (index >= 2) panel.load(); });
    });
  }

  function buildStations() {
    var points = [];
    stationsData = DATA.map(function (project, index) {
      var cam = project.camera && project.camera.position ? project.camera : autoCamera(index);
      var position = new T.Vector3().fromArray(cam.position);
      var lookAt = new T.Vector3().fromArray(
        cam.lookAt || [position.x, position.y, position.z - VIEW_DIST]
      );

      var dir = lookAt.clone().sub(position);
      if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
      dir.normalize();

      var right = new T.Vector3().crossVectors(dir, new T.Vector3(0, 1, 0));
      if (right.lengthSq() < 1e-6) right.set(1, 0, 0); else right.normalize();
      var up = new T.Vector3().crossVectors(right, dir).normalize();

      points.push(position);
      return { pos: position, look: lookAt, right: right, up: up };
    });

    if (N > 1) {
      curve = new T.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
      arcU = arcParams(curve, N);
    } else {
      curve = null;
      arcU = [0];
    }

    var maxAniso = renderer.capabilities.getMaxAnisotropy();

    DATA.forEach(function (project, index) {
      var group = new T.Group();
      scene.add(group);

      var items = mediaOf(project);
      var panel = { group: group, center: new T.Vector3(), mats: [], layers: [], loaded: false };
      panel.load = noop;

      items.forEach(function (media, layer) {
        var span = layer === 0 ? 1 : (media.span > 0 ? media.span : 0.34);
        var w = PANEL_W * span;
        var h = w / aspectOf(media);
        var at = media.at || (layer === 0 ? [0, 0] : [-0.34, -0.32]);
        var depth = layer === 0 ? 0 : (media.depth != null ? media.depth : 0.55);

        var holder = new T.Group();
        holder.position.set(at[0] * PANEL_W, at[1] * PANEL_W, depth);
        group.add(holder);

        var glow = new T.Mesh(geoPlane, glowMat);
        glow.scale.set(w * 1.7, h * 1.95, 1);
        glow.position.z = -0.18;
        glow.renderOrder = 2;
        holder.add(glow);

        var plateMat = new T.MeshBasicMaterial({
          color: '#ffffff', transparent: true, opacity: 0.12, depthWrite: false
        });
        // (recoloured for the theme in applyTheme; `plate:true` marks it for that)
        matBag.push(plateMat);
        var plate = new T.Mesh(geoPlane, plateMat);
        plate.scale.set(w * 1.008, h * 1.014, 1);
        plate.position.z = -0.05;
        plate.renderOrder = 3;
        holder.add(plate);

        var mediaMat = new T.MeshBasicMaterial({
          transparent: true, depthWrite: true, side: T.FrontSide
        });
        matBag.push(mediaMat);
        var mesh = new T.Mesh(geoPlane, mediaMat);
        mesh.scale.set(w, h, 1);
        mesh.renderOrder = 4;
        mesh.visible = false;
        holder.add(mesh);

        var vignetteMat = new T.MeshBasicMaterial({
          map: texVignette, transparent: true, depthWrite: false, opacity: 1
        });
        matBag.push(vignetteMat);
        var vignette = new T.Mesh(geoPlane, vignetteMat);
        vignette.scale.set(w, h, 1);
        vignette.position.z = 0.01;
        vignette.renderOrder = 5;
        holder.add(vignette);

        panel.mats.push({ m: mediaMat, base: 1 });
        panel.mats.push({ m: plateMat, base: 0.12, plate: true });
        panel.mats.push({ m: vignetteMat, base: 1 });

        if (media.src) {
          panel.layers.push(function () {
            var texture = new T.TextureLoader().load(media.src, function (tex) {
              tex.colorSpace = T.SRGBColorSpace;
              tex.anisotropy = maxAniso;
              if (layer === 0 && panel.video && panel.videoTex) return;   // the video won
              mediaMat.map = tex;
              mediaMat.needsUpdate = true;
              mesh.visible = true;
              if (layer === 0) root.classList.add('is-ready');
            }, undefined, noop);
            texBag.push(texture);
          });
        }

        if (layer === 0) {
          panel.mediaMat = mediaMat;
          panel.mediaMesh = mesh;
          panel.load = function () {
            if (panel.loaded) return;
            panel.loaded = true;
            panel.layers.forEach(function (fn) { fn(); });
          };
        }
      });

      if (project.video && project.video.src) {
        panel.videoSpec = project.video;
      }

      panels.push(panel);
    });
  }

  function autoCamera(index) {
    var x = Math.sin(index * 2.05) * 1.15;
    var y = Math.cos(index * 1.7) * 0.26;
    var z = -index * SPACING;
    return { position: [x, y, z], lookAt: [x, y, z - VIEW_DIST] };
  }

  function arcParams(cv, count) {
    var steps = 400;
    var lengths = [0];
    var prev = cv.getPoint(0);
    var total = 0;
    for (var s = 1; s <= steps; s++) {
      var point = cv.getPoint(s / steps);
      total += point.distanceTo(prev);
      prev = point;
      lengths[s] = total;
    }
    var out = [];
    for (var i = 0; i < count; i++) {
      var t = count === 1 ? 0 : i / (count - 1);
      var f = t * steps;
      var k = Math.floor(f);
      var r = f - k;
      var a = lengths[k] || 0;
      var b = lengths[Math.min(steps, k + 1)];
      out.push(total ? (a + (b - a) * r) / total : 0);
    }
    return out;
  }

  function buildDust() {
    var count = 240;
    var spread = 34;
    var length = (N - 1) * SPACING + 80;
    var positions = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() * 2 - 1) * spread;
      positions[i * 3 + 1] = (Math.random() * 2 - 1) * 10 + 1;
      positions[i * 3 + 2] = 18 - Math.random() * length;
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(positions, 3));
    geoBag.push(geo);

    dustMat = new T.PointsMaterial({
      map: texDust, color: '#ffffff', size: 0.075, sizeAttenuation: true,
      transparent: true, opacity: 0.34, depthWrite: false, alphaTest: 0.02
    });
    matBag.push(dustMat);
    dust = new T.Points(geo, dustMat);
    scene.add(dust);
  }

  function buildFloor() {
    var length = (N - 1) * SPACING + 160;
    var geo = new T.PlaneGeometry(spreadFloor() * 2, length);
    geoBag.push(geo);

    var tex = texGrid.clone();
    tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(spreadFloor() * 2 / 4, length / 4);
    tex.colorSpace = T.SRGBColorSpace;
    texBag.push(tex);

    floorMat = new T.MeshBasicMaterial({
      map: tex, color: '#ffffff', transparent: true, opacity: 0.08, depthWrite: false
    });
    matBag.push(floorMat);

    floor = new T.Mesh(geo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -6, -((N - 1) * SPACING) / 2 - 18);
    scene.add(floor);
  }

  function spreadFloor() { return 120; }

  /* ---------- generated textures (nothing extra to download) ---------- */
  function makeCanvas(size) {
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    return canvas;
  }

  function makeGlowTexture() {
    var size = 256;
    var canvas = makeCanvas(size);
    var ctx = canvas.getContext('2d');
    var grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,.55)');
    grad.addColorStop(0.4, 'rgba(255,255,255,.2)');
    grad.addColorStop(0.72, 'rgba(255,255,255,.045)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    var tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    texBag.push(tex);
    return tex;
  }

  function makeVignetteTexture() {
    var size = 256;
    var canvas = makeCanvas(size);
    var ctx = canvas.getContext('2d');
    var grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.28, size / 2, size / 2, size * 0.72);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.05)');
    grad.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    var tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    texBag.push(tex);
    return tex;
  }

  function makeDustTexture() {
    var size = 32;
    var canvas = makeCanvas(size);
    var ctx = canvas.getContext('2d');
    var grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,.9)');
    grad.addColorStop(0.4, 'rgba(255,255,255,.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    var tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    texBag.push(tex);
    return tex;
  }

  function makeGridTexture() {
    var size = 256;
    var canvas = makeCanvas(size);
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(1, size);
    ctx.moveTo(0, 1);
    ctx.lineTo(size, 1);
    ctx.stroke();
    var tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    texBag.push(tex);
    return tex;
  }

  /* ---------- layout: frame each panel for the current viewport ---------- */
  function applyFraming(width, height) {
    if (!panels.length) return;
    var aspect = width / height;
    var tanV = Math.tan((FOV * Math.PI) / 360);
    var tanH = tanV * aspect;

    for (var i = 0; i < panels.length; i++) {
      var s = stationsData[i];
      var base = aspectOf(mediaOf(DATA[i])[0]);
      var scale, sx, sy;

      if (aspect >= 1.05) {
        // Work on the right, copy on the left. The panel covers ~47% of the
        // width, and never more than ~62% of the height.
        var targetW = 0.47 * 2 * VIEW_DIST * tanH;
        var maxH = 0.62 * 2 * VIEW_DIST * tanV;
        if (targetW / base > maxH) targetW = maxH * base;
        scale = targetW / PANEL_W;
        sx = (2 * 0.69 - 1) * tanH * VIEW_DIST;
        sy = (1 - 2 * 0.38) * tanV * VIEW_DIST;
      } else {
        // Portrait: panel above, copy below. The panel takes the band that is
        // actually free above the copy instead of a fixed third of the screen,
        // so a longer blurb or a shorter visible viewport (a phone's URL bar)
        // can never push the text up under the panel.
        var station = stations[i];
        var text = station ? station.querySelector('.ft-text') : null;
        var cs = station ? getComputedStyle(station) : null;
        var padTop = cs ? parseFloat(cs.paddingTop) || 0 : 0;
        var padBottom = cs ? parseFloat(cs.paddingBottom) || 0 : 0;
        var copyH = text ? text.offsetHeight : 0;
        var breathing = Math.max(20, height * 0.04);
        var topPx = padTop + breathing;
        var bottomPx = height - padBottom - copyH - breathing;

        if (bottomPx - topPx < height * 0.16) {
          // nothing left to frame into (very short screen): keep the panel up
          topPx = height * 0.14;
          bottomPx = height * 0.56;
        }

        var mid = (topPx + bottomPx) / 2 / height;
        var bandH = Math.max(0.12, (bottomPx - topPx) / height);
        var panelW = 0.88 * 2 * VIEW_DIST * tanH;
        // 0.94: the panel is a tilted plane, so its projected bottom edge sits
        // a little lower than its height suggests
        var maxH = bandH * 2 * VIEW_DIST * tanV * 0.94;
        if (panelW / base > maxH) panelW = maxH * base;
        scale = panelW / PANEL_W;
        sx = 0;
        sy = (1 - 2 * mid) * tanV * VIEW_DIST;
      }

      var group = panels[i].group;
      group.scale.setScalar(scale);
      group.position.copy(s.look).addScaledVector(s.right, sx).addScaledVector(s.up, sy);
      // Face the station's camera, plus a couple of degrees of yaw so the
      // panel still reads as an object in the room rather than a decal.
      group.lookAt(s.pos);
      group.rotateY((i % 2 ? -1 : 1) * 0.04);
      panels[i].center.copy(group.position);
    }
  }

  /* ---------- theme ---------- */
  function cssVar(name, fallback) {
    var value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return value || fallback;
  }

  function isDark() {
    var set = document.documentElement.getAttribute('data-theme');
    if (set === 'dark' || set === 'light') return set === 'dark';
    return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function applyTheme() {
    if (!built) return;
    var bg = cssVar('--bg', '#121214');
    var ink = cssVar('--fg', '#f5f5f7');
    var dark = isDark();

    scene.fog.color.set(bg);
    renderer.setClearColor(new T.Color(bg), 0);

    dustMat.color.set(dark ? '#ffffff' : ink);
    dustMat.opacity = dark ? 0.4 : 0.26;

    floorMat.color.set(dark ? '#ffffff' : ink);
    floorMat.opacity = dark ? 0.06 : 0.045;

    glowMat.color.set(dark ? '#ffffff' : '#000000');
    glowMat.opacity = dark ? 0.16 : 0.1;
    glowMat.blending = dark ? T.AdditiveBlending : T.NormalBlending;
    glowMat.needsUpdate = true;

    for (var i = 0; i < panels.length; i++) {
      var mats = panels[i].mats;
      for (var k = 0; k < mats.length; k++) {
        if (mats[k].plate) {
          mats[k].m.color.set(dark ? '#ffffff' : ink);
          mats[k].base = dark ? 0.13 : 0.07;
        }
      }
    }
  }

  /* ---------- per-frame ---------- */
  function uAt(p) {
    if (!curve) return 0;
    if (p <= 0) return arcU[0];
    if (p >= anchors[N - 1]) return arcU[N - 1];

    // The first station has no plateau: the page opens parked in front of it, so
    // any scroll at all should start the flight instead of eating a slice of
    // dead scroll. Every other station keeps its dwell on both sides.
    var from = anchors[0];
    for (var i = 0; i < N - 1; i++) {
      var to = anchors[i + 1] - DWELL;
      if (p <= to) {
        var t = clamp01((p - from) / Math.max(1e-6, to - from));
        // The opening leg keeps half its travel linear, so the first flick of
        // the wheel visibly moves the camera instead of easing in from a
        // standstill. Later legs leave a dwell, where a soft start reads right.
        var eased = i === 0 ? 0.5 * smoother(t) + 0.5 * t : smoother(t);
        return arcU[i] + (arcU[i + 1] - arcU[i]) * eased;
      }
      from = anchors[i + 1] + DWELL;
    }
    return 1;
  }

  function placeCamera(p) {
    var first = stationsData[0];
    var u = 0;
    var pos;
    var look;

    if (!curve) {
      pos = tmpPos.copy(first.pos);
      look = tmpLook.copy(first.look);
    } else {
      u = uAt(p);
      pos = curve.getPointAt(u, tmpPos);
      var ahead = curve.getPointAt(Math.min(1, u + 0.045), tmpAhead);
      var index = nearest(p);
      var d = Math.abs(p - anchors[index]);
      var hold = 1 - smoothstep(DWELL * 0.9, DWELL + 0.055, d);
      look = tmpLook.copy(ahead).lerp(stationsData[index].look, hold);
    }

    camera.position.copy(pos);
    camera.position.x += pointer.x * SWAY;
    camera.position.y -= pointer.y * SWAY * 0.65;
    look.x += pointer.x * SWAY * 0.3;
    look.y -= pointer.y * SWAY * 0.3;
    camera.up.set(0, 1, 0);
    camera.lookAt(look);

    if (curve) {
      var t1 = curve.getTangentAt(u, tmpT1);
      var t2 = curve.getTangentAt(Math.min(1, u + 0.02), tmpT2);
      var roll = (t2.x - t1.x) * 2.6;
      camera.rotateZ(Math.max(-0.03, Math.min(0.03, roll)));
    }
  }

  function updatePanels() {
    tmpFwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    for (var i = 0; i < panels.length; i++) {
      var panel = panels[i];
      tmpDelta.copy(panel.center).sub(camera.position);
      // A panel the camera has passed is simply gone: it slides out of frame on
      // its own, and fading it would double-expose the next panel through it.
      // The next one, still far down the corridor, fades in as you approach so
      // it never sits in the copy while you are reading a station.
      var dist = tmpDelta.length();
      // Sized off the layout, so this holds for any number of stations: at the
      // previous station the next panel is hidden, then it fades in as you set off.
      var reveal = smoothstep(SPACING + VIEW_DIST * 0.8, SPACING + VIEW_DIST * 0.35, dist);
      panel.group.visible = tmpDelta.dot(tmpFwd) > 0.5 && reveal > 0.004;
      if (!panel.group.visible) continue;
      for (var k = 0; k < panel.mats.length; k++) {
        panel.mats[k].m.opacity = reveal * panel.mats[k].base;
      }
    }
  }

  function tick(now) {
    if (!running) return;
    raf = requestAnimationFrame(tick);

    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;

    var target = targetP();
    var damp = 1 - Math.exp(-dt / 0.25);
    pointer.x += (pointer.tx - pointer.x) * damp;
    pointer.y += (pointer.ty - pointer.y) * damp;

    // The copy follows the scrollbar; the camera follows the copy, weighted
    // behind it. That way a nav jump or a long scroll updates the text at once
    // instead of waiting for the dolly to catch up.
    setActive(activeIndex(target));

    state.p += (target - state.p) * (1 - Math.exp(-dt / TAU));
    if (Math.abs(target - state.p) < 0.0002) state.p = target;

    var p = state.p;
    updatePhase(p);
    placeCamera(p);
    updatePanels();
    root.style.setProperty('--ft-p', p.toFixed(4));

    renderer.render(scene, camera);
  }

  /* ---------- loop lifecycle ---------- */
  function observeStage() {
    if (!('IntersectionObserver' in window)) { state.inView = true; return; }
    if (sio) sio.disconnect();
    sio = new IntersectionObserver(function (entries) {
      state.inView = entries[0].isIntersecting;
      if (state.inView) start();
      else pause();
    }, { rootMargin: '120px 0px' });
    sio.observe(track);
  }

  function start() {
    if (!built || running || document.hidden || !pageActive() || !stage.offsetHeight) return;
    if (!synced) { state.p = targetP(); synced = true; }
    running = true;
    last = performance.now();
    phase = Math.abs(state.p - anchors[nearest(state.p)]) <= DWELL ? 'hold' : 'travel';
    heldIndex = nearest(state.p);
    raf = requestAnimationFrame(tick);
    syncVideos();
  }

  function pause() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    pauseVideos();
  }

  /* ---------- video (only while its station is on screen) ---------- */
  function ensureVideo(panel) {
    if (panel.video || !panel.videoSpec) return;
    var video = document.createElement('video');
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.src = panel.videoSpec.src;
    panel.video = video;

    video.addEventListener('loadeddata', function () {
      try {
        var texture = new T.VideoTexture(video);
        texture.colorSpace = T.SRGBColorSpace;
        panel.videoTex = texture;
        panel.mediaMat.map = texture;
        panel.mediaMat.needsUpdate = true;
        panel.mediaMesh.visible = true;
      } catch (e) {}
    });

    var playback = video.play();
    if (playback && playback.catch) playback.catch(noop);
  }

  function syncVideos() {
    for (var i = 0; i < panels.length; i++) {
      var panel = panels[i];
      if (!panel.videoSpec) continue;
      var wanted = built && !document.hidden && pageActive() &&
        state.active === i && Math.abs(state.p - anchors[i]) <= DWELL * 2.2;
      if (wanted) {
        ensureVideo(panel);
        if (panel.video && panel.video.paused) {
          var playback = panel.video.play();
          if (playback && playback.catch) playback.catch(noop);
        }
      } else if (panel.video && !panel.video.paused) {
        panel.video.pause();
      }
    }
  }

  function pauseVideos() {
    for (var i = 0; i < panels.length; i++) {
      if (panels[i].video && !panels[i].video.paused) panels[i].video.pause();
    }
  }

  /* ---------- resize ---------- */
  function resize() {
    if (!built) return;
    var width = stage.clientWidth || root.clientWidth;
    var height = stage.clientHeight || root.clientHeight;
    if (!width || !height) return;

    var dpr = Math.min(window.devicePixelRatio || 1, coarseMQ.matches ? 1.5 : 2);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    applyFraming(width, height);
    measure(running);
  }

  /* ---------- teardown ---------- */
  function disposeScene() {
    if (!built) return;
    built = false;
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;

    for (var i = 0; i < panels.length; i++) {
      var panel = panels[i];
      if (panel.video) {
        try {
          panel.video.pause();
          panel.video.removeAttribute('src');
          panel.video.load();
        } catch (e) {}
        panel.video = null;
      }
      if (panel.videoTex) { panel.videoTex.dispose(); panel.videoTex = null; }
    }

    texBag.forEach(function (tex) { if (tex && tex.dispose) tex.dispose(); });
    matBag.forEach(function (mat) { if (mat && mat.dispose) mat.dispose(); });
    geoBag.forEach(function (geo) { if (geo && geo.dispose) geo.dispose(); });

    if (scene) scene.clear();
    if (renderer) {
      try { renderer.dispose(); } catch (e) {}
      try { if (renderer.forceContextLoss) renderer.forceContextLoss(); } catch (e) {}
    }
    if (canvasEl && canvasEl.parentNode) canvasEl.parentNode.removeChild(canvasEl);

    scene = null;
    camera = null;
    renderer = null;
    curve = null;
    canvasEl = null;
    dust = null;
    floor = null;
    glowMat = null;
    dustMat = null;
    floorMat = null;
    texGlow = texVignette = texDust = texGrid = null;
    geoPlane = null;
    geoBag = [];
    matBag = [];
    texBag = [];
    panels = [];
    stationsData = [];
    arcU = [];
    live = false;
    state.active = -1;
    state.p = 0;
    root.classList.remove('is-ready');
  }

  /* ---------- boot ---------- */
  var page = document.getElementById('projects');

  if (page) {
    new MutationObserver(function () {
      if (page.classList.contains('active')) {
        synced = false;
        if (built) {
          resize();
          start();
        } else if (!reduceMQ.matches && !live) {
          startLive();
        }
        setTimeout(function () { if (built) measure(false); }, 560);
      } else {
        pause();
      }
    }).observe(page, { attributes: true, attributeFilter: ['class'] });
  }

  var resizeRaf = 0;
  function queueResize() {
    if (!built || resizeRaf) return;
    resizeRaf = requestAnimationFrame(function () {
      resizeRaf = 0;
      resize();
    });
  }

  addEventListener('resize', queueResize);
  addEventListener('orientationchange', function () {
    if (!built) return;
    setTimeout(resize, 260);
  });

  /* On phones the visible viewport changes as the URL bar hides or shows, and
     some browsers only report that here. Without this the copy can sit framed
     for the previous height until the page is reloaded. */
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', queueResize);
  }

  /* Web fonts change the copy's height after the first frame, so reframe once
     they land instead of waiting for a manual refresh. */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { if (built) queueResize(); });
  }

  addEventListener('load', function () { if (built) measure(false); });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause();
    else if (built && pageActive()) start();
  });

  document.addEventListener('theme-change', applyTheme);

  addEventListener('pagehide', function () { disposeScene(); });

  addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    synced = false;
    if (!pageActive()) return;
    if (built) { resize(); start(); } else { startLive(); }
  });

  addEventListener('pointermove', function (event) {
    if (!fineMQ.matches) return;
    var w = window.innerWidth || 1;
    var h = window.innerHeight || 1;
    pointer.tx = Math.max(-1, Math.min(1, (event.clientX / w) * 2 - 1));
    pointer.ty = Math.max(-1, Math.min(1, (event.clientY / h) * 2 - 1));
  }, { passive: true });

  onMQ(fineMQ, function (event) {
    if (!event.matches) { pointer.tx = 0; pointer.ty = 0; }
  });

  onMQ(reduceMQ, function () {
    if (reduceMQ.matches) {
      showList();
    } else if (!built && pageActive()) {
      startLive();
    }
  });

  // The page may already be open (a direct visit to /projects).
  if (pageActive()) {
    if (reduceMQ.matches || !hasWebGL()) showList();
    else startLive();
  }
})();
