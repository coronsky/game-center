# ARCHITECTURE（システム構成）

## 全体
- GitHub Pages の静的サイト（https://coronsky.github.io/game-center/）。サーバー・DB・ビルド工程なし。`git push` で公開。
- 1ゲーム＝1フォルダ（`xxx/index.html`、CSS/JSを内包した単一ファイル）。ラボ（`lab/`）は試作ゲーム置き場。
- `sw.js`（Service Worker）：ページ・JSはネット優先、画像・音声はキャッシュ優先。デプロイごとに `const V='gc-vNNN'` を1つ上げる。

## 共通モジュール（ルート直下）
| ファイル | 役割 |
|---|---|
| `fit.js` | 画面サイズ調整、テーマ(`data-vt`)連動、ホームへ戻る確認、共通アイコン/枠CSS |
| `coins.js` | 共通コイン・デイリーミッション・ランク。各ゲームは `MC.report(game,type,{lv,stars})` を呼ぶ |
| `backup.js` | バックアップ／引っ越し（`mc` で始まる localStorage キーを一括保存・復元） |
| `result-bubble.js` | 勝敗結果の表示 `showResult` |
| `stars.js` | ★の文字をスキン別の星画像に置換 |
| `sfx.js` / `bgm.js` | 効果音／BGM |
| `home.js` | ホーム戻り・テーマ引き継ぎ（一部ゲーム用） |
| `exchange.js` | こうかんじょ（トップページ専用）：ワンコ図鑑ガチャ、バッジ、称号、連続ログイン。商品表（価格）はこのファイル先頭の `PRODUCTS` で管理。`enabled:false` の商品は非表示 |
| `platform.js` | **将来のマネタイズ・アカウント対応の差し込み口（`window.MCP`）。現在は全機能OFF** |

## platform.js（`window.MCP`）
| 名前空間 | 現在の動作 | 将来 |
|---|---|---|
| `MCP.flag(name)` / `MCP.flags` | 広告・課金・会員・プレミアム・ショップ・有料コイン・クラウド・スポンサーはすべて `false` | サーバーの設定から取得 |
| `MCP.save` | 既存キーの読み書き窓口、`mc_schema` によるバージョン管理、移行枠 `migrations[]` | クラウド保存への切り替え |
| `MCP.registry` | `index.html` が公開する `window.MC_GAMES`（= `GAMES`）を参照（複製しない） | 有料ゲーム・季節ゲームの属性追加 |
| `MCP.user` | ゲスト固定 | ログイン連携 |
| `MCP.reward` | `coins.js` の `MC.report` を呼ぶだけ（二重実装しない） | 広告視聴・イベント報酬 |
| `MCP.ads / purchase / entitlement / subscription / shop` | 空の差し込み口（OFFなら何もしない） | 実装 |
| `MCP.track` | 何も送信しない | 匿名の自前集計 |

## 将来のサーバー
- 購入検証・有料通貨・権利(entitlement)・クラウド保存・ID はサーバー側で管理する（クライアントの情報だけで購入済みと判定しない）。
- 静的サイト（このURL）はそのまま公開し、サーバーは別のAPIとして `fetch` で呼ぶ構成を想定（URLの移動は不要。ただし保存データは「ドメイン（オリジン）」ごとなので、ドメインを変える場合はバックアップ機能での引っ越しが必要）。
