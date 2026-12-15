// 奈索拉中国版 4.13.0：朋友页限时日常（照用户截图）+ 主页编辑入口去重。
// 2026-12-15 对齐抖音限时日常参考图：全屏沉浸、右栏只留头像/红心/评论/分享/拍同款、
// 不显示计数与收藏星、无「已看完」胶囊、4 个快捷反应、生活化文案、官方图文公告卡不进朋友日常。
// 同日补刀：只展示有真实媒体的帖，无真实媒体的文字/公告帖直接过滤，
// 无真实媒体走空状态，不拿推荐冒充。
// 私信/快捷反应走真实 messages/send；拍同款开相机。
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
var esc=function(s){return String(s==null?"":s).replace(/[&<>\"']/g,function(c){
 return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
function toast(m){if(window.NX_TOAST)window.NX_TOAST(m);}
function ago(at){var s=Math.max(0,(Date.now()-Number(at||Date.now()))/1000);
 if(s<3600)return Math.max(1,Math.floor(s/60))+"分钟前";
 if(s<86400)return Math.floor(s/3600)+"小时前";
 return Math.floor(s/86400)+"天前";}
/* 真实媒体判定：本地素材路径不算媒体，绝不兜底海报。 */
function isBadMediaPath(s){
 var v=String(s||"").trim();if(!v)return true;
 try{v=decodeURIComponent(v);}catch(e){}
 return /^assets\//i.test(v)||v.indexOf("离线图册")>=0||/assets\/pack\//i.test(v);}
function isDirectVideo(u){
 return /^idb:/i.test(String(u||""))||/^data:video\//i.test(String(u||""))||
  /\.(mp4|m4v|mov|webm)(\?|#|$)/i.test(String(u||""));}
function realVideoOf(p){
 if(!p||!isDirectVideo(p.videoUrl))return "";
 if(isBadMediaPath(p.videoUrl))return "";
 return p.videoUrl;}
function realImageOf(p){
 var cands=((p&&p.images)||[]).concat(p&&p.cover?[p.cover]:[]);
 for(var i=0;i<cands.length;i++){
  if(cands[i]&&!isBadMediaPath(cands[i]))return cands[i];}
 return "";}
function hasRealMedia(p){return !!(realVideoOf(p)||realImageOf(p));}
function mediaOf(p){
 return{img:realImageOf(p),vid:realVideoOf(p)};}
function ava(p){
 if(p.authorAvatar)return "<img src='"+esc(p.authorAvatar)+"' alt=''>";
 return esc(String(p.author||"奈").slice(0,1));}
/* 官方图文公告卡不冒充朋友日常：只滤无真实视频、且带官方卡标记的图文帖
   (officialWork / 更新公告)；官方视频日常与真人帖一律保留。 */
function isOfficialCard(p){
 if(realVideoOf(p))return false; /* 官方/真人视频日常一律保留 */
 var media=[p.cover||""].concat(p.images||[]).join(" ");
 return !!p.officialWork||!!p.updateNoticeVersion;}
/* 文案行用生活化文案：优先 text(去掉话题串)，与 title 重复时取短的 title；
   都没有才回退 #话题。 */
function captionOf(p){
 var clean=function(s){return String(s||"").replace(/#[^\s#]+/g," ")
  .replace(/\s+/g," ").trim();};
 var text=clean(p.text),title=clean(p.title);
 var cap="";
 if(text&&title&&text.indexOf(title)===0)cap=title;
 else if(text){
  var first=text.split(/[。！？!?]/)[0].trim();
  cap=first.length>=4?first:text;}
 else cap=title;
 if(!cap&&p.topic)cap="#"+String(p.topic).replace(/^#/,"");
 return cap||"限时日常";}
var loaded=false;
async function loadFriends(){
 var page=$("page-groups");if(!page||loaded)return;loaded=true;
 var old=$("nxFriends");if(old)old.remove();
 var box=document.createElement("div");box.className="nx-friends";box.id="nxFriends";
 box.innerHTML="<div class='nx-friends-empty'>正在加载朋友的限时日常…</div>";
 page.insertBefore(box,page.firstChild);
 var community=page.querySelector(".card");if(community)community.hidden=true;
 var posts=[];
 try{
  var api=window.NEXORA_APP&&window.NEXORA_APP.api;
  /* 朋友=已关注账号(关注了就算朋友,不必互关):只显示已关注者的日常,
     官方/种子不自动填充,没关注就空状态,不拿推荐冒充朋友作品 */
  var r=await api("/api/posts?sort=following");
  /* 只留有真实媒体的朋友日常：无媒体文字/公告帖、本地素材帖直接过滤，
     过滤后为空走下面空状态，不兜底图册、不拿推荐冒充 */
  posts=(r.posts||[]).filter(function(p){
   return hasRealMedia(p)&&!isOfficialCard(p);});
 }catch(e){}
 posts=posts.slice(0,12);
 if(!posts.length){
  box.innerHTML="<div class='nx-friends-empty nx-friends-none'>"+
   "<div class='nx-friends-none-ic'>👥</div>"+
   "<h3>还没有朋友的限时日常</h3>"+
   "<p>关注了就算朋友。关注喜欢的作者后，他们的限时日常会出现在这里。</p>"+
   "<div class='nx-friends-none-btns'>"+
   "<button type='button' data-fr='empty-explore'>去发现看看</button>"+
   "<button type='button' class='ghost' data-fr='empty-feed'>去推荐关注</button>"+
   "</div></div>";
  box.addEventListener("click",function(e){
   var b=e.target.closest("[data-fr]");if(!b)return;
   var tab=b.dataset.fr==="empty-explore"?"explore":"feed";
   var t=document.querySelector('#tabs [data-tab="'+tab+'"]');if(t)t.click();
   loaded=false;});
  return;}
 var me=window.NEXORA_APP&&window.NEXORA_APP.getMe?window.NEXORA_APP.getMe():null;
 var selfAva=(window.NEXORA_APP&&window.NEXORA_APP.avatarHtml&&me)?window.NEXORA_APP.avatarHtml(me,56)
  :esc(String((me&&me.name)||"我").slice(0,1));
 box.innerHTML=
  "<div class='nx-friend-top'>"+
   "<button type='button' class='nx-friend-self' data-fr='self' aria-label='发限时日常'>"+selfAva+"<i>+</i></button>"+
   "<button type='button' class='nx-friend-pill' data-fr='mode'>限时日常<span>▾</span></button>"+
   "<button type='button' class='nx-friend-people' data-fr='community' aria-label='朋友与社区'>👥</button></div>"+
  "<div class='nx-friends-scroll'>"+posts.map(function(p,i){
   var m=mediaOf(p);
   var caption=captionOf(p);
   return "<article class='nx-friend-slide' data-post='"+esc(p.id)+"' data-author='"+esc(p.authorId||"")+"' data-name='"+esc(p.author||"朋友")+"'>"+
    "<div class='nx-friend-media'>"+
     (m.vid?"<video src='"+esc(m.vid)+"'"+(m.img?" poster='"+esc(m.img)+"'":"")+" loop playsinline preload='metadata'></video>"
           :"<img src='"+esc(m.img)+"' alt='朋友的限时日常'>")+
     "<div class='nx-friend-rail'>"+
      "<button type='button' data-fr='author' aria-label='作者主页'><span class='nx-friend-authorava'>"+ava(p)+"</span></button>"+
      "<button type='button' class='heart"+((me&&(p.likes||[]).indexOf(me.id)>=0)?" on":"")+"' data-fr='like' aria-label='喜欢'><span class='ic'>"+(window.NX46?window.NX46.icon("heart"):"♥")+"</span></button>"+
      "<button type='button' data-fr='comment' aria-label='评论'><span class='ic'>"+(window.NX46?window.NX46.icon("comment"):"💬")+"</span></button>"+
      "<button type='button' data-fr='share' aria-label='分享'><span class='ic'>"+(window.NX46?window.NX46.icon("share"):"↪")+"</span></button>"+
     "</div></div>"+
    "<div class='nx-friend-bottom'>"+
     "<div class='nx-friend-meta'><span>@"+esc(p.author||"朋友")+"</span>"+
      "<span class='nx-friend-tag'>限时日常</span><span class='nx-friend-time'>· "+ago(p.at)+"</span></div>"+
     "<div class='nx-friend-topic'>"+esc(caption)+"</div>"+
     "<div class='nx-friend-actions'>"+
      "<button type='button' class='nx-friend-dm' data-fr='dm'>➤ 私信 "+esc(String(p.author||"朋友").slice(0,6))+"…</button>"+
      ["👍","🤩","😂","😼"].map(function(e){
       return "<button type='button' class='nx-friend-react' data-fr='react' data-emoji='"+e+"' aria-label='快捷反应 "+e+"'>"+e+"</button>";}).join("")+
     "</div>"+
     "<button type='button' class='nx-friend-same' data-fr='same' style='--same:"+
      (m.img?"url("+JSON.stringify(m.img)+")":"linear-gradient(135deg,#fe2c55,#7b2ff7)")+"'>拍同款</button>"+
     "<div class='nx-friend-progress'><i style='width:"+Math.round((i+1)/posts.length*100)+"%'></i></div>"+
    "</div></article>";}).join("")+"</div>";
 var scroller=box.querySelector(".nx-friends-scroll");
 function playVisible(){
  Array.prototype.forEach.call(box.querySelectorAll("video"),function(v){
   var r=v.getBoundingClientRect(),br=box.getBoundingClientRect();
   if(r.bottom>br.top+80&&r.top<br.bottom-80){v.play().catch(function(){});}else v.pause();});}
 scroller.addEventListener("scroll",function(){clearTimeout(scroller._t);scroller._t=setTimeout(playVisible,120);});
 setTimeout(playVisible,300);
 box.addEventListener("click",async function(e){
  var b=e.target.closest("[data-fr]");if(!b)return;
  var slide=b.closest(".nx-friend-slide");
  var api=window.NEXORA_APP&&window.NEXORA_APP.api;
  var a=b.dataset.fr;
  if(a==="self"||a==="same"){
   if(window.NX411&&window.NX411.openCamera)window.NX411.openCamera();
   else toast("打开相机拍限时日常");return;}
  if(a==="mode"){toast("限时日常 · 朋友近期作品");return;}
  if(a==="community"){
   if(community){community.hidden=!community.hidden;
    if(!community.hidden)community.scrollIntoView({behavior:"smooth"});}
   return;}
  if(!slide)return;
  var pid=slide.dataset.post,aid=slide.dataset.author,name=slide.dataset.name;
  try{
   if(a==="like"){await api("/api/posts/like","POST",{postId:pid});
    b.classList.toggle("on");toast(b.classList.contains("on")?"已喜欢 ♥":"已取消喜欢");}
   else if(a==="share"){await api("/api/posts/share","POST",{postId:pid});toast("已分享");}
   else if(a==="comment"){
    var t=await NX_DIALOG.promptSheet("评论 @"+name,"",{placeholder:"说点什么…"});if(t&&t.trim()){
     await api("/api/posts/comment","POST",{postId:pid,text:t.trim()});toast("评论已发送");}}
   else if(a==="dm"||a==="react"){
    var dmId=(!aid||aid==="admin"||aid==="nexora-official")?"assistant":aid;
    var dmName=dmId==="assistant"?"奈索拉小助手":name;
    if(a==="react"){b.classList.add("on");
     var rr=await api("/api/messages/send","POST",{to:dmId,text:b.dataset.emoji});
     toast(rr&&rr.transferred?"已转交官方小助手":"已发送 "+b.dataset.emoji);return;}
    if(window.NEXORA_APP&&window.NEXORA_APP.setChatWith)
     window.NEXORA_APP.setChatWith({id:dmId,name:dmName,avatar:"",username:"",status:dmId==="assistant"?"在线 · 官方AI助理，有应必答":""});
    var tab=document.querySelector('#tabs [data-tab="chat"]');if(tab)tab.click();
    if(window.NEXORA_APP&&window.NEXORA_APP.loadChat)window.NEXORA_APP.loadChat();}
   else if(a==="author"){
    if(window.NEXORA_APP&&window.NEXORA_APP.openUserProfile&&aid)
     window.NEXORA_APP.openUserProfile(aid);}
  }catch(err){toast(err.message||"操作失败，请先登录");}
 });
}
document.addEventListener("click",function(e){
 var t=e.target.closest&&e.target.closest('#tabs [data-tab="groups"]');
 if(t){loaded=false;setTimeout(loadFriends,60);}
 /* 编辑主页是唯一入口：点开/收起编辑表单（多余的编辑资料行已删） */
 var ed=e.target.closest&&e.target.closest("[data-ui-action='edit-profile']");
 if(ed){var f=$("profileForm");if(f){f.hidden=!f.hidden;
  if(!f.hidden){f.scrollIntoView({behavior:"smooth",block:"center"});
   var n=$("pfName");if(n)setTimeout(function(){n.focus();},250);}}}
});
window.NX413={loadFriends:loadFriends,version:"4.13.0",
 hasRealMedia:hasRealMedia,mediaOf:mediaOf,isOfficialCard:isOfficialCard};
})();
