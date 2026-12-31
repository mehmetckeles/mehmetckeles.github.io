#!/bin/bash
# bash yukle.sh KOK_ADRES ANAHTAR DOSYA...   (anahtarin SHA-256 ozeti once D1 "kitap" anahtar tablosuna yazilir)
set -e; K=$1; A=$2; shift 2
for f in "$@"; do ad=$(basename "$f"); boy=$(stat -c%s "$f"); oz=$(sha256sum "$f"|cut -c1-16); g=$(mktemp -d); split -b 1048576 -d -a 2 "$f" $g/p; n=0
 for p in $g/p*; do curl -sSf -X PUT -H "x-anahtar: $A" --data-binary @$p "$K/y/$ad?p=$n" >/dev/null; n=$((n+1)); done
 case $ad in *.mp3) t=audio/mpeg;; *) t="application/json; charset=utf-8";; esac
 curl -sSf -X POST -H "x-anahtar: $A" -d "{\"tip\":\"$t\",\"boy\":$boy,\"n\":$n,\"oz\":\"$oz\"}" "$K/y/$ad"; echo " $ad $n parca"
 [ "$(curl -sSf "$K/d/$ad"|sha256sum|cut -c1-16)" = "$oz" ] && echo "geri okundu, ayni" || { echo "FARKLI: $ad"; exit 1; }; done
