# DATA_SCHEMA（データ構造・互換性）

## 方針
- すべて localStorage（端末内）。**既存キーは名前も値の形式も変更しない。**
- バージョン：`mc_schema`（整数。未設定は v1 とみなす）。変更が必要な場合は `MCP.save.migrations[]` に v(n)→v(n+1) を追加。
- **データの削除・初期化を伴う変更は、実施前に必ずユーザー確認を取る。**
- すべてのキーは `mc` で始まる（`backup.js` が一括でバックアップ対象にするため）。

## 共通キー
| キー | 内容 |
|---|---|
| `mcgc_p` | ゲームセンター共通：コイン、ランク、テーマ ほか |
| `mcgc_m` | 毎日ミッション |
| `mc_vt` | テーマ ID（`natural` / `retro` / `neon`） |
| `mc_size` | 画面の文字サイズ設定 |
| `mc_schema` | データのバージョン番号（本ドキュメントで新設） |
| `mcgc_x` | こうかんじょ用：図鑑カード(`cards`)、バッジ(`badges`)、称号(`title`)、統計(`st`:plays/wins/clears/games)、連続ログイン(`login`)、はじめてボーナス(`first`)。`coins.js` と `exchange.js` が書き込む |

`mcgc_p` に `spent`（交換に使ったコインの累計）を追加。**ランクは「いまのコイン＋spent（ためた合計）」で判定**するので、コインを使ってもランクは下がらない。

## ゲーム別キー（接頭辞）
| ゲームID | 接頭辞 | 備考 |
|---|---|---|
| reversi | `mcrv_` | |
| shogi | `mcsg_` | |
| wanko | `mcws_` | |
| gomoku | `mcgm_` | |
| connectfour | `mccf_` | |
| memory | `mcmm_` | |
| escape | `mcbx_` | |
| hanoi | `mchn_` | |
| peg | `mcpg_` | |
| slide | `mcsl_` / `mcsl_custom` | |
| rings | `mcrg_` | |
| tsume | `mcts_` | |
| backgammon / machigai | `mcgm_bg_` / `mcgm_mg_` | |
| chess | `mc_chess_puz_*` ほか `mc_` 系 | パズル★は `done`（問題番号→★数） |
| ponpon | `mcPonPon*` | 命名が他と異なる（変更しない） |
| その他（`mc_` + 名前） | `mc_*` | airhockey / binary / blocks / breakout / chase / crossword / escroom / lights / logic / match / maze / mines / shanghai / sokoban / solitaire / sudoku / tetris / wire 等 |

命名の不統一は過去の経緯。**既存キーは変更しない。新規ゲームは `mc` + 2〜3文字の接頭辞 + `_`** を使う（重複しないこと）。

## ID
- ゲームID：`index.html` の `GAMES[].id`（正式ID）。
- テーマID：`natural` / `retro` / `neon`。
- アイテム・ステージ：各ゲームの現行番号方式を維持。新規は「ゲームID＋連番」とする。

## 通貨の区別（混同禁止）
| 種類 | 名前 | 保存場所 |
|---|---|---|
| ゲームセンター共通コイン | `coin` | `mcgc_p`（無料・端末内） |
| ゲーム内メダル（コインプッシャー・スロット等） | `medal` | 各ゲームの接頭辞キー（共通コインと交換不可） |
| 有料通貨（将来） | `gem` | **サーバー管理のみ。localStorage に残高を持たない** |

## バックアップ
- `backup.js`：`{app,v:1,date,data}`。`v` を上げる場合も旧形式（v1）の読み込みを維持する。
- クラウド保存へ移す際は、「`mc` で始まる全キー」を1つのJSONにして送る。ゲストデータをアカウントへ引き継ぐときは、上書き前にユーザー確認を取る。
