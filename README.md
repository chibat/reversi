# Reversi

スマートフォン1台でふたりが対戦できる、TypeScript製の静的オセロゲームです。対局状態はブラウザーの `localStorage` に保存され、Service Worker により取得済みのアプリはオフラインでも利用できます。

## 開発

```sh
npm ci --include=optional
npm run dev
```

開発サーバーは `0.0.0.0:5173` で待ち受けます。ブラウザーでは `http://localhost:5173` を開いてください。ビルド済みアプリの確認には、先に `npm run build` を実行してから `npm run preview`（`http://localhost:4173`）を使います。

## ビルドとデプロイ

```sh
npm run build
npx wrangler login
npm run deploy
```

Wrangler は `dist/` を Cloudflare Workers Static Assets として配信します。
