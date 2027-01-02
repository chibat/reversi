# Reversi

スマートフォン1台で遊べる、TypeScript製の静的オセロゲームです。初期設定はコンピュータ（後手・白）との対戦で、強さは「中」です。モード選択でふたり対戦に切り替えられ、コンピュータの強さは「弱」「中」「強」から選べます。対局状態はブラウザーの `localStorage` に保存され、Service Worker により取得済みのアプリはオフラインでも利用できます。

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
