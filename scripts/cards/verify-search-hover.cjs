process.chdir(require('node:path').resolve(__dirname,'../..'));
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  for(const [label,key] of [['Cards','cards'],['Ancient','ancient'],['Relics','relic'],['Potions','potion'],['Monster','monster'],['Events','event'],['Enchantments','enchantments']]){
   await page.setViewportSize({width:1440,height:1000});
   if(key==='enchantments')await page.locator('.game-info-dropdown>summary').click();
   await page.locator('.site-nav a[aria-label='+label+']').click();
   const root=page.frameLocator('iframe[data-page='+key+']');
   const search=root.locator('#search');await search.waitFor({state:'visible'});
   for(const width of [1440,390]){
    await page.setViewportSize({width,height:1000});
    const button=root.locator('.search-control>.search-clear');await button.hover();
    const bounds=await button.evaluate(button=>{
     const input=button.parentElement.querySelector('input').getBoundingClientRect(),rect=button.getBoundingClientRect(),style=getComputedStyle(button);
     return {left:rect.left-input.left,right:input.right-rect.right,top:rect.top-input.top,bottom:input.bottom-rect.bottom,width:rect.width,height:rect.height,background:style.backgroundColor};
    });
    assert(bounds.left>=4&&bounds.right>=4&&bounds.top>=4&&bounds.bottom>=4,label+' '+width+' '+JSON.stringify(bounds));
    assert.equal(bounds.width,36);assert.equal(bounds.height,36);assert.equal(bounds.background,'rgb(22, 48, 71)');
    if(['monster','event'].includes(key)){
     await search.focus();
     const focus=await search.evaluate(input=>{
      const style=getComputedStyle(input),rect=input.getBoundingClientRect(),menu=input.closest('.catalog-sticky-menu').getBoundingClientRect();
      return {outline:parseFloat(style.outlineWidth),offset:parseFloat(style.outlineOffset),inMenu:rect.left>=menu.left&&rect.right<=menu.right&&rect.top>=menu.top&&rect.bottom<=menu.bottom};
     });
     assert(focus.outline>=2&&focus.outline+focus.offset<=0&&focus.inMenu,label+' '+width+' complete focus border '+JSON.stringify(focus));
     fs.mkdirSync('assets/'+(key==='monster'?'monsters':'events')+'/previews',{recursive:true});
     await page.screenshot({path:'assets/'+(key==='monster'?'monsters':'events')+'/previews/search-focus-'+width+'.png'});
    }
    if(key==='cards'){
     assert.equal(await root.locator('#card-random,#card-image-random').count(),0);
     const fullWidth=await root.locator('.card-search').evaluate(row=>Math.abs(row.getBoundingClientRect().width-row.querySelector('.search-control').getBoundingClientRect().width)<1);
     assert(fullWidth,'Card search fills the toolbar');
     fs.mkdirSync('assets/cards/previews',{recursive:true});
     await page.screenshot({path:'assets/cards/previews/search-hover-'+width+'.png'});
    }
   }
   if(key==='cards'){
    await search.fill('"Backflip"');await root.locator('#card-BACKFLIP').waitFor({state:'visible'});
    await root.locator('.search-clear').click();await root.locator('#card-BASH').waitFor({state:'visible'});
   }
   console.log('PASS '+label+': desktop/mobile hover stays within input border.');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
