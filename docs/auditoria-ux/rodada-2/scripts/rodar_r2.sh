#!/usr/bin/env bash
# 20 resoluções, 3 Chromes por vez (mais que isso deixava a animação atrasada nas capturas)
TAMANHOS=("360 800" "375 667" "390 844" "412 915" "430 932" "360 640" "844 390" "667 375" "768 1024" "820 1180" "1024 768" "1180 820" "1024 1366" "1280 600" "1280 720" "1366 768" "1440 900" "1536 864" "1920 1080" "2560 1440")
i=0
for t in "${TAMANHOS[@]}"; do
  timeout 600 node auditar_v2.mjs $t r2 > "r2/log-${t// /x}.txt" 2>&1 &
  i=$((i+1))
  if (( i % 3 == 0 )); then wait; fi
done
wait
ls r2/*.json | wc -l
