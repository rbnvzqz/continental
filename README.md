# Continental — PWA

## Pasos para publicar en Vercel

### 1. Genera los íconos
Necesitas dos imágenes PNG con el logo/ícono de la app:
- `public/icon-192.png` (192×192 px)
- `public/icon-512.png` (512×512 px)

Puedes generarlos gratis en: https://realfavicongenerator.net
Sube cualquier imagen cuadrada y descarga los PNG.

### 2. Sube a GitHub
```bash
git init
git add .
git commit -m "Continental PWA"
git remote add origin https://github.com/TU_USUARIO/continental.git
git push -u origin main
```

### 3. Despliega en Vercel
- Ve a vercel.com → New Project
- Importa el repo de GitHub
- Framework: Vite (lo detecta automático)
- Click Deploy

### 4. Instala en iPhone
- Abre el link de Vercel en **Safari**
- Toca el botón compartir (□↑)
- "Agregar a pantalla de inicio"
- Listo — abre como app nativa sin barra de Safari

## Desarrollo local
```bash
npm install
npm run dev
```
