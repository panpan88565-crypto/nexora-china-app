/* 4.18.55 R2低码率全量首发(西欧WEUR bucket nexora-media)。
   全部条目(1-684及以后)一律R2低码率首发,不再有IDS白名单;
   卡住>2.5s/出错单调切:杭州低码率->原镜像原画->备用镜像原画
   ->杭州原画。播放键冻结(paused且readyState<3,或waiting/
   stalled持续,非用户暂停)先自动重载当前源一次(保留进度+
   play()),仍冻结再切下一线路。纯流式不存本地,不清登录,
   封面poster优先不变。maint-20261216.js内含同一逻辑。 */
(function(){
'use strict';
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
var CN='http://118.178.227.224';
var MIRROR='https://gh-proxy.org/',MIRROR2='https://gh-proxy.com/';
var GH='https://github.com/panpan88565-crypto/nexora-china-app/releases/download/';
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
 var out=[R2+'/'+lt,          /* 1 R2低码率首发(全量) */
  CN+'/media/'+lt,            /* 2 杭州低码率 */
  MIRROR+GH+ot,               /* 3 原镜像原画 */
  MIRROR2+GH+ot,              /* 4 备用镜像原画 */
  CN+'/media/'+ot];           /* 5 杭州原画 */
 return out.filter(function(u,i){return out.indexOf(u)===i;});}
/* 冻结/卡顿决策(纯函数,供桩测;maint tick同逻辑):
   s={paused,readyState,waitingMs,stallMs,userPaused,ended,
      reloadUsed,error} -> 'none'|'reload'|'next'|'play' */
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
var api={candidates:candidates,decide:decide,R2:R2,CN:CN,
 tailOf:tailOf,lowTail:lowTail,origTail:origTail,idOf:idOf,
 version:'4.18.55'};
if(typeof window!=='undefined')window.__nxStore55=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
