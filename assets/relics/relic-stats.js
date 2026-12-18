// Sort all filtered relics together using the remembered character.
(()=>{
 const main=document.getElementById('main-content');
 if(!main?.querySelector('.relic-ancient-rates'))return;
 const roles=['ironclad','silent','regent','necrobinder','defect','fool'];
 const storageKey='sts2.relics.sortRole';
 let role='ironclad';
 try{const saved=localStorage.getItem(storageKey);if(saved===''||roles.includes(saved))role=saved;}catch{}
 function linkedRole(){try{const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));const value=target?.dataset.pool?.toLowerCase();return roles.includes(value)?value:null;}catch{return null;}}
 role=window.frameElement?.dataset.initialSearch?'':linkedRole()||role;
 const cards=[...main.querySelectorAll('.catalog-relic-card[data-relic-id]')];
 const homes=new Map(cards.map((card,index)=>[card,{index,poolColor:getComputedStyle(card).getPropertyValue('--pool-color')}]));
 const sorted=document.createElement('div');sorted.className='catalog relic-sorted-catalog';
 document.getElementById('empty').before(sorted);
 let active={role,metric:'ancient'};
 function apply(){
  const category=main.querySelector('#relic-filter-category button[aria-pressed=true]')?.value;
  if(category==='Shop')active.metric='shop';
  else if(category==='Ancient'||category==='Event')active.metric='ancient';
  for(const button of main.querySelectorAll('[data-relic-sort-role]'))button.setAttribute('aria-pressed',String(active.role===button.dataset.relicSortRole&&active.metric===button.dataset.relicSortMetric));
  main.dataset.relicSort=!active.role?'name':category==='Starter'?'starter':active.metric+'-'+active.role;
  main.dataset.relicSortRole=active.role;
  const value=card=>{const raw=card.querySelector('.relic-rate-metric[data-metric="'+active.metric+'"] .relic-role-rate[data-role="'+active.role+'"] dd')?.getAttribute('data-rate');return raw===null||raw===undefined?null:Number(raw);};
  const rates=new Map(cards.map(card=>[card,value(card)]));
  const englishName=card=>card.querySelector('.relic-name-en')?.textContent.trim()||card.dataset.relicId;
  const ordered=[...cards].sort((a,b)=>{if(!active.role)return englishName(a).localeCompare(englishName(b),'en',{sensitivity:'base'})||homes.get(a).index-homes.get(b).index;if(category==='Starter'){const rank=card=>{const index=roles.indexOf(card.dataset.pool?.toLowerCase());return index<0?roles.length:index;};return rank(a)-rank(b)||homes.get(a).index-homes.get(b).index;}const x=rates.get(a),y=rates.get(b);if(x===null&&y!==null)return 1;if(y===null&&x!==null)return -1;return x!==null&&y!==null&&x!==y?y-x:homes.get(a).index-homes.get(b).index;});
  for(const card of cards)card.style.setProperty('--pool-color',homes.get(card).poolColor);
  sorted.append(...ordered);
 }
 main.addEventListener('click',event=>{
  const button=event.target.closest('button[data-relic-sort-role]');if(!button)return;
  event.preventDefault();
  const nextRole=button.dataset.relicSortRole;if(!roles.includes(nextRole))return;
  active={role:active.role===nextRole?'':nextRole,metric:button.dataset.relicSortMetric};
  try{localStorage.setItem(storageKey,active.role);}catch{}
  main.dataset.relicSortRole=active.role;
  if(window.filter)window.filter();else apply();
  window.scrollSitePageToTop?.();
 });
 window.addEventListener('hashchange',()=>{const linked=linkedRole();if(linked&&linked!==active.role){active.role=linked;main.dataset.relicSortRole=linked;try{localStorage.setItem(storageKey,linked);}catch{}if(window.filter)window.filter();else apply();}});
 document.addEventListener('relicfilterschange',apply);
 main.dataset.relicSortRole=active.role;
 if(window.filter)window.filter();else apply();
})();
