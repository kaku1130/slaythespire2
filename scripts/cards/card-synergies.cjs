const images=require('../../data/cards/downloaded-card-images.json').cards;
const wiki=require('./card-wiki-sections.cjs');
const wikiLink=require('./wiki-card-link.cjs');
const searchText=require('./card-search-text.cjs');
const searchOnly=require('./search-only-cards.cjs');
const choiceStats=require('./render-choice-stats.cjs');
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const external='target="_blank" rel="noopener noreferrer"';

function renderEntry(card,pool){
  const image=images[card.id];
  const url=wikiLink(card);
  const variants=image.variants||[];
  const title='<h2 aria-label="'+esc([card.character,card.name,card.nameZh,card.rarity].join(' · '))+'">'+
    '<span lang="en">'+esc(card.name)+'</span><span lang="zh-Hant">'+esc(card.nameZh)+'</span></h2>';
  const stats=choiceStats(card);
  const meta=stats?'<div class="synergy-meta">'+stats+'</div>':'';
  const credit='<a class="synergy-wiki-link" href="'+esc(url)+'" '+external+' aria-label="'+esc(card.nameZh)+' · wiki.gg">'+
    '<img src="assets/cards/icons/wiki-gg.png" alt="wiki.gg" width="1713" height="396" loading="lazy" decoding="async"></a>';
  function layout(art,notes,index=0){
    const source=art.source||require('./card-source-link.cjs')(card);
    const heading=(index===0?title:'')+(variants.length?'<h3>'+esc(art.label)+'</h3>':'');
    const last=!variants.length||index===variants.length-1;
    const pictures=['base','upgraded'].map(version=>{
      if(!art[version]||(version==='upgraded'&&card.effect.upgraded===null))return '';
      const revision=image[version+'Revision'];
      const src=art[version]+(revision?'?v='+revision.slice(0,12):'');
      const alt=card.nameZh+(art.label?' · '+art.label:'')+(version==='upgraded'?'（升級後）':'（升級前）');
      return '<a href="'+esc(source)+'" '+external+' aria-label="'+esc(alt)+' · Untapped">'+
        '<img src="'+esc(src)+'" alt="'+esc(alt)+'" width="512" height="654" loading="lazy" decoding="async"></a>';
    }).join('');
    return '<div class="synergy-layout"><div class="synergy-presentation">'+heading+'<div class="synergy-images">'+pictures+'</div></div>'+
      '<div class="synergy-notes card-wiki-body" lang="en">'+meta+notes+(last?credit:'')+'</div></div>';
  }
  const content=wiki.content(card,new URL(url),variants,(variant,notes,index)=>
    '<div id="card-'+esc(card.id)+'--'+esc(variant.slug)+'" data-effect-variant="'+esc(variant.slug)+'">'+
      layout(variant,notes,index)+'</div>');
  return '<article class="synergy-entry" id="card-'+esc(card.id)+'" tabindex="-1" data-synergy-id="'+esc(card.id)+'"'+
    ' data-card-name-en="'+esc(card.name)+'" data-character-pool="'+esc(searchOnly.has(card.id)?'Other':pool)+'"'+
    ' data-type="'+esc(card.type)+'" data-rarity="'+esc(card.rarity)+'" data-search="'+esc(searchText(card))+'">'+
    (variants.length?content:layout(image,content))+'</article>';
}

function renderGroups(groups,details){
  return groups.map(({pool,icon,color,cards})=>{
    const entries=cards.map(({id,pool})=>renderEntry(details.get(id),pool));
    return '<section class="synergy-role-group" data-synergy-role="'+esc(pool.toLowerCase())+'" style="--synergy-role-color:'+esc(color)+'"'+(pool==='Ironclad'?'':' hidden')+'>'+
      '<h2 class="synergy-title"><img src="'+esc(icon)+'" alt="" width="28" height="28">'+esc(pool)+' Cards<span class="synergy-count">('+entries.length+')</span></h2>'+
      entries.join('\n')+'</section>';
  }).join('\n');
}

// References to multiplayer cards must not change the single-player list or counts.
function renderReferences(groups,details){
  const colors=new Map(groups.map(group=>[group.pool,group.color]));
  return [...details.values()].filter(require('./multiplayer-card.cjs')).map(card=>
    '<template id="reference-'+esc(card.id)+'"><section style="--synergy-role-color:'+esc(colors.get(card.character)||colors.get('Colorless'))+'">'+
    '<h2 class="synergy-title">多人遊戲卡牌</h2>'+renderEntry(card,card.character)+'</section></template>'
  ).join('');
}

// Cache the searchable text once, independent of the current statistics sort.
function createSynergyIndex(list){
  // Measure each bilingual name in em once. CSS fits it to the available width on resize.
  const measure=document.createElement('canvas').getContext('2d');
  if(measure)measure.font='italic 700 100px '+getComputedStyle(list).fontFamily;
  function fitName(heading){
    // Allow for the .4em gap between names and rounding.
    if(measure&&heading)heading.style.setProperty('--name-width',measure.measureText(heading.textContent).width/100+.55);
  }
  for(const template of document.querySelectorAll('template[id^="reference-"]')){
    fitName(template.content.querySelector('.synergy-presentation h2'));
  }
  const groups=Array.from(list.querySelectorAll('.synergy-role-group'),group=>{
    const count=group.querySelector('.synergy-count');
    const entries=Array.from(group.querySelectorAll('.synergy-entry'),item=>{
      const heading=item.querySelector('h2');
      const names=Array.from(heading.querySelectorAll('span'),node=>node.textContent.toLowerCase());
      fitName(heading);
      const text=[item.dataset.search,...Array.from(item.querySelectorAll('h3,h4,p,li,.wiki-values'),node=>node.textContent)]
        .join(' ').toLowerCase().replace(/\s+/g,' ');
      return {item,names,text};
    });
    return {group,count,entries};
  });
  const empty=list.querySelector('#empty');
  return function filterWiki(matches,queries,value){
    const query=value.trim().toLowerCase();
    const exact=query.length>=2&&query.startsWith('"')&&query.endsWith('"');
    let total=0;
    for(const {group,count,entries} of groups){
      let found=0;
      for(const {item,names,text} of entries){
        const match=exact ? names.includes(query.slice(1,-1)) : !queries.length||queries.some(q=>text.includes(q));
        item.hidden=!match||!matches(item);
        if(!item.hidden)found++;
      }
      group.hidden=!found;
      count.textContent='('+found+')';
      total+=found;
    }
    empty.hidden=!!total;
    return total;
  };
}
const panels='html body main#main-content#main-content #synergy-list';
const headingStyle='display:flex;align-items:center;gap:10px;box-sizing:border-box;max-width:100%;margin:0 0 16px;padding:12px;border:1px solid color-mix(in srgb,var(--synergy-role-color) 40%,#354454);border-left:4px solid var(--synergy-role-color);border-radius:8px;background:color-mix(in srgb,var(--synergy-role-color) 12%,#0d131a);font:700 clamp(26px,2.4vw,34px)/1.35 Arial,"Microsoft JhengHei",sans-serif;color:#f0f4f8';
const styles=`
html body main#main-content {--other-pool-color:#ff8fbe;--card-common-color:${require('./rarity-text-colors.cjs').Common}}
html body main#main-content #tools #card-filter-character button[value="Other"] {--selection-color:var(--other-pool-color)}
html body main#main-content#main-content#main-content#main-content #tools button[aria-pressed] {font-size:20px!important;font-weight:700!important}
${panels} {--synergy-text-font:Arial,"Microsoft JhengHei",sans-serif;box-sizing:border-box;min-width:0;width:100%;text-align:left;color:#cbd5df;font:16px/1.6 var(--synergy-text-font);overflow-wrap:anywhere}
${panels} [hidden] {display:none!important}
${panels} .synergy-role-group {margin:20px 0;min-width:0}
${panels} .synergy-title {${headingStyle};font-size:clamp(18px,2vw,26px);flex-wrap:wrap;margin-bottom:12px}
${panels} .synergy-count {font-size:16px;color:var(--synergy-role-color)}
${panels} .synergy-entry {--entry-padding:clamp(14px,2vw,24px);container-type:inline-size;scroll-margin-top:calc(var(--site-header-height,80px) + 12px);display:block;box-sizing:border-box;margin:0 0 14px;padding:0 var(--entry-padding) 8px;border:1px solid var(--synergy-role-color);border-radius:10px;background:#101923;white-space:normal}
${panels} .synergy-entry[data-character-pool="Other"] {border-color:var(--other-pool-color)}
${panels} .synergy-presentation>h2 {display:flex;justify-content:center;align-items:center;gap:.4em;margin:0 0 8px;padding:0;border-bottom:0;text-align:center;white-space:nowrap;color:var(--card-name-color,#fff);font:italic 700 min(clamp(24px,2vw,28px),calc(100cqi / var(--name-width,16)))/1 var(--synergy-text-font)}
${panels} .synergy-presentation>h2 span {display:flex;align-items:center;box-sizing:border-box;flex:none;height:1.2em}
/* Center the CJK glyphs on the Latin capitals rather than their shared baseline. */
${panels} .synergy-presentation>h2 [lang="zh-Hant"] {padding-top:.1em}
${panels} .synergy-presentation>h3 {margin:8px 0;text-align:center}
${panels} .synergy-layout {
 --synergy-columns:repeat(2,minmax(0,1fr));--synergy-gap:clamp(12px,1.5vw,22px);
 margin:14px 0 0;
}
${panels} .synergy-entry .synergy-notes.card-wiki-body {
 display:grid;grid-template-columns:var(--synergy-columns);gap:14px var(--synergy-gap);
 min-width:0;padding:14px 0 0;font-size:var(--wiki-h4-size);line-height:1.5;
}
${panels} .synergy-notes>section>h3:first-child {margin-top:0}
${panels} .synergy-notes>:is(.synergy-meta,.wiki-empty,.synergy-wiki-link) {grid-column:1/-1}
${panels} .synergy-meta {container-type:inline-size}
${require('./spirenet-card-performance.cjs').styles}
${panels} .synergy-images {display:grid;grid-template-columns:var(--synergy-columns);gap:var(--synergy-gap);justify-items:center}
${panels} .synergy-images a {display:block;min-width:0;width:80%;border-radius:8px}
${panels} .synergy-images a:only-child {grid-column:1/-1;width:calc((100% - var(--synergy-gap)) * .4)}
${panels} .synergy-images a:focus-visible {outline:2px solid #88cafa}
${panels} .synergy-images img {display:block;width:100%;height:auto;object-fit:contain}
${panels} .synergy-wiki-link {display:flex;align-items:center;box-sizing:border-box;width:min(88px,100%);min-height:44px;margin:0 auto;border-radius:6px}
${panels} .synergy-wiki-link img {display:block;width:100%;height:auto}
${panels} .synergy-wiki-link:hover img {filter:brightness(1.15)}
${panels} .synergy-wiki-link:focus-visible {outline:2px solid #88cafa;outline-offset:3px}
/* Stack the entire reading order on phones and iPad mini, including landscape. */
@media (max-width:768px), (max-width:1133px) and (max-height:809px) and (pointer:coarse) {
 ${panels} .synergy-layout {--synergy-columns:minmax(0,1fr);--synergy-gap:14px}
 ${panels} .synergy-entry .synergy-notes.card-wiki-body {margin-top:16px;border-top:2px solid #466078;padding-inline:clamp(12px,1.4vw,20px)}
 /* Fill the inside of the card border without clipping the star cost. */
 ${panels} .synergy-images {gap:4px;margin-inline:calc(-1 * var(--entry-padding))}
 ${panels} .synergy-images a,${panels} .synergy-images a:only-child {width:min(100%,512px)}
 ${panels} .spire-performance .spire-metrics>div {padding-inline:10px}
}
${panels} .card-wiki-body section:not(.card-choice-stats) {display:block;margin:0;padding:0;border:0;background:none}
${panels} .card-wiki-body a {color:#88cafa}
${panels} .card-synergy-link:hover {text-decoration:underline}
${panels} .wiki-credit {margin:16px 0;text-align:center;color:#aab6c4;font-size:14px}
${panels} .wiki-credit a {color:#88cafa}
`;
module.exports={renderGroups,renderReferences,createSynergyIndex,styles,headingStyle};
