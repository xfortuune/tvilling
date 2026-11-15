import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { handleTranslate } from './src/server/translate';

/**
 * Sirve /api/translate también con `npm run dev` (sin Vercel CLI),
 * leyendo DEEPL_API_KEY de .env.local. Con `vercel dev` la ruta la atiende Vercel.
 */
function devApi(apiKey: string | undefined): Plugin {
  return {
    name: 'tvilling-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/translate', (req, res) => {
        const send = (status: number, body: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(body));
        };
        if (req.method !== 'POST') return send(405, { error: 'Usa POST para traducir.', code: 'METHOD_NOT_ALLOWED' });
        let raw = '';
        req.on('data', (c) => (raw += c));
        req.on('end', async () => {
          let body: unknown;
          try {
            body = JSON.parse(raw);
          } catch {
            return send(400, { error: 'El cuerpo de la petición debe ser JSON.', code: 'BAD_REQUEST' });
          }
          const r = await handleTranslate(body, apiKey);
          send(r.status, r.body);
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), devApi(env.DEEPL_API_KEY)],
    test: { include: ['src/**/*.test.ts'] },
  };
});
