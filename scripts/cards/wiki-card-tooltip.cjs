// Share one preview across the catalog, including filtered and multiplayer cards.
module.exports=function setupWikiCardTooltip(list){
  const selector='.synergy-notes a.card-synergy-link:is([href^="cards.html#card-"],[data-wiki-relic-rarity],[data-wiki-potion-rarity])';
  const tip=document.createElement('div');
  tip.id='synergy-card-tooltip';
  tip.setAttribute('role','tooltip');
  tip.hidden=true;
  if(tip.showPopover)tip.popover='manual';
  document.body.append(tip);
  let active,hold,pressed;
  // Hovering a link does not transfer keyboard focus from the homepage to the iframe.
  const host=window.frameElement?.ownerDocument;
  function onKey(event){if(event.key==='Escape')hide();}

  function hide(){
    clearTimeout(hold);
    pressed=null;
    if(!active)return;
    host?.removeEventListener('keydown',onKey);
    active.removeAttribute('aria-describedby');
    active=null;
    tip.hidePopover?.();
    tip.hidden=true;
  }
  function show(link){
    if(link===active||!link.getClientRects().length)return;
    const id=link.hash.slice(1);
    const box=link.getBoundingClientRect();
    const column=link.closest('section').getBoundingClientRect();
    const gap=10,w=document.documentElement.clientWidth,h=window.innerHeight;
    const side=Math.max(box.left,w-box.right)-2*gap;
    let content,width;
    if(id.startsWith('card-')){
      const target=document.getElementById(id)||document.getElementById('reference-'+id.slice(5))?.content;
      const base=target?.querySelector('.synergy-images img');
      if(!base)return;
      const cardWidth=link.closest('.synergy-layout').querySelector('.synergy-images').getBoundingClientRect().width;
      const ratio=base.getAttribute('height')/base.getAttribute('width');
      const vertical=(Math.max(box.top,h-box.bottom)-2*gap)/ratio;
      width=Math.min(cardWidth,w-2*gap,(h-2*gap)/ratio,Math.max(side,vertical));
      content=new Image(Number(base.getAttribute('width')),Number(base.getAttribute('height')));
      content.alt=base.alt;
      content.src=base.getAttribute('src');
    }else{
      const kind=link.hasAttribute('data-wiki-relic-rarity')?'relic':'potion';
      const template=document.getElementById('wiki-'+kind+'-'+id);
      if(!template)return;
      content=template.content.cloneNode(true);
      tip.style.setProperty('--item-color',getComputedStyle(link).color);
      width=Math.min(304,w-2*gap);
    }
    if(width<=0)return;
    if(active)hide();
    tip.replaceChildren(content);
    Object.assign(tip.style,{left:'0',top:'0',width:width+'px'});
    tip.hidden=false;
    tip.showPopover?.();
    // The height depends on the localized name and wrapped effect description.
    const height=tip.getBoundingClientRect().height;
    const clamp=(value,max)=>Math.max(gap,Math.min(value,max-gap));
    let x=clamp((box.left+box.right-width)/2,w-width);
    let y=clamp((box.top+box.bottom-height)/2,h-height);
    // Prefer the margin next to the text so the explanation stays readable.
    if(w-column.right>=width+2*gap)x=column.right+gap;
    else if(column.left>=width+2*gap)x=column.left-gap-width;
    else if(side>=width)x=box.left>=width+2*gap?box.left-gap-width:box.right+gap;
    else y=box.top>=h-box.bottom?box.top-gap-height:box.bottom+gap;

    tip.style.left=clamp(x,w-width)+'px';
    tip.style.top=clamp(y,h-height)+'px';
    active=link;
    link.setAttribute('aria-describedby',tip.id);
    host?.addEventListener('keydown',onKey);
  }

  list.addEventListener('pointerover',event=>{
    if(event.pointerType==='touch')return;
    const link=event.target.closest(selector);
    if(link)show(link);
  });
  list.addEventListener('pointerout',event=>{
    if(event.pointerType!=='touch'&&active?.contains(event.target)&&!active.contains(event.relatedTarget))hide();
  });
  list.addEventListener('focusin',event=>{
    const link=event.target.closest(selector);
    if(link&&!pressed)requestAnimationFrame(()=>{
      if(link.matches(':focus-visible'))show(link);
    });
  });
  list.addEventListener('focusout',event=>{if(event.target===active)hide();});
  document.addEventListener('keydown',onKey);
  window.addEventListener('resize',hide);
  window.addEventListener('blur',hide);
  document.addEventListener('scroll',hide,true);

  // A short tap follows the original link. A long press keeps the preview open.
  document.addEventListener('pointerdown',event=>{
    hide();
    if(event.pointerType!=='touch'||!event.isPrimary)return;
    const link=event.target.closest(selector);
    if(!link)return;
    pressed=link;
    hold=setTimeout(()=>show(link),400);
  });
  document.addEventListener('pointerup',()=>clearTimeout(hold));
  document.addEventListener('pointercancel',hide);
  list.addEventListener('contextmenu',event=>{
    if(pressed?.contains(event.target))event.preventDefault();
  });
  list.addEventListener('click',event=>{
    if(pressed&&pressed===active&&pressed.contains(event.target)&&event.detail)event.preventDefault();
    else hide();
  });
};
