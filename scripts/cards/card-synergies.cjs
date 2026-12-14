const snapshot=require('../../data/cards/spirenet-synergy-pairs.json');
const names=new Map(require('../../data/cards/cards-zh-TW.json').cards.map(card=>[card.id,card.name]));
const roles=['ironclad','silent','regent','necrobinder','defect','fool'];
const poolColors=require('./pool-colors.cjs');
const cards=new Map(require('../../data/cards/cards-source.json').map(card=>[card.id,card]));
const colors={...require('./rarity-text-colors.cjs'),Basic:'#b9c2cc',Uncommon:'#4f9bd9',Curse:'#cf8098',Status:'#aab6c4',Quest:'#6ac1b4',Token:'#aab6c4'};
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function cardButton(id,language='zh'){const card=cards.get(id),rarity=card.rarity,name=language==='en'?card.name:names.get(id);return '<a href="'+esc(require('./card-source-link.cjs')({...card,character:card.pool}))+'" target="_blank" rel="noopener noreferrer" class="card-synergy-link" data-synergy-card="'+esc(id)+'" data-rarity="'+esc(rarity)+'" style="--synergy-color:'+colors[rarity]+'" aria-label="開啟卡牌網站：'+esc(name)+'">'+esc(name)+'</a>';}
function pairLabel(pair,language){return '<span class="synergy-pair-'+language+'" lang="'+(language==='en'?'en':'zh-Hant')+'"><span aria-hidden="true">'+pair.rank+'. </span>'+pair.cardIds.map(id=>cardButton(id,language)).join(' + ')+'</span>';}
function renderTop20(id,{hidden=false}={}){
 return '<section id="'+id+'" class="synergy-top20" lang="zh-Hant" aria-label="六職業 Synergy Cards"'+(hidden?' hidden':'')+'>'+roles.map(role=>{
  const data=snapshot.roles[role],title=role.charAt(0).toUpperCase()+role.slice(1)+' Synergy Cards';
  if(!data)throw Error('Missing synergy pairs: '+role);
  return '<section class="synergy-role-group" data-synergy-role="'+role+'" aria-labelledby="'+id+'-'+role+'-title"><h2 id="'+id+'-'+role+'-title" lang="en"><img class="synergy-role-icon" src="assets/cards/icons/'+role+'.webp" alt="" width="28" height="28"><span>'+title+'</span></h2><ol data-synergy-role="'+role+'" data-source="'+esc(data.source)+'">'+data.pairs.map(pair=>'<li data-synergy-rank="'+pair.rank+'" data-synergy-cards="'+esc(pair.cardIds.join('|'))+'">'+'<div class="synergy-pair-languages">'+pairLabel(pair,'en')+pairLabel(pair,'zh')+'</div></li>').join('')+'</ol></section>';
 }).join('')+'</section>';
}
function setupSynergies(){
 const hideCardTooltip=(()=>{
  const tooltip=document.createElement('div');tooltip.id='synergy-card-tooltip';tooltip.setAttribute('role','tooltip');tooltip.setAttribute('popover','manual');tooltip.hidden=true;
  const image=document.createElement('img');tooltip.append(image);document.body.append(tooltip);
  let trigger=null,describedBy=null;
  function hide(){if(tooltip.hidePopover&&tooltip.matches(':popover-open'))tooltip.hidePopover();tooltip.hidden=true;delete tooltip.dataset.open;if(trigger){if(describedBy===null)trigger.removeAttribute('aria-describedby');else trigger.setAttribute('aria-describedby',describedBy);}trigger=null;}
  function show(button){
   const source=document.getElementById('card-'+button.dataset.synergyCard)?.querySelector('.downloaded-card-image:not([hidden])');if(!source)return;
   if(trigger!==button)hide();
   const host=document.querySelector('#card-image-dialog[open]')||document.body;
   if(tooltip.parentElement!==host){hide();host.prepend(tooltip);}
   if(!trigger){trigger=button;describedBy=button.getAttribute('aria-describedby');}
   const bounds=button.getBoundingClientRect(),menu=document.getElementById('tools').getBoundingClientRect();
   const topEdge=Math.max(12,Math.min(menu.bottom+8,innerHeight-80));
   const listWidth=source.getBoundingClientRect().width||document.querySelector('#card-scroll tr:not([hidden]) .downloaded-card-art')?.getBoundingClientRect().width||280;
   const ratio=source.naturalWidth/source.naturalHeight||512/654,width=Math.min(listWidth,innerWidth-24,Math.max(60,innerHeight-topEdge-12)*ratio),height=width/ratio;
   let left=bounds.right+12;if(left+width>innerWidth-12)left=bounds.left-width-12;left=Math.max(12,Math.min(left,innerWidth-width-12));
   const top=Math.max(topEdge,Math.min(bounds.top+(bounds.height-height)/2,innerHeight-height-12));
   image.src=source.currentSrc||source.src;image.alt=source.alt;
   tooltip.style.left=left+'px';tooltip.style.top=top+'px';tooltip.style.width=width+'px';tooltip.style.height=height+'px';tooltip.hidden=false;tooltip.dataset.open='true';
   button.setAttribute('aria-describedby',tooltip.id);if(tooltip.showPopover&&!tooltip.matches(':popover-open'))tooltip.showPopover();
  }
  document.addEventListener('pointerover',event=>{if(event.pointerType==='touch')return;const button=event.target.closest('[data-synergy-card]');if(button&&button!==trigger)show(button);});
  document.addEventListener('pointerout',event=>{if(trigger&&trigger.contains(event.target)&&!trigger.contains(event.relatedTarget))hide();});
  document.addEventListener('focusin',event=>{const button=event.target.closest('[data-synergy-card]');if(button?.matches(':focus-visible'))show(button);});
  document.addEventListener('focusout',event=>{if(trigger===event.target)hide();});
  document.addEventListener('click',hide);document.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);
  document.addEventListener('keydown',event=>{if(event.key==='Escape')hide();});document.getElementById('card-image-dialog').addEventListener('close',hide);
  return hide;
 })();
 window.updatePreviewCardSynergies=()=>{const panel=document.getElementById('card-image-synergy-top20');if(panel)panel.hidden=false;};
 window.updateCardSynergies=()=>{hideCardTooltip();};
}
const panels='html body :is(#card-synergy-top20#card-synergy-top20,#card-image-synergy-top20#card-image-synergy-top20)';
const styles=`
${panels} {display:block;flex:none;grid-column:1/-1;order:100;box-sizing:border-box;width:100%;min-width:0;max-width:100%;margin:24px 0 16px;padding:16px;border:1px solid #354454;border-radius:10px;background:#0d131a;color:#cbd5df;text-align:left;container:synergy-panel / inline-size;--synergy-font-size:clamp(20px,1.45vw,26px)}
${panels}[hidden],${panels}>ol[hidden] {display:none!important}
${panels}>.synergy-role-group {min-width:0;scroll-margin-top:0}
${roles.map(role=>panels+'>.synergy-role-group[data-synergy-role="'+role+'"] {--synergy-role-color:'+poolColors[role.charAt(0).toUpperCase()+role.slice(1)]+'}').join('\n')}
${panels}>.synergy-role-group+.synergy-role-group {margin-top:24px;padding-top:24px;border-top:1px solid #354454}
${panels} .synergy-role-group>h2 {display:flex;align-items:center;gap:10px;box-sizing:border-box;max-width:100%;margin:0 0 16px;padding:12px;border:1px solid color-mix(in srgb,var(--synergy-role-color) 40%,#354454);border-left:4px solid var(--synergy-role-color);border-radius:8px;background:color-mix(in srgb,var(--synergy-role-color) 12%,#0d131a);font:700 clamp(26px,2.4vw,34px)/1.35 Arial,"Microsoft JhengHei",sans-serif;color:#f0f4f8}
${panels} .synergy-role-group>h2>span {min-width:0;overflow-wrap:anywhere}
${panels} .synergy-role-group>h2>.synergy-role-icon {display:block;flex:none;width:32px;height:32px;max-height:32px;margin:0;object-fit:contain;cursor:inherit}
${panels} .synergy-role-group>ol {display:grid;grid-template-columns:minmax(0,1fr);gap:8px;list-style:none;margin:0;padding:0}
${panels} .synergy-pair-languages {display:grid;grid-template-columns:minmax(0,1fr);gap:24px;min-width:0}
${panels} .synergy-pair-en {display:none;min-width:0}
${panels} .synergy-pair-zh {display:block;min-width:0}
${panels} li {min-width:0;margin:0;padding:6px 8px;border-bottom:1px solid #293340;overflow-wrap:anywhere;font:500 var(--preview-english-font-size,var(--synergy-font-size))/1.6 Arial,"Microsoft JhengHei",sans-serif}
${panels} .card-synergy-link {--site-button-height:auto;display:inline-flex;align-items:center;justify-content:center;width:auto;min-width:0;max-width:100%;margin:0;padding:0;border:0;border-radius:3px;background:transparent;color:var(--synergy-color);font:inherit;font-weight:700;line-height:inherit;white-space:normal;text-align:left;vertical-align:baseline;cursor:pointer;text-decoration:none}
${panels} .card-synergy-link:hover {filter:brightness(1.2);text-decoration:underline;text-underline-offset:3px}
${panels} .card-synergy-link:focus-visible {outline:2px solid currentColor;outline-offset:2px}
html body #card-image-dialog#card-image-dialog #card-image-synergy-top20 {width:var(--preview-visible-width,78%);align-self:center}
@media (max-width:767px), (orientation:landscape) and (max-height:500px) and (max-width:1000px) and (pointer:coarse) {
 ${panels} {--synergy-font-size:17px}
 ${panels} .synergy-role-group>h2 {gap:8px;padding:10px;font-size:clamp(12px,5cqw,22px)}
 ${panels} .synergy-role-group>h2>span {white-space:nowrap;overflow-wrap:normal}
 ${panels} .synergy-role-group>h2>.synergy-role-icon {width:28px;height:28px;max-height:28px}
 ${panels}>.synergy-role-group+.synergy-role-group {padding-top:0;border-top:0}
 ${panels} .synergy-role-group>ol>li:last-child {border-bottom:0}
}
html body #synergy-card-tooltip#synergy-card-tooltip {position:fixed;inset:auto;z-index:1000;display:none;margin:0;padding:0;border:0;outline:0;border-radius:0;background:transparent;box-shadow:none;overflow:visible;pointer-events:none;max-width:none;max-height:none}
html body #synergy-card-tooltip#synergy-card-tooltip[data-open=true] {display:block}
html body #synergy-card-tooltip#synergy-card-tooltip[hidden] {display:none!important}
html body #synergy-card-tooltip#synergy-card-tooltip>img {display:block;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;object-fit:contain;filter:drop-shadow(0 8px 14px #0009)}
@media screen and (min-width:1025px) and (hover:hover) and (pointer:fine), screen and (min-width:1441px) {
 ${panels} .synergy-pair-languages {grid-template-columns:repeat(2,minmax(0,1fr))}
 ${panels} .synergy-pair-en {display:block}
}
`;
module.exports={renderTop20,setupSynergies,styles};
