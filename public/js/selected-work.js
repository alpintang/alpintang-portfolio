/* Home page: builds the "Selected work" rows from window.SELECTED_WORK
   in js/projects-data.js. Edit that table, not this file. */
(function () {
  var list = document.querySelector('.work-list');
  var data = window.SELECTED_WORK;
  if (!list || !data || !data.length) return;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  var frag = document.createDocumentFragment();

  data.forEach(function (item, i) {
    var a = document.createElement('a');
    a.href = item.href;
    if (item.external !== false) {
      a.target = '_blank';
      a.rel = 'noopener';
    }

    var main = el('span', 'w-main');
    main.appendChild(el('strong', null, item.title));
    main.appendChild(el('span', null, item.meta));

    a.appendChild(el('span', 'w-num', (i + 1 < 10 ? '0' : '') + (i + 1)));
    a.appendChild(main);
    a.appendChild(el('span', 'w-year', item.year));

    var arrow = el('span', 'w-arrow', '\u2197');
    arrow.setAttribute('aria-hidden', 'true');
    a.appendChild(arrow);

    var li = document.createElement('li');
    li.appendChild(a);
    frag.appendChild(li);
  });

  list.replaceChildren(frag);
})();
