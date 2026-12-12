(()=>{
 const index=document.getElementById('character-index');
 const detail=document.getElementById('character-detail');
 const panels=[...document.querySelectorAll('[data-character-panel]')];
 let current='';
 function applyRoute(fallbackHash=''){
  let hash;
  try{hash=decodeURIComponent(location.hash.slice(1)||(typeof fallbackHash==='string'?fallbackHash:''));}catch{hash='';}
  const target=document.getElementById(hash);
  const panel=target?.closest('[data-character-panel]')||panels.find(panel=>hash.startsWith('build-'+panel.dataset.characterPanel+'-'));
  const selected=panel?.dataset.characterPanel||'';
  index.hidden=!!panel;
  detail.hidden=!panel;
  for(const candidate of panels)candidate.hidden=candidate!==panel;
  document.title=(panel?panel.querySelector('h1').textContent+'｜':'')+'Characters｜殺戮尖塔2';
  if(selected!==current){
   current=selected;
   window.scrollTo({top:0,behavior:'instant'});
   document.querySelector('.site-page-scroll')?.scrollTo({top:0,behavior:'instant'});
  }
  if(target&&target!==panel&&panel)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
 }
 window.addEventListener('hashchange',applyRoute);
 document.addEventListener('click',event=>{
  const link=event.target.closest('.site-nav>a[href]');
  if(!link||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  if(new URL(link.href).pathname!==new URL(document.baseURI).pathname)return;
  event.preventDefault();
  location.hash='characters';
  applyRoute();
  window.scrollTo({top:0,behavior:'instant'});
   document.querySelector('.site-page-scroll')?.scrollTo({top:0,behavior:'instant'});
 },true);
 window.restoreCharacterRoute=hash=>{if(!location.hash)applyRoute(hash);};
 applyRoute();
})();

// Preview full card images without interrupting the guide or its links.
(()=>{
 const hover=matchMedia('(any-hover:hover) and (any-pointer:fine)');
 const tooltip=document.createElement('div');
 tooltip.className='character-card-tooltip';
 tooltip.hidden=true;
 tooltip.setAttribute('aria-hidden','true');
 const image=document.createElement('img');
 image.alt='';
 image.width=512;
 image.height=654;
 tooltip.append(image);
 document.body.append(tooltip);
 let active;
 function hide(){active=null;tooltip.hidden=true;}
 function position(event){
  const width=Math.min(320,innerWidth-24,(innerHeight-24)*512/654);
  const height=width*654/512;
  let left=event.clientX+20;
  if(left+width>innerWidth-12)left=event.clientX-width-20;
  tooltip.style.width=width+'px';
  tooltip.style.left=Math.max(12,Math.min(left,innerWidth-width-12))+'px';
  tooltip.style.top=Math.max(12,Math.min(event.clientY-height/2,innerHeight-height-12))+'px';
 }
 document.addEventListener('pointerover',event=>{
  const target=event.target.closest('.character-prose .guide-resource-name[data-card-preview]');
  if(!target||!hover.matches||event.pointerType==='touch')return;
  active=target;
  const src=target.dataset.cardPreview;
  if(image.getAttribute('src')!==src)image.src=src;
  position(event);
  tooltip.hidden=false;
 });
 document.addEventListener('pointermove',event=>{if(active)position(event);});
 document.addEventListener('pointerout',event=>{
  if(active&&active.contains(event.target)&&!active.contains(event.relatedTarget))hide();
 });
 image.addEventListener('error',hide);
 document.addEventListener('scroll',hide,true);
 document.addEventListener('keydown',event=>{if(event.key==='Escape')hide();});
 window.addEventListener('blur',hide);
 window.addEventListener('hashchange',hide);
 window.addEventListener('resize',hide);
 hover.addEventListener('change',hide);
})();
