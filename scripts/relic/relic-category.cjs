module.exports=relic=>{
 if(relic.rarity==='Ancient'||relic.pool==='Ancient')return 'Ancient';
 if(relic.rarity==='Event'||relic.pool==='Event')return 'Event';
 if(['Common','Uncommon','Rare','Shop'].includes(relic.rarity))return 'Shop';
 return 'Starter';
};
