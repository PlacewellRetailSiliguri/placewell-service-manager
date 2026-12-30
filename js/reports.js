// Day book and technician scorecard (read from the loaded jobs and vendor jobs; no backend change needed)
'use strict';
/* =====================================================================
   REPORTS: both open as a popup from buttons on Home
   ===================================================================== */
var techDays = 30;     // 30 or 0 (= all time)
function dayStart(offset) { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + offset); return d.getTime(); }
function dmyOf(ms) { var d = new Date(ms); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + String(d.getFullYear()).slice(-2); }
function onDay(s, ms) { var d = parseDMY(s); return !!d && d.getTime() === ms; }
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

/* =====================================================================
   DAY BOOK: money in (receipts) and money out (vendor job work) for one day
   Receipts = jobs delivered that day with a bill and Payment = Paid. Vendor = vendor charge on jobs that came back that day.
   ===================================================================== */
var bookOff = 0;
function bookData(ms) {
  var by = {}, rec = [], due = [], total = 0, dueTotal = 0, noRef = 0, vend = [], vTotal = 0, recv = 0, rdy = 0, dlv = 0, unrep = 0, open = 0, parts = 0, profit = 0, pn = 0;
  jobs.filter(inStore).forEach(function (j) {
    if (onDay(j.Date, ms)) recv++;
    if (onDay(j.ReadyDate, ms)) rdy++;
    if (j.Status !== 'Delivered') open++;
    if (j.Status === 'Delivered' && onDay(j.DeliveryDate, ms)) { dlv++; if (isUnrep(j)) unrep++; if (profitOf(j) !== '') { pn++; parts += Number(j.PartsCost) || 0; profit += profitOf(j); } }
    if (j.Status !== 'Delivered' || !onDay(j.DeliveryDate, ms) || !hasBill(j)) return;
    var a = Number(totalOf(j)) || 0;
    if (j.Payment === 'Paid') {
      var m = j.PaymentMode || 'Mode not set';
      by[m] = (by[m] || 0) + a; total += a; rec.push(j);
      if (m === 'UPI' && !j.UpiRef) noRef++;
    } else { due.push(j); dueTotal += a; }
  });
  vendors.filter(inStore).forEach(function (v) {
    var c = Number(v.VendorCharge) || 0;
    if (c > 0 && onDay(v.ActualReturn, ms)) { vend.push(v); vTotal += c; }
  });
  return { recv: recv, rdy: rdy, dlv: dlv, unrep: unrep, open: open, parts: parts, profit: profit, pn: pn, by: by, rec: rec, due: due, total: total, dueTotal: dueTotal, noRef: noRef, vend: vend, vTotal: vTotal, net: total - vTotal };
}
function bookModes(b) { return PAY_MODES.concat(['Mode not set']).filter(function (m) { return b.by[m] != null; }); }
function bookText(ms, b) {
  var st = storeFilter === 'All' ? 'All stores' : storeFilter;
  var t = 'Placewell Retail - Day book\n' + st + ' | ' + dmyOf(ms) + '\n\nTotal receipts: ' + money(b.total);
  bookModes(b).forEach(function (m) { t += '\n  ' + m + ': ' + money(b.by[m]); });
  t += '\nVendor payments: ' + money(b.vTotal) + '\nNet (receipts - vendor): ' + money(b.net);
  t += '\n\nJobs: received ' + b.recv + ', ready ' + b.rdy + ', delivered ' + b.dlv + (b.unrep ? ' (unrepaired ' + b.unrep + ')' : '') + ', still open ' + b.open;
  if (can('owner') && b.pn) t += '\nParts cost: ' + money(b.parts) + '\nProfit (before GST): ' + money(b.profit);
  if (b.due.length) t += '\n\nDelivered, payment still due: ' + b.due.length + ' job(s), ' + money(b.dueTotal);
  if (b.noRef) t += '\n' + b.noRef + ' UPI receipt(s) without a transaction ID';
  return t;
}
function openBook() {
  var ms = dayStart(bookOff), b = bookData(ms);
  var modes = bookModes(b).map(function (m) { return kv(m, money(b.by[m])); }).join('') || kv('Receipts', 'Nothing received');
  var lines = b.rec.map(function (j) { return kv(j.JobID + ' · ' + j.Customer, money(totalOf(j)) + ' · ' + (j.PaymentMode || 'mode not set') + (j.UpiRef ? ' · ' + j.UpiRef : ''), 'mono', true); }).join('');
  var vl = b.vend.map(function (v) { return kv(v.VendorJobID + ' · ' + v.VendorName, money(v.VendorCharge) + (v.JobNo ? ' · job ' + v.JobNo : ''), 'mono', true); }).join('');
  openModal('<div class="mh"><div class="mt">Day book</div></div>' +
    '<div style="display:flex;justify-content:center;align-items:center;gap:12px"><button class="tb as" style="min-width:48px" data-act="bookStep" data-v="-1" aria-label="Previous day">&#9664;</button><b style="min-width:120px;text-align:center">' + esc(bookOff === 0 ? 'Today ' + dmyOf(ms) : dmyOf(ms)) + '</b><button class="tb as" style="min-width:48px" data-act="bookStep" data-v="1" aria-label="Next day"' + (bookOff === 0 ? ' disabled' : '') + '>&#9654;</button></div>' +
    '<p style="color:var(--ink3);font-size:12px;margin:8px 0">' + esc(storeFilter === 'All' ? 'All stores (use the store selector at the top to see one store)' : storeFilter) + '</p>' +
    sec('Money in: ' + money(b.total), modes) +
    sec('Money out to vendors: ' + money(b.vTotal), kv('Vendor payments', money(b.vTotal)) + kv('Jobs', String(b.vend.length))) +
    sec('Net for the day', kv('Receipts minus vendor', money(b.net))) +
    sec('Jobs today', kv('Received', String(b.recv)) + kv('Ready', String(b.rdy)) + kv('Delivered', String(b.dlv)) + kv('Unrepaired', String(b.unrep)) + kv('Still open now', String(b.open))) +
    (can('owner') && b.pn ? sec('Profit on ' + b.pn + ' delivered job(s) with parts cost', kv('Parts cost', money(b.parts)) + kv('Profit (before GST)', money(b.profit))) : '') +
    (lines ? sec('Receipts (' + b.rec.length + ')', lines) : '') + (vl ? sec('Vendor payments (' + b.vend.length + ')', vl) : '') +
    (b.due.length ? '<p style="color:var(--amber);font-size:13px;margin:8px 0">' + b.due.length + ' job(s) delivered but payment still Due: ' + esc(money(b.dueTotal)) + ' (not counted above).</p>' : '') +
    (b.noRef ? '<p style="color:var(--amber);font-size:13px;margin:8px 0">' + b.noRef + ' UPI receipt(s) have no transaction ID. Open the job, tap Edit / billing and add it.</p>' : '') +
    '<p style="color:var(--ink3);font-size:12px">Receipts count jobs delivered on this day with Payment = Paid, incl. GST. Vendor payments count the vendor charge on the day the job came back.</p>' +
    '<div class="ab"><button class="ag" data-act="bookShare">Share on WhatsApp</button></div>');
}
