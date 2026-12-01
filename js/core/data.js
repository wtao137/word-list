// Parallel chunked gzip-9 data loader & columnar unpacker for Lexicon Studio (v437)

const WORD_SHARDS = [
  './data/shards/words-0.bin.gz',
  './data/shards/words-1.bin.gz',
  './data/shards/words-2.bin.gz',
  './data/shards/words-3.bin.gz'
];

const STUDIO_SHARDS = {
  core: './data/shards/core-editorial.bin.gz',
  readingA: './data/shards/reading-a.bin.gz',
  readingB: './data/shards/reading-b.bin.gz',
  sections: './data/shards/studio-sections.bin.gz'
};

const WORD_PREFIX = [
  'word', 'pos', 'definition', 'explain', 'glosses', 'example', 'zh', 'topic',
  'core', 'va', 'level', 'estimatedLevel', 'freqLevel', 'freqPages', 'freqRank',
  'source', 'origin', 'audioResource'
];

function unpackWordShard(payload) {
  if (Array.isArray(payload)) return payload;
  const { f: fields, g: glosses, r: rows } = payload;
  if (!Array.isArray(fields) || !Array.isArray(rows) || !Array.isArray(glosses)) {
    throw new Error('词库分片格式错误');
  }
  const fast = WORD_PREFIX.every((key, i) => fields[i] === key);
  const len = rows.length;
  const out = new Array(len);

  for (let idx = 0; idx < len; idx++) {
    const row = rows[idx];
    let w;
    let start = 0;
    if (
      fast && row.length >= 18 &&
      row[0] !== null && row[1] !== null && row[2] !== null && row[3] !== null &&
      row[4] !== null && row[5] !== null && row[6] !== null && row[7] !== null &&
      row[8] !== null && row[9] !== null && row[10] !== null && row[11] !== null &&
      row[12] !== null && row[13] !== null && row[14] !== null && row[15] !== null &&
      row[16] !== null && row[17] !== null
    ) {
      w = {
        word: row[0], pos: row[1], definition: row[2], explain: row[3], glosses: row[4],
        example: row[5], zh: row[6], topic: row[7], core: row[8], va: row[9],
        level: row[10], estimatedLevel: row[11], freqLevel: row[12], freqPages: row[13],
        freqRank: row[14], source: row[15], origin: row[16], audioResource: row[17]
      };
      start = 18;
    } else {
      w = {};
    }
    for (let i = start; i < row.length; i++) {
      const val = row[i];
      if (val !== null) w[fields[i]] = val;
    }
    if (w.glosses) {
      const wg = w.glosses;
      const mapped = new Array(wg.length);
      for (let j = 0; j < wg.length; j++) {
        const x = wg[j];
        mapped[j] = typeof x === 'number' ? glosses[x] : x;
      }
      w.glosses = mapped;
    }
    out[idx] = w;
  }
  return out;
}

function unpackColumnar(val) {
  if (!val || typeof val !== 'object' || val.__col !== 1) return val;
  const keys = val.f;
  const rows = val.r;
  const out = new Array(rows.length);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const obj = {};
    for (let i = 0; i < row.length; i++) {
      const v = row[i];
      if (v !== null) obj[keys[i]] = v;
    }
    out[r] = obj;
  }
  return out;
}

async function fetchGzipJson(url, label) {
  if (!window.DecompressionStream) {
    throw new Error('需要支持 DecompressionStream 的现代浏览器（Chrome / Edge / Safari / Firefox）。');
  }
  const response = await fetch(url, { cache: 'default' });
  if (!response.ok) {
    throw new Error(`${label}未能加载（${url}）：HTTP ${response.status}。请从解压后的完整目录启动。`);
  }
  const body = response.body;
  const stream = body
    ? body.pipeThrough(new DecompressionStream('gzip'))
    : new Response(await response.arrayBuffer()).body.pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(stream).text());
}

export async function loadAllData(onProgress) {
  const total = WORD_SHARDS.length + 4;
  let loaded = 0;
  const tick = label => {
    loaded++;
    if (typeof onProgress === 'function') onProgress(loaded, total, label);
  };

  // Fetch & decompress all 8 balanced gzip-9 shards concurrently across browser threads
  const [
    w0, w1, w2, w3,
    coreShard,
    readingAShard,
    readingBShard,
    sectionsShard
  ] = await Promise.all([
    fetchGzipJson(WORD_SHARDS[0], '词库分片 1/4').then(p => { const u = unpackWordShard(p); tick('词库分片 1/4'); return u; }),
    fetchGzipJson(WORD_SHARDS[1], '词库分片 2/4').then(p => { const u = unpackWordShard(p); tick('词库分片 2/4'); return u; }),
    fetchGzipJson(WORD_SHARDS[2], '词库分片 3/4').then(p => { const u = unpackWordShard(p); tick('词库分片 3/4'); return u; }),
    fetchGzipJson(WORD_SHARDS[3], '词库分片 4/4').then(p => { const u = unpackWordShard(p); tick('词库分片 4/4'); return u; }),
    fetchGzipJson(STUDIO_SHARDS.core, '双语核心释义').then(p => { tick('双语核心释义'); return p; }),
    fetchGzipJson(STUDIO_SHARDS.readingA, '渐进阅读分片 A').then(p => { tick('渐进阅读分片 A'); return p; }),
    fetchGzipJson(STUDIO_SHARDS.readingB, '渐进阅读分片 B').then(p => { tick('渐进阅读分片 B'); return p; }),
    fetchGzipJson(STUDIO_SHARDS.sections, '专题与学习模块').then(p => { tick('专题与学习模块'); return p; })
  ]);

  // Concatenate 4 word shards cleanly
  const totalWords = w0.length + w1.length + w2.length + w3.length;
  const words = new Array(totalWords);
  let cursor = 0;
  for (const chunk of [w0, w1, w2, w3]) {
    for (let i = 0; i < chunk.length; i++) words[cursor++] = chunk[i];
  }

  // Reassemble editorial payload with fast columnar unpacking
  const editorial = Object.assign(
    {},
    coreShard.editorial,
    readingAShard.editorial,
    readingBShard.editorial
  );
  for (const [k, v] of Object.entries(sectionsShard.editorial)) {
    editorial[k] = unpackColumnar(v);
  }
  const lessonsA = unpackColumnar(readingAShard.reading_lessons_a);
  const lessonsB = unpackColumnar(readingBShard.reading_lessons_b);
  editorial.reading_lessons = lessonsA.concat(lessonsB);

  const learnerContent = {};
  for (const [k, v] of Object.entries(sectionsShard.learnerContent)) {
    learnerContent[k] = unpackColumnar(v);
  }

  return {
    words,
    editorial,
    dialectRows: unpackColumnar(sectionsShard.dialectRows),
    prepositions: sectionsShard.prepositions,
    learnerContent,
    morphology: sectionsShard.morphology,
    semantics: sectionsShard.semantics,
    editorialSupplements: coreShard.editorialSupplements,
    senseRelations: sectionsShard.senseRelations,
    partials: sectionsShard.partials || null
  };
}
