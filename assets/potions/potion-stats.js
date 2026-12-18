// Sort potion results across all rarity groups without changing the current search.
(()=>{
 const main=document.getElementById('main-content');
 if(!main?.querySelector('.potion-shop-rates'))return;
 const roles=['ironclad','silent','regent','necrobinder','defect','fool'],storageKey='sts2.potions.sortRole';
 let role='ironclad';
 try{const saved=localStorage.getItem(storageKey);if(saved===''||roles.includes(saved))role=saved;}catch{}
 function linkedRole(){try{const target=document.getElementById(decodeURIComponent(location.hash.slice(1))),pool=target?.dataset.pool?.toLowerCase();return roles.includes(pool)?pool:null;}catch{return null;}}
 role=window.frameElement?.dataset.initialSearch?'':linkedRole()||role;
 const cards=[...main.querySelectorAll('.entry.potion')],sorted=document.createElement('div');
 sorted.className='catalog potion-sorted-catalog';document.getElementById('empty').before(sorted);
 const name=card=>card.querySelector('.catalog-name-en')?.textContent.trim()||card.id;
 const byName=(a,b)=>name(a).localeCompare(name(b),'en',{sensitivity:'base'});
 const rarityOrder=['Common','Uncommon','Rare','Event'];
 const rarityRank=card=>{const index=rarityOrder.indexOf(card.dataset.rarity);return index<0?rarityOrder.length:index;};
 const exclusive=card=>Number(roles.includes(card.dataset.pool?.toLowerCase()));
 const byDefault=(a,b)=>rarityRank(a)-rarityRank(b)||exclusive(a)-exclusive(b)||byName(a,b);
 function apply(){
  main.dataset.potionSort=role?'buy-'+role:'rarity';main.dataset.potionSortRole=role;
  for(const button of main.querySelectorAll('button[data-potion-sort-role]'))button.setAttribute('aria-pressed',String(button.dataset.potionSortRole===role));
  const rates=new Map(cards.map(card=>{const raw=card.querySelector('.potion-role-rate[data-role="'+role+'"] dd[data-rate]')?.getAttribute('data-rate');return[card,raw===null||raw===undefined?null:Number(raw)];}));
  sorted.append(...[...cards].sort((a,b)=>{if(!role)return byDefault(a,b);const x=rates.get(a),y=rates.get(b);if(x===null&&y!==null)return 1;if(y===null&&x!==null)return -1;return x!==null&&y!==null&&x!==y?y-x:byName(a,b);}));
 }
 main.addEventListener('click',event=>{
  const button=event.target.closest('button[data-potion-sort-role]');if(!button)return;
  const next=button.dataset.potionSortRole;if(!roles.includes(next))return;
  event.preventDefault();role=next===role?'':next;
  try{localStorage.setItem(storageKey,role);}catch{}
  refresh();window.scrollSitePageToTop?.();
 });
 function refresh(){main.dataset.potionSortRole=role;if(window.filter)window.filter();else apply();}
 window.addEventListener('hashchange',()=>{const linked=linkedRole();if(linked&&linked!==role){role=linked;try{localStorage.setItem(storageKey,role);}catch{}refresh();}});
 document.addEventListener('potionfilterschange',apply);refresh();
})();
