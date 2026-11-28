# AgroIA — Ticker PWA & Inteligencia de Mercado del Azúcar

Aplicación Web Progresiva (PWA) mobile-first diseñada como **cuña de producto (Product Wedge)** para AgroIA. Resuelve el dolor principal del sector azucarero en Argentina: **la falta de un precio de referencia transparente y confiable**, combinando cotizaciones spot, pronósticos de red neuronal (7 días) y fundamentos macroeconómicos globales (USDA, Brasil, India, Argentina).

---

## 🌟 Características Principales

1. **Ticker de Precio en Tiempo Real:**
   - Cotización de referencia spot (Plaza NOA / Cactus) por bolsa de 50 kg de Azúcar Blanco Común Tipo A.
   - Variación diaria y semanal con porcentaje y valor nominal.
2. **Pronóstico Predictivo AgroIA (AI Engine):**
   - Estimación para la próxima semana calculada mediante series temporales / red neuronal con rango de confianza (93.4%).
3. **Precio Directo Sugerido (PRD) & Ahorro:**
   - Estimación de ahorro por desintermediación sin sobrecostos de corretaje tradicional ($250/bolsa o $150.000 por equipo).
4. **Gráfico Interactivo de Tendencia:**
   - Visualización SVG ultraligera de los últimos 14 días y proyección punteada a 7 días.
5. **Fundamentos Macro (Reportes USDA):**
   - Tarjetas de impacto de los principales polos mundiales: 🇧🇷 Brasil, 🇮🇳 India, 🇦🇷 Argentina y 🇪🇺 Unión Europea.
6. **Mesa Internacional & Paridad:**
   - Contratos ICE NY #11 (crudo), ICE Londres #5 (blanco) y Dólar Agroexportador.
7. **PWA Instalable (iOS & Android):**
   - Sin pasar por App Store ni Google Play: botón de "Instalar App" para acceso directo instantáneo en la pantalla de inicio del teléfono.
   - Soporte offline y carga instantánea mediante Service Worker (`sw.js`).
8. **Captura de Leads & Viralidad:**
   - Suscripción directa para recibir la cotización semanal por WhatsApp.
   - Botón de compartir con mensaje preformateado para grupos de WhatsApp del sector.

---

## 🚀 Puesta en Marcha Local

### Requisitos
- Node.js 18+ o superior.

### Instalación y Ejecución
```bash
# Entrar a la carpeta del proyecto
cd agroia-ticker-pwa

# Modo desarrollo
npm run dev

# Compilar para producción
npm run build

# Iniciar servidor de producción
npm start
```

La aplicación estará disponible en `http://localhost:3000`.

---

## 📡 Pipeline de Datos y Extracción

El script ubicado en `scripts/update_market_data.py` se encarga de actualizar los precios de referencia y recalcular las proyecciones semanales:

```bash
python3 scripts/update_market_data.py
```

---

## 🌐 Despliegue en Producción (Vercel)

El proyecto está listo para desplegarse en 1 clic en Vercel o cualquier hosting serverless de Next.js:
1. Sube el repositorio a GitHub:
   ```bash
   git remote add origin https://github.com/19822731/agroia-ticker-pwa.git
   git branch -M main
   git push -u origin main
   ```
2. Conecta el repositorio en [Vercel](https://vercel.com) e impórtalo como proyecto Next.js.
3. Asigna un dominio amigable (por ejemplo: `precio.agroia.com`).
