'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const homeStart=html.indexOf('<section id="home"');
const commandStart=html.indexOf('<section class="home-daily-command" id="homeDailyCommandCenter"',homeStart);
const glanceStart=html.indexOf('<div class="home-command-glance" id="homeCommandGlance"',commandStart);
const queueStart=html.indexOf('<section class="panel yesterday-absence-review home-priority-queue"',commandStart);
const pulseStart=html.indexOf('<section class="home-leadership-pulse"',commandStart);
const globalSearchStart=html.indexOf('<section class="panel global-student-search"',commandStart);
const commandEnd=html.lastIndexOf('</section>',globalSearchStart);

assert.ok(homeStart>=0&&commandStart>homeStart,'the home page and daily command center exist');
assert.ok(glanceStart>commandStart&&queueStart>glanceStart&&pulseStart>queueStart,
  'yesterday absences are placed immediately after command shortcuts and before secondary leadership visuals');
assert.ok(commandEnd>pulseStart&&queueStart<commandEnd,
  'the priority queue is inside the blue daily command center');
assert.equal((html.match(/id="yesterdayAbsenceReview"/g)||[]).length,1,
  'the priority queue has a single stable target');
assert.equal((html.match(/id="yesterdayAbsenceQueue"/g)||[]).length,1,
  'the queue renderer target remains unique');

const beforeQueue=html.slice(homeStart,queueStart);
let detailsDepth=0;
for(const match of beforeQueue.matchAll(/<\/?details\b[^>]*>/g))detailsDepth+=match[0].startsWith('</')?-1:1;
assert.equal(detailsDepth,0,'the priority absence queue is not hidden inside a collapsed details panel');

const queueEnd=html.indexOf('</section>',queueStart);
const queue=html.slice(queueStart,queueEnd);
assert.ok(queue.includes('data-home-priority="first"'),
  'the first daily action is explicitly identified as the top priority');
assert.ok(queue.includes('أولوية اليوم')&&queue.includes('غيابات الأمس — للمراجعة اليوم'),
  'the user sees a clear priority label and the familiar yesterday-absence workflow');
assert.ok(queue.includes('id="yesterdayAbsenceDate"')&&queue.includes('id="yesterdayAbsenceCount"')&&queue.includes('id="yesterdayAbsenceQueue"'),
  'date, count and original queue renderer remain intact');
assert.ok(html.includes('.home-daily-command .yesterday-absence-review'),
  'the moved queue now receives the established sapphire command-center surface styling');
assert.ok(html.includes('#home .home-daily-command .home-command-card:focus-visible') &&
  html.includes('#home .home-daily-command .home-priority-queue button:focus-visible'),
  'keyboard focus remains visible on quick actions and queue controls');
const styleStart=html.indexOf('<style id="mushrifi-home-priority-stage67">');
const styleEnd=html.indexOf('</style>',styleStart);
assert.ok(styleStart>=0&&styleEnd>styleStart,'the Stage 67 focus and priority styles are present in a complete style block');
const priorityStyle=html.slice(styleStart,styleEnd);
assert.ok(priorityStyle.includes('\\n#home .home-daily-command>.home-priority-queue'),
  'Stage 67 priority CSS starts on a valid new line');
assert.equal(priorityStyle.includes(String.fromCharCode(92)+'n'),false,
  'the style block contains real line breaks rather than literal backslash-n text');

const glanceEnd=html.indexOf('</div>',glanceStart);
const glance=html.slice(glanceStart,glanceEnd);
for(const target of ['yesterday','appointments','students','tasks'])
  assert.ok(glance.includes('data-home-command-target="'+target+'"'),
    'quick command shortcut remains available: '+target);

const openStart=html.indexOf('function openHomeCommandTarget(target){');
const openEnd=html.indexOf("$('#homeCommandGlance')?.addEventListener",openStart);
assert.ok(openStart>=0&&openEnd>openStart,'dashboard target dispatcher remains available');
const dispatcher=html.slice(openStart,openEnd);
assert.ok(dispatcher.includes("if(target==='yesterday')panel=$('#yesterdayAbsenceReview');"),
  'the yesterday shortcut still targets the visible priority queue');
assert.ok(dispatcher.includes("else if(target==='appointments')panel=$('#homeAgendaDetails');") &&
  dispatcher.includes("else if(target==='students')panel=$('#dailyFollowupReviewGrid');") &&
  dispatcher.includes("else if(target==='tasks')panel=$('#dailyTasksDetails');"),
  'other quick dashboard cards retain their original destinations');
assert.ok(dispatcher.includes('const details=panel.closest(\'details\');if(details)details.open=true;'),
  'shortcuts still open their owning progressive-disclosure panel before scrolling');

console.log('PASS: Stage 67 places yesterday absence processing first, keeps it visible, applies the sapphire command-center surface, and preserves every dashboard shortcut.');
