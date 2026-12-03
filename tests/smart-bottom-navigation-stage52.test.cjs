const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const html=fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const java=fs.readFileSync('android/app/src/main/java/dz/mushrifi/app/MainActivity.java','utf8');
const navStart=html.indexOf("let previousAppPage='home';");
const navEnd=html.indexOf('function setSettingsTab(tab){',navStart);
assert.ok(navStart>=0&&navEnd>navStart,'the real route controller can be isolated');
const navSource=html.slice(navStart,navEnd);

function classList(initial=[]){
 const values=new Set(initial);
 return {
  contains:value=>values.has(value),
  add:value=>values.add(value),
  remove:value=>values.delete(value),
  toggle(value,force){
   const next=force===undefined?!values.has(value):!!force;
   if(next)values.add(value);else values.delete(value);
   return next;
  }
 };
}
function element(id,classes=[]){
 return {id,classList:classList(classes),attributes:{},dataset:{},textContent:'',
  setAttribute(key,value){this.attributes[key]=value;},
  removeAttribute(key){delete this.attributes[key];}};
}
const pageIds=['home','more','students','attendance','records','documents','agenda','audit','reports','settings','supervisionLog','guardianReceptions'];
const pages=pageIds.map(id=>element(id,id==='home'?['page']:['page','hidden']));
const pageMap=Object.fromEntries(pages.map(page=>[page.id,page]));
const attendanceView=element('attendanceView');
const violationsView=element('violations',['hidden']);
const backBar=element('pageContextBar',['hidden']);
const title=element('pageContextTitle');
const subtitle=element('pageContextSubtitle');
const ids={'#attendanceView':attendanceView,'#violations':violationsView,
 '#pageContextBar':backBar,'#pageContextTitle':title,'#pageContextSubtitle':subtitle};
const tabs=[element('followupAttendanceTab'),element('followupViolationsTab')];
tabs[0].dataset.followupView='attendance';tabs[1].dataset.followupView='violations';
const navButtons=['home','students','attendance','documents','more'].map(page=>{
 const button=element('nav-'+page);button.dataset.page=page;return button;
});
const listeners={};
const historyEntries=[];
let historyIndex=-1;
const history={
 state:null,
 replaceState(state){
  const entry={state};if(historyIndex<0){historyEntries.push(entry);historyIndex=0;}else historyEntries[historyIndex]=entry;
  this.state=state;
 },
 pushState(state){
  historyEntries.splice(historyIndex+1);
  historyEntries.push({state});historyIndex=historyEntries.length-1;this.state=state;
 },
 back(){
  if(historyIndex<=0)return;
  historyIndex-=1;this.state=historyEntries[historyIndex].state;
  const listener=listeners.popstate;if(listener)listener({state:this.state});
 }
};
const documentStub={
 addEventListener(name,callback){listeners['document:'+name]=callback;},
 getElementById:id=>pageMap[id]||(id==='attendanceView'?attendanceView:id==='violations'?violationsView:null),
 querySelector(selector){
  if(selector==='.page:not(.hidden)')return pages.find(page=>!page.classList.contains('hidden'))||null;
  return null;
 },
 querySelectorAll(selector){
  if(selector==='.page')return pages;
  if(selector==='nav button')return navButtons;
  if(selector==='[data-followup-view]')return tabs;
  return [];
 }
};
let renderCount=0;
const context={
 document:documentStub,
 window:{mushrifiPrintOpen:false,addEventListener(name,callback){listeners[name]=callback;}},
 history,$:selector=>ids[selector]||null,
 $$:selector=>selector==='[data-followup-view]'?tabs:[],
 render(){renderCount++;},console
};
vm.createContext(context);
vm.runInContext(navSource,context);

const activeNav=()=>navButtons.find(button=>button.attributes['aria-current']==='page')?.dataset.page;
assert.equal(history.state.mushrifiPage,'home','initial browser history is anchored to Home');
assert.equal(context.currentAppRoute(),'home','Home is the initial logical route');
assert.equal(context.go('students'),true,'the student directory route opens');
assert.equal(context.currentAppRoute(),'students');
assert.equal(activeNav(),'students','the active bottom tab follows the student route');
assert.equal(history.state.mushrifiPage,'students','the browser history records the route');
const countAfterStudents=historyEntries.length;
context.go('students');
assert.equal(historyEntries.length,countAfterStudents,'reselecting the active route does not create a duplicate history entry');

context.go('attendance');
assert.equal(activeNav(),'attendance','Follow-up receives the active tab state');
context.go('violations');
assert.equal(context.currentAppRoute(),'violations','violations remains a logical subview of Follow-up');
assert.equal(activeNav(),'attendance','the Follow-up tab remains active for its violations subview');
assert.equal(violationsView.classList.contains('hidden'),false,'the violations subview is displayed');
context.go('agenda');
assert.equal(activeNav(),'more','secondary tools remain grouped under More');

assert.equal(context.window.handleMushrifiAndroidBack(),true,'Android Back is consumed while a non-Home page is open');
assert.equal(context.currentAppRoute(),'violations','Android Back returns to the immediately previous subview');
assert.equal(history.state.mushrifiPage,'violations','Android Back also moves the WebView history cursor');
assert.equal(activeNav(),'attendance');
assert.equal(context.window.handleMushrifiAndroidBack(),true);
assert.equal(context.currentAppRoute(),'attendance','the next Back returns to the Attendance subview');
assert.equal(context.window.handleMushrifiAndroidBack(),true);
assert.equal(context.currentAppRoute(),'students','the next Back returns to the previous main section');
assert.equal(context.window.handleMushrifiAndroidBack(),true);
assert.equal(context.currentAppRoute(),'home','Back eventually returns to Home');
assert.equal(context.window.handleMushrifiAndroidBack(),false,'Android may exit only when Home is already active');
assert.equal(history.state.mushrifiPage,'home','the browser history is synchronized at Home');

context.go('students');
context.go('attendance');
context.go('documents');
history.back();
assert.equal(context.currentAppRoute(),'attendance','browser or gesture Back restores the previous page');
assert.equal(activeNav(),'attendance','the tab highlight follows browser Back');
assert.deepEqual(Array.from(vm.runInContext('appPageStack.slice()',context)),['home','students','attendance'],
 'browser Back trims the logical route stack instead of leaving stale routes');
history.back();
assert.equal(context.currentAppRoute(),'students');
history.back();
assert.equal(context.currentAppRoute(),'home');
assert.equal(vm.runInContext('appPageStack.length',context),1,'the logical stack is reduced to one Home entry');

assert.equal(context.go('not-a-real-page'),false,'unknown destinations are rejected safely');
context.go('students');
listeners.popstate({state:null});
assert.equal(context.currentAppRoute(),'home','a non-Mushrifi browser history entry safely returns to Home');
assert.deepEqual(Array.from(vm.runInContext('appPageStack.slice()',context)),['home']);

assert.ok(renderCount>=12,'the route controller refreshes content on real route changes');
assert.ok(navSource.includes('function renderAppRoute(route)'),'page rendering is shared by all navigation sources');
assert.ok(navSource.includes('history.back();return true;'),'in-app Back consumes the matching browser history entry');
assert.ok(navSource.includes("button.setAttribute('aria-current',active?'page':'false')"),
 'the active destination is exposed to assistive technology');

const navCssStart=html.indexOf('<style id="mushrifi-smart-navigation-stage52">');
const navCssEnd=html.indexOf('</style>',navCssStart);
assert.ok(navCssStart>=0&&navCssEnd>navCssStart,'Stage 52 navigation polish is present');
const navCss=html.slice(navCssStart,navCssEnd);
for(const token of ['#nav>button.active::after','mushrifi-nav-active-glide',
 'mushrifi-route-arrive','@media(prefers-reduced-motion:reduce)',
 'touch-action:manipulation','outline:2px solid #63e6ff']){
 assert.ok(navCss.includes(token),'navigation polish includes '+token);
}
assert.ok(navCss.includes('animation:none!important'),'reduced-motion devices are respected');

const navMarkupStart=html.indexOf('<nav class="no-print" id="nav"');
const navMarkupEnd=html.indexOf('</nav>',navMarkupStart);
const navMarkup=html.slice(navMarkupStart,navMarkupEnd);
const navPages=[...navMarkup.matchAll(/data-page="([^"]+)"/g)].map(match=>match[1]);
assert.deepEqual(navPages,['home','students','attendance','documents','more'],
 'the five primary destinations stay unchanged');
assert.ok(navMarkup.includes('nav-author-engraving'),'the author signature remains integrated in the navigation plaque');

assert.ok(java.includes('window.handleMushrifiAndroidBack ? window.handleMushrifiAndroidBack() : false'),
 'native Android Back still delegates to the web route controller');
assert.ok(java.includes('if (!"true".equals(value)) finish();'),
 'Android exits only after the web route controller reports that Home has no previous page');

console.log('PASS: Stage 52 bottom-tab state, synchronized browser/Android Back stack, subview history and reduced-motion navigation polish.');
