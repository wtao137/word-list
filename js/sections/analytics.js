// Vocabulary Analytics section: D × F heatmap, scatter plot, Pearson/Spearman correlation

function pearson(xs, ys) {
  const n = xs.length;
  if (n < 2) return NaN;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : NaN;
}

function rankValues(vals) {
  const pairs = vals.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const ranks = new Array(vals.length);
  for (let i = 0; i < pairs.length; ) {
    let j = i;
    while (j + 1 < pairs.length && pairs[j + 1][0] === pairs[i][0]) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[pairs[k][1]] = avg;
    i = j + 1;
  }
  return ranks;
}

function heatmapInk(c, palette) {
  const [a, b] = palette;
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

function correlationDirection(r) {
  if (!Number.isFinite(r)) return '当前范围的数据不足或等级没有变化，无法计算相关系数。';
  if (Math.abs(r) < 0.0005) return '当前范围的线性相关接近零。';
  return r > 0 ? '当前范围内，D 与 F 等级呈正线性相关。' : '当前范围内，D 与 F 等级呈负线性相关。';
}

export function createAnalyticsSection({ words, $, fmt }) {
  const analysisWordCache = new Map();
  let scatterRendered;
  let analysisRenderedKey;

  function getAnalysisWords() {
    const s = $('analysis-scope').value;
    if (!analysisWordCache.has(s)) {
      analysisWordCache.set(
        s,
        words.filter(w => s === 'all' || (s === 'core' && w.core) || (s === 'va' && w.va) || (s === 'reading' && !w.core && !w.va))
      );
    }
    return analysisWordCache.get(s);
  }

  function drawScatter(data) {
    const el = $('correlation-scatter');
    if (!el) return;
    const css = el.getBoundingClientRect();
    const width = Math.max(300, css.width || 500);
    const height = Math.max(240, css.height || 320);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const themeColors = getComputedStyle(document.documentElement);
    const colors = ['--lx-sub', '--lx-rule-strong', '--lx-blue'].map(k => themeColors.getPropertyValue(k).trim());
    const key = JSON.stringify([width, height, ratio, ...colors]);
    if (
      scatterRendered?.data === data &&
      scatterRendered.key === key &&
      el.width === Math.round(width * ratio) &&
      el.height === Math.round(height * ratio)
    ) {
      return;
    }
    el.width = Math.round(width * ratio);
    el.height = Math.round(height * ratio);
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.clearRect(0, 0, width, height);
    const x0 = 45;
    const y0 = 10;
    const W = width - 58;
    const H = height - 51;
    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.lineWidth = 1;
    ctx.fillStyle = colors[0];
    ctx.strokeStyle = colors[1];
    for (let d = 1; d <= 10; d++) {
      const y = y0 + (H * (10 - d)) / 9;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + W, y);
      ctx.stroke();
      ctx.fillText('D' + d, 6, y + 4);
    }
    const sup = { 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶' };
    for (let t = 0; t <= 6; t++) {
      const x = x0 + (W * t) / 6;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y0 + H);
      ctx.stroke();
      ctx.fillText(t ? '10' + sup[t] : '1', x - 7, y0 + H + 18);
    }
    const valid = data.filter(w => w.freqPages > 0);
    const sample = valid.length > 8000 ? valid.filter((_, i) => i % Math.ceil(valid.length / 8000) === 0) : valid;
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = colors[2];
    for (const w of sample) {
      const x = x0 + (Math.max(0, Math.min(6, Math.log10(w.freqPages))) / 6) * W;
      const y = y0 + (H * (10 - w.level)) / 9;
      const jitter = ((((w.word.length * 37 + w.word.charCodeAt(0) * 7) % 37) - 18) / 18) * 3;
      ctx.beginPath();
      ctx.arc(x, y + jitter, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    scatterRendered = { data, key };
  }

  function renderAnalysis() {
    const a = getAnalysisWords();
    const style = getComputedStyle(document.documentElement);
    const palette = [style.getPropertyValue('--learn-chart-3').trim(), style.getPropertyValue('--learn-inset').trim()];
    const key = JSON.stringify([$('analysis-scope').value, ...palette]);
    if (key === analysisRenderedKey) {
      drawScatter(a);
      return;
    }
    const valid = a.filter(w => w.freqLevel > 0 && w.freqPages > 0);
    const ds = valid.map(w => w.level);
    const fs = valid.map(w => w.freqLevel);
    const logs = valid.map(w => Math.log10(w.freqPages));
    const r = pearson(ds, fs);
    const rLog = pearson(ds, logs);
    const rho = pearson(rankValues(ds), rankValues(fs));
    const fmtR = n => (Number.isFinite(n) ? n.toFixed(3) : '—');

    $('analysis-metrics').innerHTML =
      `<div class="analysis-kpi"><span class="kpi-label">纳入词汇</span><span class="kpi-value">${fmt(a.length)}</span><span class="kpi-sub">其中 ${fmt(valid.length)} 条有可用频率</span></div>` +
      `<div class="analysis-kpi"><span class="kpi-label">Pearson · D 与 F</span><span class="kpi-value">${fmtR(r)}</span><span class="kpi-sub">十级序数变量的线性相关</span></div>` +
      `<div class="analysis-kpi"><span class="kpi-label">Spearman · D 与 F</span><span class="kpi-value">${fmtR(rho)}</span><span class="kpi-sub">并列等级使用平均秩</span></div>` +
      `<div class="analysis-kpi"><span class="kpi-label">Pearson · D 与 log₁₀(N)</span><span class="kpi-value">${fmtR(rLog)}</span><span class="kpi-sub">N = 平均出现间隔页数</span></div>`;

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
    $('heatmap-note').textContent = `最多的组合：${best ? 'D' + bx + ' × F' + by + '（' + fmt(best) + ' 词）' : '无可用频率数据'}。无词频数据的 ${fmt(a.length - valid.length)} 词未纳入热力图与相关系数。`;

    let avg = '';
    for (let f = 1; f <= 10; f++) {
      const arr = valid.filter(w => w.freqLevel === f);
      const v = arr.length ? arr.reduce((s, w) => s + w.level, 0) / arr.length : 0;
      avg += `<div class="average-row"><strong>F${f}</strong><div class="average-track"><div class="average-fill" style="width:${((v / 10) * 100).toFixed(2)}%"></div></div><strong>${v ? v.toFixed(2) : '—'}</strong><span class="average-count">${fmt(arr.length)} 词</span></div>`;
    }
    $('average-difficulty').innerHTML = avg;

    const groups = [
      ['托福精选', a.filter(w => w.core)],
      ['Verbal Advantage', a.filter(w => !w.core && w.va)],
      ['阅读拓展', a.filter(w => !w.core && !w.va)]
    ];
    $('group-comparison').innerHTML =
      '<div class="group-row group-head"><span>类别</span><span>词数</span><span>平均 D</span><span>平均 F</span></div>' +
      groups
        .map(
          ([name, g]) =>
            `<div class="group-row"><strong>${name}</strong><span>${fmt(g.length)}</span><span>${g.length ? (g.reduce((s, w) => s + w.level, 0) / g.length).toFixed(2) : '—'}</span><span>${g.some(w => w.freqLevel) ? (g.reduce((s, w) => s + (w.freqLevel || 0), 0) / g.filter(w => w.freqLevel).length).toFixed(2) : '—'}</span></div>`
        )
        .join('');

    $('correlation-interpretation').innerHTML =
      `<p><strong>Pearson r = ${fmtR(r)}</strong>：${correlationDirection(r)} F 的数字越大表示阅读出现越少。</p>` +
      `<p><strong>但必须谨慎解读：</strong>本词库的 D 分数由阅读间隔 N 和词长推算得来，而 F 分数也由相同的 N 推算。因此正相关在算法上已经部分预设；它不能证明学习难度由低频导致，也不能代表所有英语词的统计规律。</p>` +
      `<p><strong>如何使用：</strong>把热力图当作词库结构图，用散点图识别个别偏离一般趋势的词；切换“分析范围”可比较托福精选、原书关键词和阅读拓展。相关系数只是描述当前采样范围，不是托福考试概率。</p>`;

    analysisRenderedKey = key;
    drawScatter(a);
    $('scatter-note').textContent =
      '横坐标采用 log₁₀(N) 以避免极低频词挤压高频段；散点太多时做确定性等间距抽样，计算相关仍使用全部有效词。';
  }

  return {
    getAnalysisWords,
    drawScatter,
    renderAnalysis
  };
}
