// Login and session
'use strict';
/* =====================================================================
   LOGIN / SESSION
   ===================================================================== */
function showApp() {
  if ($('navChal')) $('navChal').hidden = !SHOW_CHALLANS;
  if ($('navBook')) $('navBook').hidden = !can('write');   // front desk and owner only
  if ($('navVen')) $('navVen').hidden = ROLE === 'tech';   // technicians do not deal with vendors
  if ($('navAcc')) $('navAcc').hidden = !can('owner');     // staff access: Admin only
  if ($('navOff')) $('navOff').hidden = !can('write');     // office systems: front desk and owner
  if ($('navBuy')) $('navBuy').hidden = !can('write');     // second-hand buying is for the front desk and owner
  $('login').hidden = true; $('app').hidden = false;
  if (LIVE && !jobs.length && !challans.length && !vendors.length) { LOADING = true; renderSkeletons(); }
  requestAnimationFrame(function () { pageIn($('p-dash')); });
  document.body.className = 'r-' + ROLE + (STORE_LOCK ? ' locked' : '');
  $('roleChip').textContent = LIVE ? roleName(ROLE) + (STORE_LOCK ? ' · ' + STORE_LOCK : '') : 'Demo';
  var sv = lsGet('pw_filter'); storeFilter = STORE_LOCK || (STORES.indexOf(sv) >= 0 ? sv : 'All');
  var ss = $('storeSel'); ss.innerHTML = (STORE_LOCK ? [STORE_LOCK] : ['All'].concat(STORES)).map(function (x) { return '<option value="' + esc(x) + '">' + esc(x === 'All' ? 'All stores' : x) + '</option>'; }).join(''); ss.value = storeFilter; ss.disabled = !!STORE_LOCK;
  ss.onchange = function () { if (STORE_LOCK) return; storeFilter = ss.value; lsSet('pw_filter', storeFilter); renderAll(); };
  $('logoutBtn').hidden = !LIVE; $('setBtn').hidden = !(LIVE && ROLE === 'owner'); $('sideOut').hidden = !LIVE; $('sideSet').hidden = !(LIVE && ROLE === 'owner'); refreshInstallUI();
}
function showLogin(msg) { var ci = $('codeInput'); if (ci && ci.type !== 'password') ACTS.togglePw(); refreshInstallUI(); $('app').hidden = true; $('login').hidden = false; $('loginErr').textContent = msg || ''; $('codeInput').value = ''; setTimeout(function () { $('codeInput').focus(); }, 50); }
function doLogin(btn) {
  var code = $('codeInput').value.trim();
  if (!code) { $('loginErr').textContent = 'Please enter your access code'; return; }
  CODE = code; btn.disabled = true; $('loginErr').textContent = '';
  api('login').then(function (r) {
    ROLE = r.role; STORE_LOCK = r.store || '';
    store('local').del('pw_code'); store('session').del('pw_code');
    store($('remember').checked ? 'local' : 'session').set('pw_code', code);
    showApp(); return syncAll(true);
  }).catch(function (e) {
    CODE = ''; $('loginErr').textContent = e.auth ? (/blocked/i.test(e.message || '') ? 'This login is blocked. Ask the Admin.' : 'Wrong access code') : 'Could not connect. Check internet and the app URL.';
  }).then(function () { btn.disabled = false; });
}
function logout(msg) {
  store('local').del('pw_code'); store('session').del('pw_code');
  CODE = ''; STORE_LOCK = ''; jobs = []; challans = []; vendors = []; closeModal(); showLogin(msg || '');
}
function connect() {
  var u = v$('apiIn');
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_\-]+\/exec$/.test(u)) return toast('That does not look like a Web App URL ending in /exec');
  store('local').set('pw_api_url', u); location.reload();
}
