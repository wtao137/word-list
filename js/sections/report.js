// Learning Report section: progress counters, D/F distribution charts, scale guides & CSV export

export function barHTML(count, head, fmt) {
  const mx = Math.max(1, ...count);
  return count
    .map(
      (v, i) =>
        `<div class="bar-row"><span class="bar-label">${head}${i + 1}</span>` +
        `<div class="bar-bg"><div class="bar-fill" style="width:${((v / mx) * 100).toFixed(1)}%"></div></div>` +
        `<span class="bar-num">${fmt(v)}</span></div>`
    )
    .join('');
}

export function reportCounts(data, readProgress, now = Date.now()) {
  let learned = 0;
  let review = 0;
  let stars = 0;
  let recCount = 0;
  let prodCount = 0;
  let prodDue = 0;
  const due = (seen, next) => !!seen && (!Number.isFinite(Number(next)) || Number(next || 0) <= now);
  for (const w of data) {
    const p = readProgress(w.word);
    if (p.stage >= 2) learned++;
    if (p.star) stars++;
    if (p.seen) recCount++;
    if (due(p.seen, p.next)) review++;
    if (p.productionSeen) prodCount++;
    if (due(p.productionSeen, p.productionNext)) prodDue++;
  }
  return { learned, review, stars, recCount, prodCount, prodDue };
}

export function dl(filename, text, type = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function createReportSection({
  words,
  FLIMIT,
  $,
  fmt,
  getP,
  getSection,
  getFiltered,
  dialectMainSpelling,
  dialectTypes,
  toast
}) {
  let reportDistribution = null;
  let reportProgressHTML = null;

  function renderReport() {
    const { learned, review, stars, recCount, prodCount, prodDue } = reportCounts(words, getP);
    const progressHTML =
      `<div class="row-bars">` +
      `<div class="bar-row">识别 · 有记录 <b>${fmt(recCount)}</b></div>` +
      `<div class="bar-row">识别 · 阶段 ≥ 2 <b>${fmt(learned)}</b></div>` +
      `<div class="bar-row">识别 · 到期 <b>${fmt(review)}</b></div>` +
      `<div class="bar-row">主动回忆 · 有评分 <b>${fmt(prodCount)}</b></div>` +
      `<div class="bar-row">主动回忆 · 到期 <b>${fmt(prodDue)}</b></div>` +
      `<div class="bar-row">收藏词 <b>${fmt(stars)}</b></div>` +
      `</div>`;
    if (progressHTML !== reportProgressHTML) {
      $('progress-stats').innerHTML = progressHTML;
      reportProgressHTML = progressHTML;
    }
    if (reportDistribution === words) return;
    const d = Array(10).fill(0);
    const f = Array(10).fill(0);
    for (const w of words) {
      d[w.level - 1]++;
      if (w.freqLevel) f[w.freqLevel - 1]++;
    }
    $('difficulty-bars').innerHTML = barHTML(d, 'D', fmt);
    $('frequency-bars').innerHTML = barHTML(f, 'F', fmt);
    $('freq-legend').innerHTML =
      FLIMIT.map((x, i) => `<em>F${i + 1}: ≤ ${fmt(x)} 页/次</em>`).join('') + '<em>F10: &gt; 12,000 页/次</em>';

    const dNames = ['非常基础', '基础日常', '常用进阶', '中等阅读', '学术入门', '较高难度', '高级阅读', '低频复杂', '非常高阶', '极高难度'];
    const dDesc = [
      '极常见且简短',
      '高频日常及书面语',
      '常见阅读与交流',
      '一般书面阅读所需',
      '学术、论述与专业语境',
      '较长或较低频的表达',
      '更复杂的正式表达',
      '需要较多阅读积累',
      '高度专业或相对生僻',
      '长而罕见，往往需专门学习'
    ];
    const fNames = ['极高频', '很高频', '高频', '较高频', '中高频', '中频', '中低频', '较低频', '低频', '非常罕见'];
    const fIntervals = ['1–8', '9–25', '26–60', '61–150', '151–350', '351–850', '851–2,000', '2,001–5,000', '5,001–12,000', '超过 12,000'];

    $('difficulty-guide').innerHTML = d
      .map(
        (n, i) =>
          `<div class="scale-item"><div class="scale-key">D${i + 1}</div><div><strong>${dNames[i]}</strong><p>${dDesc[i]}</p></div><span class="scale-count">${fmt(n)} 词</span></div>`
      )
      .join('');
    $('frequency-guide').innerHTML = f
      .map(
        (n, i) =>
          `<div class="scale-item"><div class="scale-key">F${i + 1}</div><div><strong>${fNames[i]}</strong><p>约每 ${fIntervals[i]} 页出现一次</p></div><span class="scale-count">${fmt(n)} 词</span></div>`
      )
      .join('');
    reportDistribution = words;
  }

  function exportCSV() {
    const arr = ['all', 'core', 'va', 'saved', 'group-words'].includes(getSection()) ? getFiltered() : words;
    const fields = [
      'word', 'pos', 'zh', 'zhBrief', 'ipa', 'definition', 'explain', 'glosses', 'example',
      'level', 'freqLevel', 'freqPages', 'va', 'vaOrder', 'bookPronunciation', 'bookDefinition',
      'bookExplanation', 'bookPage', 'core', 'origin', 'ukSpelling', 'usSpelling', 'ukUsDifferenceTypes'
    ];
    const lines = [fields.join(',')];
    for (const w of arr) {
      lines.push(
        fields
          .map(
            k =>
              '"' +
              String(
                k === 'ukSpelling'
                  ? dialectMainSpelling(w)?.uk || ''
                  : k === 'usSpelling'
                    ? dialectMainSpelling(w)?.us || ''
                    : k === 'ukUsDifferenceTypes'
                      ? dialectTypes(w).join('; ')
                      : Array.isArray(w[k])
                        ? w[k].join('; ')
                        : w[k] ?? ''
              ).replaceAll('"', '""') +
              '"'
          )
          .join(',')
      );
    }
    dl('Lexicon-vocabulary.csv', '\ufeff' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    toast(`导出了 ${fmt(arr.length)} 个词条`);
  }

  return {
    report: renderReport,
    csv: exportCSV
  };
}
