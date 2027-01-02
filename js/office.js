// Office systems: the shop's own computers, printers, CCTV, routers ...
'use strict';
/* =====================================================================
   OFFICE SYSTEMS
   ===================================================================== */
var oFilter = 'All', ofShown = [];
var OF_CATS = ['Desktop', 'Laptop', 'Printer', 'Network / Router', 'CCTV / DVR', 'Phone / Tablet', 'UPS / Power', 'Other'];
var OF_STATUS = ['In use', 'Spare', 'Under repair', 'Retired'];
var OF_WARN_DAYS = 60;
function ofKey(a) { return a.Status === 'Under repair' ? 'Overdue' : (a.Status === 'Spare' ? 'Pending' : (a.Status === 'Retired' ? 'Hold' : 'Delivered')); }
function ofWarrDays(a) {
  var d = parseDMY(a.WarrantyUntil); if (!d) return null;
  var t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((d.getTime() - t.getTime()) / 86400000);
}
function ofWarrTxt(a) {
  var n = ofWarrDays(a); if (n === null) return 'No warranty date';
  return n < 0 ? 'Warranty ended ' + (-n) + (n === -1 ? ' day ago' : ' days ago') : (n === 0 ? 'Warranty ends today' : 'Warranty ends in ' + n + (n === 1 ? ' day' : ' days'));
}
function ofExpiring(a) { var n = ofWarrDays(a); return a.Status !== 'Retired' && n !== null && n >= 0 && n <= OF_WARN_DAYS; }
function ofSum(list, f) { return list.reduce(function (t, x) { var v = Number(f(x)); return t + (isFinite(v) ? v : 0); }, 0); }
function ofTitle(a) { return [a.Brand, a.Name].filter(Boolean).join(' '); }
function ofSpecs(a) { return [a.Processor, a.RAM, a.Storage, a.OS].filter(Boolean).join(' · '); }
function ofTile(cls, val, label, tab, on) { return '<button type="button" class="stat bm k-' + cls + (on ? ' on' : '') + '" data-act="of" data-val="' + esc(tab) + '"><b>' + esc(val) + '</b><small>' + esc(label) + '</small></button>'; }

function renderOffice() {
  if (!$('offList')) return;
  var q = $('oSearch') ? $('oSearch').value.trim() : '', sc = {};
  var base = assets.filter(inStore).filter(function (a) {
    if (!q) return true;
    var v = searchScore([[a.AssetID, 50], [a.Name, 40], [a.Brand, 30], [a.Serial, 30], [a.AssignedTo, 30], [a.Location, 20], [a.Category, 15], [a.Processor, 10]], q); sc[a.AssetID] = v; return v >= 0;
  });
  var by = function (s) { return base.filter(function (a) { return a.Status === s; }); };
  var cnt = { All: base.length, 'In use': by('In use').length, Spare: by('Spare').length, 'Under repair': by('Under repair').length, Retired: by('Retired').length, 'Warranty ending': base.filter(ofExpiring).length };
  var tabs = ['All', 'In use', 'Spare', 'Under repair', 'Retired', 'Warranty ending'];
  if (tabs.indexOf(oFilter) < 0) oFilter = 'All';
  $('oTabs').innerHTML = tabsHTML(tabs, oFilter, 'of', cnt);
  var f = oFilter === 'All' ? base : oFilter === 'Warranty ending' ? base.filter(ofExpiring) : by(oFilter);
  ofShown = f;
  f = f.slice().sort(function (a, b) { return (q ? sc[b.AssetID] - sc[a.AssetID] : 0) || ((parseInt(String(b.AssetID).replace(/\D/g, ''), 10) || 0) - (parseInt(String(a.AssetID).replace(/\D/g, ''), 10) || 0)); });
  $('oSum').innerHTML = ofTile('total', String(base.length), 'Office systems', 'All', oFilter === 'All') + ofTile('done', String(cnt['In use']), 'In use', 'In use', oFilter === 'In use') +
    ofTile('pending', String(cnt.Spare), 'Spare', 'Spare', oFilter === 'Spare') + ofTile('over', String(cnt['Under repair']), 'Under repair', 'Under repair', oFilter === 'Under repair') +
    ofTile('today', String(cnt['Warranty ending']), 'Warranty ends in 60 days', 'Warranty ending', oFilter === 'Warranty ending') +
    (can('owner') ? ofTile('vendor', money(ofSum(base, function (a) { return a.Cost; })), 'Total cost', 'All', false) : '');
  searchInfo('oInfo', f.length, q, '');
  $('offList').innerHTML = f.length ? f.map(function (a) {
    var k = ofKey(a), n = ofWarrDays(a);
    return '<div class="item c-' + k + '" data-act="asset" data-id="' + esc(a.AssetID) + '" tabindex="0" role="button">' +
      '<div class="it"><span class="id">' + esc(a.AssetID) + '</span><span class="badge b-' + k + '">' + esc(a.Status) + '</span></div>' +
      '<div class="nm">' + esc(ofTitle(a) || a.Category) + '</div><div class="pr">' + esc(ofSpecs(a) || a.Category) + '</div>' +
      '<div class="meta"><span>Used by <b>' + esc(a.AssignedTo || '—') + '</b></span><span>At <b>' + esc(a.Location || '—') + '</b></span></div>' +
      '<div class="meta" style="margin-top:8px"><span class="tech">' + esc(a.Category) + '</span>' + stTag(a) + '<span class="' + (n !== null && n < 0 ? 'late' : '') + '">' + esc(ofWarrTxt(a)) + '</span></div></div>';
  }).join('') : emptyBox(q || oFilter !== 'All', 'No systems match', 'No office systems yet', 'newAsset', '+ Add office system');
  if ($('offTable')) $('offTable').innerHTML = tableHTML('assets', f, 'rel');
}

function openOfficeForm(id) {
  var a = id ? byId(assets, 'AssetID', id) : null; if (id && !a) return; a = a || {};
  openModal('<div class="mh"><div class="mt">' + (id ? 'Edit ' + esc(id) : '+ Add office system') + '</div></div>' +
    '<div class="f2">' + sel('Type', 'of-cat', OF_CATS, a.Category || OF_CATS[0]) + storeSel('of-store', a.Store) + '</div>' +
    '<div class="f2">' + fg('Brand', 'of-brand', 'autocomplete="off" list="bbbrands"', a.Brand) + fg('Name / model', 'of-name', 'autocomplete="off" placeholder="e.g. Billing PC, HP LaserJet 1020"', a.Name) + '</div>' +
    fg('Serial no.', 'of-serial', 'autocapitalize="characters" maxlength="25"', a.Serial) +
    '<div class="f2">' + fg('Used by', 'of-user', 'autocomplete="off" placeholder="person or team"', a.AssignedTo) + fg('Location', 'of-loc', 'autocomplete="off" placeholder="e.g. billing counter"', a.Location) + '</div>' +
    '<div class="ds" id="of-specs"><div class="dt">Specifications</div><div class="f2">' + fg('Processor', 'of-cpu', 'autocomplete="off" placeholder="e.g. Intel i5"', a.Processor) + fg('RAM', 'of-ram', 'autocomplete="off" placeholder="e.g. 8 GB"', a.RAM) + '</div>' +
    '<div class="f2">' + fg('Storage', 'of-sto', 'autocomplete="off" placeholder="e.g. 512 GB SSD"', a.Storage) + fg('Operating system', 'of-os', 'autocomplete="off" placeholder="e.g. Windows 11"', a.OS) + '</div></div>' +
    '<div class="f2">' + fg('Purchased on', 'of-pd', 'type="date"', a.PurchaseDate ? toISO(a.PurchaseDate) : '') + fg('Warranty until', 'of-wd', 'type="date"', a.WarrantyUntil ? toISO(a.WarrantyUntil) : '') + '</div>' +
    '<div class="f2">' + sel('Status', 'of-status', OF_STATUS, a.Status || OF_STATUS[0]) + (can('owner') ? fg('Cost (Rs.)', 'of-cost', 'type="number" inputmode="decimal" min="0"', a.Cost) : '<div></div>') + '</div>' +
    '<div class="fg"><label class="fl" for="of-notes">Notes</label><textarea class="fi" id="of-notes" rows="2" maxlength="300">' + esc(a.Notes || '') + '</textarea></div>' +
    '<button class="go" data-act="saveAsset" data-id="' + esc(id || '') + '">Save</button><button class="no" data-act="close">Cancel</button>');
  ofCatShow();
}
function ofCatShow() { var c = v$('of-cat'), pc = c === 'Desktop' || c === 'Laptop'; if ($('of-specs')) $('of-specs').hidden = !pc; }
function saveAsset(btn, id) {
  if (!v$('of-name') && !v$('of-brand')) return fieldErr('of-name', 'Enter the name or model');
  var sn = normSerial(v$('of-serial'), 'Serial'); if (sn.err) return fieldErr('of-serial', sn.err);
  var cat = v$('of-cat'), pc = cat === 'Desktop' || cat === 'Laptop';
  var data = { Store: v$('of-store'), Category: cat, Name: v$('of-name') || v$('of-brand'), Brand: v$('of-brand'), Serial: sn.v, AssignedTo: v$('of-user'), Location: v$('of-loc'),
    Processor: pc ? v$('of-cpu') : '', RAM: pc ? v$('of-ram') : '', Storage: pc ? v$('of-sto') : '', OS: pc ? v$('of-os') : '', PurchaseDate: v$('of-pd'), WarrantyUntil: v$('of-wd'), Status: v$('of-status'), Notes: v$('of-notes') };
  if (can('owner')) data.Cost = v$('of-cost');
  remStore(data.Store);
  busy(btn, id ? updRec('assets', id, data) : addRec('assets', data)).then(function (rec) { replaceLocal('assets', rec); renderAll(); openAsset(rec.AssetID); toast((id ? 'Updated ' : 'Saved ') + rec.AssetID); }).catch(explain);
}
function openAsset(id) {
  var a = byId(assets, 'AssetID', id); if (!a) return;
  var k = ofKey(a), write = can('write'), n = ofWarrDays(a);
  openModal('<div class="mh"><div class="mt">' + esc(id) + '</div><span class="badge b-' + k + '">' + esc(a.Status) + '</span></div>' +
    sec('System', kv('Type', a.Category) + kv('Store', a.Store) + kv('Brand', a.Brand) + kv('Name / model', a.Name) + kv('Serial no.', a.Serial, 'mono') + kv('Used by', a.AssignedTo) + kv('Location', a.Location) + (a.Notes ? kv('Notes', a.Notes, '', true) : '')) +
    (ofSpecs(a) ? sec('Specifications', kv('Processor', a.Processor) + kv('RAM', a.RAM) + kv('Storage', a.Storage) + kv('OS', a.OS)) : '') +
    sec('Purchase and warranty', kv('Purchased on', a.PurchaseDate, 'mono') + kv('Warranty until', a.WarrantyUntil, 'mono') + kv('Warranty', ofWarrTxt(a), n !== null && n < 0 ? 'late' : '') + (can('owner') ? kv('Cost', a.Cost !== '' ? money(a.Cost) : '—', 'mono') : '')) +
    lookupBtns(a.Brand + ' ' + a.Name, a.Name, a.Serial) +
    '<div class="ab">' + (write ? '<button class="ap" data-act="editAsset" data-id="' + esc(id) + '">Edit</button>' : '') +
    (can('del') ? '<button class="ad" data-act="del" data-type="assets" data-id="' + esc(id) + '">Delete</button>' : '') + '</div><button class="no" data-act="close">Close</button>');
}

/* A4 list of the office systems currently shown */
function ofPrintList() {
  var L = ofShown.slice(); if (!L.length) return toast('Nothing to print in this list');
  var st = storeFilter !== 'All' ? storeFilter : '';
  var rows = L.map(function (a) { return [H('<b>' + esc(a.AssetID) + '</b>'), a.Category, ofTitle(a), a.Serial, ofSpecs(a), a.AssignedTo, a.Location, a.Status, a.WarrantyUntil]; });
  toast('In the print box choose "Save as PDF" to download it');
  printHTML(gDoc({ title: 'Office Systems List', no: td(), store: st, variant: 'light', copies: ['Office Copy'],
    meta: [['Date', td()], ['Store', st || 'All stores'], ['List', oFilter], ['Systems', String(L.length)]],
    body: gtab(['No', 'Type', 'Name / model', 'Serial', 'Configuration', 'Used by', 'Location', 'Status', 'Warranty'], rows, null, 'sm') }));
}
