'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),android=fs.readFileSync(path.join(root,'android/app/src/main/assets/index.html'),'utf8'),web=fs.readFileSync(path.join(root,'index.html'),'utf8');
const tag='<style id="mushrifi-student-profile-hero-stage60">';
for(const [name,html] of [['Android',android],['Web',web]]){
 assert.equal((html.match(/id="mushrifi-student-profile-hero-stage60"/g)||[]).length,1,name+' Stage60 CSS exists once');
 const start=html.indexOf(tag),end=html.indexOf('</style>',start);assert.ok(start>=0&&end>start,name+' CSS closes');
 const css=html.slice(start+tag.length,end);
 for(const x of ['#reportOutput .student-profile-hub','#reportOutput .student-profile-hub-head h2','#reportOutput .student-profile-identity-grid','#reportOutput .student-profile-identity-grid>div>strong','#reportOutput .student-profile-actions::before','#reportOutput .student-profile-actions>[data-profile-action="whatsapp"]','#reportOutput .student-profile-kpis>.stat','@media(max-width:520px)','@media print'])assert.ok(css.includes(x),name+' component '+x);
 for(const c of ['#062d55','#087fc1','#10548a','#effaff','#ffe39a','#61efb1'])assert.ok(css.includes(c),name+' palette '+c);
}
for(const x of ['class="student-profile-hub panel"','class="student-profile-identity-grid"','id="studentProfileActions"','window.studentHistory=(id'])assert.ok(android.includes(x),'existing profile feature '+x);
assert.ok(android.includes('#reportOutput .student-profile-identity-grid{order:1!important;'),'identity rows come first');
assert.ok(android.includes('#reportOutput .student-profile-actions{order:2!important;'),'operations come second');
assert.ok(android.includes('#reportOutput .student-profile-hub-head{order:3!important;'),'gold student name plaque comes after operations');
const g=fs.readFileSync(path.join(root,'android/app/build.gradle'),'utf8');assert.match(g,/versionCode 82/);assert.match(g,/versionName '2\.6'/);
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');assert.match(sw,/mushrifi-cache-v38/);
console.log('PASS: Stage 60 cinematic student profile styles are present; record markup and handlers remain intact.');
