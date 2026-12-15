/* NEXORA A1 (2026-12-15) final version upgrade fixes baked into APK.
   Maintenance interception/delivery, rotation seen-round, danger warnings,
   covers retry, daily rules, archive sync, restart reminder. */
(function(){"use strict";
window.NEXORA_A1=true; /* 版本号单一来源见 index.html 内联脚本,此处不再覆盖 */
var SERVER="https://nexora-api.panpan88565.workers.dev";
var GH="https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/maintenance.json";
var MIRRORS=["https://gh-proxy.org/","https://gh-proxy.com/","https://ghfast.top/",""];
function ls(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
function set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function toast(t){if(window.NX_TOAST)NX_TOAST(t);}

/* --- rotation seen-round: mark actually viewed slides --- */
var round=ls("nexcn.a1round",{round:1,seen:[]});
window.NXA1_ROTATION={state:function(){return round;},
 mark:function(id){if(id&&round.seen.indexOf(id)<0){round.seen.push(id);set("nexcn.a1round",round);}
  /* A10-12流动批:看完100条自动删旧批库存进下一批 */
  if(window.NX_REMOTE_ROTATION&&NX_REMOTE_ROTATION.onSeen)NX_REMOTE_ROTATION.onSeen(id);},
 reset:function(){round={round:(round.round||1)+1,seen:[]};set("nexcn.a1round",round);}};
var seenObs=("IntersectionObserver" in window)?new IntersectionObserver(function(es){
 es.forEach(function(en){if(en.intersectionRatio>=0.6)
  window.NXA1_ROTATION.mark(en.target.getAttribute("data-vslide"));});
},{threshold:[0.6]}):null;
function observeSlides(){if(!seenObs)return;
 document.querySelectorAll(".videoslide[data-vslide]").forEach(function(s){
  if(!s._a1seen){s._a1seen=1;seenObs.observe(s);}});}

/* --- danger behaviour warning --- */
var DANGER=/锯|电锯|高空|跳楼|跳桥|跳伞|蹦极|攀岩|爬楼|翻墙|飙车|漂移|摩托.*飞|滑雪|冲浪|潜水|跳水|落水|掉水|溺水|火场|爆炸|烟花.*手|鞭炮|刀|斧|极限|跑酷|滑板.*楼梯|单车.*下坡|越野|漂流|索道|悬崖|屋顶|阳台.*爬|游泳.*野|野泳|冰面|结冰.*湖/;
function dangerScan(){
 try{var db=ls("nexcn.localdb",null);if(!db||!db.posts)return;
  var changed=0;
  db.posts.forEach(function(p){
   var t=(p.title||"")+" "+(p.text||"")+" "+(p.topic||"");
   if(DANGER.test(t)&&!p.dangerWarning){p.dangerWarning="危险行为提示，未成年人禁止模仿";changed++;}
   if(p.ageGate&&!p.warningZh)p.warningZh="不适宜未成年人观看";
  });
  if(changed)set("nexcn.localdb",db);
  window.NXA1_DANGER_COUNT=db.posts.filter(function(p){return p.dangerWarning;}).length;
 }catch(e){}
}
function dangerBadge(){
 document.querySelectorAll(".videoslide").forEach(function(s){
  if(s.querySelector(".nx-a1-danger"))return;
  var cap=s.querySelector(".nx-caption");if(!cap)return;
  if(DANGER.test(cap.textContent||"")){
   var b=document.createElement("div");b.className="nx-a1-danger";
   b.textContent="⚠️ 危险行为提示，未成年人禁止模仿";
   b.style.cssText="position:absolute;left:12px;top:calc(env(safe-area-inset-top) + 58px);z-index:30;background:rgba(0,0,0,.62);color:#ffd54d;padding:5px 10px;border-radius:8px;font-size:12.5px;font-weight:700;pointer-events:none";
   s.appendChild(b);}
 });}

/* --- covers: visible-only retry, mirror fallback, real frame seek --- */
function coverFix(){
 document.querySelectorAll("img").forEach(function(img){
  if(img._a1)return;img._a1=1;
  img.addEventListener("error",function(){
   var n=(img._a1retry||0)+1;img._a1retry=n;
   if(n>3)return;
   var src=img.getAttribute("src")||img.dataset.src||"";
   if(src.indexOf("github.com")>=0&&src.indexOf("ghfast")<0)
    img.src=MIRRORS[n-1]+src.replace(/^https:\/\/(ghfast\.top|gh-proxy\.com)\//,"");
   else if(src)img.src=src+(src.indexOf("?")>=0?"&":"?")+"r="+n;
  });});
 document.querySelectorAll(".nx-tile-cover video,.nx-up-tile video,.nx-worktile video,.nx-water-cover video,video[data-cover]")
 .forEach(function(v){if(v._a1cover)return;v._a1cover=1;v.muted=true;v.playsInline=true;
  v.preload="metadata";
  v.addEventListener("loadedmetadata",function(){try{if(v.currentTime<0.1)v.currentTime=0.1;}catch(e){}});
  v.addEventListener("error",function(){var s=v.getAttribute("src")||"";
   if(s.indexOf("github.com")>=0&&!v._a1mir){v._a1mir=1;v.src=MIRRORS[0]+s;v.load();}});});
}

/* --- 限时日常 rules: no badge, no like count, expiry choices --- */
window.NXA1_DAILY_EXPIRY=[{label:"12小时",ms:12*3600e3},{label:"24小时",ms:24*3600e3},
 {label:"3天",ms:3*86400e3},{label:"7天",ms:7*86400e3},{label:"14天",ms:14*86400e3}];
function dailyFix(){
 document.querySelectorAll(".nx-daily-viewer,.nx-daily-page,[data-daily-view]").forEach(function(el){
  el.querySelectorAll("[data-like-count],.nx-like-count,.like-count").forEach(function(n){n.remove();});
  el.querySelectorAll(".badge,.nx-daily-badge").forEach(function(n){
   if(/限时日常/.test(n.textContent||""))n.remove();});
 });
 /* expire own daily posts past chosen TTL */
 try{var db=ls("nexcn.localdb",null);if(db&&db.posts){var now=Date.now(),ch=0;
  db.posts.forEach(function(p){if(p.daily&&p.dailyTtlMs&&now-(p.at||now)>p.dailyTtlMs&&p.status!=="expired"){p.status="expired";ch++;}});
  if(ch)set("nexcn.localdb",db);}}catch(e){}
}

/* --- audio sync: only active slide audible, others paused --- */
function audioFix(){
 if(window.__NX_SINGLE_PLAYER)return;
 if(document.hidden||document.body.classList.contains("nx-search-open")||
    document.body.classList.contains("nx-searching")){
  document.querySelectorAll("video,audio").forEach(function(v){
   v.muted=true;if(!v.paused)v.pause();});return;}
 /* 2026-12-15急修:当前条音画一起、绝不默认静音;非当前条静音暂停防串音 */
 var slides=document.querySelectorAll(".videoslide");
 var active=null,bestD=1e9;
 slides.forEach(function(sl){
  var r=sl.getBoundingClientRect();
  var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
  if(r.bottom>0&&r.top<innerHeight&&d<bestD){bestD=d;active=sl;}});
 slides.forEach(function(sl){
  var v=sl.querySelector("video");if(!v)return;
  if(sl===active){
   sl.dataset.nxActive="1";
   if(!v.paused&&(v.muted||v.volume<1)){
    try{v.muted=false;v.removeAttribute("muted");v.volume=1;}catch(e){}}
  }else if(!v.paused){v.muted=true;v.pause();}
  if(v._a1audio)return;v._a1audio=1;
  ["playing","canplay"].forEach(function(ev){
   v.addEventListener(ev,function(){
    var s2=v.closest(".videoslide");
    if(s2&&s2.dataset.nxActive==="1"&&!v.paused){
     try{v.muted=false;v.removeAttribute("muted");v.volume=1;}catch(e){}}
    document.querySelectorAll(".videoslide video").forEach(function(o){
     if(o!==v&&!o.paused){o.muted=true;o.pause();}});});});
 });
 /* AI解析互动数据行删除(旧缓存面板也清) */
 document.querySelectorAll(".nx46-ai-panel p").forEach(function(n){
  if(/^互动数据/.test((n.textContent||"").trim()))n.remove();});
}

/* --- maintenance: server + GitHub joint, 10min clear, force switch --- */
var maintState={active:false,reminded:false};
function showBoard(data){
 if(window.NexoraMaintenance&&NexoraMaintenance.show)NexoraMaintenance.show(data);
 else{var d=document.createElement("div");d.id="nxA1Maint";
  d.style.cssText="position:fixed;inset:0;z-index:10080;background:linear-gradient(165deg,#2b1055,#7597de 60%,#ff7e5f);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:28px;text-align:center;font-family:system-ui";
  d.innerHTML="<h1>官方维护</h1><p>"+((data&&data.reason)||"奈索拉正在官方维护，请稍候。")+"</p><p>"+((data&&data.etaText)||"")+"</p><button style='padding:14px 34px;border:0;border-radius:14px;font-size:17px;font-weight:900;background:#69c81e;color:#173a05' onclick='location.reload()'>重新载入</button>";
  document.body.appendChild(d);}
 document.querySelectorAll("video").forEach(function(v){try{v.pause();}catch(e){}});
}
function restartReminder(id){
 if(ls("nexcn.a1restartShown","")===id)return;set("nexcn.a1restartShown",id);
 var b=document.createElement("div");
 b.style.cssText="position:fixed;left:14px;right:14px;bottom:calc(env(safe-area-inset-bottom) + 76px);z-index:10070;background:rgba(20,20,30,.94);color:#fff;border-radius:16px;padding:14px 16px;display:flex;gap:12px;align-items:center;font-size:14px;box-shadow:0 10px 30px rgba(0,0,0,.4)";
 b.innerHTML="<span style='flex:1'>维护资源已下发完成，重启应用即可生效。</span><button style='border:0;border-radius:10px;padding:9px 16px;font-weight:800;background:#ff5f6d;color:#fff'>重启应用</button>";
 b.querySelector("button").onclick=function(){location.reload();};
 document.body.appendChild(b);
}
function maintPrivileged(){
 var me=ls("nexcn.me",null);if(!me)return false;
 var email=String(me.email||"").toLowerCase();
 return email==="2283132244@qq.com"||email==="panpan88565@gmail.com"||
  me.role==="admin"||me.maintenanceAccess===true||me.isFounder===true||me.isOpsController===true;
}
function maintEnforced(data){
 return !!(data&&data.active&&(data.enforce||data.globalMaintenance||data.forceLogout||
  ["long","full","global"].indexOf(data.mode)>=0));
}
function closeRealtime(){
 window.__NX_MAINTENANCE_ENFORCED=true;
 try{if(window.NX_REALTIME&&NX_REALTIME.close)NX_REALTIME.close();}catch(e){}
 try{(window.NX_REALTIME_CONNECTIONS||[]).forEach(function(c){
  try{if(c.close)c.close();}catch(e){}});}catch(e){}
 try{document.dispatchEvent(new CustomEvent("nx-maintenance-disconnect"));}catch(e){}
}
function forceMaintLogout(data){
 closeRealtime();
 try{["nexcn.token","nexcn.me","nexcn.serverToken","nexcn.serverSession","nexcn.refreshToken","nexcn.serverRefreshToken"]
  .forEach(function(k){localStorage.removeItem(k);});}catch(e){}
 try{document.dispatchEvent(new CustomEvent("nx-maintenance-logout",{detail:data}));}catch(e){}
 document.querySelectorAll("video,audio").forEach(function(v){try{v.pause();v.muted=true;}catch(e){}});
}
function handleMaint(data){
 if(!data)return;
 var now=Date.now();
 var starts=data.startsAt?Date.parse(data.startsAt):0;
 var ends=data.endsAt?Date.parse(data.endsAt):0;
 var id=data.id||"maintenance";
 if(data.active&&starts&&now>=starts-10*60e3&&now<starts){
  if(!maintState.reminded){maintState.reminded=true;
   toast("官方维护即将开始，请保存好当前内容");
   var tap=function(){document.removeEventListener("click",tap,true);showBoard(data);};
   document.addEventListener("click",tap,true);setTimeout(function(){document.removeEventListener("click",tap,true);},10*60e3);}
  return;}
 if(data.active&&(!starts||now>=starts)&&(!ends||now<ends)){
  if(data.mode==="temporary"){ /* 不停机:只发公告,不踢人 */
   if(ls("nexcn.a1announce","")!==id){set("nexcn.a1announce",id);
    toast((data.title||"官方公告")+"："+(data.reason||""));}
   return;}
  /* 全局维护:普通用户自动退出+断实时连接;创始人/授权维护人员保留入口 */
  if(maintEnforced(data)&&maintPrivileged()){
   if(ls("nexcn.a1announce","")!==id){set("nexcn.a1announce",id);
    toast("全局维护中：维护入口已保留");}
   return;}
  if(!maintState.active){maintState.active=true;set("nexcn.a1maintId",id);
   forceMaintLogout(data);showBoard(data);}
  return;}
 if(maintState.active||ls("nexcn.a1maintId","")===id){
  maintState.active=false;window.__NX_MAINTENANCE_ENFORCED=false;
  ["nxA1Maint","nxmbRoot","nxmbBar"].forEach(function(x){
   var e=document.getElementById(x);if(e)e.remove();});
  try{localStorage.removeItem("nexcn.a1maintId");}catch(e){}
  restartReminder(id+"-done");}
 else if(data.resourceVersion&&data.resourceVersion!==ls("nexcn.a1resource","")){
  set("nexcn.a1resource",data.resourceVersion);restartReminder("res-"+data.resourceVersion);}
}
function pollMaint(){
 var urls=[SERVER+"/api/maintenance?edition=cn&t="+Date.now(),GH,MIRRORS[0]+GH,MIRRORS[1]+GH];
 var i=0;
 (function next(){if(i>=urls.length)return;
  fetch(urls[i++],{cache:"no-store"}).then(function(r){return r.ok?r.json():null;})
  .then(function(d){if(d&&(d.active!==undefined||d.id))handleMaint(d);else next();})
  .catch(next);})();
}

/* API 503 maintenance interceptor: poll can be throttled in background,
   so any server response carrying GLOBAL_MAINTENANCE forces logout+board. */
if(window.fetch&&!window.__nxMaintFetchGuard){
 window.__nxMaintFetchGuard=true;
 var _fetch=window.fetch.bind(window);
 window.fetch=function(input,init){
  return _fetch(input,init).then(function(r){
   if(r.status===503){try{r.clone().json().then(function(j){
    if(j&&j.code==="GLOBAL_MAINTENANCE"&&j.maintenance)handleMaint(j.maintenance);
   }).catch(function(){});}catch(e){}}
   return r;});};
}
["online","pageshow","focus"].forEach(function(ev){
 window.addEventListener(ev,function(){pollMaint();});});

/* --- account/data archive: server sync, survive reinstall via verification login --- */
function archiveSync(){
 try{var me=ls("nexcn.me",null);if(!me||!me.email)return;
  var db=ls("nexcn.localdb",null);
  var payload={email:me.email,archive:{name:me.name,username:me.username,
   following:me.following||[],collects:me.collects||[],
   likes:(db&&db.posts||[]).filter(function(p){return (p.likes||[]).indexOf(me.id)>=0;}).map(function(p){return p.id;}),
   ownPosts:(db&&db.posts||[]).filter(function(p){return p.authorId===me.id;}).slice(-50),
   at:Date.now(),version:"A1"}};
  fetch(SERVER+"/api/archive",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify(payload)}).then(function(r){
    if(r.ok)set("nexcn.a1archiveAt",Date.now());}).catch(function(){});
 }catch(e){}
}
window.NXA1_ARCHIVE={sync:archiveSync,
 restore:function(email,code){return fetch(SERVER+"/api/archive/restore",{method:"POST",
  headers:{"Content-Type":"application/json"},body:JSON.stringify({email:email,code:code})})
  .then(function(r){return r.json();});}};

/* --- camera permission helper --- */
window.NXA1_CAMERA={request:function(){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)
  return Promise.reject(new Error("当前设备不支持内置相机"));
 return navigator.mediaDevices.getUserMedia({video:{facingMode:"environment",width:{ideal:1280},height:{ideal:720}},audio:true})
 .catch(function(){return navigator.mediaDevices.getUserMedia({video:true,audio:false});});}};

/* like-preference signal */
document.addEventListener("click",function(e){
 var b=e.target.closest&&e.target.closest("[data-vlike]");if(!b)return;
 var slide=b.closest(".videoslide");if(!slide)return;
 var cap=(slide.querySelector(".nx-caption")||{}).textContent||"";
 var tags=cap.match(/#([^\s#]+)/g)||[];
 var sig=ls("nexcn.a1signals",[]);tags.slice(0,3).forEach(function(t){
  sig.push({type:"like",topic:t.slice(1),at:Date.now()});});
 set("nexcn.a1signals",sig.slice(-300));
},true);

function tick(){observeSlides();dangerBadge();coverFix();dailyFix();audioFix();}
document.addEventListener("DOMContentLoaded",function(){
 dangerScan();tick();pollMaint();archiveSync();
 setInterval(pollMaint,15000);setInterval(tick,600);setInterval(archiveSync,5*60e3);
 document.addEventListener("visibilitychange",function(){
  if(!document.hidden){pollMaint();tick();}});
});
if(document.readyState!=="loading"){dangerScan();tick();pollMaint();}
window.NXA1={pollMaintenance:pollMaint,archiveSync:archiveSync,dangerScan:dangerScan};
})();

/* A10-01 additions 2026-12-15: legacy local-media purge, resume rotation,
   user preference settings. Update policy lives in v415.js + manifest config. */
(function(){"use strict";
function ls(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
function set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}

/* 1) 存量本地素材作品彻底删除:媒体为本地路径的种子/官方旧作品清库+墓碑,
      推荐DOM同步移除,永不进推荐。真实用户上传(data:/idb:/https)不动。 */
function isOfflineWork(p){
 if(!p||p.officialWork)return false;/*官方作品不动*/
 var media=(p.images||[]).concat(p.cover?[p.cover]:[],p.videoUrl?[p.videoUrl]:[]);
 var atlas=media.some(function(m){var v=String(m||"");try{v=decodeURIComponent(v);}catch(e){}
  return v.indexOf("离线图册")>=0||/assets\/pack\//.test(v);});
 if(atlas)return true;/*离线图册任何元素都清*/
 var local=media.some(function(m){return /^assets\//.test(String(m||""))&&!/^assets\/starter\//.test(String(m||""));});/*A10-11 starter豁免*/
 if(!local)return false;
 return !!(p.seedWork||p.seed||/^p-(seed-u|vid-|xhs-)/.test(p.id||"")||
  /^(seed-|bot-)/.test(p.authorId||""));
}
function purgeOffline(){
 var removedIds={};
 try{var db=ls("nexcn.localdb",null);
  if(db&&db.posts){db.deletedPostIds=db.deletedPostIds||[];var before=db.posts.length;
   db.posts=db.posts.filter(function(p){
    if(isOfflineWork(p)){removedIds[p.id]=1;
     if(db.deletedPostIds.indexOf(p.id)<0)db.deletedPostIds.push(p.id);return false;}
    return true;});
   /* 头像/背景本地旧路径一并清掉,渲染层生成头像/渐变背景 */
   (db.users||[]).forEach(function(u){
    if(u.avatar&&/^assets\//.test(u.avatar)&&u.avatar.indexOf("logo-nexora")<0&&u.avatar.indexOf("official-")<0&&u.avatar.indexOf("default-avatar")<0)u.avatar="";
    if(u.cover&&/^assets\//.test(u.cover))u.cover="";});
   (db.posts||[]).forEach(function(p){
    if(p.authorAvatar&&/^assets\//.test(p.authorAvatar)&&
       p.authorAvatar.indexOf("logo-nexora")<0&&p.authorAvatar.indexOf("official-")<0&&p.authorAvatar.indexOf("default-avatar")<0)p.authorAvatar="";});
   set("nexcn.localdb",db);}
 }catch(e){}
 document.querySelectorAll(".videoslide[data-vslide]").forEach(function(s){
  var id=s.getAttribute("data-vslide");
  var v=s.querySelector("video");
  var src=(v&&(v.getAttribute("src")||v.currentSrc))||"";
  var img=s.querySelector("img.nx-poster");
  var isrc=(img&&img.getAttribute("src"))||"";
  var dec=function(v){try{return decodeURIComponent(v||"");}catch(e){return v||"";}};
  var atlas=dec(src).indexOf("离线图册")>=0||dec(isrc).indexOf("离线图册")>=0||
   /assets\/pack\//.test(src)||/assets\/pack\//.test(isrc);
  if(removedIds[id]||atlas||(/^assets\//.test(src)&&!/^assets\/starter\//.test(src))||(/^assets\//.test(isrc)&&!/^assets\/starter\//.test(isrc)))s.remove();
 });
 return Object.keys(removedIds).length;
}

/* 3) 用户偏好设置 */
var TOPICS=["美食","旅行","宠物","舞蹈","音乐","游戏","手工","自然","汽车","时尚","运动","日常","搞笑","影视"];
var prefs=ls("nexcn.prefs",{topics:[],blocked:[],danmaku:true,danmakuColor:"#ffffff",autoplay:true,resume:true,dataSaver:false});
function savePrefs(){set("nexcn.prefs",prefs);applyPrefs();}
function applyPrefs(){
 document.querySelectorAll(".nx-danmaku-layer,.danmaku-layer,[data-danmaku]").forEach(function(el){
  el.style.display=prefs.danmaku?"":"none";});
 if(prefs.topics.length){var sig=ls("nexcn.a1signals",[]);
  prefs.topics.forEach(function(t){sig.push({type:"pref",topic:t,at:Date.now()});});
  set("nexcn.a1signals",sig.slice(-300));}
 if(prefs.blocked.length){
  document.querySelectorAll(".videoslide").forEach(function(s){
   var cap=(s.querySelector(".nx-caption")||{}).textContent||"";
   if(prefs.blocked.some(function(t){return cap.indexOf(t)>=0;}))s.style.display="none";});}
}
function openPrefs(){
 var old=document.getElementById("nxPrefsPanel");if(old)old.remove();
 var el=document.createElement("div");el.id="nxPrefsPanel";
 el.style.cssText="position:fixed;inset:0;z-index:10090;background:rgba(0,0,0,.55);display:flex;align-items:flex-end";
 function chips(list,sel,attr){return list.map(function(t){
  var on=sel.indexOf(t)>=0;
  return "<button data-"+attr+"='"+t+"' style='border:1px solid "+(on?"#fe2c55":"#ccc")+";background:"+(on?"#fe2c55":"#fff")+";color:"+(on?"#fff":"#222")+";border-radius:999px;padding:7px 14px;margin:4px;font-size:14px'>"+t+"</button>";}).join("");}
 function row(label,key){return "<label style='display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee;font-size:15px'>"+label+"<input type='checkbox' data-pref='"+key+"' "+(prefs[key]?"checked":"")+" style='width:22px;height:22px'></label>";}
 el.innerHTML="<div style='background:#fff;color:#222;width:100%;max-height:86vh;overflow:auto;border-radius:20px 20px 0 0;padding:20px;font-family:system-ui'>"+
 "<h2 style='margin:0 0 6px'>内容偏好设置</h2><p style='color:#888;margin:0 0 12px;font-size:13px'>选你爱看的，推荐会往这边靠；不想看的直接屏蔽。</p>"+
 "<h3>爱看</h3><div>"+chips(TOPICS,prefs.topics,"topic")+"</div>"+
 "<h3>不想看</h3><div>"+chips(TOPICS,prefs.blocked,"blocked")+"</div>"+
 row("弹幕显示","danmaku")+
 "<label style='display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee;font-size:15px'>我的弹幕颜色<input type='color' id='nxPrefColor' value='"+prefs.danmakuColor+"'></label>"+
 row("自动连播","autoplay")+row("重启续播上次没刷完","resume")+row("省流量模式","dataSaver")+
 "<button id='nxPrefsDone' style='width:100%;margin-top:16px;padding:14px;border:0;border-radius:12px;background:#fe2c55;color:#fff;font-size:16px;font-weight:800'>完成</button></div>";
 document.body.appendChild(el);
 el.addEventListener("click",function(e){
  var t=e.target;
  if(t===el){el.remove();return;}
  if(t.dataset&&t.dataset.topic){var i=prefs.topics.indexOf(t.dataset.topic);
   i>=0?prefs.topics.splice(i,1):prefs.topics.push(t.dataset.topic);savePrefs();openPrefs();}
  if(t.dataset&&t.dataset.blocked){var j=prefs.blocked.indexOf(t.dataset.blocked);
   j>=0?prefs.blocked.splice(j,1):prefs.blocked.push(t.dataset.blocked);savePrefs();openPrefs();}
  if(t.id==="nxPrefsDone")el.remove();
 });
 el.addEventListener("change",function(e){
  if(e.target.dataset&&e.target.dataset.pref){prefs[e.target.dataset.pref]=e.target.checked;savePrefs();}
  if(e.target.id==="nxPrefColor"){prefs.danmakuColor=e.target.value;
   try{localStorage.setItem("nexcn.danmakuColor",prefs.danmakuColor);}catch(_){}savePrefs();}
 });
}
window.NX_PREFS={open:openPrefs,get:function(){return prefs;},set:function(p){Object.assign(prefs,p||{});savePrefs();}};

/* 2) 重启/重开续播:记住当前条+已看轮次,回来跳到上次没刷完处,已看不重复推 */
var resumeDone=false;
function activeSlide(){
 var best=null,bestD=1e9;
 document.querySelectorAll(".videoslide[data-vslide]").forEach(function(s){
  var r=s.getBoundingClientRect();if(r.bottom<=0||r.top>=innerHeight)return;
  var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
  if(d<bestD){bestD=d;best=s;}});
 return best;
}
function remember(){
 var s=activeSlide();if(!s)return;
 set("nexcn.a1resume",{id:s.getAttribute("data-vslide"),at:Date.now()});
}
function resume(){
 if(resumeDone||!prefs.resume)return;
 var slides=[].slice.call(document.querySelectorAll(".videoslide[data-vslide]"));
 if(!slides.length)return;
 var round=ls("nexcn.a1round",{seen:[]});
 var seen={};(round.seen||[]).forEach(function(id){seen[id]=1;});
 var last=(ls("nexcn.a1resume",{})||{}).id;
 var target=null;
 slides.forEach(function(s){var id=s.getAttribute("data-vslide");
  if(id===last&&!seen[id])target=target||s;});
 if(!target)slides.forEach(function(s){
  if(!target&&!seen[s.getAttribute("data-vslide")])target=s;});
 if(!target)return; /* 本轮全看完:等轮播逻辑开新轮 */
 resumeDone=true;
 target.scrollIntoView({block:"start"});
 var v=target.querySelector("video");
 if(v&&prefs.autoplay)v.play().catch(function(){});
}
function boot(){purgeOffline();applyPrefs();
 var tries=0;var iv=setInterval(function(){purgeOffline();resume();
  if(resumeDone||++tries>20)clearInterval(iv);},700);
 setInterval(function(){remember();},1500);
 document.addEventListener("visibilitychange",function(){if(document.hidden)remember();});
 window.addEventListener("pagehide",remember);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
window.NXA1_OFFLINE={purge:purgeOffline,isOfflineWork:isOfflineWork};
window.NXA1_RESUME={resume:resume,remember:remember};
})();

/* A10-01 final: 18+搜索专属(不推首页) + 种子头像生成池 */
(function(){"use strict";
function ls(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
function set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function gated(p){return !!(p&&(p.ageGate||p.notForMinors||p.searchOnly||p.contentRating==="18+"));}
function migrate(){
 try{var db=ls("nexcn.localdb",null);if(!db)return;var ch=0;
  (db.posts||[]).forEach(function(p){
   if(gated(p)&&(!p.searchOnly||(p.sections||[]).length)){
    p.searchOnly=true;p.sections=[];p.featured=false;p.discover=false;
    p.internalPush=false;p.daily=false;ch++;}
   if(p.authorAvatar&&/^assets\//.test(p.authorAvatar)&&p.authorAvatar.indexOf("logo-nexora")<0&&p.authorAvatar.indexOf("official-")<0&&p.authorAvatar.indexOf("default-avatar")<0){
    p.authorAvatar="";ch++;} /* 渲染层按authorId生成动漫/Emoji/实拍风头像 */});
  (db.users||[]).forEach(function(u){
   if(u.avatar&&/^assets\//.test(u.avatar)&&u.avatar.indexOf("logo-nexora")<0&&u.avatar.indexOf("official-")<0&&u.avatar.indexOf("default-avatar")<0){u.avatar="";ch++;}});
  if(ch)set("nexcn.localdb",db);
  window.NXA1_SEARCH_ONLY=(db.posts||[]).filter(gated).length;
 }catch(e){}
 /* 首页已渲染的18+幻灯片移除(搜索结果容器不在此列) */
 try{var db2=ls("nexcn.localdb",null);var ids={};
  ((db2&&db2.posts)||[]).forEach(function(p){if(gated(p))ids[p.id]=1;});
  document.querySelectorAll(".videoslide[data-vslide]").forEach(function(s){
   if(ids[s.getAttribute("data-vslide")]&&!s.closest("[data-search-results],.nx-search-results"))s.remove();});
 }catch(e){}
}
window.NXA1_GATED={isGated:gated,migrate:migrate};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",migrate);else migrate();
setInterval(migrate,5000);
})();

/* A10-02 紧急:后台/搜索鬼声根治 + 音画同步收紧。
   规则:页面隐藏/切后台/搜索打开时,全部媒体立即静音暂停;
   任何 play 事件若不在当前激活条,一律当场掐掉(防串音/闹鬼);
   恢复时只播当前条且在 playing 事件才开声,音画同起。 */
(function(){"use strict";
function suspended(){
 return document.hidden||document.visibilityState==="hidden"||
  document.body.classList.contains("nx-search-open")||
  document.body.classList.contains("nx-searching")||
  !!window.__nxAppBackground;
}
function activeVideo(){
 var best=null,bestD=1e9;
 document.querySelectorAll(".videoslide").forEach(function(s){
  var r=s.getBoundingClientRect();
  if(r.bottom<=0||r.top>=innerHeight)return;
  var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
  if(d<bestD){bestD=d;best=s;}});
 return best?best.querySelector("video"):null;
}
function killAll(except){
 document.querySelectorAll("video,audio").forEach(function(v){
  if(v===except||v.srcObject)return;/* 实时流(相机/自拍/扫码)不掐,否则预览冻结黑屏 */
  try{v.muted=true;if(!v.paused)v.pause();}catch(e){}});
}
function enforce(){
 if(window.__NX_SINGLE_PLAYER)return;
 if(suspended()){killAll(null);return;}
 var av=activeVideo();
 document.querySelectorAll("video,audio").forEach(function(v){
  if(v!==av&&!v.srcObject&&!v.paused){try{v.muted=true;v.pause();}catch(e){}}});
}
document.addEventListener("play",function(e){
 if(window.__NX_SINGLE_PLAYER)return;
 var v=e.target;if(!v||!v.tagName||!/^(VIDEO|AUDIO)$/.test(v.tagName))return;
 if(v.srcObject)return;/* 相机实时预览放行 */
 if(suspended()||(v.tagName==="VIDEO"&&v!==activeVideo())){
  try{v.muted=true;v.pause();}catch(_){}return;}
 /* 当前条:先静音等真正出画(playing)再开声,避免声先到/画后到 */
 if(v.tagName==="VIDEO"&&v.readyState<3)v.muted=true;
},true);
document.addEventListener("playing",function(e){
 if(window.__NX_SINGLE_PLAYER)return;
 var v=e.target;if(!v||v.tagName!=="VIDEO")return;
 if(v.srcObject)return;/* 相机实时预览放行,不掐也不被掐 */
 if(suspended()||v!==activeVideo()){try{v.muted=true;v.pause();}catch(_){}return;}
 killAll(v);
 try{v.muted=false;v.removeAttribute("muted");v.volume=1;}catch(_){}
},true);
["visibilitychange","pagehide","blur"].forEach(function(ev){
 document.addEventListener(ev,function(){if(suspended())killAll(null);},true);
 window.addEventListener(ev,function(){if(suspended())killAll(null);},true);});
document.addEventListener("nx-app-background",function(){
 window.__nxAppBackground=true;killAll(null);});
document.addEventListener("nx-app-foreground",function(){
 window.__nxAppBackground=false;enforce();});
/* 搜索开关是body class变化,监听即时掐声,不等巡检 */
new MutationObserver(function(){enforce();})
 .observe(document.body,{attributes:true,attributeFilter:["class"]});
setInterval(enforce,300);
window.NXA1002={suspended:suspended,enforce:enforce,killAll:killAll};
})();

/* A10-07 大陆加载+串音根治:单路播放管理器(最后加载,权威)
   - 全屏只认几何中心一条为active,其余dataset清零/静音/暂停/卸src
   - 带宽只给当前条;当前出画后才给下一条metadata预载
   - 源链:自有服务器媒体代理>gh-proxy.org>gh-proxy.com>ghfast>直连
     (geekertao实测403已删);卡住6.5s才切下一源并记成功源
   - 起播静音,playing且仍为当前条才开声;任何非当前play/volumechange当场掐 */
(function(){"use strict";
var SERVER="https://nexora-api.panpan88565.workers.dev";
var MIRR=["https://gh-proxy.org/","https://gh-proxy.com/","https://ghfast.top/",""];
function base(src){var s=String(src||"");
 MIRR.concat(["https://ghfile.geekertao.top/"]).forEach(function(m){if(m&&s.indexOf(m)===0)s=s.slice(m.length);});
 var mm=s.match(/^https:\/\/nexora-api\.panpan88565\.workers\.dev\/media\/(.+)$/);
 if(mm)s="https://github.com/panpan88565-crypto/nexora-china-app/releases/download/"+mm[1];
 return s;}
function sources(src){var b=base(src);
 if(!/^https:\/\/github\.com\/panpan88565-crypto\/nexora-china-app\/releases\/download\//.test(b))return[b];
 var tail=b.split("/releases/download/")[1];
 var list=MIRR.map(function(m){return m+b;});list.splice(2,0,SERVER+"/media/"+tail);/*A10-11 worker截断降级*/
 try{var pref=Number(sessionStorage.getItem("nexcn.srcPref"));
  if(pref>0&&pref<list.length)list.unshift(list.splice(pref,1)[0]);}catch(e){}
 return list;}
function suspended(){return document.hidden||window.__nxAppBackground||
 document.body.classList.contains("nx-search-open")||document.body.classList.contains("nx-searching");}
function slides(){return [].slice.call(document.querySelectorAll("#videoFeed .videoslide"));}
function activeSlide(){var best=null,bd=1e9;
 slides().forEach(function(s){var r=s.getBoundingClientRect();
  if(r.bottom<=0||r.top>=innerHeight)return;
  var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
  if(d<bd){bd=d;best=s;}});return best;}
function kill(v){if(v.srcObject)return;/* 实时流(相机/自拍/扫码)不掐,否则预览冻结黑屏 */
 try{v.muted=true;v.volume=0;if(!v.paused)v.pause();}catch(e){}}
function attach(v,preload){
 var raw=v.dataset.nxSrc||v.getAttribute("src")||v.currentSrc||"";
 if(!raw)return;
 if(!v.dataset.nxSrc)v.dataset.nxSrc=base(raw);
 var list=sources(v.dataset.nxSrc);
 var idx=Math.min(Number(v.dataset.nxSrcIdx||0),list.length-1);
 v.preload=preload;
 if(v.getAttribute("src")!==list[idx]){v.src=list[idx];}
}
function detach(v){kill(v);v.preload="none";
 if(v.getAttribute("src")){if(!v.dataset.nxSrc)v.dataset.nxSrc=base(v.getAttribute("src"));
  v.removeAttribute("src");try{v.load();}catch(e){}}}
var lastActive=null,lastProgress=0,lastTime=-1;
function manage(){
 if(window.__NX_SINGLE_PLAYER)return;
 var act=suspended()?null:activeSlide();
 var all=slides(),ai=all.indexOf(act);
 all.forEach(function(s,i){var v=s.querySelector("video");if(!v)return;
  s.dataset.nxActive=(s===act)?"1":"0";
  if(s===act){attach(v,"auto");
   if(v.paused&&s.dataset.nxUserPaused!=="1"){
    v.muted=true;var p=v.play();if(p&&p.catch)p.catch(function(){});}}
  else if(i===ai+1&&act){var av=act.querySelector("video");
   /* 当前条没出画前不抢带宽;出画后下一条只预载metadata且强制静音 */
   if(av&&av.readyState>=3){attach(v,"metadata");kill(v);}
   else detach(v);}
  else detach(v);});
 if(act!==lastActive){lastActive=act;lastProgress=Date.now();lastTime=-1;}
 if(act){var v=act.querySelector("video");
  if(v){if(Math.abs(v.currentTime-lastTime)>0.2){lastTime=v.currentTime;lastProgress=Date.now();}
   var bufferedAhead=0;
   try{if(v.buffered.length)bufferedAhead=v.buffered.end(v.buffered.length-1)-v.currentTime;}catch(e){}
   if(Date.now()-lastProgress>(v.readyState<2?3500:6500)&&bufferedAhead<1){
    lastProgress=Date.now();
    var list=sources(v.dataset.nxSrc||v.src);
    var idx=(Number(v.dataset.nxSrcIdx||0)+1)%list.length;
    v.dataset.nxSrcIdx=idx;var t=v.currentTime||0;
    v.muted=true;v.src=list[idx];v.load();
    v.addEventListener("loadedmetadata",function once(){
     v.removeEventListener("loadedmetadata",once);
     try{if(t>0.25)v.currentTime=t;}catch(e){}
     var p=v.play();if(p&&p.catch)p.catch(function(){});});}}}
}
document.addEventListener("play",function(e){if(window.__NX_SINGLE_PLAYER)return;var v=e.target;
 if(!v||!/^(VIDEO|AUDIO)$/.test(v.tagName||""))return;
 var act=activeSlide(),av=act&&act.querySelector("video");
 if(suspended()||v!==av){kill(v);return;}
 v.muted=true; /* 等playing再开声,音画同起 */
},true);
document.addEventListener("playing",function(e){if(window.__NX_SINGLE_PLAYER)return;var v=e.target;
 if(!v||v.tagName!=="VIDEO")return;
 var act=activeSlide(),av=act&&act.querySelector("video");
 if(suspended()||v!==av){kill(v);return;}
 document.querySelectorAll("video,audio").forEach(function(o){if(o!==v)kill(o);});
 try{sessionStorage.setItem("nexcn.srcPref",String(v.dataset.nxSrcIdx||0));}catch(_){}
 try{v.muted=false;v.removeAttribute("muted");v.volume=1;}catch(_){}
 lastProgress=Date.now();
},true);
document.addEventListener("volumechange",function(e){if(window.__NX_SINGLE_PLAYER)return;var v=e.target;
 if(!v||!/^(VIDEO|AUDIO)$/.test(v.tagName||""))return;
 var act=activeSlide(),av=act&&act.querySelector("video");
 if((suspended()||v!==av)&&!v.muted)kill(v);
},true);
var ticking=false;
function schedule(){if(ticking)return;ticking=true;
 requestAnimationFrame(function(){ticking=false;manage();});}
document.addEventListener("scroll",schedule,true);
new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
setInterval(manage,500);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",manage);else manage();
window.NXA1007={manage:manage,sources:sources,activeSlide:activeSlide};
})();

/* A10-09 搜索/主页真实封面:清单无coverUrl,卡片不再直连GitHub取帧(大陆必挂成灰播放占位);
   可见卡片才经自有服务器/media代理懒加载,定格0.8秒帧作封面。 */
(function(){
"use strict";
function proxy(url){var tail=String(url||"").split("/releases/download/")[1];
 return tail?"https://gh-proxy.org/https://github.com/panpan88565-crypto/nexora-china-app/releases/download/"+tail:url;}
function coverSources(url){
 var tail=String(url||"").split("/releases/download/")[1];
 if(!tail)return[url];
 var gh="https://github.com/panpan88565-crypto/nexora-china-app/releases/download/"+tail;
 return["https://gh-proxy.org/"+gh,"https://gh-proxy.com/"+gh,
  "https://nexora-api.panpan88565.workers.dev/media/"+tail,
  "https://ghfast.top/"+gh,gh];}
function load(v){
 if(v.dataset.nxCoverDone)return;v.dataset.nxCoverDone="1";
 if(v.getAttribute("poster"))return;
 var list=coverSources(v.dataset.nxCover),idx=0,timer=null,done=false;
 function fail(){if(done)return;
  if(idx<list.length-1){idx++;trySrc();}
  else{v.classList.add("nx-cover-failed");}}
 function trySrc(){
  clearTimeout(timer);
  timer=setTimeout(function(){if(!done&&v.readyState<2)fail();},7000);
  v.preload="auto";v.muted=true;v.playsInline=true;
  v.src=list[idx]+"#t=0.8";try{v.load();}catch(e){fail();}}
 v.addEventListener("loadeddata",function(){
  try{if(v.currentTime<0.5)v.currentTime=Math.min(0.8,(v.duration||2)/3);}catch(e){}
 });
 v.addEventListener("seeked",function(){
  done=true;clearTimeout(timer);try{v.pause();}catch(e){}
  v.classList.remove("nx-cover-failed");v.classList.add("nx-cover-loaded");});
 v.addEventListener("error",fail);
 trySrc();
}
var io=("IntersectionObserver" in window)?new IntersectionObserver(function(es){
 es.forEach(function(e){if(e.isIntersecting){io.unobserve(e.target);load(e.target);}});
},{rootMargin:"300px"}):null;
function bind(){document.querySelectorAll("video[data-nx-cover]:not([data-nx-cover-bound])")
 .forEach(function(v){v.dataset.nxCoverBound="1";if(io)io.observe(v);else load(v);});}
new MutationObserver(function(){bind();}).observe(document.documentElement,{childList:true,subtree:true});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bind);else bind();
window.NX_COVER={bind:bind,proxy:proxy};
})();
/* 封面图404(未上传前)回退定格帧 */
document.addEventListener("error",function(e){var img=e.target;
 if(!img||img.tagName!=="IMG"||!img.dataset.nxCoverFallback)return;
 /* 封面jpg先换镜像重试(gh-proxy.org->.com->worker->直连),全挂才回退视频帧 */
 var src=img.getAttribute("src")||"";
 var tail=src.split("/releases/download/")[1];
 if(tail&&img.dataset.nxCoverRetry!=="done"){
  var gh="https://github.com/panpan88565-crypto/nexora-china-app/releases/download/"+tail;
  var chain=["https://gh-proxy.org/"+gh,"https://gh-proxy.com/"+gh,
   "https://nexora-api.panpan88565.workers.dev/media/"+tail,gh];
  var cur=chain.indexOf(src);
  if(cur>=0&&cur<chain.length-1){img.src=chain[cur+1];return;}
  img.dataset.nxCoverRetry="done";}
 var v=document.createElement("video");v.muted=true;v.playsInline=true;
 v.dataset.nxCover=img.dataset.nxCoverFallback;v.className="nx-cover-img";
 img.replaceWith(v);if(window.NX_COVER)NX_COVER.bind();},true);

/* ===== 单播放器权威(2026-12-15 音画不同步根治) =====
   病根:此前 social观察器/v41714 scan700/a1 audioFix600/A10-02 enforce300/
   A10-07 manage500 五套管理器同时 play/pause/mute/unmute,且 v41714 与
   A10-07 各自独立切镜像+seek恢复进度,双路重载使声音与画面错位、串音。
   本模块为唯一权威(其余已全部让位,见 __NX_SINGLE_PLAYER 守卫):
   - 几何中心一条为 active:唯一带 src 播放并开声;下一条仅 metadata
     预载(静音暂停,不抢带宽);其余卸 src。
   - 起播/切源/seek 全程静音,playing(真出画)才开声:声画同起。
   - waiting/stalled 立即静音:画面冻结时声音不许独自往前跑。
   - 漂移纠正:rVFC 监测出帧;currentTime 在走但 >700ms 无新帧
     (WebView 音频时钟跑、画面卡住)= 静音暂停→seek 回当前点→
     seeked 后重播,playing 再开声,把音画重新锁回同一时钟。
   - 切源仅硬卡死(4s 无进度且缓冲<0.5s)时,单链顺序切,seek-then-play。
   - 后台/搜索/隐藏:除用户显式后台音频外全静音暂停,play 事件当场掐,
     杜绝幽灵音频;回前台只恢复 active 一条。 */
(function(){"use strict";
window.__NX_SINGLE_PLAYER=true;
var SERVER="https://nexora-api.panpan88565.workers.dev";
var MIRR=["https://gh-proxy.org/","https://gh-proxy.com/","https://ghfast.top/",""];
function base(src){var s=String(src||"");
 MIRR.concat(["https://ghfile.geekertao.top/"]).forEach(function(m){if(m&&s.indexOf(m)===0)s=s.slice(m.length);});
 var mm=s.match(/^https:\/\/nexora-api\.panpan88565\.workers\.dev\/media\/(.+)$/);
 if(mm)s="https://github.com/panpan88565-crypto/nexora-china-app/releases/download/"+mm[1];
 return s;}
function sources(src){var b=base(src);
 if(!/^https:\/\/github\.com\/panpan88565-crypto\/nexora-china-app\/releases\/download\//.test(b))return[b];
 var tail=b.split("/releases/download/")[1];
 var list=MIRR.map(function(m){return m+b;});list.splice(2,0,SERVER+"/media/"+tail);
 try{var pref=Number(sessionStorage.getItem("nexcn.srcPref"));
  if(pref>0&&pref<list.length)list.unshift(list.splice(pref,1)[0]);}catch(e){}
 return list;}
function bgAudioOn(){try{var s=JSON.parse(localStorage.getItem("nexcn.playback")||"{}");
 return !!s.bgAudio;}catch(e){return false;}}
function suspended(){return document.hidden||window.__nxAppBackground||
 document.body.classList.contains("nx-search-open")||
 document.body.classList.contains("nx-searching");}
function slides(){return [].slice.call(document.querySelectorAll("#videoFeed .videoslide"));}
function activeSlide(){var best=null,bd=1e9;
 slides().forEach(function(s){var r=s.getBoundingClientRect();
  if(r.bottom<=0||r.top>=innerHeight)return;
  var d=Math.abs((r.top+r.bottom)/2-innerHeight/2);
  if(d<bd){bd=d;best=s;}});return best;}
function kill(v){if(!v||v.srcObject)return;
 try{v.muted=true;if(!v.paused)v.pause();}catch(e){}}
function attach(v,preload){
 var raw=v.dataset.nxSrc||v.getAttribute("src")||v.currentSrc||"";
 if(!raw)return false;
 if(!v.dataset.nxSrc)v.dataset.nxSrc=base(raw);
 var list=sources(v.dataset.nxSrc);
 var idx=Math.min(Number(v.dataset.nxSrcIdx||0),list.length-1);
 v.preload=preload;
 if(v.getAttribute("src")!==list[idx]){v.muted=true;v.src=list[idx];}
 return true;}
function detach(v){kill(v);v.preload="none";
 if(v.getAttribute("src")){if(!v.dataset.nxSrc)v.dataset.nxSrc=base(v.getAttribute("src"));
  v.removeAttribute("src");try{v.load();}catch(e){}}}
var cur=null,lastProgress=0,lastTime=-1,lastFrame=0,resyncing=false;
function watchFrames(v){
 if(v._nxRvfc||!v.requestVideoFrameCallback)return;v._nxRvfc=1;
 var cb=function(){if(v===cur)lastFrame=Date.now();
  try{v.requestVideoFrameCallback(cb);}catch(e){v._nxRvfc=0;}};
 try{v.requestVideoFrameCallback(cb);}catch(e){v._nxRvfc=0;}}
function playMuted(v){v.muted=true;
 var p=v.play();if(p&&p.catch)p.catch(function(){});}
function resync(v,why){
 if(!v||resyncing||v!==cur||suspended())return;resyncing=true;
 var t=v.currentTime||0;
 try{v.muted=true;v.pause();}catch(e){}
 var done=false;
 function go(){if(done)return;done=true;resyncing=false;
  v.removeEventListener("seeked",go);
  if(v===cur&&!suspended())playMuted(v);}
 v.addEventListener("seeked",go);
 try{v.currentTime=Math.max(0,t);}catch(e){go();return;}
 setTimeout(go,900);
 window.__NX_RESYNC_COUNT=(window.__NX_RESYNC_COUNT||0)+1;
 window.__NX_RESYNC_WHY=why;}
function switchSource(v){
 var list=sources(v.dataset.nxSrc||v.src);if(list.length<2)return;
 var idx=(Number(v.dataset.nxSrcIdx||0)+1)%list.length;
 v.dataset.nxSrcIdx=idx;var t=v.currentTime||0;
 v.muted=true;try{v.pause();}catch(e){}
 v.src=list[idx];v.load();lastProgress=Date.now();lastTime=-1;
 v.addEventListener("loadedmetadata",function once(){
  v.removeEventListener("loadedmetadata",once);
  if(v!==cur||suspended())return;
  if(t>0.25){var done=false;
   function go(){if(done)return;done=true;v.removeEventListener("seeked",go);
    if(v===cur&&!suspended())playMuted(v);}
   v.addEventListener("seeked",go);
   try{v.currentTime=t;}catch(e){go();return;}
   setTimeout(go,1200);}
  else playMuted(v);});}
function manage(){
 var act=suspended()?null:activeSlide();
 var all=slides(),ai=all.indexOf(act);
 var av=act?act.querySelector("video"):null;
 if(av!==cur){cur=av;lastProgress=Date.now();lastTime=-1;lastFrame=Date.now();resyncing=false;}
 all.forEach(function(s,i){var v=s.querySelector("video");if(!v)return;
  s.dataset.nxActive=(s===act)?"1":"0";
  if(s===act){watchFrames(v);attach(v,"auto");
   if(v.paused&&s.dataset.nxUserPaused!=="1"&&!resyncing)playMuted(v);}
  else if(i===ai+1&&act&&av&&av.readyState>=3){
   /* 当前条出画后下一条才 metadata 预载,强制静音暂停不抢带宽 */
   attach(v,"metadata");kill(v);}
  else detach(v);});
 /* 非信息流媒体(详情/动态卡)不许与当前条同时出声 */
 document.querySelectorAll("video,audio").forEach(function(v){
  if(v!==av&&!v.srcObject&&!v.closest("#videoFeed")&&!v.paused&&!v.muted)kill(v);});
 if(!av||suspended())return;
 var now=Date.now();
 if(Math.abs(av.currentTime-lastTime)>0.15){lastTime=av.currentTime;lastProgress=now;}
 var bufferedAhead=0;
 try{if(av.buffered.length)bufferedAhead=av.buffered.end(av.buffered.length-1)-av.currentTime;}catch(e){}
 /* 漂移:时钟在走、无新帧>700ms 且非缓冲等待 -> 重锁音画 */
 if(!av.paused&&av.readyState>=3&&av.requestVideoFrameCallback&&
    now-lastFrame>700&&now-lastProgress<700&&bufferedAhead>0.5){
  lastFrame=now;resync(av,"frame-stall");return;}
 /* 硬卡死切源(唯一切源路径) */
 if(now-lastProgress>4000&&bufferedAhead<0.5&&
    act.dataset.nxUserPaused!=="1"){lastProgress=now;switchSource(av);}
}
document.addEventListener("play",function(e){var v=e.target;
 if(!v||!/^(VIDEO|AUDIO)$/.test(v.tagName||"")||v.srcObject)return;
 if(suspended()&&!(bgAudioOn()&&v===cur)){kill(v);return;}
 if(v.tagName==="VIDEO"&&v.closest("#videoFeed")&&v!==cur){kill(v);return;}
 if(v===cur)v.muted=true;/* 等 playing 真出画再开声 */
},true);
document.addEventListener("playing",function(e){var v=e.target;
 if(!v||v.tagName!=="VIDEO"||v.srcObject)return;
 if(suspended()&&!bgAudioOn()){kill(v);return;}
 if(v.closest("#videoFeed")&&v!==cur){kill(v);return;}
 if(v===cur){lastFrame=Date.now();lastProgress=Date.now();
  document.querySelectorAll("video,audio").forEach(function(o){if(o!==v)kill(o);});
  try{sessionStorage.setItem("nexcn.srcPref",String(v.dataset.nxSrcIdx||0));}catch(_){}
  try{v.muted=false;v.removeAttribute("muted");v.volume=1;}catch(_){}}
},true);
["waiting","stalled"].forEach(function(ev){
 document.addEventListener(ev,function(e){var v=e.target;
  if(v===cur)try{v.muted=true;}catch(_){}},true);});
document.addEventListener("volumechange",function(e){var v=e.target;
 if(!v||!/^(VIDEO|AUDIO)$/.test(v.tagName||"")||v.srcObject)return;
 if((suspended()||(v.closest("#videoFeed")&&v!==cur))&&!v.muted)kill(v);
},true);
function killAll(){document.querySelectorAll("video,audio").forEach(function(v){
 if(bgAudioOn()&&v===cur&&!document.body.classList.contains("nx-search-open")&&
    !document.body.classList.contains("nx-searching"))return;
 kill(v);});}
["visibilitychange","pagehide"].forEach(function(ev){
 document.addEventListener(ev,function(){if(suspended())killAll();else manage();},true);});
document.addEventListener("nx-app-background",function(){
 window.__nxAppBackground=true;killAll();});
document.addEventListener("nx-app-foreground",function(){
 window.__nxAppBackground=false;manage();});
new MutationObserver(function(){if(suspended())killAll();})
 .observe(document.body,{attributes:true,attributeFilter:["class"]});
var ticking=false;
function schedule(){if(ticking)return;ticking=true;
 requestAnimationFrame(function(){ticking=false;manage();});}
document.addEventListener("scroll",schedule,true);
new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
setInterval(manage,400);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",manage);else manage();
window.NX_SINGLE_PLAYER={manage:manage,resync:resync,current:function(){return cur;},
 sources:sources,activeSlide:activeSlide};
})();
