# Tvilling

**Tvilling** («gemelo» en sueco y noruego) es un traductor de español a **sueco**, **noruego (bokmål)**, **danés** y **finlandés** a la vez, que calcula **cuánto se parece cada uno al sueco**. Acepta palabras sueltas y frases.

| Español   | Sueco  | Noruego | Similitud |
| --------- | ------ | ------- | --------- |
| hola      | hej    | hei     | **67 %**  |
| invierno  | vinter | vinter  | **100 %** |

<!-- Captura de pantalla: sustituye esta línea por ![Tvilling](docs/captura.png) -->

## Qué hace

- Traduce con la API de **DeepL** a todos los idiomas configurados **en paralelo**.
- Muestra una tarjeta por idioma con su bandera, la traducción y un botón 🔊 de pronunciación (Web Speech API; se desactiva si el navegador no tiene esa voz).
- Resalta **letra a letra** lo que cambia entre las traducciones.
- El **% de similitud** es el protagonista: un círculo animado que va de tonos cálidos (poco parecido) a fríos/verdes (muy parecido).
- En frases, además de la similitud global, muestra un **desglose palabra a palabra**.
- Historial de las últimas 20 búsquedas (localStorage) y caché en memoria para no gastar cuota repitiendo frases.

## Cómo se calcula la similitud

Todo vive en [`src/lib/similarity.ts`](src/lib/similarity.ts), un módulo puro con tests en Vitest.

1. **Normalización** (solo para calcular; en pantalla se ve la traducción original):
   minúsculas, sin puntuación ni símbolos (`Hej!` → `hej`) y sin espacios sobrantes.
   Las letras **å, ä, ö, æ, ø** se tratan como letras propias: `söt` y `søt` se diferencian en una letra.
2. **Distancia de Levenshtein**: número mínimo de inserciones, borrados o sustituciones de un carácter para pasar de un texto al otro.
3. **Fórmula**:

   ```
   similitud = round((1 − levenshtein(a, b) / max(len(a), len(b))) × 100)
   ```

   `hej` → `hei`: 1 cambio sobre 3 letras → (1 − 1/3) × 100 = **67 %**.
   Dos textos vacíos se consideran idénticos (100 %).
4. **Frases**: la similitud global se calcula sobre la frase completa normalizada. Para el desglose:
   - si tienen el mismo número de palabras, se emparejan **por posición**;
   - si no, se usa un **alineamiento de coste mínimo** (tipo Needleman–Wunsch): emparejar dos palabras cuesta `1 − similitud` y dejar una sin pareja cuesta 1. Las palabras sin pareja aparecen con **0 %**.

## Idiomas

Idiomas disponibles: **sueco** (principal), **noruego bokmål**, **danés** y **finlandés**.

- El **icono de ajustes** (⚙, arriba a la derecha) permite activar o quitar idiomas. La elección se guarda en el navegador.
- El **sueco es el idioma principal**: siempre está activo, no se puede quitar y todos los demás se comparan con él (sueco – noruego, sueco – danés, sueco – finlandés).
- Hace falta al menos un idioma además del sueco para poder comparar.
- La caché guarda cada idioma por separado: si activas un idioma después de traducir, solo se pide a DeepL ese idioma.

Los idiomas están en [`src/config/languages.ts`](src/config/languages.ts) (código DeepL, nombre, bandera y código de voz). Para añadir otro basta con una entrada más; `main: true` marca el principal y `defaultEnabled: true` los que vienen activados la primera vez (ahora los cuatro).

## Estructura

```
api/translate.ts          Función serverless de Vercel (POST /api/translate)
src/server/translate.ts   Validación, llamadas a DeepL y errores (testeado)
src/lib/similarity.ts     Normalización, Levenshtein, alineamiento y diff
src/config/languages.ts   Idiomas destino
src/App.tsx, components/  Interfaz (React + Vite + TypeScript)
scripts/check-secrets.mjs Comprueba que no se sube ninguna API key
```

`POST /api/translate` recibe `{ "text": "hola", "targets": ["SV", "NB"] }` y devuelve `{ "translations": { "SV": "Hej!", "NB": "Hei!" } }`.
Valida que el texto no esté vacío y no supere 300 caracteres, y traduce los errores de DeepL a mensajes en español (456 cuota agotada, 403 clave no válida, 429 demasiadas peticiones).

## Ejecutar en local

Requisitos: Node.js 20 o superior y una cuenta de [DeepL API Free](https://www.deepl.com/pro-api).

```bash
npm install
cp .env.example .env.local     # y pega tu clave en DEEPL_API_KEY
```

**Con Vercel CLI** (igual que en producción):

```bash
npm i -g vercel
vercel dev
```

**Sin Vercel CLI**: `npm run dev` también sirve `/api/translate` leyendo `DEEPL_API_KEY` de `.env.local`.

Tests y comprobaciones:

```bash
npm test              # tests unitarios (Vitest)
npm run build         # typecheck + build de producción
npm run check-secrets # busca API keys antes de hacer commit
```

`npm install` activa un hook `pre-commit` (`.githooks/pre-commit`) que ejecuta `check-secrets` y bloquea el commit si encuentra una clave.

## Configurar `DEEPL_API_KEY`

La clave **solo** se lee de la variable de entorno `DEEPL_API_KEY` en el servidor: nunca llega al navegador ni debe estar en el repo (`.env`, `.env.local` y `.vercel` están en `.gitignore`).

- **Local**: en `.env.local` → `DEEPL_API_KEY=<tu-clave>`
- **Vercel**: *Project → Settings → Environment Variables*, o con la CLI:

  ```bash
  vercel env add DEEPL_API_KEY
  ```

Las claves Free (terminan en `:fx`) usan `https://api-free.deepl.com/v2/translate`; si algún día usas una clave Pro, se usa `https://api.deepl.com` automáticamente.

## Desplegar en Vercel

1. Entra en [vercel.com/new](https://vercel.com/new) e importa este repositorio de GitHub.
2. Vercel detecta **Vite** automáticamente (build `npm run build`, salida `dist`); no hace falta cambiar nada.
3. En *Environment Variables* añade `DEEPL_API_KEY` con tu clave (Production, Preview y Development).
4. Pulsa **Deploy**. Si añades la variable después del primer despliegue, haz *Redeploy* para que se aplique.

## Licencia

[MIT](LICENSE)
