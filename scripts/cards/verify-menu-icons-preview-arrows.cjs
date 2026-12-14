process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const [width,height,mobile] of [[1440,1000,false],[768,1024,true],[390,844,true],[844,390,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile}),errors=[];
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href);
  const menu=page.locator('.site-header .game-info-dropdown');await menu.locator('summary').click();
  for(const label of ['Monster','Events','Enchantments']){
   const link=menu.locator('a[aria-label='+label+']');
   assert.equal(await link.locator('.game-info-item-icon').count(),1);
   assert.equal((await link.textContent()).trim(),'');
   await link.locator('img').evaluate(i=>Promise.race([i.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Icon load timeout')),8000))]));
   if(await link.isVisible()){
    const bounds=await link.evaluate(a=>{
    const icon=a.querySelector('img').getBoundingClientRect(),row=a.getBoundingClientRect();
    return {width:icon.width,height:icon.height,right:icon.right,rowRight:row.right};
    });
    assert(bounds.width===24&&bounds.height===24&&bounds.right<=bounds.rowRight,label+' '+JSON.stringify(bounds));
   }
  }
  const phone=width<=600||(mobile&&width<=1000&&height<=500);
  const topEnchant=page.locator('.site-nav>a[aria-label=Enchantments]');
  assert.equal(await topEnchant.isVisible(),!phone);
  if(!phone){
   assert.equal(await topEnchant.evaluate(a=>a.previousElementSibling.getAttribute('aria-label')),'Events');
   assert.equal((await topEnchant.textContent()).trim(),'');
   assert.equal(await topEnchant.locator('img').count(),1);
  }
  await (phone?menu.locator('a[aria-label=Enchantments]'):topEnchant).click();
  await page.frameLocator('iframe[data-page=enchantments]').locator('#main-content').waitFor();
  assert.equal(await menu.getAttribute('open'),null);
  await page.keyboard.press('Escape');await page.locator('.site-nav>a[aria-label=Cards]').click();
  const f=page.frameLocator('iframe[data-page=cards]');await f.locator('#card-BASH [data-card-preview-open]').click();
  const dialog=f.locator('#card-image-dialog[open]');await dialog.waitFor();
  assert.equal(await dialog.locator('.card-image-title .card-image-arrow').count(),2);
  assert.equal(await dialog.locator('.card-image-stage .card-image-arrow').count(),0);
  assert(await dialog.evaluate(d=>{
   const name=d.querySelector('.preview-title-name').getBoundingClientRect(),left=d.querySelector('[data-card-image-step="-1"]').getBoundingClientRect(),right=d.querySelector('[data-card-image-step="1"]').getBoundingClientRect();
   return Math.abs(name.left-left.right-4)<1&&Math.abs(right.left-name.right-4)<1&&d.scrollWidth<=d.clientWidth+1;
  }));
  const original=await dialog.getAttribute('data-card-id');
  await dialog.locator('[data-card-image-step="1"]').click();assert.notEqual(await dialog.getAttribute('data-card-id'),original);
  assert.equal(await dialog.locator('.card-image-title .card-image-arrow').count(),2);
  await dialog.locator('[data-card-image-step="-1"]').click();assert.equal(await dialog.getAttribute('data-card-id'),original);
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS '+width+': menu icons and preview title arrows, source images, 4px gaps and navigation.');
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
