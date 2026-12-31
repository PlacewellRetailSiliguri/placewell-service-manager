// Owner settings: backup and daily report
'use strict';
/* ---- owner settings: backup time + daily report email ---- */
function hourOpts(cur) {
  var o = '';
  for (var h = 0; h < 24; h++) {
    var lab = (h % 12 === 0 ? 12 : h % 12) + ':00 ' + (h < 12 ? 'AM' : 'PM');
    o += '<option value="' + h + '"' + (h === cur ? ' selected' : '') + '>' + lab + '</option>';
  }
  return o;
}
function onOff(id, label, on) {
  return '<div class="fg"><label class="fl" for="' + id + '">' + esc(label) + '</label><select class="fi" id="' + id + '"><option value="1"' + (on ? ' selected' : '') + '>On</option><option value="0"' + (on ? '' : ' selected') + '>Off</option></select></div>';
}
function lastTxt(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '');
  return m ? m[3] + '/' + m[2] + '/' + m[1].slice(2) + ' ' + m[4] + ':' + m[5] : 'not yet';
}
function openSettings() {
  if (!LIVE || ROLE !== 'owner') return toast('Settings are for the admin, with the Sheet connected');
  api('getSettings').then(function (r) { showSettings(r.settings); }).catch(explain);
}
function showSettings(st) {
  openModal('<div class="mh"><div class="mt">Settings</div></div>' +
    '<div class="ds"><div class="dt">Connected Sheet</div><p style="color:var(--ink2);font-size:13px;margin-bottom:6px">Everything you save goes into: <b>' + esc(st.sheetName || 'unknown') + '</b></p>' + (/^https:\/\/docs\.google\.com\//.test(st.sheetUrl || '') ? '<a class="lnk" href="' + esc(st.sheetUrl) + '" target="_blank" rel="noopener">Open this Sheet</a>' : '') + '</div>' +
    '<div class="ds" style="margin-top:16px"><div class="dt">Automatic backup</div>' +
    onOff('s-bon', 'Daily backup', st.backupOn) +
    '<div class="fg"><label class="fl" for="s-bh">Backup time</label><select class="fi" id="s-bh">' + hourOpts(st.backupHour) + '</select></div>' +
    '<p style="color:var(--ink3);font-size:12px;margin-bottom:10px">Last backup: <b>' + esc(lastTxt(st.lastBackup)) + '</b>. A copy goes to your Drive folder "Placewell Service Daily Backup".</p>' +
    '<div class="ab one"><button class="as" data-act="backupNowBtn">Back up now</button></div></div>' +
    '<div class="ds" style="margin-top:16px"><div class="dt">Daily report email</div>' +
    onOff('s-ron', 'Daily report', st.reportOn) +
    '<div class="fg"><label class="fl" for="s-rh">Report time</label><select class="fi" id="s-rh">' + hourOpts(st.reportHour) + '</select></div>' +
    fg('Send to (up to 3 emails, separated by commas)', 's-rto', 'type="text" inputmode="email" autocomplete="off" maxlength="200"', st.reportTo) +
    '<p style="color:var(--ink3);font-size:12px;margin-bottom:10px">Last report sent: <b>' + esc(lastTxt(st.lastReport)) + '</b>. The email has counts per store and the overdue list. It has no customer names or phone numbers.</p>' +
    '<div class="ab one"><button class="as" data-act="testReport">Send test report now</button></div></div>' +
    '<div class="ds" style="margin-top:16px"><div class="dt">Google reviews (optional)</div><p style="color:var(--ink3);font-size:12px;margin-bottom:10px">Paste each store\'s Google review link. Staff then see an optional "Ask for Google review" button after a job is delivered. Leave empty to switch it off for that store.</p>' +
    STORES.map(function (s, i) { return fg(s + ' review link', 's-rv' + i, 'type="url" inputmode="url" autocomplete="off" maxlength="300" placeholder="https://g.page/r/.../review"', (st.reviewLinks || {})[s] || ''); }).join('') + '</div>' +
    '<p style="color:var(--ink3);font-size:11px;margin:14px 0 10px">Times are India time. Google runs a timed job somewhere inside the hour you choose, not at an exact minute. "Send test report" uses the addresses you last saved.</p>' +
    '<button class="go" data-act="saveSettings">Save settings</button><button class="no" data-act="close">Close</button>');
}
function saveSettings(btn) {
  var data = { backupOn: v$('s-bon') === '1', backupHour: Number(v$('s-bh')), reportOn: v$('s-ron') === '1', reportHour: Number(v$('s-rh')), reportTo: v$('s-rto'), reviewLinks: {} };
  STORES.forEach(function (s, i) { var u = v$('s-rv' + i).trim(); if (u && !/^https:\/\//i.test(u)) { data.bad = s; } data.reviewLinks[s] = u; });
  if (data.bad) return fieldErr('s-rv' + STORES.indexOf(data.bad), 'The link must start with https://'); delete data.bad;
  if (data.reportOn && !data.reportTo) return fieldErr('s-rto', 'Add an email address, or turn the report off');
  busy(btn, api('setSettings', { data: data })).then(function (r) { toast('Settings saved'); showSettings(r.settings); }).catch(explain);
}
function testReport(btn) {
  busy(btn, api('sendReportNow'), 'Sending…').then(function (r) { toast('Report sent to ' + r.sentTo); showSettings(r.settings); }).catch(explain);
}
function backupNowBtn(btn) {
  busy(btn, api('backupNow'), 'Backing up…').then(function (r) { toast('Backup saved'); showSettings(r.settings); }).catch(explain);
}
function del(type, id) {
  if (!confirm('Delete ' + id + ' permanently? This cannot be undone.')) return;
  delRec(type, id).then(function () { var L = listFor(type); var r = byId(L, idCol(type), id); if (r) L.splice(L.indexOf(r), 1); closeModal(); renderAll(); toast('Deleted ' + id); }).catch(explain);
}
