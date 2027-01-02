// Pending service: every job that is not delivered yet, oldest first
'use strict';
/* =====================================================================
   PENDING PAGE
   ===================================================================== */
var pFilter = 'All open';
function pendingJobs() { return jobs.filter(inStore).filter(function (j) { return j.Status !== 'Delivered'; }); }
function renderPending() {
  if (!$('pendList')) return;
  var q = $('pSearch') ? $('pSearch').value.trim() : '', sc = {};
  var open = pendingJobs().filter(function (j) {
    if (!q) return true;
    var v = searchScore(jobFields(j), q); sc[j.JobID] = v; return v >= 0;
  });
  var hold = function (j) { return j.Status === 'On Hold'; }, over = function (j) { return effStatus(j) === 'Overdue'; };
  var ready = function (j) { return !!parseDMY(j.ReadyDate); }, unas = function (j) { return !normTech(j.Technician); };
  var cnt = { 'All open': open.length, 'On hold': open.filter(hold).length, Overdue: open.filter(over).length, 'Ready for pickup': open.filter(ready).length, Unassigned: open.filter(unas).length };
  var tabs = ['All open', 'On hold', 'Overdue', 'Ready for pickup', 'Unassigned'];
  if (tabs.indexOf(pFilter) < 0) pFilter = 'All open';
  $('pTabs').innerHTML = tabsHTML(tabs, pFilter, 'pf', cnt);
  var f = open.filter(pFilter === 'On hold' ? hold : pFilter === 'Overdue' ? over : pFilter === 'Ready for pickup' ? ready : pFilter === 'Unassigned' ? unas : function () { return true; });
  f.sort(function (a, b) { return (q ? sc[b.JobID] - sc[a.JobID] : 0) || (dateVal(a.Date) - dateVal(b.Date)) || (a.JobID < b.JobID ? -1 : 1); });   // oldest first
  var oldest = open.reduce(function (m, j) { var d = daysSince(j.Date); return d != null && d > m ? d : m; }, 0);
  $('pSum').innerHTML = '<div><b>' + cnt['All open'] + '</b><span>open jobs</span></div><div><b>' + cnt['On hold'] + '</b><span>on hold</span></div><div><b>' + cnt.Overdue + '</b><span>overdue</span></div><div><b>' + oldest + '</b><span>oldest, days</span></div>';
  $('pInfo').textContent = q ? f.length + (f.length === 1 ? ' job matches' : ' jobs match') : '';
  $('pendList').innerHTML = f.length ? f.map(function (j) {
    var k = effStatus(j), d = daysSince(j.Date), late = k === 'Overdue';
    return '<div class="item c-' + k + '" data-act="job" data-id="' + esc(j.JobID) + '" tabindex="0" role="button">' +
      '<div class="it"><span class="id">' + esc(j.JobID) + '</span>' + badge(k) + '</div>' +
      '<div class="nm">' + esc(j.Customer) + '</div><div class="pr">' + esc(j.Product) + (brandModel(j) ? ' · ' + esc(brandModel(j)) : '') + '</div>' +
      (hold(j) ? '<div class="pholdn">' + ic('pause') + ' ' + esc(j.HoldReason || 'On hold') + '</div>' : (j.Problem ? '<div class="pprob">' + esc(j.Problem) + '</div>' : '')) +
      '<div class="meta"><span>Received <b>' + esc(j.Date) + '</b></span><span class="' + (late ? 'late' : '') + '"><b>' + (d == null ? '—' : d === 0 ? 'Today' : d + (d === 1 ? ' day' : ' days')) + '</b> pending</span></div>' +
      '<div class="meta" style="margin-top:8px">' + (j.Technician ? '<span class="tech">' + esc(j.Technician) + '</span>' : '<span class="tech unas">Unassigned</span>') + stTag(j) + (ready(j) ? '<span class="tg g">Ready</span>' : '') + callBtn(j.Phone) + '</div></div>';
  }).join('') : emptyBox(q || pFilter !== 'All open', 'No jobs match', 'Nothing pending. Every job is delivered.', '', '');
  if ($('pendTable')) $('pendTable').innerHTML = tableHTML('jobs', f, 'rel');
}

// Phones: the less-used pages live behind "More" so the bottom bar stays at five buttons
function openMore() {
  var item = function (page, icon, t, s) { var b = document.querySelector('.bottomnav .nav[data-page="' + page + '"]'); if (!b || b.hidden) return ''; return '<div class="pi" data-act="moreGo" data-page="' + page + '"><span class="pic">' + ic(icon) + '</span><div><b>' + t + '</b><small>' + s + '</small></div></div>'; };
  openModal('<div class="mh"><div class="mt">More</div></div>' + item('ven', 'truck', 'Vendor job work', 'Items sent to vendors for repair') + item('buy', 'tag', 'Buy-back', 'Second-hand devices bought and sold') + item('off', 'pc', 'Office systems', 'Your own computers, printers and CCTV') + item('acc', 'lock', 'Staff access', 'Logins, codes, blocked or active, last login') + item('sup', 'phone', 'Support &amp; warranty', 'Brand warranty check, toll-free numbers, centres') + '<button class="no" data-act="close">Close</button>');
}
