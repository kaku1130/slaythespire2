function setupStickyCatalogMenu() {
  const main = document.getElementById('main-content');
  const menus = [...main.querySelectorAll(':scope > .filters, :scope > .mobile-search-row, :scope > .monster-tools, :scope > .event-tools')];
  for (const menu of menus) menu.classList.add('catalog-sticky-menu');
  // Wait until filtering and layout finish before resetting the active page.
  function resetCatalogScroll() {
    requestAnimationFrame(() => window.scrollSitePageToTop());
  }
  for (const menu of menus) {
    menu.addEventListener('click', event => {
      if (event.target.closest('button:not(:disabled)')) resetCatalogScroll();
    });
    menu.addEventListener('change', event => {
      if (event.target.matches('select')) resetCatalogScroll();
    });
  }
  // Match result filtering's delay and wait for Chinese IME composition to finish.
  const search = main.querySelector('#search');
  if (search) window.bindSearchInput(search, resetCatalogScroll);
}
module.exports = {
  styles: `
/* Search and filters scroll with the catalog. */
@media screen {
  html body main#main-content#main-content#main-content#main-content#main-content > .catalog-sticky-menu {
    position:static!important;
    top:auto!important;
    z-index:auto;
    background:var(--bg,#040609);
    max-height:none!important;
    overflow:visible!important;
    scrollbar-gutter:auto;
  }
}
`,
  script: '(' + setupStickyCatalogMenu.toString() + ')();'
};
