// Wiki references can include potions outside the regular shop statistics catalog.
const catalog=require('../../data/potions/catalog.json').items;
const source=require('../../data/potions/source/spirebird-potion_data.json').potions;
const ids=new Set(['BOTTLED_SONG','CRYSTALLINE_EUPHORIA']);
const extra=source.filter(item=>ids.has(item.id)&&!catalog.some(p=>p.id===item.id));
function render(esc){
  return extra.map(item=>{
    const text=esc(item.text.description).replace(/\[(gold|blue)\](.*?)\[\/\1\]/g,'<strong>$2</strong>').replaceAll('\n','<br>');
    return '<article id="'+esc(item.id)+'" class="referenced-potion" lang="en"><h2>'+esc(item.name)+'</h2>'+
      '<p>'+esc(item.rarity)+' · Potion</p><p>'+text+'</p></article>';
  }).join('');
}
const styles=`
.referenced-potion {display:none}
.referenced-potion:is(:target,[data-search-match]):not([hidden]) {display:block;margin:0 0 20px;padding:18px;border:1px solid #52697d;border-radius:10px;background:#101923;color:#cbd5df;font:18px/1.5 Arial,sans-serif}
.referenced-potion h2,.referenced-potion p {margin:0 0 6px}
.referenced-potion strong {color:#efc851}
`;
module.exports={extra,render,styles};
