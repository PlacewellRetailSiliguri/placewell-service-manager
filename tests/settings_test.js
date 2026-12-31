const makeEnv=require('./gs_harness');const fs=require('fs');const vm=require('vm');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL:',m))};
const e=makeEnv();let src=fs.readFileSync('../backend/Code.gs','utf8')
 .replace("var OWNER_CODE = '';","var OWNER_CODE = 'ownercode1';").replace("var STAFF_CODE = '';","var STAFF_CODE = 'staffcode1';").replace("var TECH_CODE = '';","var TECH_CODE = 'techcode11';");
vm.runInContext(src,e.ctx);const c=e.ctx;c.setAccessCodes();c.setupSheets();
const P=o=>JSON.parse(c.doPost({postData:{contents:JSON.stringify(o)}}).s);const O='ownercode1',S='staffcode1',T='techcode11';
// mocks
let triggers=[];c.ScriptApp={getProjectTriggers:()=>triggers.slice(),deleteTrigger:t=>{triggers=triggers.filter(x=>x!==t)},
 newTrigger:h=>{const t={h,getHandlerFunction:()=>h};const b={timeBased:()=>b,everyDays:()=>b,atHour:n=>{t.hour=n;return b},inTimezone:z=>{t.tz=z;return b},create:()=>{triggers.push(t);return t}};return b}};
const mails=[];let mailFail=false;c.MailApp={sendEmail:o=>{if(mailFail)throw new Error('permission denied');mails.push(o)},getRemainingDailyQuota:()=>100};
const copies=[];c.DriveApp={getFoldersByName:()=>({hasNext:()=>true,next:()=>({getFiles:()=>({hasNext:()=>false})})}),getFileById:()=>({makeCopy:n=>copies.push(n),getParents:()=>({hasNext:()=>false})}),getRootFolder:()=>{const d={getFoldersByName:()=>({hasNext:()=>false}),createFolder:()=>d,createFile:()=>{},getUrl:()=>'https://drive.google.com/drive/folders/T1'};return d}};
c.SpreadsheetApp.getActiveSpreadsheet=((o)=>()=>{const s=o();s.getName=()=>'Placewell';s.getId=()=>'x';return s})(c.SpreadsheetApp.getActiveSpreadsheet);
const fd=c.Utilities.formatDate;c.Utilities.formatDate=(d,tz,f)=>f==='yyyy-MM-dd_HHmm'?'2026-12-17_0200':fd(d,tz,f);
// roles
ok(!P({code:S,action:'getSettings'}).ok&&!P({code:T,action:'getSettings'}).ok,'staff and tech cannot open settings');
ok(!P({code:S,action:'setSettings',data:{}}).ok&&!P({code:S,action:'sendReportNow'}).ok&&!P({code:S,action:'backupNow'}).ok,'staff cannot change settings, send report or run backup');
let r=P({code:O,action:'getSettings'});ok(r.ok&&r.settings.backupHour===2&&r.settings.backupOn&&!r.settings.reportOn&&r.settings.reportHour===21,'defaults: backup 2 am on, report 9 pm off');
ok(r.settings.sheetName&&typeof r.settings.sheetUrl==='string','settings report which Sheet the script saves into');
// validation
const base={backupOn:true,backupHour:3,reportOn:true,reportHour:20,reportTo:'owner@example.com'};
ok(!P({code:O,action:'setSettings',data:Object.assign({},base,{backupHour:24})}).ok,'hour 24 rejected');
ok(!P({code:O,action:'setSettings',data:Object.assign({},base,{reportHour:'x'})}).ok,'non-numeric hour rejected');
ok(!P({code:O,action:'setSettings',data:Object.assign({},base,{reportTo:'not-an-email'})}).ok,'bad email rejected');
ok(!P({code:O,action:'setSettings',data:Object.assign({},base,{reportTo:'a@b.com,c@d.com,e@f.com,g@h.com'})}).ok,'more than 3 emails rejected');
ok(!P({code:O,action:'setSettings',data:Object.assign({},base,{reportTo:''})}).ok,'report on without email rejected');
ok(triggers.length===0,'rejected saves create no triggers');
// save
r=P({code:O,action:'setSettings',data:base});ok(r.ok&&r.settings.backupHour===3&&r.settings.reportHour===20&&r.settings.reportTo==='owner@example.com','settings saved');
ok(triggers.length===2&&triggers.some(t=>t.h==='backupNow'&&t.hour===3&&t.tz==='Asia/Kolkata')&&triggers.some(t=>t.h==='sendDailyReport'&&t.hour===20),'two timed jobs at the chosen hours (IST)');
r=P({code:O,action:'setSettings',data:Object.assign({},base,{backupHour:5,reportOn:false})});
ok(triggers.length===1&&triggers[0].h==='backupNow'&&triggers[0].hour===5,'changing times replaces old jobs, report off removes its job');
r=P({code:O,action:'setSettings',data:Object.assign({},base,{backupOn:false,reportOn:false})});ok(triggers.length===0,'both off removes all jobs');
P({code:O,action:'setSettings',data:Object.assign({},base,{reportTo:'a@b.com; c@d.com'})});ok(P({code:O,action:'getSettings'}).settings.reportTo==='a@b.com,c@d.com','emails split and cleaned');
// report content
const J='data:image/jpeg;base64,'+Buffer.from([255,216,255,224,0,16]).toString('base64');
P({code:S,action:'add',type:'jobs',data:{Photos:{front:J,back:J,left:J,right:J},Customer:'Secret Name',Phone:'9812345678',Product:'Laptop <b>X</b>',Store:'City Centre',DueDate:'2020-01-01'}});
P({code:S,action:'add',type:'jobs',data:{Photos:{front:J,back:J,left:J,right:J},Customer:'Other',Phone:'9812345679',Product:'Phone',Store:'Hill Cart Road'}});
r=P({code:O,action:'sendReportNow'});ok(r.ok&&mails.length===1&&mails[0].to==='a@b.com,c@d.com','test report sent to saved addresses');
const m=mails[0];
ok(/Jobs received today: 2/.test(m.body)&&/City Centre: 1/.test(m.body)&&/Overdue jobs: 1/.test(m.body),'report counts correct: '+m.body.split('\n').slice(2,9).join(' / '));
ok(!/9812345678|Secret Name/.test(m.body+m.htmlBody),'report has no phone numbers or customer names');
ok(/Laptop &lt;b&gt;X&lt;\/b&gt;/.test(m.htmlBody)&&!/<b>X<\/b>/.test(m.htmlBody),'product text escaped in HTML');
ok(/PW-0001/.test(m.body)&&/days late/.test(m.body),'overdue list shows job number and days late');
ok(P({code:O,action:'getSettings'}).settings.lastReport!=='','last report time recorded');
mailFail=true;r=P({code:O,action:'sendReportNow'});ok(!r.ok&&/authorizeEmail/.test(r.error),'missing email permission gives clear message');mailFail=false;
// backup now
r=P({code:O,action:'backupNow'});ok(r.ok&&copies.length===1&&r.settings.lastBackup!=='','backup now works and records time');
// google review links
{ const b0=P({code:O,action:'getSettings'}).settings;const base2={backupOn:b0.backupOn,backupHour:b0.backupHour,reportOn:false,reportHour:b0.reportHour,reportTo:b0.reportTo};
  ok(JSON.stringify(b0.reviewLinks)==='{}','no review links by default');
  ok(!P({code:S,action:'setSettings',data:Object.assign({},base2,{reviewLinks:{'Hill Cart Road':'https://g.page/r/abc/review'}})}).ok,'staff cannot set review links');
  ok(!P({code:O,action:'setSettings',data:Object.assign({},base2,{reviewLinks:{'Hill Cart Road':'http://evil.example/x'}})}).ok,'non-Google review link refused');
  ok(!P({code:O,action:'setSettings',data:Object.assign({},base2,{reviewLinks:{'Nowhere':'https://g.page/r/abc/review'}})}).ok,'unknown store refused');
  const r1=P({code:O,action:'setSettings',data:Object.assign({},base2,{reviewLinks:{'Hill Cart Road':'https://g.page/r/abc/review','City Centre':''}})});
  ok(r1.ok&&r1.settings.reviewLinks['Hill Cart Road']==='https://g.page/r/abc/review'&&!r1.settings.reviewLinks['City Centre'],'owner saves a Google review link, empty means off');
  ok(P({code:S,action:'getAll'}).reviewLinks['Hill Cart Road']==='https://g.page/r/abc/review','staff receive the review links with the data');
  ok(P({code:O,action:'setSettings',data:base2}).settings.reviewLinks['Hill Cart Road']==='https://g.page/r/abc/review','saving other settings keeps the links'); }
console.log(`SETTINGS TESTS: ${pass} passed, ${fail} failed`);process.exit(fail?1:0);
