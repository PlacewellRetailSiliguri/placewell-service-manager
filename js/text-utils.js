// Small text helpers (names) and the Excel library loader used by the monthly export
'use strict';
function normTech(x) { var n = normName(x); return TECH_ALIAS[n] || n; }
function normName(x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().toUpperCase(); }
function loadXlsxLib() {
  if (window.XLSX) return Promise.resolve();
  return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'assets/xlsx.mini.min.js'; s.onload = ok; s.onerror = function () { no(new Error('Could not load the Excel reader. Save the sheet as CSV and try again.')); }; document.head.appendChild(s); });
}
