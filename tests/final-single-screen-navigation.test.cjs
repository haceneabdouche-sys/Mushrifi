const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const expected={students:['directory','editor','addresses','sections'],attendance:['daily','individual','history'],violations:['entry','history'],documents:['tracking','create','saved'],agenda:['calendar','editor','conflicts'],supervisionLog:['entry','history'],guardianReceptions:['entry','history'],reports:['analytics','report']};
assert.match(html,/<section id="attendance" class="page hidden" data-workspace-root="attendance">/);
assert.doesNotMatch(html,/<div id="attendanceView"[^>]*data-workspace-root=/);
for(const [root,views] of Object.entries(expected)){assert.ok(html.includes('data-workspace-root="'+root+'"'),'root '+root);for(const view of views){assert.ok(html.includes('data-workspace-target="'+view+'"'),'choice '+root+'/'+view);assert.ok(html.includes('data-workspace-panel="'+view+'"'),'panel '+root+'/'+view);}}
assert.match(html,/function showMushrifiWorkspace\(/);
assert.match(html,/panel\.hidden=!active/);
assert.match(html,/showMushrifiWorkspace\('attendance','individual'\)/);
assert.match(html,/showMushrifiWorkspace\('documents','create'\)/);
assert.match(html,/showMushrifiWorkspace\('reports','report'\)/);
assert.match(html,/profilePanels\.forEach\(panel=>\{const active=panel===target;panel\.hidden=!active/);
for(const id of ['studentEditorDisclosure','guardianAddressImportDisclosure','sectionForm','studentsRows','dailyClass','attForm','attRows','violForm','violRows','absenceWorkflowBoard','docForm','docsRows','agendaForm','supervisionLogForm','supervisionLogEntries','guardianReceptionForm','guardianReceptionEntries','studentAnalyticsPanel','reportOutput'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'stable ID '+id);
const code=gradle.split('\n').find(line=>line.trim().startsWith('versionCode '));assert.equal(Number(code.trim().split(/\s+/)[1]),60);assert.ok(gradle.includes("versionName '2.6'"));
console.log('PASS: focused single-screen workspaces, profile view isolation and stable workflow IDs.');
