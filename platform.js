// Coron & Moon ゲームセンター：共通基盤（将来のマネタイズ・アカウント対応の「差し込み口」）
// 現時点の方針：すべて無料・広告なし・課金なし・会員登録なし。ここの機能はすべて OFF で、何も表示せず何も送信しません。
// 詳細は ARCHITECTURE.md / MONETIZATION_PLAN.md / DATA_SCHEMA.md を参照。
(()=>{
'use strict';
if(window.MCP) return;

// ---- FeatureFlags：機能の ON/OFF（表示・動作の切り替え専用） ----
// 有効化する場合はこの値を書き換えて公開する（将来はサーバーの設定から取得）。
// ※ 有料コンテンツの権利チェックや購入の検証は、このフラグでは行わない（将来サーバー側で実施）。
const FLAGS={
  ads:false,          // 広告（バナー・報酬型）
  purchases:false,    // 課金
  accounts:false,     // 会員登録・ログイン
  premium:false,      // プレミアム会員
  shop:false,         // 有料ショップ
  paidCoins:false,    // 有料コイン
  cloudSave:false,    // クラウドセーブ
  sponsors:false      // スポンサー広告
};
const flag=n=>FLAGS[n]===true;

// ---- SaveManager：セーブデータの窓口（既存キーはそのまま使う） ----
// 既存の localStorage キー（mc で始まるもの）は変更しない。バージョン管理用に mc_schema を 1 キー追加するだけ。
const SCHEMA_KEY='mc_schema', SCHEMA_NOW=1;
const raw={
  get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },
  set(k,v){ try{ localStorage.setItem(k,v); return true; }catch(e){ return false; } }
};
const save={
  get(k,d){ try{ const v=raw.get(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },
  set(k,v){ return raw.set(k,JSON.stringify(v)); },
  keys(){ const a=[]; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(/^mc/.test(k)) a.push(k); } }catch(e){} return a; },
  schema(){ const n=parseInt(raw.get(SCHEMA_KEY),10); return n>0?n:1; },   // 未設定は v1 とみなす
  // 移行処理：v(n)→v(n+1) を順に適用。データの削除・初期化を伴う移行は、必ず事前にユーザー確認を取ること。
  migrations:[],
  migrate(){ let v=save.schema(); while(v<SCHEMA_NOW){ const m=save.migrations[v]; if(m) m(); v++; } if(save.schema()!==SCHEMA_NOW||raw.get(SCHEMA_KEY)==null) raw.set(SCHEMA_KEY,String(SCHEMA_NOW)); }
};

// ---- GameRegistry：ゲーム情報（index.html の GAMES を参照。複製しない） ----
const registry={
  list(){ try{ return Array.isArray(window.MC_GAMES)?window.MC_GAMES:[]; }catch(e){ return []; } },   // index.html が公開する GAMES を参照（複製しない）
  get(id){ return registry.list().find(g=>g.id===id)||null; }
};

// ---- UserManager：当面はゲスト固定。個人情報は扱わない ----
const user={
  mode(){ return 'guest'; },
  loggedIn(){ return false; }
};

// ---- Coin / Reward：既存の coins.js（window.MC）を再利用。二重実装しない ----
const reward=(game,type,ex)=>{ try{ return window.MC&&window.MC.report?window.MC.report(game,type,ex):null; }catch(e){ return null; } };

// ---- 広告・課金・権利・会員・ショップ：現時点は空の差し込み口（OFF のとき何もしない） ----
const none=()=>Promise.resolve(false);
const ads={
  available(){ return flag('ads'); },
  showBanner(){ return none(); },       // 将来：バナー広告
  showRewarded(){ return none(); },     // 将来：報酬型動画（コイン・ヒント・コンティニュー）
};
const purchase={ available(){ return flag('purchases'); }, start(){ return none(); }, restore(){ return none(); } };
const entitlement={ has(){ return false; } };        // 将来：サーバーで検証した結果のみを返す
const subscription={ active(){ return false; } };
const shop={ available(){ return flag('shop'); }, products(){ return []; } };   // 将来：products.json から取得

// ---- AnalyticsManager：現時点は何も送信しない（個人情報は収集しない設計） ----
const track=()=>{};

window.MCP={ version:1, flag, flags:Object.freeze(Object.assign({},FLAGS)), save, registry, user, reward, ads, purchase, entitlement, subscription, shop, track };

// 起動時：スキーマ番号が未設定なら記録（既存の記録は変更しない）
try{ save.migrate(); }catch(e){}
})();
