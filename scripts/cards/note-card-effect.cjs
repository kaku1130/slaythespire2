const icons=require('./resource-icons.cjs');
const render=require('./untapped-effect.cjs');
const keywords=require('./note-keywords.cjs');

// Keep percentages, X costs and repeated resource symbols as single values.
function tokens(text,parts=[]){
  const source=parts.flatMap(p=>Array(p.resource?4:p.text.length).fill(p));
  const pattern=/\d*(?:<e\/>)+|\d*(?:<s\/>)+|X\+\d+|\+?\d+%?|[A-Za-z']+|[^\s]/g;
  return Array.from(text.replace(/<\/?g>/g,'').matchAll(pattern),m=>{
    const part=source[m.index],word=m[0];
    let icon='';
    // A multi-word term such as Draw Pile gets a single icon. Variants and
    // newly added upgrade text only have plain text, without color metadata.
    if(part?.color==='#efc851'){
      const whole=keywords.effectIcon(part.text,true);
      if(!whole)icon=keywords.effectIcon(word);
      else if(part!==source[m.index-1])icon=whole;
    }else if(!parts.length&&/^[A-Z]/.test(word))icon=keywords.effectIcon(word);
    return {text:word,icon,color:part?.color,space:/\s/.test(m.input[m.index-1]||'')?' ':''};
  });
}

function format(words){
  return words.map(({text,color,space,icon})=>{
    const word=render({descEnParts:[{text,color}]});
    return space+(icon?'<span class="note-effect-term">'+icon+word+'</span>':word);
  }).join('')
    .replaceAll('&lt;e/&gt;',icons.energy).replaceAll('&lt;s/&gt;',icons.star);
}
const upgrade=html=>'<span class="note-upgrade">('+html+')</span>';
const pair=(base,plus)=>'<span class="note-value">'+base+' '+upgrade(plus)+'</span>';

function difference(before,after){
  if(!after.length){
    return before[0].space+'<del>'+format(before).trimStart()+'</del>';
  }
  if(!before.length){
    const added=format(after).trim().replace(/\.$/,'');
    return after[0].space+upgrade(added);
  }
  // Cards use both repeated icons and a number followed by an icon.
  if(before.length===1&&after.length===1){
    const a=before[0].text,b=after[0].text;
    if(b===a+'s')return format(before)+upgrade('s');
    if(/^(?:\d+%?|X)$/.test(a)&&/^(?:\d+%?|X\+\d+)$/.test(b))return before[0].space+pair(a,b);
    const symbol=a.slice(-4);
    if((symbol==='<e/>'||symbol==='<s/>')&&b.endsWith(symbol)){
      const count=value=>value.startsWith('<')?value.length/4:parseInt(value,10);
      return before[0].space+pair(count(a),count(b))+(symbol==='<e/>'?icons.energy:icons.star);
    }
  }
  return format(before)+' '+upgrade(format(after).trim());
}

// Align shared words so a single effect can show several independent changes.
function combine(base,upgraded,parts){
  const a=tokens(base,parts);
  if(!upgraded||base===upgraded)return format(a);
  const b=tokens(upgraded);
  const lengths=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--){
    lengths[i][j]=a[i].text===b[j].text?1+lengths[i+1][j+1]:Math.max(lengths[i+1][j],lengths[i][j+1]);
  }
  let html='',i=0,j=0;
  while(i<a.length||j<b.length){
    const start=i,next=j;
    while(i<a.length&&j<b.length&&a[i].text===b[j].text){i++;j++;}
    if(i>start){
      html+=format(a.slice(start,i));
      continue;
    }
    while((i<a.length||j<b.length)&&a[i]?.text!==b[j]?.text){
      if(j===b.length||(i<a.length&&lengths[i+1][j]>=lengths[i][j+1]))i++;
      else j++;
    }
    html+=difference(a.slice(start,i),b.slice(next,j));
    if(!i)html+=' ';
  }
  return html;
}

module.exports=function noteCardEffect(card,variant){
  const {base,upgraded}=variant?.effect||card.effect;
  const cost=card.stats.find(stat=>stat.label==='Energy cost')?.value;
  // Some upgrades have a cost change followed immediately by a new effect.
  const change=upgraded?.match(/^Cost changes from (\d+) to (\d+)/);
  return {
    cost:cost&&combine(cost,change&&change[2]+'<e/>'),
    effect:combine(base,change?upgraded.slice(change[0].length).trim():upgraded,variant?[]:card.effectParts?.base)
  };
};
