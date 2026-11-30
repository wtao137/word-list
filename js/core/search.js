// Cooperative full-text dictionary search engine, stable sorting, and shared-sense synonym indexing

export const normalizeQuery = value => {
  let text = String(value || '');
  if (/[^\x00-\x7f]/.test(text)) {
    text = text.normalize('NFKC').replace(/[‘’]/g, "'").replace(/[–—]/g, '-');
  }
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
};

export function normalizeSearchField(text) {
  if (/[^\x00-\x7f]/.test(text)) {
    text = text.normalize('NFKC').replace(/[‘’]/g, "'").replace(/[–—]/g, '-');
  }
  return text.toLowerCase().replace(/\s{2,}|[^\S ]/g, ' ').trim();
}

export const yieldSearch = () =>
  globalThis.scheduler?.yield ? scheduler.yield() : new Promise(resolve => setTimeout(resolve, 0));

export function createSearchEngine({
  words,
  lookup,
  EDITORIAL,
  SENSE_GLANCE,
  V30_USAGE_EXAMPLES,
  USAGE_NOTES,
  dialectByWord,
  dialectFor,
  dialectText,
  bestScore,
  escapeHTML
}) {
  const searchableFields = new WeakMap();
  const searchNames = new WeakMap();
  const searchDialects = new WeakMap();
  const emptySearchDialects = Object.freeze([]);
  const dialectTextCache = new WeakMap();

  const searchName = w => {
    let name = searchNames.get(w);
    if (name === undefined) {
      name = normalizeQuery(w.word);
      searchNames.set(w, name);
    }
    return name;
  };

  const searchDialectFields = w => {
    let fields = searchDialects.get(w);
    if (fields) return fields;
    const records = dialectByWord.get(String(w.word || '').toLowerCase());
    if (!records?.size) return emptySearchDialects;
    fields = [];
    for (const r of records) {
      let text = dialectTextCache.get(r);
      if (text === undefined) {
        text = dialectText(r);
        dialectTextCache.set(r, text);
      }
      fields.push(text);
    }
    searchDialects.set(w, fields);
    return fields;
  };

  const senseSearchFields = new Map();
  for (const s of EDITORIAL.sense_units || []) {
    if (!senseSearchFields.has(s.word)) senseSearchFields.set(s.word, []);
    senseSearchFields.get(s.word).push(
      s.zh,
      s.en,
      s.collocation,
      s.example,
      s.translation,
      EDITORIAL.sense_expressions?.[s.id]?.frame || ''
    );
  }

  function getSearchFields(w) {
    const fields = [];
    const add = x => {
      if (typeof x === 'string' && x) fields.push(normalizeSearchField(x));
    };
    if (typeof w.word === 'string' && w.word) fields.push(searchName(w));
    add(w.zh);
    add(w.zhBrief);
    add(w.definition);
    add(w.explain);
    add(w.example);
    add(w.bookDefinition);
    for (const x of w.glosses || []) add(x);
    for (const x of SENSE_GLANCE[w.word] || []) add(x);
    for (const x of V30_USAGE_EXAMPLES[w.word] || []) add(x);
    const notes = USAGE_NOTES[w.word];
    if (notes) for (const x of notes.flat(2)) add(x);
    for (const x of senseSearchFields.get(w.word) || []) add(x);
    return fields;
  }

  function getSearchText(w) {
    let text = searchableFields.get(w);
    if (text !== undefined) return text;
    const fields = getSearchFields(w);
    for (const x of searchDialectFields(w)) fields.push(x);
    text = fields.join('\0');
    searchableFields.set(w, text);
    return text;
  }

  function createSearchMatcher(search) {
    if (!search) return () => true;
    const literal = search.includes('\0');
    const terms = !literal && search.includes(' ') ? search.split(' ') : null;
    return w => {
      if (searchName(w).includes(search)) return true;
      if (literal) {
        return searchDialectFields(w).some(x => x.includes(search)) || getSearchFields(w).some(x => x.includes(search));
      }
      const text = getSearchText(w);
      return text.includes(search) || (!!terms && terms.every(term => text.includes(term)));
    };
  }

  const searchCandidates = new Map();
  function cachedSearch(query) {
    if (!searchCandidates.has(query)) return null;
    const hit = searchCandidates.get(query);
    searchCandidates.delete(query);
    searchCandidates.set(query, hit);
    return hit;
  }

  function searchBase(query) {
    let base = words;
    let prefix = '';
    for (const [key, items] of searchCandidates) {
      if (key.length > prefix.length && query.startsWith(key)) {
        base = items;
        prefix = key;
      }
    }
    return base;
  }

  function rememberSearch(query, result) {
    searchCandidates.delete(query);
    searchCandidates.set(query, result);
    if (searchCandidates.size > 8) searchCandidates.delete(searchCandidates.keys().next().value);
    return result;
  }

  function matchingWords(query) {
    if (!query) return null;
    return cachedSearch(query) || rememberSearch(query, searchBase(query).filter(createSearchMatcher(query)));
  }

  async function collectSearch(query, valid = () => true, metrics = null) {
    const hit = cachedSearch(query);
    if (hit) return hit;
    const base = searchBase(query);
    const result = [];
    const match = createSearchMatcher(query);
    let i = 0;
    while (i < base.length) {
      if (!valid()) return null;
      const start = performance.now();
      do {
        const w = base[i++];
        if (match(w)) result.push(w);
      } while (i < base.length && performance.now() - start < 6);
      if (metrics) metrics.push(performance.now() - start);
      if (i < base.length) await yieldSearch();
    }
    return valid() ? rememberSearch(query, result) : null;
  }

  const sortedWords = new Map();
  function wordSortComparator(sort) {
    const alpha = (a, b) => a.word.localeCompare(b.word);
    const freq = (a, b, dir) => (a.freqPages && b.freqPages ? dir * (a.freqPages - b.freqPages) : a.freqPages ? -1 : b.freqPages ? 1 : 0);
    if (sort === 'alpha') return alpha;
    if (sort === 'freq-asc') return (a, b) => freq(a, b, 1) || alpha(a, b);
    if (sort === 'freq-desc') return (a, b) => freq(a, b, -1) || alpha(a, b);
    if (sort === 'diff-asc') return (a, b) => a.level - b.level || freq(a, b, 1);
    if (sort === 'diff-desc') return (a, b) => b.level - a.level || freq(a, b, 1);
    if (sort === 'va') return (a, b) => (a.va || 99) - (b.va || 99) || (a.vaOrder || 99) - (b.vaOrder || 99) || alpha(a, b);
    return (a, b) => bestScore(a) - bestScore(b) || alpha(a, b);
  }

  function getSortedWords(sort) {
    if (sortedWords.has(sort)) return sortedWords.get(sort);
    const result = words.slice().sort(wordSortComparator(sort));
    sortedWords.set(sort, result);
    return result;
  }

  const candidateOrders = new WeakMap();
  const spellingNames = new WeakMap();
  function exactSpelling(w, q) {
    let names = spellingNames.get(w);
    if (!names) {
      names = dialectFor(w.word)
        .filter(r => r.type === 'spelling')
        .flatMap(r => [normalizeQuery(r.uk), normalizeQuery(r.us)]);
      spellingNames.set(w, names);
    }
    return names.includes(q);
  }

  function orderedSearchCandidates(candidates, q, sort) {
    let cache = candidateOrders.get(candidates);
    if (!cache) {
      cache = new Map();
      candidateOrders.set(candidates, cache);
    }
    const key = sort + '\0' + q;
    if (cache.has(key)) return cache.get(key);
    let ordered;
    if (candidates.length <= words.length / 8) {
      ordered = candidates.slice().sort(wordSortComparator(sort));
    } else {
      const allowed = new Set(candidates);
      ordered = getSortedWords(sort).filter(w => allowed.has(w));
    }
    const terms = q.includes(' ') && !q.includes('\0') ? new Set(q.split(' ')) : null;
    const bins = [[], [], [], [], [], [], []];
    for (const w of ordered) {
      const name = searchName(w);
      bins[
        name === q
          ? 0
          : exactSpelling(w, q)
            ? 1
            : terms?.has(name)
              ? 2
              : name.startsWith(q)
                ? 3
                : name.includes(q)
                  ? 4
                  : terms && !getSearchText(w).includes(q)
                    ? 6
                    : 5
      ].push(w);
    }
    const result = bins.flat();
    cache.set(key, result);
    if (cache.size > 3) cache.delete(cache.keys().next().value);
    return result;
  }

  let searchWarmCursor = 0;
  let searchWarmScheduled = false;
  function prepareSearchInIdle(isBusy) {
    if (searchWarmScheduled || searchWarmCursor >= words.length || typeof requestIdleCallback !== 'function') return;
    searchWarmScheduled = true;
    requestIdleCallback(deadline => {
      searchWarmScheduled = false;
      if (isBusy() || document.hidden) return;
      const start = performance.now();
      while (searchWarmCursor < words.length && deadline.timeRemaining() > 1 && performance.now() - start < 5) {
        getSearchText(words[searchWarmCursor++]);
      }
      prepareSearchInIdle(isBusy);
    });
  }

  // Sense-aligned synonym index
  let senseToWords;
  let senseIndexPromise;
  async function buildSenseIndex(metrics = null) {
    const index = new Map();
    const normalized = new Map();
    let cursor = 0;
    while (cursor < words.length) {
      const start = performance.now();
      do {
        const item = words[cursor++];
        for (const sense of new Set(item.glosses || [])) {
          if (typeof sense !== 'string' || sense.trim().length < 12) continue;
          let key = normalized.get(sense);
          if (key === undefined) {
            key = sense.toLowerCase().replace(/\s+/g, ' ').trim();
            normalized.set(sense, key);
          }
          const arr = index.get(key) || [];
          arr.push(item.word);
          index.set(key, arr);
        }
      } while (cursor < words.length && performance.now() - start < 5);
      if (metrics) metrics.push(performance.now() - start);
      if (cursor < words.length) await yieldSearch();
    }
    senseToWords = index;
    return index;
  }

  function ensureSenseIndex() {
    if (senseToWords) return Promise.resolve(senseToWords);
    if (!senseIndexPromise) {
      senseIndexPromise = buildSenseIndex().finally(() => {
        senseIndexPromise = undefined;
      });
    }
    return senseIndexPromise;
  }

  function synonymsPanel(w) {
    const index = senseToWords;
    if (!index) {
      return '<section class="synonyms-panel" data-synonyms-pending aria-busy="true"><div class="minor-title">同义词 <span>· SYNONYMS BY SENSE</span></div><p class="syn-empty" role="status">正在准备同义词索引…</p></section>';
    }
    const groups = [];
    const seen = new Set();
    for (const sense of w.glosses || []) {
      const key = String(sense).toLowerCase().replace(/\s+/g, ' ').trim();
      if (seen.has(key)) continue;
      seen.add(key);
      const options = (index.get(key) || []).filter(v => v !== w.word && lookup.has(v));
      if (!options.length) continue;
      options.sort((a, b) => (lookup.get(a).frequencyOrder || 1e8) - (lookup.get(b).frequencyOrder || 1e8));
      groups.push({ sense, options });
    }
    if (!groups.length) {
      return '<section class="synonyms-panel"><div class="minor-title">同义词 <span>· SYNONYMS BY SENSE</span></div><p class="syn-empty">暂无可以按相同义项确认的同义词。</p></section>';
    }
    const draw = g =>
      `<div class="syn-sense"><p class="syn-meaning">${escapeHTML(g.sense)}</p><div class="syn-word-links">${g.options
        .map(v => `<button type="button" class="syn-word" data-related-word="${escapeHTML(v)}" title="跳转到 ${escapeHTML(v)}">${escapeHTML(v)}</button>`)
        .join('')}</div></div>`;
    return (
      `<section class="synonyms-panel"><div class="minor-title">同义词 <span>· SYNONYMS BY SENSE</span></div>` +
      `${groups.slice(0, 4).map(draw).join('')}` +
      `${groups.length > 4 ? `<details><summary class="syn-more">展开另外 ${groups.length - 4} 组义项</summary>${groups.slice(4).map(draw).join('')}</details>` : ''}` +
      `<p class="root-disclaimer">同一词典义项下的词汇可能在语体、搭配和语用上仍有差异。</p></section>`
    );
  }

  return {
    hasCachedSearch: q => searchCandidates.has(q),
    matchingWords,
    collectSearch,
    getSortedWords,
    orderedSearchCandidates,
    prepareSearchInIdle,
    ensureSenseIndex,
    synonymsPanel
  };
}
