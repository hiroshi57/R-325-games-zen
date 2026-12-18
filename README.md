# Zen Games（無料ブラウザゲーム30本）＆ Zen Store（AIスキル71点）

![Zen GamesとZen Storeの全体図：無料ゲーム30本、AIスキル71点、Zen Storeへの導線](readme-overview.svg)

| 入口 | 内容 | リンク |
|---|---|---|
| 🎮 無料ブラウザゲーム30本 | インストール不要、スマホのブラウザでそのまま遊べる | https://hiroshi57.github.io/R-325-games-zen/ |
| 🤖 AIスキル71点・詳細ページ | SEO／LLMO／Excel図形／議事録／Chatwork／見積 ほか | https://hiroshi57.github.io/R-325-games-zen/skills.html |
| 🛒 Zen Store | AIスキル販売・単品¥380〜、分野別まとめパックあり | https://hiroshi57.github.io/R-325-games-zen/shop.html |
| 🎁 無料サンプル5点 | 購入前に試せる | https://hiroshi57.github.io/R-325-games-zen/free-sample.md |

**使い方の流れ：** ① ゲームで遊ぶ → ② スキル詳細を見る → ③ 無料サンプルを試す → ④ Zen Storeで購入

スマホのブラウザでそのまま遊べる、無料ゲーム30本セットです。
各ゲームは単一のHTMLファイルで、外部ライブラリや画像素材は使っていません。

## ゲーム一覧（代表10本／全30本はトップページから）

| ファイル | ゲーム名 | 遊び方 |
|---|---|---|
| `merge2048.html` | Zen マージ2048 | スワイプでタイルを動かし、同じ数字同士を合体させて2048を目指す |
| `fruit-merge.html` | Zen フルーツマージ | フルーツを落として同じ種類同士を合体させ、大きく育てる |
| `flap.html` | Zen ぴよぴよフライト | タップで羽ばたき、柱のすき間をくぐり抜ける |
| `snake.html` | Zen スネークラッシュ | スワイプで方向転換。餌を食べて成長し、自分の体にぶつからないようにする |
| `block-drop.html` | Zen ブロックドロップ | 落ちてくるブロックを積み、横一列を揃えて消す。レベルが上がると速くなる |
| `match3.html` | Zen ジュエルマッチ | 隣の宝石と入れ替えて3つ以上揃える。連鎖で高得点 |
| `idle-clicker.html` | Zen ほしあつめ工房 | タップで星を集め、施設やアップグレードを買って自動生産。放置中も貯まる |
| `breakout.html` | Zen ブロックバスター | ドラッグでパドルを動かし、ボールを跳ね返してブロックを全消しする |
| `mines.html` | Zen マインスイープ | 数字をヒントに地雷を避けてマスを開く。長押し（または旗モード）で旗を立てる |
| `stack-tower.html` | Zen タワースタック | 左右に動くブロックをタップで落として積む。はみ出した分は削れる |

トップページは `index.html` です。ベストスコアは端末のブラウザ（localStorage）に保存されます。

## ローカルで遊ぶ

フォルダごとダウンロードして、`index.html` をブラウザで開くだけで遊べます。
（PWAのオフライン機能だけは、http(s) 経由で開いたときに有効になります）

## GitHub Pages で公開する

1. GitHub で新しいリポジトリを作成する（例: `zen-games`）
2. このフォルダの中身をリポジトリに push する

   ```bash
   git init
   git add .
   git commit -m "Add pocket games"
   git branch -M main
   git remote add origin https://github.com/<ユーザー名>/zen-games.git
   git push -u origin main
   ```

3. GitHub のリポジトリ画面で **Settings → Pages** を開く
4. **Build and deployment** の Source を「Deploy from a branch」にし、
   Branch を `main` / `(root)` に設定して Save する
5. 数分後、`https://<ユーザー名>.github.io/zen-games/` で公開される

スマホでそのURLを開き、「ホーム画面に追加」するとアプリのように起動できます。

## 決済（応援ボタン）の設定

各ゲームと一覧画面には「応援する」ボタンの仕組みが入っています。
`config.js` の `PAYMENT_LINK_URL` に決済ページのURLを設定するとボタンが表示され、
クリックでそのページへ遷移します。空文字のままならボタンは表示されません。

```js
// config.js
window.PAYMENT_LINK_URL = "https://buy.stripe.com/xxxxxxxx";
```

Stripe の Payment Link など、URLを発行できる決済サービスであれば何でも使えます。
