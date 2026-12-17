const snapshot=require('../../data/potions/spirenet-shop-buy-rates.json');
const colors=require('../cards/pool-colors.cjs');
const roles=['Ironclad','Silent','Regent','Necrobinder','Defect','Fool'];
module.exports=id=>'<section class="potion-shop-rates" aria-label="各角色購買率" data-source="https://spirenet.dev/data/" data-checked-at="'+snapshot.checkedAt+'"><dl>'+roles.map(name=>{
 const role=name.toLowerCase(),rate=snapshot.roles[role]?.potions[id]?.shopAffordBuyRate,available=Number.isFinite(rate),text=available?(rate*100).toFixed(1)+'%':'';
 return '<div class="potion-role-rate" data-role="'+role+'" style="--role-color:'+colors[name]+'"><dt><button type="button" class="potion-role-icon potion-rate-sort" data-potion-sort-role="'+role+'" aria-pressed="false" aria-label="按 '+name+' 購買率由高至低排序" title="'+name+' · 購買率排序"><img src="assets/cards/icons/'+role+'.webp" alt="'+name+'" width="28" height="28"></button></dt><dd'+(available?' data-rate="'+rate+'"':' data-missing="true"')+' aria-label="'+name+'：'+(available?'購買率 '+text:'尚無資料')+'">'+text+'</dd></div>';
}).join('')+'</dl></section>';
