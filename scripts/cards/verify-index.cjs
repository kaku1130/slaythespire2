process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const routes=[['Cards','cards','#card-scroll'],['Characters','builds','.character-grid'],['Relics','relic','.relic-section'],['Potions','potion','.potion-section'],['Enchantments','enchantments','.enchantment-section'],['Monster','monster','.monster-grid']];
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  for(const mode of ['file','website']){
   const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[];
   page.setDefaultTimeout(10000);
   if(mode==='website')await context.route('http://index.test/**',async route=>{
    const file=path.resolve('.'+decodeURIComponent(new URL(route.request().url()).pathname));
    assert(!path.relative(process.cwd(),file).startsWith('..'));
    const contentType={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'}[path.extname(file)]||'application/octet-stream';
    await route.fulfill({contentType,body:fs.readFileSync(file)});
   });
   page.on('pageerror',error=>errors.push(error.message));
   const url=mode==='file'?pathToFileURL(path.resolve('index.html')).href:'http://index.test/index.html';
   await page.goto(url);
   const root=()=>page.frameLocator('#main-content>iframe');
   await root().locator('#card-scroll').waitFor();
   for(const width of [1440,390]){
    await page.setViewportSize({width,height:1000});
    const header=await page.locator('.site-header').boundingBox();
    for(const [label,key,selector]of routes){
     await page.locator('.site-nav>a[aria-label="'+label+'"]').click();
     await page.waitForFunction(()=>document.querySelector('#main-content').getAttribute('aria-busy')==='false');
     await root().locator(selector+':visible').first().waitFor({state:'visible'});
     assert.equal(await page.locator('#main-content>iframe').count(),1);
     assert.equal(await page.locator('iframe').getAttribute('data-page'),key);
     assert.equal(await root().locator('body>.site-header').isVisible(),false);
     assert.equal(await root().locator('body').evaluate(el=>el.innerText.includes('<<<<<<<')||el.innerText.includes('>>>>>>>')),false,'No merge markers in embedded page');
     assert.equal(await root().locator('main').evaluate(el=>el.scrollWidth<=el.clientWidth),true,label+' fits '+width);
     assert.deepEqual(await page.locator('.site-header').boundingBox(),header);
     assert.equal(page.url(),url);
    }
    await page.locator('.site-nav>a[aria-label=Characters]').click();
    await root().locator('.character-tile[data-character=regent] .character-tile-link').click();
    await root().locator('#character-regent .guide-card[data-card-id=RADIATE] .star-resource-icon').waitFor({state:'visible'});
    await page.locator('.site-nav>a[aria-label=Enchantments]').click();
    await root().locator('#search').fill('Adroit');
    await page.waitForFunction(()=>document.querySelector('iframe').contentDocument.querySelectorAll('.enchantment:not([hidden])').length===1);
    await page.locator('.site-nav>a[aria-label=Cards]').click();
    await page.locator('.index-loading').waitFor({state:'hidden'});
    await root().locator('#search').fill('Bash');
    await root().locator('#card-ANGER').waitFor({state:'hidden'});
    const upgrade=root().locator('#card-BASH [data-all-card-upgrades]');
    const cardName=root().locator('#card-BASH .detail-name-zh');
    const preview=root().locator('#card-image-dialog');
    await cardName.click();
    await preview.waitFor({state:'visible'});
    assert.equal(await root().locator('#card-BASH [data-catalog-layout]').getAttribute('data-effect-version'),'base','Name opens preview without upgrading');
    assert.equal(await upgrade.getAttribute('aria-pressed'),'false');
    await page.keyboard.press('Escape');
    await upgrade.click();
    assert.equal(await upgrade.getAttribute('aria-pressed'),'true');
    assert.equal(await root().locator('#card-BASH [data-catalog-layout]').getAttribute('data-effect-version'),'upgraded');
    await cardName.focus();
    await page.keyboard.press('Enter');
    await preview.waitFor({state:'visible'});
    assert.equal(await root().locator('#card-BASH [data-catalog-layout]').getAttribute('data-effect-version'),'upgraded','Name preserves upgraded state');
    assert.equal(await upgrade.getAttribute('aria-pressed'),'true');
    await page.keyboard.press('Escape');
    const title=await root().locator('#card-BASH .detail-name-zh').boundingBox();
    const button=await upgrade.boundingBox();
    assert.ok(button.x>=title.x+title.width && Math.abs(button.y+button.height/2-title.y-title.height/2)<2,'Upgrade button beside name on right');
    await upgrade.click();
    assert.equal(await upgrade.getAttribute('aria-pressed'),'false');
    assert.equal(await root().locator('#card-BASH [data-catalog-layout]').getAttribute('data-effect-version'),'base');
    await root().locator('#tools .search-clear').click();
    await root().locator('#card-ANGER').waitFor({state:'visible'});
    assert.equal(await root().locator('.downloaded-card-tier,.card-related-resources,.downloaded-card-links').count(),0);
    if(mode==='file'){
     fs.mkdirSync('assets/cards/previews',{recursive:true});
     await page.screenshot({path:'assets/cards/previews/homepage-repaired-'+width+'.png'});
    }
    console.log('PASS '+mode+' '+width+': all six homepage pages, stable header, no conflicts/overflow, character star, search and upgrade');
   }
   assert.deepEqual(errors,[]);
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
