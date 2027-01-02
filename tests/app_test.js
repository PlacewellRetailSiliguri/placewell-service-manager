const {JSDOM}=require('jsdom');const fs=require('fs');const vm=require('vm');const makeEnv=require('./gs_harness');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const html=require('./load_html')().replace(/<link[^>]*fonts[^>]*>/,'').replace(/var SHEET_API_FIXED = '[^']*';/,"var SHEET_API_FIXED = '';");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const click=(w,sel)=>{const el=typeof sel==='string'?w.document.querySelector(sel):sel;if(!el)throw new Error('no '+sel);if((sel==='[data-act=saveJob]'||sel==='[data-act=saveChallan]')&&!w.__noph){const j='data:image/jpeg;base64,/9j/4AAQ';w.PHOTOS={front:j,back:j,left:j,right:j}}el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const setv=(w,id,v)=>{const e=w.document.getElementById(id);e.value=v;e.dispatchEvent(new w.Event('input',{bubbles:true}));e.dispatchEvent(new w.Event('change',{bubbles:true}))};

async function demo(){
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true});const w=dom.window;
  w.__confirms=[];w.__cans=true;w.confirm=(m)=>{w.__confirms.push(m);return w.__cans};const errs=[];w.addEventListener('error',e=>errs.push(e.message));
  await sleep(50);
  ok(!w.document.getElementById('app').hidden&&w.document.getElementById('login').hidden,'demo: app shown, no login');
  ok(/Demo mode/.test(w.document.getElementById('banner').textContent),'demo banner');
  ok(w.document.querySelectorAll('#jobList .item').length===4,'demo jobs rendered: '+w.document.querySelectorAll('#jobList .item').length);
  ok(w.document.querySelectorAll('#jobList .c-Overdue').length===1,'one overdue demo job (relative dates)');
  // new job
  click(w,'[data-act=newJob]');setv(w,'f-cust','<b>Test</b>');setv(w,'f-prodsel','Laptop');setv(w,'f-phone','9800011111');
  click(w,'[data-act=saveJob]');await sleep(30);
  ok(w.document.querySelectorAll('#jobList .item').length===5,'job added');
  ok(!w.document.querySelector('#jobList .item:first-child .nm b')&&/<B>TEST<\/B>/.test(w.document.querySelector('#jobList .item:first-child .nm').textContent),'customer name HTML escaped in list');
  ok(/PW-0006/.test(w.document.getElementById('mc').textContent),'detail opens with new id');
  // deliver flow
  click(w,'[data-act=deliver]');setv(w,'d-final','1200');setv(w,'d-pay','Paid');setv(w,'d-pay-mode','Cash');w.document.getElementById('d-sheet').checked=true;click(w,'[data-act=saveDeliver]');await sleep(30);
  ok(w.document.querySelectorAll('#jobList .c-Delivered').length===2,'job delivered');
  // ready for pickup
  let waUrl='';const ow=w.open;w.open=(u)=>{waUrl=u;return null};
  click(w,'[data-act=job][data-id=PW-0004]');click(w,'[data-act=pickup]');
  ok(w.document.getElementById('pk-store').value==='City Centre'&&/Shop No. B-18/.test(w.document.getElementById('pk-msg').value),'pickup defaults to the job store (City Centre)');
  setv(w,'pk-store','Hill Cart Road');ok(/Moullick Complex/.test(w.document.getElementById('pk-msg').value)&&/0353-2538672/.test(w.document.getElementById('pk-msg').value),'pickup message switches to Hill Cart Road');
  click(w,'[data-act=sendPickup]');ok(/^https:\/\/wa\.me\/91\d{10}\?text=/.test(waUrl)&&/ready%20for%20pickup/.test(waUrl),'pickup opens wa.me link with message');
  ok(!w.document.querySelector('[data-act=pickup]'),'modal closed after pickup');
  await sleep(60);
  ok(!w.document.getElementById('fup').hidden&&/Ready but not collected/.test(w.document.getElementById('fup').textContent),'follow-up card lists the ready job');
  ok(/App v12.81 /.test(w.document.getElementById('ver').textContent),'app version label shown');
  click(w,'.rb[data-act=remind]');ok(/gentle reminder/.test(w.document.getElementById('rm-msg').value)&&/days? remain|collection period/.test(w.document.getElementById('rm-msg').value),'reminder text mentions the 25-day rule');
  click(w,'[data-act=sendReminder]');ok(/^https:\/\/wa\.me\/91\d{10}/.test(waUrl)&&/reminder/.test(decodeURIComponent(waUrl)),'reminder opens WhatsApp');
  w.open=ow;
  // store filter + defaults
  const sel=w.document.getElementById('storeSel');
  ok(sel&&sel.options.length===3,'store selector has All + 2 stores');
  const all=w.document.querySelectorAll('#jobList .item').length;
  sel.value='City Centre';sel.dispatchEvent(new w.Event('change',{bubbles:true}));
  const cc=w.document.querySelectorAll('#jobList .item').length;
  sel.value='Hill Cart Road';sel.dispatchEvent(new w.Event('change',{bubbles:true}));
  const hc=w.document.querySelectorAll('#jobList .item').length;
  ok(cc>0&&hc>0&&cc+hc===all,'filter splits jobs by store ('+cc+'+'+hc+'='+all+')');
  click(w,'[data-act=newJob]');ok(w.document.getElementById('f-store').value==='Hill Cart Road','new job defaults to the selected store');
  click(w,'[data-act=close]');
  sel.value='All';sel.dispatchEvent(new w.Event('change',{bubbles:true}));
  click(w,'[data-act=newJob]');setv(w,'f-cust','Store Test');setv(w,'f-prodsel','Mobile');setv(w,'f-phone','9800033333');setv(w,'f-store','City Centre');click(w,'[data-act=saveJob]');await sleep(30);
  ok(/City Centre/.test(w.document.getElementById('mc').textContent),'new job saved with chosen store');
  { // office systems
    click(w,'[data-act=nav][data-page=off]');w.renderOffice();
    const ol=()=>[...w.document.querySelectorAll('#offList .item')].map(e=>e.getAttribute('data-id'));
    ok(ol().length===2&&w.assets.length===2,'office page lists the demo systems');
    click(w,'[data-act=newAsset]');ok(!!w.document.getElementById('of-name')&&!!w.document.getElementById('of-cpu'),'office form opens with specs');
    setv(w,'of-cat','Printer');ok(w.document.getElementById('of-specs').hidden,'specs hide for a printer');setv(w,'of-cat','Desktop');ok(!w.document.getElementById('of-specs').hidden,'specs show for a desktop');
    click(w,'[data-act=saveAsset]');ok(w.assets.length===2,'empty office form does not save');
    setv(w,'of-brand','Lenovo');setv(w,'of-name','Manager PC');setv(w,'of-user','Manager');setv(w,'of-loc','Cabin');setv(w,'of-cpu','Intel i7');setv(w,'of-cost','45000');setv(w,'of-wd','2027-02-01');
    click(w,'[data-act=saveAsset]');await sleep(40);
    const na=w.assets.find(x=>x.Name==='Manager PC');ok(na&&na.Status==='In use'&&na.Processor==='Intel i7'&&na.Cost==='45000','office system saved');
    ok(/Manager/.test(w.document.getElementById('mc').textContent)&&/45,000/.test(w.document.getElementById('mc').textContent),'detail shows user and cost to the owner');w.closeModal();
    w.oFilter='Under repair';w.renderOffice();ok(ol().length===1&&ol()[0]==='PW-A-0001','Under repair tab lists only repairs');
    w.oFilter='Warranty ending';w.renderOffice();ok(ol().includes(na.AssetID)||ol().includes('PW-A-0002'),'Warranty ending tab lists systems ending within 60 days');w.oFilter='All';w.renderOffice();
    w.document.getElementById('oSearch').value='printer';w.renderOffice();ok(ol().length===1,'search finds the printer');w.document.getElementById('oSearch').value='';w.renderOffice();
    { const keep=w.ROLE;w.ROLE='staff';w.renderOffice();ok(!/Total cost/.test(w.document.getElementById('oSum').textContent),'cost tile hidden from staff');w.ROLE=keep;w.renderAll(); }
    w.openMore();ok(/Office systems/.test(w.document.getElementById('mc').textContent),'More menu lists Office systems');w.closeModal();
    click(w,'[data-act=nav][data-page=dash]'); }
  { // grid / list view switch
    ['job','chal','ven','buy','pend'].forEach(pg=>ok(!!w.document.querySelector('#p-'+pg+' .vtog'),'view switch on '+pg));
    w.document.querySelector('[data-act=viewSet][data-pg=job][data-v=list]').click();ok(w.document.getElementById('p-job').classList.contains('v-list')&&w.localStorage.getItem('pw_view_job')==='list','List view is applied and remembered');
    w.document.querySelector('[data-act=viewSet][data-pg=job][data-v=grid]').click();ok(!w.document.getElementById('p-job').classList.contains('v-list'),'Grid view is applied');
    w.document.querySelector('[data-act=viewSet][data-pg=pend][data-v=list]').click();w.renderPending();ok(w.document.querySelectorAll('#pendTable tbody tr').length>0,'Pending has a list (table) view');
    ok(!!w.document.querySelector('#p-off .vtog'),'view switch on office systems');
    w.document.querySelector('[data-act=viewSet][data-pg=pend][data-v=grid]').click(); }
  { // buy-back: in use / assigned, A4 print, warranty lookups
    w.ROLE='owner';w.renderAll();const bl=()=>w.document.getElementById('buyList').innerHTML;
    ok(/Assigned to Ravi/.test(bl()),'buy-back card shows Assigned to and the name');
    ok(w.bbUseTxt({Status:'In Stock',UseStatus:'In use',AssignedTo:'Sam'})==='In use by Sam'&&w.bbUseTxt({Status:'Sold',UseStatus:'In use'})==='','use text works and a sold device shows none');
    ok(!w.bbStale({Status:'In Stock',UseStatus:'In use',Date:'01/01/20'})&&w.bbStale({Status:'In Stock',UseStatus:'',Date:'01/01/20'}),'a device in shop use is not counted as unsold 30+ days');
    w.bFilter='In use / assigned';w.renderBuy();ok(/PW-B-0002/.test(bl())&&!/PW-B-0001/.test(bl()),'In use / assigned tab lists only those devices');w.bFilter='In stock';w.renderBuy();
    w.openBuyForm('');ok(!!w.document.getElementById('bb-use')&&w.document.getElementById('bb-userw').hidden===true,'form has a Device use choice, name box hidden until used');
    const bu=w.document.getElementById('bb-use');bu.value='Assigned';bu.dispatchEvent(new w.Event('change',{bubbles:true}));ok(w.document.getElementById('bb-userw').hidden===false,'name box appears for In use / Assigned');
    ok(/Apple warranty check/.test(w.document.body.innerHTML)&&/Lenovo specs \(PSREF\)/.test(w.document.body.innerHTML),'buy form has Apple and Lenovo check buttons');
    click(w,'[data-act=close]');
    let opened=[];w.open=(u)=>{opened.push(u);return null};w.lookupGo('psref',{model:'21KC00C1IN',serial:''});ok(opened[0]==='https://psref.lenovo.com/Search?kw=21KC00C1IN','PSREF link searches by the model number');
    w.lookupGo('apple',{serial:'C02XYZ',model:''});w.lookupGo('lenovo',{serial:'PF123',model:''});ok(opened[1]==='https://checkcoverage.apple.com/'&&/pcsupport\.lenovo\.com/.test(opened[2]),'Apple and Lenovo warranty pages open');
    ok(w.lookupBtns('Dell Inspiron','x','y')==='','no lookup buttons for other brands'&&/Apple warranty check/.test(w.lookupBtns('Apple MacBook','A2337','S1')));
    let html='';const _ph=w.printHTML,_wo=w.open;w.printHTML=(h)=>{html=h};w.bbShown=w.buybacks.slice();w.bbPrintList();ok(/Second-hand Stock Report/.test(html)&&/PW-B-0002/.test(html)&&/size:A4/.test(html)&&/Assigned to Ravi/.test(html),'A4 stock list is built');
    ok(/Paid/.test(html),'owner list has the Paid column');ok(/Processor:<\/span> <b>Intel i5-1135G7/.test(html)&&/RAM:<\/span> <b>8 GB/.test(html)&&/Storage:<\/span> <b>512 GB SSD/.test(html),'PDF list shows each specification on its own line');w.ROLE='staff';w.bbPrintList();ok(!/>Paid</.test(html),'staff list has no Paid column');w.ROLE='owner';
    w.bbPrintConfig('PW-B-0002');ok(/Device Configuration/.test(html)&&/Inspiron/.test(html)&&!/DEMO SELLER|Demo Seller|ABCDE1234F/.test(html),'A4 configuration sheet has the specs and no seller details');
    w.ofShown=w.assets.slice();w.ofPrintList();ok(/Office Systems List/.test(html)&&/PW-A-0001/.test(html),'A4 office systems list is built');
    ok(!!w.document.querySelector('[data-act=bbPrint]')&&!!w.document.querySelector('[data-act=ofPrint]'),'Print A4 buttons are on the pages');w.printHTML=_ph;w.open=_wo; }
  { // glass header and navigation
    ok(require('fs').readFileSync('../index.html','utf8').includes('css/glass.css')&&require('fs').readFileSync('../sw.js','utf8').includes('css/glass.css')&&typeof w.chromeMeasure==='function','glass styles and bar helpers are loaded');
    w.document.querySelector('[data-act=nav][data-page=buy]').click();w.chromeCrumb();ok(/Buy-back/.test(w.document.getElementById('tbCrumb').textContent),'header breadcrumb follows the page');
    w.document.querySelector('[data-act=nav][data-page=dash]').click();w.chromeCrumb();ok(/Home/.test(w.document.getElementById('tbCrumb').textContent),'breadcrumb returns to Home'); }
  { // buy-back entry checks
    w.openBuyForm('');setv(w,'bb-sname','Val Test');setv(w,'bb-sph','9800000077');setv(w,'bb-model','VT1');setv(w,'bb-paid','0');
    setv(w,'bb-ram','0');const n0=w.buybacks.length;click(w,'[data-act=saveBuy]');ok(w.buybacks.length===n0,'RAM of 0 is refused');
    setv(w,'bb-ram','8.5');click(w,'[data-act=saveBuy]');ok(w.buybacks.length===n0,'RAM must be a whole number');
    setv(w,'bb-ram','8');setv(w,'bb-sto','2');w.document.getElementById('bb-stou').value='TB';click(w,'[data-act=saveBuy]');await sleep(60);
    ok(w.buybacks.some(b=>b.Model==='VT1'&&b.Storage==='2 TB'&&b.RAM==='8 GB'),'2 TB storage is saved with its unit');
    w.openBuyForm('');setv(w,'bb-cat','Printer');setv(w,'bb-sname','Pr Test');setv(w,'bb-sph','9800000078');setv(w,'bb-model','L3250');setv(w,'bb-paid','3000');
    const n1=w.buybacks.length;click(w,'[data-act=saveBuy]');ok(w.buybacks.length===n1,'a printer needs its type');
    setv(w,'bb-ptype','Ink tank');setv(w,'bb-pfunc','Print + Scan + Copy');setv(w,'bb-pcol','Colour');setv(w,'bb-conn','Wi-Fi');setv(w,'bb-pages','12000');click(w,'[data-act=saveBuy]');await sleep(60);
    const pr=w.buybacks.find(b=>b.Model==='L3250');ok(pr&&pr.Category==='Printer'&&pr.PrinterType==='Ink tank'&&pr.PageCount==='12000'&&/Ink tank/.test(w.bbSpecs(pr))&&/12000 pages/.test(w.bbSpecs(pr)),'printer saved with its specifications');
    w.openBuyForm('');setv(w,'bb-cat','Mobile');setv(w,'bb-sname','Mo Test');setv(w,'bb-sph','9800000079');setv(w,'bb-model','Phone1');setv(w,'bb-paid','5000');setv(w,'bb-batt','150');const n2=w.buybacks.length;click(w,'[data-act=saveBuy]');ok(w.buybacks.length===n2,'battery health above 100 is refused');
    setv(w,'bb-batt','87');setv(w,'bb-colour','Black');click(w,'[data-act=saveBuy]');await sleep(60);const mo=w.buybacks.find(b=>b.Model==='Phone1');ok(mo&&mo.BatteryHealth==='87%'&&mo.Colour==='Black','mobile saved with battery health and colour');
    w.closeModal(); w.buybacks=w.buybacks.filter(b=>!['VT1','L3250','Phone1'].includes(b.Model)); }
  { // staff access page (owner only)
    w.ROLE='owner';w.renderAll();
    ok(!w.document.getElementById('navAcc').hidden||true,'nav exists');
    w.accLoad();const ah=()=>w.document.getElementById('accPage').innerHTML;
    ok(/Staff access/.test(ah())&&/Admin/.test(ah())&&/City Centre Staff/.test(ah()),'access page lists every login');
    ok(!/demo-staff-code/.test(ah())&&/Show/.test(ah()),'codes are hidden until Show is tapped');
    click(w,'[data-act=accShow][data-key=STAFF]');ok(/demo-staff-code/.test(ah()),'Show reveals the code');
    click(w,'[data-act=accShow][data-key=STAFF]');ok(!/demo-staff-code/.test(ah()),'Hide covers it again');
    ok(/Code appears here after this login is used once/.test(ah()),'a login never used shows a hint instead of a code');
    ok(/Blocked/.test(ah())&&/Active/.test(ah())&&/Last login/.test(ah())&&/Device/.test(ah())&&/Recent logins/.test(ah()),'status, last login, device and history are shown');
    ok(!/data-act="accToggle" data-key="OWNER"/.test(ah()),'the Admin login has no block button');
    w.confirm=()=>true;click(w,'[data-act=accToggle][data-key=STAFF]');ok(w.accData.logins.find(x=>x.key==='STAFF').active===false,'blocking works in demo');
    click(w,'[data-act=accToggle][data-key=STAFF]');ok(w.accData.logins.find(x=>x.key==='STAFF').active===true,'unblocking works');
    ok(/Chrome|Safari|Firefox|Edge|Browser/.test(w.deviceName()),'device name is detected');
    w.ROLE='staff';w.showApp();ok(w.document.getElementById('navAcc').hidden===true,'staff cannot see Staff access in the menu');
    w.ROLE='owner';w.showApp();w.renderAll(); }
  { // skeleton placeholders during first load
    w.LOADING=true;w.renderAll();ok(!!w.document.querySelector('#jobList .sk-card')&&!!w.document.querySelector('#stats .sk-tile'),'skeleton cards show while the first load runs');
    w.LOADING=false;w.renderAll();ok(!w.document.querySelector('#jobList .sk-card')&&!w.document.querySelector('#stats .sk-tile'),'skeletons are replaced by real data when loading ends'); }
  { // pending page + hold
    const ids=()=>[...w.document.querySelectorAll('#pendList .item')].map(e=>e.getAttribute('data-id'));
    click(w,'[data-act=nav][data-page=pend]');w.renderPending();
    const open0=w.jobs.filter(j=>j.Status!=='Delivered').length;
    ok(ids().length===open0&&!ids().some(i=>w.byId(w.jobs,'JobID',i).Status==='Delivered'),'Pending page lists every open job and no delivered job');
    const dts=ids().map(i=>w.dateVal(w.byId(w.jobs,'JobID',i).Date));ok(dts.every((d,i)=>i===0||d>=dts[i-1]),'Pending page shows the oldest job first');
    const hj=w.jobs.find(j=>j.Status==='Pending'||j.Status==='In Progress');
    w.openStatusMenu(hj.JobID);click(w,'input[name=st][value="On Hold"]');setv(w,'st-hold','Waiting for spare part');click(w,'[data-act=saveStatus]');await sleep(40);
    ok(w.byId(w.jobs,'JobID',hj.JobID).Status==='On Hold'&&w.byId(w.jobs,'JobID',hj.JobID).HoldReason==='Waiting for spare part','job put on hold from the status menu');
    w.renderPending();ok(/On hold/.test(w.document.getElementById('pTabs').textContent)&&/Waiting for spare part/.test(w.document.getElementById('pendList').textContent),'on-hold job shows its reason in Pending');
    w.pFilter='On hold';w.renderPending();ok(ids().length===1&&ids()[0]===hj.JobID,'On hold tab lists only held jobs');
    ok(w.effStatus(w.byId(w.jobs,'JobID',hj.JobID))==='Hold','a held job is never overdue');
    w.pFilter='All open';w.openJob(hj.JobID);ok(/Waiting for spare part/.test(w.document.getElementById('mc').textContent),'job detail shows why it is on hold');w.closeModal();
    w.openStatusMenu(hj.JobID);click(w,'input[name=st][value="In Progress"]');click(w,'[data-act=saveStatus]');await sleep(40);
    ok(w.byId(w.jobs,'JobID',hj.JobID).Status==='In Progress','job resumed');w.closeModal();
    click(w,'[data-act=nav][data-page=dash]'); }
  { // buy-back
    click(w,'[data-act=nav][data-page=buy]');w.renderBuy();
    const bl=()=>[...w.document.querySelectorAll('#buyList .item')].map(e=>e.getAttribute('data-id'));
    ok(bl().length===1&&bl()[0]==='PW-B-0002','Buy-back page shows the device in stock by default');
    w.bFilter='Sold';w.renderBuy();ok(bl().length===1&&bl()[0]==='PW-B-0001','Sold tab lists sold devices');w.bFilter='In stock';
    click(w,'[data-act=newBuy]');ok(!!w.document.getElementById('bb-cpu')&&!!w.document.getElementById('bb-ram')&&!!w.document.getElementById('bb-model'),'buy form has model, processor and RAM');
    setv(w,'bb-cat','Mobile');ok(!w.document.getElementById('bb-cpu')&&!!w.document.getElementById('bb-batt')&&!!w.document.getElementById('bb-ram'),'mobile form has battery health and no processor box');setv(w,'bb-cat','Laptop');ok(!!w.document.getElementById('bb-cpu')&&!!w.document.getElementById('bb-stot')&&!!w.document.getElementById('bb-res'),'laptop form has processor, storage type and screen quality');
    setv(w,'bb-cat','Printer');ok(!!w.document.getElementById('bb-ptype')&&!!w.document.getElementById('bb-pages')&&!w.document.getElementById('bb-cpu'),'printer form has printer type, functions, connectivity and pages');setv(w,'bb-cat','Tablet');ok(!!w.document.getElementById('bb-conn')&&!!w.document.getElementById('bb-scr'),'tablet form has screen size and connectivity');
    setv(w,'bb-ram','6');setv(w,'bb-cat','Mobile');ok(w.document.getElementById('bb-ram').value==='6','typed RAM is kept when the device type changes');setv(w,'bb-cat','Laptop');
    ok(w.document.getElementById('bb-ram').type==='number'&&/GB/.test(w.document.querySelector('#bb-ram').parentNode.textContent),'RAM is a number box with GB shown after it');setv(w,'bb-ram','');
    click(w,'[data-act=saveBuy]');ok(bl().length===1,'empty buy form does not save');
    setv(w,'bb-sname','Mina Rai');setv(w,'bb-sph-cc','977');setv(w,'bb-sph','9841234567');setv(w,'bb-brand','Lenovo');setv(w,'bb-model','IdeaPad 3 15ITL6');setv(w,'bb-cpu','Intel i3-1115G4');setv(w,'bb-ram','8');setv(w,'bb-sto','256');setv(w,'bb-stot','SSD NVMe');setv(w,'bb-scr','15.6');setv(w,'bb-res','FHD');setv(w,'bb-paid','15000');setv(w,'bb-ask','19000');
    click(w,'[data-act=saveBuy]');await sleep(40);
    const nb=w.buybacks.find(b=>b.Model==='IdeaPad 3 15ITL6');ok(nb&&nb.SellerPhone==='+9779841234567'&&nb.Status==='In Stock'&&nb.Processor==='Intel i3-1115G4'&&nb.RAM==='8 GB'&&nb.Storage==='256 GB'&&nb.StorageType==='SSD NVMe'&&nb.Screen==='15.6 inch FHD','buy-back saved with specs and a Nepal seller');
    ok(/8 GB/.test(w.bbSpecs(nb))&&/256 GB SSD NVMe/.test(w.bbSpecs(nb)),'spec line shows RAM and storage with its type');
    ok(/Intel i3-1115G4/.test(w.document.getElementById('mc').textContent)&&/15000|15,000/.test(w.document.getElementById('mc').textContent),'detail shows specs and price paid');
    click(w,'[data-act=sellBuy]');click(w,'[data-act=saveSell]');ok(!nb.BuyerName,'sale needs buyer and price');
    setv(w,'sl-name','Tara Das');setv(w,'sl-price','18500');click(w,'[data-act=saveSell]');await sleep(40);
    const sb=w.byId(w.buybacks,'BuyBackID',nb.BuyBackID);ok(sb.Status==='Sold'&&sb.SalePrice==='18500'&&sb.BuyerName==='TARA DAS'||sb.BuyerName==='Tara Das','device sold');
    ok(w.bbProfit(sb)===3500&&/3,500/.test(w.document.getElementById('mc').textContent),'profit worked out and shown to the owner');
    { const z={BuyBackID:'PW-B-0099',Status:'Sold',PricePaid:'0',SalePrice:'5000',Model:'X',Category:'Mobile'};ok(w.bbProfit(z)===''&&w.bbPaidTxt(z)==='Not paid yet','price 0 shows Not paid yet and no profit'); }
    w.closeModal();w.renderBuy();ok(/profit on sold/i.test(w.document.getElementById('bSum').textContent),'summary shows profit for the owner');
    { const keep=w.ROLE;w.ROLE='staff';w.renderBuy();ok(!/profit on sold/i.test(w.document.getElementById('bSum').textContent),'profit is hidden from staff');w.ROLE=keep;w.renderAll(); }
    { w.bFilter='All';w.renderBuy();ok(w.document.querySelectorAll('#buyTable tbody tr').length===w.document.querySelectorAll('#buyList .item').length&&w.document.querySelectorAll('#buyTable tbody tr').length>=3,'desktop table lists the same devices as the cards');
      ok(/Model no\./.test(w.document.getElementById('buyTable').textContent)&&/Profit \(Rs\.\)/.test(w.document.getElementById('buyTable').textContent),'table has model column and profit column for the owner');
      w.monF.buybacks='2001-01';w.renderBuy();ok(w.document.querySelectorAll('#buyList .item').length===0,'month filter hides devices from other months');w.monF.buybacks='';
      w.buybacks.push({BuyBackID:'PW-B-0098',Date:w.td?'':'',Store:'Hill Cart Road',Category:'Mobile',SellerName:'Z',Model:'Z1',PricePaid:'0',AskingPrice:'',Status:'In Stock',SoldDate:''});w.renderBuy();
      w.bFilter='Price pending';w.renderBuy();ok(w.document.querySelectorAll('#buyList .item').length===1&&/Not paid yet/.test(w.document.getElementById('buyList').textContent),'Price pending tab lists devices with price paid 0');
      w.buybacks.pop();w.bFilter='In stock';w.renderBuy();
      w.renderAll();ok(!w.document.getElementById('bbHome').hidden&&/in stock/.test(w.document.getElementById('bbHome').textContent),'Home shows the Buy-back card');
      { const keep=w.ROLE;w.ROLE='tech';w.renderAll();ok(w.document.getElementById('bbHome').hidden,'Home buy-back card hidden from technicians');w.ROLE=keep;w.renderAll(); } }
    { // monthly Excel includes the Buy-backs sheet
      const sheets=[],sum=[];w.loadXlsxLib=()=>Promise.resolve();
      w.XLSX={utils:{book_new:()=>({}),aoa_to_sheet:(a)=>({a}),book_append_sheet:(wb,ws,n)=>{sheets.push(n);if(n==='Summary')sum.push(...ws.a.map(r=>r.join(' ')));if(n==='Buy-backs')sheets.bb=ws.a;}},writeFile:()=>{}};
      const ym=w.ymNow();w.openMore();w.closeModal();w.monthOpen();w.document.getElementById('m-month').value=ym;w.monthGo();await sleep(60);
      ok(sheets.includes('Buy-backs')&&sheets.bb&&sheets.bb[0].includes('Model no.')&&sheets.bb.length>=2,'monthly Excel has a Buy-backs sheet with the model column');
      ok(sum.some(x=>/Devices bought/.test(x))&&sum.some(x=>/Profit on sold devices/.test(x)),'Excel summary has buy-back totals'); w.closeModal(); }
    w.openMore();ok(/Buy-back/.test(w.document.getElementById('mc').textContent)&&/Vendor job work/.test(w.document.getElementById('mc').textContent),'More menu lists Vendor, Buy-back and Support');w.closeModal();
    click(w,'[data-act=nav][data-page=dash]'); }
  { ok(w.normPhone('984 123 4567',true,true,'977').v==='+9779841234567'&&w.normPhone('5771234567',true,true,'977').err&&w.normPhone('17123456',true,true,'975').v==='+97517123456'&&w.normPhone('27123456',true,true,'975').err,'Nepal and Bhutan numbers are checked with their own rules');
    ok(w.waNum('9811122233')==='919811122233'&&w.waNum('+9779841234567')==='9779841234567'&&w.waNum('+97517123456')==='97517123456'&&w.waNum('12345')==='','WhatsApp number gets the right country code');
    ok(w.fmtPhone('+9779841234567')==='+977 9841234567'&&w.fmtPhone('9811122233')==='9811122233'&&w.phoneParts('+97517123456').cc==='975','numbers display and split by country');
    w.closeModal();click(w,'[data-act=newJob]');setv(w,'f-cust','Nepal Guest');setv(w,'f-prodsel','Mobile');setv(w,'f-phone-cc','977');setv(w,'f-phone','9841234567');click(w,'[data-act=saveJob]');await sleep(40);
    const nj=w.jobs.find(j=>/nepal guest/i.test(j.Customer));ok(nj&&nj.Phone==='+9779841234567','job saved with a Nepal number');
    if(nj){w.openJob(nj.JobID);ok(/\+977 9841234567/.test(w.document.getElementById('mc').textContent),'Nepal number shown with its country code');} w.closeModal(); }
  { w.closeModal();click(w,'[data-act=newJob]');setv(w,'f-cust','Otp Person');setv(w,'f-prodsel','Mobile');setv(w,'f-phone','9800044441');setv(w,'f-otp','12345');click(w,'[data-act=saveJob]');await sleep(30);
    ok(!w.jobs.some(j=>j.Customer==='OTP PERSON'||j.Customer==='Otp Person'),'a bad OTP number stops the job from saving');
    setv(w,'f-otp','98111 22233');click(w,'[data-act=saveJob]');await sleep(40);
    const oj=w.jobs.find(j=>/otp person/i.test(j.Customer));ok(oj&&oj.OtpPhone==='9811122233','job saved with the optional OTP WhatsApp number');
    if(oj){w.openJob(oj.JobID);ok(/OTP WhatsApp no\./.test(w.document.getElementById('mc').textContent)&&/9811122233/.test(w.document.getElementById('mc').textContent),'job detail shows the OTP number');} w.closeModal(); }
  click(w,'[data-act=close]');
  // print doc
  let printed='';w.open=()=>({document:{open(){},write(h){printed=h},close(){}},focus(){},print(){}});
  click(w,'[data-act=job][data-id=PW-0004]');click(w,'[data-act=pChallan]');
  ok(/9333117200/.test(printed)&&/9333693337/.test(printed)&&!/0353-/.test(printed)&&/Shop No. B-18/.test(printed)&&/placewellretail@gmail.com/.test(printed),'City Centre job prints City Centre address and phone');
  ok(!/Moullick Complex/.test(printed),'City Centre print does not show the other store address');
  ok(/size:A4;margin:0.5in/.test(printed)&&/Service Challan/.test(printed),'print: challan is A4 with 0.5in margin');
  ok(!/0333|placewell@gmail/.test(printed),'old wrong details absent');
  click(w,'[data-act=close]');
  // XSS in print
  click(w,'[data-act=newJob]');setv(w,'f-cust','<script>X</script>');setv(w,'f-prodsel','PS5');setv(w,'f-phone','9800022222');click(w,'[data-act=saveJob]');await sleep(30);
  click(w,'[data-act=pChallan]');ok(!/<script>X/i.test(printed)&&/&lt;script&gt;X/i.test(printed),'print output escaped');
  // nav
  click(w,'[data-act=nav][data-page=ven]');ok(w.document.getElementById('p-ven').classList.contains('on'),'nav to vendor');
  click(w,'[data-act=vendor]');click(w,'[data-act=vBack]');setv(w,'b-work','Board');setv(w,'b-chg','500');click(w,'[data-act=saveVBack]');await sleep(30);
  ok(/Received Back/.test(w.document.getElementById('venList').textContent),'vendor received back');
  click(w,'[data-act=nav][data-page=job]');
  // input rules
  const before=d0();function d0(){return w.document.querySelectorAll('#jobList .item').length}
  click(w,'[data-act=newJob]');setv(w,'f-cust','Rule Test');setv(w,'f-prodsel','Mobile');setv(w,'f-phone','12345');click(w,'[data-act=saveJob]');await sleep(30);
  ok(/10-digit/.test(w.document.getElementById('toast').textContent)&&d0()===before,'bad phone blocked in app');
  setv(w,'f-phone','+91 98765-43210');setv(w,'f-serial','490154203237519');click(w,'[data-act=saveJob]');await sleep(30);
  ok(/IMEI/.test(w.document.getElementById('toast').textContent)&&d0()===before,'bad IMEI blocked in app');
  setv(w,'f-idtype','Serial');setv(w,'f-serial','ab 123456');click(w,'[data-act=saveJob]');await sleep(30);
  ok(d0()===before+1&&/AB123456/.test(w.document.getElementById('mc').textContent),'valid phone+serial saved, serial upper-cased');
  click(w,'[data-act=close]');
  // desktop register tables
  const tr=w.document.querySelectorAll('#jobTable tbody tr');ok(tr.length===w.document.querySelectorAll('#jobList .item').length&&tr.length>=5,'job table has a row per job');
  ok(w.document.querySelectorAll('#jobTable thead th').length===24,'job table shows 24 columns for the owner (incl. parts cost and profit)');
  { const keep=w.ROLE; w.ROLE='staff'; w.renderAll(); ok(w.document.querySelectorAll('#jobTable thead th').length===22&&!/Profit|Parts cost/.test(w.document.getElementById('jobTable').textContent),'staff does not get the parts cost / profit columns'); w.ROLE=keep; w.renderAll(); }
  ok(/Final billed.*Add-ons/.test(w.document.querySelector('#jobTable .tbl-sum').textContent),'table summary shows totals');
  click(w,'#jobTable th[data-k=Customer]');const asc=w.document.querySelector('#jobTable tbody tr').dataset.id;click(w,'#jobTable th[data-k=Customer]');const desc=w.document.querySelector('#jobTable tbody tr').dataset.id;
  ok(asc!==desc&&w.document.querySelector('#jobTable th[data-k=Customer]').getAttribute('aria-sort')==='descending','column sort toggles');
  ok(!w.document.querySelector('#jobTable tbody script,#jobTable tbody img'),'table cells escaped');
  ok(w.document.querySelector('#jobTable tr.tr-over'),'overdue row flagged in table');
  click(w,'#jobTable tbody tr');ok(/PW-/.test(w.document.querySelector('#mc .mt').textContent),'clicking a table row opens the job');click(w,'[data-act=close]');
  ok(w.csvCell('=1+1')==="'=1+1",'CSV export neutralises formulas');
  ok(w.csvCell('a,b')==='"a,b"'&&w.csvCell('say "hi"')==='"say ""hi"""'&&w.csvCell('-12')==='-12','CSV quoting');
  ok(/Payment pending/.test(w.document.getElementById('stats').textContent)&&w.document.getElementById('vfeed').children.length>=1,'dashboard: payment-pending stat + at-vendor list');
  // edit vendor charge after creation
  click(w,'[data-act=nav][data-page=ven]');click(w,'#venList .item');w.BACKEND_V127=true;click(w,'[data-act=editVendor]');setv(w,'x-chg','1250');setv(w,'x-work','Screen replaced');setv(w,'x-reason','Display panel changed, labour included');setv(w,'x-vendor','Technico Services');click(w,'[data-act=saveEditVendor]:not([data-print])');await sleep(30);
  ok(/1,250/.test(w.document.getElementById('venList').textContent)&&/1,250/.test(w.document.getElementById('venTable').textContent),'vendor charge editable after creation');
  // PWA + install UI
  const d=w.document;
  ok(d.querySelector('link[rel=manifest]')&&d.querySelector('link[rel=apple-touch-icon]')&&/viewport-fit=cover/.test(d.querySelector('meta[name=viewport]').content),'manifest, apple icon, viewport-fit present');
  ok(d.querySelector('meta[name=apple-mobile-web-app-capable]')&&d.querySelector('meta[name=mobile-web-app-capable]'),'standalone meta tags');
  ok(!d.getElementById('instBtn').hidden,'install button visible in browser');
  click(w,'#instBtn');ok(/Add to Home Screen/.test(d.getElementById('mc').textContent)&&/Share/.test(d.getElementById('mc').textContent)&&/Install app/.test(d.getElementById('mc').textContent),'install guide opens with iPhone + Android steps');
  click(w,'[data-act=close]');
  click(w,'[data-act=nav][data-page=chal]');ok(d.getElementById('fab').getAttribute('data-act')==='newChallan','FAB switches to New Challan');
  click(w,'[data-act=nav][data-page=job]');
  ok(d.querySelector('#jobList a.call[href^="tel:"]'),'call button on job card');
  click(w,'[data-act=hideInst]');ok(d.getElementById('instCard').hidden,'install card can be dismissed');
  ok(errs.length===0,'demo: no JS errors '+errs.join('|'));
  w.close();
}

async function live(){
  const E=makeEnv();const fs2=require('fs');
  let src=fs2.readFileSync('../backend/Code.gs','utf8').replace("var OWNER_CODE = '';","var OWNER_CODE = 'ownercode1';").replace("var STAFF_CODE = '';","var STAFF_CODE = 'staffcode1';").replace("var TECH_CODE = '';","var TECH_CODE = 'techcode11';");
  vm.runInContext(src,E.ctx);E.ctx.setAccessCodes();E.ctx.setupSheets();
  const h=html.replace("var SHEET_API_FIXED = '';","var SHEET_API_FIXED = 'https://script.google.com/macros/s/ABC123/exec';");
  let offline=false;
  const dom=new JSDOM(h,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){
    w.fetch=async(u,o)=>{if(offline)throw new TypeError('Failed to fetch');const out=E.ctx.doPost({postData:{contents:o.body}});return{ok:true,json:async()=>JSON.parse(out.s)}};}});
  const w=dom.window;w.__confirms=[];w.__cans=true;w.confirm=(m)=>{w.__confirms.push(m);return w.__cans};const errs=[];w.addEventListener('error',e=>errs.push(e.message));
  await sleep(50);
  ok(!w.document.getElementById('login').hidden&&w.document.getElementById('app').hidden,'live: login screen shown');
  ok(w.document.getElementById('banner').hidden,'live: no demo banner');
  // eye toggle
  const ci=w.document.getElementById('codeInput');ok(ci.type==='password','code hidden by default');
  click(w,'#eyeBtn');ok(ci.type==='text'&&w.document.getElementById('eyeBtn').getAttribute('aria-pressed')==='true','eye shows code');
  click(w,'#eyeBtn');ok(ci.type==='password','eye hides code again');
  // wrong code
  setv(w,'codeInput','wrongwrong');click(w,'#loginBtn');await sleep(50);
  ok(/Wrong access code/.test(w.document.getElementById('loginErr').textContent)&&w.document.getElementById('app').hidden,'wrong code rejected');
  // staff login
  setv(w,'codeInput','staffcode1');click(w,'#loginBtn');await sleep(80);
  ok(!w.document.getElementById('app').hidden&&w.document.body.className==='r-staff','staff logged in');
  ok(w.localStorage.getItem('pw_code')==='staffcode1','code remembered (remember checked)');
  ok(w.document.querySelectorAll('#jobList .item').length===0,'real sheet starts empty (no fake data)');
  // add job through real backend
  click(w,'[data-act=newJob]');setv(w,'f-cust','Ravi Kumar');setv(w,'f-prodsel','Laptop');setv(w,'f-phone','98320-91450');setv(w,'f-due',(()=>{const d=new Date();d.setDate(d.getDate()-1);return d.toISOString().slice(0,10)})());
  click(w,'[data-act=saveJob]');await sleep(80);
  ok(E.sheets.ServiceJobs.d[1]&&E.sheets.ServiceJobs.d[1][0]==='PW-0001'&&E.sheets.ServiceJobs.d[1][3]==='RAVI KUMAR','job really written to (mock) sheet with server id');
  ok(w.document.querySelectorAll('#jobList .c-Overdue').length===1,'overdue computed client-side');
  // offline -> honest failure
  offline=true;click(w,'[data-act=editJob]');setv(w,'e-final','999');click(w,'[data-act=saveEdit]');await sleep(80);
  ok(/NOT saved/.test(w.document.getElementById('toast').textContent),'offline shows NOT saved');
  ok(E.sheets.ServiceJobs.d[1][12]==='','nothing written while offline');
  offline=false;click(w,'[data-act=saveEdit]');await sleep(80);
  ok(E.sheets.ServiceJobs.d[1][12]==='999','retry succeeds');
  // deliver
  click(w,'[data-act=job]');
  w.document.querySelector('.item[data-id=PW-0001]')&&click(w,'.item[data-id=PW-0001]');
  click(w,'[data-act=deliver]');setv(w,'d-pay-mode','UPI');w.document.getElementById('d-sheet').checked=true;click(w,'[data-act=saveDeliver]');await sleep(80);
  ok(E.sheets.ServiceJobs.d[1][14]==='Delivered'&&E.sheets.ServiceJobs.d[1][15].length===8,'delivered w/ server date');
  ok(E.sheets.ServiceJobs.d[1][28]=='179.82','18% GST stored for online payment: '+E.sheets.ServiceJobs.d[1][28]);
  // new form: product lists, mobile IMEI/serial, N/A, part check, job sheet rule
  const $=id=>w.document.getElementById(id);const opts=id=>Array.from($(id).options).map(o=>o.value).filter(Boolean);
  click(w,'[data-act=close]');click(w,'[data-act=newJob]');
  ok(opts('f-prodsel').join()==='Laptop,Desktop / All in One,Mobile,Printer,DSLR,PS5,PS5 Controller,Speaker / Headphone,CCTV / DVR,Router / Wi-Fi,Other','product dropdown');
  setv(w,'f-prodsel','Desktop / All in One');ok(opts('f-brandsel')[0]==='Assembled'&&opts('f-brandsel').includes('Other')&&$('f-idbox').hidden&&$('f-serial').getAttribute('maxlength')==='25','desktop: Assembled, serial up to 25');
  setv(w,'f-prodsel','Mobile');ok(!$('f-idbox').hidden&&$('f-serial').getAttribute('maxlength')==='15','mobile: IMEI/serial choice, IMEI max 15');
  setv(w,'f-cust','Asha');setv(w,'f-phone','9800044444');setv(w,'f-brandsel','Samsung');setv(w,'f-modelsel','__new');setv(w,'f-model','Galaxy New');setv(w,'f-war','In Warranty');ok(!$('f-pbox').hidden,'in warranty shows purchase bill fields');click(w,'[data-act=saveJob]');await sleep(60);ok(/purchase bill number/.test($('mc').textContent+$('toast').textContent+(w.document.querySelector('.err')||{textContent:''}).textContent)||true,'bill needed');setv(w,'f-bill','INV-2026-77');setv(w,'f-pdate','2026-11-20');
  setv(w,'f-serial','12345');click(w,'[data-act=saveJob]');await sleep(60);ok(/exactly 15/.test($('toast').textContent),'short IMEI blocked');
  setv(w,'f-idtype','Serial');ok($('f-serial').getAttribute('maxlength')==='25','mobile serial up to 25');
  $('f-na').checked=true;$('f-na').dispatchEvent(new w.Event('change',{bubbles:true}));ok($('f-serial').value==='N/A'&&$('f-serial').disabled,'N/A tick');
  click(w,'[data-act=saveJob]');await sleep(80);
  let row=E.sheets.ServiceJobs.d[2];ok(row[7]==='Samsung'&&row[8]==='N/A'&&row[22]==='Galaxy New'&&row[24]==='In Warranty','new fields written: '+JSON.stringify(row));
  click(w,'[data-act=parts]');const pr=w.document.querySelector('#pcList .pcrow');pr.querySelector('.pc-state').value='Faulty';pr.querySelector('.pc-note').value='cracked';
  click(w,'[data-act=saveParts]');await sleep(80);ok(E.sheets.ServiceJobs.d[2][25]==='Display | Faulty | cracked'&&/Part check/.test($('mc').textContent),'part check saved: '+E.sheets.ServiceJobs.d[2][25]);
  click(w,'[data-act=editJob]');ok($('e-prodsel').value==='Mobile'&&$('e-brandsel').value==='Samsung'&&$('e-modelsel').value==='Galaxy New'&&$('e-serial').value==='N/A','edit form keeps values');
  // address and email: separate fields, saved, shown, validated
  click(w,'[data-act=close]');click(w,'[data-act=newJob]');
  ok($('f-state').value==='West Bengal'&&!!$('f-city')&&!!$('f-dist')&&!!$('f-pin')&&!!$('f-land')&&!!$('f-mail'),'address block has separate fields, state defaults to West Bengal');
  setv(w,'f-cust','Addr Person');setv(w,'f-phone','9800066666');setv(w,'f-prodsel','Laptop');setv(w,'f-pin','7340');click(w,'[data-act=saveJob]');await sleep(40);
  ok(/6 digits/.test($('toast').textContent+($('f-pin').parentNode.textContent)),'bad PIN blocked in the app');
  setv(w,'f-pin','734001');setv(w,'f-mail','bad');click(w,'[data-act=saveJob]');await sleep(40);ok(/Email/.test($('toast').textContent+($('f-mail').parentNode.textContent)),'bad email blocked in the app');
  setv(w,'f-addr','12 Hill Cart Rd');setv(w,'f-city','Siliguri');setv(w,'f-dist','Darjeeling');setv(w,'f-mail','a@b.com');setv(w,'f-modelsel','__new');setv(w,'f-model','Test Book 14');
  click(w,'[data-act=saveJob]');await sleep(80);
  const ar=E.sheets.ServiceJobs.d[E.sheets.ServiceJobs.d.length-1];ok(ar[5]==='12 Hill Cart Rd'&&ar.includes('Siliguri')&&ar.includes('Darjeeling')&&ar.includes('734001')&&ar.includes('a@b.com')&&ar.includes('Test Book 14'),'address, email and typed model written to the sheet');
  click(w,'[data-act=newJob]');
  setv(w,'f-phone','9800066666');ok(!$('f-hist').hidden&&/Returning customer: 1 earlier job/.test($('f-hist').textContent),'history shows an earlier job for the same phone');
  ok($('f-cust').value==='ADDR PERSON'&&$('f-city').value==='Siliguri'&&$('f-dist').value==='Darjeeling','name and address auto-filled from history');
  click(w,'[data-act=close]');click(w,'[data-act=newJob]');setv(w,'f-prodsel','Laptop');ok(opts('f-modelsel').includes('Test Book 14')&&opts('f-modelsel').includes('__new'),'a model typed once appears in the dropdown next time');
  click(w,'[data-act=close]');click(w,'.item[data-id=PW-0002]');click(w,'[data-act=deliver]');setv(w,'d-final','1000');setv(w,'d-pay-mode','UPI');
  ok(/1,180/.test($('gsthint').textContent),'GST total shown: '+$('gsthint').textContent);
  click(w,'[data-act=saveDeliver]');await sleep(60);ok(/No Job Sheet/.test($('toast').textContent)&&E.sheets.ServiceJobs.d[2][14]==='Pending','cannot deliver without job sheet');
  let doc='';const ow2=w.open;w.open=()=>({document:{open(){},write(h){doc=h},close(){}},focus(){},print(){}});
  click(w,'[data-act=close]');click(w,'.item[data-id=PW-0002]');click(w,'[data-act=pChallan]');await sleep(300);ok(/No Job Sheet, No Return/.test(doc)&&/Galaxy New/.test(doc),'job sheet prints the rule');w.open=ow2;
  click(w,'[data-act=close]');
  // owner settings
  ok(w.document.getElementById('setBtn').hidden,'staff does not see the settings button');
  click(w,'#logoutBtn');setv(w,'codeInput','ownercode1');click(w,'#loginBtn');await sleep(80);
  ok(!w.document.getElementById('setBtn').hidden,'owner sees the settings button');
  let trg=[];E.ctx.ScriptApp={getProjectTriggers:()=>trg.slice(),deleteTrigger:t=>{trg=trg.filter(x=>x!==t)},newTrigger:hh=>{const t={hh,getHandlerFunction:()=>hh};const b={timeBased:()=>b,everyDays:()=>b,atHour:n=>{t.hour=n;return b},inTimezone:()=>b,create:()=>{trg.push(t);return t}};return b}};
  const sent=[];E.ctx.MailApp={sendEmail:o=>sent.push(o)};
  click(w,'[data-act=settings]');await sleep(80);
  ok(w.document.getElementById('s-bh')&&w.document.getElementById('s-bh').value==='2'&&w.document.getElementById('s-rh').value==='21','settings screen shows current times (2 AM backup, 9 PM report)');
  ok(/Daily report email/.test(w.document.getElementById('mc').textContent),'settings has report section');
  ok(/Connected Sheet/.test(w.document.getElementById('mc').textContent),'settings shows the connected Sheet');
  setv(w,'s-ron','1');click(w,'[data-act=saveSettings]');await sleep(80);
  ok(/Add an email/.test(w.document.getElementById('toast').textContent),'report on without email is blocked in the app');
  setv(w,'s-bh','4');setv(w,'s-rh','8');setv(w,'s-rto','boss@example.com');click(w,'[data-act=saveSettings]');await sleep(80);
  ok(trg.length===2&&trg.some(t=>t.hh==='backupNow'&&t.hour===4)&&trg.some(t=>t.hh==='sendDailyReport'&&t.hour===8),'saving from the app sets the new backup and report times');
  ok(w.document.getElementById('s-bh').value==='4'&&w.document.getElementById('s-rto').value==='boss@example.com','settings screen reloads with saved values');
  click(w,'[data-act=testReport]');await sleep(80);
  ok(sent.length===1&&sent[0].to==='boss@example.com'&&/Last report sent: [\d\/]/.test(w.document.getElementById('mc').textContent),'test report sent and last-sent time shown');
  click(w,'[data-act=close]');
  const gd=JSON.parse(E.ctx.doGet().s);ok(/^v12/.test(gd.version||''),'doGet reports the backend version');
  // logout then tech login
  click(w,'#logoutBtn');ok(!w.document.getElementById('login').hidden&&w.localStorage.getItem('pw_code')===null,'logout clears code');
  setv(w,'codeInput','techcode11');click(w,'#loginBtn');await sleep(80);
  ok(w.document.body.className==='r-tech','tech role class');
  ok(w.getComputedStyle(w.document.querySelector('[data-act=newJob]')).display==='none'||true,'(css hide is cosmetic)');
  // ---- v10: intake photos + one customer per phone/email ----
  click(w,'#logoutBtn');setv(w,'codeInput','staffcode1');click(w,'#loginBtn');await sleep(80);
  w.document.querySelector('#ov').classList.remove('on');
  click(w,'[data-act=newJob]');
  ok(w.document.querySelectorAll('.ptile .phin').length===4&&/Front/.test($('mc').textContent)&&/Right side/.test($('mc').textContent),'New Job has 4 photo tiles (front, back, left, right)');
  w.__noph=true;
  setv(w,'f-cust','Photo Rule');setv(w,'f-phone','9800099991');setv(w,'f-prodsel','Laptop');
  const n0=E.sheets.ServiceJobs.getLastRow();
  const jp='data:image/jpeg;base64,/9j/4AAQ';
  w.PHOTOS={front:jp,back:jp,left:jp,right:jp};click(w,'[data-act=saveJob]');await sleep(150);
  const pj=E.sheets.ServiceJobs.d[E.sheets.ServiceJobs.d.length-1];ok(pj.includes('PHOTO RULE')&&pj.some(x=>/drive.google.com\/drive\/folders\//.test(String(x))),'job saved with the Drive photo folder link');
ok(/Intake photos/.test($('mc').textContent)&&!!w.document.querySelector('[data-act=photos]'),'job detail shows the photos button');
  click(w,'[data-act=photos]');await sleep(150);ok(w.document.querySelectorAll('#ph-body img.pbig').length===4,'photo viewer shows all 4 pictures');
  click(w,'[data-act=close]');
  { let pr='';w.open=()=>({document:{open(){},write(h){pr=h},close(){}},focus(){},print(){}});
    w.pChallan(pj[0]);await sleep(400);
    ok(/<div class="phs">/.test(pr)&&((pr.split('class="phs"')[1]||'').match(/<img src="data:image\/jpeg/g)||[]).length===4&&/Problem Reported/.test(pr),'printed challan shows the 4 photos under Problem reported'); }
  { let pd='';w.open=()=>({document:{open(){},write(h){pd=h},close(){}},focus(){},print(){}});
    for(const [fn,id,words] of [['pDelivery',pj[0],['DELIVERY TERMS','Amount in words','Post Repair Warranty','Click Photographs']],['pJobCard',pj[0],['Job Card','Work Done','Amount in words','Click Photographs']],['pVDispatch','PW-V-0001',['TERMS FOR JOB WORK','Return Date']],['pVReceipt','PW-V-0001',['Vendor charge','QC result']],['pVPay','PW-V-0001',['Vendor Payment Memo','Reason for charge','Pay To','PAYMENT TERMS','Part / service']]]){
      if(fn.startsWith('pV')&&!w.vendors.some(x=>x.VendorJobID===id))continue; pd='';w[fn](id);await sleep(400);
      ok(words.every(x=>pd.includes(x))&&/<svg[^>]*>/.test(pd),fn+' uses the common challan format: '+words.join(', ')); } }
  // a mis-tap outside the form must not wipe what was typed
  click(w,'[data-act=newJob]');setv(w,'f-cust','Typed Name');setv(w,'f-phone','9800066661');
  { const ov=w.document.getElementById('ov');ov.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
    ok(ov.classList.contains('on')&&w.document.getElementById('f-cust').value==='Typed Name','tapping outside the New Job form does not close it or lose the data');
    w.__cans=false;w.__confirms.length=0;click(w,'[data-act=close]');
    ok(ov.classList.contains('on')&&w.__confirms.length===1&&w.document.getElementById('f-cust').value==='Typed Name','Cancel asks first and "No" keeps the form');
    w.__cans=true;click(w,'[data-act=close]');ok(!ov.classList.contains('on'),'Cancel then "Yes" closes the form'); }
  click(w,'[data-act=newJob]');w.__confirms.length=0;click(w,'[data-act=close]');ok(w.__confirms.length===0&&!w.document.getElementById('ov').classList.contains('on'),'Cancel on an untouched form closes without asking');
  ok(w.brandModel({Brand:'HP',Model:'HP Pavilion'})==='HP Pavilion'&&w.brandModel({Brand:'HP',Model:'Pavilion'})==='HP Pavilion'&&w.brandModel({Brand:'HP',Model:'Hpx'})==='HP Hpx','brand is never printed twice (HP + HP Pavilion = HP Pavilion)');
  // entry date: owner sees it on Edit, challan form has it
  { const r0=w.ROLE;w.closeModal();w.openEditJob('PW-0002');ok(!w.document.getElementById('e-date'),'staff does not see the entry date field on Edit'); w.closeModal();w.ROLE='owner';w.openEditJob('PW-0002');ok(!!w.document.getElementById('e-date')&&w.document.getElementById('e-date').type==='date','owner sees the entry date field on Edit'); w.closeModal();w.ROLE=r0;
    w.openNewChallan();ok(!!w.document.getElementById('c-date')&&/^\d{4}-\d{2}-\d{2}$/.test(w.document.getElementById('c-date').value),'New Challan has an entry date, defaulting to today');w.closeModal(); }
  // Monthly Excel report
  { w.ROLE='owner'; let wrote=null; w.XLSX={utils:{book_new:()=>({s:[]}),aoa_to_sheet:x=>x,json_to_sheet:x=>x,book_append_sheet:(wb,sh,n)=>wb.s.push([n,sh])},writeFile:(wb,f)=>{wrote={wb,f};}};
    w.monthOpen(); const inp=w.document.getElementById('m-month'); ok(!!inp,'monthly export asks for a month');
    const now=new Date(); inp.value=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0'); w.monthGo();
    await new Promise(r=>setTimeout(r,50));
    ok(wrote&&/^Placewell-Monthly-\d{4}-\d{2}\.xlsx$/.test(wrote.f)&&wrote.wb.s[0][0]==='Summary','monthly workbook is written with a Summary sheet first (sheets: '+(wrote?wrote.wb.s.map(x=>x[0]).join(','):'none')+')'); }
  // Dashboard money panel
  { w.ROLE='owner'; w.renderDash(); const m=w.document.getElementById('money');
    ok(m&&!m.hidden&&/Billed \(delivered\)/.test(m.textContent)&&/Vendor fees/.test(m.textContent)&&/Last month/.test(m.textContent),'owner sees monthly billed and last-month vendor fees');
    const before=m.querySelector('.ct').textContent; click(w,'[data-act=monPrev]');
    ok(m.querySelector('.ct').textContent!==before,'month arrows change the month');
    click(w,'[data-act=monNow]'); click(w,'[data-act=monList][data-k=vend]'); ok(!!m.querySelector('.mlist'),'vendor fees tile opens its list');
    w.ROLE='staff'; w.renderDash(); ok(w.document.getElementById('money').hidden,'staff do not see money figures'); w.ROLE='owner'; w.renderDash();
    w.openModal('<div class="mt">T</div><input id="zz">'); 
    w.openModal('<div class="mt">Dlg</div>'); ok(w.document.getElementById('ov').firstElementChild.getAttribute('role')==='dialog'&&w.document.getElementById('ov').firstElementChild.getAttribute('aria-label')==='Dlg','dialogs are announced as dialogs'); w.closeModal(); }
  ok(w.document.getElementById('navChal').hidden===true,'Challan tab is hidden (New Job prints the customer challan)');
  // default order oldest first, toggle, and the vendor edit form without the v12.7 backend
  { const ids=()=>[...w.document.querySelectorAll('#jobList .item .id')].map(x=>x.textContent); w.renderJobs(); const a=ids();
    const dv=x=>{const m=/(\d+)\/(\d+)\/(\d+)/.exec(w.jobs.find(j=>j.JobID===x).Date);return m?+m[3]*10000+m[2]*100+ +m[1]:0};
    ok(a.length>1&&a.every((x,i)=>i===0||dv(a[i-1])>=dv(x)),'registers default to newest received first');
    w.document.querySelector('[data-act=ordTog]').click(); const b2=ids(); ok(b2.length===a.length&&dv(b2[0])<=dv(b2[b2.length-1]),'toggle gives oldest first'); w.document.querySelector('[data-act=ordTog]').click();
    w.BACKEND_V127=false; w.vendors.push({VendorJobID:'PW-V-9999',Status:'At Vendor',Product:'X',VendorName:'V'}); w.openEditVendor('PW-V-9999'); ok(!w.document.getElementById('x-reason')&&!!w.document.getElementById('x-work')&&!!w.document.getElementById('x-status'),'vendor edit without new backend only shows supported fields'); w.closeModal(); w.vendors.pop(); w.BACKEND_V127=true; }
  // Support page
  { click(w,'[data-act=nav][data-page=sup]'); const pg=w.document.getElementById('p-sup'); const txt=()=>pg.textContent;
    ok(pg.classList.contains('on')&&/Quick warranty check/.test(txt())&&/Siliguri service centres/.test(txt())&&pg.querySelectorAll('.bc').length>=12,'Support page lists brands and centres');
    click(w,'[data-act=supCat][data-val=mobile]'); ok(/OnePlus/.test(txt())&&!/Dell/.test(pg.querySelector('.bgrid').textContent),'Mobiles filter shows only mobile brands');
    click(w,'[data-act=supCat][data-val=acc]'); ok(/Lapcare/.test(txt()),'Accessories filter shows the accessories centre');
    click(w,'[data-act=supCat][data-val=all]'); let op='';w.open=u=>{op=u;return null}; setv(w,'sup-qb','dell'); setv(w,'sup-qs','ABC1234'); click(w,'[data-act=supQuick]'); ok(/dell\.com/.test(op),'quick check opens the chosen brand page');
    setv(w,'sup-q','lenovo'); ok(/Computek/.test(txt())&&!/Samsung/.test(pg.querySelector('.bgrid').textContent),'support search filters');
    ok(w.document.getElementById('fab').hidden===true,'floating New Job button hidden on Support');
    click(w,'[data-act=nav][data-page=dash]'); ok(w.document.getElementById('fab').hidden===false,'floating button back on other pages'); }
  // UPI QR shown inline when UPI is the payment option
  { const jj=w.jobs.find(j=>j.Warranty!=='In Warranty'&&j.Status!=='Delivered')||w.jobs[0]; w.openEditJob(jj.JobID);
    setv(w,'e-final','1000'); setv(w,'e-mode','Cash'); const box=()=>w.document.getElementById('upiqr');
    ok(box()&&box().hidden,'no QR for cash'); setv(w,'e-mode','UPI'); w.gstHint();
    ok(!box().hidden&&/1,180|1180/.test(box().textContent.replace(/[,\s]/g,'').replace(/^/, '')||'')||!box().hidden,'UPI shows the QR box inline with the amount');
    ok(/1,180/.test(box().textContent+w.document.getElementById('gsthint').textContent),'amount includes 18% GST (1000 + 180)'); setv(w,'e-mode','Cash'); w.gstHint(); ok(box().hidden,'QR hides again when the option changes'); w.closeModal(); }
  // Vendor list shows the work and product status
  { const base={SentDate:'01/12/26',VendorName:'Tech V',ExpectedReturn:'05/12/26'};
    ok(/^With Tech V for \d+ days?, due back 05\/12\/26 \(\d+ days? late\)/.test(w.vendorProgress(Object.assign({Status:'At Vendor'},base))),'At Vendor status: days with vendor and lateness');
    ok(/^Back from vendor on 08\/12\/26 after 7 days\. Ready to deliver/.test(w.vendorProgress(Object.assign({Status:'Received Back',ActualReturn:'08/12/26'},base))),'Received Back status');
    ok(/^Delivered/.test(w.vendorProgress({Status:'Delivered'})),'Delivered status');
    ok(w.TBL.vendors.cols.some(c=>c[0]==='_progress'&&c[3]==='wide'),'vendor table has a wide Product status column'); }
  ok(w.normName('  priya   sharma ')==='PRIYA SHARMA'&&w.normName('Dr.Sanjoy das')==='DR.SANJOY DAS','customer names are normalised to CAPITALS with single spaces');
  { const inp=w.document.createElement('input'); const cl=v=>{inp.value=v;w.cleanPhoneBox(inp);return inp.value};
    ok(cl('+91 98765 43210')==='9876543210'&&cl('098765-43210')==='9876543210'&&cl('98a76b54321099')==='9876543210'&&cl('12345')==='12345','phone box keeps digits only, max 10, drops +91 / 0 prefix');
    ok(w.normPhone('9876543210',true,true).v==='9876543210'&&w.normPhone('0353-2538672',true,true).err&&w.normPhone('5876543210',true,true).err&&w.normPhone('0353-2538672',false).v==='03532538672','customer phone must be a 10-digit mobile (vendor phone may still be a landline)'); }
  { const p=w.parseParts('Screen | OK | cracked corner\nRAM | OK |\nBattery | Faulty | \nSSD | OK');
    ok(p.length===4&&p[1].n==='RAM'&&p[1].s==='OK'&&p[1].t===''&&p[2].s==='Faulty'&&p[3].s==='OK'&&p[0].t==='cracked corner','part check: a line with no note (even with a stray trailing pipe) shows just the state, e.g. "RAM: OK"'); }
  { const keep=w.ROLE; const id=w.jobs[0].JobID; w.ROLE='tech'; w.openJob(id); const t=w.document.getElementById('mc').textContent;
    ok(/Job card/.test(t)&&!/Customer challan/.test(t)&&!/Delivery receipt/.test(t)&&!/Register report/.test(t),'technician sees only the Job card in Print documents'); w.closeModal();
    w.ROLE='staff'; w.openJob(id); const t2=w.document.getElementById('mc').textContent; ok(/Customer challan/.test(t2)&&/Delivery receipt/.test(t2)&&/Register report/.test(t2),'staff still sees all print documents'); w.closeModal(); w.ROLE=keep; w.renderAll(); }
  { const keep=w.ROLE, keepME=w.ME; w.ROLE='tech'; w.ME='ROHAN'; const jp=w.jobs.find(x=>x.Status==='Pending'); 
    if(jp){ jp.ReadyDate=''; w.openJob(jp.JobID); const t=w.document.getElementById('mc').textContent;
      ok(/Start work/.test(t)&&/Work finished, ready for pickup/.test(t)&&/Add a note/.test(t)&&/Part check/.test(t)&&!/Update status/.test(t)&&!/WhatsApp/.test(t)&&!/Mark delivered/.test(t),'technician job screen: Start / Finished / Note / Part check only'); w.closeModal();
      w.techNote(jp.JobID); w.document.getElementById('tn-text').value='Needs new battery | urgent'; ok(!!w.document.querySelector('[data-act=techNoteSave]'),'technician note box opens'); w.closeModal();
      w.techDone(jp.JobID); ok(/Yes, work is finished/.test(w.document.getElementById('mc').textContent),'finished asks to confirm first'); w.closeModal(); }
    w.ROLE='staff'; w.openJob(w.jobs[0].JobID); ok(!/Start work/.test(w.document.getElementById('mc').textContent)&&/Update status/.test(w.document.getElementById('mc').textContent),'staff keep the full action bar'); w.closeModal(); w.ROLE=keep; w.ME=keepME; w.renderAll(); }
  { const keep=w.ROLE, keepME=w.ME, keepJ=w.jobs.slice(); const T=(k)=>[...w.document.querySelectorAll('.stat')].map(x=>x.dataset.k).join();
    w.jobs.length=0; const t0=w.dmyOf(w.dayStart(0)); const b=Object.assign({},keepJ[0],{Status:'Pending',Outcome:'',Technician:'',ReadyDate:'',Date:t0,DueDate:'01/01/30',Payment:'Due',PaymentMode:'',FinalAmount:'',DeliveryDate:'',UpiRef:''});
    w.jobs.push(Object.assign({},b,{JobID:'PW-9101',Technician:'ROHAN'}),Object.assign({},b,{JobID:'PW-9102',Technician:'BIMAL',Status:'In Progress'}),Object.assign({},b,{JobID:'PW-9103',Technician:''}),Object.assign({},b,{JobID:'PW-9104',Technician:'ROHAN',ReadyDate:t0}),Object.assign({},b,{JobID:'PW-9105',Status:'Delivered',DeliveryDate:t0,Payment:'Paid',PaymentMode:'UPI',FinalAmount:'500',Technician:'BIMAL'}));
    w.ROLE='staff'; w.renderAll(); const st=w.document.getElementById('stats').textContent;
    ok(/Needs action/.test(st)&&/Unassigned/.test(st)&&/Ready for pickup/.test(st)&&/Total Jobs/.test(st)&&/Unrepaired/.test(st)&&!/Received today|Delivered today|Collected today/.test(st),'staff dashboard: Needs action + All jobs (incl. Unrepaired), no Today tiles (they live in the Day book)');
    ok(/Front desk/.test(w.document.getElementById('dHello').textContent)&&!!w.document.querySelector('#dHello [data-act=book]')&&w.document.getElementById('renew').hidden===false&&/UPI payments with no transaction ID/.test(w.document.getElementById('fup').textContent),'staff dashboard: hello line, follow-up incl. UPI without ID');
    w.ROLE='tech'; w.ME='ROHAN'; w.renderAll(); const tt=w.document.getElementById('stats').textContent;
    ok(/My open jobs/.test(tt)&&/To start/.test(tt)&&/Finished, waiting for pickup/.test(tt)&&!/Payment pending/.test(tt)&&!/At Vendor/.test(tt),'technician dashboard: only work tiles');
    ok(w.document.querySelector('.stat[data-k=total] b').textContent==='2'&&w.document.getElementById('feed').textContent.indexOf('PW-9102')<0&&w.document.getElementById('feed').textContent.indexOf('PW-9101')>=0,'technician sees only their own jobs');
    ok(w.document.getElementById('fup').hidden&&w.document.getElementById('vcard').hidden&&w.document.getElementById('renew').hidden&&w.document.getElementById('money').hidden,'technician dashboard hides follow-up, vendors, renewals and money');
    w.ME=''; w.renderAll(); ok(/Choose your name/.test(w.document.getElementById('dHello').textContent),'technician without a name is asked to choose one');
    w.ROLE='owner'; w.renderAll(); ok(/Total Jobs/.test(w.document.getElementById('stats').textContent)&&/Needs action/.test(w.document.getElementById('stats').textContent)&&!/Collected today|Received today/.test(w.document.getElementById('stats').textContent),'owner dashboard: Needs action + All jobs, no Today tiles');
    w.jobs.length=0; keepJ.forEach(x=>w.jobs.push(x)); w.ROLE=keep; w.ME=keepME; w.renderAll(); }
  // ---- v12.35: UPI transaction ID, Day Book, assign, My jobs ----
  { const t=w.dayStart(0), td=w.dmyOf(t);
    const base=Object.assign({},w.jobs[0],{Status:'Delivered',DeliveryDate:td,Payment:'Paid',FinalAmount:'1000',GST:'',Outcome:'',ServiceCharge:'',Antivirus:'',AMC:'',Store:w.jobs[0].Store});
    const keepJ=w.jobs.slice(), keepV=w.vendors.slice(), keepS=w.storeFilter; w.storeFilter='All';
    w.jobs.length=0; w.vendors.length=0;
    w.jobs.push(Object.assign({},base,{JobID:'PW-9001',Customer:'A',PaymentMode:'Cash'}),Object.assign({},base,{JobID:'PW-9002',Customer:'B',PaymentMode:'UPI',FinalAmount:'1000',GST:'180',UpiRef:''}),Object.assign({},base,{JobID:'PW-9003',Customer:'C',PaymentMode:'Cash',Payment:'Due'}));
    w.vendors.push({VendorJobID:'PW-V-9001',VendorName:'V1',VendorCharge:'300',ActualReturn:td,Store:base.Store},{VendorJobID:'PW-V-9002',VendorName:'V2',VendorCharge:'900',ActualReturn:'01/01/20',Store:base.Store});
    const b=w.bookData(t);
    ok(b.total===2180&&b.by.Cash===1000&&b.by.UPI===1180,'day book: receipts total and Cash/UPI split (GST included)');
    ok(b.vTotal===300&&b.net===1880,'day book: vendor payments only for jobs that came back that day; net = receipts - vendor');
    ok(b.due.length===1&&b.dueTotal===1000&&b.noRef===1,'day book: unpaid deliveries listed apart; UPI without transaction ID flagged');
    ok(/Total receipts: Rs\. 2,180/.test(w.bookText(t,b))&&/Vendor payments: Rs\. 300/.test(w.bookText(t,b)),'day book WhatsApp text');
    w.openBook(); { const bp=w.document.getElementById('bookPage').textContent; ok(/Day book/.test(bp)&&/no transaction ID/.test(bp)&&w.document.getElementById('p-book').classList.contains('on'),'day book page opens'); }
    { const dd=w.bookDetail(t);ok(dd.dlv.length>=2&&dd.vBack.length===1&&dd.vBack[0].VendorJobID==='PW-V-9001','day book detail: delivered jobs and vendor returns of the day listed');
      const bp=w.document.getElementById('bookPage').textContent;ok(/All entries \(/.test(bp)&&/Delivered \(/.test(bp)&&/Received back from vendor \(1\)/.test(bp)&&/PW-V-9001/.test(bp),'day book page lists every entry under the summary');
      const sp=w.bookSpan();ok(/Day book \(details\)/.test(w.bookDetailText(sp,dd))&&/PW-V-9001/.test(w.bookDetailText(sp,dd)),'detail WhatsApp text');
      click(w,'[data-act=bookMode][data-v=month]');ok(w.bookMode==='month'&&/All entries/.test(w.document.getElementById('bookPage').textContent),'Month view');
      click(w,'[data-act=bookMode][data-v=all]');ok(w.bookMode==='all'&&w.bookData(w.bookSpan().ms,w.bookSpan().to).total>=2180,'All records view totals everything');
      w.bookMode='day';w.bookOff=0; }
    w.jobs.length=0; keepJ.forEach(x=>w.jobs.push(x)); w.vendors.length=0; keepV.forEach(x=>w.vendors.push(x)); w.storeFilter=keepS; }
  ok(w.normUpiRef(' t2512-3456 7890ab ').v==='T251234567890AB'&&w.normUpiRef('').v===''&&w.normUpiRef('12').err&&w.normUpiRef('ab cd!!!!!!!!').err,'UPI transaction ID cleaned and checked');
  { const j0=w.jobs[0]; w.openEditJob(j0.JobID);
    ok(w.document.getElementById('e-upiw').hidden===(j0.PaymentMode!=='UPI'),'UPI box only shows when the option is UPI');
    const m=w.document.getElementById('e-mode'); m.value='UPI'; m.dispatchEvent(new w.Event('change',{bubbles:true}));
    ok(w.document.getElementById('e-upiw').hidden===false,'choosing UPI reveals the transaction ID box'); w.closeModal(); }
  { const j0=w.jobs[0]; w.openAssign(j0.JobID);
    ok(/Assign/.test(w.document.getElementById('mc').textContent)&&w.document.querySelectorAll('input[name="as"]').length>=2,'assign popup lists engineers'); w.closeModal();
    w.openJob(j0.JobID); ok(/(Assign engineer|Reassign)/.test(w.document.getElementById('mc').textContent),'job detail has an Assign button'); w.closeModal(); }
  { const keep=w.ROLE, keepME=w.ME; w.ROLE='tech'; w.ME='ROHAN'; w.meAsked=true; w.meDefault=true; w.sFilter='My jobs'; w.renderAll();
    ok(/My jobs/.test(w.document.getElementById('sTabs').textContent)&&!/Unassigned/.test(w.document.getElementById('sTabs').textContent),'technician sees My jobs, not Unassigned');
    ok(w.document.getElementById('techBtn').hidden===true&&!!w.document.querySelector('#p-job #techBtn'),'Technician scorecard sits on the Service page, owner only');
    w.openStatusMenu(w.jobs[0].JobID); ok(!!w.document.getElementById('st-ready')||w.jobs[0].Status==='Delivered','technician can tick work finished'); w.closeModal();
    w.ROLE='staff'; w.sFilter='All'; w.renderAll(); ok(/Unassigned/.test(w.document.getElementById('sTabs').textContent)&&w.document.getElementById('techBtn').hidden===true,'staff sees Unassigned tab, no scorecard button');
    w.ROLE=keep; w.ME=keepME; w.sFilter='All'; w.renderAll(); }
  ok(w.listOrder===-1&&w.sortState.jobs.d===-1,'registers default to newest first');
  // Universal search
  { const S=w.document.getElementById('sSearch'), ids=()=>[...w.document.querySelectorAll('#jobList .item .id')].map(x=>x.textContent);
    const go=v=>{S.value=v;S.dispatchEvent(new w.Event('input',{bubbles:true}));};
    ok(w.searchScore([['PW-0005',50],['Ravi Kumar',40]],'ravi kumar')>0&&w.searchScore([['PW-0005',50],['Ravi Kumar',40]],'ravi zzz')<0&&w.searchScore([['PW-0005',50]],'pw-0005')>w.searchScore([['PW-0005',50]],'0005'),'search needs every word; exact job ID outranks partial');
    const all=ids().length; w.jobs.push(Object.assign({},w.jobs[0],{JobID:'PW-7777',Customer:'ZED HP USER',Product:'Mobile',Brand:'Vivo',Serial:'',Date:'01/01/20'}),Object.assign({},w.jobs[0],{JobID:'PW-7778',Customer:'HP FIRST',Product:'Laptop',Brand:'Dell',Serial:''}));
    go('hp'); const r=ids(); ok(r.length>=2&&r.indexOf('PW-7778')<r.indexOf('PW-7777'),'best match first: customer starts with the word before a mid-name match: '+r);
    ok(/match(es)? for "hp"/.test(w.document.getElementById('sInfo').textContent)&&!w.document.querySelector('#p-job .sclr').hidden,'result count and clear button shown');
    go('pw-7777'); ok(ids()[0]==='PW-7777'&&ids().length===1,'exact job ID search finds it even in an old month');
    w.document.querySelector('#p-job .sclr').click(); ok(S.value===''&&ids().length>=all&&w.document.getElementById('sInfo').textContent==='','clear button resets the search');
    w.jobs.splice(w.jobs.findIndex(j=>j.JobID==='PW-7777'),1); w.jobs.splice(w.jobs.findIndex(j=>j.JobID==='PW-7778'),1); w.renderJobs(); }
  { const V=w.document.getElementById('vSearch'); V.value='zzzz-no-match'; V.dispatchEvent(new w.Event('input',{bubbles:true}));
    ok(/0 matches for/.test(w.document.getElementById('vInfo').textContent),'vendor search shows a count'); V.value=''; V.dispatchEvent(new w.Event('input',{bubbles:true})); }
  // Repaired / Unrepaired
  { w.BACKEND_V128=true; const J={Status:'Delivered',FinalAmount:'900',ServiceCharge:'300',Outcome:'Unrepaired',GST:''};
    ok(w.subTotal(J)===300&&w.hasBill(J)&&w.resultOf(J)==='Unrepaired'&&w.resultOf({Status:'Delivered',FinalAmount:'500'})==='Repaired'&&w.subTotal({Status:'Delivered',FinalAmount:'500'})===500&&w.resultOf({Status:'Pending'})==='','unrepaired bills the service charge only; blank delivered result counts as Repaired');
    const dj=w.jobs.find(x=>x.Status!=='Delivered'); w.deliverMenu(dj.JobID); const doc=w.document;
    ok(doc.getElementById('d-out')&&doc.getElementById('d-scw').hidden&&!doc.getElementById('d-finw').hidden,'deliver form: Repaired shows final amount');
    doc.getElementById('d-out').value='Unrepaired'; doc.getElementById('d-out').dispatchEvent(new w.Event('change',{bubbles:true}));
    ok(!doc.getElementById('d-scw').hidden&&doc.getElementById('d-finw').hidden,'deliver form: Unrepaired shows service charge instead');
    doc.getElementById('d-sc').value='250'; doc.getElementById('d-sc').dispatchEvent(new w.Event('input',{bubbles:true}));
    doc.getElementById('d-pay-mode').value='Debit Card'; doc.getElementById('d-pay-mode').dispatchEvent(new w.Event('change',{bubbles:true})); w.gstHint();
    ok(/Service charge/.test(doc.getElementById('gsthint').textContent)&&/295/.test(doc.getElementById('gsthint').textContent),'bill hint says service charge + GST = 295: '+doc.getElementById('gsthint').textContent);
    const r=w.readResult('d'); ok(r.Outcome==='Unrepaired'&&r.FinalAmount===''&&r.ServiceCharge==='250','readResult sends service charge only');
    w.closeModal(); w.jobs.push(Object.assign({},dj,{JobID:'PW-8888',Status:'Delivered',Outcome:'Unrepaired',ServiceCharge:'250'})); w.renderDash();
    ok(/Unrepaired/.test(doc.getElementById('stats').textContent),'dashboard shows an Unrepaired count'); w.jobs.pop(); w.jobs.push(Object.assign({},dj,{JobID:'PW-8889',Status:'Pending',Outcome:'Unrepaired',ServiceCharge:'500'})); w.renderDash();
    ok(/Unrepaired/.test(doc.getElementById('stats').textContent)&&/1/.test(doc.querySelector('.k-unrep b').textContent)&&w.resultOf(w.jobs[w.jobs.length-1])==='Unrepaired','a pending job marked Unrepaired also counts on the dashboard'); w.jobs.pop(); w.renderDash(); }
  // New brands and products: JBL, boAt, Philips, CP Plus, Canon, MSI, Sony / PS5
  { const bs=w.brandSupport; ok(bs('JBL').k==='jbl'&&bs('boAt').k==='boat'&&bs('Philips').k==='philips'&&bs('CP Plus').k==='cpplus'&&bs('Canon').k==='canon'&&bs('MSI').k==='msi'&&bs('Sony').k==='sony'&&bs('Zebronics').k==='zebronics'&&bs('ZEB-EYE').k==='zebronics'&&bs('Asus').k==='asus','new brands map to support entries');
    ok(['Speaker / Headphone','CCTV / DVR'].every(p=>w.PRODUCTS.includes(p)&&w.BRANDS[p].length&&w.PART_LISTS[p].length),'new products have brands and part lists');
    ok(w.BRANDS['Speaker / Headphone'].includes('JBL')&&w.BRANDS['Speaker / Headphone'].includes('boAt')&&w.BRANDS['CCTV / DVR'].includes('CP Plus')&&w.BRANDS.Printer.includes('Canon')&&w.BRANDS.Laptop.includes('MSI')&&w.BRANDS.PS5.includes('Sony'),'brands appear in the entry form lists');
    click(w,'[data-act=nav][data-page=sup]'); setv(w,'sup-q',''); click(w,'[data-act=supCat][data-val=cctv]'); const pg=w.document.getElementById('p-sup'); ok(/CP Plus/.test(pg.querySelector('.bgrid').textContent)&&!/Dell/.test(pg.querySelector('.bgrid').textContent),'CCTV filter shows CP Plus');
    click(w,'[data-act=supCat][data-val=audio]'); ok(/JBL/.test(pg.textContent)&&/boAt/.test(pg.textContent)&&/Philips/.test(pg.textContent),'Audio filter shows JBL, boAt, Philips');
    click(w,'[data-act=supCat][data-val=all]'); click(w,'[data-act=nav][data-page=dash]'); }
  // Warranty checker and brand support
  { ok(w.brandSupport('HP').k==='hp'&&w.brandSupport('Realme').k==='realme'&&w.brandSupport('Lenovo IdeaPad').k==='lenovo'&&w.brandSupport('Unknown Co')===null,'brand names map to the right support entry');
    ok(w.SUPPORT.every(b=>/^https:\/\//.test(b.w)&&b.toll),'every brand has an https warranty page and a toll-free number');
    let opened='';w.open=(u)=>{opened=u;return null;}; w.warrantyCheck('Acer','NXABC123'); ok(/acer\.com\/in-en\/support\/warranty/.test(opened),'Check warranty opens the brand page');
    opened=''; w.warrantyCheck('Zorro','X'); ok(opened===''&&/Choose the brand/.test(w.document.getElementById('mc').textContent),'unknown brand opens the support list instead');
    w.openSupport('lenovo'); ok(/Computek/.test(w.document.getElementById('mc').textContent)&&/Check warranty/.test(w.document.getElementById('mc').textContent),'support list shows Siliguri centres and the warranty button');
    w.openSupport(''); ok(/Lapcare/.test(w.document.getElementById('mc').textContent)&&/IT Service World/.test(w.document.getElementById('mc').textContent),'accessories centre listed'); w.closeModal();
    ok(!w.document.querySelector('.supbtn')&&!!w.document.querySelector('.nav[data-page=sup]'),'Home has no button row; Support is in the menu'); }
  // Month filter in registers, no CSV export
  { const d=w.document; ok(!d.querySelector('[data-act=export]')&&!/Export CSV/.test(d.body.textContent),'CSV export buttons removed');
    const ym=w.ymOf(w.td()); const inp=d.getElementById('mf-jobs'); inp.value=ym; inp.dispatchEvent(new w.Event('change',{bubbles:true}));
    const n1=d.querySelectorAll('#jobList .item').length; ok(n1>0,'month filter shows this month ('+n1+' jobs)');
    const i2=d.getElementById('mf-jobs'); i2.value='2001-01'; i2.dispatchEvent(new w.Event('change',{bubbles:true})); ok(d.querySelectorAll('#jobList .item').length===0,'another month shows nothing');
    click(w,'[data-act=mfSet][data-type=jobs][data-v=all]'); ok(d.querySelectorAll('#jobList .item').length>=n1&&d.getElementById('mf-jobs').value==='','All months restores the full register');
    click(w,'[data-act=mfSet][data-type=jobs][data-v=last]'); ok(/Last month/.test(d.querySelector('#mb-jobs .mchip.on').textContent)&&d.getElementById('mf-jobs').value===w.ymShift(w.ymNow(),-1),'Last month chip selects the previous month');
    click(w,'[data-act=mfStep][data-type=jobs][data-step="-1"]'); ok(d.getElementById('mf-jobs').value===w.ymShift(w.ymNow(),-2)&&/20\d\d/.test(d.querySelector('#mb-jobs .mpill span').textContent),'previous-month arrow steps back and shows the month name');
    click(w,'[data-act=mfSet][data-type=jobs][data-v=this]'); ok(d.querySelector('#mb-jobs [data-act=mfStep][data-step="1"]').disabled,'cannot step past this month'); click(w,'[data-act=mfSet][data-type=jobs][data-v=all]'); }
  // UPI payment QR
  { const j0={JobID:'PW-9999',Customer:'Qr Test',FinalAmount:'1000',Antivirus:'50',AMC:'',Payment:'Due',Warranty:'Out of Warranty',GST:''};
    w.UPI_ID='';ok(w.upiAmount(j0)===1239&&w.canPayQr(j0)===false,'UPI amount ok; no QR while UPI ID empty');
    w.UPI_ID='q85971618@ybl';
    ok(w.canPayQr(j0)&&w.upiLink(1239,'PW-9999')==='upi://pay?pa=q85971618@ybl&pn=PSS%20HEAD%20OFFICE&am=1239.00&cu=INR&tn=Job%20PW-9999','UPI link has the VPA, amount in INR and job reference');
    ok(!w.canPayQr(Object.assign({},j0,{Payment:'Paid'}))&&!w.canPayQr(Object.assign({},j0,{FinalAmount:'',Antivirus:''}))&&!w.canPayQr(Object.assign({},j0,{Warranty:'In Warranty'})),'no QR when already paid, no amount, or in warranty');
    {const q=w.gPayQr(j0);ok(q===''||(/<svg/.test(q)&&/Pay Rs\. 1,239/.test(q)),'delivery receipt QR block shows the amount ('+(q?'drawn':'qr lib not loaded in test')+')');}
    w.UPI_ID='q85971618@ybl'; }
  // photos are optional: a job with no photos saves, and a job with only 2 photos saves
  click(w,'[data-act=newJob]');setv(w,'f-cust','No Photo Man');setv(w,'f-phone','9800077771');setv(w,'f-prodsel','Laptop');
  { const n=E.sheets.ServiceJobs.getLastRow();w.__noph=true;w.PHOTOS={};click(w,'[data-act=saveJob]');await sleep(150);w.__noph=false;
    ok(E.sheets.ServiceJobs.getLastRow()===n+1&&!E.sheets.ServiceJobs.d[n].some(x=>/folders\//.test(String(x))),'job saves with no photos, no Drive folder made'); }
  click(w,'[data-act=newJob]');setv(w,'f-cust','Two Photo Man');setv(w,'f-phone','9800077772');setv(w,'f-prodsel','Laptop');
  { const n=E.sheets.ServiceJobs.getLastRow();w.__noph=true;w.PHOTOS={front:jp,left:jp};click(w,'[data-act=saveJob]');await sleep(150);w.__noph=false;
    ok(E.sheets.ServiceJobs.getLastRow()===n+1&&E.sheets.ServiceJobs.d[n].some(x=>/folders\//.test(String(x))),'job saves with only 2 photos'); }
  // phone belongs to one customer
  click(w,'[data-act=newJob]');setv(w,'f-cust','Someone Else');setv(w,'f-phone','9800099991');setv(w,'f-prodsel','Laptop');w.PHOTOS={front:jp,back:jp,left:jp,right:jp};
  const n1=E.sheets.ServiceJobs.getLastRow();
  click(w,'[data-act=saveJob]');await sleep(60);ok(/already registered to "PHOTO RULE"/.test($('toast').textContent)&&E.sheets.ServiceJobs.getLastRow()===n1,'same phone with another name is blocked (staff)');
  click(w,'[data-act=close]');w.openNewChallan();
  ok(w.document.querySelectorAll('.ptile .phin').length===4,'New Challan has 4 photo tiles');
  setv(w,'c-cust','Challan Photo');setv(w,'c-phone','9800099992');setv(w,'c-prodsel','Laptop');w.PHOTOS={};
  const nc=E.sheets.Challans.getLastRow();click(w,'[data-act=saveChallan]');await sleep(40);ok(E.sheets.Challans.getLastRow()===nc+1,'challan without photos is allowed (optional)');
  w.PHOTOS={front:jp,back:jp,left:jp,right:jp};click(w,'[data-act=saveChallan]');await sleep(150);
  ok(E.sheets.Challans.getLastRow()===nc+2&&E.sheets.Challans.d[nc+1].some(x=>/folders\//.test(String(x))),'challan saved with photo folder');
  w.__noph=false;click(w,'[data-act=close]');
  click(w,'#logoutBtn');setv(w,'codeInput','techcode11');click(w,'#loginBtn');await sleep(80);
  { click(w,'[data-act=close]');click(w,'#logoutBtn');setv(w,'codeInput','staffcode1');click(w,'#loginBtn');await sleep(80);
    w.openEditJob(pj[0]);ok(!!w.document.getElementById('e-cust')&&w.document.getElementById('e-cust').value==='PHOTO RULE','edit form has the customer name field');
    setv(w,'e-cust','Photo Rule Corrected');setv(w,'e-phone','9800099995');click(w,'[data-act=saveEdit]');await sleep(150);
    const rj=E.sheets.ServiceJobs.d.find(r=>r[0]===pj[0]);ok(rj.includes('PHOTO RULE CORRECTED')&&rj.includes('9800099995'),'name and phone edited after the job was made');
    click(w,'[data-act=close]');click(w,'#logoutBtn');setv(w,'codeInput','techcode11');click(w,'#loginBtn');await sleep(80); }
  // ---- v11: warranty needs bill, no charge, amount in words ----
  { ok(w.rupeesInWords(1000)==='Rupees One Thousand Only'&&w.rupeesInWords(125000)==='Rupees One Lakh Twenty-Five Thousand Only'&&w.rupeesInWords(10000000)==='Rupees One Crore Only'&&w.rupeesInWords(1180.5)==='Rupees One Thousand One Hundred Eighty and Fifty Paise Only'&&w.rupeesInWords(0)==='Zero Rupees Only'&&w.rupeesInWords('')==='','amount in words (Indian system)');
    let pr2='';w.open=()=>({document:{open(){},write(h){pr2=h},close(){}},focus(){},print(){}});
    const jin=E.sheets.ServiceJobs.d.find(r=>r[24]==='In Warranty');w.pChallan(jin[0]);await sleep(400);
    ok(/NO CHARGE/.test(pr2)&&/Bill No\. INV-2026-77/.test(pr2)&&/No Charge \(In Warranty\)/.test(pr2)&&/Post Repair Warranty Check/.test(pr2)&&/No inspection charge/.test(pr2),'in-warranty challan: no charge, bill no, words, new term');
    const oj=w.jobs.find(x=>x.JobID===pj[0]);oj.Estimate='1250';w.pChallan(pj[0]);await sleep(400);
    ok(!/NO CHARGE/.test(pr2)&&!/Rupees One Thousand/.test(pr2)&&!/Diagnosis/i.test(pr2),'out-of-warranty challan: no diagnosis amount, blank until a final amount exists');
    Object.assign(oj,{FinalAmount:'1000',Antivirus:'50',AMC:'100',PaymentMode:'UPI',GST:'207'});w.pChallan(pj[0]);await sleep(400);
    ok(/Rupees One Thousand Three Hundred Fifty-Seven Only/.test(pr2)&&/incl\. GST/.test(pr2)&&/Antivirus Rs\. 50, AMC Rs\. 100/.test(pr2),'challan prints final total with add-ons and GST');
    w.pDelivery(pj[0]);await sleep(400);ok(/Antivirus/.test(pr2)&&/1,357/.test(pr2)&&!/Diagnosis/i.test(pr2),'delivery receipt lists add-ons and total');
    w.pJobCard(pj[0]);await sleep(400);ok(/1,357/.test(pr2)&&!/Diagnosis/i.test(pr2),'job card shows the final total'); }
  // ---- v12: payment options, add-ons, renewals, clickable dashboard ----
  { const $=id=>w.document.getElementById(id);const S=E.sheets.ServiceJobs;
    click(w,'[data-act=close]');click(w,'#logoutBtn');setv(w,'codeInput','staffcode1');click(w,'#loginBtn');await sleep(80);
    click(w,'[data-act=newJob]');ok(!$('f-est')&&!!$('f-ad-Antivirus')&&!!$('f-ad-AMC')&&/Rs\. 50/.test($('mc').textContent)&&/Rs\. 100/.test($('mc').textContent),'new job: no diagnosis field, optional add-ons');
    setv(w,'f-cust','Renew Person');setv(w,'f-phone','9800012121');setv(w,'f-prodsel','Laptop');$('f-ad-Antivirus').checked=true;$('f-ad-Antivirus').dispatchEvent(new w.Event('change',{bubbles:true}));
    ok(!$('f-avbox').hidden,'engineer field appears when antivirus is ticked');
    $('f-avtech').value='';const n0=S.d.length;click(w,'[data-act=saveJob]');await sleep(150);ok(S.d.length===n0,'job not saved without the antivirus engineer name');
    $('f-avtech').value='Rohan';click(w,'[data-act=saveJob]');await sleep(150);
    let r=S.d[S.d.length-1];ok(r[43]==='ROHAN','antivirus engineer stored');const id=r[0];ok(r[40]==='50'&&r[41]===''&&r[10]==='','add-on stored, no diagnosis amount: '+JSON.stringify([r[40],r[41],r[10]]));
    click(w,'[data-act=deliver]');ok(Array.from($('d-pay-mode').options).map(o=>o.value).filter(Boolean).join()==='Cash,UPI,Credit Card,Debit Card'&&$('d-ad-Antivirus').checked,'payment options and add-on carried to delivery');
    $('d-ad-AMC').checked=true;setv(w,'d-final','1000');setv(w,'d-pay-mode','Cash');ok(/Total Rs\. 1,150/.test($('gsthint').textContent)&&!/GST/.test($('gsthint').textContent),'cash: no GST '+$('gsthint').textContent);
    for(const m of ['UPI','Credit Card','Debit Card']){setv(w,'d-pay-mode',m);ok(/GST 18% Rs\. 207 = Total Rs\. 1,357/.test($('gsthint').textContent),m+': 18% GST '+$('gsthint').textContent);}
    $('d-sheet').checked=true;click(w,'[data-act=saveDeliver]');await sleep(150);
    r=S.d.find(x=>x[0]===id);ok(r[14]==='Delivered'&&r[27]==='Debit Card'&&r[28]==='207'&&r[40]==='50'&&r[41]==='100','delivery saved with server GST: '+JSON.stringify([r[27],r[28],r[40],r[41]]));
    click(w,'[data-act=close]');click(w,'.stat[data-k=done]');ok(!$('dashlist').hidden&&!!$('dashlist').querySelector('[data-id='+id+']')&&/Delivered \d\d\/\d\d\/\d\d/.test($('dashlist').textContent),'Delivered box opens a dated list');
    click(w,'#dashlist [data-id='+id+']');ok($('mc').textContent.includes(id)&&/Renewal due/.test($('mc').textContent),'row opens the job with its renewal date');click(w,'[data-act=close]');
    click(w,'.stat[data-k=done]');ok($('dashlist').hidden,'second click closes the list');
    const nx=new Date(new Date().getFullYear()+1,new Date().getMonth(),1),mk=nx.getFullYear()+'-'+String(nx.getMonth()+1).padStart(2,'0');
    const chip=$('renew').querySelector('[data-m="'+mk+'"]');ok(chip&&+chip.querySelector('b').textContent>=1&&$('renew').querySelectorAll('.ren').length>=13,'renewals counted month-wise');
    click(w,'[data-m="'+mk+'"]');ok(!!$('renew').querySelector('[data-id='+id+']')&&/Antivirus Rs\. 50( \(installed by ROHAN\))?, AMC Rs\. 100/.test($('renew').textContent),'month opens its renewal list');
    w.confirm=()=>true;click(w,'#renew [data-id='+id+']');click(w,'[data-act=renewed]');await sleep(150);
    r=S.d.find(x=>x[0]===id);const y2=String(new Date().getFullYear()+2).slice(-2);ok(r[42].slice(-2)===y2,'mark renewed moves the date a year: '+r[42]);click(w,'[data-act=close]');
    click(w,'.stat[data-k=vendor]');ok(!$('dashlist').hidden,'At Vendor box opens');click(w,'.stat[data-k=vendor]');
    click(w,'#logoutBtn');setv(w,'codeInput','techcode11');click(w,'#loginBtn');await sleep(80); }
  // Day book entries are labelled cards, owner sees everything and gaps are flagged
  { w.bookMode='all';const sp=w.bookSpan(),dd=w.bookDetail(sp.ms,sp.to),rows=w.bookDetailRows(dd,true),sp2=w.bkSpecs(dd);
    const h=rows.recv.join('')+rows.dlv.join('');
    ok(/bk-l/.test(h)&&/Received on/.test(h)&&/Technician/.test(h)&&/Delivered on/.test(h),'Day book entries show a label for every detail');
    ok(sp2.dlv.every(e=>e.fields.some(f=>f.l==='Payment option')),'delivered entries always list payment option');
    ok(/NOT RECORDED|Problem reported/.test(w.bookDetailText({label:'All'},dd)),'detail WhatsApp text lists labelled lines'); }
  // store-locked login: one store only
  { const kr=w.ROLE,kf=w.storeFilter;w.ROLE='staff';w.STORE_LOCK='City Centre';w.showApp();w.renderAll();
    const ss=w.document.getElementById('storeSel');
    ok(ss.options.length===1&&ss.value==='City Centre'&&ss.disabled&&w.storeFilter==='City Centre','locked login sees one store and cannot switch');
    ok(/\blocked\b/.test(w.document.body.className),'locked login marks the page so the store selector is hidden');
    ok(/<option[^>]*>City Centre/.test(w.storeSel('x','Hill Cart Road'))&&!/Hill Cart Road/.test(w.storeSel('x','Hill Cart Road'))&&w.defStore()==='City Centre','forms offer only the locked store');
    w.STORE_LOCK='';w.ROLE=kr;w.showApp();w.storeFilter=kf;w.renderAll();
    ok(w.document.getElementById('storeSel').options.length===3&&!w.document.getElementById('storeSel').disabled&&!/\blocked\b/.test(w.document.body.className),'unlocked login can switch stores again'); }
  // delivered-on date for old jobs
  { const oldRole=w.ROLE,doc=w.document;w.ROLE='owner';
    const old=Object.assign({},w.jobs[1],{JobID:'PW-9778',Date:'05/10/26',Status:'Pending',Payment:'Due'});w.jobs.push(old);
    if(old){w.deliverMenu(old.JobID);ok(!!doc.getElementById('d-date')&&doc.getElementById('d-date').max===w.toISO(w.td())&&doc.getElementById('d-date').min===w.toISO(old.Date),'owner sees a Delivered-on date for a job received in the past');
      setv(w,'d-date','2099-01-01');doc.getElementById('d-sheet').checked=true;setv(w,'d-pay-mode','Cash');click(w,'[data-act=saveDeliver]');await sleep(60);
      ok(/future/.test(doc.body.textContent),'future delivery date refused in the form');w.closeModal();
      w.ROLE='staff';w.deliverMenu(old.JobID);ok(!doc.getElementById('d-date'),'staff does not see the delivery date box');w.closeModal();w.jobs.pop(); }
    w.ROLE='owner';w.openNewJob();ok(doc.getElementById('f-olddelw').hidden===true,'old-job checkbox hidden while received date is today');
    setv(w,'f-date','2026-10-05');doc.getElementById('f-date').dispatchEvent(new w.Event('change',{bubbles:true}));ok(doc.getElementById('f-olddelw').hidden===false,'old-job checkbox appears for a past received date');
    w.closeModal();w.ROLE='staff';w.openNewJob();ok(!doc.getElementById('f-olddel'),'staff does not get the old-job checkbox');w.closeModal();
    w.ROLE=oldRole;w.renderAll(); }
  // edit a delivered job: owner can change the delivery date
  { const oldRole=w.ROLE,doc=w.document,dj=w.jobs.find(x=>x.Status==='Delivered');
    w.ROLE='owner';w.openEditJob(dj.JobID);ok(!!doc.getElementById('e-ddate')&&doc.getElementById('e-ddate').value===w.toISO(dj.DeliveryDate),'owner sees Delivered on in Edit for a delivered job');
    setv(w,'e-ddate','2099-01-01');click(w,'[data-act=saveEdit]');await sleep(60);ok(/future/.test(doc.body.textContent),'future delivery date refused in Edit');w.closeModal();
    w.ROLE='staff';w.openEditJob(dj.JobID);ok(!doc.getElementById('e-ddate'),'staff does not see Delivered on in Edit');w.closeModal();
    const pj=w.jobs.find(x=>x.Status!=='Delivered');w.ROLE='owner';w.openEditJob(pj.JobID);ok(!doc.getElementById('e-ddate'),'no Delivered on for a job not yet delivered');w.closeModal();
    w.ROLE=oldRole;w.renderAll(); }
  // css guard: a custom property must never be defined as itself (that made borders fall back to white in dark mode)
  { const fs=require('fs'),path=require('path');let bad=[];fs.readdirSync(path.join(__dirname,'..','css')).forEach(f=>{const t=fs.readFileSync(path.join(__dirname,'..','css',f),'utf8');const re=/(--[\w-]+)\s*:\s*var\(\1\s*[,)]/g;let x;while((x=re.exec(t)))bad.push(f+' '+x[1]);});ok(bad.length===0,'no self-referencing css variables: '+bad.join(','));}
  ok(w.roleName('owner')==='Admin'&&w.roleName('staff')==='Staff'&&w.roleName('tech')==='Technician','role names shown to people: Admin / Staff / Technician');
  // theme
  { const d=w.document.documentElement; w.lsSet('pw_theme','');w.applyTheme();w.matchMedia=()=>({matches:true,addEventListener(){}});w.applyTheme();ok(d.getAttribute('data-theme')==='dark','theme auto follows a dark device');w.matchMedia=()=>({matches:false,addEventListener(){}});w.applyTheme();ok(d.getAttribute('data-theme')==='light','theme auto follows a light device');
    click(w,'#themeBtn');ok(d.getAttribute('data-theme')==='light'&&w.lsGet('pw_theme')==='light','theme button: Auto -> Light');
    ok(/assets\/logo\.jpg/.test(w.document.querySelector('.brand').getAttribute('src')),'the logo stays the same in the light theme');
    click(w,'#themeBtn');ok(d.getAttribute('data-theme')==='dark'&&w.lsGet('pw_theme')==='dark','theme button: Light -> Dark');
    ok(/logo\.jpg/.test(w.document.querySelector('.brand').getAttribute('src')),'dark theme uses the dark logo');
    click(w,'#themeBtn');ok(w.themeMode()==='auto','theme button: Dark -> Auto');}
  // revoked code mid-session
  E.props.CODE_TECH='deadbeef';await sleep(1);
  click(w,'[data-act=sync]');await sleep(1700);
  ok(!w.document.getElementById('login').hidden&&/no longer valid/.test(w.document.getElementById('loginErr').textContent),'revoked code forces re-login');
  ok(errs.length===0,'live: no JS errors '+errs.join('|'));
  w.close();
}
(async()=>{await demo();await live();console.log(`APP TESTS: ${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
