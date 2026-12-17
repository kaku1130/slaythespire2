process.chdir(require('node:path').resolve(__dirname, '../..'));
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const catalog = JSON.parse(fs.readFileSync('data/monsters/catalog.json', 'utf8'));
const namesZh=require('../../data/monsters/names-zh-TW.json').names;
const combat=require('../../data/monsters/spirenet-combat.json');
catalog.items = catalog.items.filter(item => item.type !== 'Event');

(async () => {
  const browser = await chromium.launch({executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true});
  try {
    for (const mode of ['file', 'website']) for (const entry of ['monsters.html', 'index.html']) {
      const context = await browser.newContext({offline: true, viewport: {width: 1440, height: 1100}});
      const remote = [];
      context.on('request', request => {
        const url = new URL(request.url());
        if (['https:', 'http:'].includes(url.protocol) && url.hostname !== 'monster.test') remote.push(url.href);
      });
      if (mode === 'website') await context.route('http://monster.test/**', route => {
        const file = path.resolve('.' + decodeURIComponent(new URL(route.request().url()).pathname));
        assert.ok(file.startsWith(process.cwd() + path.sep));
        const contentType = {'.html':'text/html', '.css':'text/css', '.js':'application/javascript', '.webp':'image/webp', '.png':'image/png', '.ico':'image/x-icon'}[path.extname(file)] || 'application/octet-stream';
        return route.fulfill({contentType, body: fs.readFileSync(file)});
      });
      const page = await context.newPage(), errors = [];
      page.setDefaultTimeout(10000);
      page.on('pageerror', error => errors.push(error.message));
      const url = mode === 'file' ? pathToFileURL(path.resolve(entry)).href : 'http://monster.test/' + entry;
      await page.goto(url);
      if (entry === 'index.html') await page.getByRole('link', {name:'Monster', exact:true}).click();
      const root = entry === 'index.html' ? page.frameLocator('#main-content>iframe:not([hidden])') : page;
      await root.locator('.monster-card').first().waitFor();
      assert.equal(await root.locator('.monster-card').count(), 80);
      assert.equal(await root.locator('.monster-combat-stats').count(),24);
      assert.equal(await root.locator('.monster-combat-stats h5').count(),0);
      assert.equal(await root.locator('.monster-card:is([data-type=Hard],[data-type=Weak]) .monster-combat-stats').count(),0);
      const stats=await root.locator('.monster-combat-stats').evaluateAll(sections=>sections.map(section=>({id:section.closest('.monster-card').id.slice(8),roles:[...section.querySelectorAll('.monster-role-stat')].map(row=>({role:row.dataset.role,text:row.querySelector('dd').textContent,value:row.querySelector('dd').getAttribute('data-hp-loss')}))})));
      for(const card of stats){
        assert.deepEqual(card.roles.map(row=>row.role),['ironclad','silent','regent','necrobinder','defect','fool']);
        for(const row of card.roles){const expected=combat.roles[row.role]?.encounters[card.id]?.averageHpLoss;if(Number.isFinite(expected)){assert.equal(row.value,String(expected));assert.equal(row.text,'-'+expected.toFixed(2)+' HP');}else{assert.equal(row.value,null);assert.equal(row.text,'—');}}
      }
      await root.locator('.monster-combat-stats img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
      assert.equal(await root.locator('.monster-category[data-type=Event],.monster-card[data-type=Event]').count(), 0, 'Event is excluded');
      const visible = () => root.locator('.monster-card:visible').count();
      const waitForVisibleCount = async expected => {
        const deadline=Date.now()+5000;
        while(await visible()!==expected && Date.now()<deadline) await page.waitForTimeout(50);
        assert.equal(await visible(),expected);
      };
      assert.equal(await visible(), 22, 'Overgrowth is the default');
      assert.equal(await root.getByRole('button', {name:'All',exact:true}).count(), 0);
      assert.equal(await root.locator('.monster-heading,#monster-result,.monster-card-footer').count(), 0);
      assert.equal(await root.locator('.monster-region h2,.monster-region-count').count(),0,'area titles and counts removed');
      assert.equal(await root.locator('.monster-types').count(), 0, 'type buttons removed');
      assert.equal(await root.locator('.monster-kind,.monster-member figcaption,.monster-hp').count(),0,'card labels, image captions and HP removed');
      assert.equal(await root.locator('.monster-category>.monster-category-title').count(),16,'four category headings per region');
      const cardStyles = await root.locator('.monster-card').evaluateAll(cards=>cards.map(card=>({
        name:getComputedStyle(card.querySelector('h4')).color,
        category:getComputedStyle(card.closest('.monster-category')).borderLeftColor
      })));
      for(const style of cardStyles)assert.equal(style.name,style.category);
      assert.equal(await root.locator('.filter-menu-toggle').count(),0,'no hamburger menu');
      for (const region of catalog.regions) assert.equal(await root.locator('.monster-filters button[value='+region+']').isVisible(),true,'area filters directly visible: '+region+' '+mode+' '+entry);
      assert.equal(await root.locator('.search-control #search').count(), 1, 'shared search markup');
      const searchLayout = await root.locator('.search-control').evaluate(control => {
        const box=control.getBoundingClientRect(),input=control.querySelector('input').getBoundingClientRect(),icon=control.querySelector('button').getBoundingClientRect();
        return {height:box.height,iconOffset:Math.abs((icon.top+icon.bottom-input.top-input.bottom)/2)};
      });
      assert.equal(searchLayout.height,await root.locator('.monster-filters button').first().evaluate(button=>button.getBoundingClientRect().height),'search control matches card button height');
      assert.ok(searchLayout.iconOffset<1,'search icon aligns with the input');
      const links = await root.locator('.monster-card').evaluateAll(cards => cards.map(card => ({id:card.id.slice(8), url:card.href, target:card.target, titleLinked:!!card.querySelector('.monster-card-head').closest('a'), zh:card.querySelector('.monster-name-zh').textContent,en:card.querySelector('.monster-name-en').textContent,names:[...card.querySelectorAll('.monster-member img')].map(img=>img.alt)})));
      for (const card of links) {
        const expected = catalog.items.find(item => item.id === card.id);
        assert.ok(expected, card.id);
        assert.equal(card.url, expected.url);
        assert.equal(card.target, '_blank');
        assert.equal(card.titleLinked,true,'whole monster card is linked');
        assert.equal(card.zh,namesZh[card.id],'Chinese encounter name');
        assert.equal(card.en,expected.name,'English encounter name retained');
        assert.deepEqual(card.names, expected.members.map(member => member.name));
      }
      await root.locator('.monster-member img').evaluateAll(async images => {
        for (const image of images) image.loading = 'eager';
        await Promise.all(images.map(image => image.decode()));
      });
      for (const region of catalog.regions) {
        const button = root.locator('.monster-filters button[value='+region+']');
        await button.click();
        assert.equal(await visible(), catalog.items.filter(item => item.region === region).length);
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
        assert.equal(await root.locator('.monster-region:visible').getAttribute('aria-label'),region,'area retains an accessible name');
        assert.equal(await root.locator('.monster-region:visible').count(), 1);
        assert.deepEqual(await root.locator('.monster-card:visible').evaluateAll(cards=>cards.flatMap(card=>{
          const zh=card.querySelector('.monster-name-zh').getBoundingClientRect(),en=card.querySelector('.monster-name-en').getBoundingClientRect(),art=card.querySelector('.monster-lineup').getBoundingClientRect(),bounds=card.getBoundingClientRect();
          const center=(bounds.left+bounds.right)/2;
          return zh.right<=en.left&&Math.abs(zh.top-en.top)<1&&art.top>=Math.max(zh.bottom,en.bottom)-1&&Math.abs((zh.left+en.right)/2-center)<1?[]:[card.id];
        })),[],'bilingual titles share one row centered above artwork');
        const groups = await root.locator('.monster-region:visible .monster-category').evaluateAll(nodes=>nodes.map(node=>({
          type:node.dataset.type, label:node.getAttribute('aria-label'), heading:node.querySelector('.monster-category-title').textContent, count:node.querySelectorAll('.monster-card').length,
          types:[...new Set([...node.querySelectorAll('.monster-card')].map(card=>card.dataset.type))], color:getComputedStyle(node).borderLeftColor
        })));
        for (const group of groups) {
          assert.equal(group.label,group.type);
          assert.equal(group.heading,group.type,'category heading matches its cards');
          assert.deepEqual(group.types,[group.type],'each category has its own div');
          assert.equal(group.count,catalog.items.filter(item=>item.region===region&&(item.type==='Easy'?'Weak':item.type)===group.type).length);
        }
        const core=groups.filter(group=>['Boss','Elite','Hard','Weak'].includes(group.type));
        assert.deepEqual(core.map(group=>group.type),['Boss','Elite','Hard','Weak']);
        assert.equal(new Set(core.map(group=>group.color)).size,4,'four distinct category colors');
      }
      await page.reload();
      await root.locator('.monster-card').first().waitFor();
      assert.equal(await root.locator('.monster-filters button[value=Overgrowth]').getAttribute('aria-pressed'),'true','reload starts at Overgrowth');
      await root.locator('.monster-filters button[value=Glory]').click();
      const search = root.locator('#search');
      await search.fill('Battleworn Dummy');
      await waitForVisibleCount(0);
      assert.equal(await visible(), 0, 'Event encounters are absent from search');
      await root.getByRole('button',{name:'清除搜尋',exact:true}).click();
      await root.locator('.monster-filters button[value=Overgrowth]').click();
      await search.fill('儀式獸');
      await waitForVisibleCount(1);
      assert.equal(await visible(),1,'Chinese encounter names are searchable');
      await search.fill('Kin Priest');
      await root.locator('#monster-overgrowth-the-kin-boss').waitFor({state:'visible'});
      assert.equal(await visible(), 1, 'lineup member names are searchable');
      assert.equal(await root.locator('.monster-category:visible').count(),1,'search hides empty category divs');
      await search.fill('no-such-monster-987654');
      await waitForVisibleCount(0);
      assert.equal(await visible(), 0);
      assert.equal(await root.locator('#monster-empty').isVisible(), true);
      await root.getByRole('button',{name:'清除搜尋',exact:true}).click();
      assert.equal(await visible(), 22);
      for (const [width, expectedColumns] of [[390,1],[900,1],[1024,1],[1100,1],[1280,1],[1440,1],[1920,1]]) {
        await page.setViewportSize({width, height:1100});
        const problems = await root.locator('.monster-grid').evaluateAll((grids,expectedColumns) => grids.filter(grid=>grid.getClientRects().length).flatMap(grid => {
          const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
          const overflow = [...grid.querySelectorAll('.monster-card')].some(card => card.scrollWidth > card.clientWidth + 1);
          return columns === expectedColumns && !overflow ? [] : [{columns, overflow}];
        }),expectedColumns);
        assert.deepEqual(problems, [], width + 'px '+expectedColumns+'-column layout');
        assert.equal(await root.locator('.monster-card:visible h4').evaluateAll(headings=>headings.every(heading=>{const zh=heading.querySelector('.monster-name-zh').getBoundingClientRect(),en=heading.querySelector('.monster-name-en').getBoundingClientRect();return zh.right<=en.left&&Math.abs(zh.top-en.top)<1;})),true,width+'px bilingual title row');
      }
      const scrolling = await root.locator('main.monster-catalog').evaluate(main => {
        const scroller = document.querySelector('.site-page-scroll') || document.scrollingElement;
        const before = main.getBoundingClientRect().top;
        scroller.scrollTop = 250;
        const moved = before - main.getBoundingClientRect().top;
        const bounds = scroller === document.scrollingElement ? {left:0,right:innerWidth} : scroller.getBoundingClientRect();
        scroller.scrollTop = 0;
        return {moved, left:bounds.left, right:bounds.right, viewport:innerWidth, overflow:getComputedStyle(main).overflowY};
      });
      assert.ok(scrolling.moved > 200, 'content scrolls together');
      assert.equal(scrolling.left, 0);
      assert.equal(scrolling.right, scrolling.viewport, 'scrollbar at far right of viewport');
      assert.equal(scrolling.overflow, 'visible', 'no inset main-content scrollbar');
      assert.deepEqual(remote, [], 'offline catalog makes no remote requests');
      assert.deepEqual(errors, []);
      if (mode === 'file' && entry === 'monsters.html') {
        await page.setViewportSize({width:1440,height:1100});
        fs.mkdirSync('assets/monsters/previews', {recursive:true});
        await page.mouse.move(20,20);
        await page.screenshot({path:'assets/monsters/previews/monster-catalog-1440.png'});
          await root.locator('.monster-filters button[value=Glory]').click();
          await page.screenshot({path:'assets/monsters/previews/monster-glory-1440.png'});
      }
      console.log('PASS ' + mode + ' ' + entry + ': default area, colored category groups, shared search, removed labels, full-width scrolling, offline artwork and external links');
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
