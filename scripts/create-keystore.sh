#!/usr/bin/env bash
set -euo pipefail
# TrustLens Android release keystore generator
# Run: bash scripts/create-keystore.sh
# NEVER commit the generated keystore or key.properties to Git.



KEYSTORE_DIR="$(dirname "$0")/../apps/mobile/android"
KEY_PROPERTIES="$KEYSTORE_DIR/key.properties"
STORE_FILE="trustlens-release.jks"
ALIAS="trustlens"
VALIDITY_DAYS=10000

echo "=== TrustLens Android release keystore generator ==="
echo ""
echo "This script creates a signing keystore for the Android release build."
echo "Never commit the keystore file or key.properties to Git."
echo ""

cd "$KEYSTORE_DIR"

# Prompt for passwords
read -r -p "Enter keystore password: " -s STORE_PASSWORD
echo ""
read -r -p "Confirm keystore password: " -s STORE_PASSWORD_CONFIRM
echo ""
read -r -p "Enter key password: " -s KEY_PASSWORD
echo ""
read -r -p "Confirm key password: " -s KEY_PASSWORD_CONFIRM
echo ""

if [ "$STORE_PASSWORD" != "$STORE_PASSWORD_CONFIRM" ]; then
    echo "ERROR: keystore passwords do not match."
    exit 1
fi

if [ "$KEY_PASSWORD" != "$KEY_PASSWORD_CONFIRM" ]; then
    echo "ERROR: key passwords do not match."
    exit 1
fi

if [ -f "$STORE_FILE" ]; then
    echo "ERROR: $STORE_FILE already exists. Remove it first if you want to regenerate."
    exit 1
fi

if [ -f "$KEY_PROPERTIES" ]; then
    echo "ERROR: $KEY_PROPERTIES already exists. Remove it first if you want to regenerate."
    exit 1
fi

echo ""
echo "Generating keystore: $STORE_FILE"
echo "Alias: $ALIAS"
echo "Validity: $VALIDITY_DAYS days"
echo ""

keytool -genkey -v \
    -keystore "$STORE_FILE" \
    -alias "$ALIAS" \
    -keyalg RSA \
    -keysize 2048 \
    -validity "$VALIDITY_DAYS" \
    -storetype JKS \
    -storepass "$STORE_PASSWORD" \
    -keypass "$KEY_PASSWORD" \
    -dname "CN=TrustLens, OU=AIOSpark, O=AIOSpark, L=Bangalore, S=Karnataka, C=IN" \
    -sigalg SHA256withRSA

echo ""
echo "Writing $KEY_PROPERTIES (NEVER commit this file)."

cat > "$KEY_PROPERTIES" << EOF
storePassword=$STORE_PASSWORD
keyPassword=$KEY_PASSWORD
keyAlias=$ALIAS
storeFile=$STORE_FILE
EOF

chmod 600 "$KEY_PROPERTIES"

echo ""
echo "Done."
echo ""
echo "Add these to your CI secrets (GitHub Actions):"
echo "  ANDROID_KEYSTORE_BASE64 = $(base64 "$STORE_FILE")"
echo "  ANDROID_KEYSTORE_PASSWORD = $STORE_PASSWORD"
echo "  ANDROID_KEY_ALIAS = $ALIAS"
echo "  ANDROID_KEY_PASSWORD = $KEY_PASSWORD"
echo ""
echo "Build the release bundle:"
echo "  cd apps/mobile/android"
echo "  ./gradlew bundleRelease"
