// Global state: the jobs, challans and vendors arrays
'use strict';
/* =====================================================================
   STATE
   ===================================================================== */
var API = (SHEET_API_FIXED || store('local').get('pw_api_url') || '').trim();
var LIVE = !!API;
var CODE = '', ROLE = 'owner', STORE_LOCK = '';   // STORE_LOCK: a store-locked login sees only that store
var jobs = [], challans = [], vendors = [], buybacks = [], assets = [];
var sFilter = 'All', vFilter = 'All';
/* ---- stores ---- */
var STORES = PICKUP_POINTS.map(function (x) { return x.name; });
var storeFilter = 'All';
var LOADING = false;   // true only while the first data load is running (shows skeleton placeholders)
function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
var ME = lsGet('pw_me'), meAsked = false, meDefault = false;   // technician login only: whose jobs "My jobs" shows (a convenience, not a security control)
function inStore(r) { return storeFilter === 'All' || r.Store === storeFilter; }
function defStore() { if (STORE_LOCK) return STORE_LOCK; var d = storeFilter !== 'All' ? storeFilter : lsGet('pw_last'); return STORES.indexOf(d) >= 0 ? d : STORES[0]; }
function storeSel(id, cur) { if (STORE_LOCK) return sel('Store', id, [STORE_LOCK], STORE_LOCK); return sel('Store', id, STORES, STORES.indexOf(cur) >= 0 ? cur : defStore()); }
function remStore(st) { if (STORES.indexOf(st) >= 0) lsSet('pw_last', st); }
function stTag(r) { return storeFilter === 'All' && r.Store ? '<span class="tech">' + esc(r.Store) + '</span>' : ''; }
function storeLines(st) {
  var p = PICKUP_POINTS.filter(function (x) { return x.name === st; })[0];
  return p ? p.head.concat(COMPANY.contacts, COMPANY.lines[COMPANY.lines.length - 1]) : COMPANY.lines;
}
var _pst = '';
var demoSeq = { jobs: 5, challans: 1, vendors: 1, buybacks: 2, assets: 2 };

function store(kind) {
  var s = null;
  try { s = kind === 'local' ? window.localStorage : window.sessionStorage; } catch (e) {}
  return {
    get: function (k) { try { return s ? s.getItem(k) : null; } catch (e) { return null; } },
    set: function (k, v) { try { if (s) s.setItem(k, v); } catch (e) {} },
    del: function (k) { try { if (s) s.removeItem(k); } catch (e) {} }
  };
}
