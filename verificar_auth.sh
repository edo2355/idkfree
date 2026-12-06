#!/bin/bash

BACKEND="https://idkfree.onrender.com"

echo "🔍 INICIANDO DIAGNÓSTICO DE CREDENCIALES"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 1. Verificar estado del Backend
echo "1️⃣  Comprobando si el backend está vivo..."
HEALTH=$(curl -s -o /dev/null -w "%{http_code}" "$BACKEND/health")
if [ "$HEALTH" == "200" ]; then
    echo "   ✅ Backend VIVO (HTTP 200)"
else
    echo "   ❌ Backend CAÍDO o DESPERTANDO (HTTP $HEALTH)"
fi

#[200~cat << 'EOF' > verificar_auth.sh
#!/bin/bash

BACKEND="https://idkfree.onrender.com"

echo "🔍 INICIANDO DIAGNÓSTICO DE CREDENCIALES"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 1. Verificar estado del Backend
echo "1️⃣  Comprobando si el backend está vivo..."
HEALTH=$(curl -s -o /dev/null -w "%{http_code}" "$BACKEND/health")
if [ "$HEALTH" == "200" ]; then
    echo "   ✅ Backend VIVO (HTTP 200)"
else
    echo "   ❌ Backend CAÍDO o DESPERTANDO (HTTP $HEALTH)"
fi

# 2. Verificar GitHub OAuth
echo ""
echo "2️⃣  Comprobando credenciales de GitHub en el Backend..."
GITHUB_RES=$(curl -s -X POST "$BACKEND/api/auth/github" \
    -H "Content-Type: application/json" \
    -d '{"code":"diagnostico_falso"}')

echo "   Respuesta del servidor: $GITHUB_RES"
if [[ "$GITHUB_RES" == *"Error autenticando con GitHub"* ]]; then
    echo "   ✅ CREDENCIALES DE GITHUB PRESENTES (El backend intentó conectar y falló por código falso)"
elif [[ "$GITHUB_RES" == *"GITHUB_CLIENT_ID"* ]] || [[ "$GITHUB_RES" == *"GITHUB_CLIENT_SECRET"* ]]; then
    echo "   ❌ FALTAN CREDENCIALES DE GITHUB en Render (Environment)"
else
    echo "   ⚠️ Respuesta inesperada. Revisa los logs de Render."
fi

# 3. Verificar Firebase Admin (Backend)
echo ""
echo "3️⃣  Comprobando Firebase Admin en el Backend..."
FIREBASE_RES=$(curl -s -X POST "$BACKEND/api/auth/firebase" \
    -H "Content-Type: application/json" \
    -d '{"idToken":"diagnostico_falso"}')

echo "   Respuesta del servidor: $FIREBASE_RES"
if [[ "$FIREBASE_RES" == *"Token de Firebase inválido"* ]]; then
    echo "   ✅ FIREBASE ADMIN CONFIGURADO (El backend intentó validar y falló por token falso)"
elif [[ "$FIREBASE_RES" == *"FIREBASE_SERVICE_ACCOUNT"* ]] || [[ "$FIREBASE_RES" == *"configuración"* ]]; then
    echo "   ❌ FALTA EL JSON DE FIREBASE en Render (Secret File o Variable)"
else
    echo "   ⚠️ Respuesta inesperada. Revisa los logs de Render."
fi

# 4. Verificar CORS (Frontend -> Backend)
echo ""
echo "4️⃣  Comprobando CORS para el dominio de la Web..."
CORS_RES=$(curl -s -I -X OPTIONS "$BACKEND/api/auth/github" \
    -H "Origin: https://idkfree-1.onrender.com" \
    -H "Access-Control-Request-Method: POST")

if [[ "$CORS_RES" == *"access-control-allow-origin: https://idkfree-1.onrender.com"* ]] || [[ "$CORS_RES" == *"access-control-allow-origin: *"* ]]; then
    echo "   ✅ CORS CONFIGURADO CORRECTAMENTE"
else
    echo "   ❌ CORS FALLANDO. El backend no permite peticiones desde idkfree-1.onrender.com"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Diagnóstico completado."
