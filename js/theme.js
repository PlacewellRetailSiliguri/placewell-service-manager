// Theme: Auto (follows the phone or computer), Light or Dark
'use strict';
var THEME_KEY = 'pw_theme', THEME_NAMES = { auto: 'Auto', light: 'Light', dark: 'Dark' };
function themeMode() { var m = lsGet(THEME_KEY); return m === 'light' || m === 'dark' ? m : 'auto'; }
function systemDark() { try { return !window.matchMedia || window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return true; } }
function themeEff() { var m = themeMode(); return m === 'auto' ? (systemDark() ? 'dark' : 'light') : m; }
function applyTheme() {
  var e = themeEff(), m = themeMode();
  document.documentElement.setAttribute('data-theme', e);
  var meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.setAttribute('content', e === 'light' ? '#ffffff' : '#000000');
  Array.prototype.forEach.call(document.querySelectorAll('img[data-logo]'), function (i) { i.setAttribute('src', e === 'light' ? 'assets/logo-light.png' : 'assets/logo.jpg'); });
  var b = $('themeBtn');
  if (b) { b.innerHTML = ic(m === 'light' ? 'sun' : (m === 'dark' ? 'moon' : 'auto')); b.setAttribute('aria-label', 'Theme: ' + THEME_NAMES[m] + '. Tap to change'); b.title = 'Theme: ' + THEME_NAMES[m] + ' (tap to change)'; }
  var b2 = $('themeBtn2'); if (b2) b2.textContent = 'Theme: ' + THEME_NAMES[m] + ' (tap to change)';
}
function cycleTheme() {
  var m = themeMode(), n = m === 'auto' ? 'light' : (m === 'light' ? 'dark' : 'auto');
  lsSet(THEME_KEY, n === 'auto' ? '' : n); var hr = document.documentElement; hr.classList.add('theming'); applyTheme(); setTimeout(function () { hr.classList.remove('theming'); }, 450); toast('Theme: ' + THEME_NAMES[n] + (n === 'auto' ? ' (follows your device)' : ''));
}
try { var mqt = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)'); if (mqt && mqt.addEventListener) mqt.addEventListener('change', function () { if (themeMode() === 'auto') applyTheme(); }); } catch (e) {}
applyTheme();
