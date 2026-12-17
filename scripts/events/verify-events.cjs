process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const catalog=require('../../data/events/catalog.json');
const convert=require('./vendor/opencc-cn2t.cjs').Converter({from:'cn',to:'tw'});
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  for(const mode of ['file','website'])for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:1100},offline:true});
   if(mode==='website')await context.route('http://events.test/**',route=>{
    const file=path.resolve('.'+decodeURIComponent(new URL(route.request().url()).pathname));
    assert(!path.relative(process.cwd(),file).startsWith('..'));
    return route.fulfill({body:fs.readFileSync(file),contentType:{'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon'}[path.extname(file)]||'application/octet-stream'});
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(mode==='file'?pathToFileURL(path.resolve('index.html')).href:'http://events.test/index.html');
   assert.deepEqual(await page.locator('.site-nav>a').evaluateAll(links=>links.map(link=>link.getAttribute('aria-label'))),['Ancient','Cards','Relics','Potions','Monster','Events']);
   assert.equal(await page.locator('.game-info-menu a[aria-label=Events]').count(),0);
   await page.locator('.site-nav>a[aria-label=Events]').click();
   const root=page.frameLocator('iframe[data-page=event]');
   await root.locator('#main-content[data-event-role=ironclad]').waitFor();
   assert.equal(await page.locator('.site-nav>a[aria-label=Events]').getAttribute('aria-current'),'page');
   assert.equal(await root.locator('body>.site-header').isVisible(),false);
   assert.equal(await root.locator('#event-act,#event-mode,#event-sort,select').count(),0);
   assert.equal(await root.locator('.event-role-menu button span').count(),0);
   assert.equal(await root.locator('.event-role-menu button').evaluateAll(buttons=>buttons.every(button=>button.textContent.trim()==='')),true);
   assert.equal(await root.locator('[lang=zh-Hans]').count(),0);
   assert.equal(await root.locator('.event-tools>:first-child').getAttribute('class'),'event-filter-row');
   await root.locator('.event-role-menu img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
   for(const [role,data] of Object.entries(catalog.roles)){
    await root.locator('button[data-event-role='+role+']').click();
    assert.equal(await root.locator('button[data-event-role='+role+']').getAttribute('aria-pressed'),'true');
    assert.equal(await root.locator('.event-role-panel:visible').count(),1);
    assert.equal(await root.locator('.event-card:visible').count(),data.events.length);
    assert.equal(await root.locator('#event-source-link').getAttribute('href'),data.source);
    const names=await root.locator('.event-role-panel[data-role='+role+'] .event-card h2>[lang=zh-Hant]').allTextContents();
    const actOrder=['第一幕','第二幕','第三幕','全幕共享'];
    const expectedEvents=[...data.events].sort((a,b)=>actOrder.indexOf(a.act_label)-actOrder.indexOf(b.act_label)||a.en.localeCompare(b.en,'en'));
    assert.deepEqual(names,expectedEvents.map(event=>convert(event.zh)));
    const acts=await root.locator('.event-role-panel[data-role='+role+'] .event-card').evaluateAll(cards=>cards.map(card=>card.dataset.act));
    assert.deepEqual(acts,expectedEvents.map(event=>event.act_label));
    const records=await root.locator('.event-role-panel[data-role='+role+'] .event-card').evaluateAll(cards=>cards.map(card=>({id:card.dataset.eventId,visits:Number(card.dataset.visits),stages:[...card.querySelectorAll('.event-stage')].map(stage=>({id:stage.dataset.stage,options:[...stage.querySelectorAll('.event-option')].map(option=>({key:option.dataset.optionKey,value:Number(option.querySelector('.event-option-share').dataset.value)}))})),})));
    for(const record of records){
     const expected=data.events.find(event=>event.id===record.id);assert(expected);assert.equal(record.visits,expected.visits);
     assert.deepEqual(record.stages,expected.stages.map(stage=>({id:stage.id,options:stage.options.map(option=>({key:option.key,value:option.visit_share}))})));
    }

   }
   const search=root.locator('#search');
   await search.fill('這個還是那個');
   await root.locator('.event-role-panel:visible .event-card[data-event-id=SLIPPERY_BRIDGE]').waitFor({state:'hidden'});
   assert.equal(await root.locator('.event-card:visible').count(),1);
   await search.fill('SLIPPERY_BRIDGE');
   await root.locator('.event-role-panel:visible .event-card[data-event-id=THIS_OR_THAT]').waitFor({state:'hidden'});
   assert.equal(await root.locator('.event-card:visible').count(),1);
   assert.equal(await root.locator('.event-card:visible .event-distribution').count(),1);
   await search.fill('no-such-event-987654');await root.locator('#event-empty').waitFor({state:'visible'});
   await root.locator('.search-clear').click();
   await root.locator('button[data-event-role=ironclad]').click();
   assert.equal(await root.locator('.event-card:visible').count(),61);
   const overflow=await root.locator('main').evaluate(main=>[main,...main.querySelectorAll('.event-card:not([hidden])')].filter(el=>el.getClientRects().length&&el.scrollWidth>el.clientWidth+1).map(el=>el.className));
   assert.deepEqual(overflow,[]);
   assert.equal(await root.locator('.event-role-panel:visible .events-grid').evaluate(grid=>getComputedStyle(grid).gridTemplateColumns.split(' ').length),1);
   const scroll=await root.locator('main').evaluate(main=>{
    const scroller=document.querySelector('.site-page-scroll')||document.scrollingElement;
    const before=main.querySelector('.event-card').getBoundingClientRect().top;
    scroller.scrollTop=600;
    return {moved:before-main.querySelector('.event-card').getBoundingClientRect().top,mainOverflow:getComputedStyle(main).overflowY};
   });
   assert(scroll.moved>500);assert.equal(scroll.mainOverflow,'visible');
   const pinned=await root.locator('.event-tools').boundingBox();
   assert(pinned.y>=0&&pinned.y<200);
   await root.locator('main').evaluate(()=>{const scroller=document.querySelector('.site-page-scroll')||document.scrollingElement;scroller.scrollTop+=400;});
   const after=await root.locator('.event-tools').boundingBox();
   assert(Math.abs(pinned.y-after.y)<1,'role and search controls stay at the top');
   await root.locator('main').evaluate(()=>{const scroller=document.querySelector('.site-page-scroll')||document.scrollingElement;scroller.scrollTop=0;});

   const icon=await page.locator('.site-nav>a[aria-label=Events] img').getAttribute('src');
   assert.equal(icon,'data:image/webp;base64,'+fs.readFileSync('assets/relics/icons/categories/event.png').toString('base64'));
   if(mode==='file'){
    fs.mkdirSync('assets/events/previews',{recursive:true});
    await page.screenshot({path:'assets/events/previews/events-home-'+width+'.png'});
   }
   await page.locator('.site-nav>a[aria-label=Monster]').click();await page.frameLocator('iframe[data-page=monster]').locator('.monster-card').first().waitFor();
   await page.locator('.site-nav>a[aria-label=Events]').click();await root.locator('.event-card').first().waitFor();
   assert.deepEqual(errors,[]);assert.equal(await page.locator('iframe:not([hidden])').count(),1);
   console.log('PASS '+mode+' '+width+': homepage navigation, five roles, all events/stages/option shares, Traditional Chinese, search, repeat distributions, single-column layout and sticky controls.');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
