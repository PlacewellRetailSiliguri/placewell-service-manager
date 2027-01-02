// Start-up
'use strict';
/* =====================================================================
   START
   ===================================================================== */
(function boot() {
  hydrateIcons();
  if ($('ver')) $('ver').textContent = 'App ' + APP_VERSION;
  setTimeout(checkUpdate, 3000); setInterval(checkUpdate, 600000);
  if (!LIVE) { demoData(); showApp(); renderAll(); return; }
  CODE = store('local').get('pw_code') || store('session').get('pw_code') || '';
  if (!CODE) return showLogin();
  api('login').then(function (r) { ROLE = r.role; STORE_LOCK = r.store || ''; showApp(); return syncAll(true); })
    .catch(function (e) { CODE = ''; showLogin(e.auth ? (/blocked/i.test(e.message || '') ? 'This login is blocked. Ask the Admin.' : 'Please log in again.') : 'Could not reach the server. Check internet, then log in.'); });
})();
