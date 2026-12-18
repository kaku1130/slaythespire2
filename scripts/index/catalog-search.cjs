// Quotes group a literal phrase. Separate words still use the catalog's OR search.
module.exports=function catalogSearchTerms(value){
  const terms=new Set();
  for(const part of value.toLowerCase().matchAll(/"([^"]*)"|[^\s、，,+"]+/g)){
    const term=(part[1]??part[0]).trim().replace(/\s+/g,' ');
    if(term)terms.add(term);
  }
  return [...terms];
};
