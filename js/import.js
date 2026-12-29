// Import past jobs from Excel / CSV
'use strict';
/* ---- import past jobs from Excel / CSV (owner only) ---- */
var IMP_FIELDS = ['Date', 'Customer', 'Phone', 'Email', 'Address', 'City', 'Product', 'Brand', 'Model', 'Serial', 'Problem', 'Technician', 'Estimate', 'FinalAmount', 'Payment', 'PaymentMode', 'Status', 'DeliveryDate', 'DueDate', 'Remarks', 'Store', 'Warranty'];
var IMP_ALIAS = {
  Date: ['date', 'rec date', 'received', 'received date', 'entry date', 'entry'], Customer: ['customer', 'customer name', 'name'],
  Phone: ['phone', 'phone no', 'phone number', 'mobile', 'mobile no', 'contact'], Email: ['email', 'e-mail'], Address: ['address'], City: ['city', 'town'],
  Product: ['product', 'item'], Brand: ['brand', 'brand name', 'make'], Model: ['model'], Serial: ['serial', 'serial no', 'serial number', 's/n', 'sn', 'imei', 'serial / imei', 'serial/imei'],
  Problem: ['problem', 'problem details', 'issue', 'fault'], Technician: ['tech', 'technician'], Estimate: ['estimate', 'diagnosis', 'diagnosis amount', 'est'],
  FinalAmount: ['final', 'final amt', 'final amount', 'final estimate'], Payment: ['payment', 'payment status'], PaymentMode: ['payment mode', 'mode'],
  Status: ['status', 'in process', 'in-process'], DeliveryDate: ['delivered', 'delivered on', 'delivery date', 'delivery'], DueDate: ['due', 'due date', 'promise date'],
  Remarks: ['remarks', 'remark', 'notes'], Store: ['store', 'branch'], Warranty: ['warranty']
};
var IMP = { rows: [] };
function impKey(h) { return String(h || '').toLowerCase().replace(/[^a-z0-9\/ \-]/g, ' ').replace(/\s+/g, ' ').trim(); }
function impMapHeaders(heads) {
  var map = {};
  heads.forEach(function (h, i) { var k = impKey(h); Object.keys(IMP_ALIAS).forEach(function (f) { if (map[f] === undefined && IMP_ALIAS[f].indexOf(k) >= 0) map[f] = i; }); });
  return map;
}
function impDate(v) {
  var s = String(v == null ? '' : v).trim(); if (!s) return '';
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); if (m) return m[1] + '-' + p2(+m[2]) + '-' + p2(+m[3]);
  m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})$/.exec(s); if (!m) return null;
  var y = m[3].length === 2 ? '20' + m[3] : m[3];
  if (+m[2] < 1 || +m[2] > 12 || +m[1] < 1 || +m[1] > 31) return null;
  return y + '-' + p2(+m[2]) + '-' + p2(+m[1]);
}
// Customer names are stored in ONE style: CAPITALS, single spaces (like the paper register)
function normTech(x) { var n = normName(x); return TECH_ALIAS[n] || n; }
function normName(x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().toUpperCase(); }
function impRow(raw, map, n) {
  var r = {}, note = [], err = [];
  IMP_FIELDS.forEach(function (f) { r[f] = map[f] === undefined ? '' : String(raw[map[f]] == null ? '' : raw[map[f]]).trim(); });
  r.Customer = normName(r.Customer); r.Technician = normTech(r.Technician);
  // register style: the "Payment" column may hold a payment option instead of Paid / Due
  var mv = (r.PaymentMode || r.Payment).toLowerCase().trim(), pm = '';
  if (/^(cash|offline)$/.test(mv)) pm = 'Cash';
  else if (/^(upi|gpay|google ?pay|phonepe|paytm|bhim|online)$/.test(mv)) pm = 'UPI';
  else if (/^credit/.test(mv)) pm = 'Credit Card';
  else if (/^debit/.test(mv)) pm = 'Debit Card';
  else if (/^(card|cheque|bank)$/.test(mv)) { if (/^card$/.test(mv)) err.push('Card: write Credit Card or Debit Card'); else if (r.PaymentMode) err.push('Payment option must be UPI / Cash / Debit Card / Credit Card'); }
  else if (r.PaymentMode) err.push('Payment option must be UPI / Cash / Debit Card / Credit Card');
  if (pm) { r.PaymentMode = pm; if (!/^(due|advance|paid)$/i.test(r.Payment)) r.Payment = ''; if (pm !== 'Cash') note.push(pm + ': 18% GST is added'); }
  if (r.Payment && !/^(due|advance|paid)$/i.test(r.Payment)) { err.push('Payment must be Paid / Due / Advance'); }
  else if (r.Payment) r.Payment = r.Payment.charAt(0).toUpperCase() + r.Payment.slice(1).toLowerCase();
  var st = r.Status.toLowerCase();
  if (/^ready/.test(st)) { r.Status = 'In Progress'; r.ReadyDate = 'today'; note.push('Marked Ready today'); }
  else if (/^deliver/.test(st) || (r.DeliveryDate && !st)) r.Status = 'Delivered';
  else if (/^(in ?progress|in process)/.test(st)) r.Status = 'In Progress';
  else if (/^pending/.test(st) || !st) r.Status = st ? 'Pending' : '';
  else { r.Status = ''; note.push('Status "' + raw[map.Status] + '" ignored'); }
  if (r.Status === 'Delivered' && !r.Payment && r.FinalAmount) r.Payment = 'Paid';
  var ph = String(r.Phone).split(/[\/,;&]|\s{2,}/)[0]; var np = normPhone(ph, true); if (np.err) err.push('Phone: ' + np.err); else r.Phone = np.v;
  if (!r.Customer) err.push('Customer name missing');
  if (!r.Product) err.push('Product missing'); else { var pm = PRODUCTS.filter(function (x) { return x.toLowerCase() === r.Product.toLowerCase(); })[0]; if (pm) r.Product = pm; }
  ['Date', 'DeliveryDate', 'DueDate'].forEach(function (f) { var d = impDate(r[f]); if (d === null) err.push(f + ' not understood (use dd/mm/yyyy)'); else r[f] = d; });
  ['Estimate', 'FinalAmount'].forEach(function (f) { if (r[f] !== '') { var x = Number(String(r[f]).replace(/[^0-9.]/g, '')); if (!isFinite(x)) err.push(f + ' is not a number'); else r[f] = String(x); } });
  if (r.Email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(r.Email)) err.push('Email looks wrong');
  if (r.Warranty) r.Warranty = /^in/i.test(r.Warranty) ? 'In Warranty' : 'Out of Warranty';
  if (r.Warranty === 'In Warranty') { err.push('In Warranty needs a bill no. and date: add this job by hand'); }
  var dup = jobs.filter(function (j) { return j.Phone === r.Phone && String(j.Product).toLowerCase() === String(r.Product).toLowerCase() && String(j.Serial || '').toLowerCase() === r.Serial.toLowerCase() && toISO(j.Date) === (r.Date || toISO(td())); })[0];
  if (dup) err.push('Already in the app as ' + dup.JobID);
  return { n: n, r: r, err: err, note: note };
}
function openImport() {
  if (ROLE !== 'owner') return;
  IMP = { rows: [] };
  openModal('<div class="mh"><div class="mt">Import jobs from Excel / CSV</div></div>' +
    '<p style="color:var(--ink3);font-size:13px;margin-bottom:10px">Use one row per job. First row = column names (Customer, Phone, Product, Brand, Model, Serial, Problem, Technician, Estimate, Final amount, Payment, Status, Delivered on, Remarks...). Photos are not needed. Job numbers are given automatically.</p>' +
    '<div class="ab" style="margin-bottom:10px"><button class="as" data-act="impTemplate">Download template (CSV)</button></div>' +
    '<div class="fg"><label class="fl" for="imp-file">Excel (.xlsx) or CSV file</label><input class="fi" id="imp-file" type="file" accept=".xlsx,.xls,.csv,text/csv"></div>' +
    '<div id="imp-prev"></div><button class="no" data-act="close">Close</button>');
}
function impTemplate() {
  var head = ['Date', 'Customer', 'Phone', 'Email', 'Address', 'City', 'Product', 'Brand', 'Model', 'Serial', 'Problem', 'Technician', 'Estimate', 'Final amount', 'Payment', 'Status', 'Delivered on', 'Remarks'];
  var ex = ['30/11/2026', 'Sample Customer', '9800000000', '', 'Hill Cart Road', 'Siliguri', 'Laptop', 'HP', 'Pavilion', 'CND123456', 'No power', 'Bimal', '1000', '1000', 'Cash', 'Delivered', '01/12/2026', 'Register job 338'];
  var blob = new Blob(['\ufeff' + head.join(',') + '\r\n' + ex.join(',')], { type: 'text/csv;charset=utf-8' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Placewell-Import-Template.csv';
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function csvParse(t) {
  var rows = [], row = [], cur = '', q = false;
  t = t.replace(/^\ufeff/, '');
  for (var i = 0; i < t.length; i++) {
    var c = t.charAt(i);
    if (q) { if (c === '"') { if (t.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t.charAt(i + 1) === '\n') i++; row.push(cur); cur = ''; if (row.join('') !== '') rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.join('') !== '') rows.push(row);
  return rows;
}
function loadXlsxLib() {
  if (window.XLSX) return Promise.resolve();
  return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'assets/xlsx.mini.min.js'; s.onload = ok; s.onerror = function () { no(new Error('Could not load the Excel reader. Save the sheet as CSV and try again.')); }; document.head.appendChild(s); });
}
function impReadFile(file) {
  var isCsv = /\.csv$/i.test(file.name) || /csv/.test(file.type);
  if (isCsv) return new Promise(function (ok, no) { var fr = new FileReader(); fr.onload = function () { ok(csvParse(String(fr.result))); }; fr.onerror = no; fr.readAsText(file); });
  return loadXlsxLib().then(function () {
    return new Promise(function (ok, no) {
      var fr = new FileReader();
      fr.onload = function () {
        try { var wb = XLSX.read(fr.result, { type: 'array' }); var ws = wb.Sheets[wb.SheetNames[0]]; ok(XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, dateNF: 'dd/mm/yyyy', defval: '' })); }
        catch (e) { no(new Error('Could not read this Excel file')); }
      };
      fr.onerror = no; fr.readAsArrayBuffer(file);
    });
  });
}
function impShow(rows) {
  rows = rows.filter(function (r) { return r.join('').trim() !== ''; });
  if (rows.length < 2) { $('imp-prev').innerHTML = '<p style="color:var(--red)">No data rows found.</p>'; return; }
  var map = impMapHeaders(rows[0]);
  if (map.Customer === undefined || map.Phone === undefined || map.Product === undefined) {
    $('imp-prev').innerHTML = '<p style="color:var(--red)">Columns Customer, Phone and Product are needed in the first row. Download the template to see the format.</p>'; return;
  }
  IMP.rows = rows.slice(1).map(function (r, i) { return impRow(r, map, i + 2); });
  var good = IMP.rows.filter(function (x) { return !x.err.length; }).length, bad = IMP.rows.length - good;
  $('imp-prev').innerHTML = '<div class="hint" style="margin:8px 0"><b>' + good + '</b> ready to import' + (bad ? ', <b style="color:var(--red)">' + bad + '</b> with problems (they will be skipped)' : '') + '.</div>' +
    '<div style="max-height:40vh;overflow:auto;border:1px solid var(--bd);border-radius:8px"><table class="tbl" style="font-size:12px;width:100%"><thead><tr><th>Row</th><th>Date</th><th>Customer</th><th>Phone</th><th>Product</th><th>Final</th><th>Status</th><th>Check</th></tr></thead><tbody>' +
    IMP.rows.map(function (x) { return '<tr><td>' + x.n + '</td><td>' + esc(x.r.Date || 'today') + '</td><td>' + esc(x.r.Customer) + '</td><td>' + esc(x.r.Phone) + '</td><td>' + esc([x.r.Product, x.r.Brand, x.r.Model].filter(Boolean).join(' ')) + '</td><td>' + esc(x.r.FinalAmount) + '</td><td>' + esc(x.r.Status || 'Pending') + '</td><td style="color:' + (x.err.length ? 'var(--red)' : 'var(--ink3)') + '">' + esc(x.err.length ? x.err.join('; ') : (x.note.join('; ') || 'OK')) + '</td></tr>'; }).join('') +
    '</tbody></table></div>' + (good ? '<button class="go" id="imp-go" data-act="impGo" style="margin-top:12px">Import ' + good + ' jobs</button>' : '');
}
function impGo(btn) {
  var todo = IMP.rows.filter(function (x) { return !x.err.length; });
  if (!todo.length) return;
  btn.disabled = true; var done = 0, fail = [], skipped = 0, i = 0;
  function payload(x) { var d = {}; Object.keys(x.r).forEach(function (k) { if (x.r[k] !== '') d[k] = x.r[k]; }); if (d.ReadyDate === 'today') d.ReadyDate = toISO(td()); return d; }
  function next() {
    if (i >= todo.length) return finish();
    var chunk = todo.slice(i, i + 10); i += chunk.length;
    btn.textContent = 'Importing… ' + Math.min(i, todo.length) + ' of ' + todo.length;
    return api('importJobs', { rows: chunk.map(payload) }).then(function (res) {
      res.results.forEach(function (r, k) { if (r.ok) done++; else if (r.skipped) skipped++; else fail.push('Row ' + chunk[k].n + ': ' + r.error); if (r.warn) fail.push('Row ' + chunk[k].n + ': ' + r.warn); });
      return next();
    });
  }
  function finish() {
    syncAll(true);
    $('imp-prev').innerHTML = '<div class="hint" style="margin:8px 0"><b>' + done + '</b> jobs imported' + (skipped ? ', ' + skipped + ' already existed' : '') + (fail.length ? ', <b style="color:var(--red)">' + fail.length + ' problem(s)</b>' : '') + '.</div>' + (fail.length ? '<ul style="font-size:12px;color:var(--red)">' + fail.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '');
    toast(done + ' jobs imported');
  }
  if (!LIVE) { todo.forEach(function (x) { demoAdd('jobs', payload(x)); done++; }); renderAll(); return finish(); }
  next().catch(function (e) { explain(e); btn.disabled = false; btn.textContent = 'Retry import'; });
}
