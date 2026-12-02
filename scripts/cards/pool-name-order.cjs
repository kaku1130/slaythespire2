const characters=['Ironclad','Silent','Regent','Necrobinder','Defect'];
const rank=item=>characters.indexOf(item.pool)+1;

module.exports=(a,b)=>rank(a)-rank(b)
  ||(a.nameEn||a.name).localeCompare(b.nameEn||b.name,'en',{sensitivity:'base',numeric:true})
  ||a.id.localeCompare(b.id);
