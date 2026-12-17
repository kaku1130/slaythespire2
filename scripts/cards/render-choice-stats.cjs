const snapshot=require('../../data/cards/spirenet-choice-stats.json');
const performance=require('./spirenet-card-performance.cjs');
const colorlessStats=require('./render-colorless-stats.cjs');
const searchOnly=require('./search-only-cards.cjs');

module.exports=card=>{
 if(card.type!=='Quest'&&searchOnly.has(card.id))return '';
 const pool=card.pool||card.character;
 if(pool==='Colorless')return colorlessStats(card);
 const role=snapshot.roles[pool?.toLowerCase()];
 const stats=role?.cards?.[card.id];
 return stats?.performance?performance.render(stats,role):'';
};
