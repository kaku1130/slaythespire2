function formatStats(stats){
 const hasSmithStats=Number.isFinite(stats?.smithCount)&&Number.isFinite(stats?.smithPriorityRate);
 return {
  picked:[0,1,2].map(index=>Number.isFinite(stats?.actPickRate?.[index])?Number((stats.actPickRate[index]*100).toFixed(1)):null),
  upgraded:hasSmithStats?stats.smithCount+'('+(stats.smithPriorityRate*100).toFixed(1)+'%)':null,
  upgradedCount:hasSmithStats?stats.smithCount:null
 };
}
function setupStats(snapshot,format){
 const roles=Object.keys(snapshot.roles);
 window.updateCardChoiceStats=selectedRole=>{
  for(const table of document.querySelectorAll('#card-scroll .card-choice-stats[data-card-id]')){
   if(table.classList.contains('colorless-choice-stats'))continue;
   const ownRole=table.dataset.cardPool.toLowerCase();
   const role=roles.includes(ownRole)?ownRole:String(selectedRole||'').toLowerCase();
   const stats=snapshot.roles[role]?.cards[table.dataset.cardId];
   const values=format(stats);
   table.dataset.statsRole=role;
   table.setAttribute('aria-label',table.dataset.cardName+' · Spirenet · '+role);
   if(stats){table.dataset.statsSource=snapshot.roles[role].source;table.dataset.checkedAt=snapshot.checkedAt;}
   else{delete table.dataset.statsSource;delete table.dataset.checkedAt;}
   for(const cell of table.querySelectorAll('[role=cell]')){
    const metric=cell.dataset.stat;
    const value=metric==='picked'?values.picked[Number(cell.dataset.act)-1]:values[metric];
    const missing=value===null;
    cell.textContent=missing?'':metric==='picked'?value.toFixed(1):String(value);
    if(metric==='upgraded'&&!missing){
     const button=document.createElement('button');
     button.type='button';button.className='choice-stats-sort choice-stats-value-sort';button.dataset.choiceSort='upgraded';
     button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','依被敲次數由高至低排序');button.title='依被敲次數由高至低排序';
     button.textContent=values.upgradedCount;
     cell.replaceChildren(button,document.createTextNode(value.slice(value.indexOf('('))));
    }
    const numeric=metric==='upgraded'?values.upgradedCount:value;
    if(Number.isFinite(numeric))cell.dataset.rate=numeric;else delete cell.dataset.rate;
    if(missing)cell.dataset.missing='true';else delete cell.dataset.missing;
    delete cell.dataset.rowMax;
    cell.setAttribute('aria-label',metric+(metric==='picked'?' A'+cell.dataset.act:'')+' '+(missing?'尚無資料':value));
   }
  }
  window.updateCardSynergies?.(selectedRole);
  window.applyChoiceSort?.();
 };
 const selected=document.querySelector('#card-filter-character button[aria-pressed=true]');
 window.updateCardChoiceStats(selected?.value||'Ironclad');
}
module.exports={formatStats,setupStats};
