const items=[
 ['Potions','potions.html',true,'assets/potions/icons/nav-potions.webp'],
 ['Monster','monsters.html',true,'assets/monsters/images/hive/the-insatiable.webp'],
 ['Events','events.html',true,'assets/relics/icons/categories/event.png'],
 ['Enchantments','enchantments.html',false,'assets/enchantments/images/souls-power.webp'],
 ['Patch Notes','patch-notes.html',false,'assets/ancient/images/neow/massive_scroll.webp']
];
function renderMenu(activeFile){
 const links=items.map(([label,url,collapsible,icon])=>
  '<a'+(url===activeFile?' aria-current="page"':'')+(collapsible?' class="overflow-nav-link"':'')+
  ' aria-label="'+label+'" title="'+label+'" href="'+url+'" data-same-tab="true" target="_self">'+
  '<span class="game-info-link-content"><img class="game-info-item-icon site-nav-icon" src="'+icon+'" alt="" width="36" height="36"></span></a>'
 ).join('');
 return '<details class="game-info-dropdown"><summary aria-label="Game Info" title="Game Info"><svg class="game-info-hamburger" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></summary><div class="game-info-menu">'+links+'</div></details>';
}
const styles=`
/* Keep the final navigation menu outside the icon strip's clipping area. */
html body .site-header .site-nav {overflow:visible!important}
html body .site-header .game-info-dropdown {position:relative;align-self:center;width:132px;height:65px;font-family:Arial,"Microsoft JhengHei",sans-serif}
html body .site-header .game-info-dropdown>summary {
 display:flex;align-items:center;justify-content:center;gap:12px;box-sizing:border-box;
 width:100%;height:100%;padding:0 14px;list-style:none;cursor:pointer;
 border:1px solid #354454;border-radius:7.5px;background:#0d141c;color:#cbd5df;
 font:600 15px/1.4 Arial,"Microsoft JhengHei",sans-serif;white-space:nowrap;
}
html body .site-header .game-info-dropdown>summary::-webkit-details-marker {display:none}
html body .site-header .game-info-dropdown>summary:hover,
html body .site-header .game-info-dropdown[open]>summary {color:#e3e8ee;border-color:#238cc2;background:#163047}
html body .site-header .game-info-dropdown>summary:focus-visible {outline:2px solid #37a8ec;outline-offset:3px}
html body .site-header .game-info-hamburger {display:block;flex:none;width:28px;height:28px}
html body .site-header .game-info-menu {
 position:absolute;right:0;top:calc(100% + 8px);z-index:110;box-sizing:border-box;
 width:100%;min-width:64px;max-height:calc(100dvh - 100px);overflow-y:auto;padding:6px;border:1px solid #354454;border-radius:8px;
 background:#0d141c;box-shadow:0 12px 32px #0008;
}
html body .site-header .game-info-menu>a {
 display:block!important;box-sizing:border-box;width:100%!important;min-width:0!important;max-width:none!important;
 height:auto!important;min-height:0!important;max-height:none!important;padding:8px 0!important;
 margin:0;border:0;border-radius:5px;
}
html body .site-header .game-info-menu>a:hover {color:#fff!important;background:#1b2b3a}
html body .site-header .game-info-menu>a>.game-info-link-content {display:flex!important;align-items:center;justify-content:center}
html body .site-header .game-info-item-icon {object-fit:contain}
`;
module.exports={items,renderMenu,styles};
