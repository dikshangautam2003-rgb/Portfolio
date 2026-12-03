/* Site search, list filtering (sections, blog). No dependencies. */
(function () {
  'use strict';
  var d = document;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- list filtering ---------- */
  var bar = d.querySelector('[data-filter-root]'), list = d.querySelector('[data-filter-list]');
  if (bar && list) {
    var cards = [].slice.call(list.querySelectorAll('[data-card]')), q = bar.querySelector('[data-filter-q]');
    var sels = [].slice.call(bar.querySelectorAll('[data-filter-sel]')), chips = [].slice.call(bar.querySelectorAll('[data-chip]'));
    var count = bar.querySelector('[data-filter-count]'), empty = d.querySelector('[data-filter-empty]'), cat = '';
    var apply = function () {
      var term = (q ? q.value : '').toLowerCase().trim().split(/\s+/).filter(Boolean), shown = 0;
      cards.forEach(function (c) {
        var ok = term.every(function (t) { return (c.getAttribute('data-text') || '').indexOf(t) > -1; });
        sels.forEach(function (s) { if (ok && s.value && c.getAttribute('data-' + s.getAttribute('data-filter-sel')) !== s.value) ok = false; });
        if (ok && cat && c.getAttribute('data-cat') !== cat) ok = false;
        c.hidden = !ok; if (ok) { shown++; c.classList.add('in'); }
      });
      [].forEach.call(list.querySelectorAll('.course-group'), function (g) { g.hidden = !g.querySelector('[data-card]:not([hidden])'); });
      if (count) count.textContent = (term.length || cat || sels.some(function (s) { return s.value; })) ? 'Showing ' + shown + ' of ' + cards.length : '';
      if (empty) empty.hidden = shown > 0;
    };
    if (q) q.addEventListener('input', apply);
    sels.forEach(function (s) { s.addEventListener('change', apply); });
    chips.forEach(function (c) { c.addEventListener('click', function () { cat = c.getAttribute('data-chip'); chips.forEach(function (x) { x.classList.toggle('is-on', x === c); }); apply(); }); });
  }

  /* ---------- site search ---------- */
  var out = d.getElementById('search-results');
  if (out) {
    var input = d.getElementById('q'), status = d.getElementById('search-status'), suggest = d.getElementById('search-suggest'), data = null;
    var tokens = function (s) { return (s.toLowerCase().match(/[a-z0-9+]+/g) || []); };
    var score = function (doc, toks) {
      var t = doc.t.toLowerCase(), k = doc.k || '', ds = (doc.d || '').toLowerCase(), s = (doc.s || '').toLowerCase(), total = 0, hits = 0;
      toks.forEach(function (w) {
        var p = 0; if (t.indexOf(w) > -1) p += 10; if (k.indexOf(w) > -1) p += 5; if (ds.indexOf(w) > -1) p += 3; if (s.indexOf(w) > -1) p += 2;
        if (p) hits++; total += p;
      });
      if (!total) return { s: 0, all: false };
      if (t.indexOf(toks.join(' ')) > -1) total += 12;
      if (doc.th) total -= 3;
      return { s: total, all: hits === toks.length };
    };
    var run = function () {
      var term = input.value.trim(), toks = tokens(term);
      if (!data) return;
      if (!toks.length) { out.innerHTML = ''; status.textContent = ''; if (suggest) suggest.hidden = false; return; }
      if (suggest) suggest.hidden = true;
      var scored = data.map(function (doc) { var r = score(doc, toks); return { doc: doc, s: r.s, all: r.all }; }).filter(function (r) { return r.s > 0; });
      var strict = scored.filter(function (r) { return r.all; }); var use = strict.length ? strict : scored;
      use.sort(function (a, b) { return b.s - a.s; });
      status.textContent = use.length ? use.length + ' result' + (use.length === 1 ? '' : 's') + (strict.length || !use.length ? '' : ' (partial matches)') + ' for “' + term + '”' : 'No results for “' + term + '”. Try a shorter word, such as “bca” or “australia”.';
      out.innerHTML = use.slice(0, 30).map(function (r) {
        return '<a class="result-item" href="' + esc(r.doc.u) + '"><div class="meta">' + esc(r.doc.ty) + ' · ' + esc(r.doc.s) + (r.doc.th ? ' · short overview' : '') + '</div><h3>' + esc(r.doc.t) + '</h3>' + (r.doc.d ? '<p>' + esc(r.doc.d.length > 170 ? r.doc.d.slice(0, 170).replace(/\s+\S*$/, '') + '…' : r.doc.d) + '</p>' : '') + '</a>';
      }).join('');
      try { history.replaceState(null, '', '/search/?q=' + encodeURIComponent(term)); } catch (e) { /* ignore */ }
    };
    var initial = new URLSearchParams(location.search).get('q') || ''; input.value = initial;
    input.addEventListener('input', run);
    status.textContent = 'Loading…';
    fetch('/data/search-index.json').then(function (r) { return r.json(); }).then(function (j) { data = j; status.textContent = ''; run(); })
      .catch(function () { status.textContent = 'Search could not load. Please browse the sections instead.'; });
  }
})();
