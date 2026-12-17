# frontend

設備点検管理アプリのフロントエンド（React + TypeScript + Vite）。

## 必要環境

- Node.js 24（nvm を使う場合は `nvm use` で `.nvmrc` のバージョンに切り替わる）

## コマンド

| コマンド | 内容 |
|---|---|
| `npm install` | 依存パッケージをインストールする |
| `npm run dev` | 開発サーバーを起動する（http://localhost:3000） |
| `npm run lint` | ESLint を実行する |
| `npm run build` | 型チェック後、本番用ビルドを `dist/` に出力する |
| `npm run preview` | ビルド結果をローカルで確認する |

## 環境変数

API の URL は `VITE_API_URL` で指定する（`.env.development` / `.env.production`）。値はビルド時に埋め込まれる。
