process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const cases=[
   {name:'desktop',width:1440,height:1100,touch:false,split:true},
   {name:'iPad Pro landscape',width:1366,height:1024,touch:true,split:true},
   {name:'iPad landscape',width:1194,height:834,touch:true,split:true},
   {name:'iPad mini landscape',width:1133,height:744,touch:true,split:true},
   {name:'iPad portrait',width:820,height:1180,touch:true,split:false},
   {name:'large iPad portrait',width:1024,height:1366,touch:true,split:false},
   {name:'narrow tablet landscape',width:1024,height:768,touch:true,split:false},
   {name:'phone portrait',width:390,height:844,touch:true,split:false},
   {name:'phone landscape',width:932,height:430,touch:true,split:false},
   {name:'wide phone landscape',width:1100,height:480,touch:true,split:false}
  ];
  for(const config of cases){
   const context=await browser.newContext({viewport:{width:config.width,height:config.height},hasTouch:config.touch,isMobile:config.touch});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(pathToFileURL(path.resolve('index.html')).href);
   await page.locator('.site-nav>a[aria-label=Cards]').click();
   const root=page.frameLocator('iframe[data-page=cards]');
   const bash=root.locator('#card-BASH .downloaded-card-image:not([hidden])');
   await bash.waitFor();
   const layout=await root.locator('#main-content').evaluate(main=>{
    const tools=document.getElementById('tools').getBoundingClientRect(),cards=document.getElementById('card-scroll').getBoundingClientRect();
    return{display:getComputedStyle(main).display,tools:tools.width/innerWidth,cards:cards.width/innerWidth,columns:getComputedStyle(document.querySelector('section[data-pool=Ironclad] tbody')).gridTemplateColumns.split(' ').length,menu:!document.getElementById('card-extra-filters').hidden};
   });
   if(config.split){
    assert.equal(layout.display,'grid',config.name);
    assert(Math.abs(layout.tools-.3)<.01&&Math.abs(layout.cards-.7)<.01,JSON.stringify(layout));
    assert.equal(layout.columns,3,config.name);
    assert(layout.menu,config.name+' expands desktop filters');
    const rightScroll=await root.locator('#card-scroll').evaluate(el=>{el.scrollTop=180;const moved=el.scrollTop;el.scrollTop=0;return moved});
    assert(rightScroll>100,config.name+' independent card scrolling');
   }else{
    assert(!(layout.display==='grid'&&Math.abs(layout.tools-.3)<.01),config.name+' keeps compact layout');
    assert(!layout.menu,config.name+' keeps collapsed menu');
   }
   await bash.click();
   const dialog=root.locator('#card-image-dialog');
   await dialog.waitFor({state:'visible'});
   const preview=await dialog.evaluate(el=>{const r=el.getBoundingClientRect();return{modal:el.matches(':modal'),left:r.left/innerWidth,width:r.width/innerWidth}});
   if(config.split){
    assert(!preview.modal&&Math.abs(preview.left-.3)<.01&&Math.abs(preview.width-.7)<.01,JSON.stringify(preview));
    await root.locator('#card-filter-type button[value=Skill]').click();
    const id=await dialog.getAttribute('data-card-id');
    assert.equal(await root.locator('#'+id).getAttribute('data-type'),'Skill',config.name+' left filters control open preview');
   }else assert(preview.modal,config.name+' retains modal preview');
   if(config.name==='iPad Pro landscape')await page.screenshot({path:'assets/cards/previews/wide-landscape-desktop.png'});
   await dialog.locator('#card-image-preview').click();
   await dialog.waitFor({state:'hidden'});
   assert.deepEqual(errors,[],config.name);
   console.log('PASS index.html '+config.name+' '+config.width+'x'+config.height+': '+(config.split?'desktop 30/70 panels, three cards, live filters and nonmodal preview':'compact layout and modal preview preserved'));
   await context.close();
  }
  const context=await browser.newContext({viewport:{width:820,height:1180},hasTouch:true,isMobile:true});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.locator('.site-nav>a[aria-label=Cards]').click();
  const root=page.frameLocator('iframe[data-page=cards]'),dialog=root.locator('#card-image-dialog');
  await root.locator('#card-BASH .downloaded-card-image:not([hidden])').click();
  assert(await dialog.evaluate(el=>el.matches(':modal')));
  await page.setViewportSize({width:1180,height:820});await dialog.waitFor({state:'hidden'});
  await root.locator('#card-BASH .downloaded-card-image:not([hidden])').click();assert(!await dialog.evaluate(el=>el.matches(':modal')));
  await page.setViewportSize({width:820,height:1180});await dialog.waitFor({state:'hidden'});
  await root.locator('#card-BASH .downloaded-card-image:not([hidden])').click();assert(await dialog.evaluate(el=>el.matches(':modal')));
  await dialog.locator('#card-image-preview').click();assert.deepEqual(errors,[]);
  console.log('PASS index.html live rotation: portrait modal / landscape desktop / portrait modal');await context.close();
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});