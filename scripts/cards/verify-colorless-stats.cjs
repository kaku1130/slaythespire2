process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const snapshot=require('../../data/cards/spirenet-choice-stats.json');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:1100},offline:true,isMobile:width===390,hasTouch:width===390}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.locator('.site-nav>a[aria-label=Cards]').click();const root=page.frameLocator('iframe[data-page=cards]');
  await root.locator('#card-BASH').waitFor();await root.locator('#card-filter-character button[value=Colorless]').click();
  assert.equal(await root.locator('#card-BASH h2 [lang=zh-Hant]').textContent(),'痛擊');
  const tables=await root.locator('.colorless-choice-stats').evaluateAll(tables=>tables.map(table=>({id:table.dataset.cardId,heads:[...table.querySelectorAll('[role=rowheader]')].map(head=>head.dataset.role),cells:[...table.querySelectorAll('[role=cell]')].map(cell=>({role:cell.dataset.role,text:cell.textContent,tooltip:cell.title}))})));
  assert(tables.length>50);
  for(const table of tables){assert.deepEqual(table.heads,['ironclad','silent','regent','necrobinder','defect','fool']);for(const cell of table.cells){const stats=snapshot.roles[cell.role]?.cards[table.id],rate=stats?.shopAffordBuyRate;const available=Number.isFinite(rate)&&Number.isFinite(stats.shopBought)&&Number.isFinite(stats.shopOffered);assert.equal(cell.text,available?Math.round(rate*100)+'%':'—');assert.equal(cell.tooltip,available?stats.shopBought+'/'+stats.shopOffered:'尚無資料');}}
  for(const role of ['ironclad','silent','regent','necrobinder','defect','fool']){
   const button=root.locator('#synergy-list .synergy-entry:visible button[data-choice-sort=colorless-'+role+']').first();await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');
   const rates=await root.locator('section[data-synergy-role=colorless] .synergy-entry:not([hidden])').evaluateAll((rows,role)=>rows.map(row=>{const raw=row.querySelector('[role=cell][data-role='+role+']')?.getAttribute('data-rate');return raw==null?null:Number(raw);}),role);
   let previous=Infinity,missing=false;for(const rate of rates){if(rate===null){missing=true;continue;}assert(!missing&&rate<=previous,role+' percentage descending');previous=rate;}
  }
  const target=root.locator('#card-ETERNAL_ARMOR');await target.scrollIntoViewIfNeeded();
  const ironclad=target.locator('[role=cell][data-role=ironclad]');assert.equal(await ironclad.textContent(),'74%');assert.equal(await ironclad.getAttribute('title'),'89/171');await ironclad.hover();
  await target.locator('.colorless-choice-stats img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
  assert.equal(await target.locator('.colorless-choice-stats [data-stat=picked],.colorless-choice-stats [data-stat=upgraded]').count(),0);
  const preview=target.locator('.colorless-choice-stats');
  assert.equal(await preview.locator('[role=cell][data-role=ironclad]').textContent(),'74%');assert.equal(await preview.locator('[role=cell][data-role=ironclad]').getAttribute('title'),'89/171');
  fs.mkdirSync('assets/cards/previews',{recursive:true});
  for(const size of width===390?[390,320]:[1440,768]){
   await page.setViewportSize({width:size,height:1100});
   await preview.evaluate(el=>el.scrollIntoView({block:'center'}));
   const invalid=await root.locator('.colorless-choice-stats').evaluateAll((tables,cols)=>tables.filter(table=>{
    const rows=[...table.querySelectorAll('[role=row]')];
    if(rows.length!==6||table.scrollWidth>table.clientWidth+1)return true;
    return rows.some((row,i)=>{
     const box=row.getBoundingClientRect(),head=row.querySelector('[role=rowheader]');
     const icon=head.querySelector('img').getBoundingClientRect(),cell=row.querySelector('[role=cell]').getBoundingClientRect();
     const first=rows[i-i%cols].getBoundingClientRect();
     return head.textContent.trim()||!head.getAttribute('aria-label')||box.height<44||
      row.scrollWidth>row.clientWidth+1||icon.width<=0||icon.right>=cell.left||
      Math.abs(icon.top+icon.bottom-cell.top-cell.bottom)>2||box.top!==first.top||
      (i>=cols&&box.top<rows[i-cols].getBoundingClientRect().bottom);
    });
   }).map(table=>table.dataset.cardId),size>=768?6:3);
   assert.deepEqual(invalid,[],'Colorless icon and percentage layout at '+size+'px');
   await page.screenshot({path:'assets/cards/previews/colorless-stats-'+size+'.png'});
  }
  await root.locator('#card-filter-character button[value=Ironclad]').click();assert.equal(await root.locator('#card-STONE_ARMOR .spire-smith dt+dd').textContent(),'74.0%');
  assert.deepEqual(errors,[]);await page.close();console.log('PASS '+width+': six role icons, all colorless percentages/tooltips, Eternal Armor 74% / 89/171, preview layout and class smith rate.');
 }
}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
