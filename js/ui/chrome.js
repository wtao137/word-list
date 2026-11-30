// Chrome UI helpers: mobile navigation drawer, filter badge status, back-to-top, and Ctrl+K Quick-Jump palette

const SECTION_META = [
  { id: 'all', title: '词汇探索', sub: 'Vocabulary · 20,851 words', keywords: 'vocabulary all explore dictionary 查词 词典' },
  { id: 'collections', title: '词汇组与层级', sub: 'Collections · 分级词表与主题组', keywords: 'collections levels cefr 词组 分级' },
  { id: 'roots', title: '词根与词缀', sub: 'Word roots · 构词家族与词源', keywords: 'roots prefix suffix morphology 词根 前缀 后缀 构词' },
  { id: 'semantics', title: '语义分类', sub: 'Meaning networks · 主题与易混词辨析', keywords: 'semantics atlas meaning contrasts 语义 辨析' },
  { id: 'dialect', title: '英美差异', sub: 'British & American English · 拼写与用法', keywords: 'dialect uk us british american 英美 拼写' },
  { id: 'prepositions', title: '介词与搭配', sub: 'Prepositions & usage · 空间时间与搭配', keywords: 'prepositions collocations 介词 搭配' },
  { id: 'learner', title: '英语活用', sub: 'English in context · 句型、语块与精练', keywords: 'learner grammar chunks precision 活用 句型 语块' },
  { id: 'core', title: '托福精选', sub: 'TOEFL essentials · 232 核心学术词', keywords: 'toefl core 托福 学术' },
  { id: 'va', title: 'Verbal Advantage', sub: 'Level 1–10 · 500 进阶词汇精讲', keywords: 'verbal advantage va 进阶 500' },
  { id: 'saved', title: '我的收藏', sub: 'Bookmarks · 个人重点词表', keywords: 'saved bookmarks starred 收藏' },
  { id: 'review', title: '学习中心', sub: 'Learning center · 今日任务与进度', keywords: 'review center tasks due 学习中心 到期 复习' },
  { id: 'reading', title: '渐进阅读', sub: 'Progressive reading · 语境文章与回练', keywords: 'reading lessons 渐进 阅读 文章' },
  { id: 'senses', title: '多义词学习', sub: 'Sense practice · 区分具体义项', keywords: 'senses polysemy 多义词 义项' },
  { id: 'study', title: '记忆练习', sub: 'Practice · 闪卡主动回忆', keywords: 'study practice flashcards 记忆 闪卡 练习' },
  { id: 'analysis', title: '词汇分析', sub: 'Vocabulary analytics · 难度与词频统计', keywords: 'analytics charts heatmap 统计 分析 热力图' },
  { id: 'insights', title: '学习报告', sub: 'Learning report · 分布、导出与备份', keywords: 'insights report export backup 报告 导出 备份' }
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function initMobileDrawer() {
  const trigger = document.getElementById('lex-mobile-menu-trigger');
  const close = document.getElementById('lex-mobile-menu-close');
  const drawer = document.querySelector('.sidebar');
  const backdrop = document.getElementById('lex-mobile-menu-backdrop');
  const nav = document.getElementById('nav');
  const skip = document.querySelector('.lex-skip-link');
  if (!trigger || !close || !drawer || !backdrop || !nav) return;

  const mobile = window.matchMedia('(max-width:1024px)');
  let lastFocus = null;

  function isOpen() {
    return document.body.classList.contains('lex-mobile-menu-open');
  }

  function sync() {
    const open = isOpen();
    const mob = mobile.matches;
    trigger.setAttribute('aria-expanded', String(open && mob));
    trigger.setAttribute('aria-label', open ? '关闭页面导航菜单' : '打开页面导航菜单');
    drawer.setAttribute('aria-hidden', String(mob && !open));
    drawer.toggleAttribute('inert', mob && !open);
    document.querySelector('main.content')?.toggleAttribute('inert', mob && open);
    skip?.toggleAttribute('inert', mob && open);
    if (mob && open) {
      drawer.setAttribute('role', 'dialog');
      drawer.setAttribute('aria-modal', 'true');
    } else {
      drawer.removeAttribute('role');
      drawer.removeAttribute('aria-modal');
    }
    if (!mob) {
      document.body.classList.remove('lex-mobile-menu-open');
      drawer.removeAttribute('aria-hidden');
      drawer.removeAttribute('inert');
    }
  }

  function openMenu() {
    if (!mobile.matches || isOpen()) return;
    lastFocus = document.activeElement;
    document.body.classList.add('lex-mobile-menu-open');
    sync();
    const active = nav.querySelector('button.active') || nav.querySelector('button');
    void getComputedStyle(drawer).visibility;
    (active || close).focus({ preventScroll: true });
    if (!drawer.contains(document.activeElement)) {
      requestAnimationFrame(() => {
        if (isOpen()) (active || close).focus({ preventScroll: true });
      });
    }
    window.setTimeout(() => {
      if (isOpen() && !drawer.contains(document.activeElement)) {
        (active || close).focus({ preventScroll: true });
      }
    }, 160);
    active?.scrollIntoView({ block: 'nearest' });
  }

  function closeMenu(restore = true) {
    if (!isOpen()) return;
    document.body.classList.remove('lex-mobile-menu-open');
    sync();
    if (restore) (lastFocus && lastFocus.isConnected ? lastFocus : trigger).focus({ preventScroll: true });
  }

  trigger.addEventListener('click', () => (isOpen() ? closeMenu() : openMenu()));
  close.addEventListener('click', () => closeMenu());
  backdrop.addEventListener('click', () => closeMenu());
  nav.addEventListener('click', event => {
    if (!isOpen() || !event.target.closest('button[data-section]')) return;
    closeMenu(false);
    document.getElementById('title')?.focus({ preventScroll: true });
  });

  document.addEventListener('keydown', event => {
    if (!isOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (event.key === 'Tab') {
      const focusables = Array.from(drawer.querySelectorAll('button:not(:disabled),a[href]')).filter(
        el => el.getClientRects().length
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!drawer.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  const mediaChanged = () => {
    const focused = document.activeElement;
    const wasInDrawer = drawer.contains(focused);
    if (!mobile.matches) closeMenu(false);
    sync();
    if (mobile.matches && wasInDrawer && !isOpen()) {
      trigger.focus({ preventScroll: true });
    } else if (!mobile.matches && (focused === close || focused === trigger)) {
      (nav.querySelector('button.active') || nav.querySelector('button'))?.focus({ preventScroll: true });
    }
  };

  skip?.addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('lex-main')?.focus();
  });

  if (mobile.addEventListener) mobile.addEventListener('change', mediaChanged);
  else mobile.addListener(mediaChanged);
  sync();
}

function initAdvancedFilterBadge() {
  const area = document.getElementById('lex-filter-additional');
  const badge = document.getElementById('lex-filter-more-count');
  const details = document.getElementById('lex-filter-more');
  if (!area || !badge || !details) return;

  function update() {
    const selects = [...area.querySelectorAll('select')];
    const active = selects.filter(s => s.value !== 'all' && s.value !== '' && s.value !== 'recommended');
    badge.textContent = active.length ? `已启用 ${active.length} 项` : `${selects.length} 个可选条件`;
    badge.dataset.active = String(active.length > 0);
    details.dataset.active = String(active.length > 0);
    details.querySelector('summary')?.setAttribute(
      'aria-label',
      active.length ? `更多筛选，已启用 ${active.length} 项` : '展开更多筛选条件'
    );
  }

  area.addEventListener('change', update);
  area.addEventListener('click', () => queueMicrotask(update));
  document.getElementById('filters')?.addEventListener('change', () => queueMicrotask(update));
  update();
}

function initBackToTop() {
  const button = document.getElementById('lex43-backtop');
  if (!button) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  const sync = () => {
    frame = 0;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const show = y > 520;
    button.classList.toggle('is-visible', show);
    button.tabIndex = show ? 0 : -1;
    button.setAttribute('aria-hidden', String(!show));
  };

  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(sync);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  button.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
  });
  sync();
}

function initQuickJump({ getWords, getCuratedPair, onJumpWord, onJumpSection }) {
  const trigger = document.getElementById('lex-quick-jump-btn');
  const kbdHint = document.getElementById('lex-quick-jump-kbd');
  const dialog = document.getElementById('quick-jump-dialog');
  const input = document.getElementById('quick-jump-input');
  const resultsEl = document.getElementById('quick-jump-results');
  const closeBtn = document.getElementById('quick-jump-close');
  if (!trigger || !dialog || !input || !resultsEl) return;

  if (kbdHint && /Mac|iPhone|iPad/i.test(navigator.platform)) {
    kbdHint.textContent = '⌘K';
  }

  let items = [];
  let activeIndex = 0;

  function renderResults(rawQuery) {
    const q = String(rawQuery || '').trim().toLowerCase();
    items = [];

    const matchedSections = q
      ? SECTION_META.filter(
          s =>
            s.title.toLowerCase().includes(q) ||
            s.sub.toLowerCase().includes(q) ||
            s.keywords.toLowerCase().includes(q)
        ).slice(0, 4)
      : SECTION_META.slice(0, 6);

    const words = getWords?.() || [];
    let matchedWords = [];
    if (q) {
      const exact = [];
      const prefix = [];
      const substring = [];
      for (const w of words) {
        const lw = w.word.toLowerCase();
        if (lw === q) {
          exact.push(w);
        } else if (lw.startsWith(q)) {
          if (prefix.length < 18) prefix.push(w);
        } else if (
          lw.includes(q) ||
          (w.zhBrief && w.zhBrief.toLowerCase().includes(q)) ||
          (w.zh && w.zh.toLowerCase().includes(q))
        ) {
          if (substring.length < 14) substring.push(w);
        }
        if (exact.length + prefix.length >= 16) break;
      }
      matchedWords = [...exact, ...prefix, ...substring].slice(0, 10);
    }

    const htmlParts = [];
    if (matchedWords.length) {
      htmlParts.push('<div class="lex-quick-group">词典词条</div>');
      for (const w of matchedWords) {
        const idx = items.length;
        items.push({ kind: 'word', word: w.word });
        const pairZh = getCuratedPair?.(w.word)?.[1];
        const meaning = (pairZh || w.zhBrief || w.zh || w.definition || '').split('\n')[0].slice(0, 68);
        htmlParts.push(
          `<button type="button" class="lex-quick-item" role="option" data-qj-idx="${idx}" aria-selected="${idx === 0}">` +
            `<span class="lex-quick-main"><strong lang="en">${escapeHtml(w.word)}</strong>` +
            `<span class="lex-quick-pos">${escapeHtml(w.pos || '')}</span>` +
            `<small>${escapeHtml(meaning)}</small></span>` +
            `<span class="lex-quick-badge">D${w.level || '-'} · F${w.freqLevel || '-'}</span>` +
          `</button>`
        );
      }
    }

    if (matchedSections.length) {
      htmlParts.push(`<div class="lex-quick-group">${q ? '学习栏目' : '常用学习栏目'}</div>`);
      for (const s of matchedSections) {
        const idx = items.length;
        items.push({ kind: 'section', id: s.id });
        htmlParts.push(
          `<button type="button" class="lex-quick-item" role="option" data-qj-idx="${idx}" aria-selected="${idx === 0}">` +
            `<span class="lex-quick-main"><strong>${escapeHtml(s.title)}</strong><small>${escapeHtml(s.sub)}</small></span>` +
            `<span class="lex-quick-badge">栏目 ↗</span>` +
          `</button>`
        );
      }
    }

    if (!items.length) {
      htmlParts.push('<div class="lex-quick-empty">没有找到匹配的词条或学习栏目。</div>');
    }

    activeIndex = 0;
    resultsEl.innerHTML = htmlParts.join('');
    syncSelection();
  }

  function syncSelection() {
    const opts = resultsEl.querySelectorAll('[data-qj-idx]');
    opts.forEach((el, i) => {
      const on = i === activeIndex;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-selected', String(on));
      if (on) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function commit(idx = activeIndex) {
    const item = items[idx];
    if (!item) return;
    dialog.close();
    if (item.kind === 'word') onJumpWord?.(item.word);
    else if (item.kind === 'section') onJumpSection?.(item.id);
  }

  function openDialog() {
    if (dialog.open) return;
    input.value = '';
    renderResults('');
    if (typeof dialog.showModal === 'function') dialog.showModal();
    input.focus();
  }

  trigger.addEventListener('click', openDialog);
  closeBtn?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });

  input.addEventListener('input', () => renderResults(input.value));
  input.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length) {
        activeIndex = (activeIndex + 1) % items.length;
        syncSelection();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length) {
        activeIndex = (activeIndex - 1 + items.length) % items.length;
        syncSelection();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      commit(activeIndex);
    }
  });

  resultsEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-qj-idx]');
    if (!btn) return;
    commit(Number(btn.dataset.qjIdx));
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else openDialog();
    }
  });
}

export function initChrome(options = {}) {
  initMobileDrawer();
  initAdvancedFilterBadge();
  initBackToTop();
  initQuickJump(options);
}
