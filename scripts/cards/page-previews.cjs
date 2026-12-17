const setup=require('./wiki-card-tooltip.cjs');
const {createKeywordTips}=require('./keyword-tooltips.cjs');
const images=require('../../data/cards/downloaded-card-images.json').cards;

// Use the same base image as the Cards catalog without loading the entire catalog.
module.exports=function addPagePreviews(html,page){
  const keywords=createKeywordTips();
  function term(name){
    const attrs=keywords.attributes(name);
    return attrs?'<span'+attrs+'>'+name+'</span>':name;
  }
  html=html.replace(/<a\b[^>]*\bhref="cards\.html#card-([^"]+)"[^>]*>/g,(tag,id)=>{
    const image=images[id];
    const src=image?.variants?.[0]?.base||image?.base;
    if(!src)throw new Error('Missing preview for '+id+' on '+page);
    return tag.slice(0,-1)+' data-card-preview="'+src+'">';
  });
  if(['ancient','relics','potions','enchantments','patch-notes'].includes(page)){
    html=html.replace(/<span style="color:#efc851">([^<]+)<\/span>/g,(original,name)=>{
      const marked=term(name);
      return marked===name?original:marked;
    });
  }else if(page==='events'){
    html=html.replace(/<div class="event-option-name">[\s\S]*?<span lang="en">([^<]+)<\/span>/g,
      (original,name)=>original.replace('>'+name+'</span>','>'+name.replace(/\b(?:Gold|Strikes|Defends|Potions?|Rest|Curious|Improvement|Common|Uncommon|Rare)\b/g,term)+'</span>'));
  }
  if(!html.includes('data-card-preview=')&&!html.includes('data-wiki-keyword='))return html;
  const templates=keywords.render(require('../index/data-assets.cjs').load());
  // Patch Notes lets the reader inspect effects without replacing their search.
  const search=page==='patch-notes'?'':','+setup.search.toString();
  return html.replace('</body>',()=>templates+'<script>('+setup.toString()+')(document.getElementById("main-content")'+search+');</script></body>');
};
