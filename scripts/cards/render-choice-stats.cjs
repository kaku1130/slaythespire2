const {cards,checkedAt}=require('../../data/cards/choice-stats.json');
module.exports=card=>{
 const stats=cards[card.id];
 const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const rows=[['picked','Pick','🃏'],['bought','Buy','🛒'],['upgraded','Upgrade','⚒️']];
 return '<section class="card-choice-stats" role="table" aria-label="'+esc(card.name+' · Untapped.gg Singleplayer statistics')+'" data-checked-at="'+esc(checkedAt)+'">'+
 '<div class="choice-stats-row choice-stats-header" role="row"><span role="columnheader">Act</span>'+[1,2,3].map(act=>'<span role="columnheader">'+act+'</span>').join('')+'</div>'+
 rows.map(([key,label,icon])=>'<div class="choice-stats-row" data-stat="'+key+'" role="row"><span role="rowheader" aria-label="'+label+'" title="'+label+'"><span aria-hidden="true">'+icon+'</span></span>'+[0,1,2].map(index=>{const value=stats?.[key]?.[index];return '<strong role="cell" data-act="'+(index+1)+'"'+(value===null||value===undefined?'':' data-rate="'+value+'" aria-label="'+esc(label+' Act '+(index+1)+' '+value+'%')+'"')+(value===null||value===undefined?' data-missing="true" title="來源尚無統計資料"':'')+'>'+(value===null||value===undefined?'—':value)+'</strong>';}).join('')+'</div>').join('')+'</section>';
};