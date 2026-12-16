/* 4.18.54 R2低码率优先(西欧WEUR bucket nexora-media)。
   r2.dev大陆可达性未知:仅已迁移ID走R2首发,卡住/出错单调切
   原镜像->杭州->备用镜像->原画,不黑屏不清登录。
   已迁移集=低码率样本+精选39;全量迁移后扩集/去集。 */
(function(){
'use strict';
var R2='https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev';
var CN='http://118.178.227.224';
var MIRROR='https://gh-proxy.org/',MIRROR2='https://gh-proxy.com/';
var GH='https://github.com/panpan88565-crypto/nexora-china-app/releases/download/';
var IDS={200:1,321:1,442:1,563:1,684:1,622:1,623:1,624:1,625:1,626:1,
 629:1,633:1,641:1,643:1,651:1,653:1,681:1,682:1,683:1};
for(var i=655;i<=679;i++)IDS[i]=1;
function tailOf(u){var m=String(u||'').match(/\/(media-v\d+|covers-v\d+|media-low-v\d+)\/([^?#]+)/);
 return m?m[1]+'/'+m[2]:null;}
function idOf(t){var m=t&&t.match(/internal-(\d+)/);return m?+m[1]:0;}
function lowTail(t){if(!t||t.indexOf('media-')!==0)return null;
 var f=t.split('/')[1];if(/-low\.mp4$/.test(f))return 'media-low-v1/'+f;
 return 'media-low-v1/'+f.replace(/\.mp4$/,'-low.mp4');}
function candidates(orig,lowOk){
 var t=tailOf(orig);if(!t)return[orig];
 var lt=lowTail(t),out=[];
 if(lt&&IDS[idOf(t)])out.push(R2+'/'+lt);       /* R2低码率首发 */
 var base=(lowOk&&lt)?lt:t;
 out.push(MIRROR+GH+base);                      /* 原镜像 */
 out.push(CN+'/media/'+base);                   /* 杭州 */
 out.push(MIRROR2+GH+base);                     /* 备用镜像 */
 if(base!==t)out.push(MIRROR+GH+t);             /* 回原画 */
 return out;}
window.__nxStore54={candidates:candidates,R2:R2,IDS:IDS,tailOf:tailOf};
})();
