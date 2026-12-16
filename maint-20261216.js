// 奈索拉凌晨静默维护补丁 2026-12-16（资源 4.18.3，不升版本，重启生效）
// 只做残留清理：离线图册元素、朋友页已看完胶囊/计数/收藏星残留。
// 官方作品不动：带官方标记的推荐条不删（图册烧录字除外由源头过滤）。
(function () {
  "use strict";
  if (window.__NX_MAINT_20261216) return;
  window.__NX_MAINT_20261216 = 1;
  function dec(v) { try { return decodeURIComponent(v || ""); } catch (e) { return v || ""; } }
  function isAtlas(v) {
    v = dec(String(v || ""));
    return v.indexOf("离线图册") >= 0 || /assets\/pack\//.test(v);
  }
  function purge() {
    document.querySelectorAll(".videoslide[data-vslide],.nx-friend-slide").forEach(function (s) {
      var bad = false;
      s.querySelectorAll("video,img").forEach(function (m) {
        if (isAtlas(m.getAttribute("src")) || isAtlas(m.getAttribute("poster"))) bad = true;
      });
      if (bad) s.remove();
    });
    document.querySelectorAll(".nx-friend-seen").forEach(function (e) { e.remove(); });
    document.querySelectorAll(".nx-friend-rail small,.nx-friend-rail [data-fr='collect']")
      .forEach(function (e) { e.remove(); });
    document.querySelectorAll(".nx414-friend-plus").forEach(function (e) { e.remove(); });
  }
  purge();
  setInterval(purge, 900);
  window.NX_MAINT_20261216 = { purge: purge, isAtlas: isAtlas };
})();
// 2026-12-16 视频不满屏补丁(随维护资源下发):左右白边+上下黑边
(function(){
  if(window.__NX_MAINT_FULLSCREEN)return;window.__NX_MAINT_FULLSCREEN=1;
  var st=document.createElement("style");st.id="nx-maint-fullscreen";
  st.textContent="body.nx-feed{background:#000!important}"+
   "body.nx-feed main{max-width:none!important;margin:0!important;padding:0!important}"+
   "body.nx-feed .videofeed{width:100vw!important;height:100dvh!important;margin:0!important;padding:0!important;border-radius:0!important;background:#000!important}"+
   "body.nx-feed .videoslide{width:100vw!important;height:100dvh!important;margin:0!important;padding:0!important;background:#000!important}"+
   ".videoslide:not(.nx-image-slide) video{object-fit:cover!important;background:#000!important}"+
   ".videoslide:not(.nx-image-slide) .nx-blur-fill{display:none!important}";
  document.head.appendChild(st);
  function fix(){document.querySelectorAll(".videoslide.nx-fit-contain").forEach(function(s){
    s.classList.remove("nx-fit-contain");s.classList.add("nx-fit-cover");});}
  fix();setInterval(fix,900);
})();
