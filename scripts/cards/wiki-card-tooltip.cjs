// Share one preview across the catalog, including filtered and multiplayer cards.
module.exports=function setupWikiCardTooltip(list,searchNoteKeyword,bindHover){
  const notes=list.id==='synergy-list';
  const clickSelector='a[href^="cards.html#card-"],a[data-wiki-relic-rarity],a[data-wiki-potion-rarity],[data-wiki-keyword]';
  const tip=document.createElement('div');
  tip.id='synergy-card-tooltip';
  tip.setAttribute('role',notes?'dialog':'tooltip');
  tip.hidden=true;
  if(tip.showPopover)tip.popover='manual';
  document.body.append(tip);
  let active,lastClick;
  const hover=bindHover?.(list,tip,clickSelector,show,hide);
  const host=window.frameElement?.ownerDocument;
  function onKey(event){
    if(event.key!=='Escape')return;
    const trigger=tip.contains(document.activeElement)&&active;
    hide();
    if(trigger)trigger.focus({preventScroll:true});
  }
  function dismissOutside(target){
    if(notes&&list.contains(target)&&target.closest(clickSelector))return;
    if(!active?.contains(target)&&!tip.contains(target))hide();
  }
  function onNoteTouch(event){
    if(event.touches.length!==1)return;
    const {clientX,clientY}=event.touches[0];
    const hit=document.elementFromPoint(clientX,clientY);
    if(!hit)return;
    // Mobile browsers can redirect a tap on blank space to a nearby button.
    // Use the actual touch point for the boundary and suppress redirected taps.
    const inside=tip.contains(hit);
    if(inside!==tip.contains(event.target)||
       (inside&&hit.closest('.note-action')!==event.target.closest('.note-action')))event.preventDefault();
    dismissOutside(hit);
  }

  function hide(){
    hover?.cancel();
    lastClick=null;
    if(!active)return;
    host?.removeEventListener('keydown',onKey);
    if(notes){
      host?.removeEventListener('pointerdown',hide,true);
      document.removeEventListener('touchstart',onNoteTouch,true);
    }
    active.removeAttribute('aria-describedby');
    active.setAttribute('aria-expanded','false');
    active.removeAttribute('aria-controls');
    delete tip.dataset.action;
    active=null;
    tip.hidePopover?.();
    tip.hidden=true;
  }
  function show(link){
    if(link===active||!link.getClientRects().length)return;
    const keyword=link.dataset.wikiKeyword;
    const id=keyword||link.hash.slice(1);
    const kind=keyword?'keyword':id.startsWith('card-')?'card':link.hasAttribute('data-wiki-relic-rarity')?'relic':'potion';
    const box=link.getBoundingClientRect();
    const column=(link.closest('section,article')||list).getBoundingClientRect();
    const gap=10,w=document.documentElement.clientWidth,h=window.innerHeight;
    const side=Math.max(box.left,w-box.right)-2*gap;
    let content,width;
    const template=document.getElementById('wiki-'+(kind==='card'?id:kind+'-'+id));
    // Other catalogs only ship a card image. Cards notes provide item templates.
    if(kind==='card'&&!template){
      const target=document.getElementById(id)||document.getElementById('reference-'+id.slice(5))?.content;
      const base=target?.querySelector('.synergy-images img');
      const src=link.dataset.cardPreview||base?.getAttribute('src');
      if(!src)return;
      const cardWidth=link.closest('.synergy-layout')?.querySelector('.synergy-images img')?.getBoundingClientRect().width||320;
      const iw=Number(base?.getAttribute('width')||512),ih=Number(base?.getAttribute('height')||654);
      const ratio=ih/iw;
      const vertical=(Math.max(box.top,h-box.bottom)-2*gap)/ratio;
      width=Math.min(cardWidth,w-2*gap,(h-2*gap)/ratio,Math.max(side,vertical));
      content=new Image(iw,ih);
      content.alt=base?.alt||link.textContent.trim()+'（升級前）';
      content.src=src;
    }else{
      if(!template)return;
      content=template.content.cloneNode(true);
      // A card and its buff share the preview text, but use different images.
      if(link.dataset.noteBuff){
        const art=content.querySelector('.wiki-card-art');
        art.classList.remove('wiki-card-art');
        art.querySelector('img').src=link.querySelector('.note-item-icon').getAttribute('src');
      }
      tip.style.setProperty('--item-color',getComputedStyle(link).color);
      width=Math.min(keyword?350:304,w-2*gap);
    }
    if(width<=0)return;
    if(active)hide();
    tip.dataset.action=kind;
    link.setAttribute('aria-controls',tip.id);
    link.setAttribute('aria-expanded','true');
    link.setAttribute('aria-describedby',tip.id);
    tip.replaceChildren(content);
    if(notes)tip.setAttribute('aria-label',tip.querySelector('.wiki-item-name')?.textContent||link.textContent);
    Object.assign(tip.style,{left:'0',top:'0',width:width+'px'});
    tip.hidden=false;
    tip.showPopover?.();
    // The height depends on the localized name and wrapped effect description.
    const height=tip.getBoundingClientRect().height;
    const clamp=(value,max)=>Math.max(gap,Math.min(value,max-gap));
    let x=clamp((box.left+box.right-width)/2,w-width);
    let y=clamp((box.top+box.bottom-height)/2,h-height);
    // Keep an interactive hover preview within a short mouse movement.
    if(hover?.enabled()){
      if(w-box.right>=width+2*gap)x=box.right+gap;
      else if(box.left>=width+2*gap)x=box.left-gap-width;
      else y=box.top>=h-box.bottom?box.top-gap-height:box.bottom+gap;
    }else if(w-column.right>=width+2*gap)x=column.right+gap;
    else if(column.left>=width+2*gap)x=column.left-gap-width;
    else if(side>=width)x=box.left>=width+2*gap?box.left-gap-width:box.right+gap;
    else y=box.top>=h-box.bottom?box.top-gap-height:box.bottom+gap;

    tip.style.left=clamp(x,w-width)+'px';
    tip.style.top=clamp(y,h-height)+'px';
    active=link;
    host?.addEventListener('keydown',onKey);
    if(notes){
      host?.addEventListener('pointerdown',hide,true);
      document.addEventListener('touchstart',onNoteTouch,{capture:true,passive:false});
    }
  }

  list.addEventListener('click',event=>{
    const link=event.target.closest(clickSelector);
    if(!link)return hide();
    // Touch and keyboard users can still toggle the same preview.
    if(notes){
      event.preventDefault();
      if(hover?.enabled()&&event.detail&&event.pointerType!=='touch')return;
      if(active===link)hide();
      else show(link);
      return;
    }
    // Other catalogs still use double activation.
    const repeat=active===link&&(event.detail===2||event.detail===0||
      (lastClick!=null&&event.timeStamp-lastClick<400));
    if(repeat&&(!link.dataset.wikiKeyword||searchNoteKeyword)){
      hide();
      if(!link.dataset.wikiKeyword)return;
      event.preventDefault();
      searchNoteKeyword(link);
      return;
    }
    event.preventDefault();
    show(link);
    lastClick=event.timeStamp;
  });
  list.addEventListener('keydown',event=>{
    if(notes&&event.key==='Tab'&&!event.shiftKey&&event.target===active){
      event.preventDefault();
      tip.querySelector('.note-action')?.focus({preventScroll:true});
      return;
    }
    if(!event.target.matches('[data-wiki-keyword]')||!['Enter',' '].includes(event.key))return;
    event.preventDefault();
    if(!event.repeat)event.target.click();
  });
  if(notes){
    window.addEventListener('hashchange',hide);
    window.addEventListener('pagehide',hide);
    tip.addEventListener('keydown',event=>{
      if(event.key==='Tab'&&event.shiftKey&&event.target===tip.querySelector('.note-action')){
        event.preventDefault();
        active?.focus({preventScroll:true});
      }
    });
  }else tip.addEventListener('click',hide);

  document.addEventListener('pointerdown',event=>{
    if(notes&&event.pointerType==='touch'&&'ontouchstart' in window)return;
    dismissOutside(event.target);
  });
  document.addEventListener('focusin',event=>{
    if(active&&!active.contains(event.target)&&!tip.contains(event.target))hide();
  });
  document.addEventListener('keydown',onKey);
  window.addEventListener('resize',hide);
  window.addEventListener('blur',hide);
  document.addEventListener('scroll',hide,true);
  document.addEventListener('pointercancel',hide);
};

module.exports.hover=function bindContentsHover(list,tip,selector,show,hide){
  const desktop=matchMedia('(min-width:769px) and (hover:hover) and (pointer:fine)');
  const enabled=()=>desktop.matches;
  let timer,candidate;
  function cancel(){clearTimeout(timer);candidate=null;}
  function leave(event){
    if(!enabled()||event.pointerType!=='mouse')return;
    cancel();
    if(!tip.hidden)timer=setTimeout(hide,250);
  }
  // Revealing content underneath a dismissed popup can produce pointerover
  // without any mouse movement. Start the dwell only on a real move.
  list.addEventListener('pointermove',event=>{
    if(!enabled()||event.pointerType!=='mouse')return;
    const link=event.target.closest(selector);
    if(!link||candidate===link)return;
    cancel();
    candidate=link;
    timer=setTimeout(()=>{
      if(link.matches(':hover'))show(link);
      else hide();
    },350);
  });
  list.addEventListener('pointerout',event=>{
    const link=event.target.closest(selector);
    if(link&&!link.contains(event.relatedTarget))leave(event);
  });
  tip.addEventListener('pointerenter',cancel);
  tip.addEventListener('pointerleave',leave);
  desktop.addEventListener('change',hide);
  return {enabled,cancel};
};

module.exports.search=function searchNoteKeyword(keyword) {
  const search=document.getElementById('search');
  const text=(typeof keyword==='string'?keyword:keyword.textContent).replace(/\s+/g,' ').trim();
  if(!text)return;
  search.value=text;
  search.dispatchEvent(new Event('input',{bubbles:true}));
  search.focus({preventScroll:true});
};

module.exports.styles=`
#synergy-card-tooltip {position:fixed;inset:auto;z-index:1000;box-sizing:border-box;margin:0;padding:0;border:0;background:transparent;overflow:visible;pointer-events:none}
#synergy-card-tooltip[data-action] {pointer-events:auto}
#synergy-card-tooltip>img {display:block;width:100%;height:auto;filter:drop-shadow(0 4px 10px #000b)}
html body main#main-content :is(a[href^="cards.html#card-"],[data-wiki-relic-rarity],[data-wiki-potion-rarity],[data-wiki-keyword]) {touch-action:manipulation;-webkit-user-select:none;user-select:none}
html body main#main-content span[data-wiki-keyword] {cursor:pointer;color:#efc851}
#synergy-card-tooltip .wiki-item-preview {display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px 12px;align-items:center;padding:14px;border:1px solid var(--item-color);border-radius:12px;background:linear-gradient(155deg,#192937,#0d1620 80%);box-shadow:0 6px 20px #000a;color:#fff6e2;font:17px/1.45 Arial,"Microsoft JhengHei",sans-serif;text-align:left;overflow-wrap:anywhere}
#synergy-card-tooltip .wiki-item-preview img {display:block;width:56px;height:56px;object-fit:contain;filter:drop-shadow(0 2px 3px #0008)}
#synergy-card-tooltip .wiki-item-name {font-size:18px;line-height:1.3;font-weight:700;color:var(--item-color)}
#synergy-card-tooltip .wiki-keyword-preview {grid-template-columns:minmax(0,1fr)}
#synergy-card-tooltip .wiki-keyword-preview .wiki-item-name {display:flex;align-items:center;gap:8px}
#synergy-card-tooltip .wiki-keyword-preview img {width:28px;height:28px}
#synergy-card-tooltip .wiki-keyword-gold {color:#efc851}
#synergy-card-tooltip .wiki-keyword-value {color:#87ceeb}
html body main#main-content [data-wiki-keyword]:focus-visible {outline:2px solid currentColor;outline-offset:2px;border-radius:3px}
#synergy-card-tooltip .wiki-item-effect {grid-column:1/-1;border-top:1px solid #405460;padding-top:9px;white-space:pre-line}
@media (max-height:340px) {
 #synergy-card-tooltip .wiki-item-preview {font-size:15px;padding:9px;gap:6px 10px}
 #synergy-card-tooltip .wiki-item-preview img {width:44px;height:44px}
}
@media (any-pointer:coarse) {
 html body main#main-content :is(a[href^="cards.html#card-"],[data-wiki-relic-rarity],[data-wiki-potion-rarity],[data-wiki-keyword]) {-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
}
`;
