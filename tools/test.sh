#!/usr/bin/env bash
# Ujian penuh: sintaks, enjin, UI, lobi.
set -euo pipefail
cd "$(dirname "$0")/.."
echo "== bina =="
python3 tools/build.py --chk >/dev/null
echo "== sintaks =="
node --check tests/chk.js && echo "  OK"
fail=0
for t in t t2 t3 i18ntest lobitest p2ptest animtest perftest hariantest senjatatest audiotest changelogtest aitest; do
  echo "== $t =="
  out=$(NO3D=1 node tests/h.js "tests/$t.js" 2>&1 || true)
  echo "$out" | grep -vE "^    at |^Error: Pustaka" | tail -4
  if echo "$out" | grep -qE "FAIL|TEST FAIL|LOAD ERROR"; then fail=1; fi
done
echo "== liputan bahasa Inggeris =="
python3 tools/i18n_extract.py >/tmp/i18n_baki.txt 2>&1 || { cat /tmp/i18n_baki.txt | tail -20; fail=1; }
tail -1 /tmp/i18n_baki.txt
echo "== hikayattest =="
node tests/hikayattest.js | tail -4 || fail=1
if [ "$fail" -ne 0 ]; then echo "ADA UJIAN GAGAL"; exit 1; fi
echo "SEMUA UJIAN LULUS"
