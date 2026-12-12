function formatStats(stats){
 const percent=value=>Number.isFinite(value)?Math.round(value*100):null;
 return {
  picked:[0,1,2].map(index=>Number.isFinite(stats?.actPickRate?.[index])?Number((stats.actPickRate[index]*100).toFixed(1)):null),
  upgraded:percent(stats?.upgradeRate),
  bought:Number.isFinite(stats?.shopBought)&&Number.isFinite(stats?.shopOffered)?stats.shopBought+'/'+stats.shopOffered:null,
  boughtCount:Number.isFinite(stats?.shopBought)?stats.shopBought:null
 };
}
function setupStats(snapshot,format){
 const roles=Object.keys(snapshot.roles);
 window.updateCardChoiceStats=selectedRole=>{
  for(const table of document.querySelectorAll('#card-scroll .card-choice-stats[data-card-id]')){
   const ownRole=table.dataset.cardPool.toLowerCase();
   const role=roles.includes(ownRole)?ownRole:String(selectedRole||'').toLowerCase();
   const stats=snapshot.roles[role]?.cards[table.dataset.cardId];
   const values=format(stats);
   table.dataset.statsRole=role;
   table.setAttribute('aria-label',table.dataset.cardName+' · Spirenet · '+role);
   if(stats){table.dataset.statsSource=snapshot.roles[role].source;table.dataset.checkedAt=snapshot.checkedAt;}
   else{delete table.dataset.statsSource;delete table.dataset.checkedAt;}
   const max=Math.max(...values.picked.filter(Number.isFinite));
   for(const cell of table.querySelectorAll('[role=cell]')){
    const metric=cell.dataset.stat;
    const value=metric==='picked'?values.picked[Number(cell.dataset.act)-1]:values[metric];
    const missing=value===null;
    cell.textContent=missing?'':metric==='picked'?value.toFixed(1):String(value);
    const numeric=metric==='bought'?values.boughtCount:value;
    if(Number.isFinite(numeric))cell.dataset.rate=numeric;else delete cell.dataset.rate;
    if(missing)cell.dataset.missing='true';else delete cell.dataset.missing;
    if(metric==='picked'&&!missing&&value===max)cell.dataset.rowMax='true';else delete cell.dataset.rowMax;
    cell.setAttribute('aria-label',metric+(metric==='picked'?' A'+cell.dataset.act:'')+' '+(missing?'尚無資料':value));
   }
  }
  window.applyChoiceSort?.();
 };
 const selected=document.querySelector('#card-filter-character button[aria-pressed=true]');
 window.updateCardChoiceStats(selected?.value||'Ironclad');
}
module.exports={formatStats,setupStats};
