const {chromium}=require('playwright'), assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const file=pathToFileURL(path.resolve(__dirname,'../dist/jtail.html')).href;
const dir=path.resolve(__dirname,'../dist/qa');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[];
 async function page(options={}) {
   const ctx=await browser.newContext({offline:true,viewport:{width:1440,height:810},...options});
   const p=await ctx.newPage();
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url())) errors.push('External request: '+r.url())});
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   return p;
 }
 async function active(p,n) {
   assert.equal(await p.locator('#counter').inputValue().catch(()=>p.locator('#counter').textContent()),n+' / 8');
   assert.deepEqual(await p.locator('.slide.active:not([inert])[aria-hidden=false]').evaluateAll(a=>a.map(n=>[...document.querySelectorAll('.slide')].indexOf(n)+1)),[n]);
 }
 try {
  const p=await page();
  await p.goto(file+'?motion=static#1');await p.evaluate(()=>document.fonts.ready);
  for(const size of [{width:1440,height:810},{width:1024,height:768},{width:390,height:844},{width:844,height:390}]) {
   await p.setViewportSize(size);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.keyboard.press('Home');
   for(let i=1;i<=8;i++) {
    if(i>1) await p.keyboard.press('ArrowRight');
    await active(p,i);
    const issues=await p.locator('.slide.active').evaluate(slide=>{
     const issues=[],s=slide.getBoundingClientRect(), inside=r=>r.left>=s.left-1&&r.right<=s.right+1&&r.top>=s.top-1&&r.bottom<=s.bottom+1;
     if(!inside(slide.querySelector('h1,h2').getBoundingClientRect())||s.left<-.5||s.top<-.5||s.right>innerWidth+1||s.bottom>innerHeight+1)issues.push('geometry');
     for(const im of slide.querySelectorAll('img'))if(!im.complete||!im.naturalWidth)issues.push('image '+im.alt);
     for(const use of slide.querySelectorAll('use')) {const id=use.getAttribute('href');if(id?.startsWith('#')&&!document.getElementById(id.slice(1)))issues.push(id)}
     if(document.getAnimations().some(a=>a.playState==='running'))issues.push('motion in static mode');
     return issues;
    });assert.deepEqual(issues,[],'slide '+i+' width '+size.width);
   }
  }
  await p.locator('#prev').click();await active(p,7);
  await p.goBack();await active(p,8);await p.goForward();await active(p,7);
  await p.mouse.wheel(0,-170);await p.waitForFunction(()=>document.querySelector('#counter').value==='6 / 8');
  await p.evaluate(()=>{const target=document.body;for(const [type,x] of [['touchstart',260],['touchend',110]]){const touch=new Touch({identifier:1,target,clientX:x,clientY:150});target.dispatchEvent(new TouchEvent(type,{bubbles:true,touches:type==='touchstart'?[touch]:[],changedTouches:[touch]}))}});
  await active(p,7);
  await p.setViewportSize({width:1440,height:810});await p.goto(file+'#6');
  const original=await p.locator('.cover h1').innerHTML();
  await p.keyboard.press('e');await p.locator('.fee h2').fill('Проверка <HTML>');await p.keyboard.press('End');await p.keyboard.press('Shift+Enter');await p.keyboard.type('Jtail');
  const edited=await p.locator('.fee h2').innerText();assert.ok(edited.includes('\nJtail'));
  const downloadEvent=p.waitForEvent('download');await p.locator('#save').click();
  await (await downloadEvent).saveAs(dir+'/saved.html');await p.reload();
  assert.equal(await p.locator('.cover h1').innerHTML(),original);assert.equal(await p.locator('.fee h2').innerText(),edited);
  const saved=fs.readFileSync(dir+'/saved.html','utf8');assert.ok(!saved.includes('id="receipt-clip-0"'));assert.ok(!saved.includes('<html lang="ru" class="launch-static"'));
  const q=await page();await q.goto(pathToFileURL(dir+'/saved.html').href+'#6');await active(q,6);assert.equal(await q.locator('.fee h2').innerText(),edited);
  await q.keyboard.press('Home');assert.equal(await q.locator('.cover h1').innerHTML(),original);await active(q,1);
  await q.keyboard.press('e');const again=q.waitForEvent('download');await q.locator('#save').click();await (await again).saveAs(dir+'/saved-twice.html');assert.ok(saved===fs.readFileSync(dir+'/saved-twice.html','utf8'),'unchanged edited export must be stable');
  await p.evaluate(()=>{const fields=[...document.querySelectorAll('[data-edit]')];const values=fields.map(f=>f.textContent);values[1]='Старый сохранённый текст';localStorage.setItem('jtail-service-v1:'+location.pathname,JSON.stringify(values))});
  await p.reload();assert.equal(await p.locator('.cover h1').innerHTML(),original);assert.equal(await p.locator('.cover .lead').textContent(),'Старый сохранённый текст');
  await p.evaluate(()=>localStorage.clear());await p.reload();
  await p.pdf({preferCSSPageSize:true,printBackground:true,path:dir+'/checked.pdf'});await active(p,6);
  assert.ok(await p.locator('.pendulum .bob').first().getAttribute('transform'));
  assert.ok(Number(await p.locator('#net-count').getAttribute('data-value'))>0);
  await q.context().close();await p.context().close();
  const g=await page();await g.clock.install({time:new Date('2026-01-01T12:00:00Z')});await g.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  await g.goto(file+'#8');
  const stage=()=>g.locator('.arcade-game').getAttribute('data-stage');
  const pick=choice=>g.locator('.arcade-game [data-choice="'+choice+'"]').dispatchEvent('click');
  const hide=state=>g.evaluate(value=>{Object.defineProperty(document,'hidden',{value,configurable:true});document.dispatchEvent(new Event('visibilitychange'))},state);
  await hide(true);await g.clock.runFor(3000);assert.equal(await stage(),'intro');
  await hide(false);await g.clock.runFor(1700);assert.equal(await stage(),'layout');
  await pick(0);await pick(3);assert.equal(await stage(),'items');
  await g.clock.runFor(19500);assert.equal(await stage(),'done');assert.equal(await g.locator('.arcade-game image').count(),3);
  await g.clock.runFor(5000);assert.notEqual(await stage(),'done');
  await g.keyboard.press('ArrowLeft');await g.clock.runFor(1600);const before=await g.locator('.econ-number').allTextContents();
  await hide(true);await g.clock.runFor(4000);assert.deepEqual(await g.locator('.econ-number').allTextContents(),before);
  await hide(false);await g.clock.runFor(4900);
  assert.deepEqual(await g.locator('.econ-number').allTextContents(),['4,50','10,00']);
  assert.equal(await g.locator('[data-ledger="shop"] .econ-entry').evaluate(row=>row.style.opacity),'0');
  await g.clock.runFor(1500);assert.deepEqual(await g.locator('.econ-number').allTextContents(),['4,50','9,08']);
  await g.emulateMedia({reducedMotion:'reduce'});await g.keyboard.press('End');assert.equal(await stage(),'done');await g.clock.runFor(5000);assert.equal(await stage(),'done');
  await g.keyboard.press('Home');const bob=await g.locator('.pendulum .bob').last().getAttribute('transform');await g.clock.runFor(1500);assert.equal(await g.locator('.pendulum .bob').last().getAttribute('transform'),bob);
  assert.deepEqual(errors,[]);
  console.log('All 8 slides at 4 sizes, basic controls, browser history, wheel/swipe, offline assets, reduced and static modes, print stills, editor/legacy drafts/export/re-export, arcade and chart pause/resume passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
