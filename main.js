'use strict';
const keys = new Set(),
  stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
let tick = 0,
  saveTick = 0,
  accum = 0,
  lastHud = 0;
function clearControl() {
  stick.id = null;
  stick.dx = stick.dy = 0;
  $('stick').style.display = 'none';
  keys.clear();
}
function direction() {
  let dx = stick.dx,
    dy = stick.dy;
  if (keys.size) {
    dx =
      Number(keys.has('ArrowRight') || keys.has('KeyD')) -
      Number(keys.has('ArrowLeft') || keys.has('KeyA'));
    dy =
      Number(keys.has('ArrowDown') || keys.has('KeyS')) - Number(keys.has('ArrowUp') || keys.has('KeyW'));
  }
  let d = Math.max(1, Math.hypot(dx, dy));
  return [dx / d, dy / d];
}
function enableAudio() {
  sound.load();
  sound.music(sound.track || 'camp');
}
window.addEventListener('pointerdown', enableAudio, { passive: true });
let lastPaid = 0,
  previousAction = '',
  lastSkill = 0;
function conflictView() {
  if (panel === 'conflict') return;
  clearControl();
  sound.music('');
  dialog(
    'conflict',
    '进度已更新',
    '<p>游戏在另一个页面保存了新进度。为防止覆盖，这个页面已暂停。</p>' +
      mainBtn('refresh', '读取最新进度'),
    '',
    false,
  );
}
function checkCurrent() {
  if (canSave && !storageConflict)
    try {
      storageConflict = localStorage.getItem(storageKey) !== previousRaw;
    } catch {
      canSave = false;
      toast('浏览器拒绝了存储请求，当前进度暂时无法保存');
    }
  if (storageConflict) conflictView();
  return !storageConflict;
}
window.addEventListener('storage', (e) => {
  if (e.key === storageKey || e.key === null) checkCurrent();
});
window.addEventListener('pageshow', checkCurrent);
// Wait on the currently selected hero and enemy atlases before starting the clock.
function readyToFight(k) {
  const img = sheets[k];
  if (img.complete && img.naturalWidth) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      img.removeEventListener('load', loaded);
      img.removeEventListener('error', failed);
    };
    const loaded = () => {
      cleanup();
      resolve();
    };
    const failed = () => {
      cleanup();
      reject(new Error(k));
    };
    const timer = setTimeout(failed, 15000);
    img.addEventListener('load', loaded);
    img.addEventListener('error', failed);
    if (img.complete) img.src = 'media/' + k + '.webp';
  });
}
let launchTicket = 0;
document.addEventListener('click', async (e) => {
  let el = e.target.closest('button[data-do]');
  if (!el || el.disabled || !el.isConnected) return;
  let [action, ...params] = el.dataset.do.split(' ');
  if (action === 'refresh') {
    location.reload();
    return;
  }
  if (!checkCurrent() || document.hidden || (panel && !$('panel').contains(el))) return;
  const stamp = performance.now(),
    ticket = ++launchTicket;
  if (
    [
      'train',
      'enhance',
      'learn',
      'hire',
      'buy',
      'chest',
      'merge',
      'mergeYes',
      'scrapYes',
      'fuseAll',
      'buySkin',
      'reroll',
    ].includes(action)
  ) {
    if (previousAction === el.dataset.do && stamp - lastPaid < 260) return;
    previousAction = el.dataset.do;
    lastPaid = stamp;
  }
  if (action === 'pick' || action === 'treasureYes' || action === 'revive') {
    if (lastSkill && stamp - lastSkill < 240) return;
    lastSkill = stamp;
  }
  params = params.map((a) => (isNaN(+a) ? a : +a));
  logTime();
  sfx('tap', 0.27);
  if (action === 'begin' || action === 'restore' || action === 'retry' || action === 'nextStage') {
    const skin = action === 'restore' ? P.run?.skin : P.skin[P.hero];
    const missing = [costumes[skin], 'mob', 'boss', 'skills', 'props', 'icons'].filter(
      (k) => !sheets[k]?.complete || !sheets[k].naturalWidth,
    );
    if (missing.length) {
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = '正在准备战场…';
      try {
        await Promise.all(missing.map(readyToFight));
      } catch {
        if (ticket === launchTicket) toast('战场加载失败，请检查网络后重试');
        return;
      } finally {
        if (el.isConnected && el.disabled) {
          el.disabled = false;
          el.innerHTML = label;
        }
      }
      if (ticket !== launchTicket || !el.isConnected || document.hidden || !checkCurrent()) return;
    }
  }
  if (window.stellar?.act(action, ...params)) return;
  if (!campAction(action, ...params)) battleAction(action, ...params);
});
$('shade').addEventListener('click', (e) => {
  if (e.target === $('shade') && mode === 'home' && panel !== 'conflict')
    document.querySelector('.close')?.click();
});
$('battle').addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || mode !== 'play' || panel || stick.id !== null) return;
  let b = $('stick');
  Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY });
  Object.assign(b.style, { display: 'grid', left: stick.x + 'px', top: stick.y + 'px' });
  b.firstElementChild.style.transform = 'none';
  $('battle').setPointerCapture(e.pointerId);
  $('tip').classList.remove('show');
});
$('battle').addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.id) return;
  let x = e.clientX - stick.x,
    y = e.clientY - stick.y,
    len = Math.hypot(x, y),
    r = Math.max(36, len);
  // Keep the thumb near the edge of the pad, even after a long drag.
  if (len > 46) {
    stick.x = e.clientX - (x * 46) / len;
    stick.y = e.clientY - (y * 46) / len;
    $('stick').style.left = stick.x + 'px';
    $('stick').style.top = stick.y + 'px';
  }
  stick.dx = len < 4 ? 0 : x / r;
  stick.dy = len < 4 ? 0 : y / r;
  $('stick').firstElementChild.style.transform =
    'translate(' + stick.dx * 32 + 'px,' + stick.dy * 32 + 'px)';
});
for (let name of ['pointerup', 'pointercancel', 'lostpointercapture'])
  $('battle').addEventListener(name, (e) => {
    if (e.pointerId === stick.id) clearControl();
  });
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Escape') {
    if (panel) document.querySelector('.close')?.click();
    else if (mode === 'play') pause();
    return;
  }
  if (mode === 'play' && !panel && /^(Arrow|Key[WASD])/.test(e.code)) {
    e.preventDefault();
    keys.add(e.code);
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
function background() {
  launchTicket++;
  if (document.hidden && !lastHidden) lastHidden = Date.now();
  clearControl();
  if (!checkCurrent()) return;
  if (mode === 'play' && !panel) pause();
  logTime();
  if (document.hidden || mode === 'play') save();
  if (document.hidden) sound.music(sound.track);
}
window.addEventListener('pagehide', background);
window.addEventListener('blur', background);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) background();
  else {
    tick = 0;
    if (!checkCurrent()) return;
    if (lastHidden) {
      P.rest = clamp(P.rest + Math.max(0, Date.now() - lastHidden), 0, 28800000);
      lastHidden = 0;
    }
    logTime();
    sound.music(sound.track);
    if (mode === 'home') {
      home();
      refreshTimers(true);
    }
  }
});
window.addEventListener('resize', () => {
  if (mode !== 'home' && run && ground) {
    resizeField();
    paintBattle();
  }
});
let lastTimer = 0;
function refreshTimers(visibility = false) {
  let d = P.today;
  logTime();
  if (panel === 'shop' && shopPage === 0) updateChestClock();
  if (d !== P.today || visibility) {
    if (panel === 'sign') signView();
    else if (panel === 'daily') quests(true);
    if (d !== P.today && !panel) home();
  }
  if (mode === 'home')
    document.querySelector('#nav [data-do="shop"]')?.classList.toggle('dot', Date.now() >= P.free);
}
function loop(t) {
  if (storageConflict) {
    conflictView();
    return;
  }
  if (document.hidden) {
    tick = 0;
    requestAnimationFrame(loop);
    return;
  }
  if (t - lastTimer > 1000) {
    lastTimer = t;
    refreshTimers();
  }
  let dt = Math.min(0.125, (t - (tick || t)) * 0.001);
  tick = t;
  if (mode === 'home') {
    if (!panel) paintCamp(t * 0.001);
  } else if (mode === 'play' && run) {
    if (!panel) {
      accum += dt;
      while (accum >= 1 / 60 && mode === 'play' && !panel) {
        step(1 / 60);
        accum -= 1 / 60;
      }
      if (panel) accum = 0;
      if (t - lastHud > 160) {
        hud();
        lastHud = t;
      }
      if (t - saveTick > 4500) {
        logTime();
        save();
        saveTick = t;
      }
      if (mode === 'play') paintBattle();
    }
  }
  requestAnimationFrame(loop);
}
logTime();
home();
save();
if (
  'serviceWorker' in navigator &&
  !window.stellar &&
  (location.protocol === 'https:' || location.hostname === 'localhost')
) {
  window.addEventListener('load', () =>
    navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).catch(() => {}),
  );
}
requestAnimationFrame(loop);
if (saveNotice) toast(saveNotice);
else if (!canSave) toast('存储不可用，关闭页面后无法保留进度');
