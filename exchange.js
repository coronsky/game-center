// Coron & Moon ゲームセンター：こうかんじょ（共通コインの使い道：ワンコ図鑑ガチャ・バッジ・称号）
// トップページ（index.html）だけが読み込む。共通コイン(coin)のみ使用。現金・有料通貨とは無関係。
// 保存：mcgc_x（図鑑・バッジ・称号・統計・連続ログイン）。コイン残高は mcgc_p（既存）。
(()=>{
'use strict';
const H=window.MC_HOST; if(!H) return;
const XK='mcgc_x';

// ---- 商品表（価格などはここだけで管理。ゲーム内には書かない）----
const PRODUCTS={
  gacha1 :{name:'ガチャ1回',  price:50,  enabled:true},
  gacha10:{name:'ガチャ10回', price:450, enabled:true},   // R以上1枚確定
  // 以下は将来用（素材や各ゲームへの組み込みが必要なため、いまは非表示）
  hintTicket:{name:'ヒント券',price:30,enabled:false},
  bgmPack   :{name:'BGMパック',price:300,enabled:false},
  dressup   :{name:'きせかえ',price:200,enabled:false},
  themePack :{name:'限定テーマ',price:500,enabled:false}
};
const RATES={N:70,R:25,SR:5}, REFUND={N:10,R:20,SR:40}, RNAME={N:'ノーマル',R:'レア',SR:'スーパーレア'};

// ---- 図鑑カード（スライドパズルの写真18枚を使用）----
const NAMES=["夕やけベンチ","ピクニック","縁側のふたり","花かんむり","あじさい","雪の庭","コスモス","ボールだ！","縁側ごろん","雪あそび","雨の日","パンづくり","雪の窓辺","毛布ぐるぐる","公園さんぽ","夕やけ海","チューリップ","もみじ参道"];
const SRI=[3,7,17], RI=[1,5,9,11,13,15];
const CARDS=NAMES.map((n,i)=>({id:'c'+String(i+1).padStart(2,'0'),n,r:SRI.includes(i)?'SR':RI.includes(i)?'R':'N',img:'slide/pz/p'+String(i+1).padStart(2,'0')+'.webp',th:'slide/pz/t'+String(i+1).padStart(2,'0')+'.webp'}));

// ---- データ ----
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const yest=()=>{const d=new Date();d.setDate(d.getDate()-1);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const loadX=()=>{ let x={}; try{ x=JSON.parse(localStorage.getItem(XK)||'{}')||{}; }catch(e){}
  x.v=1; x.cards=x.cards||{}; x.badges=x.badges||{}; x.title=x.title||''; x.st=x.st||{}; x.st.plays=x.st.plays||0; x.st.wins=x.st.wins||0; x.st.clears=x.st.clears||0; x.st.games=x.st.games||[];
  x.login=x.login||{last:'',streak:0,max:0}; x.first=x.first||{}; return x; };
const saveX=x=>{ try{ localStorage.setItem(XK,JSON.stringify(x)); }catch(e){} };
const syncCoins=()=>{ try{ const Q=JSON.parse(localStorage.getItem('mcgc_p')||'{}'); if(typeof Q.coins==='number') H.P.coins=Q.coins; }catch(e){} };
const life=()=>H.P.coins+(H.P.spent||0);

// ---- バッジ ----
const owned=x=>CARDS.filter(c=>x.cards[c.id]>0).length;
const BADGES=[
  {id:'first',  n:'はじめの一歩',   d:'ゲームを1回あそぶ',        v:x=>x.st.plays,           g:1,   rw:10},
  {id:'play10', n:'あそびはじめ',   d:'ゲームを10回あそぶ',       v:x=>x.st.plays,           g:10,  rw:20},
  {id:'play100',n:'ゲームマニア',   d:'ゲームを100回あそぶ',      v:x=>x.st.plays,           g:100, rw:100},
  {id:'win10',  n:'しょうぶし',     d:'CPUに10回勝つ',            v:x=>x.st.wins,            g:10,  rw:30},
  {id:'win50',  n:'しょうぶの達人', d:'CPUに50回勝つ',            v:x=>x.st.wins,            g:50,  rw:100},
  {id:'clr10',  n:'パズルすき',     d:'パズルを10回クリア',       v:x=>x.st.clears,          g:10,  rw:30},
  {id:'clr50',  n:'パズル名人',     d:'パズルを50回クリア',       v:x=>x.st.clears,          g:50,  rw:100},
  {id:'kind5',  n:'いろいろあそび', d:'5種類のゲームであそぶ',    v:x=>x.st.games.length,    g:5,   rw:30},
  {id:'kind15', n:'たんけんか',     d:'15種類のゲームであそぶ',   v:x=>x.st.games.length,    g:15,  rw:80},
  {id:'st3',    n:'3日つづけて',    d:'3日れんぞくでログイン',    v:x=>x.login.max,          g:3,   rw:20},
  {id:'st7',    n:'1しゅうかん',    d:'7日れんぞくでログイン',    v:x=>x.login.max,          g:7,   rw:50},
  {id:'st30',   n:'ゲームセンターの主', d:'30日れんぞくでログイン',v:x=>x.login.max,         g:30,  rw:150},
  {id:'zoo9',   n:'図鑑はんぶん',   d:'図鑑を9枚あつめる',        v:x=>owned(x),             g:9,   rw:50},
  {id:'zoo18',  n:'ワンコ博士',     d:'図鑑を18枚コンプリート',   v:x=>owned(x),             g:18,  rw:200},
  {id:'sr1',    n:'キラキラ発見',   d:'スーパーレアを引く',       v:x=>CARDS.filter(c=>c.r==='SR'&&x.cards[c.id]>0).length, g:1, rw:30},
  {id:'coin1k', n:'コインためびと', d:'コインを合計1,000ためる',  v:()=>life(),              g:1000,rw:50},
  {id:'coin5k', n:'コイン大富豪',   d:'コインを合計5,000ためる',  v:()=>life(),              g:5000,rw:150}
];
function checkBadges(){ const x=loadX(), got=[];
  BADGES.forEach(b=>{ if(!x.badges[b.id] && b.v(x)>=b.g){ x.badges[b.id]=today(); got.push(b); } });
  if(got.length){ saveX(x); got.forEach((b,i)=>{ setTimeout(()=>{ H.addCoins(b.rw); H.toast('🏅 バッジ「'+b.n+'」 +'+b.rw); try{H.SFX.coin()}catch(e){} },400+i*1400); }); }
  return got; }

// ---- 連続ログイン（index.html のログインボーナスから呼ぶ。追加コインを返す）----
const LOGIN_EXTRA={3:10,7:30,14:50,30:100};
function onLogin(){ const x=loadX(), t=today(); if(x.login.last===t) return 0;
  x.login.streak = x.login.last===yest() ? x.login.streak+1 : 1; x.login.last=t; x.login.max=Math.max(x.login.max,x.login.streak);
  saveX(x); setTimeout(checkBadges,1500); return LOGIN_EXTRA[x.login.streak]||0; }
const streak=()=>{ const x=loadX(); return (x.login.last===today()||x.login.last===yest())?x.login.streak:0; };

// ---- ガチャ ----
function roll(guaranteeR){ let r=Math.random()*100, rar=r<RATES.SR?'SR':r<RATES.SR+RATES.R?'R':'N';
  if(guaranteeR&&rar==='N') rar='R'; const pool=CARDS.filter(c=>c.r===rar); return pool[Math.floor(Math.random()*pool.length)]; }
function pull(n){ const key=n===10?'gacha10':'gacha1', price=PRODUCTS[key].price; syncCoins();
  if(H.P.coins<price) return {err:`コインが足りないよ（あと ${price-H.P.coins}）`};
  H.P.coins-=price; H.P.spent=(H.P.spent||0)+price;
  const x=loadX(), res=[]; let refund=0, hasR=false;
  for(let i=0;i<n;i++){ const last=(i===n-1&&n===10&&!hasR); const c=roll(last); if(c.r!=='N') hasR=true;
    const isNew=!(x.cards[c.id]>0); x.cards[c.id]=(x.cards[c.id]||0)+1; if(!isNew) refund+=REFUND[c.r]; res.push({c,isNew}); }
  if(refund){ H.P.coins+=refund; H.P.spent-=refund; }
  saveX(x); H.save(); H.drawPlayer(); setTimeout(checkBadges,800);
  return {res,refund,price}; }

// ---- 画面 ----
const css=`
#exBtn{margin:10px 0 2px;display:flex;align-items:center;justify-content:center;gap:8px;position:relative}
#exBtn i{position:absolute;top:-4px;right:10px;background:#e74c3c;color:#fff;border-radius:10px;font:900 11px sans-serif;padding:2px 7px;font-style:normal;display:none}
#exBtn.new i{display:block}
.ex .cn{text-align:center;font-weight:900;font-size:14px;margin:2px 0 8px}
.ex .tbs{display:flex;gap:6px;margin-bottom:10px}.ex .tbs button{flex:1;border:none;border-radius:14px;padding:8px 4px;font:inherit;font-weight:900;font-size:13px;background:rgba(127,127,127,.2);color:var(--ink)}
.ex .tbs button.on{background:var(--main);color:#fff}
.ex .gbox{text-align:center;padding:6px 0}
.ex .gbtn{display:flex;gap:8px}.ex .gbtn .btn{flex:1}.ex .btn:disabled{opacity:.45}
.ex .rates{font-size:11.5px;color:var(--sub);line-height:1.7;margin-top:8px;text-align:center}
.ex .res{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;margin:10px 0}
.ex .cd{position:relative;border-radius:12px;overflow:hidden;border:3px solid #bbb;background:rgba(127,127,127,.15);aspect-ratio:1;animation:exPop .45s cubic-bezier(.2,1.4,.4,1) both}
.ex .cd img{width:100%;height:100%;object-fit:cover;display:block}
.ex .cd b{position:absolute;left:0;right:0;bottom:0;font-size:10.5px;padding:2px 3px;background:rgba(0,0,0,.55);color:#fff;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ex .cd .nw{position:absolute;top:3px;left:3px;background:#e74c3c;color:#fff;font:900 10px sans-serif;border-radius:8px;padding:1px 6px}
.ex .cd .ct{position:absolute;top:3px;right:3px;background:rgba(0,0,0,.6);color:#fff;font:900 10px sans-serif;border-radius:8px;padding:1px 6px}
.ex .cd.R{border-color:#4da3ff}.ex .cd.SR{border-color:#ffd34d;box-shadow:0 0 12px #ffd34d}
.ex .cd.lock{filter:grayscale(1) brightness(.5);border-color:#888}.ex .cd.lock::after{content:"？";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 30px sans-serif;color:#fff}
.ex .zoo{grid-template-columns:repeat(3,1fr)}
.ex .bd{display:flex;gap:10px;align-items:center;padding:8px 6px;border-bottom:1px solid rgba(127,127,127,.25)}
.ex .bd .bi{font-size:26px;width:34px;text-align:center}.ex .bd.lk .bi{filter:grayscale(1);opacity:.5}
.ex .bd .bt{flex:1}.ex .bd .bt b{display:block;font-size:14px}.ex .bd .bt small{font-size:11.5px;color:var(--sub)}
.ex .bd button{border:none;border-radius:12px;padding:6px 10px;font:inherit;font-weight:900;font-size:12px;background:rgba(127,127,127,.25);color:var(--ink)}
.ex .bd button.on{background:var(--main);color:#fff}
.ex .big{text-align:center}.ex .big img{width:100%;max-width:340px;border-radius:16px;border:3px solid #bbb}
.ex .big.SR img{border-color:#ffd34d;box-shadow:0 0 16px #ffd34d}.ex .big.R img{border-color:#4da3ff}
@keyframes exPop{0%{transform:scale(.3) rotate(-8deg);opacity:0}100%{transform:none;opacity:1}}`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

const player=document.getElementById('player');
player.insertAdjacentHTML('afterend','<button class="btn exBtn" id="exBtn">🎁 こうかんじょ<small style="font-weight:700;opacity:.85">（ガチャ・図鑑・バッジ）</small><i>NEW</i></button>');
document.body.insertAdjacentHTML('beforeend','<div class="modal" id="mEx"><div class="card ex"><h2>🎁 こうかんじょ</h2><div class="cn" id="exCoin"></div><div class="tbs" id="exTabs"></div><div id="exBody"></div><div class="acts"><button class="btn" data-close="mEx">とじる</button></div></div></div>');
const $=id=>document.getElementById(id);
$('mEx').addEventListener('click',e=>{ if(e.target.id==='mEx') $('mEx').classList.remove('show'); });
$('mEx').querySelector('[data-close]').onclick=()=>$('mEx').classList.remove('show');
let tab='gacha', last=null, detail=null, msg='';
const cardHtml=(c,extra)=>`<div class="cd ${c.r}" data-id="${c.id}" ${extra&&extra.d?`style="animation-delay:${extra.d}s"`:''}><img src="${c.th}" alt="${c.n}">${extra&&extra.nw?'<span class="nw">NEW</span>':''}<b>${c.r} ${c.n}</b></div>`;
function draw(){
  syncCoins(); const x=loadX(), n=owned(x), bn=BADGES.filter(b=>x.badges[b.id]).length;
  $('exCoin').innerHTML=`🪙 ${H.P.coins.toLocaleString()} コイン`+(streak()>1?`　🔥 ${streak()}日れんぞく`:'');
  $('exTabs').innerHTML=[['gacha','🎰 ガチャ'],['zoo',`📖 図鑑 ${n}/${CARDS.length}`],['badge',`🏅 バッジ ${bn}/${BADGES.length}`]].map(t=>`<button data-t="${t[0]}" class="${tab===t[0]?'on':''}">${t[1]}</button>`).join('');
  $('exTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{ tab=b.dataset.t; detail=null; try{H.SFX.tap()}catch(e){} draw(); });
  const B=$('exBody');
  if(detail){ const c=CARDS.find(k=>k.id===detail); B.innerHTML=`<div class="big ${c.r}"><img src="${c.img}" alt="${c.n}"><div style="font-weight:900;margin:8px 0">${c.n}　<small>${RNAME[c.r]}・${x.cards[c.id]||0}枚</small></div><button class="btn" id="exBack">もどる</button></div>`; $('exBack').onclick=()=>{detail=null;draw()}; return; }
  if(tab==='gacha'){
    const p1=PRODUCTS.gacha1.price, p10=PRODUCTS.gacha10.price;
    B.innerHTML=`<div class="gbox"><div class="note">コインで、ワンコの思い出カードを引こう！（全${CARDS.length}種）</div>${msg?`<div style="font-weight:900;color:#e74c3c;margin:8px 0">${msg}</div>`:''}
      ${last?`<div class="res">${last.res.map((r,i)=>cardHtml(r.c,{d:i*.12,nw:r.isNew})).join('')}</div>${last.refund?`<div class="note">ダブりは 🪙${last.refund} にもどったよ</div>`:''}`:'<div style="font-size:54px;margin:10px 0">🎁</div>'}
      <div class="gbtn"><button class="btn" id="g1" ${H.P.coins<p1?'disabled':''}>1回　🪙${p1}</button><button class="btn" id="g10" ${H.P.coins<p10?'disabled':''}>10回　🪙${p10}<br><small>レア以上1枚かくてい</small></button></div>
      <div class="rates">出る確率：ノーマル ${RATES.N}%・レア ${RATES.R}%・スーパーレア ${RATES.SR}%<br>ダブりは、ノーマル🪙${REFUND.N}／レア🪙${REFUND.R}／SR🪙${REFUND.SR} がもどるよ<br>※コインは遊んでためるだけ。お金では買えません</div></div>`;
    const go=n=>{ const r=pull(n); if(r.err){ msg=r.err; draw(); return; } msg=''; last=r; try{H.SFX.coin()}catch(e){} draw(); };
    $('g1').onclick=()=>go(1); $('g10').onclick=()=>go(10);
    B.querySelectorAll('.cd').forEach(e=>e.onclick=()=>{ detail=e.dataset.id; draw(); });
  } else if(tab==='zoo'){
    B.innerHTML=`<div class="note center">タップで大きく見られるよ</div><div class="res zoo">${CARDS.map(c=>x.cards[c.id]>0?`<div class="cd ${c.r}" data-id="${c.id}" style="animation:none"><img src="${c.th}" alt="${c.n}"><span class="ct">×${x.cards[c.id]}</span><b>${c.n}</b></div>`:`<div class="cd lock" style="animation:none"></div>`).join('')}</div>`;
    B.querySelectorAll('.cd[data-id]').forEach(e=>e.onclick=()=>{ detail=e.dataset.id; draw(); });
  } else {
    B.innerHTML=`<div class="note center">バッジをもらうとコインがもらえるよ。タップで「しょうごう」に設定！</div>`+BADGES.map(b=>{ const got=!!x.badges[b.id], v=Math.min(b.v(x),b.g);
      return `<div class="bd ${got?'':'lk'}"><span class="bi">${got?'🏅':'🔒'}</span><span class="bt"><b>${b.n}</b><small>${b.d}　${got?'':`（${v.toLocaleString()}/${b.g.toLocaleString()}）`}　🪙${b.rw}</small></span>${got?`<button data-b="${b.id}" class="${x.title===b.id?'on':''}">${x.title===b.id?'つけてる':'しょうごう'}</button>`:''}</div>`; }).join('');
    B.querySelectorAll('button[data-b]').forEach(e=>e.onclick=()=>{ const y=loadX(); y.title=y.title===e.dataset.b?'':e.dataset.b; saveX(y); H.drawPlayer(); draw(); });
  }
}
$('exBtn').onclick=()=>{ try{H.actx()}catch(e){} try{H.SFX.tap()}catch(e){} tab='gacha'; detail=null; msg=''; last=null; draw(); $('mEx').classList.add('show'); checkBadges(); };

// 称号（プレイヤー名の横に表示）
const titleHtml=()=>{ const x=loadX(), b=BADGES.find(k=>k.id===x.title); return b&&x.badges[b.id]?`・<small>「${b.n}」</small>`:''; };
// 「NEW」：コインでガチャ1回ぶん以上あるとき
const refreshNew=()=>{ syncCoins(); $('exBtn').classList.toggle('new',H.P.coins>=PRODUCTS.gacha1.price); };
document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ setTimeout(()=>{ refreshNew(); checkBadges(); },300); } });

window.MCX={onLogin,titleHtml,products:PRODUCTS,badges:BADGES,cards:CARDS,refresh:refreshNew};
H.drawPlayer(); refreshNew(); setTimeout(checkBadges,2500);
})();
