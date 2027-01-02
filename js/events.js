// Click and input handlers (the ACTS table)
'use strict';
/* =====================================================================
   EVENTS (no inline handlers; ids are read from data- attributes)
   ===================================================================== */
var ACTS = {
  book: function () { openBook(); },
  bookMode: function (d) { bookMode = d.v === 'month' ? 'month' : (d.v === 'all' ? 'all' : 'day'); bookOff = 0; renderBookPage(); },
  bookStep: function (d) { bookOff = Math.min(0, bookOff + Number(d.v)); renderBookPage(); },
  bookNow: function () { bookOff = 0; renderBookPage(); },
  bookShare: function () { var sp = bookSpan(); window.open('https://wa.me/?text=' + encodeURIComponent(bookText(sp, bookData(sp.ms, sp.to))), '_blank', 'noopener'); },
  bookShareDet: function () { var sp = bookSpan(); window.open('https://wa.me/?text=' + encodeURIComponent(bookDetailText(sp, bookDetail(sp.ms, sp.to))), '_blank', 'noopener'); },
  theme: function () { cycleTheme(); },
  fixUpi: function (d) { openEditJob(d.id); },
  techStart: function (d, el) { techStart(el, d.id); }, techDone: function (d) { techDone(d.id); }, techDoneYes: function (d, el) { techDoneYes(el, d.id); }, techNote: function (d) { techNote(d.id); }, techNoteSave: function (d, el) { techNoteSave(el, d.id); },
  assign: function (d) { openAssign(d.id); }, saveAssign: function (d, el) { saveAssign(el, d.id); }, meOpen: function () { openMe(); }, meSet: function () { saveMe(); },
  techs: function () { openTechs(); }, techPeriod: function (d) { techDays = Number(d.v); openTechs(); },
  copyGst: function (d) { try { navigator.clipboard.writeText(d.v); toast('GSTIN copied'); } catch (e) { toast(d.v); } },
  login: function (d, el) { doLogin(el); }, logout: function () { logout(); }, sync: function () { syncAll(false); },
  nav: function (d) { document.querySelectorAll('.page').forEach(function (p) { p.classList.remove('on'); }); $('p-' + d.page).classList.add('on'); pageIn($('p-' + d.page)); document.querySelectorAll('.nav').forEach(function (n) { n.classList.toggle('on', n.dataset.page === d.page); }); if ($('navMore')) $('navMore').classList.toggle('on', ['ven', 'buy', 'off', 'acc', 'sup'].indexOf(d.page) >= 0); if (d.page === 'pend') renderPending(); if (d.page === 'buy') renderBuy(); if (d.page === 'off') renderOffice(); if (d.page === 'acc') accLoad(); setFab(d.page); if (d.page === 'sup') renderSupport(); if (d.page === 'book') renderBookPage(); if (LIVE) syncAll(true); },
  monthOpen: monthOpen, monthGo: monthGo,
  viewSet: function (d) { viewSt[d.pg] = d.v; lsSet('pw_view_' + d.pg, d.v); applyViews(); },
  bhGo: function (d) { bFilter = d.val; var n = document.querySelector('.nav[data-page=buy]'); if (n) n.click(); else renderBuy(); },
  noop: function () {}, sort: function (d) { relOn[d.type] = false; var st = sortState[d.type]; if (st.k === d.k) st.d = -st.d; else { st.k = d.k; st.d = 1; } if (d.type === 'jobs') { renderJobs(); renderPending(); } else if (d.type === 'challans') renderChallans(); else if (d.type === 'buybacks') renderBuy(); else if (d.type === 'assets') renderOffice(); else renderVendors(); }, togglePw: function () {
    var i = $('codeInput'), b = $('eyeBtn'), show = i.type === 'password';
    i.type = show ? 'text' : 'password'; b.setAttribute('aria-pressed', show ? 'true' : 'false'); b.setAttribute('aria-label', show ? 'Hide access code' : 'Show access code');
    b.innerHTML = ic(show ? 'eyeoff' : 'eye'); i.focus();
  }, install: installFlow, hideInst: function () { store('local').set('pw_inst_hide', '1'); refreshInstallUI(); },
  dash: function (d) { dashSel = dashSel === d.k ? '' : d.k; renderDash(); if (dashSel) $('dashlist').scrollIntoView && $('dashlist').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
  supCopy: function (d) { try { navigator.clipboard.writeText(d.v); toast('Copied ' + d.v); } catch (e) { toast(d.v); } },
  supCat: function (d) { supCat = d.val; renderSupport(); },
  supWarr: function (d) { var b = SUPPORT.filter(function (x) { return x.k === d.k; })[0]; if (b) warrantyCheck(b.n, ''); },
  supQuick: function () { var b = SUPPORT.filter(function (x) { return x.k === $('sup-qb').value; })[0]; warrantyCheck(b.n, $('sup-qs').value); },
  warrChk: function (d) { warrantyCheck(picked(d.p + '-brand'), v$(d.p + '-serial')); },
  warrJob: function (d) { var j = byId(jobs, 'JobID', d.id); if (j) warrantyCheck(j.Brand, j.Serial); },
  supportOpen: function () { openSupport(''); }, pVPay: function (d) { pVPay(d.id); },
  sClear: function (d) { var i = $(d.for); if (i) { i.value = ''; i.focus(); } renderAll(); },
  resetFilters: function () { sFilter = 'All'; vFilter = 'All'; pFilter = 'All open'; bFilter = 'In stock'; oFilter = 'All'; ['mf-jobs', 'mf-challans', 'mf-vendors', 'mf-buybacks', 'sSearch', 'cSearch', 'vSearch', 'pSearch', 'bSearch', 'oSearch'].forEach(function (i) { if ($(i)) $(i).value = ''; }); monF = { jobs: '', challans: '', vendors: '', buybacks: '' }; renderAll(); },
  ordTog: function () { listOrder = -listOrder; try { localStorage.setItem('pw_order2', String(listOrder)); } catch (e) {} ['jobs', 'challans', 'vendors', 'buybacks'].forEach(function (t) { sortState[t].d = listOrder; }); [].forEach.call(document.querySelectorAll('.ordbtn'), function (b) { b.textContent = listOrder > 0 ? 'Oldest first' : 'Newest first'; }); renderAll(); },
  mfStep: function (d) { var n = ymNow(), b = monF[d.type] || n, x = ymShift(b, +d.step); monF[d.type] = x > n ? n : x; renderAll(); },
  mfSet: function (d) { monF[d.type] = d.v === 'this' ? ymNow() : (d.v === 'last' ? ymShift(ymNow(), -1) : ''); renderAll(); },
  mfClear: function (d) { monF[d.type] = ''; var e = $('mf-' + d.type); if (e) e.value = ''; renderAll(); },
  monPrev: function () { monSel = ymShift(monSel || ymNow(), -1); monK = ''; renderDash(); }, monNext: function () { var n = ymShift(monSel || ymNow(), 1); monSel = n > ymNow() ? ymNow() : n; monK = ''; renderDash(); },
  monNow: function () { monSel = ''; monK = ''; renderDash(); }, monList: function (d) { monK = monK === d.k ? '' : d.k; renderDash(); },
  renMonth: function (d) { renSel = renSel === d.m ? '' : d.m; renderDash(); }, renewed: function (d) { markRenewed(d.id); }, payQr: function (d) { openPayQr(d.id); },
  photos: function (d) { openPhotos(d.id, d.type); }, job: function (d) { openJob(d.id); }, challan: function (d) { openChallan(d.id); }, vendor: function (d) { openVendor(d.id); },
  newJob: openNewJob, newChallan: openNewChallan, newVendor: function (d) { openNewVendor(d.id); },
  saveJob: function (d, el) { saveJob(el); }, saveChallan: function (d, el) { saveChallan(el); }, saveVendor: function (d, el) { saveVendor(el); },
  statusMenu: function (d) { openStatusMenu(d.id); }, saveStatus: function (d, el) { saveStatus(el, d.id); },
  deliver: function (d) { deliverMenu(d.id); }, saveDeliver: function (d, el) { saveDeliver(el, d.id); },
  editJob: function (d) { openEditJob(d.id); }, saveEdit: function (d, el) { saveEdit(el, d.id); },
  vBack: function (d) { openVBack(d.id); }, editVendor: function (d) { openEditVendor(d.id); }, saveEditVendor: function (d, el) { saveEditVendor(el, d.id, d.print === '1'); }, saveVBack: function (d, el) { saveVBack(el, d.id); }, vDone: function (d) { vDone(d.id); },
  settings: openSettings, saveSettings: function (d, el) { saveSettings(el); }, testReport: function (d, el) { testReport(el); }, backupNowBtn: function (d, el) { backupNowBtn(el); },
  pickup: function (d) { openPickup(d.id); }, remind: function (d) { openReminder(d.id); }, sendReminder: function (d) { sendReminder(d.id); }, reloadApp: function () { reloadApp(); }, sendPickup: function (d) { sendPickup(d.id); },
  wa: function (d) { whatsapp(d.type || 'jobs', d.id); }, del: function (d) { del(d.type, d.id); },
  pChallan: function (d) { if (ROLE === 'tech') return; pChallan(d.id); }, pChallanRec: function (d) { pChallanRec(d.id); }, pJobCard: function (d) { pJobCard(d.id); }, pDelivery: function (d) { if (ROLE === 'tech') return; pDelivery(d.id); },
  pVDispatch: function (d) { pVDispatch(d.id); }, pVReceipt: function (d) { pVReceipt(d.id); }, pReport: function () { if (ROLE === 'tech') return; pReport(); },
  pf: function (d) { pFilter = d.val; renderPending(); }, bf: function (d) { bFilter = d.val; renderBuy(); },
  accRefresh: function () { accLoad(); }, accShow: function (d) { accShow[d.key] = !accShow[d.key]; renderAccess(); }, accCopy: function (d) { accCopy(d.key); }, accToggle: function (d) { accToggle(d.key, d.on === '1'); },
  of: function (d) { oFilter = d.val; renderOffice(); }, newAsset: function () { openOfficeForm(''); }, asset: function (d) { openAsset(d.id); }, editAsset: function (d) { openOfficeForm(d.id); }, saveAsset: function (d, el) { saveAsset(el, d.id); },
  lkApple: function (d) { lookupGo('apple', d); }, lkLenovo: function (d) { lookupGo('lenovo', d); }, lkPsref: function (d) { lookupGo('psref', d); }, bbPrint: function () { bbPrintList(); }, ofPrint: function () { ofPrintList(); }, bbCfg: function (d) { bbPrintConfig(d.id); },
  newBuy: function () { openBuyForm(''); }, buy: function (d) { openBuy(d.id); }, editBuy: function (d) { openBuyForm(d.id); }, saveBuy: function (d, el) { saveBuy(el, d.id); },
  sellBuy: function (d) { openSell(d.id); }, saveSell: function (d, el) { saveSell(el, d.id); }, undoSell: function (d) { undoSell(d.id); },
  more: function () { openMore(); }, moreGo: function (d) { closeModal(); var b = document.querySelector('.bottomnav .nav[data-page="' + d.page + '"]'); if (b) b.click(); },
  sf: function (d) { sFilter = d.val; renderJobs(); }, vf: function (d) { vFilter = d.val; renderVendors(); },
  parts: function (d) { openParts(d.id); }, saveParts: function (d, el) { saveParts(el, d.id); },
  addPart: function () { $('pcList').insertAdjacentHTML('beforeend', partRow({})); }, delPart: function (d, el) { el.parentNode.remove(); },
  connect: connect, close: askClose
};
['input', 'change'].forEach(function (t) { document.addEventListener(t, function (e) { if (e.target && e.target.closest && e.target.closest('#mc')) MODAL_DIRTY = true; }); });
MO.dragSheet($('ov'), function () { return !MODAL_DIRTY || confirm('Discard what you have entered? It will be lost.'); }, closeModal);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('ov').classList.contains('on')) askClose(); });
document.addEventListener('click', function (e) {
  if (e.target === $('ov')) { if (hasForm()) return; return closeModal(); }   // tapping outside a form does nothing
  var el = e.target.closest('[data-act]'); if (!el) return;
  var fn = ACTS[el.dataset.act]; if (fn) fn(el.dataset, el);
});
document.addEventListener('click', function (e) { var p = e.target.closest && e.target.closest('.mpill'); if (p) { var i = p.querySelector('input'); try { if (i && i.showPicker) i.showPicker(); } catch (x) {} } });
document.addEventListener('keydown', function (e) {
  if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) { var pg = document.querySelector('.page.on'), si = pg && pg.querySelector('.sb input'); if (si) { e.preventDefault(); si.focus(); si.select(); return; } }
  if (e.key === 'Tab' && $('ov').classList.contains('on')) {
    var fs = Array.prototype.filter.call($('ov').querySelectorAll('button,[href],input,select,textarea,[tabindex="0"]'), function (x) { return !x.disabled && !x.hidden && x.offsetParent !== null; });
    if (fs.length) { var f0 = fs[0], f1 = fs[fs.length - 1]; if (e.shiftKey && (document.activeElement === f0 || document.activeElement === $('ov').firstElementChild)) { e.preventDefault(); f1.focus(); } else if (!e.shiftKey && document.activeElement === f1) { e.preventDefault(); f0.focus(); } }
  }
  if (e.key === 'Enter') {
    if (e.target.id === 'codeInput') { doLogin($('loginBtn')); return; }
    if (e.target.getAttribute && e.target.getAttribute('role') === 'button') e.target.click();
  }
});
document.addEventListener('input', function (e) { if (e.target.id && /-(final|sc)$/.test(e.target.id)) gstHint(); });
document.addEventListener('change', function (e) { var m = e.target.id && /^([de])-out$/.exec(e.target.id); if (m) { var un = e.target.value === 'Unrepaired'; $(m[1] + '-finw').hidden = un; $(m[1] + '-scw').hidden = !un; gstHint(); } });
document.addEventListener('input', function (e) { if (e.target.id && /-serial$/.test(e.target.id)) { var p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase(); try { e.target.setSelectionRange(p, p); } catch (x) {} } if (e.target.style && e.target.style.borderColor) e.target.style.borderColor = ''; if (e.target.id === 'd-final' || e.target.id === 'e-final') gstHint(); if (e.target.id === 'sSearch') { relOn.jobs = true; renderJobs(); } if (e.target.id === 'cSearch') { relOn.challans = true; renderChallans(); } if (e.target.id === 'vSearch') { relOn.vendors = true; renderVendors(); } if (e.target.id === 'pSearch') renderPending(); if (e.target.id === 'oSearch') renderOffice(); if (e.target.id === 'bSearch') renderBuy(); });
document.addEventListener('change', function (e) { if (e.target.id === 'f-date') oldDelToggle(); });
document.addEventListener('change', function (e) {
  var t = e.target.id;
  if (e.target.getAttribute('data-pick')) syncPick(e.target.getAttribute('data-pick'), t);
  if (/-ad-Antivirus$/.test(t || '')) { var avb = $(t.replace('-ad-Antivirus', '-avbox')); if (avb) { avb.hidden = !e.target.checked; if (e.target.checked && $(t.replace('-ad-Antivirus', '-avtech'))) $(t.replace('-ad-Antivirus', '-avtech')).focus(); } }
  if (e.target.getAttribute('data-supsel')) { openSupport(e.target.value); var ss = $('sup-brand'); if (ss) ss.focus(); return; }
  if (e.target.getAttribute('data-mf')) { monF[e.target.getAttribute('data-mf')] = /^\d{4}-\d{2}$/.test(e.target.value) ? e.target.value : ''; renderAll(); }
  if (e.target.getAttribute('data-gst')) gstHint();
  if (e.target.getAttribute('data-war')) syncWarranty(e.target.getAttribute('data-war'));
  if (t === 'c-job') { var j = byId(jobs, 'JobID', e.target.value); if (j) { setIf('c-cust', j.Customer); if (!v$('c-phone')) setPhoneBox('c-phone', j.Phone); setIf('c-addr', j.Address); setIf('c-land', j.Landmark); setIf('c-city', j.City); setIf('c-dist', j.District); if (j.State) $('c-state').value = j.State; setIf('c-pin', j.Pincode); setIf('c-mail', j.Email); if (!v$('c-prodsel')) { if (j.IDType) $('c-idtype').value = j.IDType; setIf('c-serial', j.Serial); $('c-na').checked = v$('c-serial') === 'N/A'; setPick('c', j.Product, j.Brand, j.Model); } setIf('c-prob', j.Problem); } }
  if (t === 'sup-qb') { var hb = SUPPORT.filter(function (x) { return x.k === e.target.value; })[0]; if (hb && $('sup-hint')) $('sup-hint').textContent = 'Needs: ' + hb.id + '. The number is copied for you, so just paste it on the brand page that opens.'; }
  if (t === 'sup-q') { var pos = e.target.selectionStart; renderSupport(); var nq = $('sup-q'); if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (er) {} } }
  if (t === 'x-job') { var k2 = byId(jobs, 'JobID', e.target.value); if (k2) { setIf('x-cust', k2.Customer); setIf('x-prod', k2.Product); setIf('x-brand', brandModel(k2)); setIf('x-serial', k2.Serial); setIf('x-prob', k2.Problem); } }
  if (t === 'v-job') { var k = byId(jobs, 'JobID', e.target.value); if (k) { setIf('v-cust', k.Customer); setIf('v-prod', k.Product); setIf('v-brand', brandModel(k)); setIf('v-serial', k.Serial); setIf('v-prob', k.Problem); } }
});
document.addEventListener('change', function (e) {
  if (e.target.classList && e.target.classList.contains('phin')) onPhotoPicked(e.target); });
document.addEventListener('input', function (e) { var t = e.target.id; if (t === 'f-phone' || t === 'e-phone' || t === 'c-phone' || t === 'f-otp' || t === 'e-otp') cleanPhoneBox(e.target); if (t === 'f-phone') showHist('f'); else if (t === 'c-phone') showHist('c'); });
document.addEventListener('change', function (e) { var t = e.target.id || ''; if (t === 'bb-cat') bbCatShow(); if (t === 'bb-use') bbUseShow(); if (t === 'of-cat') ofCatShow(); if (/-cc$/.test(t)) { var b = t.slice(0, -3); ccApply(b); if (b === 'f-phone') showHist('f'); else if (b === 'c-phone') showHist('c'); } });
document.addEventListener('visibilitychange', function () { if (!document.hidden && LIVE && CODE) { syncAll(true); checkUpdate(); } });
setInterval(function () { if (!document.hidden && LIVE && CODE && !$('ov').classList.contains('on')) syncAll(true); }, 90000);
