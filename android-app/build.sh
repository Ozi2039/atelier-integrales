#!/usr/bin/env bash
# Construit atelier-du-jour.apk sans Gradle, avec les outils Android SDK.
#
# Prerequis :
#   JAVA_HOME         JDK 17
#   ANDROID_SDK_ROOT  dossier SDK avec platforms/android-34 et build-tools/34.0.0
#   site web construit dans dist/ (lancer `npm run build` avant)
#
# Usage : bash android-app/build.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$ROOT/.." && pwd)"
JAVA_HOME="${JAVA_HOME:?definir JAVA_HOME (JDK 17)}"
SDK="${ANDROID_SDK_ROOT:-/tmp/androidbuild/sdk}"
BT="$SDK/build-tools/34.0.0"
ANDROID_JAR="$SDK/platforms/android-34/android.jar"
WEB="${WEB_DIR:-$REPO/dist}"
OUT="$ROOT/build"
KEYSTORE="$ROOT/plume-debug.keystore"
APK_OUT="${APK_OUT:-$REPO/atelier-du-jour.apk}"

export PATH="$JAVA_HOME/bin:$PATH"

if [ ! -f "$ANDROID_JAR" ] || [ ! -x "$BT/aapt2" ]; then
  echo "SDK Android introuvable dans $SDK" >&2
  exit 1
fi
if [ ! -f "$WEB/index.html" ]; then
  echo "Site construit introuvable dans $WEB : lancer npm run build d'abord" >&2
  exit 1
fi

rm -rf "$OUT" "$ROOT/assets"
mkdir -p "$OUT/classes" "$OUT/dex" "$OUT/res/flat" "$OUT/gen" "$ROOT/assets/www"

# Le site embarque est le build Vite complet (HTML, JS, CSS, polices KaTeX, favicon).
cp -R "$WEB"/. "$ROOT/assets/www/"
# Ne jamais embarquer un APK ou version.json deja copies dans dist/.
rm -f "$ROOT/assets/www/atelier-du-jour.apk" "$ROOT/assets/www/version.json"

# 1. Ressources
find "$ROOT/res" -name '*.xml' | sort | while IFS= read -r f; do
  "$BT/aapt2" compile -o "$OUT/res/flat" "$f"
done

"$BT/aapt2" link \
  -o "$OUT/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$ROOT/AndroidManifest.xml" \
  -A "$ROOT/assets" \
  --java "$OUT/gen" \
  --min-sdk-version 26 \
  --target-sdk-version 34 \
  --version-code 8 \
  --version-name 2.4 \
  "$OUT"/res/flat/*.flat

# 2. Code Java puis DEX
mapfile -t JAVA_FILES < <(find "$ROOT/java" "$OUT/gen" -name '*.java' | sort)
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options \
  -classpath "$ANDROID_JAR" \
  -d "$OUT/classes" \
  "${JAVA_FILES[@]}"

"$BT/d8" --lib "$ANDROID_JAR" --min-api 26 --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class' | sort)

# 3. Assemblage de l'APK
cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT/dex" && zip -q "$OUT/unsigned.apk" classes.dex)

# resources.arsc doit rester non compresse pour Android 11+
if unzip -lv "$OUT/unsigned.apk" | grep -q 'resources.arsc.*Defl'; then
  (cd "$OUT" && zip -q -d unsigned.apk resources.arsc && zip -q -0 unsigned.apk resources.arsc)
fi

"$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

# 4. Signature (meme cle de developpement que l'ancienne application Plume :
#    les mises a jour s'installent par-dessus et gardent les donnees locales)
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -alias plume \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass plume1234 -keypass plume1234 \
    -dname "CN=Plume, O=Plume, C=FR"
fi

"$BT/apksigner" sign \
  --ks "$KEYSTORE" --ks-pass pass:plume1234 --key-pass pass:plume1234 \
  --out "$APK_OUT" "$OUT/aligned.apk"

"$BT/apksigner" verify --print-certs "$APK_OUT"
"$BT/aapt2" dump badging "$APK_OUT" | sed -n '1,5p'
echo "APK pret : $APK_OUT"
