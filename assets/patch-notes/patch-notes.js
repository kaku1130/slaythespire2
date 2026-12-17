(() => {
  const main = document.querySelector('.patch-page');
  const search = main.querySelector('#search');
  const releases = main.querySelectorAll('.release');
  const triggerSelector = '[data-patch-item],[data-patch-role]';
  const buttons = main.querySelectorAll(triggerSelector);
  const filterKey = button => button.dataset.patchRole || button.dataset.patchItem;
  const rows = main.querySelectorAll('.change');
  let selection = null;

  function filterChanges(key) {
    const relevant = new Set();
    for (const button of buttons) {
      const selected = filterKey(button) === key;
      button.setAttribute('aria-pressed', String(selected));
      if (!selected) continue;
      const row = button.closest('.change, .change-group');
      // Include this change's details and parent context, never its unrelated siblings.
      for (const child of row.querySelectorAll('.change')) relevant.add(child);
      for (let parent = row; parent; parent = parent.parentElement.closest('.change')) relevant.add(parent);
    }
    for (const row of rows) row.hidden = !!key && !relevant.has(row);
  }

  function filter() {
    const query = search.value.trim().toLowerCase();
    const matches = node => node?.textContent.toLowerCase().includes(query);
    let hasResults = false;
    for (const article of releases) {
      const wholeRelease = matches(article.querySelector('.release-head>div'));
      let found = false;
      for (const section of article.querySelectorAll('.changes')) {
        const wholeSection = wholeRelease || matches(section.querySelector('h3')) || matches(section.querySelector('.section-subtitle'));
        let sectionFound = false;
        for (const group of section.querySelectorAll('.change-group')) {
          const wholeGroup = wholeSection || matches(group.querySelector('h4'));
          let groupFound = false;
          // Keep dependent bullets together with the change they explain.
          for (const row of group.querySelectorAll(':scope > ul > li, :scope > p')) {
            if (!selection) row.hidden = !wholeGroup && !matches(row);
            if (!row.hidden) groupFound = true;
          }
          group.hidden = !groupFound;
          if (groupFound) sectionFound = true;
        }
        section.hidden = !sectionFound;
        if (sectionFound) found = true;
      }
      article.hidden = !found;
      if (found) hasResults = true;
    }
    main.querySelector('#no-patches').hidden = hasResults;
  }

  function runSearch() {
    if (selection) {
      selection = null;
      filterChanges(null);
    }
    filter();
  }
  const cancel = window.bindSearchInput(search, runSearch);
  main.querySelector('.patch-body').addEventListener('click', event => {
    const item = event.target.closest(triggerSelector);
    if (!item) return;
    cancel();
    const scroller = main.closest('.site-page-scroll') || document.scrollingElement;
    const key = filterKey(item);
    if (key === selection?.key) {
      const {query, top, trigger} = selection;
      search.value = query;
      runSearch();
      scroller.scrollTop = top;
      trigger.focus({preventScroll:true});
      return;
    }
    selection ??= {query:search.value, top:scroller.scrollTop, trigger:item};
    selection.key = key;
    search.value = item.dataset.patchRole || item.dataset.patchName;
    filterChanges(key);
    filter();
    window.scrollSitePageToTop();
  });
  main.querySelector('.search-clear').addEventListener('click', () => {
    cancel();
    search.value = '';
    runSearch();
    search.focus();
  });
})();
