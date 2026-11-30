// Prepositions & collocations section

export function createPrepositionsSection({ data, $, lookup, normalizeQuery, escapeHTML, navigate, openLinkedWord }) {
  const { preps: PREPS, contrasts: PREP_CONTRASTS, collocations: PREP_COLLS, questions: PREP_QUESTIONS, deep: PREP_DEEP } = data;

  let prepTab = 'map';
  let prepCat = '全部';
  let prepWord = 'in';
  let prepCollCat = '全部';
  let prepReturn = false;
  let prepSet = [];
  let prepIndex = 0;
  let prepScore = 0;
  let prepAnswered = false;
  let prepChoice = '';
  let prepMisses = [];
  let prepRetry = false;
  const prepRenderedHTML = new WeakMap();

  function prepUpdateHTML(host, html) {
    if (prepRenderedHTML.get(host) === html) return false;
    host.innerHTML = html;
    prepRenderedHTML.set(host, html);
    return true;
  }

  function prepSetSelection(host, selector, key, value, css) {
    for (const b of host.querySelectorAll(selector)) {
      const yes = b.dataset[key] === value;
      b.classList.toggle(css, yes);
      b.setAttribute('aria-pressed', String(yes));
    }
  }

  function prepQueryMatches(query, primary, all) {
    const q = normalizeQuery(query);
    if (!q) return true;
    const corpus = `${normalizeQuery(primary)} ${normalizeQuery(all)}`;
    return q.split(' ').every(token => corpus.includes(token));
  }

  function prepSearchBind(input, render) {
    let composing = false;
    input.addEventListener('compositionstart', () => {
      composing = true;
    });
    input.addEventListener('compositionend', () => {
      composing = false;
      render();
    });
    input.addEventListener('input', e => {
      if (!composing && !e.isComposing) render();
    });
  }

  function renderPrepMap() {
    const cats = ['全部', '空间', '时间', '方向', '方式', '抽象'];
    const categories = $('prep-categories');
    prepUpdateHTML(categories, cats.map(c => `<button type="button" data-pcat="${c}">${c}</button>`).join(''));
    prepSetSelection(categories, '[data-pcat]', 'pcat', prepCat, 'selected');
    const q = normalizeQuery($('prep-search').value);
    const arr = PREPS.filter(
      p =>
        (prepCat === '全部' || p.cat === prepCat) &&
        prepQueryMatches(q, `${p.word} ${p.patterns}`, `${p.word} ${p.concept} ${p.definition} ${p.patterns} ${p.example} ${p.translation}`)
    );
    if (q) arr.sort((a, b) => Number(b.word === q) - Number(a.word === q));
    $('prep-map-count').textContent = `${arr.length} / ${PREPS.length} 项`;
    if (!arr.some(p => p.word === prepWord)) prepWord = arr[0]?.word || '';
    const index = $('prep-index');
    prepUpdateHTML(
      index,
      arr.length
        ? arr
            .map(
              p =>
                `<button type="button" class="prep-word" data-pword="${escapeHTML(p.word)}"><strong>${escapeHTML(
                  p.word
                )}</strong><small>${escapeHTML(p.concept)}</small></button>`
            )
            .join('')
        : '<div class="prep-empty">没有匹配的介词。</div>'
    );
    prepSetSelection(index, '[data-pword]', 'pword', prepWord, 'active');
    const p = PREPS.find(x => x.word === prepWord);
    if (!p) {
      prepUpdateHTML($('prep-detail'), '<div class="prep-empty">请修改搜索词或类别。</div>');
      return;
    }
    const known = lookup.has(p.word);
    prepUpdateHTML(
      $('prep-detail'),
      `<div class="prep-detail-top"><div><div class="prep-kicker">${escapeHTML(p.cat)} · 核心语义</div><h3>${escapeHTML(
        p.word
      )}</h3><div class="prep-concept">${escapeHTML(p.concept)}</div></div>${
        known ? `<button class="prep-word-link" data-popword="${escapeHTML(p.word)}">词典详情 ↗</button>` : ''
      }</div><p class="prep-definition">${escapeHTML(p.definition)}</p><div class="prep-usage"><b>语境例句</b><q>${escapeHTML(
        p.example
      )}</q><div class="prep-translation">${escapeHTML(p.translation)}</div></div><div class="prep-patterns"><b>常用结构：</b>${escapeHTML(
        p.patterns
      )}</div>${
        PREP_DEEP[p.word]
          ? `<div class="prep-deep-head">语义延伸</div><div class="prep-deep-grid">${PREP_DEEP[p.word]
              .map(
                a =>
                  `<article class="prep-deep-card"><strong>${escapeHTML(a[0])}</strong><em>${escapeHTML(
                    a[1]
                  )}</em><span>${escapeHTML(a[2])}</span><p>${escapeHTML(a[3])}</p></article>`
              )
              .join('')}</div>`
          : ''
      }<div class="prep-link-row"><button class="prep-quiet" data-pjump="contrast" data-pquery="${escapeHTML(
        p.word
      )}">相关辨析 →</button><button class="prep-quiet" data-pjump="collocation" data-pquery="${escapeHTML(
        p.word
      )}">相关搭配 →</button></div>`
    );
  }

  function contrastLinks(label) {
    const s = new Set();
    const chunks = label.toLowerCase().match(/[a-z]+/g) || [];
    for (const c of chunks) {
      if (lookup.has(c) && !['of', 'a', 'the', 'and', 'to'].includes(c)) s.add(c);
    }
    return [...s]
      .slice(0, 5)
      .map(w => `<button data-popword="${escapeHTML(w)}">${escapeHTML(w)} ↗</button>`)
      .join('');
  }

  function renderPrepContrast() {
    const q = $('prep-contrast-search').value;
    const arr = PREP_CONTRASTS.filter(p =>
      prepQueryMatches(q, p.label, `${p.label} ${p.principle} ${p.pitfall} ${p.example} ${p.translation}`)
    );
    $('prep-contrast-count').textContent = `${arr.length} / ${PREP_CONTRASTS.length} 组`;
    prepUpdateHTML(
      $('prep-contrast-list'),
      arr
        .map(
          p =>
            `<article class="prep-compare"><h3>${escapeHTML(p.label)}</h3><p>${escapeHTML(
              p.principle
            )}</p><blockquote>${escapeHTML(p.example)}<small>${escapeHTML(
              p.translation
            )}</small></blockquote><div class="prep-pitfall"><b>容易误用</b>${escapeHTML(
              p.pitfall
            )}</div><div class="prep-compare-links">${contrastLinks(p.label)}</div></article>`
        )
        .join('') || '<p class="prep-empty">没有找到辨析内容。</p>'
    );
  }

  function renderPrepCollocation() {
    const categories = $('prep-collocation-types');
    prepUpdateHTML(
      categories,
      ['全部', '动词', '形容词', '名词', '固定表达'].map(c => `<button type="button" data-pcoll="${c}">${c}</button>`).join('')
    );
    prepSetSelection(categories, '[data-pcoll]', 'pcoll', prepCollCat, 'selected');
    const q = $('prep-collocation-search').value;
    const arr = PREP_COLLS.filter(
      p =>
        (prepCollCat === '全部' || p.cat === prepCollCat) &&
        prepQueryMatches(q, p.pattern, `${p.pattern} ${p.example} ${p.translation} ${p.note}`)
    );
    $('prep-collocation-count').textContent = `${arr.length} / ${PREP_COLLS.length} 组`;
    prepUpdateHTML(
      $('prep-collocation-list'),
      arr
        .map(
          p =>
            `<article class="prep-collocation"><div class="prep-kicker">${escapeHTML(
              p.cat
            )} · COLLOCATION</div><h3>${escapeHTML(p.pattern)}</h3><p class="prep-coll-example">${escapeHTML(
              p.example
            )}</p><p>${escapeHTML(p.translation)}</p><div class="prep-coll-note">${escapeHTML(p.note)}</div></article>`
        )
        .join('') || '<p class="prep-empty">没有匹配的搭配。</p>'
    );
  }

  function setPrepTab(t) {
    prepTab = t;
    document.querySelectorAll('[data-prep-tab]').forEach(b => {
      const yes = b.dataset.prepTab === t;
      b.classList.toggle('selected', yes);
      b.setAttribute('aria-selected', String(yes));
    });
    for (const x of ['map', 'contrast', 'collocation', 'practice']) {
      $('prep-' + x + '-pane').classList.toggle('hidden', x !== t);
    }
    if (t === 'map') renderPrepMap();
    else if (t === 'contrast') renderPrepContrast();
    else if (t === 'collocation') renderPrepCollocation();
    else if (!prepSet.length) startPrepQuiz();
    else renderPrepQuiz();
  }

  function openPrep(word = 'in', tab = 'map') {
    prepReturn = false;
    prepWord = PREPS.find(p => p.word === word)?.word || 'in';
    prepCat = '全部';
    $('prep-search').value = '';
    if (tab === 'contrast') $('prep-contrast-search').value = word;
    if (tab === 'collocation') $('prep-collocation-search').value = word;
    navigate('prepositions');
    setPrepTab(tab);
  }

  function prepShuffle(items, rng = Math.random) {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startPrepQuiz(retry = false) {
    const pool = retry ? prepMisses : PREP_QUESTIONS;
    if (!pool.length) return;
    prepSet = prepShuffle(pool)
      .slice(0, 10)
      .map(q => ({ ...q, options: prepShuffle(q.options) }));
    prepIndex = 0;
    prepScore = 0;
    prepAnswered = false;
    prepChoice = '';
    prepMisses = [];
    prepRetry = retry;
    renderPrepQuiz();
  }

  function prepChoose(value) {
    const q = prepSet[prepIndex];
    if (!q || prepAnswered || !q.options.includes(value)) return false;
    prepChoice = value;
    prepAnswered = true;
    if (value === q.answer) prepScore++;
    else prepMisses.push(q);
    renderPrepQuiz();
    $('prep-quiz').querySelector('[data-pnext]')?.focus({ preventScroll: true });
    return true;
  }

  function prepNext() {
    if (!prepAnswered || prepIndex >= prepSet.length) return false;
    prepIndex++;
    prepAnswered = false;
    prepChoice = '';
    renderPrepQuiz();
    $('prep-quiz').querySelector('[data-prep-question], [data-preset]')?.focus({ preventScroll: true });
    return true;
  }

  function renderPrepQuiz() {
    const el = $('prep-quiz');
    if (!prepSet.length) {
      startPrepQuiz();
      return;
    }
    const n = prepSet.length;
    const done = Math.min(n, prepIndex + Number(prepAnswered));
    const progress = `<div class="prep-q-progress" role="status">${
      prepRetry ? '错题回练 · ' : ''
    }已完成 ${done} / ${n} · 答对 ${prepScore} 题</div><progress class="w-full h-2 mb-3" aria-label="介词练习进度" value="${done}" max="${n}"></progress>`;
    if (prepIndex === n) {
      el.innerHTML = `${progress}<div class="prep-kicker">COMPLETED</div><div class="prep-q-text">练习完成 · ${prepScore} / ${n} 题正确</div>${
        prepMisses.length
          ? `<p>本轮有 ${prepMisses.length} 道错题。可重新练习这些题，选项将重新排列。</p><div class="prep-q-footer"><button type="button" class="prep-q-next" data-pretry>回练错题（${prepMisses.length}）</button></div><div class="prep-link-row"><button type="button" class="prep-quiet" data-preset>新一组题</button></div>`
          : '<p>本轮全部答对。可以继续抽取新一组题。</p><button type="button" class="prep-quiet" data-preset>新一组题</button>'
      }<p class="prep-small-info">错题回练仅限本次页面会话，不计入正式间隔复习。</p>`;
      return;
    }
    const q = prepSet[prepIndex];
    el.innerHTML = `${progress}<div class="prep-q-text" tabindex="-1" data-prep-question>第 ${
      prepIndex + 1
    } 题 · ${escapeHTML(q.q)}</div><div class="prep-options">${q.options
      .map(
        o =>
          `<button type="button" class="prep-answer ${
            prepAnswered ? (o === q.answer ? 'correct' : o === prepChoice ? 'incorrect' : '') : ''
          }" data-pchoice="${escapeHTML(o)}" ${prepAnswered ? 'disabled' : ''}>${escapeHTML(o)}</button>`
      )
      .join('')}</div>${
      prepAnswered
        ? `<div class="prep-feedback" role="status"><b>${
            prepChoice === q.answer ? '回答正确' : '正确答案：' + escapeHTML(q.answer)
          }</b>${
            prepChoice !== q.answer ? `<p>你的选择：${escapeHTML(prepChoice)}</p>` : ''
          }<p>${escapeHTML(q.q.replace('___', q.answer))}</p><p>${escapeHTML(
            q.why
          )}</p></div><div class="prep-q-footer"><button type="button" class="prep-q-next" data-pnext>${
            prepIndex === n - 1 ? '查看成绩' : '下一题 →'
          }</button></div>`
        : ''
    }`;
  }

  function prepEntryPanel(w) {
    const p = PREPS.find(x => x.word === w.word);
    if (!p) return '';
    return `<div class="prep-entry-note"><strong>PREPOSITION · ${escapeHTML(p.concept)}</strong><p>${escapeHTML(
      p.definition
    )}</p><p><em>${escapeHTML(p.example)}</em> · ${escapeHTML(
      p.translation
    )}</p><button data-popen="${escapeHTML(w.word)}">打开介词专题 →</button></div>`;
  }

  function installPrepositions() {
    document.querySelectorAll('[data-prep-tab]').forEach(b => b.addEventListener('click', () => setPrepTab(b.dataset.prepTab)));
    prepSearchBind($('prep-search'), renderPrepMap);
    prepSearchBind($('prep-contrast-search'), renderPrepContrast);
    prepSearchBind($('prep-collocation-search'), renderPrepCollocation);
    $('prep-quiz-restart').addEventListener('click', () => {
      if (
        prepSet.length &&
        prepIndex < prepSet.length &&
        (prepIndex > 0 || prepAnswered) &&
        !confirm('重新出题将结束当前练习，是否继续？')
      ) {
        return;
      }
      startPrepQuiz();
    });
    $('prep-return-button').addEventListener('click', () => {
      prepReturn = false;
      navigate('prepositions');
      setPrepTab(prepTab);
    });
    $('prep-return-dismiss').addEventListener('click', () => {
      prepReturn = false;
      $('prep-return').classList.add('hidden');
    });
    document.addEventListener(
      'click',
      e => {
        const b = e.target.closest(
          '[data-pcat],[data-pword],[data-pcoll],[data-popword],[data-popen],[data-pjump],[data-pchoice],[data-pnext],[data-preset],[data-pretry]'
        );
        if (!b) return;
        if (b.dataset.pcat) {
          prepCat = b.dataset.pcat;
          renderPrepMap();
        } else if (b.dataset.pword) {
          prepWord = b.dataset.pword;
          renderPrepMap();
        } else if (b.dataset.pcoll) {
          prepCollCat = b.dataset.pcoll;
          renderPrepCollocation();
        } else if (b.dataset.popword) {
          e.stopPropagation();
          prepReturn = true;
          openLinkedWord(b.dataset.popword);
        } else if (b.dataset.popen) {
          e.stopPropagation();
          openPrep(b.dataset.popen);
        } else if (b.dataset.pjump) {
          if (b.dataset.pjump === 'contrast') $('prep-contrast-search').value = b.dataset.pquery;
          else $('prep-collocation-search').value = b.dataset.pquery;
          setPrepTab(b.dataset.pjump);
        } else if (b.dataset.pchoice !== undefined) {
          prepChoose(b.dataset.pchoice);
        } else if (b.hasAttribute('data-pnext')) {
          prepNext();
        } else if (b.hasAttribute('data-pretry')) {
          if (prepIndex === prepSet.length) startPrepQuiz(true);
        } else if (b.hasAttribute('data-preset')) {
          startPrepQuiz();
        }
      },
      true
    );

    document.addEventListener('keydown', e => {
      if (prepTab !== 'practice' || $('prepositions-page')?.classList.contains('hidden')) return;
      if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea')) return;
      if (!prepAnswered && /^[1-4]$/.test(e.key)) {
        const q = prepSet[prepIndex];
        const opt = q?.options?.[Number(e.key) - 1];
        if (opt !== undefined) {
          e.preventDefault();
          prepChoose(opt);
        }
      } else if (prepAnswered && e.key === 'Enter') {
        e.preventDefault();
        prepNext();
      }
    });
  }

  return {
    getPrepTab: () => prepTab,
    setPrepTab,
    getPrepReturn: () => prepReturn,
    setPrepReturn: v => {
      prepReturn = v;
    },
    prepEntryPanel,
    installPrepositions
  };
}
