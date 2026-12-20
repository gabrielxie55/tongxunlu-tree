#!/bin/bash
# 双击打开 通讯录英雄圣诞树
# 网页要用本地服务器打开（直接双击 index.html 的话，浏览器会拦住照片和手势模型，页面是黑的）
# 服务器在后台一直开着，关掉这个终端窗口也不会停；重启电脑后再双击一次就行
cd "$(dirname "$0")"
PORT=5211
if ! curl -s -o /dev/null -m 2 "http://localhost:$PORT/"; then
  nohup python3 tools/serve.py $PORT >/dev/null 2>&1 &
  disown
  for i in 1 2 3 4 5 6 7 8 9 10; do curl -s -o /dev/null -m 1 "http://localhost:$PORT/" && break; sleep 0.3; done
fi
open -a "Google Chrome" "http://localhost:$PORT" 2>/dev/null || open "http://localhost:$PORT"
echo ""
echo "已在 Chrome 打开 http://localhost:$PORT"
echo "这个窗口可以直接关掉，网页照样能用"
