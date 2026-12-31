// Digital challan: build the real challan as a PDF in the browser and share it with the customer
'use strict';
var DIGI = { libs: null, blob: null, file: null, job: null };
function loadScript(src) {
  return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src + '. Check the internet connection.')); }; document.head.appendChild(s); });
}
function loadPdfLibs() {   // about 560 KB, fetched only the first time a challan is sent
  if (window.html2canvas && window.jspdf) return Promise.resolve();
  if (!DIGI.libs) DIGI.libs = Promise.all([loadScript('assets/html2canvas.min.js?v=' + APP_VERSION.split(' ')[0].replace(/^v/, '')), loadScript('assets/jspdf.umd.min.js?v=' + APP_VERSION.split(' ')[0].replace(/^v/, ''))]).catch(function (e) { DIGI.libs = null; throw e; });
  return DIGI.libs;
}
/* html text -> PDF blob (A4, as many pages as the content needs) */
function htmlToPdfBlob(html) {
  return new Promise(function (resolve, reject) {
    var fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1;
    fr.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;visibility:hidden';
    var done = function () { try { fr.remove(); } catch (e) {} };
    fr.onload = function () {
      setTimeout(function () {
        try {
          var d = fr.contentDocument; d.body.style.padding = '24px';
          var imgs = Array.prototype.slice.call(d.images);
          Promise.all(imgs.map(function (i) { return i.complete ? 1 : new Promise(function (r) { i.onload = i.onerror = r; }); }))
            .then(function () { return window.html2canvas(d.body, { scale: 2, backgroundColor: '#ffffff', useCORS: true, windowWidth: 794 }); })
            .then(function (cv) {
              var pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), pw = 210, pxPage = Math.floor(cv.width * 297 / 210), y = 0, first = true;
              while (y < cv.height) {
                var h = Math.min(pxPage, cv.height - y); if (!first && h < 120) break;   // no page for a blank sliver
                var c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = h;
                var cx = c2.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c2.width, h); cx.drawImage(cv, 0, y, cv.width, h, 0, 0, cv.width, h);
                if (!first) pdf.addPage();
                pdf.addImage(c2.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pw, h * pw / cv.width); first = false; y += h;
              }
              resolve(pdf.output('blob'));
            }).catch(reject).then(done);
        } catch (e) { done(); reject(e); }
      }, 350);
    };
    document.body.appendChild(fr); fr.srcdoc = html;
  });
}
function challanMsg(j) {
  return 'Dear ' + firstNameOf(j.Customer) + ', we have received your ' + (j.Product || 'device') + ' at Placewell Retail' + (j.Store ? ' (' + j.Store + ')' : '') + ' for service. Your service challan (job ' + j.JobID + ') is attached as a PDF. ' + NO_SHEET_RULE + ' For status, call ' + COMPANY.customerPhone + ' and quote your job number. Thank you. - Placewell Retail' + AUTO_MSG;
}
function challanFileName(j) { return 'Placewell Challan ' + j.JobID + '.pdf'; }
function sendChallan(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  if (!can('write')) return;
  toast('Preparing the challan PDF\u2026');
  withPhotos('jobs', j, function (photos) {
    var o = jobChallanObj(j); o.photos = photos;
    loadPdfLibs().then(function () { return htmlToPdfBlob(challanHtml(o, true)); })
      .then(function (blob) { showChallanReady(j, blob); })
      .catch(function (e) { toast('Could not prepare the PDF. ' + (e && e.message ? e.message : '')); });
  });
}
function showChallanReady(j, blob) {
  DIGI.blob = blob; DIGI.job = j.JobID;
  try { DIGI.file = new File([blob], challanFileName(j), { type: 'application/pdf' }); } catch (e) { DIGI.file = null; }
  var canShare = !!(DIGI.file && navigator.canShare && navigator.canShare({ files: [DIGI.file] }));
  var ph = phone10(j.Phone);
  openModal('<div class="mh"><div class="mt">Challan ready</div></div>' +
    '<p style="color:var(--ink2);margin:4px 0 14px"><b>' + esc(challanFileName(j)) + '</b> (' + Math.max(1, Math.round(blob.size / 1024)) + ' KB) for <b>' + esc(j.Customer) + '</b>.</p>' +
    (canShare ? '<button class="go" data-act="challanShare">Share PDF (choose WhatsApp)</button>' : '') +
    (ph ? '<button class="' + (canShare ? 'as' : 'go') + '" data-act="challanChat" data-id="' + esc(j.JobID) + '" style="width:100%;margin-top:8px">Open customer\'s WhatsApp chat</button>' : '') +
    '<button class="as" data-act="challanSave" style="width:100%;margin-top:8px">Download PDF</button>' +
    '<p style="color:var(--ink3);font-size:12px;margin:12px 0">' + (canShare ? 'Tap Share PDF, pick WhatsApp, then the customer\'s chat.' : 'On this device: open the customer\'s chat, then attach the downloaded PDF with the paperclip.') + '</p>' +
    '<button class="no" data-act="close">Close</button>');
}
function challanShare() {
  if (!DIGI.file) return;
  var j = byId(jobs, 'JobID', DIGI.job);
  navigator.share({ files: [DIGI.file], title: 'Service challan ' + DIGI.job, text: j ? challanMsg(j) : '' }).catch(function (e) { if (e && e.name !== 'AbortError') toast('Sharing did not work. Use Download PDF instead.'); });
}
function challanSave() {
  if (!DIGI.blob) return;
  var a = document.createElement('a'), u = URL.createObjectURL(DIGI.blob); a.href = u; a.download = challanFileName({ JobID: DIGI.job });
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 4000);
}
function challanChat(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return; var ph = phone10(j.Phone); if (!ph) return toast('This customer has no valid 10-digit mobile number');
  window.open('https://wa.me/91' + ph + '?text=' + encodeURIComponent(challanMsg(j)), '_blank', 'noopener');
}
