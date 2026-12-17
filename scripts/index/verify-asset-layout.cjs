process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const {folders}=require('./data-assets.cjs');

const {items}=require('./site-navigation.cjs');
const pages=items.map(([, ,file])=>path.basename(file,'.html'));
const expected=[...pages,'index'].sort();
for(const root of ['assets','scripts','data']){
 const dirs=fs.readdirSync(root).filter(n=>fs.statSync(path.join(root,n)).isDirectory());
 assert.deepEqual(dirs.sort(),expected,root+' page directories');
}
const embedded={window:{}};
require('node:vm').runInNewContext(fs.readFileSync('assets/index/index-pages.js','utf8'),embedded);
for(const [key,,file] of items){
 const clean=text=>text.replace(/\r\n/g,'\n');
 assert(clean(embedded.window.sitePages[key].html)===clean(fs.readFileSync(file,'utf8')),file+' is out of sync with the homepage');
}
let checked=0;
function localReference(value,base='.'){
 const file=value.replace(/&amp;/g,'&').split(/[?#]/)[0];
 if(!file||/^(?:https?:|data:|\/\/|#)/.test(file))return;
 const full=path.resolve(base,decodeURIComponent(file));assert(fs.existsSync(full),'Missing local asset: '+value+' relative to '+base);checked++;
}
for(const page of [...pages,'index']){
 const html=fs.readFileSync(page+'.html','utf8');
 assert(!fs.readdirSync('assets/'+page).some(f=>['styles','scripts'].includes(f)),page+' must store CSS and JS directly in its page folder');
 for(const [,src] of html.matchAll(/<script[^>]+src="(assets\/[^"?]+)/g))assert(/^assets\/[\w-]+\/[\w.-]+\.js$/.test(src),src);
 for(const match of html.matchAll(/(?:src|href)="(assets\/[^"<>]+)"/g))localReference(match[1]);
 assert(html.includes('assets/'+page+'/'+page+'.css'),page+' uses its own canonical stylesheet');
}
for(const page of [...pages,'index']){
 const file='assets/'+page+'/'+page+'.css',css=fs.readFileSync(file,'utf8');
 for(const match of css.matchAll(/url\(\s*["']?([^"'\s)]+)["']?\s*\)/g))localReference(match[1],path.dirname(file));
}
const loaded=require('./data-assets.cjs').load();for(const target of Object.values(loaded))localReference(target);
for(const folder of folders){
 for(const target of Object.values(JSON.parse(fs.readFileSync('data/'+folder+'/assets.json','utf8'))))assert.equal(target.split('/')[1],folder,folder+' data maps to its page asset folder');
}

const potionPath=require('../potions/asset-paths.cjs');
for(const {id,imagePath,pool} of require('../../data/potions/catalog.json').items){
 assert.equal(loaded[imagePath],potionPath(imagePath,pool),id);
}
const potionSources=require('../../data/cards/source/untapped-search-en.json').filter(x=>x.kind==='potion');
for(const {id} of require('../potions/referenced-potions.cjs').extra){
 const item=potionSources.find(p=>p.id===id);
 assert.equal(loaded[item.image],potionPath(item.image,item.tags[1]),id);
}
const {owners}=require('../ancient/ancient-relics.cjs');
for(const item of require('../../data/relics/catalog.json').items){
 const prefix=item.pool==='Ancient'?'assets/ancient/images/'+owners.get(item.id):'assets/relics/images/'+item.pool.toLowerCase();
 assert.equal(path.posix.dirname(loaded[item.imagePath]),prefix,item.id);
}
const cardImages=require('../../data/cards/downloaded-card-images.json').cards;
for(const {id,originalPool} of require('../../data/cards/cards.json').cards){
 const entry=cardImages[id];
 assert(entry?.base,id+' missing base art');
 for(const image of [entry,...(entry.variants||[])]){
  for(const file of [image.base,image.upgraded].filter(Boolean)){
   assert.equal(path.posix.dirname(file),'assets/cards/images/'+originalPool.toLowerCase(),id);
   localReference(file);
  }
 }
}
const encounters=require('../../data/monsters/catalog.json').items;
const regions=new Map();
for(const {region,members} of encounters)for(const {imageSource} of members){
 if(!regions.has(imageSource))regions.set(imageSource,new Set());
 regions.get(imageSource).add(region);
}
for(const {region,members} of encounters)for(const {imageSource,image} of members){
 const group=regions.get(imageSource).size>1?'shared':region.toLowerCase();
 assert.equal(path.posix.dirname(image),'assets/monsters/images/'+group);
 assert.equal(loaded[imageSource],image);
}
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{for(const name of [...pages,'index']){
  const context=await browser.newContext({viewport:{width:1440,height:1000}}),missing=[],errors=[];
  await context.route('http://assets.test/**',async route=>{
   const file=path.resolve('.'+decodeURIComponent(new URL(route.request().url()).pathname));assert(file.startsWith(process.cwd()+path.sep));
   if(!fs.existsSync(file)){missing.push(file);return route.fulfill({status:404,body:'Missing asset'});}
   const contentType={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon'}[path.extname(file)]||'application/octet-stream';
   return route.fulfill({contentType,body:fs.readFileSync(file)});
  });
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(10000);await page.goto('http://assets.test/'+name+'.html');
  const current=()=>name==='index'?page.frameLocator('#main-content>iframe:visible'):page;
  await current().locator('main').waitFor();

  if(name==='cards'||name==='index'){
   const bash=current().locator('#card-BASH .synergy-images img');
   await bash.first().waitFor({state:'visible'});
   assert.equal(await bash.count(),2);
   await bash.evaluateAll(images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode()})));
  }
  if(name==='index')for(const [key,label] of items){
   const tab=page.locator('.site-nav>a[aria-label="'+label+'"]');
   if(await tab.isVisible())await tab.click();
   else{
    await page.locator('.game-info-dropdown>summary').click();
    await page.locator('.game-info-menu a[aria-label="'+label+'"]').click();
   }
   await page.frameLocator('iframe[data-page="'+key+'"]:visible').locator('main').waitFor();
  }
  assert.deepEqual(errors,[],name+' browser errors');assert.deepEqual(missing,[],name+' missing assets');
  console.log('PASS '+name+'.html: loaded without missing assets or JavaScript errors');await context.close();
 }}finally{await browser.close();}
 console.log('PASS '+checked+' local asset references and all category mappings.');
})().catch(error=>{console.error(error);process.exitCode=1;});
