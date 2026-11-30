// Vocabulary Analytics section: Personal mastery KPIs, Exam coverage, F1–F10 mastery, and interactive D × F matrix

const EXAM_LISTS = [
  { key: 'core', label: '托福精选', sub: '学术核心', match: w => !!w.core, action: { origin: 'core' } },
  { key: 'va', label: 'Verbal Advantage', sub: 'Level 1–10', match: w => !!w.va, action: { origin: 'va' } },
  { key: '中', label: '中考词汇', sub: '初中阶段', match: w => (w.examTags || []).includes('中'), action: { group: 'cn-junior' } },
  { key: '高', label: '高考词汇', sub: '高中阶段', match: w => (w.examTags || []).includes('高'), action: { group: 'cn-high' } },
  { key: '四', label: 'CET-4 四级', sub: '大学基础', match: w => (w.examTags || []).includes('四'), action: { group: 'cet4' } },
  { key: '六', label: 'CET-6 六级', sub: '大学进阶', match: w => (w.examTags || []).includes('六'), action: { group: 'cet6' } },
  { key: '研', label: '考研英语', sub: '研究生入学', match: w => (w.examTags || []).includes('研'), action: { group: 'postgrad' } },
  { key: '托', label: 'TOEFL 托福', sub: '北美学术', match: w => (w.examTags || []).includes('托'), action: { group: 'toefl' } },
  { key: '雅', label: 'IELTS 雅思', sub: '国际学术', match: w => (w.examTags || []).includes('雅'), action: { group: 'ielts' } },
  { key: '宝', label: 'GRE 词汇', sub: '高阶学术', match: w => (w.examTags || []).includes('宝'), action: { group: 'gre' } }
];

const FREQ_NAMES = ['极高频', '很高频', '高频', '较高频', '中高频', '中频', '中低频', '较低频', '低频', '罕见'];

function heatmapInk(c, palette) {
  const [a, b] = palette;
  if (!a || !b || a[0] !== '#' || b[0] !== '#') return '#111827';
  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
  const t = Math.round(12 + c * 83) / 100;
  const x = rgb(a);
  const y = rgb(b);
  const lum = x
    .map((v, i) => {
      const s = (v * t + y[i] * (1 - t)) / 255;
      return (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i];
    })
    .reduce((v, w) => v + w, 0);
  return lum > 0.1791288 ? '#111827' : '#ffffff';
}

export function createAnalyticsSection({ words, EDITORIAL, getP, $, fmt, onFilterExam, onFilterFreq }) {
  const analysisWordCache = new Map();
  let listenersBound = false;

  function getAnalysisWords() {
    const s = $('analysis-scope')?.value || 'all';
    if (!analysisWordCache.has(s)) {
      analysisWordCache.set(
        s,
        words.filter(w => s === 'all' || (s === 'core' && w.core) || (s === 'va' && w.va) || (s === 'reading' && !w.core && !w.va))
      );
    }
    return analysisWordCache.get(s);
  }

  function bindInteractiveHandlers() {
    if (listenersBound) return;
    listenersBound = true;
    $('exam-coverage-list')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-exam-key]');
      if (!btn || !onFilterExam) return;
      const spec = EXAM_LISTS.find(x => x.key === btn.dataset.examKey);
      if (spec) onFilterExam(spec.action);
    });
    $('average-difficulty')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-freq-band]');
      if (!btn || !onFilterFreq) return;
      onFilterFreq(btn.dataset.freqBand);
    });
  }

  function renderAnalysis() {
    bindInteractiveHandlers();
    const a = getAnalysisWords();
    const pairs = EDITORIAL?.pairs || {};
    const now = Date.now();
    const style = getComputedStyle(document.documentElement);
    const palette = [style.getPropertyValue('--learn-chart-3').trim(), style.getPropertyValue('--learn-inset').trim()];

    let mastered = 0;
    let dueCount = 0;
    let starred = 0;
    let curatedCount = 0;
    let coreFreqTotal = 0;
    let coreFreqMastered = 0;

    for (const w of a) {
      const p = getP(w.word);
      const isMastered = p.stage >= 2;
      if (isMastered) mastered++;
      if (p.star) starred++;
      if (p.seen && (!Number.isFinite(Number(p.next)) || Number(p.next || 0) <= now)) dueCount++;
      if (pairs[w.word]) curatedCount++;
      if (w.freqLevel && w.freqLevel <= 3) {
        coreFreqTotal++;
        if (isMastered) coreFreqMastered++;
      }
    }

    const masteryPct = a.length ? ((mastered / a.length) * 100).toFixed(1) : '0.0';
    const coreFreqPct = coreFreqTotal ? ((coreFreqMastered / coreFreqTotal) * 100).toFixed(1) : '0.0';

    $('analysis-metrics').innerHTML =
      `<div class="analysis-kpi"><span class="kpi-label">纳入词汇</span><span class="kpi-value">${fmt(a.length)}</span><span class="kpi-sub">含英中精释 ${fmt(curatedCount)} 词</span></div>` +
      `<div class="analysis-kpi"><span class="kpi-label">已掌握（阶段 ≥ 2）</span><span class="kpi-value">${fmt(mastered)}</span><span class="kpi-sub">占当前范围 ${masteryPct}%</span></div>` +
      `<div class="analysis-kpi"><span class="kpi-label">高频核心（F1–F3）</span><span class="kpi-value">${coreFreqPct}%</span><span class="kpi-sub">${fmt(coreFreqMastered)} / ${fmt(coreFreqTotal)} 词已掌握</span></div>` +
      `<div class="analysis-kpi"><span class="kpi-label">待复习 / 我的收藏</span><span class="kpi-value">${fmt(dueCount)} / ${fmt(starred)}</span><span class="kpi-sub">当前范围到期与星标词</span></div>`;

    // Exam & Goal coverage bars
    const examHost = $('exam-coverage-list');
    if (examHost) {
      examHost.innerHTML = EXAM_LISTS.map(ex => {
        const list = words.filter(ex.match);
        if (!list.length) return '';
        let known = 0;
        for (const w of list) if (getP(w.word).stage >= 2) known++;
        const pct = (known / list.length) * 100;
        return (
          `<button type="button" class="exam-cov-row" data-exam-key="${ex.key}">` +
          `<span class="exam-cov-name"><strong>${ex.label}</strong><small>${ex.sub}</small></span>` +
          `<span class="exam-cov-track"><span class="exam-cov-fill" style="width:${pct.toFixed(1)}%"></span></span>` +
          `<span class="exam-cov-stat">${fmt(known)} / ${fmt(list.length)}<em>${pct.toFixed(1)}%</em></span>` +
          `</button>`
        );
      }).join('');
    }

    // D × F Interactive Heatmap
    const valid = a.filter(w => w.freqLevel > 0 && w.freqPages > 0);
    const counts = Array.from({ length: 10 }, () => Array(10).fill(0));
    for (const w of valid) counts[w.level - 1][w.freqLevel - 1]++;
    const max = Math.max(1, ...counts.flat());
    let heat =
      '<div class="heatmap-grid"><span class="heatmap-axis corner">D / F</span>' +
      Array.from({ length: 10 }, (_, j) => `<span class="heatmap-axis">F${j + 1}</span>`).join('');
    for (let i = 9; i >= 0; i--) {
      heat += `<span class="heatmap-axis">D${i + 1}</span>`;
      for (let j = 0; j < 10; j++) {
        const n = counts[i][j];
        const c = Math.log1p(n) / Math.log1p(max);
        const bg = `color-mix(in srgb,var(--learn-chart-3) ${Math.round(12 + c * 83)}%,var(--learn-inset))`;
        const foreground = heatmapInk(c, palette);
        heat += `<button type="button" class="heatmap-cell" data-d="${i + 1}" data-f="${j + 1}" title="D${i + 1} × F${j + 1} · ${fmt(n)} 词 · 点击筛选" ${n === 0 ? '' : 'style="background:' + bg + ';color:' + foreground + '"'} ${n === 0 ? 'disabled' : ''}>${n ? fmt(n) : '·'}</button>`;
      }
    }
    heat += '</div>';
    $('correlation-heatmap').innerHTML = heat;

    let best = 0;
    let bx = 0;
    let by = 0;
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 10; j++) {
        if (counts[i][j] > best) {
          best = counts[i][j];
          bx = i + 1;
          by = j + 1;
        }
      }
    }
    $('heatmap-note').textContent = `最集中区域：${best ? 'D' + bx + ' × F' + by + '（' + fmt(best) + ' 词）' : '暂无频率数据'}。点击任意非空格子可立即跳转筛选该区间词汇。`;

    // F1–F10 Mastery Distribution
    let freqHTML = '';
    for (let f = 1; f <= 10; f++) {
      const arr = valid.filter(w => w.freqLevel === f);
      let known = 0;
      for (const w of arr) if (getP(w.word).stage >= 2) known++;
      const pct = arr.length ? (known / arr.length) * 100 : 0;
      freqHTML +=
        `<button type="button" class="freq-band-row" data-freq-band="${f}" title="浏览 F${f} ${FREQ_NAMES[f - 1]}词汇">` +
        `<span class="freq-band-tag">F${f}</span>` +
        `<span class="freq-band-name">${FREQ_NAMES[f - 1]}</span>` +
        `<span class="average-track"><span class="average-fill" style="width:${pct.toFixed(1)}%"></span></span>` +
        `<span class="average-count">${fmt(known)} / ${fmt(arr.length)}</span>` +
        `</button>`;
    }
    $('average-difficulty').innerHTML = freqHTML;

    // Corpus Source Summary
    const groups = [
      ['托福精选', a.filter(w => w.core)],
      ['Verbal Advantage', a.filter(w => !w.core && w.va)],
      ['阅读拓展', a.filter(w => !w.core && !w.va)]
    ];
    $('group-comparison').innerHTML =
      '<div class="group-row group-head"><span>类别</span><span>词数</span><span>精释数</span><span>平均难度</span></div>' +
      groups
        .map(([name, g]) => {
          const curN = g.filter(w => pairs[w.word]).length;
          const avgD = g.length ? 'D' + (g.reduce((s, w) => s + w.level, 0) / g.length).toFixed(1) : '—';
          return `<div class="group-row"><strong>${name}</strong><span>${fmt(g.length)}</span><span>${fmt(curN)}</span><span>${avgD}</span></div>`;
        })
        .join('');
  }

  return {
    getAnalysisWords,
    renderAnalysis
  };
}
