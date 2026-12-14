/* 奈索拉内容分级 / 年龄门 UI（2026-12-15 维护夜）
   manifest 字段：contentRating="18+"、warningZh="不适宜未成年人观看"（或 ageGate:true）。
   封面模糊 + ⚠️ 警告角标；未验证用户点开先走自拍验证流程 UI；未通过自动划走下一条；
   极限运动类（extremeSport:true / tags 含极限运动）官方提示条。
   只做前端流程与状态（localStorage ageVerified18）。
   ⚠️ 年龄判断接口待接服务器：真实人脸/年龄识别尚未实现，本文件不宣称已实现；
      服务器判定通过后由服务端回调 setVerified(true) 写入状态。
      可注入 window.NexoraAgeGate.verifyOnServer = function(selfieBlob){return Promise<{ok:boolean,reason?:string}>} */
(function () {
  'use strict';
  var KEY = 'ageVerified18';
  var I18N = {
    zh: {
      warn: '不适宜未成年人观看', blurTip: '内容已模糊处理', tapVerify: '完成年龄验证后观看',
      title: '年龄验证', sub: '该内容标注为 18+，需要先确认你已年满 18 岁。',
      selfieTitle: '自拍验证', selfieText: '请拍摄一张正脸自拍，由奈索拉助手判断年龄。照片仅用于本次年龄判断，暂存后自动删除，不用于其他用途，也不会公开展示。',
      take: '拍摄自拍', retake: '重新拍摄', choose: '从相册选择',
      risk: '我已年满 18 岁，并理解该内容可能包含不适宜未成年人的画面，自愿继续观看。',
      submit: '提交验证', skip: '不验证，划走下一条', pending: '正在由助手判断年龄…',
      fail: '未能确认你已年满 18 岁，已为你划走该内容。', noServer: '年龄判断服务即将开通，本次未能完成验证，已为你划走该内容。',
      needSelfie: '请先拍摄自拍', needRisk: '请先勾选满 18 岁风险确认',
      extreme: '官方提示：极限运动存在危险，请勿模仿；如需尝试，请在专业指导与防护下进行。'
    },
    en: {
      warn: 'Not suitable for minors', blurTip: 'Content blurred', tapVerify: 'Verify your age to watch',
      title: 'Age verification', sub: 'This content is rated 18+. Please confirm you are 18 or older.',
      selfieTitle: 'Selfie verification', selfieText: 'Take a front-facing selfie so the Nexora assistant can estimate your age. The photo is used only for this check, stored temporarily and then deleted. It is never shown publicly or used for anything else.',
      take: 'Take selfie', retake: 'Retake', choose: 'Choose from album',
      risk: 'I am 18 or older and understand this content may not be suitable for minors. I choose to continue.',
      submit: 'Submit verification', skip: 'Skip to next video', pending: 'The assistant is checking your age…',
      fail: 'We could not confirm you are 18+. Skipping this content.', noServer: 'Age verification is coming soon. Skipping this content for now.',
      needSelfie: 'Please take a selfie first', needRisk: 'Please confirm you are 18 or older',
      extreme: 'Official notice: extreme sports are dangerous. Do not imitate; only attempt with professional guidance and protection.'
    }
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function t(lang) { return I18N[lang === 'en' ? 'en' : 'zh']; }
  function isVerified() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function setVerified(v) { try { v ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch (e) {} }
  function isGated(item) {
    return !!(item && (item.ageGate === true || item.contentRating === '18+' || item.rating === '18+'));
  }
  function isExtreme(item) {
    if (!item) return false;
    if (item.extremeSport === true) return true;
    var tags = (item.tags || []).join(' ') + ' ' + (item.category || '');
    return /极限运动|extreme sport/i.test(tags);
  }
  var CSS = ''
    + '.nxag-wrap{position:relative;overflow:hidden}'
    + '.nxag-blur{filter:blur(26px) brightness(.75);transform:scale(1.15)}'
    + '.nxag-badge{position:absolute;top:12px;left:12px;z-index:6;display:flex;align-items:center;gap:6px;background:rgba(180,20,20,.92);color:#fff;'
    + 'font-size:12.5px;font-weight:800;border-radius:999px;padding:6px 12px;box-shadow:0 4px 14px rgba(0,0,0,.4);font-family:system-ui,-apple-system,"PingFang SC",sans-serif}'
    + '.nxag-cover{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;text-align:center;'
    + 'background:rgba(12,10,24,.34);cursor:pointer;font-family:system-ui,-apple-system,"PingFang SC",sans-serif;padding:20px}'
    + '.nxag-cover .big{font-size:44px}.nxag-cover .w{font-size:18px;font-weight:900;text-shadow:0 2px 10px rgba(0,0,0,.6)}'
    + '.nxag-cover .s{font-size:13px;opacity:.92}.nxag-cover button{border:0;border-radius:999px;padding:11px 24px;font-size:15px;font-weight:800;color:#3a2400;'
    + 'background:linear-gradient(180deg,#ffd54d,#ffb300);cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35)}'
    + '.nxag-extreme{position:absolute;left:0;right:0;bottom:0;z-index:6;background:rgba(20,16,8,.82);color:#ffd54d;font-size:12.5px;line-height:1.55;'
    + 'padding:9px 14px calc(env(safe-area-inset-bottom,0px) + 9px);font-family:system-ui,-apple-system,"PingFang SC",sans-serif}'
    + '.nxag{position:fixed;inset:0;z-index:10080;display:flex;align-items:flex-end;justify-content:center;background:rgba(16,12,34,.62);font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}'
    + '.nxag-card{background:#fff;color:#221f2e;width:100%;max-height:94vh;overflow-y:auto;border-radius:26px 26px 0 0;padding:24px 22px calc(env(safe-area-inset-bottom,0px) + 24px)}'
    + '.nxag-card h2{margin:0 0 6px;font-size:21px}.nxag-card .sub{margin:0;font-size:13.5px;line-height:1.7;color:#6a6579}'
    + '.nxag-selfie{margin-top:16px;border:1.5px dashed #c9c2e0;border-radius:18px;padding:18px;text-align:center;background:#faf8ff}'
    + '.nxag-selfie img{width:132px;height:132px;object-fit:cover;border-radius:50%;border:3px solid #ffb300;display:none;margin:0 auto 10px}'
    + '.nxag-selfie .ph{width:132px;height:132px;border-radius:50%;background:linear-gradient(135deg,#e6e0ff,#ffe3c2);display:flex;align-items:center;justify-content:center;font-size:52px;margin:0 auto 10px}'
    + '.nxag-selfie .tt{font-size:15px;font-weight:800}.nxag-selfie p{margin:7px 0 13px;font-size:12.5px;line-height:1.7;color:#6a6579;text-align:left}'
    + '.nxag-btns{display:flex;gap:10px}.nxag-btns label,.nxag-btns button{flex:1;border-radius:13px;padding:12px;font-size:14.5px;font-weight:800;cursor:pointer;text-align:center}'
    + '.nxag-primary{border:0;color:#fff;background:linear-gradient(135deg,#ff8a3d,#ff5f6d)}'
    + '.nxag-ghost{border:1.5px solid #ddd6f2;background:#fff;color:#4a4364}'
    + '.nxag-risk{display:flex;gap:10px;align-items:flex-start;margin-top:16px;font-size:13.5px;line-height:1.65;color:#3c3752;cursor:pointer}'
    + '.nxag-risk input{width:20px;height:20px;flex:none;margin-top:1px;accent-color:#ff7e3d}'
    + '.nxag-msg{min-height:20px;margin-top:10px;font-size:13px;color:#d93a2b;text-align:center}'
    + '.nxag-submit{width:100%;margin-top:8px;border:0;border-radius:14px;padding:15px;font-size:16px;font-weight:900;color:#173a05;background:linear-gradient(180deg,#b8f06a,#69c81e);cursor:pointer}'
    + '.nxag-skip{width:100%;margin-top:8px;border:0;background:transparent;color:#8a8698;font-size:14.5px;padding:10px;cursor:pointer}';
  function injectCSS() {
    if (document.getElementById('nxag-css')) return;
    var s = document.createElement('style'); s.id = 'nxag-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  /* 给视频卡片/封面容器加模糊+角标（未验证时）；极限运动提示条独立添加 */
  function decorate(container, item, opts) {
    if (!container) return container;
    opts = opts || {}; injectCSS();
    container.classList.add('nxag-wrap');
    if (isExtreme(item) && !container.querySelector('.nxag-extreme')) {
      var bar = document.createElement('div'); bar.className = 'nxag-extreme';
      bar.textContent = '⚠️ ' + t(opts.lang).extreme; container.appendChild(bar);
    }
    if (!isGated(item) || isVerified()) return container;
    var media = container.querySelectorAll('video,img');
    if (media.length) media.forEach(function (m) { m.classList.add('nxag-blur'); });
    else Array.prototype.forEach.call(container.children, function (c) {
      if (!c.classList.contains('nxag-extreme')) c.classList.add('nxag-blur');
    });
    if (!container.querySelector('.nxag-badge')) {
      var badge = document.createElement('div'); badge.className = 'nxag-badge';
      badge.textContent = '⚠️ 18+ · ' + (item.warningZh || t(opts.lang).warn);
      container.appendChild(badge);
    }
    if (!container.querySelector('.nxag-cover')) {
      var cover = document.createElement('div'); cover.className = 'nxag-cover';
      cover.innerHTML = '<div class="big">⚠️</div><div class="w">' + esc(item.warningZh || t(opts.lang).warn) + '</div>'
        + '<div class="s">' + esc(t(opts.lang).blurTip) + '</div><button type="button">' + esc(t(opts.lang).tapVerify) + '</button>';
      cover.addEventListener('click', function (e) {
        e.stopPropagation();
        guard(item, { lang: opts.lang, onPass: function () { undecorate(container); if (opts.onPass) opts.onPass(); }, onSkip: opts.onSkip });
      });
      container.appendChild(cover);
    }
    return container;
  }
  function undecorate(container) {
    container.querySelectorAll('.nxag-cover,.nxag-badge').forEach(function (e) { e.remove(); });
    container.querySelectorAll('.nxag-blur').forEach(function (e) { e.classList.remove('nxag-blur'); });
  }
  /* 点开 18+ 内容的守卫：已验证直接放行；未验证走自拍流程；未通过 onSkip（划走下一条） */
  function guard(item, opts) {
    opts = opts || {};
    if (!isGated(item) || isVerified()) { if (opts.onPass) opts.onPass(); return true; }
    showVerify(opts);
    return false;
  }
  function showVerify(opts) {
    opts = opts || {}; injectCSS();
    var L = t(opts.lang);
    var old = document.getElementById('nxagRoot'); if (old) old.remove();
    var root = document.createElement('div'); root.className = 'nxag'; root.id = 'nxagRoot';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', L.title);
    root.innerHTML = '<div class="nxag-card"><h2>⚠️ ' + esc(L.title) + '</h2><p class="sub">' + esc(L.sub) + '</p>'
      + '<div class="nxag-selfie"><div class="ph">🤳</div><img alt=""><div class="tt">' + esc(L.selfieTitle) + '</div>'
      + '<p>' + esc(L.selfieText) + '</p><div class="nxag-btns">'
      + '<label class="nxag-primary">' + esc(L.take) + '<input type="file" accept="image/*" capture="user" hidden></label>'
      + '<label class="nxag-ghost">' + esc(L.choose) + '<input type="file" accept="image/*" hidden></label></div></div>'
      + '<label class="nxag-risk"><input type="checkbox" data-risk><span>' + esc(L.risk) + '</span></label>'
      + '<div class="nxag-msg" data-msg></div>'
      + '<button type="button" class="nxag-submit">' + esc(L.submit) + '</button>'
      + '<button type="button" class="nxag-skip">' + esc(L.skip) + '</button></div>';
    document.body.appendChild(root);
    var selfieFile = null, msg = root.querySelector('[data-msg]');
    root.querySelectorAll('input[type=file]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        selfieFile = inp.files && inp.files[0];
        if (!selfieFile) return;
        var img = root.querySelector('img'), ph = root.querySelector('.ph');
        img.src = URL.createObjectURL(selfieFile); img.style.display = 'block'; ph.style.display = 'none';
        msg.textContent = '';
      });
    });
    function skip(reason) {
      root.remove();
      if (typeof opts.onSkip === 'function') opts.onSkip(reason);
      else document.dispatchEvent(new CustomEvent('nexora:agegate-skip', { detail: { reason: reason } }));
    }
    root.querySelector('.nxag-skip').onclick = function () { skip('declined'); };
    root.querySelector('.nxag-submit').onclick = function () {
      if (!selfieFile) { msg.textContent = L.needSelfie; return; }
      if (!root.querySelector('[data-risk]').checked) { msg.textContent = L.needRisk; return; }
      msg.style.color = '#6a6579'; msg.textContent = L.pending;
      var verify = window.NexoraAgeGate.verifyOnServer;
      if (typeof verify !== 'function') {
        /* 年龄判断接口待接服务器：无服务器判定绝不本地放行，提示后自动划走 */
        setTimeout(function () { msg.style.color = '#d93a2b'; msg.textContent = L.noServer; setTimeout(function () { skip('no-server'); }, 1400); }, 700);
        return;
      }
      Promise.resolve(verify(selfieFile)).then(function (r) {
        if (r && r.ok) { setVerified(true); root.remove(); if (opts.onPass) opts.onPass(); }
        else { msg.style.color = '#d93a2b'; msg.textContent = (r && r.reason) || L.fail; setTimeout(function () { skip('failed'); }, 1400); }
      }).catch(function () { msg.style.color = '#d93a2b'; msg.textContent = L.fail; setTimeout(function () { skip('error'); }, 1400); });
    };
    return root;
  }
  window.NexoraAgeGate = {
    isGated: isGated, isExtreme: isExtreme, isVerified: isVerified, setVerified: setVerified,
    decorate: decorate, undecorate: undecorate, guard: guard, showVerify: showVerify,
    verifyOnServer: null /* 待接服务器年龄判断接口 */
  };
})();
