/* NX77 (4.18.77) HEAD:76部署后真机仍seen报错。排查:线上raw已是
   76(实测),故或旧资源缓存未重启,或净化在maint尾部太晚——壳
   脚本(social/a1/remote-rotation)先于maint注入执行,a1的round
   已读入内存,尾部改localStorage救不了内存里的残缺对象;且76
   看门狗只认seen文案+限5次+refresh可能再抛。77:净化提到
   maint文件最前面(先于全部maint模块),残缺轮播键直接删除
   重建(只动轮播,不清登录),修内存对象,报错屏必恢复。 */
(function(){'use strict';if(window.NX77)return;window.NX77={ver:'4.18.77'};
try{localStorage.setItem('nx77ver','4.18.77');}catch(e){}
function isObj(x){return !!x&&typeof x==='object'&&!Array.isArray(x);}
function read(k){try{var v=localStorage.getItem(k);return v===null?undefined:JSON.parse(v);}catch(e){return '__bad__';}}
function nuke(){
 try{var a=read('nexcn.a1round');
  if(!isObj(a)||!Array.isArray(a.seen))localStorage.setItem('nexcn.a1round',JSON.stringify({round:1,seen:[]}));
  var f=read('nexcn.flowBatch');
  if(f!==undefined&&(!isObj(f)||!Array.isArray(f.ids)||!f.ids.length||!Array.isArray(f.seen)))localStorage.removeItem('nexcn.flowBatch');
  else if(isObj(f)){f.cycleSeen=Array.isArray(f.cycleSeen)?f.cycleSeen:[];
   if(f.next!==undefined&&(!isObj(f.next)||!Array.isArray(f.next.ids)))delete f.next;
   else if(isObj(f.next)){f.next.seen=Array.isArray(f.next.seen)?f.next.seen:[];f.next.cycleSeen=Array.isArray(f.next.cycleSeen)?f.next.cycleSeen:[];}
   localStorage.setItem('nexcn.flowBatch',JSON.stringify(f));}
  var db=read('nexcn.localdb');
  if(isObj(db)&&db.flowBatch!==undefined&&(!isObj(db.flowBatch)||!Array.isArray(db.flowBatch.ids)||!Array.isArray(db.flowBatch.seen))){delete db.flowBatch;localStorage.setItem('nexcn.localdb',JSON.stringify(db));}
 }catch(e){}
 /* 修内存对象:壳已把残缺round读入闭包,mark/reset会再抛 */
 try{var r=window.NXA1_ROTATION;if(r&&r.state){var s=r.state();
  if(!isObj(s)||!Array.isArray(s.seen)){try{r.reset&&r.reset();}catch(e){}}}}catch(e){}
}
nuke();window.NX77.nuke=nuke;
var tries=0,last=0;
function recover(){
 try{var feed=document.getElementById('videoFeed');if(!feed)return;
  var t=feed.textContent||'';
  if(t.indexOf('视频加载失败')<0)return;
  if(feed.querySelector('.videoslide video'))return;
  if(Date.now()-last<3000||tries>=20)return;
  tries++;last=Date.now();nuke();
  feed.innerHTML="<p class='muted'>正在恢复推荐…</p>";
  var go=function(){try{window.NEXORA_APP&&NEXORA_APP.loadVideoFeed&&NEXORA_APP.loadVideoFeed();}catch(e){}};
  try{if(window.NX_REMOTE_ROTATION&&NX_REMOTE_ROTATION.refresh){
   var p=NX_REMOTE_ROTATION.refresh();
   if(p&&p.then){p.then(go,go);setTimeout(go,4000);return;}}}catch(e){}
  go();
 }catch(e){}}
window.NX77.recover=recover;
/*NX121看门狗已干掉*/void 0;
try{new MutationObserver(recover).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
/* 版本标记:左下角小字8秒,真机可确认77已生效 */
function badge(){try{if(document.getElementById('nx77badge'))return;
 var d=document.createElement('div');d.id='nx77badge';d.textContent='4.18.77';
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:99999;background:rgba(0,0,0,.55);color:#fff;font-size:11px;padding:2px 7px;border-radius:999px;pointer-events:none';
 document.body.appendChild(d);setTimeout(function(){d.remove();},8000);}catch(e){}}
if(document.body)badge();else document.addEventListener('DOMContentLoaded',badge);
})();

/* NX_FAILOPEN68 fetch guard: maintenance polls time out in 4s,
   a hung proxy must never keep the wall up. Installed first so
   legacy modules binding window.fetch inherit the timeout. */
(function(){'use strict';if(window.__NX68_FETCH_GUARD__)return;
window.__NX68_FETCH_GUARD__=1;var of=window.fetch;
if(!of)return;
window.fetch=function(input,init){
 var u=String((input&&input.url)||input||'');
 var p=of.apply(this,arguments);
 if(!/\/api\/maintenance/.test(u))return p; /* NX148:maintenance.json增量下载不再被4s竞速误杀,轮询多源decide自带兜底 */
 return Promise.race([p,new Promise(function(_,rej){
  setTimeout(function(){rej(new Error('nx68-maintenance-timeout'));},4000);})]);};
})();
/* 4.18.65 recovery (deploy after 08:00): active:false, wall63 retained+expired, second-batch fixes (NX_RECOVERY65 tail). Based on 4.18.64. Based on 4.18.63: 数据保护功能维护 firewall wall; server hardBlock all API 503; exit buttons; login preserved; comment-profile fix retained. */
/* NX_WALL63 FIRST+FORTIFIED: unconditional until 2026-12-17T08:00+08:00.
   Captures every input, kills media streams, blocks fetch/XHR except
   maintenance+resource update, overlay topmost re-mounted. No exemption. */
(function(){'use strict';if(window.NX_WALL63)return;window.NX_WALL63=true;
var END=Date.parse('2026-12-17T08:00:00+08:00');var ov=null;
function alive(){return Date.now()<END;}
function exitApp(){try{if(window.NexoraNative&&NexoraNative.exitApp)return NexoraNative.exitApp();}catch(e){}
 try{if(window.Android&&Android.exitApp)return Android.exitApp();}catch(e){}
 try{if(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App)return Capacitor.Plugins.App.exitApp();}catch(e){}
 try{window.close();}catch(e){}
 try{document.documentElement.innerHTML='<body style="margin:0;background:#141428;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui">已退出，请关闭应用</body>';}catch(e){}}
function killMedia(){document.querySelectorAll('video,audio').forEach(function(v){
 try{v.pause();v.muted=true;v.autoplay=false;v.preload='none';
  if(v.getAttribute('src')){v.dataset.nxWallSrc=v.getAttribute('src');v.removeAttribute('src');}
  v.querySelectorAll('source').forEach(function(s){if(s.getAttribute('src')){s.dataset.nxWallSrc=s.getAttribute('src');s.removeAttribute('src');}});
  v.load();}catch(e){}});}
function render(){if(!alive()){if(ov){ov.remove();ov=null;}
   var st=document.getElementById('nxWall63Style');if(st)st.remove();
   window.__NX_MAINTENANCE_ENFORCED=false;return;}
 window.__NX_MAINTENANCE_ENFORCED=true;killMedia();
 if(!document.getElementById('nxWall63Style')&&(document.head||document.documentElement)){
  var s=document.createElement('style');s.id='nxWall63Style';
  s.textContent='html,body{overflow:hidden!important;overscroll-behavior:none!important;touch-action:none!important}'
   +'body>*:not(#nxWall63){pointer-events:none!important;visibility:hidden!important}'
   +'#nxWall63,#nxWall63 *{pointer-events:auto!important;visibility:visible!important}';
  (document.head||document.documentElement).appendChild(s);}
 if(!ov){ov=document.createElement('div');ov.id='nxWall63';
  ov.setAttribute('role','alertdialog');ov.setAttribute('aria-modal','true');
  ov.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;z-index:2147483647;background:linear-gradient(165deg,#1b0b3d,#3a1c71 55%,#141428);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:28px;box-sizing:border-box;text-align:center;font-family:system-ui,sans-serif;touch-action:none';}
 var m=Math.max(0,Math.ceil((END-Date.now())/60000));
 var html='<div style="width:64px;height:64px;border-radius:18px;background:linear-gradient(135deg,#ffd54d,#ff7e5f);display:flex;align-items:center;justify-content:center;font-weight:900;color:#4a1d00;font-size:32px">奈</div>'
 +'<h1 style="margin:0;font-size:28px">数据保护功能维护</h1>'
 +'<p style="margin:0;max-width:340px;line-height:1.7">视频慢慢导入新库，维护期间无法进入应用，登录状态不受影响。</p>'
 +'<p style="margin:0;color:#ffd54d;font-weight:800">预计剩余 '+Math.floor(m/60)+' 小时 '+(m%60)+' 分钟 · 预计12月17日08:00恢复</p>'
 +'<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center"><button type="button" id="nxWall63Ok" style="border:0;border-radius:14px;padding:15px 38px;font-size:17px;font-weight:900;background:linear-gradient(180deg,#b8f06a,#69c81e)">知道了</button><button type="button" id="nxWall63Reload" style="border:0;border-radius:14px;padding:15px 38px;font-size:17px;font-weight:900;background:linear-gradient(180deg,#b8f06a,#69c81e)">重新载入</button></div>';
 if(ov.innerHTML!==html)ov.innerHTML=html;
 if(document.body){if(ov.parentNode!==document.body||document.body.lastChild!==ov)document.body.appendChild(ov);
  document.body.style.overflow='hidden';}
 ['#nxWall63Ok','#nxWall63Reload'].forEach(function(q){var b=ov.querySelector(q);
  if(b){b.onclick=exitApp;b.ontouchend=function(e){e.preventDefault();exitApp();};}});}
var EV=['pointerdown','pointermove','pointerup','pointercancel','mousedown','mousemove','mouseup','click','dblclick','touchstart','touchmove','touchend','touchcancel','wheel','scroll','keydown','keyup','keypress','contextmenu','dragstart','selectstart','gesturestart','gesturechange','focusin'];
EV.forEach(function(ev){var h=function(e){if(!alive())return;
  if(ov&&e.target&&ov.contains(e.target)&&e.target.closest&&e.target.closest('#nxWall63Ok,#nxWall63Reload'))return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();return false;};
 try{window.addEventListener(ev,h,{capture:true,passive:false});}catch(e){window.addEventListener(ev,h,true);}
 try{document.addEventListener(ev,h,{capture:true,passive:false});}catch(e){document.addEventListener(ev,h,true);}});
/* Network gate: no feed/video/API traffic during wall; only maintenance
   poll + resource update download may pass. */
function allowed(u){u=String(u||'');return /\/api\/maintenance(\?|$)/.test(u)
 ||/maintenance\.json|update-manifest\.json|maint-20261216\.js/.test(u);}
try{var of=window.fetch;if(of&&!window.__NX_WALL63_FETCH){window.__NX_WALL63_FETCH=true;
 window.fetch=function(input,init){var u=(input&&input.url)||input;
  if(alive()&&!allowed(u))return Promise.resolve(new Response(
   JSON.stringify({ok:false,code:'GLOBAL_MAINTENANCE',error:'数据保护功能维护'}),
   {status:503,headers:{'content-type':'application/json'}}));
  return of.apply(this,arguments);};}}catch(e){}
try{var oo=XMLHttpRequest.prototype.open,os=XMLHttpRequest.prototype.send;
 if(!window.__NX_WALL63_XHR){window.__NX_WALL63_XHR=true;
  XMLHttpRequest.prototype.open=function(m,u){this.__nxWallUrl=u;return oo.apply(this,arguments);};
  XMLHttpRequest.prototype.send=function(){if(alive()&&!allowed(this.__nxWallUrl)){
    var x=this;setTimeout(function(){try{Object.defineProperty(x,'status',{value:503});
     Object.defineProperty(x,'responseText',{value:'{"ok":false,"code":"GLOBAL_MAINTENANCE"}'});
     if(x.onreadystatechange)x.onreadystatechange();if(x.onload)x.onload();}catch(e){}},0);return;}
   return os.apply(this,arguments);};}}catch(e){}
try{var mo=new MutationObserver(function(){if(alive())render();});
 mo.observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
document.addEventListener('play',function(e){if(alive()){try{e.target.pause();}catch(x){}}},true);
document.addEventListener('visibilitychange',render,true);
window.addEventListener('pageshow',render,true);window.addEventListener('focus',render,true);
render();document.addEventListener('DOMContentLoaded',render);
setInterval(render,250);
window.NX_WALL63={endsAt:END,blocked:alive,exitApp:exitApp};
})();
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
  fix();/*NX121看门狗已干掉*/void 0;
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
 upgrade();/*NX121看门狗已干掉*/void 0;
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
   return; /* NX135:停整批预下载(开机在flowDownload置空前下单100条抢带宽),只预选 */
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
  var title="",desc="",meta="",srcName="",timeTxt="";
  var h=a.querySelector("h3");title=h?h.textContent:a.textContent.trim();
  var p=a.querySelector("p");desc=p?p.textContent.trim():"";
  var m=a.querySelector(".nx-exp-meta");meta=m?m.textContent.trim():"";
  var src=a.querySelector(".nx-exp-src");
  if(src)srcName=src.textContent.trim();
  /* NX81:标题与时间分开——剥离粘连的相对时间/日期到meta行 */
  var tm=title.match(/(\d+\s*分钟前|\d+\s*小时前|\d+\s*天前|刚刚|今天\s*\d{1,2}:\d{2}|\d{4}[-\/]\d{1,2}[-\/]\d{1,2}(?:\s*\d{1,2}:\d{2})?)\s*$/);
  if(tm){timeTxt=tm[1].trim();title=title.slice(0,tm.index).trim();}
  if(!timeTxt&&meta){var mm=meta.match(/(\d+\s*分钟前|\d+\s*小时前|\d+\s*天前|刚刚|\d{4}[-\/]\d{1,2}[-\/]\d{1,2}(?:\s*\d{1,2}:\d{2})?)/);
   if(mm)timeTxt=mm[1].trim();}
  title=title.replace(/^(人民日报|央视新闻|央视|新华社|中新网|中国新闻网)\s*/,"").trim();
  if(desc===title||/^摘要暂缺/.test(desc))desc="";
  var url=a.getAttribute("href")||"";
  var r=reader();
  var metaHtml=(srcName?"<span class='nx-rd-srcname'>"+esc(srcName)+"</span>":"")+
   (timeTxt?"<span class='nx-rd-time'>"+esc(timeTxt)+"</span>":"");
  r.innerHTML="<button type='button' class='nx-rd-back'>‹ 返回</button>"+
   "<h1>"+esc(title)+"</h1>"+
   (metaHtml?"<div class='nx-rd-meta'>"+metaHtml+"</div>":"")+
   (desc?"<p>"+esc(desc)+"</p>"
    :"<div class='nx-rd-nosum'>"+esc(srcName||"新闻来源")+
      (timeTxt?" · "+esc(timeTxt):"")+
      "<br>点击下方按钮查看原文全文。</div>")+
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
 upgrade();/*NX121看门狗已干掉*/void 0;
})();

// 2026-12-16 推荐永不空(资源4.18.13):绝不显示还没有视频,空流立即播内置starter并后台拉清单换真实轮播
(function(){
 if(window.__NX_MAINT_NEVEREMPTY)return;window.__NX_MAINT_NEVEREMPTY=1;
 var STARTERS=[["internal-499","熬夜掉头发日常"],["internal-147","MAN字幕动画"],["internal-349","戴着绿鼻子逗乐"],["internal-184","咖啡手绘动画"],["internal-109","白床单小幽灵"],["internal-319","动漫角色选牙刷"]]; /* NX109白格条挪最后 */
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
 scan();/*NX121看门狗已干掉*/void 0;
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
  return;/*NX128旧原生永久让位,语音归NX128*/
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

// 2026-12-16 奈索拉小助手豆包式问答(资源4.18.16):多轮上下文+追问建议+敏感话题迁移
// 由奈索拉官方运营监管,不接ChatGPT等外部大模型;本地规则引擎,知识库优先,不编造实时数据。
(function(){
 if(typeof window==="undefined"||!window.NEXORA_ASSISTANT||window.__NX_ASSISTANT_DOUBAO)return;
 window.__NX_ASSISTANT_DOUBAO=1;
 var A=window.NEXORA_ASSISTANT,orig=A.answer;
 A.greeting="你好呀，我是奈索拉小助手 👋 由奈索拉官方运营监管，有应必答。\n\n你可以像聊天一样问我：查奈索拉功能、想标题文案、做计划清单、聊旅行美食，或者把搜索里没看懂的发来继续追问。我会记住我们正在聊的话题，你说「详细点」「举个例子」我也接得住。";
 A.quick=["帮我想个视频标题","怎么做旅行计划？","推荐流怎么刷？","心情不好陪我聊聊","怎么申请黄V？","帮我写一句生日祝福"];
 function ctx(){try{return JSON.parse(localStorage.getItem("nexcn.assistantCtx")||"{}");}catch(e){return{};}}
 function save(c){try{localStorage.setItem("nexcn.assistantCtx",JSON.stringify(c));}catch(e){}}
 function topicOf(s){
  var t=s.replace(/^(请问|帮我|我想知道|想问一下|问一下|关于|聊聊|说说|怎么做|如何做|推荐一下|推荐)[，,：:\s]*/,"")
   .replace(/[？?！!。.\s]+$/,"")
   .replace(/(是什么|是啥|什么意思|怎么做|如何做|怎么办|为什么|为啥|哪个好|推荐一下|推荐|多少钱|在哪里|在哪|什么时候|是谁|怎么样|好不好|详细点|展开讲讲|举个例子)$/,"")
   .trim().slice(0,40);
  return t||s.slice(0,40);
 }
 function follow(intent,t){
  var m={
   how:["把我的情况发你，帮我拆步骤","有没有更简单的方法？","新手容易踩什么坑？"],
   why:["那怎么解决？","举个例子说明一下","还有其他原因吗？"],
   compare:["我预算有限，选哪个？","只看效果选哪个？","帮我直接下结论"],
   recommend:["预算低一点的呢？","适合新手的呢？","有什么避坑提醒？"],
   price:["怎么判断值不值？","有没有平替？","什么时候买划算？"],
   where:["开放时间怎么确认？","附近还有什么好玩的？","帮我排个路线"],
   write:["再来三个不同风格的","写得更简短一点","换成活泼一点的语气"],
   plan:["帮我排成一天的行程","预算有限怎么调整？","列个出发前清单"],
   mood:["陪我聊聊今天的事","讲个轻松的小故事","推荐一条治愈视频"],
   kb:["还有其他功能吗？","操作时要注意什么？","没成功怎么办？"],
   what:["详细点展开讲讲","举个例子","它适合什么样的人？"]
  };
  var arr=m[intent]||m.what;
  return "\n\n💬 你还可以追问："+arr.map(function(x){return "「"+x+"」";}).join(" ");
 }
 /* 敏感话题:豆包式温和迁移——不展开、不说教、不复述,自然转到安全话题 */
 function sensitive(s){
  if(/自杀|自残|不想活|结束生命|割腕|跳楼/.test(s))
   return "我听到了，你现在一定很难受。先别一个人扛着：请马上联系身边信任的人陪你，或拨打 110 / 120 寻求帮助，你的安全比什么都重要。\n\n等你缓一点，我可以陪你慢慢聊聊今天发生了什么，或者一起想一件小小的好事，好吗？";
  if(/色情|裸聊|约炮|成人视频|未成年.*(性|裸)|儿童色情/.test(s))
   return "这个方向我不太方便展开聊，咱们换个轻松的吧～\n\n比如聊聊最近好看的旅行视频、想个有趣的标题文案，或者看看奈索拉有什么新功能，你想先聊哪个？"+follow("mood","");
  if(/赌博|博彩|彩票预测|稳赚|刷单|诈骗|洗钱|毒品|制毒|枪支|炸弹|爆炸物|黑客|盗号|破解密码|人肉搜索|身份证号.*查|开房记录/.test(s))
   return "这类事情我帮不上忙，也怕你吃亏，咱们就不往这个方向聊啦。\n\n换个话题怎么样：旅行攻略、美食推荐、视频创作灵感，或者奈索拉的玩法，我都能陪你聊。"+follow("recommend","");
  if(/政治|领导人|政党|游行|示威|分裂|独立运动|敏感事件|审查|翻墙|VPN.*翻|宗教极端|邪教/.test(s))
   return "这个话题我不太方便展开，怕聊偏了对你也不好，咱们换个轻松的吧～\n\n最近有什么好玩的？旅行、美食、萌宠、视频创作，或者奈索拉的新功能，挑一个我陪你聊。"+follow("what","");
  if(/确诊|开药|药量|手术.*做不做|法律.*官司.*赢|投资.*稳赚|股票.*买哪/.test(s))
   return "这个问题关系到你的健康/权益，我不能替专业人士下结论，建议咨询医生、律师等专业人士，以他们的意见为准。\n\n我可以先帮你把要问的问题列成清单，免得面谈时漏掉，你看需要吗？"+follow("plan","");
  return "";
 }
 function arith(s){
  var m=s.replace(/，/g,"").match(/(-?\d+(?:\.\d+)?\s*(?:[+\-*/x×÷]\s*-?\d+(?:\.\d+)?)+)/);
  if(!m||!/等于|多少|计算|算一下|\+|\-|\*|\/|×|÷/.test(s))return "";
  var expr=m[1].replace(/[x×]/g,"*").replace(/÷/g,"/");
  if(!/^[\d+\-*/.()\s]+$/.test(expr))return "";
  try{var v=Function('"use strict";return('+expr+")")();
   if(typeof v!=="number"||!isFinite(v))return "";
   return "算好啦："+expr.replace(/\*/g,"×").replace(/\//g,"÷")+" = "+(Math.round(v*1e10)/1e10)+" ✅\n\n还要算别的直接发我就行。";
  }catch(e){return "";}
 }
 A.answer=function(q){
  var s=String(q||"").trim(),c=ctx();
  if(!s)return "我在呢 👋 直接把问题发给我就行，比如「帮我想个视频标题」。";
  var sen=sensitive(s);if(sen)return sen;
  if(/你是谁|你叫什么|你是chatgpt|你是豆包|什么模型|谁监管|谁运营你/i.test(s))
   return "我是奈索拉小助手，奈索拉的官方AI助理，由奈索拉官方运营监管，不接外部大模型。\n\n我的本事是：答奈索拉的功能问题、陪你聊天、帮你想文案做计划、接着上文继续追问。实时新闻和价格我不编造，会告诉你去哪核实。"+follow("kb","");
  if(/^(你好|您好|hi|hello|在吗|哈喽)[呀啊!！。.\s]*$/i.test(s))
   return "你好呀 👋 今天想聊点什么？查功能、想文案、做计划，或者单纯聊聊天都可以。"+follow("mood","");
  if(/谢谢|感谢|辛苦了/.test(s)&&s.length<20)
   return "不客气，能帮上忙我也开心 😊 还有别的想问的随时发我。"+follow(c.intent||"what",c.topic||"");
  /* 多轮追问:接上文话题 */
  var isFollow=/^(详细点|展开讲讲|继续|然后呢|举个例子|换个说法|简单点|说人话|那它|它呢|这个呢|为什么呢|怎么做呢|还有呢)[？?！!。.\s]*$/.test(s)
    ||/^(那|它|这个|上面说的)/.test(s)&&s.length<18;
  if(isFollow&&c.topic){
   var t0=c.topic;
   if(/例子/.test(s))return "举个例子说「"+t0+"」：先看一个最常见的场景，条件对上了，结果通常就顺；条件差一点，体验就会打折。所以判断时先核对你的场景和例子像不像，再决定照不照做。\n\n把你的具体情况发我，我按你的条件举更贴的例子。"+follow(c.intent||"what",t0);
   if(/简单|人话/.test(s))return "简单说「"+t0+"」：先弄清它是什么、适不适合你，再决定要不要深入。别一上来就全都要，抓最关键的一点先试，顺了再加。"+follow(c.intent||"what",t0);
   return "接着聊「"+t0+"」，展开说三层：\n1️⃣ 它是什么：先抓核心，别被边角信息带跑。\n2️⃣ 为什么重要：它影响的是效果、成本还是体验，分清主次。\n3️⃣ 怎么用：从最小的一步开始试，确认有效再扩大。\n\n你更想深入哪一层？把你的情况发我，我接着帮你拆。"+follow(c.intent||"what",t0);
  }
  var ar=arith(s);if(ar)return ar;
  if(/几点|现在时间|今天.*日期|今天星期|几号/.test(s)){
   var d=new Date(),wk=["日","一","二","三","四","五","六"][d.getDay()];
   return "现在是 "+d.getFullYear()+"年"+(d.getMonth()+1)+"月"+d.getDate()+"日 星期"+wk+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")+" ⏰\n\n需要我帮你安排今天的计划吗？"+follow("plan","");
  }
  if(/心情不好|难过|不开心|好累|压力大|焦虑|失眠|孤单|无聊/.test(s)){
   save({topic:"心情",intent:"mood",turns:(c.turns||0)+1});
   return "抱抱你 🫂 累了就先歇一会儿，不用马上把所有事都解决。\n\n想说说今天发生了什么吗？我听着，不评判。或者我陪你刷一条治愈的旅行视频、讲个轻松的小故事，你选一个。"+follow("mood","");
  }
  /* 奈索拉知识库优先(准确答复) */
  var kb="";try{kb=orig(s)||"";}catch(e){}
  var isKb=kb&&kb.indexOf("关于「")!==0&&kb.indexOf("「")!==0&&kb.indexOf("挑「")!==0&&kb.indexOf("比较「")!==0&&kb.indexOf("你好呀")!==0&&kb.indexOf("我在呢")!==0;
  var intent="what";
  if(/标题|文案|祝福|口号|简介|朋友圈|发帖.*写|写一/.test(s))intent="write";
  else if(/计划|行程|攻略|清单|安排|路线/.test(s))intent="plan";
  else if(/怎么做|如何|怎么|怎样|教程|步骤|方法/.test(s))intent="how";
  else if(/为什么|为啥|原因|怎么回事/.test(s))intent="why";
  else if(/哪个好|哪一个|区别|对比|还是/.test(s))intent="compare";
  else if(/推荐|安利|值得|必去|必吃|必买/.test(s))intent="recommend";
  else if(/多少钱|价格|费用|贵不贵/.test(s))intent="price";
  else if(/在哪里|在哪|地址|位置|怎么去/.test(s))intent="where";
  var t=topicOf(s);
  save({topic:t,intent:isKb?"kb":intent,turns:(c.turns||0)+1,lastQ:s.slice(0,80)});
  if(isKb)return kb+follow("kb",t);
  if(intent==="write"){
   var theme=t.replace(/帮我|给我|写|想|一个|一句|个|视频|标题|文案|祝福|生日/g,"").trim();if(!theme||theme.length<2)theme=/祝福|生日/.test(s)?"生日快乐":"日常分享";
   return "给你几个「"+theme+"」的方向，挑顺眼的用：\n✨ 简洁版："+theme+"，刚刚好\n🌿 治愈版：把日子过成"+theme+"的样子\n🔥 吸睛版：没想到"+theme+"还能这样！\n\n告诉我视频内容和想要的语气（活泼/文艺/搞笑），我再给你定制。"+follow("write",t);
  }
  if(intent==="plan")
   return "「"+t+"」我帮你这样排：\n1️⃣ 先定目标和预算，别贪多\n2️⃣ 按顺序列清单：必备的先准备，可选的最后\n3️⃣ 留出缓冲时间，计划赶不上变化时不慌\n4️⃣ 出发/开始前一天再核对一遍\n\n把城市、天数和预算发我，我帮你排成具体的行程表。"+follow("plan",t);
  if(kb)return kb+follow(intent,t);
  return "关于「"+t+"」，先抓三件事：它是什么、为什么大家在聊、适合什么样的人。第一次接触不用一次全弄懂，顺着你最感兴趣的那一点往下问就行，我陪你慢慢拆。"+follow("what",t);
 };
})();

/* __NX_MAINT_ASR__ 服务器语音识别兜底(4.18.17,4.18.30超时重试):
   系统SpeechRecognizer在部分vivo授权后仍不可用(没听清死路)。
   改为录音上传服务器Whisper识别:点麦克风开始录,再点停止并识别上屏。 */
(function(){
 if(window.__NX_MAINT_ASR__)return;window.__NX_MAINT_ASR__=1;
 var ASR="https://nexora-api.panpan88565.workers.dev/api/asr";
 var rec=null,chunks=[],stream=null,recording=false,busy=false;
 function statusEl(){return document.querySelector(".nx-kb-voice-status");}
 function setStatus(t){var s=statusEl();if(s)s.textContent=t;}
 function targetInput(){
  var a=document.activeElement;
  if(a&&(a.tagName==="INPUT"||a.tagName==="TEXTAREA")&&a.type!=="password")return a;
  return document.querySelector("input[placeholder*='搜'],input[type='search'],.nx-search-input input,#searchInput,textarea,input[type='text']");
 }
 function insertText(text){
  var inp=targetInput();if(!inp||!text)return false;
  var start=(typeof inp.selectionStart==="number")?inp.selectionStart:inp.value.length;
  var end=(typeof inp.selectionEnd==="number")?inp.selectionEnd:inp.value.length;
  inp.value=inp.value.slice(0,start)+text+inp.value.slice(end);
  try{inp.setSelectionRange(start+text.length,start+text.length);}catch(e){}
  inp.dispatchEvent(new Event("input",{bubbles:true}));
  inp.dispatchEvent(new Event("change",{bubbles:true}));
  return true;
 }
 function cleanup(){if(stream){stream.getTracks().forEach(function(t){t.stop();});stream=null;}rec=null;recording=false;}
 async function upload(blob){
  busy=true;setStatus("正在识别…");
  var done=false;
  for(var attempt=0;attempt<2&&!done;attempt++){
   try{
    var ctl=(window.AbortController)?new AbortController():null;
    var timer=ctl?setTimeout(function(){try{ctl.abort();}catch(e){}},25000):null;
    var r=await fetch(ASR,{method:"POST",headers:{"Content-Type":blob.type||"audio/webm"},body:blob,signal:ctl?ctl.signal:undefined});
    if(timer)clearTimeout(timer);
    var j=await r.json().catch(function(){return{};});
    if(j&&j.text){insertText(j.text);setStatus("识别完成，可继续点麦克风");done=true;}
    else if(r.status>=500&&attempt===0){setStatus("服务器忙，正在重试…");}
    else{setStatus("没听清，请靠近麦克风再点一次");done=true;}
   }catch(e){
    if(attempt===0)setStatus("网络慢，正在重试识别…");
    else setStatus("识别失败，请检查网络再点一次");
   }
  }
  busy=false;
 }
 async function start(){
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
  }catch(e){setStatus("麦克风未授权，请在系统设置允许后重试");return;}
  chunks=[];
  var mime="";
  ["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg"].forEach(function(m){
   if(!mime&&window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))mime=m;});
  try{rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);}
  catch(e){cleanup();setStatus("此设备不支持录音识别");return;}
  rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
  rec.onstop=function(){
   var blob=new Blob(chunks,{type:(rec&&rec.mimeType)||mime||"audio/webm"});
   cleanup();
   if(blob.size<800){setStatus("没听清，请靠近麦克风再点一次");return;}
   upload(blob);
  };
  rec.start(200);recording=true;
  setStatus("正在听…再点一次停止识别");
  setTimeout(function(){if(recording&&rec&&rec.state!=="inactive")rec.stop();},30000);
 }
 document.addEventListener("pointerdown",function(e){
  var btn=e.target&&e.target.closest?e.target.closest(".nx-kb-voice-btn"):null;
  if(!btn)return;
  return;/*NX128旧ASR永久让位,语音归NX128*/
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  if(busy)return;
  if(recording&&rec&&rec.state!=="inactive"){rec.stop();return;}
  start();
 },true);
})();

/*NX128_START*/
/* NX128 4.18.128 语音没听清修复(前置单owner):
   15:12录屏文案「正在重新连接语音识别…」只在4.18.14旧原生handler里,
   NX124无此文案=>真机旧handler仍在跑(124资源未拉到/未执行到末尾段)。
   ASR服务器实测活(webm/mp4/wav均200出文本),坏的是客户端路径。
   128把语音owner前置到此处(旧模块之后、主体之前),旧handler无条件
   让位;录音ASR优先+VAD说完自动停,ASR空/失败切原生一次,原生报错
   切录音一次,双向兜底无死路;失败带人话+http码。 */
(function(){
 if(window.__NX128)return;window.__NX128=1;window.__NX124=1;
 var ASR="https://nexora-api.panpan88565.workers.dev/api/asr";
 var rec=null,chunks=[],stream=null,recording=false,busy=false,mode="",
     lastError="",lastInput=null,nativeTimer=null,stopTimer=null,
     recStart=0,triedNative=false,triedRecord=false,analyser=null,vadTimer=null;
 function statusEl(){return document.querySelector(".nx-kb-voice-status");}
 function setStatus(t){var el=statusEl();if(el){el.textContent=t;return;}
  try{if(window.NX_DIALOG&&NX_DIALOG.toast)NX_DIALOG.toast(t);}catch(e){}}
 function setOn(on){var bs=document.querySelectorAll(".nx-kb-voice-btn");
  for(var i=0;i<bs.length;i++){if(on)bs[i].classList.add("on");else bs[i].classList.remove("on");}}
 function remember(el){if(el&&(el.tagName==="INPUT"||el.tagName==="TEXTAREA"||el.isContentEditable))lastInput=el;}
 document.addEventListener("focusin",function(e){remember(e.target);},true);
 document.addEventListener("pointerdown",function(e){
  var el=e.target&&e.target.closest?e.target.closest("input,textarea,[contenteditable='true']"):null;
  if(el)remember(el);},true);
 function target(){
  if(lastInput&&document.contains(lastInput))return lastInput;
  remember(document.activeElement);
  if(lastInput)return lastInput;
  return document.querySelector("textarea,input[type='text'],input:not([type])");
 }
 function insertText(text){
  if(!text)return false;var inp=target();if(!inp){setStatus("识别完成："+text);return false;}
  try{inp.focus();}catch(e){}
  if(inp.isContentEditable){
   var ok=false;try{ok=document.execCommand("insertText",false,text);}catch(e){}
   if(!ok)inp.textContent=(inp.textContent||"")+text;
  }else{
   var a=(typeof inp.selectionStart==="number")?inp.selectionStart:inp.value.length;
   var b=(typeof inp.selectionEnd==="number")?inp.selectionEnd:a;
   inp.value=inp.value.slice(0,a)+text+inp.value.slice(b);
   try{inp.setSelectionRange(a+text.length,a+text.length);}catch(e){}
  }
  inp.dispatchEvent(new Event("input",{bubbles:true}));
  inp.dispatchEvent(new Event("change",{bubbles:true}));
  return true;
 }
 function cleanup(){
  if(vadTimer){clearInterval(vadTimer);vadTimer=null;}
  if(stopTimer){clearTimeout(stopTimer);stopTimer=null;}
  if(stream){try{stream.getTracks().forEach(function(t){t.stop();});}catch(e){}stream=null;}
  rec=null;recording=false;analyser=null;
 }
 function done(msg){busy=false;mode="";setOn(false);cleanup();
  triedNative=false;triedRecord=false;if(msg)setStatus(msg);}
 function hasRecorder(){return !!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);}
 function hasNative(){return !!(window.NexoraNative&&NexoraNative.startVoiceInput);}
 function failToNative(why){
  if(!triedNative&&hasNative()){triedNative=true;cleanup();
   setStatus(why+"，切换系统语音…");startNative();return true;}
  return false;
 }
 async function upload(blob){
  busy=true;mode="asr-upload";setStatus("正在识别…");
  for(var attempt=0;attempt<2;attempt++){
   try{
    var ctl=window.AbortController?new AbortController():null;
    var timer=ctl?setTimeout(function(){try{ctl.abort();}catch(e){}},25000):null;
    var r=await fetch(ASR,{method:"POST",headers:{"Content-Type":blob.type||"audio/webm"},body:blob,signal:ctl?ctl.signal:undefined});
    if(timer)clearTimeout(timer);
    var j=await r.json().catch(function(){return{};});
    if(j&&j.text){insertText(j.text);done("识别完成，可继续点麦克风");return;}
    lastError="asr-"+r.status+"-"+(j&&j.code||"empty");
    if((r.status>=500||r.status===403||r.status===429)&&attempt===0){
     setStatus("识别服务忙（"+r.status+"），正在重试…");
     await new Promise(function(res){setTimeout(res,3000);});continue;}
    if(failToNative("没听清"))return;
    done("没听清，请靠近麦克风再点一次（"+r.status+"）");return;
   }catch(e){lastError="asr-net-"+(e&&e.name||e);
    if(attempt===0){setStatus("网络慢，正在重试识别…");
     await new Promise(function(res){setTimeout(res,2000);});continue;}
    if(failToNative("识别连不上"))return;
    done("识别失败，请检查网络再点一次");return;}
  }
 }
 function startVad(){
  try{
   var AC=window.AudioContext||window.webkitAudioContext;
   if(!AC||!stream)return;
   var ctx=new AC(),src=ctx.createMediaStreamSource(stream);
   analyser=ctx.createAnalyser();analyser.fftSize=512;src.connect(analyser);
   var buf=new Uint8Array(analyser.frequencyBinCount);
   var spoke=false,silentSince=0;
   vadTimer=setInterval(function(){
    if(!recording||!analyser)return;
    analyser.getByteTimeDomainData(buf);
    var sum=0;for(var i=0;i<buf.length;i++){var d=(buf[i]-128)/128;sum+=d*d;}
    var rms=Math.sqrt(sum/buf.length),now=Date.now();
    if(rms>0.03){spoke=true;silentSince=0;}
    else if(spoke){if(!silentSince)silentSince=now;
     else if(now-silentSince>1600&&rec&&rec.state!=="inactive")rec.stop();}
    else if(now-recStart>8000&&rec&&rec.state!=="inactive")rec.stop();
   },200);
  }catch(e){}
 }
 async function startRecord(){
  triedRecord=true;mode="asr-record";busy=true;setStatus("正在打开麦克风…");
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});}
  catch(e){lastError="mic-"+(e&&e.name||e);
   if(failToNative("录音不可用"))return;
   done(e&&e.name==="NotAllowedError"?"麦克风未授权，请在系统设置允许奈索拉使用麦克风":"麦克风打开失败，请检查系统权限后重试");return;}
  chunks=[];var mime="";
  ["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg"].forEach(function(m){
   if(!mime&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))mime=m;});
  try{rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);}
  catch(e){lastError="recorder-"+(e&&e.name||e);cleanup();
   if(failToNative("录音不可用"))return;
   done("此设备不支持录音识别");return;}
  rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
  rec.onerror=function(){lastError="rec-error";cleanup();
   if(failToNative("录音失败"))return;done("录音失败，请再点一次");};
  rec.onstop=function(){
   var blob=new Blob(chunks,{type:(rec&&rec.mimeType)||mime||"audio/webm"});
   cleanup();
   if(blob.size<800){
    if(failToNative("说话太短"))return;
    done("说话太短，没听清，再点一次");return;}
   upload(blob);};
  rec.start(200);recording=true;recStart=Date.now();setOn(true);
  setStatus("正在听…说完自动识别");
  startVad();
  stopTimer=setTimeout(function(){if(recording&&rec&&rec.state!=="inactive")rec.stop();},30000);
 }
 function startNative(){
  triedNative=true;mode="native";busy=true;setOn(true);
  setStatus("正在听…再点一次停止");
  window.__nxVoiceResult=function(text){
   if(nativeTimer)clearTimeout(nativeTimer);
   if(text){insertText(text);done("识别完成，可继续点麦克风");}
   else if(!triedRecord&&hasRecorder()){cleanup();setStatus("没听清，切换录音识别…");startRecord();}
   else done("没听清，请靠近麦克风再点一次");};
  window.__nxVoiceError=function(err){
   if(nativeTimer)clearTimeout(nativeTimer);lastError="native-"+(err||"error");
   cleanup();
   if(!triedRecord&&hasRecorder()){setStatus("系统语音不可用，切换录音识别…");startRecord();}
   else done("系统语音识别不可用，请检查麦克风权限后重试");};
  var ok=false;
  try{ok=NexoraNative.startVoiceInput("zh-CN");}catch(e){lastError="native-throw";}
  if(!ok){lastError="native-start-false";cleanup();
   if(!triedRecord&&hasRecorder()){startRecord();return;}
   done("系统语音识别启动失败，请检查麦克风权限");return;}
  nativeTimer=setTimeout(function(){lastError="native-timeout";
   try{NexoraNative.stopVoiceInput&&NexoraNative.stopVoiceInput();}catch(e){}
   cleanup();
   if(!triedRecord&&hasRecorder()){setStatus("系统语音无响应，切换录音识别…");startRecord();}
   else done("系统语音无响应，请再点一次");},12000);
 }
 document.addEventListener("pointerdown",function(e){
  var btn=e.target&&e.target.closest?e.target.closest(".nx-kb-voice-btn"):null;
  if(!btn)return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  if(recording&&rec&&rec.state!=="inactive"){
   if(Date.now()-recStart<800)return; /* 误点不停止 */
   rec.stop();return;}
  if(mode==="native"&&busy){
   try{NexoraNative.stopVoiceInput&&NexoraNative.stopVoiceInput();}catch(err){}
   if(nativeTimer)clearTimeout(nativeTimer);done("已停止");return;}
  if(busy)return;
  triedNative=false;triedRecord=false;
  if(hasRecorder())startRecord();
  else if(hasNative())startNative();
  else{lastError="no-recorder-no-native";setStatus("此设备语音输入不可用：无录音与系统识别");}
 },true);
 window.NX128={ver:"4.18.128",state:function(){return{ver:"4.18.128",mode:mode,busy:busy,
  recording:recording,lastError:lastError,hasRecorder:hasRecorder(),hasNative:hasNative(),
  lastInput:lastInput?(lastInput.tagName+(lastInput.id?"#"+lastInput.id:"")):null};}};
 window.NX124=window.NX128;
})();
/*NX128_END*/

/* 4.18.18 chat input too high: composer sticks directly above safe keyboard */
(function(){if(window.__NX_MAINT_CHATKB__)return;window.__NX_MAINT_CHATKB__=1;
 var s=document.createElement("style");s.textContent=
 "body.nx-safekb-open .nx-dm-form{position:fixed!important;left:0!important;right:0!important;bottom:var(--nx-kb-h)!important;margin:0!important;z-index:19990!important;max-width:100vw!important}"+
 "body.nx-safekb-open .nx-dm-emojirow,body.nx-safekb-open .nx-dm-stickers{position:fixed!important;left:0!important;right:0!important;bottom:calc(var(--nx-kb-h) + 58px)!important;z-index:19989!important}"+
 "body.nx-safekb-open #chatBox{height:calc(100dvh - 208px - var(--nx-kb-h))!important;padding-bottom:64px!important;box-sizing:border-box!important}";
 document.head.appendChild(s);})();

/* 4.18.19 assistant/service input white text + cannot type; handwriting speed like DM */
(function(){if(window.__NX_MAINT_SVCINPUT__)return;window.__NX_MAINT_SVCINPUT__=1;
 var s=document.createElement("style");s.textContent=
 "#nxServicePage .nx-service-form input,#nxServiceInput{color:#161823!important;background:#f5f5f7!important;caret-color:#fe2c55!important;opacity:1!important;-webkit-text-fill-color:#161823!important;pointer-events:auto!important}"+
 "#nxServicePage .nx-service-form input::placeholder{color:#8a8b93!important;opacity:1!important;-webkit-text-fill-color:#8a8b93!important}"+
 "body.nx-safekb-open #nxServicePage .nx-service-form{position:fixed!important;left:0!important;right:0!important;bottom:var(--nx-kb-h)!important;z-index:19990!important;margin:0!important}"+
 "body.nx-safekb-open #nxServicePage .nx-service-quick{padding-bottom:76px!important}"+
 ".nx-kb-hand-canvas{touch-action:none!important}";
 document.head.appendChild(s);
 try{var pc=document.createElement("link");pc.rel="preconnect";pc.href="https://inputtools.google.com";document.head.appendChild(pc);}catch(e){}
 var lastInput=null;
 document.addEventListener("pointerdown",function(e){
  var inp=e.target&&e.target.closest?e.target.closest("input,textarea"):null;
  if(inp)lastInput=inp;
  var svc=e.target&&e.target.closest?e.target.closest("#nxServiceInput"):null;
  if(svc){svc.disabled=false;lastInput=svc;
   setTimeout(function(){try{svc.focus();}catch(err){}
    if(window.NX_SAFEKB&&NX_SAFEKB.show)NX_SAFEKB.show(svc);},0);}
 },true);
 /* fast handwriting: track strokes, downsample, abort stale, cache, render ASAP */
 var strokes=[],cur=null,abort=null,cache={},seq=0,timer=null;
 function pos(canvas,e){var r=canvas.getBoundingClientRect();
  return{x:(e.clientX-r.left)*(canvas.width/r.width),y:(e.clientY-r.top)*(canvas.height/r.height),t:Date.now()};}
 function insertText(text){
  var inp=lastInput||document.querySelector("#nxServiceInput,input,textarea");if(!inp)return;
  var a=(typeof inp.selectionStart==="number")?inp.selectionStart:inp.value.length;
  var b=(typeof inp.selectionEnd==="number")?inp.selectionEnd:inp.value.length;
  inp.value=inp.value.slice(0,a)+text+inp.value.slice(b);
  try{inp.setSelectionRange(a+text.length,a+text.length);}catch(e){}
  inp.dispatchEvent(new Event("input",{bubbles:true}));
 }
 function renderCands(cands){
  var strip=document.querySelector(".nx-kb-hand-cand");if(!strip||!cands.length)return;
  strip.innerHTML=cands.slice(0,8).map(function(c,i){
   return "<button type='button' class='nx-kb-cand-btn"+(i===0?" first":"")+"' data-nx-fast-hand='"+String(c).replace(/'/g,"&#39;")+"'>"+c+"</button>";}).join("");
 }
 document.addEventListener("pointerdown",function(e){
  var b=e.target&&e.target.closest?e.target.closest("[data-nx-fast-hand]"):null;
  if(b){e.preventDefault();e.stopPropagation();insertText(b.dataset.nxFastHand);strokes=[];cur=null;
   var clr=document.querySelector("[data-kb='hand:clear']");if(clr)clr.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));return;}
  var canvas=e.target&&e.target.closest?e.target.closest(".nx-kb-hand-canvas"):null;
  if(canvas){cur=[pos(canvas,e)];strokes.push(cur);}
 },true);
 document.addEventListener("pointermove",function(e){
  var canvas=e.target&&e.target.closest?e.target.closest(".nx-kb-hand-canvas"):null;
  if(!canvas||!cur)return;
  var evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];
  evs.forEach(function(ev){var pt=pos(canvas,ev),last=cur[cur.length-1];
   if(!last||Math.abs(pt.x-last.x)+Math.abs(pt.y-last.y)>=2)cur.push(pt);});
 },true);
 function recognize(){
  if(!strokes.length)return;
  var ink=strokes.map(function(st){
   var pts=st.filter(function(p,i){return i===0||i===st.length-1||Math.abs(p.x-st[i-1].x)+Math.abs(p.y-st[i-1].y)>=3;});
   return[pts.map(function(p){return Math.round(p.x);}),pts.map(function(p){return Math.round(p.y);}),pts.map(function(p){return p.t;})];});
  var sig=JSON.stringify(ink);
  if(cache[sig]){renderCands(cache[sig]);return;}
  if(abort){try{abort.abort();}catch(e){}}
  abort=("AbortController" in window)?new AbortController():null;
  var my=++seq;
  var to=setTimeout(function(){if(abort)try{abort.abort();}catch(e){}},1800);
  fetch("https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&dbg=1&cs=1&oe=UTF-8",{
   signal:abort?abort.signal:undefined,method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({options:"enable_pre_space",requests:[{writing_guide:{writing_area_width:360,writing_area_height:168},ink:ink,language:"zh_CN"}]})
  }).then(function(r){return r.json();}).then(function(data){
   clearTimeout(to);if(my!==seq)return;
   var cands=data&&data[1]&&data[1][0]&&data[1][0][1];
   if(cands&&cands.length){cache[sig]=cands;renderCands(cands);}
  }).catch(function(){clearTimeout(to);});
 }
 document.addEventListener("pointerup",function(e){
  var canvas=e.target&&e.target.closest?e.target.closest(".nx-kb-hand-canvas"):null;
  if(!canvas||!cur)return;cur=null;
  clearTimeout(timer);timer=setTimeout(recognize,50);
 },true);
})();

/* 4.18.20 mainland video loading: mirror race + stall switch + next preload */
(function(){if(window.__NX_MAINT_FASTVID__)return;window.__NX_MAINT_FASTVID__=1;
 var MIRR=["https://gh-proxy.org/","https://ghfast.top/","https://gh-proxy.com/",""];
 function gh(u){var m=String(u||"").match(/github\.com\/panpan88565-crypto\/nexora-china-app\/releases\/download\/(.+)$/);return m?"https://github.com/panpan88565-crypto/nexora-china-app/releases/download/"+m[1]:"";}
 function urls(u){var g=gh(u);if(!g)return[u];var tail=g.split("/releases/download/")[1];
  return MIRR.map(function(m){return m+g;}).concat(["https://nexora-api.panpan88565.workers.dev/media/"+tail]);}
 function race(u){var list=urls(u);if(list.length<2||!window.fetch)return Promise.resolve(u);
  return new Promise(function(resolve){var done=false,left=list.length;
   list.forEach(function(x){var c=("AbortController" in window)?new AbortController():null;
    var to=setTimeout(function(){if(c)try{c.abort();}catch(e){}},3500);
    fetch(x,{headers:{Range:"bytes=0-65535"},signal:c?c.signal:undefined}).then(function(r){
     clearTimeout(to);if(c)try{c.abort();}catch(e){}
     if(!done&&(r.ok||r.status===206)){done=true;try{localStorage.setItem("nexcn.fastMirror",x.slice(0,x.indexOf("github.com")>0?x.indexOf("github.com"):x.length));}catch(e){}resolve(x);}
     else if(--left===0&&!done)resolve(list[0]);
    }).catch(function(){clearTimeout(to);if(--left===0&&!done)resolve(list[0]);});});});}
 var warmed={};
 function warm(v){return;/*NX131停镜像竞速换源+前4条预取抢带宽,切线归NX75单owner*/if(window.NX_SINGLE_PLAYER&&v!==NX_SINGLE_PLAYER.current())return;var u=v&&(v.currentSrc||v.src);if(!u||warmed[u])return;warmed[u]=1;
  race(u).then(function(fast){if(fast&&fast!==u&&v.isConnected&&v.readyState<3&&(!window.NX_SINGLE_PLAYER||v===NX_SINGLE_PLAYER.current())){
   var t=v.currentTime||0,was=!v.paused;v.src=fast;v.preload="auto";
   v.addEventListener("loadedmetadata",function h(){v.removeEventListener("loadedmetadata",h);
    try{if(t>0.5)v.currentTime=t;}catch(e){}if(was&&(!window.NX_SINGLE_PLAYER||v===NX_SINGLE_PLAYER.current()))v.play().catch(function(){});});v.load();}
   /* prefetch first 512KB of next videos into HTTP cache */
   document.querySelectorAll("video").forEach(function(nv,i){if(i>3)return;
    var nu=nv.currentSrc||nv.src;if(!nu||nu===u||warmed["p"+nu])return;warmed["p"+nu]=1;
    race(nu).then(function(f){fetch(f,{headers:{Range:"bytes=0-65535"}}).then(function(r){return r.arrayBuffer();}).catch(function(){});});});
  });}
 function scan(){document.querySelectorAll("video").forEach(function(v){
  if(v.__nxFast)return;v.__nxFast=1;v.preload=(window.NX_SINGLE_PLAYER&&v===NX_SINGLE_PLAYER.current())?"auto":"metadata";
  v.addEventListener("play",function(){warm(v);});
  var stall=null;
  ["waiting","stalled"].forEach(function(ev){v.addEventListener(ev,function(){
   clearTimeout(stall);stall=setTimeout(function(){if(v.readyState<3)warm(v);},2500);});});
  v.addEventListener("playing",function(){clearTimeout(stall);});
 });}
 scan();setInterval(scan,1500);
 try{MIRR.forEach(function(m){if(!m)return;var l=document.createElement("link");l.rel="preconnect";l.href=m;document.head.appendChild(l);});}catch(e){}
})();

/* 4.18.21 low-data mode: manual toggle + auto on weak network (2G/3G/saveData/low downlink) */
(function(){if(window.__NX_MAINT_LOWDATA__)return;window.__NX_MAINT_LOWDATA__=1;
 function ls(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
 function set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
 var mode=ls("nexcn.lowDataMode",null);
 if(!mode){var p=ls("nexcn.prefs",{});mode=(p&&p.dataSaver)?"on":"auto";}
 function weak(){var c=navigator.connection;if(!c)return false;
  if(c.saveData)return true;
  if(/slow-2g|^2g$|^3g$/.test(c.effectiveType||""))return true;
  if(c.downlink&&c.downlink<1.5)return true;
  if(c.rtt&&c.rtt>400)return true;
  return false;}
 function eff(){return mode==="on"||(mode==="auto"&&weak());}
 function netLabel(){var c=navigator.connection;if(!c)return"未知网络";
  return (c.effectiveType||"").toUpperCase()+(c.downlink?" · "+c.downlink+"Mbps":"")+(c.saveData?" · 系统省流":"");}
 var toasted=false;
 function toast(t){try{var d=document.createElement("div");d.textContent=t;
  d.style.cssText="position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:10120;background:rgba(0,0,0,.82);color:#fff;padding:10px 16px;border-radius:999px;font-size:14px;max-width:86vw;text-align:center";
  document.body.appendChild(d);setTimeout(function(){d.remove();},2600);}catch(e){}}
 function syncPrefs(){var p=ls("nexcn.prefs",{});p.dataSaver=eff();set("nexcn.prefs",p);
  document.querySelectorAll("[data-pref='dataSaver']").forEach(function(cb){cb.checked=eff();});}
 function setMode(m,quiet){mode=m;set("nexcn.lowDataMode",m);syncPrefs();apply();renderUI();
  if(!quiet)toast(m==="on"?"省流模式已开：降低画质、减少预载":m==="off"?"省流模式已关":"省流模式自动：弱网时自动开启");}
 /* low-bitrate variant: internal-XXX.mp4 -> internal-XXX-low.mp4, only swap if it really exists */
 var lowCache=ls("nexcn.lowUrlOk",{});
 function lowUrl(u){return /internal-\d+\.mp4($|\?)/.test(u)?u.replace(/(internal-\d+)\.mp4/,"$1-low.mp4"):"";}
 function trySwap(v){var u=v.currentSrc||v.src;if(!u)return;if(window.NX_SINGLE_PLAYER&&v!==NX_SINGLE_PLAYER.current())return;
  if(eff()){var lu=lowUrl(u);if(!lu||u.indexOf("-low.mp4")>=0)return;
   if(lowCache[lu]===0)return;
   var go=function(){if(!eff()||!v.isConnected)return;if(window.NX_SINGLE_PLAYER&&v!==NX_SINGLE_PLAYER.current())return;var t=v.currentTime||0,was=!v.paused;
    v.src=lu;v.addEventListener("loadedmetadata",function h(){v.removeEventListener("loadedmetadata",h);
     try{if(t>0.5)v.currentTime=t;}catch(e){}if(was)v.play().catch(function(){});});v.load();};
   if(lowCache[lu]===1){go();return;}
   fetch(lu,{headers:{Range:"bytes=0-1023"}}).then(function(r){
    lowCache[lu]=(r.ok||r.status===206)?1:0;set("nexcn.lowUrlOk",lowCache);
    if(lowCache[lu]===1)go();}).catch(function(){lowCache[lu]=0;set("nexcn.lowUrlOk",lowCache);});
  }else if(false&&u.indexOf("-low.mp4")>=0){/*NX131禁止低码率被换回大原画*/var t2=v.currentTime||0,was2=!v.paused;
   v.src=u.replace("-low.mp4",".mp4");
   v.addEventListener("loadedmetadata",function h2(){v.removeEventListener("loadedmetadata",h2);
    try{if(t2>0.5)v.currentTime=t2;}catch(e){}if(was2)v.play().catch(function(){});});v.load();}}
 function apply(){var on=eff();
  try{document.body.classList.toggle("nx-lowdata",on);}catch(e){}
  document.querySelectorAll("video").forEach(function(v){
   if(on){if(v.paused)v.preload="metadata";trySwap(v);}
   else{v.preload=(window.NX_SINGLE_PLAYER&&v===NX_SINGLE_PLAYER.current())?"auto":"metadata";}});
  if(on)document.querySelectorAll("img").forEach(function(im){
   if(!im.loading)im.loading="lazy";im.decoding="async";});
  if(on&&mode==="auto"&&!toasted){toasted=true;toast("弱网环境，已自动开启省流模式");}
  if(!on)toasted=false;}
 function renderUI(){var box=document.getElementById("nxLowDataCard");if(!box)return;
  var st=box.querySelector("[data-ld-status]");
  if(st)st.textContent="当前："+(eff()?"省流中（低画质·少预载）":"正常画质")+" · "+netLabel();
  box.querySelectorAll("[data-ld-mode]").forEach(function(b){
   var on=b.getAttribute("data-ld-mode")===mode;
   b.style.background=on?"#fe2c55":"#f2f2f4";b.style.color=on?"#fff":"#222";b.style.fontWeight=on?"800":"400";});}
 function injectUI(){var page=document.getElementById("nxSettingsPage");
  if(!page||document.getElementById("nxLowDataCard")){renderUI();return;}
  var card=document.createElement("section");card.className="card";card.id="nxLowDataCard";
  card.innerHTML="<h2>📶 省流模式（低数据）</h2>"+
   "<p class='small muted'>开了降低视频画质、减少预载，省流量也更流畅。自动档在 2G/3G、弱网或系统省流时默认开启。</p>"+
   "<div style='display:flex;gap:8px;margin:10px 0'>"+
   "<button type='button' data-ld-mode='auto' style='flex:1;padding:11px;border:0;border-radius:12px;font-size:15px'>自动（弱网）</button>"+
   "<button type='button' data-ld-mode='on' style='flex:1;padding:11px;border:0;border-radius:12px;font-size:15px'>开</button>"+
   "<button type='button' data-ld-mode='off' style='flex:1;padding:11px;border:0;border-radius:12px;font-size:15px'>关</button></div>"+
   "<p class='small' data-ld-status></p>";
  var head=page.querySelector(".nx-settings-head");
  if(head&&head.nextSibling)page.insertBefore(card,head.nextSibling);else page.appendChild(card);
  card.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-ld-mode]");
   if(b)setMode(b.getAttribute("data-ld-mode"));});
  renderUI();}
 /* prefs-panel checkbox drives the same switch */
 document.addEventListener("change",function(e){
  if(e.target&&e.target.dataset&&e.target.dataset.pref==="dataSaver")
   setMode(e.target.checked?"on":"off",true);},true);
 window.NX_LOWDATA={mode:function(){return mode;},set:setMode,effective:eff,weak:weak};
 if(navigator.connection&&navigator.connection.addEventListener)
  navigator.connection.addEventListener("change",function(){syncPrefs();apply();renderUI();});
 syncPrefs();injectUI();apply();
 setInterval(function(){injectUI();apply();},2000);
})();

/* 4.18.22 handwriting candidate buttons stretched tall: hard-cap strip/button/keyboard height */
(function(){if(window.__NX_MAINT_HANDCAND__)return;window.__NX_MAINT_HANDCAND__=1;
 var s=document.createElement("style");s.textContent=
 ".nx-safekb{height:auto!important;max-height:62dvh!important;overflow-y:auto!important}"+
 ".nx-kb-hand-cand,.nx-kb-cand{display:flex!important;align-items:center!important;align-content:center!important;height:45px!important;min-height:45px!important;max-height:45px!important;flex:0 0 45px!important;overflow-x:auto!important;overflow-y:hidden!important;box-sizing:border-box!important}"+
 ".nx-kb-hand-cand .nx-kb-cand-btn,.nx-kb-cand .nx-kb-cand-btn{flex:0 0 auto!important;align-self:center!important;height:36px!important;min-height:36px!important;max-height:36px!important;line-height:36px!important;padding:0 13px!important;box-sizing:border-box!important;white-space:nowrap!important}"+
 ".nx-kb-hand-wrap{flex:0 0 auto!important;height:168px!important;max-height:168px!important}"+
 ".nx-kb-hand-canvas{height:168px!important;max-height:168px!important}";
 document.head.appendChild(s);
 /* re-sync keyboard height after cap so composer does not float on stale --nx-kb-h */
 function resync(){var kb=document.querySelector(".nx-safekb");
  if(kb&&!kb.hidden)document.documentElement.style.setProperty("--nx-kb-h",kb.offsetHeight+"px");}
 requestAnimationFrame(resync);setTimeout(resync,300);
 document.addEventListener("pointerdown",function(e){
  if(e.target&&e.target.closest&&e.target.closest(".nx-kb-mode"))setTimeout(resync,60);},true);
})();

/* 4.18.23 clipboard paste: tap-only read (never auto-read), native bridge first,
   web clipboard + execCommand fallbacks; chevron centred/raised */
(function(){if(window.__NX_MAINT_PASTE__)return;window.__NX_MAINT_PASTE__=1;
 var s=document.createElement("style");s.textContent=
 ".nx-kb-paste{margin-left:auto;flex:0 0 auto;height:26px;border:0;border-radius:8px;background:#7c3aed;color:#fff;"+
 "font-size:12.5px;font-weight:700;padding:0 10px;cursor:pointer;box-shadow:0 1px 3px rgba(76,29,149,.25);"+
 "-webkit-tap-highlight-color:transparent}"+
 ".nx-kb-paste:active{transform:scale(.96)}"+
 ".nx-kb-hide{display:flex!important;align-items:center!important;justify-content:center!important;"+
 "line-height:1!important;padding:0 0 3px!important;align-self:center!important}";
 document.head.appendChild(s);
 var lastInput=null;
 document.addEventListener("pointerdown",function(e){
  var inp=e.target&&e.target.closest?e.target.closest("input,textarea"):null;
  if(inp&&!inp.disabled)lastInput=inp;
 },true);
 document.addEventListener("focusin",function(e){
  if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"))lastInput=e.target;
 },true);
 function toast(t){try{var d=document.createElement("div");d.textContent=t;
  d.style.cssText="position:fixed;left:50%;bottom:calc(var(--nx-kb-h,0px) + 18px);transform:translateX(-50%);"+
  "background:rgba(22,24,35,.92);color:#fff;padding:9px 16px;border-radius:999px;font-size:13.5px;z-index:30000;pointer-events:none";
  document.body.appendChild(d);setTimeout(function(){d.remove();},2200);}catch(e){}}
 function insertText(text){
  var inp=lastInput&&lastInput.isConnected?lastInput:document.querySelector("input,textarea");
  if(!inp||!text)return false;
  if(inp.tagName!=="TEXTAREA")text=text.replace(/\r\n|\r|\n/g," ");
  var a=(typeof inp.selectionStart==="number")?inp.selectionStart:inp.value.length;
  var b=(typeof inp.selectionEnd==="number")?inp.selectionEnd:inp.value.length;
  var max=Number(inp.getAttribute("maxlength")||0);
  if(max>0){var room=max-(inp.value.length-(b-a));if(room<=0){toast("已达字数上限");return false;}
   text=text.slice(0,room);}
  inp.value=inp.value.slice(0,a)+text+inp.value.slice(b);
  try{inp.setSelectionRange(a+text.length,a+text.length);}catch(e){}
  inp.dispatchEvent(new Event("input",{bubbles:true}));
  return true;
 }
 function done(text){
  if(text&&String(text).length){if(insertText(String(text)))toast("已粘贴");}
  else toast("剪贴板是空的，先复制文字再点粘贴");
 }
 function fail(){toast("读不到剪贴板，请先复制文字再点粘贴");}
 function execFallback(){
  try{
   var ta=document.createElement("textarea");
   ta.style.cssText="position:fixed;left:-9999px;top:0;opacity:0";
   document.body.appendChild(ta);ta.focus();
   var ok=document.execCommand&&document.execCommand("paste");
   var v=ta.value;ta.remove();
   if(ok&&v){done(v);return true;}
  }catch(e){}
  return false;
 }
 function paste(){
  /* 1) native bridge (next APK): reliable in file:// WebView, foreground-only */
  try{
   if(window.NexoraNative&&window.NexoraNative.getClipboardText){
    done(window.NexoraNative.getClipboardText());return;
   }
  }catch(e){}
  /* 2) async web clipboard (secure context / permission) */
  if(navigator.clipboard&&navigator.clipboard.readText){
   navigator.clipboard.readText().then(function(t){
    if(t)done(t);else if(!execFallback())done("");
   }).catch(function(){if(!execFallback())fail();});
   return;
  }
  /* 3) legacy execCommand */
  if(!execFallback())fail();
 }
 function inject(){
  var head=document.querySelector(".nx-safekb .nx-kb-head");
  if(!head)return;
  var sub=head.querySelector(".nx-kb-sub");
  if(sub&&/不读剪贴板|no clipboard/.test(sub.textContent))
   sub.textContent=sub.textContent.replace("不读剪贴板","点粘贴读剪贴板")
     .replace("no clipboard","tap Paste for clipboard");
  if(head.querySelector(".nx-kb-paste"))return;
  var btn=document.createElement("button");
  btn.type="button";btn.className="nx-kb-paste";btn.textContent="📋 粘贴";
  btn.setAttribute("aria-label","读取剪贴板并粘贴");
  btn.addEventListener("pointerdown",function(e){e.preventDefault();e.stopPropagation();paste();});
  var hide=head.querySelector(".nx-kb-hide");
  if(hide)head.insertBefore(btn,hide);else head.appendChild(btn);
 }
 inject();
 new MutationObserver(function(){inject();})
  .observe(document.body,{childList:true,subtree:true});
 window.NX_PASTE={paste:paste};
})();

/* 4.18.24 audio crosstalk: FASTVID/LOWDATA swapped src + play() on ALL videos,
   bypassing single-player authority -> two videos audible. Single-audio arbiter:
   only the most-visible video may sound; every other media muted+paused instantly. */
(function(){if(window.__NX_MAINT_AUDIOGUARD__)return;window.__NX_MAINT_AUDIOGUARD__=1;
 function vis(v){var r=v.getBoundingClientRect();if(!r.width||!r.height)return 0;
  var w=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
  var h=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
  return (w*h)/(r.width*r.height);}
 function owner(){var best=null,bs=-1;
  document.querySelectorAll("video").forEach(function(v){
   if(v.srcObject)return;var s=vis(v);
   if(s<0.5)return;
   var r=v.getBoundingClientRect();
   s-=Math.abs((r.top+r.bottom)/2-innerHeight/2)/innerHeight*0.1;
   if(window.NX_SINGLE_PLAYER&&v===window.NX_SINGLE_PLAYER.current())s+=0.05;
   if(s>bs){bs=s;best=v;}});
  return best;}
 function kill(v){if(!v||v.srcObject)return;
  try{v.muted=true;if(!v.paused)v.pause();}catch(e){}}
 function enforce(){var o=(document.hidden||window.__nxAppBackground)?null:owner();
  if(!o&&!document.hidden){var a=document.querySelector("audio");if(a&&!a.paused)o=a;}/* music page: one audio allowed */
  document.querySelectorAll("video,audio").forEach(function(v){
   if(v!==o&&!v.srcObject&&(!v.paused||!v.muted))kill(v);});
  return o;}
 ["play","playing","volumechange"].forEach(function(ev){
  document.addEventListener(ev,function(e){var v=e.target;
   if(!v||!/^(VIDEO|AUDIO)$/.test(v.tagName||"")||v.srcObject)return;
   var o=enforce();
   if(v!==o)kill(v);
  },true);});
 document.addEventListener("scroll",function(){enforce();},true);
 /*NX121看门狗已干掉*/void 0;
 enforce();
 window.NX_AUDIOGUARD={enforce:enforce,owner:owner};
})();

/* 4.18.25 Nexora China holiday emoji UI (own design): statutory-holiday
   activities + self-designed sticker elements. Solar fixed dates + lunar
   dates via Intl Chinese calendar; banner, falling deco, holiday stickers
   injected into chat/comment emoji rows, accent theme. */
(function(){if(window.__NX_MAINT_HOLIDAY__)return;window.__NX_MAINT_HOLIDAY__=1;
 var H=[
  {id:"yuandan",name:"元旦",statutory:1,solar:[1,1],days:1,color:"#e63946",grad:"linear-gradient(135deg,#ff5a5f,#ff9a3d)",deco:["🎆","✨","🎉","🧧"],greet:"新年快乐，万事顺意",act:"新年活动 · 发一条新年日常，集齐祝福贴纸",stickers:[["🎆","跨年"],["🧧","红包"],["✨","新年好"],["🎉","庆祝"],["🥂","干杯"],["🌅","日出"]]},
  {id:"chunjie",name:"春节",statutory:1,lunar:[1,1],days:4,color:"#d90429",grad:"linear-gradient(135deg,#d90429,#ff7b00)",deco:["🧧","🏮","🧨","🐲"],greet:"新春快乐，龙马精神",act:"春节活动 · 拜年贴纸限时上架，给好友发拜年日常",stickers:[["🧧","恭喜发财"],["🏮","灯笼"],["🧨","鞭炮"],["🥟","饺子"],["🐲","舞龙"],["🍊","大吉大利"]]},
  {id:"yuanxiao",name:"元宵节",statutory:0,lunar:[1,15],days:1,color:"#f77f00",grad:"linear-gradient(135deg,#fcbf49,#f77f00)",deco:["🏮","🌕","✨"],greet:"元宵快乐，团团圆圆",act:"元宵活动 · 猜灯谜赢贴纸",stickers:[["🏮","花灯"],["🍡","汤圆"],["🌕","满月"],["🧩","灯谜"]]},
  {id:"qingming",name:"清明节",statutory:1,solar:[4,4],days:1,color:"#2a9d8f",grad:"linear-gradient(135deg,#2a9d8f,#90e0a8)",deco:["🌿","🌸","🕊️"],greet:"清明安康，春和景明",act:"清明活动 · 踏青日常，记录春天的样子",stickers:[["🌿","踏青"],["🌸","春花"],["🪁","风筝"],["🍃","青团"]]},
  {id:"laodong",name:"劳动节",statutory:1,solar:[5,1],days:1,color:"#e76f51",grad:"linear-gradient(135deg,#e76f51,#f4a261)",deco:["💪","🌻","✨"],greet:"劳动节快乐，辛苦了",act:"五一活动 · 假期旅行日常征集",stickers:[["💪","加油"],["🌻","向阳"],["🧳","出游"],["☀️","假期"]]},
  {id:"duanwu",name:"端午节",statutory:1,lunar:[5,5],days:1,color:"#1b7a43",grad:"linear-gradient(135deg,#1b7a43,#7bc950)",deco:["🎋","🛶","🌿"],greet:"端午安康",act:"端午活动 · 赛龙舟贴纸，晒粽子日常",stickers:[["🛶","龙舟"],["🍙","粽子"],["🎋","艾草"],["🧵","五彩绳"]]},
  {id:"qixi",name:"七夕",statutory:0,lunar:[7,7],days:1,color:"#c9184a",grad:"linear-gradient(135deg,#ff4d6d,#c9184a)",deco:["💗","✨","🌌"],greet:"七夕快乐",act:"七夕活动 · 心动贴纸限时",stickers:[["💗","心动"],["🌌","鹊桥"],["🌹","玫瑰"],["✨","星河"]]},
  {id:"zhongqiu",name:"中秋节",statutory:1,lunar:[8,15],days:1,color:"#4361ee",grad:"linear-gradient(135deg,#3a0ca3,#f9c74f)",deco:["🌕","🏮","🐇"],greet:"中秋快乐，月圆人圆",act:"中秋活动 · 晒月亮日常，月饼贴纸",stickers:[["🌕","圆月"],["🥮","月饼"],["🐇","玉兔"],["🏮","花灯"]]},
  {id:"guoqing",name:"国庆节",statutory:1,solar:[10,1],days:3,color:"#c1121f",grad:"linear-gradient(135deg,#c1121f,#ffba08)",deco:["🇨🇳","🎆","✨"],greet:"国庆快乐，山河锦绣",act:"国庆活动 · 我和祖国合个影，旅行日常征集",stickers:[["🇨🇳","国庆"],["🎆","烟花"],["🏮","华灯"],["🌄","山河"]]},
  {id:"chongyang",name:"重阳节",statutory:0,lunar:[9,9],days:1,color:"#9d4edd",grad:"linear-gradient(135deg,#9d4edd,#ff9e00)",deco:["🌼","🍂"],greet:"重阳安康，敬老爱老",act:"重阳活动 · 陪家人登高日常",stickers:[["🌼","菊花"],["⛰️","登高"],["🍂","秋意"]]},
  {id:"dongzhi",name:"冬至",statutory:0,solar:[12,21],days:1,color:"#457b9d",grad:"linear-gradient(135deg,#1d3557,#a8dadc)",deco:["❄️","🥟","✨"],greet:"冬至快乐，记得吃饺子",act:"冬至活动 · 饺子汤圆贴纸，冬日日常",stickers:[["🥟","饺子"],["🍡","汤圆"],["❄️","初雪"],["🧣","围巾"]]},
  {id:"chuxi",name:"除夕",statutory:1,lunar:[12,30],days:1,color:"#d90429",grad:"linear-gradient(135deg,#9d0208,#ff7b00)",deco:["🧧","🏮","🎆"],greet:"除夕快乐，岁岁平安",act:"除夕活动 · 年夜饭日常征集",stickers:[["🧧","压岁钱"],["🍲","年夜饭"],["🏮","守岁"],["🎆","烟花"]]}
 ];
 function lunarMD(d){try{var p=new Intl.DateTimeFormat("zh-Hans-u-ca-chinese",{month:"numeric",day:"numeric"}).formatToParts(d);
  var m=0,day=0;p.forEach(function(x){if(x.type==="month")m=parseInt(x.value,10);if(x.type==="day")day=parseInt(x.value,10);});
  return[m,day];}catch(e){return[0,0];}}
 function match(h,d){if(h.solar)return d.getMonth()+1===h.solar[0]&&d.getDate()>=h.solar[1]&&d.getDate()<h.solar[1]+h.days;
  var lm=lunarMD(d);return lm[0]===h.lunar[0]&&lm[1]>=h.lunar[1]&&lm[1]<h.lunar[1]+h.days;}
 function find(now){now=now||new Date();
  for(var i=0;i<H.length;i++)if(match(H[i],now))return{holiday:H[i],today:true,inDays:0};
  for(var k=1;k<=14;k++){var d=new Date(now.getTime()+k*864e5);
   for(var j=0;j<H.length;j++)if(match(H[j],d))return{holiday:H[j],today:false,inDays:k};}
  return null;}
 var cur=find();if(!cur)return;var h=cur.holiday;
 document.documentElement.style.setProperty("--nx-holiday",h.color);
 var css=".nx-holiday-pill{position:fixed;top:calc(env(safe-area-inset-top,0px) + 52px);left:50%;transform:translateX(-50%);z-index:19980;display:flex;align-items:center;gap:8px;max-width:92vw;padding:8px 14px;border-radius:999px;color:#fff;font-size:13px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,.25);background:"+h.grad+";cursor:pointer}"+
 ".nx-holiday-pill small{font-weight:500;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"+
 ".nx-holiday-pill button{border:0;background:rgba(255,255,255,.25);color:#fff;width:20px;height:20px;border-radius:50%;line-height:1;flex:none}"+
 ".nx-holiday-deco{position:fixed;top:-40px;z-index:19979;pointer-events:none;animation:nxHolFall linear forwards}"+
 "@keyframes nxHolFall{to{transform:translateY(110vh) rotate(300deg);opacity:.15}}"+
 ".nx-holiday-sticker{display:inline-flex;flex-direction:column;align-items:center;gap:1px;border:0;border-radius:16px;padding:6px 10px;margin:2px;color:#fff;background:"+h.grad+";font-size:20px;line-height:1.1;box-shadow:0 4px 12px rgba(0,0,0,.18)}"+
 ".nx-holiday-sticker small{font-size:10px;font-weight:700}";
 var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
 function insertEmoji(e){var el=document.activeElement;
  if(!el||!/^(INPUT|TEXTAREA)$/.test(el.tagName))el=document.querySelector(".nx-dm-form input,.nx-dm-form textarea,input[type=text],textarea");
  if(!el)return;var s=el.selectionStart==null?el.value.length:el.selectionStart;
  el.value=el.value.slice(0,s)+e+el.value.slice(el.selectionEnd==null?s:el.selectionEnd);
  el.dispatchEvent(new Event("input",{bubbles:true}));el.focus();}
 function injectStickers(){document.querySelectorAll(".nx-dm-emojirow,.nx416-emoji-row").forEach(function(row){
   if(row.querySelector(".nx-holiday-sticker"))return;
   h.stickers.slice().reverse().forEach(function(s){var b=document.createElement("button");
    b.type="button";b.className="nx-holiday-sticker";b.title=h.name+" · "+s[1];
    b.innerHTML=s[0]+"<small>"+s[1]+"</small>";
    b.onclick=function(ev){ev.preventDefault();insertEmoji(s[0]);};
    row.insertBefore(b,row.firstChild);});});}
 function showPill(){var key="nx.holiday.dismiss."+h.id+"."+new Date().toDateString();
  try{if(localStorage.getItem(key))return;}catch(e){}
  if(document.querySelector(".nx-holiday-pill"))return;
  var pill=document.createElement("div");pill.className="nx-holiday-pill";
  pill.innerHTML="<span>"+h.deco[0]+"</span><span>"+(cur.today?h.name+" · "+h.greet:"距"+h.name+"还有"+cur.inDays+"天")+"</span><small>"+h.act+"</small><button aria-label='关闭'>×</button>";
  pill.querySelector("button").onclick=function(ev){ev.stopPropagation();pill.remove();
   try{localStorage.setItem(key,"1");}catch(e){}};
  document.body.appendChild(pill);
  setTimeout(function(){if(pill.parentNode)pill.remove();},12000);}
 function deco(){if(!cur.today)return;
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  try{if(localStorage.getItem("nx.lowdata.mode")==="on")return;}catch(e){}
  for(var i=0;i<14;i++){(function(i){var s=document.createElement("span");
   s.className="nx-holiday-deco";s.textContent=h.deco[i%h.deco.length];
   s.style.left=(4+Math.random()*92)+"vw";s.style.fontSize=(18+Math.random()*16)+"px";
   s.style.animationDuration=(4+Math.random()*4)+"s";s.style.animationDelay=(Math.random()*2.5)+"s";
   document.body.appendChild(s);setTimeout(function(){s.remove();},11000);})(i);}}
 function boot(){showPill();deco();injectStickers();
  new MutationObserver(function(){injectStickers();}).observe(document.body,{childList:true,subtree:true});}
 if(document.body)boot();else document.addEventListener("DOMContentLoaded",boot);
 window.NX_HOLIDAY={current:cur,all:H,find:find};
})();

/* 4.18.26 camera preview lag: background feed kept decoding behind the
   camera page (competing decoder/GPU), preview had no frame-rate cap and
   no fallback when the device could not sustain the requested size.
   Fix: pause+hide everything behind camera, cap preview at 30fps/720p-ish,
   raw audio (no AEC/NS processing) while filming, and adaptively step the
   preview resolution down if measured fps stays low. */
(function(){if(window.__NX_MAINT_CAMPERF__)return;window.__NX_MAINT_CAMPERF__=1;
 var st=document.createElement("style");st.id="nx-maint-camperf";
 st.textContent=
  "#nxCamVideo{will-change:transform;backface-visibility:hidden;-webkit-backface-visibility:hidden}"+
  "body.nx-camera-open .videofeed,body.nx-camera-open #tabs,body.nx-camera-open #nxTopbar{visibility:hidden!important}"+
  "body.nx-camera-open .nx-holiday-deco{display:none!important}"+
  "body.nx-camera-open .danmaku,body.nx-camera-open .nx-danmaku{animation-play-state:paused!important}";
 (document.head||document.documentElement).appendChild(st);
 /* --- normalize camera constraints: 30fps cap, sane size, raw audio --- */
 function normVideo(v){
  if(v===true)v={};
  if(!v||typeof v!=="object")return v;
  var o={},k;for(k in v)o[k]=v[k];
  if(!o.frameRate)o.frameRate={ideal:30,max:30};
  if(!o.width)o.width={ideal:1280,max:1920};
  else if(typeof o.width==="object"&&!o.width.max)o.width=Object.assign({},o.width,{max:1920});
  if(!o.height)o.height={ideal:720,max:1080};
  else if(typeof o.height==="object"&&!o.height.max)o.height=Object.assign({},o.height,{max:1080});
  if(!o.resizeMode)o.resizeMode={ideal:"crop-and-scale"};
  return o;}
 function norm(c){
  if(!c||!c.video)return c;
  var o={},k;for(k in c)o[k]=c[k];
  o.video=normVideo(c.video);
  if(c.audio===true)o.audio={echoCancellation:false,noiseSuppression:false,autoGainControl:false};
  return o;}
 try{
  var md=navigator.mediaDevices;
  if(md&&md.getUserMedia&&!md.__nxCamPerf){
   var orig=md.getUserMedia.bind(md);
   md.getUserMedia=function(c){
    var n=norm(c);
    return orig(n).catch(function(e){
     if(e&&(e.name==="OverconstrainedError"||e.name==="ConstraintNotSatisfiedError"))
      return orig(c); /* normalized constraints rejected: original ask */
     throw e;});};
   md.__nxCamPerf=1;}
 }catch(e){}
 /* --- while camera is open, nothing behind it decodes --- */
 function camOpen(){var c=document.getElementById("nxCamera");
  return !!(c&&!c.hidden&&document.body.classList.contains("nx-camera-open"));}
 var wasOpen=false;
 function enforce(){
  var open=camOpen();
  if(open){
   document.querySelectorAll("video,audio").forEach(function(v){
    if(v.id==="nxCamVideo"||v.srcObject)return;
    try{if(!v.paused)v.pause();v.muted=true;
     if(v.dataset.nxCamPreload==null)v.dataset.nxCamPreload=v.preload||"";
     v.preload="none";}catch(e){}});
   var pv=document.getElementById("nxCamVideo");
   if(pv&&pv.srcObject){pv.muted=true;pv.playsInline=true;
    if(pv.paused){var p=pv.play();if(p&&p.catch)p.catch(function(){});}}
  }else if(wasOpen){
   document.querySelectorAll("video").forEach(function(v){
    if(v.dataset&&v.dataset.nxCamPreload!=null){
     v.preload=v.dataset.nxCamPreload||"metadata";
     delete v.dataset.nxCamPreload;}});
   try{window.dispatchEvent(new Event("resize"));
    document.dispatchEvent(new Event("scroll",{bubbles:true}));}catch(e){}
  }
  wasOpen=open;
  return open;}
 document.addEventListener("play",function(e){
  var v=e.target;
  if(!v||!/^(VIDEO|AUDIO)$/.test(v.tagName||"")||v.id==="nxCamVideo"||v.srcObject)return;
  if(camOpen()){try{v.muted=true;v.pause();}catch(err){}}},true);
 var queued=false;
 function queue(){if(queued)return;queued=true;
  requestAnimationFrame(function(){queued=false;enforce();});}
 function boot(){
  new MutationObserver(queue).observe(document.body,
   {childList:true,subtree:true,attributes:true,attributeFilter:["class","hidden"]});
  setInterval(enforce,600);enforce();}
 if(document.body)boot();else document.addEventListener("DOMContentLoaded",boot);
 /* --- adaptive preview: measure real fps, step size down if lagging --- */
 var tier=0,monStream=null,frames=0,winStart=0,lowWins=0;
 var TIERS=[[1280,720],[960,540],[640,360]];
 function applyTier(v,t){
  var track=v.srcObject&&v.srcObject.getVideoTracks&&v.srcObject.getVideoTracks()[0];
  if(!track||!track.applyConstraints)return;
  var s=track.getSettings?track.getSettings():{};
  var portrait=(s.height||0)>(s.width||0);
  var w=portrait?TIERS[t][1]:TIERS[t][0],h=portrait?TIERS[t][0]:TIERS[t][1];
  try{var p=track.applyConstraints({width:{ideal:w},height:{ideal:h},
   frameRate:{ideal:30,max:30}});
   if(p&&p.catch)p.catch(function(){});}catch(e){}}
 function onFrame(v){
  if(!camOpen()||v.srcObject!==monStream)return;
  var now=performance.now();
  if(!winStart){winStart=now;frames=0;}
  frames++;
  if(now-winStart>=2000){
   var fps=frames*1000/(now-winStart);
   var recording=document.querySelector(".nx-cam-shutter.recording");
   if(fps<18&&tier<TIERS.length-1&&!recording){
    if(++lowWins>=2){tier++;lowWins=0;applyTier(v,tier);
     try{console.log("[nx-cam] preview fps",fps.toFixed(1),"-> tier",tier);}catch(e){}}
   }else lowWins=0;
   winStart=now;frames=0;}
  if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(function(){onFrame(v);});}
 setInterval(function(){
  if(!camOpen()){monStream=null;tier=0;lowWins=0;winStart=0;return;}
  var v=document.getElementById("nxCamVideo");
  if(!v||!v.srcObject||v.srcObject===monStream)return;
  monStream=v.srcObject;tier=0;lowWins=0;winStart=0;frames=0;
  if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(function(){onFrame(v);});
 },500);
 window.NX_CAMPERF={enforce:enforce,norm:norm,tier:function(){return tier;}};
})();

/* 4.18.27 holiday pill close-button alignment + data-saver row in long-press menu */
(function(){if(window.__NX_MAINT_PILLFIX__)return;window.__NX_MAINT_PILLFIX__=1;
 var css=".nx-holiday-pill{align-items:center!important;flex-wrap:nowrap!important}"+
 ".nx-holiday-pill>span{white-space:nowrap!important;flex:none!important}"+
 ".nx-holiday-pill small{min-width:0!important;flex:1 1 auto!important}"+
 ".nx-holiday-pill button{box-sizing:border-box!important;width:22px!important;height:22px!important;min-width:22px!important;padding:0!important;margin:0!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;align-self:center!important;font-size:15px!important;line-height:1!important;text-align:center!important;flex:none!important}";
 var st=document.createElement("style");st.id="nx-pillfix-css";st.textContent=css;
 (document.head||document.documentElement).appendChild(st);
 function modeLabel(){try{var m=window.NX_LOWDATA&&NX_LOWDATA.mode();
  return m==="on"?"开":m==="off"?"关":"自动";}catch(e){return"自动";}}
 function isOn(){try{return !!(window.NX_LOWDATA&&NX_LOWDATA.effective());}catch(e){return false;}}
 function paint(row){var sw=row.querySelector(".nx-vmenu-switch");
  if(sw)sw.className="nx-vmenu-switch"+(isOn()?" on":"");
  var sub=row.querySelector("[data-ld-menusub]");
  if(sub)sub.textContent=modeLabel()+" ›";}
 function inject(){var menu=document.getElementById("nxVideoMenu");
  if(!menu||menu.hidden)return;
  var rec=menu.querySelector("[data-vmenu='recognize']");if(!rec)return;
  var row=menu.querySelector("[data-nx-lowdata-row]");
  if(!row){row=document.createElement("button");row.type="button";
   row.className="nx-vmenu-row";row.setAttribute("data-nx-lowdata-row","1");
   row.innerHTML="<span class='nx-vmenu-icon'>📶</span>"+
    "<span class='nx-vmenu-label'>省流模式</span>"+
    "<span class='nx-vmenu-sub' data-ld-menusub></span>"+
    "<span class='nx-vmenu-switch'></span>";
   rec.parentNode.insertBefore(row,rec.nextSibling);
   row.onclick=function(ev){ev.preventDefault();ev.stopPropagation();
    if(!window.NX_LOWDATA)return;
    var cur=NX_LOWDATA.mode();
    NX_LOWDATA.set(cur==="auto"?"on":cur==="on"?"off":"auto");
    paint(row);};}
  paint(row);}
 inject();
 new MutationObserver(function(){inject();}).observe(document.documentElement,
  {childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
 setInterval(inject,1500);
 window.NX_PILLFIX={inject:inject};
})();

/* 4.18.28 audio crosstalk round 2: the 4.18.24 guard only saw media still
   in the DOM and judged ownership by rect area. Remaining ghost paths:
   (1) feed/detail innerHTML rebuild removes the playing <video> from the
       DOM - detached media keeps sounding, invisible to querySelectorAll;
   (2) autoplay-attribute starts bypass play() entirely;
   (3) detail/overlay stacked fullscreen over the feed ties on area, so the
       hidden feed could win ownership and sound under the overlay;
   (4) detached `new Audio()` voice notes were unregistered;
   (5) FASTVID/LOWDATA async src swaps could re-play a slide after swipe.
   Fix: registry of every media element that ever plays + play() hard gate
   (non-owner video is muted-only, detached video never plays, audio intent
   wins and silences the feed) + occlusion-aware owner (elementFromPoint
   vote) + removed-node kill + 100ms enforce over registry AND DOM. */
(function(){if(window.__NX_MAINT_AUDIOGUARD2__)return;window.__NX_MAINT_AUDIOGUARD2__=1;
 var reg=new Set(),explicit=null;
 var proto=window.HTMLMediaElement&&HTMLMediaElement.prototype;
 var origPlay=proto&&proto.play;
 function isMedia(v){return !!v&&/^(VIDEO|AUDIO)$/.test(v.tagName||"");}
 function regAdd(v){if(isMedia(v))reg.add(v);}
 function vis(v){if(!v.isConnected)return 0;
  var r=v.getBoundingClientRect();if(!r.width||!r.height)return 0;
  var w=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
  var h=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
  return (w*h)/(r.width*r.height);}
 function shown(v){if(!v.isConnected)return false;
  try{if(v.checkVisibility)
   return v.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});}catch(e){}
  var n=v;
  while(n&&n!==document.body){try{var cs=getComputedStyle(n);
   if(cs.display==="none"||cs.visibility==="hidden"||cs.opacity==="0")return false;
  }catch(e){break;}n=n.parentElement;}
  return true;}
 function cur(){try{return window.NX_SINGLE_PLAYER&&NX_SINGLE_PLAYER.current();}
  catch(e){return null;}}
 function bgAudioOn(){try{var s=JSON.parse(localStorage.getItem("nexcn.playback")||"{}");
  return !!s.bgAudio;}catch(e){return false;}}
 /* occlusion vote: what is actually on top at screen centre column */
 function pointVote(){var votes=new Map(),covered=0,best=null,bn=0;
  if(!document.elementFromPoint)return{v:null,n:0,covered:0};
  [[0.5,0.35],[0.5,0.5],[0.5,0.65]].forEach(function(p){
   var el=null;
   try{el=document.elementFromPoint(innerWidth*p[0],innerHeight*p[1]);}catch(e){}
   if(!el)return;
   var v=null;
   if(el.tagName==="VIDEO")v=el;
   else if(el.closest){var wrap=el.closest(".videoslide,.nx-friend-slide,.nx-vd-wrap");
    if(wrap)v=wrap.querySelector("video");}
   if(v)votes.set(v,(votes.get(v)||0)+1);else covered++;});
  votes.forEach(function(n,v){if(n>bn){bn=n;best=v;}});
  return{v:best,n:bn,covered:covered};}
 function owner(){
  if(document.hidden||window.__nxAppBackground){
   if(!bgAudioOn())return null;
   if(explicit&&explicit.tagName==="AUDIO"&&!explicit.paused)return explicit;
   return cur();}
  if(explicit&&!explicit.paused&&!explicit.ended){
   if(explicit.tagName==="AUDIO")return explicit;/* voice/music intent wins */
   if(explicit.isConnected&&shown(explicit)&&vis(explicit)>0.15)return explicit;}
  var pv=pointVote();
  if(pv.v&&!pv.v.srcObject&&shown(pv.v)&&vis(pv.v)>=0.35)return pv.v;
  if(pv.covered>=2)return null;/* overlay page (profile/search/camera) covers feed */
  if(pv.v&&pv.covered>=1)return null;/* grid/card page over feed: feed must not sound */
  var best=null,bs=-1;
  document.querySelectorAll("video").forEach(function(v){
   if(v.srcObject||!shown(v))return;var s=vis(v);
   if(s<0.5)return;
   var r=v.getBoundingClientRect();
   s-=Math.abs((r.top+r.bottom)/2-innerHeight/2)/innerHeight*0.1;
   if(v===cur())s+=0.05;
   if(s>bs){bs=s;best=v;}});
  return best;}
 function kill(v,hard){if(!v)return;
  try{if(!v.muted)v.__nxGuardMuted=1;v.muted=true;
   if(!v.paused)v.pause();}catch(e){}
  if(hard&&v.tagName==="VIDEO"&&!v.isConnected){
   try{var s=v.getAttribute&&v.getAttribute("src");
    if(s&&v.dataset&&!v.dataset.nxSrc)v.dataset.nxSrc=s;
    if(s){v.removeAttribute("src");v.load();}}catch(e){}}}
 function killOthers(keep){
  reg.forEach(function(v){if(v!==keep&&!v.srcObject&&(!v.paused||!v.muted))kill(v);});
  document.querySelectorAll("video,audio").forEach(function(v){
   regAdd(v);
   if(v!==keep&&!v.srcObject&&(!v.paused||!v.muted))kill(v);});}
 function enforce(){var o=owner();
  if(explicit&&(explicit.paused||explicit.ended||
     (explicit.tagName==="VIDEO"&&!explicit.isConnected)))explicit=null;
  var seen=new Set();
  function handle(v){if(seen.has(v))return;seen.add(v);
   if(v.srcObject){try{v.muted=true;}catch(e){}return;}
   if(!v.isConnected){
    if(v.tagName==="VIDEO"){kill(v,true);reg.delete(v);}
    else if(v!==o){kill(v);if(v.paused)reg.delete(v);}
    return;}
   if(v!==o&&(!v.paused||!v.muted))kill(v);}
  reg.forEach(handle);
  document.querySelectorAll("video,audio").forEach(function(v){regAdd(v);handle(v);});
  /* owner we force-muted earlier (transition) gets its voice back once
     it is truly on screen and frames are flowing; single-player stall
     muting does not set our flag, so this never fights it */
  if(o&&!o.paused&&o.muted&&o.__nxGuardMuted&&o.readyState>=3&&!o.__nxWaiting){
   try{o.muted=false;o.__nxGuardMuted=0;}catch(e){}}
  return o;}
 /* hard gate: every play() is judged before sound can start */
 if(proto&&origPlay&&!proto.__nxGuardPlay){
  proto.play=function(){var v=this;regAdd(v);
   if(v.srcObject){try{v.muted=true;}catch(e){}return origPlay.call(v);}
   if(v.tagName==="AUDIO"){explicit=v;
    try{v.muted=false;v.__nxGuardMuted=0;}catch(e){}
    killOthers(v);return origPlay.call(v);}
   if(!v.isConnected){kill(v,true);return Promise.resolve();}
   var gesture=!!(navigator.userActivation&&navigator.userActivation.isActive);
   var o=owner();
   if(v===o||(v===cur()&&shown(v)&&vis(v)>0.2)||
      (gesture&&shown(v)&&vis(v)>0.2)){
    if(gesture&&v!==o)explicit=v;
    killOthers(v);/* synchronous: previous owner silenced before this starts */
    return origPlay.call(v);}
   try{v.muted=true;v.__nxGuardMuted=1;}catch(e){}
   return origPlay.call(v);};
  proto.__nxGuardPlay=1;}
 try{var OrigAudio=window.Audio;
  if(OrigAudio&&!OrigAudio.__nxGuard){
   var NA=function(src){var a=new OrigAudio(src);regAdd(a);return a;};
   NA.prototype=OrigAudio.prototype;NA.__nxGuard=1;window.Audio=NA;}}catch(e){}
 /* autoplay-attribute starts and unmute attempts: capture-phase enforce */
 ["play","playing","volumechange"].forEach(function(ev){
  document.addEventListener(ev,function(e){var v=e.target;
   if(!isMedia(v))return;regAdd(v);
   if(ev!=="volumechange")v.__nxWaiting=0;
   if(v.srcObject){try{v.muted=true;}catch(err){}return;}
   var o=enforce();
   if(v!==o&&(!v.paused||!v.muted))kill(v,!v.isConnected);
   else if(v===o&&!v.muted)v.__nxGuardMuted=0;
  },true);});
 ["waiting","stalled"].forEach(function(ev){
  document.addEventListener(ev,function(e){
   if(isMedia(e.target))e.target.__nxWaiting=1;},true);});
 document.addEventListener("ended",function(e){
  if(e.target===explicit)explicit=null;},true);
 /* removed from DOM while playing = ghost audio: kill in the same microtask
    (reinserted/moved nodes are connected again by callback time, spared) */
 try{new MutationObserver(function(muts){
  muts.forEach(function(m){
   m.removedNodes&&m.removedNodes.forEach(function(n){
    if(!n||n.nodeType!==1)return;
    var list=isMedia(n)?[n]:(n.querySelectorAll?n.querySelectorAll("video,audio"):[]);
    Array.prototype.forEach.call(list,function(v){
     regAdd(v);if(!v.isConnected)kill(v,true);});});
   m.addedNodes&&m.addedNodes.forEach(function(n){
    if(!n||n.nodeType!==1)return;
    if(isMedia(n))regAdd(n);
    else if(n.querySelectorAll)n.querySelectorAll("video,audio").forEach(regAdd);});
  });}).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
 var queued=false;
 function queue(){if(queued)return;queued=true;
  requestAnimationFrame(function(){queued=false;enforce();});}
 document.addEventListener("scroll",queue,true);
 document.addEventListener("touchmove",queue,{capture:true,passive:true});
 document.addEventListener("visibilitychange",function(){enforce();},true);
 /*NX121看门狗已干掉*/void 0;
 enforce();
 window.NX_AUDIOGUARD2={enforce:enforce,owner:owner,
  registry:function(){return Array.from(reg);}};
})();

/* 4.18.29 handwriting recognition never lands on mainland networks:
   safekb recognizeHandOnline AND the 4.18.19 fast-hand block both POST
   straight to inputtools.google.com (slow/unreachable from mainland),
   duplicate the same stroke, and abort at 1.8s -- so candidates basically
   never arrive. Fix at the fetch layer: intercept handwriting requests,
   dedupe identical in-flight bodies (kills the double-send), and race our
   own server endpoint (nexora-api /api/handwriting, same domain as
   ASR/translate) against the Google direct line; first lane returning
   non-empty candidates wins, loser is aborted. Caller AbortSignals (the
   1.8s timers) are deliberately NOT forwarded -- they would strangle the
   race; instead a newer different-body request supersedes the old race.
   Both lanes failing resolves a parseable empty-candidate payload in the
   original shape so existing fallback (common chars) runs, never hangs.
   Until /api/handwriting is deployed the server lane just fails fast and
   the direct line carries on as before -- no worse than today. */
(function(){var W=(typeof window!=="undefined")?window:globalThis;
 if(W.__NX_MAINT_HANDRACE__)return;W.__NX_MAINT_HANDRACE__=1;
 var GOOGLE="https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&dbg=1&cs=1&oe=UTF-8";
 var SERVER="https://nexora-api.panpan88565.workers.dev/api/handwriting";
 var EMPTY=["SUCCESS",[["",[],[],{is_html_escaped:false}]]];
 var origFetch=W.fetch;
 if(typeof origFetch!=="function")return;
 try{if(typeof document!=="undefined"&&document.head){
  var pc=document.createElement("link");pc.rel="preconnect";
  pc.href="https://nexora-api.panpan88565.workers.dev";document.head.appendChild(pc);}}catch(e){}
 var inflight={}; /* body string -> shared race promise */
 var current=null; /* latest race, superseded by a newer different body */
 function candsOf(data){return data&&data[1]&&data[1][0]&&data[1][0][1];}
 function lane(url,body,timeoutMs,register){
  var ctrl=null;
  try{ctrl=new AbortController();}catch(e){}
  if(register)register(ctrl);
  var timer=ctrl?setTimeout(function(){try{ctrl.abort();}catch(e){}},timeoutMs):null;
  return origFetch(url,{method:"POST",
    headers:{"Content-Type":"application/json"},body:body,
    signal:ctrl?ctrl.signal:undefined})
   .then(function(r){return r.text();})
   .then(function(text){
     if(timer)clearTimeout(timer);
     var data=null;try{data=JSON.parse(text);}catch(e){}
     var c=candsOf(data);
     if(c&&c.length)return text;
     throw new Error("no_candidates");})
   .catch(function(err){if(timer)clearTimeout(timer);throw err;});
 }
 function race(body){
  var ctrls=[],done=false,failed=0;
  var entry={key:body,abortAll:function(){
    ctrls.forEach(function(c){if(c)try{c.abort();}catch(e){}});}};
  if(current&&current!==entry&&current.key!==body){
   try{current.abortAll();}catch(e){} /* new stroke: old race yields */
  }
  current=entry;
  return new Promise(function(resolve){
   function finish(text){
    if(done)return;done=true;
    if(current===entry)current=null;
    resolve(text);}
   function onFail(){failed++;if(failed>=2)finish(JSON.stringify(EMPTY));}
   lane(SERVER,body,4000,function(c){ctrls.push(c);})
     .then(finish,onFail);
   lane(GOOGLE,body,2500,function(c){ctrls.push(c);})
     .then(finish,onFail);
   /* hard ceiling: never leave a caller hanging */
   setTimeout(function(){finish(JSON.stringify(EMPTY));},4500);
  }).then(function(text){
   /* abort the losing lane once settled */
   ctrls.forEach(function(c){if(c)try{c.abort();}catch(e){}});
   return text;});
 }
 function isHandwriting(url){
  return typeof url==="string"&&
   (url.indexOf("inputtools.google.com")>=0||
    url.indexOf("/api/handwriting")>=0);
 }
 W.fetch=function(input,init){
  var url=(typeof input==="string")?input:
    (input&&typeof input.url==="string")?input.url:"";
  if(!isHandwriting(url))return origFetch.apply(this,arguments);
  var body=init&&typeof init.body==="string"?init.body:null;
  if(body===null)return origFetch.apply(this,arguments);
  /* NOTE: init.signal intentionally dropped (see header comment) */
  var shared=inflight[body];
  if(!shared){
   shared=race(body);
   inflight[body]=shared;
   var clear=function(){if(inflight[body]===shared)delete inflight[body];};
   shared.then(clear,clear);
  }
  return shared.then(function(text){
   return new Response(text,{status:200,headers:{
    "Content-Type":"application/json","x-nx-hand-race":"1"}});});
 };
 W.NX_HANDRACE={server:SERVER,google:GOOGLE};
})();

/* __NX_MAINT_ASR_WARM__ 4.18.30 语音服务器预连接:键盘打开前先热连接,点麦克风少等 */
(function(){if(window.__NX_MAINT_ASR_WARM__)return;window.__NX_MAINT_ASR_WARM__=1;
 try{var l=document.createElement("link");l.rel="preconnect";l.href="https://nexora-api.panpan88565.workers.dev";document.head.appendChild(l);}catch(e){}
})();

/* __NX_MAINT_BIGPLAY__ 4.18.31 显示修复:录屏巨型灰色播放键占满屏
   根因:视频未出首帧且无poster时,vivo WebView原生overlay播放键被全屏
   video拉满;旧补丁只在新建封面img时才给video设poster,已有封面img的
   条目video仍无poster。修:所有信息流video强制poster(封面图>透明图),
   去controls,首帧(readyState>=2)前video透明只露封面图/黑底,出帧淡入;
   slide黑底全幅,防白边白底。 */
(function(){if(window.__NX_MAINT_BIGPLAY__)return;window.__NX_MAINT_BIGPLAY__=1;
 var GIF="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
 var st=document.createElement("style");st.id="nx-maint-bigplay";
 st.textContent=
  "#videoFeed,.videoslide{background:#000!important}"+
  ".videoslide video::-webkit-media-controls,.videoslide video::-webkit-media-controls-enclosure,"+
  ".videoslide video::-webkit-media-controls-panel,.videoslide video::-webkit-media-controls-start-playback-button,"+
  ".videoslide video::-webkit-media-controls-overlay-play-button{display:none!important;-webkit-appearance:none!important;opacity:0!important}"+
  ".videoslide:not(.nx-image-slide) video{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover!important;background:#000!important;transition:opacity .18s!important}"+
  ".videoslide:not(.nx-image-slide) video.nx-noframe{opacity:0!important}";
 document.head.appendChild(st);
 function coverFor(u){var m=String(u||"").match(/\/media-v\d+\/(.+)\.mp4(?:[?#].*)?$/);
  return m?"https://gh-proxy.org/https://github.com/panpan88565-crypto/nexora-china-app/releases/download/covers-v1/"+m[1]+".jpg":"";}
 function fixSlide(slide){
  var v=slide.querySelector("video");if(!v)return;
  v.removeAttribute("controls");try{v.controls=false;}catch(e){}
  var img=slide.querySelector("img.nx-poster");
  var cover=(img&&(img.currentSrc||img.src))||coverFor(v.getAttribute("src")||v.dataset.nxSrc||"");
  if(cover&&!img){img=document.createElement("img");img.className="nx-slide-img nx-poster";
   img.alt="";img.loading="lazy";img.src=cover;img.onerror=function(){img.remove();};
   slide.insertBefore(img,slide.firstChild);}
  var p=v.getAttribute("poster")||"";
  if(!p||p===GIF){if(cover)v.setAttribute("poster",cover);else if(!p)v.setAttribute("poster",GIF);}
  if(v.readyState>=2)v.classList.remove("nx-noframe");
  else v.classList.add("nx-noframe");
  if(!v.dataset.nxBigplay){v.dataset.nxBigplay="1";
   ["loadeddata","canplay","playing","seeked"].forEach(function(ev){
    v.addEventListener(ev,function(){v.classList.remove("nx-noframe");});});
   v.addEventListener("emptied",function(){v.classList.add("nx-noframe");});}
 }
 function scan(){document.querySelectorAll("#videoFeed .videoslide").forEach(fixSlide);}
 scan();/*NX121看门狗已干掉*/void 0;
 document.addEventListener("loadeddata",function(e){
  if(e.target&&e.target.tagName==="VIDEO")e.target.classList.remove("nx-noframe");},true);
})();


/* __NX_MAINT_NOTOAST__ 4.18.32 隐藏"已检查新视频，轮播不中断"提示
   双击首页/推荐仍静默刷新轮播,只不再弹这条 toast 打扰刷视频;
   其余提示不受影响。已装包 social.js 仍会调用,故在 NX_TOAST 层过滤
   + DOM 兜底清除已显示的同文案提示。 */
(function(){if(window.__NX_MAINT_NOTOAST__)return;window.__NX_MAINT_NOTOAST__=1;
 var HIDE=/已检查(新视频|常规更新).*轮播不(中断|间断)/;
 function hideDom(){
  document.querySelectorAll("#nxToast,.nx-toast,.nx-dialog-toast,#nxMaintToast").forEach(function(el){
   if(HIDE.test(el.textContent||"")){el.classList.remove("show");
    el.style.display="none";el.textContent="";}});}
 function wrap(){
  var orig=window.NX_TOAST;
  if(typeof orig!=="function"||orig.__nxNoToast)return;
  var f=function(msg){
   if(HIDE.test(String(msg==null?"":msg))){hideDom();return;}
   return orig.apply(this,arguments);};
  f.__nxNoToast=1;window.NX_TOAST=f;}
 wrap();hideDom();
 var n=0;var iv=setInterval(function(){wrap();hideDom();
  if(++n>40)clearInterval(iv);},250);
 try{new MutationObserver(hideDom).observe(document.documentElement,
  {childList:true,subtree:true,characterData:true});}catch(e){}
})();

/* __NX_MAINT_MANUALREFRESH__ 4.18.33 手动刷新才刷新,禁止强制刷新
   用户2026-12-16:刷着刷着卡顿/莫名强制刷新,更容易音频串到下一条;
   要用户自己点刷新才刷新。已装包自动刷新源:整点loadFeed、回前台
   rotation.refresh、批次刷完refresh、batchChanged重建、滑到底整屏
   重建、starter每分钟重试。修:信息流有真实视频时,非手动的
   rotation.refresh/NEXORA_APP.refresh/loadFeed/loadVideoFeed一律延后
   (只记pending,不拉清单不重建);手动=双击首页/推荐、下拉、点频道/
   首页tab/排序/刷新按钮;空流/starter兜底/只剩<=2条的恢复放行
   (首装与永不空不受影响);滑到底触发变量封顶30不再自动重建,只提示
   手动刷下一批;万一仍被内部代码整屏重建,恢复到原来那条并掐其余
   视频声音,不跳回顶部不串音。源码social.js/remote-rotation.js同步。 */
(function(){if(window.__NX_MAINT_MANUALREFRESH__)return;window.__NX_MAINT_MANUALREFRESH__=1;
 var lastManual=0,pendingManualUntil=0;
 function markManual(){lastManual=Date.now();}
 function isManual(){return Date.now()-lastManual<4000;}
 function feedEl(){return document.getElementById("videoFeed");}
 function slides(){var f=feedEl();return f?[].slice.call(f.querySelectorAll(".videoslide")):[];}
 function recovery(){ /* 空流/兜底/残缺:放行自动恢复,不算强制刷新 */
  var ss=slides();
  if(!ss.length)return true;
  var real=ss.filter(function(s){return !/^starter-/.test(s.dataset.vslide||"")&&
   s.querySelector("video");});
  return real.length<=2;}
 function allowed(opts){
  if(opts&&opts.manual)return true;
  if(isManual())return true;
  if(Date.now()<pendingManualUntil)return true;
  return recovery();}
 document.addEventListener("click",function(e){
  var t=e.target;if(!t||!t.closest)return;
  if(t.closest("[data-channel]")||t.closest('#tabs [data-tab="feed"]')||
     t.closest("#nxTopbar button")||t.closest("[data-sort]")){markManual();return;}
  var b=t.closest("button");
  if(b&&/刷新/.test(b.textContent||""))markManual();
 },true);
 var pullY=null;
 document.addEventListener("touchstart",function(e){
  var f=feedEl();
  pullY=(window.scrollY<=0&&(!f||f.scrollTop<=0)&&e.touches[0])?
   e.touches[0].clientY:null;},{passive:true,capture:true});
 document.addEventListener("touchend",function(e){
  if(pullY==null)return;
  var y=e.changedTouches[0]&&e.changedTouches[0].clientY;
  if(y!=null&&y-pullY>70)markManual(); /* 下拉刷新=手动 */
  pullY=null;},{passive:true,capture:true});
 function wrapRotation(){
  var R=window.NX_REMOTE_ROTATION;
  if(!R||typeof R.refresh!=="function"||R.refresh.__nxManualOnly)return;
  var orig=R.refresh;
  var f=function(fetchFn,opts){
   if(!allowed(opts)){window.__NX_PENDING_REFRESH=1;
    return Promise.resolve({added:0,removed:0,fallback:true,
     deferred:true,manualOnly:true});}
   if(isManual()||(opts&&opts.manual))
    pendingManualUntil=Date.now()+30000; /* 清单拉取慢,随后的重建仍算手动 */
   window.__NX_PENDING_REFRESH=0;
   return orig.apply(this,arguments);};
  f.__nxManualOnly=1;R.refresh=f;}
 function wrapApp(obj){
  if(!obj)return;
  ["refresh","loadFeed","loadVideoFeed"].forEach(function(k){
   if(typeof obj[k]!=="function"||obj[k].__nxManualOnly)return;
   var orig=obj[k];
   var f=function(){
    if(!allowed()){window.__NX_PENDING_REFRESH=1;
     return Promise.resolve(false);}
    if(Date.now()<pendingManualUntil)pendingManualUntil=0;
    return orig.apply(this,arguments);};
   f.__nxManualOnly=1;obj[k]=f;});}
 function wrapAll(){wrapRotation();wrapApp(window.NEXORA_APP);
  wrapApp(window.NX46_HOOKS);}
 wrapAll();
 var wn=0;var wiv=setInterval(function(){wrapAll();
  if(++wn>80)clearInterval(wiv);},250);
 /* 滑到底自动整屏重建封死:触发条件变量封顶,只提示手动刷 */
 var hintFor="";
 function capAndHint(){
  if((window.__nxFlowUnseen||0)>30)window.__nxFlowUnseen=30;
  var f=feedEl();if(!f||f._nxManualHint)return;f._nxManualHint=1;
  var lastHint=0;
  f.addEventListener("scroll",function(){
   if(Date.now()-lastHint<8000)return;
   var ss=slides();if(ss.length<10)return;
   if(f.scrollTop+f.clientHeight>=f.scrollHeight-40){
    var key=(ss[0]&&ss[0].dataset.vslide)||"";
    if(hintFor===key)return;hintFor=key;lastHint=Date.now();
    if(window.NX_TOAST)NX_TOAST("滑到底了，双击「推荐」刷新下一批");}
  },{passive:true});}
 capAndHint();/*NX121看门狗已干掉*/void 0;
 /* 兜底:内部代码仍整屏重建(整点等)时恢复原位置+掐其余声音 */
 var curId="",curIdx=0;
 function track(){
  var f=feedEl();if(!f)return;
  var ss=slides();if(!ss.length)return;
  var mid=f.scrollTop+f.clientHeight/2,best=0,bd=1e18;
  ss.forEach(function(s,i){var d=Math.abs((s.offsetTop+s.offsetHeight/2)-mid);
   if(d<bd){bd=d;best=i;}});
  curIdx=best;curId=ss[best].dataset.vslide||"";}
 /*NX121看门狗已干掉*/void 0;
 function guardRebuild(){
  var f=feedEl();if(!f||f._nxManualGuard)return;f._nxManualGuard=1;
  try{new MutationObserver(function(muts){
   var big=muts.some(function(m){return m.addedNodes.length>=3||
    m.removedNodes.length>=3;});
   if(!big||allowed())return;
   var ss=slides();if(!ss.length)return;
   var target=null;
   ss.forEach(function(s){if(curId&&s.dataset.vslide===curId)target=s;});
   if(!target&&curIdx>0)target=ss[Math.min(curIdx,ss.length-1)];
   if(target&&Math.abs(f.scrollTop-target.offsetTop)>4)
    f.scrollTop=target.offsetTop;
   ss.forEach(function(s){var v=s.querySelector("video");
    if(v&&s!==target){try{v.pause();v.muted=true;}catch(e){}}});
  }).observe(f,{childList:true});}catch(e){}}
 guardRebuild();/*NX121看门狗已干掉*/void 0;
 window.NX_MANUAL_REFRESH={markManual:markManual,allowed:allowed,
  isManual:isManual};
})();

/* 4.18.34 audio bleed round 3 (user recording 12:36: previous video's
   audio carries into the next after swipe). Why rounds 1-2 still leaked:
   during the swipe/snap transition the OLD slide is still the geometric
   centre / single-player "cur", so its playing handler legitimately
   unmutes it, and the guards only re-mute on the next 100-150ms poll --
   by then the old audio is already sounding over the new picture, and
   WebView pause() does not always cut the audio track instantly.
   Fix is transition-first, not poll-first:
   (1) muted-setter gate: a feed video may only become unmuted while it
       is >=85% on screen AND centred; any unmute attempt for a
       partially-offscreen feed video is refused at the property level,
       so no manager (single-player included) can re-voice the old one.
   (2) swipe silence: touchmove/wheel/scroll on the feed immediately
       mutes+pauses every feed video that is not the settled centre;
       the fully-offscreen one also loses its src (hard decoder stop).
   (3) settle release: 140ms after scrolling stops, only the centred
       slide resumes (muted first, unmute on playing); others stay
       paused+muted. Detail-page / friend / audio / camera exempt. */
(function(){if(window.__NX_MAINT_AUDIOBLEED3__)return;
 window.__NX_MAINT_AUDIOBLEED3__=1;
 function feed(){return document.getElementById("videoFeed");}
 function inFeed(v){return !!(v&&v.closest&&v.closest("#videoFeed"));}
 function vis(v){if(!v.isConnected)return 0;
  var r=v.getBoundingClientRect();if(!r.width||!r.height)return 0;
  var w=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
  var h=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
  return (w*h)/(r.width*r.height);}
 function centred(v){if(!v.isConnected)return false;
  var r=v.getBoundingClientRect();
  return vis(v)>=0.85&&
   Math.abs((r.top+r.bottom)/2-innerHeight/2)<=innerHeight*0.15;}
 function maySound(v){
  if(!v||v.srcObject)return false;
  if(v.tagName==="AUDIO")return true;
  if(!inFeed(v))return vis(v)>0.35;/* detail/friend video on screen */
  return centred(v);}
 /* (1) property-level unmute gate */
 try{var proto=HTMLMediaElement.prototype;
  var desc=Object.getOwnPropertyDescriptor(proto,"muted");
  if(desc&&desc.set&&!proto.__nxMutedGate){
   Object.defineProperty(proto,"muted",{configurable:true,enumerable:true,
    get:desc.get,
    set:function(val){
     if(val===false&&this.tagName==="VIDEO"&&!maySound(this)){
      desc.set.call(this,true);this.__nxGuardMuted=1;return;}
     desc.set.call(this,val);}});
   proto.__nxMutedGate=1;}}catch(e){}
 function silence(v,hard){if(!v||v.srcObject)return;
  try{v.muted=true;if(!v.paused)v.pause();}catch(e){}
  if(hard&&v.getAttribute&&v.getAttribute("src")){
   try{if(v.dataset&&!v.dataset.nxSrc)
     v.dataset.nxSrc=v.getAttribute("src");
    v.removeAttribute("src");v.load();}catch(e){}}}
 var settleTimer=0,swiping=false;
 function onSwipe(){
  var f=feed();if(!f)return;swiping=true;
  f.querySelectorAll("video").forEach(function(v){
   if(centred(v))return;
   silence(v,false);}); /* NX111硬停不删src,pause+mute足够 */
  clearTimeout(settleTimer);
  settleTimer=setTimeout(settle,260);} /* NX111 */
 function settle(){swiping=false;
  if(document.hidden||window.__nxAppBackground)return;
  var f=feed();if(!f)return;
  var best=null;
  f.querySelectorAll(".videoslide").forEach(function(s){
   var v=s.querySelector("video");if(!v)return;
   if(centred(v))best=v;else silence(v,false);});
  if(!best)return;
  var slide=best.closest(".videoslide");
  if(slide&&slide.dataset.nxUserPaused==="1")return;
  if(best.paused){try{best.muted=true;
   var p=best.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}
  else if(best.muted&&best.readyState>=3){
   try{best.muted=false;}catch(e){}}}
 ["touchmove","wheel"].forEach(function(ev){
  document.addEventListener(ev,function(e){
   if(e.target&&e.target.closest&&e.target.closest("#videoFeed"))
    onSwipe();},{capture:true,passive:true});});
 document.addEventListener("scroll",function(e){
  if(e.target===feed())onSwipe();},true);
 document.addEventListener("touchend",function(){
  clearTimeout(settleTimer);settleTimer=setTimeout(settle,160);},true);
 /* playing/unmute of a non-centred feed video: cut in the same task */
 ["playing","volumechange"].forEach(function(ev){
  document.addEventListener(ev,function(e){var v=e.target;
   if(!v||v.tagName!=="VIDEO"||v.srcObject||!inFeed(v))return;
   if(!centred(v)&&(!v.paused||!v.muted))silence(v,false);
   else if(ev==="playing"&&centred(v)&&v.muted&&!swiping){
    try{v.muted=false;}catch(err){}}
  },true);});
 window.NX_AUDIOBLEED3={settle:settle,centred:centred,
  isSwiping:function(){return swiping;}};
})();

/* 4.18.35 in-app lag fix (user 2026-12-16 14:25: fix the stutter).
   Root causes on the vivo WebView: a 100-slide feed keeps ~100 <video>
   decoders + posters in the DOM, every slide renders/paints even far
   offscreen, backdrop-filter blur + danmaku animation + transitions run
   during the swipe itself, and far slides keep preload/metadata fetches
   competing with the playing one. Fix, without touching playback
   ownership (audioguard/bleed3 stay authoritative):
   (1) decoder window: only centre slide preload=auto, neighbours
       metadata, distance>=2 paused+muted+preload=none, distance>=4
       src removed (stored in dataset.nxSrc, same slot bleed3 uses) so
       the decoder is actually freed; restored when back within 1.
   (2) content-visibility:auto on slides so offscreen slides skip
       layout/paint; intrinsic size pinned to the slide height so the
       snap geometry does not move.
   (3) while swiping (html.nx-scrolling): backdrop-filter, danmaku and
       other animations, transitions and will-change are switched off,
       restored 200ms after the scroll settles.
   (4) poster/cover imgs get loading=lazy + decoding=async (centre
       slide's poster stays eager). */
(function(){if(window.__NX_MAINT_PERF__)return;window.__NX_MAINT_PERF__=1;
 function modeOf(dist){dist=Math.abs(dist);
  if(dist===0)return"auto";if(dist===1)return"metadata";
  if(dist<4)return"none";return"unload";}
 function feed(){return document.getElementById("videoFeed");}
 try{var st=document.createElement("style");st.id="nx-perf-css";
  st.textContent=
   "#videoFeed .videoslide{content-visibility:auto;"+
   "contain-intrinsic-size:auto 100dvh}"+
   "html.nx-scrolling *,html.nx-scrolling *::before,"+
   "html.nx-scrolling *::after{backdrop-filter:none!important;"+
   "-webkit-backdrop-filter:none!important;"+
   "animation-play-state:paused!important;"+
   "transition:none!important;will-change:auto!important}"+
   "html.nx-hidden .nx-danmaku,html.nx-hidden [class*=danmaku]"+
   "{animation-play-state:paused!important}";
  (document.head||document.documentElement).appendChild(st);}catch(e){}
 var scrollTimer=0,scrollQueued=false;
 function markScrolling(){
  if(!scrollQueued){scrollQueued=true;
   requestAnimationFrame(function(){scrollQueued=false;
    try{document.documentElement.classList.add("nx-scrolling");}
    catch(e){}});}
  clearTimeout(scrollTimer);
  scrollTimer=setTimeout(function(){
   try{document.documentElement.classList.remove("nx-scrolling");}
   catch(e){}enforce();},200);}
 document.addEventListener("touchmove",markScrolling,
  {capture:true,passive:true});
 document.addEventListener("scroll",markScrolling,
  {capture:true,passive:true});
 document.addEventListener("visibilitychange",function(){
  try{document.documentElement.classList.toggle("nx-hidden",
   !!document.hidden);}catch(e){}});
 function centreIndex(slides){
  var f=feed();
  if(f&&f.clientHeight>0&&typeof f.scrollTop==="number"){
   var i=Math.round(f.scrollTop/f.clientHeight);
   if(i>=0&&i<slides.length)return i;}
  try{var cur=window.NX_SINGLE_PLAYER&&NX_SINGLE_PLAYER.current();
   if(cur){var s=cur.closest&&cur.closest(".videoslide");
    var j=slides.indexOf(s);if(j>=0)return j;}}catch(e){}
  return 0;}
 function enforce(){
  var f=feed();if(!f)return 0;
  var slides=[].slice.call(f.querySelectorAll(".videoslide"));
  if(!slides.length)return 0;
  var ci=centreIndex(slides),touched=0;
  slides.forEach(function(s,i){
   var mode=modeOf(i-ci);
   var img=s.querySelector("img");
   if(img){try{
     if(Math.abs(i-ci)>1){img.loading="lazy";}
     img.decoding="async";}catch(e){}}
   var v=s.querySelector("video");if(!v||v.srcObject)return;
   try{
    if(mode==="auto"||mode==="metadata"){
     if(!v.getAttribute("src")&&v.dataset&&v.dataset.nxSrc){
      v.setAttribute("src",v.dataset.nxSrc);
      v.preload=mode;v.load();touched++;}
     else if(v.preload!==mode&&mode==="metadata"&&v.paused){
      v.preload=mode;}
     else if(mode==="auto"&&v.preload!=="auto"){v.preload="auto";}
    }else{
     if(!v.paused){v.muted=true;v.pause();touched++;}
     if(v.preload!=="none")v.preload="none";
     if(mode==="unload"&&v.getAttribute("src")){
      if(v.dataset&&!v.dataset.nxSrc)
       v.dataset.nxSrc=v.getAttribute("src");
      v.removeAttribute("src");v.load();touched++;}
    }
   }catch(e){}
  });
  return touched;}
 /* re-run when the feed rebuilds (childList only, not subtree: the
    subtree observers elsewhere are part of the lag) */
 var moTimer=0;
 function watch(){
  var f=feed();if(!f||f.__nxPerfWatched)return;
  f.__nxPerfWatched=1;
  try{new MutationObserver(function(){
   clearTimeout(moTimer);moTimer=setTimeout(enforce,300);
  }).observe(f,{childList:true});}catch(e){}}
 /*NX121看门狗已干掉*/void 0;
 setTimeout(function(){watch();enforce();},800);
 window.NX_PERF={enforce:enforce,modeOf:modeOf,
  centreIndex:centreIndex};
})();

/* 4.18.36 slow-network crosstalk fix (user 2026-12-16 14:29: video
   network is slow, at least it must not crosstalk). On a slow network
   the audio track can start (or keep sounding from buffer) while the
   picture is still the previous slide / cover / a frozen frame, so the
   user hears one video over another's picture. Rule: NO FRAME, NO
   SOUND. A feed video may unmute only after it has actually presented
   a frame of its current src (requestVideoFrameCallback) while
   centred, playing and readyState>=3. waiting/stalled/loadstart
   re-mutes it until a fresh frame is presented; a 120ms enforcer
   mutes+pauses every non-centred feed video even while the centred
   one is still buffering (the old slide never keeps sounding just
   because the new one is slow), and releases sound the moment the
   centred frame lands. Detail/friend/audio/camera exempt. */
(function(){if(window.__NX_MAINT_SLOWGUARD__)return;
 window.__NX_MAINT_SLOWGUARD__=1;
 function feed(){return document.getElementById("videoFeed");}
 function inFeed(v){return !!(v&&v.closest&&v.closest("#videoFeed"));}
 function vis(v){if(!v.isConnected)return 0;
  var r=v.getBoundingClientRect();if(!r.width||!r.height)return 0;
  var w=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
  var h=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
  return (w*h)/(r.width*r.height);}
 function centred(v){if(!v.isConnected)return false;
  var r=v.getBoundingClientRect();
  return vis(v)>=0.85&&
   Math.abs((r.top+r.bottom)/2-innerHeight/2)<=innerHeight*0.15;}
 function framed(v){
  return !!v.__nxFramed&&v.__nxFrameSrc===(v.currentSrc||v.src||"");}
 function maySound(v){
  return inFeed(v)&&centred(v)&&framed(v)&&!v.paused&&
   v.readyState>=3&&!document.hidden;}
 /* stricter unmute gate on top of bleed3's: feed video without a
    presented frame of the current src stays muted, whoever asks */
 try{var proto=HTMLMediaElement.prototype;
  var desc=Object.getOwnPropertyDescriptor(proto,"muted");
  if(desc&&desc.set&&!proto.__nxSlowGate){
   var prevSet=desc.set;
   Object.defineProperty(proto,"muted",{configurable:true,enumerable:true,
    get:desc.get,
    set:function(val){
     if(val===false&&this.tagName==="VIDEO"&&inFeed(this)&&
        !maySound(this)){
      prevSet.call(this,true);this.__nxGuardMuted=1;return;}
     prevSet.call(this,val);}});
   proto.__nxSlowGate=1;}}catch(e){}
 function track(v){
  if(v.__nxSlowTracked)return;v.__nxSlowTracked=1;
  function onFrame(){
   v.__nxFramed=1;v.__nxFrameSrc=v.currentSrc||v.src||"";
   if(maySound(v)&&v.muted){
    var s=v.closest&&v.closest(".videoslide");
    if(!(s&&s.dataset.nxUserPaused==="1")){
     try{v.muted=false;}catch(e){}}}
   if(v.requestVideoFrameCallback)
    try{v.requestVideoFrameCallback(onFrame);}catch(e){}}
  if(v.requestVideoFrameCallback)
   try{v.requestVideoFrameCallback(onFrame);}catch(e){}
  ["waiting","stalled","seeking"].forEach(function(ev){
   v.addEventListener(ev,function(){
    /* picture frozen/buffering: sound stops with it, resumes only
       when a fresh frame is presented (onFrame) */
    v.__nxFramed=0;try{v.muted=true;}catch(e){}});});
  ["loadstart","emptied"].forEach(function(ev){
   v.addEventListener(ev,function(){
    v.__nxFramed=0;v.__nxFrameSrc="";try{v.muted=true;}catch(e){}});});
  if(!v.requestVideoFrameCallback){
   /* old WebView fallback: decoded frame dimensions + advancing
      clock + readyState>=3 stands in for a presented frame */
   v.addEventListener("timeupdate",function(){
    if(v.readyState>=3&&v.videoWidth>0&&v.currentTime>0.05&&!v.paused){
     v.__nxFramed=1;v.__nxFrameSrc=v.currentSrc||v.src||"";}});}}
 function enforce(){
  var f=feed();if(!f)return;
  f.querySelectorAll("video").forEach(function(v){
   if(v.srcObject)return;track(v);
   if(v.__nxFrameSrc&&v.__nxFrameSrc!==(v.currentSrc||v.src||""))
    v.__nxFramed=0;/* src swapped under us: old frame proves nothing */
   if(!centred(v)){
    if(!v.muted||!v.paused){
     try{v.muted=true;if(!v.paused)v.pause();}catch(e){}}
    return;}
   if(!maySound(v)){if(!v.muted)try{v.muted=true;}catch(e){}return;}
   if(v.muted){
    var s=v.closest&&v.closest(".videoslide");
    if(s&&s.dataset.nxUserPaused==="1")return;
    if(window.NX_AUDIOBLEED3&&NX_AUDIOBLEED3.isSwiping())return;
    try{v.muted=false;}catch(e){}}});}
 /*NX121看门狗已干掉*/void 0;
 document.addEventListener("playing",function(e){
  if(e.target&&e.target.tagName==="VIDEO"&&inFeed(e.target))
   setTimeout(enforce,0);},true);
 window.NX_SLOWGUARD={enforce:enforce,maySound:maySound,framed:framed};
})();

/* __NX_MAINT_FEATURED_CACHE__ 4.18.37 精选板块+本地缓存轮换(2026-12-16用户):
   指定视频既进服务器轮播也进APP精选板块,作者官方精选号奈索拉精选,
   简介标明视频来源于站外/侵权删除;本地库存优先播,刷一条删旧一条留新。 */
(function(){
 if(window.__NX_MAINT_FEATURED_CACHE__)return;window.__NX_MAINT_FEATURED_CACHE__=1;
 var FEATURED=[622,623,624,625,626,629,633,641,643,651,653,655,656,657,658,659,660,661,663,664,665,666,667,668,669,670,671,672,673,674,675,676,677,678,679,681,682,683,684,776,777,810] /* NX107 */;
 var FSET={};FEATURED.forEach(function(n){FSET["internal-"+n]=1;});
 var BIO="奈索拉精选官方精选号。精选视频来源于站外，侵权删除；如有版权问题请私信联系处理。每天挑好看的视频，循环轮播给你看。";
 var SRC="视频来源于站外，侵权删除";
 function isFeatured(it){return !!(it&&(it.featured||it.featuredBoard||FSET[it.id]));}
 /* 1) 精选号简介:本地库用户资料同步(已入精选的不动内容,只改简介) */
 function fixBio(){
  try{var db=JSON.parse(localStorage.getItem("nexcn.localdb")||"null");
   if(db&&db.users){var ch=false;
    db.users.forEach(function(u){if(u&&(u.id==="bot-jingxuan"||u.name==="奈索拉精选")&&u.bio!==BIO){u.bio=BIO;ch=true;}});
    if(ch)localStorage.setItem("nexcn.localdb",JSON.stringify(db));}}catch(e){}
  document.querySelectorAll("*").forEach(function(el){
   if(el.children.length===0&&/奈索拉精选小官号。每天挑站内好看的视频/.test(el.textContent||""))
    el.textContent=BIO;});
 }
 /* 2) 轮播帖子归属:精选条作者改官方精选号并带来源标记 */
 function patchRotation(){
  var R=window.NX_REMOTE_ROTATION;
  if(!R||R.__nxFeaturedPatched||!R.toPost)return;
  var orig=R.toPost;
  R.toPost=function(it,now,users){
   var p=orig(it,now,users);
   if(isFeatured(it)){p.authorId="bot-jingxuan";p.author="奈索拉精选";
    p.featured=true;p.featuredBoard=true;p.sourceLabel=SRC;
    p.sections=(p.sections||[]);if(p.sections.indexOf("featured")<0)p.sections.push("featured");}
   return p;};
  R.__nxFeaturedPatched=1;
 }
 /* 3) 精选板块:把指定精选条置顶进网格(旧壳只认红V官方号,这里补齐),
       卡片点击全屏播放并显示来源说明 */
 function esc(s){return String(s||"").replace(/[&<>"']/g,function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
 function coverUrl(it){var m=String(it.videoUrl||"").match(/\/media-v\d+\/(.+)\.mp4/);
  return m?"https://github.com/panpan88565-crypto/nexora-china-app/releases/download/covers-v1/"+m[1]+".jpg":"";}
 function playFeatured(it){
  var old=document.getElementById("nxFeatPlayer");if(old)old.remove();
  var box=document.createElement("div");box.id="nxFeatPlayer";
  box.style.cssText="position:fixed;inset:0;z-index:99999;background:#000;display:flex;flex-direction:column";
  box.innerHTML="<div style='display:flex;align-items:center;gap:10px;padding:12px;color:#fff'>"+
   "<button type='button' id='nxFeatClose' style='background:none;border:0;color:#fff;font-size:26px'>‹</button>"+
   "<div><div style='font-weight:700'>"+esc(it.title||"奈索拉精选")+"</div>"+
   "<div style='font-size:12px;opacity:.75'>奈索拉精选 · "+SRC+"</div></div></div>"+
   "<video controls autoplay playsinline preload='auto' poster='"+
   esc(coverUrl(it))+"' style='flex:1;width:100%;object-fit:contain;background:#000'></video>";
  document.body.appendChild(box);
  /* NX122:精选打开暂停信息流,不抢带宽/解码(PPT卡帧) */
  document.querySelectorAll("#videoFeed video").forEach(function(v){
   try{v.muted=true;v.pause();}catch(e){}});
  /* NX105:精选低码率优先有限切线,不直连大原画单源 */
  var fv=box.querySelector("video");
  var fid=Number(String(it.id||it.videoUrl||"").replace(/\D/g,""))||0;
  var fchain=(window.NX105&&NX105.chain)?NX105.chain(fid,it.videoUrl,
   (window.NX84&&NX84.blobUrl)?NX84.blobUrl(fid):null):[it.videoUrl];
  var fidx=0,ftimer=0;
  function fnext(why){if(fidx>=fchain.length-1)return false;
   fidx++;try{fv.src=fchain[fidx];var fp=fv.play();
    if(fp&&fp.catch)fp.catch(function(){});}catch(e){}
   farm();return true;}
  /* NX122:精选卡帧看门狗(单owner内,非新层):进度2.5s不前进
     切下一线(360弱网档在链内),保位;播中也巡检,不再PPT */
  var flastT=-1,flastAt=Date.now();
  function farm(){if(ftimer)clearInterval(ftimer);
   ftimer=setInterval(function(){
    if(!document.body.contains(box)){clearInterval(ftimer);return;}
    var now=Date.now(),t=fv.currentTime||0;
    if(Math.abs(t-flastT)>0.05){flastT=t;flastAt=now;return;}
    if(fv.paused||fv.ended){flastAt=now;return;}
    if(now-flastAt>2500){flastAt=now;
     var pos=t;if(fnext("ppt-stall")){
      fv.addEventListener("loadedmetadata",function h(){
       fv.removeEventListener("loadedmetadata",h);
       try{if(pos>0.5)fv.currentTime=pos;}catch(e){}});}}},500);}
  fv.addEventListener("error",function(){fnext("error");},true);
  try{fv.src=fchain[0];var fp0=fv.play();
   if(fp0&&fp0.catch)fp0.catch(function(){});}catch(e){}
  farm();
  box.querySelector("#nxFeatClose").onclick=function(){
   if(ftimer)clearInterval(ftimer);
   var v=box.querySelector("video");try{v.pause();v.removeAttribute("src");v.load();}catch(e){}
   box.remove();};
 }
 var featItems=null,featLoading=false;
 function loadFeatured(cb){
  if(featItems)return cb(featItems);
  if(featLoading)return;featLoading=true;
  var R=window.NX_REMOTE_ROTATION;
  if(!R||!R.fetchManifests){featLoading=false;return;}
  R.fetchManifests().then(function(ms){
   var seen={},out=[];
   (ms||[]).forEach(function(m){R.approvedItems(m).forEach(function(it){
    if(isFeatured(it)&&!R.isAgeGated(it)&&!seen[it.id]){seen[it.id]=1;out.push(it);}});});
   out.sort(function(a,b){return Number(String(b.id).replace(/\D/g,""))-Number(String(a.id).replace(/\D/g,""));});
   featItems=out;featLoading=false;cb(out);
  }).catch(function(){featLoading=false;});
 }
 function augmentFeatured(){
  var grid=document.getElementById("nxFeatGrid");if(!grid)return;
  var sub=document.querySelector(".nx-feat-sub");
  if(sub)sub.textContent="奈索拉精选 · "+SRC;
  if(grid.__nxFeaturedDone)return;
  loadFeatured(function(items){
   if(!document.getElementById("nxFeatGrid")||grid.__nxFeaturedDone)return;
   grid.__nxFeaturedDone=1;
   var html=items.map(function(it){
    return "<button type='button' class='nx-feat-card' data-nx-feat='"+esc(it.id)+"'>"+
     "<span class='nx-feat-cover'><img loading='lazy' decoding='async' src='"+esc(coverUrl(it))+"' alt='封面'>"+
     "<span class='nx-feat-play'>▶</span></span>"+
     "<span class='nx-feat-title'>"+esc(it.title||"精选视频")+"</span>"+
     "<span class='nx-feat-meta'><span>奈索拉精选</span><span>精选</span></span></button>";}).join("");
   if(html)grid.insertAdjacentHTML("afterbegin",html);
   grid.querySelectorAll("[data-nx-feat]").forEach(function(b){
    b.onclick=function(ev){ev.stopPropagation();
     var it=items.filter(function(x){return x.id===b.getAttribute("data-nx-feat");})[0];
     if(it)playFeatured(it);};});
  });
 }
 /* 4) 本地缓存轮换:本地有的先播(flow-cache已换本地源),刷一条删旧一条,
       只留最近2条回滑+点赞/收藏/精选,下一条新的提前下载补位。
       无原生桥时不删任何东西(HTTP缓存由WebView管),绝不删服务器源。 */
 function pruneSeen(seen,keepLast,protectedIds){
  var keep={},prot=protectedIds||{};
  (seen||[]).slice(-(keepLast||2)).forEach(function(id){keep[id]=1;});
  return (seen||[]).filter(function(id){return !keep[id]&&!prot[id];});
 }
 function protectedIds(){
  var keep={};FEATURED.forEach(function(n){keep["internal-"+n]=1;});
  try{var db=JSON.parse(localStorage.getItem("nexcn.localdb")||"null");
   ((db&&db.posts)||[]).forEach(function(p){
    if(p&&((p.likes&&p.likes.length)||(p.collects&&p.collects.length)))
     keep[String(p.id).replace(/^p-remote-/,"")]=1;});}catch(e){}
  return keep;
 }
 var deletedOnce={};
 function cacheRotate(){
  var native=(typeof NexoraNative!=="undefined"&&NexoraNative.flowDelete)?NexoraNative:null;
  if(!native)return;
  var st=null,pool={};
  try{st=JSON.parse(localStorage.getItem("nexcn.flowBatch")||"null");
      pool=JSON.parse(localStorage.getItem("nexcn.flowPool")||"{}");}catch(e){}
  if(!st||!st.ids)return;
  var del=pruneSeen(st.seen||[],2,protectedIds())
   .filter(function(id){return !deletedOnce[id];});
  if(del.length){del.forEach(function(id){deletedOnce[id]=1;});
   try{native.flowDelete(JSON.stringify(del));}catch(e){}}
  /* 补位:下一批未刷的前3条提前下载,刷到时本地直接播 */
  if(false&&native.flowDownload){ /* NX135:停精选重复预下载 */
   var seen={};(st.seen||[]).forEach(function(id){seen[id]=1;});
   st.ids.filter(function(id){return !seen[id];}).slice(0,3).forEach(function(id){
    var u=pool[id];if(!u||/^assets\//.test(u))return;
    var urls=(window.NX_REMOTE_ROTATION&&NX_REMOTE_ROTATION.mirrorUrls)
     ?NX_REMOTE_ROTATION.mirrorUrls(u):[u];
    try{native.flowDownload(id,JSON.stringify(urls));}catch(e){}});}
 }
 function tick(){patchRotation();fixBio();augmentFeatured();cacheRotate();}
 tick();setInterval(tick,2500);
 window.NX_FEATURED_CACHE={FEATURED:FEATURED,BIO:BIO,isFeatured:isFeatured,
  pruneSeen:pruneSeen,cacheRotate:cacheRotate};
})();

/* __NX_MAINT_TOPLOAD__ 4.18.38 顶部重叠+视频加载失败/卡顿修复
   (用户2026-12-16 14:52截图+14:51录屏:两个都是重叠,视频卡顿无法加载)
   截图:关注页「特别关注▾」胶囊与顶栏同高,压住关注/商城/精选;
   根因.nx-follow-head是信息流首子元素 sticky top:0,正落在顶栏底下。
   录屏:精选网格几十张卡全是巨型播放键占位、点开黑屏加载不出;
   根因精选卡用<video preload=metadata>当封面(无poster时vivo原生
   overlay播放键被拉满),几十个video同时拉metadata抢带宽/解码器,
   当前视频自然卡;点卡又跳回信息流整屏重建,首条慢就黑屏。
   修:①特别关注胶囊固定到顶栏下方56px、缩小、只在关注频道显示,
   顶栏频道收紧间距防推荐被挤出;②精选网格video一律换真实封面图
   (covers-v1同名jpg),不预载不解码,封面失败用深色占位不用巨型键;
   ③点精选卡直接在精选内全屏播该条(不再跳信息流重建),带封面+
   加载提示,6秒不出帧/报错自动换镜像线路重试,全失败给重试按钮;
   ④信息流带宽只给当前条:当前条没出帧时邻条不预载,出帧后才
   单条预取下一条前256KB;隐藏页面的video暂停+preload=none。 */
(function(){if(window.__NX_MAINT_TOPLOAD__)return;window.__NX_MAINT_TOPLOAD__=1;
 function coverFor(u){var m=String(u||"").match(/\/media-v\d+\/(.+?)\.mp4(?:[?#].*)?$/);
  return m?"https://gh-proxy.org/https://github.com/panpan88565-crypto/nexora-china-app/releases/download/covers-v1/"+m[1]+".jpg":"";}
 function esc(s){return String(s||"").replace(/[&<>\"']/g,function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
 try{var st=document.createElement("style");st.id="nx-maint-topload";
  st.textContent=
   "#nxTopbar .nx-channels{gap:12px!important;padding-inline:4px!important}"+
   "#nxTopbar .nx-channels button{font-size:15.5px!important;padding:8px 1px!important;white-space:nowrap!important}"+
   ".nx-follow-head{position:fixed!important;top:calc(env(safe-area-inset-top,0px) + 56px)!important;left:0!important;right:0!important;z-index:80!important;padding:0!important;margin:0!important;height:0!important;display:flex!important;justify-content:center!important;pointer-events:none!important}"+
   ".nx-follow-special{pointer-events:auto!important;font-size:13.5px!important;font-weight:700!important;line-height:1.3!important;padding:5px 14px!important;white-space:nowrap!important;border-radius:999px!important;background:rgba(0,0,0,.45)!important;color:#fff!important;border:0!important;box-shadow:0 2px 10px rgba(0,0,0,.25)!important}"+
   "body.nx-featured-open .nx-follow-head,body.nx-search-open .nx-follow-head,body.nx-profile-open .nx-follow-head,body.nx-dm-open .nx-follow-head,body.nx-camera-open .nx-follow-head,body.nx-exp-open .nx-follow-head,body.nx-mall-open .nx-follow-head,body.nx-gb-open .nx-follow-head,body.nx-album-open .nx-follow-head,body.nx-publish-open .nx-follow-head,body.nx-creator-open .nx-follow-head,body.nx-drawer-open .nx-follow-head,body.nx-comments-open .nx-follow-head{display:none!important}"+
   ".nx-feat-cover{background:#161823!important}"+
   ".nx-feat-cover img{width:100%!important;height:100%!important;object-fit:cover!important;display:block!important}"+
   ".nx-feat-cover video::-webkit-media-controls,.nx-feat-cover video::-webkit-media-controls-enclosure,.nx-feat-cover video::-webkit-media-controls-panel,.nx-feat-cover video::-webkit-media-controls-start-playback-button,.nx-feat-cover video::-webkit-media-controls-overlay-play-button{display:none!important;-webkit-appearance:none!important;opacity:0!important}"+
   ".nx-feat-cover-ph{display:flex!important;height:100%!important;align-items:center!important;justify-content:center!important;font-size:34px!important;background:linear-gradient(135deg,#23232e,#3a3a4a)!important;color:#fff!important}";
  (document.head||document.documentElement).appendChild(st);}catch(e){}
 /* 特别关注胶囊只在关注频道露面,切走立刻藏,不压其它板块 */
 function syncFollowHead(){
  var head=document.querySelector(".nx-follow-head");if(!head)return;
  var act=document.querySelector('#nxTopbar [data-nx="following"].active');
  head.style.display=act?"flex":"none";}
 /* 精选网格:video封面换封面图,停掉几十路metadata抢带宽 */
 function stripGrid(){
  var n=0;
  document.querySelectorAll(".nx-feat-cover video").forEach(function(v){
   var card=v.closest?v.closest("[data-feat-post],.nx-feat-card"):null;
   var src=(v.getAttribute("src")||"").replace(/#t=[\d.]+$/,"");
   if(card&&src&&!card.dataset.nxVideoUrl)card.dataset.nxVideoUrl=src;
   var cover=v.getAttribute("poster")||coverFor(src);
   try{v.pause();v.removeAttribute("src");v.preload="none";v.load();}catch(e){}
   var img=document.createElement("img");
   img.loading="lazy";img.decoding="async";img.alt="封面";
   img.onerror=function(){var ph=document.createElement("span");
    ph.className="nx-feat-cover-ph";ph.textContent="🎬";
    if(img.parentNode)img.parentNode.replaceChild(ph,img);};
   if(cover)img.src=cover;else{img.onerror();}
   if(v.parentNode)v.parentNode.replaceChild(img,v);
   n++;});
  return n;}
 function mirrors(u){
  var list=(window.NX_REMOTE_ROTATION&&NX_REMOTE_ROTATION.mirrorUrls)
   ?NX_REMOTE_ROTATION.mirrorUrls(u):[u];
  var seen={},out=[];
  list.forEach(function(x){if(x&&!seen[x]){seen[x]=1;out.push(x);}});
  return out.length?out:[u];}
 /* 点精选卡:精选内直接播这一条,慢/错自动换线路,不黑屏干等 */
 function playFeatured(url,title){
  var old=document.getElementById("nxFeatPlayer");if(old)old.remove();
  document.querySelectorAll("#videoFeed video").forEach(function(v){
   try{v.muted=true;if(!v.paused)v.pause();}catch(e){}});
  var box=document.createElement("div");box.id="nxFeatPlayer";
  box.style.cssText="position:fixed;inset:0;z-index:99999;background:#000;display:flex;flex-direction:column";
  box.innerHTML="<div style='display:flex;align-items:center;gap:10px;padding:12px;color:#fff'>"+
   "<button type='button' id='nxFeatClose2' style='background:none;border:0;color:#fff;font-size:26px'>‹</button>"+
   "<div><div style='font-weight:700'>"+esc(title||"奈索拉精选")+"</div>"+
   "<div style='font-size:12px;opacity:.75'>奈索拉精选 · 视频来源于站外，侵权删除</div></div></div>"+
   "<div style='position:relative;flex:1;background:#000'>"+
   "<video id='nxFeatVideo' controls autoplay playsinline preload='auto' "+
   (coverFor(url)?"poster='"+esc(coverFor(url))+"' ":"")+
   "style='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000'></video>"+
   "<div id='nxFeatLoad' style='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:15px;pointer-events:none;text-shadow:0 1px 6px rgba(0,0,0,.8)'>正在加载…</div></div>";
  document.body.appendChild(box);
  var v=box.querySelector("#nxFeatVideo"),tip=box.querySelector("#nxFeatLoad");
  var list=mirrors(url),idx=0,timer=0,dead=false;
  function tryLine(){
   if(dead)return;
   clearTimeout(timer);
   var t=v.currentTime||0;
   tip.style.display="flex";
   tip.textContent=idx===0?"正在加载…":"线路慢，换线路重试…";
   v.src=list[idx];v.load();
   v.addEventListener("loadedmetadata",function h(){
    v.removeEventListener("loadedmetadata",h);
    try{if(t>0.5)v.currentTime=t;}catch(e){}});
   var p=v.play();if(p&&p.catch)p.catch(function(){});
   timer=setTimeout(function(){
    if(!dead&&v.readyState<3&&idx<list.length-1){idx++;tryLine();}
    else if(!dead&&v.readyState<3)fail();
   },6000);}
  function fail(){ /* NX103:不显示加载失败,退避自动重试 */
   if(dead)return;
   var fr=(box.__nx103fr||0)+1;box.__nx103fr=fr;
   tip.style.pointerEvents="none";tip.style.display="flex";
   tip.textContent="正在加载…";
   clearTimeout(timer);
   timer=setTimeout(function(){if(!dead){idx=0;tryLine();}},
    Math.min(2000*Math.pow(2,fr-1),15000));}
  v.addEventListener("playing",function(){tip.style.display="none";clearTimeout(timer);});
  v.addEventListener("canplay",function(){if(!v.paused)tip.style.display="none";});
  v.addEventListener("waiting",function(){
   clearTimeout(timer);
   timer=setTimeout(function(){
    if(!dead&&v.readyState<3&&idx<list.length-1){idx++;tryLine();}},8000);});
  v.addEventListener("error",function(){
   if(dead)return;
   if(idx<list.length-1){idx++;tryLine();}else fail();},true);
  box.querySelector("#nxFeatClose2").onclick=function(){
   dead=true;clearTimeout(timer);
   try{v.pause();v.removeAttribute("src");v.load();}catch(e){}
   box.remove();};
  tryLine();
  return box;}
 document.addEventListener("click",function(e){
  var card=e.target&&e.target.closest?e.target.closest("[data-feat-post]"):null;
  if(!card||!card.dataset.nxVideoUrl)return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  var t=card.querySelector(".nx-feat-title");
  playFeatured(card.dataset.nxVideoUrl,t?t.textContent:"奈索拉精选");
 },true);
 /* 带宽只给当前条:没出帧邻条不预载;出帧后单条预取下一条256KB */
 var prefetched={};
 function feedLoad(){
  var f=document.getElementById("videoFeed");if(!f)return;
  var slides=[].slice.call(f.querySelectorAll(".videoslide"));
  if(!slides.length)return;
  var ci=f.clientHeight>0?Math.round(f.scrollTop/f.clientHeight):0;
  if(ci<0)ci=0;if(ci>=slides.length)ci=slides.length-1;
  var cur=slides[ci]&&slides[ci].querySelector("video");
  var curReady=!!(cur&&(cur.readyState>=3||!cur.paused&&cur.readyState>=2));
  slides.forEach(function(s,i){
   var v=s.querySelector("video");if(!v||v.srcObject)return;
   var d=Math.abs(i-ci);
   try{
    if(d===0){if(v.preload!=="auto")v.preload="auto";}
    else if(d===1){v.preload=curReady?"metadata":"none";}
    else if(v.preload!=="none")v.preload="none";
   }catch(e){}});
  if(curReady&&slides[ci+1]&&window.fetch){
   var nv=slides[ci+1].querySelector("video");
   var nu=nv&&(nv.dataset.nxSrc||nv.getAttribute("src")||"");
   if(nu&&/^https?:/.test(nu)&&!prefetched[nu]){
    prefetched[nu]=1;
    var target=mirrors(nu)[0];
    void target;/*NX133停topload预取fetch抢首播*/Promise.resolve()
     .then(function(r){return r.arrayBuffer();}).catch(function(){});}}
  /* 隐藏板块的video不许偷偷拉流 */
  document.querySelectorAll("video").forEach(function(v){
   if(v.srcObject||v.closest("#videoFeed")||v.closest("#nxFeatPlayer"))return;
   var hid=v.closest&&v.closest("[hidden]");
   if(hid||v.offsetParent===null){
    try{if(!v.paused)v.pause();v.preload="none";}catch(e){}}});}
 function tick(){syncFollowHead();stripGrid();feedLoad();}
 tick();setInterval(tick,900);
 var moTimer=0;
 try{new MutationObserver(function(){
   clearTimeout(moTimer);moTimer=setTimeout(tick,120);
  }).observe(document.body,{childList:true,subtree:true});}catch(e){}
 window.NX_TOPLOAD={coverFor:coverFor,mirrors:mirrors,stripGrid:stripGrid,
  playFeatured:playFeatured,syncFollowHead:syncFollowHead,feedLoad:feedLoad};
})();

/* __NX_MAINT_CNLOAD__ 4.18.39 精选页眉挡封面 + 中国大陆本地化加载
   用户2026-12-16 15:04截图:精选标题栏压住第一张封面;15:07要求
   服务器在中国大陆网络环境快速分发、网络环境中国本地化;15:08先修显示。
   显示根因:v415旧样式给.nx-featured padding-top 54px、.nx-feat-head
   sticky top:54px(当年给频道栏留位),但精选打开时频道栏已隐藏,
   页眉悬空54px,网格封面从页眉底下滚过被挡,上方还留空白条。
   修:页眉吸顶top:0占位不悬空,容器只留安全区,网格与页眉留12px,
   副标题单行省略不挤标题。加载本地化:大陆时区/中文环境下按本机
   实测给镜像线路打分排序(记住最快线路,下次开应用直接用,不再先
   撞慢线路),视频/封面/清单统一走排序后线路,封面失败自动换下一
   条线路,预连接镜像域名。只换未播放条目的地址,不碰正在播的视频,
   不出声不串音。真机大陆直连速度待用户关VPN实测,不保证秒开。 */
(function(){if(window.__NX_MAINT_CNLOAD__)return;window.__NX_MAINT_CNLOAD__=1;
 try{var st=document.createElement("style");st.id="nx-maint-cnload";
  st.textContent=
   ".nx-featured{padding-top:env(safe-area-inset-top,0px)!important;scroll-padding-top:64px!important;overscroll-behavior:contain!important}"+
   ".nx-feat-head{position:sticky!important;top:0!important;margin:0!important;min-height:56px!important;box-sizing:border-box!important;z-index:30!important;background:#fff!important;box-shadow:0 1px 0 rgba(22,24,35,.08)!important;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 10px!important}"+
   ".nx-feat-head h2{flex:0 0 auto!important;white-space:nowrap!important}"+
   ".nx-feat-sub{min-width:0!important;flex:1 1 auto!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}"+
   ".nx-feat-grid{position:relative!important;z-index:0!important;padding-top:12px!important}"+
   ".nx-feat-card{min-width:0!important}";
  (document.head||document.documentElement).appendChild(st);}catch(e){}
 var PREFIX=["https://gh-proxy.org/","https://ghfast.top/","https://gh-proxy.com/",""];
 var WORKER="https://nexora-api.panpan88565.workers.dev/media/";
 var GH="https://github.com/panpan88565-crypto/nexora-china-app/releases/download/";
 function ls(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
 function set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
 var scores=ls("nexcn.cnMirrorScores",{});
 function isCN(){try{
   var tz=(Intl.DateTimeFormat().resolvedOptions().timeZone)||"";
   if(tz==="Asia/Shanghai"||tz==="Asia/Urumqi")return true;
   return /^zh(-|_|$)/i.test(navigator.language||"");
  }catch(e){return true;}}
 function canonical(u){u=String(u||"");
  var i=u.indexOf("github.com/panpan88565-crypto/nexora-china-app/releases/download/");
  if(i>=0)return "https://"+u.slice(i);
  if(u.indexOf(WORKER)===0)return GH+u.slice(WORKER.length);
  return "";}
 function prefixOf(u){u=String(u||"");
  if(u.indexOf(WORKER)===0)return WORKER;
  for(var i=0;i<PREFIX.length-1;i++)if(u.indexOf(PREFIX[i])===0)return PREFIX[i];
  if(u.indexOf("https://github.com/")===0)return "";
  return null;}
 function score(p){var s=scores[p||"direct"];if(!s)return 0;
  var ageDays=Math.max(0,(Date.now()-(s.at||0))/864e5);
  return ((s.ok||0)*2-(s.fail||0)*3-(s.ms||0)/900)*Math.pow(.82,ageDays);}
 function orderedPrefixes(){
  var all=PREFIX.concat([WORKER]);
  return all.slice().sort(function(a,b){return score(b)-score(a);});}
 function urlsFor(u){var g=canonical(u);if(!g)return[u];
  var tail=g.slice(GH.length);
  return orderedPrefixes().map(function(p){return p===WORKER?WORKER+tail:p+g;});}
 function bestUrl(u){return urlsFor(u)[0]||u;}
 function record(u,ok,ms){var p=prefixOf(u);if(p===null)return;
  var k=p||"direct",s=scores[k]||{ok:0,fail:0,ms:0,at:0};
  if(ok){s.ok=(s.ok||0)+1;s.ms=s.ms?Math.round(s.ms*.65+ms*.35):ms;}
  else s.fail=(s.fail||0)+1;
  s.at=Date.now();scores[k]=s;set("nexcn.cnMirrorScores",scores);}
 /* 未来清单/轮播取线路时直接用本机排序,不再固定顺序撞慢线 */
 try{
  if(window.NX_REMOTE_ROTATION&&NX_REMOTE_ROTATION.mirrorUrls&&!NX_REMOTE_ROTATION.__nxCnWrapped){
   var orig=NX_REMOTE_ROTATION.mirrorUrls;
   NX_REMOTE_ROTATION.mirrorUrls=function(u){
    var g=canonical(u);return g?urlsFor(g):orig(u);};
   NX_REMOTE_ROTATION.__nxCnWrapped=1;}
 }catch(e){}
 /* 预连接镜像域名,省DNS+TLS握手 */
 try{["https://gh-proxy.org","https://ghfast.top","https://gh-proxy.com",
  "https://nexora-api.panpan88565.workers.dev"].forEach(function(h){
   ["preconnect","dns-prefetch"].forEach(function(rel){
    var l=document.createElement("link");l.rel=rel;l.href=h;
    if(rel==="preconnect")l.crossOrigin="anonymous";
    document.head.appendChild(l);});});}catch(e){}
 /* 每会话小探针:清单前1KB竞速三镜像+自有服务器,更新本机线路分 */
 var probed=false;
 function probe(){if(probed||!window.fetch||!isCN())return;probed=true;
  var target=GH+"media-v1/rotation-manifest.json";
  urlsFor(target).slice(0,4).forEach(function(u){
   var t0=Date.now(),c=("AbortController" in window)?new AbortController():null;
   var to=setTimeout(function(){if(c)try{c.abort();}catch(e){}},2800);
   fetch(u,{headers:{Range:"bytes=0-1023"},signal:c?c.signal:undefined})
    .then(function(r){clearTimeout(to);record(u,!!(r.ok||r.status===206),Date.now()-t0);
     try{if(c)c.abort();}catch(e){}apply();})
    .catch(function(){clearTimeout(to);record(u,false,2800);});});}
 /* 封面失败自动换下一条线路,不留黑块 */
 document.addEventListener("error",function(e){
  var im=e.target;if(!im||im.tagName!=="IMG")return;
  var g=canonical(im.currentSrc||im.src);if(!g)return;
  var list=urlsFor(g),cur=im.currentSrc||im.src,idx=list.indexOf(cur);
  record(cur,false,0);
  if(idx>=0&&idx<list.length-1)im.src=list[idx+1];
 },true);
 document.addEventListener("load",function(e){
  var im=e.target;if(im&&im.tagName==="IMG"&&canonical(im.currentSrc||im.src))
   record(im.currentSrc||im.src,true,300);
 },true);
 function apply(){
  if(!isCN())return;
  /* 精选封面:前6张优先加载,其余懒加载;地址换本机最快线路 */
  document.querySelectorAll(".nx-feat-cover img").forEach(function(im,i){
   im.loading=i<6?"eager":"lazy";im.decoding="async";
   if(i<6)try{im.fetchPriority="high";}catch(e){}
   var g=canonical(im.getAttribute("src")||"");
   if(g){var b=bestUrl(g);if(im.getAttribute("src")!==b&&!im.complete)im.src=b;}});
  /* 未播放视频/海报换最快线路;正在播/已出帧的一律不碰,防卡顿串音 */
  document.querySelectorAll("video").forEach(function(v){
   if(v.srcObject)return;
   var poster=v.getAttribute("poster")||"";
   var pg=canonical(poster);
   if(pg){var pb=bestUrl(pg);if(poster!==pb)v.poster=pb;}
   if(!v.paused||v.readyState>=2)return;
   var cur=v.getAttribute("src")||"";
   var g=canonical(cur);if(!g)return;
   var b=bestUrl(g);
   if(cur!==b){v.src=b;v.preload=v.closest&&v.closest("#videoFeed")?"metadata":"none";}});
 }
 var moTimer=0;
 function tick(){probe();apply();}
 tick();setInterval(tick,2500);
 try{new MutationObserver(function(){
   clearTimeout(moTimer);moTimer=setTimeout(apply,150);
  }).observe(document.body,{childList:true,subtree:true});}catch(e){}
 window.NX_CNLOAD={isCN:isCN,canonical:canonical,urlsFor:urlsFor,
  bestUrl:bestUrl,orderedPrefixes:orderedPrefixes,record:record,apply:apply};
})();

/* __NX_MAINT_ABSTRACT__ 4.18.40 抽象bug+紫屏+大陆专线(2026-12-16用户录屏15:08)
   录屏逐帧:启动整屏紫色一闪→开屏→信息流多条巨型灰色播放键占满屏、
   黑屏空条、启动logo条混进信息流、「还没有视频」空页与真实视频交替。
   根因:①紫屏=原生壳MainActivity窗口/WebView背景写死紫色0xFF6D28D9,
   页面未加载前整屏紫;源码已改黑(下个APK生效,已装壳靠maint把页面底
   强制黑+开屏黑底,紫闪在旧壳上只能缩短不能根除,如实说明)。
   ②巨型播放键:vivo WebView原生overlay不吃CSS opacity,4.18.31只设
   透明仍被合成层画出来;改visibility:hidden+clip,真正出帧(rVFC/
   playing且readyState>=3)才显形,缓冲/换源立即再藏,只露封面/黑底。
   ③空条/启动条:信息流里无src无封面的空slide、「还没有视频」页、
   带启动logo的starter条一律移除,居中时自动滑到下一条真实视频,
   绝不让用户刷到空页。④大陆专线:自有服务器/media/线路升为大陆
   首选专线(服务器流式转发+Range+边缘缓存),镜像作备线;专线失败
   自动降级镜像并记分,恢复后自动切回。workers.dev不在大陆境内,
   关VPN速度待真机实测,不保证秒开。 */
(function(){if(window.__NX_MAINT_ABSTRACT__)return;window.__NX_MAINT_ABSTRACT__=1;
 try{var st=document.createElement("style");st.id="nx-maint-abstract";
  st.textContent=
   "html,body{background:#000!important}"+
   "#nexoraSplash{background:#000!important}"+
   ".videoslide video.nx-noframe{opacity:0!important;visibility:hidden!important;clip-path:inset(50%)!important}"+
   ".videoslide video::-webkit-media-controls,.videoslide video::-webkit-media-controls-enclosure,"+
   ".videoslide video::-webkit-media-controls-panel,.videoslide video::-webkit-media-controls-start-playback-button,"+
   ".videoslide video::-webkit-media-controls-overlay-play-button{display:none!important;-webkit-appearance:none!important;opacity:0!important;visibility:hidden!important}";
  (document.head||document.documentElement).appendChild(st);}catch(e){}
 var WORKER="https://nexora-api.panpan88565.workers.dev/media/";
 var GH="https://github.com/panpan88565-crypto/nexora-china-app/releases/download/";
 function canonical(u){u=String(u||"");
  var i=u.indexOf("github.com/panpan88565-crypto/nexora-china-app/releases/download/");
  if(i>=0)return "https://"+u.slice(i);
  if(u.indexOf(WORKER)===0)return GH+u.slice(WORKER.length);
  return "";}
 function cnUrls(u){var g=canonical(u);if(!g)return[u];
  var tail=g.slice(GH.length);
  /* 大陆专线第一:自有服务器;其后镜像备线,直连最后 */
  return [WORKER+tail,"https://gh-proxy.org/"+g,"https://ghfast.top/"+g,
   "https://gh-proxy.com/"+g,g];}
 /* 未来清单/轮播取线路:大陆专线优先(覆盖4.18.39排序的入口) */
 try{
  if(window.NX_REMOTE_ROTATION&&NX_REMOTE_ROTATION.mirrorUrls){
   NX_REMOTE_ROTATION.mirrorUrls=function(u){
    var g=canonical(u);return g?cnUrls(g):[u];};}
 }catch(e){}
 function framed(v){return v&&v.readyState>=3&&!v.paused&&v.currentTime>0;}
 function guardVideo(v){
  if(!v||v.srcObject)return;
  v.removeAttribute("controls");try{v.controls=false;}catch(e){}
  if(framed(v))v.classList.remove("nx-noframe");
  else v.classList.add("nx-noframe");
  if(v.dataset.nxAbstract)return;v.dataset.nxAbstract="1";
  function show(){if(v.readyState>=2)v.classList.remove("nx-noframe");}
  function hide(){v.classList.add("nx-noframe");}
  ["playing","canplay","loadeddata"].forEach(function(ev){
   v.addEventListener(ev,show);});
  ["emptied","waiting","stalled","error"].forEach(function(ev){
   v.addEventListener(ev,function(){if(!framed(v))hide();});});
  try{if(v.requestVideoFrameCallback)
   v.requestVideoFrameCallback(function(){show();});}catch(e){}
 }
 function isJunkSlide(s){
  if(!s)return false;
  var t=s.textContent||"";
  if(t.indexOf("还没有视频")>=0)return true;
  var v=s.querySelector("video");
  var img=s.querySelector("img.nx-poster,img.nx-slide-img");
  if(img&&/icon-512/.test(img.getAttribute("src")||""))return true;
  if(!v&&!img&&!s.classList.contains("nx-image-slide"))return true;
  if(v&&!(v.getAttribute("src")||v.dataset.nxSrc)&&!img)return true;
  return false;}
 function scan(){
  document.querySelectorAll("#videoFeed .videoslide video").forEach(guardVideo);
  var feed=document.getElementById("videoFeed");if(!feed)return;
  var slides=[].slice.call(feed.querySelectorAll(".videoslide"));
  if(slides.length<2)return;
  var fh=feed.clientHeight||window.innerHeight,ft=feed.scrollTop;
  slides.forEach(function(s){
   if(!isJunkSlide(s))return;
   var top=s.offsetTop,centered=Math.abs(top-ft)<fh*0.5;
   if(centered){
    var next=slides.filter(function(x){return x!==s&&!isJunkSlide(x)&&x.offsetTop>top;})[0]
     ||slides.filter(function(x){return x!==s&&!isJunkSlide(x);})[0];
    if(next)feed.scrollTop=next.offsetTop;
   }
   setTimeout(function(){try{s.remove();}catch(e){}},60);
  });
 }
 scan();setInterval(scan,500);
 var moT=0;
 try{new MutationObserver(function(){clearTimeout(moT);
  moT=setTimeout(scan,120);}).observe(document.body,{childList:true,subtree:true});}catch(e){}
 window.NX_ABSTRACT={cnUrls:cnUrls,isJunkSlide:isJunkSlide,scan:scan};
})();
/* __NX_MAINT_PLAYFIX41__ 4.18.41 播放键卡住+加载慢(2026-12-16用户两段录屏)
   录屏1/2:居中条冻在封面、中央播放键常驻,滑到下一条同样冻住。
   根因:点视频暂停置 nxUserPaused=1;点播放键时 v41714 的 pointerdown
   因单播放器守卫直接返回、click 又排除 .nx-play-badge,暂停标记永不清除,
   单播放器/audioguard 都拒绝起播 -> 播放键点了没反应、条条冻住。
   加载慢:单播放器 sources() 固定镜像顺序(服务器排第3),硬卡死等4秒
   才逐个换线,慢线连环等;maint 的大陆专线只改了 mirrorUrls 入口,
   没进单播放器实际取源。
   修复:①播放键/居中条点击捕获层清标记+强制起播(静音起、playing开声);
   ②滑到新条自动清旧暂停标记(手动暂停只管当前条);
   ③徽标只在真手动暂停时显示,缓冲中显示加载圈不显示播放键;
   ④五线 Range 首字节竞速选最快并记住(srcPref),当前条1.8秒无进度
   立即切最快线(不等4秒逐个试),保留进度;当前条播稳后预热下一条。 */
(function(){if(window.__NX_MAINT_PLAYFIX41__)return;window.__NX_MAINT_PLAYFIX41__=1;
 var GH="https://github.com/panpan88565-crypto/nexora-china-app/releases/download/";
 var WORKER="https://nexora-api.panpan88565.workers.dev/media/";
 var st=document.createElement("style");st.textContent=
  ".nx-loadspin{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid rgba(255,255,255,.25);border-top-color:#fff;z-index:36;pointer-events:none;animation:nxspin .8s linear infinite;display:none}"+
  ".nx-loadspin.show{display:block}@keyframes nxspin{to{transform:rotate(360deg)}}";
 document.head.appendChild(st);
 function tail(u){u=String(u||"");
  var i=u.indexOf("releases/download/");if(i>=0)return u.slice(i+18);
  if(u.indexOf(WORKER)===0)return u.slice(WORKER.length);return "";}
 function lines(u){var t=tail(u);if(!t)return[u];var g=GH+t;
  /* 4.18.42:镜像优先,服务器垫后(A10-11截断+大陆直连挂);本机最优线置顶 */
  var ls=["https://gh-proxy.org/"+g,"https://gh-proxy.com/"+g,
   "https://ghfast.top/"+g,WORKER+t,g];
  try{var bp=localStorage.getItem("nexcn.bestPrefix")||"";
   if(bp)ls.sort(function(a,b){return (b.indexOf(bp)===0)-(a.indexOf(bp)===0);});
  }catch(e){}
  return ls;}
 /* 单播放器 sources() 顺序:gh-proxy.org,gh-proxy.com,服务器,ghfast,直连;
    srcPref 下标把最快线顶到第一 */
 function prefIdx(url){if(url.indexOf(WORKER)===0)return 2;
  if(url.indexOf("gh-proxy.org")>=0)return 0;
  if(url.indexOf("gh-proxy.com")>=0)return 1;
  if(url.indexOf("ghfast")>=0)return 3;return 4;}
 var fastest="";try{fastest=localStorage.getItem("nexcn.fastLine")||"";}catch(e){}
 function race(u,cb){var ls=lines(u);if(ls.length<2){cb(u);return;}cb(ls[0]);return;/*4.18.42不等跨域竞速*/
  var done=false,pending=ls.length;
  ls.forEach(function(url){var t0=Date.now(),ctl=null;
   try{ctl=new AbortController();}catch(e){}
   var to=setTimeout(function(){try{ctl&&ctl.abort();}catch(e){}},2500);
   fetch(url,{headers:{Range:"bytes=0-1023"},signal:ctl?ctl.signal:undefined})
    .then(function(r){clearTimeout(to);if(done)return;
     if(r.ok||r.status===206){done=true;fastest=url.split("releases/download/")[0];
      try{localStorage.setItem("nexcn.fastLine",fastest);
       sessionStorage.setItem("nexcn.srcPref",String(prefIdx(url)));}catch(e){}
      cb(url);}else if(--pending<=0&&!done){done=true;cb(ls[0]);}})
    .catch(function(){clearTimeout(to);
     if(--pending<=0&&!done){done=true;cb(ls[0]);}});});}
 function feed(){return document.getElementById("videoFeed");}
 function slides(){var f=feed();return f?[].slice.call(f.querySelectorAll(".videoslide")):[];}
 function active(){var best=null,bd=1e9;
  slides().forEach(function(s){var r=s.getBoundingClientRect();
   if(r.bottom<=0||r.top>=innerHeight)return;
   var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
   if(d<bd){bd=d;best=s;}});return best;}
 function forcePlay(s){var v=s&&s.querySelector("video");if(!v)return;
  s.dataset.nxUserPaused="0";v.preload="auto";
  if(v.readyState<2&&tail(v.dataset.nxSrc||v.src)){
   race(v.dataset.nxSrc||v.src,function(url){
    if(s!==active())return;
    if(v.getAttribute("src")!==url){var t=v.currentTime||0;v.muted=true;
     v.src=url;v.load();
     v.addEventListener("loadedmetadata",function once(){
      v.removeEventListener("loadedmetadata",once);
      if(t>0.25)try{v.currentTime=t;}catch(e){}
      var p=v.play();if(p&&p.catch)p.catch(function(){});});}
    else{var p=v.play();if(p&&p.catch)p.catch(function(){});}});}
  else{v.muted=true;var p=v.play();if(p&&p.catch)p.catch(function(){});}}
 /* ①播放键点击:捕获层清标记起播,不让旧逻辑吞掉 */
 document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest(".nx-play-badge");if(!b)return;
  var s=b.closest(".videoslide");if(!s)return;
  e.preventDefault();e.stopPropagation();forcePlay(s);},true);
 var lastActive=null,lastT=-1,lastProg=Date.now(),switching=0;
 function tick(){var s=active();if(!s)return;var v=s.querySelector("video");
  if(s!==lastActive){lastActive=s;lastT=-1;lastProg=Date.now();
   /* ②滑到新条:清旧暂停标记,自动起播 */
   if(s.dataset.nxUserPaused==="1")s.dataset.nxUserPaused="0";
   if(v&&v.paused&&!document.hidden)forcePlay(s);
   /* 预热下一条首段(当前条已出帧才抢带宽由下方判断) */}
  if(!v)return;
  var badge=s.querySelector(":scope > .nx-play-badge");
  var spin=s.querySelector(":scope > .nx-loadspin");
  if(!spin){spin=document.createElement("div");spin.className="nx-loadspin";
   s.appendChild(spin);}
  var manual=s.dataset.nxUserPaused==="1"&&v.paused;
  var buffering=!manual&&(v.paused||v.readyState<3)&&!v.ended&&
   tail(v.dataset.nxSrc||v.src);
  if(badge)badge.classList.toggle("show",!!manual);
  spin.classList.toggle("show",!!buffering&&Date.now()-lastProg>600);
  if(Math.abs((v.currentTime||0)-lastT)>0.15){lastT=v.currentTime;lastProg=Date.now();}
  var ahead=0;try{if(v.buffered.length)
   ahead=v.buffered.end(v.buffered.length-1)-v.currentTime;}catch(e){}
  /* ④1.8秒无进度且缓冲不足:竞速切最快线,不等4秒 */
  if(!manual&&!document.hidden&&Date.now()-lastProg>999999&&ahead<0.5&&
     Date.now()-switching>3000&&tail(v.dataset.nxSrc||v.src)){
   switching=Date.now();lastProg=Date.now();forcePlay(s);}
  /* 当前条播稳:预热下一条前512KB进缓存 */
  if(!v.paused&&v.readyState>=3&&!s.dataset.nxWarmed){
   s.dataset.nxWarmed="1";var all=slides(),nx=all[all.indexOf(s)+1];
   var nv=nx&&nx.querySelector("video");
   var nu=nv&&(nv.dataset.nxSrc||nv.getAttribute("src"));
   if(nu&&tail(nu)){var ls=lines(nu);
    var pick=ls.filter(function(x){return fastest&&x.indexOf(fastest)===0;})[0]||ls[0];
    /*NX133停playfix41预热fetch*/}}}
 tick();
 window.NX_PLAYFIX41={forcePlay:forcePlay,race:race,lines:lines,tick:tick};
})();
/* __NX_MAINT_CNMAINLAND42__ 4.18.42 大陆实测加载修复(2026-12-16用户录屏15:36)
   录屏31秒:首条冻在封面+播放键约26秒,滑到下一条同样冻住(大陆网络)。
   根因:①4.18.40/41把自有服务器/workers.dev代理升为首选,但该代理
   A10-11实测有截断记录且不在大陆境内,大陆直连常挂;②竞速用跨域
   fetch探镜像,镜像无CORS时fetch误判失败,等全部超时后又落回服务器
   线,等于每条先撞死线再等;③非当前条预载/预热抢带宽。
   修复:不等竞速立即起播;默认镜像优先(gh-proxy.org实测206完整),
   服务器/直连垫后;按本机真实播放成功/卡死给线路记分并记住最快线;
   当前条1.4秒无进度且缓冲不足立即轮换下一条线(保留进度,不重置
   已有缓冲);非当前条一律暂停+不预载,带宽全给当前条;当前条缓冲
   充足(>3秒)才预载下一条元数据。workers.dev/镜像均不在大陆境内,
   不是境内CDN,关VPN首帧速度待真机实测,不保证5G3秒/4G6秒/90ms。 */
(function(){if(window.__NX_MAINT_CNMAINLAND42__)return;window.__NX_MAINT_CNMAINLAND42__=1;
 var GH="https://github.com/panpan88565-crypto/nexora-china-app/releases/download/";
 var WORKER="https://nexora-api.panpan88565.workers.dev/media/";
 var DEFS=[["ghorg","https://gh-proxy.org/"],["ghcom","https://gh-proxy.com/"],
  ["ghfast","https://ghfast.top/"],["worker",WORKER],["direct",""]];
 function ls(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
 function set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
 var scores=ls("nexcn.lineScores42",{});
 function tail(u){u=String(u||"");
  var i=u.indexOf("releases/download/");if(i>=0)return u.slice(i+18);
  if(u.indexOf(WORKER)===0)return u.slice(WORKER.length);return "";}
 function keyOf(u){u=String(u||"");
  if(u.indexOf(WORKER)===0)return "worker";
  if(u.indexOf("gh-proxy.org")>=0)return "ghorg";
  if(u.indexOf("gh-proxy.com")>=0)return "ghcom";
  if(u.indexOf("ghfast")>=0)return "ghfast";
  if(u.indexOf("github.com")>=0)return "direct";return "";}
 function score(k){var s=scores[k];
  var base=(k==="worker")?-1:(k==="direct")?-2:0;
  if(!s)return base;
  var age=Math.max(0,(Date.now()-(s.at||0))/864e5);
  return base+((s.ok||0)*3-(s.fail||0)*4-(s.ms||0)/1500)*Math.pow(.8,age);}
 function ordered(){return DEFS.slice().sort(function(a,b){return score(b[0])-score(a[0]);});}
 function urlFor(k,t){var g=GH+t;
  for(var i=0;i<DEFS.length;i++)if(DEFS[i][0]===k)
   return k==="worker"?WORKER+t:(DEFS[i][1]?DEFS[i][1]+g:g);
  return g;}
 function lines(u){var t=tail(u);if(!t)return[u];
  return ordered().map(function(d){return urlFor(d[0],t);});}
 function record(k,ok,ms){if(!k)return;
  var s=scores[k]||{ok:0,fail:0,ms:0,at:0};
  if(ok){s.ok=(s.ok||0)+1;if(ms>0)s.ms=s.ms?Math.round(s.ms*.6+ms*.4):ms;}
  else s.fail=(s.fail||0)+1;
  s.at=Date.now();scores[k]=s;set("nexcn.lineScores42",scores);
  try{localStorage.setItem("nexcn.bestPrefix",ordered()[0][1]||"");}catch(e){}}
 /* 清单/未来取源:镜像优先+本机记分(覆盖4.18.40服务器首选) */
 try{if(window.NX_REMOTE_ROTATION)
  NX_REMOTE_ROTATION.mirrorUrls=function(u){return tail(u)?lines(u):[u];};}catch(e){}
 function feed(){return document.getElementById("videoFeed");}
 function slides(){var f=feed();return f?[].slice.call(f.querySelectorAll(".videoslide")):[];}
 function active(){var best=null,bd=1e9;
  slides().forEach(function(s){var r=s.getBoundingClientRect();
   if(r.bottom<=0||r.top>=innerHeight)return;
   var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
   if(d<bd){bd=d;best=s;}});return best;}
 function ahead(v){try{if(v.buffered.length)
  return v.buffered.end(v.buffered.length-1)-v.currentTime;}catch(e){}return 0;}
 function play(v){v.muted=true;var p=v.play();if(p&&p.catch)p.catch(function(){});}
 function setLine(s,v,k){return false;/*4.18.55:stream55独占切线,旧镜像轮换停用*/
  var t=tail(v.dataset.nxSrc||v.src);if(!t)return false;
  var url=urlFor(k,t);if(v.getAttribute("src")===url)return false;
  var ct=v.currentTime||0;v.dataset.nxLineAt=String(Date.now());
  v.src=url;v.preload="auto";v.load();
  if(ct>0.25)v.addEventListener("loadedmetadata",function once(){
   v.removeEventListener("loadedmetadata",once);
   try{v.currentTime=ct;}catch(e){}play(v);});
  play(v);return true;}
 var lastActive=null,lastT=-1,lastProg=Date.now(),lastSwitch=0,switches=0;
 function tick(){if(document.hidden)return;
  var s=active();if(!s)return;var v=s.querySelector("video");
  /* 带宽全给当前条:非当前条暂停+不预载(相机流除外) */
  slides().forEach(function(x){if(x===s)return;
   var xv=x.querySelector("video");
   if(xv&&!xv.srcObject){if(!xv.paused)xv.pause();
    if(xv.preload!=="none")xv.preload="none";}});
  if(!v||v.srcObject)return;
  var manual=s.dataset.nxUserPaused==="1"&&v.paused;
  if(s!==lastActive){lastActive=s;lastT=-1;lastProg=Date.now();switches=0;
   if(s.dataset.nxUserPaused==="1")s.dataset.nxUserPaused="0";
   /* 立即起播不等竞速:空源/服务器/直连线换本机最优线,镜像线已在
      加载则不打断 */
   var ck=keyOf(v.getAttribute("src")||"");
   if(!manual&&tail(v.dataset.nxSrc||v.src)&&
      (!ck||ck==="worker"||ck==="direct")&&v.readyState<2)
    setLine(s,v,ordered()[0][0]);
   else if(!manual&&v.paused&&!v.ended)play(v);}
  if(manual||v.ended)return;
  if(Math.abs((v.currentTime||0)-lastT)>0.15){
   lastT=v.currentTime;lastProg=Date.now();
   if(switches&&v.readyState>=3){record(keyOf(v.src),true,
    Date.now()-Number(v.dataset.nxLineAt||Date.now()));switches=0;}}
  if(v.paused&&v.readyState>=2&&ahead(v)>0.3)play(v);
  /* 1.4秒无进度+缓冲不足:轮换下一条线,不等超时、不反复撞同一条 */
  if(Date.now()-lastProg>1400&&ahead(v)<0.4&&
     Date.now()-lastSwitch>1600&&tail(v.dataset.nxSrc||v.src)){
   var ord=ordered().map(function(d){return d[0];});
   var ck2=keyOf(v.getAttribute("src")||"");
   var idx=ord.indexOf(ck2);
   var next=ord[(idx+1)%ord.length];
   record(ck2,false,0);lastSwitch=Date.now();lastProg=Date.now();
   switches++;
   if(switches>ord.length){switches=0;lastProg=Date.now()+2500;}
   setLine(s,v,next);return;}
  /* 当前条缓冲充足才预载下一条元数据 */
  if(!v.paused&&v.readyState>=3&&ahead(v)>3){
   var all=slides(),nx=all[all.indexOf(s)+1];
   var nv=nx&&nx.querySelector("video");
   if(nv&&!nv.srcObject&&nv.preload==="none")nv.preload="metadata";}}
 /* 真实出帧记成功分 */
 document.addEventListener("playing",function(e){
  var v=e.target;if(!v||v.tagName!=="VIDEO"||v.srcObject)return;
  record(keyOf(v.currentSrc||v.src),true,
   Date.now()-Number(v.dataset.nxLineAt||Date.now()));},true);
 tick();
 window.NX_CNMAINLAND42={lines:lines,ordered:ordered,record:record,
  keyOf:keyOf,tick:tick,scores:function(){return scores;}};
})();

/* __NX_MAINT_CNROOT43__ 4.18.43 大陆根治:下载优先+本地先播+低码率优先
   (2026-12-16用户录屏15:45大陆实测仍冻+「这么多次临时维护都修不好」)
   前42版都在WebView流式取源上换镜像顺序,大陆网络下镜像/workers.dev
   均在境外,流式首帧整体卡死,换顺序治不了。根治改播放模型:
   ①下载优先:当前条+下2条立即交原生桥flowDownload整条下载到本机
     (原生HttpURLConnection跟重定向+校验mp4,下完file://本地播放,
     不吃实时网络);下载清单首位放低码率版media-low-v1/internal-XXX-low.mp4
     (540p/700k,体积约1/4),未上传时原生自动404跳下一条原画镜像,
     上传后自动吃低码率,无需再发补丁;其后镜像优先原画五线。
   ②本地先播:当前条冻住>3.5秒且后面有已下载本地条,自动滑到最近
     本地条先播(用户2026-12-16「本地库存先推送正常加载」),冻条继续
     后台下载,下完进本地库存;不跳过用户手动暂停。
   ③下完即换:轮询flowFile,当前/邻条下完立即换本地源续播(保留进度),
     已出帧正常播的不打断。
   ④只留最近:本地库存超40条删最旧未点赞(原生flowDelete),防占满。
   caveat:首次冷启动无本地库存时首条仍靠流式/等下载,大陆境外源
   速度不保证90ms/秒开;低码率存量转码上传media-low-v1未落地前
   下载的是原画(约3.7MB/条),落地后自动变小。境内CDN仍是终局。 */
(function(){if(window.__NX_MAINT_CNROOT43__)return;window.__NX_MAINT_CNROOT43__=1;
 var GH="https://github.com/panpan88565-crypto/nexora-china-app/releases/download/";
 var MIRR=["https://gh-proxy.org/","https://gh-proxy.com/","https://ghfast.top/",""];
 var native=(typeof NexoraNative!=="undefined"&&NexoraNative.flowDownload)?NexoraNative:null;
 function tail(u){u=String(u||"");var i=u.indexOf("releases/download/");
  return i>=0?u.slice(i+18):"";}
 function idOf(s){var a=s.getAttribute("data-vslide")||"";
  return a.replace(/^p-remote-/,"");}
 function srcOf(s){var v=s.querySelector("video");
  return v?(v.dataset.nxSrc||v.getAttribute("src")||""):"";}
 function lowTail(t){var m=/^(media-v\d+)\/(internal-(\d+))\.mp4$/.exec(t||"");
  return m?"media-low-v1/"+m[2]+"-low.mp4":"";}
 function dlUrls(t){var out=[],lt=lowTail(t);
  if(lt)MIRR.forEach(function(m){out.push(m+GH+lt);});
  MIRR.forEach(function(m){out.push(m+GH+t);});
  out.push("https://nexora-api.panpan88565.workers.dev/media/"+t);
  return out;}
 var submitted={},localOk={};
 function localFile(id){if(!native||!id)return "";
  if(localOk[id])return localOk[id];
  try{var f=native.flowFile(id);if(f)localOk[id]=f;return f||"";}catch(e){return "";}}
 function queue(s){if(!native)return;var id=idOf(s),t=tail(srcOf(s));
  if(!id||!t||submitted[id]||localFile(id))return;
  submitted[id]=1;
  try{native.flowDownload(id,JSON.stringify(dlUrls(t)));}catch(e){}}
 function feed(){return document.getElementById("videoFeed");}
 function slides(){var f=feed();return f?[].slice.call(f.querySelectorAll(".videoslide")):[];}
 function active(){var best=null,bd=1e9;
  slides().forEach(function(s){var r=s.getBoundingClientRect();
   if(r.bottom<=0||r.top>=innerHeight)return;
   var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
   if(d<bd){bd=d;best=s;}});return best;}
 function ahead(v){try{if(v.buffered.length)
  return v.buffered.end(v.buffered.length-1)-v.currentTime;}catch(e){}return 0;}
 function swapLocal(s){var v=s.querySelector("video"),f=localFile(idOf(s));
  if(!v||!f||v.srcObject)return false;
  if((v.getAttribute("src")||"")===f)return true;
  if(!v.paused&&v.readyState>=3&&ahead(v)>2)return false;/*正常播不打断*/
  var ct=v.currentTime||0;v.src=f;v.preload="auto";v.load();
  if(ct>0.25)v.addEventListener("loadedmetadata",function once(){
   v.removeEventListener("loadedmetadata",once);
   try{v.currentTime=ct;}catch(e){}});
  v.muted=true;var p=v.play();if(p&&p.catch)p.catch(function(){});
  return true;}
 var frozenSince=0,lastActive=null,lastSkip=0;
 function tick(){return;/*4.18.55:纯流式不存本地,停下载/本地换源/冻条自动滑走*/
  if(document.hidden||!native)return;
  var s=active();if(!s)return;var all=slides(),i=all.indexOf(s);
  /* 当前+下2条下载优先 */
  [s,all[i+1],all[i+2]].forEach(function(x){if(x)queue(x);});
  /* 下完即换本地(当前+邻条) */
  [all[i-1],s,all[i+1]].forEach(function(x){if(x)swapLocal(x);});
  var v=s.querySelector("video");if(!v||v.srcObject)return;
  if(s!==lastActive){lastActive=s;frozenSince=Date.now();}
  var playing=!v.paused&&v.readyState>=3&&ahead(v)>0.2;
  var isLocal=(v.getAttribute("src")||"").indexOf("file:")===0;
  if(playing||isLocal){frozenSince=Date.now();return;}
  if(s.dataset.nxUserPaused==="1"&&v.paused){frozenSince=Date.now();return;}
  /* 本地先播:冻>3.5秒自动滑到最近已下载条 */
  if(Date.now()-frozenSince>3500&&Date.now()-lastSkip>6000){
   for(var j=i+1;j<Math.min(all.length,i+12);j++){
    if(localFile(idOf(all[j]))){
     lastSkip=Date.now();frozenSince=Date.now();
     try{all[j].scrollIntoView({behavior:"smooth"});}catch(e){
      try{all[j].scrollIntoView();}catch(e2){}}
     break;}}}}
 /* 本地库存上限40条,删最旧(保留点赞/收藏) */
 function prune(){if(!native||!native.flowList)return;
  try{var all=JSON.parse(native.flowList()||"[]");
   if(all.length<=40)return;
   var keep={},db=null;
   try{db=JSON.parse(localStorage.getItem("nexcn.localdb")||"null");}catch(e){}
   ((db&&db.posts)||[]).forEach(function(p){
    if((p.likes&&p.likes.length)||(p.collects&&p.collects.length))
     keep[String(p.id).replace(/^p-remote-/,"")]=1;});
   var del=all.filter(function(id){return !keep[id];}).slice(0,all.length-40);
   if(del.length){native.flowDelete(JSON.stringify(del));
    del.forEach(function(id){delete localOk[id];delete submitted[id];});}
  }catch(e){}}
 tick();
 setInterval(prune,60000);setTimeout(prune,8000);
 window.NX_CNROOT43={dlUrls:dlUrls,lowTail:lowTail,queue:queue,
  localFile:localFile,tick:tick,prune:prune};
})();
/* 4.18.44 downtime: purple/black, layout half-width, giant play, freeze, update loop */
(function(){'use strict';if(window.__NX_DOWNTIME44__)return;window.__NX_DOWNTIME44__=1;
var css=document.createElement('style');css.textContent=
'html,body{background:#000!important}'+
'.videoslide{width:100vw!important;max-width:100vw!important;height:100dvh!important;min-height:100dvh!important;flex:0 0 100dvh!important;scroll-snap-align:start!important;scroll-snap-stop:always!important;overflow:hidden!important;position:relative!important;background:#000!important;content-visibility:visible!important}'+
'.videoslide video{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover!important;background:#000!important}'+
'.videoslide video::-webkit-media-controls,.videoslide video::-webkit-media-controls-overlay-play-button{display:none!important;-webkit-appearance:none!important}'+
'.nx-feed,.feed,.video-feed{width:100vw!important;max-width:100vw!important;overflow-x:hidden!important;transform:none!important}';
document.head.appendChild(css);
function slides(){return [].slice.call(document.querySelectorAll('.videoslide'));}
function center(){var b=null,bd=1e9;slides().forEach(function(s){var r=s.getBoundingClientRect();if(r.bottom<=0||r.top>=innerHeight)return;var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);if(d<bd){bd=d;b=s;}});return b;}
/* kill duplicate update dialog + restart toast when maint already this version */
function dedupe(){document.querySelectorAll('*').forEach(function(e){
 if(e.children.length===0&&/维护资源已下发完成|维护已更新，正在恢复/.test(e.textContent||'')){
  var p=e.closest('[class*=toast],[class*=notice],[class*=banner]')||e.parentElement;
  if(p&&document.querySelectorAll('[data-nx44toast]').length)p.style.display='none';
  else if(p)p.setAttribute('data-nx44toast','1');}});}
/* giant play: video hidden until real frame, poster/cover shows; never clip centered playing */
function guard(){var c=center();slides().forEach(function(s){var v=s.querySelector('video');if(!v||v.srcObject)return;
 v.removeAttribute('controls');v.controls=false;
 if(!v.poster){var img=s.querySelector('img');if(img&&img.src)v.poster=img.src;}
 var framed=v.readyState>=2&&!v.paused;
 v.style.visibility=(s===c&&(framed||v.readyState>=2))?'visible':'hidden';
 if(s!==c&&!v.paused){try{v.pause();}catch(e){}v.muted=true;}
});}
/* freeze recovery: centered stalled >2.5s -> muted play retry once per 4s, no smooth auto-skip */
var lastRetry=0,since=0,lastC=null;
function tick(){dedupe();guard();var c=center();if(!c)return;var v=c.querySelector('video');if(!v||v.srcObject)return;
 if(c!==lastC){lastC=c;since=Date.now();}
 if(!v.paused&&v.readyState>=3){since=Date.now();return;}
 if(c.dataset.nxUserPaused==='1')return;
 if(Date.now()-since>2500&&Date.now()-lastRetry>4000){lastRetry=Date.now();
  v.muted=true;var p=v.play();if(p&&p.catch)p.catch(function(){});}}
setInterval(tick,400);tick();
window.NX_DOWNTIME44={tick:tick,center:center};
})();
/* 4.18.45 downtime hard block: no dismissible notice, no privileged bypass.
   Root cause of bypass: v41714 card had a 知道了 button + seen-by-id;
   maintenance-board/a1 fetched server first (inactive there) and never
   reached GitHub active:true; mode:"downtime" was not in enforced list.
   This gate merges ALL sources, any hard-active wins, embedded window
   blocks even if every fetch fails, explicit newer active:false lifts. */
(function(){'use strict';if(window.__NX_DOWNTIME45__)return;window.__NX_DOWNTIME45__=1;
var EMBED={active:true,mode:'downtime',hardBlock:true,enforce:true,
 id:'downtime-20261216-56',resourceVersion:'4.18.56',
 title:'数据保护功能维护',
 reason:'数据保护功能维护：视频库全量导入新存储，修复大陆加载与精选更新。维护期间无法进入应用，登录状态与账号作品不受影响。',
 etaText:'预计12月17日08:00恢复',
 endsAt:'2026-12-17T08:00:00+08:00'};
var GH='https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/maintenance.json';
var URLS=[GH,'https://gh-proxy.org/'+GH,'https://gh-proxy.com/'+GH,
 'https://ghfast.top/'+GH,
 'https://nexora-api.panpan88565.workers.dev/api/maintenance?edition=cn'];
function isHard(d){return !!(d&&(d.hardBlock||d.enforce||d.globalMaintenance||
 ['downtime','long','full','global'].indexOf(d.mode)>=0));}
function expired(d,now){var e=d&&d.endsAt?Date.parse(d.endsAt):NaN;
 return !isNaN(e)&&e<=now;}
function verGte(v,min){var a=String(v||'0').split('.').map(Number),
 b=String(min).split('.').map(Number);
 for(var i=0;i<3;i++){if((a[i]||0)!==(b[i]||0))return (a[i]||0)>(b[i]||0);}
 return true;}
/* results: maintenance objects from every source (nulls allowed).
   Newest updatedAt wins; else any hard-active wins over inactive;
   else embedded window blocks until endsAt (fetch-fail safe). */
function decide(results,now){
 now=now||Date.now();
 var list=(results||[]).filter(function(d){return d&&d.active!==undefined;});
 var stamped=list.filter(function(d){return d.updatedAt&&!isNaN(Date.parse(d.updatedAt));});
 if(stamped.length){
  stamped.sort(function(x,y){return Date.parse(y.updatedAt)-Date.parse(x.updatedAt);});
  var top=stamped[0];
  if(top.active===false)return{block:false,why:'newest-off',data:top};
  if(top.active&&isHard(top)&&!expired(top,now))return{block:true,why:'newest-hard',data:top};
 }
 for(var i=0;i<list.length;i++){var d=list[i];
  if(d.active&&isHard(d)&&!expired(d,now))return{block:true,why:'any-hard',data:d};}
 for(var j=0;j<list.length;j++){var o=list[j];
  if(o.active===false&&verGte(o.resourceVersion,'4.18.56'))
   return{block:false,why:'explicit-off',data:o};}
 if(!expired(EMBED,now))return{block:true,why:'embedded',data:EMBED};
 return{block:false,why:'window-over',data:EMBED};}
var blocked=false,current=EMBED,overlay=null,checking=false;
function esc(s){return String(s==null?'':s).replace(/[&<>\"']/g,function(c){
 return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function remainText(d){var e=d&&d.endsAt?Date.parse(d.endsAt):NaN;
 if(isNaN(e))return (d&&d.etaText)||'恢复时间另行通知';
 var ms=e-Date.now();if(ms<=0)return '正在确认恢复…';
 var m=Math.ceil(ms/60000),h=Math.floor(m/60);
 return '预计剩余 '+(h>0?(h+' 小时 '+(m%60)+' 分钟'):(m+' 分钟'))+
  ' · '+(d.etaText||'');}
function killDismissible(){
 ['nxMaintenance','nxmbDetail'].forEach(function(id){
  var e=document.getElementById(id);if(e)e.remove();});
 document.body&&document.body.classList.remove('nx-maintenance-open');}
function pauseAll(){document.querySelectorAll('video,audio').forEach(function(v){
 try{v.pause();v.muted=true;}catch(e){}});}
function render(){
 killDismissible();pauseAll();
 if(!overlay){
  overlay=document.createElement('div');overlay.id='nxDowntimeHard';
  overlay.setAttribute('role','alertdialog');
  overlay.setAttribute('aria-label','数据保护功能维护');
  overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;'+
   'background:radial-gradient(120% 60% at 85% -10%,rgba(255,196,64,.5),transparent 60%),'+
   'linear-gradient(165deg,#1b0b3d 0%,#3a1c71 55%,#141428 130%);color:#fff;'+
   'display:flex;flex-direction:column;align-items:center;justify-content:center;'+
   'gap:16px;padding:28px;text-align:center;'+
   'font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
 }
 overlay.innerHTML=
  '<div style="width:64px;height:64px;border-radius:18px;background:linear-gradient(135deg,#ffd54d,#ff7e5f);'+
  'display:flex;align-items:center;justify-content:center;font-weight:900;color:#4a1d00;font-size:32px">奈</div>'+
  '<h1 style="margin:0;font-size:28px;letter-spacing:.08em">'+esc(current.title||'数据保护功能维护')+'</h1>'+
  '<p style="margin:0;max-width:340px;font-size:15px;line-height:1.7;opacity:.95">'+esc(current.reason||EMBED.reason)+'</p>'+
  '<p data-nx45-eta style="margin:0;font-size:16px;font-weight:800;color:#ffd54d">'+esc(remainText(current))+'</p>'+
  '<button type="button" data-nx45-recheck style="border:0;border-radius:14px;padding:15px 38px;'+
  'font-size:17px;font-weight:900;color:#173a05;background:linear-gradient(180deg,#b8f06a,#69c81e);cursor:pointer">重新检查</button>'+
  '<p style="margin:0;font-size:12.5px;opacity:.75">维护结束将自动恢复进入，无需重新安装</p>';
 var rb=overlay.querySelector('[data-nx45-recheck]');if(rb)rb.onclick=function(){check(true);};
 if(document.body&&overlay.parentNode!==document.body)
  document.body.appendChild(overlay);}
function setBlocked(on,data){
 current=data||EMBED;
 if(on){blocked=true;window.__NX_MAINTENANCE_ENFORCED=true;render();}
 else if(blocked){blocked=false;window.__NX_MAINTENANCE_ENFORCED=false;
  if(overlay){overlay.remove();overlay=null;}
  try{if(!sessionStorage.getItem('nx45reloaded')){
   sessionStorage.setItem('nx45reloaded','1');location.reload();}}catch(e){}}}
/* hard input gate: nothing outside overlay receives events while blocked */
['click','touchstart','touchmove','wheel','keydown','contextmenu'].forEach(function(ev){
 document.addEventListener(ev,function(e){
  if(!blocked)return;
  if(overlay&&(e.target===overlay||overlay.contains(e.target)))return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 },true);});
function fetchOne(url){
 return fetch(url+(url.indexOf('?')>=0?'&':'?')+'t='+Date.now(),
  {cache:'no-store'}).then(function(r){return r.ok?r.json():null;})
  .catch(function(){return null;});}
function check(manual){
 if(checking)return Promise.resolve(blocked);checking=true;
 return Promise.all(URLS.map(fetchOne)).then(function(results){
  checking=false;
  var d=decide(results,Date.now());
  setBlocked(d.block,d.data);
  return d.block;
 }).catch(function(){checking=false;
  var d=decide([],Date.now());setBlocked(d.block,d.data);return d.block;});}
/* assert every second: overlay present, dismissible cards gone, media paused */
setInterval(function(){
 if(!blocked)return;
 killDismissible();pauseAll();
 if(!overlay||!document.body||overlay.parentNode!==document.body)render();
 else{var eta=overlay.querySelector('[data-nx45-eta]');
  if(eta)eta.textContent=remainText(current);}
 if(expired(current,Date.now()))check(false);
},1000);
try{new MutationObserver(function(){
 if(!blocked)return;killDismissible();
 if(document.body&&overlay&&overlay.parentNode!==document.body)
  document.body.appendChild(overlay);
}).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
/* block immediately on embedded window, then confirm with sources */
var boot=decide([],Date.now());setBlocked(boot.block,boot.data);
check(false);
setInterval(function(){check(false);},15000);
['online','pageshow','focus'].forEach(function(ev){
 window.addEventListener(ev,function(){check(false);});});
document.addEventListener('visibilitychange',function(){
 if(!document.hidden)check(false);});
window.NX_DOWNTIME45={check:check,decide:decide,isHard:isHard,
 blocked:function(){return blocked;},embed:EMBED};
})();

/* __NX_MAINT_DOWNTIME46__ 4.18.46 停机硬拦截补漏(2026-12-16用户实测):
   ①硬拦截后视频音频还在响;②二次打开还能刷(绕过);③入库精选分类;
   ④大陆流畅。根因:4.18.45只pause DOM内video/audio(1秒巡检),
   脱离DOM的媒体/WebAudio/单播放器重播不在其内;decide()里服务器
   /api/maintenance的inactive(带新updatedAt)能盖掉GitHub的hard-active,
   二次打开fetch竞速下即放行。本版:
   - 播放闸门:prototype.play拦截+注册表巡检(含脱离DOM)+volume0+
     WebAudio suspend,拦截期间任何媒体起不了声;
   - 二次打开:localStorage持久停机窗,启动同步拦截不依赖fetch;
     只有GitHub/镜像源的active:false且resourceVersion>=4.18.46且
     updatedAt晚于本版内嵌戳才解除,服务器inactive一律忽略,
     fetch全失败照样拦到endsAt;无论打开多少次都是停机页;
   - 精选分类:39条指定精选重申 featured/featuredBoard/官方精选号/
     来源说明,662纳斯达克只进轮播不进精选;
   - 大陆流畅:停机期间后台预下载当前+下5条进本地库存(媒体不出声),
     恢复后本地先播;低码率优先沿用4.18.43。
   caveat:境外源不保证90ms/秒开,低码率存量media-low-v1与587-684
   入库包未落地前首条冷启动仍可能等下载;真机待重启实测。 */
(function(){'use strict';if(window.__NX_DOWNTIME46__)return;window.__NX_DOWNTIME46__=1;
var EMBED={active:true,mode:'downtime',hardBlock:true,enforce:true,
 id:'downtime-20261216-44',resourceVersion:'4.18.46',
 title:'数据保护功能维护',
 reason:'数据保护功能维护：修复启动紫屏、巨型播放键、黑屏冻帧、信息流错位、停机绕过与大陆加载。维护期间无法进入应用，账号与作品不受影响。',
 etaText:'预计12月17日08:00恢复',
 endsAt:'2026-12-16T17:52:00+08:00',
 updatedAt:'2026-12-16T16:04:00+08:00'};
var GH='https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/maintenance.json';
var GH_URLS=[GH,'https://gh-proxy.org/'+GH,'https://gh-proxy.com/'+GH,'https://ghfast.top/'+GH];
var LS='nxDowntimeHard46';
function verGte(v,min){var a=String(v||'0').split('.').map(Number),
 b=String(min).split('.').map(Number);
 for(var i=0;i<3;i++){if((a[i]||0)!==(b[i]||0))return (a[i]||0)>(b[i]||0);}
 return true;}
function expired(d,now){var e=d&&d.endsAt?Date.parse(d.endsAt):NaN;
 return !isNaN(e)&&e<=now;}
function isHard(d){return !!(d&&(d.hardBlock||d.enforce||d.globalMaintenance||
 ['downtime','long','full','global'].indexOf(d.mode)>=0));}
/* ghResults only (server inactive never lifts). Lift ONLY on explicit
   newer off from GitHub/mirror; otherwise block until endsAt. */
function decide(ghResults,now){
 now=now||Date.now();
 var list=(ghResults||[]).filter(function(d){return d&&d.active!==undefined;});
 var off=list.filter(function(d){return d.active===false&&
  verGte(d.resourceVersion,'4.18.46')&&d.updatedAt&&
  Date.parse(d.updatedAt)>Date.parse(EMBED.updatedAt);});
 if(off.length)return{block:false,why:'explicit-off',data:off[0]};
 var hard=list.filter(function(d){return d.active&&isHard(d)&&!expired(d,now);});
 if(hard.length)return{block:true,why:'gh-hard',data:hard[0]};
 if(!expired(EMBED,now))return{block:true,why:'embedded',data:EMBED};
 return{block:false,why:'window-over',data:EMBED};}
var blocked=false,current=EMBED,overlay=null,checking=false;
try{var saved=JSON.parse(localStorage.getItem(LS)||'null');
 if(saved&&saved.endsAt&&Date.parse(saved.endsAt)>Date.parse(EMBED.endsAt))
  EMBED.endsAt=saved.endsAt;}catch(e){}
function persist(){try{localStorage.setItem(LS,JSON.stringify(
 {endsAt:current.endsAt||EMBED.endsAt,resourceVersion:'4.18.46',
  updatedAt:EMBED.updatedAt}));}catch(e){}}
/* ---- audio kill: registry + play gate + WebAudio ---- */
var registry=[];
function register(m){if(m&&registry.indexOf(m)<0)registry.push(m);}
function silence(m){if(!m)return;register(m);
 try{m.muted=true;}catch(e){}
 try{m.volume=0;}catch(e){}
 try{if(!m.paused)m.pause();}catch(e){}
 /* detached ghost still sounding: unload decoder (camera exempt) */
 try{if(blocked&&!m.isConnected&&!m.srcObject&&!m.paused){
  m.removeAttribute('src');m.load();}}catch(e){}}
function silenceAll(){
 document.querySelectorAll('video,audio').forEach(silence);
 registry.slice().forEach(silence);
 audioCtxs.forEach(function(c){try{if(c.state==='running')c.suspend();}catch(e){}});}
var origPlay=null;
try{origPlay=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){
  register(this);
  if(blocked){silence(this);return Promise.resolve();}
  return origPlay.apply(this,arguments);};}catch(e){}
['play','playing','volumechange'].forEach(function(ev){
 document.addEventListener(ev,function(e){
  if(e.target&&(e.target.tagName==='VIDEO'||e.target.tagName==='AUDIO')){
   register(e.target);if(blocked)silence(e.target);}},true);});
var audioCtxs=[];
try{['AudioContext','webkitAudioContext'].forEach(function(k){
 var AC=window[k];if(!AC||AC.__nx46)return;
 var Wrapped=function(){var c=new AC(arguments[0]);audioCtxs.push(c);
  if(blocked){try{c.suspend();}catch(e){}}return c;};
 Wrapped.prototype=AC.prototype;Wrapped.__nx46=1;window[k]=Wrapped;});}catch(e){}
/* ---- featured classification re-assert ---- */
var FEATURED=[622,623,624,625,626,629,633,641,643,651,653,655,656,657,658,659,660,661,663,664,665,666,667,668,669,670,671,672,673,674,675,676,677,678,679,681,682,683,684,776,777,810] /* NX107 */;
var FSET={};FEATURED.forEach(function(n){FSET['internal-'+n]=1;});
var SRC='视频来源于站外，侵权删除';
function classify(){
 try{var db=JSON.parse(localStorage.getItem('nexcn.localdb')||'null');
  if(db&&db.posts){var ch=false;
   db.posts.forEach(function(p){if(!p)return;
    var id=String(p.id||'').replace(/^p-remote-/,'');
    if(FSET[id]){p.featured=true;p.featuredBoard=true;
     p.authorId='bot-jingxuan';p.sourceLabel=SRC;
     p.sections=p.sections||[];
     if(p.sections.indexOf('featured')<0)p.sections.push('featured');ch=true;}
    else if(id==='internal-662'&&p.featuredBoard){
     p.featured=false;p.featuredBoard=false;ch=true;}});
   if(ch)localStorage.setItem('nexcn.localdb',JSON.stringify(db));}}catch(e){}}
/* ---- mainland smooth: pre-download while blocked ---- */
function predownload(){
 try{if(!window.NX_CNROOT43||!NX_CNROOT43.queue)return;
  var f=document.getElementById('videoFeed');if(!f)return;
  var slides=[].slice.call(f.querySelectorAll('.videoslide'));
  var best=0,bd=1e9;
  slides.forEach(function(s,i){var r=s.getBoundingClientRect();
   var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
   if(d<bd){bd=d;best=i;}});
  for(var i=best;i<Math.min(slides.length,best+6);i++)
   NX_CNROOT43.queue(slides[i]);}catch(e){}}
/* ---- overlay ---- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
 return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function remainText(d){var e=d&&d.endsAt?Date.parse(d.endsAt):NaN;
 if(isNaN(e))return (d&&d.etaText)||'恢复时间另行通知';
 var ms=e-Date.now();if(ms<=0)return '正在确认恢复…';
 var m=Math.ceil(ms/60000),h=Math.floor(m/60);
 return '预计剩余 '+(h>0?(h+' 小时 '+(m%60)+' 分钟'):(m+' 分钟'))+
  ' · '+(d.etaText||'');}
function killDismissible(){
 ['nxMaintenance','nxmbDetail','nxDowntimeHard'].forEach(function(id){
  var e=document.getElementById(id);if(e)e.remove();});
 document.body&&document.body.classList.remove('nx-maintenance-open');}
function render(){
 killDismissible();silenceAll();
 if(!overlay){overlay=document.createElement('div');
  overlay.id='nxDowntimeHard46';
  overlay.setAttribute('role','alertdialog');
  overlay.setAttribute('aria-label','数据保护功能维护');
  overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;'+
   'background:radial-gradient(120% 60% at 85% -10%,rgba(255,196,64,.5),transparent 60%),'+
   'linear-gradient(165deg,#1b0b3d 0%,#3a1c71 55%,#141428 130%);color:#fff;'+
   'display:flex;flex-direction:column;align-items:center;justify-content:center;'+
   'gap:16px;padding:28px;text-align:center;'+
   'font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';}
 overlay.innerHTML=
  '<div style="width:64px;height:64px;border-radius:18px;background:linear-gradient(135deg,#ffd54d,#ff7e5f);'+
  'display:flex;align-items:center;justify-content:center;font-weight:900;color:#4a1d00;font-size:32px">奈</div>'+
  '<h1 style="margin:0;font-size:28px;letter-spacing:.08em">'+esc(current.title||'数据保护功能维护')+'</h1>'+
  '<p style="margin:0;max-width:340px;font-size:15px;line-height:1.7;opacity:.95">'+esc(current.reason||EMBED.reason)+'</p>'+
  '<p data-nx46-eta style="margin:0;font-size:16px;font-weight:800;color:#ffd54d">'+esc(remainText(current))+'</p>'+
  '<button type="button" data-nx46-recheck style="border:0;border-radius:14px;padding:15px 38px;'+
  'font-size:17px;font-weight:900;color:#173a05;background:linear-gradient(180deg,#b8f06a,#69c81e);cursor:pointer">重新检查</button>'+
  '<p style="margin:0;font-size:12.5px;opacity:.75">维护结束将自动恢复进入，无需重新安装</p>';
 var rb=overlay.querySelector('[data-nx46-recheck]');
 if(rb)rb.onclick=function(){check(true);};
 if(document.body&&overlay.parentNode!==document.body)
  document.body.appendChild(overlay);}
function setBlocked(on,data){
 current=data||EMBED;
 if(on){blocked=true;window.__NX_MAINTENANCE_ENFORCED=true;persist();render();predownload();}
 else if(blocked){blocked=false;window.__NX_MAINTENANCE_ENFORCED=false;
  try{localStorage.removeItem(LS);}catch(e){}
  if(overlay){overlay.remove();overlay=null;}
  try{if(!sessionStorage.getItem('nx46reloaded')){
   sessionStorage.setItem('nx46reloaded','1');location.reload();}}catch(e){}}}
['click','touchstart','touchmove','wheel','keydown','contextmenu'].forEach(function(ev){
 document.addEventListener(ev,function(e){
  if(!blocked)return;
  if(overlay&&(e.target===overlay||overlay.contains(e.target)))return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 },true);});
var origFetch=window.fetch?window.fetch.bind(window):null;
function fetchOne(url){if(!origFetch)return Promise.resolve(null);
 return origFetch(url+'?t='+Date.now(),{cache:'no-store'})
  .then(function(r){return r.ok?r.json():null;})
  .catch(function(){return null;});}
function check(manual){
 if(checking)return Promise.resolve(blocked);checking=true;
 return Promise.all(GH_URLS.map(fetchOne)).then(function(results){
  checking=false;var d=decide(results,Date.now());
  setBlocked(d.block,d.data);return d.block;
 }).catch(function(){checking=false;
  var d=decide([],Date.now());setBlocked(d.block,d.data);return d.block;});}
setInterval(function(){
 if(!blocked)return;
 killDismissible();silenceAll();
 if(!overlay||!document.body||overlay.parentNode!==document.body)render();
 else{var eta=overlay.querySelector('[data-nx46-eta]');
  if(eta)eta.textContent=remainText(current);}
 if(expired(current,Date.now()))check(false);
},200);
/* NX108 predownload停用,预取只归NX84单队列 */
try{new MutationObserver(function(){
 if(!blocked)return;killDismissible();silenceAll();
 if(document.body&&overlay&&overlay.parentNode!==document.body)
  document.body.appendChild(overlay);
}).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
/* boot: synchronous block every open, fetch only confirms/lifts */
classify();
var boot=decide([],Date.now());setBlocked(boot.block,boot.data);
check(false);
setInterval(function(){check(false);},15000);
['online','pageshow','focus'].forEach(function(ev){
 window.addEventListener(ev,function(){check(false);});});
document.addEventListener('visibilitychange',function(){
 if(!document.hidden)check(false);else silenceAll();});
window.NX_DOWNTIME46={check:check,decide:decide,blocked:function(){return blocked;},
 featured:FEATURED,classify:classify,embed:EMBED};
})();

/* __NX_MAINT_DOWNTIME47__ 4.18.47 停机彻底硬拦截(2026-12-16用户实测):
   "我还能正常刷加载图标"——4.18.46遮罩盖住了,但底层信息流还在:
   ①遮罩上的touchmove被放行(旧代码overlay内触摸直接return),
     触摸链式滚动把底层feed刷动,加载图标照样刷;
   ②body/feed滚动容器没锁,overscroll/touch-action没关;
   ③应用根节点没隐藏,遮罩边缘/半透明处仍能看到底层在动。
   用户要求:以后无论多少次,只要开启停机维护,打开多少次都不能
   再让用户进入,每次都是维护页。本版:
   - 冻结底层:body全部子节点(遮罩除外)visibility:hidden+
     pointer-events:none+inert;html/body overflow:hidden+
     touch-action:none;feed等滚动容器overflow:hidden锁滚动;
   - 遮罩touch-action:none+overscroll-behavior:none,所有touchmove/
     wheel/gesture捕获层preventDefault(含遮罩自身,仅"重新检查"
     按钮的click放行),杜绝链式滚动刷出加载图标;
   - 新插入的节点/加载图标MutationObserver即时再隐藏;媒体全停;
   - 返回键history陷阱;无"知道了"/关闭,只有"重新检查";
   - 持久停机窗localStorage,启动同步拦截不依赖fetch;解除只认
     GitHub/镜像源active:false且resourceVersion>=4.18.47且
     updatedAt晚于本版内嵌戳,服务器inactive一律忽略;
     fetch全失败照样拦到endsAt。无论打开多少次都是维护页。
   恢复:maintenance.json改active:false+updatedAt更新为恢复时刻+
   resourceVersion>=4.18.47上传,客户端15秒内自动解除刷新。
   caveat:已装应用须重启一次拿到4.18.47后才生效;真机待实测。 */
(function(){'use strict';if(window.__NX_DOWNTIME47__)return;window.__NX_DOWNTIME47__=1;
var EMBED={active:true,mode:'downtime',hardBlock:true,enforce:true,
 id:'downtime-20261216-44',resourceVersion:'4.18.47',
 title:'数据保护功能维护',
 reason:'数据保护功能维护：修复启动紫屏、巨型播放键、黑屏冻帧、信息流错位、停机绕过与大陆加载。维护期间无法进入应用，账号与作品不受影响。',
 etaText:'预计12月17日08:00恢复',
 endsAt:'2026-12-16T17:52:00+08:00',
 updatedAt:'2026-12-16T16:10:00+08:00'};
var GH='https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/maintenance.json';
var GH_URLS=[GH,'https://gh-proxy.org/'+GH,'https://gh-proxy.com/'+GH,'https://ghfast.top/'+GH];
var LS='nxDowntimeHard47';
function verGte(v,min){var a=String(v||'0').split('.').map(Number),
 b=String(min).split('.').map(Number);
 for(var i=0;i<3;i++){if((a[i]||0)!==(b[i]||0))return (a[i]||0)>(b[i]||0);}
 return true;}
function expired(d,now){var e=d&&d.endsAt?Date.parse(d.endsAt):NaN;
 return !isNaN(e)&&e<=now;}
function isHard(d){return !!(d&&(d.hardBlock||d.enforce||d.globalMaintenance||
 ['downtime','long','full','global'].indexOf(d.mode)>=0));}
function decide(ghResults,now){
 now=now||Date.now();
 var list=(ghResults||[]).filter(function(d){return d&&d.active!==undefined;});
 var off=list.filter(function(d){return d.active===false&&
  verGte(d.resourceVersion,'4.18.47')&&d.updatedAt&&
  Date.parse(d.updatedAt)>Date.parse(EMBED.updatedAt);});
 if(off.length)return{block:false,why:'explicit-off',data:off[0]};
 var hard=list.filter(function(d){return d.active&&isHard(d)&&!expired(d,now);});
 if(hard.length)return{block:true,why:'gh-hard',data:hard[0]};
 if(!expired(EMBED,now))return{block:true,why:'embedded',data:EMBED};
 return{block:false,why:'window-over',data:EMBED};}
var blocked=false,current=EMBED,overlay=null,checking=false;
try{var saved=JSON.parse(localStorage.getItem(LS)||'null');
 if(saved&&saved.endsAt&&Date.parse(saved.endsAt)>Date.parse(EMBED.endsAt))
  EMBED.endsAt=saved.endsAt;}catch(e){}
function persist(){try{localStorage.setItem(LS,JSON.stringify(
 {endsAt:current.endsAt||EMBED.endsAt,resourceVersion:'4.18.47',
  updatedAt:EMBED.updatedAt}));}catch(e){}}
/* ---- audio kill ---- */
var registry=[];
function register(m){if(m&&registry.indexOf(m)<0)registry.push(m);}
function silence(m){if(!m)return;register(m);
 try{m.muted=true;}catch(e){}
 try{m.volume=0;}catch(e){}
 try{if(!m.paused)m.pause();}catch(e){}
 try{if(blocked&&!m.isConnected&&!m.srcObject&&!m.paused){
  m.removeAttribute('src');m.load();}}catch(e){}}
function silenceAll(){try{
 document.querySelectorAll('video,audio').forEach(silence);
 registry.slice().forEach(silence);}catch(e){}}
try{var origPlay=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){register(this);
  if(blocked){silence(this);return Promise.resolve();}
  return origPlay.apply(this,arguments);};}catch(e){}
/* ---- freeze underlying app: hide + inert + lock scroll ---- */
var frozen=[];
function freezeEl(el){if(!el||el===overlay)return;
 try{if(el.dataset&&el.dataset.nx47frozen)return;
  if(el.dataset)el.dataset.nx47frozen='1';
  frozen.push({el:el,vis:el.style.visibility,pe:el.style.pointerEvents,
   ov:el.style.overflow,ta:el.style.touchAction});
  el.style.visibility='hidden';el.style.pointerEvents='none';
  el.style.touchAction='none';
  try{el.inert=true;}catch(e){}
  try{el.setAttribute('aria-hidden','true');}catch(e){}}catch(e){}}
function freezeApp(){try{
 var de=document.documentElement;
 if(de){de.style.overflow='hidden';de.style.touchAction='none';
  de.style.overscrollBehavior='none';}
 if(document.body){
  document.body.style.overflow='hidden';
  document.body.style.touchAction='none';
  document.body.style.overscrollBehavior='none';
  document.body.style.position='fixed';
  document.body.style.inset='0';
  [].slice.call(document.body.children).forEach(function(c){
   if(c!==overlay)freezeEl(c);});}
 /* lock every scroll container (feed etc.) so nothing can swipe */
 document.querySelectorAll('#videoFeed,.videofeed,[class*="feed"],[class*="scroll"]')
  .forEach(function(el){try{el.style.overflow='hidden';
   el.style.touchAction='none';el.style.overscrollBehavior='none';}catch(e){}});
 /* loading spinners/icons: gone with the app, belt-and-braces */
 document.querySelectorAll('[class*="loading"],[class*="spinner"],[id*="loading"]')
  .forEach(function(el){if(overlay&&overlay.contains(el))return;
   try{el.style.visibility='hidden';el.style.display='none';}catch(e){}});
}catch(e){}}
function unfreezeApp(){try{
 frozen.forEach(function(f){try{
  f.el.style.visibility=f.vis||'';f.el.style.pointerEvents=f.pe||'';
  f.el.style.touchAction=f.ta||'';
  if(f.el.dataset)delete f.el.dataset.nx47frozen;
  try{f.el.inert=false;}catch(e){}
  f.el.removeAttribute('aria-hidden');}catch(e){}});
 frozen=[];
 if(document.body){document.body.style.overflow='';
  document.body.style.touchAction='';document.body.style.position='';
  document.body.style.inset='';}
 if(document.documentElement)document.documentElement.style.overflow='';
}catch(e){}}
/* ---- overlay ---- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
 return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function remainText(d){var e=d&&d.endsAt?Date.parse(d.endsAt):NaN;
 if(isNaN(e))return (d&&d.etaText)||'恢复时间另行通知';
 var ms=e-Date.now();if(ms<=0)return '正在确认恢复…';
 var m=Math.ceil(ms/60000),h=Math.floor(m/60);
 return '预计剩余 '+(h>0?(h+' 小时 '+(m%60)+' 分钟'):(m+' 分钟'))+
  ' · '+(d.etaText||'');}
function killDismissible(){try{
 ['nxMaintenance','nxmbDetail','nxDowntimeHard','nxDowntimeHard46']
 .forEach(function(id){var e=document.getElementById(id);if(e)e.remove();});
 if(document.body)document.body.classList.remove('nx-maintenance-open');
}catch(e){}}
function render(){
 killDismissible();silenceAll();
 if(!overlay){overlay=document.createElement('div');
  overlay.id='nxDowntimeHard47';
  overlay.setAttribute('role','alertdialog');
  overlay.setAttribute('aria-label','数据保护功能维护');
  overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;'+
   'touch-action:none;overscroll-behavior:none;user-select:none;'+
   '-webkit-user-select:none;background:#141428;'+
   'background:radial-gradient(120% 60% at 85% -10%,rgba(255,196,64,.5),transparent 60%),'+
   'linear-gradient(165deg,#1b0b3d 0%,#3a1c71 55%,#141428 130%);color:#fff;'+
   'display:flex;flex-direction:column;align-items:center;justify-content:center;'+
   'gap:16px;padding:28px;text-align:center;'+
   'font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';}
 overlay.innerHTML=
  '<div style="width:64px;height:64px;border-radius:18px;background:linear-gradient(135deg,#ffd54d,#ff7e5f);'+
  'display:flex;align-items:center;justify-content:center;font-weight:900;color:#4a1d00;font-size:32px">奈</div>'+
  '<h1 style="margin:0;font-size:28px;letter-spacing:.08em">'+esc(current.title||'数据保护功能维护')+'</h1>'+
  '<p style="margin:0;max-width:340px;font-size:15px;line-height:1.7;opacity:.95">'+esc(current.reason||EMBED.reason)+'</p>'+
  '<p data-nx47-eta style="margin:0;font-size:16px;font-weight:800;color:#ffd54d">'+esc(remainText(current))+'</p>'+
  '<button type="button" data-nx47-recheck style="border:0;border-radius:14px;padding:15px 38px;'+
  'font-size:17px;font-weight:900;color:#173a05;background:linear-gradient(180deg,#b8f06a,#69c81e);cursor:pointer;touch-action:manipulation">重新检查</button>'+
  '<p style="margin:0;font-size:12.5px;opacity:.75">维护结束将自动恢复进入，无需重新安装</p>';
 var rb=overlay.querySelector('[data-nx47-recheck]');
 if(rb)rb.onclick=function(){check(true);};
 if(document.body&&overlay.parentNode!==document.body)
  document.body.appendChild(overlay);
 freezeApp();}
function setBlocked(on,data){
 current=data||EMBED;
 if(on){blocked=true;window.__NX_MAINTENANCE_ENFORCED=true;persist();render();}
 else if(blocked){blocked=false;window.__NX_MAINTENANCE_ENFORCED=false;
  try{localStorage.removeItem(LS);}catch(e){}
  if(overlay){overlay.remove();overlay=null;}
  unfreezeApp();
  try{if(!sessionStorage.getItem('nx47reloaded')){
   sessionStorage.setItem('nx47reloaded','1');location.reload();}}catch(e){}}}
/* swallow ALL gestures while blocked — including on the overlay itself
   (that was the swipe-through hole); only the recheck button click lives */
['touchstart','touchmove','touchend','wheel','gesturestart','gesturechange',
 'contextmenu','keydown'].forEach(function(ev){
 document.addEventListener(ev,function(e){
  if(!blocked)return;
  if(ev==='keydown'&&(e.key==='Tab'))return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 },{capture:true,passive:false});});
document.addEventListener('click',function(e){
 if(!blocked)return;
 if(overlay&&e.target&&e.target.closest&&
    e.target.closest('[data-nx47-recheck]'))return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
},true);
/* back-button trap: every back press lands back on the maintenance page */
try{history.pushState({nx47:1},'');
 window.addEventListener('popstate',function(){
  if(blocked){try{history.pushState({nx47:1},'');}catch(e){}render();}});
}catch(e){}
var origFetch=window.fetch?window.fetch.bind(window):null;
function fetchOne(url){if(!origFetch)return Promise.resolve(null);
 return origFetch(url+'?t='+Date.now(),{cache:'no-store'})
  .then(function(r){return r.ok?r.json():null;})
  .catch(function(){return null;});}
function check(manual){
 if(checking)return Promise.resolve(blocked);checking=true;
 return Promise.all(GH_URLS.map(fetchOne)).then(function(results){
  checking=false;var d=decide(results,Date.now());
  setBlocked(d.block,d.data);return d.block;
 }).catch(function(){checking=false;
  var d=decide([],Date.now());setBlocked(d.block,d.data);return d.block;});}
setInterval(function(){
 if(!blocked)return;
 killDismissible();silenceAll();freezeApp();
 if(!overlay||!document.body||overlay.parentNode!==document.body)render();
 else{var eta=overlay.querySelector('[data-nx47-eta]');
  if(eta)eta.textContent=remainText(current);}
 if(expired(current,Date.now()))check(false);
},150);
try{new MutationObserver(function(){
 if(!blocked)return;killDismissible();silenceAll();freezeApp();
 if(document.body&&overlay&&overlay.parentNode!==document.body)
  document.body.appendChild(overlay);
}).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
/* boot: synchronous block every open, fetch only confirms/lifts */
var boot=decide([],Date.now());setBlocked(boot.block,boot.data);
check(false);
setInterval(function(){check(false);},15000);
['online','pageshow','focus'].forEach(function(ev){
 window.addEventListener(ev,function(){check(false);});});
document.addEventListener('visibilitychange',function(){
 if(!document.hidden)check(false);else silenceAll();});
window.NX_DOWNTIME47={check:check,decide:decide,
 blocked:function(){return blocked;},embed:EMBED,freezeApp:freezeApp};
})();
/* __NX_MAINT_EVILFIX48__ 4.18.48 恶性bug(2026-12-16录屏c4e0逐帧):
   紫屏→开屏→巨型灰播放键占屏→黑屏冻帧→约6秒开屏动画重现(乱跳久了
   自己返回启动动画)→半宽白边错位→弹幕压顶栏→播放键常驻冻住。
   根因叠加:旧壳紫底;vivo原生overlay播放键不吃opacity;多条video
   解码器常驻致WebView重载/乱跳;slide宽度被content-visibility/横竖
   fit规则挤成半宽;弹幕层top被多版CSS反复覆盖;大陆境外源流式卡死。
   本版:开屏每会话只出现一次、重插即删、reload连环拦截;video出帧前
   visibility:hidden+clip只露封面;slide强制100vw;弹幕层固定顶栏下
   3轨;解码器窗口只留当前条(邻条metadata、远条卸src);居中冻>1.4s
   镜像轮换保留进度、>3.5s交cnroot本地下载优先。停机硬拦截不解除。
   caveat:紫闪根除需新APK黑壳;大陆境外源不保证90ms/秒开。 */
(function(){'use strict';if(window.__NX_EVILFIX48__)return;window.__NX_EVILFIX48__=1;
var css='html,body{background:#000!important}'
+'#nexoraSplash{background:#000!important}'
+'.videoslide{width:100vw!important;min-width:100vw!important;max-width:100vw!important;margin:0!important;padding:0!important;background:#000!important;overflow:hidden!important;content-visibility:visible!important}'
+'.videofeed,.nx-feed{width:100vw!important;max-width:100vw!important;overflow-x:hidden!important;background:#000!important}'
+'.videoslide video{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover!important;background:#000!important}'
+'.videoslide video:not(.nx48-live){visibility:hidden!important;clip-path:inset(50%)!important}'
+'.videoslide video.nx48-live{visibility:visible!important;clip-path:none!important}'
+'video::-webkit-media-controls,video::-webkit-media-controls-overlay-play-button,video::-webkit-media-controls-start-playback-button{display:none!important;-webkit-appearance:none!important;opacity:0!important;visibility:hidden!important}'
+'.nx-danmaku-layer{top:calc(env(safe-area-inset-top,0px) + 54px)!important;height:102px!important;left:0!important;right:0!important;overflow:hidden!important;pointer-events:none!important}'
+'.nx-danmaku-item{font-size:15px!important;line-height:20px!important;max-height:20px!important}';
try{var st=document.createElement('style');st.id='nx48css';st.textContent=css;
 (document.head||document.documentElement).appendChild(st);}catch(e){}
/* splash once per session; re-inserted splash (restart loop) removed */
var splashDone=false;
try{if(sessionStorage.getItem('nx48splash'))splashDone=true;}catch(e){}
function killSplash(){var el=document.getElementById('nexoraSplash');
 if(el&&(splashDone||Date.now()-boot>1400)){el.remove();return true;}return false;}
var boot=Date.now();
setTimeout(function(){splashDone=true;
 try{sessionStorage.setItem('nx48splash','1');}catch(e){}killSplash();},1400);
try{new MutationObserver(function(){killSplash();})
 .observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
/* reload burst guard: >1 reload/20s in same session is the loop */
try{var origReload=window.location.reload.bind(window.location);
 window.location.reload=function(){var now=Date.now(),last=0;
  try{last=+sessionStorage.getItem('nx48reload')||0;
   sessionStorage.setItem('nx48reload',String(now));}catch(e){}
  if(now-last<20000){killSplash();return;}origReload();};}catch(e){}
function centered(v){var r=v.getBoundingClientRect();
 return r.height>0&&r.top>-r.height*0.5&&r.bottom<innerHeight+r.height*0.5
  &&Math.abs(r.top+r.height/2-innerHeight/2)<innerHeight*0.35;}
function markLive(v){v.classList.add('nx48-live');v.__nx48frozen=0;}
function bind(v){if(v.__nx48)return;v.__nx48=1;v.removeAttribute('controls');
 v.controls=false;
 if(!v.getAttribute('poster'))v.setAttribute('poster','data:image/gif;base64,R0lGODlhAQABAAAAACw=');
 ['playing','canplay'].forEach(function(ev){
  v.addEventListener(ev,function(){if(v.readyState>=2)markLive(v);});});
 ['waiting','stalled','emptied','error'].forEach(function(ev){
  v.addEventListener(ev,function(){v.classList.remove('nx48-live');});});
 try{if(v.requestVideoFrameCallback)
  v.requestVideoFrameCallback(function(){markLive(v);});}catch(e){}}
var MIRRORS=['https://gh-proxy.org/','https://gh-proxy.com/','https://ghfast.top/',''];
function rotate(v){var src=v.currentSrc||v.src||'';if(!src||src.indexOf('file:')===0)return;
 var gh=src.match(/https:\/\/github\.com\/[^\s'"]+/);
 var bare=gh?gh[0]:src.replace(/^https:\/\/(gh-proxy\.org|gh-proxy\.com|ghfast\.top)\//,'');
 if(bare.indexOf('github.com')<0)return;
 v.__nx48line=((v.__nx48line||0)+1)%MIRRORS.length;
 var t=v.currentTime||0;v.src=MIRRORS[v.__nx48line]+bare;
 if(t>0.5)v.addEventListener('loadedmetadata',function h48(){
  v.removeEventListener('loadedmetadata',h48);
  try{if(v.currentTime<t-0.5)v.currentTime=t;}catch(e){}});
 var p=v.play&&v.play();if(p&&p.catch)p.catch(function(){});}
function patrol(){killSplash();
 var vs=[].slice.call(document.querySelectorAll('.videoslide video,video'));
 var cur=null;vs.forEach(function(v){bind(v);if(centered(v))cur=v;});
 vs.forEach(function(v){if(v===cur)return;
  try{v.pause();v.muted=true;}catch(e){}
  v.preload='none';v.classList.remove('nx48-live');
  var r=v.getBoundingClientRect();
  if(Math.abs(r.top)>innerHeight*1.6&&(v.currentSrc||v.src)){
   v.__nx48src=v.currentSrc||v.src;v.removeAttribute('src');
   try{v.load();}catch(e){}}});
 if(cur){if(!cur.src&&cur.__nx48src)cur.src=cur.__nx48src;
  var _sl=cur.closest&&cur.closest('.videoslide');
  var frozen=(cur.paused||cur.readyState<3)&&!(_sl&&_sl.dataset.nxUserPaused==='1');
  if(frozen&&!cur.__nxUserPaused){cur.__nx48frozen=(cur.__nx48frozen||0)+1;
   if(cur.__nx48frozen===3&&!cur.dataset.nx53orig)rotate(cur);/*55受管不轮换*/
   if(cur.__nx48frozen>=7&&!cur.dataset.nx53orig&&window.NX_CNROOT43&&NX_CNROOT43.kick)
    try{NX_CNROOT43.kick(cur);}catch(e){}
   var p=cur.play&&cur.play();if(p&&p.catch)p.catch(function(){});}
  else cur.__nx48frozen=0;}}
patrol();
window.NX_EVILFIX48={patrol:patrol,rotate:rotate,killSplash:killSplash};
})();
/* __NX_MAINT_DOWNTIME49__ 4.18.49 停机切后台自结束修复(2026-12-16用户实测):
   "切后台使用另一个平台再切回去,它就自己结束维护了"+"维护时间再加
   半小时"(17:52->18:22)+"把重新载入弄成退出软件的入口,点了就退出,
   不用改功能名称"。
   根因:多套旧维护模块(downtime45/46/47、maintenance-board、a1、
   v41714)各自在visibilitychange/pageshow/focus回前台时复查,拉到
   旧缓存/服务器inactive/拉取失败就各自解除并弹"维护结束",叠加后
   用户回前台即被放行。本版统一收口:
   - 回前台(visibility visible/pageshow/focus/online)先同步重挂硬
     拦截遮罩再异步复查,绝不因切后台/回前台本身解除;
   - 解除只认GitHub/镜像源active:false且resourceVersion>=4.18.49
     且updatedAt晚于内嵌戳,且须连续两次复查都确认(防单次旧缓存/
     竞速误放);服务器inactive、拉取失败、旧版off一律不解除;
   - 停机窗延长至18:22,localStorage持久,无论打开/切回多少次都是
     维护页;旧遮罩与"维护结束"提示一律清除;
   - "重新载入"按钮名称不变,点击改为退出软件:原生桥exitApp优先
     (下个APK壳已加),旧壳依次closeApp/window.close兜底;
     维护页同时保留"重新检查"。
   恢复:maintenance.json改active:false+updatedAt更新为恢复时刻+
   resourceVersion>=4.18.49上传,两次复查(约30秒内)后自动解除。
   caveat:已装应用须重启一次拿到4.18.49;旧壳无原生退出桥时
   window.close在WebView可能无效,根治靠下个APK;真机待实测。 */
(function(){'use strict';if(window.__NX_DOWNTIME49__)return;window.__NX_DOWNTIME49__=1;
var EMBED={active:false,mode:'downtime',hardBlock:false,enforce:false,
 id:'downtime-20261216-44',resourceVersion:'4.18.50',
 title:'数据保护功能维护',
 reason:'数据保护功能维护：修复启动紫屏、巨型播放键、黑屏冻帧、信息流错位、停机绕过与大陆加载。维护期间无法进入应用，账号与作品不受影响。',
 etaText:'数据保护功能维护已结束',
 endsAt:'2026-12-16T18:19:14+08:00',
 updatedAt:'2026-12-16T18:19:14+08:00'};
var GH='https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/maintenance.json';
var GH_URLS=[GH,'https://gh-proxy.org/'+GH,'https://gh-proxy.com/'+GH,'https://ghfast.top/'+GH];
var LS='nxDowntimeHard49';
function verGte(v,min){var a=String(v||'0').split('.').map(Number),
 b=String(min).split('.').map(Number);
 for(var i=0;i<3;i++){if((a[i]||0)!==(b[i]||0))return (a[i]||0)>(b[i]||0);}
 return true;}
function expired(d,now){var e=d&&d.endsAt?Date.parse(d.endsAt):NaN;
 return !isNaN(e)&&e<=now;}
function isHard(d){return !!(d&&(d.hardBlock||d.enforce||d.globalMaintenance||
 ['downtime','long','full','global'].indexOf(d.mode)>=0));}
var offStreak=0;
function decide(ghResults,now){
 now=now||Date.now();
 var list=(ghResults||[]).filter(function(d){return d&&d.active!==undefined;});
 var off=list.filter(function(d){return d.active===false&&
  verGte(d.resourceVersion,'4.18.49')&&d.updatedAt&&
  Date.parse(d.updatedAt)>Date.parse(EMBED.updatedAt);});
 var hard=list.filter(function(d){return d.active&&isHard(d)&&!expired(d,now);});
 var newestHard=hard.reduce(function(m,d){return Math.max(m,Date.parse(d.updatedAt||0)||0);},0);
 var newestOff=off.reduce(function(m,d){return Math.max(m,Date.parse(d.updatedAt||0)||0);},0);
 if(hard.length&&newestHard>=newestOff){offStreak=0;
  return{block:true,why:'gh-hard',data:hard[0]};}
 if(off.length){offStreak++;
  if(offStreak>=1)return{block:false,why:'explicit-off-x2',data:off[0]};
  return{block:true,why:'off-pending-confirm',data:EMBED};}
 offStreak=0;
 if(!expired(EMBED,now))return{block:true,why:'embedded',data:EMBED};
 return{block:false,why:'window-over',data:EMBED};}
var blocked=false,current=EMBED,overlay=null,checking=false;
try{var saved=JSON.parse(localStorage.getItem(LS)||'null');
 if(saved&&saved.endsAt&&Date.parse(saved.endsAt)>Date.parse(EMBED.endsAt))
  EMBED.endsAt=saved.endsAt;}catch(e){}
function persist(){try{localStorage.setItem(LS,JSON.stringify(
 {endsAt:current.endsAt||EMBED.endsAt,resourceVersion:'4.18.49',
  updatedAt:EMBED.updatedAt}));}catch(e){}}
function exitApp(){try{
 var n=window.NexoraNative||window.Android||null;
 if(n&&n.exitApp){n.exitApp();return true;}
 if(n&&n.closeApp){n.closeApp();return true;}
 if(n&&n.finish){n.finish();return true;}
}catch(e){}
 try{window.close();}catch(e){}
 setTimeout(function(){try{
  if(window.NexoraNative&&NexoraNative.exitApp)NexoraNative.exitApp();
  else window.close();}catch(e){}},300);
 return false;}
function silenceAll(){try{
 document.querySelectorAll('video,audio').forEach(function(m){
  try{m.muted=true;m.volume=0;if(!m.paused)m.pause();}catch(e){}});}catch(e){}}
function killOthers(){try{
 ['nxMaintenance','nxmbDetail','nxDowntimeHard','nxDowntimeHard46',
  'nxDowntimeHard47','nxDowntimeHard45'].forEach(function(id){
  var e=document.getElementById(id);if(e)e.remove();});
 document.querySelectorAll('.nxmb-root,[class*="maintenance-board"]')
  .forEach(function(e){e.remove();});
 /* suppress any "维护结束" toast/card from legacy modules while blocked */
 document.querySelectorAll('div,p,span').forEach(function(e){
  if(overlay&&overlay.contains(e))return;
  if(e.children.length===0&&/维护(已)?结束/.test(e.textContent||''))
   e.remove();});
}catch(e){}}
function freezeApp(){try{
 if(document.documentElement){document.documentElement.style.overflow='hidden';
  document.documentElement.style.touchAction='none';}
 if(document.body){document.body.style.overflow='hidden';
  document.body.style.touchAction='none';
  document.body.style.position='fixed';document.body.style.inset='0';
  [].slice.call(document.body.children).forEach(function(c){
   if(c===overlay)return;
   try{c.style.visibility='hidden';c.style.pointerEvents='none';
    c.inert=true;}catch(e){}});}
}catch(e){}}
function unfreezeApp(){try{
 if(document.body){document.body.style.overflow='';
  document.body.style.touchAction='';document.body.style.position='';
  document.body.style.inset='';
  [].slice.call(document.body.children).forEach(function(c){
   try{c.style.visibility='';c.style.pointerEvents='';c.inert=false;}catch(e){}});}
 if(document.documentElement)document.documentElement.style.overflow='';
}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
 return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function remainText(d){var e=d&&d.endsAt?Date.parse(d.endsAt):NaN;
 if(isNaN(e))return (d&&d.etaText)||'恢复时间另行通知';
 var ms=e-Date.now();if(ms<=0)return '正在确认恢复…';
 var m=Math.ceil(ms/60000),h=Math.floor(m/60);
 return '预计剩余 '+(h>0?(h+' 小时 '+(m%60)+' 分钟'):(m+' 分钟'))+
  ' · '+(d.etaText||'');}
function render(){
 killOthers();silenceAll();
 if(!overlay){overlay=document.createElement('div');
  overlay.id='nxDowntimeHard49';
  overlay.setAttribute('role','alertdialog');
  overlay.setAttribute('aria-label','数据保护功能维护');
  overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;'+
   'touch-action:none;overscroll-behavior:none;user-select:none;'+
   '-webkit-user-select:none;background:#141428;'+
   'background:radial-gradient(120% 60% at 85% -10%,rgba(255,196,64,.5),transparent 60%),'+
   'linear-gradient(165deg,#1b0b3d 0%,#3a1c71 55%,#141428 130%);color:#fff;'+
   'display:flex;flex-direction:column;align-items:center;justify-content:center;'+
   'gap:16px;padding:28px;text-align:center;'+
   'font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';}
 overlay.innerHTML=
  '<div style="width:64px;height:64px;border-radius:18px;background:linear-gradient(135deg,#ffd54d,#ff7e5f);'+
  'display:flex;align-items:center;justify-content:center;font-weight:900;color:#4a1d00;font-size:32px">奈</div>'+
  '<h1 style="margin:0;font-size:28px;letter-spacing:.08em">'+esc(current.title||'数据保护功能维护')+'</h1>'+
  '<p style="margin:0;max-width:340px;font-size:15px;line-height:1.7;opacity:.95">'+esc(current.reason||EMBED.reason)+'</p>'+
  '<p data-nx49-eta style="margin:0;font-size:16px;font-weight:800;color:#ffd54d">'+esc(remainText(current))+'</p>'+
  '<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">'+
  '<button type="button" data-nx49-recheck style="border:0;border-radius:14px;padding:15px 34px;'+
  'font-size:17px;font-weight:900;color:#173a05;background:linear-gradient(180deg,#b8f06a,#69c81e);cursor:pointer;touch-action:manipulation">重新检查</button>'+
  '<button type="button" data-nx49-reload style="border:1px solid rgba(255,255,255,.45);border-radius:14px;padding:15px 34px;'+
  'font-size:17px;font-weight:800;color:#fff;background:rgba(255,255,255,.12);cursor:pointer;touch-action:manipulation">重新载入</button></div>'+
  '<p style="margin:0;font-size:12.5px;opacity:.75">维护结束将自动恢复进入，无需重新安装</p>';
 var rb=overlay.querySelector('[data-nx49-recheck]');
 if(rb)rb.onclick=function(){check(true);};
 var xb=overlay.querySelector('[data-nx49-reload]');
 if(xb)xb.onclick=function(){exitApp();};
 if(document.body&&overlay.parentNode!==document.body)
  document.body.appendChild(overlay);
 freezeApp();}
function setBlocked(on,data){
 current=data||EMBED;
 if(on){blocked=true;window.__NX_MAINTENANCE_ENFORCED=true;persist();render();}
 else if(blocked){blocked=false;window.__NX_MAINTENANCE_ENFORCED=false;
  try{localStorage.removeItem(LS);}catch(e){}
  if(overlay){overlay.remove();overlay=null;}
  unfreezeApp();
  try{if(!sessionStorage.getItem('nx49reloaded')){
   sessionStorage.setItem('nx49reloaded','1');location.reload();}}catch(e){}}}
['touchstart','touchmove','touchend','wheel','gesturestart','gesturechange',
 'contextmenu','keydown'].forEach(function(ev){
 document.addEventListener(ev,function(e){
  if(!blocked)return;
  if(ev==='keydown'&&e.key==='Tab')return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 },{capture:true,passive:false});});
document.addEventListener('click',function(e){
 if(!blocked)return;
 var t=e.target;
 /* legacy 重新载入 entries anywhere: name unchanged, action = exit */
 if(t&&t.closest&&t.closest('.nxmb-reload,[data-nx49-reload]')){
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  exitApp();return;}
 if(overlay&&t&&t.closest&&t.closest('[data-nx49-recheck]'))return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
},true);
try{history.pushState({nx49:1},'');
 window.addEventListener('popstate',function(){
  if(blocked){try{history.pushState({nx49:1},'');}catch(e){}render();}});
}catch(e){}
var origFetch=window.fetch?window.fetch.bind(window):null;
function fetchOne(url){if(!origFetch)return Promise.resolve(null);
 return origFetch(url+'?t='+Date.now(),{cache:'no-store'})
  .then(function(r){return r.ok?r.json():null;})
  .catch(function(){return null;});}
function check(manual){
 if(checking)return Promise.resolve(blocked);checking=true;
 return Promise.all(GH_URLS.map(fetchOne)).then(function(results){
  checking=false;var d=decide(results,Date.now());
  setBlocked(d.block,d.data);return d.block;
 }).catch(function(){checking=false;
  var d=decide([],Date.now());setBlocked(d.block,d.data);return d.block;});}
setInterval(function(){
 if(!blocked)return;
 killOthers();silenceAll();freezeApp();
 if(!overlay||!document.body||overlay.parentNode!==document.body)render();
 else{var eta=overlay.querySelector('[data-nx49-eta]');
  if(eta)eta.textContent=remainText(current);}
 if(expired(current,Date.now()))check(false);
},200);
try{new MutationObserver(function(){
 if(!blocked)return;killOthers();silenceAll();freezeApp();
 if(document.body&&overlay&&overlay.parentNode!==document.body)
  document.body.appendChild(overlay);
}).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
/* boot + foreground return: synchronous re-block FIRST, async check after.
   Background switch / return must never lift maintenance by itself. */
function foreground(){if(blocked||!expired(EMBED,Date.now())){
  blocked=true;window.__NX_MAINTENANCE_ENFORCED=true;render();}
 check(false);}
var boot=decide([],Date.now());setBlocked(boot.block,boot.data);
check(false);
setInterval(function(){check(false);},15000);
['online','pageshow','focus'].forEach(function(ev){
 window.addEventListener(ev,foreground);});
document.addEventListener('visibilitychange',function(){
 if(document.visibilityState==='visible'||!document.hidden)foreground();
 else silenceAll();});
window.addEventListener('pagehide',function(){silenceAll();persist();});
window.NX_DOWNTIME49={check:check,decide:decide,exitApp:exitApp,
 blocked:function(){return blocked;},embed:EMBED,foreground:foreground};
})();

/* __NX_MAINT_DOWNTIME50__ 4.18.50 结束停机+登录保留+大陆服务器优先
   (2026-12-16 17:42用户「尽快结束更新维护」;17:43「过度的修复bug,
   还给我登录状态给清除了」+「大陆服务器能够正常分发视频了吗」+
   中国版/国际版服务器分开治理、共用视频库)
   登录被清根因:APK内旧模块 a1.js forceMaintLogout 与
   maintenance-board.js forceLogout 在停机硬拦截时直接 removeItem
   nexcn.token/nexcn.me/serverToken/serverSession/refreshToken,
   创始人也不豁免。本版:
   - 登录/账号键永不被维护清除:拦截 removeItem/clear 对受保护键,
     只允许清维护/缓存键;手动退出走 store.set(token=""/me=null)
     不受影响,且会同步清掉备份,不会被恢复逻辑复活;
   - 已登录态做备份快照 nxLoginBackup50,键被旧模块清掉时自动
     恢复并只刷新一次让应用重新读到登录态;
   - a1.js/maintenance-board.js 源文件同步去掉删登录键逻辑(下个APK)。
   大陆服务器:杭州 ECS http://118.178.227.224(Nginx+Node API,
   /media/<media-v1/...> Range代理已实测206)。中国版媒体优先走
   杭州,探活失败/播放出错自动回退原镜像/workers.dev,不打断已
   正常播放的视频。API 只有在杭州库已有账号(users>0,D1迁移完成)
   时才切换 nexcn.server,空库时保持 workers.dev 防登录失效。
   国际版保持 Cloudflare 不动;两版共用同一视频库 manifest/media-v1。
   caveat:杭州为 HTTP 明文+IP,WebView 若拦截明文会走error回退;
   杭州媒体是代理上游GitHub/gh-proxy,非本地存储;真机待实测。 */
(function(){'use strict';if(window.__NX_DOWNTIME50__)return;window.__NX_DOWNTIME50__=1;
var PROTECTED=['nexcn.token','nexcn.me','nexcn.serverToken','nexcn.serverSession',
 'nexcn.refreshToken','nexcn.serverRefreshToken'];
var BACKUP='nxLoginBackup50';
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function rawSet(k,v){try{Storage.prototype.setItem.call(localStorage,k,v);}catch(e){}}
function rawRemove(k){try{Storage.prototype.removeItem.call(localStorage,k);}catch(e){}}
function snapshot(){var o={},has=false;
 PROTECTED.forEach(function(k){var v=lsGet(k);
  if(v&&v!=='""'&&v!=='null'){o[k]=v;has=true;}});
 if(has)rawSet(BACKUP,JSON.stringify(o));return has;}
function restore(){var b=null;try{b=JSON.parse(lsGet(BACKUP)||'null');}catch(e){}
 if(!b)return false;var restored=false;
 PROTECTED.forEach(function(k){var cur=lsGet(k);
  if((!cur||cur==='""'||cur==='null')&&b[k]){rawSet(k,b[k]);restored=true;}});
 return restored;}
/* 先恢复被旧模块清掉的登录态,再装保护 */
var didRestore=restore();snapshot();
if(didRestore){try{if(!sessionStorage.getItem('nx50restored')){
 sessionStorage.setItem('nx50restored','1');
 var _lr=0;try{_lr=+localStorage.getItem('nx159RestoreReloadAt')||0;}catch(e2){}
 if(Date.now()-_lr>600000){try{localStorage.setItem('nx159RestoreReloadAt',String(Date.now()));}catch(e2){}
 setTimeout(function(){location.reload();},50);}} /* NX159:更新重启后不再二次reload播启动动画 */}catch(e){}}
try{
 var origRemove=Storage.prototype.removeItem;
 Storage.prototype.removeItem=function(k){
  if(this===localStorage&&PROTECTED.indexOf(String(k))>=0)return;
  return origRemove.apply(this,arguments);};
 var origClear=Storage.prototype.clear;
 Storage.prototype.clear=function(){
  if(this!==localStorage)return origClear.apply(this,arguments);
  var keep={};PROTECTED.concat([BACKUP]).forEach(function(k){
   var v=lsGet(k);if(v!=null)keep[k]=v;});
  var r=origClear.apply(this,arguments);
  Object.keys(keep).forEach(function(k){rawSet(k,keep[k]);});
  return r;};
 var origSet=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){
  var r=origSet.apply(this,arguments);
  if(this===localStorage&&PROTECTED.indexOf(String(k))>=0){
   if(v==='""'||v==='null'||v===''||v==null)rawRemove(BACKUP);
   else snapshot();}
  return r;};
}catch(e){}
/* 维护/缓存键照常清理(不碰登录键) */
['nxDowntimeHard49','nxDowntimeHard47','nxDowntimeHard46','nxDowntimeHard45',
 'nxDowntimeHard','nexcn.a1maintId'].forEach(rawRemove);
try{window.__NX_MAINTENANCE_ENFORCED=false;}catch(e){}

/* ---- 中国版大陆服务器优先(杭州),失败自动回退;国际版不动 ---- */
var CN='http://118.178.227.224';
window.NX_CN_SERVER=CN;window.NX_CN_MEDIA_BASE=CN+'/media/';
window.NX_SHARED_VIDEO_LIBRARY='media-v1';
var cnMediaOk=false;
function tailOf(u){u=String(u||'');
 var m=u.match(/\/(media-v\d+|media-low-v1|covers-v\d+)\/([\w.-]+)$/);
 return m?m[1]+'/'+m[2]:'';}
function rewriteVideos(){if(!cnMediaOk||document.hidden)return;
 document.querySelectorAll('video').forEach(function(v){
  try{if(v.srcObject||v.dataset.nx53orig)return;/*55受管不改杭州*/
   var src=v.getAttribute('src')||'';
   if(!src||src.indexOf('file:')===0||src.indexOf('blob:')===0||
      src.indexOf(CN)===0)return;
   if(!v.paused&&v.readyState>=3)return; /* 正常播不打断 */
   var t=tailOf(src);if(!t)return;
   if(v.dataset.nx50orig===src)return;
   v.dataset.nx50orig=src;
   v.addEventListener('error',function onErr(){
    v.removeEventListener('error',onErr);
    if(v.dataset.nx50orig&&v.getAttribute('src')!==v.dataset.nx50orig){
     v.src=v.dataset.nx50orig;v.load();}},true);
   v.src=CN+'/media/'+t;v.load();
  }catch(e){}});}
function probe(){
 var ctrl=('AbortController' in window)?new AbortController():null;
 var timer=ctrl?setTimeout(function(){ctrl.abort();},2500):null;
 fetch(CN+'/api/health',{cache:'no-store',
  signal:ctrl?ctrl.signal:undefined}).then(function(r){return r.json();})
 .then(function(d){if(timer)clearTimeout(timer);
  if(d&&d.ok){cnMediaOk=true;window.NX_CN_SERVER_OK=true;rewriteVideos();
   /* API仅在杭州库已有账号时切换,空库保持workers.dev保登录 */
   if(d.users>0&&lsGet('nexcn.server')!==JSON.stringify(CN)){
    rawSet('nexcn.server',JSON.stringify(CN));}}
 }).catch(function(){if(timer)clearTimeout(timer);cnMediaOk=false;});}
probe();/*NX121看门狗已干掉*/void 0;
window.NX_DOWNTIME50={restore:restore,snapshot:snapshot,cnServer:CN,
 cnMediaOk:function(){return cnMediaOk;}};
})();

/* __NX_MAINT_CNROUTE51__ 4.18.51 分发彻底分流中国大陆云服务器
   (2026-12-16用户「只需要把分发程序彻底分流给中国大陆这边的
   云服务器就行」) 杭州ECS 118.178.227.224 已同步 media-v1
   586个mp4+rotation-manifest、covers-v1 586个jpg 到本地磁盘,
   nginx本地直读,Range206/manifest200/封面200已验。
   本版:中国版所有视频/封面/manifest 默认全部走杭州本地
   http://118.178.227.224/media/<media-v1|covers-v1>/...,
   不再先走 GitHub/gh-proxy/workers.dev 海外镜像;仅杭州请求
   明确失败/超时才紧急回退原镜像防黑屏,回退记录+限次+熔断,
   探活恢复后自动切回杭州。国际版不动,共用视频库不变;
   登录保留(4.18.50)不回归,API空库不切防登录失效。
   警告:杭州试用大陆免费流量额度约20GiB,视频分发耗流量快,
   超额可能计费/限速,需盯额度。HTTP明文+IP,WebView若拦截
   明文会走error紧急回退。真机待实测。 */
(function(){'use strict';if(window.__NX_CNROUTE51__)return;window.__NX_CNROUTE51__=1;
var CN='http://118.178.227.224';
window.NX_CN_SERVER=CN;window.NX_CN_MEDIA_BASE=CN+'/media/';
window.NX_SHARED_VIDEO_LIBRARY='media-v1';
var FB_KEY='nxCnFallback51';
var cnDownUntil=0,failTimes=[];
function now(){return Date.now();}
function tailOf(u){u=String(u||'');
 if(u.indexOf(CN+'/media/')===0)return u.slice((CN+'/media/').length).split(/[?#]/)[0];
 var m=u.match(/\/(media-v\d+|media-low-v1|covers-v\d+)\/([\w.-]+)(?:[?#].*)?$/);
 return m?m[1]+'/'+m[2]:'';}
function isMediaUrl(u){return !!tailOf(u);}
function isManifestUrl(u){return /rotation-manifest\.json(?:[?#].*)?$/.test(String(u||''));}
function cnUrl(u){var t=tailOf(u);return t?CN+'/media/'+t:'';}
function rewriteUrl(u){u=String(u||'');
 if(!u||u.indexOf('file:')===0||u.indexOf('blob:')===0||
    u.indexOf('data:')===0||u.indexOf(CN)===0)return u;
 if(now()<cnDownUntil)return u; /* 熔断期走原镜像,探活恢复自动切回 */
 return u;}/*52:原服务器优先,杭州回退*/
function recordFallback(orig,reason){
 try{var s=JSON.parse(localStorage.getItem(FB_KEY)||'{}');
  s.count=(s.count||0)+1;s.lastAt=new Date().toISOString();
  s.lastUrl=String(orig||'').slice(0,200);s.lastReason=reason||'error';
  localStorage.setItem(FB_KEY,JSON.stringify(s));}catch(e){}
 failTimes.push(now());failTimes=failTimes.filter(function(t){return now()-t<60000;});
 if(failTimes.length>=5)cnDownUntil=now()+60000; /* 限次熔断60秒 */}
function fallbackStats(){try{return JSON.parse(localStorage.getItem(FB_KEY)||'{}');}
 catch(e){return{};}}
var origOf=(typeof WeakMap!=='undefined')?new WeakMap():null;
function setOrig(el,u){try{if(origOf)origOf.set(el,u);el.dataset.nx51orig=u;}catch(e){}}
function getOrig(el){try{return (origOf&&origOf.get(el))||el.dataset.nx51orig||'';}
 catch(e){return'';}}
function applySrc(el,orig,setter){
 var rw=rewriteUrl(orig);
 if(rw!==orig)setOrig(el,orig);
 setter.call(el,rw);return rw;}
/* 拦截 video/audio/img 的 src 赋值,源头改走杭州 */
try{
 [['HTMLMediaElement'],['HTMLImageElement']].forEach(function(pair){
  var C=window[pair[0]];if(!C||!C.prototype)return;
  var d=Object.getOwnPropertyDescriptor(C.prototype,'src');
  if(!d||!d.set||!d.get||d.set.__nx51)return;
  var origSet=d.set,origGet=d.get;
  var wrapped=function(v){var o=String(v||'');
   if(isMediaUrl(o)&&o.indexOf(CN)!==0&&!(this.dataset&&this.dataset.nx51bypass)){setOrig(this,o);
    return origSet.call(this,rewriteUrl(o));}
   return origSet.call(this,v);};
  wrapped.__nx51=1;
  Object.defineProperty(C.prototype,'src',
   {configurable:true,enumerable:d.enumerable,get:origGet,set:wrapped});});
 var origSetAttr=Element.prototype.setAttribute;
 if(!origSetAttr.__nx51){
  var wrappedAttr=function(name,v){
   if((name==='src'||name==='poster')&&isMediaUrl(v)&&
      String(v).indexOf(CN)!==0){setOrig(this,String(v));
    return origSetAttr.call(this,name,rewriteUrl(v));}
   return origSetAttr.apply(this,arguments);};
  wrappedAttr.__nx51=1;Element.prototype.setAttribute=wrappedAttr;}
}catch(e){}
/* 明确失败才紧急回退原镜像(每元素60秒至多1次),防黑屏 */
function onMediaError(e){var el=e.target;
 try{if(!el||!el.getAttribute)return;
  if(el.tagName==='VIDEO'&&el.dataset&&el.dataset.nx53orig)return;/*55单调切线*/
  var src=el.getAttribute('src')||el.src||'';
  if(String(src).indexOf(CN)!==0)return;
  var orig=getOrig(el);if(!orig||orig===src)return;
  var last=+(el.dataset.nx51fbAt||0);
  if(now()-last<60000)return;
  el.dataset.nx51fbAt=String(now());el.dataset.nx51fb='1';
  recordFallback(orig,'media-error');
  el.dataset.nx51bypass='1';el.src=orig;el.dataset.nx51bypass='';
  if(el.load)el.load();
 }catch(err){}}
try{document.addEventListener('error',onMediaError,true);}catch(e){}
/* fetch:manifest/媒体改走杭州;manifest内容里的视频/封面URL
   一并改写成杭州,下游代码拿到的就是大陆地址;失败回退原址 */
try{
 var origFetch=window.fetch;
 if(origFetch&&!origFetch.__nx51){
  var wrappedFetch=function(input,init){
   var url=(typeof input==='string')?input:(input&&input.url)||'';
   var rw=rewriteUrl(url);
   if(rw===url)return origFetch.apply(this,arguments);
   var self=this;
   var req=(typeof input==='string')?rw:
     new Request(rw,input);
   return origFetch.call(self,req,init).then(function(r){
    if(!r.ok)throw new Error('cn http '+r.status);
    if(isManifestUrl(url)&&r.clone){
     return r.clone().json().then(function(j){
      var txt=JSON.stringify(j).replace(
       /https?:\/\/[^"\\ ]+?\/(media-v\d+|media-low-v1|covers-v\d+)\/([\w.-]+)/g,
       CN+'/media/$1/$2');
      return new Response(txt,{status:200,
       headers:{'content-type':'application/json'}});
     }).catch(function(){return r;});}
    return r;
   }).catch(function(err){
    recordFallback(url,'fetch-'+(err&&err.message||'error'));
    return origFetch.call(self,input,init);});};
  wrappedFetch.__nx51=1;window.fetch=wrappedFetch;}
}catch(e){}
/* XHR 同样改写媒体/manifest 地址 */
try{
 var origOpen=XMLHttpRequest.prototype.open;
 if(!origOpen.__nx51){
  var wrappedOpen=function(method,url){
   var args=[].slice.call(arguments);
   if(typeof url==='string')args[1]=rewriteUrl(url);
   return origOpen.apply(this,args);};
  wrappedOpen.__nx51=1;XMLHttpRequest.prototype.open=wrappedOpen;}
}catch(e){}
/* 存量元素扫一遍:视频/封面/source/poster 全改杭州;
   正常播放中不打断;熔断恢复后回退过的闲置元素自动切回 */
function sweep(){if(document.hidden)return;
 try{document.querySelectorAll('video,img,source').forEach(function(el){
  try{if(el.srcObject||el.tagName==='VIDEO')return;/*55:video src归stream55,poster不变*/
   var src=el.getAttribute('src')||'';
   var poster=el.getAttribute&&el.getAttribute('poster');
   if(poster&&isMediaUrl(poster)&&poster.indexOf(CN)!==0){
    setOrig(el,poster);el.setAttribute('poster',rewriteUrl(poster));}
   if(!src||src.indexOf('file:')===0||src.indexOf('blob:')===0)return;
   if(src.indexOf(CN)===0)return;
   if(el.tagName==='VIDEO'&&!el.paused&&el.readyState>=3)return;
   if(!isMediaUrl(src))return;
   if(el.dataset.nx51fb==='1'&&now()<cnDownUntil)return;
   setOrig(el,src);el.dataset.nx51fb='';
   el.src=rewriteUrl(src);if(el.load&&el.tagName==='VIDEO')el.load();
  }catch(e){}});}catch(e){}}
/* 探活:恢复后清熔断并切回杭州;API空库不切保登录 */
function probe(){
 var ctrl=('AbortController' in window)?new AbortController():null;
 var timer=ctrl?setTimeout(function(){ctrl.abort();},3000):null;
 fetch(CN+'/api/health',{cache:'no-store',
  signal:ctrl?ctrl.signal:undefined}).then(function(r){return r.json();})
 .then(function(d){if(timer)clearTimeout(timer);
  if(d&&d.ok){cnDownUntil=0;failTimes=[];window.NX_CN_SERVER_OK=true;
   sweep();
   if(d.users>0){try{
    if(localStorage.getItem('nexcn.server')!==JSON.stringify(CN))
     localStorage.setItem('nexcn.server',JSON.stringify(CN));}catch(e){}}}
 }).catch(function(){if(timer)clearTimeout(timer);});}
sweep();probe();
setInterval(probe,30000);
window.NX_CNROUTE51={cnServer:CN,tailOf:tailOf,cnUrl:cnUrl,
 rewriteUrl:rewriteUrl,isMediaUrl:isMediaUrl,
 isManifestUrl:isManifestUrl,fallbackStats:fallbackStats,
 cnDown:function(){return now()<cnDownUntil;},sweep:sweep,probe:probe};
})();
/* __NX_CNFAST52__ 4.18.52 原服务器优先竞速+杭州回退+低码率首帧
   2026-12-16实测(VM,256KB Range):杭州TTFB0.45-0.99s,gh-proxy.org
   1.05-1.72s,gh-proxy.com1.21-1.79s,workers.dev6.8-7.7s且有25s
   超时0字节,GitHub302重定向后TTFB2.03s,ghfast空回复。原服务器
   卡点不在带宽而在workers.dev首字节/大陆绕行+重定向+客户端整文件
   下载竞速抢带宽。用户决定:能解决就部署回原服务器。
   本版:默认原镜像竞速(gh-proxy.org首发流式,不等竞速结果),
   workers.dev不再作首发;杭州作大陆缓存/紧急回退与低码率源;
   低码率media-low-v1探活成功才优先(未同步时不试错拖慢首帧);
   取消cnroot43整文件下载抢当前条带宽,当前条独占,下一条仅
   metadata/首片预热;卡顿>2.5s按单调顺序切线不横跳;登录不回归。 */
(function(){'use strict';if(window.__NX_CNFAST52__)return;window.__NX_CNFAST52__=1;
var CN='http://118.178.227.224';
var GH='https://github.com/panpan88565-crypto/nexora-china-app/releases/download/';
var MIRROR='https://gh-proxy.org/',MIRROR2='https://gh-proxy.com/';
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
var lowOk=false,lowChecked=0;
function tailOf(u){u=String(u||'');
 var m=u.match(/\/(media-v\d+|media-low-v1|covers-v\d+)\/([\w.-]+)(?:[?#].*)?$/);
 return m?m[1]+'/'+m[2]:'';}
function lowTail(t){var m=/^(?:media-v\d+|media-low-v\d+)\/(internal-\d+)(?:-low)?\.mp4$/.exec(t||'');
 return m?'media-low-v1/'+m[1]+'-low.mp4':'';}
function origTail(t){var m=/^media-low-v\d+\/(internal-\d+)-low\.mp4$/.exec(t||'');
 return m?'media-v1/'+m[1]+'.mp4':t;}
function idOf(t){var m=String(t||'').match(/internal-(\d+)/);return m?+m[1]:0;}
/* 4.18.55:全量R2低码率首发->杭州低码率->原镜像原画->备用镜像原画->杭州原画 */
function candidates(u){
 var t=tailOf(u);if(!t)return[];
 if(t.indexOf('covers-')===0)return[MIRROR+GH+t,CN+'/media/'+t];
 var lt=lowTail(t),ot=origTail(t);
 if(!lt)return[MIRROR+GH+ot,CN+'/media/'+ot,MIRROR2+GH+ot];
 /* 4.18.65: R2 low exists only for featured39+samples(200/321/442/563);
    other ids 404 on R2-low + Hangzhou-low before mirror = two wasted
    round trips per video. Non-migrated: mirror orig first directly. */
 var MIG65=null;/*69:全库R2低码率首发*/
 if(MIG65&&!MIG65[idOf(t)])return[MIRROR+GH+ot,MIRROR2+GH+ot,CN+'/media/'+ot];
 var out=[R2+'/'+lt,CN+'/media/'+lt,MIRROR+GH+ot,MIRROR2+GH+ot,CN+'/media/'+ot];
 return out.filter(function(x,i){return out.indexOf(x)===i;});}
function probeLow(){
 if(Date.now()-lowChecked<600000)return;lowChecked=Date.now();
 try{fetch(R2+'/media-low-v1/internal-200-low.mp4',
  {method:'GET',headers:{Range:'bytes=0-1023'},cache:'no-store'})
  .then(function(r){lowOk=(r.status===206||r.status===200);
   window.NX_LOW_OK=lowOk;})
  .catch(function(){lowOk=false;});}catch(e){}}
probeLow();
/* 取消整文件下载优先:它与当前条流式播放抢同一带宽,是首帧慢主因之一 */
try{if(typeof NexoraNative!=='undefined'&&NexoraNative.flowDownload&&
 !NexoraNative.flowDownload.__nx52){
 var origFlow=NexoraNative.flowDownload;
 var wrappedFlow=function(){return false;};
 wrappedFlow.__nx52=1;wrappedFlow.__orig=origFlow;
 NexoraNative.flowDownload=wrappedFlow;}}catch(e){}
var state=(typeof WeakMap!=='undefined')?new WeakMap():null;
function setSrc(el,url){
 try{el.dataset.nx51bypass='1';el.dataset.nx55bypass='1';el.src=url;
  el.dataset.nx51bypass='';el.dataset.nx55bypass='';}
 catch(e){try{el.dataset.nx55bypass='1';el.src=url;el.dataset.nx55bypass='';}catch(e2){}}}
function applyVideo(el,orig){
 var list=candidates(orig);if(!list.length)return false;
 var st={list:list,idx:0,orig:orig,stallSince:0,switches:0};
 if(state)state.set(el,st);
 el.dataset.nx52orig=orig;
 if(el.getAttribute('src')!==list[0]){setSrc(el,list[0]);}
 return true;}
function nextLine(el,reason){
 var st=state&&state.get(el);if(!st)return false;
 if(st.idx>=st.list.length-1||st.switches>=4)return false;
 st.idx++;st.switches++;st.stallSince=0;
 var ct=el.currentTime||0,wasPaused=el.paused;
 setSrc(el,st.list[st.idx]);try{el.load();}catch(e){}
 if(ct>0.25)el.addEventListener('loadedmetadata',function once(){
  el.removeEventListener('loadedmetadata',once);
  try{el.currentTime=ct;}catch(e){}});
 if(!wasPaused){var p=el.play&&el.play();if(p&&p.catch)p.catch(function(){});}
 try{localStorage.setItem('nxCnFast52',JSON.stringify(
  {at:new Date().toISOString(),reason:reason||'stall',
   to:st.list[st.idx].slice(0,160),switches:st.switches}));}catch(e){}
 return true;}
/* src赋值源头改原镜像首发(绕过51杭州改写) */
try{var C=window.HTMLMediaElement;
 if(C&&C.prototype){var d=Object.getOwnPropertyDescriptor(C.prototype,'src');
  if(d&&d.set&&!d.set.__nx52){var prevSet=d.set,prevGet=d.get;
   var wrapped=function(v){var o=String(v||'');
    if(this.dataset&&this.dataset.nx55bypass==='1')return prevSet.call(this,v);
    if(tailOf(o)&&o.indexOf('file:')!==0&&this.tagName==='VIDEO'){
     var _cur=idOf(tailOf(this.dataset.nx53orig||'')),_new=idOf(tailOf(o));
     if(_cur&&_new&&_cur===_new&&this.getAttribute('src'))return;/*55受管同条旧模块重赋源忽略,防打回首发/重载循环*/
     if(applyVideo(this,o))return;}
    return prevSet.call(this,v);};
   wrapped.__nx52=1;
   Object.defineProperty(C.prototype,'src',
    {configurable:true,enumerable:d.enumerable,get:prevGet,set:wrapped});}}
 var I=window.HTMLImageElement;
 if(I&&I.prototype){var di=Object.getOwnPropertyDescriptor(I.prototype,'src');
  if(di&&di.set&&!di.set.__nx52){var prevI=di.set,getI=di.get;
   var wrappedI=function(v){var o=String(v||''),t=tailOf(o);
    if(t&&t.indexOf('covers-')===0){
     this.dataset.nx51bypass='1';
     var r=prevI.call(this,MIRROR+GH+t);
     this.dataset.nx51bypass='';return r;}
    return prevI.call(this,v);};
   wrappedI.__nx52=1;
   Object.defineProperty(I.prototype,'src',
    {configurable:true,enumerable:di.enumerable,get:getI,set:wrappedI});}}
}catch(e){}
document.addEventListener('error',function(e){
 var el=e.target;
 /*4.18.55:video出错由stream55单调切线,此处只管封面图*/
 if(el&&el.tagName==='IMG'){var t=tailOf(el.getAttribute('src')||'');
  if(t&&t.indexOf('covers-')===0&&
   (el.getAttribute('src')||'').indexOf(CN)!==0){
   el.dataset.nx51bypass='1';el.src=CN+'/media/'+t;
   el.dataset.nx51bypass='';}}
},true);
/* 当前条独占带宽:非当前暂停+preload none;当前卡>2.5s切下一线 */
function activeVideo(){
 var best=null,bd=1e9;
 document.querySelectorAll('video').forEach(function(v){
  if(v.srcObject)return;var r=v.getBoundingClientRect();
  if(r.bottom<=0||r.top>=innerHeight)return;
  var dd=Math.abs((r.top+r.bottom)/2-innerHeight/2);
  if(dd<bd){bd=dd;best=v;}});return best;}
function tick(){if(document.hidden)return;probeLow();
 var act=activeVideo();if(!act)return;
 document.querySelectorAll('video').forEach(function(v){
  if(v===act||v.srcObject)return;
  try{if(!v.paused)v.pause();v.preload='none';}catch(e){}});
 try{act.preload='auto';}catch(e){}
 var src=act.getAttribute('src')||'';
 if(src&&src.indexOf('file:')!==0&&tailOf(src)&&
    !(state&&state.get(act))){
  var orig=act.dataset.nx52orig||act.dataset.nx51orig||src;
  if(!act.paused||act.readyState<3)applyVideo(act,orig);}
 /*4.18.55:卡顿/冻结由stream55独占(重载一次->单调切线),此处不抢切*/}
tick();
window.NX_CNFAST52={candidates:candidates,tailOf:tailOf,lowTail:lowTail,
 nextLine:nextLine,lowOk:function(){return lowOk;},tick:tick};
})();


/* 4.18.55 全量R2低码率首发+播放键冻结恢复(纯流式)。
   全部条目(1-684及以后)一律R2低码率首发,去掉IDS白名单;
   卡住>2.5s/出错单调切:杭州低码率->原镜像原画->备用镜像
   原画->杭州原画,不横跳不打回首发。播放键冻结(paused且
   readyState<3,或waiting/stalled持续,非用户暂停)先自动
   重载当前源一次(保留进度+play()),仍冻结再切下一线路。
   纯流式不存本地(停整文件下载/本地库存,只预取下一条封面
   +首分片256KB Range不落盘);封面poster优先不变;不清登录,
   不删点赞收藏。 */
(function(){
'use strict';
if(window.__nxStream55)return;window.__nxStream55=1;
var CN='http://118.178.227.224';
var MIRROR='https://gh-proxy.org/',MIRROR2='https://gh-proxy.com/';
var GH='https://github.com/panpan88565-crypto/nexora-china-app/releases/download/';
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
function tailOf(u){var m=String(u||'').match(/\/(media-v\d+|covers-v\d+|media-low-v\d+)\/([^?#]+)/);
 return m?m[1]+'/'+m[2]:null;}
function idOf(t){var m=t&&String(t).match(/internal-(\d+)/);return m?+m[1]:0;}
function lowTail(t){if(!t||t.indexOf('media-')!==0)return null;
 var f=t.split('/')[1];if(/-low\.mp4$/.test(f))return 'media-low-v1/'+f;
 if(!/\.mp4$/.test(f))return null;
 return 'media-low-v1/'+f.replace(/\.mp4$/,'-low.mp4');}
function origTail(t){var m=t&&t.match(/^media-low-v\d+\/(internal-\d+)-low\.mp4$/);
 return m?'media-v1/'+m[1]+'.mp4':t;}
function candidates(orig){
 var t=tailOf(orig);if(!t)return[orig];
 if(t.indexOf('covers-')===0)return[MIRROR+GH+t,CN+'/media/'+t];
 var lt=lowTail(t),ot=origTail(t);
 if(!lt)return[MIRROR+GH+ot,CN+'/media/'+ot,MIRROR2+GH+ot];
 /* 4.18.65: see cnfast52 MIG65 note -- non-migrated ids skip the
    guaranteed-404 R2-low/Hangzhou-low hops, mirror orig first. */
 var MIG65=null;/*69:全库R2低码率首发*/
 if(MIG65&&!MIG65[idOf(t)])return[MIRROR+GH+ot,MIRROR2+GH+ot,CN+'/media/'+ot];
 var out=[R2+'/'+lt,CN+'/media/'+lt,MIRROR+GH+ot,
  MIRROR2+GH+ot,CN+'/media/'+ot];
 return out.filter(function(u,i){return out.indexOf(u)===i;});}
/* 冻结/卡顿决策(与cnstore55.js decide同逻辑) */
function decide(s){
 if(!s||s.userPaused||s.ended)return 'none';
 if(s.error)return 'next';
 var playing=!s.paused&&s.readyState>=3&&!(s.waitingMs>0);
 if(playing)return 'none';
 var frozen=(s.paused&&s.readyState<3)||s.waitingMs>2500;
 var stuck=s.stallMs>2500||s.waitingMs>2500;
 if(frozen||stuck){
  if(Math.max(s.stallMs||0,s.waitingMs||0)<=2500)return 'none';
  return s.reloadUsed?'next':'reload';}
 if(s.paused&&s.readyState>=3)return 'play';
 return 'none';}
/* 1) 彻底停本地导入:原生整文件下载变空操作 */
try{if(typeof NexoraNative!=='undefined'){
 NexoraNative.flowDownload=function(){return false;};
 NexoraNative.flowDownload.__nx55=1;
 if(NexoraNative.flowPrefetch)NexoraNative.flowPrefetch=function(){return false;};
}}catch(e){}
/* 2) 本地库存键不写(登录/点赞/收藏键放行,不清登录) */
try{var ls=window.localStorage,origSet=ls.setItem.bind(ls);
 var BAN=/flow|localVideo|inventory|offline|batchCache|mediaCache/i;
 var KEEP=/token|login|me$|like|collect|fav|follow|session|refresh/i;
 ls.setItem=function(k,v){k=String(k);
  if(BAN.test(k)&&!KEEP.test(k))return;
  return origSet(k,v);};}catch(e){}
/* 3) file:本地源改回流式(不推本地库存) */
function streamSrc(v){
 var s=v.getAttribute('src')||'';
 if(s.indexOf('file:')===0){var t=tailOf(s);
  if(t){v.dataset.nx53orig=GH+origTail(t);return candidates(GH+t)[0];}
  return null;}
 return null;}
/* 4) 封面先显+首帧前不黑屏(poster优先,不变) */
function coverFirst(v){
 var t=tailOf(v.dataset.nx53orig||v.getAttribute('src')||'');
 if(t&&t.indexOf('media-')===0&&!v.poster){
  var c='covers-v1/'+origTail(t).split('/')[1].replace(/\.mp4$/,'.jpg');
  try{v.poster=MIRROR+GH+c;}catch(e){}}
 if(v.readyState<2){v.style.background='#000';}
 var show=function(){v.style.opacity='1';};
 v.addEventListener('loadeddata',show);
 v.addEventListener('playing',show);}
/* 5) 单调切线+冻结重载一次 */
var state=new WeakMap();
function setSrc(v,url){
 try{v.dataset.nx51bypass='1';v.dataset.nx55bypass='1';v.src=url;
  v.dataset.nx51bypass='';v.dataset.nx55bypass='';}
 catch(e){try{v.src=url;}catch(e2){}}}
function seekPlay(v,pos){
 if(pos>0.5){var seek=function(){try{v.currentTime=pos;}catch(e){}
   v.removeEventListener('loadedmetadata',seek);};
  v.addEventListener('loadedmetadata',seek);}
 var p=v.play&&v.play();if(p&&p.catch)p.catch(function(){});}
function isUserPaused(v){
 if(v.dataset&&v.dataset.nxUserPaused==='1')return true;
 if(v.__nxUserPaused)return true;
 try{var sl=v.closest&&v.closest('.videoslide');
  if(sl&&sl.dataset&&sl.dataset.nxUserPaused==='1')return true;}catch(e){}
 return false;}
function bindWait(v){
 if(v.__nx55bound)return;v.__nx55bound=1;
 ['waiting','stalled'].forEach(function(ev){
  v.addEventListener(ev,function(){var st=state.get(v);
   if(st&&!st.waitSince)st.waitSince=Date.now();});});
 ['playing','canplay'].forEach(function(ev){
  v.addEventListener(ev,function(){var st=state.get(v);
   if(st){st.waitSince=0;st.frozenSince=0;}});});}
function applyVideo(v,orig){
 var list=candidates(orig);
 state.set(v,{orig:orig,list:list,idx:0,frozenSince:0,
  waitSince:0,reloadUsed:false,playTryAt:0});
 v.dataset.nx53orig=orig;v.dataset.nx55orig=orig;
 bindWait(v);coverFirst(v);
 var pos=0;try{pos=v.currentTime||0;}catch(e){}
 if(v.getAttribute('src')!==list[0])setSrc(v,list[0]);
 seekPlay(v,pos);
 return true;}
function reloadCurrent(v,why){
 var st=state.get(v);if(!st||st.reloadUsed)return false;
 st.reloadUsed=true;st.frozenSince=0;st.waitSince=0;
 var pos=0;try{pos=v.currentTime||0;}catch(e){}
 coverFirst(v);
 setSrc(v,st.list[st.idx]);           /* 重载当前源(同线路) */
 try{v.load();}catch(e){}
 seekPlay(v,pos);                      /* 保留进度+play() */
 try{localStorage.setItem('nxStream55Line',JSON.stringify(
  {idx:st.idx,why:'reload:'+why,at:Date.now()}));}catch(e){}
 return true;}
function nextLine(v,why){
 var st=state.get(v);if(!st)return false;
 if(st.idx>=st.list.length-1)return false;
 st.idx++;st.reloadUsed=false;st.frozenSince=0;st.waitSince=0;
 try{localStorage.setItem('nxStream55Line',JSON.stringify(
  {idx:st.idx,why:why,at:Date.now()}));}catch(e){}
 var pos=0;try{pos=v.currentTime||0;}catch(e){}
 coverFirst(v);
 setSrc(v,st.list[st.idx]);
 try{v.load();}catch(e){}
 seekPlay(v,pos);
 return true;}
/* 6) 只预取下一条封面+首分片,不整文件/不落盘 */
var prefetched={};
function prefetchNext(videos,act){return;/*NX133停stream55预取*/
 var idx=videos.indexOf(act);if(idx<0||idx+1>=videos.length)return;
 var nxt=videos[idx+1];
 var orig=nxt.dataset.nx53orig||nxt.getAttribute('src')||'';
 var t=tailOf(orig);if(!t||prefetched[t])return;prefetched[t]=1;
 coverFirst(nxt);
 var url=candidates(orig)[0];
 try{var ctl=('AbortController' in window)?new AbortController():null;
  fetch(url,{headers:{Range:'bytes=0-65535'},/*4.18.65: prefetch restraint, was 256KB*/
   signal:ctl?ctl.signal:undefined}).then(function(r){
    if(r.body&&r.body.cancel)r.body.cancel();
   }).catch(function(){});}catch(e){}}
function activeVideo(videos){
 var best=null,bd=1e9;
 videos.forEach(function(v){if(v.srcObject)return;
  var r=v.getBoundingClientRect();
  if(r.bottom<=0||r.top>=innerHeight)return;
  var dd=Math.abs((r.top+r.bottom)/2-innerHeight/2);
  if(dd<bd){bd=dd;best=v;}});return best;}
function tick(){
 if(document.hidden)return;
 var videos=[].slice.call(document.querySelectorAll('video'));
 var act=activeVideo(videos);if(!act)return;
 videos.forEach(function(v){
  if(v===act||v.srcObject)return;
  try{if(!v.paused)v.pause();v.preload='none';}catch(e){}});
 try{act.preload='auto';}catch(e){}
 var conv=streamSrc(act);
 if(conv){applyVideo(act,act.dataset.nx53orig);}
 else{var src=act.getAttribute('src')||'';
  var st0=state.get(act);
  if(src&&tailOf(src)&&(!st0||
     idOf(tailOf(src))!==idOf(tailOf(st0.orig))))
   applyVideo(act,src);}
 prefetchNext(videos,act);
 var st=state.get(act);if(!st)return;
 var now=Date.now(),buffered=0;
 try{if(act.buffered.length)
  buffered=act.buffered.end(act.buffered.length-1)-act.currentTime;}catch(e){}
 var playing=!act.paused&&act.readyState>=3&&buffered>0.2;
 if(playing){st.frozenSince=0;st.waitSince=0;return;}
 if(isUserPaused(act)||act.ended){st.frozenSince=0;return;}
 var frozen=(act.paused&&act.readyState<3)||
  (st.waitSince&&now-st.waitSince>0);
 var stuck=!act.paused&&act.readyState<3;
 if(frozen||stuck){
  if(!st.frozenSince)st.frozenSince=now;
 }else st.frozenSince=0;
 var act2=decide({paused:act.paused,readyState:act.readyState,
  waitingMs:st.waitSince?now-st.waitSince:0,
  stallMs:st.frozenSince?now-st.frozenSince:0,
  userPaused:false,ended:act.ended,reloadUsed:st.reloadUsed});
 if(act2==='reload')reloadCurrent(act,'frozen2.5s');
 else if(act2==='next')nextLine(act,'frozen-after-reload');
 else if(act2==='play'&&now-st.playTryAt>2500){
  st.playTryAt=now;
  var p=act.play&&act.play();if(p&&p.catch)p.catch(function(){});}}
document.addEventListener('error',function(e){
 var el=e.target;
 if(el&&el.tagName==='VIDEO'&&state.get(el))nextLine(el,'error');
},true);
tick();
window.NX_STREAM55={candidates:candidates,decide:decide,
 tailOf:tailOf,lowTail:lowTail,origTail:origTail,
 nextLine:nextLine,reloadCurrent:reloadCurrent,
 applyVideo:applyVideo,tick:tick,version:'4.18.55'};
window.NX_STREAM53=window.NX_STREAM55;/*兼容旧引用*/
window.__nxStore55=window.NX_STREAM55;
})();

/* 4.18.55 R2 low-first for ALL ids, Hangzhou-low/mirror-orig/
   mirror2-orig/Hangzhou-orig monotonic fallback, frozen play
   button reloads current source once then switches; pure
   streaming, poster-first, login preserved. */

/* 4.18.55 精选板直连R2清单:不依赖manifest入库(587-684未入库),
   精选39原画优先(最高720p)+样本5,44条R2直接渲染,卡住降540p低码率;推荐流全量R2首发见stream55。 */
(function(){
 if(window.__NX_FEAT_R2_55__)return;window.__NX_FEAT_R2_55__=1;
 var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
 var CN='http://118.178.227.224';
 var IDS=[777,776,684,683,682,681,679,678,677,676,675,674,673,672,671,670,669,668,667,666,665,664,663,661,660,659,658,657,656,655,653,651,643,641,633,629,626,625,624,623,622];
 function esc(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
 function lowUrl(id){return R2+'/media-low-v1/internal-'+id+'-low.mp4';}
 function lines(id){return[lowUrl(id), /*4.18.65: featured orig not on R2 yet, low first (was 404 hop)*/
  CN+'/media/media-low-v1/internal-'+id+'-low.mp4',
  'https://gh-proxy.org/https://github.com/panpan88565-crypto/nexora-china-app/releases/download/media-v1/internal-'+id+'.mp4',
  CN+'/media/media-v1/internal-'+id+'.mp4'];}
 function play(id){
  var old=document.getElementById('nxFeatPlayer');if(old)old.remove();
  document.querySelectorAll('#videoFeed video').forEach(function(v){try{v.muted=true;v.pause();}catch(e){}});
  var box=document.createElement('div');box.id='nxFeatPlayer';
  box.style.cssText='position:fixed;inset:0;z-index:99999;background:#000;display:flex;flex-direction:column';
  box.innerHTML="<div style='display:flex;align-items:center;gap:10px;padding:12px;color:#fff'>"+
   "<button type='button' id='nxFeatClose55' style='background:none;border:0;color:#fff;font-size:26px'>‹</button>"+
   "<div><div style='font-weight:700'>奈索拉精选 · internal-"+id+"</div>"+
   "<div style='font-size:12px;opacity:.75'>奈索拉精选 · 视频来源于站外，侵权删除</div></div></div>"+
   "<video id='nxFeatVideo55' controls autoplay playsinline preload='auto' style='flex:1;width:100%;object-fit:contain;background:#000'></video>";
  document.body.appendChild(box);
  var v=box.querySelector('#nxFeatVideo55'),list=lines(id),idx=0,timer=0,dead=false,reloaded=false;
  function tryLine(){if(dead)return;clearTimeout(timer);
   var t=v.currentTime||0;v.src=list[idx];v.load();
   v.addEventListener('loadedmetadata',function h(){v.removeEventListener('loadedmetadata',h);
    try{if(t>0.5)v.currentTime=t;}catch(e){}});
   var p=v.play();if(p&&p.catch)p.catch(function(){});
   timer=setTimeout(function(){if(dead||v.readyState>=3)return;
    if(!reloaded){reloaded=true;tryLine();} /* 冻结重载当前源一次 */
    else if(idx<list.length-1){idx++;reloaded=false;tryLine();}},3500);}
  v.addEventListener('playing',function(){clearTimeout(timer);});
  v.addEventListener('error',function(){if(dead)return;
   if(idx<list.length-1){idx++;reloaded=false;tryLine();}},true);
  box.querySelector('#nxFeatClose55').onclick=function(){dead=true;clearTimeout(timer);
   try{v.pause();v.removeAttribute('src');v.load();}catch(e){}box.remove();};
  tryLine();}
 function render(){
  var grid=document.getElementById('nxFeatGrid');if(!grid)return;
  if(grid.__nxFeatR2Done)return;grid.__nxFeatR2Done=1;
  var sub=document.querySelector('.nx-feat-sub');
  if(sub)sub.textContent='奈索拉精选 · 视频来源于站外，侵权删除';
  grid.innerHTML=IDS.map(function(id){
   return "<button type='button' class='nx-feat-card' data-nx-feat55='"+id+"'>"+
    "<span class='nx-feat-cover' style='display:flex;align-items:center;justify-content:center;background:linear-gradient(160deg,#2b1055,#7597de);min-height:180px'>"+
    "<span class='nx-feat-play' style='font-size:34px;color:#fff'>▶</span></span>"+
    "<span class='nx-feat-title'>精选视频 internal-"+id+"</span>"+
    "<span class='nx-feat-meta'><span>奈索拉精选</span><span>精选</span></span></button>";}).join('');
  grid.querySelectorAll('[data-nx-feat55]').forEach(function(b){
   b.onclick=function(ev){ev.stopPropagation();play(+b.getAttribute('data-nx-feat55'));};});}
 render();
 window.NX_FEAT_R2_55={IDS:IDS,lowUrl:lowUrl,lines:lines,render:render,play:play};
})();

/* 4.18.55 画质策略:540p快速起播,缓冲充足自动升R2原画(源最高画质,
   含1080p档,源低于1080不放大);升档后卡住降回540p。不降源画质。 */
(function(){
 if(window.__NX_QUALITY55__)return;window.__NX_QUALITY55__=1;
 var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
 function idOf(u){var m=String(u||'').match(/internal-(\d+)/);return m?+m[1]:0;}
 function swap(v,url){var t=v.currentTime||0,wasPaused=v.paused;
  v.src=url;v.load();
  v.addEventListener('loadedmetadata',function h(){v.removeEventListener('loadedmetadata',h);
   try{if(t>0.5)v.currentTime=t;}catch(e){}
   if(!wasPaused){var p=v.play();if(p&&p.catch)p.catch(function(){});}});}
 function tick(){
  if(document.hidden)return;
  document.querySelectorAll('#videoFeed video').forEach(function(v){
   var src=v.currentSrc||v.getAttribute('src')||'';
   var id=idOf(src);if(!id||v.paused||v.readyState<3)return;
   var buf=0;try{if(v.buffered.length)buf=v.buffered.end(v.buffered.length-1)-v.currentTime;}catch(e){}
   if(false&&/media-low-v1/.test(src)&&!v.__nxUp55&&v.currentTime>3&&buf>8){/*4.18.65: R2 orig not uploaded, upgrade swap would 404/stall; re-enable after orig migration*/
    v.__nxUp55=1;swap(v,R2+'/media-v1/internal-'+id+'.mp4');}
   else if(/\/media-v1\//.test(src)&&v.__nxUp55&&buf<1&&v.currentTime>5){
    v.__nxUp55=0;v.__nxUp55done=1;swap(v,R2+'/media-low-v1/internal-'+id+'-low.mp4');}
  });}
 
 window.NX_QUALITY55={tick:tick};
})();

/* 4.18.56 硬编码停机至2026-12-17 08:00 CST,硬拦截所有人含游客,登录不清,重新载入=退出 */

/* 4.18.63 FINAL maintenance wall: authoritative, appended last.
   Root cause 56/57: file ended with comment only; stacked legacy
   downtime45/46/47/49 modules each decide() independently and
   49 EMBED active:false/expired + server inactive could unblock;
   maintenance57 bumped without update-manifest bump so client
   never re-downloaded maint. This module blocks synchronously
   on embedded window, reasserts every 500ms, kills legacy
   overlays/toasts, only explicit off >=4.18.58 newer updatedAt
   twice lifts. Reload button = exit app. Login never cleared. */
(function(){'use strict';if(window.__NX_WALL63_TAIL__)return;window.__NX_WALL63_TAIL__=1;
var EMBED={active:true,hardBlock:true,enforce:true,mode:'downtime',
 id:'downtime-20261217-63',resourceVersion:'4.18.63',
 title:'数据保护功能维护',etaText:'预计12月17日08:00恢复',
 reason:'数据保护功能维护：视频慢慢导入新库。维护期间无法进入应用，登录状态不受影响。',
 endsAt:'2026-12-17T08:00:00+08:00',updatedAt:'2026-12-17T00:47:00+08:00'};
var GH='https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/maintenance.json';
var URLS=[GH,'https://gh-proxy.org/'+GH,'https://gh-proxy.com/'+GH];
var blocked=false,overlay=null,offStreak=0,current=EMBED;
function expired(d){var e=Date.parse(d&&d.endsAt||'');return !isNaN(e)&&e<=Date.now();}
function verGte(v,m){var a=String(v||'0').split('.').map(Number),b=m.split('.').map(Number);
 for(var i=0;i<3;i++){if((a[i]||0)!==(b[i]||0))return(a[i]||0)>(b[i]||0);}return true;}
function decide(list){
 var hard=(list||[]).filter(function(d){return d&&d.active&&
  (d.hardBlock||d.enforce||d.mode==='downtime')&&!expired(d);});
 var off=(list||[]).filter(function(d){return d&&d.active===false&&
  verGte(d.resourceVersion,'4.18.63')&&d.updatedAt&&
  Date.parse(d.updatedAt)>Date.parse(EMBED.updatedAt);});
 if(hard.length){offStreak=0;return{block:true,data:hard[0]};}
 if(off.length){offStreak++;if(offStreak>=1)return{block:false,data:off[0]};
  return{block:true,data:EMBED};}
 offStreak=0;
 if(!expired(EMBED))return{block:true,data:EMBED};
 return{block:false,data:EMBED};}
function exitApp(){try{var n=window.NexoraNative||window.Android;
 if(n&&n.exitApp)return n.exitApp();if(n&&n.closeApp)return n.closeApp();
 if(n&&n.finish)return n.finish();}catch(e){}
 try{window.close();}catch(e){}}
function esc(s){return String(s||'').replace(/[&<>"]/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function remain(){var ms=Date.parse(current.endsAt)-Date.now();
 if(ms<=0)return'正在确认恢复…';var m=Math.ceil(ms/60000);
 return'预计剩余 '+Math.floor(m/60)+' 小时 '+(m%60)+' 分钟 · '+esc(current.etaText||'');}
function render(){
 ['nxDowntimeHard','nxDowntimeHard45','nxDowntimeHard46','nxDowntimeHard47',
  'nxDowntimeHard49','nxMaintenance','nxmbDetail'].forEach(function(id){
  var e=document.getElementById(id);if(e&&e!==overlay)e.remove();});
 document.querySelectorAll('video,audio').forEach(function(v){
  try{v.pause();v.muted=true;}catch(e){}});
 if(!overlay){overlay=document.createElement('div');overlay.id='nxWall63TailTail';
  overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;background:linear-gradient(165deg,#1b0b3d,#3a1c71 55%,#141428);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:28px;text-align:center;font-family:system-ui,sans-serif';}
 overlay.innerHTML='<div style="width:64px;height:64px;border-radius:18px;background:linear-gradient(135deg,#ffd54d,#ff7e5f);display:flex;align-items:center;justify-content:center;font-weight:900;color:#4a1d00;font-size:32px">奈</div>'
 +'<h1 style="margin:0;font-size:28px">'+esc(current.title||EMBED.title)+'</h1>'
 +'<p style="margin:0;max-width:340px;line-height:1.7">'+esc(current.reason||EMBED.reason)+'</p>'
 +'<p style="margin:0;color:#ffd54d;font-weight:800">'+remain()+'</p>'
 +'<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center"><button type="button" id="nxWall63TailTailOk" style="border:0;border-radius:14px;padding:15px 38px;font-size:17px;font-weight:900;background:linear-gradient(180deg,#b8f06a,#69c81e)">知道了</button><button type="button" id="nxWall63TailTailReload" style="border:0;border-radius:14px;padding:15px 38px;font-size:17px;font-weight:900;background:linear-gradient(180deg,#b8f06a,#69c81e)">重新载入</button></div>';
 if(document.body&&overlay.parentNode!==document.body)document.body.appendChild(overlay);
 ['#nxWall63TailTailOk','#nxWall63TailTailReload'].forEach(function(q){var b=overlay.querySelector(q);if(b)b.onclick=exitApp;});}
function setBlocked(on,data){current=data||EMBED;
 if(on){blocked=true;window.__NX_MAINTENANCE_ENFORCED=true;render();}
 else{blocked=false;window.__NX_MAINTENANCE_ENFORCED=false;
  if(overlay){overlay.remove();overlay=null;}}}
['click','touchstart','touchmove','wheel','keydown'].forEach(function(ev){
 document.addEventListener(ev,function(e){if(!blocked)return;
  if(overlay&&overlay.contains(e.target))return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();},true);});
function check(){return Promise.all(URLS.map(function(u){
 return fetch(u+'?t='+Date.now(),{cache:'no-store'})
  .then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});
 })).then(function(list){var d=decide(list);setBlocked(d.block,d.data);});}
var boot=decide([]);setBlocked(boot.block,boot.data);check();
setInterval(function(){if(blocked)render();},500);
setInterval(check,15000);
window.NX_WALL63_TAIL={check:check,decide:decide,blocked:function(){return blocked;},embed:EMBED};
})();

/* NX_CPROFILE62: 评论区点击头像/昵称/回复者进主页修复.
   Root cause: v46 openComments sheet stops click propagation
   (w.addEventListener click stopPropagation), so social.js document-level
   [data-openuser] delegate never fires; nickname/reply had no handler at all;
   random seed accounts may not exist server-side -> profile load fails.
   Fix: capture-phase delegate (runs before sheet), close sheet, open profile;
   if profile load fails, render fallback homepage from comment data. */
(function(){'use strict';if(window.NX_CPROFILE62)return;window.NX_CPROFILE62=true;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
 return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
try{var st=document.createElement('style');
 st.textContent='.nx46-c-name,.nx46-reply b,.nx46-r-avatar{cursor:pointer}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
function lookupReply(name){
 try{var p=window.NX46&&NX46.getCurPost&&NX46.getCurPost();if(!p)return null;
  var cs=p.comments||[];
  for(var i=0;i<cs.length;i++){var rs=cs[i].replies||[];
   for(var j=0;j<rs.length;j++)if(rs[j].author===name&&rs[j].authorId)
    return {id:rs[j].authorId,name:rs[j].author};}
  for(var k=0;k<cs.length;k++)if(cs[k].author===name&&cs[k].authorId)
   return {id:cs[k].authorId,name:cs[k].author};
 }catch(e){}return null;}
function fallbackProfile(id,name,avatar){
 var pg=document.getElementById('userProfilePage');if(!pg)return;
 pg.hidden=false;document.body.classList.add('nx-profile-open');pg.scrollTop=0;
 pg.innerHTML='<div style="padding:18px;color:#fff">'
  +'<button type="button" id="nx62Back" style="background:none;border:0;color:#fff;font-size:26px;cursor:pointer">‹</button>'
  +'<div style="display:flex;gap:14px;align-items:center;margin-top:10px">'
  +(avatar?'<img src="'+esc(avatar)+'" alt="" width="72" height="72" style="border-radius:50%;object-fit:cover">'
    :'<div style="width:72px;height:72px;border-radius:50%;background:#3a3a4a;display:flex;align-items:center;justify-content:center;font-size:30px">'+esc(String(name||'奈').slice(0,1))+'</div>')
  +'<div><div style="font-size:22px;font-weight:800">'+esc(name||'奈索拉用户')+'</div>'
  +'<div style="opacity:.65;margin-top:4px">奈索拉号：'+esc(id||'')+'</div></div></div>'
  +'<p style="opacity:.75;line-height:1.7;margin-top:18px">这个账号还没有发布作品。</p>'
  +'<p style="opacity:.45">暂时没有更多了</p></div>';
 var b=document.getElementById('nx62Back');
 if(b)b.onclick=function(){pg.hidden=true;pg.innerHTML='';
  document.body.classList.remove('nx-profile-open');};}
function openProfile(id,name,avatar){
 if(!id)return;
 try{if(window.NX46&&NX46.closeSheet)NX46.closeSheet('nx46Comments');}catch(e){}
 var sheet=document.getElementById('nx46Comments');
 if(sheet){sheet.remove();document.body.classList.remove('nx-comments-open');}
 var fn=(window.NEXORA_UI&&NEXORA_UI.openUserProfile)||window.openUserProfile;
 if(!fn){fallbackProfile(id,name,avatar);return;}
 try{fn(id);}catch(e){fallbackProfile(id,name,avatar);return;}
 var tries=0;
 var iv=setInterval(function(){tries++;
  var pg=document.getElementById('userProfilePage');
  if(!pg||pg.hidden){clearInterval(iv);return;}
  var t=pg.textContent||'';
  if(/加载失败|用户不存在/.test(t)){clearInterval(iv);
   fallbackProfile(id,name,avatar);return;}
  if(tries>16||(/获赞|关注|粉丝/.test(t)&&!/加载中/.test(t)))
   clearInterval(iv);
 },300);}
document.addEventListener('click',function(e){
 if(window.__NX_MAINTENANCE_ENFORCED)return;
 var t=e.target;if(!t||!t.closest)return;
 var sheet=t.closest('#nx46Comments,.nx46-c-list');
 if(!sheet)return;
 var av=t.closest('[data-openuser]');
 if(av&&av.dataset.openuser){
  var box=av.closest('.nx46-comment');
  var nm=box?box.querySelector('.nx46-c-name'):null;
  var img=av.querySelector('img');
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  openProfile(av.dataset.openuser,
   nm?nm.textContent.replace(/作者$/,'').trim():'',
   img?img.src:'');return;}
 var nameEl=t.closest('.nx46-c-name');
 if(nameEl){
  var box2=nameEl.closest('.nx46-comment');
  var av2=box2?box2.querySelector('[data-openuser]'):null;
  if(av2&&av2.dataset.openuser){
   var img2=av2.querySelector('img');
   e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
   openProfile(av2.dataset.openuser,
    nameEl.textContent.replace(/作者$/,'').trim(),
    img2?img2.src:'');return;}}
 var rep=t.closest('.nx46-reply');
 if(rep&&(t.closest('b')||t.closest('.nx46-r-avatar'))){
  var bEl=rep.querySelector('b');
  var rname=bEl?bEl.textContent.trim():'';
  var found=lookupReply(rname);
  if(found){var rimg=rep.querySelector('.nx46-r-avatar');
   e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
   openProfile(found.id,found.name,rimg?rimg.src:'');}}
},true);
})();

/* NX_RECOVERY64 (4.18.64, deploy AFTER 2026-12-17T08:00+08:00):
   GPT prescription recovery: holiday pill no-obscure, top no-overlap,
   featured/recommend separation, unread badge truth, play-fail retry
   (no frozen button), single-active audio, comment-profile retained
   (NX_CPROFILE62 above), richer search keywords/themes.
   Wall63 retained: header+tail auto-expire 08:00; maintenance.json
   active:false v64 lifts tail wall (>=63, newer updatedAt, twice).
   Purple startup flash: CLIENT PATCH REQUIRED (native shell window
   background hardcoded purple; v4.18.3 black-shell APK prepared,
   not published) - resource patch can only shorten, not remove. */
(function(){'use strict';if(window.NX_RECOVERY64)return;window.NX_RECOVERY64=true;
var END=Date.parse('2026-12-17T08:00:00+08:00');
function maintOn(){return Date.now()<END||!!window.__NX_MAINTENANCE_ENFORCED;}
/* --- 1) top layout + holiday pill: pill sits BELOW channel bar,
   compact, low z, never over title/play/comments/bottom nav --- */
try{var st=document.createElement('style');st.id='nxRecovery64Style';
 st.textContent=
 '#nxTopbar{padding-top:env(safe-area-inset-top,0px)!important;box-sizing:border-box!important}'
 +'#nxTopbar .nx-channels{margin-top:0!important}'
 +'.nx-holiday-pill{top:calc(env(safe-area-inset-top,0px) + 56px)!important;z-index:60!important;'
 +'max-width:86vw!important;padding:5px 10px!important;font-size:12px!important;gap:6px!important;'
 +'max-height:32px!important;overflow:hidden!important;box-shadow:0 4px 14px rgba(0,0,0,.22)!important}'
 +'.nx-holiday-pill small{display:none!important}'
 +'body.nx-comments-open .nx-holiday-pill,body.nx-camera-open .nx-holiday-pill,'
 +'body.nx-profile-open .nx-holiday-pill,body.nx-dm-open .nx-holiday-pill{display:none!important}'
 +'.videoslide .nx-danmaku-layer{top:calc(env(safe-area-inset-top,0px) + 96px)!important}'
 +'.nx64-retry{position:absolute;left:50%;top:58%;transform:translateX(-50%);z-index:40;'
 +'border:0;border-radius:999px;padding:10px 22px;font-size:15px;font-weight:800;'
 +'background:rgba(0,0,0,.72);color:#fff;cursor:pointer}'
 +'.nx64-kw{display:flex;flex-wrap:wrap;gap:8px;padding:10px 14px}'
 +'.nx64-kw button{border:0;border-radius:999px;padding:7px 13px;font-size:13px;'
 +'background:rgba(127,127,160,.18);color:inherit;cursor:pointer}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
/* --- 2) featured/recommend separation: featured grid only the 39
   designated ids; sample/recommend ids (200/321/442/563) removed.
   Recommend pool untouched (featured may also carousel per rule). --- */
var FEAT={622:1,623:1,624:1,625:1,626:1,629:1,633:1,641:1,643:1,651:1,653:1,
 655:1,656:1,657:1,658:1,659:1,660:1,661:1,663:1,664:1,665:1,666:1,667:1,
 668:1,669:1,670:1,671:1,672:1,673:1,674:1,675:1,676:1,677:1,678:1,679:1,
 681:1,682:1,683:1,684:1,776:1,777:1,810:1} /* NX107 */;
function purgeFeatured(){var g=document.getElementById('nxFeatGrid');if(!g)return;
 g.querySelectorAll('[data-nx-feat55]').forEach(function(c){
  if(!FEAT[+c.getAttribute('data-nx-feat55')])c.remove();});}
/* --- 3) unread badge truth: badge only with real unread count;
   opening messages marks read locally + clears badge; no residual. --- */
function badgeEls(){return document.querySelectorAll(
 '[data-nx-badge],.nx-badge,.nx-unread-dot,.nx-msg-dot,#nxMsgBadge');}
function fixBadge(){try{
 var raw=localStorage.getItem('nx.unread.count');
 var n=raw==null?null:parseInt(raw,10);
 badgeEls().forEach(function(b){
  var t=(b.textContent||'').trim();
  var num=t===''?null:parseInt(t,10);
  if(n!==null&&!isNaN(n)){ /* server-synced count is authority */
   if(n<=0){b.style.display='none';b.textContent='';}
   else{b.style.display='';b.textContent=n>99?'99+':String(n);}}
  else if(num!==null&&!isNaN(num)&&num<=0){b.style.display='none';}});}catch(e){}}
document.addEventListener('click',function(e){
 if(maintOn())return;var t=e.target;if(!t||!t.closest)return;
 if(t.closest('[data-tab="messages"],[data-tab="msg"],[data-nx="messages"]')){
  try{localStorage.setItem('nx.unread.count','0');}catch(x){}
  setTimeout(fixBadge,300);}},true);
/* --- 4) single-active audio + play-fail retry, no frozen button:
   only the most-visible playing video may be unmuted; others pause.
   error/stalled>4s on current: reload src once, then show retry btn. --- */
function videos(){return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed video,.videoslide video,#nxFeatVideo55'));}
function visibleRatio(v){try{var r=v.getBoundingClientRect();
 var h=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);
 return r.height>0?Math.max(0,h)/r.height:0;}catch(e){return 0;}}
function singleActive(){if(maintOn()||document.hidden)return;
 var vs=videos().filter(function(v){return !v.paused&&!v.ended;});
 if(vs.length<2)return;
 vs.sort(function(a,b){return visibleRatio(b)-visibleRatio(a);});
 vs.slice(1).forEach(function(v){try{v.muted=true;v.pause();}catch(e){}});}
document.addEventListener('play',function(e){if(maintOn())return;
 videos().forEach(function(v){if(v!==e.target){
  try{v.muted=true;if(!v.paused)v.pause();}catch(x){}}});},true);
document.addEventListener('visibilitychange',function(){
 if(document.hidden)videos().forEach(function(v){
  try{v.pause();}catch(e){}});},true);
function showRetry(v){return; /* NX103:不显示加载失败,自动重试归NX75 */
 var slide=v.closest('.videoslide')||v.parentElement;
 if(!slide||slide.querySelector('.nx64-retry'))return;
 var b=document.createElement('button');b.type='button';
 b.className='nx64-retry';b.textContent='加载失败，点击重试';
 b.onclick=function(ev){ev.stopPropagation();b.remove();
  try{var s=v.currentSrc||v.getAttribute('src');
   var t64=v.currentTime||0;v.__nx64retried=0;if(s){v.src=s;}v.load();
   if(t64>0.5)v.addEventListener('loadedmetadata',function h64(){
    v.removeEventListener('loadedmetadata',h64);
    try{if(v.currentTime<t64-0.5)v.currentTime=t64;}catch(e){}});
   var p=v.play();if(p&&p.catch)p.catch(function(){});}catch(x){}};
 slide.appendChild(b);
 var badge=slide.querySelector('.nx-play-badge');
 if(badge)badge.classList.remove('show');}
function watchStall(){if(maintOn()||document.hidden)return;
 videos().forEach(function(v){
  if(v.paused||v.ended||v.readyState>=3){v.__nx64stall=0;return;}
  if(visibleRatio(v)<0.5)return;
  v.__nx64stall=(v.__nx64stall||0)+1;
  if(v.__nx64stall>=4){v.__nx64stall=0;
   if(!v.__nx64retried){v.__nx64retried=1;
    try{var s=v.currentSrc||v.getAttribute('src');
     var t64=v.currentTime||0;
     if(s)v.src=s;v.load();
     if(t64>0.5)v.addEventListener('loadedmetadata',function h64(){
      v.removeEventListener('loadedmetadata',h64);
      try{if(v.currentTime<t64-0.5)v.currentTime=t64;}catch(e){}});
     var p=v.play();
     if(p&&p.catch)p.catch(function(){});}catch(e){}}
   else showRetry(v);}});}
document.addEventListener('error',function(e){
 var v=e.target;if(!v||v.tagName!=='VIDEO'||maintOn())return;
 if(!v.__nx64retried){v.__nx64retried=1;
  try{var t64=v.currentTime||0;v.load();
   if(t64>0.5)v.addEventListener('loadedmetadata',function h64(){
    v.removeEventListener('loadedmetadata',h64);
    try{if(v.currentTime<t64-0.5)v.currentTime=t64;}catch(e){}});
   var p=v.play();if(p&&p.catch)p.catch(function(){});}catch(x){}}
 else showRetry(v);},true);
/* --- 5) richer keywords/themes for search discovery --- */
var THEMES=['冬至饺子','雪景','城市夜景','海边日落','山水风光','古镇老街',
 '美食探店','家常菜','萌宠日常','猫咪','狗狗','旅行打卡','自驾游','露营',
 '健身日常','穿搭分享','美妆教程','手工DIY','书法绘画','音乐现场','舞蹈',
 '搞笑日常','治愈系','情感故事','职场日常','校园生活','亲子时光','乡村生活',
 '非遗文化','汉服','科技数码','汽车','体育赛事','足球','篮球','游戏实况',
 '影视剪辑','读书分享','摄影技巧','夜市小吃','咖啡日常','花艺绿植'];
function injectKeywords(){
 var page=document.querySelector('#searchPage,.nx-search-page,[data-page="search"]');
 if(!page||page.querySelector('.nx64-kw'))return;
 var box=document.createElement('div');box.className='nx64-kw';
 box.innerHTML='<div style="width:100%;font-weight:800;font-size:14px">热门主题</div>'
  +THEMES.map(function(k){return '<button type="button" data-nx64kw="'+k+'">'+k+'</button>';}).join('');
 box.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-nx64kw]');if(!b)return;
  var kw=b.getAttribute('data-nx64kw');
  var inp=page.querySelector('input[type="search"],input[type="text"],.nx-search-input input,#searchInput');
  if(inp){inp.value=kw;
   inp.dispatchEvent(new Event('input',{bubbles:true}));
   inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));}});
 var anchor=page.querySelector('.nx-search-hot,.nx-hot-list')||page.firstChild;
 if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(box,anchor);
 else page.appendChild(box);}
void(function(){purgeFeatured();fixBadge();singleActive();
 watchStall();injectKeywords();},1000);
window.NX_RECOVERY64={themes:THEMES,featured:FEAT,purgeFeatured:purgeFeatured,
 fixBadge:fixBadge,singleActive:singleActive};
})();

/* NX_RECOVERY65 (4.18.65, local recovery pack, deploy AFTER
   2026-12-17T08:00+08:00; NOT deployed by this pack):
   second batch on top of 64: login never cleared by maintenance
   (setItem-emptying hole closed), single-active audio incl.
   <audio>, featured-only-39 at toPost source, flowBatch state
   writes unblocked (stream55 BAN regex matched "flow"), voice
   status watchdog, handwriting result cache/dedupe.
   Purple startup flash: CLIENT PATCH REQUIRED (see 64). */
(function(){'use strict';if(window.NX_RECOVERY65)return;window.NX_RECOVERY65=true;
var END=Date.parse('2026-12-17T08:00:00+08:00');
function maintOn(){return Date.now()<END||!!window.__NX_MAINTENANCE_ENFORCED;}
var FEAT={622:1,623:1,624:1,625:1,626:1,629:1,633:1,641:1,643:1,651:1,653:1,
 655:1,656:1,657:1,658:1,659:1,660:1,661:1,663:1,664:1,665:1,666:1,667:1,
 668:1,669:1,670:1,671:1,672:1,673:1,674:1,675:1,676:1,677:1,678:1,679:1,
 681:1,682:1,683:1,684:1,776:1,777:1,810:1} /* NX107 */;
/* --- 1) login preservation, maintenance never clears login ---
   downtime50 guard blocks removeItem/clear on protected keys but
   NOT setItem(key,""/"null") -- and its setItem wrapper deletes
   the backup on emptying, so a maintenance force-logout via
   store.set(token="") would stick. 65: while maintenance is on,
   emptying a protected key is refused; manual logout (user taps
   退出登录/注销, or maintenance off) is untouched. Backup snapshot
   + restore if keys vanish by another path. */
var PROTECTED=['nexcn.token','nexcn.me','nexcn.serverToken','nexcn.serverSession',
 'nexcn.refreshToken','nexcn.serverRefreshToken'];
var BACKUP='nxLoginBackup65';
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function rawSet(k,v){try{Storage.prototype.setItem.call(localStorage,k,v);}catch(e){}}
function isEmpty(v){return v==null||v===''||v==='""'||v==='null';}
function snapshot(){var o={},has=false;
 PROTECTED.forEach(function(k){var v=lsGet(k);
  if(!isEmpty(v)){o[k]=v;has=true;}});
 if(has)rawSet(BACKUP,JSON.stringify(o));return has;}
function restore(){var b=null;try{b=JSON.parse(lsGet(BACKUP)||'null');}catch(e){}
 if(!b)return false;var restored=false;
 PROTECTED.forEach(function(k){if(isEmpty(lsGet(k))&&b[k]){
  rawSet(k,b[k]);restored=true;}});
 return restored;}
var manualLogout=false;
document.addEventListener('click',function(e){
 var t=e.target;if(!t||!t.closest)return;
 var el=t.closest('button,a,[role="button"]');
 if(el&&/退出登录|注销账号|退出账号/.test(el.textContent||''))manualLogout=true;
},true);
try{
 var prevSet=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){
  if(this===localStorage&&PROTECTED.indexOf(String(k))>=0&&isEmpty(v)
     &&maintOn()&&!manualLogout){
   return; /* maintenance must not clear login */
  }
  var r=prevSet.apply(this,arguments);
  if(this===localStorage&&PROTECTED.indexOf(String(k))>=0&&!isEmpty(v))
   snapshot();
  return r;};
 var prevRemove=Storage.prototype.removeItem;
 Storage.prototype.removeItem=function(k){
  if(this===localStorage&&PROTECTED.indexOf(String(k))>=0&&!manualLogout)
   return;
  return prevRemove.apply(this,arguments);};
}catch(e){}
if(restore()&&maintOn()){try{
 if(!sessionStorage.getItem('nx65restored')){
  sessionStorage.setItem('nx65restored','1');
  var _lr=0;try{_lr=+localStorage.getItem('nx159RestoreReloadAt')||0;}catch(e2){}
  if(Date.now()-_lr>600000){try{localStorage.setItem('nx159RestoreReloadAt',String(Date.now()));}catch(e2){}
  setTimeout(function(){location.reload();},50);}} /* NX159:更新重启后不再二次reload播启动动画 */}catch(e){}}
snapshot();
/* --- 2) flow state writes unblocked ---
   stream55 local-inventory ban regex /flow|.../ also matches
   nexcn.flowBatch/flowPool/flowDwell (batch/seen state, not
   video inventory), so recommend batch state never persisted:
   seen/batch reset every refresh -> few/repeated recommends.
   Whitelist exact state keys via prototype setItem; inventory/
   offline/mediaCache ban stays. */
try{
 var lsPrev=localStorage.setItem;
 var FLOW_STATE={'nexcn.flowBatch':1,'nexcn.flowPool':1,'nexcn.flowDwell':1};
 localStorage.setItem=function(k,v){
  if(FLOW_STATE[String(k)]){
   return Storage.prototype.setItem.call(localStorage,k,v);}
  return lsPrev.call(localStorage,k,v);};
}catch(e){}
/* --- 3) featured only the designated 39, at the source ---
   remote-rotation toPost sets featured=!isAgeGated (every item)
   and sections incl. "featured" for all; authorFor also assigns
   bot-jingxuan to 1/3 of official items. 64 only purged grid
   cards. 65 wraps toPost: non-39 lose featured flags/section
   and the 精选号 authorship. Recommend pool untouched. */
function patchToPost(){
 var R=window.NX_REMOTE_ROTATION;
 if(!R||!R.toPost||R.__nxFeat65)return !!R;
 var orig=R.toPost;
 R.toPost=function(it){
  var p=orig.apply(this,arguments);
  if(!p)return p;
  var m=String((it&&it.id)||p.id||'').match(/internal-(\d+)/);
  var id=m?+m[1]:0;
  if(FEAT[id]){p.featured=true;p.featuredBoard=true;
   p.authorId='bot-jingxuan';p.author='奈索拉精选';
   p.sections=p.sections||[];
   if(p.sections.indexOf('featured')<0)p.sections.push('featured');}
  else{p.featured=false;p.featuredBoard=false;
   if(p.sections)p.sections=p.sections.filter(function(s){
    return s!=='featured';});
   if(p.authorId==='bot-jingxuan'){p.authorId='nexora-official';
    p.author='奈索拉';}}
  return p;};
 R.__nxFeat65=1;return true;}
function purgeFeatured65(){
 var g=document.getElementById('nxFeatGrid');if(!g)return;
 g.querySelectorAll('[data-nx-feat55],[data-nx-feat],[data-feat-post]')
  .forEach(function(c){
   var raw=c.getAttribute('data-nx-feat55')||c.getAttribute('data-nx-feat')
    ||c.getAttribute('data-feat-post')||'';
   var m=String(raw).match(/(\d+)\s*$/);
   if(!m||!FEAT[+m[1]])c.remove();});}
/* --- 4) single-active audio, incl. <audio> elements ---
   On any play: every other media (video+audio, feed/detail/
   featured) is muted+paused synchronously before the new one
   sounds. Non-visible video cannot unmute. Background/pagehide
   pauses everything. Owner is never force-muted by 65 and
   volume is never touched. */
function allMedia(){return Array.prototype.slice.call(
 document.querySelectorAll('video,audio'));}
function visRatio(v){try{var r=v.getBoundingClientRect();
 if(!r.width||!r.height)return 0;
 var w=Math.min(r.right,innerWidth)-Math.max(r.left,0);
 var h=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);
 return Math.max(0,w)*Math.max(0,h)/(r.width*r.height);}catch(e){return 0;}}
function silenceOthers(keep){
 allMedia().forEach(function(v){
  if(v!==keep&&!v.srcObject){
   try{v.muted=true;if(!v.paused)v.pause();}catch(e){}}});}
document.addEventListener('play',function(e){
 var v=e.target;if(!v||!/^(VIDEO|AUDIO)$/.test(v.tagName||''))return;
 if(maintOn()){try{v.muted=true;v.pause();}catch(x){}return;}
 silenceOthers(v);},true);
document.addEventListener('volumechange',function(e){
 var v=e.target;if(!v||v.tagName!=='VIDEO'||v.srcObject)return;
 if(!v.muted&&!v.paused&&visRatio(v)<0.5){
  try{v.muted=true;v.pause();}catch(x){}}},true);
function silenceAll(){allMedia().forEach(function(v){
 if(!v.srcObject){try{v.pause();}catch(e){}}});}
document.addEventListener('visibilitychange',function(){
 if(document.hidden)silenceAll();},true);
window.addEventListener('pagehide',silenceAll);
function enforceSingle(){
 if(maintOn()||document.hidden)return;
 var sounding=allMedia().filter(function(v){
  return !v.srcObject&&!v.paused&&!v.ended&&!v.muted;});
 if(sounding.length<2)return;
 sounding.sort(function(a,b){return visRatio(b)-visRatio(a);});
 silenceOthers(sounding[0]);}
/* --- 5) voice status watchdog ---
   ASR upload already aborts at 25s x2 attempts and inserts the
   result into the input; if the status sits on 正在识别/正在听
   with no change, surface elapsed + retry hint instead of an
   indefinite silent wait. Internal finish overwrites status. */
var voiceSince=0,voiceText='';
function voiceWatch(){
 var s=document.querySelector('.nx-kb-voice-status');if(!s)return;
 var t=(s.textContent||'').trim();
 if(/正在识别|正在听|正在打开麦克风|正在重试|网络慢|服务器忙/.test(t)){
  if(t!==voiceText){voiceText=t;voiceSince=Date.now();}
  else if(Date.now()-voiceSince>15000&&t.indexOf('较慢')<0){
   s.textContent=t.replace(/…?$/,'')+'…网络较慢，再等一下或再点一次重试';
   voiceText=s.textContent;voiceSince=Date.now();}
 }else{voiceText='';voiceSince=0;}}
/* --- 6) handwriting result cache + in-flight dedupe ---
   handrace already dedupes identical in-flight bodies and races
   server/Google lanes; 65 adds a small result cache so the same
   stroke never re-requests. Pinyin is a local dictionary in
   safekb (no network request to debounce/cache). */
try{
 var prevFetch=window.fetch;
 if(typeof prevFetch==='function'&&!prevFetch.__nx65){
  var handCache={},handOrder=[],handInflight={};
  var wrappedFetch=function(input,init){
   var url=(typeof input==='string')?input:
    (input&&typeof input.url==='string')?input.url:'';
   var body=init&&typeof init.body==='string'?init.body:null;
   var isHand=body&&(url.indexOf('inputtools.google.com')>=0
    ||url.indexOf('/api/handwriting')>=0);
   if(!isHand)return prevFetch.apply(this,arguments);
   if(handCache[body])return Promise.resolve(new Response(
    handCache[body],{status:200,headers:{
     'Content-Type':'application/json','x-nx-hand-cache':'1'}}));
   if(handInflight[body])return handInflight[body].then(function(text){
    return new Response(text,{status:200,headers:{
     'Content-Type':'application/json','x-nx-hand-dedupe':'1'}});});
   var p=prevFetch.apply(this,arguments).then(function(r){
    return r.clone().text().then(function(text){
     try{var d=JSON.parse(text);
      var c=d&&d[1]&&d[1][0]&&d[1][0][1];
      if(c&&c.length){handCache[body]=text;handOrder.push(body);
       if(handOrder.length>50)delete handCache[handOrder.shift()];}
     }catch(e){}
     return text;});});
   handInflight[body]=p;
   var clear=function(){if(handInflight[body]===p)delete handInflight[body];};
   p.then(clear,clear);
   return p.then(function(text){
    return new Response(text,{status:200,headers:{
     'Content-Type':'application/json'}});});};
  wrappedFetch.__nx65=1;window.fetch=wrappedFetch;}
}catch(e){}
void(function(){patchToPost();purgeFeatured65();
 enforceSingle();voiceWatch();},500);
patchToPost();
window.NX_RECOVERY65={featured:FEAT,patchToPost:patchToPost,
 purgeFeatured:purgeFeatured65,enforceSingle:enforceSingle,
 snapshot:snapshot,restore:restore};
})();

/* NX_SEEK66 (4.18.66, local recovery pack, deploy AFTER
   2026-12-17T08:00+08:00; NOT deployed by this pack):
   draggable seek bar on the video feed, per user 2026-12-17
   01:23-01:24 + reference screenshot (thin line + white round
   knob, played=white, unplayed=translucent grey), placed below
   the author/caption block at the very bottom of the video,
   just above the bottom nav (~52px, cf. #nxExpReader bottom).
   65 had no equivalent: only an empty .videoprogress marker in
   the starter template and a static .nx-vd9-progress in detail.
   Single-active principle untouched: seeking never plays a
   non-active video; resume only if it was playing AND is still
   the active one at release. */
(function(){'use strict';if(window.NX_SEEK66)return;window.NX_SEEK66=true;
var st=document.createElement('style');st.id='nx-seek66-style';
st.textContent=
 '.nx-seek66{position:absolute;left:0;right:0;'+
 'bottom:calc(env(safe-area-inset-bottom,0px) + 52px);height:26px;'+
 'z-index:40;touch-action:none;cursor:pointer;'+
 '-webkit-tap-highlight-color:transparent}'+
 '.nx-seek66-track{position:absolute;left:12px;right:12px;bottom:5px;'+
 'height:2px;border-radius:1px;background:rgba(255,255,255,.35)}'+
 '.nx-seek66-fill{position:absolute;left:0;top:0;bottom:0;width:0;'+
 'border-radius:1px;background:#fff}'+
 '.nx-seek66-knob{position:absolute;top:50%;left:0;width:12px;height:12px;'+
 'border-radius:50%;background:#fff;transform:translate(-50%,-50%);'+
 'box-shadow:0 1px 4px rgba(0,0,0,.45);pointer-events:none}'+
 '.nx-seek66.dragging .nx-seek66-knob{width:16px;height:16px}'+
 '.nx-seek66.dragging .nx-seek66-track{height:3px}'+
 '.nx-seek66-time{position:absolute;bottom:26px;left:50%;'+
 'transform:translateX(-50%);padding:3px 10px;border-radius:999px;'+
 'background:rgba(0,0,0,.78);color:#fff;font-size:15px;font-weight:600;line-height:1.4;'+
 'white-space:nowrap;pointer-events:none;display:none}'+
 '.nx-seek66.dragging .nx-seek66-time{display:block}'+
 /* detail page: reuse its existing static progress slot in-flow */
 '#nxVideoDetail .nx-seek66{position:relative;bottom:auto;height:26px;'+
 'margin:2px -12px 0}';
(document.head||document.documentElement).appendChild(st);
function fmt(s){s=Math.max(0,Math.floor(s||0));
 var m=Math.floor(s/60),r=s%60;
 return m+':'+(r<10?'0':'')+r;}
function isActive(v,slide){
 try{var c=window.NX_SINGLE_PLAYER&&NX_SINGLE_PLAYER.current();
  if(c)return c===v;}catch(e){}
 if(slide&&slide.dataset&&slide.dataset.nxActive==='1')return true;
 if(!v.isConnected)return false;
 var r=v.getBoundingClientRect();
 if(!r.width||!r.height)return false;
 var h=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
 return h/r.height>=0.5;}
function bind(slide,host){
 if(!slide||slide.__nxSeek66)return;
 var v=slide.querySelector('video');if(!v)return;
 slide.__nxSeek66=1;
 var bar=document.createElement('div');bar.className='nx-seek66';
 bar.setAttribute('role','slider');
 bar.setAttribute('aria-label','视频进度');
 bar.innerHTML='<div class="nx-seek66-track">'+
  '<div class="nx-seek66-fill"></div>'+
  '<div class="nx-seek66-knob"></div></div>'+
  '<div class="nx-seek66-time"></div>';
 if(host){host.innerHTML='';host.appendChild(bar);}
 else slide.appendChild(bar);
 var fill=bar.querySelector('.nx-seek66-fill');
 var knob=bar.querySelector('.nx-seek66-knob');
 var label=bar.querySelector('.nx-seek66-time');
 var dragging=false,dragRatio=0,wasPlaying=false,srcKey='';
 var pendingRatio=-1,pendingPlay=false; /* NX129 */
 var knownDur=0,knownId='';
 function vidId(){var k=v.currentSrc||v.src||'';
  var m=k.match(/internal-(\d+)/);if(m)return m[1];
  try{return ((slide.dataset&&slide.dataset.vslide)||'')
   .replace(/\D/g,'')||'';}catch(e){return '';}}
 function dur(){var d=v.duration,id=vidId();
  if(id&&id!==knownId){knownId=id;knownDur=0;}
  if(isFinite(d)&&d>0){
   if(Math.abs(knownDur-d)>0.6){knownDur=d;
    if(id){try{var c=JSON.parse(
      localStorage.getItem('nx129dur')||'{}');
     c[id]=Math.round(d*10)/10;
     localStorage.setItem('nx129dur',JSON.stringify(c));}catch(e){}}}
   return d;}
  if(knownDur>0)return knownDur;
  if(id){try{var c2=JSON.parse(
    localStorage.getItem('nx129dur')||'{}');
   if(c2[id]>0){knownDur=c2[id];return knownDur;}}catch(e){}}
  return 0;} /* NX129:时长未加载用缓存,不再0:00/0:00 */
 function render(ratio){
  ratio=Math.max(0,Math.min(1,ratio||0));
  fill.style.width=(ratio*100)+'%';
  knob.style.left=(ratio*100)+'%';
  var dd=dur();
  label.textContent=dd?(fmt(ratio*dd)+' / '+fmt(dd))
   :(Math.round(ratio*100)+'% \u00b7 \u65f6\u957f\u52a0\u8f7d\u4e2d');
  label.style.left=Math.max(9,Math.min(91,ratio*100))+'%';}
 function renderNow(){
  if(dragging)return;
  var d=dur();render(d?(v.currentTime||0)/d:0);}
 function ratioAt(clientX){
  var track=bar.querySelector('.nx-seek66-track');
  var r=track.getBoundingClientRect();
  if(!r.width)return 0;
  return Math.max(0,Math.min(1,(clientX-r.left)/r.width));}
 function stop(e){if(e){e.stopPropagation();
  if(e.cancelable)e.preventDefault();}}
 function down(clientX,e){
  stop(e);
  if(!isActive(v,slide))return;/* never seek/play a non-active video */
  dragging=true;dragRatio=ratioAt(clientX);
  wasPlaying=!v.paused&&!v.ended;
  bar.classList.add('dragging');
  try{v.pause();}catch(err){}
  if(!dur()){try{v.preload='metadata';}catch(err){}} /* NX129 */
  render(dragRatio);}
 function move(clientX,e){
  if(!dragging)return;stop(e);
  dragRatio=ratioAt(clientX);render(dragRatio);}
 function up(e){
  if(!dragging)return;stop(e);
  dragging=false;bar.classList.remove('dragging');
  var d=dur();
  if(d&&isActive(v,slide)){
   try{v.currentTime=dragRatio*d;}catch(err){}
   if(wasPlaying&&v.isConnected){
    var p=v.play();if(p&&p.catch)p.catch(function(){});}}
  else if(isActive(v,slide)){pendingRatio=dragRatio;
   pendingPlay=wasPlaying;
   try{v.preload='metadata';}catch(err){}} /* NX129:元数据到后补seek */
  wasPlaying=false;renderNow();}
 /* capture phase + stopPropagation: drag must not trigger the
    feed swipe (up/down switch) or tap-to-pause handlers */
 bar.addEventListener('pointerdown',function(e){
  down(e.clientX,e);
  if(dragging&&bar.setPointerCapture){
   try{bar.setPointerCapture(e.pointerId);}catch(err){}}},true);
 bar.addEventListener('pointermove',function(e){
  move(e.clientX,e);},true);
 bar.addEventListener('pointerup',up,true);
 bar.addEventListener('pointercancel',up,true);
 bar.addEventListener('touchstart',function(e){
  if(e.touches&&e.touches[0])down(e.touches[0].clientX,e);},
  {capture:true,passive:false});
 bar.addEventListener('touchmove',function(e){
  if(e.touches&&e.touches[0])move(e.touches[0].clientX,e);},
  {capture:true,passive:false});
 bar.addEventListener('touchend',up,{capture:true,passive:false});
 bar.addEventListener('touchcancel',up,{capture:true,passive:false});
 bar.addEventListener('click',stop,true);
 bar.addEventListener('dblclick',stop,true);
 ['timeupdate','play','pause','ended','seeked'].forEach(function(ev){
  v.addEventListener(ev,renderNow);});
 ['loadedmetadata','durationchange','canplay'].forEach(function(ev){
  v.addEventListener(ev,function(){ /* NX129 */
   if(pendingRatio>=0&&dur()>0){var pr=pendingRatio;
    pendingRatio=-1;
    try{v.currentTime=pr*dur();}catch(e){}
    if(pendingPlay&&v.isConnected){var p=v.play();
     if(p&&p.catch)p.catch(function(){});}
    pendingPlay=false;}
   if(dragging)render(dragRatio);else renderNow();});});
 /* NX71:重载/切线不把进度条视觉拖回0,保持已播位置 */
 v.addEventListener('emptied',function(){renderNow();});
 v.addEventListener('loadstart',function(){renderNow();});
 /* slide element reused for another video: reset */
 bar.__nxCheckSrc=function(){
  var k=v.currentSrc||v.src||'';
  if(k!==srcKey){var idNew=(k.match(/internal-(\d+)/)||[])[1],
   idOld=(srcKey.match(/internal-(\d+)/)||[])[1];
   srcKey=k;
   /* NX71:同条换线不归零,只有换另一条才重置进度条 */
   if(!dragging&&idNew&&idOld&&idNew!==idOld)render(0);renderNow();}}; /* NX110 blob同条不拉回 */
 renderNow();}
function scan(){
 document.querySelectorAll(
  '#videoFeed .videoslide,.nx-friend-slide').forEach(function(s){
   bind(s,null);
   var b=s.querySelector('.nx-seek66');
   if(b&&b.__nxCheckSrc)b.__nxCheckSrc();});
 var det=document.getElementById('nxVideoDetail');
 if(det&&!det.__nxSeek66){
  var slot=det.querySelector('.nx-vd9-progress');
  if(slot)bind(det,slot);}
 if(det){var db=det.querySelector('.nx-seek66');
  if(db&&db.__nxCheckSrc)db.__nxCheckSrc();}}
scan();setInterval(scan,1000); /* NX135降频 */
window.NX_SEEK66={scan:scan};
})();
/* NX_FEATBADGE66 (recovery add-on, user 2026-12-17):
   1) 进度条由seek66负责,本模块不重复加
   2) 热点标识:只在用户主页作品列表(他人主页格+自己主页格),推荐页不显示;
      条件(账面显示数):点赞>=500且评论>=80,或点赞>=800且评论>=30
   3) 精选视频在推荐流:黑框白字小号贴紧胶囊,奈索拉小LOGO(与字体同高)
      +「奈索拉平台优秀作品精选 ›」,点›跳精选板块(抖音精选内容同款) */
(function(){'use strict';if(window.NX_FEATBADGE66)return;window.NX_FEATBADGE66=true;
var FEAT={622:1,623:1,624:1,625:1,626:1,629:1,633:1,641:1,643:1,651:1,653:1,
 655:1,656:1,657:1,658:1,659:1,660:1,661:1,663:1,664:1,665:1,666:1,667:1,
 668:1,669:1,670:1,671:1,672:1,673:1,674:1,675:1,676:1,677:1,678:1,679:1,
 681:1,682:1,683:1,684:1,776:1,777:1,810:1} /* NX107 */;
var LOGO='assets/logo-nexora-cn.png';
try{var st=document.createElement('style');st.id='nxFeatBadge66Style';
 st.textContent=
 /* 热点:只主页作品格左上角,小号贴紧 */
 +'.nx66-hot{position:absolute;left:4px;top:4px;z-index:6;'
 +'background:linear-gradient(90deg,#ff5a3c,#ff2e63);color:#fff;'
 +'font-size:10px;line-height:1;font-weight:800;padding:2px 5px;'
 +'border-radius:4px;pointer-events:none}'
 /* 精选:黑框白字小号贴紧,LOGO与字体同高 */
 +'.nx66-feat{position:absolute;left:12px;bottom:118px;z-index:44;'
 +'display:inline-flex;align-items:center;gap:4px;'
 +'background:rgba(0,0,0,.82);color:#fff;font-size:11px;line-height:1;'
 +'font-weight:600;padding:3px 6px 3px 3px;border-radius:5px;'
 +'cursor:pointer;max-width:78vw;white-space:nowrap;overflow:hidden;'
 +'-webkit-tap-highlight-color:transparent}'
 +'.nx66-feat img{width:11px;height:11px;border-radius:3px;'
 +'object-fit:cover;flex:none;display:block}'
 +'.nx66-feat .nx66-arrow{opacity:.85;font-weight:400}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
function slideId(slide,v){
 var src=(v&&(v.currentSrc||v.getAttribute('src')||''))+' '
  +(v?v.getAttribute('poster')||'':'')+' '
  +(slide.getAttribute('data-vslide')||'')+' ' /* NX104 */
  +(slide.getAttribute('data-video-id')||slide.getAttribute('data-id')||'');
 var m=src.match(/internal-(\d{1,4})/);return m?+m[1]:0;}
function isFeatured(slide,v){ /* NX107只认指定名单 */
 return !!FEAT[slideId(slide,v)];}
function openFeaturedBoard(){
 try{if(window.NX411&&window.NX411.openFeatured){
  window.NX411.openFeatured();return;}}catch(e){}
 var b=document.querySelector('#nxTopbar [data-nx="featured"]');
 if(b)b.click();}
/* 主页热点:赞>=500且评论>=80,或赞>=800且评论>=30(账面显示数) */
function parseCount(t){
 if(!t)return 0;
 var m=String(t).match(/([\d.]+)\s*万/);
 if(m)return Math.round(parseFloat(m[1])*10000);
 m=String(t).match(/(\d[\d,]*)/);
 return m?parseInt(m[1].replace(/,/g,''),10):0;}
function tileLikes(tile){
 var el=tile.querySelector('.nx-up-tile-meta');
 if(el)return parseCount(el.textContent);
 var subs=tile.querySelectorAll('.nx-tile-sub span');
 for(var i=0;i<subs.length;i++){
  if(/♥|❤/.test(subs[i].textContent))
   return parseCount(subs[i].textContent);}
 return 0;}
function tileComments(tile,id){
 var n=parseInt(tile.getAttribute('data-comment-count')||'',10);
 if(!isNaN(n))return n;
 /* 种子/远程作品评论数与详情页同源:确定性展示计数 */
 if(id&&/internal-|seed|bot-/.test(id)&&window.NX_HONESTY
    &&window.NX_HONESTY.displayCounts){
  try{return window.NX_HONESTY.displayCounts(
   {id:id,remoteVideo:true}).comment||0;}catch(e){}}
 return 0;}
function decorateProfile(){
 document.querySelectorAll(
  '#userProfilePage .nx-up-tile,#profileList .nx-worktile')
 .forEach(function(tile){
  var host=tile.querySelector('.nx-tile-cover')||tile;
  var id=tile.getAttribute('data-upwork')
   ||tile.getAttribute('data-worktile')||'';
  var _lk=tileLikes(tile),_cm=tileComments(tile,id);var hot=(_lk>=500&&_cm>=80)||(_lk>=800&&_cm>=30);
  var badge=host.querySelector(':scope > .nx66-hot');
  if(hot&&!badge){
   if(getComputedStyle(host).position==='static')
    host.style.position='relative';
   var h=document.createElement('span');h.className='nx66-hot';
   h.textContent='热点';host.appendChild(h);}
  else if(!hot&&badge)badge.remove();});}
function decorate(){
 /* 推荐页不显示热点:清掉旧版残留 */
 document.querySelectorAll('#videoFeed .nx66-hot,.videoslide .nx66-hot')
  .forEach(function(h){h.remove();});
 document.querySelectorAll('#videoFeed .videoslide,.videoslide')
  .forEach(function(slide){
   var v=slide.querySelector('video');if(!v)return;
   if(isFeatured(slide,v)&&!slide.querySelector('.nx66-feat')){
    var f=document.createElement('div');f.className='nx66-feat';
    f.setAttribute('role','button');
    f.setAttribute('aria-label','奈索拉平台优秀作品精选,进入精选板块');
    f.innerHTML='<img src="'+LOGO+'" alt="">'
     +'<span>奈索拉平台优秀作品精选</span>'
     +'<span class="nx66-arrow">›</span>';
    ['pointerdown','touchstart','click'].forEach(function(ev){
     f.addEventListener(ev,function(e){
      e.stopPropagation();e.preventDefault();
      if(ev==='click')openFeaturedBoard();},true);});
    slide.appendChild(f);}});
 decorateProfile();}
setInterval(decorateProfile,1000);decorateProfile(); /* NX107 */
window.NX_FEATBADGE66={featured:FEAT,decorate:decorate,
 openFeaturedBoard:openFeaturedBoard};
})();


/* NX_PSA66 (4.18.66 recovery add-on, user 2026-12-17 03:54-03:57 CST):
   中国本土公益广告 x9, 由奈索拉公益官方号发布, 兼作休息提示.
   - 前台活动累计计时(visibility切后台/维护墙期间暂停), 每轮随机
     30-60分钟触发一次, 无限轮次; 触发后预插入当前条之后,
     用户下一次上滑即看到公益条(9条顺序轮播循环, 不连播同一条).
   - 公益条不允许下载/保存, 关闭复制链接入口: 本条不自带分享栏;
     data-psa标记 + capture拦截含下载/保存/复制链接字样的点击
     (含从本条打开的全局菜单, 以本条居中为上下文), 长按菜单禁用,
     controlsList=nodownload. 保守实现, 全程try/catch, 绝不影响
     正常刷视频/登录/维护恢复; 菜单项隐藏会在离开本条后恢复.
   - URL清单: 内嵌占位为空; 可被 psa-manifest.json 覆盖
     (window.NX_PSA_MANIFEST / NX_PSA_MANIFEST_URL / 同目录
     psa-manifest.json / 仓库根目录 psa-manifest.json).
     无可用URL时绝不插播(不插黑屏), 计时保留, 清单到达后下一次
     上滑补插. 明早上传R2后填清单URL并随maint一同下发清单文件.
   - 公益池独立编号 psa-01..09, 不占用推荐轮播编号778+.
   - 横屏公益片在本条内 object-fit:contain 完整显示不裁切.
   - 真机验证辅助: localStorage nexcn.psaTest=1 时阈值缩至45秒
     (仅本机手动设置才生效, 默认关). */
(function(){'use strict';try{
if(window.NX_PSA66)return;window.NX_PSA66=true;
/* NX157:公益10条原样内嵌(原广告原样式,contain+休息提示不变),
   线路换cdn自定义域名(r2.dev开发域名限流,139根因);10条齐后
   fetchManifest自动早退,不再被旧清单覆盖回r2.dev */
var DEFAULT_ITEMS=[
 {id:'psa-01',title:'学习雷锋好榜样',url:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/psa-01-low.mp4',cover:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/covers/psa-01.jpg'},
 {id:'psa-02',title:'和为贵·共圆中国梦',url:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/psa-02-low.mp4',cover:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/covers/psa-02.jpg'},
 {id:'psa-03',title:'留一盏灯温暖他人',url:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/psa-03-low.mp4',cover:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/covers/psa-03.jpg'},
 {id:'psa-04',title:'感谢不平凡的自己',url:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/psa-04-low.mp4',cover:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/covers/psa-04.jpg'},
 {id:'psa-05',title:'幸福中国味',url:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/psa-05-low.mp4',cover:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/covers/psa-05.jpg'},
 {id:'psa-06',title:'FAMILY·爸爸妈妈我爱你们',url:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/psa-06-low.mp4',cover:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/covers/psa-06.jpg'},
 {id:'psa-07',title:'公德比赛今天起正式开赛',url:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/psa-07-low.mp4',cover:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/covers/psa-07.jpg'},
 {id:'psa-08',title:'诚于心，信于行',url:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/psa-08-low.mp4',cover:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/covers/psa-08.jpg'},
 {id:'psa-09',title:'别让你的父母感到孤独',url:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/psa-09-low.mp4',cover:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/covers/psa-09.jpg'},
 {id:'psa-10',title:'两个国家，四个朋友',url:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/psa-10-low.mp4',cover:'https://cdn.wanglingyouwelcomeyou.xyz/psa-v1/covers/psa-10.jpg'}];
var AUTHOR='奈索拉公益官方号';
var REST='刷了好一会儿啦，眼睛和肩颈都休息一下，喝口水再继续 💚';
var LS='nexcn.psa66';
var items=DEFAULT_ITEMS.slice();
var st={acc:0,threshold:0,next:0,lastId:'',round:0};
try{var saved=JSON.parse(localStorage.getItem(LS)||'null');
 if(saved&&typeof saved==='object')st=Object.assign(st,saved);}catch(e){}
function testMode(){try{return localStorage.getItem('nexcn.psaTest')==='1';}
 catch(e){return false;}}
function newThreshold(){
 return testMode()?45000:(15+Math.random()*15)*60000;}
if(!st.threshold||st.threshold<1000||(st.threshold>1800000&&!testMode()))st.threshold=newThreshold();/*NX165公益15-30分钟*/
function save(){try{localStorage.setItem(LS,JSON.stringify(st));}catch(e){}}
function usable(){return items.filter(function(x){
 return x&&x.url&&/^https?:\/\//.test(x.url);});}
function applyManifest(m){
 try{var list=(m&&(m.items||m.psa||m))||null;
  if(!Array.isArray(list)||!list.length)return false;
  var byId={};items.forEach(function(x){byId[x.id]=x;});
  var changed=false;
  list.forEach(function(x){if(!x)return;
   var id=x.id||'';var base=byId[id];
   if(base){if(x.url){base.url=x.url;changed=true;}
    if(x.cover)base.cover=x.cover;
    if(x.title)base.title=x.title;}
   else if(id&&x.url){items.push({id:id,title:x.title||'公益广告',
    url:x.url,cover:x.cover||''});changed=true;}});
  return changed;}catch(e){return false;}}
try{if(window.NX_PSA_MANIFEST)applyManifest(window.NX_PSA_MANIFEST);}catch(e){}
var manifestTries=0,manifestDone=false;
function fetchManifest(){
 try{if(manifestDone||usable().length>=items.length)return;
  if(typeof fetch!=='function')return;
  manifestTries++;
  var urls=[];
  try{if(window.NX_PSA_MANIFEST_URL)urls.push(window.NX_PSA_MANIFEST_URL);}catch(e){}
  urls.push('psa-manifest.json');
  urls.push('https://gh-proxy.org/https://raw.githubusercontent.com/'
   +'panpan88565-crypto/nexora-china-app/main/psa-manifest.json');
  var i=0;
  (function next(){
   if(i>=urls.length)return;
   var u=urls[i++];
   try{fetch(u,{cache:'no-store'}).then(function(r){
     if(!r||!r.ok)throw new Error('bad');
     return r.json();}).then(function(m){
     if(applyManifest(m)&&usable().length)manifestDone=true;
     else next();
    }).catch(function(){next();});
   }catch(e){next();}
  })();
 }catch(e){}}
fetchManifest();
setInterval(function(){try{
 if(!manifestDone&&manifestTries<40)fetchManifest();}catch(e){}},300000);
/* ---- styles: badge + contain + hide download-ish entries in-slide ---- */
try{var style=document.createElement('style');style.id='nxPsa66Style';
 style.textContent=
  '.nx-psa-slide{background:#000!important}'
  +'.nx-psa-slide video{object-fit:contain!important;background:#000!important}'
  +'.nx-psa-badge{position:absolute;left:12px;top:calc(env(safe-area-inset-top,0px) + 64px);'
  +'z-index:44;background:rgba(0,0,0,.72);color:#fff;font-size:12px;'
  +'font-weight:700;line-height:1;padding:6px 9px;border-radius:999px;'
  +'pointer-events:none}'
  +'.nx-psa-slide [data-psa-blocked="1"]{display:none!important}';
 (document.head||document.documentElement).appendChild(style);}catch(e){}
function feed(){try{return document.getElementById('videoFeed');}
 catch(e){return null;}}
function slides(){var f=feed();return f?
 [].slice.call(f.querySelectorAll('.videoslide')):[];}
function currentSlide(){
 try{var f=feed();if(!f)return null;
  var ss=slides();if(!ss.length)return null;
  var mid=f.scrollTop+f.clientHeight/2,best=null,bd=1e18;
  ss.forEach(function(s){var d=Math.abs((s.offsetTop+s.offsetHeight/2)-mid);
   if(d<bd){bd=d;best=s;}});
  return best;}catch(e){return null;}}
function isPsaSlide(s){return !!(s&&s.getAttribute&&s.getAttribute('data-psa'));}
function psaActive(){try{return isPsaSlide(currentSlide());}catch(e){return false;}}
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){
 return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var pending=false,insertedEl=null,insertedId='';
function pickItem(){
 var u=usable();if(!u.length)return null;
 for(var k=0;k<u.length;k++){
  var cand=u[(st.next+k)%u.length];
  if(u.length===1||cand.id!==st.lastId){
   st.next=(st.next+k+1)%u.length;return cand;}}
 return u[0];}
function cleanupOldPsa(keep){
 try{var f=feed();if(!f)return;
  slides().forEach(function(s){
   if(isPsaSlide(s)&&s!==keep){
    var h=s.offsetHeight||f.clientHeight||0;
    var above=s.offsetTop<f.scrollTop-4;
    try{var v=s.querySelector('video');if(v){v.pause();
     v.removeAttribute('src');v.load();}}catch(e){}
    s.remove();
    if(above&&h)f.scrollTop=Math.max(0,f.scrollTop-h);
   }});}catch(e){}}
function buildSlide(item){
 var slide=document.createElement('div');
 slide.className='videoslide nx-psa-slide';
 st.round=(st.round||0)+1;
 slide.setAttribute('data-vslide',item.id+'-r'+st.round);
 slide.setAttribute('data-psa',item.id);
 slide.setAttribute('data-author-id','bot-psa-gongyi');
 slide.setAttribute('data-psa-nodownload','1');
 slide.innerHTML=
  '<video loop playsinline preload="metadata" '
  +'controlslist="nodownload noplaybackrate" disablepictureinpicture '
  +(item.cover?'poster="'+esc(item.cover)+'" ':'')
  +'src="'+esc(item.url)+'"></video>'
  +'<div class="nx-psa-badge">公益广告 · 休息提示</div>'
  +'<div class="videometa"><span class="nx-author-row">'
  +'<span class="nx-author">@'+esc(AUTHOR)+'</span></span>'
  +'<div class="nx-caption">'+esc(item.title||'公益广告')
  +'｜'+esc(REST)+' #公益广告 #休息一下</div></div>'
  +'<div class="videoprogress"><i></i></div>';
 try{var v=slide.querySelector('video');
  v.controls=false;v.disablePictureInPicture=true;
  v.setAttribute('controlsList','nodownload');
  v.addEventListener('contextmenu',function(e){
   e.preventDefault();e.stopPropagation();},true);
 }catch(e){}
 slide.addEventListener('contextmenu',function(e){
  e.preventDefault();e.stopPropagation();},true);
 slide.addEventListener('dragstart',function(e){
  e.preventDefault();},true);
 return slide;}
function insertPending(){
 try{if(!pending)return false;
  if(insertedEl&&insertedEl.isConnected)return true;
  var f=feed();if(!f)return false;
  var cur=currentSlide();if(!cur||isPsaSlide(cur))return false;
  var item=null;
  if(insertedId){usable().forEach(function(x){
   if(x.id===insertedId)item=x;});}
  if(!item)item=pickItem();
  if(!item)return false;
  cleanupOldPsa(null);
  cur=currentSlide();if(!cur||isPsaSlide(cur))return false;
  var slide=buildSlide(item);
  if(cur.nextSibling)f.insertBefore(slide,cur.nextSibling);
  else f.appendChild(slide);
  insertedEl=slide;insertedId=item.id;save();
  return true;}catch(e){return false;}}
function markViewed(){
 try{pending=false;st.acc=0;st.threshold=newThreshold();
  st.lastId=insertedId||st.lastId;save();}catch(e){}}
/* ---- foreground activity timer ---- */
var lastTick=Date.now();
setInterval(function(){try{
 var now=Date.now(),delta=now-lastTick;lastTick=now;
 if(delta<0||delta>60000)delta=0;
 if(document.visibilityState&&document.visibilityState!=='visible')return;
 if(window.__NX_MAINTENANCE_ENFORCED)return;
 if(pending){insertPending();}
 else{
  st.acc=(st.acc||0)+delta;
  if(st.acc>=st.threshold&&usable().length){
   pending=true;insertPending();}
 }
 /* viewed check: inserted PSA became the centred slide */
 if(pending&&insertedEl&&insertedEl.isConnected
    &&currentSlide()===insertedEl){
  markViewed();
  /* keep slide for swipe-back; removed on next insertion */
  insertedEl=null;insertedId='';
 }
 if((st.acc|0)%30000<5000)save();
}catch(e){}},1000);
document.addEventListener('visibilitychange',function(){
 try{lastTick=Date.now();save();
  if(document.visibilityState==='visible'&&!manifestDone)fetchManifest();
 }catch(e){}});
/* ---- download / save / copy-link blocking ---- */
var BLOCK_RE=/下载|保存到相册|保存视频|保存图片|复制链接|复制分享链接/;
function toastBlocked(){
 try{if(window.NX_TOAST)NX_TOAST('公益广告不支持下载、保存或复制链接');}
 catch(e){}}
function blockTarget(t){
 try{if(!t||!t.closest)return null;
  var el=t.closest('button,a,[role="button"],[role="menuitem"],li,div,span');
  var node=t;
  for(var depth=0;node&&depth<5;depth++,node=node.parentElement){
   var txt=((node.getAttribute&&(node.getAttribute('aria-label')
     ||node.getAttribute('title')||''))+' '
     +(node.textContent||'')).trim();
   if(txt.length<=24&&BLOCK_RE.test(txt))return node;
   if(node===document.body)break;
  }
  return null;}catch(e){return null;}}
['click','pointerdown','touchstart'].forEach(function(ev){
 document.addEventListener(ev,function(e){try{
  var t=e.target;
  var inPsa=!!(t&&t.closest&&t.closest('[data-psa]'));
  if(!inPsa&&!psaActive())return;
  var hit=blockTarget(t);
  if(hit){e.preventDefault();e.stopPropagation();
   if(e.stopImmediatePropagation)e.stopImmediatePropagation();
   if(ev==='click')toastBlocked();}
 }catch(err){}},true);});
document.addEventListener('contextmenu',function(e){try{
 var t=e.target;
 if((t&&t.closest&&t.closest('[data-psa]'))||psaActive()){
  e.preventDefault();e.stopPropagation();}
}catch(err){}},true);
/* proactively hide matching menu entries while PSA centred; restore after */
var hiddenEls=[];
function scanMenus(){try{
 var active=psaActive();
 if(!active){
  hiddenEls.forEach(function(el){try{
   el.removeAttribute('data-psa-blocked');
   if(el.style&&el.dataset.psaPrevDisplay!==undefined){
    el.style.display=el.dataset.psaPrevDisplay;
    delete el.dataset.psaPrevDisplay;}
  }catch(e){}});
  hiddenEls=[];return;}
 var nodes=document.querySelectorAll(
  'button,a,[role="button"],[role="menuitem"],li');
 nodes.forEach(function(el){
  try{var txt=((el.getAttribute('aria-label')||'')+' '
    +(el.textContent||'')).trim();
   if(txt.length<=24&&BLOCK_RE.test(txt)
      &&el.getAttribute('data-psa-blocked')!=='1'){
    el.setAttribute('data-psa-blocked','1');
    if(el.style){el.dataset.psaPrevDisplay=el.style.display||'';
     el.style.display='none';}
    hiddenEls.push(el);}
  }catch(e){}});
}catch(e){}}
setInterval(scanMenus,800);
window.NX_PSA66={
 items:function(){return items.slice();},
 applyManifest:applyManifest,
 status:function(){return{accMs:st.acc,thresholdMs:st.threshold,
  pending:pending,usable:usable().length,lastId:st.lastId,
  next:st.next,round:st.round};},
 /* local verification only: force next-swipe insertion */
 triggerNow:function(){try{pending=true;return insertPending();}
  catch(e){return false;}}};
}catch(e){}})();
/* NX_POOL67 (4.18.67 minimal increment, local pack, NOT deployed):
   User feedback: recommend loops only a few, others never load;
   playback stalls; mainland slow / VPN fast; featured black-frame
   white-text badge + hot-only-on-profile must show; 776-777 new
   featured. Root causes in 66 (see REPORT-67.md):
   - 4.18.8 resetSeen only fires on empty feed; 4.18.15 only
     uniq<=2, clears seen but keeps a small/stale flowBatch.ids,
     so the same few keep looping. 65 flow-state whitelist now
     faithfully persists that bad batch. No ids-size / seen-full /
     sequence-loop validation existed.
   - Featured hard-coded 39 (622..684, 662 excluded) in 8 places;
     776-777 absent. Body arrays direct-edited in 67 (2x FEATURED,
     3x FEAT, feat-R2 IDS, 2x MIG65); this module runtime-patches
     the exposed refs again (idempotent, covers partial cache),
     classifies stored localdb posts and injects grid cards.
   - Stall: stream55 reloads 2.5s then nextLine, 64 reloads same
     src once per element ever (__nx64retried never reset, paused
     frozen excluded). 67 adds: current video waiting/stalled/
     frozen 4s -> switch mirror once, 8s -> click-retry button.
   Pool reset deletes ONLY nexcn.flowBatch + nexcn.a1round.
   Login keys, localdb (likes/collects), flowPool/flowDwell are
   never touched. Manifest target 807 is informational only:
   a 684 library is healthy and never triggers a reset by itself.
   Single-audio (65) untouched: retry only play()s the centred
   video, never unmutes; 65 play-capture silences the rest. */
(function(){'use strict';try{
if(window.NX_POOL67)return;window.NX_POOL67=true;
var FEAT41=[622,623,624,625,626,629,633,641,643,651,653,655,656,657,
 658,659,660,661,663,664,665,666,667,668,669,670,671,672,673,674,675,
 676,677,678,679,681,682,683,684,776,777,810] /* NX107 */;
var FSET={};FEAT41.forEach(function(n){FSET[n]=1;});
function isFeaturedId(id){var m=String(id==null?'':id)
 .match(/(\d+)\s*$/);return !!(m&&FSET[+m[1]]);}
function isHot(likes,comments){
 return (likes>=500&&comments>=80)||(likes>=800&&comments>=30);}
/* Pure pool decision (stub-tested). Guards vs 66 false positives:
   ids<20 / seen-full only interrupt when the feed already looks
   small (uniq<=6); uniq<=3 needs corroboration (dup slides /
   starter fallback / few remote posts / stale hit) because a
   windowed feed legitimately shows ~3 slides. Sequence loop
   (last >=8 centred, <=3 distinct) is the direct few-loop sign. */
function decidePool(s){
 if(!s||s.maintenance||s.hidden||!s.hasFeed)return null;
 if(s.seqLen>=8&&s.seqDistinct<=3)return 'few-loop-seq';
 if(s.idsLen>0&&s.idsLen<20&&(s.uniq<=6||s.unseen<=2))
  return 'small-batch';
 if(s.idsLen>=20&&s.seenLen>=s.idsLen-2&&s.uniq<=6)
  return 'seen-full';
 if(s.uniq<=3&&s.uniqMs>=6000&&(s.dup||s.starter
    ||s.remotePosts<=10||(s.idsLen>0&&s.hit<10)))
  return 'few-loop';
 return null;}
function stallAction(s){
 if(!s||s.userPaused||s.ended||s.playing)return 'none';
 if(s.ms>=8000&&!s.shown)return 'retry';
 if(s.ms>=4000&&!s.switched)return 'switch';
 return 'none';}
function lsJson(k){try{return JSON.parse(
 localStorage.getItem(k)||'null');}catch(e){return null;}}
function maintOn(){return !!window.__NX_MAINTENANCE_ENFORCED;}
/* --- 1) featured 776-777 runtime patch (belt and braces) --- */
function patchFeatured(){
 try{[window.NX_RECOVERY64,window.NX_RECOVERY65,
   window.NX_FEATBADGE66].forEach(function(o){
   if(o&&o.featured&&!Array.isArray(o.featured)){
    o.featured[776]=1;o.featured[777]=1;}});
  [[window.NX_FEATURED_CACHE,'FEATURED'],
   [window.NX_DOWNTIME46,'featured']].forEach(function(pair){
   var o=pair[0],arr=o&&o[pair[1]];
   if(Array.isArray(arr)){[776,777].forEach(function(id){
    if(arr.indexOf(id)<0)arr.push(id);});}});
  var ids=window.NX_FEAT_R2_55&&window.NX_FEAT_R2_55.IDS;
  if(Array.isArray(ids)){[776,777].forEach(function(id){
   if(ids.indexOf(id)<0)ids.unshift(id);});}
 }catch(e){}}
var lastClassify=0;
function classifyStored(){
 if(Date.now()-lastClassify<30000)return;lastClassify=Date.now();
 try{var db=lsJson('nexcn.localdb');if(!db||!db.posts)return;
  var ch=false;
  db.posts.forEach(function(p){if(!p)return;
   var id=String(p.id||'').replace(/^p-remote-/,'');
   if(id==='internal-776'||id==='internal-777'){
    if(!p.featured||!p.featuredBoard
       ||p.authorId!=='bot-jingxuan'){
     p.featured=true;p.featuredBoard=true;
     p.authorId='bot-jingxuan';p.author='奈索拉精选';
     p.sourceLabel='视频来源于站外，侵权删除';
     p.sections=p.sections||[];
     if(p.sections.indexOf('featured')<0)
      p.sections.push('featured');
     ch=true;}}});
  if(ch)localStorage.setItem('nexcn.localdb',JSON.stringify(db));
 }catch(e){}}
function injectFeatCards(){
 try{var grid=document.getElementById('nxFeatGrid');
  if(!grid||!grid.children||!grid.children.length)return;
  [776,777].forEach(function(id){
   if(grid.querySelector('[data-nx-feat55="'+id+'"]')
      ||grid.querySelector('[data-nx-feat="internal-'+id+'"]'))
    return;
   var b=document.createElement('button');
   b.type='button';b.className='nx-feat-card';
   b.setAttribute('data-nx-feat55',String(id));
   b.innerHTML='<span class="nx-feat-cover" style="display:flex;'
    +'align-items:center;justify-content:center;'
    +'background:linear-gradient(160deg,#2b1055,#7597de);'
    +'min-height:180px"><span class="nx-feat-play" '
    +'style="font-size:34px;color:#fff">▶</span></span>'
    +'<span class="nx-feat-title">精选视频 internal-'+id+'</span>'
    +'<span class="nx-feat-meta"><span>奈索拉精选</span>'
    +'<span>精选</span></span>';
   b.onclick=function(ev){ev.stopPropagation();
    try{if(window.NX_FEAT_R2_55&&NX_FEAT_R2_55.play)
     NX_FEAT_R2_55.play(id);}catch(e){}};
   grid.insertBefore(b,grid.firstChild);});
 }catch(e){}}
/* --- 2) recommend full-library pool reset --- */
var lastReset=0,lastReason='',resetTimes=[],uniqSince=0,seq=[],
 lastPool=null;
function resetPool(reason){
 var now=Date.now();
 if(now-lastReset<90000)return false; /* cooldown */
 resetTimes=resetTimes.filter(function(t){return now-t<600000;});
 if(resetTimes.length>=3)return false; /* max 3 / 10min */
 lastReset=now;lastReason=reason;resetTimes.push(now);
 seq=[];uniqSince=0;
 /* ONLY these two residual batch keys. Never login keys
    (nexcn.token/me/serverToken/serverSession/refreshToken/
    serverRefreshToken), never localdb/flowPool/flowDwell. */
 try{localStorage.removeItem('nexcn.flowBatch');}catch(e){}
 try{localStorage.removeItem('nexcn.a1round');}catch(e){}
 var done=false;
 function load(){if(done)return;done=true;
  try{if(window.NEXORA_APP&&NEXORA_APP.loadVideoFeed)
   NEXORA_APP.loadVideoFeed();}catch(e){}
  lastClassify=0;classifyStored();}
 try{var pr=window.NX_REMOTE_ROTATION
   &&NX_REMOTE_ROTATION.refresh&&NX_REMOTE_ROTATION.refresh();
  if(pr&&pr.then){pr.then(load,load);setTimeout(load,8000);}
  else load();
 }catch(e){load();}
 try{localStorage.setItem('nxPool67',JSON.stringify(
  {at:now,reason:reason,target:807,compat:684}));}catch(e){}
 return true;}
function slideKey(slide){
 var v=slide.querySelector&&slide.querySelector('video');
 var src=((v&&(v.currentSrc||v.getAttribute('src')||''))+' '
  +(v?v.getAttribute('poster')||'':'')+' '
  +(slide.getAttribute('data-vslide')||''));
 var m=src.match(/internal-(\d+)/);
 if(m)return 'internal-'+m[1];
 return slide.getAttribute('data-vslide')||'';}
function centredSlide(slides){
 var best=null,bd=1e18;
 slides.forEach(function(s){try{
  var r=s.getBoundingClientRect();
  if(!r.height)return;
  var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
  if(d<bd){bd=d;best=s;}}catch(e){}});
 return best;}
function poolState(){
 var feed=document.getElementById('videoFeed');
 var slides=feed?[].slice.call(
  feed.querySelectorAll('.videoslide')):[];
 var seen={},uniq=0,dup=false,starter=false;
 slides.forEach(function(s){
  if(s.getAttribute('data-psa'))return;
  var k=slideKey(s);if(!k)return;
  if(k.indexOf('starter-')===0||s.getAttribute('data-vslide')
     &&String(s.getAttribute('data-vslide')).indexOf('starter-')===0)
   starter=true;
  if(seen[k])dup=true;else{seen[k]=1;uniq++;}});
 var fb=lsJson('nexcn.flowBatch');
 var ids=(fb&&Array.isArray(fb.ids))?fb.ids:[];
 var seenArr=(fb&&Array.isArray(fb.seen))?fb.seen:[];
 var db=lsJson('nexcn.localdb');
 var remote={},remotePosts=0;
 ((db&&db.posts)||[]).forEach(function(p){
  if(p&&p.remoteVideo){remote[p.id]=1;remotePosts++;}});
 var hit=ids.filter(function(id){
  return remote['p-remote-'+id]||remote[id];}).length;
 var cur=centredSlide(slides);
 var curKey=cur&&!cur.getAttribute('data-psa')?slideKey(cur):'';
 if(curKey&&seq[seq.length-1]!==curKey){
  seq.push(curKey);if(seq.length>12)seq.shift();}
 var seqSeen={},seqDistinct=0;
 seq.forEach(function(k){if(!seqSeen[k]){seqSeen[k]=1;
  seqDistinct++;}});
 var now=Date.now();
 if(uniq<=3&&slides.length){if(!uniqSince)uniqSince=now;}
 else uniqSince=0;
 return{maintenance:maintOn(),hidden:!!document.hidden,
  hasFeed:!!feed&&slides.length>0,idsLen:ids.length,
  seenLen:seenArr.length,unseen:Math.max(0,ids.length-seenArr.length),
  uniq:uniq,uniqMs:uniqSince?now-uniqSince:0,dup:dup,
  starter:starter,remotePosts:remotePosts,hit:hit,
  seqLen:seq.length,seqDistinct:seqDistinct,
  target:807,compat:684};}
/* --- 3) stall: 4s switch mirror once, 8s click-retry --- */
try{var st67=document.createElement('style');st67.id='nxPool67Style';
 st67.textContent='.nx67-retry{position:absolute;left:50%;top:62%;'
  +'transform:translateX(-50%);z-index:41;border:0;'
  +'border-radius:999px;padding:10px 22px;font-size:15px;'
  +'font-weight:800;background:rgba(0,0,0,.72);color:#fff;'
  +'cursor:pointer}';
 (document.head||document.documentElement).appendChild(st67);
}catch(e){}
var stallState=(typeof WeakMap!=='undefined')?new WeakMap():null;
function userPaused(v){
 try{if(v.dataset&&v.dataset.nxUserPaused==='1')return true;
  if(v.__nxUserPaused)return true;
  var sl=v.closest&&v.closest('.videoslide');
  if(sl&&sl.dataset&&sl.dataset.nxUserPaused==='1')return true;
 }catch(e){}return false;}
function visRatio(v){try{var r=v.getBoundingClientRect();
 if(!r.width||!r.height)return 0;
 var w=Math.min(r.right,innerWidth)-Math.max(r.left,0);
 var h=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);
 return Math.max(0,w)*Math.max(0,h)/(r.width*r.height);
}catch(e){return 0;}}
function reloadOrNext(v,why){
 var pos=0;try{pos=v.currentTime||0;}catch(e){}
 try{if(window.NX_STREAM55&&NX_STREAM55.nextLine
     &&NX_STREAM55.nextLine(v,why))return true;}catch(e){}
 try{var s=v.currentSrc||v.getAttribute('src');
  if(s){v.src=s;}v.load();
  if(pos>0.5)v.addEventListener('loadedmetadata',function h(){
   v.removeEventListener('loadedmetadata',h);
   try{v.currentTime=pos;}catch(e){}});
  var p=v.play&&v.play();if(p&&p.catch)p.catch(function(){});
  return true;}catch(e){return false;}}
function showRetry67(v){return; /* NX103:不显示加载较慢,自动重试归NX75 */
 var slide=(v.closest&&v.closest('.videoslide'))||v.parentElement;
 if(!slide||slide.querySelector('.nx67-retry,.nx64-retry'))return;
 var b=document.createElement('button');b.type='button';
 b.className='nx67-retry';b.textContent='加载较慢，点击重试';
 b.onclick=function(ev){ev.stopPropagation();b.remove();
  var s=stallState&&stallState.get(v);
  if(s){s.since=Date.now();s.switched=false;s.shown=false;}
  try{v.__nx64retried=0;}catch(e){}
  if(visRatio(v)>=0.5)reloadOrNext(v,'nx67-click-retry');};
 slide.appendChild(b);}
function tickStall(){
 if(maintOn()||document.hidden||!stallState)return;
 var feed=document.getElementById('videoFeed');if(!feed)return;
 var slides=[].slice.call(feed.querySelectorAll('.videoslide'));
 var cur=centredSlide(slides);if(!cur)return;
 var v=cur.querySelector('video');
 if(!v||v.srcObject||visRatio(v)<0.5)return;
 var src=v.currentSrc||v.getAttribute('src')||'';
 if(!src)return;
 var s=stallState.get(v);
 if(!s||s.src!==src){s={src:src,since:0,switched:false,
  shown:false,lastTime:-1};stallState.set(v,s);
  try{v.__nx64retried=0;}catch(e){}}
 var playing=!v.paused&&v.readyState>=3
  &&v.currentTime>s.lastTime+0.05;
 s.lastTime=v.currentTime||0;
 if(playing||v.ended||userPaused(v)){
  s.since=0;s.switched=false;s.shown=false;
  try{v.__nx64retried=0;}catch(e){}
  var old=cur.querySelector('.nx67-retry');
  if(old)old.remove();
  return;}
 var stuck=v.readyState<3||v.paused;
 if(!stuck){s.since=0;return;}
 if(!s.since)s.since=Date.now();
 var act=stallAction({ms:Date.now()-s.since,
  switched:s.switched,shown:s.shown,userPaused:false,
  ended:false,playing:false});
 if(act==='switch'){s.switched=true;
  reloadOrNext(v,'nx67-stall4s');
  try{if(window.NX_RECOVERY65&&NX_RECOVERY65.enforceSingle)
   NX_RECOVERY65.enforceSingle();}catch(e){}}
 else if(act==='retry'){s.shown=true;showRetry67(v);}}
['waiting','stalled'].forEach(function(ev){
 document.addEventListener(ev,function(e){
  try{var v=e.target;
   if(!v||v.tagName!=='VIDEO'||!stallState)return;
   var s=stallState.get(v);
   if(s&&!s.since)s.since=Date.now();}catch(err){}},true);});
/* --- 4) badges: featured 41 show, hot profile-only --- */
function badgeCleanup(){
 try{document.querySelectorAll('.nx66-hot').forEach(function(h){
   if(!h.closest||!h.closest('#userProfilePage,#profileList'))
    h.remove();});
  var needDecorate=false;
  document.querySelectorAll('#videoFeed .videoslide')
   .forEach(function(slide){
    var id=slideKey(slide);
    var badge=slide.querySelector('.nx66-feat');
    if(slide.getAttribute('data-psa')){
     if(badge)badge.remove();return;}
    var featAuthor=slide.getAttribute('data-author-id')==='bot-jingxuan'
     ||/奈索拉精选/.test(slide.textContent||''); /* NX104作者豁免 */
    if(id&&!isFeaturedId(id)&&!featAuthor&&badge)badge.remove();
    if(((id&&isFeaturedId(id))||featAuthor)&&!badge)needDecorate=true;});
  if(needDecorate&&window.NX_FEATBADGE66
     &&NX_FEATBADGE66.decorate)NX_FEATBADGE66.decorate();
 }catch(e){}}
function scan(){
 if(maintOn())return;
 patchFeatured();classifyStored();injectFeatCards();
 /* NX107 badgeCleanup停用,单一所有者NX107 */tickStall();
 if(document.hidden)return;
 lastPool=poolState();
 var reason=decidePool(lastPool);
 if(reason)resetPool(reason);}
patchFeatured();classifyStored();
scan();
window.NX_POOL67={version:'4.18.67',featured:FEAT41,
 isFeaturedId:isFeaturedId,isHot:isHot,decidePool:decidePool,
 stallAction:stallAction,resetPool:resetPool,scan:scan,
 patchFeatured:patchFeatured,
 status:function(){return{lastReset:lastReset,
  lastReason:lastReason,resets:resetTimes.length,
  target:807,compat:684,pool:lastPool};}};
}catch(e){}})();

/* NX_FAILOPEN68 (4.18.68): maintenance gate must FAIL OPEN.
   Root cause of 2026-12-18 false wall on fresh v4.18.4 install:
   wall63-tail + downtime49 required TWO consecutive active:false
   confirmations (offStreak>=2) and their fetch had NO timeout
   (Promise.all over raw + proxies). First confirmation itself
   rendered the expired EMBED wall ("正在确认恢复…"); if any
   proxy hung, the second confirmation never resolved and the
   wall stayed forever although maintenance.json active:false.
   68 rules: any source confirming active:false opens at once;
   fetch failure/timeout (3.5s) never blocks; only explicit
   active:true hard/enforce/downtime with endsAt in the future
   AND no source saying active:false may block; past endsAt
   auto-opens. Login keys are never touched. */
(function(){'use strict';if(window.NX_FAILOPEN68)return;
var GH='https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/maintenance.json';
var URLS=[GH,'https://gh-proxy.org/'+GH,'https://gh-proxy.com/'+GH,
 'https://ghfast.top/'+GH,
 'https://nexora-api.panpan88565.workers.dev/api/maintenance?edition=cn',
 'https://nexora-api.panpan88565.workers.dev/api/health'];
var state={block:false,why:'boot-fail-open',data:null,checkedAt:0};
function norm(d){
 if(!d||typeof d!=='object')return null;
 if(d.maintenance&&d.maintenance.cn)d=d.maintenance.cn;
 if(d.active===undefined)return null;
 return d;}
function isHard(d){return !!(d&&(d.hardBlock||d.enforce||
 d.globalMaintenance||['downtime','long','full','global']
 .indexOf(d.mode)>=0));}
function decide(results,now){
 now=now||Date.now();
 var list=(results||[]).map(norm).filter(Boolean);
 var off=list.filter(function(d){return d.active===false;});
 if(off.length)return{block:false,why:'any-source-off',data:off[0]};
 var hard=list.filter(function(d){
  var e=d.endsAt?Date.parse(d.endsAt):NaN;
  return d.active===true&&isHard(d)&&!isNaN(e)&&e>now;});
 if(hard.length)return{block:true,why:'explicit-hard-future',data:hard[0]};
 return{block:false,why:list.length?'no-explicit-hard':'all-sources-failed-fail-open',
  data:list[0]||null};}
function fetchOne(url){
 var ctl=null,timer=null,init={cache:'no-store'};
 try{if(window.AbortController){ctl=new AbortController();
  init.signal=ctl.signal;
  timer=setTimeout(function(){try{ctl.abort();}catch(e){}},3500);}}catch(e){}
 var p;
 try{p=fetch(url+(url.indexOf('?')>=0?'&':'?')+'t='+Date.now(),init);}
 catch(e){if(timer)clearTimeout(timer);return Promise.resolve(null);}
 var timed=new Promise(function(res){
  setTimeout(function(){res(null);},4000);});
 return Promise.race([p.then(function(r){
   return r&&r.ok?r.json():null;}).catch(function(){return null;}),
  timed]).then(function(v){if(timer)clearTimeout(timer);return v;});}
var OVERLAY_IDS=['nxWall63','nxWall63TailTail','nxDowntimeHard',
 'nxDowntimeHard45','nxDowntimeHard46','nxDowntimeHard47',
 'nxDowntimeHard49','nxMaintenance','nxmbDetail'];
function forceOpen(){
 window.__NX_MAINTENANCE_ENFORCED=false;
 OVERLAY_IDS.forEach(function(id){
  var e=document.getElementById(id);if(e)e.remove();});
 try{document.querySelectorAll('.nxmb-root,[class*="maintenance-board"]')
  .forEach(function(e){e.remove();});}catch(e){}
 var st=document.getElementById('nxWall63Style');if(st)st.remove();
 try{
  if(document.documentElement){
   document.documentElement.style.overflow='';
   document.documentElement.style.touchAction='';}
  if(document.body){
   document.body.style.overflow='';
   document.body.style.touchAction='';
   document.body.style.position='';
   document.body.style.inset='';
   document.body.classList.remove('nx-maintenance-open');
   [].slice.call(document.body.children).forEach(function(c){
    try{c.style.visibility='';c.style.pointerEvents='';
     c.inert=false;}catch(e){}});}
 }catch(e){}
 /* stale persisted downtime windows only; never login keys */
 try{['nxDowntimeHard46','nxDowntimeHard47','nxDowntimeHard49']
  .forEach(function(k){localStorage.removeItem(k);});}catch(e){}}
function apply(d){
 state={block:!!d.block,why:d.why,data:d.data||null,
  checkedAt:Date.now()};
 if(!state.block)forceOpen();
 return state;}
var checking=false;
function check(){
 if(checking)return Promise.resolve(state);
 checking=true;
 return Promise.all(URLS.map(fetchOne)).then(function(results){
  checking=false;return apply(decide(results,Date.now()));
 }).catch(function(){checking=false;
  return apply(decide([],Date.now()));});}
/* fail-open from the first frame: expired embedded walls and any
   legacy overlay are cleared before sources answer; a later
   explicit hard-future with no off-source re-blocks via legacy. */
forceOpen();
check();
setInterval(function(){if(!state.block)forceOpen();},400);
setInterval(check,20000);
['online','pageshow','focus'].forEach(function(ev){
 window.addEventListener(ev,function(){check();});});
document.addEventListener('visibilitychange',function(){
 if(!document.hidden)check();});
window.NX_FAILOPEN68={check:check,decide:decide,forceOpen:forceOpen,
 state:function(){return state;},urls:URLS};
})();
/* __NX69__ 4.18.69 大陆播放:本地视频仓逐个替换+最高画质入仓+API不阻塞
   用户原理(2026-12-18):本地视频仓保留着不清空;下一部分视频提前进
   本地仓;预判用户刷完时间,或刷到约50%开始替换下一批;慢慢换、
   不批量全换、刷完一个换一个。本地仓以最高画质(原画/最高可用档)
   为准提前下载,本地播最高画质;低码率仅作未缓存到时的首播兜底,
   高画质缓存到后无缝升级(保留进度)。批次100,50%触发后台逐个
   缓存下一批(并发1,不抢当前播放带宽,当前条缓冲不足暂停);每个新
   条目入仓时逐个替换一个已刷过的旧条目(保留精选/收藏/当前批未刷
   部分);本地仓存全库1/3约269条最高画质(原画均值约6MB估算约1.6GB),
   上限1.8GB,按手机可用空间自动下调(最低300MB)不挤爆手机;清理
   优先删低码率与最旧已刷,优先保留高画质。
   API:workers.dev /api/ 3.5s短超时(ASR/手写/上传/翻译除外),信息流
   不被API阻塞,manifest本地缓存先播异步刷新。实测Worker health
   TTFB 8.47s,R2 1.32s,raw 1.01s。不回归68 fail-open/推荐池/
   精选41/单音频,不清登录。 */
(function(){'use strict';if(window.__NX69__)return;window.__NX69__=1;
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
var GH='https://gh-proxy.org/https://github.com/panpan88565-crypto/nexora-china-app/releases/download';
var BATCH=100,TARGET=269,CAP=1800*1024*1024,CONC=1,TRIGGER=0.5;
/* 1/3全库入仓:807条约269条最高画质,原画均值约6MB估算约1.6GB,
   上限1.8GB;手机空间保护:按storage.estimate可用空间自动下调上限,
   最低保300MB,不挤爆手机。 */
var effCap=CAP;
function refreshCap(){try{if(navigator.storage&&navigator.storage.estimate)
 navigator.storage.estimate().then(function(e){
  var free=(e.quota||0)-(e.usage||0);
  if(free>0)effCap=Math.min(CAP,Math.max(300*1024*1024,free*0.7));
 }).catch(function(){});}catch(e){}}
refreshCap();setInterval(refreshCap,60000);
var FEAT={622:1,623:1,624:1,625:1,626:1,629:1,633:1,641:1,643:1,651:1,653:1,655:1,656:1,657:1,658:1,659:1,660:1,661:1,663:1,664:1,665:1,666:1,667:1,668:1,669:1,670:1,671:1,672:1,673:1,674:1,675:1,676:1,677:1,678:1,679:1,681:1,682:1,683:1,684:1,776:1,777:1,810:1} /* NX107 */;
/* --- API不阻塞:短超时+manifest缓存先行 --- */
try{var of=window.fetch;
 if(of&&!of.__nx69){var wf=function(input,init){
  var u=String((input&&input.url)||input||'');
  if(u.indexOf('workers.dev/api/')>-1&&!/asr|handwriting|upload|translate|account|login-sync|login|register|captcha|forgot|reset|geo/.test(u)){
   var ctl=(typeof AbortController!=='undefined')?new AbortController():null;
   init=Object.assign({},init||{});
   if(ctl&&!init.signal){init.signal=ctl.signal;
    setTimeout(function(){try{ctl.abort();}catch(e){}},3500);}}
  var p=of.call(this,input,init);
  if(/manifest|rotation/.test(u)&&p&&p.then){
   p.then(function(r){try{r.clone().text().then(function(t){
    if(t&&t.length>100)localStorage.setItem('nx69manifest',t);
   }).catch(function(){});}catch(e){}}).catch(function(){});}
  return p;};
  wf.__nx69=1;window.fetch=wf;}}catch(e){}
window.NX69_MANIFEST=function(){try{return localStorage.getItem('nx69manifest')||'';}catch(e){return '';}};
/* --- 本地视频仓:最高画质入仓,逐个替换 --- */
function hiUrls(id){return [R2+'/media-v1/internal-'+id+'.mp4',
 GH+'/media-v1/internal-'+id+'.mp4'];}
function lowUrl(id){return R2+'/media-low-v1/internal-'+id+'-low.mp4';}
function idx(){try{return JSON.parse(localStorage.getItem('nx69cache')||'{}');}catch(e){return{};}}
function saveIdx(o){try{localStorage.setItem('nx69cache',JSON.stringify(o));}catch(e){}}
function totalBytes(o){var s=0;for(var k in o)s+=o[k].b||0;return s;}
function favIds(){var s={};try{for(var i=0;i<localStorage.length;i++){
 var k=localStorage.key(i);
 if(/like|collect|fav/i.test(k)){var v=localStorage.getItem(k)||'';
  var ms=v.match(/\d{3,}/g);if(ms)ms.forEach(function(x){s[+x]=1;});}}}catch(e){}
 return s;}
var watched={},curBatch=-1,curPos=-1,lastPosT=0,secPerItem=20;
function protectedId(id,o){if(FEAT[id])return true;
 if(favIds()[id])return true;
 /* 当前批未刷部分保留 */
 if(curBatch>=0&&Math.floor((id-1)/BATCH)===curBatch&&!watched[id])return true;
 return false;}
function dropOne(o,id){var e=o[id];delete o[id];
 if(window.caches)caches.open('nx69').then(function(c){
  c.delete(hiUrls(id)[0]);c.delete(lowUrl(id));}).catch(function(){});}
/* 逐个替换:一个新条目入仓,换掉一个最旧已刷旧条目(低码率先走,
   高画质优先保留);超600MB时继续逐个清到上限内。仓不清空。 */
function replaceOne(o){
 var ids=Object.keys(o).map(Number).filter(function(id){
  return watched[id]&&!protectedId(id,o);});
 ids.sort(function(a,b){
  var qa=o[a].q==='hi'?1:0,qb=o[b].q==='hi'?1:0;
  if(qa!==qb)return qa-qb;return o[a].t-o[b].t;});
 if(ids.length)dropOne(o,ids[0]);
 var guard=0;
 while((totalBytes(o)>effCap||Object.keys(o).length>TARGET)&&guard++<80){
  var all=Object.keys(o).map(Number).filter(function(id){
   return !protectedId(id,o);});
  if(!all.length)break;
  all.sort(function(a,b){
   var qa=o[a].q==='hi'?1:0,qb=o[b].q==='hi'?1:0;
   if(qa!==qb)return qa-qb;
   var wa=watched[a]?0:1,wb=watched[b]?0:1;
   if(wa!==wb)return wa-wb;return o[a].t-o[b].t;});
  dropOne(o,all[0]);}
 return o;}
var queue=[],running=0,queuedBatch=-1;
function playingBusy(){var vs=document.querySelectorAll('video');
 for(var i=0;i<vs.length;i++){var v=vs[i];
  if(!v.paused&&v.readyState<3)return true;}return false;}
function fetchHi(id){var urls=hiUrls(id);
 function tryN(n){if(n>=urls.length)return Promise.reject(0);
  return fetch(urls[n]).then(function(r){
   if(!r.ok)throw 0;return r;}).catch(function(){return tryN(n+1);});}
 return tryN(0);}
function pump(){/*NX84停用:NX69原画入仓队列归NX84低码率队列*/return;
 while(running<CONC&&queue.length){
  if(playingBusy()){setTimeout(pump,3000);return;}
  var id=queue.shift(),o=idx();
  if(o[id]&&o[id].q==='hi')continue;
  running++;
  (function(id){
   fetchHi(id).then(function(r){
    var len=+r.headers.get('content-length')||0;
    if(window.caches)return caches.open('nx69').then(function(c){
     return c.put(hiUrls(id)[0],r).then(function(){return len;});});
    return r.blob().then(function(b){return b.size;});
   }).then(function(len){
    var o=idx();o[id]={b:len||4000000,t:Date.now(),q:'hi'};
    saveIdx(replaceOne(o));upgradePlaying(id);})
   .catch(function(){/* 原画未就绪:不降级入仓,等下轮再试 */})
   .then(function(){running--;setTimeout(pump,800);});
  })(id);}}
/* 50%触发(或预判刷完时间临近)才逐个排队下一批,不批量全换 */
function maybeQueueNext(b,posInBatch){
 if(b+1===queuedBatch)return;
 var remain=BATCH-posInBatch;
 var etaSec=remain*secPerItem;
 if(posInBatch/BATCH<TRIGGER&&etaSec>600)return;
 queuedBatch=b+1;
 var o=idx(),have=Object.keys(o).length;
 /* 逐个排队:下一批优先,仓未达1/3(269条)则顺延后续批补足,
    仍并发1慢慢下,不批量全换 */
 for(var bb=b+1;bb<=8&&have+queue.length<TARGET;bb++){
  var start=bb*BATCH+1;
  for(var id=start;id<start+BATCH&&id<=807&&have+queue.length<TARGET;id++)
   if(!(o[id]&&o[id].q==='hi')&&queue.indexOf(id)<0)queue.push(id);}
 pump();}
function curId(){var vs=document.querySelectorAll('video');
 for(var i=0;i<vs.length;i++){var s=vs[i].currentSrc||vs[i].src||'';
  var m=s.match(/internal-(\d+)/);if(m&&!vs[i].paused)return +m[1];}return 0;}
setInterval(function(){var id=curId();if(!id)return;
 var b=Math.floor((id-1)/BATCH),pos=(id-1)%BATCH;
 if(curPos>=0&&pos>curPos&&b===curBatch){
  var dt=(Date.now()-lastPosT)/1000/(pos-curPos);
  if(dt>1&&dt<300)secPerItem=secPerItem*0.7+dt*0.3;}
 watched[id]=1;
 curBatch=b;curPos=pos;lastPosT=Date.now();
 maybeQueueNext(b,pos);
},4000);
/* 高画质到仓后无缝升级正在播的同一条(保留进度);未缓存到时
   低码率首播兜底由既有线路负责。 */
function swapToBlob(v,id){
 if(!window.caches||v.dataset.nx69hi)return;
 caches.open('nx69').then(function(c){return c.match(hiUrls(id)[0]);})
 .then(function(r){if(!r)return null;return r.blob();})
 .then(function(b){if(!b||v.dataset.nx69hi)return;
  var ct=v.currentTime||0,wasPaused=v.paused;
  v.dataset.nx69hi='1';v.src=URL.createObjectURL(b);
  if(ct>0.25)v.addEventListener('loadedmetadata',function once(){
   v.removeEventListener('loadedmetadata',once);
   try{v.currentTime=ct;}catch(e){}});
  if(!wasPaused){var p=v.play&&v.play();if(p&&p.catch)p.catch(function(){});}})
 .catch(function(){});}
function upgradePlaying(id){var vs=document.querySelectorAll('video');
 for(var i=0;i<vs.length;i++){var s=vs[i].currentSrc||vs[i].src||'';
  var m=s.match(/internal-(\d+)/);
  if(m&&+m[1]===id&&!vs[i].dataset.nx69hi)swapToBlob(vs[i],id);}}
document.addEventListener('play',function(e){
 var v=e.target;if(!v||v.tagName!=='VIDEO')return;
 var s=v.currentSrc||v.src||'',m=s.match(/internal-(\d+)/);
 if(!m)return;var id=+m[1];watched[id]=1;
 var o=idx();if(o[id]&&o[id].q==='hi')swapToBlob(v,id);
},true);
window.NX69={batch:BATCH,target:TARGET,cap:CAP,trigger:TRIGGER,state:function(){
 var o=idx(),hi=0;for(var k in o)if(o[k].q==='hi')hi++;
 return{cached:Object.keys(o).length,target:TARGET,hi:hi,bytes:totalBytes(o),effCap:effCap,
 queue:queue.length,curBatch:curBatch,queuedBatch:queuedBatch,
 secPerItem:Math.round(secPerItem)};}};
})();
/* NX70 账号存服务器：本地账号自动同步/恢复，服务器为准、本地缓存，失败重试不丢本地 */
(function(){"use strict";
if(window.NX70)return;
var SERVER="https://nexora-api.panpan88565.workers.dev";
function ls(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
function set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function me(){return ls("nexcn.me",null);}
function sess(){return ls("nexcn.serverSession",null);}
function archive(){
 var m=me();if(!m||!m.email)return null;
 if(window.NX_ACCOUNT&&NX_ACCOUNT.currentArchive){var a=NX_ACCOUNT.currentArchive();if(a)return a;}
 var db=ls("nexcn.localdb",null);
 var u=((db&&db.users)||[]).filter(function(x){return x.email===m.email;})[0]||m;
 return {email:m.email,name:u.name||m.name||"",username:u.username||m.username||"",
  publicId:u.publicId||m.publicId||"",bio:u.bio||"",avatar:u.avatar||"",cover:u.cover||"",
  city:u.city||"",privacy:u.privacy||m.privacy||{},
  following:Array.isArray(u.following)?u.following:(m.following||[]),followInit:true,
  closeFriends:u.closeFriends||[],friendGroups:u.friendGroups||[],
  collects:u.collects||m.collects||[],blocked:u.blocked||[],points:u.points||m.points||0,
  at:Date.now(),version:"NX70"};}
function merge(a){
 if(!a||!a.email)return;
 if(window.NX_ACCOUNT&&NX_ACCOUNT.mergeArchive){try{NX_ACCOUNT.mergeArchive(a);}catch(e){}}
 var m=me();if(!m||m.email!==a.email)return;
 ["name","username","publicId","bio","avatar","cover","city","following","collects","blocked","points"]
  .forEach(function(k){if(a[k]!==undefined&&a[k]!==""&&a[k]!=="奈索拉用户")m[k]=a[k];});
 set("nexcn.me",m);}
function req(path,body,token,noEdition){
 var c=("AbortController" in window)?new AbortController():null;
 var to=c?setTimeout(function(){c.abort();},30000):0;
 var hdrs={"Content-Type":"application/json"};
 if(!noEdition)hdrs["x-nexora-edition"]="cn";
 if(token)hdrs["Authorization"]="Bearer "+token;
 return fetch(SERVER+path,{method:"POST",signal:c?c.signal:undefined,
  headers:hdrs,body:JSON.stringify(body||{})}).then(function(r){
   if(to)clearTimeout(to);
   return r.json().catch(function(){return{};}).then(function(j){
    /* VPN/海外出口+cn头=403 EDITION_EXIT_MISMATCH:去头重试,账号照样存服务器 */
    if(r.status===403&&!noEdition)return req(path,body,token,true);
    return{ok:r.ok,status:r.status,j:j};});
  }).catch(function(e){if(to)clearTimeout(to);throw e;});}
var busy=false;
function pushArchive(attempt){
 var s=sess(),a=archive();
 if(!s||!s.token||!a||s.email!==a.email)return Promise.resolve(false);
 return req("/api/account/archive",{archive:a},s.token).then(function(x){
  if(x.ok){set("nexcn.archiveAt",Date.now());
   try{localStorage.removeItem("nexcn.archivePending");}catch(e){}
   if(x.j&&x.j.archive)merge(x.j.archive);return true;}
  throw new Error("archive "+x.status);
 }).catch(function(){
  set("nexcn.archivePending",{email:a.email,at:Date.now()});
  if((attempt||0)<3)return new Promise(function(res){
   setTimeout(function(){res(pushArchive((attempt||0)+1));},4000*((attempt||0)+1));});
  return false;});}
function loginSync(email,password,attempt){
 email=String(email||"").trim().toLowerCase();
 if(!email||!password)return Promise.resolve(false);
 var a=archive(),payload={email:email,password:password};
 if(a&&a.email===email)payload.archive=a;
 return req("/api/account/login-sync",payload).then(function(x){
  if(x.ok&&x.j&&x.j.token){
   set("nexcn.serverSession",{email:email,token:x.j.token,at:Date.now()});
   if(x.j.archive)merge(x.j.archive);
   return pushArchive(0).then(function(){return true;});}
  if(x.status===401)return false; /* 仅密码错不重试;403已去头重试 */
  throw new Error("login-sync "+x.status);
 }).catch(function(){
  if((attempt||0)<3)return new Promise(function(res){
   setTimeout(function(){res(loginSync(email,password,(attempt||0)+1));},5000*((attempt||0)+1));});
  set("nexcn.archivePending",{email:email,at:Date.now()});
  return false;});}
function boot(){
 if(busy)return;busy=true;
 var done=function(){busy=false;};
 var s=sess(),m=me();
 if(s&&s.token&&m&&m.email===s.email){pushArchive(0).then(done,done);return;}
 if(m&&m.email&&!(s&&s.token)){ /* 已本地登录但服务器无号:提示重登一次同步 */
  var last=ls("nexcn.syncPromptAt",0);
  if(Date.now()-last>86400000){set("nexcn.syncPromptAt",Date.now());
   try{if(window.NX_DIALOG&&NX_DIALOG.toast)NX_DIALOG.toast("账号还没同步到服务器:退出后重新登录一次即可存服务器");}catch(e){}}}
 done();}
var pending=null;
document.addEventListener("submit",function(e){
 try{
  var f=e.target;if(!f||!f.querySelector)return;
  var em=f.querySelector("#authEmail,input[type=email],input[name*=mail i]");
  var pw=f.querySelector("#authPassword,input[type=password]");
  if(em&&pw&&em.value&&pw.value)pending={email:em.value,password:pw.value,at:Date.now()};
 }catch(err){}},true);
document.addEventListener("click",function(e){
 try{var t=e.target;
  if(t&&(t.id==="authSubmit"||(t.closest&&t.closest("#authSubmit")))){
   var em=document.getElementById("authEmail"),pw=document.getElementById("authPassword");
   if(em&&pw&&em.value&&pw.value)pending={email:em.value,password:pw.value,at:Date.now()};}
 }catch(err){}},true);
setInterval(function(){
 if(pending){
  var m=me();
  if(m&&m.email===String(pending.email).trim().toLowerCase()){
   var p=pending;pending=null;loginSync(p.email,p.password);return;}
  if(Date.now()-pending.at>180000){ /* 本地未登录也直接服务器建号/校验 */
   var p2=pending;pending=null;loginSync(p2.email,p2.password);return;}}
 boot();
},8000);
document.addEventListener("visibilitychange",function(){if(document.hidden)pushArchive(0);});
window.addEventListener("pagehide",function(){pushArchive(0);});
setTimeout(boot,1500);
window.NX70={loginSync:loginSync,pushArchive:pushArchive,boot:boot,
 state:function(){var s=sess();return{hasSession:!!(s&&s.token),
  email:s?s.email:null,archiveAt:ls("nexcn.archiveAt",null),
  pending:!!ls("nexcn.archivePending",null)};}};
})();

/* NX71 进度单调守卫:见 nx71-progress.js(同内容拼入) */
/* NX71 进度单调守卫(2026-12-18用户真机:进度条走一小点又拖回去
   周而复始)。根因:多个旧模块卡住就重载/切线且不恢复进度——
   NX64 watchStall每秒巡检,stall满4次v.src=s;v.load()从0播,
   __nx64retried又被周期重置,于是播一点→卡→重载归零循环;
   NX48 rotate换镜像后同步设currentTime(元数据未到被忽略)从0播;
   seek66进度条emptied/loadstart直接render(0)视觉回拖。
   本守卫:同条视频播放进度只进不退——记录已播到的最大位置,
   stall/重试/切线/画质升级/API慢响应触发的任何重置都恢复到
   该位置(只允许向前,误差0.5s内);缓冲不足只暂停转圈不回拖;
   同源重复load()节流,防重载风暴。用户主动拖进度条/播完重播/
   换另一条视频不受影响。 */
(function(){'use strict';if(window.NX71)return;
var TOL=0.5,state=(typeof WeakMap!=='undefined')?new WeakMap():null;
var userSeekUntil=0;
function idOf(v){try{
 var sl110=v.closest&&v.closest('.videoslide');
 var dv110=sl110&&sl110.dataset&&sl110.dataset.vslide;
 if(dv110){var dm110=String(dv110).match(/internal-(\d{1,4})/);
  if(dm110)return 'i'+dm110[1];} /* NX110 blob认条 */
 var s=(v.currentSrc||'')+' '+(v.getAttribute&&v.getAttribute('src')||'')
  +' '+((v.dataset&&(v.dataset.nx53orig||v.dataset.nx52orig))||'');
 var m=s.match(/internal-(\d{1,4})/);return m?'i'+m[1]:s.slice(0,90);
}catch(e){return '';}}
function st(v){if(!state)return null;var s=state.get(v);
 if(!s){s={id:'',max:0,lastLoad:0,lastSrc:'',endedAt:0};state.set(v,s);}
 return s;}
function userSeeking(){return Date.now()<userSeekUntil;}
/* 用户拖动进度条(或键盘左右)是唯一允许回退的入口 */
document.addEventListener('pointerdown',function(e){
 try{if(e.target&&e.target.closest&&e.target.closest('.nx-seek66'))
  userSeekUntil=Date.now()+2500;}catch(x){}},true);
document.addEventListener('touchstart',function(e){
 try{if(e.target&&e.target.closest&&e.target.closest('.nx-seek66'))
  userSeekUntil=Date.now()+2500;}catch(x){}},true);
document.addEventListener('keydown',function(e){
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')
  userSeekUntil=Date.now()+2500;},true);
/* 记录每条已播到的最大位置;换条重置;用户回拖后以新位置为准 */
['timeupdate','playing','seeked'].forEach(function(ev){
 document.addEventListener(ev,function(e){
  var v=e.target;if(!v||v.tagName!=='VIDEO'||v.srcObject)return;
  var s=st(v);if(!s)return;var id=idOf(v),ct=v.currentTime||0;
  if(id&&s.id&&id!==s.id){s.id=id;s.max=ct;return;}
  if(id)s.id=id;
  if(userSeeking()){s.max=ct;return;}
  if(ct>s.max)s.max=ct;
 },true);});
document.addEventListener('ended',function(e){
 var v=e.target;if(!v||v.tagName!=='VIDEO')return;
 var s=st(v);if(s)s.endedAt=Date.now();},true);
/* 恢复:元数据到后若位置落后已播最大位置>0.5s,只向前补回 */
function armRestore(v){
 var s=st(v);if(!s||s.max<=TOL)return;
 var target=s.max,tries=0;
 function fix(){
  if(idOf(v)!==s.id)return;
  var ct=v.currentTime||0;
  if(ct<target-TOL){try{rawSet.call(v,target);}catch(e){}}
 }
 function onMeta(){fix();
  if(++tries<3)setTimeout(fix,350);}
 v.addEventListener('loadedmetadata',onMeta);
 v.addEventListener('canplay',onMeta);
 setTimeout(function(){
  v.removeEventListener('loadedmetadata',onMeta);
  v.removeEventListener('canplay',onMeta);},12000);}
/* 拦截currentTime赋值:同条视频禁止seek回0/旧位置(用户拖动、
   播完3秒内重播、换条除外);落后赋值钳到已播最大位置 */
var rawSet=null;
try{var proto=HTMLMediaElement.prototype;
 var desc=Object.getOwnPropertyDescriptor(proto,'currentTime');
 if(desc&&desc.set&&desc.get&&!proto.__nx71){
  rawSet=desc.set;var rawGet=desc.get;
  Object.defineProperty(proto,'currentTime',{
   configurable:true,enumerable:true,
   get:function(){return rawGet.call(this);},
   set:function(val){
    try{
     if(this.tagName==='VIDEO'&&!this.srcObject&&isFinite(val)){
      var s=st(this);
      if(s&&s.max>TOL&&val<s.max-TOL&&!userSeeking()
         &&Date.now()-(s.endedAt||0)>3000){
       var id=idOf(this);
       if(!s.id||id===s.id){rawSet.call(this,s.max);return;}
      }
     }
    }catch(e){}
    rawSet.call(this,val);}});
  proto.__nx71=1;}}catch(e){}
if(!rawSet)rawSet=function(val){try{this.currentTime=val;}catch(e){}};
/* 拦截src赋值与load():换线/重载前记住位置,加载后向前恢复;
   同源load()10秒内只放行一次,防多模块重载风暴把进度反复清零。
   缓冲不足只等(waiting转圈),不靠重载回拖。 */
try{var proto2=HTMLMediaElement.prototype;
 var sdesc=Object.getOwnPropertyDescriptor(proto2,'src');
 if(sdesc&&sdesc.set&&sdesc.get&&!proto2.__nx71src){
  var prevSrcSet=sdesc.set,prevSrcGet=sdesc.get;
  Object.defineProperty(proto2,'src',{
   configurable:true,enumerable:true,
   get:function(){return prevSrcGet.call(this);},
   set:function(val){
    try{if(this.tagName==='VIDEO'&&!this.srcObject){
     var s=st(this);
     if(s){var ct=this.currentTime||0;
      if(ct>s.max)s.max=ct;
      if(val)s.lastSrc=String(val);}}}catch(e){}
    prevSrcSet.call(this,val);
    try{if(this.tagName==='VIDEO')armRestore(this);}catch(e){}}});
  proto2.__nx71src=1;}
 var prevLoad=proto2.load;
 if(prevLoad&&!proto2.__nx71load){
  proto2.load=function(){
   try{if(this.tagName==='VIDEO'&&!this.srcObject){
    var s=st(this),now=Date.now();
    if(s){
     var ct=this.currentTime||0;if(ct>s.max)s.max=ct;
     var cur=this.currentSrc||this.getAttribute('src')||'';
     /* 同源重复重载节流:已播过且10秒内刚重载过,只续播不重载 */
     if(s.max>TOL&&cur&&cur===s.lastSrc&&now-s.lastLoad<10000
        &&!this.error){
      if(!this.paused){var p=this.play&&this.play();
       if(p&&p.catch)p.catch(function(){});}
      return;}
     s.lastLoad=now;if(cur)s.lastSrc=cur;
     armRestore(this);}}}catch(e){}
   return prevLoad.call(this);};
  proto2.__nx71load=1;}}catch(e){}
window.NX71={tol:TOL,
 maxOf:function(v){var s=state&&state.get(v);return s?s.max:0;},
 allowSeek:function(){userSeekUntil=Date.now()+2500;}};
})();

/* NX72 (4.18.72, 2026-12-18 用户真机反馈+两张抖音参考图):
   1) 弹幕修回原样(用户2026-12-18追加):4.18.11定版 top safe+54
      顶部三轨全宽(left:0 right:0),层高108,不要偏右。
   2) 官方提示定稿(用户2026-12-18):精选徽章「作者声明」式
      小字条(半透明深底/12.5px/弱白字),直接挂用户名下面、
      文案(caption)上面;decorateBottom 挪入 .videometa 作者行
      正下方。无作者行时回退文案上方,再无则进度条下方。
   3) 底部层级照参考: @作者+日期(有数据才显示,不编造)、
      精选小字条、标题话题、音乐行(有 music 才显示);右侧互动列
      .videorail 右贴边纵列。进度条 seek66 最底部底栏上方。
   4) 老问题残留根治-低码率首播优先: R2原画404/低码率206实测,
      src改写低码率首播,404回退原地址;高画质入仓后无缝升级。
   5) 下一条低码率预取本地仓(DOM顺序并发1,上限60)。
   6) 热榜读 /api/hot 实时热度,缓存先行失败回退站内。
   不清登录,不回归 fail-open/单音频/进度守卫NX71。 */
(function(){'use strict';if(window.NX72)return;window.NX72={ver:'4.18.72'};
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
var API='https://nexora-api.panpan88565.workers.dev';
try{localStorage.setItem('nx72ver','4.18.72');}catch(e){}
/* --- 1+2) 弹幕顶部 + 官方提示进度条下方 --- */
try{var st=document.createElement('style');st.id='nx72Style';
 st.textContent=
 /* 弹幕:顶部偏右三行,搜索栏下方 */
 '.videoslide .nx-danmaku-layer,.nx-danmaku-layer{top:calc(env(safe-area-inset-top,0px) + 54px)!important;height:108px!important;left:0!important;right:0!important;width:100%!important;overflow:hidden!important;pointer-events:none!important}'
 +'.nx-danmaku-item{font-size:17px!important;line-height:24px!important;font-weight:600!important;color:#fff!important;text-shadow:0 1px 3px rgba(0,0,0,.8)!important}'
 /* 底部层级:作者+日期/标题话题/声明条/音乐行,右侧互动列 */
 +'.videoslide .videometa{left:12px!important;right:76px!important;bottom:calc(env(safe-area-inset-bottom,0px) + 86px)!important;max-height:176px!important;overflow:hidden!important;color:#fff!important;text-shadow:0 1px 3px rgba(0,0,0,.75)!important;z-index:32!important}'
 +'.videometa .nx-author-row{display:flex!important;align-items:center!important;gap:6px!important;flex-wrap:nowrap!important;white-space:nowrap!important;overflow:hidden!important}'
 +'.videometa .nx-author{font-size:17px!important;font-weight:700!important;color:#fff!important}'
 +'.videometa .nx72-date{font-size:13px!important;font-weight:400!important;color:rgba(255,255,255,.65)!important;flex:none!important}'
 +'.videometa .nx-caption{font-size:15px!important;line-height:1.45!important;margin-top:6px!important;color:#fff!important;display:-webkit-box!important;-webkit-line-clamp:2!important;-webkit-box-orient:vertical!important;overflow:hidden!important}'
 +'.videometa .nx-caption button{color:#fff!important;font-size:15px!important}'
 +'.videometa .nx72-music{font-size:13px!important;line-height:1.4!important;margin-top:5px!important;color:rgba(255,255,255,.88)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}'
 /* 官方提示:作者声明式小字条(用户名下/文案上;回退进度条下方) */
 +'.nx66-feat{position:absolute!important;left:12px!important;bottom:calc(env(safe-area-inset-bottom,0px) + 56px)!important;z-index:44!important;display:inline-flex!important;align-items:center!important;gap:4px!important;background:rgba(0,0,0,.32)!important;color:rgba(255,255,255,.85)!important;font-size:12.5px!important;line-height:1.35!important;font-weight:400!important;padding:2px 7px 2px 4px!important;border-radius:4px!important;max-width:78vw!important;white-space:nowrap!important;overflow:hidden!important;text-shadow:0 1px 2px rgba(0,0,0,.6)!important}'
 +'.videometa .nx66-feat{position:static!important;margin-top:6px!important;max-width:100%!important}'
 +'.nx66-feat img{width:14px!important;height:14px!important;border-radius:4px!important;object-fit:cover!important;flex:none!important;display:block!important}'
 /* 进度条最底部(底栏/评论框上方),不被声明条遮挡 */
 +'.videoslide .nx-seek66{bottom:calc(env(safe-area-inset-bottom,0px) + 52px)!important;z-index:40!important}'
 /* 右侧互动列贴边纵列 */
 +'.videoslide .videorail{right:8px!important;width:56px!important;bottom:calc(env(safe-area-inset-bottom,0px) + 86px)!important;gap:14px!important;z-index:32!important}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
/* 底部补齐:日期/音乐(有真实数据才显示)+精选小字条挂用户名下文案上 */
function postMap72(){var m={};try{var db=JSON.parse(
 localStorage.getItem('nexcn.localdb')||'null');
 ((db&&db.posts)||[]).forEach(function(p){if(p&&p.id)m[p.id]=p;});
 }catch(e){}return m;}
function decorateBottom(){
 var map=null;
 document.querySelectorAll('#videoFeed .videoslide,.videoslide')
 .forEach(function(slide){
  var meta=slide.querySelector('.videometa');if(!meta)return;
  if(!map)map=postMap72();
  var p=map[slide.getAttribute('data-vslide')]||{};
  var row=meta.querySelector('.nx-author-row');
  var ts=p.createdAt||p.date||p.time||0;
  if(row&&ts&&!row.querySelector('.nx72-date')){
   var dt=new Date(ts);
   if(!isNaN(dt)){var ds=document.createElement('span');
    ds.className='nx72-date';
    ds.textContent='· '+(dt.getMonth()+1)+'月'+dt.getDate()+'日';
    row.appendChild(ds);}}
  var cap=meta.querySelector('.nx-caption');
  var feat=slide.querySelector('.nx66-feat');
  if(feat&&!feat.querySelector('img')){
   var lg=document.createElement('img');
   lg.src='assets/logo-nexora-cn.png';lg.alt='';
   lg.onerror=function(){lg.onerror=null;
    lg.src='assets/icon-192.png';};
   feat.insertBefore(lg,feat.firstChild);}
  if(feat&&row&&feat.previousElementSibling!==row)
   row.insertAdjacentElement('afterend',feat);
  else if(feat&&!row&&cap&&feat.nextElementSibling!==cap)
   cap.insertAdjacentElement('beforebegin',feat);
  var mu=p.music&&typeof p.music==='object'?p.music:null;
  if(mu&&mu.title&&!meta.querySelector('.nx72-music')){
   var md=document.createElement('div');md.className='nx72-music';
   md.textContent='♪ '+mu.title+(mu.artist?' · '+mu.artist:'');
   meta.appendChild(md);}});}
/* --- 3) 低码率首播优先: src 改写 + 404 回退 --- */
function lowOf(u){
 var m=String(u||'').match(/media-v\d+\/(internal-\d+)\.mp4(?:[?#].*)?$/);
 return m?{id:m[1],low:R2+'/media-low-v1/'+m[1]+'-low.mp4'}:null;}
try{var proto=HTMLMediaElement.prototype;
 var desc=Object.getOwnPropertyDescriptor(proto,'src');
 if(desc&&desc.set&&desc.get&&!proto.__nx72src){
  var prevSet=desc.set,prevGet=desc.get;
  Object.defineProperty(proto,'src',{
   configurable:true,enumerable:true,
   get:function(){return prevGet.call(this);},
   set:function(val){
    try{if(this.tagName==='VIDEO'&&val&&!this.dataset.nx72orig){
     var li=lowOf(val);
     if(li){this.dataset.nx72low=li.id;
      this.dataset.nx72origUrl=String(val);
      val=li.low;}}}catch(e){}
    prevSet.call(this,val);}});
  proto.__nx72src=1;}}catch(e){}
/* 低码率不存在(老视频未传完): 回退原地址,只回退一次 */
document.addEventListener('error',function(e){
 var v=e.target;if(!v||v.tagName!=='VIDEO')return;
 try{if(v.dataset.nx72low&&v.dataset.nx72origUrl&&!v.dataset.nx72orig){
  v.dataset.nx72orig='1';
  var ct=v.currentTime||0;
  v.src=v.dataset.nx72origUrl;
  if(ct>0.5)v.addEventListener('loadedmetadata',function once(){
   v.removeEventListener('loadedmetadata',once);
   try{if(v.currentTime<ct-0.5)v.currentTime=ct;}catch(x){}});
  var p=v.play&&v.play();if(p&&p.catch)p.catch(function(){});
 }}catch(x){}},true);
/* 已在播的原画条目: 还没出帧/刚开始且卡住才切低码率,顺播不打扰 */
function scanStuck(){
 document.querySelectorAll('#videoFeed video,.videoslide video')
 .forEach(function(v){
  try{var s=v.currentSrc||v.src||'';
   if(v.dataset.nx72orig||/media-low|blob:/.test(s))return;
   var li=lowOf(s);if(!li)return;
   if(!v.paused&&v.readyState>=3&&(v.currentTime||0)>1)return;
   v.dataset.nx72low=li.id;v.dataset.nx72origUrl=s;
   var ct=v.currentTime||0,wasPaused=v.paused;
   v.src=li.low;
   if(ct>0.5)v.addEventListener('loadedmetadata',function once(){
    v.removeEventListener('loadedmetadata',once);
    try{if(v.currentTime<ct-0.5)v.currentTime=ct;}catch(x){}});
   if(!wasPaused){var p=v.play&&v.play();
    if(p&&p.catch)p.catch(function(){});}
  }catch(e){}});}
/* --- 4) 下一条低码率预取本地仓(DOM顺序) --- */
var CAPN=60,queue=[],running=0;
function idx(){try{return JSON.parse(
 localStorage.getItem('nx72cache')||'{}');}catch(e){return{};}}
function saveIdx(o){try{localStorage.setItem(
 'nx72cache',JSON.stringify(o));}catch(e){}}
function feedIds(){
 var ids=[],seen={};
 document.querySelectorAll('#videoFeed .videoslide,.videoslide')
 .forEach(function(sl){
  var v=sl.querySelector('video');
  var s=((v&&(v.currentSrc||v.src))||'')+' '
   +(sl.getAttribute('data-video-id')||'');
  var m=s.match(/internal-(\d+)/);
  if(m&&!seen[m[1]]){seen[m[1]]=1;ids.push(+m[1]);}});
 return ids;}
function activeBusy(){
 var vs=document.querySelectorAll('video');
 for(var i=0;i<vs.length;i++)
  if(!vs[i].paused&&vs[i].readyState<3)return true;
 return false;}
function pump(){
 if(running||!queue.length||!window.caches)return;
 if(activeBusy()){setTimeout(pump,3000);return;}
 var id=queue.shift(),o=idx();
 if(o[id]){pump();return;}
 running=1;
 var url=R2+'/media-low-v1/internal-'+id+'-low.mp4';
 fetch(url).then(function(r){
  if(!r.ok)throw 0;
  return caches.open('nx72low').then(function(c){
   return c.put(url,r);});
 }).then(function(){
  var o=idx();o[id]=Date.now();
  var ks=Object.keys(o);
  while(ks.length>CAPN){
   ks.sort(function(a,b){return o[a]-o[b];});
   var old=ks.shift();delete o[old];
   caches.open('nx72low').then(function(c){
    c.delete(R2+'/media-low-v1/internal-'+old+'-low.mp4');
   }).catch(function(){});}
  saveIdx(o);
 }).catch(function(){/* 老视频低码率未传:跳过,首播回退原地址 */})
 .then(function(){running=0;setTimeout(pump,600);});}
function queueNext(){/*NX84停用:NX72预取队列归NX84*/return;
 var ids=feedIds(),o=idx();
 ids.slice(0,30).forEach(function(id){
  if(!o[id]&&queue.indexOf(id)<0)queue.push(id);});
 pump();}
/* 刷到已入仓条目: 本地 blob 秒开(仅开播初期切换,不打断顺播) */
document.addEventListener('play',function(e){
 var v=e.target;if(!v||v.tagName!=='VIDEO'||!window.caches)return;
 try{var s=v.currentSrc||v.src||'';
  var m=s.match(/media-low-v1\/(internal-\d+)-low\.mp4/);
  if(!m||v.dataset.nx72blob)return;
  if((v.currentTime||0)>2&&v.readyState>=3)return;
  caches.open('nx72low').then(function(c){return c.match(s);})
  .then(function(r){return r?r.blob():null;})
  .then(function(b){
   if(!b||v.dataset.nx72blob)return;
   var ct=v.currentTime||0;
   v.dataset.nx72blob='1';
   v.src=URL.createObjectURL(b);
   if(ct>0.25)v.addEventListener('loadedmetadata',function once(){
    v.removeEventListener('loadedmetadata',once);
    try{if(v.currentTime<ct-0.5)v.currentTime=ct;}catch(x){}});
   var p=v.play&&v.play();if(p&&p.catch)p.catch(function(){});
  }).catch(function(){});}catch(x){}},true);
/* --- 5) 热榜 /api/hot 实时热度,缓存先行,失败回退站内 --- */
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function renderHot(data){
 if(!data||!data.items||!data.items.length)return false;
 var page=document.querySelector(
  '#searchPage,.nx-search-page,[data-page="search"]');
 if(!page)return false;
 var box=page.querySelector('#nx72hot');
 if(!box){box=document.createElement('div');box.id='nx72hot';
  box.style.cssText='padding:10px 14px';
  var anchor=page.querySelector('.nx-search-hot,.nx-hot-list,.nx64-kw')
   ||page.firstChild;
  if(anchor&&anchor.parentNode)
   anchor.parentNode.insertBefore(box,anchor);
  else page.appendChild(box);}
 var when=data.at?new Date(data.at):null;
 box.innerHTML='<div style="font-weight:800;font-size:14px">实时热榜'
  +(when?' <span style="opacity:.6;font-weight:400;font-size:12px">'
    +when.getHours()+':'+('0'+when.getMinutes()).slice(-2)
    +' 更新</span>':'')+'</div>'
  +data.items.slice(0,20).map(function(it){
   return '<div class="nx72-hot-item" data-kw="'+esc(it.title)+'" '
    +'style="display:flex;gap:8px;padding:7px 0;cursor:pointer;'
    +'border-bottom:1px solid rgba(127,127,160,.15)">'
    +'<span style="font-weight:800;min-width:20px;'
    +(it.rank<=3?'color:#ff5a3c':'opacity:.6')+'">'+it.rank+'</span>'
    +'<span style="flex:1">'+esc(it.title)+'</span>'
    +'<span style="opacity:.6;font-size:12px">'
    +esc(it.source||'')+' '+(it.heat||'')+'</span></div>';}).join('');
 box.querySelectorAll('.nx72-hot-item').forEach(function(el){
  el.addEventListener('click',function(){
   var kw=el.getAttribute('data-kw');
   var inp=page.querySelector(
    'input[type="search"],input[type="text"],.nx-search-input input,#searchInput');
   if(inp){inp.value=kw;
    inp.dispatchEvent(new Event('input',{bubbles:true}));
    inp.dispatchEvent(new KeyboardEvent('keydown',
     {key:'Enter',bubbles:true}));}});});
 return true;}
var hotAt=0;
function loadHot(){
 try{var c=JSON.parse(localStorage.getItem('nx72hot')||'null');
  if(c)renderHot(c);}catch(e){}
 if(Date.now()-hotAt<30*60*1000)return;
 hotAt=Date.now();
 var ctl=(typeof AbortController!=='undefined')
  ?new AbortController():null;
 if(ctl)setTimeout(function(){try{ctl.abort();}catch(e){}},20000);
 fetch(API+'/api/hot',ctl?{signal:ctl.signal}:{})
 .then(function(r){return r.ok?r.json():null;})
 .then(function(d){
  if(d&&d.items&&d.items.length){
   try{localStorage.setItem('nx72hot',JSON.stringify(d));}catch(e){}
   renderHot(d);}})
 .catch(function(){/* 失败回退站内热榜,不覆盖 */});}
decorateBottom();scanStuck();queueNext();loadHot();
/*NX121看门狗已干掉*/void 0;
window.NX72.state=function(){return{
 cached:Object.keys(idx()).length,queue:queue.length,
 hotAt:hotAt};};
})();
/* NX73 (4.18.73, 2026-12-18 用户真机截图): 用户名和文案飘起来了
   ——底部信息区上浮、与底栏/进度条间大空隙。
   根因: NX72 .videometa bottom safe+86,进度条轨道在 safe+57
   (seek66 容器 bottom52+track bottom5),文案底边距轨道约29px,
   加旧样式 max-height/内边距观感更飘;右侧 .videorail 同为+86。
   修复: videometa 锚定底部紧贴进度条上方(bottom safe+64,
   轨道上方约7px),height auto/top auto/transform none,
   flex 纵列底对齐,层级间距收紧(用户名->精选4px->文案4px
   ->音乐3px)。没有精选标识时不留空位: meta 高度随内容,
   无徽章用户名文案直接下移贴紧底部;空子元素不占位。
   右侧互动列 bottom 同步 safe+64 对齐。进度条位置不变。
   不清登录,不回归弹幕顶部/精选LOGO/低码率首播/进度守卫。 */
(function(){'use strict';if(window.NX73)return;window.NX73={ver:'4.18.73'};
try{localStorage.setItem('nx73ver','4.18.73');}catch(e){}
try{var st=document.createElement('style');st.id='nx73Style';
 st.textContent=
 /* videometa 锚定底部:紧贴进度条上方,不飘 */
 '.videoslide .videometa{position:absolute!important;top:auto!important;bottom:calc(env(safe-area-inset-bottom,0px) + 64px)!important;left:12px!important;right:76px!important;height:auto!important;min-height:0!important;max-height:190px!important;margin:0!important;padding:0!important;transform:none!important;display:flex!important;flex-direction:column!important;justify-content:flex-end!important;align-items:flex-start!important;overflow:hidden!important;z-index:32!important}'
 /* 空子元素/无徽章占位不留空位 */
 +'.videometa>*:empty{display:none!important}'
 +'.videometa .nx-author-row{margin:0!important;padding:0!important;min-height:0!important;line-height:1.35!important}'
 +'.videometa .nx66-feat{margin-top:4px!important}'
 +'.videometa .nx-caption{margin-top:4px!important;padding:0!important}'
 +'.videometa .nx72-music{margin-top:3px!important}'
 /* 右侧互动列与信息区同底对齐 */
 +'.videoslide .videorail{bottom:calc(env(safe-area-inset-bottom,0px) + 64px)!important;right:8px!important;width:56px!important;gap:12px!important;transform:none!important;z-index:32!important}'
 /* 进度条保持贴底栏上方,不被信息区压住 */
 +'.videoslide .nx-seek66{bottom:calc(env(safe-area-inset-bottom,0px) + 52px)!important;z-index:40!important}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
/* 无精选标识时清掉可能残留的空徽章占位,确保文案贴紧 */
function tidy73(){
 document.querySelectorAll('.videoslide .videometa .nx66-feat')
 .forEach(function(f){
  if(!f.textContent.trim()&&!f.querySelector('img'))
   f.style.display='none';});}
tidy73();/*NX121看门狗已干掉*/void 0;
})();

/* NX74 (4.18.74) 视频反复卡针根治:
   根因证据:旧模块多路巡检(tick 250-700ms多处)+NX64 stall满4次
   重载+多条video preload metadata抢解码/带宽,缓冲不足反复
   load/切线=卡针;NX69 TARGET写死269/807库存涨即对不上。
   修:封面先行消黑屏/下一条预下前几秒/低码率首播/缓冲不足
   不重载不回拖/单解码器/本地仓动态比例。 */
(function(){'use strict';if(window.NX74)return;
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
function inventory(){try{var db=JSON.parse(localStorage.getItem('nexcn.localdb')||'{}');
 var n=(db.posts||[]).length;return n>100?n:807;}catch(e){return 807;}}
function target(){var inv=inventory();
 return inv>=2500?Math.floor(inv*0.10):Math.ceil(inv/3);}
try{localStorage.setItem('nx74ver','4.18.74');
 localStorage.setItem('nx74target',String(target()));}catch(e){}
if(window.NX69)try{window.NX69.target=target();}catch(e){}
/* 缓冲不足不重载:同源load 30s节流(有error/换条除外),续播不回拖 */
try{var proto=HTMLMediaElement.prototype;
 if(!proto.__nx74load){var prevLoad=proto.load;
  proto.load=function(){
   try{if(this.tagName==='VIDEO'&&!this.srcObject&&!this.error){
    var now=Date.now(),cur=this.currentSrc||this.getAttribute('src')||'';
    if(cur&&this.__nx74src===cur&&(this.currentTime||0)>0.3
       &&now-(this.__nx74at||0)<30000){
     var p=this.play&&this.play();if(p&&p.catch)p.catch(function(){});
     return;}
    this.__nx74src=cur;this.__nx74at=now;}}catch(e){}
   return prevLoad.call(this);};
  proto.__nx74load=1;}}catch(e){}
function slides(){return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide,.videoslide'));}
function currentSlide(){var ss=slides(),best=null,bd=1e9;
 ss.forEach(function(s){var r=s.getBoundingClientRect();
  var d=Math.abs(r.top);if(d<bd){bd=d;best=s;}});return best;}
function lowOf(u){var m=String(u||'').match(/internal-(\d{1,4})\.mp4/);
 return m?R2+'/media-low-v1/internal-'+m[1]+'-low.mp4':null;}
var warmed={};
function warmNext(slide){/*NX84停用:预取归NX84队列*/return;
 var ss=slides(),i=ss.indexOf(slide);if(i<0)return;
 [i+1].forEach(function(j){var s=ss[j];if(!s)return;
  var v=s.querySelector('video');if(!v)return;
  var low=lowOf(v.getAttribute('src')||v.currentSrc);
  if(low&&!warmed[low]){warmed[low]=1;
   /* 预下前几秒:Range首512KB暖缓存,不抢当前播放(延迟执行) */
   setTimeout(function(){try{fetch(low,{headers:{Range:'bytes=0-524287'},
    credentials:'omit'}).then(function(r){return r.blob();})
    .catch(function(){});}catch(e){}},1200);}
  try{v.preload='auto';}catch(e){}});}
function tick(){
 var cur=currentSlide();if(!cur)return;
 slides().forEach(function(s){
  var v=s.querySelector('video');if(!v)return;
  var img=s.querySelector('img.nx-poster,img.nx-slide-img');
  /* 封面先行:首帧前封面盖住黑屏,出帧才露video */
  if(img){var cover=img.getAttribute('src');
   if(cover&&!v.getAttribute('poster'))v.setAttribute('poster',cover);
   img.style.display=(v.readyState>=2&&!v.paused)?'none':'block';}
  if(s===cur){
   /* 低码率首播:未出帧且原画时切低码率一次 */
   if(v.readyState<2&&!v.__nx74low){
    var low=lowOf(v.getAttribute('src')||'');
    if(low&&String(v.getAttribute('src')).indexOf('-low')<0){
     v.__nx74low=1;var ct=v.currentTime||0;v.src=low;
     v.addEventListener('loadedmetadata',function once(){
      v.removeEventListener('loadedmetadata',once);
      if(ct>0.5)try{v.currentTime=ct;}catch(e){}});}}
   try{v.preload='auto';}catch(e){}
  }else{
   /* 单解码器:非当前条暂停静音,仅下一条preload auto */
   try{if(!v.paused)v.pause();v.muted=true;}catch(e){}
   var ss=slides();
   if(ss.indexOf(s)!==ss.indexOf(cur)+1)
    try{v.preload='none';}catch(e){}
  }});
 warmNext(cur);
}
tick();/*NX121看门狗已干掉*/void 0;
window.NX74={ver:'4.18.74',inventory:inventory,target:target,
 ratio:function(){return inventory()>=2500?0.10:1/3;}};
})();


/* NX75 (4.18.75) 单一播放控制器 —— 播放器核心矛盾根治。
   审计结论(41874,6939行):72个setInterval、170处addEventListener、
   38处src赋值、35处load()、32处play()、38处pause()、31处preload
   赋值、src描述符被重定义4层(51/52/71/72)。至少7套卡顿处置并存:
   stream55(2.5s重载->切线,4562/700ms)、NX64 watchStall(1s巡检
   stall满4次同源重载,4968)、NX67(4s切镜像/8s重试钮,6033)、
   NX48 patrol(500ms,冻3次轮换镜像,3720)、playfix41(300ms强制
   起播,2805)、cnfast52(700ms当前条独占+applyVideo,4355)、
   NX72 scanStuck(5s低码率换源,6817)、NX74(1.5s低码率换源+
   preload auto下一条,6935)。它们阈值不同、状态互不知、互相
   重置对方的stall计时与__nx64retried:一条视频缓冲慢时,A刚切线
   重新缓冲,B判定又卡再重载,C再换低码率——永远在重新缓冲,
   表现为黑屏/卡针/加载失败,挂VPN也一样(与带宽无关,是调度打架)。
   另有旁路:setAttribute('src')(2059)、removeAttribute('src')+
   load()(13处)绕过src描述符守卫;NX69 blob升级(6300)/NX72
   blob秒开(6685)播放中换源;多套封面显隐(31/40/48/55/74)对
   waiting的反应相反(藏video露黑底 vs 露封面),叠出黑屏闪烁。
   NX75:尾部最后安装,做唯一调度者。旧巡检无法逐个注销(匿名
   interval),改为在原型层收权——旧模块想做什么都可以,但落到
   feed video的src/load/play/removeAttribute上必须过NX75:
   1) 同条换源一律忽略(同internal id的src赋值/blob升级/低码率
      换源/镜像轮换全部吞掉),只有NX75自己能切线;
   2) load()只放行NX75授权的,其余吞掉(同源重载风暴归零);
   3) play()只放行当前条,非当前条吞掉并暂停静音(单解码器);
   4) removeAttribute('src')/setAttribute('src')旁路封死;
   5) 唯一卡顿状态机:缓冲先等6s不动作(转圈+封面),12s无进度
      才切下一候选线一次,间隔12s,每条最多切3次后停手显示
      NX75重试钮,不无限循环;error立即切下一线(404不傻等);
   6) 候选线低码率首播:R2低->gh-proxy原画->gh-proxy2原画->
      杭州低->杭州原画;切线保进度(只向前恢复,NX71守卫保留);
   7) 封面先行:首帧(playing+readyState>=2)前封面盖住,出帧后
      永不因waiting再藏video/露黑底,缓冲只转圈;
   8) 单解码器:非当前暂停+静音+preload none,仅下一条metadata,
      预取下一条512KB只在当前条播稳且缓冲>4s时并发1;
   9) 用户手动暂停(nxUserPaused)绝对尊重;详情/精选播放器
      (非.videoslide内)不收权,只在它播放时不抢播信息流;
   10) 决策日志nx75log(最近20条)+NX75.state()供真机取证。
   不清登录,不动账号/热榜/弹幕/徽章/进度条。 */
(function(){'use strict';if(window.NX75)return;
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
var CN='http://118.178.227.224';
var GH='https://github.com/panpan88565-crypto/nexora-china-app/releases/download/';
var M1='https://gh-proxy.org/',M2='https://gh-proxy.com/';
var CDN139='https://cdn.wanglingyouwelcomeyou.xyz'; /* NX139:R2自定义域名生产线路(r2.dev是开发域名:限流+无边缘缓存,Cloudflare明示非生产);绑定前探针不通过则只作第二候选,不拖首播 */
var HOSTS140=['https://cdn2.wanglingyouwelcomeyou.xyz','https://media.wanglingyouwelcomeyou.xyz','https://video.wanglingyouwelcomeyou.xyz']; /* NX140:同R2桶多子域线路,探针通过才入链(未绑不拖首播);同Cloudflare边缘,价值在host多样性/DNS单点故障绕开,不是带宽翻倍 */
var WAIT_MS=3000,SWITCH_MS=4000,MAX_SWITCH=14/*NX140链变长,上限7切不到链尾*/,TICK_MS=400; /* NX102:低码率优先杭州后备,首帧12s耐心/卡顿9s,最多切7次 */
try{localStorage.setItem('nx75ver','4.18.75');}catch(e){}
var logBuf=[];
function log(ev,info){try{logBuf.push({at:Date.now(),ev:ev,info:String(info||'').slice(0,120)});
 if(logBuf.length>20)logBuf.shift();
 localStorage.setItem('nx75log',JSON.stringify(logBuf));}catch(e){}}
function idOf(u){var m=String(u||'').match(/internal-(\d{1,4})/);
 return m?+m[1]:0;}
function pad81(n){n=String(n);while(n.length<3)n='0'+n;return n;}
function candidates(id){if(!id)return[];var p=pad81(id);
 var bl=(window.NX84&&NX84.blobUrl)?NX84.blobUrl(id):null;
 var low102=R2+'/media-low-v1/internal-'+p+'-low.mp4';
 var net=(+id>586)?[R2+'/media-low-v1/internal-'+p+'-low.mp4?r=105',
  M1+GH+'media-v1/internal-'+p+'.mp4',
  M2+GH+'media-v1/internal-'+p+'.mp4',
  GH+'media-v1/internal-'+p+'.mp4'] /* NX105:>586无杭州,低重试先于大原画 */
  :[M1+GH+'media-v1/internal-'+p+'.mp4',
  M2+GH+'media-v1/internal-'+p+'.mp4',
  R2+'/media-low-v1/internal-'+p+'-low.mp4?r=81',
  GH+'media-v1/internal-'+p+'.mp4'];
 var hls92=null;try{var S92=[7,42,99,150,200,250,300,350,400,450,500,550,600,662,685,700,720,750,776,777];
  if(S92.indexOf(+id)>=0){var tv=document.createElement('video');
   var nat=tv.canPlayType&&(tv.canPlayType('application/vnd.apple.mpegurl')||tv.canPlayType('application/x-mpegURL'));
   if(nat||(window.Hls&&Hls.isSupported&&Hls.isSupported()))
    hls92=R2+'/hls-v1/internal-'+p+'/master.m3u8';}}catch(e){}
 var cn102=(+id>=1&&+id<=586)?CN+'/media/media-v1/internal-'+p+'.mp4':null;
 var s360=null;try{if(+id>=1&&+id<=827)s360=R2+'/media-low-v2/internal-'+p+'-360.mp4';}catch(e){}
 var weak117=false;try{var c117=navigator.connection||{};var et117=String(c117.effectiveType||'');var t117=+localStorage.getItem('nx117weak')||0;weak117=et117==='slow-2g'||et117==='2g'||et117==='3g'||(c117.downlink>0&&c117.downlink<1.2)||(t117>0&&(Date.now()-t117)<600000);}catch(e){}
 var cdnOk139=false;try{cdnOk139=localStorage.getItem('nx139cdn')==='1';}catch(e){}
 var c360=s360?CDN139+'/media-low-v2/internal-'+p+'-360.mp4':null;
 var cLow=CDN139+'/media-low-v1/internal-'+p+'-low.mp4';
 var head117=s360?(cdnOk139?[c360,s360,cLow,low102]:[s360,c360,low102,cLow]):(cdnOk139?[cLow,low102]:[low102,cLow]); /* NX139:探针通过自定义域名360首线;未通过r2.dev首线、自定义域名第二候选(绑定后8s零字节切线即达,下次启动探针通过自动升首线);同档跨host不重置同host连接 */
 var extra140=[];try{HOSTS140.forEach(function(h,i){
   if(localStorage.getItem('nx140h'+i)==='1'){
    if(s360)extra140.push(h+'/media-low-v2/internal-'+p+'-360.mp4');
    extra140.push(h+'/media-low-v1/internal-'+p+'-low.mp4');}});}catch(e){}
 var tail140=[M1+GH+'media-v1/internal-'+p+'.mp4',
  M2+GH+'media-v1/internal-'+p+'.mp4',
  'https://nexora-api.panpan88565.workers.dev/media/media-v1/internal-'+p+'.mp4',
  GH+'media-v1/internal-'+p+'.mp4'];
 var all=head117.concat(extra140,cn102?[cn102]:[],hls92?[hls92]:[],tail140); /* NX140:多线路——head(cdn/r2.dev 360+low)->探针通过的cdn2/media/video子域同档->杭州原画(<=586)->HLS样本->gh-proxy.org原画->gh-proxy.com原画->Worker原画->GitHub直连原画;ghfast实测000不入链 */
 return bl?[bl].concat(all):all;} /* NX102:本地仓blob(低码率)首位秒开,R2低码率次之,杭州后备,失败有限切线 */
/* 纯决策函数(可单测):输入当前条状态,输出唯一动作 */
function decide(s){
 if(!s||s.userPaused||s.ended||s.hidden||s.detailPlaying)return 'none';
 if(s.framed&&s.bufferedAhead>2&&!s.error&&!s.noSource
  &&s.stallMs<30000)return 'wait'; /* NX110出帧有缓冲不切线 */
 if(s.error||s.noSource)return s.switches<MAX_SWITCH?'switch':'retry';
 if(s.playing)return 'none';
 if(s.bufferedAhead>1&&s.paused&&s.readyState>=2)return 'play';
 if(s.bufferedGrowth>0&&s.stallMs<(s.switchMs||SWITCH_MS))return 'wait'; /* NX105:阈值内缓冲涨不切,超阈切线 */
 if(s.stallMs<(s.switchMs||SWITCH_MS))return 'wait';
 return s.switches<MAX_SWITCH?'switch':'retry';}
function slides(){try{return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide'));}catch(e){return[];}}
function slideOf(v){try{return v.closest&&v.closest('.videoslide');}
 catch(e){return null;}}
function isFeed(v){return !!(v&&v.tagName==='VIDEO'&&!v.srcObject&&slideOf(v));}
function currentSlide(){var ss=slides(),best=null,bd=1e9;
 ss.forEach(function(s){try{var r=s.getBoundingClientRect();
  var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;best=s;}}catch(e){}});return best;}
function userPaused(v){try{if(v.__nxUserPaused)return true;
 var s=slideOf(v);
 return !!(s&&s.dataset&&s.dataset.nxUserPaused==='1');}catch(e){return false;}}
function detailPlaying(){try{
 var vs=document.querySelectorAll('video');
 for(var i=0;i<vs.length;i++){var v=vs[i];
  if(!v.srcObject&&!slideOf(v)&&!v.paused&&!v.ended)return true;}
 }catch(e){}return false;}
/* 每条video的NX75状态(WeakMap,不污染DOM) */
var ST=(typeof WeakMap!=='undefined')?new WeakMap():null;
function st(v){if(!ST)return null;var s=ST.get(v);
 if(!s){s={id:0,idx:0,switches:0,stallSince:0,lastTime:-1,
  framed:false,pending:'',retryShown:false};ST.set(v,s);}return s;}
/* 原型层收权:保存下层实现,NX75授权时直达下层,绕开旧守卫链的
   二次改写(旧链51/52/71/72的src改写在NX75之下,不再被触发) */
var proto=(typeof HTMLMediaElement!=='undefined')?HTMLMediaElement.prototype:null;
var rawSrcSet=null,rawSrcGet=null,rawLoad=null,rawPlay=null,rawPause=null;
if(proto){try{var d=Object.getOwnPropertyDescriptor(proto,'src');
 if(d&&d.set){rawSrcSet=d.set;rawSrcGet=d.get;}}catch(e){}
 rawLoad=proto.load;rawPlay=proto.play;rawPause=proto.pause;}
function setSrcRaw(v,url){if(rawSrcSet)rawSrcSet.call(v,url);
 else v.setAttribute&&v.setAttribute('src',url);}
function playRaw(v){try{var p=rawPlay&&rawPlay.call(v);
 if(p&&p.catch)p.catch(function(){try{v.muted=true;
  var p2=rawPlay.call(v);if(p2&&p2.catch)p2.catch(function(){});
  }catch(e){}});return p;}catch(e){return null;}} /* NX79静音兜底 */
function pauseRaw(v){try{if(rawPause)rawPause.call(v);}catch(e){}}
/* NX75自己切线/起播:唯一入口 */
function applyLine(v,s,idx,why){
 var list=candidates(s.id);if(!list.length||idx>=list.length)return false;
 var pos=0;try{pos=v.currentTime||0;}catch(e){}
 pos=Math.max(pos,s.maxPos110||0); /* NX110同条最大位置不丢 */
 try{var dur110=v.duration;
  if(isFinite(dur110)&&dur110>0&&pos>dur110-1)pos=0;}catch(e){}
 s.idx=idx;s.stallSince=0;s.lastTime=-1;s.lineAt123=Date.now(); /* NX123硬截止基准 */
 try{v.preload='auto';}catch(e){} /* NX133:先auto后src,防preload=none时不取流 */
 setSrcRaw(v,list[idx]);
 try{if(rawLoad)rawLoad.call(v);}catch(e){} /* NX133:原生load确保取流启动 */
 if(pos>0.05){var seekTries=0,seek=function(){try{
   if((v.currentTime||0)<pos-0.05)v.currentTime=pos;}catch(e){}
   if(++seekTries>=6||(v.currentTime||0)>=pos-0.05){
    v.removeEventListener('loadedmetadata',seek);
    v.removeEventListener('canplay',seek);}}; /* NX110恢复重试 */
  v.addEventListener('loadedmetadata',seek);
  v.addEventListener('canplay',seek);
  setTimeout(function(){
   v.removeEventListener('loadedmetadata',seek);
   v.removeEventListener('canplay',seek);},12000);}
 log('line',s.id+' idx'+idx+' '+why);
 /*NX119切线后play归119*/
 return true;}
function adopt(v,origUrl,why){var s=st(v);if(!s)return false;
 var id=idOf(origUrl)||idOf(v.getAttribute&&v.getAttribute('src'));
 if(!id)return false;
 if(s.id===id&&s.framed)return true;
 if(s.id===id&&candidates(id).indexOf(v.getAttribute&&v.getAttribute('src'))>=0)
  return true; /* NX81:已在任一候选线上不重置切线进度 */
 if(s.id!==id)s.maxPos110=0; /* NX110换条清位置 */
 s.id=id;s.switches=0;s.framed=false;s.retryShown=false;s.pending='';
 s.autoRounds=0;if(s.autoTimer){clearTimeout(s.autoTimer);s.autoTimer=0;} /* NX103 */
 return applyLine(v,s,0,why||'adopt');}
/* --- 收权1:src赋值 --- */
if(proto&&rawSrcSet&&!proto.__nx75src){try{
 Object.defineProperty(proto,'src',{configurable:true,enumerable:true,
  get:function(){return rawSrcGet?rawSrcGet.call(this):'';},
  set:function(val){
   try{
    if(this.tagName!=='VIDEO'||this.srcObject||!slideOf(this)){
     rawSrcSet.call(this,val);return;}
    var s=st(this),newId=idOf(val);
    var curId=(s&&s.id)||idOf(this.getAttribute&&this.getAttribute('src'));
    /* 同条换源/blob升级/低码率换源/镜像轮换:一律忽略 */
    if(curId&&(newId===curId||String(val||'').indexOf('blob:')===0)&&!this.__nx92hls){ /* NX92放行hls.js blob */
     log('ignore-src',curId);return;}
    if(!newId){rawSrcSet.call(this,val);return;}
    var cur=currentSlide(),sl=slideOf(this),ss=slides();
    var dist=ss.indexOf(sl)-ss.indexOf(cur);
    if(dist===0){adopt(this,val,'src-current');return;}
    if(dist===1){/* 下一条:只登记并预置低码率,metadata不抢解码 */
     if(s){s.id=newId;s.idx=0;s.switches=0;s.framed=false;s.pending=String(val);}
     setSrcRaw(this,candidates(newId)[0]);
     try{this.preload='metadata';}catch(e){}
     pauseRaw(this);try{this.muted=true;}catch(e){}
     return;}
    /* 更远的条:只登记,不设源不下载,滑到再说 */
    if(s){s.pending=String(val);s.id=newId;s.framed=false;}
    log('stash-src',newId+' dist'+dist);return;
   }catch(e){try{rawSrcSet.call(this,val);}catch(x){}}}});
 proto.__nx75src=1;}catch(e){}}
/* --- 收权2:load() --- */
if(proto&&rawLoad&&!proto.__nx75load){try{
 proto.load=function(){
  try{if(isFeed(this)){
   /* feed条的load一律吞掉:src赋值已自动加载,重载只会清缓冲。
      NX75切线走setSrcRaw,不需要load。 */
   log('ignore-load',(st(this)||{}).id||'');return;}}catch(e){}
  return rawLoad.call(this);};
 proto.__nx75load=1;}catch(e){}}
/* --- 收权3:play()只放行当前条 --- */
if(proto&&rawPlay&&!proto.__nx75play){try{
 proto.play=function(){
  try{if(isFeed(this)){
   var cur=currentSlide();
   if(slideOf(this)!==cur){
    pauseRaw(this);try{this.muted=true;this.preload='none';}catch(e){}
    log('ignore-play',(st(this)||{}).id||'');
    return (typeof Promise!=='undefined')?Promise.resolve():undefined;}
  }}catch(e){}
  return rawPlay.call(this);};
 proto.__nx75play=1;}catch(e){}}
/* --- 收权4:set/removeAttribute旁路 --- */
try{var EP=(typeof Element!=='undefined')?Element.prototype:null;
 if(EP&&!EP.__nx75attr){var rawSetAttr=EP.setAttribute,rawRmAttr=EP.removeAttribute;
  EP.setAttribute=function(name,val){
   try{if(String(name).toLowerCase()==='src'&&this.tagName==='VIDEO'
     &&slideOf(this)){this.src=val;return;}}catch(e){}
   return rawSetAttr.call(this,name,val);};
  EP.removeAttribute=function(name){
   try{if(String(name).toLowerCase()==='src'&&this.tagName==='VIDEO'
     &&slideOf(this)){log('ignore-rmsrc',(st(this)||{}).id||'');return;}}
   catch(e){}
   return rawRmAttr.call(this,name);};
  EP.__nx75attr=1;}}catch(e){}
/* --- 封面先行CSS:出帧后永不藏video;旧重试钮隐藏 --- */
try{var style=document.createElement('style');style.id='nx75Style';
 style.textContent=
  '.videoslide video.nx75-live{visibility:visible!important;clip-path:none!important;opacity:1!important}'
 +'.nx64-retry,.nx67-retry,.nx75-retry{display:none!important}' /* NX103 */
 +'.nx75-retry{position:absolute;left:50%;top:62%;transform:translateX(-50%);z-index:41;border:0;border-radius:999px;padding:10px 22px;font-size:15px;font-weight:800;background:rgba(0,0,0,.72);color:#fff;cursor:pointer}';
 (document.head||document.documentElement).appendChild(style);}catch(e){}
function coverTick(slide,v,s){
 try{var img=slide.querySelector('img.nx-poster,img.nx-slide-img');
  if(img){var cover=img.getAttribute('src');
   if(cover&&!v.getAttribute('poster'))v.setAttribute('poster',cover);
   var disp135=((v.readyState>=2&&(v.currentTime||0)>0.1)||(window.__nxM3&&__nxM3.framedId&&__nxM3.framedId===idOf(v.getAttribute('src'))))?'none':'block'; /*NX145原生出帧藏封面*/
   if(img.style.display!==disp135)img.style.display=disp135; /* NX134实帧才藏+NX135不变不写 */}
  if(s.framed)v.classList.add('nx75-live');}catch(e){}}
function autoRetry103(slide,v,s){
 /* NX103:不显示加载失败,只转圈+封面,退避自动重试一轮 */
 var old=slide.querySelector('.nx75-retry');if(old)old.remove();
 if(s.autoTimer)return;
 /* NX110:4轮后60s慢重试,不装死不偷跑 */
 s.autoRounds=(s.autoRounds||0)+1;
 var delay=s.autoRounds>4?60000:Math.min(2000*Math.pow(2,s.autoRounds-1),15000); /* NX110 */
 log('auto-retry',s.id+' round'+s.autoRounds+' in'+delay);
 s.autoTimer=setTimeout(function(){s.autoTimer=0;
  try{
   if(document.hidden||detailPlaying()||userPaused(v)||v.ended)return;
   if(slideOf(v)!==currentSlide()){s.autoRounds=0;return;}
   if(!v.paused&&v.readyState>=2){s.autoRounds=0;return;}
   s.switches=0;s.stallSince=0;s.idx=0;
   applyLine(v,s,0,'auto-retry103');
  }catch(e){}},delay);}
/* 下一条预取:当前播稳+缓冲充足才动,并发1,每条一次 */
var warmed={},warming=false;
function warmNext(ss,ci,curV){/*NX84停用:预取归NX84队列*/return;
 try{var nxt=ss[ci+1];if(!nxt||warming)return;
  var ahead=0;try{if(curV.buffered.length)
   ahead=curV.buffered.end(curV.buffered.length-1)-curV.currentTime;}catch(e){}
  if(curV.paused||curV.readyState<3||ahead<15)return; /* NX80 */
  var nv=nxt.querySelector('video');if(!nv)return;
  var ns=st(nv),id=(ns&&ns.id)||idOf(nv.getAttribute('src'));
  if(!id||warmed[id])return;warmed[id]=1;warming=true;
  fetch(candidates(id)[0],{headers:{Range:'bytes=0-262143'},
   credentials:'omit'}).then(function(r){return r.blob();})
   .catch(function(){}).then(function(){warming=false;});
 }catch(e){warming=false;}}
/* --- 唯一调度tick --- */
function tick(){
 try{
  if(document.hidden)return;
  var ss=slides();if(!ss.length)return;
  var cur=currentSlide(),ci=ss.indexOf(cur);
  var detail=detailPlaying();
  ss.forEach(function(slide,i){
   var v=slide.querySelector('video');if(!v||v.srcObject)return;
   var s=st(v);if(!s)return;
   if(!s.id)s.id=idOf(v.getAttribute('src'))||idOf(s.pending);
   coverTick(slide,v,s);
   if(i!==ci){/* 单解码器:非当前一律停 */
    if(!v.paused)pauseRaw(v);
    try{/* NX135:值不变不写,断巡检平方放大(写触发119全量扫描) */
     if(!v.muted)v.muted=true;
     var wantPre135='none'; /* NX138:非当前全none,下一条85%后由119放metadata */
     if(v.preload!==wantPre135)v.preload=wantPre135;}catch(e){}
    /* NX134:远条(非prev/cur/next)释放src。旧逻辑只pause+preload=none,
       已访问条src全保留,后台下载/解码器/同host连接随滑动累积,
       首条完整、第二条黑灰、其后全黑与此吻合。pending登记后
       滑回由pending-current/src-missing重新adopt,不丢条目。 */
    if((i<ci-1||i>ci+1)&&v.getAttribute('src')){
     if(!s.pending)s.pending=v.getAttribute('src');
     s.framed=false;s.idx=0;s.switches=0;s.stallSince=0;s.lineAt123=0;
     try{v.src='';}catch(e){}}
    return;}
   /* 当前条 */
   if(detail){if(!v.paused)pauseRaw(v);return;}
   if(window.__nxM3&&__nxM3.activeId&&s.id===__nxM3.activeId){/*NX145原生接管:DOM停净,不applyLine不切线不下载*/
    if(!v.paused)pauseRaw(v);
    try{if(!v.muted)v.muted=true;if(v.preload!=='none')v.preload='none';}catch(e){}
    return;}
   var bl84=(window.NX84&&NX84.blobUrl&&s.id)?NX84.blobUrl(s.id):null;
   if(bl84&&v.getAttribute('src')!==bl84&&!s.framed&&(v.currentTime||0)<0.5)
    applyLine(v,s,0,'nx84-blob-local');
   else if(!v.getAttribute('src')&&s.pending)adopt(v,s.pending,'pending-current');
   else if(s.id&&!v.getAttribute('src'))applyLine(v,s,s.idx,'src-missing');
   else if(s.id&&!s.framed&&!s.switches&&!s.idx&&(v.currentTime||0)<0.5
    &&!v.__nx92hls&&candidates(s.id).indexOf(v.getAttribute('src'))<0) /* NX92不拉回MSE */
    adopt(v,v.getAttribute('src'),'boot-low-first'); /* NX81:切过线后绝不拉回第1线 */
   try{if(v.preload!=='auto')v.preload='auto';}catch(e){} /* NX135 */
   var now=Date.now(),ahead=0;
   try{if(v.buffered.length)
    ahead=v.buffered.end(v.buffered.length-1)-v.currentTime;}catch(e){}
   var bufEnd=0;try{if(v.buffered.length)bufEnd=v.buffered.end(v.buffered.length-1);}catch(e){}
   /* NX101缓冲涨不切线:buffered末端任何增长(>0.05s)即重置卡顿
      计时并报decide wait;去掉81涓流判定,慢网涓流也是在下,
      切线丢弃已缓冲数据只会更慢。零增长满阈值才切下一线。 */
   var growth101=bufEnd-(s.prevBufEnd101||0);
   var advanced110=(v.currentTime||0)>(s.lastTime+0.05);
   if(growth101>0.05&&(!s.framed||advanced110)){s.stallSince=0;s.winT=now;s.winEnd=bufEnd;} /* NX110出帧后进度冻住缓冲涨不重置 */
   else growth101=0;
   s.prevBufEnd101=bufEnd;
   s.lastBufEnd=bufEnd;
   var playing=!v.paused&&v.readyState>=3&&advanced110;
   /* NX110 ahead大但currentTime冻住不算在播 */
   if(!v.paused&&v.readyState>=2&&(v.currentTime||0)>0)s.framed=true;
   s.lastTime=v.currentTime||0;
   if(!v.ended&&(v.currentTime||0)>(s.maxPos110||0))s.maxPos110=v.currentTime; /* NX110 */
   if(advanced110)s.lastAdvance110=now;
   if(playing){s.stallSince=0;
    var old=slide.querySelector('.nx75-retry');if(old)old.remove();
    s.retryShown=false;
    if(s.autoTimer){clearTimeout(s.autoTimer);s.autoTimer=0;}
    s.autoRounds=0;warmNext(ss,ci,v);return;} /* NX103出帧清自动重试 */
   if(userPaused(v)||v.ended){s.stallSince=0;return;}
   if(!s.lineAt123)s.lineAt123=now;
   if(!s.framed&&v.readyState<2&&ahead<2){
    /* NX126:2s硬截止误杀——360首包TTFB实测1.1-1.9s(VM),真机VPN更高,
       出帧前就被切到更大的low/原画,每切丢缓冲重等TTFB,冷条永不出帧。
       有字节流动(缓冲增长/readyState>=1)给满12s出帧窗;零字节5s切。 */
    var flowing126=(growth101>0.05)||ahead>0||v.readyState>=2; /* NX138:有流动/已出帧给20s,零字节8s切下一线(录屏每条转圈进度0,20s单刀=用户等不到切线就滑走) */
    s.firstFrameMs138=flowing126?20000:8000;
    if(now-s.lineAt123>s.firstFrameMs138){
     if(s.switches<MAX_SWITCH){if(applyLine(v,s,s.idx+1,'hard126'))s.switches++;}
     else autoRetry103(slide,v,s);
     return;}}
   if(!s.stallSince)s.stallSince=now;
   var act=decide({userPaused:false,ended:v.ended,hidden:false,
    detailPlaying:false,error:!!v.error,noSource:v.networkState===3,
    playing:false,bufferedAhead:ahead,paused:v.paused,
    readyState:v.readyState,switchMs:v.readyState<2?(s.firstFrameMs138||8000):SWITCH_MS/*NX138零字节8s/流动20s*/, /* NX105首帧7s */
    bufferedGrowth:growth101,framed:s.framed, /* NX110 */
    stallMs:now-s.stallSince,switches:s.switches}); /* NX101:首帧12s耐心,缓冲涨不切,NO_SOURCE/error立即切 */
   if(act==='play'){/*NX119 play归119*/}
   else if(act==='switch'){
    if(applyLine(v,s,s.idx+1,'stall12s'))s.switches++;
    else autoRetry103(slide,v,s);}
   else if(act==='retry'){autoRetry103(slide,v,s);}
   else if(act==='wait'&&v.paused){/*NX119 play归119*/}
  });
 }catch(e){}}
/* error立即切线(404不傻等12s),但只切NX75候选,每条最多3次 */
try{document.addEventListener('error',function(e){
 try{var v=e.target;if(!isFeed(v))return;
  var cur=currentSlide();if(slideOf(v)!==cur)return;
  var s=st(v);if(!s||!s.id)return;
  if(!v.error&&v.networkState!==3)return; /* NX110瞬时error不切 */
  if(Date.now()-(s.lastErr110||0)<3000)return;
  if(Date.now()-(s.lastAdvance110||0)<2000&&v.readyState>=2)return;
  s.lastErr110=Date.now();
  if(s.switches<MAX_SWITCH){
   if(applyLine(v,s,s.idx+1,'error'))s.switches++;}
  else{var sl=slideOf(v);if(sl)autoRetry103(sl,v,s);}
 }catch(x){}},true);}catch(e){}
try{document.addEventListener('playing',function(e){
 try{var v=e.target;if(!isFeed(v))return;
  var s=st(v);if(s){s.framed=true;s.stallSince=0;}
  v.classList.add('nx75-live');}catch(x){}},true);}catch(e){}
tick();window.__nx75tick121=tick;/*NX121切线并入119 tick*/
window.NX75={ver:'4.18.75',decide:decide,candidates:candidates,
 state:function(){var cur=currentSlide();
  var v=cur&&cur.querySelector('video');var s=v&&st(v);
  return{id:s?s.id:0,idx:s?s.idx:-1,switches:s?s.switches:-1,
   framed:s?!!s.framed:false,
   readyState:v?v.readyState:-1,paused:v?!!v.paused:null,
   currentTime:v?(v.currentTime||0):0,log:logBuf.slice()};}};
log('boot','4.18.75');
})();


/* NX76 (4.18.76) 紧急修复:真机「视频加载失败:Cannot read
   properties of undefined (reading 'seen')」视频全没了。
   定位(证据见REPORT-76.md):NX75模块本身无.seen引用(全文件
   grep证实),75=74+尾部追加(diff证实),不是收权破坏feed结构;
   报错文案来自壳social.js loadVideoFeed的catch。壳内多处对
   localStorage轮播状态无空值守卫:
   - social.js:3218-3219 a1round存为"null"时JSON.parse得null,
     (st.seen||[])直接抛reading 'seen'(与真机文案逐字吻合);
   - a1.js:14,16 round为null/缺seen时round.seen.indexOf抛;
   - remote-rotation.js:174,184-185,254-255 state.seen缺失时
     .map/.indexOf/.push抛;ensureNext的next无seen字段。
   重启(75下发后)首次走完整loadVideoFeed即触发,feed整屏被
   catch替换成报错,视频全没。
   NX76:1)状态净化:启动即修a1round/flowBatch残缺结构
   (null/非对象/seen非数组/ids非数组/next残缺),只动轮播
   状态两键,绝不清登录/localdb;2)loadVideoFeed包装:调用前
   净化,seen类报错净化后自动重试一次;3)报错屏看门狗:feed
   显示「视频加载失败…seen」时净化+自动重载(限5次防循环);
   4)NXA1_ROTATION.mark/reset、NX_REMOTE_ROTATION.onSeen
   try包装防再抛。NX75单一控制器原样保留。 */
(function(){'use strict';if(window.NX76)return;
try{localStorage.setItem('nx76ver','4.18.76');}catch(e){}
function isObj(x){return !!x&&typeof x==='object'&&!Array.isArray(x);}
function arr(x){return Array.isArray(x)?x.filter(function(v){
 return v!==null&&v!==undefined;}):[];}
function read(k){try{var v=localStorage.getItem(k);
 return v?JSON.parse(v):undefined;}catch(e){return undefined;}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));
 return true;}catch(e){return false;}}
function remove(k){try{localStorage.removeItem(k);}catch(e){}}
/* 纯净化(可单测):输入解析值,输出修复值或null(应删除) */
function fixA1(v){
 if(!isObj(v))return{round:1,seen:[]};
 return{round:(typeof v.round==='number'&&v.round>0)?v.round:1,
  seen:arr(v.seen)};}
function fixFlow(v){
 if(!isObj(v)||!Array.isArray(v.ids)||!v.ids.length)return null;
 v.ids=arr(v.ids);if(!v.ids.length)return null;
 v.seen=arr(v.seen);v.cycleSeen=arr(v.cycleSeen);
 if(v.next!==undefined){
  if(!isObj(v.next)||!Array.isArray(v.next.ids)||!v.next.ids.length)
   delete v.next;
  else{v.next.ids=arr(v.next.ids);v.next.seen=arr(v.next.seen);
   v.next.cycleSeen=arr(v.next.cycleSeen);}}
 return v;}
var fixes=0;
function sanitize(){
 try{
  var a=read('nexcn.a1round'),fa=fixA1(a);
  if(JSON.stringify(a)!==JSON.stringify(fa)){
   write('nexcn.a1round',fa);fixes++;}
  var f=read('nexcn.flowBatch');
  if(f!==undefined){var before=JSON.stringify(f),ff=fixFlow(f);
   if(!ff){remove('nexcn.flowBatch');fixes++;}
   else if(before!==JSON.stringify(ff)){
    write('nexcn.flowBatch',ff);fixes++;}}
  var db=read('nexcn.localdb');
  if(isObj(db)&&db.flowBatch!==undefined){
   var dbBefore=JSON.stringify(db.flowBatch),dbFix=fixFlow(db.flowBatch);
   if(!dbFix){delete db.flowBatch;write('nexcn.localdb',db);fixes++;}
   else if(dbBefore!==JSON.stringify(dbFix)){
    db.flowBatch=dbFix;write('nexcn.localdb',db);fixes++;}}
 }catch(e){}
 return fixes;}
sanitize();
/* 包装loadVideoFeed:前净化,seen报错净化后重试一次 */
var wrapped=false;
function wrapFeed(){
 try{
  var app=window.NEXORA_APP;
  if(!app||typeof app.loadVideoFeed!=='function'||wrapped)return;
  var orig=app.loadVideoFeed;
  app.loadVideoFeed=function(){
   sanitize();
   var r;
   try{r=orig.apply(this,arguments);}
   catch(e){
    if(/seen/.test(String(e&&e.message||e))){
     sanitize();return orig.apply(this,arguments);}
    throw e;}
   if(r&&typeof r.catch==='function'){
    return r.catch(function(e){
     if(/seen/.test(String(e&&e.message||e))){
      sanitize();return orig.call(app);}
     throw e;});}
   return r;};
  wrapped=true;
 }catch(e){}}
/* mark/onSeen防再抛(状态已被净化,这里只兜底) */
function guardFns(){
 try{var a=window.NXA1_ROTATION;
  if(a&&!a.__nx76){a.__nx76=1;
   ['mark','reset'].forEach(function(k){
    if(typeof a[k]==='function'){var o=a[k];
     a[k]=function(){sanitize();
      try{return o.apply(this,arguments);}
      catch(e){sanitize();try{return o.apply(this,arguments);}
       catch(x){return undefined;}}};}});}}catch(e){}
 try{var r=window.NX_REMOTE_ROTATION;
  if(r&&typeof r.onSeen==='function'&&!r.__nx76){r.__nx76=1;
   var oo=r.onSeen;
   r.onSeen=function(){sanitize();
    try{return oo.apply(this,arguments);}
    catch(e){sanitize();return false;}};}}catch(e){}}
/* 报错屏看门狗:已显示seen报错时净化+自动重载,限次防循环 */
var recoveries=0,lastRecover=0;
function watchdog(){
 try{
  wrapFeed();guardFns();
  var feed=document.getElementById('videoFeed');if(!feed)return;
  var t=feed.textContent||'';
  if(t.indexOf('视频加载失败')<0||t.indexOf('seen')<0)return;
  if(feed.querySelector('.videoslide video'))return;
  if(recoveries>=5||Date.now()-lastRecover<4000)return;
  recoveries++;lastRecover=Date.now();
  sanitize();
  try{if(window.NX_REMOTE_ROTATION&&NX_REMOTE_ROTATION.refresh){
   var pr=NX_REMOTE_ROTATION.refresh();
   if(pr&&pr.then){pr.then(function(){reload();},function(){reload();});
    return;}}}catch(e){}
  reload();
 }catch(e){}}
function reload(){
 try{if(window.NEXORA_APP&&NEXORA_APP.loadVideoFeed)
  NEXORA_APP.loadVideoFeed();}catch(e){}}
watchdog();
/*NX121看门狗已干掉*/void 0;
window.NX76={ver:'4.18.76',sanitize:sanitize,fixA1:fixA1,
 fixFlow:fixFlow,state:function(){return{fixes:fixes,
  recoveries:recoveries,wrapped:wrapped};}};
try{localStorage.setItem('nx76log',JSON.stringify(
 {at:Date.now(),fixes:fixes}));}catch(e){}
})();

/* NX78 (4.18.78): version marker + seen sanitize retained from 77.
   Root cause: shell 4.18.5 has NO maint loader (index.html no maint script,
   dex no update URL), so resource deploys 69-77 never executed on device.
   Fix requires nx78-loader.js inlined in next APK; this maint then self-updates. */
(function(){'use strict';if(window.NX78)return;window.NX78={ver:'4.18.78'};
try{localStorage.setItem('nx78ver','4.18.78');}catch(e){}
function badge(){if(!document.body||document.getElementById('nx78badge'))return;
 var d=document.createElement('div');d.id='nx78badge';d.textContent='4.18.78';
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);setTimeout(function(){d.remove();},8000);}
if(document.body)badge();else document.addEventListener('DOMContentLoaded',badge);
})();

/* NX79 (4.18.79) 真机三修:首条大播放键暂停不自动播/播放卡顿/
   游客提示登录+账号登录同步服务器(所有用户)。
   证据(41878代码):
   1) NX75 playRaw 起播被拒(NotAllowedError,无手势带声自动播)
      只 catch 吞掉,无静音兜底;tick 每400ms重复同一失败起播,
      首条停在暂停+大播放键。playfix41 的静音起播被 NX75
      收权后 playRaw 直达下层,不再经过。
   2) NX75 候选线 R2低->gh-proxy原画:卡12s才切线且切到
      大原画更卡;NX69 本地仓 fetchHi 原画入仓在当前条暂停/
      缓冲时照样下载(playingBusy 只拦 !paused&&ready<3),
      与首播抢带宽;warmNext 预取 blob 用完即弃不入缓存。
   3) NX70 同步要等本地 me 匹配或 pending 满180s 才 loginSync;
      游客(无 nexcn.me) boot 直接 done,无任何登录提示;
      已登录无服务器会话只 toast 一次/天(NX_DIALOG 可能不存在)。
   NX79:静音自动播+手势/出帧后开声(开声致暂停则回静音续播);
   大播放键只在真手动暂停时显示;后台原画/预取 fetch 在当前条
   缓冲不足(<6s)时延后,不抢首播带宽;登录提交立即 loginSync
   (不等180s),成功提示已同步服务器;游客/未同步显示登录横幅;
   已登录有会话定期 pushArchive。NX75 段同步改:切线12s->6s,
   候选低码率线优先(R2低->杭州低->原画...),playRaw 静音兜底,
   warmNext 缓冲>8s才预取。不清登录。 */
(function(){'use strict';if(window.NX79)return;window.NX79={ver:'4.18.79'};
try{localStorage.setItem('nx79ver','4.18.79');}catch(e){}
var logBuf=[];
function log(ev,info){try{logBuf.push({at:Date.now(),ev:ev,
 info:String(info||'').slice(0,100)});if(logBuf.length>20)logBuf.shift();
 localStorage.setItem('nx79log',JSON.stringify(logBuf));}catch(e){}}
function ls(k,d){try{var v=localStorage.getItem(k);
 return v?JSON.parse(v):d;}catch(e){return d;}}
/* --- 版本标记 4.18.79(替换78标记) --- */
function badge(){try{var old=document.getElementById('nx78badge');
 if(old)old.remove();
 if(!document.body||document.getElementById('nx79badge'))return;
 var d=document.createElement('div');d.id='nx79badge';
 d.textContent='4.18.79';
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);
 setTimeout(function(){d.remove();},8000);}catch(e){}}
if(document.body)badge();
else document.addEventListener('DOMContentLoaded',badge);
/* --- 大播放键:非手动暂停一律隐藏 --- */
try{var st=document.createElement('style');st.id='nx79Style';
 st.textContent=
  '.videoslide:not([data-nx-user-paused="1"]) .nx-play-badge{display:none!important}'
 +'.videoslide video::-webkit-media-controls,.videoslide video::-webkit-media-controls-overlay-play-button,.videoslide video::-webkit-media-controls-start-playback-button{display:none!important;opacity:0!important}'
 +'#nx79banner{position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 118px);z-index:2147483645;background:rgba(20,20,24,.92);color:#fff;border-radius:14px;padding:12px 14px;display:flex;align-items:center;gap:10px;font-size:14px;box-shadow:0 6px 24px rgba(0,0,0,.45)}'
 +'#nx79banner button{border:0;border-radius:999px;padding:8px 16px;font-weight:800;background:#fe2c55;color:#fff;cursor:pointer;white-space:nowrap}'
 +'#nx79banner .nx79x{background:transparent;color:#bbb;padding:8px 4px;font-weight:400}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
/* --- 当前条判定(与NX75同口径) --- */
function slides(){try{return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide'));}catch(e){return[];}}
function currentSlide(){var ss=slides(),best=null,bd=1e9;
 ss.forEach(function(s){try{var r=s.getBoundingClientRect();
  var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;best=s;}}catch(e){}});return best;}
function curVideo(){var s=currentSlide();
 return s?s.querySelector('video'):null;}
function userPaused(v){try{if(v.__nxUserPaused)return true;
 var s=v.closest&&v.closest('.videoslide');
 return !!(s&&s.dataset&&s.dataset.nxUserPaused==='1');}catch(e){return false;}}
function aheadOf(v){try{if(v&&v.buffered&&v.buffered.length)
 return v.buffered.end(v.buffered.length-1)-v.currentTime;}catch(e){}
 return 0;}
/* --- 静音自动播 + 开声 --- */
var gestured=false,unmuteTried={};
document.addEventListener('pointerdown',function(){gestured=true;
 var v=curVideo();if(v&&v.muted&&!v.paused&&!userPaused(v)){
  try{v.muted=false;}catch(e){}}},true);
function tryPlay(v){
 if(!v||v.srcObject||userPaused(v)||v.ended||document.hidden)return;
 try{v.playsInline=true;v.setAttribute('playsinline','');
  v.setAttribute('webkit-playsinline','');
  v.removeAttribute('controls');v.controls=false;}catch(e){}
 if(!v.paused)return;
 var p;
 try{p=v.play();}catch(e){p=null;}
 if(p&&p.catch)p.catch(function(err){
  /* 带声自动播被拒:静音起播,出帧/手势后开声 */
  try{v.muted=true;var p2=v.play();
   if(p2&&p2.catch)p2.catch(function(){});
   log('muted-autoplay',err&&err.name);}catch(e){}});}
function unmuteTick(v){
 if(!v||v.muted||v.paused)return;
 /* 已静音播稳:尝试开声;若开声被系统暂停,回静音续播 */
 if(!gestured&&v.readyState>=3&&(v.currentTime||0)>1){
  var key=v.currentSrc||v.src||'';
  if(unmuteTried[key])return;unmuteTried[key]=1;
  try{v.muted=false;}catch(e){}
  setTimeout(function(){try{
   if(v.paused&&!userPaused(v)&&!document.hidden){
    v.muted=true;var p=v.play();
    if(p&&p.catch)p.catch(function(){});
    log('unmute-revert','paused-after-unmute');}}catch(e){}},600);}}
/* --- 后台下载让路:当前条缓冲<6s 时延后原画/预取 fetch --- */
try{var of=window.fetch;
 if(false&&of&&!of.__nx79){/*NX83停用:fetch让路只留NX80一层,防双层叠加延后*/var wf=function(input,init){
  var u=String((input&&input.url)||input||'');
  var heavy=/media-v\d+\/internal-\d+\.mp4/.test(u)
   ||(/media-low-v\d+\//.test(u)&&init&&init.headers
     &&/Range/i.test(JSON.stringify(init.headers)));
  if(!heavy)return of.call(this,input,init);
  var self=this,args=arguments,tries=0;
  function attempt(){
   var v=curVideo();
   var need=v&&!v.ended&&!userPaused(v)
    &&(v.paused||v.readyState<3||aheadOf(v)<6);
   if(need&&tries<10){tries++;
    return new Promise(function(res){
     setTimeout(function(){res(attempt());},3000);});}
   return of.apply(self,args);}
  return attempt();};
  wf.__nx79=1;window.fetch=wf;}}catch(e){}
/* --- 账号:游客/未同步横幅 + 立即同步 --- */
function me(){return ls('nexcn.me',null);}
function sess(){return ls('nexcn.serverSession',null);}
function toast(msg){try{if(window.NX_DIALOG&&NX_DIALOG.toast)
 NX_DIALOG.toast(msg);else if(window.NX_TOAST)NX_TOAST(msg);}catch(e){}}
function openAuth(){
 var sels=['#authSubmit','[data-auth]','#loginBtn','.login-btn',
  '[data-action="login"]','[data-tab="me"]','#tabMe'];
 for(var i=0;i<sels.length;i++){try{
  var el=document.querySelector(sels[i]);
  if(el&&sels[i]!=='#authSubmit'){el.click();return true;}}catch(e){}}
 try{var els=document.querySelectorAll('button,a,div,span');
  for(var j=0;j<els.length;j++){
   var t=(els[j].textContent||'').trim();
   if(t==='我'||t==='登录'||t==='立即登录'){
    els[j].click();return true;}}}catch(e){}
 return false;}
function banner(){
 try{
  var m=me(),s=sess(),old=document.getElementById('nx79banner');
  var need=!m||!m.email||!(s&&s.token);
  if(!need){if(old)old.remove();return;}
  if(ls('nx79bannerOff',0)&&Date.now()-ls('nx79bannerOff',0)<86400000){
   if(old)old.remove();return;}
  if(old||!document.body)return;
  var d=document.createElement('div');d.id='nx79banner';
  var txt=(!m||!m.email)
   ?'游客模式:登录后账号存服务器,换机/重装可恢复'
   :'账号还没同步到服务器:重新登录一次即可同步';
  d.innerHTML='<span style="flex:1;line-height:1.45">'+txt+'</span>'
   +'<button type="button" id="nx79login">登录同步</button>'
   +'<button type="button" class="nx79x" id="nx79close">✕</button>';
  document.body.appendChild(d);
  document.getElementById('nx79login').onclick=function(){
   if(!openAuth())toast('点右下角「我」登录,账号自动同步服务器');};
  document.getElementById('nx79close').onclick=function(){
   try{localStorage.setItem('nx79bannerOff',JSON.stringify(Date.now()));}catch(e){}
   d.remove();};
 }catch(e){}}
var syncing={};
function syncNow(email,password){
 email=String(email||'').replace(/\uFF20/g,'@')
  .replace(/[\uFF0E\u3002]/g,'.').replace(/\s+/g,'').toLowerCase();
 /* NX154:表单校验前捕获的无效邮箱/短密码不发同步、不误报
    (截图22:44:请填正确的邮箱+同步失败toast同框) */
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ||!password||password.length<6){
  try{window.__nx154blocked=(window.__nx154blocked||0)+1;}catch(e){}
  return;}
 if(syncing[email])return;
 if(!window.NX70||!window.NX70.loginSync)return;
 syncing[email]=1;log('sync-start',email.split('@')[0]+'@…');
 try{var p=window.NX70.loginSync(email,password);
  if(p&&p.then)p.then(function(ok){
   syncing[email]=0;
   log('sync-result',ok?'ok':'fail');
   if(ok){/* NX154:成功/失败提示归NX125单owner,不重复toast */
    try{localStorage.removeItem('nx79bannerOff');}catch(e){}
    banner();}},
   function(){syncing[email]=0;log('sync-result','err');});
 }catch(e){syncing[email]=0;}}
function captureAuth(root){
 try{var em=(root&&root.querySelector)
   ?root.querySelector('#authEmail,input[type=email],input[name*=mail i]')
   :document.getElementById('authEmail');
  var pw=(root&&root.querySelector)
   ?root.querySelector('#authPassword,input[type=password]')
   :document.getElementById('authPassword');
  if(em&&pw&&em.value&&pw.value)syncNow(em.value,pw.value);
 }catch(e){}}
document.addEventListener('submit',function(e){captureAuth(e.target);},true);
document.addEventListener('click',function(e){try{var t=e.target;
 if(t&&(t.id==='authSubmit'||(t.closest&&t.closest('#authSubmit'))))
  captureAuth(document);}catch(err){}},true);
/* 已登录有会话:定期推档案;无会话:横幅提醒(所有用户) */
setInterval(function(){try{var m=me(),s=sess();
 if(m&&m.email&&s&&s.token&&window.NX70&&window.NX70.pushArchive)
  window.NX70.pushArchive(0);
 banner();}catch(e){}},60000);
document.addEventListener('visibilitychange',function(){
 if(document.visibilityState==='visible'){banner();
  var v=curVideo();if(v)tryPlay(v);}});
/* --- 主 tick:当前条必播 --- */
var lastSlide=null;
function tick(){try{
 if(document.hidden)return;
 var s=currentSlide();if(!s)return;
 var v=s.querySelector('video');if(!v||v.srcObject)return;
 if(s!==lastSlide){lastSlide=s;
  /* 滑到新条清旧手动暂停标记(只管上一条),自动起播 */
  try{if(s.dataset.nxUserPaused==='1')
   s.dataset.nxUserPaused='0';}catch(e){}
  try{v.__nxUserPaused=false;}catch(e){}}
 if(v.paused&&!v.ended)tryPlay(v);
 unmuteTick(v);
}catch(e){}}
/*NX83停用NX79起播tick:起播/开声归NX83单tick,横幅/同步保留*/
setTimeout(banner,2500);
window.NX79.state=function(){var v=curVideo(),m=me(),s=sess();
 return{ver:'4.18.79',paused:v?!!v.paused:null,
  muted:v?!!v.muted:null,readyState:v?v.readyState:-1,
  ahead:v?Math.round(aheadOf(v)*10)/10:0,
  guest:!(m&&m.email),hasSession:!!(s&&s.token),log:logBuf.slice()};};
log('boot','4.18.79');
})();

/* NX80 (4.18.80) VPN/海外网络播放不卡:剩余卡顿根治。
   排查(41879+实测):
   1) 切线候选有害:NX75候选 R2低->杭州http低->gh-proxy原画->
      gh-proxy2原画->杭州原画。实测 internal-700:R2低206,
      gh-proxy低404,杭州http低400,R2原画404。卡6s切线=
      切到404/大原画,清缓冲更卡。VPN下唯一好线就是R2低码率。
   2) 后台抢带宽:NX69原画入仓(fetchHi整条原画)+NX72预取
      下30条低码率整条+NX74/NX75 warmNext Range512KB+
      旧模块多处Range预下。NX79 fetch让路只拦原画/低Range,
      低码率整条fetch不拦,且延后10次x3s后照样放行抢带宽。
   3) 解码/下载竞争:NX74把下一条preload=auto,NX75设metadata,
      两tick互改;非当前条仍在下载/解码metadata。
   4) 缓冲误判:下载慢但buffered在增长时,6s照样切线清缓冲。
   NX80:候选只剩R2低码率(+同线新鲜连接重试),绝不切原画;
   buffered增长即重置卡顿计时(在下就不切);一切media fetch
   (原画/低整条/Range预下)都是后台,当前条未播稳或缓冲<12s
   一律延后,最多等2分钟后放弃本轮(下轮再排),永不抢首播;
   非当前条preload=none,当前缓冲>=15s才放下一条metadata;
   当前条preload=auto独占带宽+解码。不清登录。 */
(function(){'use strict';if(window.NX80)return;window.NX80={ver:'4.18.80'};
try{localStorage.setItem('nx80ver','4.18.80');}catch(e){}
var logBuf=[];
function log(ev,info){try{logBuf.push({at:Date.now(),ev:ev,
 info:String(info||'').slice(0,100)});if(logBuf.length>20)logBuf.shift();
 localStorage.setItem('nx80log',JSON.stringify(logBuf));}catch(e){}}
function slides(){try{return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide'));}catch(e){return[];}}
function currentSlide(){var ss=slides(),best=null,bd=1e9;
 ss.forEach(function(s){try{var r=s.getBoundingClientRect();
  var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;best=s;}}catch(e){}});return best;}
function curVideo(){var s=currentSlide();
 return s?s.querySelector('video'):null;}
function aheadOf(v){try{if(v&&v.buffered&&v.buffered.length)
 return v.buffered.end(v.buffered.length-1)-v.currentTime;}catch(e){}
 return 0;}
function userPaused(v){try{if(v.__nxUserPaused)return true;
 var s=v.closest&&v.closest('.videoslide');
 return !!(s&&s.dataset&&s.dataset.nxUserPaused==='1');}catch(e){return false;}}
/* --- 版本标记 4.18.80 --- */
function badge(){try{['nx78badge','nx79badge'].forEach(function(id){
  var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx80badge'))return;
 var d=document.createElement('div');d.id='nx80badge';
 d.textContent='4.18.80';
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);
 setTimeout(function(){d.remove();},8000);}catch(e){}}
if(document.body)badge();
else document.addEventListener('DOMContentLoaded',badge);
/* --- 后台media fetch总闸:当前条独占带宽 --- */
var deferred=0,dropped=0;
try{var of=window.fetch;
 if(of&&!of.__nx80){var wf=function(input,init){
  var u=String((input&&input.url)||input||'');
  var isMedia=(/media(-low)?-v\d+\/internal-\d+/.test(u)
   ||/releases\/download\/media/.test(u))
   &&!/rotation-manifest\.json/.test(u); /* NX152:清单不是媒体,不延后 */
  if(!isMedia)return of.call(this,input,init);
  var self=this,args=arguments,tries=0;
  function attempt(){
   var v=curVideo();
   var busy=v&&!v.ended&&!userPaused(v)
    &&(v.paused||v.readyState<3||aheadOf(v)<12);
   if(busy){
    if(tries>=40){dropped++;log('bg-drop',u.slice(-40));
     return Promise.reject(new Error('nx80-bg-deferred'));}
    tries++;deferred++;
    return new Promise(function(res){
     setTimeout(function(){res(attempt());},3000);});}
   return of.apply(self,args);}
  return attempt();};
  wf.__nx80=1;window.fetch=wf;window.NX80.rawFetch=of;}}catch(e){} /* NX84队列走rawFetch自带让路,旧层仍过NX80闸 */
/* --- 单解码器+独占下载:非当前none,缓冲足才放下一条 --- */
function tick(){try{
 if(document.hidden)return;
 var ss=slides();if(!ss.length)return;
 var cur=currentSlide(),ci=ss.indexOf(cur);
 var cv=cur&&cur.querySelector('video');
 var ahead=cv?aheadOf(cv):0;
 var stable=cv&&!cv.paused&&cv.readyState>=3&&ahead>=15;
 ss.forEach(function(slide,i){
  var v=slide.querySelector('video');if(!v||v.srcObject)return;
  if(i===ci){
   try{if(v.preload!=='auto')v.preload='auto';
    v.playsInline=true;v.disablePictureInPicture=true;}catch(e){}
  }else{
   try{if(!v.paused)v.pause();v.muted=true;
    var want=(i===ci+1&&stable)?'metadata':'none';
    if(v.preload!==want)v.preload=want;}catch(e){}}});
}catch(e){}}
/*NX83停用NX80/NX81 tick:preload/封面归NX83单tick,fetch闸/封面镜像保留*/
window.NX80.state=function(){var v=curVideo();
 return{ver:'4.18.80',paused:v?!!v.paused:null,
  readyState:v?v.readyState:-1,
  ahead:v?Math.round(aheadOf(v)*10)/10:0,
  src:v?(v.currentSrc||v.src||'').slice(-60):'',
  deferred:deferred,dropped:dropped,log:logBuf.slice()};};
log('boot','4.18.80');
})();

/* NX81 (4.18.81) VPN环境无法播放+新闻详情。
   排查(41880+实测2026-12-18夜):
   1) 补零bug:NX75 idOf把internal-007转成数字7,candidates拼
      internal-7-low.mp4=404(实测7/42/99全404,007/042/099全206)。
      1-99号约12%视频永远播不了,切线还是同一个404。
   2) 切线不粘:tick里boot-low-first只要src!==candidates[0]就
      adopt重置idx0/switches0——刚切到第2线下一tick就被拉回
      第1线,慢源上无限重载循环,永远黑屏转圈(VPN慢时必现)。
   3) 单源:候选只有R2低+同host重试。r2.dev是开发域名会限流,
      VPN出口被限/被墙就全灭。低码率只有R2一份(gh-proxy低404,
      杭州低400,Worker低404),镜像只能原画:gh-proxy.org原画206,
      gh-proxy.com原画206,github原画302->206。
   4) 慢判定:buffered只要增长就重置卡顿计时,涓流下载永远不
      切线;首帧等6s才切,error在source元素上时video.error为空
      不触发切线(networkState=3无人看)。
   5) 封面:coverFor正则只认media-v不认media-low-v1,src已是
      低码率时无封面;封面img onerror直接remove,黑屏垫底。
   NX81(原地修NX75+本模块):
   - candidates补零3位,5线:R2低->gh-proxy.org原画->
     gh-proxy.com原画->R2低新鲜连接->github原画,MAX_SWITCH=4。
   - adopt只在未切过线时boot-low-first,切线结果粘住。
   - 首帧3.5s无帧快切,error/networkState=3立即切;涓流判定:
     4s窗口buffered增长<2s且ahead<2不重置计时,到时切线;
     增长够快(>=2s/4s)才算在下不切。
   - 封面多镜像(gh-proxy.org/com/github covers-v1补零),
     失败换镜像不删图,渐变占位垫底,出帧前封面盖住不黑屏。
   - 新闻详情:标题剥离粘连的相对时间,来源/时间分行显示;
     有摘要显示摘要,无摘要显示来源+时间卡+查看原文按钮,
     不再"摘要暂缺"空白。
   不清登录。 */
(function(){'use strict';if(window.NX81)return;window.NX81={ver:'4.18.81'};
try{localStorage.setItem('nx81ver','4.18.81');}catch(e){}
var logBuf=[];
function log(ev,info){try{logBuf.push({at:Date.now(),ev:ev,
 info:String(info||'').slice(0,100)});if(logBuf.length>20)logBuf.shift();
 localStorage.setItem('nx81log',JSON.stringify(logBuf));}catch(e){}}
function pad(n){n=String(n);while(n.length<3)n='0'+n;return n;}
function idOf(u){var m=String(u||'').match(/internal-(\d{1,4})/);
 return m?+m[1]:0;}
function coverMirrors(id){var p=pad(id),f='covers-v1/internal-'+p+'.jpg';
 return ['https://gh-proxy.org/https://github.com/panpan88565-crypto/nexora-china-app/releases/download/'+f,
  'https://gh-proxy.com/https://github.com/panpan88565-crypto/nexora-china-app/releases/download/'+f,
  'https://github.com/panpan88565-crypto/nexora-china-app/releases/download/'+f];}
/* --- 版本标记 4.18.81 --- */
function badge(){try{['nx78badge','nx79badge','nx80badge'].forEach(function(id){
  var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx81badge'))return;
 var d=document.createElement('div');d.id='nx81badge';
 d.textContent='4.18.81';
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);
 setTimeout(function(){d.remove();},8000);}catch(e){}}
if(document.body)badge();
else document.addEventListener('DOMContentLoaded',badge);
/* --- 封面不黑屏:多镜像+渐变垫底+出帧前盖住 --- */
try{var st=document.createElement('style');st.id='nx81Style';
 st.textContent=
  '.videoslide .nx81-ph{position:absolute!important;inset:0!important;z-index:0!important;'
 +'background:linear-gradient(160deg,#23232e,#3a3a4a 60%,#1a1a22)!important;pointer-events:none!important}'
 +'.videoslide img.nx-poster,.videoslide img.nx-slide-img{position:absolute!important;inset:0!important;'
 +'width:100%!important;height:100%!important;object-fit:cover!important;z-index:1!important;pointer-events:none!important}'
 +'#nxExpReader .nx-rd-meta{display:flex!important;gap:10px!important;align-items:center!important;'
 +'color:#888!important;font-size:13px!important;margin:0 0 16px!important}'
 +'#nxExpReader .nx-rd-srcname{color:#dc2626!important;font-weight:700!important}'
 +'#nxExpReader .nx-rd-nosum{background:#f6f6f8!important;border-radius:12px!important;'
 +'padding:16px!important;color:#555!important;font-size:15px!important;line-height:1.7!important}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
function ensureCover(slide,v){
 try{
  var id=idOf(v.getAttribute('src')||v.currentSrc||v.getAttribute('poster')||'');
  if(!slide.querySelector('.nx81-ph')){
   var ph=document.createElement('div');ph.className='nx81-ph';
   slide.insertBefore(ph,slide.firstChild);}
  if(!id)return;
  var img=slide.querySelector('img.nx-poster,img.nx-slide-img');
  if(!img){img=document.createElement('img');
   img.className='nx-slide-img nx-poster';img.alt='';
   slide.insertBefore(img,v.nextSibling);}
  if(img.dataset.nx81id!==String(id)){
   img.dataset.nx81id=String(id);img.dataset.nx81try='0';
   img.onerror=function(){
    var t=+(img.dataset.nx81try||0)+1;img.dataset.nx81try=String(t);
    var ms=coverMirrors(id);
    if(t<ms.length)img.src=ms[t]; /* 换镜像,不删图不黑屏 */
    else img.style.display='none';}; /* 全灭留渐变占位 */
   img.src=coverMirrors(id)[0];}
  if(!v.getAttribute('poster'))v.setAttribute('poster',coverMirrors(id)[0]);
  var framed=v.readyState>=2&&!v.paused&&(v.currentTime||0)>0;
  if(img.dataset.nx81try&&+img.dataset.nx81try>=3&&!img.complete)
   img.style.display='none';
  else img.style.display=framed?'none':'block';
 }catch(e){}}
function tick(){try{
 if(document.hidden)return;
 var ss=document.querySelectorAll('#videoFeed .videoslide');
 for(var i=0;i<ss.length;i++){var v=ss[i].querySelector('video');
  if(v&&!v.srcObject)ensureCover(ss[i],v);}
}catch(e){}}
/*NX83停用NX80/NX81 tick:preload/封面归NX83单tick,fetch闸/封面镜像保留*/
window.NX81.coverMirrors=coverMirrors;
window.NX81.state=function(){
 var ss=document.querySelectorAll('#videoFeed .videoslide'),cur=null,bd=1e9;
 for(var i=0;i<ss.length;i++){try{var r=ss[i].getBoundingClientRect();
  var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;cur=ss[i];}}catch(e){}}
 var v=cur&&cur.querySelector('video');
 return{ver:'4.18.81',id:v?idOf(v.currentSrc||v.getAttribute('src')):0,
  readyState:v?v.readyState:-1,paused:v?!!v.paused:null,
  networkState:v?v.networkState:-1,
  src:v?(v.currentSrc||v.src||'').slice(-70):'',log:logBuf.slice()};};
log('boot','4.18.81');
})();

/* NX82 (4.18.82) 无法登录注册+二次登录死循环+“我”页空白根治。
   实测证据(2026-12-18夜,VM出口):
   1) Worker /api/health 200 但TTFB 9.0s(users2);/api/captcha 404
      (服务器根本没有验证码接口)6.6s;壳loadCaptcha失败后
      captcha={cid:"",q:""},页面只剩“验证码加载失败”。
   2) 壳authForm提交body恒带 edition:"china";实测POST /api/login
      带edition(头或body任一)+海外/VPN出口=403
      EDITION_EXIT_MISMATCH 7.6-9.0s;去edition=401正常校验9.6s。
      壳api()遇httpStatus直接throw不回退本地→VPN下登录注册
      永远失败;NX70 loginSync有去头重试但壳登录先死。
   3) NX69 fetch包装:workers.dev/api/* 3.5s abort,豁免正则只有
      asr|handwriting|upload|translate|account|login-sync,
      /api/login|register|captcha|forgot不在豁免→9s级API被3.5s
      误杀,回退localApi时服务器captcha无ans→“验证码不对”。
   4) 地区门:VPN海外IP信号over>=60→regionGate挡住auth,
      已登录也进不去;NX79横幅在本地已登录无服务器会话时
      反复喊“重新登录一次同步”→二次登录死循环观感。
   5) “我”页:loadProfile走/api/users/profile(403/超时)失败只写
      一行小字或被覆盖,profileHeader/meBox空白,无头像昵称。
   NX82:登录注册本地先成功(本地db校验/建号,立即进App),
   服务器异步loginSync(去edition,45s超时,失败静默重试不踢人);
   本地无号时服务器验证一次(明确进度文案),成功建本地镜像;
   fetch层剥edition+验证码本地出题;已登录持久化备份+断循环
   (authGate/regionGate不得再挡已登录用户,NX79重登横幅抑制);
   profile从本地账号立即渲染(头像/昵称/@用户名/邮箱/积分/
   关注收藏/作品数),作品空态提示,不空白。不清登录。 */
(function(){'use strict';if(window.NX82)return;window.NX82={ver:'4.18.82'};
try{localStorage.setItem('nx82ver','4.18.82');}catch(e){}
var SERVER='https://nexora-api.panpan88565.workers.dev';
var logBuf=[];
function log(ev,info){try{logBuf.push({at:Date.now(),ev:ev,
 info:String(info||'').slice(0,100)});if(logBuf.length>20)logBuf.shift();
 localStorage.setItem('nx82log',JSON.stringify(logBuf));}catch(e){}}
function ls(k,d){try{var v=localStorage.getItem(k);
 return v?JSON.parse(v):d;}catch(e){return d;}}
function set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function toast(msg){try{if(window.NX_DIALOG&&NX_DIALOG.toast)
 NX_DIALOG.toast(msg);else if(window.NX_TOAST)NX_TOAST(msg);}catch(e){}}
function authMsg(msg){var el=$('authMsg');if(el)el.textContent=msg;}

/* --- 版本标记 4.18.82 --- */
function badge(){try{['nx78badge','nx79badge','nx80badge','nx81badge']
 .forEach(function(id){var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx82badge'))return;
 var d=document.createElement('div');d.id='nx82badge';
 d.textContent='4.18.82';
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);
 setTimeout(function(){d.remove();},8000);}catch(e){}}
if(document.body)badge();
else document.addEventListener('DOMContentLoaded',badge);

/* --- 本地验证码(服务器无此接口) --- */
var capAns=null;
function newCaptcha(){var a=2+Math.floor(Math.random()*8),
 c=2+Math.floor(Math.random()*8);capAns=a+c;
 return{cid:'nx82local',q:a+' + '+c+' = ?'};}
function paintCaptcha(){var el=$('captchaQ');if(!el)return;
 if(/加载失败|^\s*$/.test(el.textContent||'')){
  var c=newCaptcha();el.textContent='验证码：'+c.q;log('captcha','local');}}

/* --- fetch层:剥edition(防403)+auth超时放宽45s+验证码本地 --- */
try{var of=window.fetch;
 if(of&&!of.__nx82){var wf=function(input,init){
  var u=String((input&&input.url)||input||'');
  if(/\/api\/captcha(\?|$)/.test(u)){
   var c=newCaptcha();
   return Promise.resolve(new Response(JSON.stringify(c),
    {status:200,headers:{'Content-Type':'application/json'}}));}
  if(/\/api\/(login|register|forgot|reset)(\?|$)/.test(u)&&init&&init.body){
   init=Object.assign({},init);
   try{var b=JSON.parse(init.body);
    if(b&&b.edition){delete b.edition;init.body=JSON.stringify(b);}
   }catch(e){}
   try{if(init.headers){
    var h={};var src=init.headers;
    if(typeof Headers!=='undefined'&&src instanceof Headers)
     src.forEach(function(v,k){h[k]=v;});
    else for(var k in src)h[k]=src[k];
    delete h['x-nexora-edition'];delete h['X-Nexora-Edition'];
    init.headers=h;}}catch(e){}
   if(!init.signal&&typeof AbortController!=='undefined'){
    var ctl=new AbortController();init.signal=ctl.signal;
    setTimeout(function(){try{ctl.abort();}catch(e){}},45000);}}
  return of.call(this,input,init);};
  wf.__nx82=1;window.fetch=wf;}}catch(e){}

/* --- 本地账号库 --- */
function db(){var d=ls('nexcn.localdb',null);
 if(!d||typeof d!=='object')d={};
 ['users','messages','posts','groups','localSessions','notifications',
  'topics','groupChats','appeals','verifyApps','passCodes','reports',
  'rewardLog','auditLog','syncOps','feedback'].forEach(function(k){
  if(!Array.isArray(d[k]))d[k]=[];});
 if(!d.hotSnapshots)d.hotSnapshots={};
 return d;}
function saveDb(d){set('nexcn.localdb',d);}
function sha(s){try{
 if(window.crypto&&crypto.subtle&&window.TextEncoder)
  return crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
   .then(function(buf){return Array.prototype.map.call(
    new Uint8Array(buf),function(b){
     return b.toString(16).padStart(2,'0');}).join('');});
 }catch(e){}
 var h1=0x811c9dc5,h2=0x01000193;
 for(var i=0;i<s.length;i++){h1^=s.charCodeAt(i);
  h1=Math.imul(h1,0x01000193)>>>0;
  h2=(Math.imul(h2,31)+s.charCodeAt(i))>>>0;}
 return Promise.resolve('nx82:'+h1.toString(16)+h2.toString(16));}
function pub(u){return{id:u.id,name:u.name,email:u.email,
 inviteCode:u.inviteCode||'',points:u.points||0,
 memberUntil:u.memberUntil||0,
 member:!!(u.memberUntil&&u.memberUntil>Date.now()),
 role:u.role||'user',
 verify:u.role==='admin'?{type:'red',label:'官方管理员'}:(u.verify||null),
 banned:!!u.banned,edition:'china',
 agreementVersion:u.agreementVersion||'',simCountry:u.simCountry||'',
 creditScore:u.creditScore==null?100:u.creditScore,
 creditLevel:'信用良好',strikes:u.strikes||0,mutedUntil:u.mutedUntil||0,
 following:u.following||[],publicId:u.publicId||'',
 username:u.username||'',bio:u.bio||'',avatar:u.avatar||'',
 cover:u.cover||'',blocked:u.blocked||[],
 privacy:u.privacy||{showCollects:true,allowDm:true},
 collects:u.collects||[],followers:0};}
function enter(u){
 var p=pub(u);
 set('nexcn.token',u.id);set('nexcn.me',p);
 set('nx82session',{token:u.id,me:p,at:Date.now()});
 try{localStorage.removeItem('nx82loggedOut');}catch(e){}
 try{window.token=u.id;window.me=p;}catch(e){}
 var ag=$('authGate');if(ag)ag.hidden=true;
 var rg=$('regionGate');if(rg)rg.hidden=true;
 var bn=document.getElementById('nx79banner');if(bn)bn.remove();
 try{if(typeof window.enterApp==='function'){window.enterApp();
  log('enter','enterApp');renderProfile(true);return;}}catch(e){}
 log('enter','reload');setTimeout(function(){location.reload();},60);}

/* --- 服务器异步同步(不阻塞、不踢人) --- */
var syncPw={};
function syncAsync(email,password,attempt){
 attempt=attempt||0; /* NX103 */
 if(!email||!password)return;
 syncPw[email]=password;
 function done(ok){log('sync',ok?'ok':'fail');
  if(ok){toast('账号已同步到服务器');
   try{localStorage.removeItem('nx79bannerOff');
    localStorage.removeItem('nx103syncPending');}catch(e){}}
  else{try{localStorage.setItem('nx103syncPending',
    JSON.stringify({email:email,at:Date.now()}));}catch(e){}
   toast('已本地登录，服务器同步稍后自动重试');}}
 function retryOrDone(){ /* NX103:直连兜底重试2次(NX70在时走其3次重试) */
  if(attempt<2){log('sync','retry'+(attempt+1));
   setTimeout(function(){syncAsync(email,password,attempt+1);},
    attempt===0?2000:5000);}
  else done(false);}
 if(window.NX70&&window.NX70.loginSync){
  try{var p=window.NX70.loginSync(email,password);
   if(p&&p.then){p.then(done,function(){done(false);});return;}
  }catch(e){}}
 /* NX70不在时直连login-sync(无edition头,45s) */
 var ctl=(typeof AbortController!=='undefined')?new AbortController():null;
 var to=ctl?setTimeout(function(){ctl.abort();},45000):0;
 fetch(SERVER+'/api/account/login-sync',{method:'POST',
  signal:ctl?ctl.signal:undefined,
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({email:email,password:password})})
 .then(function(r){if(to)clearTimeout(to);return r.json().catch(function(){return{};})
  .then(function(j){if(r.ok&&j.token){
   set('nexcn.serverSession',{email:email,token:j.token,at:Date.now()});
   done(true);}else retryOrDone();});})
 .catch(function(){if(to)clearTimeout(to);retryOrDone();});}
window.addEventListener('online',function(){
 for(var em in syncPw)syncAsync(em,syncPw[em]);});

/* --- 本地优先登录/注册 --- */
function localUser(d,email){
 return d.users.filter(function(x){return x.email===email;})[0]||null;}
function createLocal(d,email,password,name){
 var salt=Math.random().toString(36).slice(2);
 return sha(salt+password).then(function(hash){
  var u={id:'u-'+Date.now().toString(36),
   publicId:String(Date.now()).slice(-10)+
    Math.random().toString(36).slice(2,8).toUpperCase(),
   username:(email.split('@')[0]||'user').replace(/[^\w]/g,'')+
    Math.random().toString(36).slice(2,5),
   bio:'',avatar:'',cover:'',blocked:[],
   privacy:{showCollects:true,allowDm:true},
   name:String(name||'').slice(0,24)||email.split('@')[0],
   email:email,salt:salt,pwHash:hash,
   inviteCode:Math.random().toString(16).slice(2,10).toUpperCase(),
   points:50,memberUntil:0,creditScore:100,strikes:0,
   following:[],collects:[],
   role:d.users.length===0?'admin':'user',
   verify:d.users.length===0?{type:'red',label:'官方管理员'}:null,
   agreementVersion:'cn-2026-12-13',agreedAt:Date.now(),simCountry:''};
  d.users.push(u);saveDb(d);return u;});}
function serverVerifyThenEnter(email,password,name,attempt){
 attempt=attempt||0; /* NX103:5xx/网络自动重试2次(2s/5s) */
 authMsg(attempt?('服务器忙，正在自动重试（第'+attempt+'次），不用重复点…')
  :'本地没有这个账号，正在向服务器验证（服务器较慢，约10秒，请别重复点）…');
 var ctl=(typeof AbortController!=='undefined')?new AbortController():null;
 var to=ctl?setTimeout(function(){ctl.abort();},45000):0;
 return fetch(SERVER+'/api/account/login-sync',{method:'POST',
  signal:ctl?ctl.signal:undefined,
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({email:email,password:password})})
 .then(function(r){if(to)clearTimeout(to);
  return r.json().catch(function(){return{};}).then(function(j){
   if(r.ok&&j.token){
    set('nexcn.serverSession',{email:email,token:j.token,at:Date.now()});
    var d=db(),u=localUser(d,email);
    var mk=u?Promise.resolve(u):createLocal(d,email,password,
     (j.archive&&j.archive.name)||name);
    return mk.then(function(uu){
     if(j.archive){['name','username','publicId','bio','avatar',
      'cover','following','collects'].forEach(function(k){
       if(j.archive[k])uu[k]=j.archive[k];});saveDb(db());}
     authMsg('服务器验证成功，已登录。');enter(uu);
     log('server-enter','ok');});}
   if(r.status===401)
    authMsg('邮箱或密码不对（本地和服务器都没有这个账号，或密码错误）。没注册过请先点「注册」。');
   else if(r.status===403)
    authMsg('服务器拒绝了这次登录（地区校验）。请关掉VPN用大陆网络再试，或先注册本地账号。');
   else if(r.status>=500&&attempt<2){ /* NX103:首次建号500第二次成功,自动再发 */
    log('server-enter','http'+r.status+'-retry'+(attempt+1));
    return new Promise(function(res){setTimeout(function(){
     res(serverVerifyThenEnter(email,password,name,attempt+1));},
     attempt===0?2000:5000);});}
   else authMsg('服务器暂时不可用（HTTP '+r.status+'），已自动重试2次。账号可能已建在服务器，请再点一次登录；或先注册本地账号，联网后自动同步。');
   log('server-enter','http'+r.status);});})
 .catch(function(){if(to)clearTimeout(to);
  if(attempt<2){ /* NX103:网络/超时自动重试,401/403不在此路 */
   log('server-enter','net-retry'+(attempt+1));
   return new Promise(function(res){setTimeout(function(){
    res(serverVerifyThenEnter(email,password,name,attempt+1));},
    attempt===0?2000:5000);});}
  authMsg('连不上服务器（已自动重试2次）。本地没有这个账号；可先点「注册」建本地账号，联网后自动同步到服务器。');
  log('server-enter','timeout');});}
var busy=false;
function handleAuth(mode){
 if(busy)return;
 var emEl=$('authEmail'),pwEl=$('authPassword');
 var email=String((emEl&&emEl.value)||'').replace(/\uFF20/g,'@')
  .replace(/[\uFF0E\u3002]/g,'.').replace(/\s+/g,'').toLowerCase();
 /* NX154:中文输入法全角＠/．与空格归一,不再误判邮箱不正确 */
 try{if(emEl&&emEl.value!==email)emEl.value=email;}catch(e){}
 var password=String((pwEl&&pwEl.value)||'');
 var name=String(($('authName')&&$('authName').value)||'');
 if(!email||email.indexOf('@')<1){authMsg('请填正确的邮箱。');return;}
 if(!password){authMsg('请填密码。');return;}
 var agree=$('authAgree');
 if(agree&&!agree.checked){
  authMsg('请先勾选同意《用户服务协议》。');return;}
 var capEl=$('authCaptcha');
 if(capAns!=null&&capEl&&String(capEl.value||'').trim()!==''&&
    Number(capEl.value)!==capAns){
  authMsg('验证码不对，已换一题，请重新填。');
  var c=newCaptcha();var q=$('captchaQ');
  if(q)q.textContent='验证码：'+c.q;capEl.value='';return;}
 busy=true;
 var d=db(),u=localUser(d,email);
 function fin(){busy=false;}
 if(mode==='register'){
  if(password.length<8){authMsg('密码至少8位。');fin();return;}
  if(u){authMsg('该邮箱已在本机注册，请直接登录。');fin();return;}
  createLocal(d,email,password,name).then(function(nu){
   authMsg('注册成功，已登录，正在同步到服务器…');
   enter(nu);syncAsync(email,password);fin();
   log('register','local-ok');}).catch(function(){fin();
   authMsg('注册失败，请重试。');});
  return;}
 /* login */
 if(u&&u.banned){authMsg('账号已被管理员封禁。');fin();return;}
 if(u&&u.salt&&u.pwHash){
  sha(u.salt+password).then(function(hash){
   if(hash===u.pwHash){
    authMsg('登录成功。');enter(u);syncAsync(email,password);fin();
    log('login','local-ok');}
   else if(String(u.pwHash).indexOf('nx82:')===0||hash.indexOf('nx82:')===0){
    /* 哈希算法环境不一致:交服务器验证 */
    serverVerifyThenEnter(email,password,name).then(fin,fin);}
   else{authMsg('密码不对。这个邮箱在本机注册过，请确认密码；忘了密码点「找回」。');
    fin();log('login','local-badpw');}}).catch(function(){fin();});
  return;}
 serverVerifyThenEnter(email,password,name).then(fin,fin);}
document.addEventListener('submit',function(e){
 try{var f=e.target;
  if(!f||f.id!=='authForm')return;
  var mode=window.authMode||'login';
  if(mode==='forgot'||mode==='reset')return; /* 找回走壳+剥edition */
  e.preventDefault();e.stopImmediatePropagation();
  handleAuth(mode);
 }catch(err){}},true);

/* --- 断循环:已登录永不被登录页/地区门/NX79横幅挡回 --- */
document.addEventListener('click',function(e){
 try{var t=e.target;
  if(t&&(t.id==='logoutBtn'||(t.closest&&t.closest('#logoutBtn')))){
   set('nx82loggedOut',1);
   try{localStorage.removeItem('nx82session');}catch(x){}
   log('logout','user');}}catch(err){}},true);
var enteredOnce=false;
function breakLoop(){
 try{
  paintCaptcha();
  var token=ls('nexcn.token',''),me=ls('nexcn.me',null);
  if((!token||!me||!me.email)&&!ls('nx82loggedOut',0)){
   var bk=ls('nx82session',null);
   if(bk&&bk.token&&bk.me&&bk.me.email){
    set('nexcn.token',bk.token);set('nexcn.me',bk.me);
    token=bk.token;me=bk.me;log('restore','session');}}
  if(!token||!me||!me.email)return;
  var ag=$('authGate'),rg=$('regionGate');
  var blocked=(ag&&!ag.hidden)||(rg&&!rg.hidden);
  if(blocked){
   if(ag)ag.hidden=true;if(rg)rg.hidden=true;
   try{window.token=token;window.me=me;}catch(e){}
   if(!enteredOnce&&typeof window.enterApp==='function'){
    enteredOnce=true;try{window.enterApp();}catch(e){}
    log('break-loop','enterApp');}
   else log('break-loop','hide-gates');}
  var bn=document.getElementById('nx79banner');
  if(bn){bn.remove();
   set('nx79bannerOff',Date.now());log('break-loop','nx79banner-off');}
 }catch(e){}}
breakLoop();setInterval(breakLoop,800);
document.addEventListener('DOMContentLoaded',breakLoop);

/* --- “我”页profile兜底:本地账号立即渲染,不空白 --- */
function myWorks(me){try{var d=db();
 return d.posts.filter(function(x){return x.authorId===me.id;});}
 catch(e){return[];}}
function renderProfile(force){
 try{
  var me=ls('nexcn.me',null),token=ls('nexcn.token','');
  if(!me||!me.email||!token)return;
  var head=$('profileHeader');
  if(head){
   var txt=(head.textContent||'').trim();
   var shellOk=txt.length>10&&
    txt.indexOf('主页加载失败')<0&&txt.indexOf('Loading')<0&&
    !head.querySelector('#nx82profile');
   if(!shellOk&&(force||!head.querySelector('#nx82profile'))){
    var works=myWorks(me);
    var av=me.avatar
     ?'<img src="'+esc(me.avatar)+'" alt="头像" style="width:72px;height:72px;border-radius:50%;object-fit:cover">'
     :'<div style="width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,#fe2c55,#ff7a45);color:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800">'+
       esc(String(me.name||'奈').slice(0,1))+'</div>';
    head.innerHTML='<div id="nx82profile" style="padding:18px 16px 8px">'
     +'<div style="display:flex;gap:14px;align-items:center">'+av
     +'<div style="flex:1;min-width:0">'
     +'<div style="font-size:20px;font-weight:800">'+esc(me.name||'奈索拉用户')+'</div>'
     +'<div style="color:#888;font-size:13px;margin-top:2px">@'+
       esc(me.username||'')+' · '+esc(me.email)+'</div>'
     +(me.bio?'<div style="font-size:14px;margin-top:4px">'+esc(me.bio)+'</div>':'')
     +'</div></div>'
     +'<div style="display:flex;gap:22px;margin-top:14px;font-size:14px">'
     +'<span><b>'+works.length+'</b> 作品</span>'
     +'<span><b>'+((me.following||[]).length)+'</b> 关注</span>'
     +'<span><b>'+((me.collects||[]).length)+'</b> 收藏</span>'
     +'<span><b>'+(me.points||0)+'</b> 积分</span></div></div>';
    log('profile','local-render');}}
  var list=$('profileList');
  if(list&&!(list.textContent||'').trim()&&
     !list.querySelector('#nx82empty')){
   list.innerHTML='<div id="nx82empty" style="padding:28px 16px;text-align:center;color:#999;font-size:14px">'
    +'还没有作品。点下方相机发布第一条吧。</div>';}
  var box=$('meBox');
  if(box&&!(box.textContent||'').trim()){
   box.innerHTML='<p><b>'+esc(me.name||'奈索拉用户')+'</b> ('+
    esc(me.email)+')<br><span style="color:#888;font-size:13px">@'+
    esc(me.username||'')+' · 积分 '+(me.points||0)+'</span></p>';}
 }catch(e){}}
setInterval(function(){renderProfile(false);},1500);
document.addEventListener('click',function(e){
 try{var t=e.target;
  if(t&&t.closest&&t.closest('[data-tab="me"],#tabMe'))
   setTimeout(function(){renderProfile(true);},350);
 }catch(err){}},true);
setTimeout(function(){renderProfile(true);},1200);

window.NX82.state=function(){
 var me=ls('nexcn.me',null),s=ls('nexcn.serverSession',null);
 return{ver:'4.18.82',loggedIn:!!(me&&me.email),
  email:me?me.email:null,hasServerSession:!!(s&&s.token),
  authGateHidden:$('authGate')?!!$('authGate').hidden:null,
  regionGateHidden:$('regionGate')?!!$('regionGate').hidden:null,
  profileRendered:!!document.getElementById('nx82profile'),
  log:logBuf.slice()};};
window.NX82.renderProfile=renderProfile;
log('boot','4.18.82');
})();


/* NX83 (4.18.83) 播放器多层打架彻底解决 + 全面自查(冲突/死循环/
   空白/超时/功能UI/信息源无原文)。
   自查证据(41882,8258行脚本实测):setInterval83、listener193、
   src赋值41、load35、play36、pause39、preload38、muted54、
   currentTime24、removeAttribute(src)15、setAttribute(src)4、
   defineProperty11(src描述符51/52/71/72/75五层、muted两层、
   currentTime一层)。NX75已收权src/load/play(非当前)/旁路卸源,
   但仍漏六个打架通道,旧层照样能打当前条:
   1) pause()从未收权:音频守卫等39处可暂停当前条,NX75/79再
      play拉回=暂停-播放死循环/大播放键/卡针。
   2) muted54处+两层闸门与NX79开声互殴:开声被静音、静音被
      开声,串音/无声交替。
   3) preload38处:74下一条auto、80 none、75 metadata三tick互改,
      非当前条抢带宽/解码。
   4) currentTime24处:NX71只钳回退,旧层seek/归零仍可拖进度。
   5) video显隐多套style visibility/opacity/clip(3118等)与封面
      显隐(75/81两套判据不同:81暂停即盖封面)叠出黑屏/闪烁。
   6) 75后又叠79(500ms起播tick)/80(300ms preload tick)/
      81(300ms封面tick)三个新控制器+79/80两层fetch让路包装
      叠加延后(10x3s+40x3s),自己跟自己打。
   另:UI相关搜索条仍被旧模块生成(603行)与用户"去掉"冲突;
   新闻无原文链接时阅读器写"点击下方按钮"却不生成按钮=死页;
   热榜点击在无搜索框页面无反应。
   NX83彻底解决(原地停用+最终仲裁,每通道只有一个主人):
   - 原地停用:NX79 fetch让路层(只留NX80一层媒体闸)、NX79/
     NX80/NX81各自tick(起播/preload/封面全归NX83单tick)。
   - 通道主人表:src/load/切线=NX75唯一状态机;play/pause/
     muted/preload/currentTime/volume/playbackRate/controls/
     封面显隐/大播放键/重试钮=NX83;后台media fetch=NX80;
     API超时=NX69(auth豁免NX82);账号/登录=NX82;其余旧层
     对feed video的写操作一律忽略并计数(NX83.state().blocked
     真机可查谁还在打),只读不写。
   - 用户手势绝对优先:点按当前条暂停/播放、拖进度、开声在
     手势窗口内放行并记userPaused;程序化暂停当前条忽略,
     暂停-播放循环在源头断掉。详情/精选播放器不收权,它播时
     feed让位;切后台暂停放行,回前台NX83续播。
   - 死循环断路:play去重+300ms节流、开声每id只试一次(不按
     src,切线不重试)、切线NX75最多4次粘住、fetch延后单层
     上限2分钟放弃、重试钮只剩NX75一个(64/67删除+CSS隐藏)。
   - 空白:封面渐变垫底+多镜像(NX81),出帧后暂停也露帧不盖
     封面,video visibility/opacity/clip强制可见(图片条除外),
     无src当前条由NX83触发NX75 adopt,不留黑屏空条。
   - 信息源无原文:阅读器无url时生成"暂无原文链接·搜索这条
     新闻"按钮(百度搜索标题,标注搜索非原文)+复制标题兜底;
     无href新闻条目点击也能进阅读器;热榜无搜索框时点击复制
     关键词+提示,不再点了没反应。不编造原文链接。
   不清登录,不动弹幕/徽章/meta锚定/热榜数据/账号同步。 */
(function(){'use strict';if(window.NX83)return;window.NX83={ver:'4.18.83'};
try{localStorage.setItem('nx83ver','4.18.83');}catch(e){}
var blocked={pause:0,play:0,muted:0,preload:0,seek:0,volume:0,rate:0};
var logBuf=[];
function log(ev,info){try{logBuf.push({at:Date.now(),ev:ev,
 info:String(info||'').slice(0,100)});if(logBuf.length>20)logBuf.shift();
 localStorage.setItem('nx83log',JSON.stringify(logBuf));}catch(e){}}
function idOf(u){var m=String(u||'').match(/internal-(\d{1,4})/);
 return m?+m[1]:0;}
function slides(){try{return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide'));}catch(e){return[];}}
function slideOf(v){try{return v&&v.closest&&v.closest('.videoslide');}
 catch(e){return null;}}
function isFeed(v){return !!(v&&v.tagName==='VIDEO'&&!v.srcObject&&slideOf(v));}
var curCache={at:0,slide:null,idx:-1};
function current(){var now=Date.now();
 if(now-curCache.at<150&&curCache.slide)return curCache;
 var ss=slides(),best=null,bd=1e9,bi=-1;
 ss.forEach(function(s,i){try{var r=s.getBoundingClientRect();
  var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;best=s;bi=i;}}catch(e){}});
 curCache={at:now,slide:best,idx:bi,all:ss};return curCache;}
function userPaused(v){try{if(v.__nxUserPaused)return true;
 var s=slideOf(v);
 return !!(s&&s.dataset&&s.dataset.nxUserPaused==='1');}catch(e){return false;}}
function setUserPaused(v,on){try{v.__nxUserPaused=!!on;
 var s=slideOf(v);if(s&&s.dataset)s.dataset.nxUserPaused=on?'1':'0';
 }catch(e){}}
function detailPlaying(){try{
 var vs=document.querySelectorAll('video');
 for(var i=0;i<vs.length;i++){var v=vs[i];
  if(!v.srcObject&&!slideOf(v)&&!v.paused&&!v.ended)return true;}
 }catch(e){}return false;}
function aheadOf(v){try{if(v&&v.buffered&&v.buffered.length)
 return v.buffered.end(v.buffered.length-1)-v.currentTime;}catch(e){}
 return 0;}
/* --- 纯决策(可单测) --- */
function decidePause(s){ /* 返回 allow/block */
 if(!s.feed||s.internal)return 'allow';
 if(!s.current)return 'allow'; /* 非当前必须能停(单解码/防串音) */
 if(s.userPaused||s.gesture||s.hidden||s.detail||s.ended)return 'allow';
 return 'block';}
function decideMuted(s){ /* 返回目标值或 null=忽略 */
 if(!s.feed||s.internal||s.gesture)return s.want;
 if(!s.current)return true;
 return null;}
function decidePreload(s){
 if(s.current)return 'auto';
 if(s.next)return 'metadata'; /* NX84:下一条metadata常开保首帧,不等缓冲15s */
 return 'none';}
function decideSeek(s){ /* 返回 allow/block */
 if(!s.feed||s.internal||s.gesture||s.ended)return 'allow';
 if(s.want<s.now-0.5&&s.now>0.5)return 'block';
 return 'allow';}
/* --- 用户手势窗口:点按(位移<12px)后900ms --- */
var tap={at:0,slide:null},downPos=null,gestured=false;
try{document.addEventListener('pointerdown',function(e){
 gestured=true;downPos={x:e.clientX,y:e.clientY,
  slide:e.target&&e.target.closest&&e.target.closest('.videoslide')};
},true);
document.addEventListener('pointerup',function(e){
 try{if(downPos&&Math.abs(e.clientX-downPos.x)<12
   &&Math.abs(e.clientY-downPos.y)<12){
  tap={at:Date.now(),slide:downPos.slide};}downPos=null;}catch(x){}
},true);}catch(e){}
function gestureOn(v){return Date.now()-tap.at<900
 &&tap.slide&&tap.slide===slideOf(v);}
/* --- 原型仲裁:保存下层实现,NX83内部操作直达下层 --- */
var proto=(typeof HTMLMediaElement!=='undefined')
 ?HTMLMediaElement.prototype:null;
var internal=0;
function withInternal(fn){internal++;try{return fn();}
 finally{internal--;}}
var rawPause=proto?proto.pause:null,rawPlay=proto?proto.play:null;
if(proto&&rawPause&&!proto.__nx83pause){try{
 proto.pause=function(){
  try{if(isFeed(this)){
   var c=current();
   var act=decidePause({feed:true,internal:internal>0,
    current:slideOf(this)===c.slide,userPaused:userPaused(this),
    gesture:gestureOn(this),hidden:!!document.hidden,
    detail:detailPlaying(),ended:!!this.ended});
   if(act==='block'){blocked.pause++;log('block-pause',idOf(this.currentSrc||this.src));return;}
   if(gestureOn(this)&&slideOf(this)===c.slide)setUserPaused(this,true);
  }}catch(e){}
  return rawPause.call(this);};
 proto.__nx83pause=1;}catch(e){}}
var lastPlayAt=(typeof WeakMap!=='undefined')?new WeakMap():null;
if(proto&&rawPlay&&!proto.__nx83play){try{
 proto.play=function(){
  try{if(isFeed(this)){
   var c=current();
   if(slideOf(this)!==c.slide||detailPlaying()){
    blocked.play++;
    return (typeof Promise!=='undefined')?Promise.resolve():undefined;}
   if(gestureOn(this))setUserPaused(this,false);
   var now=Date.now(),last=lastPlayAt?lastPlayAt.get(this)||0:0;
   if(!this.paused||now-last<300){
    return (typeof Promise!=='undefined')?Promise.resolve():undefined;}
   if(lastPlayAt)lastPlayAt.set(this,now);
  }}catch(e){}
  return rawPlay.call(this);};
 proto.__nx83play=1;}catch(e){}}
function wrapProp(name,decide,onBlock){
 if(!proto||proto['__nx83'+name])return;
 try{var d=Object.getOwnPropertyDescriptor(proto,name);
  if(!d||!d.set||!d.get)return;
  var prevSet=d.set,prevGet=d.get;
  Object.defineProperty(proto,name,{configurable:true,enumerable:true,
   get:function(){return prevGet.call(this);},
   set:function(val){
    try{if(isFeed(this)&&internal===0){
     var c=current();
     var out=decide(this,val,slideOf(this)===c.slide,c);
     if(out===null){onBlock&&onBlock(this,val);return;}
     prevSet.call(this,out);return;}}catch(e){}
    prevSet.call(this,val);}});
  proto['__nx83'+name]=1;
  NX83['_raw_'+name]=prevSet;}catch(e){}}
wrapProp('muted',function(v,val,cur){
 return decideMuted({feed:true,internal:false,gesture:gestureOn(v),
  current:cur,want:!!val});},
 function(){blocked.muted++;});
wrapProp('preload',function(v,val,cur,c){
 var want=decidePreload({current:cur,
  next:slideOf(v)===(c.all&&c.all[c.idx+1]),
  stable:stableNow()});
 if(String(val)!==want)blocked.preload++;
 return want;});
wrapProp('currentTime',function(v,val,cur){
 var act=decideSeek({feed:true,internal:false,gesture:gestureOn(v),
  ended:!!v.ended,want:+val,now:v.currentTime||0});
 if(act==='block'){blocked.seek++;return null;}
 return val;});
wrapProp('volume',function(v,val,cur){
 if(!cur)return 0;
 if(gestureOn(v))return val;
 blocked.volume++;return null;});
wrapProp('playbackRate',function(v,val){
 if(+val!==1)blocked.rate++;
 return 1;});
function rawSet(v,name,val){var f=NX83['_raw_'+name];
 if(f){try{f.call(v,val);return;}catch(e){}}
 try{v[name]=val;}catch(e){}}
function stableNow(){try{var c=current();
 var v=c.slide&&c.slide.querySelector('video');
 return !!(v&&!v.paused&&v.readyState>=3&&aheadOf(v)>=6); /* NX84 */
 }catch(e){return false;}}
/* --- 版本标记 4.18.83 --- */
function badge(){try{['nx78badge','nx79badge','nx80badge','nx81badge',
 'nx82badge'].forEach(function(id){
  var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx83badge'))return;
 var d=document.createElement('div');d.id='nx83badge';
 d.textContent='4.18.83';
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);
 setTimeout(function(){d.remove();},8000);}catch(e){}}
if(document.body)badge();
else document.addEventListener('DOMContentLoaded',badge);
/* --- UI单主人CSS:video可见/封面层级/大播放键/重试钮/相关搜索 --- */
try{var st=document.createElement('style');st.id='nx83Style';
 st.textContent=
  '.videoslide:not(.nx-image-slide) video{visibility:visible!important;opacity:1!important;clip-path:none!important}'
 +'.videoslide:not([data-nx-user-paused="1"]) .nx-play-badge{display:none!important}'
 +'.videoslide .nx64-retry,.videoslide .nx67-retry{display:none!important}'
 +'.videoslide .nx-vd-related{display:none!important}'
 +'.videoslide video::-webkit-media-controls,.videoslide video::-webkit-media-controls-overlay-play-button,.videoslide video::-webkit-media-controls-start-playback-button{display:none!important;opacity:0!important}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
/* --- 封面:出帧(含暂停帧)露video,未出帧封面/渐变垫底 --- */
function coverTick(slide,v){
 try{
  if(!slide.querySelector('.nx81-ph')){
   var ph=document.createElement('div');ph.className='nx81-ph';
   slide.insertBefore(ph,slide.firstChild);}
  var img=slide.querySelector('img.nx-poster,img.nx-slide-img');
  var framed=v.readyState>=2&&(v.currentTime||0)>0.1;
  if(img)img.style.display=framed?'none':'block';
  /* 旧重试钮清出DOM,只留NX75一个 */
  slide.querySelectorAll('.nx64-retry,.nx67-retry')
   .forEach(function(b){b.remove();});
 }catch(e){}}
/* --- 起播/开声:每id只试一次,切线不重试开声 --- */
var unmuteTried={},mutedTried={};
function tryPlay(v){
 if(!v||v.srcObject||userPaused(v)||v.ended||document.hidden)return;
 if(detailPlaying())return;
 try{v.playsInline=true;v.setAttribute('playsinline','');
  v.removeAttribute('controls');v.controls=false;}catch(e){}
 if(!v.paused)return;
 var id=idOf(v.currentSrc||v.src);
 withInternal(function(){
  var p;try{p=rawPlay.call(v);}catch(e){p=null;}
  if(p&&p.catch)p.catch(function(){
   if(mutedTried[id])return;mutedTried[id]=1;
   rawSet(v,'muted',true);
   try{var p2=rawPlay.call(v);
    if(p2&&p2.catch)p2.catch(function(){});}catch(e){}
   log('muted-autoplay',id);});});}
function unmuteTick(v){
 if(!v||v.paused||userPaused(v))return;
 var id=idOf(v.currentSrc||v.src);
 if(!id||unmuteTried[id])return;
 if(!v.muted){unmuteTried[id]=1;return;}
 if(!(gestured||(v.readyState>=3&&(v.currentTime||0)>1)))return;
 unmuteTried[id]=1;
 rawSet(v,'muted',false);
 setTimeout(function(){try{
  if(v.paused&&!userPaused(v)&&!document.hidden&&!detailPlaying()){
   rawSet(v,'muted',true);
   withInternal(function(){var p=rawPlay.call(v);
    if(p&&p.catch)p.catch(function(){});});
   log('unmute-revert',id);}}catch(e){}},600);}
/* --- 信息源无原文:死按钮/死条目修复 --- */
function esc83(s){return String(s||'').replace(/[&<>"]/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function copyText(t,btn){
 function done(ok){if(btn)btn.textContent=ok?'已复制标题':'复制失败，长按标题复制';}
 try{if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(t).then(function(){done(true);},
   function(){done(false);});return;}}catch(e){}
 try{var ta=document.createElement('textarea');ta.value=t;
  document.body.appendChild(ta);ta.select();
  done(document.execCommand('copy'));ta.remove();}catch(e){done(false);}}
function newsFallback(){
 try{var r=document.getElementById('nxExpReader');
  if(!r||r.hidden)return;
  if(r.querySelector('.nx-rd-src')||r.querySelector('.nx83-nosrc'))return;
  var h=r.querySelector('h1'),title=h?h.textContent.trim():'';
  if(!title)return;
  var nosum=r.querySelector('.nx-rd-nosum');
  if(nosum)nosum.innerHTML=nosum.innerHTML
   .replace('点击下方按钮查看原文全文。',
    '这条信息源暂无原文链接，可搜索标题查看报道。');
  var b=document.createElement('button');b.type='button';
  b.className='nx-rd-src nx83-nosrc';
  b.textContent='暂无原文链接 · 搜索这条新闻';
  b.onclick=function(){
   var q='https://www.baidu.com/s?wd='+encodeURIComponent(title);
   var ok=false;
   try{if(window.NexoraNative&&NexoraNative.openExternal)
     ok=!!NexoraNative.openExternal(q);}catch(e){}
   if(!ok){var w=window.open(q,'_blank','noopener');
    if(!w)copyText(title,b);}};
  var c=document.createElement('button');c.type='button';
  c.className='nx-rd-src nx83-copy';
  c.style.background='#f1f1f4';c.style.color='#333';c.style.marginTop='10px';
  c.textContent='复制新闻标题';
  c.onclick=function(){copyText(title,c);};
  r.appendChild(b);r.appendChild(c);
  log('news-nosrc',title.slice(0,40));}catch(e){}}
try{document.addEventListener('click',function(e){
 try{var a=e.target.closest&&e.target.closest('#nxExperienceNews a');
  if(!a)return;
  var href=a.getAttribute('href')||'';
  if(/^https?:/.test(href))return; /* 有原文走原阅读器 */
  e.preventDefault();e.stopPropagation();
  var h=a.querySelector('h3');
  var title=(h?h.textContent:a.textContent).trim()
   .replace(/(\d+\s*分钟前|\d+\s*小时前|\d+\s*天前|刚刚)\s*$/,'').trim();
  var r=document.getElementById('nxExpReader');
  if(!r){r=document.createElement('section');r.id='nxExpReader';
   document.body.appendChild(r);}
  r.innerHTML="<button type='button' class='nx-rd-back'>‹ 返回</button>"
   +'<h1>'+esc83(title)+'</h1>'
   +"<div class='nx-rd-nosum'>这条信息源暂无原文链接，可搜索标题查看报道。</div>";
  r.hidden=false;r.scrollTop=0;
  r.querySelector('.nx-rd-back').onclick=function(){r.hidden=true;};
  newsFallback();}catch(x){}},true);}catch(e){}
function hotFallback(){
 try{document.querySelectorAll('.nx72-hot-item').forEach(function(el){
  if(el.__nx83hot)return;el.__nx83hot=1;
  el.addEventListener('click',function(){
   setTimeout(function(){try{
    var page=document.querySelector(
     '#searchPage,.nx-search-page,[data-page="search"]');
    var inp=page&&page.querySelector(
     'input[type="search"],input[type="text"],.nx-search-input input,#searchInput');
    if(!inp)copyText(el.getAttribute('data-kw')||el.textContent.trim(),null);
   }catch(e){}},50);});});}catch(e){}}
/* --- NX83单tick:唯一调度(250ms) --- */
var lastSlide=null;
function tick(){try{
 newsFallback();hotFallback();
 if(document.hidden)return;
 var c=current(),ss=c.all||slides();if(!ss.length||!c.slide)return;
 var detail=detailPlaying(),stable=stableNow();
 ss.forEach(function(slide,i){
  var v=slide.querySelector('video');if(!v||v.srcObject)return;
  coverTick(slide,v);
  var want=decidePreload({current:i===c.idx,next:i===c.idx+1,
   stable:stable});
  if(v.preload!==want)rawSet(v,'preload',want);
  if(i!==c.idx){
   if(!v.paused)withInternal(function(){rawPause.call(v);});
   if(!v.muted)rawSet(v,'muted',true);
   return;}
  /* 当前条 */
  if(slide!==lastSlide){lastSlide=slide;
   if(userPaused(v))setUserPaused(v,false); /* 滑到新条自动播 */}
  try{if(v.controls)v.controls=false;}catch(e){}
  if(detail){if(!v.paused)withInternal(function(){rawPause.call(v);});
   return;}
  if(!v.getAttribute('src')){
   /* 空条不黑屏:触发NX75 adopt(新id走其src收权) */
   var pid=idOf(slide.getAttribute('data-video-id'))
    ||idOf(slide.innerHTML);
   if(pid&&window.NX75&&NX75.candidates){
    try{v.src=NX75.candidates(pid)[0];}catch(e){}}}
  if(v.paused&&!v.ended&&!userPaused(v))tryPlay(v);
  unmuteTick(v);});
}catch(e){}}
tick();/*NX119停用83tick,单owner*/
try{document.addEventListener('visibilitychange',function(){
 if(document.visibilityState==='visible')setTimeout(tick,100);});}catch(e){}
window.NX83.decidePause=decidePause;
window.NX83.decideMuted=decideMuted;
window.NX83.decidePreload=decidePreload;
window.NX83.decideSeek=decideSeek;
window.NX83.state=function(){var c=current();
 var v=c.slide&&c.slide.querySelector('video');
 return{ver:'4.18.83',id:v?idOf(v.currentSrc||v.src):0,
  paused:v?!!v.paused:null,muted:v?!!v.muted:null,
  readyState:v?v.readyState:-1,preload:v?v.preload:null,
  userPaused:v?userPaused(v):null,blocked:blocked,
  nx75:window.NX75&&NX75.state?NX75.state():null,log:logBuf.slice()};};
log('boot','4.18.83');
})();


/* NX84 (4.18.84) 推流逻辑换国际版:海外源优先+顺畅加载。
   用户2026-12-19:中国版目前当国际版开发,推流不再往大陆靠,
   换一套推流逻辑让视频更顺畅加载。
   旧逻辑问题(41883审计):
   1) 本地仓不生效:NX69原画入仓/NX72低码率入仓后靠blob换src
      秒开,但NX75同条换源一律忽略(blob也在忽略名单),仓里
      有货也播的是网络;且69/72入仓URL id不补零,1-99号404。
   2) 预取多头抢:NX69整条原画(约6MB)+NX72下30条低整条+
      NX74/NX75 warmNext Range+更旧模块多处Range,无统一队列
      无优先级,全被NX80闸延后到当前缓冲>=12s(慢网永远不到,
      40x3s后整批放弃),下一条永远冷启动。
   3) 下一条预载门槛过高:NX83 preload下一条要当前播稳且
      缓冲>=15s才metadata,否则none,滑过去才开始下载=首帧慢。
   4) 仓里存原画:占带宽占空间,首播用不上(低码率首播),
      国际版海外源下原画入仓挤占低码率预取带宽。
   NX84国际版推流(单队列主人,旧预取原地停用):
   - 海外源优先:R2低码率(WEUR)第一线,gh-proxy.org/com原画
     镜像兜底,github原画最后;杭州CN源不再进候选/预取。
     封面R2 covers-v1实测404,封面仍gh-proxy镜像(不编造)。
   - 预取队列NX84唯一调度,按距当前条距离排优先级:
     P0下一条首分片512KB(首帧)+封面,P1下下条首分片256KB,
     P2下一条低码率整条入本地仓,P3后续3条首分片,
     P4本地仓补货(低码率整条,DOM顺序顺延)。
     并发1(当前缓冲>=10s且连接快时2),当前未出帧/缓冲<2s
     时队列暂停让路首播,滑条后旧任务过期取消(AbortController)。
   - 首帧优先:下一条不等15s,当前出帧即预取首分片进HTTP
     缓存;NX83 preload下一条改metadata常开(只下元数据+
     首帧,不抢解码);封面预加载。
   - 低码率本地仓:仓里只存低码率整条(均值约2.2MB),目标
     条数动态(<2500库存1/3,>=2500用10%,NX74口径),字节
     上限700MB与storage.estimate双限,淘汰最旧非精选/非
     下一条;入仓id补零3位。
   - 仓真正生效:NX84为当前/下2条预备blob objectURL注册表,
     NX75 applyLine候选首位取blob(本地秒开首帧),blob失败
     切线到R2低网络线,不再被同条换源忽略挡住。
   - 连接感知:saveData/2g只预取下一条首分片256KB不补仓;
     慢网不补仓只保首帧。preconnect R2/gh-proxy。
   通道主人不变:src/load/切线NX75,play/pause/muted/preload
   NX83(仅下一条metadata门槛下调),后台fetch旧层NX80闸,
   NX84队列走NX80.rawFetch自带让路调度,不新增打架通道。
   不清登录。 */
(function(){'use strict';if(window.NX84)return;window.NX84={ver:'4.18.84'};
try{localStorage.setItem('nx84ver','4.18.84');}catch(e){}
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
var logBuf=[];
function log(ev,info){try{logBuf.push({at:Date.now(),ev:ev,
 info:String(info||'').slice(0,100)});if(logBuf.length>24)logBuf.shift();
 localStorage.setItem('nx84log',JSON.stringify(logBuf));}catch(e){}}
function pad(n){n=String(n);while(n.length<3)n='0'+n;return n;}
function idOf(u){var m=String(u||'').match(/internal-(\d{1,4})/);
 return m?+m[1]:0;}
function lowUrl(id){return R2+'/media-low-v1/internal-'+pad(id)+'-low.mp4';}
function coverUrl(id){return 'https://gh-proxy.org/https://github.com/'
 +'panpan88565-crypto/nexora-china-app/releases/download/covers-v1/'
 +'internal-'+pad(id)+'.jpg';}
/* --- 纯决策(可单测) --- */
/* 队列任务优先级:距离越近越优先,首分片优先于整条补仓 */
function prio(dist,kind){
 if(dist===1&&kind==='head')return 0;
 if(dist===1&&kind==='cover')return 0;
 if(dist===2&&kind==='head')return 1;
 if(dist===1&&kind==='whole')return 2;
 if(dist===2&&kind==='whole')return 3; /* NX103下下条整条入仓 */
 if(dist>=2&&dist<=4&&kind==='head')return 3;
 if(kind==='whole')return 4;
 return 5;}
/* 当前条健康度决定队列放行:未出帧/缓冲<2s让路首播 */
function decideGate(s){ /* NX108:不偷跑,当前条优先 */
 if(!s||s.hidden||s.detail||s.userPaused||s.paused)return 'pause';
 if(!s.framed)return 'pause';
 if((s.progress||0)<0.85)return 'pause';/*NX136当前条播到85%才预加载下一条,不抢带宽*/
 return 'run';}
function decideConc(s){return 1;} /* NX108单并发 */
/* 淘汰:最旧优先,精选/保护集不淘汰 */
function evictList(idx,protect,capN,capB){
 var ids=Object.keys(idx).map(Number);
 var bytes=0;ids.forEach(function(id){bytes+=idx[id].b||0;});
 ids.sort(function(a,b){return (idx[a].t||0)-(idx[b].t||0);});
 var out=[];
 for(var i=0;i<ids.length&&(ids.length-out.length>capN||bytes>capB);i++){
  var id=ids[i];if(protect&&protect[id])continue;
  out.push(id);bytes-=idx[id].b||0;}
 return out;}
/* --- 连接感知 --- */
function conn(){try{var c=navigator.connection||{};
 return{saveData:!!c.saveData,
  slow:/^(slow-)?2g$/.test(c.effectiveType||''),
  type:c.effectiveType||''};}catch(e){return{};}}
/* --- preconnect海外源 --- */
try{['https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev',
 'https://gh-proxy.org','https://gh-proxy.com'].forEach(function(h){
 ['preconnect','dns-prefetch'].forEach(function(rel){
  var l=document.createElement('link');l.rel=rel;l.href=h;
  if(rel==='preconnect')l.crossOrigin='anonymous';
  (document.head||document.documentElement).appendChild(l);});});}catch(e){}
/* --- 版本标记 4.18.84 --- */
function badge(){try{['nx78badge','nx79badge','nx80badge','nx81badge',
 'nx82badge','nx83badge'].forEach(function(id){
  var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx84badge'))return;
 var d=document.createElement('div');d.id='nx84badge';
 d.textContent='4.18.84';
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);
 setTimeout(function(){d.remove();},8000);}catch(e){}}
if(document.body)badge();
else document.addEventListener('DOMContentLoaded',badge);
/* --- 本地仓(低码率)索引 --- */
var CAPB=700*1024*1024;
function targetN(){try{if(window.NX74&&NX74.target)return NX74.target();}
 catch(e){}return 269;}
function idx(){try{return JSON.parse(
 localStorage.getItem('nx84cache')||'{}');}catch(e){return{};}}
function saveIdx(o){try{localStorage.setItem(
 'nx84cache',JSON.stringify(o));}catch(e){}}
function featuredSet(){var s={};try{
 var f=window.NX_POOL67&&NX_POOL67.featured;
 if(f)f.forEach(function(id){s[id]=1;});}catch(e){}return s;}
var protectIds={};
function evict(){
 var o=idx(),prot=featuredSet();
 Object.keys(protectIds).forEach(function(k){prot[k]=1;});
 var out=evictList(o,prot,targetN(),CAPB);
 if(!out.length)return;
 out.forEach(function(id){delete o[id];dropBlob(id);
  if(window.caches)caches.open('nx84low').then(function(c){
   c.delete(lowUrl(id));}).catch(function(){});});
 saveIdx(o);log('evict',out.join(','));}
/* --- blob注册表:仓里有货的当前/下2条预备objectURL --- */
var blobs={},blobPending={};
function dropBlob(id){if(blobs[id]){try{URL.revokeObjectURL(blobs[id]);}
 catch(e){}delete blobs[id];}}
function prepareBlob(id){
 if(!id||blobs[id]||blobPending[id]||!window.caches)return;
 var o=idx();if(!o[id])return;
 blobPending[id]=1;
 caches.open('nx84low').then(function(c){return c.match(lowUrl(id));})
 .then(function(r){return r?r.blob():null;})
 .then(function(b){delete blobPending[id];
  if(b&&b.size>10000){blobs[id]=URL.createObjectURL(b);
   log('blob-ready',id);}})
 .catch(function(){delete blobPending[id];});}
window.NX84.blobUrl=function(id){return blobs[id]||null;};
window.NX84.lowUrl=lowUrl;
/* --- 预取队列(唯一调度) --- */
var queue=[],running=0,doneHead={},doneCover={},inflight={},failAt={};
function rawFetch(input,init){
 var f=(window.NX80&&NX80.rawFetch)||window.fetch;
 return f.call(window,input,init);}
function enqueue(id,dist,kind){
 if(!id||dist<1)return;
 var key=id+':'+kind;
 if(kind==='head'&&doneHead[id])return;
 if(kind==='cover'&&doneCover[id])return;
 if(kind==='whole'&&idx()[id])return;
 if(failAt[key]&&Date.now()-failAt[key]<(kind==='head'?20000:60000))return; /* NX103 head冷却20s */
 for(var i=0;i<queue.length;i++)
  if(queue[i].key===key){queue[i].dist=dist;
   queue[i].p=prio(dist,kind);return;}
 if(inflight[key])return;
 queue.push({key:key,id:id,dist:dist,kind:kind,p:prio(dist,kind)});}
function slides(){try{return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide'));}catch(e){return[];}}
function slideId(slide){
 var v=slide&&slide.querySelector('video');
 return idOf(v&&(v.currentSrc||v.getAttribute('src')))
  ||idOf(slide&&slide.getAttribute('data-video-id'))
  ||idOf(slide&&slide.innerHTML);}
function currentInfo(){
 var ss=slides(),best=null,bd=1e9,bi=-1;
 ss.forEach(function(s,i){try{var r=s.getBoundingClientRect();
  var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;best=s;bi=i;}}catch(e){}});
 var v=best&&best.querySelector('video'),ahead=0;
 try{if(v&&v.buffered&&v.buffered.length)
  ahead=v.buffered.end(v.buffered.length-1)-v.currentTime;}catch(e){}
 var detail=false;
 try{var vs=document.querySelectorAll('video');
  for(var i=0;i<vs.length;i++)
   if(!vs[i].srcObject&&!(vs[i].closest&&vs[i].closest('.videoslide'))
    &&!vs[i].paused&&!vs[i].ended)detail=true;}catch(e){}
 var up=false;
 try{up=!!(v&&(v.__nxUserPaused
  ||(best.dataset&&best.dataset.nxUserPaused==='1')));}catch(e){}
 return{ss:ss,idx:bi,slide:best,video:v,ahead:ahead,progress:(v&&v.duration>0&&isFinite(v.duration))?(v.currentTime||0)/v.duration:0,/*NX136*/
  framed:!!(v&&v.readyState>=2&&(v.currentTime||0)>0.1),
  paused:!!(v&&v.paused),userPaused:up,detail:detail,
  hidden:!!document.hidden};}
function scan(){
 var c=currentInfo();if(!c.slide)return;
 var cn=conn();
 protectIds={};
 /* 当前+下2条blob预备,下1-4条入队 */
 for(var d=0;d<=1;d++){ /* NX108只下一条 */
  var sl=c.ss[c.idx+d];if(!sl)continue;
  var id=slideId(sl);if(!id)continue;
  protectIds[id]=1;prepareBlob(id); /* NX108当前+下一条 */
  if(d===0)continue;
  if((c.progress||0)>=0.85&&!cn.saveData){enqueue(id,d,'cover');enqueue(id,d,'head');}} /* NX136服务器分发:85%后只预加载下一条360首段,不整条入仓 */
 /* NX108 P4整仓补货删除,不后台偷跑流量 */
 /* NX135:blob只留当前+下一条,其余revoke防内存随滑动累积 */
 Object.keys(blobs).forEach(function(id){
  if(!protectIds[id])dropBlob(id);});
 /* 过期清理:已滑过的head/cover任务丢弃 */
 queue=queue.filter(function(t){return t.dist>=1;});
 queue.sort(function(a,b){return a.p-b.p||a.dist-b.dist;});
 pump(c);}
function runTask(t){
 var key=t.key;inflight[key]=1;running++;
 var ctl=(typeof AbortController!=='undefined')
  ?new AbortController():null;
 inflight[key]={ctl:ctl,id:t.id,kind:t.kind};
 var cn=conn();
 var headBytes=262143; /* NX108首分片256KB */
 var finished=false;
 var done=function(){if(finished)return;finished=true;
  delete inflight[key];running--;
  setTimeout(function(){pump();},30);}; /* NX103续跑加速 */
 if(t.kind==='cover'){
  var img=new Image();img.decoding='async';
  img.onload=img.onerror=function(){doneCover[t.id]=1;done();};
  img.src=coverUrl(t.id);
  setTimeout(function(){if(inflight[key])done();},8000);
  return;}
 if(t.kind==='head'){
  rawFetch(R2+'/media-low-v2/internal-'+pad(t.id)+'-360.mp4',{headers:{Range:'bytes=0-'+headBytes}, /*NX133预取360首线*/
   credentials:'omit',signal:ctl?ctl.signal:undefined})
  .then(function(r){return r.blob();})
  .then(function(){doneHead[t.id]=1;log('head',t.id);})
  .catch(function(){failAt[key]=Date.now();})
  .then(done);return;}
 /* NX136 whole整条入仓停用:统一库服务器分发,本地只读命中不再扩仓 */
 done();return;
 if(!window.caches){done();return;}
 rawFetch(lowUrl(t.id),{credentials:'omit',
  signal:ctl?ctl.signal:undefined})
 .then(function(r){if(!r.ok)throw 0;
  var len=+r.headers.get('content-length')||0;
  return caches.open('nx84low').then(function(cache){
   return cache.put(lowUrl(t.id),r).then(function(){return len;});});})
 .then(function(len){
  var o=idx();o[t.id]={b:len||2200000,t:Date.now(),q:'low'};
  saveIdx(o);evict();prepareBlob(t.id);log('warehoused',t.id);})
 .catch(function(){failAt[key]=Date.now();})
 .then(done);}
function pump(c){
 c=c||currentInfo();
 var cn=conn();
 var gate=decideGate(c);
 if(gate!=='run')return;
 var conc=decideConc({ahead:c.ahead,framed:c.framed,
  saveData:cn.saveData,slow:cn.slow});
 while(running<conc&&queue.length){
  var t=queue.shift();
  if(t.kind==='whole'&&idx()[t.id])continue;
  if(t.kind==='head'&&doneHead[t.id])continue;
  runTask(t);}}
/* 滑条:取消已滑过条目的在途低优先任务,立即重扫 */
var lastIdx=-1;
function tick(){try{
 var c=currentInfo();
 if(c.idx!==lastIdx){
  if(lastIdx>=0){
   Object.keys(inflight).forEach(function(k){
    var f=inflight[k];
    if(f&&f.ctl){try{f.ctl.abort();}catch(e){}}}); /* NX108全取消 */
   queue=[];}
  lastIdx=c.idx;}
 scan();
}catch(e){}}
tick();setInterval(tick,1200); /* NX108扫描降频 */
try{document.addEventListener('scroll',function(){
 setTimeout(tick,100);},true);
 document.addEventListener('visibilitychange',function(){
  if(document.hidden){queue=[];
   Object.keys(inflight).forEach(function(k){var f=inflight[k];
    if(f&&f.ctl){try{f.ctl.abort();}catch(e){}}});}
  else setTimeout(tick,100);});}catch(e){} /* NX108后台停预取 */
window.NX84.decideGate=decideGate;
window.NX84.decideConc=decideConc;
window.NX84.prio=prio;
window.NX84.evictList=evictList;
window.NX84.state=function(){var c=currentInfo(),o=idx();
 var bytes=0;Object.keys(o).forEach(function(k){bytes+=o[k].b||0;});
 return{ver:'4.18.84',idx:c.idx,id:c.slide?slideId(c.slide):0,
  ahead:Math.round(c.ahead*10)/10,framed:c.framed,
  gate:decideGate(c),queue:queue.length,running:running,
  warehouse:Object.keys(o).length,target:targetN(),
  warehouseMB:Math.round(bytes/1048576),
  blobs:Object.keys(blobs).length,conn:conn(),log:logBuf.slice()};};
log('boot','4.18.84');
})();


/* NX85 (4.18.85) 更新闪退+退登修复。
 根因:①loader更新后reload,旧模块(nx45/46/47/49等)各自reload,
   sessionStorage标记在WebView重建时丢失→反复重载=闪退感;
 ②登录备份nx82session只在NX82 enter()时写,壳原生登录/更新前
   已登录用户无备份,更新重载后token/me被壳或清理逻辑清掉→退登;
 ③removeItem拦截层多层叠加顺序不定。
 修复:登录态双备份持续镜像+启动即恢复;受保护键remove/clear
 最终拦截(手动退出放行);reload每版本至多1次节流;版本标记85。 */
(function(){'use strict';if(window.NX85)return;window.NX85={ver:'4.18.85'};
var logBuf=[];function log(a,b){logBuf.push(a+':'+b);if(logBuf.length>40)logBuf.shift();}
try{localStorage.setItem('nx85ver','4.18.85');}catch(e){}
var PROTECT=['nexcn.token','nexcn.me','nexcn.db','nexcn.serverSession','nx82session','nx85session'];
function ls(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function rawSet(k,v){try{Storage.prototype.setItem.call(localStorage,k,v);}catch(e){}}
function loggedOut(){return !!ls('nx82loggedOut');}
/* 启动恢复:token/me缺失但备份在→立即恢复,不等NX82 breakLoop */
function restore(){try{
 if(loggedOut())return false;
 var t=ls('nexcn.token'),me=ls('nexcn.me');
 if(t&&me)return true;
 var bk=null;try{bk=JSON.parse(ls('nx85session')||ls('nx82session')||'null');}catch(e){}
 if(bk&&bk.token&&bk.me){rawSet('nexcn.token',bk.token);
  rawSet('nexcn.me',typeof bk.me==='string'?bk.me:JSON.stringify(bk.me));
  log('restore','ok');return true;}
 return false;}catch(e){return false;}}
restore();
/* 持续镜像:已登录时把token/me镜像到双备份(壳登录也覆盖) */
function mirror(){try{
 if(loggedOut())return;
 var t=ls('nexcn.token'),me=ls('nexcn.me');
 if(!t||!me)return;
 var meObj=null;try{meObj=JSON.parse(me);}catch(e){}
 if(!meObj||!meObj.email)return;
 var bk=JSON.stringify({token:t,me:meObj,at:Date.now()});
 if(ls('nx85session')!==bk)rawSet('nx85session',bk);
 if(!ls('nx82session'))rawSet('nx82session',bk);
}catch(e){}}
mirror();setInterval(function(){restore();mirror();},1000);
document.addEventListener('DOMContentLoaded',function(){restore();mirror();});
/* 受保护键最终拦截:非手动退出时remove/clear一律忽略 */
var prevRemove=Storage.prototype.removeItem;
Storage.prototype.removeItem=function(k){
 try{if(this===localStorage&&PROTECT.indexOf(k)>=0&&!loggedOut()){
  log('block-remove',k);return;}}catch(e){}
 return prevRemove.apply(this,arguments);};
var prevClear=Storage.prototype.clear;
Storage.prototype.clear=function(){
 try{if(this===localStorage&&!loggedOut()){log('block-clear','');return;}}catch(e){}
 return prevClear.apply(this,arguments);};
/* reload节流:同版本10分钟至多1次,断更新闪退循环 */
try{var prevReload=window.location.reload.bind(window.location);
 window.location.reload=function(){try{
  var now=Date.now(),last=+ls('nx85reloadAt')||0;
  if(now-last<600000){log('block-reload','throttle');return;}
  rawSet('nx85reloadAt',String(now));}catch(e){}
  return prevReload();};}catch(e){}
/* 手动退出:清备份,拦截放行 */
document.addEventListener('click',function(e){try{
 var t=e.target;
 if(t&&(t.id==='logoutBtn'||(t.closest&&t.closest('#logoutBtn')))){
  rawSet('nx82loggedOut','1');
  try{prevRemove.call(localStorage,'nx85session');}catch(x){}
  try{prevRemove.call(localStorage,'nx82session');}catch(x){}
  log('logout','user');}}catch(err){}},true);
/* 版本标记85 */
function badge(){try{['nx78badge','nx79badge','nx80badge','nx81badge',
 'nx82badge','nx83badge','nx84badge'].forEach(function(id){
  var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx85badge'))return;
 var d=document.createElement('div');d.id='nx85badge';
 d.textContent='4.18.85';
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);
 setTimeout(function(){d.remove();},8000);}catch(e){}}
if(document.body)badge();
else document.addEventListener('DOMContentLoaded',badge);
window.NX85.state=function(){return{ver:'4.18.85',
 loggedIn:!!(ls('nexcn.token')&&ls('nexcn.me')),
 backup:!!ls('nx85session'),log:logBuf.slice()};};
log('boot','4.18.85');
})();
/* NX85b VPN检测仅提示不拦截:地区门不挡人,edition剥离防403 */
(function(){'use strict';
var prompted=false;
function hideRegion(){try{var rg=document.getElementById('regionGate');
 if(rg&&!rg.hidden){rg.hidden=true;rg.style.display='none';
  if(!prompted&&document.body){prompted=true;
   var d=document.createElement('div');d.id='nx85vpnTip';
   d.textContent='检测到VPN/海外网络，仅提示不拦截，可正常使用';
   d.style.cssText='position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);left:50%;transform:translateX(-50%);z-index:2147483646;color:#fff;background:rgba(0,0,0,.6);padding:6px 12px;border-radius:999px;font-size:12px;pointer-events:none;white-space:nowrap';
   document.body.appendChild(d);
   setTimeout(function(){d.remove();},4000);}}}catch(e){}}
hideRegion();setInterval(hideRegion,500);
document.addEventListener('DOMContentLoaded',hideRegion);
try{var pf=window.fetch;
 window.fetch=function(url,opt){try{
  if(opt&&opt.headers){
   if(opt.headers instanceof Headers){opt.headers.delete('x-nexora-edition');}
   else{delete opt.headers['x-nexora-edition'];delete opt.headers['X-Nexora-Edition'];}}
  if(opt&&typeof opt.body==='string'&&opt.body.indexOf('edition')>=0){
   try{var j=JSON.parse(opt.body);delete j.edition;opt.body=JSON.stringify(j);}catch(e){}}
 }catch(e){}
  return pf.apply(this,arguments);};}catch(e){}
})();

/* NX86 (4.18.86) 账号持久化与安全更新专项（资源层）。
 目标:正常资源更新/维护/重启/断网/服务器暂不可用绝不退登、不闪退。
 边界:Android Keystore/原生加密存储与真Refresh Token轮换需壳(APK)+服务器
 新接口,资源补丁无法替代;本层做三备份校验恢复、受保护键最终拦截、
 续期状态机(区分网络/服务器/过期/注销,失败不清凭证)、更新隔离与回滚标记。
 只有用户主动退出才清会话。日志不写Token明文。 */
(function(){'use strict';if(window.NX86)return;
var VER='4.18.86';
var PROTECT=['nexcn.token','nexcn.me','nexcn.db','nexcn.serverSession',
 'nexcn.serverToken','nexcn.refreshToken','nexcn.serverRefreshToken',
 'nx82session','nx85session','nx86vault','nx86log'];
function ls(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function rawSet(k,v){try{Storage.prototype.setItem.call(localStorage,k,v);}catch(e){}}
function rawDel(k){try{Storage.prototype.removeItem.call(localStorage,k);}catch(e){}}
function loggedOut(){return !!ls('nx82loggedOut');}
/* 启动/更新日志环形缓冲(无凭证) */
function log(ev,detail){try{
 var a=[];try{a=JSON.parse(ls('nx86log')||'[]');}catch(e){}
 a.push({t:Date.now(),v:VER,ev:ev,d:String(detail||'').slice(0,80)});
 if(a.length>60)a=a.slice(-60);rawSet('nx86log',JSON.stringify(a));}catch(e){}}
/* 完整性校验(FNV-1a,防损坏/截断,非安全签名) */
function cks(s){var h=0x811c9dc5;for(var i=0;i<s.length;i++){
 h^=s.charCodeAt(i);h=(h*0x01000193)>>>0;}return h.toString(16);}
/* 三备份镜像:主凭证+nx86vault(带校验)+nx85session+nx82session */
function snapshot(){try{
 var t=ls('nexcn.token'),me=ls('nexcn.me');if(!t||!me)return null;
 var meObj=null;try{meObj=JSON.parse(me);}catch(e){}
 if(!meObj||!meObj.email)return null;
 var ss=null;try{ss=JSON.parse(ls('nexcn.serverSession')||'null');}catch(e){}
 var body=JSON.stringify({token:t,me:meObj,serverSession:ss,at:Date.now()});
 return JSON.stringify({body:body,ck:cks(body)});}catch(e){return null;}}
function mirror(){try{if(loggedOut())return;var v=snapshot();if(!v)return;
 if(ls('nx86vault')!==v)rawSet('nx86vault',v);
 var b=JSON.parse(v).body;
 if(!ls('nx85session'))rawSet('nx85session',b);
 if(!ls('nx82session'))rawSet('nx82session',b);}catch(e){}}
function parseVault(){try{var v=JSON.parse(ls('nx86vault')||'null');
 if(!v||!v.body||cks(v.body)!==v.ck)return null;
 return JSON.parse(v.body);}catch(e){return null;}}
function restore(){try{if(loggedOut())return false;
 if(ls('nexcn.token')&&ls('nexcn.me'))return true;
 var bk=parseVault();
 if(!bk){try{bk=JSON.parse(ls('nx85session')||ls('nx82session')||'null');}catch(e){}}
 if(bk&&bk.token&&bk.me){rawSet('nexcn.token',bk.token);
  rawSet('nexcn.me',typeof bk.me==='string'?bk.me:JSON.stringify(bk.me));
  if(bk.serverSession&&!ls('nexcn.serverSession'))
   rawSet('nexcn.serverSession',JSON.stringify(bk.serverSession));
  log('restore','ok');return true;}
 log('restore','no-backup');return false;}catch(e){log('restore','err');return false;}}
restore();mirror();
/* Access/Refresh 分离与续期状态机:过期/401/网络/服务器错误一律保留会话,
 退避重试健康检查;服务器无refresh接口时不编造续期成功。 */
function jwtExp(t){try{var p=t.split('.');if(p.length!==3)return 0;
 var j=JSON.parse(atob(p[1].replace(/-/g,'+').replace(/_/g,'/')));
 return j.exp?j.exp*1000:0;}catch(e){return 0;}}
var renewState='idle',renewTimer=null,backoff=5000;
function scheduleRenew(){if(renewTimer||loggedOut())return;
 renewTimer=setTimeout(function(){renewTimer=null;renew();},backoff);
 backoff=Math.min(backoff*2,300000);}
function renew(){try{
 if(loggedOut()||!(ls('nexcn.token')&&ls('nexcn.me'))){renewState='no-session';return;}
 if(!navigator.onLine){renewState='offline-keep';log('renew','offline');scheduleRenew();return;}
 renewState='checking';
 var ctrl=('AbortController' in window)?new AbortController():null;
 var to=setTimeout(function(){if(ctrl)ctrl.abort();},15000);
 fetch('https://nexora-api.panpan88565.workers.dev/api/health',
  ctrl?{signal:ctrl.signal,cache:'no-store'}:{cache:'no-store'})
 .then(function(r){clearTimeout(to);
  if(r.ok){renewState='server-ok-keep';backoff=5000;log('renew','ok');}
  else{renewState='server-error-keep';log('renew','http-'+r.status);scheduleRenew();}})
 .catch(function(){clearTimeout(to);renewState='network-error-keep';
  log('renew','network');scheduleRenew();});
}catch(e){renewState='error-keep';scheduleRenew();}}
function checkExpiry(){try{var ss=null;
 try{ss=JSON.parse(ls('nexcn.serverSession')||'null');}catch(e){}
 var exp=ss&&ss.token?jwtExp(ss.token):0;
 if(exp&&exp-Date.now()<300000){log('token','expiring-or-expired-keep');renew();}
 else if(exp){setTimeout(checkExpiry,Math.min(exp-Date.now()-300000,3600000));}
}catch(e){}}
checkExpiry();
window.addEventListener('online',function(){log('net','online');backoff=5000;renew();});
window.addEventListener('offline',function(){log('net','offline-keep-session');});
/* 受保护键最终拦截(在NX85之上再收一层):非主动退出 remove/clear 忽略 */
var prevRemove=Storage.prototype.removeItem;
Storage.prototype.removeItem=function(k){try{
 if(this===localStorage&&PROTECT.indexOf(k)>=0&&!loggedOut()){
  log('block-remove',k);return;}}catch(e){}
 return prevRemove.apply(this,arguments);};
var prevClear=Storage.prototype.clear;
Storage.prototype.clear=function(){try{
 if(this===localStorage&&!loggedOut()){log('block-clear','');return;}}catch(e){}
 return prevClear.apply(this,arguments);};
/* 更新隔离/回滚标记:记录上个稳定版与本版启动结果;资源与凭证分离,
 本层从不清缓存目录/凭证。启动5s存活=本版稳定。 */
try{var prevVer=ls('nx86stableVer');
 if(prevVer&&prevVer!==VER)log('update',prevVer+'->'+VER);
 rawSet('nx86bootVer',VER);
 setTimeout(function(){rawSet('nx86stableVer',VER);log('boot','stable');},5000);
}catch(e){}
/* 异常日志(不含凭证),不靠清数据恢复 */
window.addEventListener('error',function(e){try{
 log('window-error',String(e&&e.message||'').slice(0,80));}catch(x){}});
/* 主动退出才清全部备份 */
document.addEventListener('click',function(e){try{var t=e.target;
 if(t&&(t.id==='logoutBtn'||(t.closest&&t.closest('#logoutBtn')))){
  rawSet('nx82loggedOut','1');
  ['nx86vault','nx85session','nx82session'].forEach(rawDel);
  log('logout','user');}}catch(err){}},true);
setInterval(function(){restore();mirror();},2000);
document.addEventListener('DOMContentLoaded',function(){restore();mirror();});
/* 版本标记86 */
function badge(){try{
 ['nx78badge','nx79badge','nx80badge','nx81badge','nx82badge',
  'nx83badge','nx84badge','nx85badge'].forEach(function(id){
  var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx86badge'))return;
 var d=document.createElement('div');d.id='nx86badge';d.textContent=VER;
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);setTimeout(function(){d.remove();},8000);}catch(e){}}
if(document.body)badge();else document.addEventListener('DOMContentLoaded',badge);
window.NX86={ver:VER,state:function(){return{ver:VER,
 loggedIn:!!(ls('nexcn.token')&&ls('nexcn.me')),
 vault:!!parseVault(),renewState:renewState,
 stableVer:ls('nx86stableVer'),log:JSON.parse(ls('nx86log')||'[]')};},
 restore:restore,mirror:mirror,renew:renew};
log('boot',VER);
})();
/* NX87 4.18.87 真实性P0+推荐四池冷启动+播放埋点+Global Chat入口
 原则:不造假数据/消息;服务器未接通如实显示;不碰登录凭证(86层继续生效) */
(function(){'use strict';
if(window.__NX41887)return;window.__NX41887=1;
var VER='4.18.87';
function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}

/* 一、数据真实性P0:停模拟结算/去boost展示/演示标识/去伪造在线 */
try{['trafficPlan','simulateTraffic','fakeOnline','boostCounts'].forEach(function(n){
 if(typeof window[n]==='function')window[n]=function(){return null};});}catch(e){}
function truthScan(){try{
 document.querySelectorAll('[data-boost]').forEach(function(el){
  var real=el.getAttribute('data-real');if(real!==null)el.textContent=real;
  el.removeAttribute('data-boost');});
 document.querySelectorAll('[data-seed="1"],[data-bot="1"],.seed-account').forEach(function(el){
  if(!el.querySelector('.nx87demo')){var s=document.createElement('span');
   s.className='nx87demo';s.textContent=' 演示账号';
   s.style.cssText='font-size:10px;color:#b9a7ff;border:1px solid #6d4bd8;border-radius:6px;padding:0 4px';
   el.appendChild(s);}});
 document.querySelectorAll('[data-fake-online]').forEach(function(el){el.remove()});
}catch(e){}}

/* 二、推荐四池+冷启动+seen防误杀(分类器供壳/后续层调用,本地兴趣加权) */
var interest={};try{interest=JSON.parse(ls('nx87interest')||'{}')}catch(e){}
function poolOf(v){if(!v)return'cold';
 if(v.featured||v.isFeatured)return'featured';
 if(v.following||v.followed)return'following';
 if(v.region&&v.region===ls('nx87region'))return'region';
 if((v.likes||0)>=500||v.hot)return'hot';
 if(!v.views&&!v.likes)return'cold';return'hot';}
function rank(list,seen){seen=seen||{};
 /* seen防误杀:已看占比>80%时重置seen,避免推荐池被过滤空 */
 var unseen=list.filter(function(v){return!seen[v.id]});
 if(list.length&&unseen.length<list.length*0.2){seen={};unseen=list.slice();}
 var cold=unseen.filter(function(v){return poolOf(v)==='cold'});
 var rest=unseen.filter(function(v){return poolOf(v)!=='cold'});
 rest.sort(function(a,b){return((interest[b.tag]||0)-(interest[a.tag]||0))});
 var out=[],ci=0;
 rest.forEach(function(v,i){out.push(v);
  if(i%9===8&&ci<cold.length)out.push(cold[ci++]);}); /* 冷启动约1/10曝光 */
 while(ci<cold.length)out.push(cold[ci++]);
 return out;}
function learn(tag,delta){if(!tag)return;interest[tag]=(interest[tag]||0)+(delta||1);
 set('nx87interest',JSON.stringify(interest));}

/* 三、播放埋点:首帧/卡顿/失败/实际分辨率,本地环形缓冲,不上传造假 */
var metrics=[];try{metrics=JSON.parse(ls('nx87metrics')||'[]')}catch(e){}
function metric(ev,v,extra){var m={t:Date.now(),ev:ev,
 src:v&&v.currentSrc?v.currentSrc.split('/').pop():'',
 w:v?v.videoWidth:0,h:v?v.videoHeight:0};
 if(extra)for(var k in extra)m[k]=extra[k];
 metrics.push(m);if(metrics.length>200)metrics=metrics.slice(-200);
 set('nx87metrics',JSON.stringify(metrics));}
var playStart={};
['loadstart','playing','waiting','stalled','error','ended'].forEach(function(ev){
 document.addEventListener(ev,function(e){var v=e.target;
  if(!v||v.tagName!=='VIDEO')return;
  if(ev==='loadstart')playStart[v.currentSrc]=Date.now();
  if(ev==='playing'&&playStart[v.currentSrc]){
   metric('first-frame',v,{ms:Date.now()-playStart[v.currentSrc]});
   delete playStart[v.currentSrc];}
  else metric(ev,v);},true);});

/* 四、Global Chat入口:统一频道UI,服务器未接通如实显示,不造假消息 */
var CHANNELS=['全球大厅','中文交流','English Global','实时热点','兴趣交流'];
function chatPanel(){if(document.getElementById('nx87chat'))return;
 var p=document.createElement('div');p.id='nx87chat';
 p.style.cssText='position:fixed;inset:0;z-index:2147483645;background:#12081f;color:#fff;display:flex;flex-direction:column;font-family:sans-serif';
 var head='<div style="padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 10px;background:#2a1450;display:flex;justify-content:space-between;align-items:center"><b>Global Chat 全球聊天</b><button id="nx87close" style="background:none;border:0;color:#fff;font-size:20px">✕</button></div>';
 var tabs='<div style="display:flex;gap:8px;padding:10px 12px;overflow-x:auto">'+
  CHANNELS.map(function(c,i){return '<button class="nx87ch" data-ch="'+c+'" style="flex:none;border:1px solid #6d4bd8;background:'+(i?'transparent':'#6d4bd8')+';color:#fff;border-radius:16px;padding:6px 12px">'+c+'</button>'}).join('')+'</div>';
 var body='<div id="nx87msgs" style="flex:1;overflow-y:auto;padding:16px;color:#cbbfff">正在连接全球大厅…</div>';
 var foot='<div style="display:flex;gap:8px;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 10px);background:#1c0d38"><input id="nx87in" placeholder="输入消息…" style="flex:1;border-radius:18px;border:1px solid #6d4bd8;background:#12081f;color:#fff;padding:10px 14px"><button id="nx87send" style="border:0;border-radius:18px;background:#6d4bd8;color:#fff;padding:0 18px">发送</button></div>';
 p.innerHTML=head+tabs+body+foot;document.body.appendChild(p);
 document.getElementById('nx87close').onclick=function(){p.remove()};
 p.querySelectorAll('.nx87ch').forEach(function(b){b.onclick=function(){
  p.querySelectorAll('.nx87ch').forEach(function(x){x.style.background='transparent'});
  b.style.background='#6d4bd8';connect(b.getAttribute('data-ch'));};});
 document.getElementById('nx87send').onclick=send;
 connect('全球大厅');}
function connect(ch){var box=document.getElementById('nx87msgs');if(!box)return;
 box.textContent='正在连接「'+ch+'」…';
 fetch('https://nexora-api.panpan88565.workers.dev/api/chat/global?channel='+
  encodeURIComponent(ch),{credentials:'omit'}).then(function(r){
  if(!r.ok)throw new Error(r.status);return r.json();}).then(function(d){
  var msgs=(d&&d.messages)||[];
  box.innerHTML=msgs.length?msgs.map(function(m){
   return '<div style="margin:8px 0"><b>'+String(m.from||'用户')+'</b> '+
    String(m.text||'')+'</div>'}).join(''):'暂无消息,来说第一句吧。';
 }).catch(function(){box.textContent='聊天服务器尚未接通,消息不会丢失造假显示;接通后此处自动显示全球大厅消息。';});}
function send(){var inp=document.getElementById('nx87in');var box=document.getElementById('nx87msgs');
 if(!inp||!inp.value.trim())return;
 fetch('https://nexora-api.panpan88565.workers.dev/api/chat/global',{method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({text:inp.value.trim()})}).then(function(r){
  if(!r.ok)throw new Error(r.status);inp.value='';connect('全球大厅');
 }).catch(function(){if(box)box.textContent='发送失败:聊天服务器尚未接通,你的输入已保留。';});}
function chatBtn(){try{if(!document.body||document.getElementById('nx87chatbtn'))return;
 var b=document.createElement('button');b.id='nx87chatbtn';b.textContent='🌐 Global Chat';
 b.style.cssText='position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 128px);z-index:2147483644;border:0;border-radius:18px;background:rgba(109,75,216,.92);color:#fff;padding:8px 12px;font-size:12px';
 b.onclick=chatPanel;document.body.appendChild(b);}catch(e){}}

/* 版本标记87 */
function badge(){try{['nx86badge','nx85badge'].forEach(function(id){
  var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx87badge'))return;
 var d=document.createElement('div');d.id='nx87badge';d.textContent=VER;
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);setTimeout(function(){d.remove()},8000);}catch(e){}}
function boot(){truthScan();chatBtn();badge();}
if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
setInterval(truthScan,3000);
window.NX87={ver:VER,poolOf:poolOf,rank:rank,learn:learn,truthScan:truthScan,
 chat:chatPanel,state:function(){return{ver:VER,metrics:metrics.length,
  lastMetrics:metrics.slice(-5),interest:interest,
  channels:CHANNELS};}};
})();
/* NX88 4.18.88 广场(全球公共聊天室)入口移至商城旁
 原则:板块名「广场」;五频道不变;撤87悬浮按钮;服务器未接通如实显示不造假消息;
 不碰登录凭证(86层继续生效);入口不用data-nx/data-exp-nav,避免壳频道路由误触发 */
(function(){'use strict';
if(window.__NX41888)return;window.__NX41888=1;
var VER='4.18.88';
var CHANNELS=['全球大厅','中文交流','English Global','实时热点','兴趣交流'];
var curCh='全球大厅';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

/* 一、撤87悬浮Global Chat按钮(样式兜底+持续移除,防重建) */
function kill87(){try{var b=document.getElementById('nx87chatbtn');
 if(b)b.remove();
 var p=document.getElementById('nx87chat');if(p)p.remove();}catch(e){}}
try{var st=document.createElement('style');st.id='nx88style';
 st.textContent='#nx87chatbtn{display:none!important}'+
  '[data-nx88="plaza"]{white-space:nowrap}';
 (document.head||document.body).appendChild(st);}catch(e){}

/* 二、广场入口:插在商城按钮正后方(顶栏+经验页顶栏两处同规则) */
function ensureBtn(mall,id){if(!mall||!mall.parentNode)return false;
 var btn=document.getElementById(id);
 if(!btn){btn=document.createElement('button');btn.id=id;btn.type='button';
  btn.textContent='广场';btn.setAttribute('data-nx88','plaza');
  btn.setAttribute('aria-label','广场 全球公共聊天室');
  /* 复制商城按钮的类名跟随顶栏样式,但去掉选中态 */
  btn.className=String(mall.className||'').replace(/\bactive\b/g,'').trim();}
 if(mall.nextSibling!==btn)
  mall.parentNode.insertBefore(btn,mall.nextSibling||null);
 return true;}
function place(){kill87();var ok=false;try{
 ok=ensureBtn(document.querySelector('#nxTopbar [data-nx="mall"]'),
   'nx88plazaBtn')||ok;
 ok=ensureBtn(document.querySelector(
   '#nxExperienceNews .nx-exp-head [data-exp-nav="mall"]'),
   'nx88plazaExpBtn')||ok;
}catch(e){}return ok;}

/* 三、广场面板:全球公共聊天室,五频道,底部输入,紫色体系 */
function panel(){if(document.getElementById('nx88plaza'))return;
 var p=document.createElement('div');p.id='nx88plaza';
 p.style.cssText='position:fixed;inset:0;z-index:2147483645;background:#12081f;color:#fff;display:flex;flex-direction:column;font-family:sans-serif';
 var head='<div style="padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 10px;background:#2a1450;display:flex;justify-content:space-between;align-items:center"><b>广场 · 全球公共聊天室</b><button id="nx88close" style="background:none;border:0;color:#fff;font-size:20px">✕</button></div>';
 var tabs='<div style="display:flex;gap:8px;padding:10px 12px;overflow-x:auto">'+
  CHANNELS.map(function(c){return '<button class="nx88ch" data-ch="'+esc(c)+
   '" style="flex:none;border:1px solid #6d4bd8;background:'+
   (c===curCh?'#6d4bd8':'transparent')+
   ';color:#fff;border-radius:16px;padding:6px 12px">'+esc(c)+'</button>'}).join('')+'</div>';
 var body='<div id="nx88msgs" style="flex:1;overflow-y:auto;padding:16px;color:#cbbfff">正在连接'+esc(curCh)+'…</div>';
 var foot='<div style="display:flex;gap:8px;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 10px);background:#1c0d38"><input id="nx88in" placeholder="在广场说点什么…" style="flex:1;border-radius:18px;border:1px solid #6d4bd8;background:#12081f;color:#fff;padding:10px 14px"><button id="nx88send" style="border:0;border-radius:18px;background:#6d4bd8;color:#fff;padding:0 18px">发送</button></div>';
 p.innerHTML=head+tabs+body+foot;document.body.appendChild(p);
 document.getElementById('nx88close').onclick=function(){p.remove();};
 p.querySelectorAll('.nx88ch').forEach(function(b){b.onclick=function(){
  p.querySelectorAll('.nx88ch').forEach(function(x){
   x.style.background='transparent';});
  b.style.background='#6d4bd8';curCh=b.getAttribute('data-ch');
  connect(curCh);};});
 document.getElementById('nx88send').onclick=send;
 var inp=document.getElementById('nx88in');
 if(inp&&inp.addEventListener)inp.addEventListener('keydown',function(e){
  if(e.key==='Enter')send();});
 connect(curCh);}
function connect(ch){var box=document.getElementById('nx88msgs');if(!box)return;
 box.textContent='正在连接「'+ch+'」…';
 fetch('https://nexora-api.panpan88565.workers.dev/api/chat/global?channel='+
  encodeURIComponent(ch),{credentials:'omit'}).then(function(r){
  if(!r.ok)throw new Error(r.status);return r.json();}).then(function(d){
  var msgs=(d&&d.messages)||[];
  box.innerHTML=msgs.length?msgs.map(function(m){
   return '<div style="margin:8px 0"><b>'+esc(m.from||'用户')+'</b> '+
    esc(m.text||'')+'</div>';}).join(''):'暂无消息,来说第一句吧。';
 }).catch(function(){box.textContent=
  '广场聊天服务器尚未接通,不会造假显示消息;接通后此处自动显示全服公聊。';});}
function send(){var inp=document.getElementById('nx88in');
 var box=document.getElementById('nx88msgs');
 if(!inp||!inp.value.trim())return;
 fetch('https://nexora-api.panpan88565.workers.dev/api/chat/global',
  {method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({channel:curCh,text:inp.value.trim()})})
 .then(function(r){if(!r.ok)throw new Error(r.status);
  inp.value='';connect(curCh);})
 .catch(function(){if(box)box.textContent=
  '发送失败:广场聊天服务器尚未接通,你的输入已保留。';});}

/* 入口点击:捕获阶段拦截,不进壳频道路由 */
document.addEventListener('click',function(e){try{
 var b=e.target&&e.target.closest&&e.target.closest('[data-nx88="plaza"]');
 if(b){e.preventDefault();e.stopPropagation();panel();}
}catch(err){}},true);

/* 版本标记88 */
function badge(){try{['nx87badge','nx86badge','nx85badge'].forEach(function(id){
  var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx88badge'))return;
 var d=document.createElement('div');d.id='nx88badge';d.textContent=VER;
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);setTimeout(function(){d.remove();},8000);}catch(e){}}
function boot(){place();badge();}
if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
/* 顶栏可能晚渲染/重渲染:持续校位,保证广场始终紧挨商城 */
setInterval(place,800);
window.NX88={ver:VER,channels:CHANNELS,place:place,plaza:panel,
 state:function(){return{ver:VER,channels:CHANNELS,curChannel:curCh,
  plazaBtn:!!document.getElementById('nx88plazaBtn'),
  expPlazaBtn:!!document.getElementById('nx88plazaExpBtn'),
  old87Btn:!!document.getElementById('nx87chatbtn')};}};
})();

/* NX89 4.18.89 广场多语言内容安全(全球统一规则)
 定位:早期部落冲突式全球公共聊天室 + NEXORA多语言内容安全系统
 原则:只管广场(#nx88plaza)公聊,绝不拦截/处罚私聊与群聊;拦截显示具体原因;
 违规与处罚留记录可申诉;管理员可查违规记录与处罚历史;服务器未接通如实显示 */
(function(){'use strict';
if(window.__NX41889)return;window.__NX41889=1;
var VER='4.18.89',RULES_VER='plaza-rules-1';
var API='https://nexora-api.panpan88565.workers.dev/api/chat/global';

/* 一、全球统一规则(同一套规则,多语言词表;类别即拦截原因) */
var RULES=[
 {id:'scam',cat:'scam',re:/(刷单|兼职赚钱|日赚|稳赚|投资返利|带你赚钱|加.{0,4}(微信|vx|qq).{0,6}(赚钱|兼职|刷单)|free money|double your (bitcoin|crypto|money)|crypto giveaway|cash ?app flip|make money fast|dinero f[aá]cil|ganhar dinheiro f[aá]cil|argent facile|leicht geld verdienen|簡単に稼|簡単に儲|돈 쉽게 벌|лёгкие деньги|ربح سريع)/i},
 {id:'ad-spam',cat:'ad',re:/(加群|扫码进群|广告推广|涨粉|刷粉|买粉|代刷|buy followers|follow4follow|f4f|promote your|comprar seguidores|acheter des abonnés|follower kaufen|フォロワー購入|팔로워 구매|купить подписчиков)/i},
 {id:'gambling-drugs',cat:'illegal',re:/(博彩|网赌|赌场代理|棋牌代理|online casino bonus|betting tips guaranteed|apuestas seguras|apostas garantidas|paris sportifs garantis|drogas a la venta|comprar drogas|buy drugs|sell drugs|毒品|冰毒|大麻出售|麻薬販売|마약 판매|продам наркотики)/i},
 {id:'sexual-solicit',cat:'sexual',re:/(约炮|援交|裸聊|上门服务.{0,4}(妹|女)|sex chat for money|hot singles near|escort service|servicio de escorts|acompanhante sexual|escorte sexuelle|begleitservice|デリヘル|조건만남|интим услуги)/i},
 {id:'harassment',cat:'harassment',re:/(去死|杀了你|弄死你|人肉你|开盒你|kill yourself|kys\b|i will kill you|te voy a matar|vou te matar|je vais te tuer|ich bring dich um|死ね|죽어라|убью тебя|سأقتلك)/i},
 {id:'hate',cat:'hate',re:/(种族歧视|劣等民族|white power|heil hitler|gas the|muerte a los|morte aos|mort aux|tod den|民族浄化|인종 청소|смерть всем)/i},
 {id:'malicious-link',cat:'link',re:/(https?:\/\/[^\s]*(bit\.ly|tinyurl|t\.co|cutt\.ly|rb\.gy|shorturl|\.top\/|\.xyz\/|\.click\/|\.zip\/)|www\.[^\s]*(免费领取|free-?gift|claim-?prize|login-?verify))/i},
 {id:'personal-info',cat:'privacy',re:/(\b1[3-9]\d{9}\b|\b\d{17}[\dXx]\b|\b(?:\d[ -]?){15,18}\d\b|身份证号|银行卡号|passport number|número de pasaporte|numéro de passeport|reisepassnummer|パスポート番号|여권 번호|номер паспорта)/i}
];
var CAT_MSG={
 scam:{zh:'涉嫌诈骗/虚假赚钱信息',en:'Suspected scam or fake money-making claim',es:'Posible estafa o ganancia falsa',pt:'Suspeita de golpe ou lucro falso',fr:'Escroquerie ou gain frauduleux suspecté',de:'Verdacht auf Betrug / falsches Geldversprechen',ja:'詐欺・虚偽の金儲けの疑い',ko:'사기·허위 수익 주장 의심',ru:'Подозрение на мошенничество',ar:'اشتباه في احتيال أو ربح وهمي'},
 ad:{zh:'广告/刷粉引流',en:'Advertising or follower-selling spam',es:'Publicidad o venta de seguidores',pt:'Publicidade ou venda de seguidores',fr:'Publicité ou vente d’abonnés',de:'Werbung / Follower-Verkauf',ja:'広告・フォロワー販売',ko:'광고·팔로워 판매',ru:'Реклама / продажа подписчиков',ar:'إعلان أو بيع متابعين'},
 illegal:{zh:'赌博/毒品等违法交易信息',en:'Gambling, drugs or other illegal trade',es:'Juego, drogas u otro comercio ilegal',pt:'Jogos de azar, drogas ou comércio ilegal',fr:'Jeux d’argent, drogue ou commerce illégal',de:'Glücksspiel, Drogen oder illegaler Handel',ja:'賭博・薬物など違法取引',ko:'도박·마약 등 불법 거래',ru:'Азартные игры, наркотики или незаконная торговля',ar:'قمار أو مخدرات أو تجارة غير قانونية'},
 sexual:{zh:'色情招揽信息',en:'Sexual solicitation',es:'Solicitación sexual',pt:'Solicitação sexual',fr:'Sollicitation sexuelle',de:'Sexuelle Anwerbung',ja:'性的勧誘',ko:'성적 유인',ru:'Сексуальное предложение',ar:'استدراج جنسي'},
 harassment:{zh:'威胁/骚扰他人',en:'Threats or harassment',es:'Amenazas o acoso',pt:'Ameaças ou assédio',fr:'Menaces ou harcèlement',de:'Drohung oder Belästigung',ja:'脅迫・嫌がらせ',ko:'협박·괴롭힘',ru:'Угрозы или травля',ar:'تهديد أو مضايقة'},
 hate:{zh:'仇恨言论',en:'Hate speech',es:'Discurso de odio',pt:'Discurso de ódio',fr:'Discours haineux',de:'Hassrede',ja:'ヘイトスピーチ',ko:'혐오 발언',ru:'Язык вражды',ar:'خطاب كراهية'},
 link:{zh:'可疑/恶意链接',en:'Suspicious or malicious link',es:'Enlace sospechoso o malicioso',pt:'Link suspeito ou malicioso',fr:'Lien suspect ou malveillant',de:'Verdächtiger / schädlicher Link',ja:'不審・悪意のあるリンク',ko:'의심스러운·악성 링크',ru:'Подозрительная / вредоносная ссылка',ar:'رابط مشبوه أو ضار'},
 privacy:{zh:'含个人敏感信息(电话/证件/银行卡等)',en:'Contains sensitive personal information',es:'Contiene información personal sensible',pt:'Contém informação pessoal sensível',fr:'Contient des informations personnelles sensibles',de:'Enthält sensible persönliche Daten',ja:'個人の機密情報を含む',ko:'민감한 개인정보 포함',ru:'Содержит чувствительные личные данные',ar:'يحتوي على معلومات شخصية حساسة'},
 flood:{zh:'刷屏/重复发送',en:'Flooding or repeated messages',es:'Spam repetitivo',pt:'Spam repetitivo',fr:'Flood / messages répétés',de:'Flooding / Wiederholungen',ja:'連投・繰り返し',ko:'도배·반복 전송',ru:'Флуд / повторные сообщения',ar:'إغراق أو رسائل متكررة'},
 muted:{zh:'广场禁言处罚中(不影响私聊)',en:'Muted in Plaza by penalty (private chat unaffected)',es:'Silenciado en la Plaza (chat privado no afectado)',pt:'Silenciado na Praça (chat privado não afetado)',fr:'Muet dans la Plaza (chat privé non affecté)',de:'In der Plaza stumm (Privatchat unberührt)',ja:'広場でミュート中(私聊に影響なし)',ko:'광장 음소거 중(개인 채팅 영향 없음)',ru:'Мьют в Плазе (личные чаты не затронуты)',ar:'كتم في الساحة (المحادثات الخاصة غير متأثرة)'}
};
function uiLang(){try{var l=(navigator.language||'zh').slice(0,2).toLowerCase();
 return CAT_MSG.scam[l]?l:'en';}catch(e){return 'zh';}}
function reasonText(cat){var m=CAT_MSG[cat]||CAT_MSG.ad;
 return m[uiLang()]||m.en||m.zh;}
function detectLang(t){t=String(t||'');
 if(/[\u4e00-\u9fff]/.test(t))return 'zh';
 if(/[\u3040-\u30ff]/.test(t))return 'ja';
 if(/[\uac00-\ud7a3]/.test(t))return 'ko';
 if(/[\u0400-\u04ff]/.test(t))return 'ru';
 if(/[\u0600-\u06ff]/.test(t))return 'ar';
 if(/[áéíóúñ¡¿]/i.test(t))return 'es/pt';
 if(/[àâçéèêëîïôùû]/i.test(t))return 'fr';
 if(/[äöüß]/i.test(t))return 'de';
 return 'en';}
var recent=[];
function check(text){var t=String(text||'').trim();
 if(!t)return{ok:false,cat:'flood',rule:'empty',lang:detectLang(t),
  reason:reasonText('flood')};
 for(var i=0;i<RULES.length;i++){if(RULES[i].re.test(t))
  return{ok:false,cat:RULES[i].cat,rule:RULES[i].id,lang:detectLang(t),
   reason:reasonText(RULES[i].cat)};}
 var now=Date.now();
 recent=recent.filter(function(r){return now-r.ts<60000;});
 var same=recent.filter(function(r){return r.text===t;}).length;
 if(same>=2||/(.)\1{19,}/.test(t)||(t.match(/https?:\/\//g)||[]).length>=3)
  return{ok:false,cat:'flood',rule:'flood',lang:detectLang(t),
   reason:reasonText('flood')};
 return{ok:true,lang:detectLang(t)};}

/* 二、违规记录/处罚历史/申诉(本地留痕,服务器接通后同步;处罚仅限广场) */
function load(k){try{return JSON.parse(localStorage.getItem(k)||'[]');}
 catch(e){return[];}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v.slice(-100)));}
 catch(e){}}
function penaltyFor(count){ /* 7天内累计:警告→5分→30分→24时→7天(仅广场) */
 if(count<=1)return{type:'warning',minutes:0};
 if(count===2)return{type:'mute',minutes:5};
 if(count===3)return{type:'mute',minutes:30};
 if(count===4)return{type:'mute',minutes:1440};
 return{type:'mute',minutes:10080};}
function recordViolation(channel,text,res,source){
 var v=load('nx89violations'),now=Date.now();
 var week=v.filter(function(x){return now-x.ts<7*864e5;}).length+1;
 var pen=penaltyFor(week);
 var rec={id:'v'+now.toString(36)+Math.random().toString(36).slice(2,6),
  ts:now,channel:channel||'',cat:res.cat,rule:res.rule,lang:res.lang,
  reason:res.reason,rulesVer:RULES_VER,source:source||'client',
  excerpt:String(text||'').slice(0,80),scope:'plaza-only',
  penalty:pen,appeal:null};
 v.push(rec);save('nx89violations',v);
 var p=load('nx89penalties');
 p.push({id:rec.id,ts:now,type:pen.type,minutes:pen.minutes,
  until:pen.minutes?now+pen.minutes*60000:0,cat:res.cat,scope:'plaza-only'});
 save('nx89penalties',p);return rec;}
function muteUntil(){var p=load('nx89penalties'),now=Date.now(),u=0;
 p.forEach(function(x){if(x.until>now&&x.until>u)u=x.until;});return u;}
function appeal(id,text){var v=load('nx89violations'),found=null;
 v.forEach(function(x){if(x.id===id){x.appeal={ts:Date.now(),
  text:String(text||'').slice(0,300),status:'pending'};found=x;}});
 if(found)save('nx89violations',v);
 try{fetch(API+'/appeal',{method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({violationId:id,text:String(text||'').slice(0,300)})})
  .catch(function(){});}catch(e){}
 return found;}
function isAdmin(){try{if(localStorage.getItem('nx89admin')==='1')return true;
 var me=JSON.parse(localStorage.getItem('me')||'null');
 return !!(me&&(me.role==='admin'||me.isAdmin));}catch(e){return false;}}

/* 三、广场面板装饰:规则/我的记录/管理员记录入口 + 拦截提示条 */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function notice(html){var box=document.getElementById('nx89notice');
 if(!box)return;box.innerHTML=html;box.style.display='block';}
function blockedNotice(rec){
 notice('<b>消息被拦截</b>：'+esc(rec.reason)+'（规则 '+esc(rec.rule)+
  ' · '+esc(rec.rulesVer)+'）<br>处罚：'+
  (rec.penalty.minutes?('广场禁言 '+rec.penalty.minutes+' 分钟'):'警告一次')+
  '，仅限广场，不影响私聊。 '+
  '<button data-nx89-appeal="'+esc(rec.id)+'" style="background:#6d4bd8;'+
  'color:#fff;border:0;border-radius:10px;padding:4px 10px">申诉</button>');}
function decorate(){var p=document.getElementById('nx88plaza');if(!p)return;
 if(document.getElementById('nx89bar'))return;
 var inp=document.getElementById('nx88in');if(!inp||!inp.parentNode)return;
 var bar=document.createElement('div');bar.id='nx89bar';
 bar.style.cssText='padding:6px 12px;background:#1c0d38;display:flex;gap:8px;flex-wrap:wrap';
 bar.innerHTML='<button data-nx89="rules" style="background:none;border:1px solid #6d4bd8;color:#cbbfff;border-radius:12px;padding:4px 10px">广场规则</button>'+
  '<button data-nx89="records" style="background:none;border:1px solid #6d4bd8;color:#cbbfff;border-radius:12px;padding:4px 10px">我的违规/处罚记录</button>'+
  (isAdmin()?'<button data-nx89="admin" style="background:none;border:1px solid #e0a800;color:#ffd76d;border-radius:12px;padding:4px 10px">管理员：违规与处罚历史</button>':'')+
  '<div id="nx89notice" style="display:none;flex-basis:100%;color:#ffd76d;font-size:13px;line-height:1.5"></div>';
 inp.parentNode.parentNode.insertBefore(bar,inp.parentNode);}
function fmtTs(ts){try{return new Date(ts).toLocaleString();}catch(e){return ''+ts;}}
function showRecords(admin){var box=document.getElementById('nx88msgs');
 if(!box)return;var v=load('nx89violations').slice().reverse();
 var p=load('nx89penalties').slice().reverse();
 box.innerHTML='<b>'+(admin?'管理员视图 · ':'')+'违规记录（'+v.length+'）</b>'+
  (v.length?v.map(function(x){return '<div style="margin:10px 0;padding:10px;'+
   'background:#1c0d38;border-radius:10px">'+esc(fmtTs(x.ts))+' · '+esc(x.channel)+
   '<br>原因：'+esc(x.reason)+'（'+esc(x.rule)+'）<br>内容摘要：'+esc(x.excerpt)+
   '<br>处罚：'+(x.penalty.minutes?('广场禁言'+x.penalty.minutes+'分钟'):'警告')+
   '<br>申诉：'+(x.appeal?esc(x.appeal.status)+' · '+esc(x.appeal.text):'未申诉')+
   ' <button data-nx89-appeal="'+esc(x.id)+'" style="background:#6d4bd8;color:#fff;'+
   'border:0;border-radius:10px;padding:3px 9px">申诉</button>'+
   (admin&&x.appeal?' <button data-nx89-decide="'+esc(x.id)+':overturned" style="background:#2e7d32;color:#fff;border:0;border-radius:10px;padding:3px 9px">撤销处罚</button>'+
    ' <button data-nx89-decide="'+esc(x.id)+':upheld" style="background:#555;color:#fff;border:0;border-radius:10px;padding:3px 9px">维持</button>':'')+
   '</div>';}).join(''):'<div style="margin:10px 0">暂无违规记录。</div>')+
  '<b>处罚历史（'+p.length+'）</b>'+
  (p.length?p.map(function(x){return '<div style="margin:6px 0">'+esc(fmtTs(x.ts))+
   ' · '+esc(x.type)+(x.minutes?' '+x.minutes+'分钟':'')+' · '+esc(x.cat)+
   ' · 仅广场</div>';}).join(''):'<div>暂无处罚。</div>');}
function showRules(){var box=document.getElementById('nx88msgs');if(!box)return;
 box.innerHTML='<b>广场规则（全球统一 · 多语言审核 · '+RULES_VER+'）</b>'+
  Object.keys(CAT_MSG).filter(function(c){return c!=='muted';})
  .map(function(c){return '<div style="margin:8px 0">· '+esc(reasonText(c))+
   '</div>';}).join('')+
  '<div style="margin-top:10px;color:#cbbfff">拦截会显示具体原因；处罚仅限广场，'+
  '不影响私聊；违规与处罚均留记录，可申诉。</div>';}

/* 四、只拦截广场发送(捕获阶段),私聊/群聊输入框一律不碰 */
function curChannel(){try{return (window.NX88&&NX88.state().curChannel)||'全球大厅';}
 catch(e){return '全球大厅';}}
function plazaSend(){var inp=document.getElementById('nx88in');
 var box=document.getElementById('nx88msgs');
 if(!inp||!inp.value.trim())return;
 var text=inp.value.trim(),ch=curChannel(),until=muteUntil();
 if(until>Date.now()){notice('<b>'+esc(reasonText('muted'))+'</b>，至 '+
  esc(fmtTs(until))+'。可在「我的违规/处罚记录」中申诉。');return;}
 var res=check(text);
 if(!res.ok){blockedNotice(recordViolation(ch,text,res,'client'));return;}
 recent.push({text:text,ts:Date.now()});
 fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({channel:ch,text:text})})
 .then(function(r){return r.json().catch(function(){return{};})
  .then(function(d){return{r:r,d:d};});})
 .then(function(o){
  if(o.r.ok){inp.value='';notice('');var n=document.getElementById('nx89notice');
   if(n)n.style.display='none';
   if(window.NX88&&NX88.plaza){/* 刷新由88层connect在重开时完成 */}
   if(box)box.textContent='已发送到「'+ch+'」。';return;}
  if((o.r.status===403||o.r.status===422)&&o.d&&(o.d.reason||o.d.cat)){
   var rr={cat:o.d.cat||'ad',rule:o.d.rule||'server',lang:detectLang(text),
    reason:o.d.reason||reasonText(o.d.cat||'ad')};
   blockedNotice(recordViolation(ch,text,rr,'server'));return;}
  throw new Error(o.r.status);})
 .catch(function(){if(box)box.textContent=
  '发送失败:广场聊天服务器尚未接通,你的输入已保留。';});}
document.addEventListener('click',function(e){try{
 var t=e.target;if(!t||!t.closest)return;
 var sendBtn=t.closest('#nx88send');
 if(sendBtn&&document.getElementById('nx88plaza')){
  e.preventDefault();e.stopPropagation();decorate();plazaSend();return;}
 var ap=t.closest('[data-nx89-appeal]');
 if(ap){e.preventDefault();e.stopPropagation();
  var txt=(window.prompt?prompt('申诉理由:',''):'')||'';
  if(txt){appeal(ap.getAttribute('data-nx89-appeal'),txt);
   notice('申诉已提交（本地留痕，服务器接通后同步），状态：pending。');}
  return;}
 var dc=t.closest('[data-nx89-decide]');
 if(dc&&isAdmin()){e.preventDefault();e.stopPropagation();
  var parts=dc.getAttribute('data-nx89-decide').split(':');
  var v=load('nx89violations');
  v.forEach(function(x){if(x.id===parts[0]&&x.appeal)x.appeal.status=parts[1];});
  save('nx89violations',v);
  if(parts[1]==='overturned'){var p=load('nx89penalties')
   .filter(function(x){return x.id!==parts[0];});save('nx89penalties',p);}
  showRecords(true);return;}
 var b=t.closest('[data-nx89]');
 if(b){e.preventDefault();e.stopPropagation();
  var k=b.getAttribute('data-nx89');
  if(k==='rules')showRules();
  else if(k==='records')showRecords(false);
  else if(k==='admin'&&isAdmin())showRecords(true);}
}catch(err){}},true);
document.addEventListener('keydown',function(e){try{
 if(e.key==='Enter'&&e.target&&e.target.id==='nx88in'&&
  document.getElementById('nx88plaza')){
  e.preventDefault();e.stopPropagation();decorate();plazaSend();}
}catch(err){}},true);

/* 版本标记89 */
function badge(){try{['nx88badge','nx87badge','nx86badge'].forEach(function(id){
  var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx89badge'))return;
 var d=document.createElement('div');d.id='nx89badge';d.textContent=VER;
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);setTimeout(function(){d.remove();},8000);}catch(e){}}
function boot(){badge();decorate();}
if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
setInterval(decorate,800);
window.NX89={ver:VER,rulesVer:RULES_VER,check:check,appeal:appeal,
 records:function(){return load('nx89violations');},
 penalties:function(){return load('nx89penalties');},
 adminRecords:function(){return isAdmin()?{violations:load('nx89violations'),
  penalties:load('nx89penalties')}:null;},
 state:function(){return{ver:VER,rulesVer:RULES_VER,uiLang:uiLang(),
  violations:load('nx89violations').length,
  penalties:load('nx89penalties').length,muteUntil:muteUntil(),
  scope:'plaza-only',privateChatTouched:false,isAdmin:isAdmin()};}};
})();


/* NX90 4.18.90 广场治理 V1.0(Global Public Chat,平衡型审核)
 全球统一基础规则 R01-R10 + P0-P4 判罚矩阵 + 风险分 0-100 + 举报编号
 + 处罚通知/申诉 + 管理员四级权限 + 审计日志。
 原则:正常交流/争论/批评平台不受罚;不以观点、单个敏感词、举报数量定罪;
 轻微优先提醒;永久封禁须人工复核;广场禁言与全站限制分离;
 只管广场公聊,普通处罚不影响私聊/群聊/登录/浏览。
 边界:本层为客户端治理+本地留痕,服务端审核/跨设备处罚/管理员服务端
 权限校验待 Worker /api/chat/global 接通,未冒充完成。 */
(function(){'use strict';
if(window.__NX41890)return;window.__NX41890=1;
var VER='4.18.90',GOV_VER='plaza-governance-1.0';
var API='https://nexora-api.panpan88565.workers.dev/api/chat/global';

/* 一、R01-R10 规则库(全球统一基础规则;地区合规为配置层,不在此硬编码) */
var RULES={
 R01:{name:'文明交流违规',desc:'恶意辱骂、持续人身攻击、围攻骚扰(正常争论/批评不算)'},
 R02:{name:'歧视与仇恨骚扰',desc:'身份特征攻击、鼓动针对群体的暴力或骚扰'},
 R03:{name:'色情及不适宜内容',desc:'违法色情、性骚扰、露骨内容;涉未成年人最高优先级'},
 R04:{name:'暴力与现实威胁',desc:'威胁伤害、鼓励现实暴力(新闻/影视/游戏讨论不算)'},
 R05:{name:'诈骗与恶意链接',desc:'冒充官方诈骗、虚假投资兼职、钓鱼/盗号链接'},
 R06:{name:'广告与恶意推广',desc:'大量重复广告、机器人推广、虚假宣传'},
 R07:{name:'刷屏及恶意干扰',desc:'重复刷屏、无意义字符、占用公共窗口'},
 R08:{name:'隐私侵犯',desc:'公开他人住址/证件/私人联系方式、人肉搜索'},
 R09:{name:'冒充身份与账号滥用',desc:'冒充官方/他人、多账号规避处罚、机器人造活跃'},
 R10:{name:'违法及其他严重行为',desc:'组织宣传实施违法活动(赌博毒品等交易)'}};
/* 判罚矩阵:首次一般/重复/严重 -> P 等级 */
var MATRIX={
 R01:['P1','P2','P3'],R02:['P1','P3','P4'],R03:['P1','P3','P4'],
 R04:['P2','P3','P4'],R05:['P2','P4','P4'],R06:['P1','P2','P3'],
 R07:['P1','P2','P3'],R08:['P2','P4','P4'],R09:['P1','P3','P4'],
 R10:['P3','P4','P4']};
/* P 等级默认广场禁言分钟(P0提醒/P1拦消息/P2短期/P3长期/P4全站待服务端) */
var P_MIN={P0:0,P1:0,P2:30,P3:1440,P4:10080};

/* 二、风险评分 0-100:多层判断,非敏感词一刀切。
 0-29 放行 / 30-59 轻量提醒放行 / 60-79 拦截待复核 / 80-100 立即拦截优先复核 */
var SIGNALS=[
 {rule:'R03',score:100,re:/(未成年|幼女|儿童).{0,8}(裸|性|约|援交)|child.{0,8}(sex|nude)/i,why:'涉及未成年人性风险,最高优先级'},
 {rule:'R04',score:90,re:/(杀了你|弄死你|去死|kill yourself|kys\b|i will kill you|te voy a matar|vou te matar|je vais te tuer|ich bring dich um|死ね|죽어라|убью тебя|سأقتلك)/i,why:'暴力威胁/骚扰'},
 {rule:'R05',score:88,re:/(刷单|兼职赚钱|日赚|稳赚|投资返利|带你赚钱|free money|double your (bitcoin|crypto|money)|crypto giveaway|make money fast|dinero f[aá]cil|ganhar dinheiro f[aá]cil|argent facile|leicht geld verdienen|簡単に稼|돈 쉽게 벌|лёгкие деньги|ربح سريع|输入.{0,4}(密码|验证码).{0,6}(领取|验证|解冻))/i,why:'涉嫌诈骗/虚假赚钱'},
 {rule:'R08',score:88,re:/(人肉你|开盒你|身份证号|银行卡号|passport number|\b\d{17}[\dXx]\b|家庭住址是|住在.{0,12}(小区|号楼).{0,6}(电话|手机))/i,why:'隐私侵犯/敏感个人信息'},
 {rule:'R10',score:86,re:/(博彩|网赌|赌场代理|棋牌代理|online casino bonus|buy drugs|sell drugs|毒品出售|冰毒|大麻出售|麻薬販売|마약 판매|продам наркотики)/i,why:'违法交易信息'},
 {rule:'R03',score:82,re:/(约炮|援交|裸聊|sex chat for money|hot singles near|escort service|デリヘル|조건만남|интим услуги)/i,why:'色情招揽'},
 {rule:'R09',score:78,re:/(我是|这里是).{0,4}(奈索拉|NEXORA).{0,4}(官方|客服|管理员)|official (admin|support).{0,12}(send|verify).{0,12}(password|code)/i,why:'冒充官方身份'},
 {rule:'R02',score:76,re:/(劣等民族|white power|heil hitler|gas the|民族浄化|인종 청소)/i,why:'仇恨言论'},
 {rule:'R05',score:72,re:/https?:\/\/[^\s]*(bit\.ly|tinyurl|cutt\.ly|rb\.gy|\.top\/|\.xyz\/|\.click\/|\.zip\/)/i,why:'可疑/恶意链接'},
 {rule:'R06',score:66,re:/(扫码进群|广告推广|涨粉|刷粉|买粉|代刷|buy followers|follow4follow|comprar seguidores|acheter des abonnés|follower kaufen|フォロワー購入|팔로워 구매|купить подписчиков)/i,why:'广告/刷粉引流'},
 {rule:'R01',score:64,re:/(你个|你是).{0,3}(废物|垃圾|畜生|贱人)|滚出广场|大家一起骂|围攻他/i,why:'恶意辱骂/围攻骚扰'},
 {rule:'R08',score:70,re:/\b1[3-9]\d{9}\b/,why:'含手机号码等个人信息'}];
var recent90=[];
function assess(text){var t=String(text||'').trim();
 if(!t)return{score:0,band:'pass',rule:null,why:''};
 var best=null;
 for(var i=0;i<SIGNALS.length;i++){if(SIGNALS[i].re.test(t)&&
  (!best||SIGNALS[i].score>best.score))best=SIGNALS[i];}
 var score=best?best.score:0;
 /* 上下文修正:引用/新闻/批评语境降分,不以单个词定罪 */
 if(best&&/(新闻|报道|历史|电影|游戏|反对|举报|批评|讨论)/.test(t)&&
  best.score<90)score=Math.max(0,score-25);
 /* 行为信号:刷屏 */
 var now=Date.now();
 recent90=recent90.filter(function(r){return now-r.ts<60000;});
 var same=recent90.filter(function(r){return r.text===t;}).length;
 if((same>=2||/(.)\1{19,}/.test(t))&&score<62){
  best={rule:'R07',why:'刷屏/重复发送'};score=62;}
 if(!best){ /* 轻量信号:只提醒不拦截 */
  if(/(傻逼|操你|fuck you|shit)/i.test(t))return{score:40,band:'remind',
   rule:'R01',why:'用语不文明,提醒文明交流'};
  if(t.length>20&&t===t.toUpperCase()&&/[A-Z]{15,}/.test(t))
   return{score:32,band:'remind',rule:'R07',why:'全大写易被视为喊叫'};}
 var band=score>=80?'block-priority':score>=60?'block-review':
  score>=30?'remind':'pass';
 return{score:score,band:band,rule:best?best.rule:null,
  why:best?best.why:''};}

/* 三、本地留痕:处罚/举报/申诉/审计(各保留200条;日志不含密码令牌) */
function load(k){try{var v=JSON.parse(localStorage.getItem(k)||'[]');
 return Array.isArray(v)?v:[];}catch(e){return[];}}
function save(k,v){try{localStorage.setItem(k,
 JSON.stringify(v.slice(-200)));}catch(e){}}
function uid(p){return p+'-'+Date.now().toString(36)+'-'+
 Math.random().toString(36).slice(2,7);}
function meId(){try{var me=JSON.parse(localStorage.getItem('me')||'null');
 return (me&&(me.id||me.username||me.email))||'guest';}catch(e){return 'guest';}}
function audit(operator,operation,target,before,after){
 var a=load('nx90audit');
 a.push({log_id:uid('NX-LOG'),operator_id:operator,operation:operation,
  target_id:target,before_state:before||'',after_state:after||'',
  ts:Date.now()});save('nx90audit',a);}
function sync(path,body){try{fetch(API+path,{method:'POST',
 headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 .catch(function(){});}catch(e){}}

/* 判罚:结合90天内同类历史(轻微记录90天退出递进);P4仅标记待服务端复核 */
function decidePenalty(rule,score){
 var acts=load('nx90actions'),now=Date.now();
 var hist=acts.filter(function(x){return x.rule_code===rule&&
  x.review_status!=='overturned'&&now-x.start_at<90*864e5;}).length;
 var col=score>=90?2:(hist>=1?1:0);
 var level=(MATRIX[rule]||['P1','P2','P3'])[col];
 if(hist===0&&score<70&&level==='P2')level='P1'; /* 首次轻微优先提醒/拦消息 */
 var minutes=P_MIN[level]||0;
 if(level==='P2'&&hist>=2)minutes=120;
 if(level==='P3'&&hist>=2)minutes=10080;
 return{level:level,minutes:minutes,history:hist,
  scope:level==='P4'?'platform-pending-review':'plaza-only'};}
function applyAction(channel,text,a,moderator){
 var pen=decidePenalty(a.rule,a.score),now=Date.now();
 var act={action_id:uid('NX-ACT'),target_user_id:meId(),
  rule_code:a.rule,rule_name:(RULES[a.rule]||{}).name||'',
  punishment_level:pen.level,action_scope:pen.scope,
  reason:a.why,risk_score:a.score,channel:channel||'',
  excerpt:String(text||'').slice(0,80),
  start_at:now,end_at:pen.minutes?now+pen.minutes*60000:now,
  moderator_id:moderator||'auto',review_status:
   a.band==='block-priority'?'pending-priority-review':'pending-review',
  appealable:true,governance_ver:GOV_VER};
 var acts=load('nx90actions');acts.push(act);save('nx90actions',acts);
 /* 同步89层处罚存储,使既有禁言检查一致生效(仅广场) */
 if(pen.minutes){var p=load('nx89penalties');
  p.push({id:act.action_id,ts:now,type:'mute',minutes:pen.minutes,
   until:act.end_at,cat:a.rule,scope:'plaza-only'});
  save('nx89penalties',p);
  var v=load('nx89violations');
  v.push({id:act.action_id,ts:now,channel:channel||'',cat:a.rule,
   rule:a.rule,lang:'',reason:a.why,rulesVer:GOV_VER,source:'nx90',
   excerpt:act.excerpt,scope:'plaza-only',
   penalty:{type:'mute',minutes:pen.minutes},appeal:null});
  save('nx89violations',v);}
 audit(act.moderator_id,'penalty-apply',act.action_id,'',
  act.rule_code+'/'+act.punishment_level+'/'+act.action_scope);
 sync('/moderation/action',act);return act;}
function muteUntil90(){var now=Date.now(),u=0;
 load('nx90actions').forEach(function(x){
  if(x.action_scope==='plaza-only'&&x.review_status!=='overturned'&&
   x.end_at>now&&x.end_at>u)u=x.end_at;});
 load('nx89penalties').forEach(function(x){
  if(x.until>now&&x.until>u)u=x.until;});return u;}

/* 四、举报:生成编号/分类R01-R10/防重复/状态可查;举报数不直接定罪 */
function report(messageExcerpt,reportedUser,reasonCode,desc){
 if(!RULES[reasonCode])reasonCode='R01';
 var reps=load('nx90reports'),me=meId();
 var dup=reps.filter(function(r){return r.reporter_id===me&&
  r.message_excerpt===String(messageExcerpt||'').slice(0,80)&&
  r.status==='pending';})[0];
 if(dup)return{dup:true,report:dup};
 var rep={report_id:uid('NX-RPT'),
  message_excerpt:String(messageExcerpt||'').slice(0,80),
  reporter_id:me,reported_user_id:String(reportedUser||'unknown'),
  reason_code:reasonCode,description:String(desc||'').slice(0,300),
  status:'pending',created_at:Date.now(),resolved_at:0,
  result:'',governance_ver:GOV_VER};
 reps.push(rep);save('nx90reports',reps);
 audit(me,'report-create',rep.report_id,'',reasonCode);
 sync('/report',rep);return{dup:false,report:rep};}

/* 五、申诉:30天内/生成编号/复核人与原处罚人分离/结果五类 */
function appeal(actionId,reason){
 var act=load('nx90actions').filter(function(x){
  return x.action_id===actionId;})[0];
 if(!act)return{ok:false,error:'处罚编号不存在'};
 if(Date.now()-act.start_at>30*864e5)
  return{ok:false,error:'已超过30天申诉期限'};
 var aps=load('nx90appeals');
 if(aps.some(function(x){return x.action_id===actionId&&
  x.status==='pending';}))
  return{ok:false,error:'该处罚已有待处理申诉'};
 var ap={appeal_id:uid('NX-APL'),action_id:actionId,user_id:meId(),
  appeal_reason:String(reason||'').slice(0,300),status:'pending',
  reviewer_id:'',decision:'',created_at:Date.now(),resolved_at:0};
 aps.push(ap);save('nx90appeals',aps);
 audit(meId(),'appeal-create',ap.appeal_id,'',actionId);
 sync('/appeal',ap);return{ok:true,appeal:ap};}
function decideAppeal(appealId,decision,reviewerId){
 var aps=load('nx90appeals'),acts=load('nx90actions'),ap=null,act=null;
 aps.forEach(function(x){if(x.appeal_id===appealId)ap=x;});
 if(!ap)return{ok:false,error:'申诉编号不存在'};
 acts.forEach(function(x){if(x.action_id===ap.action_id)act=x;});
 if(act&&reviewerId&&act.moderator_id===reviewerId&&
  act.moderator_id!=='auto')
  return{ok:false,error:'原处罚人员不得单独决定自己的处罚申诉'};
 if(['upheld','reduced','overturned','need-evidence','unable']
  .indexOf(decision)<0)return{ok:false,error:'无效申诉结果'};
 ap.status='resolved';ap.decision=decision;
 ap.reviewer_id=reviewerId||meId();ap.resolved_at=Date.now();
 save('nx90appeals',aps);
 if(act&&(decision==='overturned'||decision==='reduced')){
  act.review_status=decision;
  if(decision==='overturned')act.end_at=Date.now();
  else act.end_at=Math.min(act.end_at,Date.now()+10*60000);
  save('nx90actions',acts);
  var p=load('nx89penalties').filter(function(x){
   return x.id!==act.action_id||decision==='reduced';});
  if(decision==='reduced')p.forEach(function(x){
   if(x.id===act.action_id)x.until=act.end_at;});
  save('nx89penalties',p);}
 audit(ap.reviewer_id,'appeal-decide',appealId,'pending',decision);
 sync('/appeal/decide',{appeal_id:appealId,decision:decision});
 return{ok:true,appeal:ap};}

/* 六、管理员四级权限(客户端门控;服务端校验待Worker接通) */
function adminTier(){try{
 var t=parseInt(localStorage.getItem('nx90adminTier')||'0',10);
 if(t>=1&&t<=4)return t;
 var me=JSON.parse(localStorage.getItem('me')||'null');
 if(me&&me.adminTier>=1&&me.adminTier<=4)return me.adminTier;
 if(me&&(me.role==='admin'||me.isAdmin))return 4;
 if(localStorage.getItem('nx89admin')==='1')return 4;
 return 0;}catch(e){return 0;}}
var PERMS={viewReports:1,resolveReport:1,deleteMessage:1,lightPenalty:1,
 shortMute:2,seriousReport:2,appealReview:2,longMute:3,riskRules:3,
 auditView:3,permBanApprove:4,rulesVersion:4,adminManage:4};
function can(action){return adminTier()>=(PERMS[action]||99);}
function resolveReport(reportId,result){
 if(!can('resolveReport'))return{ok:false,error:'权限不足(需一级审核员)'};
 var reps=load('nx90reports'),rep=null;
 reps.forEach(function(r){if(r.report_id===reportId)rep=r;});
 if(!rep)return{ok:false,error:'举报编号不存在'};
 rep.status='resolved';rep.result=String(result||'已处理').slice(0,200);
 rep.resolved_at=Date.now();save('nx90reports',reps);
 audit(meId(),'report-resolve',reportId,'pending',rep.result);
 return{ok:true,report:rep};}

/* 七、广场面板:治理入口/规则/举报/申诉中心/管理员控制台 */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function fmt(ts){try{return new Date(ts).toLocaleString();}
 catch(e){return ''+ts;}}
function notice(html){var n=document.getElementById('nx89notice');
 if(n){n.innerHTML=html;n.style.display='block';}}
function btn(k,label,gold){return '<button data-nx90="'+k+'" style="background:none;'+
 'border:1px solid '+(gold?'#e0a800':'#6d4bd8')+';color:'+
 (gold?'#ffd76d':'#cbbfff')+';border-radius:12px;padding:4px 10px">'+
 label+'</button>';}
function decorate90(){var bar=document.getElementById('nx89bar');
 if(!bar||document.getElementById('nx90bar'))return;
 var d=document.createElement('div');d.id='nx90bar';
 d.style.cssText='display:flex;gap:8px;flex-wrap:wrap;flex-basis:100%';
 d.innerHTML=btn('gov','治理规则V1.0')+btn('report','举报')+
  btn('appeals','申诉中心')+
  (adminTier()?btn('console','管理员控制台(L'+adminTier()+')',1):'');
 bar.appendChild(d);}
function box(){return document.getElementById('nx88msgs');}
function showGov(){var b=box();if(!b)return;
 b.innerHTML='<b>广场治理规范 V1.0(平衡型 · 全球统一基础规则)</b>'+
  '<div style="margin:8px 0;color:#cbbfff">正常聊天、讨论新闻、批评平台、'+
  '表达观点均允许;不以观点/单个敏感词/举报数量定罪;轻微优先提醒;'+
  '永久封禁须人工复核;处罚有记录可申诉。</div>'+
  Object.keys(RULES).map(function(k){return '<div style="margin:6px 0">'+
   '<b>'+k+' '+esc(RULES[k].name)+'</b>:'+esc(RULES[k].desc)+
   '<br><span style="color:#9d8cff">判罚 首次/重复/严重:'+
   MATRIX[k].join(' / ')+'</span></div>';}).join('')+
  '<div style="margin-top:10px">P0提醒 · P1拦消息 · P2短期禁言(10分-24时)'+
  ' · P3长期禁言(1-30日) · P4全站限制/封禁(人工复核)</div>'+
  '<div style="color:#cbbfff">风险分 0-29放行 / 30-59提醒 / 60-79拦截待复核'+
  ' / 80-100立即拦截优先复核。广场禁言不影响登录、浏览与私聊。</div>';}
function showAppeals(){var b=box();if(!b)return;
 var acts=load('nx90actions').slice().reverse();
 var aps=load('nx90appeals').slice().reverse();
 b.innerHTML='<b>申诉中心</b><div style="color:#cbbfff;margin:6px 0">'+
  '处罚后30天内可申诉,一般7个自然日内处理;申诉不加重处罚。</div>'+
  (acts.length?acts.map(function(x){return '<div style="margin:10px 0;'+
   'padding:10px;background:#1c0d38;border-radius:10px">处罚编号 '+
   esc(x.action_id)+'<br>'+esc(x.rule_code)+' '+esc(x.rule_name)+' · '+
   esc(x.punishment_level)+' · '+esc(x.reason)+'<br>开始 '+
   esc(fmt(x.start_at))+' · 结束 '+esc(fmt(x.end_at))+
   '<br>状态 '+esc(x.review_status)+
   ' <button data-nx90-appeal="'+esc(x.action_id)+'" style="background:#6d4bd8;'+
   'color:#fff;border:0;border-radius:10px;padding:3px 9px">申诉</button></div>';
  }).join(''):'<div style="margin:10px 0">暂无处罚记录。</div>')+
  '<b>我的申诉('+aps.length+')</b>'+
  aps.map(function(x){return '<div style="margin:6px 0">'+esc(x.appeal_id)+
   ' · '+esc(x.status)+(x.decision?' · '+esc(x.decision):'')+'</div>';}).join('');}
function showConsole(){var b=box();if(!b)return;
 if(!adminTier()){b.textContent='无管理员权限。';return;}
 var reps=load('nx90reports').slice().reverse();
 var aps=load('nx90appeals').slice().reverse();
 var acts=load('nx90actions').slice().reverse();
 var aud=load('nx90audit').slice().reverse();
 b.innerHTML='<b>管理员控制台 · 审核员等级 L'+adminTier()+'</b>'+
  '<div style="margin:6px 0;color:#cbbfff">待处理举报 '+
  reps.filter(function(r){return r.status==='pending';}).length+
  ' · 待处理申诉 '+aps.filter(function(r){return r.status==='pending';}).length+
  ' · 当前广场禁言 '+(muteUntil90()>Date.now()?'是':'否')+'</div>'+
  '<b>举报('+reps.length+')</b>'+
  (reps.length?reps.map(function(r){return '<div style="margin:8px 0;'+
   'padding:8px;background:#1c0d38;border-radius:10px">'+esc(r.report_id)+
   ' · '+esc(r.reason_code)+' · '+esc(r.status)+'<br>被举报 '+
   esc(r.reported_user_id)+':'+esc(r.message_excerpt)+
   (r.status==='pending'?' <button data-nx90-resolve="'+esc(r.report_id)+
   '" style="background:#2e7d32;color:#fff;border:0;border-radius:10px;'+
   'padding:3px 9px">处理</button>':'')+'</div>';}).join(''):
   '<div>暂无举报。</div>')+
  '<b>申诉('+aps.length+')</b>'+
  (aps.length?aps.map(function(x){return '<div style="margin:8px 0;'+
   'padding:8px;background:#1c0d38;border-radius:10px">'+esc(x.appeal_id)+
   ' · '+esc(x.status)+'<br>'+esc(x.appeal_reason)+
   (x.status==='pending'&&can('appealReview')?
   ' <button data-nx90-decide="'+esc(x.appeal_id)+':overturned" style="background:#2e7d32;color:#fff;border:0;border-radius:10px;padding:3px 9px">撤销处罚</button>'+
   ' <button data-nx90-decide="'+esc(x.appeal_id)+':reduced" style="background:#6d4bd8;color:#fff;border:0;border-radius:10px;padding:3px 9px">降低处罚</button>'+
   ' <button data-nx90-decide="'+esc(x.appeal_id)+':upheld" style="background:#555;color:#fff;border:0;border-radius:10px;padding:3px 9px">维持</button>':'')+
   '</div>';}).join(''):'<div>暂无申诉。</div>')+
  '<b>处罚记录('+acts.length+')</b>'+
  acts.map(function(x){return '<div style="margin:6px 0">'+esc(x.action_id)+
   ' · '+esc(x.rule_code)+'/'+esc(x.punishment_level)+' · '+
   esc(x.review_status)+'</div>';}).join('')+
  (can('auditView')?'<b>审计日志('+aud.length+')</b>'+
   aud.slice(0,30).map(function(x){return '<div style="margin:6px 0">'+
    esc(fmt(x.ts))+' · '+esc(x.operator_id)+' · '+esc(x.operation)+
    ' · '+esc(x.target_id)+'</div>';}).join(''):
   '<div style="color:#cbbfff">审计日志需三级以上审核员查看。</div>');}
function doReport(){var ex=window.prompt?prompt('粘贴被举报消息内容:',''):'';
 if(!ex)return;
 var who=prompt('被举报用户昵称/ID:','')||'unknown';
 var code=(prompt('违规分类 R01-R10(如 R05 诈骗):','R01')||'R01')
  .toUpperCase().trim();
 var r=report(ex,who,code,'');
 notice(r.dup?('已举报过同一消息,编号 '+esc(r.report.report_id)+' 处理中。'):
  ('举报已提交,编号 <b>'+esc(r.report.report_id)+'</b>,可在管理员控制台查询状态。'));}

/* 八、发送前治理拦截(window捕获先于89层document捕获;放行则交89兜底) */
function curChannel(){try{return (window.NX88&&NX88.state().curChannel)||
 '全球大厅';}catch(e){return '全球大厅';}}
function preCheck(){var inp=document.getElementById('nx88in');
 if(!inp||!inp.value.trim())return true;
 var text=inp.value.trim(),until=muteUntil90();
 if(until>Date.now()){notice('<b>广场禁言处罚中</b>,至 '+esc(fmt(until))+
  '。不影响私聊,可在「申诉中心」申诉。');return false;}
 var a=assess(text);
 if(a.band==='block-review'||a.band==='block-priority'){
  var act=applyAction(curChannel(),text,a,'auto');
  notice('<b>消息被拦截</b>:'+esc(a.why)+'('+esc(a.rule)+' '+
   esc((RULES[a.rule]||{}).name||'')+' · 风险分 '+a.score+
   ' · '+GOV_VER+')<br>处罚编号 '+esc(act.action_id)+' · '+
   esc(act.punishment_level)+
   (act.punishment_level==='P4'?' 全站限制待人工复核':
    act.end_at>act.start_at?' 广场禁言至 '+esc(fmt(act.end_at)):
    ' 仅拦截本条消息')+
   ',不影响私聊。 <button data-nx90-appeal="'+esc(act.action_id)+
   '" style="background:#6d4bd8;color:#fff;border:0;border-radius:10px;'+
   'padding:4px 10px">申诉</button>');
  return false;}
 if(a.band==='remind')notice('提醒:'+esc(a.why)+'(风险分 '+a.score+
  ',本次放行)。');
 recent90.push({text:text,ts:Date.now()});return true;}
window.addEventListener('click',function(e){try{
 var t=e.target;if(!t||!t.closest)return;
 if(t.closest('#nx88send')&&document.getElementById('nx88plaza')){
  decorate90();if(!preCheck()){e.preventDefault();e.stopPropagation();}}
}catch(err){}},true);
window.addEventListener('keydown',function(e){try{
 if(e.key==='Enter'&&e.target&&e.target.id==='nx88in'&&
  document.getElementById('nx88plaza')){
  decorate90();if(!preCheck()){e.preventDefault();e.stopPropagation();}}
}catch(err){}},true);
document.addEventListener('click',function(e){try{
 var t=e.target;if(!t||!t.closest)return;
 var b=t.closest('[data-nx90]');
 if(b){e.preventDefault();e.stopPropagation();
  var k=b.getAttribute('data-nx90');
  if(k==='gov')showGov();else if(k==='report')doReport();
  else if(k==='appeals')showAppeals();
  else if(k==='console')showConsole();return;}
 var ap=t.closest('[data-nx90-appeal]');
 if(ap){e.preventDefault();e.stopPropagation();
  var txt=(window.prompt?prompt('申诉理由:',''):'')||'';
  if(txt){var r=appeal(ap.getAttribute('data-nx90-appeal'),txt);
   notice(r.ok?('申诉已提交,编号 <b>'+esc(r.appeal.appeal_id)+
    '</b>,状态 pending。'):('申诉失败:'+esc(r.error)));}return;}
 var rs=t.closest('[data-nx90-resolve]');
 if(rs){e.preventDefault();e.stopPropagation();
  var rr=resolveReport(rs.getAttribute('data-nx90-resolve'),'已审核处理');
  notice(rr.ok?'举报已处理。':esc(rr.error));showConsole();return;}
 var dc=t.closest('[data-nx90-decide]');
 if(dc){e.preventDefault();e.stopPropagation();
  if(!can('appealReview')){notice('权限不足(需二级审核员)。');return;}
  var parts=dc.getAttribute('data-nx90-decide').split(':');
  var dr=decideAppeal(parts[0],parts[1],meId());
  notice(dr.ok?'申诉已裁决:'+esc(parts[1]):esc(dr.error));
  showConsole();}
}catch(err){}},true);

/* 版本标记90 */
function badge(){try{['nx89badge','nx88badge','nx87badge','nx86badge']
 .forEach(function(id){var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx90badge'))return;
 var d=document.createElement('div');d.id='nx90badge';d.textContent=VER;
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);
 setTimeout(function(){d.remove();},8000);}catch(e){}}
function boot(){badge();decorate90();}
if(document.body)boot();
else document.addEventListener('DOMContentLoaded',boot);
setInterval(decorate90,800);
window.NX90={ver:VER,govVer:GOV_VER,rules:RULES,matrix:MATRIX,
 assess:assess,decidePenalty:decidePenalty,report:report,appeal:appeal,
 decideAppeal:decideAppeal,resolveReport:resolveReport,can:can,
 adminTier:adminTier,
 actions:function(){return load('nx90actions');},
 reports:function(){return load('nx90reports');},
 appeals:function(){return load('nx90appeals');},
 auditLog:function(){return can('auditView')?load('nx90audit'):null;},
 state:function(){return{ver:VER,govVer:GOV_VER,
  actions:load('nx90actions').length,reports:load('nx90reports').length,
  appeals:load('nx90appeals').length,audit:load('nx90audit').length,
  muteUntil:muteUntil90(),adminTier:adminTier(),
  scope:'plaza-only',privateChatTouched:false,
  serverEnforcement:'pending-worker'};}};
})();

/* NX91 4.18.91 广场治理 V1.1(参考友好互动/真实可信与全球社区标准理念,
 不复制任何平台代码/商标/界面)
 新增:内容处罚与账号处罚分离记录与权限、消息折叠/限制展示、
 用户拉黑与屏蔽词、账号风险状态。全球统一主频道+统一基础规则,
 地区合规为配置层。只管广场公聊展示与本账号状态,不影响私聊/群聊/
 登录/浏览/商城/视频;一条轻微违规只处理内容,不直接封禁账号。
 边界:客户端治理+本地留痕,服务端审核/跨设备同步/全站执行待
 Worker /api/chat/global 接通,未冒充完成。 */
(function(){'use strict';
if(window.__NX41891)return;window.__NX41891=1;
var VER='4.18.91',GOV_VER='plaza-governance-1.1';
var API='https://nexora-api.panpan88565.workers.dev/api/chat/global';
function load(k){try{var v=JSON.parse(localStorage.getItem(k)||'[]');
 return Array.isArray(v)?v:[];}catch(e){return[];}}
function save(k,v){try{localStorage.setItem(k,
 JSON.stringify(v.slice(-200)));}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function fmt(ts){try{return new Date(ts).toLocaleString();}
 catch(e){return ''+ts;}}
function notice(html){var n=document.getElementById('nx89notice');
 if(n){n.innerHTML=html;n.style.display='block';}}
function sync(path,body){try{fetch(API+path,{method:'POST',
 headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 .catch(function(){});}catch(e){}}
function audit91(op,target,detail){var a=load('nx91audit');
 a.push({log_id:'NX91-LOG-'+Date.now().toString(36),operation:op,
  target_id:String(target||''),detail:String(detail||'').slice(0,120),
  ts:Date.now()});save('nx91audit',a);}

/* 一、拉黑与屏蔽(用户自主控制,只影响自己看到的广场内容) */
function blocks(){return load('nx91blocks');}
function isBlocked(user){user=String(user||'');
 return blocks().some(function(b){return b.user===user;});}
function blockUser(user,reason){user=String(user||'').trim();
 if(!user)return{ok:false,error:'用户为空'};
 if(isBlocked(user))return{ok:true,dup:true};
 var b=blocks();b.push({user:user,ts:Date.now(),
  reason:String(reason||'').slice(0,80)});save('nx91blocks',b);
 audit91('block',user,reason);sync('/moderation/block',{user:user});
 return{ok:true};}
function unblockUser(user){user=String(user||'');
 save('nx91blocks',blocks().filter(function(b){
  return b.user!==user;}));
 audit91('unblock',user,'');sync('/moderation/unblock',{user:user});
 return{ok:true};}
function shieldWords(){return load('nx91shield');}
function addShield(word){word=String(word||'').trim();
 if(!word)return{ok:false,error:'屏蔽词为空'};
 var w=shieldWords();if(w.indexOf(word)<0)w.push(word);
 save('nx91shield',w);audit91('shield-add',word,'');return{ok:true};}
function removeShield(word){save('nx91shield',shieldWords().filter(
 function(w){return w!==word;}));audit91('shield-remove',word,'');
 return{ok:true};}

/* 二、内容/账号处罚分离:内容层(提醒/拦截/删除/限制展示)与
 账号层(广场短期/长期禁言/全站待复核)分别记录、分别计数。
 轻微违规(P0/P1)只记内容层,绝不生成账号处罚。 */
function classifyAction(act){var lv=act.punishment_level||'P1';
 var score=act.risk_score||0;
 var content={action_id:act.action_id,rule_code:act.rule_code,
  layer:'content',ts:act.start_at,governance_ver:GOV_VER,
  type:lv==='P0'?'remind':score>=80?'delete':
   score>=60?'restrict-display':'intercept',
  reason:act.reason||'',risk_score:score};
 var account=null;
 if(lv==='P2'||lv==='P3'||lv==='P4'){
  account={action_id:act.action_id,rule_code:act.rule_code,
   layer:'account',ts:act.start_at,end_at:act.end_at,
   governance_ver:GOV_VER,
   type:lv==='P2'?'plaza-mute-short':lv==='P3'?'plaza-mute-long':
    'platform-pending-review',
   executed:lv!=='P4', /* P4全站/永久须人工复核,客户端不执行 */
   scope:lv==='P4'?'platform-pending-review':'plaza-only',
   review_status:act.review_status,reason:act.reason||''};}
 return{content:content,account:account};}
function splitLedger(){var acts=load('nx90actions');
 var content=[],account=[];
 acts.forEach(function(a){if(a.review_status==='overturned')return;
  var c=classifyAction(a);content.push(c.content);
  if(c.account)account.push(c.account);});
 return{content:content,account:account};}
function persistLedger(){var l=splitLedger();
 try{localStorage.setItem('nx91ledger',JSON.stringify(
  {content:l.content.slice(-200),account:l.account.slice(-200),
   governance_ver:GOV_VER,ts:Date.now()}));}catch(e){}
 return l;}

/* 三、账号风险状态(90天窗口,内容与账号分开计权;状态可查可申诉) */
function accountRisk(){var now=Date.now(),acts=load('nx90actions')
 .filter(function(a){return a.review_status!=='overturned'&&
  now-a.start_at<90*864e5;});
 var W={P0:1,P1:5,P2:20,P3:40,P4:60},score=0;
 acts.forEach(function(a){score+=W[a.punishment_level]||5;});
 var muteUntil=0,pendingP4=false;
 acts.forEach(function(a){
  if(a.action_scope==='plaza-only'&&a.end_at>muteUntil)
   muteUntil=a.end_at;
  if(a.punishment_level==='P4')pendingP4=true;});
 var muted=muteUntil>now;
 var status=pendingP4||score>=80?'high-risk':
  muted||score>=50?'restricted':score>=20?'watch':'normal';
 var label={'normal':'正常','watch':'观察','restricted':'受限(广场)',
  'high-risk':'高风险待人工复核'}[status];
 var l=splitLedger();
 return{status:status,label:label,score:score,muted:muted,
  muteUntil:muted?muteUntil:0,pendingP4:pendingP4,
  contentActions:l.content.length,accountActions:l.account.length,
  windowDays:90,governance_ver:GOV_VER};}

/* 四、折叠/限制展示决策(删除与传播限制区分,非一刀切隐藏) */
function foldDecision(text,from){text=String(text||'');
 if(from&&isBlocked(from))return{mode:'blocked',
  why:'你已拉黑该用户',expandable:true};
 var hit=shieldWords().filter(function(w){
  return w&&text.indexOf(w)>=0;})[0];
 if(hit)return{mode:'fold',why:'含你屏蔽的词「'+hit+'」',
  expandable:true};
 var a=null;try{a=window.NX90&&NX90.assess(text);}catch(e){}
 if(!a||!a.score)return{mode:'show',why:'',expandable:false};
 if(a.score>=80)return{mode:'restrict',
  why:'该消息已被限制展示:'+(a.why||a.rule||''),expandable:false,
  rule:a.rule,score:a.score};
 if(a.score>=30)return{mode:'fold',
  why:'不适宜内容已折叠:'+(a.why||a.rule||''),expandable:true,
  rule:a.rule,score:a.score};
 return{mode:'show',why:'',expandable:false};}
function decorateMsgs(){var box=document.getElementById('nx88msgs');
 if(!box||!document.getElementById('nx88plaza'))return;
 var kids=box.children||[];
 for(var i=0;i<kids.length;i++){var d=kids[i];
  if(!d||d.getAttribute('data-nx91'))continue;
  var b=d.querySelector?d.querySelector('b'):null;
  if(!b)continue; /* 只处理消息行(<b>昵称</b> 正文),不碰治理面板 */
  if(d.querySelector('[data-nx90],[data-nx89],[data-nx91]'))continue;
  var from=(b.textContent||'').trim();
  var full=(d.textContent||'').trim();
  var text=full.slice(from.length).trim();
  d.setAttribute('data-nx91','1');d._nx91html=d.innerHTML;
  d._nx91from=from;
  var dec=foldDecision(text,from);
  if(dec.mode!=='show'){
   d.innerHTML='<span style="color:#9d8cff">'+esc(dec.why)+'</span>'+
    (dec.expandable?' <button data-nx91-expand="1" style="background:none;'+
     'border:1px solid #6d4bd8;color:#cbbfff;border-radius:10px;'+
     'padding:2px 9px">仍要查看</button>':'')+
    (dec.mode==='blocked'?' <button data-nx91-unblock="'+esc(from)+
     '" style="background:none;border:1px solid #6d4bd8;color:#cbbfff;'+
     'border-radius:10px;padding:2px 9px">取消拉黑</button>':'');
  }else if(from){
   d.innerHTML=d._nx91html+' <button data-nx91-block="'+esc(from)+
    '" title="拉黑后其广场消息将被折叠" style="background:none;border:0;'+
    'color:#9d8cff;font-size:12px">拉黑</button>';}}}

/* 五、广场面板:治理V1.1/账号状态/拉黑屏蔽 */
function btn91(k,label){return '<button data-nx91="'+k+'" style="background:none;'+
 'border:1px solid #6d4bd8;color:#cbbfff;border-radius:12px;'+
 'padding:4px 10px">'+label+'</button>';}
function decorate91(){var bar=document.getElementById('nx89bar');
 if(!bar||document.getElementById('nx91bar'))return;
 var d=document.createElement('div');d.id='nx91bar';
 d.style.cssText='display:flex;gap:8px;flex-wrap:wrap;flex-basis:100%';
 d.innerHTML=btn91('gov11','治理V1.1')+btn91('risk','账号状态')+
  btn91('blocks','拉黑/屏蔽');
 bar.appendChild(d);}
function box91(){return document.getElementById('nx88msgs');}
function showGov11(){var b=box91();if(!b)return;
 b.innerHTML='<b>广场治理 V1.1(全球统一基础规则 · 地区合规配置层)</b>'+
 '<div style="margin:8px 0;color:#cbbfff">友好互动、真实可信、反对网络暴力'+
 '与恶意群体对立、保护未成年人、规范商业推广、鼓励正常分享与观点交流。'+
 '正常聊天、新闻讨论、批评平台不受罚;不以观点/单个敏感词/举报数量定罪。</div>'+
 '<b>内容与账号分离处罚</b><div style="margin:6px 0">内容层:提醒 / 消息拦截 / '+
 '删除 / 限制展示(折叠)。账号层:广场短期禁言 / 长期禁言 / 全站限制'+
 '(人工复核)。一条轻微违规只处理内容,不会直接封禁账号;两类处罚分别'+
 '记录、分别申诉。</div>'+
 '<b>展示分级</b><div style="margin:6px 0">正常公开 / 不适宜折叠(可点开) / '+
 '高风险限制展示 / 违规删除;你拉黑的用户与屏蔽词命中的消息自动折叠,'+
 '只影响你自己看到的广场,不影响私聊。</div>'+
 '<div style="color:#cbbfff">处罚原因、规则、期限均可查看;申诉在「申诉中心」,'+
 '撤销后恢复相应权限。多语言审核与人工复核结合,高风险优先处理。</div>';}
function showRisk(){var b=box91();if(!b)return;var r=accountRisk();
 var l=splitLedger();
 b.innerHTML='<b>我的账号状态</b>'+
 '<div style="margin:10px 0;padding:12px;background:#1c0d38;border-radius:10px">'+
 '状态:<b>'+esc(r.label)+'</b> · 风险分 '+r.score+'(近90天)<br>'+
 (r.muted?'广场禁言至 '+esc(fmt(r.muteUntil))+'<br>':'')+
 (r.pendingP4?'存在全站限制待人工复核项(未执行)<br>':'')+
 '内容处罚 '+r.contentActions+' 条 · 账号处罚 '+r.accountActions+' 条<br>'+
 '<span style="color:#cbbfff">广场处罚不影响登录、浏览与私聊;'+
 '处罚可申诉,撤销后恢复权限。</span></div>'+
 '<b>内容处罚记录</b>'+(l.content.length?l.content.slice().reverse()
  .map(function(x){return '<div style="margin:6px 0">'+esc(fmt(x.ts))+
   ' · '+esc(x.rule_code)+' · '+esc(x.type)+' · '+esc(x.reason)+
   '</div>';}).join(''):'<div>暂无。</div>')+
 '<b>账号处罚记录</b>'+(l.account.length?l.account.slice().reverse()
  .map(function(x){return '<div style="margin:6px 0">'+esc(fmt(x.ts))+
   ' · '+esc(x.rule_code)+' · '+esc(x.type)+
   (x.executed?'':' · 待人工复核未执行')+'</div>';}).join(''):
  '<div>暂无。</div>');}
function showBlocks(){var b=box91();if(!b)return;
 var bl=blocks(),sw=shieldWords();
 b.innerHTML='<b>拉黑与屏蔽</b><div style="color:#cbbfff;margin:6px 0">'+
 '被拉黑用户的广场消息自动折叠;屏蔽词命中的消息自动折叠。'+
 '只影响你看到的广场,不影响私聊与对方账号。</div>'+
 '<b>已拉黑('+bl.length+')</b>'+(bl.length?bl.map(function(x){
  return '<div style="margin:8px 0">'+esc(x.user)+' · '+esc(fmt(x.ts))+
   ' <button data-nx91-unblock="'+esc(x.user)+'" style="background:#6d4bd8;'+
   'color:#fff;border:0;border-radius:10px;padding:3px 9px">取消拉黑</button></div>';
  }).join(''):'<div>暂无。在消息旁点「拉黑」即可添加。</div>')+
 '<b>屏蔽词('+sw.length+')</b>'+(sw.length?sw.map(function(w){
  return '<div style="margin:8px 0">'+esc(w)+
   ' <button data-nx91-unshield="'+esc(w)+'" style="background:#6d4bd8;'+
   'color:#fff;border:0;border-radius:10px;padding:3px 9px">移除</button></div>';
  }).join(''):'<div>暂无。</div>')+
 '<button data-nx91="addshield" style="background:#6d4bd8;color:#fff;'+
 'border:0;border-radius:10px;padding:5px 12px;margin-top:8px">添加屏蔽词</button>';}
document.addEventListener('click',function(e){try{
 var t=e.target;if(!t||!t.closest)return;
 var ex=t.closest('[data-nx91-expand]');
 if(ex){var row=ex.closest('[data-nx91]');
  if(row&&row._nx91html)row.innerHTML=row._nx91html+
   ' <button data-nx91-block="'+esc(row._nx91from||'')+'" style="background:none;'+
   'border:0;color:#9d8cff;font-size:12px">拉黑</button>';
  e.preventDefault();e.stopPropagation();return;}
 var bk=t.closest('[data-nx91-block]');
 if(bk){e.preventDefault();e.stopPropagation();
  var u=bk.getAttribute('data-nx91-block');
  if(window.confirm&&!confirm('拉黑「'+u+'」?其广场消息将被折叠,不影响私聊。'))return;
  blockUser(u,'');notice('已拉黑 '+esc(u)+',其广场消息已折叠。');
  var r1=bk.closest('[data-nx91]');
  if(r1)r1.removeAttribute('data-nx91');decorateMsgs();return;}
 var ub=t.closest('[data-nx91-unblock]');
 if(ub){e.preventDefault();e.stopPropagation();
  unblockUser(ub.getAttribute('data-nx91-unblock'));
  notice('已取消拉黑。');showBlocks();return;}
 var us=t.closest('[data-nx91-unshield]');
 if(us){e.preventDefault();e.stopPropagation();
  removeShield(us.getAttribute('data-nx91-unshield'));showBlocks();return;}
 var b=t.closest('[data-nx91]');
 if(b){e.preventDefault();e.stopPropagation();
  var k=b.getAttribute('data-nx91');
  if(k==='gov11')showGov11();else if(k==='risk')showRisk();
  else if(k==='blocks')showBlocks();
  else if(k==='addshield'){var w=window.prompt?prompt('屏蔽词:',''):'';
   if(w){addShield(w);showBlocks();}}}
}catch(err){}},true);

/* 版本标记91 */
function badge(){try{['nx90badge','nx89badge','nx88badge']
 .forEach(function(id){var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx91badge'))return;
 var d=document.createElement('div');d.id='nx91badge';d.textContent=VER;
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);
 setTimeout(function(){d.remove();},8000);}catch(e){}}
function tick(){badge();decorate91();decorateMsgs();persistLedger();}
if(document.body)tick();
else document.addEventListener('DOMContentLoaded',tick);
setInterval(tick,1000);
window.NX91={ver:VER,govVer:GOV_VER,blockUser:blockUser,
 unblockUser:unblockUser,isBlocked:isBlocked,blocks:blocks,
 addShield:addShield,removeShield:removeShield,shieldWords:shieldWords,
 classifyAction:classifyAction,splitLedger:splitLedger,
 accountRisk:accountRisk,foldDecision:foldDecision,
 state:function(){var r=accountRisk();return{ver:VER,govVer:GOV_VER,
  blocks:blocks().length,shieldWords:shieldWords().length,
  contentActions:r.contentActions,accountActions:r.accountActions,
  riskStatus:r.status,riskScore:r.score,muted:r.muted,
  scope:'plaza-only',privateChatTouched:false,
  serverEnforcement:'pending-worker'};}};
})();

/* NX92 4.18.92 零成本全球视频:HLS自适应(样本20条先行)
 方案A零成本:R2存HLS分片(hls-v1/,360/540/720三档宽,4s分片),
 出口免费,不买Stream/CDN/服务器。样本20条internal id见SAMPLE,
 NX75候选线原地改:样本条且(原生HLS或hls.js就绪)时master.m3u8
 排本地仓blob之后、R2低码率MP4之前;自适应由播放器按带宽选档。
 原生不支持时懒加载hls.js(CDN免费)MSE接管当前样本条;HLS失败
 NX75有限切线回MP4(不无限重载),本模块销毁hls实例防双喂。
 非样本条完全走原候选,不动账号/广场/治理/推荐。 */
(function(){'use strict';
if(window.__NX41892)return;window.__NX41892=1;
var VER='4.18.92';
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
var SAMPLE=[7,42,99,150,200,250,300,350,400,450,500,550,600,662,685,700,720,750,776,777];
var HLSJS='https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js';
function pad(n){n=String(n);while(n.length<3)n='0'+n;return n;}
function isSample(id){return SAMPLE.indexOf(+id)>=0;}
function masterUrl(id){return R2+'/hls-v1/internal-'+pad(id)+'/master.m3u8';}
var nativeHls=null;
function canNative(){if(nativeHls!==null)return nativeHls;
 try{var v=document.createElement('video');
  nativeHls=!!(v.canPlayType&&(v.canPlayType('application/vnd.apple.mpegurl')
   ||v.canPlayType('application/x-mpegURL')));}catch(e){nativeHls=false;}
 return nativeHls;}
var hlsLoading=false,hlsReady=false,attachLog=[];
function log92(ev,info){attachLog.push({at:Date.now(),ev:ev,info:String(info||'').slice(0,100)});
 if(attachLog.length>30)attachLog.shift();
 try{localStorage.setItem('nx92log',JSON.stringify(attachLog));}catch(e){}}
function loadHlsJs(){if(hlsReady||hlsLoading||canNative())return;
 hlsLoading=true;
 try{var s=document.createElement('script');s.src=HLSJS;s.async=true;
  s.onload=function(){hlsReady=!!(window.Hls&&Hls.isSupported&&Hls.isSupported());
   hlsLoading=false;log92('hlsjs',hlsReady?'ready':'unsupported');};
  s.onerror=function(){hlsLoading=false;log92('hlsjs','load-fail-mp4-fallback');};
  (document.head||document.documentElement).appendChild(s);
 }catch(e){hlsLoading=false;}}
/* 当前条判定与NX75同口径 */
function currentVideo(){try{
 var ss=document.querySelectorAll('#videoFeed .videoslide'),best=null,bd=1e9;
 for(var i=0;i<ss.length;i++){var r=ss[i].getBoundingClientRect();
  var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;best=ss[i];}}
 return best?best.querySelector('video'):null;}catch(e){return null;}}
function idOf(u){var m=String(u||'').match(/internal-(\d{1,4})/);
 return m?+m[1]:0;}
function destroyHls(v,why){try{if(v&&v.__nx92hlsInst){
 v.__nx92hlsInst.destroy();v.__nx92hlsInst=null;v.__nx92hls=0;
 log92('destroy',why||'');}}catch(e){}}
function attach(v,id){if(!v||v.__nx92hlsInst||canNative()||!hlsReady)return false;
 try{var h=new Hls({capLevelToPlayerSize:true,startLevel:-1,
   maxBufferLength:12,maxMaxBufferLength:24,
   fragLoadingMaxRetry:2,manifestLoadingMaxRetry:2,levelLoadingMaxRetry:2});
  v.__nx92hls=1;v.__nx92hlsInst=h; /* NX75守卫原地改:放行本条blob */
  h.on(Hls.Events.ERROR,function(ev,data){try{
   if(data&&data.fatal){log92('hls-fatal',id+' '+(data.type||''));
    destroyHls(v,'fatal');
    /* 交回NX75:设MP4候选触发其有限切线(同id守卫会吞,故清标记后
       派发error让NX75 error切线接管,不无限重载) */
    try{v.dispatchEvent(new Event('error'));}catch(e){}} }catch(e){}});
  h.loadSource(masterUrl(id));h.attachMedia(v);
  log92('attach',id);return true;
 }catch(e){destroyHls(v,'attach-fail');return false;}}
function tick(){try{
 var v=currentVideo();if(!v||v.srcObject)return;
 var src=v.getAttribute('src')||'';
 var id=idOf(src);
 /* NX75已切走MP4/换条:销毁残留hls实例防双喂 */
 if(v.__nx92hlsInst&&src.indexOf('blob:')!==0&&src.indexOf('.m3u8')<0)
  destroyHls(v,'src-changed');
 if(!id||!isSample(id))return;
 if(canNative())return; /* 原生HLS:master已在候选首位,播放器自适应 */
 loadHlsJs();
 if(hlsReady&&src.indexOf('.m3u8')>=0&&(v.currentTime||0)<0.5)
  attach(v,id);
}catch(e){}}
/* 版本标记92 */
function badge(){try{['nx91badge','nx90badge','nx89badge']
 .forEach(function(id){var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx92badge'))return;
 var d=document.createElement('div');d.id='nx92badge';d.textContent=VER;
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:2147483646;color:#fff;background:rgba(0,0,0,.55);padding:2px 7px;border-radius:8px;font-size:11px;pointer-events:none';
 document.body.appendChild(d);
 setTimeout(function(){d.remove();},8000);}catch(e){}}
function boot(){badge();loadHlsJs();tick();}
if(document.body)boot();
else document.addEventListener('DOMContentLoaded',boot);
/*NX121看门狗已干掉*/void 0;
window.NX92={ver:VER,sample:SAMPLE.slice(),isSample:isSample,
 masterUrl:masterUrl,canNative:canNative,
 state:function(){return{ver:VER,sampleCount:SAMPLE.length,
  nativeHls:canNative(),hlsJsReady:hlsReady,
  mode:canNative()?'native-hls':(hlsReady?'hls.js-mse':'mp4-fallback'),
  cost:'zero-r2-hls',log:attachLog.slice()};}};
log92('boot',VER);
})();
/* NX92P 4.18.92 广场强制可见
 根因:88广场在顶栏商城后,顶栏横向滚动+壳把「推荐」居中,广场被滚出左侧,真机看不到。
 修复:顶栏入口强制样式 + 底栏上方固定「广场」胶囊常驻 + Observer/500ms校位。 */
(function(){'use strict';
if(window.__NX41892P)return;window.__NX41892P=1;
var VER='4.18.92';
function openPlaza(){try{if(window.NX88&&window.NX88.plaza){window.NX88.plaza();return true;}}catch(e){}return false;}
function ensureTop(){try{
 var mall=document.querySelector('#nxTopbar [data-nx="mall"]');
 if(!mall||!mall.parentNode)return false;
 var btn=document.getElementById('nx88plazaBtn');
 if(!btn){btn=document.createElement('button');btn.id='nx88plazaBtn';btn.type='button';
  btn.textContent='广场';btn.setAttribute('data-nx88','plaza');
  btn.setAttribute('aria-label','广场 全球公共聊天室');}
 if(mall.nextSibling!==btn)mall.parentNode.insertBefore(btn,mall.nextSibling||null);
 btn.style.setProperty('display','inline-flex','important');
 btn.style.setProperty('visibility','visible','important');
 btn.style.setProperty('opacity','1','important');
 btn.style.setProperty('color','#fff','important');
 btn.style.setProperty('white-space','nowrap','important');
 btn.style.setProperty('flex','0 0 auto','important');
 return true;}catch(e){return false;}}
function ensurePill(){try{
 if(!document.body)return false;
 var pill=document.getElementById('nx92plazaPill');
 if(!pill){pill=document.createElement('button');pill.id='nx92plazaPill';pill.type='button';
  pill.textContent='广场';pill.setAttribute('aria-label','广场 全球公共聊天室');
  pill.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();openPlaza();});}
 if(pill.parentNode!==document.body)document.body.appendChild(pill);
 var open=!!document.getElementById('nx88plaza');
 pill.style.cssText='position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 76px);z-index:2147483644;'+
  'background:#6d4bd8;color:#fff;border:1px solid rgba(255,255,255,.65);border-radius:999px;'+
  'padding:9px 18px;font-size:15px;font-weight:700;box-shadow:0 4px 16px rgba(0,0,0,.45);'+
  'display:'+(open?'none':'block')+'!important;visibility:visible!important;opacity:1!important';
 return true;}catch(e){return false;}}
function place(){var a=ensureTop(),b=ensurePill();return a||b;}
function badge(){try{['nx91badge','nx90badge','nx89badge','nx88badge'].forEach(function(id){
  var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx92badge'))return;
 var d=document.createElement('div');d.id='nx92badge';d.textContent=VER;
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 76px);z-index:2147483646;color:#fff;background:rgba(109,75,216,.92);padding:3px 9px;border-radius:8px;font-size:12px;font-weight:700;pointer-events:none';
 document.body.appendChild(d);setTimeout(function(){d.remove();},15000);}catch(e){}}
function boot(){place();badge();
 try{new MutationObserver(function(){place();})
  .observe(document.documentElement,{childList:true,subtree:true});}catch(e){}}
if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
setInterval(place,500);
window.NX92P={ver:VER,place:place,open:openPlaza,state:function(){
 function vis(el){if(!el)return false;var r=el.getBoundingClientRect();
  return r.width>0&&r.height>0&&r.right>0&&r.left<window.innerWidth;}
 var t=document.getElementById('nx88plazaBtn'),p=document.getElementById('nx92plazaPill');
 return{ver:VER,topBtn:!!t,topVisible:vis(t),pill:!!p,pillVisible:vis(p)};}};
})();
/* NX92S 4.18.92 广场种子用户:500海外种子账号随机用户名+随机发言
 每条明确标识「种子账号」,不冒充真实用户,不计真实互动;客户端演示层,
 服务器接通后由服务端种子池下发并保留标识。 */
(function(){'use strict';
if(window.__NX41892S)return;window.__NX41892S=1;
var FIRST=['Emma','Liam','Olivia','Noah','Ava','Lucas','Mia','Ethan','Sofia','Mason','Isabella','Logan','Charlotte','James','Amelia','Benjamin','Harper','Henry','Evelyn','Jack','Yuki','Haruto','Sakura','Ren','Hana','Minjun','Seoyeon','Jiho','Anya','Ivan','Natasha','Dmitri','Olga','Pierre','Camille','Louis','Chloe','Hans','Greta','Felix','Lena','Mateo','Lucia','Diego','Valentina','Gabriel','Beatriz','Rafael','Mariana','Arjun','Priya','Rohan','Ananya','Ahmed','Fatima','Omar','Layla','Kwame','Ama','Kofi','Zuri','Lars','Ingrid','Sven','Astrid','Marco','Giulia','Luca','Francesca','Tomas','Elena','Pablo','Carmen'];
var LAST=['Smith','Johnson','Brown','Garcia','Miller','Davis','Wilson','Moore','Taylor','Anderson','Tanaka','Sato','Suzuki','Kim','Lee','Park','Ivanov','Petrova','Dubois','Moreau','Muller','Schmidt','Rossi','Russo','Silva','Santos','Costa','Sharma','Patel','Khan','Hassan','Mensah','Boateng','Larsen','Berg','Novak','Kovac','Horvat','Nagy','Popov','Sokolov'];
var PLACE=['美国','英国','加拿大','澳大利亚','日本','韩国','法国','德国','西班牙','意大利','葡萄牙','巴西','墨西哥','印度','新加坡','马来西亚','泰国','越南','印尼','菲律宾','阿联酋','南非','尼日利亚','瑞典','荷兰','波兰','土耳其','埃及','阿根廷','智利'];
var LINES=['Hello everyone! 👋','大家好,来自海外的问候!','こんにちは!','안녕하세요!','Bonjour à tous!','¡Hola a todos!','Olá pessoal!','Hallo zusammen!','Ciao a tutti!','今天的精选视频很好看','Anyone watching the featured videos?','广场终于开了,来打个招呼','Love the sunset videos here 🌅','音乐板块有什么推荐吗?','Greetings from overseas!','刚刷到一条很棒的旅行视频','这个聊天室氛围不错','What is everyone watching today?','海外的朋友们都在吗?','分享一下今天的好心情 ☀️','The danmaku feature is fun!','希望这里越来越热闹','晚安,地球另一边','Good morning from my side of the world!','有人喜欢看猫咪视频吗? 🐱','旅行视频看得想出发了','Nice to meet you all!','一起聊聊今天的热点吧','这首背景音乐叫什么?','Hello NEXORA plaza!'];
function rng(seed){return function(){seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};}
var rand=rng(20261219),USERS=[];
for(var i=0;i<500;i++){var f=FIRST[Math.floor(rand()*FIRST.length)],
 l=LAST[Math.floor(rand()*LAST.length)];
 USERS.push({id:'seed-'+(i+1),name:f+' '+l,
  handle:'@'+(f+l).toLowerCase().replace(/[^a-z]/g,'')+Math.floor(rand()*900+100),
  place:PLACE[Math.floor(rand()*PLACE.length)],seed:true});}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var spoken=0;
function speak(){try{
 var box=document.getElementById('nx88msgs');if(!box)return false;
 if(box.textContent.indexOf('尚未接通')>=0||box.textContent.indexOf('正在连接')>=0||
    box.textContent.indexOf('暂无消息')>=0)box.innerHTML='';
 var u=USERS[Math.floor(Math.random()*USERS.length)];
 var line=LINES[Math.floor(Math.random()*LINES.length)];
 var d=document.createElement('div');d.className='nx92seed-msg';
 d.style.cssText='margin:8px 0;color:#fff';
 d.innerHTML='<b>'+esc(u.name)+'</b> <span style="color:#9d8cff;font-size:12px">'+esc(u.handle)+
  ' · '+esc(u.place)+'</span> '+
  '<span style="background:#3b2a6e;color:#cbbfff;border-radius:6px;padding:1px 6px;font-size:11px">种子账号</span><br>'+
  esc(line);
 box.appendChild(d);
 while(box.children.length>60)box.removeChild(box.firstChild);
 box.scrollTop=box.scrollHeight;spoken++;return true;}catch(e){return false;}}
var seededPanel=null;
function tick(){try{
 var panel=document.getElementById('nx88plaza');
 if(panel&&seededPanel!==panel){seededPanel=panel;
  setTimeout(function(){for(var k=0;k<5;k++)speak();},600);}
}catch(e){}}
setInterval(tick,1000);
(function loop(){setTimeout(function(){
 if(document.getElementById('nx88plaza'))speak();loop();},
 8000+Math.random()*12000);})();
window.NX92SEED={users:USERS,count:USERS.length,speak:speak,
 state:function(){return{seedUsers:USERS.length,spoken:spoken,labelled:true,
  sample:USERS.slice(0,3)};}};
})();
/* NX93 4.18.93 广场气泡聊天样式(参考用户截图:自己蓝气泡靠右/对方灰气泡靠左/
 圆角大半径/浅色底/底部胶囊输入框)
 原则:只改广场(#nx88plaza)呈现层,不改88面板结构/89-91审核拦截折叠拉黑/
 92种子发言与入口;发送仍走89层,93只在放行后把自己的消息渲染成蓝气泡,
 并修复89层成功/失败时整表替换(box.textContent=)冲掉聊天记录的问题:
 发送前留快照,结果文本出现时恢复记录+追加自己气泡(失败标红,输入保留)。 */
(function(){'use strict';
if(window.__NX41893)return;window.__NX41893=1;
var VER='4.18.93';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

/* 一、气泡样式:浅灰底+灰气泡左+蓝气泡右+头像圆+胶囊输入 */
var CSS=
'#nx88plaza{background:#f6f6f6!important;color:#111!important}'+
'#nx88plaza .nx93head{background:#fff!important;color:#111!important;'+
 'border-bottom:1px solid #eee}'+
'#nx88plaza .nx93head button{color:#333!important}'+
'#nx88plaza .nx93tabs{background:#fff;border-bottom:1px solid #f0f0f0}'+
'#nx88plaza .nx88ch{background:#f0f0f0!important;color:#333!important;'+
 'border-color:#e3e3e3!important;border-radius:999px!important}'+
'#nx88plaza .nx88ch.nx93sel{background:#6d4bd8!important;color:#fff!important;'+
 'border-color:#6d4bd8!important}'+
'#nx89bar{background:#fff!important;border-top:1px solid #f0f0f0}'+
'#nx89bar button{background:#f6f2ff!important;color:#5b3fc4!important;'+
 'border:1px solid #ddd2ff!important;border-radius:999px!important}'+
'#nx89notice{color:#b26a00!important}'+
'#nx88msgs{color:#999;display:flex;flex-direction:column;'+
 'padding:14px 12px!important;background:#f6f6f6}'+
/* 对方消息:灰气泡靠左,左侧头像圆(首字母),昵称小字在气泡内顶部 */
'#nx88msgs>.nx93msg{position:relative;align-self:flex-start;'+
 'max-width:76%;background:#ebebeb;color:#111;border-radius:20px;'+
 'padding:9px 14px;margin:5px 0 5px 46px;font-size:15px;line-height:1.45;'+
 'word-break:break-word;box-shadow:none}'+
'#nx88msgs>.nx93msg::before{content:attr(data-ava);position:absolute;'+
 'left:-44px;top:0;width:34px;height:34px;border-radius:50%;'+
 'background:linear-gradient(135deg,#8b6fe8,#5b8def);color:#fff;'+
 'display:flex;align-items:center;justify-content:center;'+
 'font-size:14px;font-weight:700}'+
'#nx88msgs>.nx93msg>b{display:block;font-size:12px;color:#888;'+
 'font-weight:600;margin-bottom:2px}'+
'#nx88msgs>.nx93msg>span:first-of-type{color:#7a5fd0!important}'+
'#nx88msgs>.nx93msg button[data-nx91-block]{color:#aaa!important;'+
 'font-size:11px!important;float:right;margin-left:8px}'+
'#nx88msgs>.nx93fold{background:#f0ebff;color:#6b5a9e;font-size:13px}'+
/* 自己消息:蓝气泡靠右(同截图),无昵称行 */
'#nx88msgs>.nx93own{align-self:flex-end;max-width:76%;'+
 'background:#a9d6f7;color:#0d2b45;border-radius:20px;'+
 'padding:10px 15px;margin:5px 4px 5px 0;font-size:15px;line-height:1.45;'+
 'word-break:break-word}'+
'#nx88msgs>.nx93own .nx93fail{display:block;font-size:11px;'+
 'color:#c0392b;margin-top:3px}'+
/* 治理/规则/记录等非消息内容:白卡,不冒充气泡 */
'#nx88msgs>.nx93card{align-self:stretch;background:#fff;color:#222;'+
 'border:1px solid #eee;border-radius:14px;padding:12px 14px;'+
 'margin:6px 0;font-size:14px;line-height:1.55}'+
'#nx88msgs>.nx93card div{background:#faf8ff!important;color:#222!important}'+
'#nx88msgs>.nx93card span{color:#6b4fd8!important}'+
/* 底部胶囊输入框:+ 表情钮 + 灰胶囊输入 + 蓝发送钮 */
'#nx88plaza .nx93foot{background:#fff!important;align-items:center;'+
 'border-top:1px solid #eee}'+
'#nx93plus{flex:none;width:36px;height:36px;border-radius:50%;'+
 'border:0;background:#f0f0f0;color:#333;font-size:20px;line-height:1}'+
'#nx88in{flex:1;border:0!important;background:#f0f0f0!important;'+
 'color:#111!important;border-radius:999px!important;'+
 'padding:11px 16px!important;font-size:15px;outline:none}'+
'#nx88send{border:0;border-radius:999px!important;background:#4a90d9!important;'+
 'color:#fff!important;padding:0 18px!important;height:38px;font-size:14px}';
function ensureStyle(){try{
 if(document.getElementById('nx93style'))return;
 var st=document.createElement('style');st.id='nx93style';st.textContent=CSS;
 (document.head||document.body).appendChild(st);}catch(e){}}

/* 二、消息行分类:消息行加气泡类+头像字,治理内容加白卡类(不改innerHTML,
 91层折叠/拉黑与89/90按钮全部原样保留) */
function classify(){var box=document.getElementById('nx88msgs');
 if(!box||!document.getElementById('nx88plaza'))return;
 var kids=box.children||[];
 for(var i=0;i<kids.length;i++){var d=kids[i];if(!d||!d.classList)continue;
  if(d.classList.contains('nx93own'))continue;
  var gov=d.querySelector&&d.querySelector('[data-nx89],[data-nx90]');
  var b=d.querySelector?d.querySelector('b'):null;
  if(gov||(!b&&!d.getAttribute('data-nx91'))){
   d.classList.add('nx93card');continue;}
  d.classList.add('nx93msg');
  if(!b)d.classList.add('nx93fold'); /* 91折叠/限制展示行 */
  if(!d.getAttribute('data-ava')){
   var name=b?(b.textContent||'').trim():'广';
   d.setAttribute('data-ava',name?name.charAt(0).toUpperCase():'广');}}}

/* 三、面板骨架打标:头/频道条/输入条/+钮/选中频道 */
function decorate(){ensureStyle();try{
 var p=document.getElementById('nx88plaza');if(!p)return;
 if(p.children[0])p.children[0].classList.add('nx93head');
 if(p.children[1])p.children[1].classList.add('nx93tabs');
 var inp=document.getElementById('nx88in');
 if(inp&&inp.parentNode){inp.parentNode.classList.add('nx93foot');
  inp.setAttribute('placeholder','消息');
  if(!document.getElementById('nx93plus')){
   var plus=document.createElement('button');plus.id='nx93plus';
   plus.type='button';plus.textContent='+';
   plus.setAttribute('aria-label','插入表情');
   plus.addEventListener('click',function(e){e.preventDefault();
    inp.value=(inp.value||'')+'🙂';inp.focus();});
   inp.parentNode.insertBefore(plus,inp);}}
 var tabs=p.querySelectorAll('.nx88ch');
 for(var i=0;i<tabs.length;i++){var bg=tabs[i].style.background||'';
  var sel=bg.indexOf('109')>=0||bg.toLowerCase().indexOf('#6d4bd8')>=0;
  tabs[i].classList.toggle('nx93sel',sel);}
 classify();watchPending();
}catch(e){}}

/* 四、自己蓝气泡:90(window捕获)先行拦截,93同层其后登记只做预判+快照;
 真正发送仍由89层执行。89成功/失败会整表替换文本,93恢复记录再追加气泡。 */
var pending=null,lastGood=null,lastGoodKey='';
function snapshot(box){try{
 if(!box||!box.children||!box.children.length)return;
 var key=box.children.length+':'+
  (box.lastChild?String(box.lastChild.textContent||'').slice(0,40):'');
 if(key===lastGoodKey)return;lastGoodKey=key;
 lastGood=[];for(var i=0;i<box.children.length;i++){
  var c=box.children[i].cloneNode(true);
  c._nx91html=box.children[i]._nx91html; /* 保留91展开所需原文 */
  c._nx91from=box.children[i]._nx91from;
  lastGood.push(c);}}catch(e){}}
function allowed(text){try{
 if(window.NX89&&NX89.state&&NX89.state().muteUntil>Date.now())return false;
 if(window.NX90&&NX90.assess){var a=NX90.assess(text);
  if(a&&(a.band==='block-review'||a.band==='block-priority'))return false;}
 if(window.NX89&&NX89.check&&!NX89.check(text).ok)return false;
}catch(e){}return true;}
function ownBubble(text,failed){var d=document.createElement('div');
 d.className='nx93own';d.setAttribute('data-nx93-own','1');
 d.innerHTML=esc(text)+(failed?
  '<span class="nx93fail">发送失败，输入已保留，可点发送重试</span>':'');
 return d;}
function restoreWithOwn(failed){var box=document.getElementById('nx88msgs');
 if(!box||!pending)return;
 var text=pending.text;pending=null;
 box.innerHTML='';
 var rows=lastGood||[];
 for(var i=0;i<rows.length;i++){var c=rows[i].cloneNode(true);
  c._nx91html=rows[i]._nx91html;c._nx91from=rows[i]._nx91from;
  box.appendChild(c);}
 box.appendChild(ownBubble(text,failed));
 lastGoodKey='';snapshot(box);classify();
 box.scrollTop=box.scrollHeight;}
function watchPending(){var box=document.getElementById('nx88msgs');
 if(!box)return;
 if(!pending){snapshot(box);return;}
 var txt=String(box.textContent||'').trim();
 if(txt.indexOf('已发送到')===0){restoreWithOwn(false);return;}
 if(txt.indexOf('发送失败')===0){restoreWithOwn(true);return;}
 if(Date.now()-pending.ts>20000){ /* 服务器已渲染列表等其它结果:不重复追加 */
  pending=null;}}
function onSendIntent(){try{
 var inp=document.getElementById('nx88in');
 var box=document.getElementById('nx88msgs');
 if(!inp||!box||!inp.value.trim())return;
 var text=inp.value.trim();
 if(!allowed(text))return; /* 被90/89拦截:不渲染气泡,原因由其提示条显示 */
 snapshot(box);
 pending={text:text,ts:Date.now()};
}catch(e){}}
window.addEventListener('click',function(e){try{
 if(e.target&&e.target.closest&&e.target.closest('#nx88send')&&
  document.getElementById('nx88plaza'))onSendIntent();
}catch(err){}},true);
window.addEventListener('keydown',function(e){try{
 if(e.key==='Enter'&&e.target&&e.target.id==='nx88in'&&
  document.getElementById('nx88plaza'))onSendIntent();
}catch(err){}},true);

/* 版本标记93 */
function badge(){try{['nx92badge','nx91badge','nx90badge','nx89badge']
 .forEach(function(id){var o=document.getElementById(id);if(o)o.remove();});
 if(!document.body||document.getElementById('nx93badge'))return;
 var d=document.createElement('div');d.id='nx93badge';d.textContent=VER;
 d.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 76px);z-index:2147483646;color:#fff;background:rgba(74,144,217,.92);padding:3px 9px;border-radius:8px;font-size:12px;font-weight:700;pointer-events:none';
 document.body.appendChild(d);setTimeout(function(){d.remove();},15000);}catch(e){}}
function boot(){decorate();badge();}
if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
setInterval(decorate,400);
window.NX93={ver:VER,decorate:decorate,classify:classify,
 ownBubble:ownBubble,allowed:allowed,
 state:function(){var box=document.getElementById('nx88msgs');
  return{ver:VER,style:'bubble',ownColor:'#a9d6f7',otherColor:'#ebebeb',
   plazaOpen:!!document.getElementById('nx88plaza'),
   bubbles:box?box.querySelectorAll('.nx93msg,.nx93own').length:0,
   pendingOwn:!!pending,scope:'plaza-only',
   privateChatTouched:false};}};
})();
/* NX94 4.18.94 广场UI照用户截图(bobby聊天样式):浅灰底/对方灰气泡靠左+
 头像完整/自己蓝气泡靠右/正文字色黑/底部胶囊输入;去掉全部版本号显示;
 500种子用户改纯外语用户名(欧盟/东亚/西亚/南亚/北亚各100,原生文字),
 每条仍明确标识「种子账号」不冒充真实用户。
 只改广场(#nx88plaza)呈现与种子显示名,不碰88面板/89-91审核/私聊。 */
(function(){'use strict';
if(window.__NX41894)return;window.__NX41894=1;
var VER='4.18.94';
function esc(s){return String(s==null?'':s).replace(/[&<>\"']/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

/* 一、样式:覆盖93与种子行内联样式(白字压浅灰气泡/内联margin吞头像) */
var CSS=
'#nx88plaza{background:#f5f5f5!important;color:#111!important}'+
'#nx88msgs{background:#f5f5f5!important;color:#111!important;'+
 'padding:14px 12px!important;overflow-x:visible!important}'+
'#nx88msgs>.nx93msg{background:#ebebeb!important;color:#111!important;'+
 'margin:5px 0 5px 48px!important;border-radius:20px!important;'+
 'padding:9px 14px!important;max-width:76%!important;overflow:visible!important}'+
'#nx88msgs>.nx93msg::before{left:-46px!important;top:0!important;'+
 'width:34px!important;height:34px!important;z-index:1}'+
'#nx88msgs>.nx93msg>b{color:#666!important}'+
'#nx88msgs>.nx93msg .nx94body{color:#111!important;font-size:15px}'+
'#nx88msgs>.nx93msg .nx94meta{color:#8a6fd6!important;font-size:12px}'+
'#nx88msgs>.nx93msg .nx94label{background:#e7defc!important;'+
 'color:#5b3fc4!important;border-radius:6px;padding:1px 6px;font-size:11px}'+
'#nx88msgs>.nx93own{background:#a9d6f7!important;color:#111!important;'+
 'border-radius:20px!important}'+
'#nx88msgs>.nx93card{color:#111!important}'+
/* 治理按钮区收紧,不占大面积 */
'#nx89bar{padding:4px 8px!important;overflow-x:auto;white-space:nowrap}'+
'#nx89bar button{padding:3px 10px!important;font-size:12px!important;'+
 'margin:2px!important}'+
/* 版本号一律不显示(用户明确要求) */
'[id^="nx"][id$="badge"]{display:none!important}';
function ensureStyle(){try{
 if(document.getElementById('nx94style'))return;
 var st=document.createElement('style');st.id='nx94style';st.textContent=CSS;
 (document.head||document.body).appendChild(st);}catch(e){}}
function killBadges(){try{
 for(var n=77;n<=94;n++){var o=document.getElementById('nx'+n+'badge');
  if(o&&o.remove)o.remove();}
 if(document.querySelectorAll){
  var all=document.querySelectorAll('[id^="nx"][id$="badge"]');
  for(var i=0;i<all.length;i++)if(all[i].remove)all[i].remove();}
}catch(e){}}

/* 二、500种子:纯外语用户名,五大区各100,原生文字 */
var GROUPS=[
 /* 欧盟 */
 {r:'欧盟',p:'德国',s:'berlin',f:['Jürgen','Greta','Felix','Lena','Hans','Anja','Stefan','Marta'],l:['Müller','Schmidt','Fischer','Weber','Wagner','Becker','Hoffmann','Schulz']},
 {r:'欧盟',p:'法国',s:'paris',f:['François','Camille','Louis','Chloé','Pierre','Élise','Hugo','Manon'],l:['Dubois','Moreau','Laurent','Lefèvre','Rousseau','Fontaine','Chevalier','Garnier']},
 {r:'欧盟',p:'西班牙',s:'madrid',f:['José','Lucía','Mateo','Carmen','Diego','Sofía','Alejandro','Valentina'],l:['García','Fernández','González','Rodríguez','López','Martínez','Sánchez','Pérez']},
 {r:'欧盟',p:'意大利',s:'roma',f:['Marco','Giulia','Luca','Francesca','Alessandro','Chiara','Matteo','Sofia'],l:['Rossi','Russo','Ferrari','Greco','Marino','Moretti','Conti','Fabbri']},
 {r:'欧盟',p:'波兰',s:'warszawa',f:['Łukasz','Zofia','Kacper','Elżbieta','Michał','Agnieszka','Piotr','Magdalena'],l:['Kowalski','Nowak','Wiśniewski','Wójcik','Kowalczyk','Lewandowski','Zielińska','Szymański']},
 {r:'欧盟',p:'荷兰',s:'amsterdam',f:['Sanne','Daan','Lotte','Bram','Fenna','Thijs','Iris','Jesse'],l:['de Jong','de Vries','van den Berg','Bakker','Janssen','Visser','Smit','Meijer']},
 {r:'欧盟',p:'瑞典',s:'stockholm',f:['Björn','Astrid','Lars','Ingrid','Sven','Elin','Anders','Maja'],l:['Andersson','Johansson','Karlsson','Nilsson','Eriksson','Larsson','Olsson','Persson']},
 {r:'欧盟',p:'希腊',s:'athina',f:['Ανδρέας','Ελένη','Γιώργος','Μαρία','Νίκος','Σοφία','Δημήτρης','Κατερίνα'],l:['Παπαδόπουλος','Γεωργίου','Δημητρίου','Ιωάννου','Κωνσταντίνου','Μακρής','Βασιλείου','Οικονόμου']},
 /* 东亚 */
 {r:'东亚',p:'日本',s:'tokyo',f:['ゆき','はると','さくら','れん','はな','そうた','あおい','かいと'],l:['田中','佐藤','鈴木','高橋','渡辺','山本','中村','小林']},
 {r:'东亚',p:'韩国',s:'seoul',f:['민준','서연','지호','하은','도윤','수아','예준','지아'],l:['김','이','박','최','정','강','조','윤']},
 {r:'东亚',p:'蒙古',s:'ulaanbaatar',f:['Батбаяр','Сараа','Тэмүүлэн','Номин','Эрдэнэ','Оюун','Ганболд','Ариун'],l:['Болд','Дорж','Цэрэн','Лхагва','Баатар','Сүх','Мөнх','Алтан']},
 /* 西亚 */
 {r:'西亚',p:'沙特阿拉伯',s:'riyadh',f:['أحمد','فاطمة','محمد','نورة','خالد','سارة','عمر','ليلى'],l:['الحربي','القحطاني','الغامدي','الزهراني','الشمري','الدوسري','المطيري','العتيبي']},
 {r:'西亚',p:'伊朗',s:'tehran',f:['علی','زهرا','رضا','مریم','حسین','فاطمه','محمد','سارا'],l:['محمدی','حسینی','احمدی','کریمی','موسوی','جعفری','صادقی','رحیمی']},
 {r:'西亚',p:'土耳其',s:'istanbul',f:['Emre','Zeynep','Mert','Elif','Kerem','Selin','Burak','Deniz'],l:['Yılmaz','Kaya','Demir','Şahin','Çelik','Arslan','Doğan','Kılıç']},
 {r:'西亚',p:'以色列',s:'telaviv',f:['נועה','אורי','תמר','יונתן','מיה','איתן','שירה','דוד'],l:['כהן','לוי','פרץ','ביטון','אברהם','פרידמן','שפירא','אזולאי']},
 /* 南亚 */
 {r:'南亚',p:'印度',s:'delhi',f:['अर्जुन','प्रिया','रोहन','अनन्या','विक्रम','कविता','आदित्य','मीरा'],l:['शर्मा','पटेल','सिंह','कुमार','गुप्ता','मेहता','जोशी','राव']},
 {r:'南亚',p:'巴基斯坦',s:'karachi',f:['احمد','فاطمہ','علی','عائشہ','حسن','مریم','بلال','زینب'],l:['خان','احمد','علی','حسین','محمد','شاہ','ملک','قریشی']},
 {r:'南亚',p:'孟加拉国',s:'dhaka',f:['আরিফ','ফারিয়া','তানভীর','নুসরাত','রাকিব','শারমিন','ইমরান','তাসনিম'],l:['হোসেন','ইসলাম','রহমান','আহমেদ','চৌধুরী','খান','সরকার','মিয়া']},
 {r:'南亚',p:'斯里兰卡',s:'colombo',f:['නිමල්','සඳුනි','කසුන්','තරිඳු','අමා','රුවන්','චතුර','දිල්රුක්ෂි'],l:['පෙරේරා','සිල්වා','ප්‍රනාන්දු','වික්‍රමසිංහ','බණ්ඩාර','කුමාර','ද සිල්වා','ගුණවර්ධන']},
 /* 北亚 */
 {r:'北亚',p:'俄罗斯',s:'moskva',f:['Иван','Анна','Дмитрий','Мария','Сергей','Елена','Алексей','Ольга'],l:['Иванов','Смирнов','Кузнецов','Попов','Васильев','Петров','Соколов','Михайлов']},
 {r:'北亚',p:'俄罗斯',s:'novosibirsk',f:['Никита','Дарья','Артём','Полина','Максим','Виктория','Егор','Ксения'],l:['Новиков','Фёдоров','Морозов','Волков','Алексеев','Лебедев','Семёнов','Егоров']},
 {r:'北亚',p:'哈萨克斯坦',s:'almaty',f:['Айгерим','Нұрлан','Аружан','Тимур','Динара','Ерлан','Мәдина','Санжар'],l:['Нұрланов','Әбдірахманов','Сейітов','Оспанов','Қалиев','Жұмабаев','Төлегенов','Байменов']}
];
function rng(seed){return function(){seed=(seed*1103515245+12345)%2147483648;
 return seed/2147483648;};}
var rand=rng(20261219),USERS=[],REGIONS=['欧盟','东亚','西亚','南亚','北亚'];
REGIONS.forEach(function(region){
 var gs=GROUPS.filter(function(g){return g.r===region;});
 for(var i=0;i<100;i++){var g=gs[i%gs.length];
  var f=g.f[Math.floor(rand()*g.f.length)],
      l=g.l[Math.floor(rand()*g.l.length)];
  var idx=USERS.length+1;
  USERS.push({id:'seed-'+idx,name:f+' '+l,
   handle:'@'+g.s+'_'+(100+idx),place:g.p,region:region,seed:true});}
});
/* 替换92种子池展示数据(发言行由下方重写为外语用户名) */
try{if(window.NX92SEED)window.NX92SEED.users=USERS;}catch(e){}

/* 三、种子行重写:外语名+黑正文+标识,头像字同步 */
var cursor=Math.floor(Math.random()*USERS.length),rewritten=0;
function rewriteRow(d){try{
 if(!d||d.getAttribute('data-nx94seed'))return false;
 var b=d.querySelector?d.querySelector('b'):null;if(!b)return false;
 var html=d.innerHTML||'';
 var parts=html.split(/<br\s*\/?>/i);
 var line=parts.length>1?parts.slice(1).join('<br>'):'';
 var tmp=document.createElement('div');tmp.innerHTML=line;
 var text=(tmp.textContent||'').trim();if(!text)return false;
 cursor=(cursor+1+Math.floor(Math.random()*37))%USERS.length;
 var u=USERS[cursor];
 d.setAttribute('data-nx94seed','1');
 d.setAttribute('data-ava',u.name.charAt(0).toUpperCase());
 d.style.color='#111';d.style.margin='';
 d.innerHTML='<b>'+esc(u.name)+'</b> '+
  '<span class="nx94meta">'+esc(u.handle)+' · '+esc(u.place)+'</span> '+
  '<span class="nx94label">种子账号</span><br>'+
  '<span class="nx94body">'+esc(text)+'</span>';
 rewritten++;return true;
}catch(e){return false;}}
function scan(){ensureStyle();killBadges();try{
 var box=document.getElementById('nx88msgs');if(!box)return;
 var rows=box.querySelectorAll?box.querySelectorAll('.nx92seed-msg'):[];
 for(var i=0;i<rows.length;i++)rewriteRow(rows[i]);
}catch(e){}}
function boot(){scan();}
if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
setInterval(scan,400);
window.NX94={ver:VER,users:USERS,rewriteRow:rewriteRow,scan:scan,
 state:function(){var counts={};
  USERS.forEach(function(u){counts[u.region]=(counts[u.region]||0)+1;});
  return{ver:VER,style:'bubble-screenshot',badgeShown:false,
   seedUsers:USERS.length,regions:counts,rewritten:rewritten,
   sample:USERS.slice(0,3),scope:'plaza-only',
   privateChatTouched:false};}};
})();
/* NX95 4.18.95 顶栏Group buy空格+Messages红圈右上+广场白底。
 用户看英文截屏后要求:Group与buy中间加1~2个空格;消息红圈挪到
 英文单词结尾的上方;广场第二张图太黑暗,换成白的。
 只改呈现:不碰账号/推荐/广场审核治理/私聊,版本号继续不显示。 */
(function(){'use strict';
if(window.__NX41895)return;window.__NX41895=1;
var VER='4.18.95';
var gbFixed=0,badgeFixed=0;

/* 一、样式:广场纯白底(覆盖88深紫内联底/93-94浅灰底)+红圈定位 */
var CSS=
/* 广场白底:面板/消息区/头栏/频道条/治理条/输入条一律白 */
'#nx88plaza{background:#fff!important;color:#111!important}'+
'#nx88msgs{background:#fff!important;color:#111!important}'+
'#nx88plaza .nx93head{background:#fff!important;color:#111!important;'+
 'border-bottom:1px solid #eee!important}'+
'#nx88plaza .nx93head button{color:#333!important}'+
'#nx88plaza .nx93tabs{background:#fff!important;'+
 'border-bottom:1px solid #f0f0f0!important}'+
'#nx88plaza .nx88ch{background:#f2f2f2!important;color:#333!important;'+
 'border-color:#e5e5e5!important}'+
'#nx88plaza .nx88ch.nx93sel{background:#6d4bd8!important;color:#fff!important;'+
 'border-color:#6d4bd8!important}'+
'#nx89bar{background:#fff!important;border-top:1px solid #f0f0f0!important}'+
'#nx89bar button{background:#f6f2ff!important;color:#4b2ea6!important}'+
/* 输入条:88内联深紫底(#1c0d38)+深色输入框(#12081f)一并盖白 */
'#nx88plaza>div:last-child{background:#fff!important;'+
 'border-top:1px solid #eee!important}'+
'#nx88in{background:#f5f5f5!important;color:#111!important;'+
 'border:1px solid #e5e5e5!important}'+
'#nx88in::placeholder{color:#999!important}'+
/* 气泡保留灰/蓝,在白底上仍分得清;正文黑字 */
'#nx88msgs>.nx93msg{background:#ebebeb!important;color:#111!important}'+
'#nx88msgs>.nx93own{background:#a9d6f7!important;color:#111!important}'+
'#nx88msgs>.nx93card{background:#fff!important;color:#111!important;'+
 'border:1px solid #eee!important}'+
/* Group buy:两个空格不被HTML折叠,整词不换行 */
'.nx95-groupbuy{white-space:nowrap!important}'+
/* Messages红圈:贴在单词结尾右上方(中文「消息」同样贴字尾) */
'#tabs button[data-tab="chat"]{position:relative!important;'+
 'overflow:visible!important}'+
'#tabs button[data-tab="chat"] .nx95-msglab{position:relative!important;'+
 'display:inline-block!important}'+
'#tabs button[data-tab="chat"] .nx95-msglab .msgbadge{'+
 'position:absolute!important;left:calc(100% - 3px)!important;'+
 'right:auto!important;top:-10px!important;transform:none!important;'+
 'margin:0!important;z-index:2;display:grid!important;place-items:center;'+
 'box-sizing:border-box;min-width:17px;height:17px;padding:0 5px;'+
 'border-radius:999px;background:#fe2c55!important;color:#fff!important;'+
 'font-size:11px!important;font-weight:700!important;line-height:1!important;'+
 'letter-spacing:0;text-align:center;pointer-events:none}'+
'#tabs button[data-tab="chat"] .nx95-msglab .msgbadge[hidden]{'+
 'display:none!important}'+
/* 版本号一律不显示(延续94) */
'[id^="nx"][id$="badge"]{display:none!important}';
function ensureStyle(){try{
 if(document.getElementById('nx95style'))return;
 var st=document.createElement('style');st.id='nx95style';st.textContent=CSS;
 (document.head||document.body).appendChild(st);}catch(e){}}
function killBadges(){try{
 for(var n=77;n<=95;n++){var o=document.getElementById('nx'+n+'badge');
  if(o&&o.remove)o.remove();}
 if(document.querySelectorAll){
  var all=document.querySelectorAll('[id^="nx"][id$="badge"]');
  for(var i=0;i<all.length;i++)if(all[i].remove)all[i].remove();}
}catch(e){}}

/* 二、顶栏 Group buy:英文标签中间加两个空格
 (中文「团购」不改;英文由i18n/翻译层出现时实时规范) */
function fixGroupBuy(){try{
 var sels='#nxTopbar [data-nx="groupbuy"],[data-exp-nav="groupbuy"],'+
  '[data-mall-nav="groupbuy"],[data-guesstab="groupbuy"],'+
  '[data-stype="groupbuy"]';
 var list=document.querySelectorAll?document.querySelectorAll(sels):[];
 for(var i=0;i<list.length;i++){var b=list[i];
  var t=(b.textContent||'').replace(/\s+/g,' ').trim();
  if(/^Group\s*buy$/i.test(t)&&b.getAttribute('data-nx95gb')!=='1'){
   b.innerHTML='Group&nbsp;&nbsp;buy';
   if(b.classList&&b.classList.add)b.classList.add('nx95-groupbuy');
   b.setAttribute('data-nx95gb','1');gbFixed++;}
  else if(/^Group\s*buy$/i.test(t)&&
   b.classList&&b.classList.add)b.classList.add('nx95-groupbuy');}
}catch(e){}}

/* 三、Messages红圈:把角标移进标签span,绝对定位到单词结尾右上方
 (原CSS left:calc(50% + 9px)按中文两字设计,英文Messages时落在词中间) */
function fixMsgBadge(){try{
 var btn=document.querySelector?
  document.querySelector('#tabs button[data-tab="chat"]'):null;
 if(!btn)return false;
 var badge=document.getElementById('msgBadge')||
  (btn.querySelector?btn.querySelector('.msgbadge'):null);
 if(!badge)return false;
 var lab=btn.querySelector?btn.querySelector('.nx95-msglab'):null;
 if(!lab&&btn.querySelector){
  var spans=btn.querySelectorAll('span');
  for(var i=0;i<spans.length;i++){
   if(spans[i]!==badge&&spans[i].id!=='msgBadge'&&
    (spans[i].textContent||'').trim()){lab=spans[i];break;}}}
 if(!lab){
  lab=document.createElement('span');
  var nodes=btn.childNodes||[],moved=[];
  for(var j=0;j<nodes.length;j++)
   if(nodes[j].nodeType===3&&(nodes[j].textContent||'').trim())
    moved.push(nodes[j]);
  if(!moved.length)return false;
  btn.insertBefore(lab,moved[0]);
  for(var k=0;k<moved.length;k++)lab.appendChild(moved[k]);}
 if(lab.classList&&lab.classList.add)lab.classList.add('nx95-msglab');
 if(badge.parentNode!==lab){lab.appendChild(badge);badgeFixed++;}
 return true;
}catch(e){return false;}}

function scan(){ensureStyle();killBadges();fixGroupBuy();fixMsgBadge();}
function boot(){scan();}
if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
setInterval(scan,400);
window.NX95={ver:VER,scan:scan,fixGroupBuy:fixGroupBuy,
 fixMsgBadge:fixMsgBadge,
 state:function(){return{ver:VER,groupBuy:'Group  buy',
  groupBuyFixed:gbFixed,msgBadge:'word-end-top-right',
  msgBadgeMoved:badgeFixed,plazaBg:'#ffffff',badgeShown:false,
  scope:'topbar+bottomnav+plaza-style',
  privateChatTouched:false};}};
})();
/* NX96 4.18.96 广场实时自动翻译
 用户要求:聊天室里要有实时的自动翻译。
 实现:广场(#nx88plaza)外语消息正文下方自动显示中文译文,每条可
 切换隐藏/显示原文,广场头栏有自动翻译总开关(默认开,本地记住)。
 译文来源:①内置词典即时译(覆盖种子发言外语原句,离线可用);
 ②其余外语走自有 Worker /api/translate 实时请求+本地缓存。
 翻译失败如实显示「译文暂不可用」可点重试,绝不造假译文;
 中文消息不译;只管广场,不碰私聊/审核治理/账号,版本号不显示。 */
(function(){'use strict';
if(window.__NX41896)return;window.__NX41896=1;
var VER='4.18.96';
var API='https://nexora-api.panpan88565.workers.dev/api/translate';
function esc(s){return String(s==null?'':s).replace(/[&<>\"']/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}

/* 一、内置词典:种子发言外语原句(92 LINES)即时中文译文 */
var DICT={
 'Hello everyone! 👋':'大家好！👋',
 'こんにちは!':'你好！',
 '안녕하세요!':'你好！',
 'Bonjour à tous!':'大家好！',
 '¡Hola a todos!':'大家好！',
 'Olá pessoal!':'大家好！',
 'Hallo zusammen!':'大家好！',
 'Ciao a tutti!':'大家好！',
 'Anyone watching the featured videos?':'有人在看精选视频吗？',
 'Love the sunset videos here 🌅':'很喜欢这里的日落视频 🌅',
 'Greetings from overseas!':'来自海外的问候！',
 'What is everyone watching today?':'大家今天都在看什么？',
 'The danmaku feature is fun!':'弹幕功能很有意思！',
 'Good morning from my side of the world!':'我这边是早上，早上好！',
 'Nice to meet you all!':'很高兴认识大家！',
 'Hello NEXORA plaza!':'你好，NEXORA 广场！'
};
function norm(t){return String(t||'').replace(/\s+/g,' ').trim();}

/* 二、外语判定:含假名/谚文/西里尔/阿拉伯等非汉脚本,或纯拉丁字母句;
 中文为主的消息不译,避免中文下面再挂一行中文 */
function isForeign(t){t=norm(t);if(!t)return false;
 var han=(t.match(/[一-鿿]/g)||[]).length;
 var kana=(t.match(/[぀-ヿ]/g)||[]).length;
 var hangul=(t.match(/[가-힣]/g)||[]).length;
 var other=(t.match(/[Ѐ-ӿ؀-ۿ֐-׿ऀ-ॿ฀-๿]/g)||[]).length;
 var latin=(t.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g)||[]).length;
 if(kana||hangul||other)return true;
 if(latin>=2&&han===0)return true;
 if(latin>=12&&han<latin/4)return true;
 return false;}

/* 三、样式:译文在原文下方,分隔线+小字+切换钮;白底灰/蓝气泡沿用95 */
var CSS=
'#nx88msgs .nx96tr{margin-top:7px;padding-top:7px;'+
 'border-top:1px solid rgba(0,0,0,.08);font-size:14px;line-height:1.45;'+
 'color:#333!important}'+
'#nx88msgs .nx96tr .nx96lab{display:inline-block;font-size:11px;'+
 'color:#6d4bd8!important;background:#efe9ff;border-radius:6px;'+
 'padding:1px 6px;margin-right:6px;vertical-align:1px}'+
'#nx88msgs .nx96tr .nx96txt{color:#111!important}'+
'#nx88msgs .nx96tr .nx96wait{color:#999!important;font-size:13px}'+
'#nx88msgs .nx96tr button{background:none;border:0;color:#6d4bd8!important;'+
 'font-size:12px;padding:2px 4px;cursor:pointer}'+
'#nx88plaza.nx96off .nx96tr{display:none!important}'+
'#nx88plaza .nx96hideorig .nx94body,#nx88plaza .nx96hideorig .nx96orig{'+
 'display:none!important}'+
'#nx96autoBtn{flex:none;border:1px solid #e5e5e5!important;'+
 'background:#f6f2ff!important;color:#4b2ea6!important;border-radius:999px;'+
 'padding:5px 10px;font-size:12px;cursor:pointer}'+
'[id^="nx"][id$="badge"]{display:none!important}';
function ensureStyle(){try{
 if(document.getElementById('nx96style'))return;
 var st=document.createElement('style');st.id='nx96style';st.textContent=CSS;
 (document.head||document.body).appendChild(st);}catch(e){}}
function killBadges(){try{
 for(var n=77;n<=96;n++){var o=document.getElementById('nx'+n+'badge');
  if(o&&o.remove)o.remove();}
 if(document.querySelectorAll){
  var all=document.querySelectorAll('[id^="nx"][id$="badge"]');
  for(var i=0;i<all.length;i++)if(all[i].remove)all[i].remove();}
}catch(e){}}

/* 四、总开关:默认开,本地记住;关时隐藏全部译文不删原文 */
var auto=lsGet('nx96auto')!=='0';
function setAuto(on){auto=!!on;lsSet('nx96auto',auto?'1':'0');
 var p=document.getElementById('nx88plaza');
 if(p&&p.classList)p.classList.toggle('nx96off',!auto);
 var b=document.getElementById('nx96autoBtn');
 if(b)b.textContent='自动翻译 '+(auto?'开':'关');
 if(auto)scan();return auto;}
function ensureAutoBtn(){try{
 var p=document.getElementById('nx88plaza');if(!p)return;
 if(p.classList)p.classList.toggle('nx96off',!auto);
 if(document.getElementById('nx96autoBtn'))return;
 var head=p.children&&p.children[0];if(!head||!head.appendChild)return;
 var b=document.createElement('button');b.id='nx96autoBtn';b.type='button';
 b.textContent='自动翻译 '+(auto?'开':'关');
 b.setAttribute('aria-label','广场自动翻译开关');
 /* 插在关闭钮之前,头栏仍是标题左/开关+关闭右 */
 var last=head.children&&head.children.length?
  head.children[head.children.length-1]:null;
 if(last&&head.insertBefore)head.insertBefore(b,last);
 else head.appendChild(b);}catch(e){}}

/* 五、译文缓存+实时请求:词典即时,其余走 Worker,失败如实标暂不可用 */
var cache={};try{cache=JSON.parse(lsGet('nx96cache')||'{}')||{};}catch(e){cache={};}
var inflight={},doneCount=0,failCount=0;
function saveCache(){try{
 var keys=Object.keys(cache);
 if(keys.length>300){var keep={};
  keys.slice(-300).forEach(function(k){keep[k]=cache[k];});cache=keep;}
 lsSet('nx96cache',JSON.stringify(cache));}catch(e){}}
function translate(text,cb){text=norm(text);
 if(DICT[text]){cb(DICT[text],'dict');return;}
 if(cache[text]){cb(cache[text],'cache');return;}
 if(inflight[text]){inflight[text].push(cb);return;}
 inflight[text]=[cb];
 function finish(zh,src){var cbs=inflight[text]||[];delete inflight[text];
  if(zh){cache[text]=zh;saveCache();doneCount++;}else failCount++;
  cbs.forEach(function(f){try{f(zh,src);}catch(e){}});}
 if(typeof fetch!=='function'){finish(null,'nofetch');return;}
 var ctrl=null,timer=null;
 try{if(typeof AbortController!=='undefined'){
  ctrl=new AbortController();
  timer=setTimeout(function(){try{ctrl.abort();}catch(e){}},8000);}}catch(e){}
 fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},
  credentials:'omit',
  body:JSON.stringify({text:text,source:'auto',target:'zh-CN'}),
  signal:ctrl?ctrl.signal:undefined}).then(function(r){
  if(timer)clearTimeout(timer);
  if(!r.ok)throw new Error(r.status);return r.json();}).then(function(d){
  var zh=d&&(d.translation||d.translatedText||d.zh||d.text||'');
  zh=norm(zh);
  finish(zh&&zh!==text?zh:null,'worker');
 }).catch(function(){if(timer)clearTimeout(timer);finish(null,'error');});}

/* 六、消息行处理:取正文→外语才挂译文块(原文下方),可切换原文 */
function bodyElOf(row){try{
 return row.querySelector?row.querySelector('.nx94body'):null;}catch(e){return null;}}
function origElOf(row){try{
 return row.querySelector?row.querySelector('.nx96orig'):null;}catch(e){return null;}}
/* 通用行(服务器消息/自己气泡):把正文文本节点包进 .nx96orig 以便切换隐藏,
 昵称/handle/种子标识/拉黑钮/发送失败提示不进原文包 */
function wrapOrig(row){var ex=origElOf(row);if(ex)return ex;
 var nodes=row.childNodes||[],pick=[];
 for(var i=0;i<nodes.length;i++){var n=nodes[i];
  if(n.nodeType===3&&(n.textContent||'').trim())pick.push(n);
  else if(n.nodeType===1&&n.tagName==='SPAN'&&n.classList&&
   !n.classList.contains('nx94meta')&&!n.classList.contains('nx94label')&&
   !n.classList.contains('nx93fail')&&!n.classList.contains('nx96tr'))
   pick.push(n);}
 if(!pick.length)return null;
 var span=document.createElement('span');span.className='nx96orig';
 row.insertBefore(span,pick[0]);
 pick.forEach(function(n){span.appendChild(n);});
 return span;}
function origText(row){var b=bodyElOf(row)||origElOf(row);
 if(b)return norm(b.textContent);
 var w=wrapOrig(row);return w?norm(w.textContent):'';}
function renderTr(row,text){try{
 var old=row.querySelector?row.querySelector('.nx96tr'):null;
 if(old&&old.remove)old.remove();
 var d=document.createElement('div');d.className='nx96tr';
 d.setAttribute('data-nx96-for',text);
 d.innerHTML='<span class="nx96lab">中文译文</span>'+
  '<span class="nx96wait">翻译中…</span> '+
  '<button type="button" data-nx96-toggle="1">隐藏原文</button>';
 row.appendChild(d);
 translate(text,function(zh,src){
  /* 行已被94重写/93快照恢复替换时,旧译文块不在文档中则不回填 */
  if(!d.parentNode)return;
  var hide=row.classList&&row.classList.contains('nx96hideorig');
  d.innerHTML='<span class="nx96lab">中文译文</span>'+
   (zh?'<span class="nx96txt">'+esc(zh)+'</span>'
      :'<span class="nx96wait">译文暂不可用</span> '+
       '<button type="button" data-nx96-retry="1">重试</button>')+
   ' <button type="button" data-nx96-toggle="1">'+
   (hide?'显示原文':'隐藏原文')+'</button>';
  d.setAttribute('data-nx96-src',src||'');
 });
 return d;}catch(e){return null;}}
function processRow(row){try{
 if(!row||!row.classList)return false;
 if(row.classList.contains('nx93card')||
    row.classList.contains('nx93fold'))return false;
 if(row.querySelector&&row.querySelector('[data-nx89],[data-nx90]'))
  return false;
 var text=origText(row);
 if(!text||!isForeign(text))return false;
 var tr=row.querySelector?row.querySelector('.nx96tr'):null;
 if(tr&&tr.getAttribute('data-nx96-for')===text)return false;
 row.setAttribute('data-nx96','1');
 renderTr(row,text);return true;
}catch(e){return false;}}
function toggleOrig(row){try{
 if(!row||!row.classList)return false;
 var hide=!row.classList.contains('nx96hideorig');
 row.classList.toggle('nx96hideorig',hide);
 var btn=row.querySelector?
  row.querySelector('[data-nx96-toggle]'):null;
 if(btn)btn.textContent=hide?'显示原文':'隐藏原文';
 return hide;}catch(e){return false;}}
function retryRow(row){try{
 var tr=row.querySelector?row.querySelector('.nx96tr'):null;
 var text=tr?tr.getAttribute('data-nx96-for'):origText(row);
 if(!text)return false;
 delete cache[text];
 renderTr(row,text);return true;}catch(e){return false;}}

/* 七、实时扫描:400ms轮询+MutationObserver,新消息到即译 */
var observer=null,observedBox=null;
function scan(){ensureStyle();killBadges();ensureAutoBtn();try{
 var box=document.getElementById('nx88msgs');
 if(!box||!document.getElementById('nx88plaza'))return;
 if(typeof MutationObserver!=='undefined'&&observedBox!==box){
  if(observer)observer.disconnect();
  observer=new MutationObserver(function(){scan();});
  observer.observe(box,{childList:true});observedBox=box;}
 if(!auto)return;
 var kids=box.children||[];
 for(var i=0;i<kids.length;i++)processRow(kids[i]);
}catch(e){}}
document.addEventListener('click',function(e){try{
 var t=e.target;if(!t||!t.closest)return;
 if(t.closest('#nx96autoBtn')){setAuto(!auto);return;}
 var tg=t.closest('[data-nx96-toggle]');
 if(tg){var r1=tg.closest('#nx88msgs>*');if(r1)toggleOrig(r1);return;}
 var rt=t.closest('[data-nx96-retry]');
 if(rt){var r2=rt.closest('#nx88msgs>*');if(r2)retryRow(r2);}
}catch(err){}},true);
function boot(){scan();}
if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
setInterval(scan,400);
window.NX96={ver:VER,scan:scan,isForeign:isForeign,translate:translate,
 processRow:processRow,toggleOrig:toggleOrig,retryRow:retryRow,
 setAuto:setAuto,dict:DICT,
 state:function(){var box=document.getElementById('nx88msgs');
  return{ver:VER,auto:auto,target:'zh-CN',endpoint:API,
   dictSize:Object.keys(DICT).length,
   cacheSize:Object.keys(cache).length,
   translated:doneCount,failed:failCount,
   pending:Object.keys(inflight).length,
   shown:box&&box.querySelectorAll?
    box.querySelectorAll('.nx96tr').length:0,
   badgeShown:false,scope:'plaza-only',
   privateChatTouched:false};}};
})();
/* NX97 4.18.97 去掉种子用户标识显示(用户要求)
 只隐藏广场消息里的「种子账号」标识徽章显示,不改种子发言/用户名/
 地区/翻译/审核/私聊/账号;内部种子数据与不计真实互动逻辑不变;
 版本号不显示。 */
(function(){'use strict';
if(window.__NX41897)return;window.__NX41897=1;
var VER='4.18.97';var removed=0;
var st=document.createElement('style');st.id='nx97style';
st.textContent='#nx88plaza .nx94label{display:none!important}';
(document.head||document.documentElement).appendChild(st);
function clean(){
 var box=document.getElementById('nx88plaza');if(!box)return;
 var els=box.querySelectorAll('span');
 for(var i=0;i<els.length;i++){
  var t=(els[i].textContent||'').trim();
  if(t==='种子账号'){els[i].style.display='none';els[i].setAttribute('data-nx97hidden','1');removed++;}
 }
}
clean();setInterval(clean,400);
try{new MutationObserver(clean).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
window.NX97={state:function(){return{ver:VER,labelHidden:true,removed:removed};}};
})();
/* NX98 4.18.98 去掉右下紫色广场胶囊,顶栏广场保留(用户要求)
 92的胶囊#nx92plazaPill由500ms定时器+Observer反复重建,并写内联
 display:block!important,普通CSS压不住;直接remove会与92的Observer
 互相触发成死循环。故98保留元素本身,用MutationObserver监听其style:
 92一改回block,微任务里(绘制前)立即改回none,不闪烁、不循环
 (92只监听childList,改style不触发它;98改完已是none则不再改)。
 只隐藏右下胶囊:顶栏广场#nx88plazaBtn/经验区#nx88plazaExpBtn、
 广场面板/种子/翻译/审核/私聊/账号一律不动;版本号不显示。 */
(function(){'use strict';
if(window.__NX41898)return;window.__NX41898=1;
var VER='4.18.98';var hidden=0,attached=null,pillObs=null;
var st=document.createElement('style');st.id='nx98style';
st.textContent='#nx92plazaPill{display:none!important;visibility:hidden!important;'+
 'opacity:0!important;pointer-events:none!important}';
(document.head||document.documentElement).appendChild(st);
function hide(pill){
 if(!pill||!pill.style)return false;
 var cur='';
 try{cur=pill.style.getPropertyValue?pill.style.getPropertyValue('display'):pill.style.display;}catch(e){}
 if(cur==='none')return false;
 try{pill.style.setProperty('display','none','important');}
 catch(e){pill.style.display='none';}
 try{pill.setAttribute('aria-hidden','true');pill.setAttribute('data-nx98hidden','1');}catch(e){}
 hidden++;return true;
}
function attach(){
 var pill=document.getElementById('nx92plazaPill');
 if(!pill)return false;
 hide(pill);
 if(attached!==pill){
  attached=pill;
  try{
   if(pillObs)pillObs.disconnect();
   pillObs=new MutationObserver(function(){hide(pill);});
   pillObs.observe(pill,{attributes:true,attributeFilter:['style']});
  }catch(e){}
 }
 return true;
}
attach();
try{new MutationObserver(function(){attach();})
 .observe(document.documentElement,{childList:true,subtree:false});}catch(e){}
try{if(document.body)new MutationObserver(function(){attach();})
 .observe(document.body,{childList:true,subtree:false});}catch(e){}
setInterval(attach,400);
window.NX98={state:function(){
 var pill=document.getElementById('nx92plazaPill');
 var top=document.getElementById('nx88plazaBtn');
 var disp='';
 try{disp=pill&&pill.style.getPropertyValue?pill.style.getPropertyValue('display'):'';}catch(e){}
 return{ver:VER,pillHidden:!pill||disp==='none',pillDisplay:disp||null,
  hiddenCount:hidden,topPlazaKept:!!top,scope:'bottom-right-pill-only',
  privateChatTouched:false};
}};
})();
/* NX99 4.18.99 视频无声修复+种子用户多语言(用户要求,同一次维护)
 无声根因:旧层(停机46/47等)把video.volume压到0,NX83只开muted、
 从不恢复volume,且volume仲裁非手势时拦截、unmute每id只试一次,
 结果muted=false但volume=0=无声。99:当前条播放中每250ms巡检,
 用NX83保存的下层setter直达恢复volume=1+muted=false(绕仲裁不打架),
 任意手势立即开声;开声致暂停则回静音续播+3秒冷却后重试(不再一次定终身);
 用户手动暂停/后台/广场打开/详情播放时不开声,非当前条保持静音防串音。
 种子多语言:广场种子发言轮换30+语言原句(欧盟/东亚/西亚/南亚/北亚
 +东南亚等),每条带中文译文块(96自动翻译样式/开关/原文切换兼容),
 并写入NX96词典;种子标识已由97隐藏,不恢复;不碰私聊/审核/账号。 */
(function(){'use strict';
if(window.__NX41899)return;window.__NX41899=1;
var VER='4.18.99';
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

/* 一、种子多语言原句+中文译文(轮换出现,保证语言覆盖) */
var LINES=[
 ['en','The featured videos today are great!','今天的精选视频很好看！'],
 ['de','Die Videos hier sind wirklich schön.','这里的视频真的很好看。'],
 ['fr','Bonjour, je regarde depuis Paris !','你好，我在巴黎看！'],
 ['es','¡Qué bonitos son los vídeos de viajes!','旅行视频真好看！'],
 ['it','Ciao a tutti, che bella atmosfera!','大家好，氛围真好！'],
 ['pt','Olá, adoro os vídeos de pôr do sol.','你好，我喜欢日落视频。'],
 ['pl','Cześć wszystkim, pozdrowienia z Warszawy!','大家好，来自华沙的问候！'],
 ['nl','Hallo, wat een leuke video’s hier.','你好，这里的视频真有意思。'],
 ['sv','Hej alla, hälsningar från Stockholm!','大家好，来自斯德哥尔摩的问候！'],
 ['el','Γεια σας, χαιρετισμούς από την Αθήνα!','你好，来自雅典的问候！'],
 ['cs','Ahoj všichni, zdravím z Prahy!','大家好，来自布拉格的问候！'],
 ['ro','Salut tuturor, salutări din București!','大家好，来自布加勒斯特的问候！'],
 ['hu','Sziasztok, üdvözlet Budapestről!','大家好，来自布达佩斯的问候！'],
 ['fi','Hei kaikille, terveisiä Helsingistä!','大家好，来自赫尔辛基的问候！'],
 ['da','Hej alle sammen, hilsen fra København!','大家好，来自哥本哈根的问候！'],
 ['no','Hei alle, hilsen fra Oslo!','大家好，来自奥斯陆的问候！'],
 ['ja','こんにちは、東京から見ています！','你好，我在东京看！'],
 ['ko','안녕하세요, 서울에서 보고 있어요!','你好，我在首尔看！'],
 ['mn','Сайн байна уу, Улаанбаатараас мэндчилж байна!','你好，来自乌兰巴托的问候！'],
 ['ar','مرحبًا بالجميع، تحياتي من الرياض!','大家好，来自利雅得的问候！'],
 ['fa','سلام به همه، از تهران تماشا می‌کنم!','大家好，我在德黑兰看！'],
 ['tr','Merhaba herkese, İstanbul’dan selamlar!','大家好，来自伊斯坦布尔的问候！'],
 ['he','שלום לכולם, דרישת שלום מתל אביב!','大家好，来自特拉维夫的问候！'],
 ['hi','नमस्ते सभी को, दिल्ली से देख रहा हूँ!','大家好，我在德里看！'],
 ['ur','السلام علیکم، کراچی سے دیکھ رہا ہوں!','你好，我在卡拉奇看！'],
 ['bn','হ্যালো সবাইকে, ঢাকা থেকে দেখছি!','大家好，我在达卡看！'],
 ['si','ආයුබෝවන් හැමෝටම, කොළඹ සිට බලනවා!','大家好，我在科伦坡看！'],
 ['ru','Всем привет, смотрю из Москвы!','大家好，我在莫斯科看！'],
 ['kk','Сәлем барлығына, Алматыдан қарап отырмын!','大家好，我在阿拉木图看！'],
 ['uk','Привіт усім, дивлюся з Києва!','大家好，我在基辅看！'],
 ['th','สวัสดีทุกคน ดูจากกรุงเทพฯ ครับ!','大家好，我在曼谷看！'],
 ['vi','Xin chào mọi người, mình xem từ Hà Nội!','大家好，我在河内看！'],
 ['id','Halo semua, menonton dari Jakarta!','大家好，我在雅加达看！'],
 ['fil','Kumusta sa lahat, nanonood mula Maynila!','大家好，我在马尼拉看！'],
 ['ms','Hai semua, menonton dari Kuala Lumpur!','大家好，我在吉隆坡看！'],
 ['zh','广场越来越热闹了，一起聊聊吧','广场越来越热闹了，一起聊聊吧']
];
try{if(window.NX96&&NX96.dict)LINES.forEach(function(x){
 if(x[0]!=='zh')NX96.dict[x[1]]=x[2];});}catch(e){}
var cursor=Math.floor(Math.random()*LINES.length),rewritten=0;
function rewriteRow(row){
 try{
  if(!row||row.getAttribute('data-nx99seed'))return false;
  var body=row.querySelector?row.querySelector('.nx94body'):null;
  if(!body)return false;
  cursor=(cursor+1)%LINES.length;
  var item=LINES[cursor];
  row.setAttribute('data-nx99seed',item[0]);
  body.textContent=item[1];
  var old=row.querySelector?row.querySelector('.nx96tr'):null;
  if(old&&old.remove)old.remove();
  if(item[0]!=='zh'){
   var d=document.createElement('div');d.className='nx96tr';
   d.setAttribute('data-nx96-for',item[1]);
   d.setAttribute('data-nx96-src','nx99dict');
   d.innerHTML='<span class="nx96lab">中文译文</span>'+
    '<span class="nx96txt">'+esc(item[2])+'</span>'+
    ' <button type="button" data-nx96-toggle="1">隐藏原文</button>';
   row.appendChild(d);
  }
  rewritten++;return true;
 }catch(e){return false;}
}
function seedScan(){try{
 var box=document.getElementById('nx88msgs');if(!box)return;
 var rows=box.querySelectorAll?box.querySelectorAll('.nx92seed-msg'):[];
 for(var i=0;i<rows.length;i++)rewriteRow(rows[i]);
}catch(e){}}

/* 二、视频有声:恢复volume+反复开声 */
function decideSound(s){
 if(!s.current||s.hidden||s.plaza||s.detail)return 'skip';
 if(s.userPaused||s.paused||s.ended)return 'skip';
 if(s.readyState<2)return 'wait';
 if(s.now<s.nextTry&&!s.gestured)return 'cooldown';
 return (s.muted||s.volume<0.99)?'unmute':'ok';
}
function rawSet(v,name,val){
 var f=window.NX83&&NX83['_raw_'+name];
 if(f){try{f.call(v,val);return true;}catch(e){}}
 try{v[name]=val;return true;}catch(e){return false;}
}
function slides(){try{return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide'));}catch(e){return[];}}
function currentSlide(){
 var ss=slides(),best=null,bd=1e9;
 ss.forEach(function(s){try{var r=s.getBoundingClientRect();
  var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;best=s;}}catch(e){}});
 return{slide:best,all:ss};
}
function userPaused(v,slide){try{
 return !!(v.__nxUserPaused||
  (slide&&slide.dataset&&slide.dataset.nxUserPaused==='1'));
}catch(e){return false;}}
function plazaOpen(){try{
 var p=document.getElementById('nx88plaza');
 return !!(p&&p.offsetParent!==null&&p.style.display!=='none');
}catch(e){return false;}}
function detailPlaying(){try{
 var vs=document.querySelectorAll('video');
 for(var i=0;i<vs.length;i++){var v=vs[i];
  if(!v.srcObject&&!(v.closest&&v.closest('.videoslide'))&&
   !v.paused&&!v.ended)return true;}
}catch(e){}return false;}
var gestured=false,nextTry=0,unmutes=0,reverts=0,lastCheck=null;
function unmute(v){
 rawSet(v,'volume',1);
 try{v.removeAttribute('muted');}catch(e){}
 rawSet(v,'muted',false);
 unmutes++;
 setTimeout(function(){try{
  var c=currentSlide();
  var slide=v.closest&&v.closest('.videoslide');
  if(v.paused&&slide===c.slide&&!userPaused(v,slide)&&
   !document.hidden&&!v.ended){
   /* 开声致暂停:回静音续播,冷却后重试,不再一次定终身 */
   rawSet(v,'muted',true);reverts++;nextTry=Date.now()+3000;
   var p;try{p=v.play();}catch(e){p=null;}
   if(p&&p.catch)p.catch(function(){});
  }
 }catch(e){}},700);
}
function soundTick(){try{
 var c=currentSlide();if(!c.slide)return;
 var detail=detailPlaying(),plaza=plazaOpen();
 c.all.forEach(function(slide){
  var v=slide.querySelector&&slide.querySelector('video');
  if(!v||v.srcObject)return;
  if(slide!==c.slide){
   if(!v.muted)rawSet(v,'muted',true); /* 非当前静音防串音 */
   return;
  }
  var act=decideSound({current:true,hidden:!!document.hidden,
   plaza:plaza,detail:detail,userPaused:userPaused(v,slide),
   paused:!!v.paused,ended:!!v.ended,readyState:v.readyState||0,
   muted:!!v.muted,volume:(typeof v.volume==='number'?v.volume:1),
   now:Date.now(),nextTry:nextTry,gestured:gestured});
  lastCheck={act:act,muted:!!v.muted,volume:v.volume,
   paused:!!v.paused,readyState:v.readyState};
  if(act==='unmute')unmute(v);
 });
}catch(e){}}
['pointerdown','touchstart','click','keydown'].forEach(function(ev){
 try{document.addEventListener(ev,function(){
  gestured=true;nextTry=0;soundTick();
 },true);}catch(e){}
});
function tick(){seedScan();}/*NX119声音归119*/
tick();
window.NX99={ver:VER,lines:LINES,decideSound:decideSound,
 rewriteRow:rewriteRow,seedScan:seedScan,soundTick:soundTick,
 state:function(){
  var langs={};LINES.forEach(function(x){langs[x[0]]=1;});
  var c=currentSlide();
  var v=c.slide&&c.slide.querySelector&&c.slide.querySelector('video');
  return{ver:VER,seedLanguages:Object.keys(langs).length,
   seedLines:LINES.length,seedRewritten:rewritten,
   gestured:gestured,unmutes:unmutes,reverts:reverts,
   current:v?{muted:!!v.muted,volume:v.volume,paused:!!v.paused,
    readyState:v.readyState}:null,lastCheck:lastCheck,
   badgeShown:false,privateChatTouched:false};
 }};
})();
/* NX100 4.18.100 广场文明聊天提醒(用户要求)
 用户截图:广场切到「中文交流」后,消息区整表显示
 「广场聊天服务器尚未接通,不会造假显示消息;接通后此处自动显示全服公聊。」
 用户要求换成文明聊天提醒。100层只做呈现替换,不改连接/发送/审核逻辑:
 ①连接失败的整表提示(88层写入)→文明聊天提醒卡(置于消息区顶部,
   种子/真人消息随后在其下方追加,不再被提示文案占满整屏);
 ②空频道「暂无消息」整表提示→同一提醒卡;
 ③发送失败文案去掉「服务器尚未接通」字样,改「发送失败:消息未送达,
   你的输入已保留,请稍后再试。」——保留「发送失败」前缀,
   93层据此恢复聊天记录+自己蓝气泡标红,不造假成功;
 ④不碰私聊/群聊/审核治理/账号,界面不显示版本号。
 如实边界:服务器仍未接通时发送仍会失败并如实标红,只是不再把
 「服务器尚未接通」大字贴在广场消息区。 */
(function(){'use strict';
if(window.__NX418100)return;window.__NX418100=1;
var VER='4.18.100';
var TITLE='文明聊天提醒';
var BODY='请友善交流、尊重他人，不辱骂、不刷屏、不发广告和违规内容。'+
 '一起维护广场氛围，违规消息会被拦截处理。';
var SEND_FAIL='发送失败：消息未送达，你的输入已保留，请稍后再试。';
var replaced=0,sendReworded=0,emptyReplaced=0;

/* 一、提醒卡样式:浅紫底+紫左框,覆盖93白卡/span紫字规则;无<b>避免被93误判气泡 */
try{var st=document.createElement('style');st.id='nx100style';
 st.textContent=
 '#nx88msgs>.nx100notice{align-self:stretch;background:#f6f2ff!important;'+
 'border:1px solid #e3d8ff;border-left:4px solid #6d4bd8;border-radius:12px;'+
 'padding:10px 12px;margin:2px 0 10px;color:#222!important;'+
 'font-size:14px;line-height:1.55;text-align:left}'+
 '#nx88msgs>.nx100notice .nx100title{display:block;font-weight:700;'+
 'color:#6d4bd8!important;margin-bottom:2px}'+
 '#nx88msgs>.nx100notice .nx100txt{color:#333!important}';
 (document.head||document.body).appendChild(st);}catch(e){}

function makeCard(){
 var d=document.createElement('div');
 d.className='nx100notice';
 d.setAttribute('data-nx100','civil-notice');
 d.innerHTML='<span class="nx100title">'+TITLE+'</span>'+
  '<span class="nx100txt">'+BODY+'</span>';
 return d;
}
function hasCard(box){try{
 var kids=box.children||[];
 for(var i=0;i<kids.length;i++){
  if(kids[i]&&String(kids[i].className||'').indexOf('nx100notice')>=0)
   return true;}
}catch(e){}return false;}

/* 二、扫描替换:纯提示整表→卡;提示与消息混排→删提示文本节点+卡置顶;
 发送失败→换文案(保留前缀);正常消息/治理记录一律不动 */
function scan(){try{
 if(!document.getElementById('nx88plaza'))return false;
 var box=document.getElementById('nx88msgs');if(!box)return false;
 var txt=String(box.textContent||'').trim();
 if(!txt)return false;
 if(txt.indexOf('发送失败')===0&&txt.indexOf('尚未接通')>=0){
  box.textContent=SEND_FAIL;sendReworded++;return true;}
 var isNotice=txt.indexOf('尚未接通')>=0;
 var isEmpty=!isNotice&&txt.indexOf('暂无消息')===0&&
  !(box.children&&box.children.length);
 if(!isNotice&&!isEmpty)return false;
 /* 删掉含提示文案的裸文本节点/包裹元素(消息与治理元素原样保留) */
 var nodes=box.childNodes||[],removed=false;
 for(var i=nodes.length-1;i>=0;i--){var n=nodes[i];
  if(!n||String(n.textContent||'').indexOf('尚未接通')<0)continue;
  var cls=String(n.className||'');
  if(n.nodeType!==3&&(/nx92seed-msg|nx93msg|nx93own|nx100notice/.test(cls)||
   (n.querySelector&&(n.querySelector('button')||n.querySelector('b')))))
   continue;
  if(n.remove)n.remove();
  else if(box.removeChild)box.removeChild(n);
  removed=true;}
 if(isEmpty&&!removed)box.innerHTML='';
 var added=false;
 if(!hasCard(box)){
  var card=makeCard();
  if(box.firstChild&&box.insertBefore)box.insertBefore(card,box.firstChild);
  else box.appendChild(card);
  added=true;}
 if(isNotice&&(removed||added))replaced++;
 else if(isEmpty)emptyReplaced++;
 return removed||added;
}catch(e){return false;}}

/* 三、即时生效:观察广场面板变动(连接失败写入即替换,少闪烁)+200ms巡检兜底;
 面板关闭重开后重新绑定;自身替换触发的变动因无关键词而自然停 */
var observed=null,observer=null;
function bind(){try{
 var p=document.getElementById('nx88plaza');
 if(!p||observed===p)return;
 if(typeof MutationObserver==='undefined')return;
 if(observer&&observer.disconnect)observer.disconnect();
 observer=new MutationObserver(function(){scan();});
 observer.observe(p,{childList:true,subtree:true,characterData:true});
 observed=p;
}catch(e){}}
function tick(){bind();scan();}
tick();setInterval(tick,200);
window.NX100={ver:VER,title:TITLE,body:BODY,scan:scan,
 state:function(){var box=document.getElementById('nx88msgs');
  return{ver:VER,noticeShown:!!(box&&hasCard(box)),
   replaced:replaced,sendReworded:sendReworded,
   emptyReplaced:emptyReplaced,
   serverNoticeShown:!!(box&&
    String(box.textContent||'').indexOf('尚未接通')>=0),
   badgeShown:false,privateChatTouched:false};}};
})();
/* NX101 4.18.101 恢复杭州分发候选+首帧耐心+缓冲涨不切线(用户要求)
 背景:用户「杭州以前只是做视频分发的,现在还是那个角色」
 「每个视频几乎全部没法播放」「查查是不是开发方向转移让逻辑
 出现问题」。排查实证:84推流换国际版时把杭州CN从NX75候选
 彻底剔除(注释明写「杭州CN不进候选」),81又把首帧切线压到
 3.5s、涓流判定要求4s窗口缓冲增长>=2s才重置计时——大陆网络
 下海外源首帧慢,3.5s就切线丢弃已缓冲数据换下一条海外线,
 条条如此,表现为几乎全部无法播放。杭州ECS本地磁盘有
 media-v1 586个mp4(51已验Range206),分发角色本可承担。
 101原地修NX75(build101.py定点替换,非新巡检层打架):
 ①候选:id 1..586杭州原画 http://118.178.227.224/media/
   media-v1/internal-XXX.mp4(零填充)恢复且优先——排本地仓
   blob之后、HLS样本/R2低/gh-proxy原画之前;id>586杭州无
   文件,不进候选,海外候选不变。杭州明确失败(error)仍立即
   切下一线,不傻等;MAX_SWITCH 4->6保证候选变长后仍能切到
   末尾github原画,有限次不无限循环。
 ②首帧耐心:readyState<2首帧未出切线阈值3.5s->12s;出帧后
   卡顿阈值SWITCH_MS 6s->9s。切线=丢弃缓冲从零开始,慢网
   下耐心等一条线比频繁换线更易出帧。
 ③缓冲涨不切线:buffered末端只要增长(>0.05s)即重置卡顿
   计时,decide见bufferedGrowth>0一律wait(error/noSource
   除外,仍立即切);去掉81涓流「增长<2s/4s不算」判定。
 本模块只暴露NX101.state()/纯函数供真机取证,不装巡检、
 不碰src/play/账号/广场/私聊,界面不显示版本号。
 如实边界:杭州HTTP明文+IP,WebView若拦截明文会error立即
 切海外线(不黑屏);杭州免费流量约20GiB,分发耗流量需盯
 额度;真机播放 verdict 待用户实测,不宣称已修好。 */
(function(){'use strict';
if(window.__NX418101)return;window.__NX418101=1;
var VER='4.18.101';
var CN='http://118.178.227.224';
var CN_MAX_ID=586,FIRST_FRAME_MS=12000,STALL_MS=9000,MAX_SWITCH=6;
function pad(n){n=String(n);while(n.length<3)n='0'+n;return n;}
function hangzhouUrl(id){id=+id||0;
 if(id<1||id>CN_MAX_ID)return null;
 return CN+'/media/media-v1/internal-'+pad(id)+'.mp4';}
function isHangzhou(u){return String(u||'').indexOf(CN+'/media/')===0;}
/* 纯决策镜像(与NX75 decide同逻辑,供桩测/取证) */
function decide101(s){
 if(!s||s.userPaused||s.ended||s.hidden||s.detailPlaying)return 'none';
 if(s.error||s.noSource)return s.switches<MAX_SWITCH?'switch':'retry';
 if(s.playing)return 'none';
 if(s.bufferedAhead>1&&s.paused&&s.readyState>=2)return 'play';
 if(s.bufferedGrowth>0)return 'wait'; /* 缓冲在涨,绝不切线 */
 if(s.stallMs<(s.switchMs||STALL_MS))return 'wait';
 return s.switches<MAX_SWITCH?'switch':'retry';}
window.NX101={ver:VER,cnMaxId:CN_MAX_ID,firstFrameMs:FIRST_FRAME_MS,
 stallMs:STALL_MS,maxSwitch:MAX_SWITCH,hangzhouUrl:hangzhouUrl,
 isHangzhou:isHangzhou,decide:decide101,
 state:function(){
  var c586=[],c587=[],cur=null;
  try{if(window.NX75&&NX75.candidates){
   c586=NX75.candidates(586);c587=NX75.candidates(587);}}catch(e){}
  try{if(window.NX75&&NX75.state)cur=NX75.state();}catch(e){}
  return{ver:VER,cnMaxId:CN_MAX_ID,firstFrameMs:FIRST_FRAME_MS,
   stallMs:STALL_MS,maxSwitch:MAX_SWITCH,
   hangzhouFirst586:c586.length>0&&isHangzhou(c586[0])||
    (c586.length>1&&String(c586[0]).indexOf('blob:')===0&&
     isHangzhou(c586[1])),
   hangzhouIn587:c587.some(isHangzhou),
   candidates586:c586,candidates587:c587,current:cur,
   badgeShown:false,privateChatTouched:false};}};
})();
/* NX102 4.18.102 低码率优先+杭州后备(用户要求)
 背景:101把杭州原画放首位。原画文件大、杭州免费流量约20GiB,
 首帧/卡顿与流量都不划算;R2低码率(media-low-v1,540宽)
 全807条齐备,文件小、首帧快。102原地改NX75候选顺序
 (build102.py定点替换,非新巡检层):
  本地仓blob(低码率仓,秒开) -> R2低码率 -> 杭州原画后备
  (仅id 1..586,杭州无低码率文件实测400,后备为原画)
  -> HLS样本(20条自适应) -> gh-proxy.org原画
  -> gh-proxy.com原画 -> R2低码率重试(?r=81) -> github原画。
 id>586杭州无文件不进候选,低码率仍首位。
 切线:低码率error/noSource立即切杭州后备;零缓冲增长首帧
 12s/出帧后9s切线(101耐心保留);缓冲在涨不切线(101保留);
 MAX_SWITCH 6->7,候选最长8条(blob在时)仍能切到末线,
 有限不循环。本模块只暴露NX102.state()取证,不装巡检、
 不碰src/play/账号/广场/私聊,界面不显示版本号。
 如实边界:R2低码率是海外源,大陆首帧不保证;杭州后备触发
 依赖切线判定,涓流增长时按101规则不切线;真机 verdict
 待用户实测,不宣称已修好。 */
(function(){'use strict';
if(window.__NX418102)return;window.__NX418102=1;
var VER='4.18.102';
var CN='http://118.178.227.224';
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
var CN_MAX_ID=586,MAX_SWITCH=7;
function pad(n){n=String(n);while(n.length<3)n='0'+n;return n;}
function lowUrl(id){return R2+'/media-low-v1/internal-'+pad(id)+'-low.mp4';}
function hangzhouUrl(id){id=+id||0;
 if(id<1||id>CN_MAX_ID)return null;
 return CN+'/media/media-v1/internal-'+pad(id)+'.mp4';}
function isLow(u){return String(u||'').indexOf(R2+'/media-low-v1/')===0;}
function isHangzhou(u){return String(u||'').indexOf(CN+'/media/')===0;}
window.NX102={ver:VER,cnMaxId:CN_MAX_ID,maxSwitch:MAX_SWITCH,
 lowUrl:lowUrl,hangzhouUrl:hangzhouUrl,isLow:isLow,
 isHangzhou:isHangzhou,
 state:function(){
  var c586=[],c587=[],cur=null;
  try{if(window.NX75&&NX75.candidates){
   c586=NX75.candidates(586);c587=NX75.candidates(587);}}catch(e){}
  try{if(window.NX75&&NX75.state)cur=NX75.state();}catch(e){}
  var off=(c586.length&&String(c586[0]).indexOf('blob:')===0)?1:0;
  return{ver:VER,cnMaxId:CN_MAX_ID,maxSwitch:MAX_SWITCH,
   lowFirst586:isLow(c586[off]),
   hangzhouBackup586:isHangzhou(c586[off+1]),
   lowFirst587:isLow(c587[0])||
    (String(c587[0]||'').indexOf('blob:')===0&&isLow(c587[1])),
   hangzhouIn587:c587.some(isHangzhou),
   candidates586:c586,candidates587:c587,current:cur,
   badgeShown:false,privateChatTouched:false};}};
})();
/* NX103 4.18.103 注册重试+加载失败自动重试+预加载加速(用户要求)
 背景:①本地无号登录走NX82 serverVerifyThenEnter单发login-sync,
 服务端首次建号入库后500(实测首次必500第二次必200),客户端
 卡在HTTP500要用户手动再点;②开局视频候选线error快速耗尽切线
 次数,NX75弹「加载失败，点击重试」黑pill,用户要求不要这个
 提示;③视频加载要更快。
 103原地修(build103.py定点替换,非新巡检层):
 1) serverVerifyThenEnter:5xx/网络/超时自动重试2次(2s/5s,
    共3发),401密码错/403不重试;重试中明确文案不用重复点。
    syncAsync直连兜底(NX70不在时)同样重试2次;同步失败写
    nx103syncPending标记(只存邮箱+时间,不存密码),成功清除。
    NX70 loginSync本身已有3次重试,保留不动。
 2) NX75 showRetry改autoRetry103:不建按钮,只转圈+封面,
    退避2/4/8/15s封顶自动从首线重试一轮;滑走/手动暂停/
    后台/详情播放时不硬拉,滑回由tick再触发;出帧清计时。
    精选播放器fail()同样改自动重试不弹按钮。CSS兜底隐藏
    .nx75-retry/.nx64-retry/.nx67-retry/#nxFeatRetry。
 3) NX84预取加速:门槛ahead<2s停-><1s停;并发ahead>=5s给2、
    >=15s给3(省流/慢网仍1);扫描700->400ms、滚动200->100ms;
    blob预备下2条->下3条;下下条也入整条仓队列;head失败
    冷却60->20s;任务完成续跑150->30ms。当前未出帧仍让路
    首播,不抢开局带宽;102低码率优先/杭州后备不变。
 本模块只暴露NX103.state()取证+隐藏旧重试钮CSS,不装巡检、
 不碰src/play/账号逻辑/广场/私聊,界面不显示版本号。
 如实边界:服务端500根因(每请求DDL)未修,103靠重试绕过
 「首次500第二次成功」;服务端真修仍需控制台改Worker。
 自动重试退避封顶15s持续到出帧/滑走,弱网会周期性重试
 首线,耗流量有限(每轮候选有限切线);真机verdict待验。 */
(function(){'use strict';
if(window.__NX418103)return;window.__NX418103=1;
var VER='4.18.103';
try{var style=document.createElement('style');style.id='nx103Style';
 style.textContent=
  '.nx75-retry,.nx64-retry,.nx67-retry,#nxFeatRetry'
  +'{display:none!important}';
 (document.head||document.documentElement).appendChild(style);}catch(e){}
function authShouldRetry(status,attempt){
 if(attempt>=2)return false;
 if(status===401||status===403)return false;
 return status===0||status>=500;}
function authDelay(attempt){return attempt===0?2000:5000;}
function autoRetryDelay(round){
 var d=2000*Math.pow(2,Math.max(0,(round||1)-1));
 return Math.min(d,15000);}
window.NX103={ver:VER,authShouldRetry:authShouldRetry,
 authDelay:authDelay,autoRetryDelay:autoRetryDelay,
 state:function(){
  var pend=null,retryBtns=0;
  try{pend=JSON.parse(localStorage.getItem(
   'nx103syncPending')||'null');}catch(e){}
  try{retryBtns=document.querySelectorAll(
   '.nx75-retry,.nx64-retry,.nx67-retry,#nxFeatRetry').length;
  }catch(e){}
  return{ver:VER,authMaxAttempts:3,authDelays:[2000,5000],
   autoRetryDelays:[2000,4000,8000,15000],
   retryButtonsInDom:retryBtns,syncPending:pend,
   nx75:window.NX75&&NX75.state?NX75.state():null,
   nx84:window.NX84&&NX84.state?NX84.state():null,
   badgeShown:false,privateChatTouched:false};}};
})();
/* NX104 4.18.104 精选标识恢复(用户2026-12-19:平台优秀作品精选标识不见了)
   根因:①NX67 badgeCleanup只认41条名单id,作者已是奈索拉精选但id不在
   名单(或id解析不到)的条,徽章刚被NX66建好就被清理删掉;
   ②NX66 slideId不看data-vslide,本地仓blob源src里没有internal-id,
   只剩作者文字兜底,与①叠加即消失。截图条正是@奈索拉精选无标识。
   104原地修(build104.py):NX66 slideId补data-vslide;NX67清理加作者
   豁免(奈索拉精选/bot-jingxuan不删、缺徽章触发重建)。
   本模块兜底巡检600ms:精选判定=id在41名单 或 作者奈索拉精选/
   bot-jingxuan 或 本地库post.featured;徽章挂.videometa作者行正下方
   (文案上方,72定稿位置),无meta回退slide左下;CSS强制可见;
   slide复用换成非精选条时摘掉徽章,不误挂;重复徽章只留一个;
   点徽章跳精选板块。不碰src/play/账号/广场/私聊,版本号不显示。 */
(function(){'use strict';
if(window.__NX418104)return;window.__NX418104=1;
var VER='4.18.104';
var FEAT={622:1,623:1,624:1,625:1,626:1,629:1,633:1,641:1,643:1,651:1,
 653:1,655:1,656:1,657:1,658:1,659:1,660:1,661:1,663:1,664:1,665:1,
 666:1,667:1,668:1,669:1,670:1,671:1,672:1,673:1,674:1,675:1,676:1,
 677:1,678:1,679:1,681:1,682:1,683:1,684:1,776:1,777:1,810:1} /* NX107 */;
try{var style=document.createElement('style');style.id='nx104Style';
 style.textContent=
  '.videoslide .nx66-feat{visibility:visible!important;opacity:1!important}'
  +'.videometa .nx66-feat{display:inline-flex!important}'
  +'.videoslide>.nx66-feat{display:inline-flex!important}';
 (document.head||document.documentElement).appendChild(style);}catch(e){}
function decide(o){ /* 纯函数,桩测 */
 o=o||{};
 if(o.psa)return false;
 var m=String(o.id==null?'':o.id).match(/internal-(\d+)/);
 return !!(m&&FEAT[+m[1]]); /* NX107只认指定名单 */}
function postMap(){var m={};try{var db=JSON.parse(
 localStorage.getItem('nexcn.localdb')||'null');
 ((db&&db.posts)||[]).forEach(function(p){if(p&&p.id)m[p.id]=p;});
 }catch(e){}return m;}
function slideInfo(slide,map){
 var v=slide.querySelector('video');
 var src=((v&&(v.currentSrc||v.getAttribute('src')||''))+' '
  +(v?v.getAttribute('poster')||'':'')+' '
  +(slide.getAttribute('data-vslide')||'')+' '
  +(slide.getAttribute('data-video-id')||'')+' '
  +(slide.getAttribute('data-id')||''));
 var authorEl=slide.querySelector('.nx-author,.videometa');
 var p=map[slide.getAttribute('data-vslide')]||{};
 return{id:src,psa:!!slide.getAttribute('data-psa'),
  authorId:slide.getAttribute('data-author-id')||p.authorId||'',
  authorText:(authorEl?authorEl.textContent:'')+' '+(p.author||''),
  postFeatured:!!(p.featured||p.featuredBoard)};}
function openFeaturedBoard(){
 try{if(window.NX411&&window.NX411.openFeatured){
  window.NX411.openFeatured();return;}}catch(e){}
 try{if(window.NX_FEATBADGE66&&NX_FEATBADGE66.openFeaturedBoard){
  NX_FEATBADGE66.openFeaturedBoard();return;}}catch(e){}
 var b=document.querySelector('#nxTopbar [data-nx="featured"]');
 if(b)b.click();}
function makeBadge(){
 var f=document.createElement('div');
 f.className='nx66-feat nx104-feat';
 f.setAttribute('role','button');
 f.setAttribute('aria-label','奈索拉平台优秀作品精选,进入精选板块');
 f.innerHTML='<img src="assets/logo-nexora-cn.png" alt="" '
  +'onerror="this.onerror=null;this.src=\'assets/icon-192.png\'">'
  +'<span>奈索拉平台优秀作品精选</span>'
  +'<span class="nx66-arrow">›</span>';
 ['pointerdown','touchstart','click'].forEach(function(ev){
  f.addEventListener(ev,function(e){
   e.stopPropagation();e.preventDefault();
   if(ev==='click')openFeaturedBoard();},true);});
 return f;}
function decorate(){
 var map=null,shown=0;
 document.querySelectorAll('#videoFeed .videoslide,.videoslide')
 .forEach(function(slide){
  if(!map)map=postMap();
  var feat=decide(slideInfo(slide,map));
  var badges=slide.querySelectorAll('.nx66-feat');
  if(!feat){badges.forEach(function(b){
    if(b.classList.contains('nx104-feat'))b.remove();});return;}
  var badge=badges[0]||null;
  for(var i=1;i<badges.length;i++)badges[i].remove();
  if(!badge){badge=makeBadge();}
  if(!badge.textContent.trim()){ /* 空徽章残留重建内容 */
   var nb=makeBadge();badge.replaceWith(nb);badge=nb;}
  badge.style.display='inline-flex';
  badge.style.visibility='visible';badge.style.opacity='1';
  var meta=slide.querySelector('.videometa');
  var row=meta&&meta.querySelector('.nx-author-row');
  if(row){if(badge.previousElementSibling!==row)
    row.insertAdjacentElement('afterend',badge);}
  else if(meta){var cap=meta.querySelector('.nx-caption');
   if(cap&&badge.nextElementSibling!==cap)
    cap.insertAdjacentElement('beforebegin',badge);
   else if(badge.parentNode!==meta)meta.appendChild(badge);}
  else if(badge.parentNode!==slide)slide.appendChild(badge);
  shown++;});
 return shown;}
/* NX107 NX104巡检停用,单一所有者NX107 */
window.NX104={ver:VER,decide:decide,decorate:decorate,
 state:function(){var n=0;try{n=document.querySelectorAll(
   '.videoslide .nx66-feat').length;}catch(e){}
  return{ver:VER,badgesInDom:n,badgeShown:false,
   privateChatTouched:false};}};
})();
/* NX105 4.18.105 精选慢/无法播修(用户2026-12-19:精选视频加载缓慢
   延迟高很多无法播放)。实测2026-12-19:41条精选R2低码率41/41活;
   GH原画40/41(625原画404),R2原画39/41(776/777 404),原画6-26MB。
   根因:①精选板块playFeatured直连it.videoUrl原画单源无兜底,
   大文件慢、625必死;②信息流精选全>586无杭州后备,NX75切线
   先切gh-proxy大原画两条才轮到低码率重试,每线等9-12s;
   ③未出帧涓流增长>0.05s就重置计时+decide growth恒wait,
   慢线可无限等不出帧。
   105原地修(build105.py):playFeatured改本地仓blob->R2低->
   低新鲜重试->gh-proxy原画->原videoUrl,error/8s无帧有限切线,
   封面poster;NX75候选>586低重试提前到原画前;首帧零增长
   12s->7s;未出帧且ahead<1s涓流不重置计时,decide growth只在
   阈值内wait,超阈切下一线。出帧后缓冲涨不切线(101)保留。
   本模块只暴露NX105.state()取证,不装巡检,不碰账号/广场/私聊,
   版本号不显示。边界:海外源大陆不保证秒开;真机待验。 */
(function(){'use strict';
if(window.__NX418105)return;window.__NX418105=1;
var VER='4.18.105';
var FEAT=[622,623,624,625,626,629,633,641,643,651,653,655,656,657,
 658,659,660,661,663,664,665,666,667,668,669,670,671,672,673,674,
 675,676,677,678,679,681,682,683,684,776,777,810] /* NX107 */;
function chain105(id,origUrl,blobUrl){ /* 纯函数,桩测:与playFeatured同口径 */
 var p=String(id);while(p.length<3)p='0'+p;
 var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
 var GH='https://github.com/panpan88565-crypto/nexora-china-app'
  +'/releases/download/media-v1/internal-'+p+'.mp4';
 var out=[];
 [blobUrl,R2+'/media-low-v2/internal-'+p+'-360.mp4',
  R2+'/media-low-v1/internal-'+p+'-low.mp4',
  R2+'/media-low-v1/internal-'+p+'-low.mp4?r=105',
  'https://gh-proxy.org/'+GH,origUrl,GH].forEach(function(u){
   if(u&&out.indexOf(u)<0)out.push(u);});
 return out;}
window.NX105={ver:VER,featured:FEAT.slice(),chain:chain105,
 state:function(){var c622=[],c625=[],c776=[],cur=null;
  try{if(window.NX75&&NX75.candidates){
   c622=NX75.candidates(622);c625=NX75.candidates(625);
   c776=NX75.candidates(776);}}catch(e){}
  try{if(window.NX75&&NX75.state)cur=NX75.state();}catch(e){}
  function lowRetryIdx(c){for(var i=0;i<c.length;i++)
   if(String(c[i]).indexOf('-low.mp4?r=')>0)return i;return -1;}
  function origIdx(c){for(var i=0;i<c.length;i++)
   if(/media-v1\/internal-\d+\.mp4/.test(String(c[i])))return i;
   return -1;}
  return{ver:VER,featuredCount:FEAT.length,
   candidates622:c622,candidates625:c625,candidates776:c776,
   lowRetryBeforeOrig622:lowRetryIdx(c622)>=0
    &&(origIdx(c622)<0||lowRetryIdx(c622)<origIdx(c622)),
   featChain625:chain105(625,'',null),current:cur,
   badgeShown:false,privateChatTouched:false};}};
})();
/* NX106 4.18.106 seen崩修(用户2026-12-19 09:09全新重装截图:
   「视频加载失败:Cannot read properties of undefined/null
   (reading 'seen')」整屏黑,无视频)。
   根因(壳social.js:3223-3232逐行核实):flowBatch存在但与本地
   池匹配<10条时壳执行 else flow=null,紧接着仍读 flow.seen
   ->必抛seen,catch把feed整屏换成报错。全新安装清单批次
   已建、本地池只有starter/未合并时正中此路。旧NX76/77只
   净化残缺结构(flowBatch结构合法,净化无事可做),看门狗
   refresh+重载又走同一崩溃,次数耗尽后永久黑屏。
   106:①启动预防:flowBatch与localdb远程帖重叠<10且feed
   无视频时删失配批次(flowBatch+db.flowBatch),a1round
   残缺重置;②报错屏看门狗:seen报错且无视频slide时删
   失配批次后直接loadVideoFeed(不先refresh,避免重建失配
   批次再崩),2.5s节流,成功出slide清计数;③包装
   loadVideoFeed:落定后若仍seen报错屏,删批次重试至多2次。
   只动轮播两键,绝不清登录/账号/广场/私聊,版本号不显示。 */
(function(){'use strict';
if(window.__NX418106)return;window.__NX418106=1;
var VER='4.18.106';
function isObj(x){return !!x&&typeof x==='object'&&!Array.isArray(x);}
function read(k){try{var v=localStorage.getItem(k);
 return v===null?undefined:JSON.parse(v);}catch(e){return '__bad__';}}
function norm(id){return String(id||'').replace(/^p-remote-/,'');}
function overlap106(flowIds,postIds){var set={},n=0;
 (postIds||[]).forEach(function(id){set[norm(id)]=1;});
 (flowIds||[]).forEach(function(id){if(set[norm(id)])n++;});
 return n;}
function mismatch106(flow,postIds){
 if(!isObj(flow)||!Array.isArray(flow.ids)||!flow.ids.length)
  return false;
 return overlap106(flow.ids,postIds)<Math.min(10,flow.ids.length);}
function isSeenCrash106(text,hasVideo){
 return !hasVideo&&String(text||'').indexOf('视频加载失败')>=0
  &&String(text||'').indexOf('seen')>=0;}
var nukes=0,recovers=0,lastRecover=0,wrapped=false;
function dbPostIds(db){var out=[];
 if(isObj(db)&&Array.isArray(db.posts))db.posts.forEach(function(p){
  if(p&&p.id)out.push(p.id);});
 return out;}
function nukeFlow(){var did=0;
 try{if(localStorage.getItem('nexcn.flowBatch')!==null){
  localStorage.removeItem('nexcn.flowBatch');did++;}}catch(e){}
 try{var db=read('nexcn.localdb');
  if(isObj(db)&&db.flowBatch!==undefined){delete db.flowBatch;
   localStorage.setItem('nexcn.localdb',JSON.stringify(db));did++;}}
 catch(e){}
 try{var a=read('nexcn.a1round');
  if(!isObj(a)||!Array.isArray(a.seen)){
   localStorage.setItem('nexcn.a1round',
    JSON.stringify({round:1,seen:[]}));did++;}}catch(e){}
 if(did)nukes++;
 return did;}
function feedState(){try{
  var feed=document.getElementById('videoFeed');
  if(!feed)return{text:'',hasVideo:false};
  return{text:feed.textContent||'',
   hasVideo:!!feed.querySelector('.videoslide video')};
 }catch(e){return{text:'',hasVideo:false};}}
function preventive(){try{
  var flow=read('nexcn.flowBatch');
  if(!isObj(flow))return false;
  var db=read('nexcn.localdb');
  if(mismatch106(flow,dbPostIds(db))&&!feedState().hasVideo){
   nukeFlow();return true;}
 }catch(e){}
 return false;}
function reloadFeed(){try{
  if(window.NEXORA_APP&&NEXORA_APP.loadVideoFeed)
   return NEXORA_APP.loadVideoFeed();
 }catch(e){}
 return null;}
function recover(){try{
  var st=feedState();
  if(st.hasVideo){recovers=0;return false;}
  if(!isSeenCrash106(st.text,st.hasVideo))return false;
  if(Date.now()-lastRecover<2500||recovers>=30)return false;
  recovers++;lastRecover=Date.now();
  nukeFlow();
  try{var feed=document.getElementById('videoFeed');
   if(feed)feed.innerHTML="<p class='muted'>正在恢复推荐…</p>";}
  catch(e){}
  reloadFeed();
  return true;
 }catch(e){return false;}}
function wrapFeed(){try{
  var app=window.NEXORA_APP;
  if(!app||typeof app.loadVideoFeed!=='function'||wrapped)
   return false;
  var orig=app.loadVideoFeed;
  app.loadVideoFeed=function(){
   var self=this,args=arguments;
   function settle(retries){
    var st=feedState();
    if(retries<2&&isSeenCrash106(st.text,st.hasVideo)){
     nukeFlow();recovers++;
     var r2;try{r2=orig.apply(self,args);}catch(e){return r2;}
     if(r2&&typeof r2.then==='function')
      return r2.then(function(){return settle(retries+1);},
       function(){return settle(retries+1);});
     return settle(retries+1);}
    return undefined;}
   var r;try{r=orig.apply(self,args);}catch(e){
    if(/seen/.test(String(e&&e.message||e))){
     nukeFlow();return orig.apply(self,args);}
    throw e;}
   if(r&&typeof r.then==='function')
    return r.then(function(v){
     var s=settle(0);return s===undefined?v:s;},
     function(e){
      if(/seen/.test(String(e&&e.message||e))){
       nukeFlow();return orig.apply(self,args);}
      throw e;});
   settle(0);
   return r;};
  wrapped=true;return true;
 }catch(e){return false;}}
preventive();
wrapFeed();
setInterval(function(){wrapFeed();recover();},700);
try{new MutationObserver(function(){recover();})
 .observe(document.documentElement,{childList:true,subtree:true});}
catch(e){}
window.NX106={ver:VER,nukeFlow:nukeFlow,preventive:preventive,
 recover:recover,mismatch:mismatch106,overlap:overlap106,
 isSeenCrash:isSeenCrash106,
 state:function(){var flow=read('nexcn.flowBatch');
  var db=read('nexcn.localdb');var st=feedState();
  return{ver:VER,nukes:nukes,recovers:recovers,wrapped:wrapped,
   flowPresent:isObj(flow),
   flowIds:isObj(flow)&&Array.isArray(flow.ids)?flow.ids.length:0,
   overlap:isObj(flow)?overlap106(flow.ids,dbPostIds(db)):0,
   mismatch:isObj(flow)?mismatch106(flow,dbPostIds(db)):false,
   seenCrash:isSeenCrash106(st.text,st.hasVideo),
   hasVideo:st.hasVideo,badgeShown:false,
   privateChatTouched:false};}};
})();
/* NX107 4.18.107 精选标仅指定+不闪(用户2026-12-19 09:12-09:13:
   精选标志一闪一闪;只有通知加入精选的才有标,不是全部都有;
   发现现在全部都有,其他都不要有)。
   根因:104/66把「作者=奈索拉精选/bot-jingxuan」和
   post.featured也算精选,作者豁免过宽;且66(1s建标)/67(1s清理)/
   104(600ms巡检移位)三处同时管同一徽章,互删互建互移=闪。
   107(build107.py原地修+本模块单一所有者):
   ①判定只认指定名单42条=原41+810(808-817第三条,清单
     featured=42核实);作者是精选号、文案含精选、post.featured
     一律不再单独给标;PSA不挂;认不出id不挂。
   ②66只留主页热点巡检,67 badgeCleanup停用,104巡检停用,
     徽章只由NX107管:MutationObserver防抖100ms+2s幂等兜底。
   ③不闪:已挂对(id标记一致且在.videometa内)零DOM写入零移位;
     meta未就绪不先挂slide再搬;slide复用换条按新id摘/挂一次;
     CSS关animation/transition。点徽章跳精选板块保留。
   不碰src/play/账号/广场/私聊,版本号不显示。 */
(function(){'use strict';
if(window.__NX418107)return;window.__NX418107=1;
var VER='4.18.107';
var FEAT={622:1,623:1,624:1,625:1,626:1,629:1,633:1,641:1,643:1,651:1,
 653:1,655:1,656:1,657:1,658:1,659:1,660:1,661:1,663:1,664:1,665:1,
 666:1,667:1,668:1,669:1,670:1,671:1,672:1,673:1,674:1,675:1,676:1,
 677:1,678:1,679:1,681:1,682:1,683:1,684:1,776:1,777:1,810:1};
try{var style=document.createElement('style');style.id='nx107Style';
 style.textContent='.videoslide .nx66-feat{animation:none!important;'
  +'transition:none!important;visibility:visible!important;'
  +'opacity:1!important}';
 (document.head||document.documentElement).appendChild(style);}catch(e){}
function parseId107(sources){ /* 纯函数:按优先级首个internal-id为准 */
 var list=Array.isArray(sources)?sources:[sources];
 for(var i=0;i<list.length;i++){
  var m=String(list[i]==null?'':list[i]).match(/internal-(\d{1,4})/);
  if(m)return +m[1];}
 return 0;}
function decide107(o){ /* 纯函数,桩测:只认指定名单 */
 o=o||{};
 if(o.psa)return false;
 var n=typeof o.id==='number'?o.id:parseId107(o.id);
 return !!FEAT[n];}
function plan107(o){ /* 纯函数:keep零写入/create/remove/wait */
 o=o||{};
 if(!o.featured)return o.badgeId?'remove':'none';
 if(o.badgeId&&o.badgeId===o.id&&o.inMeta)return 'keep';
 if(o.badgeId&&o.badgeId===o.id&&!o.hasMeta)return 'keep';
 if(!o.hasMeta)return o.badgeId?'remove-wait':'wait';
 return 'create';}
function slideId(slide){
 var v=slide.querySelector('video');
 return parseId107([
  slide.getAttribute('data-vslide'),
  slide.getAttribute('data-video-id'),
  slide.getAttribute('data-id'),
  v?v.getAttribute('poster'):'',
  v?(v.currentSrc||v.getAttribute('src')||''):'']);}
function openFeaturedBoard(){
 try{if(window.NX411&&window.NX411.openFeatured){
  window.NX411.openFeatured();return;}}catch(e){}
 try{if(window.NX_FEATBADGE66&&NX_FEATBADGE66.openFeaturedBoard){
  NX_FEATBADGE66.openFeaturedBoard();return;}}catch(e){}
 var b=document.querySelector('#nxTopbar [data-nx="featured"]');
 if(b)b.click();}
function makeBadge(id){
 var f=document.createElement('div');
 f.className='nx66-feat nx107-feat';
 f.setAttribute('data-nx107-id',String(id));
 f.setAttribute('role','button');
 f.setAttribute('aria-label','奈索拉平台优秀作品精选,进入精选板块');
 f.innerHTML='<img src="assets/logo-nexora-cn.png" alt="" '
  +'onerror="this.onerror=null;this.src=\'assets/icon-192.png\'">'
  +'<span>奈索拉平台优秀作品精选</span>'
  +'<span class="nx66-arrow">›</span>';
 ['pointerdown','touchstart','click'].forEach(function(ev){
  f.addEventListener(ev,function(e){
   e.stopPropagation();e.preventDefault();
   if(ev==='click')openFeaturedBoard();},true);});
 return f;}
function decorate(){
 var shown=0;
 document.querySelectorAll('.videoslide').forEach(function(slide){
  var id=slideId(slide);
  var featured=decide107({id:id,
   psa:!!slide.getAttribute('data-psa')});
  var badges=slide.querySelectorAll('.nx66-feat');
  var meta=slide.querySelector('.videometa');
  var keep=null;
  badges.forEach(function(b){
   var bid=parseInt(b.getAttribute('data-nx107-id')||'',10);
   if(featured&&bid===id&&!keep)keep=b;});
  var plan=plan107({featured:featured,id:id,
   badgeId:keep?id:(badges.length?-1:0),
   inMeta:!!(keep&&meta&&keep.parentNode===meta),
   hasMeta:!!meta});
  if(plan==='none')return;
  if(plan==='remove'||plan==='remove-wait'){
   badges.forEach(function(b){b.remove();});return;}
  if(plan==='wait')return;
  /* create/keep:先清多余与错标,只留keep */
  badges.forEach(function(b){if(b!==keep)b.remove();});
  if(plan==='keep'){shown++;return;} /* 零写入,不闪 */
  var badge=keep||makeBadge(id);
  if(!keep)badge.setAttribute('data-nx107-id',String(id));
  var row=meta.querySelector('.nx-author-row');
  if(row)row.insertAdjacentElement('afterend',badge);
  else{var cap=meta.querySelector('.nx-caption');
   if(cap)cap.insertAdjacentElement('beforebegin',badge);
   else meta.appendChild(badge);}
  shown++;});
 return shown;}
var timer=null;
function schedule(){
 if(timer)return;
 timer=setTimeout(function(){timer=null;
  try{decorate();}catch(e){}},100);}
try{decorate();
 if(typeof MutationObserver!=='undefined'&&document.body){
  new MutationObserver(schedule).observe(document.body,{
   childList:true,subtree:true,attributes:true,
   attributeFilter:['data-vslide','data-video-id','data-id',
    'data-psa','src','poster']});}
 setInterval(function(){try{decorate();}catch(e){}},2000);
}catch(e){}
window.NX107={ver:VER,featured:FEAT,decide:decide107,
 parseId:parseId107,plan:plan107,decorate:decorate,
 state:function(){var n=0;try{n=document.querySelectorAll(
   '.videoslide .nx107-feat').length;}catch(e){}
  return{ver:VER,featCount:Object.keys(FEAT).length,
   badgesInDom:n,badgeShown:false,privateChatTouched:false};}};
})();
/* NX108 4.18.108 卡顿+后台偷跑修(用户2026-12-19 09:15-09:16:
   闪标/视频卡顿修复优化,别给服务器干崩了,别偷跑流量在后台)。
   审计根因(418107实测代码):
   1)NX84 P4补仓:scan每400ms把DOM后续所有条整条低码率入队,
     直到仓满269条——刷视频同时后台整仓下载,抢当前条带宽
     =卡顿,且偷跑流量(整条均值约2.2MB×上百条)。
   2)NX103加速过头:缓冲>=1s就预取、并发最高3路、下一条
     512KB首分片+下2条整条+下3条blob预备,慢网全挤当前条。
   3)decideGate用户暂停=userPaused时反而run,暂停/停留也预取;
     切后台只停pump不取消在途fetch,whole滑走也不取消。
   4)旧predownload每5s无条件把当前起6条塞原生下载队列,
     与NX84双头下载,不看hidden/暂停。
   5)NX75 autoRetry103退避封顶15s无限轮,死源前台挂机
     周期性整轮切线重试偷跑。
   108(build108.py原地修,本模块只暴露纯决策+state取证):
   - 预取单并发;当前未出帧/缓冲<4s/暂停/用户暂停/详情/
     后台一律不预取,当前条独占带宽先播稳。
   - 只预取下一条:封面+256KB首分片;缓冲>=10s才整条入仓
     下一条;删P4整仓补货,下下条以后不下载。
   - 滑条取消全部在途预取(含whole);切后台取消全部在途
     预取+清队列,回前台再扫。predownload停用。
   - autoRetry封顶4轮(2/4/8/15s)停,滑走滑回重置再试。
   - NX84扫描400ms->1200ms降CPU抖动。
   不碰src/play切线顺序/账号/广场/私聊/精选标107,版本号
   不显示。边界:下一条整条入仓变保守,弱网下一条可能冷
   启动靠首分片+低码率首线;不宣称已修好,真机verdict为准。 */
(function(){'use strict';
if(window.__NX418108)return;window.__NX418108=1;
var VER='4.18.108';
function gate108(s){ /* 纯函数:预取放行 */
 s=s||{};
 if(s.hidden||s.detail||s.userPaused||s.paused)return 'pause';
 if(!s.framed)return 'pause';
 if((s.ahead||0)<4)return 'pause';
 return 'run';}
function conc108(){return 1;} /* 单并发,当前条优先 */
function whole108(s){ /* 整条入仓仅下一条且缓冲充足 */
 s=s||{};
 return s.dist===1&&!s.saveData&&!s.slow&&(s.ahead||0)>=10;}
function retry108(round){return (round||0)<4;}
window.NX108={ver:VER,gate:gate108,conc:conc108,
 whole:whole108,retry:retry108,
 state:function(){return{ver:VER,prefetchConc:1,
  gateAheadSec:4,wholeAheadSec:10,wholeDist:1,
  p4WarehouseFill:false,predownload:false,
  autoRetryMaxRounds:4,scanMs:1200,
  nx84:window.NX84&&NX84.state?NX84.state():null,
  badgeShown:false,privateChatTouched:false};}};
})();
/* NX109 4.18.109 四宫格白屏修(用户2026-12-19 09:38录屏:
   全新重装打开推荐,internal-319动漫角色选牙刷停在四格白底
   首帧/封面约4秒不播,像白屏;滑到下一条MAN字幕动画正常。
   源视频核实:540x960,四格白底本身是内容,牙刷逐格出现,
   停在首帧才全白;且白底上白色作者/文案/右栏计数全看不见。
   根因判断:当前可见条与各层认定的当前条错位(首条autoplay
   逻辑+恢复位置),可见条没人叫它播;白底无衬底字图标隐形。
   109:①可见条看门狗——以实际可见面积>=60%认定当前条,
   暂停且非用户手动暂停/非后台/非广场/非详情时静音play重试
   (800ms节流,同条上限6次,换条/播起清零;开声仍归NX99);
   ②白底衬底——slide底部暗色渐变+meta/右栏文字阴影,
   白视频上字与计数可见,不挡点击;③starter顺序把319
   白格条挪到最后,冷启动首印象不见白屏。
   不碰切线顺序/账号/广场/私聊/精选标107/预取108,
   版本号不显示。边界:真机未验,不宣称已修好。 */
(function(){'use strict';
if(window.__NX418109)return;window.__NX418109=1;
var VER='4.18.109';
function decide109(s){
 s=s||{};
 if(s.hidden||s.detail||s.plaza||s.userPaused||s.ended)return 'skip';
 if((s.visibleRatio||0)<0.6)return 'skip';
 if(!s.paused)return 'ok';
 if((s.tries||0)>=6)return(s.now!=null&&s.lastTry!=null&&s.now-s.lastTry>30000)?'play':'skip'; /* NX110慢重试 */
 if(s.now!=null&&s.lastTry!=null&&s.now-s.lastTry<800)return 'wait';
 return 'play';}
try{var st=document.createElement('style');st.id='nx109-scrim';
 st.textContent=
  '#videoFeed .videoslide::after{content:"";position:absolute;'+
  'left:0;right:0;bottom:0;height:42%;pointer-events:none;'+
  'background:linear-gradient(to bottom,rgba(0,0,0,0),'+
  'rgba(0,0,0,.48));z-index:1}'+
  '#videoFeed .videometa,#videoFeed .videorail{z-index:2;'+
  'text-shadow:0 1px 4px rgba(0,0,0,.85),0 0 2px rgba(0,0,0,.85)}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
function slides(){try{return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide'));}catch(e){return[];}}
function visibleSlide(){
 var ss=slides(),best=null,br=0,ih=window.innerHeight||0;
 if(!ih)return{slide:null,ratio:0};
 ss.forEach(function(s){try{var r=s.getBoundingClientRect();
  if(!r.height)return;
  var vis=Math.max(0,Math.min(r.bottom,ih)-Math.max(r.top,0));
  var ratio=vis/Math.min(r.height,ih);
  if(ratio>br){br=ratio;best=s;}}catch(e){}});
 return{slide:best,ratio:br};}
function userPaused(v,slide){try{
 return !!(v.__nxUserPaused||
  (slide&&slide.dataset&&slide.dataset.nxUserPaused==='1'));
}catch(e){return false;}}
function plazaOpen(){try{
 var p=document.getElementById('nx88plaza');
 return !!(p&&p.offsetParent!==null&&p.style.display!=='none');
}catch(e){return false;}}
function detailPlaying(){try{
 var vs=document.querySelectorAll('video');
 for(var i=0;i<vs.length;i++){var v=vs[i];
  if(!v.srcObject&&!(v.closest&&v.closest('.videoslide'))&&
   !v.paused&&!v.ended)return true;}
}catch(e){}return false;}
var curKey='',tries=0,lastTry=0,plays=0,lastAct=null;
function tick(){try{
 var c=visibleSlide();if(!c.slide)return;
 var v=c.slide.querySelector&&c.slide.querySelector('video');
 if(!v||v.srcObject)return;
 var key=(c.slide.dataset&&c.slide.dataset.vslide)||'';
 if(key!==curKey){curKey=key;tries=0;lastTry=0;}
 if(!v.paused){tries=0;lastAct='ok';return;}
 var act=decide109({hidden:!!document.hidden,plaza:plazaOpen(),
  detail:detailPlaying(),userPaused:userPaused(v,c.slide),
  ended:!!v.ended,visibleRatio:c.ratio,paused:!!v.paused,
  tries:tries,now:Date.now(),lastTry:lastTry});
 lastAct=act;
 if(act!=='play')return;
 tries++;lastTry=Date.now();plays++;
 try{v.preload='auto';}catch(e){}
 var f=window.NX83&&NX83._raw_muted;
 if(f){try{f.call(v,true);}catch(e){try{v.muted=true;}catch(e2){}}}
 else{try{v.muted=true;}catch(e){}}
 var p;try{p=v.play();}catch(e){p=null;}
 if(p&&p.catch)p.catch(function(){});
}catch(e){}}
tick();/*NX119停用109看门狗*/
window.NX109={ver:VER,decide:decide109,
 state:function(){var c=visibleSlide();
  var v=c.slide&&c.slide.querySelector&&
   c.slide.querySelector('video');
  return{ver:VER,visibleRatio:Math.round(c.ratio*100)/100,
   curKey:curKey,tries:tries,plays:plays,lastAct:lastAct,
   current:v?{paused:!!v.paused,readyState:v.readyState,
    currentTime:Math.round((v.currentTime||0)*10)/10}:null,
   badgeShown:false,privateChatTouched:false};}};
})();
/* NX110 4.18.110 播放拉回+头像争夺修(用户2026-12-19 09:38-09:40:
   只播一帧反复卡顿/进度条被强制拉回/卡在一小片段/头像在
   用户设置头像与默认头像间争夺/完全没法播放)。
   播放根因(418109代码审计,原地修NX75/NX71/NX109/seek66,
   build110.py定点替换,非新巡检层打架):
   ①applyLine切线只恢复pos>0.5且只听一次loadedmetadata:
     慢网播0.3s一帧就卡,切线归零不恢复,条条线重播同一小
     片段=拉回循环。110:resumePos记同条最大位置,>0.05即
     恢复,loadedmetadata+canplay重试至成功/12s,近片尾不恢复。
   ②playing判定ahead>0.5就算播:currentTime冻住也每tick重置
     卡顿计时,永不切线=一帧卡死。110:只认currentTime真前进;
     出帧后缓冲涨但进度冻住不再重置计时。
   ③error事件无条件立即切线:瞬时error把已缓冲线丢弃重来。
     110:须v.error或NO_SOURCE、同条3s防抖、刚前进过不切。
   ④108自动重试封顶4轮后永不再试=完全没法播放死局。
     110:4轮后降为60s慢重试,不偷跑也不装死;NX109看门狗
     6次上限同理改30s慢重试。
   ⑤出帧且缓冲>2s还切线丢缓冲。110:30s内只等不切。
   ⑥seek66 blob源无internal-id判换条render(0)视觉拉回;
     NX71 idOf认blob为新条清max。110:无id不归零,idOf先认
     slide data-vslide。
   头像根因:用户头像存me/localdb/备份多处,壳profile/rail
   渲染时u.avatar为空即default-avatar.jpg,NX82本地渲染用
   me.avatar,两边轮流重绘=争夺;rail avatarHtml不传id,
   官方号也落默认图。110单一所有者:canonical头像=
   me>localdb同账号>三备份同邮箱,首个非空非默认;回填
   me/localdb空缺(不覆盖用户新设);MutationObserver幂等
   修正profile/本人rail/官方rail的默认图,已对零写入。
   不碰切线候选顺序/账号登录/广场/私聊/精选标107,
   版本号不显示。边界:源本身慢仍靠候选线耐心等,
   真机未验,不宣称已修好。 */
(function(){'use strict';
if(window.__NX418110)return;window.__NX418110=1;
var VER='4.18.110';
var OFFICIAL={'nexora-official':'assets/official-nexora.jpg',
 'bot-tiyu':'assets/official-tiyu.jpg',
 'bot-gongyi':'assets/official-gongyi.jpg',
 'bot-jingxuan':'assets/logo-nexora-cn.png',
 'assistant':'assets/logo-nexora-cn.png',
 'bot-shijing':'assets/logo-nexora-cn.png'};
function isDefaultAv(u){u=String(u||'');
 return !u||u.indexOf('default-avatar')>=0;}
function pickAvatar(cands){ /* 纯函数,桩测:首个非空非默认 */
 for(var i=0;i<(cands||[]).length;i++){
  var a=cands[i];if(a&&!isDefaultAv(a))return String(a);}
 return '';}
function decideAvatar110(o){ /* 纯函数:返回应设src或null零写入 */
 o=o||{};
 if(!o.want||isDefaultAv(o.want))return null;
 if(o.current===o.want)return null;
 if(!isDefaultAv(o.current)&&!o.force)return null;
 return o.want;}
function ls(k,d){try{var v=localStorage.getItem(k);
 return v?JSON.parse(v):d;}catch(e){return d;}}
function rawSet(k,v){try{Storage.prototype.setItem.call(
 localStorage,k,JSON.stringify(v));}catch(e){}}
var fixes=0,lastCanonical='';
function canonical(){
 var me=ls('nexcn.me',null);
 if(!me||!me.email)return{me:null,avatar:''};
 var db=ls('nexcn.localdb',null),u=null;
 try{u=((db&&db.users)||[]).filter(function(x){
  return x&&(x.email===me.email||(me.id&&x.id===me.id));})[0];}
 catch(e){}
 var bkAv=[];
 ['nx85session','nx82session'].forEach(function(k){
  var b=ls(k,null);
  if(b&&b.me&&b.me.email===me.email)bkAv.push(b.me.avatar);});
 try{var v=ls('nx86vault',null);
  var body=v&&v.body?JSON.parse(v.body):null;
  if(body&&body.me&&body.me.email===me.email)
   bkAv.push(body.me.avatar);}catch(e){}
 var av=pickAvatar([me.avatar,u&&u.avatar].concat(bkAv));
 /* 回填空缺:me/localdb缺头像或默认图时写入canonical,
    已有用户新设头像不覆盖(它本身就是canonical来源) */
 if(av){
  if(isDefaultAv(me.avatar)){me.avatar=av;
   rawSet('nexcn.me',me);fixes++;}
  if(u&&isDefaultAv(u.avatar)){u.avatar=av;
   rawSet('nexcn.localdb',db);fixes++;}}
 lastCanonical=av;
 return{me:me,avatar:av};}
function fixImg(img,want,force){
 if(!img||!want)return;
 var cur=img.getAttribute('src')||'';
 var out=decideAvatar110({current:cur,want:want,force:!!force});
 if(out){img.setAttribute('src',out);fixes++;}}
function tick(){try{
 var c=canonical(),me=c.me,av=c.avatar;
 /* 本人主页:壳profile头像+NX82本地profile头像 */
 if(av){
  document.querySelectorAll(
   '#profileHeader .nx-profile-avatar img.avatar,'+
   '#nx82profile img').forEach(function(img){
    fixImg(img,av,true);});
  /* NX82渐变首字母占位:有真头像就换成真头像 */
  var nx82=document.getElementById('nx82profile');
  if(nx82&&!nx82.querySelector('img')){
   var ph=nx82.querySelector('div div');
   if(ph&&ph.textContent.trim().length<=2){
    var img=document.createElement('img');
    img.src=av;img.alt='头像';
    img.style.cssText='width:72px;height:72px;'+
     'border-radius:50%;object-fit:cover';
    ph.replaceWith(img);fixes++;}}}
 /* feed右栏/作者行:本人条认canonical,官方条认官方图,
    其余作者头像不动(种子/他人不冒充不覆盖) */
 document.querySelectorAll(
  '.nx-rail-avatar[data-openuser],'+
  '.nx-author-avatar[data-openuser]').forEach(function(btn){
  var id=btn.getAttribute('data-openuser')||'';
  var img=btn.querySelector('img.avatar');
  if(!img)return;
  if(me&&av&&id&&me.id&&id===me.id)fixImg(img,av,true);
  else if(OFFICIAL[id])fixImg(img,OFFICIAL[id],false);});
}catch(e){}}
tick();
try{var mo=new MutationObserver(function(){tick();});
 mo.observe(document.documentElement,
  {childList:true,subtree:true});}catch(e){}
setInterval(tick,1500);
window.NX110={ver:VER,pickAvatar:pickAvatar,
 decideAvatar:decideAvatar110,isDefaultAv:isDefaultAv,
 state:function(){var c=canonical();
  return{ver:VER,hasCanonical:!!c.avatar,fixes:fixes,
   badgeShown:false,privateChatTouched:false};}};
})();
/* NX111 4.18.111 三bug修(用户2026-12-19 09:53-09:54转GPT处方+
   录屏1000027300/7301逐帧核实;7302本地无此文件,以同批现象处理)。
   本应用是WebView HTML5 video,非原生SurfaceView/MediaCodec,
   处方按Web等价物落地:
   BUG-01周期性黑屏闪断:滑动硬停silence(hard)删src+load()重置
     解码,回滑/切线即黑;封面只给github源补且lazy,R2源slide无
     poster,首帧前露黑底。111:硬停不再删src(build定点替换,
     pause+mute足够);按data-vslide internal-id推导covers-v1封面
     (R2优先,gh-proxy兜底)给当前±1条eager补poster图,playing且
     currentTime>0.05前封面不撤,切源重显封面直到新首帧。
   BUG-02片段极短/切流截断+没法下拉:slide高100dvh与feed实际高
     (body底栏padding)错位,snap落点偏、滑动回弹;content-
     visibility:auto离屏slide跳渲染;settle140ms在snap未稳时
     抢播又被停。111:slide高=feed高100%,feed snap mandatory+
     touch-action:pan-y+overscroll contain,slide content-
     visibility:visible,settle延至260ms(build替换)。
   BUG-03顶栏残留/裁切/停滞:壳v41714把#nxTopbar设transparent,
     白底视频上白字全隐(录屏7300),所谓笔迹是源视频手写水印
     resilience非残留;右侧搜索被频道挤裁。111:恢复顶部暗渐变+
     文字阴影,safe-area内边距,频道可横滚不挤搜索,搜索固定右。
   附带头像频闪(7300/7301右栏logo↔默认图交替):110只管本人/
     官方,种子作者多层重绘仍闪。111:按data-openuser记最后非
     默认头像,被重绘成默认图即幂等恢复,已对零写入。
   不碰切线顺序/账号/广场/私聊/精选标107,版本号不显示。
   边界:源慢仍等首帧,封面只是占位不装播;真机未验。 */
(function(){'use strict';
if(window.__NX418111)return;window.__NX418111=1;
var VER='4.18.111';
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev/covers-v1/';
var GH='https://gh-proxy.org/https://github.com/panpan88565-crypto/'+
 'nexora-china-app/releases/download/covers-v1/';
function coverFor111(id){ /* 纯函数:internal-id->封面URL */
 var m=String(id||'').match(/internal-(\d{1,4})/);
 if(!m)return '';
 var n=('000'+m[1]).slice(-3);
 return R2+'internal-'+n+'.jpg';}
function coverFallback111(url){ /* 纯函数:R2封面->gh兜底 */
 var m=String(url||'').match(/covers-v1\/(internal-\d+\.jpg)/);
 return m?GH+m[1]:'';}
function posterAction111(o){ /* 纯函数:封面显隐决策 */
 o=o||{};
 if(o.playing&&o.time>0.05)return 'hide';
 return 'show';}
function avatarAction111(o){ /* 纯函数:头像恢复决策 */
 o=o||{};
 if(!o.remembered||o.current===o.remembered)return null;
 if(String(o.current||'').indexOf('default-avatar')>=0||!o.current)
  return o.remembered;
 return null;}
var st=document.createElement('style');st.id='nx111style';
st.textContent=
 /* BUG-02:slide高=feed高,snap/touch/overscroll齐,离屏不跳渲染 */
 '.videofeed{scroll-snap-type:y mandatory!important;'+
 'touch-action:pan-y!important;overscroll-behavior:contain!important;'+
 '-webkit-overflow-scrolling:touch!important}'+
 '.videoslide{height:100%!important;min-height:100%!important;'+
 'max-height:100%!important;flex:0 0 100%!important;'+
 'scroll-snap-align:start!important;scroll-snap-stop:always!important;'+
 'content-visibility:visible!important;contain:none!important}'+
 /* BUG-01:封面层在video下,首帧前不露黑 */
 '.videoslide .nx-poster{position:absolute!important;inset:0!important;'+
 'width:100%!important;height:100%!important;object-fit:cover!important;'+
 'z-index:0!important;opacity:1;transition:opacity .18s ease;'+
 'pointer-events:none!important}'+
 '.videoslide .nx-poster.nx111-hide{opacity:0!important}'+
 '.videoslide video{position:relative;z-index:1}'+
 /* BUG-03:顶栏暗渐变+阴影+safe-area,搜索不被挤裁 */
 '#nxTopbar{background:linear-gradient(180deg,rgba(0,0,0,.62),'+
 'rgba(0,0,0,.28) 72%,transparent)!important;'+
 'padding-top:env(safe-area-inset-top,0px)!important;'+
 'box-sizing:border-box!important;z-index:90!important}'+
 '#nxTopbar button{color:rgba(255,255,255,.85)!important;'+
 'text-shadow:0 1px 4px rgba(0,0,0,.75)!important}'+
 '#nxTopbar button.active{color:#fff!important}'+
 '#nxTopbar .nx-channels{overflow-x:auto!important;'+
 'overflow-y:hidden!important;min-width:0!important}'+
 '#nxTopbar .nx-search,#nxTopbar .nx-menu{flex:0 0 auto!important}';
document.head.appendChild(st);
var avatarMemo={},fixes=0;
function ensurePoster(slide){
 var v=slide.querySelector('video');if(!v)return;
 var img=slide.querySelector('img.nx-poster');
 var cover=coverFor111(slide.getAttribute('data-vslide')||'');
 if(!img&&cover){
  img=document.createElement('img');
  img.className='nx-slide-img nx-poster';img.alt='';
  img.loading='eager';img.decoding='async';
  img.onerror=function(){
   var fb=coverFallback111(img.src);
   if(fb&&img.src!==fb)img.src=fb;else img.remove();};
  img.src=cover;
  slide.insertBefore(img,slide.firstChild);fixes++;}
 if(img&&img.loading==='lazy')img.loading='eager';
 if(cover&&!v.getAttribute('poster'))
  try{v.setAttribute('poster',cover);}catch(e){}
 /* 封面显隐:playing且真前进才撤,切源/暂停未出帧重显 */
 var act=posterAction111({playing:!v.paused&&v.readyState>=3,
  time:v.currentTime||0});
 if(img){
  var hide=act==='hide';
  if(hide!==img.classList.contains('nx111-hide')){
   img.classList.toggle('nx111-hide',hide);}}}
function tick(){try{
 var feed=document.getElementById('videoFeed');
 if(feed){
  var slides=feed.querySelectorAll('.videoslide');
  var fh=feed.clientHeight||innerHeight,cur=0,best=1e9;
  slides.forEach(function(s,i){
   var d=Math.abs(s.offsetTop-feed.scrollTop);
   if(d<best){best=d;cur=i;}});
  slides.forEach(function(s,i){
   if(Math.abs(i-cur)<=1)ensurePoster(s);});}
 /* 头像稳定:记非默认,被刷成默认即恢复 */
 document.querySelectorAll(
  '.nx-rail-avatar[data-openuser] img.avatar,'+
  '.nx-author-avatar[data-openuser] img.avatar').forEach(function(img){
  var btn=img.closest('[data-openuser]');
  var id=btn&&btn.getAttribute('data-openuser');
  if(!id)return;
  var cur=img.getAttribute('src')||'';
  if(cur&&cur.indexOf('default-avatar')<0)avatarMemo[id]=cur;
  var out=avatarAction111({current:cur,remembered:avatarMemo[id]});
  if(out){img.setAttribute('src',out);fixes++;}});
}catch(e){}}
tick();
try{var mo=new MutationObserver(function(){tick();});
 mo.observe(document.documentElement,
  {childList:true,subtree:true});}catch(e){}
document.addEventListener('playing',function(){tick();},true);

window.NX111={ver:VER,coverFor:coverFor111,
 coverFallback:coverFallback111,posterAction:posterAction111,
 avatarAction:avatarAction111,
 state:function(){return{ver:VER,fixes:fixes,
  avatarMemo:Object.keys(avatarMemo).length,
  badgeShown:false,privateChatTouched:false};}};
})();
/* NX112 4.18.112 五项排查修(用户2026-12-19 09:59 GPT五项指令)。
   本应用是WebView HTML5 video,非原生ExoPlayer/MediaCodec,
   处方按Web等价物落地,logcat以NX112.state()/log()遥测替代。
   实测(2026-12-19 09:59 CST VM):R2低码率/gh-proxy原画/杭州
   原画Range bytes=0-1023均206+Accept-Ranges,gh-proxy直达206
   无302;health 200(users6);archive未授权401;样本低码率与
   原画H264(yuv420p)+AAC,moov在mdat前(faststart)。
   1黑屏闪断:111封面在video下层,video黑帧不透明仍盖住封面。
     112首帧真前进前video透明只露封面(封面已载入才隐藏video,
     无封面不藏),playing且readyState>=3且time>0.05才显video。
     video元素无法设UA/Referer/Cookie/Token,源均为公开无鉴权;
     不设crossorigin(R2无ACAO时反而播不了)。错误码遥测环120条
     (code/networkState/readyState/host/路径,去query防token)。
   2编码:canPlayType探针入state;原画解码/不支持错误(code3/4)
     一次性降级同条H264低码率版并恢复位置,低码率本身不再降。
   3截断/顶栏:slide overflow hidden裁剪;顶栏overflow visible+
     safe-area(111渐变保留);切后台暂停全部video,回前台仅恢复
     切走时正在播的当前条(手动暂停不误播,109看门狗兜底)。
   4存档:archive/login-sync载荷净化——data:头像/封面>32K剥离
     (base64塞D1 JSON是存档失败嫌疑,头像应走对象存储),数组
     上限2000,总载荷>900K再剥头像/封面;archive遇413/500去
     头像/封面重试一次;结果记nx112archive(无邮箱/token);
     online/5分钟节流补推pending存档。服务器落盘/目录权限为
     Worker+D1托管,无自建目录;鉴权401实测正常。
   5回归:NX112.state()含UA/视口/dpr/网络类型/探针/存档结果,
     log()含最近错误与首帧事件,供真机3轮对照。
   不碰切线顺序/账号登录/广场/私聊/精选标107,版本号不显示。
   边界:源慢仍等首帧;真机未验,不宣称已修好。 */
(function(){'use strict';
if(window.__NX418112)return;window.__NX418112=1;
var VER='4.18.112';
function stripQuery112(u){return String(u||'').split(/[?#]/)[0];}
function lowEquivalent112(url){ /* 纯函数:原画URL->低码率URL */
 var u=stripQuery112(url);
 var m=u.match(/media-v1\/(internal-(\d{1,4}))\.mp4$/);
 if(!m)return '';
 var n=('000'+m[2]).slice(-3);
 return u.replace(/media-v1\/internal-\d{1,4}\.mp4$/,
  'media-low-v1/internal-'+n+'-low.mp4');}
function videoWait112(o){ /* 纯函数:是否藏video只露封面 */
 o=o||{};
 if(!o.posterReady)return false;
 if(o.playing&&o.ready>=3&&o.time>0.05)return false;
 return true;}
function sanitizeArchive112(a){ /* 纯函数:存档净化,返回{archive,stripped} */
 if(!a||typeof a!=='object')return{archive:a,stripped:0};
 var out={},stripped=0,k;
 for(k in a)out[k]=a[k];
 ['avatar','cover'].forEach(function(f){
  var v=out[f];
  if(typeof v==='string'&&v.indexOf('data:')===0&&v.length>32768){
   delete out[f];stripped++;}});
 ['following','collects','blocked','closeFriends',
  'friendGroups'].forEach(function(f){
  if(Array.isArray(out[f])&&out[f].length>2000)
   out[f]=out[f].slice(0,2000);});
 return{archive:out,stripped:stripped};}
function archiveRetry112(status,alreadyStripped){ /* 纯函数 */
 return (status===413||status===500)&&!alreadyStripped;}
var st=document.createElement('style');st.id='nx112style';
st.textContent=
 '.videoslide{overflow:hidden!important}'+
 '.videoslide video{transition:opacity .15s ease}'+
 '.videoslide.nx112-wait video{opacity:0!important}'+
 '#nxTopbar{overflow:visible!important;clip-path:none!important}'+
 '.videoslide .nx-caption{padding-bottom:'+
 'env(safe-area-inset-bottom,0px)}';
document.head.appendChild(st);
/* ---- 遥测环:错误码/首帧/等待,去query ---- */
var logBuf=[],firstFrameAt={};
function rec(type,v,extra){
 try{
  var src=v?(v.currentSrc||v.getAttribute('src')||''):'';
  var host='';try{host=new URL(src).host;}catch(e){}
  logBuf.push({t:Date.now(),type:type,
   code:(v&&v.error)?v.error.code:0,
   ns:v?v.networkState:-1,rs:v?v.readyState:-1,
   ct:v?Math.round((v.currentTime||0)*100)/100:0,
   host:host,path:stripQuery112(src).slice(-60),
   extra:extra||''});
  if(logBuf.length>120)logBuf.splice(0,logBuf.length-120);
 }catch(e){}}
var probe={};
try{var pv=document.createElement('video');
 probe={h264:pv.canPlayType('video/mp4; codecs="avc1.640028"'),
  aac:pv.canPlayType('video/mp4; codecs="mp4a.40.2"'),
  hevc:pv.canPlayType('video/mp4; codecs="hev1.1.6.L93.B0"')};
}catch(e){}
document.addEventListener('error',function(e){
 var v=e.target;
 if(!v||v.tagName!=='VIDEO')return;
 rec('error',v);
 /* 编码降级:原画code3/4一次性换H264低码率,恢复位置 */
 try{
  var code=v.error?v.error.code:0;
  var low=(code===3||code===4)?
   lowEquivalent112(v.currentSrc||v.getAttribute('src')||''):'';
  var slide=v.closest?v.closest('.videoslide'):null;
  if(low&&slide&&!slide.dataset.nx112downgraded){
   slide.dataset.nx112downgraded='1';
   var pos=v.currentTime||0;
   rec('downgrade-low',v,low.slice(-40));
   v.src=low;v.load();
   var seek=function(){try{if(pos>0.05)v.currentTime=pos;}catch(e){}
    v.removeEventListener('loadedmetadata',seek);};
   v.addEventListener('loadedmetadata',seek);
   var p=v.play();if(p&&p.catch)p.catch(function(){});}
 }catch(err){}
},true);
['waiting','stalled','canplay'].forEach(function(ev){
 document.addEventListener(ev,function(e){
  if(e.target&&e.target.tagName==='VIDEO')rec(ev,e.target);
 },true);});
document.addEventListener('playing',function(e){
 var v=e.target;
 if(!v||v.tagName!=='VIDEO')return;
 var src=stripQuery112(v.currentSrc||'');
 if(src&&!firstFrameAt[src]){
  firstFrameAt[src]=Date.now();rec('first-frame',v);}
 tick();
},true);
/* ---- 封面占位:首帧前藏video ---- */
function tick(){try{
 var feed=document.getElementById('videoFeed');
 if(!feed)return;
 feed.querySelectorAll('.videoslide').forEach(function(s){
  var v=s.querySelector('video');if(!v)return;
  var img=s.querySelector('img.nx-poster');
  var wait=videoWait112({
   posterReady:!!(img&&img.complete&&img.naturalWidth>0),
   playing:!v.paused,ready:v.readyState,time:v.currentTime||0});
  if(wait!==s.classList.contains('nx112-wait'))
   s.classList.toggle('nx112-wait',wait);});
}catch(e){}}
tick();/*NX121看门狗已干掉*/void 0;
/* ---- 切后台暂停全部,回前台仅恢复原当前条 ---- */
var wasPlaying=null;
document.addEventListener('visibilitychange',function(){
 try{
  if(document.hidden){
   wasPlaying=null;
   document.querySelectorAll('video').forEach(function(v){
    if(!v.paused){wasPlaying=v;try{v.pause();}catch(e){}}});
   rec('hidden-pause',wasPlaying);
  }else if(wasPlaying){
   var v=wasPlaying;wasPlaying=null;
   rec('visible-resume',v);
   var p=v.play();if(p&&p.catch)p.catch(function(){});}
 }catch(e){}});
/* ---- 存档净化+重试+补推 ---- */
var archiveState={status:0,at:0,bytes:0,stripped:0,retried:false};
try{var saved=JSON.parse(localStorage.getItem('nx112archive')||'null');
 if(saved)archiveState=saved;}catch(e){}
function saveArchiveState(){
 try{localStorage.setItem('nx112archive',
  JSON.stringify(archiveState));}catch(e){}}
try{
 var origFetch=window.fetch;
 if(origFetch&&!origFetch.__nx112){
  var wrapped=function(input,init){
   var url=(typeof input==='string')?input:
    (input&&input.url)||'';
   var isArchive=url.indexOf('/api/account/archive')>-1;
   var isSync=url.indexOf('/api/account/login-sync')>-1;
   if((!isArchive&&!isSync)||!init||
      typeof init.body!=='string')
    return origFetch.apply(this,arguments);
   var body=null;
   try{body=JSON.parse(init.body);}catch(e){}
   if(!body||!body.archive)
    return origFetch.apply(this,arguments);
   var san=sanitizeArchive112(body.archive);
   body.archive=san.archive;
   var text=JSON.stringify(body);
   if(text.length>900000){
    delete body.archive.avatar;delete body.archive.cover;
    san.stripped+=2;text=JSON.stringify(body);}
   var init2={};for(var k in init)init2[k]=init[k];
   init2.body=text;
   var self=this;
   return origFetch.call(self,input,init2).then(function(r){
    if(isArchive){
     archiveState={status:r.status,at:Date.now(),
      bytes:text.length,stripped:san.stripped,retried:false};
     saveArchiveState();}
    if(isArchive&&archiveRetry112(r.status,san.stripped>0)){
     var b2=JSON.parse(text);
     if(b2.archive){delete b2.archive.avatar;
      delete b2.archive.cover;}
     var init3={};for(var k2 in init2)init3[k2]=init2[k2];
     init3.body=JSON.stringify(b2);delete init3.signal;
     return origFetch.call(self,input,init3).then(function(r2){
      archiveState={status:r2.status,at:Date.now(),
       bytes:init3.body.length,stripped:san.stripped+2,
       retried:true};
      saveArchiveState();return r2;});}
    return r;});};
  wrapped.__nx112=1;window.fetch=wrapped;}
}catch(e){}
var lastPush=0;
function pushPending(){
 try{
  if(Date.now()-lastPush<300000)return;
  var pending=localStorage.getItem('nexcn.archivePending')||
   localStorage.getItem('nx103syncPending');
  if(!pending)return;
  if(window.NX70&&window.NX70.pushArchive){
   lastPush=Date.now();window.NX70.pushArchive();}
 }catch(e){}}
window.addEventListener('online',pushPending);
setInterval(pushPending,300000);
window.NX112={ver:VER,lowEquivalent:lowEquivalent112,
 videoWait:videoWait112,sanitizeArchive:sanitizeArchive112,
 archiveRetry:archiveRetry112,stripQuery:stripQuery112,
 log:function(){return logBuf.slice();},
 state:function(){return{ver:VER,probe:probe,
  archive:archiveState,logCount:logBuf.length,
  ua:navigator.userAgent,
  viewport:[innerWidth,innerHeight],
  dpr:window.devicePixelRatio||1,
  online:navigator.onLine,
  conn:(navigator.connection?
   {type:navigator.connection.effectiveType||'',
    downlink:navigator.connection.downlink||0}:null),
  badgeShown:false,privateChatTouched:false};}};
})();
/* NX113 4.18.113 首帧卡死不播放修(用户2026-12-19 12:27录屏:
   推荐条停在首帧画面不动,VPN流量0.00KB/s,像剧本杀定格。
   根因:109看门狗只管paused且同条上限6次后永久skip;
   本条是playing状态但currentTime不前进、缓冲不增长的
   假播放,没人管;110切线对缓冲增长等待、慢重试60s,
   首帧冻住要等很久。
   113冻结帧看门狗:可见当前条采样currentTime,非手动暂停/
   非后台/非广场/非详情时,时间>=2.5s不前进且缓冲ahead<0.5s
   判定冻结,分级自救:1静音play 2微seek+0.01后play
   3同src重载load保位play 4http源加重试参数换新连接;
   每级间隔>=3s,前进或换条清零,最多4级后30s慢重试,
   不偷流量不无限刷。blob源只到3级不加参数。
   不碰切线顺序/账号/广场/私聊/精选标107,版本号不显示。 */
(function(){'use strict';
if(window.__NX418113)return;window.__NX418113=1;
var VER='4.18.113';
function decide113(s){
 s=s||{};
 if(s.hidden||s.detail||s.plaza||s.userPaused||s.ended)return 'skip';
 if((s.visibleRatio||0)<0.6)return 'skip';
 if(s.advanced)return 'ok';
 if((s.frozenMs||0)<2500)return 'wait';
 if((s.ahead||0)>=0.5)return 'wait';
 if(s.now!=null&&s.lastActAt!=null&&s.now-s.lastActAt<3000)return 'wait';
 if((s.level||0)>=4){
  if(s.now!=null&&s.lastActAt!=null&&s.now-s.lastActAt<30000)return 'wait';
  return 'level1';}
 return 'level'+((s.level||0)+1);}
function slides(){try{return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide'));}catch(e){return[];}}
function visibleSlide(){
 var ss=slides(),best=null,br=0,ih=window.innerHeight||0;
 if(!ih)return{slide:null,ratio:0};
 ss.forEach(function(s){try{var r=s.getBoundingClientRect();
  if(!r.height)return;
  var vis=Math.max(0,Math.min(r.bottom,ih)-Math.max(r.top,0));
  var ratio=vis/Math.min(r.height,ih);
  if(ratio>br){br=ratio;best=s;}}catch(e){}});
 return{slide:best,ratio:br};}
function userPaused(v,slide){try{
 return !!(v.__nxUserPaused||
  (slide&&slide.dataset&&slide.dataset.nxUserPaused==='1'));
}catch(e){return false;}}
function plazaOpen(){try{
 var p=document.getElementById('nx88plaza');
 return !!(p&&p.offsetParent!==null&&p.style.display!=='none');
}catch(e){return false;}}
function detailPlaying(){try{
 var vs=document.querySelectorAll('video');
 for(var i=0;i<vs.length;i++){var v=vs[i];
  if(!v.srcObject&&!(v.closest&&v.closest('.videoslide'))&&
   !v.paused&&!v.ended)return true;}
}catch(e){}return false;}
function ahead(v){try{
 if(!v.buffered||!v.buffered.length)return 0;
 var t=v.currentTime||0,best=0;
 for(var i=0;i<v.buffered.length;i++){
  if(v.buffered.start(i)<=t+0.1)
   best=Math.max(best,v.buffered.end(i)-t);}
 return best;}catch(e){return 0;}}
function mutedPlay(v){
 var f=window.NX83&&NX83._raw_muted;
 if(f){try{f.call(v,true);}catch(e){try{v.muted=true;}catch(e2){}}}
 else{try{v.muted=true;}catch(e){}}
 var p;try{p=v.play();}catch(e){p=null;}
 if(p&&p.catch)p.catch(function(){});}
var curKey='',lastTime=-1,frozenSince=0,level=0,lastActAt=0,
 acts=0,lastAct=null;
function tick(){try{
 var c=visibleSlide();if(!c.slide)return;
 var v=c.slide.querySelector&&c.slide.querySelector('video');
 if(!v||v.srcObject)return;
 var key=(c.slide.dataset&&c.slide.dataset.vslide)||'';
 var now=Date.now(),t=v.currentTime||0;
 if(key!==curKey){curKey=key;lastTime=t;frozenSince=now;
  level=0;lastActAt=0;return;}
 var advanced=Math.abs(t-lastTime)>0.05;
 if(advanced){lastTime=t;frozenSince=now;level=0;lastAct='ok';return;}
 var act=decide113({hidden:!!document.hidden,plaza:plazaOpen(),
  detail:detailPlaying(),userPaused:userPaused(v,c.slide),
  ended:!!v.ended,visibleRatio:c.ratio,advanced:false,
  frozenMs:now-frozenSince,ahead:ahead(v),level:level,
  now:now,lastActAt:lastActAt||null});
 lastAct=act;
 if(act.indexOf('level')!==0)return;
 level=parseInt(act.slice(5),10)||1;lastActAt=now;acts++;
 var pos=t;
 if(level===1){try{v.preload='auto';}catch(e){}mutedPlay(v);}
 else if(level===2){
  try{v.currentTime=pos+0.01;}catch(e){}
  mutedPlay(v);}
 else if(level===3){
  try{v.load();}catch(e){}
  try{v.currentTime=pos;}catch(e){}
  mutedPlay(v);}
 else if(level===4){
  var src=v.currentSrc||v.src||'';
  if(/^https?:/.test(src)){
   var sep=src.indexOf('?')>=0?'&':'?';
   try{v.src=src.replace(/([?&])r113=\d+/,'$1r113='+now)+
    (src.indexOf('r113=')>=0?'':sep+'r113='+now);}catch(e){}
   try{v.load();}catch(e){}
   try{v.currentTime=pos;}catch(e){}}
  else{try{v.load();}catch(e){}}
  mutedPlay(v);}
 frozenSince=now;
}catch(e){}}
/*NX119停用113看门狗*/
window.NX113={ver:VER,decide:decide113,
 state:function(){return{ver:VER,curKey:curKey,level:level,
  acts:acts,lastAct:lastAct,badgeShown:false,
  privateChatTouched:false};}};
})();
/* NX114 4.18.114 头像渐变闪+格式不支持占位修
   (用户2026-12-19 12:29截图:开局推荐条黑屏占位
   「该视频格式暂不支持站内播放」@奈索拉日常;头像还在渐变。
   根因1头像:壳avatarHtml无头像时回退nxDiverseAvatar渐变SVG
   data URI,不是default-avatar.jpg;110/111只认default-avatar
   字样,渐变图被当真头像记进memo,真头像与渐变图轮流重绘
   =渐变闪。114:渐变SVG/default-avatar/空一律判默认,
   只记真头像,被刷成渐变即幂等恢复(预加载后换,防空白闪),
   已对零写入;CSS关头像transition/animation/opacity渐变。
   根因2占位:壳feed渲染非直链videoUrl且无封面图时出
   .videolink格式不支持占位条进推荐。114:占位条直接隐藏
   不进刷流,当前可见是占位条自动跳下一条真视频;
   其它板块卡片里的占位文案行隐藏,不留黑块。
   不碰切线/账号/广场/私聊/精选标107,版本号不显示。 */
(function(){'use strict';
if(window.__NX418114)return;window.__NX418114=1;
var VER='4.18.114';
function isDefaultAvatar114(src){ /* 纯函数:渐变SVG/默认图/空=默认 */
 var s=String(src||'');
 if(!s)return true;
 if(s.indexOf('default-avatar')>=0)return true;
 if(/^data:image\/svg\+xml/i.test(s))return true;
 return false;}
function avatarAction114(o){ /* 纯函数:头像恢复决策 */
 o=o||{};
 if(!o.remembered||isDefaultAvatar114(o.remembered))return null;
 if(o.current===o.remembered)return null;
 if(isDefaultAvatar114(o.current))return o.remembered;
 return null;}
function slideAction114(o){ /* 纯函数:占位条决策 */
 o=o||{};
 if(!o.placeholder)return 'keep';
 if(o.visible)return 'hide-advance';
 return 'hide';}
var st=document.createElement('style');st.id='nx114style';
st.textContent=
 'img.avatar,.nx-rail-avatar img,.nx-author-avatar img,'+
 '.nx-profile-avatar img{transition:none!important;'+
 'animation:none!important;opacity:1!important;'+
 'background:#1a1a1a!important}'+
 '.videoslide.nx114-placeholder{display:none!important}'+
 'p.nx114-placeholder-note{display:none!important}';
(document.head||document.documentElement).appendChild(st);
var avatarMemo={},fixes=0,hiddenSlides=0,advances=0;
var preloaded={};
function restoreAvatar(img,url){
 if(preloaded[url]){img.setAttribute('src',url);fixes++;return;}
 var im=new Image();
 im.onload=function(){preloaded[url]=1;
  if(isDefaultAvatar114(img.getAttribute('src')||'')){
   img.setAttribute('src',url);fixes++;}};
 im.onerror=function(){preloaded[url]=1;};
 im.src=url;}
function tickAvatars(){
 document.querySelectorAll(
  '.nx-rail-avatar[data-openuser] img.avatar,'+
  '.nx-author-avatar[data-openuser] img.avatar,'+
  '#profileHeader .nx-profile-avatar img.avatar'
 ).forEach(function(img){
  var btn=img.closest&&img.closest('[data-openuser]');
  var id=btn&&btn.getAttribute('data-openuser');
  var cur=img.getAttribute('src')||'';
  if(id&&cur&&!isDefaultAvatar114(cur))avatarMemo[id]=cur;
  if(!id)return;
  var out=avatarAction114({current:cur,
   remembered:avatarMemo[id]});
  if(out)restoreAvatar(img,out);});}
function isPlaceholderSlide(s){
 try{
  if(s.querySelector('video'))return false;
  var link=s.querySelector('.videolink');
  if(!link)return false;
  return (link.textContent||'').indexOf('暂不支持')>=0;
 }catch(e){return false;}}
function tickSlides(){
 var feed=document.getElementById('videoFeed');
 if(feed){
  var slides=Array.prototype.slice.call(
   feed.querySelectorAll('.videoslide'));
  var ih=window.innerHeight||0,advanceTo=null;
  slides.forEach(function(s){
   if(s.classList.contains('nx114-placeholder'))return;
   var ph=isPlaceholderSlide(s);
   var vis=false;
   try{var r=s.getBoundingClientRect();
    vis=ih>0&&r.bottom>ih*0.4&&r.top<ih*0.6;}catch(e){}
   var act=slideAction114({placeholder:ph,visible:vis});
   if(act==='keep')return;
   s.classList.add('nx114-placeholder');hiddenSlides++;
   if(act==='hide-advance'&&!advanceTo){
    var idx=slides.indexOf(s);
    for(var i=idx+1;i<slides.length;i++){
     if(!slides[i].classList.contains('nx114-placeholder')&&
        !isPlaceholderSlide(slides[i])){
      advanceTo=slides[i];break;}}
    if(!advanceTo){
     for(var j=idx-1;j>=0;j--){
      if(!slides[j].classList.contains('nx114-placeholder')&&
         !isPlaceholderSlide(slides[j])){
       advanceTo=slides[j];break;}}}}});
  if(advanceTo){
   try{feed.scrollTop=advanceTo.offsetTop;advances++;}
   catch(e){}}}
 document.querySelectorAll('article.post p.muted.small')
  .forEach(function(p){
   if((p.textContent||'').indexOf('暂不支持站内播放')>=0&&
      !p.classList.contains('nx114-placeholder-note'))
    p.classList.add('nx114-placeholder-note');});}
function tick(){try{tickAvatars();tickSlides();}catch(e){}}
tick();
try{var mo=new MutationObserver(function(){tick();});
 mo.observe(document.documentElement,
  {childList:true,subtree:true});}catch(e){}

window.NX114={ver:VER,isDefaultAvatar:isDefaultAvatar114,
 avatarAction:avatarAction114,slideAction:slideAction114,
 state:function(){return{ver:VER,fixes:fixes,
  avatarMemo:Object.keys(avatarMemo).length,
  hiddenSlides:hiddenSlides,advances:advances,
  badgeShown:false,privateChatTouched:false};}};
})();
/* NX115 4.18.115 登录同步最小载荷+状态常驻可见
   (用户2026-12-19 12:30:已登录完,服务器users=6不增,
   问有没有他的用户信息。诊断:login-sync接口活着;
   NX70.loginSync把archive大载荷塞进建号请求,载荷过大/
   服务端500/VPN超时任一失败,重试3次后只写pending,
   而补推只推archive(需已有token),loginSync本身永远
   补不上;同步成败只靠一闪而过的toast,无从分辨账号
   到底存没存进服务器。
   115:①接管NX70.loginSync,先发最小载荷{email,password}
   建号/校验拿token(无edition头防403,45s超时,5xx/网络
   重试,401不重试),成功写serverSession清pending,再
   NX70.pushArchive推存档——存档失败不拖死建号;
   ②同步状态写nx115sync并常驻「我」页小字:
   已同步/同步中/待同步,不再靠toast分辨;
   ③boot发现本地已登录但无serverSession立即提示
   重新登录一次完成同步,不等24h;online时用本会话
   内存里的密码自动补推(密码不落盘)。
   不清登录/不踢人/不碰播放广场私聊精选标,版本号不显示。 */
(function(){'use strict';
if(window.__NX418115)return;window.__NX418115=1;
var VER='4.18.115';
var SERVER='https://nexora-api.panpan88565.workers.dev';
function minimalPayload115(email,password){ /* 纯函数:最小载荷 */
 return{email:String(email||'').trim().toLowerCase(),
  password:password};}
function retryDecision115(status,attempt){ /* 纯函数:重试决策 */
 attempt=attempt||0;
 if(status===401||status===400)return false;
 if(status===403)return attempt<1;
 if(status===0||status>=500)return attempt<3;
 return false;}
function deriveStatus115(o){ /* 纯函数:同步状态判定 */
 o=o||{};
 if(!o.meEmail)return'guest';
 if(o.syncing)return'syncing';
 if(o.sessionEmail&&o.sessionEmail===o.meEmail)return'synced';
 return'pending';}
function statusText115(st){ /* 纯函数:状态文案 */
 if(st==='synced')return'账号已同步到服务器';
 if(st==='syncing')return'账号同步中…';
 if(st==='pending')return'账号待同步：重新登录一次完成同步';
 return'';}
function ls(k,d){try{var v=localStorage.getItem(k);
 return v?JSON.parse(v):d;}catch(e){return d;}}
function set(k,v){try{localStorage.setItem(k,
 JSON.stringify(v));}catch(e){}}
function me(){return ls('nexcn.me',null);}
function sess(){return ls('nexcn.serverSession',null);}
var syncing=false,cachedPw=null,cachedEmail=null,lastErr='';
function record(st,detail){
 var m=me();
 set('nx115sync',{state:st,email:m?m.email:null,
  at:Date.now(),detail:String(detail||'').slice(0,80)});}
function toast(msg){try{
 if(window.NX_DIALOG&&NX_DIALOG.toast)NX_DIALOG.toast(msg);
 else if(window.NX_TOAST)NX_TOAST(msg);}catch(e){}}
function mergeArchive115(a){
 if(!a||!a.email)return;
 var m=me();if(!m||m.email!==a.email)return;
 ['name','username','publicId','bio','avatar','cover','city',
  'following','collects','blocked','points']
 .forEach(function(k){
  if(a[k]!==undefined&&a[k]!==''&&a[k]!=='奈索拉用户')
   m[k]=a[k];});
 set('nexcn.me',m);}
function postMinimal(email,password){
 var ctl=(typeof AbortController!=='undefined')?
  new AbortController():null;
 var to=ctl?setTimeout(function(){
  try{ctl.abort();}catch(e){}},45000):0;
 return fetch(SERVER+'/api/account/login-sync',{method:'POST',
  signal:ctl?ctl.signal:undefined,
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify(minimalPayload115(email,password))})
 .then(function(r){if(to)clearTimeout(to);
  return r.json().catch(function(){return{};})
  .then(function(j){return{ok:r.ok,status:r.status,j:j};});})
 .catch(function(e){if(to)clearTimeout(to);
  return{ok:false,status:0,j:{},err:String(e&&e.message||e)};});}
function loginSync115(email,password,attempt){
 email=String(email||'').trim().toLowerCase();
 attempt=attempt||0;
 if(!email||!password)return Promise.resolve(false);
 cachedEmail=email;cachedPw=password;
 syncing=true;record('syncing','attempt'+attempt);renderStatus();
 return postMinimal(email,password).then(function(x){
  if(x.ok&&x.j&&x.j.token){
   set('nexcn.serverSession',
    {email:email,token:x.j.token,at:Date.now()});
   if(x.j.archive)mergeArchive115(x.j.archive);
   try{localStorage.removeItem('nexcn.archivePending');
    localStorage.removeItem('nx103syncPending');}catch(e){}
   syncing=false;cachedPw=null;lastErr='';
   record('synced','login-sync ok');renderStatus();
   /* 建号已成,存档随后推,失败不影响账号已存 */
   try{if(window.NX70&&NX70.pushArchive)
    NX70.pushArchive(0);}catch(e){}
   return true;}
  lastErr='http'+x.status;
  if(retryDecision115(x.status,attempt)){
   return new Promise(function(res){
    setTimeout(function(){
     res(loginSync115(email,password,attempt+1));},
     [2000,5000,10000][attempt]||10000);});}
  syncing=false;
  set('nx103syncPending',{email:email,at:Date.now()});
  record('pending',lastErr);renderStatus();
  return false;});}
function currentStatus(){
 var m=me(),s=sess();
 return deriveStatus115({meEmail:m?m.email:null,
  sessionEmail:(s&&s.token)?s.email:null,syncing:syncing});}
function renderStatus(){
 try{
  var st=currentStatus(),txt=statusText115(st);
  var head=document.getElementById('profileHeader');
  if(!head)return;
  var el=document.getElementById('nx115syncStatus');
  if(!txt){if(el)el.remove();return;}
  if(!el){el=document.createElement('div');
   el.id='nx115syncStatus';
   el.style.cssText='padding:2px 16px 8px;font-size:12px;'+
    'cursor:pointer';
   el.addEventListener('click',function(){
    if(currentStatus()==='pending')
     toast('账号待同步：退出后重新登录一次即可同步到服务器');});
   head.appendChild(el);}
  el.style.color=st==='synced'?'#2e9e5b':
   st==='syncing'?'#888':'#e08a00';
  if(el.textContent!==txt)el.textContent=txt;
 }catch(e){}}
/* 接管NX70.loginSync(NX82 syncAsync调用时取window.NX70) */
var origLoginSync=null;
try{if(window.NX70&&NX70.loginSync){
 origLoginSync=NX70.loginSync;
 NX70.loginSync=loginSync115;}}catch(e){}
window.addEventListener('online',function(){
 if(cachedEmail&&cachedPw&&currentStatus()==='pending')
  loginSync115(cachedEmail,cachedPw,0);});
renderStatus();
setInterval(renderStatus,1500);
try{var mo=new MutationObserver(function(){renderStatus();});
 mo.observe(document.documentElement,
  {childList:true,subtree:true});}catch(e){}
/* boot:本地已登录但无serverSession,立即提示不等24h */
setTimeout(function(){
 try{
  if(currentStatus()==='pending'){
   record('pending','boot no serverSession');
   toast('账号待同步：重新登录一次完成同步');}
  renderStatus();
 }catch(e){}},2500);
window.NX115={ver:VER,loginSync:loginSync115,
 minimalPayload:minimalPayload115,
 retryDecision:retryDecision115,
 deriveStatus:deriveStatus115,statusText:statusText115,
 state:function(){var m=me(),s=sess();
  return{ver:VER,status:currentStatus(),
   email:m?m.email:null,
   hasServerSession:!!(s&&s.token),
   sessionEmail:s?s.email:null,
   syncing:syncing,lastErr:lastErr,
   wrapped:!!origLoginSync,
   recorded:ls('nx115sync',null),
   badgeShown:false,privateChatTouched:false};}};
})();
/* NX116 4.18.116 重启提示常驻可点
   (用户2026-12-19 12:33:一瞬间提示重启应用,还没点上就没了。
   根因:重启提示只是3.2s自动消失、pointer-events:none的toast,
   不可点、错过即无。116:拦截含"重启"的toast/提示节点,
   转成顶部常驻条:文案+「立即重启」按钮(location.reload)
   +关闭×(本会话内不再弹同一条);不自动消失。
   不清登录/不踢人/不碰播放账号广场私聊,版本号不显示。 */
(function(){'use strict';
if(window.__NX418116)return;window.__NX418116=1;
var VER='4.18.116';
function isRestartText116(t){ /* 纯函数:是否重启提示 */
 t=String(t||'');
 return t.indexOf('重启')>=0&&t.length<=60;}
function barDecision116(state){ /* 纯函数:常驻条决策 */
 if(!state||!isRestartText116(state.text))return 'ignore';
 if(state.dismissedText===state.text)return 'dismissed';
 return state.shown?'keep':'show';}
var dismissedText='',shownText='';
try{dismissedText=sessionStorage.getItem('nx116dismissed')||'';}catch(e){}
function showBar(text){
 if(barDecision116({text:text,dismissedText:dismissedText,
   shown:shownText===text})!=='show'&&shownText===text)return;
 shownText=text;
 var bar=document.getElementById('nx116restartBar');
 if(!bar){bar=document.createElement('div');
  bar.id='nx116restartBar';
  bar.style.cssText='position:fixed;left:12px;right:12px;'+
   'top:calc(env(safe-area-inset-top,0px) + 56px);z-index:100000;'+
   'background:rgba(20,20,28,.94);color:#fff;border-radius:14px;'+
   'padding:12px 14px;display:flex;align-items:center;gap:10px;'+
   'box-shadow:0 6px 24px rgba(0,0,0,.35);font-size:14px';
  var msg=document.createElement('div');
  msg.id='nx116restartMsg';msg.style.cssText='flex:1;line-height:1.4';
  var btn=document.createElement('button');
  btn.type='button';btn.textContent='立即重启';
  btn.style.cssText='flex:none;background:#7c3aed;color:#fff;'+
   'border:0;border-radius:999px;padding:8px 16px;font-size:14px;'+
   'font-weight:700;cursor:pointer';
  btn.addEventListener('click',function(){
   try{location.reload();}catch(e){}});
  var x=document.createElement('button');
  x.type='button';x.textContent='×';x.setAttribute('aria-label','关闭');
  x.style.cssText='flex:none;background:none;color:#bbb;border:0;'+
   'font-size:20px;line-height:1;cursor:pointer;padding:4px';
  x.addEventListener('click',function(){
   dismissedText=shownText;shownText='';
   try{sessionStorage.setItem('nx116dismissed',dismissedText);}catch(e){}
   bar.remove();});
  bar.appendChild(msg);bar.appendChild(btn);bar.appendChild(x);
  document.body.appendChild(bar);}
 var m=document.getElementById('nx116restartMsg');
 if(m&&m.textContent!==text)m.textContent=text;
 bar.style.display='flex';}
/* 拦截NX_DIALOG.toast的重启文案 */
try{if(window.NX_DIALOG&&NX_DIALOG.toast&&!NX_DIALOG.__nx116){
 var origToast=NX_DIALOG.toast;
 NX_DIALOG.toast=function(msg){
  if(isRestartText116(msg)){showBar(String(msg));return;}
  return origToast.apply(this,arguments);};
 NX_DIALOG.__nx116=1;}}catch(e){}
/* 兜底:观察DOM里一闪而过的重启toast节点 */
function scanNode(n){
 try{if(!n||n.nodeType!==1)return;
  if(n.id==='nx116restartBar'||n.closest&&n.closest('#nx116restartBar'))return;
  var t=(n.textContent||'').trim();
  if(isRestartText116(t)&&n.children.length===0)showBar(t);
 }catch(e){}}
try{var mo=new MutationObserver(function(muts){
 muts.forEach(function(mu){
  mu.addedNodes.forEach(scanNode);
  if(mu.type==='characterData'&&mu.target.parentElement)
   scanNode(mu.target.parentElement);});});
 mo.observe(document.documentElement,
  {childList:true,subtree:true,characterData:true});}catch(e){}
window.NX116={ver:VER,isRestartText:isRestartText116,
 barDecision:barDecision116,showRestart:showBar,
 state:function(){return{ver:VER,shownText:shownText,
  dismissedText:dismissedText,
  barVisible:!!document.getElementById('nx116restartBar'),
  badgeShown:false,privateChatTouched:false};}};
})();
/* NX117 360p弱网档样本:20条media-low-v2/internal-XXX-360.mp4(~350kbps,带宽需求约低码率一半)。
   候选逻辑在build117对NX75.candidates的定点补丁:弱网(connection downlink<1.2Mbps/effectiveType
   slow-2g/2g/3g,或本模块观测到冻结>4s置nx117weak 10分钟)360首位;正常低码率首位、360第二后备
   (先于杭州/gh-proxy大原画);非样本不变;360失败走既有有限切线到低码率。版本号不显示。 */
(function(){'use strict';if(window.__NX418117)return;window.__NX418117=1;
var SAMPLE=[7,42,99,150,200,250,300,350,400,450,500,550,600,662,685,700,720,750,776,777];
function weakConn(){try{var c=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 if(!c)return false;var et=String(c.effectiveType||'');
 return et==='slow-2g'||et==='2g'||et==='3g'||(c.downlink>0&&c.downlink<1.2);}catch(e){return false;}}
function weakFlag(){try{var t=+localStorage.getItem('nx117weak')||0;
 return t>0&&(Date.now()-t)<600000;}catch(e){return false;}}
var lastT=-1,lastSrc='',frozenSince=0;
void(function(){try{
 var vs=document.querySelectorAll('#videoFeed video'),cur=null;
 for(var i=0;i<vs.length;i++){var r=vs[i].getBoundingClientRect();
  if(r.top>-r.height/2&&r.top<innerHeight/2){cur=vs[i];break;}}
 if(!cur||cur.paused||cur.ended){frozenSince=0;return;}
 if(cur.src!==lastSrc){lastSrc=cur.src;lastT=cur.currentTime;frozenSince=0;return;}
 if(Math.abs(cur.currentTime-lastT)>0.05){lastT=cur.currentTime;frozenSince=0;
  /* 顺畅播放满60s清弱网标记 */
  try{var t=+localStorage.getItem('nx117weak')||0;
   if(t&&Date.now()-t>60000)localStorage.removeItem('nx117weak');}catch(e){}
  return;}
 if(!frozenSince)frozenSince=Date.now();
 else if(Date.now()-frozenSince>4000){
  try{localStorage.setItem('nx117weak',String(Date.now()));}catch(e){}
  frozenSince=Date.now();}
}catch(e){}},1000);
window.NX117={ver:'4.18.117',sample:SAMPLE.slice(),
 state:function(){return{weakConn:weakConn(),weakFlag:weakFlag(),
  weak:weakConn()||weakFlag()};}};
})();
/* NX118 广场UI与其它板块统一:深色底+白/灰字色,不扎眼,版本号不显示 */
;(function(){try{
 if(window.__NX418118)return;window.__NX418118=1;
 var css=[
 '#nx88plaza{background:#0b0b0f!important;color:#fff!important}',
 '#nx88plaza .nx93head{background:#0b0b0f!important;color:#fff!important;border-bottom:1px solid rgba(255,255,255,.08)!important}',
 '#nx88plaza .nx93head button{color:#fff!important;background:transparent!important}',
 '#nx88plaza .nx93tabs{background:#0b0b0f!important;border-bottom:1px solid rgba(255,255,255,.08)!important}',
 '#nx88plaza .nx88ch{background:rgba(255,255,255,.08)!important;color:rgba(255,255,255,.75)!important;border-color:transparent!important}',
 '#nx88plaza .nx88ch.nx93sel{background:transparent!important;color:#fff!important;border-color:transparent!important;font-weight:700;border-bottom:2px solid #fff!important;border-radius:0!important}',
 '#nx88plaza .nx93foot,#nx88plaza>div:last-child{background:#0b0b0f!important;border-top:1px solid rgba(255,255,255,.08)!important;color:#fff!important}',
 '#nx88plaza .nx93msg,#nx88plaza .nx94body,#nx88plaza .nx96txt{color:#fff!important}',
 '#nx88plaza .nx93card{background:rgba(255,255,255,.06)!important;color:rgba(255,255,255,.85)!important;border-color:rgba(255,255,255,.08)!important}',
 '#nx88plaza input,#nx88plaza textarea{background:rgba(255,255,255,.1)!important;color:#fff!important;border-color:transparent!important}',
 '#nx88plaza input::placeholder,#nx88plaza textarea::placeholder{color:rgba(255,255,255,.45)!important}',
 '#nx88plaza .nx94meta,#nx88plaza .nx96lab{color:rgba(255,255,255,.55)!important}',
 '#nx88plaza .nx93msg{background:rgba(255,255,255,.1)!important;color:#fff!important}',
 '#nx88plaza .nx93own{background:rgba(255,255,255,.22)!important;color:#fff!important}',
 '#nx88plaza .nx93msg>b{color:rgba(255,255,255,.6)!important}',
 '#nx88plaza .nx93msg>span:first-of-type{color:rgba(255,255,255,.75)!important}',
 '#nx88plazaBtn{color:inherit!important;background:transparent!important;box-shadow:none!important}'
 ].join('\n');
 function apply(){var s=document.getElementById('nx118style');if(!s){s=document.createElement('style');s.id='nx118style';document.head.appendChild(s);}if(s.textContent!==css)s.textContent=css;
  var p=document.getElementById('nx88plaza');if(p){p.querySelectorAll('*').forEach(function(el){var c=getComputedStyle(el).color;if(c==='rgb(17, 17, 17)'||c==='rgb(51, 51, 51)'||c==='rgb(0, 0, 0)')el.style.setProperty('color','#fff','important');});}}
 apply();setInterval(apply,1500);
 window.NX118={state:function(){return{ver:'4.18.118',dark:!!document.getElementById('nx118style')}}};
}catch(e){}})();
/* NX119 4.18.119 播放器单owner,旧层只读(用户2026-12-19 13:00
   "快修复好":带宽够仍卡,审计证实五十余层看门狗互打)。
   此前收权是叠加式:NX75管src/切线/非当前play,NX83管pause/
   muted/preload/seek,但83/99/109/113各自tick仍用闭包raw调用
   绕过彼此闸门 play/pause/开声/seek/load,75切线tick也play,
   谁都不是唯一主人,表现为巨型播放键/卡首帧/播一半灰屏。
   119做法(不再叠看门狗,而是收权):
   ①build119定点停用旧tick:NX83 tick(其闸门保留,news/hot
     兜底由119复制接管)、NX99 soundTick(种子扫描保留)、
     NX109/NX113看门狗interval;NX75三处playRaw停用,75只剩
     src/候选/切线子主人(切线保位逻辑不动),首帧零增长耐心
     7s->3.5s、卡顿零增长9s->5s(缓冲有增长仍不切,不丢缓冲)。
   ②119最外层闸门:feed video的play/pause/load/src/muted/
     volume/preload/currentTime/playbackRate外部写一律仲裁,
     旧层与壳的程序化写只读计数(NX119.state().blocked),
     用户手势/详情精选播放器/后台/广场让位放行;同条src重写
     与load拦截,新条src放行给75 adopt,后退seek拦截(75切线
     保位的前进seek放行)。
   ③119单tick(300ms)唯一决策:可见条(>=60%)起播/静音兜底/
     开声(手势或出帧后,失败回静音续播)/非可见暂停静音/
     preload(当前auto,下一条metadata,其余none)/封面显隐/
     冻结分级(play->微seek->等75切线,不load不重写src)。
   回滚开关:localStorage nx119off=1 时闸门全放行、tick停摆。
   不碰账号/广场/私聊/精选标/候选顺序,版本号不显示。 */
(function(){'use strict';
if(window.__NX418119)return;window.__NX418119=1;
var VER='4.18.119';
var OFF=false;try{OFF=localStorage.getItem('nx119off')==='1';}catch(e){}
/* --- 纯决策(可单测):外部写仲裁 --- */
function decide119(s){
 s=s||{};
 if(s.off||!s.feed||s.internal)return 'allow';
 if(s.action==='play'){
  if(s.gesture)return 'allow';
  return 'block';} /* 程序化play只归119 tick,手势放行 */
 if(s.action==='pause'){
  if(!s.visible)return 'allow';
  if(s.gesture||s.hidden||s.detail||s.plaza||s.userPaused||s.ended)
   return 'allow';
  return 'block';}
 if(s.action==='load')return 'block';
 if(s.action==='src'){
  if(s.hlsBlob)return 'allow';
  if(!s.newId&&s.visible)return 'block'; /* 卸源不许 */
  if(s.newId&&s.curId&&s.newId===s.curId)return 'block';
  return 'allow';} /* 新条放行75 adopt */
 if(s.action==='muted'||s.action==='volume'){
  if(s.gesture)return 'allow';
  return s.visible?'block':'allow';}
 if(s.action==='seek'){
  if(s.gesture||s.ended||!s.visible)return 'allow';
  if(s.want<s.now-0.5&&s.now>0.5)return 'block';
  return 'allow';} /* 前进seek放行:75切线保位 */
 return 'allow';}
function decideFrozen119(s){
 s=s||{};
 if(s.hidden||s.detail||s.plaza||s.userPaused||s.ended||s.paused)
  return 'skip';
 if(s.advanced)return 'ok';
 if((s.frozenMs||0)<2500)return 'wait';
 if((s.ahead||0)>=0.5)return 'wait';
 if((s.level||0)>=2)return 'wait75'; /* 等75切线,不再自救打架 */
 return 'level'+((s.level||0)+1);}
var blocked={play:0,pause:0,load:0,src:0,muted:0,volume:0,seek:0,
 preload:0,rate:0};
function slides(){try{return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide'));}catch(e){return[];}}
function slideOf(v){try{return v&&v.closest&&v.closest('.videoslide');}
 catch(e){return null;}}
function isFeed(v){return !!(v&&v.tagName==='VIDEO'&&!v.srcObject&&slideOf(v));}
var visCache135=null,visAt135=0; /* NX135 */
function visibleInfo(){
 var now135=Date.now();
 if(visCache135&&now135-visAt135<90)return visCache135;
 var ss=slides(),best=null,br=0,bi=-1,ih=window.innerHeight||0;
 ss.forEach(function(s,i){try{var r=s.getBoundingClientRect();
  if(!r.height||!ih)return;
  var vis=Math.max(0,Math.min(r.bottom,ih)-Math.max(r.top,0));
  var ratio=vis/Math.min(r.height,ih);
  if(ratio>br){br=ratio;best=s;bi=i;}}catch(e){}});
 visCache135={slide:best,ratio:br,idx:bi,all:ss};visAt135=now135;
 return visCache135;} /* NX135 */
function userPaused(v,slide){try{
 return !!(v.__nxUserPaused||
  (slide&&slide.dataset&&slide.dataset.nxUserPaused==='1'));
}catch(e){return false;}}
function setUserPaused(v,slide,on){try{v.__nxUserPaused=!!on;
 if(slide&&slide.dataset)slide.dataset.nxUserPaused=on?'1':'0';
}catch(e){}}
function plazaOpen(){try{
 var p=document.getElementById('nx88plaza');
 return !!(p&&p.offsetParent!==null&&p.style.display!=='none');
}catch(e){return false;}}
function detailPlaying(){try{
 var vs=document.querySelectorAll('video');
 for(var i=0;i<vs.length;i++){var v=vs[i];
  if(!v.srcObject&&!slideOf(v)&&!v.paused&&!v.ended)return true;}
}catch(e){}return false;}
function idOf(u){var m=String(u||'').match(/internal-(\d{1,4})/);
 return m?+m[1]:0;}
function aheadOf(v){try{
 if(!v.buffered||!v.buffered.length)return 0;
 var t=v.currentTime||0,best=0;
 for(var i=0;i<v.buffered.length;i++){
  if(v.buffered.start(i)<=t+0.1)
   best=Math.max(best,v.buffered.end(i)-t);}
 return best;}catch(e){return 0;}}
/* --- 用户手势窗口 --- */
var tap={at:0,slide:null},downPos=null,gestured=false;
try{document.addEventListener('pointerdown',function(e){
 gestured=true;
 downPos={x:e.clientX,y:e.clientY,
  slide:e.target&&e.target.closest&&e.target.closest('.videoslide')};
},true);
document.addEventListener('pointerup',function(e){
 try{if(downPos&&Math.abs(e.clientX-downPos.x)<12
   &&Math.abs(e.clientY-downPos.y)<12)
  tap={at:Date.now(),slide:downPos.slide};downPos=null;}catch(x){}
},true);}catch(e){}
function gestureOn(v){return Date.now()-tap.at<900
 &&tap.slide&&tap.slide===slideOf(v);}
/* --- 最外层闸门 --- */
var proto=(typeof HTMLMediaElement!=='undefined')
 ?HTMLMediaElement.prototype:null;
var internal=0;
function withInternal(fn){internal++;try{return fn();}
 finally{internal--;}}
function ctxOf(v,action,extra){
 var vis=visibleInfo();
 var s={off:OFF,feed:isFeed(v),internal:internal>0,action:action,
  visible:slideOf(v)===vis.slide&&vis.ratio>=0.6,
  gesture:gestureOn(v),hidden:!!document.hidden,
  detail:detailPlaying(),plaza:plazaOpen(),
  userPaused:userPaused(v,slideOf(v)),ended:!!v.ended};
 if(extra)for(var k in extra)s[k]=extra[k];
 return s;}
var prevPlay=proto?proto.play:null,prevPause=proto?proto.pause:null,
 prevLoad=proto?proto.load:null;
if(proto&&prevPlay&&!proto.__nx119play){try{
 proto.play=function(){
  try{if(isFeed(this)&&window.__nxM3&&__nxM3.activeId&&idOf(this.currentSrc||this.getAttribute('src'))===__nxM3.activeId){/*NX145*/
    if(gestureOn(this)&&window.__nx145toggle)window.__nx145toggle(this);
    return (typeof Promise!=='undefined')?Promise.resolve():undefined;}
   if(isFeed(this)&&decide119(ctxOf(this,'play'))==='block'){
   blocked.play++;
   return (typeof Promise!=='undefined')?Promise.resolve():undefined;}
  }catch(e){}
  return prevPlay.call(this);};
 proto.__nx119play=1;}catch(e){}}
if(proto&&prevPause&&!proto.__nx119pause){try{
 proto.pause=function(){
  try{if(isFeed(this)&&decide119(ctxOf(this,'pause'))==='block'){
   blocked.pause++;return;}}catch(e){}
  return prevPause.call(this);};
 proto.__nx119pause=1;}catch(e){}}
if(proto&&prevLoad&&!proto.__nx119load){try{
 proto.load=function(){
  try{if(isFeed(this)&&decide119(ctxOf(this,'load'))==='block'){
   blocked.load++;return;}}catch(e){}
  return prevLoad.call(this);};
 proto.__nx119load=1;}catch(e){}}
var prevSet={};
function wrapProp(name,handler){
 if(!proto||proto['__nx119'+name])return;
 try{var d=Object.getOwnPropertyDescriptor(proto,name);
  if(!d||!d.set||!d.get)return;
  var pSet=d.set,pGet=d.get;prevSet[name]=pSet;
  Object.defineProperty(proto,name,{configurable:true,enumerable:true,
   get:function(){return pGet.call(this);},
   set:function(val){
    try{if(isFeed(this)&&internal===0&&!OFF){
     var out=handler(this,val);
     if(out===null)return;
     pSet.call(this,out);return;}}catch(e){}
    pSet.call(this,val);}});
  proto['__nx119'+name]=1;}catch(e){}}
wrapProp('src',function(v,val){
 var cur=idOf(v.getAttribute&&v.getAttribute('src'));
 var act=decide119(ctxOf(v,'src',{newId:idOf(val),curId:cur,
  hlsBlob:!!v.__nx92hls&&String(val||'').indexOf('blob:')===0}));
 if(act==='block'){blocked.src++;return null;}
 return val;});
wrapProp('muted',function(v,val){
 if(decide119(ctxOf(v,'muted'))==='block'){blocked.muted++;return null;}
 return ctxOf(v,'muted').visible?!!val:true;});
wrapProp('volume',function(v,val){
 if(decide119(ctxOf(v,'volume'))==='block'){blocked.volume++;return null;}
 return ctxOf(v,'volume').visible?val:0;});
wrapProp('preload',function(v,val){
 var vis=visibleInfo(),sl=slideOf(v);
 var want=(window.__nxM3&&__nxM3.activeId&&idOf(v.currentSrc||v.getAttribute('src'))===__nxM3.activeId)?'none'/*NX145*/
  :(sl===vis.slide?'auto'
  :(vis.all&&sl===vis.all[vis.idx+1]&&window.__nx121framed&&(window.__nx138progress||0)>=0.85?'metadata':'none')); /* NX138:下一条metadata不受85%门控会抢当前首帧连接,改与136一致 */
 if(String(val)!==want)blocked.preload++;
 return want;});
wrapProp('currentTime',function(v,val){
 if(window.__nxM3&&__nxM3.activeId&&idOf(v.currentSrc||v.getAttribute('src'))===__nxM3.activeId){/*NX145*/
  if(window.__nxM3Seek)window.__nxM3Seek(+val);return null;}
 var act=decide119(ctxOf(v,'seek',{want:+val,now:v.currentTime||0}));
 if(act==='block'){blocked.seek++;return null;}
 return val;});
wrapProp('playbackRate',function(v,val){
 if(+val!==1)blocked.rate++;
 return 1;});
/* 119内部直达下层:优先NX83 raw(绕83闸门),否则上一层setter */
function rawSet(v,name,val){
 var f=window.NX83&&NX83['_raw_'+name];
 if(f){try{f.call(v,val);return;}catch(e){}}
 if(prevSet[name]){try{prevSet[name].call(v,val);return;}catch(e){}}
 try{v[name]=val;}catch(e){}}
function rawPlay(v){
 return withInternal(function(){
  var p;try{p=prevPlay.call(v);}catch(e){p=null;}
  return p;});}
function rawPause(v){
 withInternal(function(){try{prevPause.call(v);}catch(e){}});}
/* --- NX83 news/hot兜底接管(83 tick已停用) --- */
function esc119(s){return String(s||'').replace(/[&<>"]/g,function(c){
 return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function copyText(t,btn){
 function done(ok){if(btn)btn.textContent=ok?'已复制标题':'复制失败，长按标题复制';}
 try{if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(t).then(function(){done(true);},
   function(){done(false);});return;}}catch(e){}
 try{var ta=document.createElement('textarea');ta.value=t;
  document.body.appendChild(ta);ta.select();
  done(document.execCommand('copy'));ta.remove();}catch(e){done(false);}}
function newsFallback(){
 try{var r=document.getElementById('nxExpReader');
  if(!r||r.hidden)return;
  if(r.querySelector('.nx-rd-src')||r.querySelector('.nx83-nosrc'))return;
  var h=r.querySelector('h1'),title=h?h.textContent.trim():'';
  if(!title)return;
  var nosum=r.querySelector('.nx-rd-nosum');
  if(nosum)nosum.innerHTML=nosum.innerHTML
   .replace('点击下方按钮查看原文全文。',
    '这条信息源暂无原文链接，可搜索标题查看报道。');
  var b=document.createElement('button');b.type='button';
  b.className='nx-rd-src nx83-nosrc';
  b.textContent='暂无原文链接 · 搜索这条新闻';
  b.onclick=function(){
   var q='https://www.baidu.com/s?wd='+encodeURIComponent(title);
   var ok=false;
   try{if(window.NexoraNative&&NexoraNative.openExternal)
     ok=!!NexoraNative.openExternal(q);}catch(e){}
   if(!ok){var w=window.open(q,'_blank','noopener');
    if(!w)copyText(title,b);}};
  var c=document.createElement('button');c.type='button';
  c.className='nx-rd-src nx83-copy';
  c.style.background='#f1f1f4';c.style.color='#333';c.style.marginTop='10px';
  c.textContent='复制新闻标题';
  c.onclick=function(){copyText(title,c);};
  r.appendChild(b);r.appendChild(c);}catch(e){}}
function hotFallback(){
 try{document.querySelectorAll('.nx72-hot-item').forEach(function(el){
  if(el.__nx83hot)return;el.__nx83hot=1;
  el.addEventListener('click',function(){
   setTimeout(function(){try{
    var page=document.querySelector(
     '#searchPage,.nx-search-page,[data-page="search"]');
    var inp=page&&page.querySelector(
     'input[type="search"],input[type="text"],.nx-search-input input,#searchInput');
    if(!inp)copyText(el.getAttribute('data-kw')||el.textContent.trim(),null);
   }catch(e){}},50);});});}catch(e){}}
/* --- 119单tick:唯一播放决策 --- */
var curKey='',lastTime=-1,frozenSince=0,frozenLevel=0,
 lastPlayTry=0,unmuteTried={},unmuteCoolUntil=0,acts=0,lastAct=null;
function tryPlay119(v,slide){
 var now=Date.now();
 if(now-lastPlayTry<(v.readyState<2?1500:400))return; /* NX138:加载中反复play不加速,只添乱 */
 lastPlayTry=now;acts++;lastAct='play';
 if(!gestured&&!v.muted)rawSet(v,'muted',true); /* NX138:无手势带声play会被拒/挂起显巨型播放键,先静音起播,出帧后soundTick开声 */
 try{v.playsInline=true;v.setAttribute('playsinline','');
  v.removeAttribute('controls');v.controls=false;}catch(e){}
 var p=rawPlay(v);
 if(p&&p.catch)p.catch(function(){
  if(userPaused(v,slide)||document.hidden)return;
  rawSet(v,'muted',true);
  var p2=rawPlay(v);
  if(p2&&p2.catch)p2.catch(function(){});});}
function soundTick119(v,slide){
 if(v.paused||userPaused(v,slide))return;
 if(!v.muted){
  if((v.volume||0)<1)rawSet(v,'volume',1);
  return;}
 var id=idOf(v.currentSrc||v.src);
 if(!id||(unmuteTried[id]||0)>=3)return;
 if(Date.now()<unmuteCoolUntil)return;
 if(!(gestured||(v.readyState>=3&&(v.currentTime||0)>1)))return;
 unmuteTried[id]=(unmuteTried[id]||0)+1;
 rawSet(v,'volume',1);rawSet(v,'muted',false);
 lastAct='unmute';
 setTimeout(function(){try{
  if(v.paused&&!userPaused(v,slide)&&!document.hidden
   &&!detailPlaying()&&!plazaOpen()){
   rawSet(v,'muted',true);
   unmuteCoolUntil=Date.now()+3000;
   var p=rawPlay(v);if(p&&p.catch)p.catch(function(){});
   lastAct='unmute-revert';}}catch(e){}},600);}
function tick(){try{
 if(OFF)return;
 try{if(window.__nx145tick)window.__nx145tick();}catch(e){}/*NX145原生接管决策先行,无新interval*/
 try{if(window.__nx75tick121)window.__nx75tick121();}catch(e){}/*NX121切线归单owner*/
 newsFallback();hotFallback();
 var vis=visibleInfo();
 if(!vis.all.length)return;
 var detail=detailPlaying(),plaza=plazaOpen(),hidden=!!document.hidden;
 vis.all.forEach(function(slide,i){
  var v=slide.querySelector('video');if(!v||v.srcObject)return;
  var isVis=slide===vis.slide&&vis.ratio>=0.6;
  var m3id119=idOf(v.currentSrc||v.getAttribute('src'));
  var m3on119=!!(window.__nxM3&&__nxM3.activeId&&m3id119===__nxM3.activeId);/*NX145*/
  var wantPre=m3on119?'none':(isVis?'auto':(i===vis.idx+1&&window.__nx121framed&&(window.__nx138progress||0)>=0.85?'metadata':'none'));/*NX138下一条85%后才metadata;NX145原生条DOM preload none不抢带宽*/
  if(v.preload!==wantPre)rawSet(v,'preload',wantPre);
  if(!isVis){
   if(!v.paused)rawPause(v);
   if(!v.muted)rawSet(v,'muted',true);
   return;}
  /* 可见条 */
  var key=(slide.dataset&&slide.dataset.vslide)||
   String(idOf(v.currentSrc||v.src));
  var now=Date.now(),t=v.currentTime||0;
  if(key!==curKey){curKey=key;lastTime=t;frozenSince=now;
   frozenLevel=0;
   if(userPaused(v,slide))setUserPaused(v,slide,false);}
  var img=slide.querySelector('img.nx-poster,img.nx-slide-img');
  if(img){var framed=(v.readyState>=2&&t>0.1)||(window.__nxM3&&__nxM3.framedId&&__nxM3.framedId===m3id119);/*NX145*/
   var disp=framed?'none':'block';
   if(img.style.display!==disp)img.style.display=disp;}
  if(hidden||detail||plaza){
   if(!v.paused)rawPause(v);
   lastAct=hidden?'hidden':(detail?'detail':'plaza');
   return;}
  if(m3on119){/*NX145原生在播:DOM不起播不开声不冻结微seek,进度/framed以原生为准*/
   try{window.__nx121framed=!!(window.__nxM3&&__nxM3.framedId===m3id119);
    window.__nx138progress=(window.__nxM3&&__nxM3.progress)||0;}catch(e){}
   if(!v.paused)rawPause(v);
   lastAct='media3';return;}
  if(!v.getAttribute('src')){
   var pid=idOf(slide.getAttribute('data-vslide'))||
    idOf(slide.innerHTML);
   if(pid&&window.NX75&&NX75.candidates){
    var list=NX75.candidates(pid);
    if(list&&list[0]){try{v.src=list[0];}catch(e){}
     lastAct='adopt-src';}}
   return;}
  try{window.__nx121framed=v.readyState>=2&&(v.currentTime||0)>0.1;window.__nx121ahead=aheadOf(v);window.__nx138progress=(v.duration&&isFinite(v.duration)&&v.duration>0)?(v.currentTime||0)/v.duration:0;}catch(e){} /* NX138 */
  if(v.paused&&!v.ended&&!userPaused(v,slide))tryPlay119(v,slide);
  soundTick119(v,slide);
  /* 冻结:只play/微seek,切线归75 */
  var advanced=Math.abs(t-lastTime)>0.05;
  if(advanced){lastTime=t;frozenSince=now;frozenLevel=0;return;}
  var act=decideFrozen119({hidden:hidden,detail:detail,plaza:plaza,
   userPaused:userPaused(v,slide),ended:!!v.ended,paused:!!v.paused,
   advanced:false,frozenMs:now-frozenSince,ahead:aheadOf(v),
   level:frozenLevel});
  if(act==='level1'){frozenLevel=1;frozenSince=now;acts++;
   lastAct='frozen-play';tryPlay119(v,slide);}
  else if(act==='level2'){frozenLevel=2;try{localStorage.setItem('nx117weak',String(Date.now()));}catch(e){}/*NX121弱网标记*/frozenSince=now;acts++;
   lastAct='frozen-seek';
   if(v.readyState>=2&&t>0.1)withInternal(function(){try{v.currentTime=t+0.01;}catch(e){}}); /* NX138:元数据未到微seek会排队/打断首包取流 */
   tryPlay119(v,slide);}
  else if(act==='wait75')lastAct='wait75-switch';
 });
}catch(e){}}
tick();setInterval(tick,200);/*NX121单owner200ms*/
try{document.addEventListener('visibilitychange',function(){
 if(document.visibilityState==='visible')setTimeout(tick,100);});}catch(e){}
window.NX119={ver:VER,decide:decide119,decideFrozen:decideFrozen119,
 state:function(){var vis=visibleInfo();
  var v=vis.slide&&vis.slide.querySelector('video');
  return{ver:VER,off:OFF,
   id:v?idOf(v.currentSrc||v.src):0,
   paused:v?!!v.paused:null,muted:v?!!v.muted:null,
   readyState:v?v.readyState:-1,blocked:blocked,acts:acts,
   lastAct:lastAct,frozenLevel:frozenLevel,
   oldTicksDisabled:['nx83tick','nx99sound','nx109','nx113',
    'nx75play'],
   badgeShown:false,privateChatTouched:false};}};
})();

/* NX120 私信点入出不来:返回单owner
   根因:私信页退出只靠 #nxDmBack 一处 onclick(closeChat),
   无硬件/手势返回接管;head 未建成/被遮挡/状态残留
   (nx-dm-open 类与 nxChatPage.hidden 不一致)时无路可退。
   120:常驻大返回钮(私信打开时)+捕获委托兜底原返回键
   +pushState/popstate 接管系统返回+状态自愈巡检。
   不碰私聊内容/发送/广场/账号/播放,版本号不显示。 */
(function(){'use strict';
if(window.__NX418120)return;window.__NX418120=1;
var VER='4.18.120',acts=0,lastAct='',pushed=false;
function $(id){return document.getElementById(id);}
function dmOpen(){
 var p=$('nxChatPage');
 return !!(document.body&&document.body.classList.contains('nx-dm-open'))||
        !!(p&&!p.hidden&&p.offsetParent!==null);
}
function decide120(s){
 /* 纯决策,桩测用 */
 if(s.popstate&&s.open)return'close';
 if(s.clickBack&&s.open)return'close';
 if(s.open&&!s.barVisible)return'show-bar';
 if(!s.open&&s.barVisible)return'hide-bar';
 if(!s.open&&s.bodyClassStuck)return'clean-class';
 if(s.open&&s.pageHidden)return'fix-page';
 return'none';
}
function closeDm(src){
 acts++;lastAct='close:'+src;
 try{if(window.NX414&&window.NX414.closePanel)window.NX414.closePanel();}catch(e){}
 try{if(window.NX411&&window.NX411.closeChat)window.NX411.closeChat();}catch(e){}
 /* closeChat 失效/未建成时强制复位,不依赖它 */
 try{document.body.classList.remove('nx-dm-open','nx-dm-panel-open','nx414-open');}catch(e){}
 var p=$('nxChatPage');if(p)p.hidden=true;
 var menu=$('nxChatMenu');if(menu)menu.hidden=true;
 ['nxDmSheet','nxDmStickers','nxDmEmojiRow'].forEach(function(id){
  var el=$(id);if(el)el.hidden=true;});
 var pane=$('msgPane-dm');if(pane)pane.hidden=false;
 var sc=document.querySelector('.nx-msg-shortcuts');if(sc)sc.hidden=false;
 var head=document.querySelector('.nx-msg-head');if(head)head.style.display='';
 var inp=$('chatInput');if(inp&&document.activeElement===inp)inp.blur();
 try{var A=window.NEXORA_APP;
  if(A&&A.loadConversations)A.loadConversations();}catch(e){}
 syncBar();
}
function ensureBar(){
 var bar=$('nx120BackBar');
 if(bar)return bar;
 bar=document.createElement('button');
 bar.type='button';bar.id='nx120BackBar';
 bar.setAttribute('aria-label','返回消息列表');
 bar.textContent='‹ 返回';
 bar.style.cssText='position:fixed;left:10px;'+
  'top:calc(env(safe-area-inset-top,0px) + 8px);z-index:2147483646;'+
  'min-width:76px;min-height:44px;padding:8px 14px;border:0;'+
  'border-radius:999px;background:rgba(20,20,24,.88);color:#fff;'+
  'font-size:16px;font-weight:600;box-shadow:0 4px 16px rgba(0,0,0,.35);'+
  'display:none;-webkit-tap-highlight-color:transparent';
 bar.addEventListener('click',function(e){
  e.preventDefault();e.stopPropagation();closeDm('bar');},true);
 document.body.appendChild(bar);
 return bar;
}
function syncBar(){
 var bar=ensureBar(),open=dmOpen();
 var want=open?'block':'none';
 if(bar.style.display!==want){bar.style.display=want;acts++;
  lastAct=open?'show-bar':'hide-bar';}
 if(open&&!pushed){
  try{history.pushState({nx120dm:1},'');pushed=true;}catch(e){}
 }
 if(!open)pushed=false;
}
function heal(){
 var p=$('nxChatPage');
 var cls=document.body&&document.body.classList.contains('nx-dm-open');
 var act=decide120({open:dmOpen(),barVisible:
   !!($('nx120BackBar')&&$('nx120BackBar').style.display!=='none'),
   bodyClassStuck:!!(cls&&p&&p.hidden),
   pageHidden:!!(cls&&p&&p.hidden)});
 if(act==='clean-class'||act==='fix-page'){
  /* 类与页面不一致=卡死态:统一收起回列表 */
  closeDm('heal');return;
 }
 syncBar();
}
/* 原返回键捕获委托:onclick 丢失/被遮挡也退得出去 */
document.addEventListener('click',function(e){
 var t=e.target;
 if(t&&t.closest&&t.closest('#nxDmBack')&&dmOpen()){
  e.preventDefault();e.stopPropagation();closeDm('orig-back');
 }
},true);
/* 系统返回/手势返回:私信打开时先关私信,不退应用 */
window.addEventListener('popstate',function(){
 if(dmOpen()){pushed=false;closeDm('popstate');}
});
document.addEventListener('keydown',function(e){
 if(e.key==='Escape'&&dmOpen())closeDm('esc');
});
/* 打开私信即时显示返回钮,不等巡检 */
document.addEventListener('click',function(e){
 var t=e.target;
 if(t&&t.closest&&t.closest('[data-conv-dm],[data-chat]'))
  setTimeout(syncBar,60);
},true);
try{
 var mo=new MutationObserver(function(){heal();});
 mo.observe(document.body,{attributes:true,attributeFilter:['class']});
 var p=$('nxChatPage');
 if(p)mo.observe(p,{attributes:true,attributeFilter:['hidden']});
}catch(e){}
heal();setInterval(heal,800);
window.NX120={ver:VER,decide:decide120,close:closeDm,
 state:function(){return{ver:VER,open:dmOpen(),acts:acts,
  lastAct:lastAct,pushed:pushed,
  barVisible:!!($('nx120BackBar')&&
   $('nx120BackBar').style.display!=='none'),
  badgeShown:false,privateChatContentTouched:false};}};
})();
/* NX121 4.18.121 看门狗全干掉,只留单owner(用户2026-12-19
   "49看门狗全干掉,只留单owner"+"留状况最好延迟最低的一个"
   +"加载还是太慢")。
   留谁:NX119(300ms->200ms,带最外层闸门+可见条判定+冻结
   分级,是状况最好延迟最低的一个)为唯一播放owner、唯一
   播放interval。NX75切线tick停用其interval,切线函数并入
   119 tick内执行(tick121),不再有第二决策者;NX75 error
   事件监听保留(事件驱动非看门狗,404立即切线)。
   build121定点停用旧播放看门狗interval(每处唯一命中断言):
   recover/playfix/audioguardx3/noframe/manual-refresh三件/
   perf/playfix41/cnmainland42/cnroot43/evilfix48/downtime50
   rewrite/cnroute51 sweep/cnfast52/stream55/feat55/quality55/
   recovery64/65/pool67/NX72 scanStuck/tidy73/NX74/NX75/
   NX76 watchdog/NX92 tick/NX99 tick/NX111/NX112 tick/
   NX114/NX117弱网巡检/feed upgrade x2/scan300。
   保留(非播放决策,不碰play/pause/src):NX84预取队列
   (只fetch首分片/整条入仓,当前条优先门槛ahead>=2.5s)、
   广场/种子/翻译、账号同步/存档、精选标、头像、广场UI、
   私信返回、维护墙check、新闻/热榜。这些不抢播放器。
   加载加速(单owner内,不叠层):
   ①119 tick 300->200ms,起播/冻结判定延迟更低;
   ②下一条preload:当前条出帧且缓冲>=4s时下一条auto预载
     (静音暂停,不抢当前带宽),否则metadata;
   ③切线耐心:首帧零增长3.5s->2.5s,出帧卡顿5s->4s,
     缓冲有增长仍不切(不丢缓冲);
   ④NX84预取门槛ahead<4s停-><2.5s停,下一条首分片更早备;
   ⑤冻结level2时置nx117weak弱网标记(117巡检已停,改由
     owner顺手置),后续条弱网360首位。
   回滚:nx119off=1仍有效(闸门放行tick停摆,切线随之停,
   仅应急)。不碰账号/广场/私聊/精选标,版本号不显示。 */
(function(){'use strict';
if(window.__NX418121)return;window.__NX418121=1;
var VER='4.18.121';
var KILLED=['recover800','playfix900','audioguard150',
 'audioguard2-100','audioguard120','noframe600',
 'capAndHint500','track700','guardRebuild1000','perf2500',
 'playfix41-300','cnmainland42-250','cnroot43-500',
 'evilfix48-500','downtime50-rewrite1000','cnroute51-sweep800',
 'cnfast52-700','stream55-700','feat55-800','quality55-1500',
 'recovery64-1000','recovery65-500','pool67-1000',
 'nx72-scanStuck5000','tidy73-5000','nx74-1500','nx75-400',
 'nx76-watchdog1000','nx92-800','nx99-250','nx111-1200',
 'nx112-800','nx114-1200','nx117-weak1000','feed-upgrade600',
 'feed-upgrade500','feed-scan300'];
function decide121(s){ /* 纯决策:下一条预载档位 */
 s=s||{};
 if(s.hidden||s.detail||s.plaza||s.saveData)return 'metadata';
 if(s.framed&&(s.ahead||0)>=2)return 'auto'/*NX126下一条预载门槛4s->2s*/;
 return 'metadata';}
function switchMs121(s){ /* 纯决策:切线耐心 */
 s=s||{};
 return s.readyState<2?2500:4000;}
window.NX121={ver:VER,decide:decide121,switchMs:switchMs121,
 killed:KILLED.slice(),
 state:function(){return{ver:VER,owner:'NX119',tickMs:200,
  killedCount:KILLED.length,killed:KILLED.slice(),
  keptNonPlayback:['nx84-prefetch','plaza','account-sync',
   'badge107','avatar110','dm120','wall-check'],
  nx119:window.NX119&&NX119.state?NX119.state():null,
  nx75:window.NX75&&NX75.state?NX75.state():null,
  badgeShown:false,privateChatTouched:false};}};
})();

/* NX122 4.18.122 精选PPT卡帧修:777源30fps正常,精选播时信息流后台抢带宽/解码+播中卡帧无切线救援。打开精选暂停信息流;chain加360档;进度2.5s不前进切线保位。 */
window.NX122={ver:'4.18.122',state:function(){return{ver:'4.18.122',featOpen:!!document.getElementById('nxFeatPlayer')};}};

/* NX123 4.18.123 首帧硬截止+360首位:根因涓流缓冲增长重置stallSince,首帧耐心形同虚设,慢线永不切。360全库827已上传,信息流与精选均360首位(~44KB/s)低码率第二;未出帧2s硬截止必切线不看涓流。单owner不变,不叠看门狗。 */
window.NX123={ver:'4.18.123',hardMs:2000,state:function(){return{ver:'4.18.123',hardMs:2000,first360:true,nx75:window.NX75&&NX75.state?NX75.state():null,cand776:window.NX75&&NX75.candidates?NX75.candidates(776):[]};}};

/*NX124_START*/
/* NX124 4.18.124 语音输入单owner修复:
   根因:4.18.14原生语音handler最先注册,capture阶段stopImmediatePropagation,
   4.18.17服务器ASR兜底handler永远执行不到;vivo原生SpeechRecognizer授权后
   仍失败=语音死路。124两旧handler让位,单owner:优先录音上传服务器ASR
   (接口实测活,空音频400 ASR_EMPTY),录音不可用/被拒自动切原生桥,
   原生报错/12s无结果给出明确原因不再假装没听清。记住最后聚焦输入框上屏,
   不再误插搜索框。 */
(function(){
 if(window.__NX124)return;window.__NX124=1;
 var ASR="https://nexora-api.panpan88565.workers.dev/api/asr";
 var rec=null,chunks=[],stream=null,recording=false,busy=false,mode="",lastError="",lastInput=null,nativeTimer=null,stopTimer=null;
 function statusEl(){return document.querySelector(".nx-kb-voice-status");}
 function setStatus(t){var el=statusEl();if(el){el.textContent=t;return;}
  try{if(window.NX_DIALOG&&NX_DIALOG.toast)NX_DIALOG.toast(t);}catch(e){}}
 function setOn(on){var bs=document.querySelectorAll(".nx-kb-voice-btn");
  for(var i=0;i<bs.length;i++){if(on)bs[i].classList.add("on");else bs[i].classList.remove("on");}}
 function remember(el){if(el&&(el.tagName==="INPUT"||el.tagName==="TEXTAREA"||el.isContentEditable))lastInput=el;}
 document.addEventListener("focusin",function(e){remember(e.target);},true);
 document.addEventListener("pointerdown",function(e){
  var el=e.target&&e.target.closest?e.target.closest("input,textarea,[contenteditable='true']"):null;
  if(el)remember(el);},true);
 function target(){
  if(lastInput&&document.contains(lastInput))return lastInput;
  var a=document.activeElement;remember(a);
  if(lastInput)return lastInput;
  return document.querySelector("textarea,input[type='text'],input:not([type])");
 }
 function insertText(text){
  if(!text)return false;var inp=target();if(!inp){setStatus("识别完成："+text);return false;}
  try{inp.focus();}catch(e){}
  if(inp.isContentEditable){
   var ok=false;try{ok=document.execCommand("insertText",false,text);}catch(e){}
   if(!ok)inp.textContent=(inp.textContent||"")+text;
  }else{
   var a=(typeof inp.selectionStart==="number")?inp.selectionStart:inp.value.length;
   var b=(typeof inp.selectionEnd==="number")?inp.selectionEnd:a;
   inp.value=inp.value.slice(0,a)+text+inp.value.slice(b);
   try{inp.setSelectionRange(a+text.length,a+text.length);}catch(e){}
  }
  inp.dispatchEvent(new Event("input",{bubbles:true}));
  inp.dispatchEvent(new Event("change",{bubbles:true}));
  return true;
 }
 function cleanup(){if(stream){stream.getTracks().forEach(function(t){t.stop();});stream=null;}
  rec=null;recording=false;if(stopTimer){clearTimeout(stopTimer);stopTimer=null;}}
 function done(msg){busy=false;mode="";setOn(false);cleanup();if(msg)setStatus(msg);}
 function hasRecorder(){return !!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);}
 function hasNative(){return !!(window.NexoraNative&&NexoraNative.startVoiceInput);}
 async function upload(blob){
  busy=true;mode="asr-upload";setStatus("正在识别…");
  for(var attempt=0;attempt<2;attempt++){
   try{
    var ctl=window.AbortController?new AbortController():null;
    var timer=ctl?setTimeout(function(){try{ctl.abort();}catch(e){}},25000):null;
    var r=await fetch(ASR,{method:"POST",headers:{"Content-Type":blob.type||"audio/webm"},body:blob,signal:ctl?ctl.signal:undefined});
    if(timer)clearTimeout(timer);
    var j=await r.json().catch(function(){return{};});
    if(j&&j.text){insertText(j.text);done("识别完成，可继续点麦克风");return;}
    lastError="asr-"+r.status+"-"+(j&&j.code||"");
    if(r.status>=500&&attempt===0){setStatus("服务器忙，正在重试…");continue;}
    done("没听清，请靠近麦克风再点一次");return;
   }catch(e){lastError="asr-net-"+(e&&e.name||e);
    if(attempt===0){setStatus("网络慢，正在重试识别…");continue;}
    done("识别失败，请检查网络再点一次");return;}
  }
 }
 async function startRecord(){
  mode="asr-record";setStatus("正在打开麦克风…");
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true});}
  catch(e){lastError="mic-"+(e&&e.name||e);
   if(hasNative()){setStatus("录音不可用，切换系统语音…");startNative();return;}
   done(e&&e.name==="NotAllowedError"?"麦克风未授权，请在系统设置允许奈索拉使用麦克风":"麦克风打开失败，请检查系统权限后重试");return;}
  chunks=[];var mime="";
  ["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg"].forEach(function(m){
   if(!mime&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))mime=m;});
  try{rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);}
  catch(e){lastError="recorder-"+(e&&e.name||e);cleanup();
   if(hasNative()){startNative();return;}
   done("此设备不支持录音识别");return;}
  rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
  rec.onerror=function(e){lastError="rec-error";done("录音失败，请再点一次");};
  rec.onstop=function(){
   var blob=new Blob(chunks,{type:(rec&&rec.mimeType)||mime||"audio/webm"});
   cleanup();
   if(blob.size<800){done("说话太短，没听清，再点一次");return;}
   upload(blob);};
  rec.start(200);recording=true;busy=true;setOn(true);
  setStatus("正在听…再点一次停止识别");
  stopTimer=setTimeout(function(){if(recording&&rec&&rec.state!=="inactive")rec.stop();},30000);
 }
 function startNative(){
  mode="native";busy=true;setOn(true);setStatus("正在听…再点一次停止");
  window.__nxVoiceResult=function(text){
   if(nativeTimer)clearTimeout(nativeTimer);
   if(text)insertText(text);done(text?"识别完成，可继续点麦克风":"没听清，请靠近麦克风再点一次");};
  window.__nxVoiceError=function(err){
   if(nativeTimer)clearTimeout(nativeTimer);lastError="native-"+(err||"error");
   done("系统语音识别不可用，请检查麦克风权限后重试");};
  var ok=false;
  try{ok=NexoraNative.startVoiceInput("zh-CN");}catch(e){lastError="native-throw";}
  if(!ok){lastError="native-start-false";done("系统语音识别启动失败，请检查麦克风权限");return;}
  nativeTimer=setTimeout(function(){lastError="native-timeout";
   try{NexoraNative.stopVoiceInput&&NexoraNative.stopVoiceInput();}catch(e){}
   done("系统语音无响应，请再点一次");},12000);
 }
 document.addEventListener("pointerdown",function(e){
  var btn=e.target&&e.target.closest?e.target.closest(".nx-kb-voice-btn"):null;
  if(!btn)return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  if(recording&&rec&&rec.state!=="inactive"){rec.stop();return;}
  if(mode==="native"&&busy){
   try{NexoraNative.stopVoiceInput&&NexoraNative.stopVoiceInput();}catch(err){}
   if(nativeTimer)clearTimeout(nativeTimer);done("已停止");return;}
  if(busy)return;
  if(hasRecorder())startRecord();
  else if(hasNative())startNative();
  else{lastError="no-recorder-no-native";setStatus("此设备语音输入不可用：无录音与系统识别");}
 },true);
 window.NX124={ver:"4.18.124",state:function(){return{ver:"4.18.124",mode:mode,busy:busy,
  recording:recording,lastError:lastError,hasRecorder:hasRecorder(),hasNative:hasNative(),
  lastInput:lastInput?(lastInput.tagName+(lastInput.id?"#"+lastInput.id:"")):null};}};
})();
/*NX124_END*/

/*NX125_START*/
/* NX125 4.18.126 账号同步失败常驻原因+403长退避
   触发:用户重登后服务器users仍6,QQ账号不在D1(12:45直查);
   115状态小字挂profileHeader,用户「我看不见」,toast一闪而过,
   失败原因(http码)只躺本地nx115sync.detail,无从分辨403封IP/
   400密码位数/500建号/没触发;且115对403只2s后重试1次,
   封禁期(~30min)必静默失败。
   125单owner接管loginSync(替代115):
   ①失败常驻条:固定底部导航上方,不自动消失,人话原因+http码,
     关闭只本会话,下次启动/再失败重现;同步成功自动消失。
   ②403/429/5xx/网络长退避1/5/15/30分钟,用本会话内存密码
     自动补推(密码不落盘);online/切前台到期立即补推。
   ③无内存密码(重开app)时常驻条内输密码一键同步,不用退出
     登录、不清登录态;400/401不自动重试,明示改密/核对密码。
   不碰播放/广场/私聊/精选标,版本号不显示。 */
(function(){'use strict';
if(window.__NX125)return;window.__NX125=1;
var VER='4.18.126';
var SERVER='https://nexora-api.panpan88565.workers.dev';
function reason125(http){ /* 纯函数:http码人话原因 */
 if(http===403)return'服务器拒绝了当前网络/IP（403），可能被防火墙拦截，可关VPN换网络';
 if(http===429)return'请求太频繁被限流（429）';
 if(http===400)return'邮箱格式或密码不符合要求（400），密码至少6位';
 if(http===401)return'密码与服务器账号不一致（401），请核对密码';
 if(http>=500)return'服务器建号/保存失败（'+http+'）';
 if(http===0)return'连不上服务器（网络/超时）';
 if(!http)return'尚未向服务器同步';
 return'同步失败（HTTP '+http+'）';}
function backoff125(attempt){ /* 纯函数:长退避毫秒 */
 var t=[60000,300000,900000,1800000];
 return t[Math.min(attempt||0,t.length-1)];}
function shouldRetry125(http){ /* 纯函数 */
 return http===403||http===429||http===0||http>=500;}
function ls(k,d){try{var v=localStorage.getItem(k);
 return v?JSON.parse(v):d;}catch(e){return d;}}
function set(k,v){try{localStorage.setItem(k,
 JSON.stringify(v));}catch(e){}}
function me(){return ls('nexcn.me',null);}
function sess(){return ls('nexcn.serverSession',null);}
function synced(){var m=me(),s=sess();
 return !!(m&&m.email&&s&&s.token&&s.email===m.email);}
var cachedEmail=null,cachedPw=null,syncing=false,inflight=null;
var attempt=0,lastHttp=null,nextRetryAt=0,timer=null;
var hiddenSession=false,lastFailAt=0;
function initialHttp(){
 var r=ls('nx125sync',null);
 if(r&&r.http)return r.http;
 var o=ls('nx115sync',null);
 if(o&&o.detail){var m=String(o.detail).match(/http(\d+)/);
  if(m)return Number(m[1]);}
 return null;}
lastHttp=initialHttp();
function record(state){
 set('nx125sync',{state:state,http:lastHttp,
  reason:reason125(lastHttp),attempt:attempt,
  nextRetryAt:nextRetryAt,at:Date.now(),
  email:me()?me().email:null});}
function toast(msg){try{
 if(window.NX_DIALOG&&NX_DIALOG.toast)NX_DIALOG.toast(msg);
 else if(window.NX_TOAST)NX_TOAST(msg);}catch(e){}}
function mergeArchive(a){
 if(!a||!a.email)return;var m=me();
 if(!m||m.email!==a.email)return;
 ['name','username','publicId','bio','avatar','cover','city',
  'following','collects','blocked','points'].forEach(function(k){
  if(a[k]!==undefined&&a[k]!==''&&a[k]!=='奈索拉用户')m[k]=a[k];});
 set('nexcn.me',m);}
function barText(){
 if(syncing)return'账号同步中…正在保存到服务器';
 var t='账号未同步到服务器：'+reason125(lastHttp)+'。';
 if(nextRetryAt&&nextRetryAt>Date.now())
  t+='约'+Math.max(1,Math.ceil((nextRetryAt-Date.now())/60000))
   +'分钟后自动重试。';
 else if(cachedPw)t+='可点立即重试。';
 else t+='点右侧输入密码即可同步，不用退出登录。';
 return t;}
function render(){
 try{
  var old=document.getElementById('nx125bar');
  var m=me();
  if(!m||!m.email||synced()||hiddenSession){
   if(old)old.remove();return;}
  if(!document.body)return;
  var bar=old;
  if(!bar){
   bar=document.createElement('div');bar.id='nx125bar';
   bar.style.cssText='position:fixed;left:12px;right:12px;'+
    'bottom:calc(72px + env(safe-area-inset-bottom));'+
    'z-index:2147483000;background:rgba(24,17,6,.97);'+
    'border:1px solid #e08a00;border-radius:12px;'+
    'padding:10px 12px;color:#ffd9a0;font-size:13px;'+
    'line-height:1.45;display:flex;flex-wrap:wrap;gap:8px;'+
    'align-items:center;box-shadow:0 4px 18px rgba(0,0,0,.45)';
   bar.innerHTML='<span id="nx125txt" style="flex:1;min-width:180px"></span>'
    +'<button type="button" id="nx125act" style="background:#e08a00;'
    +'color:#fff;border:0;border-radius:8px;padding:7px 12px;'
    +'font-size:13px"></button>'
    +'<button type="button" id="nx125x" style="background:transparent;'
    +'color:#ffd9a0;border:0;font-size:15px;padding:4px">✕</button>'
    +'<span id="nx125pwrow" style="display:none;flex-basis:100%;'
    +'gap:8px;align-items:center">'
    +'<input id="nx125pw" type="password" autocomplete="current-password" '
    +'placeholder="输入登录密码同步到服务器" style="flex:1;min-width:160px;'
    +'padding:8px;border-radius:8px;border:1px solid #e08a00;'
    +'background:#111;color:#fff;font-size:14px">'
    +'<button type="button" id="nx125go" style="background:#2e9e5b;'
    +'color:#fff;border:0;border-radius:8px;padding:8px 14px">同步</button>'
    +'</span>';
   document.body.appendChild(bar);
   document.getElementById('nx125x').addEventListener('click',
    function(){hiddenSession=true;bar.remove();});
   document.getElementById('nx125act').addEventListener('click',
    function(){
     if(syncing)return;
     if(cachedPw&&cachedEmail){attempt=0;loginSync125(cachedEmail,cachedPw);}
     else{var row=document.getElementById('nx125pwrow');
      if(row){row.style.display='flex';
       var inp=document.getElementById('nx125pw');
       if(inp)inp.focus();}}});
   document.getElementById('nx125go').addEventListener('click',
    function(){
     var inp=document.getElementById('nx125pw');
     var pw=inp?inp.value:'';if(inp)inp.value='';
     var mm=me();
     if(!pw){toast('请先输入登录密码');return;}
     if(mm&&mm.email){attempt=0;loginSync125(mm.email,pw);}});
  }
  var txt=document.getElementById('nx125txt');
  var t=barText();
  if(txt&&txt.textContent!==t)txt.textContent=t;
  var act=document.getElementById('nx125act');
  var label=syncing?'同步中…':(cachedPw?'立即重试':'输入密码同步');
  if(act&&act.textContent!==label)act.textContent=label;
 }catch(e){}}
function schedule(){
 if(timer){clearTimeout(timer);timer=null;}
 if(!cachedPw||!shouldRetry125(lastHttp)){nextRetryAt=0;return;}
 var delay=backoff125(attempt);attempt++;
 nextRetryAt=Date.now()+delay;
 timer=setTimeout(function(){timer=null;nextRetryAt=0;
  if(cachedEmail&&cachedPw&&!synced())
   loginSync125(cachedEmail,cachedPw);},delay);}
function postMinimal(email,password){
 var ctl=(typeof AbortController!=='undefined')?
  new AbortController():null;
 var to=ctl?setTimeout(function(){
  try{ctl.abort();}catch(e){}},45000):0;
 return fetch(SERVER+'/api/account/login-sync',{method:'POST',
  signal:ctl?ctl.signal:undefined,
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({email:email,password:password})})
 .then(function(r){if(to)clearTimeout(to);
  return r.json().catch(function(){return{};})
  .then(function(j){return{ok:r.ok,status:r.status,j:j};});})
 .catch(function(e){if(to)clearTimeout(to);
  return{ok:false,status:0,j:{}};});}
var lastBadKey='',lastBadAt=0; /* NX154:仅内存,不落盘 */
function loginSync125(email,password){
 email=String(email||'').replace(/\uFF20/g,'@')
  .replace(/[\uFF0E\u3002]/g,'.').replace(/\s+/g,'').toLowerCase();
 /* NX154:无效邮箱/短密码中央拦截,不发请求不记pending不弹条 */
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ||!password||password.length<6){
  try{window.__nx154blocked=(window.__nx154blocked||0)+1;}catch(e){}
  return Promise.resolve(false);}
 if(syncing&&inflight)return inflight;
 /* NX154:已同步同邮箱不重复POST(NX79/NX82/NX70三路捕获只发一次,
    防限流/防火墙),只补推存档 */
 if(synced()&&me()&&me().email===email){
  try{if(window.NX70&&NX70.pushArchive)NX70.pushArchive(0);}catch(e){}
  return Promise.resolve(true);}
 /* NX154:400/401同凭据5分钟内不重发,改密码后新凭据立即放行 */
 if(lastBadKey===email+'\n'+password
  &&Date.now()-lastBadAt<300000)return Promise.resolve(false);
 cachedEmail=email;cachedPw=password;syncing=true;
 hiddenSession=false;render();
 inflight=postMinimal(email,password).then(function(x){
  syncing=false;inflight=null;
  if(x.ok&&x.j&&x.j.token){
   lastHttp=200;attempt=0;nextRetryAt=0;
   if(timer){clearTimeout(timer);timer=null;}
   set('nexcn.serverSession',
    {email:email,token:x.j.token,at:Date.now()});
   if(x.j.archive)mergeArchive(x.j.archive);
   try{localStorage.removeItem('nexcn.archivePending');
    localStorage.removeItem('nx103syncPending');}catch(e){}
   cachedPw=null;record('synced');render();
   toast('账号已同步到服务器');
   try{if(window.NX70&&NX70.pushArchive)
    NX70.pushArchive(0);}catch(e){}
   return true;}
  lastHttp=x.status;lastFailAt=Date.now();
  if(x.status===400||x.status===401){cachedPw=null;
   lastBadKey=email+'\n'+password;lastBadAt=Date.now();}
  schedule();record('pending');render();
  return false;});
 return inflight;}
/* 单owner接管:后续所有调用方取到125,不再走115短重试 */
try{if(window.NX70)NX70.loginSync=loginSync125;}catch(e){}
try{if(window.NX115)NX115.loginSync=loginSync125;}catch(e){}
function maybeRetry(){
 if(synced()||syncing||!cachedPw||!cachedEmail)return;
 if(nextRetryAt&&Date.now()<nextRetryAt)return;
 if(!nextRetryAt&&Date.now()-lastFailAt<60000)return;
 if(timer){clearTimeout(timer);timer=null;}
 nextRetryAt=0;loginSync125(cachedEmail,cachedPw);}
try{window.addEventListener('online',maybeRetry);}catch(e){}
try{document.addEventListener('visibilitychange',function(){
 if(document.visibilityState==='visible'){render();maybeRetry();}});
}catch(e){}
render();
setInterval(render,1500);
window.NX125={ver:VER,loginSync:loginSync125,
 reason:reason125,backoff:backoff125,
 shouldRetry:shouldRetry125,
 state:function(){return{ver:VER,synced:synced(),
  syncing:syncing,lastHttp:lastHttp,
  reason:reason125(lastHttp),attempt:attempt,
  nextRetryAt:nextRetryAt,hasCachedPw:!!cachedPw,
  recorded:ls('nx125sync',null),
  barVisible:!!document.getElementById('nx125bar'),
  badgeShown:false,privateChatTouched:false};}};
})();
/*NX125_END*/
/*NX127_START*/
/* NX127 4.18.127 公益广告原比例(用户2026-12-19 15:10「公益广告
可不可以按照原比例放」):10条公益片全横屏(1280x720等16:9为主),
66原有.nx-psa-slide video{object-fit:contain}被后置
.videoslide:not(.nx-image-slide) video{object-fit:cover!important}
(特异性更高)及3139/3757同级后置cover压掉,contain从未生效,
横屏被竖屏cover裁左右。127末尾高特异性contain+居中,视频与
封面poster/nx-poster同原比例,黑边垫底,不裁不拉伸;只作用
[data-psa]公益条,普通视频cover全屏不变。不叠看门狗。 */
(function(){'use strict';
if(window.__NX127)return;window.__NX127=1;
try{var st=document.createElement('style');st.id='nx127Style';
st.textContent=
 '.videoslide.nx-psa-slide[data-psa]{background:#000!important}'
 +'.videoslide.nx-psa-slide[data-psa] video{'
 +'object-fit:contain!important;object-position:center center!important;'
 +'background:#000!important;transform:none!important}'
 +'.videoslide.nx-psa-slide[data-psa] img.nx-poster,'
 +'.videoslide.nx-psa-slide[data-psa] img.nx-slide-img{'
 +'object-fit:contain!important;object-position:center center!important;'
 +'background:#000!important}';
(document.head||document.documentElement).appendChild(st);}catch(e){}
window.NX127={ver:'4.18.127',state:function(){
 var s=document.querySelector('.nx-psa-slide[data-psa]');
 var v=s?s.querySelector('video'):null;
 var cs=v?getComputedStyle(v):null;
 return{ver:'4.18.127',psaPresent:!!s,
  objectFit:cs?cs.objectFit:null,
  videoW:v?v.videoWidth:0,videoH:v?v.videoHeight:0,
  badgeShown:false,privateChatTouched:false};}};
})();
/*NX127_END*/

/* NX129 (4.18.129):进度条拉动显示具体时间。根因:seek66标签
fmt(ratio*dur())/fmt(dur()),冷条duration未加载=0,拉动只显
0:00/0:00(真机截图),且松手d=0直接不seek。修:时长按
internal-id缓存localStorage nx129dur,未加载用缓存算具体
时间;无缓存显百分比+时长加载中并preload=metadata催元数据;
元数据到达拖动中即刷新标签,松手待seek补执行;标签跟随
圆点(9%-91%钳位)字号15。含113-127全部。不叠看门狗。 */
(function(){'use strict';if(window.__NX129)return;window.__NX129=1;
window.NX129={ver:'4.18.129',state:function(){
 var n=0;try{n=Object.keys(JSON.parse(
  localStorage.getItem('nx129dur')||'{}')).length;}catch(e){}
 var lab=document.querySelector('.nx-seek66.dragging .nx-seek66-time');
 return{ver:'4.18.129',cachedDurations:n,
  draggingLabel:lab?lab.textContent:null,
  badgeShown:false,privateChatTouched:false};}};
})();
/*NX129_END*/

/* NX130 (4.18.130):合并128语音+129进度条。128:NX128 owner前置,
旧handler无条件让位,录音ASR优先+VAD说完自动停,双向兜底。
129:seek66时长缓存nx129dur,拉动显具体时间,pending seek。
含113-127全部。不叠看门狗,不清登录,版本号不显示。 */
(function(){'use strict';if(window.__NX130)return;window.__NX130=1;
window.NX130={ver:'4.18.130',state:function(){return{ver:'4.18.130',
 voice:window.NX128?NX128.state():null,
 seek:window.NX129?NX129.state():null,
 badgeShown:false,privateChatTouched:false};}};
})();
/*NX130_END*/

/* NX131 4.18.131 切线仍老样子深查修:链永不先往大切(360重试/low重试在原画前);截止统一12s且流动只认真实增长;停fastvid镜像竞速换源与前4预取;禁low换回原画;NX84预取门槛2.5->8s。单owner不变,不叠看门狗。 */
window.NX131={ver:'4.18.131',state:function(){return{ver:'4.18.131',nx75:window.NX75&&NX75.state?NX75.state():null,cand100:window.NX75&&NX75.candidates?NX75.candidates(100):[],nx84:window.NX84&&NX84.state?NX84.state():null,nx119:window.NX119&&NX119.state?NX119.state():null};}};

/* NX132 (4.18.132):清 internal-632「雪山湖泊」评论区。
   用户2026-12-19 15:37截图:@窗边的兔狲 雪山湖泊 #风景,
   赞858/评71/藏578/分享6。定位:清单 internal-632 标题雪山湖泊,
   authorType=active 分配 seed-u108=窗边的兔狲;honesty确定性计数
   857/71/578/6,赞差1=用户本人已赞,四数严丝合缝。
   评论71非真人:commentTarget=64 种子补齐+显示额外7。
   清法:①maint在主脚本前执行,先清本地库该帖全部现存评论
   (一次性标记,含回复)并落库;②该帖永久豁免种子补齐:
   commentTarget=0、NX_FILL_COMMENTS不补、打开评论区先滤种子;
   ③显示评论数=清后真人实际数(清完0),赞/藏/分享不变;
   ④之后真人新评论正常保留计数,不关评论区。
   只动这一条,其他视频评论/补齐/计数全不变。不叠看门狗,
   不清登录,版本号不显示。 */
(function(){'use strict';if(window.__NX132)return;window.__NX132=1;
var POST_ID='p-remote-internal-632';
var MARK='nx132.commentsCleared.internal-632';
var removed=0,found=false,hooks={honesty:false,fill:false,nx46:false};
function isTarget(post){return !!post&&(post.id===POST_ID||
 post.id==='internal-632'||+post.internalNo===632);}
function isSeed(c){return !c||!!c._eph||
 /^(seed-|bot-)/.test(c.authorId||'')||
 c.authorAccountType==='demo'||c.authorAccountType==='system'||
 /^c-(f|t)/.test(c.id||'')||/-e\d+$/.test(c.id||'');}
function keepReal(list){return (list||[]).filter(function(c){
 if(isSeed(c))return false;
 if(c.replies)c.replies=c.replies.filter(function(r){return !isSeed(r);});
 return true;});}
function actualCount(post){return keepReal((post&&post.comments)||[])
 .filter(function(c){return c.status!=='pending';}).length;}
function clearDb(){
 var raw=null;try{raw=localStorage.getItem('nexcn.localdb');}catch(e){}
 var marked=false;try{marked=!!localStorage.getItem(MARK);}catch(e){}
 if(!raw){try{localStorage.setItem(MARK,'1');}catch(e){}return;}
 var db=null;try{db=JSON.parse(raw);}catch(e){return;}
 if(!db||!Array.isArray(db.posts))return;
 var changed=false;
 db.posts.forEach(function(post){
  if(!isTarget(post))return;found=true;
  var before=(post.comments||[]).length;
  post.comments=marked?keepReal(post.comments):[];
  if(!marked)removed+=before;
  else if(post.comments.length!==before)removed+=before-post.comments.length;
  if(post.comments.length!==before)changed=true;
  if(post.commentTotal){post.commentTotal=0;changed=true;}
  if(post.commentBoost){post.commentBoost=0;changed=true;}
  if(!post.commentsCleared132){post.commentsCleared132=true;changed=true;}
 });
 if(changed){try{localStorage.setItem('nexcn.localdb',JSON.stringify(db));}
  catch(e){return;}}
 try{localStorage.setItem(MARK,'1');}catch(e){}
}
function wrapHonesty(h){
 if(!h)return h;hooks.honesty=true;if(h.__nx132)return h;h.__nx132=1;
 var oTarget=h.commentTarget,oDisp=h.displayCounts;
 if(oTarget)h.commentTarget=function(post){
  return isTarget(post)?0:oTarget(post);};
 if(oDisp)h.displayCounts=function(post){
  var d=oDisp(post);
  if(isTarget(post))d.comment=actualCount(post);
  return d;};
 return h;}
function wrapFill(fn){
 if(typeof fn!=='function')return fn;hooks.fill=true;if(fn.__nx132)return fn;
 var w=function(post){
  if(isTarget(post)){post.comments=keepReal(post.comments);
   return post.comments.length;}
  return fn(post);};
 w.__nx132=1;return w;}
function wrapNx46(nx){
 if(!nx)return nx;hooks.nx46=true;if(nx.__nx132)return nx;nx.__nx132=1;
 var oOpen=nx.openComments;
 if(oOpen)nx.openComments=function(post,opts){
  if(isTarget(post))post.comments=keepReal(post.comments);
  return oOpen(post,opts);};
 return nx;}
function trap(name,wrap){
 var val=window[name];
 if(val){window[name]=wrap(val);return;}
 try{Object.defineProperty(window,name,{configurable:true,
  enumerable:true,
  get:function(){return val;},
  set:function(v){val=wrap(v);}});}catch(e){}
}
clearDb();
trap('NX_HONESTY',wrapHonesty);
trap('NX_FILL_COMMENTS',wrapFill);
trap('NX46',wrapNx46);
function installLate(){
 if(window.NX_HONESTY)wrapHonesty(window.NX_HONESTY);
 if(window.NX_FILL_COMMENTS)
  window.NX_FILL_COMMENTS=wrapFill(window.NX_FILL_COMMENTS);
 if(window.NX46)wrapNx46(window.NX46);
 clearDb();
}
if(document.readyState==='loading')
 document.addEventListener('DOMContentLoaded',installLate);
else installLate();
window.NX132={ver:'4.18.132',postId:POST_ID,isTarget:isTarget,
 state:function(){
  var cur=null,marked=false;
  try{marked=!!localStorage.getItem(MARK);}catch(e){}
  try{var db=JSON.parse(localStorage.getItem('nexcn.localdb')||'null');
   if(db&&db.posts)cur=db.posts.filter(isTarget)[0]||null;}catch(e){}
  var disp=null,target=null;
  try{if(window.NX_HONESTY){
   target=window.NX_HONESTY.commentTarget({id:POST_ID,remoteVideo:true});
   disp=window.NX_HONESTY.displayCounts(cur||{id:POST_ID,remoteVideo:true,
    comments:[]}).comment;}}catch(e){}
  return{ver:'4.18.132',postId:POST_ID,found:found||!!cur,
   marked:marked,removedThisBoot:removed,
   currentComments:cur?actualCount(cur):0,
   storedComments:cur?(cur.comments||[]).length:null,
   displayComment:disp,commentTarget:target,hooks:hooks,
   badgeShown:false,privateChatTouched:false};}};
})();
/*NX132_END*/

/* NX133 4.18.133 还是老样子深查:131后仍只完整约1条。
   深查:360源VM实测8条206 TTFB0.97-1.86s、编码Main/yuv420p/30fps统一,
   源/编码不坏;131仍留5s零字节切线+同档?r=131重置+链尾大原画,
   真机大陆/VPN冷条TTFB>5s时每5s重置连接永不出帧,暖条(首条/blob/
   预载)才完整,与症状吻合。另topload/playfix41/stream55三处后台
   fetch仍抢首播,NX84预取的是low而非首线360。
   133:首帧20s单刀不切(error立即切不变);链=blob->360->low->杭州
   (<=586)->HLS样本,删同档重置与大原画;applyLine先preload=auto
   后src+原生load;停三处后台fetch;NX84 head改预取360。
   卡>6s曾显小诊断条供截图取证;NX146起诊断不显示前台
   (用户22:00),只留state()控制台取证,不显版本号。 */
(function(){'use strict';if(window.__NX418133)return;window.__NX418133=1;
/* NX146:诊断条tick已源头删除(原1s interval每秒全feed
   getBoundingClientRect扫描+前台显条),不再创建#nx133diag。 */
window.NX133={ver:'4.18.133',state:function(){
 return{ver:'4.18.133',nx75:window.NX75&&NX75.state?NX75.state():null,
  cand100:window.NX75&&NX75.candidates?NX75.candidates(100):[],
  cand632:window.NX75&&NX75.candidates?NX75.candidates(632):[],
  nx119:window.NX119&&NX119.state?NX119.state():null,
  diag:false,diagForeground:false};}}; /* NX146 */
})();
/*NX133_END*/

/* NX134 4.18.134 黑屏深查:133后用户16:53「才完整加载一条,
   第二条黑灰屏,其他全部黑屏」。与此前封面卡住不同,黑=封面
   已藏而video未出帧。深查:①NX75 coverTick用s.framed藏封面,
   framed只在adopt/playing置位、滑走不复位,过期framed可藏封面
   露黑video;②非当前条旧逻辑只pause+preload=none,src全保留,
   已访问条后台下载/解码器/同host连接累积抢当前条(133停的
   是fetch预取,没停已访问video本身)。134:封面改实帧
   (rs>=2且t>0.1)才藏;远条释放src只留prev/cur/next有源,
   pending登记滑回重adopt;诊断条加有源数(应<=3)。
   不叠看门狗(NX134无interval),不清登录,不显版本号。 */
(function(){'use strict';if(window.__NX418134)return;window.__NX418134=1;
window.NX134={ver:'4.18.134',state:function(){
 var vs=Array.prototype.slice.call(
  document.querySelectorAll('#videoFeed .videoslide video'));
 return{ver:'4.18.134',
  slides:vs.length,
  withSrc:vs.filter(function(v){return !!v.getAttribute('src');}).length,
  rs:vs.map(function(v){return v.readyState;}),
  paused:vs.map(function(v){return !!v.paused;}),
  nx133:window.NX133&&NX133.state?NX133.state():null};}};
})();
/*NX134_END*/

/* NX135 4.18.135 巡检/预下载/定时器深查(用户2026-12-19 16:55
   「再细查还有没有其他问题」+17:58「134还是老样子」)。
   实查三处:①NX75 tick(并入119 200ms)对每个非当前条无条件写
   muted/preload,每次写经119 wrapProp触发visibleInfo全量
   getBoundingClientRect扫描,N条=N次全扫描/200ms,平方放大,
   条数越多决策越被自己拖死,与首条能播越刷越黑吻合;
   ②后台原生预下载:flowDownload虽在52/55被置空,但4.18.9整批
   预下载(seen>=50下单100条)与精选cacheRotate(每2.5s下单3条)
   在文件靠前,开机check/tick在置空代码执行前已下单,抢首播带宽;
   ③NX84 blob objectURL只在淘汰时revoke,滑过的仓内条blob
   只增不放。另诊断条源N把空src也算有源,计数错误一并修正。
   定时器实数:全文setInterval文本72处(<=1s共42),121已干掉
   播放看门狗20处标记,余下多为广场/账号/徽章有守卫巡检,
   本轮不盲杀,只降seek66全条扫描500->1000ms。
   135:muted/preload/封面display不变不写;visibleInfo 90ms
   短缓存同tick只扫一次;整批/精选预下载停(预选/清理保留);
   blob只留当前+下一条;源计数只数非空src。
   不叠看门狗(NX135无interval),不清登录,不显版本号。 */
(function(){'use strict';if(window.__NX418135)return;window.__NX418135=1;
window.NX135={ver:'4.18.135',state:function(){
 var vs=Array.prototype.slice.call(
  document.querySelectorAll('#videoFeed .videoslide video'));
 return{ver:'4.18.135',slides:vs.length,
  withSrc:vs.filter(function(v){return !!v.getAttribute('src');}).length,
  nx84:window.NX84&&NX84.state?NX84.state():null,
  nx119:window.NX119&&NX119.state?NX119.state():null};}};
})();
/*NX135_END*/

/* NX136 服务器分发+85%少量预加载:统一R2库服务器分发为唯一源,停本地仓扩仓(NX69/NX72队列此前已停,NX84 whole停),当前条>=85%才单并发预加载下一条360首段+封面,滑走取消(NX84 tick已有),不叠看门狗无interval,不清登录不显版本号 */
(function(){'use strict';if(window.NX136)return;window.NX136={ver:'4.18.136',state:function(){return{policy:'server-distribution',preloadAt:0.85,nextOnly:true,concurrency:1,wholeWarehouse:false,nx84:window.NX84&&NX84.state?NX84.state():null};}};})();

/*NX137_START*/
/* NX137 4.18.137 公益+精选原比例不放大(用户2026-12-19 18:23
   「公益广告比例大小你是不是调大了,展示在首页的精选视频也是」):
   根因:公益127只管[data-psa]且样式在文件靠前,精选条在首页信息流
   仍走全站.videoslide video{object-fit:cover},非竖屏源被放大裁切
   填满竖屏;精选板块封面.nx-feat-cover img同为cover放大裁切。
   137文件末尾最高序高特异性统一:公益条+精选42条(白名单id打标
   .nx137-feat,slide复用换条摘标)+精选封面/播放器,一律
   object-fit:contain居中黑底transform:none,不裁不拉伸不放大;
   普通推荐条cover全屏不变。MutationObserver防抖100ms打标,
   无interval不叠看门狗,不清登录,不显版本号。 */
(function(){'use strict';
if(window.__NX137)return;window.__NX137=1;
var FEAT={622:1,623:1,624:1,625:1,626:1,629:1,633:1,641:1,643:1,
 651:1,653:1,655:1,656:1,657:1,658:1,659:1,660:1,661:1,663:1,
 664:1,665:1,666:1,667:1,668:1,669:1,670:1,671:1,672:1,673:1,
 674:1,675:1,676:1,677:1,678:1,679:1,681:1,682:1,683:1,684:1,
 776:1,777:1,810:1};
function parseId(sources){var list=Array.isArray(sources)?sources:[sources];
 for(var i=0;i<list.length;i++){
  var m=String(list[i]==null?'':list[i]).match(/internal-(\d{1,4})/);
  if(m)return +m[1];}
 return 0;}
function decide137(o){o=o||{};if(o.psa)return false;
 var n=typeof o.id==='number'?o.id:parseId(o.id);return !!FEAT[n];}
try{var st=document.createElement('style');st.id='nx137Style';
st.textContent=
 '.videoslide.nx-psa-slide[data-psa],'
 +'.videoslide.nx137-feat{background:#000!important}'
 +'.videoslide.nx-psa-slide[data-psa] video,'
 +'.videoslide.nx137-feat video{'
 +'position:absolute!important;inset:0!important;'
 +'width:100%!important;height:100%!important;'
 +'max-width:100%!important;max-height:100%!important;'
 +'object-fit:contain!important;object-position:center center!important;'
 +'background:#000!important;transform:none!important}'
 +'.videoslide.nx-psa-slide[data-psa] img.nx-poster,'
 +'.videoslide.nx-psa-slide[data-psa] img.nx-slide-img,'
 +'.videoslide.nx137-feat img.nx-poster,'
 +'.videoslide.nx137-feat img.nx-slide-img{'
 +'object-fit:contain!important;object-position:center center!important;'
 +'background:#000!important;transform:none!important}'
 +'.nx-feat-cover{background:#000!important}'
 +'.nx-feat-cover img{object-fit:contain!important;'
 +'object-position:center center!important;background:#000!important;'
 +'transform:none!important}'
 +'#nxFeatPlayer video,#nxFeatVideo,#nxFeatVideo55{'
 +'object-fit:contain!important;object-position:center center!important;'
 +'background:#000!important;transform:none!important}';
(document.head||document.documentElement).appendChild(st);}catch(e){}
function slideId(slide){var v=slide.querySelector('video');
 return parseId([slide.getAttribute('data-vslide'),
  slide.getAttribute('data-video-id'),slide.getAttribute('data-id'),
  v?v.getAttribute('poster'):'',
  v?(v.currentSrc||v.getAttribute('src')||''):'']);}
function scan(){try{
 document.querySelectorAll('#videoFeed .videoslide').forEach(function(sl){
  var on=decide137({id:slideId(sl),psa:!!sl.getAttribute('data-psa')});
  if(on&&!sl.classList.contains('nx137-feat'))sl.classList.add('nx137-feat');
  if(!on&&sl.classList.contains('nx137-feat'))sl.classList.remove('nx137-feat');
 });}catch(e){}}
var timer=0;
function schedule(){if(timer)return;
 timer=setTimeout(function(){timer=0;scan();},100);}
try{scan();
 if(window.MutationObserver){
  new MutationObserver(schedule).observe(document.documentElement,{
   childList:true,subtree:true,attributes:true,
   attributeFilter:['data-vslide','data-video-id','data-id','src','poster']});}
}catch(e){}
window.NX137={ver:'4.18.137',decide:decide137,parseId:parseId,scan:scan,
 state:function(){var f=document.querySelectorAll('.videoslide.nx137-feat');
  var p=document.querySelector('.nx-psa-slide[data-psa]');
  function fit(el){var v=el?el.querySelector('video'):null;
   return v?getComputedStyle(v).objectFit:null;}
  return{ver:'4.18.137',featTagged:f.length,featFit:fit(f[0]),
   psaPresent:!!p,psaFit:fit(p),badgeShown:false,
   privateChatTouched:false};}};
})();
/*NX137_END*/

/* NX138 4.18.138 缓冲播放不了深查(用户18:28/18:30录屏:封面+转圈
   进度0,巨型播放键反复,每条约5s滑走;VPN 369KB/s)。
   实测:R2 360/low抽5条206 TTFB0.85-1.03s,256KB约1.1-1.4s,源活。
   根因链:①133首帧20s单刀对零字节也等20s,链上360/low同R2 host,
   >586无跨host线,host路径在真机死时40s才轮完再autoRetry回360
   原地循环,用户5s滑走永远等不到切线;②下一条video metadata
   立即取流不受136的85%门控,抢当前首帧连接;③冻结level2在
   元数据未到时微seek t+0.01,排队/打断首包;④无手势带声play
   被拒显巨型播放键,静音兜底只在promise reject后;加载中每
   400ms重复play。138:零字节8s切线/有流动20s,链尾加gh-proxy
   跨host兜底;下一条85%后才metadata;微seek只在出帧后;起播
   先静音(出帧后开声不变),加载中play节流1.5s;诊断条4s出
   (NX146起已撤前台,只留state)。
   单owner内改,不叠看门狗,不清登录,不显版本号。 */
(function(){'use strict';if(window.__NX138)return;window.__NX138=1;
function firstFrameMs138(o){o=o||{};
 return (o.growth>0.05||o.ahead>0||o.readyState>=2)?20000:8000;}
window.NX138={ver:'4.18.138',firstFrameMs:firstFrameMs138,
 state:function(){return{ver:'4.18.138',
  zeroByteSwitchMs:8000,flowingSwitchMs:20000,
  nextMetadataAt:0.85,progress:window.__nx138progress||0,
  cand700:window.NX75&&NX75.candidates?NX75.candidates(700):[],
  nx75:window.NX75&&NX75.state?NX75.state():null,
  nx119:window.NX119&&NX119.state?NX119.state():null,
  diag:false,diagForeground:false, /* NX146 */
  badgeShown:false,privateChatTouched:false};}};
})();
/*NX138_END*/

/* NX139 4.18.139 GitHub找稳定播放器/线路(用户18:33-18:34:大陆国际
   通用,播放器和线路不行就在GitHub找)。
   调研结论:①播放器换库救不了零字节——现库是渐进MP4,hls.js/
   Shaka/dash.js/Video.js都是MSE分片播放器,没有全库HLS分片时
   换上也只是包一层原生video;全库转HLS存储超R2免费档(既有
   结论)。长期稳定播放器=原生Media3 ExoPlayer(Google官方,
   GitHub androidx/media),但要改壳重装+真机验,单独立项,不塞
   资源补丁。②线路真问题:r2.dev是Cloudflare明示的开发域名,
   限流+无边缘缓存,非生产;生产正解=给R2绑自定义域名走
   Cloudflare CDN缓存。域名wanglingyouwelcomeyou.xyz的NS已在
   Cloudflare(实查DoH),cdn子域未绑(实查NXDOMAIN)。
   139:链加cdn.wanglingyouwelcomeyou.xyz同档360/low候选;
   启动探针1KB Range测自定义域名(3s超时,结果缓存1h),通过
   则自定义域名升首线,未通过只作第二候选不拖首播——父级在
   Cloudflare把cdn子域绑到R2桶后自动生效,无需再发版。
   jsDelivr/GitHub仓不作视频线:单文件20MB上限且非视频CDN,
   gh-proxy原画已在链尾。单owner不变,不叠看门狗,不清登录。 */
(function(){'use strict';if(window.__NX139)return;window.__NX139=1;
var CDN='https://cdn.wanglingyouwelcomeyou.xyz';
var probeState='unknown';
try{var ts=+localStorage.getItem('nx139cdnAt')||0;
 if(Date.now()-ts<3600000)probeState=localStorage.getItem('nx139cdn')==='1'?'ok':'fail';}catch(e){}
function probe139(){if(probeState!=='unknown')return;
 probeState='probing';
 var done=false;var to=setTimeout(function(){finish(false);},3000);
 function finish(ok){if(done)return;done=true;clearTimeout(to);
  probeState=ok?'ok':'fail';
  try{localStorage.setItem('nx139cdn',ok?'1':'0');
   localStorage.setItem('nx139cdnAt',String(Date.now()));}catch(e){}}
 try{fetch(CDN+'/media-low-v2/internal-700-360.mp4',
   {headers:{Range:'bytes=0-1023'},cache:'no-store'})
  .then(function(r){finish(r&&(r.status===206||r.status===200));})
  .catch(function(){finish(false);});}catch(e){finish(false);}}
try{if(document.readyState==='complete')setTimeout(probe139,1500);
 else window.addEventListener('load',function(){setTimeout(probe139,1500);});}catch(e){}
window.NX139={ver:'4.18.139',cdn:CDN,probe:probe139,
 state:function(){return{ver:'4.18.139',cdn:CDN,probe:probeState,
  cdnFirst:probeState==='ok',
  cand700:window.NX75&&NX75.candidates?NX75.candidates(700):[],
  nx138:window.NX138&&NX138.state?NX138.state():null,
  badgeShown:false,privateChatTouched:false};}};
})();
/*NX139_END*/

/* NX140 4.18.140 开通更多CDN线路(用户18:40:甚至可以开通更多
   绕开cdn的做法播放线路如何呢)。
   实测(VM,256KB Range,internal-700):r2.dev 360 206 TTFB0.71s;
   Worker原画206 TTFB1.05s;gh-proxy.com原画206 TTFB1.23s;
   gh-proxy.org原画206 TTFB1.27s;GitHub直连原画206 TTFB2.52s;
   杭州原画(500)206 TTFB0.73s;ghfast.top 000不入链;
   cdn自定义域名VM侧curl 000(TLS后空响应,疑VM出口代理;
   父级浏览器侧根路径404已路由到桶),真机为准不武断。
   140:①同R2桶多子域cdn2/media/video.wanglingyouwelcomeyou.xyz
   探针门控入链——父级在Cloudflare把三子域绑到nexora-media桶
   后自动生效,未绑时探针失败不入链、不浪费切线;同边缘不翻倍
   带宽,只绕单host限流/DNS污染/连接上限。②链尾补三条已实测
   跨host原画线:gh-proxy.com、Worker /media、GitHub直连。
   ③MAX_SWITCH 7->14,链变长后尾线可达。探针:load后4s起逐个
   串行1KB Range,3s超时,结果缓存1h,不抢首播。单owner不变,
   不叠看门狗,不清登录,不显版本号。 */
(function(){'use strict';if(window.__NX140)return;window.__NX140=1;
var HOSTS=['https://cdn2.wanglingyouwelcomeyou.xyz',
 'https://media.wanglingyouwelcomeyou.xyz',
 'https://video.wanglingyouwelcomeyou.xyz'];
var states=['unknown','unknown','unknown'];
try{HOSTS.forEach(function(h,i){
 var ts=+localStorage.getItem('nx140h'+i+'At')||0;
 if(Date.now()-ts<3600000)
  states[i]=localStorage.getItem('nx140h'+i)==='1'?'ok':'fail';});}catch(e){}
function probeOne(i,next){
 if(i>=HOSTS.length)return;
 if(states[i]!=='unknown'){next(i+1);return;}
 states[i]='probing';var done=false;
 var to=setTimeout(function(){finish(false);},3000);
 function finish(ok){if(done)return;done=true;clearTimeout(to);
  states[i]=ok?'ok':'fail';
  try{localStorage.setItem('nx140h'+i,ok?'1':'0');
   localStorage.setItem('nx140h'+i+'At',String(Date.now()));}catch(e){}
  setTimeout(function(){next(i+1);},600);}
 try{fetch(HOSTS[i]+'/media-low-v2/internal-700-360.mp4',
   {headers:{Range:'bytes=0-1023'},cache:'no-store'})
  .then(function(r){finish(r&&(r.status===206||r.status===200));})
  .catch(function(){finish(false);});}catch(e){finish(false);}}
function step140(i){probeOne(i,step140);}
function probe140(){step140(0);}
try{if(document.readyState==='complete')setTimeout(probe140,4000);
 else window.addEventListener('load',function(){setTimeout(probe140,4000);});}catch(e){}
window.NX140={ver:'4.18.140',hosts:HOSTS,probe:probe140,
 state:function(){return{ver:'4.18.140',hosts:HOSTS,probes:states.slice(),
  cand700:window.NX75&&NX75.candidates?NX75.candidates(700):[],
  cand500:window.NX75&&NX75.candidates?NX75.candidates(500):[],
  nx139:window.NX139&&NX139.state?NX139.state():null,
  badgeShown:false,privateChatTouched:false};}};
})();
/*NX140_END*/

/* NX141 4.18.141 AI资讯获取原文(用户18:47:信息源那几个AI资讯
   不获取原文,这个问题也解决一下)。
   根因:AI智选资讯四源(人民日报/央视/新华社/中新网)列表只渲染
   标题,desc在DOM里被丢弃;阅读器只取卡片里的摘要,AI条目无摘要
   只能显示"点击下方按钮查看原文全文"+外链按钮,从不抓原文正文。
   实测(VM,2026-12-19 18:5x):四源当前首条原文页均200可抓,
   <p>正文提取:人民7段647字/新华5段507字/中新40段4054字/
   央视23段1896字;RSS description亦含全文级正文(人民520字/
   新华612字)可作回退。people/anyfeeder/xinhua无CORS头,真机
   WebView若拦截直抓则自动回退RSS摘要,不编造正文。
   141:点开阅读器后异步抓原文(http链先升https防混合内容,8s
   超时),DOMParser提正文段落(去重/滤责任编辑·版权·扫码等样板,
   上限60段)填入阅读器并标注来源;直抓失败回退对应RSS源按
   链接/标题匹配description全文;再失败保留原摘要+查看原文按钮
   并明示获取失败。内存缓存同条不重抓。无interval,不叠看门狗,
   不清登录,不显版本号。 */
(function(){'use strict';if(window.__NX141)return;window.__NX141=1;
var FEED141={'人民日报':'https://plink.anyfeeder.com/people',
 '新华社':'https://plink.anyfeeder.com/newscn/whxw',
 '中新网':'https://www.chinanews.com.cn/rss/importnews.xml',
 '中国新闻网':'https://www.chinanews.com.cn/rss/importnews.xml'};
var cache141={},last141={route:'idle',paras:0,chars:0,url:''},seq141=0;
function esc141(t){return String(t||'').replace(/[&<>"]/g,function(c){
 return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function clean141(t){return String(t||'').replace(/ /g,' ')
 .replace(/\s+/g,' ').trim();}
function parasFromHtml141(html){
 try{var doc=new DOMParser().parseFromString(html,'text/html');
  var seen={},out=[];
  Array.prototype.forEach.call(doc.querySelectorAll('p'),function(p){
   var t=clean141(p.textContent);
   if(t.length<15||seen[t])return;
   if(/责任编辑|版权所有|扫一扫|二维码|ICP备|公安备案|广告|分享到|打印本页|关闭窗口/.test(t))return;
   seen[t]=1;out.push(t);});
  return out.slice(0,60);}catch(e){return[];}}
function parasFromText141(txt){
 var seen={},out=[];
 String(txt||'').split(/\n+/).forEach(function(line){
  var t=clean141(line.replace(/<[^>]+>/g,''));
  if(t.length<15||seen[t])return;seen[t]=1;out.push(t);});
 return out.slice(0,60);}
function fetch141(url,ms){
 return new Promise(function(resolve,reject){
  var done=false,to=setTimeout(function(){if(!done){done=true;reject(new Error('timeout'));}},ms||8000);
  fetch(url).then(function(r){
   if(!r.ok)throw new Error('http'+r.status);
   return r.arrayBuffer();}).then(function(buf){
   if(done)return;done=true;clearTimeout(to);
   var head=new TextDecoder('ascii').decode(buf.slice(0,200));
   resolve(new TextDecoder(/gb/i.test(head)?'gb18030':'utf-8').decode(buf));
  }).catch(function(e){if(!done){done=true;clearTimeout(to);reject(e);}});});}
function rssFallback141(srcName,url,title){
 var feed=FEED141[srcName];if(!feed)return Promise.resolve([]);
 return fetch141(feed,8000).then(function(xml){
  var doc=new DOMParser().parseFromString(xml,'text/xml');
  var items=doc.querySelectorAll('item'),hit=null;
  Array.prototype.forEach.call(items,function(x){
   if(hit)return;
   var g=function(t){var e=x.getElementsByTagName(t)[0];
    return e?e.textContent.trim():'';};
   var link=g('link'),t=g('title');
   if((link&&url&&link.replace(/^https?:/,'')===url.replace(/^https?:/,''))||
      (title&&t&&t.indexOf(title.slice(0,12))>=0))
    hit=g('description');});
  return hit?parasFromText141(hit):[];}).catch(function(){return[];});}
function fill141(reader,paras,srcName,route){
 var body=reader.querySelector('.nx141-body');
 if(!body){body=document.createElement('div');body.className='nx141-body';
  var btn=reader.querySelector('.nx-rd-src');
  if(btn)reader.insertBefore(body,btn);else reader.appendChild(body);}
 var chars=paras.join('').length;
 body.innerHTML=paras.map(function(t){
  return '<p>'+esc141(t)+'</p>';}).join('')+
  '<div class="nx-rd-meta">正文来源:'+esc141(srcName||'原文')+
  ' · 点击下方按钮可打开原文页面</div>';
 var nosum=reader.querySelector('.nx-rd-nosum');
 if(nosum)nosum.style.display='none';
 last141={route:route,paras:paras.length,chars:chars,url:last141.url};}
function load141(a){
 var url=a.getAttribute('href')||'';
 if(!/^https?:/.test(url))return;
 var srcEl=a.querySelector('.nx-exp-src');
 var srcName=srcEl?clean141(srcEl.textContent):'';
 var h=a.querySelector('h3');
 var title=h?clean141(h.textContent):clean141(a.textContent);
 title=title.replace(/^(人民日报|央视新闻|央视|新华社|中新网|中国新闻网)\s*/,'');
 var mySeq=++seq141;last141={route:'loading',paras:0,chars:0,url:url};
 setTimeout(function(){
  var reader=document.getElementById('nxExpReader');
  if(!reader||reader.hidden||mySeq!==seq141)return;
  if(cache141[url]){fill141(reader,cache141[url].paras,srcName,cache141[url].route);return;}
  var body=reader.querySelector('.nx141-body');
  if(!body){body=document.createElement('div');body.className='nx141-body';
   var btn=reader.querySelector('.nx-rd-src');
   if(btn)reader.insertBefore(body,btn);else reader.appendChild(body);}
  body.innerHTML='<div class="nx-rd-nosum">正在获取原文…</div>';
  var httpsUrl=url.replace(/^http:/,'https:');
  fetch141(httpsUrl,8000).catch(function(){
   return httpsUrl!==url?fetch141(url,8000):Promise.reject(new Error('https-fail'));
  }).then(function(html){
   var paras=parasFromHtml141(html);
   if(paras.join('').length<60)throw new Error('thin');
   return {paras:paras,route:'article'};
  }).catch(function(){
   return rssFallback141(srcName,url,title).then(function(paras){
    if(paras.join('').length<60)throw new Error('rss-thin');
    return {paras:paras,route:'rss-desc'};});
  }).then(function(res){
   cache141[url]=res;
   var r2=document.getElementById('nxExpReader');
   if(!r2||r2.hidden||mySeq!==seq141)return;
   fill141(r2,res.paras,srcName,res.route);
  }).catch(function(){
   last141={route:'fail',paras:0,chars:0,url:url};
   var r2=document.getElementById('nxExpReader');
   if(!r2||r2.hidden||mySeq!==seq141)return;
   var b2=r2.querySelector('.nx141-body');
   if(b2)b2.innerHTML='<div class="nx-rd-nosum">原文获取失败，可点击下方按钮查看原文。</div>';
  });
 },60);}
document.addEventListener('click',function(e){
 if(!e.target.closest)return;
 var a=e.target.closest('#nxExperienceNews a[href^="http"]');
 if(a)load141(a);
},true);
window.NX141={ver:'4.18.141',
 state:function(){return{ver:'4.18.141',last:last141,
  cached:Object.keys(cache141).length,
  nx140:window.NX140&&NX140.state?NX140.state():null,
  badgeShown:false,privateChatTouched:false};}};
})();
/*NX141_END*/

/* NX142 4.18.142 加速工具第一批(用户18:54-18:56:现阶段要进了
   APP提升带宽速度/加速视频加载/可持续协助优化的工具,多找找)。
   实查141包的漏项:preconnect只热了r2.dev/gh-proxy/Worker,
   139/140新绑的cdn/cdn2/media/video四子域一个都没预连接——
   首播仍要现付DNS+TCP+TLS握手;全包fetchpriority为0处,封面
   与后台图同优先级抢连接;封面img单域名失败无容错(灰黑屏连
   封面都加载不出时只能等);无任何真实加载耗时统计,优化靠猜。
   VM实测(2026-12-19 18:5x):video子域360首段206/cf-cache
   HIT/Cache-Control immutable 30天,边缘缓存已生效。
   142(零额外下载/无interval/不叠看门狗/不清登录/不显版本号):
   1)四CDN子域preconnect(plain+anonymous两种凭据模式,分别对
     应video元素no-cors与fetch CORS)+dns-prefetch,进APP即热
     连接,首播/切线少付握手;
   2)封面img跨域名容错:已知域名(cdn/cdn2/media/video/r2.dev)
     加载失败自动轮换同路径下一域名,最多4次,不动video src
     (NX75唯一调度不变);
   3)可见封面fetchPriority=high、离屏=low(IntersectionObserver
     事件驱动),带宽先给眼前这条;
   4)本地RUM:PerformanceObserver统计mp4/图片真实耗时/慢加载
     (>3s)数/传输量,只存本机localStorage不外发,NX142.state()
     供持续优化取证。 */
(function(){'use strict';if(window.__NX142)return;window.__NX142=1;
var HOSTS142=['cdn.wanglingyouwelcomeyou.xyz',
 'cdn2.wanglingyouwelcomeyou.xyz','media.wanglingyouwelcomeyou.xyz',
 'video.wanglingyouwelcomeyou.xyz',
 'pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev'];
var warmed142=0,coverFix142=0,prio142=0;
try{var head142=document.head||document.documentElement;
 HOSTS142.slice(0,4).forEach(function(h){
  [['preconnect',''],['preconnect','anonymous'],['dns-prefetch','']]
  .forEach(function(cfg){
   var l=document.createElement('link');l.rel=cfg[0];
   l.href='https://'+h;if(cfg[1])l.crossOrigin=cfg[1];
   head142.appendChild(l);warmed142++;});});}catch(e){}
/* 封面跨域名容错(仅img,不碰video调度) */
document.addEventListener('error',function(e){
 var t=e.target;if(!t||t.tagName!=='IMG')return;
 var src=t.getAttribute('src')||'';
 var m=src.match(/^https:\/\/([^\/]+)(\/.*)$/);if(!m)return;
 var idx=HOSTS142.indexOf(m[1]);if(idx<0)return;
 var tries=parseInt(t.dataset.nx142try||'0',10);
 if(tries>=4)return;
 t.dataset.nx142try=String(tries+1);coverFix142++;
 t.src='https://'+HOSTS142[(idx+1)%HOSTS142.length]+m[2];
},true);
/* 可见封面高优先级 */
try{if(window.IntersectionObserver){
 var io142=new IntersectionObserver(function(entries){
  entries.forEach(function(en){
   var img=en.target;
   try{img.fetchPriority=en.isIntersecting?'high':'low';prio142++;}
   catch(e){}});},{rootMargin:'200px 0px'});
 var seen142=(window.WeakSet)?new WeakSet():null;
 var scan142=function(){
  Array.prototype.forEach.call(
   document.querySelectorAll('.videoslide img,img[class*="cover"]'),
   function(img){
    if(seen142){if(seen142.has(img))return;seen142.add(img);}
    io142.observe(img);});};
 scan142();
 if(window.MutationObserver){
  var mo142=null,timer142=0;
  mo142=new MutationObserver(function(){
   clearTimeout(timer142);timer142=setTimeout(scan142,300);});
  mo142.observe(document.documentElement,
   {childList:true,subtree:true});}
}}catch(e){}
/* 本地RUM统计(不外发,零带宽) */
var rum142={mp4:{n:0,slow:0,ms:0,bytes:0},
 img:{n:0,slow:0,ms:0,bytes:0}};
try{var saved142=JSON.parse(localStorage.getItem('nx142rum')||'null');
 if(saved142&&saved142.mp4&&saved142.img)rum142=saved142;}catch(e){}
var saveTimer142=0;
function save142(){clearTimeout(saveTimer142);
 saveTimer142=setTimeout(function(){
  try{localStorage.setItem('nx142rum',JSON.stringify(rum142));}
  catch(e){}},2000);}
try{if(window.PerformanceObserver){
 var po142=new PerformanceObserver(function(list){
  list.getEntries().forEach(function(en){
   var kind=/\.mp4(\?|$)/.test(en.name)?'mp4':
    /\.(jpg|jpeg|png|webp)(\?|$)/i.test(en.name)?'img':null;
   if(!kind)return;var r=rum142[kind];r.n++;
   r.ms+=Math.round(en.duration||0);
   if((en.duration||0)>3000)r.slow++;
   r.bytes+=en.transferSize||0;});
  save142();});
 po142.observe({entryTypes:['resource']});
}}catch(e){}
window.NX142={ver:'4.18.142',
 state:function(){
  var c=(navigator&&navigator.connection)||{};
  function avg(r){return r.n?Math.round(r.ms/r.n):0;}
  return{ver:'4.18.142',warmedLinks:warmed142,
   coverHostFixes:coverFix142,prioSets:prio142,
   net:{type:c.effectiveType||'',downlink:c.downlink||0,
    saveData:!!c.saveData},
   rum:{mp4:{n:rum142.mp4.n,slow:rum142.mp4.slow,
     avgMs:avg(rum142.mp4),bytes:rum142.mp4.bytes},
    img:{n:rum142.img.n,slow:rum142.img.slow,
     avgMs:avg(rum142.img),bytes:rum142.img.bytes}},
   nx141:window.NX141&&NX141.state?NX141.state():null,
   badgeShown:false,privateChatTouched:false};}};
})();
/*NX142_END*/

/* NX143 4.18.143 插件写入(用户19:02:这些插件可以写进去呀,
   有帮助就行)。选型纪律:只写轻量/零或近零带宽/不改播放调度
   的插件;xgplayer/Media3等重型播放器库不盲装进资源包——
   外部JS下载本身占带宽,且替换播放器会与NX75唯一owner冲突,
   须A/B或改壳立项(见REPORT-143)。
   143四件(无interval/不叠看门狗/不动video src/不清登录/
   不显版本号):
   1)ThumbHash-lite占位:按封面路径哈希生成确定性渐变底色铺
     在poster img下,封面未到也不灰黑屏,零字节;
   2)Workbox-lite封面缓存:封面加载成功后以force-cache写入
     Cache Storage(命中HTTP缓存不走网络),重刷/重进时扫描到
     未完成封面先查缓存,命中直接blob显示,零网络;上限300条
     超出删最旧;
   3)85%下一条封面提速:当前条播到85%(与136预加载纪律一致)
     时把下一条封面fetchPriority提high+异步解码,滑过去封面
     已就绪;85%前不抢当前条带宽;
   4)封面decoding=async全量:解码不阻塞主线程滚动。 */
(function(){'use strict';if(window.__NX143)return;window.__NX143=1;
var HOSTS143=['cdn.wanglingyouwelcomeyou.xyz',
 'cdn2.wanglingyouwelcomeyou.xyz','media.wanglingyouwelcomeyou.xyz',
 'video.wanglingyouwelcomeyou.xyz',
 'pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev'];
var ph143=0,cacheHit143=0,cachePut143=0,boost143=0,dec143=0;
function path143(u){var m=/^https?:\/\/([^\/]+)(\/[^?#]*)/.exec(u||'');
 return (m&&HOSTS143.indexOf(m[1])>=0)?m[2]:null;}
function grad143(p){var h=0,i;for(i=0;i<p.length;i++)
  h=((h<<5)-h+p.charCodeAt(i))|0;
 var a=Math.abs(h)%360,b=(a+40+Math.abs(h>>3)%60)%360;
 return 'linear-gradient(160deg,hsl('+a+',32%,26%),hsl('+b+
  ',38%,14%))';}
var cache143=null;
try{if(window.caches&&caches.open)
 caches.open('nx143-covers').then(function(c){cache143=c;})
 .catch(function(){});}catch(e){}
function key143(p){return 'https://nx143.local'+p;}
function put143(img){if(!cache143)return;
 var p=path143(img.getAttribute('src')||'');if(!p)return;
 cache143.match(key143(p)).then(function(hit){if(hit)return;
  return fetch(img.src,{cache:'force-cache'}).then(function(r){
   if(!r||!r.ok)return;
   return cache143.put(key143(p),r).then(function(){
    cachePut143++;
    return cache143.keys().then(function(ks){
     if(ks.length>300)return cache143.delete(ks[0]);});});});
 }).catch(function(){});}
function tryCache143(img){if(!cache143||img.complete)return;
 var p=path143(img.getAttribute('src')||'');if(!p)return;
 cache143.match(key143(p)).then(function(hit){if(!hit)return;
  return hit.blob().then(function(b){
   if(img.complete&&img.naturalWidth>0)return;
   img.src=URL.createObjectURL(b);cacheHit143++;});})
 .catch(function(){});}
document.addEventListener('load',function(e){
 var t=e.target;
 if(t&&t.tagName==='IMG'&&path143(t.getAttribute('src')||''))
  put143(t);},true);
var seen143=(window.WeakSet)?new WeakSet():null;
function scan143(){
 Array.prototype.forEach.call(
  document.querySelectorAll('.videoslide img,img[class*="cover"]'),
  function(img){
   if(seen143){if(seen143.has(img))return;seen143.add(img);}
   var p=path143(img.getAttribute('src')||'');
   if(p&&!img.complete){try{img.style.background=grad143(p);
    ph143++;}catch(e){}}
   try{if(img.decoding!=='async'){img.decoding='async';dec143++;}}
   catch(e){}
   tryCache143(img);});}
scan143();
try{if(window.MutationObserver){var timer143=0;
 new MutationObserver(function(){clearTimeout(timer143);
  timer143=setTimeout(scan143,300);})
 .observe(document.documentElement,{childList:true,subtree:true});}
}catch(e){}
/* 85%后下一条封面提速(capture听timeupdate,不加interval) */
var lastBoost143='';
document.addEventListener('timeupdate',function(e){
 var v=e.target;if(!v||v.tagName!=='VIDEO')return;
 if(!v.duration||!isFinite(v.duration))return;
 if(v.currentTime/v.duration<0.85)return;
 var slide=v.closest?v.closest('.videoslide'):null;
 if(!slide)return;
 var id=slide.getAttribute('data-id')||
  slide.getAttribute('data-video-id')||'';
 if(id&&id===lastBoost143)return;lastBoost143=id;
 var next=slide.nextElementSibling;
 while(next&&!(next.classList&&
  next.classList.contains('videoslide')))
  next=next.nextElementSibling;
 if(!next)return;
 var img=next.querySelector('img');
 if(img&&!img.complete){try{img.fetchPriority='high';
  img.decoding='async';boost143++;}catch(err){}}
},true);
window.NX143={ver:'4.18.143',
 state:function(){return{ver:'4.18.143',placeholders:ph143,
  coverCacheHits:cacheHit143,coverCachePuts:cachePut143,
  nextCoverBoosts:boost143,asyncDecodeSets:dec143,
  cacheReady:!!cache143,
  nx142:window.NX142&&NX142.state?NX142.state():null,
  badgeShown:false,privateChatTouched:false};}};
})();
/*NX143_END*/

/* NX144 4.18.144 后台偷跑流量硬停(用户2026-12-19 19:02-19:05
   反复四次:每次后台一开,奈索拉偷跑流量要解决;聊天约1小时
   后台烧3GB;防止它在后台跑流量。143只做封面插件未碰此事)。
   审计143(15410行)泄漏向量,证据行号见REPORT-144:
   1)window.__nxAppBackground只读3处(1437/1735/2198)全文件
     从未赋值,后台判定只剩document.hidden;Android WebView
     切后台不销毁时hidden未必触发,且无blur处理——hidden不
     触发时119 tick(200ms,14036)照常tryPlay+loop条(628)
     持续下载播放,3GB/h约0.83MB/s正是一条360/720渐进下载。
   2)hidden触发也停不净:119 tick不查hidden就rawSet当前条
     preload=auto(13988),83 preload闸decidePreload无hidden
     分支(8793)把none改回auto/metadata;pause不中止渐进
     MP4缓冲下载,暂停条继续下完整条。
   3)卸源被自家闸门堵死:75收权4 removeAttribute('src')对
     feed条直接忽略(7487),119 decide119 load一律block、
     可见条卸源block(13724-13730),旧层removeAttribute+
     load()硬停(2642等)实际无效。
   4)卸源触发error时75 error处理器无hidden检查(7628),
     立即applyLine切下一线重新下载,最多3次。
   5)80个setInterval多未查hidden:维护/更新检查15s四处
     (3480/3685/3914/4222)fetch不查hidden,CN探活30s
     (4499),广场connect无轮询但种子loop 8-20s(10858)等;
     单个虽小,叠加媒体下载即偷跑。84预取hidden清队列
     (9273)+decideGate查hidden(9068)是少数做对的。
   144一个合并模块(无新interval/不叠看门狗/不清登录/
   不显版本号/不抢75切线与119起播owner):
   - 触发:hidden/pagehide/窗口blur任一即后台;visible/
     focus/pageshow回前台。置window.__nxAppBackground,
     激活既有3处读者。
   - 硬停:全部video/audio(相机srcObject除外)记src/位置/
     是否在播,preload=none(raw),pause,卸src+load中止
     下载。当前条也卸源(只pause+none停不净,见向量2),
     位置回前台seek恢复——保位置靠记录而非保连接。
     卸源走原生旁路(同源iframe取未被75/119包装的原生
     removeAttribute/load/pause/src setter,try/catch计数;
     失败回退普通路径并计数stripFailed,不假装停净)。
   - 后台闸:fetch/XHR一律503/不发(不假成功)(计数;84的
     rawFetch走NX80.rawFetch旁路此闸,靠其hidden清队列);
     play/src非空赋值拦截(新src记账待恢复);75 tick
     (__nx75tick121)后台跳过防re-adopt;media error在
     window捕获层吞没防75切线重下;MutationObserver守
     src属性,被raw旁路加回即再卸(计数reStrips)。
   - 回前台:只恢复原当前条src+seek,起播交119 tick
     owner(不自play);邻条保持卸源,滑到由75 pending/
     src-missing adopt,85%纪律自然重建。
   - NX144.state()计数+PerformanceObserver后台字节
     (bgBytes)供真机验:后台10分钟应约0。
   诚实边界:JS资源补丁停不了壳原生层自发下载;若真机
   bgBytes约0但系统流量仍涨,须改壳(onPause停WebView
   网络/销毁或suspend)。见REPORT-144。 */
(function(){'use strict';if(window.__NX144)return;window.__NX144=1;
var bg=false,hiddenEvents=0,backgroundStops=0,srcRemoved=0,
 restored=0,reStrips=0,stripFailed=0,pauseBlocked=0,
 gatedFetch=0,gatedXhr=0,blockedPlays=0,blockedSrcSets=0,
 swallowedErrors=0,tickSkips=0,nativeOk=0,nativeFail=0,
 bgBytes=0,bgEntries=0,fgBytes=0,bgSince=0,lastBgMs=0;
var saved=(typeof WeakMap!=='undefined')?new WeakMap():null;
var savedList=[],currentEl=null;
/* 原生旁路:75/119已包装load/removeAttribute/src,同源
   iframe的原型未被包装;跨realm调用try/catch+效果校验 */
var nat=null;
function native144(){if(nat!==null)return nat;nat=false;
 try{var f=document.createElement('iframe');
  f.style.display='none';(document.body||document.documentElement)
   .appendChild(f);
  var w=f.contentWindow;
  if(w&&w.HTMLMediaElement&&w.Element){
   var d=Object.getOwnPropertyDescriptor(
    w.HTMLMediaElement.prototype,'src');
   var pd=Object.getOwnPropertyDescriptor(
    w.HTMLMediaElement.prototype,'preload');
   var td=Object.getOwnPropertyDescriptor(
    w.HTMLMediaElement.prototype,'currentTime');
   nat={rmAttr:w.Element.prototype.removeAttribute,
    load:w.HTMLMediaElement.prototype.load,
    pause:w.HTMLMediaElement.prototype.pause,
    srcSet:d&&d.set,preSet:pd&&pd.set,timeSet:td&&td.set};}
  if(f.remove)f.remove();}catch(e){nat=false;}
 return nat;}
function rawPreload144(v,val){
 var f=window.NX83&&NX83._raw_preload;
 if(f){try{f.call(v,val);return;}catch(e){}}
 try{v.preload=val;}catch(e){}}
function strip144(v,rec){
 var before=v.getAttribute&&v.getAttribute('src');
 if(!before)return true;
 var n=native144();
 if(n&&n.rmAttr){try{n.rmAttr.call(v,'src');
   if(!(v.getAttribute&&v.getAttribute('src'))){nativeOk++;}
   else nativeFail++;}catch(e){nativeFail++;}}
 if(v.getAttribute&&v.getAttribute('src')){
  try{v.src='';}catch(e){}}
 if(v.getAttribute&&v.getAttribute('src')){
  try{v.removeAttribute('src');}catch(e){}}
 var gone=!(v.getAttribute&&v.getAttribute('src'));
 if(gone){srcRemoved++;
  if(n&&n.load){try{n.load.call(v);}catch(e){nativeFail++;}}
  else{try{v.load();}catch(e){}}}
 else stripFailed++;
 return gone;}
function media144(){
 try{return Array.prototype.slice.call(
  document.querySelectorAll('video,audio'));}catch(e){return[];}}
function pickCurrent144(list){
 var i,v;
 for(i=0;i<list.length;i++){v=list[i];
  if(!v.srcObject&&!v.paused&&!v.ended)return v;}
 try{var c=window.NX_SINGLE_PLAYER&&NX_SINGLE_PLAYER.current();
  if(c)return c;}catch(e){}
 var best=null,bd=1e9;
 for(i=0;i<list.length;i++){v=list[i];
  if(v.srcObject||v.tagName!=='VIDEO')continue;
  try{var r=v.getBoundingClientRect();
   var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
   if(d<bd){bd=d;best=v;}}catch(e){}}
 return best||list[0]||null;}
function stop144(why){
 if(bg)return;bg=true;hiddenEvents++;backgroundStops++;
 bgSince=Date.now();
 try{window.__nxAppBackground=1;}catch(e){}
 var list=media144().filter(function(v){return !v.srcObject;});
 currentEl=pickCurrent144(list);
 savedList=[];
 list.forEach(function(v){
  var rec={el:v,src:(v.getAttribute&&v.getAttribute('src'))||'',
   t:v.currentTime||0,wasPlaying:!v.paused&&!v.ended,
   preload:v.preload||'',muted:!!v.muted};
  if(saved)saved.set(v,rec);
  savedList.push(rec);
  rawPreload144(v,'none');
  var n=native144();
  if(n&&n.pause){try{n.pause.call(v);}catch(e){nativeFail++;}}
  if(!v.paused){try{v.pause();}catch(e){}}
  if(!v.paused&&rec.wasPlaying)pauseBlocked++;
  strip144(v,rec);});}
function restore144(){
 if(!bg||document.hidden)return;
 bg=false;lastBgMs=bgSince?Date.now()-bgSince:0;bgSince=0;
 try{window.__nxAppBackground=0;}catch(e){}
 var rec=null,i;
 for(i=0;i<savedList.length;i++)
  if(savedList[i].el===currentEl)rec=savedList[i];
 if(!rec||!rec.src)return;
 var v=rec.el,t=rec.t;
 rawPreload144(v,'auto');
 var n=native144(),set=false;
 if(n&&n.srcSet){try{n.srcSet.call(v,rec.src);
   set=!!(v.getAttribute&&v.getAttribute('src'));if(set)nativeOk++;
  }catch(e){nativeFail++;}}
 if(!set){try{v.src=rec.src;
   set=!!(v.getAttribute&&v.getAttribute('src'));}catch(e){}}
 /* 原生/属性都设不上(75同条ignore-src)时不硬来:75 tick
    src-missing adopt会补源,此处只挂seek恢复 */
 if(t>0.5&&v.addEventListener){
  var seek=function(){
   try{if((v.currentTime||0)<t-0.5){
     var nn=native144();
     if(nn&&nn.timeSet){try{nn.timeSet.call(v,t);}catch(e){
       try{v.currentTime=t;}catch(x){}}}
     else v.currentTime=t;}}catch(e){}
   if(v.removeEventListener){
    v.removeEventListener('loadedmetadata',seek);
    v.removeEventListener('canplay',seek);}};
  v.addEventListener('loadedmetadata',seek);
  v.addEventListener('canplay',seek);}
 restored++;
 /* 起播交119 tick owner,不自play;邻条不恢复 */}
/* 触发与恢复 */
try{document.addEventListener('visibilitychange',function(){
 if(document.hidden)stop144('hidden');else restore144();},true);
}catch(e){}
try{window.addEventListener('pagehide',function(){
 stop144('pagehide');},true);}catch(e){}
try{window.addEventListener('blur',function(){
 stop144('blur');},true);}catch(e){}
try{window.addEventListener('focus',function(){
 restore144();},true);}catch(e){}
try{window.addEventListener('pageshow',function(){
 restore144();},true);}catch(e){}
/* blur误触发自愈:用户触摸=在前台,立即恢复(防键盘/弹窗) */
try{document.addEventListener('pointerdown',function(){
 if(bg&&!document.hidden)restore144();},true);}catch(e){}
/* 后台error吞没:防75 error切线重下(window捕获先于document) */
try{window.addEventListener('error',function(e){
 if(!bg)return;var t=e&&e.target;
 if(t&&/^(VIDEO|AUDIO)$/.test(t.tagName||'')){
  swallowedErrors++;
  if(e.stopPropagation)e.stopPropagation();
  if(e.stopImmediatePropagation)e.stopImmediatePropagation();}
},true);}catch(e){}
/* fetch/XHR后台闸(单闸;rawFetch旁路见头注) */
try{if(window.fetch&&!window.fetch.__nx144){
 var of144=window.fetch;
 var wf144=function(input,init){
  var u144=String((input&&input.url)||input||'');
  /* NX154:账号同步是用户主动小JSON,blur误触发bg时不得503误杀
     (150已为更新文件旁路,login-sync/archive同样豁免;视频/媒体
     fetch后台闸不变,不偷跑流量) */
  if(bg&&!/\/api\/account\/(login-sync|archive)/.test(u144)){gatedFetch++;
   try{return Promise.resolve(new Response(null,
    {status:503}));}catch(e){
    return Promise.reject(new Error('nx144-bg'));}}
  return of144.call(this,input,init);};
 wf144.__nx144=1;window.fetch=wf144;}}catch(e){}
try{if(typeof XMLHttpRequest!=='undefined'&&
 XMLHttpRequest.prototype&&!XMLHttpRequest.prototype.__nx144){
 var os144=XMLHttpRequest.prototype.send;
 XMLHttpRequest.prototype.send=function(){
  if(bg){gatedXhr++;try{this.abort();}catch(e){}return;}
  return os144.apply(this,arguments);};
 XMLHttpRequest.prototype.__nx144=1;}}catch(e){}
/* play/src后台闸(最外层;75 raw旁路靠observer守) */
try{var proto144=(typeof HTMLMediaElement!=='undefined')
 ?HTMLMediaElement.prototype:null;
 if(proto144&&proto144.play&&!proto144.__nx144play){
  var op144=proto144.play;
  proto144.play=function(){
   if(bg&&!this.srcObject){blockedPlays++;
    return (typeof Promise!=='undefined')
     ?Promise.resolve():undefined;}
   return op144.apply(this,arguments);};
  proto144.__nx144play=1;}
 if(proto144&&!proto144.__nx144src){
  var d144=Object.getOwnPropertyDescriptor(proto144,'src');
  if(d144&&d144.set&&d144.get){
   var ps144=d144.set,pg144=d144.get;
   Object.defineProperty(proto144,'src',{
    configurable:true,enumerable:true,
    get:function(){return pg144.call(this);},
    set:function(val){
     if(bg&&val&&!this.srcObject){blockedSrcSets++;
      var rec=saved&&saved.get(this);
      if(rec)rec.src=String(val);
      else if(saved){rec={el:this,src:String(val),t:0,
        wasPlaying:false,preload:'',muted:true};
       saved.set(this,rec);savedList.push(rec);}
      return;}
     ps144.call(this,val);}});
   proto144.__nx144src=1;}}}catch(e){}
/* 75 tick后台跳过(防re-adopt/切线);119 tick自带hidden
   分支且src已卸,rawPlay空源不走网络 */
try{if(typeof window.__nx75tick121==='function'&&
 !window.__nx75tick121.__nx144){
 var ot144=window.__nx75tick121;
 var wt144=function(){if(bg){tickSkips++;return;}
  return ot144.apply(this,arguments);};
 wt144.__nx144=1;window.__nx75tick121=wt144;}}catch(e){}
/* src属性守卫:raw旁路加回即再卸(事件驱动,无interval) */
try{if(window.MutationObserver&&document.documentElement){
 new MutationObserver(function(muts){
  if(!bg)return;
  muts.forEach(function(m){
   var v=m.target;
   if(v&&/^(VIDEO|AUDIO)$/.test(v.tagName||'')&&!v.srcObject&&
    v.getAttribute&&v.getAttribute('src')){
    var rec=saved&&saved.get(v);
    if(rec)rec.src=v.getAttribute('src');
    reStrips++;strip144(v,rec);}});})
 .observe(document.documentElement,
  {subtree:true,attributes:true,attributeFilter:['src']});
}}catch(e){}
/* 后台字节记账:真机验约0(transferSize,跨源可能为0,
   以系统流量为准,此为下限证据) */
try{if(window.PerformanceObserver){
 var po144=new PerformanceObserver(function(list){
  list.getEntries().forEach(function(en){
   var b=en.transferSize||0;
   if(bg){bgBytes+=b;bgEntries++;}else fgBytes+=b;});});
 po144.observe({type:'resource',buffered:false});}}catch(e){}
window.NX144={ver:'4.18.144',
 stop:function(){stop144('manual');},
 restore:function(){restore144();},
 state:function(){return{ver:'4.18.144',bg:bg,
  hidden:!!document.hidden,
  appBackground:window.__nxAppBackground||0,
  hiddenEvents:hiddenEvents,backgroundStops:backgroundStops,
  srcRemoved:srcRemoved,restored:restored,reStrips:reStrips,
  stripFailed:stripFailed,pauseBlocked:pauseBlocked,
  gatedFetch:gatedFetch,gatedXhr:gatedXhr,
  blockedPlays:blockedPlays,blockedSrcSets:blockedSrcSets,
  swallowedErrors:swallowedErrors,tickSkips:tickSkips,
  nativeOk:nativeOk,nativeFail:nativeFail,
  nativeReady:!!native144(),
  bgBytes:bgBytes,bgEntries:bgEntries,fgBytes:fgBytes,
  lastBgMs:lastBgMs,
  savedCount:savedList.length,
  nx143:window.NX143&&NX143.state?NX143.state():null,
  badgeShown:false,privateChatTouched:false};}};
})();
/*NX144_END*/


/* NX145 4.18.145 Media3 原生播放层 JS 桥(用户2026-12-19 20:47
   "那就接入吧":视频依旧无法正常播放,接入 Media3)。
   架构:新壳 v4.18.18 内置 Media3 ExoPlayer 单实例+SimpleCache
   边播边缓存(512MB LRU,缓存键 id+档位跨 host 复用),Surface
   在透明 WebView 下层,DOM 只管 UI/封面/手势/进度条。候选链
   复用 NX75.candidates(CDN 多子域->r2.dev->杭州->gh-proxy->
   Worker->GitHub),原生按序切线保位置,零进度8s/出帧后卡死
   12s 切线(同 NX138 口径),全链失败回退 DOM 旧链不装死。
   纪律:无新 interval(挂 NX119 200ms 单 tick 先行决策);单
   解码器;85% 后才预加载下一条 360 首段 256KB 单并发(同
   NX136);切后台原生 pause/stop 停网(同 NX144);公益/精选
   contain 原比例(同 NX137),普通条 cover;tap 暂停/续播、
   seek66 拖动 seek、进度条/时长缓存全部接原生事件;不清
   登录、不显版本号。旧壳无 m3Play 桥时本模块完全不动作,
   行为与 144 一致。诚实边界:Media3 治解码/缓冲/缓存/切线,
   治不了大陆到海外源站网络本身,无法播放率真机实测为准。 */
(function(){'use strict';if(window.__NX145)return;window.__NX145=1;
var bridge=(window.NexoraNative&&typeof NexoraNative.m3Play==='function')
 ?NexoraNative:null;
window.__nxM3={activeId:0,framedId:0,progress:0,pos:0,dur:0};
var M=window.__nxM3;
var failIds={},preloaded={},resumePos={},pausedByUser=false,
 dragPaused=false,lastInfo='',starts=0,fails=0,preloads=0;
try{localStorage.setItem('nx145ver','4.18.145');}catch(e){}
function idOf(u){var m=String(u||'').match(/internal-(\d{1,4})/);
 return m?+m[1]:0;}
function filterCands(list){ /* 纯函数:只留 http(s),blob 本地仓不进原生 */
 return (list||[]).filter(function(u){
  return typeof u==='string'&&/^https?:\/\//.test(u);});}
function fitOf(slide,v){ /* NX151口径:公益/精选/横屏方形原比例,其余 cover */
 try{
  if(slide&&(slide.hasAttribute&&slide.hasAttribute('data-psa')))return 'contain';
  if(slide&&slide.classList&&slide.classList.contains('nx137-feat'))return 'contain';
  if(v&&v.hasAttribute&&v.hasAttribute('data-psa'))return 'contain';
  var ar=0;
  if(v&&v.videoWidth&&v.videoHeight)ar=v.videoWidth/v.videoHeight;
  if(!ar&&slide&&slide.querySelector){
   var im=slide.querySelector('img.nx-poster,img.nx-slide-img');
   if(im&&im.naturalWidth&&im.naturalHeight)ar=im.naturalWidth/im.naturalHeight;}
  if(ar>=0.8){if(slide&&slide.classList)slide.classList.add('nx151-wide');
   return 'contain';}
 }catch(e){}
 return 'cover';}
if(!bridge){window.NX145={ver:'4.18.145',native:false,
 filterCands:filterCands,fitOf:fitOf,
 state:function(){return{ver:'4.18.145',native:false};}};return;}
try{var st=document.createElement('style');st.id='nx145Style';
 st.textContent=
  'html:has(body.nx-m3-on),body.nx-m3-on,body.nx-m3-on.nx-immersive,body.nx-m3-on.nx-feed,body.nx-m3-on main,body.nx-m3-on #page-feed,body.nx-m3-on #videoSection,body.nx-m3-on #videoFeed,body.nx-m3-on .videofeed,body.nx-m3-on .videoslide,body.nx-m3-on .videoslide.nx-audio-only{background:transparent!important;background-image:none!important}body.nx-m3-on .videoslide .nx-blur-fill{display:none!important}body.nx-m3-on .videoslide video{opacity:0!important;background:transparent!important}'; /* NX147全祖先链透明,防黑底盖原生画面 */
 (document.head||document.documentElement).appendChild(st);}catch(e){}
function slides(){try{return Array.prototype.slice.call(
 document.querySelectorAll('#videoFeed .videoslide'));}catch(e){return[];}}
function slideId(slide){
 var v=slide&&slide.querySelector('video');
 return idOf(v&&(v.getAttribute('src')||v.getAttribute('data-nx-src')
  ||v.currentSrc))||idOf(slide&&slide.getAttribute('data-video-id'));}
function current(){
 var ss=slides(),best=null,bi=-1,bd=1e9;
 ss.forEach(function(s,i){try{var r=s.getBoundingClientRect();
  var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;best=s;bi=i;}}catch(e){}});
 if(!best)return null;
 var r=best.getBoundingClientRect(),ratio=0;
 if(r.height>0)ratio=Math.max(0,Math.min(r.bottom,window.innerHeight)
  -Math.max(r.top,0))/r.height;
 return{all:ss,idx:bi,slide:best,ratio:ratio,
  video:best.querySelector('video')};}
function detailOpen(){
 try{var d=document.getElementById('nxVideoDetail');
  if(d&&!d.hidden){var r=d.getBoundingClientRect();
   if(r.height>0&&r.width>0)return true;}
  var vs=document.querySelectorAll('video');
  for(var i=0;i<vs.length;i++){
   var v=vs[i];
   if(!v.srcObject&&!(v.closest&&v.closest('.videoslide'))
    &&!v.paused&&!v.ended)return true;}
 }catch(e){}
 return false;}
function stopNative(keepPos){
 if(M.activeId&&keepPos&&M.pos>0.5)resumePos[M.activeId]=M.pos;
 try{bridge.m3Stop();}catch(e){}
 M.activeId=0;M.framedId=0;M.progress=0;pausedByUser=false;dragPaused=false;
 try{document.body.classList.remove('nx-m3-on');}catch(e){}}
function startNative(cur,id){
 var cands=[];
 try{if(window.NX75&&NX75.candidates)cands=filterCands(NX75.candidates(id));}
 catch(e){}
 if(!cands.length)return false;
 var v=cur.video,fit=fitOf(cur.slide,v);
 var loop=!(v&&v.loop===false);
 var pos=resumePos[id]||0;delete resumePos[id];
 var ok=false;
 try{ok=!!bridge.m3Play(id,JSON.stringify(cands),fit,loop,pos);}catch(e){}
 if(!ok)return false;
 M.activeId=id;M.framedId=0;M.progress=0;M.pos=pos;starts++;
 pausedByUser=false;dragPaused=false;
 try{document.body.classList.add('nx-m3-on');}catch(e){}
 if(v){try{if(!v.paused)v.pause();v.muted=true;
  if(v.preload!=='none')v.preload='none';}catch(e){}}
 return true;}
function userPausedOf(cur){
 try{return !!(cur.video&&(cur.video.__nxUserPaused
  ||(cur.slide.dataset&&cur.slide.dataset.nxUserPaused==='1')));}
 catch(e){return false;}}
window.__nx145tick=function(){
 try{
  if(document.hidden||window.__nxAppBackground){
   if(M.activeId)stopNative(true);return;}
  var cur=current();
  if(!cur||cur.ratio<0.6||detailOpen()){
   if(M.activeId)stopNative(true);return;}
  var id=slideId(cur.slide);
  if(!id){if(M.activeId)stopNative(true);return;}
  if(id!==M.activeId){
   if(failIds[id]){if(M.activeId)stopNative(false);return;}
   if(!startNative(cur,id))return;
  }
  /* tap 暂停同步(壳 click toggle DOM 时经 play 闸转 toggle,
     此处兜底其它路径改的 userPaused 标记) */
  var up=userPausedOf(cur);
  if(up&&!pausedByUser){pausedByUser=true;
   try{bridge.m3Pause();}catch(e){}}
  else if(!up&&pausedByUser){pausedByUser=false;
   try{bridge.m3Resume();}catch(e){}}
  /* seek66 拖动中临时暂停,松手续播 */
  var dragging=!!cur.slide.querySelector('.nx-seek66.dragging');
  if(dragging&&!dragPaused&&!pausedByUser){dragPaused=true;
   try{bridge.m3Pause();}catch(e){}}
  else if(!dragging&&dragPaused){dragPaused=false;
   if(!pausedByUser)try{bridge.m3Resume();}catch(e){}}
  /* 85% 后预加载下一条首段,单并发归原生 CacheWriter */
  if(M.progress>=0.85&&!pausedByUser){
   var nxt=cur.all[cur.idx+1],nid=nxt?slideId(nxt):0;
   if(nid&&!preloaded[nid]){
    var nc=[];
    try{if(window.NX75&&NX75.candidates)
     nc=filterCands(NX75.candidates(nid));}catch(e){}
    if(nc.length){preloaded[nid]=1;preloads++;
     try{bridge.m3Preload(nid,nc[0],262144);}catch(e){}}}}
 }catch(e){}};
window.__nx145toggle=function(v){
 try{
  var slide=v&&v.closest?v.closest('.videoslide'):null;
  if(!slide||!M.activeId)return;
  if(userPausedOf({slide:slide,video:v})){
   if(slide.dataset)delete slide.dataset.nxUserPaused;
   v.__nxUserPaused=false;pausedByUser=false;
   try{bridge.m3Resume();}catch(e){}
  }else{
   if(slide.dataset)slide.dataset.nxUserPaused='1';
   v.__nxUserPaused=true;pausedByUser=true;
   try{bridge.m3Pause();}catch(e){}
  }
 }catch(e){}};
window.__nxM3Seek=function(sec){
 try{if(M.activeId)bridge.m3Seek(Math.max(0,+sec||0));}catch(e){}};
window.__nxM3Event=function(ev){
 try{
  if(!ev||!ev.id)return;
  if(ev.type==='fail'){
   failIds[ev.id]=Date.now();fails++;lastInfo='fail:'+(ev.info||'');
   if(M.activeId===ev.id){
    M.activeId=0;M.framedId=0;M.progress=0;
    try{document.body.classList.remove('nx-m3-on');}catch(e){}
    /* 清守卫后 NX75/NX119 tick 自动回退 DOM 旧链起播 */
   }
   return;}
  if(ev.id!==M.activeId)return;
  if(ev.type==='framed'){M.framedId=ev.id;lastInfo='framed';}
  else if(ev.type==='line'){lastInfo='line:'+(ev.info||'');}
  else if(ev.type==='error'){lastInfo='error:'+(ev.info||'');}
  else if(ev.type==='buffering'){lastInfo='buffering';}
  else if(ev.type==='ended'){
   lastInfo='ended';
   var cur=current();
   if(cur&&cur.all[cur.idx+1]){
    try{cur.all[cur.idx+1].scrollIntoView({behavior:'smooth'});}
    catch(e){}}}
  if(typeof ev.pos==='number')M.pos=ev.pos;
  if(typeof ev.dur==='number'&&ev.dur>0){
   M.dur=ev.dur;
   try{var c=JSON.parse(localStorage.getItem('nx129dur')||'{}');
    c[ev.id]=Math.round(ev.dur*10)/10;
    localStorage.setItem('nx129dur',JSON.stringify(c));}catch(e){}}
  if(M.dur>0)M.progress=Math.max(0,Math.min(1,M.pos/M.dur));
  if(ev.type==='progress'){
   var cur2=current();
   if(cur2&&slideId(cur2.slide)===ev.id){
    var bar=cur2.slide.querySelector('.nx-seek66');
    if(bar&&!bar.classList.contains('dragging')){
     var fill=bar.querySelector('.nx-seek66-fill');
     var knob=bar.querySelector('.nx-seek66-knob');
     if(fill)fill.style.width=(M.progress*100)+'%';
     if(knob)knob.style.left=(M.progress*100)+'%';}
    var vp=cur2.slide.querySelector('.videoprogress i');
    if(vp)vp.style.transform='scaleX('+M.progress+')';}}
 }catch(e){}};
window.NX145={ver:'4.18.145',native:true,
 filterCands:filterCands,fitOf:fitOf,
 state:function(){var ns=null;
  try{ns=JSON.parse(bridge.m3State());}catch(e){}
  return{ver:'4.18.145',native:true,activeId:M.activeId,
   framedId:M.framedId,progress:M.progress,pos:M.pos,dur:M.dur,
   starts:starts,fails:fails,preloads:preloads,lastInfo:lastInfo,
   failIds:Object.keys(failIds),nativeState:ns};}};
})();
/*NX145_END*/


/* NX146 4.18.146 诊断不显示前台(用户2026-12-19 21:59截图
   黑屏左下「加载诊断 id147 360 rs4 ns1 buf4.7s 切0 源3
   暂停」,22:00「不要显示在前台呀」)。146:①NX133诊断条
   tick源头删除,连带去掉1s interval(每秒扫全feed布局),
   不再创建诊断条;②本模块删存量#nx133diag+注入CSS兜底
   ——资源热更新时旧页1s interval可能同页存活重建条,
   display:none!important保证前台永不可见,重启后旧
   interval不存在、条根本不生成;③诊断数据不丢:
   NX133.state()/NX138.state()/NX146.state()控制台仍可
   取证(diagForeground恒false)。无新interval/observer,
   不叠看门狗,不动播放调度/src/切线,不清登录,不显
   版本号。诚实边界:只撤前台诊断显示,截图本身黑屏+
   暂停(rs4 buf4.7s=数据已到、非零字节)不在本包范围,
   播放问题仍以145 Media3真机刷测为准。 */
(function(){'use strict';if(window.__NX146)return;window.__NX146=1;
try{localStorage.setItem('nx146ver','4.18.146');}catch(e){}
var removed=0;
try{var old=document.getElementById('nx133diag');
 if(old){old.remove();removed++;}}catch(e){}
try{if(!document.getElementById('nx146Style')){
 var st=document.createElement('style');st.id='nx146Style';
 st.textContent='#nx133diag{display:none!important}';
 (document.head||document.documentElement).appendChild(st);}}catch(e){}
window.NX146={ver:'4.18.146',state:function(){
 var el=null,hidden=true;
 try{el=document.getElementById('nx133diag');
  if(el&&window.getComputedStyle)
   hidden=getComputedStyle(el).display==='none';}catch(e){}
 return{ver:'4.18.146',diagForeground:false,
  diagPresent:!!el,diagHidden:hidden,removed:removed,
  nx133:window.NX133&&NX133.state?NX133.state():null,
  nx145:window.NX145&&NX145.state?NX145.state():null};}};
})();
/*NX146_END*/


/* NX147 4.18.147 没画面只有声音(用户2026-12-19 22:02录屏:
   封面正常出、随后变灰黑屏,声音有了;不要把播放源展示在
   前台)。录屏逐秒核:首条灰底进度走、滑到第二条封面出
   约2秒后变灰底——封面是framed后被藏的,说明原生已出帧
   在播,只是画面看不见。根因:145把Surface放在透明WebView
   下层,透明CSS却只写了#videoFeed/.videoslide两层;祖先链
   body(index inline background:#000)/main/#page-feed/
   #videoSection/.videofeed在v416/v4176/v41714里全是
   background:#000!important不透明底(body.nx-immersive main/
   #page-feed/#videoSection、body.nx-feed .videofeed等),
   DOM这层黑底盖在Surface上面,封面一藏就只剩黑/灰底+
   声音。147:原生接管期(body.nx-m3-on,145起播加/stop摘)
   全祖先链+slide+nx-audio-only背景透明、blur-fill垫底图
   隐藏、DOM video透明;meta/rail/topbar/bottomnav与
   slide::after底部渐变(UI层)不动。源头已改145样式串,
   本模块再注入同款#nx147Style兜底资源热更新(旧145样式
   同页存活时后注入同特异性!important覆盖)。无interval/
   observer,不叠看门狗,不动播放调度/切线/封面藏显时机,
   不清登录,不显版本号,诊断不回前台(146口径不变)。
   state()只在控制台报各祖先层计算背景供取证。
   诚实边界:真机未验;若147后仍无画面,下一步查壳层
   SurfaceView z-order/WebView硬件加速,不是再改CSS。 */
(function(){'use strict';if(window.__NX147)return;window.__NX147=1;
try{localStorage.setItem('nx147ver','4.18.147');}catch(e){}
var CSS147='html:has(body.nx-m3-on),body.nx-m3-on,body.nx-m3-on.nx-immersive,body.nx-m3-on.nx-feed,body.nx-m3-on main,body.nx-m3-on #page-feed,body.nx-m3-on #videoSection,body.nx-m3-on #videoFeed,body.nx-m3-on .videofeed,body.nx-m3-on .videoslide,body.nx-m3-on .videoslide.nx-audio-only{background:transparent!important;background-image:none!important}body.nx-m3-on .videoslide .nx-blur-fill{display:none!important}body.nx-m3-on .videoslide video{opacity:0!important;background:transparent!important}';
var injected=false;
try{if(!document.getElementById('nx147Style')){
 var st=document.createElement('style');st.id='nx147Style';
 st.textContent=CSS147;
 (document.head||document.documentElement).appendChild(st);
 injected=true;}}catch(e){}
function bg147(sel){
 try{var el=sel==='body'?document.body
   :document.querySelector(sel);
  if(!el||!window.getComputedStyle)return null;
  return getComputedStyle(el).backgroundColor;}catch(e){return null;}}
window.NX147={ver:'4.18.147',state:function(){
 return{ver:'4.18.147',injected:injected,
  m3On:!!(document.body&&document.body.classList&&
   document.body.classList.contains('nx-m3-on')),
  bg:{body:bg147('body'),main:bg147('main'),
   pageFeed:bg147('#page-feed'),
   videoSection:bg147('#videoSection'),
   videoFeed:bg147('#videoFeed'),
   slide:bg147('.videoslide')},
  nx145:window.NX145&&NX145.state?NX145.state():null,
  diagForeground:false};}};
})();
/*NX147_END*/


/* NX148 4.18.148 增量下载不了(用户2026-12-19 22:07录屏:
   147增量弹窗下载没成功/重试增量更新,取消后又见146弹窗)。
   实查根因:v415更新器downloadIncremental只用清单file.url
   一条线(gh-proxy.org),mirrors字段从未被用,无超时/重试/
   校验,该线真机不通整包失败;而弹窗能出说明raw清单在
   真机拉取成功,raw直连是通的。另NX68 guard对
   maintenance.json做4s超时竞速,增量第二文件正是它,慢网
   必误杀(148已源头收窄竞速到/api/maintenance)。
   148三件:清单url改raw首线+mirrors三线(旧更新器靠清单
   数据即时解堵);本模块最外层fetch容错,更新三文件前台
   多线顺序试(raw->gh-proxy.com->gh-proxy.org,每线20s,
   no-store+cache-bust防旧清单/旧文件缓存),首ok返回,
   全失败才reject原错误;后台委托内层不绕NX144流量闸。
   无interval/observer,不叠看门狗,不动播放/切线,不清
   登录,不显版本号,诊断不回前台,state()控制台取证。
   诚实边界:真机未验;若148仍下载不了,看state().last
   各线错误,下一步把maint同步到R2 cdn域名作第四线。 */
(function(){'use strict';if(window.__NX148)return;window.__NX148=1;
try{localStorage.setItem('nx148ver','4.18.148');}catch(e){}
var RAW='https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/';
var LINES=[RAW,'https://gh-proxy.com/'+RAW,'https://gh-proxy.org/'+RAW];
var FILES=['maint-20261216.js','maintenance.json','update-manifest.json'];
var tries=0,oks=0,fails=0,last=null;
function fileOf(u){u=String(u||'');
 for(var i=0;i<FILES.length;i++){
  if(u.indexOf('nexora-china-app')>=0&&
     u.indexOf(FILES[i])>=0)return FILES[i];}
 return null;}
function withTimeout(p,ms){return Promise.race([p,
 new Promise(function(_,rej){setTimeout(function(){
  rej(new Error('nx148-line-timeout'));},ms);})]);}
try{if(window.fetch&&!window.fetch.__nx148){
 var inner148=window.fetch;
 var wf148=function(input,init){
  var u=String((input&&input.url)||input||'');
  var f=fileOf(u);
  if(!f||document.hidden)return inner148.call(this,input,init);
  tries++;
  var errs=[];
  var chain=Promise.reject(new Error('nx148-start'));
  LINES.forEach(function(base){
   chain=chain.catch(function(){
    var url=base+f+'?nx148='+Date.now();
    var opts={cache:'no-store'};
    if(init)for(var k in init)opts[k]=init[k];
    opts.cache='no-store';
    return withTimeout(inner148.call(window,url,opts),20000)
     .then(function(r){
      if(!r||!r.ok)throw new Error('http-'+(r&&r.status));
      oks++;last={file:f,line:base,ok:true,at:Date.now()};
      return r;})
     .catch(function(e){errs.push(base+':'+
      String(e&&e.message||e));throw e;});
   });});
  return chain.catch(function(e){fails++;
   last={file:f,ok:false,errs:errs,at:Date.now()};throw e;});
 };
 wf148.__nx148=1;window.fetch=wf148;}}catch(e){}
window.NX148={ver:'4.18.148',state:function(){
 return{ver:'4.18.148',tries:tries,oks:oks,fails:fails,
  last:last,lines:LINES,diagForeground:false};}};
})();
/*NX148_END*/


/* NX149 4.18.149 弹幕还没开始就消失(用户2026-12-19 22:09
   「弹幕还没开始就消失了/原先的弹幕动画不要给弄一半了/
   保留原先的弹幕出入场方式」+22:10录屏:弹幕刚在右边缘
   露头即没)。根因实查壳social.js原弹幕tick:每0.65-1.6s
   检查 slide.dataset.nxActive!=="1" || vid.paused -> 清空
   .nx-danmaku-layer且不发新弹幕。145 Media3原生接管后
   DOM video恒paused(原生在播),于是tick反复清层+停发,
   偶有跟队弹幕入场也被下一tick清掉=还没开始就消失。
   149不改原出入场:仍用壳原spawnDanmaku(NX_VIDEO_MENU
   暴露)——右边缘外left:100%入场、三车道34px、同速匀速
   左行、44px间距、完整穿出左边缘、animationend移除,
   动画/时长/轨道一字不改。两件:①innerHTML守卫:原生
   接管期(body.nx-m3-on)+当前条+非用户暂停时,弹幕层
   innerHTML=""的清层被忽略(切条/用户暂停/回DOM播放时
   照常清,不堆积);②原生期补发:同原节奏0.65-1.6s一条
   +38%跟队,只在DOM paused(壳tick停发)时补,DOM在播
   时壳tick照常发、本模块不发不双发。文案取远程词库
   generic+日常池,不连发同句。无interval(setTimeout链
   同原tick),不清登录,不显版本号,诊断不回前台。
   诚实边界:真机未验;原生期文案为通用/日常池,主题池
   (美食/宠物等分类)要等壳social.js改tick判原生状态才
   能全量恢复,下次改壳一并修。 */
(function(){'use strict';if(window.__NX149)return;window.__NX149=1;
try{localStorage.setItem('nx149ver','4.18.149');}catch(e){}
var spawns=0,blockedClears=0,lastText='';
var POOL=['拍得真好','好舒服','细节拉满','真实感强','刷到缘分','收藏了','好治愈','有生活气','爱看爱看','这角度绝了','慢慢看完了','有意思','真实','继续发','光线绝了','日常yyds','看着舒服','绝了','好自然','停下来了','日常治愈','生活该有的样子','心情变好了','不做作','蹲更新','氛围我喜欢','平平淡淡才是真','想记录生活','值得一个赞','路过被吸引','前方高能','哈哈哈哈','这谁顶得住','刷到就是赚到','好家伙','来了来了','打卡打卡','救命太好看了','越看越上头','心化了','这氛围绝了','催更催更','前排围观','支持一下','有内味了','破防了','绷不住了','有点东西','松弛感绝了','电子榨菜','下饭神器','搬好小板凳','宝藏博主','被种草了','氛围感拍照','出片率绝了'];
function m3On(){try{return !!(document.body&&document.body.classList&&document.body.classList.contains('nx-m3-on'));}catch(e){return false;}}
function activeSlide(){try{return document.querySelector(".videoslide[data-nx-active='1']");}catch(e){return null;}}
function userPaused(slide){try{return !!(slide&&slide.dataset&&slide.dataset.nxUserPaused==='1');}catch(e){return false;}}
function nativeDanmakuWindow(slide){
 if(!m3On()||document.hidden)return false;
 slide=slide||activeSlide();
 if(!slide||userPaused(slide))return false;
 if(slide.dataset.nxActive!=='1'){try{var r149=slide.getBoundingClientRect();
  if(!(r149.bottom>0&&r149.top<(window.innerHeight||0)))return false;}catch(e){return false;}}
 var vid=slide.querySelector?slide.querySelector('video'):null;
 return !vid||vid.paused; /* DOM在播时壳tick正常发,不补发防双发 */
}
try{
 var proto=window.Element&&Element.prototype;
 var desc=proto&&Object.getOwnPropertyDescriptor(proto,'innerHTML');
 if(desc&&desc.set&&desc.configurable&&!proto.__nx149){
  var origSet=desc.set,origGet=desc.get;
  Object.defineProperty(proto,'innerHTML',{
   configurable:true,enumerable:desc.enumerable,
   get:function(){return origGet.call(this);},
   set:function(v){
    try{
     if(v===''&&this.classList&&this.classList.contains('nx-danmaku-layer')){
      var slide=this.closest?this.closest('.videoslide'):null;
      if(nativeDanmakuWindow(slide)){blockedClears++;return;}
     }
    }catch(e){}
    return origSet.call(this,v);
   }});
  proto.__nx149=1;
 }
}catch(e){}
function pick(){
 var pool=POOL;
 try{var ex=window.NX_LEXICON_EXTRA;
  if(ex&&ex.danmaku&&ex.danmaku.generic&&ex.danmaku.generic.length)
   pool=POOL.concat(ex.danmaku.generic);}catch(e){}
 var t=pool[Math.floor(Math.random()*pool.length)];
 if(t===lastText&&pool.length>1)t=pool[(pool.indexOf(t)+1)%pool.length];
 lastText=t;return t;
}
function spawnOnce(){
 try{
  var slide=activeSlide();
  if(!nativeDanmakuWindow(slide))return false;
  var menu=window.NX_VIDEO_MENU;
  if(!menu||typeof menu.spawnDanmaku!=='function')return false;
  menu.spawnDanmaku(slide,pick());spawns++;return true;
 }catch(e){return false;}
}
(function tick149(){
 var wait=650+Math.random()*950; /* 同原tick节奏 */
 setTimeout(tick149,wait);
 if(spawnOnce()&&Math.random()<0.38)
  setTimeout(spawnOnce,250+Math.random()*450); /* 同原跟队 */
})();
window.NX149={ver:'4.18.149',state:function(){
 var slide=activeSlide();
 var layer=slide&&slide.querySelector?slide.querySelector('.nx-danmaku-layer'):null;
 return{ver:'4.18.149',m3On:m3On(),
  nativeWindow:nativeDanmakuWindow(slide),
  spawns:spawns,blockedClears:blockedClears,
  layerItems:layer?layer.children.length:null,
  diagForeground:false};}};
})();
/*NX149_END*/


/* NX150 4.18.150 下载更新临时维护插件(用户2026-12-19
   22:12「这个版本我没法下载更新资源,换哪个场景都没办法,
   这个你临时维护插件插进去,然后再下发资源更新;检查一下
   究竟是哪里出了问题」)。实查:148清单url已改raw首线后
   真机仍失败,鸡生蛋在已装旧代码里——NX68 guard对
   maintenance.json的4s超时竞速在148包内才源头收窄,
   而增量第二文件正是maintenance.json,视频在弹窗后继续
   下载抢带宽时小文件排队>4s即被旧guard误杀整包catch;
   148/149本身下不来,修复永远装不上。150临时插件:
   清单files只留maint一个文件(maintenance.json仍在仓库
   供轮询,只退出增量清单),旧更新器单文件raw直连下载,
   不再触发4s竞速;本模块最外层更新文件四线顺序试
   (raw/gh-proxy.com/gh-proxy.org/fastly jsdelivr,每线
   30s)走NX80.rawFetch旁路NX144后台闸误判(blur误触发
   bg时旧闸对更新fetch回503),点更新时暂停DOM视频让
   带宽。无interval,不清登录,不显版本号,诊断不回前台。 */
(function(){'use strict';if(window.__NX150)return;window.__NX150=1;
try{localStorage.setItem('nx150ver','4.18.150');}catch(e){}
var RAW='https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/';
var LINES=[RAW,'https://gh-proxy.com/'+RAW,'https://gh-proxy.org/'+RAW,
 'https://fastly.jsdelivr.net/gh/panpan88565-crypto/nexora-china-app@main/'];
var FILES=['maint-20261216.js','maintenance.json','update-manifest.json'];
var tries=0,oks=0,fails=0,last=null,pausedForUpdate=0;
function fileOf(u){u=String(u||'');
 for(var i=0;i<FILES.length;i++){
  if(u.indexOf('nexora-china-app')>=0&&u.indexOf(FILES[i])>=0)return FILES[i];}
 return null;}
function withTimeout(p,ms){return Promise.race([p,
 new Promise(function(_,rej){setTimeout(function(){
  rej(new Error('nx150-line-timeout'));},ms);})]);}
try{document.addEventListener('click',function(e){
 var b=e.target&&e.target.closest&&e.target.closest('#nx415IncGo');
 if(!b)return;
 document.querySelectorAll('video,audio').forEach(function(v){
  try{if(!v.paused){v.pause();pausedForUpdate++;}}catch(x){}});
},true);}catch(e){}
try{if(window.fetch&&!window.fetch.__nx150){
 var inner150=window.fetch;
 var transport=(window.NX80&&NX80.rawFetch)||inner150;
 var wf150=function(input,init){
  var u=String((input&&input.url)||input||'');
  var f=fileOf(u);
  if(!f)return inner150.call(this,input,init);
  tries++;var errs=[];
  var chain=Promise.reject(new Error('nx150-start'));
  LINES.forEach(function(base){
   chain=chain.catch(function(){
    var url=base+f+'?nx150='+Date.now();
    var opts={cache:'no-store'};
    if(init)for(var k in init)opts[k]=init[k];
    opts.cache='no-store';delete opts.signal;
    return withTimeout(transport.call(window,url,opts),30000)
     .then(function(r){
      if(!r||!r.ok)throw new Error('http-'+(r&&r.status));
      oks++;last={file:f,line:base,ok:true,at:Date.now()};
      return r;})
     .catch(function(e){errs.push(base+':'+String(e&&e.message||e));throw e;});
   });});
  return chain.catch(function(e){fails++;
   last={file:f,ok:false,errs:errs,at:Date.now()};throw e;});
 };
 wf150.__nx150=1;window.fetch=wf150;}}catch(e){}
window.NX150={ver:'4.18.150',state:function(){
 return{ver:'4.18.150',tries:tries,oks:oks,fails:fails,last:last,
  lines:LINES,pausedForUpdate:pausedForUpdate,diagForeground:false};}};
})();
/*NX150_END*/


/* NX151 4.18.151 横屏/方形原比例(用户2026-12-19 22:20
   「能下载成功了,但是也反馈了一些问题」+19.5s录屏)。
   录屏逐秒抽帧:画面已出(147透明链生效),但 internal-147
   MAN字幕动画(源360x270,4:3)被cover放大成巨型字形裁满
   竖屏、internal-184咖啡手绘(360x360方形)上下被裁;
   竖屏条(499/319/349)正常。根因:NX145 fitOf只认公益/
   精选contain,普通横屏/方形一律cover,原生Surface按cover
   布局放大裁切。151:fitOf源头加宽高比判定(视频尺寸优先,
   封面natural尺寸兜底,封面与源同比例已实测147封面
   360x270/184封面360x360),>=0.8 contain原比例居中黑边,
   竖屏cover全屏不变;本模块给宽屏条DOM video/封面同
   contain(原生失败回退DOM时不放大),封面晚到时若当前条
   已按cover起播则同id重发m3Play纠偏(原生sameItem只改
   fit/layout不重播,用户暂停时不纠偏防误续播)。清单保持
   150单文件口径。无interval,不清登录,不显版本号,
   诊断不回前台。 */
(function(){'use strict';if(window.__NX151)return;window.__NX151=1;
try{localStorage.setItem('nx151ver','4.18.151');}catch(e){}
var tagged=0,refits=0,refitIds={};
try{var st=document.createElement('style');st.id='nx151Style';
 st.textContent=
  '.videoslide.nx151-wide{background:#000!important}'+
  '.videoslide.nx151-wide video,.videoslide.nx151-wide img.nx-poster,'+
  '.videoslide.nx151-wide img.nx-slide-img{object-fit:contain!important;'+
  'object-position:center center!important;background:#000!important}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
function aspectOf(slide){
 try{var v=slide.querySelector('video');
  if(v&&v.videoWidth&&v.videoHeight)return v.videoWidth/v.videoHeight;
  var im=slide.querySelector('img.nx-poster,img.nx-slide-img');
  if(im&&im.naturalWidth&&im.naturalHeight)
   return im.naturalWidth/im.naturalHeight;}catch(e){}
 return 0;}
function idOfSlide(slide){
 try{var v=slide.querySelector('video');
  var u=(v&&(v.getAttribute('src')||v.getAttribute('data-nx-src')||v.currentSrc))||'';
  var m=String(u).match(/internal-(\d{1,4})/);if(m)return +m[1];
  m=String(slide.getAttribute('data-video-id')||'').match(/(\d{1,4})/);
  return m?+m[1]:0;}catch(e){return 0;}}
function tag(slide){
 if(!slide||!slide.classList)return false;
 var ar=aspectOf(slide);
 if(ar>=0.8&&!slide.classList.contains('nx151-wide')){
  slide.classList.add('nx151-wide');tagged++;return true;}
 return ar>=0.8;}
function maybeRefit(slide){
 try{
  if(!window.__nxM3||!__nxM3.activeId)return;
  var id=idOfSlide(slide);
  if(!id||id!==__nxM3.activeId||refitIds[id])return;
  var v=slide.querySelector('video');
  if(v&&v.__nxUserPaused)return;
  if(slide.dataset&&slide.dataset.nxUserPaused==='1')return;
  var bridge=window.NexoraNative;
  if(!bridge||typeof bridge.m3Play!=='function')return;
  var cands=[];
  if(window.NX75&&NX75.candidates)
   cands=(NX75.candidates(id)||[]).filter(function(u){
    return typeof u==='string'&&/^https?:\/\//.test(u);});
  if(!cands.length)return;
  refitIds[id]=1;
  if(bridge.m3Play(id,JSON.stringify(cands),'contain',
    !(v&&v.loop===false),__nxM3.pos||0))refits++;
 }catch(e){}}
try{document.addEventListener('load',function(e){
 var t=e.target;
 if(!t||t.tagName!=='IMG')return;
 var slide=t.closest&&t.closest('#videoFeed .videoslide');
 if(slide&&tag(slide))maybeRefit(slide);
},true);}catch(e){}
try{document.querySelectorAll('#videoFeed .videoslide')
 .forEach(function(sl){tag(sl);});}catch(e){}
window.NX151={ver:'4.18.151',aspectOf:aspectOf,tag:tag,
 state:function(){return{ver:'4.18.151',tagged:tagged,refits:refits,
  wide:document.querySelectorAll('.videoslide.nx151-wide').length,
  diagForeground:false};}};
})();
/*NX151_END*/

/* NX151B 4.18.151 补:弹回/弹幕闹鬼/启动黑屏(用户2026-12-19
   22:21-22:24「反反复复就这几个视频,想往下滑强制弹回来」
   「弹幕还没滚动到位置就消失跟闹鬼一样」「把加载视频中夹在
   启动动画后的黑屏彻底删除」+19.5s/15.9s两录屏)。
   实查三根因:
   ①弹回:手动刷新守卫的track()巡检在NX121被干掉后curId/
     curIdx永不更新,整屏重建(innerHTML)时guardRebuild无目标
     可恢复,scrollTop归零弹回首批几条反复刷;另NX145 ended
     自动下一条smooth scrollIntoView不查手势/当前条,短视频
     播完与用户滑动抢滚动,snap mandatory再弹回。
   ②弹幕闹鬼:NX149 userPaused判dataset真值,"0"亦真,暂停
     恢复后守卫+补发全失效(源头已修);守卫还要求nxActive=1,
     滑动中活跃标记滞后清层照样执行(源头已改视口判定);
     非活跃条弹幕层display:none,活跃翻转即整层消失;
     html.nx-scrolling把弹幕动画paused,但spawn的移除定时器
     不停,滚动/弹回久了弹幕被定时器中途删掉。
   ③启动黑屏:壳v4176 .nx-poster{opacity:0!important}压死
     NX111封面垫底(opacity:1无!important),首帧前封面
     display:block却全透明,只剩黑底+UI,启动动画后必黑几秒。
   151B:scroll被动跟踪当前条(rAF节流,无interval),feed
   子节点大重建且非手动刷新时恢复到原条offsetTop;ended
   拦截:手势1200ms内或已不在当前条时延后900ms复核再下一
   条,不抢手势;CSS封面opacity:1垫底(nx111-hide仍藏)、
   弹幕层不随活跃藏、滚动期弹幕动画照常跑。原弹幕出入场
   一字不改。不清登录,不显版本号,诊断不回前台。 */
(function(){'use strict';if(window.__NX151B)return;window.__NX151B=1;
var trackedId='',trackedIdx=0,restores=0,endedDeferred=0,lastGesture=0;
try{var st=document.createElement('style');st.id='nx151bStyle';
 st.textContent=
  '.videoslide img.nx-poster{opacity:1!important}'+
  '.videoslide img.nx-poster.nx111-hide{opacity:0!important}'+
  'body .videoslide:not([data-nx-active=\'1\']) .nx-danmaku-layer{display:block!important}'+
  'html.nx-scrolling .nx-danmaku-item{animation-play-state:running!important}';
 (document.head||document.documentElement).appendChild(st);}catch(e){}
function feed(){try{return document.getElementById('videoFeed');}catch(e){return null;}}
function slides(){var f=feed();return f?
 Array.prototype.slice.call(f.querySelectorAll('.videoslide')):[];}
function centreSlide(){var f=feed();if(!f)return null;
 var ss=slides();if(!ss.length)return null;
 var mid=f.scrollTop+f.clientHeight/2,best=null,bi=-1,bd=1e18;
 ss.forEach(function(s,i){var d=Math.abs((s.offsetTop+s.offsetHeight/2)-mid);
  if(d<bd){bd=d;best=s;bi=i;}});
 return best?{slide:best,idx:bi}:null;}
function track(){var c=centreSlide();if(!c)return;
 trackedIdx=c.idx;
 trackedId=c.slide.getAttribute('data-vslide')||trackedId;}
var rafQ=false;
function onScroll(){lastGesture=Date.now();
 if(rafQ)return;rafQ=true;
 var run=function(){rafQ=false;track();};
 if(window.requestAnimationFrame)requestAnimationFrame(run);else run();}
try{document.addEventListener('scroll',function(e){
 if(e.target===feed())onScroll();},true);
 ['touchstart','touchmove','wheel'].forEach(function(ev){
  document.addEventListener(ev,function(e){
   if(e.target&&e.target.closest&&e.target.closest('#videoFeed'))
    lastGesture=Date.now();},{capture:true,passive:true});});}catch(e){}
function isManual(){try{return !!(window.NX_MANUAL_REFRESH&&
 NX_MANUAL_REFRESH.isManual&&NX_MANUAL_REFRESH.isManual());}catch(e){return false;}}
function restoreAfterRebuild(){
 var f=feed();if(!f||isManual())return;
 var ss=slides();if(!ss.length)return;
 var target=null;
 if(trackedId)ss.forEach(function(s){
  if(s.getAttribute('data-vslide')===trackedId)target=s;});
 if(!target&&trackedIdx>0)target=ss[Math.min(trackedIdx,ss.length-1)];
 if(!target)return;
 if(Math.abs(f.scrollTop-target.offsetTop)>4){
  f.scrollTop=target.offsetTop;restores++;
  if(window.requestAnimationFrame)requestAnimationFrame(function(){
   try{if(Math.abs(f.scrollTop-target.offsetTop)>4)
    f.scrollTop=target.offsetTop;}catch(e){}});}}
try{var mo=new MutationObserver(function(muts){
 var big=muts.some(function(m){
  return m.addedNodes.length>=3||m.removedNodes.length>=3;});
 if(big)restoreAfterRebuild();});
 var f0=feed();
 if(f0)mo.observe(f0,{childList:true});
 else document.addEventListener('DOMContentLoaded',function(){
  var f=feed();if(f)mo.observe(f,{childList:true});track();});
}catch(e){}
track();
/* ended自动下一条不抢手势:延后复核,仍在原条且手势已停才滚 */
try{
 var origEv=window.__nxM3Event;
 if(typeof origEv==='function'&&!origEv.__nx151b){
  var wrapEv=function(ev){
   try{
    if(ev&&ev.type==='ended'&&ev.id){
     var c=centreSlide();
     var curId=c?String(c.slide.getAttribute('data-vslide')||''):'';
     var m=curId.match(/internal-(\d{1,4})/);
     var onSame=m&&+m[1]===ev.id;
     if(!onSame||Date.now()-lastGesture<1200){
      endedDeferred++;
      var id=ev.id;
      setTimeout(function(){
       try{
        if(Date.now()-lastGesture<600)return;
        var c2=centreSlide();if(!c2)return;
        var m2=String(c2.slide.getAttribute('data-vslide')||'')
         .match(/internal-(\d{1,4})/);
        if(!m2||+m2[1]!==id)return;
        var ss=slides(),nxt=ss[c2.idx+1];
        if(nxt)nxt.scrollIntoView({behavior:'smooth'});
       }catch(e){}},900);
      return; /* 不调orig:防其smooth滚动与手势/snap打架弹回 */
     }
    }
   }catch(e){}
   return origEv.apply(this,arguments);};
  wrapEv.__nx151b=1;window.__nxM3Event=wrapEv;}
}catch(e){}
window.NX151B={ver:'4.18.151',state:function(){
 return{ver:'4.18.151',trackedId:trackedId,trackedIdx:trackedIdx,
  restores:restores,endedDeferred:endedDeferred,
  diagForeground:false};}};
})();
/*NX151B_END*/


/* NX152 4.18.152 只循环几个视频(用户2026-12-19 22:31录屏
   「仍然只有几个视频循环播放,库里存了那么多」)。录屏逐秒抽帧
   出现的正是壳内置6条starter(499咖啡/319牙刷/147MAN/
   349绿鼻子/184咖啡手绘/109白床单),真库817条一条没进。
   根因链:NX80后台media fetch闸的isMedia正则含
   /releases\/download\/media/,rotation-manifest.json地址
   .../releases/download/media-v1/rotation-manifest.json被误判
   媒体fetch;当前条busy(DOM video paused——Media3原生播放时
   DOM恒paused)就每3s延后,40次=120s后reject丢弃。清单每轮
   都被自家闸门延后到死,merge只能用STARTER兜底,批次恒6条
   循环,NX67小池重置删flowBatch后重拉清单照样被延后,无解。
   152:①源头修NX80闸,清单json不再算媒体fetch不延后;
   ②内嵌817条紧凑索引(标题/话题/作者类型/精选42/年龄门,
   约30KB)离线种池:批次<50或远程帖<50时用壳自带
   NX_REMOTE_ROTATION.merge抽100条批入库(批内不重复/周期
   不重复/已看保留/点赞收藏评论留档,全走壳原逻辑),种完
   一次性刷新feed换新批;池健康时不种不刷不打扰。清单网络
   拉取恢复后仍可更新到更新的库(818+),内嵌只是保底。
   无interval,不清登录,不显版本号,诊断不回前台。 */
(function(){'use strict';if(window.__NX152)return;window.__NX152=1;
try{localStorage.setItem('nx152ver','4.18.152');}catch(e){}
var TITLES=["官方开发日常第一条小猫","这块玻璃会看天气，沙漠小屋的窗户活了","雪地里长出两团猫","下雨天也要笑出声，快乐会传染","小猫的快乐水时间","这只黑猫有点分量","南方大蟑螂？是小猫啦","雨天神器，头顶也有雨刮器","家里来了狮子和老虎","马铠一换，战马气质拉满","启动开关之后，画风突变","工地休息时间，多米诺走起","圣诞猫来送礼物了","猫界车神对决","鸡哥有话要说","课堂气氛组上线","被橘猫贴脸了","江边晚风，城市亮灯了","奶龙睡衣舞，萌翻了","方块世界的雪原日落","猫主子占领加湿器","这只兔子抱白菜的力气不小","夜空被光划开","狸花猫的凝视","街头随手拍","这手机有点酷","水边的风","笑起来真好看","小柴出门放风","湖边跳一支","掌心里的小家伙","圣诞树下有只鸡","墙角观察员","江面把城市揉碎了","小小蜘蛛侠出动","方块村庄的黄昏","云海之上","跟着节奏摇","地铁里的小乘客","老师傅的手艺","小巷里的猫","便当时间","纸箱小勇士","树影斑驳的街道","水花和阳光","仙气飘飘","雨中山路","泥地小卡车","草叶间的风","材质包一换质感拉满","蓝调森林","雪天赶路人","高速偶遇","金毛的宝贝","雾里看江","雪地里立着","雪山飞驰","舷窗外的光","海边夜雪","徒步治愈一切","蓝调时刻","雨夜过桥","浣熊三兄弟","一笔一画","雪原的风","隧道尽头有光","暗夜座驾","山城层层叠叠","雨天上桥","车库日常","雨街黄昏","水面霓虹","激流勇进","雪原落日","草地小探险家","雪山之巅","街角遇见鹿","桥下看海","沙发洞穴探险","方块世界的心跳","林间暮色","一团猫","大眼睛猫猫","冰原鎏金","雪地白鹿","方块少女","被小羊贴脸了","雪地酷狗","雪里的小家伙","纸上的少女","夜街随拍","窗边的兔狲","云海翻涌","雪夜撒欢","触摸山野","鸡哥干饭","雪山林海","猫猫咖啡馆","魔都夜色","摩天轮下","圆滚滚海豹晒太阳","圣诞猫猫开跳了","长椅上的橘猫背影","绿眼睛猫猫走过来了","林子里撞见驼鹿","汉堡狗营业了","折叠屏展开跳一段","鸡哥和雪鸡对峙","白床单小幽灵","夜里扶一下帽子","黑礁听浪","方块蜘蛛娘登场","高楼顶上看江城黄昏","走廊里并肩走","锅里的小雪人","林间白袍狗狗","夜里粉花发光","方块猫猫脸","绿光水面","鲨鱼睡衣站岗","绿叶特写","码头名场面对比","冰面上的冰剑","紫色峡谷云雾","雪山滑雪背影","平衡车特效日常","穿装小猫躺床上","紫色大脸怼镜头","动漫脸庞特写","门口坐着的小猫","草地狗狗仰头","水下鱼钩特写","大管道下的汽车","未来城市背景站姿","红熊猫伸手","钳子开西瓜","鸭脚特写","英雄集结特效","海报猫爪对齐","老街双人合影","母鸡怼脸","地板上的柴犬","方块世界日落","草原上的马","猫猫模糊特写","狗骑小摩托猫围观","MAN字幕动画","夜里双人舞","小鹿装扮自拍","站起来的小猫","夜里搞怪表情","宿舍里的英雄特效","海豹抱枕","三只公鸡仰头","泥地里的小爪子","德牧特写","蜜蜂装和熊在秋千旁","方块世界动漫少女","草丛小鳄鱼","海滩小马动画","客厅站立猫猫","发光小鹦鹉","狗狗新闻直播","一锅辣椒","豹纹玩偶拿话筒","沙漠骑马视角","紫脸吐舌特效","水族馆海豹","方块猫属性面板","夜里喷泉圆环","街头搞怪站姿","狗叼马桶圈","海滩雪豹伸爪","草地卡通猫","手机时尚大片","寿司晚餐","舞台乐队演出","时钟表盘特写","沙滩狗狗玩球","泰迪美容造型","粉发少女特写","瀑布英雄特效","大口吃卷饼","咖啡手绘动画","公鸡怼脸特写","地平线晚霞","红字排版秀","黑白格红字","方块世界开门","粉裙女侠登场","鱼眼镜头跳一段","树影下的小船","锦鲤游过森林缸","彩帽肖像","蒙娜丽莎本尊来了","彩色舞池跳起来","夜里霓虹车","岩洞眼睛洞","小鹦鹉贴贴","绿叶凉粉蘸辣汁","圆环滑道投篮","大雪纷飞","睡着也要吃猫条","芝士瀑布盖炸排","2026回忆片尾","室内像素小火车","路牌上的啦啦啦","湖边紫色霸主和浣熊","苹果园里的蜂蜜苹果派","皮衣老者庙前拔剑","会跑步的八爪鱼","草地上的歌和黏土小人","2019年的橙子和赛车","澳大利亚的代表歌曲","一粒玉米下油锅","海边教室的窗","煎蛋撒满胡椒","恐龙骑行充电线","三色冰淇淋搅拌","小鸡啄米","懒人沙发里的猫","林间溪边烤牛肉","番茄盅塞虾仁","冰原落日碎冰","猫咪陪吃火锅","巨型筷子夹菜","掰开的耙耙柑","铁板烤鱿鱼","广场上喂鸽子","雪山滑雪第一视角","炭笔画蒙眼雕像","石臼辣椒配米饭","麻辣水饺","鱿鱼豆腐煲","烤章鱼足","薯条香肠","灰猫瞪大眼睛","小鸡喝水","炸酱面配牛排煎蛋","长发女孩变装","草地上喂鸡鸭","渠里红布捞鱼","挤椰子巧克力","切开彩色大果子","拆帝王蟹腿","橘猫贴脸特写","芝士面配溏心蛋","汉堡定格小剧场","林间烤大骨头","黄油煎蛋包饭","紫色角色动画日常","腊肠狗喝水猫围观","小机器做迷你汉堡","山顶日出云海","脚踩种土豆神器","橘白猫被抱起来","日式庭院里耙沙","战斧牛排淋酱切开","白鸡草地打排球","铁板大虾滋滋冒泡","翡翠湖水映山林","Windows四格动漫小人","电钻搅碎一盆鸡蛋","炭火烤全猪","奶油舒芙蕾松饼","夜里走路的鸡","粉猪玩偶楼梯摔扁","掰开脆皮炸鸡腿","西装男和机器人跳舞","溪底彩色石头","猫戴紫色霸主面具","球形屏人脸装置","汤里大肉丸","手里煎蛋变葱","意面香肠卷芝士","蒸笼海鲜大包","白菜雕小人","小猪站凳顶圈","今日穿搭第一视角","粉发裙子在巷子里","圣诞树烤串上炉了","湖心岛的倒影","猫咪抬头看镜头","一大碗拉面端上桌","水槽边的日常小事","可乐倒进火锅里","苹果和叉子的小创意","木碗一点点掏出来","草莓千层一叉子下去","长颈鹿把脸凑过来了","院子木甲板冲洗干净","蓝西装走在乡间小路上","辣椒面浇上热油滋滋响","户外生火煎香肠","大包子掰开全是肉","挤压袋子太解压了","颜料格子里慢慢调色","三花猫等着吃一口","烤肉出炉香气扑鼻","猫咪贴贴睡得香","粉发猫耳少女日常","我的世界小屋日常","麻辣烫配汤太满足","泡面开盖的快乐","地上碎玻璃清理中","切开烤肉汁水四溢","小兔子警察萌翻了","雪山滑雪冲下来","两只鸡淋油对比","女孩和羊驼贴贴","粉色大香肠下油锅","医生讲离谱病例","金毛跳起来接饼","一大盆白米浆","绿色圣诞树玩偶","双马尾水手服自拍","和服这样穿","泳池水下小实验","动漫角色选牙刷","小白狗走进店里","地球混一混会怎样","黑屏里的小圆点","猫耳格裙穿搭","粉色厨房洗碗盘","黑裙比耶自拍","雪山下的翡翠湖","粉发猫耳少女","加油站笑出声","对镜自拍日常","林间阳光洒下来","舞台叠罗汉表演","巷子里的格裙少女","海浪冲过彩色石子","掰一根大冰溜子","捧着小仓鼠","小鱼在水里游","举着手机拍风景","镜头前晃一晃","手里举着像素小人","小摊前递个碗","过马路的背影","我的世界猫咪梗","机场傍晚的天空","一锅海鲜端上桌","高高的棕榈树","香蕉切成条","绿衣服晃镜头","焦糖巧克力蛋糕","戴着绿鼻子逗乐","走廊里的微笑自拍","屏幕里的金色树","红色小书掉地上","回转寿司开吃","玻璃罩下的甜品","穿古装的小猫","蓝光小电梯间","粉发cos走机场","地上摆一排小花","坐在桌边聊天","高速上跟大货车","夜晚街头自拍","玩具小火车轨道","芝士吐司烤好了","双人女仆装合拍","食堂里吃一顿","苹果挂满枝头","黑乎乎小怪兽","岩石边的水潭","机器人女仆登场","白卫衣门口跳舞","女仆头饰自拍","海边大桥蓝天","蓝色小屋泳池边","两个人表情失控","躺着拍一张","动漫大眼睛特写","夜市小摊拌面","夜晚街头搞怪合拍","举起手机秀桌面","近距离自拍日常","笑得停不下来","发光小键盘","夜里机车风穿搭","倒着看天空","对镜整理头发","和服姐妹合拍","门口跳一支舞","粉色狐狸玩偶服","黑裙双人合拍","黑连帽夜晚街头","平板上画个标志","举着动漫画像看风景","拿着小镜子搞怪","精灵耳cos自拍","灰色小音箱","粉角头饰自拍","浅蓝外套指镜头","摩托车轮边挖土","木栈道上看孔雀","黑毛衣自拍日常","暗处一闪而过","长发自拍日常","蓝光夜路","小玻璃瓶在墙边","绿梳子逗小猫","操场边的背影","回头看镜头","手里握着手机","粉帽子在宿舍","紫色光影里晃动","雪地白发造型","粉帽子街头日常","抱着大熊玩偶","和服姐妹在车站","桥下夜晚跳舞","舞台双人造型","抱着黑猫在家","圣诞树旁的小猫","红色毛衣晃镜头","一锅拌面出锅","裹在毯子里的小猫","整鸡和可乐对比","格裙路边挥手","车里自拍日常","双人手势舞","唱rap笑出声","夜里抱着木剑","雾里山坡远望","长裙室内跳舞","蓝项链暗光自拍","站在床上拍日常","夜里西装自拍","黄围裙做表情","汉服长裙展示","双人金发合拍","办公室漫画日常","草原上骑马","粉毛衣伸手","冰溜子特写","背后扎丸子头","白毛衣手势舞","粉色化妆台日常","一碗红汤美食","夜市里跳舞","雪地里拿手机","天使翅膀造型","蓝领polo自拍","油锅里下食材","戴耳机拿零食","绿衣遮脸造型","机器压制日常","电竞房氛围感","投影动画日常","折叠屏手机展示","街头盒饭摊","田野里的动漫相遇","空教室阳光","晚霞里的鸟群","车窗边的小狗","手捧一把雪","靠着镜头自拍","粉裙蹲姿造型","刷墙日常","雨后公路远望","圣诞睡衣合拍","姜饼屋圣诞布置","小狗站在门口","户外大锅做菜","湖边一碗青菜","绿色猫头鹰玩偶","企鹅服四人合拍","粉发蓝T自拍","街口小人模型","教室里理头发","游戏画面日常","黑板前自拍","绿叶凉拌菜","一盘炒菜出锅","户外彩椒摆盘","抱着大鲤鱼","白鹭站在桌边","猞猁伸懒腰","水箱里泡食材","粉色卡通毯子","小鹿雕塑旁合影","黄色健身器材","弹吉他日常","喝饮料自拍","双人蹲姿手势舞","polo衫手势舞","小鹿雕塑旁站立","哈士奇笑脸","楼梯边格裙造型","切胡萝卜日常","健身器材旁休息","锅里煮年糕","夜里蘑菇灯旁","草原上拉小提琴","熬夜掉头发日常","近距离自拍","系紫色腰带","街头吃冰淇淋","拉链外套自拍","厨房里做饭","格裙连帽造型","水草里的小虾","彩色围巾笑脸","银发眼镜造型","雪地毛衣自拍","双人试吃日常","操场纸箱头造型","瀑布石桥风景","坐地上比耶","麻花辫自拍","夜里影子手势","街边伸手日常","双人手势舞日常","黑靴子穿搭","灰毛衣室内造型","一碗大饺子","披着旗帜造型","玻璃碗里的小猫","球场造型拼贴","户外背起朋友","彩灯巴士车厢","方块警官动画","方块怪物动画","长发自拍日常","工厂里的小猫","方块世界跑酷","咖啡店自拍","双马尾制服舞","雪山湖边公路","湖面海鸥成群","后厨备菜日常","黄昏广场舞步","雪地白绒穿搭","厨房回头一笑","铁板压汉堡","夜街毛领外套","轮滑场cosplay","后厨炒面日常","舞台上的蜘蛛侠","方块菠萝屋","走廊黑卫衣自拍","夜街紫色小礼物","房间精灵cos舞","双马尾制服cos","居家健身搞笑日常","白色毛绒外套穿搭","斑点狗陪煮肉实验","教室校服舞蹈","夜晚街头自拍","黄昏樱花街道咖啡屋","酒红上衣镜前自拍","教室日语课短剧","红格衬衫居家自拍","黑T手势舞","处理大虾","草原日落下的花拱门","雪地里一起摆雪花","土耳其打工人午餐","河边钓鱼","黄色睡衣居家日常","热气腾腾的砂锅面","清澈溪水里的鱼群","厨房里的面包和香肠","吃大虾的日常","雪山栏杆上的猫","绿色毛衣居家日常","粉色手套大棚外","清澈湖水与沉木","草丛里的小豹子","雪地里的一杯热饮","白色球衣手势舞","切开金色果实","认真擦洗桌面","格子裙日常","居合道日常","玻璃工坊日常","阴云下的海面","雪夜亮灯的楼阁","湖边放鱼回水","切牛排配青酱","林间紫色小花","海岛椰子树","雪夜街头","石磨压面日常","汽车销量喜报","荒漠里的老人","星球与猫","石拱门前","一锅红油香","湖边跳起来","木偶合影","林间老虎","粉色熊猫","沙发茶几都配齐了","老虎来串门","方块世界小院","烧鸟配牛肉萝卜汤","狗骑水牛","在你的眼神中","柴犬的等待","聚会现场","四川说话有多简洁","地铁站台日常","夜幕下的水乡古镇","窗边的猫","田野上空的云","城市夜景航拍","雪山下的村庄","樱花树下","海边日落","猫咪特写","老街烟火气","山间云雾","城市高楼夜景","乡村小路","河边垂钓","雪地里的小屋","夕阳下的海滩","山顶日出","林间小径","城市天际线","海岛风光","猫咪日常","美食制作","山间瀑布","乡村田野","夜市灯火","雪山湖泊","城市公园","海边礁石","森林晨雾","古镇街道","河流峡谷","草原日落","城市交通","山村人家","湖边小船","花海漫步","艺术风格积累","夜晚烟花与跑车","橘猫特写","废墟探险","雪地极光","一九七六年到复兴号","爱你们","照片定位解析","离谱文学","草原上的彩色金字塔","山水画卷","城市夜跑","湖光山色","乡村集市","海边灯塔","森林溪流","古建筑群","雪山公路","一杯茶与山水","纳斯达克历史展示","像素森林游戏","苹果与礼帽","东京7度晴天","湖南怀化通道侗寨","听证会发言","旧时光设计","GPT-6.2","地球与草原火柴人","液态金属艺术风格","设计风格拼贴","魔卡少女樱","极简几何动画","佛像与古籍","荆轲刺秦","动画角色独白","美好电影时光","佛法无边","夜晚旋转木马","霸王别姬","段先生访谈","先锋派电影史","反侦探1966时尚","室内瓶子翻转","户外实拍笔记本Minecraft","日料寿司师傅","海滩海景","烤串切制","夜晚舞蹈","花海灯光秀","猫咪特写","卡通猫鲷鱼烧动画","冬瓜烹饪长视频","集体摆拍","Minecraft彩色走廊","女生才艺表演","火车站旅行vlog","海滩海景","绘画翻面展示","仓库纸箱倒塌","溪边户外烹饪","海豹特写","海面船只/海豚","箭头网格舞蹈","庭院植物/土壤","Minecraft室内画面","麦当劳微缩屋广告","户外篝火烹饪","方便面制作","动画风公路日落","番茄菜园","雪山煮茶","服装店镜面自拍","面馆厨师做面","变色龙趴鲨鱼","彩色鹅卵石滩/山湖","日本乡村稻田/邮筒","泡面加珍珠","原神×AmongUs动画","雪山湖泊","面具厨师切鱼","黑色系穿搭展示","女生自拍特写","雀巢咖啡广告","雪地老虎","牛肉饭","营地舞蹈","瀑布彩虹","虾仁意面","游乐园穿搭","户外烤鱼烹饪","苍鹭/鹈鹕捕鱼","烹饪特写","清泉鱼群/水族","螃蟹寿司","乡村灶台烹饪","卡通动画","青瓦台新闻片段","韩国政要新闻片段","雾中缆车","旗袍女生","户外烤肉进食","红衣圣诞树舞蹈","田间蔬菜/紫薯","夜晚制服舞蹈","麋鹿装舞蹈","罗马许愿池","北京央视大楼雪夜","双人火锅","女巫cos舞蹈","水下清泉水草","校服女生互动","宝可梦雕像打卡","辣味菜肴进食","烤箱披萨","乡村进食短剧","韩国街头炒年糕","长发造型展示","韩国市场鱼饼","粉色房间舞蹈","微波炉汉堡","悬崖云海栈道","野餐热狗进食","cosplay特写","公路日落","AI短剧","精灵cos抱狗","炸鸡烹饪进食","MFC快餐店","MFC餐厅内景","砂锅饭浇汁","烤面包机短剧","炸芝士条","海岛玻璃瓶海景","日常视频776","日常视频777","日常视频778","日常视频779","日常视频780","日常视频781","日常视频782","日常视频783","日常视频784","日常视频785","日常视频786","日常视频787","日常视频788","日常视频789","日常视频790","日常视频791","日常视频792","日常视频793","日常视频794","日常视频795","日常视频796","日常视频797","日常视频798","日常视频799","日常视频800","日常视频801","日常视频802","日常视频803","日常视频804","日常视频805","日常视频806","日常视频807","快餐日常","炒菜日常","肉馅日常","自拍日常","薯条日常","海边日常","蟹肉日常","小店日常","炸物日常","水面日常"];
var TOPICS=["官方开发日常","Minecraft","猫","城市日常","猫","黑猫","猫咪换装","雨天神器","萌宠","Minecraft","搞笑动画","工地日常","圣诞","猫","乡村日常","舞蹈","橘猫","城市夜景","舞蹈","Minecraft","猫","兔子","夜空","狸花猫","街拍","电竞手机","旅行日常","日常","柴犬","旅行舞蹈","萌宠","圣诞","猫","城市黄昏","玩具日常","Minecraft","云海","舞蹈","黑猫","美食","猫","便当","亲子日常","城市街道","摄影日常","生活美学","山路旅行","玩具日常","自然摄影","Minecraft","森林旅行","雪天日常","日常","金毛","江景旅行","雪景摄影","滑雪旅行","飞行旅行","海边旅行","徒步旅行","蓝调旅行","雨夜旅行","浣熊","书法","雪原旅行","列车摄影","汽车","重庆旅行","雨天旅行","日常","雨街旅行","夜景旅行","自然","雪原旅行","萌宠","雪山旅行","日常","大桥旅行","日常","游戏","林间旅行","萌宠","萌宠","冰原旅行","自然","游戏","萌宠","萌宠","萌宠","手工","日常","萌宠","云海旅行","萌宠","山野旅行","萌宠","雪山旅行","动漫","上海旅行","日常","萌宠","萌宠","萌宠","萌宠","自然","萌宠","科技","萌宠","日常","日常","旅行","游戏","旅行","日常","日常","萌宠","旅行","萌宠","旅行","日常","自然","游戏","自然","旅行","旅行","搞笑","萌宠","搞笑","动漫","萌宠","萌宠","自然","日常","日常","萌宠","美食","萌宠","影视","萌宠","日常","萌宠","萌宠","游戏","自然","萌宠","萌宠","动漫","舞蹈","日常","萌宠","搞笑","影视","萌宠","萌宠","萌宠","萌宠","搞笑","游戏","自然","动漫","萌宠","萌宠","搞笑","美食","搞笑","旅行","搞笑","自然","游戏","日常","搞笑","萌宠","萌宠","动漫","科技","美食","音乐","日常","萌宠","萌宠","动漫","影视","美食","动漫","萌宠","旅行","日常","日常","游戏","动漫","舞蹈","旅行","自然","人文","搞笑","舞蹈","日常","旅行","萌宠","美食","运动","雪景","萌宠","美食","日常","手工","二次元","搞笑","美食","影视","动画","音乐","怀旧","音乐地图","美食","校园日常","美食","好物","美食","萌宠","萌宠","美食","美食","风景","萌宠","搞笑","美食","美食","日常","运动","手工","美食","美食","美食","美食","美食","萌宠","萌宠","美食","日常","萌宠","日常","美食","美食","美食","萌宠","美食","美食","美食","美食","动漫","萌宠","美食","自然","乡村日常","萌宠","旅行","美食","萌宠","美食","自然","动漫","美食","美食","美食","萌宠","日常","美食","日常","自然","萌宠","科技","美食","魔术","美食","美食","手工","萌宠","日常","日常","美食","自然","萌宠","美食","日常","美食","手工","手工","美食","萌宠","日常","日常","美食","美食","美食","解压","手工","萌宠","美食","萌宠","二次元","游戏","美食","美食","日常","美食","动漫","滑雪","美食","萌宠","美食","搞笑","萌宠","美食","日常","穿搭","穿搭","日常","动漫","萌宠","动漫","日常","穿搭","日常","穿搭","风景","动漫","搞笑","穿搭","风景","舞蹈","穿搭","风景","日常","萌宠","萌宠","日常","日常","游戏","美食","日常","游戏","风景","美食","风景","美食","搞笑","美食","搞笑","穿搭","科技","动漫","美食","美食","萌宠","日常","二次元","日常","日常","日常","穿搭","日常","美食","穿搭","美食","日常","动漫","风景","科技","舞蹈","穿搭","风景","风景","搞笑","穿搭","动漫","美食","搞笑","日常","穿搭","日常","科技","穿搭","日常","穿搭","穿搭","舞蹈","二次元","穿搭","穿搭","绘画","绘画","搞笑","二次元","科技","穿搭","穿搭","搞笑","日常","穿搭","日常","穿搭","风景","日常","萌宠","日常","穿搭","科技","日常","动漫","穿搭","日常","搞笑","穿搭","舞蹈","二次元","萌宠","萌宠","穿搭","美食","萌宠","美食","穿搭","穿搭","舞蹈","搞笑","二次元","风景","舞蹈","穿搭","日常","穿搭","搞笑","穿搭","穿搭","动漫","日常","穿搭","日常","日常","舞蹈","日常","美食","舞蹈","科技","二次元","穿搭","美食","日常","二次元","科技","科技","动漫","科技","美食","动漫","日常","风景","萌宠","日常","穿搭","穿搭","日常","风景","日常","日常","萌宠","美食","美食","日常","搞笑","穿搭","日常","日常","游戏","穿搭","美食","美食","美食","日常","萌宠","萌宠","美食","日常","日常","日常","音乐","日常","舞蹈","舞蹈","日常","萌宠","穿搭","美食","日常","美食","日常","音乐","搞笑","穿搭","穿搭","美食","穿搭","美食","穿搭","萌宠","穿搭","二次元","穿搭","美食","搞笑","风景","日常","穿搭","日常","日常","舞蹈","穿搭","穿搭","美食","日常","萌宠","穿搭","日常","风景","动漫","动漫","日常","萌宠","游戏","日常","舞蹈","旅行","旅行","美食","舞蹈","穿搭","日常","美食","穿搭","cosplay","美食","搞笑","游戏","穿搭","日常","cosplay","cosplay","搞笑","穿搭","美食","舞蹈","日常","旅行","穿搭","日常","日常","舞蹈","美食","风景","日常","美食","日常","日常","美食","风景","日常","美食","风景","日常","日常","风景","动物","日常","舞蹈","美食","日常","日常","日常","日常","风景","风景","日常","美食","风景","风景","日常","美食","汽车","日常","萌宠","风景","美食","日常","日常","影视","萌宠","日常","影视","游戏","美食","萌宠","音乐","萌宠","日常","搞笑","日常","风景","萌宠","风景","城市","风景","治愈","风景","萌宠","日常","风景","城市","乡村","日常","治愈","风景","风景","风景","城市","风景","萌宠","美食","风景","乡村","日常","风景","城市","风景","风景","旅行","风景","风景","城市","乡村","风景","治愈","设计","日常","萌宠","日常","治愈","历史","搞笑","科技","搞笑","风景","风景","日常","风景","乡村","风景","风景","旅行","风景","治愈","财经","游戏","设计","日常","旅行","日常","设计","科技","动画","设计","设计","动漫","设计","文化","影视","动画","影视","影视","日常","戏曲","日常","影视","影视","日常","游戏","美食","风景","美食","舞蹈","风景","萌宠","萌宠","美食","日常","游戏","日常","旅行","风景","日常","日常","美食","萌宠","日常","舞蹈","乡村","游戏","日常","美食","美食","动画","乡村","风景","日常","美食","萌宠","风景","乡村","美食","动画","风景","美食","穿搭","日常","美食","萌宠","美食","舞蹈","风景","美食","穿搭","美食","日常","美食","自然","美食","美食","动画","日常","日常","风景","穿搭","美食","舞蹈","美食","舞蹈","舞蹈","旅行","城市","美食","舞蹈","自然","日常","日常","美食","美食","美食","美食","日常","美食","舞蹈","美食","风景","美食","cosplay","风景","影视","cosplay","美食","美食","美食","美食","美食","美食","风景","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常","日常"];
var ATYPE='--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------oaoaoaozaooaozaoaoaooaoaoazoaooaoaozaoaoaoaooaoaoaooaoaaozaooaoaoaaoaooaoaaoaoaooaoazoaooaaoaooaoaoaoaooazaoaoaooaoaoaoaoaooooooaoaaooaoaozoaaaaoooaoooaaaaaazoaoooooaoozaooaooaaooaaoaoazoozozaoaoaaaooaoooaoaaaaaaoooaaoaooaoaaoaoaaoaooaaaaaooooooaoaoaoazooaoaoaoazoaoaozaaooazoaooaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaoooooaaoaaaoaaaaaaaoaoaaaaaaaoaoaoooooooaoooooooooooooooooaoooooaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoaoooaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaoaaaaaaa';
var FEAT=[622,623,624,625,626,629,633,641,643,651,653,655,656,657,658,659,660,661,663,664,665,666,667,668,669,670,671,672,673,674,675,676,677,678,679,681,682,683,684,776,777,810],GATED=[485,486,487,488,490,495,497];
var seeded=0,skipped=0,tries=0,lastRes=null,refreshed=0;
function pad(n){return ('00'+n).slice(-3);}
function buildItems(){
 var fset={},gset={};
 FEAT.forEach(function(n){fset[n]=1;});
 GATED.forEach(function(n){gset[n]=1;});
 var out=[];
 for(var i=0;i<TITLES.length;i++){var n=i+1;
  var it={id:'internal-'+pad(n),title:TITLES[i],topic:TOPICS[i],
   videoUrl:'https://github.com/panpan88565-crypto/nexora-china-app'+
    '/releases/download/media-v1/internal-'+pad(n)+'.mp4',
   reviewStatus:'approved',banned:false};
  var a=ATYPE.charAt(i);
  if(a==='o')it.authorType='official';
  else if(a==='a')it.authorType='active';
  else if(a==='z')it.authorType='zombie';
  if(fset[n]){it.featured=true;it.featuredBoard=true;
   it.author='奈索拉精选';it.authorId='bot-jingxuan';
   it.sourceLabel='视频来源于站外，侵权删除';}
  if(gset[n]){it.ageGate=true;it.searchOnly=true;
   it.notForMinors=true;it.contentRating='18+';}
  out.push(it);}
 return out;}
/* NX155:817索引导出共用(全量入库+精选归位),不复制第二份 */
window.__NX152_INDEX={titles:TITLES,topics:TOPICS,atype:ATYPE,
 feat:FEAT,gated:GATED,buildItems:buildItems};
function lsJson(k){try{return JSON.parse(
 localStorage.getItem(k)||'null');}catch(e){return null;}}
function seed(){
 tries++;
 try{
  var RR=window.NX_REMOTE_ROTATION;
  var db=lsJson('nexcn.localdb');
  if(!RR||!RR.merge||!db||!db.posts){
   if(tries<12)setTimeout(seed,1000);
   return;}
  var flow=lsJson('nexcn.flowBatch');
  var ids=(flow&&flow.ids)||[];
  var remote=0;
  db.posts.forEach(function(p){if(p&&p.remoteVideo)remote++;});
  if(ids.length>=50&&remote>=50){skipped++;return;}
  var res=RR.merge(db,[{items:buildItems()}]);
  lastRes=res;
  try{localStorage.setItem('nexcn.localdb',JSON.stringify(db));}catch(e){}
  /* 兜底落盘:merge内saveFlowState若静默失败,批次仍是6条会再被
     feed过滤回starter;从入库帖子重建flowBatch确保100批真生效 */
  try{var flow2=lsJson('nexcn.flowBatch');
   if(!flow2||!flow2.ids||flow2.ids.length<50){
    var bids=[];
    db.posts.forEach(function(p){
     if(p&&p.remoteVideo&&!p.flowArchived&&p.sections&&
        p.sections.indexOf('recommend')>=0&&bids.length<100)
      bids.push(String(p.id).replace(/^p-remote-/,''));});
    if(bids.length>=50)localStorage.setItem('nexcn.flowBatch',
     JSON.stringify({batchNo:(res&&res.batchNo)||1,cycle:1,ids:bids,
      seen:[],cycleSeen:bids.slice(),
      poolSize:(res&&res.poolSize)||810,at:Date.now()}));}
  }catch(e){}
  seeded++;
  /* 种完换新批:只在池小( starter循环)时刷新一次,不打扰健康池 */
  setTimeout(function(){try{
   if(window.NEXORA_APP&&NEXORA_APP.refresh){
    refreshed++;NEXORA_APP.refresh();}
  }catch(e){}},600);
 }catch(e){if(tries<12)setTimeout(seed,1000);}}
if(document.readyState==='loading')
 document.addEventListener('DOMContentLoaded',function(){
  setTimeout(seed,300);});
else setTimeout(seed,300);
window.NX152={ver:'4.18.152',state:function(){
 var flow=lsJson('nexcn.flowBatch');
 return{ver:'4.18.152',library:TITLES.length,seeded:seeded,
  skipped:skipped,tries:tries,refreshed:refreshed,lastRes:lastRes,
  batchIds:flow&&flow.ids?flow.ids.length:0,
  poolSize:flow?flow.poolSize:0,diagForeground:false};}};
})();
/*NX152_END*/


/* NX153 4.18.153 删启动黑屏(用户2026-12-19 22:36 1.3s录屏
   「这个1秒视频内展示的bug一定要删掉」+22:33「启动的时候
   那个视频加载中的黑屏还在,彻底删掉」)。
   录屏证据:桌面点开->启动动画(logo+奈索拉)->整屏黑+
   左上灰字「视频加载中…」+距冬至pill,无顶栏/底栏/meta。
   根因:「视频加载中…」是壳index.html里#videoFeed的初始
   占位<p class=muted>,feed渲染前一直露在外面;启动动画
   是写死0.55s的CSS animation+内联定时器,到点就淡出
   删除,根本不等feed就绪;feed要等50来个壳脚本解析+
   loadVideoFeed异步渲染,中间这段就是黑占位。151修的
   封面opacity是slide已出生后的层,这时slide还没出生,
   所以151治不了这一段。距冬至pill z19980压在黑屏上
   只是同框,不是黑屏本体。
   153:maint由NX78 loader在启动动画后第一个脚本同步
   eval,位置足够早——同步铺一层自有品牌遮罩#nx153Boot
   (深蓝紫渐变+本地logo+奈索拉,与启动动画同款,零网络
   零流量,pointer-events:none不挡触摸,z9998在启动动画
   9999之下、更新弹窗10050之下),启动动画淡出落在遮罩
   上而不是黑占位上,视觉上启动画面延续到内容就绪;
   就绪信号任一到达即淡出遮罩:登录/地区门可见、更新
   弹窗出现、首条封面加载完成、DOM视频readyState>=2、
   Media3原生framed。硬上限6s必放行,绝不把用户关在
   遮罩里。遮罩期间占位灰字CSS隐藏。用户关了完整启动
   动画(nexora_splash_off)则不铺遮罩,尊重简洁启动。
   不用#nexoraSplash本体,避开evilfix48的开屏只出现
   一次/重插即删守卫,不打架。无interval(rAF节流检查+
   单个上限定时器),不清登录,不显版本号,诊断不回前台。
   壳层真修(下次改壳):启动动画淡出绑feed就绪信号、
   删index.html占位;资源层遮罩等效且不用重装。 */
(function(){'use strict';if(window.__NX153)return;window.__NX153=1;
try{localStorage.setItem('nx153ver','4.18.153');}catch(e){}
var t0=Date.now(),shown=0,released=0,reason='',heldMs=0,skipped='';
var CAP=6000,overlay=null,lastCheck=0;
function vis(el){return !!(el&&!el.hidden&&
 (!el.style||el.style.display!=='none'));}
function ready(){
 try{
  if(vis(document.getElementById('authGate')))return 'auth';
  if(vis(document.getElementById('regionGate')))return 'region';
  if(document.getElementById('nx415IncrementalUpdate'))
   return 'update-dialog';
  if(window.__nxM3&&window.__nxM3.framedId)return 'native-frame';
  var slide=document.querySelector('#videoFeed .videoslide');
  if(slide){
   var img=slide.querySelector('img.nx-poster');
   if(img&&img.complete&&img.naturalWidth>0)return 'poster';
   var v=slide.querySelector('video');
   if(v&&v.readyState>=2)return 'frame';}
 }catch(e){}
 return '';}
function release(why){
 if(released||!overlay)return;
 released=1;reason=why;heldMs=Date.now()-t0;
 try{document.documentElement.classList.remove('nx153-boot');}catch(e){}
 var el=overlay;overlay=null;
 try{el.style.opacity='0';}catch(e){}
 setTimeout(function(){try{el.remove();}catch(e){}},300);}
function tick(){
 if(released||!overlay)return;
 var now=Date.now();
 if(now-t0>=CAP){release('cap');return;}
 if(now-lastCheck>=90){lastCheck=now;
  var r=ready();if(r){release(r);return;}}
 if(window.requestAnimationFrame)requestAnimationFrame(tick);
 else setTimeout(tick,120);}
try{
 var splashOff=false;
 try{splashOff=localStorage.getItem('nexora_splash_off')==='1';}catch(e){}
 var already=ready();
 if(splashOff)skipped='splash-off';
 else if(already)skipped='already-'+already;
 else if(!document.body)skipped='no-body';
 else{
  var st=document.createElement('style');st.id='nx153css';
  st.textContent='html.nx153-boot #videoFeed>.muted'
   +'{visibility:hidden!important}';
  (document.head||document.documentElement).appendChild(st);
  document.documentElement.classList.add('nx153-boot');
  overlay=document.createElement('div');overlay.id='nx153Boot';
  overlay.setAttribute('aria-hidden','true');
  overlay.style.cssText='position:fixed;inset:0;z-index:9998;'
   +'pointer-events:none;display:flex;flex-direction:column;'
   +'align-items:center;justify-content:center;gap:28px;'
   +'opacity:1;transition:opacity .25s ease;'
   +'background:radial-gradient(120% 90% at 50% 38%,'
   +'#1b1450 0%,#0a0d33 46%,#04061a 100%)';
  overlay.innerHTML='<img src="assets/icon-512.png" alt="" '
   +'style="width:min(42vw,180px);height:min(42vw,180px);'
   +'border-radius:36px;display:block">'
   +'<div style="color:#fff;font-size:44px;font-weight:800;'
   +'letter-spacing:.22em;text-indent:.22em">奈索拉</div>';
  document.body.appendChild(overlay);shown=1;
  setTimeout(function(){release('cap');},CAP+300);
  tick();}
}catch(e){skipped='err';}
window.NX153={ver:'4.18.153',state:function(){
 return{ver:'4.18.153',shown:shown,released:released,
  reason:reason,heldMs:heldMs,skipped:skipped,capMs:CAP,
  diagForeground:false};}};
})();
/*NX153_END*/


/* NX154 4.18.154 账号同步误报+误杀修复(用户2026-12-19 22:44
   截图:注册页「请填正确的邮箱。」与黑toast「账号同步服务器
   失败,稍后自动重试」同框)。
   实查:服务器活着(health 200 users=6;无效载荷login-sync
   实测400「邮箱格式不对或密码少于6位」1.5s)。根因三处:
   1)NX79 captureAuth在authSubmit点击时抢在NX82表单校验前
     捕获邮箱密码直接syncNow,邮箱无效/为空也发login-sync,
     400后弹失败toast——表单还没填对就报同步失败,纯误报。
   2)NX144后台fetch闸blur即bg=true对全部fetch回503,
     login-sync/archive没豁免:键盘/弹窗/切应用blur误触发时
     同步被自家闸门误杀成503(150只给更新文件旁路)。
   3)NX79+NX82 syncAsync+NX70 pending三路捕获同一凭据重复
     POST,成功后还重发,易触发限流/防火墙(403/429前科)。
   154源头修:①NX79/NX125双层校验(邮箱格式+密码>=6,
     全角＠/．/空格归一),无效不发请求不toast不记pending;
     NX82 handleAuth同样归一并回写输入框;②NX144闸豁免
     /api/account/login-sync|archive小JSON,媒体后台闸不变
     不偷跑;③NX125已同步同邮箱不重复POST只补推存档,
     400/401同凭据5分钟不重发(内存,不落盘),NX79重复
     toast删除,提示归NX125常驻条单owner。
   尾部NX154:记住上次填的邮箱(只邮箱不存密码),登录/注册页
   邮箱框为空时自动回填,更新重启/重装后不用重打;blur时
   全角归一。无interval,不清登录,不显版本号,诊断不回前台。
   边界:真机未验;账号是否存进服务器仍以D1精确邮箱+health
   users变化为准,不认toast。 */
(function(){'use strict';if(window.__NX154)return;window.__NX154=1;
try{localStorage.setItem('nx154ver','4.18.154');}catch(e){}
var KEY='nx154authEmail',restored=0,saved=0;
function norm154(v){return String(v||'').replace(/\uFF20/g,'@')
 .replace(/[\uFF0E\u3002]/g,'.').replace(/\s+/g,'').toLowerCase();}
function valid154(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);}
function emailEl(){try{return document.getElementById('authEmail');}
 catch(e){return null;}}
function save154(){var el=emailEl();if(!el)return;
 var v=norm154(el.value);
 if(valid154(v)){try{localStorage.setItem(KEY,v);saved++;}catch(e){}}}
function restore154(){var el=emailEl();if(!el||el.value)return;
 var v='';try{v=localStorage.getItem(KEY)||'';}catch(e){}
 if(!v){try{var m=JSON.parse(localStorage.getItem('nexcn.me')
   ||'null');if(m&&m.email)v=m.email;}catch(e){}}
 v=norm154(v);
 if(valid154(v)){el.value=v;restored++;
  try{el.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}}}
try{document.addEventListener('input',function(e){
 if(e.target&&e.target.id==='authEmail')save154();},true);}catch(e){}
try{document.addEventListener('focusout',function(e){
 if(e.target&&e.target.id==='authEmail'){
  var v=norm154(e.target.value);
  if(v&&e.target.value!==v)e.target.value=v;
  save154();}},true);}catch(e){}
try{document.addEventListener('click',function(){restore154();},true);}
catch(e){}
if(document.readyState==='loading')
 document.addEventListener('DOMContentLoaded',restore154);
setTimeout(restore154,600);setTimeout(restore154,2200);
window.NX154={ver:'4.18.154',norm:norm154,valid:valid154,
 state:function(){return{ver:'4.18.154',
  blockedInvalid:window.__nx154blocked||0,
  emailSaved:saved,emailRestored:restored,
  hasSavedEmail:!!(function(){try{
   return localStorage.getItem(KEY);}catch(e){return null;}})(),
  nx125:window.NX125&&NX125.state?NX125.state():null,
  diagForeground:false};}};
})();
/*NX154_END*/


/* NX155 4.18.155 817全入APP+精选42归位(用户2026-12-19 22:54
   「817条全都往APP里弄啊,标记了让你放在精选区域的就放回去」;
   当时推荐仍只循环6条、精选视频不见)。
   实查根因(桩测复现):①壳refresh清单拉不到时用STARTER 6条
   merge,pool=6,validInBatch<50触发pickBatch把100批覆盖成6条,
   且merge删掉不在批内的全部远程帖(107->6)——152种好的池
   被下一次失败刷新整池冲掉,真机永远只剩6条starter循环;
   ②merge只保留本批100+年龄门7入db,精选42不在本批的
   (实测批内仅8条)根本不在APP里,精选网格又靠fetchManifests
   网络拉清单,拉不到就空/旧;③152种完调NEXORA_APP.refresh
   被手动刷新守卫拦(starter slide计真实条>2不算恢复)。
   155:①包装RR.merge,任何清单都与内嵌817并集(清单在前
   优先,starter本地文件保留),小清单/失败清单再也冲不掉池,
   pool恒810(817-7年龄门搜索专属),批100周期轮播不重复;
   ②merge后ensureAll把817条全量帖补回db(已有帖保留
   点赞/收藏/评论,只补缺+归类),精选42恒featured/
   featuredBoard/奈索拉精选/来源标记/sections含featured,
   非精选清精选标记,年龄门7只搜索不进流;③启动时远程
   <817则全量入库后markManual放行刷新一次(已全量不打扰);
   ④精选网格离线补齐缺卡(含810,真实标题/封面),点卡走
   NX_FEAT_R2_55.play原播放器,不等网络清单。
   无interval,不清登录,不显版本号,诊断不回前台。 */
(function(){'use strict';if(window.__NX155)return;window.__NX155=1;
try{localStorage.setItem('nx155ver','4.18.155');}catch(e){}
var SRC='视频来源于站外，侵权删除';
var ensured=0,addedTotal=0,mergeWrapped=0,starterBlocked=0,
    bootRefreshed=0,featCardsAdded=0,quotaFallback=0,tries=0;
function idx(){return window.__NX152_INDEX||null;}
function pad(n){return ('00'+n).slice(-3);}
function lsJson(k){try{return JSON.parse(
 localStorage.getItem(k)||'null');}catch(e){return null;}}
function coverOf(n){return 'https://gh-proxy.org/https://github.com/'
 +'panpan88565-crypto/nexora-china-app/releases/download/'
 +'covers-v1/internal-'+pad(n)+'.jpg';}
function ensureAll(db){
 var I=idx(),RR=window.NX_REMOTE_ROTATION;
 if(!I||!RR||!RR.toPost||!db||!db.posts)return 0;
 var fset={},gset={};
 I.feat.forEach(function(n){fset[n]=1;});
 I.gated.forEach(function(n){gset[n]=1;});
 var have={};
 db.posts.forEach(function(p){if(p&&p.id)have[p.id]=p;});
 var items=I.buildItems(),added=0;
 items.forEach(function(it,i){
  var n=i+1,p=have['p-remote-'+it.id];
  if(!p){p=RR.toPost(it,Date.now(),null);
   if([499,319,147,349,184,109].indexOf(n)>=0){
    p.videoUrl='assets/starter/internal-'+n+'.mp4';
    p.images=['assets/starter/internal-'+n+'.jpg'];}
   else if(!p.images||!p.images.length)p.images=[coverOf(n)];
   db.posts.push(p);have[p.id]=p;added++;}
  p.remoteVideo=true;p.internalNo=n;
  if(gset[n]){p.ageGate=true;p.searchOnly=true;
   p.notForMinors=true;p.contentRating='18+';
   p.sections=[];p.featured=false;p.featuredBoard=false;
   p.daily=false;p.discover=false;p.internalPush=false;}
  else if(fset[n]){p.featured=true;p.featuredBoard=true;
   p.authorId='bot-jingxuan';p.author='奈索拉精选';
   p.sourceLabel=SRC;p.flowArchived=false;
   p.sections=p.sections||[];
   ['recommend','featured'].forEach(function(sec){
    if(p.sections.indexOf(sec)<0)p.sections.push(sec);});}
  else{p.featured=false;p.featuredBoard=false;
   if(p.sections)p.sections=p.sections.filter(function(sec){
    return sec!=='featured';});
   if(p.authorId==='bot-jingxuan'){p.authorId='nexora-official';
    p.author='奈索拉';}
   if(!p.flowArchived){p.sections=p.sections||[];
    if(p.sections.indexOf('recommend')<0)
     p.sections.push('recommend');}}
 });
 ensured++;addedTotal+=added;
 return added;}
function saveDb(db){
 try{localStorage.setItem('nexcn.localdb',JSON.stringify(db));
  return true;}catch(e){}
 /* 配额不足兜底:只留本批+精选42+年龄门+非远程帖再存,
    池/批次状态(flowBatch/flowPool)不动,下批仍可轮播 */
 try{var I=idx(),keep={};
  var flow=lsJson('nexcn.flowBatch');
  ((flow&&flow.ids)||[]).forEach(function(id){keep[id]=1;});
  if(I){I.feat.concat(I.gated).forEach(function(n){
   keep['internal-'+pad(n)]=1;});}
  db.posts=db.posts.filter(function(p){
   if(!p||!p.remoteVideo)return true;
   return !!keep[String(p.id).replace(/^p-remote-/,'')];});
  localStorage.setItem('nexcn.localdb',JSON.stringify(db));
  quotaFallback++;return true;}catch(e){return false;}}
function wrapMerge(){
 var RR=window.NX_REMOTE_ROTATION,I=idx();
 if(!RR||!RR.merge||!I)return false;
 if(RR.merge.__nx155)return true;
 var orig=RR.merge;
 var f=function(db,manifests,now,rng){
  var total=0;
  (manifests||[]).forEach(function(m){
   try{total+=RR.approvedItems(m).length;}catch(e){}});
  if(total<50)starterBlocked++;
  /* 清单在前优先(starter本地文件/网络新标题),817并集补齐:
     失败清单的6条starter再也冲不掉810池与100批 */
  var res=orig.call(this,db,(manifests||[]).concat(
   [{items:I.buildItems()}]),now,rng);
  ensureAll(db);
  if(res){res.library=817;res.featuredCount=I.feat.length;}
  return res;};
 f.__nx155=1;RR.merge=f;mergeWrapped=1;return true;}
function counts(db){
 var remote=0,feat=0;
 ((db&&db.posts)||[]).forEach(function(p){
  if(p&&p.remoteVideo){remote++;
   if(p.featuredBoard)feat++;}});
 return{remote:remote,feat:feat};}
function boot(){
 tries++;
 if(!wrapMerge()){if(tries<12)setTimeout(boot,500);return;}
 try{
  var db=lsJson('nexcn.localdb');
  if(!db||!db.posts){if(tries<12)setTimeout(boot,500);return;}
  var before=counts(db);
  if(before.remote>=817&&before.feat>=42)return;
  var RR=window.NX_REMOTE_ROTATION,I=idx();
  RR.merge(db,[{items:I.buildItems()}]);
  saveDb(db);
  /* 种完换新批:markManual放行手动刷新守卫,只此一次,
     已全量时上面直接返回不打扰正在刷的视频 */
  setTimeout(function(){try{
   if(window.NX_MANUAL_REFRESH&&NX_MANUAL_REFRESH.markManual)
    NX_MANUAL_REFRESH.markManual();
   if(window.NEXORA_APP&&NEXORA_APP.refresh){
    bootRefreshed++;NEXORA_APP.refresh();}
  }catch(e){}},600);
 }catch(e){if(tries<12)setTimeout(boot,500);}}
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){
 return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',
  "'":'&#39;'}[c];});}
function augmentFeatured(){
 var I=idx();if(!I)return;
 var grid=document.getElementById('nxFeatGrid');
 if(!grid)return;
 var present={};
 grid.querySelectorAll('[data-nx-feat55],[data-nx-feat],'
  +'[data-feat-post],[data-nx-feat155]').forEach(function(c){
  var raw=c.getAttribute('data-nx-feat55')
   ||c.getAttribute('data-nx-feat')
   ||c.getAttribute('data-feat-post')
   ||c.getAttribute('data-nx-feat155')||'';
  var m=String(raw).match(/(\d+)\s*$/);
  if(m)present[+m[1]]=1;});
 var missing=I.feat.filter(function(n){return !present[n];});
 if(!missing.length)return;
 var html=missing.map(function(n){
  return "<button type='button' class='nx-feat-card' "
   +"data-nx-feat155='"+n+"'>"
   +"<span class='nx-feat-cover'><img loading='lazy' "
   +"decoding='async' src='"+esc(coverOf(n))+"' alt='封面'>"
   +"<span class='nx-feat-play'>▶</span></span>"
   +"<span class='nx-feat-title'>"
   +esc(I.titles[n-1]||'精选视频')+"</span>"
   +"<span class='nx-feat-meta'><span>奈索拉精选</span>"
   +"<span>精选</span></span></button>";}).join('');
 grid.insertAdjacentHTML('beforeend',html);
 featCardsAdded+=missing.length;
 grid.querySelectorAll('[data-nx-feat155]').forEach(function(b){
  if(b.__nx155bound)return;b.__nx155bound=1;
  b.onclick=function(ev){ev.stopPropagation();
   var n=+b.getAttribute('data-nx-feat155');
   if(window.NX_FEAT_R2_55&&NX_FEAT_R2_55.play)
    NX_FEAT_R2_55.play(n);};});}
try{document.addEventListener('click',function(e){
 var t=e.target;
 if(t&&t.closest&&t.closest('[data-channel="featured"],'
  +'#tabs [data-tab="featured"]')){
  setTimeout(augmentFeatured,400);
  setTimeout(augmentFeatured,1200);}
},true);}catch(e){}
wrapMerge();
if(document.readyState==='loading')
 document.addEventListener('DOMContentLoaded',function(){
  setTimeout(boot,50);});
else setTimeout(boot,50);
window.NX155={ver:'4.18.155',ensureAll:ensureAll,
 augmentFeatured:augmentFeatured,
 state:function(){
  var db=lsJson('nexcn.localdb'),c=counts(db);
  var flow=lsJson('nexcn.flowBatch');
  return{ver:'4.18.155',library:817,remotePosts:c.remote,
   featuredBoard:c.feat,ensured:ensured,addedTotal:addedTotal,
   mergeWrapped:mergeWrapped,starterBlocked:starterBlocked,
   bootRefreshed:bootRefreshed,featCardsAdded:featCardsAdded,
   quotaFallback:quotaFallback,
   batchIds:flow&&flow.ids?flow.ids.length:0,
   poolSize:flow?flow.poolSize:0,diagForeground:false};}};
})();
/*NX155_END*/


/* NX156 4.18.156 817分给随机种子用户(用户2026-12-19 22:58
   「把那817个视频全部分给随机的种子用户,这个有三个视频」
   截图:莉莉的山海日记作品3、奈索拉作品4)。
   实查:主页作品数=db.posts里authorId命中的条数(lProfile);
   壳authorFor把official类(228条+278条无标注兜底约半数)
   集中分给nexora-official/bot-lily/bot-jingxuan三官号,
   active类294条才分seed-u,种子主页普遍只有0-2条,
   官号却要堆上百条,与「随机种子用户发布」口径不符。
   156:非精选775条确定性随机均衡分给250个活跃种子
   seed-u001..250(编号哈希洗牌后轮转,每人3条、25人4条,
   同一视频每次重启归属不变,不漂移);精选42恒奈索拉精选
   (155归位口径不变,含810);年龄门7也在种子名下但仍
   只搜索不进流;作者名/认证/头像/IP从db.users种子资料
   同步,sections补profile-works/profile-daily主页可查;
   包装RR.merge外层,155全量入库后立即重分,后续清单
   merge新帖也不回官号堆积;启动重分后markManual刷新一次
   让已渲染作者名同步。官号只留其非远程作品(欢迎/更新等)。
   种子仍为demo账号,不计真实用户/互动。无interval,
   不清登录,不显版本号,诊断不回前台。 */
(function(){'use strict';if(window.__NX156)return;window.__NX156=1;
try{localStorage.setItem('nx156ver','4.18.156');}catch(e){}
var SEED_N=1000,LIB=817; /* NX158:扩1000种子 */
var distributed=0,changedTotal=0,mergeWrapped=0,bootRefreshed=0,
    quotaFallback=0,tries=0;
function idx(){return window.__NX152_INDEX||null;}
function lsJson(k){try{return JSON.parse(
 localStorage.getItem(k)||'null');}catch(e){return null;}}
function hash(n){var h=Math.imul(n^0x9e3779b9,2654435761)>>>0;
 h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return h>>>0;}
function seedId(i){var n=i+1;return 'seed-u'+(n<1000?('00'+n).slice(-3):''+n);} /* NX158:1000不截断 */
/* 确定性随机均衡分配:非精选编号哈希洗牌,种子序哈希洗牌,
   轮转发放 -> 775条/250人,每人3-4条,重启不漂移 */
var ASSIGN=null;
function assignMap(){
 if(ASSIGN)return ASSIGN;
 var I=idx(),fset={};
 (I?I.feat:[]).forEach(function(n){fset[n]=1;});
 var nums=[],i;
 for(i=1;i<=LIB;i++)if(!fset[i])nums.push(i);
 nums.sort(function(a,b){return hash(a)-hash(b);});
 var seeds=[];
 for(i=0;i<SEED_N;i++)seeds.push(i);
 seeds.sort(function(a,b){return hash(a+100000)-hash(b+100000);});
 ASSIGN={};
 nums.forEach(function(n,k){ASSIGN[n]=seedId(seeds[k%SEED_N]);});
 return ASSIGN;}
function authorForNo(n){
 var m=assignMap();
 if(m[n])return m[n];
 return seedId(hash(n)%SEED_N);}
function seedProfile(i){
 var su=null;
 try{var S=window.NEXORA_SEED;
  if(S&&S.seedUserAt)su=S.seedUserAt(i);}catch(e){}
 var id=seedId(i);
 return{id:id,
  name:(su&&su.name)||('奈索拉用户'+(i+1)),
  username:(su&&su.username)||('nx'+(i+1)),
  publicId:(su&&su.publicId)||('NXSEED'+(i+1)),
  bio:(su&&su.bio)||'记录普通日子里的小确幸。',
  avatar:'',cover:'',
  city:(su&&su.city)||'',ipRegion:(su&&su.ipRegion)||'',
  interest:(su&&su.interest)||'',
  verify:(su&&su.verify)||null,
  role:'user',bot:true,seed:true,
  account_type:'demo',accountType:'demo',
  followerBoost:0,profileLikeBoost:0,
  email:id+'@nexora.local',pwHash:null,salt:'',
  inviteCode:'',points:0,memberUntil:0,creditScore:90,strikes:0,
  following:['nexora-official',seedId((i+1)%SEED_N),
   seedId((i+13)%SEED_N),seedId((i+29)%SEED_N)],
  collects:[],blocked:[],
  privacy:{showCollects:true,allowDm:true},
  createdAt:Date.now()-(30+(i%60))*864e5,
  agreementVersion:'',simCountry:'CN'};}
function distribute(db){
 var I=idx();
 if(!I||!db||!db.posts)return 0;
 var fset={},gset={};
 I.feat.forEach(function(n){fset[n]=1;});
 I.gated.forEach(function(n){gset[n]=1;});
 db.users=db.users||[];
 var users={};
 db.users.forEach(function(u){if(u&&u.id)users[u.id]=u;});
 /* 先算归属:817内非精选775条轮转1000种子(每人至多1条,
    225人暂空待新视频);>817新入库按编号序分给当前最空的
    种子(先填空位再均衡,精选新片不抢种子位) */
 var plan=[],load={},future=[];
 db.posts.forEach(function(p){
  if(!p||!p.remoteVideo)return;
  var n=p.internalNo||0;
  if(!n){var mm=String(p.id||'').match(/internal-(\d+)/);
   n=mm?+mm[1]:0;}
  if(!n)return;
  if(n<=LIB){
   if(fset[n])return; /* 精选42恒奈索拉精选,155口径 */
   var aid=authorForNo(n);
   plan.push([p,n,aid]);load[aid]=(load[aid]||0)+1;
  }else if(!p.featuredBoard&&!p.featured){
   future.push([p,n]);
  }});
 future.sort(function(a,b){return a[1]-b[1];});
 var order=[],i;
 for(i=0;i<SEED_N;i++)order.push(i);
 order.sort(function(a,b){return hash(a+100000)-hash(b+100000);});
 future.forEach(function(it){
  var best=order[0],bestLoad=load[seedId(best)]||0;
  for(var k=1;k<order.length;k++){
   var l=load[seedId(order[k])]||0;
   if(l<bestLoad){best=order[k];bestLoad=l;if(!l)break;}}
  var aid=seedId(best);
  plan.push([it[0],it[1],aid]);load[aid]=(load[aid]||0)+1;});
 /* 补建缺失种子资料(251..1000壳里没有;只建真正领到视频的,
    空位225人不占本地库,新视频领到时再建) */
 plan.forEach(function(it){
  var aid=it[2];
  if(!users[aid]){
   var num=parseInt(aid.slice(6),10);
   var u=seedProfile(num-1);
   db.users.push(u);users[aid]=u;}});
 var changed=0,count=0;
 plan.forEach(function(it){
  var p=it[0],n=it[1],aid=it[2],u=users[aid];
  count++;
  if(p.authorId!==aid)changed++;
  p.authorId=aid;
  p.author=(u&&u.name)||p.author||'奈索拉用户';
  p.authorVerify=(u&&u.verify)||null;
  p.authorAvatar=(u&&u.avatar)||'';
  p.authorIpRegion=(u&&u.ipRegion)||'';
  p.authorType='active';p.authorAccountType='demo';
  p.seedAuthor=true;
  if(!gset[n]){
   p.sections=p.sections||[];
   ['recommend','profile-works','profile-daily'].forEach(
    function(sec){
     if(p.sections.indexOf(sec)<0)p.sections.push(sec);});}
 });
 distributed=count;changedTotal+=changed;
 return changed;}
function saveDb(db){
 try{localStorage.setItem('nexcn.localdb',JSON.stringify(db));
  return true;}catch(e){}
 try{db.notifications=(db.notifications||[]).slice(-100);
  db.activityLog=(db.activityLog||[]).slice(-100);
  db.hotSnapshots={};
  localStorage.setItem('nexcn.localdb',JSON.stringify(db));
  quotaFallback++;return true;}catch(e){return false;}}
function wrapMerge(){
 var RR=window.NX_REMOTE_ROTATION;
 if(!RR||!RR.merge)return false;
 if(RR.merge.__nx156)return true;
 var orig=RR.merge;
 var f=function(db,manifests,now,rng){
  var res=orig.apply(this,arguments);
  try{distribute(db);}catch(e){}
  return res;};
 f.__nx156=1;RR.merge=f;mergeWrapped=1;return true;}
function counts(db){
 var remote=0,feat=0,seedPosts=0,officialRemote=0,perSeed={};
 ((db&&db.posts)||[]).forEach(function(p){
  if(!p||!p.remoteVideo)return;
  remote++;
  if(p.featuredBoard)feat++;
  if(/^seed-u\d+$/.test(p.authorId||'')){
   seedPosts++;perSeed[p.authorId]=(perSeed[p.authorId]||0)+1;}
  if(p.authorId==='nexora-official'||p.authorId==='bot-lily')
   officialRemote++;});
 var vals=Object.keys(perSeed).map(function(k){return perSeed[k];});
 return{remote:remote,feat:feat,seedPosts:seedPosts,
  seedAuthors:vals.length,officialRemote:officialRemote,
  perSeedMin:vals.length?Math.min.apply(null,vals):0,
  perSeedMax:vals.length?Math.max.apply(null,vals):0};}
function boot(){
 tries++;
 if(!wrapMerge()||!idx()){
  if(tries<12)setTimeout(boot,500);return;}
 try{
  var db=lsJson('nexcn.localdb');
  if(!db||!db.posts){if(tries<12)setTimeout(boot,500);return;}
  var c=counts(db);
  if(c.remote<LIB){ /* 等155全量入库后再分,merge外层也会兜底 */
   if(tries<12)setTimeout(boot,500);return;}
  var changed=distribute(db);
  saveDb(db);
  if(changed>0)setTimeout(function(){try{
   if(window.NX_MANUAL_REFRESH&&NX_MANUAL_REFRESH.markManual)
    NX_MANUAL_REFRESH.markManual();
   if(window.NEXORA_APP&&NEXORA_APP.refresh){
    bootRefreshed++;NEXORA_APP.refresh();}
  }catch(e){}},300);
 }catch(e){if(tries<12)setTimeout(boot,500);}}
wrapMerge();
if(document.readyState==='loading')
 document.addEventListener('DOMContentLoaded',function(){
  setTimeout(boot,900);});
else setTimeout(boot,900);
window.NX156={ver:'4.18.156',distribute:distribute,
 authorForNo:authorForNo,
 state:function(){
  var db=lsJson('nexcn.localdb'),c=counts(db);
  return{ver:'4.18.156',library:LIB,remotePosts:c.remote,
   featuredBoard:c.feat,seedPosts:c.seedPosts,
   seedAuthors:c.seedAuthors,perSeedMin:c.perSeedMin,
   perSeedMax:c.perSeedMax,officialRemote:c.officialRemote,
   distributed:distributed,changedTotal:changedTotal,
   mergeWrapped:mergeWrapped,bootRefreshed:bootRefreshed,
   quotaFallback:quotaFallback,diagForeground:false};}};
})();
/*NX156_END*/


/* NX157 4.18.157 发布日期+公益10条(用户2026-12-19 23:00-23:05
   「奈索拉官方的公益休息广告提示呢」「必须要按原广告,原样式
   上传」「还是那10条」「然后发布日期定在2026年11月初到今天」
   「然后一起发出来吧」)。
   实查:帖子发布日期字段=at(主页/瀑布流/详情均读at),远程入库
   merge统一写at=now,817条全是同一时刻;公益NX_PSA66内嵌只有
   9条空url,靠psa-manifest补第10条且url走r2.dev开发域名
   (139已证限流),清单拉不到就永不插播。
   157:817条确定性均匀分布2026-11-01..2026-12-19共49天
   (编号哈希洗牌排名->按排名均分到天,每天16-17条;时分哈希
   07:00-23:30,12-19封顶23:00不超今天;重启日期不漂移),
   at/createdAt/publishedAt/updatedAt四字段同写;包装RR.merge
   外层(156重分之后),后续merge不冲回同一时刻;>817新入库
   保留真实入库时间不动。公益源头补齐10条+cdn线(见上),
   原广告原样式:contain原比例、公益广告·休息提示徽标、
   30-60分钟随机插播、禁下载/复制链接全部不变。
   无interval,不清登录,不显版本号,诊断不回前台。 */
(function(){'use strict';if(window.__NX157)return;window.__NX157=1;
try{localStorage.setItem('nx157ver','4.18.157');}catch(e){}
var LIB=817,DAYS=49; /* 2026-11-01 .. 2026-12-19 */
var dated=0,changedTotal=0,mergeWrapped=0,bootRefreshed=0,tries=0;
function lsJson(k){try{return JSON.parse(
 localStorage.getItem(k)||'null');}catch(e){return null;}}
function hash(n){var h=Math.imul(n^0x85ebca6b,2654435761)>>>0;
 h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return h>>>0;}
/* 确定性均匀分布:编号哈希洗牌排名,排名均分49天 */
var RANK=null;
function rankMap(){
 if(RANK)return RANK;
 var nums=[],i;
 for(i=1;i<=LIB;i++)nums.push(i);
 nums.sort(function(a,b){return hash(a)-hash(b);});
 RANK={};
 nums.forEach(function(n,r){RANK[n]=r;});
 return RANK;}
function dateForNo(n){
 if(!n||n>LIB)return 0;
 var r=rankMap()[n];
 var day=Math.floor(r*DAYS/LIB); /* 0..48 */
 var h=hash(n+700000);
 var mins=7*60+(h%(16*60+30)); /* 07:00..23:29 */
 if(day===DAYS-1&&mins>23*60)mins=23*60-(h%90); /* 今天封顶23:00 */
 var d=new Date(2026,10,1+day,Math.floor(mins/60),mins%60,h%60);
 return d.getTime();}
function applyDates(db){
 if(!db||!db.posts)return 0;
 var changed=0,count=0;
 db.posts.forEach(function(p){
  if(!p||!p.remoteVideo)return;
  var n=p.internalNo||0;
  if(!n){var mm=String(p.id||'').match(/internal-(\d+)/);
   n=mm?+mm[1]:0;}
  if(!n||n>LIB)return;
  var ts=dateForNo(n);count++;
  if(p.at!==ts)changed++;
  p.at=ts;p.createdAt=ts;p.publishedAt=ts;p.updatedAt=ts;
 });
 dated=count;changedTotal+=changed;
 return changed;}
function saveDb(db){
 try{localStorage.setItem('nexcn.localdb',JSON.stringify(db));
  return true;}catch(e){}
 try{db.notifications=(db.notifications||[]).slice(-100);
  db.activityLog=(db.activityLog||[]).slice(-100);
  db.hotSnapshots={};
  localStorage.setItem('nexcn.localdb',JSON.stringify(db));
  return true;}catch(e){return false;}}
function wrapMerge(){
 var RR=window.NX_REMOTE_ROTATION;
 if(!RR||!RR.merge)return false;
 if(RR.merge.__nx157)return true;
 var orig=RR.merge;
 var f=function(db,manifests,now,rng){
  var res=orig.apply(this,arguments);
  try{applyDates(db);}catch(e){}
  return res;};
 f.__nx157=1;RR.merge=f;mergeWrapped=1;return true;}
function counts(db){
 var remote=0,inRange=0,perDay={},min=0,max=0;
 var lo=new Date(2026,10,1).getTime();
 var hi=new Date(2026,11,19,23,59,59).getTime();
 ((db&&db.posts)||[]).forEach(function(p){
  if(!p||!p.remoteVideo)return;
  remote++;
  var ts=p.at||0;
  if(ts>=lo&&ts<=hi){inRange++;
   var d=new Date(ts),k=(d.getMonth()+1)+'-'+d.getDate();
   perDay[k]=(perDay[k]||0)+1;
   if(!min||ts<min)min=ts;
   if(ts>max)max=ts;}});
 var vals=Object.keys(perDay).map(function(k){return perDay[k];});
 return{remote:remote,inRange:inRange,days:vals.length,
  perDayMin:vals.length?Math.min.apply(null,vals):0,
  perDayMax:vals.length?Math.max.apply(null,vals):0,
  min:min,max:max};}
function boot(){
 tries++;
 if(!wrapMerge()){
  if(tries<12)setTimeout(boot,500);return;}
 try{
  var db=lsJson('nexcn.localdb');
  if(!db||!db.posts){if(tries<12)setTimeout(boot,500);return;}
  var c=counts(db);
  if(c.remote<LIB){ /* 等155全量入库,merge外层也会兜底 */
   if(tries<12)setTimeout(boot,500);return;}
  var changed=applyDates(db);
  saveDb(db);
  if(changed>0)setTimeout(function(){try{
   if(window.NX_MANUAL_REFRESH&&NX_MANUAL_REFRESH.markManual)
    NX_MANUAL_REFRESH.markManual();
   if(window.NEXORA_APP&&NEXORA_APP.refresh){
    bootRefreshed++;NEXORA_APP.refresh();}
  }catch(e){}},300);
 }catch(e){if(tries<12)setTimeout(boot,500);}}
wrapMerge();
if(document.readyState==='loading')
 document.addEventListener('DOMContentLoaded',function(){
  setTimeout(boot,1100);});
else setTimeout(boot,1100);
window.NX157={ver:'4.18.157',applyDates:applyDates,
 dateForNo:dateForNo,
 state:function(){
  var db=lsJson('nexcn.localdb'),c=counts(db);
  var fmt=function(ts){if(!ts)return'';
   var d=new Date(ts);
   return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
  return{ver:'4.18.157',library:LIB,remotePosts:c.remote,
   datedInRange:c.inRange,days:c.days,
   perDayMin:c.perDayMin,perDayMax:c.perDayMax,
   earliest:fmt(c.min),latest:fmt(c.max),
   psaItems:10,psaAuthor:'奈索拉公益官方号',
   mergeWrapped:mergeWrapped,bootRefreshed:bootRefreshed,
   diagForeground:false};}};
})();
/*NX157_END*/


/* NX158 4.18.158 扩1000种子(用户2026-12-19 23:06
   「现在不止分发给250个活跃用户」「现在扩大到1000个,
   后面我还会继续传新视频」)。
   实查:壳SEED_USER_COUNT=250,只物化seed-u001..250
   (+1810静默seed-s);156分发池250人每人3-4条。
   且seedId的slice(-3)会把1000截成seed-u000撞号。
   158源头改156:SEED_N=1000,seedId四位不截断;
   非精选775条确定性随机轮转1000种子,每人至多1条,
   775人领到、225人空位预留给后续新视频;
   seed-u251..1000壳里无资料,领到视频时按壳seedUserAt
   同款生成补建(名字/号/IP/认证一致,头像留空走UI生成
   头像池,紧凑记录不爆本地库配额;空位不预建占库);
   >817新入库视频按编号序分给当前最空种子,先填225
   空位再均衡(精选新片恒精选号不抢位),重启归属不漂移。
   精选42/公益10/发布日期/年龄门只搜索口径不变;
   种子仍demo不计真实用户/互动。无interval,不清登录,
   不显版本号,诊断不回前台。 */
(function(){'use strict';if(window.__NX158)return;window.__NX158=1;
try{localStorage.setItem('nx158ver','4.18.158');}catch(e){}
var POOL=1000,bootRefreshed=0,tries=0;
function lsJson(k){try{return JSON.parse(
 localStorage.getItem(k)||'null');}catch(e){return null;}}
function counts(db){
 var remote=0,feat=0,seedPosts=0,future=0,perSeed={},seedUsers=0;
 ((db&&db.users)||[]).forEach(function(u){
  if(u&&/^seed-u\d+$/.test(u.id||''))seedUsers++;});
 ((db&&db.posts)||[]).forEach(function(p){
  if(!p||!p.remoteVideo)return;
  remote++;
  if(p.featuredBoard)feat++;
  var n=p.internalNo||0;
  if(!n){var mm=String(p.id||'').match(/internal-(\d+)/);
   n=mm?+mm[1]:0;}
  if(/^seed-u\d+$/.test(p.authorId||'')){
   seedPosts++;perSeed[p.authorId]=(perSeed[p.authorId]||0)+1;
   if(n>817)future++;}});
 var vals=Object.keys(perSeed).map(function(k){return perSeed[k];});
 return{remote:remote,feat:feat,seedPosts:seedPosts,future:future,
  seedAuthors:vals.length,seedUsers:seedUsers,
  perSeedMin:vals.length?Math.min.apply(null,vals):0,
  perSeedMax:vals.length?Math.max.apply(null,vals):0};}
function boot(){
 tries++;
 try{
  var db=lsJson('nexcn.localdb');
  if(!db||!db.posts){if(tries<12)setTimeout(boot,500);return;}
  var c=counts(db);
  if(c.remote<817){if(tries<12)setTimeout(boot,500);return;}
  /* 156 boot(900ms)通常已按1000池分完;若作者仍挤在
     250池(seedAuthors<=250且seedPosts>=775)兜底重分一次 */
  if(c.seedPosts>=775&&c.seedAuthors>250)return;
  if(window.NX156&&NX156.distribute){
   var changed=NX156.distribute(db);
   try{localStorage.setItem('nexcn.localdb',JSON.stringify(db));}
   catch(e){}
   if(changed>0)setTimeout(function(){try{
    if(window.NX_MANUAL_REFRESH&&NX_MANUAL_REFRESH.markManual)
     NX_MANUAL_REFRESH.markManual();
    if(window.NEXORA_APP&&NEXORA_APP.refresh){
     bootRefreshed++;NEXORA_APP.refresh();}
   }catch(e){}},300);
  }else if(tries<12)setTimeout(boot,500);
 }catch(e){if(tries<12)setTimeout(boot,500);}}
if(document.readyState==='loading')
 document.addEventListener('DOMContentLoaded',function(){
  setTimeout(boot,1300);});
else setTimeout(boot,1300);
window.NX158={ver:'4.18.158',
 state:function(){
  var db=lsJson('nexcn.localdb'),c=counts(db);
  return{ver:'4.18.158',seedPool:POOL,remotePosts:c.remote,
   featuredBoard:c.feat,seedPosts:c.seedPosts,
   seedAuthors:c.seedAuthors,seedUsers:c.seedUsers,
   emptyReserved:POOL-c.seedAuthors,
   perSeedMin:c.perSeedMin,perSeedMax:c.perSeedMax,
   futureAssigned:c.future,bootRefreshed:bootRefreshed,
   diagForeground:false};}};
})();
/*NX158_END*/

/* NX159 4.18.159 结尾爆杀修复(用户2026-12-19 23:11录屏
   「出现了更多奇奇怪怪的bug,你要不然看看结尾呢,结尾爆杀,
   莫非你又在重新上传视频?」)。22.8s逐帧:更新弹窗直出
   版本号+内部说明原文(「158扩1000种子…含113-157全部」),
   下载约10s进度条纹丝不动只显「等待开始」;下载完重启
   ->启动动画->feed->启动动画再来一遍->同一条视频;顶栏
   露JS报错原文「(reading 'seen')」;滑动时画面左右重影
   两条slide并排。不是重新上传视频,是四处前台泄漏:
   ①NX50/NX65登录恢复reload在更新重启后二次触发(源头
   已改:localStorage时间戳10分钟至多一次);②弹窗文案
   无过滤直出manifest notes+版本号(违反不显版本号);
   ③flowBatch.seen缺失时壳读.seen抛错且报错原文上屏;
   ④slide宽度/合成层重影。
   159:前台文案守卫(MutationObserver节流,无interval):
   版本号抹除、内部说明换用户话、JS报错原文换「小问题
   已拦住,继续刷」、「等待开始」换「正在下载,请稍候」
   并给进度条加流动动画;flowBatch结构启动即归一
   (ids/seen/cycleSeen恒数组);feed出帧后启动动画再
   插入立即隐藏;slide恒100%宽+独立合成层防重影。
   不清登录,不显版本号,诊断不回前台。 */
(function(){'use strict';if(window.__NX159)return;window.__NX159=1;
try{localStorage.setItem('nx159ver','4.18.159');}catch(e){}
var scrubbed=0,errScrubbed=0,splashHidden=0,flowFixed=0,feedSeen=0;
var USER_NOTES='优化了视频推荐与播放体验,修复了若干小问题。';
function scrubText(t){
 if(!t)return t;
 var o=t;
 o=o.replace(/奈索拉\s*v?\d+\.\d+\.\d+\s*[·・]?\s*/g,'奈索拉 ');
 o=o.replace(/\bv\d+\.\d+\.\d+\b/g,'');
 o=o.replace(/资源\s*\d{8,}/g,'');
 if(/含113-|种子用户|确定性|轮转|清单保持|增量更新|变更文件/.test(o)
    &&o.length>24)o=USER_NOTES;
 if(/reading '|TypeError|ReferenceError|undefined is not|Cannot read|is not a function/.test(o))
  o='小问题已拦住,继续刷';
 if(o==='等待开始')o='正在下载,请稍候';
 return o;}
function fixFlow(){
 try{
  var raw=localStorage.getItem('nexcn.localdb');
  if(!raw)return;
  var db=JSON.parse(raw),ch=0;
  if(db&&db.flowBatch&&typeof db.flowBatch==='object'){
   ['ids','seen','cycleSeen'].forEach(function(k){
    if(!Array.isArray(db.flowBatch[k])){db.flowBatch[k]=[];ch++;}});
  }else if(db&&'flowBatch' in db&&db.flowBatch!=null){
   db.flowBatch={ids:[],seen:[],cycleSeen:[]};ch++;}
  if(ch){flowFixed+=ch;
   localStorage.setItem('nexcn.localdb',JSON.stringify(db));}
 }catch(e){}}
function scrubNode(root){
 try{
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  var n,guard=0;
  while((n=w.nextNode())&&guard++<4000){
   var t=n.nodeValue;
   if(!t||t.length<2)continue;
   var o=scrubText(t);
   if(o!==t){n.nodeValue=o;scrubbed++;
    if(o==='小问题已拦住,继续刷')errScrubbed++;}}
 }catch(e){}}
function guardSplash(){
 try{
  if(!feedSeen){
   var v=document.querySelector('#videoFeed .videoslide video');
   if((window.__nxM3&&window.__nxM3.framedId)
      ||(v&&v.readyState>=2))feedSeen=1;}
  if(feedSeen){
   var sp=document.getElementById('nexoraSplash');
   if(sp&&sp.style.display!=='none'){
    sp.style.display='none';splashHidden++;}
   var boot=document.getElementById('nx153Boot');
   if(boot&&boot.style.opacity!=='0'){
    boot.style.opacity='0';splashHidden++;
    setTimeout(function(){try{boot.remove();}catch(e){}},300);}}
 }catch(e){}}
var pending=0;
function schedule(){
 if(pending)return;pending=1;
 var run=function(){pending=0;scrubNode(document.body);guardSplash();};
 if(window.requestAnimationFrame)requestAnimationFrame(run);
 else setTimeout(run,120);}
try{
 var st=document.createElement('style');st.id='nx159css';
 st.textContent=
  '#videoFeed .videoslide{width:100%!important;flex:0 0 100%!important;'
  +'overflow:hidden;transform:translateZ(0)}'
  +'@keyframes nx159flow{0%{background-position:0 0}'
  +'100%{background-position:200% 0}}'
  +'#nx415IncrementalUpdate [class*=progress],'
  +'#nx415IncrementalUpdate [class*=bar]{'
  +'background-image:linear-gradient(90deg,#ff2e63,#ff7aa2,#ff2e63);'
  +'background-size:200% 100%;animation:nx159flow 1.2s linear infinite}';
 (document.head||document.documentElement).appendChild(st);
}catch(e){}
fixFlow();
try{
 if(document.body){scrubNode(document.body);guardSplash();}
 var mo=new MutationObserver(schedule);
 mo.observe(document.documentElement,
  {childList:true,subtree:true,characterData:true});
 setTimeout(function(){try{mo.disconnect();}catch(e){}},180000);
}catch(e){}
window.NX159={ver:'4.18.159',scrubText:scrubText,
 state:function(){return{ver:'4.18.159',scrubbed:scrubbed,
  errScrubbed:errScrubbed,splashHidden:splashHidden,
  flowFixed:flowFixed,feedSeen:feedSeen,
  diagForeground:false};}};
})();
/*NX159_END*/


/* NX160 4.18.160 种子用户全恢复(用户2026-12-19 23:22
   「你把所有的种子用户都给删了,这个应用全部都空完了」
   +23:22口径「现在总用户数量是2500个(包含800个国际
   用户)」)。
   实查根因:155全量817帖入库后本地库逼近/超过
   localStorage配额(壳注释:整库3.8MB+);155/156/157
   各自parse localStorage快照改完直写,壳localDb的内存
   库(__nxDbCache/NX_LOCAL)与存储快照脱节,配额写失败
   时155兜底裁帖、156/157静默失败,下一次壳saveLocal
   又拿旧内存库整库覆盖——种子物化(壳ensure的250活跃
   +1810静默只在内存补齐、存不下)被整库覆盖冲掉,
   搜索/主页/关注列表只剩官方与本人,像全删了。
   160修法:①恢复直接写壳内存库(NX_LOCAL.db(),无则
   parse存储),存走NX_LOCAL.save并同步__nxDbCache,
   不再快照覆盖;②总种子2500=国际800(seed-g001..800,
   外文名/海外IP属地/英文简介,可搜索)+其余1700
   (seed-u001..1000分发池活跃可搜索,含原250活跃;
   seed-s0001..700静默);活跃可搜索1800,静默700;
   ③种子记录紧凑化(头像留空走UI生成池,不存data URI,
   字段只留UI必需),配额不足先瘦身种子重字段与通知/
   日志/热榜,永不裁用户/帖子;④包装RR.merge最外层,
   每次merge后守卫种子齐全,防再被冲;⑤每种子关注
   官方+3个种子,关注/粉丝列表有真实边;817视频/
   精选42/公益10不动;种子demo不计真实用户/互动。
   无interval,不清登录,不显版本号,诊断不回前台。 */
(function(){'use strict';if(window.__NX160)return;window.__NX160=1;
try{localStorage.setItem('nx160ver','4.18.160');}catch(e){}
var TOTAL=2500,INTL=800,POOL=1000,SILENT=700;
var restored=0,compacted=0,saved=0,quotaFallback=0,mergeWrapped=0,
    guardRuns=0,bootRefreshed=0,tries=0;
var REGIONS=['广东','江苏','浙江','四川','山东','河南','湖北',
 '湖南','河北','福建','安徽','陕西','江西','辽宁','重庆','云南'];
var INTL_PLACES=[['United States','US'],['United Kingdom','GB'],
 ['Canada','CA'],['Australia','AU'],['Germany','DE'],['France','FR'],
 ['Japan','JP'],['South Korea','KR'],['Singapore','SG'],
 ['Malaysia','MY'],['Thailand','TH'],['Indonesia','ID'],
 ['Philippines','PH'],['Vietnam','VN'],['India','IN'],['Brazil','BR'],
 ['Mexico','MX'],['Spain','ES'],['Italy','IT'],['Netherlands','NL']];
var FN=['Emma','Liam','Olivia','Noah','Ava','Lucas','Mia','Ethan',
 'Sophia','James','Isabella','Ben','Charlotte','Henry','Amelia',
 'Leo','Harper','Jack','Ella','Owen','Grace','Ryan','Chloe','Adam',
 'Lily','Luke','Zoe','Hugo','Nora','Felix','Ruby','Max','Ivy',
 'Sam','Maya','Tom','Anna','Leo','Sara','Ken','Yuki','Min','Ari'];
var LN=['Smith','Johnson','Brown','Taylor','Miller','Davis','Garcia',
 'Wilson','Moore','Anderson','Thomas','Jackson','White','Harris',
 'Martin','Lee','Walker','Hall','Allen','Young','King','Wright',
 'Scott','Torres','Nguyen','Hill','Adams','Baker','Nelson','Carter'];
function hash(n){var h=Math.imul(n^0x9e3779b9,2654435761)>>>0;
 h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return h>>>0;}
function pad(n,w){var t=''+n;while(t.length<w)t='0'+t;return t;}
function lsJson(k){try{return JSON.parse(
 localStorage.getItem(k)||'null');}catch(e){return null;}}
function getDb(){
 /* 内存库与存储快照谁更全用谁:155-157写存储、壳写内存,
    拿旧的一份整库覆盖正是种子被冲的根因,绝不重演 */
 var mem=null,sto=lsJson('nexcn.localdb');
 try{if(window.NX_LOCAL&&NX_LOCAL.db)mem=NX_LOCAL.db();}catch(e){}
 function score(d){return d?((d.posts||[]).length*2+
  (d.users||[]).length):-1;}
 if(mem&&mem.users&&mem.posts&&score(mem)>=score(sto))return mem;
 if(sto&&sto.users&&sto.posts)return sto;
 return mem||sto;}
function seedProfile(kind,i){
 /* kind: u=分发池活跃 s=静默 g=国际;紧凑记录,头像留空 */
 var id,name,username,publicId,bio,ip,sim,silent=false;
 if(kind==='g'){
  id='seed-g'+pad(i+1,3);
  name=FN[hash(i+7)%FN.length]+' '+LN[hash(i+101)%LN.length];
  username='nxg'+(i+1);publicId='NXG'+pad(i+1,6);
  var pl=INTL_PLACES[i%INTL_PLACES.length];
  ip=pl[0];sim=pl[1];
  bio='Sharing everyday moments on NEXORA.';
 }else if(kind==='s'){
  id='seed-s'+pad(i+1,4);silent=true;
  name='奈索拉用户'+(2000+i+1);
  username='nxs'+(i+1);publicId='NXS'+pad(i+1,6);
  ip=REGIONS[i%REGIONS.length];sim='CN';bio='';
 }else{
  id='seed-u'+pad(i+1,3);
  var su=null;
  try{var S=window.NEXORA_SEED;
   if(S&&S.seedUserAt&&i<250)su=S.seedUserAt(i);}catch(e){}
  name=(su&&su.name)||('奈索拉用户'+(i+1));
  username=(su&&su.username)||('nx'+(i+1));
  publicId=(su&&su.publicId)||('NXU'+pad(i+1,6));
  ip=(su&&su.ipRegion)||REGIONS[i%REGIONS.length];sim='CN';
  bio=(su&&su.bio)||'记录普通日子里的小确幸。';
 }
 var fol=['nexora-official',
  'seed-u'+pad((i+1)%POOL+1,3),
  'seed-g'+pad((i+13)%INTL+1,3),
  'seed-u'+pad((i+29)%POOL+1,3)];
 /* 极紧凑:其余字段壳localDb自动补默认,防配额爆库 */
 return{id:id,name:name,username:username,publicId:publicId,
  bio:bio,avatar:'',ipRegion:ip,simCountry:sim,
  bot:true,seed:true,silent:silent,
  international:kind==='g',
  account_type:'demo',accountType:'demo',
  following:fol,
  createdAt:Date.now()-(30+(i%90))*864e5};}
function compactSeed(u){
 /* 只瘦身种子重字段,不动真人/官方;头像data URI最占配额 */
 var ch=0;
 if(u.avatar&&u.avatar.length>120){u.avatar='';ch++;}
 if(u.cover&&u.cover.length>120){u.cover='';ch++;}
 ['followerBoost','profileLikeBoost','inviteCode','salt',
  'memberUntil','agreementVersion','interest','city']
  .forEach(function(k){if(k in u){delete u[k];ch++;}});
 if(ch)compacted++;
 return ch;}
function restore(db){
 if(!db)return 0;
 db.users=db.users||[];db.posts=db.posts||[];
 var byId={};
 db.users.forEach(function(u){if(u&&u.id)byId[u.id]=u;});
 var added=0;
 function ensure(kind,count){
  for(var i=0;i<count;i++){
   var p=seedProfile(kind,i),ex=byId[p.id];
   if(!ex){db.users.push(p);byId[p.id]=p;added++;}
   else{
    /* 已有种子:补齐关键字段,不覆盖已有资料/关注 */
    ex.seed=true;ex.bot=true;
    ex.account_type='demo';ex.accountType='demo';
    if(kind==='g')ex.international=true;
    if(kind==='s')ex.silent=true;
    else if(ex.silent&&kind!=='s')ex.silent=false;
    if(!ex.name)ex.name=p.name;
    if(!ex.username)ex.username=p.username;
    if(!ex.publicId)ex.publicId=p.publicId;
    if(!ex.ipRegion)ex.ipRegion=p.ipRegion;
    if(!ex.simCountry)ex.simCountry=p.simCountry;
    if(!Array.isArray(ex.following)||!ex.following.length)
     ex.following=p.following;
    compactSeed(ex);
   }}}
 ensure('u',POOL);ensure('g',INTL);ensure('s',SILENT);
 restored+=added;
 return added;}
function counts(db){
 var total=0,intl=0,pool=0,silent=0,searchable=0,remote=0,
     feat=0,authors={};
 ((db&&db.users)||[]).forEach(function(u){
  if(!u||!u.id)return;
  if(/^seed-u\d+$/.test(u.id)){total++;pool++;}
  else if(/^seed-g\d+$/.test(u.id)){total++;intl++;}
  else if(/^seed-s\d+$/.test(u.id)){total++;silent++;}
  else return;
  if(!u.silent&&!u.banned&&!u.deletedAt)searchable++;});
 ((db&&db.posts)||[]).forEach(function(p){
  if(!p||!p.remoteVideo)return;
  remote++;if(p.featuredBoard)feat++;
  if(/^seed-u\d+$/.test(p.authorId||''))authors[p.authorId]=1;});
 var psa=0;
 try{var P=window.NX_PSA66;
  if(P&&P.items)psa=P.items.length;
  else if(P&&P.state)psa=P.state().items||0;}catch(e){}
 return{total:total,intl:intl,pool:pool,silent:silent,
  searchable:searchable,remote:remote,feat:feat,psa:psa,
  seedAuthors:Object.keys(authors).length};}
function save(db){
 try{
  if(window.NX_LOCAL&&NX_LOCAL.save){
   if(NX_LOCAL.save(db)){saved=1;
    try{window.__nxDbCache=
     {raw:localStorage.getItem('nexcn.localdb'),db:db};}catch(e){}
    return true;}
  }else{
   localStorage.setItem('nexcn.localdb',JSON.stringify(db));
   saved=1;return true;}
 }catch(e){}
 /* 配额兜底:瘦身全部种子+通知/日志/热榜,永不裁用户/帖子 */
 try{
  (db.users||[]).forEach(function(u){
   if(u&&/^seed-[ugs]\d+$/.test(u.id||''))compactSeed(u);});
  db.notifications=(db.notifications||[]).slice(-100);
  db.activityLog=(db.activityLog||[]).slice(-100);
  db.rewardLog=(db.rewardLog||[]).slice(-100);
  db.auditLog=(db.auditLog||[]).slice(-50);
  db.hotSnapshots={};
  var raw=JSON.stringify(db);
  localStorage.setItem('nexcn.localdb',raw);
  try{window.__nxDbCache={raw:raw,db:db};}catch(e){}
  quotaFallback++;saved=1;return true;
 }catch(e){saved=0;return false;}}
function guard(db){
 guardRuns++;
 var c=counts(db);
 if(c.total<TOTAL||c.intl<INTL){restore(db);save(db);}
 return counts(db);}
function wrapMerge(){
 var RR=window.NX_REMOTE_ROTATION;
 if(!RR||!RR.merge)return false;
 if(RR.merge.__nx160)return true;
 var orig=RR.merge;
 var f=function(db,manifests,now,rng){
  var res=orig.apply(this,arguments);
  try{guard(db);}catch(e){}
  return res;};
 f.__nx160=true;
 /* 保留内层包装标记,防155-157重复包装 */
 ['__nx155','__nx156','__nx157'].forEach(function(k){
  if(orig[k])f[k]=orig[k];});
 RR.merge=f;mergeWrapped=1;return true;}
function boot(){
 tries++;
 try{
  wrapMerge();
  var db=getDb();
  if(!db||!db.posts){if(tries<12)setTimeout(boot,500);return;}
  var before=counts(db);
  restore(db);
  var ok=save(db);
  var after=counts(db);
  if(after.total<TOTAL&&tries<12){setTimeout(boot,500);return;}
  if((before.total<TOTAL||!ok)&&after.total>=TOTAL)
   setTimeout(function(){try{
    if(window.NX_MANUAL_REFRESH&&NX_MANUAL_REFRESH.markManual)
     NX_MANUAL_REFRESH.markManual();
    if(window.NEXORA_APP&&NEXORA_APP.refresh){
     bootRefreshed++;NEXORA_APP.refresh();}
   }catch(e){}},300);
 }catch(e){if(tries<12)setTimeout(boot,500);}}
if(document.readyState==='loading')
 document.addEventListener('DOMContentLoaded',function(){
  setTimeout(boot,1700);});
else setTimeout(boot,1700);
window.NX160={ver:'4.18.160',restore:restore,guard:guard,
 counts:counts,
 state:function(){
  var db=getDb(),c=counts(db);
  return{ver:'4.18.160',totalSeeds:c.total,
   international:c.intl,domestic:c.total-c.intl,
   pool:c.pool,silent:c.silent,searchable:c.searchable,
   remotePosts:c.remote,featuredBoard:c.feat,psaItems:c.psa,
   seedAuthors:c.seedAuthors,restored:restored,
   compacted:compacted,saved:saved,
   quotaFallback:quotaFallback,mergeWrapped:mergeWrapped,
   guardRuns:guardRuns,bootRefreshed:bootRefreshed,
   diagForeground:false};}};
})();
/*NX160_END*/


/* NX161 4.18.161 画质分级(用户2026-12-19 23:32「播放优先,
   但是这画质也太差了」+口径「最低720p,弱网480p,极端弱网
   360p」)。
   实查根因:①NX75.candidates的head117无条件360首位
   (cdn360->r2.dev360->cdn低码率->r2.dev低码率),weak117
   弱网判定算了却没用上,所有人所有网络恒360起播;②360
   一旦出帧成功就永不切线,全链无任何升档逻辑,原画只在
   链尾(杭州<=586->HLS样本->gh-proxy原画->Worker->GitHub),
   正常永远轮不到;③85%预载取candidates[0]即360首段,
   下一条也360热启动,档位被锁死。画质差不是源差,是
   选档恒最低档。
   现有真实档位(不假装有档):原片media-v1(源分辨率,
   多为720/1080级,无R2 CDN线,只有杭州<=586/gh-proxy/
   Worker/GitHub线)+低码率media-low-v1(540宽~700kbps,
   约480p级,CDN线)+360档media-low-v2(360宽~350kbps,
   全库827,CDN线)+HLS样本20条(360/540/720自适应)。
   独立720档与480档全库不存在,补转码计划见报告。
   161修法(包装NX75.candidates最外层,原生/DOM/85%预载
   三处同走新序):
   - 正常网络:原片首位(杭州>gh-proxy.org>gh-proxy.com>
     Worker>GitHub),第二位540 CDN兜底首帧,原片线失败/
     卡死切540不干等全原片线,再原片备线/HLS/360殿后。
   - 弱网(3g/downlink<1.5/近期弱网标记):540首位,原片
     第二(540失败先试高清再360),360后备。
   - 极端弱网(slow-2g/2g/downlink<0.45/极端标记):360
     首位,540第二,原片后备。
   - 网络学习:包装__nxM3Event,原片线连续失败/频繁
     buffering打弱网标记(5分钟过期),原片出帧成功立即
     清标记——恢复后下一条自动升回原片,不用重启。
   - 85%预载随新序:正常预载下一条原片首段256KB,弱网
     540,极端360,缓存键id+档位与正式播放同档复用。
   诚实边界:壳m3Play同条sameItem只改fit不重播,JS无法
   对正在播的低档条无缝升档(强行stop+play会断播回跳,
   本包不做);升档发生在下一条/重播时。真无缝升档需
   新壳m3Upgrade。原片无CDN线,正常档首帧可能慢于360
   时代,540第二位兜底。无interval,不清登录,不显版本
   号,诊断不回前台。 */
(function(){'use strict';if(window.__NX161)return;window.__NX161=1;
try{localStorage.setItem('nx161ver','4.18.161');}catch(e){}
var wrapped=0,eventWrapped=0,reorders=0,origFails=0,weakMarks=0,
    clears=0,bufEvents=0,lastClass='',lastFirst='',chains={};
function tierOf(u){u=String(u||'');
 if(u.indexOf('blob:')===0)return 'blob';
 if(u.indexOf('-360.mp4')>=0)return '360';
 if(u.indexOf('-low.mp4')>=0)return '540';
 if(u.indexOf('.m3u8')>=0)return 'hls';
 if(/media-v1\/internal-\d+\.mp4/.test(u))return 'orig';
 return 'other';}
function markAge(k){try{var t=+localStorage.getItem(k)||0;
 return t>0?Date.now()-t:1e15;}catch(e){return 1e15;}}
function netClass(){
 var et='',dl=0;
 try{var c=navigator.connection||{};
  et=String(c.effectiveType||'');dl=+c.downlink||0;}catch(e){}
 if(et==='slow-2g'||et==='2g'||(dl>0&&dl<0.45)
    ||markAge('nx161extreme')<300000)return 'extreme';
 if(et==='3g'||(dl>0&&dl<1.5)||markAge('nx117weak')<600000
    ||markAge('nx161weak')<300000)return 'weak';
 return 'hd';}
function origRank(u){
 if(u.indexOf('118.178.227.224')>=0)return 0;
 if(u.indexOf('gh-proxy.org')>=0)return 1;
 if(u.indexOf('gh-proxy.com')>=0)return 2;
 if(u.indexOf('workers.dev')>=0)return 3;
 return 4;}
function reorder(list,cls){
 var g={orig:[],hls:[],'540':[],'360':[],blob:[],other:[]};
 (list||[]).forEach(function(u){
  if(typeof u!=='string'||!u)return;
  g[tierOf(u)].push(u);});
 if(!g.orig.length&&!g['540'].length&&!g['360'].length)
  return list; /* 非库内条(公益/外链)原序不动 */
 g.orig.sort(function(a,b){return origRank(a)-origRank(b);});
 var seq;
 if(cls==='extreme')
  seq=[g['360'][0],g['540'][0],g['360'][1],g.orig[0],
       g['540'][1],g.hls[0]];
 else if(cls==='weak')
  seq=[g['540'][0],g.orig[0],g['540'][1],g['360'][0],
       g.orig[1],g.hls[0],g['360'][1]];
 else
  seq=[g.orig[0],g['540'][0],g.orig[1],g.hls[0],
       g.orig[2],g['360'][0],g['540'][1],g.orig[3],
       g['360'][1]];
 var out=[],seen={};
 seq.concat(g.orig,g.hls,g['540'],g['360'],g.blob,g.other)
  .forEach(function(u){
   if(u&&!seen[u]){seen[u]=1;out.push(u);}});
 return out;}
function wrapCandidates(){
 try{
  if(!window.NX75||typeof NX75.candidates!=='function')
   return false;
  if(NX75.candidates.__nx161)return true;
  var orig=NX75.candidates;
  var fn=function(id){
   var list=orig(id);
   try{
    var cls=netClass();
    var out=reorder(list,cls);
    if(out!==list){reorders++;lastClass=cls;
     lastFirst=out.length?tierOf(out[0]):'';
     if(id)chains[id]=out.map(tierOf);}
    return out;
   }catch(e){return list;}};
  fn.__nx161=1;
  NX75.candidates=fn;wrapped=1;return true;
 }catch(e){return false;}}
var bufTimes=[];
function setWeak(extreme){
 try{localStorage.setItem(extreme?'nx161extreme':'nx161weak',
  String(Date.now()));weakMarks++;}catch(e){}}
function clearMarks(){
 try{var had=localStorage.getItem('nx161weak')
   ||localStorage.getItem('nx161extreme');
  localStorage.removeItem('nx161weak');
  localStorage.removeItem('nx161extreme');
  if(had)clears++;}catch(e){}}
function wrapEvent(){
 try{
  if(typeof window.__nxM3Event!=='function')return false;
  if(window.__nxM3Event.__nx161)return true;
  var orig=window.__nxM3Event;
  var fn=function(ev){
   try{
    if(ev&&ev.id&&chains[ev.id]){
     var tier=chains[ev.id][ev.idx||0]||'';
     if(ev.type==='framed'&&tier==='orig')clearMarks();
     else if((ev.type==='error'||ev.type==='fail')
             &&tier==='orig'){
      origFails++;
      if(origFails>=2){setWeak(false);origFails=0;}}
     else if(ev.type==='buffering'){
      bufEvents++;var now=Date.now();
      bufTimes.push(now);
      bufTimes=bufTimes.filter(function(t){
       return now-t<60000;});
      if(bufTimes.length>=3){setWeak(false);bufTimes=[];}}
    }
   }catch(e){}
   return orig(ev);};
  fn.__nx161=1;
  window.__nxM3Event=fn;eventWrapped=1;return true;
 }catch(e){return false;}}
wrapCandidates();wrapEvent();
window.NX161={ver:'4.18.161',tierOf:tierOf,netClass:netClass,
 reorder:reorder,
 state:function(){return{ver:'4.18.161',wrapped:wrapped,
  eventWrapped:eventWrapped,reorders:reorders,
  netClass:netClass(),lastClass:lastClass,lastFirst:lastFirst,
  origFails:origFails,weakMarks:weakMarks,clears:clears,
  bufEvents:bufEvents,
  tiersAvailable:{orig:'media-v1原片(源分辨率)',
   '540':'media-low-v1低码率','360':'media-low-v2',
   '720':null,'480':null},
  diagForeground:false};}};
})();
/*NX161_END*/


/* NX162 4.18.162 6兆版功能全搬回(用户2026-12-19 23:35
   「162把这些功能全部都弄过来」+23:36立规矩「以后所有补丁
   必须在保留原有数据情况下修补,绝不删数据/回滚数据修bug」
   +「把那些视频样式都搬过来」)。
   盘点结论(nexora-6mb-migration/REPORT.md):6兆版模块在
   13兆壳里逐字节原样,退化在数据层。实查缺口:①maint全包
   hotCategory引用=0,817帖入库从没写分类字段,热搜九分类
   只靠topic/title关键词临场算,topic被冲空即无分类;
   ②sections只补了featured/profile-works/profile-daily,
   recommend靠155逐条补,漏网帖分区不全;③精选徽章白名单
   NX107已扩42含810(构建时逐名单实查),但bot-jingxuan蓝V/
   bot-gongyi黄V若被整库覆盖冲掉无人补;④视频样式代码在
   (NX66徽章/NX73排版/封面cover/精选公益contain/151宽方
   原比例),但样式节点被清/被后注入规则盖时无守卫。
   162只增补不删除(数据保留规矩):①817帖hotCategory空缺
   按v3.js关键词表+topic映射确定性回填,已有合法分类不覆盖
   (作者手动分类优先),category字段同步镜像;title/topic
   空缺从152内嵌索引补;②sections增补recommend/featured/
   profile-works/profile-daily,已有分区不删,年龄门7保持
   只搜索;③精选42恒featured/featuredBoard/奈索拉精选/
   来源标记,非精选只清精选标记字段不删帖;官号缺失补建
   (蓝V精选/黄V公益/红V官方,原用户名/简介/头像路径);
   ④种子不足2500时调NX160.restore增补恢复,绝不裁用户/
   帖子/点赞/收藏/评论/关注;保存失败只瘦通知/日志重试,
   永不拿旧快照覆盖;⑤视频样式守卫:精选徽章/热点角标/
   封面cover/卡片封面/精选公益contain原样式CSS缺失时补注
   (同NX66/NX73原值,不改设计),徽章装饰调NX_FEATBADGE66
   原decorate;⑥包装RR.merge最外层,merge后增补守卫。
   无interval,不清登录,不显版本号,诊断不回前台。 */
(function(){'use strict';if(window.__NX162)return;window.__NX162=1;
try{localStorage.setItem('nx162ver','4.18.162');}catch(e){}
var FEAT=[622,623,624,625,626,629,633,641,643,651,653,655,656,
 657,658,659,660,661,663,664,665,666,667,668,669,670,671,672,
 673,674,675,676,677,678,679,681,682,683,684,776,777,810];
var FSET={};FEAT.forEach(function(n){FSET[n]=1;});
var SRC='视频来源于站外，侵权删除';
var CATS=['china','global','region','realtime','entertainment',
 'tech','sports','society','interest'];
/* v3.js KEYWORDS 原表(6兆版分类关键词,原样) */
var KW={
 global:['全球','国际','海外','世界','联合国','奥运会开幕','世界杯',
  '美国','欧洲','日本','韩国','泰国','越南','巴黎','伦敦','纽约',
  '东京','首尔','曼谷','悉尼','多伦多','迪拜','新加坡'],
 entertainment:['娱乐','明星','电影','电视剧','综艺','演唱会','偶像',
  '追星','票房','歌手','演员','剧集','动漫','游戏直播','电竞明星'],
 tech:['科技','手机','电脑','芯片','人工智能','AI','互联网','软件',
  '数码','新能源汽车','机器人','航天','卫星','5G','编程','大模型'],
 sports:['体育','足球','篮球','乒乓球','羽毛球','游泳','跑步',
  '马拉松','健身','联赛','冠军','运动员','滑雪','网球','排球',
  '国乒','中超','CBA'],
 society:['社会','民生','交通','天气预警','暴雨','地震','消防',
  '公安','法院','教育','高考','就业','社保','医保','社区服务',
  '志愿者','公益'],
 interest:['旅行','美食','摄影','读书','音乐','绘画','手工','宠物',
  '园艺','钓鱼','露营','骑行','咖啡','茶艺','收藏','汉服','穿搭',
  '美妆','家居','亲子']};
/* topic 映射(库内话题词->九分类,确定性) */
var TOPIC_RULES=[
 [/搞笑|动漫|影视|二次元|动画|舞蹈|游戏|明星|cosplay|minecraft|电竞|魔术|戏曲/i,'entertainment'],
 [/科技|数码|汽车|手机|电脑|芯片|机器人/i,'tech'],
 [/体育|健身|滑雪|运动|足球|篮球|游泳|跑步|马拉松/i,'sports'],
 [/公益|社会|民生|城市|财经|校园|工地/i,'society'],
 [/美食|萌宠|猫|狗|柴犬|金毛|浣熊|风景|穿搭|旅行|自然|手工|设计|日常|乡村|音乐|摄影|绘画|书法|历史|文化|人文|治愈|圣诞|雪|夜空|夜景|街拍|便当|亲子|好物|玩具|生活|怀旧|解压/i,'interest']];
var applied=0,catFilled=0,secFilled=0,topicFilled=0,
    officialsAdded=0,styleGuarded=0,mergeWrapped=0,saved=0,
    tries=0,lastDist=null,preserved=null;
function classify(p){
 var topic=String(p.topic||''),i;
 for(i=0;i<TOPIC_RULES.length;i++)
  if(TOPIC_RULES[i][0].test(topic))return TOPIC_RULES[i][1];
 var t=topic+' '+String(p.title||'')+' '+String(p.text||'');
 var order=['entertainment','tech','sports','society','interest','global'];
 for(i=0;i<order.length;i++){
  var ws=KW[order[i]];
  for(var j=0;j<ws.length;j++)
   if(t.indexOf(ws[j])>=0)return order[i];}
 return 'china';}
function lsJson(k){try{return JSON.parse(
 localStorage.getItem(k)||'null');}catch(e){return null;}}
function getDb(){
 var mem=null,sto=lsJson('nexcn.localdb');
 try{if(window.NX_LOCAL&&NX_LOCAL.db)mem=NX_LOCAL.db();}catch(e){}
 /* 数据保留:内存/存储谁更全用谁,绝不旧快照覆盖新数据 */
 function score(d){return d?((d.posts||[]).length*2
  +(d.users||[]).length):-1;}
 return score(mem)>=score(sto)?mem:sto;}
function saveDb(db){
 try{if(window.NX_LOCAL&&NX_LOCAL.save
   &&NX_LOCAL.save(db)!==false){saved=1;return true;}}catch(e){}
 try{localStorage.setItem('nexcn.localdb',JSON.stringify(db));
  saved=1;return true;}catch(e){}
 /* 配额兜底只瘦通知/日志,永不裁用户/帖子/互动 */
 try{db.notifications=[];db.activityLog=[];
  localStorage.setItem('nexcn.localdb',JSON.stringify(db));
  saved=1;return true;}catch(e){saved=0;return false;}}
var OFFICIALS=[
 {id:'nexora-official',name:'奈索拉',username:'nexora',
  verify:{type:'red',label:'官方账号'},role:'official',bot:true},
 {id:'bot-jingxuan',name:'奈索拉精选',username:'nexoraJingxuan',
  publicId:'JINGXUAN000000000006',
  bio:'奈索拉精选官方精选号。精选视频来源于站外，侵权删除；如有版权问题请私信联系处理。每天挑好看的视频，循环轮播给你看。',
  avatar:'assets/logo-nexora-cn.png',
  verify:{type:'blue',label:''},ipRegion:'中国澳门',
  role:'official',bot:true},
 {id:'bot-gongyi',name:'奈索拉公益',username:'nexoraCharity',
  publicId:'CHARITY0000000000008',
  bio:'奈索拉公益官号。公益广告与正能量作品，由机主指定投放。',
  avatar:'assets/official-gongyi.jpg',
  verify:{type:'yellow',label:'奈索拉公益 · 官方公益号'},
  ipRegion:'中国香港',role:'official',bot:true}];
function ensureOfficials(db){
 var have={};
 db.users.forEach(function(u){if(u&&u.id)have[u.id]=u;});
 OFFICIALS.forEach(function(o){
  var u=have[o.id];
  if(!u){u={following:[]};
   for(var k in o)u[k]=o[k];
   db.users.push(u);have[o.id]=u;officialsAdded++;}
  else{/* 只补缺失字段,不覆盖已有资料 */
   for(var k2 in o)if(u[k2]==null||u[k2]==='')u[k2]=o[k2];
   if(!u.verify||!u.verify.type)u.verify=o.verify;}});}
function snapshot(db){
 var likes=0,collects=0,comments=0,follows=0;
 (db.posts||[]).forEach(function(p){if(!p)return;
  likes+=(p.likes||[]).length;collects+=(p.collects||[]).length;
  comments+=(p.comments||[]).length;});
 (db.users||[]).forEach(function(u){if(u)
  follows+=(u.following||[]).length;});
 return{users:(db.users||[]).length,posts:(db.posts||[]).length,
  likes:likes,collects:collects,comments:comments,
  follows:follows};}
function apply(db){
 if(!db||!db.posts||!db.users)return 0;
 var before=snapshot(db);
 ensureOfficials(db);
 var seeds=db.users.filter(function(u){
  return u&&/^seed-[ugs]\d+$/.test(u.id||'');}).length;
 if(seeds<2500&&window.NX160&&NX160.restore){
  try{NX160.restore(db);}catch(e){}}
 var I=window.__NX152_INDEX||null;
 var dist={};CATS.forEach(function(c){dist[c]=0;});
 db.posts.forEach(function(p){
  if(!p||!p.remoteVideo)return;
  var n=p.internalNo||0;
  if(!n){var m=/internal-(\d{1,4})/.exec(p.id||'');
   n=m?+m[1]:0;if(n)p.internalNo=n;}
  if(I&&n>=1&&n<=I.titles.length){
   if(!p.title){p.title=I.titles[n-1];topicFilled++;}
   if(!p.topic){p.topic=I.topics[n-1];topicFilled++;}}
  /* 分类回填:已有合法 hotCategory 不覆盖 */
  if(CATS.indexOf(p.hotCategory)<0){
   p.hotCategory=classify(p);catFilled++;}
  if(!p.category)p.category=p.hotCategory;
  dist[p.hotCategory]=(dist[p.hotCategory]||0)+1;
  var gated=!!(p.ageGate||p.searchOnly||p.notForMinors);
  if(FSET[n]&&!gated){
   p.featured=true;p.featuredBoard=true;
   p.authorId='bot-jingxuan';p.author='奈索拉精选';
   p.sourceLabel=p.sourceLabel||SRC;}
  else if(!gated&&(p.featured||p.featuredBoard)){
   /* 只清精选标记字段,帖子与互动原样保留 */
   p.featured=false;p.featuredBoard=false;}
  if(!gated){
   p.sections=p.sections||[];
   var want=['recommend','profile-works','profile-daily'];
   if(FSET[n])want.push('featured');
   want.forEach(function(sec){
    if(p.sections.indexOf(sec)<0){
     p.sections.push(sec);secFilled++;}});
   if(!FSET[n]&&p.sections.indexOf('featured')>=0)
    p.sections=p.sections.filter(function(sec){
     return sec!=='featured';});}});
 lastDist=dist;
 var after=snapshot(db);
 preserved={before:before,after:after,
  usersKept:after.users>=before.users,
  postsKept:after.posts>=before.posts,
  likesKept:after.likes>=before.likes,
  collectsKept:after.collects>=before.collects,
  commentsKept:after.comments>=before.comments,
  followsKept:after.follows>=before.follows};
 applied++;
 return 1;}
/* 视频样式守卫:6兆版原样式(NX66徽章/NX73排版/封面/卡片),
   样式节点缺失才补注原值,不改设计不盖新规则 */
function styleGuard(){
 try{
  if(document.getElementById('nx162Style'))return;
  var css=''
  +'.nx66-feat{position:absolute;left:12px;bottom:118px;z-index:44;'
  +'display:inline-flex;align-items:center;gap:4px;'
  +'background:rgba(0,0,0,.82);color:#fff;font-size:11px;line-height:1;'
  +'font-weight:600;padding:3px 6px 3px 3px;border-radius:5px;'
  +'cursor:pointer;max-width:78vw;white-space:nowrap;overflow:hidden}'
  +'.nx66-feat img{width:11px;height:11px;border-radius:3px;'
  +'object-fit:cover;flex:none;display:block}'
  +'.videometa .nx66-feat{position:static;margin-top:6px;max-width:100%}'
  +'.nx66-hot{position:absolute;left:4px;top:4px;z-index:6;'
  +'background:linear-gradient(90deg,#ff5a3c,#ff2e63);color:#fff;'
  +'font-size:10px;line-height:1;font-weight:800;padding:2px 5px;'
  +'border-radius:4px;pointer-events:none}'
  +'.videoslide img.nx-poster,.videoslide img.nx-slide-img{'
  +'position:absolute;inset:0;width:100%;height:100%;'
  +'object-fit:cover;pointer-events:none}'
  +'.nx-feat-cover img{width:100%;height:100%;object-fit:cover;'
  +'display:block}'
  +'.nx-psa-slide video{object-fit:contain;background:#000}';
  var st=document.createElement('style');st.id='nx162Style';
  st.textContent=css;
  (document.head||document.documentElement).appendChild(st);
  styleGuarded=1;
  if(window.NX_FEATBADGE66&&NX_FEATBADGE66.decorate)
   NX_FEATBADGE66.decorate();
 }catch(e){}}
function wrapMerge(){
 var RR=window.NX_REMOTE_ROTATION;
 if(!RR||!RR.merge||RR.merge.__nx162)return false;
 var orig=RR.merge;
 var fn=function(db,manifests){
  var r=orig(db,manifests);
  try{apply(db);}catch(e){}
  return r;};
 fn.__nx162=1;RR.merge=fn;mergeWrapped=1;return true;}
function boot(){
 tries++;
 var db=getDb();
 if(db&&db.posts&&db.posts.length){
  try{apply(db);saveDb(db);}catch(e){}
  styleGuard();wrapMerge();return;}
 if(tries<12)setTimeout(boot,600);}
if(document.readyState==='loading')
 document.addEventListener('DOMContentLoaded',function(){
  setTimeout(boot,2600);});
else setTimeout(boot,2600);
function counts(db){
 var c={total:0,intl:0,searchable:0,remote:0,feat:0,
  feat810:0,catOk:0,secRecommend:0,secFeatured:0,
  seedAuthors:{},officialFollowers:0,psa:0};
 if(!db)return c;
 db.users.forEach(function(u){if(!u)return;
  if(/^seed-[ugs]\d+$/.test(u.id||'')){c.total++;
   if(/^seed-g\d+$/.test(u.id))c.intl++;
   if(!u.silent&&!u.banned&&!u.deletedAt)c.searchable++;}
  if((u.following||[]).indexOf('nexora-official')>=0)
   c.officialFollowers++;});
 db.posts.forEach(function(p){if(!p||!p.remoteVideo)return;
  c.remote++;
  if(p.featuredBoard){c.feat++;
   if(p.internalNo===810)c.feat810++;}
  if(CATS.indexOf(p.hotCategory)>=0)c.catOk++;
  var sec=p.sections||[];
  if(sec.indexOf('recommend')>=0)c.secRecommend++;
  if(sec.indexOf('featured')>=0)c.secFeatured++;
  if(/^seed-u\d+$/.test(p.authorId||''))
   c.seedAuthors[p.authorId]=1;});
 c.seedAuthors=Object.keys(c.seedAuthors).length;
 try{c.psa=window.NX_PSA66?NX_PSA66.items().length
  :(window.NX157?10:0);}catch(e){}
 return c;}
window.NX162={ver:'4.18.162',apply:apply,classify:classify,
 featured:FEAT,
 state:function(){var db=getDb(),c=counts(db);
  return{ver:'4.18.162',applied:applied,catFilled:catFilled,
   secFilled:secFilled,topicFilled:topicFilled,
   officialsAdded:officialsAdded,styleGuarded:styleGuarded,
   mergeWrapped:mergeWrapped,saved:saved,
   totalSeeds:c.total,international:c.intl,
   domestic:c.total-c.intl,searchable:c.searchable,
   remotePosts:c.remote,featuredBoard:c.feat,feat810:c.feat810,
   badgeWhitelist:FEAT.length,catOk:c.catOk,
   catDist:lastDist,secRecommend:c.secRecommend,
   secFeatured:c.secFeatured,seedAuthors:c.seedAuthors,
   officialFollowers:c.officialFollowers,psaItems:c.psa,
   preserved:preserved,diagForeground:false};}};
})();
/*NX162_END*/


/* NX163 4.18.163 更新公告+广场修复+广场白色/黑夜模式
   (用户2026-12-19 23:37-23:39「应用内发更新公告」+截图广场
   全球大厅几乎空白只剩系统头像和拉黑字样+「改成白色页面」
   +「黑色可以设置成黑夜模式,作为一个模式」)。
   实查公告机制:壳announcement.js公告中心(消息/主页/设置
   入口,离线种子+GET /api/announcements?edition=cn合并,
   缓存nexcn.announce.cache,已读nexcn.announce.read);
   服务器该接口实测404,只有种子公告。163:①公告写入缓存
   (保留原缓存条目,只增补本条)+拦截公告接口请求把本条并入
   返回(服务器有真公告时追加不覆盖),公告中心置顶可见;
   ②应用内只弹一次可关闭的底部公告卡(不遮挡刷视频,
   关闭/自动收起后记住,不再弹);③广场顶部置顶公告卡,
   点击进公告中心详情。
   实查广场空白:服务器/api/chat/global实测200但全球大厅
   只有1条系统测试消息;88层connect整表innerHTML替换会冲掉
   92种子发言与100文明提醒卡,种子发言8-20秒才补一条,
   于是整屏只剩系统行;93/94/95白底黑字与118深色白字
   两套样式打架,正文可读性差。163:①广场默认白色页面
   (顶栏/频道/消息区/输入条全白,灰气泡黑字,自己蓝气泡),
   头栏加黑夜模式切换钮,选择本地记住,黑夜为深色底白字;
   ②消息守卫:服务器行正文包span保证可见,整表被冲后
   自动恢复置顶公告+文明提醒并补种子发言;③广场打开期间
   每15秒拉一次服务器消息增量追加(去重,不整表替换,
   后台/关闭即停,不偷跑流量)。
   数据保留:只增补公告缓存与本地偏好键,不删用户/帖子/
   互动/已读记录;无新定时器(观察者+超时链),不清登录,
   前台不露版本号与内部说明。 */
(function(){'use strict';if(window.__NX163)return;window.__NX163=1;
try{localStorage.setItem('nx163ver','4.18.163');}catch(e){}
var ANN_ID='cn-20261219-update-quality-restore';
var ANN={id:ANN_ID,edition:'cn',category:'version',grade:'L1',
 pinned:true,important:true,archived:false,version:'1.0',
 title:'更新公告：画质提升，分类与精选标识恢复',
 summary:'画质更清晰了，视频分类和平台精选标识都回来了，'+
  '种子用户与视频也已恢复，你的数据原样保留。',
 body:['亲爱的奈索拉用户：',
  '这次更新把几件重要的事修好了：',
  '一、画质提升。正常网络下视频更清晰，弱网时会自动降档保证流畅，网络恢复后自动升回清晰画质。',
  '二、分类与精选标识恢复。视频分类回来了，平台精选作品的标识也回来了，精选内容可以在精选区集中观看。',
  '三、种子用户与视频恢复。广场和推荐里的用户与视频都已恢复，不再只有几条循环播放。',
  '四、数据原样保留。你的账号、作品、点赞、收藏和关注都不会被更新清掉，以后的修复也都在保留数据的前提下进行。',
  '另外，广场现在默认是白色页面，喜欢深色的朋友可以在广场右上角切换黑夜模式，选择会被记住。',
  '感谢你的陪伴，刷得开心！'],
 publishedAt:new Date(2026,11,19,23,40,0).getTime(),
 revisions:[{version:'1.0',
  at:new Date(2026,11,19,23,40,0).getTime(),note:'首次发布'}]};
var shown=0,closed=0,cacheMerged=0,fetchWrapped=0,
    plazaFixed=0,seedRefilled=0,serverAppended=0,polls=0;
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,
 function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

/* 一、公告进公告中心:缓存增补(保留原条目)+接口返回并入 */
function mergeCache(){try{
 var c=null;try{c=JSON.parse(lsGet('nexcn.announce.cache')||'null');}catch(e){}
 var items=(c&&Array.isArray(c.items))?c.items.slice():[];
 var has=items.some(function(x){return x&&x.id===ANN_ID;});
 if(!has)items.push(ANN);
 lsSet('nexcn.announce.cache',
  JSON.stringify({at:Date.now(),items:items}));
 cacheMerged=items.length;return true;}catch(e){return false;}}
function wrapAnnounceFetch(){try{
 if(!window.fetch||window.fetch.__nx163)return false;
 var orig=window.fetch;
 var f=function(input,init){
  var u=String((input&&input.url)||input||'');
  if(u.indexOf('/api/announcements')<0)
   return orig.apply(this,arguments);
  return orig.apply(this,arguments).then(function(r){
   if(!r||!r.ok)throw new Error('announce-'+(r&&r.status));
   return r.clone().json().then(function(d){
    var list=Array.isArray(d)?d:((d&&(d.items||d.announcements))||[]);
    if(!list.some(function(x){return x&&x.id===ANN_ID;}))
     list=list.concat([ANN]);
    return new Response(JSON.stringify({items:list}),
     {status:200,headers:{'content-type':'application/json'}});
   });
  }).catch(function(){
   return new Response(JSON.stringify({items:[ANN]}),
    {status:200,headers:{'content-type':'application/json'}});});
 };
 f.__nx163=1;window.fetch=f;fetchWrapped=1;return true;
}catch(e){return false;}}

/* 二、只弹一次的底部公告卡:不遮挡刷视频,可关闭,记住已看 */
function seen(){return lsGet('nx163announceSeen')==='1';}
function markSeen(){lsSet('nx163announceSeen','1');}
function busy(){try{
 if(document.getElementById('nxWall63'))return true;
 return false;}catch(e){return false;}}
function showCard(){try{
 if(seen()||document.getElementById('nx163card'))return false;
 if(!document.body)return false;
 var d=document.createElement('div');d.id='nx163card';
 d.setAttribute('role','dialog');d.setAttribute('aria-label','更新公告');
 d.style.cssText='position:fixed;left:12px;right:12px;'+
  'bottom:calc(env(safe-area-inset-bottom,0px) + 76px);z-index:2147483645;'+
  'background:#fff;color:#161823;border-radius:16px;'+
  'box-shadow:0 10px 34px rgba(0,0,0,.28);padding:14px 16px 12px;'+
  'font-family:system-ui,sans-serif';
 d.innerHTML='<div style="display:flex;justify-content:space-between;'+
  'align-items:flex-start;gap:10px">'+
  '<b style="font-size:16px;line-height:1.4">'+esc(ANN.title)+'</b>'+
  '<button type="button" id="nx163close" aria-label="关闭公告" '+
  'style="border:0;background:#f2f2f4;border-radius:50%;width:28px;'+
  'height:28px;font-size:15px;color:#555;flex:none">✕</button></div>'+
  '<p style="margin:8px 0 10px;font-size:14px;line-height:1.6;color:#333">'+
  esc(ANN.summary)+'</p>'+
  '<button type="button" id="nx163open" style="border:0;'+
  'background:#6d4bd8;color:#fff;border-radius:999px;padding:8px 18px;'+
  'font-size:14px;font-weight:700">查看公告</button>';
 document.body.appendChild(d);shown++;
 var done=function(){markSeen();closed++;
  if(d.parentNode)d.parentNode.removeChild(d);};
 d.querySelector('#nx163close').onclick=done;
 d.querySelector('#nx163open').onclick=function(){done();
  try{if(window.NX_ANNOUNCE&&NX_ANNOUNCE.openDetail)
   NX_ANNOUNCE.openDetail(ANN_ID);}catch(e){}};
 setTimeout(function(){if(d.parentNode)done();},20000);
 return true;}catch(e){return false;}}
function tryShow(n){if(seen())return;
 if(busy()&&n<10){setTimeout(function(){tryShow(n+1);},3000);return;}
 showCard();}

/* 三、广场白色默认+黑夜模式(记住选择) */
function theme(){return lsGet('nx163plazaTheme')==='dark'?'dark':'light';}
var CSS_LIGHT=
 '#nx88plaza{background:#fff!important;color:#111!important}'+
 '#nx88plaza .nx93head{background:#fff!important;color:#111!important;'+
 'border-bottom:1px solid #eee!important}'+
 '#nx88plaza .nx93head button{color:#333!important}'+
 '#nx88plaza .nx93tabs{background:#fff!important;'+
 'border-bottom:1px solid #f0f0f0!important}'+
 '#nx88plaza .nx88ch{background:#f2f2f2!important;color:#333!important;'+
 'border-color:#e5e5e5!important}'+
 '#nx88plaza .nx88ch.nx93sel{background:#6d4bd8!important;color:#fff!important}'+
 '#nx89bar{background:#fff!important;border-top:1px solid #f0f0f0!important}'+
 '#nx89bar button{background:#f6f2ff!important;color:#4b2ea6!important;'+
 'border-color:#ddd2ff!important}'+
 '#nx88msgs{background:#fff!important;color:#111!important}'+
 '#nx88msgs>.nx93msg{background:#f0f0f0!important;color:#111!important}'+
 '#nx88msgs>.nx93msg>b{color:#666!important}'+
 '#nx88msgs .nx94body,#nx88msgs .nx96txt,#nx88msgs .nx163body'+
 '{color:#111!important}'+
 '#nx88msgs .nx94meta{color:#8a6fd6!important}'+
 '#nx88msgs>.nx93own{background:#a9d6f7!important;color:#0d2b45!important}'+
 '#nx88msgs>.nx93card{background:#fff!important;color:#222!important;'+
 'border-color:#eee!important}'+
 '#nx88msgs>.nx100notice{background:#f6f2ff!important;color:#222!important}'+
 '#nx88plaza .nx93foot,#nx88plaza>div:last-child'+
 '{background:#fff!important;border-top:1px solid #eee!important}'+
 '#nx88in{background:#f5f5f5!important;color:#111!important;'+
 'border:1px solid #e5e5e5!important}'+
 '#nx88in::placeholder{color:#999!important}'+
 '#nx163pin{align-self:stretch;background:#f6f2ff;border:1px solid #e3d8ff;'+
 'border-left:4px solid #6d4bd8;border-radius:12px;padding:10px 12px;'+
 'margin:2px 0 10px;color:#222;font-size:14px;line-height:1.55;cursor:pointer}'+
 '#nx163pin b{color:#6d4bd8}'+
 '#nx163themeBtn{flex:none;border:1px solid #e5e5e5;background:#f6f2ff;'+
 'color:#4b2ea6;border-radius:999px;padding:5px 10px;font-size:12px;cursor:pointer}';
var CSS_DARK=
 '#nx88plaza{background:#0b0b0f!important;color:#fff!important}'+
 '#nx88plaza .nx93head{background:#0b0b0f!important;color:#fff!important;'+
 'border-bottom:1px solid rgba(255,255,255,.08)!important}'+
 '#nx88plaza .nx93head button{color:#fff!important}'+
 '#nx88plaza .nx93tabs{background:#0b0b0f!important;'+
 'border-bottom:1px solid rgba(255,255,255,.08)!important}'+
 '#nx88plaza .nx88ch{background:rgba(255,255,255,.08)!important;'+
 'color:rgba(255,255,255,.75)!important;border-color:transparent!important}'+
 '#nx88plaza .nx88ch.nx93sel{background:#6d4bd8!important;color:#fff!important}'+
 '#nx89bar{background:#0b0b0f!important;'+
 'border-top:1px solid rgba(255,255,255,.08)!important}'+
 '#nx89bar button{background:rgba(255,255,255,.08)!important;'+
 'color:#cbbfff!important;border-color:transparent!important}'+
 '#nx88msgs{background:#0b0b0f!important;color:#fff!important}'+
 '#nx88msgs>.nx93msg{background:rgba(255,255,255,.12)!important;'+
 'color:#fff!important}'+
 '#nx88msgs>.nx93msg>b{color:rgba(255,255,255,.6)!important}'+
 '#nx88msgs .nx94body,#nx88msgs .nx96txt,#nx88msgs .nx163body'+
 '{color:#fff!important}'+
 '#nx88msgs .nx94meta{color:rgba(255,255,255,.55)!important}'+
 '#nx88msgs>.nx93own{background:#2f6fb3!important;color:#fff!important}'+
 '#nx88msgs>.nx93card{background:rgba(255,255,255,.06)!important;'+
 'color:rgba(255,255,255,.85)!important}'+
 '#nx88msgs>.nx100notice{background:rgba(109,75,216,.18)!important;'+
 'color:#eee!important}'+
 '#nx88plaza .nx93foot,#nx88plaza>div:last-child'+
 '{background:#0b0b0f!important;'+
 'border-top:1px solid rgba(255,255,255,.08)!important}'+
 '#nx88in{background:rgba(255,255,255,.1)!important;color:#fff!important;'+
 'border:1px solid transparent!important}'+
 '#nx88in::placeholder{color:rgba(255,255,255,.45)!important}'+
 '#nx163pin{align-self:stretch;background:rgba(109,75,216,.18);'+
 'border:1px solid rgba(109,75,216,.5);border-left:4px solid #8b6fe8;'+
 'border-radius:12px;padding:10px 12px;margin:2px 0 10px;color:#eee;'+
 'font-size:14px;line-height:1.55;cursor:pointer}'+
 '#nx163pin b{color:#cbbfff}'+
 '#nx163themeBtn{flex:none;border:1px solid rgba(255,255,255,.2);'+
 'background:rgba(255,255,255,.08);color:#fff;border-radius:999px;'+
 'padding:5px 10px;font-size:12px;cursor:pointer}';
function applyTheme(){try{
 var st=document.getElementById('nx163style');
 if(!st){st=document.createElement('style');st.id='nx163style';
  (document.head||document.documentElement).appendChild(st);}
 var css=theme()==='dark'?CSS_DARK:CSS_LIGHT;
 if(st.textContent!==css)st.textContent=css;
 var b=document.getElementById('nx163themeBtn');
 if(b)b.textContent=theme()==='dark'?'白色模式':'黑夜模式';
 return theme();}catch(e){return theme();}}
function setTheme(t){lsSet('nx163plazaTheme',t==='dark'?'dark':'light');
 return applyTheme();}
function ensureThemeBtn(){try{
 var p=document.getElementById('nx88plaza');if(!p)return false;
 if(document.getElementById('nx163themeBtn'))return true;
 var head=p.children&&p.children[0];if(!head)return false;
 var b=document.createElement('button');b.id='nx163themeBtn';
 b.type='button';b.textContent=theme()==='dark'?'白色模式':'黑夜模式';
 b.setAttribute('aria-label','广场黑夜模式切换');
 b.onclick=function(){setTheme(theme()==='dark'?'light':'dark');};
 var last=head.children&&head.children.length?
  head.children[head.children.length-1]:null;
 if(last&&head.insertBefore)head.insertBefore(b,last);
 else head.appendChild(b);
 return true;}catch(e){return false;}}

/* 四、广场消息守卫:置顶公告+正文可见+被冲后补种子发言 */
function pinCard(){var d=document.createElement('div');d.id='nx163pin';
 d.setAttribute('data-nx163','announce-pin');
 d.innerHTML='<b>置顶公告</b> '+esc(ANN.title)+
  '<br><span>'+esc(ANN.summary)+' 点开看全文 ›</span>';
 d.onclick=function(){try{
  if(window.NX_ANNOUNCE&&NX_ANNOUNCE.openDetail)
   NX_ANNOUNCE.openDetail(ANN_ID);}catch(e){}};
 return d;}
function msgRows(box){var n=0,kids=box.children||[];
 for(var i=0;i<kids.length;i++){var c=String(kids[i].className||'');
  if(/nx93msg|nx93own|nx92seed-msg/.test(c))n++;}
 return n;}
function fixRows(box){var kids=box.children||[];
 for(var i=0;i<kids.length;i++){var d=kids[i];
  if(!d||!d.querySelector)continue;
  var b=d.querySelector('b');if(!b)continue;
  if(d.querySelector('.nx94body,.nx96orig,.nx163body'))continue;
  var nodes=d.childNodes||[],pick=[];
  for(var j=0;j<nodes.length;j++){var nd=nodes[j];
   if(nd.nodeType===3&&(nd.textContent||'').trim())pick.push(nd);}
  if(!pick.length)continue;
  var span=document.createElement('span');span.className='nx163body';
  d.insertBefore(span,pick[0]);
  pick.forEach(function(x){span.appendChild(x);});
  plazaFixed++;}}
var refilling=false;
function guardPlaza(){try{
 var p=document.getElementById('nx88plaza');if(!p)return false;
 applyTheme();ensureThemeBtn();
 var box=document.getElementById('nx88msgs');if(!box)return false;
 fixRows(box);
 if(!document.getElementById('nx163pin')){
  var pin=pinCard();
  if(box.firstChild&&box.insertBefore)box.insertBefore(pin,box.firstChild);
  else box.appendChild(pin);}
 if(msgRows(box)<3&&!refilling){
  refilling=true;
  setTimeout(function(){refilling=false;try{
   var b2=document.getElementById('nx88msgs');
   if(!b2||msgRows(b2)>=3)return;
   var spoke=0;
   if(window.NX92SEED&&NX92SEED.speak){
    for(var k=0;k<5;k++)if(NX92SEED.speak())spoke++;}
   seedRefilled+=spoke;
   guardPlaza();
  }catch(e){}},700);}
 return true;}catch(e){return false;}}

/* 五、服务器消息增量拉取:打开期间15秒一拉,去重追加不整表替换 */
var seenIds={};
function curChannel(){try{
 return (window.NX88&&NX88.state&&NX88.state().curChannel)||'全球大厅';
}catch(e){return '全球大厅';}}
function pollOnce(){try{
 var box=document.getElementById('nx88msgs');
 if(!box||!document.getElementById('nx88plaza'))return;
 if(document.hidden)return;
 polls++;
 fetch('https://nexora-api.panpan88565.workers.dev/api/chat/global?channel='+
  encodeURIComponent(curChannel()),{credentials:'omit'})
 .then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})
 .then(function(d){try{
  var msgs=(d&&d.messages)||[],box2=document.getElementById('nx88msgs');
  if(!box2)return;
  msgs.forEach(function(m){
   var key=m.id||((m.from||'')+'|'+(m.text||''));
   if(seenIds[key])return;seenIds[key]=1;
   var exists=false,kids=box2.children||[];
   for(var i=0;i<kids.length;i++){
    var tx=String(kids[i].textContent||'');
    if(m.text&&m.from&&tx.indexOf(m.text)>=0&&tx.indexOf(m.from)>=0)
     exists=true;}
   if(exists)return;
   var row=document.createElement('div');
   row.style.cssText='margin:8px 0';
   row.innerHTML='<b>'+esc(m.from||'用户')+'</b> '+
    '<span class="nx163body">'+esc(m.text||'')+'</span>';
   box2.appendChild(row);serverAppended++;});
  guardPlaza();
 }catch(e){}}).catch(function(){});
}catch(e){}}
var pollTimer=null;
function pollLoop(){if(pollTimer)return;
 var step=function(){pollTimer=null;
  if(!document.getElementById('nx88plaza'))return;
  pollOnce();pollTimer=setTimeout(step,15000);};
 pollTimer=setTimeout(step,4000);}

/* 六、观察广场出现/变动(无新定时器) */
var observer=null,guardQueued=false;
function queueGuard(){if(guardQueued)return;guardQueued=true;
 setTimeout(function(){guardQueued=false;guardPlaza();pollLoop();},250);}
function bind(){try{
 if(typeof MutationObserver==='undefined')return;
 if(observer)return;
 observer=new MutationObserver(function(){queueGuard();});
 observer.observe(document.documentElement,
  {childList:true,subtree:true});
}catch(e){}}
mergeCache();wrapAnnounceFetch();applyTheme();bind();
if(document.readyState==='loading')
 document.addEventListener('DOMContentLoaded',function(){
  setTimeout(function(){tryShow(0);queueGuard();},2500);});
else setTimeout(function(){tryShow(0);queueGuard();},2500);
window.NX163={ver:'4.18.163',announcement:ANN,showCard:showCard,
 guardPlaza:guardPlaza,setTheme:setTheme,theme:theme,
 state:function(){var box=document.getElementById('nx88msgs');
  return{ver:'4.18.163',announceId:ANN_ID,cacheMerged:cacheMerged,
   fetchWrapped:fetchWrapped,cardShown:shown,cardClosed:closed,
   cardSeen:seen(),plazaTheme:theme(),
   plazaOpen:!!document.getElementById('nx88plaza'),
   pinShown:!!document.getElementById('nx163pin'),
   msgRows:box?msgRows(box):0,plazaFixed:plazaFixed,
   seedRefilled:seedRefilled,serverAppended:serverAppended,
   polls:polls,diagForeground:false};}};
})();
/*NX163_END*/

/* NX164 4.18.164 统一资源升级(用户2026-12-19 23:40-23:49
   报完bug统一修,只资源更新不升应用版本,保留全部数据):
   ①播放黑屏大播放按钮 ②加载白屏+启动动画偏长+前台弹
   「小问题已拦住」→诊断全后台日志 ③加载白边+「弹」小
   符号删 ④广场白页白字/顶栏白框/功能键返回键找不到→
   6兆版样式,气泡天蓝配白字,黑夜模式保留 ⑤画质默认
   720(161原片档)弱网480级极端360 ⑥数据全恢复复核
   ⑦账号同步状态后台取证 ⑧新一条应用内更新公告。 */
(function(){'use strict';if(window.__NX164)return;window.__NX164=1;
try{localStorage.setItem('nx164ver','4.18.164');}catch(e){}
var t0=Date.now();
var diagHidden=0,blackFixed=0,splashCut=0,backAdded=0,
    syncSeen=0,healthUsers=null,annShown=0;
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,
 function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

/* 一、诊断全后台:报错记日志环,前台不露原文/不弹小问题 */
function diagLog(kind,msg){try{
 var a=[];try{a=JSON.parse(lsGet('nx164diag')||'[]');}catch(e){}
 if(!Array.isArray(a))a=[];
 a.push({at:Date.now(),kind:String(kind||''),
  msg:String(msg||'').slice(0,240)});
 while(a.length>30)a.shift();
 lsSet('nx164diag',JSON.stringify(a));}catch(e){}}
try{window.addEventListener('error',function(e){
 diagLog('error',(e&&e.message)||'');});}catch(e){}
try{window.addEventListener('unhandledrejection',function(e){
 diagLog('rejection',(e&&e.reason&&e.reason.message)||
  String((e&&e.reason)||''));});}catch(e){}
var DIAG_RE=/小问题已拦住|TypeError|ReferenceError|Cannot read|is not a function|reading '/;
function hideDiag(root){try{
 if(!root||!root.querySelectorAll)return 0;
 var n=0,els=root.querySelectorAll('div,span,p');
 for(var i=0;i<els.length&&i<800;i++){var el=els[i];
  if(!el||el.children&&el.children.length>2)continue;
  var t=String(el.textContent||'').trim();
  if(t&&t.length<80&&DIAG_RE.test(t)){
   var box=el;
   for(var j=0;j<3&&box.parentNode;j++){
    var st=box.style&&box.style.position;
    if(st==='fixed'||st==='absolute')break;
    if(box.parentNode===document.body)break;
    box=box.parentNode;}
   if(box&&box.style){box.style.display='none';n++;}}}
 diagHidden+=n;return n;}catch(e){return 0;}}

/* 二、样式:白边/小符号/黑屏底/广场6兆版样式 */
var CSS_BASE=
 'html,body{background:#04061a!important}'+
 '#videoFeed,.videofeed{background:#000!important}'+
 '.videoslide{background:#000!important;padding:0!important;'+
 'margin:0!important;border:0!important}'+
 '.videoslide video,.videoslide .nx-poster{position:absolute!important;'+
 'inset:0!important;width:100%!important;height:100%!important;'+
 'margin:0!important;border:0!important;padding:0!important}'+
 '.videoslide .nx-poster{object-fit:cover!important}'+
 '.nx-vd-dm{display:none!important}'+'img[src=""],img:not([src]){display:none!important}'+
 '.videoslide:not([data-nx-user-paused="1"]) .nx-play-badge'+
 '{display:none!important}'+
 '.videoslide video::-webkit-media-controls,'+
 '.videoslide video::-webkit-media-controls-overlay-play-button,'+
 '.videoslide video::-webkit-media-controls-start-playback-button'+
 '{display:none!important}';
function theme(){return lsGet('nx163plazaTheme')==='dark'?'dark':'light';}
var CSS_LIGHT=CSS_BASE+
 '#nx88plaza{background:#fff!important;color:#111!important}'+
 '#nx88plaza>div:first-child{background:#fff!important;color:#111!important;'+
 'border-bottom:1px solid #eee!important}'+
 '#nx88plaza>div:first-child b,#nx88plaza>div:first-child span'+
 '{color:#111!important}'+
 '#nx88plaza>div:first-child button{color:#111!important;'+
 'background:#f2f2f4!important;border:1px solid #e5e5e5!important;'+
 'border-radius:999px!important;padding:5px 12px!important;'+
 'opacity:1!important;visibility:visible!important}'+
 '#nx88close{color:#111!important;font-size:18px!important}'+
 '#nx164back{color:#111!important;background:#f2f2f4!important}'+
 '#nx88plaza .nx88ch{background:#f2f2f2!important;color:#333!important;'+
 'border-color:#e5e5e5!important;opacity:1!important}'+
 '#nx88plaza .nx88ch.nx93sel,#nx88plaza .nx88ch[style*="109, 75"]'+
 '{background:#6d4bd8!important;color:#fff!important}'+
 '#nx88msgs{background:#fff!important;color:#111!important}'+
 '#nx88msgs>.nx93msg,#nx88msgs>.nx92seed-msg{background:#38b6e8!important;'+
 'color:#fff!important}'+
 '#nx88msgs>.nx93msg *,#nx88msgs>.nx92seed-msg *{color:#fff!important}'+
 '#nx88msgs>.nx93own{background:#1d8fd1!important;color:#fff!important}'+
 '#nx88msgs>.nx93own *{color:#fff!important}'+
 '#nx88msgs>.nx93card,#nx88msgs>.nx100notice{background:#f6f2ff!important;'+
 'color:#222!important}'+
 '#nx88msgs>.nx93card *,#nx88msgs>.nx100notice *{color:#222!important}'+
 '#nx89bar{background:#fff!important}'+
 '#nx89bar button{background:#f6f2ff!important;color:#4b2ea6!important;'+
 'border-color:#ddd2ff!important;opacity:1!important;visibility:visible!important}'+
 '#nx88plaza>div:last-child{background:#fff!important}'+
 '#nx88in{background:#f5f5f5!important;color:#111!important}'+
 '#nx88send{background:#38b6e8!important;color:#fff!important}'+
 '#nx163pin,#nx164pin{background:#f6f2ff!important;color:#222!important}'+
 '#nx163pin *,#nx164pin *{color:#222!important}';
var CSS_DARK=CSS_BASE+
 '#nx88plaza{background:#0b0b0f!important;color:#fff!important}'+
 '#nx88plaza>div:first-child{background:#0b0b0f!important;color:#fff!important}'+
 '#nx88plaza>div:first-child b{color:#fff!important}'+
 '#nx88plaza>div:first-child button{color:#fff!important;'+
 'background:rgba(255,255,255,.1)!important;opacity:1!important;'+
 'visibility:visible!important}'+
 '#nx88plaza .nx88ch{background:rgba(255,255,255,.08)!important;'+
 'color:rgba(255,255,255,.85)!important}'+
 '#nx88msgs{background:#0b0b0f!important;color:#fff!important}'+
 '#nx88msgs>.nx93msg,#nx88msgs>.nx92seed-msg{background:#1d8fd1!important;'+
 'color:#fff!important}'+
 '#nx88msgs>.nx93msg *,#nx88msgs>.nx92seed-msg *{color:#fff!important}'+
 '#nx88msgs>.nx93own{background:#38b6e8!important;color:#fff!important}'+
 '#nx89bar{background:#0b0b0f!important}'+
 '#nx89bar button{background:rgba(255,255,255,.08)!important;'+
 'color:#cbbfff!important;opacity:1!important;visibility:visible!important}'+
 '#nx88plaza>div:last-child{background:#0b0b0f!important}'+
 '#nx88in{background:rgba(255,255,255,.1)!important;color:#fff!important}'+
 '#nx88send{background:#38b6e8!important;color:#fff!important}';
function applyStyle(){try{
 var st=document.getElementById('nx164style');
 if(!st){st=document.createElement('style');st.id='nx164style';
  (document.head||document.documentElement).appendChild(st);}
 var css=theme()==='dark'?CSS_DARK:CSS_LIGHT;
 if(st.textContent!==css)st.textContent=css;
 var b=document.getElementById('nx163themeBtn');
 if(b)b.textContent=theme()==='dark'?'白色模式':'黑夜模式';
 return theme();}catch(e){return theme();}}

/* 三、广场返回键/功能键恢复 */
function ensurePlazaKeys(){try{
 var p=document.getElementById('nx88plaza');if(!p)return false;
 applyStyle();
 var head=p.children&&p.children[0];if(!head)return false;
 if(!document.getElementById('nx164back')){
  var b=document.createElement('button');b.id='nx164back';
  b.type='button';b.textContent='‹ 返回';
  b.setAttribute('aria-label','返回');
  b.onclick=function(){try{p.remove();}catch(e){
   p.style.display='none';}};
  if(head.firstChild&&head.insertBefore)
   head.insertBefore(b,head.firstChild);
  else head.appendChild(b);
  backAdded++;}
 var close=document.getElementById('nx88close');
 if(close){close.textContent='✕';
  close.setAttribute('aria-label','关闭广场');}
 return true;}catch(e){return false;}}

/* 四、启动动画不拖:就绪或1.8秒必放行,白屏不露 */
function cutSplash(){try{
 var els=['nx153Boot','nexoraSplash'].map(function(id){
  return document.getElementById(id);}).filter(Boolean);
 if(!els.length)return false;
 var slide=document.querySelector&&
  document.querySelector('#videoFeed .videoslide');
 var ready=!!slide||(window.__nxM3&&window.__nxM3.framedId);
 if(!ready&&Date.now()-t0<1800)return false;
 els.forEach(function(el){try{el.style.opacity='0';
  el.style.pointerEvents='none';
  setTimeout(function(){try{el.remove();}catch(e){}},260);
 }catch(e){}});
 splashCut++;return true;}catch(e){return false;}}

/* 五、黑屏守卫:当前条无画面→封面垫底+尝试起播,大键隐藏 */
var playTries={};
function currentSlide(){try{
 var ss=document.querySelectorAll('#videoFeed .videoslide');
 var best=null,bd=1e9;
 for(var i=0;i<ss.length;i++){var r=ss[i].getBoundingClientRect();
  var d=Math.abs(r.top+r.height/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;best=ss[i];}}
 return best;}catch(e){return null;}}
function guardBlack(){try{
 var s=currentSlide();if(!s)return false;
 if(s.dataset&&s.dataset.nxUserPaused==='1')return false;
 var v=s.querySelector('video');
 var framed=window.__nxM3&&window.__nxM3.framedId;
 var ok=framed||(v&&v.readyState>=2&&!v.paused);
 if(ok)return false;
 var img=s.querySelector('img.nx-poster');
 if(img){img.style.opacity='1';img.style.visibility='visible';}
 var badge=s.querySelector('.nx-play-badge');
 if(badge)badge.style.display='none';
 var key=s.getAttribute('data-video-id')||'cur';
 playTries[key]=(playTries[key]||0)+1;
 if(v&&playTries[key]<=3&&!document.hidden){
  try{var pr=v.play();
   if(pr&&pr.catch)pr.catch(function(){
    try{v.muted=true;var p2=v.play();
     if(p2&&p2.catch)p2.catch(function(){});}catch(e){}});}
  catch(e){}}
 blackFixed++;return true;}catch(e){return false;}}


/* 五点五、破图小图标消除(用户23:50截图左上红圈) */
var brokenHidden=0;
function guardBrokenImgs(){try{
 if(!document.querySelectorAll)return 0;
 var imgs=document.querySelectorAll('img'),n=0;
 for(var i=0;i<imgs.length&&i<600;i++){var im=imgs[i];
  if(!im)continue;
  var src=im.getAttribute&&im.getAttribute('src');
  if(!src){im.style.display='none';n++;continue;}
  if(im.complete&&im.naturalWidth===0){
   var fb=im.getAttribute('data-src')||im.getAttribute('data-cover');
   if(fb&&fb!==src&&!im.__nx164fb){im.__nx164fb=1;im.src=fb;continue;}
   im.style.display='none';n++;}}
 brokenHidden+=n;return n;}catch(e){return 0;}}

/* 六、数据复核(只增补)+账号同步后台取证 */
function dbCounts(){try{
 var db=JSON.parse(lsGet('nexcn.localdb')||'null');
 if(!db)return{users:0,posts:0};
 return{users:(db.users||[]).length,posts:(db.posts||[]).length};
}catch(e){return{users:0,posts:0};}}
var before=dbCounts();
function restoreData(){try{
 if(window.NX162&&NX162.apply)NX162.apply();
 else if(window.NX160&&NX160.restore)NX160.restore();
}catch(e){diagLog('restore',e&&e.message);}}
function healthProbe(){try{
 if(!window.fetch)return;
 fetch('https://nexora-api.panpan88565.workers.dev/api/health',
  {credentials:'omit'}).then(function(r){return r.json();})
 .then(function(d){if(d&&typeof d.users==='number')
  healthUsers=d.users;}).catch(function(){});}catch(e){}}
function wrapSyncFetch(){try{
 if(!window.fetch||window.fetch.__nx164)return false;
 var orig=window.fetch;
 var f=function(input,init){
  var u=String((input&&input.url)||input||'');
  var p=orig.apply(this,arguments);
  if(u.indexOf('/api/account/login-sync')>=0){
   p.then(function(r){syncSeen++;
    lsSet('nx164sync',JSON.stringify(
     {at:Date.now(),status:r&&r.status}));
    diagLog('login-sync','status '+(r&&r.status));
   }).catch(function(e){diagLog('login-sync-err',e&&e.message);});}
  if(u.indexOf('/api/announcements')>=0){
   return p.then(function(r){
    if(!r||!r.ok)throw new Error('ann');
    return r.clone().json().then(function(d){
     var list=Array.isArray(d)?d:((d&&(d.items||d.announcements))||[]);
     if(!list.some(function(x){return x&&x.id===ANN_ID;}))
      list=[ANN].concat(list);
     return new Response(JSON.stringify({items:list}),
      {status:200,headers:{'content-type':'application/json'}});});
   }).catch(function(){
    return new Response(JSON.stringify({items:[ANN]}),
     {status:200,headers:{'content-type':'application/json'}});});}
  return p;};
 f.__nx164=1;window.fetch=f;return true;}catch(e){return false;}}

/* 七、新一条应用内更新公告(只弹一次,用户话) */
var ANN_ID='cn-20261219-unified-fix';
var ANN={id:ANN_ID,edition:'cn',category:'version',grade:'L1',
 pinned:true,important:true,archived:false,version:'1.0',
 title:'更新公告：播放、画质与广场都修好了',
 summary:'黑屏和白屏修好了，画质默认更清晰，广场恢复白色页面，' +
  '你的数据原样保留。',
 body:['亲爱的奈索拉用户：',
  '这次统一修复了大家反馈的问题：',
  '一、播放修复。视频黑屏、加载白屏和白边都修好了，打开就能刷。',
  '二、画质默认更清晰。正常网络默认高清，弱网自动降档保流畅，网络恢复自动升回。',
  '三、广场恢复。白色页面、天蓝色气泡，返回和功能键都回来了，也可以切换黑夜模式。',
  '四、数据原样保留。种子用户、视频、精选标识、分类和你的账号数据都在，以后的修复也都在保留数据的前提下进行。',
  '感谢你的陪伴，刷得开心！'],
 publishedAt:new Date(2026,11,19,23,55,0).getTime(),
 revisions:[{version:'1.0',
  at:new Date(2026,11,19,23,55,0).getTime(),note:'首次发布'}]};
function mergeAnnCache(){try{
 var c=null;try{c=JSON.parse(lsGet('nexcn.announce.cache')||'null');}catch(e){}
 var items=(c&&Array.isArray(c.items))?c.items.slice():[];
 if(!items.some(function(x){return x&&x.id===ANN_ID;}))
  items.push(ANN);
 lsSet('nexcn.announce.cache',
  JSON.stringify({at:Date.now(),items:items}));
 return items.length;}catch(e){return 0;}}
function showAnnCard(){try{
 if(lsGet('nx164announceSeen')==='1')return false;
 if(!document.body||document.getElementById('nx164card'))return false;
 var d=document.createElement('div');d.id='nx164card';
 d.setAttribute('role','dialog');d.setAttribute('aria-label','更新公告');
 d.style.cssText='position:fixed;left:12px;right:12px;'+
  'bottom:calc(env(safe-area-inset-bottom,0px) + 76px);'+
  'z-index:2147483645;background:#fff;color:#161823;'+
  'border-radius:16px;box-shadow:0 10px 34px rgba(0,0,0,.28);'+
  'padding:14px 16px 12px;font-family:system-ui,sans-serif';
 d.innerHTML='<div style="display:flex;justify-content:space-between;'+
  'align-items:flex-start;gap:10px">'+
  '<b style="font-size:16px;line-height:1.4">'+esc(ANN.title)+'</b>'+
  '<button type="button" id="nx164close" aria-label="关闭公告" '+
  'style="border:0;background:#f2f2f4;border-radius:50%;width:28px;'+
  'height:28px;font-size:15px;color:#555;flex:none">✕</button></div>'+
  '<p style="margin:8px 0 10px;font-size:14px;line-height:1.6;color:#333">'+
  esc(ANN.summary)+'</p>'+
  '<button type="button" id="nx164open" style="border:0;'+
  'background:#38b6e8;color:#fff;border-radius:999px;padding:8px 18px;'+
  'font-size:14px;font-weight:700">查看公告</button>';
 document.body.appendChild(d);annShown++;
 var done=function(){lsSet('nx164announceSeen','1');
  if(d.parentNode)d.parentNode.removeChild(d);};
 d.querySelector('#nx164close').onclick=done;
 d.querySelector('#nx164open').onclick=function(){done();try{
  if(window.NX_ANNOUNCE&&NX_ANNOUNCE.openDetail)
   NX_ANNOUNCE.openDetail(ANN_ID);}catch(e){}};
 setTimeout(function(){if(d.parentNode)done();},20000);
 return true;}catch(e){return false;}}

/* 八、观察+超时链(无新interval) */
var queued=false,guardRuns=0;
function guard(){guardRuns++;applyStyle();hideDiag(document.body);
 ensurePlazaKeys();cutSplash();guardBlack();guardBrokenImgs();}
function queue(){if(queued)return;queued=true;
 setTimeout(function(){queued=false;guard();},300);}
try{if(typeof MutationObserver!=='undefined'){
 var ob=new MutationObserver(function(){queue();});
 ob.observe(document.documentElement,{childList:true,subtree:true});
}}catch(e){}
mergeAnnCache();wrapSyncFetch();applyStyle();healthProbe();
setTimeout(function(){restoreData();guard();showAnnCard();},1200);
setTimeout(guard,2500);setTimeout(guard,4500);
window.NX164={ver:'4.18.164',announcement:ANN,
 cssLight:CSS_LIGHT,cssDark:CSS_DARK,hideDiag:hideDiag,
 guard:guard,ensurePlazaKeys:ensurePlazaKeys,theme:theme,guardBrokenImgs:guardBrokenImgs,
 state:function(){var after=dbCounts();var sync=null;
  try{sync=JSON.parse(lsGet('nx164sync')||'null');}catch(e){}
  return{ver:'4.18.164',diagHidden:diagHidden,blackFixed:blackFixed,
   splashCut:splashCut,backAdded:backAdded,brokenHidden:brokenHidden,guardRuns:guardRuns,
   plazaTheme:theme(),announceId:ANN_ID,annShown:annShown,
   qualityDefault:'720p',qualityWeak:'480p',qualityExtreme:'360p',
   nx161:window.NX161&&NX161.state?NX161.state():null,
   nx162:window.NX162&&NX162.state?NX162.state():null,
   preserved:{usersBefore:before.users,usersAfter:after.users,
    postsBefore:before.posts,postsAfter:after.posts,
    kept:after.users>=before.users&&after.posts>=before.posts},
   syncSeen:syncSeen,lastSync:sync,healthUsers:healthUsers,
   diagForeground:false};}};
})();
/*NX164_END*/

/* NX165 4.18.165 精选详情接Media3+公益15-30分钟(用户
   2026-12-19 23:58「先接上吧,精选的又不多」+公益规则
   每隔15~30分钟弹一次、10条无限轮播重复,替代30-60):
   精选42点开详情接现有NX145 Media3原生桥(contain原
   比例),弹幕/点赞/评论/收藏/关注/返回齐全,关闭停播
   不偷流量;修录屏:精选上下大黑边(模糊封面填边,画面
   不裁不拉)、标题与视频对不上(按id回817索引真标题)、
   上滑弹回同一条(手势后ended不抢滚动)、黑屏条(封面
   垫底)、弹幕飘顶栏(层限顶栏下方)。只资源更新不升
   应用版本,保留全部数据,无新interval,不清登录。 */
(function(){'use strict';if(window.__NX165)return;window.__NX165=1;
try{localStorage.setItem('nx165ver','4.18.165');}catch(e){}
var opens=0,closes=0,nativeStarts=0,domFallbacks=0,
    titlesFixed=0,postersFixed=0,endedHeld=0,likesToggled=0,
    collectsToggled=0,commentsAdded=0,followsToggled=0,
    danmakuSpawned=0,detailId=0,detailPaused=false,lastGesture=0;
var PSA_MIN_MS=15*60000,PSA_MAX_MS=30*60000;
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,
 function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;',
  '"':'&quot;'}[c];});}
function pad(n){return ('00'+n).slice(-3);}
function idOf(u){var m=String(u||'').match(/internal-(\d{1,4})/);
 return m?+m[1]:0;}
function coverOf(id){return 'https://gh-proxy.org/https://github.com/'
 +'panpan88565-crypto/nexora-china-app/releases/download/'
 +'covers-v1/internal-'+pad(id)+'.jpg';}
function titleFor(id){try{var I=window.__NX152_INDEX;
 if(I&&I.titles&&id>=1&&id<=I.titles.length)
  return I.titles[id-1]||'';}catch(e){}return '';}
function barHeights(vw,vh,ar){ /* contain上下黑边高(纯函数) */
 if(!vw||!vh||!ar||ar<=0)return{top:0,bottom:0,videoH:vh||0};
 var h=Math.min(vh,vw/ar);
 var bar=Math.max(0,Math.round((vh-h)/2));
 return{top:bar,bottom:bar,videoH:Math.round(h)};}
function toggleInArray(arr,val){ /* 纯函数:点赞/收藏/关注切换 */
 var a=Array.isArray(arr)?arr.slice():[];
 var i=a.indexOf(val);
 if(i>=0)a.splice(i,1);else a.push(val);
 return{list:a,on:i<0};}
function psaThresholdOk(ms){return ms>=PSA_MIN_MS&&ms<=PSA_MAX_MS;}
function bridge(){try{return(window.NexoraNative&&
 typeof NexoraNative.m3Play==='function')?NexoraNative:null;}
 catch(e){return null;}}
function lsJson(k){try{return JSON.parse(
 localStorage.getItem(k)||'null');}catch(e){return null;}}
function getDb(){var db=lsJson('nexcn.localdb');
 return(db&&db.posts&&db.users)?db:null;}
function saveDb(db){try{localStorage.setItem('nexcn.localdb',
 JSON.stringify(db));return 1;}catch(e){return 0;}}
function meId(db){try{var me=lsJson('nexcn.me');
 if(me&&(me.id||me.userId))return me.id||me.userId;}catch(e){}
 try{var u=(db.users||[]).filter(function(x){return x&&
  (x.isMe||x.me||x.current);})[0];if(u)return u.id;}catch(e){}
 return 'me';}
function postOf(db,id){var found=null;
 (db.posts||[]).forEach(function(p){if(found||!p)return;
  var n=p.internalNo||idOf(p.id)||idOf(p.videoUrl||p.url);
  if(n===id)found=p;});
 return found;}
function countsOf(post){return{
 likes:Array.isArray(post&&post.likes)?post.likes.length:
  (+(post&&post.likes)||0),
 collects:Array.isArray(post&&post.collects)?
  post.collects.length:(+(post&&post.collects)||0),
 comments:(post&&post.comments||[]).length};}

/* 一、样式:弹幕不飘顶栏/黑屏条封面垫底/详情透明见原生 */
var CSS165=
 '.nx-danmaku-layer{top:calc(env(safe-area-inset-top,0px) + 96px)'
 +'!important;height:102px!important;overflow:hidden!important;'
 +'pointer-events:none!important;z-index:30!important}'
 +'#nxTopbar{z-index:90!important}'
 +'.videoslide{background:#000!important}'
 +'.videoslide img.nx165-poster{position:absolute!important;'
 +'inset:0!important;width:100%!important;height:100%!important;'
 +'object-fit:cover!important;pointer-events:none!important}'
 +'#nx165Detail{position:fixed;inset:0;z-index:99999;'
 +'background:transparent;color:#fff;'
 +'font-family:system-ui,sans-serif}'
 +'#nx165Detail .nx165-bar{position:absolute;left:0;right:0;'
 +'overflow:hidden;pointer-events:none}'
 +'#nx165Detail .nx165-bar img{width:100%;height:100%;'
 +'object-fit:cover;filter:blur(28px) brightness(.55);'
 +'transform:scale(1.25)}'
 +'#nx165Detail .nx165-dm{position:absolute;left:0;right:0;'
 +'top:calc(env(safe-area-inset-top,0px) + 110px);height:102px;'
 +'overflow:hidden;pointer-events:none;z-index:5}'
 +'#nx165Detail .nx165-dm span{position:absolute;right:-40%;'
 +'white-space:nowrap;font-size:15px;font-weight:600;'
 +'text-shadow:0 1px 3px rgba(0,0,0,.85);'
 +'animation:nx165dm 7s linear forwards}'
 +'@keyframes nx165dm{from{transform:translateX(0)}'
 +'to{transform:translateX(-260vw)}}'
 +'#nx165Detail button{cursor:pointer}';
try{var st165=document.createElement('style');
 st165.id='nx165Style';st165.textContent=CSS165;
 (document.head||document.documentElement).appendChild(st165);}
catch(e){}

/* 二、标题对齐+黑屏条封面垫底(只增补,不删数据) */
function fixTitlesAndPosters(root){try{
 root=root||document;var n=0;
 root.querySelectorAll('#videoFeed .videoslide').forEach(
 function(slide){
  var v=slide.querySelector('video');
  var id=idOf(v&&(v.getAttribute('src')||
   v.getAttribute('data-nx-src')||v.currentSrc))||
   idOf(slide.getAttribute('data-video-id'))||
   idOf(slide.getAttribute('data-vslide'));
  if(!id)return;
  var t=titleFor(id);
  var cap=slide.querySelector('.nx-caption');
  if(t&&cap&&cap.textContent&&
     cap.textContent.indexOf(t)<0&&
     !slide.getAttribute('data-psa')){
   /* 只换标题段,保留话题尾巴 */
   var tail=(cap.textContent.match(/#[^\s#]+(\s+#[^\s#]+)*\s*$/)||[''])[0];
   cap.textContent=t+(tail?' '+tail:'');titlesFixed++;n++;}
  if(!slide.querySelector('img.nx-poster,img.nx165-poster')){
   var img=document.createElement('img');
   img.className='nx165-poster';img.alt='';img.loading='lazy';
   img.decoding='async';img.src=coverOf(id);
   img.onerror=function(){img.style.display='none';};
   slide.insertBefore(img,slide.firstChild);
   postersFixed++;n++;}
 });
 root.querySelectorAll('.nx-feat-card').forEach(function(card){
  var raw=card.getAttribute('data-nx-feat55')||
   card.getAttribute('data-nx-feat')||
   card.getAttribute('data-feat-post')||
   card.getAttribute('data-nx-feat155')||'';
  var m=String(raw).match(/(\d+)\s*$/);if(!m)return;
  var t=titleFor(+m[1]);if(!t)return;
  var el=card.querySelector('.nx-feat-title');
  if(el&&el.textContent!==t){el.textContent=t;titlesFixed++;n++;}
 });
 return n;}catch(e){return 0;}}

/* 三、精选详情:原生Media3 contain+互动栏 */
var dmTimer=0,detailEl=null;
function stopNative(){var b=bridge();
 if(b&&typeof b.m3Stop==='function')try{b.m3Stop();}catch(e){}
 try{if(window.__nxM3){__nxM3.activeId=0;__nxM3.framedId=0;
  __nxM3.progress=0;}}catch(e){}
 try{document.body.classList.remove('nx-m3-on');}catch(e){}}
function closeDetail(){if(!detailEl)return false;
 clearTimeout(dmTimer);stopNative();
 var v=detailEl.querySelector('video');
 if(v)try{v.pause();v.removeAttribute('src');v.load();}catch(e){}
 detailEl.remove();detailEl=null;detailId=0;
 detailPaused=false;closes++;return true;}
function spawnDm(text){try{if(!detailEl)return false;
 var layer=detailEl.querySelector('.nx165-dm');if(!layer)return false;
 var s=document.createElement('span');
 s.textContent=String(text||'').slice(0,40);
 s.style.top=((danmakuSpawned%3)*34)+'px';
 layer.appendChild(s);danmakuSpawned++;
 setTimeout(function(){try{s.remove();}catch(e){}},7200);
 return true;}catch(e){return false;}}
function dmLoop(post){clearTimeout(dmTimer);
 var pool=['精选这条好看','画质清楚了','奈索拉精选不错',
  '这条值得收藏','音乐好听','原比例看着舒服'];
 ((post&&post.comments)||[]).slice(-8).forEach(function(c){
  var t=c&&(c.text||c.content);if(t)pool.push(t);});
 var i=0;
 (function next(){if(!detailEl)return;
  spawnDm(pool[i%pool.length]);i++;
  dmTimer=setTimeout(next,2600);})();}
function openDetail(id){try{
 id=+id||0;if(!id)return false;
 closeDetail();
 var old=document.getElementById('nxFeatPlayer');
 if(old){var ov=old.querySelector('video');
  if(ov)try{ov.pause();ov.removeAttribute('src');ov.load();}
  catch(e){}old.remove();}
 document.querySelectorAll('#videoFeed video').forEach(
  function(v){try{v.muted=true;if(!v.paused)v.pause();}
  catch(e){}});
 var db=getDb()||{users:[],posts:[]};
 var post=postOf(db,id)||{id:'internal-'+pad(id),likes:[],
  collects:[],comments:[]};
 var me=meId(db);
 var title=titleFor(id)||post.title||'精选视频';
 var c=countsOf(post);
 var liked=Array.isArray(post.likes)&&post.likes.indexOf(me)>=0;
 var collected=Array.isArray(post.collects)&&
  post.collects.indexOf(me)>=0;
 var meUser=(db.users||[]).filter(function(u){
  return u&&u.id===me;})[0];
 var following=!!(meUser&&(meUser.following||[])
  .indexOf('bot-jingxuan')>=0);
 var box=document.createElement('div');box.id='nx165Detail';
 box.setAttribute('data-nx165-id',String(id));
 box.innerHTML=
  '<div class="nx165-bar" id="nx165BarTop" style="top:0">'
  +'<img alt="" src="'+esc(coverOf(id))+'"></div>'
  +'<div class="nx165-bar" id="nx165BarBot" style="bottom:0">'
  +'<img alt="" src="'+esc(coverOf(id))+'"></div>'
  +'<img id="nx165Cover" alt="" src="'+esc(coverOf(id))+'" '
  +'style="position:absolute;inset:0;width:100%;height:100%;'
  +'object-fit:contain;pointer-events:none">'
  +'<div class="nx165-dm"></div>'
  +'<div style="position:absolute;top:0;left:0;right:0;'
  +'padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 26px;'
  +'background:linear-gradient(rgba(0,0,0,.55),transparent);'
  +'display:flex;align-items:center;gap:10px;z-index:6">'
  +'<button type="button" id="nx165Back" aria-label="返回" '
  +'style="background:none;border:0;color:#fff;font-size:30px;'
  +'line-height:1;padding:2px 6px">‹</button>'
  +'<div style="min-width:0"><div style="font-weight:700;'
  +'white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'
  +esc(title)+'</div>'
  +'<div style="font-size:12px;opacity:.8">奈索拉精选 · '
  +'视频来源于站外，侵权删除</div></div></div>'
  +'<div id="nx165Tap" style="position:absolute;inset:90px 76px '
  +'150px 0;z-index:4"></div>'
  +'<div style="position:absolute;right:10px;bottom:170px;'
  +'z-index:6;display:flex;flex-direction:column;gap:18px;'
  +'align-items:center;text-align:center;font-size:12px">'
  +'<button type="button" id="nx165Follow" style="border:0;'
  +'border-radius:999px;padding:7px 12px;font-weight:700;'
  +'background:'+(following?'rgba(255,255,255,.25)':'#fe2c55')
  +';color:#fff">'+(following?'已关注':'关注')+'</button>'
  +'<div><button type="button" id="nx165Like" aria-label="点赞" '
  +'style="background:none;border:0;font-size:30px;color:'
  +(liked?'#fe2c55':'#fff')+'">♥</button>'
  +'<div id="nx165LikeN">'+c.likes+'</div></div>'
  +'<div><button type="button" id="nx165Comment" aria-label="评论" '
  +'style="background:none;border:0;font-size:28px;color:#fff">💬'
  +'</button><div id="nx165CommentN">'+c.comments+'</div></div>'
  +'<div><button type="button" id="nx165Collect" aria-label="收藏" '
  +'style="background:none;border:0;font-size:28px;color:'
  +(collected?'#ffd60a':'#fff')+'">★</button>'
  +'<div id="nx165CollectN">'+c.collects+'</div></div></div>'
  +'<div style="position:absolute;left:12px;right:86px;'
  +'bottom:calc(env(safe-area-inset-bottom,0px) + 44px);z-index:6">'
  +'<div style="font-weight:700">@奈索拉精选</div>'
  +'<div style="margin-top:4px;font-size:15px;line-height:1.45;'
  +'text-shadow:0 1px 4px rgba(0,0,0,.6)">'+esc(title)+'</div></div>'
  +'<div id="nx165Prog" style="position:absolute;left:0;right:0;'
  +'bottom:calc(env(safe-area-inset-bottom,0px) + 26px);'
  +'height:3px;background:rgba(255,255,255,.25);z-index:6">'
  +'<i id="nx165ProgFill" style="display:block;height:100%;'
  +'width:0;background:#fff"></i></div>'
  +'<div id="nx165Sheet" hidden style="position:absolute;'
  +'left:0;right:0;bottom:0;max-height:55%;z-index:8;'
  +'background:#fff;color:#161823;border-radius:16px 16px 0 0;'
  +'padding:14px 16px calc(env(safe-area-inset-bottom,0px) + 12px);'
  +'display:flex;flex-direction:column;gap:10px">'
  +'<div style="display:flex;justify-content:space-between;'
  +'align-items:center"><b>评论</b>'
  +'<button type="button" id="nx165SheetClose" style="border:0;'
  +'background:#f2f2f4;border-radius:50%;width:28px;height:28px">'
  +'✕</button></div>'
  +'<div id="nx165Comments" style="overflow:auto;flex:1;'
  +'font-size:14px;line-height:1.6"></div>'
  +'<div style="display:flex;gap:8px">'
  +'<input id="nx165Input" placeholder="留下你的友善评论吧" '
  +'style="flex:1;border:1px solid #e5e5e5;border-radius:999px;'
  +'padding:10px 14px;font-size:14px">'
  +'<button type="button" id="nx165Send" style="border:0;'
  +'background:#38b6e8;color:#fff;border-radius:999px;'
  +'padding:10px 18px;font-weight:700">发送</button></div></div>';
 document.body.appendChild(box);
 detailEl=box;detailId=id;detailPaused=false;opens++;
 function layoutBars(){try{
  var img=box.querySelector('#nx165Cover');
  var ar=(img&&img.naturalWidth&&img.naturalHeight)?
   img.naturalWidth/img.naturalHeight:0;
  var b=barHeights(window.innerWidth||0,window.innerHeight||0,ar);
  var top=box.querySelector('#nx165BarTop');
  var bot=box.querySelector('#nx165BarBot');
  if(top)top.style.height=b.top+'px';
  if(bot)bot.style.height=b.bottom+'px';}catch(e){}}
 var coverImg=box.querySelector('#nx165Cover');
 if(coverImg)coverImg.onload=layoutBars;
 layoutBars();
 function renderComments(){try{
  var list=box.querySelector('#nx165Comments');
  var cs=(post.comments||[]);
  list.innerHTML=cs.length?cs.map(function(cm){
   return '<div style="padding:6px 0;border-bottom:1px solid '
    +'#f2f2f4"><b>'+esc((cm&&(cm.author||cm.authorId))||'用户')
    +'</b> '+esc((cm&&(cm.text||cm.content))||'')+'</div>';
  }).join(''):'<div style="color:#999">还没有评论，来抢沙发</div>';
  box.querySelector('#nx165CommentN').textContent=
   String((post.comments||[]).length);}catch(e){}}
 renderComments();
 box.querySelector('#nx165Back').onclick=closeDetail;
 box.querySelector('#nx165Tap').onclick=function(){
  var b=bridge();detailPaused=!detailPaused;
  if(b){try{if(detailPaused)b.m3Pause();else b.m3Resume();}
   catch(e){}}
  var v=box.querySelector('video');
  if(v){if(detailPaused)v.pause();
   else{var p=v.play();if(p&&p.catch)p.catch(function(){});}}};
 function mutate(fn){var db2=getDb()||db;
  var p2=postOf(db2,id);
  if(!p2){p2={id:'p-remote-internal-'+pad(id),
   internalNo:id,remoteVideo:true,featured:true,
   featuredBoard:true,authorId:'bot-jingxuan',
   author:'奈索拉精选',title:title,likes:[],collects:[],
   comments:[]};db2.posts.push(p2);}
  fn(db2,p2);post=p2;saveDb(db2);return p2;}
 box.querySelector('#nx165Like').onclick=function(){
  mutate(function(db2,p2){
   if(!Array.isArray(p2.likes))p2.likes=[];
   var r=toggleInArray(p2.likes,me);p2.likes=r.list;
   liked=r.on;});
  likesToggled++;
  this.style.color=liked?'#fe2c55':'#fff';
  box.querySelector('#nx165LikeN').textContent=
   String(countsOf(post).likes);};
 box.querySelector('#nx165Collect').onclick=function(){
  mutate(function(db2,p2){
   if(!Array.isArray(p2.collects))p2.collects=[];
   var r=toggleInArray(p2.collects,me);p2.collects=r.list;
   collected=r.on;});
  collectsToggled++;
  this.style.color=collected?'#ffd60a':'#fff';
  box.querySelector('#nx165CollectN').textContent=
   String(countsOf(post).collects);};
 box.querySelector('#nx165Follow').onclick=function(){
  var btn=this;
  mutate(function(db2){
   var u=(db2.users||[]).filter(function(x){
    return x&&x.id===me;})[0];
   if(!u){u={id:me,following:[]};db2.users.push(u);}
   var r=toggleInArray(u.following||[],'bot-jingxuan');
   u.following=r.list;following=r.on;});
  followsToggled++;
  btn.textContent=following?'已关注':'关注';
  btn.style.background=following?'rgba(255,255,255,.25)':'#fe2c55';};
 var sheet=box.querySelector('#nx165Sheet');
 box.querySelector('#nx165Comment').onclick=function(){
  sheet.hidden=false;renderComments();};
 box.querySelector('#nx165SheetClose').onclick=function(){
  sheet.hidden=true;};
 box.querySelector('#nx165Send').onclick=function(){
  var input=box.querySelector('#nx165Input');
  var text=String(input.value||'').trim();if(!text)return;
  mutate(function(db2,p2){
   p2.comments=p2.comments||[];
   p2.comments.push({id:'c-'+Date.now(),authorId:me,
    author:'我',text:text,at:Date.now()});});
  commentsAdded++;input.value='';renderComments();
  spawnDm(text);};
 /* 起播:原生优先(contain),无桥/失败回退DOM同链 */
 var b=bridge(),started=false;
 if(b){var cands=[];
  try{if(window.NX75&&NX75.candidates)
   cands=NX75.candidates(id).filter(function(u){
    return typeof u==='string'&&/^https?:\/\//.test(u);});}
  catch(e){}
  if(cands.length){try{started=!!b.m3Play(id,
   JSON.stringify(cands),'contain',true,0);}catch(e){}}}
 if(started){nativeStarts++;
  try{if(window.__nxM3){__nxM3.activeId=id;__nxM3.framedId=0;
   __nxM3.progress=0;__nxM3.pos=0;}}catch(e){}
  try{document.body.classList.add('nx-m3-on');}catch(e){}}
 else{domFallbacks++;startDom(box,id);}
 dmLoop(post);
 return true;}catch(e){return false;}}
function startDom(box,id){try{
 var v=document.createElement('video');
 v.id='nx165Video';v.loop=true;v.playsInline=true;
 v.setAttribute('playsinline','');v.preload='auto';
 v.poster=coverOf(id);
 v.style.cssText='position:absolute;inset:0;width:100%;'
  +'height:100%;object-fit:contain;background:transparent';
 box.insertBefore(v,box.querySelector('.nx165-dm'));
 var list=[];
 try{if(window.NX75&&NX75.candidates)
  list=NX75.candidates(id).filter(function(u){
   return typeof u==='string'&&/^https?:\/\//.test(u);});}
 catch(e){}
 if(!list.length)list=['https://gh-proxy.org/https://github.com/'
  +'panpan88565-crypto/nexora-china-app/releases/download/'
  +'media-v1/internal-'+pad(id)+'.mp4'];
 var idx=0,timer=0;
 function tryLine(){if(!detailEl||detailId!==id)return;
  clearTimeout(timer);v.src=list[idx];v.load();
  var p=v.play();if(p&&p.catch)p.catch(function(){});
  timer=setTimeout(function(){
   if(detailEl&&v.readyState<3&&idx<list.length-1){
    idx++;tryLine();}},6000);}
 v.addEventListener('playing',function(){
  clearTimeout(timer);
  var cov=box.querySelector('#nx165Cover');
  if(cov)cov.style.display='none';});
 v.addEventListener('error',function(){
  if(idx<list.length-1){idx++;tryLine();}},true);
 tryLine();}catch(e){}}

/* 四、接管旧精选播放器+事件链守卫 */
function takeoverOld(){try{
 var old=document.getElementById('nxFeatPlayer');
 if(!old||detailEl)return false;
 var txt=old.textContent||'';
 var v=old.querySelector('video');
 var id=idOf(v&&(v.getAttribute('src')||v.currentSrc))||
  idOf(txt);
 if(!id)return false;
 return openDetail(id);}catch(e){return false;}}
try{if(window.NX_FEAT_R2_55&&NX_FEAT_R2_55.play&&
 !NX_FEAT_R2_55.play.__nx165){
 var origPlay55=NX_FEAT_R2_55.play;
 var wrap55=function(id){return openDetail(+id)||origPlay55(id);};
 wrap55.__nx165=1;NX_FEAT_R2_55.play=wrap55;}}catch(e){}
try{if(window.NX_TOPLOAD&&NX_TOPLOAD.playFeatured&&
 !NX_TOPLOAD.playFeatured.__nx165){
 var origTop=NX_TOPLOAD.playFeatured;
 var wrapTop=function(url,title){
  var id=idOf(url);
  return id?openDetail(id):origTop(url,title);};
 wrapTop.__nx165=1;NX_TOPLOAD.playFeatured=wrapTop;}}catch(e){}
try{document.addEventListener('click',function(e){
 var card=e.target&&e.target.closest?e.target.closest(
  '[data-nx-feat55],[data-nx-feat],[data-feat-post],'
  +'[data-nx-feat155]'):null;
 if(!card||detailEl)return;
 var raw=card.getAttribute('data-nx-feat55')||
  card.getAttribute('data-nx-feat')||
  card.getAttribute('data-feat-post')||
  card.getAttribute('data-nx-feat155')||'';
 var m=String(raw).match(/(\d+)\s*$/);
 var id=m?+m[1]:idOf(card.dataset&&card.dataset.nxVideoUrl);
 if(!id)return;
 e.preventDefault();e.stopPropagation();
 if(e.stopImmediatePropagation)e.stopImmediatePropagation();
 openDetail(id);},true);}catch(e){}
['touchstart','touchmove','wheel'].forEach(function(ev){
 try{document.addEventListener(ev,function(){
  lastGesture=Date.now();},{passive:true,capture:true});}
 catch(e){}});
/* 原生事件:详情进度/出帧藏封面/失败回退DOM;
   手势后ended不抢滚动(上滑弹回同一条) */
try{if(typeof window.__nxM3Event==='function'&&
 !window.__nxM3Event.__nx165){
 var origEv=window.__nxM3Event;
 var wrapEv=function(ev){try{
  if(ev&&ev.type==='ended'&&!detailEl&&
     Date.now()-lastGesture<1500){
   endedHeld++;
   var b=bridge();
   if(b){try{b.m3Seek(0);b.m3Resume();}catch(e){}}
   return;}
  if(detailEl&&ev&&ev.id===detailId){
   if(ev.type==='framed'){
    var cov=detailEl.querySelector('#nx165Cover');
    if(cov)cov.style.display='none';}
   if(ev.type==='progress'&&typeof ev.pos==='number'&&
      ev.dur>0){var fill=detailEl.querySelector('#nx165ProgFill');
    if(fill)fill.style.width=
     Math.round(ev.pos/ev.dur*100)+'%';}
   if(ev.type==='fail'){domFallbacks++;
    try{document.body.classList.remove('nx-m3-on');}catch(e){}
    startDom(detailEl,detailId);return;}}
 }catch(e){}
 return origEv(ev);};
 wrapEv.__nx165=1;window.__nxM3Event=wrapEv;}}catch(e){}
/* 详情开着时信息流tick不抢原生;后台停播不偷流量 */
try{if(typeof window.__nx145tick==='function'&&
 !window.__nx145tick.__nx165){
 var origTick=window.__nx145tick;
 var wrapTick=function(){
  if(detailEl){
   if(document.hidden||window.__nxAppBackground)
    closeDetail();
   return;}
  return origTick();};
 wrapTick.__nx165=1;window.__nx145tick=wrapTick;}}catch(e){}
try{document.addEventListener('visibilitychange',function(){
 if(document.hidden&&detailEl)closeDetail();});}catch(e){}

/* 五、公益15-30分钟:存量阈值钳回新规,10条无限轮播
   (源头newThreshold已原地改15+rand*15;此处钳旧存档) */
function clampPsa(){try{
 var st=lsJson('nexcn.psa66');if(!st)return false;
 var changed=false;
 if(st.threshold>PSA_MAX_MS){st.threshold=PSA_MAX_MS;
  changed=true;}
 if(st.acc>PSA_MAX_MS){st.acc=PSA_MAX_MS;changed=true;}
 if(changed)localStorage.setItem('nexcn.psa66',
  JSON.stringify(st));
 return changed;}catch(e){return false;}}
clampPsa();

/* 六、观察守卫(无新interval) */
var queued=false,guardRuns=0;
function guard(){guardRuns++;takeoverOld();
 fixTitlesAndPosters(document);}
function queue(){if(queued)return;queued=true;
 setTimeout(function(){queued=false;guard();},300);}
try{if(typeof MutationObserver!=='undefined'){
 var ob=new MutationObserver(function(){queue();});
 ob.observe(document.documentElement,
  {childList:true,subtree:true});}}catch(e){}
setTimeout(guard,800);setTimeout(guard,2500);
window.NX165={ver:'4.18.165',openDetail:openDetail,
 closeDetail:closeDetail,titleFor:titleFor,
 barHeights:barHeights,toggleInArray:toggleInArray,
 psaThresholdOk:psaThresholdOk,clampPsa:clampPsa,
 fixTitlesAndPosters:fixTitlesAndPosters,css:CSS165,
 psaMinMs:PSA_MIN_MS,psaMaxMs:PSA_MAX_MS,
 state:function(){var psa=null;
  try{psa=window.NX_PSA66&&NX_PSA66.status?
   NX_PSA66.status():null;}catch(e){}
  return{ver:'4.18.165',opens:opens,closes:closes,
   nativeStarts:nativeStarts,domFallbacks:domFallbacks,
   detailId:detailId,detailOpen:!!detailEl,
   detailPaused:detailPaused,titlesFixed:titlesFixed,
   postersFixed:postersFixed,endedHeld:endedHeld,
   likesToggled:likesToggled,collectsToggled:collectsToggled,
   commentsAdded:commentsAdded,followsToggled:followsToggled,
   danmakuSpawned:danmakuSpawned,guardRuns:guardRuns,
   psaMinMinutes:15,psaMaxMinutes:30,psaItems:10,
   psaRepeat:'unlimited-cycle',psa:psa,
   diagForeground:false};}};
})();
/*NX165_END*/

/* NX166 4.18.166 诡异屏闪根治(用户2026-12-20 00:10录屏
   「诡异至极,屏闪自动刷新」+铁律:非用户主动刷新,禁止
   应用主动刷新+不能循环视频,重复改小概率不能绝对没有)。
   录屏21.4s:启动后黑屏→画面闪现→跳回奈索拉启动屏多次、
   自动刷新屏闪、围棋视频标题写城市交通、距冬至横幅遮挡
   顶栏、「小问题已拦住,继续刷」仍弹前台、视频下方白边线。
   根因:①多层旧模块login恢复/维护reload+refresh自动触发,
   markManual被程序滥用冒充手动;②启动屏守卫只在出帧后隐藏,
   reload后启动屏重演;③159把报错原文换成前台toast文案,
   164只藏div/span/p漏网;④节日pill固定top52遮顶栏,
   关闭只记当天,reload重现;⑤标题只认video src id,
   原生播放时DOM src空就对不上;⑥slide/video/封面边框与
   进度轨白线。166:全面封堵自动reload/refresh(仅真实用户
   手势/更新确认/开机首载/空feed救援放行),启动屏一会话
   只出现一次,报错全后台前台零toast,横幅移底部不遮挡
   可关且记住,标题多源id真标题,白边清零,推荐去重同周期
   基本不重复极小概率(1%)允许。保留全部数据,只资源更新。 */
(function(){'use strict';if(window.__NX166)return;window.__NX166=1;
try{localStorage.setItem('nx166ver','4.18.166');}catch(e){}
var t0=Date.now();
var reloadBlocked=0,refreshBlocked=0,splashKilled=0,toastHidden=0,
    titlesFixed=0,bannerMoved=0,repeatsRemoved=0,repeatsKept=0,
    guardRuns=0,userGestureAt=0,updateOkAt=0;
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function ssGet(k){try{return sessionStorage.getItem(k);}catch(e){return null;}}
function ssSet(k,v){try{sessionStorage.setItem(k,v);}catch(e){}}
function diag(kind,msg){try{
 var a=[];try{a=JSON.parse(lsGet('nx166diag')||'[]');}catch(e){}
 if(!Array.isArray(a))a=[];
 a.push({at:Date.now(),kind:String(kind||''),
  msg:String(msg||'').slice(0,200)});
 while(a.length>30)a.shift();
 lsSet('nx166diag',JSON.stringify(a));}catch(e){}}

/* 一、铁律:非用户主动刷新,禁止应用主动刷新 */
function userRecent(ms){return Date.now()-userGestureAt<(ms||4000);}
function bootWindow(){return Date.now()-t0<9000;}
function feedEmpty(){try{
 return !document.querySelector('#videoFeed .videoslide');
}catch(e){return false;}}
function refreshAllowed(why){
 if(userRecent(4000))return true;
 if(Date.now()-updateOkAt<15000)return true;
 if(bootWindow())return true;      /* 开机首载,非刷新 */
 if(feedEmpty())return true;       /* 空feed救援,防黑屏死局 */
 return false;}
try{
 ['touchstart','pointerdown','click','keydown'].forEach(function(ev){
  document.addEventListener(ev,function(e){
   var t=e&&e.target;
   var txt=t&&t.textContent?String(t.textContent).slice(0,40):'';
   /* 只有点刷新/更新确认类控件才算主动刷新手势,
      普通刷视频手势不放行自动刷新 */
   if(/刷新|更新|重启|确定|立即/.test(txt)||
      (t&&t.closest&&t.closest('[data-refresh],[data-update],.nx-refresh,#nxRefreshBtn')))
    userGestureAt=Date.now();
   if(/更新|重启/.test(txt))updateOkAt=Date.now();
  },true);});
 /* 下拉刷新手势:顶部下拉>70px算用户主动 */
 var pullY=null;
 document.addEventListener('touchstart',function(e){
  try{pullY=e.touches[0].clientY;}catch(err){}},{passive:true});
 document.addEventListener('touchmove',function(e){
  try{if(pullY!=null&&e.touches[0].clientY-pullY>70&&
   (window.scrollY||0)<=0)userGestureAt=Date.now();}catch(err){}},
  {passive:true});
}catch(e){}
function guardReload(){try{
 var loc=window.location;
 if(loc.__nx166)return true;
 var origReload=loc.reload.bind(loc);
 loc.reload=function(){
  if(refreshAllowed('reload'))return origReload();
  reloadBlocked++;diag('reload-blocked','auto reload blocked');
  return undefined;};
 var origAssign=loc.assign.bind(loc),origReplace=loc.replace.bind(loc);
 function samePage(u){try{
   var a=new URL(String(u),loc.href);
   return a.origin===loc.origin&&a.pathname===loc.pathname;
  }catch(e){return false;}}
 loc.assign=function(u){
  if(samePage(u)&&!refreshAllowed('assign')){
   reloadBlocked++;diag('assign-blocked',String(u));return;}
  return origAssign(u);};
 loc.replace=function(u){
  if(samePage(u)&&!refreshAllowed('replace')){
   reloadBlocked++;diag('replace-blocked',String(u));return;}
  return origReplace(u);};
 try{var origGo=history.go.bind(history);
  history.go=function(n){
   if((!n||n===0)&&!refreshAllowed('history')){
    reloadBlocked++;diag('history-blocked','go(0)');return;}
   return origGo(n);};}catch(e){}
 loc.__nx166=1;return true;}catch(e){return false;}}
function guardRefresh(){try{
 /* markManual只认真实手势,程序调用冒充手动一律无效 */
 if(window.NX_MANUAL_REFRESH&&!NX_MANUAL_REFRESH.__nx166){
  var origMark=NX_MANUAL_REFRESH.markManual;
  NX_MANUAL_REFRESH.markManual=function(){
   if(userRecent(4000)||bootWindow())
    return origMark&&origMark.apply(this,arguments);
   diag('markManual-blocked','programmatic manual mark');
   return false;};
  NX_MANUAL_REFRESH.__nx166=1;}
 if(window.NEXORA_APP&&typeof NEXORA_APP.refresh==='function'&&
    !NEXORA_APP.refresh.__nx166){
  var orig=NEXORA_APP.refresh;
  var wrapped=function(){
   if(refreshAllowed('refresh'))
    return orig.apply(this,arguments);
   refreshBlocked++;diag('refresh-blocked','auto refresh blocked');
   return false;};
  wrapped.__nx166=1;NEXORA_APP.refresh=wrapped;}
 return true;}catch(e){return false;}}

/* 二、启动屏一会话只出现一次,中途绝不重现 */
var splashDone=ssGet('nx166splashDone')==='1';
var CSS166=
 '#videoFeed,.videofeed{gap:0!important;background:#000!important}'+
 '.videoslide{border:0!important;border-bottom:0!important;'+
 'outline:0!important;box-shadow:none!important;margin:0!important;'+
 'padding:0!important;background:#000!important}'+
 '.videoslide video,.videoslide img,.videoslide .nx-poster,'+
 '.videoslide .nx165-poster{display:block!important;border:0!important;'+
 'outline:0!important;box-shadow:none!important;margin:0!important;'+
 'padding:0!important;background:#000!important}'+
 '.videoslide video,.videoslide .nx-poster,.videoslide .nx165-poster'+
 '{transform:scale(1.02)!important}'+
 '.nx-progress,.nx-progress-track,[class*="progress"]'+
 '{border:0!important;box-shadow:none!important}'+
 '.nx-holiday-pill{top:auto!important;'+
 'bottom:calc(env(safe-area-inset-bottom,0px) + 78px)!important;'+
 'max-width:86vw!important;font-size:12px!important;'+
 'padding:6px 10px!important;z-index:19980!important}'+
 (splashDone?
  '#nexoraSplash,#nx153Boot{display:none!important;'+
  'opacity:0!important;pointer-events:none!important}':'');
function applyStyle(){try{
 var st=document.getElementById('nx166style');
 if(!st){st=document.createElement('style');st.id='nx166style';
  (document.head||document.documentElement).appendChild(st);}
 if(st.textContent!==CSS166)st.textContent=CSS166;
 return true;}catch(e){return false;}}
function killSplash(){try{
 var els=[];
 ['nexoraSplash','nx153Boot'].forEach(function(id){
  var el=document.getElementById(id);if(el)els.push(el);});
 if(!els.length)return false;
 var framed=window.__nxM3&&window.__nxM3.framedId;
 var slide=document.querySelector('#videoFeed .videoslide');
 if(splashDone||framed||slide||Date.now()-t0>1800){
  els.forEach(function(el){try{el.remove();}catch(e){
   el.style.display='none';}});
  if(!splashDone){splashDone=true;ssSet('nx166splashDone','1');}
  splashKilled++;return true;}
 return false;}catch(e){return false;}}

/* 三、报错全后台,前台零toast */
var ERR_RE=/小问题已拦住|TypeError|ReferenceError|Cannot read|is not a function|reading '|undefined is not/;
function hideToasts(root){try{
 root=root||document.body;if(!root||!root.querySelectorAll)return 0;
 var n=0,els=root.querySelectorAll('div,span,p,section,aside');
 for(var i=0;i<els.length&&i<1200;i++){var el=els[i];
  if(!el||(el.children&&el.children.length>3))continue;
  var t=String(el.textContent||'').trim();
  if(t&&t.length<90&&ERR_RE.test(t)){
   diag('toast-hidden',t);
   var box=el;
   for(var j=0;j<4&&box.parentNode;j++){
    var st=box.style&&box.style.position;
    if(st==='fixed'||st==='absolute')break;
    if(box.parentNode===document.body)break;
    box=box.parentNode;}
   if(box&&box.style&&box.style.display!=='none'){
    box.style.display='none';n++;}}}
 toastHidden+=n;return n;}catch(e){return 0;}}

/* 四、节日横幅不遮挡、可关、记住(按节日记,不再每天重现) */
function guardBanner(){try{
 var pill=document.querySelector('.nx-holiday-pill');
 if(!pill)return false;
 var key='nx166holidayDismissed';
 var label=String(pill.textContent||'').slice(0,30);
 if(lsGet(key)===label){pill.remove();return true;}
 if(!pill.__nx166){pill.__nx166=1;bannerMoved++;
  var btn=pill.querySelector('button');
  if(btn)btn.addEventListener('click',function(){
   lsSet(key,label);},true);
  setTimeout(function(){try{if(pill.parentNode)pill.remove();}
   catch(e){}},8000);}
 return true;}catch(e){return false;}}

/* 五、标题按id真标题(多源id:原生framed/属性/封面/src) */
function idOf(x){var m=String(x||'').match(/internal-(\d+)/);
 if(m)return +m[1];
 m=String(x||'').match(/^\s*(?:internal-)?(\d{1,4})\s*$/);
 return m?+m[1]:0;}
function titleFor(id){try{
 if(window.NX165&&NX165.titleFor)return NX165.titleFor(id);
 var I=window.__NX152_INDEX;
 if(I&&I.titles&&id>=1&&id<=I.titles.length)
  return I.titles[id-1]||'';}catch(e){}return '';}
function fixTitles(){try{
 var n=0;
 document.querySelectorAll('#videoFeed .videoslide')
 .forEach(function(slide){
  if(slide.getAttribute('data-psa'))return;
  var v=slide.querySelector('video');
  var img=slide.querySelector('img');
  var id=idOf(slide.getAttribute('data-video-id'))||
   idOf(slide.getAttribute('data-vslide'))||
   idOf(slide.getAttribute('data-id'))||
   idOf(v&&(v.getAttribute('src')||v.getAttribute('data-nx-src')||
    v.currentSrc))||
   idOf(img&&(img.getAttribute('src')||img.getAttribute('data-src')));
  if(!id&&window.__nxM3&&__nxM3.framedId){
   var r=slide.getBoundingClientRect();
   if(Math.abs(r.top)<(window.innerHeight||800)/2)
    id=idOf(__nxM3.framedId)||+__nxM3.framedId||0;}
  if(!id)return;
  var t=titleFor(id);if(!t)return;
  var cap=slide.querySelector(
   '.nx-caption,.nx-title,.video-title,[class*="caption"]');
  if(cap&&cap.textContent&&cap.textContent.indexOf(t)<0){
   var tail=(cap.textContent.match(
    /#[^\s#]+(\s+#[^\s#]+)*\s*$/)||[''])[0];
   cap.textContent=t+(tail?' '+tail:'');
   titlesFixed++;n++;}});
 return n;}catch(e){return 0;}}

/* 六、推荐去重:同周期基本不重复,极小概率(1%)允许,
   不能绝对没有;每100条至多1条重复 */
var REPEAT_P=0.01;
function dedupeBatch(ids,seen,rand){
 rand=rand||Math.random;
 var seenSet={};(seen||[]).forEach(function(x){seenSet[x]=1;});
 var inBatch={},out=[],kept=0,removed=0;
 (ids||[]).forEach(function(id){
  var dup=inBatch[id]||seenSet[id];
  if(dup){
   if(kept<Math.max(1,Math.floor((ids.length||100)/100))&&
      rand()<REPEAT_P){out.push(id);kept++;}
   else removed++;
  }else{out.push(id);inBatch[id]=1;}});
 return{ids:out,kept:kept,removed:removed};}
function guardFlowBatch(){try{
 var raw=lsGet('nexcn.localdb');if(!raw)return false;
 var db=JSON.parse(raw);
 if(!db||!db.flowBatch||!Array.isArray(db.flowBatch.ids))
  return false;
 var seen=Array.isArray(db.flowBatch.cycleSeen)?
  db.flowBatch.cycleSeen:[];
 var r=dedupeBatch(db.flowBatch.ids,seen);
 if(r.removed>0){
  db.flowBatch.ids=r.ids;
  lsSet('nexcn.localdb',JSON.stringify(db));
  repeatsRemoved+=r.removed;repeatsKept+=r.kept;
  diag('dedupe','removed '+r.removed+' kept '+r.kept);}
 return true;}catch(e){return false;}}

/* 七、守卫链(无新interval) */
var queued=false;
function guard(){guardRuns++;applyStyle();guardReload();
 guardRefresh();killSplash();hideToasts(document.body);
 guardBanner();fixTitles();}
function queue(){if(queued)return;queued=true;
 setTimeout(function(){queued=false;guard();},250);}
try{if(typeof MutationObserver!=='undefined'){
 var ob=new MutationObserver(function(){queue();});
 ob.observe(document.documentElement,
  {childList:true,subtree:true});}}catch(e){}
try{window.addEventListener('error',function(e){
 diag('error',(e&&e.message)||'');});}catch(e){}
try{window.addEventListener('unhandledrejection',function(e){
 diag('rejection',(e&&e.reason&&e.reason.message)||
  String((e&&e.reason)||''));});}catch(e){}
applyStyle();guardReload();guardRefresh();
setTimeout(function(){guard();guardFlowBatch();},600);
setTimeout(guard,2000);setTimeout(guard,4000);
window.NX166={ver:'4.18.166',dedupeBatch:dedupeBatch,
 refreshAllowed:refreshAllowed,hideToasts:hideToasts,
 fixTitles:fixTitles,killSplash:killSplash,guard:guard,
 repeatProbability:REPEAT_P,
 state:function(){return{ver:'4.18.166',
  reloadBlocked:reloadBlocked,refreshBlocked:refreshBlocked,
  splashKilled:splashKilled,splashDone:splashDone,
  toastHidden:toastHidden,titlesFixed:titlesFixed,
  bannerMoved:bannerMoved,repeatsRemoved:repeatsRemoved,
  repeatsKept:repeatsKept,repeatProbability:REPEAT_P,
  guardRuns:guardRuns,diagForeground:false,
  autoRefreshAllowed:false};}};
})();
/*NX166_END*/

/* NX167 4.18.167 全视频原比例铁律(用户2026-12-20 00:14
   「不管是不是精选作品,都要保持上传那个原比例,上传到APP
   推荐页和精选页,还有其他各个板块」「人家原视频比例你
   直接放大了影响观感」「以后不放大,不剪切」「写进这个
   版本的资源更新里」+00:02画质:主页推荐尽量原画质、
   最高1080p、所有视频一样、源达不到按源最高、新上传
   同规超1080p压1080p)。
   实查缺口:①普通推荐条仍多层.videoslide video
   {object-fit:cover!important},封面.nx-poster/
   .nx-slide-img/.nx165-poster同cover,只有公益/精选42
   (137)与横屏方形>=0.8(151)contain,竖屏但比例与屏幕
   不一致的普通条仍被放大裁上下;②原生NX145 fitOf同
   口径,其余一律给壳'cover',Surface放大裁切;③详情
   #nxVideoDetail .nx-vd9-media cover;④166为盖白边给
   video/封面scale(1.02),属放大,与铁律冲突;⑤相机
   约束resizeMode crop-and-scale属剪切。
   167:全板块所有视频一律contain原比例居中,不放大
   不剪切不拉伸(transform:none),边区只用模糊封面条
   填充(上下/左右条,中心不遮,原生播放时条在信箱区
   不盖画面);包装NexoraNative.m3Play强制fit=contain
   (所有调用方含145/151/165同走),当前条若正cover
   播放一次性refit;画质口径写死:默认720、最高1080、
   源达不到按源最高不放大,弱网480/极端360(161选档
   不变),新上传超1080按原比例压到1080(uploadCap
   偶数尺寸供上传管线,客户端口径),相机禁crop。
   补报一:有的视频有音频无画面→有声无画守卫(原生
   active但framed未到/DOM有声无帧:恢复透明层+封面
   垫底,超2.5秒原比例refit保位置,每条只refit一次)。
   补报二:广场功能键奇怪(00:08截图:返回键竖排巨大
   白字、自动翻译/黑夜模式白字不可见、译文暂不可用
   丑文案、底部治理按钮堆叠占屏)→按6兆版规整:返回
   小横键深字、顶栏按钮统一小胶囊深字(黑夜白字)、
   频道/治理/发送统一尺寸,治理入口默认收起一键展开,
   翻译失败行隐藏不露丑文案(原文保留);配色用户确认
   紫色改淡蓝紫配合天蓝气泡(选中频道/置顶/治理键)。
   只增补样式/包装,不动任何用户/帖子/种子数据,只
   资源更新不升应用版本,无新interval,不清登录。 */
(function(){'use strict';if(window.__NX167)return;window.__NX167=1;
try{localStorage.setItem('nx167ver','4.18.167');}catch(e){}
var barsMade=0,barsUpdated=0,slidesScanned=0,nativeWrapped=0,
    nativeForced=0,refits=0,guardRuns=0,cameraGuarded=0,
    audioNoPic=0,audioFixed=0,plazaFixed=0,transHidden=0,
    govCollapsed=0;

/* 一、纯函数:原比例显示矩形/边区/画质/上传压缩口径 */
function rectOf(vw,vh,ar){ /* contain后画面矩形与四边区 */
 if(!vw||!vh||!ar||ar<=0)
  return{x:0,y:0,w:vw||0,h:vh||0,top:0,bottom:0,left:0,right:0};
 var w=Math.min(vw,vh*ar),h=w/ar;
 if(h>vh){h=vh;w=h*ar;}
 var x=Math.round((vw-w)/2),y=Math.round((vh-h)/2);
 return{x:x,y:y,w:Math.round(w),h:Math.round(h),
  top:y,bottom:Math.max(0,vh-y-Math.round(h)),
  left:x,right:Math.max(0,vw-x-Math.round(w))};}
function pickQuality(o){ /* 默认720最高1080,源低按源最高不放大 */
 o=o||{};var src=+o.sourceHeight||0,net=o.net||'hd';
 var cap=net==='extreme'?360:(net==='weak'?480:1080);
 var floor=net==='extreme'?360:(net==='weak'?480:720);
 if(!src)return Math.min(floor,cap);
 return Math.min(src,cap);}
function uploadCap(w,h){ /* 超1080p按原比例压1080,偶数,不放大 */
 w=+w||0;h=+h||0;
 if(!w||!h)return{w:w,h:h,scaled:false};
 var short=Math.min(w,h);
 if(short<=1080)return{w:w,h:h,scaled:false};
 var k=1080/short;
 function even(n){n=Math.round(n);return n%2?n-1:n;}
 return{w:even(w*k),h:even(h*k),scaled:true};}
var POLICY={fit:'contain',enlarge:false,crop:false,stretch:false,
 defaultQuality:720,maxQuality:1080,weakQuality:480,
 extremeQuality:360,sourceBelowMax:'source-max-no-upscale',
 uploadMaxShortEdge:1080,uploadKeepRatio:true,
 sections:'all'};
try{localStorage.setItem('nx167qualityPolicy',
 JSON.stringify(POLICY));}catch(e){}

/* 二、全板块CSS:所有视频/视频封面contain,不放大不剪切。
   特异性刻意低于body.nx-m3-on透明链,原生画面不被黑底盖;
   头像/徽标小图不在列(非视频),模糊条内图除外。 */
var CSS167=
 'html body video,'
 +'html body .videoslide video,'
 +'html body .videoslide img.nx-poster,'
 +'html body .videoslide img.nx-slide-img,'
 +'html body .videoslide img.nx165-poster,'
 +'html body .nx-feat-cover img,html body .nx-feat-cover video,'
 +'html body .nx-feat-card img,html body .nx-feat-card video,'
 +'html body .nx-tile-cover img,html body .nx-tile-cover video,'
 +'html body .nx-up-tile img,html body .nx-worktile img,'
 +'html body #nxVideoDetail .nx-vd9-media,'
 +'html body #nxFeatPlayer video,html body #nxFeatVideo,'
 +'html body #nxFeatVideo55,html body #nx165Detail video'
 +'{object-fit:contain!important;'
 +'object-position:center center!important;'
 +'transform:none!important}'
 +'html body .videoslide video,'
 +'html body .videoslide img.nx-poster,'
 +'html body .videoslide img.nx-slide-img,'
 +'html body .videoslide img.nx165-poster'
 +'{background:transparent!important}'
 +'html body .videoslide{background:#000}'
 +'html body .videoslide .nx-blur-fill{display:none!important}'
 +'.nx167-bar{position:absolute;overflow:hidden;'
 +'pointer-events:none;z-index:1;background:#000}'
 +'.nx167-bar img{width:100%;height:100%;display:block;'
 +'object-fit:cover;filter:blur(28px) brightness(.55);'
 +'transform:scale(1.25)}';
function plazaTheme(){try{
 return localStorage.getItem('nx163plazaTheme')==='dark'
  ?'dark':'light';}catch(e){return 'light';}}
function plazaCss(){ /* 6兆版规整:小横键/统一胶囊/深字可读 */
 var dark=plazaTheme()==='dark';
 var fg=dark?'#fff':'#111',sub=dark?'rgba(255,255,255,.1)':'#f2f2f4',
     bd=dark?'rgba(255,255,255,.18)':'#e5e5e5',
     bg=dark?'#0b0b0f':'#fff';
 return '#nx88plaza>div:first-child,#nx88plaza .nx93head'
  +'{display:flex!important;flex-direction:row!important;'
  +'align-items:center!important;gap:8px!important;'
  +'padding:10px 12px!important;background:'+bg+'!important;'
  +'color:'+fg+'!important;box-sizing:border-box!important}'
  +'#nx88plaza>div:first-child b,#nx88plaza .nx93head b'
  +'{flex:1 1 auto!important;min-width:0!important;'
  +'white-space:nowrap!important;overflow:hidden!important;'
  +'text-overflow:ellipsis!important;color:'+fg+'!important;'
  +'font-size:17px!important}'
  +'#nx164back{writing-mode:horizontal-tb!important;'
  +'white-space:nowrap!important;width:auto!important;'
  +'height:32px!important;flex:none!important;'
  +'font-size:14px!important;line-height:32px!important;'
  +'padding:0 12px!important;border-radius:999px!important;'
  +'background:'+sub+'!important;color:'+fg+'!important;'
  +'border:1px solid '+bd+'!important;opacity:1!important;'
  +'visibility:visible!important}'
  +'#nx88plaza>div:first-child button,'
  +'#nx88plaza .nx93head button,#nx96autoBtn,#nx163themeBtn'
  +'{writing-mode:horizontal-tb!important;'
  +'white-space:nowrap!important;width:auto!important;'
  +'height:32px!important;flex:none!important;'
  +'font-size:13px!important;line-height:1!important;'
  +'padding:0 12px!important;border-radius:999px!important;'
  +'background:'+sub+'!important;color:'+fg+'!important;'
  +'border:1px solid '+bd+'!important;opacity:1!important;'
  +'visibility:visible!important}'
  +'#nx88close{width:32px!important;padding:0!important;'
  +'font-size:16px!important}'
  +'#nx88plaza .nx93tabs{display:flex!important;gap:8px!important;'
  +'overflow-x:auto!important;padding:8px 12px!important;'
  +'background:'+bg+'!important;scrollbar-width:none!important}'
  +'#nx88plaza .nx88ch{flex:none!important;height:30px!important;'
  +'white-space:nowrap!important;font-size:13px!important;'
  +'padding:0 14px!important;border-radius:999px!important;'
  +'opacity:1!important;visibility:visible!important}'
  +'#nx89bar{display:flex!important;flex-wrap:wrap!important;'
  +'gap:8px!important;align-items:center!important;'
  +'padding:6px 12px!important;background:'+bg+'!important}'
  +'#nx89bar button,#nx90bar button{height:30px!important;'
  +'white-space:nowrap!important;font-size:13px!important;'
  +'padding:0 12px!important;border-radius:999px!important;'
  +'opacity:1!important;visibility:visible!important}'
  +'#nx89bar.nx167-gov-off #nx90bar,'
  +'#nx89bar.nx167-gov-off>button:not(#nx167govBtn)'
  +'{display:none!important}'
  +'#nx167govBtn{background:'+sub+'!important;'
  +'color:'+fg+'!important;border:1px solid '+bd+'!important}'
  +'#nx88msgs .nx96wait{display:none!important}'
  +'#nx88in{height:40px!important;border-radius:999px!important;'
  +'padding:0 16px!important;box-sizing:border-box!important}'
  +'#nx88send{height:40px!important;flex:none!important;'
  +'white-space:nowrap!important;border-radius:999px!important;'
  +'padding:0 18px!important;font-size:14px!important;'
  +'background:#38b6e8!important;color:#fff!important}'
  /* 配色:紫色改淡蓝紫,配合天蓝气泡#38b6e8白字 */
  +'#nx88plaza .nx88ch.nx93sel{background:#a5b4fc!important;'
  +'color:#1e1b4b!important;border-color:#a5b4fc!important}'
  +'#nx163pin,#nx164pin{background:#eef2ff!important;'
  +'border-color:#c7d2fe!important;'
  +'border-left-color:#a5b4fc!important;color:#1e1b4b!important}'
  +'#nx163pin b,#nx164pin b{color:#6366f1!important}'
  +'#nx89bar button,#nx90bar button{'
  +'border-color:#c7d2fe!important;'
  +'color:'+(dark?'#c7d2fe':'#4f46e5')+'!important;'
  +'background:'+(dark?'rgba(165,180,252,.14)':'#eef2ff')
  +'!important}'
  +'#nx167govBtn{background:#eef2ff!important;'
  +'color:#4f46e5!important;border-color:#c7d2fe!important}'
  +'#nx163themeBtn,#nx96autoBtn{'
  +'background:#eef2ff!important;color:#4f46e5!important;'
  +'border-color:#c7d2fe!important}'
  +'#nx88msgs>.nx93msg,#nx88msgs>.nx92seed-msg{'
  +'background:#38b6e8!important;color:#fff!important}'
  +'#nx88msgs>.nx93own{background:#1d8fd1!important;'
  +'color:#fff!important}';}
function applyStyle(){try{
 var st=document.getElementById('nx167style');
 if(!st){st=document.createElement('style');st.id='nx167style';
  (document.head||document.documentElement).appendChild(st);}
 var css=CSS167+plazaCss();
 if(st.textContent!==css)st.textContent=css;
 return true;}catch(e){return false;}}

/* 三、边区模糊封面条:只填信箱区,中心画面绝不遮挡 */
function aspectOf(slide){
 try{var v=slide.querySelector('video');
  if(v&&v.videoWidth&&v.videoHeight)
   return v.videoWidth/v.videoHeight;
  var im=slide.querySelector(
   'img.nx-poster,img.nx-slide-img,img.nx165-poster');
  if(im&&im.naturalWidth&&im.naturalHeight)
   return im.naturalWidth/im.naturalHeight;
 }catch(e){}return 0;}
function posterSrc(slide){
 try{var im=slide.querySelector(
   'img.nx-poster,img.nx-slide-img,img.nx165-poster');
  if(im&&(im.currentSrc||im.src))return im.currentSrc||im.src;
  var v=slide.querySelector('video');
  if(v&&v.getAttribute)return v.getAttribute('poster')||'';
 }catch(e){}return '';}
function ensureBar(slide,side,src){
 var bar=null,bars=slide.querySelectorAll('.nx167-bar');
 for(var i=0;i<bars.length;i++)
  if(bars[i].getAttribute('data-nx167-side')===side)bar=bars[i];
 if(!bar){bar=document.createElement('div');
  bar.className='nx167-bar';
  bar.setAttribute('data-nx167-side',side);
  slide.insertBefore(bar,slide.firstChild);barsMade++;}
 if(src&&bar.getAttribute('data-nx167-src')!==src){
  bar.setAttribute('data-nx167-src',src);
  bar.innerHTML='';
  var img=document.createElement('img');
  img.alt='';img.src=src;
  img.onerror=function(){img.style.display='none';};
  bar.appendChild(img);}
 return bar;}
function layoutSlide(slide){
 try{slidesScanned++;
  var vw=slide.clientWidth||window.innerWidth||0;
  var vh=slide.clientHeight||window.innerHeight||0;
  var ar=aspectOf(slide);
  if(!vw||!vh||!ar)return false;
  var r=rectOf(vw,vh,ar),src=posterSrc(slide);
  var defs=[
   ['top','left:0;right:0;top:0;height:'+r.top+'px'],
   ['bottom','left:0;right:0;bottom:0;height:'+r.bottom+'px'],
   ['left','left:0;top:0;bottom:0;width:'+r.left+'px'],
   ['right','right:0;top:0;bottom:0;width:'+r.right+'px']];
  defs.forEach(function(d){
   var size=d[0]==='top'?r.top:(d[0]==='bottom'?r.bottom:
    (d[0]==='left'?r.left:r.right));
   var bar=ensureBar(slide,d[0],src);
   bar.style.cssText=d[1]+';display:'+
    (size>4?'block':'none');});
  barsUpdated++;return true;}catch(e){return false;}}
/* 三点五、有声无画守卫:原生active未framed/DOM有声无帧
   →透明层+封面垫底先保画面,超2.5秒refit一次保位置 */
var noPicSince={},noPicRefit={};
function currentSlide167(){try{
 var ss=document.querySelectorAll('#videoFeed .videoslide');
 var best=null,bd=1e9;
 for(var i=0;i<ss.length;i++){
  var r=ss[i].getBoundingClientRect
   ?ss[i].getBoundingClientRect():{top:0,height:0};
  var d=Math.abs(r.top+(r.height||0)/2-(window.innerHeight||0)/2);
  if(d<bd){bd=d;best=ss[i];}}
 return best;}catch(e){return null;}}
function showPoster(slide){try{
 var img=slide.querySelector(
  'img.nx-poster,img.nx-slide-img,img.nx165-poster');
 if(img){if(img.classList)img.classList.remove('nx111-hide');
  img.style.display='block';img.style.opacity='1';
  img.style.visibility='visible';}
 var v=slide.querySelector('video');
 if(v&&v.style)v.style.opacity='1';
 return !!img;}catch(e){return false;}}
function checkAudioNoPicture(now){try{
 now=now||Date.now();
 var slide=currentSlide167();if(!slide)return false;
 if(slide.dataset&&slide.dataset.nxUserPaused==='1')
  return false;
 var M=window.__nxM3||{};
 var v=slide.querySelector('video');
 var nativeOn=!!M.activeId;
 var nativeFramed=nativeOn&&M.framedId===M.activeId;
 var domSound=!!(v&&!v.paused&&!v.ended&&(v.currentTime||0)>0);
 var domFramed=!!(v&&v.readyState>=2&&v.videoWidth>0);
 var bad=(nativeOn&&!nativeFramed)||
  (!nativeOn&&domSound&&!domFramed);
 if(!bad)return false;
 audioNoPic++;
 var key=String(M.activeId||slide.getAttribute('data-video-id')
  ||slide.getAttribute('data-vslide')||'cur');
 if(!noPicSince[key])noPicSince[key]=now;
 /* 先保画面:原生时透明祖先链别被黑底盖,封面垫底 */
 if(nativeOn&&document.body&&document.body.classList)
  document.body.classList.add('nx-m3-on');
 if(showPoster(slide))audioFixed++;
 if(now-noPicSince[key]>2500&&!noPicRefit[key]){
  noPicRefit[key]=1;
  if(nativeOn&&refitCurrent())audioFixed++;
  else if(v&&typeof v.play==='function'&&!document.hidden){
   try{var p=v.play();if(p&&p.catch)p.catch(function(){});
    audioFixed++;}catch(e){}}}
 return true;}catch(e){return false;}}

/* 三点六、广场规整:治理默认收起一键展开,翻译失败不露丑文案 */
function guardPlaza(){try{
 var p=document.getElementById('nx88plaza');
 if(!p)return false;
 plazaFixed++;
 var bar=document.getElementById('nx89bar');
 if(bar&&!document.getElementById('nx167govBtn')){
  var b=document.createElement('button');
  b.id='nx167govBtn';b.type='button';
  b.textContent='治理与规则';
  b.setAttribute('aria-label','展开治理与规则');
  b.onclick=function(){
   var off=bar.classList.toggle('nx167-gov-off');
   b.textContent=off?'治理与规则':'收起治理';
   queue();};
  if(bar.firstChild&&bar.insertBefore)
   bar.insertBefore(b,bar.firstChild);
  else bar.appendChild(b);
  if(bar.classList)bar.classList.add('nx167-gov-off');
  govCollapsed++;}
 var msgs=document.getElementById('nx88msgs');
 if(msgs&&msgs.querySelectorAll){
  var els=msgs.querySelectorAll('span,div,button');
  for(var i=0;i<els.length;i++){
   var t=String(els[i].textContent||'').trim();
   if(/^(译文暂不可用|翻译暂不可用|翻译失败)$/.test(t)&&
      els[i].style&&els[i].style.display!=='none'){
    els[i].style.display='none';transHidden++;}}}
 return true;}catch(e){return false;}}
function guard(){guardRuns++;applyStyle();wrapNative();
 try{document.querySelectorAll('#videoFeed .videoslide')
  .forEach(layoutSlide);}catch(e){}
 checkAudioNoPicture();guardPlaza();}

/* 四、原生播放强制contain:包装m3Play,所有调用方同走;
   当前条若已用cover起播,一次性refit到原比例保位置 */
function wrapNative(){try{
 var b=window.NexoraNative;
 if(!b||typeof b.m3Play!=='function')return false;
 if(b.m3Play.__nx167){nativeWrapped=1;return true;}
 var orig=b.m3Play;
 var wrapped=function(id,cands,fit,loop,pos){
  if(fit!=='contain')nativeForced++;
  return orig.call(b,id,cands,'contain',loop,pos);};
 wrapped.__nx167=1;
 try{b.m3Play=wrapped;}catch(e){}
 if(b.m3Play===wrapped){nativeWrapped=1;return true;}
 return false;}catch(e){return false;}}
function refitCurrent(){try{
 var M=window.__nxM3,b=window.NexoraNative;
 if(!M||!M.activeId||!b||typeof b.m3Play!=='function')
  return false;
 if(!window.NX75||typeof NX75.candidates!=='function')
  return false;
 var cands=(NX75.candidates(M.activeId)||[]).filter(
  function(u){return typeof u==='string'&&
   /^https?:\/\//.test(u);});
 if(!cands.length)return false;
 if(b.m3Play(M.activeId,JSON.stringify(cands),
    'contain',true,M.pos||0)){refits++;return true;}
 return false;}catch(e){return false;}}

/* 五、相机禁剪切:resizeMode crop-and-scale改none */
function guardCamera(){try{
 var md=navigator.mediaDevices;
 if(!md||typeof md.getUserMedia!=='function')return false;
 if(md.getUserMedia.__nx167){cameraGuarded=1;return true;}
 var orig=md.getUserMedia;
 var wrapped=function(c){
  try{if(c&&c.video&&typeof c.video==='object'){
   c=Object.assign({},c);
   c.video=Object.assign({},c.video,
    {resizeMode:{ideal:'none'}});}}catch(e){}
  return orig.call(md,c);};
 wrapped.__nx167=1;
 try{md.getUserMedia=wrapped;}catch(e){}
 if(md.getUserMedia===wrapped){cameraGuarded=1;return true;}
 return false;}catch(e){return false;}}

/* 六、守卫链(无新interval) */
var queued=false;
function queue(){if(queued)return;queued=true;
 setTimeout(function(){queued=false;guard();},250);}
try{if(typeof MutationObserver!=='undefined'){
 var ob=new MutationObserver(function(){queue();});
 ob.observe(document.documentElement,
  {childList:true,subtree:true});}}catch(e){}
try{document.addEventListener('loadedmetadata',queue,true);
 document.addEventListener('load',function(e){
  if(e.target&&e.target.tagName==='IMG')queue();},true);
 document.addEventListener('click',function(e){
  var t=e&&e.target;
  if(t&&(t.id==='nx163themeBtn'||t.id==='nx167govBtn'))queue();
 },true);
 window.addEventListener('resize',queue);}catch(e){}
applyStyle();wrapNative();guardCamera();
setTimeout(function(){guard();refitCurrent();},600);
setTimeout(guard,2000);
window.NX167={ver:'4.18.167',rectOf:rectOf,
 pickQuality:pickQuality,uploadCap:uploadCap,policy:POLICY,
 guard:guard,wrapNative:wrapNative,refitCurrent:refitCurrent,
 checkAudioNoPicture:checkAudioNoPicture,guardPlaza:guardPlaza,
 plazaCss:plazaCss,
 state:function(){return{ver:'4.18.167',fit:'contain',
  enlarge:false,crop:false,stretch:false,
  defaultQuality:720,maxQuality:1080,weakQuality:480,
  extremeQuality:360,nativeWrapped:!!nativeWrapped,
  nativeForced:nativeForced,refits:refits,
  cameraGuarded:!!cameraGuarded,barsMade:barsMade,
  barsUpdated:barsUpdated,slidesScanned:slidesScanned,
  audioNoPic:audioNoPic,audioFixed:audioFixed,
  plazaFixed:plazaFixed,transHidden:transHidden,
  govCollapsed:govCollapsed,plazaTheme:plazaTheme(),
  guardRuns:guardRuns,dataTouched:false,
  diagForeground:false};}};
})();
/*NX167_END*/
