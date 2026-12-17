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
   title:panel.querySelector('.spire-heading').textContent,metrics:texts('.spire-metrics dt+dd'),
   rates:texts('.spire-acts dt+dd'),samples:texts('.spire-acts dd:last-child'),
   bars:Array.from(panel.querySelectorAll('.spire-track'),bar=>bar.style.getPropertyValue('--fill')),
   drift:panel.querySelector('.spire-acts').previousElementSibling.lastElementChild.textContent};
 }));
 const pct=value=>value==null?'—':(value*100).toFixed(1)+'%';
 for(const panel of panels){
  assert.equal(panel.title,'Pick, Deck & Combat Stats');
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
 assert.deepEqual(await sample.locator('.spire-metrics dt').allTextContents(),
  ['Pick Rate','Win Rate on Pick / Lift','Final Deck / Upgrade','Shop Buy Rate','Campfire Smith Rate','Turn Play Rate']);
 assert.deepEqual(await sample.locator('.spire-metrics dd:last-child').allTextContents(),
  ['502/618','-2.3pp','506 runs · 39% upg.','102/215 · Avg 65G','122/1648','19.6 plays/run']);
 assert.deepEqual(await root.locator('#card-FORGOTTEN_RITUAL .spire-metrics dd:last-child').allTextContents(),
  ['38/612','+6.5pp','57 runs · 34% upg.','1/236 · Avg 65G','0/98','6.9 plays/run']);
 assert.deepEqual(await sample.locator('.spire-acts dt').allTextContents(),['Act 1','Act 2','Act 3']);
 await sample.evaluate(el=>el.scrollIntoView({block:'center'}));
 const layout=await sample.evaluate(el=>{
  const columns=selector=>getComputedStyle(el.querySelector(selector)).gridTemplateColumns.split(' ').length;
  const drift=el.querySelector('.spire-drift');
  const badge=drift.getBoundingClientRect();
  const ownRow=badge.top>drift.previousElementSibling.getBoundingClientRect().bottom;
  const matchesActs=[...el.querySelectorAll('.spire-acts>div')].every(row=>{
   const box=row.getBoundingClientRect();
   return Math.abs(box.left-badge.left)<1&&Math.abs(box.width-badge.width)<1&&Math.abs(box.height-badge.height)<1;
  });
  const rows=[...el.querySelectorAll('.spire-performance dl>div')];
  const stackedMetrics=[...el.querySelectorAll('.spire-metrics>div')].every(tile=>{
   const [label,rate,detail]=[...tile.children].map(n=>n.getBoundingClientRect());
   return label.bottom<=rate.top&&rate.bottom<=detail.top&&
    Math.abs(label.left-rate.left)<1&&Math.abs(rate.left-detail.left)<1;
  });
  const twoRows=[...el.querySelectorAll('.spire-acts>div')].every(row=>{
   const [label,rate,detail]=[...row.children].map(n=>n.getBoundingClientRect());
   const center=box=>(box.top+box.bottom)/2;
   return label.bottom<=Math.min(rate.top,detail.top)&&rate.right<=detail.left&&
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
   const box=item.getBoundingClientRect(),row=item.parentElement.getBoundingClientRect();
   return Math.abs((box.left+box.right-row.left-row.right)/2)<1 && getComputedStyle(item).textAlign==="center";
  });
  const bodySize=getComputedStyle(el.closest('.synergy-notes')).fontSize;
  const textMatches=[...el.querySelectorAll('.spire-metrics dt+dd,.spire-acts dt button,.spire-acts dd,.spire-heading .spire-change')].every(n=>getComputedStyle(n).fontSize===bodySize)&&
   [...el.querySelectorAll('.spire-metrics dt button,.spire-metrics .spire-detail')].every(n=>parseFloat(getComputedStyle(n).fontSize)>=13);
  const largerTitles=[...el.querySelectorAll('.spire-heading>span:first-child')].every(n=>parseFloat(getComputedStyle(n).fontSize)===parseFloat(bodySize)+2);
  return {ownRow,centered,matchesActs,stackedMetrics,twoRows,tracksFirst,colorsMatch,smith:getComputedStyle(el.querySelector('.spire-smith dd')).color,textMatches,largerTitles,panels:columns('.spire-performance'),columns:columns('.spire-metrics'),acts:columns('.spire-acts'),
   clickable:[...el.querySelectorAll('.spire-performance dl>div')].filter(tile=>getComputedStyle(tile).cursor==='pointer').length,
   pick:getComputedStyle(el.querySelector('.spire-pick dd')).color,
   bars:[...el.querySelectorAll('.spire-track')].every(t=>getComputedStyle(t,'::before').backgroundColor==='rgb(224, 82, 82)'),
   overflow:[...el.querySelectorAll('.spire-performance, .spire-performance *')].some(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1)};
 });
 await sample.screenshot({path:'assets/cards/previews/spirenet-performance-'+width+'.png'});
 const columns=width<=768?1:2;
 assert.deepEqual(layout,{ownRow:true,centered:true,matchesActs:true,stackedMetrics:true,twoRows:true,tracksFirst:true,colorsMatch:true,smith:'rgb(127, 255, 0)',textMatches:true,largerTitles:true,panels:columns,columns,acts:1,clickable:9,pick:'rgb(255, 123, 107)',bars:true,overflow:false},'Stats layout at '+width+'px');
 for(const [selector,count] of [['.spire-metrics',columns],['.spire-acts',1]]){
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
 const button=group.locator('button.spire-drift').first();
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
   const heading=b.closest('.spire-heading'),act=heading.nextElementSibling.firstElementChild;
   return heading.scrollWidth<=heading.clientWidth+1&&b.offsetWidth===act.offsetWidth&&b.offsetHeight===act.offsetHeight;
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
 await root.locator('[data-synergy-role=ironclad] .synergy-entry:not([hidden]) .spire-pick button').first().click();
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
  for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:1100},hasTouch:width===390,isMobile:width===390});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(pathToFileURL(path.resolve('index.html')).href);
   await page.locator('.site-nav>a[aria-label=Cards]').click();
   const root=page.frameLocator('iframe[data-page=cards]');
   await root.locator('#card-BASH').waitFor();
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
   await verifyChecks(root,width===1440?1280:320);
   assert.deepEqual(errors,[]);await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
