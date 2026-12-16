/* 4.18.53 纯流式:停本地导入/整文件下载/本地库存推送。
   用户2026-12-16「不想再存本地,使劲往本地里面导了」。
   当前条低码率优先Range流式;只预取下一条封面+首分片256KB
   (fetch Range,不落盘/不进Cache/不写localStorage);
   非当前preload=none;卡住单调切线 原镜像->杭州->备用镜像;
   封面先显,首帧前不黑屏。不删点赞收藏,不清登录。 */
(function(){
'use strict';
if(window.__nxStream53)return;window.__nxStream53=1;
var CN='http://118.178.227.224';
var MIRROR='https://gh-proxy.org/';
var MIRROR2='https://gh-proxy.com/';
var GH='https://github.com/panpan88565-crypto/nexora-china-app/releases/download/';
var lowOk=false,lowProbed=false;
function tailOf(u){var m=String(u||'').match(/\/(media-v\d+|covers-v\d+|media-low-v\d+)\/([^?#]+)/);
 return m?m[1]+'/'+m[2]:null;}
function lowTail(t){if(!t||t.indexOf('media-')!==0)return null;
 var f=t.split('/')[1];if(/-low\.mp4$/.test(f))return 'media-low-v1/'+f;
 return 'media-low-v1/'+f.replace(/\.mp4$/,'-low.mp4');}
function candidates(orig){
 var t=tailOf(orig);if(!t)return[orig];
 var lt=lowOk?lowTail(t):null,base=lt||t,out=[];
 out.push(MIRROR+GH+base);            /* 原镜像首发流式 */
 out.push(CN+'/media/'+base);         /* 杭州大陆 */
 out.push(MIRROR2+GH+base);           /* 备用镜像 */
 if(lt)out.push(MIRROR+GH+t);         /* 低码率全挂回原画 */
 return out;}
/* 1) 彻底停本地导入:原生整文件下载变空操作 */
try{if(typeof NexoraNative!=='undefined'){
 NexoraNative.flowDownload=function(){return false;};
 NexoraNative.flowDownload.__nx53=1;
 if(NexoraNative.flowPrefetch)NexoraNative.flowPrefetch=function(){return false;};
}}catch(e){}
/* 2) 本地库存键不写(登录/点赞/收藏键放行) */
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
  if(t){v.dataset.nx53orig=GH+t;return candidates(GH+t)[0];}
  return null;}
 return null;}
/* 4) 封面先显+首帧前不黑屏 */
function coverFirst(v){
 var t=tailOf(v.dataset.nx53orig||v.getAttribute('src')||'');
 if(t&&t.indexOf('media-')===0&&!v.poster){
  var c='covers-v1/'+t.split('/')[1].replace(/(-low)?\.mp4$/,'.jpg');
  try{v.poster=MIRROR+GH+c;}catch(e){}}
 if(v.readyState<2){v.style.background='#000';}
 var show=function(){v.style.opacity='1';};
 v.addEventListener('loadeddata',show);
 v.addEventListener('playing',show);}
/* 5) 卡住单调切线,不横跳 */
var state=new WeakMap();
function applyVideo(v,orig){
 var list=candidates(orig);
 state.set(v,{orig:orig,list:list,idx:0,stallSince:0});
 v.dataset.nx53orig=orig;
 coverFirst(v);
 var pos=0;try{pos=v.currentTime||0;}catch(e){}
 v.src=list[0];
 if(pos>0.5){var seek=function(){try{v.currentTime=pos;}catch(e){}
   v.removeEventListener('loadedmetadata',seek);};
  v.addEventListener('loadedmetadata',seek);}
 var p=v.play&&v.play();if(p&&p.catch)p.catch(function(){});
 return true;}
function nextLine(v,why){
 var st=state.get(v);if(!st)return false;
 if(st.idx>=st.list.length-1)return false;
 st.idx++;st.stallSince=0;
 try{localStorage.setItem('nxStream53Line',JSON.stringify(
  {idx:st.idx,why:why,at:Date.now()}));}catch(e){}
 var pos=0;try{pos=v.currentTime||0;}catch(e){}
 v.src=st.list[st.idx];
 if(pos>0.5){var seek=function(){try{v.currentTime=pos;}catch(e){}
   v.removeEventListener('loadedmetadata',seek);};
  v.addEventListener('loadedmetadata',seek);}
 var p=v.play&&v.play();if(p&&p.catch)p.catch(function(){});
 return true;}
/* 6) 低码率探活(只探一次,成功才优先) */
function probeLow(){
 if(lowProbed)return;lowProbed=true;
 try{fetch(CN+'/media/media-low-v1/internal-586-low.mp4',
  {headers:{Range:'bytes=0-1023'}}).then(function(r){
   lowOk=(r.status===206||r.status===200);
   if(r.body&&r.body.cancel)r.body.cancel();
  }).catch(function(){lowOk=false;});}catch(e){}}
/* 7) 只预取下一条封面+首分片,不整文件/不落盘 */
var prefetched={};
function prefetchNext(videos,act){
 var idx=videos.indexOf(act);if(idx<0||idx+1>=videos.length)return;
 var nxt=videos[idx+1];
 var orig=nxt.dataset.nx53orig||nxt.getAttribute('src')||'';
 var t=tailOf(orig);if(!t||prefetched[t])return;prefetched[t]=1;
 coverFirst(nxt);
 var url=candidates(orig)[0];
 try{var ctl=('AbortController' in window)?new AbortController():null;
  fetch(url,{headers:{Range:'bytes=0-262143'},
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
 if(document.hidden)return;probeLow();
 var videos=[].slice.call(document.querySelectorAll('video'));
 var act=activeVideo(videos);if(!act)return;
 videos.forEach(function(v){
  if(v===act||v.srcObject)return;
  try{if(!v.paused)v.pause();v.preload='none';}catch(e){}});
 try{act.preload='auto';}catch(e){}
 var conv=streamSrc(act);
 if(conv){applyVideo(act,act.dataset.nx53orig);}
 else{var src=act.getAttribute('src')||'';
  if(src&&tailOf(src)&&!state.get(act))
   applyVideo(act,act.dataset.nx53orig||src);}
 prefetchNext(videos,act);
 var st=state.get(act);if(!st)return;
 var buffered=0;
 try{if(act.buffered.length)
  buffered=act.buffered.end(act.buffered.length-1)-act.currentTime;}catch(e){}
 var playing=!act.paused&&act.readyState>=3&&buffered>0.2;
 if(playing||act.paused||act.dataset.nxUserPaused==='1'){
  st.stallSince=0;return;}
 if(!st.stallSince)st.stallSince=Date.now();
 else if(Date.now()-st.stallSince>2500)nextLine(act,'stall2.5s');}
document.addEventListener('error',function(e){
 var el=e.target;
 if(el&&el.tagName==='VIDEO'&&state.get(el))nextLine(el,'error');
},true);
setInterval(tick,700);tick();
window.NX_STREAM53={candidates:candidates,tailOf:tailOf,
 lowTail:lowTail,nextLine:nextLine,applyVideo:applyVideo,
 tick:tick,lowOk:function(){return lowOk;}};
})();
