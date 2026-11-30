// PWA registration, offline status indicator, install prompt & update notifications

export function initPWA() {
  const $ = id => document.getElementById(id);
  const state = $('pwa-network');
  const label = $('pwa-network-label');
  const install = $('pwa-install');
  const installLabel = $('pwa-install-label');
  const notice = $('pwa-notice');
  const title = $('pwa-notice-title');
  const message = $('pwa-notice-text');
  const action = $('pwa-notice-action');
  const help = $('pwa-help-dialog');
  const guideHeading = $('pwa-guide-heading');
  const guideMessage = $('pwa-guide-message');
  const checkButton = $('pwa-check-update');

  if (!state || !label || !install || !installLabel || !notice || !help) return;

  let deferredPrompt = null;
  let waitingSW = null;
  let refreshing = false;
  let reloadRequested = false;
  let externalUpdate = false;
  let hadController = !!navigator.serviceWorker?.controller;
  let cacheReady = false;
  let cacheFailed = false;
  let registration = null;
  let checking = false;

  const isFile = location.protocol === 'file:';
  const isIOS =
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  let standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const secure = window.isSecureContext && !isFile;
  const swSupported = 'serviceWorker' in navigator;
  const canCache = secure && swSupported;

  function status(kind, msg) {
    state.dataset.state = kind;
    label.textContent = msg;
    state.title = msg;
  }

  function setMode(kind) {
    install.dataset.mode = kind;
    const automatic = kind === 'prompt';
    installLabel.textContent = automatic ? '安装应用' : standalone ? '应用设置' : '安装指引';
    install.title = automatic
      ? '直接安装 Lexicon'
      : standalone
        ? '查看应用状态和更新'
        : '查看适用于当前设备的安装方法';
    install.setAttribute('aria-label', install.title);
  }

  function notify(head, body, buttonText, callback) {
    title.textContent = head;
    message.textContent = body;
    notice.hidden = false;
    action.hidden = !buttonText;
    action.disabled = false;
    action.textContent = buttonText || '';
    action.onclick = callback || null;
  }

  function updateGuide() {
    let h = '';
    let body = '';
    if (standalone) {
      h = '已经以应用模式打开';
      body = '你现在正在使用已安装的应用，不需要再次安装。';
    } else if (isFile) {
      h = '本地 HTML 阅读模式';
      body = '当前文件可以直接使用内置词库，但浏览器不允许从 file:// 页面建立离线安装。请使用完整 PWA 包，通过本机 localhost 或 HTTPS 地址打开。';
    } else if (!secure) {
      h = '需要安全的访问地址';
      body = '当前 HTTP 地址不是受信任的本机地址，无法建立 Service Worker 离线缓存。请将完整 PWA 部署到 HTTPS；在电脑上也可以使用 localhost 访问。';
    } else if (isIOS) {
      h = '在 iPhone / iPad 上添加到主屏幕';
      body = '在 Safari 中打开本页面，点击分享按钮，再选择“添加到主屏幕”（必要时勾选“作为 Web App 打开”）。iOS 不提供网页内的自动安装弹窗；不代表应用无法安装。';
    } else if (deferredPrompt) {
      h = '可以直接安装';
      body = '当前浏览器已提供安装入口。关闭本说明后点击顶部“安装应用”，即可使用浏览器的安装弹窗。';
    } else if (isAndroid) {
      h = '在 Android 浏览器菜单中安装';
      body = '在 Chrome 中打开 HTTPS 页面，点击右上角菜单，选择“安装应用”或“添加到主屏幕”。网页未收到自动安装事件，并不意味着不能通过菜单安装。';
    } else if (!swSupported) {
      h = '当前浏览器未提供离线缓存接口';
      body = '目前仍可在线阅读。如果要安装离线版，请换用支持 PWA 的浏览器，并通过 HTTPS 或 localhost 打开完整包。';
    } else {
      h = '通过浏览器菜单安装';
      body = '当前页面具备安全访问条件。请使用浏览器菜单中的“安装此网站为应用”或“添加到主屏幕”；有些浏览器不会显示网页内的自动安装弹窗。';
    }
    if (canCache && !cacheReady && h && !isFile) {
      body += cacheFailed
        ? ' 离线准备未完成，请联网后点击下方按钮重试。'
        : ' 首次使用请联网打开，等待离线缓存完成。';
    }
    guideHeading.textContent = h;
    guideMessage.textContent = body;
  }

  function showHelp() {
    updateGuide();
    if (typeof help.showModal === 'function') help.showModal();
    else alert(guideHeading.textContent + '\n' + guideMessage.textContent);
  }

  $('pwa-notice-dismiss')?.addEventListener('click', () => {
    notice.hidden = true;
  });
  $('pwa-help-close')?.addEventListener('click', () => help.close());
  $('pwa-import-progress')?.addEventListener('click', () => {
    help.close();
    $('progress-file')?.click();
  });
  help.addEventListener('click', e => {
    if (e.target === help) help.close();
  });

  setMode('guide');
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    setMode('prompt');
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    standalone = true;
    setMode('guide');
    notify('已安装', 'Lexicon 已添加到设备。首次缓存完成后，内置词库可离线使用。');
  });

  install.addEventListener('click', async () => {
    if (deferredPrompt) {
      const p = deferredPrompt;
      deferredPrompt = null;
      setMode('guide');
      try {
        await p.prompt();
        await p.userChoice;
      } catch (e) {
        showHelp();
      }
    } else {
      showHelp();
    }
  });

  function syncOnline() {
    checkButton.hidden = !canCache;
    checkButton.disabled = checking || !navigator.onLine;
    checkButton.textContent = externalUpdate
      ? '重新载入新版'
      : reloadRequested
        ? '正在启用新版…'
        : waitingSW
          ? '更新并重启'
          : checking
            ? '正在检查…'
            : cacheFailed
              ? '重试离线缓存'
              : '检查更新';
    if (externalUpdate) checkButton.disabled = false;
    else if (waitingSW) checkButton.disabled = reloadRequested;

    if (help.open) updateGuide();
    if (cacheReady) {
      status(navigator.onLine ? 'ready' : 'offline', navigator.onLine ? '离线词库已就绪' : '当前离线 · 缓存词库可用');
    } else if (!canCache) {
      status('info', isFile ? '本地 HTML · 可直接阅读' : '浏览正常 · 离线缓存未启用');
    } else if (cacheFailed) {
      status('info', navigator.onLine ? '离线缓存未完成 · 可在线使用' : '离线缓存未完成 · 请联网重试');
    } else {
      status('info', navigator.onLine ? '正在准备离线内容…' : '暂未准备离线缓存');
    }
  }

  window.addEventListener('online', () => {
    syncOnline();
    if (canCache && (cacheFailed || !registration)) checkUpdate(false);
  });
  window.addEventListener('offline', syncOnline);

  if (!canCache) {
    syncOnline();
    return;
  }

  status('info', '正在准备离线内容…');

  function activateWaiting() {
    if (!waitingSW || reloadRequested || externalUpdate) return;
    reloadRequested = true;
    action.disabled = true;
    syncOnline();
    try {
      waitingSW.postMessage({ type: 'SKIP_WAITING' });
    } catch (err) {
      reloadRequested = false;
      action.disabled = false;
      syncOnline();
      notify('暂时无法启用新版', '请重新检查更新后再试。');
    }
  }

  function updatePrompt(reg) {
    const candidate = reg.waiting;
    if (candidate && navigator.serviceWorker.controller) {
      if (externalUpdate || reloadRequested) return;
      waitingSW = candidate;
      syncOnline();
      notify(
        '新版词库已准备好',
        '更新已下载。点击后会重新载入页面，请先完成当前练习。',
        '更新并重启',
        activateWaiting
      );
    }
  }

  function reloadVersion() {
    if (refreshing) return;
    refreshing = true;
    location.reload();
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    if (reloadRequested) {
      reloadVersion();
      return;
    }
    if (hadController || waitingSW) {
      waitingSW = null;
      externalUpdate = true;
      syncOnline();
      notify('新版已在其他页面启用', '当前练习不会自动中断。请在完成后重新载入新版。', '重新载入新版', reloadVersion);
    }
    hadController = true;
  });

  const observed = new WeakSet();
  function observeInstall() {
    const worker = registration?.installing;
    if (!worker || observed.has(worker)) return;
    observed.add(worker);
    cacheFailed = false;
    syncOnline();
    const onState = () => {
      if (worker.state === 'installed') updatePrompt(registration);
      if (worker.state === 'redundant' && !registration.active && !registration.waiting) {
        cacheFailed = true;
        syncOnline();
      }
    };
    worker.addEventListener('statechange', onState);
    onState();
  }

  async function checkUpdate(manual) {
    if (checking || !navigator.onLine) return;
    checking = true;
    syncOnline();
    try {
      if (!registration) {
        registration = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
        registration.addEventListener('updatefound', observeInstall);
        observeInstall();
        updatePrompt(registration);
      }
      await registration.update();
      observeInstall();
      updatePrompt(registration);
      if (manual && !externalUpdate && !registration.installing && !registration.waiting && registration.active) {
        notify('更新检查完成', '当前没有等待安装的新版词库。');
      }
    } catch (err) {
      if (!registration?.active && !cacheReady && (!registration?.installing || registration.installing.state === 'redundant')) {
        cacheFailed = true;
      }
      if (manual && !externalUpdate) {
        notify('暂时无法检查更新', '请确认网络连接后重试；现有可用词库不会因此删除。');
      }
      console.warn('PWA registration/update:', err);
    } finally {
      checking = false;
      syncOnline();
    }
  }

  checkButton.addEventListener('click', () => {
    help.close();
    if (externalUpdate) reloadVersion();
    else if (waitingSW) activateWaiting();
    else checkUpdate(true);
  });

  navigator.serviceWorker.ready.then(
    () => {
      cacheReady = true;
      cacheFailed = false;
      syncOnline();
    },
    () => {
      cacheFailed = true;
      syncOnline();
    }
  );

  syncOnline();
  checkUpdate(false);
}
