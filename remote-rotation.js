// 奈索拉远程视频仓轮播：启动/刷新时拉取 media-v1..v5 清单，只播 approved 且未封禁，
// 原比例原画质流播（video 元素 contain 由样式保证）；拉取失败静默回退本地199条。
// 新视频入库（清单新增 internal-200+）后无需发版即进轮播；分配官方50%/活跃45%/僵尸5%。
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NX_REMOTE_ROTATION = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var BASE = "https://github.com/panpan88565-crypto/nexora-china-app/releases/download/";
  var MIRRORS = ["", "https://ghfast.top/", "https://gh-proxy.com/"];
  var MANIFEST_URLS = [1, 2, 3, 4, 5].map(function (i) {
    return BASE + "media-v" + i + "/rotation-manifest.json";
  });
  function mirrorUrls(url) {
    if (!/^https:\/\/github\.com\//.test(url || "")) return [url];
    return MIRRORS.map(function (m) { return m + url; });
  }
  var LOCAL_MAX = 199; // 本地内置 001-199 已有本地帖，远程只补新增，避免重复
  var SECTIONS = ["recommend", "friends", "following", "featured", "local",
    "discover", "profile-works", "profile-daily"];

  function approvedItems(manifest) {
    var items = (manifest && manifest.items) || [];
    return items.filter(function (it) {
      return it && it.videoUrl && it.reviewStatus === "approved" && !it.banned;
    });
  }
  function itemNo(it) {
    var m = /(\d+)\s*$/.exec(String(it.id || ""));
    return m ? Number(m[1]) : 0;
  }
  // 分配：按编号每20条一轮，10官方(50%)/9活跃(45%)/1僵尸(5%)，确定性不漂移
  function authorFor(it) {
    var no = itemNo(it), slot = ((no % 20) + 20) % 20;
    /* 清单 authorType 优先（官方50%/活跃种子45%/僵尸5% 入库时已分配；
       不适宜未成年人内容强制种子用户发布），无标注时按编号 10/9/1 兜底 */
    var type = it.authorType || (slot < 10 ? "official" : slot < 19 ? "active" : "zombie");
    if (type === "official") return ["nexora-official", "bot-lily", "bot-jingxuan"][no % 3];
    if (type === "zombie") return "seed-s" + ("000" + (no % 1250 + 1)).slice(-4);
    return "seed-u" + ("00" + ((no * 7 + 3) % 180 + 1)).slice(-3);
  }
  var OFFICIAL_AUTHORS = {
    "nexora-official": { name: "奈索拉", verify: { type: "red", label: "奈索拉官方号" } },
    "bot-lily": { name: "莉莉的山海日记", verify: { type: "red", label: "官方旅游号" } },
    "bot-jingxuan": { name: "奈索拉精选", verify: { type: "blue", label: "奈索拉精选 · 企业认证" } },
    "assistant": { name: "奈索拉小助手", verify: { type: "red", label: "官方AI助理" } }
  };
  function authorInfo(authorId, usersById) {
    var u = usersById && usersById[authorId];
    if (u && u.name) return { name: u.name, verify: u.verify || null,
      avatar: u.avatar || "", ipRegion: u.ipRegion || "" };
    var off = OFFICIAL_AUTHORS[authorId];
    if (off) return { name: off.name, verify: off.verify, avatar: "", ipRegion: "" };
    return { name: "奈索拉用户", verify: null, avatar: "", ipRegion: "" };
  }
  function toPost(it, now, usersById) {
    var no = itemNo(it);
    var h = Math.imul(no + 1, 2654435761) >>> 0;
    /* 话题随机0-5个（上限5），按编号确定性随机 */
    var r = (Math.imul(no + 7, 2654435761) >>> 0) % 100;
    var tCount = r < 12 ? 0 : r < 32 ? 1 : r < 55 ? 2 : r < 78 ? 3 : r < 92 ? 4 : 5;
    var pool = [], seen = {};
    [it.topic || "日常"].concat(it.tags || [], ["日常", "记录生活", "随手拍", "分享", "奈索拉"])
      .forEach(function (t) { t = String(t || "").replace(/^#/, "").trim();
        if (t && !seen[t]) { seen[t] = 1; pool.push("#" + t); } });
    var picked = [];
    for (var i = 0; i < tCount && i < pool.length; i++) picked.push(pool[(h % pool.length + i) % pool.length]);
    var authorId = it.authorId || authorFor(it);
    var info = authorInfo(authorId, usersById);
    return {
      id: "p-remote-" + it.id, authorId: authorId,
      author: it.author || info.name, authorVerify: it.authorVerify || info.verify,
      authorAvatar: info.avatar, authorIpRegion: info.ipRegion, type: "video",
      city: it.city || "中国", topic: it.topic || "日常",
      title: it.title || "奈索拉日常",
      text: (it.title || "奈索拉日常") + (picked.length ? " " + picked.join(" ") : ""),
      videoUrl: it.videoUrl, remoteVideo: true, internalNo: no,
      authorType: it.authorType || "", topics: it.topics || [it.topic || "日常"],
      contentRating: it.contentRating || "general", ageGate: !!it.ageGate,
      notForMinors: !!it.notForMinors, selfieVerifyRequired: !!it.selfieVerifyRequired,
      warningZh: it.warningZh || "", warningEn: it.warningEn || "",
      images: it.coverUrl ? [it.coverUrl] : [],
      daily: true, featured: true, discover: true, internalPush: true,
      boostDays: 365, sections: SECTIONS.slice(), status: "approved",
      visibility: "public", commentPerm: "all", sourceLabel: "",
      likes: [], likeTotal: 0, likeBoost: Math.min(2000, Math.floor(Math.pow((h % 1000) / 1000, 1.6) * 2000) + (h % 37)),
      commentTotal: 0, commentBoost: 6 + (h % 34), collects: [],
      collectBoost: Math.min(2000, 3 + Math.floor(Math.pow(((h >>> 8) % 1000) / 1000, 1.8) * 1200)),
      shares: Math.min(2000, Math.floor(Math.pow(((h >>> 16) % 1000) / 1000, 1.7) * 900) + (h % 23)),
      views: 500 + (h % 2000), comments: [],
      at: now, updatedAt: now /* 新入库优先进轮播;官方置顶第一条由pinned保证不被顶掉 */
    };
  }
  // 纯逻辑合并（可测）：返回 {added, removed, total}；manifests 为空=拉取失败，不动本地
  function merge(db, manifests, now) {
    now = now || Date.now();
    var items = [];
    (manifests || []).forEach(function (m) { items = items.concat(approvedItems(m)); });
    if (!items.length) return { added: 0, removed: 0, total: 0, fallback: true };
    var fresh = items.filter(function (it) { return itemNo(it) > LOCAL_MAX; });
    var keep = {};
    fresh.forEach(function (it) { keep["p-remote-" + it.id] = it; });
    var before = db.posts.length;
    db.posts = db.posts.filter(function (p) {
      return !p.remoteVideo || keep[p.id]; // 清单里消失/被封的远程帖下架
    });
    var removed = before - db.posts.length;
    var usersById = {};
    (db.users || []).forEach(function (u) { usersById[u.id] = u; });
    var have = {}, updated = 0;
    db.posts.forEach(function (p) {
      have[p.id] = p;
      if (p.remoteVideo) { /* 老库远程帖补用户名/认证标,不再出现 @ 后空白 */
        var info = authorInfo(p.authorId, usersById);
        if (!p.author || p.author === "奈索拉用户") { p.author = info.name; updated++; }
        if (!p.authorVerify && info.verify) { p.authorVerify = info.verify; updated++; }
        if (!p.authorAvatar && info.avatar) p.authorAvatar = info.avatar;
        if (!p.authorIpRegion && info.ipRegion) p.authorIpRegion = info.ipRegion;
        if (!p.collectBoost) { var hh = Math.imul((p.internalNo || 1) + 1, 2654435761) >>> 0;
          p.collectBoost = Math.min(2000, 3 + Math.floor(Math.pow(((hh >>> 8) % 1000) / 1000, 1.8) * 1200)); updated++; }
        if (!p.shares) p.shares = 1 + ((p.internalNo || 1) * 37) % 800;
        if ((p.likeBoost || 0) > 2000) p.likeBoost = 2000;
        if (!p.commentBoost && !(p.comments || []).length) p.commentBoost = 6 + ((p.internalNo || 1) * 13) % 34;
      }
    });
    var added = 0;
    fresh.forEach(function (it) {
      var post = toPost(it, now, usersById);
      if (!have[post.id]) { db.posts.push(post); added++; }
      else { var old = have[post.id];
        ["contentRating","ageGate","notForMinors","selfieVerifyRequired","warningZh","warningEn","topics","authorType"]
          .forEach(function (k) { old[k] = post[k]; }); }
    });
    return { added: added, removed: removed, updated: updated,
      total: fresh.length, fallback: false };
  }

  /* 抖音同款推荐（用户 2026-12-15：按点赞偏好推荐、让用户困在喜爱偏好里）：
     信号权重 完播>点赞/收藏/分享/评论/关注，快速划走与不感兴趣强负反馈；
     话题/作者亲和度随时间衰减（半衰期14天），亲和度经 tanh 放大后占主导，
     热度/新鲜度只做同偏好内的排序，探索位每20条最多1条（5%），其余全是
     用户已点赞偏好的同类内容——越刷越窄、越刷越对胃口。未通过自拍年龄
     验证的用户不进 18+ 内容，未成年人直接划到其他视频。 */
  var SIGNAL_W = { complete: 3, like: 5, collect: 6, share: 7, comment: 6,
    follow: 10, watch: 2, skip: -4, notInterested: -12 };
  function buildPreference(signals, now) {
    now = now || Date.now();
    var pref = { topic: {}, author: {}, seen: {} };
    (signals || []).forEach(function (sg) {
      var ageDays = Math.max(0, (now - (sg.at || now)) / 86400000);
      var decay = Math.pow(0.5, ageDays / 14);
      var w = (SIGNAL_W[sg.type] || 0) * decay;
      if (sg.type === "watch") w *= Math.min(1.5, sg.watchRatio || 0);
      if (sg.type === "complete") w *= 1 + Math.min(1, sg.watchRatio || 1);
      (sg.topics || [sg.topic]).forEach(function (t) {
        if (t) pref.topic[t] = (pref.topic[t] || 0) + w; });
      if (sg.authorId) pref.author[sg.authorId] = (pref.author[sg.authorId] || 0) + w;
      if (sg.postId) pref.seen[sg.postId] = (pref.seen[sg.postId] || 0) + 1;
    });
    return pref;
  }
  function scorePost(post, pref, now, user) {
    now = now || Date.now(); pref = pref || { topic: {}, author: {}, seen: {} };
    if (post.ageGate && !(user && user.ageVerified18)) return -Infinity;
    var tAff = 0, topics = post.topics || [post.topic];
    topics.forEach(function (t) { tAff += pref.topic[t] || 0; });
    tAff /= Math.max(1, topics.length);
    var aAff = pref.author[post.authorId] || 0;
    var pop = Math.log10(1 + (post.likeBoost || 0) + (post.collectBoost || 0) * 2 +
      (post.shares || 0) * 3 + (post.commentBoost || 0) * 4);
    var fresh = Math.max(0, 1 - (now - (post.at || now)) / (30 * 86400000));
    var seenPenalty = (pref.seen[post.id] || 0) * 6;
    return 22 * Math.tanh(tAff / 8) + 12 * Math.tanh(aAff / 8) +
      2.2 * pop + 1.5 * fresh - seenPenalty;
  }
  function rankRecommend(posts, signals, now, user) {
    var pref = buildPreference(signals, now);
    var scored = (posts || []).map(function (p) {
      return { p: p, s: scorePost(p, pref, now, user),
        tAff: Math.max.apply(null, [0].concat((p.topics || [p.topic])
          .map(function (t) { return pref.topic[t] || 0; }))) };
    }).filter(function (x) { return x.s > -Infinity; });
    var loved = scored.filter(function (x) { return x.tAff > 0; })
      .sort(function (a, b) { return b.s - a.s; });
    var explore = scored.filter(function (x) { return x.tAff <= 0; })
      .sort(function (a, b) { return b.s - a.s; });
    var out = [], li = 0, ei = 0;
    while (li < loved.length || ei < explore.length) {
      /* 每20条只放1条探索，其余困在点赞偏好里；无偏好时退化为热度序 */
      if (out.length % 20 === 19 && ei < explore.length) out.push(explore[ei++].p);
      else if (li < loved.length) out.push(loved[li++].p);
      else if (ei < explore.length) out.push(explore[ei++].p);
    }
    return out;
  }
  function fetchManifests(fetchFn) {
    var f = fetchFn || (typeof fetch !== "undefined" ? fetch : null);
    if (!f) return Promise.resolve([]);
    function tryUrl(url) {
      var ctrl = null, timer = null, opts = {};
      try {
        if (typeof AbortController !== "undefined") {
          ctrl = new AbortController(); opts.signal = ctrl.signal;
          timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 3500);
        }
      } catch (e) {}
      return f(url, opts).then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r || !r.ok) return null;
        return r.json();
      }).catch(function () { if (timer) clearTimeout(timer); return null; });
    }
    return Promise.all(MANIFEST_URLS.map(function (url) {
      var urls = mirrorUrls(url), i = 0;
      function next() {
        if (i >= urls.length) return Promise.resolve(null);
        return tryUrl(urls[i++]).then(function (m) { return m || next(); });
      }
      return next();
    })).then(function (list) { return list.filter(Boolean); });
  }
  var refreshBusy = false;
  function refresh(fetchFn) {
    if (refreshBusy) return Promise.resolve({ added: 0, removed: 0, fallback: true, busy: true });
    refreshBusy = true;
    return fetchManifests(fetchFn).then(function (manifests) {
      if (!manifests.length || typeof localStorage === "undefined")
        return { added: 0, removed: 0, fallback: true };
      var db = null;
      try { db = JSON.parse(localStorage.getItem("nexcn.localdb") || "null"); } catch (e) {}
      if (!db || !db.posts) return { added: 0, removed: 0, fallback: true };
      var res = merge(db, manifests);
      if (res.added || res.removed || res.updated) {
        try { localStorage.setItem("nexcn.localdb", JSON.stringify(db)); } catch (e) {}
        try {
          document.dispatchEvent(new CustomEvent("nx-remote-rotation", { detail: res }));
        } catch (e) {}
      }
      refreshBusy = false; return res;
    }).catch(function () { refreshBusy = false; return { added: 0, removed: 0, fallback: true }; });
  }
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    var boot = function () { setTimeout(function () { refresh(); }, 2500); };
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", boot);
    else boot();
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) refresh();
    });
    // 双击底部「首页」或顶部「推荐」：拉清单刷新轮播，轻提示，失败静默保留现有
    var lastTap = {};
    function toast(text) {
      var el = document.getElementById("nxRemoteToast");
      if (!el) {
        el = document.createElement("div"); el.id = "nxRemoteToast";
        el.style.cssText = "position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 64px);" +
          "transform:translateX(-50%);z-index:9999;background:rgba(0,0,0,.72);color:#fff;" +
          "padding:8px 16px;border-radius:999px;font-size:14px;pointer-events:none;" +
          "opacity:0;transition:opacity .25s";
        document.body.appendChild(el);
      }
      el.textContent = text; el.style.opacity = "1";
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.style.opacity = "0"; }, 1600);
    }
    function dblRefresh(key) {
      var now = Date.now();
      if (now - (lastTap[key] || 0) > 450) { lastTap[key] = now; return; }
      lastTap[key] = 0;
      toast("已刷新推荐"); /* v4.17.10 先刷新画面,清单后台拉不阻塞 */
      refresh().then(function (res) {
        if (res && res.added) toast("新视频 " + res.added + " 条已入库");
      });
    }
    document.addEventListener("click", function (e) {
      var t = e.target;
      var home = t.closest && t.closest('#tabs [data-tab="feed"]');
      if (home) { dblRefresh("home"); return; }
      var btn = t.closest && t.closest("#nxTopbar button");
      if (btn && btn.textContent.trim() === "推荐") dblRefresh("recommend");
    }, true);
  }
  return { MANIFEST_URLS: MANIFEST_URLS, approvedItems: approvedItems,
    authorFor: authorFor, authorInfo: authorInfo, toPost: toPost, merge: merge,
    buildPreference: buildPreference, scorePost: scorePost, rankRecommend: rankRecommend,
    fetchManifests: fetchManifests, refresh: refresh, mirrorUrls: mirrorUrls };
});
