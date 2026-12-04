'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const android=fs.readFileSync(path.join(root,'android/app/src/main/assets/index.html'),'utf8');
const web=fs.readFileSync(path.join(root,'index.html'),'utf8');
const tag='<style id="mushrifi-student-directory-blue-stage59">';
for(const [name,html] of [['Android',android],['Web',web]]){
 assert.equal((html.match(/id="mushrifi-student-directory-blue-stage59"/g)||[]).length,1,name+' Stage59 style exists once');
 const start=html.indexOf(tag),end=html.indexOf('</style>',start);
 assert.ok(start>=0&&end>start,name+' Stage59 style closes');
 const css=html.slice(start+tag.length,end);
 for(const selector of [
  '#students .students-list-panel',
  '#students .students-table tbody tr:nth-child(even)',
  '#students .students-table .student-value',
  '#students .students-table .student-primary-cell .student-name-value',
  '#students .students-table .student-actions .studentAction',
  '#students .students-table .student-actions .btn.primary',
  '@media(max-width:700px)','@media print'
 ]) assert.ok(css.includes(selector),name+' selector: '+selector);
 for(const color of ['#0b3d69','#105080','#087fc1','#63eaff','#b9def1'])assert.ok(css.includes(color),name+' sapphire color '+color);
}
assert.ok(android.includes('function renderStudentDirectory'),'Android student directory renderer remains present');
assert.ok(android.includes('window.studentHistory='),'Android individual profile handler remains present');
assert.ok(android.includes('data-open-student-profile'),'student profile entry point remains present');
const gradle=fs.readFileSync(path.join(root,'android/app/build.gradle'),'utf8');
assert.match(gradle,/versionCode 82/);
assert.match(gradle,/versionName '2\.6'/);
console.log('PASS: Stage 59 overrides legacy student-directory selectors on Android and Web.');
