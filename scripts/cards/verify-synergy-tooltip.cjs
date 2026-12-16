process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const images=require('../../data/cards/downloaded-card-images.json').cards;
const assets=require('./data-assets.cjs').load();
const items=[...require('../../data/relic/catalog.json').items,...require('../../data/potion/catalog.json').items];

async function verify(browser,width,touch){
  const context=await browser.newContext({offline:true,viewport:{width,height:touch?844:950},isMobile:touch,hasTouch:touch});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(6500);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  const frame=page.frameLocator('iframe[data-page=cards]');
  const tip=frame.locator('#synergy-card-tooltip');
  const link=(from,to)=>frame.locator('#card-'+from+' .synergy-notes a[href="cards.html#card-'+to+'"]').first();
  const target=link('BASH','BREAK');
  const center=el=>el.evaluate(e=>e.scrollIntoView({block:'center'}));
  const session=touch?await context.newCDPSession(page):null;
  async function preview(anchor){
    if(!touch)await page.mouse.move(0,0);
    await center(anchor);
    await anchor.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
    if(!touch)return anchor.hover();
    const b=await anchor.boundingBox();
    const point=await anchor.evaluate(el=>{
      const whole=el.getBoundingClientRect(),line=el.getClientRects()[0];
      return {x:line.left-whole.left+line.width/2,y:line.top-whole.top+line.height/2};
    });
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+point.x,y:b.y+point.y}]});
    await tip.waitFor();
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function dismiss(){
    if(touch)await page.touchscreen.tap(6,250);
    else await page.keyboard.press('Escape');
    await tip.waitFor({state:'hidden'});
  }
  async function checkItem(from,file,id){
    const anchor=frame.locator('#card-'+from+' .synergy-notes a[href="'+file+'.html#'+id+'"]').first();
    const item=items.find(i=>i.id===id);
    await preview(anchor);
    const panel=tip.locator('.wiki-item-preview');
    await panel.waitFor();
    assert.equal(await anchor.getAttribute('aria-describedby'),'synergy-card-tooltip');
    assert.equal(await panel.locator('img').getAttribute('src'),assets[item.imagePath]);
    await panel.locator('img').evaluate(img=>img.decode());
    assert.equal(await panel.locator('.wiki-item-name').textContent(),item.nameEn+item.name);
    assert.equal(await panel.locator('.wiki-item-effect').textContent(),item.descEn);
    assert(await panel.evaluate(p=>{
      const b=p.getBoundingClientRect();
      return b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&p.scrollWidth<=p.clientWidth;
    }));
    assert.equal(context.pages().length,1);
    if(file!=='ancient')await page.screenshot({path:'assets/cards/previews/wiki-'+file+'-tooltip-'+width+'.png'});
    await dismiss();
  }
  async function check(anchor,expected){
    await tip.waitFor();
    assert.equal(await anchor.getAttribute('aria-describedby'),'synergy-card-tooltip');
    assert.equal(await tip.locator('img').getAttribute('src').then(src=>src.split('?')[0]),expected);
    await tip.locator('img').evaluate(img=>img.decode());
    const box=await tip.evaluate(node=>{
      const b=node.getBoundingClientRect();
      return {inside:b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,
        width:b.width,frameless:getComputedStyle(node).borderTopWidth==='0px'&&getComputedStyle(node).pointerEvents==='none'};
    });
    assert(box.inside&&box.frameless&&box.width>100,JSON.stringify(box));
    if(!touch){
      const {cardWidth,clear}=await anchor.evaluate(a=>{
        const text=a.closest('section').getBoundingClientRect();
        const preview=document.getElementById('synergy-card-tooltip').getBoundingClientRect();
        const cardWidth=a.closest('.synergy-layout').querySelector('.synergy-images').getBoundingClientRect().width;
        return {cardWidth,clear:preview.right<=text.left||preview.left>=text.right};
      });
      assert(clear,'The preview should leave room for the explanation');
      assert(Math.abs(box.width-cardWidth)<1);
    }
  }
  await target.waitFor();
  if(width===1440){
    const result=await frame.locator('body').evaluate(async body=>{
      const keys=new Set();
      const roots=[body,...Array.from(body.querySelectorAll('template[id^="reference-"]'),t=>t.content)];
      for(const root of roots)for(const a of root.querySelectorAll('a[data-wiki-relic-rarity],a[data-wiki-potion-rarity]')){
        const kind=a.hasAttribute('data-wiki-relic-rarity')?'relic':'potion';
        keys.add('wiki-'+kind+'-'+a.getAttribute('href').split('#')[1]);
      }
      for(const key of keys){
        const t=document.getElementById(key)?.content;
        if(!t?.querySelector('.wiki-item-effect')?.textContent.trim()||!t.querySelector('.wiki-item-name span')?.textContent)throw Error(key);
        const img=new Image();
        img.src=t.querySelector('img').getAttribute('src');
        await img.decode();
      }
      return keys.size;
    });
    console.log(result+' distinct item previews decoded offline');
    assert(result>0);
  }
  await checkItem('BASH','ancient','ARCHAIC_TOOTH');
  await checkItem('BASH','relics','PAPER_PHROG');
  await checkItem('BLOOD_WALL','potions','LUCKY_TONIC');
  await preview(target);
  if(touch){
    await check(target,images.BREAK.base);
    await page.screenshot({path:'assets/cards/previews/wiki-tooltip-'+width+'.png'});
    assert.equal(context.pages().length,1);
    await dismiss();
  }else{
    await check(target,images.BREAK.base);
    await page.screenshot({path:'assets/cards/previews/wiki-tooltip-'+width+'.png'});
    await frame.locator('#card-BASH .synergy-notes a[href="ancient.html#ancient-orobas"]').first().hover();
    await tip.waitFor({state:'hidden'});
    assert.equal(await target.getAttribute('aria-describedby'),null);
    await link('BASH','BASH').focus();
    await page.keyboard.press('Tab');
    await check(target,images.BREAK.base);
    await page.keyboard.press('Escape');
    await tip.waitFor({state:'hidden'});
    const multiplayer=link('HAVOC','THE_BALL');
    await center(multiplayer);
    await multiplayer.hover();
    await check(multiplayer,images.THE_BALL.base);
    await frame.locator('#card-filter-character button[value=Ironclad]').click();
    const variant=link('CREATIVE_AI','MAD_SCIENCE--mad-science-curious');
    await center(variant);
    await variant.hover();
    await check(variant,images.MAD_SCIENCE.variants.find(v=>v.slug==='mad-science-curious').base);
    await page.mouse.wheel(0,180);
    await tip.waitFor({state:'hidden'});
  }
  await center(target);
  const [popup]=await Promise.all([page.waitForEvent('popup'),touch?target.tap():target.click()]);
  await popup.waitForLoadState();
  assert.equal(popup.url(),pathToFileURL(path.resolve('cards.html')).href+'#card-BREAK');
  await tip.waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS '+width+'px: base card tooltip, dismissal and original new-tab link');
}

(async()=>{
  fs.mkdirSync('assets/cards/previews',{recursive:true});
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  try{for(const width of [1440,390,320])await verify(browser,width,width<768);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
