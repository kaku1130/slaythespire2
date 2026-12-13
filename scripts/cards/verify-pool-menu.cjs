process.chdir(require('node:path').resolve(__dirname,'../..'));
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.locator('.site-nav>a[aria-label=Cards]').click();
  const root=page.frameLocator('iframe[data-page=cards]');await root.locator('#card-BASH').waitFor();
  assert.equal(await root.locator('#card-scroll .card-beta-status').count(),Object.keys(require('../../data/cards/beta-changes.json').cards).length);
  assert.equal(await root.locator('#card-BASH .detail-name-zh').textContent(),'猛擊(痛擊)');
  assert.equal(await root.locator('#card-ANGER .detail-name-zh').textContent(),'怒火(憤怒)');
  assert.deepEqual(await root.locator('#card-filter-character button').evaluateAll(buttons=>buttons.map(button=>button.value)),['Ironclad','Silent','Regent','Necrobinder','Defect','Fool','Colorless','Other']);
  for(const pool of ['Ironclad','Silent','Regent','Necrobinder','Defect','Fool','Colorless','Other']){
   await root.locator('#card-filter-character button[value='+pool+']').click();
   const rows=await root.locator('#card-scroll tbody tr:not([hidden])').evaluateAll(rows=>rows.map(row=>({pool:row.dataset.characterPool,other:row.dataset.searchOnly==='true',category:row.closest('section').dataset.filterCategory})));
   assert(rows.length>0,pool);
   assert(rows.every(row=>pool==='Other'?row.other&&['Ancient','Curse'].includes(row.category):!row.other&&row.pool===pool),pool+' contains only its own cards');
   assert.equal(await root.locator('[data-row-max]').count(),0);
   if(['Colorless','Other'].includes(pool)){
    assert.equal(await root.locator('#card-synergy-top20').isVisible(),false);
    await root.locator('#card-scroll tbody tr:not([hidden]) .detail-name-zh').first().click();
    await root.locator('#card-image-dialog').waitFor({state:'visible'});
    assert.equal(await root.locator('#card-image-synergy-top20').isVisible(),false);
    await page.keyboard.press('Escape');
   }
   else assert.equal(await root.locator('#card-synergy-top20>h2').textContent(),pool+' Synergy Cards');
  }
  await root.locator('#card-filter-character button[value=Silent]').click();
  assert.equal(await root.locator('#card-synergy-top20').isVisible(),true);
  await root.locator('#card-filter-character button[value=Colorless]').click();
  assert.equal(await root.locator('section[data-pool=Colorless] .colorless-choice-stats').first().locator('[role=columnheader]').count(),6);
  await root.locator('#card-filter-character img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
  const toolbar=await root.locator('#tools').evaluate(tools=>({width:tools.clientWidth,overflow:tools.scrollWidth>tools.clientWidth,buttons:[...tools.querySelectorAll('#card-filter-character button')].map(button=>{const r=button.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top};})}));
  assert(!toolbar.overflow);assert(toolbar.buttons.every(button=>button.width>0&&button.left>=0&&button.right<=width));
  assert(toolbar.buttons.every(button=>Math.abs(button.width-toolbar.buttons[0].width)<1),'All eight icons have equal width');
  const tops=toolbar.buttons.map(button=>Math.round(button.top));
  if(toolbar.width>=456)assert.equal(new Set(tops).size,1,'Eight icons share one row');
  else{assert.equal(new Set(tops.slice(0,6)).size,1);assert.equal(tops[6],tops[7]);assert(tops[6]>tops[0]);}
  fs.mkdirSync('assets/cards/previews',{recursive:true});await page.screenshot({path:'assets/cards/previews/pool-menu-'+width+'.png'});
  await root.locator('#search').fill('Stone Armor');await root.locator('#card-STONE_ARMOR').waitFor({state:'visible'});
  await root.locator('#card-STONE_ARMOR .detail-name-zh').click();await root.locator('#card-image-dialog').waitFor({state:'visible'});
  assert.equal(await root.locator('#card-image-dialog [data-row-max]').count(),0);await page.keyboard.press('Escape');
  await root.locator('#search').fill('Bash');await root.locator('#card-BASH').waitFor({state:'visible'});
  await root.locator('#card-BASH .detail-name-zh').click();await root.locator('#card-image-dialog').waitFor({state:'visible'});
  assert.equal(await root.locator('.card-image-title').textContent(),'猛擊(痛擊)');
  assert.equal(await root.locator('#card-image-synergy-top20>h2').textContent(),'Ironclad Synergy Cards');
  await page.keyboard.press('Escape');
  await root.locator('#tools .search-clear').click();await root.locator('#card-BASH').waitFor();
  const cleared=await root.locator('#card-scroll tbody tr:not([hidden])').evaluateAll(rows=>[...new Set(rows.map(row=>row.dataset.characterPool))]);
  assert.deepEqual(cleared,['Ironclad']);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+': eight pool icons, isolated role/Colorless/Other filters, retained stats role, search, preview and no maximum emphasis.');
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
