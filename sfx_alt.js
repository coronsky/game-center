/* コロン＆ムーンのゲームセンター 共通効果音 (Web Audio合成 / 依存なし)
   SFX.play(name,arg) / SFX.mute(bool) / SFX.isMuted() ; localStorage lab_mm_snd: "0"=ミュート */
const SFX=(()=>{
  const KEY='lab_mm_snd';let ctx=null,master=null,muted=false;
  try{muted=localStorage.getItem(KEY)==='0'}catch(e){}
  function ac(){
    if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx=new C();master=ctx.createGain();master.gain.value=.45;master.connect(ctx.destination)}
    if(ctx.state==='suspended')ctx.resume();return ctx}
  function env(g,t,d,v,a){a=a||.005;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d)}
  function tone(f,d,o){o=o||{};const c=ac(),t=c.currentTime+(o.at||0),os=c.createOscillator(),g=c.createGain();
    os.type=o.type||'sine';os.frequency.setValueAtTime(f,t);
    if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+d);
    env(g,t,d,o.v==null?.5:o.v,o.a);let n=os;
    if(o.lp){const l=c.createBiquadFilter();l.type='lowpass';l.frequency.value=o.lp;os.connect(l);n=l}
    if(o.bp){const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=o.bp;b.Q.value=o.q||2;n.connect(b);n=b}
    n.connect(g);g.connect(master);os.start(t);os.stop(t+d+.05);os.onended=()=>{g.disconnect()}}
  function noise(d,o){o=o||{};const c=ac(),t=c.currentTime+(o.at||0),len=Math.ceil(c.sampleRate*d),b=c.createBuffer(1,len,c.sampleRate),a=b.getChannelData(0);
    for(let i=0;i<len;i++)a[i]=Math.random()*2-1;
    const s=c.createBufferSource();s.buffer=b;const f=c.createBiquadFilter();f.type=o.type||'bandpass';f.frequency.value=o.f||2000;f.Q.value=o.q||1;
    const g=c.createGain();env(g,t,d,o.v==null?.4:o.v,o.a||.003);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.onended=()=>{g.disconnect()}}
  const S={
    ui_tap(){tone(620,.08,{v:.35,lp:2500})},
    ui_ok(){tone(660,.12,{type:'triangle',v:.4});tone(990,.2,{type:'triangle',v:.4,at:.07})},
    ui_back(){tone(540,.11,{to:360,v:.35,lp:2500})},
    ui_cancel(){tone(230,.09,{type:'triangle',v:.4,lp:1200})},
    ui_page(){noise(.16,{f:3200,q:.6,v:.25,a:.02});noise(.08,{f:5000,q:.8,v:.12,at:.07})},
    ui_open(){tone(420,.16,{to:760,v:.3,a:.02,lp:3000})},
    star_get(n){n=Math.max(1,Math.min(3,n||1));const f=[784,988,1175][n-1];tone(f,.4,{type:'triangle',v:.35});tone(f*2,.3,{v:.15,at:.04});tone(f*3,.2,{v:.08,at:.08})},
    win(){[523,659,784,1047].forEach((f,i)=>tone(f,.28,{type:'triangle',v:.35,at:i*.14}));[523,659,784,1047].forEach(f=>tone(f,1.1,{type:'triangle',v:.2,at:.6,a:.02}))},
    lose(){[440,370,311].forEach((f,i)=>tone(f,.45,{v:.35,at:i*.28,lp:1800,a:.02}))},
    unlock(){[523,659,784,988,1319].forEach((f,i)=>tone(f,.32,{v:.3,at:i*.09}));tone(2637,.5,{v:.08,at:.45})},
    coin_set(){noise(.05,{f:1800,q:2,v:.5});tone(900,.06,{type:'triangle',v:.4,to:600})},
    coin_remove(){tone(520,.08,{to:300,v:.35,type:'triangle'});noise(.04,{f:900,q:1.5,v:.2})},
    decide_press(){noise(.03,{f:2500,q:1.5,v:.5});tone(320,.1,{to:140,v:.5,type:'triangle'})},
    decide_disabled(){tone(160,.09,{type:'triangle',v:.4,lp:600})},
    reveal_paw(){tone(880,.12,{v:.4,to:1175});tone(1760,.08,{v:.1,at:.02})},
    reveal_near(){tone(620,.14,{type:'triangle',v:.35});tone(466,.16,{type:'triangle',v:.3,at:.05})},
    reveal_none(){tone(300,.26,{to:200,v:.35,lp:900,a:.02})},
    hint_use(){[740,1109,1480].forEach((f,i)=>tone(f,.25,{v:.3,at:i*.07}))},
    dog_happy(){tone(480,.16,{type:'sawtooth',to:760,v:.35,lp:1600,bp:1100,q:1.2,a:.01});tone(760,.12,{type:'sawtooth',to:520,v:.3,lp:1600,bp:1000,q:1.2,at:.12,a:.01});noise(.05,{f:2500,v:.1})},
    dog_sad(){tone(760,.75,{type:'sawtooth',to:480,v:.3,lp:1400,bp:900,q:1,a:.08});tone(1100,.6,{v:.06,to:700,at:.05})},
    case_solved(){tone(784,.35,{type:'triangle',v:.4});tone(1047,.9,{type:'triangle',v:.4,at:.2});tone(2093,.6,{v:.08,at:.22})}
  };
  function unlock(){ac()}
  ['touchstart','pointerdown','keydown'].forEach(e=>addEventListener(e,unlock,{once:true,passive:true}));
  return{
    play(n,a){if(muted||!S[n])return;try{ac()&&S[n](a)}catch(e){}},
    mute(m){muted=!!m;try{localStorage.setItem(KEY,muted?'0':'1')}catch(e){}},
    isMuted(){return muted},
    names:Object.keys(S)
  }
})();
