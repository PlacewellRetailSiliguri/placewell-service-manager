// Challans and vendor job work
'use strict';
/* ---- challans ---- */
function openNewChallan() {
  openModal('<div class="mh"><div class="mt">+ New Challan</div></div>' +
    '<div class="f2">' + fg('Entry date', 'c-date', 'type="date"', toISO(td())) + '</div>' + storeSel('c-store') + '<div class="fg"><label class="fl" for="c-job">Link to service job</label><select class="fi" id="c-job">' + jobOptions('') + '</select></div>' +
    sel('Call type', 'c-type', ['Regular Sales', 'Free Replacement', 'After Rectification', 'Warranty Replace', 'Given as Standby', 'Stock Transfer'], 'Regular Sales') +
    fg('Customer name', 'c-cust') + '<div class="f2">' + fg('Mobile number', 'c-phone', 'type="tel" inputmode="numeric" maxlength="10" placeholder="10-digit mobile"') + '</div><div class="hist" id="c-hist" hidden></div>' + addrBlock('c') +
    picker('c') + fg('Problem', 'c-prob') + photoTiles() +
    sel('Service type', 'c-svc', ['Repair', 'Replace', 'Demo', 'Installation', 'AMC'], 'Repair') +
    '<button class="go" data-act="saveChallan">Save challan</button><button class="no" data-act="close">Cancel</button>');
  setPick('c', '', '');
}
function saveChallan(btn) {
  if (!v$('c-cust')) return fieldErr('c-cust', 'Customer name is required');
  var pk = readPick('c'); if (!pk) return;
  var ph = normPhone(v$('c-phone'), true, true); if (ph.err) return fieldErr('c-phone', ph.err);
  var data = { Date: v$('c-date'), JobNo: v$('c-job'), CallType: v$('c-type'), Customer: normName(v$('c-cust')), Phone: ph.v, Product: pk.Product, Brand: pk.Brand, Model: pk.Model, IDType: pk.IDType, Serial: pk.Serial, Problem: v$('c-prob'), ServiceType: v$('c-svc'), Store: v$('c-store') };
  var ad = readAddr('c'); if (!ad) return;
  Object.keys(ad).forEach(function (k) { data[k] = ad[k]; });
  if (!photosReady()) return;
  if (!identityOk(data)) return;
  remStore(data.Store);
  var hasPh = PHOTO_SIDES.some(function (p) { return PHOTOS[p[0]]; });
  if (LIVE && hasPh) { data.Photos = {}; PHOTO_SIDES.forEach(function (p) { if (PHOTOS[p[0]]) data.Photos[p[0]] = PHOTOS[p[0]]; }); }
  busy(btn, addRec('challans', data), LIVE && hasPh ? 'Saving photos\u2026 please wait' : 0).then(function (rec) { PHOTOS = {}; replaceLocal('challans', rec); closeModal(); renderAll(); toast('Saved ' + rec.ChallanID); checkBackend(rec); if (LIVE && hasPh && rec.PhotoFolder === undefined) toast('WARNING: photos NOT saved. ' + OLD_BACKEND); }).catch(explain);
}
function openChallan(id) {
  var c = byId(challans, 'ChallanID', id); if (!c) return;
  openModal('<div class="mh"><div class="mt">' + esc(c.ChallanID) + '</div></div>' +
    sec('Challan', kv('Customer', c.Customer) + kv('Phone', c.Phone, 'mono') + kv('Product', c.Product) + kv('Linked job', c.JobNo, 'mono') + kv('Call type', c.CallType) + kv('Service type', c.ServiceType)) +
    (c.PhotoFolder ? '<div class="ds"><div class="dt">Intake photos</div><div class="ab"><button class="as" data-act="photos" data-type="challans" data-id="' + esc(id) + '">View photos</button>' + (ROLE === 'owner' ? '<a class="ag" data-act="noop" target="_blank" rel="noopener" href="' + esc(c.PhotoFolder) + '">Open in Drive</a>' : '') + '</div></div>' : sec('Intake photos', kv('Photos', 'None'))) +
    '<div class="ds"><div class="dt">Actions</div>' + pItem('pChallanRec', id, 'Print challan', 'A4, ready to print') +
    '<div class="ab"><button class="as" data-act="wa" data-type="challans" data-id="' + esc(id) + '">WhatsApp</button>' + (can('del') ? '<button class="ad" data-act="del" data-type="challans" data-id="' + esc(id) + '">Delete</button>' : '') + '</div></div><button class="no" data-act="close">Close</button>');
}

/* ---- vendor jobs ---- */
function openNewVendor(jobId) {
  var j = jobId ? byId(jobs, 'JobID', jobId) : null; j = j || {};
  openModal('<div class="mh"><div class="mt">+ Send to Vendor</div></div>' +
    storeSel('v-store', j.Store) + '<div class="fg"><label class="fl" for="v-job">Service job</label><select class="fi" id="v-job">' + jobOptions(jobId) + '</select></div>' +
    fg('Customer', 'v-cust', '', j.Customer) + '<div class="f2">' + fg('Product', 'v-prod', '', j.Product) + fg('Brand / model', 'v-brand', '', brandModel(j)) + '</div>' +
    fg('Serial no. / IMEI', 'v-serial', 'autocapitalize="characters" maxlength="25"', j.Serial) + fg('Problem', 'v-prob', '', j.Problem) +
    '<div class="f2">' + fg('Vendor', 'v-vendor', 'list="vnames"') + fg('Vendor phone', 'v-vphone', 'type="tel" inputmode="numeric" maxlength="10" placeholder="10-digit mobile"') + '</div>' + dl('vnames', vendorNames()) +
    '<div class="f2">' + fg('Sent on', 'v-sent', 'type="date"', toISO(td())) + fg('Expected back', 'v-exp', 'type="date"') + '</div>' +
    fg('Vendor address', 'v-vaddr', 'autocomplete="off" maxlength="200"') +
    fg('Vendor fee / charge (Rs.) - if already agreed', 'v-fee', 'type="number" inputmode="decimal" min="0"') +
    '<button class="go" data-act="saveVendor">Save</button><button class="no" data-act="close">Cancel</button>');
}
function saveVendor(btn) {
  if (!v$('v-vendor')) return fieldErr('v-vendor', 'Vendor name is required');
  if (!v$('v-prod')) return fieldErr('v-prod', 'Product is required');
  var vp = normPhone(v$('v-vphone'), false); if (vp.err) return fieldErr('v-vphone', vp.err);
  var linked = byId(jobs, 'JobID', v$('v-job'));
  var idt = linked && linked.IDType ? linked.IDType : 'Serial';
  var sn = linked && linked.Serial && linked.Serial === v$('v-serial') ? { v: linked.Serial } : normSerial(v$('v-serial'), idt); if (sn.err) return fieldErr('v-serial', sn.err);
  var data = { JobNo: v$('v-job'), Customer: normName(v$('v-cust')), Product: v$('v-prod'), Brand: v$('v-brand'), Serial: sn.v, IDType: idt, Problem: v$('v-prob'), VendorName: v$('v-vendor'), VendorContact: vp.v, SentDate: v$('v-sent'), ExpectedReturn: v$('v-exp'), VendorAddress: v$('v-vaddr'), Store: v$('v-store') };
  if (v$('v-fee') !== '') data.VendorCharge = v$('v-fee');
  remStore(data.Store);
  busy(btn, addRec('vendors', data)).then(function (rec) { replaceLocal('vendors', rec); closeModal(); renderAll(); toast('Saved ' + rec.VendorJobID); }).catch(explain);
}
