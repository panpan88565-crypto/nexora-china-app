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
// 2026-12-16 三录屏修复(资源4.18.6):体育占位卡/弹幕压顶栏重叠/经验页臃肿
(function(){
  if(window.__NX_MAINT_BUG3)return;window.__NX_MAINT_BUG3=1;
  var st=document.createElement("style");st.id="nx-maint-bug3";
  st.textContent=
   ".videoslide .nx-danmaku-layer{top:calc(env(safe-area-inset-top,0px) + 98px)!important;height:102px!important;overflow:hidden!important;left:0!important;right:0!important}"+
   ".videoslide:not([data-nx-active='1']) .nx-danmaku-layer{display:none!important}"+
   ".nx-danmaku-item{font-size:15px!important;line-height:20px!important}"+
   ".nx-exp-head{padding:calc(env(safe-area-inset-top,0px) + 10px) 16px 9px!important;font-size:16px!important;gap:16px!important}"+
   ".nx-exp-ai{margin-top:10px!important;padding:12px 14px!important;border-radius:14px!important}"+
   ".nx-exp-ai h2{font-size:18px!important}"+
   ".nx-exp-ai a{padding:9px 0!important;font-size:15px!important;line-height:1.45!important}"+
   ".nx-exp-ai a.nx-exp-unavail{opacity:.55;font-size:13px!important;padding:6px 0!important}"+
   ".nx-exp-cats{padding:12px 2px 10px!important}"+
   ".nx-exp-cats button{padding:7px 14px!important;font-size:14px!important}"+
   ".nx-exp-card{padding:14px!important}.nx-exp-card h3{font-size:17px!important}";
  document.head.appendChild(st);
  var SEED={"sports-welcome":1,"sports-matchday":1,"sports-fans":1};
  function cleanDb(){try{var db=JSON.parse(localStorage.getItem("nexcn.localdb")||"null");
    if(!db||!db.posts)return;var n=db.posts.length;
    db.posts=db.posts.filter(function(p){return !SEED[p.id];});
    if(db.posts.length!==n)localStorage.setItem("nexcn.localdb",JSON.stringify(db));}catch(e){}}
  function scan(){
    cleanDb();
    document.querySelectorAll(".videoslide").forEach(function(s){
      if(SEED[s.getAttribute("data-vslide")])s.remove();});
    document.querySelectorAll(".nx-exp-ai a").forEach(function(a){
      if(a.textContent.indexOf("暂不可用")>=0)a.classList.add("nx-exp-unavail");});
    /* 同车道物理重叠兜底:后入场者与同轨前者矩形相交则移除后者 */
    document.querySelectorAll(".videoslide[data-nx-active='1'] .nx-danmaku-layer").forEach(function(layer){
      var byLane={};
      Array.prototype.slice.call(layer.children).forEach(function(el){
        var lane=el.dataset.lane||"0",r=el.getBoundingClientRect(),prev=byLane[lane];
        if(prev&&r.left<prev.right&&r.right>prev.left)el.remove();
        else byLane[lane]=r;});});
  }
  scan();setInterval(scan,800);
})();
// 2026-12-16 新闻两源兜底+体育混排(资源4.18.6):人民/新华官方RSS过期或失效时走公开聚合RSS补标题链接;体育卡同屏只留一张
(function(){
  if(window.__NX_MAINT_NEWSFIX)return;window.__NX_MAINT_NEWSFIX=1;
  var FALLBACK={"人民日报":"https://plink.anyfeeder.com/people","新华社":"https://plink.anyfeeder.com/newscn/whxw"};
  function fill(){
    document.querySelectorAll(".nx-exp-ai a").forEach(function(a){
      if(a.textContent.indexOf("暂不可用")<0||a.dataset.nxFill)return;
      var src=(a.querySelector(".nx-exp-src")||{}).textContent||"";
      var url=FALLBACK[src.trim()];if(!url)return;a.dataset.nxFill="1";
      fetch(url).then(function(r){return r.text();}).then(function(xml){
        var doc=new DOMParser().parseFromString(xml,"text/xml");
        var item=doc.querySelector("item");if(!item)return;
        var g=function(t){var e=item.getElementsByTagName(t)[0];return e?e.textContent.trim():"";};
        var title=g("title"),link=g("link"),at=new Date(g("pubDate")).getTime();
        if(!title||!link||!(Date.now()-at<48*3600e3))return;
        a.href=link;a.target="_blank";a.rel="noopener";a.classList.remove("nx-exp-unavail");
        a.innerHTML="<span><b class='nx-exp-src'>"+src+"</b> "+title.replace(/</g,"&lt;")+"</span>";
      }).catch(function(){});});
    /* 体育混排:同标题/连续体育图文只留第一张,其余移除让视频轮播进来 */
    var seen={},prevSports=false;
    document.querySelectorAll("#videoFeed .videoslide").forEach(function(s){
      var t=s.textContent||"",isSports=t.indexOf("@奈索拉体育")>=0;
      var title=(t.match(/比赛日图文速递|奈索拉体育开播|球迷讨论时间/)||[])[0]||"";
      if(isSports&&(prevSports||(title&&seen[title]))){s.remove();return;}
      if(title)seen[title]=1;prevSports=isSports;});
  }
  fill();setInterval(fill,1200);
})();

// 2026-12-16 经验页板块跳转修复(资源4.18.7):顶栏纯文字无路由+底栏不关页,全板块可跳
(function(){
 if(window.__NX_MAINT_EXPBNAV)return;window.__NX_MAINT_EXPBNAV=1;
 var BOARDS=[["menu","☰"],["groupbuy","团购"],["live","直播"],["following","关注"],["mall","商城"],["featured","精选"],["experience","经验"],["recommend","推荐"],["local","同城"],["hot","热点"],["search","⌕"]];
 var st=document.createElement("style");st.textContent=".nx-exp-head button{background:none!important;border:0!important;color:rgba(255,255,255,.78)!important;font:inherit!important;padding:4px 2px!important;flex:none!important}.nx-exp-head button.on{color:#fff!important;font-weight:700!important;border-bottom:3px solid #fff!important}";
 document.head.appendChild(st);
 function closeExp(){var p=document.getElementById("nxExperienceNews");if(p)p.hidden=true;document.body.classList.remove("nx-exp-open");}
 function go(k){
  if(k==="experience"){var p=document.getElementById("nxExperienceNews");if(p)p.scrollTop=0;return;}
  closeExp();if(k==="hot")k="search";
  if(k==="local"){var f=document.querySelector('#tabs [data-tab="feed"]');if(f)f.click();
   if(window.NEXORA_APP&&window.NEXORA_APP.setChannel)window.NEXORA_APP.setChannel("local");return;}
  var t=document.querySelector('#nxTopbar [data-nx="'+k+'"]');if(t)t.click();}
 function upgrade(){
  document.querySelectorAll("#nxExperienceNews .nx-exp-head").forEach(function(h){
   if(h.dataset.nxBnav)return;h.dataset.nxBnav="1";
   h.innerHTML=BOARDS.map(function(x){return "<button type='button' data-exp-nav='"+x[0]+"' class='"+(x[0]==="experience"?"on":"")+"'>"+x[1]+"</button>";}).join("");});}
 document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("#nxExperienceNews [data-exp-nav]");
  if(b){e.preventDefault();e.stopPropagation();go(b.dataset.expNav);return;}
  if(e.target.closest&&e.target.closest("#tabs [data-tab],#tabs .nx-publish"))closeExp();
 },true);
 upgrade();setInterval(upgrade,600);
})();

// 2026-12-16 推荐空流恢复(资源4.18.8):体育占位清掉后露出空流——批次/seen残留把远程视频滤空
(function(){
 if(window.__NX_MAINT_FEEDFIX)return;window.__NX_MAINT_FEEDFIX=1;
 function toast(t){try{var el=document.getElementById("nxMaintToast");
  if(!el){el=document.createElement("div");el.id="nxMaintToast";
   el.style.cssText="position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);transform:translateX(-50%);z-index:99999;background:rgba(0,0,0,.78);color:#fff;padding:9px 16px;border-radius:999px;font-size:14px;pointer-events:none;max-width:86vw;text-align:center";
   document.body.appendChild(el);}
  el.textContent=t;el.style.opacity="1";clearTimeout(el._t);
  el._t=setTimeout(function(){el.style.opacity="0";},3200);}catch(e){}}
 /* 维护后提醒:只提醒一次 */
 try{if(localStorage.getItem("nexcn.maintRemind4188")!=="1"){
   localStorage.setItem("nexcn.maintRemind4188","1");
   setTimeout(function(){toast("维护已更新，请重启应用生效");},1200);}}catch(e){}
 var tries=0,last=0;
 function resetSeen(){
  try{var fb=JSON.parse(localStorage.getItem("nexcn.flowBatch")||"null");
   var db=JSON.parse(localStorage.getItem("nexcn.localdb")||"null");
   var remote={};((db&&db.posts)||[]).forEach(function(p){if(p.remoteVideo)remote[p.id]=1;});
   if(fb&&fb.ids){
     var hit=fb.ids.filter(function(id){return remote["p-remote-"+id];}).length;
     if(hit<Math.min(10,fb.ids.length))localStorage.removeItem("nexcn.flowBatch");
     else{fb.seen=[];localStorage.setItem("nexcn.flowBatch",JSON.stringify(fb));}}
   var st=JSON.parse(localStorage.getItem("nexcn.a1round")||"null");
   if(st){st.seen=[];localStorage.setItem("nexcn.a1round",JSON.stringify(st));}
  }catch(e){}}
 function scan(){
  var feed=document.getElementById("videoFeed");if(!feed)return;
  var empty=feed.textContent.indexOf("还没有视频")>=0&&!feed.querySelector(".videoslide video");
  if(!empty){tries=0;return;}
  if(Date.now()-last<6000||tries>=6)return;
  last=Date.now();tries++;
  resetSeen();
  toast("维护已更新，正在恢复推荐…");
  var done=function(){try{if(window.NEXORA_APP){
    if(window.NEXORA_APP.loadVideoFeed)window.NEXORA_APP.loadVideoFeed();
    else if(window.NEXORA_APP.refresh)window.NEXORA_APP.refresh();}}catch(e){}
   setTimeout(function(){var f=document.getElementById("videoFeed");
    if(f&&f.textContent.indexOf("还没有视频")>=0&&tries>=6)
      toast("请重启应用，推荐会自动恢复");},2500);};
  try{if(window.NX_REMOTE_ROTATION&&window.NX_REMOTE_ROTATION.refresh){
    var pr=window.NX_REMOTE_ROTATION.refresh();
    if(pr&&pr.then)pr.then(done,done);else done();
  }else done();}catch(e){done();}
 }
 scan();setInterval(scan,900);
})();

// 2026-12-16 下一批预下载(资源4.18.9):本批刷到50条即预选并后台下载下一批100条
(function(){
 if(window.__NX_MAINT_PREFETCH)return;window.__NX_MAINT_PREFETCH=1;
 var submitted={};
 function ls(k){try{return JSON.parse(localStorage.getItem(k)||"null");}catch(e){return null;}}
 function slow(){var c=navigator.connection;return !!(c&&(c.saveData||/slow-2g|^2g$/.test(c.effectiveType||""))); }
 function check(){
  try{
   var st=ls("nexcn.flowBatch");if(!st||!st.ids)return;
   var seen=(st.seen||[]).length;
   if(seen<50)return; /* 五六十条区间起点开始准备 */
   if(!window.NX_REMOTE_ROTATION||!NX_REMOTE_ROTATION.ensureNext)return;
   var nxt=st.next&&st.next.ids?st.next:NX_REMOTE_ROTATION.ensureNext();
   if(!nxt||!nxt.ids||!nxt.ids.length)return;
   var mark="nexcn.prefetchBatch"+(nxt.batchNo||"");
   if(slow())return; /* 省流量/2G只预选索引,不下载 */
   var native=(typeof NexoraNative!=="undefined"&&NexoraNative.flowDownload)?NexoraNative:null;
   if(!native)return;
   var pool=ls("nexcn.flowPool")||{};
   var done=0;
   nxt.ids.forEach(function(id){
     if(submitted[id])return;
     try{if(native.flowFile&&native.flowFile(id)){submitted[id]=1;done++;return;}}catch(e){}
     var u=pool[id];if(!u||/^assets\//.test(u))return;
     var urls=NX_REMOTE_ROTATION.mirrorUrls?NX_REMOTE_ROTATION.mirrorUrls(u):[u];
     submitted[id]=1;done++;
     try{native.flowDownload(id,JSON.stringify(urls));}catch(e){}
   });
   try{localStorage.setItem(mark,JSON.stringify({at:Date.now(),seen:seen,queued:done,total:nxt.ids.length}));}catch(e){}
  }catch(e){}
 }
 check();setInterval(check,10000);
 document.addEventListener("visibilitychange",function(){if(!document.hidden)check();});
})();

// 2026-12-16 经验新闻锁页修复(资源4.18.10):新闻外链带走WebView/overlay残留,其他页面全用不了
(function(){
 if(window.__NX_MAINT_EXPFIX)return;window.__NX_MAINT_EXPFIX=1;
 var st=document.createElement("style");st.id="nx-maint-expfix";
 st.textContent=
  "#nxExperienceNews[hidden]{display:none!important;pointer-events:none!important}"+
  "#nxExpReader{position:fixed;inset:0;bottom:52px;z-index:95;background:#fff;color:#222;overflow-y:auto;padding:calc(env(safe-area-inset-top,0px) + 14px) 18px 30px}"+
  "#nxExpReader[hidden]{display:none!important;pointer-events:none!important}"+
  "#nxExpReader .nx-rd-back{border:0;background:#f1f1f4;border-radius:999px;padding:8px 16px;font-size:15px;margin-bottom:16px}"+
  "#nxExpReader h1{font-size:22px;line-height:1.45;margin:0 0 10px}"+
  "#nxExpReader .nx-rd-meta{color:#999;font-size:13px;margin-bottom:16px}"+
  "#nxExpReader p{font-size:16px;line-height:1.75;color:#333;white-space:pre-wrap}"+
  "#nxExpReader .nx-rd-src{display:block;margin-top:26px;border:0;width:100%;padding:13px;border-radius:12px;background:#dc2626;color:#fff;font-size:16px}";
 document.head.appendChild(st);
 function esc(s){return String(s||"").replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
 function reader(){
  var r=document.getElementById("nxExpReader");
  if(!r){r=document.createElement("section");r.id="nxExpReader";r.hidden=true;document.body.appendChild(r);}
  return r;}
 function closeReader(){var r=document.getElementById("nxExpReader");if(r)r.hidden=true;}
 function closeExpAll(){
  closeReader();
  var p=document.getElementById("nxExperienceNews");
  if(p){p.hidden=true;p.style.pointerEvents="none";}
  document.body.classList.remove("nx-exp-open");
  /* 恢复顶栏/底栏:清掉可能残留的隐藏与拦截 */
  ["nxTopbar","tabs"].forEach(function(id){var el=document.getElementById(id);
   if(el){el.style.removeProperty("display");el.style.removeProperty("visibility");
    el.style.removeProperty("pointer-events");el.style.removeProperty("opacity");}});}
 function openReader(a){
  var title="",desc="",meta="";
  var h=a.querySelector("h3");title=h?h.textContent:a.textContent.trim();
  var p=a.querySelector("p");desc=p?p.textContent:"";
  var m=a.querySelector(".nx-exp-meta");meta=m?m.textContent.trim():"";
  var src=a.querySelector(".nx-exp-src");
  if(src&&!meta)meta=src.textContent.trim();
  title=title.replace(/^(人民日报|央视|新华社|中新网)\s*/,"").trim();
  var url=a.getAttribute("href")||"";
  var r=reader();
  r.innerHTML="<button type='button' class='nx-rd-back'>‹ 返回</button>"+
   "<h1>"+esc(title)+"</h1><div class='nx-rd-meta'>"+esc(meta)+"</div>"+
   "<p>"+esc(desc||"摘要暂缺，可查看原文。")+"</p>"+
   (url?"<button type='button' class='nx-rd-src'>查看原文</button>":"");
  r.hidden=false;r.scrollTop=0;
  r.querySelector(".nx-rd-back").onclick=closeReader;
  var sb=r.querySelector(".nx-rd-src");
  if(sb)sb.onclick=function(){
   /* 原文走原生桥外部浏览器,App本体不导航、不丢页面 */
   var ok=false;
   try{if(window.NexoraNative&&NexoraNative.openExternal)
     ok=!!NexoraNative.openExternal(url);}catch(e){}
   if(!ok)window.open(url,"_blank","noopener");};}
 document.addEventListener("click",function(e){
  if(!e.target.closest)return;
  /* 新闻链接一律站内阅读,绝不让WebView导航站外 */
  var a=e.target.closest("#nxExperienceNews a[href^='http']");
  if(a){e.preventDefault();e.stopPropagation();openReader(a);return;}
  /* 离开经验:底栏/顶栏其他板块先全关再放行原路由 */
  if(e.target.closest("#tabs [data-tab],#tabs .nx-publish")){closeExpAll();return;}
  var o=e.target.closest("#nxTopbar [data-nx]");
  if(o&&o.dataset.nx!=="experience")closeExpAll();
 },true);
 /* 看门狗:类与页面可见性不一致即纠正,防残留锁页 */
 setInterval(function(){
  var p=document.getElementById("nxExperienceNews");if(!p)return;
  var open=document.body.classList.contains("nx-exp-open");
  if(!open&&!p.hidden){p.hidden=true;p.style.pointerEvents="none";closeReader();}
  if(open&&!p.hidden)p.style.pointerEvents="";
  if(p.hidden&&open)document.body.classList.remove("nx-exp-open");
 },500);
 window.NX_EXP_FIX={closeAll:closeExpAll,closeReader:closeReader};
})();

// 2026-12-16 弹幕位置校准(资源4.18.11):对照用户抖音参考录屏,弹幕紧贴顶栏下方三轨
// 4.18.6为防压顶栏下移到safe+98,比抖音参考低了约一轨多;校回safe+54(顶栏44+10间隙),
// 层高108=3轨*34,字号16/行高22恢复参考规格,去重/防重叠逻辑不变。
(function(){
 if(window.__NX_MAINT_DMPOS)return;window.__NX_MAINT_DMPOS=1;
 var st=document.createElement("style");st.id="nx-maint-dmpos";
 st.textContent=
  ".videoslide .nx-danmaku-layer{top:calc(env(safe-area-inset-top,0px) + 54px)!important;"+
  "height:108px!important;overflow:hidden!important;left:0!important;right:0!important}"+
  ".nx-danmaku-item{font-size:16px!important;line-height:22px!important;font-weight:600!important}";
 document.head.appendChild(st);
})();

// 2026-12-16 视频详情页对齐抖音(资源4.18.12):主页点进视频的样子照图二
// 顶部搜索栏/右栏头像+赞评藏分享/文案无卡片/相关搜索/评论栏;
// 去掉更多/拍同款/浏览量/公开状态(浏览量按图二:详情页不显示)。
(function(){
 if(window.__NX_MAINT_VDETAIL)return;window.__NX_MAINT_VDETAIL=1;
 var st=document.createElement("style");st.id="nx-maint-vdetail";
 st.textContent=
  "#nxVideoDetail .nx-vd9-media{object-fit:cover!important}"+
  "#nxVideoDetail .nx-vd-back{position:absolute;left:6px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:6;width:40px;height:44px;border:0;background:none;color:#fff;font-size:34px;line-height:1;text-shadow:0 1px 6px rgba(0,0,0,.6)}"+
  ".nx-vd-search{position:absolute;left:52px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:6;height:44px;border:0;border-radius:10px;background:rgba(255,255,255,.28);backdrop-filter:blur(6px);color:#fff;display:flex;align-items:center;gap:8px;padding:0 14px;font-size:16px;text-align:left}"+
  ".nx-vd-search .nx-vd-ph{flex:1;color:rgba(255,255,255,.85);white-space:nowrap;overflow:hidden}"+
  ".nx-vd-search .nx-vd-go{border-left:1px solid rgba(255,255,255,.45);padding-left:14px;font-weight:600}"+
  "#nxVideoDetail .nx-vd9-rail{right:10px;bottom:196px;gap:20px}"+
  "#nxVideoDetail .nx-rail-avatar-wrap{position:relative;display:block}"+
  "#nxVideoDetail .nx-vd-plus{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);width:20px;height:20px;border-radius:50%;background:#fe2c55;color:#fff;font-size:16px;line-height:19px;text-align:center;font-weight:700;border:2px solid #fff;box-sizing:border-box}"+
  "#nxVideoDetail .nx-vd9-bottom{padding:0 12px calc(env(safe-area-inset-bottom,0px) + 8px)}"+
  "#nxVideoDetail .nx-vd9-author-row{display:block;margin-right:76px}"+
  "#nxVideoDetail .nx-vd9-author-row>img.avatar,#nxVideoDetail .nx-vd9-author-row>.avatar{display:none!important}"+
  "#nxVideoDetail .nx-vd9-author-card{background:none!important;backdrop-filter:none!important;border-radius:0;padding:0}"+
  "#nxVideoDetail .nx-vd-author{font-size:17px;font-weight:700}"+
  "#nxVideoDetail .nx-vd-author:before{content:'@'}"+
  "#nxVideoDetail .nx-vd9-date{color:rgba(255,255,255,.65);font-size:14px}"+
  "#nxVideoDetail .nx-vd9-caption{font-size:15.5px;line-height:1.5;margin-top:6px;text-shadow:0 1px 4px rgba(0,0,0,.55)}"+
  "#nxVideoDetail .nx-vd9-loc{font-size:13.5px;color:rgba(255,255,255,.85)}"+
  ".nx-vd-dm{width:36px;height:36px;border-radius:50%;border:0;background:rgba(0,0,0,.35);color:#fff;font-size:15px;margin-bottom:10px}"+
  ".nx-vd-related{display:flex;align-items:center;gap:8px;margin-top:12px;padding:11px 4px;border-top:1px solid rgba(255,255,255,.18);color:#fff;font-size:15px;background:none;border-left:0;border-right:0;border-bottom:0;width:100%;text-align:left}"+
  ".nx-vd-related .nx-vd-arr{margin-left:auto;color:rgba(255,255,255,.7)}"+
  ".nx-vd-commentbar{display:flex;align-items:center;gap:10px;margin-top:8px;background:rgba(28,28,32,.92);border-radius:999px;padding:12px 16px;color:rgba(255,255,255,.55);font-size:15px;border:0;width:100%;text-align:left;box-sizing:border-box}"+
  ".nx-vd-commentbar .nx-vd-cb-ph{flex:1}"+
  ".nx-vd-commentbar .nx-vd-cb-ic{font-size:19px;color:rgba(255,255,255,.85)}"+
  "#nxVideoDetail .nx-vd9-progress{height:2px;margin:10px 0 0;background:rgba(255,255,255,.25)}"+
  "#nxVideoDetail .nx-vd9-progress i{background:#fff}"+
  "#nxVideoDetail .nx-vd9-foot{display:none!important}";
 document.head.appendChild(st);
 function fmt(n){n=+n||0;return n>=10000?(n/10000).toFixed(1).replace(/\.0$/,"")+"万":String(n);}
 function shareCount(wrap){
  try{var cap=(wrap.querySelector(".nx-vd9-caption")||{}).textContent||"";
   var db=JSON.parse(localStorage.getItem("nexcn.localdb")||"null");
   var hit=((db&&db.posts)||[]).filter(function(p){
     return cap&&((p.text||p.title||"")===cap);})[0];
   if(hit)return fmt(hit.shareCount!=null?hit.shareCount:((hit.shares||[]).length));}catch(e){}
  return "分享";}
 function upgrade(){
  var wrap=document.getElementById("nxVideoDetail");
  if(!wrap||wrap.dataset.nxDy)return;wrap.dataset.nxDy="1";
  /* 去掉图一的更多/拍同款/浏览/公开 */
  ["[data-vd9-more]","[data-vd9-disc]",".nx-vd9-foot"].forEach(function(s){
    var el=wrap.querySelector(s);if(el)el.remove();});
  /* 顶部搜索栏(图二) */
  var search=document.createElement("button");
  search.type="button";search.className="nx-vd-search";
  search.innerHTML="<span>⌕</span><span class='nx-vd-ph'>搜你想看的</span><span class='nx-vd-go'>搜索</span>";
  search.onclick=function(){
    var v=wrap.querySelector("video");if(v)v.pause();wrap.remove();
    var t=document.querySelector('#nxTopbar [data-nx="search"]');if(t)t.click();};
  wrap.appendChild(search);
  /* 右栏:头像+红加号,分享弯箭头替更多/拍同款 */
  var rail=wrap.querySelector(".nx-vd9-rail");
  var avWrap=wrap.querySelector(".nx-rail-avatar-wrap");
  if(avWrap&&!avWrap.querySelector(".nx-vd-plus")){
    var plus=document.createElement("span");plus.className="nx-vd-plus";plus.textContent="+";
    avWrap.appendChild(plus);}
  if(rail){
    var share=document.createElement("button");
    share.type="button";share.setAttribute("aria-label","分享");
    share.innerHTML="<svg viewBox='0 0 24 24' width='40' height='40' fill='#fff' style='filter:drop-shadow(0 1px 4px rgba(0,0,0,.5))'><path d='M13 5.5V3l8 7-8 7v-2.5c-5 0-8.5 1.6-11 5 1-6.5 4.5-11 11-11z'/></svg><span>"+shareCount(wrap)+"</span>";
    share.onclick=function(){
      var b=wrap.querySelector("[data-vd9-share]");if(b)b.click();};
    rail.appendChild(share);}
  /* 底部:弹幕开关+相关搜索+评论栏(图二),浏览量不显示 */
  var bottom=wrap.querySelector(".nx-vd9-bottom");
  var row=wrap.querySelector(".nx-vd9-author-row");
  if(row&&!wrap.querySelector(".nx-vd-dm")){
    var dm=document.createElement("button");
    dm.type="button";dm.className="nx-vd-dm";dm.textContent="弹";
    dm.setAttribute("aria-label","弹幕开关");
    dm.onclick=function(){dm.style.opacity=dm.style.opacity==="0.45"?"1":"0.45";};
    row.parentNode.insertBefore(dm,row);}
  if(bottom&&!wrap.querySelector(".nx-vd-related")){
    var cap=(wrap.querySelector(".nx-vd9-caption")||{}).textContent||"";
    var tag=(cap.match(/#([^\s#]+)/)||[])[1]||cap.replace(/#\S+/g,"").trim().slice(0,8)||"奈索拉";
    var rel=document.createElement("button");
    rel.type="button";rel.className="nx-vd-related";
    rel.innerHTML="<span>⌕</span><span>相关搜索 · </span><span></span><span class='nx-vd-arr'>›</span>";
    rel.children[2].textContent=tag;
    rel.onclick=function(){search.click();};
    var bar=document.createElement("button");
    bar.type="button";bar.className="nx-vd-commentbar";
    bar.innerHTML="<span class='nx-vd-cb-ph'>留下你的友善评论吧</span>"+
      "<span class='nx-vd-cb-ic'>▦</span><span class='nx-vd-cb-ic'>@</span><span class='nx-vd-cb-ic'>☺</span>";
    bar.onclick=function(){
      var c=wrap.querySelector("[data-vd9-comment]");if(c)c.click();};
    bottom.appendChild(rel);bottom.appendChild(bar);}
 }
 upgrade();setInterval(upgrade,500);
})();

// 2026-12-16 推荐永不空(资源4.18.13):绝不显示还没有视频,空流立即播内置starter并后台拉清单换真实轮播
(function(){
 if(window.__NX_MAINT_NEVEREMPTY)return;window.__NX_MAINT_NEVEREMPTY=1;
 var STARTERS=[["internal-499","熬夜掉头发日常"],["internal-319","动漫角色选牙刷"],["internal-147","MAN字幕动画"],["internal-349","戴着绿鼻子逗乐"],["internal-184","咖啡手绘动画"],["internal-109","白床单小幽灵"]];
 var lastReload=0;
 function fill(feed){
  feed.innerHTML=STARTERS.map(function(x,i){
   return "<div class='videoslide' data-vslide='starter-"+x[0]+"'>"+
    "<img class='nx-slide-img nx-poster' src='assets/starter/"+x[0]+".jpg' alt=''>"+
    "<video loop muted playsinline "+(i===0?"autoplay preload='auto'":"preload='metadata'")+
    " poster='assets/starter/"+x[0]+".jpg' src='assets/starter/"+x[0]+".mp4'></video>"+
    "<div class='videometa'><span class='nx-author-row'><span class='nx-author'>@奈索拉</span></span>"+
    "<div class='nx-caption'>"+x[1]+" #日常</div></div><div class='videoprogress'><i></i></div></div>";}).join("");
  var v=feed.querySelector("video");if(v)v.play().catch(function(){});
  if(window.enhanceVideoSlides)try{enhanceVideoSlides();}catch(e){}
 }
 function scan(){
  var feed=document.getElementById("videoFeed");if(!feed)return;
  if(feed.textContent.indexOf("还没有视频")>=0&&!feed.querySelector(".videoslide video")){
   fill(feed);
   try{var pr=window.NX_REMOTE_ROTATION&&NX_REMOTE_ROTATION.refresh&&NX_REMOTE_ROTATION.refresh();
    if(pr&&pr.then)pr.then(function(){setTimeout(function(){
      if(window.NEXORA_APP&&NEXORA_APP.loadVideoFeed)NEXORA_APP.loadVideoFeed();},800);});}catch(e){}
   return;}
  /* starter兜底中:每分钟尝试切回真实轮播,清单到了自动换,不打断太频繁 */
  if(feed.querySelector("[data-vslide^='starter-']")&&Date.now()-lastReload>60000){
   lastReload=Date.now();
   try{var p2=window.NX_REMOTE_ROTATION&&NX_REMOTE_ROTATION.refresh&&NX_REMOTE_ROTATION.refresh();
    if(p2&&p2.then)p2.then(function(){var db=null;
      try{db=JSON.parse(localStorage.getItem("nexcn.localdb")||"null");}catch(e){}
      var has=((db&&db.posts)||[]).some(function(p){return p.remoteVideo&&p.type==="video";});
      if(has&&window.NEXORA_APP&&NEXORA_APP.loadVideoFeed)NEXORA_APP.loadVideoFeed();});}catch(e){}}
 }
 scan();setInterval(scan,300);
})();

// 2026-12-16 语音识别授权后仍失败(资源4.18.14):预热麦克风权限+原生识别自动重试一次,不再误报权限
(function(){
 if(window.__NX_MAINT_VOICEFIX)return;window.__NX_MAINT_VOICEFIX=1;
 var busy=false,tries=0;
 function statusEl(){return document.querySelector(".nx-kb-voice-status");}
 function btnEl(){return document.querySelector(".nx-kb-voice-btn");}
 function setStatus(t){var s=statusEl();if(s)s.textContent=t;}
 function insertText(text){
  if(!text)return;
  var inp=document.activeElement;
  if(!inp||!/INPUT|TEXTAREA/.test(inp.tagName))
   inp=document.querySelector("input:not([type=hidden]):not([type=password]),textarea");
  if(!inp)return;
  var s=inp.selectionStart==null?inp.value.length:inp.selectionStart;
  var e=inp.selectionEnd==null?s:inp.selectionEnd;
  inp.value=inp.value.slice(0,s)+text+inp.value.slice(e);
  try{inp.setSelectionRange(s+text.length,s+text.length);}catch(err){}
  inp.dispatchEvent(new Event("input",{bubbles:true}));
  inp.dispatchEvent(new Event("change",{bubbles:true}));
 }
 function finish(ok){
  busy=false;var b=btnEl();if(b)b.classList.remove("on");
  setStatus(ok?"点麦克风开始说话":"没听清，请靠近麦克风再点一次");
 }
 function startNative(){
  tries++;
  window.__nxVoiceResult=function(text){finish(true);insertText(text);};
  window.__nxVoiceError=function(){
   if(tries<2){setStatus("正在重新连接语音识别…");setTimeout(startNative,700);return;}
   finish(false);
  };
  var ok=false;
  try{ok=window.NexoraNative&&NexoraNative.startVoiceInput&&NexoraNative.startVoiceInput("zh-CN");}catch(e){}
  if(!ok){if(tries<2){setTimeout(startNative,700);}else finish(false);return;}
  setStatus("正在听…再点一次停止");
  var b=btnEl();if(b)b.classList.add("on");
 }
 document.addEventListener("pointerdown",function(ev){
  var b=ev.target.closest&&ev.target.closest(".nx-kb-voice-btn");
  if(!b)return;
  ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();
  if(busy){
   try{window.NexoraNative&&NexoraNative.stopVoiceInput&&NexoraNative.stopVoiceInput();}catch(e){}
   finish(true);return;
  }
  busy=true;tries=0;setStatus("正在打开麦克风…");
  function go(){setTimeout(startNative,250);}
  if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){
   navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){
    st.getTracks().forEach(function(t){t.stop();});go();
   }).catch(function(){go();});
  }else go();
 },true);
})();

// 2026-12-16 内容重复修复(资源4.18.15):同一条反复刷——未看池只剩一条/同源多id
(function(){
 if(window.__NX_MAINT_REPEAT)return;window.__NX_MAINT_REPEAT=1;
 var last=0,tries=0;
 function key(slide){var v=slide.querySelector("video");var u=(v&&(v.currentSrc||v.src||v.dataset.nxSrc))||"";
  var m=String(u).match(/internal-\d+/);if(m)return m[0];
  var cap=slide.querySelector(".nx-caption");return slide.dataset.vslide||(cap?cap.textContent.trim():"");}
 function scan(){try{
  var feed=document.getElementById("videoFeed");if(!feed)return;
  var slides=[].slice.call(feed.querySelectorAll(".videoslide"));if(!slides.length)return;
  var seen={},uniq=0;
  slides.forEach(function(s,i){var k=key(s);if(!k)return;
   if(seen[k]&&i>0){s.remove();}else{seen[k]=1;uniq++;}});
  /* 只剩1-2条:清已看开新轮并重拉,补足轮播,不让同一条循环 */
  if(uniq<=2&&Date.now()-last>20000&&tries<8){last=Date.now();tries++;
   try{var fb=JSON.parse(localStorage.getItem("nexcn.flowBatch")||"null");
    if(fb){fb.seen=[];localStorage.setItem("nexcn.flowBatch",JSON.stringify(fb));}
    var st=JSON.parse(localStorage.getItem("nexcn.a1round")||"null");
    if(st){st.seen=[];localStorage.setItem("nexcn.a1round",JSON.stringify(st));}}catch(e){}
   var done=function(){try{if(window.NEXORA_APP&&NEXORA_APP.loadVideoFeed)NEXORA_APP.loadVideoFeed();}catch(e){}};
   try{var pr=window.NX_REMOTE_ROTATION&&NX_REMOTE_ROTATION.refresh&&NX_REMOTE_ROTATION.refresh();
    if(pr&&pr.then)pr.then(done,done);else done();}catch(e){done();}
  }else if(uniq>2)tries=0;
 }catch(e){}}
 scan();setInterval(scan,900);
})();
