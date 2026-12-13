const snapshot=require('../../data/cards/spirenet-choice-stats.json');
const colors=require('./pool-colors.cjs');
const roles=['Ironclad','Silent','Regent','Necrobinder','Defect','Fool'];
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
module.exports=card=>'<section class="card-choice-stats colorless-choice-stats" role="table" data-card-id="'+esc(card.id)+'" data-card-pool="Colorless" aria-label="'+esc(card.name)+' · 各角色可負擔購買率">'+
 '<div class="choice-stats-row choice-stats-header" role="row">'+roles.map(name=>'<span role="columnheader" data-role="'+name.toLowerCase()+'" aria-label="'+name+'" aria-sort="none" style="--choice-accent:'+colors[name]+'"><button type="button" class="choice-stats-sort" data-choice-sort="colorless-'+name.toLowerCase()+'" aria-pressed="false" aria-label="依 '+name+' 可負擔購買率由高至低排序" title="'+name+' · 購買率排序"><img src="assets/cards/icons/'+name.toLowerCase()+'.webp" alt="'+name+'" width="28" height="28"></button></span>').join('')+'</div>'+
 '<div class="choice-stats-row choice-stats-values" role="row">'+roles.map(name=>{
  const role=name.toLowerCase(),stats=snapshot.roles[role]?.cards[card.id],rate=stats?.shopAffordBuyRate;
  const available=Number.isFinite(rate)&&Number.isFinite(stats.shopBought)&&Number.isFinite(stats.shopOffered);
  const text=available?Math.round(rate*100)+'%':'—',tooltip=available?stats.shopBought+'/'+stats.shopOffered:'尚無資料';
  return '<strong role="cell" data-stat="colorless" data-act="'+role+'" data-role="'+role+'"'+(available?' data-rate="'+rate+'"':' data-missing="true"')+' title="'+tooltip+'" aria-label="'+name+' '+text+' · '+tooltip+'" style="--choice-accent:'+colors[name]+'">'+text+'</strong>';
 }).join('')+'</div></section>';
