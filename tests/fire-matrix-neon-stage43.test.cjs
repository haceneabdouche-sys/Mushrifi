const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const id='mushrifi-fire-matrix-neon-stage43';
const start=html.indexOf('<style id="'+id+'">');
const end=html.indexOf('</style>',start);
assert.ok(start>=0&&end>start,'the stronger fire-orange and matrix-green accent layer exists and is closed');
assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'the neon layer is included exactly once');
assert.ok(end<html.indexOf('</head>'),'the color layer loads before the application');
const css=html.slice(start,end);
for(const token of [
 '--matrix-green:#39ff88','--fire-orange:#ff702b',
 '#home .home-quick-actions .tile[data-go="students"]',
 '#home .home-quick-actions .tile[data-go="attendance"]',
 'repeating-linear-gradient(90deg,transparent 0 10px',
 '.data-shield-panel::after','01 10 11 00 10 01 01 10',
 '.data-shield-emblem','data-shield-panel[data-level="healthy"]',
 '#home .home-quick-actions .tile[data-go="documents"]',
 '#home .yesterday-absence-review',
 '#documents #docForm button[type="submit"]',
 'home-pulse-status[data-level="urgent"]',
 '@keyframes mushrifi-matrix-stream','@keyframes mushrifi-fire-pulse',
 '@media(prefers-reduced-motion:reduce)','@media print'
]) assert.ok(css.includes(token),'neon design is applied to the requested interface area: '+token);
assert.match(css,/box-shadow:[^;]*0 0 24px rgba\(57,255,136/,'matrix green has a visible external glow');
assert.match(css,/box-shadow:[^;]*0 0 25px rgba\(255,112,43/,'fire orange has a visible external glow');
for(const id of ['home','homeQuickActions','dataShieldPanel','yesterdayAbsenceReview','docForm','homePulseStatus'])
 if(id!=='homeQuickActions')assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'existing interactive element remains unique: '+id);
assert.ok(html.includes('mushrifi-scifi-radar'),'the rotating radar is retained');
assert.ok(html.includes('mushrifi-credit-spin')&&html.includes('<animateMotion'),'the signature and its moving star trails are retained');
console.log('PASS: vivid fire-orange glow, Matrix green texture, selective application, reduced-motion and print safety.');
