const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const renderStart=html.indexOf('window.studentHistory=(id,focusFollowupId)=>{');
const renderEnd=html.indexOf('window.closeMushrifiPrintPreview',renderStart);
assert.ok(renderStart>=0&&renderEnd>renderStart,'the actual individual student profile renderer exists');
const profile=html.slice(renderStart,renderEnd);

const targets=[
 ['studentProfileAbsences','الغيابات'],
 ['studentProfileLateness','التأخرات'],
 ['studentProfileViolations','المخالفات'],
 ['studentProfileDocuments','الوثائق'],
 ['studentProfileFollowups','متابعات قيد العمل']
];
assert.ok(profile.includes('id="studentProfileKpis"'),'the five KPI cards are grouped in a dedicated interactive area');
for(const [target,label] of targets){
 const marker='data-profile-target="'+target+'"';
 assert.ok(profile.includes(marker),'the actual student profile KPI points to the correct section: '+label);
 assert.ok(profile.includes('aria-label="عرض تفاصيل '+label+'"') ||
  (target==='studentProfileDocuments'&&profile.includes('aria-label="عرض تفاصيل الوثائق والاستدعاءات"')),
  'the actual student profile KPI has an accessible label: '+label);
 assert.ok(profile.includes('id="'+target+'"'),
  'the destination panel exists in the same student profile: '+target);
}
assert.ok(profile.includes('id="studentProfileNav"'),'the existing in-profile navigation remains the single navigation mechanism');

const handlerStart=profile.indexOf("const profileKpis=$('#studentProfileKpis');");
const handlerEnd=profile.indexOf("const profileActions=$('#studentProfileActions');",handlerStart);
assert.ok(handlerStart>=0&&handlerEnd>handlerStart,'the actual profile KPI click and keyboard handlers are installed');
const handlerSource=profile.slice(handlerStart,handlerEnd);
const listeners={};
const activated=[];
const destinations=targets.map(([id])=>({
 dataset:{profileTarget:id},
 click(){activated.push(id);}
}));
const profileNav={
 querySelectorAll(){return destinations;}
};
const profileKpis={
 addEventListener(type,handler){listeners[type]=handler;},
 contains(tile){return tile&&tile.inside===true;}
};
const sandbox={$:selector=>selector==='#studentProfileKpis'?profileKpis:null,profileNav};
vm.createContext(sandbox);
vm.runInContext(handlerSource,sandbox);

for(const [target,label] of targets){
 const tile={inside:true,dataset:{profileTarget:target}};
 listeners.click({target:{closest:selector=>selector==='[data-profile-target]'?tile:null}});
 assert.equal(activated.at(-1),target,'tapping '+label+' opens its matching details panel');
 const before=activated.length;
 listeners.keydown({target:{closest:selector=>selector==='[data-profile-target]'?tile:null},key:'Enter',preventDefault(){this.prevented=true;}});
 assert.equal(activated.at(-1),target,'Enter opens '+label);
 assert.equal(activated.length,before+1);
 const spaceBefore=activated.length;
 const spaceEvent={target:{closest:selector=>selector==='[data-profile-target]'?tile:null},key:' ',preventDefault(){this.prevented=true;}};
 listeners.keydown(spaceEvent);
 assert.equal(activated.length,spaceBefore+1,'Space opens '+label);
 assert.equal(spaceEvent.prevented,true,'Space does not scroll the page while activating '+label);
}
const count=activated.length;
listeners.click({target:{closest:()=>({inside:false,dataset:{profileTarget:targets[0][0]}})}});
assert.equal(activated.length,count,'clicks outside the KPI group do not navigate');
listeners.keydown({target:{closest:()=>({inside:true,dataset:{profileTarget:'unknown-section'}})},key:'Enter',preventDefault(){}});
assert.equal(activated.length,count,'unknown section IDs do not navigate');
const css=html.slice(html.indexOf('.student-profile-kpis{'),html.indexOf('.student-profile-actions{'));
assert.ok(css.includes('[data-profile-target]:focus-visible'),'focus is visible on the actual student profile cards');
assert.ok(css.includes('[data-profile-target]:hover'),'touch/pointer cards have a hover affordance');

const workflow=fs.readFileSync('.github/workflows/build-apk.yml','utf8');
assert.ok(workflow.includes('node tests/student-profile-kpi-click-stage45.test.cjs'),
 'Stage 45 real-profile KPI test is part of the APK build');
console.log('PASS: tapping or keyboard-activating each real individual student profile KPI opens the matching details panel.');
