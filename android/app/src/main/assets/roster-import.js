(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.MushrifiRoster=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const fields={
 identityNumber:['رقم التعريف','رقم التعريف الوطني','matricule','identifiant'],
 last:['اللقب','الاسم العائلي','nom','lastname','surname'],
 first:['الاسم','الاسم الشخصي','prenom','firstname','givenname'],
 gender:['الجنس','sexe','gender'],
 schoolYear:['السنة الدراسية','السنة','المستوى','annee','schoolyear'],
 branch:['الشعبة','filiere','branch'],
 section:['القسم','الفوج','classe','class','section'],
 schoolingSystem:['نظام التمدرس','النظام','regime','schoolingsystem'],
 birthDate:['تاريخ الميلاد','تاريخ الازدياد','datenaissance','birthdate'],
 birthPlace:['مكان الميلاد','مكان الازدياد','lieunaissance','birthplace'],
 nationality:['الجنسية','nationalite','nationality'],
 address:['العنوان','adresse','address'],
 guardian:['اسم الولي','الولي','parent','guardian'],
 phone:['رقم هاتف الولي','هاتف الولي','telephone','phone'],
 status:['الحالة','statut','status'],
 notes:['ملاحظات','observation','notes']
};
function norm(v){return String(v==null?'':v).normalize('NFKC').replace(/[\u0640\u064B-\u065F\u0670]/g,'').replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/\s+/g,' ').trim().toLocaleLowerCase('ar');}
function normId(v){return norm(v).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[\s.-]/g,'');}
function normalizeBirthDate(value){const v=String(value==null?'':value).trim();if(!v)return '';if(/^\\d{4}-\\d{2}-\\d{2}$/.test(v))return v;const m=v.match(/^(\\d{1,2})[\\/.-](\\d{1,2})[\\/.-](\\d{4})$/);if(!m)return v;const day=Number(m[1]),month=Number(m[2]),year=Number(m[3]);const d=new Date(Date.UTC(year,month-1,day));if(d.getUTCFullYear()!==year||d.getUTCMonth()!==month-1||d.getUTCDate()!==day)return v;return String(year).padStart(4,'0')+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');}\nfunction parseRows(rows){
 if(!Array.isArray(rows)||rows.length<2)throw new Error('ورقة العمل لا تحتوي على صف عناوين وسجل واحد على الأقل.');
 if(!Array.isArray(rows[0])||rows[0].every(v=>norm(v)===''))throw new Error('صف عناوين الأعمدة غير صالح أو فارغ.');
 const headers=rows[0].map(norm),map={};
 for(const key of Object.keys(fields)){map[key]=headers.findIndex(h=>fields[key].some(a=>h===norm(a)));}
 const required=['identityNumber','last','first','schoolYear','branch','section'];
 const missing=required.filter(k=>map[k]<0);
 if(missing.length)throw new Error('أعمدة إلزامية مفقودة: '+missing.map(k=>fields[k][0]).join('، '));
 const seen=new Set(),records=[],issues=[],classes=new Map();let blank=0;
 rows.slice(1).forEach((cells,index)=>{
  if(!Array.isArray(cells)||cells.every(v=>String(v==null?'':v).trim()==='')){blank++;return;}
  const rec={};Object.keys(map).forEach(k=>rec[k]=map[k]<0?'':String(cells[map[k]]==null?'':cells[map[k]]).trim());
  rec.sectionNumber=rec.section;rec.class=rec.section;rec.birthDate=normalizeBirthDate(rec.birthDate);
  const row=index+2, id=normId(rec.identityNumber);
  const absent=['identityNumber','last','first','schoolYear','branch','section'].filter(k=>!rec[k]);
  if(absent.length){issues.push({row,kind:'missing',fields:absent});return;}
  if(seen.has(id)){issues.push({row,kind:'duplicate',identityNumber:rec.identityNumber});return;}seen.add(id);
  const classKey=[norm(rec.schoolYear),norm(rec.branch),norm(rec.section)].join('|');
  if(!classes.has(classKey))classes.set(classKey,{key:classKey,schoolYear:rec.schoolYear,branch:rec.branch,section:rec.section,label:rec.schoolYear+' — '+rec.branch+' '+rec.section});
  records.push(rec);
 });
 return {records,classes:Array.from(classes.values()),issues,blankRows:blank,totalRows:rows.length-1,validRows:records.length,headers:map};
}
function readWorkbook(XLSX,workbook,sheetName){
 if(!XLSX||!XLSX.utils||!workbook||!Array.isArray(workbook.SheetNames))throw new Error('تعذر قراءة بنية ملف Excel.');
 let name=sheetName;
 if(!name){const exact=workbook.SheetNames.find(n=>norm(n)==norm('قائمة التلاميذ'));if(exact)name=exact;else if(workbook.SheetNames.length===1)name=workbook.SheetNames[0];else throw new Error('اختر ورقة قائمة التلاميذ من الملف.');}
 if(!workbook.Sheets||!workbook.Sheets[name])throw new Error('ورقة العمل المحددة غير موجودة.');
 const rows=XLSX.utils.sheet_to_json(workbook.Sheets[name],{header:1,raw:false,defval:''});
 return Object.assign({sheetName:name},parseRows(rows));
}
return {normalizeHeader:norm,normalizeIdentity:normId,normalizeBirthDate,parseRows,readWorkbook,fieldAliases:fields};
});
