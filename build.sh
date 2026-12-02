#!/bin/bash
# Builds muostafa-academy APK. Needs Android SDK at $SDK (build-tools 34, platform 34), JDK 17, node.
set -e
cd "$(dirname "$0")"
export PATH=$HOME/jdk17/bin:$PATH
SDK=${SDK:-$HOME/sdk/sdkroot}; BT=$SDK/build-tools/34.0.0; AJ=$SDK/platforms/android-34/android.jar
VER=${1:-1.0}; CODE=${2:-1}
rm -rf out && mkdir -p out/classes out/assets/web out/res
(cd web && node build.mjs ../out/assets/web)
$BT/aapt2 compile --dir android/res -o out/res.zip
$BT/aapt2 link -o out/base.apk -I $AJ --manifest android/AndroidManifest.xml --version-name $VER --version-code $CODE -R out/res.zip -A out/assets --min-sdk-version 24 --target-sdk-version 28
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath $AJ -d out/classes $(find android/src -name '*.java')
$BT/d8 --release --lib $AJ --output out $(find out/classes -name "*.class")
(cd out && zip -q -r base.apk classes.dex)
$BT/zipalign -f 4 out/base.apk out/aligned.apk
[ -f signing/academy.keystore ] || { mkdir -p signing; keytool -genkeypair -keystore signing/academy.keystore -storepass academy-pass -keypass academy-pass -alias academy -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=MUOSTAFA Academy" >/dev/null 2>&1; }
$BT/apksigner sign --v1-signing-enabled true --ks signing/academy.keystore --ks-pass pass:academy-pass --key-pass pass:academy-pass --out out/muostafa-academy-v$VER.apk out/aligned.apk
$BT/apksigner verify out/muostafa-academy-v$VER.apk && echo BUILT out/muostafa-academy-v$VER.apk
