// Service jobs: new, edit, deliver
'use strict';
/* ---- service jobs ---- */
function openNewJob() {
  openModal('<div class="mh"><div class="mt">+ New Service Job</div></div>' +
    '<div class="f2">' + fg('Received', 'f-date', 'type="date"', toISO(td())) + fg('Promise / due date', 'f-due', 'type="date"') + '</div>' + (ROLE === 'owner' ? '<label class="chk" id="f-olddelw" hidden><input type="checkbox" id="f-olddel"> Old job, already delivered: record the delivery date after saving</label>' : '') + storeSel('f-store') +
    fg('Customer name', 'f-cust', 'autocomplete="off"') + phoneBox('Mobile number', 'f-phone', '') + '<div class="hist" id="f-hist" hidden></div>' + phoneBox('WhatsApp number for OTP (optional)', 'f-otp', '') + '<div class="hint">Only if the phone being repaired can\'t get WhatsApp. Leave blank to use the mobile number.</div>' + addrBlock('f') +
    picker('f') + warrantySel('f-war', '') + '<div class="fg"><label class="fl" for="f-prob">Problem</label><textarea class="fi" id="f-prob" rows="2"></textarea></div>' + photoTiles() +
    fg('Technician', 'f-tech', 'list="techs"') + dl('techs', techNames()) + addonBox('f') +
    '<button class="go" data-act="saveJob">Save job</button><button class="no" data-act="close">Cancel</button>');
  setPick('f', '', '');
}
function oldDelToggle() { var w = $('f-olddelw'); if (!w) return; var d = v$('f-date'); w.hidden = !(d && d < toISO(td())); if (w.hidden) $('f-olddel').checked = false; }
function saveJob(btn) {
  if (!v$('f-cust')) return fieldErr('f-cust', 'Customer name is required');
  var pk = readPick('f'); if (!pk) return;
  var ph = readPhone('f-phone', true); if (ph.err) return fieldErr('f-phone', ph.err);
  var op = readPhone('f-otp', false); if (op.err) return fieldErr('f-otp', op.err);
  var dup = openSerialDup(pk.Serial);
  if (dup && !confirm('This serial number is already in ' + dup.JobID + ' (' + dup.Customer + ', ' + dup.Status + '). Save another job anyway?')) return;
  var data = { Date: v$('f-date'), DueDate: v$('f-due'), Customer: normName(v$('f-cust')), Phone: ph.v, Product: pk.Product, Brand: pk.Brand, Model: pk.Model, IDType: pk.IDType, Serial: pk.Serial, Problem: v$('f-prob'), Technician: normTech(v$('f-tech')), Store: v$('f-store') };
  if (op.v) data.OtpPhone = op.v;
  if (!addonErr('f')) return;
  var adds = readAddons('f'); Object.keys(adds).forEach(function (k) { if (adds[k]) data[k] = adds[k]; });
  var wr = readWarranty('f'); if (!wr) return;
  Object.keys(wr).forEach(function (k) { data[k] = wr[k]; });
  var ad = readAddr('f'); if (!ad) return;
  Object.keys(ad).forEach(function (k) { data[k] = ad[k]; });
  if (!photosReady()) return;
  if (!identityOk(data)) return;
  remStore(data.Store);
  var hasPh = PHOTO_SIDES.some(function (p) { return PHOTOS[p[0]]; });
  if (LIVE && hasPh) { data.Photos = {}; PHOTO_SIDES.forEach(function (p) { if (PHOTOS[p[0]]) data.Photos[p[0]] = PHOTOS[p[0]]; }); }
  var wasDelivered = !!($('f-olddel') && $('f-olddel').checked);
  busy(btn, addRec('jobs', data), LIVE && hasPh ? 'Saving photos… please wait' : 0).then(function (rec) {
    PHOTOS = {};
    replaceLocal('jobs', rec); closeModal(); renderAll(); toast('Saved ' + rec.JobID);
    if (wasDelivered) deliverMenu(rec.JobID, toISO(rec.Date)); else openJob(rec.JobID); checkBackend(rec); if (LIVE && rec.Antivirus === undefined && (data.Antivirus || data.AMC)) toast(OLD_BACKEND); if (LIVE && hasPh && rec.PhotoFolder === undefined) toast('WARNING: photos NOT saved. ' + OLD_BACKEND);
  }).catch(explain);
}

function othersSec(j) {
  var h = historyFor(j.Phone, j.JobID); if (!h.length) return '';
  return '<div class="ds"><div class="dt">Customer history (' + h.length + ' other job' + (h.length === 1 ? '' : 's') + ')</div>' + h.slice(0, 4).map(function (x) { return '<div class="fr"><div class="i" data-act="job" data-id="' + esc(x.JobID) + '"><div class="n">' + esc(x.JobID) + ' &middot; ' + esc(x.Date) + '</div><div class="s">' + esc([x.Brand, x.Model || x.Product].filter(Boolean).join(' ')) + ' &middot; ' + esc(statusLabel(effStatus(x))) + '</div></div></div>'; }).join('') + '</div>';
}
function openJob(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  var k = effStatus(j);
  var write = can('write');
  openModal('<div class="mh"><div class="mt">' + esc(j.JobID) + '</div>' + badge(k) + '</div>' +
    sec('Customer', kv('Store', j.Store || '-') + kv('Name', j.Customer) + kv('Phone', fmtPhone(j.Phone), 'mono') + (j.OtpPhone ? kv('OTP WhatsApp no.', fmtPhone(j.OtpPhone), 'mono') : '') + (fullAddr(j) ? kv('Address', fullAddr(j), '', true) : '') + (j.Email ? kv('Email', j.Email) : '')) +
    sec('Product', kv('Product', j.Product) + kv('Brand', j.Brand) + kv('Model', j.Model) + kv(j.IDType === 'IMEI' ? 'IMEI' : 'Serial no.', j.Serial, 'mono') + kv('Warranty', j.Warranty) + (j.PurchaseBillNo ? kv('Purchase bill', j.PurchaseBillNo) + kv('Purchase date', j.PurchaseDate) : '') + kv('Technician', j.Technician || 'Unassigned') + (j.Status === 'On Hold' ? kv('On hold', j.HoldReason || 'No reason recorded', '', true) : '') + kv('Problem', j.Problem, '', true) + (j.Remarks ? kv('Remarks', j.Remarks, '', true) : '')) +
    sec('Dates & money', kv('Received', j.Date, 'mono') + kv('Due', j.DueDate, 'mono') + (resultOf(j) ? kv('Repair result', resultOf(j)) : '') + (isUnrep(j) ? kv('Service charge', money(j.ServiceCharge), 'mono') : kv('Final amount', money(j.FinalAmount), 'mono')) + addonsOf(j).map(function (a) { return kv(a[0], money(a[1]), 'mono'); }).join('') + (can('owner') && j.PartsCost !== '' && j.PartsCost != null ? kv('Parts cost', money(j.PartsCost), 'mono') + (profitOf(j) !== '' ? kv('Profit (before GST)', money(profitOf(j)), 'mono') : '') : '') + kv('Payment', j.Payment) + kv('Payment option', modeName(j.PaymentMode)) + (j.UpiRef ? kv('UPI transaction ID', j.UpiRef, 'mono') : '') + kv('GST (18%)', j.GST ? money(j.GST) : '', 'mono') + kv('Total', hasBill(j) ? money(totalOf(j)) : '', 'mono') + (renewDue(j) ? kv('Renewal due', fmt(renewDue(j)), 'mono') : '') + kv('Delivered', j.DeliveryDate, 'mono')) +
    (j.PartCheck ? sec('Part check', parseParts(j.PartCheck).map(function (r) { return kv(r.n, r.s + (r.t ? ' - ' + r.t : '')); }).join('')) : '') +
    (j.PhotoFolder ? '<div class="ds"><div class="dt">Intake photos</div><div class="ab"><button class="as" data-act="photos" data-id="' + esc(id) + '">View photos</button>' + (ROLE === 'owner' ? '<a class="ag" data-act="noop" target="_blank" rel="noopener" href="' + esc(j.PhotoFolder) + '">Open in Drive</a>' : '') + '</div></div>' : sec('Intake photos', kv('Photos', 'None'))) +
    othersSec(j) +
    (ROLE === 'tech' ? techBar(j) : '<div class="ab">' + (telHref(j.Phone) ? '<a class="ag" data-act="noop" href="' + esc(telHref(j.Phone)) + '">' + ic('phone') + ' Call customer</a>' : '') +
    '<button class="ap" data-act="statusMenu" data-id="' + esc(id) + '">Update status</button>' +
    (write && j.Status !== 'Delivered' ? '<button class="as" data-act="assign" data-id="' + esc(id) + '">' + (normTech(j.Technician) ? 'Reassign (' + esc(normTech(j.Technician)) + ')' : 'Assign engineer') + '</button>' : '') +
    '<button class="as" data-act="wa" data-id="' + esc(id) + '">WhatsApp</button>' +
    '<button class="av" data-act="parts" data-id="' + esc(id) + '">Part check</button>' +
    '<button class="as" data-act="warrJob" data-id="' + esc(id) + '">Check warranty</button>' +
    (write && j.Status !== 'Delivered' ? '<button class="ap" data-act="pickup" data-id="' + esc(id) + '">Ready for pickup</button>' : '') +
    (write && renewDue(j) ? '<button class="as" data-act="renewed" data-id="' + esc(id) + '">Mark renewed</button>' : '') +
    (write ? '<button class="ag" data-act="deliver" data-id="' + esc(id) + '">Mark delivered</button><button class="as" data-act="editJob" data-id="' + esc(id) + '">Edit / billing</button><button class="av" data-act="newVendor" data-id="' + esc(id) + '">Send to vendor</button>' : '') +
    (can('del') ? '<button class="ad" data-act="del" data-type="jobs" data-id="' + esc(id) + '">Delete</button>' : '') + '</div>') +
    '<div class="ds" style="margin-top:16px"><div class="dt">Print documents</div>' +
    (ROLE === 'tech' ? '' : pItem('pChallan', id, 'Customer challan', 'Intake receipt for the customer')) + pItem('pJobCard', id, 'Job card', 'Technician work order') +
    (ROLE === 'tech' ? '' : pItem('pDelivery', id, 'Delivery receipt', 'Customer sign-off on collection') + pItem('pReport', '', 'Register report', 'All jobs, current status')) + '</div><button class="no" data-act="close">Close</button>');
}
function pItem(act, id, t, s) { return '<div class="pi" data-act="' + act + '" data-id="' + esc(id) + '"><span class="pic">' + ic('printer') + '</span><div><b>' + esc(t) + '</b><small>' + esc(s) + '</small></div></div>'; }

var HOLD_REASONS = ['Waiting for spare part', 'Waiting for customer approval', 'Waiting for payment', 'Customer will collect later', 'Other'];
function openStatusMenu(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  var opts = ROLE === 'tech' ? ['Pending', 'In Progress'] : ['Pending', 'In Progress', 'On Hold', 'Delivered'];
  openModal('<div class="mh"><div class="mt">Update ' + esc(id) + '</div></div>' +
    opts.map(function (o) { return '<label class="opt"><input type="radio" name="st" value="' + esc(o) + '"' + (j.Status === o ? ' checked' : '') + '> ' + esc(o) + '</label>'; }).join('') +
    (ROLE === 'tech' ? '' : '<div id="st-holdw"' + (j.Status === 'On Hold' ? '' : ' hidden') + '>' + sel('Why is it on hold?', 'st-hold', HOLD_REASONS, HOLD_REASONS.indexOf(String(j.HoldReason || '').split(' - ')[0]) >= 0 ? String(j.HoldReason).split(' - ')[0] : HOLD_REASONS[0]) + '</div>') +
    '<div class="fg"><label class="fl" for="st-rem">Note / remarks</label><textarea class="fi" id="st-rem" rows="2">' + esc(j.Remarks) + '</textarea></div>' +
    (ROLE === 'tech' && j.Status !== 'Delivered' ? '<label class="chk"><input type="checkbox" id="st-ready"' + (parseDMY(j.ReadyDate) ? ' checked disabled' : '') + '> Work finished - ready for the front desk to call the customer</label>' : '') +
    '<button class="go" data-act="saveStatus" data-id="' + esc(id) + '">Save</button><button class="no" data-act="close">Cancel</button>');
}
function saveStatus(btn, id) {
  var r = document.querySelector('input[name="st"]:checked');
  var data = { Remarks: v$('st-rem') };
  if (r) data.Status = r.value;
  if (data.Status === 'Delivered') return deliverMenu(id);
  if (data.Status === 'On Hold') data.HoldReason = v$('st-hold');
  if ($('st-ready') && $('st-ready').checked && !$('st-ready').disabled) data.ReadyDate = td();
  busy(btn, updRec('jobs', id, data)).then(function (rec) { replaceLocal('jobs', rec); closeModal(); renderAll(); toast(id + ' updated'); }).catch(explain);
}

function deliverMenu(id, presetISO) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  var oldJob = ROLE === 'owner' && toISO(j.Date) && toISO(j.Date) < toISO(td());   // received in the past: the delivery date can be set
  openModal('<div class="mh"><div class="mt">Deliver ' + esc(id) + '</div></div><p style="color:var(--ink3);font-size:12px;margin-bottom:12px">' + esc(j.Customer) + ' · ' + esc(j.Product) + '</p>' +
    resultBox('d', j) + partsBox('d', j) + addonBox('d', j) + sel('Payment', 'd-pay', ['Paid', 'Due'], j.Payment === 'Due' ? 'Paid' : j.Payment) +
    modeSel('d-pay-mode', j.PaymentMode) + upiBox('d', j) + '<div class="hint" id="gsthint"></div><div id="upiqr" hidden></div>' +
    (oldJob ? fg('Delivered on (received ' + j.Date + ')', 'd-date', 'type="date" min="' + toISO(j.Date) + '" max="' + toISO(td()) + '"', presetISO && presetISO >= toISO(j.Date) && presetISO <= toISO(td()) ? presetISO : toISO(td())) : '') +
    '<label class="chk"><input type="checkbox" id="d-sheet"> Customer has returned the job sheet (No Job Sheet, No Return)</label>' +
    '<button class="go" data-act="saveDeliver" data-id="' + esc(id) + '">Mark delivered</button><button class="no" data-act="close">Cancel</button>');
  gstHint();
}
function saveDeliver(btn, id) {
  if (!$('d-sheet').checked) return fieldErr('d-sheet', 'No Job Sheet, No Return. Collect the job sheet first.');
  if (v$('d-pay') !== 'Due' && !v$('d-pay-mode')) return fieldErr('d-pay-mode', 'Choose a payment option');
  if (!addonErr('d') || !upiOk('d')) return;
  var dd = {}, jb = byId(jobs, 'JobID', id);
  if ($('d-date')) {
    var dv = v$('d-date'); if (!dv) return fieldErr('d-date', 'Choose the delivery date');
    if (dv > toISO(td())) return fieldErr('d-date', 'Delivery date cannot be in the future');
    if (jb && toISO(jb.Date) && dv < toISO(jb.Date)) return fieldErr('d-date', 'Delivery date cannot be before the received date (' + jb.Date + ')');
    if (dv !== toISO(td())) dd.DeliveryDate = dv;
  }
  busy(btn, updRec('jobs', id, Object.assign(dd, { Status: 'Delivered', Payment: v$('d-pay'), PaymentMode: v$('d-pay-mode'), JobSheet: 'Yes' }, readResult('d'), readParts('d'), readUpi('d'), readAddons('d')))).then(function (rec) { replaceLocal('jobs', rec); closeModal(); renderAll(); toast(id + ' delivered');  }).catch(explain);
}

function openEditJob(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  openModal('<div class="mh"><div class="mt">Edit ' + esc(id) + '</div></div>' +
    fg('Customer name', 'e-cust', 'maxlength="80"', j.Customer) + storeSel('e-store', j.Store) + fg('Technician', 'e-tech', 'list="techs"', j.Technician) + dl('techs', techNames()) +
    '<div class="f2">' + (ROLE === 'owner' ? fg('Entry (received) date', 'e-date', 'type="date"', toISO(j.Date)) : '') + fg('Due date', 'e-due', 'type="date"', toISO(j.DueDate)) + '</div>' + phoneBox('Mobile number', 'e-phone', j.Phone) + phoneBox('WhatsApp number for OTP (optional)', 'e-otp', j.OtpPhone) + '<div class="hint">Only if the phone being repaired can\'t get WhatsApp. Leave blank to use the mobile number.</div>' +
    (ROLE === 'owner' && j.Status === 'Delivered' ? fg('Delivered on', 'e-ddate', 'type="date" max="' + toISO(td()) + '"', toISO(j.DeliveryDate)) : '') +
    addrBlock('e', j) + picker('e', j) + warrantySel('e-war', j.Warranty, j) + resultBox('e', j) + partsBox('e', j) + addonBox('e', j) +
    sel('Payment', 'e-pay', j.Payment === 'Advance' ? ['Due', 'Advance', 'Paid'] : ['Due', 'Paid'], j.Payment) + modeSel('e-mode', j.PaymentMode) + upiBox('e', j) + '<div class="hint" id="gsthint"></div><div id="upiqr" hidden></div>' +
    '<div class="fg"><label class="fl" for="e-rem">Remarks</label><textarea class="fi" id="e-rem" rows="2">' + esc(j.Remarks) + '</textarea></div>' +
    '<button class="go" data-act="saveEdit" data-id="' + esc(id) + '">Save changes</button><button class="no" data-act="close">Cancel</button>');
  setPick('e', j.Product, j.Brand, j.Model); gstHint();
}
function saveEdit(btn, id) {
  var ph = readPhone('e-phone', true); if (ph.err) return fieldErr('e-phone', ph.err);
  var op = readPhone('e-otp', false); if (op.err) return fieldErr('e-otp', op.err);
  var j = byId(jobs, 'JobID', id); if (!j) return;
  var nm = normName(v$('e-cust')); if (!nm) return fieldErr('e-cust', 'Customer name is required');
  var pk = readPick('e', j.Serial || ''); if (!pk) return;
  var data = { Customer: nm, Technician: normTech(v$('e-tech')), DueDate: v$('e-due'), Phone: ph.v, Payment: v$('e-pay'), PaymentMode: v$('e-mode'), Remarks: v$('e-rem'), Store: v$('e-store') };
  if (op.v !== String(j.OtpPhone || '')) data.OtpPhone = op.v;
  if (!addonErr('e') || !upiOk('e')) return;
  Object.assign(data, readResult('e'), readParts('e'), readUpi('e'), readAddons('e'));
  if (ROLE === 'owner' && $('e-date') && v$('e-date') && v$('e-date') !== toISO(j.Date)) data.Date = v$('e-date');
  if ($('e-ddate')) {
    var dv = v$('e-ddate'), rv = data.Date ? v$('e-date') : toISO(j.Date);
    if (!dv) return fieldErr('e-ddate', 'Choose the delivery date');
    if (dv > toISO(td())) return fieldErr('e-ddate', 'Delivery date cannot be in the future');
    if (rv && dv < rv) return fieldErr('e-ddate', 'Delivery date cannot be before the received date');
    if (dv !== toISO(j.DeliveryDate)) data.DeliveryDate = dv;
  }
  var wr = readWarranty('e'); if (!wr) return;
  Object.keys(wr).forEach(function (k) { data[k] = wr[k]; });
  var ad = readAddr('e'); if (!ad) return;
  Object.keys(ad).forEach(function (k) { data[k] = ad[k]; });
  Object.keys(pk).forEach(function (k) { data[k] = pk[k]; });
  if (data.Phone !== j.Phone || String(data.Email || '').toLowerCase() !== String(j.Email || '').toLowerCase()) {
    var t = { Customer: nm, Phone: data.Phone, Email: data.Email };
    if (!identityOk(t, id)) return;
    if (t.ForceShared) data.ForceShared = 'Yes';
  }
  busy(btn, updRec('jobs', id, data)).then(function (rec) { replaceLocal('jobs', rec); closeModal(); renderAll(); toast(id + ' updated'); }).catch(explain);
}

/* ---- assign a job to an engineer, and "working as" for the shared technician login ---- */
function nameRadios(group, cur) {
  return techNames().filter(Boolean).map(function (n) { return '<label class="opt"><input type="radio" name="' + group + '" value="' + esc(n) + '"' + (n === cur ? ' checked' : '') + '> ' + esc(n) + '</label>'; }).join('');
}
function openAssign(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  var cur = normTech(j.Technician);
  openModal('<div class="mh"><div class="mt">Assign ' + esc(id) + '</div></div><p style="color:var(--ink3);font-size:12px;margin-bottom:10px">' + esc(j.Customer) + ' · ' + esc(j.Product) + '</p>' +
    nameRadios('as', cur) + '<label class="opt"><input type="radio" name="as" value=""' + (cur ? '' : ' checked') + '> Not assigned</label>' +
    fg('Or type a new engineer name', 'as-new', 'maxlength="40" autocomplete="off"', '') +
    '<button class="go" data-act="saveAssign" data-id="' + esc(id) + '">Save</button><button class="no" data-act="close">Cancel</button>');
}
function saveAssign(btn, id) {
  var r = document.querySelector('input[name="as"]:checked'), nn = normTech(v$('as-new'));
  var t = nn || (r ? r.value : normTech((byId(jobs, 'JobID', id) || {}).Technician));
  busy(btn, updRec('jobs', id, { Technician: t })).then(function (rec) { replaceLocal('jobs', rec); closeModal(); renderAll(); toast(t ? id + ' assigned to ' + t : id + ' is now unassigned'); }).catch(explain);
}
function openMe() {
  openModal('<div class="mh"><div class="mt">Who is working?</div></div><p style="color:var(--ink3);font-size:12px;margin-bottom:10px">Choose your name. "My jobs" will then show only the jobs assigned to you.</p>' +
    nameRadios('me', ME) + fg('Or type your name', 'me-new', 'maxlength="40" autocomplete="off"', '') +
    '<button class="go" data-act="meSet">Save</button><button class="no" data-act="close">Not now</button>');
}
function saveMe() {
  var r = document.querySelector('input[name="me"]:checked'), n = normTech(v$('me-new')) || (r ? r.value : '');
  if (!n) return toast('Choose your name');
  ME = n; lsSet('pw_me', n); sFilter = 'My jobs'; closeModal(); renderAll(); toast('Working as ' + n);
}

/* ---- technician screen: three big buttons instead of menus ---- */
function techBar(j) {
  var id = j.JobID, done = parseDMY(j.ReadyDate), open = j.Status !== 'Delivered';
  if (!open) return '<div class="hint" style="display:block;margin-top:12px">This job is delivered. Nothing more to do.</div>';
  return '<div class="techbar">' +
    (j.Status === 'Pending' ? '<button class="go" data-act="techStart" data-id="' + esc(id) + '">&#9654; Start work</button>' : '<div class="techst">In progress</div>') +
    (done ? '<div class="techst ok">&#10004; Marked finished on ' + esc(j.ReadyDate) + '</div>' : '<button class="go fin" data-act="techDone" data-id="' + esc(id) + '">&#10004; Work finished, ready for pickup</button>') +
    '<div class="ab"><button class="as" data-act="techNote" data-id="' + esc(id) + '">Add a note</button><button class="av" data-act="parts" data-id="' + esc(id) + '">Part check</button>' +
    (telHref(j.Phone) ? '<a class="ag" data-act="noop" href="' + esc(telHref(j.Phone)) + '">' + ic('phone') + ' Call customer</a>' : '') + '<button class="as" data-act="warrJob" data-id="' + esc(id) + '">Check warranty</button></div></div>';
}
function techSave(btn, id, data, msg) {
  busy(btn, updRec('jobs', id, data)).then(function (rec) { replaceLocal('jobs', rec); closeModal(); renderAll(); toast(msg); }).catch(explain);
}
function techStart(btn, id) { techSave(btn, id, { Status: 'In Progress' }, id + ' started'); }
function techDone(id) {
  openModal('<div class="mh"><div class="mt">Work finished?</div></div><p style="margin:6px 0 14px">Tell the front desk that <b>' + esc(id) + '</b> is ready for the customer to collect.</p>' +
    '<button class="go" data-act="techDoneYes" data-id="' + esc(id) + '">Yes, work is finished</button><button class="no" data-act="close">Not yet</button>');
}
function techDoneYes(btn, id) { var j = byId(jobs, 'JobID', id) || {}; var d = { ReadyDate: td() }; if (j.Status === 'Pending') d.Status = 'In Progress'; techSave(btn, id, d, id + ' marked finished'); }
function techNote(id) {
  openModal('<div class="mh"><div class="mt">Note for ' + esc(id) + '</div></div>' +
    '<div class="fg"><label class="fl" for="tn-text">What should the front desk know?</label><textarea class="fi" id="tn-text" rows="3" maxlength="100" placeholder="e.g. Motherboard needs replacing, customer to be called"></textarea></div>' +
    '<button class="go" data-act="techNoteSave" data-id="' + esc(id) + '">Save note</button><button class="no" data-act="close">Cancel</button>');
}
function techNoteSave(btn, id) {
  var t = v$('tn-text').replace(/[\n\r|]/g, ' ').trim(); if (!t) return fieldErr('tn-text', 'Write the note first');
  var j = byId(jobs, 'JobID', id) || {}, line = td() + (ME ? ' ' + ME : '') + ': ' + t, all = (j.Remarks ? j.Remarks + '\n' : '') + line;
  if (all.length > 300) return toast('Remarks are full. Ask the front desk to clear old notes.');
  techSave(btn, id, { Remarks: all }, 'Note saved');
}
