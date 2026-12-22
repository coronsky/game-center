// 車ゲーム（ラボ叩き台）共通：画像・車の絵・音・画面
const $=id=>document.getElementById(id);
const IMG={};['colon_h','moon_h','colon_n','moon_n'].forEach(k=>{const i=new Image();i.src='../img/'+k+'.webp';IMG[k]=i});
const DRV={colon:{n:'コロン',c:'#e8553f',img:'colon_h'},moon:{n:'ムーン',c:'#2f7fd6',img:'moon_h'}};
const RIV=[{n:'ゴン太',c:'#f0b000',e:'🐕'},{n:'ショコラ',c:'#8a5a3b',e:'🐩'},{n:'モコ',c:'#9b5fd0',e:'🐶'},{n:'レオ',c:'#3fae4a',e:'🦮'},{n:'ブル蔵',c:'#555',e:'🐕‍🦺'},{n:'チャコ',c:'#ff8a1f',e:'🐾'},{n:'ジェット',c:'#e2508f',e:'🐕'}];
// 上から見た車（ang=0で上向き）。顔は回さずに運転席へ
function drawCar(c,x,y,ang,col,s,face,emo){
  c.save();c.translate(x,y);c.rotate(ang);
  c.fillStyle='rgba(0,0,0,.25)';rr(c,-11*s+2,-19*s+3,22*s,38*s,7*s);c.fill();
  c.fillStyle='#222';[[-12,-13],[8,-13],[-12,6],[8,6]].forEach(([a,b])=>{rr(c,a*s,b*s,4*s,8*s,2*s);c.fill()});
  c.fillStyle=col;rr(c,-10*s,-19*s,20*s,38*s,8*s);c.fill();
  c.fillStyle='rgba(255,255,255,.35)';rr(c,-7*s,-17*s,14*s,6*s,3*s);c.fill();
  c.fillStyle='#fff8';c.fillRect(-6*s,13*s,12*s,3*s);
  c.restore();
  c.save();c.translate(x,y);
  c.fillStyle='#fffaf0';c.beginPath();c.arc(0,0,9*s,0,7);c.fill();
  if(face&&IMG[face].complete){c.save();c.beginPath();c.arc(0,0,8.4*s,0,7);c.clip();c.drawImage(IMG[face],-10*s,-10*s,20*s,20*s);c.restore()}
  else if(emo){c.font=(12*s)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(emo,0,1*s)}
  c.restore();
}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
// 音
let AC=null;
function tone(f,d,t,v,dl){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume();const o=AC.createOscillator(),g=AC.createGain(),s=AC.currentTime+(dl||0);o.type=t||'sine';o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v||.06,s+.01);g.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(g);g.connect(AC.destination);o.start(s);o.stop(s+d+.02)}catch(e){}}
const SE={cd:()=>tone(660,.15,'square',.04),go:()=>tone(1320,.35,'square',.05),hit:()=>{tone(140,.25,'sawtooth',.06);tone(90,.3,'square',.04,.05)},get:()=>[880,1320].forEach((f,i)=>tone(f,.1,'triangle',.06,i*.06)),win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.2,'triangle',.07,i*.12)),lose:()=>[392,330,262].forEach((f,i)=>tone(f,.25,'triangle',.05,i*.15))};
// エンジン音
let eng=null;function engine(on,v){try{if(!AC)return;if(on&&!eng){const o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';g.gain.value=.012;o.connect(g);g.connect(AC.destination);o.start();eng={o,g}}if(eng){if(!on){eng.o.stop();eng=null;return}eng.o.frequency.value=50+v*90}}catch(e){}}
const coins=()=>{try{return (JSON.parse(localStorage.getItem('mcgc_p'))||{}).coins||0}catch(e){return 0}};
const ld=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
// 入力：左右（画面の左半分／右半分を押す、ボタン、キーボード）
const IN={l:0,r:0,a:0,tx:null};
function bindHold(el,k){const on=e=>{e.preventDefault();IN[k]=1;el.classList.add('on')},off=()=>{IN[k]=0;el.classList.remove('on')};el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointerleave',off);el.addEventListener('pointercancel',off)}
addEventListener('keydown',e=>{if(e.key==='ArrowLeft')IN.l=1;if(e.key==='ArrowRight')IN.r=1;if(e.key==='ArrowUp'||e.key===' ')IN.a=1});
addEventListener('keyup',e=>{if(e.key==='ArrowLeft')IN.l=0;if(e.key==='ArrowRight')IN.r=0;if(e.key==='ArrowUp'||e.key===' ')IN.a=0});
function fmt(t){const m=Math.floor(t/60),s=t%60;return m+':'+(s<10?'0':'')+s.toFixed(2)}
function stars(n){return '★'.repeat(n)+'☆'.repeat(3-n)}
function showRes(h){$('res').innerHTML='<div class="box">'+h+'</div>';$('res').classList.add('on')}
function hideRes(){$('res').classList.remove('on')}
