// Follow-ups, customer history, WhatsApp pickup message
'use strict';
/* ---- other actions ---- */
function whatsapp(type, id) {
  var rec = type === 'challans' ? byId(challans, 'ChallanID', id) : byId(jobs, 'JobID', id); if (!rec) return;
  var digits = String(rec.Phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
  if (digits.length !== 10) return toast('This customer has no valid 10-digit mobile number');
  var text;
  if (type === 'challans') text = 'Dear ' + rec.Customer + ', we have received your ' + rec.Product + ' at Placewell Retail (ref ' + rec.ChallanID + '). ' + NO_SHEET_RULE + ' Call ' + COMPANY.customerPhone + ' for any query. Thank you.' + AUTO_MSG;
  else {
    var s = rec.Status === 'Delivered' ? 'has been delivered. Thank you for choosing Placewell' : (rec.Status === 'In Progress' ? 'is under repair' : 'has been received and is in our queue');
    text = 'Dear ' + rec.Customer + ', your ' + rec.Product + ' (job ' + rec.JobID + ') ' + s + '. ' + (rec.Status === 'Delivered' ? '' : NO_SHEET_RULE + ' ') + 'Call ' + COMPANY.customerPhone + ' for any query. - Placewell Retail' + AUTO_MSG;
  }
  window.open('https://wa.me/91' + digits + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
}

/* ---- follow-up card: overdue, stuck, ready-but-uncollected ---- */
function daysSince(dmy) { var d = parseDMY(dmy); if (!d) return null; var t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((t - d) / 86400000); }
function followups() {
  var L = jobs.filter(inStore).filter(function (j) { return j.Status !== 'Delivered'; });
  var ready = L.filter(function (j) { return parseDMY(j.ReadyDate); }).map(function (j) {
    var age = daysSince(j.Date), lr = daysSince(j.LastReminder || j.ReadyDate);
    return { j: j, age: age == null ? 0 : age, readyDays: daysSince(j.ReadyDate) || 0, due: lr != null && lr >= REMIND_EVERY };
  }).sort(function (a, b) { return b.age - a.age; });
  var over = L.filter(function (j) { return effStatus(j) === 'Overdue' && !parseDMY(j.ReadyDate); }).sort(function (a, b) { return parseDMY(a.DueDate) - parseDMY(b.DueDate); });
  var stuck = L.filter(function (j) { var a = daysSince(j.Date); return j.Status === 'Pending' && a != null && a >= STUCK_DAYS && effStatus(j) !== 'Overdue' && !parseDMY(j.ReadyDate); });
  return { ready: ready, over: over, stuck: stuck };
}
function fuRow(j, tag, btn) {
  return '<div class="fr"><div class="i" data-act="job" data-id="' + esc(j.JobID) + '"><div class="n">' + esc(j.Customer) + tag + '</div><div class="s">' + esc(j.JobID) + ' &middot; ' + esc(j.Product) + ' &middot; ' + esc(j.Phone) + '</div></div>' + btn + '</div>';
}
function fuGroup(title, items, rowf, count) {
  if (!items.length) return '';
  return '<div class="fg3">' + esc(title) + ' <b>' + count + '</b></div>' + items.slice(0, 5).map(rowf).join('') + (items.length > 5 ? '<div class="s" style="font-size:12px;color:var(--ink3);padding:6px 0">+ ' + (items.length - 5) + ' more in the Jobs tab</div>' : '');
}
function renderFollowup() {
  var el = $('fup'); if (!el) return;
  if (ROLE === 'tech') { el.hidden = true; el.innerHTML = ''; return; }
  var f = followups(), write = can('write');
  var due = jobs.filter(inStore).filter(function (j) { return j.Status === 'Delivered' && j.Payment !== 'Paid' && hasBill(j); }).sort(function (a, b) { return dateVal(a.DeliveryDate) - dateVal(b.DeliveryDate); });
  var noRef = jobs.filter(inStore).filter(function (j) { var d = daysSince(j.DeliveryDate); return j.Status === 'Delivered' && j.Payment === 'Paid' && j.PaymentMode === 'UPI' && !j.UpiRef && d != null && d <= 3; });
  var n = f.ready.length + f.over.length + f.stuck.length + due.length + noRef.length;
  if (!n) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = '<div class="ct">Follow-up needed</div>' +
    fuGroup('Ready but not collected (25-day rule from receipt)', f.ready, function (x) {
      var left = SCRAP_DAYS - x.age, tag = left <= 0 ? '<span class="tg r">25 days over</span>' : (left <= 5 ? '<span class="tg r">' + left + ' days left</span>' : (x.due ? '<span class="tg o">Reminder due</span>' : '<span class="tg g">' + left + ' days left</span>'));
      return fuRow(x.j, tag, write ? '<button class="rb" data-act="remind" data-id="' + esc(x.j.JobID) + '">Remind</button>' : '');
    }, f.ready.length) +
    fuGroup('Overdue (past promise date)', f.over, function (j) { return fuRow(j, '<span class="tg r">' + daysSince(j.DueDate) + (daysSince(j.DueDate) === 1 ? ' day' : ' days') + ' late</span>', telHref(j.Phone) ? '<a class="rb" data-act="noop" href="' + esc(telHref(j.Phone)) + '">Call</a>' : ''); }, f.over.length) +
    fuGroup('Still Pending ' + STUCK_DAYS + '+ days after receipt', f.stuck, function (j) { return fuRow(j, '<span class="tg o">' + daysSince(j.Date) + ' days</span>', ''); }, f.stuck.length) +
    fuGroup('Delivered, payment still due', due, function (j) { return fuRow(j, '<span class="tg r">' + money(totalOf(j)) + '</span>', telHref(j.Phone) ? '<a class="rb" data-act="noop" href="' + esc(telHref(j.Phone)) + '">Call</a>' : ''); }, due.length) +
    fuGroup('UPI payments with no transaction ID (last 3 days)', noRef, function (j) { return fuRow(j, '<span class="tg o">' + money(totalOf(j)) + '</span>', write ? '<button class="rb" data-act="fixUpi" data-id="' + esc(j.JobID) + '">Add ID</button>' : ''); }, noRef.length);
}
function reminderText(j, pointName) {
  var pt = PICKUP_POINTS.filter(function (x) { return x.name === pointName; })[0] || PICKUP_POINTS[0];
  var left = SCRAP_DAYS - (daysSince(j.Date) || 0);
  var t = left > 0 ? 'As per our terms, goods not collected within ' + SCRAP_DAYS + ' days of receipt may be scrapped. ' + left + ' day' + (left === 1 ? '' : 's') + ' remain.' : 'The ' + SCRAP_DAYS + '-day collection period has ended, so please contact us at the earliest.';
  return 'Dear ' + j.Customer + ', a gentle reminder: your ' + j.Product + ' (Job ' + j.JobID + ') is ready and waiting for pickup at ' + pt.where + '. ' + t + ' ' + NO_SHEET_RULE + ' For any query call ' + pt.tel + '. - Placewell Retail' + AUTO_MSG;
}
function openReminder(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  openModal('<div class="mh"><div class="mt">Collection reminder</div></div><p style="color:var(--ink3);font-size:12px;margin-bottom:12px">' + esc(j.Customer) + ' &middot; ' + esc(j.Product) + ' &middot; ' + esc(j.JobID) + ' &middot; received ' + esc(j.Date) + (j.LastReminder ? ' &middot; last reminder ' + esc(j.LastReminder) : '') + '</p>' +
    sel('Customer collects from', 'rm-store', STORES, pickupStore(j)) +
    '<div class="fg"><label class="fl" for="rm-msg">Message (you can edit it)</label><textarea class="fi" id="rm-msg" rows="7">' + esc(reminderText(j, pickupStore(j))) + '</textarea></div>' +
    '<p style="color:var(--ink3);font-size:11px;margin-bottom:10px">This opens WhatsApp with the message ready. Nothing is sent until you press Send there.</p>' +
    '<button class="go" data-act="sendReminder" data-id="' + esc(id) + '">Open WhatsApp</button><button class="no" data-act="close">Cancel</button>');
  $('rm-store').addEventListener('change', function () { $('rm-msg').value = reminderText(j, $('rm-store').value); });
}
function sendReminder(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  var digits = String(j.Phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
  if (digits.length !== 10) return toast('This customer has no valid 10-digit mobile number');
  var msg = $('rm-msg').value.trim(); if (!msg) return toast('Message is empty');
  window.open('https://wa.me/91' + digits + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  closeModal();
  updRec('jobs', id, { LastReminder: td() }).then(function (rec) { replaceLocal('jobs', rec); renderAll(); }).catch(function () {});
}
/* ---- customer history (by mobile number) ---- */
function last10(p) { var d = String(p || '').replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : ''; }
function historyFor(phone, skipId) {
  var k = last10(phone); if (!k) return [];
  var out = jobs.filter(function (j) { return last10(j.Phone) === k && j.JobID !== skipId; });
  return out.sort(function (a, b) { return (parseDMY(b.Date) || 0) - (parseDMY(a.Date) || 0); });
}
function showHist(p) {
  var box = $(p + '-hist'); if (!box) return;
  var h = historyFor(v$(p + '-phone'));
  if (!h.length) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = '<b>Returning customer: ' + h.length + ' earlier job' + (h.length === 1 ? '' : 's') + '</b>' + h.slice(0, 3).map(function (j) { return '<div>' + esc(j.JobID) + ' &middot; ' + esc(j.Date) + ' &middot; ' + esc([j.Brand, j.Model || j.Product].filter(Boolean).join(' ')) + ' &middot; ' + esc(statusLabel(effStatus(j))) + (j.Problem ? ' &middot; ' + esc(String(j.Problem).slice(0, 40)) : '') + '</div>'; }).join('') + (h.length > 3 ? '<div>+ ' + (h.length - 3) + ' more</div>' : '');
  var j = h[0];
  setIf(p + '-cust', j.Customer); setIf(p + '-addr', j.Address); setIf(p + '-land', j.Landmark); setIf(p + '-city', j.City); setIf(p + '-dist', j.District); setIf(p + '-pin', j.Pincode); setIf(p + '-mail', j.Email);
  if (j.State && $(p + '-state')) $(p + '-state').value = j.State;
}

/* ---- "Ready for pickup" WhatsApp message (nothing is sent automatically: WhatsApp opens, staff press Send) ---- */
function pickupStore(j) { return STORES.indexOf(j.Store) >= 0 ? j.Store : STORES[0]; }
function pickupText(j, pointName) {
  var pt = PICKUP_POINTS.filter(function (x) { return x.name === pointName; })[0] || PICKUP_POINTS[0];
  var amt = Number(amtRaw(j)) ? totalOf(j) : 0;
  var pay = '';
  if (j.Payment === 'Paid') pay = ' Payment is already received.';
  else if (amt) pay = ' Amount to pay: Rs. ' + amt + '.';
  return 'Dear ' + j.Customer + ', your ' + j.Product + ' (Job ' + j.JobID + ') is ready for pickup at ' + pt.where + '.' + pay +
    ' ' + NO_SHEET_RULE + ' For any query call ' + pt.tel + '. - Placewell Retail' + AUTO_MSG;
}
function openPickup(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  openModal('<div class="mh"><div class="mt">Ready for pickup</div></div><p style="color:var(--ink3);font-size:12px;margin-bottom:12px">' + esc(j.Customer) + ' &middot; ' + esc(j.Product) + ' &middot; ' + esc(j.JobID) + '</p>' +
    sel('Customer collects from', 'pk-store', STORES, pickupStore(j)) +
    '<div class="fg"><label class="fl" for="pk-msg">Message (you can edit it)</label><textarea class="fi" id="pk-msg" rows="7">' + esc(pickupText(j, pickupStore(j))) + '</textarea></div>' +
    '<p style="color:var(--ink3);font-size:11px;margin-bottom:10px">This opens WhatsApp with the message ready. Nothing is sent until you press Send there.</p>' +
    '<button class="go" data-act="sendPickup" data-id="' + esc(id) + '">Open WhatsApp</button><button class="no" data-act="close">Cancel</button>');
  $('pk-store').addEventListener('change', function () { $('pk-msg').value = pickupText(j, $('pk-store').value); });
}
function sendPickup(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  var digits = String(j.Phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
  if (digits.length !== 10) return toast('This customer has no valid 10-digit mobile number');
  var msg = $('pk-msg').value.trim(); if (!msg) return toast('Message is empty');
  window.open('https://wa.me/91' + digits + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  closeModal();
  var upd = { LastReminder: td() }; if (!parseDMY(j.ReadyDate)) upd.ReadyDate = td();
  updRec('jobs', id, upd).then(function (rec) { replaceLocal('jobs', rec); renderAll(); }).catch(function () {});
}

/* ---- optional Google review request (after delivery) ---- */
function reviewLinkOf(j) { return (REVIEW_LINKS && j && REVIEW_LINKS[j.Store]) || ''; }
function firstNameOf(n) { var w = String(n || '').trim().split(/\s+/)[0] || ''; return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }
function phone10(p) { var d = String(p || '').replace(/\D/g, ''); if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2); return d.length === 10 ? d : ''; }
function reviewText(j) {
  return 'Hello ' + firstNameOf(j.Customer) + ', thank you for choosing Placewell Retail' + (j.Store ? ' (' + j.Store + ')' : '') + '. We hope you were happy with the service of your ' + (j.Product || 'device') + '.\n\nIf you have a minute, please share your experience as a Google review. It helps us a lot:\n' + reviewLinkOf(j) + '\n\nThank you! - Placewell Retail' + AUTO_MSG;
}
function askReview(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  if (!reviewLinkOf(j)) return toast(ROLE === 'owner' ? 'Add the Google review link for ' + (j.Store || 'this store') + ' in Settings first' : 'The admin has not added a Google review link for ' + (j.Store || 'this store') + ' yet');
  var ph = phone10(j.Phone); if (!ph) return toast('This customer has no valid 10-digit mobile number');
  window.open('https://wa.me/91' + ph + '?text=' + encodeURIComponent(reviewText(j)), '_blank', 'noopener');
}
/* shown once after a job is marked delivered, only when a link exists for the store; the staff can always skip */
function offerReview(id) {
  var j = byId(jobs, 'JobID', id); if (!j || !reviewLinkOf(j) || !phone10(j.Phone) || isUnrep(j) || !can('write')) return;
  openModal('<div class="mh"><div class="mt">' + esc(id) + ' delivered</div></div>' +
    '<p style="color:var(--ink2);margin:4px 0 14px">Optional: ask <b>' + esc(firstNameOf(j.Customer)) + '</b> for a Google review on WhatsApp. Ask every customer, not only the happy ones.</p>' +
    '<button class="go" data-act="askReview" data-id="' + esc(id) + '">Ask for Google review</button><button class="no" data-act="close">Skip</button>');
}
