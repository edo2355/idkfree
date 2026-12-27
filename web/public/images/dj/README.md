# DJ / Rave photos para la landing

Solta aca las fotos que tengas permiso de usar (amiga DJ, colegas, etc.).

## Nomenclatura recomendada
- dj-01.jpg, dj-02.jpg, dj-03.jpg, ... (orden importa: 01 va primero)
- Tambien acepta .png, .webp, .jpeg
- Tamano ideal: 1200x800 a 1600x900 px, menor a 400 KB cada una

## Como se usan
El componente busca automaticamente dj-01.jpg.
Si no existe, cae a rave-editorial.jpg, luego rave-editorial-alt.jpg, luego URL remota.

## Rotacion automatica
Si agregas dj-01.jpg a dj-04.jpg, el componente rota cada 8s (ROTATE_DJ = true).

## Para subir
    cd ~/idkfree
    git add web/public/images/dj/
    git commit -m "feat(landing): fotos DJ reales con permiso"
    git push
