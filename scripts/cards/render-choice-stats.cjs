const snapshot=require('../../data/cards/spirenet-choice-stats.json');
const {formatStats}=require('./spirenet-choice-stats.cjs');
module.exports=card=>{
 if(require('./search-only-cards.cjs').has(card.id))return '';
 const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pool=card.pool||card.character;
 const role=Object.hasOwn(snapshot.roles,pool?.toLowerCase())?pool.toLowerCase():pool==='Fool'?'fool':'ironclad';
 const stats=snapshot.roles[role]?.cards[card.id];
 const values=formatStats(stats),max=Math.max(...values.picked.filter(Number.isFinite));
 const cell=(key,value,act)=>'<strong role="cell" data-stat="'+key+'"'+(act?' data-act="'+act+'"':'')+(value===null?' data-missing="true"':' data-rate="'+(key==='bought'?values.boughtCount:value)+'"')+(key==='picked'&&value!==null&&value===max?' data-row-max="true"':'')+' aria-label="'+key+(act?' A'+act:'')+' '+esc(value??'尚無資料')+'">'+esc(key==='picked'&&value!==null?value.toFixed(1):value??'')+'</strong>';
 const heading=(key,icon,label,act)=>'<span role="columnheader" data-stat="'+key+'" aria-label="'+label+'" title="'+label+'">'+(icon?'<span class="choice-stats-heading-icon" aria-hidden="true">'+icon+'</span>':'')+(act?'<span>A'+act+'</span>':'')+'</span>';
 return '<section class="card-choice-stats" role="table" data-card-id="'+esc(card.id)+'" data-card-pool="'+esc(pool)+'" data-card-name="'+esc(card.name)+'" data-stats-role="'+role+'" aria-label="'+esc(card.name+' · Spirenet · '+role)+'"'+(stats?' data-stats-source="'+esc(snapshot.roles[role].source)+'" data-checked-at="'+esc(snapshot.checkedAt)+'"':'')+'>'+
 '<div class="choice-stats-row choice-stats-header" role="row">'+[1,2,3].map(act=>heading('picked','','A'+act+' 選取率',act)).join('')+heading('bought','🛒','店買')+heading('upgraded','⚒️','升＋')+'</div>'+
 '<div class="choice-stats-row choice-stats-values" role="row">'+values.picked.map((value,index)=>cell('picked',value,index+1)).join('')+cell('bought',values.bought)+cell('upgraded',values.upgraded)+'</div></section>';
};
