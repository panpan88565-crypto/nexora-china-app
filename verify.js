/* 奈索拉 NEXORA 中国版 · 实人验证流程（证券开户式：信息填写 → 自拍活体 → 视频答两问 → 结果）
 *
 * 诚实标注（界面与代码一致）：当前为实人验证流程，未接入公安实名核验，
 * 不宣称正式实名合规。流程在本机完成，不等于官方实名认证通过。
 *
 * 隐私边界：
 * - 只采集姓名与证件号后四位做格式校验；姓名/后四位只留在本次流程内存中，
 *   不写 localStorage、不发服务器、不存明文证件号（完整证件号根本不采集）。
 * - 摄像头只在本机预览：自拍画面不上传、不保存、不做人脸识别，结束即关摄像头丢弃画面。
 * - 视频答题只做本机预览 + 计时 + 答题确认，不录制、不保存任何视频帧。
 *   TODO(将来若上传双录视频)：必须先有传输加密、服务端加密存储、访问审计与
 *   明确保留期/删除策略，并取得用户单独同意；在此之前禁止上传。
 * - 活体动作（眨眼/转头）前端只做流程提示与计时，用户自报完成；
 *   TODO(活体检测接口待接)：接入合规活体检测服务后，以服务端判定为准，
 *   前端自报结果不得作为核验结论。
 *
 * 服务器同步（失败不阻塞本地流程）：
 * - 自拍完成：POST /api/account/selfie-verify {method:"on-device"}（已有接口，只记时间）。
 * - 流程完成：POST /api/account/identity-verify（待服务器字段：identityStatus/identityVerifiedAt）。
 * - 私密账户（仅互关可见）：POST /api/account/private-mutual（待服务器字段：privacy.mutualOnly）。
 *   上述两个新接口未上线前会失败，仅本地记录 syncPending，待服务器补字段后补发。
 */
(function () {
  "use strict";

  var LS_STATUS = "nexcn.identityVerify";      // {status,method,passedAt,syncPending}
  var LS_PRIVATE = "nexcn.privateMutualOnly";  // {enabled,updatedAt,syncPending}
  var HONEST = "当前为实人验证流程，未接入公安实名核验，不宣称正式实名合规。";

  var QUESTION_POOL = [
    { id: "voluntary", text: "本次验证是否为本人自愿开通？" },
    { id: "rules", text: "您是否已了解并同意遵守奈索拉平台规则？" },
    { id: "own-account", text: "该账号是否为本人使用、未出借他人？" },
    { id: "risk", text: "您是否知晓冒用他人身份需承担相应责任？" }
  ];
  var LIVENESS = [
    { id: "blink", text: "请对着镜头眨眨眼", seconds: 5 },
    { id: "turn", text: "请缓慢向左、再向右转头", seconds: 6 }
  ];

  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function apiBase() {
    var s = lsGet("nexcn.server", "");
    if (s) return s;
    return location.protocol.indexOf("http") === 0 ? location.origin : "";
  }
  /* 尝试同步服务器；任何失败都只标记待补发，绝不阻塞本地流程。 */
  function trySync(path, body) {
    var base = apiBase();
    if (!base || !window.fetch) return Promise.resolve(false);
    var token = lsGet("nexcn.token", "");
    return fetch(base + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": token ? "Bearer " + token : "" },
      body: JSON.stringify(body || {})
    }).then(function (r) { return !!r.ok; }).catch(function () { return false; });
  }

  function getStatus() { return lsGet(LS_STATUS, null); }
  function getPrivate() { return lsGet(LS_PRIVATE, { enabled: false }); }
  function isPassed() { var s = getStatus(); return !!(s && s.status === "passed_local_pending_review"); }

  /* ---------- 状态机 ---------- */
  var S = null; // {step, name, idLast4, livenessIdx, questions, answers, stream, timer, recStartedAt, failReason}
  var root = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function injectStyle() {
    if (document.getElementById("nx-verify-style")) return;
    var st = document.createElement("style");
    st.id = "nx-verify-style";
    st.textContent =
      ".nxv{position:fixed;inset:0;z-index:99990;background:#0b0b10;color:#f5f5f7;overflow-y:auto;" +
      "font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif}" +
      ".nxv-wrap{max-width:480px;margin:0 auto;padding:18px 20px 40px;box-sizing:border-box}" +
      ".nxv-head{display:flex;align-items:center;gap:12px;margin-bottom:6px}" +
      ".nxv-back{background:none;border:0;color:#f5f5f7;font-size:22px;padding:4px 8px 4px 0;cursor:pointer}" +
      ".nxv-head h2{font-size:19px;margin:0}" +
      ".nxv-steps{display:flex;gap:6px;margin:14px 0 18px}" +
      ".nxv-step{flex:1;text-align:center;font-size:12px;color:#8e8e99;padding-top:8px;border-top:3px solid #2c2c34}" +
      ".nxv-step.on{color:#fff;border-top-color:#fe2c55}" +
      ".nxv-step.done{color:#7ee2a8;border-top-color:#2f9e5f}" +
      ".nxv-honest{background:#221a12;border:1px solid #6b4d1f;color:#f2c879;border-radius:10px;" +
      "padding:10px 12px;font-size:13px;line-height:1.55;margin-bottom:16px}" +
      ".nxv label{display:block;font-size:14px;color:#c9c9d1;margin:16px 0 8px}" +
      ".nxv input[type=text]{width:100%;box-sizing:border-box;background:#17171e;border:1px solid #33333d;" +
      "border-radius:10px;color:#fff;font-size:16px;padding:13px 14px;outline:none}" +
      ".nxv input[type=text]:focus{border-color:#fe2c55}" +
      ".nxv-note{font-size:13px;color:#9a9aa5;line-height:1.6;margin-top:10px}" +
      ".nxv-err{color:#ff7a90;font-size:13px;min-height:18px;margin-top:10px}" +
      ".nxv-btn{display:block;width:100%;border:0;border-radius:999px;background:#fe2c55;color:#fff;" +
      "font-size:16px;font-weight:600;padding:14px;margin-top:22px;cursor:pointer}" +
      ".nxv-btn:disabled{background:#3a3a44;color:#8e8e99;cursor:default}" +
      ".nxv-btn.ghost{background:#1d1d26;color:#f5f5f7;border:1px solid #33333d}" +
      ".nxv-cam{position:relative;border-radius:18px;overflow:hidden;background:#000;height:min(86vw,340px);margin:0 auto;width:100%}" +
      ".nxv-cam.small{height:min(62vw,248px)}" +
      ".nxv-cam video{width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}" +
      ".nxv-face{position:absolute;inset:9% 16%;border:2px dashed rgba(255,255,255,.75);border-radius:50%;pointer-events:none}" +
      ".nxv-rec{position:absolute;top:12px;left:12px;background:rgba(0,0,0,.55);border-radius:999px;" +
      "padding:5px 11px;font-size:13px;color:#fff}" +
      ".nxv-rec i{display:inline-block;width:9px;height:9px;border-radius:50%;background:#fe2c55;margin-right:6px;" +
      "animation:nxvblink 1.1s infinite}" +
      "@keyframes nxvblink{50%{opacity:.25}}" +
      ".nxv-prompt{text-align:center;font-size:19px;font-weight:600;margin:18px 0 4px}" +
      ".nxv-count{text-align:center;color:#9a9aa5;font-size:14px}" +
      ".nxv-q{background:#17171e;border:1px solid #2c2c34;border-radius:14px;padding:16px;margin-top:14px}" +
      ".nxv-q p{margin:0 0 12px;font-size:16px;line-height:1.55}" +
      ".nxv-q .row{display:flex;gap:10px}" +
      ".nxv-q button{flex:1;border-radius:999px;padding:12px;font-size:15px;cursor:pointer;" +
      "background:#1d1d26;color:#f5f5f7;border:1px solid #3a3a44}" +
      ".nxv-q button.sel{background:#fe2c55;border-color:#fe2c55;color:#fff;font-weight:600}" +
      ".nxv-result{text-align:center;padding-top:26px}" +
      ".nxv-result .icon{font-size:56px;line-height:1}" +
      ".nxv-result h3{font-size:21px;margin:16px 0 8px}" +
      ".nxv-switch{display:flex;align-items:center;justify-content:space-between;gap:14px;" +
      "background:#17171e;border:1px solid #2c2c34;border-radius:14px;padding:16px;margin-top:22px;text-align:left}" +
      ".nxv-switch b{font-size:15px}.nxv-switch span{display:block;font-size:13px;color:#9a9aa5;margin-top:4px;line-height:1.5}" +
      ".nxv-switch input{width:52px;height:30px;flex:none;accent-color:#fe2c55}";
    document.head.appendChild(st);
  }

  function stopStream() {
    if (S && S.stream) { S.stream.getTracks().forEach(function (t) { t.stop(); }); S.stream = null; }
    if (S && S.timer) { clearInterval(S.timer); S.timer = null; }
  }
  function close() { stopStream(); if (root) { root.remove(); root = null; } S = null; }

  function shell(stepIdx, inner) {
    var names = ["身份信息", "自拍验证", "视频答题", "结果"];
    var steps = names.map(function (n, i) {
      return '<div class="nxv-step' + (i === stepIdx ? " on" : i < stepIdx ? " done" : "") + '">' +
        (i + 1) + ". " + n + "</div>";
    }).join("");
    root.innerHTML = '<div class="nxv-wrap">' +
      '<div class="nxv-head"><button type="button" class="nxv-back" data-nxv="close" aria-label="关闭">‹</button>' +
      "<h2>实人验证</h2></div>" +
      '<div class="nxv-steps">' + steps + "</div>" +
      '<div class="nxv-honest">⚠️ ' + HONEST + "</div>" + inner + "</div>";
    root.querySelector('[data-nxv="close"]').onclick = close;
  }

  /* ---------- ① 身份信息 ---------- */
  function renderInfo() {
    S.step = 0;
    shell(0,
      "<label>姓名</label>" +
      '<input type="text" id="nxvName" maxlength="20" autocomplete="off" placeholder="请输入本人姓名" value="' + esc(S.name) + '">' +
      "<label>证件号后四位</label>" +
      '<input type="text" id="nxvId4" maxlength="4" autocomplete="off" inputmode="text" ' +
      'placeholder="仅后四位，如 123X" value="' + esc(S.idLast4) + '">' +
      '<p class="nxv-note">只校验格式：姓名 2–20 个字符，后四位为 3 位数字 + 数字/X。' +
      "完整证件号不采集；姓名与后四位只用于本次流程，不保存、不上传。</p>" +
      '<p class="nxv-err" id="nxvErr"></p>' +
      '<button type="button" class="nxv-btn" id="nxvNext">下一步：自拍验证</button>');
    root.querySelector("#nxvNext").onclick = function () {
      var name = root.querySelector("#nxvName").value.trim();
      var id4 = root.querySelector("#nxvId4").value.trim().toUpperCase();
      var err = root.querySelector("#nxvErr");
      if (!/^[\u4e00-\u9fa5A-Za-z·\s]{2,20}$/.test(name)) { err.textContent = "姓名格式不正确（2–20 个汉字/字母）。"; return; }
      if (!/^[0-9]{3}[0-9X]$/.test(id4)) { err.textContent = "证件号后四位格式不正确（3 位数字 + 数字或 X）。"; return; }
      S.name = name; S.idLast4 = id4;
      renderSelfie();
    };
  }

  /* ---------- ② 自拍验证（本机预览 + 活体动作提示） ---------- */
  function camHtml(recLabel, small) {
    return '<div class="nxv-cam' + (small ? " small" : "") + '"><video id="nxvVideo" autoplay playsinline muted></video>' +
      '<div class="nxv-face"></div>' +
      (recLabel ? '<div class="nxv-rec"><i></i><span id="nxvRecTime">' + recLabel + "</span></div>" : "") +
      "</div>";
  }
  function startCam(onOk, onErr) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { onErr(); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then(function (stream) {
        if (!S) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        S.stream = stream;
        var v = root && root.querySelector("#nxvVideo");
        if (v) v.srcObject = stream;
        onOk();
      }).catch(onErr);
  }
  /* 本机亮度粗检：画面全黑/遮挡不通过；不保存任何帧。 */
  function frameTooDark() {
    try {
      var v = root.querySelector("#nxvVideo");
      if (!v || !v.videoWidth) return false;
      var c = document.createElement("canvas"); c.width = 32; c.height = 32;
      var x = c.getContext("2d"); x.drawImage(v, 0, 0, 32, 32);
      var d = x.getImageData(0, 0, 32, 32).data, sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 16) { sum += d[i] + d[i + 1] + d[i + 2]; n++; }
      c.width = 0; c.height = 0;
      return sum / n / 3 < 12;
    } catch (e) { return false; }
  }

  function renderSelfie() {
    S.step = 1; S.livenessIdx = 0;
    shell(1, camHtml("") +
      '<p class="nxv-prompt" id="nxvPrompt">正在打开摄像头…</p>' +
      '<p class="nxv-count" id="nxvCount"></p>' +
      '<p class="nxv-note">摄像头画面只在你的手机上显示，不上传、不保存、不做人脸识别。' +
      "请把脸放进框内，按提示完成动作。</p>" +
      '<p class="nxv-err" id="nxvErr"></p>' +
      '<button type="button" class="nxv-btn" id="nxvDone" disabled>我已完成动作</button>' +
      '<button type="button" class="nxv-btn ghost" id="nxvRetryCam" hidden>重新打开摄像头</button>');
    var prompt = root.querySelector("#nxvPrompt"), count = root.querySelector("#nxvCount"),
        done = root.querySelector("#nxvDone"), err = root.querySelector("#nxvErr"),
        retry = root.querySelector("#nxvRetryCam");

    function runAction() {
      var act = LIVENESS[S.livenessIdx];
      prompt.textContent = act.text;
      var left = act.seconds;
      count.textContent = "动作 " + (S.livenessIdx + 1) + "/" + LIVENESS.length + " · " + left + " 秒内完成";
      done.disabled = false;
      if (S.timer) clearInterval(S.timer);
      S.timer = setInterval(function () {
        left--;
        if (left <= 0) { clearInterval(S.timer); S.timer = null; count.textContent = "可以点「我已完成动作」继续，或重做本动作。"; return; }
        count.textContent = "动作 " + (S.livenessIdx + 1) + "/" + LIVENESS.length + " · " + left + " 秒内完成";
      }, 1000);
    }
    done.onclick = function () {
      if (frameTooDark()) { err.textContent = "画面太暗或被遮挡，请对准光线、露出面部再确认。"; return; }
      err.textContent = "";
      S.livenessIdx++;
      if (S.livenessIdx < LIVENESS.length) { runAction(); return; }
      if (S.timer) { clearInterval(S.timer); S.timer = null; }
      /* 已有接口：只记验证时间；失败不阻塞（待服务器时本地状态为准）。 */
      trySync("/api/account/selfie-verify", { method: "on-device" });
      renderVideoQA(); /* 复用同一摄像头流进入视频答题，结束统一关闭 */
    };
    retry.onclick = function () { renderSelfie(); };
    startCam(runAction, function () {
      prompt.textContent = "无法打开摄像头";
      err.textContent = "请在系统设置里允许相机权限后再试；不同意授权则无法进行自拍验证。";
      retry.hidden = false;
    });
  }

  /* ---------- ③ 视频认证答两问（双录式，本机预览不录制） ---------- */
  function pickQuestions() {
    var pool = QUESTION_POOL.slice(), out = [];
    while (out.length < 2 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  }
  function renderVideoQA() {
    S.step = 2;
    if (!S.questions) { S.questions = pickQuestions(); S.answers = {}; }
    S.recStartedAt = Date.now();
    var qs = S.questions.map(function (q, i) {
      return '<div class="nxv-q"><p>问题 ' + (i + 1) + "：" + esc(q.text) + "</p>" +
        '<div class="row"><button type="button" data-q="' + q.id + '" data-a="yes">是，本人确认</button>' +
        '<button type="button" data-q="' + q.id + '" data-a="no">否</button></div></div>';
    }).join("");
    shell(2, camHtml("本机预览 · 00:00", true) +
      '<p class="nxv-prompt">视频认证：请看着镜头回答两问</p>' +
      '<p class="nxv-note">像证券开户双录一样逐题确认。当前只做本机预览与答题确认，' +
      "<b>视频不录制、不上传、不保存</b>；将来如需上传，将先说明加密与删除策略并取得单独同意。</p>" +
      qs +
      '<p class="nxv-err" id="nxvErr"></p>' +
      '<button type="button" class="nxv-btn" id="nxvSubmit" disabled>提交验证</button>');
    var v = root.querySelector("#nxvVideo");
    if (S.stream && v) v.srcObject = S.stream;
    else startCam(function () {}, function () {
      root.querySelector("#nxvErr").textContent = "摄像头未打开，请返回上一步重试。";
    });
    var tick = function () {
      var el = root && root.querySelector("#nxvRecTime");
      if (!el) return;
      var s = Math.floor((Date.now() - S.recStartedAt) / 1000);
      el.textContent = "本机预览 · " + String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    };
    if (S.timer) clearInterval(S.timer);
    S.timer = setInterval(tick, 500); tick();

    var submit = root.querySelector("#nxvSubmit");
    Array.prototype.forEach.call(root.querySelectorAll("[data-q]"), function (btn) {
      btn.onclick = function () {
        S.answers[btn.getAttribute("data-q")] = btn.getAttribute("data-a");
        Array.prototype.forEach.call(root.querySelectorAll('[data-q="' + btn.getAttribute("data-q") + '"]'),
          function (b) { b.classList.toggle("sel", b === btn); });
        submit.disabled = S.questions.some(function (q) { return !S.answers[q.id]; });
      };
    });
    submit.onclick = function () {
      var allYes = S.questions.every(function (q) { return S.answers[q.id] === "yes"; });
      stopStream(); /* 答题结束立即关摄像头，画面丢弃 */
      if (!allYes) {
        S.failReason = "视频答题未全部确认（答「否」），本次验证未通过。";
        renderResult("failed");
        return;
      }
      var rec = { status: "passed_local_pending_review", method: "selfie+video-qa",
                  questionIds: S.questions.map(function (q) { return q.id; }),
                  passedAt: Date.now(), syncPending: true };
      lsSet(LS_STATUS, rec);
      /* 待服务器字段 identityStatus/identityVerifiedAt；失败保留 syncPending 待补发。 */
      trySync("/api/account/identity-verify",
        { method: rec.method, questionIds: rec.questionIds, passedAt: rec.passedAt })
        .then(function (ok) { if (ok) { rec.syncPending = false; lsSet(LS_STATUS, rec); } });
      renderResult("passed");
    };
  }

  /* ---------- ④ 结果 + 私密账户（仅互关可见） ---------- */
  function privateSwitchHtml() {
    var p = getPrivate();
    return '<div class="nxv-switch"><div><b>私密账户（仅互关可见）</b>' +
      "<span>开启后，只有与你互相关注的人能看到你的作品与动态。" +
      (p.syncPending ? "服务器字段待接入，当前仅本机生效。" : "") + "</span></div>" +
      '<input type="checkbox" id="nxvPrivate" ' + (p.enabled ? "checked" : "") + "></div>";
  }
  function bindPrivateSwitch() {
    var box = root.querySelector("#nxvPrivate");
    if (!box) return;
    box.onchange = function () {
      var rec = { enabled: !!box.checked, updatedAt: Date.now(), syncPending: true };
      lsSet(LS_PRIVATE, rec);
      /* 待服务器字段 privacy.mutualOnly；失败不回滚本地开关，标注待补发。 */
      trySync("/api/account/private-mutual", { enable: rec.enabled }).then(function (ok) {
        if (ok) { rec.syncPending = false; lsSet(LS_PRIVATE, rec); }
        var note = root && root.querySelector(".nxv-switch span");
        if (note && !ok) note.textContent = "开启后，只有与你互相关注的人能看到你的作品与动态。服务器字段待接入，当前仅本机生效。";
      });
    };
  }
  function renderResult(kind) {
    S.step = 3;
    if (kind === "passed") {
      shell(3, '<div class="nxv-result"><div class="icon">✅</div>' +
        "<h3>实人验证流程完成 · 待审核</h3>" +
        '<p class="nxv-note">自拍与视频答题已在本机完成。' + HONEST +
        "审核/核验通道接入后，状态将以服务器结果为准。</p>" +
        privateSwitchHtml() +
        '<button type="button" class="nxv-btn" id="nxvFinish">完成</button></div>');
      bindPrivateSwitch();
      root.querySelector("#nxvFinish").onclick = close;
    } else {
      shell(3, '<div class="nxv-result"><div class="icon">⚠️</div>' +
        "<h3>本次验证未通过</h3>" +
        '<p class="nxv-note">' + esc(S.failReason || "验证未完成。") + "</p>" +
        '<button type="button" class="nxv-btn" id="nxvAgain">重新验证</button>' +
        '<button type="button" class="nxv-btn ghost" id="nxvFinish">稍后再说</button></div>');
      root.querySelector("#nxvAgain").onclick = function () {
        S.questions = null; S.answers = {}; S.failReason = "";
        renderInfo();
      };
      root.querySelector("#nxvFinish").onclick = close;
    }
    /* 流程结束即清内存中的姓名/后四位，不留存。 */
    S.name = ""; S.idLast4 = "";
  }

  function open() {
    injectStyle();
    if (root) root.remove();
    S = { step: 0, name: "", idLast4: "", livenessIdx: 0, questions: null, answers: {}, stream: null, timer: null };
    root = document.createElement("div");
    root.className = "nxv";
    root.id = "nxVerifyRoot";
    document.body.appendChild(root);
    if (isPassed()) { /* 已完成：直接看状态与私密开关，可重新验证 */
      shell(3, '<div class="nxv-result"><div class="icon">✅</div>' +
        "<h3>实人验证已完成 · 待审核</h3>" +
        '<p class="nxv-note">' + HONEST + "</p>" + privateSwitchHtml() +
        '<button type="button" class="nxv-btn ghost" id="nxvAgain">重新验证</button>' +
        '<button type="button" class="nxv-btn" id="nxvFinish">完成</button></div>');
      bindPrivateSwitch();
      root.querySelector("#nxvAgain").onclick = renderInfo;
      root.querySelector("#nxvFinish").onclick = close;
      return;
    }
    renderInfo();
  }

  /* 接管资料页「实名认证 · 去认证」入口（social.js 原为预留弹窗，本文件在其后加载覆盖）。 */
  function bindEntry() {
    var btn = document.getElementById("realNameBtn");
    if (btn) { btn.textContent = isPassed() ? "已验证 · 待审核" : "去验证"; btn.onclick = open; }
    var label = btn && btn.parentElement && btn.parentElement.querySelector("span");
    if (label) label.textContent = "实人验证（自拍+视频答题）";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindEntry);
  else bindEntry();

  window.NX_VERIFY = { open: open, close: close, status: getStatus, isPassed: isPassed, privateMutualOnly: getPrivate };
})();
