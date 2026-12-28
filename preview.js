// 「はじめて遊ぶ人」の画面を 確認するための しくみ（setsumei/ から ?hajimete=1 つきで 開いたときだけ 読みこむ）
// この画面の間だけ 記録を メモリに 入れかえる。本物の セーブデータは 読まない・書かない（見た目の テーマと 文字サイズだけ 引きつぐ）
(function(){
  var M=new Map(),P=Storage.prototype,L=window.localStorage,g=P.getItem;
  ['mc_vt','mc_size'].forEach(function(k){var v=g.call(L,k);if(v!=null)M.set(k,v)});
  var o={getItem:g,setItem:P.setItem,removeItem:P.removeItem,clear:P.clear,key:P.key};
  P.getItem=function(k){return this===L?(M.has(String(k))?M.get(String(k)):null):o.getItem.call(this,k)};
  P.setItem=function(k,v){if(this===L)M.set(String(k),String(v));else o.setItem.call(this,k,v)};
  P.removeItem=function(k){if(this===L)M.delete(String(k));else o.removeItem.call(this,k)};
  P.clear=function(){if(this===L)M.clear();else o.clear.call(this)};
  P.key=function(i){return this===L?(Array.from(M.keys())[i]||null):o.key.call(this,i)};
  try{var d=Object.getOwnPropertyDescriptor(P,'length');Object.defineProperty(P,'length',{configurable:true,get:function(){return this===L?M.size:d.get.call(this)}})}catch(e){}
  window.__hajimete=true;
})();
