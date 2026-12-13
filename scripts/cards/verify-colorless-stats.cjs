process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const snapshot=require('../../data/cards/spirenet-choice-stats.json');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:1100}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.locator('.site-nav>a[aria-label=Cards]').click();const root=page.frameLocator('iframe[data-page=cards]');
  await root.locator('#card-BASH').waitFor();await root.locator('#card-filter-character button[value=Colorless]').click();
  assert.equal(await root.locator('#card-BASH .detail-name-zh').textContent(),'痛擊');
  const order=await root.locator('.card-detail>.card-choice-stats').evaluateAll(tables=>tables.every(table=>table.previousElementSibling.matches('.card-metadata-filters')&&table.previousElementSibling.previousElementSibling.matches('.downloaded-card-art')&&table.previousElementSibling.previousElementSibling.previousElementSibling.matches('.downloaded-card-heading')));
  assert(order,'Card art is immediately below the Chinese name');
  const tables=await root.locator('.colorless-choice-stats').evaluateAll(tables=>tables.map(table=>({id:table.dataset.cardId,heads:[...table.querySelectorAll('[role=columnheader]')].map(head=>head.dataset.role),cells:[...table.querySelectorAll('[role=cell]')].map(cell=>({role:cell.dataset.role,text:cell.textContent,tooltip:cell.title}))})));
  assert(tables.length>50);
  for(const table of tables){assert.deepEqual(table.heads,['ironclad','silent','regent','necrobinder','defect','fool']);for(const cell of table.cells){const stats=snapshot.roles[cell.role]?.cards[table.id],rate=stats?.shopAffordBuyRate;const available=Number.isFinite(rate)&&Number.isFinite(stats.shopBought)&&Number.isFinite(stats.shopOffered);assert.equal(cell.text,available?Math.round(rate*100)+'%':'—');assert.equal(cell.tooltip,available?stats.shopBought+'/'+stats.shopOffered:'尚無資料');}}
  for(const role of ['ironclad','silent','regent','necrobinder','defect','fool']){
   const button=root.locator('#card-scroll tr:not([hidden]) button[data-choice-sort=colorless-'+role+']').first();await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');
   const rates=await root.locator('section[data-pool=Colorless] tbody tr:not([hidden])').evaluateAll((rows,role)=>rows.map(row=>{const raw=row.querySelector('[role=cell][data-role='+role+']')?.getAttribute('data-rate');return raw==null?null:Number(raw);}),role);
   let previous=Infinity,missing=false;for(const rate of rates){if(rate===null){missing=true;continue;}assert(!missing&&rate<=previous,role+' percentage descending');previous=rate;}
  }
  const target=root.locator('#card-ETERNAL_ARMOR');await target.scrollIntoViewIfNeeded();
  const ironclad=target.locator('[role=cell][data-role=ironclad]');assert.equal(await ironclad.textContent(),'74%');assert.equal(await ironclad.getAttribute('title'),'89/171');await ironclad.hover();
  await target.locator('.colorless-choice-stats img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
  assert.equal(await target.locator('.colorless-choice-stats [data-stat=picked],.colorless-choice-stats [data-stat=upgraded]').count(),0);
  await target.locator('.detail-name-zh').click();await root.locator('#card-image-dialog').waitFor({state:'visible'});
  const preview=root.locator('#card-image-choice-stats .colorless-choice-stats');assert.equal(await preview.locator('[role=columnheader]').count(),6);
  await preview.locator('button[data-choice-sort=colorless-ironclad]').click();assert.equal(await preview.locator('button[data-choice-sort=colorless-ironclad]').getAttribute('aria-pressed'),'true');
  assert.equal(await target.locator('button[data-choice-sort=colorless-ironclad]').getAttribute('aria-pressed'),'true');
  assert.equal(await preview.locator('.choice-stats-header').evaluate(row=>row.getBoundingClientRect().height<50),true);
  assert.equal(await preview.locator('[role=cell][data-role=ironclad]').textContent(),'74%');assert.equal(await preview.locator('[role=cell][data-role=ironclad]').getAttribute('title'),'89/171');
  const geometry=await preview.evaluate(table=>({cols:getComputedStyle(table.querySelector('.choice-stats-values')).gridTemplateColumns.split(' ').length,overflow:[...table.querySelectorAll('[role=cell]')].some(cell=>cell.scrollWidth>cell.clientWidth+1)}));assert.equal(geometry.cols,6);assert(!geometry.overflow);
  fs.mkdirSync('assets/cards/previews',{recursive:true});await page.screenshot({path:'assets/cards/previews/colorless-stats-'+width+'.png'});
  await page.keyboard.press('Escape');await root.locator('#card-filter-character button[value=Ironclad]').click();assert.equal(await root.locator('#card-STONE_ARMOR [role=cell][data-stat=upgraded]').textContent(),'526(74.0%)');
  assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+': six role icons, all colorless percentages/tooltips, Eternal Armor 74% / 89/171, preview layout and unchanged class smith table.');
 }
}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
