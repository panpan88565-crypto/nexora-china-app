// 奈索拉 NEXORA 中国版 4.15.0：直接强制更新。
// 启动后台查 GitHub 公开 API 最新 Release，与本机版本比较；有更新版弹不可关闭的强制更新窗
// （新版本号 + release notes 摘要 + 立即更新跳 APK 直接下载），已是最新不打扰，
// 无网络/接口失败静默失败正常进应用，下次启动再查。开场动画之后再弹，不挡动画。
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NX415 = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var CURRENT_VERSION = "4.17.15"; // 兜底值；真机以原生包 versionName 为准
  var SHELL_VERSION = 45; // 兜底值；真机以原生包 versionCode 为准
  function nativeVersion() {
    try {
      if (typeof window !== "undefined" && window.NexoraNative &&
          window.NexoraNative.getAppVersion) {
        var v = JSON.parse(window.NexoraNative.getAppVersion() || "{}");
        if (v && v.versionName) return v;
      }
    } catch (e) {}
    return null;
  }
  function currentVersion() {
    var v = nativeVersion();
    return (v && v.versionName) || CURRENT_VERSION;
  }
  function shellVersion() {
    var v = nativeVersion();
    return (v && Number(v.versionCode)) || SHELL_VERSION;
  }
  var RELEASE_API = "https://api.github.com/repos/panpan88565-crypto/nexora-china-app/releases/latest";
  var MANIFEST_URL = "https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/update-manifest.json";
  var HOTFIX_EXT = /\.(js|css|json|html)$/i;

  function parseVersion(v) {
    var m = String(v || "").trim().replace(/^v/i, "").match(/^(\d+)\.(\d+)\.(\d+)/);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
  }
  function compareVersion(a, b) {
    var x = parseVersion(a), y = parseVersion(b);
    if (!x || !y) return 0;
    for (var i = 0; i < 3; i++) { if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1; }
    return 0;
  }
  function pickApkAsset(release) {
    var assets = (release && release.assets) || [];
    var apks = assets.filter(function (a) {
      return a && /\.apk($|\?)/i.test(a.name || a.browser_download_url || "") &&
        a.browser_download_url;
    });
    if (!apks.length) return null;
    return apks.filter(function (a) { return /china/i.test(a.name || ""); })[0] || apks[0];
  }
  function summarizeNotes(body) {
    var text = String(body || "")
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/^#{1,6}\s*/gm, "")
      .replace(/[*_`>]/g, "")
      .replace(/\n{3,}/g, "\n\n").trim();
    // 用户弹窗只看懂内容：去掉 SHA/签名/字节等技术说明句，不截断半句
    text = text.split(/(?<=[。！？])/)
      .filter(function (x) {
        return !/SHA-?256|签名|证书|字节|zipalign|META-INF|versionCode/i.test(x);
      }).join("").trim();
    if (!text) text = "新版本已发布，更新后体验更完整、更顺滑。覆盖安装即可，账号和作品都在。";
    if (text.length > 360) {
      var cut = text.slice(0, 360);
      var last = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf("！"), cut.lastIndexOf("？"));
      text = last > 80 ? cut.slice(0, last + 1) : cut + "…";
    }
    return text;
  }
  // 返回 {force:true, version, notes, url} 或 {force:false, reason}
  function evaluateRelease(release, current) {
    if (!release || !release.tag_name) return { force: false, reason: "no-release" };
    var latest = String(release.tag_name).replace(/^v/i, "");
    if (compareVersion(latest, current || currentVersion()) <= 0)
      return { force: false, reason: "latest", version: latest };
    var asset = pickApkAsset(release);
    if (!asset) return { force: false, reason: "no-apk", version: latest };
    return { force: true, version: latest, notes: summarizeNotes(release.body),
      url: asset.browser_download_url, name: release.name || ("v" + latest) };
  }
  // fetchFn 可注入（测试 mock）；任何失败都静默返回不强制，绝不卡启动。
  function checkForUpdate(fetchFn, current) {
    var f = fetchFn || (typeof fetch !== "undefined" ? fetch : null);
    if (!f) return Promise.resolve({ force: false, reason: "offline" });
    var ctrl = null, timer = null, opts = { headers: { Accept: "application/vnd.github+json" } };
    try {
      if (typeof AbortController !== "undefined") {
        ctrl = new AbortController(); opts.signal = ctrl.signal;
        timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 6000);
      }
    } catch (e) {}
    return Promise.resolve()
      .then(function () { return f(RELEASE_API, opts); })
      .then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r || !r.ok) return { force: false, reason: "http-" + (r && r.status) };
        return r.json();
      })
      .then(function (j) {
        if (j && typeof j === "object" && "force" in j) return j;
        return evaluateRelease(j, current);
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        return { force: false, reason: "offline" };
      });
  }

  function fmtSize(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
    return (n / 1048576).toFixed(2) + " MB";
  }
  // manifest: {resourceVersion, shellVersion/minShellVersion, notes, apkUrl,
  //   files:[{path,hash,size,url}]}；current: {resourceVersion,shellVersion,hashes}
  function evaluateManifest(manifest, current) {
    current = current || {};
    if (!manifest || !manifest.resourceVersion)
      return { force: false, mode: "none", reason: "no-manifest" };
    var curVer = current.resourceVersion || currentVersion();
    if (compareVersion(manifest.resourceVersion, curVer) <= 0)
      return { force: false, mode: "none", reason: "latest", version: manifest.resourceVersion };
    var needShell = Number(manifest.minShellVersion || manifest.shellVersion || 0);
    var shell = Number(current.shellVersion || shellVersion());
    if (needShell > shell)
      return { force: true, mode: "full", version: manifest.resourceVersion,
        notes: summarizeNotes(manifest.notes), url: manifest.apkUrl || "",
        needShell: needShell, shellVersion: shell };
    var hashes = current.hashes || {};
    var changed = (manifest.files || []).filter(function (f) {
      return f && f.path && f.url && HOTFIX_EXT.test(f.path) &&
        f.path.indexOf("..") < 0 && hashes[f.path] !== f.hash;
    });
    if (!changed.length)
      return { force: false, mode: "none", reason: "no-changed-files",
        version: manifest.resourceVersion };
    return { force: true, mode: "incremental", version: manifest.resourceVersion,
      notes: summarizeNotes(manifest.notes), files: changed,
      totalSize: changed.reduce(function (n, f) { return n + (Number(f.size) || 0); }, 0) };
  }
  // 只下载变更小文件；store(path,text,file) 注入便于测试；onProgress 报大小/进度。
  function downloadIncremental(files, fetchFn, onProgress, store) {
    var f = fetchFn || (typeof fetch !== "undefined" ? fetch : null);
    if (!f) return Promise.reject(new Error("offline"));
    var total = (files || []).reduce(function (n, x) { return n + (Number(x.size) || 0); }, 0);
    var done = 0, saved = [];
    var chain = Promise.resolve();
    (files || []).forEach(function (file) {
      chain = chain.then(function () {
        return f(file.url).then(function (r) {
          if (!r || !r.ok) throw new Error("http-" + (r && r.status));
          return r.text();
        }).then(function (text) {
          if (store) store(file.path, text, file);
          saved.push(file.path);
          done += Number(file.size) || text.length;
          if (onProgress) onProgress({ done: done, total: total,
            percent: total ? Math.min(100, Math.round(done / total * 100)) : 100,
            file: file.path, doneText: fmtSize(done), totalText: fmtSize(total) });
        });
      });
    });
    return chain.then(function () {
      return { saved: saved, totalSize: total, totalText: fmtSize(total) };
    });
  }
  // 更新前保存登录与草稿状态，重启后恢复不丢失（纯函数可测）
  function collectRestartState(env) {
    env = env || {};
    var get = env.get || function () { return null; };
    return { token: get("nexcn.token"), me: get("nexcn.me"),
      sessionId: get("nexcn.sessionId"), drafts: env.drafts || {},
      tab: env.tab || "", channel: env.channel || "", at: Date.now() };
  }
  function restoreRestartState(state, env) {
    if (!state) return { restored: false };
    env = env || {};
    var set = env.set || function () {};
    if (state.token) set("nexcn.token", state.token);
    if (state.me) set("nexcn.me", state.me);
    if (state.sessionId) set("nexcn.sessionId", state.sessionId);
    return { restored: true, tab: state.tab || "", channel: state.channel || "",
      drafts: state.drafts || {} };
  }

  var api = { CURRENT_VERSION: CURRENT_VERSION, currentVersion: currentVersion,
    shellVersion: shellVersion, RELEASE_API: RELEASE_API,
    parseVersion: parseVersion, compareVersion: compareVersion,
    pickApkAsset: pickApkAsset, summarizeNotes: summarizeNotes,
    evaluateRelease: evaluateRelease, checkForUpdate: checkForUpdate,
    SHELL_VERSION: SHELL_VERSION, MANIFEST_URL: MANIFEST_URL, fmtSize: fmtSize,
    evaluateManifest: evaluateManifest, downloadIncremental: downloadIncremental,
    collectRestartState: collectRestartState, restoreRestartState: restoreRestartState };
  if (typeof document === "undefined") return api;

  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var shown = false;
  function showForceUpdate(info) {
    if (shown || !info || !info.force) return null;
    try { if (localStorage.getItem("nx415.dismissedUpdate") === info.version) return null; } catch (e) {}
    shown = true;
    var el = document.createElement("div");
    el.id = "nx415ForceUpdate"; el.className = "nx415-force";
    el.setAttribute("role", "alertdialog");
    el.setAttribute("aria-label", "强制更新到 v" + info.version);
    el.innerHTML = "<div class='nx415-force-card'>" +
      "<div class='nx415-force-mark'>N</div>" +
      "<h2>发现新版本</h2>" +
      "<p class='nx415-force-ver'>奈索拉 v" + esc(info.version) + " 已发布</p>" +
      "<div class='nx415-force-notes'>" + esc(info.notes) + "</div>" +
      "<button type='button' class='nx415-force-btn' id='nx415ForceGo'>确定更新</button>" +
      "<button type='button' class='nx415-force-cancel' id='nx415ForceCancel'>取消更新，继续刷视频</button>" +
      "<p class='nx415-force-tip'>当前版本 v" + currentVersion() +
      "。点「确定更新」下载新版 APK 覆盖安装，账号和作品都在；点「取消更新」先用当前版本继续刷视频。</p></div>";
    document.body.appendChild(el);
    document.body.classList.add("nx415-force-open");
    // 立即更新：WebView 里 target=_blank 链接点不动，改按钮走原生桥外部打开下载，
    // 无原生桥时同页跳转（原生 WebViewClient 也会把 http 导航转外部浏览器/下载）。
    var goBtn = document.getElementById("nx415ForceGo");
    if (goBtn) goBtn.onclick = function () {
      goBtn.disabled = true; goBtn.textContent = "正在打开下载…";
      var opened = false;
      try {
        if (window.NexoraNative && window.NexoraNative.openExternal)
          opened = !!window.NexoraNative.openExternal(info.url);
      } catch (e) {}
      if (!opened) { try { location.href = info.url; } catch (e) {} }
      setTimeout(function () {
        goBtn.disabled = false; goBtn.textContent = "确定更新";
      }, 4000);
    };
    var cancelBtn = document.getElementById("nx415ForceCancel");
    if (cancelBtn) cancelBtn.onclick = function () {
      try { localStorage.setItem("nx415.dismissedUpdate", info.version); } catch (e) {}
      el.remove(); document.body.classList.remove("nx415-force-open");
    };
    el.addEventListener("click", function (e) { e.stopPropagation(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); }
    }, true);
    try {
      history.pushState({ nx415Force: 1 }, "");
      window.addEventListener("popstate", function () {
        try { history.pushState({ nx415Force: 1 }, ""); } catch (e) {}
      });
    } catch (e) {}
    return el;
  }
  api.showForceUpdate = showForceUpdate;
  api.isForceShown = function () { return shown; };

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function currentHashes() {
    try { return JSON.parse(lsGet("nexcn.resourceHashes") || "{}"); } catch (e) { return {}; }
  }
  function saveRestartState() {
    var drafts = {};
    Array.prototype.forEach.call(
      document.querySelectorAll("textarea,input[type='text'],input:not([type])"),
      function (el, i) {
        if (el.value && el.id) drafts[el.id] = el.value;
        else if (el.value) drafts["field" + i] = el.value;
      });
    var activeTab = document.querySelector("#tabs [data-tab].active, #tabs .active[data-tab]");
    var state = collectRestartState({
      get: lsGet, drafts: drafts,
      tab: activeTab ? activeTab.getAttribute("data-tab") : "",
      channel: (document.querySelector("[data-channel].active") || {}).dataset
        ? document.querySelector("[data-channel].active").dataset.channel : "" });
    lsSet("nexcn.restartState", JSON.stringify(state));
    return state;
  }
  function restoreAfterRestart() {
    var raw = lsGet("nexcn.restartState");
    if (!raw) return;
    try {
      var state = JSON.parse(raw);
      var r = restoreRestartState(state, { set: lsSet });
      Object.keys(r.drafts || {}).forEach(function (id) {
        var el = document.getElementById(id);
        if (el && !el.value) el.value = r.drafts[id];
      });
      if (r.tab) {
        var btn = document.querySelector('#tabs [data-tab="' + r.tab + '"]');
        if (btn) setTimeout(function () { btn.click(); }, 600);
      }
      try { localStorage.removeItem("nexcn.restartState"); } catch (e) {}
    } catch (e) {}
  }
  function restartApp() {
    saveRestartState();
    lsSet("nexcn.resourceCacheBust", String(Date.now()));
    try {
      if (window.NexoraNative && window.NexoraNative.restart) {
        window.NexoraNative.restart(); return;
      }
      if (window.Android && window.Android.restart) { window.Android.restart(); return; }
    } catch (e) {}
    try {
      if (window.caches && caches.keys)
        caches.keys().then(function (ks) {
          ks.forEach(function (k) { caches.delete(k); });
        }).catch(function () {});
    } catch (e) {}
    setTimeout(function () { location.reload(); }, 120);
  }
  function applyCachedHotfix() {
    var hashes = currentHashes();
    Object.keys(hashes).forEach(function (path) {
      var text = lsGet("nexcn.hotfix." + path);
      if (!text) return;
      if (/\.css$/i.test(path)) {
        var st = document.createElement("style");
        st.setAttribute("data-nx-hotfix", path); st.textContent = text;
        document.head.appendChild(st);
      }
      // JS 热更新在重启后由新资源清单标记生效；已加载模块不强行 eval，避免半新半旧。
    });
  }
  function showIncrementalUpdate(info) {
    if (shown || !info || !info.force || info.mode !== "incremental") return null;
    try { if (localStorage.getItem("nx415.dismissedUpdate") === info.version) return null; } catch (e) {}
    shown = true;
    var el = document.createElement("div");
    el.id = "nx415IncrementalUpdate"; el.className = "nx415-force";
    el.setAttribute("role", "alertdialog");
    el.setAttribute("aria-label", "增量更新到 v" + info.version);
    el.innerHTML = "<div class='nx415-force-card'>" +
      "<div class='nx415-force-mark'>N</div><h2>发现新版本</h2>" +
      "<p class='nx415-force-ver'>奈索拉 v" + esc(info.version) + " · 增量更新</p>" +
      "<div class='nx415-force-notes'>" + esc(info.notes) + "</div>" +
      "<p class='nx415-inc-size'>只需下载 " + info.files.length + " 个变更文件，共 " +
      esc(fmtSize(info.totalSize)) + "，不用下完整安装包。</p>" +
      "<div class='nx415-inc-bar'><i id='nx415IncBar' style='width:0%'></i></div>" +
      "<p class='nx415-inc-progress' id='nx415IncProgress'>等待开始</p>" +
      "<button type='button' class='nx415-force-btn' id='nx415IncGo'>确定更新</button>" +
      "<button type='button' class='nx415-force-cancel' id='nx415IncCancel'>取消更新，继续刷视频</button>" +
      "<p class='nx415-force-tip'>下载完成后自动重新启动应用生效，" +
      "登录和草稿会保存，重启后恢复。</p></div>";
    document.body.appendChild(el);
    document.body.classList.add("nx415-force-open");
    el.addEventListener("click", function (e) { e.stopPropagation(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); }
    }, true);
    try {
      history.pushState({ nx415Force: 1 }, "");
      window.addEventListener("popstate", function () {
        try { history.pushState({ nx415Force: 1 }, ""); } catch (e) {}
      });
    } catch (e) {}
    var incCancel = document.getElementById("nx415IncCancel");
    if (incCancel) incCancel.onclick = function () {
      try { localStorage.setItem("nx415.dismissedUpdate", info.version); } catch (e) {}
      el.remove(); document.body.classList.remove("nx415-force-open");
    };
    document.getElementById("nx415IncGo").onclick = function () {
      var btn = this; btn.disabled = true; btn.textContent = "下载中…";
      saveRestartState();
      var hashes = currentHashes();
      downloadIncremental(info.files, null, function (p) {
        var bar = document.getElementById("nx415IncBar");
        var txt = document.getElementById("nx415IncProgress");
        if (bar) bar.style.width = p.percent + "%";
        if (txt) txt.textContent = "已下载 " + p.doneText + " / " + p.totalText +
          "（" + p.percent + "%）· " + p.file;
      }, function (path, text, file) {
        lsSet("nexcn.hotfix." + path, text);
        hashes[path] = file.hash;
      }).then(function () {
        hashes.__resourceVersion = info.version;
        lsSet("nexcn.resourceHashes", JSON.stringify(hashes));
        lsSet("nexcn.resourceVersion", info.version);
        var txt = document.getElementById("nx415IncProgress");
        if (txt) txt.textContent = "下载完成，正在重新启动应用…";
        btn.textContent = "重新启动中…";
        setTimeout(restartApp, 500);
      }).catch(function () {
        btn.disabled = false; btn.textContent = "重试增量更新";
        var txt = document.getElementById("nx415IncProgress");
        if (txt) txt.textContent = "下载没成功，检查网络后重试；应用不会卡死。";
      });
    };
    return el;
  }
  api.showIncrementalUpdate = showIncrementalUpdate;
  api.saveRestartState = saveRestartState;
  api.restoreAfterRestart = restoreAfterRestart;
  api.restartApp = restartApp;
  function checkManifestThenRelease() {
    var hashes = currentHashes();
    var curVer = lsGet("nexcn.resourceVersion") || currentVersion();
    if (compareVersion(currentVersion(), curVer) > 0) curVer = currentVersion();
    return fetch(MANIFEST_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); })
      .then(function (manifest) {
        var info = evaluateManifest(manifest,
          { resourceVersion: curVer, shellVersion: shellVersion(), hashes: hashes });
        if (info.mode === "incremental") { showIncrementalUpdate(info); return info; }
        if (info.mode === "full") {
          showForceUpdate({ force: true, version: info.version,
            notes: info.notes, url: info.url }); return info;
        }
        return info;
      })
      .catch(function () {
        // manifest 无网/失败：回退 Release 整包检查，再失败静默不卡
        return checkForUpdate().then(function (info) {
          if (info && info.force) showForceUpdate(info);
          return info;
        }).catch(function () { return { force: false, reason: "offline" }; });
      });
  }
  api.checkManifestThenRelease = checkManifestThenRelease;

  function boot() {
    // 开场动画（约1.75s）之后再查/再弹，不挡动画；后台静默，失败不卡应用
    var SETTINGS_GROUPS = [
    ["你的账户", [["◉", "账户中心", "account"], ["★", "积分会员", "points"],
      ["♥", "账号健康分", "health"]]],
    ["使用奈索拉", [["☆", "已收藏", "collects"], ["▣", "私密文件夹", "soon"],
      ["↻", "你的动态", "activity"], ["♩", "通知", "notify"], ["◷", "时间管理", "soon"]]],
    ["谁能查看你的内容", [["◎", "主页隐私", "privacy"], ["♡", "密友", "soon"],
      ["⊘", "已拉黑", "blocked"], ["⌖", "位置", "region"]]],
    ["他人如何与你互动", [["✉", "消息回复", "messages"], ["@", "标记与提及", "soon"],
      ["💬", "评论", "comments"], ["↗", "分享", "soon"], ["⊝", "受限账户", "soon"],
      ["Aa", "隐藏字词", "soon"], ["＋", "关注与邀请", "soon"]]],
    ["你会看到什么", [["★", "特别关注", "soon"], ["☰", "内容偏好", "soon"], ["Aa", "大字/老年人模式", "elder"],
      ["♥", "获赞数", "soon"]]],
    ["应用和内容", [["⚙", "设备权限", "devices"], ["↓", "归档与下载", "resources"],
      ["文", "语言与翻译", "soon"], ["≋", "数据使用与流量", "resources"]]],
    ["工具", [["▦", "你的面板", "panel"], ["⌂", "主页类型", "soon"],
      ["✓", "认证申请", "verify"]]],
    ["开发者", [["⌘", "开放平台", "openPlatform"]]],
    ["支持", [["?", "帮助", "help"], ["⛨", "隐私中心", "privacy"],
      ["ⓘ", "关于奈索拉", "about"]]],
    ["登录", [["⇋", "切换账号", "switchAccount"], ["→", "退出登录", "logout"],
      ["＋", "其他方式登录", "otherLogin"]]],
    ["协议", [["📜", "用户协议", "agreement"], ["🔐", "隐私政策", "privacyPolicy"]]]
  ];
  function isAdminMe() {
    try {
      var me = JSON.parse(localStorage.getItem("nexcn.me") || "null");
      return !!(me && me.role === "admin");
    } catch (e) { return false; }
  }
  function buildSettingsList() {
    var page = document.getElementById("nxSettingsPage");
    if (!page || document.getElementById("nxSettingsList")) return;
    var wrap = document.createElement("div");
    wrap.id = "nxSettingsList"; wrap.className = "nx-settings-list";
    var groups = SETTINGS_GROUPS.slice();
    if (isAdminMe())
      groups.splice(groups.length - 2, 0,
        ["管理员后台", [["🛠", "管理员后台（审核/公告/账号/认证/精选/更新）", "admin"]]]);
    wrap.innerHTML =
      "<label class='nx-settings-search'><span>⌕</span>" +
      "<input id='nxSettingsSearch' placeholder='搜索设置' aria-label='搜索设置'></label>" +
      groups.map(function (g) {
        return "<p class='nx-settings-group'>" + g[0] + "</p><div class='nx-settings-rows'>" +
          g[1].map(function (r) {
            return "<button type='button' class='nx-settings-row' data-setting='" + r[2] +
              "' data-label='" + r[1] + "'><span class='nx-settings-ic'>" + r[0] +
              "</span><span class='nx-settings-label'>" + r[1] +
              "</span><span class='nx-settings-go'>›</span></button>";
          }).join("") + "</div>";
      }).join("");
    var head = page.querySelector(".nx-settings-head");
    if (head && head.nextSibling) page.insertBefore(wrap, head.nextSibling);
    else page.insertBefore(wrap, page.firstChild);
    var search = document.getElementById("nxSettingsSearch");
    search.addEventListener("input", function () {
      var q = search.value.trim();
      Array.prototype.forEach.call(wrap.querySelectorAll(".nx-settings-row"),
        function (row) {
          row.style.display = !q || row.dataset.label.indexOf(q) >= 0 ? "" : "none";
        });
    });
    wrap.addEventListener("click", function (e) {
      var row = e.target.closest && e.target.closest("[data-setting]");
      if (!row) return;
      var k = row.dataset.setting;
      function scrollTo(sel) {
        var el = document.querySelector(sel);
        if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); return true; }
        return false;
      }
      function toastSoon() {
        if (window.NX_TOAST) window.NX_TOAST(row.dataset.label + "这里空空如也");
      }
      if (k === "logout") {
        var b = document.getElementById("logoutBtn"); if (b) b.click();
      } else if (k === "admin") scrollTo("#adminCard");
      else if (k === "verify") scrollTo("#verifyForm");
      else if (k === "account" || k === "points" || k === "health") scrollTo("#meBox");
      else if (k === "privacy" || k === "blocked") scrollTo("#blockList");
      else if (k === "devices") scrollTo("#deviceList");
      else if (k === "resources") scrollTo("#resourceBox");
      else if (k === "region") scrollTo("#regionStatus");
      else if (k === "help") scrollTo("#feedbackForm");
      else if (k === "collects" || k === "activity" || k === "comments") {
        var back = document.getElementById("nxSettingsBack"); if (back) back.click();
        var tab = document.querySelector('[data-ptab="' +
          (k === "collects" ? "collects" : k === "comments" ? "comments" : "works") + '"]');
        if (tab) setTimeout(function () { tab.click(); }, 80);
      } else if (k === "elder") {
        var on = !document.body.classList.contains("nx-elder");
        document.body.classList.toggle("nx-elder", on);
        try { localStorage.setItem("nexcn.elderMode", on ? "1" : "0"); } catch (e) {}
        if (window.NX_TOAST) window.NX_TOAST(on ?
          "大字/老年人模式已开启，字号放大" : "大字/老年人模式已关闭");
        row.querySelector(".nx-settings-go").textContent = on ? "已开 ›" : "›";
      } else if (k === "notify") {
        if (window.NX_NOTIFY_SETTINGS) window.NX_NOTIFY_SETTINGS.open();
      } else if (k === "messages") {
        var chat = document.querySelector('#tabs [data-tab="chat"]');
        if (chat) chat.click();
      } else if (k === "switchAccount" || k === "otherLogin") {
        var lo = document.getElementById("logoutBtn"); if (lo) lo.click();
      } else if (k === "agreement") {
        if (window.NX_AGREE) window.NX_AGREE("agreement");
      } else if (k === "privacyPolicy") {
        if (window.NX_AGREE) window.NX_AGREE("privacy");
      } else if (k === "panel" || k === "about") scrollTo("#agreementList");
      else toastSoon();
    });
  }
  document.addEventListener("click", function (e) {
    var open = e.target.closest && e.target.closest("#nxSettingsBtn");
    var back = e.target.closest && e.target.closest("#nxSettingsBack");
    var page = document.getElementById("nxSettingsPage");
    var profile = document.getElementById("profileCard");
    if (!page) return;
    if (open) {
      buildSettingsList();
      page.hidden = false; if (profile) profile.hidden = true;
      var admin = document.getElementById("adminCard");
      var grp = document.getElementById("nxAdminGroup");
      if (grp) grp.hidden = !(admin && !admin.hidden);
      window.scrollTo(0, 0);
    } else if (back) {
      page.hidden = true; if (profile) profile.hidden = false;
      window.scrollTo(0, 0);
    }
  });
  try { if (localStorage.getItem("nexcn.elderMode") === "1")
    document.body.classList.add("nx-elder"); } catch (e) {}
  applyCachedHotfix();
    restoreAfterRestart();
    setTimeout(function () {
      checkManifestThenRelease().catch(function () {});
    }, 1950);
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot);
  else boot();
  return api;
});

/* v4.15.1 声音修复：主信息流/朋友页视频默认有声。
   根因：模板写死 muted autoplay 且从不取消静音。WebView 已 setMediaPlaybackRequiresUserGesture(false)，
   可直接有声自动播放；浏览器环境若被策略拦截则静音兜底、首次触摸/点击立即取消静音。 */
(function(){
  if(typeof document==="undefined"||typeof HTMLMediaElement==="undefined")return;
  var KEY="nexcn.soundOn";
  function soundOn(){ try{return localStorage.getItem(KEY)!=="0";}catch(e){return true;} }
  function isFeedVideo(v){
    if(v.classList.contains("nx-cam-preview")||v.classList.contains("cam-preview"))return false;
    return !!(v.closest(".videoslide,.nx-friend-slide,.videocard")||v.controls);
  }
  function isActiveVideo(v){
    var slide=v.closest(".videoslide,.nx-friend-slide");
    if(slide)return slide.dataset.nxActive==="1";
    return !!v.controls;
  }
  function apply(v){
    if(!isFeedVideo(v))return;
    /* 只给当前条开声:预加载的下一条/滑走的上一条保持静音,
       否则多条同时有声=串音,听感就是音画不同步 */
    if(soundOn()&&isActiveVideo(v)){ v.muted=false; v.removeAttribute("muted"); v.volume=1; }
    else if(!isActiveVideo(v)){ v.muted=true; }
  }
  function scan(root){ (root||document).querySelectorAll("video").forEach(apply); }
  var unlocked=false;
  function unlock(){
    /* 只在首次手势解锁一次。旧逻辑每次 pointerdown/touchstart/click 都把
       所有屏内视频(滑动中露头的上/下一条)开声并 play(),多条叠声+抢播,
       是音画不同步/串音的主因。解锁也只播当前条。 */
    if(unlocked)return; unlocked=true;
    try{localStorage.setItem(KEY,"1");}catch(e){}
    var act=document.querySelector('.videoslide[data-nx-active="1"] video,'+
      '.nx-friend-slide[data-nx-active="1"] video');
    if(!act){
      var best=null,bestD=1e9;
      document.querySelectorAll("video").forEach(function(v){
        if(!isFeedVideo(v))return;
        var r=v.getBoundingClientRect();
        if(r.bottom<=0||r.top>=innerHeight)return;
        var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
        if(d<bestD){bestD=d;best=v;}
      });
      act=best;
    }
    if(act&&isFeedVideo(act)){ apply(act); act.play().catch(function(){}); }
  }
  /* 有声自动播放被策略拦截时静音兜底播放，首次交互 unlock() 恢复声音，绝不黑屏停播 */
  var origPlay=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){
    var v=this,p=origPlay.call(v);
    if(p&&p.catch)return p.catch(function(err){
      if(v.tagName==="VIDEO"&&isFeedVideo(v)&&!v.muted){
        v.muted=true; return origPlay.call(v);
      } throw err;
    });
    return p;
  };
  ["pointerdown","touchstart","click","keydown"].forEach(function(ev){
    document.addEventListener(ev,unlock,{capture:true,passive:true});});
  new MutationObserver(function(ms){ms.forEach(function(m){
    m.addedNodes.forEach(function(n){
      if(n.nodeType!==1)return;
      if(n.tagName==="VIDEO")apply(n); else if(n.querySelectorAll)scan(n);
    });});}).observe(document.documentElement,{childList:true,subtree:true});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){scan();});
  else scan();
  window.NX_SOUND={unlock:unlock,scan:scan,soundOn:soundOn};
})();

/* 播放性能：只播当前一条、预加载下一条、远处暂停降预加载、图片懒加载 */
(function(){
  if(typeof document==="undefined")return;
  var nxLastPlaying=null;
  document.addEventListener("play",function(e){
    var v=e.target; if(!v||v.tagName!=="VIDEO")return;
    if(nxLastPlaying&&nxLastPlaying!==v&&!nxLastPlaying.paused)nxLastPlaying.pause();
    nxLastPlaying=v;
    var slide=v.closest(".videoslide,.nx-friend-slide,.videocard");
    if(slide){
      /* 只预加载下一条;上一条 load() 会重置进度,滑回去从头播且与声音错位 */
      var next=slide.nextElementSibling;
      [next].forEach(function(s){
        var nv=s&&s.querySelector&&s.querySelector("video");
        if(nv){ nv.preload="auto"; if(nv.readyState<2)nv.load(); }
      });
      /* 远处视频由IntersectionObserver暂停/降预加载，不再每次播放全量扫描199条 */
    }
  },true);
  function lazy(root){
    (root||document).querySelectorAll("img").forEach(function(img){
      if(img.closest("#nexoraSplash"))return;
      if(!img.getAttribute("loading"))img.setAttribute("loading","lazy");
      img.setAttribute("decoding","async");
    });
  }
  new MutationObserver(function(ms){ms.forEach(function(m){
    m.addedNodes.forEach(function(n){
      if(n.nodeType===1&&n.querySelectorAll)lazy(n);
    });});}).observe(document.documentElement,{childList:true,subtree:true});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){lazy();});
  else lazy();
})();

/* v4.15.2 热修复:简介展开 + 视频加载失败重试(不黑屏卡死) */
(function(){
  if(typeof document==="undefined")return;
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-bio-toggle]");
    if(!b)return;
    var wrap=b.closest(".nx-bio-wrap"),bio=wrap&&wrap.querySelector(".nx-bio-clamp");
    if(!bio)return;
    var open=bio.classList.toggle("nx-bio-open");
    b.textContent=open?"收起":"展开";
  });
  document.addEventListener("error",function(e){
    var v=e.target;if(!v||v.tagName!=="VIDEO")return;
    var n=Number(v.dataset.nxRetry||0);
    if(n>=2)return;v.dataset.nxRetry=String(n+1);
    setTimeout(function(){
      try{v.load();}catch(err){}
      var r=v.getBoundingClientRect();
      if(r.bottom>0&&r.top<innerHeight)v.play().catch(function(){});
    },600*(n+1));
  },true);
  /* 切页/切频道时暂停所有视频,避免后台解码卡顿与串音 */
  document.addEventListener("click",function(e){
    var nav=e.target.closest&&e.target.closest("#tabs button,[data-channel]");
    if(!nav)return;
    document.querySelectorAll("video").forEach(function(v){
      if(!v.paused&&!v.closest(".nx-vd-video"))v.pause();
    });
  },true);
})();
