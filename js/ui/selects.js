/* Accessible, theme-consistent custom dropdowns, preserving native <select> values and change events. */

export function enhanceSelects() {
  const chev = '<svg class="lex-select-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const checkIcon = '<svg class="lex-option-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 9.5 17 19 7.5"/></svg>';
  const records = [];
  let current = null;
  let autoIdSeq = 0;

  function resetCurrent(returnFocus = false) {
    if (!current) return;
    const prev = current;
    current = null;
    prev.trigger.setAttribute('aria-expanded', 'false');
    prev.trigger.removeAttribute('aria-activedescendant');
    prev.trigger.removeAttribute('aria-controls');
    prev.wrapper.classList.remove('open');
    prev.menu.remove();
    if (returnFocus && !prev.trigger.disabled && prev.trigger.getClientRects().length) {
      prev.trigger.focus({ preventScroll: true });
    }
  }

  function updateLabel(record) {
    if (!record.select.isConnected) return;
    record.wrapper.classList.toggle('hidden', record.select.classList.contains('hidden'));
    const opt = record.select.selectedOptions[0];
    record.label.textContent = opt?.textContent?.trim() || '请选择';
    record.trigger.title = record.label.textContent;
    record.trigger.disabled = record.select.matches(':disabled');
    if (current?.record === record) {
      if (record.trigger.disabled || record.wrapper.classList.contains('hidden')) {
        resetCurrent();
      } else if (
        current.nativeOptions[
          current.options.findIndex(item => item.getAttribute('aria-selected') === 'true')
        ]?.value !== record.select.value
      ) {
        resetCurrent(true);
      }
    }
  }

  function placeMenu(record, menu) {
    if (
      !record.trigger.isConnected ||
      !record.trigger.getClientRects().length ||
      getComputedStyle(record.trigger).visibility === 'hidden'
    ) {
      resetCurrent();
      return;
    }
    const rect = record.trigger.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth) {
      resetCurrent();
      return;
    }
    const edge = 10;
    const gap = 5;
    const viewportHeight = window.innerHeight;
    const maxWidth = Math.min(320, window.innerWidth - 2 * edge);
    const width = Math.min(maxWidth, Math.max(rect.width, Math.min(180, maxWidth)));
    menu.style.width = width + 'px';
    menu.style.height = 'auto';
    menu.style.maxHeight = 'none';
    menu.style.overflowY = 'visible';
    const natural = Math.ceil(Math.max(menu.scrollHeight, menu.getBoundingClientRect().height) + 2);
    const below = Math.max(0, viewportHeight - rect.bottom - edge - gap);
    const above = Math.max(0, rect.top - edge - gap);
    const openAbove = (natural <= above && natural > below) || (natural > below && natural > above && above > below);
    const available = Math.max(0, openAbove ? above : below);
    const fits = natural <= available;
    const visible = Math.max(0, Math.min(natural, available));
    menu.style.boxSizing = 'border-box';
    menu.style.height = visible + 'px';
    menu.style.maxHeight = visible + 'px';
    menu.style.overflowY = fits ? 'hidden' : 'auto';
    menu.style.left = Math.max(edge, Math.min(rect.left, window.innerWidth - edge - width)) + 'px';
    menu.style.top = (openAbove ? Math.max(edge, rect.top - gap - visible) : rect.bottom + gap) + 'px';
    menu.dataset.constrained = String(!fits);
    if (fits && menu.scrollHeight > menu.clientHeight + 1) {
      const safe = Math.min(available, Math.ceil(menu.scrollHeight + menu.clientTop + menu.clientBottom + 2));
      menu.style.height = safe + 'px';
      menu.style.maxHeight = safe + 'px';
      if (openAbove) menu.style.top = Math.max(edge, rect.top - gap - safe) + 'px';
    }
  }

  function highlight(index, scroll = true) {
    if (!current) return;
    const { options } = current;
    const count = options.length;
    if (!count) return;
    index = (index + count) % count;
    current.index = index;
    options.forEach((item, i) => {
      const active = i === index;
      item.classList.toggle('highlighted', active);
      item.tabIndex = -1;
    });
    current.trigger.setAttribute('aria-activedescendant', options[index].id);
    if (scroll) options[index].scrollIntoView({ block: 'nearest' });
  }

  function choose(record, option) {
    if (record.select.matches(':disabled') || option.matches(':disabled') || !record.select.contains(option)) {
      resetCurrent(true);
      return;
    }
    record.select.value = option.value;
    updateLabel(record);
    resetCurrent(true);
    record.select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function open(record) {
    if (record.select.matches(':disabled')) return;
    if (current?.record === record) {
      resetCurrent(true);
      return;
    }
    resetCurrent();
    updateLabel(record);
    const menu = document.createElement('div');
    menu.className = 'lex-dropdown-menu';
    menu.setAttribute('role', 'listbox');
    menu.id = 'lex-menu-' + record.uid;
    menu.setAttribute('aria-labelledby', record.trigger.id);
    const options = [];
    const nativeOptions = [];
    for (const child of record.select.children) {
      const groupItems = child.tagName === 'OPTGROUP' ? [...child.children] : [child];
      if (child.tagName === 'OPTGROUP') {
        const heading = document.createElement('div');
        heading.className = 'lex-dropdown-heading';
        heading.textContent = child.label;
        menu.append(heading);
      }
      for (const o of groupItems) {
        if (o.tagName !== 'OPTION' || o.matches(':disabled') || o.hidden || o.closest('optgroup')?.hidden) continue;
        const isSelected = o.value === record.select.value;
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'lex-dropdown-option';
        item.setAttribute('role', 'option');
        item.id = 'lex-option-' + record.uid + '-' + options.length;
        item.setAttribute('aria-selected', String(isSelected));
        const labelSpan = document.createElement('span');
        labelSpan.className = 'lex-option-label';
        labelSpan.textContent = o.textContent.trim();
        item.append(labelSpan);
        if (isSelected) item.insertAdjacentHTML('beforeend', checkIcon);
        item.addEventListener('click', () => choose(record, o));
        menu.append(item);
        options.push(item);
        nativeOptions.push(o);
      }
    }
    if (!options.length) return;
    document.body.append(menu);
    record.trigger.setAttribute('aria-expanded', 'true');
    record.trigger.setAttribute('aria-controls', menu.id);
    record.wrapper.classList.add('open');
    current = { record, menu, options, nativeOptions, index: 0, trigger: record.trigger, wrapper: record.wrapper };
    placeMenu(record, menu);
    if (!current) return;
    const selected = nativeOptions.findIndex(x => x.value === record.select.value);
    highlight(selected < 0 ? 0 : selected);
  }

  function keyboard(e) {
    const rec =
      records.find(r => r.trigger === e.target || r.wrapper.contains(e.target)) ||
      (current?.menu.contains(e.target) ? current.record : null);
    if (!rec || rec.trigger.disabled) return;
    const opened = current?.record === rec;
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) || (opened && ['Home', 'End'].includes(e.key))) {
      e.preventDefault();
    }
    if (e.key === 'Escape') {
      if (opened) {
        resetCurrent(true);
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
    if (e.key === 'Tab') {
      if (opened) resetCurrent();
      return;
    }
    if (!opened) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) open(rec);
      return;
    }
    if (e.key === 'ArrowDown') highlight(current.index + 1);
    if (e.key === 'ArrowUp') highlight(current.index - 1);
    if (e.key === 'Home') highlight(0);
    if (e.key === 'End') highlight(current.options.length - 1);
    if (e.key === 'Enter' || e.key === ' ') {
      const selected = current.options[current.index];
      const o = current.nativeOptions[current.index];
      if (selected && o) choose(rec, o);
    }
    if (e.key.length === 1 && /^\S$/.test(e.key) && e.key !== ' ' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      const idx = current.options.findIndex(
        (o, i) => i > current.index && o.textContent.toLowerCase().startsWith(e.key.toLowerCase())
      );
      const wrap =
        idx < 0 ? current.options.findIndex(o => o.textContent.toLowerCase().startsWith(e.key.toLowerCase())) : idx;
      if (wrap >= 0) highlight(wrap);
    }
  }

  function enhanceOne(select) {
    if (!select || select.tagName !== 'SELECT' || select.closest('.lex-select-wrap')) return;
    const uid = select.id || 'auto-' + (++autoIdSeq);
    const wrapper = document.createElement('span');
    wrapper.className = 'lex-select-wrap';
    select.parentNode.insertBefore(wrapper, select);
    wrapper.append(select);
    select.classList.add('lex-native-select');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'lex-trigger-' + uid;
    btn.className = 'lex-select-trigger';
    btn.setAttribute('role', 'combobox');
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    const parentLabel = wrapper.closest('label');
    const associated = Array.from(select.labels || []).find(l => !l.contains(select));
    btn.setAttribute(
      'aria-label',
      select.getAttribute('aria-label') ||
        associated?.textContent?.trim() ||
        parentLabel?.querySelector('.lex-field-caption')?.textContent?.trim() ||
        parentLabel?.textContent?.split('\n')[0]?.trim() ||
        uid
    );
    btn.innerHTML = '<span class="lex-select-text"></span>' + chev;
    wrapper.append(btn);
    btn.querySelector('.lex-select-text').id = 'lex-value-' + uid;
    btn.setAttribute('aria-describedby', 'lex-value-' + uid);
    const rec = { uid, select, wrapper, trigger: btn, label: btn.querySelector('.lex-select-text') };
    records.push(rec);
    updateLabel(rec);
    btn.addEventListener('click', () => open(rec));
    for (const label of Array.from(select.labels || [])) {
      label.addEventListener('click', e => {
        if (e.defaultPrevented || e.target.closest('button,input,select,a,textarea')) return;
        e.preventDefault();
        if (!btn.disabled) btn.focus();
      });
    }
    select.addEventListener('change', () => updateLabel(rec));
    const observer = new MutationObserver(changes => {
      updateLabel(rec);
      if (
        current?.record === rec &&
        changes.some(
          change =>
            change.type === 'childList' ||
            change.type === 'characterData' ||
            (change.target !== select && ['disabled', 'label', 'selected', 'value', 'hidden'].includes(change.attributeName))
        )
      ) {
        resetCurrent(true);
      }
    });
    observer.observe(select, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'disabled', 'label', 'selected', 'value', 'hidden']
    });
  }

  document.querySelectorAll('select').forEach(enhanceOne);

  // Automatically enhance dynamically mounted <select> elements (e.g., in review/reading/learner views)
  const domObserver = new MutationObserver(mutations => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (node.tagName === 'SELECT') enhanceOne(node);
        else if (node.querySelector) node.querySelectorAll('select').forEach(enhanceOne);
      }
    }
  });
  domObserver.observe(document.body, { childList: true, subtree: true });

  document.addEventListener('keydown', keyboard, true);
  document.addEventListener(
    'pointerdown',
    e => {
      if (current && !current.menu.contains(e.target) && !current.trigger.contains(e.target)) resetCurrent();
    },
    true
  );
  document.addEventListener('focusin', e => {
    if (current && !current.menu.contains(e.target) && !current.wrapper.contains(e.target)) resetCurrent();
  });
  window.addEventListener('resize', () => {
    if (current) placeMenu(current.record, current.menu);
  });
  window.addEventListener(
    'scroll',
    e => {
      if (current && !current.menu.contains(e.target instanceof Node ? e.target : null)) {
        placeMenu(current.record, current.menu);
      }
    },
    true
  );

  function synchronize() {
    for (const r of records) updateLabel(r);
  }
  document.addEventListener('click', () =>
    queueMicrotask(() => {
      if (current && !current.trigger.getClientRects().length) resetCurrent();
      synchronize();
    })
  );
  document.addEventListener('change', () => queueMicrotask(synchronize));
  document.addEventListener('input', e => {
    if (e.target.tagName === 'SELECT') queueMicrotask(synchronize);
  });
  return synchronize;
}
