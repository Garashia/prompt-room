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
- ドラッグで視点回転、ホイールまたはピンチでズーム。「家具移動」をオンにすると家具を直接ドラッグできます。
- 家具を選択すると「家具をつくる」の共通入力欄に元のプロンプトが入ります。書き換えて上書き再生成するか、別の家具として生成してください。新規生成へ戻るには「＋ 新規家具」。家具名は配置編集欄で変更できます。
- 再生成時は配置・回転・サイズを保持。「別の家具として生成」も可能。
- 元に戻す・やり直す（50操作）。PCのCtrl/Cmd+Z、Ctrl/Cmd+Shift+Z、Ctrl/Cmd+D、Deleteにも対応。
- 自動保存・再訪時の復元、手動保存・復元は別枠。旧形式の保存ファイルに元のプロンプトがなければ、不明として扱います。
- 保存・復元：同一ブラウザのlocalStorage
- JSON出力・読込：家具の形状・名前・プロンプト・配置をバックアップおよび復元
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
- `src/room-state.js`：家具の複製、保存形式の検証・互換性、操作履歴
- `server.mjs`：静的ファイル配信とQwen API接続
- `test/spec.test.js`：形状仕様の単体テスト

## 現時点の制限

初期プロトタイプのため、家具同士の衝突、物理シミュレーション、壁からのはみ出し判定、テクスチャ生成、スコア・勝敗は未実装です。
Qwenの実モデルとの接続は利用先を設定して検証してください。
Dockerコンテナはローカル利用を想定し、127.0.0.1にのみポートを公開します。インターネットへ直接公開するには認証・利用制限等の追加実装が必要です。

## スマートフォンで遊ぶ（GitHub Pages）

公開リポジトリの Settings → Pages → Build and deployment で Source を Deploy from a branch にし、main /docs を選択して保存してください。公開処理が完了したら表示されたPages URLでPC・スマートフォンから遊べます。

公開版の `docs/` はブラウザのみで起動します。初期状態のデモでは色・大小・発光など一部の指示を反映しますが、任意の自然言語を理解するAIではありません。Three.jsは固定バージョンのCDNを使います。### スマホにQwenモデルをインストールする（端末内推論）

「家具をつくる」の **Qwenを端末にインストール** から「モデルを取得・起動」を押してください。Hugging Faceの [onnx-community/Qwen2.5-0.5B-Instruct](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct) モデルをTransformers.jsでダウンロードし、端末内のWeb Workerで実行します。APIキー・クラウド推論サーバーは不要です。

- WebGPU/FP16（4bit量子化）：重みファイル約483MB
- CPU/WASM（8bit量子化）：重みファイル約512MB
- 初回はモデル・トークナイザー・推論ランタイムをダウンロードします。Wi-Fi推奨、十分な空き容量とRAMが必要です。
- モデルは専用ブラウザキャッシュに保存されます。ブラウザがキャッシュを削除した場合は再取得されます。実行中のモデルを停止してもキャッシュは保持されます。モデルキャッシュ削除でゲームの家具データには影響しません。
- スマホによってはメモリ不足・WebGPU非対応・低速処理のため動きません。WebGPUで失敗した場合はCPU方式を試せますが、追加ダウンロードが必要になる場合があります。
- 小型モデルのためJSON生成の品質に限界があり、エラーになる場合は短い具体的な指示で再試行してください。生成は端末内で行われ、クラウド推論へ自動フォールバックしません。
- ページ自体はGitHub Pagesにあるため、完全オフライン起動を保証するPWAではありません。
- 現環境ではモデルの実ダウンロード・推論とスマホ実機動作は未検証です。データ変換の単体テストとビルドを実施しています。

### スマホからHugging FaceでQwenを使用する

1. [Hugging Faceのトークン設定](https://huggingface.co/settings/tokens) で fine-grained トークンを作成し、Make calls to Inference Providers の権限を付けます。
2. ゲームの「AI接続設定 · Hugging Face / Qwen」を開きます。
3. トークンを入力し「Qwenを有効化」。初期モデルは Qwen/Qwen3-30B-A3B-Instruct-2507 です（提供状況は変動します）。
4. 家具の生成または再生成を行うと、Hugging Face RouterのChat Completions APIへ直接リクエストが送られます。

トークンはページ内のメモリにのみ保持し、GitHub・localStorage・部屋のJSONには保存しません。切断またはページの再読み込みで再入力が必要です。ブラウザ側で扱う個人利用向けの方式なので、権限を絞った専用トークンを使用してください。共有するAPIキーをフロントエンドに埋め込まないでください。本格的なサービス公開ではサーバー側でキーを管理してください。

Hugging Faceの推論には利用枠・課金条件があり、無料を保証しません。利用モデルは [提供モデル一覧](https://huggingface.co/inference/models) で確認できます。APIやモデルでエラーが起きても勝手にデモへ切り替えません。

API接続部のテストはモック応答で実施しています。実際のHugging Faceアカウントのトークンを使った呼び出しや、モバイルからのCORS接続は未検証です。

参考：[Hugging Face Inference Providers](https://huggingface.co/docs/inference-providers/index) / [料金](https://huggingface.co/docs/inference-providers/en/pricing)
