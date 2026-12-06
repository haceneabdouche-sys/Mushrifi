const assert=require('node:assert/strict');
const fs=require('node:fs');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
assert.ok(html.includes('id="csvImportPreview"'),'CSV import preview container must exist');
assert.ok(html.includes('id="csvImportStatus"'),'CSV import status must explain that selecting a file does not alter data');

const handlerStart=html.indexOf("$('#csvImport').onchange=async e=>{");
const handlerEnd=html.indexOf('\n\n\nlet pendingGuardianAddressImport=null;',handlerStart);
assert.ok(handlerStart>=0&&handlerEnd>handlerStart,'CSV import handler must exist and be delimited');
const handler=html.slice(handlerStart,handlerEnd);
assert.ok(handler.includes('const plannedDb=JSON.parse(JSON.stringify(db))'),'import must stage its result in a separate planned database');
assert.ok(handler.includes('db=originalDb;'),'live database must be restored before displaying the preview');
assert.ok(handler.includes('pendingStudentCsvImport={database:plannedDb'),'preview must retain the staged result without persisting it');
assert.ok(!/\bsave\s*\(/.test(handler),'CSV parsing and preview must not save or commit the import');
assert.ok(handler.includes('sourceSections[sectionLabel]'),'preview must count incoming students by section');
assert.ok(handler.includes('duplicates++')&&handler.includes('conflicts++')&&handler.includes('invalid++'),'preview must classify duplicates, ambiguous matches and incomplete records');

const commitStart=html.indexOf('function applyStudentCsvImport(){');
const commitEnd=html.indexOf("\n$('#csvImport').onchange=",commitStart);
assert.ok(commitStart>=0&&commitEnd>commitStart,'a separate explicit commit action must exist');
const commit=html.slice(commitStart,commitEnd);
const backupAt=commit.indexOf("saveUndoSnapshot('قبل استيراد قائمة التلاميذ')");
const swapAt=commit.indexOf('db=pending.database');
const saveAt=commit.indexOf('if(!save())');
assert.ok(backupAt>=0&&swapAt>backupAt&&saveAt>swapAt,'a local undo snapshot must be confirmed before the staged database can be saved');
assert.ok(commit.includes('db=previousDb;'),'a failed save must restore the previous in-memory database');
assert.ok(commit.includes('clearStoredRecoverySnapshot()'),'a failed commit must clear the unused undo snapshot');
assert.ok(commit.includes('preserveUndoOnNextSave=false'),'a failed commit must reset the undo-preservation flag');

assert.match(html,/function isCompatibleImportIdentity\(existingValue,incomingValue\)/,'student identity safety guard must remain');
assert.match(html,/return identityCompatible&&nameMatch&&sectionMatch&&yearMatch&&branchMatch/,'safe fallback matching by name, section, year and branch must remain intact');

console.log('PASS: CSV import now previews all counts and section distribution, keeps data unchanged until confirmation, and saves an undo snapshot before commit.');

const vm=require('node:vm');
const clone=value=>JSON.parse(JSON.stringify(value));
const csvHelpers=html.slice(html.indexOf('function parseCSV('),html.indexOf('function normalizeStudentIdentityNumber('));
const identityHelper=html.split('\n').find(line=>line.startsWith('function isCompatibleImportIdentity('));
const fixture=()=>{
  const students=Array.from({length:152},(_,i)=>({id:'student-'+i,identityNumber:String(100+i),last:'Fixture',first:'Test '+i,class:'1'}));
  return {students,attendance:[],documents:[{id:'document-1',student:'student-0'}],violations:[],followups:[],settings:{}};
};
async function runPreviewTests(){
  const alerts=[], writes=[], undo=[];
  const elements={'#csvImport':{}};
  const context={db:fixture(),pendingStudentCsvImport:null,licenseReadOnly:false,preserveUndoOnNextSave:false,
    window:{crypto:{randomUUID:()=> 'synthetic-new-id'}},
    $:selector=>elements[selector]||null,
    FileReader:class {readAsText(file){this.result=file.text;this.onload();}},
    makeStudentImportId:()=> 'synthetic-new-id',
    clearStudentCsvImportPreview(){context.pendingStudentCsvImport=null;},
    renderStudentCsvImportPreview(){},
    saveUndoSnapshot(){undo.push(clone(context.db));return true;},
    save(){writes.push(clone(context.db));return context.canSave!==false;},
    clearStoredRecoverySnapshot(){undo.pop();},refreshUndoPanel(){},render(){},
    alert(message){alerts.push(message);}
  };
  vm.createContext(context);
  vm.runInContext([csvHelpers,identityHelper,commit,handler].join('\n'),context);
  const chooseFile=()=>elements['#csvImport'].onchange({target:{files:[{
    name:'synthetic.csv',text:'matricule,nom,prenom,classe\n999,Fixture,New Student,1'
  }]}});
  const apply=()=>vm.runInContext('applyStudentCsvImport()',context);

  const before=context.db;
  await chooseFile();
  assert.strictEqual(context.db,before,'preview must leave live object in place');
  assert.equal(context.db.students.length,152);
  assert.equal(context.pendingStudentCsvImport.database.students.length,153);
  context.db.students[0].phone='updated-synthetic';
  context.db.attendance.push({id:'absence-1',student:'student-0'});
  const edited=clone(context.db);
  apply();
  assert.deepEqual(context.db,edited,'stale preview must not overwrite edits or linked records');
  assert.equal(context.pendingStudentCsvImport,null);
  assert.equal(writes.length,0);
  assert.equal(undo.length,0);
  assert.match(alerts.at(-1),/تغيّرت البيانات/);

  await chooseFile();
  context.licenseReadOnly=true;
  apply();
  assert.equal(writes.length,0,'read-only mode must still prevent writes');
  context.licenseReadOnly=false;
  context.canSave=false;
  apply();
  assert.deepEqual(context.db,edited,'failed save must preserve every current record');
  assert.equal(undo.length,0);

  context.canSave=true;
  await chooseFile();
  apply();
  assert.equal(context.db.students.length,153);
  assert.equal(context.db.students[0].phone,'updated-synthetic');
  assert.deepEqual(clone(context.db.attendance),edited.attendance);
  assert.deepEqual(clone(context.db.documents),edited.documents);
  assert.deepEqual(undo[0],edited,'undo point must contain the latest records');
  assert.equal(writes.length,2,'only two fresh, authorized saves were attempted');
  console.log('PASS: stale CSV is rejected with 152 synthetic pupils; re-preview succeeds and preserves linked records.');
}
runPreviewTests().catch(error=>{console.error(error);process.exitCode=1;});
