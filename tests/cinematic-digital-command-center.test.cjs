const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const id='mushrifi-cinematic-digital-command-center';
const start=html.indexOf('<style id="'+id+'">');
const end=html.indexOf('</style>',start);
assert.ok(start>=0&&end>start,'cinematic command-center theme is present and closed');
assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'cinematic theme is included once');
const css=html.slice(start,end);
for(const token of ['--hud-cyan:#63e6ff','color:#172b3a;','body::after{','#home .home-heading.panel::before','MUSHRIFI  /  DIGITAL SCHOOL COMMAND','#voiceAssistant .voice-mic-button::before','#home .home-leadership-pulse::after','@keyframes mushrifi-hud-scan','@media(max-width:700px)','@media(prefers-reduced-motion:reduce)']){
 assert.ok(css.includes(token),'cinematic visual feature exists: '+token);
}
assert.match(html,/animation:mushrifi-credit-spin 10s linear infinite!important/,'original signature rotation is preserved');
assert.ok(html.includes('<animateMotion')&&html.includes('mushrifi-signature-upper'),'moving signature star paths are preserved');
for(const key of ['nav','home','globalStudentSearchPanel','globalStudentSearchInput','voiceAssistant','startVoiceBtn','voiceStatus','voiceTranscript','voiceConfirm','pageBackButton']){
 assert.equal((html.match(new RegExp('id="'+key+'"','g'))||[]).length,1,'existing interaction binding remains unique: '+key);
}
for(const destination of ['students','attendance','documents','more']){
 assert.ok(html.includes('data-page="'+destination+'"'),'main navigation destination remains intact: '+destination);
}
console.log('PASS: cinematic dashboard theme, responsive motion, original signature stars and core interaction hooks.');
