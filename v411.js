// 奈索拉 NEXORA 中国版 4.13.0：私信白底聊天（相册/相机发图视频）+ 谷歌式选图/滑动验证渲染 +
// 精选长视频双列瀑布流 + 主流短视频式相机/相册 + 主页紧凑下拉刷新（三个点+松手刷新）。
// 账号/审核/推流逻辑仍在 social.js；本文件只做界面与媒体发送编排，走 NEXORA_APP 桥。
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function app() { return window.NEXORA_APP || {}; }
  function toast(m) { if (window.NX_TOAST) window.NX_TOAST(m); else console.log(m); }
  function fmt(n) { n = Number(n || 0); return n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, "") + "万" : String(n); }
  function durText(sec) {
    sec = Number(sec || 0); if (!sec) return "";
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* ================= 人机验证：谷歌式真实图片九宫格多小轮 + 最后一轮滑动 ================= */
  var capState = { rounds: [], idx: 0, picked: [], slider: 0, target: 50 };
  function renderCaptcha(c) {
    var box = $("captchaBox"); if (!box || !c) return;
    var rounds = (c.rounds && c.rounds.length) ? c.rounds
      : [{ prompt: c.prompt || c.q, targetLabel: c.targetLabel, tiles: c.tiles || [], slider: c.slider }];
    capState = { rounds: rounds, idx: 0,
      picked: rounds.map(function () { return {}; }), slider: 0,
      target: (rounds[rounds.length - 1].slider && rounds[rounds.length - 1].slider.target) || 50 };
    drawRound();
    function drawRound() {
      var r = capState.rounds[capState.idx], last = capState.idx === capState.rounds.length - 1;
      var tiles = (r.tiles || []).map(function (t, i) {
        var on = capState.picked[capState.idx][i] ? " on" : "";
        return "<button type='button' class='nx-cap-tile" + on + "' data-cap-tile='" + i +
          "' aria-label='图片" + (i + 1) + "'><img src='" + esc(t.src) + "' alt='' draggable='false' style='object-position:" +
          (t.x || 50) + "% " + (t.y || 50) + "%;transform:scale(" + (t.scale || 1) + ")'>" +
          "<i class='nx-cap-check'>✓</i></button>";
      }).join("");
      box.innerHTML =
        "<div class='nx-cap-round-head'><b>第 " + (capState.idx + 1) + " / " + capState.rounds.length + " 小轮</b>" +
        "<span>" + esc(r.prompt || "") + "</span></div>" +
        "<div class='nx-cap-grid'>" + tiles + "</div>" +
        (last ? "<div class='nx-cap-slider-row'><span class='nx-cap-slider-label'>拖动滑块到 ◆ 处</span>" +
          "<div class='nx-cap-track' id='nxCapTrack'>" +
          "<span class='nx-cap-target' style='left:" + capState.target + "%'>◆</span>" +
          "<span class='nx-cap-fill' id='nxCapFill'></span>" +
          "<span class='nx-cap-thumb' id='nxCapThumb' role='slider' aria-label='滑动验证' tabindex='0'>››</span>" +
          "</div></div>" : "") +
        "<div class='nx-cap-nav'>" +
          (capState.idx > 0 ? "<button type='button' id='nxCapPrev'>上一轮</button>" : "<span></span>") +
          (!last ? "<button type='button' id='nxCapNext' class='nx-cap-next'>确认，下一轮 ›</button>"
                 : "<button type='button' id='nxCapConfirm' class='nx-cap-next nx-cap-confirm'>确认 ✓ 验证并登录</button>") +
          "</div>";
      Array.prototype.forEach.call(box.querySelectorAll("[data-cap-tile]"), function (btn) {
        btn.onclick = function () {
          var i = btn.dataset.capTile, picked = capState.picked[capState.idx];
          if (picked[i]) { delete picked[i]; btn.classList.remove("on"); }
          else { picked[i] = 1; btn.classList.add("on"); }
        };
      });
      var prev = $("nxCapPrev"), next = $("nxCapNext"), confirmBtn = $("nxCapConfirm");
      if (prev) prev.onclick = function () { capState.idx--; drawRound(); };
      if (next) next.onclick = function () { capState.idx++; drawRound(); };
      if (confirmBtn) confirmBtn.onclick = function () {
        var agree = $("authAgree"), submit = $("authSubmit"), msg = $("authMsg");
        if (agree && !agree.checked) {
          if (msg) msg.textContent = "先勾选同意用户协议，再点确认。";
          agree.scrollIntoView({ behavior: "smooth", block: "center" });
          var row = agree.closest(".nx-login-agree");
          if (row) { row.classList.remove("nx-agree-flash"); void row.offsetWidth; row.classList.add("nx-agree-flash"); }
          return;
        }
        if (submit) { submit.scrollIntoView({ behavior: "smooth", block: "center" }); submit.click(); }
      };
      if (last) {
        var track = $("nxCapTrack"), thumb = $("nxCapThumb"), fill = $("nxCapFill");
        function setSlider(pct) {
          capState.slider = Math.max(0, Math.min(100, Math.round(pct)));
          thumb.style.left = capState.slider + "%";
          fill.style.width = capState.slider + "%";
          thumb.classList.toggle("ok", Math.abs(capState.slider - capState.target) <= 7);
        }
        setSlider(capState.slider || 0);
        var dragging = false;
        function fromEvent(e) {
          var rect = track.getBoundingClientRect();
          var x = (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX);
          setSlider((x - rect.left) / rect.width * 100);
        }
        track.addEventListener("pointerdown", function (e) { dragging = true; fromEvent(e); e.preventDefault(); });
        document.addEventListener("pointermove", function (e) { if (dragging) fromEvent(e); });
        document.addEventListener("pointerup", function () { dragging = false; });
        thumb.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight") setSlider(capState.slider + 2);
          if (e.key === "ArrowLeft") setSlider(capState.slider - 2);
        });
      }
    }
  }
  function captchaTouched() {
    return capState.picked.some(function (p) { return Object.keys(p).length > 0; }) ||
      capState.idx > 0 || capState.slider > 0;
  }
  function captchaAnswer() {
    return { rounds: capState.rounds.map(function (r, i) {
        return { tiles: Object.keys(capState.picked[i] || {}).map(Number),
          slider: i === capState.rounds.length - 1 ? capState.slider : null };
      }),
      tiles: Object.keys(capState.picked[0] || {}).map(Number), slider: capState.slider };
  }

  /* ================= 私信聊天界面（白底/灰蓝气泡/相册+相机） ================= */
  var dmBuilt = false;
  function buildDm() {
    if (dmBuilt) return; dmBuilt = true;
    var pane = $("nxChatPage") || $("msgPane-dm"); if (!pane) return;
    var head = document.createElement("div");
    head.id = "nxDmHead"; head.className = "nx-dm-head";
    head.innerHTML =
      "<button type='button' class='nx-dm-back' id='nxDmBack' aria-label='返回'>‹</button>" +
      "<span class='nx-dm-head-avatar' id='nxDmHeadAvatar'></span>" +
      "<span class='nx-dm-head-main'><span class='nx-dm-head-name' id='nxDmHeadName'>聊天</span>" +
      "<span class='nx-dm-head-status' id='nxDmHeadStatus'></span></span>" +
      "<button type='button' class='nx-dm-head-btn' id='nxDmPhone' aria-label='电话'>📞</button>" +
      "<button type='button' class='nx-dm-head-btn' id='nxDmGift' aria-label='礼物'>🎁</button>" +
      "<button type='button' class='nx-dm-head-btn nx-dm-menu-btn' id='nxDmMenuBtn' aria-label='更多菜单'>···</button>";
    pane.insertBefore(head, pane.firstChild);
    var form = $("chatForm");
    function tile(key, label, paths) {
      return "<button type='button' class='nx-dm-tile' data-dm-action='" + key + "'>" +
        "<span class='nx-dm-tile-box'><svg viewBox='0 0 48 48' aria-hidden='true'>" + paths + "</svg>" +
        (key === "play" ? "<span class='nx-dm-tile-dot'></span>" : "") + "</span>" +
        "<span class='nx-dm-tile-label'>" + label + "</span></button>";
    }
    var stickers = document.createElement("div");
    stickers.id = "nxDmStickers"; stickers.className = "nx-dm-stickers"; stickers.hidden = true;
    stickers.innerHTML = [3, 17, 29, 41, 53].map(function (n) {
      var u = "assets/pack/img/img-" + String(n).padStart(3, "0") + ".jpg";
      return "<button type='button' class='nx-dm-sticker' data-sticker='" + u +
        "' aria-label='发送贴图'><img src='" + u + "' alt=''></button>";
    }).join("");
    var emojiRow = document.createElement("div");
    emojiRow.id = "nxDmEmojiRow"; emojiRow.className = "nx-dm-emojirow"; emojiRow.hidden = true;
    emojiRow.innerHTML = ["😀","😂","🥰","😎","🤔","👍","❤️","🎉","🌊","🐱"].map(function (e) {
      return "<button type='button' class='nx-dm-emoji-pick'>" + e + "</button>";
    }).join("");
    if (form) {
      form.classList.add("nx-dm-form");
      form.parentNode.insertBefore(stickers, form);
      form.parentNode.insertBefore(emojiRow, form);
      var grid = document.createElement("button");
      grid.type = "button"; grid.className = "nx-dm-grid"; grid.id = "nxDmGrid";
      grid.setAttribute("aria-label", "更多功能"); grid.setAttribute("aria-expanded", "false");
      grid.innerHTML = "<svg viewBox='0 0 48 48' aria-hidden='true'><rect x='6' y='6' width='15' height='15' rx='4'/><rect x='27' y='6' width='15' height='15' rx='4' transform='rotate(45 34.5 13.5)'/><rect x='6' y='27' width='15' height='15' rx='4'/><rect x='27' y='27' width='15' height='15' rx='4'/></svg>";
      form.insertBefore(grid, form.firstChild);
      var input = $("chatInput");
      input.placeholder = "发消息";
      function roundBtn(id, label, svg) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "nx-dm-round"; b.id = id;
        b.setAttribute("aria-label", label); b.innerHTML = svg;
        return b;
      }
      var mic = roundBtn("nxDmMic", "语音",
        "<svg viewBox='0 0 48 48' aria-hidden='true'><circle cx='24' cy='24' r='20'/><circle cx='19' cy='24' r='2.6' class='fill'/><path d='M26 16a11 11 0 0 1 0 16M31.5 12.5a16.5 16.5 0 0 1 0 23'/></svg>");
      var emojiBtn = roundBtn("nxDmEmoji", "表情",
        "<svg viewBox='0 0 48 48' aria-hidden='true'><circle cx='24' cy='24' r='20'/><circle cx='17' cy='20' r='2.4' class='fill'/><circle cx='31' cy='20' r='2.4' class='fill'/><path d='M16 31c2.5 2.6 13.5 2.6 16 0'/></svg>");
      var closeBtn = roundBtn("nxDmClosePanel", "关闭面板",
        "<svg viewBox='0 0 48 48' aria-hidden='true'><circle cx='24' cy='24' r='20'/><path d='M17 17l14 14M31 17L17 31'/></svg>");
      var send = form.querySelector("button[type=submit]");
      form.insertBefore(mic, send); form.insertBefore(emojiBtn, send); form.insertBefore(closeBtn, send);
      if (send) { send.className = "nx-dm-send"; send.textContent = "发送"; send.hidden = true; }
      function syncSend() { if (send) send.hidden = !input.value.trim(); }
      input.addEventListener("input", syncSend);
      form.addEventListener("submit", function () { setTimeout(syncSend, 30); });
      emojiBtn.onclick = function () {
        emojiRow.hidden = !emojiRow.hidden;
        if (!emojiRow.hidden) setPanel(false);
      };
      Array.prototype.forEach.call(emojiRow.querySelectorAll(".nx-dm-emoji-pick"), function (b) {
        b.onclick = function () { input.value += b.textContent; syncSend(); input.focus(); };
      });
      closeBtn.onclick = function () {
        if (!sheet.hidden || !emojiRow.hidden) { setPanel(false); emojiRow.hidden = true; }
        else { input.value = ""; syncSend(); input.blur(); }
      };
      grid.onclick = function () { setPanel(sheet.hidden); };
    }
    var sheet = document.createElement("div");
    sheet.id = "nxDmSheet"; sheet.className = "nx-dm-panel"; sheet.hidden = true;
    sheet.innerHTML =
      "<div class='nx-dm-tiles'>" +
      tile("album", "相册", "<rect x='5' y='7' width='38' height='34' rx='6'/><circle cx='16' cy='17' r='3.4' class='cut'/><path class='cut' d='M7 37l11-11 8 8 6-6 9 9z'/>") +
      tile("camera", "拍摄", "<path d='M8 15h7l3-5h12l3 5h7a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3z'/><circle cx='24' cy='28' r='8' class='cut'/><circle cx='24' cy='28' r='4.6'/>") +
      tile("call", "发起通话", "<path d='M14 5c2 0 4 6 4 9 0 2-2 3-2 5 2 5 7 10 12 12 2 0 3-2 5-2 3 0 9 2 9 4 0 5-4 9-9 9C20 42 6 28 6 15c0-5 4-10 8-10z'/>") +
      tile("watch", "一起看", "<path d='M10 14a5 5 0 0 1 5-5h18a5 5 0 0 1 5 5v7h2a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-3v4h-6v-4H17v4h-6v-4H8a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4h2z'/><path class='cut' d='M24 12v14'/>") +
      tile("redpacket", "红包", "<rect x='7' y='8' width='34' height='33' rx='6'/><path class='cut' d='M7 15c6 7 12 10 17 10s11-3 17-10v-1H7z'/><circle cx='24' cy='25' r='3.6' class='cut'/>") +
      tile("location", "位置", "<path d='M24 44S9 30.5 9 19a15 15 0 0 1 30 0c0 11.5-15 25-15 25z'/><circle cx='24' cy='19' r='6' class='cut'/>") +
      tile("transfer", "转账", "<path d='M8 17h26l-7-7 4-4 13 13-13 13-4-4 7-7H8z' transform='translate(-4 -2) scale(.92)'/><path d='M40 31H14l7 7-4 4L4 29l13-13 4 4-7 7h26z' transform='translate(4 6) scale(.92)'/>") +
      tile("play", "一起玩", "<circle cx='24' cy='13' r='7'/><path d='M19 19h10l3 13H16z'/><ellipse cx='24' cy='38' rx='16' ry='5'/>") +
      "</div><div class='nx-dm-dots'><i class='on'></i><i></i></div>" +
      "<input type='file' id='nxDmAlbum' accept='image/*,video/*' multiple hidden>";
    if (form && form.parentNode) form.parentNode.insertBefore(sheet, form.nextSibling);
    else pane.appendChild(sheet);
    function setPanel(open) {
      sheet.hidden = !open; stickers.hidden = !open;
      document.body.classList.toggle("nx-dm-panel-open", open);
      var g = $("nxDmGrid");
      if (g) g.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { sheet.classList.remove("anim"); void sheet.offsetWidth; sheet.classList.add("anim"); }
    }
    $("nxDmBack").onclick = closeChat;
    $("nxDmPhone").onclick = function () { toast("语音/视频通话这里空空如也，先发消息吧"); };
    $("nxDmGift").onclick = function () { toast("礼物这里空空如也"); };
    $("nxDmMenuBtn").onclick = function () {
      var menu = $("nxChatMenu"); if (menu) menu.hidden = !menu.hidden;
    };
    ["chatBlockBtn", "chatReportBtn"].forEach(function (id) {
      var b = $(id);
      if (b) b.addEventListener("click", function () {
        var menu = $("nxChatMenu"); if (menu) menu.hidden = true;
      });
    });
    Array.prototype.forEach.call(stickers.querySelectorAll(".nx-dm-sticker"), function (b) {
      b.onclick = async function () {
        var A = app(), chatWith = A.getChatWith && A.getChatWith();
        if (!chatWith) { toast("先点开一个会话"); return; }
        try {
          await A.api("/api/messages/send", "POST",
            { to: chatWith.id, text: "", media: { kind: "image", url: b.dataset.sticker, name: "" } });
          if (A.loadChat) A.loadChat();
        } catch (e) { toast("发送失败：" + e.message); }
      };
    });
    sheet.addEventListener("click", function (e) {
      var b = e.target.closest("[data-dm-action]"); if (!b) return;
      var k = b.dataset.dmAction;
      if (k === "album") $("nxDmAlbum").click();
      else if (k === "camera") openCamera({ mode: "photo",
        onCapture: function (f) { sendDmFiles([f]); } });
      else if (k === "location") sendDmLocation();
      else toast({ call: "发起通话", watch: "一起看", redpacket: "红包",
        transfer: "转账", play: "一起玩" }[k] + "这里空空如也，尚未接入");
    });
    var camTile = sheet.querySelector("[data-dm-action='camera']");
    if (camTile) camTile.addEventListener("contextmenu", function (e) {
      e.preventDefault(); openCamera({ mode: "video",
        onCapture: function (f) { sendDmFiles([f]); } });
    });
    ["nxDmAlbum"].forEach(function (id) {
      $(id).addEventListener("change", function () {
        var files = Array.prototype.slice.call(this.files || []);
        this.value = "";
        if (files.length) sendDmFiles(files);
      });
    });
    function sendDmLocation() {
      var A = app(), chatWith = A.getChatWith && A.getChatWith();
      if (!chatWith) { toast("先点开一个会话"); return; }
      if (!navigator.geolocation) { toast("此设备不支持定位"); return; }
      toast("正在定位…");
      navigator.geolocation.getCurrentPosition(async function (pos) {
        try {
          await A.api("/api/messages/send", "POST", { to: chatWith.id,
            text: "📍 位置：" + pos.coords.latitude.toFixed(6) + ", " +
              pos.coords.longitude.toFixed(6) });
          if (A.loadChat) A.loadChat();
        } catch (e) { toast("发送失败：" + e.message); }
      }, function () { toast("定位权限未开启，允许后才能发送位置"); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
    }
    /* 按住说话：麦克风录音发送语音条（波形+时长可播放）；
       系统语音识别并行转文字，识别失败保留语音条不报错死路。 */
    var voiceRec = null, voiceChunks = [], voiceStart = 0,
      voiceStream = null, voiceTranscript = "", voiceWave = [], voiceTimer = null;
    function stopVoiceTracks() {
      if (voiceStream) voiceStream.getTracks().forEach(function (t) { t.stop(); });
      voiceStream = null;
      if (voiceTimer) { clearInterval(voiceTimer); voiceTimer = null; }
      var micBtn = $("nxDmMic");
      if (micBtn) micBtn.classList.remove("recording");
    }
    async function startVoice() {
      var A = app(), chatWith = A.getChatWith && A.getChatWith();
      if (!chatWith) { toast("先点开一个会话"); return; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia ||
          typeof MediaRecorder === "undefined") {
        toast("当前设备不支持录音，可打字发送"); return;
      }
      try {
        voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) { toast("麦克风权限未开启，允许后按住说话"); return; }
      voiceChunks = []; voiceWave = []; voiceTranscript = "";
      voiceStart = Date.now();
      var mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus" : "";
      voiceRec = new MediaRecorder(voiceStream, mime ? { mimeType: mime } : undefined);
      voiceRec.ondataavailable = function (e) {
        if (e.data && e.data.size) voiceChunks.push(e.data);
      };
      voiceRec.onstop = sendVoice;
      voiceRec.start(200);
      $("nxDmMic").classList.add("recording");
      toast("正在录音…松开发送语音条");
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          var ctx = new AC(), src = ctx.createMediaStreamSource(voiceStream);
          var an = ctx.createAnalyser(); an.fftSize = 256; src.connect(an);
          var buf = new Uint8Array(an.frequencyBinCount);
          voiceTimer = setInterval(function () {
            an.getByteTimeDomainData(buf);
            var sum = 0;
            for (var i = 0; i < buf.length; i++) sum += Math.abs(buf[i] - 128);
            voiceWave.push(Math.max(0.08, Math.min(1, sum / buf.length / 28)));
            if (voiceWave.length > 24) voiceWave.shift();
          }, 160);
        }
      } catch (e) {}
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        try {
          var rec = new SR(); rec.lang = "zh-CN"; rec.interimResults = true;
          rec.onresult = function (e) {
            voiceTranscript = Array.prototype.map.call(e.results,
              function (r) { return r[0].transcript; }).join("");
          };
          rec.onerror = function () { /* 识别失败保留语音条 */ };
          rec.start(); voiceRec._sr = rec;
        } catch (e) {}
      }
    }
    async function sendVoice() {
      var duration = Math.max(1, Math.round((Date.now() - voiceStart) / 1000));
      var chunks = voiceChunks, wave = voiceWave.slice(),
        transcript = voiceTranscript;
      stopVoiceTracks();
      if (!chunks.length || duration < 1) { toast("录音太短，再按住说一次"); return; }
      var A = app(), chatWith = A.getChatWith && A.getChatWith();
      if (!chatWith) return;
      try {
        var blob = new Blob(chunks, { type: chunks[0].type || "audio/webm" });
        var file = new File([blob], "voice-" + Date.now() + ".webm",
          { type: blob.type });
        var url = await A.uploadOneFile(file, "audio");
        await A.api("/api/messages/send", "POST", { to: chatWith.id,
          text: transcript || "",
          media: { kind: "voice", url: url, duration: duration,
            waveform: wave.length ? wave : [0.3, 0.6, 0.45, 0.8, 0.5, 0.7],
            transcript: transcript } });
        toast(transcript ? "语音条已发送（附转文字）" : "语音条已发送");
        if (A.loadChat) A.loadChat();
      } catch (e) { toast("语音发送失败：" + e.message); }
    }
    function endVoice() {
      if (voiceRec && voiceRec.state !== "inactive") {
        if (voiceRec._sr) { try { voiceRec._sr.stop(); } catch (e) {} }
        voiceRec.stop();
      }
    }
    var micEl = $("nxDmMic");
    micEl.addEventListener("pointerdown", function (e) {
      e.preventDefault(); startVoice();
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
      micEl.addEventListener(ev, endVoice);
    });
  }
  function onChatOpen(chatWith) {
    buildDm();
    var page = $("nxChatPage"); if (page) page.hidden = false;
    var menu = $("nxChatMenu"); if (menu) menu.hidden = true;
    document.body.classList.add("nx-dm-open");
    window.scrollTo(0, 0);
    var name = $("nxDmHeadName"), status = $("nxDmHeadStatus"), av = $("nxDmHeadAvatar");
    if (name) name.textContent = chatWith.name || "聊天";
    if (status) status.textContent = chatWith.status ||
      (chatWith.id === "assistant" ? "在线 · 官方AI助理，有应必答" :
        (chatWith.username ? "@" + chatWith.username : "奈索拉用户"));
    if (av) av.innerHTML = app().avatarHtml ?
      app().avatarHtml({ name: chatWith.name, avatar: chatWith.avatar }, 42) :
      "<span class='avatar'>" + esc(String(chatWith.name || "奈").slice(0, 1)) + "</span>";
    var sheet = $("nxDmSheet"); if (sheet) sheet.hidden = true;
    var st = $("nxDmStickers"); if (st) st.hidden = true;
    document.body.classList.remove("nx-dm-panel-open");
  }
  function closeChat() {
    if (window.NX414 && window.NX414.closePanel) window.NX414.closePanel();
    document.body.classList.remove("nx-dm-open");
    var page = $("nxChatPage"); if (page) page.hidden = true;
    if (app().loadConversations) app().loadConversations();
  }
  async function sendDmFiles(files) {
    var A = app(), chatWith = A.getChatWith && A.getChatWith();
    if (!chatWith) { toast("先点开一个会话"); return; }
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var kind = /^video\//.test(f.type || "") ? "video" : "image";
      try {
        toast("正在发送" + (kind === "video" ? "视频" : "图片") + " " + (i + 1) + "/" + files.length + " …");
        var url = await A.uploadOneFile(f, kind);
        await A.api("/api/messages/send", "POST",
          { to: chatWith.id, text: "", media: { kind: kind, url: url, name: f.name || "" } });
      } catch (e) { toast("发送失败：" + e.message); }
    }
    if (A.loadChat) A.loadChat();
    if (A.loadConversations) A.loadConversations();
  }

  /* ================= 精选：长视频双列瀑布流 ================= */
  var featuredEl = null, featuredCacheHtml = null;
  function coverOf(p) {
    var c = p.cover || (p.images && p.images[0]) || "";
    if (c && c.indexOf("logo-nexora") >= 0) c = "";
    if (c && c.indexOf("assets/pack/img/") >= 0) c = ""; /* v4.17.11 不用默认城市图 */
    return c;
  }
  function featuredCard(p, big) {
    var cover = coverOf(p);
    var dur = durText(p.duration || p.durationSec);
    return "<button type='button' class='nx-feat-card" + (big ? " big" : "") +
      "' data-feat-post='" + esc(p.id) + "'>" +
      "<span class='nx-feat-cover'>" +
      (p.type === "video" && p.videoUrl ? "<video muted playsinline preload='metadata'" + (cover ? " poster='" + esc(cover) + "'" : "") + " src='" + esc(p.videoUrl) + "#t=0.5'></video>" :
        cover ? "<img loading='lazy' decoding='async' src='" + esc(cover) + "' alt='封面'>" :
        "<span class='nx-feat-cover-ph'>🎬</span>") +
      "<span class='nx-feat-play'>▶</span>" +
      (dur ? "<span class='nx-feat-dur'>" + dur + "</span>" : "") + "</span>" +
      "<span class='nx-feat-title'>" + esc(p.title || p.text || "长视频") + "</span>" +
      "<span class='nx-feat-meta'><span>" + esc(p.author || "") + "</span>" +
      "<span>♥ " + fmt((p.likes ? p.likes.length : 0) + (p.likeBoost || 0)) + "</span></span></button>";
  }
  async function openFeatured() {
    closeCamera(); closeChat();
    if (!featuredEl) {
      featuredEl = document.createElement("div");
      featuredEl.id = "nxFeatured"; featuredEl.className = "nx-featured";
      document.body.appendChild(featuredEl);
    }
    featuredEl.hidden = false;
    document.body.classList.add("nx-featured-open");
    featuredEl.innerHTML =
      "<div class='nx-feat-head'><button type='button' id='nxFeatBack' aria-label='返回'>‹</button>" +
      "<h2>精选</h2><span class='nx-feat-sub'>长视频</span></div>" +
      "<div class='nx-feat-grid' id='nxFeatGrid'><p class='nx-feat-loading'>精选加载中…</p></div>";
    $("nxFeatBack").onclick = closeFeatured;
    var grid = $("nxFeatGrid");
    if (featuredCacheHtml) { /* 精选缓存复用:切回不重拉不重渲 */
      grid.innerHTML = featuredCacheHtml;
    } else {
      var posts = [];
      try {
        var r = await app().api("/api/posts?channel=featured&sort=recommend");
        posts = (r.posts || []).filter(function (p) { return p.type === "video" || p.internalPush || p.officialDevDaily; });
      } catch (e) { /* 离线时精选为空 */ }
      /* 只渲前40张+懒加载封面,避免全量卡片卡顿 */
      var cards = posts.slice(0, 40).map(function (x, i) { return featuredCard(x, i === 0); });
      grid.innerHTML = cards.length ? cards.join("") :
        "<p class='nx-feat-loading'>暂无长视频，去推荐逛逛吧。</p>";
      if (cards.length) featuredCacheHtml = grid.innerHTML;
    }
    Array.prototype.forEach.call(grid.querySelectorAll("[data-feat-post]"), function (b) {
      b.onclick = function () {
        closeFeatured();
        var home = document.querySelector('#tabs [data-tab="feed"]'); if (home) home.click();
        var vc = document.querySelector('[data-channel="video"]'); if (vc) vc.click();
      };
    });
  }
  function closeFeatured() {
    if (featuredEl) featuredEl.hidden = true;
    document.body.classList.remove("nx-featured-open");
  }

  /* ================= 相机页 + 相册页 ================= */
  var camEl = null, camStream = null, camFacing = "environment", camMode = "video",
      camRecorder = null, camChunks = [], camFilter = 0, camBeauty = 0, albumFiles = [],
      camCaptureCb = null, camFlashOn = false, camDeviceIds = {};
  var FILTERS = ["none", "saturate(1.5) contrast(1.08)", "sepia(.45) contrast(1.05)",
    "hue-rotate(18deg) saturate(1.3)", "grayscale(.85) contrast(1.1)"];
  var FILTER_NAMES = ["原图", "鲜明", "暖阳", "青柠", "黑白"];
  function nativeTorch(on) {
    try {
      if (window.NexoraNative && NexoraNative.setTorch)
        return !!NexoraNative.setTorch(!!on);
    } catch (e) {}
    return false;
  }
  function setFlashUi() {
    if (!camEl) return;
    var b = camEl.querySelector("[data-cam-tool='flash']");
    if (b) { b.classList.toggle("on", camFlashOn);
      b.style.color = camFlashOn ? "#ffd60a" : ""; }
  }
  async function applyFlash(on) {
    camFlashOn = !!on; setFlashUi();
    if (camFacing === "user") { /* 前置无闪光灯硬件：屏幕补光 */
      toast(camFlashOn ? "前置闪光灯开（屏幕补光）" : "闪光灯关"); return; }
    var track = camStream && camStream.getVideoTracks()[0];
    if (track) {
      try { await track.applyConstraints({ advanced: [{ torch: camFlashOn }] });
        toast(camFlashOn ? "闪光灯开" : "闪光灯关"); return; } catch (e) {}
    }
    if (nativeTorch(camFlashOn)) {
      toast(camFlashOn ? "闪光灯开" : "闪光灯关"); return; }
    camFlashOn = false; setFlashUi();
    toast("这台设备的闪光灯暂时打不开");
  }
  function stopStream() {
    if (camFlashOn) { camFlashOn = false; nativeTorch(false); setFlashUi(); }
    if (camStream) { camStream.getTracks().forEach(function (t) { t.stop(); }); camStream = null; }
  }
  async function rememberDevices() {
    try {
      var devs = await navigator.mediaDevices.enumerateDevices();
      devs.filter(function (d) { return d.kind === "videoinput" && d.deviceId; })
        .forEach(function (d) {
          var label = (d.label || "").toLowerCase();
          if (/front|user|前置|face/.test(label)) camDeviceIds.user = d.deviceId;
          else if (/back|rear|environment|后置/.test(label)) camDeviceIds.environment = d.deviceId;
        });
    } catch (e) {}
  }
  function showCamDenied(hint, text, canRetry) {
    if (!hint) return;
    /* 不同意才黑屏:黑底+说明+重新授权引导;翻转/闪光灯等按钮保持可用 */
    hint.style.pointerEvents = "auto";
    hint.innerHTML = "<span style='display:block;background:rgba(0,0,0,.55);" +
      "border-radius:16px;padding:18px 16px;line-height:1.6'>" + text +
      (canRetry
        ? "<span style='display:flex;gap:10px;justify-content:center;margin-top:14px'>" +
          "<button type='button' id='nxCamReauth' style='background:#fe2c55;border:none;" +
          "color:#fff;border-radius:999px;padding:10px 20px;font-size:15px;font-weight:700'>重新授权</button>" +
          "<button type='button' id='nxCamSysSet' style='background:rgba(255,255,255,.18);" +
          "border:none;color:#fff;border-radius:999px;padding:10px 20px;font-size:15px'>去系统设置</button></span>"
        : "") + "</span>";
    var re = document.getElementById("nxCamReauth");
    if (re) re.onclick = function () {
      hint.innerHTML = "正在索要摄像头权限…";
      try { if (window.NexoraNative && NexoraNative.requestCameraPermission)
        NexoraNative.requestCameraPermission(); } catch (e) {}
      startPreview();
    };
    var ss = document.getElementById("nxCamSysSet");
    if (ss) ss.onclick = function () {
      if (window.NexoraNative && NexoraNative.openAppSettings)
        NexoraNative.openAppSettings();
      else toast("在系统设置里找到奈索拉，打开摄像头权限后回来点重新授权");
    };
  }
  var CAM_TRACKS = ["原声", "热门 · 夏日微风", "热门 · 城市夜行", "治愈 · 山海之间",
    "节奏 · 心跳拍点", "国风 · 江南烟雨", "电子 · 霓虹漫游"];
  function camSheet(title, bodyHtml) {
    var wrap = document.createElement("div");
    wrap.className = "nx-dialog-mask";
    wrap.innerHTML = "<div class='nx-dialog-sheet' role='dialog' aria-modal='true'>" +
      "<b class='nx-dialog-title'>" + title + "</b>" + bodyHtml +
      "<button type='button' class='nx-dialog-cancel' data-sheet-close " +
      "style='width:100%'>取消</button></div>";
    document.body.appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add("show"); });
    wrap.querySelector("[data-sheet-close]").onclick = function () { wrap.remove(); };
    wrap.addEventListener("click", function (e) { if (e.target === wrap) wrap.remove(); });
    return wrap;
  }
  function openMusicPanel() {
    var cur = "";
    try { cur = localStorage.getItem("nexcn.camMusic") || ""; } catch (e) {}
    var wrap = camSheet("选择音乐",
      "<div class='nx415-pub-sheet-opts'>" + CAM_TRACKS.map(function (t) {
        return "<button type='button' data-track='" + t + "'>♪ " + t +
          (t === cur ? " ✓" : "") + "</button>";
      }).join("") + "</div>" +
      "<p class='nx414-note'>选好后发布作品会带上歌名标注；曲库持续扩充中。</p>");
    Array.prototype.forEach.call(wrap.querySelectorAll("[data-track]"), function (b) {
      b.onclick = function () {
        var t = b.dataset.track;
        try { localStorage.setItem("nexcn.camMusic", t); } catch (e) {}
        var btn = $("nxCamMusic");
        if (btn) btn.textContent = "♪ " + (t === "原声" ? "选择音乐" : t);
        wrap.remove();
        toast(t === "原声" ? "使用原声" : "已选音乐：" + t);
      };
    });
  }
  function openCamSettings() {
    var save = true, grid = false;
    try {
      save = localStorage.getItem("nexcn.camSaveAlbum") !== "0";
      grid = localStorage.getItem("nexcn.camGrid") === "1";
    } catch (e) {}
    var wrap = camSheet("相机设置",
      "<div class='nx415-pub-sheet-opts'>" +
      "<button type='button' data-set='save'>拍完保存到相册：" + (save ? "开" : "关") + "</button>" +
      "<button type='button' data-set='grid'>构图网格线：" + (grid ? "开" : "关") + "</button>" +
      "<button type='button' data-set='quality'>画质：自动（跟随设备）</button></div>");
    Array.prototype.forEach.call(wrap.querySelectorAll("[data-set]"), function (b) {
      b.onclick = function () {
        var k = b.dataset.set;
        if (k === "save") {
          save = !save;
          try { localStorage.setItem("nexcn.camSaveAlbum", save ? "1" : "0"); } catch (e) {}
          b.textContent = "拍完保存到相册：" + (save ? "开" : "关");
        } else if (k === "grid") {
          grid = !grid;
          try { localStorage.setItem("nexcn.camGrid", grid ? "1" : "0"); } catch (e) {}
          b.textContent = "构图网格线：" + (grid ? "开" : "关");
          applyCamGrid(grid);
        } else toast("画质自动：优先 720p 以上，弱网自动降档");
      };
    });
  }
  function applyCamGrid(on) {
    if (!camEl) return;
    var g = camEl.querySelector(".nx-cam-grid");
    if (!on) { if (g) g.remove(); return; }
    if (g) return;
    g = document.createElement("div");
    g.className = "nx-cam-grid";
    g.style.cssText = "position:absolute;inset:0;z-index:2;pointer-events:none;" +
      "background:linear-gradient(to right,transparent 33.2%,rgba(255,255,255,.35) 33.2%," +
      "rgba(255,255,255,.35) 33.5%,transparent 33.5%,transparent 66.5%," +
      "rgba(255,255,255,.35) 66.5%,rgba(255,255,255,.35) 66.8%,transparent 66.8%)," +
      "linear-gradient(to bottom,transparent 33.2%,rgba(255,255,255,.35) 33.2%," +
      "rgba(255,255,255,.35) 33.5%,transparent 33.5%,transparent 66.5%," +
      "rgba(255,255,255,.35) 66.5%,rgba(255,255,255,.35) 66.8%,transparent 66.8%)";
    camEl.appendChild(g);
  }
  async function startPreview() {
    var v = $("nxCamVideo"), hint = $("nxCamHint");
    try { if (window.NexoraNative && NexoraNative.requestCameraPermission)
      NexoraNative.requestCameraPermission(); } catch (e) {}
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCamDenied(hint, "这台设备没有可用的摄像头，可以从相册选照片或视频。", false);
      return;
    }
    var wasFlash = camFlashOn;
    stopStream();
    /* 翻转真切换：优先已知的 deviceId，其次 facingMode exact，最后 ideal 兜底。
       只写 facingMode 字符串时 WebView 常返回同一颗镜头，看起来像没翻转。 */
    var videoTries = [];
    /* 权限已给仍黑屏根治:ideal朝向+分辨率优先,exact/deviceId/plain逐级兜底,
       exact在部分vivo/OPPO WebView会给黑帧流 */
    videoTries.push({ facingMode: { ideal: camFacing },
      width: { ideal: 1280 }, height: { ideal: 720 } });
    if (camDeviceIds[camFacing])
      videoTries.push({ deviceId: { exact: camDeviceIds[camFacing] } });
    videoTries.push({ facingMode: camFacing });
    videoTries.push(true);
    var lastErr = null;
    for (var round = 0; round < 7 && !camStream; round++) {
      if (round > 0) {
        if (!lastErr || lastErr.name !== "NotAllowedError") break;
        if (hint) hint.textContent = "正在等待摄像头授权，点「允许」后自动出画面…";
        await new Promise(function (r) { setTimeout(r, 700); });
        if (!camEl || camEl.hidden) return;
        try { if (window.NexoraNative && NexoraNative.requestCameraPermission)
          NexoraNative.requestCameraPermission(); } catch (e) {}
      }
      for (var i = 0; i < videoTries.length && !camStream; i++) {
        var audioTries = camMode !== "photo" ? [true, false] : [false];
        for (var j = 0; j < audioTries.length && !camStream; j++) {
          try {
            camStream = await navigator.mediaDevices.getUserMedia(
              { video: videoTries[i], audio: audioTries[j] });
          } catch (e) { lastErr = e; }
        }
      }
    }
    if (camStream) {
      var track = camStream.getVideoTracks()[0];
      var st = track && track.getSettings ? track.getSettings() : {};
      if (st.deviceId) camDeviceIds[camFacing] = st.deviceId;
      rememberDevices();
      v.srcObject = camStream; v.hidden = false;
      v.muted = true; v.playsInline = true;
      try { var pp = v.play(); if (pp && pp.catch) pp.catch(function(){}); } catch (e) {}
      /* 黑帧自检:2.5秒仍无画面尺寸,换plain约束重试一次 */
      setTimeout(function () {
        if (camStream && v.videoWidth === 0 && !v.dataset.nxCamRetried) {
          v.dataset.nxCamRetried = "1"; startPreview();
        } else if (v.videoWidth > 0) { delete v.dataset.nxCamRetried; }
      }, 2500);
      v.style.transform = camFacing === "user" ? "scaleX(-1)" : "";
      camEl.querySelectorAll("[data-cam-tool='flip'],[data-cam-tool='flash']")
        .forEach(function (b) { b.style.display = ""; });
      if (hint) { hint.innerHTML = ""; hint.onclick = null; hint.style.pointerEvents = "none"; }
      if (wasFlash) applyFlash(true);
    } else if (hint) {
      var denied = lastErr && lastErr.name === "NotAllowedError";
      showCamDenied(hint, denied
        ? "摄像头权限未开启，所以这里是黑的。开启后立刻出画面，也可以先从相册选。"
        : "摄像头暂时打不开，可以重试，或先从相册选照片或视频。", true);
    }
  }
  function deliverCapture(file) {
    if (camCaptureCb) {
      var cb = camCaptureCb; camCaptureCb = null;
      closeCamera(); cb(file);
    } else publishFiles([file]);
  }
  function openCamera(opts) {
    opts = opts || {};
    camCaptureCb = typeof opts.onCapture === "function" ? opts.onCapture : null;
    if (opts.mode === "photo" || opts.mode === "video") camMode = opts.mode;
    closeFeatured();
    if (!camEl) {
      camEl = document.createElement("div");
      camEl.id = "nxCamera"; camEl.className = "nx-camera";
      camEl.innerHTML =
        "<video id='nxCamVideo' class='nx-cam-preview' autoplay playsinline muted hidden></video>" +
        "<div class='nx-cam-fallback'></div>" +
        "<div class='nx-cam-top'>" +
        "<button type='button' class='nx-cam-x' id='nxCamClose' aria-label='关闭'>✕</button>" +
        "<button type='button' class='nx-cam-music' id='nxCamMusic'>♪ 选择音乐</button>" +
        "<span class='nx-cam-top-spacer'></span></div>" +
        "<p class='nx-cam-hint' id='nxCamHint'></p>" +
        "<div class='nx-cam-rail'>" +
        [["flip", "⟳", "翻转"], ["flash", "⚡", "闪光灯"], ["settings", "⚙", "设置"],
         ["beauty", "✿", "美颜"], ["more", "···", "更多"]].map(function (x) {
          return "<button type='button' data-cam-tool='" + x[0] + "'><span>" + x[1] +
            "</span>" + x[2] + "</button>";
        }).join("") + "</div>" +
        "<div class='nx-cam-count' id='nxCamCount' hidden></div>" +
        "<div class='nx-cam-bottom'>" +
        "<div class='nx-cam-modes'>" +
        "<button type='button' data-cam-mode='segment'>分段拍</button>" +
        "<button type='button' data-cam-mode='photo'>照片</button>" +
        "<button type='button' data-cam-mode='video' class='active'>视频</button></div>" +
        "<div class='nx-cam-shutter-row'>" +
        "<button type='button' class='nx-cam-side' id='nxCamEffect'><span>✨</span>特效</button>" +
        "<button type='button' class='nx-cam-shutter' id='nxCamShutter' aria-label='快门'><i></i></button>" +
        "<button type='button' class='nx-cam-side' id='nxCamAlbum'><span class='nx-cam-thumb'>🖼️</span>相册</button></div>" +
        "<nav class='nx-cam-tabs'>" +
        "<button type='button' data-cam-tab='text'>文字</button>" +
        "<button type='button' data-cam-tab='ai'>AI创作</button>" +
        "<button type='button' data-cam-tab='camera' class='active'>相机</button>" +
        "<button type='button' data-cam-tab='idea'>创作灵感</button>" +
        "<button type='button' data-cam-tab='live'>开直播</button></nav></div>";
      document.body.appendChild(camEl);
      bindCamera();
    }
    camEl.hidden = false;
    document.body.classList.add("nx-camera-open");
    Array.prototype.forEach.call(camEl.querySelectorAll("[data-cam-mode]"), function (x) {
      x.classList.toggle("active",
        (x.dataset.camMode === "photo") === (camMode === "photo")); });
    $("nxCamShutter").classList.toggle("photo", camMode === "photo");
    setFlashUi();
    try {
      var mt = localStorage.getItem("nexcn.camMusic") || "";
      if (mt && mt !== "原声") $("nxCamMusic").textContent = "♪ " + mt;
      applyCamGrid(localStorage.getItem("nexcn.camGrid") === "1");
    } catch (e) {}
    startPreview();
  }
  function closeCamera() {
    camCaptureCb = null;
    if (camRecorder && camRecorder.state !== "inactive") { try { camRecorder.stop(); } catch (e) {} }
    stopStream();
    if (camEl) camEl.hidden = true;
    document.body.classList.remove("nx-camera-open");
    closeAlbum();
  }
  function bindCamera() {
    $("nxCamClose").onclick = closeCamera;
    $("nxCamMusic").onclick = function () {
      /* 优先已有曲库面板(v414 Apple Music 推荐),没有再用占位面板 */
      if (window.NX414 && window.NX414.openMusic) window.NX414.openMusic(true);
      else openMusicPanel();
    };
    Array.prototype.forEach.call(camEl.querySelectorAll("[data-cam-mode]"), function (b) {
      b.onclick = function () {
        camMode = b.dataset.camMode === "photo" ? "photo" : "video";
        Array.prototype.forEach.call(camEl.querySelectorAll("[data-cam-mode]"), function (x) {
          x.classList.toggle("active", x === b); });
        $("nxCamShutter").classList.toggle("photo", camMode === "photo");
        startPreview();
      };
    });
    Array.prototype.forEach.call(camEl.querySelectorAll("[data-cam-tool]"), function (b) {
      b.onclick = async function () {
        var k = b.dataset.camTool;
        if (k === "flip") {
          camFacing = camFacing === "environment" ? "user" : "environment";
          toast(camFacing === "user" ? "前置摄像头" : "后置摄像头");
          startPreview();
        }
        else if (k === "flash") { applyFlash(!camFlashOn); }
        else if (k === "timer") countdownShoot();
        else if (k === "beauty") {
          camBeauty = (camBeauty + 1) % 3;
          applyCamLook();
          toast("美颜：" + ["关", "自然", "精致"][camBeauty]);
        }
        else if (k === "settings") openCamSettings();
        else if (k === "more") {
          var wrap = document.createElement("div");
          wrap.className = "nx-dialog-mask";
          wrap.innerHTML = "<div class='nx-dialog-sheet' role='dialog' aria-modal='true'>" +
            "<b class='nx-dialog-title'>更多</b><div class='nx415-pub-sheet-opts'>" +
            "<button type='button' data-more='timer'>◷ 倒计时拍摄</button>" +
            "<button type='button' data-more='live'>◉ 动图</button>" +
            "<button type='button' data-more='inspire'>✦ 灵感跟拍</button></div>" +
            "<button type='button' class='nx-dialog-cancel' data-more-close style='width:100%'>取消</button></div>";
          document.body.appendChild(wrap);
          requestAnimationFrame(function () { wrap.classList.add("show"); });
          wrap.querySelector("[data-more-close]").onclick = function () { wrap.remove(); };
          wrap.addEventListener("click", function (e) { if (e.target === wrap) wrap.remove(); });
          Array.prototype.forEach.call(wrap.querySelectorAll("[data-more]"), function (b) {
            b.onclick = function () {
              var m = b.dataset.more; wrap.remove();
              if (m === "timer") countdownShoot();
              else if (m === "live") toast("动图这里空空如也，先拍照片或视频吧");
              else if (m === "inspire") toast("灵感跟拍：去精选挑一条长视频找灵感");
            };
          });
        }
      };
    });
    $("nxCamEffect").onclick = function () {
      camFilter = (camFilter + 1) % FILTERS.length;
      applyCamLook(); toast("特效：" + FILTER_NAMES[camFilter]);
    };
    $("nxCamShutter").onclick = function () { shoot(); };
    $("nxCamAlbum").onclick = openAlbum;
    Array.prototype.forEach.call(camEl.querySelectorAll("[data-cam-tab]"), function (b) {
      b.onclick = function () {
        var k = b.dataset.camTab;
        if (k === "camera") return;
        if (k === "text") { closeCamera(); gotoPublishText(); }
        else if (k === "live") {
          if (window.NX46 && window.NX46.openExternal) window.NX46.openExternal("live");
          else toast("直播精选：站内内容，敬请期待");
        }
        else toast((k === "ai" ? "AI创作" : "创作灵感") + "这里空空如也");
      };
    });
  }
  function applyCamLook() {
    var v = $("nxCamVideo"); if (!v) return;
    var beauty = ["", "brightness(1.08) saturate(1.05)", "brightness(1.15) saturate(1.12) contrast(.96)"][camBeauty];
    v.style.filter = [FILTERS[camFilter] === "none" ? "" : FILTERS[camFilter], beauty]
      .filter(Boolean).join(" ") || "none";
  }
  function countdownShoot() {
    var c = $("nxCamCount"); var n = 3;
    c.hidden = false; c.textContent = n;
    var t = setInterval(function () {
      n--;
      if (n <= 0) { clearInterval(t); c.hidden = true; shoot(); }
      else c.textContent = n;
    }, 800);
  }
  function shoot() {
    var v = $("nxCamVideo");
    if (!camStream || !v.videoWidth) {
      toast("相机还没打开，正在重新授权…");
      startPreview();
      return;
    }
    if (camMode === "photo") {
      var canvas = document.createElement("canvas");
      canvas.width = v.videoWidth; canvas.height = v.videoHeight;
      var snap = function () {
        var ctx = canvas.getContext("2d");
        try { ctx.filter = v.style.filter; } catch (e) {}
        if (camFacing === "user") { /* 前置与预览一致镜像 */
          ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
        ctx.drawImage(v, 0, 0);
        canvas.toBlob(function (blob) {
          if (!blob) { toast("拍照失败，再试一次"); return; }
          deliverCapture(new File([blob], "nexora-" + Date.now() + ".jpg",
            { type: "image/jpeg" }));
        }, "image/jpeg", 0.92);
      };
      if (camFlashOn && camFacing === "user") { /* 屏幕补光闪一下再拍 */
        var ov = document.createElement("div");
        ov.style.cssText = "position:fixed;inset:0;background:#fff;z-index:9999";
        document.body.appendChild(ov);
        setTimeout(function () { snap(); setTimeout(function () { ov.remove(); }, 120); }, 180);
      } else snap();
      return;
    }
    if (camRecorder && camRecorder.state === "recording") { camRecorder.stop(); return; }
    if (typeof MediaRecorder === "undefined") {
      toast("当前环境不支持录制，可以先拍照片或从相册选视频");
      return;
    }
    camChunks = [];
    try { camRecorder = new MediaRecorder(camStream); }
    catch (e) { toast("录制启动失败，再试一次"); return; }
    camRecorder.ondataavailable = function (e) { if (e.data.size) camChunks.push(e.data); };
    camRecorder.onstop = function () {
      $("nxCamShutter").classList.remove("recording");
      var type = camRecorder.mimeType || "video/webm";
      var ext = type.indexOf("mp4") >= 0 ? "mp4" : "webm";
      var blob = new Blob(camChunks, { type: type });
      if (blob.size) deliverCapture(new File([blob], "nexora-" + Date.now() + "." + ext, { type: type }));
    };
    camRecorder.start();
    $("nxCamShutter").classList.add("recording");
    toast("录制中，再点快门结束并发布");
  }
  function gotoPublishText() { openPublishPreview([], { textDaily: true }); }
  function openTextPublish(opts) { openPublishPreview([], Object.assign({ textDaily: true }, opts || {})); }
  var pubEl = null, pubFiles = [], pubOpts = {}, pubCoverFile = null, pubCoverData = "";
  var PUB_TOPICS = ["旅行", "萌宠", "美食", "日常", "摄影", "游戏", "音乐", "城市日常", "圣诞", "奈索拉"];
  function pubDraft() {
    try { return JSON.parse(localStorage.getItem("nexcn.pubDraft") || "null"); } catch (e) { return null; }
  }
  var pubState = { task: "", tags: "", hotspot: "", collection: "",
    declaration: "", cocreate: "", hotboost: false };
  function pubRow(key, label, val) {
    return "<button type='button' class='nx415-pub-listrow' data-pub-row='" + key + "'>" +
      "<span>" + label + "</span>" +
      "<span class='nx415-pub-listval' id='nxPubVal-" + key + "'>" + val + "</span>" +
      "<span class='nx415-pub-go-arrow'>›</span></button>";
  }
  function pubSetVal(key, val) {
    var el = $("nxPubVal-" + key); if (el) el.textContent = val;
  }
  function pubSheet(title, bodyHtml) {
    return new Promise(function (resolve) {
      var wrap = document.createElement("div");
      wrap.className = "nx-dialog-mask";
      wrap.innerHTML = "<div class='nx-dialog-sheet' role='dialog' aria-modal='true'>" +
        "<b class='nx-dialog-title'>" + title + "</b>" + bodyHtml +
        "<button type='button' class='nx-dialog-cancel' data-pub-cancel style='width:100%'>取消</button></div>";
      document.body.appendChild(wrap);
      requestAnimationFrame(function () { wrap.classList.add("show"); });
      function done(v) {
        wrap.classList.remove("show");
        setTimeout(function () { wrap.remove(); }, 180);
        resolve(v);
      }
      wrap.querySelector("[data-pub-cancel]").onclick = function () { done(null); };
      wrap.addEventListener("click", function (e) { if (e.target === wrap) done(null); });
      wrap._done = done;
    });
  }
  async function pubPick(title, options, current) {
    var p = pubSheet(title, "<div class='nx415-pub-sheet-opts'>" +
      options.map(function (o) {
        return "<button type='button' data-pub-opt='" + o + "'" +
          (o === current ? " class='on'" : "") + ">" + o +
          (o === current ? "<span>✓</span>" : "") + "</button>";
      }).join("") + "</div>");
    var wrap = document.querySelector(".nx-dialog-mask:last-child");
    Array.prototype.forEach.call(wrap.querySelectorAll("[data-pub-opt]"), function (b) {
      b.onclick = function () { wrap._done(b.dataset.pubOpt); };
    });
    return p;
  }
  async function pubInput(title, placeholder, current) {
    var p = pubSheet(title,
      "<input class='nx-dialog-input' maxlength='120' placeholder='" + placeholder +
      "' value='" + String(current || "").replace(/'/g, "") + "'>" +
      "<button type='button' class='nx-dialog-primary' data-pub-ok style='margin-bottom:10px'>确定</button>");
    var wrap = document.querySelector(".nx-dialog-mask:last-child");
    var input = wrap.querySelector(".nx-dialog-input");
    setTimeout(function () { input.focus(); }, 60);
    wrap.querySelector("[data-pub-ok]").onclick = function () { wrap._done(input.value.trim()); };
    return p;
  }
  async function openPubRow(key) {
    var v;
    if (key === "task") {
      v = await pubPick("选择任务", ["不参加任务", "圣诞限时表情包投稿", "城市旅行打卡",
        "萌宠日常挑战", "新表情面板体验官"], pubState.task);
      if (v != null) { pubState.task = v === "不参加任务" ? "" : v;
        pubSetVal("task", pubState.task || "去选择"); }
    } else if (key === "location") {
      if (window.NX_LOCATION) window.NX_LOCATION.start();
      var places = window.NX_LOCATION ? window.NX_LOCATION.places() : [];
      var opts = places.concat(["成都", "北京", "上海", "广州", "深圳", "重庆", "杭州", "西安"])
        .filter(function (x, i, a) { return a.indexOf(x) === i; });
      v = await pubPick("选择地点（实时定位附近地点优先）", opts.concat(["手动输入地点…"]),
        $("nxPubCity").value);
      if (v === "手动输入地点…")
        v = await pubInput("选择地点", "输入城市或地点", $("nxPubCity").value);
      if (v) { $("nxPubCity").value = v; pubSetVal("location", v); renderPubPlaces(); }
    } else if (key === "tags") {
      v = await pubInput("添加标签（最多5个）", "多个标签用空格分隔，如：旅行 美食", pubState.tags);
      if (v != null) { pubState.tags = v.split(/\s+/).filter(Boolean).slice(0, 5).join(" "); pubSetVal("tags", pubState.tags || "去添加"); }
    } else if (key === "hotspot") {
      v = await pubPick("申请关联热点", ["不关联", "圣诞", "旅行", "萌宠", "城市日常", "奈索拉"],
        pubState.hotspot);
      if (v != null) { pubState.hotspot = v === "不关联" ? "" : v;
        pubSetVal("hotspot", pubState.hotspot ? "#" + pubState.hotspot : "去申请"); }
    } else if (key === "collection") {
      v = await pubPick("加入合集", ["不加入合集", "我的旅行日记", "萌宠日常", "城市漫步", "新建合集…"],
        pubState.collection);
      if (v === "新建合集…") v = await pubInput("新建合集", "合集名字", "");
      if (v != null) { pubState.collection = v === "不加入合集" ? "" : v;
        pubSetVal("collection", pubState.collection || "去选择"); }
    } else if (key === "declaration") {
      v = await pubPick("添加自主声明", ["无声明", "原创作品", "素材已授权",
        "AI辅助创作", "转载已获授权"], pubState.declaration);
      if (v != null) { pubState.declaration = v === "无声明" ? "" : v;
        pubSetVal("declaration", pubState.declaration || "去添加"); }
    } else if (key === "cocreate") {
      var meFollowers = 0;
      try {
        var A2 = app(), me2 = A2.getMe && A2.getMe();
        meFollowers = (me2 && me2.followers) || 0;
        if (me2 && A2.api) {
          var pr = await A2.api("/api/users/profile?id=" + encodeURIComponent(me2.id));
          if (pr && pr.user && typeof pr.user.followers === "number")
            meFollowers = pr.user.followers;
        }
      } catch (e) {}
      if (meFollowers < 1000) {
        await pubSheet("共同创作",
          "<p class='nx-dialog-text'>共同创作需要 1000 粉丝才能开启。" +
          "你现在有 " + meFollowers + " 粉丝，还差 " + (1000 - meFollowers) +
          " 粉丝。继续发布作品、和大家互动，粉丝涨上来就能邀请好友共同创作啦。</p>");
        return;
      }
      v = await pubInput("共同创作", "邀请好友昵称（选填）", pubState.cocreate);
      if (v != null) { pubState.cocreate = v;
        pubSetVal("cocreate", v ? "@" + v : "去邀请"); }
    } else if (key === "visibility") {
      v = await pubPick("可见范围", ["公开 · 所有人可见", "粉丝可见", "仅自己可见"],
        $("nxPubVisibility").value === "public" ? "公开 · 所有人可见"
          : $("nxPubVisibility").value === "followers" ? "粉丝可见" : "仅自己可见");
      if (v) {
        $("nxPubVisibility").value = v.indexOf("公开") === 0 ? "public"
          : v === "粉丝可见" ? "followers" : "private";
        pubSetVal("visibility", v);
      }
    } else if (key === "hotboost") {
      v = await pubPick("奈索拉上热门", ["开启上热门推荐", "不开启"],
        pubState.hotboost ? "开启上热门推荐" : "不开启");
      if (v) { pubState.hotboost = v === "开启上热门推荐";
        pubSetVal("hotboost", pubState.hotboost ? "已开启" : "去开启"); }
    } else if (key === "schedule") {
      var p = pubSheet("定时发布",
        "<input type='datetime-local' class='nx-dialog-input' value='" +
        $("nxPubSchedule").value + "'>" +
        "<button type='button' class='nx-dialog-primary' data-pub-ok style='margin-bottom:10px'>确定定时</button>" +
        "<button type='button' class='nx-dialog-cancel' data-pub-clear style='width:100%;margin-bottom:10px'>不定时，立即发布</button>");
      var wrap = document.querySelector(".nx-dialog-mask:last-child");
      wrap.querySelector("[data-pub-ok]").onclick = function () {
        wrap._done(wrap.querySelector("input").value); };
      wrap.querySelector("[data-pub-clear]").onclick = function () { wrap._done(""); };
      v = await p;
      if (v != null) { $("nxPubSchedule").value = v;
        pubSetVal("schedule", v ? new Date(v).toLocaleString() : "不定时"); }
    } else if (key === "advanced") {
      var music = window.NX414 && window.NX414.getSelectedMusic &&
        window.NX414.getSelectedMusic();
      var p2 = pubSheet("高级设置",
        "<div class='nx415-pub-sheet-opts'>" +
        "<button type='button' data-adv='music'>🎵 音乐选择<span>" +
        (music && music.title ? music.title : "原声") + " ›</span></button>" +
        "<button type='button' data-adv='comment'>💬 评论权限<span>" +
        ({ all: "所有人可评论", followers: "仅粉丝可评论", none: "关闭评论" })[$("nxPubCommentPerm").value] +
        " ›</span></button>" +
        "<button type='button' data-adv='daily'>◷ 同步到日常<span>" +
        ($("nxPubDaily").checked ? "开" : "关") + " ›</span></button>" +
        "<button type='button' data-adv='draft'>▣ 保存草稿<span>›</span></button>" +
        "</div>");
      var wrap2 = document.querySelector(".nx-dialog-mask:last-child");
      Array.prototype.forEach.call(wrap2.querySelectorAll("[data-adv]"), function (b) {
        b.onclick = function () { wrap2._done(b.dataset.adv); };
      });
      v = await p2;
      if (v === "music") {
        if (window.NX414 && window.NX414.openMusic) window.NX414.openMusic(true);
        else toast("音乐选择正在开发中");
      } else if (v === "comment") {
        var cv = await pubPick("评论权限", ["所有人可评论", "仅粉丝可评论", "关闭评论"],
          ({ all: "所有人可评论", followers: "仅粉丝可评论", none: "关闭评论" })[$("nxPubCommentPerm").value]);
        if (cv) $("nxPubCommentPerm").value =
          cv === "所有人可评论" ? "all" : cv === "仅粉丝可评论" ? "followers" : "none";
      } else if (v === "daily") {
        $("nxPubDaily").checked = !$("nxPubDaily").checked;
        syncPubDailyBtn();
        toast("同步到日常：" + ($("nxPubDaily").checked ? "开" : "关"));
      } else if (v === "draft") {
        $("nxPubDraft").click();
      }
    }
  }
  function syncPubDailyBtn() {
    var b = $("nxPubDailyBtn");
    if (b) b.classList.toggle("on", $("nxPubDaily").checked);
  }
  function renderPubPlaces() {
    var box = $("nxPubPlaces"); if (!box) return;
    var places = window.NX_LOCATION ? window.NX_LOCATION.places() : [];
    if (!places.length) places = ["成都", "北京", "上海"];
    box.innerHTML = places.map(function (x) {
      return "<button type='button' data-pub-place='" + x + "'" +
        ($("nxPubCity").value === x ? " class='on'" : "") + ">📍 " + x + "</button>";
    }).join("");
    Array.prototype.forEach.call(box.querySelectorAll("[data-pub-place]"), function (b) {
      b.onclick = function () {
        $("nxPubCity").value = b.dataset.pubPlace;
        pubSetVal("location", b.dataset.pubPlace);
        renderPubPlaces();
      };
    });
  }
  function openPublishPreview(files, opts) {
    pubFiles = (files || []).slice(0, 9); pubOpts = opts || {};
    pubCoverFile = null; pubCoverData = "";
    if (!pubEl) {
      pubEl = document.createElement("div");
      pubEl.id = "nxPublishPreview"; pubEl.className = "nx415-publish";
      pubEl.innerHTML =
        "<div class='nx415-pub-head'><button type='button' class='nx415-pub-back' id='nxPubBack' aria-label='返回'>‹</button>" +
        "<b id='nxPubTitle'>发布作品</b><span style='width:42px'></span></div>" +
        "<div class='nx415-pub-top'>" +
        "<div class='nx415-pub-preview' id='nxPubMedia'>" +
        "<button type='button' class='nx415-pub-aicover' id='nxPubAiCover'>✦ AI编辑封面</button></div>" +
        "<div class='nx415-pub-topside'>" +
        "<div class='nx415-pub-label'>封面选择</div>" +
        "<div class='nx415-pub-covers' id='nxPubCovers'></div>" +
        "<label class='nx415-pub-coverup'>上传封面<input type='file' id='nxPubCoverFile' accept='image/*' hidden></label>" +
        "</div></div>" +
        "<div class='nx415-pub-duration' id='nxPubDuration'>作品时长提示：发布后将按原时长播放</div>" +
        "<input class='nx415-pub-titlein' id='nxPubTitleInput' maxlength='80' placeholder='添加标题'>" +
        "<textarea class='nx415-pub-desc' id='nxPubText' maxlength='5000' placeholder='添加作品描述'></textarea>" +
        "<div class='nx415-pub-chips'><button type='button' data-pub-chip='#'># 话题</button>" +
        "<button type='button' data-pub-chip='@'>@ 朋友</button></div>" +
        "<div class='nx415-pub-label'>推荐话题（最多5个）</div>" +
        "<div class='nx415-pub-topics' id='nxPubTopics'>" +
        PUB_TOPICS.map(function (t) {
          return "<button type='button' data-pub-topic='" + t + "'>#" + t + "</button>"; }).join("") +
        "</div>" +
        "<div id='nxPubRows'>" +
        pubRow("task", "🎯 选择任务", "去选择") +
        pubRow("location", "📍 选择地点", "去选择") +
        "<div class='nx415-pub-places' id='nxPubPlaces'></div>" +
        pubRow("tags", "🏷 添加标签", "去添加") +
        pubRow("hotspot", "🔥 申请关联热点", "去申请") +
        pubRow("collection", "📚 加入合集", "去选择") +
        pubRow("declaration", "📝 添加自主声明", "去添加") +
        pubRow("cocreate", "👥 共同创作", "去邀请") +
        pubRow("visibility", "🌐 公开 · 所有人可见", "公开") +
        pubRow("hotboost", "🚀 奈索拉上热门", "去开启") +
        pubRow("schedule", "◷ 定时发布", "不定时") +
        pubRow("advanced", "⚙ 高级设置", "音乐/评论/日常") +
        "</div>" +
        "<div class='nx415-pub-hiddenfields'>" +
        "<input id='nxPubTopic' maxlength='30'><input id='nxPubAt' maxlength='60'>" +
        "<input id='nxPubCity' maxlength='30'>" +
        "<select id='nxPubVisibility'><option value='public'>公开</option>" +
        "<option value='followers'>粉丝可见</option><option value='private'>仅自己</option></select>" +
        "<select id='nxPubCommentPerm'><option value='all'>所有人可评论</option>" +
        "<option value='followers'>仅粉丝可评论</option><option value='none'>关闭评论</option></select>" +
        "<input type='datetime-local' id='nxPubSchedule'>" +
        "<input type='checkbox' id='nxPubDaily'>" +
        "<b id='nxPubMusicName'></b><button type='button' id='nxPubMusicRow'></button>" +
        "<button type='button' id='nxPubDraft'>保存草稿</button>" +
        "<input type='file' id='nxPubAddFile' accept='image/*,video/*' multiple hidden>" +
        "</div>" +
        "<p class='nx415-pub-msg' id='nxPubMsg'></p>" +
        "<div class='nx415-pub-progress' id='nxPubProgress' hidden>" +
        "<div class='nx415-pub-progress-head'><b id='nxPubProgressLabel'>发布中</b>" +
        "<span id='nxPubProgressPct'>0%</span></div>" +
        "<div class='nx415-pub-progress-bar'><i id='nxPubProgressFill'></i></div></div>" +
        "<div class='nx415-pub-bottom'>" +
        "<button type='button' class='nx415-pub-sharebtn' id='nxPubShareBtn'><span>↗</span>分享</button>" +
        "<button type='button' class='nx415-pub-dailybtn' id='nxPubDailyBtn'>限时日常</button>" +
        "<button type='button' class='nx415-pub-go' id='nxPubGo'>发作品</button></div>";
      document.body.appendChild(pubEl);
      $("nxPubBack").onclick = function () { pubEl.hidden = true; document.body.classList.remove("nx-publish-open"); };
      Array.prototype.forEach.call(pubEl.querySelectorAll("[data-pub-chip]"), function (b) {
        b.onclick = function () {
          var t = $("nxPubText"); t.value += (t.value && !/\s$/.test(t.value) ? " " : "") + b.dataset.pubChip; t.focus();
        };
      });
      Array.prototype.forEach.call(pubEl.querySelectorAll("[data-pub-topic]"), function (b) {
        b.onclick = function () {
          var t = $("nxPubText");
          if (t.value.indexOf("#" + b.dataset.pubTopic) >= 0) return;
          if ((t.value.match(/#[^\s#]+/g) || []).length >= 5) { toast("话题最多5个"); return; }
          $("nxPubTopic").value = b.dataset.pubTopic;
          t.value = (t.value + " #" + b.dataset.pubTopic).trim();
        };
      });
      $("nxPubMusicRow").onclick = function () {
        if (window.NX414 && window.NX414.openMusic) window.NX414.openMusic(true);
        else toast("音乐选择正在开发中");
      };
      $("nxPubCoverFile").addEventListener("change", function () {
        var f = this.files && this.files[0]; if (!f) return;
        pubCoverFile = f; pubCoverData = "";
        $("nxPubCovers").innerHTML = "<img class='nx415-pub-cover sel' src='" +
          URL.createObjectURL(f) + "' alt='已选封面'>";
        toast("已选上传封面");
      });
      $("nxPubDraft").onclick = function () {
        var draft = { title: $("nxPubTitleInput").value, text: $("nxPubText").value,
          topic: $("nxPubTopic").value, at: $("nxPubAt").value, city: $("nxPubCity").value,
          visibility: $("nxPubVisibility").value, commentPerm: $("nxPubCommentPerm").value,
          daily: $("nxPubDaily").checked, schedule: $("nxPubSchedule").value, savedAt: Date.now() };
        try { localStorage.setItem("nexcn.pubDraft", JSON.stringify(draft)); } catch (e) {}
        $("nxPubMsg").textContent = "草稿已保存（文字内容；媒体文件请发布时重新选择）";
        toast("草稿已保存");
      };
      $("nxPubGo").onclick = submitPublishPreview;
      Array.prototype.forEach.call(pubEl.querySelectorAll("[data-pub-row]"), function (b) {
        b.onclick = function () { openPubRow(b.dataset.pubRow); };
      });
      $("nxPubAiCover").onclick = aiEditCover;
      $("nxPubDailyBtn").onclick = function () {
        $("nxPubDaily").checked = !$("nxPubDaily").checked;
        syncPubDailyBtn();
        toast($("nxPubDaily").checked ? "将同步到限时日常" : "已取消限时日常");
      };
      $("nxPubShareBtn").onclick = function () {
        if (window.NX415X) window.NX415X.openShare({
          id: "draft", title: $("nxPubTitleInput").value || "我的新作品",
          text: $("nxPubText").value, topic: $("nxPubTopic").value,
          videoUrl: "" });
        else toast("分享面板加载中");
      };
      $("nxPubAddFile").addEventListener("change", function () {
        var files = Array.prototype.slice.call(this.files || []);
        this.value = "";
        if (!files.length) return;
        pubFiles = pubFiles.concat(files).slice(0, 9);
        renderPubMedia(); buildPubCovers();
        toast("已添加 " + files.length + " 个素材");
      });
    }
    var draft = (!pubOpts.title && !pubOpts.text) ? pubDraft() : null;
    $("nxPubTitle").textContent = pubOpts.textDaily ? "文字日常" : "发布作品";
    renderPubMedia();
    $("nxPubTitleInput").value = pubOpts.title || (draft && draft.title) || "";
    $("nxPubText").value = pubOpts.text || (draft && draft.text) || "";
    $("nxPubTopic").value = pubOpts.topic || (draft && draft.topic) || "";
    $("nxPubAt").value = (draft && draft.at) || "";
    $("nxPubCity").value = pubOpts.city || (draft && draft.city) || "";
    $("nxPubVisibility").value = (draft && draft.visibility) || "public";
    $("nxPubCommentPerm").value = (draft && draft.commentPerm) || "all";
    $("nxPubDaily").checked = pubOpts.textDaily || !!(draft && draft.daily);
    $("nxPubSchedule").value = (draft && draft.schedule) || "";
    $("nxPubMsg").textContent = draft ? "已恢复上次保存的草稿" : "";
    var music = window.NX414 && window.NX414.getSelectedMusic && window.NX414.getSelectedMusic();
    $("nxPubMusicName").textContent = music && music.title ? music.title + " ›" : "选择音乐 ›";
    buildPubCovers();
    syncPubDailyBtn();
    if (window.NX_LOCATION) {
      window.NX_LOCATION.start();
      if (!$("nxPubCity").value && window.NX_LOCATION.state.city) {
        $("nxPubCity").value = window.NX_LOCATION.state.city;
        pubSetVal("location", window.NX_LOCATION.state.city);
      }
      window.NX_LOCATION.onChange(function (st) {
        if (pubEl.hidden) return;
        renderPubPlaces();
        if (st.city && !$("nxPubCity").value) {
          $("nxPubCity").value = st.city;
          pubSetVal("location", st.city);
        }
      });
    }
    renderPubPlaces();
    pubEl.hidden = false;
    document.body.classList.add("nx-publish-open");
    pubEl.scrollTop = 0;
  }

  /* ---- AI编辑封面：小奈找帧（亮度/对比/色彩评分）+ 标题排版生成封面 ---- */
  function scoreFrameData(data) {
    var n = data.length / 4, sum = 0, sat = 0, i, r, g, b, mx, mn, lum;
    var lums = [];
    for (i = 0; i < data.length; i += 16) {
      r = data[i]; g = data[i + 1]; b = data[i + 2];
      lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      lums.push(lum); sum += lum;
      mx = Math.max(r, g, b); mn = Math.min(r, g, b);
      sat += mx ? (mx - mn) / mx : 0;
    }
    var m = sum / lums.length, varr = 0;
    lums.forEach(function (x) { varr += (x - m) * (x - m); });
    var contrast = Math.sqrt(varr / lums.length);
    var brightScore = 1 - Math.min(1, Math.abs(m - 0.48) / 0.48);
    return brightScore * 0.45 + Math.min(1, contrast * 3) * 0.35 +
      Math.min(1, (sat / lums.length) * 1.6) * 0.2;
  }
  function loadImg(src) {
    return new Promise(function (res, rej) {
      var im = new Image(); im.onload = function () { res(im); };
      im.onerror = rej; im.src = src;
    });
  }
  function drawCoverVariant(img, title, topic, variant) {
    var W = 720, H = 960, c = document.createElement("canvas");
    c.width = W; c.height = H;
    var x = c.getContext("2d");
    var s = Math.max(W / img.width, H / img.height);
    var dw = img.width * s, dh = img.height * s;
    x.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    var grad = x.createLinearGradient(0, variant === 1 ? 0 : H * 0.45, 0,
      variant === 1 ? H * 0.5 : H);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.62)");
    if (variant === 1) { grad = x.createLinearGradient(0, 0, 0, H * 0.55);
      grad.addColorStop(0, "rgba(0,0,0,0.62)");
      grad.addColorStop(1, "rgba(0,0,0,0)"); }
    x.fillStyle = grad; x.fillRect(0, 0, W, H);
    var lines = [], t = title || "我的新作品";
    for (var i = 0; i < t.length && lines.length < 3; i += 9)
      lines.push(t.slice(i, i + 9));
    x.textBaseline = "alphabetic";
    var baseY = variant === 1 ? 150 : variant === 2 ? H * 0.52 : H - 210;
    if (variant === 2) {
      x.fillStyle = "rgba(254,44,85,0.92)";
      var bw = Math.min(W - 120, 90 + lines[0].length * 62);
      x.beginPath();
      if (x.roundRect) x.roundRect((W - bw) / 2, baseY - 86, bw,
        lines.length * 78 + 56, 28); else x.rect((W - bw) / 2, baseY - 86, bw, lines.length * 78 + 56);
      x.fill();
    }
    x.font = "800 58px sans-serif";
    x.fillStyle = "#fff";
    x.shadowColor = "rgba(0,0,0,0.55)"; x.shadowBlur = variant === 2 ? 0 : 14;
    x.textAlign = variant === 0 ? "left" : "center";
    lines.forEach(function (ln, li) {
      x.fillText(ln, variant === 0 ? 44 : W / 2, baseY + li * 78);
    });
    x.shadowBlur = 0;
    if (topic) {
      x.font = "600 34px sans-serif"; x.fillStyle = "#ffd60a";
      x.fillText("#" + topic, variant === 0 ? 44 : W / 2,
        baseY + lines.length * 78 + 16);
    }
    x.font = "600 26px sans-serif"; x.fillStyle = "rgba(255,255,255,0.85)";
    x.textAlign = "right"; x.fillText("奈索拉 · 小奈选帧", W - 30, H - 34);
    return c.toDataURL("image/jpeg", 0.88);
  }
  async function aiEditCover() {
    var srcs = Array.prototype.map.call(
      pubEl.querySelectorAll("#nxPubCovers .nx415-pub-cover"),
      function (im) { return im.src; }).filter(Boolean);
    if (!srcs.length && pubFiles.length)
      srcs = [URL.createObjectURL(pubFiles[0])];
    if (!srcs.length) { toast("先选视频或图片，小奈再帮你找最佳帧"); return; }
    toast("小奈正在找最佳帧…");
    try {
      var scored = [];
      for (var i = 0; i < srcs.length; i++) {
        var img = await loadImg(srcs[i]);
        var c = document.createElement("canvas"); c.width = 64; c.height = 64;
        var cx = c.getContext("2d"); cx.drawImage(img, 0, 0, 64, 64);
        var sc = 0;
        try { sc = scoreFrameData(cx.getImageData(0, 0, 64, 64).data); }
        catch (e) { sc = 0.5; }
        scored.push({ img: img, score: sc });
      }
      scored.sort(function (a, b) { return b.score - a.score; });
      var title = ($("nxPubTitleInput") && $("nxPubTitleInput").value.trim()) ||
        (($("nxPubText") && $("nxPubText").value.trim().split("\n")[0]) || "")
          .replace(/#\S+/g, "").trim().slice(0, 27) || "我的新作品";
      var topic = ($("nxPubTopic") && $("nxPubTopic").value.trim()) || "";
      var variants = [0, 1, 2].map(function (v) {
        return drawCoverVariant(scored[Math.min(v, scored.length - 1)].img,
          title, topic, v);
      });
      var wrap = document.createElement("div");
      wrap.className = "nx-dialog-mask"; wrap.id = "nxAiCoverSheet";
      wrap.innerHTML = "<div class='nx-dialog-sheet' role='dialog' aria-modal='true'>" +
        "<b class='nx-dialog-title'>✦ AI编辑封面 · 小奈已挑好最佳帧</b>" +
        "<p class='muted small'>按亮度、对比与色彩评分选帧，并排好标题，选一张用作封面</p>" +
        "<div class='nx-aicover-grid'>" +
        variants.map(function (d, vi) {
          return "<button type='button' class='nx-aicover-opt' data-aicover='" + vi +
            "'><img src='" + d + "' alt='AI封面方案" + (vi + 1) + "'><span>方案" +
            (vi + 1) + (vi === 0 ? " · 最佳帧" : "") + "</span></button>";
        }).join("") + "</div>" +
        "<button type='button' class='nx-dialog-cancel' data-aicover-close " +
        "style='width:100%'>不用了</button></div>";
      document.body.appendChild(wrap);
      requestAnimationFrame(function () { wrap.classList.add("show"); });
      wrap.querySelector("[data-aicover-close]").onclick = function () { wrap.remove(); };
      wrap.addEventListener("click", function (e) { if (e.target === wrap) wrap.remove(); });
      Array.prototype.forEach.call(wrap.querySelectorAll("[data-aicover]"),
        function (b) {
          b.onclick = function () {
            pubCoverData = variants[Number(b.dataset.aicover)];
            pubCoverFile = null;
            var box = $("nxPubCovers");
            if (box) {
              box.innerHTML = "<img class='nx415-pub-cover sel' src='" + pubCoverData +
                "' alt='AI封面'><button type='button' class='nx415-pub-addimg' " +
                "id='nxPubAddImg'>＋<small>加图</small></button>";
              bindPubAddImg();
            }
            wrap.remove();
            toast("已用小奈生成的封面");
          };
        });
    } catch (e) { toast("小奈找帧失败，先用当前封面"); }
  }
  window.NX_AI_COVER = { edit: aiEditCover, scoreFrameData: scoreFrameData,
    drawCoverVariant: drawCoverVariant };
  function renderPubMedia() {
    var box = $("nxPubMedia"); if (!box) return;
    var first = pubFiles[0];
    var media = first
      ? (/^video\//.test(first.type || "")
        ? "<video src='" + URL.createObjectURL(first) + "' controls playsinline muted></video>"
        : "<img src='" + URL.createObjectURL(first) + "' alt='封面预览'>")
      : "<div class='nx415-pub-textcover'>文字日常</div>";
    box.innerHTML = media +
      "<button type='button' class='nx415-pub-aicover' id='nxPubAiCover'>✦ AI编辑封面</button>";
    var ai = $("nxPubAiCover");
    if (ai) ai.onclick = aiEditCover;
    var dur = $("nxPubDuration");
    if (dur) {
      var video = pubFiles.filter(function (f) { return /^video\//.test(f.type || ""); })[0];
      if (video) {
        var v = document.createElement("video");
        v.preload = "metadata"; v.src = URL.createObjectURL(video);
        v.onloadedmetadata = function () {
          var sec = Math.round(v.duration || 0);
          dur.textContent = "作品时长 " + Math.floor(sec / 60) + ":" +
            ("0" + (sec % 60)).slice(-2) + " · 发布后按原时长播放";
        };
      } else dur.textContent = pubFiles.length
        ? "图文作品 · 共 " + pubFiles.length + " 张" : "文字日常 · 写好就能发";
    }
  }
  function bindPubAddImg() {
    var b = $("nxPubAddImg");
    if (b) b.onclick = function () { $("nxPubAddFile").click(); };
  }
  function buildPubCovers() {
    var box = $("nxPubCovers"); if (!box) return;
    var video = pubFiles.filter(function (f) { return /^video\//.test(f.type || ""); })[0];
    var image = pubFiles.filter(function (f) { return !/^video\//.test(f.type || ""); })[0];
    if (image && !video) {
      box.innerHTML = "<img class='nx415-pub-cover sel' src='" + URL.createObjectURL(image) + "' alt='封面'>" +
        "<button type='button' class='nx415-pub-addimg' id='nxPubAddImg'>＋<small>加图</small></button>";
      bindPubAddImg();
      return;
    }
    if (!video) {
      box.innerHTML = "<button type='button' class='nx415-pub-addimg' id='nxPubAddImg'>＋<small>加图</small></button>";
      bindPubAddImg();
      return;
    }
    box.innerHTML = "<span class='nx415-pub-cover-empty'>封面帧生成中…</span>";
    var url = URL.createObjectURL(video);
    var v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
    var frames = [], times = [0.5, 1.5, 3, 5], idx = 0;
    function grab() {
      if (idx >= times.length) {
        box.innerHTML = frames.map(function (d, i) {
          return "<img class='nx415-pub-cover" + (i === 0 ? " sel" : "") +
            "' data-cover-idx='" + i + "' src='" + d + "' alt='封面帧'>";
        }).join("") + "<button type='button' class='nx415-pub-addimg' id='nxPubAddImg'>＋<small>加图</small></button>";
        bindPubAddImg();
        if (frames.length) pubCoverData = frames[0];
        Array.prototype.forEach.call(box.querySelectorAll("[data-cover-idx]"), function (img) {
          img.onclick = function () {
            pubCoverData = frames[Number(img.dataset.coverIdx)]; pubCoverFile = null;
            Array.prototype.forEach.call(box.querySelectorAll(".nx415-pub-cover"), function (x) {
              x.classList.remove("sel"); });
            img.classList.add("sel");
          };
        });
        return;
      }
      var t = Math.min(times[idx], Math.max(0.1, (v.duration || 6) - 0.2));
      v.currentTime = t;
    }
    v.addEventListener("loadedmetadata", grab);
    v.addEventListener("seeked", function () {
      try {
        var c = document.createElement("canvas");
        c.width = 360; c.height = Math.round(360 * (v.videoHeight || 640) / (v.videoWidth || 360));
        c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
        frames.push(c.toDataURL("image/jpeg", 0.82));
      } catch (e) {}
      idx++; grab();
    });
    v.addEventListener("error", function () {
      box.innerHTML = "<span class='nx415-pub-cover-empty'>未能抽帧，可上传封面</span>";
    });
  }
  function setPubProgress(pct, label) {
    var box = $("nxPubProgress"); if (!box) return;
    box.hidden = false;
    $("nxPubProgressFill").style.width = Math.max(0, Math.min(100, pct)) + "%";
    $("nxPubProgressPct").textContent = Math.round(pct) + "%";
    $("nxPubProgressLabel").textContent = label;
    $("nxPubMsg").textContent = label;
  }
  async function submitPublishPreview() {
    var A = app();
    if (!A.getMe || !A.getMe()) { toast("请先登录再发布"); return; }
    var title = $("nxPubTitleInput").value.trim();
    var text = $("nxPubText").value.trim();
    var at = $("nxPubAt").value.trim();
    if (at) text = (text + " @" + at.replace(/^@/, "")).trim();
    if (!pubFiles.length && !text && !title) { $("nxPubMsg").textContent = "写点什么再发布吧"; return; }
    var topicTotal = (text.match(/#[^\s#]+/g) || []).length +
      (pubState.tags ? pubState.tags.split(/\s+/).filter(Boolean).length : 0) +
      (pubState.hotspot ? 1 : 0);
    if (topicTotal > 5) { $("nxPubMsg").textContent = "话题最多5个，请删减后再发布"; toast("话题最多5个"); return; }
    var go = $("nxPubGo"); go.disabled = true;
    go.classList.add("publishing"); go.textContent = "发布中…";
    setPubProgress(5, "发布中 · 准备素材");
    try {
      var videos = pubFiles.filter(function (f) { return /^video\//.test(f.type || ""); });
      var images = pubFiles.filter(function (f) { return !/^video\//.test(f.type || ""); });
      var body;
      if (videos.length) {
        setPubProgress(15, "发布中 · 正在上传视频");
        var vurl = await A.uploadOneFile(videos[0], "video");
        setPubProgress(70, "发布中 · 视频上传完成");
        body = { type: "video", title: title, text: text || title, videoUrl: vurl, images: [] };
      } else if (images.length) {
        var urls = [];
        for (var i = 0; i < images.length; i++) {
          setPubProgress(10 + Math.round(60 * i / images.length),
            "发布中 · 正在上传图片 " + (i + 1) + "/" + images.length);
          urls.push(await A.uploadOneFile(images[i], "image"));
        }
        body = { type: "image", title: title, text: text, images: urls, videoUrl: "" };
      } else {
        body = { type: "text", title: title, text: text || title, images: [], videoUrl: "" };
      }
      if (pubCoverFile) body.cover = await A.uploadOneFile(pubCoverFile, "image");
      else if (pubCoverData && videos.length) {
        var blob = await (await fetch(pubCoverData)).blob();
        body.cover = await A.uploadOneFile(
          new File([blob], "cover-" + Date.now() + ".jpg", { type: "image/jpeg" }), "image");
      }
      var extras = [];
      if (pubState.tags) extras.push(pubState.tags.split(/\s+/).filter(Boolean)
        .map(function (t) { return "#" + t.replace(/^#/, ""); }).join(" "));
      if (pubState.hotspot) extras.push("#" + pubState.hotspot);
      if (pubState.collection) extras.push("合集《" + pubState.collection + "》");
      if (pubState.declaration) extras.push("声明：" + pubState.declaration);
      if (pubState.cocreate) extras.push("共同创作 @" + pubState.cocreate.replace(/^@/, ""));
      if (pubState.task) extras.push("任务：" + pubState.task);
      if (extras.length) body.text = ((body.text || "") + "\n" + extras.join(" ")).trim();
      body.city = $("nxPubCity").value.trim();
      body.topic = $("nxPubTopic").value.trim().replace(/^#/, "");
      body.visibility = $("nxPubVisibility").value;
      body.commentPerm = $("nxPubCommentPerm").value;
      body.daily = $("nxPubDaily").checked || !!pubOpts.textDaily;
      var sched = $("nxPubSchedule").value;
      if (sched) body.scheduledAt = new Date(sched).getTime();
      body.music = window.NX414 ? window.NX414.getSelectedMusic() : null;
      setPubProgress(88, "发布中 · 正在提交");
      var r = await A.api("/api/posts", "POST", body);
      try { localStorage.removeItem("nexcn.pubDraft"); } catch (e) {}
      var st = r.post && r.post.status;
      if (st === "pending") setPubProgress(100, "审核中 · 作品已提交官方审核，通过后通知你");
      else if (st === "scheduled") setPubProgress(100, "发布成功 · 已定时，到点自动发布");
      else setPubProgress(100, "发布成功 · 作品已上线");
      go.textContent = st === "pending" ? "审核中" : "发布成功";
      toast(r.msg || "已发布");
      if (A.loadFeed) A.loadFeed();
      if (A.loadProfile) A.loadProfile();
      await new Promise(function (res) { setTimeout(res, 1400); });
      pubEl.hidden = true; document.body.classList.remove("nx-publish-open");
      closeCamera();
    } catch (e) {
      setPubProgress(0, "发布失败：" + e.message);
    }
    go.disabled = false; go.classList.remove("publishing");
    go.textContent = "发作品";
  }
  function publishFiles(files) {
    var A = app();
    if (!A.getMe || !A.getMe()) { toast("请先登录再发布"); return; }
    openPublishPreview(files || [], {});
  }

  /* ---- 相册页：所有照片/往日回忆/搜索/分类/三列多选 ---- */
  var albumEl = null, albumFilter = "all", albumPicked = {};
  function openAlbum() {
    if (!albumEl) {
      albumEl = document.createElement("div");
      albumEl.id = "nxAlbum"; albumEl.className = "nx-album";
      albumEl.innerHTML =
        "<div class='nx-album-head'>" +
        "<button type='button' id='nxAlbumBack' aria-label='返回'>‹</button>" +
        "<div class='nx-album-title'><b>所有照片</b><span>往日回忆</span></div>" +
        "<button type='button' id='nxAlbumPick'>从系统相册选</button></div>" +
        "<div class='nx-album-search'><input id='nxAlbumSearch' type='search' placeholder='搜索照片/视频'></div>" +
        "<div class='nx-album-tabs'>" +
        [["all", "全部"], ["video", "视频"], ["image", "图片"], ["gif", "动图"], ["portrait", "人像"]]
          .map(function (x) {
            return "<button type='button' data-album-filter='" + x[0] + "'" +
              (x[0] === "all" ? " class='active'" : "") + ">" + x[1] + "</button>";
          }).join("") + "</div>" +
        "<div class='nx-album-grid' id='nxAlbumGrid'></div>" +
        "<div class='nx-album-foot'><span id='nxAlbumCount'>未选择</span>" +
        "<button type='button' id='nxAlbumNext' disabled>下一步</button></div>" +
        "<input type='file' id='nxAlbumFile' accept='image/*,video/*' multiple hidden>";
      document.body.appendChild(albumEl);
      $("nxAlbumBack").onclick = closeAlbum;
      $("nxAlbumPick").onclick = function () { $("nxAlbumFile").click(); };
      $("nxAlbumFile").addEventListener("change", function () {
        var files = Array.prototype.slice.call(this.files || []);
        this.value = "";
        files.forEach(function (f) {
          albumFiles.push({ file: f, url: URL.createObjectURL(f),
            kind: /^video\//.test(f.type || "") ? "video" :
              (f.type === "image/gif" ? "gif" : "image") });
        });
        renderAlbum();
      });
      Array.prototype.forEach.call(albumEl.querySelectorAll("[data-album-filter]"), function (b) {
        b.onclick = function () {
          albumFilter = b.dataset.albumFilter;
          Array.prototype.forEach.call(albumEl.querySelectorAll("[data-album-filter]"), function (x) {
            x.classList.toggle("active", x === b); });
          renderAlbum();
        };
      });
      $("nxAlbumSearch").addEventListener("input", renderAlbum);
      $("nxAlbumNext").onclick = function () {
        var picked = Object.keys(albumPicked).map(function (i) { return albumFiles[Number(i)].file; });
        if (picked.length) publishFiles(picked);
      };
    }
    albumEl.hidden = false;
    document.body.classList.add("nx-album-open");
    renderAlbum();
    if (!albumFiles.length) setTimeout(function () { $("nxAlbumFile").click(); }, 250);
  }
  function closeAlbum() {
    if (albumEl) albumEl.hidden = true;
    document.body.classList.remove("nx-album-open");
  }
  function renderAlbum() {
    var grid = $("nxAlbumGrid"); if (!grid) return;
    var q = ($("nxAlbumSearch").value || "").trim();
    var items = albumFiles.map(function (x, i) { return { x: x, i: i }; }).filter(function (it) {
      if (albumFilter === "video" && it.x.kind !== "video") return false;
      if (albumFilter === "image" && it.x.kind === "video") return false;
      if (albumFilter === "gif" && it.x.kind !== "gif") return false;
      if (albumFilter === "portrait" && it.x.kind === "video") return false;
      if (q && it.x.file.name.indexOf(q) < 0) return false;
      return true;
    });
    grid.innerHTML = items.length ? items.map(function (it) {
      var on = !!albumPicked[it.i];
      return "<button type='button' class='nx-album-cell" + (on ? " on" : "") +
        "' data-album-cell='" + it.i + "'>" +
        (it.x.kind === "video"
          ? "<video muted playsinline preload='metadata' src='" + it.x.url + "'></video><span class='nx-album-vtag'>▶ 视频</span>"
          : "<img src='" + it.x.url + "' alt='相册照片'>") +
        "<span class='nx-album-check'>" + (on ? "✓" : "") + "</span></button>";
    }).join("") :
      "<p class='nx-album-empty'>还没有选照片。点右上「从系统相册选」，可多选图片和视频。</p>";
    Array.prototype.forEach.call(grid.querySelectorAll("[data-album-cell]"), function (b) {
      b.onclick = function () {
        var i = b.dataset.albumCell;
        if (albumPicked[i]) delete albumPicked[i]; else albumPicked[i] = 1;
        renderAlbum();
      };
    });
    var n = Object.keys(albumPicked).length;
    $("nxAlbumCount").textContent = n ? "已选 " + n + " 项" : "未选择";
    $("nxAlbumNext").disabled = !n;
    $("nxAlbumNext").textContent = n ? "下一步（" + n + "）" : "下一步";
  }

  /* ================= 主页：上滑封面缩小 + 下拉刷新（三个点+松手刷新） ================= */
  function bindCoverShrink() {
    var onScroll = function () {
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      document.body.classList.toggle("nx-cover-shrunk", y > 60);
      var pg = $("userProfilePage");
      if (pg && !pg.hidden) pg.classList.toggle("nx-cover-shrunk", pg.scrollTop > 60);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
  }
  var pullEl = null, pullStartY = null, pullDist = 0, pullBusy = false;
  function pullIndicator() {
    if (!pullEl) {
      pullEl = document.createElement("div");
      pullEl.id = "nxPull"; pullEl.className = "nx-pull";
      pullEl.innerHTML = "<span class='nx-pull-dots'><i></i><i></i><i></i></span>" +
        "<span class='nx-pull-text'>下拉刷新</span>";
      document.body.appendChild(pullEl);
    }
    return pullEl;
  }
  function pullTarget() {
    var pg = $("userProfilePage");
    if (pg && !pg.hidden) return { el: pg, top: pg.scrollTop, kind: "user" };
    var me = $("page-me");
    if (me && !me.hidden) return { el: null, top: window.scrollY || 0, kind: "me" };
    return null;
  }
  function bindPullRefresh() {
    document.addEventListener("touchstart", function (e) {
      var t = pullTarget();
      pullStartY = (t && t.top <= 0 && !pullBusy) ? e.touches[0].clientY : null;
      pullDist = 0;
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (pullStartY == null) return;
      pullDist = e.touches[0].clientY - pullStartY;
      if (pullDist <= 0) { pullIndicator().classList.remove("show"); return; }
      var ind = pullIndicator();
      ind.classList.add("show");
      ind.style.transform = "translate(-50%," + Math.min(pullDist * 0.55, 86) + "px)";
      ind.querySelector(".nx-pull-text").textContent =
        pullDist > 72 ? "松手刷新" : "下拉刷新";
      ind.classList.toggle("ready", pullDist > 72);
    }, { passive: true });
    document.addEventListener("touchend", function () {
      var ind = pullIndicator();
      var t = pullTarget();
      if (pullStartY != null && pullDist > 72 && t && !pullBusy) {
        pullBusy = true;
        ind.classList.add("show", "refreshing");
        ind.style.transform = "translate(-50%,54px)";
        ind.querySelector(".nx-pull-text").textContent = "正在刷新…";
        if (t.kind === "user" && app().refreshUserProfile) app().refreshUserProfile();
        else if (app().refreshProfile) app().refreshProfile();
        setTimeout(function () {
          pullBusy = false;
          ind.classList.remove("show", "refreshing", "ready");
          ind.style.transform = "translate(-50%,-60px)";
          toast("主页已刷新");
        }, 950);
      } else {
        ind.classList.remove("show", "ready");
        ind.style.transform = "translate(-50%,-60px)";
      }
      pullStartY = null; pullDist = 0;
    }, { passive: true });
  }

  /* ================= 入口接管：精选 / 发布(相机) ================= */
  document.addEventListener("click", function (e) {
    var feat = e.target.closest && e.target.closest('[data-nx="featured"]');
    if (feat) {
      e.preventDefault(); e.stopPropagation();
      Array.prototype.forEach.call(document.querySelectorAll("#nxTopbar [data-nx]"), function (b) {
        b.classList.toggle("active", b === feat); });
      document.body.classList.remove("nx-immersive");
      openFeatured();
      return;
    }
    var pub = e.target.closest && e.target.closest(".nx-publish");
    if (pub) {
      e.preventDefault(); e.stopPropagation();
      openCamera();
      return;
    }
    var tab = e.target.closest && e.target.closest("#tabs [data-tab]");
    if (tab && tab.dataset.tab !== "chat") closeChat();
    if (tab) { closeFeatured(); window.scrollTo(0, 0); }
  }, true);

  bindCoverShrink();
  bindPullRefresh();
  window.NX411 = { renderCaptcha: renderCaptcha, captchaAnswer: captchaAnswer, captchaTouched: captchaTouched,
    onChatOpen: onChatOpen, closeChat: closeChat, openFeatured: openFeatured,
    closeFeatured: closeFeatured, openCamera: openCamera, closeCamera: closeCamera,
    openAlbum: openAlbum, sendDmFiles: sendDmFiles, publishFiles: publishFiles,
    openPublishPreview: openPublishPreview, openTextPublish: openTextPublish };
})();
