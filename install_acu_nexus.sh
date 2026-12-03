#!/usr/bin/env bash
# ACU Nexus 部署腳本（Linux 雲電腦驗證版，2026-12-01 實測通過）
# 用法：bash install_acu_nexus.sh [安裝目錄]
set -euo pipefail
TARGET="${1:-$HOME/acu-nexus}"
REPO="https://github.com/elwyn921/acu-nexus.git"
PORT="${PORT:-4173}"

echo "[1/5] 環境檢查"
git --version; node -v; npm -v
node -e 'const v=+process.versions.node.split(".")[0]; if(v<20){console.error("需要 Node >= 20，目前 "+process.versions.node);process.exit(1)}'

echo "[2/5] clone（淺層）"
if [ -d "$TARGET/.git" ]; then echo "已存在，略過 clone：$TARGET"; else git clone --depth 1 "$REPO" "$TARGET"; fi

echo "[3/5] 安裝依賴（site 子目錄）"
cd "$TARGET/site"
npm install --no-audit --no-fund

echo "[4/5] build"
npm run build
du -sh dist

echo "[5/5] 啟動（preview，port $PORT）"
nohup npm run preview -- --port "$PORT" --host 127.0.0.1 > /tmp/acu_preview.log 2>&1 &
sleep 6
curl -s -o /dev/null -w "index:%{http_code}\n" "http://127.0.0.1:$PORT/"
curl -s -o /dev/null -w "data/points.json:%{http_code}\n" "http://127.0.0.1:$PORT/data/points.json"
echo "完成。日誌：/tmp/acu_preview.log"
