// Glass header and navigation helpers: measure the bars, keep the breadcrumb on the desktop header in step with the page
'use strict';
var CRUMBS = { dash: 'Home', job: 'Service', chal: 'Challans', pend: 'Pending', book: 'Day book', ven: 'Vendor', buy: 'Buy-back', off: 'Office systems', acc: 'Staff access', sup: 'Support' };
function chromeMeasure() {
  var t = document.querySelector('.topbar'), n = document.querySelector('.bottomnav'), m = document.querySelector('.main'), s = document.documentElement.style;
  if (t && t.offsetHeight) s.setProperty('--tbh', t.offsetHeight + 'px');
  if (n && n.offsetHeight) s.setProperty('--nbh', (n.offsetHeight + 8) + 'px');
  if (m) s.setProperty('--sbw', Math.max(0, m.offsetWidth - m.clientWidth) + 'px');
}
function chromeCrumb() {
  var on = document.querySelector('.page.on'), el = $('tbCrumb'); if (!on || !el) return;
  var label = CRUMBS[on.id.replace(/^p-/, '')] || ''; if (el.getAttribute('data-p') === label) return;
  el.setAttribute('data-p', label); el.innerHTML = 'Service management<i>/</i><strong>' + esc(label) + '</strong>';
}
/* give every search box (and the Web App URL box) an accessible name taken from its placeholder */
function labelInputs(root) {
  [].forEach.call((root || document).querySelectorAll('input[type=search]:not([aria-label]),#apiIn:not([aria-label])'), function (i) { var t = i.getAttribute('placeholder'); if (t) i.setAttribute('aria-label', t); });
}
(function () {
  function init() {
    labelInputs(document);
    var t = document.querySelector('.topbar'), n = document.querySelector('.bottomnav'), m = document.querySelector('.main');
    if (window.ResizeObserver) { var ro = new ResizeObserver(chromeMeasure); [t, n, m].forEach(function (e) { if (e) ro.observe(e); }); }
    window.addEventListener('resize', chromeMeasure);
    if (m) new MutationObserver(chromeCrumb).observe(m, { subtree: true, attributes: true, attributeFilter: ['class'] });
    chromeMeasure(); chromeCrumb();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
