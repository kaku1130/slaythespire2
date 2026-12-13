(() => {
 const main=document.getElementById('main-content'),search=document.getElementById('search');
 const buttons=[...document.querySelectorAll('[data-event-role]')],panels=[...document.querySelectorAll('.event-role-panel')];
 let role='ironclad';
 function filter(){
  const query=search.value.trim().toLowerCase();
  main.dataset.eventRole=role;
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.eventRole===role));
  let count=0;
  for(const panel of panels){
   panel.hidden=panel.dataset.role!==role;
   if(panel.hidden)continue;
   const cards=[...panel.querySelectorAll('.event-card')];
   const grid=panel.querySelector('.events-grid');
   for(const card of cards){
    card.hidden=!card.dataset.search.includes(query);
    if(!card.hidden)count++;
    grid.append(card);
   }
  }
  document.getElementById('event-count').textContent=count+' 個事件';
  document.getElementById('event-empty').hidden=count>0;
  document.getElementById('event-source-link').href='https://spirenet.dev/data/#'+role+'/events';
 }
 for(const button of buttons)button.addEventListener('click',()=>{role=button.dataset.eventRole;filter();});
 const cancel=window.bindSearchInput(search,filter);
 document.querySelector('.search-clear').addEventListener('click',()=>{cancel();search.value='';filter();search.focus();});
 filter();
})();
