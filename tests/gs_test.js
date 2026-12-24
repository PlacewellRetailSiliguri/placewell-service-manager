const makeEnv=require('./gs_harness');
let pass=0,fail=0;
function ok(c,m){if(c){pass++}else{fail++;console.log('FAIL:',m)}}
const {ctx,sheets,props}=makeEnv();
const post=(o)=>JSON.parse(ctx.doPost({postData:{contents:typeof o==='string'?o:JSON.stringify(o)}}).s);

// codes not set -> everything rejected
let r=post({code:'anything',action:'login'});ok(!r.ok&&r.auth,'rejects before codes set');

// setAccessCodes validation: edit source copies
const fs=require('fs');const vm=require('vm');
function withCodes(o,s,t){
  const e=makeEnv();let src=fs.readFileSync('../backend/Code.gs','utf8')
   .replace("var OWNER_CODE = '';","var OWNER_CODE = '"+o+"';").replace("var STAFF_CODE = '';","var STAFF_CODE = '"+s+"';").replace("var TECH_CODE = '';","var TECH_CODE = '"+t+"';");
  vm.runInContext(src,e.ctx);return e;}
let bad=false;try{withCodes('short','staffcode12','techcode123').ctx.setAccessCodes()}catch(e){bad=/at least 8/.test(e.message)}ok(bad,'short code rejected');
bad=false;try{withCodes('samecode123','samecode123','techcode123').ctx.setAccessCodes()}catch(e){bad=/different/.test(e.message)}ok(bad,'duplicate codes rejected');

const E=withCodes('ownercode1','staffcode1','techcode11');
E.ctx.setAccessCodes();E.ctx.setupSheets();
ok(Object.keys(E.props).every(k=>!/ownercode1|staffcode1|techcode11/.test(E.props[k])),'plain codes not stored');
ok(!!E.sheets.ServiceJobs&&!!E.sheets.Challans&&!!E.sheets.VendorJobs&&!!E.sheets.ActivityLog,'4 tabs created');
ok(E.sheets.ServiceJobs.d[0][0]==='JobID'&&E.sheets.ServiceJobs.d[0].length===37&&E.sheets.ServiceJobs.d[0][21]==='Store'&&E.sheets.ServiceJobs.d[0][28]==='GST'&&E.sheets.ServiceJobs.d[0][34]==='Email'&&E.sheets.ServiceJobs.d[0][36]==='LastReminder','job headers (new columns come after Store)');
const P=(o)=>JSON.parse(E.ctx.doPost({postData:{contents:typeof o==='string'?o:JSON.stringify(o)}}).s);
const O='ownercode1',S='staffcode1',T='techcode11';

// auth
E.ctx.__slept=0;r=P({code:'wrong',action:'login'});ok(!r.ok&&r.auth&&E.ctx.__slept>=1500,'wrong code: auth error + delay');
ok(P({code:O,action:'login'}).role==='owner'&&P({code:S,action:'login'}).role==='staff'&&P({code:T,action:'login'}).role==='tech','3 roles login');
ok(!P({action:'getAll'}).ok,'no code rejected');
ok(!P('not json').ok,'bad json rejected');
ok(!P('x'.repeat(21000)).ok,'oversized rejected');
ok(P({code:S,action:'nope'}).error==='Unknown action','unknown action');
ok(P({code:S,action:'add',type:'__proto__',data:{}}).error==='Unknown record type','proto type blocked');
ok(P({code:S,action:'add',type:'constructor',data:{}}).error==='Unknown record type','constructor type blocked');

// add jobs, numbering
let a=P({code:S,action:'add',type:'jobs',data:{Customer:'Ravi',Product:'Laptop',Phone:'98320-91450',Serial:'abc 12345',Date:'2026-12-16',DueDate:'20/12/2026',Estimate:'1,500',Status:'Delivered',JobID:'PW-9999',Payment:'Paid'}});
ok(a.ok&&a.record.JobID==='PW-0001','first id PW-0001 '+JSON.stringify(a));
ok(a.record.Date==='16/12/26'&&a.record.DueDate==='20/12/26','dates normalised');
ok(a.record.Status==='Pending'&&a.record.Payment==='Due','client cannot set Status/Payment on add');
ok(a.record.Phone==='9832091450','phone normalised to 10 digits');
ok(a.record.Estimate==='1500','estimate parsed');
ok(a.record.ChallanNo==='PW-0001'&&a.record.CreatedByRole==='staff','challan no = job id; role stamped');
let b=P({code:O,action:'add',type:'jobs',data:{Customer:'Sita',Product:'Phone',Phone:'+91 98765 43210'}});
ok(b.record.JobID==='PW-0002','sequential id');
ok(b.record.Date.length===8,'default date today');

// validation
ok(P({code:S,action:'add',type:'jobs',data:{Customer:'',Product:'x'}}).error==='Customer is required','required');
ok(/valid amount/.test(P({code:S,action:'add',type:'jobs',data:{Customer:'a',Product:'b',Phone:'9876543210',Estimate:'abc'}}).error),'bad amount');
ok(/valid amount/.test(P({code:S,action:'add',type:'jobs',data:{Customer:'a',Product:'b',Phone:'9876543210',Estimate:'-5'}}).error),'negative amount');
ok(/Invalid date/.test(P({code:S,action:'add',type:'jobs',data:{Customer:'a',Product:'b',Phone:'9876543210',Date:'32/13/26'}}).error),'bad date');
const bp=(ph)=>P({code:S,action:'add',type:'jobs',data:{Customer:'a',Product:'b',Phone:ph}});
ok(/10-digit/.test(bp('<script>').error)&&/10-digit/.test(bp('12345').error)&&/10-digit/.test(bp('5876543210').error)&&/10-digit/.test(bp('98765432101').error),'bad phones rejected (letters, short, starts 5, 11 digits)');
ok(bp('098765 43210').ok&&bp('0353-2538672').ok&&/required/.test(bp('').error),'0-prefix mobile + STD landline accepted; phone required');
ok(bp('9876543210').record.Phone==='9876543210'&&bp('+91-98765-43210').record.Phone==='9876543210','phone normalised');
const sr=(sn)=>P({code:S,action:'add',type:'jobs',data:{Customer:'a',Product:'b',Phone:'9876543210',Serial:sn}});
ok(sr('ab 12-34/x').record.Serial==='AB1234-34/X'||sr('ab 12-34/x').record.Serial==='AB12-34/X','serial upper-cased, spaces removed');
ok(/4 to 25/.test(sr('ab').error)&&/4 to 25/.test(sr('abc$%^').error)&&/4 to 25/.test(sr('x'.repeat(26)).error)&&sr('x'.repeat(25)).ok&&sr('na').record.Serial==='N/A','bad serials rejected');
ok(sr('490154203237518').ok&&/IMEI/.test(sr('490154203237519').error),'IMEI check digit verified (valid ok, wrong rejected)');
ok(sr('').ok,'serial optional');

// injection
let inj=P({code:S,action:'add',type:'jobs',data:{Customer:'=HYPERLINK("http://evil","x")',Phone:'9876543210',Product:'@SUM(1)',Problem:'==cmd'}});
ok(inj.ok&&!/^[=@]/.test(inj.record.Customer)&&!/^[=@]/.test(inj.record.Product)&&!/^[=@]/.test(inj.record.Problem),'formula chars stripped');
let xss=P({code:S,action:'add',type:'jobs',data:{Customer:'<img src=x onerror=alert(1)>',Phone:'9876543210',Product:'p'}});
ok(xss.ok&&xss.record.Customer.includes('<img'),'html stored as text (escaped client-side)');
ok(P({code:S,action:'add',type:'jobs',data:{Customer:'a'.repeat(500),Phone:'9876543210',Product:'p'}}).record.Customer.length===120,'length cap 120');

// update permissions
let u=P({code:S,action:'update',type:'jobs',id:'PW-0001',data:{Status:'Delivered',FinalAmount:'1400',Payment:'Paid'}});
ok(u.ok&&u.record.Status==='Delivered'&&u.record.DeliveryDate.length===8&&u.record.FinalAmount==='1400'&&u.record.Payment==='Paid','staff deliver + stamp');
ok(!P({code:S,action:'update',type:'jobs',id:'PW-0001',data:{JobID:'PW-7777'}}).ok,'cannot change JobID');
ok(!P({code:S,action:'update',type:'jobs',id:'PW-0001',data:{CreatedByRole:'owner'}}).ok,'cannot change CreatedByRole');
ok(/Invalid value/.test(P({code:S,action:'update',type:'jobs',id:'PW-0001',data:{Status:'Hacked'}}).error),'enum enforced');
ok(/not found/i.test(P({code:S,action:'update',type:'jobs',id:'PW-0404',data:{Remarks:'x'}}).error),'missing record');
ok(!P({code:S,action:'update',type:'jobs',id:'PW-0001',data:{Customer:''}}).ok,'cannot blank required');
// tech
ok(P({code:T,action:'update',type:'jobs',id:'PW-0002',data:{Status:'In Progress',Remarks:'checked'}}).ok,'tech can set status/remarks');
ok(!P({code:T,action:'update',type:'jobs',id:'PW-0002',data:{Status:'Delivered'}}).ok,'tech cannot deliver');
ok(!P({code:T,action:'update',type:'jobs',id:'PW-0002',data:{FinalAmount:'1'}}).ok,'tech cannot change money');
ok(!P({code:T,action:'add',type:'jobs',data:{Customer:'a',Product:'b'}}).ok,'tech cannot add');
ok(!P({code:T,action:'update',type:'vendors',id:'PW-V-0001',data:{Status:'Delivered'}}).ok,'tech cannot touch vendors');
ok(!P({code:T,action:'delete',type:'jobs',id:'PW-0002'}).ok,'tech cannot delete');
ok(P({code:T,action:'getAll'}).ok,'tech can read');
// delete
ok(!P({code:S,action:'delete',type:'jobs',id:'PW-0002'}).ok,'staff cannot delete');

// challans & vendors
let c=P({code:S,action:'add',type:'challans',data:{Customer:'Ravi',Product:'Laptop',Phone:'9832091450',CallType:'Regular Sales',ServiceType:'Repair',JobNo:'PW-0001',Advance:'500'}});
ok(c.ok&&c.record.ChallanID==='PW-C-0001','challan id');
ok(!P({code:S,action:'add',type:'challans',data:{Customer:'a',Product:'b',Phone:'9876543210',CallType:'Bogus'}}).ok,'challan enum');
let v=P({code:S,action:'add',type:'vendors',data:{VendorName:'V1',Product:'Laptop',JobNo:'PW-0001',ExpectedReturn:'25/12/26',Status:'Delivered',WorkDone:'x'}});
ok(v.ok&&v.record.VendorJobID==='PW-V-0001'&&v.record.Status==='At Vendor'&&v.record.WorkDone==='','vendor add; fixed fields enforced');
let vb=P({code:S,action:'update',type:'vendors',id:'PW-V-0001',data:{Status:'Received Back',WorkDone:'Motherboard',VendorCharge:'800'}});
ok(vb.ok&&vb.record.ActualReturn.length===8&&vb.record.VendorCharge==='800','vendor received stamp');

// getAll
let g=P({code:S,action:'getAll'});
ok(g.ok&&g.jobs.length>=4&&g.challans.length===1&&g.vendors.length===1&&g.role==='staff','getAll');

// numbering survives delete of last + gaps
let d=P({code:O,action:'delete',type:'jobs',id:'PW-0002'});ok(d.ok,'owner delete');
let n=P({code:S,action:'add',type:'jobs',data:{Customer:'x',Product:'y',Phone:'9876543210'}});
const ids=P({code:S,action:'getAll'}).jobs.map(j=>j.JobID);ok(new Set(ids).size===ids.length,'no duplicate ids after delete: '+ids);

// log never contains codes
const log=JSON.stringify(E.sheets.ActivityLog.d);ok(!/ownercode1|staffcode1|techcode11/.test(log)&&E.sheets.ActivityLog.d.length>5,'activity log ok, no codes');
// ---- Store field ----
r=P({code:S,action:'add',type:'jobs',data:{Customer:'A',Phone:'9800011111',Product:'X'}});ok(r.ok&&r.record.Store==='Hill Cart Road','job without store defaults to Hill Cart Road');
r=P({code:S,action:'add',type:'jobs',data:{Customer:'B',Phone:'9800011112',Product:'X',Store:'City Centre'}});ok(r.ok&&r.record.Store==='City Centre','job keeps chosen store');
r=P({code:S,action:'add',type:'jobs',data:{Customer:'C',Phone:'9800011113',Product:'X',Store:'Gangtok'}});ok(!r.ok&&/Invalid value for Store/.test(r.error||''),'unknown store rejected');
r=P({code:S,action:'add',type:'challans',data:{Customer:'C',Phone:'9800011114',Product:'X',Store:'City Centre'}});ok(r.ok&&r.record.Store==='City Centre','challan store saved');
r=P({code:S,action:'add',type:'vendors',data:{VendorName:'V',Product:'X',Store:'City Centre'}});ok(r.ok&&r.record.Store==='City Centre','vendor job store saved');
let jid=P({code:S,action:'add',type:'jobs',data:{Customer:'D',Phone:'9800011115',Product:'X'}}).record.JobID;
r=P({code:S,action:'update',type:'jobs',id:jid,data:{Store:'City Centre'}});ok(r.ok&&r.record.Store==='City Centre','staff can correct the store');
r=P({code:T,action:'update',type:'jobs',id:jid,data:{Store:'Hill Cart Road'}});ok(!r.ok,'technician cannot change the store');
// old rows without a store
const sh=E.sheets.ServiceJobs;const lastRow=sh.d.length;sh.d[lastRow-1][21]='';
E.ctx.fillBlankStores();
ok(P({code:O,action:'getAll'}).jobs.every(j=>j.Store),'fillBlankStores gives every old row a store');
ok(P({code:O,action:'getAll'}).jobs.filter(j=>j.Store==='City Centre').length>=1,'fillBlankStores keeps stores already set');
// ---- IMEI type, GST, part check ----
const mk=(x)=>P({code:S,action:'add',type:'jobs',data:Object.assign({Customer:'G',Phone:'9800011116',Product:'Mobile'},x)});
ok(/exactly 15/.test(mk({IDType:'IMEI',Serial:'ABC123'}).error)&&mk({IDType:'IMEI',Serial:'490154203237518'}).ok,'IMEI type needs 15 digits');
ok(mk({IDType:'Serial',Serial:'490154203237519'}).ok,'mobile serial is not IMEI-checked');

{ const mk2=(d)=>P({code:S,action:'add',type:'jobs',data:Object.assign({Customer:'Addr Test',Phone:'9800055555',Product:'Laptop'},d)});
  let r2=mk2({Address:'12 Hill Cart Rd',Landmark:'Near Bank',City:'Siliguri',District:'Darjeeling',State:'West Bengal',Pincode:'734001',Email:'Test@Mail.com'});
  ok(r2.ok&&r2.record.City==='Siliguri'&&r2.record.District==='Darjeeling'&&r2.record.Pincode==='734001'&&r2.record.Email==='test@mail.com','address and email saved separately (email lower-cased)');
  ok(!mk2({Pincode:'73400'}).ok&&!mk2({Pincode:'ABCDEF'}).ok&&!mk2({Pincode:'034001'}).ok,'bad PIN rejected');
  ok(!mk2({Email:'not-an-email'}).ok&&!mk2({Email:'a@b'}).ok&&!mk2({Email:'a@b.com, c@d.com'}).ok,'bad email rejected');
  ok(mk2({}).ok,'address and email are optional');
  r2=P({code:S,action:'add',type:'challans',data:{Customer:'C',Phone:'9800055555',Product:'Laptop',City:'Gangtok',State:'Sikkim',Pincode:'737101',Email:'c@x.in'}});
  ok(r2.ok&&r2.record.State==='Sikkim'&&r2.record.Email==='c@x.in','challan keeps address and email');
  ok(!P({code:T,action:'update',type:'jobs',id:'PW-0001',data:{City:'X'}}).ok,'tech cannot change address');
}
{ const j0=P({code:S,action:'add',type:'jobs',data:{Customer:'Ready Test',Phone:'9800077777',Product:'Laptop'}}).record;
  let r3=P({code:S,action:'update',type:'jobs',id:j0.JobID,data:{ReadyDate:'2026-12-01',LastReminder:'2026-12-10'}});
  ok(r3.ok&&r3.record.ReadyDate==='01/12/26'&&r3.record.LastReminder==='10/12/26','ReadyDate and LastReminder saved as dates');
  ok(!P({code:S,action:'update',type:'jobs',id:j0.JobID,data:{ReadyDate:'junk'}}).ok,'bad ReadyDate rejected');
  ok(!P({code:T,action:'update',type:'jobs',id:j0.JobID,data:{ReadyDate:'2026-12-02'}}).ok,'tech cannot set ReadyDate');
}
ok(!mk({Warranty:'Maybe'}).ok,'warranty enum');
const gid=mk({}).record.JobID;const up=(d,c)=>P({code:c||S,action:'update',type:'jobs',id:gid,data:d});
ok(up({FinalAmount:'1000',PaymentMode:'Online'}).record.GST==='180','online: 18% GST');
ok(up({FinalAmount:'500'}).record.GST==='90','GST follows a changed amount');
ok(up({PaymentMode:'Offline'}).record.GST==='','offline: no GST');
ok(!up({GST:'0'}).ok,'client cannot set GST');
ok(up({PartCheck:'Battery | Faulty | swollen'},T).record.PartCheck==='Battery | Faulty | swollen','technician can save part check');
ok(!up({PaymentMode:'Online'},T).ok,'technician cannot change payment mode');
// vendor job with a 15-digit serial that is not an IMEI (laptop): allowed when the app says it is a Serial
r=P({code:S,action:'add',type:'vendors',data:{VendorName:'V2',Product:'Laptop',Serial:'123456789012345',IDType:'Serial'}});ok(r.ok&&r.record.Serial==='123456789012345','vendor job accepts a 15-digit non-IMEI serial when IDType is Serial');
r=P({code:S,action:'add',type:'vendors',data:{VendorName:'V3',Product:'Mobile',Serial:'123456789012345',IDType:'IMEI'}});ok(!r.ok,'vendor job still checks the IMEI check digit when IDType is IMEI');
// generic error for unexpected
E.sheets.ServiceJobs.getRange=()=>{throw new Error('SECRET internal path')};
const er=P({code:S,action:'getAll'});ok(!er.ok&&er.error==='Server error. Please try again.','generic error message');


console.log(`GS TESTS: ${pass} passed, ${fail} failed`);process.exit(fail?1:0);
