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
var MIRROR='https://gh-proxy.org/';
var lowOk=false,lowChecked=0;
function tailOf(u){u=String(u||'');
 var m=u.match(/\/(media-v\d+|media-low-v1|covers-v\d+)\/([\w.-]+)(?:[?#].*)?$/);
 return m?m[1]+'/'+m[2]:'';}
function lowTail(t){var m=/^media-v\d+\/(internal-\d+)\.mp4$/.exec(t||'');
 return m?'media-low-v1/'+m[1]+'-low.mp4':'';}
function candidates(u){
 var t=tailOf(u);if(!t)return[];
 if(t.indexOf('covers-')===0)return[MIRROR+GH+t,CN+'/media/'+t];
 var lt=lowTail(t),out=[];
 if(lt&&lowOk)out.push(MIRROR+GH+lt);
 out.push(MIRROR+GH+t);
 if(lt&&lowOk)out.push(CN+'/media/'+lt);
 out.push(CN+'/media/'+t);
 out.push('https://gh-proxy.com/'+GH+t);
 return out;}
function probeLow(){
 if(Date.now()-lowChecked<600000)return;lowChecked=Date.now();
 try{fetch(CN+'/media/media-low-v1/internal-586-low.mp4',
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
 try{el.dataset.nx51bypass='1';el.src=url;el.dataset.nx51bypass='';}
 catch(e){try{el.src=url;}catch(e2){}}}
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
    if(tailOf(o)&&o.indexOf('file:')!==0&&this.tagName==='VIDEO'){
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
 if(el&&el.tagName==='VIDEO'&&state&&state.get(el))nextLine(el,'error');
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
 var st=state&&state.get(act);if(!st)return;
 var buffered=0;
 try{if(act.buffered.length)
  buffered=act.buffered.end(act.buffered.length-1)-act.currentTime;}catch(e){}
 var playing=!act.paused&&act.readyState>=3&&buffered>0.2;
 if(playing||act.paused||act.dataset.nxUserPaused==='1'){
  st.stallSince=0;return;}
 if(!st.stallSince)st.stallSince=Date.now();
 else if(Date.now()-st.stallSince>2500)nextLine(act,'stall2.5s');}
setInterval(tick,700);tick();
window.NX_CNFAST52={candidates:candidates,tailOf:tailOf,lowTail:lowTail,
 nextLine:nextLine,lowOk:function(){return lowOk;},tick:tick};
})();
