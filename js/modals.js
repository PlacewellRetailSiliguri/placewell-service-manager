// Popup windows and form building blocks
'use strict';
/* =====================================================================
   MODALS
   ===================================================================== */
var MODAL_DIRTY = false;   // true once the user has typed or picked something in the open form
function hasForm() { return !!$('mc').querySelector('input,textarea,select'); }
function askClose() {      // Cancel button / Esc: never lose typed work silently
  if (MODAL_DIRTY && !confirm('Discard what you have entered? It will be lost.')) return;
  closeModal();
}
var LAST_FOCUS = null;
function openModal(html) {
  var fresh = !$('ov').classList.contains('on');
  if (fresh) LAST_FOCUS = document.activeElement;
  MODAL_DIRTY = false; $('mc').innerHTML = html; $('ov').classList.add('on');
  var sh = $('ov').firstElementChild; sh.scrollTop = 0; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('tabindex', '-1');
  var t = $('mc').querySelector('.mt'); sh.setAttribute('aria-label', t ? t.textContent : 'Dialog');
  var mc = $('mc'), foot = [];
  Array.prototype.forEach.call(mc.children, function (c) { if (c.tagName === 'BUTTON' && /(^|\s)(go|no|ap)(\s|$)/.test(c.className)) foot.push(c); });
  foot.forEach(function (b) { mc.removeChild(b); });
  if (foot.length) { var fd = document.createElement('div'); fd.className = 'mfoot'; foot.forEach(function (b) { fd.appendChild(b); }); mc.appendChild(fd); }
  hydrateIcons($('mc')); try { sh.focus({ preventScroll: true }); } catch (e) {}
  if (fresh) MO.sheetIn($('ov'));
}
function closeModal(noAnim) { if (!noAnim && $('ov').classList.contains('on')) MO.sheetOut($('ov')); MODAL_DIRTY = false; $('ov').classList.remove('on'); try { if (LAST_FOCUS && LAST_FOCUS.focus && document.body.contains(LAST_FOCUS)) LAST_FOCUS.focus({ preventScroll: true }); } catch (e) {} LAST_FOCUS = null; }
function kv(l, v, cls, full) { return '<div' + (full ? ' class="full"' : '') + '><div class="dl">' + esc(l) + '</div><div class="dv ' + (cls || '') + '">' + esc(v || '—') + '</div></div>'; }
function sec(t, inner) { return '<div class="ds"><div class="dt">' + esc(t) + '</div><div class="dg">' + inner + '</div></div>'; }
function fg(label, id, attrs, value) { return '<div class="fg"><label class="fl" for="' + id + '">' + esc(label) + '</label><input class="fi" id="' + id + '" value="' + esc(value || '') + '" ' + (attrs || '') + '></div>'; }
/* input with a fixed unit after it, e.g. RAM in GB */
function fgu(label, id, attrs, value, unit) { return '<div class="fg"><label class="fl" for="' + id + '">' + esc(label) + '</label><div class="ig"><input class="fi" id="' + id + '" value="' + esc(value || '') + '" ' + (attrs || '') + '><span class="iu">' + esc(unit) + '</span></div></div>'; }
/* select that starts on a "Choose" line (value stays empty until picked) */
function selx(label, id, opts, cur, ph) { return '<div class="fg"><label class="fl" for="' + id + '">' + esc(label) + '</label><select class="fi" id="' + id + '"><option value="">' + esc(ph || 'Choose') + '</option>' + opts.map(function (o) { return '<option' + (o === cur ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></div>'; }
function sel(label, id, opts, cur) { return '<div class="fg"><label class="fl" for="' + id + '">' + esc(label) + '</label><select class="fi" id="' + id + '">' + opts.map(function (o) { return '<option' + (o === cur ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></div>'; }
function dl(id, arr) { return '<datalist id="' + id + '">' + arr.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'; }
function techNames() { return uniq(KNOWN_TECHS.concat(jobs.map(function (j) { return j.Technician; })).map(normTech)); }
function vendorNames() { return uniq(KNOWN_VENDORS.concat(vendors.map(function (v) { return v.VendorName; }))); }
function v$(id) { var e = $(id); return e ? e.value.trim() : ''; }
function jobOptions(cur) { return '<option value="">-- none --</option>' + jobs.map(function (j) { return '<option value="' + esc(j.JobID) + '"' + (j.JobID === cur ? ' selected' : '') + '>' + esc(j.JobID + ' · ' + j.Customer) + '</option>'; }).join(''); }
function setIf(id, v) { var e = $(id); if (e && !e.value && v) e.value = v; }
