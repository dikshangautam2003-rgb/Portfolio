/* Global behaviour: navigation, header, scroll reveal, table of contents highlight. No dependencies. */
(function () {
  'use strict';
  var d = document;
  function ready(fn) { d.readyState === 'loading' ? d.addEventListener('DOMContentLoaded', fn) : fn(); }
  ready(function () {
    var header = d.querySelector('.site-header'), menu = d.querySelector('.menu-btn');

    /* desktop dropdowns (hover, click, focus, keyboard) */
    var drops = [].slice.call(d.querySelectorAll('.dropdown'));
    function setDrop(w, open) { w.classList.toggle('open', open); var b = w.querySelector('button'); if (b) b.setAttribute('aria-expanded', String(open)); }
    function closeDrops(except) { drops.forEach(function (w) { if (w !== except) setDrop(w, false); }); }
    drops.forEach(function (w) {
      var b = w.querySelector('button'), t;
      b.addEventListener('click', function (e) { e.stopPropagation(); var o = !w.classList.contains('open'); closeDrops(w); setDrop(w, o); });
      w.addEventListener('mouseenter', function () { if (matchMedia('(hover:hover)').matches) { clearTimeout(t); closeDrops(w); setDrop(w, true); } });
      w.addEventListener('mouseleave', function () { t = setTimeout(function () { if (!w.matches(':focus-within')) setDrop(w, false); }, 300); });
      w.addEventListener('focusout', function (e) { if (!w.contains(e.relatedTarget)) setDrop(w, false); });
    });
    d.addEventListener('click', function (e) { drops.forEach(function (w) { if (!w.contains(e.target)) setDrop(w, false); }); });

    /* mobile menu */
    function closeMenu() {
      if (!header || !menu) return;
      header.classList.remove('menu-open'); menu.setAttribute('aria-expanded', 'false');
      menu.setAttribute('aria-label', 'Open menu'); menu.textContent = 'Menu';
    }
    if (menu && header) menu.addEventListener('click', function () {
      var o = header.classList.toggle('menu-open');
      menu.setAttribute('aria-expanded', String(o)); menu.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); menu.textContent = o ? 'Close' : 'Menu';
    });
    [].forEach.call(d.querySelectorAll('.mobile-toggle'), function (b) {
      b.addEventListener('click', function () { var g = b.parentNode, o = g.classList.toggle('open'); b.setAttribute('aria-expanded', String(o)); });
    });
    [].forEach.call(d.querySelectorAll('.mobile-nav a'), function (a) { a.addEventListener('click', closeMenu); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { var wasOpen = header && header.classList.contains('menu-open'); closeDrops(); closeMenu(); if (wasOpen && menu) menu.focus(); }
    });
    matchMedia('(min-width:901px)').addEventListener && matchMedia('(min-width:901px)').addEventListener('change', closeMenu);

    /* header shadow */
    function onScroll() { if (header) header.classList.toggle('scrolled', window.scrollY > 12); }
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

    /* reveal on scroll (content is visible without JS; disabled for reduced motion) */
    var rev = [].slice.call(d.querySelectorAll('.reveal'));
    var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (!('IntersectionObserver' in window) || reduce) rev.forEach(function (el) { el.classList.add('in'); });
    else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      rev.forEach(function (el, i) { el.style.transitionDelay = Math.min(i % 6, 5) * 50 + 'ms'; io.observe(el); });
    }

    /* table of contents: highlight current section */
    var tocLinks = [].slice.call(d.querySelectorAll('.toc-desktop a'));
    if (tocLinks.length && 'IntersectionObserver' in window) {
      var map = {}; tocLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var heads = Object.keys(map).map(function (id) { return d.getElementById(id); }).filter(Boolean);
      var so = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (en.isIntersecting) { tocLinks.forEach(function (a) { a.classList.remove('on'); }); var a = map[en.target.id]; if (a) { a.classList.add('on'); a.scrollIntoView && a.scrollIntoView({ block: 'nearest' }); } }
        });
      }, { rootMargin: '-90px 0px -70% 0px' });
      heads.forEach(function (h) { so.observe(h); });
    }

    /* footer year */
    [].forEach.call(d.querySelectorAll('[data-year]'), function (el) { el.textContent = new Date().getFullYear(); });

    /* contact form: prefill topic/page from the link that brought the visitor */
    var topic = d.getElementById('topic'), page = d.getElementById('page-url');
    if (topic || page) {
      var q = new URLSearchParams(location.search);
      if (topic && q.get('topic')) topic.value = q.get('topic');
      if (page && q.get('page')) page.value = q.get('page');
    }
  });
})();
