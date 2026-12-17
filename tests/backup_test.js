const makeEnv=require('./gs_harness');const vm=require('vm');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL:',m))};
const E=makeEnv();const c=E.ctx;
const triggers=[];let folders={};let copies=[];
c.ScriptApp={getProjectTriggers:()=>triggers.slice(),deleteTrigger:t=>{triggers.splice(triggers.indexOf(t),1)},
  newTrigger:h=>{const t={h,getHandlerFunction:()=>h};const b={timeBased:()=>b,everyDays:()=>b,atHour:n=>{t.hour=n;return b},inTimezone:z=>{t.tz=z;return b},create:()=>{triggers.push(t);return t}};return b}};
let n=0;
function mkFolder(name){const files=[];return{name,files,getFiles(){let i=0;return{hasNext:()=>i<files.length,next:()=>files[i++]}}}}
c.DriveApp={getFoldersByName:name=>{const f=folders[name];let d=false;return{hasNext:()=>!!f&&!d,next:()=>{d=true;return f}}},
  createFolder:name=>folders[name]=mkFolder(name),
  getFileById:()=>({makeCopy:(name,folder)=>{const f={name,created:new Date(2026,0,1+n++),trashed:false,getDateCreated(){return this.created},setTrashed(v){this.trashed=v}};folder.files.push(f);copies.push(f);return f}})};
c.SpreadsheetApp.getActiveSpreadsheet=((orig)=>()=>{const ss=orig();ss.getName=()=>'Placewell Service Manager';ss.getId=()=>'abc';return ss})(c.SpreadsheetApp.getActiveSpreadsheet);
const fd=c.Utilities.formatDate;c.Utilities.formatDate=(d,tz,f)=>{const p=x=>('0'+x).slice(-2);return f==='yyyy-MM-dd_HHmm'?d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes()):fd(d,tz,f)};
c.setupDailyBackup();c.setupDailyBackup();
ok(triggers.length===1&&triggers[0].h==='backupNow'&&triggers[0].hour===2&&triggers[0].tz==='Asia/Kolkata','one nightly trigger at 2 am IST (no duplicates when run twice)');
ok(folders['Placewell Service Daily Backup']&&folders['Placewell Service Daily Backup'].files.length===2&&/backup \d{4}-\d{2}-\d{2}_\d{4}$/.test(copies[0].name),'folder created and copy named with date');
for(let i=0;i<40;i++)c.backupNow();
const live=folders['Placewell Service Daily Backup'].files.filter(f=>!f.trashed);
ok(live.length===30,'only newest 30 kept, got '+live.length);
const newest=Math.max(...copies.map(f=>f.created.getTime()));ok(live.some(f=>f.created.getTime()===newest),'newest copy is kept');
ok(Object.keys(folders).length===1,'folder reused, not recreated');
console.log(`BACKUP TESTS: ${pass} passed, ${fail} failed`);process.exit(fail?1:0);
