// Word roots, prefixes & suffixes exploration + interactive Morphology Quiz

const ROOT_COMPANIONS = {
  spect: ['vis', 'opt'],
  vis: ['spect', 'opt'],
  aqua: ['hydr'],
  hydr: ['aqua'],
  bio: ['viv'],
  viv: ['bio'],
  chron: ['tempor', 'temp'],
  tempor: ['chron', 'temp'],
  temp: ['chron', 'tempor'],
  scrib: ['graph'],
  graph: ['scrib'],
  dict: ['loqu', 'voc'],
  voc: ['dict', 'loqu'],
  loqu: ['dict', 'voc'],
  manu: ['tact'],
  tact: ['manu'],
  port: ['fer'],
  fer: ['port'],
  log: ['dict'],
  '-able': ['-ible'],
  '-ible': ['-able'],
  'hyper-': ['hypo-'],
  'hypo-': ['hyper-'],
  '-ful': ['-less'],
  '-less': ['-ful'],
  poly: ['mono'],
  mono: ['poly']
};

const ROOT_ICON_NEXT = '<svg class="lex-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
const ROOT_TYPE_TITLE = { root: '词根', prefix: '前缀', suffix: '后缀' };

function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createRootsSection({
  ROOT_GROUPS,
  ROOT_GUIDES,
  MORPH_CASES,
  EDITORIAL,
  lookup,
  rootMembers,
  rootsByWord,
  rootKind,
  rootOrigin,
  $,
  fmt,
  escapeHTML,
  normalizeQuery,
  getSection,
  navigate,
  revealReadingNode,
  semanticOpenInline,
  confirmStudyRestart,
  onStartRootStudy,
  onExploreRoot,
  onClearRootBrowse
}) {
  let activeRoot = '';
  let rootCategory = '';
  let rootReturnId = '';
  let rootReturnName = '';
  let rootListSnapshot = null;
  let rootQuizMode = false;

  const rootSearchCache = new Map();
  const rootMemberSearchCache = new Map();
  let rootMembersRenderKey = null;
  let rootMembersRenderFirst = null;
  let rootMembersRenderCount = 0;
  let rootRenderedFilter = null;
  let rootRenderedHome = null;
  let rootLastQuery = '';
  let rootStaticCount;

  // Morphology Quiz state
  let quizSet = [];
  let quizIndex = 0;
  let quizScore = 0;
  let quizAnswered = false;
  let quizChoice = '';
  let quizMisses = [];
  let quizRetry = false;

  function rootPretty(r) {
    return rootKind(r) === 'prefix' && !r.id.endsWith('-') ? r.id + '-' : r.id;
  }

  function rootSyncSelect(id, value) {
    const el = $(id);
    if (!el) return;
    el.value = value;
    const lab = el.closest('.lex-select-wrap')?.querySelector('.lex-select-text');
    if (lab) lab.textContent = el.selectedOptions[0]?.textContent || '全部';
  }

  function rootSelectKind(kind) {
    rootSyncSelect('root-type', kind);
  }

  function rootSearchFields(r) {
    if (!rootSearchCache.has(r.id)) {
      rootSearchCache.set(r.id, [r.id, rootPretty(r), r.label, r.meaning, ...(rootMembers.get(r.id) || [])].map(normalizeQuery));
    }
    return rootSearchCache.get(r.id);
  }

  function rootSearchMatch(fields, q) {
    return !q || q.split(' ').every(term => fields.some(f => f.includes(term)));
  }

  function rootSearchRank(r, q) {
    if (!q) return 3;
    const names = [r.id, rootPretty(r)].map(normalizeQuery);
    return names.includes(q)
      ? 0
      : q.split(' ').some(t => names.includes(t))
        ? 1
        : (rootMembers.get(r.id) || []).some(w => normalizeQuery(w) === q)
          ? 2
          : 3;
  }

  function updateRootSearch() {
    if (normalizeQuery($('root-search').value) === rootLastQuery) return false;
    activeRoot = '';
    rootCategory = $('root-type').value === 'all' ? '' : $('root-type').value;
    renderRoots();
    return true;
  }

  function rootQueryKey(e, el, composing, refresh) {
    if (composing || e.isComposing || e.keyCode === 229 || e.ctrlKey || e.altKey || e.metaKey) return false;
    if (e.key === 'Escape') {
      if (!el.value) return false;
      e.preventDefault();
      el.value = '';
      refresh();
      window.lexSearchClarity?.update();
      return true;
    }
    if (e.key !== 'ArrowDown') return false;
    const member = el.id === 'root-member-search';
    if (member ? !activeRoot : !!activeRoot) return false;
    const host = $(member ? 'root-members' : 'root-index');
    if (host.classList.contains('hidden')) return false;
    const target = host.querySelector(member ? '[data-related-word]' : '[data-root]');
    if (!target) return false;
    e.preventDefault();
    revealReadingNode(target, true);
    return true;
  }

  function rootCloseDetail() {
    const prior = rootListSnapshot;
    const id = activeRoot;
    rootListSnapshot = null;
    activeRoot = '';
    $('root-member-search').value = '';
    if (prior) {
      rootCategory = prior.category;
      rootSelectKind(prior.type);
      rootSyncSelect('root-language', prior.language);
      $('root-search').value = prior.query;
    } else {
      $('root-search').value = '';
    }
    renderRoots();
    window.lexSearchClarity?.update();
    const target = [...$('root-index').querySelectorAll('[data-root]')].find(el => el.dataset.root === (prior?.id || id));
    revealReadingNode(target || $('root-search'), true);
  }

  function rootSetCategory(kind) {
    rootListSnapshot = null;
    rootCategory = kind;
    activeRoot = '';
    rootSelectKind(kind || 'all');
    rootSyncSelect('root-language', 'all');
    $('root-search').value = '';
    $('root-member-search').value = '';
    renderRoots();
  }

  function rootTrail() {
    const crumbs = [{ label: '全部词根与词缀', step: 'home' }];
    if (rootCategory) crumbs.push({ label: ROOT_TYPE_TITLE[rootCategory], step: 'type' });
    if (activeRoot) {
      const r = ROOT_GROUPS.find(x => x.id === activeRoot);
      if (r) crumbs.push({ label: rootPretty(r), step: 'detail' });
    }
    const trail = $('root-trail');
    const key = JSON.stringify(crumbs);
    if (trail.dataset.renderKey === key && trail.childElementCount === crumbs.length * 2 - 1) return;
    trail.dataset.renderKey = key;
    trail.innerHTML = crumbs
      .map((c, i) => {
        const sep = i ? `<span class="root-crumb-separator">${ROOT_ICON_NEXT}</span>` : '';
        return (
          sep +
          `<button type="button" class="root-crumb ${i === crumbs.length - 1 ? 'current' : ''}" data-root-step="${c.step}" ${
            i === crumbs.length - 1 ? 'aria-current="page"' : ''
          }>${escapeHTML(c.label)}</button>`
        );
      })
      .join('');
  }

  function rootReturnShow() {
    const box = $('root-origin-return');
    if (!box) return;
    box.classList.toggle('hidden', !rootReturnId);
    if (rootReturnId) $('root-origin-label').textContent = rootReturnName;
  }

  function rootLessonInfo(r) {
    const guide = ROOT_GUIDES[r.id];
    const k = rootKind(r);
    const related = (ROOT_COMPANIONS[r.id] || []).filter(id => rootMembers.has(id));
    const cards = [];
    if (guide) {
      cards.push(`<section class="root-lesson-card"><div class="root-lesson-title">核心概念与词义演变</div><p>${escapeHTML(guide[0])}</p></section>`);
      cards.push(`<section class="root-lesson-card"><div class="root-lesson-title">选词提示 · 易混淆之处</div><p>${escapeHTML(guide[1])}</p></section>`);
      cards.push(`<section class="root-lesson-card wide"><div class="root-lesson-title">语境例句</div><p class="root-quote">${escapeHTML(guide[2])}</p></section>`);
    } else {
      const txt =
        k === 'prefix'
          ? '观察前缀如何改变方向、否定或程度；请依照完整词条判断其实际意义。'
          : k === 'suffix'
            ? '观察后缀如何改变词性或名词化、形容词化；具体拼写与用法以完整词条为准。'
            : '观察这个历史词根在不同词中如何变形；同源不代表现代词义相同。';
      cards.push(`<section class="root-lesson-card wide"><div class="root-lesson-title">构词与意义</div><p>${escapeHTML(r.label)}。${escapeHTML(txt)}</p></section>`);
    }
    if (related.length) {
      cards.push(
        `<section class="root-lesson-card wide"><div class="root-lesson-title">相关概念 · 不一定同词源</div>` +
          `<p>这些词根在含义或构词功能上可以比较，但不能据此推断它们属于同一词源。</p>` +
          `<div class="root-companions">${related
            .map(id => `<button type="button" data-root-companion="${escapeHTML(id)}">${escapeHTML(id)} · ${escapeHTML(ROOT_GROUPS.find(x => x.id === id).meaning)}</button>`)
            .join('')}</div></section>`
      );
    }
    return cards.join('');
  }

  function rootMemberSearchFields(word) {
    if (!rootMemberSearchCache.has(word)) {
      const w = lookup.get(word);
      const pair = EDITORIAL.pairs[word] || [];
      rootMemberSearchCache.set(word, [word, w?.zhBrief, w?.zh, w?.definition, ...pair].map(normalizeQuery));
    }
    return rootMemberSearchCache.get(word);
  }

  function rootMemberMatches(members, term) {
    if (!term) return members.slice();
    const tokens = term.split(' ');
    const found = members.filter(word => tokens.every(t => rootMemberSearchFields(word).some(f => f.includes(t))));
    const rank = word => {
      const name = normalizeQuery(word);
      return name === term ? 0 : tokens.includes(name) ? 1 : name.startsWith(term) ? 2 : 3;
    };
    return found.sort((a, b) => rank(a) - rank(b));
  }

  function renderRootMembers() {
    const r = ROOT_GROUPS.find(x => x.id === activeRoot);
    if (!r) return;
    const members = rootMembers.get(r.id) || [];
    const term = normalizeQuery($('root-member-search').value);
    const host = $('root-members');
    const key = JSON.stringify([r.id, term]);
    if (key === rootMembersRenderKey && host.firstElementChild === rootMembersRenderFirst && host.childElementCount === rootMembersRenderCount) {
      return;
    }
    const shown = rootMemberMatches(members, term);
    $('root-detail-count').textContent = term ? `显示 ${shown.length} / ${members.length} 个相关词` : `收录 ${members.length} 个相关词`;
    host.innerHTML = shown.length
      ? shown
          .map(word => {
            const w = lookup.get(word);
            return `<button type="button" class="root-member" data-related-word="${escapeHTML(word)}"><strong>${escapeHTML(word)}</strong><small>${escapeHTML(
              (EDITORIAL.pairs[word]?.[1] || w?.zhBrief || w?.zh || w?.definition || '').split('\n')[0].slice(0, 65)
            )}</small></button>`;
          })
          .join('')
      : '<div class="root-empty"><p>本词族中没有匹配的词。</p><button class="root-secondary-action" type="button" data-root-member-reset>清除关键词</button></div>';
    rootMembersRenderKey = key;
    rootMembersRenderFirst = host.firstElementChild;
    rootMembersRenderCount = host.childElementCount;
  }

  function renderRootDetail() {
    const root = ROOT_GROUPS.find(x => x.id === activeRoot);
    if (!root) return;
    const members = rootMembers.get(root.id) || [];
    $('root-kind').textContent =
      rootKind(root) === 'prefix' ? 'PREFIX · 前缀' : rootKind(root) === 'suffix' ? 'SUFFIX · 后缀' : 'WORD ROOT · 词根';
    $('root-detail-label').textContent = rootPretty(root);
    $('root-detail-meaning').textContent = root.meaning + ' · ' + root.label;
    $('root-lesson').innerHTML = rootLessonInfo(root);
    renderRootMembers();
    const examples = members.filter(x => MORPH_CASES[x]).slice(0, 12);
    $('root-study-cases').innerHTML = examples.length
      ? `<div class="root-study-head">构词实例 · 从构词到现代词义</div><div class="root-study-grid">${examples
          .map(x => {
            const c = MORPH_CASES[x];
            return `<button type="button" class="root-study-tile" data-related-word="${escapeHTML(x)}"><strong>${escapeHTML(x)}</strong><span>${escapeHTML(
              c.segments
            )}</span><small>${escapeHTML(c.origin)}</small><em>查看词义与用法 ${ROOT_ICON_NEXT}</em></button>`;
          })
          .join('')}</div>`
      : '';
  }

  function renderRoots() {
    $('root-browse-pane')?.classList.toggle('hidden', rootQuizMode);
    $('root-quiz-pane')?.classList.toggle('hidden', !rootQuizMode);
    const quizToggle = $('root-quiz-toggle');
    if (quizToggle) {
      quizToggle.classList.toggle('selected', rootQuizMode);
      quizToggle.setAttribute('aria-pressed', String(rootQuizMode));
      quizToggle.textContent = rootQuizMode ? '返回浏览' : '构词速测';
    }
    if (rootQuizMode) {
      if (!quizSet.length) startRootQuiz(false);
      else renderRootQuiz();
      return;
    }

    const q = normalizeQuery($('root-search').value);
    rootLastQuery = q;
    const origin = $('root-language').value;
    const selection = $('root-type').value;
    if (selection !== 'all') rootCategory = selection;
    rootTrail();
    const home = !rootCategory && !activeRoot && !q && origin === 'all';
    $('root-types').classList.toggle('hidden', !home);
    if (rootRenderedHome !== home) {
      $('root-types').innerHTML = home
        ? [
            { id: 'root', title: '词根', sub: 'Word roots', note: '从核心词源理解同族词义演变' },
            { id: 'prefix', title: '前缀', sub: 'Prefixes', note: '识别方向、否定、数量与程度' },
            { id: 'suffix', title: '后缀', sub: 'Suffixes', note: '掌握词性转换与派生规律' }
          ]
            .map(
              c =>
                `<button type="button" class="root-type-card" data-root-category="${c.id}">` +
                `<span class="type-top">${c.sub}</span>` +
                `<strong>${c.title}</strong><span class="type-desc">${c.note}</span>` +
                `<span class="type-count">${ROOT_GROUPS.filter(r => rootKind(r) === c.id).length} 组 ${ROOT_ICON_NEXT}</span></button>`
            )
            .join('')
        : '';
      rootRenderedHome = home;
    }
    $('root-filterbar').classList.toggle('hidden', !!activeRoot);
    $('root-filterbar').closest('.lex-query-tools').classList.toggle('hidden', !!activeRoot);
    $('root-index').classList.toggle('hidden', !!activeRoot);
    $('root-list-heading').classList.toggle('hidden', !!activeRoot);
    $('root-detail').classList.toggle('hidden', !activeRoot);
    $('roots-count').textContent = rootStaticCount ??=
      ROOT_GROUPS.filter(r => rootKind(r) === 'root').length +
      ' 词根 · ' +
      ROOT_GROUPS.filter(r => rootKind(r) === 'prefix').length +
      ' 前缀 · ' +
      ROOT_GROUPS.filter(r => rootKind(r) === 'suffix').length +
      ' 后缀 · ' +
      fmt(new Set(ROOT_GROUPS.flatMap(r => rootMembers.get(r.id) || [])).size) +
      ' 词';

    const key = JSON.stringify([q, origin, selection, rootCategory]);
    if (!activeRoot && key !== rootRenderedFilter) {
      const found = ROOT_GROUPS.filter(
        r =>
          (origin === 'all' || rootOrigin(r) === origin) &&
          (selection === 'all' || rootKind(r) === selection) &&
          (rootCategory ? rootKind(r) === rootCategory : true) &&
          rootSearchMatch(rootSearchFields(r), q)
      ).sort(
        (a, b) =>
          rootSearchRank(a, q) - rootSearchRank(b, q) ||
          (rootMembers.get(b.id) || []).length - (rootMembers.get(a.id) || []).length ||
          a.id.localeCompare(b.id)
      );
      $('root-list-title').textContent = rootCategory
        ? ROOT_TYPE_TITLE[rootCategory] + '列表'
        : q || origin !== 'all'
          ? '匹配结果'
          : '全部构词家族';
      $('root-list-count').textContent = found.length + ' 组';
      $('root-index').innerHTML = found.length
        ? found
            .map(
              r =>
                `<button type="button" class="root-tile" data-kind="${rootKind(r)}" data-root="${escapeHTML(r.id)}">` +
                `<span class="root-tile-top"><span>${
                  rootKind(r) === 'prefix'
                    ? '前缀'
                    : rootKind(r) === 'suffix'
                      ? '后缀'
                      : rootOrigin(r) === 'latin'
                        ? '拉丁语'
                        : rootOrigin(r) === 'greek'
                          ? '希腊语'
                          : '词根'
                }</span><span>${(rootMembers.get(r.id) || []).length} 词</span></span>` +
                `<span class="root-tile-name">${escapeHTML(rootPretty(r))}</span>` +
                `<span class="root-tile-meaning">${escapeHTML(r.meaning)}</span>` +
                `<span class="root-tile-origin">${escapeHTML(r.label)}</span>` +
                `</button>`
            )
            .join('')
        : `<div class="root-empty"><p>没有找到匹配的构词单位。</p>${
            q ? '<button type="button" class="root-secondary-action" data-root-query-reset>清除关键词</button>' : ''
          }<button type="button" class="root-secondary-action" data-root-all-reset>清除全部条件</button></div>`;
      rootRenderedFilter = key;
    }
    if (activeRoot) renderRootDetail();
  }

  function openRoot(id) {
    const r = ROOT_GROUPS.find(x => x.id === id);
    if (!r || !rootMembers.has(id)) return;
    rootQuizMode = false;
    rootCategory = rootKind(r);
    activeRoot = id;
    rootSelectKind(rootCategory);
    $('root-search').value = '';
    rootSyncSelect('root-language', 'all');
    $('root-member-search').value = '';
    if (getSection() !== 'roots') navigate('roots');
    else renderRoots();
    revealReadingNode($('root-detail-label'), true);
  }

  // Interactive Morphology Quiz
  function buildRootQuestion(r, pool) {
    const members = (rootMembers.get(r.id) || []).slice(0, 4);
    const mode = Math.random() < 0.55 || members.length < 2 ? 'meaning' : 'family';
    const pretty = rootPretty(r);
    const guide = ROOT_GUIDES[r.id];

    if (mode === 'meaning') {
      const answer = r.meaning;
      const others = shuffle(pool.filter(x => x.id !== r.id && x.meaning && x.meaning !== answer).map(x => x.meaning));
      const opts = [answer];
      for (const m of others) {
        if (opts.length >= 4) break;
        if (!opts.includes(m)) opts.push(m);
      }
      return {
        root: r,
        badge: `${ROOT_TYPE_TITLE[rootKind(r)]}含义`,
        prompt: `${ROOT_TYPE_TITLE[rootKind(r)]} “${pretty}”（如 ${members.slice(0, 3).join(', ')}）的核心含义是？`,
        options: shuffle(opts),
        answer,
        guide
      };
    }

    const answer = members.slice(0, 3).join(' · ');
    const others = shuffle(
      pool
        .filter(x => x.id !== r.id && (rootMembers.get(x.id) || []).length >= 2)
        .map(x => (rootMembers.get(x.id) || []).slice(0, 3).join(' · '))
    );
    const opts = [answer];
    for (const o of others) {
      if (opts.length >= 4) break;
      if (!opts.includes(o)) opts.push(o);
    }
    return {
      root: r,
      badge: '同族辨识',
      prompt: `哪一组词源自 ${ROOT_TYPE_TITLE[rootKind(r)]} “${pretty}”（${r.meaning}）？`,
      options: shuffle(opts),
      answer,
      guide
    };
  }

  function startRootQuiz(retry = false) {
    const scope = $('root-quiz-scope')?.value || 'all';
    if (retry) {
      if (!quizMisses.length) return;
      quizSet = shuffle(quizMisses).map(q => ({ ...q, options: shuffle(q.options) }));
    } else {
      const pool = ROOT_GROUPS.filter(r => (scope === 'all' || rootKind(r) === scope) && (rootMembers.get(r.id) || []).length >= 2);
      quizSet = shuffle(pool)
        .slice(0, 10)
        .map(r => buildRootQuestion(r, pool))
        .filter(q => q.options.length >= 2);
    }
    quizIndex = 0;
    quizScore = 0;
    quizAnswered = false;
    quizChoice = '';
    quizMisses = [];
    quizRetry = retry;
    renderRootQuiz();
  }

  function chooseRootQuiz(val) {
    const q = quizSet[quizIndex];
    if (!q || quizAnswered || !q.options.includes(val)) return false;
    quizChoice = val;
    quizAnswered = true;
    if (val === q.answer) quizScore++;
    else quizMisses.push(q);
    renderRootQuiz();
    $('root-quiz-body')?.querySelector('[data-rq-next]')?.focus({ preventScroll: true });
    return true;
  }

  function nextRootQuiz() {
    if (!quizAnswered || quizIndex >= quizSet.length) return false;
    quizIndex++;
    quizAnswered = false;
    quizChoice = '';
    renderRootQuiz();
    return true;
  }

  function renderRootQuiz() {
    const host = $('root-quiz-body');
    if (!host) return;
    if (!quizSet.length) {
      startRootQuiz(false);
      return;
    }
    const n = quizSet.length;
    const done = Math.min(n, quizIndex + Number(quizAnswered));
    const progress =
      `<div class="prep-q-progress" role="status">${quizRetry ? '错题回练 · ' : ''}已完成 ${done} / ${n} · 答对 ${quizScore} 题</div>` +
      `<progress class="w-full h-2 mb-3" aria-label="构词速测进度" value="${done}" max="${n}"></progress>`;

    if (quizIndex >= n) {
      const pct = Math.round((quizScore / Math.max(1, n)) * 100);
      host.innerHTML =
        `${progress}` +
        `<div class="prep-kicker">COMPLETED · ${pct}%</div>` +
        `<div class="prep-q-text">本轮构词速测完成 · ${quizScore} / ${n} 题正确</div>` +
        `${
          quizMisses.length
            ? `<p>本轮有 ${quizMisses.length} 道错题，可以立即针对错题回练。</p>` +
              `<div class="prep-q-footer"><button type="button" class="prep-q-next" data-rq-retry>回练错题（${quizMisses.length}）</button>` +
              `<button type="button" class="prep-quiet" data-rq-restart>新一组题</button></div>`
            : `<p>全部答对！你的构词敏感度很扎实，可以继续挑战下一组。</p>` +
              `<div class="prep-q-footer"><button type="button" class="prep-q-next" data-rq-restart>新一组题</button></div>`
        }`;
      return;
    }

    const q = quizSet[quizIndex];
    host.innerHTML =
      `${progress}` +
      `<div class="lex-quiz-meta"><span class="dialect-kind">${escapeHTML(q.badge)}</span>` +
      `<span class="dialect-topic">${escapeHTML(q.root.label)}</span></div>` +
      `<div class="prep-q-text" tabindex="-1">第 ${quizIndex + 1} 题 · ${escapeHTML(q.prompt)}</div>` +
      `<div class="prep-options lex-quiz-options">${q.options
        .map(
          (o, idx) =>
            `<button type="button" class="prep-answer ${
              quizAnswered ? (o === q.answer ? 'correct' : o === quizChoice ? 'incorrect' : '') : ''
            }" data-rq-choice="${escapeHTML(o)}" ${quizAnswered ? 'disabled' : ''}>` +
            `<kbd class="lex-opt-num">${idx + 1}</kbd><span>${escapeHTML(o)}</span></button>`
        )
        .join('')}</div>` +
      `${
        quizAnswered
          ? `<div class="prep-feedback" role="status"><b>${
              quizChoice === q.answer ? '回答正确' : '正确答案：' + escapeHTML(q.answer)
            }</b>` +
            `${q.guide ? `<p>${escapeHTML(q.guide[0])}</p><p>${escapeHTML(q.guide[1])}</p><p class="lex-quiz-ex" lang="en">${escapeHTML(q.guide[2])}</p>` : ''}` +
            `</div><div class="prep-q-footer">` +
            `<button type="button" class="prep-quiet" data-rq-open-root="${escapeHTML(q.root.id)}">查看 ${escapeHTML(rootPretty(q.root))} 完整词族 ↗</button>` +
            `<button type="button" class="prep-q-next" data-rq-next>${quizIndex === n - 1 ? '查看成绩' : '下一题 →'}</button></div>`
          : ''
      }`;
  }

  function etymologyPanel(w) {
    const groups = rootsByWord.get(w.word) || [];
    const originalHint = w.etyHint || '';
    const hint = originalHint && (w.explain || '').includes(originalHint) ? '' : originalHint;
    const families = [...groups]
      .sort((a, b) => (rootKind(a) === 'root' ? 0 : rootKind(a) === 'prefix' ? 1 : 2) - (rootKind(b) === 'root' ? 0 : rootKind(b) === 'prefix' ? 1 : 2))
      .slice(0, 5)
      .map(r => {
        const related = (rootMembers.get(r.id) || r.words || [])
          .filter(x => x !== w.word && lookup.has(x))
          .sort((a, b) => (lookup.get(a).frequencyOrder || 1e9) - (lookup.get(b).frequencyOrder || 1e9))
          .slice(0, 10);
        return (
          `<div class="etym-family"><div class="etym-root"><button type="button" class="root-link etym-root-mark" data-open-root="${escapeHTML(r.id)}" title="查看 ${escapeHTML(r.id)} 的所有同根词">${escapeHTML(rootPretty(r))}</button>` +
          `<span><strong>${escapeHTML(r.label)}</strong><small>${escapeHTML(r.meaning)}</small></span></div>` +
          `${
            related.length
              ? `<div class="related-words">${related
                  .map(
                    x =>
                      `<button type="button" data-related-word="${escapeHTML(x)}" title="浏览 ${escapeHTML(x)}"><span>${escapeHTML(x)}</span><small>${escapeHTML(
                        (EDITORIAL.pairs[x]?.[1] || lookup.get(x).zhBrief || lookup.get(x).zh || '').split('\n')[0].slice(0, 38)
                      )}</small></button>`
                  )
                  .join('')}</div>`
              : ''
          }</div>`
        );
      })
      .join('');
    const c = MORPH_CASES[w.word];
    const caseDetail = c
      ? `<div class="morph-study"><div class="morph-study-head">词形拆解</div><div class="morph-study-parts">${c.segments
          .split(' + ')
          .map(part => `<span>${escapeHTML(part)}</span>`)
          .join('<b>+</b>')}</div><p>${escapeHTML(c.origin)}</p><div class="morph-study-tip"><strong>词义与用法</strong>${escapeHTML(c.note)}</div></div>`
      : '';
    if (!hint && !families && !caseDetail) return '';
    return (
      `<section class="etym-panel"><div class="minor-title etym-panel-title">词源与同根词族</div>` +
      `${caseDetail}${
        hint
          ? c
            ? `<details class="etym-source-details"><summary>词典中的补充词源说明</summary><p class="etym-note">${escapeHTML(hint)}</p></details>`
            : `<p class="etym-note">${escapeHTML(hint)}</p>`
          : ''
      }${families || ''}${!hint && !families ? '<p class="etym-empty">暂无已核对的离线词源。</p>' : ''}` +
      `<a class="etym-more" href="https://en.wiktionary.org/wiki/${encodeURIComponent(w.word)}" target="_blank" rel="noopener noreferrer">查看更完整的词源资料 <svg class="lex-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7m-8 0h8v8"/></svg></a></section>`
    );
  }

  function installRoots() {
    function bindRootQuery(id, refresh) {
      const el = $(id);
      let composing = false;
      el.addEventListener('compositionstart', () => {
        composing = true;
      });
      el.addEventListener('compositionend', () => {
        composing = false;
        refresh();
      });
      el.addEventListener('input', e => {
        if (!composing && !e.isComposing) refresh();
      });
      el.addEventListener('keydown', e => rootQueryKey(e, el, composing, refresh));
    }

    bindRootQuery('root-search', updateRootSearch);
    bindRootQuery('root-member-search', renderRootMembers);

    $('root-language').addEventListener('change', () => {
      activeRoot = '';
      renderRoots();
    });
    $('root-type').addEventListener('change', () => {
      rootCategory = $('root-type').value === 'all' ? '' : $('root-type').value;
      activeRoot = '';
      renderRoots();
    });
    $('root-index').addEventListener('click', e => {
      if (e.target.closest('[data-root-query-reset]')) {
        $('root-search').value = '';
        $('root-search').dispatchEvent(new Event('input', { bubbles: true }));
        $('root-search').focus();
        return;
      }
      if (e.target.closest('[data-root-all-reset]')) {
        rootSetCategory('');
        window.lexSearchClarity?.update();
        $('root-search').focus();
        return;
      }
      const b = e.target.closest('[data-root]');
      if (b) {
        rootListSnapshot = {
          category: rootCategory,
          type: $('root-type').value,
          language: $('root-language').value,
          query: $('root-search').value,
          id: b.dataset.root
        };
        openRoot(b.dataset.root);
      }
    });
    $('root-members').addEventListener('click', e => {
      if (e.target.closest('[data-root-member-reset]')) {
        $('root-member-search').value = '';
        $('root-member-search').dispatchEvent(new Event('input', { bubbles: true }));
        $('root-member-search').focus();
        return;
      }
      const b = e.target.closest('[data-related-word]');
      if (b) semanticOpenInline(b.dataset.relatedWord, b);
    });
    $('root-study-cases').addEventListener('click', e => {
      const b = e.target.closest('[data-related-word]');
      if (b) semanticOpenInline(b.dataset.relatedWord, b);
    });
    $('root-close').addEventListener('click', rootCloseDetail);
    $('root-trail').addEventListener('click', e => {
      const b = e.target.closest('[data-root-step]');
      if (!b) return;
      const step = b.dataset.rootStep;
      if (step === 'home') rootSetCategory('');
      else if (step === 'type') {
        rootListSnapshot = null;
        activeRoot = '';
        $('root-search').value = '';
        renderRoots();
      }
    });
    $('root-types').addEventListener('click', e => {
      const b = e.target.closest('[data-root-category]');
      if (b) rootSetCategory(b.dataset.rootCategory);
    });
    $('root-lesson').addEventListener('click', e => {
      const b = e.target.closest('[data-root-companion]');
      if (b) openRoot(b.dataset.rootCompanion);
    });
    $('root-study').addEventListener('click', () => {
      if (!activeRoot || !confirmStudyRestart()) return;
      onStartRootStudy(activeRoot, rootMembers.get(activeRoot) || []);
    });
    $('root-explore').addEventListener('click', () => {
      if (!activeRoot) return;
      const members = rootMembers.get(activeRoot) || [];
      rootReturnId = activeRoot;
      rootReturnName = '从「' + activeRoot + '」进入 · ' + members.length + ' 词';
      onExploreRoot(activeRoot, members);
      rootReturnShow();
    });
    $('root-origin-back').addEventListener('click', () => {
      if (!rootReturnId) return;
      const id = rootReturnId;
      rootReturnId = '';
      rootReturnShow();
      onClearRootBrowse();
      openRoot(id);
    });
    $('root-origin-dismiss').addEventListener('click', () => {
      rootReturnId = '';
      rootReturnShow();
    });

    // Quiz bindings
    $('root-quiz-toggle')?.addEventListener('click', () => {
      rootQuizMode = !rootQuizMode;
      renderRoots();
    });
    $('root-quiz-back')?.addEventListener('click', () => {
      rootQuizMode = false;
      renderRoots();
    });
    $('root-quiz-scope')?.addEventListener('change', () => startRootQuiz(false));
    $('root-quiz-restart')?.addEventListener('click', () => startRootQuiz(false));
    $('root-quiz-body')?.addEventListener('click', e => {
      const choice = e.target.closest('[data-rq-choice]');
      if (choice) {
        chooseRootQuiz(choice.dataset.rqChoice);
        return;
      }
      if (e.target.closest('[data-rq-next]')) {
        nextRootQuiz();
        return;
      }
      if (e.target.closest('[data-rq-retry]')) {
        startRootQuiz(true);
        return;
      }
      if (e.target.closest('[data-rq-restart]')) {
        startRootQuiz(false);
        return;
      }
      const openBtn = e.target.closest('[data-rq-open-root]');
      if (openBtn) {
        openRoot(openBtn.dataset.rqOpenRoot);
      }
    });

    document.addEventListener('keydown', e => {
      if (!rootQuizMode || $('roots-page')?.classList.contains('hidden')) return;
      if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea')) return;
      if (!quizAnswered && /^[1-4]$/.test(e.key)) {
        const q = quizSet[quizIndex];
        const opt = q?.options?.[Number(e.key) - 1];
        if (opt !== undefined) {
          e.preventDefault();
          chooseRootQuiz(opt);
        }
      } else if (quizAnswered && e.key === 'Enter') {
        e.preventDefault();
        nextRootQuiz();
      }
    });
  }

  return {
    getActiveRoot: () => activeRoot,
    setActiveRoot: v => {
      activeRoot = v;
    },
    getRootReturnId: () => rootReturnId,
    rootPretty,
    rootSyncSelect,
    renderRoots,
    renderRootDetail,
    renderRootMembers,
    openRoot,
    etymologyPanel,
    installRoots
  };
}
