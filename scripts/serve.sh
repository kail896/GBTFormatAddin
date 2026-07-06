#!/bin/bash
#
# 公文格式助手 — 启动本地服务
#
# Usage:
#   bash scripts/serve.sh
#
# 然后打开浏览器访问 http://localhost:3000
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_DIR"

echo "📄 公文格式助手 — GB/T 9704-2012"
echo ""

# Build if needed
if [ ! -d "$PROJECT_DIR/dist" ]; then
  echo "🔨 首次构建项目..."
  npm install --silent
  npm run build
  echo ""
fi

echo "🌐 启动本地服务..."
echo ""
echo "请在浏览器中打开: http://localhost:3000"
echo ""
echo "按 Ctrl+C 停止服务"
echo ""

npx vite preview --port 3000 --host
