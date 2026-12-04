'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const androidHtml=fs.readFileSync(path.join(root,'android/app/src/main/assets/index.html'),'utf8');
const webHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const gradle=fs.readFileSync(path.join(root,'android/app/build.gradle'),'utf8');
const native=fs.readFileSync(path.join(root,'android/app/src/main/java/dz/mushrifi/app/MainActivity.java'),'utf8');
const tag='<style id="mushrifi-blue-neon-stage58">';
for(const [name,html] of [['Android',androidHtml],['Web',webHtml]]){
 assert.equal((html.match(/id="mushrifi-blue-neon-stage58"/g)||[]).length,1,name+' Stage58 layer unique');
 const start=html.indexOf(tag),end=html.indexOf('</style>',start);assert.ok(start>=0&&end>start,name+' stylesheet closes');
 const css=html.slice(start+tag.length,end);
 for(const token of ['body::before','header::after','.page .home-eyebrow::after','.page :is(.panel,.stat,.tile','.page input:focus','.page .btn.primary','#nav>button.active','.page .students-table tbody tr','.page .student-profile-hub','@media(max-width:700px)','@media print'])assert.ok(css.includes(token),name+' feature '+token);
 assert.match(css,/--bg:#031020/);assert.match(css,/content:"SAPPHIRE • 2\.6"/);assert.match(css,/color:#f2f9ff!important/);assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 let d=0;for(const ch of css){if(ch==='{')d++;if(ch==='}')d--;assert.ok(d>=0,name+' CSS brace order')}assert.equal(d,0,name+' CSS braces balanced');
 assert.ok(html.includes('<meta name="theme-color" content="#031329">'),name+' theme-color');
}
assert.equal(manifest.background_color,'#031020');assert.equal(manifest.theme_color,'#031329');assert.match(sw,/mushrifi-cache-v38/);
assert.match(gradle,/versionCode 82/);assert.match(gradle,/versionName '2\.6'/);
assert.match(native,/web\.loadUrl\("file:\/\/\/android_asset\/index\.html"\)/);
for(const hook of ['function renderStudentDirectory','window.studentHistory','localDb.read()','localDb.write('])assert.ok(androidHtml.includes(hook)||native.includes(hook),'core hook '+hook);
console.log('PASS: Stage 58 blue-neon visual refresh is present in Android and web builds.');
