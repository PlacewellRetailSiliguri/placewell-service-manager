// Printing: job sheet, receipt, challan, vendor memo
'use strict';
/* =====================================================================
   PRINTING  (all values escaped; opens a clean A4 page with 1 inch margins)
   ===================================================================== */
var PRINT_LOGO = 'data:image/jpeg;base64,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';
function printHTML(html) {
  var w = window.open('', '_blank');
  if (w) { w.document.open(); w.document.write(html); w.document.close(); w.focus(); setTimeout(function () { try { w.print(); } catch (e) {} }, 500); return; }
  var fr = $('pf'); fr.onload = function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {} }; fr.srcdoc = html;
}

/* Code 39 barcode (so a job sheet can be scanned later). Returns an SVG string, or '' when the text has characters Code 39 cannot hold. */
var C39 = { '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw', '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
  'A': 'wnnnnwnnw', 'B': 'nnwnnwnnw', 'C': 'wnwnnwnnn', 'D': 'nnnnwwnnw', 'E': 'wnnnwwnnn', 'F': 'nnwnwwnnn', 'G': 'nnnnnwwnw', 'H': 'wnnnnwwnn', 'I': 'nnwnnwwnn', 'J': 'nnnnwwwnn',
  'K': 'wnnnnnnww', 'L': 'nnwnnnnww', 'M': 'wnwnnnnwn', 'N': 'nnnnwnnww', 'O': 'wnnnwnnwn', 'P': 'nnwnwnnwn', 'Q': 'nnnnnnwww', 'R': 'wnnnnnwwn', 'S': 'nnwnnnwwn', 'T': 'nnnnwnwwn',
  'U': 'wwnnnnnnw', 'V': 'nwwnnnnnw', 'W': 'wwwnnnnnn', 'X': 'nwnnwnnnw', 'Y': 'wwnnwnnnn', 'Z': 'nwwnwnnnn', '-': 'nwnnnnwnw', '*': 'nwnnwnwnn' };
function code39(text, h) {
  var t = String(text || '').toUpperCase(), i, k, x = 0, bars = '', n = 1.4, w = 3.6;
  if (!t || /[^0-9A-Z-]/.test(t)) return '';
  var seq = ('*' + t + '*').split('');
  for (i = 0; i < seq.length; i++) {
    var p = C39[seq[i]];
    for (k = 0; k < 9; k++) {
      var wd = p.charAt(k) === 'w' ? w : n;
      if (k % 2 === 0) bars += '<rect x="' + x.toFixed(2) + '" y="0" width="' + wd + '" height="' + (h || 34) + '"/>';
      x += wd;
    }
    x += n;
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.ceil(x) + '" height="' + (h || 34) + '" viewBox="0 0 ' + Math.ceil(x) + ' ' + (h || 34) + '" fill="#000">' + bars + '</svg>';
}
/* QR code as inline SVG (library: assets/qrcode.min.js). Returns '' if the library did not load. It holds store contact details and the job number only, never customer data. */
// Amount the customer pays by UPI for a job: final amount + add-ons + 18% GST (UPI is a digital payment)
function upiAmount(j) { var sub = subTotal(j); return Math.round((sub + gstOn(sub, 'UPI')) * 100) / 100; }
function upiLink(amount, jobId) {
  return 'upi://pay?pa=' + UPI_ID + '&pn=' + encodeURIComponent(UPI_NAME) + '&am=' + Number(amount).toFixed(2) + '&cu=INR&tn=' + encodeURIComponent('Job ' + jobId);
}
function canPayQr(j) { return !!UPI_ID && hasBill(j) && upiAmount(j) > 0 && j.Payment !== 'Paid' && j.Warranty !== 'In Warranty'; }
function openPayQr(id) {
  var j = byId(jobs, 'JobID', id); if (!j || !canPayQr(j)) return toast(UPI_ID ? 'Enter the final amount first (Edit job)' : 'UPI ID is not set up yet');
  var amt = upiAmount(j), qr = qrSvg(upiLink(amt, id));
  openModal('<div class="mh"><div class="mt">Payment QR</div></div>' +
    '<div style="text-align:center"><div style="font-family:var(--fh);font-size:34px;font-weight:800;color:var(--amber)">' + esc(money(amt)) + '</div>' +
    '<div style="color:var(--ink2);font-size:13px;margin-bottom:8px">' + esc(j.Customer) + ' &middot; ' + esc(id) + (Number(j.GST) || subTotal(j) ? ' &middot; incl. 18% GST on UPI' : '') + '</div>' +
    '<div style="width:260px;max-width:80vw;margin:0 auto;background:#fff;padding:8px;border-radius:12px">' + qr + '</div>' +
    '<p style="color:var(--ink3);font-size:12px;margin:10px 0">Customer scans with PhonePe, Google Pay, Paytm or any UPI app. The amount is already filled in. Check the payment in your PhonePe Business app or SMS, then mark the job Paid.</p></div>' +
    '<button class="no" data-act="close">Close</button>');
}
function gPayQr(j) {
  var amt = upiAmount(j), qr = qrSvg(upiLink(amt, j.JobID));
  return qr ? '<div style="flex:.55"><div class="qr"><div><b>Pay Rs. ' + esc(amt.toLocaleString('en-IN')) + '</b><br>PhonePe / any UPI app</div>' + qr + '</div></div>' : '';
}
function qrSvg(text) {
  try {
    if (typeof qrcode !== 'function') return '';
    var q = qrcode(0, 'M'); q.addData(text); q.make();
    var n = q.getModuleCount(), m = 3, d = '', r, c;
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 2 * m) + ' ' + (n + 2 * m) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  } catch (e) { return ''; }
}
function challanQrText(c) {
  var p = PICKUP_POINTS.filter(function (x) { return x.name === c.Store; })[0] || PICKUP_POINTS[0];
  var web = (COMPANY.lines[COMPANY.lines.length - 1] || '').split(/\s*\|\s*/);
  return ['Placewell Retail', 'Job: ' + c.no, 'Store: ' + p.name, 'Address: ' + p.head.join(' '), COMPANY.contacts.split(/\s*\|\s*/).join('\n'),
    'Web: ' + web[0], 'Email: ' + web[1], COMPANY.taxLine.split('|')[0].trim()].join('\n');
}
/* ---- shared print layout: classic boxed delivery-challan style (thin black lines, plain text), used by every document ---- */
var GCSS = '.g{border:1px solid #000;font-size:12.5px;color:#000;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
  '.g .gt{position:relative;text-align:center;font-weight:700;font-size:17px;padding:9px 12px;min-height:40px;border-bottom:1px solid #000}' +
  '.g .gt .cp{position:absolute;right:10px;top:50%;transform:translateY(-50%);width:236px;display:grid;grid-template-columns:1fr 1fr;gap:1px 4px;text-align:left;font-size:8px;font-weight:400;line-height:1.5}.g .gt .cp span{white-space:nowrap}.g .gt .cp i,.g .acc i{display:inline-block;width:8px;height:8px;border:1px solid #000;margin-right:3px}' +
  '.g .gt.v-grey{background:#e4e4e4}.g .gt.v-outline{border-bottom:4px double #000}.g .gt.v-stripe{background:repeating-linear-gradient(135deg,#efefef 0,#efefef 8px,#fff 8px,#fff 16px)}.g .gt.v-dash{border-bottom:2px dashed #000}.g .gt.v-light{background:#f2f2f2}' +
  '.g .gc{display:flex;border-bottom:1px solid #000}.g .gl{flex:2;display:flex;gap:12px;padding:9px 12px;align-items:flex-start;min-width:0}.g .gl img{width:100px;height:50px;flex:none}.g .gl>div>b{font-size:13px;white-space:nowrap;display:block;margin-bottom:3px}.g .gl div{font-size:11.5px}' +
  '.g .gm{flex:1;border-left:1px solid #000;padding:8px 12px;min-width:0}' +
  '.g .gr{display:flex;border-bottom:1px solid #000}.g .gr>div{flex:1;padding:8px 12px;min-width:0}.g .gr>div+div{border-left:1px solid #000}' +
  '.g h4{margin:0 0 4px;font-size:12.5px;font-weight:700}' +
  '.g .kv{display:flex;line-height:1.6}.g .kv b{width:38%;flex:none;font-weight:400}.g .kv span{flex:1;word-break:break-word;font-weight:600;min-height:1.6em}.g .kv>span{position:relative;padding-left:10px}.g .kv>span:before{content:":";position:absolute;left:0;font-weight:400}' +
  '.g h4.pht{margin:8px 0 4px}.g .phs{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.g .phs div{padding-bottom:3px;text-align:center;font-size:8.5px;line-height:1.3}.g .phs img{display:block;width:100%;height:58px;object-fit:cover;border:1px solid #000}' +
  '.g .em1{white-space:nowrap;display:inline-block;max-width:100%}.g .tx{font-size:13px;line-height:1.55;min-height:24px;font-weight:600}' +
  '.g table{border-collapse:collapse;width:100%}.g th,.g td{border:1px solid #000;padding:5px 8px;text-align:left;font-size:12.5px}.g th:first-child,.g td:first-child{border-left:0}.g th:last-child,.g td:last-child{border-right:0}' +
  '.g th{text-align:center;font-weight:700;background:#f3f3f3}.g thead{display:table-header-group}.g tr{page-break-inside:avoid}' +
  '.g .gi td{border-top:0;border-bottom:0;vertical-align:top;font-weight:600}.g .gi tr.fill td{padding:0}.g .bl td{height:28px;border-bottom:1px solid #000}' +
  '.g .gd{border-top:1px solid #000}.g .gd td{border-top:1px solid #000;border-bottom:1px solid #000;height:34px;vertical-align:middle;font-weight:700}' +
  '.g .aw{padding:7px 12px;border-bottom:1px solid #000;font-size:12.5px}.g .aw b{font-weight:700}' +
  '.g .rmk{padding:8px 12px;border-bottom:1px solid #000}.g .rm{min-height:40px;padding:1px 0;font-size:13px;line-height:22px;font-weight:600;background:repeating-linear-gradient(to bottom,transparent 0,transparent 21px,#bbb 21px,#bbb 22px)}' +
  '.g .acc{margin-top:7px;font-size:12px;line-height:1.8}.g .acc i{width:10px;height:10px;margin:0 4px -1px 12px}.g .acc i:first-of-type{margin-left:6px}' +
  '.g .qr{margin-top:6px;display:flex;justify-content:flex-end;align-items:center;gap:8px;font-size:9.5px;text-align:right;line-height:1.35}.g .qr svg{width:72px;height:72px;flex:none}.g .hx{display:flex;align-items:center;gap:16px;margin-top:9px}.g .hx .bc{margin:0;flex:none;width:170px}.g .hx .hn{font-size:10px;line-height:1.45}.g .bc{margin-top:8px}.g .bc svg{display:block;max-width:100%;height:30px}.g .bc div{font-size:9.5px;letter-spacing:3px;margin-top:2px}' +
  '.g .gb{display:flex;border-bottom:1px solid #000}.g .gb>div{flex:1;padding:8px 12px;min-height:112px;position:relative;min-width:0}.g .gb>div+div{border-left:1px solid #000}.g .gb.s>div{min-height:96px}.g .gb p{margin:2px 0;font-size:11px;line-height:1.5}.g .gb p.em b{font-weight:700}' +
  '.g .gb .sig{position:absolute;left:12px;right:12px;bottom:8px;text-align:center;font-size:10.5px;border-top:1px solid #000;padding-top:3px}' +
  '.g .fl{padding:7px 12px;border-bottom:1px solid #000;font-size:12.5px}.g .sm th,.g .sm td{padding:4px 7px;font-size:11.5px}' +
  '.g .tc{border-bottom:1px solid #000;padding-bottom:2px}.g .tc h4{margin:0 0 2px;padding:4px 12px;text-align:center;letter-spacing:1.5px;font-size:11.5px;background:#f3f3f3;border-bottom:1px solid #000}' +
  '.g .tr{display:flex;padding:1px 12px;font-size:9.5px;line-height:1.4;white-space:nowrap}.g .tr+.tr{border-top:1px solid #ddd}.g .tr.key{font-weight:700;background:#f3f3f3}.g .tr.key b{font-weight:700}.g .tr i{font-style:normal;width:20px;flex:none}.g .tr b{width:150px;flex:none;padding-right:8px}.g .tr span{flex:1;min-width:0;overflow:hidden}' +
  '.g .ftr{padding:4px 12px;font-size:10px;text-align:center;font-style:italic}';
function H(x) { return { h: x }; }
function gv(x) { return x && x.h !== undefined ? x.h : esc(x == null ? '' : x); }
function gk(title, pairs, extra) { return '<div>' + (title ? '<h4>' + esc(title) + ' :</h4>' : '') + pairs.map(function (p) { return '<div class="kv"><b>' + esc(p[0]) + '</b><span>' + gv(p[1]) + '</span></div>'; }).join('') + (extra || '') + '</div>'; }
function gr() { return '<div class="gr">' + Array.prototype.slice.call(arguments).join('') + '</div>'; }
function gr0(a, b) { return '<div class="gr"><div style="flex:1.05">' + a + '</div><div style="flex:.95">' + b + '</div></div>'; }
// an email stays on ONE line: the font shrinks a little for long addresses so the columns never break
function gem(e) { if (!e) return ''; var n = String(e).length; return H('<span class="em1" style="font-size:' + (n <= 24 ? 12.5 : n <= 30 ? 11 : n <= 34 ? 10 : 9.5) + 'px' + (n > 34 ? ';white-space:normal;word-break:break-all' : '') + '">' + esc(e) + '</span>'); }
function gbox(title, inner) { return '<div class="rmk"><h4>' + esc(title) + ' :</h4>' + inner + '</div>'; }
function glines(text, n) { return '<div class="rm" style="min-height:' + (n || 2) * 22 + 'px">' + esc(text || '') + '</div>'; }
function gtx(text, title, extra) { return '<div><h4>' + esc(title || 'Problem reported') + ' :</h4><div class="tx">' + esc(text || '') + '</div>' + (extra || '') + '</div>'; }
var NW1 = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
var NW10 = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function nw99(n) { return n < 20 ? NW1[n] : NW10[Math.floor(n / 10)] + (n % 10 ? '-' + NW1[n % 10] : ''); }
function nw999(n) { var h = Math.floor(n / 100), r = n % 100; return (h ? NW1[h] + ' Hundred' + (r ? ' ' : '') : '') + (r ? nw99(r) : ''); }
// Indian system (Thousand, Lakh, Crore): 1000 -> "Rupees One Thousand Only"
function rupeesInWords(v) {
  var n = Number(v); if (v === '' || v == null || !isFinite(n) || n < 0 || n >= 1e10) return '';
  var r = Math.floor(n), p = Math.round((n - r) * 100); if (p === 100) { r += 1; p = 0; }
  if (!r && !p) return 'Zero Rupees Only';
  var parts = [[Math.floor(r / 1e7), 'Crore'], [Math.floor(r % 1e7 / 1e5), 'Lakh'], [Math.floor(r % 1e5 / 1e3), 'Thousand'], [r % 1000, '']], w = [];
  parts.forEach(function (x) { if (x[0]) w.push(nw999(x[0]) + (x[1] ? ' ' + x[1] : '')); });
  return 'Rupees ' + (w.join(' ') || 'Zero') + (p ? ' and ' + nw99(p) + ' Paise' : '') + ' Only';
}
function gphotos(p) {
  if (!p) return '';
  return '<h4 class="pht">Click Photographs :</h4><div class="phs">' + PHOTO_SIDES.map(function (x) { return p[x[0]] ? '<div><img src="' + p[x[0]] + '" alt=""><span>' + esc(x[1].replace(' side', '')) + '</span></div>' : ''; }).join('') + '</div>';
}
function gtab(heads, rows, widths, cls, fill) {
  return '<table class="' + (cls || '') + '"><thead><tr>' + heads.map(function (h, i) { return '<th' + (widths && widths[i] ? ' style="width:' + widths[i] + '"' : '') + '>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + gv(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
    (fill ? '<tr class="fill">' + heads.map(function () { return '<td style="height:' + fill + 'px"></td>'; }).join('') + '</tr>' : '') + '</tbody></table>';
}
function gamt(qty, label, value) {
  return '<table class="gd"><tr>' + (qty ? '<td style="width:24%">Total Qty : ' + esc(qty) + '</td>' : '') + '<td style="text-align:right">' + esc(label) + '</td><td style="width:30%">' + value + '</td></tr></table>';
}
// amount line + amount in words, used by the challan and the job card
function gBill(j) {
  var inw = j.Warranty === 'In Warranty', total = totalOf(j), free = inw && !total, show = hasBill({ Outcome: j.Outcome, FinalAmount: j.FinalAmount, ServiceCharge: j.ServiceCharge }), adds = addonText(j), un = isUnrep(j), lbl = un ? 'Service charge (device not repaired)' : 'Final amount';
  return gamt('1', free ? lbl : lbl + (Number(j.GST) ? ' (incl. GST)' : '') + ' : Rs.', free ? '<b>NO CHARGE</b> (In Warranty)' : show ? esc(total.toLocaleString('en-IN')) : '') +
    '<div class="aw"><b>Amount in words :</b> ' + esc(free ? 'No Charge (In Warranty)' : show ? rupeesInWords(total) : '') +
    (adds ? '<div style="margin-top:2px;font-size:11px"><b>Add-ons (optional) :</b> ' + esc(adds + (Number(j.GST) ? '; GST 18% Rs. ' + j.GST : '')) + '</div>' : '') + '</div>';
}
function gbot(cols, small) {
  return '<div class="gb' + (small ? ' s' : '') + '">' + cols.map(function (c) {
    return '<div' + (c.flex ? ' style="flex:' + c.flex + '"' : '') + '><h4>' + esc(c.h) + '</h4>' + (c.p || []).map(function (t) { return '<p' + (t.em ? ' class="em"' : '') + '>' + (t.em ? t.em : esc(t)) + '</p>'; }).join('') + (c.sig ? '<div class="sig">' + esc(c.sig) + '</div>' : '') + '</div>';
  }).join('') + '</div>';
}
function gterms(inw) {
  var t = [
    ['Warranty Exclusion', 'No warranty on physically damaged or tampered goods.'],
    ['Collection Period', 'Please collect goods within **25 days** of receipt; uncollected goods may be scrapped.'],
    ['Accessories', 'Please do not hand over accessories with the goods; if given, Placewell will not be held responsible.'],
    ['No Job Sheet, No Return', 'Please keep this job sheet safe and bring it to collect your item.'],
    ['Post Repair Warranty Check', 'Warranty is checked only for items in warranty. No warranty is given on products once repaired and delivered.'],
    inw ? ['Inspection Charge', '**No inspection charge** for items in valid warranty. If the warranty is found void, an inspection charge is payable.']
        : ['Inspection Charge', 'A minimum inspection charge is payable even if the item is not repaired.'],
    ['Estimate Approval', 'The estimate may change after inspection. Extra work will be done only with your approval.'],
    ['Data Backup', 'Please back up your data. We are not responsible for any data loss.'],
    ['Hidden Faults', 'Other faults may appear during repair, especially in water-damaged or repaired items. You will be informed.'],
    ['Delivery Time', 'Delivery dates are approximate and may be delayed if parts are unavailable.']
  ];
  return gtc('TERMS AND CONDITIONS', t, 3);
}
// numbered terms table used by every document (keyIdx = the row shown in bold)
function gtc(title, t, keyIdx) {
  return '<div class="tc"><h4>' + esc(title) + '</h4>' + t.map(function (x, i) { return '<div class="tr' + (i === keyIdx ? ' key' : '') + '"><i>' + (i + 1) + '.</i><b>' + esc(x[0]) + '</b><span>' + esc(x[1]).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') + '</span></div>'; }).join('') + '</div>';
}
var PW_SIGN = 'For ' + COMPANY.legal.toUpperCase().replace(/\.$/, '');
function gDoc(o) {
  var L = storeLines(o.store).map(esc), cps = (o.copies || []).map(function (x) { return '<span><i></i>' + esc(x) + '</span>'; }).join('');
  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>' + esc(o.title + ' ' + o.no) + '</title><style>@page{size:A4;margin:0.5in}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;margin:0}' + GCSS + '</style></head><body>' +
    '<div class="g"><div class="gt v-' + (o.variant || 'solid') + '">' + esc(o.title) + (cps ? '<div class="cp">' + cps + '</div>' : '') + '</div>' +
    '<div class="gc"><div class="gl"><img src="' + PRINT_LOGO + '" alt=""><div><b>' + esc(COMPANY.legal.toUpperCase().replace(/\.$/, '')) + '</b><div>' + L.join('<br>') + '</div><div>' + esc(COMPANY.taxLine) + '</div>' + (o.headExtra || '') + '</div></div>' +
    '<div class="gm">' + gk('', o.meta || [], o.metaExtra) + '</div></div>' +
    o.body + '<div class="ftr">This is a computer-generated document.</div></div></body></html>';
}
function challanHtml(c, digital) {
  var j = c.JobNo ? byId(jobs, 'JobID', c.JobNo) : null;
  var item = [c.Product, brandModel(c)].filter(Boolean).join(' - ');
  var qr = qrSvg(challanQrText(c)), bc = code39(c.no), inw = c.Warranty === 'In Warranty';
  var warr = inw ? H(esc(c.Warranty) + '<div style="font-size:10.5px;font-weight:400;line-height:1.35;margin-top:3px">Bill No. ' + esc(c.PurchaseBillNo || '-') + '<br>Dated ' + esc(c.PurchaseDate || '-') + '</div>') : (c.Warranty || '');
  return gDoc({ title: 'Service Challan', no: c.no, store: c.Store, variant: 'solid', copies: digital ? [] : ['Original for Customer', 'Duplicate for Workshop', 'Triplicate for Office', 'Extra Copy'], foot: 'Service challan',
    meta: [['Challan No.', c.no], ['Date', c.Date], ['Due date', (j ? j.DueDate : c.Due) || '-'], ['Job No.', c.JobNo || c.no], ['Store', c.Store], ['Call type', c.CallType || 'Regular Sales'], ['Service type', c.ServiceType || 'Repair']],
    headExtra: bc ? '<div class="hx"><div class="bc">' + bc + '<div>' + esc(c.no) + '</div></div><div class="hn">For repair status call <b>Service No. 9333117200</b> and quote your Job No. <b>' + esc(c.no) + '</b></div></div>' : '', body:
    gr0(gk('Customer Details', [['Name', c.Customer], ['Mobile', fmtPhone(c.Phone)], ['Email', gem(c.Email)], ['Address', c.Address]]), gtx(c.Problem, 'Problem Reported', gphotos(c.photos))) +
    gtab(['Sl', 'Product Description', 'Serial / IMEI', 'Qty', 'Warranty'], [['1', item, c.Serial || '', '1', warr]], ['6%', '', '24%', '8%', '20%'], 'gi', 6) +
    gBill(c) +
    gbox('Remarks', glines(c.Remarks || (j && j.Remarks) || '', addonText(c) ? 1 : 2) + '<div class="acc"><b>Accessories received :</b><i></i>Charger / adapter<i></i>Battery<i></i>Bag / case<i></i>SIM / memory card<i></i>Box<i></i>None</div>') +
    gterms(inw) +
    '<div class="gb s"><div><h4>Customer</h4><p>I have handed over the above item(s) for service on the terms stated.</p><div class="sig">Customer signature with seal</div></div>' +
    (qr ? '<div style="flex:.55"><div class="qr"><div>Scan for store<br>contact details</div>' + qr + '</div></div>' : '') +
    '<div style="text-align:center"><h4>' + esc(PW_SIGN) + '</h4><div class="sig">(Authorised Signatory)</div></div></div>' });
}
function challanDoc(c) { printHTML(challanHtml(c)); }
// ---- shared building blocks so every document looks like the challan ----
function warrCell(j) {
  return j.Warranty === 'In Warranty' ? H(esc(j.Warranty) + '<div style="font-size:10.5px;font-weight:400;line-height:1.35;margin-top:3px">Bill No. ' + esc(j.PurchaseBillNo || '-') + '<br>Dated ' + esc(j.PurchaseDate || '-') + '</div>') : (j.Warranty || '');
}
function gItem(item, serial, warrOrCond, lastHead) {
  return gtab(['Sl', 'Product Description', 'Serial / IMEI', 'Qty', lastHead || 'Warranty'], [['1', item, serial || '', '1', warrOrCond]], ['6%', '', '24%', '8%', '20%'], 'gi', 6);
}
function gHx(no, noteHtml) {
  var bc = code39(no);
  return bc ? '<div class="hx"><div class="bc">' + bc + '<div>' + esc(no) + '</div></div><div class="hn">' + noteHtml + '</div></div>' : '';
}
function gAcc(label) { return '<div class="acc"><b>' + esc(label) + ' :</b><i></i>Charger / adapter<i></i>Battery<i></i>Bag / case<i></i>SIM / memory card<i></i>Box<i></i>None</div>'; }
function gParts(j) {
  if (!j.PartCheck) return '';
  var rows = parseParts(j.PartCheck).map(function (r) { return '<span style="white-space:nowrap;margin-right:12px"><b>' + esc(r.n) + '</b>: ' + esc(r.s) + (r.t ? ' (' + esc(r.t) + ')' : '') + '</span>'; });
  return '<div class="rmk"><h4>Part Check :</h4><div style="font-size:11px;line-height:1.7">' + rows.join(' ') + '</div></div>';
}
// QR box in the middle of the signature row
function gSigQr(store, no) {
  var qr = qrSvg(challanQrText({ Store: store, no: no }));
  return qr ? '<div style="flex:.55"><div class="qr"><div>Scan for store<br>contact details</div>' + qr + '</div></div>' : '';
}
function gSig3(leftH, leftP, mid) {
  return '<div class="gb s"><div><h4>' + esc(leftH) + '</h4><p>' + esc(leftP) + '</p><div class="sig">' + esc(leftH) + ' signature' + (leftH === 'Customer' ? ' with seal' : '') + '</div></div>' + (mid || '') +
    '<div style="text-align:center"><h4>' + esc(PW_SIGN) + '</h4><div class="sig">(Authorised Signatory)</div></div></div>';
}
function withPhotos(type, rec, cb) {   // cb(photos or null); intake photos are read from Drive just before printing
  if (!LIVE || !rec.PhotoFolder) { cb(null); return; }
  toast('Loading photos for the print\u2026');
  api('getPhotos', { type: type, id: rec[idCol(type)] }).then(function (r) { cb(r.photos); })
    .catch(function () { toast('Photos could not be loaded. Printing without them.'); cb(null); });
}
function jobItem(j) { return [j.Product, brandModel(j)].filter(Boolean).join(' - '); }

function pJobCard(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  withPhotos('jobs', j, function (photos) {
    printHTML(gDoc({ title: 'Job Card', no: j.JobID, store: j.Store, variant: 'grey', copies: ['Workshop Copy', 'Office Copy'],
      meta: [['Job No.', j.JobID], ['Received', j.Date], ['Due date', j.DueDate || '-'], ['Store', j.Store], ['Technician', j.Technician], ['Status', statusLabel(effStatus(j))]],
      headExtra: gHx(j.JobID, 'Workshop copy. Keep this card with the product. Job No. <b>' + esc(j.JobID) + '</b>'), body:
      gr0(gk('Customer Details', [['Name', j.Customer], ['Mobile', fmtPhone(j.Phone)], ['Email', gem(j.Email)], ['Address', fullAddr(j)]]), gtx(j.Problem, 'Problem Reported', gphotos(photos))) +
      gItem(jobItem(j), j.Serial, warrCell(j)) +
      gBill(j) +
      gParts(j) +
      gbox('Remarks', glines(j.Remarks || '', 2) + gAcc('Accessories received')) +
      '<div class="rmk" style="padding:0"><div style="padding:7px 12px 4px"><h4 style="margin:0">Work Done (technician to fill) :</h4></div>' + gtab(['#', 'Action taken', 'Parts used', 'Time'], [['1', '', '', ''], ['2', '', '', '']], ['6%', '', '28%', '14%'], 'bl') + '</div>' +
      gr('<div><h4>Rectified (Yes / No) :</h4><div style="height:18px"></div></div>', '<div><h4>Call closed (Yes / No) :</h4><div style="height:18px"></div></div>') +
      gbot([{ h: 'Technician', sig: 'Signature & date' }, { h: 'QC check', sig: 'Signature & date' }, { h: 'Approved by', sig: 'Signature & date' }], true) }));
  });
}
function pDelivery(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  withPhotos('jobs', j, function (photos) {
    var inw = j.Warranty === 'In Warranty', has = hasBill(j);
    printHTML(gDoc({ title: 'Delivery Receipt', no: j.JobID + '-DR', store: j.Store, variant: 'outline', copies: ['Original for Customer', 'Duplicate for Office'],
      meta: [['Receipt No.', j.JobID + '-DR'], ['Job No.', j.JobID], ['Received', j.Date], ['Delivered', j.DeliveryDate || td()], ['Store', j.Store], ['Technician', j.Technician]],
      headExtra: gHx(j.JobID + '-DR', 'For service queries call <b>Service No. 9333117200</b> and quote Job No. <b>' + esc(j.JobID) + '</b>'), body:
      gr0(gk('Customer Details', [['Name', j.Customer], ['Mobile', fmtPhone(j.Phone)], ['Email', gem(j.Email)], ['Address', fullAddr(j)]]), gtx(j.Problem, 'Problem Reported', gphotos(photos))) +
      gItem(jobItem(j), j.Serial, warrCell(j)) +
      gr(gk('Payment', [['Payment status', j.Payment], ['Payment option', modeName(j.PaymentMode)], ['Job sheet returned', j.JobSheet === 'Yes' ? 'Yes' : '']]),
         gk('Amount', [[isUnrep(j) ? 'Service charge (not repaired)' : 'Final amount', amtRaw(j) ? money(amtRaw(j)) : (inw ? 'NO CHARGE' : '')]].concat(addonsOf(j).map(function (a) { return [a[0] === 'Antivirus' && j.AVEngineer ? 'Antivirus (by ' + j.AVEngineer + ')' : a[0], money(a[1])]; }), [['GST (18%)', j.GST ? money(j.GST) : ''], ['Total', has ? money(totalOf(j)) : '']]))) +
      '<div class="aw"><b>Amount in words :</b> ' + esc(has ? (totalOf(j) === 0 && inw ? 'No Charge (In Warranty)' : rupeesInWords(totalOf(j))) : '') + '</div>' +
      gbox('Work Done', glines('', 2) + gAcc('Accessories returned')) +
      gtc('DELIVERY TERMS', [
        ['Receipt', 'I have received the above product in satisfactory condition after service.'],
        ['No Job Sheet, No Return', 'This receipt is issued against the job sheet returned by the customer.'],
        ['Post Repair Warranty', 'No warranty is given on products once repaired and delivered to the customer.']], 1) +
      gSig3('Customer', 'I confirm receipt of the above item(s) in good condition.', canPayQr(j) ? gPayQr(j) : gSigQr(j.Store, j.JobID)) }));
  });
}
function pVDispatch(id) {
  var v = byId(vendors, 'VendorJobID', id); if (!v) return;
  var item = [v.Product, v.Brand].filter(Boolean).join(' - ');
  printHTML(gDoc({ title: 'Vendor Dispatch Slip', no: v.VendorJobID, store: v.Store, variant: 'stripe', copies: ['Original for Vendor', 'Duplicate for Office'],
    meta: [['Vendor job', v.VendorJobID], ['Service job', v.JobNo], ['Dispatch date', v.SentDate], ['Due back', v.ExpectedReturn || '-']],
    headExtra: gHx(v.VendorJobID, 'Please quote Vendor Job No. <b>' + esc(v.VendorJobID) + '</b> in all correspondence and on your service report'), body:
    '<div class="fl"><b>FROM :</b> ' + esc(COMPANY.legal) + ' &nbsp;&rarr;&nbsp; <b>TO :</b> ' + esc(v.VendorName) + '</div>' +
    gr0(gk('Vendor Details', [['Name', v.VendorName], ['Phone', v.VendorContact], ['Address', v.VendorAddress]]), gtx(v.Problem, 'Problem Reported')) +
    gItem(item, v.Serial, '', 'Condition on dispatch') +
    gbox('Remarks', glines('', 2) + gAcc('Accessories sent')) +
    gtc('TERMS FOR JOB WORK', [
      ['Return Date', 'Please return the material by **' + (v.ExpectedReturn || '______') + '** with your service report attached.'],
      ['Custody', 'The material is in the vendor\u2019s care until returned. Loss or damage is the vendor\u2019s responsibility.'],
      ['Approved Work', 'Please do only the work described above. Quote any extra charge before you start.']], 0) +
    gbot([{ h: 'Dispatched by (Placewell)', sig: 'Signature & date' }, { h: 'Received by (Vendor)', sig: 'Signature & seal' }, { h: PW_SIGN, sig: '(Authorised Signatory)' }], true) }));
}
function pVReceipt(id) {
  var v = byId(vendors, 'VendorJobID', id); if (!v) return;
  var item = [v.Product, v.Brand].filter(Boolean).join(' - ');
  printHTML(gDoc({ title: 'Vendor Return Receipt', no: v.VendorJobID + '-RN', store: v.Store, variant: 'dash', copies: ['Original for Office', 'Duplicate for Vendor'],
    meta: [['Vendor job', v.VendorJobID], ['Sent', v.SentDate], ['Returned', v.ActualReturn || td()], ['Status', v.Status]],
    headExtra: gHx(v.VendorJobID + '-RN', 'Material received back from vendor. Vendor Job No. <b>' + esc(v.VendorJobID) + '</b>'), body:
    gr0(gk('Vendor Details', [['Name', v.VendorName], ['Phone', v.VendorContact], ['Address', v.VendorAddress], ['Customer', v.Customer]]), gtx(v.Problem, 'Problem Reported')) +
    gItem(item, v.Serial, '', 'Condition on return') +
    gamt('1', 'Vendor fee : Rs.', v.VendorCharge ? esc(Number(v.VendorCharge).toLocaleString('en-IN')) : '') +
    '<div class="aw"><b>Amount in words :</b> ' + esc(v.VendorCharge ? rupeesInWords(v.VendorCharge) : '') + '</div>' +
    gbox('Work Done by Vendor', glines(v.WorkDone || '', 2)) +
    gbox('QC Remarks', glines('', 1) + '<div class="acc"><b>QC result :</b><i></i>Passed<i></i>Failed, return to vendor<i></i>Accepted with note</div>') +
    gbot([{ h: 'Received by (Placewell)', sig: 'Signature & date' }, { h: 'QC check by', sig: 'Signature & date' }, { h: 'Vendor representative', sig: 'Signature' }], true) }));
}
function pVPay(id) {
  var v = byId(vendors, 'VendorJobID', id); if (!v) return;
  var j = byId(jobs, 'JobID', v.JobNo) || {};
  var item = [v.Product, brandModel(j) || v.Brand].filter(Boolean).join(' - ');
  var blank = function (n) { return glines('', n); };
  printHTML(gDoc({ title: 'Vendor Payment Memo', no: v.VendorJobID + '-PM', store: v.Store, variant: 'dash', copies: ['Original for Office', 'Duplicate for Vendor'],
    meta: [['Memo date', td()], ['Vendor job', v.VendorJobID], ['Service job', v.JobNo || '-'], ['Sent', v.SentDate]],
    headExtra: gHx(v.VendorJobID + '-PM', 'Vendor to fill the blank lines. Quote Vendor Job No. <b>' + esc(v.VendorJobID) + '</b> on your bill'), body:
    gr0(gk('Vendor Details', [['Name', v.VendorName], ['Phone', v.VendorContact], ['Address', v.VendorAddress], ['GST / PAN no.', ''], ['Bill no. & date', '']]),
        gk('Pay To (vendor to fill)', [['Account holder', ''], ['Bank / UPI ID', ''], ['A/c no. & IFSC', ''], ['Payment mode', H('Cash / UPI / Bank transfer')]])) +
    gItem(item, v.Serial, '', 'Condition') +
    gr0(gtx(v.Problem, 'Problem Reported (Placewell)'), gtx(v.WorkDone, 'Work Done by Vendor')) +
    gbox('Reason for charge / details', v.ChargeReason ? '<div style="padding:4px 2px;font-size:11px">' + esc(v.ChargeReason) + '</div>' + blank(1) : blank(3)) +
    gtab(['Sl', 'Part / service', 'Reason / details', 'Amount (Rs.)'], [['1', '', '', ''], ['2', '', '', ''], ['3', '', '', '']], ['6%', '34%', '', '20%'], 'gi', 3) +
    gamt('', 'Vendor fee agreed : Rs.', v.VendorCharge ? esc(Number(v.VendorCharge).toLocaleString('en-IN')) : '') +
    '<div class="aw"><b>Amount in words :</b> ' + esc(v.VendorCharge ? rupeesInWords(v.VendorCharge) : '') + '</div>' +
    gtc('PAYMENT TERMS', [
      ['Approval', 'Payment is made after Placewell checks the returned material and the work done.'],
      ['Bill', 'Please attach the vendor\u2019s bill or service report to this memo.'],
      ['Extra Charges', 'Any charge above the agreed fee needs Placewell\u2019s approval first.']], 0) +
    gbot([{ h: 'Prepared by (Placewell)', sig: 'Signature & date' }, { h: 'Vendor signature & seal', sig: 'I confirm the details above' }, { h: PW_SIGN, sig: '(Approved for payment)' }], true) }));
}
function pReport() {
  var L = jobs.filter(inStore), st = storeFilter !== 'All' ? storeFilter : '';
  var c = { Pending: 0, Progress: 0, Delivered: 0, Overdue: 0, Hold: 0 }; L.forEach(function (j) { c[effStatus(j)]++; });
  var rows = L.map(function (j) { return [H('<b>' + esc(j.JobID) + '</b>'), j.Date, j.Customer, j.Product, j.Technician, hasBill(j) ? totalOf(j).toLocaleString('en-IN') : '', H('<b>' + esc(statusLabel(effStatus(j))) + '</b>'), j.DueDate]; });
  printHTML(gDoc({ title: 'Register Report', no: td(), store: st, variant: 'light', copies: ['Office Copy'], foot: 'Service register',
    meta: [['Date', td()], ['Store', st || 'All stores'], ['Total jobs', String(L.length)]], body:
    gr(gk('Status Summary', [['Pending', String(c.Pending)], ['In progress', String(c.Progress)]]), gk('', [['Overdue', String(c.Overdue)], ['Delivered', String(c.Delivered)]])) +
    gtab(['Job', 'Date', 'Customer', 'Product', 'Tech', 'Amount', 'Status', 'Due'], rows, null, 'sm') }));
}
// Prints the challan with the 4 intake photos under "Problem reported" (photos are fetched from Drive just before printing).
function challanWithPhotos(type, rec, doc) { withPhotos(type, rec, function (p) { doc.photos = p; challanDoc(doc); }); }
function jobChallanObj(j) {
  var ch = null; challans.forEach(function (c) { if (c.JobNo === j.JobID && !ch) ch = c; }); ch = ch || {};
  return { Store: j.Store, no: j.JobID, Customer: j.Customer, Phone: j.Phone, Address: fullAddr(j) || fullAddr(ch), Email: j.Email || ch.Email, Date: j.Date, JobNo: j.JobID, Due: j.DueDate, Product: j.Product, Brand: j.Brand, Model: j.Model, Warranty: j.Warranty, PurchaseBillNo: j.PurchaseBillNo, PurchaseDate: j.PurchaseDate, Serial: j.Serial, Problem: j.Problem, ServiceType: ch.ServiceType, CallType: ch.CallType, FinalAmount: j.FinalAmount, Antivirus: j.Antivirus, AMC: j.AMC, GST: j.GST };
}
function pChallan(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  challanWithPhotos('jobs', j, jobChallanObj(j));
}
function pChallanRec(id) { var c = byId(challans, 'ChallanID', id); if (c) challanWithPhotos('challans', c, { Store: c.Store, no: c.JobNo || c.ChallanID, Customer: c.Customer, Phone: c.Phone, Address: fullAddr(c), Email: c.Email, Date: c.Date, JobNo: c.JobNo, Product: c.Product, Brand: c.Brand, Model: c.Model, Serial: c.Serial, Problem: c.Problem, ServiceType: c.ServiceType, CallType: c.CallType }); }
