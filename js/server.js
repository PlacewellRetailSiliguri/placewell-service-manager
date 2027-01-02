// Talking to the Google Apps Script backend
'use strict';
/* =====================================================================
   SERVER
   ===================================================================== */
function api(action, extra) {
  var body = { code: CODE, action: action, device: deviceName() };
  Object.keys(extra || {}).forEach(function (k) { body[k] = extra[k]; });
  return fetch(API, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' })
    .then(function (r) { if (!r.ok) throw new Error('Server not reachable'); return r.json(); })
    .then(function (j) {
      if (!j.ok) { var e = new Error(j.error || 'Request failed'); e.auth = !!j.auth; throw e; }
      return j;
    });
}
var OLD_BACKEND = 'NOT fully saved: the Google backend is an older version. Update Code.gs, run setupSheets, then deploy a New version.';
function checkBackend(rec) { if (LIVE && rec.Pincode === undefined) setTimeout(function () { toast(OLD_BACKEND); }, 50); }
function explain(e) {
  if (e && e.auth) { logout(/blocked/i.test(e.message || '') ? e.message + '. Ask the Admin.' : 'Your access code is no longer valid. Please log in again.'); return; }
  var m = (e && e.message) || '';
  if (/^Request too large/i.test(m)) m = OLD_BACKEND;
  if (/^DUPLICATE: /.test(m)) m = m.slice(11) + ' Use the same name or correct it.';
  if (/^Unknown action/i.test(m)) m = 'Your Google backend is an older version. In Apps Script: Deploy > Manage deployments > pencil icon > New version > Deploy.';
  if (/^You cannot change (Model|IDType|Warranty|PartCheck|JobSheet|PaymentMode|Outcome|ServiceCharge|Antivirus|AMC|RenewDate|Landmark|City|District|State|Pincode|Email|HoldReason|OtpPhone)/.test(m) || /^Unknown record type/.test(m)) m = OLD_BACKEND;
  if (!m || e.name === 'TypeError' || /fetch|network|reachable/i.test(m)) m = 'No connection. NOT saved. Please try again.';
  toast(m);
}

// Create / change a record. Nothing is shown as saved until the server confirms.
function addRec(type, data) {
  if (!LIVE) return Promise.resolve(demoAdd(type, data));
  return api('add', { type: type, data: data }).then(function (r) { return r.record; });
}
function updRec(type, id, data) {
  if (!LIVE) return Promise.resolve(demoUpd(type, id, data));
  return api('update', { type: type, id: id, data: data }).then(function (r) { return r.record; });
}
function delRec(type, id) {
  if (!LIVE) { var L = listFor(type); L.splice(L.indexOf(byId(L, idCol(type), id)), 1); return Promise.resolve(); }
  return api('delete', { type: type, id: id });
}
function listFor(t) { return t === 'jobs' ? jobs : (t === 'challans' ? challans : (t === 'buybacks' ? buybacks : (t === 'assets' ? assets : vendors))); }
function idCol(t) { return t === 'jobs' ? 'JobID' : (t === 'challans' ? 'ChallanID' : (t === 'buybacks' ? 'BuyBackID' : (t === 'assets' ? 'AssetID' : 'VendorJobID'))); }

function replaceLocal(type, rec) {
  var L = listFor(type), k = idCol(type);
  for (var i = 0; i < L.length; i++) if (L[i][k] === rec[k]) { L[i] = rec; return; }
  L.unshift(rec);
}

function busy(btn, p, label) {
  var t = btn.textContent; btn.disabled = true; btn.textContent = label || 'Saving…';
  var done = function () { btn.disabled = false; btn.textContent = t; };
  return p.then(function (r) { done(); return r; }, function (e) { done(); throw e; });
}

function syncAll(quiet) {
  if (!LIVE) { if (!quiet) toast('Demo mode: nothing to sync'); return Promise.resolve(); }
  $('dot').className = 'dot syncing';
  return api('getAll').then(function (r) {
    ROLE = r.role; STORE_LOCK = r.store || '';
    jobs = r.jobs.slice().reverse(); challans = r.challans.slice().reverse(); vendors = r.vendors.slice().reverse(); buybacks = (r.buybacks || []).slice().reverse(); assets = (r.assets || []).slice().reverse();
    LOADING = false; $('dot').className = 'dot'; renderAll(); if (!quiet) toast('Synced');
  }).catch(function (e) {
    $('dot').className = 'dot err'; if (LOADING) { LOADING = false; renderAll(); }
    if (e.auth) explain(e); else if (!quiet) explain(e);
  });
}
