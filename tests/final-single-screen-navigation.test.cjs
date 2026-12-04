const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const gradle=fs.readFileSync('android/app/build.gradle','utf8');
const expected={students:['directory','editor','addresses','sections'],attendance:['daily','individual','history'],violations:['entry','history'],documents:['tracking','create','saved'],agenda:['calendar','editor','conflicts'],supervisionLog:['entry','history'],guardianReceptions:['entry','history'],reports:['analytics','report']};
assert.match(html,/<section id="attendance" class="page hidden" data-workspace-root="attendance">/);
assert.match(html,/<section id="records" class="page hidden" aria-labelledby="recordsHeading">/);
assert.match(html,/data-go="attendance" data-workspace-target="history"/);
assert.match(html,/data-go="supervisionLog" data-workspace-target="history"/);
assert.doesNotMatch(html,/<div id="attendanceView"[^>]*data-workspace-root=/);
for(const [root,views] of Object.entries(expected)){assert.ok(html.includes('data-workspace-root="'+root+'"'),'root '+root);for(const view of views){assert.ok(html.includes('data-workspace-target="'+view+'"'),'choice '+root+'/'+view);assert.ok(html.includes('data-workspace-panel="'+view+'"'),'panel '+root+'/'+view);}}
// Regression guard: collection operations must use the all-elements selector ($),
// not the single-element selector ($), or script initialization can abort before
// student and records navigation handlers are attached.
assert.match(html,/const \$=s=>document\.querySelector\(s\),\s*\$\$=s=>\[\.\.\.document\.querySelectorAll\(s\)\]/);
for(const selector of [
  /\$\$\('nav button'\)\.forEach/,
  /\$\$\('\[data-go\]'\)\.forEach/,
  /\$\$\('\[data-license-was-disabled\]'\)\.forEach/,
  /\$\$\('#dailyRoster \.daily-student'\)\.forEach/
])assert.match(html,selector,'multi-element selector must use $');
for(const selector of [
  /(^|[^$])\$\('nav button'\)\.forEach/,
  /(^|[^$])\$\('\[data-go\]'\)\.forEach/,
  /(^|[^$])\$\('\[data-license-was-disabled\]'\)\.forEach/,
  /(^|[^$])\$\('#dailyRoster \.daily-student'\)\.forEach/
])assert.doesNotMatch(html,selector,'single-element selector cannot be iterated');
assert.match(html,/function showMushrifiWorkspace\(/);
assert.match(html,/panel\.hidden=!active/);
assert.match(html,/showMushrifiWorkspace\('attendance','individual'\)/);
assert.match(html,/showMushrifiWorkspace\('documents','create'\)/);
assert.match(html,/showMushrifiWorkspace\('reports','report'\)/);
assert.match(html,/profilePanels\.forEach\(panel=>\{const active=panel===target;panel\.hidden=!active/);
for(const id of ['studentEditorDisclosure','guardianAddressImportDisclosure','sectionForm','studentsRows','dailyClass','attForm','attRows','violForm','violRows','absenceWorkflowBoard','docForm','docsRows','agendaForm','supervisionLogForm','supervisionLogEntries','guardianReceptionForm','guardianReceptionEntries','studentAnalyticsPanel','reportOutput'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'stable ID '+id);
const code=gradle.split('\n').find(line=>line.trim().startsWith('versionCode '));assert.equal(Number(code.trim().split(/\s+/)[1 ]),82);assert.ok(gradle.includes("versionName '2.6'"));
console.log('PASS: focused single-screen workspaces, profile view isolation and stable workflow IDs.');
