// Daily closing report and technician scorecard (read from the loaded jobs; no backend change needed)
'use strict';
/* =====================================================================
   REPORTS: both open as a popup from buttons on Home
   ===================================================================== */
var closeOff = 0;      // 0 = today, -1 = yesterday ...
var techDays = 30;     // 30 or 0 (= all time)
function dayStart(offset) { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + offset); return d.getTime(); }
function dmyOf(ms) { var d = new Date(ms); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + String(d.getFullYear()).slice(-2); }
function onDay(s, ms) { var d = parseDMY(s); return !!d && d.getTime() === ms; }
function closingData(ms) {
  var L = jobs.filter(inStore);
  var recv = L.filter(function (j) { return onDay(j.Date, ms); });
  var dlv = L.filter(function (j) { return j.Status === 'Delivered' && onDay(j.DeliveryDate, ms); });
  var rdy = L.filter(function (j) { return onDay(j.ReadyDate, ms); });
  var by = {}, total = 0, unrep = 0, noBill = 0, parts = 0, profit = 0, pn = 0;
  dlv.forEach(function (j) {
    if (isUnrep(j)) unrep++;
    if (!hasBill(j)) { noBill++; return; }
    if (profitOf(j) !== '') { pn++; parts += Number(j.PartsCost) || 0; profit += profitOf(j); }
    var m = j.PaymentMode || 'Mode not set', a = Number(totalOf(j)) || 0;
    by[m] = (by[m] || 0) + a; total += a;
  });
  return { parts: parts, profit: profit, pn: pn, recv: recv, dlv: dlv, rdy: rdy, by: by, total: total, unrep: unrep, noBill: noBill,
    open: L.filter(function (j) { return j.Status !== 'Delivered'; }).length };
}
function closingText(ms, c) {
  var st = storeFilter === 'All' ? 'All stores' : storeFilter;
  var t = 'Placewell Retail - Daily closing\n' + st + ' | ' + dmyOf(ms) + '\n\n' +
    'Received: ' + c.recv.length + '\nReady today: ' + c.rdy.length + '\nDelivered: ' + c.dlv.length + (c.unrep ? ' (unrepaired ' + c.unrep + ')' : '') +
    '\nStill open: ' + c.open + '\n\nCollected: ' + money(c.total);
  Object.keys(c.by).forEach(function (k) { t += '\n  ' + k + ': ' + money(c.by[k]); });
  if (can('owner') && c.pn) t += '\nParts cost: ' + money(c.parts) + '\nProfit (before GST): ' + money(c.profit);
  if (c.noBill) t += '\n(' + c.noBill + ' delivered job' + (c.noBill === 1 ? '' : 's') + ' without an amount)';
  return t;
}
function openClosing() {
  var ms = dayStart(closeOff), c = closingData(ms);
  var rows = Object.keys(c.by).map(function (k) { return kv(k, money(c.by[k])); }).join('') || kv('Collected', 'Nothing billed');
  openModal('<div class="mh"><div class="mt">Daily closing</div></div>' +
    '<div style="display:flex;justify-content:center;align-items:center;gap:12px"><button class="tb as" style="min-width:48px" data-act="closeStep" data-v="-1" aria-label="Previous day">&#9664;</button><b style="min-width:150px;text-align:center">' + (closeOff === 0 ? 'Today ' : '') + esc(dmyOf(ms)) + '</b><button class="tb as" style="min-width:48px" data-act="closeStep" data-v="1" aria-label="Next day"' + (closeOff >= 0 ? ' disabled' : '') + '>&#9654;</button></div>' +
    '<p style="color:var(--ink3);font-size:12px;margin:8px 0">' + esc(storeFilter === 'All' ? 'All stores (use the store selector at the top to see one store)' : storeFilter) + '</p>' +
    sec('Jobs', kv('Received', String(c.recv.length)) + kv('Ready', String(c.rdy.length)) + kv('Delivered', String(c.dlv.length)) + kv('Unrepaired', String(c.unrep)) + kv('Still open now', String(c.open))) +
    sec('Collected on delivered jobs: ' + money(c.total), rows) +
    (can('owner') && c.pn ? sec('Profit on ' + c.pn + ' job(s) with parts cost', kv('Parts cost', money(c.parts)) + kv('Profit (before GST)', money(c.profit))) : '') +
    (c.noBill ? '<p style="color:var(--ink3);font-size:12px">' + c.noBill + ' delivered job(s) have no amount entered and are not counted.</p>' : '') +
    '<div class="ab"><button class="ag" data-act="closeShare">Share on WhatsApp</button></div>');
}
function techData(days) {
  var from = days ? dayStart(-days) : 0, m = {};
  jobs.filter(inStore).forEach(function (j) {
    var d = parseDMY(j.Date); if (from && (!d || d.getTime() < from)) return;
    var n = normTech(j.Technician) || '(not assigned)';
    var r = m[n] || (m[n] = { n: n, jobs: 0, dlv: 0, open: 0, unrep: 0, days: 0, dn: 0, cash: 0, profit: 0 });
    r.jobs++;
    if (j.Status === 'Delivered') {
      r.dlv++; if (isUnrep(j)) r.unrep++;
      var a = parseDMY(j.Date), b = parseDMY(j.DeliveryDate);
      if (a && b && b >= a) { r.days += Math.round((b - a) / 86400000); r.dn++; }
      if (hasBill(j)) r.cash += Number(totalOf(j)) || 0;
      if (profitOf(j) !== '') r.profit += profitOf(j);
    } else r.open++;
  });
  return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.jobs - a.jobs; });
}
function openTechs() {
  if (!can('owner')) return toast('Only the owner can see the scorecard');
  var L = techData(techDays);
  var rows = L.map(function (r) {
    return '<tr><td>' + esc(r.n) + '</td><td>' + r.jobs + '</td><td>' + r.dlv + '</td><td>' + r.open + '</td><td>' + (r.dlv ? Math.round(r.unrep * 100 / r.dlv) + '%' : '-') + '</td><td>' + (r.dn ? (r.days / r.dn).toFixed(1) : '-') + '</td><td>' + esc(money(r.cash)) + '</td><td>' + (r.profit ? esc(money(r.profit)) : '-') + '</td></tr>';
  }).join('');
  openModal('<div class="mh"><div class="mt">Technician scorecard</div></div>' +
    '<div class="ab"><button class="' + (techDays === 30 ? 'ap' : 'as') + '" data-act="techPeriod" data-v="30">Last 30 days</button><button class="' + (techDays === 0 ? 'ap' : 'as') + '" data-act="techPeriod" data-v="0">All time</button></div>' +
    '<p style="color:var(--ink3);font-size:12px;margin:8px 0">Jobs received in this period, grouped by technician. Days = average from received to delivered.</p>' +
    (rows ? '<div class="tbl-scroll"><table class="reg"><thead><tr><th>Technician</th><th>Jobs</th><th>Delivered</th><th>Open</th><th>Unrepaired</th><th>Avg days</th><th>Billed</th><th>Profit</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty"><b>No jobs in this period</b></div>'));
}
