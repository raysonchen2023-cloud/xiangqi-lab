#!/usr/bin/env bash
# W221 原地金絲雀（說明見 canary-native-inplace.js 檔頭）：在真正的工作區裡，正式檢查和壞樣本用同一行指令、同一組環境跑。
# 用法：bash source/xiangqi-ios/scripts/canary-native-inplace.sh [--out 收據.json]
# 「現在跑到第幾個」只放在這支的變數裡，不寫檔；check-native 的輸出用 $( ) 收，不寫檔。
# 不管成功失敗，離開前一定把工作區還原（trap）。
set -euo pipefail
cd "$(dirname "$0")/../../.."
H=source/xiangqi-ios/scripts/canary-native-inplace.js
OUT=""
if [ "${1:-}" = "--out" ]; then OUT="${2:?--out 後面要接檔名}"; elif [ -n "${1:-}" ]; then echo "✘ 測試不成立：不認得的參數 $1" >&2; exit 2; fi
ST="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/s.XXXXXXXX")"
trap 'node "$H" restore --state "$ST" || echo "✘ 還原失敗，工作區可能留著壞樣本" >&2; rm -rf "$ST"' EXIT
ORDER="$(node "$H" plan --state "$ST")"
RES=""
N=0
for K in $ORDER; do
  if ! node "$H" apply "$K" --state "$ST"; then node "$H" restore --state "$ST"; echo "✘ 測試不成立：做壞樣本 $K 失敗" >&2; exit 2; fi
  set +e
  O="$(node source/xiangqi-ios/scripts/check-native.js 2>&1)"
  C=$?
  set -e
  node "$H" restore --state "$ST"
  if [ "$K" = "@clean" ]; then printf '%s\n' "$O"; fi
  RES+="$(printf '%s' "$O" | node "$H" judge "$K" "$C")"$'\n'
  N=$((N + 1))
done
set +e
if [ -n "$OUT" ]; then printf '%s' "$RES" | node "$H" final --order "$(printf '%s' "$ORDER" | paste -sd, -)" --out "$OUT"
else printf '%s' "$RES" | node "$H" final --order "$(printf '%s' "$ORDER" | paste -sd, -)"; fi
F=$?
set -e
echo "跑了 $N 次 check-native（含乾淨檢查）"
exit $F
