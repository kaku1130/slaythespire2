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
      return '<a href="'+esc(source)+'" '+external+' title="雙擊開啟 Untapped" aria-label="'+esc(alt)+' · Untapped">'+
        '<img src="'+esc(src)+'" alt="'+esc(alt)+'" width="512" height="654" loading="lazy" decoding="async"></a>';
    }).join('');
    return '<div class="synergy-layout"><div class="synergy-presentation">'+heading+'<div class="synergy-images">'+pictures+'</div></div>'+
      '<div class="synergy-notes card-wiki-body" lang="en">'+meta+
      '<div class="card-note"><button type="button" class="detail-toggle" aria-expanded="false">&#x1F4CB;Contents</button>'+
      notes+(last?credit:'')+'</div></div></div>';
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

const stackedMedia='(max-width:768px), (max-width:1133px) and (max-height:809px) and (pointer:coarse)';
function createSynergyIndex(list,stacked){
  const references=document.querySelectorAll('template[id^="reference-"]');
  const manualNotes=new WeakSet();
  function syncNoteDefaults(){
    for(const root of [list,...Array.from(references,t=>t.content)]){
      for(const button of root.querySelectorAll('.detail-toggle')){
        if(!manualNotes.has(button))button.setAttribute('aria-expanded',String(!stacked.matches));
      }
    }
  }
  syncNoteDefaults();
  stacked.addEventListener('change',syncNoteDefaults);
  const doubleTapMs=200;
  let lastTap;
  list.addEventListener('click',event=>{
    const link=event.target.closest('.synergy-images a');
    if(!link||event.detail===0){
      lastTap=null;
      return; // Keyboard activation follows the link directly.
    }
    const other=link.nextElementSibling||link.previousElementSibling;
    const canSwitch=other&&getComputedStyle(other).visibility==='hidden';
    // Both mobile versions share a link destination. Switch immediately on
    // each tap so a double tap restores the original art before navigation.
    const target=canSwitch?link.parentElement:link;
    if(canSwitch)target.classList.toggle('show-upgrade');
    // A browser can report detail=2 even after the mobile tap window has closed.
    const useTapWindow=canSwitch||event.pointerType==='touch'||matchMedia('(pointer:coarse)').matches;
    const repeat=lastTap?.target===target&&(useTapWindow
      ?event.timeStamp-lastTap.time<doubleTapMs
      :event.detail===2);
    lastTap=repeat?null:{target,time:event.timeStamp};
    if(!repeat)event.preventDefault();
  });
  list.addEventListener('click',event=>{
    const button=event.target.closest('.detail-toggle,.combat-toggle');
    if(!button)return;
    if(button.matches('.detail-toggle'))manualNotes.add(button);
    const open=button.getAttribute('aria-expanded')!=='true';
    button.setAttribute('aria-expanded',String(open));
  });
  // Measure each bilingual name in em once. CSS fits it to the available width on resize.
  const measure=document.createElement('canvas').getContext('2d');
  if(measure)measure.font='700 100px '+getComputedStyle(list).fontFamily;
  function fitName(heading){
    // Allow for the .4em gap between names and rounding.
    if(measure&&heading)heading.style.setProperty('--name-width',measure.measureText(heading.textContent).width/100+.55);
  }
  for(const template of references){
    fitName(template.content.querySelector('.synergy-presentation h2'));
  }
  const groups=Array.from(list.querySelectorAll('.synergy-role-group'),group=>{
    const count=group.querySelector('.synergy-count');
    const entries=Array.from(group.querySelectorAll('.synergy-entry'),item=>{
      const heading=item.querySelector('h2');
      fitName(heading);
      const text=item.dataset.search.toLowerCase().replace(/\s+/g,' ');
      return {item,text};
    });
    return {group,count,entries};
  });
  const empty=list.querySelector('#empty');
  return function filterWiki(matches,queries){
    let total=0;
    for(const {group,count,entries} of groups){
      let found=0;
      for(const {item,text} of entries){
        const match=!queries.length||queries.some(q=>text.includes(q));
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
${panels} .synergy-entry {--entry-padding:clamp(14px,2vw,24px);container-type:inline-size;scroll-margin-top:calc(var(--site-header-height,80px) + 12px);display:block;box-sizing:border-box;margin:0 0 14px;padding:0 var(--entry-padding) 8px;border:1px solid var(--synergy-role-color);border-radius:10px;background:#000;white-space:normal}
${panels} .synergy-entry[data-character-pool="Other"] {border-color:var(--other-pool-color)}
${panels} .synergy-presentation>h2 {display:flex;justify-content:center;align-items:center;gap:.4em;margin:0 0 8px;padding:0;border-bottom:0;text-align:center;white-space:nowrap;color:var(--card-name-color,#fff);font:700 min(clamp(24px,2vw,28px),calc(100cqi / var(--name-width,16)))/1 var(--synergy-text-font)}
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
${panels} .card-note>section>h3:first-child {margin-top:0}
${panels} .card-note :is(h3,h4) b[data-wiki-keyword] {color:inherit;font:inherit}
${panels} :is(.synergy-meta,.card-note,.wiki-empty,.synergy-wiki-link) {grid-column:1/-1}
${panels} .synergy-meta {container-type:inline-size}
${require('./spirenet-card-performance.cjs').styles}
${panels} .synergy-images {display:grid;grid-template-columns:var(--synergy-columns);gap:var(--synergy-gap);justify-items:center}
${panels} .synergy-images a {display:block;min-width:0;width:80%;border-radius:8px;touch-action:manipulation;user-select:none}
${panels} .synergy-images a:only-child {grid-column:1/-1;width:calc((100% - var(--synergy-gap)) * .4)}
${panels} .synergy-images a:focus-visible {outline:2px solid #88cafa}
${panels} .synergy-images img {display:block;width:100%;height:auto;object-fit:contain}
${panels} .synergy-wiki-link {display:flex;align-items:center;box-sizing:border-box;width:min(88px,100%);min-height:44px;margin:0 auto;border-radius:6px}
${panels} .synergy-wiki-link img {display:block;width:100%;height:auto}
${panels} .synergy-wiki-link:hover img {filter:brightness(1.15)}
${panels} .synergy-wiki-link:focus-visible {outline:2px solid #88cafa;outline-offset:3px}
${panels} .card-note>button.detail-toggle,${panels} .spire-heading button.combat-toggle {
 grid-column:1/-1;display:block;width:100%;box-sizing:border-box;min-height:44px;height:auto;margin:0;padding:6px 10px;
 border:1px solid #354454;border-radius:10px;background:#000;color:#e8c273;font:700 calc(var(--wiki-h4-size) + 2px)/1.35 var(--synergy-text-font);cursor:pointer;
}
${panels} .card-note {
 color:var(--ink);
 display:grid;grid-template-columns:var(--synergy-columns);gap:14px var(--synergy-gap);min-width:0;
 border:1px solid #344454;border-radius:10px;background:#000;
}
${panels} .card-note>button.detail-toggle {border:0;background:transparent}
${panels} .card-note:has(>.detail-toggle[aria-expanded=true]) {padding-bottom:14px}
${panels} .synergy-entry .card-note>:is(section,.wiki-empty) {margin-inline:var(--entry-padding)}
${panels} .synergy-entry .synergy-notes.card-wiki-body .card-note>.detail-toggle[aria-expanded=false]~* {display:none}
${panels} .spire-heading button.combat-toggle {display:none}
${panels} .detail-toggle:hover,${panels} .combat-toggle:hover {color:#ffe29a}
${panels} :is(.detail-toggle,.combat-toggle)::after {content:' \\25be'}
${panels} :is(.detail-toggle,.combat-toggle)[aria-expanded=true]::after {content:' \\25b4'}
/* Stack the entire reading order on phones and iPad mini, including landscape. */
@media ${stackedMedia} {
 ${panels} .synergy-layout {--synergy-columns:minmax(0,1fr);--synergy-gap:14px}
 ${panels} .synergy-entry .synergy-notes.card-wiki-body {margin:0;border-top:0;padding:8px 0 0}
 /* Fill the inside of the card border without clipping the star cost. */
 ${panels} .synergy-images {gap:4px;margin-inline:calc(-1 * var(--entry-padding))}
 ${panels} .synergy-images a,${panels} .synergy-images a:only-child {grid-area:1 / 1;width:min(100%,512px)}
 ${panels} .synergy-images:not(.show-upgrade) a+a,
 ${panels} .synergy-images.show-upgrade a:first-child:not(:only-child) {visibility:hidden}
 ${panels} .spire-metrics-heading>span {display:none}
 ${panels} .spire-heading button.combat-toggle {display:block;border:0;background:transparent}
 ${panels} .spire-metrics-heading:has([aria-expanded=false]) {margin:0}
 ${panels} .spire-metrics-heading:has([aria-expanded=false])+.spire-metrics {display:none}
 ${panels} .spire-performance {row-gap:var(--synergy-gap)}
 ${panels} .spire-performance>div:last-child {display:block}

 ${panels} .spire-performance .spire-metrics {grid-template-columns:minmax(0,1fr)}
 ${panels} .spire-performance .spire-metrics>div {
  display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;grid-row:auto;padding-inline:10px;
 }
 ${panels} .spire-metrics dt {flex-basis:100%}
 ${panels} .spire-metrics dd:last-child {container-type:normal;white-space:normal}
 ${panels} .spire-metrics .spire-detail {font-size:clamp(13px,5cqi,var(--wiki-h4-size))}
 ${panels} .spire-metrics .spire-detail>span:last-child {display:inline;white-space:nowrap}
}
${panels} .card-wiki-body section:not(.card-choice-stats) {display:block;margin:0;padding:0;border:0;background:none}
${panels} .card-wiki-body a {color:#88cafa}
/* Move the whole link to a fresh line before wrapping names wider than the column. */
${panels} .card-note .note-item-group {display:inline-block;width:max-content;max-width:100%;vertical-align:top}
${panels} .card-note .note-item-group>a {text-decoration-skip-ink:none}
${panels} .card-note .note-gallery {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(118px,100%),1fr));gap:12px;margin:10px 0}
${panels} .note-gallery figure {margin:0;min-width:0;text-align:center}
${panels} .note-gallery figure>a {display:block}
${panels} .note-gallery figure>a img {display:block;max-width:100%;width:auto;height:auto;max-height:180px;margin:auto;object-fit:contain}
${panels} .note-gallery figcaption {margin-top:5px;font-size:.9em;overflow-wrap:anywhere}
${panels} .card-note .note-item-start {display:inline-block;max-width:100%;text-decoration-line:inherit}
${panels} .card-note .note-item-icon {display:inline-block;width:1.3em;height:1.3em;vertical-align:-.3em;object-fit:contain;margin-right:.18em}
${panels} .card-note .note-keyword-icon,
#synergy-card-tooltip .wiki-item-effect img.note-keyword-icon {display:inline-block;width:1.15em;height:1.15em;vertical-align:-.22em;object-fit:contain;margin-right:.18em}
#synergy-card-tooltip .note-effect-term {white-space:nowrap}
#synergy-card-tooltip .note-action {
 --site-button-height:auto;display:inline-flex;flex:none;align-items:center;justify-content:center;box-sizing:border-box;
 padding:0;margin:0;background:none;border:0;border-radius:6px;box-shadow:none;color:var(--item-color);font:inherit;
 cursor:pointer;touch-action:manipulation;
}
#synergy-card-tooltip .wiki-item-name .note-action {padding:7px;margin:-7px}
#synergy-card-tooltip .note-effect-term .note-action {vertical-align:-.22em}
#synergy-card-tooltip .note-action:is(:hover,:focus-visible) {outline:2px solid currentColor;outline-offset:2px}
#synergy-card-tooltip .wiki-item-name [lang=zh-Hant] {display:inline-block;max-width:100%;font-size:.9em}
#synergy-card-tooltip .wiki-keyword-preview .wiki-item-name img {flex:none}
/* Use the illustration above the type ribbon as a square thumbnail. */
#synergy-card-tooltip .wiki-card-art {overflow:hidden;border-radius:8px}
#synergy-card-tooltip .wiki-item-preview .wiki-card-art img {object-fit:cover;object-position:top;transform:scale(2.35);transform-origin:50% 39%;filter:none}
#synergy-card-tooltip .wiki-card-info {margin-top:3px;color:#cbd5df;font-size:15px}
#synergy-card-tooltip .note-upgrade {color:#7fff00}
#synergy-card-tooltip .wiki-item-effect del {text-decoration:line-through 2px}
#synergy-card-tooltip .note-value {white-space:nowrap}
${panels} .card-synergy-link:hover {text-decoration:underline}
${panels} .wiki-credit {margin:16px 0;text-align:center;color:#aab6c4;font-size:14px}
${panels} .wiki-credit a {color:#88cafa}
`;
module.exports={renderGroups,renderReferences,createSynergyIndex,stackedMedia,styles,headingStyle};
