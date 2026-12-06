#!/bin/bash

TARGET_DIR="$HOME/idkfree/web/src/assets/icons"
mkdir -p "$TARGET_DIR"
cd "$TARGET_DIR" || exit 1

# URL base de los iconos (raw de GitHub, súper rápido)
BASE_URL="https://raw.githubusercontent.com/tabler/tabler-icons/main/icons/outline"

# Lista de iconos esenciales (nombres exactos de Tabler Icons)
ICONS=(
  "home" "menu-2" "x" "plus" "minus" "check" "search" "settings"
  "user" "user-circle" "user-plus" "users" "user-x"
  "arrow-left" "arrow-right" "arrow-up" "arrow-down"
  "chevron-left" "chevron-right" "chevron-up" "chevron-down"
  "mail" "message-circle" "phone" "bell" "send" "bell-ringing"
  "shopping-cart" "shopping-bag" "credit-card" "wallet" "ticket" "tag" "receipt"
  "calendar" "clock" "map-pin" "map" "world" "compass"
  "alert-circle" "alert-triangle" "info-circle" "circle-check" "circle-x" "loader-2"
  "photo" "video" "music" "play" "pause" "heart" "star" "star-filled"
  "file" "folder" "link" "external-link" "download" "upload" "share" "copy"
  "lock" "unlock" "eye" "eye-off" "shield" "shield-check" "key"
  "trash" "edit" "refresh" "filter" "dots" "dots-vertical"
  "chart-bar" "chart-pie" "trending-up" "rocket" "bolt" "sparkles"
  "brand-google" "brand-github" "brand-telegram" "brand-facebook" "brand-x"
  "device-mobile" "device-desktop" "building" "briefcase" "trophy" "flag"
)

echo "🚀 Descargando ${#ICONS[@]} iconos esenciales..."
echo "📂 Destino: $TARGET_DIR"
echo ""

EXITOS=0
FALLOS=0

for icon in "${ICONS[@]}"; do
    FILE="$TARGET_DIR/$icon.svg"
    
    # Si ya existe, saltar
    if [ -f "$FILE" ]; then
        EXITOS=$((EXITOS + 1))
        continue
    fi
    
    # Intentar 3 veces por icono
    for attempt in 1 2 3; do
        if curl -sSfL --retry 2 --retry-delay 2 --connect-timeout 10 --max-time 30 -o "$FILE" "$BASE_URL/$icon.svg"; then
            echo "✅ $icon.svg"
            EXITOS=$((EXITOS + 1))
            break
        else
            if [ $attempt -eq 3 ]; then
                echo "❌ Falló: $icon.svg"
                FALLOS=$((FALLOS + 1))
                rm -f "$FILE"
            fi
            sleep 1
        fi
    done
done

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Descargados: $EXITOS iconos"
echo "❌ Fallidos: $FALLOS iconos"
echo "📂 Ubicación: $TARGET_DIR"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Verificación: si hay menos de 10, algo salió mal
TOTAL=$(ls -1 "$TARGET_DIR"/*.svg 2>/dev/null | wc -l)
if [ "$TOTAL" -lt 10 ]; then
    echo "⚠️ Advertencia: solo hay $TOTAL iconos. Puede haber un problema de conexión."
    echo "💡 Vuelve a ejecutar ./descargar_iconos.sh (se saltará los que ya tienes)"
fi
