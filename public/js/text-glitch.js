// Text glitch: the site's fade-ins become a scramble-in. Each revealed block
// starts as randomised letters and settles, left to right, into the real text.
// Exposes window.glitchText(element); CSS keeps the block hidden until its
// reveal class lands, so this only ever animates text that is already shown.
(function () {
  var UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var LOWER = 'abcdefghijklmnopqrstuvwxyz';
  var DIGITS = '0123456789';
  var MARKS = '#%&@$*+<>/[]{}?!';
  var reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  var running = new WeakMap();

  function glyph(ch, seed) {
    var pool = MARKS;
    if (ch >= 'a' && ch <= 'z') pool = LOWER;
    else if (ch >= 'A' && ch <= 'Z') pool = UPPER;
    else if (ch >= '0' && ch <= '9') pool = DIGITS;
    return pool.charAt(seed % pool.length);
  }

  function hash(a, b, salt) {
    var h = (a * 374761393 + b * 668265263 + salt * 1013904223) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return h >>> 0;
  }

  /* every readable text node inside the block, skipping chrome and hidden copy */
  function textNodes(el) {
    var out = [];
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var parent = node.parentNode;
      if (!parent || !parent.closest) continue;
      if (!/\S/.test(node.nodeValue)) continue;
      if (parent.closest('script,style,.skip,.sr-only,[inert],[data-glitch="off"]')) continue;
      if (parent.namespaceURI === 'http://www.w3.org/2000/svg') continue;
      out.push(node);
    }
    return out;
  }

  function run(el) {
    if (!el || reduceMQ.matches) return;
    if (running.has(el)) return;
    // only text that has not been shown yet: a block that already played its
    // scramble settles instantly when it comes back into view
    if (el.hasAttribute('data-glitch-done')) return;
    var nodes = textNodes(el);
    if (!nodes.length) return;
    el.setAttribute('data-glitch-done', '');

    var plans = [];
    for (var n = 0; n < nodes.length; n++) {
      var text = nodes[n].nodeValue;
      var len = text.length;
      var thresholds = new Array(len);
      for (var i = 0; i < len; i++) {
        // left to right, with a little randomness so letters settle out of order
        thresholds[i] = Math.min(1, (0.1 + 0.9 * ((i + 1) / len)) * (0.8 + Math.random() * 0.3));
      }
      plans.push({
        text: text,
        chars: text.split(''),
        thresholds: thresholds,
        salt: (n + 1) * 7919,
        start: n * 45,
        dur: 420 + Math.min(760, len * 12)
      });
    }

    running.set(el, true);
    el.classList.add('is-glitching');
    var t0 = 0;

    function restore() {
      for (var k = 0; k < nodes.length; k++) nodes[k].nodeValue = plans[k].text;
      el.classList.remove('is-glitching');
      running.delete(el);
    }

    function frame(now) {
      if (!t0) t0 = now;
      var elapsed = now - t0;
      var step = Math.floor(elapsed / 42);
      var settled = true;

      for (var k = 0; k < nodes.length; k++) {
        var plan = plans[k];
        var p = (elapsed - plan.start) / plan.dur;
        if (p < 0) p = 0;
        else if (p > 1) p = 1;
        if (p < 1) settled = false;

        var out = '';
        for (var i = 0; i < plan.chars.length; i++) {
          var ch = plan.chars[i];
          if (p >= plan.thresholds[i] || /\s/.test(ch)) out += ch;
          else out += glyph(ch, hash(i, step, plan.salt));
        }
        if (nodes[k].nodeValue !== out) nodes[k].nodeValue = out;
      }

      if (settled || !el.isConnected) { restore(); return; }
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  window.glitchText = run;
})();
