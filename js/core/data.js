// Data loading and unpacking for Lexicon Studio

const $ = id => document.getElementById(id);

function packedWordStream(compressed) {
  const bytes = compressed instanceof Uint8Array ? compressed : new Uint8Array(compressed);
  let offset = 0;
  return new ReadableStream({
    pull(controller) {
      if (offset >= bytes.length) {
        controller.close();
        return;
      }
      const end = Math.min(offset + 262144, bytes.length);
      controller.enqueue(bytes.subarray(offset, end));
      offset = end;
    }
  });
}

function unpackWordData(payload) {
  if (Array.isArray(payload)) return payload;
  const { f: fields, g: glosses, r: rows } = payload;
  if (!Array.isArray(fields) || !Array.isArray(rows) || !Array.isArray(glosses)) {
    throw new Error('词库数据格式错误');
  }
  const prefix = [
    'word', 'pos', 'definition', 'explain', 'glosses', 'example', 'zh', 'topic',
    'core', 'va', 'level', 'estimatedLevel', 'freqLevel', 'freqPages', 'freqRank',
    'source', 'origin', 'audioResource'
  ];
  const fast = prefix.every((key, i) => fields[i] === key);
  return rows.map(row => {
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
      if (row[i] !== null) w[fields[i]] = row[i];
    }
    if (w.glosses) {
      w.glosses = w.glosses.map(x => (typeof x === 'number' ? glosses[x] : x));
    }
    return w;
  });
}

async function loadWordData() {
  const node = $('word-data');
  if (!window.DecompressionStream) {
    throw new Error('需要支持 DecompressionStream 的现代 Chrome 或 Edge 浏览器。');
  }
  let compressed;
  let source;
  if (node?.dataset.src) {
    const response = await fetch(node.dataset.src, { cache: 'default' });
    if (!response.ok) {
      throw new Error('离线词库文件未能加载：HTTP ' + response.status + '。请从解压后的完整目录启动。');
    }
    source = response.body;
    if (!source) compressed = await response.arrayBuffer();
  } else if (node) {
    const chars = node.textContent;
    if (typeof Uint8Array.fromBase64 === 'function') {
      compressed = Uint8Array.fromBase64(chars);
    } else {
      const binary = atob(chars);
      const raw = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) raw[i] = binary.charCodeAt(i);
      compressed = raw;
    }
  } else {
    throw new Error('缺少词库数据标记');
  }
  const stream = (source || packedWordStream(compressed)).pipeThrough(new DecompressionStream('gzip'));
  const payload = JSON.parse(await new Response(stream).text());
  return unpackWordData(payload);
}

async function loadEditorialData() {
  const node = $('editorial-data');
  if (!node) throw new Error('缺少校订词义数据标记');
  if (node.dataset.src) {
    const response = await fetch(node.dataset.src, { cache: 'default' });
    if (!response.ok) throw new Error('中文释义数据无法加载：HTTP ' + response.status);
    return response.json();
  }
  return JSON.parse(node.textContent);
}

async function fetchJson(path, label) {
  const response = await fetch(path, { cache: 'default' });
  if (!response.ok) {
    throw new Error(`${label}未能加载（${path}）：HTTP ${response.status}`);
  }
  return response.json();
}

export async function loadAllData() {
  const [
    words,
    editorial,
    regional,
    prepositions,
    learnerContent,
    morphology,
    semantics,
    editorialSupplements,
    senseRelations
  ] = await Promise.all([
    loadWordData(),
    loadEditorialData(),
    fetchJson('./data/regional-differences-v28.json', '英美差异数据'),
    fetchJson('./data/prepositions.json', '介词专题数据'),
    fetchJson('./data/learner-content.json', '英语活用数据'),
    fetchJson('./data/morphology.json', '词根词缀数据'),
    fetchJson('./data/semantics.json', '语义网络数据'),
    fetchJson('./data/editorial-supplements.json', '双语增补数据'),
    fetchJson('./data/sense-relations.json', '多义词关系数据')
  ]);

  // Clear any inline data text if present
  for (const id of ['word-data', 'editorial-data']) {
    const node = $(id);
    if (node && !node.dataset.src) node.textContent = '';
  }

  return {
    words,
    editorial,
    dialectRows: Array.isArray(regional?.data) ? regional.data : regional,
    prepositions,
    learnerContent,
    morphology,
    semantics,
    editorialSupplements,
    senseRelations
  };
}
