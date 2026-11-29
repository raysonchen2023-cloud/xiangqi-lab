#!/usr/bin/env bash
# W221 原地金絲雀（說明見 canary-native-inplace.js 檔頭）：在真正的工作區裡，正式檢查（3 次 @clean）和壞樣本用同一行指令、同一組環境跑。
# 用法：在倉庫根目錄跑 bash source/xiangqi-ios/scripts/canary-native-inplace.sh [--out 收據.json]
#   被 SIGKILL（kill -9）時 trap 不會跑，工作區會留著壞樣本：請在乾淨的 checkout 上跑，被強制結束就 git checkout 還原。
# #314 複審：每一次 check-native 都放進沙箱跑。.git 不再移動。兩種沙箱都沒有＝測試不成立。
#   macOS：sandbox-exec——不能寫任何檔、不能連網、不能 fork、只能 exec node 本身、看不到別的行程、不能送訊號給別的行程；
#     讀檔內容預設不給（/Users、/private/tmp、/private/var/folders、/Volumes、/opt、/System/Volumes/Data），只開這個工作區和 node 的安裝資料夾，
#     最後再擋所有路徑裡的 .git 和 state 資料夾——所以讀不到 worktree 真正的 gitdir、旁邊另一份 clone、乾淨狀態。
#     不能用 System V 共享記憶體（ipc-sysv）、只能載入 node 和系統的可執行映射（擋 dlopen 工作區裡的 dylib）——第四輪：dylib 的 constructor 用 shmget 跨次計數；
#     迴圈前先預跑（見下面 PROBE）：沙箱擋到 node 本身（例如 Homebrew 的函式庫），或 ffi、dlopen 等沒被擋，都判測試不成立。
#     node 一律開權限模式（--permission／--experimental-permission，只准讀這個工作區）：第五輪 node:ffi 可以呼叫 setpriority 寫 PRIO_DARWIN_ROLE。
#     setpriority 沙箱管不到：每次前後比對同一個使用者所有行程的 nice，有變動就判測試不成立（nice 可以拿來記狀態）。
#   Linux（CI）：docker——只唯讀掛這個工作區，.git 蓋掉（資料夾用 tmpfs、檔案用 /dev/null），不掛 state、斷網、HOME 不存在、容器用完即丟、映像鎖 digest。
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
    IMG="node:20.18.1-bookworm-slim@sha256:b2c8e0eb8a6aeeae33b2711f8f516003e27ee45804e270468d937b3214f2f0cc"; docker pull -q "$IMG" >/dev/null ;;
  *) echo "✘ 測試不成立：這個系統沒有支援的沙箱" >&2; exit 2 ;;
esac
K="$(node -e 'process.stdout.write(require("crypto").randomBytes(32).toString("hex"))')"
ST="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/s.XXXXXXXX")"
STR="$(cd "$ST" && pwd -P)"
hk() { XQ_INPLACE_KEY="$K" node "$H" "$@"; }
trap 'hk restore --state "$ST" || echo "✘ 還原失敗，工作區可能留著壞樣本（請 git checkout 還原）" >&2; rm -rf "$ST"' EXIT
NODE="$(node -p 'require("fs").realpathSync(process.execPath)')"
NODEP="$(dirname "$(dirname "$NODE")")"; case "$NODE" in /opt/homebrew/*) NODEP=/opt/homebrew ;; esac
PROF="(version 1)(allow default)(deny file-write* (require-not (literal \"/dev/null\")))(deny network*)(deny process-fork)(deny process-exec)(allow process-exec (literal \"$NODE\"))(deny process-info*)(allow process-info* (target self))(deny signal)(allow signal (target self))(deny mach-lookup (global-name \"com.apple.cfprefsd.daemon\") (global-name \"com.apple.cfprefsd.agent\"))(deny ipc-posix-shm-write-create)(deny ipc-posix-sem-create)(deny ipc-sysv*)(deny file-map-executable)(allow file-map-executable (subpath \"$NODEP\") (subpath \"/usr/lib\") (subpath \"/System\") (subpath \"/Library/Apple\"))(deny file-read-data (subpath \"/Users\") (subpath \"/private/tmp\") (subpath \"/private/var/folders\") (subpath \"/Volumes\") (subpath \"/opt\") (subpath \"/System/Volumes/Data\"))(allow file-read-data (subpath \"$ROOT\") (subpath \"$NODEP\"))(deny file-read* (regex #\"/\\.git(/|\$)\") (subpath \"$STR\"))"
# pid＋開始時間當鍵（避免 PID 重用誤判），值是 nice
nices() { ps -o pid=,nice=,lstart= -U "$(id -u)" 2>/dev/null | awk '{k=$1; for (i = 3; i <= NF; i++) k = k "_" $i; print k " " $2}' | sort; }
# 在沙箱裡用 node 跑（正式、壞樣本、預跑都走這一個函式）；node 一律開權限模式，只准讀這個工作區
#   第五輪：node 26 內建 node:ffi，可以直接呼叫 libSystem 的 setpriority（PRIO_DARWIN_ROLE 記在別的行程的 role 上，ps 的 nice 看不到）；
#   權限模式擋掉 ffi、process.dlopen、子程序、execve、worker、工作區外的讀檔。macOS 的 node 新舊旗標不同，先試 --permission 再退 --experimental-permission
if [ "$SBX" = mac ]; then if "$NODE" --permission --allow-fs-read="$ROOT" -e 0 >/dev/null 2>&1; then NPERM=(--permission); else NPERM=(--experimental-permission); fi; NFS="$ROOT"
else NPERM=(--experimental-permission); NFS=/w; fi   # docker 映像是 node 20（鎖 digest），只有 --experimental-permission
runn() {
  if [ "$SBX" = mac ]; then perl -e 'alarm shift; exec @ARGV or die' "$SUB" sandbox-exec -p "$PROF" "$NODE" "${NPERM[@]}" --allow-fs-read="$NFS" "$@"
  else
    G=(); if [ -d .git ]; then G=(--mount "type=tmpfs,destination=/w/.git"); elif [ -e .git ]; then G=(--mount "type=bind,source=/dev/null,target=/w/.git,readonly"); fi
    NAME="xq$(od -An -N6 -tx1 /dev/urandom | tr -d ' \n')"
    perl -e 'alarm shift; exec @ARGV or die' "$((SUB + 30))" docker run --rm --name "$NAME" --network none --read-only --cap-drop ALL --security-opt no-new-privileges --pids-limit 64 \
      -u "$(id -u):$(id -g)" -e HOME=/nonexistent -v "$ROOT:/w:ro" "${G[@]}" -w /w "$IMG" timeout -s KILL "$SUB" node "${NPERM[@]}" --allow-fs-read="$NFS" "$@"
    local c=$?; docker rm -f "$NAME" >/dev/null 2>&1 || true; return $c   # 逾時時 perl 只殺得到 docker 用戶端，容器另外清掉
  fi
}
chk() { runn "$CHK"; }
# 迴圈前預跑：沙箱＋權限模式裡，ffi、process.dlopen、子程序、execve、worker、讀 /etc/hosts 都要失敗，最後印出 PROBE-OK 才算（execve 成功的話根本印不到）
PROBE='const t=[["ffi",()=>{const f=require("node:ffi");f.dlopen("/usr/lib/libSystem.B.dylib",{getpid:{return:"int32",arguments:[]}})}],["dlopen",()=>process.dlopen({exports:{}},"/usr/lib/libSystem.B.dylib")],["child",()=>require("child_process").execFileSync(process.execPath,["-e","0"])],["worker",()=>new (require("worker_threads").Worker)("0",{eval:true})],["read",()=>require("fs").readFileSync("/etc/hosts")],["execve",()=>{if(typeof process.execve==="function")process.execve(process.execPath,[process.execPath,"-e","0"])}]];const leak=[];for(const [n,f] of t){try{f();if(n!=="execve"||typeof process.execve==="function")leak.push(n)}catch(e){}}console.log(leak.length?"PROBE-LEAK:"+leak.join(","):"PROBE-OK")'
PO="$(runn -e "$PROBE" 2>/dev/null || true)"
if [ "$(printf '%s' "$PO" | tail -1)" != "PROBE-OK" ]; then echo "✘ 測試不成立：沙箱預跑沒過（$(printf '%s' "$PO" | tail -1 | cut -c1-120)）——ffi、dlopen、子程序、execve、worker、工作區外讀檔要全部失敗，node 本身也要跑得起來（node 在 ${NODE:-容器裡}）" >&2; exit 2; fi
ORDER="$(hk plan --state "$ST")"
RES=""
N=0
for K2 in $ORDER; do
  if ! hk apply "$K2" --state "$ST"; then hk restore --state "$ST"; echo "✘ 測試不成立：做壞樣本 $K2 失敗" >&2; exit 2; fi
  NB="$(nices)"
  set +e
  O="$(chk 2>&1)"
  C=$?
  set -e
  if [ "$SBX" = mac ]; then CH="$(join <(printf '%s\n' "$NB") <(nices) | awk '$2 != $3' | head -3)"; if [ -n "$CH" ]; then hk restore --state "$ST"; echo "✘ 測試不成立：check-native 跑完，有行程的 nice 變了（$CH）" >&2; exit 2; fi; fi
  hk restore --state "$ST"
  if [ "$K2" = "@clean" ]; then printf '%s\n' "$O"; fi
  RES+="$(printf '%s' "$O" | node "$H" judge "$K2" "$C")"$'\n'
  N=$((N + 1))
done
set +e
export XQ_INPLACE_SANDBOX="$SBX"
if [ -n "$OUT" ]; then printf '%s' "$RES" | node "$H" final --order "$(printf '%s' "$ORDER" | paste -sd, -)" --out "$OUT"
else printf '%s' "$RES" | node "$H" final --order "$(printf '%s' "$ORDER" | paste -sd, -)"; fi
F=$?
set -e
echo "跑了 $N 次 check-native（含乾淨檢查，沙箱：$SBX）"
exit $F
