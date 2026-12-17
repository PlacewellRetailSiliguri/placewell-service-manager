/*
 * PLACEWELL SERVICE MANAGER - backend (Google Apps Script) - v2
 *
 * Paste this whole file into: Google Sheet > Extensions > Apps Script.
 *
 * ONE-TIME SETUP (in this order)
 *   1. Edit the three codes inside setAccessCodes() below, then run it once.
 *   2. Run setupSheets() once.
 *   3. Deploy > New deployment > Web app
 *        Execute as: Me      Who has access: Anyone
 *      (Every request must carry a valid access code, so "Anyone" only means
 *       "anyone can knock"; without a code they get nothing.)
 *
 * RECOMMENDED: run setupDailyBackup() once (see the AUTOMATIC BACKUP section below).
 *
 * After you edit this file later, use Deploy > Manage deployments > Edit >
 * New version, otherwise the live app keeps running the old code.
 */

var TZ = 'Asia/Kolkata';
var MAX_BODY = 20000;                 // characters; rejects oversized requests

// ----------------------------------------------------------------------------
// Sheet definitions
// ----------------------------------------------------------------------------
// The stores. Names must match PICKUP_POINTS in index.html exactly (spelling and capitals).
var STORES = ['Hill Cart Road', 'City Centre'];

var CFG = {
  jobs: {
    sheet: 'ServiceJobs', idCol: 'JobID', prefix: 'PW-', start: 1,
    headers: ['JobID', 'Date', 'DueDate', 'Customer', 'Phone', 'Address', 'Product',
      'Brand', 'Serial', 'Problem', 'Technician', 'Estimate', 'FinalAmount', 'Payment',
      'Status', 'DeliveryDate', 'ChallanNo', 'Remarks', 'CreatedByRole', 'CreatedAt', 'UpdatedAt', 'Store'],
    add: ['Date', 'DueDate', 'Customer', 'Phone', 'Address', 'Product', 'Brand', 'Serial',
      'Problem', 'Technician', 'Estimate', 'Remarks', 'Store'],
    update: ['DueDate', 'Customer', 'Phone', 'Address', 'Product', 'Brand', 'Serial', 'Problem',
      'Technician', 'Estimate', 'FinalAmount', 'Payment', 'Status', 'DeliveryDate', 'Remarks', 'Store'],
    required: ['Customer', 'Phone', 'Product'],
    enums: { Status: ['Pending', 'In Progress', 'Delivered'], Payment: ['Due', 'Advance', 'Paid'], Store: STORES },
    fixed: { FinalAmount: '', Payment: 'Due', Status: 'Pending', DeliveryDate: '' },
    defaults: function () { return { Date: today_(), Store: STORES[0] }; },
    afterId: function (rec) { rec.ChallanNo = rec.JobID; }
  },
  challans: {
    sheet: 'Challans', idCol: 'ChallanID', prefix: 'PW-C-', start: 1,
    headers: ['ChallanID', 'Date', 'Customer', 'Phone', 'Address', 'Product', 'Brand', 'Serial',
      'CallType', 'Problem', 'ServiceType', 'JobNo', 'Estimate', 'Advance', 'CreatedByRole',
      'CreatedAt', 'UpdatedAt', 'Store'],
    add: ['Date', 'Customer', 'Phone', 'Address', 'Product', 'Brand', 'Serial', 'CallType',
      'Problem', 'ServiceType', 'JobNo', 'Estimate', 'Advance', 'Store'],
    update: ['Customer', 'Phone', 'Address', 'Product', 'Brand', 'Serial', 'CallType', 'Problem',
      'ServiceType', 'JobNo', 'Estimate', 'Advance', 'Store'],
    required: ['Customer', 'Phone', 'Product'],
    enums: {
      CallType: ['Regular Sales', 'Free Replacement', 'After Rectification', 'Warranty Replace',
        'Given as Standby', 'Stock Transfer'],
      ServiceType: ['Repair', 'Replace', 'Demo', 'Installation', 'AMC'],
      Store: STORES
    },
    fixed: {},
    defaults: function () { return { Date: today_(), Store: STORES[0] }; }
  },
  vendors: {
    sheet: 'VendorJobs', idCol: 'VendorJobID', prefix: 'PW-V-', start: 1,
    headers: ['VendorJobID', 'JobNo', 'SentDate', 'Customer', 'Product', 'Brand', 'Serial',
      'Problem', 'VendorName', 'VendorContact', 'ReceiptNo', 'ExpectedReturn', 'ActualReturn',
      'WorkDone', 'VendorCharge', 'Status', 'CreatedByRole', 'CreatedAt', 'UpdatedAt', 'Store'],
    add: ['JobNo', 'SentDate', 'Customer', 'Product', 'Brand', 'Serial', 'Problem', 'VendorName',
      'VendorContact', 'ReceiptNo', 'ExpectedReturn', 'Store'],
    update: ['ExpectedReturn', 'ReceiptNo', 'VendorContact', 'ActualReturn', 'WorkDone',
      'VendorCharge', 'Status', 'Store'],
    required: ['VendorName', 'Product'],
    enums: { Status: ['At Vendor', 'Received Back', 'Delivered'], Store: STORES },
    fixed: { ActualReturn: '', WorkDone: '', VendorCharge: '', Status: 'At Vendor' },
    defaults: function () { return { SentDate: today_(), Store: STORES[0] }; }
  }
};

var LOG_SHEET = 'ActivityLog';
var LOG_HEADERS = ['Timestamp', 'Role', 'Action', 'Type', 'RecordID', 'Details'];

var FIELD_TYPE = {
  Date: 'date', DueDate: 'date', DeliveryDate: 'date', SentDate: 'date',
  ExpectedReturn: 'date', ActualReturn: 'date',
  Phone: 'phone', VendorContact: 'phone', Serial: 'serial',
  Estimate: 'num', FinalAmount: 'num', Advance: 'num', VendorCharge: 'num'
};
var LONG_FIELDS = { Problem: 1, Remarks: 1, Address: 1, WorkDone: 1 };   // 300 chars; others 120

// What each access level may do.
//   owner : everything, including delete
//   staff : read, add, edit (no delete)
//   tech  : read, and change only Status + Remarks of a service job (cannot mark Delivered)
var TECH_JOB_FIELDS = ['Status', 'Remarks'];

// ----------------------------------------------------------------------------
// ONE-TIME SETUP FUNCTIONS (run these from the Apps Script editor)
// ----------------------------------------------------------------------------

/**
 * Step 1. Put three DIFFERENT codes (8+ characters, letters and numbers) between
 * the quotes, run this function once, then CLEAR the quotes again and save.
 * Only a scrambled (hashed) form is stored; the codes themselves are not.
 */
function setAccessCodes() {
  var OWNER_CODE = '';        // e.g. for Manish
  var STAFF_CODE = '';        // front desk
  var TECH_CODE = '';         // technicians

  var codes = { OWNER: OWNER_CODE, STAFF: STAFF_CODE, TECH: TECH_CODE };
  var seen = {};
  Object.keys(codes).forEach(function (k) {
    var c = codes[k];
    if (!c || c.length < 8) throw new Error(k + ' code must be at least 8 characters.');
    if (seen[c]) throw new Error('The three codes must all be different.');
    seen[c] = true;
  });
  var props = PropertiesService.getScriptProperties();
  var salt = props.getProperty('SALT');
  if (!salt) { salt = Utilities.getUuid(); props.setProperty('SALT', salt); }
  Object.keys(codes).forEach(function (k) {
    props.setProperty('CODE_' + k, hash_(codes[k], salt));
  });
  Logger.log('Access codes saved. Now clear the quotes in setAccessCodes() and save.');
}

/**
 * ONE-TIME after adding the Store column: run setupSheets() first (adds the Store column and
 * dropdown, your data is kept), then run this. Every OLD row that has no Store gets the first
 * store (Hill Cart Road). Change FILL_STORE below if your old records belong elsewhere.
 * New records always get a store from the app.
 */
function fillBlankStores() {
  var FILL_STORE = STORES[0];
  var total = 0;
  Object.keys(CFG).forEach(function (key) {
    var cfg = CFG[key], sh = sheetFor_(cfg), last = sh.getLastRow();
    if (last < 2) return;
    var col = cfg.headers.indexOf('Store') + 1;
    var ids = sh.getRange(2, 1, last - 1, 1).getValues();
    var rng = sh.getRange(2, col, last - 1, 1), vals = rng.getValues(), n = 0;
    vals.forEach(function (r, i) { if (ids[i][0] && !r[0]) { r[0] = FILL_STORE; n++; } });
    if (n) { rng.setNumberFormat('@'); rng.setValues(vals); }
    total += n;
    Logger.log(cfg.sheet + ': ' + n + ' rows set to ' + FILL_STORE);
  });
  Logger.log('Done. ' + total + ' old rows updated.');
}

/** Step 2. Creates the four tabs with headers, text formatting and dropdowns. */
function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(CFG).forEach(function (key) {
    var cfg = CFG[key];
    var sh = ss.getSheetByName(cfg.sheet) || ss.insertSheet(cfg.sheet);
    prepareSheet_(sh, cfg.headers);
    Object.keys(cfg.enums || {}).forEach(function (field) {
      var col = cfg.headers.indexOf(field) + 1;
      var rule = SpreadsheetApp.newDataValidation()
        .requireValueInList(cfg.enums[field], true).setAllowInvalid(false).build();
      sh.getRange(2, col, sh.getMaxRows() - 1, 1).setDataValidation(rule);
    });
  });
  var log = ss.getSheetByName(LOG_SHEET) || ss.insertSheet(LOG_SHEET);
  prepareSheet_(log, LOG_HEADERS);

  var blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  Logger.log('Sheets ready: ' + Object.keys(CFG).map(function (k) { return CFG[k].sheet; }).join(', '));
}

// ----------------------------------------------------------------------------
// AUTOMATIC BACKUP
//   Run setupDailyBackup() once. Every night (about 2 am India time) a full copy of
//   this Sheet is saved into a Drive folder called "Placewell Service Daily Backup". The newest
//   30 copies are kept; older ones go to the Drive bin. Run backupNow() any time
//   for an extra copy (for example before a big change).
//   Backups hold customer details: keep that folder private to the owner.
// ----------------------------------------------------------------------------
var BACKUP_FOLDER = 'Placewell Service Daily Backup';
var BACKUP_KEEP = 30;

function setupDailyBackup() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'backupNow') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('backupNow').timeBased().everyDays(1).atHour(2).inTimezone(TZ).create();
  var name = backupNow();                          // first copy right away, also asks Drive permission
  Logger.log('Daily backup is on. First copy saved as: ' + name);
}

function backupNow() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var folder = backupFolder_();
  var stamp = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd_HHmm');
  var name = ss.getName() + ' - backup ' + stamp;
  DriveApp.getFileById(ss.getId()).makeCopy(name, folder);
  pruneBackups_(folder);
  return name;
}

function backupFolder_() {
  var it = DriveApp.getFoldersByName(BACKUP_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(BACKUP_FOLDER);
}

function pruneBackups_(folder) {
  var files = [], it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(); files.push({ f: f, t: f.getDateCreated().getTime() }); }
  files.sort(function (a, b) { return b.t - a.t; });                // newest first
  files.slice(BACKUP_KEEP).forEach(function (x) { x.f.setTrashed(true); });
}

function prepareSheet_(sh, headers) {
  var maxCols = sh.getMaxColumns();
  if (maxCols < headers.length) sh.insertColumnsAfter(maxCols, headers.length - maxCols);
  // Plain-text format everywhere, so "14/04/26" and "98320-91450" stay exactly as typed.
  sh.getRange(1, 1, sh.getMaxRows(), headers.length).setNumberFormat('@');
  var hr = sh.getRange(1, 1, 1, headers.length);
  hr.setValues([headers]).setBackground('#111820').setFontColor('#f5a800').setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.autoResizeColumns(1, headers.length);
}

// ----------------------------------------------------------------------------
// Web app entry points
// ----------------------------------------------------------------------------
function doGet() {
  return json_({ ok: true, service: 'Placewell Service Manager API', note: 'Use POST with an access code.' });
}

function doPost(e) {
  var out;
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > MAX_BODY) throw user_('Request too large');
    var req;
    try { req = JSON.parse(raw); } catch (x) { throw user_('Bad request'); }
    out = handle_(req || {});
  } catch (err) {
    out = fail_(err);
  }
  return json_(out);
}

function handle_(req) {
  var role = roleFor_(req.code);
  if (!role) {
    Utilities.sleep(1500);                         // slows down code guessing
    var ae = user_('Invalid access code');
    ae.auth = true;
    throw ae;
  }
  switch (req.action) {
    case 'login':
      return { ok: true, role: role };
    case 'getAll':
      return {
        ok: true, role: role,
        jobs: readAll_(CFG.jobs), challans: readAll_(CFG.challans), vendors: readAll_(CFG.vendors)
      };
    case 'add':
      return locked_(function () { return add_(role, req.type, req.data); });
    case 'update':
      return locked_(function () { return update_(role, req.type, req.id, req.data); });
    case 'delete':
      return locked_(function () { return delete_(role, req.type, req.id); });
    default:
      throw user_('Unknown action');
  }
}

// ----------------------------------------------------------------------------
// Operations
// ----------------------------------------------------------------------------
function add_(role, type, data) {
  var cfg = cfgFor_(type);
  if (role === 'tech') throw user_('Your access level cannot add records');
  data = data || {};
  var rec = {};
  cfg.add.forEach(function (k) {
    if (data[k] !== undefined) rec[k] = cleanField_(cfg, k, data[k]);
  });
  cfg.required.forEach(function (k) {
    if (!rec[k]) throw user_(k + ' is required');
  });
  var d = cfg.defaults();
  Object.keys(d).forEach(function (k) { if (rec[k] === undefined || rec[k] === '') rec[k] = d[k]; });
  Object.keys(cfg.fixed).forEach(function (k) { rec[k] = cfg.fixed[k]; });

  var sh = sheetFor_(cfg);
  rec[cfg.idCol] = nextId_(sh, cfg);
  if (cfg.afterId) cfg.afterId(rec);
  rec.CreatedByRole = role;
  rec.CreatedAt = nowIso_();
  rec.UpdatedAt = rec.CreatedAt;

  var row = sh.getLastRow() + 1;
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 100);
  var rng = sh.getRange(row, 1, 1, cfg.headers.length);
  rng.setNumberFormat('@');
  rng.setValues([cfg.headers.map(function (h) { return rec[h] === undefined ? '' : String(rec[h]); })]);

  log_(role, 'ADD', type, rec[cfg.idCol], '');
  return { ok: true, record: stringify_(cfg, rec) };
}

function update_(role, type, id, data) {
  var cfg = cfgFor_(type);
  data = data || {};
  var allowed = cfg.update;
  if (role === 'tech') {
    if (type !== 'jobs') throw user_('Your access level cannot change this');
    allowed = TECH_JOB_FIELDS;
  }
  var keys = Object.keys(data);
  if (!keys.length) throw user_('Nothing to update');
  keys.forEach(function (k) {
    if (allowed.indexOf(k) < 0) throw user_('You cannot change ' + k);
  });
  var clean = {};
  keys.forEach(function (k) { clean[k] = cleanField_(cfg, k, data[k]); });
  cfg.required.forEach(function (k) {
    if (k in clean && !clean[k]) throw user_(k + ' cannot be empty');
  });
  if (role === 'tech' && clean.Status === 'Delivered') {
    throw user_('Only the front desk can mark a job Delivered');
  }
  // Convenience stamps
  if (type === 'jobs' && clean.Status === 'Delivered' && !clean.DeliveryDate) clean.DeliveryDate = today_();
  if (type === 'vendors' && clean.Status === 'Received Back' && !clean.ActualReturn) clean.ActualReturn = today_();

  var sh = sheetFor_(cfg);
  var rowIdx = findRow_(sh, cfg, id);
  if (!rowIdx) throw user_('Record not found (someone may have deleted it)');
  clean.UpdatedAt = nowIso_();
  Object.keys(clean).forEach(function (k) {
    var cell = sh.getRange(rowIdx, cfg.headers.indexOf(k) + 1);
    cell.setNumberFormat('@');
    cell.setValue(String(clean[k]));
  });
  var vals = sh.getRange(rowIdx, 1, 1, cfg.headers.length).getDisplayValues()[0];
  var rec = {};
  cfg.headers.forEach(function (h, i) { rec[h] = vals[i]; });

  log_(role, 'UPDATE', type, id, Object.keys(clean).filter(function (k) { return k !== 'UpdatedAt'; }).join(','));
  return { ok: true, record: rec };
}

function delete_(role, type, id) {
  var cfg = cfgFor_(type);
  if (role !== 'owner') throw user_('Only the owner can delete records');
  var sh = sheetFor_(cfg);
  var rowIdx = findRow_(sh, cfg, id);
  if (!rowIdx) throw user_('Record not found');
  sh.deleteRow(rowIdx);
  log_(role, 'DELETE', type, id, '');
  return { ok: true };
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------
function cfgFor_(type) {
  if (!Object.prototype.hasOwnProperty.call(CFG, type)) throw user_('Unknown record type');
  return CFG[type];
}

function sheetFor_(cfg) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(cfg.sheet);
  if (!sh) throw user_('Sheet "' + cfg.sheet + '" is missing. Run setupSheets() first.');
  return sh;
}

function readAll_(cfg) {
  var sh = sheetFor_(cfg);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var vals = sh.getRange(2, 1, last - 1, cfg.headers.length).getDisplayValues();
  var out = [];
  vals.forEach(function (row) {
    if (!row[0]) return;
    var o = {};
    cfg.headers.forEach(function (h, i) { o[h] = row[i]; });
    out.push(o);
  });
  return out;
}

function nextId_(sh, cfg) {
  var last = sh.getLastRow();
  var max = cfg.start - 1;
  if (last >= 2) {
    sh.getRange(2, 1, last - 1, 1).getValues().forEach(function (r) {
      var m = /(\d+)$/.exec(String(r[0]));
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
  }
  var n = String(max + 1);
  while (n.length < 4) n = '0' + n;
  return cfg.prefix + n;
}

function findRow_(sh, cfg, id) {
  var last = sh.getLastRow();
  if (last < 2 || !id) return 0;
  var ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 2;
  }
  return 0;
}

function cleanField_(cfg, key, val) {
  var type = FIELD_TYPE[key];
  if (type === 'date') return normDate_(val);
  var s = clean_(val, LONG_FIELDS[key] ? 300 : 120);
  if (type === 'phone') return normPhone_(key, s);
  if (type === 'serial') return normSerial_(key, s);
  if (type === 'num') {
    if (s === '') return '';
    var n = Number(s.replace(/,/g, ''));
    if (!isFinite(n) || n < 0 || n > 10000000) throw user_(key + ' must be a valid amount');
    return n;
  }
  if (cfg.enums && cfg.enums[key] && s && cfg.enums[key].indexOf(s) < 0) {
    throw user_('Invalid value for ' + key);
  }
  return s;
}

// Indian mobile: 10 digits starting 6-9 (a leading +91 / 91 / 0 is removed).
// Landline: STD code starting with 0, 10-11 digits in total. Stored as digits only.
function normPhone_(key, s) {
  if (!s) return '';
  var d = s.replace(/\D/g, '');
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  if (d.length === 11 && d.charAt(0) === '0' && /^[6-9]/.test(d.charAt(1))) d = d.slice(1);
  if (/^[6-9]\d{9}$/.test(d)) return d;
  if (/^0\d{9,10}$/.test(d)) return d;
  throw user_(key + ' must be a 10-digit mobile number (or a landline with STD code)');
}

// Serial / IMEI: letters, digits and - / . _ only; 4-30 characters; upper case.
// A 15-digit number is treated as an IMEI and its check digit is verified.
function normSerial_(key, s) {
  if (!s) return '';
  var v = s.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9\-\/._]{3,29}$/.test(v)) throw user_(key + ' must be 4 to 30 letters or digits (no symbols)');
  if (/^\d{15}$/.test(v) && !luhn_(v)) throw user_('IMEI looks wrong. Please check the 15 digits');
  return v;
}

function luhn_(num) {
  var sum = 0;
  for (var i = 0; i < num.length; i++) {
    var n = parseInt(num.charAt(num.length - 1 - i), 10);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

// Strips control characters, trims, and removes leading = or @ so a spreadsheet
// can never read user text as a formula.
function clean_(v, max) {
  if (v === null || v === undefined) return '';
  var s = String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  s = s.replace(/^[=@]+/, '');
  return s.length > max ? s.slice(0, max) : s;
}

// Accepts dd/mm/yy, dd/mm/yyyy or yyyy-mm-dd; always stores dd/mm/yy.
function normDate_(v) {
  var s = clean_(v, 20);
  if (!s) return '';
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  var d, mo, y;
  if (m) { y = m[1]; mo = m[2]; d = m[3]; }
  else {
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(s);
    if (!m) throw user_('Invalid date: ' + s);
    d = m[1]; mo = m[2]; y = m[3];
  }
  d = ('0' + parseInt(d, 10)).slice(-2);
  mo = ('0' + parseInt(mo, 10)).slice(-2);
  if (+d < 1 || +d > 31 || +mo < 1 || +mo > 12) throw user_('Invalid date: ' + s);
  return d + '/' + mo + '/' + String(y).slice(-2);
}

function stringify_(cfg, rec) {
  var o = {};
  cfg.headers.forEach(function (h) { o[h] = rec[h] === undefined ? '' : String(rec[h]); });
  return o;
}

function roleFor_(code) {
  var c = (code === undefined || code === null) ? '' : String(code);
  if (!c) return null;
  var props = PropertiesService.getScriptProperties();
  var salt = props.getProperty('SALT');
  if (!salt) return null;                          // codes not set up yet
  var h = hash_(c, salt);
  var found = null;
  [['owner', 'CODE_OWNER'], ['staff', 'CODE_STAFF'], ['tech', 'CODE_TECH']].forEach(function (p) {
    var stored = props.getProperty(p[1]);
    if (stored && sameText_(h, stored)) found = p[0];
  });
  return found;
}

function hash_(code, salt) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + code);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function sameText_(a, b) {
  var diff = a.length ^ b.length;
  var n = Math.max(a.length, b.length);
  for (var i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function locked_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function today_() { return Utilities.formatDate(new Date(), TZ, 'dd/MM/yy'); }
function nowIso_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss"); }

function log_(role, action, type, id, details) {
  try {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LOG_SHEET);
    if (sh) sh.appendRow([nowIso_(), role, action, type, id, details]);
  } catch (e) { /* logging must never break a save */ }
}

function user_(msg) {
  var e = new Error(msg);
  e.isUser = true;
  return e;
}

function fail_(err) {
  if (err && err.isUser) return { ok: false, error: err.message, auth: !!err.auth };
  console.error(err && err.stack ? err.stack : err);
  return { ok: false, error: 'Server error. Please try again.' };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
