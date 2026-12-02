// Every button and its search field share one site-wide height.
module.exports=`
:root {--site-button-height:50px;--catalog-control-height:var(--site-button-height);--catalog-button-height:var(--site-button-height);--catalog-icon-button-height:var(--site-button-height)}
html body button,
html body [role=button],
html body main#main-content#main-content#main-content#main-content#main-content :is(button,[role=button]),
html body .site-header .site-nav.site-nav>a,
html body .site-header .game-info-dropdown.game-info-dropdown,
html body .site-header .game-info-dropdown.game-info-dropdown>summary {
 box-sizing:border-box;height:var(--site-button-height)!important;
 min-height:var(--site-button-height)!important;max-height:var(--site-button-height)!important;
 align-items:center;justify-content:center;
}
html body .site-header .site-nav.site-nav>a {padding-block:6px!important}
html body .site-header .site-nav .site-nav-visual {height:36px!important;max-height:36px!important}
html body .site-header .site-nav .site-nav-icon {max-width:36px!important;max-height:36px!important}
html body main#main-content#main-content#main-content .search-control,
html body main#main-content#main-content#main-content .search-control input#search,
html body main#main-content#main-content#main-content .shared-page-search input#search,
html body main#main-content#main-content#main-content :is(.filter-menu-toggle,.card-language-toggle) {
 box-sizing:border-box;height:var(--catalog-control-height)!important;
 min-height:var(--catalog-control-height)!important;max-height:var(--catalog-control-height)!important;
}
html body main#main-content#main-content#main-content .relic-ancient-buttons>button,
html body main#main-content#main-content#main-content .monster-filters>button {
 box-sizing:border-box;height:var(--catalog-button-height)!important;
 min-height:var(--catalog-button-height)!important;max-height:var(--catalog-button-height)!important;
}
html body main#main-content#main-content#main-content #relic-filter-pool>button,
html body main#main-content#main-content#main-content .relic-ancient-menu>button {
 box-sizing:border-box;height:var(--catalog-icon-button-height)!important;
 min-height:var(--catalog-icon-button-height)!important;max-height:var(--catalog-icon-button-height)!important;
}
`;
