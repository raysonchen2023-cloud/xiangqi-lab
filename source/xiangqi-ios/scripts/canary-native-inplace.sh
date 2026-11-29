#!/usr/bin/env bash
# W221 原地金絲雀（說明見 canary-native-inplace.js 檔頭）：在真正的工作區裡，正式檢查（3 次 @clean）和壞樣本用同一行指令、同一組環境跑。
# 用法：在倉庫根目錄跑 bash source/xiangqi-ios/scripts/canary-native-inplace.sh [--out 收據.json]
#   被 SIGKILL（kill -9）時 trap 不會跑，工作區會留著壞樣本：請在乾淨的 checkout 上跑，被強制結束就 git checkout 還原。
# #314 複審：每一次 check-native 都放進沙箱跑——不能寫任何檔、不能連網、不能開子程序（macOS），讀不到 .git 和 state 資料夾；
#   所以它沒辦法跨次記錄狀態，也看不到 git 狀態或乾淨狀態。.git 不再移動。
#   macOS：sandbox-exec；Linux（CI）：docker（唯讀掛載、.git 蓋上空的 tmpfs、不掛 state、斷網、容器用完即丟）。兩種都沒有＝測試不成立。
# 「現在跑到第幾個」只放在這支的變數裡，不寫檔；check-native 的輸出用 $( ) 收，不寫檔。
# 乾淨狀態用亂數金鑰加密存放；金鑰只放在這支的變數（不 export），只在呼叫 canary-native-inplace.js 時傳過去。
# check-native 每次限時（XQ_INPLACE_SUB_S，1～3600 秒，預設 300），逾時算沒過。
set -euo pipefail
cd "$(dirname "$0")/../../.."
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR
H=source/xiangqi-ios/scripts/canary-native-inplace.js
CHK=source/xiangqi-ios/scripts/check-native.js
OUT=""
if [ "${1:-}" = "--out" ]; then OUT="${2:?--out 後面要接檔名}"; elif [ -n "${1:-}" ]; then echo "✘ 測試不成立：不認得的參數 $1" >&2; exit 2; fi
SUB="${XQ_INPLACE_SUB_S:-300}"
if ! [[ "$SUB" =~ ^[0-9]+$ ]] || [ "$SUB" -lt 1 ] || [ "$SUB" -gt 3600 ]; then echo "✘ 測試不成立：XQ_INPLACE_SUB_S 要是 1～3600 的整數" >&2; exit 2; fi
ROOT="$(pwd -P)"
case "$(uname -s)" in
  Darwin) command -v sandbox-exec >/dev/null || { echo "✘ 測試不成立：找不到 sandbox-exec，沒有沙箱不跑" >&2; exit 2; }; SBX=mac ;;
  Linux) command -v docker >/dev/null || { echo "✘ 測試不成立：找不到 docker，沒有沙箱不跑" >&2; exit 2; }; SBX=docker
    IMG="${XQ_INPLACE_IMAGE:-node:20-bookworm-slim}"; docker pull -q "$IMG" >/dev/null ;;
  *) echo "✘ 測試不成立：這個系統沒有支援的沙箱" >&2; exit 2 ;;
esac
K="$(node -e 'process.stdout.write(require("crypto").randomBytes(32).toString("hex"))')"
ST="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/s.XXXXXXXX")"
STR="$(cd "$ST" && pwd -P)"
hk() { XQ_INPLACE_KEY="$K" node "$H" "$@"; }
trap 'hk restore --state "$ST" || echo "✘ 還原失敗，工作區可能留著壞樣本（請 git checkout 還原）" >&2; rm -rf "$ST"' EXIT
PROF="(version 1)(allow default)(deny file-write* (require-not (literal \"/dev/null\")))(deny network*)(deny process-fork)(deny mach-lookup (global-name \"com.apple.cfprefsd.daemon\") (global-name \"com.apple.cfprefsd.agent\"))(deny ipc-posix-shm-write-create)(deny ipc-posix-sem-create)(deny file-read* (subpath \"$ROOT/.git\") (literal \"$ROOT/.git\") (subpath \"$STR\"))"
# 在沙箱裡跑一次 check-native（正式和壞樣本都走這一行）
chk() {
  if [ "$SBX" = mac ]; then perl -e 'alarm shift; exec @ARGV or die' "$SUB" sandbox-exec -p "$PROF" node "$CHK"
  else
    G=(); if [ -e .git ]; then G=(--mount "type=tmpfs,destination=/w/.git"); fi
    perl -e 'alarm shift; exec @ARGV or die' "$((SUB + 30))" docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges --pids-limit 64 \
      -u "$(id -u):$(id -g)" -e HOME=/nonexistent -v "$ROOT:/w:ro" "${G[@]}" -w /w "$IMG" timeout -s KILL "$SUB" node "$CHK"
  fi
}
ORDER="$(hk plan --state "$ST")"
RES=""
N=0
for K2 in $ORDER; do
  if ! hk apply "$K2" --state "$ST"; then hk restore --state "$ST"; echo "✘ 測試不成立：做壞樣本 $K2 失敗" >&2; exit 2; fi
  set +e
  O="$(chk 2>&1)"
  C=$?
  set -e
  hk restore --state "$ST"
  if [ "$K2" = "@clean" ]; then printf '%s\n' "$O"; fi
  RES+="$(printf '%s' "$O" | node "$H" judge "$K2" "$C")"$'\n'
  N=$((N + 1))
done
set +e
if [ -n "$OUT" ]; then printf '%s' "$RES" | node "$H" final --order "$(printf '%s' "$ORDER" | paste -sd, -)" --out "$OUT"
else printf '%s' "$RES" | node "$H" final --order "$(printf '%s' "$ORDER" | paste -sd, -)"; fi
F=$?
set -e
echo "跑了 $N 次 check-native（含乾淨檢查，沙箱：$SBX）"
exit $F
