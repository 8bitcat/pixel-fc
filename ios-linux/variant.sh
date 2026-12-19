# Varianten för bygget i WSL (kopierat från mobilfabriken/ios-linux, 2026-12-13). Toy Tycoon har bara en variant.
#   . ios-linux/variant.sh [toytycoon]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-toytycoon}
case "$VARIANT" in
  toytycoon) APPNAMN=ToyTycoon; BUNDLE=io.eightbitcat.toytycoon; APPID=6846571408; NAMN="Toy Tycoon"; SCHEMA=toytycoon ;;
  *) echo "okänd variant «$VARIANT» (toytycoon)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
