'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');

const stage64=html.indexOf('<style id="mushrifi-simple-workspace-stage64">');
const stage65=html.indexOf('<style id="mushrifi-profile-simplification-stage65">');
const stage65End=html.indexOf('</style>',stage65);
assert.ok(stage64>=0&&stage65>stage64&&stage65End>stage65,'Stage 65 profile simplification loads after the compact directory layer');
assert.ok(stage65End<html.indexOf('</head>'),'Stage 65 profile styles load in the document head');
const css=html.slice(stage65,stage65End);
for(const selector of [
  '#reportOutput .student-profile-hub-head{',
  '#reportOutput .student-profile-quick-meta',
  '#reportOutput .student-profile-kpis',
  '#reportOutput .student-profile-details-disclosure',
  '#reportOutput .student-profile-operations-disclosure',
  '#reportOutput .student-profile-details-disclosure .student-profile-identity-grid',
  '#reportOutput .student-profile-actions{',
  '#reportOutput .student-profile-primary-action',
  '#reportOutput .student-profile-extra-actions',
  '@media(max-width:400px)',
  '@media(prefers-reduced-motion:reduce)',
  '@media print'
])assert.ok(css.includes(selector),'Stage 65 layout rule: '+selector);

const scriptStart=html.indexOf('<script'),scriptOpen=html.indexOf('>',scriptStart),scriptEnd=html.indexOf('</script>',scriptOpen);
assert.ok(scriptStart>=0&&scriptOpen>scriptStart&&scriptEnd>scriptOpen,'inline application script remains present');
const js=html.slice(scriptOpen+1,scriptEnd);
const profileStart=js.indexOf('window.studentHistory=(id,focusFollowupId)=>{');
const profileEnd=js.indexOf('\nwindow.',profileStart+20);
assert.ok(profileStart>=0&&profileEnd>profileStart,'individual student profile builder remains present');
const profile=js.slice(profileStart,profileEnd);
const hubStart=profile.indexOf('<section class="student-profile-hub panel"');
const hubEnd=profile.indexOf('</section>',hubStart);
assert.ok(hubStart>=0&&hubEnd>hubStart,'student profile hub markup remains present');
const hub=profile.slice(hubStart,hubEnd);
for(const field of [
  'name','last','attribute','guardian','phone','guardianAddress','birthDate'
])assert.ok(hub.includes('s.'+field),'student identity field remains available: '+field);
assert.ok(hub.includes('student-profile-details-disclosure')&&hub.includes('<details'),'personal details use collapsed progressive disclosure');
assert.ok(hub.includes('student-profile-quick-meta'),'the student attribute is visible in the compact profile summary');
assert.ok(hub.includes('student-profile-operations-disclosure'),'operations are placed inside a separate disclosure');
const personalDetailsStart=hub.indexOf('<details class="student-profile-details-disclosure">');
const personalDetailsEnd=hub.indexOf('</details>',personalDetailsStart);
const privacyFlags=hub.indexOf('class="student-profile-private-flags no-print"');
assert.ok(personalDetailsStart>=0&&personalDetailsEnd>personalDetailsStart,'personal details disclosure is structurally complete');
assert.ok(privacyFlags>personalDetailsStart&&privacyFlags<personalDetailsEnd,'privacy markers are only visible after opening personal details');
assert.equal((hub.match(/class="student-profile-private-flags no-print"/g)||[]).length,1,'privacy markers are not duplicated');
const quickAbsence=hub.indexOf('data-profile-action="absence"');
const otherOperations=hub.indexOf('student-profile-operations-disclosure');
assert.ok(quickAbsence>=0&&quickAbsence<otherOperations,'daily absence action is visible before the secondary operations disclosure');
const summaryActionRegion=hub.slice(0,otherOperations);
assert.equal((summaryActionRegion.match(/data-profile-action=/g)||[]).length,1,'only one primary action is exposed before the user opens secondary operations');
assert.ok(hub.includes('data-profile-action="late"')&&hub.indexOf('data-profile-action="late"')>otherOperations,'secondary actions stay in the operations disclosure');
assert.ok(!/<details[^>]*\sopen(?:\s|=|>)/.test(hub),'personal details and operations remain closed by default');
for(const action of ['absence','late','violation','summons','edit','whatsapp','print'])
  assert.ok(hub.includes('data-profile-action="'+action+'"'),'existing profile action remains rendered: '+action);
for(const feature of ['id="studentProfileKpis"','id="studentProfileActions"','id="studentProfileActionStatus"','id="studentProfileNav"'])
  assert.ok(profile.includes(feature),'existing profile integration remains: '+feature);
assert.ok(profile.includes("const profileActions=$('#studentProfileActions');"),'existing delegated profile action listener remains');
assert.ok(profile.includes("profileActions.addEventListener('click'"),'profile action event wiring remains');
assert.ok(js.includes('AndroidBridge.saveDatabase(json)'),'native database bridge remains in place');
assert.ok(js.includes('preserveUndoOnNextSave'),'undo and recovery protection remain in place');

console.log('PASS: Stage 65 profile-first layout, collapsed details/operations and existing student actions.');
// Ensure the profile simplification test is present in this build candidate.
// Re-run the PR verification after the final UI review.
