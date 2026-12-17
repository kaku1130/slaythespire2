// Rendered rates never change when the user filters the list. Keep the initial
// order of each character's cards so clearing a sort restores it exactly.
module.exports=function setupChoiceSort(list,readSetting,saveSetting,scrollToTop){
 const groups=Array.from(list.querySelectorAll('.synergy-role-group'));
 const saved=readSetting('sort');
 function bind(colorless,setting,initial){
  const columns=new Map(),sections=[];
  for(const group of groups){
   if((group.dataset.synergyRole==='colorless')!==colorless||!group.querySelector('button[data-choice-sort]'))continue;
   const rows=Array.from(group.querySelectorAll('.synergy-entry'));
   sections.push({group,rows});
   for(const row of rows){
    for(const button of row.querySelectorAll('button[data-choice-sort]')){
     const key=button.dataset.choiceSort;
     const header=colorless?button.closest('[role=columnheader]'):null;
     const cell=header&&row.querySelector('[role=cell][data-role="'+header.dataset.role+'"]');
     if(!columns.has(key))columns.set(key,[]);
     columns.get(key).push({button,header,cell,row,rate:Number((cell||button).dataset.rate)});
    }
   }
  }
  let active=null,ascending=false;
  function mark(key,pressed){
   const rates=new Map();
   for(const {button,header,cell,row,rate} of columns.get(key)||[]){
    button.setAttribute('aria-pressed',String(pressed));
    if(key==='drift'){
     if(pressed)button.dataset.direction=ascending?'ascending':'descending';
     else delete button.dataset.direction;
     button.title=!pressed?'Not sorted':ascending?'Ascending':'Descending';
    }
    header?.setAttribute('aria-sort',pressed?'descending':'none');
    cell?.classList.toggle('choice-sort-selected-cell',pressed);
    if(pressed&&Number.isFinite(rate))rates.set(row,rate);
   }
   return rates;
  }
  function apply(key,asc=false){
   mark(active,false);
   active=key;
   ascending=asc;
   const rates=mark(key,true);
   for(const {group,rows} of sections){
    if(!key){group.append(...rows);continue;}
    const sorted=rows.slice().sort((a,b)=>{
     const av=rates.get(a),bv=rates.get(b);
     if(av==null||bv==null)return Number(av==null)-Number(bv==null);
     return (ascending?av-bv:bv-av)||a.dataset.cardNameEn.localeCompare(b.dataset.cardNameEn,'en');
    });
    group.append(...sorted);
   }
  }
  if(initial==='drift-asc'&&columns.has('drift'))apply('drift',true);
  else if(columns.has(initial))apply(initial);
  list.addEventListener('click',event=>{
   const button=colorless
    ?event.target.closest('.colorless-choice-stats button[data-choice-sort]')
    :event.target.closest('button.spire-drift')||event.target.closest('.spire-performance dl>div')?.querySelector('button[data-choice-sort]');
   const key=button?.dataset.choiceSort;
   if(!columns.has(key))return;
   event.preventDefault();
   if(key==='drift'&&active===key&&!ascending)apply(key,true);
   else apply(active===key?null:key);
   saveSetting(setting,ascending?'drift-asc':active||'default');
   scrollToTop();
  });
 }
 // Previously the class and colorless tables shared a single saved column.
 bind(false,'sort',saved==='upgraded'?'smith':saved);
 bind(true,'colorlessSort',readSetting('colorlessSort')||saved);
};
