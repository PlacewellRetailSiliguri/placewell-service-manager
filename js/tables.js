// Desktop register tables and sorting
'use strict';
/* =====================================================================
   REGISTER TABLES (desktop) + CSV EXPORT
   ===================================================================== */
var TBL = {
  jobs: { idk: 'JobID', cols: [['JobID', 'Job No', 'id'], ['Date', 'Received', 'date'], ['DeliveryDate', 'Delivered', 'date'], ['_status', 'Status'], ['DueDate', 'Due', 'date'], ['Customer', 'Customer'], ['Phone', 'Phone'], ['Product', 'Product / Model', 'txt', 'prod'], ['Serial', 'Serial / IMEI'], ['Warranty', 'Warranty'], ['Problem', 'Problem', 'txt', 'wide'], ['Technician', 'Technician'], ['Store', 'Store'], ['_result', 'Result'], ['FinalAmount', 'Final', 'num'], ['ServiceCharge', 'Service charge', 'num'], ['Antivirus', 'Antivirus', 'num'], ['AMC', 'AMC', 'num'], ['PartsCost', 'Parts cost', 'num'], ['_profit', 'Profit', 'num'], ['GST', 'GST', 'num'], ['Payment', 'Payment'], ['PaymentMode', 'Mode'], ['UpiRef', 'UPI txn ID']] },
  challans: { idk: 'ChallanID', cols: [['ChallanID', 'Challan No', 'id'], ['Date', 'Date', 'date'], ['Store', 'Store'], ['Customer', 'Customer'], ['Phone', 'Phone'], ['Product', 'Product / Model', 'txt', 'prod'], ['Serial', 'Serial / IMEI'], ['CallType', 'Call type'], ['ServiceType', 'Service'], ['JobNo', 'Job No', 'id'], ['Problem', 'Problem', 'txt', 'wide']] },
  vendors: { idk: 'VendorJobID', cols: [['VendorJobID', 'Vendor Job', 'id'], ['JobNo', 'Job No', 'id'], ['SentDate', 'Sent', 'date'], ['_status', 'Status'], ['_progress', 'Product status', 'txt', 'wide'], ['Customer', 'Customer'], ['Product', 'Product'], ['VendorName', 'Vendor'], ['WorkDone', 'Work done / reason', 'txt', 'wide'], ['Problem', 'Problem reported', 'txt', 'wide'], ['ExpectedReturn', 'Due back', 'date'], ['ActualReturn', 'Returned', 'date'], ['VendorCharge', 'Vendor fee', 'num'], ['Serial', 'Serial / IMEI'], ['Store', 'Store'], ['VendorContact', 'Vendor phone'], ['VendorAddress', 'Vendor address', 'txt']] }
};
TBL.buybacks = { idk: 'BuyBackID', cols: [['BuyBackID', 'Buy-back No', 'id'], ['Date', 'Bought', 'date'], ['SoldDate', 'Sold', 'date'], ['_status', 'Status'], ['Store', 'Store'], ['Category', 'Type'], ['Brand', 'Brand'], ['Model', 'Model no.'], ['Serial', 'Serial / IMEI'], ['Processor', 'Processor'], ['RAM', 'RAM'], ['Storage', 'Storage'], ['SellerName', 'Seller'], ['SellerPhone', 'Seller phone'], ['PricePaid', 'Paid (Rs.)', 'num'], ['AskingPrice', 'Asking (Rs.)', 'num'], ['SalePrice', 'Sold for (Rs.)', 'num'], ['_profit', 'Profit (Rs.)', 'num'], ['_use', 'In use / assigned to'], ['BuyerName', 'Buyer']] };
TBL.assets = { idk: 'AssetID', cols: [['AssetID', 'Asset No', 'id'], ['Category', 'Type'], ['Brand', 'Brand'], ['Name', 'Name / model'], ['Serial', 'Serial'], ['_status', 'Status'], ['AssignedTo', 'Used by'], ['Location', 'Location'], ['Store', 'Store'], ['Processor', 'Processor'], ['RAM', 'RAM'], ['Storage', 'Storage'], ['OS', 'OS'], ['PurchaseDate', 'Purchased', 'date'], ['WarrantyUntil', 'Warranty until', 'date'], ['Cost', 'Cost (Rs.)', 'num']] };
var listOrder = -1; try { if (localStorage.getItem('pw_order2') === '1') listOrder = 1; } catch (e) {}   // -1 = newest first (default), 1 = oldest first (like the paper register)
var sortState = { jobs: { k: 'Date', d: listOrder }, challans: { k: 'Date', d: listOrder }, vendors: { k: 'SentDate', d: listOrder }, buybacks: { k: 'Date', d: listOrder }, assets: { k: 'AssetID', d: -1 } };
function ordered(rows, dk, ik) { return rows.slice().sort(function (a, b) { var x = (parseDMY(a[dk]) || 0) - (parseDMY(b[dk]) || 0); if (x) return x * listOrder; var m = /(\d+)$/, p = m.exec(a[ik]), r = m.exec(b[ik]); return ((p ? +p[1] : 0) - (r ? +r[1] : 0)) * listOrder; }); }
function numOf(v) { var n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : null; }
function cellText(type, r, k) {
  if (k === '_status') return type === 'jobs' ? statusLabel(effStatus(r)) : (r.Status === 'Sold' ? 'Sold' : (type === 'buybacks' ? 'In stock' : r.Status));
  if (type === 'buybacks' && k === '_use') return bbUseTxt(r);
  if (type === 'buybacks' && k === 'Storage') return bbStor(r);
  if (type === 'buybacks' && k === '_profit') return bbProfit(r) === '' ? '' : String(bbProfit(r));
  if (type === 'buybacks' && k === 'PricePaid' && r.PricePaid !== '' && !(Number(r.PricePaid) > 0)) return '';
  if (k === '_progress') return vendorProgress(r);
  if (k === '_result') return resultOf(r);
  if (k === '_profit') return profitOf(r) === '' ? '' : String(profitOf(r));
  return r[k] == null ? '' : String(r[k]);
}
function sortKeyVal(type, r, c) {
  var t = c[2] || 'txt', v = cellText(type, r, c[0]);
  if (t === 'date') { var d = parseDMY(v); return d ? d.getTime() : -1; }
  if (t === 'num') { var n = numOf(v); return n === null ? -1 : n; }
  if (t === 'id') { var m = /(\d+)$/.exec(v); return m ? parseInt(m[1], 10) : -1; }
  return v.toLowerCase();
}
function sortRows(type, rows) {
  var st = sortState[type], col = null;
  TBL[type].cols.forEach(function (c) { if (c[0] === st.k) col = c; });
  if (!col) return rows.slice();
  return rows.slice().sort(function (a, b) {
    var x = sortKeyVal(type, a, col), y = sortKeyVal(type, b, col);
    if (typeof x === 'string') return x.localeCompare(y) * st.d;
    return (x - y) * st.d;
  });
}
function tableHTML(type, rows, rel) {
  var T = TBL[type], st = sortState[type];
  if (!rows.length) return '<div class="empty">Nothing to show</div>';
  var head = '<tr>' + T.cols.map(function (c) {
    var on = st.k === c[0];
    return '<th class="' + (c[2] === 'num' ? 'r ' : '') + (on ? 'on' : '') + '" data-act="sort" data-type="' + type + '" data-k="' + esc(c[0]) + '" aria-sort="' + (on ? (st.d > 0 ? 'ascending' : 'descending') : 'none') + '">' + esc(c[1]) + '<span class="sa">' + (on ? (st.d > 0 ? '▲' : '▼') : '') + '</span></th>';
  }).join('') + '</tr>';
  var body = (rel === 'rel' ? rows : sortRows(type, rows)).map(function (r) {
    var over = type === 'jobs' && effStatus(r) === 'Overdue';
    var late = type === 'vendors' && r.Status === 'At Vendor' && parseDMY(r.ExpectedReturn) && parseDMY(r.ExpectedReturn) < new Date(new Date().setHours(0, 0, 0, 0));
    return '<tr class="' + (over || late ? 'tr-over' : '') + '" data-act="' + (type === 'jobs' ? 'job' : (type === 'challans' ? 'challan' : (type === 'buybacks' ? 'buy' : (type === 'assets' ? 'asset' : 'vendor')))) + '" data-id="' + esc(r[T.idk]) + '" tabindex="0">' + T.cols.map(function (c) {
      var k = c[0], v = cellText(type, r, k);
      if (k === '_status') {
        var key = type === 'jobs' ? effStatus(r) : (type === 'assets' ? ofKey(r) : type === 'buybacks' ? (r.Status === 'Sold' ? 'Delivered' : 'Progress') : vStatusKey(r));
        return '<td><span class="badge b-' + esc(key) + '">' + esc(v) + '</span></td>';
      }
      if (c[2] === 'num') return '<td class="r">' + (numOf(v) === null ? '<span class="mute">—</span>' : esc(numOf(v).toLocaleString('en-IN'))) + '</td>';
      if (k === T.idk) return '<td class="idc">' + esc(v) + '</td>';
      if (c[3] === 'prod') return '<td class="prod" title="' + esc(v + ' ' + brandModel(r)) + '">' + (v ? esc(v) : '<span class="mute">—</span>') + (brandModel(r) ? '<small>' + esc(brandModel(r)) + '</small>' : '') + '</td>';
      var cls = (c[3] === 'wide' ? 'wide' : '') + (k === 'DueDate' && over ? ' late' : '') + (k === 'ExpectedReturn' && late ? ' late' : '');
      return '<td class="' + cls + '" title="' + esc(v) + '">' + (v ? esc(v) : '<span class="mute">—</span>') + '</td>';
    }).join('') + '</tr>';
  }).join('');
  var sum = '<div class="tbl-sum"><b>' + rows.length + '</b> of ' + listFor(type).length + ' records';
  if (type === 'jobs') {
    var add = 0, fin = 0, gst = 0, pend = 0; rows.forEach(function (r) { add += addonTotal(r); fin += numOf(amtRaw(r)) || 0; gst += numOf(r.GST) || 0; if (r.Status === 'Delivered' && r.Payment !== 'Paid') pend++; });
    sum += ' &nbsp;·&nbsp; Final billed <b>Rs. ' + fin.toLocaleString('en-IN') + '</b> &nbsp;·&nbsp; Add-ons <b>Rs. ' + add.toLocaleString('en-IN') + '</b> &nbsp;·&nbsp; GST <b>Rs. ' + gst.toLocaleString('en-IN') + '</b> &nbsp;·&nbsp; Delivered, payment not settled <b>' + pend + '</b>';
  }
  if (type === 'vendors') {
    var chg = 0; rows.forEach(function (r) { chg += numOf(r.VendorCharge) || 0; }); sum += ' &nbsp;·&nbsp; Vendor charges <b>Rs. ' + chg.toLocaleString('en-IN') + '</b>';
  }
  if (type === 'buybacks') {
    var stk = 0, sld = 0, prf = 0; rows.forEach(function (r) { if (r.Status === 'Sold') { sld += numOf(r.SalePrice) || 0; var pf = bbProfit(r); if (pf !== '') prf += pf; } else stk += numOf(r.PricePaid) || 0; });
    sum += ' &nbsp;·&nbsp; Money in stock <b>Rs. ' + stk.toLocaleString('en-IN') + '</b> &nbsp;·&nbsp; Sold for <b>Rs. ' + sld.toLocaleString('en-IN') + '</b>' + (can('owner') ? ' &nbsp;·&nbsp; Profit <b>Rs. ' + prf.toLocaleString('en-IN') + '</b>' : '');
  }
  if (type === 'assets') { sum += ' &nbsp;·&nbsp; In use <b>' + rows.filter(function (r) { return r.Status === 'In use'; }).length + '</b> &nbsp;·&nbsp; Under repair <b>' + rows.filter(function (r) { return r.Status === 'Under repair'; }).length + '</b>' + (can('owner') ? ' &nbsp;·&nbsp; Total cost <b>Rs. ' + ofSum(rows, function (r) { return r.Cost; }).toLocaleString('en-IN') + '</b>' : ''); }
  sum += '</div>';
  return '<div class="tbl-scroll"><table class="reg"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' + sum;
}
/* ---------- Monthly Excel report (owner): one workbook, a sheet each for jobs, challans, vendor jobs + a summary ---------- */
function monthOpen() {
  if (!can('del')) return toast('Only the admin can export');
  var d = new Date(), cur = d.getFullYear() + '-' + p2(d.getMonth() + 1);
  openModal('<div class="mh"><div class="mt">Monthly Excel report</div></div>' +
    fg('Month', 'm-month', 'type="month"', monF.jobs || monF.vendors || monF.buybacks || cur) +
    '<p style="color:var(--ink3);font-size:12px;margin:6px 0 12px">One workbook: a Summary sheet, then the Service, Challan, Vendor and Buy-back registers for that month with the same columns as on screen and a total row. Store: ' + esc(storeFilter) + '.</p>' +
    '<div class="btns"><button class="no" data-act="close">Cancel</button><button class="go" data-act="monthGo">Download Excel</button></div>');
}
function monthGo() {
  var ym = v$('m-month'); if (!/^\d{4}-\d{2}$/.test(ym)) return toast('Choose a month');
  var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
  function inM(dmy) { var d = parseDMY(dmy); return d && d.getFullYear() === y && d.getMonth() + 1 === m; }
  var J = jobs.filter(inStore).filter(function (r) { return inM(r.Date); }), C = challans.filter(inStore).filter(function (r) { return inM(r.Date); }), V = vendors.filter(inStore).filter(function (r) { return inM(r.SentDate); }), B = can('write') ? buybacks.filter(inStore).filter(function (r) { return inM(r.Date) || (r.Status === 'Sold' && inM(r.SoldDate)); }) : [];
  if (!J.length && !C.length && !V.length && !B.length) return toast('No records in that month');
  loadXlsxLib().then(function () {
    // same columns and headings as the on-screen registers
    function regAoa(type, rows) {
      var T = TBL[type], head = T.cols.map(function (c) { return c[1]; }), out = [head];
      sortRows(type, rows).forEach(function (r) {
        out.push(T.cols.map(function (c) {
          var v = cellText(type, r, c[0]);
          if (c[3] === 'prod') return [v, brandModel(r)].filter(Boolean).join(' ');
          if (c[2] === 'num') { var n = numOf(v); return n === null ? '' : n; }
          return v;
        }));
      });
      var tot = ['TOTAL'], any = false;
      T.cols.forEach(function (c, i) { if (i === 0) return; if (c[2] === 'num') { var t = 0; out.slice(1).forEach(function (x) { t += Number(x[i]) || 0; }); tot.push(t); any = true; } else tot.push(''); });
      if (any) out.push(tot);
      return out;
    }
    function plain(r) { var o = {}; Object.keys(r).forEach(function (k) { if (k === 'PhotoFolder') return; var x = r[k]; o[k] = (x == null ? '' : (/^-?\d+(\.\d+)?$/.test(String(x)) && !/phone|pincode|serial|mobile|id$/i.test(k) && String(x).length < 12 ? Number(x) : String(x))); }); return o; }
    var fin = 0, add = 0, gst = 0, tot = 0, paid = 0, due = 0, deliv = 0, pend = 0, byStore = {}, byMode = {};
    J.forEach(function (r) { var f = numOf(amtRaw(r)) || 0, a = addonTotal(r), g = numOf(r.GST) || 0, t = f + a + g; fin += f; add += a; gst += g; tot += t;
      if (r.Status === 'Delivered') { deliv++; if (r.Payment === 'Paid') paid += t; else due += t; } else pend++;
      byStore[r.Store || '-'] = (byStore[r.Store || '-'] || 0) + 1; if (r.Payment === 'Paid' && t) { var mn = modeName(r.PaymentMode) || 'Not set'; byMode[mn] = (byMode[mn] || 0) + t; } });
    var mname = new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    var S = [['Placewell Retail - Monthly report'], ['Month', mname], ['Store', storeFilter], [], ['Service jobs received', J.length], ['Delivered', deliv], ['Unrepaired (service charge only)', J.filter(isUnrep).length], ['Not yet delivered', pend], ['Challans', C.length], ['Vendor jobs', V.length],
      [], ['Final amounts (Rs.)', fin], ['Add-ons (Rs.)', add], ['GST (Rs.)', gst], ['Total billed (Rs.)', tot], ['Delivered and paid (Rs.)', paid], ['Delivered, payment due (Rs.)', due], [], ['Jobs by store']];
    Object.keys(byStore).forEach(function (k) { S.push([k, byStore[k]]); }); S.push([], ['Paid amount by payment option']);
    Object.keys(byMode).forEach(function (k) { S.push([k, byMode[k]]); });
    if (B.length) {
      var bIn = B.filter(function (r) { return inM(r.Date); }), bSold = B.filter(function (r) { return r.Status === 'Sold' && inM(r.SoldDate); }), bPaid = 0, bSale = 0, bProf = 0;
      bIn.forEach(function (r) { bPaid += numOf(r.PricePaid) || 0; }); bSold.forEach(function (r) { bSale += numOf(r.SalePrice) || 0; var pf = bbProfit(r); if (pf !== '') bProf += pf; });
      S.push([], ['Buy-back (second-hand)'], ['Devices bought', bIn.length], ['Money paid to sellers (Rs.)', bPaid], ['Devices sold', bSold.length], ['Sold for (Rs.)', bSale], ['Profit on sold devices (Rs.)', bProf]);
    }
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(S), 'Summary');
    [['Service Jobs', 'jobs', J], ['Challans', 'challans', C], ['Vendor Jobs', 'vendors', V], ['Buy-backs', 'buybacks', B]].forEach(function (p) { if (p[2].length) { var ws = XLSX.utils.aoa_to_sheet(regAoa(p[1], p[2])); ws['!cols'] = TBL[p[1]].cols.map(function (c) { return { wch: c[3] === 'wide' ? 34 : (c[3] === 'prod' ? 28 : 14) }; }); XLSX.utils.book_append_sheet(wb, ws, p[0]); } });
    XLSX.writeFile(wb, 'Placewell-Monthly-' + ym + '.xlsx');
    closeModal(); toast('Downloaded ' + mname + ' report');
  }).catch(function (e) { toast(e.message || 'Could not build the Excel file'); });
}
function csvCell(v) {
  var s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s;       // stop spreadsheet formulas
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

// owner-only columns (parts cost, profit) are dropped for staff and technicians
function syncCols() {
  var T = TBL.jobs; T.all = T.all || T.cols.slice();
  T.cols = T.all.filter(function (c) { return can('owner') || (c[0] !== 'PartsCost' && c[0] !== '_profit'); });
  var A = TBL.assets; A.all = A.all || A.cols.slice(); A.cols = A.all.filter(function (c) { return can('owner') || c[0] !== 'Cost'; });
  var B = TBL.buybacks; B.all = B.all || B.cols.slice();
  B.cols = B.all.filter(function (c) { return can('owner') || c[0] !== '_profit'; });
}
