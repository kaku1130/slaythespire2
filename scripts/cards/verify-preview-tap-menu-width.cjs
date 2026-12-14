process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const [width,height,touch] of [[390,844,true],[844,390,true],[768,1024,true],[1440,1000,false],[1920,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);
  await page.locator('.site-nav>a[aria-label=Cards]').click();const f=page.frameLocator('iframe[data-page=cards]');
  await f.locator('#card-BASH [data-card-preview-open]').click();const dialog=f.locator('#card-image-dialog[open]');await dialog.waitFor();
  const phone=width<=600||(touch&&width<=1000&&height<=500);
  if(phone){
   assert.equal(await dialog.locator('.card-image-versions figure:visible').count(),1);
   assert.equal(await dialog.getAttribute('data-preview-version'),'base');
   await dialog.locator('.card-image-versions figure:visible img').click();
   assert.equal(await dialog.getAttribute('data-preview-version'),'upgraded');
   assert(await dialog.locator('#card-image-upgraded-panel').isVisible());
   assert.equal(await dialog.locator('.card-image-versions figure:visible').count(),1);
   await dialog.locator('.card-image-versions figure:visible img').click();
   assert.equal(await dialog.getAttribute('data-preview-version'),'base');
   await dialog.locator('.card-image-versions figure:visible img').press('Enter');
   assert.equal(await dialog.getAttribute('data-preview-version'),'upgraded');
   await dialog.locator('[data-card-image-step="1"]').click();
   assert.equal(await dialog.getAttribute('data-preview-version'),'base');
   assert.equal(await dialog.locator('.card-image-versions figure:visible').count(),1);
  }else{
   assert.equal(await dialog.locator('.card-image-versions figure:visible').count(),2);
   if(!touch){
    for(let i=0;i<2;i++){
     const layout=await dialog.evaluate(d=>{
      const t=document.getElementById('tools').getBoundingClientRect();
      return [...d.querySelectorAll(':scope>.card-preview-frame,:scope>#card-image-ratings,:scope>#card-image-synergy-top20')].map(e=>{
       const r=e.getBoundingClientRect();return {left:r.left-t.left,right:r.right-t.right,width:r.width-t.width};
      });
     });
     assert.equal(layout.length,3);assert(layout.every(r=>Math.abs(r.left)<1&&Math.abs(r.right)<1&&Math.abs(r.width)<1),JSON.stringify(layout));
     await dialog.locator('[data-card-image-step="1"]').click();
    }
   }
  }
  assert.equal(await dialog.evaluate(d=>d.scrollWidth>d.clientWidth+1),false);
  await page.keyboard.press('Escape');
  if(phone){
   await f.locator('#card-BASH .downloaded-card-image:not([hidden])').click();
   await f.locator('#card-BASH [data-card-preview-open]').click();
   assert.equal(await dialog.getAttribute('data-preview-version'),'upgraded');
   assert.equal(await dialog.locator('.card-image-versions figure:visible').count(),1);
  }
  assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+': '+(phone?'single-card preview upgrade toggle, keyboard and navigation':touch?'tablet comparison retained':'preview sections align to menu before and after navigation'));
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
