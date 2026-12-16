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
 setTimeout(function(){location.reload();},50);}}catch(e){}}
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
  try{if(v.srcObject)return;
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
probe();setInterval(rewriteVideos,1000);
window.NX_DOWNTIME50={restore:restore,snapshot:snapshot,cnServer:CN,
 cnMediaOk:function(){return cnMediaOk;}};
})();
