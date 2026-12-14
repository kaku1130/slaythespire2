process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const [width,height,touch] of [[1440,1000,false],[768,1024,true],[390,844,true],[844,390,true]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),page=await context.newPage();
  page.setDefaultTimeout(10000);
  await context.route('https://sts2.untapped.gg/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<title>Card source</title>'}));
  await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);
  assert.deepEqual(await page.locator('.site-nav>a').evaluateAll(as=>as.slice(0,2).map(a=>a.getAttribute('aria-label'))),['Cards','Ancient']);
  await page.locator('.site-nav>a[aria-label=Cards]').click();const f=page.frameLocator('iframe[data-page=cards]');
  const card=f.locator('#card-BASH'),slot=card.locator('.downloaded-card-name-slot'),name=card.locator('a.detail-name-zh');
  await slot.scrollIntoViewIfNeeded();
  const hit=await slot.evaluate(s=>{const r=s.getBoundingClientRect(),a=s.querySelector('a').getBoundingClientRect();return{width:r.width,linkWidth:a.width,gap:r.x+2<a.x,blankIsLink:!!document.elementFromPoint(r.x+2,r.y+r.height/2)?.closest('a')};});
  assert(hit.linkWidth<hit.width&&hit.gap&&!hit.blankIsLink,JSON.stringify(hit));
  await slot.click({position:{x:2,y:5}});assert.equal(context.pages().length,1);
  const popupEvent=context.waitForEvent('page');await name.click();const popup=await popupEvent;await popup.waitForLoadState('domcontentloaded');assert.equal(popup.url(),await name.getAttribute('href'));await popup.close();
  await card.locator('[data-card-preview-open]').click();const dialog=f.locator('#card-image-dialog[open]');await dialog.waitFor();
  await dialog.evaluate(d=>Promise.all(d.getAnimations().map(a=>a.finished)));
  const layout=await dialog.evaluate(d=>{const c=d.querySelector('[data-card-preview-close]').getBoundingClientRect(),t=d.querySelector('.card-image-title').getBoundingClientRect(),frame=d.querySelector('.card-preview-frame').getBoundingClientRect(),arrow=d.querySelector('[data-card-image-step="1"]').getBoundingClientRect();return{centerDelta:Math.abs(c.y+c.height/2-t.y-t.height/2),gap:frame.right-c.right,overlap:arrow.right>c.left,overflow:d.scrollWidth>d.clientWidth+1};});
  assert(layout.centerDelta<1&&layout.gap>=10&&layout.gap<=16&&!layout.overlap&&!layout.overflow,JSON.stringify(layout));
  await dialog.locator('[data-card-preview-close]').click();await dialog.waitFor({state:'hidden'});await context.close();
  console.log('PASS '+width+': Cards before Ancient, text-only name links, title-row close with frame spacing.');
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
