# Prompt Room — へんてこ家具工房

プロンプトから奇妙な家具を作り、3Dの部屋をコーディネートするブラウザゲームの初期プロトタイプです。Three.js + Vite + Node.js。Docker Composeで起動できます。

## 起動方法

Docker Engine / Docker DesktopとDocker Composeが利用できるPCで、以下を実行します。

```sh
git clone https://github.com/Garashia/prompt-room.git
cd prompt-room
docker compose up --build
```

ブラウザで **http://localhost:8080** を開きます。停止は `docker compose down`。

初期状態は **デモモード** です。外部AIやAPIキーは不要で、入力に応じた決定論的なサンプル家具を生成します。デモはQwenの出力ではありません。

## 操作

- プロンプトを入力 → 家具を生成
- 3D画面または一覧で家具を選択
- 左右・前後・回転・サイズのスライダーで配置
- ドラッグで視点回転、ホイールまたはピンチでズーム
- 保存・復元：同一ブラウザのlocalStorage
- JSON出力：家具の形状と配置を書き出し
- 家具は最大40個

## Qwenで家具を作る（任意）

OpenAI互換のChat Completions APIを公開するQwenサービスを別途用意してください。APIの利用料金や利用条件は提供元に従います。

`.env.example` を `.env` にコピーし、以下を設定します。

```dotenv
QWEN_MODE=qwen
QWEN_BASE_URL=https://YOUR-QWEN-ENDPOINT/v1
QWEN_API_KEY=YOUR_API_KEY
QWEN_MODEL=YOUR_MODEL_ID
```

URLは利用するサービスのベースURL（末尾に `/chat/completions` を含めない）、モデルIDは提供元指定の値に変更してください。Docker内からアクセスできるURLが必要です。APIキーをGitHubに公開しないでください（.envはGit管理対象外）。設定後、`docker compose up --build` を実行してください。

Qwenには形状・サイズ・座標・色等をJSONで出力させます。生成JavaScriptを実行する方式ではありません。形状はbox / sphere / cylinder / cone / torus / icosahedronの組み合わせです。サーバーが検証してからブラウザに返します。

## 開発

```sh
npm install
npm test
npm run build
npm start
```

Node.js 22以上を推奨。初回依存取得にはnpmレジストリへの接続が必要です。

- `src/main.js`：Three.jsによる描画と操作
- `src/spec.js`：家具の形状仕様、検証、デモ生成
- `server.mjs`：静的ファイル配信とQwen API接続
- `test/spec.test.js`：形状仕様の単体テスト

## 現時点の制限

初期プロトタイプのため、家具同士の衝突、物理シミュレーション、壁からのはみ出し判定、テクスチャ生成、スコア・勝敗は未実装です。
Qwenの実モデルとの接続は利用先を設定して検証してください。
Dockerコンテナはローカル利用を想定し、127.0.0.1にのみポートを公開します。インターネットへ直接公開するには認証・利用制限等の追加実装が必要です。

## スマートフォンで遊ぶ（GitHub Pages）

公開リポジトリの Settings → Pages → Build and deployment で Source を Deploy from a branch にし、main /docs を選択して保存してください。公開処理が完了したら表示されたPages URLでPC・スマートフォンから遊べます。

公開版の `docs/` はブラウザのみで動くデモです。Three.jsは固定バージョンのCDNを使います。Qwen APIキーをブラウザに埋め込むことはありません。Qwen実接続にはDocker版などのサーバーを使用してください。
