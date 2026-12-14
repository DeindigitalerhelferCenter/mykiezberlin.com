#!/bin/bash
# usage: [POST=1] [URL=https://...] ig_story.sh <local jpg> <name>  -> Instagram story with link sticker (S22, adb)
# 2026-12-14 (owner UYGULA 2): sticker text "DEVAMI - MEHR LESEN", translucent style, placed in the free band of the card
# (card layout: text <=1250 px, free band 1290-1420). Checked by screenshot before posting; not OK -> not posted.
A=/c/Users/mckin/AppData/Local/Android/Sdk/platform-tools/adb.exe; D=R3CT50NYCRL
SP="${SP:-$(dirname "$0")}"; URL="${URL:-https://mykiezberlin.com/}"; F="$1"; N="$2"
MSYS_NO_PATHCONV=1 $A -s $D push "$(cygpath -w "$F")" "/sdcard/Pictures/$N.jpg" >/dev/null
MSYS_NO_PATHCONV=1 $A -s $D shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d "file:///sdcard/Pictures/$N.jpg" >/dev/null; sleep 3
ID=$(MSYS_NO_PATHCONV=1 $A -s $D shell content query --uri content://media/external/images/media --projection _id --where "_display_name=\'$N.jpg\'" | grep -o "_id=[0-9]*" | tail -1 | cut -d= -f2)
[ -z "$ID" ] && { echo "no id"; exit 1; }
MSYS_NO_PATHCONV=1 $A -s $D shell am start -a android.intent.action.SEND -t image/jpeg --eu android.intent.extra.STREAM content://media/external/images/media/$ID --grant-read-uri-permission -n com.instagram.android/com.instagram.share.handleractivity.StoryShareHandlerActivity >/dev/null; sleep 9
dump() { MSYS_NO_PATHCONV=1 $A -s $D shell uiautomator dump /sdcard/u.xml >/dev/null; MSYS_NO_PATHCONV=1 $A -s $D shell cat /sdcard/u.xml > "$SP/u.xml"; }
center() { grep -o "$1[^>]*bounds=\"[^\"]*\"" "$SP/u.xml" | head -1 | grep -o '\[[0-9,]*\]\[[0-9,]*\]' | sed -E 's/\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]/\1 \2 \3 \4/' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'; }
drag() { $A -s $D shell input motionevent DOWN 540 1050; sleep 0.4; for y in $(seq 1075 25 1460) 1465; do $A -s $D shell input motionevent MOVE 540 $y; sleep 0.06; done; sleep 0.3; $A -s $D shell input motionevent UP 540 1465; sleep 2; }
check() { MSYS_NO_PATHCONV=1 $A -s $D exec-out screencap -p > "$SP/chk.png"; python -c "
from PIL import Image
im=Image.open(r'$SP/chk.png').convert('L')
w=lambda y0,y1: sum(1 for x in range(300,780,6) for y in range(y0,y1,6) if im.getpixel((x,y))>235)
print('OK' if w(1380,1500)>150 and w(1000,1100)<20 else 'BAD')"; }
dump
if grep -q "Vorgeschlagenes Audio" "$SP/u.xml"; then $A -s $D shell input tap 732 183; sleep 2; fi
$A -s $D shell input tap 985 318; sleep 3; dump
C=$(center 'content-desc="Link-Sticker"'); if [ -z "$C" ]; then $A -s $D shell input tap 985 318; sleep 4; dump; C=$(center 'content-desc="Link-Sticker"'); fi; [ -z "$C" ] && { echo "no sticker"; exit 2; }
$A -s $D shell input tap $C; sleep 3
$A -s $D shell input text "$URL"; sleep 2
dump; T=$(center 'text="Sticker-Text personalisieren"'); if [ -n "$T" ]; then $A -s $D shell input tap $T; sleep 1.5; $A -s $D shell input tap 540 820; sleep 1; $A -s $D shell input text "DEVAMI%s-%sMEHR%sLESEN"; sleep 1.5; fi
$A -s $D shell input tap 1003 382; sleep 3
$A -s $D shell input tap 540 1045; sleep 1.2   # 1 tap = translucent style
drag
MSYS_NO_PATHCONV=1 $A -s $D exec-out screencap -p > "$SP/igs_$N.png"
R=$(check); [ "$R" != OK ] && { drag; R=$(check); }; echo "check $R"; [ "$R" = OK ] && [ "$POST" = 1 ] && { $A -s $D shell input tap 250 2097; sleep 8; }
echo "ok $N"
