// Settings you may edit: backend URL, UPI, version, stores
'use strict';
var APP_VERSION = 'v12.45 2026-12-31';   // shown at the bottom of Home; bump with tools/bump_version.py
/* =====================================================================
   SETTINGS YOU MAY EDIT
   ===================================================================== */
// Paste your Apps Script Web App URL (ends in /exec) between the quotes and every
// phone that opens this file connects automatically. Leave '' for demo mode.
var SHEET_API_FIXED = 'https://script.google.com/macros/s/AKfycbzkmmlVCbZ4mCoWj6vRxd6b4JfLEayH4_5met8IiZ9NDS8mVDRrIfhu5RPjYfKVotjP/exec';

// UPI payment QR (works with PhonePe, Google Pay, Paytm, any UPI app). Fill your UPI ID (VPA) to switch it on.
var UPI_ID = 'q85971618@ybl';       // PhonePe UPI ID
// The Challans tab is hidden: New Job already prints the customer challan. Set true to show it again (old challans stay in the Sheet either way).
var SHOW_CHALLANS = false;
var BACKEND_V127 = true;   // set true after the Apps Script is updated to v12.7 (unlocks editing the linked job, product, vendor name and reason on a vendor job)
var UPI_NAME = 'PSS HEAD OFFICE';     // payee name shown in the customer's UPI app
var COMPANY = {
  legal: 'Placewell Systems & Solutions Pvt. Ltd.',
  lines: [
    'Hill Cart Road: Moullick Complex, Beside Hotel Vinayak, Siliguri - 734 001',
    'City Centre: NH-31, Ground Floor, Shop No. B-18, Siliguri',
    'Service No: 9333117200  |  IVR No: 9333693337',
    'www.placewellretail.com  |  placewellretail@gmail.com'
  ],
  contacts: 'Service No: 9333117200  |  IVR No: 9333693337',   // printed in the header instead of store landlines
  // Read from your old challan (printed 2017). Replace with your current GSTIN line
  // if that is what your invoices carry, e.g. 'GSTIN: 19XXXXXXXXXXXXX'.
  taxLine: 'GSTIN : 19AADCP0931H1ZJ  |  State : 19 West Bengal',
  customerPhone: '93331-17200'
};
var PICKUP_POINTS = [            // shown in the "Ready for pickup" message. Edit names / addresses if needed.
  { name: 'Hill Cart Road', where: 'Placewell Retail, Moullick Complex, Hill Cart Road, Beside Hotel Vinayak, Siliguri', tel: '0353-2538672 / 2533154',
    head: ['Moullick Complex, Hill Cart Road,', 'Beside Hotel Vinayak, Siliguri - 734 001'] },
  { name: 'City Centre', where: 'Placewell Retail, NH-31, Ground Floor, Shop No. B-18, City Centre, Siliguri', tel: '0353-2571291, 93331-17200',
    head: ['NH-31, Ground Floor, Shop No. B-18,', 'City Centre, Siliguri'] }
];
var TECH_ALIAS = { BISWA: 'BISWAJIT' };   // short spellings that are the same person; saved under the full name
var KNOWN_TECHS = ['ROHAN'];       // starting suggestions. Add your technicians here, e.g. ['Rohan', 'Name2', 'Name3']. Any new name typed in a job is also remembered.
var KNOWN_VENDORS = [];            // same for vendors
