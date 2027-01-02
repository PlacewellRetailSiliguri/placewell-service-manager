// Floating button and add to home screen
'use strict';
/* =====================================================================
   FLOATING BUTTON + ADD TO HOME SCREEN
   ===================================================================== */
function setFab(page) {
  var f = $('fab'), m = { dash: ['newJob', 'New Job'], job: ['newJob', 'New Job'], chal: ['newChallan', 'New Challan'], ven: ['newVendor', 'Send to Vendor'], pend: ['newJob', 'New Job'], buy: ['newBuy', 'Buy a device'], off: ['newAsset', 'Add office system'] }[page] || ['newJob', 'New Job'];
  f.setAttribute('data-act', m[0]); $('fabLbl').textContent = m[1]; f.hidden = page === 'sup' || page === 'book' || page === 'acc';
}
var deferredPrompt = null;
var UA = navigator.userAgent || '';
var IS_IOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
var IS_IOS_CHROME = IS_IOS && /CriOS/.test(UA);
var IN_APP = /FBAN|FBAV|Instagram|Line\/|Snapchat|Twitter|MicroMessenger/i.test(UA);
function isStandalone() {
  try { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) { return false; }
}
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; refreshInstallUI(); });
window.addEventListener('appinstalled', function () { deferredPrompt = null; toast('Installed. Open it from your Home Screen.'); refreshInstallUI(); });
function refreshInstallUI() {
  var show = !isStandalone();
  var card = show && store('local').get('pw_inst_hide') !== '1';
  $('instBtn').hidden = !show; $('loginInstall').hidden = !show; $('instCard').hidden = !card;
}
function installFlow() {
  if (deferredPrompt) {
    var p = deferredPrompt; deferredPrompt = null;
    p.prompt(); if (p.userChoice) p.userChoice.then(function () { refreshInstallUI(); });
    return;
  }
  var iphoneSafari = '<h3>iPhone / iPad: Safari</h3><ol><li><span>Open this page in <b>Safari</b> (not inside WhatsApp or Instagram).</span></li><li><span>Tap the <b>Share</b> button (square with an arrow pointing up) at the bottom of the screen.</span></li><li><span>Scroll down and tap <b>Add to Home Screen</b>. If you cannot see it, tap <b>View More</b>.</span></li><li><span>Tap <b>Add</b> at the top right. The Placewell icon appears on your Home Screen.</span></li></ol>';
  var iphoneChrome = '<h3>iPhone: Chrome</h3><ol><li><span>Tap the <b>Share</b> icon next to the address bar (or the <b>&#8943;</b> menu, then <b>Share</b>).</span></li><li><span>Tap <b>Add to Home Screen</b>.</span></li><li><span>Tap <b>Add</b>.</span></li></ol><div class="tip">Older iPhones (before iOS 16.4) cannot add from Chrome. Open this page in Safari instead.</div>';
  var android = '<h3>Android: Chrome</h3><ol><li><span>Tap the <b>&#8942;</b> menu (three dots) at the top right of Chrome.</span></li><li><span>Tap <b>Add to Home screen</b> or <b>Install app</b>.</span></li><li><span>Tap <b>Install</b> or <b>Add</b>, then confirm. The icon appears on your Home Screen.</span></li></ol>';
  var first = IS_IOS ? (IS_IOS_CHROME ? iphoneChrome + iphoneSafari : iphoneSafari + iphoneChrome) : android + iphoneSafari;
  var tip = IN_APP ? '<div class="tip"><b>You seem to be inside another app.</b> Open this link in Chrome (Android) or Safari (iPhone) first, then follow the steps.</div>' : '';
  openModal('<div class="guide"><div class="mh"><div class="mt">Add to Home Screen</div></div>' + tip + first + '<button class="go" data-act="close">Got it</button></div>');
}
if ('serviceWorker' in navigator && /^https:$|^http:$/.test(location.protocol) && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', function () { try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {} });
}
