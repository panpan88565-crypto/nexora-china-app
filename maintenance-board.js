/* 奈索拉竖屏公告维护板块（2026-12-15 维护夜）
   数据源 maintenance.json: {active, mode:"full"|"temporary", title, reason, endsAt, etaText,
     items?:[{tag,title,time,summary}], resourceSizeMB?}
   full=大维护全屏公告+品牌宣传画面；temporary=顶部公告条，刷视频/互动正常，
   禁用 longpress/publish/dmSend/profileEdit/wallet/settings（其他模块用 isDisabled 查询）。
   维护结束（active=false 或 endsAt 已过）自动消失，并触发资源下载进度条后进入应用。
   背景为 CSS 品牌渐变宣传画面，无外部图片。 */
(function () {
  'use strict';
  var DISABLED = ['longpress', 'publish', 'dmSend', 'profileEdit', 'wallet', 'settings'];
  var state = { data: null, wasActive: false, timer: null, poll: null, carousel: 0, carTimer: null };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var CSS = ''
    + '.nxmb{position:fixed;inset:0;z-index:10050;display:flex;flex-direction:column;color:#fff;'
    + 'background:radial-gradient(120% 60% at 85% -10%,rgba(255,196,64,.55),transparent 60%),'
    + 'radial-gradient(100% 55% at -10% 110%,rgba(0,212,255,.45),transparent 60%),'
    + 'linear-gradient(165deg,#2b1055 0%,#7597de 55%,#ff7e5f 130%);font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}'
    + '.nxmb-stars{position:absolute;inset:0;pointer-events:none;opacity:.7;background-image:'
    + 'radial-gradient(2px 2px at 12% 18%,#fff,transparent),radial-gradient(1.5px 1.5px at 78% 12%,#fff,transparent),'
    + 'radial-gradient(2px 2px at 62% 30%,#ffe9a8,transparent),radial-gradient(1.5px 1.5px at 30% 8%,#fff,transparent),'
    + 'radial-gradient(2px 2px at 90% 42%,#fff,transparent),radial-gradient(1.5px 1.5px at 8% 55%,#cfe8ff,transparent)}'
    + '.nxmb-top{position:relative;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 14px) 16px 10px}'
    + '.nxmb-logo{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#ffd54d,#ff7e5f);display:flex;align-items:center;justify-content:center;font-weight:900;color:#4a1d00;font-size:18px;box-shadow:0 4px 14px rgba(0,0,0,.35)}'
    + '.nxmb-top h1{font-size:19px;margin:0;letter-spacing:.14em;text-shadow:0 2px 8px rgba(0,0,0,.4)}'
    + '.nxmb-top .nxmb-brand{margin-left:auto;font-size:13px;opacity:.92;letter-spacing:.3em;font-weight:700}'
    + '.nxmb-body{position:relative;flex:1;overflow-y:auto;padding:6px 14px 14px;-webkit-overflow-scrolling:touch}'
    + '.nxmb-hero{position:relative;border-radius:20px;padding:26px 20px 34px;min-height:168px;overflow:hidden;'
    + 'background:linear-gradient(135deg,rgba(255,255,255,.24),rgba(255,255,255,.06));border:1px solid rgba(255,255,255,.45);'
    + 'box-shadow:0 14px 34px rgba(20,8,60,.45);backdrop-filter:blur(6px)}'
    + '.nxmb-hero .nxmb-kicker{font-size:12px;letter-spacing:.35em;opacity:.9}'
    + '.nxmb-hero h2{margin:8px 0 8px;font-size:30px;line-height:1.25;text-shadow:0 3px 12px rgba(0,0,0,.35)}'
    + '.nxmb-hero p{margin:0;font-size:14.5px;line-height:1.65;opacity:.96}'
    + '.nxmb-orb{position:absolute;right:-34px;bottom:-44px;width:150px;height:150px;border-radius:50%;'
    + 'background:radial-gradient(circle at 35% 30%,#fff7d6,#ffb347 55%,#ff6b4a);box-shadow:0 0 60px rgba(255,170,60,.8)}'
    + '.nxmb-dots{display:flex;gap:7px;justify-content:center;margin:12px 0 4px}'
    + '.nxmb-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.45)}'
    + '.nxmb-dots i.on{background:#fff;width:20px;border-radius:4px}'
    + '.nxmb-sec{margin:16px 2px 8px;font-size:15px;font-weight:800;letter-spacing:.12em}'
    + '.nxmb-item{display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.96);color:#1c1c28;border-radius:16px;'
    + 'padding:14px 14px;margin-bottom:10px;box-shadow:0 6px 18px rgba(20,8,60,.28);cursor:pointer;border:0;width:100%;text-align:left}'
    + '.nxmb-tag{flex:none;font-size:11px;font-weight:800;color:#fff;background:linear-gradient(135deg,#ff8a3d,#ff5f6d);border-radius:6px;padding:3px 7px}'
    + '.nxmb-item .t{font-size:15px;font-weight:700;line-height:1.4}'
    + '.nxmb-item .s{font-size:12.5px;color:#6b6b7a;line-height:1.5;margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'
    + '.nxmb-item .tm{font-size:11.5px;color:#a0a0ae;margin-top:4px}'
    + '.nxmb-arrow{flex:none;width:30px;height:30px;border-radius:50%;background:#2f7bff;color:#fff;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800}'
    + '.nxmb-foot{position:relative;display:flex;align-items:center;gap:14px;padding:14px 16px calc(env(safe-area-inset-bottom,0px) + 16px);'
    + 'background:linear-gradient(180deg,rgba(30,16,70,.25),rgba(24,12,58,.72));border-top:1px solid rgba(255,255,255,.25)}'
    + '.nxmb-eta{flex:1;font-size:13px;line-height:1.5}.nxmb-eta b{font-size:19px;font-variant-numeric:tabular-nums}'
    + '.nxmb-reload{flex:none;border:0;border-radius:14px;padding:15px 30px;font-size:17px;font-weight:900;color:#173a05;cursor:pointer;'
    + 'background:linear-gradient(180deg,#b8f06a,#69c81e);box-shadow:0 6px 0 #3f7d0d,0 12px 22px rgba(0,0,0,.35)}'
    + '.nxmb-reload:active{transform:translateY(4px);box-shadow:0 2px 0 #3f7d0d}'
    + '.nxmb-bar{position:fixed;top:0;left:0;right:0;z-index:10040;padding:calc(env(safe-area-inset-top,0px) + 9px) 14px 9px;'
    + 'background:linear-gradient(90deg,#3a1c71,#d76d77);color:#fff;font-size:13px;line-height:1.5;display:flex;gap:10px;align-items:center;'
    + 'box-shadow:0 4px 16px rgba(0,0,0,.3);font-family:system-ui,-apple-system,"PingFang SC",sans-serif}'
    + '.nxmb-bar b{flex:none}.nxmb-bar span{flex:1}.nxmb-bar button{flex:none;border:1px solid rgba(255,255,255,.7);background:transparent;color:#fff;border-radius:999px;padding:4px 12px;font-size:12.5px}'
    + '.nxdl{position:fixed;inset:0;z-index:10060;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#fff;'
    + 'background:radial-gradient(110% 60% at 80% 0%,rgba(255,196,64,.5),transparent 60%),linear-gradient(165deg,#2b1055,#7597de 70%,#ff7e5f 135%);'
    + 'font-family:system-ui,-apple-system,"PingFang SC",sans-serif;padding:24px}'
    + '.nxdl h2{margin:0;font-size:24px;letter-spacing:.1em}.nxdl .sub{opacity:.92;font-size:14px;text-align:center;line-height:1.7}'
    + '.nxdl-track{width:min(86vw,340px);height:14px;border-radius:8px;background:rgba(255,255,255,.28);overflow:hidden}'
    + '.nxdl-fill{height:100%;width:0%;border-radius:8px;background:linear-gradient(90deg,#b8f06a,#69c81e);transition:width .25s}'
    + '.nxdl-pct{font-size:15px;font-variant-numeric:tabular-nums}';

  function injectCSS() {
    if (document.getElementById('nxmb-css')) return;
    var s = document.createElement('style'); s.id = 'nxmb-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function fmtRemain(ms) {
    if (ms <= 0) return '即将恢复';
    var m = Math.ceil(ms / 60000), h = Math.floor(m / 60);
    return h > 0 ? (h + ' 小时 ' + (m % 60) + ' 分钟') : (m + ' 分钟');
  }
  function slidesOf(d) {
    var base = [{ kicker: 'NEXORA · 系统维护', title: d.title || '系统维护中', text: d.reason || '我们正在维护升级，马上回来。' }];
    (d.slides || []).forEach(function (s) { base.push({ kicker: s.kicker || '奈索拉资讯', title: s.title || '', text: s.text || s.summary || '' }); });
    if (base.length === 1) base.push({ kicker: '奈索拉资讯', title: '维护后资源更新', text: '维护结束将自动下载最新资源包，下载完成直接进入应用，无需重新安装。' });
    return base;
  }
  function itemsOf(d) {
    if (d.items && d.items.length) return d.items;
    return [
      { tag: '公告', title: d.title || '系统维护公告', time: d.etaText || '', summary: d.reason || '' },
      { tag: '资讯', title: '维护期间说明', time: '', summary: d.mode === 'temporary' ? '刷视频与互动正常；长按更多、发布拍摄、私信发送、资料修改、钱包与设置暂时禁用。' : '维护期间暂时无法进入应用，账号与作品不受影响。' },
      { tag: '资讯', title: '恢复后自动更新资源', time: '', summary: '维护结束自动下载资源包并进入应用，版本保持不变。' }
    ];
  }
  function removeUI() {
    ['nxmbRoot', 'nxmbBar'].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
    clearInterval(state.timer); clearInterval(state.carTimer);
  }
  function renderFull(d) {
    injectCSS(); removeUI();
    var slides = slidesOf(d);
    var root = document.createElement('div'); root.className = 'nxmb'; root.id = 'nxmbRoot';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '系统维护');
    root.innerHTML = '<div class="nxmb-stars"></div>'
      + '<div class="nxmb-top"><div class="nxmb-logo">奈</div><h1>系统维护</h1><div class="nxmb-brand">奈索拉</div></div>'
      + '<div class="nxmb-body"><div class="nxmb-hero"><div class="nxmb-orb"></div>'
      + '<div class="nxmb-kicker" data-k></div><h2 data-t></h2><p data-p></p></div>'
      + '<div class="nxmb-dots">' + slides.map(function () { return '<i></i>'; }).join('') + '</div>'
      + '<div class="nxmb-sec">资讯与公告</div><div data-items></div></div>'
      + '<div class="nxmb-foot"><div class="nxmb-eta">⏳ 预计剩余时间<br><b data-eta>—</b><div data-eta2 style="opacity:.85"></div></div>'
      + '<button class="nxmb-reload" type="button">重新载入</button></div>';
    document.body.appendChild(root);
    var box = root.querySelector('[data-items]');
    itemsOf(d).forEach(function (it) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'nxmb-item';
      b.innerHTML = '<span class="nxmb-tag">' + esc(it.tag || '公告') + '</span><span style="flex:1;min-width:0">'
        + '<span class="t">' + esc(it.title) + '</span><span class="s">' + esc(it.summary || '') + '</span>'
        + (it.time ? '<span class="tm">' + esc(it.time) + '</span>' : '') + '</span><span class="nxmb-arrow">›</span>';
      b.onclick = function () { showDetail(it); };
      box.appendChild(b);
    });
    function showSlide(i) {
      state.carousel = ((i % slides.length) + slides.length) % slides.length;
      var s = slides[state.carousel];
      root.querySelector('[data-k]').textContent = s.kicker;
      root.querySelector('[data-t]').textContent = s.title;
      root.querySelector('[data-p]').textContent = s.text;
      root.querySelectorAll('.nxmb-dots i').forEach(function (dot, j) { dot.className = j === state.carousel ? 'on' : ''; });
    }
    showSlide(0);
    state.carTimer = setInterval(function () { showSlide(state.carousel + 1); }, 4500);
    root.querySelector('.nxmb-hero').addEventListener('click', function () { showSlide(state.carousel + 1); });
    root.querySelector('.nxmb-reload').onclick = function () { refresh(true); };
    tickEta(root, d);
    state.timer = setInterval(function () { tickEta(root, d); }, 1000);
  }
  function showDetail(it) {
    var old = document.getElementById('nxmbDetail'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'nxmbDetail';
    m.style.cssText = 'position:fixed;inset:0;z-index:10055;background:rgba(10,6,30,.6);display:flex;align-items:flex-end;justify-content:center';
    m.innerHTML = '<div style="background:#fff;color:#1c1c28;width:100%;max-height:72vh;overflow:auto;border-radius:22px 22px 0 0;padding:22px 20px calc(env(safe-area-inset-bottom,0px) + 22px);font-family:system-ui,-apple-system,\'PingFang SC\',sans-serif">'
      + '<div style="font-size:12px;color:#ff6b4a;font-weight:800">' + esc(it.tag || '公告') + (it.time ? ' · ' + esc(it.time) : '') + '</div>'
      + '<h3 style="margin:8px 0 10px;font-size:19px">' + esc(it.title) + '</h3>'
      + '<p style="margin:0;font-size:14.5px;line-height:1.75;color:#3c3c48">' + esc(it.body || it.summary || '') + '</p>'
      + '<button type="button" style="margin-top:18px;width:100%;border:0;border-radius:14px;padding:14px;font-size:16px;font-weight:800;color:#173a05;background:linear-gradient(180deg,#b8f06a,#69c81e)">知道了</button></div>';
    m.querySelector('button').onclick = function () { m.remove(); };
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    document.body.appendChild(m);
  }
  function tickEta(root, d) {
    var eta = root.querySelector('[data-eta]'), eta2 = root.querySelector('[data-eta2]');
    if (!eta) return;
    var end = d.endsAt ? Date.parse(d.endsAt) : NaN;
    if (!isNaN(end)) {
      var left = end - Date.now();
      eta.textContent = fmtRemain(left);
      eta2.textContent = d.etaText || ('预计 ' + new Date(end).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) + ' 恢复');
      if (left <= 0) refresh(false);
    } else { eta.textContent = d.etaText || '维护中'; eta2.textContent = ''; }
  }
  function renderTemporary(d) {
    injectCSS(); removeUI();
    var bar = document.createElement('div'); bar.className = 'nxmb-bar'; bar.id = 'nxmbBar';
    var end = d.endsAt ? Date.parse(d.endsAt) : NaN;
    bar.innerHTML = '<b>临时维护</b><span>' + esc(d.reason || '部分功能暂时禁用，刷视频与互动正常。')
      + (!isNaN(end) ? ' 预计剩余 ' + fmtRemain(end - Date.now()) + '。' : (d.etaText ? ' ' + esc(d.etaText) : ''))
      + '</span><button type="button">详情</button>';
    bar.querySelector('button').onclick = function () { renderFull(Object.assign({}, d, { mode: 'full' })); };
    document.body.appendChild(bar);
    state.timer = setInterval(function () { if (!isNaN(end) && end - Date.now() <= 0) refresh(false); }, 5000);
  }
  /* 资源下载进度条：sizeMB 包大小；onDone 完成回调；progressFn 可选，返回 0-100 真实进度（或 Promise），不传则模拟 */
  function showResourceDownload(sizeMB, onDone, progressFn) {
    injectCSS();
    var old = document.getElementById('nxdlRoot'); if (old) old.remove();
    var el = document.createElement('div'); el.className = 'nxdl'; el.id = 'nxdlRoot';
    var size = Number(sizeMB) > 0 ? Number(sizeMB) : 0;
    el.innerHTML = '<div class="nxmb-logo" style="width:64px;height:64px;border-radius:18px;font-size:32px">奈</div>'
      + '<h2>正在下载资源包</h2><div class="sub">维护已结束，正在更新最新资源' + (size ? '（约 ' + size + ' MB）' : '') + '<br>下载完成后将直接进入应用</div>'
      + '<div class="nxdl-track"><div class="nxdl-fill"></div></div><div class="nxdl-pct">0%</div>';
    document.body.appendChild(el);
    var fill = el.querySelector('.nxdl-fill'), pct = el.querySelector('.nxdl-pct'), p = 0, done = false;
    function finish() {
      if (done) return; done = true; clearInterval(iv);
      fill.style.width = '100%'; pct.textContent = '100% · 下载完成';
      setTimeout(function () { el.remove(); if (typeof onDone === 'function') onDone(); }, 450);
    }
    var iv = setInterval(function () {
      if (typeof progressFn === 'function') {
        Promise.resolve(progressFn()).then(function (v) {
          p = Math.max(0, Math.min(100, Number(v) || 0));
          fill.style.width = p + '%'; pct.textContent = Math.floor(p) + '%' + (size ? ' · ' + (size * p / 100).toFixed(1) + ' / ' + size + ' MB' : '');
          if (p >= 100) finish();
        }).catch(function () {});
      } else {
        p = Math.min(100, p + 2 + Math.random() * 6);
        fill.style.width = p + '%'; pct.textContent = Math.floor(p) + '%' + (size ? ' · ' + (size * p / 100).toFixed(1) + ' / ' + size + ' MB' : '');
        if (p >= 100) finish();
      }
    }, 220);
    return el;
  }
  function isLive(d) {
    if (!d || !d.active) return false;
    var end = d.endsAt ? Date.parse(d.endsAt) : NaN;
    return isNaN(end) || end > Date.now();
  }
  function privileged() {
    try {
      var me = JSON.parse(localStorage.getItem('nexcn.me') || 'null');
      if (!me) return false;
      var email = String(me.email || '').toLowerCase();
      return email === '2283132244@qq.com' || email === 'panpan88565@gmail.com' ||
        me.role === 'admin' || me.maintenanceAccess === true;
    } catch (e) { return false; }
  }
  function enforced(d) {
    return !!(d && d.active && (d.enforce || d.globalMaintenance || d.forceLogout ||
      ['downtime', 'long', 'full', 'global'].indexOf(d.mode) >= 0 || d.hardBlock));
  }
  function forceLogout(d) {
    window.__NX_MAINTENANCE_ENFORCED = true;
    try {
      if (window.NX_REALTIME && NX_REALTIME.close) NX_REALTIME.close();
      (window.NX_REALTIME_CONNECTIONS || []).forEach(function (c) { try { c.close(); } catch (e) {} });
      document.dispatchEvent(new CustomEvent('nx-maintenance-disconnect'));
      /* 4.18.50:维护永不清除登录/账号键 */
      document.dispatchEvent(new CustomEvent('nx-maintenance-logout', { detail: d }));
    } catch (e) {}
    document.querySelectorAll('video,audio').forEach(function (v) { try { v.pause(); v.muted = true; } catch (e) {} });
  }
  function apply(d, manual) {
    var live = isLive(d);
    if (live && enforced(d) && !privileged()) forceLogout(d);
    if (live) {
      state.wasActive = true;
      if (d.mode === 'temporary' || (enforced(d) && privileged() && !d.hardBlock && d.mode !== 'downtime')) renderTemporary(d); else renderFull(d);
    } else {
      var had = state.wasActive || !!document.getElementById('nxmbRoot') || !!document.getElementById('nxmbBar');
      removeUI(); state.wasActive = false;
      if (had && !manual) showResourceDownload(d && d.resourceSizeMB, function () { /* 直接进入应用：维护层已移除 */ });
      if (had && manual) showResourceDownload(d && d.resourceSizeMB, function () {});
    }
    state.data = d;
  }
  function refresh(manual) {
    /* A1: server + GitHub joint delivery, local file last fallback */
    var urls = ['https://nexora-api.panpan88565.workers.dev/api/maintenance?edition=cn',
      'https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/maintenance.json',
      'https://ghfast.top/https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/maintenance.json',
      'maintenance.json'];
    var i = 0;
    function next() {
      if (i >= urls.length) return Promise.resolve(null);
      return fetch(urls[i++] + '?t=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : next(); })
        .then(function (d) { if (d && d.active !== undefined) { apply(d, manual); return d; } return next(); })
        .catch(next);
    }
    return next();
  }
  window.NexoraMaintenance = {
    isDisabled: function (feature) {
      var d = state.data;
      return !!(isLive(d) && d.mode === 'temporary' && DISABLED.indexOf(feature) >= 0);
    },
    isActive: function () { return isLive(state.data); },
    mode: function () { return isLive(state.data) ? (state.data.mode || 'full') : null; },
    disabledFeatures: DISABLED.slice(),
    show: function (d) { apply(d || state.data || { active: true, mode: 'full' }); },
    hide: function () { removeUI(); state.wasActive = false; },
    refresh: refresh,
    showResourceDownload: showResourceDownload
  };
  function boot() {
    refresh(false);
    ['online', 'pageshow', 'focus'].forEach(function (ev) {
      window.addEventListener(ev, function () { refresh(false); });
    });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) refresh(false);
    });
    state.poll = setInterval(function () { refresh(false); }, 15000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
