process.chdir(require('node:path').resolve(__dirname,'../..'));
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const snapshot=require('../../data/cards/spirenet-choice-stats.json');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
async function verifyPerformance(root,width){
 const panels=await root.locator('#synergy-list .spire-performance').evaluateAll(nodes=>nodes.map(panel=>{
  const card=panel.closest('.synergy-entry');
  const texts=selector=>Array.from(panel.querySelectorAll(selector),el=>el.textContent);
  return {id:card.dataset.synergyId,role:card.dataset.characterPool.toLowerCase(),
   title:panel.querySelector('.spire-metrics-heading>span').textContent,metrics:texts('.spire-metrics dt+dd'),
   rates:texts('.spire-acts dt+dd'),samples:texts('.spire-acts dd:last-child'),
   bars:Array.from(panel.querySelectorAll('.spire-track'),bar=>bar.style.getPropertyValue('--fill')),
   drift:panel.querySelector('.spire-drift').textContent};
 }));
 const pct=value=>value==null?'—':(value*100).toFixed(1)+'%';
 for(const panel of panels){
  assert.equal(panel.title,'Combat Stats');
  const data=snapshot.roles[panel.role].cards[panel.id],p=data.performance;
  assert.deepEqual(panel.metrics,[p.pickRate,p.pickWinRate,p.deckHoldRate,data.shopAffordBuyRate,data.smithPriorityRate,p.turnPlayRate].map(pct),panel.id);
  assert.deepEqual(panel.rates,data.actPickRate.map(pct),panel.id);
  assert.deepEqual(panel.samples,p.actPicked.map((n,i)=>n+'/'+p.actOffered[i]),panel.id);
  assert.deepEqual(panel.bars,data.actPickRate.map(n=>pct(n??0)),panel.id);
  assert.equal(panel.drift,p.actDrift==null?'Insufficient data':'Late − Early '+(p.actDrift>=0?'+':'')+(p.actDrift*100).toFixed(1)+'pp',panel.id);
 }
 assert.deepEqual([...new Set(panels.map(p=>p.role))].sort(),['defect','fool','ironclad','necrobinder','regent','silent']);
 for(const [role,{cards}] of Object.entries(snapshot.roles)){
  assert.deepEqual(panels.filter(p=>p.role===role).map(p=>p.id).sort(),Object.keys(cards).filter(id=>cards[id].performance).sort());
 }
 const sample=root.locator('#card-BATTLE_TRANCE .synergy-meta');
 assert.deepEqual(await sample.locator('.spire-metrics>div,.spire-acts>div,.spire-drift').evaluateAll(tiles=>
  tiles.map(tile=>getComputedStyle(tile).border)),Array(10).fill('1px solid rgb(52, 68, 84)'));
 assert.deepEqual(await sample.locator('.spire-metrics dt').allTextContents(),
  ['Pick Rate','Win Rate / Lift','Final Deck / Upgrade','Shop Buy Rate','Smith Rate','Play Rate']);
 assert.deepEqual(await sample.locator('.spire-metrics dd:last-child').allTextContents(),
  ['502/618','-2.3pp','506 runs · 39% upg.','102/215 · Avg 65G','122/1648','19.6 plays/run']);
 assert.deepEqual(await root.locator('#card-FORGOTTEN_RITUAL .spire-metrics dd:last-child').allTextContents(),
  ['38/612','+6.5pp','57 runs · 34% upg.','1/236 · Avg 65G','0/98','6.9 plays/run']);
 assert.deepEqual(await sample.locator('.spire-acts dt').allTextContents(),['A1','A2','A3']);
 await sample.evaluate(el=>el.scrollIntoView({block:'center'}));
 const layout=await sample.evaluate(el=>{
  const columns=selector=>getComputedStyle(el.querySelector(selector)).gridTemplateColumns.split(' ').length;
  const drift=el.querySelector('.spire-drift');
  const badge=drift.getBoundingClientRect();
  const ownRow=badge.top>drift.previousElementSibling.getBoundingClientRect().bottom;
  const acts=el.querySelector('.spire-acts'),first=acts.firstElementChild.getBoundingClientRect();
  const last=acts.lastElementChild.getBoundingClientRect(),metrics=el.querySelector('.spire-metrics').getBoundingClientRect();
  const aligned=matchMedia('(max-width:768px)').matches?badge.top>last.bottom:
   badge.top>last.bottom&&Math.abs(badge.bottom-metrics.bottom)<1&&Math.abs(first.top-metrics.top)<1;
  const matchesActs=aligned&&Math.abs(badge.height-first.height)<1&&[...el.querySelectorAll('.spire-acts>div')].every(row=>{
   const box=row.getBoundingClientRect();
   return box.left>=badge.left-1&&box.right<=badge.right+1&&Math.abs(box.height-first.height)<1;
  });
  const rows=[...el.querySelectorAll('.spire-performance dl>div')];
  const alignedMetrics=[...el.querySelectorAll('.spire-metrics>div')].every(tile=>{
   const [label,rate,detail]=[...tile.children].map(n=>n.getBoundingClientRect());
   if(matchMedia("(max-width:768px)").matches)return label.bottom<=rate.top&&rate.right<detail.left&&
    detail.top<rate.bottom&&detail.bottom<=rate.bottom+1;
   if(tile.parentElement.clientWidth>=290)return label.bottom<=rate.top&&rate.right<detail.left&&detail.top<rate.bottom;
   return label.bottom<=rate.top&&rate.bottom<=detail.top&&
    Math.abs(label.left-rate.left)<1&&Math.abs(rate.left-detail.left)<1;
  });
  const alignedActs=[...el.querySelectorAll('.spire-acts>div')].every(row=>{
   const [label,rate,detail]=[...row.children].map(n=>n.getBoundingClientRect());
   const center=box=>(box.top+box.bottom)/2;
   const labelFits=label.right<=rate.left&&Math.abs(center(label)-center(rate))<1;
   return labelFits&&rate.right<=detail.left&&
    Math.abs(center(rate)-center(detail))<1;
  });
  const tracksFirst=[...el.querySelectorAll('.spire-acts dt+dd')].every(dd=>{
   const track=dd.querySelector('.spire-track').getBoundingClientRect();
   const rate=dd.lastElementChild.getBoundingClientRect();
   return track.width>0&&track.right<=rate.left&&Math.abs(track.top+track.bottom-rate.top-rate.bottom)<2;
  });
  const colorsMatch=rows.every(row=>{
   const color=getComputedStyle(row.querySelector('dt+dd')).color;
   return [...row.querySelectorAll('dd,dd span')].every(n=>getComputedStyle(n).color===color);
  });
  const centered=[...el.querySelectorAll(".spire-heading > *")].every(item=>{
   if(!item.getClientRects().length)return true;
   const box=item.getBoundingClientRect(),row=item.parentElement.getBoundingClientRect();
   return Math.abs((box.left+box.right-row.left-row.right)/2)<1 && getComputedStyle(item).textAlign==="center";
  });
  const bodySize=getComputedStyle(el.closest('.synergy-notes')).fontSize;
  const textMatches=[...el.querySelectorAll('.spire-metrics dt+dd,.spire-acts dt button,.spire-acts dd,.spire-drift .spire-change')].every(n=>getComputedStyle(n).fontSize===bodySize)&&
   [...el.querySelectorAll('.spire-metrics dt button,.spire-metrics .spire-detail')].every(n=>parseFloat(getComputedStyle(n).fontSize)>=13);
  const largerTitles=[...el.querySelectorAll('.spire-heading>span:first-child')].every(n=>parseFloat(getComputedStyle(n).fontSize)===parseFloat(bodySize)+2);
  return {ownRow,centered,matchesActs,alignedMetrics,alignedActs,tracksFirst,colorsMatch,smith:getComputedStyle(el.querySelector('.spire-smith dd')).color,textMatches,largerTitles,panels:columns('.spire-performance'),columns:columns('.spire-metrics'),acts:new Set([...el.querySelectorAll('.spire-acts>div')].map(n=>n.getBoundingClientRect().left)).size,
   clickable:[...el.querySelectorAll('.spire-performance dl>div')].filter(tile=>getComputedStyle(tile).cursor==='pointer').length,
   pick:getComputedStyle(el.querySelector('.spire-pick dd')).color,
   bars:[...el.querySelectorAll('.spire-track')].every(t=>getComputedStyle(t,'::before').backgroundColor==='rgb(224, 82, 82)'),
   overflow:[...el.querySelectorAll('.spire-performance, .spire-performance *')].some(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1)};
 });
 await sample.screenshot({path:'assets/cards/previews/spirenet-performance-'+width+'.png'});
 const columns=width<=768?1:2,acts=1;
 assert.equal(await sample.locator('.spire-acts').evaluate(el=>el.parentElement.querySelector(".spire-heading").textContent),'Pick Rate');
 if(width<=768)assert(await sample.evaluate(el=>{
  const entry=el.closest('.synergy-entry'),outer=entry.getBoundingClientRect();
  const inset=entry.clientLeft+parseFloat(getComputedStyle(entry).paddingLeft);
  const panels=entry.querySelectorAll('.spire-performance>div,.card-note');
  return panels.length===3&&inset>=10&&[...panels].every(n=>{
   const box=n.getBoundingClientRect();
   return Math.abs(box.left-outer.left-inset)<1&&Math.abs(outer.right-box.right-inset)<1;
  });
 }),'Pick Rate, Combat Stats and Notes share the mobile card padding');
 if(width<=768)assert(await sample.evaluate(el=>{
  const notes=el.closest('.synergy-notes'),box=notes.getBoundingClientRect();
  const sections=[...notes.querySelectorAll('.card-note > section')];
  return sections.length>0&&sections.every(section=>{
   const rect=section.getBoundingClientRect();
   return rect.left-box.left>=14&&box.right-rect.right>=14;
  });
 }),'Mobile descriptions have space on both sides');
 assert(await sample.evaluate((el,mobile)=>{
  const pick=el.querySelector('.spire-acts'),combat=el.querySelector('.spire-metrics');
  const left=pick.parentElement.getBoundingClientRect(),right=combat.parentElement.getBoundingClientRect();
  if(mobile?left.bottom>=right.top:left.right>=right.left||left.top!==right.top)return false;
  return ['.spire-track','dt+dd>span:last-child','dd:last-child'].every(selector=>{
   const boxes=[...pick.querySelectorAll(selector)].map(n=>n.getBoundingClientRect());
   return boxes.length===3&&boxes.every(b=>Math.abs(b.right-boxes[0].right)<1&&Math.abs(b.width-boxes[0].width)<1);
  });
 },width<=768),'Pick Rate position and column alignment');
 assert.deepEqual(layout,{ownRow:true,centered:true,matchesActs:true,alignedMetrics:true,alignedActs:true,tracksFirst:true,colorsMatch:true,smith:'rgb(127, 255, 0)',textMatches:true,largerTitles:true,panels:width<=768?1:2,columns,acts,clickable:9,pick:'rgb(255, 123, 107)',bars:true,overflow:false},'Stats layout at '+width+'px');
 for(const [selector,count] of [['.spire-metrics',columns],['.spire-acts',acts]]){
  const gridFits=await sample.locator(selector).evaluate((grid,count)=>{
   const boxes=[...grid.children].map(tile=>tile.getBoundingClientRect());
   const rates=[...grid.querySelectorAll('dt+dd')].map(rate=>rate.getBoundingClientRect().top);
   const gap=parseFloat(getComputedStyle(grid).columnGap);
   const width=(grid.getBoundingClientRect().width-gap*(count-1))/count;
   return boxes.every((box,i)=>box.height>=44&&Math.abs(box.width-width)<1&&
    (i<count||box.top>=boxes[i-count].bottom)&&
    (i%count===0||box.left>=boxes[i-1].right&&box.top===boxes[i-1].top&&rates[i]===rates[i-1]));
  },count);
  assert(gridFits,selector+' has '+count+' equal-width columns at '+width+'px');
 }
 assert.equal(await root.locator('.spire-performance .spire-role,.spire-performance .spire-heading img').count(),0);
 console.log('PASS homepage '+width+' '+panels.length+' performance panels');
}
async function verifyDrift(root,width){
 const group=root.locator('[data-synergy-role=ironclad]');
 const order=()=>group.locator('.synergy-entry').evaluateAll(items=>items.map(e=>e.dataset.synergyId));
 const original=await order();
 const button=group.locator('button.spire-drift').filter({hasText:'Insufficient data'}).first();
 const press=async()=>{
  await button.evaluate(el=>el.scrollIntoView({block:'center'}));
  await (width<768?button.tap():button.click());
 };
 const icon=button.locator('.spire-sort-icon');
 async function checkDefault(){
  assert.equal(await button.getAttribute('aria-pressed'),'false');
  assert.equal(await button.getAttribute('title'),'Not sorted');
  assert.equal(await icon.isVisible(),false);
 }
 await checkDefault();
 for(const asc of [false,true]){
  await press();
  const sorted=await order();
  assert.notDeepEqual(sorted,original);
  const values=sorted.map(id=>snapshot.roles.ironclad.cards[id]?.performance?.actDrift);
  for(let i=1;i<values.length;i++){
   const a=values[i-1],b=values[i];
   assert(b==null||a!=null&&(asc?a<=b:a>=b),'signed drift, missing data last');
  }
  assert.equal(await button.getAttribute('data-direction'),asc?'ascending':'descending');
  assert.equal(await button.getAttribute('title'),asc?'Ascending':'Descending');
  assert(await icon.isVisible());
  assert.equal(await icon.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).d<0),asc);
  assert.equal(await button.getAttribute('aria-pressed'),'true');
  assert.equal(await button.evaluate(b=>getComputedStyle(b,'::after').content),'"✓"');
  assert(await button.evaluate(b=>{
   const heading=b.parentElement,act=heading.querySelector('.spire-acts>div');
   return heading.scrollWidth<=heading.clientWidth+1&&b.offsetWidth===act.parentElement.offsetWidth&&b.offsetHeight>=44;
  }));
 }
 await press();
 assert.deepEqual(await order(),original);
 await checkDefault();
 console.log('PASS '+width+'px Late − Early descending, ascending and original order');
}

async function verifyChecks(root,width){
 const tools=root.locator('#tools');
 await tools.locator('#card-filter-type button[value=Attack]').click();
 await tools.locator('#card-filter-rarity button[value=Common]').click();
 const row=root.locator('[data-synergy-role=ironclad] .synergy-entry:not([hidden]):has(.spire-pick)').first();
 if(!await row.locator('.spire-pick button').isVisible())await row.locator('.combat-toggle').click();
 await row.locator('.spire-pick button').click();
 const checks=await tools.evaluate(el=>{
  const mark=b=>{
   const style=getComputedStyle(b,'::after');
   return [style.content,style.color,style.backgroundColor,style.width,style.height,style.borderRadius,style.boxShadow,style.top,style.right];
  };
  const sort=mark(document.querySelector('.spire-performance button[aria-pressed=true]'));
  const menu=Array.from(el.querySelectorAll('.card-filter-buttons button'),button=>{
   if(button.getAttribute('aria-pressed')!=='true')button.click();
   return {value:button.value,color:getComputedStyle(button).borderTopColor,mark:mark(button)};
  });
  return {sort,menu};
 });
 await tools.screenshot({path:'assets/cards/previews/selected-filters-'+width+'.png'});
 assert.equal(checks.menu.length,14);
 assert.equal(checks.sort[2],'rgb(255, 218, 117)');
 for(const {value,color,mark} of checks.menu){
  const expected=checks.sort.slice();
  expected[2]=color;
  assert.deepEqual(mark,expected,value+' check matches its filter color');
 }
 console.log('PASS '+width+' all character, type and rarity checks match their filter colors');
}
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  for(const width of [390,1440]){
   const context=await browser.newContext({viewport:{width,height:1100},hasTouch:width===390,isMobile:width===390});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(pathToFileURL(path.resolve('index.html')).href);
   await page.locator('.site-nav>a[aria-label=Cards]').click();
   const root=page.frameLocator('iframe[data-page=cards]');
   await root.locator('#card-BASH').waitFor();
   const card=root.locator('#card-BATTLE_TRANCE');
   const details=card.locator('.detail-toggle'),combat=card.locator('.combat-toggle');
   assert.equal(await details.textContent(),String.fromCodePoint(0x1F4CB)+'Contents');
   const tap=button=>width===390?button.tap():button.click();
   for(const [button,content] of [[details,card.locator('.detail-toggle + *')],[combat,card.locator('.spire-metrics')]]){
    if(button===combat&&width===1440){assert(await content.isVisible());continue;}
    const arrow=()=>button.evaluate(el=>getComputedStyle(el,'::after').content.trim().replace(/"/g,'').trim());
    if(width===1440){
     assert(await content.isVisible());
     assert.equal(await arrow(),String.fromCodePoint(0x25b4));
     await tap(button);
    }
    assert(await content.isHidden());
    assert.equal(await arrow(),String.fromCodePoint(0x25be));
    await tap(button);assert(await content.isVisible());
    assert.equal(await arrow(),String.fromCodePoint(0x25b4));
    await tap(button);assert(await content.isHidden());
    assert.equal(await arrow(),String.fromCodePoint(0x25be));
    await tap(button);
   }
   await verifyPerformance(root,width);
   assert.equal(await root.locator('.card-choice-stats:not(.colorless-choice-stats)').count(),0);
   assert.equal(await root.locator('#card-STONE_ARMOR .spire-smith dt+dd').textContent(),'74.0%');
   assert.equal(await root.locator('#card-BASH .spire-pick dt+dd').textContent(),'—');
   assert.equal(await root.locator('#card-BASH [data-choice-sort="pick"]').getAttribute('data-rate'),null);
   assert.equal(await root.locator('#card-choice-sort button').count(),0);
   for(const size of width===1440?[1920,1025,1280]:[320]){
    await page.setViewportSize({width:size,height:1100});
    await verifyPerformance(root,size);
   }
   await verifyDrift(root,width===1440?1280:320);
   const search=root.locator('#search'),bash=root.locator('#card-BASH');
   assert((await bash.locator('.synergy-notes').textContent()).includes('Synergies'));
   for(const query of ['Synergies','damage','Ironclad','\u6613\u50b7','Bash']){
    await search.fill(query);
    await bash.waitFor({state:['Synergies','Ironclad'].includes(query)?'hidden':'visible',timeout:5000});
   }
   console.log('PASS card-only search',width);
   await search.fill('');
   await root.locator('#card-BATTLE_TRANCE').waitFor();
   await verifyChecks(root,width===1440?1280:320);
   assert.deepEqual(errors,[]);await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
