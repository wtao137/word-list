// Instant HTML partial mounter (uses compressed shard bundle with fetch fallback)

const PARTIALS = [
  'dialect.html',
  'prepositions.html',
  'learner.html',
  'roots.html',
  'semantics.html',
  'collections.html',
  'reading.html',
  'senses.html',
  'review.html',
  'practice.html',
  'analytics.html',
  'report.html'
];

export async function mountPartials(mountEl, bundledPartials = null) {
  if (!mountEl) throw new Error('缺少页面模块挂载点 #lex-sections-mount');
  let htmlChunks;
  if (bundledPartials && typeof bundledPartials === 'object') {
    htmlChunks = PARTIALS.map(file => {
      if (typeof bundledPartials[file] !== 'string') {
        throw new Error(`压缩包缺少页面模块：${file}`);
      }
      return bundledPartials[file];
    });
  } else {
    htmlChunks = await Promise.all(
      PARTIALS.map(async file => {
        const url = `./partials/${file}`;
        const res = await fetch(url, { cache: 'default' });
        if (!res.ok) {
          throw new Error(`页面模块加载失败（${url}）：HTTP ${res.status}`);
        }
        return res.text();
      })
    );
  }
  const template = document.createElement('template');
  template.innerHTML = htmlChunks.join('\n');
  mountEl.replaceWith(template.content);
}
