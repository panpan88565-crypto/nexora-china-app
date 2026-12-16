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
 var c=cnUrl(u);return c||u;}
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
  try{if(el.srcObject)return;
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
setInterval(sweep,800);setInterval(probe,30000);
window.NX_CNROUTE51={cnServer:CN,tailOf:tailOf,cnUrl:cnUrl,
 rewriteUrl:rewriteUrl,isMediaUrl:isMediaUrl,
 isManifestUrl:isManifestUrl,fallbackStats:fallbackStats,
 cnDown:function(){return now()<cnDownUntil;},sweep:sweep,probe:probe};
})();
