const {forge,colorless,gallery}=require('../../data/cards/source/wiki-note-extras.json');
const {noteGalleryPath}=require('./asset-paths.cjs');
const {resource}=require('./wiki-resource-links.cjs');
const multiplayer=require('./multiplayer-card.cjs');
const images=require('../../data/cards/downloaded-card-images.json').cards;
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');

function expand(section,card){
  let text=section.text;
  if(text.includes('{{Colorless Sources 2}}')){
    const sources=colorless.replaceAll('{{PAGENAME}}',card.name)
      .replace(/\{\{#if:\{\{#var:multiplayer\}\}\|&#32;([^\n]*?\}\})\}\}/g,(_,value)=>multiplayer(card)?' '+value:'');
    text=text.replace('{{Colorless Sources 2}}',sources);
  }
  text=text.replace(/<ref>([\s\S]*?)<\/ref>/g,(_,ref)=>
    /^https?:\/\/\S+$/.test(ref)?' ['+ref+' ↗]':' ('+ref.replace(/<\/?code>/g,'')+')')
    .replace(/<\/?i>/g,"''").replace(/\[\[Category:[^\]]+\]\]/g,'')
    .replace('{{Ancient Relic Sources}}','{{R2|Radiant Pearl}} can be offered by {{KW2|Orobas}} at the start of {{2|Acts#Act 2|Act 2}}.');
  const query=/\{\{SortedQuery\/all\b[\s\S]*?\}\}/;
  if(query.test(text)&&card.id==='SOVEREIGN_BLADE')return [{...section,text:text.replace(query,'')},...forge];
  return [{...section,text}];
}

function renderGallery(body,card,caption){
  const rows=body.trim().split('\n').map(row=>{
    const [file,...rest]=row.split('|');
    const label=rest.join('|').trim();
    let src,href,title,description;
    if(label.startsWith('link=StS2:')){
      title=label.slice('link=StS2:'.length).replace(/ \(Card\)$/,'');
      href=resource('C2',title,card);
      src=images[href.split('#card-')[1]].base;
      description=caption('{{C2|'+title+'}}');
    }else{
      const name=file.trim().replace(/^File:/,'').replaceAll(' ','_');
      const target=name==='StS2_Colorless-Wither-Art.png'?'StS2_Beta-Colorless-Wither-Art.png':name;
      if(!gallery[target])throw Error('Missing gallery metadata: '+name);
      src=noteGalleryPath(target);
      href='https://slaythespire.wiki.gg/wiki/File:'+encodeURIComponent(name);
      title=card.name+' · '+name.split('-').pop().replace(/\.\w+$/,'').replaceAll('_',' ');
      // These gallery captions name the upgraded form rather than a new card.
      const variant=(card.id==='DINGY_DAGGER'&&/^(Fine Dagger\+3|Pristine Dagger\+6)$/.test(label))||
        (card.id==='WITHER'&&/^Wither\+[12]$/.test(label))||
        (card.id==='SOVEREIGN_BLADE'&&label==='Starlight Sword');
      description=caption(variant?'{{C2|'+card.name+'|'+label+'}}':label);
    }
    return '<figure><a href="'+escape(href)+'" target="_blank" rel="noopener noreferrer">'+
      '<img src="'+escape(src)+'" loading="lazy" alt="'+escape(title)+'"></a>'+
      (description?'<figcaption>'+description+'</figcaption>':'')+'</figure>';
  });
  return '<div class="note-gallery">'+rows.join('')+'</div>';
}
module.exports={expand,renderGallery};
