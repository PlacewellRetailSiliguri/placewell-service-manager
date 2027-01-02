// Brand support, warranty check and the Support page
'use strict';
/* ---------- Brand support: official warranty pages, toll-free numbers and Siliguri service centres ----------
   Warranty pages and toll-free numbers are taken from each brand's own website (checked 28 Dec 2026).
   Siliguri centres come from third-party business listings: always phone the centre before sending a customer. */
var SUPPORT = [
  { k: 'apple', cats: 'mobile,laptop', bg: '#8e8e93', fg: '#fff', n: 'Apple', m: /apple|iphone|ipad|macbook/i, w: 'https://checkcoverage.apple.com/', id: 'Serial number or IMEI', toll: '000800 040 1966', email: 'india_support@apple.com' },
  { k: 'samsung', cats: 'mobile,laptop', bg: '#1428a0', fg: '#fff', n: 'Samsung', m: /samsung|galaxy/i, w: 'https://www.samsung.com/in/mypage/myproducts/', id: 'Serial number or IMEI (needs a free Samsung login)', toll: '1800 5 7267864', toll2: '1800 40 7267864', email: 'support.india@samsung.com' },
  { k: 'hp', cats: 'laptop,printer', bg: '#0096d6', fg: '#fff', n: 'HP', m: /^hp\b|hewlett/i, w: 'https://support.hp.com/us-en/checkwarranty', id: 'Serial number (choose India on the page)', toll: '1800 258 7170' },
  { k: 'lenovo', cats: 'laptop,mobile', bg: '#e2231a', fg: '#fff', n: 'Lenovo', m: /lenovo/i, w: 'https://pcsupport.lenovo.com/in/en/warranty-lookup', id: 'Serial number', toll: '1800 419 7555' },
  { k: 'dell', cats: 'laptop', bg: '#007db8', fg: '#fff', n: 'Dell', m: /dell/i, w: 'https://www.dell.com/support/home/', id: 'Service Tag (7 characters)', toll: '1800 425 0088' },
  { k: 'acer', cats: 'laptop', bg: '#83b81a', fg: '#101010', n: 'Acer', m: /acer/i, w: 'https://www.acer.com/in-en/support/warranty/wst', id: 'Serial number or SNID', toll: '1860 120 2019', email: 'ail.easycare@acer.com' },
  { k: 'asus', cats: 'laptop', bg: '#00539b', fg: '#fff', n: 'ASUS', m: /asus/i, w: 'https://www.asus.com/in/support/warranty-status-inquiry', id: 'Serial number', toll: '1800 209 0365' },
  { k: 'vivo', cats: 'mobile', bg: '#415fff', fg: '#fff', n: 'vivo', m: /vivo|iqoo/i, w: 'https://www.vivo.com/in/support/imei-check', id: 'IMEI (dial *#06#)', toll: '1800 208 3388' },
  { k: 'oppo', cats: 'mobile', bg: '#1d8a4d', fg: '#fff', n: 'OPPO', m: /oppo/i, w: 'https://support.oppo.com/in/check/', id: 'IMEI 1 (dial *#06#)', toll: '1800 103 2777', email: 'support.in@oppo.com' },
  { k: 'realme', cats: 'mobile', bg: '#f7c600', fg: '#101010', n: 'realme', m: /realme/i, w: 'https://www.realme.com/in/support/phonecheck', id: 'IMEI (dial *#06#)', toll: '1800 102 2777', email: 'service@realme.com' },
  { k: 'oneplus', cats: 'mobile', bg: '#f5010c', fg: '#fff', n: 'OnePlus', m: /oneplus/i, w: 'https://service.oneplus.com/in/check', id: 'IMEI 1 (dial *#06#)', toll: '1800 102 8411', email: 'onepluscare@oneplus.com' },
  { k: 'motorola', cats: 'mobile', bg: '#5c92fa', fg: '#101010', n: 'Motorola', m: /motorola|moto\b/i, w: 'https://en-in.support.motorola.com/app/warranty/check', id: 'IMEI (dial *#06#)', toll: '1800 419 6686' },
  { k: 'msi', cats: 'laptop', bg: '#d4002a', fg: '#fff', n: 'MSI', m: /\bmsi\b/i, w: 'https://in.msi.com/support/nb', id: 'Serial number (warranty status and RMA status are on the page)', toll: '1800 120 6080', email: 'indiaservicenb@msi.com' },
  { k: 'canon', cats: 'printer,cam', bg: '#cc0000', fg: '#fff', n: 'Canon', m: /canon/i, w: 'https://in.canon/en/business/faq', id: 'Serial number and the purchase invoice (Canon confirms from its serial tracking or the invoice date)', toll: '1800 208 3366', toll2: '1860 180 3366', email: 'customersupport@canon.co.in', loc: 'https://cloud.connect.canon.co.in/servicenetwork' },
  { k: 'sony', cats: 'cam,audio', bg: '#2b2b2b', fg: '#fff', n: 'Sony / PlayStation', m: /sony|playstation|ps5|dualsense/i, w: 'https://www.sony.co.in/electronics/support/articles/00244607', id: 'Serial number and the purchase invoice (PlayStation warranty is 1 year)', toll: '080 6500 6500', email: 'sonyindia.care@ap.sony.com', loc: 'https://www.sony.co.in/electronics/support/articles/00244607' },
  { k: 'jbl', cats: 'audio', bg: '#ff6a00', fg: '#101010', n: 'JBL', m: /jbl|harman/i, w: 'https://support.jbl.com/in/en/product-registration', id: 'Purchase invoice date (JBL warranty is counted from the invoice; no serial lookup)', toll: '1800 102 0525', loc: 'https://support.jbl.com/in/en/service-center-locator' },
  { k: 'boat', cats: 'audio', bg: '#e11b22', fg: '#fff', n: 'boAt', m: /\bboat\b/i, w: 'https://support.boat-lifestyle.com', id: 'Invoice and registered mobile. Use "Claim your warranty" or "Track your Warranty Ticket" on the page', toll: '+91 22 4946 1882', email: 'info@imaginemarketingindia.com' },
  { k: 'philips', cats: 'audio', bg: '#0b5ed7', fg: '#fff', n: 'Philips', m: /philips/i, w: 'https://www.philips.co.in/c-w/support-home/warranty/warranty-bl', id: 'Purchase invoice and model number (12 months, PC monitors and accessories 36 months)', toll: '1800 102 2929', toll2: '1800 572 1800', email: 'philipshomeliving.shopsupport.india@versuni.com', loc: 'https://www.philips.co.in/c-w/service-locator.html' },
  { k: 'tplink', cats: 'net,cctv', bg: '#4acbd6', fg: '#0b2b30', n: 'TP-Link', m: /tp[\s-]?link|tapo|archer|omada|vigi/i, w: 'https://www.tp-link.com/in/support/', id: 'Model number, serial number (label under the device) and the purchase invoice. Warranty and replacement line: 77700 13083, rma.in@tp-link.com', toll: '1800 209 4168', email: 'support.in@tp-link.com', loc: 'https://www.tp-link.com/in/support/replacement-warranty/' },
  { k: 'zebronics', cats: 'audio,cctv,acc', bg: '#1c1c1c', fg: '#ffcc00', n: 'Zebronics', m: /zebronics|zeb[\s-]?eye|zebster/i, w: 'https://support.zebronics.com/', id: 'Serial number and the purchase invoice (use "Register Warranty" / support on the page)', toll: '1800 121 1997', toll2: '044 4000 0004', email: 'support@zebronics.com', loc: 'https://zebronics.com/pages/service-centres' },
  { k: 'cpplus', cats: 'cctv', bg: '#0a3d91', fg: '#fff', n: 'CP Plus', m: /cp\s?plus/i, w: 'https://adityagroup.com/dedicated-servic-and-support', id: 'Serial number and the purchase invoice (warranty terms on cpplusworld.com)', toll: '1800 102 6526', email: 'support@cpplusworld.com' }
];
// Siliguri centres (third-party listings; confirm by phone). items = what they handle
var SILIGURI_CENTRES = [
  { b: 'acer', name: 'Acer Authorised Service Centre', addr: '83 Bidhan Road, Paul Building Complex, 1st floor, Siliguri 734001', phone: '', email: '', items: 'Acer laptops' },
  { b: 'lenovo', name: 'Computek (Lenovo)', addr: 'Kiran Niwas, 2nd floor, 37/33 Sisir Bhadury Sarani, Khudirampally, Siliguri', phone: '0353 2520054', email: 'support@lenovo.com', items: 'Lenovo laptops' },
  { b: 'lenovo', name: 'Technico (Lenovo / Motorola mobile)', addr: 'Shop 25, top floor, International Market, Sevoke Road, Siliguri 734001', phone: '+91 74785 68110', email: '', items: 'Lenovo and Motorola mobiles' },
  { b: 'motorola', name: 'Technico (Lenovo / Motorola mobile)', addr: 'Shop 25, top floor, International Market, Sevoke Road, Siliguri 734001', phone: '+91 74785 68110', email: '', items: 'Lenovo and Motorola mobiles' },
  { b: 'hp', name: 'Ensure Support Services (HP)', addr: 'Shop 15, 1st floor, Kapil Centre, Sevoke Road (opp. ICICI Bank), Siliguri 734401', phone: '0353 2541002 / 0353 2541004', email: '', items: 'HP laptops and printers' },
  { b: '*', name: 'Lapcare Authorised Service Centre (M/s IT Service World)', addr: 'Aadya Villa, Jaitin Das Sarani, Rajib More, Siliguri 734001', phone: '+91 80441 34924', email: 'itserviceworld@yahoo.com', items: 'Laptop accessories: adapters, batteries, keyboards, bags' }
];
function brandSupport(brand) { var b = String(brand || ''); for (var i = 0; i < SUPPORT.length; i++) if (SUPPORT[i].m.test(b)) return SUPPORT[i]; return null; }
function mapsLink(q) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q); }
function telDigits(n) { return String(n).replace(/[^\d+]/g, ''); }
function warrantyCheck(brand, serial) {
  var b = brandSupport(brand);
  if (!b) return openSupport('', 'Choose the brand to open its warranty page');
  var sn = String(serial || '').trim(), note = '';
  if (sn && sn !== 'N/A') { try { navigator.clipboard.writeText(sn); note = ' Serial copied: paste it on the page.'; } catch (e) {} }
  window.open(b.w, '_blank', 'noopener');
  toast(b.n + ' warranty page opened.' + note);
}
function supportCard(b) {
  var cs = SILIGURI_CENTRES.filter(function (c) { return c.b === b.k; });
  return '<div class="sup"><div class="supt"><b>' + esc(b.n) + '</b><small>Needs: ' + esc(b.id) + '</small></div><div class="ab">' +
    '<a class="tb as" href="' + esc(b.w) + '" target="_blank" rel="noopener">Check warranty</a>' +
    '<a class="ag bt" href="tel:' + esc(telDigits(b.toll)) + '"><small>' + ic('phone') + ' Toll-free</small><b>' + esc(b.toll) + '</b></a>' +
    (b.toll2 ? '<a class="ag bt" href="tel:' + esc(telDigits(b.toll2)) + '"><small>Toll-free 2</small><b>' + esc(b.toll2) + '</b></a>' : '') +
    (b.email ? '<a class="tb as" href="mailto:' + esc(b.email) + '">Email</a>' : '') +
    '<a class="tb as" href="' + esc(mapsLink(b.n + ' authorised service centre Siliguri')) + '" target="_blank" rel="noopener">Find centre in Siliguri</a></div>' +
    (cs.length ? '<div class="supc">' + cs.map(function (c) { return '<div><b>' + esc(c.name) + '</b><span>' + esc(c.addr) + '</span>' + (c.items ? '<span>Handles: ' + esc(c.items) + '</span>' : '') +
      '<span>' + (c.phone ? 'Phone: <a href="tel:' + esc(telDigits(c.phone.split('/')[0])) + '">' + esc(c.phone) + '</a>' : 'Phone: not listed') + (c.email ? ' &middot; <a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>' : '') + '</span></div>'; }).join('') + '</div>' : '') + '</div>';
}
function openSupport(brandKey, msg) {
  var sel = SUPPORT.filter(function (b) { return !brandKey || b.k === brandKey; });
  var acc = SILIGURI_CENTRES.filter(function (c) { return c.b === '*'; });
  openModal('<div class="mh"><div class="mt">Brand support &amp; Siliguri centres</div></div>' +
    (msg ? '<p style="color:var(--amber);font-weight:600;margin-bottom:8px">' + esc(msg) + '</p>' : '') +
    '<div class="fg"><label class="fl" for="sup-brand">Brand</label><select class="fi" id="sup-brand" data-supsel="1"><option value="">All brands</option>' + SUPPORT.map(function (b) { return '<option value="' + b.k + '"' + (b.k === brandKey ? ' selected' : '') + '>' + esc(b.n) + '</option>'; }).join('') + '</select></div>' +
    sel.map(supportCard).join('') +
    (!brandKey ? '<div class="sup"><div class="supt"><b>Laptop accessories (all brands)</b><small>Adapters, batteries, keyboards, bags</small></div><div class="supc">' + acc.map(function (c) { return '<div><b>' + esc(c.name) + '</b><span>' + esc(c.addr) + '</span><span>Phone: <a href="tel:' + esc(telDigits(c.phone)) + '">' + esc(c.phone) + '</a> &middot; <a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a></span></div>'; }).join('') + '</div></div>' : '') +
    '<p class="mnote">Warranty pages and toll-free numbers come from each brand\u2019s official website (checked 28 Dec 2026). Siliguri centres come from third-party business listings, so phone the centre first. The warranty result on the brand page is the final word.</p>' +
    '<button class="no" data-act="close">Close</button>');
}
function currentPicked(p) { var b = $(p + '-brandsel') ? picked(p + '-brand') : ''; return b; }

/* ---------- Support page: warranty check, brand support and Siliguri centres (office use) ---------- */
var supCat = 'all', supQ = '';
var SUP_CATS = [['all', 'All brands'], ['mobile', 'Mobiles'], ['laptop', 'Laptops & PCs'], ['printer', 'Printers'], ['audio', 'Speakers & Headphones'], ['cctv', 'CCTV'], ['net', 'Routers & Wi-Fi'], ['cam', 'Cameras & Gaming'], ['acc', 'Accessories']];
function centreCats(c) { if (c.b === '*') return ['acc']; var b = SUPPORT.filter(function (x) { return x.k === c.b; })[0]; return b ? b.cats.split(',') : []; }
var CAT_NAME = { mobile: 'Mobile', laptop: 'Laptop', printer: 'Printer', audio: 'Audio', cctv: 'CCTV', net: 'Router', cam: 'Camera / Gaming', acc: 'Accessories' };
/* Phone row: a Call button on phones and a Copy button on desktop (CSS shows one of them) */
function phoneRow(label, num) {
  var d = esc(telDigits(num.split('/')[0]));
  return '<div class="sp-ph"><div class="sp-phn"><small>' + esc(label) + '</small><b>' + esc(num) + '</b></div>' +
    '<a class="sp-btn sp-call" href="tel:' + d + '">' + ic('phone') + ' Call</a>' +
    '<button type="button" class="sp-btn sp-copy" data-act="supCopy" data-v="' + esc(num) + '">' + ic('clipboard') + ' Copy</button></div>';
}
function spIcon(href, icon, label, blank) { return '<a class="sp-ic" href="' + esc(href) + '"' + (blank ? ' target="_blank" rel="noopener"' : '') + '>' + ic(icon) + '<span>' + esc(label) + '</span></a>'; }
function supBrandCard(b) {
  var tags = b.cats.split(',').map(function (c) { return '<span class="tag">' + (CAT_NAME[c] || c) + '</span>'; }).join('');
  return '<div class="bc sp-card"><div class="bch"><span class="sp-badge" style="background:' + esc(b.bg) + ';color:' + esc(b.fg) + '">' + esc(b.n.charAt(0).toUpperCase()) + '</span><div class="sp-h"><b>' + esc(b.n) + '</b><div>' + tags + '</div></div></div>' +
    '<div class="bnote sp-need"><span>' + ic('shield') + '</span>Needs: ' + esc(b.id) + '</div>' +
    phoneRow('Toll-free', b.toll) + (b.toll2 ? phoneRow('Toll-free 2', b.toll2) : '') +
    '<button class="ap sp-main" data-act="supWarr" data-k="' + b.k + '">' + ic('shield') + ' Check warranty</button>' +
    '<div class="sp-row">' + (b.email ? spIcon('mailto:' + b.email, 'mail', 'Email') : '') + spIcon(mapsLink(b.n + ' authorised service centre Siliguri'), 'pin', 'Centre near me', 1) + (b.loc ? spIcon(b.loc, 'list', 'Centre list', 1) : '') + '</div></div>';
}
function supCentreCard(c) {
  return '<div class="bc sp-card"><div class="bch"><span class="sp-badge sp-pin">' + ic('pin') + '</span><div class="sp-h"><b>' + esc(c.name) + '</b><div><span class="tag">Confirm by phone</span></div></div></div>' +
    '<div class="bnote">' + esc(c.addr) + '</div>' + (c.items ? '<div class="bnote"><b>Handles:</b> ' + esc(c.items) + '</div>' : '') +
    (c.phone ? phoneRow('Phone', c.phone) : '<div class="bnote sp-nophone">Phone not listed</div>') +
    '<div class="sp-row">' + (c.email ? spIcon('mailto:' + c.email, 'mail', 'Email') : '') + spIcon(mapsLink(c.name + ' ' + c.addr), 'pin', 'Directions', 1) + '</div></div>';
}
function renderSupport() {
  var host = $('supPage'); if (!host) return;
  var keepQ = $('sup-q') ? $('sup-q').value : supQ, keepB = $('sup-qb') ? $('sup-qb').value : '', keepS = $('sup-qs') ? $('sup-qs').value : '';
  supQ = keepQ;
  var inCat = function (list) { return supCat === 'all' || list.indexOf(supCat) >= 0; };
  var q = supQ.trim().toLowerCase();
  var brands = SUPPORT.filter(function (b) { return inCat(b.cats.split(',')) && (!q || b.n.toLowerCase().indexOf(q) >= 0); });
  var centres = SILIGURI_CENTRES.filter(function (c) { return inCat(centreCats(c)) && (!q || (c.name + ' ' + c.addr + ' ' + c.items).toLowerCase().indexOf(q) >= 0); });
  var seen = {}; centres = centres.filter(function (c) { var k = c.name + c.addr; if (seen[k]) return false; seen[k] = 1; return true; });
  var qb = SUPPORT.map(function (b) { return '<option value="' + b.k + '"' + (b.k === keepB ? ' selected' : '') + '>' + esc(b.n) + '</option>'; }).join('');
  var cur = SUPPORT.filter(function (b) { return b.k === (keepB || SUPPORT[0].k); })[0];
  host.innerHTML = '<div class="sh"><div class="st">Support &amp; Warranty</div></div>' +
    '<section class="card wq"><div class="ct">Quick warranty check</div><div class="wqr"><div class="fg"><label class="fl" for="sup-qb">Brand</label><select class="fi" id="sup-qb">' + qb + '</select></div>' +
    '<div class="fg"><label class="fl" for="sup-qs">Serial no. / IMEI</label><input class="fi" id="sup-qs" autocapitalize="characters" autocomplete="off" value="' + esc(keepS) + '"></div>' +
    '<button class="go wqb" data-act="supQuick">Check warranty</button></div><div class="bnote" id="sup-hint">Needs: ' + esc(cur.id) + '. The number is copied for you, so just paste it on the brand page that opens.</div></section>' +
    '<div class="sb" style="margin:6px 0 10px"><span data-ic="search"></span><input id="sup-q" type="search" placeholder="Search brand or centre" enterkeyhint="search" value="' + esc(supQ) + '"></div>' +
    '<div class="tabs">' + SUP_CATS.map(function (c) { return '<button class="tab' + (c[0] === supCat ? ' on' : '') + '" data-act="supCat" data-val="' + c[0] + '" aria-pressed="' + (c[0] === supCat) + '">' + c[1] + '</button>'; }).join('') + '</div>' +
    (brands.length ? '<div class="bgrid">' + brands.map(supBrandCard).join('') + '</div>' : '') +
    '<div class="ct" style="margin:18px 0 8px">Siliguri service centres</div>' +
    (centres.length ? '<div class="bgrid">' + centres.map(supCentreCard).join('') + '</div>' : '<div class="empty"><b>No listed centre</b><span>Use "Find centre" on the brand card to search Google Maps.</span></div>') +
    '<p class="mnote">Warranty pages and toll-free numbers are from each brand\u2019s official website (checked 28 Dec 2026). Siliguri centres come from third-party listings: phone before sending a customer. Add official brand logos as assets/brands/&lt;brand&gt;.png to replace the coloured badges.</p>';
  hydrateIcons(host);
}
function openVendor(id) {
  var v = byId(vendors, 'VendorJobID', id); if (!v) return;
  openModal('<div class="mh"><div class="mt" style="color:var(--purple)">' + esc(v.VendorJobID) + '</div><span class="badge b-' + vStatusKey(v) + '">' + esc(v.Status) + '</span></div>' +
    sec('Job', kv('Customer', v.Customer) + kv('Product', v.Product) + kv('Vendor', v.VendorName) + kv('Vendor phone', v.VendorContact, 'mono') + kv('Vendor address', v.VendorAddress) + kv('Linked job', v.JobNo, 'mono') + kv('Sent', v.SentDate, 'mono') + kv('Expected back', v.ExpectedReturn, 'mono') + kv('Actual return', v.ActualReturn, 'mono') + kv('Vendor fee', money(v.VendorCharge), 'mono') + kv('Work done', v.WorkDone, '', true) + kv('Reason for charge', v.ChargeReason, '', true)) +
    (can('write') ? '<div class="ab"><button class="as" data-act="editVendor" data-id="' + esc(id) + '">Edit details / reason / status</button>' + (v.Status === 'At Vendor' ? '<button class="ap" data-act="vBack" data-id="' + esc(id) + '">Received back</button>' : '') + (v.Status !== 'Delivered' ? '<button class="ag" data-act="vDone" data-id="' + esc(id) + '">Delivered to customer</button>' : '') + (can('del') ? '<button class="ad" data-act="del" data-type="vendors" data-id="' + esc(id) + '">Delete</button>' : '') + '</div>' : '') +
    '<div class="ds" style="margin-top:16px"><div class="dt">Print documents</div>' + pItem('pVDispatch', id, 'Dispatch slip', 'Material sent to vendor') + pItem('pVReceipt', id, 'Return receipt', 'Material received back') + pItem('pVPay', id, 'Vendor payment memo', 'Reasons, product details and fee to pay') + '</div><button class="no" data-act="close">Close</button>');
}
function openEditVendor(id) {
  var v = byId(vendors, 'VendorJobID', id); if (!v) return;
  var st = ['At Vendor', 'Received Back', 'Delivered'].map(function (x) { return '<option' + (x === v.Status ? ' selected' : '') + '>' + x + '</option>'; }).join('');
  openModal('<div class="mh"><div class="mt" style="color:var(--purple)">Edit ' + esc(id) + '</div></div>' +
    (BACKEND_V127 ? '<div class="fg"><label class="fl" for="x-job">Linked service job</label><select class="fi" id="x-job">' + jobOptions(v.JobNo) + '</select><div class="hint">Changing the job fills any empty product fields from it.</div></div>' +
    fg('Customer', 'x-cust', '', v.Customer) + '<div class="f2">' + fg('Product', 'x-prod', '', v.Product) + fg('Brand / model', 'x-brand', '', v.Brand) + '</div>' +
    fg('Serial no. / IMEI', 'x-serial', 'autocapitalize="characters" maxlength="25"', v.Serial) + fg('Problem', 'x-prob', '', v.Problem) +
    '<div class="f2">' + fg('Vendor', 'x-vendor', 'list="vnames"', v.VendorName) + fg('Vendor phone', 'x-vph', 'type="tel" inputmode="numeric" maxlength="16"', v.VendorContact) + '</div>' + dl('vnames', vendorNames()) : '<div class="f2">' + fg('Vendor phone', 'x-vph', 'type="tel" inputmode="numeric" maxlength="16"', v.VendorContact) + '</div>') +
    fg('Vendor address', 'x-vaddr', 'maxlength="200"', v.VendorAddress) +
    '<div class="f2">' + (BACKEND_V127 ? fg('Sent on', 'x-sent', 'type="date"', toISO(v.SentDate)) : '') + fg('Expected back', 'x-exp', 'type="date"', toISO(v.ExpectedReturn)) + '</div>' +
    fg(BACKEND_V127 ? 'Work done by vendor' : 'Work done / reason for charge', 'x-work', '', v.WorkDone) +
    '<div class="fg"><label class="fl" for="x-status">Status</label><select class="fi" id="x-status">' + st + '</select></div>' +
    (BACKEND_V127 ? '<div class="fg"><label class="fl" for="x-reason">Reason for the charge / details</label><textarea class="fi" id="x-reason" rows="2" maxlength="400" placeholder="e.g. Motherboard repair, replaced charging IC">' + esc(v.ChargeReason || '') + '</textarea></div>' : '') +
    fg('Vendor fee / charge (Rs.)', 'x-chg', 'type="number" inputmode="decimal" min="0"', v.VendorCharge) +
    '<p class="hint" style="margin:4px 0 10px"><b>Save changes</b> only saves. <b>Save &amp; print memo</b> saves and then opens the vendor payment memo (product, work done, reason and fee) so you can print it for the vendor.</p>' +
    '<button class="go" data-act="saveEditVendor" data-id="' + esc(id) + '">Save changes</button><button class="ap ghost" title="Saves, then opens the vendor payment memo to print" data-act="saveEditVendor" data-print="1" data-id="' + esc(id) + '">Save &amp; print memo</button><button class="no" data-act="close">Cancel</button>');
}
function saveEditVendor(btn, id, print) {
  if (BACKEND_V127 && !v$('x-vendor')) return fieldErr('x-vendor', 'Vendor name is required');
  if (BACKEND_V127 && !v$('x-prod')) return fieldErr('x-prod', 'Product is required');
  var vp = normPhone(v$('x-vph'), false); if (vp.err) return fieldErr('x-vph', vp.err);
  var data = !BACKEND_V127 ? { VendorContact: vp.v, VendorAddress: v$('x-vaddr'), ExpectedReturn: v$('x-exp'), WorkDone: v$('x-work'), VendorCharge: v$('x-chg'), Status: v$('x-status') } : { JobNo: v$('x-job'), Customer: normName(v$('x-cust')), Product: v$('x-prod'), Brand: v$('x-brand'), Serial: v$('x-serial'), Problem: v$('x-prob'), VendorName: v$('x-vendor'), VendorContact: vp.v, VendorAddress: v$('x-vaddr'),
    SentDate: v$('x-sent'), ExpectedReturn: v$('x-exp'), WorkDone: v$('x-work'), ChargeReason: v$('x-reason'), VendorCharge: v$('x-chg'), Status: v$('x-status') };
  busy(btn, updRec('vendors', id, data)).then(function (rec) { replaceLocal('vendors', rec); closeModal(); renderAll(); toast(id + ' updated'); if (print) pVPay(id); }).catch(explain);
}
function openVBack(id) {
  var v = byId(vendors, 'VendorJobID', id); if (!v) return;
  openModal('<div class="mh"><div class="mt">Received back ' + esc(id) + '</div></div>' + fg('Work done by vendor', 'b-work', '', v.WorkDone) + fg('Vendor fee / charge (Rs.)', 'b-chg', 'type="number" inputmode="decimal" min="0"', v.VendorCharge) +
    '<button class="go" data-act="saveVBack" data-id="' + esc(id) + '">Save</button><button class="no" data-act="close">Cancel</button>');
}
function saveVBack(btn, id) {
  busy(btn, updRec('vendors', id, { Status: 'Received Back', WorkDone: v$('b-work'), VendorCharge: v$('b-chg') })).then(function (rec) { replaceLocal('vendors', rec); closeModal(); renderAll(); toast('Marked received back'); }).catch(explain);
}
function vDone(id) { updRec('vendors', id, { Status: 'Delivered' }).then(function (rec) { replaceLocal('vendors', rec); closeModal(); renderAll(); toast('Marked delivered'); }).catch(explain); }

/* Company details card at the bottom of Home: everything comes from COMPANY and PICKUP_POINTS in config.js */
function renderCompany() {
  var host = $('coCard'); if (!host) return;
  var tel = function (n) { return String(n).replace(/[^0-9]/g, ''); };
  var svc = (/Service No:\s*([0-9]+)/.exec(COMPANY.contacts) || [])[1], ivr = (/IVR No:\s*([0-9]+)/.exec(COMPANY.contacts) || [])[1];
  var web = (COMPANY.lines[COMPANY.lines.length - 1] || '').split(/\s*\|\s*/);
  var gst = (/GSTIN\s*:\s*([0-9A-Z]+)/.exec(COMPANY.taxLine) || [])[1] || '';
  var stores = PICKUP_POINTS.map(function (x) {
    return '<div class="cost"><b>' + esc(x.name) + '</b><span>' + esc(x.head.join(' ')) + '</span></div>';
  }).join('');
  if ($('tbPh')) $('tbPh').innerHTML = svc ? 'Service <a href="tel:+91' + svc + '">' + esc(svc) + '</a>' : '';
  if ($('tbInfo')) $('tbInfo').innerHTML = '<b>' + esc(COMPANY.legal) + '</b><span>' + [svc ? 'Service ' + svc : '', ivr ? 'IVR ' + ivr : ''].filter(Boolean).map(esc).join(' &nbsp;&middot;&nbsp; ') + '</span><span class="tbx">' + [web[0] || '', web[1] || ''].filter(Boolean).map(esc).join(' &nbsp;&middot;&nbsp; ') + '</span><span class="tbx">' + (gst ? 'GSTIN ' + esc(gst) + ' &nbsp;&middot;&nbsp; ' : '') + esc((PICKUP_POINTS[0].head.join(' ') || '')) + '</span>';
  host.innerHTML = '<div class="coh"><img src="assets/logo.jpg" alt="Placewell Retail"><div><div class="ct">' + esc(COMPANY.legal) + '</div><div class="cosub">Siliguri, North Bengal and Sikkim</div></div></div>' +
    '<div class="cost-w">' + stores + '</div>' +
    '<div class="cob">' +
      (svc ? '<a class="tb as" href="tel:+91' + svc + '">Service ' + esc(svc) + '</a>' : '') +
      (ivr ? '<a class="tb as" href="tel:+91' + ivr + '">IVR ' + esc(ivr) + '</a>' : '') +
      (web[1] ? '<a class="tb as" href="mailto:' + esc(web[1]) + '">Email</a>' : '') +
      (web[0] ? '<a class="tb as" href="https://' + esc(web[0].replace(/^https?:\/\//, '')) + '" target="_blank" rel="noopener">Website</a>' : '') +
    '</div>' +
    (gst ? '<div class="cogst">GSTIN <b class="mono">' + esc(gst) + '</b> &middot; West Bengal (19) <button type="button" class="tb sclr2" data-act="copyGst" data-v="' + esc(gst) + '">Copy</button></div>' : '');
}
