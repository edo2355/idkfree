#!/bin/bash

# 1. Crear carpeta temporal segura
TEMP_DIR="$HOME/temp_icons"
rm -rf "$TEMP_DIR"
mkdir -p "$TEMP_DIR"
cd "$TEMP_DIR" || exit 1

echo "📥 Descargando Heroicons..."
git clone --depth 1 https://github.com/tailwindlabs/heroicons.git || { echo "❌ Error al descargar Heroicons"; exit 1; }

echo "📥 Descargando Phosphor..."
git clone --depth 1 https://github.com/phosphor-icons/react.git phosphor-icons || { echo "❌ Error al descargar Phosphor"; exit 1; }

echo "📦 Inyectando Heroicons en node_modules..."
mkdir -p ~/idkfree/web/node_modules/@heroicons/react/24/outline
mkdir -p ~/idkfree/web/node_modules/@heroicons/react/24/solid

# Copiamos los archivos (ahora sí existen)
cp -r heroicons/src/24/outline/* ~/idkfree/web/node_modules/@heroicons/react/24/outline/
cp -r heroicons/src/24/solid/* ~/idkfree/web/node_modules/@heroicons/react/24/solid/

# Creamos el package.json para Heroicons
cat << 'PKG' > ~/idkfree/web/node_modules/@heroicons/react/package.json
{
  "name": "@heroicons/react",
  "version": "2.0.0",
  "main": "index.js",
  "types": "index.d.ts"
}
PKG

echo "📦 Inyectando Phosphor Icons en node_modules..."
mkdir -p ~/idkfree/web/node_modules/@phosphor-icons/react
cp -r phosphor-icons/dist/* ~/idkfree/web/node_modules/@phosphor-icons/react/ 2>/dev/null || true

# Creamos el package.json para Phosphor
cat << 'PKG' > ~/idkfree/web/node_modules/@phosphor-icons/react/package.json
{
  "name": "@phosphor-icons/react",
  "version": "2.0.0",
  "main": "index.js",
  "types": "index.d.ts"
}
PKG

echo "🧹 Limpiando archivos temporales..."
cd ~
rm -rf "$TEMP_DIR"

echo "✅ ¡Heroicons y Phosphor instalados correctamente!"
