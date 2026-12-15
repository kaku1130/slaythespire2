process.chdir(require('node:path').resolve(__dirname,'../..'));
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const labels=['Cards','Ancient','Relics','Potions','Monster','Events','Enchantments','Patch Notes'];
async function checkLayout(page,count){
 const nav=page.locator('.site-nav');
 const state=await nav.evaluate(element=>{
  const visible=selector=>Array.from(element.querySelectorAll(selector)).filter(n=>n.getClientRects().length);
  const row=visible(':scope>a,:scope>details');
  const links=visible('.game-info-menu>a');
  const rect=element.getBoundingClientRect();
  return {
   top:row.slice(0,-1).map(n=>n.getAttribute('aria-label')),menu:links.map(n=>n.getAttribute('aria-label')),
   bounds:row.map(n=>n.getBoundingClientRect().toJSON()),left:rect.left,right:rect.right,
   overflow:element.scrollWidth-element.clientWidth
  };
 });
 const where=page.viewportSize().width+'px, available '+(state.right-state.left)+'px';
 assert.deepEqual(state.top,labels.slice(0,count),where);
 assert.deepEqual(state.menu,labels.slice(count),where);
 assert(state.overflow<=1,where);
 assert(Math.abs(state.bounds[0].left-state.left)<1&&Math.abs(state.bounds.at(-1).right-state.right)<1,where);
 assert(state.bounds.every((r,i)=>Math.abs(r.width-state.bounds[0].width)<1&&r.top===state.bounds[0].top&&(!i||r.left>=state.bounds[i-1].right)),where);
 console.log('PASS '+where+' | '+state.top.join(', ')+' → '+state.menu.join(', '));
}
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 for(const [width,height,mobile] of [[1440,1000,false],[390,1000,true],[844,390,true]]){
  const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:mobile,isMobile:mobile}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(12000);
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  const menu=page.locator('.game-info-dropdown');assert(await menu.isVisible());await menu.locator('summary').click();
  await checkLayout(page,mobile?3:6);
  if(mobile){
   for(const [label,key,selector] of [['Potions','potion','.entry.potion'],['Monster','monster','.monster-card'],['Events','event','.event-card']]){
    if(!await menu.evaluate(element=>element.open))await menu.locator('summary').click();
    await menu.locator('a[aria-label='+label+']').click();
    await page.frameLocator('iframe[data-page='+key+']').locator(selector+':visible').first().waitFor();
    assert.equal(await menu.locator('a[aria-label='+label+']').getAttribute('aria-current'),'page');
    assert.equal(await menu.evaluate(element=>element.open),false);
   }
   await menu.locator('summary').click();
  }else{
   for(const [w,count] of [[768,6],[700,5],[630,4],[600,3],[320,3],[630,4],[700,5],[768,6],[1440,6]]){
    await page.setViewportSize({width:w,height});
    await checkLayout(page,count);
   }
  }
  assert(await page.locator('.site-nav').evaluate(element=>element.scrollWidth<=element.clientWidth));
  const bounds=await menu.locator('.game-info-menu').boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=width);
  fs.mkdirSync('assets/index/previews',{recursive:true});await page.screenshot({path:'assets/index/previews/mobile-game-info-'+width+'.png'});
  assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+'x'+height+': navigation layout, Game Info items and embedded page switching.');
 }
}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
