#!/bin/sh
# ES 模块不能通过 file:// 直接打开,需要本地服务器
cd "$(dirname "$0")" || exit 1
PORT=${1:-8000}
echo "启动本地服务器: http://localhost:$PORT"
python3 -m http.server "$PORT"
