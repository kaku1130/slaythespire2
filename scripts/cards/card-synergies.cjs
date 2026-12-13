const snapshot=require('../../data/cards/spirenet-synergy-pairs.json');
const names=new Map(require('../../data/cards/cards-source.json').map(card=>[card.id,card.name]));
const cards=new Map(require('../../data/cards/cards-source.json').map(card=>[card.id,card]));
const colors={...require('./rarity-text-colors.cjs'),Basic:'#b9c2cc',Uncommon:'#4f9bd9',Curse:'#cf8098',Status:'#aab6c4',Quest:'#6ac1b4',Token:'#aab6c4'};
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function cardButton(id){const rarity=cards.get(id).rarity;return '<button type="button" class="card-synergy-link" data-synergy-card="'+esc(id)+'" data-rarity="'+esc(rarity)+'" style="--synergy-color:'+colors[rarity]+'" aria-haspopup="dialog" aria-label="放大卡片：'+esc(names.get(id))+'">'+esc(names.get(id))+'</button>';}
function renderTop20(id,{hidden=false}={}){
 return '<section id="'+id+'" class="synergy-top20" lang="en" aria-label="Ironclad Synergy Cards" data-synergy-role="ironclad"'+(hidden?' hidden':'')+'><h2><img class="synergy-role-icon" src="assets/cards/icons/ironclad.webp" alt="" width="28" height="28"><span>Ironclad Synergy Cards</span></h2>'+Object.entries(snapshot.roles).map(([role,data])=>'<ol data-synergy-role="'+role+'" data-source="'+esc(data.source)+'"'+(role==='ironclad'?'':' hidden')+'>'+data.pairs.map(pair=>'<li data-synergy-rank="'+pair.rank+'" data-synergy-cards="'+esc(pair.cardIds.join('|'))+'">'+pair.cardIds.map(cardButton).join(' + ')+'</li>').join('')+'</ol>').join('')+'</section>';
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
  document.addEventListener('pointerover',event=>{if(event.pointerType==='touch')return;const button=event.target.closest('button[data-synergy-card]');if(button&&button!==trigger)show(button);});
  document.addEventListener('pointerout',event=>{if(trigger&&trigger.contains(event.target)&&!trigger.contains(event.relatedTarget))hide();});
  document.addEventListener('focusin',event=>{const button=event.target.closest('button[data-synergy-card]');if(button?.matches(':focus-visible'))show(button);});
  document.addEventListener('focusout',event=>{if(trigger===event.target)hide();});
  document.addEventListener('click',hide);document.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);
  document.addEventListener('keydown',event=>{if(event.key==='Escape')hide();});document.getElementById('card-image-dialog').addEventListener('close',hide);
  return hide;
 })();
 const roles=['ironclad','silent','regent','necrobinder','defect','fool'];let activeRole='ironclad';
 function showRole(panel,role){if(!panel)return;let visible=false;for(const group of panel.querySelectorAll('ol[data-synergy-role]')){group.hidden=group.dataset.synergyRole!==role;if(!group.hidden)visible=true;}panel.dataset.synergyRole=role;const title=role.charAt(0).toUpperCase()+role.slice(1)+' Synergy Cards';panel.querySelector('h2 span').textContent=title;panel.querySelector('.synergy-role-icon').src='assets/cards/icons/'+role+'.webp';panel.setAttribute('aria-label',title);const selectedPool=document.querySelector('#card-filter-character button[aria-pressed=true]')?.value;panel.hidden=!visible||['Colorless','Other'].includes(selectedPool);}
 window.updatePreviewCardSynergies=cardId=>{const row=document.getElementById('card-'+cardId),pool=row?.dataset.characterPool?.toLowerCase();showRole(document.getElementById('card-image-synergy-top20'),roles.includes(pool)?pool:activeRole);};
 window.updateCardSynergies=selectedRole=>{hideCardTooltip();activeRole=String(selectedRole||'ironclad').toLowerCase();const dialog=document.getElementById('card-image-dialog');if(dialog?.open)window.updatePreviewCardSynergies((dialog.dataset.cardId||'').replace(/^card-/,''));};
 window.updateCardSynergies(document.querySelector('#card-filter-character button[aria-pressed=true]')?.value||'Ironclad');
}
const panels='html body :is(#card-synergy-top20#card-synergy-top20,#card-image-synergy-top20#card-image-synergy-top20)';
const styles=`
${panels} {display:block;flex:none;grid-column:1/-1;order:100;box-sizing:border-box;width:100%;min-width:0;max-width:100%;margin:24px 0 16px;padding:16px;border:1px solid #354454;border-radius:10px;background:#0d131a;color:#cbd5df;text-align:left;container:synergy-panel / inline-size;--synergy-font-size:clamp(20px,1.45vw,26px)}
${panels}[hidden],${panels}>ol[hidden] {display:none!important}
${panels}>h2 {display:flex;align-items:center;gap:8px;margin:0 0 12px;font:700 22px/1.4 Arial,"Microsoft JhengHei",sans-serif;color:#e3e8ee}
${panels}>h2>.synergy-role-icon {display:block;flex:none;width:28px;height:28px;max-height:28px;margin:0;object-fit:contain;cursor:inherit}
${panels}>ol {display:grid;grid-template-columns:minmax(0,1fr);gap:8px 24px;list-style:decimal inside;margin:0;padding:0}
${panels} li {min-width:0;margin:0;padding:6px 8px;border-bottom:1px solid #293340;overflow-wrap:anywhere;font:500 var(--preview-english-font-size,var(--synergy-font-size))/1.6 Arial,"Microsoft JhengHei",sans-serif}
${panels} .card-synergy-link {--site-button-height:auto;display:inline-flex;align-items:center;justify-content:center;width:auto;min-width:0;max-width:100%;margin:0;padding:0;border:0;border-radius:3px;background:transparent;color:var(--synergy-color);font:inherit;font-weight:700;line-height:inherit;white-space:normal;text-align:left;vertical-align:baseline;cursor:pointer}
${panels} .card-synergy-link:hover {filter:brightness(1.2);text-decoration:underline;text-underline-offset:3px}
${panels} .card-synergy-link:focus-visible {outline:2px solid currentColor;outline-offset:2px}
html body #card-image-dialog#card-image-dialog #card-image-synergy-top20 {width:var(--preview-visible-width,78%);align-self:center}
@media (max-width:767px), (orientation:landscape) and (max-height:500px) and (max-width:1000px) and (pointer:coarse) {${panels} {--synergy-font-size:17px}}
html body #synergy-card-tooltip#synergy-card-tooltip {position:fixed;inset:auto;z-index:1000;display:none;margin:0;padding:0;border:0;outline:0;border-radius:0;background:transparent;box-shadow:none;overflow:visible;pointer-events:none;max-width:none;max-height:none}
html body #synergy-card-tooltip#synergy-card-tooltip[data-open=true] {display:block}
html body #synergy-card-tooltip#synergy-card-tooltip[hidden] {display:none!important}
html body #synergy-card-tooltip#synergy-card-tooltip>img {display:block;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;object-fit:contain;filter:drop-shadow(0 8px 14px #0009)}
@container synergy-panel (min-width:960px) {${panels}>ol {grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
module.exports={renderTop20,setupSynergies,styles};
