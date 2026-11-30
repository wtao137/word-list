// Search clarity chips, curated bilingual toggle, clear buttons, and concise word-note copy

export function installSearchClarity({
  $,
  getSection,
  clearActiveCollection,
  navigate,
  resetFilters
}) {
  const config = {
    main: {
      q: 'search',
      sel: ['group-filter', 'origin', 'difficulty', 'frequency', 'verbal', 'dialect-filter', 'pos', 'state', 'study-focus', 'sort'],
      check: ['only-bilingual']
    },
    dialect: { q: 'dialect-search', button: '[data-dialect-type].selected', label: '英美差异类型' },
    root: { q: 'root-search', sel: ['root-type', 'root-language'] },
    'root-members': { q: 'root-member-search' },
    atlas: { q: 'atlas-search', check: ['atlas-show-candidates'] },
    semantic: { q: 'semantic-search', sel: ['semantic-category', 'semantic-type'] },
    contrast: { q: 'contrast-search' },
    prep: { q: 'prep-search', button: '[data-pcat].selected', label: '介词类别' },
    'prep-contrast': { q: 'prep-contrast-search' },
    'prep-collocation': { q: 'prep-collocation-search', button: '[data-pcoll].selected', label: '搭配类别' },
    learner: { q: 'learner-search', sel: ['learner-category', 'learner-core-verb', 'learner-intent', 'learner-task-state'] }
  };

  const esc = text =>
    String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const selected = el => el.selectedOptions?.[0]?.textContent?.trim() || el.value;
  const sectionText = {
    main: '词汇',
    dialect: '英美差异',
    root: '词根',
    'root-members': '词族成员',
    atlas: '语义领域',
    semantic: '语义关系',
    contrast: '词义辨析',
    prep: '介词',
    'prep-contrast': '介词辨析',
    'prep-collocation': '固定搭配',
    learner: '学习内容'
  };

  function collect(key) {
    const c = config[key];
    const out = [];
    const q = $(c.q);
    if (q?.value.trim()) out.push({ kind: 'input', id: c.q, label: '关键词', value: q.value.trim() });
    (c.sel || []).forEach(id => {
      const el = $(id);
      if (el && el.value !== 'all' && !(id === 'sort' && el.value === 'recommended')) {
        out.push({
          kind: 'select',
          id,
          label:
            el.closest('.field')?.querySelector('label')?.textContent.trim() ||
            el.getAttribute('aria-label') ||
            ({
              sort: '排序方式',
              'root-type': '构词类型',
              'root-language': '来源',
              'semantic-category': '语义主题',
              'semantic-type': '关系类型',
              'learner-category': '学习内容类型'
            }[id] || '筛选'),
          value: selected(el)
        });
      }
    });
    (c.check || []).forEach(id => {
      const el = $(id);
      if (el?.checked) {
        out.push({
          kind: 'check',
          id,
          label: id === 'only-bilingual' ? '词条范围' : '扩展选项',
          value: id === 'only-bilingual' ? '英中精释' : el.closest('label')?.textContent?.trim() || '已启用'
        });
      }
    });
    if (c.button) {
      const el = document.querySelector(c.button);
      if (el) {
        const v = el.dataset.dialectType || el.dataset.pcat || el.dataset.pcoll;
        if (v !== 'all' && v !== '全部' && v !== 'quiz') {
          out.push({ kind: 'button', id: key, label: c.label, value: el.textContent.trim() });
        }
      }
    }
    return out;
  }

  const lastSummary = new Map();
  const narrowSearchLayout = window.matchMedia('(max-width: 767px)');

  function update() {
    const metrics = $('library-metrics');
    if (metrics) metrics.classList.toggle('hidden', narrowSearchLayout.matches && !!$('search')?.value.trim());
    Object.keys(config).forEach(key => {
      const summary = $('lex-search-summary-' + key);
      if (!summary) return;
      const chips = collect(key);
      const active = chips.length > 0;
      const container = summary.closest('.lex-query-tools');
      const signature = JSON.stringify(chips);
      if (lastSummary.get(key) === signature) return;
      lastSummary.set(key, signature);
      summary.dataset.active = String(active);
      if (container) container.dataset.active = String(active);
      const counter = $('lex-count-' + key);
      if (counter) {
        counter.textContent = active ? `已应用 ${chips.length} 项条件` : '未设置条件';
        counter.classList.toggle('active', active);
        counter.setAttribute('role', 'status');
        counter.setAttribute('aria-label', counter.textContent);
      }
      const inp = $(config[key].q);
      if (inp) inp.dataset.searchActive = String(!!inp.value.trim());
      if (!active) {
        summary.innerHTML = '';
        summary.hidden = true;
        return;
      }
      summary.hidden = false;
      summary.innerHTML =
        '<span class="lex-query-chips">' +
        chips
          .map(
            (f, i) =>
              `<button type="button" class="lex-query-chip" data-lex-scope="${key}" data-lex-chip="${i}" data-lex-condition="${esc(f.id)}" title="撤销 ${esc(f.label)}：${esc(f.value)}" aria-label="撤销 ${esc(f.label)}：${esc(f.value)}"><span class="lex-query-chip-label">${esc(f.label)}：${esc(f.value)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>`
          )
          .join('') +
        '</span>' +
        `<button type="button" class="lex-query-clear" data-lex-scope="${key}" data-lex-clear-all="1">清除全部</button>`;
    });
  }

  function clearOne(key, item) {
    if (!item) return;
    if (key === 'main' && item.kind === 'select' && item.id === 'group-filter' && getSection() === 'group-words') {
      clearActiveCollection();
      $(item.id).value = 'all';
      navigate('all');
      return;
    }
    if (item.kind === 'button') {
      const all =
        key === 'dialect'
          ? document.querySelector('[data-dialect-type="all"]')
          : key === 'prep'
            ? document.querySelector('[data-pcat="全部"]')
            : document.querySelector('[data-pcoll="全部"]');
      if (all) all.click();
      return;
    }
    const el = $(item.id);
    if (!el) return;
    if (item.kind === 'input') {
      el.value = '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (item.kind === 'check') {
      el.checked = false;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      el.value = item.id === 'sort' ? 'recommended' : 'all';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  document.addEventListener('click', e => {
    const target = e.target.closest('[data-lex-scope]');
    if (!target) return;
    const key = target.dataset.lexScope;
    const entries = collect(key);
    const keyboard = e.detail === 0 && document.activeElement === target;
    const previousIndex = Number(target.dataset.lexChip) || 0;
    const clearAll = target.dataset.lexClearAll === '1';
    if (clearAll) {
      if (key === 'main') resetFilters();
      else entries.forEach(f => clearOne(key, f));
    } else {
      clearOne(key, entries.find(f => f.id === target.dataset.lexCondition));
    }
    requestAnimationFrame(() => {
      update();
      if (keyboard && (document.activeElement === document.body || document.activeElement === target)) {
        const chips = [...$('lex-search-summary-' + key).querySelectorAll('[data-lex-chip]')];
        (clearAll ? $(config[key].q) : chips[Math.min(previousIndex, chips.length - 1)] || $(config[key].q))?.focus({
          preventScroll: true
        });
      }
    });
  });

  let raf = 0;
  function schedule() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      update();
    });
  }

  document.addEventListener('input', schedule, true);
  document.addEventListener('change', schedule, true);
  document.addEventListener('click', schedule, true);

  document.addEventListener(
    'keydown',
    e => {
      if (e.key !== 'Escape' || e.isComposing) return;
      const inp = e.target;
      if (inp.matches?.('input[type="search"]') && inp.value.trim()) {
        inp.value = '';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );

  document.addEventListener(
    'keydown',
    e => {
      if (
        e.key !== '/' ||
        e.isComposing ||
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target.closest('input,select,textarea,[contenteditable], [role=combobox]')
      ) {
        return;
      }
      const input = [...document.querySelectorAll('input[type="search"]')].find(x => {
        const r = x.getBoundingClientRect();
        return r.width > 80 && r.height > 20 && !x.closest('.hidden');
      });
      if (input) {
        e.preventDefault();
        e.stopImmediatePropagation();
        input.focus();
      }
    },
    true
  );

  narrowSearchLayout.addEventListener('change', schedule);
  update();
  window.lexSearchClarity = { update, collect };
}

export function installCuratedFilter({ getOnlyCurated, setOnlyCurated, curatedCount, onChange }) {
  const input = document.getElementById('only-bilingual');
  const wrap = document.getElementById('lex-curated-label');
  const countEl = document.getElementById('lex-curated-count');
  if (countEl && typeof curatedCount === 'number') {
    countEl.textContent = new Intl.NumberFormat('en-US').format(curatedCount);
  }
  if (!input || !wrap) return;
  input.checked = !!getOnlyCurated();
  function paint() {
    wrap.classList.toggle('is-active', input.checked);
    wrap.setAttribute(
      'title',
      input.checked ? '正在仅显示英中精释词条；再次点击恢复全部词条' : '只看有中英逐义对应简明解释的词条'
    );
  }
  paint();
  input.addEventListener('change', () => {
    setOnlyCurated(input.checked);
    try {
      localStorage.setItem('lexicon-v39-curated-only', input.checked ? '1' : '0');
    } catch (_) {}
    paint();
    onChange();
  });
  const clear = document.getElementById('clear-filters');
  clear?.addEventListener('click', () => {
    input.checked = false;
    paint();
  });
}

export function installSearchClear() {
  const controls = [];
  for (const input of document.querySelectorAll('.lex-search-field input[type="search"]')) {
    const shell = input.closest('.lex-search-field');
    if (!shell) continue;
    let button = shell.querySelector('.lex45-query-clear');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'lex45-query-clear';
      button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>';
      button.setAttribute('aria-label', '清除搜索词');
      button.title = '清除关键词（保留筛选条件）';
      shell.append(button);
      button.addEventListener('click', e => {
        e.preventDefault();
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus({ preventScroll: true });
      });
    }
    const sync = () => {
      button.hidden = !input.value;
      button.setAttribute('aria-hidden', String(!input.value));
    };
    controls.push(sync);
    input.addEventListener('input', sync);
    sync();
  }
  const syncAll = () => controls.forEach(f => f());
  document.addEventListener('click', () => queueMicrotask(syncAll));
  document.addEventListener('change', () => queueMicrotask(syncAll));
}

export function installQueryUtilities() {
  const input = document.getElementById('search');
  const clear = document.getElementById('lex45-query-clear');
  const start = document.getElementById('lex45-start');
  if (input && clear) {
    const sync = () => {
      const active = !!input.value;
      clear.hidden = !active;
      clear.setAttribute('aria-hidden', String(!active));
    };
    input.addEventListener('input', sync);
    clear.addEventListener('click', () => {
      if (!input.value) return;
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus({ preventScroll: true });
    });
    start?.addEventListener('click', () => {
      if (document.getElementById('library')?.classList.contains('hidden')) {
        document.querySelector('#nav [data-section=all]')?.click();
      }
      input.scrollIntoView({
        block: 'center',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      });
      input.focus({ preventScroll: true });
    });
    sync();
  }

  const list = document.getElementById('entries');
  if (list) {
    list.addEventListener('click', async event => {
      const btn = event.target.closest('[data-copy-meaning]');
      if (!btn) return;
      event.preventDefault();
      event.stopPropagation();
      const panel = btn.closest('.lex-meaning-pair');
      if (!panel) return;
      const entry = btn.closest('[data-entry-word]');
      const title = entry?.dataset.entryWord || btn.dataset.copyMeaning || '';
      const english = panel.querySelector('.lex-meaning-en')?.textContent.trim() || '';
      const chinese = panel.querySelector('.lex-meaning-zh p')?.textContent.trim() || '';
      const text = [title, english, chinese].filter(Boolean).join('\n');
      if (!text) return;
      let copied = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch (_) {}
      }
      if (!copied) {
        const focus = document.activeElement;
        const selection = window.getSelection();
        const ranges = selection
          ? Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i).cloneRange())
          : [];
        const temp = document.createElement('textarea');
        temp.value = text;
        temp.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.append(temp);
        temp.select();
        try {
          copied = !!document.execCommand('copy');
        } catch (_) {
        } finally {
          temp.remove();
          if (focus?.isConnected) focus.focus({ preventScroll: true });
          if (selection && ranges.length) {
            selection.removeAllRanges();
            for (const range of ranges) selection.addRange(range);
          }
        }
      }
      const label = btn.querySelector('span');
      if (label) {
        label.textContent = copied ? '已复制' : '复制失败';
        setTimeout(() => {
          if (label.isConnected) label.textContent = '复制释义';
        }, 1750);
      }
      const announce = document.getElementById('lex46-copy-status');
      if (announce) {
        announce.textContent = copied
          ? '已复制 ' + title + ' 的简明释义'
          : '当前浏览器不允许自动复制，请选择文字手动复制';
      }
    });
  }
}
