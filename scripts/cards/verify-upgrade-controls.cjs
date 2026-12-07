process.chdir(require('node:path').resolve(__dirname,'../..'));
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const cards=require('../../data/cards/english-details.json').cards,images=require('../../data/cards/downloaded-card-images.json').cards;
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  for(const file of ['cards.html','index.html']){
   const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(pathToFileURL(path.resolve(file)).href);
   if(file==='index.html')await page.locator('.site-nav>a[aria-label=Cards]').click();
   const root=file==='index.html'?page.frameLocator('iframe[data-page=cards]'):page;
   const bash=root.locator('#card-BASH'),button=root.locator('#card-upgrades-toggle');
   await bash.waitFor({state:'visible'});
   assert.equal(await root.locator('.card-detail-row [data-card-version],.downloaded-card-upgrade').count(),0,'No per-card upgrade controls');
   const verifyButton=async(button,upgraded)=>{
    assert.equal(await button.locator('.card-upgrade-state').textContent(),upgraded?'✅':'🔳');
    assert.equal(await button.locator('.card-upgrade-label').textContent(),'View Upgrades');
    const style=await button.locator('.card-upgrade-label').evaluate(label=>({color:getComputedStyle(label).color,weight:getComputedStyle(label).fontWeight}));
    assert.equal(style.color,'rgb(246, 206, 72)');assert.equal(style.weight,'700');
    assert.equal(await button.locator('.card-upgrade-label').evaluate(label=>getComputedStyle(label).fontSize),'24px');
   };
   const verifyAll=async(upgraded)=>{
    assert(await root.locator('[data-catalog-layout]').evaluateAll((cards,upgraded)=>cards.every(card=>{
     const canUpgrade=card.querySelector('[data-card-image-version=upgraded]'),version=canUpgrade&&upgraded?'upgraded':'base';
     return card.dataset.effectVersion===version&&[...card.querySelectorAll('[data-card-image-version]')].every(image=>image.hidden===(image.dataset.cardImageVersion!==version||Boolean(image.dataset.cardVariant&&image.dataset.cardVariant!==card.dataset.cardVariant)));
    }),upgraded),'All cards including hidden pools share upgrade state');
   };
   for(const width of [1440,390]){
    await page.setViewportSize({width,height:1100});
    const footer=root.locator('.card-upgrade-footer');
    const footerPosition=await footer.evaluate(footer=>{const bounds=footer.getBoundingClientRect();return{fixed:getComputedStyle(footer).position==='fixed',bottom:Math.abs(bounds.bottom-innerHeight)};});
    assert(footerPosition.fixed&&footerPosition.bottom<1,'Footer fixed at bottom at '+width);
    await root.locator('.card-results-footer').scrollIntoViewIfNeeded();
    const visibleEnd=await root.locator('.card-results-footer').evaluate(footer=>footer.getBoundingClientRect().bottom<=document.querySelector('.card-upgrade-footer').getBoundingClientRect().top);
    assert(visibleEnd,'Fixed upgrade footer does not cover final page content');
    await button.hover();
    assert.equal(await button.evaluate(button=>getComputedStyle(button).backgroundColor),'rgba(0, 0, 0, 0)','No card toggle hover background');
    await verifyButton(button,false);
    await button.click();assert(await bash.locator('[data-card-image-version=upgraded]').isVisible());await verifyButton(button,true);await verifyAll(true);
    await button.click();assert(await bash.locator('[data-card-image-version=base]').isVisible());await verifyButton(button,false);await verifyAll(false);
    if(width===1440){
     const dialog=root.locator('#card-image-dialog'),preview=dialog.locator('img'),toggle=dialog.locator('.card-image-upgrade');
     await bash.locator('[data-card-image-version=base]').click();
     await dialog.waitFor({state:'visible'});
     assert.equal(await button.isVisible(),false,'Page footer hides behind open image dialog');
     assert.equal(await toggle.getAttribute('aria-pressed'),'false');
     assert.equal(await dialog.locator('.card-image-title').textContent(),cards.find(card=>card.id==='BASH').nameZh);
     await toggle.hover();
     assert.equal(await toggle.evaluate(button=>getComputedStyle(button).backgroundColor),'rgba(0, 0, 0, 0)','No modal toggle hover background');
     await verifyButton(toggle,false);
     for(const upgraded of [true,false,true]){
      await toggle.click();
      assert.equal(await toggle.getAttribute('aria-pressed'),String(upgraded));
      assert.equal(await button.getAttribute('aria-pressed'),String(upgraded));
      await verifyButton(toggle,upgraded);await verifyButton(button,upgraded);
      await verifyAll(upgraded);
      assert.equal(await preview.getAttribute('src'),await bash.locator('[data-card-image-version='+(upgraded?'upgraded':'base')+']').evaluate(image=>image.currentSrc||image.src));
     }
     const ordered=await root.locator('.card-detail-row:visible').evaluateAll(rows=>rows.map(row=>row.id));
     const bashIndex=ordered.indexOf('card-BASH');
     const assertPreview=async(id)=>{
      assert.equal(await preview.getAttribute('src'),await root.locator('#'+id+' .downloaded-card-image:not([hidden])').evaluate(image=>image.currentSrc||image.src));
      assert.equal(await dialog.locator('.card-image-title').textContent(),cards.find(card=>id==='card-'+card.id).nameZh,'Navigation updates Chinese title');
     };
     await dialog.locator('[data-card-image-step="1"]').click();await assertPreview(ordered[(bashIndex+1)%ordered.length]);
     await page.keyboard.press('ArrowLeft');await assertPreview('card-BASH');
     await dialog.locator('[data-card-image-step="-1"]').click();await assertPreview(ordered[(bashIndex-1+ordered.length)%ordered.length]);
     await page.keyboard.press('ArrowRight');await assertPreview('card-BASH');
     assert.equal(await toggle.getAttribute('aria-pressed'),'true','Navigation keeps global upgrade selection');
     const positions=await dialog.evaluate(dialog=>{
      const image=dialog.querySelector('img').getBoundingClientRect(),button=dialog.querySelector('.card-image-upgrade').getBoundingClientRect(),title=dialog.querySelector('.card-image-title').getBoundingClientRect(),box=dialog.getBoundingClientRect(),arrows=[...dialog.querySelectorAll('.card-image-arrow')].map(arrow=>arrow.getBoundingClientRect());
      return{frameGap:Math.abs(image.top+image.height*.06-title.bottom-12)<1&&Math.abs(button.top-image.top-image.height*.94-12)<1&&title.top>=box.top&&button.bottom<=box.bottom,center:Math.abs(button.left+button.width/2-image.left-image.width/2),fits:box.top>=0&&box.bottom<=innerHeight,arrows:arrows.every(arrow=>arrow.width===64&&arrow.height===64)&&Math.abs(image.left-arrows[0].right-(12-Math.min(32,innerHeight*.03)))<1&&Math.abs(arrows[1].left-image.right-(12-Math.min(32,innerHeight*.03)))<1&&arrows[0].right<image.left+image.width*.08&&arrows[1].left>image.right-image.width*.08};
     });
     assert(positions.frameGap&&positions.center<1&&positions.fits&&positions.arrows,'Title and upgrade sit outside the card frame with a 12px gap; arrows move closer while staying outside the visible card frame');
     fs.mkdirSync('assets/cards/previews',{recursive:true});
     if(file==='index.html')await page.screenshot({path:'assets/cards/previews/upgrade-image-dialog.png'});
     await page.keyboard.press('Escape');
     await bash.locator('[data-card-image-version=upgraded]').click();
     assert.equal(await toggle.getAttribute('aria-pressed'),'true','Reopen keeps selected upgrade');
     await toggle.click();assert.equal(await button.getAttribute('aria-pressed'),'false');
     await page.keyboard.press('Escape');
    }
    if(file==='index.html'){
     await bash.scrollIntoViewIfNeeded();
     await page.screenshot({path:'assets/cards/previews/upgrade-below-image-'+width+'.png'});
    }
   }
   await page.setViewportSize({width:1440,height:1100});
   const nonupgrade=cards.find(card=>card.effect.upgraded===null&&images[card.id]?.base);
   await root.locator('#search').fill('"'+nonupgrade.name+'"');
   const plain=root.locator('#card-'+nonupgrade.id);await plain.waitFor({state:'visible'});
   assert.equal(await plain.locator('[data-card-version]').count(),0);
   await plain.locator('.downloaded-card-image:not([hidden])').click();
   await root.locator('#card-image-dialog').waitFor({state:'visible'});
   assert.equal(await root.locator('#card-image-dialog .card-image-upgrade').isVisible(),false,'Unupgradable preview has no toggle');
   await page.keyboard.press('Escape');
   await root.locator('#search').fill('"Mad Science"');
   const mad=root.locator('#card-MAD_SCIENCE');await mad.waitFor({state:'visible'});
   await mad.locator('[data-card-variant-step="1"]').click();
   await mad.locator('.downloaded-card-image:not([hidden])').click();
   assert.equal(await root.locator('#card-image-dialog .card-image-arrow:visible').count(),0,'Single filtered result hides navigation');
   await root.locator('#card-image-dialog .card-image-upgrade').click();
   assert.equal(await root.locator('#card-image-dialog img').getAttribute('src'),await mad.locator('.downloaded-card-image:not([hidden])').evaluate(image=>image.currentSrc||image.src),'Variant upgrade uses selected variant');
   await page.keyboard.press('Escape');
   await root.locator('#search').fill('Strike');
   await mad.waitFor({state:'hidden'});
   const filtered=await root.locator('.card-detail-row:visible').evaluateAll(rows=>rows.map(row=>row.id));
   assert(filtered.length>1);
   await root.locator('#'+filtered[0]+' .downloaded-card-image:not([hidden])').click();
   await root.locator('#card-image-dialog [data-card-image-step="1"]').click();
   assert.equal(await root.locator('#card-image-dialog img').getAttribute('src'),await root.locator('#'+filtered[1]+' .downloaded-card-image:not([hidden])').evaluate(image=>image.currentSrc||image.src),'Gallery follows filtered order');
   await page.keyboard.press('Escape');
   await root.locator('#search').fill('');
   await bash.waitFor({state:'visible'});
   await root.locator('#card-filter-character button[value=Silent]').click();
   await verifyAll(true);
   assert.deepEqual(errors,[]);
   console.log('PASS '+file+': gold 24px labels, all-card upgrades across pools, gold arrow/keyboard navigation with filtering and wrap, modal sync, non-upgradable cards and desktop/phone layout');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
