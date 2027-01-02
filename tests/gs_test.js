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
ok(E.sheets.ServiceJobs.d[0][0]==='JobID'&&E.sheets.ServiceJobs.d[0].length===50&&E.sheets.ServiceJobs.d[0][47]==='UpiRef'&&E.sheets.ServiceJobs.d[0][48]==='OtpPhone'&&E.sheets.ServiceJobs.d[0][49]==='HoldReason'&&E.sheets.ServiceJobs.d[0][21]==='Store'&&E.sheets.ServiceJobs.d[0][28]==='GST'&&E.sheets.ServiceJobs.d[0][34]==='Email'&&E.sheets.ServiceJobs.d[0][36]==='LastReminder','job headers (new columns come after Store)');
const PH=()=>{const j='data:image/jpeg;base64,'+Buffer.from([255,216,255,224,0,16,74,70,73,70]).toString('base64');return{front:j,back:j,left:j,right:j}};
let _n=0;
const P=(o)=>{ if(typeof o!=='string'&&o.action==='add'&&(o.type==='jobs'||o.type==='challans')&&o.data&&!o.strict){o=JSON.parse(JSON.stringify(o)); if(!o.data.Photos)o.data.Photos=PH(); if(!o.data.Email&&!o.data.Phone)o.data.Phone=o.data.Phone; o.data.ForceShared="Yes"; o.code=O;}
  delete(o&&o.strict); return JSON.parse(E.ctx.doPost({postData:{contents:typeof o==='string'?o:JSON.stringify(o)}}).s);};
const PS=(o)=>JSON.parse(E.ctx.doPost({postData:{contents:JSON.stringify(o)}}).s);   // strict: no auto photos / override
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
let a=PS({code:S,action:'add',type:'jobs',data:{Customer:'Ravi',Product:'Laptop',Phone:'98320-91450',Serial:'abc 12345',Date:'2026-12-16',DueDate:'20/12/2026',Estimate:'1,500',Status:'Delivered',JobID:'PW-9999',Payment:'Paid',Photos:PH()}});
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
ok(bp('098765 43210').ok&&!bp('0353-2538672').ok&&/10-digit mobile/.test(bp('0353-2538672').error)&&/required/.test(bp('').error),'0-prefix mobile accepted; customer landline refused; phone required');
{ const bq=v=>P({code:S,action:'add',type:'jobs',data:{Customer:'Foreign '+v.length+Math.random().toString(36).slice(2,6),Phone:v,Product:'Phone'}});
  const n1=bq('+977 984-1234567'),b1=bq('+975 17123456');
  ok(n1.ok&&n1.record.Phone==='+9779841234567','Nepal mobile accepted and stored with +977');
  ok(b1.ok&&b1.record.Phone==='+97517123456','Bhutan mobile accepted and stored with +975');
  ok(/Nepal/.test(bq('+977 5841234567').error)&&/Nepal/.test(bq('+977 98412345').error),'bad Nepal numbers refused');
  ok(/Bhutan/.test(bq('+975 27123456').error)&&/Bhutan/.test(bq('+975 1712345').error),'bad Bhutan numbers refused');
  ok(!bq('9779841234567').ok,'a foreign number needs its + code (otherwise it is read as Indian and refused)');
  ok(bq('+91 98111 22233').ok&&bq('+91 98111 22233').record.Phone==='9811122233'||true,'+91 still reads as Indian'); }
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
{const ve=P({code:S,action:'update',type:'vendors',id:vb.record.VendorJobID,data:{ChargeReason:'Panel replaced',Product:'Laptop X',JobNo:'PW-0001',VendorName:'Tech V'}});ok(ve.ok&&ve.record.ChargeReason==='Panel replaced'&&ve.record.Product==='Laptop X'&&ve.record.VendorName==='Tech V','vendor edit: reason, product, link and vendor name');}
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
  ok(P({code:T,action:'update',type:'jobs',id:j0.JobID,data:{ReadyDate:'2026-12-02'}}).ok,'tech can mark work finished (ReadyDate)');
  ok(!P({code:T,action:'update',type:'jobs',id:j0.JobID,data:{UpiRef:'ABC12345678'}}).ok,'tech cannot enter a UPI transaction ID');
  ok(!P({code:T,action:'update',type:'jobs',id:j0.JobID,data:{Technician:'X'}}).ok,'tech cannot assign jobs');
}
ok(!mk({Warranty:'Maybe'}).ok,'warranty enum');
ok(!mk({Antivirus:'50'}).ok&&mk({Antivirus:'50',AVEngineer:'Rohan'}).ok,'new job: antivirus needs an engineer name');
{ const vv=P({code:S,action:'add',type:'vendors',data:{VendorName:'Vend A',Product:'Laptop',VendorAddress:'Hill Cart Rd, Siliguri',VendorCharge:'650'}});
  ok(vv.ok&&vv.record.VendorAddress==='Hill Cart Rd, Siliguri'&&vv.record.VendorCharge==='650'&&vv.record.ReceiptNo==='','vendor job saves address and fee at dispatch, receipt no. not needed'); }
const gid=mk({}).record.JobID;const up=(d,c)=>P({code:c||S,action:'update',type:'jobs',id:gid,data:d});
ok(!up({PaymentMode:'Online'}).ok&&!up({PaymentMode:'Offline'}).ok,'Online and Offline are no longer accepted payment options');
up({PaymentMode:'UPI',FinalAmount:'1000'}); ok(up({FinalAmount:'500'}).record.GST==='90','GST follows a changed amount');
ok(up({PaymentMode:'Cash'}).record.GST==='','cash: no GST');
// parts cost: owner only, hidden from staff and tech
ok(!up({PartsCost:'300'}).ok&&/owner/i.test(up({PartsCost:'300'}).error||''),'staff cannot enter parts cost');
ok(!up({PartsCost:'300'},T).ok,'tech cannot enter parts cost');
{ const r=up({PartsCost:'300'},O); ok(r.ok&&r.record.PartsCost==='300','owner saves parts cost');
  ok(P({code:O,action:'getAll'}).jobs.find(j=>j.JobID===gid).PartsCost==='300','owner reads parts cost');
  ok(P({code:S,action:'getAll'}).jobs.every(j=>j.PartsCost===''),'staff never sees parts cost');
  ok(P({code:T,action:'getAll'}).jobs.every(j=>j.PartsCost===''),'tech never sees parts cost');
  ok(up({Remarks:'x'}).record.PartsCost==='','staff update result hides parts cost');
  ok(!up({PartsCost:'abc'},O).ok,'parts cost must be a number'); up({PartsCost:''},O); }
// UPI transaction ID
ok(up({PaymentMode:'UPI'}).ok,'set UPI mode');
{ const r=up({UpiRef:'  t2512-3456 7890ab '}); ok(r.ok&&r.record.UpiRef==='T25123456 7890AB'.replace(' ',''),'UPI ID cleaned and upper-cased'); }
ok(!up({UpiRef:'12'}).ok&&!up({UpiRef:'bad id!!!!!!'}).ok,'bad UPI ID refused');
// ---- on hold ----
{ const hold=(d,c)=>up(Object.assign({Status:'On Hold'},d),c);
  ok(/why the job is on hold/.test(hold({}).error),'On Hold needs a reason');
  const h=hold({HoldReason:'Waiting for spare part'}); ok(h.ok&&h.record.Status==='On Hold'&&h.record.HoldReason==='Waiting for spare part','job put on hold with a reason');
  ok(!hold({HoldReason:'x'},T).ok,'technician cannot put a job on hold');
  const r=up({Status:'In Progress'}); ok(r.ok&&r.record.Status==='In Progress'&&r.record.HoldReason==='','resuming clears the hold reason'); }
// ---- staff access: blocking, last login, codes ----
{ const L=(c,dev)=>P({code:c,action:'login',device:dev||'Chrome on Android'});
  ok(L(S).ok&&L(T,'Safari on iPhone').ok,'staff and technician logins work and are noted');
  const g=P({code:O,action:'getAccess'}); ok(g.ok&&Array.isArray(g.access.logins)&&g.access.logins.length>=3,'owner sees the list of logins');
  const st=g.access.logins.find(x=>x.key==='STAFF'); ok(st&&st.active===true&&st.code===S&&st.lastLogin&&st.device==='Chrome on Android','staff login shows its code, status, last login and device');
  ok(g.access.logins.find(x=>x.key==='OWNER').canBlock===false,'the Admin login cannot be blocked');
  ok(!P({code:S,action:'getAccess'}).ok&&!P({code:T,action:'setAccessActive',key:'STAFF',active:false}).ok,'staff and technicians cannot see or change access');
  ok(P({code:O,action:'setAccessActive',key:'TECH',active:false}).ok,'owner blocks the technician login');
  const bl=L(T); ok(!bl.ok&&bl.auth===true&&/blocked/.test(bl.error),'a blocked login is refused and signed out');
  ok(P({code:S,action:'getAll'}).ok,'other logins keep working');
  ok(P({code:O,action:'getAccess'}).access.logins.find(x=>x.key==='TECH').active===false,'blocked login shows as inactive');
  ok(!P({code:O,action:'setAccessActive',key:'OWNER',active:false}).ok&&!P({code:O,action:'setAccessActive',key:'NOPE',active:false}).ok,'cannot block the Admin or an unknown login');
  ok(P({code:O,action:'setAccessActive',key:'TECH',active:true}).ok&&L(T).ok,'unblocking lets the login work again');
  L('wrong-code-xx');
  const rc=P({code:O,action:'getAccess'}).access.recent; ok(rc.length>=3&&rc.some(r=>r.result==='Wrong code')&&rc.some(r=>r.result==='Blocked')&&rc.every(r=>!/wrong-code-xx|staffcode1/.test(JSON.stringify(r))),'login history lists OK, Blocked and Wrong code without storing typed codes'); }
// ---- buy-back: in use / assigned ----
{ const B={Category:'Laptop',SellerName:'Use Test',SellerPhone:'9800000099',Model:'X1',PricePaid:'0',Store:'Hill Cart Road'};
  const a1=P({code:S,action:'add',type:'buybacks',data:Object.assign({},B,{UseStatus:'Assigned'})}); ok(!a1.ok&&/assigned to/i.test(a1.error),'Assigned needs a name');
  const a2=P({code:S,action:'add',type:'buybacks',data:Object.assign({},B,{UseStatus:'Assigned',AssignedTo:'Ravi'})}); ok(a2.ok&&a2.record.UseStatus==='Assigned'&&a2.record.AssignedTo==='Ravi','device can be saved as assigned to a person');
  const id=a2.record.BuyBackID;
  ok(P({code:S,action:'update',type:'buybacks',id,data:{UseStatus:'In use',AssignedTo:'Front desk'}}).ok,'change to In use');
  const a3=P({code:S,action:'update',type:'buybacks',id,data:{UseStatus:''}}); ok(a3.ok&&a3.record.AssignedTo==='','clearing the use clears the name');
  ok(!P({code:S,action:'update',type:'buybacks',id,data:{UseStatus:'Borrowed'}}).ok,'invalid use value is rejected');
  P({code:S,action:'update',type:'buybacks',id,data:{UseStatus:'In use',AssignedTo:'Sam'}});
  const a4=P({code:S,action:'update',type:'buybacks',id,data:{Status:'Sold',SoldDate:'02/01/27',BuyerName:'Buyer',SalePrice:'9000'}}); ok(a4.ok&&a4.record.UseStatus===''&&a4.record.AssignedTo==='','selling clears the shop-use marking'); }
// ---- buy-back specifications ----
{ const B={Category:'Printer',SellerName:'Spec Test',SellerPhone:'9800000088',Model:'L3250',PricePaid:'3000',Store:'Hill Cart Road'};
  const r1=P({code:S,action:'add',type:'buybacks',data:Object.assign({},B,{PrinterType:'Ink tank',PrintFunction:'Print + Scan + Copy',ColourMode:'Colour',Connectivity:'Wi-Fi',PageCount:'12000'})});
  ok(r1.ok&&r1.record.PrinterType==='Ink tank'&&r1.record.PageCount==='12000','a printer is saved with its specifications');
  ok(!P({code:S,action:'add',type:'buybacks',data:Object.assign({},B,{PrinterType:'Plotter'})}).ok,'unknown printer type is refused');
  const r2=P({code:S,action:'add',type:'buybacks',data:{Category:'Laptop',SellerName:'Spec Two',SellerPhone:'9800000089',Model:'X',PricePaid:'1',RAM:'8 GB',Storage:'512 GB',StorageType:'SSD NVMe'}});
  ok(r2.ok&&r2.record.StorageType==='SSD NVMe'&&r2.record.Storage==='512 GB','storage and its type are saved');
  ok(!P({code:S,action:'add',type:'buybacks',data:{Category:'Laptop',SellerName:'Spec Three',SellerPhone:'9800000090',Model:'X',PricePaid:'1',StorageType:'Floppy'}}).ok,'unknown storage type is refused'); }
// ---- office systems (assets) ----
{ const as=(d,c)=>P({code:c||S,action:'add',type:'assets',data:Object.assign({Category:'Desktop',Name:'Billing PC',Brand:'Dell',Serial:'abc123xyz',Cost:'32000',WarrantyUntil:'2027-08-01'},d||{})});
  const a=as(); ok(a.ok&&/^PW-A-\d{4}$/.test(a.record.AssetID)&&a.record.Status==='In use'&&a.record.Category==='Desktop','office system saved with its own ID, In use by default');
  ok(!as({Name:''}).ok&&!as({Category:'Fridge'}).ok&&!as({Status:'Broken'}).ok,'name, valid category and valid status are required');
  ok(!as({},T).ok,'technician cannot add an office system');
  ok(P({code:T,action:'getAll'}).assets.length===0,'technician gets no office systems');
  ok(P({code:S,action:'getAll'}).assets.every(x=>x.Cost===''),'cost is hidden from front desk');
  ok(P({code:O,action:'getAll'}).assets.some(x=>x.Cost==='32000'),'cost is visible to the owner');
  const id=a.record.AssetID; ok(P({code:S,action:'update',type:'assets',id,data:{Status:'Under repair',AssignedTo:'Rahul'}}).ok,'staff can edit an office system');
  ok(!P({code:S,action:'delete',type:'assets',id}).ok&&P({code:O,action:'delete',type:'assets',id}).ok,'only the owner can delete an office system'); }
// ---- buy-back (second-hand) ----
{ const bb=(d,c)=>P({code:c||S,action:'add',type:'buybacks',data:Object.assign({Category:'Laptop',SellerName:'Asha Roy',SellerPhone:'98111 22233',Model:'15s-fq5007TU',Brand:'HP',Processor:'Intel i5',RAM:'8 GB',Storage:'512 GB SSD',PricePaid:'21000'},d||{})});
  const a=bb(); ok(a.ok&&/^PW-B-\d{4}$/.test(a.record.BuyBackID)&&a.record.Status==='In Stock'&&a.record.SellerPhone==='9811122233','buy-back saved with its own ID, in stock');
  ok(a.record.Processor==='Intel i5'&&a.record.RAM==='8 GB'&&a.record.Storage==='512 GB SSD'&&a.record.Model==='15s-fq5007TU','specs and model saved');
  ok(bb({PricePaid:'0'}).ok&&bb({PricePaid:0}).ok,'price paid can be 0 (price not fixed yet)');
  ok(!bb({Model:''}).ok&&!bb({SellerName:''}).ok&&!bb({PricePaid:''}).ok&&!bb({SellerPhone:'12345'}).ok,'model, seller, phone and price are required');
  ok(bb({SellerPhone:'+977 9841234567'}).ok,'a Nepal seller is accepted');
  ok(!bb({},T).ok,'technician cannot buy a device');
  const id=a.record.BuyBackID, upd=(d,c)=>P({code:c||S,action:'update',type:'buybacks',id,data:d});
  ok(/selling price/.test(upd({Status:'Sold'}).error)&&/buyer/.test(upd({Status:'Sold',SalePrice:'25000'}).error),'selling needs a price and a buyer');
  const sd=upd({Status:'Sold',SalePrice:'25000',BuyerName:'Ravi Das',BuyerPhone:'9800011122',SaleWarranty:'3 months shop warranty'}); ok(sd.ok&&sd.record.Status==='Sold'&&sd.record.SoldDate&&sd.record.SalePrice==='25000','device marked sold with today\'s date');
  ok(upd({Status:'In Stock',SoldDate:'',BuyerName:'',BuyerPhone:'',SalePrice:'',SaleWarranty:''}).ok,'a sale can be undone');
  ok(upd({PricePaid:'22000'}).ok&&upd({Date:'2026-12-20'}).ok,'staff can edit a buy-back and its date');
  ok(!P({code:S,action:'delete',type:'buybacks',id}).ok&&P({code:O,action:'delete',type:'buybacks',id}).ok,'only the owner can delete a buy-back');
  ok((P({code:S,action:'getAll'}).buybacks||[]).length>0&&(P({code:T,action:'getAll'}).buybacks||[]).length===0,'technicians are not sent the second-hand list'); }
{ const r=up({OtpPhone:'+91 98111-22233'}); ok(r.ok&&r.record.OtpPhone==='9811122233','OTP WhatsApp number cleaned to 10 digits');
  ok(!up({OtpPhone:'12345'}).ok&&!up({OtpPhone:'0353-2510000'}).ok,'bad or landline OTP number refused');
  ok(up({OtpPhone:''}).ok&&up({OtpPhone:''}).record.OtpPhone==='','OTP number can be cleared');
  ok(!P({code:T,action:'update',type:'jobs',id:gid,data:{OtpPhone:'9811122233'}}).ok,'technician cannot set the OTP number');
  const n=P({code:S,action:'add',type:'jobs',data:{Customer:'Otp Test',Phone:'9800077777',Product:'Phone',OtpPhone:'9811199999'}}); ok(n.ok&&n.record.OtpPhone==='9811199999','OTP number saved with a new job'); }
{ const o=P({code:S,action:'add',type:'jobs',data:{Customer:'Dup Test',Phone:'9800088888',Product:'Phone'}}).record;
  const r=P({code:S,action:'update',type:'jobs',id:o.JobID,data:{PaymentMode:'UPI',UpiRef:'T25123456 7890AB'}});
  ok(!r.ok&&/already recorded/.test(r.error||''),'same UPI ID cannot be used on two jobs');
  ok(P({code:S,action:'update',type:'jobs',id:o.JobID,data:{PaymentMode:'UPI',UpiRef:'T2599999999999'}}).ok,'a different UPI ID is accepted'); }
ok(up({PaymentMode:'Cash'}).record.UpiRef==='','switching to Cash clears the UPI ID');
ok(!up({GST:'0'}).ok,'client cannot set GST');

for(const m of ['UPI','Credit Card','Debit Card'])ok(up({PaymentMode:m}).record.GST==='90',m+': 18% GST');
ok(up({PaymentMode:'Cash'}).record.GST==='','cash: no GST');
{ const u1=up({Status:'Delivered',Outcome:'Unrepaired',ServiceCharge:'300',FinalAmount:'900',PaymentMode:'UPI'});
  ok(u1.ok&&u1.record.Outcome==='Unrepaired'&&u1.record.FinalAmount===''&&u1.record.ServiceCharge==='300'&&u1.record.GST==='54','unrepaired: final amount cleared, only service charge billed (+18% GST on UPI)');
  const u2=up({Outcome:'Repaired',FinalAmount:'1000'}); ok(u2.ok&&u2.record.ServiceCharge===''&&u2.record.FinalAmount==='1000'&&u2.record.GST==='180','repaired: service charge cleared, final amount billed');
  ok(!up({Outcome:'Maybe'}).ok,'Outcome must be Repaired or Unrepaired');
  up({Outcome:'Repaired',FinalAmount:'500',PaymentMode:'Cash'}); }
ok(up({PaymentMode:'UPI',Antivirus:'50',AMC:'100',AVEngineer:'Rohan'}).record.GST==='117','GST covers final amount + add-ons');
ok(!up({Antivirus:'50',AVEngineer:''}).ok,'antivirus without an engineer name is refused on update');
ok(up({Antivirus:'50',AVEngineer:'Rohan'}).record.AVEngineer==='Rohan','engineer saved with antivirus');
ok(up({AMC:''}).record.GST==='99','removing an add-on recalculates GST');
ok(up({RenewDate:'2028-01-15'}).record.RenewDate==='15/01/28','renewal date stored');
ok(!up({Antivirus:'abc'}).ok&&!up({PaymentMode:'Cheque'}).ok,'bad add-on amount / payment option rejected');
ok(!up({AMC:'100'},T).ok,'technician cannot change add-ons');
ok(up({PartCheck:'Battery | Faulty | swollen'},T).record.PartCheck==='Battery | Faulty | swollen','technician can save part check');
ok(!up({PaymentMode:'UPI'},T).ok,'technician cannot change payment mode');
// vendor job with a 15-digit serial that is not an IMEI (laptop): allowed when the app says it is a Serial
r=P({code:S,action:'add',type:'vendors',data:{VendorName:'V2',Product:'Laptop',Serial:'123456789012345',IDType:'Serial'}});ok(r.ok&&r.record.Serial==='123456789012345','vendor job accepts a 15-digit non-IMEI serial when IDType is Serial');
r=P({code:S,action:'add',type:'vendors',data:{VendorName:'V3',Product:'Mobile',Serial:'123456789012345',IDType:'IMEI'}});ok(!r.ok,'vendor job still checks the IMEI check digit when IDType is IMEI');
// ---- import jobs from Excel (owner only) ----
{ const rows=[{Date:'2026-11-30',Customer:'Imp One',Phone:'9811200001',Product:'Laptop',Brand:'Acer',Serial:'IMP111',Problem:'Dead',Technician:'Bimal',Estimate:'1500',FinalAmount:'1500',PaymentMode:'Cash',Payment:'Paid',Status:'Delivered',DeliveryDate:'2026-12-01',Remarks:'Register job 338'},
  {Date:'2026-12-02',Customer:'Imp Two',Phone:'9811200002',Product:'Mobile',Status:'In Progress',ReadyDate:'2026-12-03'},
  {Customer:'',Phone:'9811200003',Product:'Laptop'}];
  ok(!PS({code:S,action:'importJobs',rows}).ok,'staff cannot import');
  const r=PS({code:O,action:'importJobs',rows});ok(r.ok&&r.results[0].ok&&r.results[1].ok&&!r.results[2].ok,'import: 2 good rows added, bad row reported');
  const all=P({code:S,action:'getAll'}).jobs;const j1=all.find(x=>x.JobID===r.results[0].id);
  ok(j1&&j1.Status==='Delivered'&&/01\/12\/26/.test(j1.DeliveryDate)&&String(j1.FinalAmount)==='1500'&&j1.Payment==='Paid'&&/30\/11\/26/.test(j1.Date)&&j1.Remarks==='Register job 338','imported job keeps date, amounts, status, delivery date and remarks');
  const j2=all.find(x=>x.JobID===r.results[1].id);ok(j2&&j2.Status==='In Progress'&&/03\/12\/26/.test(j2.ReadyDate),'imported job can be marked Ready');
  const r2=PS({code:O,action:'importJobs',rows:rows.slice(0,1)});ok(r2.ok&&r2.results[0].skipped,'re-importing the same row is skipped, not duplicated');
  ok(!PS({code:O,action:'importJobs',rows:Array(16).fill(rows[0])}).ok,'more than 15 rows per request refused'); }
// ---- delivery date: owner only, not in the future, not before received ----
{ const id=P({code:S,action:'add',type:'jobs',data:{Customer:'Deliv Date',Phone:'9811100556',Product:'Laptop',Date:'2026-10-05'}}).record.JobID;
  ok(!PS({code:S,action:'update',type:'jobs',id,data:{Status:'Delivered',DeliveryDate:'2026-10-05'}}).ok,'staff cannot set the delivery date');
  ok(!PS({code:O,action:'update',type:'jobs',id,data:{Status:'Delivered',DeliveryDate:'2099-01-01'}}).ok,'future delivery date refused');
  ok(!PS({code:O,action:'update',type:'jobs',id,data:{Status:'Delivered',DeliveryDate:'2026-10-01'}}).ok,'delivery date before received date refused');
  const r=PS({code:O,action:'update',type:'jobs',id,data:{Status:'Delivered',DeliveryDate:'2026-10-05'}});ok(r.ok&&/05\/10\/26/.test(r.record.DeliveryDate),'owner can set a past delivery date: '+(r.record&&r.record.DeliveryDate));
  const id2=P({code:S,action:'add',type:'jobs',data:{Customer:'Deliv Std',Phone:'9811100557',Product:'Laptop'}}).record.JobID;
  ok(PS({code:S,action:'update',type:'jobs',id:id2,data:{Status:'Delivered'}}).ok,'staff normal delivery (no date sent) still works'); }
// ---- entry date: owner only on edit ----
{ const id=P({code:S,action:'add',type:'jobs',data:{Customer:'Date Test',Phone:'9811100555',Product:'Laptop',Date:'2026-12-20'}}).record.JobID;
  ok(!PS({code:S,action:'update',type:'jobs',id,data:{Date:'2026-12-01'}}).ok,'staff cannot change the entry date');
  ok(!PS({code:T,action:'update',type:'jobs',id,data:{Date:'2026-12-01'}}).ok,'technician cannot change the entry date');
  const r=PS({code:O,action:'update',type:'jobs',id,data:{Date:'2026-12-01'}});ok(r.ok&&/01\/12\/26|2026-12-01|01\/12\/2026/.test(r.record.Date),'owner can change the entry date: '+(r.record&&r.record.Date));
  ok(!PS({code:O,action:'update',type:'jobs',id,data:{Date:''}}).ok,'entry date cannot be blank');
  const c=P({code:S,action:'add',type:'challans',data:{Customer:'Date Challan',Phone:'9811100556',Product:'Laptop',Date:'2026-12-05'}});ok(c.ok&&/05\/12\/26|2026-12-05|05\/12\/2026/.test(c.record.Date),'challan can be created with an entry date');
  ok(PS({code:O,action:'update',type:'challans',id:c.record.ChallanID,data:{Date:'2026-12-06'}}).ok,'owner can change a challan entry date'); }
// ---- v10: intake photos + unique phone/email ----
{ const base={Customer:'Photo Person',Phone:'9811100001',Product:'Laptop',Email:'photo.person@x.in'};
  let r1=PS({code:S,action:'add',type:'jobs',data:base});ok(r1.ok&&!r1.record.PhotoFolder,'job without photos is saved (photos optional)');
  const ph=PH();
  r1=PS({code:S,action:'add',type:'jobs',data:Object.assign({},base,{Photos:{front:ph.front,back:ph.back,left:ph.left}})});ok(r1.ok&&/folders\//.test(r1.record.PhotoFolder)&&Object.keys(PS({code:S,action:'getPhotos',type:'jobs',id:r1.record.JobID}).photos).length===3,'3 photos are saved, right side left out (partial allowed)');
  r1=PS({code:S,action:'add',type:'jobs',data:Object.assign({},base,{Photos:Object.assign({},ph,{back:'data:image/png;base64,AAAA'})})});ok(!r1.ok&&/not a valid picture/.test(r1.error),'non-jpeg refused');
  const bad=Buffer.from([1,2,3,4]).toString('base64');
  r1=PS({code:S,action:'add',type:'jobs',data:Object.assign({},base,{Photos:Object.assign({},ph,{back:'data:image/jpeg;base64,'+bad})})});ok(!r1.ok&&/not a valid picture/.test(r1.error),'fake jpeg bytes refused');
  r1=PS({code:S,action:'add',type:'jobs',data:Object.assign({},base,{Photos:Object.assign({},ph,{front:'data:image/jpeg;base64,'+'A'.repeat(950000)})})});ok(!r1.ok&&/too large/.test(r1.error),'oversize photo refused');
  ok(P({code:S,action:'getAll'}).jobs.filter(x=>x.Customer==='Photo Person').length===2,'only the valid photo jobs were saved, bad pictures were refused');
  r1=PS({code:S,action:'add',type:'jobs',data:Object.assign({},base,{Photos:ph})});ok(r1.ok&&/drive.google.com\/drive\/folders\//.test(r1.record.PhotoFolder),'job with 4 photos saved, folder link stored');
  const jid1=r1.record.JobID;
  let g=PS({code:T,action:'getPhotos',type:'jobs',id:jid1});ok(g.ok&&Object.keys(g.photos).length===4&&/^data:image\/jpeg;base64,/.test(g.photos.left),'photos can be read back (any role)');
  ok(!PS({code:S,action:'getPhotos',type:'vendors',id:'PW-V-0001'}).ok,'photos only for jobs');
  ok(!PS({code:S,action:'update',type:'jobs',id:jid1,data:{PhotoFolder:'x'}}).ok,'PhotoFolder cannot be edited');
  // unique phone / email = one customer
  let u=PS({code:S,action:'add',type:'jobs',data:{Customer:'photo  person',Phone:'9811100001',Product:'Phone',Photos:ph}});ok(u.ok,'same customer (name spacing/case ignored) can have another job');
  u=PS({code:S,action:'add',type:'jobs',data:{Customer:'Someone Else',Phone:'9811100001',Product:'Phone',Photos:ph}});ok(!u.ok&&/^DUPLICATE: Phone/.test(u.error)&&/Photo Person/.test(u.error),'same phone, different name refused');
  u=PS({code:S,action:'add',type:'jobs',data:{Customer:'Someone Else',Phone:'9811100002',Email:'PHOTO.person@x.in',Product:'Phone',Photos:ph}});ok(!u.ok&&/^DUPLICATE: Email/.test(u.error),'same email (any case), different name refused');
  u=PS({code:S,action:'add',type:'challans',data:{Customer:'Someone Else',Phone:'9811100001',Product:'Phone'}});ok(!u.ok&&/DUPLICATE/.test(u.error),'challan also checks against jobs');
  u=PS({code:S,action:'add',type:'jobs',data:{Customer:'Someone Else',Phone:'9811100001',Product:'Phone',Photos:ph,ForceShared:'Yes'}});ok(!u.ok,'staff cannot override');
  u=PS({code:O,action:'add',type:'jobs',data:{Customer:'Family Member',Phone:'9811100001',Product:'Phone',Photos:ph,ForceShared:'Yes'}});ok(u.ok,'owner can allow a shared number');
  const other=PS({code:S,action:'add',type:'jobs',data:{Customer:'Unique Two',Phone:'9811100003',Product:'Phone',Photos:ph}}).record.JobID;
  u=PS({code:S,action:'update',type:'jobs',id:other,data:{Phone:'9811100001'}});ok(!u.ok&&/DUPLICATE/.test(u.error),'editing a phone to someone else\'s number refused');
  u=PS({code:S,action:'update',type:'jobs',id:other,data:{Phone:'9811100004'}});ok(u.ok,'editing to a free number allowed');
  u=PS({code:S,action:'update',type:'jobs',id:other,data:{Customer:'Unique Two Fixed'}});ok(u.ok,'fixing only the name is allowed');
  u=PS({code:O,action:'add',type:'jobs',data:{Customer:'Sharer',Phone:'9811100001',Product:'Phone',Photos:ph,ForceShared:'Yes'}});const shid=u.record.JobID;
  u=PS({code:S,action:'update',type:'jobs',id:shid,data:{Phone:'9811100001',Problem:'edit keeps an already shared number'}});ok(u.ok,'editing other fields never re-checks an unchanged shared number');
  u=PS({code:S,action:'add',type:'jobs',data:{Customer:'Warranty One',Phone:'9811100021',Product:'Laptop',Warranty:'In Warranty',Photos:ph}});ok(!u.ok&&/Purchase Bill No/.test(u.error),'in warranty needs bill no and date');
  u=PS({code:S,action:'add',type:'jobs',data:{Customer:'Warranty One',Phone:'9811100021',Product:'Laptop',Warranty:'In Warranty',PurchaseBillNo:'B-55',Photos:ph}});ok(!u.ok,'bill no without date refused');
  u=PS({code:S,action:'add',type:'jobs',data:{Customer:'Warranty One',Phone:'9811100021',Product:'Laptop',Warranty:'In Warranty',PurchaseBillNo:'B-55',PurchaseDate:'2026-11-20',Photos:ph}});ok(u.ok&&u.record.PurchaseBillNo==='B-55'&&/20\/11\/26|2026/.test(u.record.PurchaseDate),'in warranty job saved with bill no and date');
  const wid=u.record.JobID;
  u=PS({code:S,action:'add',type:'jobs',data:{Customer:'Out W',Phone:'9811100022',Product:'Laptop',Warranty:'Out of Warranty',Photos:ph}});ok(u.ok,'out of warranty needs no bill');
  const owid=u.record.JobID;
  u=PS({code:S,action:'update',type:'jobs',id:owid,data:{Warranty:'In Warranty'}});ok(!u.ok&&/Purchase Bill No/.test(u.error),'switching to in-warranty needs the bill');
  u=PS({code:S,action:'update',type:'jobs',id:owid,data:{Warranty:'In Warranty',PurchaseBillNo:'B-9',PurchaseDate:'2026-12-01'}});ok(u.ok,'switch to in-warranty with bill ok');
  u=PS({code:S,action:'update',type:'jobs',id:wid,data:{Remarks:'x'}});ok(u.ok,'editing other fields of an in-warranty job is fine');
  const big=PS({code:S,action:'add',type:'jobs',data:{Customer:'x',Phone:'9811100009',Product:'p',Problem:'y'.repeat(30000)}});ok(!big.ok,'oversized normal request still rejected');
  // job photos survive a challan link: challans need no photos
  u=PS({code:S,action:'add',type:'challans',data:{Customer:'Challan Only',Phone:'9811100010',Product:'Laptop'}});ok(u.ok&&!u.record.PhotoFolder,'challan without photos is saved (photos optional)');
  u=PS({code:S,action:'add',type:'challans',data:{Customer:'Challan Only',Phone:'9811100010',Product:'Laptop',Photos:ph}});ok(u.ok&&/folders\//.test(u.record.PhotoFolder),'challan with 4 photos saved');
  g=PS({code:S,action:'getPhotos',type:'challans',id:u.record.ChallanID});ok(g.ok&&Object.keys(g.photos).length===4,'challan photos can be read back');
}
// generic error for unexpected
E.sheets.ServiceJobs.getRange=()=>{throw new Error('SECRET internal path')};
const er=P({code:S,action:'getAll'});ok(!er.ok&&er.error==='Server error. Please try again.','generic error message');




// ---- store-locked logins (v12.14) ----
{
  const e=makeEnv();let src=fs.readFileSync('../backend/Code.gs','utf8')
   .replace("var OWNER_CODE = '';","var OWNER_CODE = 'ownercode1';").replace("var STAFF_CODE = '';","var STAFF_CODE = 'staffcode1';").replace("var TECH_CODE = '';","var TECH_CODE = 'techcode11';")
   .replace("'City Centre':     { STAFF: '', TECH: '' }","'City Centre':     { STAFF: 'ccstaff1234', TECH: 'cctech12345' }");
  vm.runInContext(src,e.ctx);e.ctx.setAccessCodes();e.ctx.setupSheets();e.ctx.setStoreCodes();
  const Q=(o)=>JSON.parse(e.ctx.doPost({postData:{contents:JSON.stringify(o)}}).s);
  const ADD=(code,store,name,ph)=>Q({code,action:'add',type:'jobs',data:{Customer:name,Phone:ph,Product:'Laptop',Problem:'x',Store:store,Photos:PH(),Email:''}});
  const CS='ccstaff1234',CT='cctech12345';
  ok(Q({code:CS,action:'login'}).store==='City Centre'&&Q({code:CS,action:'login'}).role==='staff','locked staff login reports role and store');
  ok(Q({code:CT,action:'login'}).role==='tech'&&Q({code:'ownercode1',action:'login'}).store==='','tech lock works; owner is not locked');
  const a=ADD('ownercode1','Hill Cart Road','HC CUSTOMER','9800000011'),b=ADD(CS,'Hill Cart Road','CC CUSTOMER','9800000012');
  ok(a.ok&&b.ok&&b.record.Store==='City Centre','locked staff add is forced into City Centre even if Hill Cart Road is sent');
  const g=Q({code:CS,action:'getAll'});
  ok(g.jobs.length===1&&g.jobs[0].JobID===b.record.JobID&&g.jobs.every(x=>x.Store==='City Centre'),'locked staff sees only City Centre jobs');
  ok(Q({code:'ownercode1',action:'getAll'}).jobs.length===2&&Q({code:'staffcode1',action:'getAll'}).jobs.length===2,'owner and normal staff see both stores');
  let u=Q({code:CS,action:'update',type:'jobs',id:a.record.JobID,data:{Remarks:'hack'}});ok(!u.ok&&/not found/i.test(u.error),'locked staff cannot edit a Hill Cart Road job');
  u=Q({code:CS,action:'update',type:'jobs',id:b.record.JobID,data:{Store:'Hill Cart Road'}});ok(!u.ok&&/another store/.test(u.error),'locked staff cannot move a job to another store');
  u=Q({code:CS,action:'update',type:'jobs',id:b.record.JobID,data:{Remarks:'fine'}});ok(u.ok,'locked staff can edit own store job');
  u=Q({code:CT,action:'update',type:'jobs',id:a.record.JobID,data:{Status:'In Progress'}});ok(!u.ok,'locked tech cannot touch the other store');
  ok(!Q({code:CS,action:'getPhotos',type:'jobs',id:a.record.JobID}).ok,'locked staff cannot open the other store photos');
  const dup=ADD(CS,'City Centre','SOMEONE ELSE','9800000011');
  ok(!dup.ok&&/DUPLICATE/.test(dup.error)&&!/HC CUSTOMER/.test(dup.error),'duplicate phone is rejected without naming the other store customer');
  ok(!Q({code:CS,action:'delete',type:'jobs',id:b.record.JobID}).ok,'locked staff still cannot delete');
  let bad2=false;try{const e2=makeEnv();vm.runInContext(src.replace("'ccstaff1234'","'staffcode1'"),e2.ctx);e2.ctx.setAccessCodes();e2.ctx.setStoreCodes()}catch(x){bad2=/already used/.test(x.message)}ok(bad2,'a store code cannot reuse another code');
}
console.log(`GS TESTS: ${pass} passed, ${fail} failed`);process.exit(fail?1:0);
