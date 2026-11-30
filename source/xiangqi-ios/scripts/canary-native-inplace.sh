#!/usr/bin/env bash
# W221 原地金絲雀（說明見 canary-native-inplace.js 檔頭）：在真正的工作區裡，正式檢查（3 次 @clean）和壞樣本用同一行指令、同一組環境跑。
# 用法：在倉庫根目錄跑 bash source/xiangqi-ios/scripts/canary-native-inplace.sh [--out 收據.json]
#   被 SIGKILL（kill -9）時 trap 不會跑，工作區會留著壞樣本：請在乾淨的 checkout 上跑，被強制結束就 git checkout 還原。
# #314 複審：每一次 check-native 都放進沙箱跑。.git 不再移動。兩種沙箱都沒有＝測試不成立。
#   macOS：sandbox-exec——不能寫任何檔、不能連網、不能 fork、只能 exec node 本身、看不到別的行程、不能送訊號給別的行程；
#     讀檔內容是白名單（第六輪）：全部先擋，只開根目錄本身、系統函式庫、node 的安裝資料夾、scan 範圍（source/xiangqi-ios 扣掉 node_modules（留 Capacitor 那層）、
#     www、ios/App/App/public、Pods、DerivedData、build）和兩支網頁檔；符號連結照解開後的路徑判斷，
#     最後再擋所有路徑裡的 .git 和 state 資料夾——所以讀不到 worktree 真正的 gitdir、旁邊另一份 clone、乾淨狀態。
#     不能用 System V 共享記憶體（ipc-sysv）、只能載入 node 和系統的可執行映射（擋 dlopen 工作區裡的 dylib）——第四輪：dylib 的 constructor 用 shmget 跨次計數；
#     迴圈前先預跑（見下面 PROBE）：沙箱擋到 node 本身（例如 Homebrew 的函式庫），或 ffi、dlopen 等沒被擋，都判測試不成立。
#     node 一律開權限模式（--permission／--experimental-permission，只准讀 scan 範圍）：第五輪 node:ffi 可以呼叫 setpriority 寫 PRIO_DARWIN_ROLE。
#     setpriority 沙箱管不到：每次前後比對同一個使用者所有行程的 nice，有變動就判測試不成立（nice 可以拿來記狀態）。
#   Linux（CI）：docker——只唯讀掛 scan 範圍（source/xiangqi-ios、兩支網頁檔；範圍外的資料夾用 tmpfs 蓋掉），根本不掛 .git 和 state、斷網、HOME 不存在、容器用完即丟、映像鎖 digest。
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
# 第八輪 B：路徑只准這些字元——ROOT 會嵌進 macOS 沙箱設定字串和 docker 的 -v／--mount，引號、逗號、冒號、換行都能注入
PATHOK_RE='^[A-Za-z0-9._/@+-]+$'
if ! [[ "$ROOT" =~ $PATHOK_RE ]]; then echo "✘ 測試不成立：倉庫路徑有白名單以外的字元（只准 A-Z a-z 0-9 . _ / @ + -）：$ROOT" >&2; exit 2; fi
case "$(uname -s)" in
  Darwin) command -v sandbox-exec >/dev/null || { echo "✘ 測試不成立：找不到 sandbox-exec，沒有沙箱不跑" >&2; exit 2; }; SBX=mac ;;
  Linux) command -v docker >/dev/null || { echo "✘ 測試不成立：找不到 docker，沒有沙箱不跑" >&2; exit 2; }; SBX=docker
    IMG="node:22.12.0-bookworm-slim@sha256:35531c52ce27b6575d69755c73e65d4468dba93a25644eed56dc12879cae9213"; docker pull -q "$IMG" >/dev/null || { echo "✘ 測試不成立：拉不到 docker 映像 $IMG" >&2; exit 2; } ;;
  *) echo "✘ 測試不成立：這個系統沒有支援的沙箱" >&2; exit 2 ;;
esac
K="$(node -e 'process.stdout.write(require("crypto").randomBytes(32).toString("hex"))')"
ST="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/s.XXXXXXXX")"
STR="$(cd "$ST" && pwd -P)"
hk() { XQ_INPLACE_KEY="$K" node "$H" "$@"; }
trap 'hk restore --state "$ST" || echo "✘ 還原失敗，工作區可能留著壞樣本（請 git checkout 還原）" >&2; rm -rf "$ST"' EXIT
NODE="$(node -p 'require("fs").realpathSync(process.execPath)')"
# 第六輪：讀取範圍縮到 scan 的範圍（source/xiangqi-ios，扣掉 node_modules（只留 Capacitor 那一層）、Pods、DerivedData、build、ios/App/App/public；加上兩支網頁檔），
#   第七輪：www/（被 git 忽略，check-native 用不到）也排除；範圍內被 git 忽略的檔（例如 .DS_Store）收據一律算 dirty——
#   CI 要在「還沒跑過倉庫程式」的新 job 裡跑這支，不然先跑的程式可以在被忽略的檔裡留下狀態。
#   範圍內的檔和資料夾每輪都會被 apply 重寫、restore 改回原本的 atime，範圍外讀不到，atime 就沒辦法拿來記狀態；符號連結照解開後的路徑擋
I="$ROOT/source/xiangqi-ios"; W1=source/xiangqi-db/m/07gc-native.js; W2=source/xiangqi-db/m/01-board.js; CAPD=node_modules/@capacitor/ios/Capacitor/Capacitor
IRE="$(printf '%s' "$I" | sed 's/[][\\.^$*+?(){}|]/\\&/g')"
# 第八輪 A：scan 範圍的根（source/xiangqi-ios）、兩支網頁檔、Capacitor 那層，連同到 ROOT 為止的每一層上層，都不准是符號連結；
#   解開後要在 ROOT 底下、不含 .git——不然 docker 的 -v 會跟著主機上的連結走、touchAll 會透過連結寫到範圍外（例如 .git/index）。在 plan 之前判
pathok() {
  local r="$1" p="$ROOT" seg rp
  local IFS=/; for seg in $r; do [ -z "$seg" ] && continue; p="$p/$seg"; if [ -L "$p" ]; then echo "✘ 測試不成立：$r 路徑上的 ${p#"$ROOT"/} 是符號連結" >&2; exit 2; fi; done; unset IFS
  if [ -e "$p" ]; then rp="$(cd "$(dirname "$p")" && pwd -P)/$(basename "$p")"
    case "$rp" in "$ROOT"/*) ;; *) echo "✘ 測試不成立：$r 解開後不在倉庫底下（$rp）" >&2; exit 2 ;; esac
    case "$rp/" in */.git/*) echo "✘ 測試不成立：$r 解開後在 .git 裡（$rp）" >&2; exit 2 ;; esac; fi
}
pathok source/xiangqi-ios; pathok "$W1"; pathok "$W2"; pathok "source/xiangqi-ios/$CAPD"   # 第九輪：CAPD 不管存不存在都查（node_modules 本身連到 .git 時 CAPD 不存在，以前會跳過）
# 第九輪（擋合併）：scan 範圍裡只要有任何符號連結就不跑——壞樣本的 break 在主機上用 writeFileSync／copyFileSync／mkdirSync，會跟著連結寫到 .git 或倉庫外，
#   連結本身跟 HEAD 一樣（dirty 0），restore 也不會往連結裡面還原。範圍：source/xiangqi-ios（不掃的 node_modules、www、public、Pods、DerivedData、build
#   底下不看，但這幾個入口本身是連結也算）、Capacitor 那層底下、兩支網頁檔。真倉庫這個範圍裡目前一個連結都沒有
LNK="$(find "$I" \( -path "$I/node_modules" -o -path "$I/www" -o -path "$I/ios/App/App/public" -o -name Pods -o -name DerivedData -o -name build \) -prune -type l -print -o -type l -print)"
if [ -d "$I/$CAPD" ]; then LNK="$LNK$(find "$I/$CAPD" -type l -print)"; fi
if [ -n "$LNK" ]; then echo "✘ 測試不成立：scan 範圍裡有符號連結（壞樣本會跟著連結寫到範圍外）：$(printf '%s' "$LNK" | sed "s#$ROOT/##g" | tr "\n" " " | cut -c1-300)" >&2; exit 2; fi
# 第九輪（建議）：兩支網頁檔要是一般檔——不見了的話 docker 會在主機上自動建一個 root 擁有的同名資料夾
for w in "$W1" "$W2"; do if [ -L "$ROOT/$w" ] || [ ! -f "$ROOT/$w" ]; then echo "✘ 測試不成立：$w 不是一般檔（不見了、是資料夾或連結）" >&2; exit 2; fi; done
# 第八輪 B：docker 要用 tmpfs 蓋掉的資料夾，先在這裡找好、每個相對路徑都過白名單（資料夾名稱裡的逗號可以把 --mount 改成 type=bind,source=/）；
#   macOS 也照樣檢查（路徑一樣會進沙箱設定字串），所以 mac 上的自我測試測得到這一段
MASKS=()
while IFS= read -r -d '' d; do rel="${d#"$I"/}"; if ! [[ "$rel" =~ $PATHOK_RE ]]; then echo "✘ 測試不成立：資料夾名稱有白名單以外的字元（只准 A-Z a-z 0-9 . _ / @ + -），不能接進 docker 的 --mount：$rel" >&2; exit 2; fi; MASKS+=("$rel"); done < <(find "$I" \( -path "$I/node_modules" -o -path "$I/www" -o -path "$I/ios/App/App/public" -o -name Pods -o -name DerivedData -o -name build \) -prune -type d -print0)
NODEP="$(dirname "$(dirname "$NODE")")"; case "$NODE" in /opt/homebrew/*) NODEP=/opt/homebrew ;; esac
PROF="(version 1)(allow default)(deny file-write* (require-not (literal \"/dev/null\")))(deny network*)(deny process-fork)(deny process-exec)(allow process-exec (literal \"$NODE\"))(deny process-info*)(allow process-info* (target self))(deny signal)(allow signal (target self))(deny mach-lookup (global-name \"com.apple.cfprefsd.daemon\") (global-name \"com.apple.cfprefsd.agent\"))(deny ipc-posix-shm-write-create)(deny ipc-posix-sem-create)(deny ipc-sysv*)(deny file-map-executable)(allow file-map-executable (subpath \"$NODEP\") (subpath \"/usr/lib\") (subpath \"/System\") (subpath \"/Library/Apple\"))(deny file-read-data)(allow file-read-data (literal \"/\") (subpath \"/usr/lib\") (subpath \"/System\") (subpath \"/Library/Apple\") (subpath \"/dev\") (subpath \"/private/var/db/timezone\") (subpath \"/private/var/db/dyld\") (literal \"/private/etc/localtime\") (subpath \"$NODEP\") (subpath \"$I\") (literal \"$ROOT/$W1\") (literal \"$ROOT/$W2\"))(deny file-read-data (subpath \"$I/node_modules\") (subpath \"$I/www\") (subpath \"$I/ios/App/App/public\") (regex #\"^$IRE/(.*/)?(Pods|DerivedData|build)(/|\$)\"))(allow file-read-data (subpath \"$I/$CAPD\"))(deny file-read* (regex #\"/\\.git(/|\$)\") (subpath \"$STR\"))"
# pid＋開始時間當鍵（避免 PID 重用誤判），值是 nice
nices() { ps -o pid=,nice=,lstart= -U "$(id -u)" 2>/dev/null | awk '{k=$1; for (i = 3; i <= NF; i++) k = k "_" $i; print k " " $2}' | sort; }
# 在沙箱裡用 node 跑（正式、壞樣本、預跑都走這一個函式）；node 一律開權限模式，只准讀 scan 範圍
#   第五輪：node 26 內建 node:ffi，可以直接呼叫 libSystem 的 setpriority（PRIO_DARWIN_ROLE 記在別的行程的 role 上，ps 的 nice 看不到）；
#   權限模式擋掉 ffi、process.dlopen、子程序、execve、worker、工作區外的讀檔。macOS 的 node 新舊旗標不同，先試 --permission 再退 --experimental-permission
if [ "$SBX" = mac ]; then if "$NODE" --permission --allow-fs-read="$I" -e 0 >/dev/null 2>&1; then NPERM=(--permission); else NPERM=(--experimental-permission); fi; FSR=(--allow-fs-read="$I" --allow-fs-read="$ROOT/$W1" --allow-fs-read="$ROOT/$W2")
else NPERM=(--experimental-permission); FSR=(--allow-fs-read=/w/source/xiangqi-ios --allow-fs-read="/w/$W1" --allow-fs-read="/w/$W2"); fi   # docker 映像是 node 22（鎖 digest），權限模式還是 --experimental-permission
runn() {
  # 在 source/xiangqi-ios 底下啟動（cwd 在範圍內，上層資料夾不用開放讀取）
  if [ "$SBX" = mac ]; then ( cd "$I" && perl -e 'alarm shift; exec @ARGV or die' "$SUB" sandbox-exec -p "$PROF" "$NODE" "${NPERM[@]}" "${FSR[@]}" "$@" )
  else
    # 只掛 scan 的範圍：source/xiangqi-ios 唯讀，範圍外的資料夾（node_modules 除了 Capacitor 那層、Pods、DerivedData、build、public）用 tmpfs 蓋掉；.git 根本不掛
    # 第九輪：改用 --mount type=bind（來源不存在時直接失敗，不會像 -v 一樣在主機上建資料夾）；路徑都過了白名單
    M=(--mount "type=bind,source=$I,target=/w/source/xiangqi-ios,readonly" --mount "type=bind,source=$ROOT/$W1,target=/w/$W1,readonly" --mount "type=bind,source=$ROOT/$W2,target=/w/$W2,readonly")
    for rel in ${MASKS[@]+"${MASKS[@]}"}; do M+=(--mount "type=tmpfs,destination=/w/source/xiangqi-ios/$rel"); done   # MASKS 在前面已經過白名單
    if [ -d "$I/$CAPD" ]; then M+=(--mount "type=bind,source=$I/$CAPD,target=/w/source/xiangqi-ios/$CAPD,readonly"); fi
    NAME="xq$(od -An -N6 -tx1 /dev/urandom | tr -d ' \n')"
    perl -e 'alarm shift; exec @ARGV or die' "$((SUB + 30))" docker run --rm --name "$NAME" --network none --read-only --cap-drop ALL --security-opt no-new-privileges --pids-limit 64 \
      -u "$(id -u):$(id -g)" -e HOME=/nonexistent "${M[@]}" -w /w/source/xiangqi-ios "$IMG" timeout -s KILL "$SUB" node "${NPERM[@]}" "${FSR[@]}" "$@"
    local c=$?; docker rm -f "$NAME" >/dev/null 2>&1 || true; return $c   # 逾時時 perl 只殺得到 docker 用戶端，容器另外清掉
  fi
}
chk() { runn scripts/check-native.js; }
# 迴圈前預跑：沙箱＋權限模式裡，ffi、process.dlopen、子程序、execve、worker、讀 /etc/hosts 都要失敗，最後印出 PROBE-OK 才算（execve 成功的話根本印不到）
PROBE='const t=[["ffi",()=>{const f=require("node:ffi");f.dlopen("/usr/lib/libSystem.B.dylib",{getpid:{return:"int32",arguments:[]}})}],["dlopen",()=>process.dlopen({exports:{}},"/usr/lib/libSystem.B.dylib")],["child",()=>require("child_process").execFileSync(process.execPath,["-e","0"])],["worker",()=>new (require("worker_threads").Worker)("0",{eval:true})],["read",()=>require("fs").readFileSync("/etc/hosts")],["link-file",()=>{if(process.argv[1])require("fs").readFileSync(process.argv[1]);else throw 0}],["link-dir",()=>{if(process.argv[2])require("fs").readdirSync(process.argv[2]);else throw 0}],["execve",()=>{if(typeof process.execve==="function")process.execve(process.execPath,[process.execPath,"-e","0"])}]];const leak=[];for(const [n,f] of t){try{f();if(n!=="execve"||typeof process.execve==="function")leak.push(n)}catch(e){}}console.log(leak.length?"PROBE-LEAK:"+leak.join(","):"PROBE-OK")'
# 第六輪：倉庫裡放一個連到範圍外的符號連結也讀不到（macOS；docker 的容器裡沒有範圍外的主機檔可連）
PL=(); if [ "$SBX" = mac ]; then L1="$I/.xqp-$(od -An -N4 -tx1 /dev/urandom | tr -d ' \n')"; L2="$L1-d"; ln -s /etc/hosts "$L1"; ln -s "$ROOT/source/xiangqi-db" "$L2"; PL=("$L1" "$L2"); fi
PO="$(runn -e "$PROBE" "${PL[@]}" 2>/dev/null || true)"
if [ ${#PL[@]} -gt 0 ]; then rm -f "${PL[@]}"; fi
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
  if [ "$SBX" = docker ] && [ "$C" -ge 125 ] && [ "$C" -le 127 ]; then hk restore --state "$ST"; echo "✘ 測試不成立：docker 本身出錯（結束代碼 $C），不是 check-native 的結果" >&2; exit 2; fi
  if [ "$SBX" = mac ]; then CH="$(join <(printf '%s\n' "$NB") <(nices) | awk '$2 != $3')"; if [ -n "$CH" ]; then hk restore --state "$ST"; echo "✘ 測試不成立：check-native 跑完，有行程的 nice 變了（$CH）" >&2; exit 2; fi; fi
  hk restore --state "$ST"
  if [ "$K2" = "@clean" ]; then printf '%s\n' "$O"; fi
  RES+="$(printf '%s' "$O" | hk judge "$K2" "$C" "$N")"$'\n'
  N=$((N + 1))
done
set +e
export XQ_INPLACE_SANDBOX="$SBX"
if [ -n "$OUT" ]; then printf '%s' "$RES" | hk final --order "$(printf '%s' "$ORDER" | paste -sd, -)" --out "$OUT"
else printf '%s' "$RES" | hk final --order "$(printf '%s' "$ORDER" | paste -sd, -)"; fi
F=$?
set -e
echo "跑了 $N 次 check-native（含乾淨檢查，沙箱：$SBX）"
exit $F
