process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const [width,height,touch] of [[1440,1000,false],[768,1024,true],[390,844,true],[844,390,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);
  await page.locator('.site-nav>a[aria-label=Cards]').click();const f=page.frameLocator('iframe[data-page=cards]');
  const icon=f.locator('#card-BASH [data-card-preview-open]');await icon.scrollIntoViewIfNeeded();
  assert(await icon.evaluate(b=>b.getBoundingClientRect().left>=b.parentElement.querySelector('.detail-name-zh').getBoundingClientRect().right));
  const position=await f.locator('html').evaluate(()=>({page:scrollY,list:document.getElementById('card-scroll').scrollTop}));
  await icon.click();const dialog=f.locator('#card-image-dialog[open]');await dialog.waitFor();
  await dialog.evaluate(d=>Promise.all(d.getAnimations().map(a=>a.finished)));
  const close=dialog.locator('[data-card-preview-close]');assert(await close.isVisible());
  const before=await close.boundingBox();
  const after=await close.boundingBox();assert(Math.abs(before.x-after.x)<1&&Math.abs(before.y-after.y)<1);
  assert(await close.evaluate(b=>{const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-card-preview-close]')===b;}));
  fs.mkdirSync('assets/cards/previews',{recursive:true});await page.screenshot({path:'assets/cards/previews/preview-close-'+width+'.png'});
  await close.click();await dialog.waitFor({state:'hidden'});
  await f.locator('html').evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const restored=await f.locator('html').evaluate(()=>({page:scrollY,list:document.getElementById('card-scroll').scrollTop}));
  assert(Math.abs(position.page-restored.page)<1&&Math.abs(position.list-restored.list)<1,JSON.stringify({position,restored}));
  assert(await icon.isVisible());assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+': right-side magnifier, title-row close button and restored list position.');
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
