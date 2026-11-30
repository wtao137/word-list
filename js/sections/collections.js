// Vocabulary Collections & Study Paths section

export function createCollectionsSection({
  words,
  $,
  fmt,
  escapeHTML,
  COLLECTION_CATEGORY,
  COLLECTION_DEFS,
  COLLECTION_PREVIOUS,
  collectionById,
  groupCount,
  getOnlyNew,
  setOnlyNew,
  getActiveCollectionId,
  setActiveCollectionId,
  getSection,
  renderLibrary,
  navigate,
  confirmStudyRestart,
  onStartCollectionPractice
}) {
  let collectionRenderedMode;

  function updateCollectionMode() {
    const onlyNew = getOnlyNew();
    document.querySelectorAll('[data-collection-mode]').forEach(b => {
      const on = (b.dataset.collectionMode === 'new') === onlyNew;
      b.classList.toggle('selected', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const activeId = getActiveCollectionId();
    const g = collectionById.get(activeId);
    const prev = COLLECTION_PREVIOUS[activeId];
    if (g) {
      $('collection-current-meta').textContent =
        fmt(groupCount(activeId)) +
        (onlyNew && prev
          ? ' 个新增词条 · 不含 ' + collectionById.get(prev).title
          : ' 个词条 · 可与其他词组重叠');
    }
  }

  function setCollectionMode(value) {
    setOnlyNew(value);
    try {
      localStorage.setItem('lexicon-collection-only-new', String(value));
    } catch (_) {}
    updateCollectionMode();
    const sec = getSection();
    if (sec === 'collections') renderCollections();
    if (!['study', 'insights', 'analysis', 'collections'].includes(sec)) renderLibrary();
  }

  function collectionTile(g) {
    const size = groupCount(g.id);
    const c = g.category;
    const onlyNew = getOnlyNew();
    return (
      `<article class="collection-tile" data-kind="${c}" data-open-collection="${g.id}" tabindex="0" aria-label="打开 ${escapeHTML(g.title)} 词汇组">` +
      `<div class="collection-tile-head"><span class="collection-tier">阶段 ${String(g.tier).padStart(2, '0')}</span>` +
      `<span class="collection-count">${fmt(size)} 词${onlyNew && COLLECTION_PREVIOUS[g.id] ? ' · 新增' : ''}</span></div>` +
      `<h4>${escapeHTML(g.title)}</h4>` +
      `<span class="collection-sub">${escapeHTML(g.subtitle)}</span>` +
      `<p>${escapeHTML(g.short)}</p>` +
      `<div class="collection-tile-bottom">` +
      `<button type="button" data-open-collection="${g.id}" aria-label="浏览${escapeHTML(g.title)}">浏览词汇 <span aria-hidden="true">→</span></button>` +
      `<button type="button" class="collection-quick" data-study-collection="${g.id}" title="从本组开始复习" aria-label="练习${escapeHTML(g.title)}">开始练习</button>` +
      `</div></article>`
    );
  }

  function renderCollections() {
    updateCollectionMode();
    $('collection-total').textContent = fmt(words.length);
    const onlyNew = getOnlyNew();
    if (collectionRenderedMode === onlyNew) return;
    $('collection-catalog').innerHTML = COLLECTION_CATEGORY.map(
      c =>
        `<section class="collection-category">` +
        `<div class="collection-section-heading"><div><h3>${c.title}</h3><p>${c.subtitle}</p></div>` +
        `<span class="collection-category-count">${COLLECTION_DEFS.filter(g => g.category === c.id).length} 组</span></div>` +
        `<div class="collection-grid">${COLLECTION_DEFS.filter(g => g.category === c.id).map(collectionTile).join('')}</div>` +
        `</section>`
    ).join('');
    collectionRenderedMode = onlyNew;
  }

  function openCollection(id) {
    const g = collectionById.get(id);
    if (!g) return;
    setActiveCollectionId(id, true);
    $('group-filter').value = id;
    ['origin', 'difficulty', 'frequency', 'verbal', 'pos', 'state'].forEach(k => ($(k).value = 'all'));
    $('sort').value = 'recommended';
    $('search').value = '';
    navigate('group-words');
  }

  function startCollectionPractice(id) {
    if (!collectionById.has(id) || !confirmStudyRestart()) return;
    onStartCollectionPractice(id);
    navigate('study', false, '', true);
  }

  return {
    updateCollectionMode,
    setCollectionMode,
    renderCollections,
    openCollection,
    startCollectionPractice
  };
}
