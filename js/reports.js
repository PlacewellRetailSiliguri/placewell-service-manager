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
  if (!can('owner')) return toast('Only the admin can see the scorecard');
  var L = techData(techDays);
  var rows = L.map(function (r) {
    return '<tr><td>' + esc(r.n) + '</td><td>' + r.jobs + '</td><td>' + r.dlv + '</td><td>' + r.open + '</td><td>' + (r.dlv ? Math.round(r.unrep * 100 / r.dlv) + '%' : '-') + '</td><td>' + (r.dn ? (r.days / r.dn).toFixed(1) : '-') + '</td><td>' + esc(money(r.cash)) + '</td><td>' + (r.profit ? esc(money(r.profit)) : '-') + '</td></tr>';
  }).join('');
  var cards = L.map(function (r) {
    var st = function (l, v, c) { return '<div class="ts-s"><b' + (c ? ' class="' + c + '"' : '') + '>' + v + '</b><span>' + l + '</span></div>'; };
    return '<div class="ts-c"><div class="ts-n">' + esc(r.n) + '</div><div class="ts-g">' +
      st('Jobs', r.jobs) + st('Delivered', r.dlv) + st('Open', r.open, r.open ? 'w' : '') +
      st('Unrepaired', r.dlv ? Math.round(r.unrep * 100 / r.dlv) + '%' : '-') + st('Avg days', r.dn ? (r.days / r.dn).toFixed(1) : '-') + st('Billed', esc(money(r.cash))) + '</div>' +
      (r.profit ? '<div class="ts-p"><span>Profit</span><b>' + esc(money(r.profit)) + '</b></div>' : '') + '</div>';
  }).join('');
  openModal('<div class="mh"><div class="mt">Technician scorecard</div></div>' +
    '<div class="ab"><button class="' + (techDays === 30 ? 'ap' : 'as') + '" data-act="techPeriod" data-v="30">Last 30 days</button><button class="' + (techDays === 0 ? 'ap' : 'as') + '" data-act="techPeriod" data-v="0">All time</button></div>' +
    '<p style="color:var(--ink3);font-size:12px;margin:8px 0">Jobs received in this period, grouped by technician. Days = average from received to delivered.</p>' +
    (rows ? '<div class="ts-cards">' + cards + '</div><div class="tbl-scroll ts-table"><table class="reg"><thead><tr><th>Technician</th><th>Jobs</th><th>Delivered</th><th>Open</th><th>Unrepaired</th><th>Avg days</th><th>Billed</th><th>Profit</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty"><b>No jobs in this period</b></div>'));
}

/* =====================================================================
   DAY BOOK: money in (receipts) and money out (vendor job work) for one day
   Receipts = jobs delivered that day with a bill and Payment = Paid. Vendor = vendor charge on jobs that came back that day.
   ===================================================================== */
var bookMode = 'day', bookOff = 0, bookTab = 'sum';   // bookMode: day | month | all. bookOff: days (day) or months (month) back from now
var BOOK_MAX = 300;
function bookSpan() {
  if (bookMode === 'all') return { ms: 0, to: 4102444800000, label: 'All records', one: false };
  if (bookMode === 'month') {
    var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() + bookOff);
    var e = new Date(d.getFullYear(), d.getMonth() + 1, 0); e.setHours(0, 0, 0, 0);
    return { ms: d.getTime(), to: e.getTime(), label: d.toLocaleString('en-GB', { month: 'long', year: 'numeric' }), one: false };
  }
  var ms = dayStart(bookOff); return { ms: ms, to: ms, label: (bookOff === 0 ? 'Today ' : '') + dmyOf(ms), one: true };
}
function inSpan(s, ms, to) { var d = parseDMY(s); if (!d) return false; var t = d.getTime(); return t >= ms && t <= (to == null ? ms : to); }
function bookData(ms, to) {
  var on = function (s) { return inSpan(s, ms, to); };
  var by = {}, rec = [], due = [], total = 0, dueTotal = 0, noRef = 0, vend = [], vTotal = 0, recv = 0, rdy = 0, dlv = 0, unrep = 0, open = 0, parts = 0, profit = 0, pn = 0;
  jobs.filter(inStore).forEach(function (j) {
    if (on(j.Date)) recv++;
    if (on(j.ReadyDate)) rdy++;
    if (j.Status !== 'Delivered') open++;
    if (j.Status === 'Delivered' && on(j.DeliveryDate)) { dlv++; if (isUnrep(j)) unrep++; if (profitOf(j) !== '') { pn++; parts += Number(j.PartsCost) || 0; profit += profitOf(j); } }
    if (j.Status !== 'Delivered' || !on(j.DeliveryDate) || !hasBill(j)) return;
    var a = Number(totalOf(j)) || 0;
    if (j.Payment === 'Paid') {
      var m = j.PaymentMode || 'Mode not set';
      by[m] = (by[m] || 0) + a; total += a; rec.push(j);
      if (m === 'UPI' && !j.UpiRef) noRef++;
    } else { due.push(j); dueTotal += a; }
  });
  vendors.filter(inStore).forEach(function (v) {
    var c = Number(v.VendorCharge) || 0;
    if (c > 0 && on(v.ActualReturn)) { vend.push(v); vTotal += c; }
  });
  return { recv: recv, rdy: rdy, dlv: dlv, unrep: unrep, open: open, parts: parts, profit: profit, pn: pn, by: by, rec: rec, due: due, total: total, dueTotal: dueTotal, noRef: noRef, vend: vend, vTotal: vTotal, net: total - vTotal };
}
/* Everything that happened in the span, entry by entry (newest first) */
function bookDetail(ms, to) {
  var on = function (s) { return inSpan(s, ms, to); };
  var sorted = function (a, dk, ik) { return a.slice().sort(function (x, y) { return (dateVal(y[dk]) - dateVal(x[dk])) || String(y[ik]).localeCompare(String(x[ik]), undefined, { numeric: true }); }); };
  var J = jobs.filter(inStore), V = vendors.filter(inStore), C = challans.filter(inStore);
  return {
    recv: sorted(J.filter(function (j) { return on(j.Date); }), 'Date', 'JobID'),
    rdy: sorted(J.filter(function (j) { return on(j.ReadyDate); }), 'ReadyDate', 'JobID'),
    dlv: sorted(J.filter(function (j) { return j.Status === 'Delivered' && on(j.DeliveryDate); }), 'DeliveryDate', 'JobID'),
    vSent: sorted(V.filter(function (v) { return on(v.SentDate); }), 'SentDate', 'VendorJobID'),
    vBack: sorted(V.filter(function (v) { return on(v.ActualReturn); }), 'ActualReturn', 'VendorJobID'),
    calls: sorted(C.filter(function (c) { return on(c.Date); }), 'Date', 'ChallanID')
  };
}
function bkJoin(a) { return a.filter(function (x) { return x; }).join(' · '); }
function bkProd(x) { return bkJoin([x.Product, x.Brand, x.Model]); }
var BK_GROUPS = [['New jobs received', 'recv'], ['Marked ready', 'rdy'], ['Delivered', 'dlv'], ['Sent to vendor', 'vSent'], ['Received back from vendor', 'vBack'], ['Customer challans / calls', 'calls']];
/* Day book entries: every entry is a labelled card (owner view). f(label, value, flag):
   flag 'w' = missing but needed (shown in red), 'full' = full-width, 'keep' = show even if empty */
function bkF(l, v, flag) { return { l: l, v: (v == null ? '' : String(v)), f: flag || '' }; }
function bkWho(r) { return r ? roleName(r) : ''; }
function bkMoney(v) { return v === '' || v == null || isNaN(Number(v)) ? '' : money(v); }
function bkDays(a, b) { var x = parseDMY(a), y = parseDMY(b); return x && y ? Math.max(0, Math.round((y - x) / 86400000)) : ''; }
function bkEntry(id, who, chip, chipCls, groups) {
  var body = groups.map(function (g) {
    var rows = g[1].filter(function (x) { return x.v !== '' || x.f === 'w' || x.f === 'keep'; }).map(function (x) {
      var miss = x.v === '';
      return '<div class="bk-r"><div class="bk-l">' + esc(x.l) + '</div><div class="bk-v' + (x.f === 'w' && miss ? ' w' : '') + '">' + esc(miss ? (x.f === 'w' ? 'Not recorded' : '—') : x.v) + '</div></div>';
    }).join('');
    return rows ? '<div class="bk-grp"><div class="bk-gt">' + esc(g[0]) + '</div>' + rows + '</div>' : '';
  }).join('');
  return '<div class="bk-ent"><div class="bk-top"><b>' + esc(id) + (who ? ' · ' + esc(who) : '') + '</b>' + (chip ? '<span class="bk-chip ' + (chipCls || '') + '">' + esc(chip) + '</span>' : '') + '</div>' + body + '</div>';
}
/* one spec per entry: { id, who, chip, cls, groups:[[title,[fields]]] }, fields = flat list for the WhatsApp text */
function bkSpec(id, who, chip, cls, groups) {
  return { id: id, who: who, chip: chip, cls: cls, groups: groups, fields: [].concat.apply([], groups.map(function (g) { return g[1]; })) };
}
function bkSpecs(d) {
  var own = can('owner');
  var cust = function (j) { return ['Customer', [bkF('Phone', j.Phone), bkF('Store', j.Store)]]; };
  var dev = function (j) { return ['Device', [bkF('Product', bkJoin([j.Product, j.Brand, j.Model])), bkF('Serial / IMEI', j.Serial), bkF('Problem reported', j.Problem), bkF('Warranty', j.Warranty)]]; };
  return {
    recv: d.recv.map(function (j) {
      return bkSpec(j.JobID, j.Customer, 'Received ' + (j.Date || ''), '', [
        ['Job', [bkF('Received on', j.Date), bkF('Due date', j.DueDate), bkF('Status now', effStatus(j)), bkF('Entered by', bkWho(j.CreatedByRole))]],
        cust(j), dev(j),
        ['Work', [bkF('Technician', j.Technician, 'w'), bkF('Part check', j.PartCheck), bkF('Estimate', bkMoney(j.Estimate)), bkF('Remarks', j.Remarks)]]]);
    }),
    rdy: d.rdy.map(function (j) {
      return bkSpec(j.JobID, j.Customer, 'Ready ' + (j.ReadyDate || ''), 'ok', [
        ['Job', [bkF('Marked ready on', j.ReadyDate), bkF('Received on', j.Date), bkF('Waiting days', bkDays(j.Date, j.ReadyDate)), bkF('Status now', effStatus(j))]],
        cust(j), dev(j),
        ['Work', [bkF('Technician', j.Technician, 'w'), bkF('Part check', j.PartCheck), bkF('Estimate', bkMoney(j.Estimate)), bkF('Final amount', hasBill(j) ? bkMoney(subTotal(j)) : ''), bkF('Remarks', j.Remarks)]]]);
    }),
    dlv: d.dlv.map(function (j) {
      var paid = j.Payment === 'Paid', digital = isDigital(j.PaymentMode), upi = paid && j.PaymentMode === 'UPI';
      return bkSpec(j.JobID, j.Customer, hasBill(j) ? money(totalOf(j)) : 'No bill', paid ? 'ok' : 'bad', [
        ['Job', [bkF('Delivered on', j.DeliveryDate), bkF('Received on', j.Date), bkF('Days taken', bkDays(j.Date, j.DeliveryDate)), bkF('Technician', j.Technician), bkF('Result', resultOf(j))]],
        cust(j), dev(j),
        ['Payment', [bkF(isUnrep(j) ? 'Service charge' : 'Repair amount', bkMoney(amtRaw(j)), 'keep'), bkF('Add-ons', addonText(j)), bkF('GST', digital ? bkMoney(j.GST) : ''), bkF('Total billed', hasBill(j) ? bkMoney(totalOf(j)) : '', 'keep'),
          bkF('Payment', paid ? 'Paid' : 'Due', 'keep'), bkF('Payment option', paid ? (j.PaymentMode || '') : '', paid ? 'w' : ''), bkF('UPI transaction ID', upi ? (j.UpiRef || '') : '', upi ? 'w' : '')]],
        ['Owner only', [bkF('Parts cost', own ? bkMoney(j.PartsCost) : ''), bkF('Profit (before GST)', own ? bkMoney(profitOf(j)) : '')]],
        ['Notes', [bkF('Remarks', j.Remarks)]]]);
    }),
    vSent: d.vSent.map(function (v) {
      return bkSpec(v.VendorJobID, v.VendorName, 'Sent ' + (v.SentDate || ''), '', [
        ['Vendor', [bkF('Contact', v.VendorContact), bkF('Address', v.VendorAddress), bkF('Receipt no.', v.ReceiptNo), bkF('Sent on', v.SentDate), bkF('Due back', v.ExpectedReturn), bkF('Status', v.Status), bkF('Quoted charge', bkMoney(v.VendorCharge)), bkF('Charge reason', v.ChargeReason)]],
        ['Item', [bkF('Linked job', v.JobNo), bkF('Customer', v.Customer), bkF('Store', v.Store), bkF('Product', bkJoin([v.Product, v.Brand])), bkF('Serial / IMEI', v.Serial), bkF('Problem', v.Problem), bkF('Entered by', bkWho(v.CreatedByRole))]]]);
    }),
    vBack: d.vBack.map(function (v) {
      var ch = Number(v.VendorCharge) > 0;
      return bkSpec(v.VendorJobID, v.VendorName, ch ? money(v.VendorCharge) : 'No charge', ch ? 'bad' : 'ok', [
        ['Vendor', [bkF('Contact', v.VendorContact), bkF('Receipt no.', v.ReceiptNo), bkF('Sent on', v.SentDate), bkF('Returned on', v.ActualReturn), bkF('Days at vendor', bkDays(v.SentDate, v.ActualReturn)), bkF('Was due back', v.ExpectedReturn), bkF('Status', v.Status)]],
        ['Item', [bkF('Linked job', v.JobNo), bkF('Customer', v.Customer), bkF('Store', v.Store), bkF('Product', bkJoin([v.Product, v.Brand])), bkF('Serial / IMEI', v.Serial), bkF('Problem', v.Problem)]],
        ['Work and charge', [bkF('Work done', v.WorkDone, 'w'), bkF('Vendor charge', bkMoney(v.VendorCharge), 'keep'), bkF('Charge reason', v.ChargeReason)]]]);
    }),
    calls: d.calls.map(function (c) {
      return bkSpec(c.ChallanID, c.Customer, c.CallType || '', '', [
        ['Call', [bkF('Date', c.Date), bkF('Call type', c.CallType), bkF('Service type', c.ServiceType), bkF('Linked job', c.JobNo), bkF('Entered by', bkWho(c.CreatedByRole))]],
        ['Customer', [bkF('Phone', c.Phone), bkF('Store', c.Store), bkF('Address', bkJoin([c.Address, c.Landmark, c.City]))]],
        ['Device', [bkF('Product', bkJoin([c.Product, c.Brand, c.Model])), bkF('Serial / IMEI', c.Serial), bkF('Problem', c.Problem)]],
        ['Money', [bkF('Estimate', bkMoney(c.Estimate)), bkF('Advance taken', bkMoney(c.Advance))]]]);
    })
  };
}
function bookDetailRows(d, multi) {
  var sp = bkSpecs(d), out = {};
  Object.keys(sp).forEach(function (k) { out[k] = sp[k].map(function (e) { return bkEntry(e.id, e.who, e.chip, e.cls, e.groups); }); });
  return out;
}
var BK_TEXT_MAX = 30;
function bookDetailText(sp, d) {
  var st = storeFilter === 'All' ? 'All stores' : storeFilter, t = 'Placewell Retail - Day book (details)\n' + st + ' | ' + sp.label, specs = bkSpecs(d);
  BK_GROUPS.forEach(function (g) {
    var arr = specs[g[1]]; if (!arr.length) return;
    t += '\n\n== ' + g[0].toUpperCase() + ' (' + arr.length + ') ==';
    arr.slice(0, BK_TEXT_MAX).forEach(function (e) {
      t += '\n\n' + e.id + ' | ' + e.who;
      e.fields.forEach(function (x) { if (x.v !== '' || x.f === 'w') t += '\n' + x.l + ': ' + (x.v === '' ? 'NOT RECORDED' : x.v); });
    });
    if (arr.length > BK_TEXT_MAX) t += '\n\n...and ' + (arr.length - BK_TEXT_MAX) + ' more (see the app)';
  });
  return t.indexOf('==') < 0 ? t + '\n\nNo entries.' : t;
}
function bookModes(b) { return PAY_MODES.concat(['Mode not set']).filter(function (m) { return b.by[m] != null; }); }
function bookText(sp, b) {
  var st = storeFilter === 'All' ? 'All stores' : storeFilter;
  var t = 'Placewell Retail - Day book\n' + st + ' | ' + (sp && sp.label !== undefined ? sp.label : dmyOf(sp)) + '\n\nTotal receipts: ' + money(b.total);
  bookModes(b).forEach(function (m) { t += '\n  ' + m + ': ' + money(b.by[m]); });
  t += '\nVendor payments: ' + money(b.vTotal) + '\nNet (receipts - vendor): ' + money(b.net);
  t += '\n\nJobs: received ' + b.recv + ', ready ' + b.rdy + ', delivered ' + b.dlv + (b.unrep ? ' (unrepaired ' + b.unrep + ')' : '') + ', still open ' + b.open;
  if (can('owner') && b.pn) t += '\nParts cost: ' + money(b.parts) + '\nProfit (before GST): ' + money(b.profit);
  if (b.due.length) t += '\n\nDelivered, payment still due: ' + b.due.length + ' job(s), ' + money(b.dueTotal);
  if (b.noRef) t += '\n' + b.noRef + ' UPI receipt(s) without a transaction ID';
  return t;
}
function bkTile(cls, val, label) { return '<div class="stat ' + cls + '"><b>' + esc(val) + '</b><small>' + esc(label) + '</small></div>'; }
/* The Day book page: money summary on top, every entry below */
function renderBookPage() {
  var host = $('bookPage'); if (!host) return;
  var sp = bookSpan(), b = bookData(sp.ms, sp.to), d = bookDetail(sp.ms, sp.to), rows = bookDetailRows(d, !sp.one);
  var modes = bookModes(b).map(function (m) { return kv(m, money(b.by[m])); }).join('') || kv('Receipts', 'Nothing received');
  var rng = [['day', 'Day'], ['month', 'Month'], ['all', 'All records']].map(function (t) { return '<button type="button" class="tab' + (bookMode === t[0] ? ' on' : '') + '" data-act="bookMode" data-v="' + t[0] + '" aria-pressed="' + (bookMode === t[0]) + '">' + t[1] + '</button>'; }).join('');
  var nav = bookMode === 'all' ? '' :
    '<div class="bk-nav"><button class="tb as" data-act="bookStep" data-v="-1" aria-label="Previous">&#9664;</button><b>' + esc(sp.label) + '</b><button class="tb as" data-act="bookStep" data-v="1" aria-label="Next"' + (bookOff === 0 ? ' disabled' : '') + '>&#9654;</button>' + (bookOff !== 0 ? '<button class="tb" data-act="bookNow">' + (bookMode === 'day' ? 'Today' : 'This month') + '</button>' : '') + '</div>';
  var groups = '', n = 0;
  BK_GROUPS.forEach(function (g) {
    var r = rows[g[1]]; if (!r.length) return; n += r.length;
    groups += '<section class="card bk-card"><div class="ct">' + esc(g[0]) + ' (' + r.length + ')</div>' + r.slice(0, BOOK_MAX).join('') + (r.length > BOOK_MAX ? '<p class="bk-more">Showing the latest ' + BOOK_MAX + ' of ' + r.length + '. Use Month to narrow down.</p>' : '') + '</section>';
  });
  host.innerHTML =
    '<div class="sh"><div class="st">Day book</div></div>' +
    '<div class="tabs">' + rng + '</div>' + nav +
    '<p class="bk-store">' + esc(storeFilter === 'All' ? 'All stores (use the store selector at the top to see one store)' : storeFilter) + '</p>' +
    '<div class="stats bk-tiles">' + bkTile('k-collect', money(b.total), 'Money in') + bkTile('k-vendor', money(b.vTotal), 'Paid to vendors') + bkTile(b.net < 0 ? 'k-over' : 'k-done', money(b.net), 'Net') + bkTile('k-today', String(b.recv), 'Jobs received') + bkTile('k-ready', String(b.dlv), 'Jobs delivered') + bkTile('k-progress', String(b.open), 'Open jobs now') + '</div>' +
    '<section class="card"><div class="ct">Money in by payment option</div><div class="dg">' + modes + '</div>' +
    (can('owner') && b.pn ? '<div class="dg" style="margin-top:8px">' + kv('Parts cost', money(b.parts)) + kv('Profit (before GST)', money(b.profit)) + '</div>' : '') +
    (b.due.length ? '<p class="bk-warn">' + b.due.length + ' job(s) delivered but payment still Due: ' + esc(money(b.dueTotal)) + ' (not counted above).</p>' : '') +
    (b.noRef ? '<p class="bk-warn">' + b.noRef + ' UPI receipt(s) have no transaction ID. Open the job, tap Edit / billing and add it.</p>' : '') +
    '<p class="bk-note">Receipts count jobs delivered in this period with Payment = Paid, incl. GST. Vendor payments count the vendor charge on the day the job came back.</p></section>' +
    '<div class="bk-h">All entries (' + n + ')</div>' +
    (groups ? '<div class="bk-grid">' + groups + '</div>' : '<p class="bk-none">No entries in this period.</p>') +
    '<div class="ab"><button class="ag" data-act="bookShare">Share summary on WhatsApp</button><button class="ag" data-act="bookShareDet">Share all entries on WhatsApp</button></div>';
}
function openBook() { bookMode = 'day'; bookOff = 0; renderBookPage(); var n = document.querySelector('.nav[data-page=book]'); if (n) n.click(); }
