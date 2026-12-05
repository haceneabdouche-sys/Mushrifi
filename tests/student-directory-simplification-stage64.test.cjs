'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const stage63=html.indexOf('<style id="mushrifi-android-performance-stage63">');
const stage64=html.indexOf('<style id="mushrifi-simple-workspace-stage64">');
const stage64End=html.indexOf('</style>',stage64);
assert.ok(stage63>=0&&stage64>stage63&&stage64End>stage64,'Stage 64 loads after the existing Sapphire performance guard');
assert.ok(stage64End<html.indexOf('</head>'),'Stage 64 styles load in the document head');
const css=html.slice(stage64,stage64End);
for(const selector of [
  '#students .student-directory-card',
  '#students .student-directory-name',
  '#students .student-directory-academic',
  '#students .student-directory-open',
  '#students .student-directory-disclosure',
  '#students .student-directory-detail-grid',
  '#students .student-directory-operation-tools',
  '#nav-author-engraving{display:none!important}',
  'body{padding-bottom:calc(76px + env(safe-area-inset-bottom,0px))!important}'
]) assert.ok(css.includes(selector),'Stage 64 component rule '+selector);

const scriptStart=html.indexOf('<script');
const scriptOpenEnd=html.indexOf('>',scriptStart);
const scriptEnd=html.indexOf('</script>',scriptOpenEnd);
assert.ok(scriptStart>=0&&scriptOpenEnd>scriptStart&&scriptEnd>scriptOpenEnd,'main inline application script exists');
const js=html.slice(scriptOpenEnd+1,scriptEnd);
const rendererStart=js.indexOf('function renderStudentDirectory(){');
const rendererEnd=js.indexOf('\nwindow.openTaskPage=',rendererStart);
assert.ok(rendererStart>=0&&rendererEnd>rendererStart,'student directory renderer remains independently testable');
const renderer=js.slice(rendererStart,rendererEnd);
assert.match(renderer,/student-directory-card/);
assert.match(renderer,/<details class="student-directory-disclosure">/);
assert.match(renderer,/<details class="student-directory-disclosure student-directory-operations">/);
assert.match(renderer,/data-open-student-profile=/);
assert.match(renderer,/data-student-edit=/);
assert.match(renderer,/data-student-delete=/);
assert.match(renderer,/class="studentAction"/);
assert.doesNotMatch(renderer,/<details[^>]*\sopen(?:\s|=|>)/,'sensitive details remain collapsed until requested');
assert.doesNotMatch(renderer,/onclick=|onchange=/,'actions use delegated listeners instead of inline handlers');
assert.doesNotMatch(renderer,/localStorage|DBKEY|\bsave\s*\(|db\.students\s*=/,'directory rendering does not write to storage or mutate student data');

const listeners={};
const studentRows={
  innerHTML:'',
  dataset:{},
  addEventListener(type,callback){(listeners[type] ||= []).push(callback);},
  contains(){return true;}
};
const pagination={innerHTML:'',querySelectorAll(){return [];}};
const elements={
  '#studentSearch':{value:''},
  '#studentCount':{textContent:''},
  '#studentsRows':studentRows,
  '#studentsPagination':pagination
};
const calls=[];
const sample={
  id:'student-64',last:'عيسو',first:'وائل',attribute:'نصف داخلي',
  birthDate:'2011-11-24',guardian:'رشيد',phone:'0775671775',class:'1'
};
const sandbox={
  db:{students:[sample]},
  studentDirectorySorted:[sample],
  studentDirectoryPage:0,
  STUDENT_DIRECTORY_PAGE_SIZE:30,
  ensureStudentDirectoryIndexes(){},
  normalizeDirectorySearch:value=>String(value||'').trim().toLowerCase(),
  studentSearchText:()=> 'وائل عيسو 1 نصف داخلي رشيد 0775671775',
  studentAcademicParts:()=>({schoolYear:'أولى',branch:'ج م ع ت',sectionNumber:'1'}),
  shortBranch:value=>String(value||''),
  esc:value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'),
  $(selector){return elements[selector]||null;},
  document:{querySelector(){return null;}},
  window:{studentHistory:id=>calls.push(['profile',id])},
  editStudent:id=>calls.push(['edit',id]),
  delStudent:id=>calls.push(['delete',id]),
  studentAction:(select,id)=>calls.push(['action',id,select.value]),
  console
};
vm.createContext(sandbox);
vm.runInContext(renderer,sandbox);
vm.runInContext('renderStudentDirectory()',sandbox);
assert.ok(studentRows.innerHTML.includes('عيسو وائل'),'student name remains visible');
assert.ok(studentRows.innerHTML.includes('رشيد')&&studentRows.innerHTML.includes('0775671775'),'guardian and phone remain available in details');
assert.ok(studentRows.innerHTML.includes('ج م ع ت')&&studentRows.innerHTML.includes('القسم 1'),'academic identity remains visible');
assert.equal((studentRows.innerHTML.match(/<details/g)||[]).length,2,'each card has separate details and action disclosures');
assert.ok(!studentRows.innerHTML.includes('onclick='),'rendered cards contain no inline click handler');

function dispatchClick(selector,dataset){
  const node={dataset};
  listeners.click[0]({target:{closest:query=>query===selector?node:null}});
}
dispatchClick('[data-open-student-profile]',{openStudentProfile:'student-64'});
dispatchClick('[data-student-edit]',{studentEdit:'student-64'});
dispatchClick('[data-student-delete]',{studentDelete:'student-64'});
const select={dataset:{studentId:'student-64'},value:'absence'};
listeners.change[0]({target:{closest:query=>query==='select.studentAction'?select:null}});
assert.deepEqual(calls,[
  ['profile','student-64'],['edit','student-64'],['delete','student-64'],['action','student-64','absence']
],'profile, edit, delete and selected actions remain connected to their original handlers');

assert.ok(html.includes('id="nav-author-engraving"'),'creator identity remains in the navigation markup for non-mobile layouts');
assert.ok(html.includes('data-open-student-profile'),'profile routing remains available');
assert.ok(js.includes('AndroidBridge.saveDatabase(json)'),'native database bridge remains present');
assert.ok(js.includes('preserveUndoOnNextSave'),'undo/recovery save protection remains present');

console.log('PASS: Stage 64 compact student cards, progressive disclosure, safe action routing and one-row mobile navigation.');

// CI re-run marker after correcting the renderer VM fixture.
// Stacked CI verification marker; no application behavior changes.
// Final release-candidate CI trigger for the Stage 64 UX pass.
// Fresh PR-open event to validate the corrected Stage 64 contract.
// Synchronize final validation after name-order fixture correction.
