// Version bar, address, part check, photos, duplicate customer check
'use strict';
/* ---- app version + "new version available" bar ---- */
function checkUpdate() {
  if (!/^https?:$/.test(location.protocol) || !window.fetch) return;
  fetch('js/config.js?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
    var m = /var APP_VERSION = '([^']+)'/.exec(t);
    if (m && m[1] !== APP_VERSION && !$('updbar')) {
      var d = document.createElement('div'); d.id = 'updbar';
      d.innerHTML = '<span>A new version is available.</span><button data-act="reloadApp">Refresh now</button>';
      document.body.appendChild(d);
    }
  }).catch(function () {});
}
function reloadApp() {
  var done = function () { location.reload(); };
  try { navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }).then(function () { return window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : 0; }).then(done, done); } catch (e) { done(); }
}

/* ---- address and email: separate fields, all optional ---- */
var STATES = ['West Bengal', 'Sikkim', 'Assam', 'Bihar', 'Jharkhand', 'Odisha', 'Arunachal Pradesh', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Uttar Pradesh', 'Delhi', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Kerala', 'Telangana', 'Andhra Pradesh', 'Gujarat', 'Rajasthan', 'Madhya Pradesh', 'Chhattisgarh', 'Punjab', 'Haryana', 'Uttarakhand', 'Himachal Pradesh', 'Jammu and Kashmir', 'Goa', 'Chandigarh'];
var DISTRICTS = ['Darjeeling', 'Kalimpong', 'Jalpaiguri', 'Alipurduar', 'Cooch Behar', 'Uttar Dinajpur', 'Dakshin Dinajpur', 'Malda', 'Gangtok', 'Mangan', 'Namchi', 'Gyalshing', 'Pakyong', 'Soreng'];
var ADDR_KEYS = ['Address', 'Landmark', 'City', 'District', 'State', 'Pincode'];
function fullAddr(r) {
  r = r || {};
  var tail = [r.State, r.Pincode].filter(function (x) { return x; }).join(' - ');
  return [r.Address, r.Landmark, r.City, r.District, tail].filter(function (x) { return x; }).join(', ');
}
function addrBlock(p, r) {
  r = r || {};
  var hasAny = ADDR_KEYS.concat(['Email']).some(function (k) { return r[k]; });
  return '<div class="ab2"><div class="abh">Address and email (optional)</div>' +
    fg('Address line (house / shop no., street, area)', p + '-addr', 'autocomplete="off" maxlength="200"', r.Address) +
    fg('Landmark', p + '-land', 'autocomplete="off" maxlength="100"', r.Landmark) +
    '<div class="f2">' + fg('City / town', p + '-city', 'autocomplete="off" maxlength="60"', r.City) + fg('District', p + '-dist', 'list="' + p + '-dists" autocomplete="off" maxlength="60"', r.District) + '</div>' +
    '<datalist id="' + p + '-dists">' + options(DISTRICTS, '') + '</datalist>' +
    '<div class="f2">' + fg('State', p + '-state', 'list="' + p + '-states" autocomplete="off" maxlength="60"', r.State || (hasAny ? '' : STATES[0])) + fg('PIN code', p + '-pin', 'inputmode="numeric" maxlength="6" autocomplete="off" placeholder="6 digits"', r.Pincode) + '</div>' +
    '<datalist id="' + p + '-states">' + options(STATES, '') + '</datalist>' +
    fg('Customer email', p + '-mail', 'type="email" inputmode="email" autocomplete="off" maxlength="100" placeholder="only if the customer gives one"', r.Email) + '</div>';
}
// Returns the address and email fields of a form, or null after showing what is wrong.
function readAddr(p) {
  var pin = v$(p + '-pin').replace(/\s/g, ''), mail = v$(p + '-mail').trim().toLowerCase();
  if (pin && !/^[1-9]\d{5}$/.test(pin)) { fieldErr(p + '-pin', 'PIN code must be 6 digits'); return null; }
  if (mail && !/^[^\s@,;<>"']+@[^\s@,;<>"']+\.[a-z]{2,}$/.test(mail)) { fieldErr(p + '-mail', 'Email address looks wrong'); return null; }
  var a = { Address: v$(p + '-addr'), Landmark: v$(p + '-land'), City: v$(p + '-city'), District: v$(p + '-dist'), State: v$(p + '-state'), Pincode: pin, Email: mail };
  if (!(a.Address || a.Landmark || a.City || a.District || a.Pincode)) a.State = '';   // no address given: do not save the default state
  return a;
}

/* ---- part check: stored as one line per part, "Part | State | Note" ---- */
function parseParts(t) { return String(t || '').split('\n').map(function (x) { return x.replace(/\s*\|\s*$/, ''); }).filter(function (x) { return x; }).map(function (x) { var a = x.split(' | '); return { n: a[0], s: a[1] || '', t: a.slice(2).join(' | ') }; }); }
function partRow(r) {
  return '<div class="pcrow"><input class="fi pc-name" aria-label="Part" placeholder="Part name" maxlength="40" value="' + esc(r.n || '') + '">' +
    '<select class="fi pc-state" aria-label="Condition">' + options(PART_STATES, r.s || 'Not checked') + '</select>' +
    '<button type="button" data-act="delPart" aria-label="Remove part">×</button>' +
    '<input class="fi pc-note" aria-label="Note" placeholder="Note (optional)" maxlength="60" value="' + esc(r.t || '') + '"></div>';
}
function partKey(name) {   // also matches older free-text names such as "Lenovo Laptop"
  var n = String(legacyProd(name) || '').toLowerCase();
  return Object.keys(PART_LISTS).sort(function (a, b) { return b.length - a.length; }).filter(function (k) { return n.indexOf(k.toLowerCase()) >= 0; })[0];
}
function openParts(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  var saved = parseParts(j.PartCheck), have = saved.map(function (r) { return r.n.toLowerCase(); });
  var rows = saved.concat((PART_LISTS[partKey(j.Product)] || []).filter(function (n) { return have.indexOf(n.toLowerCase()) < 0; }).map(function (n) { return { n: n }; }));
  if (!rows.length) rows = [{}];
  openModal('<div class="mh"><div class="mt">Part check ' + esc(id) + '</div></div><p style="color:var(--ink3);font-size:13px;margin-bottom:12px">' + esc(j.Product + ' ' + brandModel(j)) + '. Only parts you mark or add a note to are saved.</p>' +
    '<div id="pcList">' + rows.map(partRow).join('') + '</div><button class="no" data-act="addPart" style="margin:0 0 8px">+ Add part</button>' +
    '<button class="go" data-act="saveParts" data-id="' + esc(id) + '">Save part check</button><button class="no" data-act="close">Cancel</button>');
}
function saveParts(btn, id) {
  var clean = function (x) { return x.value.replace(/[|\n\r]/g, ' ').trim(); };
  var lines = [];
  Array.prototype.forEach.call(document.querySelectorAll('#pcList .pcrow'), function (row) {
    var n = clean(row.querySelector('.pc-name')).replace(/^[=@]+/, ''), s = row.querySelector('.pc-state').value, t = clean(row.querySelector('.pc-note'));
    if (n && (s !== 'Not checked' || t)) lines.push(n + ' | ' + s + (t ? ' | ' + t : ''));   // no trailing " | ": the server trims the last line and it showed as "OK |"
  });
  var text = lines.join('\n');
  if (text.length > 2000) return toast('Part check is too long. Shorten the notes.');
  busy(btn, updRec('jobs', id, { PartCheck: text })).then(function (rec) { replaceLocal('jobs', rec); renderAll(); toast('Part check saved'); openJob(id); }).catch(explain);
}

/* ---- intake photos (front / back / left / right): compulsory for a new job ---- */
var PHOTOS_REQUIRED = false;   // photos are optional for now. Set true (and in Code.gs) to make all 4 compulsory
var PHOTO_SIDES = [['front', 'Front'], ['back', 'Back'], ['left', 'Left side'], ['right', 'Right side']];
var PHOTOS = {};
function photoTiles() {
  PHOTOS = {};
  return '<div class="fg"><label class="fl">Product photos (optional, front / back / left / right)</label><div class="pgrid">' + PHOTO_SIDES.map(function (p) {
    return '<label class="ptile" id="pt-' + p[0] + '"><input type="file" accept="image/*" capture="environment" data-side="' + p[0] + '" class="phin"><b>' + p[1] + '</b><small>Tap to take photo</small></label>';
  }).join('') + '</div></div>';
}
function shrinkPhoto(file) {
  return new Promise(function (resolve, reject) {
    var fr = new FileReader();
    fr.onerror = function () { reject(new Error('Could not read the photo')); };
    fr.onload = function () {
      var im = new Image();
      im.onerror = function () { reject(new Error('This file is not a picture')); };
      im.onload = function () {
        var m = 1280, w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, m / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.72));
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
function onPhotoPicked(inp) {
  var side = inp.getAttribute('data-side'), f = inp.files && inp.files[0]; if (!f) return;
  shrinkPhoto(f).then(function (url) {
    PHOTOS[side] = url;
    var t = $('pt-' + side); t.classList.add('ok');
    var old = t.querySelector('img'); if (old) old.remove();
    var im = document.createElement('img'); im.src = url; im.alt = side; t.appendChild(im);
    var tg = t.querySelector('.tag'); if (!tg) { tg = document.createElement('span'); tg.className = 'tag'; t.appendChild(tg); }
    tg.textContent = '\u2713 ' + t.querySelector('b').textContent + ' (tap to retake)';
  }).catch(function (e) { toast(e.message || 'Photo failed. Try again'); });
}
function photosReady() {
  if (!PHOTOS_REQUIRED) return true;
  var miss = PHOTO_SIDES.filter(function (p) { return !PHOTOS[p[0]]; }).map(function (p) { return p[1]; });
  if (miss.length) { toast('Take all 4 photos first. Missing: ' + miss.join(', ')); var t = $('pt-' + PHOTO_SIDES.filter(function (p) { return !PHOTOS[p[0]]; })[0][0]); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'center' }); return false; }
  return true;
}
function photoSkel() {
  var t = PHOTO_SIDES.map(function (p) { return '<div class="sk-t"><span class="sk sk-c"></span><span class="sk sk-i"></span></div>'; }).join('');
  return '<div class="sk-st" role="status" aria-live="polite"><span class="sk-sp" aria-hidden="true"></span>Fetching photos securely&hellip;</div><div class="sk-g" aria-hidden="true">' + t + '</div>';
}
function openPhotos(id, type) {
  type = type || 'jobs';
  var j = type === 'challans' ? byId(challans, 'ChallanID', id) : byId(jobs, 'JobID', id); if (!j) return;
  openModal('<div class="mh"><div class="mt">Photos ' + esc(id) + '</div></div><div id="ph-body">' + photoSkel() + '</div><button class="no" data-act="close">Close</button>');
  if (!LIVE) { $('ph-body').innerHTML = '<p style="color:var(--ink3)">Demo mode: photos are only stored in the live version.</p>'; return; }
  api('getPhotos', { type: type, id: id }).then(function (r) {
    var h = PHOTO_SIDES.map(function (p) { return r.photos && r.photos[p[0]] ? '<div class="pcap">' + p[1] + '</div><img class="pbig" alt="' + p[1] + '" src="' + r.photos[p[0]] + '">' : ''; }).join('');
    $('ph-body').innerHTML = h || '<p style="color:var(--ink3)">No photos found for this job.</p>';
  }).catch(function (e) { $('ph-body').innerHTML = '<p style="color:var(--red)">' + esc((e && e.message) || 'Could not load photos') + '</p>'; });
}

/* ---- one phone number / one email = one customer ---- */
function nameKey(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function identityClash(name, phone, email, skipId) {
  var me = nameKey(name), p = last10(phone), em = String(email || '').toLowerCase(), hit = null;
  jobs.concat(challans).forEach(function (r) {
    if (hit || (skipId && (r.JobID === skipId || r.ChallanID === skipId)) || nameKey(r.Customer) === me) return;
    if (p && last10(r.Phone) === p) hit = { what: 'Phone ' + phone, who: r.Customer };
    else if (em && String(r.Email || '').toLowerCase() === em) hit = { what: 'Email ' + em, who: r.Customer };
  });
  return hit;
}
// returns true if saving may go on; owners may allow a shared number, staff may not
function identityOk(data, skipId) {
  var c = identityClash(data.Customer, data.Phone, data.Email, skipId); if (!c) return true;
  var msg = c.what + ' is already registered to "' + c.who + '". One phone number / email belongs to one customer.';
  if (ROLE === 'owner' && confirm(msg + '\n\nAdmin: save anyway as a shared number?')) { data.ForceShared = 'Yes'; return true; }
  if (ROLE !== 'owner') toast(msg + ' Use the same name or correct it.');
  return false;
}
