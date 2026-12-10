(() => {
  const desktop = matchMedia('(min-width: 1441px), (width > 1024px) and (hover: hover) and (pointer: fine)');
  const imageDialog = document.getElementById('card-image-dialog');
  const preview = imageDialog?.querySelector('img');
  const previewTitle = imageDialog?.querySelector('.card-image-title');
  const pageSearch = document.getElementById('search');
  const clearLabel = '清除搜尋關鍵字與 Pool 以外的篩選';
  const listClear = pageSearch?.closest('.search-control').querySelector('.search-clear');
  if(listClear){listClear.title=clearLabel;listClear.setAttribute('aria-label',clearLabel);}
  let previewSearch;
  if (imageDialog && pageSearch) {
    const searchBar = document.createElement('div');
    searchBar.className = 'preview-search search-control';
    previewSearch = pageSearch.cloneNode();
    previewSearch.id = 'card-preview-search';
    previewSearch.setAttribute('aria-label', '搜尋關鍵字');
    const clear = pageSearch.closest('.search-control').querySelector('.search-clear').cloneNode(true);
    clear.type = 'button';
    clear.className = 'search-clear';
    clear.setAttribute('aria-label', clearLabel);
    clear.title = clearLabel;
    const status = document.createElement('span');
    status.className = 'preview-search-status';
    status.setAttribute('role', 'status');
    function searchPreviewCards() {
      pageSearch.value = previewSearch.value;
      window.searchAllCards?.();
      const images = galleryImages();
      status.textContent = images.length ? '' : '沒有符合的卡片';
      if (!images.length) return;
      previewImage = images[0];
      previewCard = previewImage.closest('[data-catalog-layout]');
      syncImagePreview();
    }
    const cancelPreviewSearch = window.bindSearchInput(previewSearch, searchPreviewCards);
    clear.addEventListener('click', () => {
      cancelPreviewSearch();
      previewSearch.value = '';
      window.clearCardSearchFilters?.();
      const images = galleryImages();
      status.textContent = images.length ? '' : '沒有符合的卡片';
      if(images.length){previewImage=images[0];previewCard=previewImage.closest('[data-catalog-layout]');syncImagePreview();}
      previewSearch.focus({preventScroll:true});
    });
    imageDialog.addEventListener('close', cancelPreviewSearch);
    searchBar.append(previewSearch, clear, status);
    imageDialog.prepend(searchBar);
  }
  // Align controls with visible card frames for any viewport and one or two cards.
  if (preview) {
    const frameObserver = new ResizeObserver(() => {
      const frames = [...imageDialog.querySelectorAll('.card-image-versions figure:not([hidden]) img')]
        .map(image => image.getBoundingClientRect()).filter(rect => rect.width > 0 && rect.height > 0);
      if (!frames.length) return;
      const left = Math.min(...frames.map(rect => rect.left + rect.width * .11));
      const right = Math.max(...frames.map(rect => rect.right - rect.width * .11));
      const scale = imageDialog.getBoundingClientRect().width / imageDialog.offsetWidth;
      imageDialog.style.setProperty('--preview-visible-width', (right - left) / scale + 'px');
      imageDialog.style.setProperty('--preview-frame-offset', '0px');
      imageDialog.style.setProperty('--preview-frame-height', frames[0].height + 'px');
    });
    imageDialog.querySelectorAll('.card-image-versions,.card-image-versions img').forEach(node => frameObserver.observe(node));
  }
  const upgradedPreview = imageDialog?.querySelector('#card-image-preview-upgraded');
  const upgradedPanel = imageDialog?.querySelector('#card-image-upgraded-panel');
  const previewRandomButtons = [...(imageDialog?.querySelectorAll('#card-image-random,#card-image-random-bottom') || [])];

  const previewRatings = imageDialog?.querySelector('#card-image-ratings');
  const previewChoiceStats=imageDialog?.querySelector('#card-image-choice-stats');
  function renderPreviewChoiceStats(id,name) {
    if(!previewChoiceStats)return;
    const source=document.getElementById('card-'+id)?.querySelector('.card-choice-stats');
    const template=source||document.querySelector('#card-scroll .card-choice-stats');
    previewChoiceStats.replaceChildren();
    if(!template)return;
    const table=template.cloneNode(true);
    table.setAttribute('aria-label',name+' · Untapped.gg Singleplayer statistics');
    if(!source)for(const cell of table.querySelectorAll('[role=cell]')){
      cell.textContent='—';
      cell.removeAttribute('data-rate');
      cell.removeAttribute('aria-label');
      cell.dataset.missing='true';
      cell.title='來源尚無統計資料';
    }
    previewChoiceStats.append(table);
  }
  const ratingsData = JSON.parse(document.getElementById('card-preview-ratings-data')?.textContent || '{}');

  function renderPreviewRatings(id) {
    if (!previewRatings) return;
    previewRatings.replaceChildren();
    const ratings=ratingsData[id]||['Jorbs','Baalorlord'].map(author=>({author}));
    for (const rating of [...ratings].sort((a,b)=>['Jorbs','Baalorlord'].indexOf(a.author)-['Jorbs','Baalorlord'].indexOf(b.author))) {
      if ((!rating.tier || rating.tier==='—') && !rating.comment) continue;
      const article=document.createElement('article');
      article.className='card-image-rating';
      article.dataset.author=rating.author;
      article.id='preview-rating-'+rating.author.toLowerCase();
      article.setAttribute('role','region');
      article.setAttribute('aria-labelledby','preview-heading-'+rating.author.toLowerCase());
      const stackedHeading=document.createElement('h3');
      stackedHeading.className='preview-stacked-heading';
      stackedHeading.id='preview-heading-'+rating.author.toLowerCase();
      if(rating.source){
        const authorLink=document.createElement('a');
        authorLink.textContent=rating.author;
        authorLink.href=rating.source;
        authorLink.target='_blank';
        authorLink.rel='noopener noreferrer';
        authorLink.title=rating.sourceName||rating.author+' Tier List';
        stackedHeading.append(authorLink);
      }else stackedHeading.textContent=rating.author;
      if(rating.tier && rating.tier!=='—'){
        const badge=document.createElement(rating.source?'a':'span');
        badge.className='preview-tier creator-tier-badge';
        badge.dataset.tier=rating.tier;
        badge.textContent=rating.tier;
        badge.setAttribute('aria-label',rating.author+' Tier '+rating.tier);
        if(rating.source){badge.href=rating.source;badge.target='_blank';badge.rel='noopener noreferrer';}
        stackedHeading.append(badge);
      }
      article.append(stackedHeading);
      const comment=document.createElement('p');
      comment.className='preview-review-original';
      comment.lang=rating.comment?'en':'zh-Hant';
      comment.textContent=rating.comment||'此卡尚未提供說明。';
      article.append(comment);
      if (rating.comment && rating.translation) {
        const translation=document.createElement('p');
        translation.className='preview-review-translation';
        translation.lang='zh-Hant';

        for(const part of rating.translationParts||[{text:rating.translation}]){
          if(part.strong){
            const strong=document.createElement('strong');
            strong.textContent=part.text;
            translation.append(strong);
          }else translation.append(document.createTextNode(part.text));
        }
        translation.id='preview-translation-'+rating.author.toLowerCase();
        article.append(translation);
      }
      previewRatings.append(article);
    }


  }
  let previewCard, previewImage;
  const previewArrows = [...(imageDialog?.querySelectorAll('[data-card-image-step]') || [])];
  function galleryImages() {
    return [...document.querySelectorAll('.downloaded-card-image:not([hidden]), .related-card-details .detail-art > img')]
      .filter(image => image.getClientRects().length && getComputedStyle(image).display !== 'none');
  }
  function navigatePreview(step) {
    const images = galleryImages();
    if (images.length < 2) return;
    const index = images.findIndex(image => previewCard ? image.closest('[data-catalog-layout]') === previewCard : image === previewImage);
    previewImage = images[(index + step + images.length) % images.length];
    previewCard = previewImage.closest('[data-catalog-layout]');
    syncImagePreview();
  }
  function setUpgradeButtonState(button, upgraded) {
    const stateAttribute = button.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed';
    button.setAttribute(stateAttribute, String(upgraded));
    const icon = button.querySelector('.card-upgrade-state');
    if (icon) icon.textContent = upgraded ? '✅' : '🔳';
  }
  function syncImagePreview() {
    if (!previewImage) return;
    if (previewSearch) previewSearch.value = pageSearch.value;
    const versionImages = [...(previewCard?.querySelectorAll('[data-card-image-version]') || [])]
      .filter(image => !image.dataset.cardVariant || image.dataset.cardVariant === previewCard.dataset.cardVariant);
    const image = versionImages.find(image=>image.dataset.cardImageVersion==='base') || previewImage;
    const upgraded = versionImages.find(image=>image.dataset.cardImageVersion==='upgraded');
    upgradedPanel.hidden = !upgraded;
    if (upgraded) { upgradedPreview.src=upgraded.currentSrc||upgraded.src; upgradedPreview.alt=upgraded.alt; }
    else upgradedPreview.removeAttribute('src');
    imageDialog.dataset.cardId = previewImage.closest('tr')?.id || '';
    renderPreviewRatings((imageDialog.dataset.cardId || previewImage.closest('.related-card-detail')?.id || '').replace(/^card-/,''));
    const hasChoices = !!window.randomCardChoices?.(imageDialog.dataset.cardId).length;
    for (const button of previewRandomButtons) button.disabled = !hasChoices;
    const {width, height} = image.getBoundingClientRect();
    preview.style.setProperty('--preview-aspect', image.naturalWidth / image.naturalHeight || width / height);
    preview.alt = image.alt;
    preview.src = image.currentSrc || image.src;
    const nameSource = previewCard || image.closest('.card-detail,.related-card-detail');
    const titleText = nameSource?.dataset.previewName || (nameSource?.querySelector('.downloaded-card-primary-name')?.textContent.trim() || nameSource?.querySelector('.detail-name-zh')?.textContent.trim() || image.alt.split(' — ')[0]).replace(/[\p{P}\p{S}]/gu,'').trim();
    const sourceLink=nameSource?.querySelector('.downloaded-card-source,.detail-name-zh');
    const sourceUrl=sourceLink?.dataset.sourceUrl || sourceLink?.href;
    const titleName = document.createElement(sourceUrl?'a':'span');
    if(sourceUrl){titleName.href=sourceUrl;titleName.target='_blank';titleName.rel='noopener noreferrer';titleName.title='開啟卡牌網站';}
    titleName.className = 'preview-title-name';
    titleName.textContent = titleText;
    previewTitle.replaceChildren(titleName);
    previewTitle.setAttribute('aria-label', titleText);
    renderPreviewChoiceStats((imageDialog.dataset.cardId || previewImage.closest('.related-card-detail')?.id || '').replace(/^card-/,''),titleText);

    const hasNavigation = galleryImages().length > 1;
    imageDialog.classList.toggle('has-navigation', hasNavigation);
    for (const arrow of previewArrows) arrow.hidden = !hasNavigation;
  }
  const cardImages = imageDialog ? document.querySelectorAll('.downloaded-card-image, .related-card-details .detail-art > img') : [];

  function update() {
    document.body.classList.toggle('cards-desktop', desktop.matches);
    for (const image of cardImages) {
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-haspopup', 'dialog');
    }
  }

  desktop.addEventListener('change', update);
  update();

  const imageTrigger = 'img[aria-haspopup="dialog"]';
  document.addEventListener('click', event => {
    const name = event.target.closest('.downloaded-card-title .detail-name-zh');
    const image = name
      ? name.closest('[data-catalog-layout]')?.querySelector('.downloaded-card-image:not([hidden])')
      : event.target.closest(imageTrigger);
    if (!image) return;
    const {width, height} = image.getBoundingClientRect();
    if (!height) return;
    previewImage = image;
    previewCard = image.closest('[data-catalog-layout]');
    syncImagePreview();
    imageDialog.showModal();
  });

  function scrollPreviewToTop(control) {
    if (control.closest('.preview-navigation-bottom')) {
      imageDialog.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  for (const button of previewRandomButtons) button.addEventListener('click', () => {
    const scrollTop = imageDialog.scrollTop;
    const controlTop = button.getBoundingClientRect().top;
    const row = window.randomizeCardSearch?.(imageDialog.dataset.cardId);
    const image = row?.querySelector('.downloaded-card-image:not([hidden])');
    if (!image) return;
    previewImage = image;
    previewCard = image.closest('[data-catalog-layout]');
    syncImagePreview();
    if (button.closest('.preview-navigation-bottom')) {
      imageDialog.scrollTop += button.getBoundingClientRect().top - controlTop;
    } else {
      imageDialog.scrollTop = scrollTop;
    }
  });
  for (const arrow of previewArrows) arrow.addEventListener('click', () => {
    navigatePreview(Number(arrow.dataset.cardImageStep));
    scrollPreviewToTop(arrow);
  });
  imageDialog?.addEventListener('close', () => {
    delete imageDialog.dataset.cardId;
    previewCard = null;
    window.filter?.();
    previewImage = null;
  });
  document.addEventListener('keydown', event => {
    if (imageDialog?.open && !event.target.matches('input,textarea') && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      navigatePreview(event.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    if (!event.target.matches(imageTrigger) || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) event.target.click();
  });
  for (const image of [preview,upgradedPreview]) image?.addEventListener('click', () => imageDialog.close());
  imageDialog?.addEventListener('click', event => {
    if (event.target !== imageDialog) return;
    const bounds = imageDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) imageDialog.close();
  });

  const titleWidths = new WeakMap();
  function fitEnglishTitle(title) {
    const name = title.querySelector('.detail-name-en');
    if (!name || !title.clientWidth) return;
    const size = parseFloat(getComputedStyle(title).fontSize);
    name.style.fontSize = size + 'px';
    const group = name.closest('.detail-name-tier');
    const tier = group && getComputedStyle(group).flexDirection !== 'column' ? group.querySelector('.detail-tier-label') : null;
    const gap = tier ? parseFloat(getComputedStyle(group).columnGap) : 0;
    const available = Math.max(1, title.clientWidth - gap - (tier ? tier.getBoundingClientRect().width : 0) - 1);
    const naturalWidth = name.scrollWidth;
    if (naturalWidth > available) {
      const fittedSize = size * available / naturalWidth;
      name.style.fontSize = fittedSize + 'px';
    }
    titleWidths.set(title, title.clientWidth);
  }
  const titles = [...document.querySelectorAll('[data-catalog-layout] .detail-title')];
  const titleObserver = new ResizeObserver(entries => {
    for (const {target} of entries) {
      if (titleWidths.get(target) !== target.clientWidth) fitEnglishTitle(target);
    }
  });
  for (const title of titles) {
    fitEnglishTitle(title);
    titleObserver.observe(title);
  }
  document.fonts.ready.then(() => titles.forEach(fitEnglishTitle));

  function updateCardImages(card) {
    for (const image of card.querySelectorAll('[data-card-image-version]')) {
      image.hidden = image.dataset.cardImageVersion !== card.dataset.effectVersion
        || Boolean(image.dataset.cardVariant && image.dataset.cardVariant !== card.dataset.cardVariant);
    }
  }
  document.addEventListener('click', event => {
    const arrow = event.target.closest('[data-card-variant-step]');
    if (!arrow) return;
    const card = arrow.closest('[data-catalog-layout]');
    const art = card?.querySelector('[data-card-variants]');
    if (!art) return;
    const variants = JSON.parse(art.dataset.cardVariants);
    const current = variants.findIndex(variant => variant.slug === card.dataset.cardVariant);
    const index = (current + Number(arrow.dataset.cardVariantStep) + variants.length) % variants.length;
    const variant = variants[index];
    card.dataset.cardVariant = variant.slug;
    updateCardImages(card);
    for (const source of card.querySelectorAll('.card-name-link, .detail-untapped-link, .downloaded-card-source')) {
      if(source.matches('button'))source.dataset.sourceUrl=variant.source;
      else source.href = variant.source;
      source.title = card.dataset.cardNameEn + ' (' + variant.label + ') · ' + (source.matches('.detail-name-zh') ? '放大卡片' : 'Untapped.gg');
    }
    const status = card.querySelector('[data-card-variant-status]');
    if (status) status.textContent = (index + 1) + ' / ' + variants.length + ' · ' + variant.label;
  });

  function setCardUpgraded(card, upgraded) {
    const version = upgraded ? 'upgraded' : 'base';
    for (const button of card.querySelectorAll('[data-card-version]')) {
      setUpgradeButtonState(button, upgraded);
    }
    card.dataset.effectVersion = version;
    const name=card.querySelector('.downloaded-card-primary-name');
    if(name){
      name.dataset.baseName ??= name.textContent;
      name.textContent=name.dataset.baseName;
    }
    updateCardImages(card);
    for (const panel of card.querySelectorAll('.detail-effect-panel')) {
      panel.hidden = panel.getAttribute('aria-label').toLowerCase() !== version;
    }
    for (const cost of card.querySelectorAll('[data-cost-version]')) {
      cost.hidden = cost.dataset.costVersion !== version;
    }
  }
  const upgradeableCards = [...document.querySelectorAll('[data-catalog-layout]')]
    .filter(card=>card.querySelector('[data-card-image-version="upgraded"]'));
  let allCardsUpgraded = false;
  function setAllCardsUpgraded(upgraded) {
    allCardsUpgraded=upgraded;
    for(const button of document.querySelectorAll('[data-all-card-upgrades]'))button.setAttribute('aria-pressed',String(upgraded));
    for(const card of upgradeableCards)setCardUpgraded(card,upgraded);
  }
  document.addEventListener('click', event => {
    const link=event.target.closest('[data-all-card-upgrades]');
    if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    event.preventDefault();
    if(event.detail>1)return;
    setAllCardsUpgraded(!allCardsUpgraded);
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-effect-search]');
    const search = document.getElementById('search');
    if (!button || !search) return;
    search.value = button.dataset.effectSearch;
    search.dispatchEvent(new Event('input', {bubbles:true}));
    search.focus({preventScroll:true});
    search.scrollIntoView({block:'center',behavior:'instant'});
  });

  const dialog = document.getElementById('card-effect-dialog');
  const tooltipData = document.getElementById('card-effect-tooltips-data');
  if (dialog && tooltipData) {
    const entries = JSON.parse(tooltipData.textContent);
    let trigger, pendingOpen;
    function openExplanation(button, entry) {
      if (!button.isConnected || !button.getClientRects().length) return;
      trigger = button;
      const title = document.getElementById('card-effect-dialog-title');
      title.replaceChildren();
      if (entry.icon) {
        const icon = document.createElement('img');
        icon.src = entry.icon; icon.alt = ''; icon.width = 24; icon.height = 24;
        title.append(icon);
      }
      title.append(document.createTextNode(entry.title));
      document.getElementById('card-effect-dialog-content').innerHTML = entry.html;
      if (!dialog.open) dialog.showModal();
    }
    document.addEventListener('click', event => {
      const button = event.target.closest('[data-effect-tooltip]');
      const entry = button && entries[button.dataset.effectTooltip];
      if (!entry) return;
      clearTimeout(pendingOpen);
      if (event.detail === 0) openExplanation(button, entry);
      else if (event.detail === 1) pendingOpen = setTimeout(() => openExplanation(button, entry), 400);
    });
    document.addEventListener('dblclick', event => {
      const button = event.target.closest('.detail-effect-panel [data-effect-tooltip]');
      const search = document.getElementById('search');
      if (!button || !search) return;
      clearTimeout(pendingOpen);
      if (dialog.open) dialog.close();
      search.value = button.textContent.replace(/\s+/g, ' ').trim();
      search.dispatchEvent(new Event('input', {bubbles:true}));
      search.focus({preventScroll:true});
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') clearTimeout(pendingOpen);
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (trigger?.isConnected) trigger.focus({preventScroll:true});
    });
  }
})();
