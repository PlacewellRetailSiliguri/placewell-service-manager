// Buy-back: second-hand devices bought from customers, then sold again
'use strict';
/* =====================================================================
   BUY-BACK (second-hand stock)
   ===================================================================== */
var bFilter = 'In stock', bbShown = [];
var BB_CATS = ['Laptop', 'Desktop', 'Mobile', 'Tablet', 'Other'];
var BB_IDS = ['Aadhaar', 'PAN', 'Voter ID', 'Driving Licence', 'Passport', 'Other'];
var BB_COND = ['Excellent', 'Good', 'Fair', 'Poor'];
var BB_PAY = ['Cash', 'UPI', 'Bank transfer'];
var BB_WARR = ['No warranty', '1 month shop warranty', '3 months shop warranty', '6 months shop warranty', '1 year shop warranty'];
var BB_BRANDS = ['Apple', 'HP', 'Dell', 'Lenovo', 'Asus', 'Acer', 'MSI', 'Samsung', 'Xiaomi', 'Realme', 'Vivo', 'Oppo', 'OnePlus'];
function bbTitle(b) { return [b.Brand, b.Model].filter(Boolean).join(' ') || b.Category || 'Device'; }
function bbSpecs(b) { return [b.Processor, b.RAM, b.Storage, b.Screen, b.Graphics].filter(Boolean).join(' · '); }
function bbPaidTxt(b) { return b.PricePaid !== '' && Number(b.PricePaid) > 0 ? money(b.PricePaid) : 'Not paid yet'; }
/* profit is only worked out once a real price paid is on record (0 means the price is still to be fixed) */
function bbProfit(b) { return b.Status === 'Sold' && b.SalePrice !== '' && b.PricePaid !== '' && Number(b.PricePaid) > 0 ? Number(b.SalePrice) - Number(b.PricePaid) : ''; }
function bbDays(b) { return daysSince(b.Status === 'Sold' ? b.Date : b.Date); }
function bbSum(list, f) { return list.reduce(function (t, b) { var v = Number(f(b)); return t + (isFinite(v) ? v : 0); }, 0); }

function bbInMonth(b) { var m = monF.buybacks; return !m || ymOf(b.Date) === m || (b.Status === 'Sold' && ymOf(b.SoldDate) === m); }
function bbStale(b) { var d = bbDays(b); return b.Status !== 'Sold' && !b.UseStatus && d != null && d >= 30; }   // a device kept for the shop's own use is not "unsold"
var BB_USE = ['Not in use', 'In use', 'Assigned'];
/* "In use by Ravi" / "Assigned to Ravi" / "" */
function bbUseTxt(b) { return !b.UseStatus || b.Status === 'Sold' ? '' : b.UseStatus === 'Assigned' ? 'Assigned to ' + (b.AssignedTo || '—') : 'In use' + (b.AssignedTo ? ' by ' + b.AssignedTo : ''); }
function bbTile(cls, val, label, tab, on) { return '<button type="button" class="stat bm k-' + cls + (on ? ' on' : '') + '" data-act="bf" data-val="' + esc(tab) + '"><b>' + esc(val) + '</b><small>' + esc(label) + '</small></button>'; }
function renderBuy() {
  if (!$('buyList')) return;
  var q = $('bSearch') ? $('bSearch').value.trim() : '', sc = {};
  var base = buybacks.filter(inStore).filter(bbInMonth).filter(function (b) {
    if (!q) return true;
    var v = searchScore([[b.BuyBackID, 50], [b.SellerName, 40], [b.Model, 35], [b.Brand, 30], [b.Serial, 25], [b.SellerPhone, 20], [b.BuyerName, 20], [b.Processor, 10], [b.Category, 10]], q); sc[b.BuyBackID] = v; return v >= 0;
  });
  var stock = base.filter(function (b) { return b.Status !== 'Sold'; }), sold = base.filter(function (b) { return b.Status === 'Sold'; });
  var pend = stock.filter(function (b) { return b.PricePaid !== '' && !(Number(b.PricePaid) > 0); }), old = stock.filter(bbStale);
  var inuse = stock.filter(function (b) { return b.UseStatus; });
  var cnt = { 'In stock': stock.length, Sold: sold.length, All: base.length, 'Price pending': pend.length, '30+ days': old.length, 'In use / assigned': inuse.length };
  var tabs = ['In stock', 'Sold', 'All', 'In use / assigned', 'Price pending', '30+ days'];
  if (tabs.indexOf(bFilter) < 0) bFilter = 'In stock';
  $('bTabs').innerHTML = tabsHTML(tabs, bFilter, 'bf', cnt);
  var f = bFilter === 'All' ? base : bFilter === 'Sold' ? sold : bFilter === 'Price pending' ? pend : bFilter === '30+ days' ? old : bFilter === 'In use / assigned' ? inuse : stock;
  bbShown = f;
  f = ordered(f, 'Date', 'BuyBackID');
  if (q && relOn.buybacks) f.sort(function (a, b) { return (sc[b.BuyBackID] - sc[a.BuyBackID]); });
  var prof = bbSum(sold, bbProfit);
  $('bSum').innerHTML = bbTile('progress', String(stock.length), 'In stock', 'In stock', bFilter === 'In stock') + bbTile('vendor', money(bbSum(stock, function (b) { return b.PricePaid; })), 'Money in stock', 'In stock', false) +
    bbTile('done', String(sold.length), 'Sold', 'Sold', bFilter === 'Sold') + bbTile('today', money(bbSum(sold, function (b) { return b.SalePrice; })), 'Sold for', 'Sold', false) +
    (can('owner') ? bbTile(prof < 0 ? 'over' : 'done', money(prof), prof < 0 ? 'Loss on sold' : 'Profit on sold', 'Sold', false) : '') +
    bbTile('over', String(old.length), 'Unsold 30+ days', '30+ days', bFilter === '30+ days');
  searchInfo('bInfo', f.length, q, monF.buybacks ? '' : '');
  $('buyList').innerHTML = f.length ? f.map(function (b) {
    var sd = b.Status === 'Sold', d = bbDays(b), pf = bbProfit(b), np = !sd && b.PricePaid !== '' && !(Number(b.PricePaid) > 0);
    return '<div class="item c-' + (sd ? 'Delivered' : 'Progress') + '" data-act="buy" data-id="' + esc(b.BuyBackID) + '" tabindex="0" role="button">' +
      '<div class="it"><span class="id">' + esc(b.BuyBackID) + '</span><span class="badge b-' + (sd ? 'Delivered' : 'Progress') + '">' + (sd ? 'Sold' : 'In stock') + '</span></div>' +
      '<div class="nm">' + esc(bbTitle(b)) + '</div><div class="pr">' + (esc(bbSpecs(b)) || esc(b.Category)) + '</div>' +
      '<div class="meta"><span>Bought <b>' + esc(b.Date || '—') + '</b></span>' + (sd ? '<span>Sold <b>' + esc(b.SoldDate || '—') + '</b></span>' : '<span>' + (d != null ? (d === 0 ? 'Bought today' : d + (d === 1 ? ' day' : ' days') + ' in stock') : '') + '</span>') + '</div>' +
      '<div class="meta" style="margin-top:8px"><span>Paid <b' + (np ? ' class="late"' : '') + '>' + esc(bbPaidTxt(b)) + '</b></span>' + (sd ? '<span>Sold for <b>' + esc(money(b.SalePrice)) + '</b></span>' : '<span>Asking <b>' + esc(money(b.AskingPrice)) + '</b></span>') +
      '<span>From <b>' + esc(b.SellerName) + '</b></span><span class="tech">' + esc(b.Category) + '</span>' + (b.Condition ? '<span class="tech">' + esc(b.Condition) + '</span>' : '') + (bbUseTxt(b) ? '<span class="tg g">' + esc(bbUseTxt(b)) + '</span>' : '') + stTag(b) +
      (sd && can('owner') && pf !== '' ? '<span class="tg ' + (pf < 0 ? 'r' : 'g') + '">' + (pf < 0 ? 'Loss ' : 'Profit ') + esc(money(Math.abs(pf))) + '</span>' : '') + callBtn(b.SellerPhone) + '</div></div>';
  }).join('') : emptyBox(q || bFilter !== 'In stock' || monF.buybacks, 'No devices match', 'No second-hand devices yet', 'newBuy', '+ Buy a device');
  if ($('buyTable')) $('buyTable').innerHTML = tableHTML('buybacks', f, q && relOn.buybacks ? 'rel' : '');
}
/* Home dashboard card: quick buy-back figures (front desk and owner) */
function renderBuyHome() {
  var el = $('bbHome'); if (!el) return;
  if (!can('write')) { el.hidden = true; return; }
  var all = buybacks.filter(inStore), stock = all.filter(function (b) { return b.Status !== 'Sold'; }), ym = ymNow();
  var sm = all.filter(function (b) { return b.Status === 'Sold' && ymOf(b.SoldDate) === ym; }), old = stock.filter(bbStale);
  var prof = bbSum(sm, bbProfit);
  el.hidden = false;
  el.innerHTML = '<div class="ct">Buy-back (second-hand)</div><div class="bbh">' +
    '<button type="button" class="bbh-i" data-act="bhGo" data-val="In stock"><b>' + stock.length + '</b><small>in stock &middot; ' + esc(money(bbSum(stock, function (b) { return b.PricePaid; }))) + '</small></button>' +
    '<button type="button" class="bbh-i" data-act="bhGo" data-val="Sold"><b>' + sm.length + '</b><small>sold this month' + (can('owner') && sm.length ? ' &middot; ' + (prof < 0 ? 'loss ' : 'profit ') + esc(money(Math.abs(prof))) : '') + '</small></button>' +
    '<button type="button" class="bbh-i' + (old.length ? ' warn' : '') + '" data-act="bhGo" data-val="30+ days"><b>' + old.length + '</b><small>unsold 30+ days</small></button></div>';
}

// ----- add / edit -----
function openBuyForm(id) {
  var b = id ? byId(buybacks, 'BuyBackID', id) : null; if (id && !b) return; b = b || {};
  var lap = b.Category === 'Laptop' || b.Category === 'Desktop' || !b.Category;
  openModal('<div class="mh"><div class="mt">' + (id ? 'Edit ' + esc(id) : '+ Buy a second-hand device') + '</div></div>' +
    '<div class="f2">' + fg('Bought on', 'bb-date', 'type="date"', toISO(b.Date || td())) + storeSel('bb-store', b.Store) + '</div>' +
    sel('Device type', 'bb-cat', BB_CATS, b.Category || 'Laptop') +
    '<div class="ds" style="margin-top:6px"><div class="dt">Seller</div>' +
    fg('Seller name', 'bb-sname', 'autocomplete="off"', b.SellerName) + phoneBox('Seller mobile', 'bb-sph', b.SellerPhone) +
    '<div class="f2">' + sel('ID proof seen', 'bb-idt', BB_IDS, b.SellerIDType || BB_IDS[0]) + fg('ID number', 'bb-idn', 'autocomplete="off" maxlength="20"', b.SellerIDNo) + '</div>' +
    '<div class="hint">Always check the ID and the bill or ownership. For Aadhaar write only the last 4 digits.</div></div>' +
    '<div class="ds"><div class="dt">Device</div><div class="f2">' + fg('Brand', 'bb-brand', 'list="bbbrands" autocomplete="off"', b.Brand) + fg('Model no.', 'bb-model', 'autocomplete="off" placeholder="e.g. 15s-fq5007TU"', b.Model) + '</div>' + dl('bbbrands', BB_BRANDS) +
    fg('Serial no. / IMEI', 'bb-serial', 'autocapitalize="characters" maxlength="25"', b.Serial) +
    '<div class="f2">' + fg('Processor', 'bb-cpu', 'autocomplete="off" placeholder="e.g. Intel i5-1135G7"', b.Processor) + fg('RAM', 'bb-ram', 'autocomplete="off" placeholder="e.g. 8 GB"', b.RAM) + '</div>' +
    '<div class="f2">' + fg('Storage', 'bb-sto', 'autocomplete="off" placeholder="e.g. 512 GB SSD"', b.Storage) + '<div id="bb-lapw1">' + fg('Screen', 'bb-scr', 'autocomplete="off" placeholder="e.g. 15.6 inch FHD"', b.Screen) + '</div></div>' +
    '<div class="f2" id="bb-lapw2">' + fg('Graphics', 'bb-gpu', 'autocomplete="off" placeholder="e.g. Intel Iris Xe"', b.Graphics) + fg('Operating system', 'bb-os', 'autocomplete="off" placeholder="e.g. Windows 11"', b.OS) + '</div>' +
    '<div class="f2">' + sel('Condition', 'bb-cond', BB_COND, b.Condition || 'Good') + fg('Accessories included', 'bb-acc', 'autocomplete="off" placeholder="e.g. charger, bag"', b.Accessories) + '</div>' +
    '<div class="fg"><label class="fl" for="bb-notes">Defects / notes</label><textarea class="fi" id="bb-notes" rows="2" maxlength="300">' + esc(b.Notes || '') + '</textarea></div></div>' +
    '<div class="ds"><div class="dt">Use in the shop</div><div class="f2">' + sel('Device use', 'bb-use', BB_USE, b.UseStatus || BB_USE[0]) + '<div id="bb-userw">' + fg('Used by / assigned to', 'bb-user', 'autocomplete="off" placeholder="e.g. Ravi, Accounts"', b.AssignedTo) + '</div></div>' +
    '<div class="hint">Mark a device you keep for the shop\'s own use instead of selling it. It then stays out of the unsold 30+ days alert.</div></div>' +
    '<div class="ds"><div class="dt">Check warranty and specs</div>' + lookupBtns('', '', '', true) + '</div>' +
    '<div class="ds"><div class="dt">Money</div><div class="f2">' + fg('Price paid (Rs.) - enter 0 if not paid yet', 'bb-paid', 'type="number" inputmode="decimal" min="0"', b.PricePaid) + sel('Paid by', 'bb-pay', BB_PAY, b.PayMode || 'Cash') + '</div>' +
    fg('Asking price to sell (Rs.)', 'bb-ask', 'type="number" inputmode="decimal" min="0"', b.AskingPrice) + '</div>' +
    '<button class="go" data-act="saveBuy" data-id="' + esc(id || '') + '">Save</button><button class="no" data-act="close">Cancel</button>');
  bbCatShow(); bbUseShow();
}
function bbUseShow() { if ($('bb-userw')) $('bb-userw').hidden = v$('bb-use') === BB_USE[0]; }
function bbCatShow() { var c = v$('bb-cat'), lap = c === 'Laptop' || c === 'Desktop'; ['bb-lapw1', 'bb-lapw2'].forEach(function (i) { if ($(i)) $(i).hidden = !lap; }); }
function saveBuy(btn, id) {
  if (!v$('bb-sname')) return fieldErr('bb-sname', 'Seller name is required');
  var ph = readPhone('bb-sph', true); if (ph.err) return fieldErr('bb-sph', ph.err);
  if (!v$('bb-model')) return fieldErr('bb-model', 'Model number is required');
  var cat = v$('bb-cat'), sn = normSerial(v$('bb-serial'), cat === 'Mobile' ? 'IMEI' : 'Serial'); if (sn.err) return fieldErr('bb-serial', sn.err);
  var paid = v$('bb-paid'); if (paid === '' || !(Number(paid) >= 0)) return fieldErr('bb-paid', 'Enter the price paid (0 if not paid yet)');
  var lap = cat === 'Laptop' || cat === 'Desktop';
  var data = { Date: v$('bb-date'), Store: v$('bb-store'), Category: cat, SellerName: normName(v$('bb-sname')), SellerPhone: ph.v, SellerIDType: v$('bb-idt'), SellerIDNo: v$('bb-idn'),
    Brand: v$('bb-brand'), Model: v$('bb-model'), IDType: cat === 'Mobile' ? 'IMEI' : 'Serial', Serial: sn.v, Processor: v$('bb-cpu'), RAM: v$('bb-ram'), Storage: v$('bb-sto'),
    Screen: lap ? v$('bb-scr') : '', Graphics: lap ? v$('bb-gpu') : '', OS: lap ? v$('bb-os') : '', Condition: v$('bb-cond'), Accessories: v$('bb-acc'), Notes: v$('bb-notes'),
    PricePaid: paid, PayMode: v$('bb-pay'), AskingPrice: v$('bb-ask'),
    UseStatus: v$('bb-use') === BB_USE[0] ? '' : v$('bb-use'), AssignedTo: v$('bb-use') === BB_USE[0] ? '' : normName(v$('bb-user')) };
  if (data.UseStatus === 'Assigned' && !data.AssignedTo) return fieldErr('bb-user', 'Enter who the device is assigned to');
  remStore(data.Store);
  busy(btn, id ? updRec('buybacks', id, data) : addRec('buybacks', data)).then(function (rec) { replaceLocal('buybacks', rec); renderAll(); openBuy(rec.BuyBackID); toast((id ? 'Updated ' : 'Saved ') + rec.BuyBackID); }).catch(explain);
}

// ----- detail -----
function openBuy(id) {
  var b = byId(buybacks, 'BuyBackID', id); if (!b) return;
  var sd = b.Status === 'Sold', pf = bbProfit(b), write = can('write');
  openModal('<div class="mh"><div class="mt">' + esc(id) + '</div><span class="badge b-' + (sd ? 'Delivered' : 'Progress') + '">' + (sd ? 'Sold' : 'In stock') + '</span></div>' +
    sec('Device', kv('Type', b.Category) + kv('Store', b.Store) + kv('Brand', b.Brand) + kv('Model no.', b.Model, 'mono') + kv(b.IDType === 'IMEI' ? 'IMEI' : 'Serial no.', b.Serial, 'mono') + kv('Condition', b.Condition) +
      (bbUseTxt(b) ? kv('Shop use', bbUseTxt(b), '', true) : '') + (b.Accessories ? kv('Accessories', b.Accessories, '', true) : '') + (b.Notes ? kv('Defects / notes', b.Notes, '', true) : '')) +
    sec('Specifications', kv('Processor', b.Processor) + kv('RAM', b.RAM) + kv('Storage', b.Storage) + (b.Screen ? kv('Screen', b.Screen) : '') + (b.Graphics ? kv('Graphics', b.Graphics) : '') + (b.OS ? kv('OS', b.OS) : '')) +
    sec('Bought from', kv('Seller', b.SellerName) + kv('Mobile', fmtPhone(b.SellerPhone), 'mono') + kv('ID proof', b.SellerIDType) + kv('ID number', b.SellerIDNo, 'mono') + kv('Bought on', b.Date, 'mono')) +
    sec('Money', kv('Price paid', bbPaidTxt(b), 'mono') + kv('Paid by', b.PayMode) + kv('Asking price', money(b.AskingPrice), 'mono') +
      (sd ? kv('Sold on', b.SoldDate, 'mono') + kv('Sold to', b.BuyerName) + (b.BuyerPhone ? kv('Buyer mobile', fmtPhone(b.BuyerPhone), 'mono') : '') + kv('Selling price', money(b.SalePrice), 'mono') + kv('Warranty given', b.SaleWarranty || 'None') +
        (can('owner') && pf !== '' ? kv(pf < 0 ? 'Loss' : 'Profit', money(Math.abs(pf)), 'mono') : '') : '')) +
    lookupBtns(b.Brand + ' ' + b.Model, b.Model, b.Serial) +
    '<div class="ab"><button class="as" data-act="bbCfg" data-id="' + esc(id) + '">' + ic('download') + ' Configuration A4</button>' + (telHref(b.SellerPhone) ? '<a class="ag" data-act="noop" href="' + esc(telHref(b.SellerPhone)) + '">' + ic('phone') + ' Call seller</a>' : '') +
    (write && !sd ? '<button class="ap" data-act="sellBuy" data-id="' + esc(id) + '">Mark sold</button>' : '') +
    (write && sd ? '<button class="as" data-act="undoSell" data-id="' + esc(id) + '">Undo sale</button>' : '') +
    (write ? '<button class="as" data-act="editBuy" data-id="' + esc(id) + '">Edit</button>' : '') +
    (can('del') ? '<button class="ad" data-act="del" data-type="buybacks" data-id="' + esc(id) + '">Delete</button>' : '') + '</div><button class="no" data-act="close">Close</button>');
}

// ----- sell -----
function openSell(id) {
  var b = byId(buybacks, 'BuyBackID', id); if (!b) return;
  openModal('<div class="mh"><div class="mt">Sell ' + esc(bbTitle(b)) + '</div></div>' +
    '<div class="hint">' + esc(id) + ' &middot; bought for ' + esc(bbPaidTxt(b)) + '</div>' +
    '<div class="f2">' + fg('Sold on', 'sl-date', 'type="date" max="' + toISO(td()) + '"', toISO(td())) + fg('Selling price (Rs.)', 'sl-price', 'type="number" inputmode="decimal" min="0"', b.AskingPrice) + '</div>' +
    fg('Buyer name', 'sl-name', 'autocomplete="off"') + phoneBox('Buyer mobile (optional)', 'sl-ph', '') + sel('Warranty given', 'sl-warr', BB_WARR, BB_WARR[0]) +
    '<button class="go" data-act="saveSell" data-id="' + esc(id) + '">Save sale</button><button class="no" data-act="close">Cancel</button>');
}
function saveSell(btn, id) {
  if (!v$('sl-name')) return fieldErr('sl-name', 'Buyer name is required');
  var p = v$('sl-price'); if (p === '' || !(Number(p) > 0)) return fieldErr('sl-price', 'Enter the selling price');
  var ph = readPhone('sl-ph', false); if (ph.err) return fieldErr('sl-ph', ph.err);
  if (!v$('sl-date') || v$('sl-date') > toISO(td())) return fieldErr('sl-date', 'Choose a date that is not in the future');
  var data = { Status: 'Sold', SoldDate: v$('sl-date'), BuyerName: normName(v$('sl-name')), BuyerPhone: ph.v, SalePrice: p, SaleWarranty: v$('sl-warr'), UseStatus: '', AssignedTo: '' };
  busy(btn, updRec('buybacks', id, data)).then(function (rec) { replaceLocal('buybacks', rec); renderAll(); openBuy(id); toast(id + ' sold'); }).catch(explain);
}
function undoSell(id) {
  if (!confirm('Undo the sale of ' + id + '? It goes back to stock.')) return;
  updRec('buybacks', id, { Status: 'In Stock', SoldDate: '', BuyerName: '', BuyerPhone: '', SalePrice: '', SaleWarranty: '' }).then(function (rec) { replaceLocal('buybacks', rec); renderAll(); openBuy(id); toast(id + ' back in stock'); }).catch(explain);
}

/* ----- warranty and spec lookups (official sites; opened in a new tab, the serial is copied first) ----- */
var LK = { apple: 'https://checkcoverage.apple.com/', lenovoW: 'https://pcsupport.lenovo.com/in/en/warranty-lookup', psref: 'https://psref.lenovo.com/Search?kw=' };
function isApple(t) { return /apple|iphone|ipad|macbook|imac/i.test(t || ''); }
function isLenovo(t) { return /lenovo|thinkpad|thinkbook|ideapad|legion|yoga|\bloq\b/i.test(t || ''); }
/* Buttons for the brand of the device. all=true (the buy form) shows every button and reads the form fields when tapped. */
function lookupBtns(title, model, serial, all) {
  var a = all || isApple(title), l = all || isLenovo(title); if (!a && !l) return '';
  var d = all ? '' : ' data-serial="' + esc(serial || '') + '" data-model="' + esc(model || '') + '"';
  return '<div class="ab lk">' + (a ? '<button type="button" class="as" data-act="lkApple"' + d + '>Apple warranty check</button>' : '') +
    (l ? '<button type="button" class="as" data-act="lkLenovo"' + d + '>Lenovo warranty</button><button type="button" class="as" data-act="lkPsref"' + d + '>Lenovo specs (PSREF)</button>' : '') + '</div>' +
    '<div class="hint">Opens the official website. The serial number is copied, just paste it there (the sites ask for their own security check, so this cannot be filled automatically).</div>';
}
function lookupGo(kind, d) {
  var serial = d.serial !== undefined ? d.serial : v$('bb-serial'), model = d.model !== undefined ? d.model : v$('bb-model');
  if (kind !== 'psref' && serial) { try { navigator.clipboard.writeText(serial); toast('Serial ' + serial + ' copied'); } catch (e) {} }
  var url = kind === 'apple' ? LK.apple : kind === 'lenovo' ? LK.lenovoW : LK.psref + encodeURIComponent(model || '');
  try { window.open(url, '_blank', 'noopener'); } catch (e) {}
}

/* ----- A4 print: stock list and one-device configuration sheet ----- */
function bbPrintList() {
  var L = ordered(bbShown.slice(), 'Date', 'BuyBackID'), own = can('owner');
  if (!L.length) return toast('Nothing to print in this list');
  var st = storeFilter !== 'All' ? storeFilter : '', heads = ['No', 'Bought', 'Device', 'Serial', 'Specification', 'Cond.', 'Status', 'Use / assigned', own ? 'Paid' : '', 'Asking'].filter(Boolean);
  var rows = L.map(function (b) { var r = [H('<b>' + esc(b.BuyBackID) + '</b>'), b.Date, bbTitle(b), b.Serial, bbSpecs(b), b.Condition, b.Status === 'Sold' ? 'Sold' : 'In stock', bbUseTxt(b)];
    if (own) r.push(bbPaidTxt(b)); r.push(b.AskingPrice !== '' && b.AskingPrice != null ? money(b.AskingPrice) : ''); return r; });
  var stock = L.filter(function (b) { return b.Status !== 'Sold'; }), sold = L.filter(function (b) { return b.Status === 'Sold'; }), prof = bbSum(sold, bbProfit);
  var left = [['Devices in this list', String(L.length)], ['In stock', String(stock.length)], ['Sold', String(sold.length)]];
  var right = [['Asking value of stock', money(bbSum(stock, function (b) { return b.AskingPrice; }))], ['Sold for', money(bbSum(sold, function (b) { return b.SalePrice; }))]];
  if (own) { right.unshift(['Money in stock', money(bbSum(stock, function (b) { return b.PricePaid; }))]); right.push([prof < 0 ? 'Loss on sold' : 'Profit on sold', money(Math.abs(prof))]); }
  printHTML(gDoc({ title: 'Second-hand Stock Report', no: td(), store: st, variant: 'light', copies: ['Office Copy'],
    meta: [['Date', td()], ['Store', st || 'All stores'], ['List', bFilter + (monF.buybacks ? ' (' + monF.buybacks + ')' : '')], ['Devices', String(L.length)]],
    body: gr(gk('Summary', left), gk('', right)) + gtab(heads, rows, null, 'sm') }));
  toast('In the print box choose "Save as PDF" to download it');
}
function bbPrintConfig(id) {
  var b = byId(buybacks, 'BuyBackID', id); if (!b) return;
  var spec = [['Type', b.Category], ['Brand', b.Brand], ['Model no.', b.Model], [b.IDType === 'IMEI' ? 'IMEI' : 'Serial no.', b.Serial], ['Processor', b.Processor], ['RAM', b.RAM], ['Storage', b.Storage], ['Screen', b.Screen], ['Graphics', b.Graphics], ['Operating system', b.OS], ['Condition', b.Condition], ['Accessories', b.Accessories]].filter(function (p) { return p[1]; });
  var half = Math.ceil(spec.length / 2);
  printHTML(gDoc({ title: 'Device Configuration', no: b.BuyBackID, store: b.Store, variant: 'light', copies: ['Customer Copy'],
    meta: [['Ref. no.', b.BuyBackID], ['Date', td()], ['Device', bbTitle(b)]],
    body: gr(gk('Specification', spec.slice(0, half)), gk('', spec.slice(half))) +
      (b.Notes ? gtx(b.Notes, 'Defects / notes') : '') +
      (b.Status !== 'Sold' && b.AskingPrice !== '' && Number(b.AskingPrice) > 0 ? gr(gk('Price', [['Price', money(b.AskingPrice)]]), gk('', [])) : '') +
      (bbUseTxt(b) ? gr(gk('Shop use', [['Status', bbUseTxt(b)]]), gk('', [])) : '') }));
}
