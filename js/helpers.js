// Small helpers: $, esc, money, dates, validation, toasts
'use strict';
/* =====================================================================
   HELPERS
   ===================================================================== */
function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function p2(n) { return (n < 10 ? '0' : '') + n; }
function fmt(d) { return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(-2); }
var ROLE_NAMES = { owner: 'Admin', staff: 'Staff', tech: 'Technician' };   // what people see; the internal role keys stay owner / staff / tech
function roleName(r) { return ROLE_NAMES[r] || r; }
function td() { return fmt(new Date()); }
function dAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); return fmt(d); }
function parseDMY(s) {
  var m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(s || '');
  if (!m) return null;
  var y = +m[3]; if (y < 100) y += 2000;
  return new Date(y, +m[2] - 1, +m[1]);
}
function toISO(dmy) {
  var d = parseDMY(dmy);
  return d ? d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) : '';
}
function money(v) {
  var n = Number(v);
  return (v === '' || v == null || !isFinite(n)) ? '—' : 'Rs. ' + n.toLocaleString('en-IN');
}
function uniq(a) {
  var seen = {}, out = [];
  a.forEach(function (x) { x = (x || '').trim(); if (x && !seen[x.toLowerCase()]) { seen[x.toLowerCase()] = 1; out.push(x); } });
  return out;
}
function byId(list, key, id) {
  for (var i = 0; i < list.length; i++) if (list[i][key] === id) return list[i];
  return null;
}
function effStatus(j) {
  if (j.Status === 'Delivered') return 'Delivered';
  if (j.Status === 'On Hold') return 'Hold';   // parked on purpose: never counted as overdue
  var due = parseDMY(j.DueDate), t = new Date(); t.setHours(0, 0, 0, 0);
  if (due && due < t) return 'Overdue';
  return j.Status === 'In Progress' ? 'Progress' : 'Pending';
}
function statusLabel(k) { return k === 'Progress' ? 'In Progress' : (k === 'Hold' ? 'On Hold' : k); }
function badge(k) { return '<span class="badge b-' + esc(k) + '">' + esc(statusLabel(k)) + '</span>'; }
function daysBetween(a, b) { return a && b ? Math.max(0, Math.round((b - a) / 86400000)) : null; }
function vendorProgress(v) {
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var sent = parseDMY(v.SentDate), back = parseDMY(v.ActualReturn);
  var dSent = daysBetween(sent, back || today), plural = function (n) { return n + (n === 1 ? ' day' : ' days'); };
  if (v.Status === 'Delivered') return 'Delivered to the customer' + (v.ActualReturn ? ' (back from vendor ' + v.ActualReturn + ')' : '');
  if (v.Status === 'Received Back') return 'Back from vendor' + (v.ActualReturn ? ' on ' + v.ActualReturn : '') + (dSent != null ? ' after ' + plural(dSent) : '') + '. Ready to deliver';
  var due = parseDMY(v.ExpectedReturn), late = due && due < today ? ' (' + plural(daysBetween(due, today)) + ' late)' : '';
  return 'With ' + (v.VendorName || 'vendor') + (dSent != null ? ' for ' + plural(dSent) : '') + (v.ExpectedReturn ? ', due back ' + v.ExpectedReturn : '') + late;
}
function vStatusKey(v) { return v.Status === 'Delivered' ? 'Delivered' : (v.Status === 'Received Back' ? 'Pending' : 'Vendor'); }
function telHref(p) { var d = String(p || '').replace(/[^0-9+]/g, ''); return d.length >= 8 ? 'tel:' + d : ''; }
function callBtn(p, big) { var h = telHref(p); return h ? '<a class="call" data-act="noop" href="' + esc(h) + '">' + ic('phone') + ' Call</a>' : ''; }
/* ---- input rules (same rules are enforced again on the server) ---- */
/* Countries we take customers from. India numbers are stored as 10 digits (as always);
   Nepal and Bhutan numbers are stored with their country code, e.g. +9779841234567 or +97517123456 */
var PH_CC = [
  { cc: '91',  name: 'India',  len: 10, re: /^[6-9]\d{9}$/,      hint: '10-digit mobile', err: 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9' },
  { cc: '977', name: 'Nepal',  len: 10, re: /^9[78]\d{8}$/,      hint: '10-digit mobile (97 or 98…)', err: 'Nepal mobile numbers have 10 digits and start with 97 or 98' },
  { cc: '975', name: 'Bhutan', len: 8,  re: /^(17|77)\d{6}$/,    hint: '8-digit mobile (17 or 77…)', err: 'Bhutan mobile numbers have 8 digits and start with 17 or 77' }
];
function ccInfo(cc) { for (var i = 0; i < PH_CC.length; i++) if (PH_CC[i].cc === String(cc)) return PH_CC[i]; return PH_CC[0]; }
// A stored number -> its country and the digits typed in the box
function phoneParts(stored) {
  var s = String(stored || '').trim();
  if (s.charAt(0) === '+') {
    var d = s.replace(/\D/g, '');
    for (var i = 1; i < PH_CC.length; i++) if (d.indexOf(PH_CC[i].cc) === 0) return { cc: PH_CC[i].cc, num: d.slice(PH_CC[i].cc.length) };
    if (d.indexOf('91') === 0) return { cc: '91', num: d.slice(2) };
  }
  return { cc: '91', num: s };
}
function fmtPhone(p) { var q = phoneParts(p); return q.cc === '91' ? String(p || '') : '+' + q.cc + ' ' + q.num; }
// WhatsApp wants country code + number, no plus. Empty when the number is not a valid mobile.
function waNum(p) {
  var q = phoneParts(p), c = ccInfo(q.cc), d = String(q.num).replace(/\D/g, '');
  if (q.cc === '91' && d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  return c.re.test(d) ? q.cc + d : '';
}
function normPhone(p, required, mobileOnly, cc) {
  var s = String(p || '').trim();
  if (!s) return required ? { err: 'Phone number is required' } : { v: '' };
  var d = s.replace(/\D/g, ''), c = ccInfo(cc || '91');
  if (c.cc !== '91') {
    if (d.indexOf(c.cc) === 0 && d.length === c.cc.length + c.len) d = d.slice(c.cc.length);
    return c.re.test(d) ? { v: '+' + c.cc + d } : { err: c.err };
  }
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  if (d.length === 11 && d.charAt(0) === '0' && /^[6-9]/.test(d.charAt(1))) d = d.slice(1);
  if (/^[6-9]\d{9}$/.test(d)) return { v: d };
  if (!mobileOnly && /^0\d{9,10}$/.test(d)) return { v: d };
  return { err: mobileOnly ? 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9' : 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9 (landline: with STD code)' };
}
// A phone box with a country chooser (India by default). id = the number box, id + '-cc' = the country.
function phoneBox(label, id, stored, optional) {
  var q = phoneParts(stored), c = ccInfo(q.cc);
  return '<div class="fg"><label class="fl" for="' + id + '">' + esc(label) + '</label><div class="phrow"><select class="fi cc" id="' + id + '-cc" aria-label="Country">' +
    PH_CC.map(function (x) { return '<option value="' + x.cc + '"' + (x.cc === c.cc ? ' selected' : '') + '>+' + x.cc + ' ' + x.name + '</option>'; }).join('') + '</select>' +
    '<input class="fi" id="' + id + '" type="tel" inputmode="numeric" maxlength="' + c.len + '" autocomplete="off" placeholder="' + esc(c.hint) + '" value="' + esc(q.num) + '"></div></div>';
}
function phoneCc(id) { return $(id + '-cc') ? $(id + '-cc').value : '91'; }
function readPhone(id, required) { return normPhone(v$(id), required, true, phoneCc(id)); }
function setPhoneBox(id, stored) { var q = phoneParts(stored); if ($(id + '-cc')) $(id + '-cc').value = q.cc; if ($(id)) $(id).value = q.num; ccApply(id); }
function ccApply(id) { var c = ccInfo(phoneCc(id)), el = $(id); if (!el) return; el.maxLength = c.len; el.placeholder = c.hint; cleanPhoneBox(el); }
// The number typed so far in a phone box, in stored form (used to spot a returning customer)
function phoneFull(id) { var d = v$(id).replace(/\D/g, ''), cc = phoneCc(id); return cc === '91' ? d : (d ? '+' + cc + d : ''); }
// Phone boxes accept digits only: a pasted country code / 0 prefix and spaces are dropped as you type
function cleanPhoneBox(el) {
  var cc = $(el.id + '-cc') ? $(el.id + '-cc').value : '91', c = ccInfo(cc);
  var d = String(el.value || '').replace(/\D/g, '');
  if (cc === '91') { if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2); else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1); }
  else if (d.indexOf(cc) === 0 && d.length === cc.length + c.len) d = d.slice(cc.length);
  d = d.slice(0, c.len);
  if (el.value !== d) el.value = d;
}
function luhn(num) {
  var sum = 0;
  for (var i = 0; i < num.length; i++) { var n = parseInt(num.charAt(num.length - 1 - i), 10); if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; } sum += n; }
  return sum % 10 === 0;
}
function normSerial(x, idType) {
  var s = String(x || '').replace(/\s+/g, '').toUpperCase();
  if (!s) return { v: '' };
  if (s === 'NA' || s === 'N/A') return { v: 'N/A' };
  if (idType === 'IMEI') { if (!/^\d{15}$/.test(s)) return { err: 'IMEI must be exactly 15 digits' }; }
  else if (!/^[A-Z0-9][A-Z0-9\-\/._]{3,24}$/.test(s)) return { err: 'Serial must be 4 to 25 letters or digits, or N/A' };
  if (idType !== 'Serial' && /^\d{15}$/.test(s) && !luhn(s)) return { err: 'IMEI looks wrong. Please check the 15 digits' };
  return { v: s };
}
function fieldErr(id, msg) { toast(msg); var e = $(id); if (e) { e.focus(); e.style.borderColor = 'var(--red)'; } return false; }
function openSerialDup(sn, exceptId) {
  if (!sn || sn === 'N/A') return null;
  for (var i = 0; i < jobs.length; i++) if (jobs[i].Serial === sn && jobs[i].JobID !== exceptId && jobs[i].Status !== 'Delivered') return jobs[i];
  return null;
}
function can(perm) { return perm === 'write' ? ROLE !== 'tech' : ROLE === 'owner'; }

var toastT;
function toast(msg) {
  var t = $('toast'), wasOn = t.classList.contains('on'); t.textContent = msg; t.classList.add('on');
  if (!wasOn) MO.toastIn(t);
  clearTimeout(toastT); toastT = setTimeout(function () { MO.toastOut(t, function () { t.classList.remove('on'); }); }, 3000);
}
