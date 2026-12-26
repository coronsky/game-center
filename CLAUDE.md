# CLAUDE.md（今後のゲーム追加・修正時の共通ルール）

詳細は `ARCHITECTURE.md` / `DATA_SCHEMA.md` / `DEVELOPMENT_RULES.md` / `MONETIZATION_PLAN.md`。

## 前提
- 日本語で返答する。作業報告は短く（変えた点＋公開リンク）。公開した作品は最後に公開版のリンクを貼る。
- 静的サイト（GitHub Pages）。依存パッケージの追加・外部の有料サービスの導入はしない。
- **現時点では広告・課金・会員登録はない。** 既存のセーブデータを壊さない（キー名を変えない）。

## 新しいゲームを追加するとき
1. フォルダ `ゲーム名/index.html`（CSS/JS内包の単一ファイル）。ゲームIDは英小文字で一意。
2. 共通スクリプトを読み込む：`fit.js` `sfx.js` `bgm.js` `coins.js` `backup.js` `result-bubble.js` `stars.js`（既存ゲームと同じ並び）。
3. 3テーマ対応：`body[data-vt=natural|retro|neon]`、テーマは `mc_vt` を使う。
4. 保存キーは `mc` + 2〜3文字の接頭辞 + `_`（重複しない）。`mc` で始まれば自動でバックアップ対象になる。
5. 勝敗・クリア時に `MC.report(ゲームID,'win'|'lose'|'draw'|'clear'|'play',{lv,stars})` を呼ぶ。
6. 登録：`index.html` の `GAMES` に追加（id, name, desc, cat, badge, who, emo, col, dog, url）。サムネは `img/thumb/ゲームID.webp`（400×400）。必要なら `coins.js` の `GN`（ゲーム名表）にも追加。盤面を指でなぞって遊ぶゲームは、`fit.js` の「盤面スクロール固定」の除外パス一覧に入れるか確認する。
7. `sw.js` の `V` を上げて公開。スマホ幅で確認する。

## 守る（要約）
- 横長のボタン画像（ピル形）を引きのばすときは `pill.js` を読み込み `MCPill('セレクタ')` を登録する（両はしの丸が崩れない）。
- 既存機能・見た目を維持、不要な作り直しをしない。データの削除・初期化を伴う変更は事前に確認。
- 無効な機能（広告・課金等）のボタンや案内は表示しない（`MCP.flag()`）。
- コインは3種を混同しない：`coin`（共通）／`medal`（ゲーム内）／`gem`（有料・将来・サーバー管理）。
- 価格・商品情報・広告処理をゲーム内に直接書かない（`MCP` 経由）。
- ワンダフル・ロード（`wonderful-road/`）は画像を1ファイル `img.bin` にまとめて読む。`img/` の画像を足す・差しかえたら必ず `python3 wonderful-road/pack.py` を実行してから公開する（しないと前の画像のまま）。
