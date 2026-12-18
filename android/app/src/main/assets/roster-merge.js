(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./roster-import.js'));else root.MushrifiRosterMerge=factory(root.MushrifiRoster);})(typeof globalThis!=='undefined'?globalThis:this,function(roster){
'use strict';
const normalizeId=roster&&roster.normalizeIdentity?roster.normalizeIdentity:function(v){return String(v==null?'':v).normalize('NFKC').trim().toLocaleLowerCase('ar').replace(/[\\s.-]/g,'');};
const profileMap={first:'first',last:'last',schoolYear:'schoolYear',branch:'branch',sectionNumber:'sectionNumber',class:'class',attribute:'status',birthDate:'birthDate',guardian:'guardian',phone:'phone',gender:'gender',schoolingSystem:'schoolingSystem',birthPlace:'birthPlace',nationality:'nationality',address:'address',notes:'notes'};
function planMerge(existing,incoming){
 if(!Array.isArray(existing)||!Array.isArray(incoming))throw new Error('قائمة التلاميذ غير صالحة للمقارنة.');
 const byId=new Map(),conflicts=[],adds=[],updates=[],skipped=[];
 existing.forEach((student,index)=>{const id=normalizeId(student&&student.identityNumber);if(!id)return;if(!byId.has(id))byId.set(id,[]);byId.get(id).push({student,index});});
 const seen=new Set();
 incoming.forEach((row,index)=>{const id=normalizeId(row&&row.identityNumber);if(!id){conflicts.push({index,kind:'missingIdentity'});return;}if(seen.has(id)){conflicts.push({index,kind:'duplicateIncoming',identityNumber:row.identityNumber});return;}seen.add(id);
 const matches=byId.get(id)||[];if(matches.length>1){conflicts.push({index,kind:'duplicateExisting',identityNumber:row.identityNumber});return;}
 if(!matches.length){const profile={identityNumber:String(row.identityNumber).trim()};Object.keys(profileMap).forEach(source=>{const target=profileMap[source],value=row[source];if(value!==undefined&&value!==null&&String(value).trim()!=='')profile[target]=String(value).trim();});if(profile.sectionNumber)profile.class=profile.sectionNumber;adds.push({index,identityNumber:row.identityNumber,profile});return;}
 const current=matches[0].student,patch={};Object.keys(profileMap).forEach(source=>{const target=profileMap[source],value=row[source];if(value!==undefined&&value!==null&&String(value).trim()!=='')patch[target]=String(value).trim();});
 if(patch.sectionNumber)patch.class=patch.sectionNumber;
 updates.push({index,identityNumber:row.identityNumber,studentIndex:matches[0].index,internalId:current.id,patch});
 });
 return {adds,updates,conflicts,skipped,summary:{incoming:incoming.length,additions:adds.length,updates:updates.length,conflicts:conflicts.length,unchanged:skipped.length}};
}
function applyPlan(existing,plan){if(!Array.isArray(existing)||!plan||!Array.isArray(plan.adds)||!Array.isArray(plan.updates))throw new Error('خطة الاستيراد غير صالحة.');if(plan.conflicts&&plan.conflicts.length)throw new Error('يجب معالجة تعارضات أرقام التعريف قبل تطبيق الاستيراد.');const result=existing.map(x=>x);plan.updates.forEach(u=>{const current=result[u.studentIndex];if(!current||String(current.id)!==String(u.internalId))throw new Error('تغيرت قائمة التلاميذ منذ إعداد المعاينة؛ أعد المعاينة.');result[u.studentIndex]=Object.assign({},current,u.patch,{id:current.id});});const usedIds=new Set(result.map(x=>String(x&&x.id||'')));plan.adds.forEach(a=>{let base='roster_import_'+normalizeId(a.identityNumber),id=base,suffix=1;while(usedIds.has(id))id=base+'_'+suffix++;usedIds.add(id);result.push(Object.assign({id},a.profile));});return result;}
return {planMerge,applyPlan,profileMap};
});
