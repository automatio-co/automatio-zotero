#!/usr/bin/env bash
# Opens the plugin in the real Zotero on a virtual screen: run.sh <folder of Zotero> [language]
set -eu
OUT=/tmp/zotero-e2e
LANGUAGE=${2:-en-US}
PROFILE=$(mktemp -d)
mkdir -p "$OUT" pictures "$PROFILE/extensions"
cp automatio.xpi "$PROFILE/extensions/zotero@automatio.ai.xpi"
(cd e2e/driver && zip -qr "$PROFILE/extensions/driver@automatio.ai.xpi" .)
cat > "$PROFILE/user.js" <<'PREFS'
user_pref("extensions.autoDisableScopes", 0);
user_pref("extensions.enabledScopes", 15);
user_pref("extensions.startupScanScopes", 15);
user_pref("extensions.automatio.apiUrl", "http://127.0.0.1:8765");
user_pref("extensions.zotero.firstRun2", false);
user_pref("extensions.zotero.firstRunGuidance", false);
user_pref("app.update.enabled", false);
PREFS
echo "user_pref(\"intl.locale.requested\", \"$LANGUAGE\");" >> "$PROFILE/user.js"
python3 e2e/stand_in.py & API=$!
"$1/zotero" -profile "$PROFILE" -datadir "$PROFILE/data" -ZoteroDebugText > "$OUT/zotero.log" 2>&1 & ZOTERO=$!
trap 'kill $API $ZOTERO 2>/dev/null || true' EXIT

shot() { import -window root "pictures/$LANGUAGE-$1.png"; }
wait_for() { for _ in $(seq 1 240); do [ "$(cat "$OUT/step" 2>/dev/null)" = "$1" ] && return 0; [ -f "$OUT/result.json" ] && return 0; sleep 0.5; done; }
wait_for key; sleep 3; shot 1-key
xdotool type --delay 40 'test-key'; xdotool key Return
wait_for item; sleep 4; shot 2-ask
xdotool type --delay 20 'Does standing at work help against back pain?'; sleep 1; shot 3-typed
xdotool key Return
wait_for working; sleep 2; shot 4-working
wait_for answered; sleep 1; shot 5-answered
wait_for collection; sleep 4; shot 6-collection
xdotool type --delay 20 'Where do these studies agree?'; xdotool key Return
for _ in $(seq 1 120); do [ -f "$OUT/result.json" ] && break; sleep 0.5; done
sleep 1; shot 7-end
grep -i 'automatio' "$OUT/zotero.log" | grep -i error || true
python3 e2e/check.py "$LANGUAGE"
