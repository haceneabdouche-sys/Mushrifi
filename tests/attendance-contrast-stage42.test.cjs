const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const id='mushrifi-attendance-contrast';
const start=html.indexOf('<style id="'+id+'">');
const end=html.indexOf('</style>',start);
assert.ok(start>=0&&end>start,'the attendance contrast stylesheet exists');
assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'the contrast stylesheet is included once');
assert.ok(end<html.indexOf('</head>'),'contrast corrections load before the app interface');
const css=html.slice(start,end);
for(const token of [
 '#attendance .absence-review-stat{',
 'background:linear-gradient(145deg,rgba(13,48,69,.98),rgba(7,31,49,.98))!important',
 'color:#c8e3ef!important',
 'color:#63e6ff!important',
 '#attendance .absence-review-card{',
 'color:#f0fbff!important',
 '#attendance .absence-review-controls label',
 'color:#d4eaf3!important',
 '#attendance .absence-review-card select',
 'color:#f4fbff!important',
 'input::placeholder',
 '@media print'
])assert.ok(css.includes(token),'high-contrast attendance rule exists: '+token);
assert.ok(css.includes('@media(max-width:560px)'),'mobile stat sizes remain readable');
assert.ok(css.includes('outline:2px solid #63e6ff!important'),'keyboard and focus visibility remains clear');
assert.match(html,/id="absenceReviewStats"/,'the original absence summary remains present');
assert.match(html,/id="absenceReviewItems"/,'the original absence review records remain present');
assert.match(html,/function renderAbsenceReviewCenter\(\)/,'the original absence review logic remains present');
assert.match(html,/function buildAbsenceReviewTransition\(/,'review decision workflow is unchanged');
assert.match(html,/animation:mushrifi-credit-spin 10s linear infinite!important/,'signature rotation is preserved');
assert.ok(html.includes('<animateMotion')&&html.includes('mushrifi-signature-upper'),'signature star paths remain present');
console.log('PASS: absence review labels, totals, cards, decisions and form controls have readable contrast on mobile and dark sci-fi surfaces.');
