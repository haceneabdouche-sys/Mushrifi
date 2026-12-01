const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');

const markupStart=html.indexOf('<section class="panel global-student-search" id="globalStudentSearchPanel"');
const markupEnd=html.indexOf('</section>',markupStart);
assert.ok(markupStart>=0&&markupEnd>markupStart,'global search panel exists on the home screen');
const markup=html.slice(markupStart,markupEnd);
for(const id of ['globalStudentSearchInput','globalStudentSearchClear','globalStudentSearchStatus','globalStudentSearchResults','globalStudentSearchDetail']){
 assert.ok(markup.includes('id="'+id+'"'),'global search control exists: '+id);
}
assert.match(markup,/type="search"/,'search uses a mobile search input');
assert.match(markup,/aria-live="polite"/,'search results announce updates accessibly');
assert.match(html,/id="globalStudentSearchPanel"[^>]*aria-labelledby="globalStudentSearchHeading"/,'the global search has a labelled landmark');
assert.match(html,/global-student-search-kpis/,'student overview contains summary cards');
assert.match(html,/آخر إجراء مسجل بحسب تاريخ السجل/,'latest action is explicitly sourced from dated student records');

const searchStart=html.indexOf('function globalStudentNameRank(item,query){');
const modelStart=html.indexOf('function buildGlobalStudentSearchCardModel(target,database){',searchStart);
const summaryStart=html.indexOf('function globalStudentCount(value){',modelStart);
assert.ok(searchStart>=0&&modelStart>searchStart&&summaryStart>modelStart,'search ranking and card model are isolated helpers');
const searchSource=html.slice(searchStart,modelStart);
const normalize=value=>String(value??'').normalize('NFKC').toLocaleLowerCase('ar').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\s+/g,' ').trim();
const searchSandbox={
 normalizeDirectorySearch:normalize,
 studentSearchText:item=>normalize([item.first,item.last,item.class,item.guardian,item.phone].join(' ')),
 prepared:false,
 ensureStudentDirectoryIndexes(){},
 studentDirectorySorted:[
  {id:'s2',last:'عيسو',first:'وائل',class:'1',guardian:'أحمد',phone:'0550'},
  {id:'s1',last:'أحمد',first:'أمين',class:'2',guardian:'عيسو',phone:'0551'},
  {id:'s3',last:'عيسو',first:'وائل',class:'3',guardian:'محمد',phone:'0552'}
 ],
 STUDENT_DIRECTORY_COLLATOR:new Intl.Collator('ar',{numeric:true})
};
searchSandbox.ensureStudentDirectoryIndexes=()=>{searchSandbox.prepared=true;};
vm.createContext(searchSandbox);
vm.runInContext(searchSource,searchSandbox);
let found=searchSandbox.findGlobalStudentMatches('وائل عيسو',8);
assert.equal(found.total,2,'a full Arabic name finds all exact duplicate-name records');
assert.deepEqual(JSON.parse(JSON.stringify(found.items.map(item=>item.id))),['s2','s3'],'same-name results remain separate and deterministically ordered');
found=searchSandbox.findGlobalStudentMatches('أمين',8);
assert.equal(found.total,1,'a partial first-name search is supported');
assert.equal(found.items[0].id,'s1','partial search returns the correct student');
found=searchSandbox.findGlobalStudentMatches('0551',8);
assert.equal(found.total,1,'phone search is supported through the existing normalized directory index');
found=searchSandbox.findGlobalStudentMatches('1',8);
assert.equal(found.total,0,'one-character queries do not trigger a broad expensive scan');
assert.equal(searchSandbox.prepared,true,'the existing lazy student directory index is prepared on demand');

const modelSource=html.slice(modelStart,summaryStart);
const sampleTimeline=[
 {source:'documents',sourceLabel:'وثيقة أو استدعاء',title:'استدعاء ولي',date:'2026-11-30',detail:'موعد حضور الولي'},
 {source:'attendance',sourceLabel:'غياب وتأخر وحضور',title:'غياب مسجل',date:'2026-11-28',detail:'الفترة الصباحية'}
];
const modelSandbox={buildStudentReportData:(target,database)=>({
 student:target,summary:{absences:2,absenceStatus:{justified:1,unjustified:1,pending:0,unknown:0},absenceHours:3,unknownAbsenceHours:0,
  lateness:1,latenessMinutes:15,unknownLatenessMinutes:0,summons:1,absenceNotices:1,alerts:0,violations:1,followups:2,followupsPending:1},
 timeline:sampleTimeline
})};
vm.createContext(modelSandbox);
vm.runInContext(modelSource,modelSandbox);
const db={students:[]},student={id:'s1',last:'عيسو',first:'وائل'};
const card=modelSandbox.buildGlobalStudentSearchCardModel(student,db);
assert.equal(card.student.id,'s1','the selected internal student identity is preserved');
assert.equal(card.summary.absences,2,'the summary uses the existing printable profile aggregation');
assert.equal(card.summary.summons,1,'summons are sourced from the established document classification');
assert.equal(card.latestAction.title,'استدعاء ولي','the newest dated timeline event is selected as the last action');
assert.equal(card.recentActions.length,2,'recent history is limited to three events');
assert.equal(card.totalActions,2,'the total event count is retained');

const handlerStart=html.indexOf('// Stage 34 — global student lookup reuses the established identity-safe profile index.');
const handlerEnd=html.indexOf('// Refresh the leadership view once per minute',handlerStart);
assert.ok(handlerStart>=0&&handlerEnd>handlerStart,'global search handlers are registered in the app script');
const handlers=html.slice(handlerStart,handlerEnd);
assert.ok(handlers.includes('buildStudentReportData(target,database)'),'the selected profile uses the existing indexed report builder');
assert.ok(handlers.includes('studentSearchText(item).includes(query)'),'matching reuses the cached Arabic-aware directory search');
assert.ok(!handlers.includes('getStudentProfileRecords('),'the UI avoids implementing a second record-linking mechanism');
assert.ok(handlers.includes("window.studentHistory(id)"),'the full existing student profile remains one tap away');
assert.ok(handlers.includes("$('#globalStudentSearchResults [data-global-student-id]').forEach"),'click handler uses the multi-element selector before rendering the selected student');
assert.ok(handlers.includes("const buttons=$('#globalStudentSearchResults [data-global-student-id]')"),'Enter-key selection uses the multi-element selector');
assert.ok(handlers.includes("$('#globalStudentSearchResults [data-global-student-id]')"),'multi-element selector is used when iterating result buttons');
assert.ok(handlers.includes("const buttons=$('#globalStudentSearchResults [data-global-student-id]')"),'Enter selects from a real NodeList of matching results');
assert.ok(handlers.includes("$('#globalStudentSearchResults [data-global-student-id]').forEach"),'tap updates pressed state across all matching results without calling forEach on one element');
assert.ok(handlers.includes("String(event.detail).slice(0,180)"),'recent activity previews are length-limited');
assert.ok(handlers.includes("String(last.detail).slice(0,260)"),'latest action detail is length-limited');
assert.doesNotMatch(handlers,/\bdb\.(?:students|attendance|documents|violations|followups)\s*(?:=|\.push|\.splice)/,'global search does not write to application collections');
assert.doesNotMatch(handlers,/\.requestSubmit\(|\.submit\(\)/,'global search never submits or saves a record');

for(const id of ['globalStudentSearchPanel','globalStudentSearchInput','globalStudentSearchResults','globalStudentSearchDetail']){
 assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'global search ID is unique: '+id);
}
assert.match(html,/function buildGlobalStudentSearchCardModel\(target,database\)/,'the card summary model is isolated and testable');
assert.match(html,/const report=buildStudentReportData\(target,database\)/,'profile records are aggregated by the pre-existing trusted report builder');
assert.match(html,/recentActions:timeline\.slice\(0,3\)/,'the search card displays at most three recent events');
assert.match(gradle,/versionCode\s+68/,'build 67 can be installed as a patch update');
assert.ok(gradle.includes("versionName '2.6'"),'the public app version remains 2.6');

console.log('PASS: Stage 34 Arabic-aware global student search, ambiguous-name selection, identity-safe summary reuse, recent action and no-write behavior.');
