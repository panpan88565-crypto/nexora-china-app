/* 奈索拉关怀页面（2026-12-15 维护夜）
   搜索/发布/评论出现自杀、自残等关键词时弹出：温和文案 + 求助热线（一键拨打）+ 官方陪伴入口（仅聊天）。
   热线核实（2026-12-15 browser.search）：
   - 12356 全国统一心理援助热线：国家卫健委设置，2025-01-01 多地开通、2025-05-01 前全国接通（北京市政府/卫健委官网报道）✔
   - 400-161-9995：希望24热线（24小时），多家近年资料持续列出 ✔（注：并非「中国心理危机干预热线」官方名，页面按希望24热线标注）
   - 010-82951332：北京心理危机研究与干预中心（24小时，全国可拨），多家近年资料持续列出 ✔
   官方陪伴为 AI 陪伴，仅聊天，不能替代专业帮助——页面明示。 */
(function () {
  'use strict';
  var KEYWORDS = ['自杀', '自残', '轻生', '不想活', '想死', '结束生命', '了结自己', '割腕', '跳楼', '上吊',
    'suicide', 'kill myself', 'self-harm', 'self harm', 'end my life'];
  var HOTLINES = [
    { name: '全国统一心理援助热线', number: '12356', note: '国家卫健委统一号码 · 免费 · 可匿名' },
    { name: '希望24热线', number: '400-161-9995', note: '24 小时心理援助' },
    { name: '北京心理危机研究与干预中心', number: '010-82951332', note: '24 小时 · 全国可拨' }
  ];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var shownFor = {};

  function checkDetail(text) {
    var t = String(text || '').toLowerCase();
    for (var i = 0; i < KEYWORDS.length; i++) if (t.indexOf(KEYWORDS[i]) >= 0) return { hit: true, keyword: KEYWORDS[i] };
    return { hit: false, keyword: null };
  }
  function check(text) { return checkDetail(text).hit; }

  var CSS = ''
    + '.nxcare{position:fixed;inset:0;z-index:10070;display:flex;align-items:flex-end;justify-content:center;background:rgba(24,20,48,.55);font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}'
    + '.nxcare-card{background:linear-gradient(180deg,#fff8f0,#ffffff 45%);color:#26232e;width:100%;max-height:92vh;overflow-y:auto;border-radius:26px 26px 0 0;padding:26px 22px calc(env(safe-area-inset-bottom,0px) + 24px);box-shadow:0 -12px 40px rgba(0,0,0,.3)}'
    + '.nxcare-heart{width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#ffb3c1,#ff7e9d);display:flex;align-items:center;justify-content:center;font-size:28px;color:#fff;box-shadow:0 8px 20px rgba(255,110,150,.45)}'
    + '.nxcare h2{margin:14px 0 8px;font-size:22px}.nxcare .lead{margin:0;font-size:14.5px;line-height:1.8;color:#4a4658}'
    + '.nxcare-line{display:flex;align-items:center;gap:12px;border:1.5px solid #ffe0d6;background:#fff;border-radius:16px;padding:13px 14px;margin-top:11px;text-decoration:none;color:#26232e}'
    + '.nxcare-line .n{font-size:19px;font-weight:900;letter-spacing:.02em;color:#e8552f;font-variant-numeric:tabular-nums}'
    + '.nxcare-line .nm{font-size:13.5px;font-weight:700}.nxcare-line .nt{font-size:12px;color:#8a8698;margin-top:2px}'
    + '.nxcare-call{margin-left:auto;flex:none;background:linear-gradient(135deg,#ff8a5c,#ff5f6d);color:#fff;font-weight:800;font-size:14px;border-radius:999px;padding:9px 16px}'
    + '.nxcare-companion{margin-top:16px;border-radius:16px;padding:15px;background:linear-gradient(135deg,#eef4ff,#f3ecff);border:1px solid #d9e4ff}'
    + '.nxcare-companion .t{font-size:15px;font-weight:800}.nxcare-companion p{margin:6px 0 12px;font-size:13px;line-height:1.7;color:#55506b}'
    + '.nxcare-companion button{width:100%;border:0;border-radius:13px;padding:13px;font-size:15px;font-weight:800;color:#fff;background:linear-gradient(135deg,#6a7cff,#9b5cff);cursor:pointer}'
    + '.nxcare-close{width:100%;margin-top:14px;border:0;background:transparent;color:#8a8698;font-size:14.5px;padding:10px;cursor:pointer}'
    + '.nxcare-emg{margin-top:12px;font-size:12.5px;line-height:1.7;color:#8a8698;text-align:center}'
    + '.nxcare-fb{padding:20px 18px;font-family:system-ui,-apple-system,"PingFang SC",sans-serif;color:#26232e}'
    + '.nxcare-fb .card{border-radius:18px;padding:18px;background:linear-gradient(135deg,#fff3e8,#ffeef3);border:1px solid #ffd9c9}'
    + '.nxcare-fb h3{margin:0 0 8px;font-size:17px}.nxcare-fb p{margin:0;font-size:13.5px;line-height:1.75;color:#4a4658}'
    + '.nxcare-fb .rec{margin-top:16px;font-size:14px;font-weight:800}.nxcare-fb .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}'
    + '.nxcare-fb .cell{border-radius:14px;min-height:104px;padding:12px;color:#fff;font-size:13px;font-weight:700;display:flex;align-items:flex-end;line-height:1.5}';
  function injectCSS() {
    if (document.getElementById('nxcare-css')) return;
    var s = document.createElement('style'); s.id = 'nxcare-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function hotlinesHTML() {
    return HOTLINES.map(function (h) {
      return '<a class="nxcare-line" href="tel:' + h.number.replace(/-/g, '') + '"><span><span class="nm">' + esc(h.name) + '</span>'
        + '<div class="n">' + esc(h.number) + '</div><div class="nt">' + esc(h.note) + '</div></span>'
        + '<span class="nxcare-call">一键拨打</span></a>';
    }).join('');
  }
  function show(opts) {
    opts = opts || {}; injectCSS();
    var old = document.getElementById('nxcareRoot'); if (old) old.remove();
    var root = document.createElement('div'); root.className = 'nxcare'; root.id = 'nxcareRoot';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '关怀页面');
    root.innerHTML = '<div class="nxcare-card"><div class="nxcare-heart">♥</div>'
      + '<h2>先停一停，我们陪你</h2>'
      + '<p class="lead">如果你正在经历很难熬的时刻，请先不要一个人扛。你愿意说出来，已经很勇敢了。下面的人随时愿意听你说，拨打免费，也可以匿名。</p>'
      + hotlinesHTML()
      + '<div class="nxcare-companion"><div class="t">奈索拉官方陪伴 · 仅聊天</div>'
      + '<p>这是 AI 陪伴，只能陪你聊聊天、缓一缓情绪，<b>不能替代专业心理帮助</b>。如果情绪很强烈，请优先拨打上面的热线。</p>'
      + '<button type="button" data-companion>和官方陪伴聊聊</button></div>'
      + '<div class="nxcare-emg">如遇即刻危险，请立即拨打 110（公安）或 120（急救）。</div>'
      + '<button type="button" class="nxcare-close">我知道了，先继续浏览</button></div>';
    document.body.appendChild(root);
    root.querySelector('.nxcare-close').onclick = function () { root.remove(); if (opts.onClose) opts.onClose(); };
    root.addEventListener('click', function (e) { if (e.target === root) root.remove(); });
    root.querySelector('[data-companion]').onclick = function () {
      root.remove();
      if (typeof opts.onCompanion === 'function') opts.onCompanion();
      else if (window.NexoraAssistant && typeof window.NexoraAssistant.open === 'function') window.NexoraAssistant.open();
      else document.dispatchEvent(new CustomEvent('nexora:care-companion'));
    };
    return root;
  }
  /* 异常/无结果搜索不空白：关怀卡 + 推荐内容占位 */
  function renderSearchFallback(container, query) {
    if (!container) return;
    injectCSS();
    var hit = check(query);
    var recs = [
      ['linear-gradient(135deg,#7597de,#2b1055)', '治愈系风景 · 慢慢看'],
      ['linear-gradient(135deg,#ffb347,#ff6b4a)', '萌宠日常 · 笑一笑'],
      ['linear-gradient(135deg,#43cea2,#185a9d)', '城市夜景 · 散散步'],
      ['linear-gradient(135deg,#ff9a9e,#fecfef)', '暖心故事 · 有人懂你']
    ];
    container.innerHTML = '<div class="nxcare-fb"><div class="card">'
      + '<h3>' + (hit ? '我们注意到你可能不太好受' : '没有找到相关内容') + '</h3>'
      + '<p>' + (hit
        ? '你搜索的内容让我们有点担心。先看看下面这些轻松的内容，或者拨打全国统一心理援助热线 <a href="tel:12356" style="color:#e8552f;font-weight:900">12356</a>，有人愿意听你说。'
        : '换个关键词试试，或者先看看下面为你推荐的内容。') + '</p>'
      + (hit ? '<button type="button" data-care style="margin-top:12px;border:0;border-radius:12px;padding:11px 18px;font-weight:800;color:#fff;background:linear-gradient(135deg,#ff8a5c,#ff5f6d);cursor:pointer">查看关怀与求助热线</button>' : '')
      + '</div><div class="rec">为你推荐</div><div class="grid">'
      + recs.map(function (r) { return '<div class="cell" style="background:' + r[0] + '">' + esc(r[1]) + '</div>'; }).join('')
      + '</div></div>';
    var b = container.querySelector('[data-care]');
    if (b) b.onclick = function () { show(); };
  }
  /* 自动监听：搜索/发布/评论提交时命中关键词弹出（同一关键词每会话只弹一次，不拦截提交本身） */
  document.addEventListener('submit', function (e) {
    try {
      var vals = Array.prototype.map.call(e.target.querySelectorAll('input,textarea'), function (i) { return i.value; }).join(' ');
      var d = checkDetail(vals);
      if (d.hit && !shownFor[d.keyword]) { shownFor[d.keyword] = 1; setTimeout(function () { show(); }, 60); }
    } catch (err) {}
  }, true);

  window.NexoraCare = { check: check, checkDetail: checkDetail, show: show, renderSearchFallback: renderSearchFallback, hotlines: HOTLINES, keywords: KEYWORDS.slice() };
})();
