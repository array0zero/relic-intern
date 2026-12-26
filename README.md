# ポーズ日和

椅子に座ったままWebカメラの前で体を動かすと、画面の中の分身が同じように動き、庭が育つ体感型ゲームです。デイサービスや老人ホームなどの施設で、一人ずつ交代して遊ぶことを想定しています。

> 試作版です。医療・リハビリの効果をうたうものではありません。施設の実環境では未検証です。

## 起動

Node.js 22.12以上が必要です。

```bash
npm install
```

```bash
npm run dev
```

表示された `http://localhost:5173` を開きます。カメラは `localhost` か `https://` のページでしか使えません。

```bash
npm test
```

## 公開

`main` に入ると、`.github/workflows/deploy.yml` がテストとビルドを行い、GitHub Pagesに公開します。初回だけ、リポジトリの Settings → Pages → Source を「GitHub Actions」にしてください。

## 技術スタック

React / TypeScript / Vite / Tailwind CSS / shadcn/ui形式の部品 / React Router / MediaPipe Pose Landmarker

## サイトマップ

| パス | 画面 |
|---|---|
| `/` | ホーム（今日の花畑） |
| `/prepare` | 準備（安全の確認 → カメラ → 位置 → 腕の高さの測定） |
| `/play` | プレイ |
| `/result` | 結果 |
| `/games` | 作ったゲームの一覧 |
| `/games/new`・`/games/:id` | ゲームを作る・直す（使う手、動きと回数、時間、休憩、名前） |
| `/poses` | 動きの一覧（一つだけ選んで遊ぶ） |
| `/garden` | 花畑カレンダー |
| `/settings` | 設定 |
| `/login` | ログイン（見た目のみ） |

`?mode=demo` でカメラなしのお試し、`?play=wave,both_up` で遊びを絞れます。`?game=<id>` で作ったゲームを開きます。

## 遊び

- **動く遊び**（「はじめる」で3つ続けて遊ぶ）：朝をよぶ `sunrise`、花に水やり `watering`、蝶をよぶ `wave`
- **止まるポーズ**（一覧から選ぶ）：`both_up` `right_up` `left_up` `side_open` `hands_together`

## 構成

- `src/pose/classifier.ts`：腕の位置の計測と、止まるポーズの判定
- `src/game/tracker.ts`：動く遊びの判定。回数やしきい値の調整はここ
- `src/pose/cameraSource.ts`：カメラとMediaPipe
- `src/game/engine.ts`：ゲームの進行
- `src/game/plan.ts`：作ったゲームを遊ぶ順番に展開し、時間の目安を計算する
- `src/components/GardenStage.tsx`・`Avatar.tsx`：プレイ中の庭と分身
- `src/repositories/`：保存先。Supabase版は `types.ts` のインターフェースを実装し、`index.ts` で差し替える
- `public/models/`：[MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker)の姿勢推定モデル（lite版）

## データの扱い

カメラの映像と骨格の座標は、端末の中だけで処理し、保存も送信もしません。残すのは、遊んだ日時と結果、作ったゲーム（名前を含む）、設定だけです（localStorage）。

企画書は [docs/](docs/) にあります。
