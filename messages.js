// 奈索拉消息页重做（2026-12-15 维护夜，照抖音消息页参考图）
// 顶栏 菜单/装扮/消息/搜索/+；提醒条；横排圆形入口
// 粉丝(蓝)/赞与其他(粉红心)/评论弹幕(青)/群通知(绿)/限时日常(自己头像)；
// 会话列表 头像+昵称+摘要+时间+未读红点（分页渲染防卡）；底部 首页/朋友/+/消息/我
// 限时日常 = 点自己头像进自己发的限时日常（不再直接开相机，发布在查看页里）。
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function myInfo() {
    try { return JSON.parse(localStorage.getItem("nexcn.me") || "null"); }
    catch (e) { return null; }
  }
  function toast(m) { if (window.NX_TOAST) window.NX_TOAST(m); }

  /* ---------- 样式（注入，作用域只限消息页与限时日常查看页） ---------- */
  var css = [
    "#page-chat .nx-msgcard{background:#fff!important;border:none!important;border-radius:0!important;box-shadow:none!important;padding:0!important;margin:0!important}",
    "#page-chat .nx-msg-head{position:sticky;top:0;z-index:30;background:#fff;display:flex;align-items:center;gap:16px;padding:calc(env(safe-area-inset-top) + 10px) 16px 8px}",
    "#page-chat .nx-msg-title{flex:1;text-align:center;font-size:19px;font-weight:700;color:#161823}",
    "#page-chat .nx-msg-tool{background:none!important;border:none!important;color:#161823!important;font-size:23px;line-height:1;padding:2px;cursor:pointer}",
    "#page-chat .nx-msg-plus{width:27px;height:27px;border:2px solid #161823!important;border-radius:50%;font-size:19px;font-weight:600;display:grid;place-items:center;padding:0}",
    "#page-chat .nx-msg-banner{display:flex;align-items:center;gap:8px;width:100%;background:#f7f7f8!important;border:none!important;color:#161823!important;font-size:14.5px;padding:11px 16px;text-align:left;cursor:pointer}",
    "#page-chat .nx-msg-banner[hidden]{display:none!important}",
    "#page-chat .nx-msg-banner-link{margin-left:auto;color:#2b5ea7;font-weight:600;white-space:nowrap}",
    "#page-chat .nx-msg-shortcuts{display:flex;gap:2px;padding:16px 10px 10px;box-sizing:border-box;overflow-x:auto;scrollbar-width:none}",
    "#page-chat .nx-msg-shortcuts::-webkit-scrollbar{display:none}",
    "#page-chat .nx-msg-shortcuts[hidden]{display:none!important}",
    "#page-chat .nx-msg-shortcuts>button{flex:1 1 0;min-width:64px;background:none!important;border:none!important;color:#161823!important;font-size:13.5px;display:flex;flex-direction:column;align-items:center;gap:7px;padding:0;cursor:pointer}",
    "#page-chat .nx-sc{width:62px;height:62px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:27px;position:relative;flex:0 0 auto}",
    "#page-chat .nx-sc-blue{background:#2f7bff}#page-chat .nx-sc-red{background:#fe2c55}",
    "#page-chat .nx-sc-cyan{background:#12b5e5}#page-chat .nx-sc-green{background:#22c55e}",
    "#page-chat .nx-sc-daily{background:#eee;overflow:visible}",
    "#page-chat .nx-sc-daily img{width:62px;height:62px;border-radius:50%;object-fit:cover;display:block}",
    "#page-chat .nx-sc-daily .nx-daily-dot{position:absolute;right:0;bottom:2px;width:15px;height:15px;border-radius:50%;background:#22c55e;border:2.5px solid #fff}",
    "#page-chat .nx-conv-row{display:flex!important;align-items:center;gap:13px;width:100%;text-align:left;background:#fff!important;border:none!important;border-bottom:1px solid #f2f2f4!important;padding:11px 16px;box-sizing:border-box;cursor:pointer}",
    "#page-chat .nx-conv-row:active{background:#f7f7f8!important}",
    "#page-chat .nx-conv-avatar{position:relative;flex:0 0 auto}",
    "#page-chat .nx-conv-avatar .avatar{width:56px;height:56px;border-radius:50%;object-fit:cover;display:block}",
    "#page-chat .nx-conv-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}",
    "#page-chat .nx-conv-name{font-size:16.5px;font-weight:600;color:#161823;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#page-chat .nx-conv-preview{font-size:14.5px;color:#8a8b93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#page-chat .nx-conv-side{display:flex;flex-direction:column;align-items:flex-end;gap:8px;flex:0 0 auto}",
    "#page-chat .nx-conv-time{font-size:13px;color:#a8a9b2}",
    "#page-chat .nx-red-dot{width:11px;height:11px;border-radius:50%;background:#fe2c55}",
    ".nx-conv-more{padding:14px;text-align:center;color:#a8a9b2;font-size:13px}",
    /* 限时日常查看页 */
    "#nxMyDaily{position:fixed;inset:0;z-index:120;background:#000;color:#fff;display:flex;flex-direction:column}",
    "#nxMyDaily[hidden]{display:none!important}",
    ".nx-daily-head{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 12px) 14px 10px}",
    ".nx-daily-head img{width:40px;height:40px;border-radius:50%;object-fit:cover}",
    ".nx-daily-head b{font-size:16px}.nx-daily-head small{display:block;color:rgba(255,255,255,.65);font-size:12px}",
    ".nx-daily-head .sp{flex:1}",
    ".nx-daily-head button{background:rgba(255,255,255,.16);border:none;color:#fff;border-radius:999px;padding:8px 14px;font-size:14px;cursor:pointer}",
    ".nx-daily-list{flex:1;overflow-y:auto;scroll-snap-type:y mandatory;scrollbar-width:none}",
    ".nx-daily-list::-webkit-scrollbar{display:none}",
    ".nx-daily-item{scroll-snap-align:start;height:100%;display:flex;flex-direction:column;justify-content:center;position:relative}",
    ".nx-daily-item img,.nx-daily-item video{width:100%;max-height:78%;object-fit:contain;background:#000;display:block}",
    ".nx-daily-cap{padding:14px 16px;font-size:15px;line-height:1.5}",
    ".nx-daily-cap small{color:rgba(255,255,255,.6)}",
    ".nx-daily-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:rgba(255,255,255,.75);padding:24px;text-align:center}",
    ".nx-daily-empty button{background:#fe2c55;border:none;color:#fff;border-radius:999px;padding:11px 26px;font-size:15px;font-weight:700;cursor:pointer}"
  ].join("\n");
  var style = document.createElement("style");
  style.id = "nx-messages-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------- 入口图标修正：赞与其他=粉红心；限时日常=自己头像 ---------- */
  function fixShortcuts() {
    var likes = document.querySelector('[data-msg-shortcut="likes"] .nx-sc');
    if (likes) {
      likes.className = "nx-sc nx-sc-red";
      likes.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#fff" d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4C15 6.1 16.4 5 18.3 5c3.4 0 5.3 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" transform="scale(.92) translate(1,0)"/></svg>';
    }
    var fans = document.querySelector('[data-msg-shortcut="fans"] .nx-sc');
    if (fans) fans.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><circle cx="9" cy="8.5" r="3.4" fill="#fff"/><path fill="#fff" d="M2.8 19.5c.7-3.4 3.2-5 6.2-5s5.5 1.6 6.2 5z"/><circle cx="17.2" cy="9.5" r="2.7" fill="#fff" opacity=".85"/><path fill="#fff" opacity=".85" d="M16.4 14.6c2.6.2 4.4 1.8 5 4.4h-4.2c-.3-1.8-.9-3.3-1.9-4.5.4.1.7.1 1.1.1z"/></svg>';
    var grp = document.querySelector('[data-msg-shortcut="group"] .nx-sc');
    if (grp) grp.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#fff" d="M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4z"/><path fill="none" stroke="#22c55e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="m8.5 10.2 2.4 2.4 4.6-4.8"/></svg>';
    var search = document.querySelector('[data-msg-action="search"]');
    if (search) search.innerHTML = '<svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="#161823" stroke-width="2.4"/><path d="m15.5 15.5 5 5" stroke="#161823" stroke-width="2.4" stroke-linecap="round"/></svg>';
    var dress = document.querySelector('[data-msg-action="dress"]');
    if (dress) dress.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="none" stroke="#161823" stroke-width="1.9" stroke-linejoin="round" d="M9 3.5 3.8 6.6 5.6 10l1.9-1v11h9V9l1.9 1 1.8-3.4L15 3.5a3.2 3.2 0 0 1-6 0z"/></svg>';
    paintDailyAvatar();
  }
  function paintDailyAvatar() {
    var daily = document.querySelector('[data-msg-shortcut="daily"] .nx-sc');
    if (!daily) return;
    var me = myInfo();
    var html = "";
    if (typeof window.avatarHtml === "function" && me) html = window.avatarHtml(me, 62);
    else if (me && me.avatar) html = '<img src="' + esc(me.avatar) + '" alt="">';
    else html = '<img src="assets/icon-512.png" alt="">';
    daily.innerHTML = html + '<span class="nx-daily-dot"></span>';
  }

  /* ---------- 会话列表分页渲染：先出 30 条，滚到底再出 30 条 ---------- */
  var PAGE = 30;
  function pageConversations() {
    var box = $("msgConvList");
    if (!box) return;
    var rows = Array.prototype.slice.call(box.querySelectorAll(".nx-conv-row"));
    var old = box.querySelector(".nx-conv-more");
    if (old) old.remove();
    if (rows.length <= PAGE) {
      rows.forEach(function (r) { r.style.display = ""; });
      return;
    }
    var shown = PAGE;
    rows.forEach(function (r, i) { r.style.display = i < shown ? "" : "none"; });
    var more = document.createElement("div");
    more.className = "nx-conv-more";
    more.textContent = "上滑加载更多会话（共 " + rows.length + " 条）";
    box.appendChild(more);
    if (!("IntersectionObserver" in window)) {
      more.onclick = reveal;
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) reveal();
    }, { rootMargin: "240px" });
    io.observe(more);
    function reveal() {
      var next = Math.min(rows.length, shown + PAGE);
      for (var i = shown; i < next; i++) rows[i].style.display = "";
      shown = next;
      if (shown >= rows.length) { io.disconnect(); more.remove(); }
      else more.textContent = "上滑加载更多会话（已显示 " + shown + "/" + rows.length + "）";
    }
  }
  function watchConvList() {
    var box = $("msgConvList");
    if (!box || box.dataset.nxPaged) return;
    box.dataset.nxPaged = "1";
    var busy = false;
    new MutationObserver(function () {
      if (busy) return;
      busy = true;
      requestAnimationFrame(function () { busy = false; pageConversations(); });
    }).observe(box, { childList: true });
    pageConversations();
  }

  /* ---------- 限时日常：点自己头像看自己发的 ---------- */
  var dailyEl = null, dailyItems = [], dailyShown = 0;
  function ago(at) {
    var s = Math.max(0, (Date.now() - Number(at || 0)) / 1000);
    if (s < 3600) return Math.max(1, Math.floor(s / 60)) + "分钟前";
    if (s < 86400) return Math.floor(s / 3600) + "小时前";
    return Math.floor(s / 86400) + "天前";
  }
  function dailyMedia(p) {
    var img = p.imageUrl || p.img || (p.images && p.images[0]) || p.cover || "";
    if (p.type === "video" || p.videoUrl)
      return '<video data-src="' + esc(p.videoUrl || "") + '" poster="' + esc(img) +
        '" playsinline muted loop preload="none"></video>';
    if (img) return '<img data-src="' + esc(img) + '" alt="限时日常">';
    return '<div class="nx-daily-cap" style="font-size:19px">' +
      esc(p.text || p.title || "") + "</div>";
  }
  function renderDailyPage() {
    var list = dailyEl.querySelector(".nx-daily-list");
    var next = Math.min(dailyItems.length, dailyShown + 10);
    var html = "";
    for (var i = dailyShown; i < next; i++) {
      var p = dailyItems[i];
      html += '<div class="nx-daily-item">' + dailyMedia(p) +
        '<div class="nx-daily-cap">' + esc(p.title || p.text || "") +
        ' <small>· ' + ago(p.at || p.createdAt) + "</small></div></div>";
    }
    var sentinel = list.querySelector(".nx-daily-sentinel");
    if (sentinel) sentinel.remove();
    list.insertAdjacentHTML("beforeend", html);
    dailyShown = next;
    if (dailyShown < dailyItems.length) {
      var s = document.createElement("div");
      s.className = "nx-daily-sentinel";
      s.style.height = "1px";
      list.appendChild(s);
      new IntersectionObserver(function (es, io) {
        if (es.some(function (e) { return e.isIntersecting; })) {
          io.disconnect(); renderDailyPage();
        }
      }, { root: list, rootMargin: "400px" }).observe(s);
    }
    // 媒体懒加载：滑到附近才给 src，避免一次拉全部图/视频卡顿
    list.querySelectorAll("[data-src]").forEach(function (m) {
      new IntersectionObserver(function (es, io) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            if (!m.src) m.src = m.dataset.src;
            if (m.tagName === "VIDEO") m.play().catch(function () {});
          } else if (m.tagName === "VIDEO") m.pause();
        });
      }, { root: list, threshold: 0.35 }).observe(m);
    });
  }
  async function openMyDaily() {
    var me = myInfo();
    if (!me) { toast("先登录再看限时日常"); return; }
    if (!dailyEl) {
      dailyEl = document.createElement("div");
      dailyEl.id = "nxMyDaily";
      document.body.appendChild(dailyEl);
    }
    var ava = (typeof window.avatarHtml === "function")
      ? window.avatarHtml(me, 40)
      : '<img src="' + esc(me.avatar || "assets/icon-512.png") + '" alt="">';
    dailyEl.innerHTML =
      '<div class="nx-daily-head">' + ava +
      "<div><b>" + esc(me.name || "我") + "</b><small>我的限时日常</small></div>" +
      '<span class="sp"></span>' +
      '<button type="button" data-daily="post">＋ 发日常</button>' +
      '<button type="button" data-daily="close" aria-label="关闭">✕</button></div>' +
      '<div class="nx-daily-empty">正在加载我的限时日常…</div>';
    dailyEl.hidden = false;
    dailyEl.querySelector('[data-daily="close"]').onclick = closeMyDaily;
    dailyEl.querySelector('[data-daily="post"]').onclick = function () {
      closeMyDaily();
      if (window.NX411 && window.NX411.openCamera) window.NX411.openCamera();
      else toast("相机打开中…");
    };
    try {
      var works = [];
      if (typeof window.api === "function") {
        var r = await window.api("/api/users/profile", "POST", { id: me.id });
        works = (r && r.works) || [];
      }
      dailyItems = works.filter(function (x) { return x.daily || x.type !== "video"; })
        .sort(function (a, b) {
          return Number(b.at || b.createdAt || 0) - Number(a.at || a.createdAt || 0);
        });
    } catch (e) { dailyItems = []; }
    var empty = dailyEl.querySelector(".nx-daily-empty");
    if (!dailyItems.length) {
      if (empty) empty.innerHTML = "你还没有发过限时日常<br>" +
        '<button type="button" data-daily="post2">拍一条限时日常</button>';
      var b = dailyEl.querySelector('[data-daily="post2"]');
      if (b) b.onclick = function () {
        closeMyDaily();
        if (window.NX411 && window.NX411.openCamera) window.NX411.openCamera();
      };
      return;
    }
    if (empty) empty.remove();
    var list = document.createElement("div");
    list.className = "nx-daily-list";
    dailyEl.appendChild(list);
    dailyShown = 0;
    renderDailyPage();
  }
  function closeMyDaily() {
    if (!dailyEl) return;
    dailyEl.querySelectorAll("video").forEach(function (v) { v.pause(); });
    dailyEl.hidden = true;
  }
  // 捕获阶段拦截限时日常入口，盖掉 social.js 旧的「直接开相机」
  document.addEventListener("click", function (e) {
    var sc = e.target.closest && e.target.closest('[data-msg-shortcut="daily"]');
    if (sc) { e.preventDefault(); e.stopPropagation(); openMyDaily(); }
  }, true);

  function init() { fixShortcuts(); watchConvList(); }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
  // 登录后头像才有，消息页每次切入时刷新一次头像圈
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest('[data-tab="chat"]'))
      setTimeout(function () { paintDailyAvatar(); pageConversations(); }, 60);
  });
  window.NX_MESSAGES = { openMyDaily: openMyDaily, pageConversations: pageConversations };
})();
