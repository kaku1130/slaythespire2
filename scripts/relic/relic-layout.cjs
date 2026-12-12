process.chdir(require('node:path').resolve(__dirname,'../..'));
const relicCategory=require('./relic-category.cjs');
const comparePoolNames=require('../cards/pool-name-order.cjs');
const poolColors=require('../cards/pool-colors.cjs');
const groups=[['Shared','Colorless'],['Ancient','Ancient'],['Event','Event'],['Fallback','Other'],['Ironclad','Ironclad'],['Silent','Silent'],['Regent','Regent'],['Necrobinder','Necrobinder'],['Defect','Defect'],['Fool','Fool']].map(([pool,label])=>[pool,label,poolColors[pool]]);
const iconNames={Fool:'fool',Ironclad:'ironclad',Silent:'silent',Defect:'defect',Necrobinder:'necrobinder',Regent:'regent',Shared:'colorless',Event:'event',Fallback:'other'};
const ancientOwners=new Map(Object.entries(require('./ancient-order.cjs')).flatMap(([slug,ids])=>ids.map(id=>[id,slug])));
const rarityOrder=['Starter','Common','Uncommon','Rare','Shop','Event','Ancient','None'];
const firstRelics={Fool:['SONG_BOW','STORYTELLER'],Ironclad:['BURNING_BLOOD','BLACK_BLOOD'],Silent:['RING_OF_THE_SNAKE','RING_OF_THE_DRAKE'],Regent:['DIVINE_RIGHT','DIVINE_DESTINY'],Necrobinder:['BOUND_PHYLACTERY','PHYLACTERY_UNBOUND'],Defect:['CRACKED_CORE','INFUSED_CORE']};
function compare(a,b){const group=x=>groups.findIndex(g=>g[0]===x.pool),first=x=>{const index=firstRelics[x.pool]?.indexOf(x.id)??-1;return index<0?2:index;},rarity=x=>{const index=rarityOrder.indexOf(x.rarity);return index<0?rarityOrder.length:index;};return group(a)-group(b)||first(a)-first(b)||rarity(a)-rarity(b)||comparePoolNames(a,b);}

const escapeHtml = text => text.replace(/[&<>]/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;'})[char]);

const rarityLabels = {Common:'普通',Uncommon:'罕見',Rare:'稀有',Ancient:'先古之民',Shop:'商店',Event:'事件',Starter:'初始',None:'無'};
function renderClassification(rarity, {localized = false, label} = {}) {
  return '<span data-relic-rarity="' + escapeHtml(rarity) + '">' + escapeHtml(label || (localized ? rarityLabels[rarity] || rarity : rarity)) + '</span>';
}

function formatCard(article, item, {localizedRarity = false, imageSourceLink = false} = {}) {
  return article.replace(/(<img\b[^>]*>)<div class="relic-title-row"><h2>(.*?) <span class="catalog-name-en" lang="en">(.*?)<\/span><\/h2><div class="tag">[^<]*(.*?)<\/div><\/div><p(?: lang="en")?>(.*?)<\/p>/s,
    (_, image, localizedName, englishName, ranking, localizedEffect) => {
      const {nameLink}=require('../cards/item-source-links.cjs');
      return '<div class="relic-card-text">' + (imageSourceLink ? nameLink(item,image,'relic-image-link','zh-Hant') : image) + '<h2>' + (imageSourceLink ? '<span class="relic-name-zh" lang="zh-Hant">'+localizedName+'</span>' : nameLink(item,localizedName,'relic-name-zh','zh-Hant'))
        + (imageSourceLink ? '<span class="relic-name-en" lang="en">'+englishName+'</span>' : nameLink(item,englishName,'relic-name-en','en'))
        + '</h2><p lang="en">' + localizedEffect + '</p>'
        + '<div class="relic-rarity-row" lang="' + (localizedRarity ? 'zh-Hant' : 'en') + '">' + renderClassification(item.rarity, {localized:localizedRarity}) + '</div>'
        + (ranking ? '<div class="tag relic-card-ranking">' + ranking + '</div>' : '') + '</div>';
    });
}

function formatCatalogCard(article,item,options={}){
  const pool=groups.find(group=>group[0]===item.pool);
  const label=pool?.[1]||item.pool;
  const icon=iconNames[item.pool]||'other';
  let formatted=formatCard(article,item,options),ancientIcons='';
  if(item.rarity==='Ancient')formatted=formatted.replace(/<div class="tag relic-card-ranking">([\s\S]*?)<\/div>/,(_,ranking)=>{ancientIcons=ranking;return '';});
  const ownerName=item.rarity==='Ancient'?require('./ancient-relics.cjs').englishNames[ancientOwners.get(item.id)]:undefined;
  const rarity='<span class="relic-rarity-row" lang="en">'+ancientIcons+renderClassification(item.rarity,{label:ownerName})+'</span>';
  const owner=ancientOwners.get(item.id);
  const ancient=require('./ancient-relics.cjs');
  const cornerLabel=item.pool==='Ancient'&&owner?ancient.englishNames[owner]:label;
  const poolIcon=item.pool==='Ancient'?ancient.iconPath(owner||'neow'):'assets/cards/icons/'+icon+'.webp';
  const poolMarkup=label==='Colorless'?'':'<span class="relic-pool-corner" lang="en" title="'+escapeHtml(cornerLabel)+'" aria-label="'+escapeHtml(cornerLabel)+'"><img src="'+(options.prefix||'')+poolIcon+'" alt="" width="28" height="28"><span class="relic-pool-name">'+escapeHtml(cornerLabel)+'</span></span>';
  return formatted
    .replace('<article ','<article data-relic-category="'+relicCategory(item)+'" data-enchantments="'+require('../enchantments/relic-enchantments.cjs').isRelated(item)+'" data-ancient="'+(ancientOwners.get(item.id)||'')+'" ')
    .replace(/<div class="relic-rarity-row"[^>]*>[\s\S]*?<\/div>/,'')
    .replace(/(<a\b[^>]*class="relic-image-link[^"]*"[^>]*><img\b[^>]*><\/a>|<img\b[^>]*>)/,'<div class="relic-icon-row">'+poolMarkup+'$1</div>')
    .replace('</h2>','<span class="relic-metadata-row" style="--pool-color:'+pool[2]+'">'+rarity+'</span></h2>');
}

function render(content,items){
 const articles=new Map([...content.matchAll(/<article\b[^>]*id="([^"]+)"[\s\S]*?<\/article>/g)].map(m=>[m[1],m[0]]));
 const {order,names,englishNames,iconPath}=require('./ancient-relics.cjs');
 const renderCards=members=>'<div class="catalog">'+members.map(x=>formatCatalogCard(articles.get(x.id).replace('class="entry relic"','class="entry relic catalog-relic-card" data-relic-id="'+x.id+'"'),x,{imageSourceLink:true}).replace('</article>',require('./render-spirenet-relic-stats.cjs')(x.id)+'</article>')).join('')+'</div>';
 const catalogGroups=[['Ancient','Ancient','#c5a2e8'],['Shop','Shop','#00d3bd'],['Event','Event','#f472b6'],['Starter','Starter','#aab6c4']];
 return catalogGroups.map(([pool,label,color])=>{
  const members=items.filter(x=>relicCategory(x)===pool).sort(compare);
  const body=pool==='Ancient'?Object.keys(order).map(slug=>{
   const name=englishNames[slug];
   const owned=members.filter(x=>ancientOwners.get(x.id)===slug);
   return owned.length?'<div class="relic-ancient-group" data-ancient-group="'+slug+'"><h3 class="relic-ancient-group-title"><img class="relic-group-icon" src="'+iconPath(slug)+'" alt="" width="28" height="28"><span class="relic-ancient-group-names"><span lang="zh-Hant">'+names[slug]+'</span><span lang="en">'+name+'</span></span> <span class="relic-ancient-group-count">('+owned.length+')</span></h3>'+renderCards(owned)+'</div>':'';
  }).join(''):renderCards(members);
  const poolIcon=pool==='Ancient'?iconPath('neow'):'assets/cards/icons/'+({Shop:'colorless',Event:'event',Starter:'other'}[pool]||'other')+'.webp';
  return members.length?'<section class="relic-section" data-pool="'+pool+'" style="--pool-color:'+color+'"><h2 class="relic-section-title" lang="en"><img class="relic-group-icon" src="'+poolIcon+'" alt="" width="28" height="28"><span>'+label+'</span> <span class="relic-section-count">('+members.length+')</span></h2>'+body+'</section>':'';
 }).join('');
}
const styles='.relic-section{margin:0 0 28px;padding:20px;border:1px solid var(--pool-color);border-radius:12px;background:color-mix(in srgb,var(--pool-color) 3%,var(--bg))}.relic-group-icon{width:28px;height:28px;object-fit:contain;flex-shrink:0}@media(max-width:640px){.relic-section{padding:12px}}.relic-section-title{display:flex;align-items:center;gap:10px;color:var(--pool-color);font-size:24px;margin:0 0 16px}.relic-section-count{font-size:16px;font-weight:400;color:var(--muted)}.relic-section .catalog{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.relic[data-rarity=Ancient]{--rarity-color:#c084fc}.relic[data-rarity=Shop]{--rarity-color:#b08968}.relic[data-rarity=Starter],.relic[data-rarity=None]{--rarity-color:#a1a1aa}@media(max-width:1023px){.relic-section .catalog{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:639px){.relic-section .catalog{grid-template-columns:1fr}}';
module.exports={compare,render,styles,formatCard,formatCatalogCard,renderClassification};

module.exports.styles += '\n.relic-ancient-group{margin:0 0 24px}.relic-ancient-group[hidden]{display:none!important}.relic-ancient-group-title{display:flex;align-items:center;gap:10px;margin:0 0 16px;color:var(--pool-color);font-size:22px}.relic-ancient-group-count{font-size:16px;font-weight:400;color:var(--muted)}';
module.exports.styles += '\n.relic-ancient-group-title{flex-wrap:wrap}.relic-ancient-group-names{display:inline-flex;align-items:baseline;gap:8px;min-width:0;max-width:100%}.relic-ancient-group-names>span{min-width:0;overflow-wrap:anywhere}';

module.exports.styles += `
.relic-card-text h3 .relic-card-classification { display: inline; margin-inline-start: 6px; font-weight: 400; }
`;

module.exports.styles += `
.relic-name-zh { display: block; }
.relic-name-row { display: flex; flex-wrap: nowrap; align-items: baseline; gap: 8px; min-width: 0; }
.relic-name-en { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.relic-card-text h3 .relic-card-classification { flex: 0 0 auto; margin-inline-start: 0; white-space: nowrap; }
`;

module.exports.styles += `
.relic-card-text h3 {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 8px;
  row-gap: 4px;
}
.relic-name-zh,
.relic-name-row { display: contents; }
.relic-name-en {
  min-width: 0;
  max-width: 100%;
  overflow: visible;
  text-overflow: clip;
  white-space: normal;
  overflow-wrap: anywhere;
}
.relic-card-text h3 .relic-card-classification {
  flex: 0 1 auto;
  max-width: 100%;
  white-space: normal;
}
`;

module.exports.styles += `
.relic-card-text h3 .relic-name-zh,
.relic-card-text h3 .relic-name-en {
  color: var(--rarity-color, var(--ink));
}
.relic-card-classification [data-relic-rarity] { display: none; }
`;

module.exports.styles += `
html body main#main-content .relic-icon-row > .relic-image-link {grid-column:2;grid-row:1;justify-self:center;display:block;width:72px;height:72px}
html body main#main-content .relic-image-link > img {display:block;width:72px;height:72px;object-fit:contain;margin:0}
html body main#main-content .relic-image-link:focus-visible {outline:2px solid #74b3e6;outline-offset:4px;border-radius:4px}
`;
