// Audio pronunciation manager: zero-hop preloaded online audio with fast 1-hop streaming,
// persistent URL caching, dictionaryapi.dev fallback, and Web Speech fallback.

const AUDIO_CACHE_LIMIT = 600;
const AUDIO_POOL_LIMIT = 24;
const AUDIO_MISS_LIMIT = 450;
const AUDIO_MISS_TTL = 180000;
const AUDIO_PREFETCH_LIMIT = 4;
const URL_STORAGE_KEY = 'lexicon-audio-urls-v1';

export function createAudioManager({ toast }) {
  let audioMode = 'recording';
  try {
    audioMode = localStorage.getItem('lexicon-audio-mode') === 'speech' ? 'speech' : 'recording';
  } catch (_) {}

  let activeElement = null;
  let audioRequestToken = 0;
  let activeAudioLabel = '';
  let audioWarming = 0;
  let liveSpeechUtterance = null;
  let persistTimer = null;

  // Persistent map of `word|accent` -> verified https audio URL
  const urlCache = new Map();
  // In-flight dictionaryapi.dev JSON lookups
  const pendingLookups = new Map();
  // LRU pool of preloaded HTMLAudioElement instances (`word|accent` -> { el, url, ready, failed })
  const audioPool = new Map();
  // Recent lookup misses
  const audioMisses = new Map();

  // Hydrate persistent URL cache from localStorage
  try {
    const saved = JSON.parse(localStorage.getItem(URL_STORAGE_KEY) || 'null');
    if (Array.isArray(saved)) {
      for (const item of saved.slice(-AUDIO_CACHE_LIMIT)) {
        if (Array.isArray(item) && typeof item[0] === 'string' && typeof item[1] === 'string') {
          urlCache.set(item[0], item[1]);
        }
      }
    }
  } catch (_) {}

  function schedulePersist() {
    if (persistTimer) return;
    persistTimer = setTimeout(() => {
      persistTimer = null;
      try {
        localStorage.setItem(URL_STORAGE_KEY, JSON.stringify([...urlCache.entries()].slice(-AUDIO_CACHE_LIMIT)));
      } catch (_) {}
    }, 1200);
  }

  function rememberURL(key, url) {
    if (!url) return;
    urlCache.delete(key);
    urlCache.set(key, url);
    while (urlCache.size > AUDIO_CACHE_LIMIT) {
      urlCache.delete(urlCache.keys().next().value);
    }
    audioMisses.delete(key);
    schedulePersist();
  }

  function audioMissFresh(key, now = Date.now()) {
    if (!audioMisses.has(key)) return false;
    const age = now - audioMisses.get(key);
    if (age >= 0 && age < AUDIO_MISS_TTL) return true;
    audioMisses.delete(key);
    return false;
  }

  function rememberAudioMiss(key) {
    audioMisses.delete(key);
    audioMisses.set(key, Date.now());
    while (audioMisses.size > AUDIO_MISS_LIMIT) {
      audioMisses.delete(audioMisses.keys().next().value);
    }
  }

  function stopActiveElement() {
    if (!activeElement) return;
    try {
      activeElement.pause();
      activeElement.currentTime = 0;
    } catch (_) {}
    activeElement = null;
  }

  function evictPoolEntry(key) {
    const entry = audioPool.get(key);
    if (!entry) return;
    audioPool.delete(key);
    try {
      entry.el.onplaying = null;
      entry.el.onerror = null;
      entry.el.oncanplaythrough = null;
      if (entry.el !== activeElement) {
        entry.el.pause();
        entry.el.removeAttribute('src');
        entry.el.load();
      }
    } catch (_) {}
  }

  function browserSpeech(word, accent = 'us') {
    const synth = window.speechSynthesis;
    if (!synth) {
      toast('当前浏览器没有可用的英语朗读');
      return false;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = accent === 'uk' ? 'en-GB' : 'en-US';
    u.rate = 0.88;
    const voices = synth.getVoices();
    const loc = u.lang.toLowerCase();
    const voice =
      voices.find(v => v.lang?.toLowerCase() === loc) ||
      voices.find(v => v.lang?.toLowerCase().startsWith('en'));
    if (voice) u.voice = voice;
    liveSpeechUtterance = u;
    u.onend = u.onerror = () => {
      if (liveSpeechUtterance === u) liveSpeechUtterance = null;
    };
    synth.speak(u);
    activeAudioLabel = '浏览器英语朗读';
    return true;
  }

  // Fast 1-hop pronunciation stream (US: type=2, UK: type=1) — zero JSON lookup round-trip
  function directPronunciationURL(word, accent = 'us') {
    const clean = String(word || '').trim();
    if (!clean || clean.length > 64) return null;
    const type = accent === 'uk' ? '1' : '2';
    return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${type}`;
  }

  function safeAudioURL(raw) {
    if (typeof raw !== 'string' || !raw) return null;
    const s = raw.startsWith('//') ? 'https:' + raw : raw.replace(/^http:/i, 'https:');
    try {
      const u = new URL(s);
      if (u.protocol !== 'https:') return null;
      if (
        !['dict.youdao.com', 'ssl.gstatic.com', 'api.dictionaryapi.dev', 'commons.wikimedia.org'].includes(
          u.hostname
        ) &&
        !u.hostname.endsWith('.wikimedia.org')
      ) {
        return null;
      }
      return u.href;
    } catch {
      return null;
    }
  }

  function hasRecordedAccent(url, accent) {
    const u = url.toLowerCase();
    return /(?:^|[-_.])(?:us|gb|uk)(?:[-_.]|$)/.test(u)
      ? accent === 'us'
        ? /(?:^|[-_.])us(?:[-_.]|$)/.test(u)
        : /(?:^|[-_.])(?:uk|gb)(?:[-_.]|$)/.test(u)
      : false;
  }

  function audioFromDictionary(word, accent = 'us') {
    const key = word.toLowerCase() + '|' + accent;
    if (urlCache.has(key)) return Promise.resolve(urlCache.get(key));
    if (pendingLookups.has(key)) return pendingLookups.get(key);
    if (audioMissFresh(key)) return Promise.resolve(null);

    const p = (async () => {
      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), 2400);
      try {
        const res = await fetch(
          'https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word),
          { signal: ctrl.signal, credentials: 'omit' }
        );
        if (!res.ok) return null;
        const data = await res.json();
        const options = [];
        for (const entry of Array.isArray(data) ? data : []) {
          for (const ph of entry.phonetics || []) {
            const url = safeAudioURL(ph.audio);
            if (url) options.push(url);
          }
        }
        const best =
          options.find(x => hasRecordedAccent(x, accent)) ||
          options.find(x => !/(?:^|[-_.])(?:us|gb|uk)(?:[-_.]|$)/.test(x.toLowerCase()));
        if (best) rememberURL(key, best);
        else rememberAudioMiss(key);
        return best || null;
      } catch {
        rememberAudioMiss(key);
        return null;
      } finally {
        clearTimeout(timeout);
        pendingLookups.delete(key);
      }
    })();

    pendingLookups.set(key, p);
    return p;
  }

  // Preload an <audio> element into the LRU pool so clicks play at ~0ms latency
  function ensurePoolEntry(word, accent = 'us', explicitUrl = null) {
    const key = word.toLowerCase() + '|' + accent;
    const url = explicitUrl || urlCache.get(key) || directPronunciationURL(word, accent);
    if (!url) return null;

    const existing = audioPool.get(key);
    if (existing && !existing.failed && existing.url === url) {
      audioPool.delete(key);
      audioPool.set(key, existing);
      return existing;
    }
    if (existing) evictPoolEntry(key);

    const el = new Audio();
    el.preload = 'auto';
    el.src = url;
    const entry = { el, url, ready: false, failed: false };
    el.oncanplaythrough = () => {
      entry.ready = true;
    };
    el.onerror = () => {
      entry.failed = true;
    };
    try {
      el.load();
    } catch (_) {}

    audioPool.set(key, entry);
    while (audioPool.size > AUDIO_POOL_LIMIT) {
      evictPoolEntry(audioPool.keys().next().value);
    }
    return entry;
  }

  function prefetchAudio(word, accent = 'us') {
    if (
      audioMode !== 'recording' ||
      navigator.onLine === false ||
      document.hidden ||
      !word
    ) {
      return false;
    }
    const key = word.toLowerCase() + '|' + accent;
    const existing = audioPool.get(key);
    if (existing && !existing.failed) return false;
    if (audioWarming >= AUDIO_PREFETCH_LIMIT) return false;
    audioWarming++;
    const entry = ensurePoolEntry(word, accent);
    const release = () => {
      audioWarming = Math.max(0, audioWarming - 1);
    };
    if (!entry) {
      release();
      return false;
    }
    const timer = setTimeout(release, 900);
    const done = () => {
      clearTimeout(timer);
      release();
    };
    entry.el.addEventListener('canplay', done, { once: true });
    entry.el.addEventListener('error', done, { once: true });
    return true;
  }

  function warmAudio(wordsToWarm) {
    if (!Array.isArray(wordsToWarm)) return;
    for (const word of wordsToWarm.slice(0, AUDIO_PREFETCH_LIMIT)) {
      if (audioWarming >= AUDIO_PREFETCH_LIMIT) break;
      if (/^[a-z][a-z'-]{1,48}$/i.test(word)) prefetchAudio(word, 'us');
    }
  }

  function playEntry(entry, token, timeoutMs = 1200) {
    if (!entry || entry.failed || token !== audioRequestToken) return Promise.resolve(false);
    return new Promise(resolve => {
      let completed = false;
      const el = entry.el;
      const cleanup = () => {
        el.onplaying = null;
        el.onerror = null;
      };
      const done = ok => {
        if (completed) return;
        completed = true;
        clearTimeout(timer);
        cleanup();
        if (!ok) {
          entry.failed = true;
          try {
            el.pause();
          } catch (_) {}
          if (activeElement === el) activeElement = null;
        } else {
          activeAudioLabel = '在线真人发音';
        }
        resolve(ok);
      };
      const timer = setTimeout(() => done(false), timeoutMs);
      try {
        activeElement = el;
        el.onplaying = () => done(token === audioRequestToken);
        el.onerror = () => done(false);
        if (el.readyState >= 2) {
          try {
            el.currentTime = 0;
          } catch (_) {}
        }
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => done(false));
        }
      } catch {
        done(false);
      }
    });
  }

  async function speak(word, accent = 'us') {
    const token = ++audioRequestToken;
    stopActiveElement();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (audioMode === 'speech' || navigator.onLine === false) {
      browserSpeech(word, accent);
      return;
    }

    const key = word.toLowerCase() + '|' + accent;

    // 1. Fast path: play preloaded pool element or 1-hop cached/direct stream immediately
    const primaryUrl = urlCache.get(key) || directPronunciationURL(word, accent);
    if (primaryUrl) {
      const entry = ensurePoolEntry(word, accent, primaryUrl);
      if (await playEntry(entry, token, 1150)) {
        rememberURL(key, primaryUrl);
        return;
      }
      if (token !== audioRequestToken) return;
      evictPoolEntry(key);
      if (urlCache.get(key) === primaryUrl) urlCache.delete(key);
    }

    // 2. Fallback online source: dictionaryapi.dev recorded audio
    const dictUrl = await Promise.race([
      audioFromDictionary(word, accent),
      new Promise(resolve => setTimeout(() => resolve(null), 950))
    ]);
    if (token !== audioRequestToken) return;
    if (dictUrl && dictUrl !== primaryUrl) {
      const fallbackEntry = ensurePoolEntry(word, accent, dictUrl);
      if (await playEntry(fallbackEntry, token, 1200)) return;
      if (token !== audioRequestToken) return;
      evictPoolEntry(key);
    }

    // 3. Final instant fallback: browser Web Speech API
    if (token === audioRequestToken) {
      browserSpeech(word, accent);
    }
  }

  function installPrefetchListener() {
    const warmTarget = target => {
      const b = target?.closest?.('[data-speak], [data-reading-audio]');
      if (!b) return;
      const word = b.dataset.speak || b.dataset.readingAudio;
      if (word) prefetchAudio(word, b.dataset.accent || 'us');
    };
    document.addEventListener('pointerover', e => warmTarget(e.target), { passive: true });
    document.addEventListener('pointerdown', e => warmTarget(e.target), { passive: true });
    document.addEventListener('focusin', e => warmTarget(e.target), { passive: true });
  }

  return {
    getAudioMode: () => audioMode,
    setAudioMode: mode => {
      audioMode = mode === 'speech' ? 'speech' : 'recording';
      try {
        localStorage.setItem('lexicon-audio-mode', audioMode);
      } catch (_) {}
    },
    getActiveAudioLabel: () => activeAudioLabel,
    prefetchAudio,
    warmAudio,
    speak,
    browserSpeech,
    installPrefetchListener
  };
}
