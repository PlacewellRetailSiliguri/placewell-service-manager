// Product / brand / model / serial picker
'use strict';
/* ---- product / brand / model / serial picker (prefix = form id prefix) ---- */
function brandModel(r) {
  var m = String(r.Model || ''), b = String(r.Brand || '');
  if (b && m.toLowerCase().indexOf(b.toLowerCase() + ' ') === 0) m = m.slice(b.length + 1);   // never print the brand twice
  return [b, m].filter(function (x) { return x; }).join(' ');
}
// Payment options: Cash / UPI / Debit Card / Credit Card. Cash has no extra charge; the other three add 18% GST.
function isDigital(mode) { return ['UPI', 'Credit Card', 'Debit Card'].indexOf(mode) >= 0; }
function modeName(mode) { return mode || ''; }
// UPI transaction ID (UTR): copied from the PhonePe / GPay / bank message, so every UPI receipt can be matched to the bank
function normUpiRef(s) { var v = String(s || '').replace(/[\s-]/g, '').toUpperCase(); if (!v) return { v: '' }; return /^[A-Z0-9]{8,35}$/.test(v) ? { v: v } : { err: 'UPI transaction ID must be 8 to 35 letters or digits (usually 12 digits)' }; }
function upiBox(p, j) {
  j = j || {};
  return '<div class="fg" id="' + p + '-upiw"' + (j.PaymentMode === 'UPI' ? '' : ' hidden') + '><label class="fl" for="' + p + '-upi">UPI transaction ID (UTR)</label>' +
    '<input class="fi" id="' + p + '-upi" maxlength="40" autocomplete="off" autocapitalize="characters" placeholder="e.g. 412345678901" data-orig="' + esc(j.UpiRef || '') + '" value="' + esc(j.UpiRef || '') + '">' +
    '<div class="hint" style="display:block">Copy it from the PhonePe / Google Pay message. The Day Book lists it so you can match your bank statement.</div></div>';
}
function upiModeOf(p) { return v$(p === 'd' ? 'd-pay-mode' : 'e-mode'); }
function upiOk(p) { if (!$(p + '-upi') || upiModeOf(p) !== 'UPI') return true; var r = normUpiRef(v$(p + '-upi')); if (r.err) { fieldErr(p + '-upi', r.err); return false; } return true; }
function readUpi(p) {   // sent only when it changed; cleared when the payment option is no longer UPI
  var el = $(p + '-upi'); if (!el) return {};
  var val = upiModeOf(p) === 'UPI' ? normUpiRef(v$(p + '-upi')).v : '';
  return val !== (el.getAttribute('data-orig') || '') ? { UpiRef: val } : {};
}
function gstOn(amount, mode) { var n = Number(amount) || 0; return isDigital(mode) ? Math.round(n * GST_RATE * 100) / 100 : 0; }
function addonsOf(j) { return ADDONS.filter(function (a) { return Number(j[a[0]]) > 0; }).map(function (a) { return [a[0], Number(j[a[0]])]; }); }
function addonTotal(j) { return addonsOf(j).reduce(function (t, a) { return t + a[1]; }, 0); }
function addonText(j) { return addonsOf(j).map(function (a) { return a[0] + ' Rs. ' + a[1] + (a[0] === 'Antivirus' && j.AVEngineer ? ' (installed by ' + j.AVEngineer + ')' : ''); }).join(', '); }
// Repair result: blank on a delivered job means Repaired. An unrepaired device has no final amount, only a service charge.
function Status_isDel(j) { return j.Status === 'Delivered'; }
function isUnrep(j) { return j.Outcome === 'Unrepaired'; }
function resultOf(j) { return isUnrep(j) ? 'Unrepaired' : (j.Status === 'Delivered' ? 'Repaired' : ''); }
function amtRaw(j) { return isUnrep(j) ? j.ServiceCharge : j.FinalAmount; }
function subTotal(j) { return (Number(amtRaw(j)) || 0) + addonTotal(j); }
// Parts cost (your purchase cost) is owner-only; profit = amount billed before GST minus parts cost, for delivered jobs
function profitOf(j) { var pc = j.PartsCost; if (pc === '' || pc == null || !hasBill(j) || j.Status !== 'Delivered') return ''; return subTotal(j) - (Number(pc) || 0); }
function partsBox(p, j) { if (!can('owner')) return ''; return fg('Parts cost (Rs.) - owner only', p + '-parts', 'type="number" inputmode="decimal" min="0" data-orig="' + esc(j.PartsCost == null ? '' : j.PartsCost) + '"', j.PartsCost) + '<div class="hint" style="margin:-6px 0 8px">What you paid for parts for this job. Staff and technicians never see it. Profit = amount before GST minus parts cost.</div>'; }
function readParts(p) { var el = $(p + '-parts'); return el && v$(p + '-parts') !== el.getAttribute('data-orig') ? { PartsCost: v$(p + '-parts') } : {}; }   // only sent when changed
function totalOf(j) { return subTotal(j) + (Number(j.GST) || 0); }
function hasBill(j) { var a = amtRaw(j); return (a !== '' && a != null) || addonTotal(j) > 0; }
// Antivirus / AMC run for one year from delivery; RenewDate is set once a renewal has been recorded.
function addYear(d) { var x = new Date(d.getFullYear() + 1, d.getMonth(), d.getDate()); if (x.getMonth() !== d.getMonth()) x.setDate(0); return x; }
function renewDue(j) {
  if (!addonTotal(j) || j.Status !== 'Delivered') return null;
  var set = parseDMY(j.RenewDate); if (set) return set;
  var d = parseDMY(j.DeliveryDate || j.Date); return d ? addYear(d) : null;
}
function legacyProd(v) { var k = String(v || '').toLowerCase(); return (k === 'desktop' || k === 'all in one' || k === 'all-in-one' || k === 'aio') ? DESKTOP : v; }
function matchIn(list, v) { var k = String(v || '').toLowerCase(); for (var i = 0; i < list.length; i++) if (list[i].toLowerCase() === k) return list[i]; return ''; }
function options(list, cur, blank) {
  return (blank ? '<option value="">' + esc(blank) + '</option>' : '') + list.map(function (o) { return '<option value="' + esc(o) + '"' + (o === cur ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('');
}
function brandList(prod) { return (BRANDS[prod] || uniq(LAPTOP_BRANDS.concat(MOBILE_BRANDS))).concat(['Other']); }
function picked(id) { var s = v$(id + 'sel'); return s === 'Other' ? v$(id) : s; }
function picker(p, r) {
  r = r || {};
  return '<div class="f2"><div class="fg"><label class="fl" for="' + p + '-prodsel">Product</label><select class="fi" id="' + p + '-prodsel" data-pick="' + p + '">' + options(PRODUCTS.concat(['Other']), '', '-- select --') + '</select></div>' +
    '<div class="fg"><label class="fl" for="' + p + '-brandsel">Brand</label><select class="fi" id="' + p + '-brandsel" data-pick="' + p + '"></select></div></div>' +
    '<div class="fg" id="' + p + '-prodbox" hidden><label class="fl" for="' + p + '-prod">Other product name</label><input class="fi" id="' + p + '-prod" autocomplete="off"></div>' +
    '<div class="fg" id="' + p + '-brandbox" hidden><label class="fl" for="' + p + '-brand">Other brand name</label><input class="fi" id="' + p + '-brand" data-pick="' + p + '" autocomplete="off"></div>' +
    '<div class="fg"><label class="fl" for="' + p + '-modelsel">Model</label><select class="fi" id="' + p + '-modelsel" data-pick="' + p + '"></select></div>' +
    '<div class="fg" id="' + p + '-modelbox" hidden><label class="fl" for="' + p + '-model">New model name</label><input class="fi" id="' + p + '-model" maxlength="60" autocomplete="off" placeholder="Type the model name"></div>' +
    '<div class="fg" id="' + p + '-idbox" hidden><label class="fl" for="' + p + '-idtype">Identify mobile by</label><select class="fi" id="' + p + '-idtype" data-pick="' + p + '">' + options(['IMEI', 'Serial'], r.IDType || (/^\d{15}$/.test(r.Serial || '') || !r.Serial ? 'IMEI' : 'Serial')) + '</select></div>' +
    fg('Serial number', p + '-serial', 'autocapitalize="characters" autocomplete="off"', r.Serial) +
    '<div class="ab" style="margin:-4px 0 8px"><button type="button" class="as" data-act="warrChk" data-p="' + p + '">Check warranty on the brand website</button></div>' +
    '<label class="chk"><input type="checkbox" id="' + p + '-na" data-pick="' + p + '"' + (r.Serial === 'N/A' ? ' checked' : '') + '> Serial / IMEI not available (N/A)</label>';
}
function setPick(p, prod, brand, model) {
  var ps = $(p + '-prodsel'); if (!ps) return;
  prod = legacyProd(prod);
  var known = matchIn(PRODUCTS, prod);
  ps.value = known || (prod ? 'Other' : ''); $(p + '-prod').value = known ? '' : (prod || '');
  var bs = $(p + '-brandsel'), list = brandList(ps.value), b = matchIn(list, brand);
  bs.innerHTML = options(list, b || (brand ? 'Other' : ''), '-- select --'); $(p + '-brand').value = b ? '' : (brand || '');
  syncPick(p);
  if (model) setModel(p, model);
}
function setModel(p, model) {
  var ms = $(p + '-modelsel'), m = matchIn(Array.prototype.map.call(ms.options, function (o) { return o.value; }).filter(function (x) { return x && x !== '__new'; }), model);
  if (m) ms.value = m; else { ms.value = '__new'; $(p + '-model').value = model; }
  $(p + '-modelbox').hidden = ms.value !== '__new';
}
function pickedModel(p) { var m = v$(p + '-modelsel'); return m === '__new' ? v$(p + '-model') : m; }
function syncPick(p, changed) {
  var prod = $(p + '-prodsel').value, bs = $(p + '-brandsel');
  if (changed === p + '-prodsel') {
    var list = brandList(prod), keep = matchIn(list, bs.value);
    bs.innerHTML = options(list, keep || (list.length === 2 ? list[0] : ''), '-- select --');
    $(p + '-model').value = '';
  }
  if (changed === p + '-brandsel' || changed === p + '-brand') $(p + '-model').value = '';
  $(p + '-prodbox').hidden = prod !== 'Other'; $(p + '-brandbox').hidden = bs.value !== 'Other';
  $(p + '-idbox').hidden = prod !== 'Mobile';
  var pn = picked(p + '-prod'), bn = picked(p + '-brand').toLowerCase();
  var used = jobs.concat(challans).filter(function (r) { return r.Product === pn && String(r.Brand || '').toLowerCase() === bn; }).map(function (r) { return r.Model; });
  var ms = $(p + '-modelsel'), keepM = changed === p + '-prodsel' || changed === p + '-brandsel' ? '' : ms.value, mlist = uniq((SEED_MODELS[pn] || []).concat(used).filter(function (x) { return x; })).sort();
  ms.innerHTML = '<option value="">-- select model --</option>' + mlist.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + '</option>'; }).join('') + '<option value="__new">+ Add new model...</option>';
  ms.value = keepM && (keepM === '__new' || mlist.indexOf(keepM) >= 0) ? keepM : (mlist.length || !pn ? '' : '__new');
  $(p + '-modelbox').hidden = ms.value !== '__new';
  var s = $(p + '-serial'), na = $(p + '-na').checked, imei = prod === 'Mobile' && $(p + '-idtype').value === 'IMEI';
  if (na) s.value = 'N/A'; else if (s.value === 'N/A') s.value = '';
  s.disabled = na;
  s.previousElementSibling.textContent = imei ? 'IMEI (15 digits)' : 'Serial number (up to 25)';
  s.setAttribute('maxlength', imei ? '15' : '25'); s.setAttribute('inputmode', imei ? 'numeric' : 'text');
}
function idType(p) { return v$(p + '-prodsel') === 'Mobile' ? v$(p + '-idtype') : ''; }
// Returns the product fields of a form, or null after showing what is wrong.
// oldSerial: an already-saved serial that was not touched is left as it is.
function readPick(p, oldSerial) {
  var prod = picked(p + '-prod');
  if (!prod) { fieldErr($(p + '-prodsel').value === 'Other' ? p + '-prod' : p + '-prodsel', 'Product is required'); return null; }
  var bnd = picked(p + '-brand'), mdl = pickedModel(p);
  if (bnd && mdl && mdl.toLowerCase().indexOf(bnd.toLowerCase() + ' ') === 0) mdl = mdl.slice(bnd.length + 1).trim();   // brand is stored once: 'HP Pavilion' becomes model 'Pavilion'
  var out = { Product: prod, Brand: bnd, Model: mdl, IDType: idType(p) };
  var raw = v$(p + '-serial');
  if (oldSerial !== undefined && raw === oldSerial) return out;
  var sn = normSerial(raw, out.IDType);
  if (sn.err) { fieldErr(p + '-serial', sn.err); return null; }
  out.Serial = sn.v; return out;
}
function warrantySel(id, cur, j) {
  var p = id.charAt(0);
  return '<div class="fg"><label class="fl" for="' + id + '">Warranty</label><select class="fi" id="' + id + '" data-war="' + p + '">' + options(['In Warranty', 'Out of Warranty'], cur, '-- select --') + '</select></div>' +
    '<div class="f2" id="' + p + '-pbox"' + (cur === 'In Warranty' ? '' : ' hidden') + '>' + fg('Purchase bill no.', p + '-bill', 'maxlength="40"', j && j.PurchaseBillNo) + fg('Purchase date', p + '-pdate', 'type="date"', j && j.PurchaseDate ? toISO(j.PurchaseDate) : '') + '</div>' +
    '<div class="hint" id="' + p + '-whint"' + (cur === 'In Warranty' ? '' : ' hidden') + '>In warranty: no service charge. Bill no. and date are printed on the challan.</div>';
}
function syncWarranty(p) {
  var inw = v$(p + '-war') === 'In Warranty';
  $(p + '-pbox').hidden = !inw; $(p + '-whint').hidden = !inw;
}
function readWarranty(p) {
  var w = v$(p + '-war'), out = { Warranty: w, PurchaseBillNo: '', PurchaseDate: '' };
  if (w === 'In Warranty') {
    out.PurchaseBillNo = v$(p + '-bill').trim(); out.PurchaseDate = v$(p + '-pdate');
    if (!out.PurchaseBillNo) { fieldErr(p + '-bill', 'In warranty: enter the purchase bill number'); return null; }
    if (!out.PurchaseDate) { fieldErr(p + '-pdate', 'In warranty: enter the purchase date'); return null; }
  }
  return out;
}
// Repair result + the amount that goes with it: Final amount if repaired, Service charge only if not repaired
function resultBox(p, j) {
  if (!BACKEND_V128) return fg('Final amount (Rs.)', p + '-final', 'type="number" inputmode="decimal" min="0" data-gst="1"', j.FinalAmount);
  var un = isUnrep(j);
  return '<div class="fg"><label class="fl" for="' + p + '-out">Repair result</label><select class="fi" id="' + p + '-out" data-gst="1"><option value="Repaired"' + (un ? '' : ' selected') + '>Repaired</option><option value="Unrepaired"' + (un ? ' selected' : '') + '>Unrepaired (service charge only)</option></select></div>' +
    '<div id="' + p + '-finw"' + (un ? ' hidden' : '') + '>' + fg('Final amount (Rs.)', p + '-final', 'type="number" inputmode="decimal" min="0" data-gst="1"', j.FinalAmount) + '</div>' +
    '<div id="' + p + '-scw"' + (un ? '' : ' hidden') + '>' + fg('Service charge (Rs.)', p + '-sc', 'type="number" inputmode="decimal" min="0" data-gst="1"', j.ServiceCharge) + '<div class="hint" style="margin:-6px 0 8px">Device not repaired: no final amount, only the service charge is billed.</div></div>';
}
function readResult(p) {
  if (!BACKEND_V128) return { FinalAmount: v$(p + '-final') };
  var un = v$(p + '-out') === 'Unrepaired';
  return un ? { Outcome: 'Unrepaired', FinalAmount: '', ServiceCharge: v$(p + '-sc') } : { Outcome: 'Repaired', FinalAmount: v$(p + '-final'), ServiceCharge: '' };
}
function modeSel(id, cur) {
  var v = cur || '', list = PAY_MODES;
  return '<div class="fg"><label class="fl" for="' + id + '">Payment option</label><select class="fi" id="' + id + '" data-gst="1"><option value="">-- select --</option>' +
    list.map(function (m) { return '<option value="' + esc(m) + '"' + (m === v ? ' selected' : '') + '>' + esc(m + (isDigital(m) ? ' (+18% GST)' : ' (no GST)')) + '</option>'; }).join('') + '</select></div>';
}
function addonBox(p, j) {
  j = j || {};
  return '<div class="fg"><span class="fl">Add-ons (optional)</span>' + ADDONS.map(function (a) {
    var old = Number(j[a[0]]) || 0, price = old || a[1];
    return '<label class="chk"><input type="checkbox" id="' + p + '-ad-' + a[0] + '" data-gst="1" data-price="' + price + '"' + (old ? ' checked' : '') + '> ' + esc(a[0]) + ' (Rs. ' + price + ')</label>';
  }).join('') + '</div>' +
  '<div class="fg" id="' + p + '-avbox"' + (Number(j.Antivirus) > 0 ? '' : ' hidden') + '><label class="fl" for="' + p + '-avtech">Antivirus installed by (engineer name) *</label>' +
  '<input class="fi" id="' + p + '-avtech" list="avtechs" autocomplete="off" required aria-required="true" value="' + esc(j.AVEngineer || j.Technician || '') + '">' + dl('avtechs', techNames()) +
  '<div class="hint" style="margin:6px 0 0">The engineer who set up the antivirus on this system.</div></div>';
}
function readAddons(p) {
  var out = {};
  ADDONS.forEach(function (a) { var e = $(p + '-ad-' + a[0]); if (e) out[a[0]] = e.checked ? e.getAttribute('data-price') : ''; });
  var av = $(p + '-ad-Antivirus'), en = $(p + '-avtech');
  if (av && en) out.AVEngineer = av.checked ? normName(en.value) : '';
  return out;
}
function addonErr(p) {
  var av = $(p + '-ad-Antivirus'), en = $(p + '-avtech');
  if (av && av.checked && en && !en.value.trim()) { var b = $(p + '-avbox'); if (b) b.hidden = false; return fieldErr(p + '-avtech', 'Enter the engineer who installed the antivirus'); }
  return true;
}
function gstHint() {
  var h = $('gsthint'); if (!h) return;
  var p = $('d-final') ? 'd' : 'e', mode = (($('d-pay-mode') || $('e-mode')) || {}).value;
  var un = ($(p + '-out') || {}).value === 'Unrepaired', fin = Number(($(p + (un ? '-sc' : '-final')) || {}).value) || 0, add = addonTotal(readAddons(p)), sub = fin + add, g = gstOn(sub, mode);
  h.textContent = !sub ? '' : (add ? (un ? 'Service charge ' : 'Final ') + money(fin) + ' + add-ons ' + money(add) + (g ? ' + GST 18% ' + money(g) : '') + ' = Total ' + money(sub + g)
    : (g ? (un ? 'Service charge ' : 'Final ') + money(sub) + ' + GST 18% ' + money(g) + ' = Total ' + money(sub + g) : 'Total ' + money(sub)));
  var uw = $(p + '-upiw'); if (uw) uw.hidden = mode !== 'UPI';
  upiInline(sub, g, mode);
}
// UPI chosen as the payment option: show the scan-to-pay QR right here, with the amount already filled in
function upiInline(sub, g, mode) {
  var box = $('upiqr'); if (!box) return;
  var idEl = document.querySelector('#mc [data-id]'), id = idEl ? idEl.getAttribute('data-id') : '', j = byId(jobs, 'JobID', id) || {};
  if (mode !== 'UPI' || !UPI_ID || !(sub > 0) || j.Warranty === 'In Warranty') { box.innerHTML = ''; box.hidden = true; return; }
  var amt = Math.round((sub + g) * 100) / 100, qr = qrSvg(upiLink(amt, id));
  box.hidden = false;
  box.innerHTML = qr ? '<div class="upibox"><div class="upiq">' + qr + '</div><div class="upit"><div class="upia">' + esc(money(amt)) + '</div><div>Scan with PhonePe, Google Pay, Paytm or any UPI app. The amount is already filled in.</div><div class="upis">Pays to ' + esc(UPI_NAME) + ' &middot; ' + esc(UPI_ID) + '</div><div class="upis">Check the payment in your PhonePe Business app or SMS before saving as Paid.</div></div></div>' : '<div class="hint">QR could not be drawn. Reload the page and try again.</div>';
}
