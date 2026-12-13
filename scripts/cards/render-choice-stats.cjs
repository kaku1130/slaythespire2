const snapshot=require('../../data/cards/spirenet-choice-stats.json');
const {formatStats}=require('./spirenet-choice-stats.cjs');
module.exports=card=>{
 if(card.type!=='Quest'&&require('./search-only-cards.cjs').has(card.id))return '';
 const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pool=card.pool||card.character;
 if(pool==='Colorless')return require('./render-colorless-stats.cjs')(card);
 const role=Object.hasOwn(snapshot.roles,pool?.toLowerCase())?pool.toLowerCase():pool==='Fool'?'fool':'ironclad';
 const stats=snapshot.roles[role]?.cards[card.id];
 const values=formatStats(stats);
 const cell=(key,value,act)=>'<strong role="cell" data-stat="'+key+'"'+(act?' data-act="'+act+'"':'')+(value===null?' data-missing="true"':' data-rate="'+(key==='upgraded'?values.upgradedCount:value)+'"')+' aria-label="'+key+(act?' A'+act:'')+' '+esc(value??'尚無資料')+'">'+(key==='upgraded'&&value!==null?'<button type="button" class="choice-stats-sort choice-stats-value-sort" data-choice-sort="upgraded" aria-pressed="false" aria-label="依被敲次數由高至低排序" title="依被敲次數由高至低排序">'+values.upgradedCount+'</button>'+esc(value.slice(value.indexOf('('))):esc(key==='picked'&&value!==null?value.toFixed(1):value??''))+'</strong>';
 const heading=(key,icon,label,act)=>'<span role="columnheader" data-stat="'+key+'" aria-label="'+label+'" aria-sort="none"><button type="button" class="choice-stats-sort" data-choice-sort="'+key+(act?'-'+act:'')+'" aria-pressed="false" aria-label="依'+label+'由高至低排序" title="依'+label+'由高至低排序">'+(icon?'<span class="choice-stats-heading-icon" aria-hidden="true">'+icon+'</span>':'')+(act?'<span>A'+act+'</span>':'')+'</button></span>';
 return '<section class="card-choice-stats" role="table" data-card-id="'+esc(card.id)+'" data-card-pool="'+esc(pool)+'" data-card-name="'+esc(card.name)+'" data-stats-role="'+role+'" aria-label="'+esc(card.name+' · Spirenet · '+role)+'"'+(stats?' data-stats-source="'+esc(snapshot.roles[role].source)+'" data-checked-at="'+esc(snapshot.checkedAt)+'"':'')+'>'+
 '<div class="choice-stats-row choice-stats-header" role="row">'+[1,2,3].map(act=>heading('picked','','A'+act+' 選取率',act)).join('')+heading('upgraded','⚒️','被敲次數、在場敲牌率')+'</div>'+
 '<div class="choice-stats-row choice-stats-values" role="row">'+values.picked.map((value,index)=>cell('picked',value,index+1)).join('')+cell('upgraded',values.upgraded)+'</div></section>';
};
