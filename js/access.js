// Staff access (Admin only): every login, its code, active or blocked, last login and device
'use strict';
/* =====================================================================
   STAFF ACCESS
   ===================================================================== */
var accData = null, accShow = {}, accBusy = false;
function deviceName() {
  var ua = '', s = '';
  try { ua = navigator.userAgent || ''; } catch (e) {}
  var os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Linux|X11/.test(ua) ? 'Linux' : 'Unknown device';
  var br = /EdgA?\/|Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  try { if (window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone) s = ' (installed app)'; } catch (e) {}
  return br + ' on ' + os + s;
}
function stampDate(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(iso || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null; }
function stampText(iso) {
  var d = stampDate(iso); if (!d) return '—';
  var t = p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  var mins = Math.round((Date.now() - d.getTime()) / 60000);
  var ago = mins < 1 ? 'just now' : mins < 60 ? mins + ' min ago' : mins < 1440 ? Math.floor(mins / 60) + ' h ago' : Math.floor(mins / 1440) + (mins < 2880 ? ' day ago' : ' days ago');
  return t + ' (' + ago + ')';
}
function accLoad() {
  if (!LIVE) { accData = demoAccess(); renderAccess(); return Promise.resolve(); }
  accBusy = true; renderAccess();
  return api('getAccess').then(function (r) { accData = r.access; accBusy = false; renderAccess(); })
    .catch(function (e) { accBusy = false; renderAccess(); explain(e); });
}
function demoAccess() {
  var now = new Date(), f = function (mins) { var d = new Date(now.getTime() - mins * 60000); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':00'; };
  var cur = accData && accData.logins ? accData.logins : null;
  var logins = cur || [
    { key: 'OWNER', label: 'Admin', role: 'owner', store: '', code: 'demo-owner-code', active: true, canBlock: false, lastLogin: f(5), lastSeen: f(1), device: 'Chrome on Windows' },
    { key: 'STAFF', label: 'Staff (all stores)', role: 'staff', store: '', code: 'demo-staff-code', active: true, canBlock: true, lastLogin: f(190), lastSeen: f(42), device: 'Chrome on Android (installed app)' },
    { key: 'TECH', label: 'Technician (all stores)', role: 'tech', store: '', code: '', active: true, canBlock: true, lastLogin: '', lastSeen: '', device: '' },
    { key: 'STAFF_S1', label: 'City Centre Staff', role: 'staff', store: 'City Centre', code: 'demo-city-code', active: false, canBlock: true, lastLogin: f(4300), lastSeen: f(4290), device: 'Safari on iPhone' }];
  return { logins: logins, recent: [
    { time: f(5), login: 'Admin', role: 'owner', store: '', device: 'Chrome on Windows', result: 'OK' },
    { time: f(190), login: 'Staff (all stores)', role: 'staff', store: '', device: 'Chrome on Android (installed app)', result: 'OK' },
    { time: f(260), login: 'Unknown code', role: '', store: '', device: 'Chrome on Android', result: 'Wrong code' },
    { time: f(4300), login: 'City Centre Staff', role: 'staff', store: 'City Centre', device: 'Safari on iPhone', result: 'Blocked' }] };
}
function accResult(r) { return '<span class="badge b-' + (r === 'OK' ? 'Delivered' : (r === 'Blocked' ? 'Hold' : 'Overdue')) + '">' + esc(r) + '</span>'; }
function renderAccess() {
  var host = $('accPage'); if (!host) return;
  var d = accData;
  var head = '<div class="sh"><div class="st">Staff access</div><button type="button" class="tb" data-act="accRefresh">' + ic('refresh') + ' Refresh</button></div>';
  if (!d) { host.innerHTML = head + '<div class="sk-card"><span class="sk sk-w60 sk-h16"></span><span class="sk sk-w80"></span></div>' + (accBusy ? '' : '<p class="bk-none">Could not load. Tap Refresh.</p>'); return; }
  var on = d.logins.filter(function (l) { return l.active; }).length;
  var cards = d.logins.map(function (l) {
    var shown = !!accShow[l.key];
    var code = l.code ? '<div class="acc-code"><code>' + (shown ? esc(l.code) : '&bull;'.repeat(Math.min(10, Math.max(6, l.code.length)))) + '</code><button type="button" class="tb" data-act="accShow" data-key="' + esc(l.key) + '" aria-pressed="' + shown + '">' + (shown ? 'Hide' : 'Show') + '</button>' + (shown ? '<button type="button" class="tb" data-act="accCopy" data-key="' + esc(l.key) + '">Copy</button>' : '') + '</div>'
      : '<div class="acc-code none">Code appears here after this login is used once</div>';
    return '<div class="item acc-i c-' + (l.active ? 'Delivered' : 'Hold') + '">' +
      '<div class="it"><span class="id">' + esc(l.label) + '</span><span class="badge b-' + (l.active ? 'Delivered' : 'Hold') + '">' + (l.active ? 'Active' : 'Blocked') + '</span></div>' +
      '<div class="pr">' + esc(l.role === 'owner' ? 'Full access, can delete' : l.role === 'staff' ? 'Front desk: add and edit, no delete' : 'Technician: update job status only') + (l.store ? ' &middot; ' + esc(l.store) + ' only' : '') + '</div>' + code +
      '<div class="meta"><span>Last login <b>' + esc(stampText(l.lastLogin)) + '</b></span></div>' +
      '<div class="meta"><span>Last active <b>' + esc(stampText(l.lastSeen)) + '</b></span></div>' +
      '<div class="meta"><span>Device <b>' + esc(l.device || '—') + '</b></span></div>' +
      '<div class="ab">' + (l.canBlock ? '<button class="' + (l.active ? 'ad' : 'ap') + '" data-act="accToggle" data-key="' + esc(l.key) + '" data-on="' + (l.active ? '0' : '1') + '">' + (l.active ? 'Block this login' : 'Unblock') + '</button>' : '<span class="hint">The Admin login cannot be blocked.</span>') + '</div></div>';
  }).join('');
  var rows = d.recent.length ? d.recent.map(function (r) {
    return '<tr><td>' + esc(stampText(r.time).replace(/ \(.*/, '')) + '</td><td>' + esc(r.login) + '</td><td>' + esc(r.store || 'All') + '</td><td>' + esc(r.device || '—') + '</td><td>' + accResult(r.result) + '</td></tr>';
  }).join('') : '<tr><td colspan="5" class="mute">No logins recorded yet. They appear from now on.</td></tr>';
  host.innerHTML = head +
    '<div class="bsum"><div><b>' + d.logins.length + '</b><span>logins set up</span></div><div><b>' + on + '</b><span>active</span></div><div><b class="' + (d.logins.length - on ? 'neg' : '') + '">' + (d.logins.length - on) + '</b><span>blocked</span></div></div>' +
    '<p class="bk-note">Codes are shown to the Admin only. A blocked login is signed out at its next refresh and cannot log in until you unblock it. Do not share this screen.</p>' +
    '<div class="cards acc-cards">' + cards + '</div>' +
    '<div class="bk-h">Recent logins (latest 30)</div><div class="tbl-scroll"><table class="reg acc-tbl"><thead><tr><th>Time</th><th>Login</th><th>Store</th><th>Device</th><th>Result</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}
function accToggle(key, on) {
  var l = accData && accData.logins.filter(function (x) { return x.key === key; })[0]; if (!l) return;
  if (!on && !confirm('Block "' + l.label + '"? Everyone using this login is signed out at their next refresh.')) return;
  var done = function () { l.active = !!on; renderAccess(); toast(on ? l.label + ' unblocked' : l.label + ' blocked'); };
  if (!LIVE) return done();
  api('setAccessActive', { key: key, active: !!on }).then(done).catch(explain);
}
function accCopy(key) {
  var l = accData && accData.logins.filter(function (x) { return x.key === key; })[0]; if (!l || !l.code) return;
  try { navigator.clipboard.writeText(l.code).then(function () { toast('Code copied'); }, function () { toast('Could not copy'); }); } catch (e) { toast('Could not copy'); }
}
