#!/usr/bin/env bash
# W221 原地金絲雀（說明見 canary-native-inplace.js 檔頭）：在真正的工作區裡，正式檢查（3 次 @clean）和壞樣本用同一行指令、同一組環境跑。
# 用法：在「乾淨的 checkout」的倉庫根目錄跑 bash source/xiangqi-ios/scripts/canary-native-inplace.sh [--out 收據.json]
#   本機要另外設 XQ_INPLACE_HIDE_GIT=1：迴圈期間 .git 會移到工作區外的 state 資料夾，跑完才移回來。
#   被 SIGKILL（kill -9）時 trap 不會跑，工作區會留著壞樣本、.git 會留在 state 資料夾——開跑時會印出位置，自己移回去。
# 「現在跑到第幾個」只放在這支的變數裡，不寫檔；check-native 的輸出用 $( ) 收，不寫檔。
# 乾淨狀態用亂數金鑰加密存放；金鑰只放在這支的變數（不 export），只在呼叫 canary-native-inplace.js 時傳過去，check-native 拿不到。
# check-native 每次限時（XQ_INPLACE_SUB_S，1～3600 秒，預設 300），逾時算沒過。
set -euo pipefail
cd "$(dirname "$0")/../../.."
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR
H=source/xiangqi-ios/scripts/canary-native-inplace.js
OUT=""
if [ "${1:-}" = "--out" ]; then OUT="${2:?--out 後面要接檔名}"; elif [ -n "${1:-}" ]; then echo "✘ 測試不成立：不認得的參數 $1" >&2; exit 2; fi
SUB="${XQ_INPLACE_SUB_S:-300}"
if ! [[ "$SUB" =~ ^[0-9]+$ ]] || [ "$SUB" -lt 1 ] || [ "$SUB" -gt 3600 ]; then echo "✘ 測試不成立：XQ_INPLACE_SUB_S 要是 1～3600 的整數" >&2; exit 2; fi
GITP=""
if [ -e .git ]; then
  if [ "${GITHUB_ACTIONS:-}" != "true" ] && [ "${XQ_INPLACE_HIDE_GIT:-}" != "1" ]; then echo "✘ 測試不成立：迴圈期間要把 .git 移開；本機請在乾淨的 checkout 上跑，並設 XQ_INPLACE_HIDE_GIT=1" >&2; exit 2; fi
  if [ -n "$(git status --porcelain 2>/dev/null)" ]; then echo "✘ 測試不成立：工作樹有未提交的改動，只能在乾淨的 checkout 上跑" >&2; exit 2; fi
fi
K="$(node -e 'process.stdout.write(require("crypto").randomBytes(32).toString("hex"))')"
ST="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/s.XXXXXXXX")"
hk() { XQ_INPLACE_KEY="$K" node "$H" "$@"; }
gitback() { if [ -n "$GITP" ] && [ -e "$GITP" ]; then mv "$GITP" .git && GITP=""; fi; }
trap 'hk restore --state "$ST" || echo "✘ 還原失敗，工作區可能留著壞樣本" >&2; gitback || echo "✘ .git 沒移回來，在 $GITP" >&2; rm -rf "$ST"' EXIT
ORDER="$(hk plan --state "$ST")"
if [ -e .git ]; then GITP="$ST/g"; echo "ⓘ 迴圈期間 .git 暫放在 $GITP（被強制結束的話請自己移回來）" >&2; mv .git "$GITP"; fi
RES=""
N=0
for K2 in $ORDER; do
  if ! hk apply "$K2" --state "$ST"; then hk restore --state "$ST"; echo "✘ 測試不成立：做壞樣本 $K2 失敗" >&2; exit 2; fi
  set +e
  O="$(perl -e 'alarm shift; exec @ARGV or die' "$SUB" node source/xiangqi-ios/scripts/check-native.js 2>&1)"
  C=$?
  set -e
  hk restore --state "$ST"
  if [ "$K2" = "@clean" ]; then printf '%s\n' "$O"; fi
  RES+="$(printf '%s' "$O" | node "$H" judge "$K2" "$C")"$'\n'
  N=$((N + 1))
done
gitback
set +e
if [ -n "$OUT" ]; then printf '%s' "$RES" | node "$H" final --order "$(printf '%s' "$ORDER" | paste -sd, -)" --out "$OUT"
else printf '%s' "$RES" | node "$H" final --order "$(printf '%s' "$ORDER" | paste -sd, -)"; fi
F=$?
set -e
echo "跑了 $N 次 check-native（含乾淨檢查）"
exit $F
