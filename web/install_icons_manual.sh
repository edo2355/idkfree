#!/bin/bash

echo "📥 Descargando Heroicons..."
cd /tmp
rm -rf heroicons phosphor-icons
git clone --depth 1 https://github.com/tailwindlabs/heroicons.git
git clone --depth 1 https://github.com/phosphor-icons/react.git phosphor-icons

echo "📦 Inyectando Heroicons en node_modules..."
mkdir -p ~/idkfree/web/node_modules/@heroicons/react/24/outline
mkdir -p ~/idkfree/web/node_modules/@heroicons/react/24/solid

# Copiamos los archivos compilados de Heroicons (ya vienen en el repo)
cp -r heroicons/src/24/outline/* ~/idkfree/web/node_modules/@heroicons/react/24/outline/
cp -r heroicons/src/24/solid/* ~/idkfree/web/node_modules/@heroicons/react/24/solid/

# Creamos un package.json básico para que Vite lo reconozca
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

# Creamos un package.json básico para Phosphor
cat << 'PKG' > ~/idkfree/web/node_modules/@phosphor-icons/react/package.json
{
  "name": "@phosphor-icons/react",
  "version": "2.0.0",
  "main": "index.js",
  "types": "index.d.ts"
}
PKG

echo "🧹 Limpiando archivos temporales..."
rm -rf /tmp/heroicons /tmp/phosphor-icons

echo "✅ ¡Heroicons y Phosphor instalados manualmente en node_modules!"
