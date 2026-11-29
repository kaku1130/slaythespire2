process.chdir(require('node:path').resolve(__dirname, '../..'));
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

(async () => {
  const browser = await chromium.launch({executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true});
  try {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({viewport: {width, height: 1000}});
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(pathToFileURL(path.resolve('index.html')).href);
      for (const kind of ['cards', 'relics']) {
        await page.locator('.site-nav a[href="' + kind + '.html"]').click();
        const root = page.frameLocator('#main-content>iframe:not([hidden])');
        const rows = root.locator(kind === 'cards' ? '.card-detail-row' : '.entry.relic');
        const filters = root.locator(kind === 'cards' ? '#tools .card-filter-buttons button' : '[data-catalog-filter]');
        const pool = root.locator(kind === 'cards' ? '#card-filter-character button[value=Ironclad]' : '[data-catalog-filter=pool][value=Ironclad]');
        const silent = root.locator(kind === 'cards' ? '#card-filter-character button[value=Silent]' : '[data-catalog-filter=pool][value=Silent]');
        await rows.first().waitFor();
        const total = kind === 'cards' ? 569 : 297;
        const verifyAll = async () => {
          assert.equal(await filters.evaluateAll(nodes => nodes.filter(node => node.getAttribute('aria-pressed') === 'true').length), 0, kind + ' has no selected filters');
          assert.equal(await rows.locator('visible=true').count(), total, kind + ' shows the full catalog');
        };
        const poolIds = values => rows.evaluateAll((nodes, values) => nodes.filter(node => values.includes(node.dataset.pool || node.closest('section[data-pool]').dataset.pool)).map(node => node.dataset.id || node.dataset.relicId).sort(), values);
        const visibleIds = () => rows.locator('visible=true').evaluateAll(nodes => nodes.map(node => node.dataset.id || node.dataset.relicId).sort());
        const verifyDefault = async () => {
          assert.deepEqual(await filters.evaluateAll(nodes => nodes.filter(node => node.getAttribute('aria-pressed') === 'true').map(node => node.value)), ['Ironclad']);
          assert.deepEqual(await visibleIds(), await poolIds(['Ironclad']));
        };
        await verifyDefault();
        if (kind === 'cards') {
          for (const value of await root.locator('#card-filter-character button').evaluateAll(nodes => nodes.map(node => node.value))) {
            // Rarity and Energy controls are hidden by the existing phone layout.
            if (width <= 600) await page.setViewportSize({width: 1440, height: 1000});
            for (const [group, option] of [['type', 'Attack'], ['rarity', 'Rare'], ['energy', '1']]) {
              await root.locator('#card-filter-' + group + ' button[value=' + option + ']').click();
            }
            if (width <= 600) await page.setViewportSize({width, height: 1000});
            await root.locator('#card-filter-character button[value=' + value + ']').click();
            assert.deepEqual(await root.locator('#card-filter-character button[aria-pressed=true]').evaluateAll(nodes => nodes.map(node => node.value)), [value]);
            assert.equal(await root.locator('#card-filter-type button[aria-pressed=true], #card-filter-rarity button[aria-pressed=true], #card-filter-energy button[aria-pressed=true]').count(), 0, 'selecting a Pool clears Type, Rarity and Energy');
            const expected = await rows.evaluateAll((nodes, value) => nodes.filter(node => node.closest('section[data-pool]').dataset.filterCategory === value).map(node => node.dataset.id).sort(), value);
            assert.deepEqual(await visibleIds(), expected, 'card Pool selection replaces previous Pool');
          }
          await pool.click();
          await verifyDefault();
          await pool.click();
          await verifyDefault();
        }
        if (kind === 'relics') {
          assert.equal(await root.locator('[data-catalog-filter=enchantments]').count(), 0);
          const ancientPool = root.locator('[data-catalog-filter=pool][value=Ancient]');
          const ownerButtons = root.locator('[data-catalog-filter=ancient]');
          for (const value of await ownerButtons.evaluateAll(nodes => nodes.map(node => node.value))) {
            await root.locator('[data-catalog-filter=ancient][value=' + value + ']').click();
            assert.deepEqual(await root.locator('[data-catalog-filter=pool][aria-pressed=true]').evaluateAll(nodes => nodes.map(node => node.value)), ['Ancient']);
            assert.deepEqual(await root.locator('[data-catalog-filter=ancient][aria-pressed=true]').evaluateAll(nodes => nodes.map(node => node.value)), [value]);
            const expected = await rows.evaluateAll((nodes, value) => nodes.filter(node => node.dataset.ancient === value).map(node => node.dataset.relicId).sort(), value);
            assert.deepEqual(await visibleIds(), expected, 'relic ancient selection replaces the previous owner');
          }
          for (const value of await root.locator('[data-catalog-filter=pool]').evaluateAll(nodes => nodes.map(node => node.value))) {
            await root.locator('[data-catalog-filter=ancient][value=neow]').click();
            await root.locator('[data-catalog-filter=pool][value=' + value + ']').click();
            assert.equal(await root.locator('[data-catalog-filter=ancient][aria-pressed=true]').count(), 0);
            assert.deepEqual(await root.locator('[data-catalog-filter=pool][aria-pressed=true]').evaluateAll(nodes => nodes.map(node => node.value)), [value]);
            assert.deepEqual(await visibleIds(), await poolIds([value]), 'relic Pool clears previous Pool and owner');
          }
          await ancientPool.click();
          assert.equal(await rows.locator('visible=true').count(), 102, 'repeated Ancient click retains all Ancient relics');
        }
        const search = root.locator('#search');
        const samples = kind === 'cards'
          ? [{query: '"Anger"', id: 'ANGER'}, {query: '"Neutralize"', id: 'NEUTRALIZE'}]
          : await rows.evaluateAll(nodes => ['Ironclad', 'Silent', 'Shared'].map(pool => {
              const node = nodes.find(node => node.dataset.pool === pool);
              return {query: '"' + node.querySelector('.relic-name-en').textContent.trim() + '"', id: node.dataset.relicId};
            }));
        for (const sample of samples) {
          await pool.click();
          await silent.click();
          if (kind === 'relics') await root.locator('[data-catalog-filter=pool][value=Ancient]').click();
          await search.fill(sample.query);
          await page.waitForTimeout(550);
          assert.deepEqual(await rows.locator('visible=true').evaluateAll(nodes => nodes.map(node => node.dataset.id || node.dataset.relicId)), [sample.id], kind + ' searches every Pool: ' + sample.query);
          assert.equal(await filters.evaluateAll(nodes => nodes.filter(node => node.getAttribute('aria-pressed') === 'true').length), 0);
        }
        await search.fill('no-such-item-98765');
        await page.waitForTimeout(550);
        assert.equal(await rows.locator('visible=true').count(), 0);
        assert.equal(await root.locator('#empty').isVisible(), true);
        await search.fill('');
        await page.waitForTimeout(550);
        await verifyDefault();
        await silent.click();
        await page.reload();
        await rows.first().waitFor();
        await verifyDefault();
        fs.mkdirSync('assets/' + kind + '/previews', {recursive: true});
        await page.screenshot({path: 'assets/' + kind + '/previews/default-filters-' + width + '.png'});
        console.log('PASS index.html iframe ' + kind + ' ' + width + 'px: Ironclad default, exclusive Pools, search clears all filters, clear and reload restore default');
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
