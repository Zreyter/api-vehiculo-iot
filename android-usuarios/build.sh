#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_SDK_ROOT:?Indica la ruta del Android SDK}"
: "${MANDO_KEYSTORE:?Indica la ruta al almacén de firma}"
: "${MANDO_KEY_ALIAS:?Indica el alias de firma}"
: "${MANDO_KEYSTORE_PASSWORD:?Proporciona la contraseña de firma mediante el entorno}"
build_tools="$ANDROID_SDK_ROOT/build-tools/35.0.0"
platform="$ANDROID_SDK_ROOT/platforms/android-35/android.jar"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/classes" "$work/dex"
maven=https://repo.maven.apache.org/maven2
curl -fsSL "$maven/org/java-websocket/Java-WebSocket/1.5.7/Java-WebSocket-1.5.7.jar" -o "$work/websocket.jar"
curl -fsSL "$maven/org/slf4j/slf4j-api/2.0.6/slf4j-api-2.0.6.jar" -o "$work/slf4j.jar"
libraries="$work/websocket.jar:$work/slf4j.jar"
"$build_tools/aapt2" compile --dir res -o "$work/res.zip"
"$build_tools/aapt2" link -I "$platform" --manifest AndroidManifest.xml -o "$work/base.apk" "$work/res.zip"
sources=(src/io/vehiculoiot/usuarios/MainActivity.java)
if [[ -n "${MANDO_ECJ_JAR:-}" ]]; then
  java -jar "$MANDO_ECJ_JAR" -8 -proc:none -classpath "$platform:$libraries" -d "$work/classes" "${sources[@]}"
else
  javac -source 8 -target 8 -bootclasspath "$platform" -classpath "$libraries" -d "$work/classes" "${sources[@]}"
fi
"$build_tools/d8" --min-api 24 --lib "$platform" --output "$work/dex" "$work/websocket.jar" "$work/slf4j.jar" $(find "$work/classes" -name '*.class')
(cd "$work/dex" && zip -q "$work/base.apk" classes.dex)
"$build_tools/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"
output=../control-iot/assets/downloads/Mando-IoT-Usuarios-1.2.apk
"$build_tools/apksigner" sign --ks "$MANDO_KEYSTORE" --ks-key-alias "$MANDO_KEY_ALIAS" \
  --ks-pass env:MANDO_KEYSTORE_PASSWORD --out "$output" "$work/aligned.apk"
"$build_tools/apksigner" verify "$output"
