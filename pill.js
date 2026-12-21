// 横長のボタン画像（両はしが丸いピル形）を横に引きのばしても、両はしが半円のまま崩れないようにする共通スクリプト
// 使い方：<script src="../pill.js"></script> を読み込んで MCPill('.btn, .pill') のように対象を登録する（飾りつきは MCPill('#go',0.65)）
// しくみ：背景画像を border-image に置きかえ、左右のはしを「高さの半分」の幅で描く（真ん中だけが伸びる）
(function(){
  var SELS=[], RT=new Map(), done=new Set(), size={}, ro=null, tm=0;
  function natural(url,cb){
    if(size[url]) return cb(size[url]);
    var im=new Image(); im.onload=function(){ size[url]={w:im.naturalWidth,h:im.naturalHeight}; cb(size[url]); }; im.src=url;
  }
  function reset(el){
    ['background-image','border-image','border-style','border-width'].forEach(function(p){ el.style.removeProperty(p); });
  }
  function fix(el,rt){
    reset(el);
    var m=getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
    var h=el.offsetHeight;
    if(!m||!h) return;
    var url=m[1];
    el.style.setProperty('background-image','none','important');
    natural(url,function(d){
      var r=rt||.5, s=Math.round(d.h*r), cap=Math.min(h*r, el.offsetWidth/2);
      el.style.setProperty('border-style','solid','important');
      el.style.setProperty('border-width','0','important');
      el.style.setProperty('border-image','url("'+url+'") 0 '+s+' fill / 0 '+cap+'px stretch','important');
    });
  }
  function run(){
    tm=0;
    var now=new Set();
    SELS.forEach(function(sel){ document.querySelectorAll(sel).forEach(function(el){ now.add(el); RT.set(el,SELS.r[sel]); }); });
    done.forEach(function(el){ if(!now.has(el)){ reset(el); if(ro) ro.unobserve(el); done.delete(el); } });
    now.forEach(function(el){ fix(el,RT.get(el)); if(!done.has(el)){ done.add(el); if(ro) ro.observe(el); } });
  }
  function later(){ if(!tm) tm=requestAnimationFrame(run); }
  if(window.ResizeObserver) ro=new ResizeObserver(later);
  new MutationObserver(function(ms){
    // 自分で書きかえた style の変化は無視する
    for(var i=0;i<ms.length;i++){ if(ms[i].type!=='attributes'||ms[i].attributeName!=='style'){ later(); return; } }
  }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','data-vt','data-theme','style']});
  SELS.r={};
  // 第2引数：はしの幅（高さに対する割合。ふつうは0.5＝半円。はしに飾りがある画像は少し大きくする）
  window.MCPill=function(sel,r){ SELS.push(sel); SELS.r[sel]=r; if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',later); else later(); };
})();
