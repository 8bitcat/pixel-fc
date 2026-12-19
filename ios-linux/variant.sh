# Varianten för bygget i WSL (kopierat från mobilfabriken/ios-linux, 2026-12-13). Pixel FC har bara en variant.
#   . ios-linux/variant.sh [pixelfc]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-pixelfc}
case "$VARIANT" in
  pixelfc) APPNAMN=PixelFC; BUNDLE=io.eightbitcat.pixelfc; APPID=6849587113; NAMN="Pixel FC"; SCHEMA=pixelfc ;;
  *) echo "okänd variant «$VARIANT» (pixelfc)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
