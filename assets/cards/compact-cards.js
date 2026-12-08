(() => {
  const desktop = matchMedia('(min-width: 1441px), (width > 1024px) and (hover: hover) and (pointer: fine)');
  const imageDialog = document.getElementById('card-image-dialog');
  const preview = imageDialog?.querySelector('img');
  const previewTitle = imageDialog?.querySelector('.card-image-title');
  // Match the review container to the full card image, including transparent margins.
  if (preview) new ResizeObserver(([entry]) => {
    if (entry.contentRect.height > 0) {
      imageDialog.style.setProperty('--preview-frame-offset', '0px');
      imageDialog.style.setProperty('--preview-frame-height', entry.contentRect.height + 'px');
    }
  }).observe(preview);
  const upgradedPreview = imageDialog?.querySelector('#card-image-preview-upgraded');
  const upgradedPanel = imageDialog?.querySelector('#card-image-upgraded-panel');
  const previewRandom = imageDialog?.querySelector('#card-image-random');

  const globalUpgrade = document.getElementById('card-upgrades-toggle');
  const previewRatings = imageDialog?.querySelector('#card-image-ratings');
  const ratingsData = JSON.parse(document.getElementById('card-preview-ratings-data')?.textContent || '{}');

  let activePreviewAuthor = 'Jorbs';
  function fitPreviewAuthorTabs() {
    const tabs=[...previewRatings.querySelectorAll('[role=tab]')];
    if (!tabs.length || !tabs[0].clientWidth) return;
    for (const tab of tabs) tab.style.removeProperty('font-size');
    let size=parseFloat(getComputedStyle(tabs[0]).fontSize);
    while (size > 14 && tabs.some(tab=>{
      const style=getComputedStyle(tab);
      const rect=tab.getBoundingClientRect();
      const scale=rect.width/parseFloat(style.width);
      const edge=rect.right-(parseFloat(style.paddingRight)+parseFloat(style.borderRightWidth))*scale;
      return tab.scrollWidth>tab.clientWidth+1 || tab.querySelector('.preview-tier').getBoundingClientRect().right>edge+.25;
    })) {
      size-=.5;
      for (const tab of tabs) tab.style.fontSize=size+'px';
    }
  }
  let previewRatingsWidth=0;
  if (previewRatings) new ResizeObserver(([entry])=>{
    if (entry.contentRect.width!==previewRatingsWidth) {
      previewRatingsWidth=entry.contentRect.width;
      fitPreviewAuthorTabs();
    }
  }).observe(previewRatings);
  function syncPreviewAuthor() {
    for (const tab of previewRatings.querySelectorAll('[role=tab]')) {
      const active=tab.dataset.author===activePreviewAuthor;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex=active?0:-1;
    }
    for (const panel of previewRatings.querySelectorAll('[role=tabpanel]')) {
      panel.hidden=panel.dataset.author!==activePreviewAuthor;
    }
  }
  function renderPreviewRatings(id) {
    if (!previewRatings) return;
    previewRatings.replaceChildren();
    const tabs=document.createElement('div');
    tabs.className='preview-author-tabs';
    tabs.setAttribute('role','tablist');
    tabs.setAttribute('aria-label','評語作者');
    for (const name of ['Jorbs','Baalorlord']) {
      const tab=document.createElement('button');
      tab.type='button';
      tab.id='preview-author-'+name.toLowerCase();
      tab.dataset.author=name;
      tab.textContent=name;
      tab.setAttribute('role','tab');
      tab.setAttribute('aria-controls','preview-rating-'+name.toLowerCase());
      tab.addEventListener('click',()=>{
        activePreviewAuthor=name;
        syncPreviewAuthor();
      });
      tabs.append(tab);
    }
    tabs.addEventListener('keydown',event=>{
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const buttons=[...tabs.children];
      const index=buttons.findIndex(button=>button.dataset.author===activePreviewAuthor);
      const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
      buttons[next].click();
      buttons[next].focus();
    });
    const header=document.createElement('div');
    header.className='preview-review-header';
    header.append(tabs);
    previewRatings.append(header);
    const ratings=ratingsData[id]||['Jorbs','Baalorlord'].map(author=>({author}));
    for (const rating of ratings) {
      const article=document.createElement('article');
      article.className='card-image-rating';
      article.dataset.author=rating.author;
      article.id='preview-rating-'+rating.author.toLowerCase();
      article.setAttribute('role','tabpanel');
      article.setAttribute('aria-labelledby','preview-author-'+rating.author.toLowerCase());
      const tier=document.createElement('span');
      tier.className='preview-tier';
      tier.dataset.tier=rating.tier||'unranked';
      tier.textContent=rating.tier&&rating.tier!=='—'?rating.tier+'-Tier':'未提供評價';

      const authorTab=[...tabs.children].find(tab=>tab.dataset.author===rating.author);
      authorTab?.append(tier);
      const comment=document.createElement('p');
      comment.className='preview-review-original';
      comment.lang=rating.comment?'en':'zh-Hant';
      comment.textContent=rating.comment||(rating.tier?'此卡尚未提供說明。':'此卡尚未列入此作者的 Tier 清單。');
      article.append(comment);
      if (rating.comment && rating.translation) {
        const translation=document.createElement('p');
        translation.className='preview-review-translation';
        translation.lang='zh-Hant';

        translation.textContent=rating.translation;
        translation.id='preview-translation-'+rating.author.toLowerCase();
        article.append(translation);
      }
      previewRatings.append(article);
    }
    syncPreviewAuthor();
    requestAnimationFrame(fitPreviewAuthorTabs);

  }
  let previewCard, previewImage;
  let allCardsUpgraded = false;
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
    if (previewRandom) previewRandom.disabled = !hasChoices;
    const {width, height} = image.getBoundingClientRect();
    preview.style.setProperty('--preview-aspect', image.naturalWidth / image.naturalHeight || width / height);
    preview.alt = image.alt;
    preview.src = image.currentSrc || image.src;
    const nameSource = previewCard || image.closest('.card-detail,.related-card-detail');
    previewTitle.textContent = nameSource?.querySelector('.downloaded-card-primary-name')?.textContent.trim() || nameSource?.querySelector('.detail-name-zh')?.textContent.trim() || image.alt.split(' — ')[0];

    const hasNavigation = galleryImages().length > 1;
    imageDialog.classList.toggle('has-navigation', hasNavigation);
    for (const arrow of previewArrows) arrow.hidden = !hasNavigation;
  }
  const cardImages = imageDialog ? document.querySelectorAll('.downloaded-card-image, .related-card-details .detail-art > img') : [];

  function update() {
    document.body.classList.toggle('cards-desktop', desktop.matches);
    for (const image of cardImages) {
      if (desktop.matches) {
        image.tabIndex = 0;
        image.setAttribute('role', 'button');
        image.setAttribute('aria-haspopup', 'dialog');
      } else {
        image.removeAttribute('tabindex');
        image.removeAttribute('role');
        image.removeAttribute('aria-haspopup');
      }
    }
    if (!desktop.matches && imageDialog?.open) imageDialog.close();
  }

  desktop.addEventListener('change', update);
  update();

  const imageTrigger = 'img[aria-haspopup="dialog"]';
  document.addEventListener('click', event => {
    const image = event.target.closest(imageTrigger);
    if (!image) return;
    const {width, height} = image.getBoundingClientRect();
    if (!height) return;
    previewImage = image;
    previewCard = image.closest('[data-catalog-layout]');
    syncImagePreview();
    imageDialog.showModal();
  });

  previewRandom?.addEventListener('click', () => {
    const row = window.randomizeCardSearch?.(imageDialog.dataset.cardId);
    const image = row?.querySelector('.downloaded-card-image:not([hidden])');
    if (!image) return;
    previewImage = image;
    previewCard = image.closest('[data-catalog-layout]');
    syncImagePreview();
  });
  globalUpgrade?.addEventListener('click', () => setAllCardsUpgraded(!allCardsUpgraded));
  for (const arrow of previewArrows) arrow.addEventListener('click', () => navigatePreview(Number(arrow.dataset.cardImageStep)));
  imageDialog?.addEventListener('close', () => {
    delete imageDialog.dataset.cardId;
    previewCard = null;
    window.filter?.();
    previewImage = null;
  });
  document.addEventListener('keydown', event => {
    if (imageDialog?.open && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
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
    for (const source of card.querySelectorAll('.card-name-link, .detail-untapped-link')) {
      source.href = variant.source;
      source.title = card.dataset.cardNameEn + ' (' + variant.label + ') · Untapped.gg';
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
    updateCardImages(card);
    for (const panel of card.querySelectorAll('.detail-effect-panel')) {
      panel.hidden = panel.getAttribute('aria-label').toLowerCase() !== version;
    }
    for (const cost of card.querySelectorAll('[data-cost-version]')) {
      cost.hidden = cost.dataset.costVersion !== version;
    }
  }
  function setAllCardsUpgraded(upgraded) {
    allCardsUpgraded = upgraded;
    if (globalUpgrade) setUpgradeButtonState(globalUpgrade, upgraded);
    for (const card of document.querySelectorAll('[data-catalog-layout]')) {
      if (card.querySelector('[data-card-image-version=upgraded]')) setCardUpgraded(card, upgraded);
    }
    syncImagePreview();
  }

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
