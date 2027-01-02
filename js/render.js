// Drawing screens: dashboard, job, challan and vendor lists
'use strict';
/* =====================================================================
   RENDERING
   ===================================================================== */
function monthBars() {
  [].forEach.call(document.querySelectorAll('.ordbtn'), function (b) { b.textContent = listOrder > 0 ? 'Oldest first' : 'Newest first'; });
  var now = ymNow(), last = ymShift(now, -1);
  ['jobs', 'challans', 'vendors', 'buybacks'].forEach(function (t) {
    var box = $('mb-' + t); if (!box) return;
    var cur = monF[t], lab = cur ? ymLabel(cur) : 'All months';
    box.innerHTML = '<div class="mnavb"><button type="button" class="mstep" data-act="mfStep" data-type="' + t + '" data-step="-1" aria-label="Previous month">&#9664;</button>' +
      '<label class="mpill"><span>' + esc(lab) + '</span><small>&#9662;</small><input class="mhid" type="month" id="mf-' + t + '" data-mf="' + t + '" value="' + esc(cur) + '" aria-label="Pick a month"></label>' +
      '<button type="button" class="mstep" data-act="mfStep" data-type="' + t + '" data-step="1" aria-label="Next month"' + (cur && cur >= now ? ' disabled' : '') + '>&#9654;</button></div>' +
      (cur ? '<button type="button" class="mchip mclr" data-act="mfSet" data-type="' + t + '" data-v="all" aria-label="Show all months">&#10005; All months</button>' : '') +
      [['this', 'This month', cur === now], ['last', 'Last month', cur === last]].map(function (c) {
        return '<button type="button" class="mchip' + (c[2] ? ' on' : '') + '" data-act="mfSet" data-type="' + t + '" data-v="' + c[0] + '" aria-pressed="' + c[2] + '">' + c[1] + '</button>'; }).join('');
  });
}
/* Grid / List view switch on Service, Challans, Vendor, Buy-back and Pending (remembered on this device) */
var VIEW_PAGES = ['job', 'chal', 'ven', 'buy', 'pend', 'off'], viewSt = {};
function viewOf(pg) {
  if (!viewSt[pg]) { var v = lsGet('pw_view_' + pg); viewSt[pg] = v === 'grid' || v === 'list' ? v : (window.matchMedia && matchMedia('(min-width:960px)').matches ? 'list' : 'grid'); }
  return viewSt[pg];
}
function applyViews() {
  VIEW_PAGES.forEach(function (pg) {
    var page = $('p-' + pg); if (!page) return;
    var v = viewOf(pg), sh = page.querySelector('.sh'), tg = page.querySelector('.vtog');
    if (!tg && sh) {
      tg = document.createElement('div'); tg.className = 'vtog'; tg.setAttribute('role', 'group'); tg.setAttribute('aria-label', 'View');
      tg.innerHTML = ['grid', 'list'].map(function (m) { return '<button type="button" data-act="viewSet" data-pg="' + pg + '" data-v="' + m + '" aria-label="' + (m === 'grid' ? 'Grid view' : 'List view') + '" title="' + (m === 'grid' ? 'Grid view' : 'List view') + '">' + ic(m) + '<span>' + (m === 'grid' ? 'Grid' : 'List') + '</span></button>'; }).join('');
      var st = sh.querySelector('.st'); if (st && st.nextSibling) sh.insertBefore(tg, st.nextSibling); else sh.appendChild(tg);
    }
    page.classList.toggle('v-list', v === 'list');
    if (tg) [].forEach.call(tg.querySelectorAll('button'), function (b) { var on = b.getAttribute('data-v') === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  });
}
/* skeleton placeholders shown while the first load runs */
function skTile() { return '<div class="sk-tile"><span class="sk sk-n"></span><span class="sk sk-l"></span></div>'; }
function skCard() { return '<div class="sk-card"><div class="sk-row"><span class="sk sk-w30"></span><span class="sk sk-pill"></span></div><span class="sk sk-w60 sk-h16"></span><span class="sk sk-w80"></span><div class="sk-row"><span class="sk sk-w40"></span><span class="sk sk-btn"></span></div></div>'; }
function skRows(n) { var h = ''; for (var i = 0; i < n; i++) h += '<div class="sk-line"><span class="sk sk-dot"></span><div><span class="sk sk-w60 sk-h14"></span><span class="sk sk-w40"></span></div></div>'; return h; }
function skList(n) { var h = ''; for (var i = 0; i < n; i++) h += skCard(); return h; }
function renderSkeletons() {
  applyViews();
  var set = function (id, h) { var e = $(id); if (e) { e.innerHTML = h; e.hidden = false; } };
  var tiles = ''; for (var i = 0; i < 6; i++) tiles += skTile();
  set('stats', '<div class="sk-tiles" aria-hidden="true">' + tiles + '</div>');
  set('feed', skRows(4)); set('vfeed', skRows(2));
  ['jobList', 'chalList', 'venList', 'pendList', 'buyList', 'offList'].forEach(function (id) { set(id, skList(3)); });
  set('bookPage', '<div class="sk-tiles" aria-hidden="true">' + tiles + '</div>' + skList(2));
}
function renderAll() { if (LOADING) return renderSkeletons(); applyViews(); if ($('p-book') && $('p-book').classList.contains('on')) renderBookPage(); syncCols(); monthBars(); renderCompany(); if ($('techBtn')) $('techBtn').hidden = !can('owner'); renderFollowup(); renderDash(); renderBuyHome(); renderJobs(); renderChallans(); renderVendors(); renderPending(); renderBuy(); renderOffice(); }

var dashSel = '', renSel = '';   // which dashboard box / renewal month is open
function dateVal(s) { var d = parseDMY(s); return d ? d.getTime() : 0; }
function dlRow(act, id, color, name, sub, dates, right) {
  return '<div class="act" data-act="' + act + '" data-id="' + esc(id) + '" tabindex="0" role="button"><div class="d" style="background:' + color + '"></div><div class="i"><div class="n">' + esc(name) + '</div><div class="s">' + esc(sub) + '</div><div class="s">' + esc(dates) + '</div></div>' + (right ? '<div class="t">' + esc(right) + '</div>' : '') + '</div>';
}
var STATUS_COLORS = { Pending: '#f97316', Progress: '#3b82f6', Delivered: '#2ecc71', Overdue: '#e03535' };
function renderDashList(jobs_, vend_, S) {
  var box = $('dashlist'), head = S.filter(function (s) { return s[0] === dashSel; })[0];
  box.hidden = !head;
  if (!head) { box.innerHTML = ''; return; }
  var rows;
  if (dashSel === 'vendor') {
    rows = vend_.filter(function (v) { return v.Status === 'At Vendor'; }).sort(function (a, b) { return dateVal(a.ExpectedReturn) - dateVal(b.ExpectedReturn); }).map(function (v) {
      return dlRow('vendor', v.VendorJobID, '#a78bfa', v.Customer || v.Product, v.VendorJobID + ' · ' + v.Product + ' · ' + v.VendorName, 'Sent ' + (v.SentDate || '—') + ' · Due back ' + (v.ExpectedReturn || '—'));
    });
  } else {
    var tdy = dayStart(0), tech = ROLE === 'tech';
    var keep = { total: function (j) { return !tech || j.Status !== 'Delivered'; }, pending: function (j) { return effStatus(j) === 'Pending'; },
      today: function (j) { return onDay(j.Date, tdy); }, dtoday: function (j) { return j.Status === 'Delivered' && onDay(j.DeliveryDate, tdy); },
      unassigned: function (j) { return j.Status !== 'Delivered' && !normTech(j.Technician); }, ready: function (j) { return j.Status !== 'Delivered' && !!parseDMY(j.ReadyDate); }, progress: function (j) { return effStatus(j) === 'Progress'; },
      done: function (j) { return effStatus(j) === 'Delivered'; }, over: function (j) { return effStatus(j) === 'Overdue'; }, pay: function (j) { return j.Status === 'Delivered' && j.Payment !== 'Paid'; }, unrep: isUnrep }[dashSel];
    var L = jobs_.filter(keep);
    if (dashSel === 'over') L.sort(function (a, b) { return dateVal(a.DueDate) - dateVal(b.DueDate); });
    else if (dashSel === 'done' || dashSel === 'pay' || dashSel === 'unrep') L.sort(function (a, b) { return dateVal(b.DeliveryDate) - dateVal(a.DeliveryDate); });
    rows = L.map(function (j) {
      var k = effStatus(j);
      return dlRow('job', j.JobID, STATUS_COLORS[k], j.Customer, j.JobID + ' · ' + j.Product + ' · ' + statusLabel(k),
        'Received ' + (j.Date || '—') + (j.Status === 'Delivered' ? ' · Delivered ' + (j.DeliveryDate || '—') : ' · Due ' + (j.DueDate || '—')), hasBill(j) ? money(totalOf(j)) : '');
    });
  }
  box.innerHTML = '<div class="dlh"><div class="ct">' + esc(head[2]) + ' (' + rows.length + ')</div><button type="button" class="tb" data-act="dash" data-k="' + esc(dashSel) + '">Close</button></div>' +
    (rows.join('') || '<div class="empty">Nothing here</div>');
}
/* ---- monthly money panel (owner): billed, collected, outstanding, add-ons, vendor fees; compared with the month before ---- */
var monSel = '', monK = '';
var monF = { jobs: '', challans: '', vendors: '', buybacks: '' };   // month shown in each register ('YYYY-MM' or '' for all)
var MF_DATE = { jobs: 'Date', challans: 'Date', vendors: 'SentDate', buybacks: 'Date' };
function inMonthF(type, r) { return !monF[type] || ymOf(r[MF_DATE[type]]) === monF[type]; }
function ymNow() { var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1); }
function ymShift(ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; var d = new Date(y, m, 1); return d.getFullYear() + '-' + p2(d.getMonth() + 1); }
function ymOf(dmy) { var d = parseDMY(dmy); return d ? d.getFullYear() + '-' + p2(d.getMonth() + 1) : ''; }
function ymLabel(ym) { return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4); }
function monthStats(ym, jobs_, vend_) {
  var r = { recv: [], billed: [], paid: [], due: [], vend: [], bill: 0, col: 0, out: 0, add: 0, fee: 0 };
  jobs_.forEach(function (j) {
    if (ymOf(j.Date) === ym) r.recv.push(j);
    if (j.Status === 'Delivered' && ymOf(j.DeliveryDate) === ym) {
      var t = totalOf(j); r.billed.push(j); r.bill += t; r.add += addonTotal(j);
      if (j.Payment === 'Paid') { r.paid.push(j); r.col += t; } else { r.due.push(j); r.out += t; }
    }
  });
  vend_.forEach(function (v) { if (ymOf(v.ActualReturn || v.SentDate) === ym) { r.vend.push(v); r.fee += numOf(v.VendorCharge) || 0; } });
  return r;
}
function rs(n) { return 'Rs. ' + Math.round(n).toLocaleString('en-IN'); }
function delta(cur, prev, goodUp) {
  if (!prev && !cur) return '<span class="dl0">no change</span>';
  if (!prev) return '<span class="dl0">new this month</span>';
  var p = Math.round((cur - prev) / prev * 100), up = p >= 0;
  return '<span class="' + (p === 0 ? 'dl0' : (up === goodUp ? 'dlg' : 'dlr')) + '">' + (up ? '&#9650; ' : '&#9660; ') + Math.abs(p) + '% vs last month</span>';
}
function renderMoney(jobs_, vend_) {
  var box = $('money'); if (!box) return;
  if (!can('del')) { box.hidden = true; return; }
  box.hidden = false;
  var ym = monSel || ymNow(), pm = ymShift(ym, -1), a = monthStats(ym, jobs_, vend_), b = monthStats(pm, jobs_, vend_);
  var T = [
    ['recv', 'Jobs received', String(a.recv.length), 'Last month ' + b.recv.length, delta(a.recv.length, b.recv.length, true)],
    ['billed', 'Billed (delivered)', rs(a.bill), 'Last month ' + rs(b.bill), delta(a.bill, b.bill, true)],
    ['paid', 'Collected', rs(a.col), a.paid.length + (a.paid.length === 1 ? ' job paid' : ' jobs paid'), ''],
    ['due', 'Payment due', rs(a.out), a.due.length + (a.due.length === 1 ? ' job unpaid' : ' jobs unpaid'), ''],
    ['vend', 'Vendor fees', rs(a.fee), 'Last month ' + rs(b.fee) + ' (' + b.vend.length + (b.vend.length === 1 ? ' job)' : ' jobs)'), delta(a.fee, b.fee, false)],
    ['net', 'After vendor fees', rs(a.bill - a.fee), 'Billed minus vendor fees', '']];
  var html = '<div class="dlh"><div class="ct">Money &middot; ' + esc(ymLabel(ym)) + '</div><div class="mnav" role="group" aria-label="Choose month">' +
    '<button type="button" class="tb" data-act="monPrev" aria-label="Previous month">&#9664;</button>' +
    '<button type="button" class="tb" data-act="monNow"' + (ym === ymNow() ? ' disabled' : '') + '>This month</button>' +
    '<button type="button" class="tb" data-act="monNext" aria-label="Next month"' + (ym >= ymNow() ? ' disabled' : '') + '>&#9654;</button></div></div>' +
    '<div class="mgrid">' + T.map(function (t) {
      var on = monK === t[0], clickable = t[0] !== 'net';
      return (clickable ? '<button type="button" class="mt2' + (on ? ' on' : '') + '" data-act="monList" data-k="' + t[0] + '" aria-expanded="' + on + '">' : '<div class="mt2 st0">') +
        '<small>' + esc(t[1]) + '</small><b>' + esc(t[2]) + '</b><span class="ms">' + esc(t[3]) + '</span>' + t[4] + (clickable ? '</button>' : '</div>');
    }).join('') + '</div>';
  if (monK && monK !== 'net') {
    var rows;
    if (monK === 'vend') rows = a.vend.map(function (v) { return dlRow('vendor', v.VendorJobID, '#a78bfa', v.Customer || v.Product, v.VendorJobID + ' · ' + v.Product + ' · ' + v.VendorName, (v.Status || '') + ' · Sent ' + (v.SentDate || '—'), v.VendorCharge ? money(v.VendorCharge) : 'fee not entered'); });
    else rows = (a[monK] || []).map(function (j) { var k = effStatus(j); return dlRow('job', j.JobID, STATUS_COLORS[k], j.Customer, j.JobID + ' · ' + j.Product, 'Received ' + (j.Date || '—') + (j.DeliveryDate ? ' · Delivered ' + j.DeliveryDate : ''), hasBill(j) ? money(totalOf(j)) : ''); });
    html += '<div class="mlist">' + (rows.join('') || '<div class="empty">Nothing in this month</div>') + '</div>';
  }
  html += '<p class="mnote">Billed = final amount (or service charge if unrepaired) + add-ons + GST for jobs delivered in the month. Vendor fees are by return date (or sent date if not yet returned).</p>';
  box.innerHTML = html;
}
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Month-wise Antivirus / AMC renewals: any month still overdue, then this month and the next 12.
function renderRenewals(jobs_) {
  var by = {}, key = function (d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1); };
  jobs_.forEach(function (j) { var d = renewDue(j); if (d) (by[key(d)] = by[key(d)] || []).push({ j: j, d: d }); });
  var now = new Date(), thisKey = key(now), keys = Object.keys(by).filter(function (k) { return k < thisKey; });
  for (var i = 0; i <= 12; i++) keys.push(key(new Date(now.getFullYear(), now.getMonth() + i, 1)));
  keys.sort();
  var label = function (k) { return MONTHS[+k.slice(5) - 1] + ' ' + k.slice(0, 4); };
  var html = '<div class="ct">Renewals month-wise (Antivirus / AMC)</div><div class="rens">' + keys.map(function (k) {
    var L = by[k] || [], amt = L.reduce(function (t, x) { return t + addonTotal(x.j); }, 0);
    return '<button type="button" class="ren' + (renSel === k ? ' on' : '') + (L.length ? '' : ' none') + (k < thisKey ? ' late' : '') + '" data-act="renMonth" data-m="' + k + '" aria-expanded="' + (renSel === k) + '"><small>' + label(k) + '</small><b>' + L.length + '</b><small>' + (k < thisKey ? 'Overdue' : (amt ? 'Rs. ' + amt.toLocaleString('en-IN') : '—')) + '</small></button>';
  }).join('') + '</div>';
  if (renSel && keys.indexOf(renSel) >= 0) {
    var rows = (by[renSel] || []).sort(function (a, b) { return a.d - b.d; }).map(function (x) {
      return dlRow('job', x.j.JobID, '#f5a623', x.j.Customer, x.j.JobID + ' · ' + x.j.Product + ' · ' + x.j.Phone, 'Renew by ' + fmt(x.d) + ' · ' + addonText(x.j));
    });
    html += rows.join('') || '<div class="empty">No renewals in ' + label(renSel) + '</div>';
  }
  $('renew').innerHTML = html;
}
function markRenewed(id) {
  var j = byId(jobs, 'JobID', id); if (!j) return;
  var due = renewDue(j); if (!due) return;
  var next = addYear(due);
  if (!confirm('Mark ' + addonText(j) + ' as renewed for ' + j.Customer + '? The next renewal becomes ' + fmt(next) + '.')) return;
  var iso = next.getFullYear() + '-' + p2(next.getMonth() + 1) + '-' + p2(next.getDate());
  updRec('jobs', id, { RenewDate: iso }).then(function (rec) { replaceLocal('jobs', rec); renderAll(); openJob(id); toast('Renewal recorded'); }).catch(explain);
}

function mineJob(j) { return !!ME && normTech(j.Technician) === ME; }
function renderDash() {
  var tech = ROLE === 'tech', desk = ROLE === 'staff', tdy = dayStart(0);
  var jobs_ = jobs.filter(inStore), vend_ = tech ? [] : vendors.filter(inStore);
  if (tech) jobs_ = jobs_.filter(mineJob);
  ['renew', 'vcard'].forEach(function (id) { if ($(id)) $(id).hidden = tech; });
  if ($('dash2')) $('dash2').className = 'dash2' + (tech ? ' one' : '');
  if ($('feedT')) $('feedT').textContent = tech ? 'My work, most urgent first' : 'Needs attention & recent jobs';
  var c = { Pending: 0, Progress: 0, Delivered: 0, Overdue: 0, Hold: 0 };
  jobs_.forEach(function (j) { c[effStatus(j)]++; });
  var atV = vend_.filter(function (v) { return v.Status === 'At Vendor'; }).length;
  var unrepN = jobs_.filter(isUnrep).length;
  var cnt = function (f) { return jobs_.filter(f).length; };
  var open_ = function (j) { return j.Status !== 'Delivered'; };
  var delivT = function (j) { return j.Status === 'Delivered' && onDay(j.DeliveryDate, tdy); };
  var readyN = cnt(function (j) { return open_(j) && !!parseDMY(j.ReadyDate); });
  var recvT = ['today', cnt(function (j) { return onDay(j.Date, tdy); }), 'Received today'], dlvT = ['dtoday', cnt(delivT), 'Delivered today'], rdyT = ['ready', readyN, 'Ready for pickup'];
  var unasT = ['unassigned', cnt(function (j) { return open_(j) && !normTech(j.Technician); }), 'Unassigned'];
  var allT = [['total', jobs_.length, 'Total Jobs'], ['pending', c.Pending, 'Pending'], ['progress', c.Progress, 'In Progress'], ['done', c.Delivered, 'Delivered'], ['over', c.Overdue, 'Overdue'], ['unrep', unrepN, 'Unrepaired'], ['vendor', atV, 'At Vendor'],
    ['pay', cnt(function (j) { return j.Status === 'Delivered' && j.Payment !== 'Paid'; }), 'Payment pending']];
  var G = tech ? [['', [['total', cnt(open_), 'My open jobs'], ['pending', c.Pending, 'To start'], ['progress', c.Progress, 'In progress'], ['over', c.Overdue, 'Overdue'], ['ready', readyN, 'Finished, waiting for pickup']]]]
    : [['Needs action', [rdyT, unasT]], ['All jobs', allT]];   // daily figures live in the Day book section
  var S = []; G.forEach(function (g) { S = S.concat(g[1]); });
  var hello = $('dHello');
  if (hello) {
    if (tech) hello.innerHTML = ME ? 'Hello <b>' + esc(ME) + '</b>. You have <b>' + cnt(open_) + '</b> open job' + (cnt(open_) === 1 ? '' : 's') + (c.Pending ? ', <b>' + c.Pending + '</b> to start' : '') + '. <button type="button" class="linkbtn" data-act="meOpen">Not you?</button>' : '<b>Choose your name</b> to see your jobs. <button type="button" class="linkbtn" data-act="meOpen">Choose</button>';
    else if (desk) hello.innerHTML = 'Front desk: <b>' + readyN + '</b> waiting for pickup, <b>' + unasT[1] + '</b> without an engineer. Daily figures are in <button type="button" class="linkbtn" data-act="book">Day book</button>.';
    else hello.textContent = '';
    hello.hidden = !hello.innerHTML;
  }
  $('stats').className = 'stats grp' + (tech ? ' tech' : '');
  $('stats').innerHTML = G.map(function (g) {
    return (g[0] ? '<div class="slabel">' + esc(g[0]) + '</div>' : '') + g[1].map(function (s) {
      var on = dashSel === s[0];
      return '<button type="button" class="stat k-' + s[0] + (on ? ' on' : '') + '" data-act="' + (s[3] || 'dash') + '" data-k="' + s[0] + '" aria-expanded="' + on + '"><b>' + s[1] + '</b><small>' + s[2] + '</small></button>';
    }).join('');
  }).join('');
  renderDashList(jobs_, vend_, S);
  renderRenewals(jobs_);
  renderMoney(jobs_, vend_);
  var attention = jobs_.filter(function (j) { return effStatus(j) === 'Overdue'; });
  var rest = jobs_.filter(function (j) { return effStatus(j) !== 'Overdue'; });
  var list = attention.concat(rest).slice(0, 7);
  if (tech) list = attention.concat(rest.filter(open_).sort(function (a, b) { return (dateVal(a.DueDate) || 9e15) - (dateVal(b.DueDate) || 9e15); })).slice(0, 12);
  var colors = { Pending: '#f97316', Progress: '#3b82f6', Delivered: '#2ecc71', Overdue: '#e03535' };
  $('feed').innerHTML = list.length ? list.map(function (j) {
    var k = effStatus(j);
    return '<div class="act" data-act="job" data-id="' + esc(j.JobID) + '"><div class="d" style="background:' + colors[k] + '"></div><div class="i"><div class="n">' + esc(j.Customer) + '</div><div class="s">' + esc(j.JobID) + ' · ' + esc(j.Product) + (k === 'Overdue' ? ' · OVERDUE' : '') + '</div></div><div class="t">' + esc(j.Date) + '</div></div>';
  }).join('') : (tech ? '<div class="empty"><b>' + (ME ? 'No open jobs assigned to you' : 'Choose your name first') + '</b>' + (ME ? '' : '<button type="button" class="tb" data-act="meOpen">Choose your name</button>') + '</div>' : '<div class="empty">No jobs yet</div>');

  var atVen = vend_.filter(function (v) { return v.Status === 'At Vendor'; }), tday = new Date(); tday.setHours(0, 0, 0, 0);
  $('vfeed').innerHTML = atVen.length ? atVen.map(function (v) {
    var late = parseDMY(v.ExpectedReturn) && parseDMY(v.ExpectedReturn) < tday;
    return '<div class="act" data-act="vendor" data-id="' + esc(v.VendorJobID) + '"><div class="d" style="background:' + (late ? '#ff5a4f' : '#a78bfa') + '"></div><div class="i"><div class="n">' + esc(v.Product) + ' → ' + esc(v.VendorName) + '</div><div class="s">' + esc(v.VendorJobID) + ' · ' + esc(v.Customer || '') + '</div></div><div class="t" style="' + (late ? 'color:#ff5a4f;font-weight:700' : '') + '">' + (late ? 'Late · ' : 'Due ') + esc(v.ExpectedReturn || '—') + '</div></div>';
  }).join('') : '<div class="empty">Nothing is waiting at a vendor</div>';

  var b = $('banner');
  if (!LIVE) {
    b.hidden = false;
    b.innerHTML = '<h4>Demo mode: nothing here is saved</h4><p>Paste your Google Apps Script Web App URL to connect the shared Google Sheet.</p><div class="row"><input class="fi" id="apiIn" placeholder="https://script.google.com/macros/s/…/exec"><button class="add" data-act="connect">Connect</button></div>';
  } else { b.hidden = true; }
}

function emptyBox(filtered, msgF, msg0, act, lbl) {
  return '<div class="empty"><b>' + (filtered ? msgF : msg0) + '</b><span>' + (filtered ? 'Try a different filter, month or search.' : 'Add the first one to get started.') + '</span>' +
    (filtered ? '<button type="button" class="tb" data-act="resetFilters">Clear filters</button>' : (can('write') ? '<button type="button" class="tb" data-act="' + act + '">' + lbl + '</button>' : '')) + '</div>';
}
function tabsHTML(list, cur, act, counts) {
  return list.map(function (t) { return '<button class="tab' + (t === cur ? ' on' : '') + '" data-act="' + act + '" data-val="' + esc(t) + '" aria-pressed="' + (t === cur) + '">' + esc(t) + (counts && counts[t] != null ? ' <span class="cnt">' + counts[t] + '</span>' : '') + '</button>'; }).join('');
}

// Universal search: every word must match somewhere; best matches (job ID, then customer, product ...) come first
var relOn = { jobs: true, challans: true, vendors: true, buybacks: true };   // true = best match first; clicking a column header switches to that column's order
function searchScore(fields, qs) {
  var words = qs.toLowerCase().split(/\s+/).filter(Boolean), total = 0;
  for (var i = 0; i < words.length; i++) {
    var w = words[i], best = 0;
    for (var f = 0; f < fields.length; f++) {
      var t = String(fields[f][0] == null ? '' : fields[f][0]).toLowerCase(), wt = fields[f][1];
      if (!t) continue;
      var at = t.indexOf(w); if (at < 0) continue;
      var sc = wt * (t === w ? 4 : (at === 0 ? 3 : (t.charAt(at - 1) === ' ' ? 2 : 1)));
      if (sc > best) best = sc;
    }
    if (!best) return -1;
    total += best;
  }
  return total;
}
function jobFields(j) { return [[j.JobID, 50], [j.Customer, 40], [j.Product, 30], [j.Brand, 25], [j.Model, 25], [j.Phone, 20], [j.Serial, 20], [j.Technician, 10], [j.Problem, 10]]; }
function searchInfo(id, n, q, extra) {
  var el = $(id); if (!el) return;
  el.innerHTML = q ? esc(n + (n === 1 ? ' match' : ' matches') + ' for "' + q + '"') + (extra || '') : '';
  var c = el.parentNode.querySelector('.sclr'); if (c) c.hidden = !q;
}
function renderJobs() {
  var q = $('sSearch').value.trim(), cnt = { All: 0, Pending: 0, 'In Progress': 0, 'On Hold': 0, Delivered: 0, Overdue: 0, Unassigned: 0, 'My jobs': 0 }, sc = {};
  if (ROLE === 'tech' && !ME && !meAsked && jobs.length) { meAsked = true; openMe(); }
  if (ROLE === 'tech' && ME && !meDefault) { meDefault = true; sFilter = 'My jobs'; }
  var base = jobs.filter(inStore).filter(function (j) {
    if (!q && !inMonthF('jobs', j)) return false;   // searching looks in ALL months
    var ok = true;
    if (q) { var v = searchScore(jobFields(j), q); ok = v >= 0; sc[j.JobID] = v; }
    if (ok) {
      cnt.All++; var l = statusLabel(effStatus(j)); if (cnt[l] != null && l !== 'Unassigned' && l !== 'My jobs') cnt[l]++;
      if (j.Status !== 'Delivered') { if (!normTech(j.Technician)) cnt.Unassigned++; if (ME && normTech(j.Technician) === ME) cnt['My jobs']++; }
    }
    return ok;
  });
  var tabs = ['All', 'Pending', 'In Progress', 'On Hold', 'Delivered', 'Overdue'];
  if (ROLE === 'tech') { if (ME) tabs.unshift('My jobs'); } else tabs.push('Unassigned');
  if (tabs.indexOf(sFilter) < 0) sFilter = 'All';
  $('sTabs').innerHTML = tabsHTML(tabs, sFilter, 'sf', cnt) + (ROLE === 'tech' ? '<button type="button" class="tab" data-act="meOpen">' + (ME ? 'Working as ' + esc(ME) + ' (change)' : 'Choose your name') + '</button>' : '');
  var f = base.filter(function (j) {
    if (sFilter === 'My jobs') return j.Status !== 'Delivered' && normTech(j.Technician) === ME;
    if (sFilter === 'Unassigned') return j.Status !== 'Delivered' && !normTech(j.Technician);
    return sFilter === 'All' || statusLabel(effStatus(j)) === sFilter;
  });
  f = ordered(f, 'Date', 'JobID');
  if (q && relOn.jobs) f.sort(function (a, b) { return (sc[b.JobID] - sc[a.JobID]); });   // stable: ties keep the date order
  searchInfo('sInfo', f.length, q, $('mf-jobs').value ? ' (all months)' : '');
  $('jobList').innerHTML = f.length ? f.map(function (j) {
    var k = effStatus(j);
    return '<div class="item c-' + k + '" data-act="job" data-id="' + esc(j.JobID) + '" tabindex="0" role="button">' +
      '<div class="it"><span class="id">' + esc(j.JobID) + '</span>' + badge(k) + '</div>' +
      '<div class="nm">' + esc(j.Customer) + '</div><div class="pr">' + esc(j.Product) + (brandModel(j) ? ' · ' + esc(brandModel(j)) : '') + '</div>' +
      '<div class="meta"><span>Received <b>' + esc(j.Date) + '</b></span><span class="' + (k === 'Overdue' ? 'late' : '') + '">Due <b>' + esc(j.DueDate || '—') + '</b></span></div>' +
      '<div class="meta" style="margin-top:8px"><span>Amount <b>' + esc(hasBill(j) ? money(totalOf(j)) : '—') + '</b></span>' + (j.Technician ? '<span class="tech">' + esc(j.Technician) + '</span>' : '') + stTag(j) + callBtn(j.Phone) + '</div></div>';
  }).join('') : emptyBox(q || sFilter !== 'All' || $('mf-jobs').value, 'No jobs match', 'No jobs yet', 'newJob', '+ New Job');
  $('jobTable').innerHTML = tableHTML('jobs', f, q && relOn.jobs ? 'rel' : '');
}

function renderChallans() {
  var q = $('cSearch').value.trim(), sc = {};
  var f = challans.filter(inStore).filter(function (c) {
    if (!q) return inMonthF('challans', c);
    var v = searchScore([[c.ChallanID, 50], [c.JobNo, 45], [c.Customer, 40], [c.Product, 30], [c.Brand, 25], [c.Phone, 20], [c.Serial, 20]], q); sc[c.ChallanID] = v; return v >= 0;
  });
  f = ordered(f, 'Date', 'ChallanID');
  if (q && relOn.challans) f.sort(function (a, b) { return sc[b.ChallanID] - sc[a.ChallanID]; });
  searchInfo('cInfo', f.length, q, $('mf-challans').value ? ' (all months)' : '');
  $('chalList').innerHTML = f.length ? f.map(function (c) {
    return '<div class="item c-Progress" data-act="challan" data-id="' + esc(c.ChallanID) + '" tabindex="0" role="button">' +
      '<div class="it"><span class="id">' + esc(c.ChallanID) + '</span><span class="badge b-Progress">' + esc(c.CallType || '') + '</span></div>' +
      '<div class="nm">' + esc(c.Customer) + '</div><div class="pr">' + esc(c.Product) + ' · ' + esc(c.ServiceType || '') + '</div>' +
      '<div class="meta"><span>' + esc(c.Date) + '</span><span>Job ' + esc(c.JobNo || '—') + '</span></div></div>';
  }).join('') : '<div class="empty">No challans</div>';
  $('chalTable').innerHTML = tableHTML('challans', f);
}

function renderVendors() {
  var q = $('vSearch').value.trim(), sc = {};
  var vb = vendors.filter(inStore).filter(function (v) {
    if (!q) return inMonthF('vendors', v);
    var x = searchScore([[v.VendorJobID, 50], [v.JobNo, 45], [v.Customer, 40], [v.Product, 30], [v.Brand, 25], [v.VendorName, 25], [v.Serial, 20], [v.Problem, 10], [v.WorkDone, 10]], q); sc[v.VendorJobID] = x; return x >= 0;
  }), vc = { All: vb.length, 'At Vendor': 0, 'Received Back': 0, Delivered: 0 };
  vb.forEach(function (v) { if (vc[v.Status] != null) vc[v.Status]++; });
  $('vTabs').innerHTML = tabsHTML(['All', 'At Vendor', 'Received Back', 'Delivered'], vFilter, 'vf', vc);
  var f = vb.filter(function (v) { return vFilter === 'All' || v.Status === vFilter; });
  f = ordered(f, 'SentDate', 'VendorJobID');
  if (q && relOn.vendors) f.sort(function (a, b) { return sc[b.VendorJobID] - sc[a.VendorJobID]; });
  searchInfo('vInfo', f.length, q, $('mf-vendors').value ? ' (all months)' : '');
  var t = new Date(); t.setHours(0, 0, 0, 0);
  $('venList').innerHTML = f.length ? f.map(function (v) {
    var late = v.Status === 'At Vendor' && parseDMY(v.ExpectedReturn) && parseDMY(v.ExpectedReturn) < t;
    return '<div class="item c-Vendor" data-act="vendor" data-id="' + esc(v.VendorJobID) + '" tabindex="0" role="button">' +
      '<div class="it"><span class="id" style="color:var(--purple)">' + esc(v.VendorJobID) + '</span><span class="badge b-' + vStatusKey(v) + '">' + esc(v.Status) + '</span></div>' +
      '<div class="nm">' + esc(v.Customer || '—') + '</div>' +
      '<div class="pr">' + esc(v.Product) + ' → <span style="color:var(--purple)">' + esc(v.VendorName) + '</span></div>' +
      '<div class="vwk"><div><b>Problem:</b> ' + esc(v.Problem || '—') + '</div><div><b>Work done:</b> ' + (v.WorkDone ? esc(v.WorkDone) : '<span class="mute">not updated yet</span>') + '</div><div class="' + (late ? 'late' : '') + '"><b>Status:</b> ' + esc(vendorProgress(v)) + '</div></div>' +
      '<div class="meta"><span>Sent ' + esc(v.SentDate) + '</span>' +
      (v.VendorCharge ? '<span>' + esc(money(v.VendorCharge)) + '</span>' : '') + '</div></div>';
  }).join('') : emptyBox(vFilter !== 'All' || $('mf-vendors').value, 'No vendor jobs match', 'No vendor jobs yet', 'newVendor', '+ Send to Vendor');
  $('venTable').innerHTML = tableHTML('vendors', f, q && relOn.vendors ? 'rel' : '');
}

