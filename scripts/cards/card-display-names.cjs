const toTraditional=require('../events/vendor/opencc-cn2t.cjs').Converter({from:'cn',to:'tw'});
module.exports=new Map(require('../../data/cards/source/untapped-search-zh.json')
  .filter(item=>item.kind==='card')
  .map(item=>[item.id.split('-')[0],toTraditional(item.name)]));
