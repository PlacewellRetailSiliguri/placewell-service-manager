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
var BACKEND_VERSION = 'v12.20 buyback-specs 2027-01-02';   // open your /exec link in a browser: it should show this
var MAX_BODY = 20000;                 // characters; rejects oversized requests (normal requests)
var MAX_BODY_PHOTO = 4000000;         // a new job with its 4 intake photos
var PHOTOS_REQUIRED = false;    // false = photos optional (any of the 4 may be sent). Set true to make all 4 compulsory again
var PHOTO_FOLDER = 'Placewell Service Photos';   // created next to the Sheet
var PHOTO_SIDES = ['front', 'back', 'left', 'right'];
var MAX_PHOTO_CHARS = 900000;         // per photo, base64 text

// ----------------------------------------------------------------------------
// Sheet definitions
// ----------------------------------------------------------------------------
// The stores. Names must match PICKUP_POINTS in index.html exactly (spelling and capitals).
var STORES = ['Hill Cart Road', 'City Centre'];

var GST_RATE = 0.18;                  // added to online payments only. Must match GST_RATE in index.html.

var CFG = {
  jobs: {
    sheet: 'ServiceJobs', idCol: 'JobID', prefix: 'PW-', start: 1,
    headers: ['JobID', 'Date', 'DueDate', 'Customer', 'Phone', 'Address', 'Product',
      'Brand', 'Serial', 'Problem', 'Technician', 'Estimate', 'FinalAmount', 'Payment',
      'Status', 'DeliveryDate', 'ChallanNo', 'Remarks', 'CreatedByRole', 'CreatedAt', 'UpdatedAt', 'Store',
      'Model', 'IDType', 'Warranty', 'PartCheck', 'JobSheet', 'PaymentMode', 'GST',
      'Landmark', 'City', 'District', 'State', 'Pincode', 'Email', 'ReadyDate', 'LastReminder', 'PhotoFolder',
      'PurchaseBillNo', 'PurchaseDate', 'Antivirus', 'AMC', 'RenewDate', 'AVEngineer', 'Outcome', 'ServiceCharge', 'PartsCost', 'UpiRef', 'OtpPhone', 'HoldReason'],
    photos: true,
    add: ['Date', 'DueDate', 'Customer', 'Phone', 'Address', 'Product', 'Brand', 'Serial',
      'Problem', 'Technician', 'Estimate', 'Remarks', 'Store', 'Model', 'IDType', 'Warranty',
      'Landmark', 'City', 'District', 'State', 'Pincode', 'Email', 'PurchaseBillNo', 'PurchaseDate', 'Antivirus', 'AMC', 'AVEngineer', 'OtpPhone'],
    update: ['Date', 'DueDate', 'Customer', 'Phone', 'Address', 'Product', 'Brand', 'Serial', 'Problem',
      'Technician', 'Estimate', 'FinalAmount', 'Payment', 'Status', 'DeliveryDate', 'Remarks', 'Store',
      'Model', 'IDType', 'Warranty', 'PartCheck', 'JobSheet', 'PaymentMode',
      'Landmark', 'City', 'District', 'State', 'Pincode', 'Email', 'ReadyDate', 'LastReminder', 'PurchaseBillNo', 'PurchaseDate', 'Antivirus', 'AMC', 'RenewDate', 'AVEngineer', 'Outcome', 'ServiceCharge', 'PartsCost', 'UpiRef', 'OtpPhone', 'HoldReason'],
    required: ['Customer', 'Phone', 'Product'],
    enums: { Outcome: ['Repaired', 'Unrepaired'], Status: ['Pending', 'In Progress', 'On Hold', 'Delivered'], Payment: ['Due', 'Advance', 'Paid'], Store: STORES,
      IDType: ['IMEI', 'Serial'], Warranty: ['In Warranty', 'Out of Warranty'], JobSheet: ['Yes'], PaymentMode: ['Cash', 'UPI', 'Credit Card', 'Debit Card'] },
    fixed: { FinalAmount: '', Payment: 'Due', Status: 'Pending', DeliveryDate: '' },
    defaults: function () { return { Date: today_(), Store: STORES[0] }; },
    afterId: function (rec) { rec.ChallanNo = rec.JobID; }
  },
  challans: {
    sheet: 'Challans', idCol: 'ChallanID', prefix: 'PW-C-', start: 1,
    headers: ['ChallanID', 'Date', 'Customer', 'Phone', 'Address', 'Product', 'Brand', 'Serial',
      'CallType', 'Problem', 'ServiceType', 'JobNo', 'Estimate', 'Advance', 'CreatedByRole',
      'CreatedAt', 'UpdatedAt', 'Store', 'Model', 'IDType',
      'Landmark', 'City', 'District', 'State', 'Pincode', 'Email', 'PhotoFolder'],
    photos: true,
    add: ['Date', 'Customer', 'Phone', 'Address', 'Product', 'Brand', 'Serial', 'CallType',
      'Problem', 'ServiceType', 'JobNo', 'Estimate', 'Advance', 'Store', 'Model', 'IDType',
      'Landmark', 'City', 'District', 'State', 'Pincode', 'Email'],
    update: ['Date', 'Customer', 'Phone', 'Address', 'Product', 'Brand', 'Serial', 'CallType', 'Problem',
      'ServiceType', 'JobNo', 'Estimate', 'Advance', 'Store', 'Model', 'IDType',
      'Landmark', 'City', 'District', 'State', 'Pincode', 'Email'],
    required: ['Customer', 'Phone', 'Product'],
    enums: {
      CallType: ['Regular Sales', 'Free Replacement', 'After Rectification', 'Warranty Replace',
        'Given as Standby', 'Stock Transfer'],
      ServiceType: ['Repair', 'Replace', 'Demo', 'Installation', 'AMC'],
      Store: STORES,
      IDType: ['IMEI', 'Serial']
    },
    fixed: {},
    defaults: function () { return { Date: today_(), Store: STORES[0] }; }
  },
  vendors: {
    sheet: 'VendorJobs', idCol: 'VendorJobID', prefix: 'PW-V-', start: 1,
    headers: ['VendorJobID', 'JobNo', 'SentDate', 'Customer', 'Product', 'Brand', 'Serial',
      'Problem', 'VendorName', 'VendorContact', 'ReceiptNo', 'ExpectedReturn', 'ActualReturn',
      'WorkDone', 'VendorCharge', 'Status', 'CreatedByRole', 'CreatedAt', 'UpdatedAt', 'Store', 'VendorAddress', 'ChargeReason'],
    add: ['JobNo', 'SentDate', 'Customer', 'Product', 'Brand', 'Serial', 'Problem', 'VendorName',
      'VendorContact', 'ReceiptNo', 'ExpectedReturn', 'Store', 'VendorAddress', 'VendorCharge', 'ChargeReason'],
    update: ['ExpectedReturn', 'ReceiptNo', 'VendorContact', 'ActualReturn', 'WorkDone',
      'VendorCharge', 'Status', 'Store', 'VendorAddress', 'JobNo', 'SentDate', 'Customer', 'Product',
      'Brand', 'Serial', 'Problem', 'VendorName', 'ChargeReason'],
    required: ['VendorName', 'Product'],
    enums: { Status: ['At Vendor', 'Received Back', 'Delivered'], Store: STORES },
    fixed: { ActualReturn: '', WorkDone: '', Status: 'At Vendor' },
    defaults: function () { return { SentDate: today_(), Store: STORES[0] }; }
  },
  // Second-hand devices bought from customers and sold again
  buybacks: {
    sheet: 'BuyBacks', idCol: 'BuyBackID', prefix: 'PW-B-', start: 1,
    headers: ['BuyBackID', 'Date', 'Store', 'Category', 'SellerName', 'SellerPhone', 'SellerIDType', 'SellerIDNo',
      'Brand', 'Model', 'IDType', 'Serial', 'Processor', 'RAM', 'Storage', 'Screen', 'Graphics', 'OS',
      'Condition', 'Accessories', 'Notes', 'PricePaid', 'PayMode', 'AskingPrice', 'Status',
      'SoldDate', 'BuyerName', 'BuyerPhone', 'SalePrice', 'SaleWarranty', 'CreatedByRole', 'CreatedAt', 'UpdatedAt', 'UseStatus', 'AssignedTo', 'StorageType', 'Colour', 'BatteryHealth', 'Connectivity', 'PrinterType', 'PrintFunction', 'ColourMode', 'PageCount'],
    add: ['Date', 'Store', 'Category', 'SellerName', 'SellerPhone', 'SellerIDType', 'SellerIDNo',
      'Brand', 'Model', 'IDType', 'Serial', 'Processor', 'RAM', 'Storage', 'Screen', 'Graphics', 'OS',
      'Condition', 'Accessories', 'Notes', 'PricePaid', 'PayMode', 'AskingPrice', 'UseStatus', 'AssignedTo', 'StorageType', 'Colour', 'BatteryHealth', 'Connectivity', 'PrinterType', 'PrintFunction', 'ColourMode', 'PageCount'],
    update: ['Date', 'Category', 'SellerName', 'SellerPhone', 'SellerIDType', 'SellerIDNo',
      'Brand', 'Model', 'IDType', 'Serial', 'Processor', 'RAM', 'Storage', 'Screen', 'Graphics', 'OS',
      'Condition', 'Accessories', 'Notes', 'PricePaid', 'PayMode', 'AskingPrice', 'Status',
      'SoldDate', 'BuyerName', 'BuyerPhone', 'SalePrice', 'SaleWarranty', 'Store', 'UseStatus', 'AssignedTo', 'StorageType', 'Colour', 'BatteryHealth', 'Connectivity', 'PrinterType', 'PrintFunction', 'ColourMode', 'PageCount'],
    required: ['SellerName', 'SellerPhone', 'Category', 'Model', 'PricePaid'],
    enums: {
      Category: ['Laptop', 'Desktop', 'Mobile', 'Tablet', 'Printer', 'Other'],
      StorageType: ['SSD NVMe', 'SSD SATA', 'HDD', 'SSD + HDD', 'eMMC'],
      PrinterType: ['Inkjet', 'Ink tank', 'Laser', 'Dot matrix', 'Thermal'],
      PrintFunction: ['Print only', 'Print + Scan + Copy', 'Print + Scan + Copy + Fax'],
      ColourMode: ['Black & white', 'Colour'],
      SellerIDType: ['Aadhaar', 'PAN', 'Voter ID', 'Driving Licence', 'Passport', 'Other'],
      Condition: ['Excellent', 'Good', 'Fair', 'Poor'],
      PayMode: ['Cash', 'UPI', 'Bank transfer'],
      Status: ['In Stock', 'Sold'],
      UseStatus: ['In use', 'Assigned'],
      IDType: ['IMEI', 'Serial'],
      Store: STORES
    },
    fixed: { Status: 'In Stock', SoldDate: '', BuyerName: '', BuyerPhone: '', SalePrice: '', SaleWarranty: '' },   // UseStatus / AssignedTo are free to set when the device is kept for the shop's own use
    defaults: function () { return { Date: today_(), Store: STORES[0] }; }
  },
  // The shop's own office systems: computers, printers, CCTV, routers ...
  assets: {
    sheet: 'OfficeAssets', idCol: 'AssetID', prefix: 'PW-A-', start: 1,
    headers: ['AssetID', 'Store', 'Category', 'Name', 'Brand', 'Serial', 'AssignedTo', 'Location', 'Processor', 'RAM', 'Storage', 'OS',
      'PurchaseDate', 'Cost', 'WarrantyUntil', 'Status', 'Notes', 'CreatedByRole', 'CreatedAt', 'UpdatedAt'],
    add: ['Store', 'Category', 'Name', 'Brand', 'Serial', 'AssignedTo', 'Location', 'Processor', 'RAM', 'Storage', 'OS',
      'PurchaseDate', 'Cost', 'WarrantyUntil', 'Status', 'Notes'],
    update: ['Store', 'Category', 'Name', 'Brand', 'Serial', 'AssignedTo', 'Location', 'Processor', 'RAM', 'Storage', 'OS',
      'PurchaseDate', 'Cost', 'WarrantyUntil', 'Status', 'Notes'],
    required: ['Category', 'Name'],
    enums: {
      Category: ['Desktop', 'Laptop', 'Printer', 'Network / Router', 'CCTV / DVR', 'Phone / Tablet', 'UPS / Power', 'Other'],
      Status: ['In use', 'Spare', 'Under repair', 'Retired'],
      Store: STORES
    },
    fixed: {},
    defaults: function () { return { Store: STORES[0], Status: 'In use' }; }
  }
};

var LOG_SHEET = 'ActivityLog';
var LOG_HEADERS = ['Timestamp', 'Role', 'Action', 'Type', 'RecordID', 'Details'];

var FIELD_TYPE = {
  Date: 'date', DueDate: 'date', DeliveryDate: 'date', SentDate: 'date',
  ExpectedReturn: 'date', ActualReturn: 'date', ReadyDate: 'date', LastReminder: 'date', PurchaseDate: 'date', RenewDate: 'date',
  Phone: 'phone', OtpPhone: 'phone', SellerPhone: 'phone', BuyerPhone: 'phone', VendorContact: 'phone', Serial: 'serial', Pincode: 'pin', Email: 'email',
  Estimate: 'num', FinalAmount: 'num', Advance: 'num', VendorCharge: 'num', Antivirus: 'num', AMC: 'num', ServiceCharge: 'num', PartsCost: 'num', PricePaid: 'num', AskingPrice: 'num', SalePrice: 'num', SoldDate: 'date', Cost: 'num', WarrantyUntil: 'date', UpiRef: 'upiref'
};
var LONG_FIELDS = { Problem: 1, Remarks: 1, Address: 1, WorkDone: 1, Notes: 1 };   // 300 chars; others 120

// What each access level may do.
//   owner : everything, including delete
//   staff : read, add, edit (no delete)
//   tech  : read, and change only Status, Remarks, the part check and the Ready date of a service job (cannot mark Delivered)
var TECH_JOB_FIELDS = ['Status', 'Remarks', 'PartCheck', 'ReadyDate'];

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
    props.deleteProperty('PLAIN_' + k); props.deleteProperty('LAST_' + k);   // forget the remembered old code
  });
  Logger.log('Access codes saved. Now clear the quotes in setAccessCodes() and save.');
}

/**
 * OPTIONAL. Store-locked logins: a code that only sees and changes ONE store (for example City Centre
 * staff who must not see Hill Cart Road). Put a code between the quotes for the ones you want, run this
 * once, then CLEAR the quotes again and save. Leave a line empty to skip it. Codes need 8+ characters and
 * must be different from every other code. Run setAccessCodes first (it creates the salt). Never run it
 * with the quotes still filled in the saved file.
 */
function setStoreCodes() {
  var CODES = {
    'City Centre':     { STAFF: '', TECH: '' },
    'Hill Cart Road':  { STAFF: '', TECH: '' }
  };
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SALT')) throw new Error('Run setAccessCodes first.');
  var salt = props.getProperty('SALT'), seen = {}, todo = [];
  Object.keys(CODES).forEach(function (store) {
    var i = STORES.indexOf(store);
    if (i < 0) throw new Error('Unknown store: ' + store);
    ['STAFF', 'TECH'].forEach(function (k) {
      var c = CODES[store][k];
      if (!c) return;
      if (c.length < 8) throw new Error(store + ' ' + k + ' code must be at least 8 characters.');
      if (seen[c]) throw new Error('All codes must be different.');
      seen[c] = true;
      if (accessFor_(c)) throw new Error(store + ' ' + k + ' code is already used by another login. Choose a different one.');
      todo.push(['CODE_' + k + '_S' + i, hash_(c, salt), store + ' ' + k]);
    });
  });
  if (!todo.length) throw new Error('Put at least one code between the quotes.');
  todo.forEach(function (t) { props.setProperty(t[0], t[1]); props.deleteProperty(t[0].replace('CODE_', 'PLAIN_')); props.deleteProperty(t[0].replace('CODE_', 'LAST_')); Logger.log('Saved: ' + t[2]); });
  Logger.log('Store codes saved. Now clear the quotes in setStoreCodes() and save.');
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
  loginSheet_();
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
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('BACKUP_ON') === null) p.setProperty('BACKUP_ON', '1');
  applyTriggers_();                                // schedule comes from Settings (default 2 am)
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
  PropertiesService.getScriptProperties().setProperty('LAST_BACKUP', nowIso_());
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

// ----------------------------------------------------------------------------
// SETTINGS (owner changes these inside the app) + DAILY REPORT EMAIL
//   Backup time and report time are whole hours (Google runs a timed job somewhere
//   inside the chosen hour). Settings are kept in Script Properties.
// ----------------------------------------------------------------------------
var REVIEW_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(google\.com|g\.page|g\.co|goo\.gl|share\.google)\//i;
function reviewLinks_() {
  try { var o = JSON.parse(PropertiesService.getScriptProperties().getProperty('REVIEW_LINKS') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
}
function scopedLinks_(o) { if (!SCOPE_) return o; var r = {}; if (o[SCOPE_]) r[SCOPE_] = o[SCOPE_]; return r; }
function cleanReviewLinks_(v) {
  var out = {};
  if (!v || typeof v !== 'object') throw user_('Bad review links');
  var keys = Object.keys(v);
  if (keys.length > 10) throw user_('Too many review links');
  keys.forEach(function (k) {
    var u = String(v[k] == null ? '' : v[k]).trim();
    if (!u) return;
    if (STORES.indexOf(k) < 0) throw user_('Unknown store: ' + String(k).slice(0, 30));
    if (u.length > 300 || !REVIEW_HOSTS.test(u)) throw user_('The review link for ' + k + ' must be a Google link (https://g.page/..., https://search.google.com/... or https://maps.app.goo.gl/...)');
    out[k] = u;
  });
  return out;
}
var SETTING_DEFAULTS = { BACKUP_ON: '1', BACKUP_HOUR: '2', REPORT_ON: '0', REPORT_HOUR: '21', REPORT_TO: '' };

function getSettings_() {
  var p = PropertiesService.getScriptProperties(), o = {};
  Object.keys(SETTING_DEFAULTS).forEach(function (k) {
    var v = p.getProperty(k); o[k] = v === null ? SETTING_DEFAULTS[k] : v;
  });
  return {
    backupOn: o.BACKUP_ON === '1', backupHour: parseInt(o.BACKUP_HOUR, 10),
    reportOn: o.REPORT_ON === '1', reportHour: parseInt(o.REPORT_HOUR, 10), reportTo: o.REPORT_TO,
    reviewLinks: reviewLinks_(),
    lastBackup: p.getProperty('LAST_BACKUP') || '', lastReport: p.getProperty('LAST_REPORT') || '',
    sheetName: SpreadsheetApp.getActiveSpreadsheet().getName(), sheetUrl: SpreadsheetApp.getActiveSpreadsheet().getUrl()
  };
}

function hour_(v, label) {
  var n = Number(v);
  if (v === '' || v === null || v === undefined || !isFinite(n) || n % 1 !== 0 || n < 0 || n > 23) {
    throw user_(label + ' must be an hour between 0 and 23');
  }
  return n;
}

function emails_(v) {
  var list = String(v || '').split(/[,;\s]+/).filter(function (x) { return x; });
  if (list.length > 3) throw user_('Use at most 3 email addresses');
  list.forEach(function (x) {
    if (x.length > 100 || !/^[^\s@,;<>"']+@[^\s@,;<>"']+\.[^\s@,;<>"']+$/.test(x)) throw user_('"' + x.slice(0, 40) + '" is not a valid email address');
  });
  return list.join(',');
}

function setSettings_(role, d) {
  if (role !== 'owner') throw user_('Only the owner can change settings');
  d = d || {};
  var backupHour = hour_(d.backupHour, 'Backup time');
  var reportHour = hour_(d.reportHour, 'Report time');
  var to = emails_(d.reportTo);
  var reportOn = d.reportOn === true || d.reportOn === 'true';
  var revClean = d.reviewLinks !== undefined ? cleanReviewLinks_(d.reviewLinks) : null;
  if (reportOn && !to) throw user_('Add at least one email address for the daily report');
  var p = PropertiesService.getScriptProperties();
  p.setProperty('BACKUP_ON', d.backupOn === true || d.backupOn === 'true' ? '1' : '0');
  p.setProperty('BACKUP_HOUR', String(backupHour));
  p.setProperty('REPORT_ON', reportOn ? '1' : '0');
  p.setProperty('REPORT_HOUR', String(reportHour));
  p.setProperty('REPORT_TO', to);
  if (revClean) p.setProperty('REVIEW_LINKS', JSON.stringify(revClean));
  applyTriggers_();
  log_(role, 'SETTINGS', 'settings', '', 'backup ' + (getSettings_().backupOn ? 'on@' + backupHour : 'off') + ', report ' + (reportOn ? 'on@' + reportHour : 'off'));
  return { ok: true, settings: getSettings_() };
}

// Replaces the timed jobs so they match the saved settings.
function applyTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var h = t.getHandlerFunction();
    if (h === 'backupNow' || h === 'sendDailyReport') ScriptApp.deleteTrigger(t);
  });
  var s = getSettings_();
  if (s.backupOn) ScriptApp.newTrigger('backupNow').timeBased().everyDays(1).atHour(s.backupHour).inTimezone(TZ).create();
  if (s.reportOn && s.reportTo) ScriptApp.newTrigger('sendDailyReport').timeBased().everyDays(1).atHour(s.reportHour).inTimezone(TZ).create();
}

/** Run from the editor: shows which Google Sheet THIS script saves into (open View > Logs / Execution log). */
function whereAmI() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var jobs = ss.getSheetByName(CFG.jobs.sheet), n = jobs ? Math.max(0, jobs.getLastRow() - 1) : 0;
  Logger.log('This script saves into the Sheet: "' + ss.getName() + '"');
  Logger.log('Open it here: ' + ss.getUrl());
  Logger.log('Service jobs in it right now: ' + n);
}

/** Run once from the editor after pasting this code: it asks Google for the "send email" permission. */
function authorizeEmail() {
  MailApp.getRemainingDailyQuota();
  Logger.log('Email permission is ready. You can now use the daily report from the app.');
}

function parseDMY_(s) {
  var m = /^(\d{2})\/(\d{2})\/(\d{2})$/.exec(String(s || ''));
  return m ? new Date(2000 + Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}
function htmlEsc_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Builds the report from the Sheet. No phone numbers or customer names are included.
function buildReport_() {
  var today = today_(), t0 = parseDMY_(today);
  var jobs = readAll_(CFG.jobs), chal = readAll_(CFG.challans), ven = readAll_(CFG.vendors);
  var groups = STORES.slice(); 
  var hasBlank = jobs.concat(chal, ven).some(function (r) { return STORES.indexOf(r.Store) < 0; });
  if (hasBlank) groups.push('No store');
  function g(r) { return STORES.indexOf(r.Store) >= 0 ? r.Store : 'No store'; }
  var M = groups.map(function (name) {
    var J = jobs.filter(function (j) { return g(j) === name; });
    var open = J.filter(function (j) { return j.Status !== 'Delivered'; });
    var over = open.filter(function (j) { var d = parseDMY_(j.DueDate); return d && d < t0; });
    var delivered = J.filter(function (j) { return j.DeliveryDate === today; });
    var readyOld = open.filter(function (j) { var d = parseDMY_(j.ReadyDate); return d && (t0 - d) / 86400000 >= 7; });
    var stuck = open.filter(function (j) { var d = parseDMY_(j.Date); return j.Status === 'Pending' && d && (t0 - d) / 86400000 >= 7; });
    return {
      name: name,
      received: J.filter(function (j) { return j.Date === today; }).length,
      delivered: delivered.length,
      billed: delivered.reduce(function (a, j) { return a + (j.Outcome === 'Unrepaired' ? (Number(j.ServiceCharge) || 0) : (Number(j.FinalAmount) || 0)) + (Number(j.Antivirus) || 0) + (Number(j.AMC) || 0) + (Number(j.GST) || 0); }, 0),
      open: open.length, overdue: over.length, readyOld: readyOld.length, stuck: stuck.length,
      payPending: J.filter(function (j) { return j.Status === 'Delivered' && j.Payment !== 'Paid'; }).length,
      challans: chal.filter(function (c) { return g(c) === name && c.Date === today; }).length,
      atVendor: ven.filter(function (v) { return g(v) === name && v.Status === 'At Vendor'; }).length
    };
  });
  var rows = [['Jobs received today', 'received'], ['Jobs delivered today', 'delivered'], ['Billed on jobs delivered today, incl. GST (Rs.)', 'billed'],
    ['Challans issued today', 'challans'], ['Open jobs (not delivered)', 'open'], ['Overdue jobs', 'overdue'], ['Ready but not collected 7+ days', 'readyOld'], ['Still Pending 7+ days after receipt', 'stuck'],
    ['Delivered, payment pending', 'payPending'], ['Items at vendors', 'atVendor']];
  var late = jobs.filter(function (j) { var d = parseDMY_(j.DueDate); return j.Status !== 'Delivered' && d && d < t0; })
    .map(function (j) { return { j: j, days: Math.round((t0 - parseDMY_(j.DueDate)) / 86400000) }; })
    .sort(function (a, b) { return b.days - a.days; });
  var shown = late.slice(0, 15);
  var risk = jobs.filter(function (j) { var r = parseDMY_(j.ReadyDate), d = parseDMY_(j.Date); return j.Status !== 'Delivered' && r && d && (t0 - d) / 86400000 >= 20; })
    .map(function (j) { return { j: j, age: Math.round((t0 - parseDMY_(j.Date)) / 86400000) }; }).sort(function (a, b) { return b.age - a.age; }).slice(0, 15);

  var text = 'Placewell service report, ' + today + '\n\n';
  rows.forEach(function (r) {
    var tot = 0, parts = M.map(function (m) { tot += m[r[1]]; return m.name + ': ' + m[r[1]]; });
    text += r[0] + ': ' + tot + (M.length > 1 ? '  (' + parts.join(', ') + ')' : '') + '\n';
  });
  text += '\nMost overdue jobs' + (late.length > shown.length ? ' (showing ' + shown.length + ' of ' + late.length + ')' : '') + ':\n';
  text += shown.length ? shown.map(function (x) { return x.j.JobID + ' | ' + (STORES.indexOf(x.j.Store) >= 0 ? x.j.Store : '-') + ' | ' + x.j.Product + ' | due ' + x.j.DueDate + ' | ' + x.days + ' days late'; }).join('\n') : 'None';
  text += '\n\nReady, uncollected, 20+ days since receipt (25-day rule):\n';
  text += risk.length ? risk.map(function (x) { return x.j.JobID + ' | ' + (STORES.indexOf(x.j.Store) >= 0 ? x.j.Store : '-') + ' | ' + x.j.Product + ' | ' + x.age + ' days since receipt'; }).join('\n') : 'None';
  text += '\n\nThis is an automatic email from your Placewell Service Manager Sheet.';

  var th = 'style="text-align:left;padding:6px 10px;background:#131311;color:#FF9800;font-size:12px"';
  var td = 'style="padding:6px 10px;border-bottom:1px solid #ddd;font-size:13px"';
  var html = '<div style="font-family:Arial,sans-serif;max-width:640px"><h2 style="margin:0 0 4px">Placewell service report</h2><div style="color:#666;margin-bottom:12px">' + htmlEsc_(today) + '</div>' +
    '<table style="border-collapse:collapse;width:100%"><tr><th ' + th + '></th>' + M.map(function (m) { return '<th ' + th + '>' + htmlEsc_(m.name) + '</th>'; }).join('') + '<th ' + th + '>Total</th></tr>' +
    rows.map(function (r) {
      var tot = 0; var cells = M.map(function (m) { tot += m[r[1]]; return '<td ' + td + '>' + m[r[1]] + '</td>'; }).join('');
      return '<tr><td ' + td + '>' + htmlEsc_(r[0]) + '</td>' + cells + '<td ' + td + '><b>' + tot + '</b></td></tr>';
    }).join('') + '</table>' +
    '<h3 style="margin:18px 0 6px">Most overdue jobs' + (late.length > shown.length ? ' (showing ' + shown.length + ' of ' + late.length + ')' : '') + '</h3>' +
    (shown.length ? '<table style="border-collapse:collapse;width:100%"><tr><th ' + th + '>Job</th><th ' + th + '>Store</th><th ' + th + '>Product</th><th ' + th + '>Due</th><th ' + th + '>Days late</th></tr>' +
      shown.map(function (x) { return '<tr><td ' + td + '>' + htmlEsc_(x.j.JobID) + '</td><td ' + td + '>' + htmlEsc_(STORES.indexOf(x.j.Store) >= 0 ? x.j.Store : '-') + '</td><td ' + td + '>' + htmlEsc_(x.j.Product) + '</td><td ' + td + '>' + htmlEsc_(x.j.DueDate) + '</td><td ' + td + '>' + x.days + '</td></tr>'; }).join('') + '</table>' : '<div>None</div>') +
    '<h3 style="margin:18px 0 6px">Ready, uncollected, 20+ days since receipt (25-day rule)</h3>' +
    (risk.length ? '<table style="border-collapse:collapse;width:100%"><tr><th ' + th + '>Job</th><th ' + th + '>Store</th><th ' + th + '>Product</th><th ' + th + '>Days since receipt</th></tr>' +
      risk.map(function (x) { return '<tr><td ' + td + '>' + htmlEsc_(x.j.JobID) + '</td><td ' + td + '>' + htmlEsc_(STORES.indexOf(x.j.Store) >= 0 ? x.j.Store : '-') + '</td><td ' + td + '>' + htmlEsc_(x.j.Product) + '</td><td ' + td + '>' + x.age + '</td></tr>'; }).join('') + '</table>' : '<div>None</div>') +
    '<p style="color:#888;font-size:11px;margin-top:18px">Automatic email from your Placewell Service Manager Sheet. It lists job numbers and products only, no customer names or phone numbers.</p></div>';
  return { subject: 'Placewell service report ' + today, text: text, html: html };
}

// Called by the timed job, and by "Send test report now" in the app.
function sendDailyReport() {
  var s = getSettings_();
  if (!s.reportTo) return '';
  var rep = buildReport_();
  MailApp.sendEmail({ to: s.reportTo, subject: rep.subject, body: rep.text, htmlBody: rep.html, name: 'Placewell Service Manager' });
  PropertiesService.getScriptProperties().setProperty('LAST_REPORT', nowIso_());
  return s.reportTo;
}

function sendReportNow_(role) {
  if (role !== 'owner') throw user_('Only the owner can send the report');
  if (!getSettings_().reportTo) throw user_('Save an email address first');
  var to;
  try { to = sendDailyReport(); }
  catch (e) { throw user_('Could not send the email. First time? Open Apps Script, run authorizeEmail once, approve the permission, then try again.'); }
  log_(role, 'REPORT', 'settings', '', 'test report sent');
  return { ok: true, sentTo: to, settings: getSettings_() };
}

function backupNow_(role) {
  if (role !== 'owner') throw user_('Only the owner can run a backup');
  var name;
  try { name = backupNow(); }
  catch (e) { throw user_('Backup failed. First time? Open Apps Script, run setupDailyBackup once and approve Drive access.'); }
  log_(role, 'BACKUP', 'settings', '', name);
  return { ok: true, name: name, settings: getSettings_() };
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
  return json_({ ok: true, service: 'Placewell Service Manager API', version: BACKEND_VERSION, note: 'Use POST with an access code.' });
}

function doPost(e) {
  var out;
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > MAX_BODY_PHOTO) throw user_('Request too large');
    var req;
    try { req = JSON.parse(raw); } catch (x) { throw user_('Bad request'); }
    if (raw.length > MAX_BODY && !(req && req.action === 'add' && (req.type === 'jobs' || req.type === 'challans') && req.data && req.data.Photos)) throw user_('Request too large');
    out = handle_(req || {});
  } catch (err) {
    out = fail_(err);
  }
  return json_(out);
}

function handle_(req) {
  var acc = accessFor_(req.code), role = acc && acc.role;
  SCOPE_ = acc ? acc.store : '';
  if (!role) {
    if (req.action === 'login') noteLogin_(null, req, 'Wrong code');
    Utilities.sleep(1500);                         // slows down code guessing
    var ae = user_('Invalid access code');
    ae.auth = true;
    throw ae;
  }
  if (acc.key !== 'OWNER' && blockedKeys_().indexOf(acc.key) >= 0) {
    if (req.action === 'login') noteLogin_(acc, req, 'Blocked');
    var be = user_('This login has been blocked by the Admin');
    be.auth = true;
    throw be;
  }
  switch (req.action) {
    case 'login':
      noteLogin_(acc, req, 'OK');
      return { ok: true, role: role, store: SCOPE_ };
    case 'getAccess':
      if (role !== 'owner') throw user_('Only the owner can see access');
      return { ok: true, access: getAccess_() };
    case 'setAccessActive':
      if (role !== 'owner') throw user_('Only the owner can block or unblock a login');
      return setAccessActive_(req.key, req.active);
    case 'getAll':
      touchSeen_(acc);
      return {
        ok: true, role: role, store: SCOPE_, reviewLinks: scopedLinks_(reviewLinks_()),
        jobs: maskCost_(role, scoped_(readAll_(CFG.jobs))), challans: scoped_(readAll_(CFG.challans)), vendors: scoped_(readAll_(CFG.vendors)),
        buybacks: role === 'tech' ? [] : scoped_(readAll_(CFG.buybacks)),   // technicians do not see second-hand purchases
        assets: role === 'tech' ? [] : maskAssetCost_(role, scoped_(readAll_(CFG.assets)))   // office systems: front desk and owner; cost is owner only
      };
    case 'getSettings':
      if (role !== 'owner') throw user_('Only the owner can open settings');
      return { ok: true, settings: getSettings_() };
    case 'setSettings':
      return setSettings_(role, req.data);
    case 'sendReportNow':
      return sendReportNow_(role);
    case 'backupNow':
      return backupNow_(role);
    case 'getPhotos':
      return getPhotos_(req.type, req.id);
    case 'importJobs':
      return locked_(function () { return importJobs_(role, req.rows); });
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
    if (data[k] !== undefined) rec[k] = cleanField_(cfg, k, data[k], data.IDType);
  });
  cfg.required.forEach(function (k) {
    if (rec[k] === '' || rec[k] == null || rec[k] === false) throw user_(k + ' is required');   // 0 is a valid amount
  });
  if (type === 'jobs' || type === 'challans') {
    checkIdentity_(rec.Customer, rec.Phone, rec.Email, null, role === 'owner' && data.ForceShared === 'Yes');
  }
  if (type === 'jobs' && rec.Warranty === 'In Warranty' && (!rec.PurchaseBillNo || !rec.PurchaseDate)) throw user_('In Warranty: enter the Purchase Bill No. and Purchase Date');
  if (type === 'jobs' && (Number(rec.Antivirus) || 0) > 0 && !String(rec.AVEngineer || '').trim()) throw user_('Antivirus: enter the engineer who installed it');
  if (type === 'buybacks') checkUse_(rec);
  if (SCOPE_) rec.Store = SCOPE_;                  // a store-locked login can only create records for its own store
  var photos = cfg.photos ? checkPhotos_(data.Photos) : null;
  var d = cfg.defaults();
  Object.keys(d).forEach(function (k) { if (rec[k] === undefined || rec[k] === '') rec[k] = d[k]; });
  Object.keys(cfg.fixed).forEach(function (k) { rec[k] = cfg.fixed[k]; });

  var sh = sheetFor_(cfg);
  rec[cfg.idCol] = nextId_(sh, cfg);
  if (cfg.afterId) cfg.afterId(rec);
  if (photos) rec.PhotoFolder = savePhotos_(rec[cfg.idCol], photos);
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

// Owner only: add many past jobs at once (from an Excel / CSV sheet). Each row goes through the same
// checks as a normal New Job; a bad row is reported and the others still go in. Photos are not needed.
function importJobs_(role, rows) {
  if (role !== 'owner') throw user_('Only the owner can import');
  if (!rows || !rows.length) throw user_('Nothing to import');
  if (rows.length > 15) throw user_('Import at most 15 rows in one request');
  var cfg = cfgFor_('jobs'), sh = sheetFor_(cfg), H = cfg.headers;
  var ix = function (k) { return H.indexOf(k); };
  var existing = {};
  if (sh.getLastRow() >= 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, H.length).getDisplayValues().forEach(function (r) {
      existing[[r[ix('Phone')], String(r[ix('Product')]).toLowerCase(), String(r[ix('Serial')]).toLowerCase(), r[ix('Date')]].join('|')] = r[0];
    });
  }
  var EXTRA = ['FinalAmount', 'Payment', 'PaymentMode', 'Status', 'DeliveryDate', 'ReadyDate'];
  var out = [];
  rows.forEach(function (row, i) {
    var res = { n: i, ok: false };
    try {
      var addData = {}, extra = {};
      Object.keys(row || {}).forEach(function (k) {
        if (EXTRA.indexOf(k) >= 0) { if (String(row[k]) !== '') extra[k] = row[k]; }
        else if (cfg.add.indexOf(k) >= 0) addData[k] = row[k];
      });
      var dupKey = [cleanField_(cfg, 'Phone', addData.Phone || ''), String(addData.Product || '').toLowerCase(), String(addData.Serial || '').toLowerCase(), cleanField_(cfg, 'Date', addData.Date || today_())].join('|');
      if (existing[dupKey]) { res.skipped = true; res.error = 'Already in the Sheet as ' + existing[dupKey]; out.push(res); return; }
      var added = add_(role, 'jobs', addData);
      var id = added.record.JobID;
      res.id = id; res.ok = true;
      if (Object.keys(extra).length) {
        try { update_(role, 'jobs', id, extra); }
        catch (e2) { res.warn = 'Added, but payment / status not saved: ' + (e2.message || e2); }
      }
      existing[dupKey] = id;
    } catch (e) { res.error = (e && e.message) || String(e); }
    out.push(res);
  });
  log_(role, 'IMPORT', 'jobs', '', out.filter(function (x) { return x.ok; }).length + ' of ' + rows.length + ' rows');
  return { ok: true, results: out };
}

function update_(role, type, id, data) {
  var cfg = cfgFor_(type);
  data = data || {};
  if (data.PartsCost !== undefined && role !== 'owner') throw user_('Only the owner can enter parts cost');
  var allowed = cfg.update;
  if (role === 'tech') {
    if (type !== 'jobs') throw user_('Your access level cannot change this');
    allowed = TECH_JOB_FIELDS;
  }
  var keys = Object.keys(data).filter(function (k) { return k !== 'ForceShared'; });
  if (!keys.length) throw user_('Nothing to update');
  keys.forEach(function (k) {
    if (allowed.indexOf(k) < 0) throw user_('You cannot change ' + k);
  });
  if ((type === 'jobs' || type === 'challans') && 'Date' in data && role !== 'owner') throw user_('Only the owner can change the entry date');
  if ('Date' in data && !String(data.Date).trim()) throw user_('Entry date cannot be empty');
  if ('DeliveryDate' in data && String(data.DeliveryDate).trim() && role !== 'owner') throw user_('Only the owner can set the delivery date');
  var clean = {};
  keys.forEach(function (k) { clean[k] = cleanField_(cfg, k, data[k], data.IDType); });
  cfg.required.forEach(function (k) {
    if (k in clean && (clean[k] === '' || clean[k] == null)) throw user_(k + ' cannot be empty');
  });
  if (role === 'tech' && clean.Status === 'Delivered') {
    throw user_('Only the front desk can mark a job Delivered');
  }
  // Convenience stamps
  if (type === 'jobs' && clean.Status === 'Delivered' && !clean.DeliveryDate) clean.DeliveryDate = today_();
  if (type === 'jobs' && clean.DeliveryDate && dmyNum_(clean.DeliveryDate) > dmyNum_(today_())) throw user_('Delivery date cannot be in the future');
  if (type === 'vendors' && clean.Status === 'Received Back' && !clean.ActualReturn) clean.ActualReturn = today_();
  if (type === 'jobs' && 'Status' in clean) {                        // On Hold needs a reason; any other status clears it
    if (clean.Status === 'On Hold') {
      if (role === 'tech') throw user_('Only the front desk can put a job on hold');
      if (!clean.HoldReason) throw user_('Choose why the job is on hold');
    } else if (!('HoldReason' in clean)) clean.HoldReason = '';
  }
  if (type === 'buybacks' && clean.Status === 'Sold') {
    if (!clean.SalePrice) throw user_('Enter the selling price');
    if (!clean.BuyerName) throw user_('Enter the buyer\'s name');
    if (!clean.SoldDate) clean.SoldDate = today_();
    clean.UseStatus = ''; clean.AssignedTo = '';                     // a sold device is no longer in the shop's use
  }
  if (type === 'buybacks') checkUse_(clean);

  var sh = sheetFor_(cfg);
  var rowIdx = findRow_(sh, cfg, id);
  if (!rowIdx) throw user_('Record not found (someone may have deleted it)');
  checkScope_(sh, cfg, rowIdx);
  if (type === 'jobs' && clean.DeliveryDate) {
    var recv = sh.getRange(rowIdx, cfg.headers.indexOf('Date') + 1).getDisplayValues()[0][0];
    var recvNum = dmyNum_('Date' in clean ? clean.Date : recv);
    if (recvNum && dmyNum_(clean.DeliveryDate) < recvNum) throw user_('Delivery date cannot be before the received date');
  }
  if (SCOPE_ && 'Store' in clean && clean.Store !== SCOPE_) throw user_('You cannot move a record to another store');
  if (type === 'jobs' || type === 'challans') {
    var oldv = function (k) { return sh.getRange(rowIdx, cfg.headers.indexOf(k) + 1).getDisplayValues()[0][0]; };
    var curv = function (k) { return k in clean ? clean[k] : oldv(k); };
    var changed = ('Phone' in clean && clean.Phone !== oldv('Phone')) || ('Email' in clean && String(clean.Email).toLowerCase() !== String(oldv('Email')).toLowerCase());
    if (changed) checkIdentity_(curv('Customer'), curv('Phone'), curv('Email'), id, role === 'owner' && data.ForceShared === 'Yes');   // unchanged numbers are never re-checked
  }
  if (type === 'jobs' && 'Warranty' in clean && clean.Warranty === 'In Warranty') {
    var oldw = function (k) { return sh.getRange(rowIdx, cfg.headers.indexOf(k) + 1).getDisplayValues()[0][0]; };
    var bill = 'PurchaseBillNo' in clean ? clean.PurchaseBillNo : oldw('PurchaseBillNo');
    var pdt = 'PurchaseDate' in clean ? clean.PurchaseDate : oldw('PurchaseDate');
    if (!bill || !pdt) throw user_('In Warranty: enter the Purchase Bill No. and Purchase Date');
  }
  if (type === 'jobs' && ('Antivirus' in clean || 'AVEngineer' in clean)) {
    var avc = function (k) { return k in clean ? clean[k] : sh.getRange(rowIdx, cfg.headers.indexOf(k) + 1).getDisplayValues()[0][0]; };
    if ((Number(avc('Antivirus')) || 0) > 0 && !String(avc('AVEngineer')).trim()) throw user_('Antivirus: enter the engineer who installed it');
  }
  if (type === 'jobs') {
    if ('PaymentMode' in clean && clean.PaymentMode !== 'UPI' && !('UpiRef' in clean)) clean.UpiRef = '';   // no stale ID on a cash job
    if (clean.UpiRef) {
      var uc = cfg.headers.indexOf('UpiRef') + 1, ulast = sh.getLastRow();
      if (ulast >= 2) {
        var uv = sh.getRange(2, uc, ulast - 1, 1).getDisplayValues();
        for (var ui = 0; ui < uv.length; ui++) {
          if (ui + 2 !== rowIdx && String(uv[ui][0]).toUpperCase() === clean.UpiRef) {
            throw user_('This UPI transaction ID is already recorded on ' + sh.getRange(ui + 2, 1).getDisplayValues()[0][0] + '. Check the number');
          }
        }
      }
    }
  }
  // GST is always worked out here, never taken from the phone.
  if (type === 'jobs' && ['FinalAmount', 'PaymentMode', 'Antivirus', 'AMC', 'Outcome', 'ServiceCharge'].some(function (k) { return k in clean; })) {
    var cur = function (k) { return k in clean ? clean[k] : sh.getRange(rowIdx, cfg.headers.indexOf(k) + 1).getDisplayValues()[0][0]; };
    // Unrepaired device: no final amount, only the service charge is billed. Repaired (or blank): service charge is ignored.
    var unrep = cur('Outcome') === 'Unrepaired';
    if (unrep) clean.FinalAmount = ''; else if ('Outcome' in clean) clean.ServiceCharge = '';
    clean.GST = gstFor_((unrep ? (Number(cur('ServiceCharge')) || 0) : (Number(cur('FinalAmount')) || 0)) + (Number(cur('Antivirus')) || 0) + (Number(cur('AMC')) || 0), cur('PaymentMode'));
  }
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
  if (role !== 'owner' && rec) rec.PartsCost = '';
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

// Parts cost is your purchase cost: only the owner may read or write it
function maskCost_(role, rows) {
  if (role !== 'owner') rows.forEach(function (r) { r.PartsCost = ''; });
  return rows;
}
function maskAssetCost_(role, rows) {
  if (role !== 'owner') rows.forEach(function (r) { r.Cost = ''; });
  return rows;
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

// ----------------------------------------------------------------------------
// One phone number / one email = one customer
//   The same customer may have many jobs. A phone or email that already belongs to a
//   DIFFERENT customer name is refused (only the owner can allow a shared number).
// ----------------------------------------------------------------------------
function nameKey_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/^ | $/g, ''); }

function checkIdentity_(name, phone, email, skipId, force) {
  if (force) return;
  var me = nameKey_(name);
  var phoneOwner = '', emailOwner = '';
  [CFG.jobs, CFG.challans].forEach(function (cfg) {
    readAll_(cfg).forEach(function (r) {
      if (skipId && r[cfg.idCol] === skipId) return;
      if (nameKey_(r.Customer) === me) return;
      if (phone && !phoneOwner && r.Phone === phone) phoneOwner = r.Customer;
      if (email && !emailOwner && String(r.Email).toLowerCase() === email) emailOwner = r.Customer;
    });
  });
  var nm = function (n) { return SCOPE_ ? 'another customer' : '"' + n + '"'; };   // a store-locked login is not told other customers' names
  if (phoneOwner) throw user_('DUPLICATE: Phone ' + phone + ' is already registered to ' + nm(phoneOwner) + '. One phone number belongs to one customer. Use the same name, or correct the number.');
  if (emailOwner) throw user_('DUPLICATE: Email ' + email + ' is already registered to ' + nm(emailOwner) + '. One email belongs to one customer. Use the same name, or correct the email.');
}

// ----------------------------------------------------------------------------
// Intake photos: front, back, left, right (all four compulsory for a new job and a new challan).
// Stored in Drive: "Placewell Service Photos" / <job or challan id> / <job id>_front.jpg ...
// in the same Drive folder as this Sheet.
// ----------------------------------------------------------------------------
function checkPhotos_(p) {
  if (!p || typeof p !== 'object') {
    if (PHOTOS_REQUIRED) throw user_('Photos are compulsory: take front, back, left and right photos of the product');
    return null;
  }
  var out = {}, n = 0;
  PHOTO_SIDES.forEach(function (side) {
    var v = p[side];
    if (typeof v !== 'string' || !v) {
      if (PHOTOS_REQUIRED) throw user_('Photo missing: ' + side + ' side. All 4 photos are compulsory');
      return;
    }
    n++;
    var m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(v);
    if (!m) throw user_('The ' + side + ' photo is not a valid picture. Retake it');
    if (m[1].length > MAX_PHOTO_CHARS) throw user_('The ' + side + ' photo is too large. Retake it');
    out[side] = m[1];
  });
  if (!n) { if (PHOTOS_REQUIRED) throw user_('Photos are compulsory: take front, back, left and right photos of the product'); return null; }
  return out;
}

function photoParent_() {
  var f = DriveApp.getFileById(SpreadsheetApp.getActiveSpreadsheet().getId());
  var ps = f.getParents();
  return ps.hasNext() ? ps.next() : DriveApp.getRootFolder();
}

function savePhotos_(id, photos) {
  var root = photoParent_();
  var it = root.getFoldersByName(PHOTO_FOLDER);
  var top = it.hasNext() ? it.next() : root.createFolder(PHOTO_FOLDER);
  var dir = top.createFolder(id);
  PHOTO_SIDES.forEach(function (side) {
    if (!photos[side]) return;
    var bytes = Utilities.base64Decode(photos[side]);
    if (!(bytes[0] === -1 && bytes[1] === -40)) throw user_('The ' + side + ' photo is not a valid picture. Retake it');   // JPEG starts FF D8
    dir.createFile(Utilities.newBlob(bytes, 'image/jpeg', id + '_' + side + '.jpg'));
  });
  return dir.getUrl();
}

function getPhotos_(type, id) {
  var cfg = cfgFor_(type);
  if (!cfg.photos) throw user_('No photos for this record type');
  var sh = sheetFor_(cfg), row = findRow_(sh, cfg, id);
  if (!row) throw user_('Record not found');
  checkScope_(sh, cfg, row);
  var url = sh.getRange(row, cfg.headers.indexOf('PhotoFolder') + 1).getDisplayValues()[0][0];
  var m = /folders\/([A-Za-z0-9_-]+)/.exec(url || '');
  if (!m) return { ok: true, photos: {}, folder: '' };
  var dir = DriveApp.getFolderById(m[1]), res = {};
  PHOTO_SIDES.forEach(function (side) {
    var files = dir.getFilesByName(id + '_' + side + '.jpg');
    if (files.hasNext()) res[side] = 'data:image/jpeg;base64,' + Utilities.base64Encode(files.next().getBlob().getBytes());
  });
  return { ok: true, photos: res, folder: url };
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

function gstFor_(amount, mode) {
  var n = Number(amount) || 0;
  return ['UPI', 'Credit Card', 'Debit Card'].indexOf(mode) >= 0 && n ? Math.round(n * GST_RATE * 100) / 100 : '';
}

function cleanField_(cfg, key, val, idType) {
  var type = FIELD_TYPE[key];
  if (type === 'date') return normDate_(val);
  var s = clean_(val, key === 'PartCheck' ? 2000 : (LONG_FIELDS[key] ? 300 : 120));
  if (type === 'phone') return normPhone_(key, s);
  if (type === 'serial') return normSerial_(key, s, idType);
  if (type === 'pin') {
    if (!s) return '';
    var pin = s.replace(/\s/g, '');
    if (!/^[1-9]\d{5}$/.test(pin)) throw user_('PIN code must be 6 digits');
    return pin;
  }
  if (type === 'email') {
    if (!s) return '';
    var em = s.toLowerCase();
    if (em.length > 100 || !/^[^\s@,;<>"']+@[^\s@,;<>"']+\.[a-z]{2,}$/.test(em)) throw user_('Email address looks wrong');
    return em;
  }
  if (type === 'upiref') {   // UPI transaction / UTR number from the PhonePe, GPay or bank message
    if (!s) return '';
    var ur = s.replace(/[\s-]/g, '').toUpperCase();
    if (!/^[A-Z0-9]{8,35}$/.test(ur)) throw user_('UPI transaction ID must be 8 to 35 letters or digits (usually 12 digits)');
    return ur;
  }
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
  if (s.charAt(0) === '+' && d.indexOf('977') === 0) {   // Nepal: +977 and a 10-digit mobile starting 97 or 98
    if (/^977(9[78]\d{8})$/.test(d)) return '+' + d;
    throw user_('Nepal mobile numbers have 10 digits and start with 97 or 98');
  }
  if (s.charAt(0) === '+' && d.indexOf('975') === 0) {   // Bhutan: +975 and an 8-digit mobile starting 17 or 77
    if (/^975((17|77)\d{6})$/.test(d)) return '+' + d;
    throw user_('Bhutan mobile numbers have 8 digits and start with 17 or 77');
  }
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  if (d.length === 11 && d.charAt(0) === '0' && /^[6-9]/.test(d.charAt(1))) d = d.slice(1);
  if (/^[6-9]\d{9}$/.test(d)) return d;
  if (key !== 'Phone' && key !== 'OtpPhone' && key !== 'SellerPhone' && key !== 'BuyerPhone' && /^0\d{9,10}$/.test(d)) return d;   // only the vendor's contact may be a landline
  throw user_(key === 'Phone' || key === 'SellerPhone' || key === 'BuyerPhone' ? 'Phone must be a 10-digit mobile number (India), or a Nepal (+977) or Bhutan (+975) mobile' : key === 'OtpPhone' ? 'OTP WhatsApp number must be a 10-digit mobile number' : key + ' must be a 10-digit mobile number (or a landline with STD code)');
}

// Serial / IMEI. "N/A" is allowed. An IMEI is exactly 15 digits with a valid check digit.
// Other serials: letters, digits and - / . _ only; 4-25 characters; upper case.
function normSerial_(key, s, idType) {
  if (!s) return '';
  var v = s.replace(/\s+/g, '').toUpperCase();
  if (v === 'NA' || v === 'N/A') return 'N/A';
  if (idType === 'IMEI') {
    if (!/^\d{15}$/.test(v)) throw user_('IMEI must be exactly 15 digits');
  } else if (!/^[A-Z0-9][A-Z0-9\-\/._]{3,24}$/.test(v)) {
    throw user_(key + ' must be 4 to 25 letters or digits, or N/A');
  }
  if (idType !== 'Serial' && /^\d{15}$/.test(v) && !luhn_(v)) throw user_('IMEI looks wrong. Please check the 15 digits');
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

// Who is this code? { role, store }.  store is '' for the normal all-store codes and the name of
// the store for a store-locked code (see setStoreCodes). A locked login only ever sees and changes its own store.
function accessFor_(code) {
  var c = (code === undefined || code === null) ? '' : String(code);
  if (!c) return null;
  var props = PropertiesService.getScriptProperties();
  var salt = props.getProperty('SALT');
  if (!salt) return null;                          // codes not set up yet
  var h = hash_(c, salt);
  var found = null;
  accessKeys_().forEach(function (p) {
    var stored = props.getProperty('CODE_' + p.key);
    if (stored && sameText_(h, stored)) found = { role: p.role, store: p.store, key: p.key };
  });
  return found;
}
// Every login the system can have: the three main ones and the optional store-locked ones.
function accessKeys_() {
  var list = [{ key: 'OWNER', role: 'owner', store: '', label: 'Admin' }, { key: 'STAFF', role: 'staff', store: '', label: 'Staff (all stores)' }, { key: 'TECH', role: 'tech', store: '', label: 'Technician (all stores)' }];
  STORES.forEach(function (st, i) {
    list.push({ key: 'STAFF_S' + i, role: 'staff', store: st, label: st + ' Staff' });
    list.push({ key: 'TECH_S' + i, role: 'tech', store: st, label: st + ' Technician' });
  });
  return list;
}
function roleFor_(code) { var a = accessFor_(code); return a ? a.role : null; }

// The store the current request is locked to ('' = all stores). Set once per request in handle_.
var SCOPE_ = '';
function storeOf_(r) { return r.Store || STORES[0]; }
function scoped_(rows) { return SCOPE_ ? rows.filter(function (r) { return storeOf_(r) === SCOPE_; }) : rows; }
// A locked login may only touch rows of its own store.
function checkScope_(sh, cfg, rowIdx) {
  if (!SCOPE_) return;
  var st = sh.getRange(rowIdx, cfg.headers.indexOf('Store') + 1).getDisplayValues()[0][0] || STORES[0];
  if (st !== SCOPE_) throw user_('Record not found');   // same message as a missing record: nothing is revealed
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

function dmyNum_(s) { var m = /^(\d{2})\/(\d{2})\/(\d{2})$/.exec(String(s)); return m ? (+m[3]) * 10000 + (+m[2]) * 100 + (+m[1]) : 0; }
function today_() { return Utilities.formatDate(new Date(), TZ, 'dd/MM/yy'); }
function nowIso_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss"); }

// ----------------------------------------------------------------------------
// Staff access: who can log in, who is blocked, when and from what device
// ----------------------------------------------------------------------------
var LOGIN_SHEET = 'Logins';
var LOGIN_HEADERS = ['Time', 'Login', 'Role', 'Store', 'Device', 'Result'];
function blockedKeys_() {
  try { var v = PropertiesService.getScriptProperties().getProperty('BLOCKED'); return v ? JSON.parse(v) : []; } catch (e) { return []; }
}
function loginSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(LOGIN_SHEET);
  if (!sh) {
    sh = ss.insertSheet(LOGIN_SHEET);
    sh.getRange(1, 1, 1, LOGIN_HEADERS.length).setValues([LOGIN_HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1); sh.getRange('A:F').setNumberFormat('@');
  }
  return sh;
}
function deviceOf_(req) { return clean_(req && req.device, 80); }
/** Records one login attempt (never breaks the request) and remembers the code so the Admin can see it. */
function noteLogin_(acc, req, result) {
  try {
    var dev = deviceOf_(req), now = nowIso_(), props = PropertiesService.getScriptProperties();
    var sh = loginSheet_();
    sh.appendRow([now, acc ? accessLabel_(acc.key) : 'Unknown code', acc ? acc.role : '', acc ? acc.store : '', dev, result]);
    if (sh.getLastRow() > 2500) sh.deleteRows(2, 500);          // keep the tab small
    if (acc && result === 'OK') {
      props.setProperty('LAST_' + acc.key, JSON.stringify({ t: now, seen: now, d: dev }));
      props.setProperty('PLAIN_' + acc.key, String(req.code));
    }
  } catch (e) { /* tracking must never stop a login */ }
}
/** Updates "last active" at most once every 5 minutes per login. */
function touchSeen_(acc) {
  try {
    if (!acc) return;
    var props = PropertiesService.getScriptProperties(), raw = props.getProperty('LAST_' + acc.key);
    var o = raw ? JSON.parse(raw) : null; if (!o) return;
    var now = nowIso_();
    if (o.seen && (new Date(now).getTime() - new Date(o.seen).getTime()) < 300000) return;
    o.seen = now; props.setProperty('LAST_' + acc.key, JSON.stringify(o));
  } catch (e) {}
}
function accessLabel_(key) { var f = null; accessKeys_().forEach(function (k) { if (k.key === key) f = k.label; }); return f || key; }
/** Owner only: every login that exists, with its code (once it has been used), status and last activity. */
function getAccess_() {
  var props = PropertiesService.getScriptProperties(), salt = props.getProperty('SALT'), blocked = blockedKeys_(), out = [];
  accessKeys_().forEach(function (k) {
    var stored = props.getProperty('CODE_' + k.key); if (!stored) return;
    var plain = props.getProperty('PLAIN_' + k.key) || '';
    if (plain && !sameText_(hash_(plain, salt), stored)) plain = '';   // the code was changed since: do not show an old one
    var last = {}; try { last = JSON.parse(props.getProperty('LAST_' + k.key) || '{}'); } catch (e) {}
    out.push({ key: k.key, label: k.label, role: k.role, store: k.store, code: plain, active: blocked.indexOf(k.key) < 0, canBlock: k.key !== 'OWNER',
      lastLogin: last.t || '', lastSeen: last.seen || '', device: last.d || '' });
  });
  var recent = [], sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LOGIN_SHEET);
  if (sh && sh.getLastRow() > 1) {
    var n = Math.min(30, sh.getLastRow() - 1);
    recent = sh.getRange(sh.getLastRow() - n + 1, 1, n, LOGIN_HEADERS.length).getDisplayValues().reverse()
      .map(function (r) { return { time: r[0], login: r[1], role: r[2], store: r[3], device: r[4], result: r[5] }; });
  }
  return { logins: out, recent: recent };
}
function setAccessActive_(key, active) {
  var ok = false; accessKeys_().forEach(function (k) { if (k.key === key) ok = true; });
  if (!ok) throw user_('Unknown login');
  if (key === 'OWNER') throw user_('The Admin login cannot be blocked');
  var props = PropertiesService.getScriptProperties(), list = blockedKeys_(), i = list.indexOf(key);
  if (active && i >= 0) list.splice(i, 1);
  if (!active && i < 0) list.push(key);
  props.setProperty('BLOCKED', JSON.stringify(list));
  log_('owner', active ? 'UNBLOCK' : 'BLOCK', 'access', key, accessLabel_(key));
  return { ok: true, key: key, active: !!active };
}

/** In use / Assigned marking on a buy-back device: "Assigned" needs a name, and clearing the use clears the name. */
function checkUse_(clean) {
  if (clean.UseStatus === 'Assigned' && !clean.AssignedTo) throw user_('Enter who the device is assigned to');
  if ('UseStatus' in clean && !clean.UseStatus) clean.AssignedTo = '';
}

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
