#!/bin/sh
#アカウントサーバー(FE)の起動: 依存が無ければ入れてから、Viteの開発サーバーを起動する

if [ ! -d node_modules ]; then
	bun install || exit 1
fi

bun run dev
