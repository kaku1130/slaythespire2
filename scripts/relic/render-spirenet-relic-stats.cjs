const snapshot=require('../../data/relic/spirenet-ancient-pick-rates.json');
const poolColors=require('../cards/pool-colors.cjs');
const roles=['Ironclad','Silent','Regent','Necrobinder','Defect','Fool'];
const relics=new Map(require('../../data/relic/catalog.json').items.map(relic=>[relic.id,relic]));
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
module.exports=id=>{
 const relic=relics.get(id);
 if(!relic)return '';
 if(require('./relic-category.cjs')(relic)==='Event')return '';
 const selection=['Ancient','Event'].includes(relic.rarity)||['Ancient','Event'].includes(relic.pool);
 const purchasable=['Common','Uncommon','Rare','Shop'].includes(relic.rarity)||Object.values(snapshot.roles).some(role=>(role.relics[id]?.shopOffered||0)>0);
 if(!selection&&!purchasable)return '';
 const metrics=selection?[['ancient','Pick','ancientPickRate']]:[['shop','Buy','shopAffordBuyRate']];
 if(selection&&id!=='MASSIVE_SCROLL'&&!Object.values(snapshot.roles).some(role=>Number.isFinite(role.relics[id]?.[metrics[0][2]])))return '';
 return '<section class="relic-ancient-rates" aria-label="各角色遺物統計" data-checked-at="'+escape(snapshot.checkedAt)+'">'+metrics.map(([metric,label,key])=>'<div class="relic-rate-metric" data-metric="'+metric+'"><h3>'+label+'</h3><dl>'+roles.map(name=>{
 const role=name.toLowerCase(),stats=snapshot.roles[role]?.relics[id],rate=stats?.[key];
 const available=Number.isFinite(rate),text=available?(rate*100).toFixed(1)+'%':'';
 const icon='<img src="assets/cards/icons/'+role+'.webp" alt="'+name+'" width="28" height="28">';
 const control='<button type="button" class="relic-rate-sort" data-relic-sort-role="'+role+'" data-relic-sort-metric="'+metric+'" aria-pressed="false" aria-label="'+escape('按 '+name+' '+label+'由高至低排序')+'" title="'+escape(name+' · '+label+'排序')+'">'+icon+'</button>';
 return '<div class="relic-role-rate" data-role="'+role+'" style="--role-color:'+poolColors[name]+'"><dt>'+control+'</dt><dd'+(available?' data-rate="'+rate+'"':' data-missing="true"')+' aria-label="'+escape(name+'：'+(available?label+' '+text:'尚無資料'))+'">'+text+'</dd></div>';
}).join('')+'</dl></div>').join('')+'</section>';
};
