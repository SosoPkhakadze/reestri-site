// Runs in the head of /records/, before anything is drawn, and picks the version of the page once:
// data-records="finder" (five questions) or "form" (today's form). No flash, no redirect.
//
// THE VERSION SWITCH. on: false gives everyone the finder. To start a test set on: true, give it a new name,
// and set how many visitors out of 100 get the form. Each browser keeps the version it got first.
// Links that never enter the numbers: /records/?v=finder and /records/?v=form.
(function () {
  var TEST = { on: false, name: 'finder-or-form-1', form: 50 };
  var root = document.documentElement, q = new URLSearchParams(location.search);
  var forced = q.get('v'), version = 'finder';
  if (forced === 'form' || forced === 'finder') { version = forced; root.dataset.forced = '1'; }
  else if (TEST.on) {
    try {
      version = localStorage.getItem('reestri_test_' + TEST.name);
      if (version !== 'form' && version !== 'finder') {
        version = Math.random() * 100 < TEST.form ? 'form' : 'finder';
        localStorage.setItem('reestri_test_' + TEST.name, version);
      }
    } catch (e) { version = 'finder'; }
  }
  root.dataset.version = TEST.on ? TEST.name + '.' + version : version;
  // These links ask for the form itself: a free note, a company watch, a described need, a named company, a list.
  // The home page form also names a company, but goes through the finder, which carries the name along.
  var plain = ['mode', 'describe', 'watch', 'company', 'form'].some(function (k) { return q.has(k) && !(k === 'company' && q.get('from') === 'home'); }) || /^#(order|request-prices)$/.test(location.hash);
  root.dataset.records = plain ? 'form' : version;
  // If the finder's own script did not load or failed, show the form instead of an empty page.
  addEventListener('load', function () {
    var box = document.getElementById('finder');
    if (root.dataset.records === 'finder' && (!box || !box.firstElementChild)) root.dataset.records = 'form';
  });
})();
