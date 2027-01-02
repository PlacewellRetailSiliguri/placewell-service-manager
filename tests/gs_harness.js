const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
function makeEnv(){
  const sheets={};
  class Range{constructor(sh,r,c,nr,nc){this.sh=sh;this.r=r;this.c=c;this.nr=nr;this.nc=nc}
    getValues(){return this.sh.read(this.r,this.c,this.nr,this.nc)}
    getDisplayValues(){return this.sh.read(this.r,this.c,this.nr,this.nc).map(x=>x.map(String))}
    setValues(v){v.forEach((row,i)=>row.forEach((val,j)=>this.sh.write(this.r+i,this.c+j,val)));return this}
    setValue(v){this.sh.write(this.r,this.c,v);return this}
    setNumberFormat(){return this} setBackground(){return this} setFontColor(){return this} setFontWeight(){return this} setDataValidation(){return this}}
  class Sheet{constructor(n){this.name=n;this.d=[];this.maxR=1000;this.maxC=26}
    read(r,c,nr,nc){const o=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++){const v=(this.d[r-1+i]||[])[c-1+j];row.push(v===undefined?'':v)}o.push(row)}return o}
    write(r,c,v){while(this.d.length<r)this.d.push([]);this.d[r-1][c-1]=v}
    getLastRow(){let l=0;this.d.forEach((r,i)=>{if(r.some(x=>x!==undefined&&x!==''))l=i+1});return l}
    getMaxRows(){return this.maxR} getMaxColumns(){return this.maxC}
    getRange(r,c,nr,nc){return new Range(this,r,c,nr||1,nc||1)}
    insertRowsAfter(){this.maxR+=100} insertColumnsAfter(){} setFrozenRows(){} autoResizeColumns(){}
    deleteRow(r){this.d.splice(r-1,1)} deleteRows(r,n){this.d.splice(r-1,n)} appendRow(a){this.d.push(a)}}
  const ss={getSheetByName:n=>sheets[n]||null,insertSheet:n=>sheets[n]=new Sheet(n),getSheets:()=>Object.values(sheets),deleteSheet:s=>delete sheets[s.name]};
  const props={};
  const ctx={console,Logger:{log(){}},
    SpreadsheetApp:{getActiveSpreadsheet:()=>{if(!ss.getName){ss.getName=()=>'Placewell Test Sheet';ss.getUrl=()=>'https://docs.google.com/spreadsheets/d/test/edit';ss.getId=()=>'test'}return ss},newDataValidation:()=>({requireValueInList(){return this},setAllowInvalid(){return this},build(){return{}}})},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]===undefined?null:props[k],setProperty:(k,v)=>{props[k]=v},deleteProperty:k=>{delete props[k]}})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    Utilities:{sleep(ms){ctx.__slept=(ctx.__slept||0)+ms},getUuid:()=>crypto.randomUUID(),
      computeDigest:(a,s)=>Array.from(crypto.createHash('sha256').update(s).digest()).map(b=>b>127?b-256:b),
      DigestAlgorithm:{SHA_256:1},
      base64Decode:t=>Array.from(Buffer.from(t,'base64')).map(b=>b>127?b-256:b),
      base64Encode:b=>Buffer.from(b.map(x=>x&255)).toString('base64'),
      newBlob:(bytes,type,name)=>({bytes,type,name,getBytes:()=>bytes}),
      formatDate:(d,tz,f)=>{const p=n=>('0'+n).slice(-2);return f.startsWith('dd')?p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+String(d.getFullYear()).slice(-2):d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds())}},
    DriveApp:(()=>{const mkF=(n,p)=>{const f={n,p,folders:[],files:[],id:'F'+Math.random().toString(36).slice(2,9)};drv.all[f.id]=f;
        f.getUrl=()=>'https://drive.google.com/drive/folders/'+f.id;
        f.getFoldersByName=x=>{const m=f.folders.filter(y=>y.n===x);let i=0;return{hasNext:()=>i<m.length,next:()=>m[i++]}};
        f.createFolder=x=>{const c=mkF(x,f);f.folders.push(c);return c};
        f.createFile=bl=>{f.files.push(bl);return bl};
        f.getFilesByName=x=>{const m=f.files.filter(y=>y.name===x).map(y=>Object.assign({},y,{getBlob:()=>y}));let i=0;return{hasNext:()=>i<m.length,next:()=>m[i++]}};return f};
      const drv={all:{},root:null};drv.root=mkF('root',null);
      return{getFileById:()=>({getParents:()=>{let d=false;return{hasNext:()=>!d,next:()=>{d=true;return drv.root}}}}),getRootFolder:()=>drv.root,getFolderById:id=>drv.all[id]}})(),
    ContentService:{createTextOutput:s=>({s,setMimeType(){return this}}),MimeType:{JSON:1}}};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync('../backend/Code.gs','utf8'),ctx);
  return {ctx,sheets,props};
}
module.exports=makeEnv;
