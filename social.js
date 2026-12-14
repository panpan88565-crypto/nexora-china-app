// 奈索拉 NEXORA 中国版 3.0：推荐/关注/视频三频道、热搜九分类、话题页、群聊通知、个人主页、资源管理器；审核/奖惩/推流/热榜每小时保留。社交为主、天气辅助。
// 主流短视频式用户协议（同意后才能邮箱验证/注册）+ 官方AI助理有应必答 + 地区反复验证（IP/时区/电话卡/设备位置）。
// Region gate (overseas edition): IP country + timezone + optional GPS, scored.
// 分区：地区信号核验；误判走通行码/申诉。
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
var esc=function(s){return String(s==null?"":s).replace(/[&<>\"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
var store={get:function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}},
 set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
var API_BASE=store.get("nexcn.server","")||(location.protocol.indexOf("http")===0?location.origin:"");
var token=store.get("nexcn.token",""),me=store.get("nexcn.me",null),online=false;
var authMode="login",captcha={cid:"",q:""},captchaAnswer=null,captchaRounds=3,captchaEmail="",enginePref=store.get("nexcn.engine","auto"),geo=null;
var AGREEMENT_VERSION="cn-2026-12-13";
/* 4.11 超级管理员只有两人：机主本人（QQ邮箱）与官方号（Gmail/官方AI助理），其他普通用户 */
var SUPER_ADMIN_EMAILS=["2283132244@qq.com","panpan88565@gmail.com"];
function isSuperAdminEmail(e){return SUPER_ADMIN_EMAILS.indexOf(String(e||"").trim().toLowerCase())>=0;}
var authStarted=false;
function regionOwnerExempt(email){return isSuperAdminEmail(email||(me&&me.email)||"");}
var authStarted=false;
function regionOwnerExempt(email){return isSuperAdminEmail(email||(me&&me.email)||"");}
var authStarted=false;
function regionOwnerExempt(email){return isSuperAdminEmail(email||(me&&me.email)||"");}
var authStarted=false;
function regionOwnerExempt(email){return isSuperAdminEmail(email||(me&&me.email)||"");}
function applySuperAdminRoles(db){db.users.forEach(function(u){if(u.bot)return;
 if(isSuperAdminEmail(u.email)){u.role="admin";u.verify=null;}
 else if(u.role==="admin"){u.role="user";if(u.verify&&u.verify.type==="red")u.verify=null;}});}
var signals={ipCountry:"",tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||""),lang:navigator.language||"",gpsMainland:null,simCountry:""};
try{ if(window.NexoraNative&&window.NexoraNative.getSimInfo){ var _sim=JSON.parse(window.NexoraNative.getSimInfo()||"{}");
  if(_sim.simCountry)signals.simCountry=String(_sim.simCountry).toUpperCase(); } }catch(e){}
var MOD=window.NEXORA_MODERATION;
var V3=window.NEXORA_V3;
function contentBlocked(t){var r=MOD.scan(t);return r.action==="block"?(r.hits[0]||{}).word:null;}
function regionVerdict(){var main=0,over=0;
 if(signals.ipCountry==="CN")main+=60;else if(signals.ipCountry)over+=60;
 if(signals.simCountry==="CN")main+=40;else if(signals.simCountry)over+=40;
 if(signals.gpsMainland===true)main+=60;else if(signals.gpsMainland===false)over+=60;
 if(signals.tz==="Asia/Shanghai"||signals.tz==="Asia/Urumqi")main+=20;else if(signals.tz)over+=20;
 if(signals.lang==="zh-CN")main+=5;
 return{mainlandScore:main,overseasScore:over,blocked:over>=60&&main<60};}
var chatWith=null,chatTimer=null,feedSort="recommend",viewedPosts={};
var homeChannel="video",hotCategory="china",searchType="all",profileTab="works",msgTab="dm";
var groupChatWith=null,localImages=[],localImageFiles=[],localVideoFile=null,localVideoData="",profileCache=null,videoObserver=null,lastSyncAt=store.get("nexcn.lastSync",0);
function badge(v){if(!v)return"";var t=v.type==="red"?"🔴 红V · 官方/管理员":v.type==="yellow"?"🟡 黄V · "+(v.label||"职业认证"):"🔵 蓝V · "+(v.label||"企业认证");
 return ' <span class="badge '+esc(v.type)+'" title="'+esc(t)+'">V</span>';}
/* 账号健康分（内部字段 creditScore）：90+优秀 / 75-89良好 / 60-74中等 / 60以下一般 */
function healthLevel(c){c=c==null?100:c;return c>=90?"优秀":c>=75?"良好":c>=60?"中等":"一般";}
function healthChip(u){var c=(u&&u.creditScore!=null)?u.creditScore:100;var lv=healthLevel(c);
 var cls=lv==="优秀"?"excellent":lv==="良好"?"good":lv==="中等"?"mid":"low";
 return "<span class='nx-infochip nx-health nx-health-"+cls+"'>健康分 "+c+" · "+lv+"</span>";}
function resetChip(u){return (u&&(u.accountReset||u.followLock))
 ?"<span class='nx-infochip nx-reset-chip'>账号已被重置</span>":"";}
function ipRegionLabel(u){var OFF={"nexora-official":"中国香港","bot-lily":"中国台湾","bot-jingxuan":"中国澳门","bot-shanhai":"中国台湾","bot-shijing":"广东","bot-yuanshan":"中国香港","assistant":"中国香港"};if(u&&OFF[u.id])return OFF[u.id];
 var r=(u&&u.ipRegion)||"";
 r={"台湾":"中国台湾","香港":"中国香港","澳门":"中国澳门"}[r]||r;
 if(r)return r;
 var P=["北京","天津","上海","重庆","河北","山西","辽宁","吉林","黑龙江","江苏","浙江","安徽","福建","江西","山东","河南","湖北","湖南","广东","海南","四川","贵州","云南","陕西","甘肃","青海","中国台湾","内蒙古","广西","西藏","宁夏","新疆","中国香港","中国澳门"];
 var id=String((u&&u.id)||"nx"),h=0;for(var i=0;i<id.length;i++)h=(h*31+id.charCodeAt(i))>>>0;
 return P[Math.floor((((h*2654435761)>>>0)%1000)/1000*34)%34];}
function ipChip(u){return "<span class='nx-infochip nx-ip-chip'>IP属地 "+esc(ipRegionLabel(u))+"</span>";}
/* Q版圆润对话气泡评论图标（内联SVG气泡+三点，替代旧的切角图标） */
var NX_COMMENT_ICON="<svg class='nx-comment-icon' viewBox='0 0 48 48' aria-hidden='true' focusable='false'>"+
 "<path fill='currentColor' d='M24 4c11 0 20 7.6 20 17 0 9.4-9 17-20 17-2.4 0-4.7-.4-6.8-1.1L8 42c-.9.5-2-.2-1.9-1.3l.7-6.2C4.9 31.4 4 26.4 4 21 4 11.6 13 4 24 4z'/>"+
 "<circle cx='15' cy='21' r='3.1' fill='#161823'/><circle cx='24' cy='21' r='3.1' fill='#161823'/>"+
 "<circle cx='33' cy='21' r='3.1' fill='#161823'/></svg>";
/* 喜欢/点赞=小心心（粉红 ♡/♥），收藏=小星星（金黄 ☆/★），数据字段 likes/collects 不变 */
function likeIcon(liked){return "<span class='nx-like-icon"+(liked?" on":"")+"'>"+(window.NX46?window.NX46.icon("heart"):"♥")+"</span>";}
function collectIcon(collected){return "<span class='nx-collect-icon"+(collected?" on":"")+"'>"+(window.NX46?window.NX46.icon("star"):"★")+"</span>";}
function railIcon(name,on,cls){return "<span class='nx-rail-icon "+cls+(on?" on":"")+"'>"+(window.NX46?window.NX46.icon(name):"")+"</span>";}
var nxPostCache={};
function cachePosts(list){(list||[]).forEach(function(x){nxPostCache[x.id]=x;});}
function pub(u){return{id:u.id,name:u.name,email:u.email,inviteCode:u.myInviteCode||u.username||u.publicId||"",invitedCount:u.invitedCount||0,points:u.points||0,coins:u.coins||0,
 memberUntil:u.memberUntil||0,member:!!(u.memberUntil&&u.memberUntil>Date.now()),role:u.role||"user",
 verify:isSuperAdminEmail(u.email)?(u.verifyApproved?u.verify:null):(u.verify||null),banned:!!u.banned,edition:"china",agreementVersion:u.agreementVersion||"",simCountry:u.simCountry||"",
 creditScore:u.creditScore==null?100:u.creditScore,creditLevel:healthLevel(u.creditScore),
 strikes:u.strikes||0,majorStrikes:u.majorStrikes==null?(u.strikes||0):u.majorStrikes,
 followLock:!!u.followLock,accountReset:!!u.accountReset,
 mutedUntil:u.mutedUntil||0,following:u.following||[],
 publicId:u.publicId||"",username:u.username||"",bio:u.bio||"",avatar:u.avatar||"",cover:u.cover||"",ipRegion:u.ipRegion||"",city:u.city||"",
 blocked:u.blocked||[],privacy:u.privacy||{showCollects:true,allowDm:true,showFollowers:true,showFollowing:true},collects:u.collects||[],
 loginProvider:u.loginProvider||"",followers:u.followerBoost||0,
 selfieVerifiedAt:u.selfieVerifiedAt||0,selfieVerifyMethod:u.selfieVerifyMethod||""};}

/* ---------- local mode DB ---------- */
function localDb(){var db=store.get("nexcn.localdb",null);
 if(!db){db={users:[],messages:[],verifyApps:[],appeals:[],passCodes:[],reports:[],hotSnapshots:{},rewardLog:[],
  notifications:[],groupChats:[],topics:[],auditLog:[],syncOps:[],activityLog:[],
  posts:[
   {id:"p-seed1",author:"奈索拉小助手",authorId:"assistant",authorVerify:{type:"red",label:"官方AI助理"},
    text:"你好，我是奈索拉官方AI助理 🔴 有应必答。注册、认证、会员、天气、协议都可以私信问我。#奈索拉",city:"中国",topic:"奈索拉",likes:[],comments:[],shares:0,collects:[],views:0,status:"approved",qualityScore:70,at:Date.now()-864e5},
   {id:"p-seed2",author:"莉莉 · 奈索拉官方",authorId:"nexora-official",authorVerify:{type:"red",label:"奈索拉官方号"},
    text:"认证体系：🔴红V官方/管理员 · 🟡黄V职业 · 🔵蓝V企业，在「我的」申请。积分换会员：注册送50，发帖签到得积分。#认证",city:"",topic:"认证",likes:[],comments:[],shares:0,collects:[],views:0,status:"approved",qualityScore:70,at:Date.now()-432e5}],
  groups:[{id:"g-square",name:"🏠 奈索拉广场",desc:"中国版动态广场，分享生活",members:[]},
   {id:"g-travel",name:"山海旅行",desc:"城市旅行、实拍打卡、避坑攻略",members:[]},
   {id:"g-food",name:"当地的饭",desc:"去一个地方，吃当地的饭",members:[]},
   {id:"g-weather",name:"各地天气实拍",desc:"晒你那儿的真实天气，报城市和时间",members:[]},
   {id:"g-habits",name:"习惯打卡团",desc:"早睡、运动、读书，互相监督",members:[]}],
  feedback:[]};store.set("nexcn.localdb",db);}
 db.reports=db.reports||[];db.hotSnapshots=db.hotSnapshots||{};db.rewardLog=db.rewardLog||[];
 db.notifications=db.notifications||[];db.groupChats=db.groupChats||[];db.topics=db.topics||[];
 db.auditLog=db.auditLog||[];db.activityLog=db.activityLog||[];db.syncOps=db.syncOps||[];db.localSessions=db.localSessions||[];db.stickers=db.stickers||[];
 db.users.forEach(function(u){if(u.creditScore==null)u.creditScore=100;if(u.strikes==null)u.strikes=0;
  u.following=u.following||[];u.collects=u.collects||[];
  if(!V3.isPublicId(u.publicId))u.publicId=lUniquePublicId(db);
  if(!u.preset&&u.username!=="001"&&!V3.validUsername(u.username))u.username=lUniqueUsername(db,u.email||u.name);
  u.bio=u.bio||"";u.avatar=u.avatar||"";u.cover=u.cover||"";u.blocked=u.blocked||[];
  u.privacy=u.privacy||{showCollects:true,allowDm:true};});
 applySuperAdminRoles(db);
 db.posts.forEach(function(x){x.status=x.status||"approved";x.shares=x.shares||0;x.collects=x.collects||[];
  x.views=x.views||0;if(x.qualityScore==null)x.qualityScore=MOD.quality(x.text,x.topic,x.city);
  x.type=x.type||"text";x.visibility=x.visibility||"public";x.commentPerm=x.commentPerm||"all";
  x.images=x.images||[];x.videoUrl=x.videoUrl||"";x.title=x.title||"";x.updatedAt=x.updatedAt||x.at;});
 db.posts=db.posts.filter(function(x){return x.type!=="seed"&&!x.seedSource;});
 db.posts.forEach(function(x){ if(x.authorId==="admin")x.authorId="nexora-official";
  ["title","text","topic"].forEach(function(k){if(typeof x[k]==="string")
   x[k]=x[k].replace(/冷启动推荐/g,"精选推荐").replace(/奈索拉离线图册/g,"奈索拉精选").replace(/离线图册/g,"精选图册");});});
 if(window.NEXORA_SEED)window.NEXORA_SEED.ensure(db); // 官方号+内容号+已发旅行帖作品
 if(window.NEXORA_UPDATE_NOTICE)window.NEXORA_UPDATE_NOTICE.ensure(db); // 更新公告置顶帖+系统通知（按version幂等）
 db.posts.forEach(function(x){if(x.topic)lEnsureTopic(db,x.topic,x.hotCategory,"",x.authorId);});
 return db;}
function lUniquePublicId(db){var v;do{v=V3.genPublicId();}while(db.users.some(function(u){return u.publicId===v;}));return v;}
function lUniqueUsername(db,seed){var v;do{v=V3.genUsername(seed);}while(db.users.some(function(u){return u.username===v;}));return v;}
function lNotify(db,to,from,type,text,extra){if(!to||to===from)return;
 var fu=db.users.filter(function(u){return u.id===from;})[0];
 db.notifications.push(Object.assign({id:"nt-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
  to:to,from:from||"system",fromName:fu?fu.name:(from==="assistant"?window.NEXORA_ASSISTANT.name:"系统通知"),
  type:type,text:text,at:Date.now(),read:false},extra||{}));
 db.notifications=db.notifications.slice(-2000);}
function lLogActivity(db,user,type,detail){db.activityLog=db.activityLog||[];
 db.activityLog.push({id:"act-"+Date.now().toString(36)+Math.floor(Math.random()*999),
  userId:user?user.id:"",userName:user?user.name:"",type:type,
  detail:String(detail||"").slice(0,200),at:Date.now()});
 db.activityLog=db.activityLog.slice(-2000);}
function lAudit(db,meU,action,detail){db.auditLog.push({id:"au-"+Date.now().toString(36),
 adminId:meU?meU.id:"",adminName:meU?meU.name:"",action:action,
 detail:String(detail||"").slice(0,300),at:Date.now()});db.auditLog=db.auditLog.slice(-1000);}
function lEnsureTopic(db,name,category,intro,by){name=String(name||"").trim().slice(0,30);if(!name)return null;
 var t=db.topics.filter(function(x){return x.name===name;})[0];
 if(!t){t={name:name,intro:String(intro||"").slice(0,200),
   category:V3.CATEGORY_KEYS.indexOf(category)>=0?category:"",createdBy:by||"",at:Date.now(),hidden:false};
  db.topics.push(t);}
 else{if(intro&&!t.intro)t.intro=String(intro).slice(0,200);if(category&&!t.category)t.category=category;}
 return t;}
function lBlocked(db,meU,otherId){if(!meU)return false;
 var o=db.users.filter(function(u){return u.id===otherId;})[0];
 return (meU.blocked||[]).indexOf(otherId)>=0||!!(o&&(o.blocked||[]).indexOf(meU.id)>=0);}
function lProfileLikeTotal(u){var n=u.profileLikeBoost||0;
 Object.keys(u.profileLikes||{}).forEach(function(k){n+=(u.profileLikes[k].count||0);});
 return n;}
function lRecordVisit(u,meU){if(!meU||meU.id===u.id)return;
 u.profileVisitors=u.profileVisitors||[];
 var v=u.profileVisitors.filter(function(x){return x.id===meU.id;})[0];
 if(v){v.at=Date.now();v.visits=(v.visits||1)+1;}
 else u.profileVisitors.unshift({id:meU.id,at:Date.now(),visits:1});
 u.profileVisitors=u.profileVisitors.slice(0,200);}
function lProfile(db,u,meU){var mine=meU&&meU.id===u.id;lRecordVisit(u,meU);
 var works=db.posts.filter(function(x){return x.authorId===u.id&&V3.canView(x,meU);})
  .sort(function(a,c){return c.at-a.at;});
 var showCollects=mine||!u.privacy||u.privacy.showCollects!==false;
 function brief(x){return{id:x.id,name:x.name,username:x.username,publicId:x.publicId,avatar:x.avatar||""};}
 return{user:{id:u.id,name:u.name,publicId:u.publicId,username:u.username,bio:u.bio||"",
   avatar:u.avatar||"",cover:u.cover||"",ipRegion:u.ipRegion||"",city:u.city||"",
   verify:isSuperAdminEmail(u.email)?(u.verifyApproved?u.verify:null):(u.verify||null),role:(mine?u.role:"user")||"user",
   member:!!(u.memberUntil&&u.memberUntil>Date.now()),createdAt:u.createdAt,
   creditScore:u.creditScore==null?100:u.creditScore,creditLevel:healthLevel(u.creditScore),
   followLock:!!u.followLock,accountReset:!!u.accountReset,
   following:(u.following||[]).length,
   followers:db.users.filter(function(x){return (x.following||[]).indexOf(u.id)>=0;}).length+(u.followerBoost||0),
   isFollowing:meU?(meU.following||[]).indexOf(u.id)>=0:false,
   isBlocked:meU?(meU.blocked||[]).indexOf(u.id)>=0:false,email:mine?u.email:undefined,
   profileLikeCount:lProfileLikeTotal(u),
   myProfileLikes:meU&&u.profileLikes&&u.profileLikes[meU.id]?u.profileLikes[meU.id].count:0},
  works:works.map(function(x){return lPubPost(db,x,meU);}),
  collects:showCollects?db.posts.filter(function(x){return (u.collects||[]).indexOf(x.id)>=0&&V3.canView(x,meU);})
   .map(function(x){return lPubPost(db,x,meU);}):[],
  groups:db.groups.filter(function(g){return g.members.indexOf(u.id)>=0;})
   .map(function(g){return Object.assign({},g,{memberCount:g.members.length});}),
  likedPosts:db.posts.filter(function(x){return (x.likes||[]).indexOf(u.id)>=0&&V3.canView(x,meU);})
   .map(function(x){return lPubPost(db,x,meU);}),
  myComments:mine?db.posts.reduce(function(acc,x){return acc.concat((x.comments||[])
   .filter(function(c){return c.authorId===u.id;})
   .map(function(c){return{id:c.id,text:c.text,at:c.at,postId:x.id,
     postTitle:x.title||String(x.text||"").slice(0,60),postAuthor:x.author};}));},[])
   .sort(function(a,c){return c.at-a.at;}):[],
  commentsPrivate:true,
  followingPrivate:!(mine||!u.privacy||u.privacy.showFollowing!==false),
  followersPrivate:!(mine||!u.privacy||u.privacy.showFollowers!==false),
  followingList:(mine||!u.privacy||u.privacy.showFollowing!==false)
   ?db.users.filter(function(x){return (u.following||[]).indexOf(x.id)>=0;}).map(brief):[],
  followerList:(mine||!u.privacy||u.privacy.showFollowers!==false)
   ?db.users.filter(function(x){return (x.following||[]).indexOf(u.id)>=0;}).map(brief):[]};}
function lTopicDetail(db,name,meU){name=String(name||"").trim().slice(0,30);
 var meta=lEnsureTopic(db,name,"","",meU?meU.id:"");
 var posts=db.posts.filter(function(x){return x.topic===name&&V3.canView(x,meU);})
  .sort(function(a,c){return c.at-a.at;});
 var participants={};posts.forEach(function(x){
  participants[x.authorId]={id:x.authorId,name:x.author,verify:x.authorVerify||null};});
 var trend=Object.keys(db.hotSnapshots).sort(function(a,c){return a-c;}).slice(-24).map(function(k){
  var snap=db.hotSnapshots[k];var t=(snap.topics||[]).filter(function(y){return y.topic===name;})[0];
  return{hourStart:Number(k),heat:t?t.heat:0,rank:t?t.rank:null};});
 var heat=posts.reduce(function(n,x){var a=db.users.filter(function(u){return u.id===x.authorId;})[0];
  return n+Math.max(1,MOD.pushScore(x,a).score);},0);
 return{topic:{name:name,intro:meta.intro||"",category:meta.category||"",hidden:!!meta.hidden,
   heat:Math.round(heat),posts:posts.length,
   videos:posts.filter(function(x){return x.type==="video";}).length,
   participants:Object.keys(participants).map(function(k){return participants[k];}),trend:trend,
   manage:{report:"/api/topics/report",adminOnly:"红V可在管理后台隐藏/恢复/删除话题"}},
  posts:posts.map(function(x){return lPubPost(db,x,meU);}),
  videos:posts.filter(function(x){return x.type==="video";}).map(function(x){return lPubPost(db,x,meU);})};}
function lSearch(db,q,meU){q=String(q||"").trim().slice(0,60);var low=q.toLowerCase();
 function hit(t){return !q||String(t||"").toLowerCase().indexOf(low)>=0;}
 var visible=db.posts.filter(function(x){return V3.canView(x,meU)&&!lBlocked(db,meU,x.authorId);})
   .sort(function(a,c){return ((c.pinned?1:0)-(a.pinned?1:0))||(c.at-a.at);});
 return{q:q,
  users:db.users.filter(function(u){return !u.silent&&!u.banned&&!u.deletedAt&&(hit(u.name)||hit(u.username)||hit(u.publicId)||hit(u.bio));})
   .slice(0,30).map(function(u){return{id:u.id,name:u.name,username:u.username,publicId:u.publicId,
    avatar:u.avatar||"",bio:u.bio||"",verify:pub(u).verify,
    creditScore:u.creditScore==null?100:u.creditScore,creditLevel:healthLevel(u.creditScore),
    followLock:!!u.followLock,accountReset:!!u.accountReset,
    followers:db.users.filter(function(x){return (x.following||[]).indexOf(u.id)>=0;}).length+(u.followerBoost||0)};}),
  posts:visible.filter(function(x){return x.type!=="video"&&(hit(x.text)||hit(x.title)||hit(x.topic)||hit(x.author));})
   .slice(0,50).map(function(x){return lPubPost(db,x,meU);}),
  videos:visible.filter(function(x){return x.type==="video"&&(hit(x.text)||hit(x.title)||hit(x.topic)||hit(x.author));})
   .slice(0,50).map(function(x){return lPubPost(db,x,meU);}),
  topics:db.topics.filter(function(t){return !t.hidden&&(hit(t.name)||hit(t.intro));}).slice(0,30)
   .map(function(t){return{name:t.name,intro:t.intro,category:t.category,
    posts:db.posts.filter(function(x){return x.topic===t.name&&(x.visibility||"public")==="public"&&x.status==="approved";}).length};}),
  groups:db.groups.filter(function(g){return hit(g.name)||hit(g.desc)||hit(g.category);}).slice(0,30)
   .map(function(g){return Object.assign({},g,{memberCount:g.members.length,
    joined:meU?g.members.indexOf(meU.id)>=0:false});})};}
function saveLocal(db){store.set("nexcn.localdb",db);}
function lReward(db,u,pts,why){if(!u||!pts)return;u.points=Math.max(0,(u.points||0)+pts);
 db.rewardLog.push({userId:u.id,points:pts,why:why,at:Date.now()});}
var APPEAL_NOTE="解封/恢复账号请发邮件申诉，由管理员审批。";
function lHealthText(u){var c=u.creditScore==null?100:u.creditScore;
 return "账号健康分"+c+"分（"+healthLevel(c)+"）";}
function lResetAccount(u){if(u.role==="admin"||u.bot)return false;
 if(!u.accountReset){if(u.name&&u.name!=="奈索拉用户")u.originalName=u.name;
  if(u.bio)u.originalBio=u.bio;}
 u.name="奈索拉用户";u.bio="";u.followLock=true;u.accountReset=true;return true;}
function lRestoreAccount(u){
 if(u.originalName&&(!u.name||u.name==="奈索拉用户"))u.name=u.originalName;
 if(u.originalBio&&!u.bio)u.bio=u.originalBio;
 u.followLock=false;u.accountReset=false;
 if((u.creditScore==null?100:u.creditScore)<60)u.creditScore=60;return u;}
function lRecoverHealth(u,now){
 if(!u||u.banned)return u;
 now=now||Date.now();
 if(u.creditScore==null)u.creditScore=100;
 if(u.creditScore>=100){u.lastHealthRecoverAt=now;return u;}
 var last=u.lastHealthRecoverAt||now;
 var days=Math.floor((now-last)/864e5);
 if(days>=1){u.creditScore=Math.min(100,u.creditScore+days*7);
  u.lastHealthRecoverAt=last+days*864e5;}
 return u;}
function lPunish(db,u,d,why){if(!u)return{creditScore:100,creditLevel:"优秀",reset:false,banned:false};
 u.creditScore=Math.max(0,Math.min(100,(u.creditScore==null?100:u.creditScore)+d));
 if(d<0)u.lastHealthRecoverAt=Date.now();
 db.rewardLog.push({userId:u.id,points:0,credit:d,why:why,at:Date.now()});
 var reset=false,banned=false;
 if(d<0&&u.role!=="admin"&&!u.bot){
  if(u.creditScore<60||(u.strikes||0)>=3)reset=lResetAccount(u);
  if(u.creditScore<=0||(u.strikes||0)>=5){u.banned=true;banned=true;}
  lNotify(db,u.id,"system","system","处罚通知："+why+"，健康分扣"+Math.abs(d)+"分，当前"+lHealthText(u)+"。"
   +(reset?"账号已被重置：昵称已改为默认昵称、禁止关注。":"")+(banned?"账号已被封禁。":"")+APPEAL_NOTE);}
 return{creditScore:u.creditScore,creditLevel:healthLevel(u.creditScore),creditDelta:d,
  reset:!!u.accountReset,followLock:!!u.followLock,banned:!!u.banned};}
/* 一般违规扣健康分10；重大违规（严重敏感词拦截）扣重分30并记1次重大违规；
   健康分<60或重大违规>=3重置账号，>=5次或分数<=0封禁。 */
function lStrike(db,u,why){if(!u||u.role==="admin")return{strikes:0,action:"管理员豁免"};
 u.strikes=(u.strikes||0)+1;u.majorStrikes=u.strikes;
 var pr=lPunish(db,u,-30,why);var a="重大违规扣健康分30分，当前"+lHealthText(u);
 if(u.strikes===2){u.mutedUntil=Date.now()+36e5;a+="；禁言1小时";}
 else if(u.strikes>=3&&u.strikes<5){u.mutedUntil=Date.now()+864e5;a+="；禁言24小时";}
 if(pr.reset)a+="；账号已被重置（默认昵称、禁止关注）";
 if(pr.banned||u.strikes>=5){u.banned=true;a+="；自动封禁";}
 a+="。"+APPEAL_NOTE;
 return{strikes:u.strikes,majorStrikes:u.strikes,action:a,mutedUntil:u.mutedUntil||0,
  creditDelta:-30,creditScore:u.creditScore,creditLevel:healthLevel(u.creditScore),
  reset:!!u.accountReset,followLock:!!u.followLock,banned:!!u.banned};}
function lMuted(u){return u&&u.mutedUntil&&u.mutedUntil>Date.now();}
function lPubPost(db,x,meU){var a=db.users.filter(function(u){return u.id===x.authorId;})[0];
 var ctx=meU?{following:meU.following||[],city:meU.city||"",
  interests:(meU.interests||[]).concat((meU.likedTopics||[]))}:{};
 var ps=MOD.pushScore(x,a,Date.now(),ctx);var o=Object.assign({},x);
 o.comments=(x.comments||[]).filter(function(c){return !c.status||c.status==="approved"||(meU&&(meU.id===c.authorId||meU.role==="admin"));});
 o.pushScore=ps.score;o.pool=ps.pool;
 /* 真实邮箱注册用户优先流量:非种子/非官方/非预置且邮箱有效,推流加权并标记 */
 var isReal=lIsRealUser(a);
 o.realAuthor=isReal;o.poolStage=ps.stage;
 if(isReal){var ageH=Math.max(0,(Date.now()-(x.at||Date.now()))/36e5);
  o.pushScore=ps.score+(ageH<72?3000*(1-ageH/72):0);} /* 真实用户冷启动保底曝光,72h衰减 */o.collected=meU?(x.collects||[]).indexOf(meU.id)>=0:false;
 if(!o.author&&a&&a.name)o.author=a.name;
 if(!o.author)o.author="奈索拉用户";
 if(!o.authorVerify&&a&&a.verify&&!(isSuperAdminEmail(a.email)&&!a.verifyApproved))o.authorVerify=a.verify;
 o.authorFollowLock=!!(a&&a.followLock);o.authorReset=!!(a&&a.accountReset);
 o.authorIpRegion=(a&&a.ipRegion)||x.authorIpRegion||"";o.authorAvatar=(a&&a.avatar)||x.authorAvatar||(x.authorId==="assistant"?"assets/pack/seed/official-logo-03.webp":"");return o;}
var lHotPrevRanks={};
function lPromoteScheduled(db){var now=Date.now(),changed=false;
 db.posts.forEach(function(x){if(x.status==="scheduled"&&x.at<=now){x.status="approved";changed=true;}});
 if(changed)saveLocal(db);return changed;}

/* 评论后15-20分钟30%触发回复/盖楼：选有意义高赞评论作上下文，不脱离作品主题 */
function lPickSeed(db,exclude){var pool=db.users.filter(function(u){return (u.seed||u.bot)&&!u.banned&&exclude.indexOf(u.id)<0;});
 return pool.length?pool[Math.floor(Math.random()*pool.length)]:null;}
function lScheduleCommentReply(db,post,comment,meU){
 if(!meU||meU.bot||Math.random()>=0.30)return false;
 db.pendingCommentReplies=db.pendingCommentReplies||[];
 db.pendingCommentReplies.push({id:"pcr-"+Date.now().toString(36)+Math.floor(Math.random()*1e4),
  postId:post.id,commentId:comment.id,toUserId:meU.id,toName:meU.name,
  dueAt:Date.now()+(15+Math.random()*5)*60000,createdAt:Date.now()});
 return true;}
function lProcessCommentReplies(db,now){
 db.pendingCommentReplies=db.pendingCommentReplies||[];now=now||Date.now();
 var due=db.pendingCommentReplies.filter(function(x){return x.dueAt<=now;});
 if(!due.length)return 0;
 db.pendingCommentReplies=db.pendingCommentReplies.filter(function(x){return x.dueAt>now;});
 var done=0;
 due.forEach(function(job){
  var post=db.posts.filter(function(x){return x.id===job.postId;})[0];if(!post)return;
  var c=(post.comments||[]).filter(function(x){return x.id===job.commentId;})[0];if(!c)return;
  c.replies=c.replies||[];
  var theme=String(post.topic||post.title||post.text||"这条作品").replace(/^#/,"").slice(0,24);
  var top=(post.comments||[]).filter(function(x){return x.id!==c.id&&String(x.text||"").trim().length>=4&&(!x.status||x.status==="approved");})
   .sort(function(a,b){return ((b.likes||[]).length+(b.likeBoost||0))-((a.likes||[]).length+(a.likeBoost||0));})[0];
  var snippet=String(c.text||"").trim().slice(0,18);
  var author=db.users.filter(function(u){return u.id===post.authorId&&(u.seed||u.bot);})[0];
  var who=(author&&Math.random()<0.5)?author:lPickSeed(db,[job.toUserId]);
  if(!who)return;
  var texts=[
   "你说的“"+snippet+"”我也注意到了，"+theme+"最打动人的就是这个细节。",
   "对上了，"+theme+"好看就好看在这里，你这句说到点子上了。",
   top?("楼上那句“"+String(top.text).slice(0,20)+"”加上你这句，"+theme+"的味道一下就出来了。"):
        ("刚又看了一遍，"+theme+"确实经得起细看，你观察得挺准。"),
   "哈哈同感，"+theme+"就是越看越有感觉，你这评论我点了。"];
  var likePool=db.users.filter(function(u){return u.seed||u.bot;}).slice(0,40);
  var reply={id:"r-"+Date.now().toString(36)+Math.floor(Math.random()*1e4),author:who.name,authorId:who.id,
   text:texts[Math.floor(Math.random()*texts.length)],at:now,replyToAuthor:job.toName||c.author||"",
   likes:likePool.slice(0,3+Math.floor(Math.random()*8)).map(function(u){return u.id;})};
  c.replies.push(reply);done++;
  if(Math.random()<0.4){var who2=lPickSeed(db,[job.toUserId,who.id]);
   if(who2)c.replies.push({id:"r-"+(Date.now()+1).toString(36)+Math.floor(Math.random()*1e4),
    author:who2.name,authorId:who2.id,at:now+60000,replyToAuthor:who.name,
    text:"接楼上，"+theme+"这个点确实值得多看两遍。",likes:[]});}
  lNotify(db,job.toUserId,who.id,"comment_reply",who.name+" 回复了你的评论："+reply.text.slice(0,60),{postId:post.id});
 });
 if(done)saveLocal(db);
 return done;}

/* ===== 真实用户推流(v4.17.7):所有真实邮箱注册用户一视同仁(含新用户/QQ邮箱号) =====
   发布即建推流计划:随机目标浏览(无赞也涨)+种子用户活跃点赞/评论/收藏/关注,
   按发布时间曲线慢慢涨到随机数再停(播放封顶2万/点赞封顶2K,小平台尺度)。
   存量作品(含发了1小时0浏览的)下次打开自动补涨;待审真实作品超时由种子审核团放行。 */
function lIsRealUser(u){return !!(u&&u.email&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(u.email)&&
 !u.seed&&!u.bot&&!u.preset&&!u.banned&&
 ["nexora-official","bot-lily","bot-jingxuan","assistant"].indexOf(u.id)<0&&
 !/^(seed-|bot-)/.test(u.id)&&!/@(nexora|example)\./.test(u.email));}
function lTrafficPlan(post,now){var r=Math.random;
 var targetViews=Math.round(600+Math.pow(r(),1.6)*7400); /* 600~8000,多在低位 */
 return{targetViews:targetViews,coldPool:200+Math.floor(r()*301), /* 冷启动小流量池200-500保底 */
  targetLikes:Math.min(2000,Math.round(targetViews*(0.02+r()*0.06))),
  targetCollects:Math.round(targetViews*(0.004+r()*0.016)),
  targetComments:3+Math.floor(r()*13),
  targetFollows:Math.floor(r()*Math.max(2,targetViews*0.004)),
  startedAt:post.at||now,tauH:3+r()*9,seedLikes:0,seedCollects:0,seedComments:0,seedFollows:0,lastTick:0};}
var NX_TRAFFIC_TEXTS=["刷到了，拍得挺真实的","这个角度不错，支持一下","新作品来了，先赞为敬","看着挺舒服的，继续发",
 "路过被吸引进来了","这条有意思，收藏了","真实感拉满，比刷到的好多都自然","期待下一条","第一眼就停下来了",
 "内容挺扎实的，加油","同城刷到的，顶一下","这个我喜欢，已关注","慢慢看完了，不错","有生活气息，赞一个"];

/* ===== 种子评论生成器(v4.17.8):按分类/标题/话题,口语长短不一,带梗带情绪,提问+回复链 ===== */
/* 主题分类(2026-12-14修偏题):话题字段优先+多字词打分,禁用单字宽匹配
   (旧版"鱼眼镜头"的鱼/乡野鸡哥的鸡/画面里的面都会误判美食,开车视频弹"好吃") */
var NX_TOPIC_CAT={"美食":"food","吃货":"food","探店":"food","萌宠":"pet","宠物":"pet","猫咪":"pet","舞蹈":"dance",
 "音乐":"dance","唱歌":"dance","风景":"nature","旅行":"nature","自然":"nature","雪景":"nature","夜景":"car",
 "汽车":"car","开车":"car","搞笑":"funny","手工":"craft","游戏":"game","动漫":"funny",
 "穿搭":"fashion","时尚":"fashion","运动":"sport","健身":"sport"}; /* 日常/人文不定向,交给标题词打分 */
var NX_CAT_WORDS={
 food:["美食","好吃","探店","火锅","烧烤","烤肉","面条","拉面","饺子","包子","蛋糕","奶茶","咖啡","做饭","下厨","食谱","做法","小吃","夜宵","早餐","晚餐","午餐","甜品","水果","海鲜","牛排","披萨","汉堡","寿司","麻辣","香辣","滋滋","下饭","干饭","吃货","餐厅","食堂","厨房","炒菜","炸鸡","烤串","冰淇淋","巧克力"],
 pet:["萌宠","猫咪","小猫","橘猫","狗狗","小狗","柯基","金毛","宠物","鹦鹉","仓鼠","兔子","小鸟","鸽子","毛茸茸","吸猫","铲屎官","猫粮","狗粮"],
 dance:["舞蹈","跳舞","舞池","律动","卡点","街舞","唱歌","音乐","歌曲","翻唱","吉他","钢琴","演奏","舞台","编舞","舞者","节奏"],
 nature:["风景","旅行","雪景","大雪","雪山","日出","日落","晚霞","海边","湖边","森林","草原","瀑布","云海","星空","极光","山顶","溪流","花海","樱花","秋叶","自然","远山","沙漠","冰川","小岛","古镇","梯田","雾凇","夕阳"],
 car:["开车","汽车","霓虹","夜里","夜晚","夜景","车灯","驾驶","公路","高速","自驾","跑车","机车","摩托","街头","灯光秀","尾灯","方向盘","兜风","夜行","隧道","立交桥"],
 funny:["搞笑","笑死","沙雕","整活","段子","蒙娜丽莎","表情包","鬼畜","反转","离谱","名场面","喜剧","整蛊"],
 craft:["手工","手作","雕刻","绘画","画画","素描","折纸","编织","陶艺","木工","模型","魔术","教程","技巧","改造","修复"],
 game:["游戏","方块世界","通关","副本","排位","电竞","手游","端游","建造","挖矿","关卡","操作秀"],
 fashion:["穿搭","裙子","汉服","旗袍","妆容","发型","ootd","时尚","外套","卫衣","高跟鞋","包包","配饰","试穿","显瘦"],
 sport:["运动","健身","跑步","篮球","足球","游泳","滑雪","滑板","瑜伽","锻炼","马拉松","骑行","登山","攀岩","拳击","羽毛球"]};
function nxTopicCat(title,topic,text,tags){
 var tp=String(topic||"").replace(/^#/,"").trim();
 if(NX_TOPIC_CAT[tp])return NX_TOPIC_CAT[tp];
 var head=String(title||"")+" "+tp+" "+((tags||[]).join(" "));
 var body=head+" "+String(text||"").slice(0,120);
 var best="daily",bestScore=0;
 for(var cat in NX_CAT_WORDS){
  var score=0,words=NX_CAT_WORDS[cat];
  for(var i=0;i<words.length;i++){
   if(head.indexOf(words[i])>=0)score+=3;
   else if(body.indexOf(words[i])>=0)score+=1;}
  if(score>bestScore){bestScore=score;best=cat;}}
 return bestScore>0?best:"daily";}
function nxPostCat(post){
 return nxTopicCat(post.title,post.topic,post.text,post.tags);}
var NX_COMMENT_POOLS={
 food:["姐妹们这卖相我直接饿了","隔着屏幕都闻到香味了谁懂啊","火候看着就对,外焦里嫩那种","求做法!!家里正好有材料","大半夜刷到这个是我的福报吗","这一口下去不得香迷糊啊","看着不难,我周末试试,翻车了回来汇报","调料放了啥啊,颜色也太正了","吃货的DNA动了","分量好实在,不是那种摆盘诈骗","刚吃完饭又饿了,离谱","这个搭配第一次见,好吃吗","滋滋冒油的声音太治愈了","我妈看了都说想学","配碗米饭我能吃三碗","店在哪啊,同城的想去打卡","手艺真好,摆摊都得排队","减肥的我为什么要点进来","最后那一下绝了,口水止不住","食材看着就新鲜,不是预制菜那种","蹲个店名,周末就去","这价格在我们这得翻倍,羡慕了","吃完这顿再减肥吧,先收藏","汤底看着就浓,肯定入味","一个人吃独食过分了啊","求同款锅,看着好好用","这才是人间烟火气","看饿了,外卖已下单","摆盘也好看,拍照肯定出片","下次带我一个行不行"],
 pet:["啊啊啊太可爱了","这小表情我能看一百遍","它好像知道自己很可爱","心都化了救命","养了同款,脾气一模一样","这眼神谁顶得住啊","它在想什么呢哈哈哈","毛茸茸的想rua","主人好有耐心,拍得也好","小家伙今天营业很成功","被萌到说不出话","这睡姿绝了","它是不是在偷看镜头","看完想立刻回家抱我的猫","乖得不像话","耳朵动那一下我没了","日常羡慕有宠物的人","它吃的比我都香","这也太治愈了吧","表情包预定","姐妹你家这个多少钱买的","它好会啊,镜头感拉满","云吸猫成功,今日份快乐","小爪子太可爱了呜呜","它是不是在等你投喂","这颜值在猫界也是天花板","看了三遍了,停不下来","好想捏捏它的小脸","它过得比我精致多了","求更新,一天不看浑身难受"],
 nature:["这风景绝了,随手截都是壁纸","光线刚好,太治愈了","想去现场看看,在哪啊","看完心情都平静了","大自然的配色永远不会错","这云也太好看了","去过一次,真的比视频还美","适合发呆的地方","空气看着就好","日出日落永远看不腻","这构图可以啊,学到了","手机拍的吗,质感好好","收藏了,下次旅行安排上","远离城市的感觉真好","水好清,想下去踩踩","冬天去会不会更美","这地方小众吧,没什么人","看得我想立刻请假","治愈系天花板","每一帧都想存下来","姐妹求定位,想去打卡","原图直出都这么美吗","这氛围感拉满了","上班暂停,我先云旅游一下","拍得太有感觉了","好想去那儿住几天","天气好的时候肯定更绝","这就是诗和远方吧","眼睛被治愈了,谢谢","下次去记得带上我"],
 craft:["手也太巧了吧","过程看着好解压","细节做得真细,佩服","这创意我服了","成品出来那一下惊艳到了","学到了,眼睛会了手不会","耐心是真的好,换我早放弃了","材料在哪买的啊","做这个要多久啊","强迫症表示极度舒适","最后成品绝了","我也想试试,难不难","这手艺可以开店了","看完整个人都静下来了","小时候就爱看这种","步骤讲得好清楚","失败过几次才成功啊","解压视频加一","这脑洞可以的","收藏了慢慢学","蹲个材料清单","姐妹你这手借我用用","成品能卖吗,想要","细节控狂喜","看完想立刻动手了"],
 dance:["节奏感真好","跳得好有感染力","这律动绝了","看得想跟着动","氛围拉满","动作好干净","练了多久啊这水平","音乐选得也好","卡点太舒服了","这表情管理可以","路人视角都这么稳","学舞的来集合","最后一拍绝了","感染力满分","我四肢不协调但爱看","这场地氛围好好","跳出了开心的感觉","专业的是不是","循环了好几遍","想学,出教程吗","姐妹身材也太好了吧","这首歌叫什么,求歌名","看得我都想站起来扭","动作记下来了,今晚练","这水平可以去比赛了","越看越上头,救命"],
 car:["这霓虹灯绝了,氛围感拉满","夜里开车兜风也太舒服了","这车灯好酷,什么车啊","城市夜景永远看不腻","灯光秀吗这是,好梦幻","坐副驾看夜景最治愈","这条路晚上开肯定很爽","车尾灯拖影好有感觉","姐妹这是在哪个城市啊","夜里出来放风的感觉谁懂","这配色好赛博朋克","开慢点,让我多看两眼","音乐配上这个画面绝了","想去同款地方打卡","夜晚的城市好温柔","这氛围适合放首老歌","车流灯光好治愈","拍得像电影画面","下班路上看到这个心情都好了","这灯光也太会了","好想坐上去兜一圈","夜景天花板了属于是","这条路我熟,晚上确实美","氛围感这块拿捏住了","看完想立刻出门夜游"],
 funny:["哈哈哈哈笑死我了","这也太离谱了吧","绷不住了家人们","反复观看,越看越好笑","这表情绝了","救命,笑到肚子疼","名场面诞生","谁想出来的啊哈哈","我看了五遍了","这反转没想到","表情包已保存","笑不活了真的","这也太有才了","今日份快乐源泉","哈哈哈哈哈哈","这谁顶得住","作者你是有点东西的","笑到邻居来敲门","这梗我能笑一年","太魔性了,停不下来","救命啊这是什么操作","看完心情都好了","这条必须分享给朋友","哈哈哈绝了绝了","我笑得像个傻子"],
 game:["这操作绝了,大佬带带我","方块世界老玩家集合","这建造也太肝了吧","通关那一下好爽","手残党表示羡慕","这关我卡了好久","操作秀啊这是","求教程,想学","这画面好治愈","肝了多久啊这是","大佬收徒吗","这创意绝了","我玩的跟你玩的不是一个游戏","细节拉满,佩服","看得想立刻上线","这波操作满分","老玩家泪目","这地图做得真好"],
 fashion:["姐妹这穿搭绝了,求链接","这裙子好显瘦,蹲同款","氛围感拉满,太会穿了","妆容好干净,求教程","这身配色好高级","身材也太好了吧","日常穿也好看吗","包包求链接姐妹","这发型好适合你","小个子能穿吗,蹲个回复","拍照好出片","这套我直接抄作业","气质这块拿捏住了","颜色好显白","求全身链接,急","穿上就是韩剧女主","这搭配我学到了","姐妹多高多重参考一下","好温柔的感觉","这鞋也好看,一起蹲"],
 sport:["这身材慕了,练了多久","自律的人最酷","看得我想立刻去运动","动作好标准,学到了","坚持下来太厉害了","姐妹求跟练视频","这体能绝了","运动完心情肯定超好","我先收藏,明天开始","这肌肉线条好好看","佩服佩服,我三天打鱼","氛围好好,想加入","这场地在哪啊","看完把奶茶放下了","自律即自由,说得对"],
 daily:["拍得挺真实的,喜欢这种","这角度不错","看着挺舒服的","真实感拉满","刷到就是缘分","细节拉满","生活气息好浓","慢慢看完了,不错","这条有意思","同城刷到的,顶一下","期待下一条","第一眼就停下来了","内容挺扎实的","看着很治愈","这日常我爱看","拍得比我强多了","有生活的人","继续发,爱看","这光线绝了","随手拍都这么好看","姐妹日常好治愈","这就是生活该有的样子","看完心情变好了","好真实,不做作","蹲更新,日更行不行","这氛围我喜欢","平平淡淡才是真","看得我也想记录生活了","这条值得一个赞","路过被吸引进来了"]};
var NX_COMMENT_NEGATIVE=["一般般吧,没太看懂","不是很喜欢这种风格","感觉有点无聊,个人看法","画质再好点就好了","这个我get不到,抱歉","有点长,差点划走","不太是我的菜,但拍得用心","感觉差点意思","看不太懂,下次再来","个人不太喜欢,勿喷"];
var NX_COMMENT_TAILS=["","哈哈","绝了","真的","谁懂啊","救命","啊啊啊","!","!!","~","。",",爱了",",收藏了",",关注了","呜呜","家人们",",蹲后续","✨","🥹","😭","👏"];
function nxSeedCommentText(post,existing){
 if(Math.random()<0.04)return NX_COMMENT_NEGATIVE[Math.floor(Math.random()*NX_COMMENT_NEGATIVE.length)];
 var cat=nxPostCat(post),pool=(NX_COMMENT_POOLS[cat]||NX_COMMENT_POOLS.daily).slice();
 var _lx=(typeof window!=="undefined"&&window.NX_LEXICON_EXTRA)||{};
 if(_lx.comments){(_lx.comments[cat]||[]).concat(_lx.comments.generic||[]).forEach(function(t){if(pool.indexOf(t)<0)pool.push(t);});}
 var title=String(post.title||"").replace(/#\S+/g,"").trim().slice(0,18);
 var topic=String(post.topic||"").replace(/^#/,"").trim();
 if(title){pool.push("「"+title+"」这段我反复看了","冲着"+title+"点进来的,没失望",title+"拍得真好啊");}
 if(topic){pool.push("冲着#"+topic+"来的","#"+topic+"爱好者集合","懂#"+topic+"的都懂");}
 var used={};(existing||[]).forEach(function(c){used[String(c.text||"").trim()]=1;});
 for(var tries=0;tries<12;tries++){
  var t=pool[Math.floor(Math.random()*pool.length)];
  if(Math.random()<0.35)t+=NX_COMMENT_TAILS[Math.floor(Math.random()*NX_COMMENT_TAILS.length)];
  if(Math.random()<0.12)t=["哇,","天呐,","不是,","救命,","哈哈哈,"][Math.floor(Math.random()*5)]+t;
  if(!used[t])return t;}
 return pool[Math.floor(Math.random()*pool.length)]+" "+Math.floor(Math.random()*90+10);}
var NX_REPLY_TEXTS=["哈哈同感","对对对我也这么想","楼上说到我心坎了","确实,我刚又看了一遍","同意,细节拉满","你观察得好仔细","哈哈哈被你说中了","是吧是吧","我也收藏了","下次一起蹲更新",
 "姐妹你懂我","+1+1","说到点子上了","哈哈哈笑拥了","真的会谢,被你说中","一整个同意住","蹲一个,同问","楼上是我的嘴替","狠狠点了","这波我站楼上","确实绝绝子","我也这么觉得,握手","哈哈哈夺笋呐","情绪价值拉满了属于是"];
function nxMaybeReplyChain(db,post,comment,seeds,now){
 if(Math.random()>=0.3||!seeds.length)return;
 var who=seeds[Math.floor(Math.random()*seeds.length)];
 if(who.id===comment.authorId)return;
 comment.replies=comment.replies||[];
 var isQ=/[?？]|吗$|哪|怎么|多久|难不难/.test(comment.text||"");
 var txt=isQ?["我也想知道,蹲一个答案","同问+1","作者快来解答哈哈","我猜是熟能生巧"][Math.floor(Math.random()*4)]
  :NX_REPLY_TEXTS[Math.floor(Math.random()*NX_REPLY_TEXTS.length)];
 comment.replies.push({id:"r-s"+now.toString(36)+Math.floor(Math.random()*1e5),author:who.name,
  authorId:who.id,text:txt,at:now+60000+Math.floor(Math.random()*36e5),
  replyToAuthor:comment.author,likes:[]});}
/* 种子/远程作品评论区补活:空评论的作品慢慢长出多样评论(每轮限量防卡) */
function lSeedCommentFill(db,now){now=now||Date.now();var changed=false,budget=24;
 var seeds=db.users.filter(function(u){return (u.seed||u.bot)&&!u.banned&&u.id!=="assistant";});
 if(!seeds.length)return false;
 for(var i=0;i<db.posts.length&&budget>0;i++){var post=db.posts[i];
  if(post.status!=="approved"||(post.visibility||"public")!=="public")continue;
  post.comments=post.comments||[];
  var target=post.remoteVideo?5:0;
  if(post.comments.length>=target)continue;
  var add=Math.min(target-post.comments.length,2,budget);
  for(var k=0;k<add;k++){var cu=seeds[Math.floor(Math.random()*seeds.length)];
   var c={id:"c-f"+now.toString(36)+i+"-"+k,author:cu.name,authorId:cu.id,
    authorVerify:cu.verify||null,text:nxSeedCommentText(post,post.comments),likes:[],replies:[],
    region:cu.ipRegion||"",status:"approved",at:now-Math.floor(Math.random()*72*36e5)};
   nxMaybeReplyChain(db,post,c,seeds,now);
   post.comments.push(c);budget--;changed=true;}}
 if(changed)saveLocal(db);return changed;}

function lProcessRealTraffic(db,now){now=now||Date.now();var changed=false;
 var byId={};db.users.forEach(function(u){byId[u.id]=u;});
 var seeds=db.users.filter(function(u){return (u.seed||u.bot)&&!u.banned&&u.id!=="assistant";});
 db.posts.forEach(function(post){
  var author=byId[post.authorId];if(!lIsRealUser(author))return;
  if((post.visibility||"public")!=="public")return;
  /* 待审真实作品:种子审核团10分钟后放行(严重违规已在发布时拦截),不再无限待审0浏览 */
  if(post.status==="pending"&&now-(post.at||now)>10*60000&&post.riskLevel!=="block"){
   post.status="approved";post.review=null;changed=true;
   lNotify(db,author.id,"system","system","你的作品已通过审核，开始推流了。",{postId:post.id});}
  if(post.status!=="approved")return;
  if(!post.traffic){post.traffic=lTrafficPlan(post,now);changed=true;}
  var t=post.traffic,elapsedH=Math.max(0,(now-t.startedAt)/36e5);
  var prog=1-Math.exp(-elapsedH/Math.max(1,t.tauH)); /* 先快后慢,涨到目标停 */
  if(elapsedH<0.02)prog=Math.max(prog,0.015); /* 发布即有首批浏览,不为0 */
  var wantViews=Math.min(20000,Math.round(t.targetViews*prog));
  if(elapsedH>=0.25)wantViews=Math.max(wantViews,t.coldPool||300); /* 冷启动池先给满200-500再阶梯放量 */
  if(wantViews>(post.views||0)){post.views=wantViews;changed=true;}
  function grow(kind,target,done,apply){var want=Math.round(target*prog);
   var n=Math.min(want-done,8);if(n<=0)return done;
   var pool=seeds.filter(function(u){return u.id!==author.id;});
   for(var i=0;i<n&&pool.length;i++){var u=pool[Math.floor(Math.random()*pool.length)];
    if(apply(u))done++;}
   if(n>0)changed=true;return done;}
  t.seedLikes=grow("like",t.targetLikes,t.seedLikes,function(u){
   post.likes=post.likes||[];if(post.likes.indexOf(u.id)>=0)return false;
   post.likes.push(u.id);return true;});
  t.seedCollects=grow("collect",t.targetCollects,t.seedCollects,function(u){
   post.collects=post.collects||[];if(post.collects.indexOf(u.id)>=0)return false;
   post.collects.push(u.id);u.collects=u.collects||[];
   if(u.collects.indexOf(post.id)<0)u.collects.push(post.id);return true;});
  t.seedFollows=grow("follow",t.targetFollows,t.seedFollows,function(u){
   u.following=u.following||[];if(u.following.indexOf(author.id)>=0)return false;
   u.following.push(author.id);return true;});
  var wantC=Math.round(t.targetComments*prog);
  while(t.seedComments<wantC&&seeds.length){var cu=seeds[Math.floor(Math.random()*seeds.length)];
   var txt=nxSeedCommentText(post,post.comments);
   post.comments=post.comments||[];
   var nc={id:"c-t"+now.toString(36)+t.seedComments,author:cu.name,authorId:cu.id,
    authorVerify:cu.verify||null,text:txt,likes:[],replies:[],region:cu.ipRegion||post.city||"",
    status:"approved",at:Math.min(now,(post.at||now)+Math.round(elapsedH*36e5*(0.3+Math.random()*0.7)))};
   nxMaybeReplyChain(db,post,nc,seeds,now);
   post.comments.push(nc);
   t.seedComments++;changed=true;
   lNotify(db,author.id,cu.id,"comment",cu.name+" 评论了你："+txt.slice(0,60),{postId:post.id});}
  if(t.seedLikes>0&&!t.likeNotified){t.likeNotified=1;
   lNotify(db,author.id,"system","like","你的作品开始被推荐了，已有 "+post.views+" 次浏览、"+t.seedLikes+" 个赞。",{postId:post.id});}
  t.lastTick=now;post.updatedAt=now;});
 if(changed)saveLocal(db);return changed;}

function lHot(db,force){var now=Date.now(),hour=Math.floor(now/36e5)*36e5;
 lPromoteScheduled(db);
 var realtime=window.NX415X?window.NX415X.computeRealtime(db.posts,now,lHotPrevRanks):null;
 if(realtime){lHotPrevRanks={};realtime.items.forEach(function(t){lHotPrevRanks[t.topic]=t.rank;});}
 if(!force&&db.hotSnapshots[hour])
   return Object.assign({},db.hotSnapshots[hour],{realtime:realtime,
     snapshotNote:"每小时榜单快照："+new Date(hour).toLocaleTimeString("zh-CN",{hour12:false})+" 整点留档。"});
 var byId={};db.users.forEach(function(u){byId[u.id]=u;});
 var prev=db.hotSnapshots[hour-36e5],ranks={};
 if(prev){prev.topics.forEach(function(t){ranks["topic:"+t.topic]=t.rank;});
  prev.posts.forEach(function(t){ranks["post:"+t.id]=t.rank;});}
 var snap=MOD.hotList(db.posts.filter(function(x){return (x.visibility||"public")==="public";}),byId,now,ranks);
 snap.categories=V3.hotByCategory(db.posts,byId,now,ranks,MOD);snap.categoryList=V3.HOT_CATEGORIES;
 db.hotSnapshots[hour]=snap;saveLocal(db);
 return Object.assign({},snap,{realtime:realtime,
   snapshotNote:"每小时榜单快照："+new Date(hour).toLocaleTimeString("zh-CN",{hour12:false})+" 整点留档。"});}
async function sha256(s){var buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));
 return Array.from(new Uint8Array(buf)).map(function(b){return b.toString(16).padStart(2,"0");}).join("");}
function regionScore(){var sc=0;if(signals.ipCountry==="CN")sc+=60;if(signals.gpsMainland)sc+=60;
 if(signals.tz==="Asia/Shanghai"||signals.tz==="Asia/Urumqi")sc+=20;if(signals.lang==="zh-CN")sc+=5;return sc;}
function passStored(){return store.get("nexcn.pass","");}

async function api(path,method,bodyObj){
 if(API_BASE){try{
   var r=await fetch(API_BASE+path,{method:method||"GET",headers:{"Content-Type":"application/json",
     "Authorization":token?"Bearer "+token:""},body:bodyObj?JSON.stringify(bodyObj):undefined});
   var j=await r.json().catch(function(){return{};});
   if(r.ok){online=true;return j;}
   var err=new Error(j.error||("HTTP "+r.status));err.httpStatus=r.status;throw err;
 }catch(e){if(e.httpStatus)throw e; // 服务端已响应（校验/权限错误）不回退本机，避免双写
   online=false;}}
 return localApi(path,method,bodyObj);
}
function lCleanDmMedia(m){if(!m||typeof m!=="object")return null;
 var kind=["video","image","voice"].indexOf(m.kind)>=0?m.kind:"";if(!kind)return null;
 var url=String(m.url||"").trim().slice(0,600);
 if(!(/^(\/(uploads|assets)\/|idb:|https:\/\/)/.test(url)))return null;
 var out={kind:kind,url:url,name:String(m.name||"").slice(0,80)};
 if(kind==="voice"){out.duration=Math.max(1,Math.min(120,Number(m.duration)||1));
  out.waveform=Array.isArray(m.waveform)?m.waveform.slice(0,24)
    .map(function(x){return Math.max(0.08,Math.min(1,Number(x)||0.2));}):[];
  out.transcript=String(m.transcript||"").slice(0,300);}
 if(m.sticker){out.sticker=true;out.emoji=String(m.emoji||"").slice(0,16);
  out.label=String(m.label||"").slice(0,40);out.stickerId=String(m.stickerId||"").slice(0,60);
  out.owner=String(m.owner||"").slice(0,60);}
 return out;}
function lStickerGate(db,meU,media){if(!media||!media.sticker)return null;
 if(media.stickerId){var rec=(db.stickers||[]).filter(function(x){return x.id===media.stickerId;})[0];
  if(rec&&rec.status==="rejected")return "这个表情已被超级管理员下架，不能发送";
  if(rec){media.owner=rec.owner;media.reviewStatus=rec.status;}}
 if(!media.owner)media.owner=meU?meU.id:"";
 if(!media.reviewStatus)media.reviewStatus=meU&&meU.role==="admin"?"approved":"pending";
 return null;}
function lCleanMusic(b){var m=b&&b.music;if(!m||typeof m!=="object"||!String(m.title||"").trim())return null;
 return{title:String(m.title).slice(0,80),artist:String(m.artist||"").slice(0,60),
  playlist:String(m.playlist||"").slice(0,60),playlistId:String(m.playlistId||"").slice(0,60),
  source:"Apple Music 推荐"};}
function lDmPreview(m){if(!m)return"";
 return m.media?(((m.media.sticker?"[表情]":m.media.kind==="video"?"[视频]":"[图片]"))+(m.text?" "+m.text:"")):m.text;}

function validEmail(e){e=String(e||"").trim().toLowerCase();
 if(e.length<6||e.length>254||e.indexOf("..")>=0)return false;
 var m=/^([a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*)@([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)$/.exec(e);
 if(!m)return false;
 var tld=m[2].split(".").pop();
 if(!/^[a-z]{2,24}$/.test(tld))return false;
 if(["example.com","example.org","test.com","localhost","invalid"].indexOf(m[2])>=0)return false;
 if(["mailinator.com","tempmail.com","10minutemail.com","guerrillamail.com","yopmail.com"].indexOf(m[2])>=0)return false;
 return true;}
async function localApi(path,method,b){
 b=b||{};var db=localDb();var query={};try{lProcessCommentReplies(db);lProcessRealTraffic(db);lSeedCommentFill(db);}catch(e){}
 if(path.indexOf("?")>=0){var parts=path.split("?");path=parts[0];
  parts[1].split("&").forEach(function(kv){var a=kv.split("=");query[a[0]]=decodeURIComponent(a[1]||"");});}
 function cur(){return db.users.filter(function(u){return u.id===token;})[0];}
 if(path==="/api/captcha"){var purpose=["register","login","forgot"].indexOf(query.purpose)>=0?query.purpose:"register";
   var cemail=String(query.email||"").trim().toLowerCase();
   var rounds=purpose==="register"?2:purpose==="forgot"?1:
     window.NEXORA_CAPTCHA.loginRounds(db.users.filter(function(x){return x.email===cemail;})[0],query.deviceId||"");
   var g=window.NEXORA_CAPTCHA.generate(Math.random,rounds);
   captcha=Object.assign({cid:"local",purpose:purpose},g.public);
   captchaAnswer=g.answer;captchaRounds=rounds;captchaEmail=cemail;return captcha;}
 if(path==="/api/appeal"){db.appeals.push({id:"ap-"+Date.now(),email:b.email,text:b.text,at:Date.now(),status:"pending"});
   saveLocal(db);return{ok:true,msg:"申诉已收到（本机模式），管理员在「我的」审核。"};}
 if(path==="/api/pass/verify"){var h=await sha256(String(b.code||"").trim().toUpperCase());
   return{ok:db.passCodes.some(function(x){return x.hash===h&&!x.revoked;})};}
 if(path==="/api/register"||path==="/api/login"||path==="/api/forgot"){
   if(b.website)throw new Error("验证失败");
   var email=String(b.email||"").trim().toLowerCase();
   if(!validEmail(email))throw new Error("邮箱格式不正确或为临时邮箱，请填写真实有效的邮箱后再获取验证码");
   var needRounds=path==="/api/register"?2:path==="/api/forgot"?1:
     window.NEXORA_CAPTCHA.loginRounds(db.users.filter(function(x){return x.email===email;})[0],String(b.deviceId||""));
   if(captchaRounds<needRounds||(captchaEmail&&captchaEmail!==email)||
      !window.NEXORA_CAPTCHA.check(captchaAnswer,b.captcha))
     throw new Error("人机验证没通过：请完成全部小轮选图并把滑块拖到指定位置，再重试");
   captchaAnswer=null;
   if(b.agree!==true||b.agreementVersion!==AGREEMENT_VERSION)
     throw new Error("AGREEMENT_REQUIRED: 请先阅读并同意《奈索拉用户服务协议》后，再进行邮箱验证与注册/登录");
   if(regionVerdict().blocked&&!passStored()&&!regionOwnerExempt(email))
     throw new Error("REGION_BLOCKED: 你的信号更像大陆以外地区，中国版暂不支持当前地区；误判请验证设备位置/电话卡地区，或用通行码/申诉。");
   var prov=["qq","163"].indexOf(b.provider)>=0?b.provider:"";
   var presetUser=db.users.filter(function(x){
     return x.email===email&&x.preset&&!x.pwHash;})[0];
   if(presetUser&&path!=="/api/forgot"){
     if(String(b.password||"").length<8)
       throw new Error("密码至少8位，首次登录将用此密码认领预置账号");
     presetUser.salt=Math.random().toString(36).slice(2);
     presetUser.pwHash=await sha256(presetUser.salt+b.password);
     presetUser.claimedAt=Date.now();presetUser.role="admin";presetUser.knownDevices=[String(b.deviceId||"default").slice(0,80)];
     presetUser.agreementVersion=AGREEMENT_VERSION;
     var sid0="sess-"+Date.now().toString(36);
     lLogActivity(db,presetUser,"login","预置账号认领登录");db.localSessions.push({id:sid0,userId:presetUser.id,
       device:String(b.device||"本机设备").slice(0,120),
       createdAt:Date.now(),lastAt:Date.now()});
     store.set("nexcn.sessionId",sid0);saveLocal(db);
     return{token:presetUser.id,user:pub(presetUser),claimed:true,
       msg:"预置账号认领成功，之后用同一密码直接登录"};
   }
   if(path==="/api/register"||(path==="/api/login"&&b.autoRegister===true&&
       !db.users.some(function(u){return u.email===email;}))){
     if(String(b.password||"").length<8)throw new Error("密码至少8位，未注册邮箱将用此密码自动注册");
     if(db.users.some(function(u){return u.email===email;}))throw new Error("该邮箱已注册，请直接登录");
     var salt=Math.random().toString(36).slice(2);
     var u={id:"u-"+Date.now().toString(36),publicId:lUniquePublicId(db),username:lUniqueUsername(db,email),
       bio:"",avatar:"",cover:"",blocked:[],privacy:{showCollects:true,allowDm:true,showFollowers:true,showFollowing:true},
       name:String(b.name||"").slice(0,24)||email.split("@")[0],email:email,
       salt:salt,pwHash:await sha256(salt+b.password),
       inviteCode:"",points:50,memberUntil:0,creditScore:100,strikes:0,following:[],collects:[],
       role:isSuperAdminEmail(email)?"admin":"user",verify:isSuperAdminEmail(email)?{type:"red",label:"超级管理员"}:null,agreementVersion:AGREEMENT_VERSION,agreedAt:Date.now(),simCountry:signals.simCountry||"",loginProvider:prov};
     u.myInviteCode=u.username;u.invitedCount=0;u.knownDevices=[String(b.deviceId||"default").slice(0,80)];
     db.users.push(u);
     /* 邀请奖励：邀请就送积分100。被邀请人注册成功后邀请人+100积分；防自邀刷分：同账号/同邮箱/同设备不发，同一被邀请人只发一次。 */
     var invCode=String(b.inviteCode||b.inviter||"").trim();
     if(invCode){var inviter=db.users.filter(function(x){return x.id!==u.id&&(x.myInviteCode===invCode||x.username===invCode||x.publicId===invCode);})[0];
       db.inviteLog=db.inviteLog||[];
       var devNow=String(b.deviceId||"default").slice(0,80);
       var sameDevice=inviter&&(inviter.knownDevices||[]).indexOf(devNow)>=0;
       var dup=db.inviteLog.some(function(x){return x.inviteeId===u.id||x.inviteeEmail===email||(x.deviceId===devNow&&x.inviterId===(inviter&&inviter.id));});
       if(inviter&&inviter.email!==email&&!sameDevice&&!dup){
         inviter.points=(inviter.points||0)+100;inviter.invitedCount=(inviter.invitedCount||0)+1;
         u.invitedBy=inviter.id;
         db.rewardLog=db.rewardLog||[];db.rewardLog.push({userId:inviter.id,points:100,why:"邀请好友注册奖励",inviteeId:u.id,at:Date.now()});
         db.inviteLog.push({inviterId:inviter.id,inviteeId:u.id,inviteeEmail:email,deviceId:devNow,points:100,at:Date.now()});
       }}
     var sid1="sess-"+Date.now().toString(36);
     lLogActivity(db,u,"login","注册登录");db.localSessions.push({id:sid1,userId:u.id,device:String(b.device||"本机设备").slice(0,120),
       createdAt:Date.now(),lastAt:Date.now()});store.set("nexcn.sessionId",sid1);
     saveLocal(db);return{token:u.id,user:pub(u),
       bonus:"注册赠送50积分"};}
   var u2=db.users.filter(function(x){return x.email===email;})[0];
   if(path==="/api/forgot"){
     if(u2){u2.resetCode=String(100000+Math.floor(Math.random()*900000));u2.resetExp=Date.now()+15*6e4;saveLocal(db);}
     return{ok:true,msg:"找回码已生成（云端模式发到邮箱，15分钟有效）",devCode:u2?u2.resetCode:undefined};}
   if(u2&&u2.banned)throw new Error("账号已被封禁。"+APPEAL_NOTE);
   if(!u2||u2.pwHash!==await sha256(u2.salt+b.password)){
     if(u2){u2.loginFailCount=(u2.loginFailCount||0)+1;saveLocal(db);}
     throw new Error("邮箱或密码不对");}
   u2.loginFailCount=0;
   if(isSuperAdminEmail(email)){
     var devId=String(b.deviceId||"default").slice(0,80);
     u2.knownDevices=u2.knownDevices||[];
     if(u2.knownDevices.indexOf(devId)<0){
       if(b.emailCode&&b.challengeId){
         var ch=(db.loginChallenges||[]).filter(function(x){
           return x.id===b.challengeId&&x.userId===u2.id&&x.exp>Date.now()&&!x.used;})[0];
         if(!ch||ch.codeHash!==await sha256(String(b.emailCode)+"nexora-cn"))
           throw new Error("邮箱验证码不对或已过期");
         ch.used=true;u2.knownDevices.push(devId);
       }else{
         var code=String(100000+Math.floor(Math.random()*900000));
         db.loginChallenges=db.loginChallenges||[];
         var chId="lc"+Date.now().toString(36);
         db.loginChallenges.push({id:chId,userId:u2.id,deviceId:devId,
           codeHash:await sha256(code+"nexora-cn"),exp:Date.now()+10*6e4,used:false});
         lNotify(db,u2.id,"system","system",
           "新设备登录验证：验证码已生成（邮件服务服务器上线后发到邮箱；当前为本地生成+系统通知占位，未真正发送邮件）。");
         saveLocal(db);
         return{needEmailCode:true,challengeId:chId,localCode:code,
           msg:"新设备登录：密码已通过，请输入邮箱验证码完成登录。邮件服务服务器上线前为本地生成+系统通知占位，未真正发送邮件。"};
       }
     }
   }
   applySuperAdminRoles(db);
   if(prov)u2.loginProvider=prov;
   var sid2="sess-"+Date.now().toString(36);
   lLogActivity(db,u2,"login","登录");db.localSessions.push({id:sid2,userId:u2.id,device:String(b.device||"本机设备").slice(0,120),
     createdAt:Date.now(),lastAt:Date.now()});store.set("nexcn.sessionId",sid2);
   lNotify(db,u2.id,"system","system","新设备登录提醒："+String(b.device||"本机设备").slice(0,80)+"（本机模式）");
   saveLocal(db);return{token:u2.id,user:pub(u2)};}
 if(path==="/api/reset"){var email2=String(b.email||"").trim().toLowerCase();
   var u3=db.users.filter(function(x){return x.email===email2;})[0];
   if(!u3||u3.resetCode!==String(b.code||"")||u3.resetExp<Date.now())throw new Error("找回码不对或已过期");
   if(String(b.password||"").length<8)throw new Error("新密码至少8位");
   u3.salt=Math.random().toString(36).slice(2);u3.pwHash=await sha256(u3.salt+b.password);
   delete u3.resetCode;saveLocal(db);return{ok:true,msg:"密码已重置，请重新登录"};}
 if(path==="/api/qr/scan"){db.qrLogins=db.qrLogins||[];
   var q=db.qrLogins.filter(function(x){return x.qrToken===String(b.qrToken||"")&&
     x.exp>Date.now()&&!x.requestId;})[0];
   if(!q)throw new Error("二维码无效或已过期，请在已登录设备重新生成");
   q.requestId="qr"+Date.now().toString(36);q.status="pending";
   q.device=String(b.device||"").slice(0,120);saveLocal(db);
   return{ok:true,requestId:q.requestId,status:"pending",
     msg:"已扫码，等待已登录设备确认（本地版流程，服务器上线后跨设备生效）"};}
 if(path==="/api/qr/status"){db.qrLogins=db.qrLogins||[];
   var q2=db.qrLogins.filter(function(x){return x.requestId===String(b.requestId||"");})[0];
   if(!q2)throw new Error("扫码请求不存在");
   if(q2.status!=="confirmed")return{status:q2.status};
   if(q2.consumed)throw new Error("扫码登录已使用");
   q2.consumed=true;var qu=db.users.filter(function(x){return x.id===q2.userId;})[0];
   var sidq="sess-"+Date.now().toString(36);
   lLogActivity(db,qu,"login","扫码登录");db.localSessions.push({id:sidq,userId:qu.id,device:q2.device||"扫码设备",
     createdAt:Date.now(),lastAt:Date.now()});store.set("nexcn.sessionId",sidq);
   saveLocal(db);return{status:"confirmed",token:qu.id,user:pub(qu)};}
 if(path==="/api/qr/create"){var meQ=cur();if(!meQ)throw new Error("请先登录");
   db.qrLogins=db.qrLogins||[];
   var qrToken=Array.from(crypto.getRandomValues(new Uint8Array(16)))
     .map(function(x){return ("0"+x.toString(16)).slice(-2);}).join("");
   db.qrLogins.push({qrToken:qrToken,userId:meQ.id,exp:Date.now()+5*6e4,status:"waiting"});
   saveLocal(db);return{ok:true,qrToken:qrToken,expiresIn:300,
     note:"本地版二维码生成与确认流程，服务器上线后跨设备生效"};}
 if(path==="/api/qr/pending"){var meP=cur();if(!meP)throw new Error("请先登录");
   return{pending:(db.qrLogins||[]).filter(function(x){return x.userId===meP.id&&
     x.status==="pending"&&x.exp>Date.now();})
     .map(function(x){return{requestId:x.requestId,device:x.device||""};})};}
 if(path==="/api/qr/confirm"){var meC=cur();if(!meC)throw new Error("请先登录");
   var q3=(db.qrLogins||[]).filter(function(x){
     return x.requestId===String(b.requestId||"")&&x.userId===meC.id&&
       x.status==="pending";})[0];
   if(!q3)throw new Error("没有待确认的扫码请求");
   q3.status=b.approve===false?"rejected":"confirmed";saveLocal(db);
   return{ok:true,status:q3.status};}
 if(path==="/api/hot"){var snap=lHot(db,false);var cat=query.category||"";
   if(cat&&snap.categories&&snap.categories[cat])
     return Object.assign({},snap,{category:cat,current:snap.categories[cat]});
   return snap;}
 if(path==="/api/search"&&method!=="POST")return lSearch(db,query.q||"",cur());
 if(path==="/api/topics"&&method!=="POST")return{topics:db.topics.filter(function(t){return !t.hidden;})
   .map(function(t){return{name:t.name,intro:t.intro,category:t.category,
     posts:db.posts.filter(function(x){return x.topic===t.name&&(x.visibility||"public")==="public"&&x.status==="approved";}).length};})};
 if(path==="/api/topics/detail"&&method!=="POST")return lTopicDetail(db,query.name||"",cur());
 if(path==="/api/users/profile"&&method!=="POST"){var key=query.username||query.id||query.publicId||"";
   var tu=db.users.filter(function(x){return x.username===key||x.id===key||x.publicId===key;})[0];
   if(!tu||tu.deletedAt)throw new Error("用户不存在");return lProfile(db,tu,cur());}
 if(path==="/api/posts"&&method!=="POST"){lPromoteScheduled(db);var me0=cur();var sort=query.sort||"recommend";
   var channel=query.channel||"",typeQ=query.type||"",cityQ=String(query.city||"").slice(0,30);
   var all=db.posts.filter(function(x){return V3.canView(x,me0)&&!lBlocked(db,me0,x.authorId);});
   var SEEDH=window.NEXORA_SEED||{};
   var isPush=function(x){return SEEDH.isInternalPush?SEEDH.isInternalPush(x):!!(x.internalPush||x.officialDevDaily);};
   var internal=all.filter(function(x){return channel==="local"
     ?(SEEDH.internalForCity?SEEDH.internalForCity(x,cityQ):isPush(x)):isPush(x);});
   var list=all;
   if(channel==="video"||typeQ==="video")list=list.filter(function(x){return x.type==="video";});
   else if(typeQ)list=list.filter(function(x){return x.type===typeQ;});
   var pushChannel=["featured","local","experience","groupbuy","mall","live"].indexOf(channel)>=0;/* 关注/朋友只显示已关注者,官方内推不注入 */
   if(sort==="following"||channel==="following"){
     list=me0?list.filter(function(x){return (me0.following||[]).indexOf(x.authorId)>=0||x.authorId===me0.id;}):[];}
   else if(channel==="featured"){
     list=list.filter(function(x){return x.type==="video"||x.featured;});}
   else if(channel==="local"){
     list=cityQ?list.filter(function(x){return String(x.city||"").indexOf(cityQ)>=0;}):list;}
   else if(["experience","groupbuy","mall","live"].indexOf(channel)>=0){
     /* 库存199条按板块关键词优先，匹配不足用全部库存补齐，永不空白 */
     var kw={experience:/经验|教程|技巧|方法|攻略|学习|知识|日常|生活|记录/,
       groupbuy:/探店|美食|吃|店|餐|团购|好物|开箱|买/,
       mall:/好物|开箱|买|店|美食|吃|穿|用/,
       live:/直播|日常|记录|现场|生活/}[channel];
     var hit=list.filter(function(x){return kw.test((x.title||"")+" "+(x.text||"")+" "+(x.topic||""));});
     list=hit.concat(list.filter(function(x){return hit.indexOf(x)<0;}));}
   var mapped=list.map(function(x){return lPubPost(db,x,me0);});
   mapped.sort(sort==="latest"?function(a,c){return c.at-a.at;}:function(a,c){return c.pushScore-a.pushScore;});
   if(sort!=="latest"&&sort!=="following"&&SEEDH.dailyRotation)mapped=SEEDH.dailyRotation(mapped,50);
   if(pushChannel&&SEEDH.interleaveInternalPush){
     var internalMapped=internal.map(function(x){return lPubPost(db,x,me0);})
       .sort(function(a,c){return c.at-a.at;});
     mapped=SEEDH.interleaveInternalPush(mapped,internalMapped,4);}
   return{posts:mapped,sort:sort,channel:channel||sort};}
 if(path==="/api/groups"&&method!=="POST")return{groups:db.groups.map(function(g){return Object.assign({},g,{memberCount:g.members.length});})};
 if(path==="/api/users")return{users:[{id:"assistant",name:window.NEXORA_ASSISTANT.name,avatar:"assets/pack/seed/official-logo-03.webp",verify:{type:"red",label:"官方AI助理"},member:true,assistant:true}].concat(db.users.filter(function(x){return !x.banned;}).map(function(x){var q=pub(x);return{id:q.id,name:q.name,verify:q.verify,member:q.member,creditScore:q.creditScore,creditLevel:q.creditLevel,followLock:q.followLock,accountReset:q.accountReset,
    username:q.username,publicId:q.publicId,avatar:q.avatar,bio:q.bio};}))};
 var meU=cur();if(!meU)throw new Error("请先登录");
 var ACTIVITY_MAP={"/api/posts":"发作品","/api/posts/like":"点赞",
  "/api/posts/comment":"评论","/api/posts/share":"分享","/api/posts/collect":"收藏",
  "/api/posts/report":"举报","/api/users/follow":"关注","/api/messages/send":"私信",
  "/api/checkin":"签到","/api/wallet/exchange":"兑换奈索币","/api/profile/like":"主页点赞"};
 lRecoverHealth(meU);
 if(ACTIVITY_MAP[path])lLogActivity(db,meU,ACTIVITY_MAP[path],
  String(b.title||b.text||b.postId||b.userId||"").slice(0,80));
 if(path==="/api/me")return{user:pub(meU)};
 if(path==="/api/region/verify"){var rv=regionVerdict();meU.lastRegionCheck=Date.now();
   if(signals.simCountry)meU.simCountry=signals.simCountry;saveLocal(db);
   if(rv.blocked&&!passStored()&&!regionOwnerExempt(meU.email))throw new Error("REGION_BLOCKED: 复核显示更像大陆以外地区，中国版暂不支持当前地区，误判可申诉。");
   return{ok:true,region:rv,user:pub(meU),msg:"地区复核通过（中国版）"};}
 if(path==="/api/assistant/ask"){var q=String(b.text||"").slice(0,500);var amedia=lCleanDmMedia(b.media);
   db.messages.push({id:"m-"+Date.now().toString(36),from:meU.id,to:"assistant",fromName:meU.name,fromVerify:pub(meU).verify,text:q,media:amedia||undefined,at:Date.now()});
   var rp={id:"m-"+(Date.now()+1).toString(36),from:"assistant",to:meU.id,fromName:window.NEXORA_ASSISTANT.name,fromVerify:{type:"red",label:"官方AI助理"},text:window.NEXORA_ASSISTANT.answer(q||(amedia?(amedia.kind==="video"?"视频":"图片"):"")),at:Date.now()};
   db.messages.push(rp);saveLocal(db);return{ok:true,answer:rp.text,message:rp};}
 if(path==="/api/logout")return{ok:true};
 if(path==="/api/posts"){var type=["text","image","video","article"].indexOf(b.type)>=0?b.type:"text";
   var text=String(b.text||"").trim().slice(0,type==="article"?5000:500);
   var title=String(b.title||"").trim().slice(0,80);
   var images=(Array.isArray(b.images)?b.images:[]).slice(0,9)
     .map(function(x){return String(x||"").trim();})
     .filter(function(x){return V3.isImageUrl(x)&&(x.indexOf("data:")!==0||x.length<600000);});
   var videoUrl=V3.cleanUrl(b.videoUrl);
   if(type==="video"&&!videoUrl)throw new Error("视频帖需要视频URL或本地视频");
   if(type==="image"&&!images.length&&!text)throw new Error("图片帖需要图片URL/本地图片或文字说明");
   if(type==="article"&&(!title||text.length<20))throw new Error("长文章需要标题且正文至少20字");
   if(!text&&!title&&!images.length&&!videoUrl)throw new Error("内容不能为空");
   if(lMuted(meU))throw new Error("MUTED: 你已被禁言至 "+new Date(meU.mutedUntil).toLocaleString());
   var scan=MOD.scan(title+" "+text+" "+String(b.topic||""));
   if(scan.action==="block"){var st=lStrike(db,meU,"发帖严重违规");saveLocal(db);
     throw new Error("CONTENT_BLOCKED: 内容含严重违规信息（"+scan.categories.join("、")+"），已拦截。本次处罚："+st.action+"（累计重大违规"+st.strikes+"次，"+lHealthText(meU)+"）。");}
   var quality=MOD.quality(text,b.topic,b.city);
   var post={id:"p-"+Date.now().toString(36),type:type,title:title,images:images,videoUrl:videoUrl,
     cover:V3.cleanUrl(b.cover)||(images[0]&&images[0].indexOf("data:")!==0?images[0]:""),
     visibility:["public","followers","private"].indexOf(b.visibility)>=0?b.visibility:"public",
     commentPerm:["all","followers","none"].indexOf(b.commentPerm)>=0?b.commentPerm:"all",
     hotCategory:V3.CATEGORY_KEYS.indexOf(b.hotCategory)>=0?b.hotCategory:"",
     author:meU.name,authorId:meU.id,authorVerify:pub(meU).verify,text:text,
     city:String(b.city||"").slice(0,30),topic:String(b.topic||"").slice(0,30),groupId:b.groupId||"",daily:!!b.daily,music:lCleanMusic(b)||undefined,
     likes:[],comments:[],shares:0,collects:[],views:0,qualityScore:quality,riskLevel:scan.action,
     status:(scan.action==="review"||(meU.role!=="admin"&&(images.some(function(x){return x.indexOf("/uploads/")===0||x.indexOf("idb:")===0;})||videoUrl.indexOf("/uploads/")===0||videoUrl.indexOf("idb:")===0)))?"pending":"approved",
     review:scan.action==="review"?{categories:scan.categories,at:Date.now()}:null,at:Date.now(),updatedAt:Date.now()};
   var schedAt=Number(b.scheduledAt||0);
   if(schedAt>Date.now()+60000&&post.status==="approved"){
     post.status="scheduled";post.at=schedAt;post.scheduledAt=schedAt;}
   if(post.topic)lEnsureTopic(db,post.topic,post.hotCategory,b.topicIntro,meU.id);
   db.posts.push(post);
   if(post.status==="scheduled"){saveLocal(db);return{post:lPubPost(db,post,meU),user:pub(meU),
     msg:"已定时，将于 "+new Date(post.at).toLocaleString()+" 发布"};}
   if(post.status==="pending"){saveLocal(db);return{post:lPubPost(db,post,meU),user:pub(meU),
     msg:scan.action==="review"?"已提交人工审核（疑似："+scan.categories.join("、")+"），通过后进入信息流与热榜。":"作品已提交官方审核，审核通过后进入信息流与热榜。"};}
   if(lIsRealUser(meU)){post.traffic=lTrafficPlan(post,Date.now());post.views=Math.max(post.views||0,3+Math.floor(Math.random()*18));}
   lReward(db,meU,5+(quality>=70?5:0),"发帖");if(scan.action==="allow")lPunish(db,meU,1,"正常发帖");
   saveLocal(db);return{post:lPubPost(db,post,meU),user:pub(meU),
     msg:scan.action==="warn"?"已发布（轻微风险，推流权重已降低）":"已发布 +"+(5+(quality>=70?5:0))+"积分"};}
 if(path==="/api/posts/delete"||path==="/api/posts/visibility"){
   var dp=db.posts.filter(function(x){return x.id===b.postId;})[0];if(!dp)throw new Error("帖子不存在");
   if(dp.authorId!==meU.id&&meU.role!=="admin")throw new Error("只能操作自己的作品");
   if(path.endsWith("delete")){var removedLikes=(dp.likes||[]).length+(dp.likeBoost||0);
     db.deletedPostIds=db.deletedPostIds||[];if(db.deletedPostIds.indexOf(dp.id)<0)db.deletedPostIds.push(dp.id);
     db.posts=db.posts.filter(function(x){return x.id!==dp.id;});
     db.users.forEach(function(u){u.collects=(u.collects||[]).filter(function(id){return id!==dp.id;});});
     var authorLikedTotal=db.posts.filter(function(x){return x.authorId===dp.authorId;})
       .reduce(function(n,x){return n+(x.likes||[]).length+(x.likeBoost||0);},0);
     saveLocal(db);return{ok:true,removedLikes:removedLikes,authorLikedTotal:authorLikedTotal};}
   dp.visibility=["public","private","followers"].indexOf(b.visibility)>=0?b.visibility:"public";
   dp.updatedAt=Date.now();saveLocal(db);return{ok:true,post:lPubPost(db,dp,meU)};}
 if(path==="/api/posts/like"||path==="/api/posts/comment"||path==="/api/posts/share"||path==="/api/posts/collect"||path==="/api/posts/view"){
   var p=db.posts.filter(function(x){return x.id===b.postId;})[0];if(!p)throw new Error("帖子不存在");
   if(!V3.canView(p,meU))throw new Error("该内容不可见（可见范围限制）");p.updatedAt=Date.now();
   var author=db.users.filter(function(x){return x.id===p.authorId;})[0];
   if(path.endsWith("view")){p.views=(p.views||0)+1;saveLocal(db);return{ok:true,views:p.views,post:lPubPost(db,p,meU)};}
   if(path.endsWith("like")){var i=p.likes.indexOf(meU.id);
     if(i>=0)p.likes.splice(i,1);else{p.likes.push(meU.id);
       if(author&&author.id!==meU.id){lReward(db,author,1,"被点赞");
         lNotify(db,author.id,meU.id,"like",meU.name+" 赞了你的"+(p.type==="video"?"视频":"动态"),{postId:p.id});}}}
   else if(path.endsWith("share")){p.shares=(p.shares||0)+1;
     if(author&&author.id!==meU.id){lReward(db,author,3,"被分享");
       lNotify(db,author.id,meU.id,"share",meU.name+" 转发了你的动态",{postId:p.id});}
     lReward(db,meU,2,"分享动态");}
   else if(path.endsWith("collect")){p.collects=p.collects||[];meU.collects=meU.collects||[];
     var ci=p.collects.indexOf(meU.id);
     if(ci>=0){p.collects.splice(ci,1);meU.collects=meU.collects.filter(function(x){return x!==p.id;});}
     else{p.collects.push(meU.id);if(meU.collects.indexOf(p.id)<0)meU.collects.push(p.id);
       if(author&&author.id!==meU.id){lReward(db,author,2,"被收藏");
         lNotify(db,author.id,meU.id,"collect",meU.name+" 收藏了你的动态",{postId:p.id});}}}
   else{if(!V3.commentAllowed(p,meU))
       throw new Error("作者已限制评论权限（"+(p.commentPerm==="none"?"关闭评论":"仅粉丝可评论")+"）");
     if(lMuted(meU))throw new Error("MUTED: 你已被禁言");
     var t=String(b.text||"").trim().slice(0,200);var cmedia=lCleanDmMedia(b.media);
     if(b.media&&!cmedia)throw new Error("媒体格式不对，请重新选表情");
     if(!t&&!cmedia)throw new Error("评论不能为空");
     var gateErr=lStickerGate(db,meU,cmedia);if(gateErr)throw new Error(gateErr);
     var cscan=MOD.scan(t);
     if(cscan.action==="block"){var cst=lStrike(db,meU,"评论严重违规");saveLocal(db);
       throw new Error("CONTENT_BLOCKED: 评论含严重违规信息（"+cscan.categories.join("、")+"），已拦截。处罚："+cst.action+"（"+lHealthText(meU)+"）");}
     var cstatus=(cscan.action==="review"||(cmedia&&meU.role!=="admin"))?"pending":"approved";
     var _nc={id:"c-"+Date.now().toString(36),author:meU.name,authorId:meU.id,authorVerify:pub(meU).verify,text:t,media:cmedia||undefined,likes:[],replies:[],region:p.city||"",
       status:cstatus,at:Date.now()};p.comments.push(_nc);
     if(cstatus==="approved")lScheduleCommentReply(db,p,_nc,meU);
     if(cstatus==="pending"){saveLocal(db);return{post:lPubPost(db,p,meU),msg:cmedia?"表情评论已提交官方审核，通过后显示。":"评论已提交人工审核，通过后显示。"};}
     lReward(db,meU,2,"发表评论");
     if(author&&author.id!==meU.id){lReward(db,author,2,"收到评论");
       lNotify(db,author.id,meU.id,"comment",meU.name+" 评论了你："+(t||"[表情]").slice(0,60),{postId:p.id});}}
   saveLocal(db);return{post:lPubPost(db,p,meU),user:pub(meU)};}
 if(path==="/api/posts/comment-like"||path==="/api/posts/comment-reply"){
   var cp=db.posts.filter(function(x){return x.id===b.postId;})[0];if(!cp)throw new Error("帖子不存在");
   var cc=(cp.comments||[]).filter(function(x){return x.id===b.commentId;})[0];if(!cc)throw new Error("评论不存在");
   cc.likes=cc.likes||[];cc.replies=cc.replies||[];
   if(path.endsWith("comment-like")){var li=cc.likes.indexOf(meU.id);
     if(li>=0)cc.likes.splice(li,1);else cc.likes.push(meU.id);}
   else{if(lMuted(meU))throw new Error("MUTED: 你已被禁言");
     var rt=String(b.text||"").trim().slice(0,200);if(!rt)throw new Error("回复不能为空");
     var rscan=MOD.scan(rt);
     if(rscan.action==="block"){var rst=lStrike(db,meU,"评论回复严重违规");saveLocal(db);
       throw new Error("CONTENT_BLOCKED: 回复含严重违规信息，已拦截。处罚："+rst.action);}
     cc.replies.push({id:"r-"+Date.now().toString(36),author:meU.name,authorId:meU.id,text:rt,at:Date.now(),
       replyToAuthor:String(b.replyToAuthor||"").slice(0,40)});
     if(cc.authorId&&cc.authorId!==meU.id)lNotify(db,cc.authorId,meU.id,"comment",
       meU.name+" 回复了你的评论："+rt.slice(0,60),{postId:cp.id});}
   saveLocal(db);return{ok:true,post:lPubPost(db,cp,meU)};}
 if(path==="/api/users/report"||path==="/api/topics/report"){
   var targetType=path.indexOf("topics")>=0?"topic":"user";
   var tid=targetType==="topic"?String(b.topic||"").slice(0,30):String(b.userId||"").slice(0,60);
   if(!tid)throw new Error("举报对象不能为空");
   db.reports.push({id:"rp-"+Date.now().toString(36),targetType:targetType,postId:"",
     postText:targetType==="topic"?"话题 #"+tid:"用户 "+tid,
     authorId:targetType==="user"?tid:"",topic:targetType==="topic"?tid:"",
     reporterId:meU.id,reporter:meU.name,
     reason:String(b.reason||(b.category==="harassment"?"骚扰举报":"疑似违规")).slice(0,200),
     category:String(b.category||"").slice(0,30),at:Date.now(),status:"pending"});
   saveLocal(db);return{ok:true,msg:"举报已提交，红V管理员审核；举报属实奖励+10积分。骚扰举报可同时拉黑对方。"};}
 if(path==="/api/posts/report"){var rp=db.posts.filter(function(x){return x.id===b.postId;})[0];
   if(!rp)throw new Error("帖子不存在");
   if(db.reports.some(function(r){return r.postId===rp.id&&r.reporterId===meU.id&&r.status==="pending";}))
     throw new Error("你已举报过这条动态，管理员处理中");
   db.reports.push({id:"rp-"+Date.now().toString(36),postId:rp.id,postText:rp.text.slice(0,120),
     authorId:rp.authorId,reporterId:meU.id,reporter:meU.name,reason:String(b.reason||"疑似违规").slice(0,200),
     at:Date.now(),status:"pending"});
   saveLocal(db);return{ok:true,msg:"举报已提交，红V管理员审核；举报属实奖励+10积分。"};}
 if(path==="/api/users/follow"){var ft=db.users.filter(function(x){return x.id===b.userId;})[0];
   if(!ft||ft.id===meU.id)throw new Error("不能关注该用户");
   if(lBlocked(db,meU,ft.id))throw new Error("已拉黑或被对方拉黑，不能关注");
   meU.following=meU.following||[];var fi=meU.following.indexOf(ft.id);
   if(ft.followLock&&fi<0)throw new Error("该账号已被重置，禁止关注");
   if(fi>=0)meU.following.splice(fi,1);else{meU.following.push(ft.id);lReward(db,ft,2,"被关注");
     lNotify(db,ft.id,meU.id,"follow",meU.name+" 关注了你",{});}
   saveLocal(db);return{ok:true,following:fi<0,user:pub(meU)};}
 if(path==="/api/profile/like"){var plt=db.users.filter(function(x){return x.id===b.userId;})[0];
   if(!plt||plt.id===meU.id)throw new Error("不能给自己主页点赞");
   if(lBlocked(db,meU,plt.id))throw new Error("已拉黑或被对方拉黑");
   plt.profileLikes=plt.profileLikes||{};
   var plc=plt.profileLikes[meU.id]||{count:0,at:0};
   if(plc.count>=5)throw new Error("每位访客最多给主页点 5 次赞，你已点满");
   plc.count+=1;plc.at=Date.now();plt.profileLikes[meU.id]=plc;lRecordVisit(plt,meU);
   lNotify(db,plt.id,meU.id,"profile_like",meU.name+" 给你的主页点了赞（第 "+plc.count+" 次）",{});
   saveLocal(db);return{ok:true,profileLikeCount:lProfileLikeTotal(plt),
     myProfileLikes:plc.count,msg:"已给主页点赞 "+plc.count+"/5"};}
 if(path==="/api/profile/visitors"){var plikes=meU.profileLikes||{};
   var vlist=(meU.profileVisitors||[]).map(function(v){
     var x=db.users.filter(function(y){return y.id===v.id;})[0];
     return{id:v.id,name:x?x.name:"已注销用户",username:x?x.username:"",
      avatar:x?x.avatar||"":"",at:v.at,visits:v.visits||1,
      likes:plikes[v.id]?plikes[v.id].count:0};})
    .sort(function(a,c){return c.at-a.at;});
   return{visitors:vlist,profileLikeCount:lProfileLikeTotal(meU)};}
 if(path==="/api/messages/conversations"){
   var convs=db.users.filter(function(u){return u.id!==meU.id&&!u.banned&&!u.deletedAt;}).map(function(u){
     var ms=db.messages.filter(function(m){return !m.groupId&&((m.from===meU.id&&m.to===u.id)||(m.from===u.id&&m.to===meU.id));})
       .sort(function(a,c){return c.at-a.at;});
     var last=ms[0];
     return{id:u.id,name:u.name,username:u.username,publicId:u.publicId,avatar:u.avatar||"",bio:u.bio||"",
       verify:pub(u).verify,assistant:false,lastMessage:last?((last.from===meU.id?"我：":"")+lDmPreview(last)):"",
       lastAt:last?last.at:0,unread:ms.filter(function(m){return m.to===meU.id&&!m.read;}).length};});
   var ams=db.messages.filter(function(m){return !m.groupId&&((m.from===meU.id&&m.to==="assistant")||(m.from==="assistant"&&m.to===meU.id));})
     .sort(function(a,c){return c.at-a.at;});
   convs.unshift({id:"assistant",name:window.NEXORA_ASSISTANT.name,username:"nexoraAssistant",publicId:"",
     avatar:"assets/pack/seed/official-logo-03.webp",bio:"官方AI助理 · 有应必答",verify:{type:"red",label:"官方AI助理"},assistant:true,
     lastMessage:ams[0]?((ams[0].from===meU.id?"我：":"")+lDmPreview(ams[0])):"官方AI助理 · 有应必答",
     lastAt:ams[0]?ams[0].at:Date.now(),unread:ams.filter(function(m){return m.to===meU.id&&!m.read;}).length});
   var withMsgs=convs.filter(function(c){return c.assistant||c.lastAt>0;});
   withMsgs.sort(function(a,c){return ((c.assistant?1:0)-(a.assistant?1:0))||((c.lastAt||0)-(a.lastAt||0));});
   return{conversations:withMsgs};}
 if(path==="/api/messages/list"){var list=db.messages.filter(function(m){
     return !m.groupId&&((m.from===meU.id&&m.to===b.with)||(m.from===b.with&&m.to===meU.id));})
     .sort(function(a,c){return a.at-c.at;});
   list.forEach(function(m){if(m.to===meU.id)m.read=true;});saveLocal(db);
   return{messages:list};}
 if(path==="/api/messages/send"){var mt=String(b.text||"").trim().slice(0,500);
   var mmedia=lCleanDmMedia(b.media);
   if(b.media&&!mmedia)throw new Error("媒体格式不对，请重新选图片或视频");
   var mGate=lStickerGate(db,meU,mmedia);if(mGate)throw new Error(mGate);
   if(!mt&&!mmedia)throw new Error("消息不能为空");
   var mscan=MOD.scan(mt);
   if(mscan.action==="block"){var mst=lStrike(db,meU,"私信严重违规");saveLocal(db);
     throw new Error("CONTENT_BLOCKED: 消息含严重违规信息（"+mscan.categories.join("、")+"），已拦截。处罚："+mst.action+"（"+lHealthText(meU)+"）");}
   if(lMuted(meU)&&b.to!=="assistant")throw new Error("MUTED: 禁言期间不能私信（可私信小助手申诉）");
   if(b.to==="assistant"){var am={id:"m-"+Date.now().toString(36),from:meU.id,to:"assistant",fromName:meU.name,fromVerify:pub(meU).verify,text:mt,media:mmedia||undefined,at:Date.now()};
     var ar={id:"m-"+(Date.now()+1).toString(36),from:"assistant",to:meU.id,fromName:window.NEXORA_ASSISTANT.name,fromVerify:{type:"red",label:"官方AI助理"},text:window.NEXORA_ASSISTANT.answer(mt||(mmedia?(mmedia.kind==="video"?"视频":"图片"):"")),at:Date.now()};
     db.messages.push(am,ar);saveLocal(db);return{message:am,reply:ar};}
   var to=db.users.filter(function(x){return x.id===b.to;})[0];
   if(!to||b.to==="admin"||b.to==="nexora-official"){
    // 种子/官方作者兜底：转官方小助手并提示已转交，不报错死路
    var tam={id:"m-"+Date.now().toString(36),from:meU.id,to:"assistant",fromName:meU.name,fromVerify:pub(meU).verify,text:mt,media:mmedia||undefined,at:Date.now(),transferredFrom:String(b.to||"")};
    var tar={id:"m-"+(Date.now()+1).toString(36),from:"assistant",to:meU.id,fromName:window.NEXORA_ASSISTANT.name,fromVerify:{type:"red",label:"官方AI助理"},text:"已转交官方小助手，我来帮你处理。"+window.NEXORA_ASSISTANT.answer(mt||(mmedia?(mmedia.kind==="video"?"视频":"图片"):"")),at:Date.now()};
    db.messages.push(tam,tar);saveLocal(db);
    return{message:tam,reply:tar,transferred:true,msg:"已转交官方小助手"};}
   if(lBlocked(db,meU,to.id))throw new Error("已拉黑或被对方拉黑，不能私信（可在「我的→拉黑名单」管理）");
   if(to.privacy&&to.privacy.allowDm===false&&(to.following||[]).indexOf(meU.id)<0)
     throw new Error("对方已关闭陌生人私信");
   var m={id:"m-"+Date.now().toString(36),from:meU.id,to:to.id,fromName:meU.name,fromVerify:pub(meU).verify,text:mt,media:mmedia||undefined,at:Date.now(),read:false};
   db.messages.push(m);saveLocal(db);return{message:m};}
 if(path==="/api/stickers/register"){var surl=String(b.url||"").trim().slice(0,600);
   if(!(/^(\/(uploads|assets)\/|idb:|https:\/\/)/.test(surl)))throw new Error("表情图片地址不对");
   db.stickers=db.stickers||[];
   var srec=db.stickers.filter(function(x){return x.owner===meU.id&&x.url===surl;})[0];
   if(!srec){srec={id:"stk-"+Date.now().toString(36)+Math.random().toString(36).slice(2,7),
     owner:meU.id,ownerName:meU.name,url:surl,name:String(b.name||"我的表情").slice(0,40),
     pack:String(b.pack||"").slice(0,30),sticker:true,
     status:meU.role==="admin"?"approved":"pending",at:Date.now()};
    db.stickers.push(srec);saveLocal(db);}
   return{ok:true,sticker:srec,msg:srec.status==="pending"?"自制表情已提交官方审核":"自制表情已保存"};}
 if(path==="/api/stickers/mine"){db.stickers=db.stickers||[];
   return{stickers:db.stickers.filter(function(x){return x.owner===meU.id;})};}
 if(path==="/api/verify/apply"){var type=["red","blue","yellow"].indexOf(b.type)>=0?b.type:"yellow";
   if(!String(b.label||"").trim())throw new Error("请填写认证身份");
   db.verifyApps=db.verifyApps.filter(function(a){return !(a.userId===meU.id&&a.status==="pending");});
   db.verifyApps.push({id:"va-"+Date.now().toString(36),userId:meU.id,name:meU.name,type:type,
     label:String(b.label).slice(0,40),reason:String(b.reason||"").slice(0,200),proof:String(b.proof||"").slice(0,200),at:Date.now(),status:"pending"});
   saveLocal(db);return{ok:true,msg:"认证申请已提交，等待后台审核，通过后才挂标。"};}

 /* ---------- 3.0 本机模式新增接口（与 server.js 一致） ---------- */
 if(path==="/api/search")return lSearch(db,b.q||"",meU);
 if(path==="/api/topics/detail")return lTopicDetail(db,b.name||"",meU);
 if(path==="/api/topics/create"){var tname=String(b.name||"").trim().slice(0,30);
   if(!tname)throw new Error("话题名不能为空");
   var tscan=MOD.scan(tname+" "+String(b.intro||""));
   if(tscan.action==="block"||tscan.action==="review")
     throw new Error("CONTENT_BLOCKED: 话题名称/介绍含违规或疑似违规信息（"+tscan.categories.join("、")+"）");
   if(db.topics.some(function(t){return t.name===tname;}))throw new Error("话题已存在，可直接参与");
   var topic=lEnsureTopic(db,tname,b.category,b.intro,meU.id);saveLocal(db);
   return{ok:true,topic:topic,msg:"话题 #"+tname+" 已创建"};}
 if(path==="/api/users/profile"){var pkey=String(b.username||b.id||b.publicId||"").slice(0,60);
   if(pkey==="assistant"||pkey==="nexoraAssistant"){
     var aworks=db.posts.filter(function(x){return x.authorId==="assistant"&&V3.canView(x,meU);})
       .sort(function(a,c){return c.at-a.at;});
     return{user:{id:"assistant",name:window.NEXORA_ASSISTANT.name,publicId:"",username:"nexoraAssistant",
       bio:"奈索拉官方AI助理 🔴 有应必答。注册、认证、会员、天气、协议都可以私信问我。",
       avatar:"assets/pack/seed/official-logo-03.webp",cover:"assets/pack/seed/official-card-hot.webp",verify:{type:"red",label:"官方AI助理"},role:"assistant",member:true,
       creditScore:100,creditLevel:"优秀",followLock:false,accountReset:false,following:0,followers:0,isFollowing:false,isBlocked:false},
      works:aworks.map(function(x){return lPubPost(db,x,meU);}),collects:[],groups:[],
      followingList:[],followerList:[]};}
   var ptu=db.users.filter(function(x){return x.username===pkey||x.id===pkey||x.publicId===pkey;})[0];
   if(!ptu||ptu.deletedAt)throw new Error("用户不存在");return lProfile(db,ptu,meU);}
 if(path==="/api/profile/update"){
   var pname=String(b.name||"").trim().slice(0,24),pbio=String(b.bio||"").trim().slice(0,160);
   var puname=String(b.username||"").trim();
   if(pname){var nscan=MOD.scan(pname+" "+pbio);
     if(nscan.action==="block"||nscan.action==="review")
       throw new Error("CONTENT_BLOCKED: 昵称/简介含违规信息，请修改");}
   if(puname&&puname!==meU.username){
     if(!V3.validUsername(puname))throw new Error("自定义ID须为5-16位数字与英文");
     if(db.users.some(function(x){return x.username===puname&&x.id!==meU.id;}))
       throw new Error("该用户名已被占用");
     meU.username=puname;}
   if(pname)meU.name=pname; if(b.bio!=null)meU.bio=pbio;
   if(b.avatar!=null){var av=String(b.avatar||"").trim();
     if(av&&!V3.isImageUrl(av))throw new Error("头像须为图片URL或本地图片");
     meU.avatar=av.slice(0,600000);}
   if(b.cover!=null){var cv=String(b.cover||"").trim();
     if(cv&&!V3.isImageUrl(cv))throw new Error("封面须为图片URL或本地图片");
     meU.cover=cv.slice(0,600000);}
   if(b.privacy)meU.privacy={privateAccount:!!(meU.privacy&&meU.privacy.privateAccount),
     showCollects:b.privacy.showCollects!==false,
     allowDm:b.privacy.allowDm!==false,
     showFollowers:b.privacy.showFollowers!==false,
     showFollowing:b.privacy.showFollowing!==false};
   saveLocal(db);return{ok:true,user:pub(meU),msg:"资料已更新"};}
 if(path==="/api/users/block"){var bt=db.users.filter(function(x){return x.id===b.userId;})[0];
   if(!bt||bt.id===meU.id)throw new Error("不能拉黑该用户");
   meU.blocked=meU.blocked||[];var bi=meU.blocked.indexOf(bt.id);
   if(bi>=0)meU.blocked.splice(bi,1);
   else{meU.blocked.push(bt.id);
     meU.following=(meU.following||[]).filter(function(x){return x!==bt.id;});}
   saveLocal(db);return{ok:true,blocked:bi<0,user:pub(meU),
     msg:bi<0?"已拉黑 "+bt.name:"已解除拉黑 "+bt.name};}
 if(path==="/api/notifications/list"){var nlist=db.notifications
     .filter(function(n){return n.to===meU.id;}).sort(function(a,c){return c.at-a.at;}).slice(0,100);
   return{notifications:nlist,unread:nlist.filter(function(n){return !n.read;}).length};}
 if(path==="/api/notifications/read"){db.notifications.forEach(function(n){
     if(n.to===meU.id&&(!b.id||n.id===b.id))n.read=true;});saveLocal(db);
   return{ok:true,unread:db.notifications.filter(function(n){return n.to===meU.id&&!n.read;}).length};}
 if(path==="/api/notifications/act"){var nn=db.notifications
     .filter(function(x){return x.id===b.id&&x.to===meU.id;})[0];
   if(!nn)throw new Error("通知不存在");nn.read=true;
   if(b.action==="accept"&&nn.groupId){var gg=db.groups.filter(function(x){return x.id===nn.groupId;})[0];
     if(gg&&gg.members.indexOf(meU.id)<0)gg.members.push(meU.id);saveLocal(db);
     return{ok:true,msg:"已加入社区「"+(gg?gg.name:"")+"」"};}
   if(b.action==="accept"&&nn.groupChatId){
     var gc0=db.groupChats.filter(function(x){return x.id===nn.groupChatId;})[0];
     if(gc0&&gc0.members.indexOf(meU.id)<0)gc0.members.push(meU.id);saveLocal(db);
     return{ok:true,msg:"已加入群聊「"+(gc0?gc0.name:"")+"」"};}
   saveLocal(db);return{ok:true};}
 if(path==="/api/messages/unread"){
   var dm=db.messages.filter(function(m){return !m.groupId&&m.to===meU.id&&!m.read;}).length;
   var grp=db.messages.filter(function(m){return m.groupId&&m.from!==meU.id&&
     (m.readBy||[]).indexOf(meU.id)<0&&
     (db.groupChats.filter(function(g){return g.id===m.groupId;})[0]||{members:[]})
       .members.indexOf(meU.id)>=0;}).length;
   var notif=db.notifications.filter(function(n){return n.to===meU.id&&!n.read;}).length;
   return{dm:dm,group:grp,notifications:notif,total:dm+grp+notif};}
 if(path==="/api/groupchats/create"){var gcname=String(b.name||"").trim().slice(0,30);
   if(!gcname)throw new Error("群聊名不能为空");
   var gcscan=MOD.scan(gcname);
   if(gcscan.action==="block"||gcscan.action==="review")
     throw new Error("CONTENT_BLOCKED: 群聊名含违规信息");
   var memberIds=[meU.id].concat((Array.isArray(b.memberIds)?b.memberIds:[]).filter(function(x){
     return x!==meU.id&&db.users.some(function(u){return u.id===x;})&&!lBlocked(db,meU,x);}))
     .filter(function(x,i,a){return a.indexOf(x)===i;}).slice(0,100);
   var gc={id:"gc-"+Date.now().toString(36),name:gcname,members:memberIds,owner:meU.id,at:Date.now()};
   db.groupChats.push(gc);
   memberIds.filter(function(x){return x!==meU.id;}).forEach(function(x){
     lNotify(db,x,meU.id,"groupchat_invite",meU.name+" 邀请你加入群聊「"+gcname+"」",{groupChatId:gc.id});});
   saveLocal(db);return{ok:true,groupChat:Object.assign({},gc,{memberCount:gc.members.length})};}
 if(path==="/api/groupchats/list")return{groupChats:db.groupChats
   .filter(function(g){return g.members.indexOf(meU.id)>=0;}).map(function(g){
     var msgs=db.messages.filter(function(m){return m.groupId===g.id;});
     var last=msgs.slice().sort(function(a,c){return c.at-a.at;})[0];
     return Object.assign({},g,{memberCount:g.members.length,
       lastMessage:last?last.text:"",lastAt:last?last.at:g.at,
       unread:msgs.filter(function(m){return m.from!==meU.id&&(m.readBy||[]).indexOf(meU.id)<0;}).length});})
   .sort(function(a,c){return c.lastAt-a.lastAt;})};
 if(path==="/api/groupchats/messages"){
   var gc1=db.groupChats.filter(function(g){return g.id===b.groupChatId;})[0];
   if(!gc1||gc1.members.indexOf(meU.id)<0)throw new Error("你不在该群聊中");
   var glist=db.messages.filter(function(m){return m.groupId===gc1.id;})
     .sort(function(a,c){return a.at-c.at;}).slice(-100);
   glist.forEach(function(m){m.readBy=m.readBy||[];
     if(m.readBy.indexOf(meU.id)<0)m.readBy.push(meU.id);});
   saveLocal(db);
   return{groupChat:Object.assign({},gc1,{memberCount:gc1.members.length}),messages:glist};}
 if(path==="/api/groupchats/send"){
   var gc2=db.groupChats.filter(function(g){return g.id===b.groupChatId;})[0];
   if(!gc2||gc2.members.indexOf(meU.id)<0)throw new Error("你不在该群聊中");
   if(lMuted(meU))throw new Error("MUTED: 禁言期间不能发群消息");
   var gtext=String(b.text||"").trim().slice(0,500);if(!gtext)throw new Error("消息不能为空");
   var gmscan=MOD.scan(gtext);
   if(gmscan.action==="block"){var gst=lStrike(db,meU,"群聊严重违规");saveLocal(db);
     throw new Error("CONTENT_BLOCKED: 消息含严重违规信息，已拦截。处罚："+gst.action+"（"+lHealthText(meU)+"）");}
   var gm={id:"m-"+Date.now().toString(36),groupId:gc2.id,from:meU.id,to:"",fromName:meU.name,
     fromVerify:pub(meU).verify,text:gtext,at:Date.now(),readBy:[meU.id]};
   db.messages.push(gm);saveLocal(db);return{message:gm};}
 if(path==="/api/groupchats/invite"){
   var gc3=db.groupChats.filter(function(g){return g.id===b.groupChatId;})[0];
   var it=db.users.filter(function(x){return x.id===b.userId;})[0];
   if(!gc3||gc3.members.indexOf(meU.id)<0||!it)throw new Error("群聊或用户不存在");
   lNotify(db,it.id,meU.id,"groupchat_invite",meU.name+" 邀请你加入群聊「"+gc3.name+"」",{groupChatId:gc3.id});
   saveLocal(db);return{ok:true,msg:"邀请已发送"};}
 if(path==="/api/groups/invite"){
   var ig=db.groups.filter(function(x){return x.id===b.groupId;})[0];
   var iu=db.users.filter(function(x){return x.id===b.userId;})[0];
   if(!ig||!iu)throw new Error("社区或用户不存在");
   lNotify(db,iu.id,meU.id,"group_invite",meU.name+" 邀请你加入社区「"+ig.name+"」",{groupId:ig.id});
   saveLocal(db);return{ok:true,msg:"社区邀请已发送"};}
 if(path==="/api/account/devices"){var curSid=store.get("nexcn.sessionId","");
   return{devices:db.localSessions.filter(function(x){return x.userId===meU.id;})
     .map(function(x){return{id:x.id,device:x.device,ip:"本机",createdAt:x.createdAt,
       lastAt:x.lastAt,current:x.id===curSid};})
     .sort(function(a,c){return c.lastAt-a.lastAt;})};}
 if(path==="/api/account/devices/revoke"){var curSid2=store.get("nexcn.sessionId","");
   if(b.others){db.localSessions=db.localSessions.filter(function(x){
     return !(x.userId===meU.id&&x.id!==curSid2);});}
   else{if(b.sessionId===curSid2)throw new Error("不能撤销当前设备，请直接退出登录");
     db.localSessions=db.localSessions.filter(function(x){return x.id!==b.sessionId;});}
   lNotify(db,meU.id,"system","system","设备登录管理：已撤销登录会话（本机模式）");
   saveLocal(db);return{ok:true,msg:"已撤销登录会话"};}
 if(path==="/api/account/appeal"){var atext=String(b.text||"").trim().slice(0,500);
   if(!atext)throw new Error("申诉内容不能为空");
   db.appeals.push({id:"ap-"+Date.now().toString(36),userId:meU.id,email:meU.email,
     text:atext,at:Date.now(),status:"pending",kind:"account"});
   saveLocal(db);return{ok:true,msg:"申诉已提交，红V管理员审核。"};}
 if(path==="/api/account/selfie-verify"){
   /* 自拍验证隐私：只接受本机验证结果，拒绝任何照片数据 */
   if(b.image||b.photo||b.dataUrl||b.frame)throw new Error("自拍照片不上传、不保存，请在本机完成验证");
   if(b.method!=="on-device")throw new Error("请在本机完成自拍验证");
   meU.selfieVerifiedAt=Date.now();meU.selfieVerifyMethod="on-device";
   saveLocal(db);return{ok:true,user:pub(meU),
     msg:"自拍验证完成。照片未上传、未保存，仅记录验证时间。"};}
 if(path==="/api/account/private"){
   if(meU.pwHash!==await sha256(meU.salt+String(b.password||"")))
     throw new Error("密码不对，不能修改私密账号设置");
   meU.privacy=meU.privacy||{};
   if(!b.enable){meU.privacy.privateAccount=false;saveLocal(db);
     return{ok:true,user:pub(meU),msg:"已关闭私密账号"};}
   if(b.code&&b.challengeId){
     var pch=(db.loginChallenges||[]).filter(function(x){
       return x.id===b.challengeId&&x.userId===meU.id&&x.kind==="private"&&
         x.exp>Date.now()&&!x.used;})[0];
     if(!pch||pch.codeHash!==await sha256(String(b.code)+"nexora-cn"))
       throw new Error("验证码不对或已过期");
     pch.used=true;meU.privacy.privateAccount=true;saveLocal(db);
     return{ok:true,user:pub(meU),msg:"私密账号已开启：仅关注者可看你的作品"};
   }
   var pcode=String(100000+Math.floor(Math.random()*900000));
   db.loginChallenges=db.loginChallenges||[];
   var pchId="pc"+Date.now().toString(36);
   db.loginChallenges.push({id:pchId,userId:meU.id,kind:"private",
     codeHash:await sha256(pcode+"nexora-cn"),exp:Date.now()+10*6e4,used:false});
   saveLocal(db);
   return{needCode:true,challengeId:pchId,localCode:pcode,
     msg:"密码已通过，请输入验证码确认开启私密账号。邮件服务服务器上线前为本地生成+系统通知占位，未真正发送邮件。"};}
 if(path==="/api/account/delete"){
   if(meU.role==="admin")throw new Error("红V管理员不能直接注销，请先转移管理员或联系官方处理");
   if(b.confirm!=="注销")throw new Error("请确认注销（confirm 须为「注销」）");
   if(meU.pwHash!==await sha256(meU.salt+String(b.password||"")))
     throw new Error("密码不对，不能注销");
   meU.deletedAt=Date.now();meU.name="已注销用户";meU.bio="";meU.avatar="";meU.cover="";
   meU.email="deleted-"+meU.id+"@deleted.local";
   meU.salt=Math.random().toString(36).slice(2);
   meU.pwHash=await sha256(meU.salt+Math.random().toString(36));
   db.posts.forEach(function(x){if(x.authorId===meU.id){x.status="deleted";x.author="已注销用户";}});
   db.notifications=db.notifications.filter(function(n){return n.to!==meU.id;});
   saveLocal(db);return{ok:true,msg:"账号已注销，个人信息已清除，内容已下架。"};}
 if(path==="/api/resources"){
   return{server:{dbBytes:JSON.stringify(db).length,users:db.users.length,posts:db.posts.length,
     videos:db.posts.filter(function(x){return x.type==="video";}).length,
     messages:db.messages.length,notifications:db.notifications.length,
     hotSnapshots:Object.keys(db.hotSnapshots).length},
    mine:{posts:db.posts.filter(function(x){return x.authorId===meU.id;}).length,
     collects:(meU.collects||[]).length,
     notifications:db.notifications.filter(function(n){return n.to===meU.id;}).length,
     unread:db.notifications.filter(function(n){return n.to===meU.id&&!n.read;}).length},
    budgetNote:"本地缓存预算为设备可用存储配额的5%（提示线）；本机模式数据在 localStorage。" };}
 if(path==="/api/resources/compact"){var before=db.notifications.length;
   db.notifications=db.notifications.filter(function(n){
     return !(n.to===meU.id&&n.read&&n.at<Date.now()-30*864e5);});
   var pruned="已清理30天前已读通知 "+(before-db.notifications.length)+" 条";
   if(meU.role==="admin"){var hour=Math.floor(Date.now()/36e5)*36e5;
     Object.keys(db.hotSnapshots).forEach(function(k){
       if(Number(k)<hour-7*864e5)delete db.hotSnapshots[k];});
     db.rewardLog=db.rewardLog.slice(-500);db.auditLog=db.auditLog.slice(-1000);
     db.syncOps=db.syncOps.slice(-2000);pruned+="；管理员整理完成";}
   lAudit(db,meU,"resources/compact",pruned);saveLocal(db);
   return{ok:true,msg:"数据库整理完成："+pruned};}
 if(path==="/api/sync/push"){var ops=Array.isArray(b.ops)?b.ops.slice(0,50):[];
   var acked=[],rejected=[];
   ops.forEach(function(op){var opId=String((op&&op.opId)||"").slice(0,80);
     if(!opId){rejected.push({opId:"",error:"缺少唯一操作ID"});return;}
     if(db.syncOps.some(function(x){return x.opId===opId&&x.userId===meU.id;})){acked.push(opId);return;}
     var ok=true;
     if(op.type==="post.like"||op.type==="post.collect"){
       var post=db.posts.filter(function(x){return x.id===op.postId;})[0];
       if(!post||!V3.canView(post,meU))ok=false;
       else if(op.type==="post.like"){if(post.likes.indexOf(meU.id)<0){post.likes.push(meU.id);
         var a=db.users.filter(function(x){return x.id===post.authorId;})[0];
         if(a&&a.id!==meU.id){lReward(db,a,1,"被点赞");
           lNotify(db,a.id,meU.id,"like",meU.name+" 赞了你的动态",{postId:post.id});}}
         post.updatedAt=Date.now();}
       else{if(post.collects.indexOf(meU.id)<0)post.collects.push(meU.id);
         meU.collects=meU.collects||[];
         if(meU.collects.indexOf(post.id)<0)meU.collects.push(post.id);
         post.updatedAt=Date.now();}}
     else if(op.type==="user.follow"){
       var t=db.users.filter(function(x){return x.id===op.userId;})[0];
       if(!t||t.id===meU.id||lBlocked(db,meU,t.id)||t.followLock)ok=false;
       else{meU.following=meU.following||[];
         if(meU.following.indexOf(t.id)<0){meU.following.push(t.id);lReward(db,t,2,"被关注");
           lNotify(db,t.id,meU.id,"follow",meU.name+" 关注了你",{});}}}
     else if(op.type==="post.view"){
       var vp=db.posts.filter(function(x){return x.id===op.postId;})[0];
       if(vp){vp.views=(vp.views||0)+1;vp.updatedAt=Date.now();}else ok=false;}
     else ok=false;
     if(ok){db.syncOps.push({opId:opId,userId:meU.id,type:op.type,at:Date.now()});acked.push(opId);}
     else rejected.push({opId:opId,error:"操作不被支持或对象不可见"});});
   db.syncOps=db.syncOps.slice(-5000);saveLocal(db);
   return{ok:true,acked:acked,rejected:rejected,serverTime:Date.now()};}
 if(path==="/api/sync/pull"){var since=Number(b.since)||0;
   return{serverTime:Date.now(),
     posts:db.posts.filter(function(x){return (x.updatedAt||x.at)>since&&V3.canView(x,meU)&&!lBlocked(db,meU,x.authorId);})
       .sort(function(a,c){return (c.updatedAt||c.at)-(a.updatedAt||a.at);}).slice(0,100)
       .map(function(x){return lPubPost(db,x,meU);}),
     notifications:db.notifications.filter(function(n){return n.to===meU.id&&n.at>since;})
       .sort(function(a,c){return c.at-a.at;}).slice(0,100)};}

 if(path.indexOf("/api/admin/")===0){
   if(meU.role!=="admin")throw new Error("仅红V管理员可操作");
   if(path!=="/api/admin/overview"){var adetail=Object.assign({},b);
     delete adetail.password;delete adetail.code;
     lAudit(db,meU,path.replace("/api/admin/",""),JSON.stringify(adetail).slice(0,280));}
   if(path==="/api/admin/activity")return{
     activity:(db.activityLog||[]).slice(-(Math.min(500,Number(b.limit)||100))).reverse(),
     total:(db.activityLog||[]).length};
   if(path==="/api/admin/overview")return{verifyApps:db.verifyApps.filter(function(a){return a.status==="pending";}),
     appeals:db.appeals.filter(function(a){return a.status==="pending";}),
     users:db.users.slice().sort(function(a,c){
       var rank=function(u){return u.role==="admin"?0:u.banned||(u.strikes||0)>0?1:u.seed?3:2;};
       return rank(a)-rank(c);}).slice(0,60).map(pub),
     usersTotal:db.users.length,feedback:db.feedback.slice(-20),
     pendingPosts:db.posts.filter(function(x){return x.status==="pending";}).map(function(x){return lPubPost(db,x,meU);}),
     pendingComments:db.posts.reduce(function(acc,x){return acc.concat((x.comments||[])
       .filter(function(c){return c.status==="pending";})
       .map(function(c){return Object.assign({},c,{postId:x.id,postText:x.text.slice(0,60)});}));},[]),
     reports:db.reports.filter(function(r){return r.status==="pending";}),
     pendingStickers:(db.stickers||[]).filter(function(x){return x.status==="pending";}),hot:lHot(db,false),
     rewardLog:db.rewardLog.slice(-30).reverse(),
     stats:{users:db.users.length,posts:db.posts.length,
       videos:db.posts.filter(function(x){return x.type==="video";}).length,
       seeds:db.posts.filter(function(x){return x.type==="seed";}).length,
       topics:db.topics.length,groups:db.groups.length,groupChats:db.groupChats.length,
       messages:db.messages.length,notifications:db.notifications.length,
       pendingReports:db.reports.filter(function(r){return r.status==="pending";}).length,
       pendingReview:db.posts.filter(function(x){return x.status==="pending";}).length,
       banned:db.users.filter(function(u){return u.banned;}).length},
     recentPosts:db.posts.slice().sort(function(a,c){return c.at-a.at;}).slice(0,30)
       .map(function(x){return lPubPost(db,x,meU);}),
     videos:db.posts.filter(function(x){return x.type==="video";})
       .sort(function(a,c){return c.at-a.at;}).slice(0,30)
       .map(function(x){return lPubPost(db,x,meU);}),
     topics:db.topics.map(function(t){return Object.assign({},t,
       {posts:db.posts.filter(function(x){return x.topic===t.name;}).length});}),
     groups:db.groups.map(function(g){return Object.assign({},g,{memberCount:g.members.length});}),
     violations:db.users.filter(function(u){return (u.strikes||0)>0||u.banned||
       (u.mutedUntil&&u.mutedUntil>Date.now());}).map(pub),
     auditLog:db.auditLog.slice(-50).reverse()};
   if(path==="/api/admin/review/decide"){var rpost=db.posts.filter(function(x){return x.id===b.postId;})[0];
     if(!rpost)throw new Error("帖子不存在");
     var rauthor=db.users.filter(function(x){return x.id===rpost.authorId;})[0];
     if(b.approve){rpost.status="approved";
       if(rauthor){lReward(db,rauthor,5,"审核通过");
         db.notifications.push({id:"nt"+Date.now().toString(36),to:rauthor.id,
           from:"system",type:"system",
           text:"发布成功：你的作品《"+(rpost.title||rpost.text||"新作品").slice(0,30)+
             "》已通过审核，正在信息流展示。",postId:rpost.id,at:Date.now(),read:false});}}
     else{rpost.status="rejected";
       if(rauthor){lPunish(db,rauthor,-5,"审核不通过（扣健康分5分）");
         db.notifications.push({id:"nt"+Date.now().toString(36),to:rauthor.id,
           from:"system",type:"system",
           text:"作品《"+(rpost.title||rpost.text||"新作品").slice(0,30)+
             "》审核未通过，已下架。",postId:rpost.id,at:Date.now(),read:false});}}
     saveLocal(db);return{ok:true,post:lPubPost(db,rpost,meU)};}
   if(path==="/api/admin/comment/decide"){var cpost=db.posts.filter(function(x){return x.id===b.postId;})[0];
     var cc=cpost&&(cpost.comments||[]).filter(function(x){return x.id===b.commentId;})[0];
     if(!cc)throw new Error("评论不存在");cc.status=b.approve?"approved":"rejected";
     saveLocal(db);return{ok:true};}
   if(path==="/api/admin/sticker/decide"){db.stickers=db.stickers||[];
     var srec2=db.stickers.filter(function(x){return x.id===b.stickerId;})[0];
     if(!srec2)throw new Error("表情不存在");
     srec2.status=b.approve?"approved":"rejected";srec2.decidedAt=Date.now();saveLocal(db);
     return{ok:true,sticker:srec2,msg:b.approve?"表情已通过审核":"违规表情已下架"};}
   if(path==="/api/admin/sticker/delete"){db.stickers=(db.stickers||[]).filter(function(x){return x.id!==b.stickerId;});
     saveLocal(db);return{ok:true};}
   if(path==="/api/admin/report/decide"){var rr=db.reports.filter(function(x){return x.id===b.reportId;})[0];
     if(!rr)throw new Error("举报不存在");
     rr.status=b.action==="dismiss"?"dismissed":"handled";
     var reporter=db.users.filter(function(x){return x.id===rr.reporterId;})[0];
     var rauth=db.users.filter(function(x){return x.id===rr.authorId;})[0];
     var lpr=null;
     if(b.action==="delete"){db.posts=db.posts.filter(function(x){return x.id!==rr.postId;});
       if(rauth)lpr=lPunish(db,rauth,-10,"举报属实删帖（一般违规扣健康分10分）");if(reporter)lReward(db,reporter,10,"举报属实");}
     else if(b.action==="warn"){if(rauth)lpr=lPunish(db,rauth,-10,"举报属实警告（一般违规扣健康分10分）");
       if(reporter)lReward(db,reporter,10,"举报属实");}
     saveLocal(db);return{ok:true,punish:lpr,
       msg:lpr?("已处罚：健康分扣10分，当前"+(rauth?lHealthText(rauth):"")+(lpr.reset?"；账号已被重置，禁止关注":"")+(lpr.banned?"；账号已被封禁":"")+"。"+APPEAL_NOTE):"举报已处理"};}
   if(path==="/api/admin/reward"){var rt=db.users.filter(function(x){return x.id===b.userId;})[0];
     if(!rt)throw new Error("user not found");
     if(b.points)lReward(db,rt,Number(b.points)||0,b.why||"管理员奖励");
     if(b.memberDays)rt.memberUntil=Math.max(Date.now(),rt.memberUntil||0)+Number(b.memberDays)*864e5;
     if(b.credit)lPunish(db,rt,Number(b.credit)||0,b.why||"健康分调整");
     saveLocal(db);return{ok:true,user:pub(rt)};}
   if(path==="/api/admin/punish"){var pt=db.users.filter(function(x){return x.id===b.userId;})[0];
     if(!pt||pt.role==="admin")throw new Error("cannot punish");var pmsg="",lpr2=null;
     if(b.action==="warn"){lpr2=lPunish(db,pt,-10,"管理员警告（一般违规扣健康分10分）");pmsg="已警告，健康分扣10分，当前"+lHealthText(pt);}
     else if(b.action==="mute1h"){pt.mutedUntil=Date.now()+36e5;lpr2=lPunish(db,pt,-10,"管理员禁言1小时（扣健康分10分）");pmsg="已禁言1小时，健康分扣10分，当前"+lHealthText(pt);}
     else if(b.action==="mute24h"){pt.mutedUntil=Date.now()+864e5;lpr2=lPunish(db,pt,-20,"管理员禁言24小时（扣健康分20分）");pmsg="已禁言24小时，健康分扣20分，当前"+lHealthText(pt);}
     else if(b.action==="unmute"){pt.mutedUntil=0;pmsg="已解除禁言";}
     else if(b.action==="clearStrikes"){pt.strikes=0;pt.majorStrikes=0;pt.mutedUntil=0;pt.banned=false;
       lPunish(db,pt,20,"管理员清除违规记录（健康分恢复）");lRestoreAccount(pt);
       pmsg="已清除违规记录并恢复账号：昵称已恢复、解除禁止关注，当前"+lHealthText(pt);}
     if(lpr2&&(lpr2.reset||lpr2.banned))pmsg+=(lpr2.reset?"；账号已被重置，禁止关注":"")+(lpr2.banned?"；账号已被封禁":"")+"。"+APPEAL_NOTE;
     saveLocal(db);return{ok:true,msg:pmsg,user:pub(pt)};}
   if(path==="/api/admin/post/boost"){var bpost=db.posts.filter(function(x){return x.id===b.postId;})[0];
     if(!bpost)throw new Error("帖子不存在");
     if(b.pin!=null)bpost.pinned=!!b.pin;
     if(b.boostHours)bpost.boostUntil=Date.now()+Number(b.boostHours)*36e5;
     if(b.unboost)bpost.boostUntil=0;
     saveLocal(db);return{ok:true,post:lPubPost(db,bpost,meU)};}
   if(path==="/api/admin/hot/refresh")return lHot(db,true);
   if(path==="/api/admin/seed/create")
     throw new Error("站外聚合已全部取消，只循环站内自发内容");
   if(path==="/api/admin/notice/send"){var ntext=String(b.text||"").trim().slice(0,500);
     if(!ntext)throw new Error("系统通知内容不能为空");
     if(MOD.scan(ntext).action==="block")throw new Error("CONTENT_BLOCKED: 通知含严重违规信息");
     var nn2=0;db.users.filter(function(u){return !u.banned&&!u.deletedAt;})
       .forEach(function(u){lNotify(db,u.id,"system","system",ntext,{});nn2++;});
     saveLocal(db);return{ok:true,msg:"系统通知已发送给 "+nn2+" 位用户"};}
   if(path==="/api/admin/topic/decide"){
     var tt=db.topics.filter(function(x){return x.name===String(b.name||"").slice(0,30);})[0];
     if(!tt)throw new Error("话题不存在");
     if(b.action==="hide")tt.hidden=true;
     else if(b.action==="show")tt.hidden=false;
     else if(b.action==="delete")db.topics=db.topics.filter(function(x){return x.name!==tt.name;});
     else if(b.action==="intro")tt.intro=String(b.intro||"").slice(0,200);
     else if(b.action==="category"&&V3.CATEGORY_KEYS.indexOf(b.category)>=0)tt.category=b.category;
     saveLocal(db);return{ok:true,topic:tt};}
   if(path==="/api/admin/group/delete"){
     db.groups=db.groups.filter(function(g){return g.id!==b.groupId;});
     saveLocal(db);return{ok:true};}
   if(path==="/api/admin/stats")return{dbBytes:JSON.stringify(db).length,
     users:db.users.length,posts:db.posts.length,
     videos:db.posts.filter(function(x){return x.type==="video";}).length,
     topics:db.topics.length,groups:db.groups.length,groupChats:db.groupChats.length,
     reports:db.reports.length,
     pendingReports:db.reports.filter(function(r){return r.status==="pending";}).length,
     auditLog:db.auditLog.slice(-50).reverse()};
   if(path==="/api/admin/verify/decide"){var va=db.verifyApps.filter(function(x){return x.id===b.appId;})[0];
     if(!va)throw new Error("not found");va.status=b.approve?"approved":"rejected";
     va.decideReason=String(b.reason||"").slice(0,200);
     var tu=db.users.filter(function(x){return x.id===va.userId;})[0];
     if(b.approve&&tu){tu.verify={type:va.type,label:va.label};tu.verifyApproved=true;}
     if(tu)lNotify(db,tu.id,"assistant","system",b.approve?"认证申请已通过，已挂标":"认证申请被驳回："+(va.decideReason||"资料不足"));
     saveLocal(db);return{ok:true};}
   if(path==="/api/admin/grant"){var g=db.users.filter(function(x){return x.id===b.userId;})[0];
     if(!g)throw new Error("user not found");g.verify=b.type?{type:b.type,label:b.label||b.type}:null;
     saveLocal(db);return{ok:true,user:pub(g)};}
   if(path==="/api/admin/ban"){var bn=db.users.filter(function(x){return x.id===b.userId;})[0];
     if(!bn||bn.role==="admin")throw new Error("cannot ban");bn.banned=!bn.banned;
     if(!bn.banned){bn.strikes=0;bn.majorStrikes=0;bn.mutedUntil=0;lRestoreAccount(bn);}
     saveLocal(db);
     return{ok:true,banned:bn.banned,user:pub(bn),
       msg:bn.banned?("已封禁。"+APPEAL_NOTE):"已解封并恢复账号：昵称已恢复、解除禁止关注，当前"+lHealthText(bn)};}
   if(path==="/api/admin/post/delete"){db.posts=db.posts.filter(function(x){return x.id!==b.postId;});
     saveLocal(db);return{ok:true};}
   if(path==="/api/admin/pass/create"){var code="NEX-"+Math.random().toString(16).slice(2,10).toUpperCase();
     db.passCodes.push({hash:await sha256(code),note:String(b.note||"").slice(0,80),at:Date.now(),revoked:false});
     saveLocal(db);return{ok:true,code:code,msg:"通行码已发放（只显示一次）"};}
   if(path==="/api/admin/appeal/decide"){var ap=db.appeals.filter(function(x){return x.id===b.appealId;})[0];
     if(!ap)throw new Error("not found");ap.status=b.approve?"approved":"rejected";var code2;
     if(b.approve){code2="NEX-"+Math.random().toString(16).slice(2,10).toUpperCase();
       db.passCodes.push({hash:await sha256(code2),note:"appeal:"+ap.email,at:Date.now(),revoked:false});}
     saveLocal(db);return{ok:true,code:code2};}
 }
 if(path==="/api/groups/join"){var gr=db.groups.filter(function(x){return x.id===b.groupId;})[0];
   if(!gr)throw new Error("社群不存在");var i2=gr.members.indexOf(meU.id);
   if(i2>=0)gr.members.splice(i2,1);
   else{gr.members.push(meU.id);
     if(gr.owner)lNotify(db,gr.owner,meU.id,"group_join",meU.name+" 加入了社区「"+gr.name+"」",{groupId:gr.id});}
   saveLocal(db);
   return{group:Object.assign({},gr,{memberCount:gr.members.length}),joined:i2<0};}
 if(path==="/api/groups/create"){var name=String(b.name||"").trim().slice(0,30);if(!name)throw new Error("社群名不能为空");
   var gscan=MOD.scan(name+" "+String(b.desc||""));
   if(gscan.action==="block"||gscan.action==="review")throw new Error("CONTENT_BLOCKED: 社群名称/介绍含违规信息，请修改");
   var g2={id:"g-"+Date.now().toString(36),name:name,desc:String(b.desc||"").slice(0,120),
     members:[meU.id],owner:meU.id,category:String(b.category||"兴趣").slice(0,20)};
   db.groups.push(g2);saveLocal(db);return{group:Object.assign({},g2,{memberCount:1})};}
 if(path==="/api/feedback"){var ft=String(b.text||"").trim().slice(0,500);if(!ft)throw new Error("建议不能为空");
   db.feedback.push({author:meU.name,text:ft,at:Date.now()});saveLocal(db);
   return{ok:true,msg:"建议已收到，管理员会看"};}
 if(path==="/api/wallet/exchange"){if((meU.points||0)<100)throw new Error("积分不足，100 积分兑换 10 奈索币");
   meU.points-=100;meU.coins=(meU.coins||0)+10;
   db.rewardLog.push({userId:meU.id,points:-100,why:"兑换 10 奈索币",at:Date.now()});
   saveLocal(db);return{user:pub(meU),coins:meU.coins,msg:"兑换成功 +10 奈索币"};}
 if(path==="/api/member/redeem"){var plan=b.days===30?{days:30,cost:1000}:{days:7,cost:300};
   if(meU.points<plan.cost)throw new Error("积分不足");
   meU.points-=plan.cost;meU.memberUntil=Math.max(Date.now(),meU.memberUntil||0)+plan.days*864e5;saveLocal(db);
   return{user:pub(meU),msg:"已兑换"+plan.days+"天会员"};}
 if(path==="/api/checkin"){var day=new Date().toISOString().slice(0,10);
   if(meU.lastCheckin===day)throw new Error("今天已签到");
   var yest=new Date(Date.now()-864e5).toISOString().slice(0,10);
   meU.checkinStreak=meU.lastCheckin===yest?(meU.checkinStreak||0)+1:1;
   meU.lastCheckin=day;var bonus=meU.checkinStreak%7===0?30:10;
   lReward(db,meU,bonus,"签到");lPunish(db,meU,1,"签到恢复");
   saveLocal(db);return{user:pub(meU),msg:"签到成功 +"+bonus+"积分（连续"+meU.checkinStreak+"天）"};}
 throw new Error("未知请求");
}

/* ---------- region gate ---------- */
function inMainlandBBox(lat,lon){
  if(lat<18||lat>54||lon<73||lon>135.5)return false;
  if(lat>21.8&&lat<22.6&&lon>113.8&&lon<114.5)return false; // Hong Kong
  if(lat>22.0&&lat<22.3&&lon>113.4&&lon<113.7)return false; // Macau
  if(lat>21.8&&lat<25.4&&lon>119.9&&lon<122.1)return false; // Taiwan
  return true;
}
async function loadGeo(){
  try{
    if(API_BASE){var r=await fetch(API_BASE+"/api/geo");geo=await r.json();signals.ipCountry=geo.countryCode||"";}
    else{var r2=await fetch("https://ipapi.co/json/");var j=await r2.json();
      geo={country:j.country_name||"",countryCode:j.country_code||"",region:j.region||"",city:j.city||""};
      signals.ipCountry=j.country_code||"";}
  }catch(e){geo={country:"",countryCode:""};}
  renderEngine();
}
function regionGateCheck(){
  // 4.15 后台静默核验：启动直接进登录/首页，仅海外信号强且非机主/超管才拦截提示
  if(passStored()||regionOwnerExempt()||!regionVerdict().blocked){$("regionGate").hidden=true;return;}
  $("regionGate").hidden=false;$("regionBlocked").hidden=false;
  $("regionTitle").textContent="中国版在此地区不可用";
  $("regionNote").textContent="信号：IP="+(signals.ipCountry||"?")+" · 时区="+signals.tz+
    " · 电话卡="+(signals.simCountry||"未检测")+
    (signals.gpsMainland===null?" · 设备位置未验证":" · 设备位置在大陆="+signals.gpsMainland)+
    "。";
}
$("regionLocate").onclick=function(){
  if(!navigator.geolocation){NX_DIALOG.toast("此设备不支持定位");return;}
  navigator.geolocation.getCurrentPosition(function(pos){
    signals.gpsMainland=inMainlandBBox(pos.coords.latitude,pos.coords.longitude);
    regionGateCheck();
    if(!signals.gpsMainland)NX_DIALOG.toast("设备位置不在中国大陆境内，中国版暂不支持当前地区；误判可申诉。");
  },function(){NX_DIALOG.toast("定位权限被拒绝，无法验证设备位置。");},{timeout:8000});
};
$("passForm").onsubmit=async function(e){e.preventDefault();
  var code=$("passCode").value.trim();if(!code)return;
  try{var r=await api("/api/pass/verify","POST",{code:code});
    if(r.ok){store.set("nexcn.pass",code);$("regionGate").hidden=true;if(me&&token)enterApp();else startAuth();}
    else NX_DIALOG.toast("通行码无效");
  }catch(err){NX_DIALOG.toast(err.message);}};
$("appealForm").onsubmit=async function(e){e.preventDefault();
  try{var r=await api("/api/appeal","POST",{email:$("appealEmail").value,text:$("appealText").value,signals:signals});
    $("appealMsg").textContent=r.msg;}catch(err){$("appealMsg").textContent=err.message;}};

/* ---------- auth ---------- */
async function loadCaptcha(){try{
  var purpose=authMode==="register"?"register":authMode==="forgot"?"forgot":"login";
  var email=($("authEmail")&&$("authEmail").value||"").trim().toLowerCase();
  var dev="";try{dev=deviceId();}catch(e){}
  var c=await api("/api/captcha?purpose="+purpose+"&email="+encodeURIComponent(email)+
    "&deviceId="+encodeURIComponent(dev));captcha=c;
  $("captchaQ").textContent="人机验证"+(c.roundCount>1?"（共"+c.roundCount+"小轮）":"")+"："+(c.prompt||c.q||"");
  if(window.NX411&&window.NX411.renderCaptcha)window.NX411.renderCaptcha(c);
 }catch(e){$("captchaQ").textContent="人机验证加载失败，点换一题重试";}}
/* 4.10 白底邮箱登录：默认邮箱验证首屏（只露邮箱+验证码），密码登录切换出密码框；
   未注册邮箱在服务端/本地单次验证内自动注册（autoRegister）。 */
var authPwMode=false,authProvider="";
var AUTH_PROVIDERS={qq:"QQ邮箱","163":"163邮箱"};
var keepCaptchaOnce=false;
function setAuthMode(m){authMode=m;if(m!=="login")authPwMode=false;
 $("authName").style.display=m==="register"?"":"none";
 $("authCode").style.display=m==="reset"?"":"none";
 $("authPassword").style.display=(m==="register"||m==="reset"||(m==="login"&&authPwMode))?"":"none";
 $("authPassword").placeholder=m==="reset"?"请输入新密码（8位以上）":"请输入密码（8位以上）";
 $("authSimRow").style.display=(m==="register"||m==="forgot")?"":"none";
 $("authPwToggle").style.display=m==="login"?"":"none";
 $("authPwToggle").textContent=authPwMode?"⇄ 邮箱验证登录":"⇄ 密码登录";
 $("authTitle").textContent={login:"登录发现更多精彩",register:"注册发现更多精彩",forgot:"找回账号",reset:"重置密码"}[m];
 $("authSubtitle").textContent={login:"未注册的邮箱验证通过后将自动注册",
   register:"未注册的邮箱验证通过后将自动注册，注册即赠50积分",
   forgot:"输入注册邮箱，我们会发送邮箱找回码",reset:"输入找回码并设置新密码"}[m];
 $("authSubmit").textContent={login:"验证并登录",register:"同意协议并注册",forgot:"发送邮箱找回码",reset:"重置密码"}[m];
 ["tabLogin","tabRegister","tabForgot"].forEach(function(id){
   $(id).classList.toggle("nx-on",id==="tab"+m.charAt(0).toUpperCase()+m.slice(1));});
 syncAgree();$("authMsg").textContent="";
 if(keepCaptchaOnce){keepCaptchaOnce=false;}else loadCaptcha();}
$("tabLogin").onclick=function(){authPwMode=false;setAuthMode("login");};
$("tabRegister").onclick=function(){setAuthMode("register");};
$("tabForgot").onclick=function(){setAuthMode("forgot");};
$("captchaRefresh").onclick=loadCaptcha;
var capEmailTimer=null;
if($("authEmail"))$("authEmail").addEventListener("change",function(){
  // 登录轮数按账号状态：仅在还没开始答题、未进密码阶段时按邮箱重出题，
  // 已答的验证绝不重出（避免登录两次共六小轮）。
  if(authMode!=="login"||authPwMode)return;
  if(window.NX411&&window.NX411.captchaTouched&&window.NX411.captchaTouched())return;
  clearTimeout(capEmailTimer);capEmailTimer=setTimeout(loadCaptcha,300);});
$("authPwToggle").onclick=function(){authPwMode=!authPwMode;setAuthMode("login");
 if(authPwMode)$("authPassword").focus();};
$("authRecover").onclick=function(){setAuthMode("forgot");};
$("authOther").onclick=function(){$("authOtherSheet").hidden=false;};
$("authOtherClose").onclick=function(){$("authOtherSheet").hidden=true;};
$("authOtherSheet").onclick=function(e){if(e.target===this)this.hidden=true;};
$("authHelp").onclick=function(){$("authHelpSheet").hidden=false;};
$("authHelpClose").onclick=function(){$("authHelpSheet").hidden=true;};
$("authHelpSheet").onclick=function(e){if(e.target===this)this.hidden=true;};
$("authHelpAgree").onclick=function(){$("authHelpSheet").hidden=true;openAgree("agreement");};
$("authHelpPrivacy").onclick=function(){$("authHelpSheet").hidden=true;openAgree("privacy");};
/* ✕：中国版登录后才能使用（无游客模式），关闭面板/回到邮箱验证首屏并说明。 */
$("authClose").onclick=function(){
 if(!$("authOtherSheet").hidden||!$("authHelpSheet").hidden){
   $("authOtherSheet").hidden=true;$("authHelpSheet").hidden=true;return;}
 authPwMode=false;authProvider="";$("authEmail").placeholder="请输入邮箱";setAuthMode("login");
 $("authMsg").textContent="登录后才能使用奈索拉中国版，输入邮箱即可开始。";};
/* 其他方式登录：QQ/163 是邮箱服务商，直接引导填对应邮箱。
   接入中，不假装第三方登录成功，先邮箱登录并把偏好记到账号（loginProvider）。 */
Array.prototype.forEach.call(document.querySelectorAll(".nx-login-provider[data-provider]"),function(btn){
 btn.onclick=function(){var prov=btn.dataset.provider;authProvider=prov;
  $("authOtherSheet").hidden=true;authPwMode=false;setAuthMode("login");
  if(prov==="qq"||prov==="163"){
   var domain=prov==="qq"?"@qq.com":"@163.com";
   $("authEmail").placeholder="请输入"+AUTH_PROVIDERS[prov];
   if(!$("authEmail").value)$("authEmail").value=domain;
   $("authMsg").textContent="请填写你的"+AUTH_PROVIDERS[prov]+"，验证通过后登录，未注册将自动注册。";
   $("authEmail").focus();
   try{$("authEmail").setSelectionRange(0,0);}catch(e){}
  }else{
   $("authMsg").textContent=AUTH_PROVIDERS[prov]+"授权接入中，请先用邮箱登录，登录后会把"+AUTH_PROVIDERS[prov]+"偏好记在你的账号上。";
   $("authEmail").focus();}};});

/* ---------- 用户协议（主流短视频式使用规则） ---------- */
var AGREEMENT_TEXT="《奈索拉用户服务协议》（中国版）\n版本："+AGREEMENT_VERSION+"\n\n"+
"欢迎使用奈索拉（NEXORA）中国版。本协议为奈索拉自有文本，约定你与奈索拉之间的权利义务。注册、邮箱验证或使用本服务前，请认真阅读；勾选同意即表示接受本协议。不同意请勿注册。\n\n"+
"一、服务说明\n奈索拉中国版提供动态、聊天、社区、发现等社交服务，天气、时钟、习惯为辅助工具。\n\n"+
"二、账号注册与安全\n1. 以邮箱注册，密码须8位以上；账号仅限本人使用，不得转让、出租、冒用他人身份。\n2. 须提供真实、准确的信息；冒充官方、他人或机构的，平台可限制或封禁账号。\n3. 账号安全由用户负责；发现异常请立即改密并联系官方AI助理或管理员。\n4. 平台采用验证码、限流等防机器人措施，禁止批量注册、刷量、作弊获取积分会员。\n\n"+
"三、地区与版本规则\n1. 中国版面向中国大陆境内用户，平台会反复核验IP地区、设备时区、电话卡（SIM）所在地区与（授权后）设备位置。\n2. 中国版面向大陆境内用户；伪造地区信号的，平台可限制功能或要求复核。\n3. 被误判可通过申诉人工审核处理。\n\n"+
"四、内容与行为规范（核心）\n用户发布动态、评论、私信、社区内容时必须遵守中国大陆法律法规，不得发布：\n"+
"1. 危害国家安全、煽动颠覆、分裂国家、恐怖主义、极端主义相关内容；政治话题讨论极度有限，禁止政治谣言、煽动性政治内容。\n"+
"2. 色情、赌博、毒品、枪支、诈骗、出售公民个人信息等违法违规内容。\n"+
"3. 辱骂、骚扰、歧视、造谣诽谤、侵犯他人隐私与知识产权的内容。\n"+
"4. 虚假宣传、刷单、引流诈骗、恶意营销。\n"+
"平台可对违规内容拦截、删除，并视情节警告、限流、封禁；涉嫌违法犯罪的，依法配合有关部门。\n\n"+
"五、认证与会员\n红V为官方/管理员（绝对管理员权限）；黄V为职业认证；蓝V为企业认证，须提交真实证明，虚假认证将被撤销。积分与会员为平台内权益，作弊获取的将被清零。\n\n"+
"六、未成年人保护\n未满18周岁应在监护人同意与指导下使用；平台可对未成年人账号采取保护性限制。\n\n"+
"七、隐私\n平台仅收集提供服务必需的信息（邮箱、地区信号、设备位置须授权）。密码哈希存储，不出售个人信息。详见《隐私政策》。\n\n"+
"八、协议变更与终止\n协议更新时平台将提示重新同意；继续使用即接受新版。用户可随时停止使用并申请注销（通过修改与建议入口）。\n\n"+
"九、其他\n本协议适用中国大陆法律。因使用本服务产生的争议，先协商，协商不成提交平台所在地有管辖权的人民法院。";
var PRIVACY_TEXT="《奈索拉隐私政策》（中国版）\n版本："+AGREEMENT_VERSION+"\n\n"+
"1. 收集信息：注册邮箱、昵称；地区核验信号（IP地区、时区、电话卡地区，设备位置须你授权后才读取）；你发布的内容与聊天记录（提供服务必需）。\n"+
"2. 使用目的：账号登录、地区分区与反复验证、防机器人与安全风控、内容审核、会员积分。\n"+
"3. 存储安全：密码scrypt加盐哈希、令牌与找回码只存哈希、数据库不对外开放；不存明文密码。\n"+
"4. 共享：不出售个人信息；仅在法律要求或你同意时提供。\n"+
"5. 你的权利：可通过「修改与建议」或私信官方AI助理申请查询、更正、删除个人信息与注销账号。";
function syncAgree(){var ok=$("authAgree")&&$("authAgree").checked;
  $("authSubmit").disabled=!ok;
  $("authSubmit").title=ok?"":"请先勾选同意《用户服务协议》";}
window.NX_AGREE=function(which){openAgree(which);};
function openAgree(which){$("agreeTitle").textContent=which==="privacy"?"《奈索拉隐私政策》":"《奈索拉用户服务协议》";
  $("agreeBody").textContent=which==="privacy"?PRIVACY_TEXT:AGREEMENT_TEXT;$("agreeModal").hidden=false;}
$("agreeLink").onclick=function(e){e.preventDefault();openAgree("agreement");};
$("privacyLink").onclick=function(e){e.preventDefault();openAgree("privacy");};
$("agreeClose").onclick=function(){$("agreeModal").hidden=true;};
$("agreeOk").onclick=function(){$("authAgree").checked=true;syncAgree();$("agreeModal").hidden=true;};
$("authAgree").onchange=syncAgree;
$("authSim").onchange=function(){if(this.value)signals.simCountry=this.value;};
if(signals.simCountry&&$("authSim"))$("authSim").value=signals.simCountry;
/* 二维码生成：本地 QR 编码 V3-M 字节模式（<=42字符） */
function qrMatrix(text){
  const bytes=[...new TextEncoder().encode(text)];
  if(bytes.length>42) throw new Error("too long");
  let bits="";
  const push=(v,n)=>{bits+=v.toString(2).padStart(n,"0");};
  push(0b0100,4);push(bytes.length,8);bytes.forEach(b=>push(b,8));
  bits+="0".repeat(Math.min(4,44*8-bits.length));
  while(bits.length%8)bits+="0";
  const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8),2));
  for(let i=0;data.length<44;i++)data.push(i%2?0x11:0xec);
  // GF(256)
  const exp=new Array(512),log=new Array(256);let x=1;
  for(let i=0;i<255;i++){exp[i]=x;log[x]=i;x<<=1;if(x&0x100)x^=0x11d;}
  for(let i=255;i<512;i++)exp[i]=exp[i-255];
  const mul=(a,b)=>a&&b?exp[log[a]+log[b]]:0;
  let gen=[1];
  for(let i=0;i<26;i++){const ng=new Array(gen.length+1).fill(0);
    gen.forEach((c,j)=>{ng[j]^=mul(c,exp[i]);ng[j+1]^=c;});gen=ng;}
  // gen coefficients highest degree last? build remainder
  const res=new Array(26).fill(0);
  for(const b of data){const f=b^res.shift();res.push(0);
    for(let i=0;i<26;i++)res[i]^=mul(gen[25-i],f);}
  const all=data.concat(res);
  const N=29,m=Array.from({length:N},()=>new Array(N).fill(null));
  const set=(r,c,v)=>{if(r>=0&&r<N&&c>=0&&c<N)m[r][c]=v;};
  const finder=(r0,c0)=>{for(let r=-1;r<8;r++)for(let c=-1;c<8;c++){
    const v=(r>=0&&r<7&&(c===0||c===6))||(c>=0&&c<7&&(r===0||r===6))||
      (r>=2&&r<5&&c>=2&&c<5);set(r0+r,c0+c,v?1:0);}};
  finder(0,0);finder(0,N-7);finder(N-7,0);
  for(let i=8;i<N-8;i++){set(6,i,i%2?0:1);set(i,6,i%2?0:1);}
  // alignment at 22,22
  for(let r=-2;r<=2;r++)for(let c=-2;c<=2;c++)
    set(22+r,22+c,(Math.max(Math.abs(r),Math.abs(c))!==1)?1:0);
  set(N-8,8,1); // dark module (4*3+9=21? row 4V+9=21) -> set below corrected
  m[N-8][8]=null; set(21,8,1);
  // reserve format areas
  for(let i=0;i<9;i++){if(m[8][i]===null)m[8][i]=0;if(m[i][8]===null)m[i][8]=0;}
  for(let i=0;i<8;i++){if(m[8][N-1-i]===null)m[8][N-1-i]=0;if(m[N-1-i][8]===null)m[N-1-i][8]=0;}
  set(21,8,1);
  let allBits="";all.forEach(b=>push2(b));
  function push2(b){allBits+=b.toString(2).padStart(8,"0");}
  allBits+="0".repeat(7);
  let idx=0,up=true;
  for(let col=N-1;col>0;col-=2){
    if(col===6)col=5;
    for(let i=0;i<N;i++){
      const r=up?N-1-i:i;
      for(const c of [col,col-1]){
        if(m[r][c]===null){
          let v=idx<allBits.length?Number(allBits[idx++]):0;
          if((r+c)%2===0)v^=1;
          m[r][c]=v;
        }
      }
    }
    up=!up;
  }
  // format info M mask0 = 101010000010010
  const fmt="101010000010010".split("").map(Number);
  const pos1=[[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
  pos1.forEach((p,i)=>m[p[0]][p[1]]=fmt[i]);
  for(let i=0;i<7;i++)m[N-1-i][8]=fmt[i];
  for(let i=0;i<8;i++)m[8][N-8+i]=fmt[7+i];
  m[21][8]=1;
  return m;
}

/* ---- 二维码扫码登录 UI ---- */
function drawQr(canvas,text){
  var m=qrMatrix(text),n=m.length,scale=8,pad=4;
  canvas.width=(n+pad*2)*scale;canvas.height=(n+pad*2)*scale;
  var ctx=canvas.getContext("2d");ctx.fillStyle="#fff";
  ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#000";
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)
    if(m[r][c])ctx.fillRect((c+pad)*scale,(r+pad)*scale,scale,scale);
}
if($("qrCreateBtn"))$("qrCreateBtn").onclick=async function(){
  try{var r=await api("/api/qr/create","POST",{});
    $("qrBox").innerHTML="<canvas id='qrCanvas' style='width:232px;height:232px'></canvas>"+
     "<p class='muted small'>新设备扫码或输入确认码：<b>"+esc(r.qrToken)+"</b>（5分钟有效）<br>"+
     esc(r.note||"")+"</p>";
    drawQr($("qrCanvas"),"NXQR:"+r.qrToken);
  }catch(e){NX_DIALOG.toast(e.message);}};
if($("qrPendingBtn"))$("qrPendingBtn").onclick=async function(){
  try{var r=await api("/api/qr/pending","POST",{});
    if(!r.pending.length){$("qrBox").innerHTML="<p class='muted small'>暂无待确认扫码请求。</p>";return;}
    $("qrBox").innerHTML=r.pending.map(function(x){
      return "<div class='group'><div>新设备请求登录："+esc(x.device||"未知设备")+"</div>"+
       "<button type='button' data-qr-confirm='"+esc(x.requestId)+"'>确认登录</button>"+
       "<button type='button' data-qr-reject='"+esc(x.requestId)+"'>拒绝</button></div>";}).join("");
    Array.prototype.forEach.call($("qrBox").querySelectorAll("[data-qr-confirm]"),function(b){
      b.onclick=async function(){await api("/api/qr/confirm","POST",
        {requestId:b.dataset.qrConfirm,approve:true});
        NX_DIALOG.toast("已确认，新设备将自动登录");$("qrPendingBtn").click();};});
    Array.prototype.forEach.call($("qrBox").querySelectorAll("[data-qr-reject]"),function(b){
      b.onclick=async function(){await api("/api/qr/confirm","POST",
        {requestId:b.dataset.qrReject,approve:false});
        NX_DIALOG.toast("已拒绝");$("qrPendingBtn").click();};});
  }catch(e){NX_DIALOG.toast(e.message);}};
if($("authQrLogin"))$("authQrLogin").onclick=async function(){
  var code=await NX_DIALOG.promptSheet(
    "扫描已登录设备设置里的二维码，或手动输入确认码（本地版流程，服务器上线后跨设备生效）","",
    {title:"二维码扫码登录",placeholder:"确认码（32位）",okText:"扫码确认"});
  if(!code)return;
  code=code.trim().replace(/^NXQR:/,"");
  try{
    var r=await api("/api/qr/scan","POST",{qrToken:code,
      device:(navigator.platform||"")+" 扫码设备"});
    $("authMsg").textContent=r.msg+" 确认后自动登录…";
    for(var i=0;i<60;i++){
      await new Promise(function(res){setTimeout(res,2000);});
      var st=await api("/api/qr/status","POST",
        {requestId:r.requestId,deviceId:deviceId()});
      if(st.status==="confirmed"&&st.token){
        token=st.token;me=st.user;store.set("nexcn.token",token);
        store.set("nexcn.me",me);enterApp();NX_DIALOG.toast("扫码登录成功");return;}
      if(st.status==="rejected"){$("authMsg").textContent="已登录设备拒绝了本次扫码登录";return;}
    }
    $("authMsg").textContent="扫码确认超时，请重新生成二维码";
  }catch(e){$("authMsg").textContent=e.message;}
};

function deviceId(){try{var d=localStorage.getItem("nexcn.deviceId");
 if(!d){d="dev-"+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
  localStorage.setItem("nexcn.deviceId",d);}return d;}catch(e){return "default";}}
$("authForm").onsubmit=async function(e){e.preventDefault();
 clearTimeout(capEmailTimer);
 if(!$("authAgree").checked){$("authMsg").textContent="请先阅读并勾选同意《奈索拉用户服务协议》，才能进行邮箱验证与注册/登录。";openAgree("agreement");return;}
 if(authMode==="login"&&!authPwMode){ /* 邮箱验证首屏：先校验邮箱，再展开密码框完成验证 */
   if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($("authEmail").value.trim())){
     $("authMsg").textContent="邮箱格式不对，请检查后再验证。";$("authEmail").focus();return;}
   authPwMode=true;keepCaptchaOnce=true;setAuthMode("login"); // 已答的人机验证不重出
   $("authMsg").textContent="请输入密码完成验证并登录；未注册的邮箱将自动注册。";
   $("authPassword").focus();return;}
 if($("authSim").value)signals.simCountry=$("authSim").value;
 var b={name:$("authName").value,email:$("authEmail").value,password:$("authPassword").value,
   code:$("authCode").value,cid:captcha.cid,
   captcha:(window.NX411&&window.NX411.captchaAnswer)?window.NX411.captchaAnswer():{tiles:[],slider:-1},
   website:$("authHoneypot").value,
   signals:signals,passCode:passStored(),edition:"china",
   device:(navigator.platform||"")+" · "+String(navigator.userAgent||"").slice(0,90),
   deviceId:deviceId(),inviteCode:(($("authInvite")&&$("authInvite").value)||localStorage.getItem("nexcn.inviteCode")||"").trim(),emailCode:window._nxEmailCode||"",
   challengeId:window._nxChallengeId||"",
   agree:$("authAgree").checked,agreementVersion:AGREEMENT_VERSION,
   provider:authProvider||"",autoRegister:authMode==="login"};
 try{
   if(authMode==="forgot"){var r=await api("/api/forgot","POST",b);
     setAuthMode("reset");$("authMsg").textContent=r.msg+(r.devCode?" 找回码："+r.devCode:"");return;}
   if(authMode==="reset"){var r2=await api("/api/reset","POST",b);
     setAuthMode("login");$("authMsg").textContent=r2.msg;return;}
   var r3=await api(authMode==="register"?"/api/register":"/api/login","POST",b);
   if(r3.needEmailCode){
     window._nxChallengeId=r3.challengeId;
     var codeIn=await NX_DIALOG.promptSheet(
       r3.msg+(r3.localCode?" 本地演示码："+r3.localCode:""),"",
       {title:"新设备邮箱验证",placeholder:"6位邮箱验证码",okText:"验证并登录"});
     if(!codeIn){$("authMsg").textContent="已取消新设备验证";return;}
     window._nxEmailCode=codeIn.trim();loadCaptcha();
     $("authMsg").textContent="验证码已填，点「验证并登录」完成新设备验证（需重新人机验证）。";
     return;
   }
   window._nxEmailCode="";window._nxChallengeId="";
   token=r3.token;me=r3.user;store.set("nexcn.token",token);store.set("nexcn.me",me);
   enterApp();if(r3.bonus)NX_DIALOG.toast(r3.bonus);
 }catch(err){$("authMsg").textContent=err.message;loadCaptcha();}};

/* 更新公告弹窗：首次打开新版本只弹一次（localStorage 按 version 记录），可关闭，注明发布者。
   以后每次更新只改 update-notice.js 的 UPDATE_NOTICE，这里自动弹新版。 */
function showUpdateNotice(force){
 var N=window.NEXORA_UPDATE_NOTICE&&window.NEXORA_UPDATE_NOTICE.UPDATE_NOTICE;
 if(!N||document.getElementById("nxUpdateNotice"))return;
 var key="nexcn.updateNoticeSeen."+N.version;
 try{if(!force&&localStorage.getItem(key)==="1")return;}catch(e){}
 var box;try{box=document.createElement("div");}catch(e){return;}
 box.id="nxUpdateNotice";box.className="nx-notice-overlay";
 box.innerHTML="<div class='nx-notice-card' role='dialog' aria-label='"+esc(N.title)+"'>"+
  "<div class='nx-notice-badge'>"+NX_COMMENT_ICON+"</div>"+
  "<h2>"+esc(N.title)+"</h2>"+
  "<p class='nx-notice-publisher'>发布者："+esc(N.publisher)+"</p>"+
  "<div class='nx-notice-body'>"+esc(N.body).replace(/\n/g,"<br>")+"</div>"+
  "<button type='button' class='nx-notice-close' id='nxUpdateNoticeClose'>知道啦</button></div>";
 try{document.body.appendChild(box);}catch(e){return;}
 var close=function(){try{localStorage.setItem(key,"1");}catch(e){}box.remove();};
 box.querySelector("#nxUpdateNoticeClose").onclick=close;
 box.addEventListener("click",function(e){if(e.target===box)close();});}
function enterApp(){$("authGate").hidden=true;$("regionGate").hidden=true;
 setTimeout(showUpdateNotice,350);
  renderUserBar();renderMe();loadFeed();loadGroups();loadUsers();recheckRegion(false); /* 后台按需加载,不堵启动 */
  loadProfile();loadDevices();renderBlockList();renderResources();refreshUnread();processSyncQueue();}
async function recheckRegion(manual){
  if($("meSim")&&$("meSim").value)signals.simCountry=$("meSim").value;
  try{var r=await api("/api/region/verify","POST",{signals:signals,passCode:passStored()});
    if(r.user){me=r.user;store.set("nexcn.me",me);}
    $("regionStatus").textContent="✅ "+r.msg+" · 大陆信号"+r.region.mainlandScore+" / 海外信号"+r.region.overseasScore+
      " · IP="+(signals.ipCountry||"?")+" · 电话卡="+(signals.simCountry||"未检测")+" · 时区="+signals.tz+
      " · "+new Date().toLocaleTimeString()+" 复核";
    if(manual)NX_DIALOG.toast(r.msg);
  }catch(e){$("regionStatus").textContent="⚠️ "+e.message;if(manual)NX_DIALOG.toast(e.message);}
}
$("regionRecheck").onclick=function(){recheckRegion(true);};
function renderUserBar(){
 $("userBar").innerHTML=me?("<span>👋 "+esc(me.name)+badge(me.verify)+
   (me.member?" <b class='vip'>会员</b>":"")+" · "+me.points+" 积分 · "+(online?"☁️ 云端":"📱 本机")+
   " · 中国版</span>"):"";
 $("serverModeNote").textContent=online?"已连接云服务器，账号/动态/聊天在云数据库。":
   "本机模式：数据只在本设备。部署server.js后填地址即可多设备同步。";
 $("serverUrl").value=store.get("nexcn.server","");}
function renderMe(){if(!me)return;
 $("meBox").innerHTML="<p><b>"+esc(me.name)+"</b>"+badge(me.verify)+" ("+esc(me.email)+")"+
  "<br><span class='muted small'>用户名 @"+esc(me.username||"")+" · 用户ID <b>"+esc(me.publicId||"")+
  "</b>（20位数字+字母）</span>"+
  ""+"</p>"+
  "<p>积分 <b>"+me.points+"</b> · 会员："+(me.member?"✅ 至 "+new Date(me.memberUntil).toLocaleDateString():"无")+"</p>"+
  "<p>账号健康分 <b>"+(me.creditScore==null?100:me.creditScore)+"</b>（"+healthLevel(me.creditScore)+"）· 重大违规 "+(me.strikes||0)+" 次"+
  (me.mutedUntil&&me.mutedUntil>Date.now()?" · 🔇 禁言至 "+new Date(me.mutedUntil).toLocaleString():"")+
  " · 关注 "+((me.following||[]).length)+" 人</p>"+
  (me.accountReset||me.followLock?"<p class='nx-reset-note'>账号已被重置：昵称已改为默认昵称、禁止关注。"+APPEAL_NOTE+"</p>":"")+
  "<p class='muted small'>奖惩：优质发帖/被赞/被分享/举报属实得积分；一般违规扣健康分10分，重大违规扣30分，健康分跌破60或重大违规3次重置账号，更严重封禁。健康分影响推流权重。</p>"+
  "<p class='muted small'>积分换会员：发帖、签到、被赞/被分享都能得积分，300积分换7天、1000积分换30天会员。</p>";
 $("adminCard").hidden=me.role!=="admin";
 if($("pfName")){$("pfName").value=me.name||"";$("pfUsername").value=me.username||"";
  $("pfBio").value=me.bio||"";$("pfAvatar").value=(me.avatar&&me.avatar.indexOf("data:")!==0)?me.avatar:"";
  $("pfCover").value=(me.cover&&me.cover.indexOf("data:")!==0)?me.cover:"";
  $("pfShowCollects").checked=!me.privacy||me.privacy.showCollects!==false;
  $("pfAllowDm").checked=!me.privacy||me.privacy.allowDm!==false;
  if($("pfShowFollowers"))$("pfShowFollowers").checked=!me.privacy||me.privacy.showFollowers!==false;
  if($("pfShowFollowing"))$("pfShowFollowing").checked=!me.privacy||me.privacy.showFollowing!==false;}}
$("logoutBtn").onclick=async function(){try{await api("/api/logout","POST",{});}catch(e){}
 token="";me=null;store.set("nexcn.token","");store.set("nexcn.me",null);
 $("authGate").hidden=false;setAuthMode("login");renderUserBar();};
$("checkinBtn").onclick=async function(){try{var r=await api("/api/checkin","POST",{});
 me=r.user;store.set("nexcn.me",me);renderUserBar();renderMe();NX_DIALOG.toast(r.msg);}catch(e){NX_DIALOG.toast(e.message);}};
function redeem(days){return async function(){try{var r=await api("/api/member/redeem","POST",{days:days});
 me=r.user;store.set("nexcn.me",me);renderUserBar();renderMe();NX_DIALOG.toast(r.msg);}catch(e){NX_DIALOG.toast(e.message);}};}
$("redeem7").onclick=redeem(7);$("redeem30").onclick=redeem(30);
$("serverForm").onsubmit=function(e){e.preventDefault();
 store.set("nexcn.server",$("serverUrl").value.trim().replace(/\/$/,""));location.reload();};
$("verifyForm").onsubmit=async function(e){e.preventDefault();
 try{var r=await api("/api/verify/apply","POST",{type:$("verifyType").value,
   label:$("verifyLabel").value,reason:$("verifyReason")?$("verifyReason").value:"",proof:$("verifyProof").value});
  $("verifyMsg").textContent=r.msg;}catch(err){$("verifyMsg").textContent=err.message;}};


/* ---------- 3.0 个人主页 / 隐私安全 / 资源管理器 / 同步队列 ---------- */
function avatarHtml(u,size){var st=size?(" style='width:"+size+"px;height:"+size+"px;font-size:"+Math.round(size/2.4)+"px'"):"";
 var av=u&&u.avatar?String(u.avatar):"";
 if(av&&av.indexOf("logo-nexora")<0&&av.indexOf("assets/pack/img/")<0&&av.indexOf("assets/pack/seed/")<0)
  return "<img class='avatar'"+st+" src='"+esc(av)+"' alt='头像' loading='lazy' decoding='async'>";
 if(av.indexOf("official-logo")>=0)
  return "<img class='avatar'"+st+" src='"+esc(av)+"' alt='头像' loading='lazy' decoding='async'>";
 var key=String((u&&(u.id||u.name))||"nexora"),h=0;
 for(var i=0;i<key.length;i++)h=(Math.imul(h,31)+key.charCodeAt(i))>>>0;
 h=Math.imul(h^(h>>>16),2246822519)>>>0;h=(h^(h>>>13))>>>0;
 var idx=h%463;
 return "<img class='avatar'"+st+" src='assets/pack/avatar/av-"+("00"+idx).slice(-3)+".webp' alt='头像' loading='lazy' decoding='async'>";}
async function loadProfile(){if(!me)return;
 try{var r=await api("/api/users/profile","POST",{id:me.id});profileCache=r;renderProfile();}
 catch(e){if($("profileHeader"))$("profileHeader").innerHTML="<p class='muted'>主页加载失败："+esc(e.message)+"</p>";}}
function fmtCount(n){n=Number(n||0);if(n>=1000)return (n/1000).toFixed(1).replace(/\.0$/,"")+"K";return String(n);}
function likeCount(p){return ((p&&p.likes)||[]).length+((p&&p.likeBoost)||0);}
function commentCount(p){return ((p&&p.comments)||[]).length+((p&&p.commentBoost)||0);}

/* ---- 创作者中心 ---- */
function openCreatorCenter(){
  var u=(profileCache&&profileCache.user)||me||{};
  var works=(profileCache&&profileCache.works)||[];
  var views=works.reduce(function(n,x){return n+(x.views||0);},0);
  var likes=works.reduce(function(n,x){return n+likeCount(x);},0);
  var comments=works.reduce(function(n,x){return n+((x.comments||[]).length);},0);
  var collects=works.reduce(function(n,x){return n+((x.collects||[]).length);},0);
  var pending=works.filter(function(x){return x.status==="pending";}).length;
  var priv=works.filter(function(x){return x.visibility==="private";}).length;
  var weekAgo=Date.now()-7*864e5;
  var weekWorks=works.filter(function(x){return (x.at||0)>=weekAgo;});
  var weekViews=weekWorks.reduce(function(n,x){return n+(x.views||0);},0);
  var latest=works.slice().sort(function(a,b){return (b.at||0)-(a.at||0);})[0];
  var stage=works.length>=20?"成熟创作者":works.length>=5?"成长创作者":
    works.length>=1?"新晋创作者":"创作起步阶段";
  var page=document.getElementById("nxCreatorPage");
  if(!page){page=document.createElement("div");page.id="nxCreatorPage";
    page.className="nx-creator-page";document.body.appendChild(page);}
  page.hidden=false;document.body.classList.add("nx-creator-open");
  function stat(label,val,sub){return "<div><b>"+fmtCount(val)+"</b><span>"+label+
    "</span>"+(sub?"<small>"+sub+"</small>":"")+"</div>";}
  page.innerHTML=
   "<div class='nx-creator-head'><button type='button' id='nxCreatorBack'>‹</button>"+
   "<div class='nx-creator-switch'><button type='button' id='nxCreatorAssistantTab'>作者助手</button>"+
   "<button type='button' class='active'>创作者中心</button></div><span></span></div>"+
   "<section class='nx-creator-profile'>"+avatarHtml(u,56)+
   "<div><b>"+esc(u.name||"奈索拉创作者")+"</b> "+badge(u.verify)+
   "<span class='nx-creator-badge'>"+stage+"</span>"+
   "<small>奈索拉号："+esc(u.nexoraId||u.username||"")+" · 粉丝 "+fmtCount(u.followers||0)+"</small></div></section>"+
   "<section class='nx-creator-card nx-creator-stage'><h3>创作阶段</h3>"+
   "<p><b>"+stage+"</b> · 已发布 "+works.length+" 条作品"+
   (pending?" · 审核中 "+pending+" 条":"")+(priv?" · 私密 "+priv+" 条":"")+"</p>"+
   "<div class='nx-creator-progress'><span style='width:"+
   Math.min(100,works.length*5)+"%'></span></div>"+
   "<p class='muted small'>持续发布优质作品、参与话题活动可提升阶段与曝光。</p></section>"+
   "<section class='nx-creator-card'><h3>数据分析</h3>"+
   "<div class='nx-creator-grid'>"+
   stat("7日播放",weekViews||views,"近7日作品")+
   stat("总播放",views)+stat("净增粉丝",u.followers||0,"当前粉丝")+
   stat("收入（奈索币）",u.coins||0,"虚拟积分")+
   stat("点赞",likes)+stat("评论",comments)+stat("收藏",collects)+
   stat("积分",u.points||0)+stat("作品",works.length)+
   "</div><p class='muted small'>收入为应用内奈索币/积分，虚拟积分不可提现。</p></section>"+
   "<section class='nx-creator-card'><h3>最新作品数据诊断</h3>"+
   (latest?"<div class='nx-creator-work'><span>"+esc(latest.title||latest.text||"作品")+
     "</span><small>"+(latest.status==="pending"?"审核中":"已发布")+
     " · ▶ "+fmtCount(latest.views||0)+" · ♥ "+fmtCount(likeCount(latest))+
     " · 💬 "+(latest.comments||[]).length+" · ☆ "+(latest.collects||[]).length+"</small></div>"+
     "<p class='muted small'>诊断："+(likeCount(latest)>=50?"互动表现不错，可尝试同话题续作。":
       "互动还在积累，标题带话题、封面清晰更容易被推荐。")+"</p>"
    :"<p class='muted small'>还没有作品，发布第一条后这里会生成数据诊断。</p>")+"</section>"+
   "<nav class='nx-creator-menu'>"+
   ["全部","创作灵感","账号检测","团购带货","数据中心","创作助手"].map(function(x,i){
     return "<button type='button' data-creator-menu='"+x+"' class='"+(i===0?"active":"")+"'>"+x+"</button>";
   }).join("")+"</nav>"+
   "<div class='nx-creator-tabs'><button type='button' class='active' data-creator-tab='inspire'>创作灵感</button>"+
   "<button type='button' data-creator-tab='money'>变现</button></div>"+
   "<section class='nx-creator-card' id='nxCreatorTabBody'></section>"+
   "<section class='nx-creator-card'><h3>作品管理</h3>"+
   "<p>全部作品 "+works.length+" · 审核中 "+pending+" · 私密 "+priv+"</p>"+
   (works.slice(0,6).map(function(x){
     return "<div class='nx-creator-work'><span>"+esc(x.title||x.text||"作品")+"</span>"+
      "<small>"+(x.status==="pending"?"审核中":x.status==="scheduled"?"定时":"已发布")+
      " · ▶ "+fmtCount(x.views||0)+" · ♥ "+fmtCount(likeCount(x))+"</small></div>";}).join("")||
    "<p class='muted small'>还没有作品，去发布第一条吧。</p>")+"</section>"+
   "<section class='nx-creator-card'><h3>合集管理</h3>"+
   "<p class='muted small'>在发布页「加入合集」可把作品归入合集；主页作品页可查看合集。</p>"+
   "<button type='button' id='nxCreatorCollections'>去主页合集</button></section>"+
   "<section class='nx-creator-card'><h3>活动任务</h3>"+
   "<p>发布作品、参与话题、完善主页资料可获得积分奖励。</p>"+
   "<p class='muted small'>任务：发布1条作品 +5积分 · 作品被赞/分享得积分 · 每日签到得积分</p></section>"+
   "<section class='nx-creator-card'><h3>收益积分</h3>"+
   "<p>当前积分 <b>"+(u.points||0)+"</b> · 奈索币 <b>"+(u.coins||0)+
   "</b> · 300积分换7天会员 · 1000积分换30天会员</p></section>"+
   "<section class='nx-creator-card'><h3>违规记录</h3>"+
   "<p>账号健康分 "+(u.creditScore==null?100:u.creditScore)+" · "+
   esc(u.creditLevel||"")+" · 违规次数 "+(u.strikes||0)+"</p>"+
   "<p class='muted small'>健康分只在设置与创作者中心显示，不挂在头像上。</p></section>"+
   "<button type='button' id='nxCreatorFloat' class='nx-creator-float'>✦ 作者助手</button>";
  function renderCreatorTab(tab){
    var body=$("nxCreatorTabBody");if(!body)return;
    if(tab==="money"){
      body.innerHTML="<h3>变现</h3><p>奈索币余额 <b>"+(u.coins||0)+"</b> · 积分 <b>"+
        (u.points||0)+"</b></p><p class='muted small'>签到、发布优质作品、作品被赞/分享可赚积分，100积分兑换10奈索币。虚拟积分不可提现、不接真实支付。</p>"+
        "<button type='button' id='nxCreatorWallet'>打开钱包</button>";
      var w=$("nxCreatorWallet");if(w)w.onclick=function(){openWallet();};
    }else{
      body.innerHTML="<h3>为你推荐</h3>"+
        "<div class='nx-creator-work'><span>🔥 实时追热</span><small>看发现页热榜话题，借势发作品</small></div>"+
        "<div class='nx-creator-work'><span>🎉 官方活动</span><small>参与话题活动得积分与曝光</small></div>"+
        "<div class='nx-creator-work'><span>💡 创作灵感</span><small>城市日常、萌宠、旅行风景都在涨</small></div>"+
        "<button type='button' id='nxCreatorHot'>去看实时热榜</button>";
      var hb=$("nxCreatorHot");if(hb)hb.onclick=function(){page.hidden=true;
        document.body.classList.remove("nx-creator-open");
        var t=document.querySelector('#tabs [data-tab="explore"]');if(t)t.click();};
    }
  }
  renderCreatorTab("inspire");
  page.querySelectorAll("[data-creator-tab]").forEach(function(b){
    b.onclick=function(){
      page.querySelectorAll("[data-creator-tab]").forEach(function(x){
        x.classList.toggle("active",x===b);});
      renderCreatorTab(b.dataset.creatorTab);};});
  page.querySelectorAll("[data-creator-menu]").forEach(function(b){
    b.onclick=function(){
      page.querySelectorAll("[data-creator-menu]").forEach(function(x){
        x.classList.toggle("active",x===b);});
      var m=b.dataset.creatorMenu;
      if(m==="创作灵感")renderCreatorTab("inspire");
      else if(m==="团购带货")renderCreatorTab("money");
      else if(m==="账号检测")openAccountCheck(u);
      else if(m==="数据中心")page.scrollTo({top:0,behavior:"smooth"});
      else if(m==="创作助手")openCreatorAssistant();
    };});
  function openCreatorAssistant(){
    page.hidden=true;document.body.classList.remove("nx-creator-open");
    openServicePage("我想聊聊创作，帮我看看怎么发作品更容易被看到");
  }
  $("nxCreatorAssistantTab").onclick=openCreatorAssistant;
  $("nxCreatorFloat").onclick=openCreatorAssistant;
  $("nxCreatorBack").onclick=function(){page.hidden=true;
    document.body.classList.remove("nx-creator-open");};
  $("nxCreatorCollections").onclick=function(){page.hidden=true;
    document.body.classList.remove("nx-creator-open");
    var t=document.querySelector('[data-ptab="collects"]');if(t)t.click();};
  page.scrollTop=0;
}
window.NX_CREATOR={open:openCreatorCenter};
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-ui-action='creator'],#creatorCenterBtn");
  if(b){e.preventDefault();openCreatorCenter();}
});

/* ---- 主页右侧抽屉菜单（管理员后台只在设置里，不进抽屉） ---- */
var drawerPassthrough=false;
function drawerToast(msg){if(window.NX_DIALOG&&NX_DIALOG.toast)NX_DIALOG.toast(msg);}
function closeDrawer(){var d=document.getElementById("nxDrawer");
  if(d)d.hidden=true;document.body.classList.remove("nx-drawer-open");}
function openDrawer(){
  var d=document.getElementById("nxDrawer");
  if(!d){d=document.createElement("div");d.id="nxDrawer";document.body.appendChild(d);}
  var u=(profileCache&&profileCache.user)||me||{};
  function item(act,icon,label,sub){return "<button type='button' class='nx-drawer-item' data-drawer='"+act+"'>"+
    "<span class='nx-drawer-icon'>"+icon+"</span><span class='nx-drawer-label'>"+label+
    (sub?"<small>"+sub+"</small>":"")+"</span><span class='nx-drawer-arrow'>›</span></button>";}
  d.innerHTML="<div class='nx-drawer-mask' data-drawer='close'></div>"+
   "<aside class='nx-drawer-panel'>"+
   "<div class='nx-drawer-user'>"+avatarHtml(u,52)+"<div><b>"+esc(u.name||"奈索拉用户")+"</b>"+
   "<small>奈索拉号："+esc(u.nexoraId||u.username||u.handle||"")+"</small></div></div>"+
   "<div class='nx-drawer-grid'>"+
   item("settings","⚙","设置")+item("scan","▣","扫一扫")+
   item("orders","▤","我的订单")+item("wallet","◉","钱包","奈索币 / 积分")+
   "</div>"+
   "<div class='nx-drawer-group'>"+
   item("history","◷","观看历史")+item("convert","⇄","转化记录")+
   item("comments","💬","评论")+item("offline","↓","离线缓存")+
   item("later","☆","稍后再看")+"</div>"+
   "<div class='nx-drawer-group'>"+
   item("creator","✦","奈索拉创作者中心")+item("service","🎧","我的客服")+
   item("myqr","▦","我的二维码")+item("minor","🛡","未成年人保护")+"</div>"+
   "<div class='nx-drawer-group'>"+
   item("clearcache","🧹","清理缓存")+item("switch","⇋","切换账号")+
   item("more","···","更多功能")+"</div>"+
   "</aside>";
  d.hidden=false;document.body.classList.add("nx-drawer-open");
  d.querySelectorAll("[data-drawer]").forEach(function(b){
    b.onclick=function(){drawerAction(b.getAttribute("data-drawer"));};});
}
function drawerAction(act){
  if(act==="close"){closeDrawer();return;}
  if(act==="settings"){closeDrawer();drawerPassthrough=true;
    var b=document.getElementById("nxSettingsBtn");if(b)b.click();
    drawerPassthrough=false;return;}
  if(act==="creator"){closeDrawer();openCreatorCenter();return;}
  if(act==="wallet"){closeDrawer();openWallet();return;}
  if(act==="comments"){closeDrawer();
    var t=document.querySelector('[data-ptab="comments"]');if(t)t.click();return;}
  if(act==="service"){closeDrawer();openServicePage();return;}
  if(act==="myqr"){closeDrawer();openMyQr();return;}
  if(act==="clearcache"){
    var n=0;try{Object.keys(localStorage).forEach(function(k){
      if(/cache|hot|manifest/i.test(k)){localStorage.removeItem(k);n++;}});}catch(e){}
    drawerToast("已清理 "+n+" 项缓存");return;}
  if(act==="switch"){closeDrawer();
    var lo=document.getElementById("logoutBtn");if(lo)lo.click();
    else drawerToast("请在设置里退出登录后切换账号");return;}
  if(act==="scan"){closeDrawer();openScanPage();return;}
  if(act==="minor"){drawerToast("未成年人保护：青少年模式这里空空如也，可在设置隐私里管理");return;}
  if(act==="history"||act==="convert"){
    var rec=[];try{rec=JSON.parse(localStorage.getItem(
      act==="history"?"nexcn.watchHistory":"nexcn.convertLog")||"[]");}catch(e){}
    var page=document.getElementById("nxRecordPage");
    if(!page){page=document.createElement("div");page.id="nxRecordPage";
      page.className="nx-creator-page";document.body.appendChild(page);}
    page.hidden=false;
    page.innerHTML="<div class='nx-creator-head'><button type='button' id='nxRecordBack'>‹</button>"+
     "<b>"+(act==="history"?"观看历史":"转化记录")+"</b><span></span></div>"+
     (rec.length?"<div class='nx-record-list'>"+rec.slice(0,100).map(function(r){
       return "<div class='nx-record-row'><b>"+esc(r.title||"作品")+"</b>"+
        "<small>"+esc(r.author||"")+" · "+new Date(r.at).toLocaleString()+"</small></div>";}).join("")+"</div>"
      :"<p class='muted' style='padding:32px 16px;text-align:center'>"+
       (act==="history"?"还没有观看记录，去推荐刷刷吧。":"暂无转化记录。")+"</p>");
    document.getElementById("nxRecordBack").onclick=function(){page.hidden=true;};
    return;}
  if(act==="more"){openMoreFunctions();return;}
  var soon={orders:"暂无订单",offline:"内置视频可直接观看",
    later:"可先收藏作品"};
  drawerToast(soon[act]||"这里空空如也");
}
function openMyQr(){
  var u=(profileCache&&profileCache.user)||me||{};
  var page=document.getElementById("nxMyQrPage");
  if(!page){page=document.createElement("div");page.id="nxMyQrPage";
    page.className="nx-creator-page";document.body.appendChild(page);}
  page.hidden=false;
  page.innerHTML="<div class='nx-creator-head'><button type='button' id='nxMyQrBack'>‹</button>"+
   "<b>我的二维码</b><span></span></div>"+
   "<section class='nx-creator-card' style='text-align:center'>"+
   "<canvas id='nxMyQrCanvas' width='264' height='264'></canvas>"+
   "<p><b>"+esc(u.name||"")+"</b> · 奈索拉号："+esc(u.nexoraId||u.username||u.handle||"")+"</p>"+
   "<p class='muted small'>扫码添加好友（本地生成，服务器上线后跨设备生效）</p></section>";
  try{drawQr(document.getElementById("nxMyQrCanvas"),
    "NXUSER:"+(u.nexoraId||u.id||""));}catch(e){}
  $("nxMyQrBack").onclick=function(){page.hidden=true;};
}
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("#nxSettingsBtn");
  if(b&&!drawerPassthrough){e.preventDefault();e.stopPropagation();openDrawer();}
},true);

/* ---- 我的客服：独立客服页，不切私信 ---- */
function openServicePage(prefill){
 var page=document.getElementById("nxServicePage");
 if(!page){page=document.createElement("div");page.id="nxServicePage";
  page.className="nx-creator-page nx-service-page";document.body.appendChild(page);}
 page.hidden=false;
 var A=window.NEXORA_ASSISTANT;
 page.innerHTML="<div class='nx-creator-head'><button type='button' id='nxServiceBack'>‹</button>"+
  "<b>我的客服 · 奈索拉小助手</b><span></span></div>"+
  "<div class='nx-service-log' id='nxServiceLog'>"+
  "<div class='nx-service-row them'><div class='nx-service-bubble'>"+esc(A.greeting)+"</div></div></div>"+
  "<div class='nx-service-quick'>"+A.quick.map(function(q){
    return "<button type='button' data-service-q='"+esc(q)+"'>"+esc(q)+"</button>";}).join("")+"</div>"+
  "<form class='nx-service-form' id='nxServiceForm'><input id='nxServiceInput' placeholder='问客服…' maxlength='500'>"+
  "<button type='submit'>发送</button></form>";
 var log=$("nxServiceLog");
 function addRow(text,mine){
  var d=document.createElement("div");d.className="nx-service-row "+(mine?"me":"them");
  d.innerHTML="<div class='nx-service-bubble'>"+esc(text)+"</div>";log.appendChild(d);
  log.scrollTop=log.scrollHeight;}
 async function ask(q){
  q=String(q||"").trim();if(!q)return;addRow(q,true);
  var ans="";
  try{var r=await api("/api/assistant/ask","POST",{text:q});
    ans=(r.reply&&r.reply.text)||r.text||"";}catch(e){}
  if(!ans)ans=A.answer(q);
  addRow(ans,false);}
 $("nxServiceBack").onclick=function(){page.hidden=true;};
 page.querySelectorAll("[data-service-q]").forEach(function(b){
  b.onclick=function(){ask(b.dataset.serviceQ);};});
 $("nxServiceForm").onsubmit=function(e){e.preventDefault();
  var v=$("nxServiceInput").value;$("nxServiceInput").value="";ask(v);};
 if(prefill){$("nxServiceInput").value=prefill;$("nxServiceInput").focus();}
 page.scrollTop=0;
}
window.NX_SERVICE={open:openServicePage};

/* ---- 扫一扫：相机扫码 + 手动输入兜底 ---- */
var nxScanStream=null,nxScanTimer=null;
function stopScan(){
 if(nxScanTimer){clearInterval(nxScanTimer);nxScanTimer=null;}
 if(nxScanStream){nxScanStream.getTracks().forEach(function(t){t.stop();});nxScanStream=null;}}
function handleScanResult(text,page){
 text=String(text||"").trim();if(!text)return;
 stopScan();
 if(/^NXQR:/.test(text)||/^[A-Za-z0-9]{16,}$/.test(text)){
  page.hidden=true;
  if(window.NX_DIALOG)NX_DIALOG.toast("已识别登录确认码，请在登录页用「二维码扫码登录」确认");
  return;}
 if(/^NXUSER:/.test(text)){page.hidden=true;
  if(window.NX_DIALOG)NX_DIALOG.toast("已识别奈索拉号："+text.slice(7));return;}
 var log=$("nxScanResult");
 if(log)log.innerHTML="<p>扫码结果：<b>"+esc(text)+"</b></p>"+
  (/^https?:\/\//.test(text)?"<p class='muted small'>站外链接不自动打开，确认安全后再处理。</p>":"");
}
async function openScanPage(){
 var page=document.getElementById("nxScanPage");
 if(!page){page=document.createElement("div");page.id="nxScanPage";
  page.className="nx-creator-page nx-scan-page";document.body.appendChild(page);}
 page.hidden=false;
 page.innerHTML="<div class='nx-creator-head'><button type='button' id='nxScanBack'>‹</button>"+
  "<b>扫一扫</b><span></span></div>"+
  "<div class='nx-scan-view'><video id='nxScanVideo' playsinline muted></video>"+
  "<div class='nx-scan-frame'></div></div>"+
  "<p class='muted small' id='nxScanHint' style='text-align:center;padding:10px 16px'>正在打开相机…</p>"+
  "<div id='nxScanResult' style='padding:0 16px'></div>"+
  "<form class='nx-service-form' id='nxScanForm'><input id='nxScanInput' placeholder='或手动输入确认码 / 奈索拉号'>"+
  "<button type='submit'>识别</button></form>";
 $("nxScanBack").onclick=function(){stopScan();page.hidden=true;};
 $("nxScanForm").onsubmit=function(e){e.preventDefault();
  handleScanResult($("nxScanInput").value,page);};
 try{
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)
    throw new Error("当前设备不支持相机扫码");
  nxScanStream=await navigator.mediaDevices.getUserMedia(
    {video:{facingMode:"environment"},audio:false});
  var v=$("nxScanVideo");v.srcObject=nxScanStream;await v.play();
  $("nxScanHint").textContent="把二维码放进框里自动识别";
  if("BarcodeDetector" in window){
   var det=new BarcodeDetector({formats:["qr_code"]});
   nxScanTimer=setInterval(async function(){
    try{var codes=await det.detect(v);
     if(codes&&codes.length)handleScanResult(codes[0].rawValue,page);
    }catch(e){}
   },450);
  }else{
   $("nxScanHint").textContent="相机已打开；当前环境不支持自动识别，可手动输入确认码";
  }
 }catch(e){
  $("nxScanHint").textContent="相机打开失败（"+(e.message||e)+"），可手动输入确认码";
 }
}
window.NX_SCAN={open:openScanPage,stop:stopScan};
window.NX_DRAWER={open:openDrawer,close:closeDrawer};
/* ---- 主页访客点赞：每位访客最多 5 次，访客记录可查 ---- */
async function openVisitorRecords(){
 var list=[],total=0;
 try{var r=await api("/api/profile/visitors","POST",{});
   list=r.visitors||[];total=r.profileLikeCount||0;}catch(e){}
 var wrap=document.createElement("div");wrap.className="nx-dialog-mask";
 wrap.innerHTML="<div class='nx-dialog-sheet' role='dialog' aria-modal='true'>"+
  "<b class='nx-dialog-title'>访客记录 · 主页获赞 "+total+"</b>"+
  "<p class='muted small'>每位访客最多给主页点 5 次赞</p>"+
  "<div class='nx-visitor-list'>"+
  (list.length?list.map(function(v){
    return "<div class='nx-visitor-row'>"+avatarHtml(v)+
     "<span class='nx-visitor-meta'><b>"+esc(v.name)+"</b>"+
     "<small>@"+esc(v.username||"")+" · 来访 "+v.visits+" 次 · "+
     new Date(v.at).toLocaleString()+"</small></span>"+
     "<span class='nx-visitor-likes'>👍 "+v.likes+"/5</span></div>";}).join("")
   :"<p class='muted small'>暂无访客记录，有人来主页逛逛就会出现在这里。</p>")+
  "</div><button type='button' class='nx-dialog-cancel' data-visitor-close "+
  "style='width:100%'>关闭</button></div>";
 document.body.appendChild(wrap);
 requestAnimationFrame(function(){wrap.classList.add("show");});
 wrap.querySelector("[data-visitor-close]").onclick=function(){wrap.remove();};
 wrap.addEventListener("click",function(e){if(e.target===wrap)wrap.remove();});}
document.addEventListener("click",function(e){
 var b=e.target.closest&&e.target.closest("#nxProfileLikeBtn");
 if(b){e.preventDefault();openVisitorRecords();}});
window.NX_PROFILE_LIKE={openVisitors:openVisitorRecords,
 openUser:function(id){openUserProfile(id);}};

/* ---- 钱包：奈索币 / 积分（虚拟积分，不接真实支付） ---- */
function walletCoins(){try{return Number(localStorage.getItem("nexcn.coins")||0);}catch(e){return 0;}}
function walletLog(){try{return JSON.parse(localStorage.getItem("nexcn.walletLog")||"[]");}catch(e){return [];}}
function walletAddLog(text){try{var log=walletLog();
  log.unshift({text:text,at:Date.now()});
  localStorage.setItem("nexcn.walletLog",JSON.stringify(log.slice(0,50)));}catch(e){}}
function openWallet(){
  var u=(profileCache&&profileCache.user)||me||{};
  var page=document.getElementById("nxWalletPage");
  if(!page){page=document.createElement("div");page.id="nxWalletPage";
    page.className="nx-creator-page";document.body.appendChild(page);}
  page.hidden=false;document.body.classList.add("nx-creator-open");
  var log=walletLog();
  page.innerHTML=
   "<div class='nx-creator-head'><button type='button' id='nxWalletBack'>‹</button>"+
   "<b>钱包</b><span></span></div>"+
   "<section class='nx-wallet-hero'><small>奈索币余额</small>"+
   "<div class='nx-wallet-coins'>◉ "+(u.coins!=null?u.coins:walletCoins())+"</div>"+
   "<p>积分余额 <b>"+(u.points||0)+"</b> · 100 积分可兑换 10 奈索币</p>"+
   "<p class='nx-wallet-note'>奈索币与积分均为应用内虚拟积分，不接真实支付、不可提现、不可转让。</p></section>"+
   "<section class='nx-creator-card'><h3>赚取</h3>"+
   "<div class='nx-creator-work'><span>每日签到</span><small>+10 积分（连签7天 +30）</small></div>"+
   "<div class='nx-creator-work'><span>发布优质作品</span><small>+10 积分</small></div>"+
   "<div class='nx-creator-work'><span>作品被赞 / 被分享 / 被关注</span><small>得积分</small></div>"+
   "<div class='nx-creator-work'><span>邀请好友注册</span><small>邀请就送积分100</small></div>"+
   "<p class='muted small'>我的邀请码 <b>"+esc(u.inviteCode||u.username||"")+"</b> · 已邀请 <b>"+(u.invitedCount||0)+"</b> 人，好友注册成功你得 +100 积分（同设备/同账号不重复发放）。</p>"+
   "<button type='button' id='nxWalletInvite'>复制邀请文案</button> "+
   "<button type='button' id='nxWalletCheckin'>今日签到</button> "+
   "<button type='button' id='nxWalletExchange'>100 积分兑换 10 奈索币</button></section>"+
   "<section class='nx-creator-card'><h3>兑换记录</h3>"+
   (log.length?log.map(function(x){return "<div class='nx-creator-work'><span>"+
     esc(x.text)+"</span><small>"+new Date(x.at).toLocaleString()+"</small></div>";}).join("")
     :"<p class='muted small'>暂无兑换记录。</p>")+"</section>";
  $("nxWalletBack").onclick=function(){page.hidden=true;
    document.body.classList.remove("nx-creator-open");};
  $("nxWalletInvite").onclick=async function(){
    var code=u.inviteCode||u.username||"";
    var text="邀请就送积分100！我在奈索拉，注册时填我的邀请码 "+code+"，一起刷视频。下载：https://github.com/panpan88565-crypto/nexora-china-app/releases/latest";
    try{await navigator.clipboard.writeText(text);drawerToast("邀请文案已复制");}
    catch(e){drawerToast(text);}};
  $("nxWalletCheckin").onclick=async function(){
    try{var r=await api("/api/checkin","POST",{});
      if(r.user){me=r.user;if(profileCache)profileCache.user=r.user;}
      walletAddLog(r.msg||"每日签到");drawerToast(r.msg||"签到成功");openWallet();
    }catch(e){drawerToast(e.message||"签到失败");}};
  $("nxWalletExchange").onclick=async function(){
    try{var r=await api("/api/wallet/exchange","POST",{});
      if(r.user){me=r.user;if(profileCache)profileCache.user=r.user;}
      try{localStorage.setItem("nexcn.coins",String(r.coins!=null?r.coins:walletCoins()+10));}catch(e){}
      walletAddLog("100 积分兑换 10 奈索币");drawerToast("兑换成功 +10 奈索币");openWallet();
    }catch(e){drawerToast(e.message||"兑换失败");}};
  page.scrollTop=0;
}
window.NX_WALLET={open:openWallet};

function renderProfile(){if(!profileCache)return;var u=profileCache.user;
 var coverStyle=" style='background-image:url("+
  JSON.stringify((u.cover&&String(u.cover).indexOf("logo-nexora")<0)?u.cover
    :"assets/pack/img/img-000.jpg")+")'";
 var works=profileCache.works||[],collects=profileCache.collects||[];
 var likedTotal=works.reduce(function(n,x){return n+likeCount(x);},0);
 var followingIds=(profileCache.followingList||[]).map(function(x){return x.id;});
 var mutual=(profileCache.followerList||[]).filter(function(x){return followingIds.indexOf(x.id)>=0;}).length;
 var privateCount=works.filter(function(x){return x.visibility==="private";}).length;
 $("profileHeader").innerHTML=
  "<div class='nx-cover'"+coverStyle+">"+
   "<div class='nx-cover-tools'>"+
    "<button type='button' class='nx-friend-pill' data-ui-action='friends'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='10' cy='8' r='3.4'/><path d='M3.8 19.4c.7-3.2 3.1-4.9 6.2-4.9 1.5 0 2.8.4 3.9 1.2'/><path d='M18.5 14.5v6M15.5 17.5h6'/></svg>好友</button>"+
    "<button type='button' class='nx-tool-icon' data-ui-action='soon' data-label='雨伞' aria-label='雨伞'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M12 3.5a8.5 8.5 0 0 1 8.5 8.5c-1.4-1.2-2.8-1.2-4.2 0-1.4-1.2-2.9-1.2-4.3 0-1.4-1.2-2.9-1.2-4.3 0-1.4-1.2-2.8-1.2-4.2 0A8.5 8.5 0 0 1 12 3.5z'/><path d='M12 12v6.2a2.3 2.3 0 0 0 4.6 0'/></svg></button>"+
    "<button type='button' class='nx-tool-icon nx-profile-like' id='nxProfileLikeBtn' aria-label='主页获赞与访客记录'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M7 11v9H4.5A1.5 1.5 0 0 1 3 18.5v-6A1.5 1.5 0 0 1 4.5 11H7zm0 0 4.2-7.2c1.6.3 2.6 1.6 2.4 3.2L13 10h6.2a2 2 0 0 1 2 2.4l-1 5.6a2 2 0 0 1-2 1.6H7'/></svg><span class='nx-profile-like-count'>"+fmtCount(u.profileLikeCount||0)+"</span></button>"+
    "<span class='spacer'></span>"+
    "<button type='button' class='nx-tool-icon' data-ui-action='friends' aria-label='朋友'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='9' cy='8.5' r='3.2'/><path d='M3.2 19.6c.6-3.1 2.8-4.7 5.8-4.7s5.2 1.6 5.8 4.7'/><circle cx='17.2' cy='9.5' r='2.6'/><path d='M16.4 14.9c2.4.2 4 1.7 4.5 4.2'/></svg></button>"+
    "<button type='button' class='nx-tool-icon' data-ui-action='search' aria-label='搜索'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='10.8' cy='10.8' r='6.3'/><path d='M15.6 15.6 20.5 20.5'/></svg></button>"+
    "<button type='button' class='nx-tool-icon' id='nxSettingsBtn' aria-label='设置'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M4 7h16M4 12h16M4 17h16'/></svg></button>"+
   "</div><button type='button' class='nx-cover-change' data-ui-action='cover-cycle'>换封面</button></div>"+
  "<div class='nx-profile-main'>"+
   "<div class='nx-profile-head'>"+
    "<div class='nx-profile-avatar'>"+avatarHtml(u)+
          "<span class='nx-avatar-plus'>＋</span></div>"+
    "<div class='nx-profile-idbox'>"+
     "<div class='nx-profile-name'>"+esc(u.name)+badge(u.verify)+"</div>"+
     "<div class='nx-profile-id'>奈索拉号： @"+esc(u.username||"")+
      " <button type='button' data-ui-action='copy-id' data-copy='"+esc(u.username||u.publicId||"")+"' aria-label='复制奈索拉号'>▣</button></div>"+
    "</div></div>"+
   "<div class='nx-statsrow'>"+
    "<div class='nx-stat'><b>"+fmtCount(likedTotal)+"</b><span>获赞</span></div>"+
    "<div class='nx-stat'><b>"+fmtCount(mutual)+"</b><span>互关</span></div>"+
    "<button type='button' class='nx-stat' data-ptabjump='following' style='background:none;border:none;padding:0'><b>"+fmtCount(u.following)+"</b><span>关注</span></button>"+
    "<button type='button' class='nx-stat' data-ptabjump='followers' style='background:none;border:none;padding:0'><b>"+fmtCount(u.followers)+"</b><span>粉丝</span></button>"+
    "<button type='button' class='nx-edit-btn' data-ui-action='edit-profile'>编辑主页</button>"+
   "</div>"+
   "<div class='nx-bio-wrap'><div class='nx-bio nx-bio-clamp'>"+esc(u.bio||"这个人很懒，还没有简介。")+"</div>"+
   (String(u.bio||"").length>36?"<button type='button' class='nx-bio-toggle' data-bio-toggle>展开</button>":"")+"</div>"+
   "<div class='nx-infochips'>"+
    ipChip(u)+resetChip(u)+
   "</div>"+
   "<div class='nx-funcrow'>"+
    "<button type='button' data-ui-action='soon' data-label='电商带货'><span class='nx-func-icon'><svg viewBox='0 0 48 48' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='M7 15h34l-3.5 20h-27z'/><path d='M16 15a8 8 0 0 1 16 0'/><path d='M17 24h14'/></svg></span>电商带货</button>"+
    "<button type='button' data-ui-action='soon' data-label='团购带货'><span class='nx-func-icon'><svg viewBox='0 0 48 48' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='M8 20l4-11h24l4 11'/><path d='M10 20v19h28V20'/><path d='M19 39V28h10v11'/></svg></span>团购带货</button>"+
    "<button type='button' data-ui-action='creator'><span class='nx-func-icon'><svg viewBox='0 0 48 48' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><rect x='7' y='13' width='34' height='23' rx='6'/><path d='M21 20l9 4.5-9 4.5z' fill='currentColor' stroke='none'/><path d='M17 42h14'/></svg></span>创作中心</button>"+
    "<button type='button' data-ui-action='member'><span class='nx-func-icon'><svg viewBox='0 0 48 48' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='M9 17l8 7 7-12 7 12 8-7-3 20H12z'/><path d='M13 42h22'/></svg></span>专属会员</button>"+
    "<button type='button' data-ui-action='all-functions'><span class='nx-func-icon'><svg viewBox='0 0 48 48' fill='none' stroke='currentColor' stroke-width='2.6'><rect x='8' y='8' width='13' height='13' rx='4'/><rect x='27' y='8' width='13' height='13' rx='4'/><rect x='8' y='27' width='13' height='13' rx='4'/><rect x='27' y='27' width='13' height='13' rx='4'/></svg></span>全部功能</button>"+
   "</div>"+
  "</div>";
 var list=[];
 function workTile(x,i){
  var cover=(x.images&&x.images[0])||x.cover||"";
  if(cover.indexOf("logo-nexora")>=0||cover.indexOf("assets/pack/img/")>=0)cover=""; /* v4.17.11 不用奇奇怪怪默认城市图 */
  var coverCls="";
  var kind={text:"▤",image:"▦",video:"▷",article:"▤",seed:"↗"}[x.type]||"▤";
  var d=x.at?new Date(x.at):null;
  var dateStr=d?(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")):"";
  return "<button type='button' class='nx-worktile' data-worktile='"+esc(x.id)+"'>"+
   "<span class='nx-tile-cover'>"+
   (x.status==="pending"?"<span class='nx-review-badge'>审核中</span>"
     :(x.status==="scheduled"?"<span class='nx-review-badge sched'>定时</span>"
     :(i<2?"<span class='nx-pin'>置顶</span>":"")))+
   "<span class='nx-tile-kind'>"+kind+"</span>"+
   (x.type==="video"&&x.videoUrl&&V3.isDirectVideo(x.videoUrl)
     ?"<video muted playsinline preload='metadata'"+(cover?" poster='"+esc(cover)+"'":"")+" src='"+esc(x.videoUrl)+"#t=0.5'></video>"
     :(cover?"<img loading='lazy' src='"+esc(cover)+"' alt='作品封面'>":"<span class='nx-tile-ph'>"+esc(x.title||"作品")+"</span>"))+"</span>"+
   "<span class='nx-tile-info'><span class='nx-tile-title'>"+esc(x.title||x.text||"")+"</span>"+
   "<span class='nx-tile-sub'><span>"+esc(dateStr)+"</span>"+
   "<span>▶ "+fmtCount(x.views||0)+"</span>"+
   "<span>"+likeIcon(false)+" "+fmtCount(likeCount(x))+"</span>"+
   (x.visibility==="private"?"<span>仅自己</span>":"")+"</span></span></button>";
 }
 if(profileTab==="comments"){
  var mine=profileCache.myComments||[];
  $("profileList").innerHTML="<div class='nx-private-note'>🔒 评论默认私密，仅自己可见，他人主页不展示你的评论。</div>"+
   (mine.length?"<div class='nx-my-comments'>"+mine.map(function(c){
     return "<div class='nx-my-comment'>"+esc(c.text||(c.media?"[表情]":""))+"<small>评论了 @"+esc(c.postAuthor||"")+"《"+esc(c.postTitle||"作品")+"》</small></div>";}).join("")+"</div>"
    :"<p class='muted small'>还没有评论，去推荐里聊聊吧。</p>");
  return;
 }
 if(profileTab==="works"||profileTab==="collects"||profileTab==="daily"||profileTab==="music"||profileTab==="likes"){
  var items=profileTab==="works"?works:(profileTab==="daily"
    ?works.filter(function(x){return x.type!=="video"||x.daily;})
    :(profileTab==="music"?works.filter(function(x){return x.type==="video";})
      :(profileTab==="likes"?(profileCache.likedPosts||[]):collects)));
  var sub=profileTab==="works"
    ?"<div class='nx-subcards'>"+
      "<button type='button' class='nx-subcard' data-ui-action='private-works'>🔒 私密作品 <span class='muted'>"+privateCount+" ›</span></button>"+
      "<button type='button' class='nx-subcard' data-ui-action='collects'>▦ 合集管理</button>"+
      "<button type='button' class='nx-subcard' data-ui-action='creator'>▣ 创作中心</button></div>"
    :"";
  var musicHtml=profileTab==="music"&&window.NX414?window.NX414.musicProfileHtml():"";
  $("profileList").innerHTML=musicHtml+sub+(items.length
    ?"<div class='nx-worksgrid'>"+items.map(workTile).join("")+"</div>"
    :"<p class='muted small'>"+(profileTab==="music"?"暂无带音乐的作品，去相机选一首歌发布吧。":"暂无内容。")+"</p>");
  Array.prototype.forEach.call($("profileList").querySelectorAll("[data-worktile]"),function(tile){
   tile.onclick=function(){
    var x=items.filter(function(y){return y.id===tile.dataset.worktile;})[0];
    if(x)openVideoDetail(x,true);
   };});
  return;
 }else if(profileTab==="groups"){
  list=profileCache.groups.map(function(g){return "<div class='group'><div><b>"+esc(g.name)+
   "</b><div class='muted small'>"+esc(g.desc||"")+" · "+g.memberCount+" 位成员</div></div></div>";});
 }else{
  var people=profileTab==="following"?profileCache.followingList:profileCache.followerList;
  var peoplePrivate=profileTab==="following"?profileCache.followingPrivate:profileCache.followersPrivate;
  if(peoplePrivate){$("profileList").innerHTML=
   "<p class='muted small'>🔒 该列表已设为私密，仅本人可见。</p>";return;}
  list=people.map(function(x){return "<button type='button' class='group nx-people-row' data-openuser='"+esc(x.id)+"'><div>"+avatarHtml(x,36)+" <b>"+esc(x.name)+
   "</b> <span class='muted small'>@"+esc(x.username||"")+" · ID "+esc(x.publicId||"")+"</span></div></button>";});
 }
 $("profileList").innerHTML=list.length?list.join(""):"<p class='muted small'>暂无内容。</p>";
 bindTopicButtons($("profileList"));}

document.addEventListener("click",function(e){
 var vb=e.target.closest&&e.target.closest("[data-voice]");
 if(vb){var au=new Audio(vb.dataset.voice);au.play().catch(function(){});
  vb.textContent="❚❚";au.onended=function(){vb.textContent="▶";};return;}
 var j=e.target.closest("[data-ptabjump]");if(!j)return;
 profileTab=j.dataset.ptabjump;renderProfile();});
Array.prototype.forEach.call(document.querySelectorAll("[data-ptab]"),function(btn){
 btn.onclick=function(){profileTab=btn.dataset.ptab;
  Array.prototype.forEach.call(document.querySelectorAll("[data-ptab]"),function(b){
   b.classList.toggle("active",b===btn);});renderProfile();};});

/* ---------- 图片/视频上传：有服务器走原始二进制上传，无服务器存 IndexedDB ---------- */
function idbOpen(){return new Promise(function(resolve,reject){
 var rq=indexedDB.open("nexcn-media",1);
 rq.onupgradeneeded=function(){rq.result.createObjectStore("media");};
 rq.onsuccess=function(){resolve(rq.result);};rq.onerror=function(){reject(rq.error);};});}
async function idbPut(file){var db=await idbOpen();
 var id="m"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
 await new Promise(function(resolve,reject){
  var tx=db.transaction("media","readwrite");
  tx.objectStore("media").put(file,id);
  tx.oncomplete=resolve;tx.onerror=function(){reject(tx.error);};});
 return "idb:"+id;}
async function idbGet(ref){var db=await idbOpen();
 return new Promise(function(resolve,reject){
  var rq=db.transaction("media").objectStore("media").get(String(ref).slice(4));
  rq.onsuccess=function(){resolve(rq.result||null);};rq.onerror=function(){reject(rq.error);};});}
var idbUrlCache={};
async function hydrateIdbMedia(scope){
 var els=(scope||document).querySelectorAll("img[src^='idb:'],video[src^='idb:'],video[poster^='idb:']");
 for(var i=0;i<els.length;i++){var el=els[i];
  var attr=el.tagName==="VIDEO"&&el.getAttribute("poster")&&el.getAttribute("poster").indexOf("idb:")===0?"poster":"src";
  var ref=el.getAttribute(attr);if(!ref||ref.indexOf("idb:")!==0)continue;
  try{if(!idbUrlCache[ref]){var blob=await idbGet(ref);if(!blob)continue;
    idbUrlCache[ref]=URL.createObjectURL(blob);}
   el.setAttribute(attr,idbUrlCache[ref]);
   if(el.tagName==="VIDEO"&&attr==="src")el.load();
  }catch(e){}}}
if(window.MutationObserver){var idbTimer=null;
 new MutationObserver(function(){clearTimeout(idbTimer);
  idbTimer=setTimeout(function(){hydrateIdbMedia(document);},60);})
  .observe(document.documentElement,{childList:true,subtree:true});}
function uploadOneFile(file,kind,onProgress){
 return new Promise(function(resolve,reject){
  if(!API_BASE){idbPut(file).then(resolve,reject);return;}
  var xhr=new XMLHttpRequest();
  xhr.open("POST",API_BASE+"/api/upload?kind="+kind);
  xhr.setRequestHeader("Content-Type",file.type||"application/octet-stream");
  if(token)xhr.setRequestHeader("Authorization","Bearer "+token);
  xhr.upload.onprogress=function(e){if(onProgress&&e.lengthComputable)
    onProgress(Math.round(e.loaded/e.total*100));};
  xhr.onload=function(){var j={};try{j=JSON.parse(xhr.responseText||"{}");}catch(e){}
   if(xhr.status>=200&&xhr.status<300&&j.url)resolve(j.url);
   else if(xhr.status===0||xhr.status>=500){idbPut(file).then(resolve,reject);}
   else reject(new Error(j.error||("上传失败 HTTP "+xhr.status)));};
  xhr.onerror=function(){idbPut(file).then(resolve,reject);}; // 无服务器时存本机，照样能发
  xhr.send(file);});}
function readImageFile(file,maxDim){return new Promise(function(resolve,reject){
 var reader=new FileReader();
 reader.onload=function(){var img=new Image();
  img.onload=function(){var scale=Math.min(1,(maxDim||900)/Math.max(img.width,img.height));
   var c=document.createElement("canvas");
   c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
   c.getContext("2d").drawImage(img,0,0,c.width,c.height);
   resolve(c.toDataURL("image/jpeg",0.82));};
  img.onerror=reject;img.src=reader.result;};
 reader.onerror=reject;reader.readAsDataURL(file);});}
var pendingAvatar="",pendingCover="";
if($("pfAvatarFile"))$("pfAvatarFile").onchange=async function(){
 if(this.files[0]){pendingAvatar=await readImageFile(this.files[0],400);
  $("profileMsg").textContent="头像已选（本地预览），点保存资料生效。";}};
if($("pfCoverFile"))$("pfCoverFile").onchange=async function(){
 if(this.files[0]){pendingCover=await readImageFile(this.files[0],1200);
  $("profileMsg").textContent="封面已选（本地预览），点保存资料生效。";}};
$("profileForm").onsubmit=async function(e){e.preventDefault();
 var pfU=$("pfUsername").value.trim();
 if(pfU&&pfU!=="001"&&(!me||pfU!==me.username)&&!/^[A-Za-z0-9]{5,16}$/.test(pfU)){
  $("profileMsg").textContent="自定义ID须为5-16位数字与英文";return;}
 try{var r=await api("/api/profile/update","POST",{name:$("pfName").value,
   username:$("pfUsername").value,bio:$("pfBio").value,
   avatar:pendingAvatar||$("pfAvatar").value,cover:pendingCover||$("pfCover").value,
   privacy:{showCollects:$("pfShowCollects").checked,allowDm:$("pfAllowDm").checked,
     showFollowers:$("pfShowFollowers")?$("pfShowFollowers").checked:true,
     showFollowing:$("pfShowFollowing")?$("pfShowFollowing").checked:true}});
  me=r.user;store.set("nexcn.me",me);pendingAvatar="";pendingCover="";
  $("profileMsg").textContent=r.msg;renderUserBar();renderMe();loadProfile();}
 catch(err){$("profileMsg").textContent=err.message;}};
if($("pfPrivateAccount"))$("pfPrivateAccount").onchange=async function(){
  var enable=this.checked,box=this;
  try{
    var pw=await NX_DIALOG.promptSheet(
      "安全验证：请输入账号密码"+(enable?"，随后输入验证码":""),"",
      {title:enable?"开启私密账号":"关闭私密账号",placeholder:"账号密码"});
    if(!pw){box.checked=!enable;return;}
    var r=await api("/api/account/private","POST",{enable:enable,password:pw});
    if(r.needCode){
      var code=await NX_DIALOG.promptSheet(
        r.msg+"（本地演示码："+r.localCode+"）","",
        {title:"验证码确认",placeholder:"6位验证码"});
      if(!code){box.checked=!enable;return;}
      r=await api("/api/account/private","POST",
        {enable:true,password:pw,code:code,challengeId:r.challengeId});
    }
    me=r.user;store.set("nexcn.me",me);
    if(window.NX_DIALOG)NX_DIALOG.toast(r.msg);
  }catch(e){box.checked=!enable;
    if(window.NX_DIALOG)NX_DIALOG.toast(e.message||"验证失败");}
};
if($("realNameBtn"))$("realNameBtn").onclick=function(){
  if(window.NX_DIALOG)NX_DIALOG.alertSheet(
    "实名入口已预留。服务器上线后将强制实名配合监管，届时在此完成认证；当前账号未实名。",
    "实名认证");
};
/* 自拍验证（隐私优先）：摄像头只在本机预览，画面不上传、不保存、不做人脸识别；
   点确认后立即关摄像头并丢弃画面，服务端/本地只记验证时间与方式。 */
if($("selfieVerifyBtn"))$("selfieVerifyBtn").onclick=async function(){
  var box=document.createElement("div");box.className="nx-selfie-box";
  box.innerHTML="<div class='nx-selfie-card'><h3>自拍验证</h3>"+
   "<video autoplay playsinline muted></video>"+
   "<p>隐私说明：摄像头画面只在你的手机上显示，<b>不上传、不保存、不做人脸识别</b>。"+
   "确认后立即关闭摄像头并丢弃画面，只记录验证时间。服务器上线后的正式实名以届时公告为准。</p>"+
   "<div class='row wrap' style='justify-content:center;gap:10px'>"+
   "<button type='button' id='nxSelfieOk' class='nx-edit-save'>我在画面中，确认</button>"+
   "<button type='button' id='nxSelfieCancel'>取消</button></div>"+
   "<p id='nxSelfieMsg' class='muted small'></p></div>";
  document.body.appendChild(box);
  var video=box.querySelector("video"),stream=null;
  function close(){if(stream)stream.getTracks().forEach(function(t){t.stop();});box.remove();}
  box.querySelector("#nxSelfieCancel").onclick=close;
  try{
    stream=await navigator.mediaDevices.getUserMedia(
      {video:{facingMode:"user"},audio:false});
    video.srcObject=stream;
  }catch(e){
    box.querySelector("#nxSelfieMsg").textContent=
      "无法打开摄像头，请在系统设置里允许相机权限后再试。";
    box.querySelector("#nxSelfieOk").disabled=true;return;
  }
  box.querySelector("#nxSelfieOk").onclick=async function(){
    /* 本机简单确认画面不是全黑/遮挡，不保存任何帧 */
    try{
      var c=document.createElement("canvas");c.width=32;c.height=32;
      var x=c.getContext("2d");x.drawImage(video,0,0,32,32);
      var d=x.getImageData(0,0,32,32).data,sum=0;
      for(var i=0;i<d.length;i+=16)sum+=d[i]+d[i+1]+d[i+2];
      c.width=0;c.height=0;
      if(sum/(d.length/16)/3<12)throw new Error("画面太暗或被遮挡，请对准光线再确认");
    }catch(e){if(e.message.indexOf("画面")===0){
      box.querySelector("#nxSelfieMsg").textContent=e.message;return;}}
    close();
    try{
      var r=await api("/api/account/selfie-verify","POST",{method:"on-device"});
      me=r.user;store.set("nexcn.me",me);
      var st=$("selfieVerifyState");
      if(st)st.textContent="已自拍验证（本机完成，照片未保存）";
      if(window.NX_DIALOG)NX_DIALOG.toast(r.msg);
    }catch(e){if(window.NX_DIALOG)NX_DIALOG.toast(e.message||"验证失败");}
  };
};
async function loadDevices(){if(!me||!$("deviceList"))return;
 try{var r=await api("/api/account/devices","POST",{});
  $("deviceList").innerHTML=r.devices.length?r.devices.map(function(d){
   return "<div class='group'><div><b>"+esc(d.device)+"</b>"+(d.current?" <span class='badge red'>本机</span>":"")+
    "<div class='muted small'>登录 "+new Date(d.createdAt).toLocaleString()+" · 最近活动 "+
    new Date(d.lastAt).toLocaleString()+(d.ip?" · IP "+esc(d.ip):"")+"</div></div>"+
    (d.current?"":"<button type='button' class='danger' data-revoke='"+d.id+"'>撤销</button>")+"</div>";}).join("")
   :"<p class='muted small'>暂无设备记录。</p>";
  Array.prototype.forEach.call(document.querySelectorAll("[data-revoke]"),function(btn){
   btn.onclick=async function(){try{var rr=await api("/api/account/devices/revoke","POST",
     {sessionId:btn.dataset.revoke});NX_DIALOG.toast(rr.msg);loadDevices();}catch(err){NX_DIALOG.toast(err.message);}};});
 }catch(e){$("deviceList").innerHTML="<p class='muted small'>"+esc(e.message)+"</p>";}}
$("deviceRevokeOthers").onclick=async function(){
 try{var r=await api("/api/account/devices/revoke","POST",{others:true});
  NX_DIALOG.toast(r.msg);loadDevices();}catch(e){NX_DIALOG.toast(e.message);}};
function renderBlockList(){if(!$("blockList"))return;
 var blocked=(me&&me.blocked)||[];
 if(!blocked.length){$("blockList").innerHTML="<p class='muted small'>暂无拉黑用户。在私信页可拉黑/举报骚扰。</p>";return;}
 api("/api/users").then(function(r){
  var byId={};r.users.forEach(function(u){byId[u.id]=u;});
  $("blockList").innerHTML=blocked.map(function(id){
   var u=byId[id]||{name:id};
   return "<div class='group'><div><b>"+esc(u.name)+"</b> <span class='muted small'>@"+
    esc(u.username||"")+"</span></div><button type='button' data-unblock='"+id+"'>解除拉黑</button></div>";}).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-unblock]"),function(btn){
   btn.onclick=async function(){var rr=await api("/api/users/block","POST",{userId:btn.dataset.unblock});
    me=rr.user;store.set("nexcn.me",me);NX_DIALOG.toast(rr.msg);renderBlockList();loadFeed();};});
 }).catch(function(){});}
$("accountAppealForm").onsubmit=async function(e){e.preventDefault();
 try{var r=await api("/api/account/appeal","POST",{text:$("accountAppealText").value});
  $("accountAppealText").value="";$("accountAppealMsg").textContent=r.msg;}
 catch(err){$("accountAppealMsg").textContent=err.message;}};
$("deleteAccountForm").onsubmit=async function(e){e.preventDefault();
 if(!(await NX_DIALOG.confirmSheet("确定注销账号？个人信息将清除、内容下架、不可恢复。",{danger:true,okText:"确定注销"})))return;
 try{var r=await api("/api/account/delete","POST",{password:$("deletePassword").value,
   confirm:$("deleteConfirm").value.trim()});
  NX_DIALOG.toast(r.msg);token="";me=null;store.set("nexcn.token","");store.set("nexcn.me",null);
  location.reload();}
 catch(err){$("deleteMsg").textContent=err.message;}};
/* 同步队列：唯一操作ID + 离线暂存 + 增量拉取 */
function syncQueue(){return store.get("nexcn.syncQueue",[]);}
function enqueueSync(op){var q=syncQueue();
 op.opId=op.opId||V3.syncOpId();op.at=Date.now();q.push(op);
 store.set("nexcn.syncQueue",q.slice(-200));return op;}
async function processSyncQueue(){var q=syncQueue();if(!me)return{acked:0,queued:q.length};
 try{if(q.length){var r=await api("/api/sync/push","POST",{ops:q});
   var done={};(r.acked||[]).forEach(function(id){done[id]=1;});
   (r.rejected||[]).forEach(function(x){done[x.opId]=1;});
   store.set("nexcn.syncQueue",q.filter(function(op){return !done[op.opId];}));}
  var pull=await api("/api/sync/pull","POST",{since:lastSyncAt||0});
  lastSyncAt=pull.serverTime||Date.now();store.set("nexcn.lastSync",lastSyncAt);
  refreshUnread();
  return{acked:q.length,queued:syncQueue().length,pulled:(pull.posts||[]).length};}
 catch(e){return{acked:0,queued:syncQueue().length,error:e.message};}}
window.addEventListener("online",function(){processSyncQueue();});
function localStorageBytes(){var n=0;
 try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);
  n+=(k.length+(localStorage.getItem(k)||"").length)*2;}}catch(e){}
 return n;}
async function renderResources(){if(!$("resourceBox"))return;
 var lsBytes=localStorageBytes(),quota=0,usage=0,cacheNames=[];
 try{if(navigator.storage&&navigator.storage.estimate){
   var est=await navigator.storage.estimate();quota=est.quota||0;usage=est.usage||0;}}catch(e){}
 try{if(window.caches)cacheNames=await caches.keys();}catch(e){}
 var used=Math.max(usage,lsBytes);
 var st=V3.budgetStatus(used,quota);
 var serverNote="";
 try{if(me){var r=await api("/api/resources","POST",{});
   serverNote="<p class='small'>服务端/本机库："+V3.fmtBytes(r.server.dbBytes)+" · 用户 "+
    r.server.users+" · 动态 "+r.server.posts+" · 视频 "+r.server.videos+
    " · 我的作品 "+r.mine.posts+" · 我的收藏 "+r.mine.collects+"</p>";}}catch(e){}
 $("resourceBox").innerHTML=
  "<p>本地缓存占用估算：<b>"+V3.fmtBytes(used)+"</b>（localStorage "+V3.fmtBytes(lsBytes)+
  (usage?" · 浏览器估算 "+V3.fmtBytes(usage):"")+"）</p>"+
  (quota?"<p class='small'>设备可用配额 "+V3.fmtBytes(quota)+" · 5% 存储预算 "+
    V3.fmtBytes(st.budget)+" · 已用预算 "+st.usedOfBudgetPercent+"%"+
    (st.overBudget?" · <b style='color:#f87171'>⚠️ 超过5%预算，建议清理图片/视频缓存</b>":" · ✅ 在预算内")+"</p>"+
    "<div class='meter'><i style='width:"+Math.min(100,st.usedOfBudgetPercent)+"%'></i></div>"
   :"<p class='small muted'>此浏览器未提供存储配额，5%预算无法计算；仍可手动清理缓存。</p>")+
  "<p class='small'>Cache Storage："+(cacheNames.length?esc(cacheNames.join("、")):"无")+
  " · 同步队列待同步 <b>"+syncQueue().length+"</b> 条（唯一操作ID去重）"+
  " · 上次增量同步 "+(lastSyncAt?new Date(lastSyncAt).toLocaleString():"未同步")+"</p>"+serverNote;}
$("resRefresh").onclick=renderResources;
$("resClearMedia").onclick=async function(){
 var cleared=0;
 try{if(window.caches){var names=await caches.keys();
   for(var i=0;i<names.length;i++){await caches.delete(names[i]);cleared++;}}}catch(e){}
 try{var keys=[];for(var j=0;j<localStorage.length;j++){var k=localStorage.key(j);
   if(k&&k.indexOf("nexcn.media")===0)keys.push(k);}
  keys.forEach(function(k){localStorage.removeItem(k);});}catch(e){}
 localImages=[];if($("postImagePreview"))$("postImagePreview").innerHTML="";
 NX_DIALOG.toast("图片/视频缓存已清理（Cache Storage "+cleared+" 个；账号与本机数据未动，静态文件会自动重新缓存）。");
 renderResources();};
$("resCompact").onclick=async function(){
 try{var r=await api("/api/resources/compact","POST",{});NX_DIALOG.toast(r.msg);renderResources();}
 catch(e){NX_DIALOG.toast(e.message);}};
$("resSyncNow").onclick=async function(){var r=await processSyncQueue();
 NX_DIALOG.toast(r.error?("同步失败，队列保留离线暂存："+r.error):
  ("同步完成：推送 "+r.acked+" 条，拉取增量 "+(r.pulled||0)+" 条，队列剩余 "+r.queued+" 条。"));
 renderResources();};
async function refreshUnread(){if(!me)return;
 try{var r=await api("/api/messages/unread","POST",{});
  var badgeEl=$("msgBadge");
  if(badgeEl){badgeEl.hidden=!r.total;badgeEl.textContent=r.total>99?"99+":r.total;}
 }catch(e){}}

/* ---------- admin ---------- */
async function loadAdminActivity(){
 if(!me||me.role!=="admin"||!$("adminActivityBox"))return;
 try{var r=await api("/api/admin/activity","POST",{limit:50});
  $("adminActivityBox").innerHTML=(r.activity||[]).length?
   r.activity.map(function(a){return "<div class='nx-creator-work'><span>"+
    esc(a.userName||a.userId)+" · "+esc(a.type)+
    (a.detail?" · "+esc(a.detail):"")+"</span><small>"+
    new Date(a.at).toLocaleTimeString("zh-CN",{hour12:false})+"</small></div>";}).join("")
   :"<p class='muted small'>暂无活动事件。</p>";
 }catch(e){$("adminActivityBox").innerHTML="<p class='muted small'>活动流加载失败："+esc(e.message)+"</p>";}
}
if($("adminActivityBtn"))$("adminActivityBtn").onclick=loadAdminActivity;
var nxAdminBusy=false,nxAdminAt=0;
async function loadAdmin(force){if(!me||me.role!=="admin"||nxAdminBusy)return;
 if(!force&&Date.now()-nxAdminAt<15000&&$("adminBox")&&$("adminBox").dataset.loaded)return;
 nxAdminBusy=true;loadAdminActivity();
 try{var r=await api("/api/admin/overview","POST",{});nxAdminAt=Date.now();
  var h="<h3>⏳ 待审核动态 ("+((r.pendingPosts||[]).length)+")</h3>"+
   ((r.pendingPosts||[]).map(function(x){return "<div class='group'><div><b>"+esc(x.author)+"</b>"+
     "<div class='muted small'>"+esc(x.text)+"</div></div><span>"+
     "<button type='button' data-review='"+x.id+"' data-ok='1'>通过</button> "+
     "<button type='button' data-review='"+x.id+"' data-ok='0' class='danger'>驳回</button></span></div>";}).join("")||"<p class='muted small'>无</p>")+
   "<h3>⏳ 待审核评论 ("+((r.pendingComments||[]).length)+")</h3>"+
   ((r.pendingComments||[]).map(function(c){return "<div class='group'><div><b>"+esc(c.author)+"</b>："+esc(c.text)+
     "<div class='muted small'>原帖："+esc(c.postText)+"</div></div><span>"+
     "<button type='button' data-creview='"+c.id+"' data-post='"+c.postId+"' data-ok='1'>通过</button> "+
     "<button type='button' data-creview='"+c.id+"' data-post='"+c.postId+"' data-ok='0' class='danger'>驳回</button></span></div>";}).join("")||"<p class='muted small'>无</p>")+
   "<h3>🚩 举报处理 ("+((r.reports||[]).length)+")</h3>"+
   ((r.reports||[]).map(function(x){return "<div class='group'><div><b>"+esc(x.reporter)+"</b> 举报："+esc(x.reason)+
     "<div class='muted small'>"+esc(x.postText)+"</div></div><span>"+
     "<button type='button' data-reportdecide='"+x.id+"' data-act='delete' class='danger'>删帖+处罚</button> "+
     "<button type='button' data-reportdecide='"+x.id+"' data-act='warn'>警告作者</button> "+
     "<button type='button' data-reportdecide='"+x.id+"' data-act='dismiss'>驳回举报</button></span></div>";}).join("")||"<p class='muted small'>无</p>")+
   "<h3>认证申请 ("+r.verifyApps.length+")</h3>"+
   (r.verifyApps.map(function(a){return "<div class='group'><div><b>"+esc(a.name)+"</b> "+
     (a.type==="red"?"🔴 红V":a.type==="blue"?"🔵 蓝V":"🟡 黄V")+" · "+esc(a.label)+
     "<div class='muted small'>"+esc(a.reason||"")+" "+esc(a.proof||"")+"</div></div><span>"+
     "<button type='button' data-va='"+a.id+"' data-ok='1'>批准</button> "+
     "<button type='button' data-va='"+a.id+"' data-ok='0' class='danger'>拒绝</button></span></div>";}).join("")||"<p class='muted small'>无</p>")+
   "<h3>地区申诉 ("+r.appeals.length+")</h3>"+
   (r.appeals.map(function(a){return "<div class='group'><div><b>"+esc(a.email)+"</b>"+
     "<div class='muted small'>"+esc(a.text)+"</div></div><span>"+
     "<button type='button' data-ap='"+a.id+"' data-ok='1'>批准+发通行码</button> "+
     "<button type='button' data-ap='"+a.id+"' data-ok='0' class='danger'>拒绝</button></span></div>";}).join("")||"<p class='muted small'>无</p>")+
   "<h3>用户 ("+(r.usersTotal||r.users.length)+"，先显示前"+Math.min(60,r.users.length)+"个：管理员/违规/真人优先)</h3>"+
   r.users.slice(0,60).map(function(u){return "<div class='group'><div><b>"+esc(u.name)+"</b>"+badge(u.verify)+
     " <span class='muted small'>"+esc(u.email)+(u.banned?" · 已封禁":"")+"</span></div><span>"+
     "<button type='button' data-grant='"+u.id+"' data-t='yellow'>🟡V</button> "+
     "<button type='button' data-grant='"+u.id+"' data-t='blue'>🔵V</button> "+
     "<button type='button' data-grant='"+u.id+"' data-t=''>清除V</button> "+
     "<button type='button' data-ban='"+u.id+"' class='danger'>"+(u.banned?"解封/恢复":"封禁")+"</button></span></div>"+
     "<div class='group'><span class='muted small'>健康分"+(u.creditScore==null?100:u.creditScore)+"（"+healthLevel(u.creditScore)+"）"+(u.accountReset?" · 已重置/禁止关注":"")+" · 重大违规"+(u.strikes||0)+"次</span><span>"+
     "<button type='button' data-reward='"+u.id+"'>🎁 +100积分</button> "+
     "<button type='button' data-punish='"+u.id+"' data-act='warn'>警告</button> "+
     "<button type='button' data-punish='"+u.id+"' data-act='mute1h'>禁言1h</button> "+
     "<button type='button' data-punish='"+u.id+"' data-act='mute24h'>禁言24h</button> "+
     "<button type='button' data-punish='"+u.id+"' data-act='unmute'>解禁言</button> "+
     "<button type='button' data-punish='"+u.id+"' data-act='clearStrikes'>清违规/恢复账号</button></span></div>";}).join("")+
   "<h3>📊 数据统计</h3><p class='small'>用户 "+(r.stats?r.stats.users:0)+" · 内容 "+
    (r.stats?r.stats.posts:0)+" · 视频 "+(r.stats?r.stats.videos:0)+" · 种子卡 "+
    (r.stats?r.stats.seeds:0)+" · 话题 "+(r.stats?r.stats.topics:0)+" · 社区 "+
    (r.stats?r.stats.groups:0)+" · 群聊 "+(r.stats?r.stats.groupChats:0)+" · 消息 "+
    (r.stats?r.stats.messages:0)+" · 待处理举报 "+(r.stats?r.stats.pendingReports:0)+
    " · 待审核 "+(r.stats?r.stats.pendingReview:0)+" · 封禁 "+(r.stats?r.stats.banned:0)+"</p>"+
   "<div class='row wrap'><button type='button' data-adminhotrefresh='1'>🔥 立即刷新热搜快照</button></div>"+
   "<h3>🎬 视频管理 ("+((r.videos||[]).length)+")</h3>"+
   ((r.videos||[]).map(function(x){return "<div class='group'><div><b>"+esc(x.title||x.text.slice(0,40))+
     "</b><div class='muted small'>"+esc(x.author)+" · "+likeIcon(true)+likeCount(x)+" · "+esc(x.videoUrl||"")+
     "</div></div><button type='button' class='danger' data-admindelpost='"+x.id+"'>删除</button></div>";}).join("")||"<p class='muted small'>无视频</p>")+
   "<h3>📝 内容管理（最近）</h3>"+
   ((r.recentPosts||[]).slice(0,10).map(function(x){return "<div class='group'><div><b>"+esc(x.author)+
     "</b> <span class='muted small'>"+esc(x.type||"text")+"/"+esc(x.status||"")+"</span>"+
     "<div class='muted small'>"+esc((x.title||x.text).slice(0,70))+"</div></div>"+
     "<button type='button' class='danger' data-admindelpost='"+x.id+"'>删除</button></div>";}).join("")||"<p class='muted small'>无</p>")+
   "<h3>#️⃣ 话题管理 ("+((r.topics||[]).length)+")</h3>"+
   ((r.topics||[]).map(function(t){return "<div class='group'><div><b>#"+esc(t.name)+"</b>"+
     (t.hidden?" <span class='badge yellow'>已隐藏</span>":"")+
     "<div class='muted small'>"+esc(t.intro||"")+" · "+t.posts+" 条 · "+esc(t.category||"未分类")+"</div></div><span>"+
     "<button type='button' data-admintopic='"+esc(t.name)+"' data-act='"+(t.hidden?"show":"hide")+"'>"+(t.hidden?"恢复":"隐藏")+"</button> "+
     "<button type='button' class='danger' data-admintopic='"+esc(t.name)+"' data-act='delete'>删除</button></span></div>";}).join("")||"<p class='muted small'>无话题</p>")+
   "<h3>👥 社区管理 ("+((r.groups||[]).length)+")</h3>"+
   ((r.groups||[]).map(function(g){return "<div class='group'><div><b>"+esc(g.name)+"</b>"+
     "<div class='muted small'>"+g.memberCount+" 位成员 · "+esc(g.category||"兴趣")+"</div></div>"+
     "<button type='button' class='danger' data-admingroupdel='"+g.id+"'>删除社区</button></div>";}).join("")||"<p class='muted small'>无</p>")+
   "<h3>⚠️ 违规用户 ("+((r.violations||[]).length)+")</h3>"+
   ((r.violations||[]).map(function(u){return "<div class='group'><div><b>"+esc(u.name)+
     "</b><div class='muted small'>重大违规 "+u.strikes+" 次 · 健康分 "+u.creditScore+"（"+healthLevel(u.creditScore)+"）"+(u.accountReset?" · 已重置/禁止关注":"")+
     (u.banned?" · 已封禁":"")+"</div></div></div>";}).join("")||"<p class='muted small'>无违规用户</p>")+
   "<h3>🧾 操作审计日志（最近）</h3>"+
   ((r.auditLog||[]).slice(0,15).map(function(x){return "<div class='muted small'>"+
     new Date(x.at).toLocaleString()+" · "+esc(x.adminName||"")+" · "+esc(x.action)+
     " · "+esc(String(x.detail||"").slice(0,80))+"</div>";}).join("")||"<p class='muted small'>暂无审计记录</p>")+
   "<h3>奖惩记录（最近）</h3>"+((r.rewardLog||[]).slice(0,10).map(function(x){
     return "<div class='muted small'>"+new Date(x.at).toLocaleString()+" · "+esc(x.why||"")+
      (x.points?" · "+(x.points>0?"+":"")+x.points+"积分":"")+(x.credit?" · 健康分"+(x.credit>0?"+":"")+x.credit:"")+"</div>";}).join("")||"<p class='muted small'>无</p>");
  $("adminBox").innerHTML=h;$("adminBox").dataset.loaded="1";
  function bind(sel,fn){Array.prototype.forEach.call($("adminBox").querySelectorAll(sel),function(btn){
    btn.onclick=function(){fn(btn);};});}
  bind("[data-va]",async function(btn){var approve=btn.dataset.ok==="1";
    var reason=approve?"":((await NX_DIALOG.promptSheet("驳回理由：","资料不足"))||"资料不足");
    await api("/api/admin/verify/decide","POST",
    {appId:btn.dataset.va,approve:approve,reason:reason});loadAdmin(true);loadUsers();});
  bind("[data-ap]",async function(btn){var rr=await api("/api/admin/appeal/decide","POST",
    {appealId:btn.dataset.ap,approve:btn.dataset.ok==="1"});
    $("adminMsg").textContent=rr.code?("给申诉人的通行码："+rr.code+"（发给对方）"):"已处理";loadAdmin(true);});
  bind("[data-grant]",async function(btn){await api("/api/admin/grant","POST",
    {userId:btn.dataset.grant,type:btn.dataset.t||null,label:btn.dataset.t==="blue"?"企业认证":"职业认证"});
    loadAdmin(true);loadFeed();});
  bind("[data-ban]",async function(btn){await api("/api/admin/ban","POST",{userId:btn.dataset.ban});loadAdmin(true);});
  bind("[data-review]",async function(btn){await api("/api/admin/review/decide","POST",
    {postId:btn.dataset.review,approve:btn.dataset.ok==="1"});loadAdmin(true);loadFeed();});
  bind("[data-creview]",async function(btn){await api("/api/admin/comment/decide","POST",
    {postId:btn.dataset.post,commentId:btn.dataset.creview,approve:btn.dataset.ok==="1"});loadAdmin(true);loadFeed();});
  bind("[data-reportdecide]",async function(btn){await api("/api/admin/report/decide","POST",
    {reportId:btn.dataset.reportdecide,action:btn.dataset.act});loadAdmin(true);loadFeed();});
  bind("[data-reward]",async function(btn){await api("/api/admin/reward","POST",
    {userId:btn.dataset.reward,points:100,why:"管理员奖励"});loadAdmin(true);});
  bind("[data-punish]",async function(btn){var rr=await api("/api/admin/punish","POST",
    {userId:btn.dataset.punish,action:btn.dataset.act});$("adminMsg").textContent=rr.msg||"";loadAdmin(true);});
  bind("[data-adminhotrefresh]",async function(){await api("/api/admin/hot/refresh","POST",{});
    $("adminMsg").textContent="热搜快照已刷新（九分类）";loadHot();loadAdmin(true);});
  bind("[data-admindelpost]",async function(btn){
    if(await NX_DIALOG.confirmSheet("删除该内容？",{danger:true})){await api("/api/admin/post/delete","POST",
     {postId:btn.dataset.admindelpost});loadAdmin(true);loadFeed();}});
  bind("[data-admintopic]",async function(btn){
    await api("/api/admin/topic/decide","POST",{name:btn.dataset.admintopic,action:btn.dataset.act});
    loadAdmin(true);loadHot();});
  bind("[data-admingroupdel]",async function(btn){
    if(await NX_DIALOG.confirmSheet("删除该社区？",{danger:true})){await api("/api/admin/group/delete","POST",
     {groupId:btn.dataset.admingroupdel});loadAdmin(true);loadGroups();}});
 }catch(e){$("adminBox").innerHTML="<p class='muted'>"+esc(e.message)+"</p>";}
 finally{nxAdminBusy=false;}}
$("passCreateForm").onsubmit=async function(e){e.preventDefault();
 try{var r=await api("/api/admin/pass/create","POST",{note:$("passNote").value});
  $("adminMsg").textContent="通行码："+r.code+"（只显示一次，哈希存储）";}
 catch(err){$("adminMsg").textContent=err.message;}};
if($("seedForm"))$("seedForm").onsubmit=function(e){e.preventDefault();};
$("noticeForm").onsubmit=async function(e){e.preventDefault();
 try{var r=await api("/api/admin/notice/send","POST",{text:$("noticeText").value});
  $("adminMsg").textContent=r.msg;$("noticeText").value="";loadNotifications();refreshUnread();}
 catch(err){$("adminMsg").textContent=err.message;}};

/* ---------- feed / groups ---------- */
function timeAgo(t){var s=(Date.now()-t)/1000;if(s<60)return"刚刚";if(s<3600)return Math.floor(s/60)+"m";
 if(s<86400)return Math.floor(s/3600)+"h";return new Date(t).toLocaleDateString();}
function postMediaHtml(p){
 var h="";
 if(p.images&&p.images.length)h+="<div class='postimgs'>"+p.images.map(function(src){
  return "<img src='"+esc(src)+"' alt='动态图片' loading='lazy'>";}).join("")+"</div>";
 if(p.type==="video"&&p.videoUrl){
  if(V3.isDirectVideo(p.videoUrl))h+="<video controls playsinline preload='metadata' "+
   "style='width:100%;max-height:420px;border-radius:12px;background:#000' src='"+esc(p.videoUrl)+"'></video>";
  else h+="<p class='muted small'>该视频格式暂不支持站内播放。</p>";}
 return h;}
function postCardHtml(p){
 var liked=me&&p.likes.indexOf(me.id)>=0;
 var typeLabel={text:"",image:"🖼️ 图片",video:"🎬 视频",article:"📰 长文章",seed:"🌱 推荐"}[p.type]||"";
 return "<article class='post'><div class='nx-post-head'>"+
  "<button type='button' class='nx-author-avatar' data-openuser='"+esc(p.authorId)+"' aria-label='查看主页'>"+
  avatarHtml({name:p.author,avatar:p.authorAvatar})+"</button>"+
  "<button type='button' class='nx-author-name' data-openuser='"+esc(p.authorId)+"'><b>"+esc(p.author||"奈索拉用户")+"</b></button>"+badge(p.authorVerify)+
  (typeLabel?" <span class='muted small'>"+typeLabel+"</span>":"")+

  (p.status==="pending"?" <span class='badge yellow'>审核中</span>":"")+
  (p.visibility&&p.visibility!=="public"?" <span class='badge blue'>"+esc(p.visibility==="private"?"仅自己":"粉丝可见")+"</span>":"")+
  (p.pinned?" <span class='badge red'>置顶</span>":"")+
  " <span class='muted small'>"+esc(p.pool||"")+" · 推流"+(p.pushScore==null?"":p.pushScore)+"</span>"+
  (me&&me.role==="admin"?" <button type='button' class='danger' data-delpost='"+p.id+"'>删除</button>":"")+"</div>"+
  (p.title?"<h3>"+esc(p.title)+"</h3>":"")+
  "<p>"+esc(p.text)+"</p>"+
  (p.music&&p.music.title?"<div class='nx414-post-music'>♪ "+esc(p.music.title)+
   (p.music.artist?" · "+esc(p.music.artist):"")+"（Apple Music 推荐）</div>":"")+
  postMediaHtml(p)+
  (p.topic?"<div class='topic'><button type='button' data-topic='"+esc(p.topic)+"'>#"+esc(p.topic)+"</button></div>":"")+
  "<div class='row wrap'><button type='button' class='nx-act-btn' data-like='"+p.id+"' aria-label='喜欢' title='喜欢（小心心）'>"+likeIcon(liked)+" 喜欢 "+likeCount(p)+"</button>"+
  "<button type='button' class='nx-act-btn' data-opencomments='"+p.id+"' aria-label='评论' title='评论'>"+(window.NX46?window.NX46.icon("comment"):NX_COMMENT_ICON)+" 评论 "+commentCount(p)+"</button>"+
  "<button type='button' class='nx-act-btn' data-collect='"+p.id+"' aria-label='收藏' title='收藏（小星星）'>"+collectIcon(p.collected)+(p.collected?" 已收藏 ":" 收藏 ")+((p.collects||[]).length+(p.collectBoost||0))+"</button>"+
  "<button type='button' class='nx-act-btn' data-share='"+p.id+"' aria-label='分享转发' title='分享/转发'>"+(window.NX46?window.NX46.icon("share"):"↗")+" 转发 "+(p.shares||0)+"</button>"+
  (me&&p.authorId!==me.id&&p.authorId!=="assistant"&&p.authorId!=="admin"?
   (p.authorFollowLock&&(me.following||[]).indexOf(p.authorId)<0
    ?"<button type='button' disabled class='nx-follow-locked'>禁止关注</button>"
    :"<button type='button' data-follow='"+p.authorId+"'>"+((me.following||[]).indexOf(p.authorId)>=0?"已关注":"＋关注")+"</button>"):"")+
  (me&&p.authorId!==me.id?"<button type='button' data-report='"+p.id+"'>🚩 举报</button>":"")+
  (me&&me.role==="admin"?"<button type='button' data-boost='"+p.id+"'>🚀 加推24h</button>"+
    "<button type='button' data-pin='"+p.id+"'>📌 "+(p.pinned?"取消置顶":"置顶")+"</button>":"")+"</div>"+
  (p.commentPerm==="none"?"<p class='muted small'>作者已关闭评论</p>":"")+"</article>";}
var WAR_INDEX=[
 {region:"乌克兰东部",score:92,note:"持续武装冲突，驻乌使馆多次提醒中国公民撤离/勿前往"},
 {region:"加沙及周边",score:90,note:"冲突持续"},
 {region:"苏丹",score:88,note:"内战持续，使馆提醒中国公民尽快撤离"},
 {region:"缅甸北部",score:76,note:"边境武装冲突频发，提醒勿前往相关地区"},
 {region:"俄乌边境地区",score:74,note:"空袭与无人机活动频繁，保持高度警惕"},
 {region:"红海航运区",score:68,note:"商船遇袭事件时有发生，航运风险较高"},
 {region:"印巴边境",score:55,note:"边境对峙与交火偶发，避免前往争议地区"},
 {region:"朝鲜半岛",score:48,note:"局势紧张但总体可控"},
 {region:"台海周边",score:45,note:"局势敏感，保持关注官方信息"},
 {region:"中国境内",score:8,note:"总体安全稳定，日常注意出行安全"}];
function warLevel(s){return s>=85?["极高风险","#d92d20"]:s>=65?["高风险","#f79009"]:
 s>=40?["中等风险","#eab308"]:["低风险","#12b76a"];}
function renderWarIndex(){var box=$("warIndexList");if(!box)return;
 box.innerHTML=WAR_INDEX.map(function(w){var lv=warLevel(w.score);
  return "<div class='nx-war-row'><div class='nx-war-meta'><b>"+esc(w.region)+
   "</b><small>"+esc(w.note)+"</small></div>"+
   "<div class='nx-war-score'><b style='color:"+lv[1]+"'>"+w.score+"</b>"+
   "<small class='nx-peace'>和平 "+(100-w.score)+"</small>"+
   "<span style='background:"+lv[1]+"'>"+lv[0]+"</span>"+
   "<div class='nx-war-bar'><i style='width:"+w.score+"%;background:"+
   lv[1]+"'></i></div></div></div>";}).join("")+
  "<p class='muted small'>整理日期 2026-12-13</p>";}
window.NX_WAR_INDEX={render:renderWarIndex,data:WAR_INDEX};
try{renderWarIndex();}catch(e){}
function bindTopicButtons(root){
 Array.prototype.forEach.call((root||document).querySelectorAll("[data-topic]"),function(btn){
  btn.onclick=function(){openTopic(btn.dataset.topic);};});}
function bindPostButtons(root,refresh){
 Array.prototype.forEach.call((root||document).querySelectorAll("[data-opencomments]"),function(btn){
  btn.onclick=function(){var p=nxPostCache[btn.dataset.opencomments];
   if(p&&window.NX46)window.NX46.openComments(p);};});
 function bind(sel,fn){Array.prototype.forEach.call((root||document).querySelectorAll(sel),function(btn){
   btn.onclick=function(){fn(btn);};});}
 bind("[data-like]",async function(btn){
   if(!navigator.onLine){enqueueSync({type:"post.like",postId:btn.dataset.like});
     NX_DIALOG.toast("离线已暂存到同步队列，联网后自动同步。");return;}
   await api("/api/posts/like","POST",{postId:btn.dataset.like});refresh();});
 bind("[data-share]",function(btn){
   var post=nxPostCache[btn.dataset.share]||{id:btn.dataset.share};
   if(window.NX415X)window.NX415X.openShare(post);});
 bind("[data-collect]",async function(btn){
   if(!navigator.onLine){enqueueSync({type:"post.collect",postId:btn.dataset.collect});
     NX_DIALOG.toast("离线已暂存到同步队列，联网后自动同步。");return;}
   await api("/api/posts/collect","POST",{postId:btn.dataset.collect});refresh();});
 bind("[data-follow]",async function(btn){try{
   if(!navigator.onLine){enqueueSync({type:"user.follow",userId:btn.dataset.follow});
     NX_DIALOG.toast("离线已暂存到同步队列，联网后自动同步。");return;}
   var rr=await api("/api/users/follow","POST",{userId:btn.dataset.follow});
   if(rr.user){me=rr.user;store.set("nexcn.me",me);renderMe();}refresh();}catch(e){NX_DIALOG.toast(e.message);}});
 bind("[data-report]",async function(btn){
   var reason=await NX_DIALOG.promptSheet("举报原因（管理员审核，属实奖励+10积分）：","疑似违规");
   if(reason===null)return;
   try{var rr=await api("/api/posts/report","POST",{postId:btn.dataset.report,reason:reason});
    NX_DIALOG.toast(rr.msg);}catch(e){NX_DIALOG.toast(e.message);}});
 bind("[data-boost]",async function(btn){
   await api("/api/admin/post/boost","POST",{postId:btn.dataset.boost,boostHours:24});
   NX_DIALOG.toast("已加推24小时");refresh();});
 bind("[data-pin]",async function(btn){var cur=btn.textContent.indexOf("取消")>=0;
   await api("/api/admin/post/boost","POST",{postId:btn.dataset.pin,pin:!cur});refresh();});
 bind("[data-delpost]",async function(btn){
   if(await NX_DIALOG.confirmSheet("删除这条动态？（管理员）",{danger:true})){
    await api("/api/admin/post/delete","POST",{postId:btn.dataset.delpost});refresh();}});
 Array.prototype.forEach.call((root||document).querySelectorAll("[data-comment]"),function(f){
  f.onsubmit=async function(e){e.preventDefault();
   var v=f.querySelector("input").value.trim();if(!v)return;
   try{var rr=await api("/api/posts/comment","POST",{postId:f.dataset.comment,text:v});
     if(rr.msg)NX_DIALOG.toast(rr.msg);}catch(err){NX_DIALOG.toast(err.message);}refresh();};});
 bindTopicButtons(root);}
async function loadFeed(){
 var isVideo=true; /* 推荐/关注/同城一律全屏视频流，旧卡片推荐页已删除 */
 $("videoSection").hidden=!isVideo;
 $("hotCard").hidden=isVideo;$("feedCard").hidden=isVideo;
 if(isVideo)return loadVideoFeed();
 $("feedTitle").textContent=homeChannel==="following"?"👀 关注":"🏠 推荐";
 try{var sort=homeChannel==="following"?"following":feedSort;
  var r=await api("/api/posts?sort="+sort+"&channel="+homeChannel);
  r.posts.slice(0,20).forEach(function(p){if(!viewedPosts[p.id]){viewedPosts[p.id]=1;
    api("/api/posts/view","POST",{postId:p.id}).catch(function(){});}});
  cachePosts(r.posts);
  $("feed").innerHTML=(r.posts.length?r.posts.map(postCardHtml).join(""):"")+

   (r.posts.length?"":"<p class='muted'>"+(homeChannel==="following"?"还没有关注的人发动态，去推荐页关注作者吧。":"还没有动态。")+"</p>");
  bindPostButtons($("feed"),loadFeed);
  loadHot();
 }catch(e){$("feed").innerHTML="<p class='muted'>动态加载失败："+esc(e.message)+"</p>";}}
/* 视频频道：竖屏沉浸式上下滑动，自动播放/暂停 */
var nxFeedDomCache={},nxFeedCurChannel=null,nxFeedSeq=0;
async function loadVideoFeed(){
 try{var seq=++nxFeedSeq;var isFollowing=homeChannel==="following";
  var board=["local","experience","groupbuy","mall","live"].indexOf(homeChannel)>=0;
  var feedEl=$("videoFeed");
  /* 板块切换性能:当前频道slide节点整组缓存,切回直接复用不重建DOM */
  var cacheKey=homeChannel==="video"?"recommend":homeChannel;
  if(nxFeedCurChannel&&nxFeedCurChannel!==cacheKey&&feedEl.children.length){
   nxFeedDomCache[nxFeedCurChannel]={nodes:Array.prototype.slice.call(feedEl.children),
    scrollTop:feedEl.scrollTop};}
  if(nxFeedDomCache[cacheKey]&&nxFeedCurChannel!==cacheKey){
   var cached=nxFeedDomCache[cacheKey];
   feedEl.innerHTML="";
   cached.nodes.forEach(function(n){feedEl.appendChild(n);});
   feedEl.scrollTop=cached.scrollTop||0;
   nxFeedCurChannel=cacheKey;
   if(window.enhanceVideoSlides)enhanceVideoSlides();
   Array.prototype.forEach.call(feedEl.querySelectorAll(".videoslide"),function(slide){
    if(videoObserver)videoObserver.observe(slide);});
   var firstV=feedEl.querySelector(".videoslide video");
   if(firstV&&firstV.paused)firstV.play().catch(function(){});
   return;}
  var r=await api(isFollowing?"/api/posts?sort=following&channel=following"
    :board?"/api/posts?sort=recommend&channel="+homeChannel:"/api/posts?sort=recommend");
  if(seq!==nxFeedSeq)return; /* 快速连切:旧请求作废,不覆盖新频道 */
  r.posts=r.posts.slice(0,30); /* v4.17.10 首渲30条防卡,刷新随机重排现有节点不重建 */
  /* 同城去重：同图/同视频不重复出现 */
  if(homeChannel==="local"){var seen={};r.posts=r.posts.filter(function(x){
    var k=(x.videoUrl||"")+"|"+(x.cover||(x.images&&x.images[0])||x.id);if(seen[k])return false;seen[k]=1;return true;});}
  r.posts=r.posts.filter(function(x){return board?x.type==="video":(x.type==="video"||x.type==="image");});
  if(isFollowing&&!r.posts.length){ /* 还没关注：默认推荐最火博主作品 */
    var hot=await api("/api/posts?sort=hot");
    r.posts=hot.posts.filter(function(x){return x.type==="video";})
      .sort(function(a,b){return likeCount(b)-likeCount(a);});}
  var feed=$("videoFeed");
  if(!r.posts.length){
   // 无作品时用站内竖屏作品填满全屏推荐流
   var pack=(window.NEXORA_PACK&&window.NEXORA_PACK.videos)||[];
   if(!pack.length){feed.innerHTML="<div class='videolink'><div><h3>🎬 还没有视频</h3>"+
    "<p class='muted'>点底部＋发布第一条视频。</p></div></div>";return;}
   var packImgs=(window.NEXORA_PACK&&window.NEXORA_PACK.images)||[];
   feed.innerHTML=pack.slice(0,30).map(function(v,i){
    var poster=(packImgs[i%Math.max(packImgs.length,1)]||{}).file||"";
    return "<div class='videoslide' data-vslide='pack-"+i+"'>"+
     (poster?"<img class='nx-slide-img nx-poster' loading='lazy' decoding='async' src='"+esc(poster)+"' alt=''>":"")+
     "<video loop muted playsinline "+(i===0?"autoplay preload='auto'":"preload='metadata'")+" poster='"+esc(poster)+"' src='"+esc(v.file)+"'></video>"+
     "<div class='videometa'><span class='nx-author-row'><span class='nx-author'>@奈索拉官方</span><span class='nx-kind'>视频</span></span>"+
     "<div class='nx-caption'>"+esc(v.title)+" · "+esc(v.topic)+" #"+esc(v.title)+" #奈索拉</div></div>"+
     "<div class='videorail'>"+
      "<button type='button' class='nx-rail-avatar' data-packlike='"+i+"'><span class='avatar'>奈</span><span class='nx-follow-plus'>＋</span></button>"+
      "<button type='button' data-packlike='"+i+"' aria-label='喜欢' title='喜欢（小心心）'>"+railIcon("heart",false,"nx-like-icon")+"<span data-packcount='"+i+"'>0</span></button>"+
      "<button type='button' data-packcomment='"+i+"' aria-label='评论' title='评论'>"+railIcon("comment",false,"nx-comment-rail")+"<span>0</span></button>"+
      "<button type='button' data-packcollect='"+i+"' aria-label='收藏' title='收藏（小星星）'>"+railIcon("star",false,"nx-collect-icon")+"<span data-packcollectcount='"+i+"'>0</span></button>"+
      "<button type='button' data-packshare='"+i+"' aria-label='分享' title='分享/转发'>"+railIcon("share",false,"nx-share-icon")+"<span>0</span></button>"+
      "<button type='button' class='nx-disc' data-packdisc='"+i+"' aria-label='拍同款' title='拍同款'>"+(window.NX46?window.NX46.icon("disc"):"拍同款")+"</button></div>"+
     "<div class='videoprogress'><i></i></div></div>";}).join("");
   Array.prototype.forEach.call(feed.querySelectorAll("[data-packlike]"),function(btn){
    btn.onclick=function(ev){ev.stopPropagation();
     if(btn.classList.contains("nx-rail-avatar"))return;
     var c=feed.querySelector("[data-packcount='"+btn.dataset.packlike+"']");
     var icon=btn.querySelector(".nx-like-icon");var on=icon&&icon.classList.contains("on");
     if(icon)icon.classList.toggle("on",!on);
     if(c)c.textContent=String(Math.max(0,Number(c.textContent||0)+(on?-1:1)));};});
   Array.prototype.forEach.call(feed.querySelectorAll("[data-packcollect]"),function(btn){
    btn.onclick=function(ev){ev.stopPropagation();
     var icon=btn.querySelector(".nx-collect-icon");var on=icon&&icon.classList.contains("on");
     if(icon)icon.classList.toggle("on",!on);
     var c=feed.querySelector("[data-packcollectcount='"+btn.dataset.packcollect+"']");
     if(c)c.textContent=String(Math.max(0,Number(c.textContent||0)+(on?-1:1)));};});
   Array.prototype.forEach.call(feed.querySelectorAll("[data-packcomment]"),function(btn){
    btn.onclick=function(ev){ev.stopPropagation();
     if(window.NX46)window.NX46.openComments({id:"pack-"+btn.dataset.packcomment,author:"奈索拉官方",
       title:"站内竖屏作品",text:"站内竖屏作品 #奈索拉",city:"中国",topic:"奈索拉",
       likes:[],collects:[],comments:[],commentPerm:"all"});};});
   Array.prototype.forEach.call(feed.querySelectorAll("[data-packshare],[data-packdisc]"),function(btn){
    btn.onclick=function(ev){ev.stopPropagation();
     if(window.NX_TOAST)window.NX_TOAST(btn.hasAttribute("data-packdisc")?"拍同款：点底部摄像机发布你的版本":"已复制分享文案，发布/登录后可转发");};});
   Array.prototype.forEach.call(feed.querySelectorAll(".videoslide"),function(slide){
    var vid=slide.querySelector("video");if(!vid)return;
    var bar=slide.querySelector(".videoprogress i");
    vid.addEventListener("timeupdate",function(){
      if(bar&&vid.duration)bar.style.transform="scaleX("+(vid.currentTime/vid.duration)+")";});
    slide.addEventListener("click",function(ev){
      if(ev.target.closest("button,a,input,form"))return;
      if(vid.paused)vid.play().catch(function(){});else vid.pause();});});
   if(videoObserver)videoObserver.disconnect();
   videoObserver=new IntersectionObserver(function(entries){
    entries.forEach(function(en){var vid=en.target.querySelector("video");if(!vid)return;
      if(en.intersectionRatio>=0.6)vid.play().catch(function(){});else vid.pause();});
   },{root:feed,threshold:[0.6]});
   Array.prototype.forEach.call(feed.querySelectorAll(".videoslide"),function(slide){
    videoObserver.observe(slide);});
   return;}
  cachePosts(r.posts);
  feed.innerHTML=(isFollowing?"<div class='nx-follow-head'><button type='button' class='nx-follow-special'>特别关注 ▾</button></div>":"")
   +r.posts.map(function(p,pi){
   var liked=me&&p.likes.indexOf(me.id)>=0;
   var direct=V3.isDirectVideo(p.videoUrl);
   return "<div class='videoslide' data-vslide='"+p.id+"'>"+
    (direct?((p.images&&p.images[0])?"<img class='nx-slide-img nx-poster' loading='lazy' decoding='async' src='"+esc(p.images[0])+"' alt=''>":"")+
     "<video loop muted playsinline "+(pi===0?"autoplay preload='auto'":"preload='metadata'")+(p.images&&p.images[0]?" poster='"+esc(p.images[0])+"'":"")+" src='"+esc(p.videoUrl)+"'></video>"
     :(p.images&&p.images[0]?"<img class='nx-slide-img' src='"+esc(p.images[0])+"' alt='动态图片'>"
      :"<div class='videolink'><div><h3>🎬 "+esc(p.title||"视频链接")+"</h3>"+
       "<p class='muted small'>该视频格式暂不支持站内播放。</p></div></div>"))+
    "<div class='videometa'><span class='nx-author-row'><button type='button' class='nx-author' data-openuser='"+esc(p.authorId)+"'>@"+esc(p.author||"奈索拉用户")+"</button>"+badge(p.authorVerify)+
    "<span class='nx-kind'>"+(homeChannel==="live"?"回放":p.type==="image"?"图文":"视频")+"</span></span>"+
    "<div class='nx-caption'>"+esc(p.title||p.text)+
    (p.topic?" <button type='button' data-topic='"+esc(p.topic)+"'>#"+esc(p.topic)+"</button>":"")+"</div>"+
    "</div>"+
    "<div class='videorail'>"+
    "<span class='nx-rail-avatar-wrap'><button type='button' class='nx-rail-avatar' data-openuser='"+esc(p.authorId)+"' aria-label='查看主页'>"+
      avatarHtml({name:p.author,avatar:p.authorAvatar})+"</button>"+
      ((!me||p.authorId!==me.id)&&!p.authorFollowLock&&(!me||(me.following||[]).indexOf(p.authorId)<0)
        ?"<button type='button' class='nx-follow-plus' data-vfollow='"+esc(p.authorId)+"' aria-label='直接关注'>＋</button>":"")+"</span>"+
    "<button type='button' data-vlike='"+p.id+"' aria-label='喜欢' title='喜欢（小心心）'>"+railIcon("heart",liked,"nx-like-icon")+"<span>"+fmtCount(likeCount(p))+"</span></button>"+
    "<button type='button' data-vcomment='"+p.id+"' aria-label='评论' title='评论'>"+railIcon("comment",false,"nx-comment-rail")+"<span>"+fmtCount(commentCount(p))+"</span></button>"+
    "<button type='button' data-vcollect='"+p.id+"' aria-label='收藏' title='收藏（小星星）'>"+railIcon("star",p.collected,"nx-collect-icon")+"<span>"+fmtCount((p.collects||[]).length+(p.collectBoost||0))+"</span></button>"+
    "<button type='button' data-vshare='"+p.id+"' aria-label='分享' title='分享/转发'>"+railIcon("share",false,"nx-share-icon")+"<span>"+fmtCount(p.shares||0)+"</span></button>"+
    "<button type='button' class='nx-disc' data-vdisc='"+p.id+"' aria-label='拍同款' title='拍同款'>"+(window.NX46?window.NX46.icon("disc"):"拍同款")+"</button>"+
    "</div>"+
    "<div class='videoprogress'><i></i></div></div>"+
    "";}).join("");
  bindTopicButtons(feed);
  function vbind(sel,fn){Array.prototype.forEach.call(feed.querySelectorAll(sel),function(btn){
    btn.onclick=function(ev){ev.stopPropagation();fn(btn);};});}
  vbind("[data-vlike]",async function(btn){
    /* 原地更新，不重载信息流、不乱跳 */
    var icon=btn.querySelector(".nx-like-icon"),cnt=btn.querySelector("span:last-child");
    var wasOn=icon&&icon.classList.contains("on");
    try{var r=await api("/api/posts/like","POST",{postId:btn.dataset.vlike});
      if(icon)icon.classList.toggle("on",!wasOn);
      if(r&&r.post){nxPostCache[r.post.id]=r.post;
        if(cnt)cnt.textContent=fmtCount(likeCount(r.post));}}
    catch(e){if(window.NX_DIALOG)NX_DIALOG.toast(e.message||"登录后可点赞");}});
  vbind("[data-vshare]",function(btn){
    var post=nxPostCache[btn.dataset.vshare]||{id:btn.dataset.vshare};
    if(window.NX415X)window.NX415X.openShare(post);});
  vbind("[data-vcollect]",async function(btn){
    var icon=btn.querySelector(".nx-collect-icon"),cnt=btn.querySelector("span:last-child");
    var wasOn=icon&&icon.classList.contains("on");
    try{var r=await api("/api/posts/collect","POST",{postId:btn.dataset.vcollect});
      if(icon)icon.classList.toggle("on",!wasOn);
      if(r&&r.post){nxPostCache[r.post.id]=r.post;
        if(cnt)cnt.textContent=fmtCount((r.post.collects||[]).length+(r.post.collectBoost||0));}}
    catch(e){if(window.NX_DIALOG)NX_DIALOG.toast(e.message||"登录后可收藏");}});
  vbind("[data-vfollow]",async function(btn){try{
    /* 视频里点＋直接关注：原地变已关注/隐藏＋，不跳主页、不重载 */
    var rr=await api("/api/users/follow","POST",{userId:btn.dataset.vfollow});
    if(rr.user){me=rr.user;store.set("nexcn.me",me);renderMe();}
    btn.textContent="✓";btn.classList.add("done");btn.disabled=true;
    setTimeout(function(){btn.remove();},900);
    if(window.NX_DIALOG)NX_DIALOG.toast("已关注");}
    catch(e){NX_DIALOG.toast(e.message||"登录后可关注");}});
  vbind("[data-vcomment]",function(btn){
    var p=nxPostCache[btn.dataset.vcomment];
    if(p&&window.NX46)window.NX46.openComments(p);});
  vbind("[data-vdisc]",function(){
    if(window.NX_TOAST)window.NX_TOAST("拍同款：点底部摄像机发布你的版本");});
  Array.prototype.forEach.call(feed.querySelectorAll(".videoslide"),function(slide){
   var vid=slide.querySelector("video");if(!vid)return;
   var bar=slide.querySelector(".videoprogress i");
   vid.addEventListener("timeupdate",function(){
     if(bar&&vid.duration)bar.style.transform="scaleX("+(vid.currentTime/vid.duration)+")";});
   slide.addEventListener("click",function(ev){
     if(ev.target.closest("button,a,input,form,"))return;
     if(vid.paused)vid.play().catch(function(){});else vid.pause();});});
  if(videoObserver)videoObserver.disconnect();
  videoObserver=new IntersectionObserver(function(entries){
   entries.forEach(function(en){var vid=en.target.querySelector("video");if(!vid)return;
     if(en.intersectionRatio>=0.6){vid.play().catch(function(){});
       var pid=en.target.dataset.vslide;
       if(pid&&!viewedPosts[pid]){viewedPosts[pid]=1;
         api("/api/posts/view","POST",{postId:pid}).catch(function(){});}}
     else vid.pause();});
  },{root:feed,threshold:[0.6]});
  Array.prototype.forEach.call(feed.querySelectorAll(".videoslide"),function(slide){
   videoObserver.observe(slide);});
  nxFeedCurChannel=homeChannel==="video"?"recommend":homeChannel;
 }catch(e){$("videoFeed").innerHTML="<p class='muted'>视频加载失败："+esc(e.message)+"</p>";}}
Array.prototype.forEach.call(document.querySelectorAll("[data-channel]"),function(btn){
 btn.onclick=function(){homeChannel=btn.dataset.channel;
  Array.prototype.forEach.call(document.querySelectorAll("[data-channel]"),function(b){
   b.classList.toggle("active",b===btn);});
  if(homeChannel!=="video")$("topicCard").hidden=true;
  loadFeed();};});

$("feedRefresh").onclick=loadFeed;
async function loadGroups(){try{var r=await api("/api/groups");
 $("groupList").innerHTML=r.groups.map(function(g){
  var joined=me&&g.members.indexOf(me.id)>=0;
  return "<div class='group'><div><b>"+esc(g.name)+"</b> <span class='muted small'>"+g.memberCount+" 位成员</span>"+
   "<div class='muted small'>"+esc(g.desc)+"</div></div>"+
   "<button type='button' data-join='"+g.id+"'>"+(joined?"Joined · Leave":"Join")+"</button></div>";}).join("");
 Array.prototype.forEach.call(document.querySelectorAll("[data-join]"),function(btn){
  btn.onclick=async function(){await api("/api/groups/join","POST",{groupId:btn.dataset.join});
   loadGroups();loadProfile();};});
 if($("interestGroups")){var byCat={};
  r.groups.forEach(function(g){var c=g.category||"兴趣";(byCat[c]=byCat[c]||[]).push(g);});
  $("interestGroups").innerHTML=Object.keys(byCat).map(function(c){
   return "<h3>"+esc(c)+"</h3>"+byCat[c].map(function(g){
    var joined=me&&g.members.indexOf(me.id)>=0;
    return "<div class='group'><div><b>"+esc(g.name)+"</b> <span class='muted small'>"+
     g.memberCount+" 位成员</span><div class='muted small'>"+esc(g.desc||"")+"</div></div>"+
     "<button type='button' data-join2='"+g.id+"'>"+(joined?"已加入 · 退出":"加入")+"</button></div>";}).join("");}).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-join2]"),function(btn){
   btn.onclick=async function(){await api("/api/groups/join","POST",{groupId:btn.dataset.join2});
    loadGroups();loadProfile();};});}
}catch(e){$("groupList").innerHTML="<p class='muted'>社区加载失败</p>";}}
$("groupForm").onsubmit=async function(e){e.preventDefault();
 try{await api("/api/groups/create","POST",{name:$("groupName").value,desc:$("groupDesc").value,
   category:$("groupCategory")?$("groupCategory").value:""});
  $("groupName").value="";$("groupDesc").value="";loadGroups();}catch(err){NX_DIALOG.toast(err.message);}};
$("feedbackForm").onsubmit=async function(e){e.preventDefault();
 try{var r=await api("/api/feedback","POST",{text:$("feedbackText").value});
  $("feedbackText").value="";$("feedbackMsg").textContent=r.msg;}
 catch(err){$("feedbackMsg").textContent=err.message;}};

/* ---------- chat ---------- */
async function loadUsers(){if(!$("userList"))return;try{var r=await api("/api/users");
 var others=r.users.filter(function(u){return !me||u.id!==me.id;});
 $("userList").innerHTML=others.length?others.map(function(u){
   return "<button type='button' class='userrow nx-conv-row"+(chatWith&&chatWith.id===u.id?" active":"")+
     "' data-chat='"+u.id+"' data-name='"+esc(u.name)+"' data-avatar='"+esc(u.avatar||"")+
     "' data-username='"+esc(u.username||"")+"'>"+
     "<span class='nx-conv-avatar' data-openuser='"+esc(u.id)+"'>"+avatarHtml(u,52)+"</span>"+
     "<span class='nx-conv-main'><span class='nx-conv-name'>"+esc(u.name)+badge(u.verify)+"</span>"+
     "<span class='nx-conv-preview'>"+esc(u.assistant?"官方AI助理 · 有应必答":(u.bio||"点击开始聊天"))+"</span></span></button>";}).join("")
   :"<p class='muted small'>暂无其他用户</p>";
 Array.prototype.forEach.call(document.querySelectorAll("[data-chat]"),function(btn){
  btn.onclick=function(){chatWith={id:btn.dataset.chat,name:btn.dataset.name,avatar:btn.dataset.avatar||"",username:btn.dataset.username||""};
    $("chatTitle").textContent="💬 "+chatWith.name;loadUsers();loadChat();};});
}catch(e){$("userList").innerHTML="<p class='muted small'>联系人加载失败</p>";}}
function dmMediaHtml(m){if(!m.media||!m.media.url)return"";
 if(m.media.kind==="voice"){
  var bars=(m.media.waveform&&m.media.waveform.length?m.media.waveform:
    [0.3,0.6,0.45,0.8,0.5,0.7,0.35,0.6]).map(function(h){
    return "<i style='height:"+Math.round(6+h*20)+"px'></i>";}).join("");
  return "<span class='nx-voice-bar'><button type='button' class='nx-voice-play' "+
   "data-voice='"+esc(m.media.url)+"' aria-label='播放语音'>▶</button>"+
   "<span class='nx-voice-wave'>"+bars+"</span>"+
   "<b>"+Math.round(m.media.duration||1)+"″</b></span>"+
   (m.media.transcript?"<span class='nx-voice-text'>"+esc(m.media.transcript)+"</span>":"");}
 if(m.media.kind==="video")return "<video class='nx-dm-media' controls playsinline preload='metadata' src='"+esc(m.media.url)+"'></video>";
 if(m.media.sticker)return "<img class='nx-dm-media nx414-sticker-img' loading='lazy' src='"+esc(m.media.url)+
  "' alt='"+esc(m.media.label||"表情贴图")+"' title='长按收藏到我的表情' data-sticker-label='"+esc(m.media.label||"")+
  "' data-sticker-emoji='"+esc(m.media.emoji||"")+"' data-sticker-id='"+esc(m.media.stickerId||"")+
  "' data-sticker-owner='"+esc(m.media.owner||"")+"'>";
 return "<img class='nx-dm-media' loading='lazy' src='"+esc(m.media.url)+"' alt='私信图片'>";}
function dmBubbleHtml(m){
 var mine=me&&m.from===me.id;
 var av=mine?"":"<span class='nx-dm-avatar' data-openuser='"+esc(m.from)+"'>"+
   avatarHtml({name:m.fromName||(chatWith&&chatWith.name),avatar:chatWith&&chatWith.avatar},38)+"</span>";
 return "<div class='msg nx-dm-row"+(mine?" me":" them")+"'>"+av+
  "<div class='nx-dm-col'><div class='nx-bubble'>"+dmMediaHtml(m)+
  (m.text?"<div class='nx-bubble-text'>"+esc(m.text)+"</div>":"")+"</div>"+
  "<div class='nx-dm-time'>"+timeAgo(m.at)+"</div></div></div>";}
async function loadChat(){if(!chatWith)return;
 if(window.NX411&&window.NX411.onChatOpen)window.NX411.onChatOpen(chatWith);
 try{var r=await api("/api/messages/list","POST",{with:chatWith.id});
  $("chatBox").innerHTML=r.messages.length?r.messages.map(dmBubbleHtml).join("")
    :(chatWith.id==="assistant"?dmBubbleHtml({from:"assistant",fromName:window.NEXORA_ASSISTANT.name,
        text:window.NEXORA_ASSISTANT.greeting,at:Date.now()})
      :"<p class='muted small nx-dm-empty'>打个招呼吧 👋</p>");
  $("chatBox").scrollTop=$("chatBox").scrollHeight;
 }catch(e){$("chatBox").innerHTML="<p class='muted'>"+esc(e.message)+"</p>";}}
$("chatForm").onsubmit=async function(e){e.preventDefault();
 if(!chatWith){NX_DIALOG.toast("先点开一个会话");return;}
 var v=$("chatInput").value.trim();if(!v)return;
 try{await api("/api/messages/send","POST",{to:chatWith.id,text:v});
  $("chatInput").value="";loadChat();}catch(err){NX_DIALOG.toast(err.message);}};

if($("groupChatMembers"))api("/api/users").then(function(r){
 $("groupChatMembers").innerHTML=r.users.filter(function(u){return !u.assistant&&(!me||u.id!==me.id);}).slice(0,40)
  .map(function(u){return "<label class='small'><input type='checkbox' data-gcmember='"+u.id+"'> "+
   esc(u.name)+"</label>";}).join("")||"<span class='muted small'>暂无其他用户</span>";}).catch(function(){});
$("chatBlockBtn").onclick=async function(){
 if(!chatWith||chatWith.id==="assistant"){NX_DIALOG.toast("官方助理不能拉黑");return;}
 try{var r=await api("/api/users/block","POST",{userId:chatWith.id});
  me=r.user;store.set("nexcn.me",me);NX_DIALOG.toast(r.msg);renderBlockList();loadFeed();}
 catch(e){NX_DIALOG.toast(e.message);}};
$("chatReportBtn").onclick=async function(){
 if(!chatWith||chatWith.id==="assistant"){NX_DIALOG.toast("先点开一个会话再举报");return;}
 var reason=await NX_DIALOG.promptSheet("举报骚扰原因（管理员审核）：","私信骚扰");if(reason===null)return;
 try{var r=await api("/api/users/report","POST",{userId:chatWith.id,reason:reason,category:"harassment"});
  NX_DIALOG.toast(r.msg);}catch(e){NX_DIALOG.toast(e.message);}};
function switchMsgTab(k){
 msgTab=["dm","group","notify","system","fans","likes","comments","groupnotify"].indexOf(k)>=0?k:"dm";
 ["dm","group","notify","system","fans","likes","comments","groupnotify"].forEach(function(x){
  var pane=$("msgPane-"+x);if(pane)pane.hidden=x!==msgTab;});
 var sub=msgTab!=="dm";
 var sc=document.querySelector(".nx-msg-shortcuts");if(sc)sc.hidden=sub;
 var bn=$("msgNotifyBanner");if(bn&&sub)bn.hidden=true;
 var cp=$("nxChatPage");if(cp&&sub)cp.hidden=true;
 if(window.NX411&&window.NX411.closeChat&&sub)window.NX411.closeChat();
 if(msgTab==="group")loadGroupChats();
 if(["notify","system","fans","likes","comments","groupnotify"].indexOf(msgTab)>=0)loadNotifications();
 if(msgTab==="dm"){loadConversations();
  if(bn&&typeof refreshMsgBanner==="function")refreshMsgBanner();}
 refreshUnread();}
Array.prototype.forEach.call(document.querySelectorAll("[data-msg-back]"),function(btn){
 btn.onclick=function(){switchMsgTab(btn.dataset.msgBack||"dm");};});
Array.prototype.forEach.call(document.querySelectorAll("[data-msg-switch]"),function(btn){
 btn.onclick=function(){switchMsgTab(btn.dataset.msgSwitch);};});
async function loadNotifications(){
 try{var r=await api("/api/notifications/list","POST",{});
  function item(n){var canAccept=(n.type==="group_invite"||n.type==="groupchat_invite");
   var openable=n.updateNoticeVersion||n.postId;
   return "<div class='notifyitem"+(n.read?"":" unread")+(openable?" nx-notify-openable":"")+"'"+
    (openable?" data-notify-open='"+esc(n.id)+"' data-notify-post='"+esc(n.postId||"")+"' data-notify-version='"+esc(n.updateNoticeVersion||"")+"' role='button' tabindex='0' title='点开看详情'":"")+
    "><div>"+esc(n.text)+(openable?" <span class='nx-notify-detail'>查看详情 ›</span>":"")+"</div>"+
    "<div class='muted small'>"+timeAgo(n.at)+" · "+esc(n.type)+"</div>"+
    (canAccept?"<button type='button' data-notifyaccept='"+n.id+"'>接受邀请</button> ":"")+
    (n.read?"":"<button type='button' data-notifyread='"+n.id+"'>标为已读</button>")+"</div>";}
  var inter=r.notifications.filter(function(n){return n.type!=="system";});
  var sys=r.notifications.filter(function(n){return n.type==="system";});
  $("notifyList").innerHTML=inter.length?inter.map(item).join("")
   :"<p class='muted small'>暂无互动通知（赞/评/转发/关注/邀请会出现在这里）。</p>";
  $("systemList").innerHTML=sys.length?sys.map(item).join("")
   :"<p class='muted small'>暂无系统通知。</p>";
  var byType=function(types){return inter.filter(function(n){return types.indexOf(n.type)>=0;});};
  var fillPane=function(id,list,empty){var el=$(id);if(el)el.innerHTML=list.length?list.map(item).join("")
   :"<p class='muted' style='padding:48px 16px;text-align:center'>"+empty+"</p>";};
  fillPane("fansNotifyList",byType(["follow","fans","follow_back"]),"这里空空如也，有新粉丝关注你会出现在这里。");
  fillPane("likesNotifyList",inter.filter(function(n){
    return ["follow","fans","follow_back","comment","comment_reply","danmaku","group_invite","groupchat_invite","group"].indexOf(n.type)<0;}),
    "这里空空如也，点赞、收藏、转发会出现在这里。");
  fillPane("commentsNotifyList",byType(["comment","comment_reply","danmaku"]),"这里空空如也，评论和弹幕会出现在这里。");
  fillPane("groupNotifyList",byType(["group_invite","groupchat_invite","group","group_join"]),"这里空空如也，群邀请和群通知会出现在这里。");
  Array.prototype.forEach.call(document.querySelectorAll("[data-notify-open]"),function(el){
   el.onclick=async function(e){if(e.target.closest("button"))return;
    try{await api("/api/notifications/read","POST",{id:el.dataset.notifyOpen});}catch(err){}
    loadNotifications();refreshUnread();
    if(el.dataset.notifyVersion){showUpdateNotice(true);return;}
    if(el.dataset.notifyPost)openUserProfile("nexora-official");};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-notify-open]"),function(el){
   el.onclick=async function(e){if(e.target.closest("button"))return;
    try{await api("/api/notifications/read","POST",{id:el.dataset.notifyOpen});}catch(err){}
    loadNotifications();refreshUnread();
    if(el.dataset.notifyVersion){showUpdateNotice(true);return;}
    if(el.dataset.notifyPost)openUserProfile("nexora-official");};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-notifyread]"),function(btn){
   btn.onclick=async function(){await api("/api/notifications/read","POST",{id:btn.dataset.notifyread});
    loadNotifications();refreshUnread();};});
  Array.prototype.forEach.call(document.querySelectorAll("[data-notifyaccept]"),function(btn){
   btn.onclick=async function(){try{var rr=await api("/api/notifications/act","POST",
     {id:btn.dataset.notifyaccept,action:"accept"});NX_DIALOG.toast(rr.msg);
     loadNotifications();loadGroups();loadGroupChats();refreshUnread();}
    catch(e){NX_DIALOG.toast(e.message);}};});
 }catch(e){$("notifyList").innerHTML="<p class='muted'>"+esc(e.message)+"</p>";}}
$("notifyReadAll").onclick=async function(){
 await api("/api/notifications/read","POST",{});loadNotifications();refreshUnread();};
async function loadGroupChats(){
 try{var r=await api("/api/groupchats/list","POST",{});
  $("groupChatList").innerHTML=r.groupChats.length?r.groupChats.map(function(g){
   return "<button type='button' class='userrow nx-conv-row"+(groupChatWith&&groupChatWith.id===g.id?" active":"")+
    "' data-groupchat='"+g.id+"' data-name='"+esc(g.name)+"'>"+
    "<span class='nx-conv-avatar'><span class='avatar nx-group-avatar'>群</span></span>"+
    "<span class='nx-conv-main'><span class='nx-conv-name'>"+esc(g.name)+
    " <span class='muted small'>"+g.memberCount+"人</span></span>"+
    "<span class='nx-conv-preview'>"+esc(g.lastMessage||"群里打个招呼吧")+"</span></span>"+
    "<span class='nx-conv-side'><span class='nx-conv-time'>"+fmtClock(g.lastAt)+"</span>"+
    (g.unread?"<span class='nx-red-dot'></span>":"")+"</span></button>";}).join("")
   :"<p class='muted small'>暂无群聊，上面创建并勾选成员。</p>";
  Array.prototype.forEach.call(document.querySelectorAll("[data-groupchat]"),function(btn){
   btn.onclick=function(){groupChatWith={id:btn.dataset.groupchat,name:btn.dataset.name};
    $("groupChatTitle").textContent="👥 "+groupChatWith.name;
    loadGroupChats();loadGroupChatMessages();};});
 }catch(e){$("groupChatList").innerHTML="<p class='muted small'>"+esc(e.message)+"</p>";}}
async function loadGroupChatMessages(){if(!groupChatWith)return;
 try{var r=await api("/api/groupchats/messages","POST",{groupChatId:groupChatWith.id});
  $("groupChatBox").innerHTML=r.messages.length?r.messages.map(function(m){
   return "<div class='msg"+(me&&m.from===me.id?" me":"")+"'><b>"+esc(m.fromName)+"</b>"+badge(m.fromVerify)+
    "<div>"+esc(m.text)+"</div><div class='muted small'>"+timeAgo(m.at)+"</div></div>";}).join("")
   :"<p class='muted small'>群里打个招呼吧 👋</p>";
  $("groupChatBox").scrollTop=$("groupChatBox").scrollHeight;refreshUnread();
 }catch(e){$("groupChatBox").innerHTML="<p class='muted'>"+esc(e.message)+"</p>";}}
$("groupChatForm").onsubmit=async function(e){e.preventDefault();
 var memberIds=Array.prototype.slice.call(document.querySelectorAll("[data-gcmember]:checked"))
  .map(function(c){return c.dataset.gcmember;});
 try{var r=await api("/api/groupchats/create","POST",
   {name:$("groupChatName").value,memberIds:memberIds});
  $("groupChatName").value="";groupChatWith={id:r.groupChat.id,name:r.groupChat.name};
  $("groupChatTitle").textContent="👥 "+groupChatWith.name;
  loadGroupChats();loadGroupChatMessages();}
 catch(err){NX_DIALOG.toast(err.message);}};
$("groupChatSendForm").onsubmit=async function(e){e.preventDefault();
 if(!groupChatWith){NX_DIALOG.toast("先选择群聊");return;}
 var v=$("groupChatInput").value.trim();if(!v)return;
 try{await api("/api/groupchats/send","POST",{groupChatId:groupChatWith.id,text:v});
  $("groupChatInput").value="";loadGroupChatMessages();loadGroupChats();}
 catch(err){NX_DIALOG.toast(err.message);}};
if($("assistantQuick"))$("assistantQuick").innerHTML=window.NEXORA_ASSISTANT.quick.map(function(q){
  return "<button type='button' data-quick='"+esc(q)+"'>"+esc(q)+"</button>";}).join("");
Array.prototype.forEach.call(document.querySelectorAll("[data-quick]"),function(btn){
  btn.onclick=async function(){
    chatWith={id:"assistant",name:window.NEXORA_ASSISTANT.name,avatar:"",username:"nexoraAssistant",status:"在线 · 官方AI助理，有应必答"};
    $("chatTitle").textContent="💬 "+chatWith.name;loadUsers();
    try{await api("/api/assistant/ask","POST",{text:btn.dataset.quick});}catch(e){NX_DIALOG.toast(e.message);}
    loadChat();};});

/* ---------- explore: search / travel / safety ---------- */
function engine(){if(enginePref!=="auto")return enginePref;
 return "baidu";} // 中国版默认百度
function renderEngine(){$("engineToggle").textContent="搜索引擎："+
 (enginePref==="auto"?"自动（百度）":(enginePref==="baidu"?"百度":"谷歌"));
 $("geoNote").textContent=geo?("IP地区："+[geo.country,geo.region,geo.city].filter(Boolean).join(" ")+"（大致）"):"正在检测地区…";}
$("engineToggle").onclick=function(){
 enginePref=enginePref==="auto"?"baidu":(enginePref==="baidu"?"google":"auto");
 store.set("nexcn.engine",enginePref);renderEngine();};
$("webSearchForm").onsubmit=function(e){e.preventDefault();
 var q=$("webSearchInput").value.trim();if(!q)return;
 window.open(engine()==="baidu"?"https://www.baidu.com/s?wd="+encodeURIComponent(q)
   :"https://www.google.com/search?q="+encodeURIComponent(q),"_blank");};
function level(v){return v<25?["低","#4ade80"]:v<50?["中","#facc15"]:v<75?["高","#fb923c"]:["极高","#f87171"];}
function renderSafety(list){
 $("safetyList").innerHTML=list.map(function(s){var w=level(s.war),c=level(s.crime);
  return "<div class='safety'><b>"+esc(s.place)+"</b>"+
   "<span>战争 <b style='color:"+w[1]+"'>"+s.war+" ("+w[0]+")</b></span>"+
   "<span>犯罪 <b style='color:"+c[1]+"'>"+s.crime+" ("+c[0]+")</b></span>"+
   "<div class='muted small'>"+esc(s.note)+"</div></div>";}).join("")||"<p class='muted'>未找到。</p>";}
$("safetyForm").onsubmit=function(e){e.preventDefault();var q=$("safetyInput").value.trim();
 renderSafety(window.APP_DATA.safety.filter(function(s){return !q||s.place.indexOf(q)>=0;}));};
$("travelList").innerHTML=window.APP_DATA.travel.map(function(t){
 return "<div class='group'><div><b>"+esc(t.city)+"</b> <span class='muted small'>Best: "+esc(t.season)+"</span>"+
 "<div class='muted small'>"+esc(t.tip)+"</div></div></div>";}).join("");
renderSafety(window.APP_DATA.safety);
var searchSort="all",searchCache=null,guessTab="guess";
var searchFilter={sort:"all",time:"all",duration:"all",scope:"all",localOnly:false};
function searchHistory(){return store.get("nexcn.searchHistory",[])||[];}
function pushSearchHistory(q){q=String(q||"").trim();if(!q)return;
 var h=searchHistory().filter(function(x){return x!==q;});h.unshift(q);
 store.set("nexcn.searchHistory",h.slice(0,30));}
function waterfallCard(p){
 var cover=(p.images&&p.images[0])||p.cover||"";
 if(cover.indexOf("assets/pack/img/")>=0||cover.indexOf("logo-nexora")>=0)cover="";
 var coverCls="";
 var kind=p.type==="video"?"▷":(p.type==="image"?"▦":"▤");
 return "<article class='nx-water-card'>"+
  "<button type='button' class='nx-water-cover' data-waterpost='"+esc(p.id)+"'>"+
  (p.type==="video"&&p.videoUrl&&V3.isDirectVideo(p.videoUrl)
    ?"<video muted playsinline preload='metadata'"+(cover?" poster='"+esc(cover)+"'":"")+" src='"+esc(p.videoUrl)+"#t=0.5'></video>"
    :(cover?"<img loading='lazy' src='"+esc(cover)+"' alt='封面'>":"<span class='nx-tile-ph'>"+esc(p.title||"作品")+"</span>"))+
  "<span class='nx-water-kind'>"+kind+"</span>"+
  (p.type==="video"?"<span class='nx-water-dur'>视频</span>":"")+"</button>"+
  "<div class='nx-water-title'>"+esc(p.title||p.text||"")+"</div>"+
  "<div class='nx-water-meta'><button type='button' class='nx-water-author' data-openuser='"+esc(p.authorId)+"'>"+
  "<span class='avatar'>"+esc(String(p.author||"奈").slice(0,1))+"</span>"+esc(p.author)+"</button>"+
  "<span>"+likeIcon(false)+" "+fmtCount(likeCount(p))+"</span></div>"+
  "<div class='nx-water-date'>"+new Date(p.at).toLocaleDateString()+"</div></article>";}
function recordWatch(x){try{var h=JSON.parse(localStorage.getItem("nexcn.watchHistory")||"[]");
 h=h.filter(function(r){return r.id!==x.id;});
 h.unshift({id:x.id,title:x.title||x.text||"作品",author:x.author||"",at:Date.now()});
 localStorage.setItem("nexcn.watchHistory",JSON.stringify(h.slice(0,200)));}catch(e){}}
function openVideoDetail(x,fromProfile){recordWatch(x);
 /* v4.17.9 自己作品页抖音样式:全屏视频/右栏/底部作者日期文案位置/浏览量/公开状态 */
 var old=document.getElementById("nxVideoDetail");if(old)old.remove();
 var wrap=document.createElement("div");wrap.id="nxVideoDetail";wrap.className="nx-video-detail nx-vd9";
 var cover=(x.images&&x.images[0])||x.cover||"";
 var isVideo=x.type==="video"&&x.videoUrl&&V3.isDirectVideo(x.videoUrl);
 var authorName=x.author||(profileCache&&profileCache.user&&x.authorId===profileCache.user.id?profileCache.user.name:"")||(me&&x.authorId===me.id?me.name:"奈索拉用户");
 var authorAvatar=x.authorAvatar||(profileCache&&profileCache.user&&x.authorId===profileCache.user.id?profileCache.user.avatar:"")||(me&&x.authorId===me.id?me.avatar:"")||"";
 var liked=!!(me&&(x.likes||[]).indexOf(me.id)>=0);
 var dateStr=x.at?new Date(x.at).toLocaleDateString("zh-CN",{year:"numeric",month:"2-digit",day:"2-digit"}).replace(/\//g,"-"):"";
 var loc=x.location||x.city||"";
 var vis=x.visibility==="private"?"仅自己可见":(x.visibility==="followers"?"粉丝可见":"公开");
 var caption=x.text||x.title||"";
 wrap.innerHTML=
  (cover?"<img class='nx-vd9-bg' src='"+esc(cover)+"' alt=''>":"")+
  (isVideo?"<video class='nx-vd-video nx-vd9-media' loop playsinline autoplay poster='"+esc(cover)+"' src='"+esc(x.videoUrl)+"'></video>"
    :(cover?"<img class='nx-vd-video nx-vd9-media' src='"+esc(cover)+"' alt='作品'>"
      :"<div class='nx-vd9-media nx-vd9-text'>"+esc(caption)+"</div>"))+
  "<div class='nx-vd9-shade'></div>"+
  "<button type='button' class='nx-vd-back' aria-label='返回'>‹</button>"+
  "<div class='nx-vd9-rail'>"+
   "<span class='nx-rail-avatar-wrap'><button type='button' class='nx-rail-avatar' data-openuser='"+esc(x.authorId||"")+"' aria-label='查看主页'>"+
     avatarHtml({name:authorName,avatar:authorAvatar})+"</button></span>"+
   "<button type='button' data-vd9-like aria-label='点赞'>"+railIcon("heart",liked,"nx-like-icon")+"<span data-vd9-likecount>"+fmtCount(likeCount(x))+"</span></button>"+
   "<button type='button' data-vd9-comment aria-label='评论'>"+railIcon("comment",false,"nx-comment-rail")+"<span>"+fmtCount(commentCount(x))+"</span></button>"+
   "<button type='button' data-vd9-collect aria-label='收藏'>"+railIcon("star",x.collected,"nx-collect-icon")+"<span data-vd9-collectcount>"+fmtCount((x.collects||[]).length+(x.collectBoost||0))+"</span></button>"+
   "<button type='button' data-vd9-more aria-label='更多'><span class='nx-vd9-dots'>•••</span><span>更多</span></button>"+
   "<button type='button' class='nx-disc' data-vd9-disc aria-label='拍同款'>"+(window.NX46?window.NX46.icon("disc"):"拍同款")+"<span>拍同款</span></button>"+
  "</div>"+
  "<div class='nx-vd9-bottom'>"+
   "<div class='nx-vd9-author-row'>"+avatarHtml({name:authorName,avatar:authorAvatar},34)+
    "<span class='nx-vd9-author-card'><button type='button' class='nx-vd-author' data-openuser='"+esc(x.authorId||"")+"'>"+esc(authorName)+"</button>"+
    (dateStr?"<span class='nx-vd9-date'> · "+esc(dateStr)+"</span>":"")+
    "<span class='nx-vd9-caption'>"+esc(caption)+"</span>"+
    (loc?"<span class='nx-vd9-loc'>📍 "+esc(loc)+"</span>":"")+"</span></div>"+
   "<div class='nx-vd9-progress'><i></i></div>"+
   "<div class='nx-vd9-foot'><span>▶ "+fmtCount(x.views||0)+"浏览</span>"+
    "<span class='nx-vd9-vis'>"+esc(vis)+"</span></div>"+
  "</div>"+
  "<div class='nx-vd9-menu' hidden>"+
   "<button type='button' data-vd9-share>分享</button>"+
   "<button type='button' data-vd9-copy>复制文案</button>"+
   (me&&x.authorId===me.id?"<button type='button' data-vd9-vis>可见范围："+esc(vis)+"</button>"+
    "<button type='button' class='danger' data-vd9-delete>删除作品</button>":"")+
   "<button type='button' data-vd9-close>取消</button></div>";
 document.body.appendChild(wrap);
 var v=wrap.querySelector("video");
 if(v){v.muted=false;v.volume=1;v.play().catch(function(){v.muted=true;v.play().catch(function(){});});
  var bar=wrap.querySelector(".nx-vd9-progress i");
  v.addEventListener("timeupdate",function(){if(bar&&v.duration)bar.style.transform="scaleX("+(v.currentTime/v.duration)+")";});
  wrap.addEventListener("click",function(e){
   if(e.target.closest("button,a,.nx-vd9-menu"))return;
   if(v.paused)v.play().catch(function(){});else v.pause();});}
 function close(){if(v)v.pause();wrap.remove();}
 wrap.querySelector(".nx-vd-back").onclick=close;
 wrap.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-openuser]");
  if(b&&b.dataset.openuser){close();openUserProfile(b.dataset.openuser);}});
 var menu=wrap.querySelector(".nx-vd9-menu");
 wrap.querySelector("[data-vd9-more]").onclick=function(){menu.hidden=!menu.hidden;};
 wrap.querySelector("[data-vd9-close]").onclick=function(){menu.hidden=true;};
 wrap.querySelector("[data-vd9-share]").onclick=function(){menu.hidden=true;
  if(window.NX415X)window.NX415X.openShare(x);
  else if(window.NX_TOAST)window.NX_TOAST("分享文案已准备好");};
 wrap.querySelector("[data-vd9-copy]").onclick=function(){menu.hidden=true;
  try{navigator.clipboard.writeText(caption);}catch(e){}
  if(window.NX_TOAST)window.NX_TOAST("文案已复制");};
 var delBtn=wrap.querySelector("[data-vd9-delete]");
 if(delBtn)delBtn.onclick=async function(){
  if(window.NX_DIALOG&&!(await NX_DIALOG.confirmSheet("删除这条作品？",{danger:true})))return;
  try{await api("/api/posts/delete","POST",{postId:x.id});close();loadProfile();
   if(window.NX_TOAST)window.NX_TOAST("作品已删除");}
  catch(e){if(window.NX_DIALOG)NX_DIALOG.toast(e.message||"删除失败");}};
 var visBtn=wrap.querySelector("[data-vd9-vis]");
 if(visBtn)visBtn.onclick=async function(){
  var next=x.visibility==="private"?"public":"private";
  try{var r=await api("/api/posts/visibility","POST",{postId:x.id,visibility:next});
   x.visibility=(r&&r.post&&r.post.visibility)||next;
   wrap.querySelector(".nx-vd9-vis").textContent=x.visibility==="private"?"仅自己可见":"公开";
   visBtn.textContent="可见范围："+(x.visibility==="private"?"仅自己可见":"公开");menu.hidden=true;
   if(window.NX_TOAST)window.NX_TOAST("可见范围已更新");}
  catch(e){if(window.NX_DIALOG)NX_DIALOG.toast(e.message||"设置失败");}};
 wrap.querySelector("[data-vd9-like]").onclick=async function(){
  var icon=wrap.querySelector(".nx-like-icon"),cnt=wrap.querySelector("[data-vd9-likecount]");
  var wasOn=icon&&icon.classList.contains("on");
  try{var r=await api("/api/posts/like","POST",{postId:x.id});
   if(icon)icon.classList.toggle("on",!wasOn);
   if(r&&r.post){Object.assign(x,r.post);if(cnt)cnt.textContent=fmtCount(likeCount(x));}}
  catch(e){if(window.NX_DIALOG)NX_DIALOG.toast(e.message||"登录后可点赞");}};
 wrap.querySelector("[data-vd9-collect]").onclick=async function(){
  var icon=wrap.querySelector(".nx-collect-icon"),cnt=wrap.querySelector("[data-vd9-collectcount]");
  var wasOn=icon&&icon.classList.contains("on");
  try{var r=await api("/api/posts/collect","POST",{postId:x.id});
   if(icon)icon.classList.toggle("on",!wasOn);
   if(r&&r.post){Object.assign(x,r.post);if(cnt)cnt.textContent=fmtCount((x.collects||[]).length+(x.collectBoost||0));}}
  catch(e){if(window.NX_DIALOG)NX_DIALOG.toast(e.message||"登录后可收藏");}};
 wrap.querySelector("[data-vd9-comment]").onclick=function(){
  if(window.NX46)window.NX46.openComments(x);};
 wrap.querySelector("[data-vd9-disc]").onclick=function(){
  close();var cam=document.querySelector('#tabs [data-tab="publish"],[data-tab="camera"]');
  if(cam)cam.click();else if(window.NX_TOAST)window.NX_TOAST("拍同款：点底部摄像机发布你的版本");};
 /* 真实用户作品:打开即结算推流浏览/赞/评论并刷新显示 */
 try{api("/api/posts/view","POST",{postId:x.id}).then(function(r){
  if(r&&r.post){Object.assign(x,r.post);
   var foot=wrap.querySelector(".nx-vd9-foot span");
   if(foot)foot.textContent="▶ "+fmtCount(x.views||0)+"浏览";
   var lc=wrap.querySelector("[data-vd9-likecount]");if(lc)lc.textContent=fmtCount(likeCount(x));
  }}).catch(function(){});}catch(e){}
}
function bindWaterCards(root,posts){
 Array.prototype.forEach.call((root||document).querySelectorAll("[data-waterpost]"),function(btn){
  btn.onclick=function(){
   var x=(posts||[]).filter(function(y){return y.id===btn.dataset.waterpost;})[0];
   if(x)openVideoDetail(x);
  };});}
function renderSearchHistory(){
 var box=$("searchHistoryBox");if(!box)return;
 var h=searchHistory();
 if(!h.length){box.innerHTML="";return;}
 var expanded=box.dataset.expanded==="1";
 var show=expanded?h:h.slice(0,6);
 box.innerHTML="<div class='nx-history-grid'>"+show.map(function(q){
   return "<button type='button' data-history='"+esc(q)+"'>"+esc(q)+"</button>";}).join("")+
  (h.length>6?"<button type='button' class='nx-history-more' data-history-more='1'>"+
    (expanded?"收起历史 ⌃":"展开更多历史 ⌄")+"</button>":"")+
  "<button type='button' class='nx-history-trash' data-history-clear='1' aria-label='清空搜索历史'>🗑</button></div>";
 Array.prototype.forEach.call(box.querySelectorAll("[data-history]"),function(b){
  b.onclick=function(){$("siteSearchInput").value=b.dataset.history;runSiteSearch();};});
 var more=box.querySelector("[data-history-more]");
 if(more)more.onclick=function(){box.dataset.expanded=expanded?"":"1";renderSearchHistory();};
 var trash=box.querySelector("[data-history-clear]");
 if(trash)trash.onclick=function(){store.set("nexcn.searchHistory",[]);renderSearchHistory();
  if(window.NX_TOAST)window.NX_TOAST("搜索历史已清空");};}
async function loadSearchHome(){
 renderSearchHistory();
 try{var h=await api("/api/hot?category=china");
  var bd=await baiduHot(h.baidu);
  var topics=(bd&&bd.items&&bd.items.length?bd.items.map(function(t){return t.word;})
   :((h.current&&h.current.topics)||h.topics||[]).map(function(t){return t.topic;}));
  var words=topics.concat(["奈索拉","热搜","旅行","美食","天气","城市","摄影","音乐","科技","生活"])
   .filter(function(x,i,a){return x&&a.indexOf(x)===i;}).slice(0,10);
  $("searchHotWords").innerHTML="<div class='nx-hotwords-grid'>"+words.map(function(w,i){
    return "<button type='button' data-hotword='"+esc(w)+"'"+(i<2?" class='hot'":"")+">"+esc(w)+"</button>";}).join("")+"</div>";
  Array.prototype.forEach.call($("searchHotWords").querySelectorAll("[data-hotword]"),function(b){
   b.onclick=function(){$("siteSearchInput").value=b.dataset.hotword;runSiteSearch();};});
 }catch(e){}
 renderGuess();}
async function renderGuess(){
 var box=$("guessBox");if(!box)return;
 if(guessTab==="groupbuy"){
  box.innerHTML="<p class='nx-empty-note'>团购榜敬请期待，正在开发中。先看看猜你想看与奈索拉热榜。</p>";return;}
 if(guessTab==="live"){box.innerHTML="";return;}
 if(guessTab==="hot"||guessTab==="city"){
  try{var h=await api("/api/hot?category="+(guessTab==="city"?"region":"china"));
   var cur=h.current||{};
   if(guessTab==="city"&&cur.regions&&cur.regions.length){
    box.innerHTML=
     "<div class='nx-rank-list'>"+cur.regions.map(function(r){
      return "<button type='button' data-rankword='"+esc(r.city)+"'><b>"+r.rank+"</b><span>"+
       esc(r.city)+"</span><span class='muted'>"+r.posts+" 条 · 🔥"+r.heat+"</span></button>";}).join("")+"</div>";
   }else{
    var topics=cur.topics||h.topics||[];
    box.innerHTML=topics.length?"<div class='nx-rank-list'>"+topics.map(function(t){
      return "<button type='button' data-rankword='"+esc(t.topic)+"'><b>"+t.rank+"</b><span>#"+
       esc(t.topic)+"</span><span class='muted'>"+t.posts+" 条 · 🔥"+t.heat+"</span></button>";}).join("")+"</div>"
     :"<p class='nx-empty-note'>暂无热榜话题，发带话题的动态即可上榜。</p>";}
   Array.prototype.forEach.call(box.querySelectorAll("[data-rankword]"),function(b){
    b.onclick=function(){$("siteSearchInput").value=b.dataset.rankword;runSiteSearch();};});
  }catch(e){box.innerHTML="<p class='nx-empty-note'>热榜加载失败："+esc(e.message)+"</p>";}
  return;}
 try{var r=await api("/api/search?q=&type=all");
  var posts=(r.videos||[]).concat(r.posts||[]).slice(0,20);
  box.innerHTML=(window.NX46&&window.NX46.externalEntryHtml?window.NX46.externalEntryHtml():"")+
   (posts.length?"<div class='nx-waterfall'>"+posts.map(waterfallCard).join("")+"</div>"
   :"<p class='nx-empty-note'>暂无推荐内容，去发布第一条动态吧。</p>");
  bindWaterCards(box,posts);
 }catch(e){box.innerHTML="<p class='nx-empty-note'>加载失败："+esc(e.message)+"</p>";}}
function exitSearchResults(){
 $("nxSearchResultsWrap").hidden=true;$("nxSearchHome").hidden=false;
 document.body.classList.remove("nx-searching");
 Array.prototype.forEach.call(
  document.querySelectorAll("#page-explore > section"),function(sec){
   if(sec.dataset.searchHidden){sec.hidden=false;delete sec.dataset.searchHidden;}});
 $("nxSearchHome").hidden=false;}
function showSearchResults(q){
 $("nxSearchHome").hidden=true;$("nxSearchResultsWrap").hidden=false;
 document.body.classList.add("nx-searching");
 Array.prototype.forEach.call(
  document.querySelectorAll("#page-explore > section"),function(sec){
   if(sec.id!=="nxSearchResultsWrap")sec.dataset.searchHidden="1",sec.hidden=true;});
 $("siteSearchInput2").value=q;$("siteSearchInput").value=q;
 if(window.scrollTo)window.scrollTo(0,0);}
async function runSiteSearch(){
 var q=($("siteSearchInput2").value||$("siteSearchInput").value||"").trim();
 if(!q){exitSearchResults();loadSearchHome();return;}
 pushSearchHistory(q);showSearchResults(q);
 $("siteSearchResults").innerHTML="<p class='nx-empty-note'>搜索中…</p>";
 try{var r=await api("/api/search?q="+encodeURIComponent(q)+"&type=all");
  searchCache=r;renderSearchResults();
 }catch(e){$("siteSearchResults").innerHTML="<p class='nx-empty-note'>搜索失败："+esc(e.message)+"</p>";}}
function renderSearchResults(){
 var r=searchCache;if(!r)return;
 function sorted(list){
  var f=Object.assign({},searchFilter,{sort:searchSort});
  var city=(window.NX_LOCATION&&window.NX_LOCATION.state&&
    window.NX_LOCATION.state.city)||"";
  if(window.NX415X&&window.NX415X.filterSearchResults)
   return window.NX415X.filterSearchResults(list||[],f,{
     now:Date.now(),followingIds:(me&&me.following)||[],
     viewedIds:Object.keys(viewedPosts||{}),city:city});
  return (list||[]).slice();}
 var posts=sorted(r.posts),videos=sorted(r.videos);
 var html="";
 if(searchType==="goods"){
  html="<p class='nx-empty-note'>商品搜索敬请期待，正在开发中。先看看综合结果。</p>";
 }else if(searchType==="live"){
  html="<p class='nx-empty-note'>直播精选只推应用内内容，去发现页热榜或推荐里看吧。</p>";
 }else if(searchType==="users"){
  html=(r.users||[]).length?"<div class='nx-search-users'>"+r.users.map(function(u){
    return "<div class='nx-search-user'><button type='button' class='nx-search-user-main' data-openuser='"+esc(u.id)+"'>"+
     avatarHtml(u,52)+"<span><b>"+esc(u.name)+"</b>"+badge(u.verify)+
     "<span class='muted small'>粉丝指数 "+fmtCount(u.followers||0)+" · 奈索拉号："+esc(u.username||"")+"</span>"+
     "<span class='muted small'>"+esc(u.bio||"")+"</span></span></button>"+
     (me&&u.id!==me.id?(u.followLock?"<button type='button' class='nx-follow-red nx-follow-locked' disabled>禁止关注</button>":"<button type='button' class='nx-follow-red' data-sfollow='"+u.id+"'>关注</button>"):"")+"</div>";}).join("")+"</div>"
   :"<p class='nx-empty-note'>无用户结果，换个关键词试试。</p>";
 }else if(searchType==="music"){
  var musicPosts=sorted(videos.concat(posts)).filter(function(x){
    return x.music||/音乐|歌曲|原声/.test((x.topic||"")+(x.text||""));});
  html=musicPosts.length?"<div class='nx-waterfall'>"+musicPosts.map(waterfallCard).join("")+"</div>"
   :"<p class='nx-empty-note'>暂无音乐结果，换个关键词或去综合里看看。</p>";
  $("siteSearchResults").innerHTML=html;
  bindWaterCards($("siteSearchResults"),musicPosts);
  bindSearchResultButtons();return;
 }else if(searchType==="topics"){
  html=(r.topics||[]).length?"<div class='nx-rank-list'>"+r.topics.map(function(t){
    return "<button type='button' data-topic='"+esc(t.name)+"'><b>#</b><span>"+esc(t.name)+
     "</span><span class='muted'>"+esc(t.intro||"")+" · "+t.posts+" 条</span></button>";}).join("")+"</div>"
   :"<p class='nx-empty-note'>无话题结果。</p>";
 }else if(searchType==="groups"){
  html=(r.groups||[]).length?"<div class='nx-search-users'>"+r.groups.map(function(g){
    return "<div class='nx-search-user'><span class='nx-search-user-main'><span class='avatar nx-group-avatar'>群</span>"+
     "<span><b>"+esc(g.name)+"</b><span class='muted small'>"+esc(g.desc||"")+" · "+g.memberCount+" 位成员</span></span></span>"+
     "<button type='button' class='nx-follow-red' data-sjoin='"+g.id+"'>"+(g.joined?"已加入":"加入")+"</button></div>";}).join("")+"</div>"
   :"<p class='nx-empty-note'>无社区结果。</p>";
 }else{
  var cards=searchType==="videos"?videos:sorted(videos.concat(posts));
  var userStrip=(searchType==="all"&&(r.users||[]).length)
   ?"<div class='nx-search-users'>"+r.users.slice(0,3).map(function(u){
     return "<div class='nx-search-user'><button type='button' class='nx-search-user-main' data-openuser='"+esc(u.id)+"'>"+
      avatarHtml(u,46)+"<span><b>"+esc(u.name)+"</b>"+badge(u.verify)+
      "<span class='muted small'>粉丝指数 "+fmtCount(u.followers||0)+" · 奈索拉号："+esc(u.username||"")+"</span></span></button>"+
      (me&&u.id!==me.id?(u.followLock?"<button type='button' class='nx-follow-red nx-follow-locked' disabled>禁止关注</button>":"<button type='button' class='nx-follow-red' data-sfollow='"+u.id+"'>关注</button>"):"")+"</div>";}).join("")+"</div>":"";
  html=userStrip+(cards.length?"<div class='nx-waterfall'>"+cards.map(waterfallCard).join("")+"</div>"
   :"<p class='nx-empty-note'>无结果，换个关键词试试。</p>");
  $("siteSearchResults").innerHTML=html;
  bindWaterCards($("siteSearchResults"),cards);
  bindSearchResultButtons();return;}
 $("siteSearchResults").innerHTML=html;
 bindSearchResultButtons();}
function openSearchFilter(){
 var page=document.getElementById("nxSearchFilterPage");
 if(!page){page=document.createElement("div");page.id="nxSearchFilterPage";
  page.className="nx-creator-page";document.body.appendChild(page);}
 page.hidden=false;
 function group(title,key,opts){
  return "<section class='nx-creator-card'><h3>"+title+"</h3><div class='nx-filter-chips'>"+
   opts.map(function(o){return "<button type='button' data-fkey='"+key+
     "' data-fval='"+o[0]+"' class='"+(String(searchFilter[key])===String(o[0])?"active":"")+
     "'>"+o[1]+"</button>";}).join("")+"</div></section>";}
 page.innerHTML="<div class='nx-creator-head'><button type='button' id='nxFilterBack'>‹</button>"+
  "<b>搜索筛选</b><span></span></div>"+
  group("排序","sort",[["all","综合"],["latest","最新"],["likes","最多点赞"],
    ["comments","最多评论"],["collects","最多收藏"]])+
  group("发布时间","time",[["all","不限"],["day","一天内"],["week","一周内"],
    ["halfyear","半年内"]])+
  group("视频时长","duration",[["all","不限"],["short","1分钟内"],
    ["mid","1-5分钟"],["long","5分钟以上"]])+
  group("搜索范围","scope",[["all","全部"],["following","关注的人"],
    ["viewed","最近看过"],["unviewed","还未看过"]])+
  group("位置距离","localOnly",[["false","不限"],["true","同城"]])+
  "<div class='nx-filter-actions'><button type='button' id='nxFilterReset'>重置</button>"+
  "<button type='button' id='nxFilterApply' class='nx-filter-apply'>查看结果</button></div>";
 page.querySelectorAll("[data-fkey]").forEach(function(b){
  b.onclick=function(){var k=b.dataset.fkey,v=b.dataset.fval;
   searchFilter[k]=k==="localOnly"?(v==="true"):v;
   if(k==="sort")searchSort=v;
   page.querySelectorAll("[data-fkey='"+k+"']").forEach(function(x){
     x.classList.toggle("active",x===b);});};});
 $("nxFilterBack").onclick=function(){page.hidden=true;};
 $("nxFilterReset").onclick=function(){
   searchFilter={sort:"all",time:"all",duration:"all",scope:"all",localOnly:false};
   searchSort="all";openSearchFilter();};
 $("nxFilterApply").onclick=function(){page.hidden=true;
   document.querySelectorAll("[data-ssort]").forEach(function(x){
     x.classList.toggle("active",x.dataset.ssort===searchSort);});
   if(searchCache)renderSearchResults();};
 page.scrollTop=0;
}
window.NX_SEARCH_FILTER={open:openSearchFilter,get:function(){return searchFilter;}};
function bindSearchResultButtons(){
 Array.prototype.forEach.call(document.querySelectorAll("[data-sfollow]"),function(btn){
  btn.onclick=async function(){try{var rr=await api("/api/users/follow","POST",{userId:btn.dataset.sfollow});
    if(rr.user){me=rr.user;store.set("nexcn.me",me);renderMe();}
    btn.textContent=rr.following?"已关注":"关注";}catch(e){NX_DIALOG.toast(e.message);}};});
 Array.prototype.forEach.call(document.querySelectorAll("[data-sjoin]"),function(btn){
  btn.onclick=async function(){await api("/api/groups/join","POST",{groupId:btn.dataset.sjoin});
   runSiteSearch();loadGroups();};});
 bindTopicButtons($("siteSearchResults"));}
$("siteSearchForm").onsubmit=function(e){e.preventDefault();
 $("siteSearchInput2").value=$("siteSearchInput").value;runSiteSearch();};
$("siteSearchForm2").onsubmit=function(e){e.preventDefault();
 $("siteSearchInput").value=$("siteSearchInput2").value;runSiteSearch();};
Array.prototype.forEach.call(document.querySelectorAll("[data-stype]"),function(btn){
 btn.onclick=function(){searchType=btn.dataset.stype;
  Array.prototype.forEach.call(document.querySelectorAll("[data-stype]"),function(b){
   b.classList.toggle("active",b===btn);});
  if(searchCache)renderSearchResults();};});
Array.prototype.forEach.call(document.querySelectorAll("[data-ssort]"),function(btn){
 btn.onclick=function(){searchSort=btn.dataset.ssort;searchFilter.sort=searchSort;
  Array.prototype.forEach.call(document.querySelectorAll("[data-ssort]"),function(b){
   b.classList.toggle("active",b===btn);});
  if(searchCache)renderSearchResults();};});
Array.prototype.forEach.call(document.querySelectorAll("[data-guesstab]"),function(btn){
 btn.onclick=function(){guessTab=btn.dataset.guesstab;
  Array.prototype.forEach.call(document.querySelectorAll("[data-guesstab]"),function(b){
   b.classList.toggle("active",b===btn);});
  renderGuess();};});
document.addEventListener("click",function(e){
 var b=e.target.closest("[data-search-action]");if(!b)return;
 var a=b.dataset.searchAction;
 if(a==="back"){var home=document.querySelector('#tabs [data-tab="feed"]');if(home)home.click();}
 else if(a==="back-results"){exitSearchResults();loadSearchHome();}
 else if(a==="clear"){$("siteSearchInput2").value="";$("siteSearchInput").value="";$("siteSearchInput2").focus();}
 else if(a==="camera"){if(window.NX_TOAST)window.NX_TOAST("拍照搜索这里空空如也，先用文字搜索");}
 else if(a==="filter"){openSearchFilter();}
});
if($("webSearchBtn"))$("webSearchBtn").onclick=function(){
 var q=$("siteSearchInput").value.trim();if(!q){$("siteSearchInput").focus();return;}
 $("webSearchInput").value=q;
 window.open(engine()==="baidu"?"https://www.baidu.com/s?wd="+encodeURIComponent(q)
   :"https://www.google.com/search?q="+encodeURIComponent(q),"_blank");};
if($("aiAskBtn"))$("aiAskBtn").onclick=function(){
 var q=$("siteSearchInput2").value.trim();
 var chat=document.querySelector('#tabs [data-tab="chat"]');if(chat)chat.click();
 chatWith={id:"assistant",name:window.NEXORA_ASSISTANT.name,avatar:"",username:"nexoraAssistant",status:"在线 · 官方AI助理，有应必答"};
 $("chatTitle").textContent="💬 "+chatWith.name;loadUsers();loadChat();
 if(q)$("chatInput").value="关于「"+q+"」，我想继续追问：";
 setTimeout(function(){$("chatInput").focus();},80);};

/* ---------- 热榜（每小时整点快照） ---------- */
function trendIcon(t){return t==="up"?"🔺":t==="down"?"🔻":t==="new"?"🆕":"➖";}
function renderHotCategories(){
 var html=V3.HOT_CATEGORIES.map(function(c){
  return "<button type='button' data-hotcat='"+c.key+"'"+
   (c.key===hotCategory?" class='active'":"")+">"+esc(c.label)+"</button>";}).join("");
 if($("hotCategories"))$("hotCategories").innerHTML=html;
 if($("hotCategories2"))$("hotCategories2").innerHTML=html;
 Array.prototype.forEach.call(document.querySelectorAll("[data-hotcat]"),function(btn){
  btn.onclick=function(){hotCategory=btn.dataset.hotcat;renderHotCategories();loadHot();};});}
var hotBaiduCache=null,hotBaiduAt=0,hotBingCache=null,hotBingAt=0;
var HOT_TTL=45000; // 热搜随时跟着变：45秒缓存，页面每分钟自动刷新时必重新拉百度/必应
async function baiduHot(serverVal){
 if(serverVal&&serverVal.items&&serverVal.items.length){
  hotBaiduCache=serverVal;hotBaiduAt=Date.now();return serverVal;}
 if(hotBaiduCache&&Date.now()-hotBaiduAt<HOT_TTL)return hotBaiduCache;
 if(!window.NX415X)return hotBaiduCache;
 var v=await window.NX415X.fetchBaidu().catch(function(){return null;});
 if(v){hotBaiduCache=v;hotBaiduAt=Date.now();}
 return v||hotBaiduCache;}
async function bingHot(serverVal){
 if(serverVal&&serverVal.items&&serverVal.items.length){
  hotBingCache=serverVal;hotBingAt=Date.now();return serverVal;}
 if(hotBingCache&&Date.now()-hotBingAt<HOT_TTL)return hotBingCache;
 if(!window.NX415X)return hotBingCache;
 var v=await window.NX415X.fetchBing().catch(function(){return null;});
 if(v){hotBingCache=v;hotBingAt=Date.now();}
 return v||hotBingCache;}
async function loadHot(){renderHotCategories();
 try{var h=await api("/api/hot?category="+hotCategory);
  var realtime=h.realtime||null;
  if(!realtime&&window.NX415X){
   try{var pr=await api("/api/posts?sort=recommend");
    realtime=window.NX415X.computeRealtime(pr.posts||[],Date.now(),{});}catch(e){}
  }
  // 国内榜跟百度热搜，全球榜跟必应热榜；取不到站内热度兜底
  var baidu=hotCategory==="global"?null:await baiduHot(h.baidu);
  var bing=hotCategory==="global"?await bingHot(h.bing):null;
  var html=window.NX415X?window.NX415X.hotBoardHtml(
    {realtime:realtime,baidu:baidu,bing:bing,category:hotCategory,
     snapshotNote:h.snapshotNote||""})
   :"<p class='muted small'>热榜加载中…</p>";
  if($("hotList"))$("hotList").innerHTML=html;
  if($("trending"))$("trending").innerHTML=html;
  bindTopicButtons($("hotList"));bindTopicButtons($("trending"));
 }catch(e){if($("hotList"))$("hotList").innerHTML="<p class='muted'>热榜加载失败："+esc(e.message)+"</p>";}}
async function openTopic(name){
 var card=$("topicCard");if(!card)return;
 if($("page-feed").hidden){var fb=document.querySelector('#tabs [data-tab="feed"]');if(fb)fb.click();}
 card.hidden=false;$("topicTitle").textContent="#"+name;
 $("topicBox").innerHTML="<p class='muted'>话题加载中…</p>";
 card.scrollIntoView({behavior:"smooth",block:"start"});
 try{var r=await api("/api/topics/detail","POST",{name:name});var t=r.topic;
  var catLabel=(V3.HOT_CATEGORIES.filter(function(c){return c.key===t.category;})[0]||{}).label||"未分类";
  var trendHtml=t.trend&&t.trend.length?"<div class='muted small'>热度趋势（每小时快照）："+
   t.trend.map(function(x){return new Date(x.hourStart).getHours()+"时 🔥"+x.heat+
     (x.rank?"(#"+x.rank+")":"");}).join(" → ")+"</div>":"";
  $("topicBox").innerHTML=
   "<p>"+esc(t.intro||"暂无话题介绍，发布带此话题的动态即可参与。")+"</p>"+
   "<p class='muted small'>分类 "+esc(catLabel)+" · 热度 🔥"+t.heat+" · "+t.posts+
   " 条动态 · "+t.videos+" 条视频 · "+t.participants.length+" 位参与用户</p>"+trendHtml+
   "<p class='small'>参与用户："+(t.participants.map(function(u){
     return esc(u.name);}).join("、")||"暂无")+"</p>"+
   "<div class='row wrap'><button type='button' id='topicJoin'>✍️ 参与话题发帖</button>"+
   "<button type='button' id='topicReport'>🚩 举报话题</button>"+
   (me&&me.role==="admin"?"<button type='button' id='topicHide'>🔴 管理："+(t.hidden?"恢复话题":"隐藏话题")+"</button>":"")+
   "<span class='muted small'>管理/举报入口：举报进红V后台，红V可隐藏/恢复/删除话题</span></div>"+
   "<h3>相关视频 ("+r.videos.length+")</h3>"+
   (r.videos.length?r.videos.map(postCardHtml).join(""):"<p class='muted small'>暂无相关视频。</p>")+
   "<h3>相关动态 ("+r.posts.length+")</h3>"+
   (r.posts.length?r.posts.map(postCardHtml).join(""):"<p class='muted small'>暂无相关动态。</p>");
  bindPostButtons($("topicBox"),function(){openTopic(name);});
  $("topicJoin").onclick=function(){
   if(window.NX411&&window.NX411.openTextPublish)window.NX411.openTextPublish({topic:name});
   else if(window.NX411&&window.NX411.openCamera)window.NX411.openCamera();};
  $("topicReport").onclick=async function(){
   var reason=await NX_DIALOG.promptSheet("举报话题原因：","疑似违规");if(reason===null)return;
   try{var rr=await api("/api/topics/report","POST",{topic:name,reason:reason});
    NX_DIALOG.toast(rr.msg);}catch(e){NX_DIALOG.toast(e.message);}};
  var hideBtn=$("topicHide");
  if(hideBtn)hideBtn.onclick=async function(){
   await api("/api/admin/topic/decide","POST",{name:name,action:t.hidden?"show":"hide"});
   NX_DIALOG.toast(t.hidden?"话题已恢复":"话题已隐藏");openTopic(name);loadHot();loadAdmin();};
 }catch(e){$("topicBox").innerHTML="<p class='muted'>"+esc(e.message)+"</p>";}}
if($("topicBack"))$("topicBack").onclick=function(){$("topicCard").hidden=true;};
if($("hotRefresh"))$("hotRefresh").onclick=loadHot;
setInterval(function(){var d=new Date();
  if(d.getMinutes()===0&&d.getSeconds()<30){loadHot();if(!$("page-feed").hidden)loadFeed();}
  else if(!$("page-explore").hidden||!$("page-feed").hidden)loadHot();},60000);
Array.prototype.forEach.call(document.querySelectorAll("[data-sort]"),function(btn){
 btn.onclick=function(){feedSort=btn.dataset.sort;
  Array.prototype.forEach.call(document.querySelectorAll("[data-sort]"),function(b){
    b.classList.toggle("active",b===btn);});
  loadFeed();};});


/* ---------- 4.2 白底消息 / 他人主页（按截图） ---------- */
function fmtClock(at){
 if(!at)return"";
 var d=new Date(at),now=new Date();
 var pad=function(n){return (n<10?"0":"")+n;};
 var sameDay=d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()&&d.getDate()===now.getDate();
 if(sameDay)return pad(d.getHours())+":"+pad(d.getMinutes());
 var days=Math.floor((new Date(now.getFullYear(),now.getMonth(),now.getDate())-
   new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);
 if(days===1)return"昨天";
 if(days>1&&days<7)return days+"天前";
 return (d.getMonth()+1)+"月"+d.getDate()+"日";}
function convRowHtml(kind,x){
 var preview=x.lastMessage||x.bio||"点击开始聊天";
 if(kind==="group"&&x.lastMessage)preview=x.lastMessage;
 return "<button type='button' class='nx-conv-row' data-conv-"+kind+"='"+esc(x.id)+
  "' data-name='"+esc(x.name)+"' data-avatar='"+esc(x.avatar||"")+
  "' data-username='"+esc(x.username||"")+"'>"+
  "<span class='nx-conv-avatar'"+(kind==="dm"?" data-openuser='"+esc(x.id)+"'":"")+">"+
  (kind==="group"?"<span class='avatar nx-group-avatar'>群</span>":avatarHtml(x,56))+
  (x.assistant?"<span class='nx-conv-online'></span>":"")+"</span>"+
  "<span class='nx-conv-main'><span class='nx-conv-name'>"+esc(x.name)+badge(x.verify)+
  (kind==="group"?" <span class='muted small'>"+x.memberCount+"人</span>":"")+"</span>"+
  "<span class='nx-conv-preview'>"+esc(preview)+"</span></span>"+
  "<span class='nx-conv-side'><span class='nx-conv-time'>"+fmtClock(x.lastAt)+"</span>"+
  (x.unread?"<span class='nx-red-dot'></span>":"")+"</span></button>";}
async function loadConversations(){
 var box=$("msgConvList");if(!box||!me)return;
 try{var r=await api("/api/messages/conversations","POST",{});
  var g={groupChats:[]};
  try{g=await api("/api/groupchats/list","POST",{});}catch(e){}
  var items=(r.conversations||[]).map(function(x){return{kind:"dm",at:x.lastAt||0,x:x};})
   .concat((g.groupChats||[]).map(function(x){return{kind:"group",at:x.lastAt||0,x:x};}))
   .sort(function(a,c){return c.at-a.at;});
  box.innerHTML=items.length?items.map(function(it){return convRowHtml(it.kind,it.x);}).join("")
   :"<p class='nx-empty-note'>暂无会话</p>";
  Array.prototype.forEach.call(box.querySelectorAll("[data-conv-dm]"),function(btn){
   btn.onclick=function(ev){
    if(ev.target.closest("[data-openuser]"))return;
    chatWith={id:btn.dataset.convDm,name:btn.dataset.name,avatar:btn.dataset.avatar||"",username:btn.dataset.username||""};
    $("chatTitle").textContent="💬 "+chatWith.name;loadUsers();loadChat();
    var grid=document.querySelector("#msgPane-dm .chatgrid");
    if(grid)grid.scrollIntoView({behavior:"smooth",block:"start"});};});
  Array.prototype.forEach.call(box.querySelectorAll("[data-conv-group]"),function(btn){
   btn.onclick=function(){
    switchMsgTab("group");
    groupChatWith={id:btn.dataset.convGroup,name:btn.dataset.name};
    $("groupChatTitle").textContent="👥 "+groupChatWith.name;
    loadGroupChats();loadGroupChatMessages();};});
 }catch(e){box.innerHTML="<p class='nx-empty-note'>会话加载失败："+esc(e.message)+"</p>";}}
document.addEventListener("click",function(e){
 var sc=e.target.closest("[data-msg-shortcut]");
 if(sc){var k=sc.dataset.msgShortcut;
  if(k==="group")switchMsgTab("groupnotify");
  else if(k==="daily"){
   if(window.NX411&&window.NX411.openCamera)window.NX411.openCamera();
  }else if(["fans","likes","comments"].indexOf(k)>=0)switchMsgTab(k);
  else switchMsgTab("notify");
  return;}
 var act=e.target.closest("[data-msg-action]");
 if(act){var a=act.dataset.msgAction;
  if(a==="menu"){var meTab=document.querySelector('#tabs [data-tab="me"]');if(meTab)meTab.click();}
  else if(a==="dress"){if(window.NX_TOAST)window.NX_TOAST("装扮这里空空如也");}
  else if(a==="search"){var ex=document.querySelector('#tabs [data-tab="explore"]');if(ex)ex.click();}
  else if(a==="newgroup"){switchMsgTab("group");
   setTimeout(function(){var i=$("groupChatName");if(i)i.focus();},80);}
 }});
function notifyPermState(){
 try{if(window.NexoraNative&&NexoraNative.notificationPermissionState)
   return NexoraNative.notificationPermissionState();}catch(e){}
 return ("Notification" in window)?Notification.permission:"unsupported";}
function requestNotifyPermission(){
 return new Promise(function(resolve){
  try{
   if(window.NexoraNative&&NexoraNative.requestNotificationPermission){
    window.__nxNotifyPermissionResult=function(granted){resolve(granted?"granted":"denied");};
    var st=NexoraNative.requestNotificationPermission();
    if(st==="granted")resolve("granted");
    else if(st==="unsupported")resolve("unsupported");
    return;
   }
  }catch(e){}
  if(!("Notification" in window)){resolve("unsupported");return;}
  try{Notification.requestPermission().then(resolve).catch(function(){resolve("denied");});}
  catch(e){resolve("denied");}
 });}
window.NX_NOTIFY_PERM={state:notifyPermState,request:requestNotifyPermission};
var refreshMsgBanner=null;
if($("msgNotifyBanner")){
 refreshMsgBanner=function(){
  if(msgTab!=="dm"){$("msgNotifyBanner").hidden=true;return;}
  $("msgNotifyBanner").hidden=notifyPermState()==="granted";};
 refreshMsgBanner();
 $("msgNotifyBanner").onclick=async function(){
  var perm=await requestNotifyPermission();
  if(window.NX_TOAST)window.NX_TOAST(perm==="granted"?"消息提醒已打开":
    perm==="unsupported"?"当前设备不支持系统提醒":"未打开提醒，可在系统设置中开启奈索拉通知");
  refreshMsgBanner();};}

/* 他人主页：点头像进入（白底，截图式） */
var userProfileCache=null,userProfileTab="works";
function closeUserProfile(){var pg=$("userProfilePage");if(pg){pg.hidden=true;pg.innerHTML="";}
 document.body.classList.remove("nx-profile-open");}
async function openUserProfile(id){
 if(!id)return;
 if(me&&id===me.id){closeUserProfile();
  var meTab=document.querySelector('#tabs [data-tab="me"]');if(meTab)meTab.click();return;}
 var pg=$("userProfilePage");if(!pg)return;
 userProfileTab="works";pg.hidden=false;document.body.classList.add("nx-profile-open");
 pg.innerHTML="<div class='nx-up-loading'>主页加载中…</div>";pg.scrollTop=0;
 try{var r=await api("/api/users/profile","POST",{id:id});
  userProfileCache=r;renderUserProfile();
 }catch(e){pg.innerHTML="<div class='nx-up-loading'><button type='button' data-up='back'>‹ 返回</button>"+
   "<p>主页加载失败："+esc(e.message)+"</p></div>";bindUserProfile();}}
function renderUserProfile(){
 var pg=$("userProfilePage"),r=userProfileCache;if(!pg||!r)return;
 var u=r.user,works=r.works||[];
 var daily=works.filter(function(x){return x.type!=="video"||x.daily;});
 var collects=r.collects||[],liked=r.likedPosts||[];
 var tabLists={works:works,daily:daily,collects:collects,likes:liked};
 var tabNames={works:"作品",daily:"节目",collects:"收藏",likes:"喜欢"};
 if(!tabLists[userProfileTab])userProfileTab="works";
 var items=tabLists[userProfileTab];
 var likedTotal=works.reduce(function(n,x){return n+likeCount(x);},0);
 var cover=(u.cover&&String(u.cover).indexOf("logo-nexora")<0)?u.cover:"";
 var coverStyle=cover?(" style='background-image:url("+JSON.stringify(cover)+")'"):"";
 var isAssistant=u.id==="assistant";
 pg.innerHTML=
  "<div class='nx-up-cover'"+coverStyle+">"+
   "<div class='nx-up-tools'>"+
    "<button type='button' class='nx-up-tool' data-up='back' aria-label='返回'>‹</button>"+
    "<span class='spacer'></span>"+
    (isAssistant?"":"<button type='button' class='nx-up-update' data-up='update'>求更新</button>")+
    "<button type='button' class='nx-up-tool nx-up-like"+(u.myProfileLikes?" liked":"")+
     "' data-up='profilelike' aria-label='给主页点赞'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M7 11v9H4.5A1.5 1.5 0 0 1 3 18.5v-6A1.5 1.5 0 0 1 4.5 11H7zm0 0 4.2-7.2c1.6.3 2.6 1.6 2.4 3.2L13 10h6.2a2 2 0 0 1 2 2.4l-1 5.6a2 2 0 0 1-2 1.6H7'/></svg><span class='nx-profile-like-count'>"+
     fmtCount(u.profileLikeCount||0)+"</span></button>"+
    "<button type='button' class='nx-up-tool' data-up='search' aria-label='搜索'>⌕</button>"+
    "<button type='button' class='nx-up-tool' data-up='menu' aria-label='更多'>···</button>"+
   "</div>"+
   "<div class='nx-up-menu' id='nxUpMenu' hidden>"+
    (isAssistant?"":"<button type='button' data-up='report'>举报</button>"+
     "<button type='button' data-up='block'>"+(u.isBlocked?"解除拉黑":"拉黑")+"</button>")+
    "<button type='button' data-up='share'>分享主页</button></div>"+
   "<div class='nx-up-head'><div class='nx-up-avatar'>"+avatarHtml(u)+"</div>"+
    "<div class='nx-up-idbox'><div class='nx-up-name'>"+esc(u.name)+badge(u.verify)+"</div>"+
    (u.verify&&u.verify.label?"<div class='nx-up-verify'>"+esc(u.verify.label)+"</div>":"")+
    "<div class='nx-up-id'>奈索拉号："+esc(u.username||u.publicId||"")+
    " <button type='button' class='nx-up-copy' data-up='copy' aria-label='复制奈索拉号'>复制</button></div></div></div>"+
  "</div>"+
  "<div class='nx-up-main'>"+
   "<div class='nx-up-stats'>"+
    "<span><b>"+fmtCount(likedTotal)+"</b> 获赞</span>"+
    "<button type='button' data-up='following' style='background:none;border:0;font:inherit;cursor:pointer'><b>"+fmtCount(u.following)+"</b> 关注</button>"+
    "<button type='button' data-up='followers' style='background:none;border:0;font:inherit;cursor:pointer'><b>"+fmtCount(u.followers)+"</b> 粉丝</button></div>"+
   "<div class='nx-infochips'>"+
    healthChip(u)+ipChip(u)+resetChip(u)+"</div>"+
   "<div class='nx-bio-wrap'><div class='nx-up-bio nx-bio-clamp'>"+esc(u.bio||"这个人很懒，还没有简介。")+"</div>"+
   (String(u.bio||"").length>36?"<button type='button' class='nx-bio-toggle' data-bio-toggle>展开</button>":"")+"</div>"+
   "<div class='nx-up-actions'>"+
    (isAssistant
      ?"<button type='button' class='nx-up-follow' data-up='dm'>私信小助手</button>"
      :(u.followLock&&!u.isFollowing
        ?"<button type='button' class='nx-up-follow nx-follow-locked' disabled>禁止关注</button>"
        :"<button type='button' class='nx-up-follow"+(u.isFollowing?" following":"")+"' data-up='follow'>"+
         (u.isFollowing?"已关注":"＋ 关注")+"</button>")+
       "<button type='button' class='nx-up-dm' data-up='dm'>发私信</button>")+
   "</div>"+
   "<div class='nx-up-works-bar'>"+
    "<button type='button' class='nx-up-works-head' data-up='tabmenu' aria-haspopup='true'>"+
     tabNames[userProfileTab]+" "+items.length+" <span class='nx-up-caret'>▼</span></button>"+
    "<div class='nx-up-tabmenu' id='nxUpTabMenu' hidden>"+
     ["works","daily","collects","likes"].map(function(k){
       return "<button type='button' data-uptab='"+k+"'"+(k===userProfileTab?" class='active'":"")+">"+
        tabNames[k]+" "+tabLists[k].length+"</button>";}).join("")+
    "</div></div>"+
   (items.length?"<div class='nx-up-grid'>"+items.map(function(x){
     var cover2=(x.images&&x.images[0])||x.cover||"";
     if(cover2.indexOf("logo-nexora")>=0||cover2.indexOf("assets/pack/img/")>=0)cover2="";
     return "<button type='button' class='nx-up-tile' data-upwork='"+esc(x.id)+"'>"+
      (x.type==="video"&&x.videoUrl&&V3.isDirectVideo(x.videoUrl)
        ?"<video muted playsinline preload='metadata'"+(cover2?" poster='"+esc(cover2)+"'":"")+" src='"+esc(x.videoUrl)+"#t=0.5'></video>"
        :(cover2?"<img loading='lazy' src='"+esc(cover2)+"' alt='作品封面'>":"<span class='nx-tile-ph'>"+esc(x.title||"作品")+"</span>"))+
      "<span class='nx-up-tile-meta'>"+likeIcon(false)+" "+fmtCount(likeCount(x))+"</span></button>";
    }).join("")+"</div>"
    :"<p class='nx-empty-note'>暂无"+tabNames[userProfileTab]+"。</p>")+
   "<p class='nx-up-end'>暂时没有更多了</p>"+
  "</div>";
 bindUserProfile();}
function bindUserProfile(){
 var pg=$("userProfilePage");if(!pg)return;
 Array.prototype.forEach.call(pg.querySelectorAll("[data-up]"),function(btn){
  btn.onclick=async function(){
   var a=btn.dataset.up,u=userProfileCache&&userProfileCache.user;
   if(a==="back")closeUserProfile();
   else if(a==="search"){closeUserProfile();
    var ex=document.querySelector('#tabs [data-tab="explore"]');if(ex)ex.click();}
   else if(a==="menu"){var m=$("nxUpMenu");if(m)m.hidden=!m.hidden;}
   else if(a==="tabmenu"){var tm=$("nxUpTabMenu");if(tm)tm.hidden=!tm.hidden;}
   else if(a==="copy"){if(navigator.clipboard&&u)navigator.clipboard.writeText(u.username||u.publicId||"");
    if(window.NX_TOAST)window.NX_TOAST("奈索拉号已复制");}
   else if(a==="share"){var txt=u?("来奈索拉找 "+u.name+"（奈索拉号 "+(u.username||u.publicId||"")+"）"):"";
    if(navigator.clipboard)navigator.clipboard.writeText(txt);
    if(window.NX_TOAST)window.NX_TOAST("主页文案已复制");}
   else if((a==="following"||a==="followers")&&u){
    var priv=a==="following"?userProfileCache.followingPrivate:userProfileCache.followersPrivate;
    var list=a==="following"?(userProfileCache.followingList||[]):(userProfileCache.followerList||[]);
    if(priv){NX_DIALOG.alertSheet("该列表已设为私密，仅本人可见。",
      a==="following"?"关注列表":"粉丝列表");}
    else{
     var wrap=document.createElement("div");wrap.className="nx-dialog-mask";
     wrap.innerHTML="<div class='nx-dialog-sheet' role='dialog' aria-modal='true'>"+
      "<b class='nx-dialog-title'>"+(a==="following"?"关注列表":"粉丝列表")+"</b>"+
      "<div class='nx415-pub-sheet-opts'>"+
      (list.length?list.map(function(x){
        return "<button type='button' data-people='"+esc(x.id)+"'>"+esc(x.name)+
         "<span class='muted small'>@"+esc(x.username||"")+"</span></button>";}).join("")
       :"<p class='muted small'>暂无内容。</p>")+"</div>"+
      "<button type='button' class='nx-dialog-cancel' data-people-close style='width:100%'>关闭</button></div>";
     document.body.appendChild(wrap);
     requestAnimationFrame(function(){wrap.classList.add("show");});
     wrap.querySelector("[data-people-close]").onclick=function(){wrap.remove();};
     wrap.addEventListener("click",function(e){if(e.target===wrap)wrap.remove();});
     Array.prototype.forEach.call(wrap.querySelectorAll("[data-people]"),function(b){
      b.onclick=function(){wrap.remove();openUserProfile(b.dataset.people);};});
    }}
   else if(a==="follow"&&u){try{var rr=await api("/api/users/follow","POST",{userId:u.id});
     if(rr.user){me=rr.user;store.set("nexcn.me",me);renderMe();}
     u.isFollowing=rr.following;u.followers+=(rr.following?1:-1);renderUserProfile();
    }catch(e){NX_DIALOG.toast(e.message);}}
   else if(a==="profilelike"&&u){try{var rp=await api("/api/profile/like","POST",{userId:u.id});
     u.profileLikeCount=rp.profileLikeCount;u.myProfileLikes=rp.myProfileLikes;
     renderUserProfile();if(window.NX_TOAST)window.NX_TOAST(rp.msg);
    }catch(e){NX_DIALOG.toast(e.message);}}
   else if(a==="dm"&&u){closeUserProfile();
    var chat=document.querySelector('#tabs [data-tab="chat"]');if(chat)chat.click();
    chatWith={id:u.id,name:u.name,avatar:u.avatar||"",username:u.username||""};$("chatTitle").textContent="💬 "+u.name;
    loadUsers();loadChat();loadConversations();}
   else if(a==="update"&&u){try{await api("/api/messages/send","POST",{to:u.id,text:"求更新！期待你的新作品 🙌"});
     if(window.NX_TOAST)window.NX_TOAST("已私信提醒更新");}catch(e){NX_DIALOG.toast(e.message);}}
   else if(a==="report"&&u){var reason=await NX_DIALOG.promptSheet("举报原因（管理员审核）：","疑似违规");
    if(reason===null)return;
    try{var r2=await api("/api/users/report","POST",{userId:u.id,reason:reason,category:"profile"});
     NX_DIALOG.toast(r2.msg);}catch(e){NX_DIALOG.toast(e.message);}}
   else if(a==="block"&&u){try{var r3=await api("/api/users/block","POST",{userId:u.id});
     me=r3.user;store.set("nexcn.me",me);NX_DIALOG.toast(r3.msg);closeUserProfile();loadFeed();
    }catch(e){NX_DIALOG.toast(e.message);}}
  };});
 Array.prototype.forEach.call(pg.querySelectorAll("[data-uptab]"),function(btn){
  btn.onclick=function(){userProfileTab=btn.dataset.uptab;renderUserProfile();};});
 Array.prototype.forEach.call(pg.querySelectorAll("[data-upwork]"),function(tile){
  tile.onclick=function(){
   var all=(userProfileCache.works||[]).concat(userProfileCache.collects||[],userProfileCache.likedPosts||[]);
   var x=all.filter(function(y){return y.id===tile.dataset.upwork;})[0];
   if(x)openVideoDetail(x,true);
  };});}
document.addEventListener("click",function(e){
 var b=e.target.closest("[data-openuser]");
 if(b){e.preventDefault();e.stopPropagation();openUserProfile(b.dataset.openuser);}});


/* ---- 长按视频菜单 + 弹幕 ---- */
var nxPlaySettings={rate:1,autoNext:true,clear:false};
var nxDanmakuSettings={on:true,opacity:0.92,speed:1};
try{Object.assign(nxPlaySettings,JSON.parse(localStorage.getItem("nexcn.playback")||"{}"));
 Object.assign(nxDanmakuSettings,JSON.parse(localStorage.getItem("nexcn.danmaku")||"{}"));}catch(e){}
function savePlaySettings(){try{
 localStorage.setItem("nexcn.playback",JSON.stringify(nxPlaySettings));
 localStorage.setItem("nexcn.danmaku",JSON.stringify(nxDanmakuSettings));}catch(e){}}
/* 弹幕只跟这条视频相关:标题/话题/分类/自己的评论,不混无关梗与场景 */
function nxDanmakuPool(slide){
 var post=nxPostCache[slide.dataset.vslide]||{};
 var cap=(slide.querySelector(".nx-caption")||{}).textContent||"";
 var title=String(post.title||cap.replace(/#[^\s#]+/g,"").trim()||"这条视频").slice(0,20);
 var topic=post.topic||(cap.match(/#([^\s#]+)/)||[])[1]||"";
 var cat=nxTopicCat(title,topic,post.text||"",post.tags||[]);
 var byCat={
  food:["看着就好吃","香迷糊了","隔着屏幕闻到香味了","想吃想吃","这火候绝了","深夜放毒啊","口水止不住了","一口下去不得上天","饿了饿了","滋滋冒油","这卖相绝了","求做法","配米饭绝了","啊啊啊想吃","这谁顶得住","干饭人集合","看着就下饭","火候拿捏了","太香了吧","吃货狂喜","姐妹们我先饿为敬","蹲个店名","这色泽绝了","减肥暂停","外卖已下单","看着就入味","一口满足","人间烟火气","馋哭了","求同款锅"],
  pet:["太可爱了","啊啊啊","心化了","这小表情","被萌到了","好乖好乖","想rua","它好懂啊","救命太可爱","反复观看","小家伙绝了","眼神杀我","毛茸茸","乖宝宝","它在看镜头诶","萌化了","这谁顶得住","日常吸猫","好治愈","表情包了","云吸猫成功","小爪子绝了","它好会啊","呜呜太乖了","今日份快乐","它在等投喂","颜值天花板","看三遍了","好想捏捏脸","求更新求更新"],
  nature:["好治愈","风景绝了","想去看看","光线绝了","壁纸壁纸","好安静啊","心情都好了","这云绝了","大自然yyds","随手截都是壁纸","太美了吧","想发呆","空气真好","治愈系","收藏了","这地方绝了","看不腻","好舒服","人间值得","绝美","求定位姐妹","原图直出吗","氛围感拉满","云旅游一下","眼睛被治愈了","想去住几天","诗和远方","每一帧都想存","上班暂停","下次带我一个"],
  craft:["手太巧了","好解压","细节绝了","这创意","成品惊艳","眼睛会了","耐心真好","强迫症舒适","学到了","绝了绝了","这手艺","看入迷了","过程治愈","脑洞大开","佩服佩服","想试试","成品绝了","太细了","解压","高手","蹲材料清单","手借我用用","成品能卖吗","细节控狂喜","想立刻动手"],
  dance:["节奏绝了","好有感染力","律动绝了","想跟着动","氛围拉满","卡点舒服","动作好干净","跳得真好","音乐好听","绝了","感染力满分","循环了","这水平","好看好看","律动感","表情绝了","专业","爱看","燃起来了","卡点王","求歌名","想站起来扭","动作记下来了","越看越上头","姐妹好会跳"],
  car:["霓虹绝了","氛围感拉满","夜里兜风好舒服","这车灯好酷","城市夜景绝了","灯光秀好梦幻","副驾看夜景治愈","这条路好爽","尾灯拖影绝了","哪个城市啊","赛博朋克","开慢点多看两眼","音乐配画面绝了","想去打卡","夜晚好温柔","适合放老歌","车流灯光治愈","像电影画面","心情都好了","灯光太会了","想兜一圈","夜景天花板","这条路我熟","氛围拿捏住了","想出门夜游","灯光配色绝了","夜里放风谁懂","这画面好梦幻"],
  funny:["哈哈哈哈哈","笑死我了","太离谱了","绷不住了","反复观看","这表情绝了","笑到肚子疼","名场面","谁想出来的","看了五遍","反转没想到","表情包保存","笑不活了","太有才了","今日快乐源泉","这谁顶得住","有点东西","笑到敲门","这梗绝了","太魔性了","什么操作","心情都好了","分享给朋友","哈哈绝了","笑成傻子"],
  game:["操作绝了","大佬带带我","太肝了吧","通关好爽","手残党羡慕","这关卡好久","操作秀","求教程","画面治愈","肝了多久","大佬收徒吗","创意绝了","不是一个游戏","细节拉满","想立刻上线","这波满分","老玩家泪目","地图做得好"],
  fashion:["穿搭绝了","求链接姐妹","好显瘦","蹲同款","氛围感拉满","太会穿了","妆容好干净","配色好高级","身材慕了","包包求链接","发型好适合","小个子能穿吗","拍照出片","抄作业了","气质拿捏","好显白","韩剧女主","学到了","好温柔","鞋也好看"],
  sport:["身材慕了","自律最酷","想去运动","动作好标准","坚持好厉害","求跟练","体能绝了","收藏明天开始","线条好好看","佩服佩服","想加入","把奶茶放下了","自律即自由"],
  daily:["拍得真好","好舒服","细节拉满","真实感强","刷到缘分","收藏了","好治愈","有生活气","爱看爱看","这角度绝了","慢慢看完了","有意思","真实","继续发","光线绝了","日常yyds","看着舒服","绝了","好自然","停下来了","姐妹日常治愈","生活该有的样子","心情变好了","不做作","蹲更新","氛围我喜欢","平平淡淡才是真","想记录生活","值得一个赞","路过被吸引"]};
 var themed=(byCat[cat]||byCat.daily).slice();
 if(topic&&topic!=="日常")themed.push("冲着#"+topic+"来的","#"+topic+"集合");
 themed.push(title+"名场面","这段我存了");
 /* 通用好评/梗:任何主题都不偏题的那种 */
 var generic=["前方高能","哈哈哈哈","这谁顶得住","刷到就是赚到","爷青回","好家伙","绝绝子","666","来了来了","第一第一","打卡打卡","救命太好看了","我直接震惊","泪目家人们","笑不活了","越看越上头","封神了这条","心化了","上头了上头了","这氛围绝了","蹲后续蹲后续","催更催更","求更新","前排围观","路过打卡","真实住了","支持一下","刷到就是缘分","有内味了","DNA动了","破防了","绷不住了","有点东西","懂的都懂",
   "遥遥领先","泼天的富贵","显眼包","i人狂喜","e人集合","情绪价值拉满","松弛感绝了","city不city啊",
   "班味没了","去班味成功","牛马落泪","打工人集合","摸鱼刷到","周五的快乐","谁懂啊家人们","真的会谢",
   "栓Q","芭比Q了","绝绝子本子","yyds","awsl","xswl","哈哈哈哈哈哈哈","笑拥了","蚌埠住了",
   "夺笋呐","你礼貌吗","我真的会谢","一整个爱住","狠狠爱了","拿捏了","稳了稳了","这波稳了",
   "主打一个陪伴","主打一个真实","氛围感的神","天选之子","欧皇附体","非酋落泪","欧气满满",
   "梦中情房","梦中情车","梦中情猫","梦中情饭","电子榨菜","下饭神器","摸鱼神器","解压神器",
   "前排出售瓜子","瓜子板凳备好","搬好小板凳","蹲一个后续","坐等更新","日更博主","宝藏博主",
   "被种草了","反向种草","拔草了","已加入购物车","钱包捂不住了","剁手警告","理性消费啊姐妹",
   "氛围感拍照","出片率绝了","原相机直出","生图能打","颜值抗打","状态绝了","松弛感拍照"];
 /* 偶尔不喜欢:占比压到约5%,温和不攻击 */
 var negative=["不太喜欢这种","就这？","一般般吧","不如上一条","看不懂但大受震撼","这很难评","我先观望一下","个人get不到","有点无聊","画质再好点就好了"];
 /* 本条评论进弹幕:先过偏题过滤,美食话术只许出现在美食视频 */
 var offTopic={food:/好吃|香迷糊|饿了|下饭|火候|口水|想吃|干饭|滋滋冒油/,
  pet:/吸猫|毛茸茸|小爪子|铲屎官/,dance:/卡点|律动|求歌名/};
 (post.comments||[]).forEach(function(c){var t=String(c.text||"").trim();
   if(!t||t.length>26||themed.indexOf(t)>=0)return;
   for(var k in offTopic){if(k!==cat&&offTopic[k].test(t))return;}
   themed.push(t);});
 var extra=(typeof window!=="undefined"&&window.NX_LEXICON_EXTRA)||{};
 if(extra.danmaku){
  (extra.danmaku[cat]||[]).forEach(function(t){if(themed.indexOf(t)<0)themed.push(t);});
  (extra.danmaku.generic||[]).forEach(function(t){if(generic.indexOf(t)<0)generic.push(t);});
  (extra.danmaku.negative||[]).forEach(function(t){if(negative.indexOf(t)<0)negative.push(t);});}
 return {themed:themed,generic:generic,negative:negative,cat:cat};
}
/* ---- 远程词库 lexicon.json(2026-12-14):梗/表达/情感词/短句口语/方言随时更新 ----
   文件在仓库 main 根目录 lexicon.json,与 maintenance.json 同一 raw 通道(镜像优先)。
   启动先用本地缓存合并,再拉取最新;之后每5~10分钟随机间隔自动更新,回前台超5分钟也查。
   离线/拉取失败静默用内置词库,不卡启动不弹提示。国际版维护同步:同套逻辑,
   按语言 lexicon-<lang>.json(英文梗/口语对应),本次中国版先行。 */
(function(){
 if(typeof window==="undefined"||typeof fetch==="undefined")return;
 /* 词库独立仓库 nexora-lexicon-cn(2026-12-14),旧仓库地址兜底 */
 var BASES=["https://raw.githubusercontent.com/panpan88565-crypto/nexora-lexicon-cn/main/lexicon.json",
  "https://raw.githubusercontent.com/panpan88565-crypto/nexora-china-app/main/lexicon.json"];
 var MIRRORS=["https://ghfast.top/","https://gh-proxy.com/",""];
 var lastFetch=0;
 function clean(arr){if(!Array.isArray(arr))return[];
  return arr.filter(function(t){return typeof t==="string"&&t.trim()&&t.length<=40;}).slice(0,200);}
 function apply(lex){
  if(!lex||typeof lex!=="object")return;
  var extra={danmaku:{},comments:{}};
  ["danmaku","comments"].forEach(function(kind){
   var src=lex[kind]||{};
   for(var k in src)extra[kind][k]=clean(src[k]);});
  /* 方言词条形如"巴适(四川:舒服)",弹幕只取词本身 */
  if(Array.isArray(lex.dialect)){
   extra.danmaku.generic=(extra.danmaku.generic||[]).concat(
    clean(lex.dialect.map(function(t){return String(t).split("(")[0].trim();})));}
  window.NX_LEXICON_EXTRA=extra;
  if(extra.comments&&extra.comments.replies&&extra.comments.replies.length){
   extra.comments.replies.forEach(function(t){
    if(NX_REPLY_TEXTS.indexOf(t)<0&&NX_REPLY_TEXTS.length<80)NX_REPLY_TEXTS.push(t);});}
 }
 try{var cached=localStorage.getItem("nexcn.lexicon");
  if(cached)apply(JSON.parse(cached));}catch(e){}
 function fetchLex(){
  lastFetch=Date.now();
  var i=0,bi=0;
  (function tryNext(){
   if(bi>=BASES.length)return;
   var BASE=BASES[bi];
   var url=MIRRORS[i++]+BASE+"?t="+Math.floor(Date.now()/60000);
   if(i>=MIRRORS.length){i=0;bi++;}
   var ctrl=null,to=null;
   try{if(typeof AbortController!=="undefined"){ctrl=new AbortController();
    to=setTimeout(function(){try{ctrl.abort();}catch(e){}},6000);}}catch(e){}
   fetch(url,{cache:"no-store",signal:ctrl?ctrl.signal:undefined})
    .then(function(r){if(to)clearTimeout(to);if(!r.ok)throw new Error("http");return r.json();})
    .then(function(lex){apply(lex);
     try{localStorage.setItem("nexcn.lexicon",JSON.stringify(lex));}catch(e){}})
    .catch(function(){tryNext();});
  })();
 }
 function schedule(){setTimeout(function(){fetchLex();schedule();},
  300000+Math.random()*300000);} /* 每5~10分钟随机间隔 */
 setTimeout(fetchLex,2500);schedule();
 document.addEventListener("visibilitychange",function(){
  if(document.visibilityState==="visible"&&Date.now()-lastFetch>300000)fetchLex();});
 window.NXLexicon={refresh:fetchLex};
})();
/* 弹幕轨道分配(2026-12-14修堆叠):固定7条轨道只在画面上部,不同弹幕分不同轨道;
   全体同一速度(同距离同时长)不追尾;同轨道按前一条尾巴完全入场+48px间距才放下一条,
   无空轨时排队等待(种子弹幕等太久则丢弃,自己发的不丢),永不重叠 */
var NX_DM_LANES=3,NX_DM_GAP=56;
function nxDanmakuWidth(text){
 var w=0;String(text||"").split("").forEach(function(ch){
  w+=ch.charCodeAt(0)>255?16.5:9;});return w*1.08+8;}
function spawnDanmaku(slide,text,mine,queuedAt){
 if(!nxDanmakuSettings.on||!slide)return;
 var layer=slide.querySelector(".nx-danmaku-layer");if(!layer)return;
 var now=Date.now();
 if(!slide._nxDmFree)slide._nxDmFree=new Array(NX_DM_LANES).fill(0);
 var free=[];
 for(var i=0;i<NX_DM_LANES;i++)if(slide._nxDmFree[i]<=now)free.push(i);
 if(!free.length){
  var wait=Math.min.apply(null,slide._nxDmFree)-now+30;
  if(!mine&&now-(queuedAt||now)+wait>2600)return; /* 种子弹幕排队太久丢弃防积压 */
  setTimeout(function(){spawnDanmaku(slide,text,mine,queuedAt||now);},Math.max(60,wait));
  return;}
 var rect=slide.getBoundingClientRect();
 if(!mine&&(rect.bottom<=0||rect.top>=(window.innerHeight||915)))return; /* 切走的视频不再塞弹幕 */
 var lane=free[Math.floor(Math.random()*free.length)];
 var vw=window.innerWidth||412;
 var speedPx=(1.1*vw)/(5/Math.max(0.5,nxDanmakuSettings.speed||1)); /* 全体同速px/秒,不追尾 */
 var w=nxDanmakuWidth(text);
 var dist=(vw-76)+w+24; /* 弹幕层右收76避头像栏;从层右边缘入场到尾巴完全穿出左边缘 */
 var dur=dist/speedPx;
 slide._nxDmFree[lane]=now+((w+NX_DM_GAP)/speedPx)*1000;
 var el=document.createElement("span");
 el.className="nx-danmaku-item"+(mine?" mine":"");
 el.dataset.lane=lane;
 el.textContent=text;
 el.style.top=(lane*36)+"px"; /* 板块栏下方三车道,轨距36px像人行道 */
 el.style.opacity=nxDanmakuSettings.opacity;
 el.style.setProperty("--nx-dm-dist",(-dist)+"px");
 el.style.animationDuration=dur+"s";
 el.style.animationTimingFunction="linear";
 while(layer.children.length>=12)layer.firstChild.remove();
 layer.appendChild(el);
 el.addEventListener("animationend",function(){el.remove();});
 setTimeout(function(){el.remove();},dur*1000+400); /* 弹幕不停留：播完即移除 */
}
function enhanceVideoSlides(){
 Array.prototype.forEach.call(document.querySelectorAll(".videoslide"),function(slide){
  if(slide.dataset.nxEnhanced)return;slide.dataset.nxEnhanced="1";
  var layer=document.createElement("div");layer.className="nx-danmaku-layer";
  slide.appendChild(layer);
  var btn=document.createElement("button");btn.type="button";
  btn.className="nx-danmaku-btn"+(nxDanmakuSettings.on?"":" off");
  btn.textContent="弹";btn.setAttribute("aria-label","弹幕开关与发送");
  btn.onclick=function(ev){ev.stopPropagation();openDanmakuSheet(slide);};
  /* 弹幕开关进文案块:紧贴用户名正上方,文案长短/任何视频都不漂移 */
  var meta=slide.querySelector(".videometa");
  if(meta)meta.insertBefore(btn,meta.firstChild);else slide.appendChild(btn);
  if(!window._nxDmIO)window._nxDmIO=new IntersectionObserver(function(entries){
   entries.forEach(function(en){
    if(!en.isIntersecting){ /* 切视频:清旧弹幕+重置轨道,不堆积到下一条 */
     var lay=en.target.querySelector(".nx-danmaku-layer");
     if(lay)lay.innerHTML="";en.target._nxDmFree=null;}});
  },{threshold:0.6});
  window._nxDmIO.observe(slide);
  var vid=slide.querySelector("video");
  if(vid){vid.playbackRate=nxPlaySettings.rate;
   vid.loop=!nxPlaySettings.autoNext; /* 自动连播开了才播下一条；关则本条循环 */
   vid.addEventListener("ended",function(){
    if(nxPlaySettings.autoNext){
     var next=slide.nextElementSibling;
     if(next&&next.classList.contains("videoslide"))
      next.scrollIntoView({behavior:"smooth"});}});}
  /* 种子弹幕：贴主题为主，混梗与全球场景，节奏随机不机械，不连发同一句 */
  var lastText="";
  function pickDanmaku(){
   var pools=nxDanmakuPool(slide),r=Math.random();
   var pool=r<0.84?pools.themed:(r<0.95?pools.generic:pools.negative);
   var text=pool[Math.floor(Math.random()*pool.length)];
   if(text===lastText&&pool.length>1)
    text=pool[(pool.indexOf(text)+1)%pool.length];
   lastText=text;return text;
  }
  (function tick(){
   if(!document.body.contains(slide))return;
   var wait=1800+Math.random()*2600; /* 1.8-4.4秒,减负防卡 */
   setTimeout(tick,wait);
   if(!nxDanmakuSettings.on)return;
   if(slide.dataset.nxActive!=="1"||(vid&&vid.paused)){
    var lay=slide.querySelector(".nx-danmaku-layer");
    if(lay&&lay.innerHTML)lay.innerHTML="";return;} /* 离屏(已暂停)清弹幕；不读布局防卡顿 */
   var dmText=pickDanmaku();spawnDanmaku(slide,dmText);
   if(Math.random()<0.14&&nxDanmakuPool(slide).negative.indexOf(dmText)<0){ /* 真人刷屏式:同一句连刷2-3条,负面不刷屏 */
    var reps=2+Math.floor(Math.random()*2);
    for(var ri=1;ri<reps;ri++)(function(n){setTimeout(function(){spawnDanmaku(slide,dmText);},n*(300+Math.random()*400));})(ri);}
   else if(Math.random()<0.22) /* 有人跟了一句 */
    setTimeout(function(){spawnDanmaku(slide,pickDanmaku());},350+Math.random()*500);
  })();
 });
}
function openDanmakuSheet(slide){
 var page=document.getElementById("nxDanmakuSheet");
 if(!page){page=document.createElement("div");page.id="nxDanmakuSheet";
  document.body.appendChild(page);}
 page.hidden=false;
 page.innerHTML="<div class='nx-sheet-mask' data-dm-close='1'></div>"+
  "<div class='nx-sheet-panel'><div class='nx-sheet-grab'></div>"+
  "<h3>弹幕</h3>"+
  "<div class='nx-filter-chips'>"+
  "<button type='button' data-dm='toggle' class='"+(nxDanmakuSettings.on?"active":"")+"'>"+
   (nxDanmakuSettings.on?"弹幕已开":"弹幕已关")+"</button>"+
  "<button type='button' data-dm='send'>发一条弹幕</button></div>"+
  "<p class='muted small'>弹幕设置与长按菜单联动，开关立即生效。</p></div>";
 page.querySelector("[data-dm-close]").onclick=function(){page.hidden=true;};
 page.querySelector("[data-dm='toggle']").onclick=function(){
  nxDanmakuSettings.on=!nxDanmakuSettings.on;savePlaySettings();
  document.querySelectorAll(".nx-danmaku-btn").forEach(function(b){
   b.classList.toggle("off",!nxDanmakuSettings.on);});
  if(!nxDanmakuSettings.on)
   document.querySelectorAll(".nx-danmaku-item").forEach(function(x){x.remove();});
  page.hidden=true;
  if(window.NX_DIALOG)NX_DIALOG.toast(nxDanmakuSettings.on?"弹幕已开":"弹幕已关");};
 page.querySelector("[data-dm='send']").onclick=async function(){
  page.hidden=true;
  var text=await NX_DIALOG.promptSheet("发一条弹幕飘过画面","",{title:"发弹幕",placeholder:"说点什么"});
  if(text){if(!nxDanmakuSettings.on){nxDanmakuSettings.on=true;savePlaySettings();}
   spawnDanmaku(slide,String(text).slice(0,60),true);}};
}
function openVideoMenu(slide){
 var post=nxPostCache[slide.dataset.vslide]||{id:slide.dataset.vslide,title:"视频"};
 var vid=slide.querySelector("video");
 var page=document.getElementById("nxVideoMenu");
 if(!page){page=document.createElement("div");page.id="nxVideoMenu";
  document.body.appendChild(page);}
 page.hidden=false;
 function row(act,icon,label,sub,disabled){
  return "<button type='button' class='nx-vmenu-row' data-vmenu='"+act+"'"+(disabled?" disabled":"")+">"+
   "<span class='nx-vmenu-icon'>"+icon+"</span><span class='nx-vmenu-label'>"+label+"</span>"+
   (sub||"")+"</button>";}
 function sub(t){return t?"<span class='nx-vmenu-sub'>"+t+"</span>":"";}
 function sw(on){return "<span class='nx-vmenu-switch"+(on?" on":"")+"'></span>";}
 var rates=[0.75,1,1.25,1.5,2,3];
 var rateHtml="<span class='nx-vmenu-rates'>"+rates.map(function(r){
  return "<button type='button' data-rate='"+r+"' class='"+(nxPlaySettings.rate===r?"on":"")+"'>"+String(r)+"</button>";}).join("")+"</span>";
 page.innerHTML="<div class='nx-sheet-mask' data-vmenu-close='1'></div>"+
  "<div class='nx-sheet-panel nx-vmenu-panel'><div class='nx-sheet-grab'></div>"+
  "<div class='nx-vmenu-group'>"+
  row("recommend","👍","推荐")+row("daily","↗","转发到日常")+row("duet","◐","合拍")+"</div>"+
  "<div class='nx-vmenu-group'>"+
  row("dislike","♡","不感兴趣")+row("report","⚠","举报")+"</div>"+
  "<div class='nx-vmenu-group'>"+
  "<div class='nx-vmenu-row'><span class='nx-vmenu-icon'>▷</span><span class='nx-vmenu-label'>倍速</span>"+rateHtml+"</div>"+
  row("clear","⛶","清屏播放",sw(nxPlaySettings.clear))+
  row("recognize","◎","识别图片",sub("暂不支持"),true)+"</div>"+
  "<div class='nx-vmenu-group'>"+
  row("later","▷","添加至稍后再看")+row("save","↓","保存至相册")+
  row("cache","☁","缓存视频")+row("listen","🎧","听声音",sub("›"))+
  row("cast","📺","投屏",sub("暂不支持"),true)+
  row("pad","▦","电脑/Pad打开",sub("暂不支持"),true)+"</div>"+
  "<div class='nx-vmenu-group'>"+
  row("danmaku","弹","弹幕",sub((nxDanmakuSettings.on?"已开":"已关")+" 设置 ›"))+
  row("timer","◷","定时关闭",sub(nxPlaySettings.timerMin?nxPlaySettings.timerMin+"分钟":"不开启"))+
  row("autonext","▷","自动连播",sw(nxPlaySettings.autoNext))+
  row("bgaudio","♪","后台音频",sw(!!nxPlaySettings.bgAudio))+
  row("pip","▣","后台小窗",sub(vid&&vid.requestPictureInPicture?"":"暂不支持"),!(vid&&vid.requestPictureInPicture))+
  "</div></div>";
 function close(){page.hidden=true;}
 page.querySelector("[data-vmenu-close]").onclick=close;
 page.querySelectorAll("[data-rate]").forEach(function(b){
  b.onclick=function(ev){ev.stopPropagation();
   nxPlaySettings.rate=Number(b.dataset.rate);savePlaySettings();
   document.querySelectorAll(".videoslide video").forEach(function(v){v.playbackRate=nxPlaySettings.rate;});
   page.querySelectorAll("[data-rate]").forEach(function(x){x.classList.toggle("on",x===b);});
   if(window.NX_DIALOG)NX_DIALOG.toast("倍速 "+nxPlaySettings.rate+"x");};});
 page.querySelectorAll("[data-vmenu]").forEach(function(b){
  b.onclick=function(){try{videoMenuAction(b.dataset.vmenu,slide,post,vid,close);}
   catch(e){close();if(window.NX_DIALOG)NX_DIALOG.toast("该功能暂时不可用");}};});
}
async function videoMenuAction(act,slide,post,vid,close){
 function toast(m){if(window.NX_DIALOG)NX_DIALOG.toast(m);}
 try{
 if(act==="clear"){
  nxPlaySettings.clear=!nxPlaySettings.clear;savePlaySettings();
  document.body.classList.toggle("nx-clear-play",nxPlaySettings.clear);
  toast(nxPlaySettings.clear?"清屏播放已开，再长按关闭":"清屏播放已关");close();return;}
 if(act==="later"){
  try{var list=JSON.parse(localStorage.getItem("nexcn.watchLater")||"[]");
   if(list.indexOf(post.id)<0)list.unshift(post.id);
   localStorage.setItem("nexcn.watchLater",JSON.stringify(list.slice(0,100)));}catch(e){}
  toast("已加入稍后再看");close();return;}
 if(act==="cache"){
  close();
  try{
   if(!vid||!vid.currentSrc)throw new Error("当前视频不可缓存");
   if(!window.caches)throw new Error("当前环境不支持缓存");
   var cache=await caches.open("nexora-video-cache");
   await cache.add(vid.currentSrc);
   toast("已缓存，可离线观看");
  }catch(e){toast("缓存失败："+(e.message||e));}
  return;}
 if(act==="autonext"){
  nxPlaySettings.autoNext=!nxPlaySettings.autoNext;savePlaySettings();
  document.querySelectorAll(".videoslide video").forEach(function(v){v.loop=!nxPlaySettings.autoNext;});
  toast("自动连播"+(nxPlaySettings.autoNext?"已开":"已关"));close();return;}
 if(act==="bgaudio"){
  nxPlaySettings.bgAudio=!nxPlaySettings.bgAudio;savePlaySettings();
  if(vid){vid.muted=false;if(nxPlaySettings.bgAudio)vid.play().catch(function(){});}
  toast("后台音频"+(nxPlaySettings.bgAudio?"已开，切后台继续听":"已关"));close();return;}
 if(act==="danmaku"){close();openDanmakuSheet(slide);return;}
 if(act==="dislike"){slide.style.display="none";toast("已减少这类推荐");close();return;}
 if(act==="recommend"){toast("已推荐给更多人");close();return;}
 if(act==="daily"){close();
  if(window.NX415X)NX415X.openShare(post);else toast("分享暂时不可用");return;}
 if(act==="duet"){close();
  var cam=document.querySelector("[data-tab='publish']")||document.querySelector(".nx-publish");
  if(cam)cam.click();toast("合拍：拍你的版本");return;}
 if(act==="report"){close();
  try{await api("/api/posts/report","POST",{postId:post.id,reason:"长按菜单举报"});
   toast("举报已提交，管理员会看");}
  catch(e){toast(e.message||"举报失败");}
  return;}
 if(act==="save"){close();
  var bridge=window.NexoraNative,ok=false;
  if(bridge&&bridge.saveVideo&&vid){try{ok=bridge.saveVideo(vid.currentSrc,(post.title||"nexora")+".mp4");}catch(e){}}
  if(!ok&&vid&&vid.currentSrc){
   try{var r=await fetch(vid.currentSrc);var blob=await r.blob();
    var a=document.createElement("a");a.href=URL.createObjectURL(blob);
    a.download=(post.title||"nexora")+".mp4";a.click();ok=true;}
   catch(e){ok=false;}}
  toast(ok?"已保存到相册/下载":"保存失败，当前视频不支持保存");return;}
 if(act==="listen"){if(vid){vid.muted=false;vid.play().catch(function(){});}
  toast("听声音：已取消静音");close();return;}
 if(act==="pip"){close();
  try{if(vid&&vid.requestPictureInPicture)await vid.requestPictureInPicture();
   else toast("当前设备不支持小窗");}
  catch(e){toast("小窗打开失败");}
  return;}
 if(act==="timer"){
  var opts=[0,15,30,60],idx=opts.indexOf(nxPlaySettings.timerMin||0);
  nxPlaySettings.timerMin=opts[(idx+1)%opts.length];savePlaySettings();
  if(window._nxTimer)clearTimeout(window._nxTimer);
  if(nxPlaySettings.timerMin)window._nxTimer=setTimeout(function(){
   document.querySelectorAll(".videoslide video").forEach(function(v){v.pause();});},
   nxPlaySettings.timerMin*60*1000);
  toast(nxPlaySettings.timerMin?"定时关闭："+nxPlaySettings.timerMin+"分钟后暂停":"定时关闭已取消");
  close();return;}
 toast("该功能暂不支持");close();
 }catch(e){try{close();}catch(x){}toast("该功能暂时不可用");}
}
(function(){
 var pressTimer=null,pressSlide=null;
 document.addEventListener("pointerdown",function(e){
  var slide=e.target.closest&&e.target.closest(".videoslide");
  if(!slide||e.target.closest("button,a,input,form"))return;
  pressSlide=slide;var sx=e.clientX,sy=e.clientY;
  pressTimer=setTimeout(function(){try{openVideoMenu(slide);}catch(err){}},550);
  slide._nxPressXY=[sx,sy];
 },true);
 ["pointerup","pointercancel"].forEach(function(ev){
  document.addEventListener(ev,function(){
   if(pressTimer){clearTimeout(pressTimer);pressTimer=null;}},true);});
 document.addEventListener("pointermove",function(e){
  if(pressTimer&&pressSlide&&pressSlide._nxPressXY){
   var dx=e.clientX-pressSlide._nxPressXY[0],dy=e.clientY-pressSlide._nxPressXY[1];
   if(dx*dx+dy*dy>144){clearTimeout(pressTimer);pressTimer=null;}}},true);
 document.addEventListener("contextmenu",function(e){
  var slide=e.target.closest&&e.target.closest(".videoslide");
  if(slide&&!e.target.closest("button,a,input,form")){
   e.preventDefault();openVideoMenu(slide);}});
 if(document.body.classList&&nxPlaySettings.clear)
  document.body.classList.add("nx-clear-play");
 var moPending=false;
 var mo=typeof MutationObserver!=="undefined"?new MutationObserver(function(){
  if(moPending)return;moPending=true;
  requestAnimationFrame(function(){moPending=false;enhanceVideoSlides();});}):null;
 function startObserve(){
  var feed=document.getElementById("videoFeed");
  if(feed&&mo)mo.observe(feed,{childList:true});
  enhanceVideoSlides();}
 if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",startObserve);
 else startObserve();
})();

/* ---- 通知设置 ---- */
function openNotifySettings(){
 var settings={dm:true,comment:true,like:true,follow:true,system:true};
 try{Object.assign(settings,JSON.parse(localStorage.getItem("nexcn.notifySettings")||"{}"));}catch(e){}
 var page=document.getElementById("nxNotifyPage");
 if(!page){page=document.createElement("div");page.id="nxNotifyPage";
  page.className="nx-creator-page";document.body.appendChild(page);}
 page.hidden=false;
 var rows=[["dm","私信通知","收到私信时提醒"],["comment","评论通知","作品被评论时提醒"],
  ["like","点赞通知","作品被点赞时提醒"],["follow","关注通知","有人关注你时提醒"],
  ["system","系统通知","官方公告与审核结果"]];
 page.innerHTML="<div class='nx-creator-head'><button type='button' id='nxNotifyBack'>‹</button>"+
  "<b>通知设置</b><span></span></div>"+
  "<section class='nx-creator-card'>"+
  rows.map(function(r){
   return "<label class='nx-edit-row nx-edit-switch'><span>"+r[1]+
    "<small style='display:block;color:#8a8b93'>"+r[2]+"</small></span>"+
    "<input type='checkbox' data-notify='"+r[0]+"'"+(settings[r[0]]?" checked":"")+"></label>";
  }).join("")+"</section>"+
  "<section class='nx-creator-card'><h3>通知权限</h3>"+
  "<p class='muted small'>当前系统通知权限：<b id='nxNotifyPerm'>"+
  notifyPermState()+"</b></p>"+
  "<button type='button' id='nxNotifyPermBtn'>开启通知权限</button></section>";
 $("nxNotifyBack").onclick=function(){page.hidden=true;};
 page.querySelectorAll("[data-notify]").forEach(function(cb){
  cb.onchange=function(){settings[cb.dataset.notify]=cb.checked;
   try{localStorage.setItem("nexcn.notifySettings",JSON.stringify(settings));}catch(e){}
   if(window.NX_DIALOG)NX_DIALOG.toast("通知设置已保存");};});
 $("nxNotifyPermBtn").onclick=async function(){
  var p=await requestNotifyPermission();
   $("nxNotifyPerm").textContent=notifyPermState();
   if(window.NX_DIALOG)NX_DIALOG.toast(p==="granted"?"通知权限已开启":
     p==="unsupported"?"当前环境不支持系统通知":"通知权限未开启，可在系统设置里打开奈索拉通知");};
 page.scrollTop=0;
}
window.NX_NOTIFY_SETTINGS={open:openNotifySettings};

window.NX_VIDEO_MENU={open:openVideoMenu,danmaku:openDanmakuSheet,spawnDanmaku:spawnDanmaku,
 settings:function(){return{play:nxPlaySettings,danmaku:nxDanmakuSettings};}};

window.NEXORA_UI={loadConversations:loadConversations,openUserProfile:openUserProfile,loadSearchHome:loadSearchHome,switchMsgTab:switchMsgTab,showUpdateNotice:showUpdateNotice,switchMsgTab:switchMsgTab,showUpdateNotice:showUpdateNotice,
 showUpdateNotice:showUpdateNotice,healthLevel:healthLevel};
/* 4.11 v411.js 桥：私信媒体发送/精选/相机/下拉刷新共用同一套 api 与上传 */
window.NX_COMMENT_REPLY={schedule:lScheduleCommentReply,process:lProcessCommentReplies};
window.NEXORA_APP={api:api,uploadOneFile:uploadOneFile,loadChat:loadChat,
 setChannel:function(ch){homeChannel=ch;return loadFeed();},
 getChannel:function(){return homeChannel;},
 loadConversations:loadConversations,loadProfile:loadProfile,loadFeed:loadFeed,loadVideoFeed:loadVideoFeed,
 openUserProfile:openUserProfile,avatarHtml:avatarHtml,esc:esc,fmtCount:fmtCount,
 openTopic:openTopic,likeCount:likeCount,loadHot:loadHot,
 getMe:function(){return me;},getChatWith:function(){return chatWith;},
 setChatWith:function(c){chatWith=c;},
 refreshProfile:function(){loadProfile();},
 refreshUserProfile:function(){if(userProfileCache&&userProfileCache.user)
   openUserProfile(userProfileCache.user.id);},
 getUserProfile:function(){return userProfileCache;}};
window.NX46_HOOKS={
 comment:function(postId,text){return api("/api/posts/comment","POST",{postId:postId,text:text});},
 reply:function(postId,commentId,text,replyToAuthor){return api("/api/posts/comment-reply","POST",{postId:postId,commentId:commentId,text:text,replyToAuthor:replyToAuthor||""});},
 likeComment:function(postId,commentId){return api("/api/posts/comment-like","POST",{postId:postId,commentId:commentId});},
 refresh:function(){if(homeChannel==="video")loadVideoFeed();else loadFeed();},
 openAssistant:function(prefill){closeUserProfile();openServicePage(prefill||"");},
 cycleCover:async function(){
  var imgs=(window.NEXORA_PACK&&window.NEXORA_PACK.images)||[];
  if(!imgs.length||!profileCache)return;
  var cur=profileCache.user.cover||"";
  var idx=imgs.findIndex(function(x){return x.file===cur;});
  var next=imgs[(idx+1)%imgs.length].file;
  var r=await api("/api/profile/update","POST",{cover:next});
  if(r.user){me=r.user;store.set("nexcn.me",me);}
  loadProfile();if(window.NX_TOAST)window.NX_TOAST("封面已换成内置图");}};
/* ---------- tabs / start ---------- */
Array.prototype.forEach.call($("tabs").children,function(btn){
 btn.onclick=function(){
  Array.prototype.forEach.call($("tabs").children,function(b){b.classList.toggle("active",b===btn);});
  ["feed","chat","groups","explore","me"].forEach(function(k){$("page-"+k).hidden=k!==btn.dataset.tab;});
  if(chatTimer){clearInterval(chatTimer);chatTimer=null;}
  if(btn.dataset.tab==="feed")loadFeed();
  if(btn.dataset.tab==="groups")loadGroups();
  if(btn.dataset.tab==="chat"){loadUsers();loadChat();loadGroupChats();loadNotifications();refreshUnread();loadConversations();
    chatTimer=setInterval(function(){loadChat();refreshUnread();
      if(msgTab==="group")loadGroupChatMessages();},5000);}
  document.body.classList.toggle("nx-search-open",btn.dataset.tab==="explore");
  if(btn.dataset.tab==="explore"){loadHot();loadGroups();loadSearchHome();}
  if(btn.dataset.tab==="me"){loadAdmin();loadProfile();loadDevices();renderBlockList();renderResources();}};});
function startAuth(){if(authStarted)return;authStarted=true;
 if(me&&token){enterApp();
  api("/api/me").then(function(r){me=r.user;store.set("nexcn.me",me);renderUserBar();renderMe();})
  .catch(function(){token="";me=null;store.set("nexcn.token","");store.set("nexcn.me",null);
    $("authGate").hidden=false;setAuthMode("login");});
 }else{$("authGate").hidden=false;setAuthMode("login");}
}
$("regionGate").hidden=true;$("regionBlocked").hidden=true;
startAuth();
loadGeo().then(regionGateCheck).catch(function(){}); // 后台静默核验，不挡启动
renderEngine();
})();

/* 首页/推荐双击自动刷新视频 */
(function(){var lastTap=0;
 document.addEventListener("click",function(e){
  var ch=e.target.closest("[data-channel]");
  var tab=e.target.closest('#tabs [data-tab="feed"]');
  if(!ch&&!tab)return;
  var now=Date.now();
  if(now-lastTap<450){lastTap=0;
   /* v4.17.10 刷新不重建信息流:现有视频节点随机重排直接补上,不阻塞渲染 */
   if(window.NX41710&&NX41710.shuffleFeed()){if(window.NX_TOAST)window.NX_TOAST("已刷新推荐");}
   else if(typeof loadFeed==="function")loadFeed();}
  else lastTap=now;});})();

/* 状态保存/恢复：登录已持久化(localStorage)；保存播放位置+频道，回来恢复；下拉刷新 */
(function(){
 try{var ch=localStorage.getItem("nexcn.homeChannel");
  if(ch&&typeof homeChannel!=="undefined"){homeChannel=ch;
   Array.prototype.forEach.call(document.querySelectorAll("[data-channel]"),function(b){
    b.classList.toggle("active",b.dataset.channel===ch);});}}catch(e){}
 document.addEventListener("click",function(e){
  var b=e.target.closest("[data-channel]");
  if(b)try{localStorage.setItem("nexcn.homeChannel",b.dataset.channel);}catch(err){}});
 setInterval(function(){
  var v=document.querySelector(".videoslide video:not([paused])")||
        document.querySelector("#videoFeed video");
  if(v&&v.currentSrc&&v.currentTime>0)try{
   localStorage.setItem("nexcn.playbackPos",JSON.stringify(
    {src:v.currentSrc.split("/").pop(),t:v.currentTime,at:Date.now()}));}catch(e){}
 },3000);
 document.addEventListener("loadedmetadata",function(e){
  var v=e.target;if(!v||v.tagName!=="VIDEO")return;
  try{var s=JSON.parse(localStorage.getItem("nexcn.playbackPos")||"null");
   if(s&&v.currentSrc&&v.currentSrc.split("/").pop()===s.src&&s.t>1&&s.t<v.duration-1)
    v.currentTime=s.t;}catch(err){}},true);
 /* 下拉刷新：顶部下拉超过70px刷新当前流 */
 var startY=0,pulling=false;
 document.addEventListener("touchstart",function(e){
  if(window.scrollY<=0){startY=e.touches[0].clientY;pulling=true;}},{passive:true});
 document.addEventListener("touchend",function(e){
  if(!pulling)return;pulling=false;
  var dy=e.changedTouches[0].clientY-startY;
  if(dy>70&&window.scrollY<=0&&typeof loadFeed==="function"){
   loadFeed();if(window.NX_TOAST)window.NX_TOAST("已刷新");}},{passive:true});
})();

/* 账号检测细页 */
function openAccountCheck(u){
 u=u||{};
 var page=document.getElementById("nxAccountCheck");
 if(!page){page=document.createElement("div");page.id="nxAccountCheck";
  page.className="nx-creator-page";document.body.appendChild(page);}
 page.hidden=false;
 var score=u.creditScore==null?100:u.creditScore, strikes=u.strikes||0;
 var card=function(t,s,ok){return "<div class='nx-check-card'><b>"+t+"</b>"+
  "<span class='"+(ok?"nx-check-ok":"nx-check-warn")+"'>"+s+"</span></div>";};
 var row=function(t){return "<div class='nx-check-row'><span>"+t+"</span><span class='nx-check-ok'>正常</span></div>";};
 page.innerHTML="<div class='nx-creator-head'><button type='button' id='nxCheckBack'>‹</button>"+
  "<b>账号检测</b><span></span></div>"+
  "<p class='muted small' style='padding:0 16px'>检测时间："+new Date().toLocaleString()+"</p>"+
  "<div class='nx-check-grid'>"+
  card("功能异常",strikes?"有 "+strikes+" 次记录":"无异常",!strikes)+
  card("账号安全性","健康分 "+score,score>=80)+
  card("作品违规",strikes?strikes+" 条待处理":"无违规",!strikes)+"</div>"+
  row("登录设备")+row("实名认证")+row("私信功能")+row("评论功能")+
  row("发布功能")+row("直播功能")+row("推荐流量")+
  "<div style='padding:18px 16px'><button type='button' class='nx-check-btn' id='nxSafetyBtn'>进入安全中心</button></div>";
 document.getElementById("nxCheckBack").onclick=function(){page.hidden=true;};
 document.getElementById("nxSafetyBtn").onclick=function(){
  page.hidden=true;if(window.NX_TOAST)window.NX_TOAST("安全中心在设置「账号与安全」");};
}

/* 更多功能：资产/工具/创作经营网格，点进空白页不回推荐 */
function openMoreFunctions(){
 var page=document.getElementById("nxMorePage");
 if(!page){page=document.createElement("div");page.id="nxMorePage";
  page.className="nx-creator-page";document.body.appendChild(page);}
 page.hidden=false;
 var sec=function(title,items){return "<h3 class='nx-more-sec'>"+title+"</h3>"+
  "<div class='nx-more-grid'>"+items.map(function(x){
   return "<button type='button' data-more-item='"+x[1]+"'><span>"+x[0]+"</span>"+x[1]+"</button>";}).join("")+"</div>";};
 page.innerHTML="<div class='nx-creator-head'><button type='button' id='nxMoreBack'>‹</button>"+
  "<b>更多功能</b><span></span></div>"+
  sec("我的资产",[["💰","钱包"],["🎟","优惠券"],["🪙","奈索币"],["📦","我的订单"]])+
  sec("常用工具",[["◷","观看历史"],["⇄","转化记录"],["⬇","离线缓存"],["☆","稍后再看"],
   ["✂","剪辑工具"],["🎵","音乐库"],["📍","同城服务"],["🔍","扫一扫"]])+
  sec("创作经营",[["▣","创作者中心"],["📈","数据中心"],["💡","创作灵感"],["🛡","账号检测"],
   ["🛒","团购带货"],["🎁","活动中心"]]);
 document.getElementById("nxMoreBack").onclick=function(){page.hidden=true;};
 Array.prototype.forEach.call(page.querySelectorAll("[data-more-item]"),function(b){
  b.onclick=function(){
   if(b.dataset.moreItem==="扫一扫"){page.hidden=true;openScanPage();return;}
   page.innerHTML="<div class='nx-creator-head'><button type='button' id='nxMoreBack2'>‹</button>"+
    "<b>"+esc(b.dataset.moreItem)+"</b><span></span></div>"+
    "<p class='muted' style='padding:48px 16px;text-align:center'>这里空空如也</p>";
   document.getElementById("nxMoreBack2").onclick=function(){openMoreFunctions();};};});
}
