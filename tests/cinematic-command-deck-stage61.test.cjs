'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'android/app/src/main/assets/index.html'),'utf8');
const tag='<style id="mushrifi-cinematic-command-deck-stage61">';
assert.equal((html.match(/id="mushrifi-cinematic-command-deck-stage61"/g)||[]).length,1,'Stage 61 style exists exactly once');
const start=html.indexOf(tag),end=html.indexOf('</style>',start);
assert.ok(start>=0&&end>start,'Stage 61 style block closes');
const css=html.slice(start+tag.length,end);
for(const selector of [
 '#home:not(.hidden){',
 '#home:not(.hidden)::before',
 '#home:not(.hidden)>.home-heading',
 '#home:not(.hidden)>.home-daily-command',
 '#home:not(.hidden)>.mushrifi-orbit',
 '#home:not(.hidden)>.institution-pulse-radar',
 '#home:not(.hidden)>.yesterday-absence-review',
 '#home:not(.hidden)>.daily-tasks-panel',
 '#home:not(.hidden)>.home-agenda-disclosure',
 '@media(max-width:700px)',
 '@media(prefers-reduced-motion:reduce)',
 '@media print'
])assert.ok(css.includes(selector),'Stage 61 layout rule '+selector);
assert.ok(css.includes('grid-template-columns:repeat(12,minmax(0,1fr))'),'desktop command-deck grid');
assert.ok(css.includes('grid-template-columns:minmax(0,1fr)!important'),'mobile single-column fallback');
assert.ok(css.includes('mushrifi-orbit-ring.ring-one'),'orbit animation preserved');
for(const token of [
 'id="homeDailyCommandCenter"','id="mushrifiOrbit"','id="institutionPulseRadar"',
 'id="yesterdayAbsenceReview"','id="dailyTasksDetails"','id="homeAgendaDetails"',
 'function renderAppRoute(route)','function go(page,addHistory=true)',
 'function buildHomeCommandCenterMetrics','function renderInstitutionPulseRadar'
])assert.ok(html.includes(token),'existing functional element '+token);
const forbidden=['localStorage.clear(','indexedDB.deleteDatabase(','db.students=[]','db.absences=[]'];
for(const token of forbidden)assert.ok(!css.includes(token),'CSS must remain presentation-only: '+token);
console.log('PASS: Stage 61 cinematic command-deck composition, mobile fallback, reduced-motion and print rules are present; existing routing/data handlers remain in the Android asset.');
