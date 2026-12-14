// v4.17.14 顶栏只在首页/评论打开停弹幕/大创作者非官方头像
(function(){"use strict";
/* ---- 1 顶栏串页:以实际可见页面为准同步 nx-feed,
   不只依赖底栏点击(菜单/搜索/私信等入口跳转也覆盖) ---- */
var PAGES=["feed","chat","groups","explore","me"];
function currentPage(){
 for(var i=0;i<PAGES.length;i++){
  var p=document.getElementById("page-"+PAGES[i]);
  if(p&&!p.hidden)return PAGES[i];}
 var act=document.querySelector("#tabs [data-tab].active");
 return act?act.dataset.tab:(document.body.dataset.page||"feed");
}
/* 登录/注册/找回/帮助在authGate内,地区/协议是另外两道门:
   任一门打开即nx-gated,顶栏/底栏立刻隐藏(CSS),不等500ms轮询;
   关门回首页时nx-gated移除,顶栏按首页状态自动恢复。 */
var GATES=["authGate","regionGate","agreeModal"];
function isGated(){
 for(var i=0;i<GATES.length;i++){
  var g=document.getElementById(GATES[i]);
  if(g&&!g.hidden)return true;}
 return false;
}
function syncTopbar(){
 var page=currentPage();
 var isFeed=page==="feed";
 var gated=isGated();
 if(document.body.classList.contains("nx-gated")!==gated)
  document.body.classList.toggle("nx-gated",gated);
 if(document.body.classList.contains("nx-feed")!==isFeed)
  document.body.classList.toggle("nx-feed",isFeed);
 if(document.body.dataset.page!==page)document.body.dataset.page=page;
 if(!isFeed||gated)document.body.classList.remove("nx-immersive");
 var bar=document.getElementById("nxTopbar");
 if(bar)bar.setAttribute("aria-hidden",(!isFeed||gated)?"true":"false");
 return page;
}
syncTopbar();
document.addEventListener("click",function(e){
 /* 底栏切换/登录入口/关闭登录等任何点击后都即时核对,不等轮询 */
 setTimeout(syncTopbar,0);setTimeout(syncTopbar,80);
},true);
try{
 var pageObs=new MutationObserver(function(){syncTopbar();});
 PAGES.concat(GATES).forEach(function(k){
  var p=document.getElementById(k.indexOf("page-")===0?k:(PAGES.indexOf(k)>=0?"page-"+k:k));
  if(p)pageObs.observe(p,{attributes:true,attributeFilter:["hidden"]});});
}catch(e){}
/* 兜底低频核对(页面被其他脚本直接切换时) */
setInterval(syncTopbar,1200);

/* ---- 2 评论区:打开时停弹幕合成,关闭恢复 ---- */
function syncComments(){
 var w=document.getElementById("nx46Comments");
 var open=!!(w&&w.classList.contains("show")&&!w.hidden);
 document.body.classList.toggle("nx-comments-open",open);
}
try{
 new MutationObserver(syncComments).observe(document.body,
  {childList:true,subtree:false});
 document.addEventListener("click",function(){setTimeout(syncComments,60);},true);
 setInterval(syncComments,1500);
}catch(e){}

/* ---- 莉莉的山海日记/山海旅行号/远山来信是大创作者,不是官方号:
   不用LOGO头像,换回真人感种子头像(存量库一并修正) ---- */
var CREATOR_AVATARS={
 "bot-lily":"assets/pack/avatar/av-101.webp",
 "bot-shanhai":"assets/pack/avatar/av-202.webp",
 "bot-yuanshan":"assets/pack/avatar/av-303.webp"};
function patchCreatorAvatars(){
 try{var raw=localStorage.getItem("nexcn.localdb");if(!raw)return;
  var db=JSON.parse(raw),changed=false;
  (db.users||[]).forEach(function(u){
   if(CREATOR_AVATARS[u.id]&&u.avatar!==CREATOR_AVATARS[u.id]){
    u.avatar=CREATOR_AVATARS[u.id];changed=true;}});
  (db.posts||[]).forEach(function(p){
   if(CREATOR_AVATARS[p.authorId]&&p.authorAvatar!==CREATOR_AVATARS[p.authorId]){
    p.authorAvatar=CREATOR_AVATARS[p.authorId];changed=true;}});
  if(changed)localStorage.setItem("nexcn.localdb",JSON.stringify(db));
 }catch(e){}
}
patchCreatorAvatars();

window.NX41714={syncTopbar:syncTopbar,currentPage:currentPage,isGated:isGated,
 syncComments:syncComments,CREATOR_AVATARS:CREATOR_AVATARS};
})();

/* ---- 补:账号信息保存(双备份) localStorage + IndexedDB,
   更新覆盖装/清缓存后自动恢复,定期+切后台+关闭前落盘 ---- */
(function(){
 var KEYS=[];try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);
  if(k&&k.indexOf("nexcn.")===0)KEYS.push(k);}}catch(e){}
 function snapshot(){var o={};try{for(var i=0;i<localStorage.length;i++){
   var k=localStorage.key(i);if(k&&k.indexOf("nexcn.")===0)o[k]=localStorage.getItem(k);}}catch(e){}
  return o;}
 function idb(cb){try{var r=indexedDB.open("nexora-account-backup",1);
  r.onupgradeneeded=function(){r.result.createObjectStore("kv");};
  r.onsuccess=function(){cb(r.result);};r.onerror=function(){};}catch(e){}}
 function backup(){var o=snapshot();if(!o["nexcn.me"]&&!o["nexcn.localdb"])return;
  idb(function(db){try{var tx=db.transaction("kv","readwrite");
   tx.objectStore("kv").put(o,"account");}catch(e){}});}
 function restore(){idb(function(db){try{
   var req=db.transaction("kv").objectStore("kv").get("account");
   req.onsuccess=function(){var o=req.result;if(!o)return;var changed=false;
    Object.keys(o).forEach(function(k){
     if(!localStorage.getItem(k)&&o[k]){localStorage.setItem(k,o[k]);changed=true;}});
    if(changed&&!sessionStorage.getItem("nx-restored")){
     sessionStorage.setItem("nx-restored","1");location.reload();}};
  }catch(e){}});}
 restore();backup();
 setInterval(backup,15000);
 document.addEventListener("visibilitychange",function(){
  if(document.visibilityState==="hidden")backup();});
 window.addEventListener("beforeunload",backup);
 window.addEventListener("pagehide",backup);
 window.NXAccountBackup={backup:backup,restore:restore};
})();

/* ---- 补:作品封面真实帧 可见才加载,强制取帧,失败重试,
   不再大片灰底播放图标 ---- */
(function(){
 function prime(v){
  if(v.dataset.nxCoverDone)return;v.dataset.nxCoverDone="1";
  v.muted=true;v.playsInline=true;v.removeAttribute("controls");
  v.preload="auto";
  function seek(){try{if(v.duration&&isFinite(v.duration))
    v.currentTime=Math.min(0.6,v.duration/4);}catch(e){}}
  v.addEventListener("loadedmetadata",seek);
  v.addEventListener("loadeddata",function(){seek();
   v.classList.add("nx-cover-ready");});
  v.addEventListener("seeked",function(){try{v.pause();}catch(e){}
   v.classList.add("nx-cover-ready");});
  var tries=0;
  v.addEventListener("error",function(){if(++tries<=2)
   setTimeout(function(){try{v.load();}catch(e){}},1200*tries);});
  try{v.load();}catch(e){}
 }
 var io=null;
 try{io=new IntersectionObserver(function(es){es.forEach(function(en){
   if(en.isIntersecting){prime(en.target);io.unobserve(en.target);}});
  },{rootMargin:"300px"});}catch(e){}
 var scanAt=0;
 function scan(){var now=Date.now();if(now-scanAt<800)return;scanAt=now;
  document.querySelectorAll(
   ".nx-tile-cover video,.nx-up-tile video,.nx-worktile video,.nx-water-cover video"
  ).forEach(function(v){if(io)io.observe(v);else prime(v);});}
 scan();setInterval(scan,2000);
 try{new MutationObserver(function(){scan();}).observe(document.body,
  {childList:true,subtree:true});}catch(e){}
 window.NXCoverPrime=prime;
})();

/* ---- 再补:弹幕开启必显示(根源:nxActive从没被设置,tick永远跳过)
   可见slide标活跃+立即飘3条丰富多样(喜欢/不喜欢/玩梗/催更),后续tick接力 ---- */
(function(){
 var PHRASES=["来了来了","前方高能","哈哈哈哈哈","不太喜欢这种","看不懂但大受震撼",
  "绷不住了","DNA动了","就这？","有点东西","催更催更","破防了","好家伙",
  "这波啊这波是","一般般吧","支持一下","前排围观","爷青回","真实住了",
  "收藏了先吃灰","刷到就是缘分","笑死","泪目","这很难评","路过打卡"];
 function danmakuOn(){try{var s=JSON.parse(localStorage.getItem("nexcn.danmaku")||"{}");
   return s.on!==false;}catch(e){return true;}}
 function burst(slide){
  if(!danmakuOn()||!window.NX_VIDEO_MENU||!NX_VIDEO_MENU.spawnDanmaku)return;
  if(slide.dataset.nxDmBurst===slide.dataset.vslide)return;
  slide.dataset.nxDmBurst=slide.dataset.vslide||"1";
  for(var i=0;i<3;i++)(function(n){
   setTimeout(function(){
    if(slide.dataset.nxActive==="1")
     NX_VIDEO_MENU.spawnDanmaku(slide,
      PHRASES[Math.floor(Math.random()*PHRASES.length)]);
   },400+n*900);})(i);
 }
 var io=null;
 try{io=new IntersectionObserver(function(es){es.forEach(function(en){
   en.target.dataset.nxActive=en.isIntersecting?"1":"0";
   if(en.isIntersecting)burst(en.target);});},{threshold:0.6});}catch(e){}
 function scan(){document.querySelectorAll(".videoslide").forEach(function(s){
   if(io&&!s.dataset.nxDmObserved){s.dataset.nxDmObserved="1";io.observe(s);}
   var r=s.getBoundingClientRect();
   if(r.top>-innerHeight*0.4&&r.top<innerHeight*0.4){
    s.dataset.nxActive="1";burst(s);}});}
 scan();setInterval(scan,1600);
 window.NXDanmakuFix={scan:scan,burst:burst,phrases:PHRASES};
})();

/* ---- 再补:离线图册作品全删(存量库) 种子图文/离线图片作品清掉并墓碑防复活,
   真实用户上传(非pack路径)不动,官方公告卡不动 ---- */
(function(){
 function isOfflineWork(p){
  if(!p||p.videoUrl||p.officialWork)return false;
  var imgs=(p.images||[]).concat(p.cover?[p.cover]:[]).join(" ");
  var packImg=/assets\/pack\/(img|seed)\//.test(imgs);
  if(!packImg)return false;
  return p.seedWork||p.seed||/^p-seed-u/.test(p.id||"")||
   /^p-xhs-/.test(p.id||"")||/^seed-/.test(p.authorId||"")||
   /^bot-/.test(p.authorId||"");
 }
 function purge(){
  try{var raw=localStorage.getItem("nexcn.localdb");if(!raw)return 0;
   var db=JSON.parse(raw);if(!db.posts)return 0;
   var before=db.posts.length;
   db.deletedPostIds=db.deletedPostIds||[];
   db.posts=db.posts.filter(function(p){
    if(isOfflineWork(p)){
     if(db.deletedPostIds.indexOf(p.id)<0)db.deletedPostIds.push(p.id);
     return false;}return true;});
   var removed=before-db.posts.length;
   if(removed)localStorage.setItem("nexcn.localdb",JSON.stringify(db));
   return removed;}catch(e){return 0;}
 }
 var n=purge();
 window.NXOfflinePurge={purge:purge,removed:n,isOfflineWork:isOfflineWork};
})();

/* ===== 终修:高赞蓝黄V/随机计数上限2K/头像不用一字离线/评论数对齐 ===== */
(function(){
 function hash(s){var h=0;s=String(s||"nx");for(var i=0;i<s.length;i++)h=(Math.imul(h,31)+s.charCodeAt(i))>>>0;return Math.imul(h^(h>>>16),2246822519)>>>0;}
 function avatarFor(id){return "assets/pack/avatar/av-"+("00"+(hash(id)%463)).slice(-3)+".webp";}
 function badAvatar(a){return !a||/logo-nexora|assets\/pack\/img\/|assets\/pack\/seed\/(?!official-logo)/.test(a);}
 var YELLOW=["美食博主","旅行博主","宠物博主","摄影师","手工达人","舞蹈博主","音乐博主","生活记录者","探店博主","健身教练"];
 var BLUE=["企业认证 · 品牌号","企业认证 · 商家号","企业认证 · 工作室","企业认证 · 机构号"];
 function patch(){
  try{var raw=localStorage.getItem("nexcn.localdb");if(!raw)return 0;
   var db=JSON.parse(raw),changed=0,users={};
   (db.users||[]).forEach(function(u){users[u.id]=u;
    if(badAvatar(u.avatar)&&!/official|assistant|jingxuan/.test(u.id)){u.avatar=avatarFor(u.id);changed++;}});
   var authorLikes={};
   (db.posts||[]).forEach(function(p){
    var likes=(p.likes||[]).length+(p.likeBoost||0);
    authorLikes[p.authorId]=(authorLikes[p.authorId]||0)+likes;});
   var ranked=Object.keys(authorLikes).filter(function(id){
     return /^(seed-|bot-)/.test(id)&&!/bot-lily|bot-shanhai|bot-yuanshan/.test(id);})
    .sort(function(a,b){return authorLikes[b]-authorLikes[a];});
   var verifyMap={};
   ranked.slice(0,60).forEach(function(id,i){
     if(i%4===3)verifyMap[id]={type:"blue",label:BLUE[hash(id)%BLUE.length]};
     else verifyMap[id]={type:"yellow",label:YELLOW[hash(id)%YELLOW.length]};});
   Object.keys(verifyMap).forEach(function(id){
     var u=users[id];if(u&&(!u.verify||u.verify.type!=="red")){
       if(JSON.stringify(u.verify)!==JSON.stringify(verifyMap[id])){u.verify=verifyMap[id];changed++;}}});
   (db.posts||[]).forEach(function(p){
    if(p.type==="video"||p.videoUrl||p.remoteVideo){
     var h=hash(p.id);
     if(!p.collectBoost){p.collectBoost=Math.min(2000,3+Math.floor(Math.pow(((h>>>8)%1000)/1000,1.8)*1200));changed++;}
     if(!p.shares){p.shares=Math.min(2000,1+Math.floor(Math.pow(((h>>>16)%1000)/1000,1.7)*900));changed++;}
     if(!p.likeBoost&&!(p.likes||[]).length){p.likeBoost=Math.min(2000,5+Math.floor(Math.pow((h%1000)/1000,1.6)*2000));changed++;}
     p.likeBoost=Math.min(2000,p.likeBoost||0);p.collectBoost=Math.min(2000,p.collectBoost||0);
     p.shares=Math.min(2000,p.shares||0);
     var real=(p.comments||[]).length;
     if(real+(p.commentBoost||0)<6){p.commentBoost=6+(h%34)-real;changed++;}
    }
    if(verifyMap[p.authorId]&&(!p.authorVerify||p.authorVerify.type!=="red")){
     if(JSON.stringify(p.authorVerify)!==JSON.stringify(verifyMap[p.authorId])){p.authorVerify=verifyMap[p.authorId];changed++;}}
    if(badAvatar(p.authorAvatar)&&!/official|assistant|jingxuan/.test(p.authorId||"")){
     p.authorAvatar=(users[p.authorId]&&users[p.authorId].avatar)||avatarFor(p.authorId);changed++;}
   });
   if(changed)localStorage.setItem("nexcn.localdb",JSON.stringify(db));
   return changed;}catch(e){return 0;}
 }
 var n=patch();setTimeout(patch,4000);
 window.NXFinalPatch={patch:patch,changed:n,avatarFor:avatarFor};
})();

/* ===== 终修:大陆播放镜像兜底+声音+黑边填充+关连播点击不卡 ===== */
(function(){
 var MIRRORS=["https://ghfast.top/","https://gh-proxy.com/",""];/* 中国版镜像优先:实测TTFB镜像1.0-1.9s<直连2.2-2.5s;mirror.ghproxy挂死移除 */
 function mirrors(url){if(!/^https:\/\/github\.com\//.test(url||""))return[url];
  var list=MIRRORS.map(function(m){return m+url;});
  try{var pref=Number(localStorage.getItem("nexcn.mirrorPref"));
   if(pref>0&&pref<list.length){var t=list.splice(pref,1)[0];list.unshift(t);}}catch(e){}
  return list;}
 function baseUrl(src){var s=String(src||"");
  MIRRORS.forEach(function(m){if(m&&s.indexOf(m)===0)s=s.slice(m.length);});return s;}
 /* 镜像竞速:首条远程视频并发探三源TTFB,最快记为偏好,后续条直接用最快源 */
 var raceDone=false;
 function raceMirrors(vid){
  if(raceDone||typeof fetch==="undefined")return;
  var base=baseUrl(vid.currentSrc||vid.src);
  if(!/^https:\/\/github\.com\//.test(base))return;
  raceDone=true;
  var list=mirrors(base),ctrls=[],won=false;
  list.forEach(function(u,i){
   var c=null;try{c=new AbortController();ctrls.push(c);}catch(e){}
   fetch(u,{mode:"no-cors",headers:{Range:"bytes=0-65535"},
    signal:c?c.signal:undefined}).then(function(){
     if(won)return;won=true;
     ctrls.forEach(function(x){try{x.abort();}catch(e){}});
     try{localStorage.setItem("nexcn.mirrorPref",String(i));}catch(e){}
     if(vid.readyState<2&&Number(vid.dataset.nxMirror||0)!==i){
      vid.dataset.nxMirror=i;var t=vid.currentTime||0;
      vid.src=list[i];vid.load();
      vid.addEventListener("loadedmetadata",function once(){
       vid.removeEventListener("loadedmetadata",once);
       seekThenPlay(vid,t);});}
    }).catch(function(){});});
 }
 function classify(slide,vid){
  if(!vid.videoWidth||!vid.videoHeight)return;
  var land=vid.videoWidth>vid.videoHeight;
  slide.classList.toggle("nx-landscape",land);
  slide.classList.toggle("nx-portrait",!land);
  if(land&&!slide.querySelector(".nx-blur-fill")){
   var poster=slide.querySelector(".nx-poster");
   var img=document.createElement("img");img.className="nx-blur-fill";img.alt="";
   if(poster&&poster.src)img.src=poster.src;
   else{try{var c=document.createElement("canvas");c.width=72;c.height=128;
     c.getContext("2d").drawImage(vid,0,0,72,128);img.src=c.toDataURL("image/jpeg",.6);}catch(e){}}
   if(img.src)slide.insertBefore(img,slide.firstChild);
  }
 }
 var appBackground=false;
 function bgAudioOn(){try{var s=JSON.parse(localStorage.getItem("nexcn.playback")||"{}");
   return !!s.bgAudio;}catch(e){return false;}}
 function seekThenPlay(vid,t){
  /* 切镜像后先 seek 到原进度、等 seeked 再播:旧逻辑设完 currentTime
     立刻 play,seek 未完成时音画从 0 起播再跳,表现为不同步 */
  if(!(t>0.25)){tryPlay(vid);return;}
  var done=false;
  function go(){if(done)return;done=true;
   vid.removeEventListener("seeked",go);tryPlay(vid);}
  vid.addEventListener("seeked",go);
  try{vid.currentTime=t;}catch(e){go();return;}
  setTimeout(go,1200);/* seek 卡住兜底,不无限等 */
 }
 function tryPlay(vid){
  if(!vid||!vid.paused)return;
  if((document.hidden||appBackground)&&!bgAudioOn()&&!document.pictureInPictureElement)return;
  /* 先静音起播(自动播放必过),真正 playing 后再开声。
     代次守卫:快速滑动时旧条的开声回调不得落在已滑走的视频上
     (旧逻辑 promise 一 resolve 就开声+350ms 看门狗静音重播,
      与 v415 的开声逻辑打架,是音画错位/忽有忽无声的来源)。 */
  var gen=(Number(vid.dataset.nxPlayGen||0)+1);
  vid.dataset.nxPlayGen=gen;
  vid.muted=true;
  var pr=vid.play();
  function unmute(){
   if(Number(vid.dataset.nxPlayGen||0)!==gen)return;
   var slide=vid.closest(".videoslide");
   if(slide&&slide.dataset.nxActive!=="1")return;
   if(vid.paused||vid.ended)return;
   try{vid.muted=false;vid.volume=1;}catch(e){}}
  vid.addEventListener("playing",function once(){
   vid.removeEventListener("playing",once);unmute();});
  if(pr&&pr.then)pr.then(function(){
   if(vid.readyState>=3)unmute();
  }).catch(function(){
   if(Number(vid.dataset.nxPlayGen||0)!==gen)return;
   vid.muted=true;var q=vid.play();if(q&&q.catch)q.catch(function(){});});
 }
 function enhance(vid){
  if(vid.dataset.nxFinal)return;vid.dataset.nxFinal="1";
  var slide=vid.closest(".videoslide");if(!slide)return;
  vid.playsInline=true;vid.setAttribute("playsinline","");vid.setAttribute("webkit-playsinline","");
  vid.removeAttribute("controls");vid.controls=false;
  if(!vid.getAttribute("poster"))vid.setAttribute("poster",
   "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7");
  vid.preload=slide.dataset.nxActive==="1"?"auto":"none";/* 只当前+下一条占带宽,首帧优先 */
  (function(){var base=baseUrl(vid.getAttribute("src")||vid.src);
   if(/^https:\/\/github\.com\//.test(base)){
    var list=mirrors(base);
    if((vid.getAttribute("src")||"")!==list[0]){vid.src=list[0];vid.dataset.nxMirror=0;}
    if(slide.dataset.nxActive==="1")raceMirrors(vid);}})();
  vid.addEventListener("loadedmetadata",function(){classify(slide,vid);});
  vid.addEventListener("loadeddata",function(){classify(slide,vid);});
  var stallTimer=null,lastTime=-1,stallRounds=0;
  function armStall(){
   clearTimeout(stallTimer);
   /* 首帧看门狗:激活后2.5秒还没数据/没进度就切镜像(旧逻辑只在stalled后
      才计时,首载挂死永远不切=灰屏大播放键无法播放的根源) */
   stallTimer=setTimeout(function(){
    if(slide.dataset.nxActive!=="1")return;
    var stuck=vid.readyState<2||(!vid.paused&&vid.readyState<3&&
     Math.abs(vid.currentTime-lastTime)<0.1);
    if(stuck&&stallRounds<8){stallRounds++;nextMirror();return;}
    lastTime=vid.currentTime;armStall();
   },2500);
  }
  function nextMirror(){
   var base=baseUrl(vid.currentSrc||vid.src);
   var list=mirrors(base);if(list.length<2)return;
   var idx=Number(vid.dataset.nxMirror||0)+1;
   if(idx>=list.length)idx=0; /* 全镜像轮完回直连重试,不停在死源 */
   vid.dataset.nxMirror=idx;
   var t=vid.currentTime||0;
   vid.preload="auto";vid.src=list[idx];vid.load();armStall();
   vid.addEventListener("loadedmetadata",function once(){
    vid.removeEventListener("loadedmetadata",once);
    classify(slide,vid);seekThenPlay(vid,t);});
  }
  vid.addEventListener("error",nextMirror);
  vid.addEventListener("stalled",armStall);
  vid.addEventListener("waiting",armStall);
  vid.addEventListener("playing",function(){stallRounds=0;lastTime=vid.currentTime;armStall();});
  armStall();
  vid.addEventListener("ended",function(){
   var s={};try{s=JSON.parse(localStorage.getItem("nexcn.playback")||"{}");}catch(e){}
   if(s.autoNext===false){vid.loop=true;vid.currentTime=0;tryPlay(vid);}
  });
 }
 function syncBadge(s,v){
  var b=s.querySelector(":scope > .nx-play-badge");
  if(!b){b=document.createElement("div");b.className="nx-play-badge";
   b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="#fff"/></svg>';
   s.appendChild(b);}
  b.classList.toggle("show",!!v.paused&&!v.ended);
 }
 function scan(){
  if((document.hidden||appBackground)&&!bgAudioOn()&&!document.pictureInPictureElement){
   document.querySelectorAll("video").forEach(function(v){
    if(!v.paused){v.dataset.nxBgPaused="1";try{v.pause();}catch(e){}}});
   return;}
  document.querySelectorAll(".videoslide video").forEach(enhance);
  document.querySelectorAll(".videoslide").forEach(function(s){
   var v=s.querySelector("video");if(v)syncBadge(s,v);});
  document.querySelectorAll(".videoslide").forEach(function(s){
   var v=s.querySelector("video");if(!v)return;
   if(s.dataset.nxActive==="1"){if(v.preload!=="auto")v.preload="auto";
    if(v.readyState===0&&v.networkState===0){try{v.load();}catch(e){}}
    if(v.paused&&s.dataset.nxUserPaused!=="1")tryPlay(v);}
   else{v.dataset.nxPlayGen=Number(v.dataset.nxPlayGen||0)+1;
    v.muted=true;if(!v.paused)v.pause();}
  });
  /* 下一条预加载首帧,滑到即播 */
  var slides=document.querySelectorAll(".videoslide");
  for(var i=0;i<slides.length;i++){
   if(slides[i].dataset.nxActive==="1"&&slides[i+1]){
    var nv=slides[i+1].querySelector("video");
    if(nv&&nv.preload!=="auto"){nv.preload="auto";
     if(nv.readyState===0&&nv.networkState===0){try{nv.load();}catch(e){}}}
    break;}}
 }
 scan();setInterval(scan,1800);
 document.addEventListener("pointerdown",function(e){
  var badge=e.target.closest&&e.target.closest(".nx-play-badge");
  document.querySelectorAll(".videoslide video").forEach(function(v){
   var s=v.closest(".videoslide");
   if(s&&s.dataset.nxActive==="1"){
    if(badge&&s.contains(badge))s.dataset.nxUserPaused="0";
    if(badge&&s.contains(badge)&&v.readyState<2&&v.dataset.nxFinal){
     /* 点播放键但源挂死:立即切镜像再播,不等看门狗 */
     v.dispatchEvent(new Event("error"));return;}
    if(v.paused&&s.dataset.nxUserPaused!=="1"){v.muted=false;v.volume=1;
     var pr=v.play();if(pr&&pr.catch)pr.catch(function(){tryPlay(v);});}
    else{v.muted=false;v.volume=1;}}});
 },{passive:true});
 document.addEventListener("click",function(e){
  var slide=e.target.closest&&e.target.closest(".videoslide");if(!slide)return;
  if(e.target.closest("button,a,input,form,.nx-play-badge"))return;
  var v=slide.querySelector("video");if(!v)return;
  /* 用户点暂停后扫描不再自动续播(否则播放键永远不出现) */
  slide.dataset.nxUserPaused=v.paused?"0":"1";
 },true);
 /* 评论区触摸不被信息流抢走 */
 document.addEventListener("touchmove",function(e){
  if(e.target.closest&&e.target.closest("#nx46Comments .nx46-c-body"))e.stopPropagation();
 },{passive:true,capture:true});
 document.addEventListener("visibilitychange",function(){
  if(document.hidden){scan();return;}
  /* 回前台:只恢复当前条画面+声音,其他全停防串音;不黑屏 */
  document.querySelectorAll(".videoslide").forEach(function(s){
   var v=s.querySelector("video");if(!v)return;
   if(s.dataset.nxActive==="1"&&s.dataset.nxUserPaused!=="1"){
    v.style.visibility="visible";classify(s,v);tryPlay(v);}
   else if(!v.paused)v.pause();});
 });
 document.addEventListener("nx-app-background",function(){appBackground=true;
  if(bgAudioOn()||document.pictureInPictureElement)return;
  document.querySelectorAll("video").forEach(function(v){
   if(!v.paused){v.dataset.nxBgPaused="1";try{v.pause();}catch(e){}}});});
 document.addEventListener("nx-app-foreground",function(){appBackground=false;
  document.querySelectorAll(".videoslide").forEach(function(s){
   var v=s.querySelector("video");if(!v)return;
   if(s.dataset.nxActive==="1"&&s.dataset.nxUserPaused!=="1"){
    v.style.visibility="visible";classify(s,v);tryPlay(v);}
   else if(!v.paused)v.pause();});});
 window.NXFinalPlay={scan:scan,mirrors:mirrors,classify:classify,bgAudioOn:bgAudioOn};
})();

/* ---- 紧急停机维护公告(远程开关,非强制更新) ----
   开关文件:仓库 main 分支 maintenance.json(与 update-manifest.json 同一
   raw 通道)。active=true 且未过 endsAt 时,启动动画后显示公告卡:
   原因简述 + 预估恢复时间,点「知道了」关闭(按 id 记已读,不再重复弹);
   维护结束(active=false 或到 endsAt)自动消失。无网/拉取失败静默,不卡启动。
   当前已装包无此代码,覆盖本包后才可远程触发;之后改开关文件即可,不升版本号。 */
(function(){"use strict";
var URL="https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/maintenance.json";
var el=null,timer=null,currentId="";
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
 return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function hide(){if(el){el.remove();el=null;}
 document.body.classList.remove("nx-maintenance-open");
 if(timer){clearTimeout(timer);timer=null;}currentId="";}
function show(m){
 hide();currentId=String(m.id||"");
 el=document.createElement("div");el.id="nxMaintenance";
 el.setAttribute("role","alertdialog");el.setAttribute("aria-label","维护公告");
 var eta=m.etaText||(m.endsAt?("预计 "+String(m.endsAt).replace("T"," ").slice(0,16)+" 恢复"):"恢复时间另行通知");
 el.innerHTML="<div class='nx-maint-card'>"+
  "<div class='nx-maint-mark'>奈</div>"+
  "<h2>"+esc(m.title||"紧急维护公告")+"</h2>"+
  "<p class='nx-maint-reason'>"+esc(m.reason||"系统临时维护中,部分功能可能受影响。")+"</p>"+
  "<p class='nx-maint-eta'>"+esc(eta)+"</p>"+
  "<button type='button' class='nx-maint-btn' id='nxMaintOk'>知道了</button>"+
  "<p class='nx-maint-tip'>维护结束后公告会自动消失,无需更新版本。</p></div>";
 document.body.appendChild(el);
 document.body.classList.add("nx-maintenance-open");
 document.getElementById("nxMaintOk").onclick=function(){
  try{localStorage.setItem("nexcn.maintenanceSeen",currentId);}catch(e){}
  hide();};
 if(m.endsAt){var ms=Date.parse(m.endsAt)-Date.now();
  if(ms>0&&ms<86400000)timer=setTimeout(hide,ms+500);}
}
function check(){
 var ctrl=null,to=null;
 try{if(typeof AbortController!=="undefined"){ctrl=new AbortController();
  to=setTimeout(function(){try{ctrl.abort();}catch(e){}},6000);}}catch(e){}
 fetch(URL,{cache:"no-store",signal:ctrl?ctrl.signal:undefined})
  .then(function(r){if(to)clearTimeout(to);if(!r.ok)throw new Error("http");return r.json();})
  .then(function(m){
   var active=!!(m&&m.active);
   var expired=m&&m.endsAt&&Date.parse(m.endsAt)<=Date.now();
   var seen="";try{seen=localStorage.getItem("nexcn.maintenanceSeen")||"";}catch(e){}
   if(!active||expired){hide();return;}
   if(String(m.id||"")===seen)return;
   if(el&&currentId===String(m.id||""))return;
   show(m);})
  .catch(function(){/* 无网静默,下次启动/轮询再查 */});
}
/* 启动动画约1秒后首查;之后每5分钟及回前台时复查,维护结束自动消失 */
setTimeout(check,1800);
setInterval(check,300000);
document.addEventListener("visibilitychange",function(){
 if(document.visibilityState==="visible")check();});
window.NXMaintenance={check:check,hide:hide,show:show};
})();

/* ---- 朋友定义:关注了就算朋友;旧版注册默认关注的官方/种子不是真关注,
   一次性清理存量默认关注(之后真关注了不会再被清),朋友页没关注就空状态 ---- */
(function(){"use strict";
try{
 if(localStorage.getItem("nexcn.friendsDefaultCleaned41715")==="1")return;
 var DEFAULTS=["nexora-official","bot-lily","bot-jingxuan","seed-u001","seed-u013",
  "seed-u025","seed-u037","seed-u049","seed-u061","seed-u073","seed-u085",
  "seed-u097","seed-u109","seed-u121","seed-u133"];
 var raw=localStorage.getItem("nexcn.localdb");if(!raw)return;
 var db=JSON.parse(raw),meRaw=localStorage.getItem("nexcn.me");
 var me=meRaw?JSON.parse(meRaw):null,changed=false;
 if(!me||!me.id)return;
 (db.users||[]).forEach(function(u){
  if(u.id!==me.id)return;
  if(u.following&&u.following.length){
   var before=u.following.length;
   u.following=u.following.filter(function(id){return DEFAULTS.indexOf(id)<0;});
   if(u.following.length!==before)changed=true;}});
 if(changed)localStorage.setItem("nexcn.localdb",JSON.stringify(db));
 localStorage.setItem("nexcn.friendsDefaultCleaned41715","1");
}catch(e){}
})();
