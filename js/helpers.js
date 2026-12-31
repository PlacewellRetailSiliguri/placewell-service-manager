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
  var due = parseDMY(j.DueDate), t = new Date(); t.setHours(0, 0, 0, 0);
  if (due && due < t) return 'Overdue';
  return j.Status === 'In Progress' ? 'Progress' : 'Pending';
}
function statusLabel(k) { return k === 'Progress' ? 'In Progress' : k; }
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
function normPhone(p, required, mobileOnly) {
  var s = String(p || '').trim();
  if (!s) return required ? { err: 'Phone number is required' } : { v: '' };
  var d = s.replace(/\D/g, '');
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  if (d.length === 11 && d.charAt(0) === '0' && /^[6-9]/.test(d.charAt(1))) d = d.slice(1);
  if (/^[6-9]\d{9}$/.test(d)) return { v: d };
  if (!mobileOnly && /^0\d{9,10}$/.test(d)) return { v: d };
  return { err: mobileOnly ? 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9' : 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9 (landline: with STD code)' };
}
// Customer phone boxes accept digits only, at most 10: a pasted +91 / 0 prefix and spaces are dropped as you type
function cleanPhoneBox(el) {
  var d = String(el.value || '').replace(/\D/g, '');
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
  d = d.slice(0, 10);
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
