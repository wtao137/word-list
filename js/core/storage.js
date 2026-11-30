// IndexedDB Local Backups (archive) & Append-Only Event Ledger

export const ARCHIVE_DB = 'lexicon-progress-archive-v1';
export const ARCHIVE_COUNT = 8;
export const ARCHIVE_BYTES = 32 * 1024 * 1024;

export const LEDGER_DB = 'lexicon-event-ledger-v1';
export const LEDGER_HINT = 'lexicon-event-ledger-enabled-v1';
export const LEDGER_LIMIT = 50000;
export const LEDGER_IMPORT_BYTES = 64 * 1024 * 1024;
export const LEDGER_PAGE = 12;

export function createStorageManager(ctx) {
  const {
    $,
    fmt,
    dl,
    navigate,
    backupEventCount,
    sanitizeEffortBackup,
    sanitizeContextEvents,
    sanitizeHistory,
    historyItem,
    refreshJournals,
    getContextEvents,
    getStudyHistory,
    PROFILE_LABELS,
    PROFILE_RESULTS
  } = ctx;

  let archiveConnection = null;
  let archiveOpening = null;

  function archiveOpen() {
    if (archiveConnection) return Promise.resolve(archiveConnection);
    if (archiveOpening) return archiveOpening;
    archiveOpening = new Promise((resolve, reject) => {
      let request;
      let abandoned = false;
      try {
        request = indexedDB.open(ARCHIVE_DB, 1);
      } catch (e) {
        reject(e);
        return;
      }
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('payload')) db.createObjectStore('payload', { keyPath: 'id' });
      };
      request.onblocked = () => {
        abandoned = true;
        reject(Error('归档数据库被其他页面占用，请关闭旧页面后重试'));
      };
      request.onerror = () => reject(request.error || Error('无法打开归档数据库'));
      request.onsuccess = () => {
        const db = request.result;
        if (abandoned) {
          db.close();
          return;
        }
        archiveConnection = db;
        db.onversionchange = () => {
          db.close();
          if (archiveConnection === db) archiveConnection = null;
        };
        db.onclose = () => {
          if (archiveConnection === db) archiveConnection = null;
        };
        resolve(db);
      };
    }).finally(() => {
      archiveOpening = null;
    });
    return archiveOpening;
  }

  async function archiveTransaction(stores, mode, run) {
    const db = await archiveOpen();
    return new Promise((resolve, reject) => {
      let tx;
      let value;
      let reason;
      try {
        tx = db.transaction(stores, mode);
      } catch (e) {
        reject(e);
        return;
      }
      const fail = e => {
        reason = e;
        try {
          tx.abort();
        } catch (_) {}
      };
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(reason || tx.error || Error('归档事务已取消'));
      tx.onerror = () => {};
      try {
        run(
          tx,
          v => {
            value = v;
          },
          fail
        );
      } catch (e) {
        fail(e);
      }
    });
  }

  const archiveCRCTable = Uint32Array.from({ length: 256 }, (_, i) => {
    let c = i;
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });

  function archiveCRC(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = archiveCRCTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
  }

  function validArchiveMeta(x) {
    return (
      x &&
      typeof x.id === 'string' &&
      /^[a-f0-9]{32}$/.test(x.id) &&
      Number.isSafeInteger(x.at) &&
      x.at > 0 &&
      x.at <= 8640000000000000 &&
      Number.isSafeInteger(x.bytes) &&
      x.bytes > 0 &&
      x.bytes <= ARCHIVE_BYTES &&
      Number.isSafeInteger(x.events) &&
      x.events >= 0 &&
      typeof x.crc === 'string' &&
      /^[a-f0-9]{8}$/.test(x.crc)
    );
  }

  function archiveList() {
    return archiveTransaction(['meta'], 'readonly', (tx, done, fail) => {
      const q = tx.objectStore('meta').getAll();
      q.onsuccess = () => {
        try {
          if (!q.result.every(validArchiveMeta)) throw Error('归档索引异常');
          done(q.result.sort((a, b) => b.at - a.at || a.id.localeCompare(b.id)));
        } catch (e) {
          fail(e);
        }
      };
    });
  }

  function archiveId() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  }

  function archiveCreate(backup) {
    const text = JSON.stringify(backup);
    const encoded = new TextEncoder().encode(text);
    const bytes = encoded.length;
    if (bytes > ARCHIVE_BYTES) throw Error('当前快照超过 32 MiB 归档上限，请直接导出文件');
    const meta = { id: archiveId(), at: Date.now(), bytes, crc: archiveCRC(encoded), events: backupEventCount(backup) };
    return archiveTransaction(['meta', 'payload'], 'readwrite', (tx, done, fail) => {
      const index = tx.objectStore('meta');
      const q = index.getAll();
      q.onsuccess = () => {
        try {
          const rows = q.result;
          if (!rows.every(validArchiveMeta)) throw Error('归档索引异常，未覆盖原记录');
          if (rows.length >= ARCHIVE_COUNT || rows.reduce((n, x) => n + x.bytes, 0) + bytes > ARCHIVE_BYTES) {
            throw Error('归档已达容量上限，请先下载并删除不再需要的归档');
          }
          index.add(meta);
          tx.objectStore('payload').add({ id: meta.id, text });
          done(meta);
        } catch (e) {
          fail(e);
        }
      };
    });
  }

  function archiveGet(id) {
    return archiveTransaction(['meta', 'payload'], 'readonly', (tx, done, fail) => {
      const m = tx.objectStore('meta').get(id);
      const p = tx.objectStore('payload').get(id);
      p.onsuccess = () => {
        try {
          const row = m.result;
          const body = p.result;
          if (!validArchiveMeta(row) || typeof body?.text !== 'string') throw Error('归档缺失或损坏，未导出');
          const encoded = new TextEncoder().encode(body.text);
          if (encoded.length !== row.bytes || archiveCRC(encoded) !== row.crc) throw Error('归档校验失败，未导出');
          const data = JSON.parse(body.text);
          if (
            data.app !== 'Lexicon' ||
            ![12, 13].includes(data.version) ||
            !data.progress ||
            !Array.isArray(data.studyHistory) ||
            !Array.isArray(data.contextEvents) ||
            backupEventCount(data) !== row.events
          ) {
            throw Error('归档内容异常，未导出');
          }
          if (data.version === 13) sanitizeEffortBackup(data.modules?.effort);
          done({ meta: row, text: body.text });
        } catch (e) {
          fail(e);
        }
      };
    });
  }

  function archiveDelete(id) {
    return archiveTransaction(['meta', 'payload'], 'readwrite', (tx, done) => {
      tx.objectStore('meta').delete(id);
      tx.objectStore('payload').delete(id);
      done(true);
    });
  }

  function archiveSize(bytes) {
    return bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KiB` : `${(bytes / 1048576).toFixed(2)} MiB`;
  }

  function installArchives(capture) {
    const details = $('archive-details');
    const status = $('archive-status');
    const list = $('archive-list');
    const create = $('archive-create');
    const refresh = $('archive-refresh');
    let busy = false;
    const say = s => {
      status.textContent = s;
    };
    const render = async message => {
      const rows = await archiveList();
      list.replaceChildren();
      for (const row of rows) {
        const card = document.createElement('div');
        card.className = 'rounded-lg border border-rule bg-wash p-3 min-w-0';
        const title = document.createElement('div');
        title.className = 'text-ink text-sm font-semibold';
        title.textContent = new Date(row.at).toLocaleString();
        const note = document.createElement('p');
        note.className = 'text-sub text-sm';
        note.textContent = `${row.events} 条历史及投入事件 · ${(row.bytes / 1024).toFixed(1)} KiB`;
        const actions = document.createElement('div');
        actions.className = 'actions';
        for (const [action, label] of [
          ['download', '下载 JSON'],
          ['delete', '删除归档']
        ]) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'action';
          b.dataset.archiveAction = action;
          b.dataset.archiveId = row.id;
          b.textContent = label;
          actions.append(b);
        }
        card.append(title, note, actions);
        list.append(card);
      }
      say(
        `${message ? message + ' · ' : ''}${rows.length} / ${ARCHIVE_COUNT} 份 · ${archiveSize(
          rows.reduce((n, r) => n + r.bytes, 0)
        )} / 32 MiB${rows.length ? '' : ' · 暂无归档'}`
      );
    };
    const execute = async work => {
      if (busy) return;
      busy = true;
      create.disabled = refresh.disabled = true;
      list.querySelectorAll('button').forEach(b => (b.disabled = true));
      try {
        await work();
      } catch (e) {
        say('归档操作未完成：' + (e?.message || '本机数据库异常') + '。请保留外部 JSON 备份。');
      } finally {
        busy = false;
        create.disabled = refresh.disabled = false;
        list.querySelectorAll('button').forEach(b => (b.disabled = false));
      }
    };
    $('review-archive-link').addEventListener('click', () => {
      navigate('insights');
      details.open = true;
      $('progress-archive').scrollIntoView({ block: 'start', behavior: 'instant' });
      $('archive-title').focus({ preventScroll: true });
    });
    details.addEventListener('toggle', () => {
      if (details.open) execute(() => render());
    });
    refresh.addEventListener('click', () => execute(() => render()));
    create.addEventListener('click', () =>
      execute(async () => {
        await archiveCreate(capture());
        await render('快照已保存');
      })
    );
    list.addEventListener('click', e => {
      const b = e.target.closest('[data-archive-action]');
      if (!b || busy) return;
      const id = b.dataset.archiveId;
      if (b.dataset.archiveAction === 'delete') {
        if (!confirm('删除此本机归档？已下载的文件及当前学习记录不受影响。')) return;
        execute(async () => {
          await archiveDelete(id);
          await render('归档已删除');
        });
      } else {
        execute(async () => {
          const r = await archiveGet(id);
          dl(
            'Lexicon-progress-' + new Date(r.meta.at).toISOString().replace(/[:.]/g, '-') + '.json',
            r.text,
            'application/json;charset=utf-8'
          );
          await render('已发起下载');
        });
      }
    });
  }

  let ledgerConnection = null;
  let ledgerOpening = null;
  let ledgerError = '';
  let ledgerPending = 0;

  function eventUID() {
    try {
      return archiveId();
    } catch (_) {
      return undefined;
    }
  }

  function validEventUID(v) {
    return typeof v === 'string' && /^[a-f0-9]{32}$/.test(v);
  }

  function ledgerHint() {
    try {
      return localStorage.getItem(LEDGER_HINT) === '1';
    } catch (_) {
      return false;
    }
  }

  function ledgerOpen() {
    if (ledgerConnection) return Promise.resolve(ledgerConnection);
    if (ledgerOpening) return ledgerOpening;
    ledgerOpening = new Promise((resolve, reject) => {
      let r;
      let abandoned = false;
      try {
        r = indexedDB.open(LEDGER_DB, 1);
      } catch (e) {
        reject(e);
        return;
      }
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('events')) {
          const store = db.createObjectStore('events', { keyPath: 'id' });
          store.createIndex('at', 'at');
          store.createIndex('source', 'source');
        }
      };
      r.onblocked = () => {
        abandoned = true;
        reject(Error('事件数据库被其他页面占用'));
      };
      r.onerror = () => reject(r.error || Error('无法打开事件数据库'));
      r.onsuccess = () => {
        const db = r.result;
        if (abandoned) {
          db.close();
          return;
        }
        ledgerConnection = db;
        db.onversionchange = () => {
          db.close();
          if (ledgerConnection === db) ledgerConnection = null;
        };
        db.onclose = () => {
          if (ledgerConnection === db) ledgerConnection = null;
        };
        resolve(db);
      };
    }).finally(() => {
      ledgerOpening = null;
    });
    return ledgerOpening;
  }

  async function ledgerTransaction(mode, run) {
    const db = await ledgerOpen();
    return new Promise((resolve, reject) => {
      let tx;
      let value;
      let reason;
      try {
        tx = db.transaction(['settings', 'events'], mode);
      } catch (e) {
        reject(e);
        return;
      }
      const fail = e => {
        reason = e;
        try {
          tx.abort();
        } catch (_) {}
      };
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(reason || tx.error || Error('事件事务未提交'));
      tx.onerror = () => {};
      try {
        run(
          tx,
          v => {
            value = v;
          },
          fail
        );
      } catch (e) {
        fail(e);
      }
    });
  }

  function ledgerPayload(source, e) {
    return source === 'context'
      ? {
          at: e.at,
          lesson: e.lesson,
          word: e.word,
          kind: e.kind,
          variant: e.variant,
          result: e.result,
          cue: e.cue,
          ...(validEventUID(e.uid) ? { uid: e.uid } : {})
        }
      : {
          kind: e.kind,
          at: e.at,
          result: e.result,
          seconds: e.seconds,
          ...(typeof e.item === 'string' ? { item: e.item } : {}),
          ...(validEventUID(e.uid) ? { uid: e.uid } : {})
        };
  }

  function ledgerRows(source, events) {
    const counts = new Map();
    const rows = [];
    for (const e of events) {
      const data = ledgerPayload(source, e);
      const base = JSON.stringify(data);
      let id;
      if (validEventUID(data.uid)) {
        id = source + ':uid:' + data.uid;
      } else {
        const n = (counts.get(base) || 0) + 1;
        counts.set(base, n);
        id = source + ':legacy:' + base + ':' + n;
      }
      rows.push({ id, source, at: data.at, data });
    }
    return rows;
  }

  function ledgerState() {
    return ledgerTransaction('readonly', (tx, done, fail) => {
      const s = tx.objectStore('settings').get('capture');
      const n = tx.objectStore('events').count();
      n.onsuccess = () => {
        try {
          done({ enabled: s.result?.enabled === true, count: n.result });
        } catch (e) {
          fail(e);
        }
      };
    });
  }

  function ledgerAppend(rows, { enable = false, merge = false } = {}) {
    return ledgerTransaction('readwrite', (tx, done, fail) => {
      const settings = tx.objectStore('settings');
      const store = tx.objectStore('events');
      const s = settings.get('capture');
      const n = store.count();
      n.onsuccess = () => {
        try {
          const enabled = s.result?.enabled === true;
          if (!enabled && !enable && !merge) {
            done({ enabled: false, added: 0, count: n.result });
            return;
          }
          let count = n.result;
          let added = 0;
          let i = 0;
          const next = () => {
            try {
              if (i === rows.length) {
                if (enable) settings.put({ id: 'capture', enabled: true });
                done({ enabled: enabled || enable, added, count });
                return;
              }
              const row = rows[i++];
              const q = store.get(row.id);
              q.onsuccess = () => {
                try {
                  if (q.result) {
                    if (JSON.stringify(q.result) !== JSON.stringify(row)) {
                      throw Error('事件 ID 冲突，未覆盖原记录');
                    }
                    next();
                    return;
                  }
                  if (count >= LEDGER_LIMIT) throw Error('事件库达到 50,000 条上限，请导出后管理');
                  store.add(row);
                  count++;
                  added++;
                  next();
                } catch (e) {
                  fail(e);
                }
              };
            } catch (e) {
              fail(e);
            }
          };
          next();
        } catch (e) {
          fail(e);
        }
      };
    });
  }

  function ledgerVerify(rows) {
    return ledgerTransaction('readonly', (tx, done, fail) => {
      const store = tx.objectStore('events');
      const out = { matched: 0, missing: 0, conflict: 0 };
      if (!rows.length) {
        done(out);
        return;
      }
      let remaining = rows.length;
      for (const row of rows) {
        const q = store.get(row.id);
        q.onsuccess = () => {
          try {
            if (!q.result) out.missing++;
            else if (JSON.stringify(q.result) === JSON.stringify(row)) out.matched++;
            else out.conflict++;
            if (--remaining === 0) done(out);
          } catch (e) {
            fail(e);
          }
        };
      }
    });
  }

  function ledgerDisable(clear = false) {
    return ledgerTransaction('readwrite', (tx, done) => {
      tx.objectStore('settings').put({ id: 'capture', enabled: false });
      if (clear) tx.objectStore('events').clear();
      done(true);
    });
  }

  function ledgerExport() {
    return ledgerTransaction('readonly', (tx, done, fail) => {
      const q = tx.objectStore('events').getAll();
      q.onsuccess = () => {
        try {
          const rows = q.result;
          if (
            !Array.isArray(rows) ||
            rows.some(
              r =>
                !r ||
                !['context', 'study'].includes(r.source) ||
                typeof r.id !== 'string' ||
                !Number.isSafeInteger(r.at) ||
                r.at !== r.data?.at
            )
          ) {
            throw Error('事件库内容异常');
          }
          done({
            app: 'Lexicon',
            format: 'event-ledger-v1',
            exportedAt: new Date().toISOString(),
            events: rows.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
          });
        } catch (e) {
          fail(e);
        }
      };
    });
  }

  function ledgerSameObject(a, b) {
    return (
      !!a &&
      !!b &&
      typeof a === 'object' &&
      typeof b === 'object' &&
      !Array.isArray(a) &&
      !Array.isArray(b) &&
      Object.keys(a).length === Object.keys(b).length &&
      Object.keys(b).every(k => Object.hasOwn(a, k) && a[k] === b[k])
    );
  }

  function ledgerValidateRow(r, now = Date.now()) {
    if (
      !r ||
      !['context', 'study'].includes(r.source) ||
      typeof r.id !== 'string' ||
      r.id.length > 4096 ||
      !Number.isSafeInteger(r.at) ||
      r.at !== r.data?.at ||
      Object.keys(r).some(k => !['id', 'source', 'at', 'data'].includes(k))
    ) {
      throw Error('无效事件结构');
    }
    const clean = r.source === 'context' ? sanitizeContextEvents([r.data], now) : sanitizeHistory([r.data], now);
    if (clean.length !== 1) throw Error('事件日期、题目或结果无效');
    const data = ledgerPayload(r.source, clean[0]);
    if (!ledgerSameObject(r.data, data)) throw Error('事件字段不符合当前格式');
    if (validEventUID(data.uid)) {
      if (r.id !== r.source + ':uid:' + data.uid) throw Error('事件身份无效');
    } else {
      const prefix = r.source + ':legacy:' + JSON.stringify(data) + ':';
      const suffix = r.id.startsWith(prefix) ? r.id.slice(prefix.length) : '';
      if (!/^[1-9][0-9]{0,4}$/.test(suffix) || Number(suffix) > LEDGER_LIMIT) throw Error('历史事件身份无效');
    }
    return { id: r.id, source: r.source, at: r.at, data };
  }

  function ledgerParseImport(text, now = Date.now()) {
    if (typeof text !== 'string' || new TextEncoder().encode(text).length > LEDGER_IMPORT_BYTES) {
      throw Error('事件文件超过 64 MiB');
    }
    const x = JSON.parse(text);
    if (
      !x ||
      x.app !== 'Lexicon' ||
      x.format !== 'event-ledger-v1' ||
      !Array.isArray(x.events) ||
      x.events.length > LEDGER_LIMIT
    ) {
      throw Error('不是有效的 Lexicon 独立事件文件，或超过容量');
    }
    const seen = new Set();
    const rows = [];
    for (const raw of x.events) {
      const r = ledgerValidateRow(raw, now);
      if (seen.has(r.id)) throw Error('文件中存在重复事件 ID');
      seen.add(r.id);
      rows.push(r);
    }
    return rows;
  }

  function ledgerWord(row) {
    return row.source === 'context' ? row.data.word : historyItem(row.data.kind, row.data.item)?.word || '';
  }

  function ledgerBrowse({ source = 'all', word = '', days = 0, page = 0, now = Date.now() } = {}) {
    const since = days ? now - days * 86400000 : 0;
    const offset = Math.max(0, page) * LEDGER_PAGE;
    const rows = [];
    let skipped = 0;
    return ledgerTransaction('readonly', (tx, done, fail) => {
      const index = tx.objectStore('events').index('at');
      const q = index.openCursor(IDBKeyRange.bound(Math.max(0, since), now), 'prev');
      q.onsuccess = () => {
        try {
          const c = q.result;
          if (!c) {
            done({ rows, more: false });
            return;
          }
          const r = c.value;
          if ((source === 'all' || r.source === source) && (!word || ledgerWord(r) === word)) {
            if (skipped < offset) skipped++;
            else if (rows.length === LEDGER_PAGE) {
              done({ rows, more: true });
              return;
            } else {
              rows.push(ledgerValidateRow(r, now));
            }
          }
          c.continue();
        } catch (e) {
          fail(e);
        }
      };
    });
  }

  function ledgerStatusText(message) {
    const el = $('ledger-status');
    if (el) el.textContent = message;
  }

  function ledgerAuto(source, entry) {
    if (!ledgerHint()) return;
    try {
      const rows = validEventUID(entry.uid)
        ? ledgerRows(source, [entry])
        : ledgerRows(source, source === 'context' ? getContextEvents() : getStudyHistory());
      ledgerPending++;
      ledgerAppend(rows)
        .then(r => {
          if (r.enabled) {
            if (!ledgerError) ledgerStatusText(`增量写入完成 · ${fmt(r.count)} / ${fmt(LEDGER_LIMIT)} 条`);
          } else {
            ledgerStatusText('事件库已停用；当前学习记录不受影响。');
          }
        })
        .catch(e => {
          ledgerError = e?.message || '本机事件写入失败';
          ledgerStatusText('事件库写入未完成：' + ledgerError + '。原有滚动历史不受影响，可手动补录。');
        })
        .finally(() => ledgerPending--);
    } catch (e) {
      ledgerError = e?.message || '事件写入未完成';
      ledgerStatusText(ledgerError);
    }
  }

  function longProfileMerge(primary, archived) {
    const map = new Map();
    const conflicts = new Set();
    function put(row, origin) {
      if (conflicts.has(row.id)) return;
      const old = map.get(row.id);
      if (!old) {
        map.set(row.id, { row, origin });
        return;
      }
      if (old.row.source !== row.source || old.row.at !== row.at || !ledgerSameObject(old.row.data, row.data)) {
        map.delete(row.id);
        conflicts.add(row.id);
        return;
      }
      if (old.origin !== origin && old.origin !== 'both') old.origin = 'both';
    }
    for (const row of primary) put(row, 'live');
    for (const row of archived) put(row, 'archive');
    const rows = [...map.values()].sort((a, b) => b.row.at - a.row.at || b.row.id.localeCompare(a.row.id));
    return { rows, duplicates: rows.filter(x => x.origin === 'both').length, conflicts: conflicts.size };
  }

  function longProfileRead(word, days = 0, now = Date.now()) {
    const since = days ? now - days * 86400000 : 0;
    const rows = [];
    let invalid = 0;
    return ledgerTransaction('readonly', (tx, done, fail) => {
      const q = tx.objectStore('events').index('at').openCursor(IDBKeyRange.bound(Math.max(0, since), now), 'prev');
      q.onsuccess = () => {
        try {
          const c = q.result;
          if (!c) {
            done({ rows, invalid });
            return;
          }
          const r = c.value;
          try {
            if (ledgerWord(r) === word) rows.push(ledgerValidateRow(r, now));
          } catch (_) {
            invalid++;
          }
          c.continue();
        } catch (e) {
          fail(e);
        }
      };
    });
  }

  function installLedger() {
    const panel = $('ledger-details');
    const buttons = [
      'ledger-sync',
      'ledger-refresh',
      'ledger-verify',
      'ledger-disable',
      'ledger-export',
      'ledger-clear',
      'ledger-import',
      'ledger-browse',
      'ledger-prev',
      'ledger-next'
    ].map($);
    let busy = false;
    let page = 0;
    let more = false;
    let browseRevision = 0;
    const render = async (message = '') => {
      const state = await ledgerState();
      ledgerStatusText(
        `${message ? message + ' · ' : ''}${state.enabled ? '已启用' : '未启用'} · ${fmt(state.count)} / ${fmt(LEDGER_LIMIT)} 条${
          state.enabled && !ledgerHint() ? ' · 自动写入标记缺失，请点击启用／补录' : ''
        }${ledgerError ? ' · 最近错误：' + ledgerError : ''}`
      );
    };
    const run = async work => {
      if (busy) return;
      busy = true;
      buttons.forEach(b => (b.disabled = true));
      try {
        await work();
      } catch (e) {
        ledgerError = e?.message || '事件库异常';
        ledgerStatusText('事件库操作未完成：' + ledgerError + '。原有评分与滚动历史不受影响。');
      } finally {
        busy = false;
        buttons.forEach(b => (b.disabled = false));
        $('ledger-prev').disabled = page === 0;
        $('ledger-next').disabled = !more;
      }
    };
    panel.addEventListener('toggle', () => {
      if (panel.open) run(() => render());
    });
    $('ledger-refresh').addEventListener('click', () => run(() => render()));
    $('review-ledger-link').addEventListener('click', () => {
      navigate('insights');
      panel.open = true;
      $('progress-ledger').scrollIntoView({ block: 'start', behavior: 'instant' });
      $('ledger-title').focus({ preventScroll: true });
    });
    $('ledger-verify').addEventListener('click', () =>
      run(async () => {
        if (!refreshJournals()) throw Error('现有历史读取失败，未核对');
        const r = await ledgerVerify([
          ...ledgerRows('study', getStudyHistory()),
          ...ledgerRows('context', getContextEvents())
        ]);
        await render(`核对：一致 ${fmt(r.matched)} · 缺失 ${fmt(r.missing)} · 冲突 ${fmt(r.conflict)}`);
      })
    );
    $('ledger-sync').addEventListener('click', () =>
      run(async () => {
        if (!refreshJournals()) throw Error('现有历史读取失败，未补录');
        const rows = [...ledgerRows('study', getStudyHistory()), ...ledgerRows('context', getContextEvents())];
        localStorage.setItem(LEDGER_HINT, '1');
        const r = await ledgerAppend(rows, { enable: true });
        ledgerError = '';
        await render(`本次新增 ${fmt(r.added)} 条`);
      })
    );
    $('ledger-disable').addEventListener('click', () =>
      run(async () => {
        await ledgerDisable();
        localStorage.removeItem(LEDGER_HINT);
        ledgerError = '';
        await render('已暂停增量保存');
      })
    );
    $('ledger-export').addEventListener('click', () =>
      run(async () => {
        const data = await ledgerExport();
        dl('Lexicon-event-ledger.json', JSON.stringify(data), 'application/json;charset=utf-8');
        await render('已发起独立事件文件下载');
      })
    );
    const resetBrowse = () => {
      browseRevision++;
      page = 0;
      more = false;
      $('ledger-rows').replaceChildren();
      $('ledger-page').textContent = '点击查询读取当前条件下的历史。';
      $('ledger-prev').disabled = true;
      $('ledger-next').disabled = true;
    };
    const browse = async (target = 0) => {
      const revision = browseRevision;
      const word = $('ledger-word').value.trim().toLowerCase();
      const r = await ledgerBrowse({
        source: $('ledger-source').value,
        word,
        days: Number($('ledger-days').value),
        page: target
      });
      if (revision !== browseRevision) return;
      page = target;
      const list = $('ledger-rows');
      list.replaceChildren();
      more = r.more;
      for (const row of r.rows) {
        const card = document.createElement('div');
        card.className = 'flex flex-wrap items-center justify-between gap-2 text-sm rounded-lg border border-rule bg-panel p-3 min-w-0';
        const title = document.createElement('strong');
        title.className = 'text-ink';
        title.textContent = ledgerWord(row) || '未关联单词';
        const note = document.createElement('span');
        note.className = 'text-sub';
        note.textContent = `${PROFILE_LABELS[row.data.kind] || row.data.kind} · ${PROFILE_RESULTS[row.data.result] || row.data.result}${
          row.source === 'context' ? ' · ' + ['线索未分类', '仅语境', '英文线索', '中文线索'][row.data.cue] : ''
        }`;
        const date = document.createElement('span');
        date.className = 'text-sub';
        date.textContent = new Date(row.at).toLocaleString('zh-CN');
        card.append(title, note, date);
        list.append(card);
      }
      $('ledger-page').textContent = `第 ${page + 1} 页 · ${r.rows.length} 条${more ? ' · 有下一页' : ''}${
        r.rows.length ? '' : ' · 暂无符合条件的事件'
      }`;
    };
    for (const id of ['ledger-word', 'ledger-source', 'ledger-days']) {
      $(id).addEventListener(id === 'ledger-word' ? 'input' : 'change', resetBrowse);
    }
    $('ledger-browse').addEventListener('click', () => run(() => browse(0)));
    $('ledger-prev').addEventListener('click', () => run(() => browse(Math.max(0, page - 1))));
    $('ledger-next').addEventListener('click', () =>
      run(async () => {
        if (more) await browse(page + 1);
      })
    );
    $('ledger-import').addEventListener('click', () => $('ledger-file').click());
    $('ledger-file').addEventListener('change', () => {
      const file = $('ledger-file').files?.[0];
      $('ledger-file').value = '';
      if (!file) return;
      run(async () => {
        if (file.size > LEDGER_IMPORT_BYTES) throw Error('事件文件超过 64 MiB');
        const rows = ledgerParseImport(await file.text());
        if (!confirm(`合并 ${fmt(rows.length)} 条事件？不会改变当前成绩、复习进度或自动保存状态。`)) return;
        const r = await ledgerAppend(rows, { merge: true });
        ledgerError = '';
        resetBrowse();
        await render(`导入：新增 ${fmt(r.added)} 条 · 已存在 ${fmt(rows.length - r.added)} 条`);
      });
    });
    resetBrowse();
    $('ledger-clear').addEventListener('click', () => {
      if (!confirm('清空独立事件库并停用增量保存？原有滚动历史、成绩及备份归档不会删除。')) return;
      run(async () => {
        await ledgerDisable(true);
        localStorage.removeItem(LEDGER_HINT);
        ledgerError = '';
        resetBrowse();
        await render('独立事件库已清空');
      });
    });
  }

  return {
    installArchives,
    installLedger,
    eventUID,
    validEventUID,
    ledgerAuto,
    ledgerRows,
    ledgerTransaction,
    ledgerValidateRow,
    ledgerWord,
    longProfileMerge,
    longProfileRead,
    getLedgerPending: () => ledgerPending,
    LEDGER_LIMIT
  };
}
