// UK / US English dialect comparison & interactive quick quiz section

const DIALECT_LABELS = {
  spelling: '拼写',
  vocabulary: '不同用词',
  meaning: '同词异义',
  usage: '语法与用法'
};

function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createDialectSection({ rows, $, lookup, normalizeQuery, escapeHTML, openLinkedWord }) {
  const dialectByWord = new Map();
  const dialectSearchIndex = new Map();

  function dialectIndexTerm(term, record) {
    const normalized = String(term || '').trim().toLowerCase();
    if (!normalized) return;
    const all = new Set([normalized]);
    if (normalized.includes(' ') && record.type === 'vocabulary') {
      const head = normalized.split(/\s+/)[0];
      if (head.length > 3 && !['ground', 'first', 'state', 'public', 'baby', 'primary', 'number', 'movie'].includes(head)) {
        all.add(head);
      }
    }
    for (const key of all) {
      const set = dialectByWord.get(key) || new Set();
      set.add(record);
      dialectByWord.set(key, set);
      const search = dialectSearchIndex.get(key) || new Set();
      search.add(record);
      dialectSearchIndex.set(key, search);
    }
  }

  for (const r of rows) {
    if (r.type === 'meaning' || r.type === 'usage') dialectIndexTerm(r.word, r);
    else {
      dialectIndexTerm(r.uk, r);
      dialectIndexTerm(r.us, r);
    }
  }

  function dialectFor(word) {
    return [...(dialectByWord.get(String(word || '').toLowerCase()) || [])];
  }

  function dialectText(r) {
    return normalizeQuery([r.uk, r.us, r.zh, r.note, r.word, r.topic, r.ukExample, r.usExample].filter(Boolean).join(' '));
  }

  function dialectMatches(w, q) {
    if (!q) return true;
    return dialectFor(w.word).some(r => dialectText(r).includes(q));
  }

  function dialectTypes(w) {
    return [...new Set(dialectFor(w.word).map(r => r.type))];
  }

  function dialectMainSpelling(w) {
    return dialectFor(w.word).find(r => r.type === 'spelling');
  }

  function dialectMini(w) {
    const r = dialectMainSpelling(w);
    return r ? `<div class="dialect-mini"><span>UK ${escapeHTML(r.uk)}</span><span>US ${escapeHTML(r.us)}</span></div>` : '';
  }

  function dialectTag(w) {
    const types = dialectTypes(w);
    return types.length ? '<span class="tag dialect-row-tag" title="含英美英语拼写、词义或用法对照">UK / US</span>' : '';
  }

  function dialectPair(r) {
    const meaning = r.type === 'meaning';
    const l = meaning ? r.word : r.uk;
    const rr = meaning ? r.word : r.us;
    return (
      `<div class="dialect-pair" lang="en">` +
      `<div class="dialect-half"><span class="dialect-flag">UK · British English</span><strong>${escapeHTML(l)}</strong>` +
      `${meaning ? `<p lang="zh-CN">${escapeHTML(r.uk)}</p>` : ''}` +
      `${r.ukExample ? `<blockquote>${escapeHTML(r.ukExample)}</blockquote>` : ''}</div>` +
      `<div class="dialect-half"><span class="dialect-flag">US · American English</span><strong>${escapeHTML(rr)}</strong>` +
      `${meaning ? `<p lang="zh-CN">${escapeHTML(r.us)}</p>` : ''}` +
      `${r.usExample ? `<blockquote>${escapeHTML(r.usExample)}</blockquote>` : ''}</div></div>`
    );
  }

  function dialectPanel(w) {
    const found = dialectFor(w.word);
    if (!found.length) return '';
    return (
      `<section class="dialect-panel"><div class="minor-title">British & American English <span>英美差异 · ${found.length} 项</span></div>` +
      `<p class="dialect-panel-intro">优先展示常见区别；两种英语有重叠，标注的是典型用法，不代表另一地区绝不会使用。</p>` +
      found
        .slice(0, 6)
        .map(
          r =>
            `<div class="dialect-entry"><div class="dialect-entry-top"><span class="dialect-kind">${DIALECT_LABELS[r.type]}</span>` +
            `${r.topic ? `<span class="dialect-topic">${escapeHTML(r.topic)}</span>` : ''}</div>${dialectPair(r)}` +
            `${r.zh ? `<div class="dialect-translation">${escapeHTML(r.zh)}</div>` : ''}` +
            `${r.note ? `<p class="dialect-note">${escapeHTML(r.note)}</p>` : ''}</div>`
        )
        .join('') +
      `${found.length > 6 ? `<p class="dialect-panel-intro">另有 ${found.length - 6} 项，可在英美差异专题中查阅。</p>` : ''}</section>`
    );
  }

  let dialectCurrentType = 'all';
  let dialectViewCount = 24;
  const dialectDirectoryText = new WeakMap();
  let dialectFilterCache = null;
  let dialectRenderState = null;

  // Interactive UK/US Quick Quiz state
  let quizSet = [];
  let quizIndex = 0;
  let quizScore = 0;
  let quizAnswered = false;
  let quizChoice = '';
  let quizMisses = [];
  let quizRetry = false;

  function buildDialectQuestion(row, sameTypePool) {
    if (row.type === 'meaning') {
      const askUK = Math.random() < 0.5;
      const answer = askUK ? row.uk : row.us;
      const distractors = shuffle(
        sameTypePool
          .filter(x => x !== row)
          .map(x => (askUK ? x.uk : x.us))
          .filter(v => v && v !== answer)
      );
      const unique = [answer];
      if ((askUK ? row.us : row.uk) && (askUK ? row.us : row.uk) !== answer) {
        unique.push(askUK ? row.us : row.uk);
      }
      for (const d of distractors) {
        if (unique.length >= 4) break;
        if (!unique.includes(d)) unique.push(d);
      }
      return {
        row,
        badge: '同词异义',
        prompt: `在${askUK ? '英式英语（UK）' : '美式英语（US）'}中，“${row.word}”通常指什么？`,
        options: shuffle(unique),
        answer,
        explanation: `UK：${row.uk} ｜ US：${row.us}${row.note ? '。' + row.note : ''}`
      };
    }

    const askUS = Math.random() < 0.5;
    const given = askUS ? row.uk : row.us;
    const answer = askUS ? row.us : row.uk;
    const distractors = shuffle(
      sameTypePool
        .filter(x => x !== row)
        .map(x => (askUS ? x.us : x.uk))
        .filter(v => v && v !== answer && v !== given)
    );
    const unique = [answer];
    for (const d of distractors) {
      if (unique.length >= 4) break;
      if (!unique.includes(d)) unique.push(d);
    }
    const kind = row.type === 'spelling' ? '拼写对照' : '不同用词';
    const zhHint = row.zh ? `（${row.zh}）` : '';
    return {
      row,
      badge: kind,
      prompt: `${askUS ? '英式英语（UK）' : '美式英语（US）'}的 “${given}”${zhHint}，在${askUS ? '美式英语（US）' : '英式英语（UK）'}中通常对应哪一项？`,
      options: shuffle(unique),
      answer,
      explanation: `UK：${row.uk} ↔ US：${row.us}${row.note ? ' · ' + row.note : ''}`
    };
  }

  function startDialectQuiz(retry = false) {
    const scope = $('dialect-quiz-scope')?.value || 'all';
    if (retry) {
      if (!quizMisses.length) return;
      quizSet = shuffle(quizMisses).map(q => ({ ...q, options: shuffle(q.options) }));
    } else {
      const eligible = rows.filter(
        r =>
          (scope === 'all' ? ['vocabulary', 'meaning', 'spelling'].includes(r.type) : r.type === scope) &&
          r.uk &&
          r.us &&
          r.uk !== r.us
      );
      const byType = new Map();
      for (const r of eligible) {
        if (!byType.has(r.type)) byType.set(r.type, []);
        byType.get(r.type).push(r);
      }
      quizSet = shuffle(eligible)
        .slice(0, 10)
        .map(r => buildDialectQuestion(r, byType.get(r.type) || eligible))
        .filter(q => q.options.length >= 2);
    }
    quizIndex = 0;
    quizScore = 0;
    quizAnswered = false;
    quizChoice = '';
    quizMisses = [];
    quizRetry = retry;
    renderDialectQuiz();
  }

  function chooseDialectQuiz(value) {
    const q = quizSet[quizIndex];
    if (!q || quizAnswered || !q.options.includes(value)) return false;
    quizChoice = value;
    quizAnswered = true;
    if (value === q.answer) quizScore++;
    else quizMisses.push(q);
    renderDialectQuiz();
    $('dialect-quiz-body')?.querySelector('[data-dq-next]')?.focus({ preventScroll: true });
    return true;
  }

  function nextDialectQuiz() {
    if (!quizAnswered || quizIndex >= quizSet.length) return false;
    quizIndex++;
    quizAnswered = false;
    quizChoice = '';
    renderDialectQuiz();
    return true;
  }

  function renderDialectQuiz() {
    const host = $('dialect-quiz-body');
    if (!host) return;
    if (!quizSet.length) {
      startDialectQuiz(false);
      return;
    }
    const n = quizSet.length;
    const done = Math.min(n, quizIndex + Number(quizAnswered));
    const progress =
      `<div class="prep-q-progress" role="status">${quizRetry ? '错题回练 · ' : ''}已完成 ${done} / ${n} · 答对 ${quizScore} 题</div>` +
      `<progress class="w-full h-2 mb-3" aria-label="英美差异速测进度" value="${done}" max="${n}"></progress>`;

    if (quizIndex >= n) {
      const pct = Math.round((quizScore / Math.max(1, n)) * 100);
      host.innerHTML =
        `${progress}` +
        `<div class="prep-kicker">COMPLETED · ${pct}%</div>` +
        `<div class="prep-q-text">本轮速测完成 · ${quizScore} / ${n} 题正确</div>` +
        `${
          quizMisses.length
            ? `<p>本轮有 ${quizMisses.length} 道错题，可立刻回练以巩固记忆。</p>` +
              `<div class="prep-q-footer"><button type="button" class="prep-q-next" data-dq-retry>回练错题（${quizMisses.length}）</button>` +
              `<button type="button" class="prep-quiet" data-dq-restart>新一组题</button></div>`
            : `<p>全部答对！可以切换题型或再来一组巩固。</p>` +
              `<div class="prep-q-footer"><button type="button" class="prep-q-next" data-dq-restart>新一组题</button></div>`
        }`;
      return;
    }

    const q = quizSet[quizIndex];
    const ex = q.row.ukExample || q.row.usExample;
    host.innerHTML =
      `${progress}` +
      `<div class="lex-quiz-meta"><span class="dialect-kind">${escapeHTML(q.badge)}</span>` +
      `${q.row.topic ? `<span class="dialect-topic">${escapeHTML(q.row.topic)}</span>` : ''}</div>` +
      `<div class="prep-q-text" tabindex="-1">第 ${quizIndex + 1} 题 · ${escapeHTML(q.prompt)}</div>` +
      `<div class="prep-options lex-quiz-options">${q.options
        .map(
          (o, idx) =>
            `<button type="button" class="prep-answer ${
              quizAnswered ? (o === q.answer ? 'correct' : o === quizChoice ? 'incorrect' : '') : ''
            }" data-dq-choice="${escapeHTML(o)}" ${quizAnswered ? 'disabled' : ''}>` +
            `<kbd class="lex-opt-num">${idx + 1}</kbd><span>${escapeHTML(o)}</span></button>`
        )
        .join('')}</div>` +
      `${
        quizAnswered
          ? `<div class="prep-feedback" role="status"><b>${
              quizChoice === q.answer ? '回答正确' : '正确答案：' + escapeHTML(q.answer)
            }</b>` +
            `<p>${escapeHTML(q.explanation)}</p>` +
            `${ex ? `<p class="lex-quiz-ex" lang="en">${escapeHTML(q.row.ukExample || '')}${q.row.ukExample && q.row.usExample ? ' / ' : ''}${escapeHTML(q.row.usExample || '')}</p>` : ''}` +
            `</div><div class="prep-q-footer"><button type="button" class="prep-q-next" data-dq-next>${
              quizIndex === n - 1 ? '查看成绩' : '下一题 →'
            }</button></div>`
          : ''
      }`;
  }

  function dialectDirectoryMatches(r, tokens) {
    let text = dialectDirectoryText.get(r);
    if (text === undefined) {
      text = dialectText(r);
      dialectDirectoryText.set(r, text);
    }
    return tokens.every(t => text.includes(t));
  }

  function dialectFiltered() {
    const type = dialectCurrentType;
    const query = normalizeQuery($('dialect-search')?.value || '');
    const key = JSON.stringify([type, query]);
    if (dialectFilterCache?.key === key) return dialectFilterCache.rows;
    const tokens = query ? query.split(' ') : [];
    const result = rows.filter(r => (type === 'all' || r.type === type) && (!tokens.length || dialectDirectoryMatches(r, tokens)));
    const remember = out => {
      dialectFilterCache = { key, rows: out };
      return out;
    };
    if (query) {
      const score = r =>
        normalizeQuery(r.word) === query
          ? 0
          : normalizeQuery(r.uk) === query || normalizeQuery(r.us) === query
            ? 1
            : [r.word, r.uk, r.us].some(v => normalizeQuery(v).startsWith(query))
              ? 2
              : 3;
      return remember(result.sort((a, b) => score(a) - score(b)));
    }
    if (type === 'all') {
      const order = ['spelling', 'meaning', 'vocabulary', 'usage'];
      const groups = order.map(t => result.filter(r => r.type === t));
      const mixed = [];
      for (let i = 0; groups.some(g => g.length > i); i++) {
        for (const g of groups) if (g[i]) mixed.push(g[i]);
      }
      return remember(mixed);
    }
    return remember(result);
  }

  function dialectTile(r) {
    const label = r.type === 'meaning' || r.type === 'usage' ? r.word : r.uk;
    const linked = lookup.has(label?.toLowerCase()) || lookup.has(r.us?.toLowerCase());
    return (
      `<article class="dialect-tile"><div class="dialect-tile-head"><span class="dialect-kind">${DIALECT_LABELS[r.type]}</span>` +
      `<span class="dialect-topic">${escapeHTML(r.topic || '')}</span></div>` +
      `${dialectPair(r)}${r.zh ? `<p class="dialect-translation">${escapeHTML(r.zh)}</p>` : ''}` +
      `<p class="dialect-note">${escapeHTML(r.note || '')}</p>` +
      `${
        linked
          ? `<button type="button" class="dialect-open" data-dialect-open="${escapeHTML(
              (lookup.has(label?.toLowerCase()) ? label : r.us).toLowerCase()
            )}">查看完整词条 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button>`
          : ''
      }</article>`
    );
  }

  function renderDialect() {
    const isQuiz = dialectCurrentType === 'quiz';
    $('dialect-browse-pane')?.classList.toggle('hidden', isQuiz);
    $('dialect-quiz-pane')?.classList.toggle('hidden', !isQuiz);

    document.querySelectorAll('[data-dialect-type]').forEach(b => {
      const active = b.dataset.dialectType === dialectCurrentType;
      b.classList.toggle('selected', active);
      b.setAttribute('aria-pressed', String(active));
    });

    if (isQuiz) {
      if (!quizSet.length) startDialectQuiz(false);
      else renderDialectQuiz();
      return;
    }

    const arr = dialectFiltered();
    const host = $('dialect-grid');
    const count = Math.min(dialectViewCount, arr.length);
    const more = $('dialect-more');
    const prior = dialectRenderState;
    const hadFocus = document.activeElement === more;
    const reusable =
      prior && prior.rows === arr && host.firstElementChild === prior.first && host.childElementCount === Math.max(1, prior.count);
    if (reusable && count > prior.count && prior.count > 0) {
      host.insertAdjacentHTML('beforeend', arr.slice(prior.count, count).map(dialectTile).join(''));
    } else if (!reusable || count !== prior.count) {
      host.innerHTML =
        arr.slice(0, count).map(dialectTile).join('') ||
        '<div class="dialect-empty">没有匹配结果。可尝试使用其他单词或中文关键词。</div>';
    }
    dialectRenderState = { rows: arr, count, first: host.firstElementChild };
    const status = `显示 ${count} / ${arr.length} 项匹配 · 共 ${rows.length} 项精选对照`;
    if ($('dialect-results').textContent !== status) $('dialect-results').textContent = status;
    more.classList.toggle('hidden', arr.length <= count);
    more.textContent = `显示更多（已显示 ${count} / ${arr.length}）`;
    if (hadFocus && arr.length <= count) {
      const tile = host.children[reusable ? Math.min(prior.count, Math.max(0, count - 1)) : 0];
      if (tile) {
        const target = tile.querySelector('button') || tile;
        if (target === tile) target.tabIndex = -1;
        target.focus();
      } else {
        $('dialect-search').focus();
      }
    }
  }

  function installDialect() {
    let timer = 0;
    let composing = false;
    const search = $('dialect-search');
    const refresh = () => {
      clearTimeout(timer);
      dialectViewCount = 24;
      renderDialect();
    };
    $('dialect-tabs').addEventListener('click', e => {
      const b = e.target.closest('[data-dialect-type]');
      if (!b) return;
      dialectCurrentType = b.dataset.dialectType;
      refresh();
    });
    search.addEventListener('compositionstart', () => {
      composing = true;
      clearTimeout(timer);
    });
    search.addEventListener('compositionend', () => {
      composing = false;
      refresh();
    });
    search.addEventListener('input', e => {
      if (composing || e.isComposing) return;
      clearTimeout(timer);
      timer = setTimeout(refresh, 90);
    });
    $('dialect-more').addEventListener('click', () => {
      dialectViewCount += 24;
      renderDialect();
    });
    $('dialect-grid').addEventListener('click', e => {
      const b = e.target.closest('[data-dialect-open]');
      if (b) openLinkedWord(b.dataset.dialectOpen);
    });

    $('dialect-quiz-scope')?.addEventListener('change', () => startDialectQuiz(false));
    $('dialect-quiz-restart')?.addEventListener('click', () => startDialectQuiz(false));
    $('dialect-quiz-body')?.addEventListener('click', e => {
      const choice = e.target.closest('[data-dq-choice]');
      if (choice) {
        chooseDialectQuiz(choice.dataset.dqChoice);
        return;
      }
      if (e.target.closest('[data-dq-next]')) {
        nextDialectQuiz();
        return;
      }
      if (e.target.closest('[data-dq-retry]')) {
        startDialectQuiz(true);
        return;
      }
      if (e.target.closest('[data-dq-restart]')) {
        startDialectQuiz(false);
      }
    });

    document.addEventListener('keydown', e => {
      const pane = $('dialect-quiz-pane');
      if (!pane || pane.classList.contains('hidden') || $('dialect-page')?.classList.contains('hidden')) return;
      if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea')) return;
      if (!quizAnswered && /^[1-4]$/.test(e.key)) {
        const q = quizSet[quizIndex];
        const opt = q?.options?.[Number(e.key) - 1];
        if (opt !== undefined) {
          e.preventDefault();
          chooseDialectQuiz(opt);
        }
      } else if (quizAnswered && e.key === 'Enter') {
        e.preventDefault();
        nextDialectQuiz();
      }
    });
  }

  return {
    dialectByWord,
    dialectFor,
    dialectText,
    dialectMatches,
    dialectTypes,
    dialectMainSpelling,
    dialectMini,
    dialectTag,
    dialectPanel,
    renderDialect,
    installDialect,
    dialectSearchIndex
  };
}
