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
// 2026-12-16 录屏四修(随维护资源4.18.5):黑屏死链回退远程/封面垫底去巨型播放键/弹幕去重/提示上移
(function(){
  if(window.__NX_MAINT_PLAYFIX)return;window.__NX_MAINT_PLAYFIX=1;
  var st=document.createElement("style");st.id="nx-maint-playfix";
  st.textContent=
   "#nxToast{bottom:auto!important;top:calc(env(safe-area-inset-top,0px) + 58px)!important;max-width:72vw!important;font-size:13px!important;padding:8px 14px!important;z-index:9999!important}"+
   ".nx-play-badge{width:64px!important;height:64px!important;min-width:64px!important;min-height:64px!important;max-width:64px!important;max-height:64px!important;border-radius:50%!important;background:rgba(0,0,0,.45)!important;left:50%!important;top:50%!important;transform:translate(-50%,-50%)!important}"+
   ".nx-play-badge svg{width:26px!important;height:26px!important}"+
   ".videoslide .nx-poster{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover!important;z-index:0!important}"+
   ".videoslide:not(.nx-image-slide) video{z-index:1!important;background:#000!important}";
  document.head.appendChild(st);
  var MIRR=["https://gh-proxy.org/","https://gh-proxy.com/","https://ghfast.top/",""];
  function postMap(){var m={};try{var db=JSON.parse(localStorage.getItem("nexcn.localdb")||"null");
    ((db&&db.posts)||[]).forEach(function(p){if(p&&p.id)m[p.id]=p;});}catch(e){}return m;}
  function isLocal(u){return /^(file:|content:|blob:)/.test(String(u||""));}
  function coverFor(remote){var mm=String(remote||"").match(/\/media-v\d+\/(.+)\.mp4(?:\?.*)?$/);
    return mm?"https://gh-proxy.org/https://github.com/panpan88565-crypto/nexora-china-app/releases/download/covers-v1/"+mm[1]+".jpg":"";}
  function fallback(slide,v,remote){
    if(!remote||v.dataset.nxSrc===remote&&!isLocal(v.getAttribute("src")))return false;
    v.dataset.nxSrc=remote;v.dataset.nxSrcIdx="0";
    v.muted=true;v.preload="auto";v.src=MIRR[0]+remote;
    try{v.load();}catch(e){}
    if(slide.dataset.nxActive==="1"){var p=v.play();if(p&&p.catch)p.catch(function(){});}
    return true;}
  function clearStaleLocal(id){try{var db=JSON.parse(localStorage.getItem("nexcn.localdb")||"null");
    if(!db||!db.posts)return;var ch=false;
    db.posts.forEach(function(p){if(p.id===id&&p.localVideoUrl){delete p.localVideoUrl;ch=true;}});
    if(ch)localStorage.setItem("nexcn.localdb",JSON.stringify(db));}catch(e){}}
  document.addEventListener("error",function(e){var v=e.target;
    if(!v||v.tagName!=="VIDEO"||!v.closest||!v.closest("#videoFeed"))return;
    var slide=v.closest(".videoslide");if(!slide)return;
    var post=postMap()[slide.getAttribute("data-vslide")];
    var remote=post&&post.videoUrl;
    if(remote&&isLocal(v.getAttribute("src")||v.dataset.nxSrc)){
      clearStaleLocal(post.id);fallback(slide,v,remote);}},true);
  function scan(){
    var map=postMap();
    document.querySelectorAll("#videoFeed .videoslide").forEach(function(slide){
      var v=slide.querySelector("video");if(!v)return;
      var post=map[slide.getAttribute("data-vslide")];
      var remote=post&&post.videoUrl;
      if(remote&&/^https:\/\/github\.com\//.test(remote)){
        var cover=coverFor(remote);
        if(cover&&!slide.querySelector("img.nx-poster")){
          var img=document.createElement("img");img.className="nx-slide-img nx-poster";
          img.alt="";img.loading="lazy";img.src=cover;
          img.onerror=function(){img.remove();};
          slide.insertBefore(img,slide.firstChild);
          if(!v.getAttribute("poster")||/data:image\/gif/.test(v.getAttribute("poster")))
            v.setAttribute("poster",cover);}
        var cur=v.getAttribute("src")||"",want=v.dataset.nxSrc||"";
        if(isLocal(cur)||isLocal(want)||(v.error&&isLocal(cur))){
          clearStaleLocal(post.id);fallback(slide,v,remote);}
        else if(slide.dataset.nxActive==="1"&&v.readyState===0&&v.networkState===3){
          fallback(slide,v,remote);}}
      /* 弹幕去重:同屏同文案只留一条,防刷屏重叠 */
      var layer=slide.querySelector(".nx-danmaku-layer");
      if(layer){var seen={};
        Array.prototype.slice.call(layer.children).forEach(function(el){
          var t=el.textContent;if(seen[t])el.remove();else seen[t]=1;});}
    });}
  scan();setInterval(scan,700);
})();
