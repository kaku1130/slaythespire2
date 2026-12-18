process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const images=require('../../data/cards/downloaded-card-images.json').cards;
const cards=new Map(require('../../data/cards/english-details.json').cards.map(c=>[c.id,c]));
const cardNamesZh=require('./card-display-names.cjs');
const expectedEffects={
  BREAK:'Deal 20 (30) damage. Apply 5 (7) Vulnerable.',
  THE_BALL:"Deal 10 damage. Increase this card's damage by 10 (15) this combat and give it to a random ally.",
  'mad-science-curious':'(Innate) Powers cost 1  less.'
};
const assets=require('../index/data-assets.cjs').load();
const {icons}=require('../../data/cards/source/wiki-note-icons.json');
const sources=Object.fromEntries(Object.entries(icons).filter(([,url])=>url).map(([key,url])=>[key,assets[url]]));
const buffs=Object.fromEntries(Object.keys(sources).filter(k=>k.startsWith('BD2|')).map(k=>[k.slice(4),sources[k]]));
const cardTargets={};
for(const key of Object.keys(sources).filter(k=>/^C2?\|/.test(k))){
  const href=require('./wiki-resource-links.cjs').resource('C2',key.split('|')[1],{character:'Ironclad'});
  if(href)(cardTargets[href]??=[]).push(sources[key]);
}
const items=[...require('../../data/relics/catalog.json').items,...require('../../data/potions/catalog.json').items];

async function verify(browser,width,touch){
  const context=await browser.newContext({offline:true,viewport:{width,height:touch?844:950},isMobile:touch,hasTouch:touch});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.locator('.site-nav>a[aria-label=Cards]').click();
  const frame=await (await page.locator('iframe[data-page=cards]').elementHandle()).contentFrame();
  const tip=frame.locator('#synergy-card-tooltip');
  const link=(from,to)=>frame.locator('#card-'+from+' .synergy-notes a[href="cards.html#card-'+to+'"]').first();
  const target=link('BASH','BREAK');
  const activate=el=>touch?el.tap():el.click();
  async function preview(anchor){
    const img=anchor.locator('img').first();
    if(touch)await img.tap();
    else {
      await page.mouse.move(4,100);
      await img.hover();
    }
    await tip.waitFor();
    assert.equal(await anchor.getAttribute('aria-expanded'),'true');
    assert.equal(await frame.locator('[aria-describedby=synergy-card-tooltip]').count(),1);
  }
  function searchLink(page,name){
    const q=name.includes(' ')?'"'+name+'"':name;
    return 'index.html#'+new URLSearchParams({page,q});
  }
  async function follow(icon,key,name){
    const previous=await frame.locator('#search').inputValue();
    const [next]=await Promise.all([page.waitForEvent('popup'),activate(icon)]);
    const destination=next.frameLocator('iframe[data-page="'+key+'"]');
    const input=destination.locator('#search');
    await input.waitFor();
    assert.equal(await input.inputValue(),name.includes(' ')?'"'+name+'"':name);
    await destination.locator('.synergy-entry:visible,.entry:visible').first().waitFor();
    await next.close();
    await page.bringToFront();
    assert.equal(await frame.locator('#search').inputValue(),previous);
    await dismiss();
  }
  const center=el=>el.evaluate(e=>{
    e.closest('.card-note')?.querySelector('.detail-toggle[aria-expanded=false]')?.click();
    e.scrollIntoView({block:'center'});
  });
  async function dismiss(){
    if(touch)await page.touchscreen.tap(6,250);
    else {
      await page.mouse.move(4,100);
      await page.keyboard.press('Escape');
    }
    await tip.waitFor({state:'hidden'});
  }
  async function checkName(en,zh){
    assert.equal(await tip.locator('.wiki-item-name [lang=en]').textContent(),en);
    assert.equal(await tip.locator('.wiki-item-name [lang=zh-Hant]').textContent(),zh);
  }
  async function checkUnderline(anchor){
    await anchor.hover();
    assert(await anchor.evaluate(link=>{
      const start=link.querySelector('.note-item-start'),icon=start.querySelector('img');
      const style=getComputedStyle(start);
      return style.display==='inline-block'&&style.textDecorationLine==='underline'&&
        style.textUnderlineOffset===getComputedStyle(link).textUnderlineOffset&&
        getComputedStyle(icon).textDecorationLine==='none';
    }),'Underline the entire name but leave the icon clear');
  }
  async function checkItem(from,file,id){
    const anchor=frame.locator('#card-'+from+' .synergy-notes a[href="'+file+'.html#'+id+'"]').first();
    const item=items.find(i=>i.id===id);
    await center(anchor);
    const icon=anchor.locator('.note-item-icon');
    const expected=sources[(file==='potions'?'P2|':'R2|')+item.nameEn];
    assert.equal(await icon.getAttribute('src'),expected);
    assert(await icon.evaluate(async img=>{
      await img.decode();
      const word=document.createRange();
      word.selectNodeContents(img.nextSibling);
      const text=word.getBoundingClientRect(),box=img.getBoundingClientRect();
      return box.width>0&&box.right<=text.left&&box.bottom>text.top&&box.top<text.bottom;
    }));
    if(!touch)await checkUnderline(anchor);
    await preview(anchor);
    assert.equal(await anchor.getAttribute('aria-expanded'),'true');
    const panel=tip.locator('.wiki-item-preview');
    await panel.waitFor();
    assert.equal(await anchor.getAttribute('aria-describedby'),'synergy-card-tooltip');
    assert.equal(await panel.locator('img').getAttribute('src'),expected);
    await panel.locator('img').evaluate(img=>img.decode());
    await checkName(item.nameEn,item.name);
    assert.equal(await panel.locator('.wiki-item-effect').textContent(),item.descEn);
    assert(await panel.evaluate(p=>{
      const b=p.getBoundingClientRect();
      return b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&p.scrollWidth<=p.clientWidth;
    }));
    assert.equal(context.pages().length,1);
    if(file!=='ancient')await page.screenshot({path:'assets/cards/previews/wiki-'+file+'-tooltip-'+width+'.png'});
    assert.equal(await panel.locator('a.note-action').getAttribute('href'),searchLink(file,item.nameEn));
    if(file==='relics')await follow(panel.locator('.note-action img'),'relic',item.nameEn);
    else await dismiss();
    assert.equal(await anchor.getAttribute('aria-expanded'),'false');
    await tip.waitFor({state:'hidden'});
    assert.equal(context.pages().length,1);
  }
  async function check(anchor,expected){
    await tip.waitFor();
    assert.equal(await anchor.getAttribute('aria-expanded'),'true');
    assert.equal(await anchor.getAttribute('target'),'_blank');
    const [id,slug]=(await anchor.getAttribute('href')).split('#card-')[1].split('--');
    const card=cards.get(id),variant=images[id].variants?.find(v=>v.slug===slug);
    const panel=tip.locator('.wiki-item-preview');
    assert.equal(await panel.locator('.wiki-card-art img').getAttribute('src'),expected);
    await panel.locator('.wiki-card-art img').evaluate(img=>img.decode());
    await checkName(card.name,cardNamesZh.get(id));
    if(id==='BREAK'){
      const icon=panel.locator('.wiki-item-effect .note-keyword-icon');
      assert.equal(await icon.getAttribute('src'),buffs.Vulnerable);
      assert(await icon.evaluate(async img=>{
        await img.decode();
        const box=img.getBoundingClientRect(),text=img.closest('.note-action').nextElementSibling.getBoundingClientRect();
        return box.width>0&&box.width<28&&box.right<=text.left&&box.bottom>text.top&&box.top<text.bottom;
      }));
    }
    assert((await panel.locator('.wiki-card-info').textContent()).includes(variant?.label||card.type));
    assert.equal(await panel.locator('.wiki-item-effect').textContent(),expectedEffects[slug||id]);
    assert(await panel.locator('.wiki-item-effect .note-upgrade').first().isVisible());
    const box=await tip.evaluate(node=>{
      const b=node.getBoundingClientRect();
      return {inside:b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,
        width:b.width,frameless:getComputedStyle(node).borderTopWidth==='0px'&&getComputedStyle(node).pointerEvents==='auto'};
    });
    assert(box.inside&&box.frameless&&box.width>100,JSON.stringify(box));
    if(!touch){
      const clear=await anchor.evaluate(a=>{
        const text=a.getBoundingClientRect();
        const preview=document.getElementById('synergy-card-tooltip').getBoundingClientRect();
        return preview.right<=text.left||preview.left>=text.right||preview.bottom<=text.top||preview.top>=text.bottom;
      });
      assert(clear,'The preview should leave room for the explanation');
      assert.equal(box.width,304);
    }
  }
  await target.waitFor({state:'attached'});
  if(width===1440){
    const result=await frame.locator('body').evaluate(async (body,{buffs,cardTargets,sources,rarities})=>{
      const keys=new Set();
      const cardIcons=new Set();
      const keywordIcons=new Set();
      const buffNames=new Set();
      const roots=[body,...Array.from(body.querySelectorAll('template[id^="reference-"]'),t=>t.content)];
      for(const root of roots){
        if(root.querySelector('.card-note [lang=zh-Hant]'))throw Error('Chinese name in Note text');
        if(root.querySelector('.card-note b:not([data-wiki-keyword])'))throw Error('Missing keyword preview');
        for(const term of root.querySelectorAll('.card-note [data-wiki-keyword]')){
          const key='wiki-keyword-'+term.dataset.wikiKeyword;
          const icon=term.querySelector('img')?.getAttribute('src');
          const preview=document.getElementById(key)?.content;
          if(!icon||icon!==preview?.querySelector('img')?.getAttribute('src'))throw Error(key);
          const name=preview.querySelector('.wiki-item-name [lang=en]')?.textContent;
          if(buffs[name]){
            if(icon!==buffs[name]&&icon!==sources['BD|'+name])throw Error('Wrong effect icon: '+name);
            buffNames.add(name);
          }
          keywordIcons.add(icon);
          keys.add(key);
        }
      }
      if(keywordIcons.size<2)throw Error('Expected distinct keyword icons');
      const colors=new Map(Object.entries(rarities).map(([key,hex])=>
        [key,'rgb('+hex.slice(1).match(/../g).map(n=>parseInt(n,16)).join(', ')+')']));
      for(const entry of body.querySelectorAll('.synergy-entry[data-rarity]')){
        const rarity=entry.dataset.rarity;
        if(!colors.has(rarity))colors.set(rarity,getComputedStyle(entry.querySelector('h2')).color);
      }
      for(const root of roots)for(const a of root.querySelectorAll('.card-note a[data-card-rarity],a[data-wiki-relic-rarity],a[data-wiki-potion-rarity]')){
        if(a.isConnected){
          const style=getComputedStyle(a);
          const rarity=a.dataset.cardRarity||a.dataset.wikiRelicRarity||a.dataset.wikiPotionRarity;
          if(style.color!==colors.get(rarity)||style.fontStyle!=='italic')throw Error('Unexpected '+rarity+' style: '+a.textContent);
        }
        if(a.hasAttribute('data-card-rarity')){
          const icon=a.querySelector('.note-item-start>.note-item-icon')?.getAttribute('src');
          const buff=a.dataset.noteBuff;
          const expected=buff?[buffs[buff],sources['BD|'+buff]]:cardTargets[a.getAttribute('href')];
          if(!icon||!expected?.includes(icon))throw Error(a.href);
          if(buff)buffNames.add(buff);
          else cardIcons.add(icon);
          keys.add('wiki-'+a.getAttribute('href').split('#')[1]);
          continue;
        }
        const kind=a.hasAttribute('data-wiki-relic-rarity')?'relic':'potion';
        const key='wiki-'+kind+'-'+a.getAttribute('href').split('#')[1];
        if(a.querySelector('.note-item-icon')?.getAttribute('src')!==document.getElementById(key).content.querySelector('img').getAttribute('src'))throw Error(key);
        keys.add(key);
      }
      const used=new Set(roots.flatMap(root=>Array.from(root.querySelectorAll('.card-note img'),i=>i.getAttribute('src'))));
      for(const [name,src] of Object.entries(sources)){
        if(!src||!used.has(src))throw Error('Missing Wiki icon '+name);
      }
      for(const src of new Set(Object.values(sources))){
        const img=new Image();
        img.src=src;
        await img.decode();
      }
      for(const key of keys){
        const t=document.getElementById(key)?.content;
        if(!t?.querySelector('.wiki-item-effect')?.textContent.trim()||!t.querySelector('.wiki-item-name [lang=en]')?.textContent.trim()||!t.querySelector('.wiki-item-name [lang=zh-Hant]')?.textContent.trim())throw Error(key);
        for(const action of t.querySelectorAll('.note-action')){
          if(!action.querySelector('img')||action.textContent.trim())throw Error('Only images should be actionable: '+key);
        }
        for(const icon of t.querySelectorAll('img')){
          if(!icon.closest('a.note-action[href^="index.html#page="][target="_blank"][rel~="noopener"]'))throw Error('Inactive icon: '+key);
        }
        const img=new Image();
        img.src=t.querySelector('img').getAttribute('src');
        await img.decode();
      }
      return {items:keys.size,cards:cardIcons.size,powers:buffNames.size,icons:new Set(Object.values(sources)).size};
    },{buffs,cardTargets,sources,rarities:require('./rarity-text-colors.cjs')});
    console.log(result.items+' distinct item previews, '+result.icons+' Wiki icons decoded offline');
    assert(result.items>0&&result.cards>4&&result.powers>0);
  }
  // Both meanings of Rupture occur in the same note and share a tooltip template.
  for(const buff of [true,false]){
    const anchor=frame.locator('#card-BLOODLETTING .card-note a[href$="#card-RUPTURE"]'+
      (buff?'[data-note-buff="Rupture"]':':not([data-note-buff])')).first();
    await center(anchor);
    const icon=anchor.locator('.note-item-icon');
    if(buff)assert.equal(await icon.getAttribute('src'),buffs.Rupture);
    else assert.equal(await icon.getAttribute('src'),sources['C2|Rupture']);
    await preview(anchor);
    const art=tip.locator('.wiki-item-preview > .note-action img');
    assert.equal(await art.getAttribute('src'),buff?buffs.Rupture:images.RUPTURE.base);
    assert.equal(await art.evaluate(img=>img.closest('a').getAttribute('href')),searchLink('cards','Rupture'));
    assert.equal(await tip.locator('.wiki-item-effect [href$="q=Strength"] img').getAttribute('src'),buffs.Strength);
    await dismiss();
  }
  const plating=frame.locator('#card-STONE_ARMOR [data-wiki-keyword=plating]').first();
  const search=frame.locator('#search');
  await center(plating);
  await preview(plating);
  assert.equal(await search.inputValue(),'');
  await checkName('Plating','鍍甲');
  assert.equal(await tip.locator('.wiki-item-name img').getAttribute('src'),buffs.Plating);
  assert.match(await tip.locator('.wiki-item-effect').innerText(),/gain Block.*reduced by 1/);
  assert.equal(await plating.getAttribute('aria-expanded'),'true');
  if(touch){
    await plating.locator('img').tap();
    await tip.waitFor({state:'hidden'});
  }else{
    await page.mouse.move(4,100);
    await tip.waitFor({state:'hidden'});
  }
  const block=frame.locator('#card-BASH [data-wiki-keyword=block]').first();
  await center(block);
  assert.equal(await block.evaluate(el=>getComputedStyle(el).color),'rgb(239, 200, 81)');
  await preview(block);
  await checkName('Block','格擋');
  for(const text of ['.wiki-item-name [lang=en]','.wiki-item-name [lang=zh-Hant]','.wiki-item-effect']){
    await activate(tip.locator(text));
    assert(await tip.isVisible(),'Text should leave the preview open');
    assert.equal(await search.inputValue(),'');
  }
  // A phone may redirect a tap in this padding to the nearby search icon.
  const box=await tip.boundingBox();
  if(touch)await page.touchscreen.tap(box.x+4,box.y+8);
  else await page.mouse.click(box.x+4,box.y+8);
  assert(await tip.isVisible(),'Padding should leave the preview open');
  assert.equal(await search.inputValue(),'');
  await follow(tip.locator('.wiki-item-name img'),'cards','Block');
  const swift=frame.locator('#card-ANGER a[data-wiki-enchantment][href$="enchantment-SWIFT"]').first();
  await center(swift);
  await preview(swift);
  await checkName('Swift','迅速');
  await dismiss();
  await checkItem('BASH','ancient','ARCHAIC_TOOTH');
  await checkItem('BASH','relics','PAPER_PHROG');
  await checkItem('BLOOD_WALL','potions','LUCKY_TONIC');
  for(const [id,tag,kind,en,zh] of [
    ['BASH','h3','relic','Relic','遺物'],
    ['PERFECTED_STRIKE',':is(h3,h4)','potion','Potion','藥水'],
    ['RAMPAGE','li','potion','Potion','藥水']
  ]){
    const trigger=frame.locator('#card-'+id+' .card-note '+tag+' [data-wiki-keyword='+kind+']').first();
    await center(trigger);
    await preview(trigger);
    await checkName(en,zh);
    assert.equal(await tip.locator('.wiki-item-name a').getAttribute('href'),searchLink(kind+'s',en));
    await dismiss();
  }
  for(const [from,id,removed] of [['ARMAMENTS','DISCOVERY','Exhaust.'],['TRUE_GRIT','TRUE_GRIT','at random']]){
    const anchor=link(from,id);
    await center(anchor);
    await preview(anchor);
    const effect=tip.locator('.wiki-item-effect');
    await effect.waitFor();
    assert.equal(await effect.locator('del').textContent(),removed);
    assert.equal(await effect.locator('del').evaluate(n=>getComputedStyle(n).textDecorationLine),'line-through');
    assert(!(await effect.textContent()).includes('(removed)'));
    if(id==='TRUE_GRIT')assert.equal(await effect.locator('.note-upgrade').textContent(),'(9)');
    await dismiss();
  }
  await center(target);
  if(!touch)await checkUnderline(target);
  await preview(target);
  if(touch){
    await check(target,images.BREAK.base);
    await page.screenshot({path:'assets/cards/previews/wiki-tooltip-'+width+'.png'});
    assert.equal(context.pages().length,1);
    await dismiss();
  }else{
    await check(target,images.BREAK.base);
    await page.screenshot({path:'assets/cards/previews/wiki-tooltip-'+width+'.png'});
    await page.mouse.move(0,0);
    await tip.waitFor({state:'hidden'});
    assert.equal(await target.getAttribute('aria-expanded'),'false');
    await target.focus();
    assert(!await tip.isVisible());
    await target.press('Enter');
    await check(target,images.BREAK.base);
    await target.press('Tab');
    assert(await tip.locator('.wiki-card-art').evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Escape');
    await tip.waitFor({state:'hidden'});
    assert(await target.evaluate(el=>el===document.activeElement));
    const multiplayer=link('HAVOC','THE_BALL');
    await center(multiplayer);
    await preview(multiplayer);
    await check(multiplayer,images.THE_BALL.base);
    await frame.locator('#card-filter-character button[value=Ironclad]').click();
    const variant=link('CREATIVE_AI','MAD_SCIENCE--mad-science-curious');
    await center(variant);
    await preview(variant);
    await check(variant,images.MAD_SCIENCE.variants.find(v=>v.slug==='mad-science-curious').base);
    await page.mouse.wheel(0,180);
    await tip.waitFor({state:'hidden'});
  }
  await center(target);
  await preview(target);
  await check(target,images.BREAK.base);
  await follow(tip.locator('.wiki-item-effect .note-keyword-icon'),'cards','Vulnerable');
  const bodySlam=link('BLOOD_WALL','BODY_SLAM');
  await center(bodySlam);
  await preview(bodySlam);
  await activate(tip.locator('.wiki-item-name [lang=zh-Hant]'));
  assert(await tip.isVisible());
  await follow(tip.locator('.wiki-card-art img'),'cards','Body Slam');
  assert.equal(context.pages().length,1);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS '+width+'px: Contents icons, previews and new-window searches');
}

(async()=>{
  fs.mkdirSync('assets/cards/previews',{recursive:true});
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  try{for(const width of [1440,390,320])await verify(browser,width,width<768);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
