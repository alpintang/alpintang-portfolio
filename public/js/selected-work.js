/* Home page: builds the "Selected work" rows from window.SELECTED_WORK
   in js/projects-data.js. Edit that table, not this file. */
(function () {
  var list = document.querySelector('.work-list');
  if (!list) return;

  // SELECTED_WORK is the source of truth. If it isn't there (a cached copy of
  // projects-data.js from before the table existed), build the rows from
  // PROJECTS rather than leaving the section blank.
  var data = window.SELECTED_WORK;
  if (!data && window.PROJECTS) {
    data = window.PROJECTS.map(function (p) {
      return {
        title: p.title,
        meta: [p.kind, p.role].filter(Boolean).join(' \u00b7 '),
        year: p.year,
        href: p.href
      };
    });
  }
  if (!data || !data.length) return;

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
