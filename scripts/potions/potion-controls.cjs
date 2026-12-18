process.chdir(require('node:path').resolve(__dirname,'../..'));
const icons=require('../cards/resource-icons.cjs');
const order=['Common','Uncommon','Rare','Event'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const controls='';
function description(x){if(x.descEnParts)return require('../cards/untapped-effect.cjs')(x);return esc(x.descEn||x.descI18n||x.descriptionClean).replace(/&lt;e&gt;(\d+)&lt;\/e&gt;/g,(_,n)=>icons.energy.repeat(Number(n))).replace(/&lt;s&gt;(\d+)&lt;\/s&gt;/g,(_,n)=>icons.star.repeat(Number(n))).replace(/&lt;g&gt;/g,'<span class="potion-keyword">').replace(/&lt;\/g&gt;/g,'</span>').replace(/&lt;e\s*\/&gt;|&lt;e&gt;\s*&lt;\/e&gt;/g,icons.energy).replace(/&lt;s\s*\/&gt;|&lt;s&gt;\s*&lt;\/s&gt;/g,icons.star);}
const styles=icons.styles+`.potion-filters #search{order:1;flex:0 1 420px;margin-left:auto}.potion-title-row{justify-content:center}@media(max-width:640px){.potion-filters #search{flex:1 1 100%;margin-left:0}}.potion-title-row{display:flex;align-items:baseline;gap:12px;margin:12px 0}.potion-title-row h2{margin:0;min-width:0}.potion-title-row .tag{flex-shrink:0;white-space:nowrap}.potion-keyword{color:#efc851;font-weight:500}.potion[data-rarity=Common]{--rarity-color:#aab6c4}.potion[data-rarity=Uncommon]{--rarity-color:#74b3e6}.potion[data-rarity=Rare]{--rarity-color:#e3bf72}.potion[data-rarity=Event]{--rarity-color:${require('../cards/rarity-text-colors.cjs').Event}}.potion .tag{color:var(--rarity-color)}.catalog:has(>.potion){grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}@media(max-width:1023px){.catalog:has(>.potion){grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:639px){.catalog:has(>.potion){grid-template-columns:1fr}}.entry.potion{display:grid;grid-template-columns:72px minmax(0,1fr);grid-template-rows:auto 1fr;column-gap:16px;row-gap:8px;align-items:start;padding:18px}.entry.potion[hidden]{display:none}.entry.potion>img{grid-column:1;grid-row:1 / 3;width:72px;height:72px;object-fit:contain}.entry.potion>.potion-title-row{grid-column:2;grid-row:1;align-self:start;justify-content:flex-start;margin:0;gap:10px}.entry.potion>p{grid-column:2;grid-row:2;margin:0}.potion-title-row h2{font-size:21px;line-height:1.45}@media(max-width:640px){.entry.potion{grid-template-columns:56px minmax(0,1fr);column-gap:12px;padding:14px}.entry.potion>img{width:56px;height:56px}.potion-title-row h2{font-size:20px}.entry.potion>.potion-title-row{gap:8px}}`;
const script = `const entries = [...document.querySelectorAll('.entry')];
const search = document.getElementById('search');
const catalogSearchTerms = ${require('../index/catalog-search.cjs').toString()};
search.value = window.frameElement?.dataset.initialSearch || '';
const potionSectionMembers=new Map([...document.querySelectorAll('.potion-section')].map(section=>[section,[...section.querySelectorAll('.entry')]]));
function filter() {
  const queries = catalogSearchTerms(search.value);
  let count = 0;
  // Some Contents links refer to potions without shop statistics.
  for (const potion of document.querySelectorAll('.referenced-potion')) {
    const name = potion.querySelector('h2').textContent.toLowerCase();
    const match = queries.some(term => name.includes(term));
    potion.toggleAttribute('data-search-match',match);
    potion.hidden = queries.length > 0 && !match;
    if (match) count++;
  }
  for (const entry of entries) {
    const text = entry.textContent.toLowerCase().replace(/\\s+/g,' ');
    const matchesSearch = !queries.length || queries.some(value => text.includes(value));
    const role=document.getElementById('main-content').dataset.potionSortRole;
    const pool=entry.dataset.pool?.toLowerCase();
    const matchesRole=!role||!['ironclad','silent','regent','necrobinder','defect','fool'].includes(pool)||pool===role;
    entry.hidden = !matchesSearch||!matchesRole;
    if (!entry.hidden) count++;
  }
  for (const section of document.querySelectorAll('.potion-section')) {
    const visible = potionSectionMembers.get(section).filter(entry=>!entry.hidden).length;
    section.hidden = visible === 0;
    section.querySelector('.potion-section-count').textContent = '(' + visible + ')';
  }
  document.getElementById('empty').hidden = count > 0;
  document.dispatchEvent(new Event('potionfilterschange'));
}
window.bindSearchInput(search, filter);
filter();`;
module.exports={controls,description,styles,script,compare:(a,b)=>order.indexOf(a.rarity)-order.indexOf(b.rarity)||require('../cards/pool-name-order.cjs')(a,b)};

