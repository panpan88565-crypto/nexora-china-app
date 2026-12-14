// 奈索拉开屏：黑底 + LOGO + 中文名 + 底部版本号，约1.1秒进首页，无广告无跳过。
// 版本单一来源：window.NEXORA_VERSION（本文件定义）。v4.17.15 为第一阶段
// 最后大版本，之后只走资源更新不升版：APP_VERSION 不动，资源包更新只改
// RESOURCE_VERSION（如 r20261215），开屏显示「v4.17.15 · 资源 r20261215」。
// index.html 内联开屏里的版本号文字须与此处保持一致（首帧即显示，防闪烁）。
(function(){
  var APP_VERSION="4.17.15";        // 与 package.json / update-manifest 对齐
  var RESOURCE_VERSION="r20261215"; // 资源包版本，资源更新时只改这里
  try{
    var native="";
    if(window.NexoraNative&&NexoraNative.getAppVersion){
      var v=JSON.parse(NexoraNative.getAppVersion()||"{}");
      if(v&&v.versionName)native=String(v.versionName);
    }
    // 真机以原生包 versionName 为准；资源版本始终附在后面
    var shown="v"+(native||APP_VERSION)+" · 资源 "+RESOURCE_VERSION;
    window.NEXORA_VERSION={app:native||APP_VERSION,resource:RESOURCE_VERSION,
      label:shown};
    if(localStorage.getItem('nexora_splash_off')==='1'){
      var off=document.getElementById('nexoraSplash');
      if(off)off.remove();
      document.documentElement.style.background='#fff';
      document.body.style.background='#fff';return;
    }
    function addVersion(el){
      if(!el)return;
      var exist=el.querySelector('.nx-splash-ver');
      if(exist){exist.textContent=shown;return;}
      var ver=document.createElement('div');
      ver.className='nx-splash-ver';
      ver.textContent=shown;
      ver.style.cssText='position:absolute;left:0;right:0;'
        +'bottom:calc(env(safe-area-inset-bottom) + 34px);text-align:center;'
        +'color:rgba(255,255,255,.62);font-size:13px;letter-spacing:.08em';
      el.appendChild(ver);
    }
    function dismiss(el){
      setTimeout(function(){
        document.documentElement.style.background='#fff';
        document.body.style.background='#fff';
        el.style.opacity='0';
        setTimeout(function(){el.remove();},420);
      },1100);
    }
    var inline=document.getElementById('nexoraSplash');
    if(inline){addVersion(inline);dismiss(inline);return;}
    var el=document.createElement('div');el.id='nexoraSplash';
    el.setAttribute('role','img');el.setAttribute('aria-label','奈索拉');
    el.style.cssText='position:fixed;inset:0;z-index:9999;background:#000;display:flex;'
      +'flex-direction:column;align-items:center;justify-content:center;gap:28px;'
      +'opacity:1;transition:opacity .4s ease';
    el.innerHTML='<img src="assets/icon-512.png" alt="" '
      +'style="width:min(42vw,180px);height:min(42vw,180px);border-radius:36px;display:block">'
      +'<div style="color:#fff;font-size:44px;font-weight:800;letter-spacing:.22em;text-indent:.22em">奈索拉</div>';
    document.body.appendChild(el);
    addVersion(el);
    dismiss(el);
  }catch(e){}
})();
