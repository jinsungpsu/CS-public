(function () {
  'use strict';
  var body = document.body;
  var preview = document.documentElement.hasAttribute('data-preview');
  var params = new URLSearchParams(location.search);
  var storageKey = 'reveal-pos-' + body.dataset.course + '/' + body.dataset.topic;
  var $ = function (id) { return document.getElementById(id); };

  function syncFooter() {
    var host = $('fixed-footer');
    var slide = Reveal.getCurrentSlide();
    var footer = slide && slide.querySelector('.slide-footer');
    if (!footer) { host.innerHTML = ''; host.style.display = 'none'; return; }
    host.innerHTML = footer.innerHTML;
    host.style.display = 'block';
  }

  function setupCatalog() {
    var catalog = window.LECTURE_CATALOG;
    var lectures = catalog && catalog.lectures || [];
    var index = lectures.findIndex(function (item) { return item.topic === body.dataset.topic; });
    var home = $('homeBtn');
    if (!preview) home.onclick = function () { location.href = '../../index.html'; }; else home.disabled = true;
    if (preview || index < 0) return;
    var go = function (item) { return function () { location.href = '../../' + item.url; }; };
    var prev = lectures[index - 1], next = lectures[index + 1];
    if (prev) { $('prevLectureBtn').disabled = false; $('prevLectureBtn').onclick = go(prev); }
    if (next) { $('nextLectureBtn').disabled = false; $('nextLectureBtn').onclick = go(next); }
    var ending = document.querySelector('[data-lecture-ending]');
    if (ending && next) {
      ending.querySelector('h2').textContent = 'Next lecture';
      var link = ending.querySelector('a');
      link.textContent = next.title;
      link.href = '../../' + next.url;
    }
  }

  function printDeck() {
    if (preview || location.protocol === 'about:') { window.print(); return; }
    var url = new URL(location.href);
    url.search = '?print-pdf&autoprint=1';
    url.hash = '';
    window.open(url.href, '_blank');
  }

  Reveal.initialize({
    hash: true, controls: true, progress: true, slideNumber: true, transition: 'none', backgroundTransition: 'none',
    autoAnimate: false, width: '90%', height: '90%', margin: 0, minScale: 0.2, maxScale: 1.0,
    pdfSeparateFragments: false, plugins: [RevealHighlight, RevealSearch]
  }).then(function () {
    setupCatalog();
    syncFooter();
    if (Reveal.isPrintView && Reveal.isPrintView()) return;
    try {
      var saved = !location.hash && JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved) Reveal.slide(saved.h, saved.v, saved.f);
    } catch (e) { /* storage unavailable */ }
  });

  Reveal.on('slidechanged', function () {
    syncFooter();
    try { localStorage.setItem(storageKey, JSON.stringify(Reveal.getIndices())); } catch (e) { /* ignore */ }
  });
  Reveal.on('pdf-ready', function () { if (params.get('autoprint')) setTimeout(function () { window.print(); }, 300); });

  $('prevBtn').onclick = function () { Reveal.prev(); };
  $('nextBtn').onclick = function () { Reveal.next(); };
  $('overviewBtn').onclick = function () { Reveal.toggleOverview(); };
  $('searchBtn').onclick = function () {
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'F', ctrlKey: true, shiftKey: true, bubbles: true}));
  };
  $('printBtn').onclick = printDeck;
  $('fullscreenBtn').onclick = function () {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen();
  };
  document.addEventListener('fullscreenchange', function () { body.classList.toggle('fullscreen-mode', !!document.fullscreenElement); });
  document.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'p' && !(Reveal.isPrintView && Reveal.isPrintView())) {
      event.preventDefault();
      printDeck();
    }
  });
})();
