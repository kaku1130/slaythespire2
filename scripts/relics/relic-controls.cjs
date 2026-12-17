process.chdir(require('node:path').resolve(__dirname,'../..'));
const {categories:categoryColors}=require('./relic-colors.cjs');
const categoryIcons={Ancient:'assets/ancient/icons/neow.webp',Shop:'assets/relics/icons/categories/shop.png',Event:'assets/relics/icons/categories/event.png',Starter:'assets/relics/images/ironclad/burning_blood.webp'};
const categoryButtons=Object.entries(categoryColors).map(([value,color])=>'<button type="button" data-catalog-filter="relicCategory" value="'+value+'" aria-pressed="'+(value==='Ancient')+'" style="--selection-color:'+color+';--button-accent:'+color+'" aria-label="'+value+'" title="'+value+'">'+(categoryIcons[value]?'<img class="relic-category-icon" src="'+categoryIcons[value]+'" alt="" width="32" height="32">':value)+'</button>').join('');
const controls='<div class="catalog-filter-rows" lang="en"><div class="catalog-filter-row relic-category-block"><div class="catalog-filter-buttons" id="relic-filter-category" role="group" aria-label="遺物分類">'+categoryButtons+'</div></div><div class="relic-ancient-subfilters" aria-label="遠古之民">'+require('../ancient/ancient-relics.cjs').renderFilterMenu()+'</div></div>';
const styles = `
main#main-content>.relic-filters {
  --control-height: 40px;
  --control-font: 14px;
  --control-radius: 8px;
}
.relic-section .entry.relic {
  border-radius: 12px;
  transition: border-color 150ms ease, background-color 150ms ease;
}
.relic-section .entry.relic:hover,
.relic-section .entry.relic:focus-within {
  border-color: color-mix(in srgb, var(--pool-color, var(--muted)) 55%, var(--line));
  background-color: color-mix(in srgb, var(--pool-color, var(--muted)) 5%, var(--paper));
}
.relic-card-text {grid-column: 2; min-width: 0; overflow-wrap: anywhere}
.relic-card-text .tag {font-size: 12px; color: var(--rarity-color, var(--muted))}
.relic-card-text h3 {margin: 4px 0; font-size: 17px; line-height: 1.35}
.relic-card-text p {margin: 0; color: var(--muted); line-height: 1.5}
.relic-card-ranking {margin-top: 4px}
`;
const script = `const entries=[...document.querySelectorAll('.entry')];
const search=document.getElementById('search');
const buttons=[...document.querySelectorAll('[data-catalog-filter]')];
const categoryButtons=buttons.filter(button=>button.dataset.catalogFilter==='relicCategory');
const ancientButtons=buttons.filter(button=>button.dataset.catalogFilter==='ancient');
const relicGroupMembers=new Map([...document.querySelectorAll('.relic-ancient-group,.relic-section')].map(group=>[group,[...group.querySelectorAll('.entry')]]));
const relicCategoryStorageKey='sts2.relics.category';
let rememberedCategory={category:'Ancient',ancient:''};
try{const saved=JSON.parse(localStorage.getItem(relicCategoryStorageKey));if(categoryButtons.some(button=>button.value===saved?.category))rememberedCategory={category:saved.category,ancient:ancientButtons.some(button=>button.value===saved.ancient)?saved.ancient:''};}catch{}
function restoreRelicCategory(){
 for(const button of categoryButtons)button.setAttribute('aria-pressed',String(button.value===rememberedCategory.category));
 for(const button of ancientButtons)button.setAttribute('aria-pressed',String(rememberedCategory.category==='Ancient'&&button.value===rememberedCategory.ancient));
}
restoreRelicCategory();
function filter(){
 const query=search.value.trim().toLowerCase();
 const queries=[...new Set(query.split(/[\\s、，,+]+/).filter(Boolean))];
 const selected={};
 for(const button of buttons){const key=button.dataset.catalogFilter;selected[key]??=new Set();if(button.getAttribute('aria-pressed')==='true')selected[key].add(button.value);}
 const selectedCategory=[...(selected.relicCategory||[])][0];
 const ancientSubmenu=document.querySelector('.relic-ancient-subfilters');if(ancientSubmenu)ancientSubmenu.hidden=selectedCategory!=='Ancient';
 let count=0;
 for(const entry of entries){
  const starterRole=document.getElementById('main-content').dataset.relicSortRole;
  const matches=Object.entries(selected).every(([key,values])=>!values.size||values.has(entry.dataset[key]));
  const exact=query.length>=2&&query.startsWith('"')&&query.endsWith('"');
  const matchesSearch=exact?[...entry.querySelectorAll('.relic-name-en,.relic-name-zh,.catalog-name-en')].some(node=>node.textContent.trim().toLowerCase()===query.slice(1,-1)):!queries.length||queries.some(value=>entry.textContent.toLowerCase().includes(value));
  const exclusiveRole=entry.dataset.pool?.toLowerCase();
  const matchesRole=!starterRole||selectedCategory==='Starter'||!['ironclad','silent','regent','necrobinder','defect','fool'].includes(exclusiveRole)||exclusiveRole===starterRole;
  entry.hidden=!matchesRole||!matches||!matchesSearch;if(!entry.hidden)count++;
 }
 for(const group of document.querySelectorAll('.relic-ancient-group')){const count=relicGroupMembers.get(group).filter(entry=>!entry.hidden).length;group.hidden=!count;group.querySelector('.relic-ancient-group-count').textContent='('+count+')';}
 for(const section of document.querySelectorAll('.relic-section')){const count=relicGroupMembers.get(section).filter(entry=>!entry.hidden).length;section.hidden=!count;section.querySelector('.relic-section-count').textContent='('+count+')';}
 document.getElementById('empty').hidden=count>0;
 document.dispatchEvent(new Event('relicfilterschange'));
}
const cancelSearch=window.bindSearchInput(search,()=>{
 if(!search.value.trim())restoreRelicCategory();else for(const button of buttons)button.setAttribute('aria-pressed','false');
 filter();
});
for(const button of buttons)button.addEventListener('click',()=>{
 if(button.dataset.catalogFilter==='relicCategory')rememberedCategory={category:button.value,ancient:''};
 else rememberedCategory={category:'Ancient',ancient:rememberedCategory.ancient===button.value?'':button.value};
 restoreRelicCategory();
 try{localStorage.setItem(relicCategoryStorageKey,JSON.stringify(rememberedCategory));}catch{}
 search.value='';cancelSearch();filter();
});
filter();`;
module.exports = {controls, styles, script};

module.exports.styles += `
html body main#main-content .relic-filters > .catalog-filter-rows {
  display: grid;
  gap: 8px;
  width: 100%;
  min-width: 0;
}
.catalog-filter-row { display: grid; grid-template-columns: minmax(0, 1fr); align-items: center; gap: 8px; min-width: 0; }
.catalog-filter-buttons { display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; }
html body main#main-content .filters .catalog-filter-buttons button {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 40px;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--control-bg, var(--paper));
  color: var(--selection-color);
  font: 400 16px/1.4 Arial, "Microsoft JhengHei", sans-serif;
  cursor: pointer;
}
html body main#main-content .filters .catalog-filter-buttons button:is(:hover, :focus-visible, [aria-pressed=true]) {
  border-color: var(--selection-color);
  background: color-mix(in srgb, var(--selection-color) 15%, var(--paper));
}
`;

// These colors still style relic entries, independently of filter buttons.
const entryColors={Ancient:'#c4b5fd',Shop:categoryColors.Shop,Event:categoryColors.Event};
module.exports.styles += Object.entries(entryColors).map(([rarity,color]) => '\nhtml body #main-content .entry.relic[data-rarity='+rarity+'] {--rarity-color:'+color+'}\nhtml body #main-content .entry.relic[data-rarity='+rarity+'] [data-relic-rarity] {color:'+color+'}').join('');

module.exports.styles += `
html body main#main-content#main-content .relic-ancient-block {container-type:inline-size;--plain-rarity-color:#c5a2e8;--selection-color:#c5a2e8;--button-accent:#c5a2e8;border-color:#c5a2e8}
html body main#main-content#main-content .relic-ancient-buttons {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
html body main#main-content .relic-ancient-menu {display:contents}
@container (min-width:320px) {
 html body main#main-content#main-content .relic-ancient-buttons {grid-template-columns:repeat(4,minmax(0,1fr))}
}
@container (min-width:600px) {
 html body main#main-content#main-content .relic-ancient-buttons {grid-template-columns:repeat(9,minmax(0,1fr));align-items:center}
}
html body main#main-content .relic-ancient-menu>button {display:flex;align-items:center;justify-content:center;min-width:0;padding:8px 4px;border:1px solid #344454;border-radius:8px;background:#0b1119;cursor:pointer}
html body main#main-content#main-content#main-content#main-content .relic-ancient-buttons>button,
html body main#main-content#main-content#main-content#main-content .relic-ancient-menu>button {box-sizing:border-box;height:var(--catalog-icon-button-height)!important;min-height:var(--catalog-icon-button-height)!important;max-height:var(--catalog-icon-button-height)!important;align-self:center;display:flex;align-items:center;justify-content:center}
html body main#main-content#main-content#main-content .relic-ancient-block button:is(:hover,:focus-visible,[aria-pressed=true]) {border-color:#c5a2e8!important}
html body main#main-content#main-content#main-content .relic-ancient-block button[aria-pressed=true] {background:color-mix(in srgb,#c5a2e8 22%,#0d131a)!important;box-shadow:inset 0 0 0 1px color-mix(in srgb,#c5a2e8 40%,transparent)!important}
html body main#main-content .relic-ancient-menu>button>img {display:block;width:32px;max-width:100%;height:32px;object-fit:contain}
html body main#main-content#main-content#main-content#main-content#main-content #relic-filter-pool>button {border-color:var(--selection-color)!important}
html body main#main-content#main-content #relic-filter-pool .filter-character-icon {width:32px;height:32px}
`;

// Both pages share filtering behavior but have disjoint categories and storage.
module.exports.forPage=page=>{
 const ancient=page==='ancient',allowed=ancient?['Ancient']:['Shop','Event','Starter'],initial=allowed[0];
 const buttons=allowed.map(value=>'<button type="button" data-catalog-filter="relicCategory" value="'+value+'" aria-pressed="'+(value===initial)+'" style="--selection-color:'+categoryColors[value]+';--button-accent:'+categoryColors[value]+'" aria-label="'+value+'" title="'+value+'"><img class="relic-category-icon" src="'+categoryIcons[value]+'" alt="" width="32" height="32"></button>').join('');
 let markup='<div class="catalog-filter-rows" lang="en"><div class="catalog-filter-row relic-category-block"><div class="catalog-filter-buttons" id="relic-filter-category" role="group" aria-label="遺物分類">'+buttons+'</div></div>'+(ancient?'<div class="relic-ancient-subfilters" aria-label="遠古之民">'+require('../ancient/ancient-relics.cjs').renderFilterMenu()+'</div>':'')+'</div>';
 if(ancient)markup='<div class="catalog-filter-rows" lang="en"><div class="relic-ancient-subfilters" aria-label="遠古之民">'+require('../ancient/ancient-relics.cjs').renderFilterMenu()+'</div></div>';
 let code=script.replace("rememberedCategory={category:'Ancient',ancient:''}","rememberedCategory={category:'"+initial+"',ancient:''}").replace("'sts2.relics.category'",ancient?"'sts2.ancient.category'":"'sts2.relics.category'");
 if(ancient)code=code.replace("rememberedCategory={category:'Ancient',ancient:''}","rememberedCategory={category:'Ancient',ancient:'neow'}")
 .replace(/try\{const saved=JSON\.parse\(localStorage\.getItem\(relicCategoryStorageKey\)\);[^\n]+catch\{\}/,'')
 .replace("const selectedCategory=[...(selected.relicCategory||[])][0];","const selectedCategory='Ancient';");
 return {controls:markup,script:code,styles:module.exports.styles};
};
