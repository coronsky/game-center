// 1面チュートリアルの 案内（画面を照らす・ふきだし・さわれる所を しぼる）と、あそびかたの 動画
// 使い方：MCTut.start(steps,{img,end}) ／ step={t,x,hole,ok,btn,when,enter,top,light,tap,quiet}
//  hole: 'セレクタ' または ()=>[左,上,右,下]（getBoundingClientRect と同じ 数え方）
//  ok  : さわれる 所の セレクタ（省略すると どこも さわれない）／ when: 0.1秒ごとに 見て trueで つぎへ
(function(){
if(window.MCTut)return;
var BASE=(document.currentScript&&document.currentScript.src||'').replace(/tutor\.js.*$/,'');
var E=null,ST=null,i=0,O={},iv=0,T={on:false};
var q=function(k){return E.querySelector(k)};
T.done=function(id){try{return !!localStorage.getItem('mctu_'+id)}catch(e){return true}};
T.mark=function(id){try{localStorage.setItem('mctu_'+id,'1')}catch(e){}};
function ui(){if(E)return;var c=document.createElement('style');c.textContent='#mcT{position:fixed;inset:0;z-index:2147482000;display:none;pointer-events:none;font-family:"Zen Maru Gothic",sans-serif;color:#5a3d2b}#mcT.on{display:block}#mcT *{box-sizing:border-box}#mcT.qt .h,#mcT.qt .b{opacity:0;pointer-events:none!important}'+
'#mcT .h{position:absolute;border-radius:14px;box-shadow:0 0 0 3px #ffd34a,0 0 0 200vmax rgba(20,10,5,.55);transition:left .2s,top .2s,width .2s,height .2s}#mcT.lt .h{box-shadow:0 0 0 3px #ffd34a,0 0 0 200vmax rgba(20,10,5,.16)}#mcT .h.no{box-shadow:0 0 0 200vmax rgba(20,10,5,.5)}#mcT.lt .h.no{box-shadow:none}'+
'#mcT .b{position:absolute;left:10px;right:10px;margin:0 auto;max-width:400px;background:#fffaf1;border:3px solid #c9a06a;border-radius:18px;padding:8px 10px;box-shadow:0 8px 22px rgba(0,0,0,.35);pointer-events:auto;transition:opacity .15s}'+
'#mcT .r{display:flex;align-items:center;gap:8px}#mcT .r img{width:38px;height:38px;object-fit:contain;flex:none}#mcT .r b{flex:1;font-size:16.5px;font-weight:900;line-height:1.3}#mcT .x{font-size:14px;line-height:1.55;font-weight:700;margin:3px 2px 2px}'+
'#mcT button{font:inherit;font-weight:900;font-size:13px;border-radius:13px;border:2px solid #c9a06a;background:transparent;color:inherit;padding:6px 11px;cursor:pointer;white-space:nowrap}#mcT .n{display:block;width:100%;background:#56705A;border-color:#56705A;color:#fff;font-size:15px;padding:9px;margin-top:7px}'+
'#mcT .f{position:absolute;width:46px;margin:-4px 0 0 -18px;display:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45));animation:mcTf .9s ease-in-out infinite}#mcT.tp .f{display:block}@keyframes mcTf{0%,100%{transform:translateY(10px)}50%{transform:translateY(0)}}'+
'.mcVid{margin:4px 0 12px;text-align:center}.mcVid video{width:min(100%,230px);border-radius:14px;border:3px solid #c9a06a;background:#2a1c12;display:block;margin:0 auto 5px}.mcVid figcaption{font-size:12.5px;font-weight:900;line-height:1.4}.mcVid button{font:inherit;font-weight:900;font-size:14px;margin-top:7px;padding:9px 16px;border-radius:14px;border:2px solid #56705A;background:#56705A;color:#fff;cursor:pointer}';document.head.appendChild(c);
 E=document.createElement('div');E.id='mcT';E.innerHTML='<div class="h"></div><img class="f" src="'+BASE+'img/rd/ic/finger.webp" alt=""><div class="b" role="dialog" aria-label="チュートリアル"><div class="r"><img alt=""><b></b><button class="s">とばす</button></div><div class="x"></div><button class="n"></button></div>';
 document.documentElement.appendChild(E); // bodyの 拡大（文字サイズ）の 影響を うけない所
 q('.s').onclick=function(){T.end(true)};q('.n').onclick=function(){T.next()}}
// bodyの 拡大で 座標の 数え方が ブラウザごとに ちがうので、目印で はかって 直す
function zk(){var m=document.createElement('i');m.style.cssText='position:fixed;left:100px;top:0;width:1px;height:1px';document.body.appendChild(m);var l=m.getBoundingClientRect().left||100;m.remove();return (parseFloat(document.body.style.zoom)||1)*100/l}
function rect(){var h=ST[i].hole;if(!h)return null;if(typeof h==='function'){var a=h();if(!a)return null;var z=zk();return a.map(function(v){return v*z})}
 var e=document.querySelector(h);if(!e||!e.getClientRects().length)return null;var r=e.getBoundingClientRect(),k=zk();return [r.left*k,r.top*k,r.right*k,r.bottom*k]}
function place(){if(!T.on)return;var s=ST[i],r=rect(),h=q('.h'),b=q('.b'),H=innerHeight,W=innerWidth,bh=b.offsetHeight;
 if(!r){h.className='h no';h.style.cssText='left:'+W/2+'px;top:'+H/2+'px;width:0;height:0';b.style.top=(s.top!=null?s.top:Math.max(8,(H-bh)/2))+'px';return}
 var p=5,x0=Math.max(4,r[0]-p),y0=Math.max(4,r[1]-p),x1=Math.min(W-4,r[2]+p),y1=Math.min(H-4,r[3]+p);h.className='h';h.style.cssText='left:'+x0+'px;top:'+y0+'px;width:'+Math.max(0,x1-x0)+'px;height:'+Math.max(0,y1-y0)+'px';
 var f=q('.f');f.style.left=(x0+x1)/2+'px';f.style.top=(y0+y1)/2+'px';
 var dn=y1+12+(s.tap?34:0),up=y0-12-bh,ty=s.top!=null?s.top:dn+bh<=H-6?dn:up>=6?up:H-bh-6;
 if(s.top!=null&&y0<ty+bh+4&&y1>ty)ty=dn+bh<=H-6?dn:up>=6?up:ty;b.style.top=ty+'px'}
function show(){var s=ST[i];T.i=i;E.className='on'+(s.quiet?' qt':'')+(s.light?' lt':'')+(s.tap?' tp':'');if(s.enter)s.enter();if(!T.on||ST[i]!==s)return;
 q('.r b').textContent=s.t||'';q('.x').innerHTML=typeof s.x==='function'?s.x():(s.x||'');q('.r img').src=s.img||O.img||BASE+'img/colon.webp';q('.n').style.display=s.btn?'':'none';q('.n').textContent=s.btn||'';
 var r=rect();if(r&&!s.quiet&&!s.nos){if(r[3]>innerHeight-10)scrollBy(0,r[3]-innerHeight+24);else if(r[1]<4)scrollBy(0,r[1]-24)}place()}
T.start=function(steps,o){ui();ST=steps;O=o||{};i=0;T.on=true;document.documentElement.classList.add('mcTon');clearInterval(iv);iv=setInterval(function(){if(!T.on)return;var s=ST[i];if(s.when&&s.when())T.next();else place()},100);show()};
T.next=function(){if(!T.on)return;if(i>=ST.length-1)return T.end(false);i++;show()};
T.end=function(sk){if(!T.on)return;T.on=false;clearInterval(iv);E.className='';document.documentElement.classList.remove('mcTon');var f=O.end;if(f)f(!!sk)};
function ok(e){if(!T.on)return true;var t=e.target;if(!t||!t.closest)return true;if(t.closest('#mcT,#mcHome,#mcHomeAsk,#homeBtn,#vtBtn,#mcBgm,#mcSizeBtn'))return true;var s=ST[i];return !s.quiet&&!!s.ok&&!!t.closest(s.ok)}
['pointerdown','mousedown','touchstart','touchend','click'].forEach(function(n){addEventListener(n,function(e){if(!ok(e)){e.stopPropagation();if(e.cancelable&&n!=='touchstart'&&n!=='touchend')e.preventDefault()}},{capture:true,passive:false})});
addEventListener('resize',place);addEventListener('scroll',place,{passive:true});
// あそびかたの 動画：見える所に 来てから 読みこんで、音なしで くり返し 再生
T.video=function(box,id,cap,onTry){if(typeof box==='string')box=document.querySelector(box);if(!box||box.querySelector('.mcVid'))return;ui();var f=document.createElement('figure');f.className='mcVid';
 f.innerHTML='<video muted loop playsinline webkit-playsinline controls preload="none" poster="'+BASE+'video/'+id+'.webp"></video><figcaption>'+(cap||'1面を 動画で 見てみよう')+'</figcaption>'+(onTry?'<button type="button">チュートリアルを やってみる</button>':'');
 var v=f.querySelector('video');v.muted=true;v.dataset.src=BASE+'video/'+id+'.mp4';if(onTry)f.querySelector('button').onclick=function(){v.pause();onTry()};
 box.insertBefore(f,box.firstChild);var vis=function(on){if(on){if(!v.src)v.src=v.dataset.src;var p=v.play();if(p&&p.catch)p.catch(function(){})}else v.pause()};
 if('IntersectionObserver' in window)new IntersectionObserver(function(a){vis(a[a.length-1].isIntersecting)},{threshold:.2}).observe(f);else v.src=v.dataset.src};
// ★の とりかた：rows=[★1の条件,★2,★3]。stars=表だけ ／ starSteps=「けっかが 出るのを まつ → 表を 見せる」の 2ステップ（クリアの あとに 入れる）
T.stars=function(rows,note){return '<div style="margin:4px 0">'+rows.map(function(r,k){return '<div style="display:flex;gap:8px;align-items:center;padding:6px 4px;border-top:1px dashed #d9bd8f"><span style="flex:none;width:54px;color:#eaa417;font-size:16px;letter-spacing:-1px;white-space:nowrap">'+'★★★'.slice(0,k+1)+'</span><span style="flex:1">'+r+'</span></div>'}).join('')+'</div>'+(note?'<div style="font-size:12.5px;opacity:.85">'+note+'</div>':'')};
T.starSteps=function(shown,rows,note){var z=0;return [{quiet:true,light:true,enter:function(){z=Date.now()},when:function(){return Date.now()-z>600&&(shown()||Date.now()-z>7000)}},{t:'★を 3つ とるには？',x:T.stars(rows,note),btn:'けっかを 見る'}]};
// あそびかたに「はじめての あんない」ボタンを 足す（動画のない ゲーム用）
T.again=function(box,fn){if(typeof box==='string')box=document.querySelector(box);if(!box)return;var b=document.createElement('button');b.type='button';b.className='btn c mcAgain';b.style.cssText='width:100%;margin:4px 0 10px';b.textContent='はじめての あんないを 見る';b.onclick=fn;box.insertBefore(b,box.firstChild)};
window.MCTut=T;
})();
