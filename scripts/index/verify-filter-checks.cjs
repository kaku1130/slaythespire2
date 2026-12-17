process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const {items}=require('./site-navigation.cjs');
const menus={
 cards:'.card-filter-buttons',ancient:'.relic-ancient-menu',relic:'#relic-filter-category',
 monster:'.monster-filters',event:'.event-role-menu'
};

async function checkMark(button){
 const {name,accent,fill,style}=await button.evaluate(b=>{
  const badge=getComputedStyle(b,'::after');
  return {name:b.value||b.getAttribute('aria-label'),accent:getComputedStyle(b).borderTopColor,
   fill:badge.backgroundColor,style:[badge.content,badge.color,badge.width,badge.height,badge.borderRadius,
    badge.top,badge.right,badge.boxShadow,badge.pointerEvents]};
 });
 assert.equal(fill,accent,name+' check color');
 assert.equal(style[0],'"✓"',name);
 return style;
}

async function verify(browser,width){
 const mobile=width<600;
 const page=await browser.newPage({offline:true,viewport:{width,height:930},hasTouch:mobile,isMobile:mobile});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(15000);
 const click=locator=>mobile?locator.tap():locator.click();
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 let reference;
 for(const [key,label,file] of items){
  const link=page.locator('.site-nav>a[aria-label="'+label+'"]');
  if(await link.isVisible())await click(link);
  else{
   await click(page.locator('.game-info-dropdown>summary'));
   await click(page.locator('.game-info-menu a[aria-label="'+label+'"]'));
  }
  const frame=page.frameLocator('iframe[data-page="'+key+'"]:visible');
  await frame.locator('main#main-content').waitFor();
  await page.locator('#main-content[aria-busy=false]').waitFor();
  const preview=async(node,type)=>{
   // Selection marks extend outside the buttons. Include the surrounding gap.
   await node.scrollIntoViewIfNeeded();
   const box=await node.boundingBox();
   const clip={x:box.x-7,y:box.y-7,width:box.width+14,height:box.height+14};
   await page.screenshot({path:'assets/'+file.slice(0,-5)+'/previews/'+type+'-checks-'+width+'.png',clip});
  };
  if(menus[key]){
   const menu=frame.locator(menus[key]);
   const buttons=key==='cards'?menu.locator('button[aria-pressed=true]'):menu.locator('button');
   assert((await buttons.count())>0,label);
   for(const button of await buttons.all()){
    if(await button.getAttribute('aria-pressed')!=='true')await click(button);
    assert.equal(await button.getAttribute('aria-pressed'),'true',label);
    const style=await checkMark(button);
    if(key==='cards')reference=style;
    assert.deepEqual(style,reference,label);
   }
   if(key!=='cards'){
    await preview(menu,'menu');
    assert.equal(await menu.locator('button[aria-pressed=false]').evaluateAll(nodes=>nodes.filter(n=>getComputedStyle(n,'::after').content.includes('✓')).length),0);
   }
  }
  if(['ancient','relic','potion'].includes(key)){
   if(key==='relic')await click(frame.locator('#relic-filter-category button[value=Shop]'));
   const selector=key==='potion'?'.potion-rate-sort':'.relic-rate-sort';
   const role=frame.locator(selector+':visible').first();
   if(await role.getAttribute('aria-pressed')!=='true')await click(role);
   const selected=frame.locator(selector+'[aria-pressed=true]:visible').first();
   assert.deepEqual(await checkMark(selected),reference,label+' role sort');
   await preview(selected.locator('xpath=ancestor::dl[1]'),'roles');
  }
  assert(await frame.locator('main#main-content').evaluate(main=>main.ownerDocument.documentElement.scrollWidth<=main.ownerDocument.documentElement.clientWidth+1),label+' overflow');
  console.log('PASS',width,label);
 }
 assert.deepEqual(errors,[]);
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const width of [1440,390])await verify(browser,width);}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
