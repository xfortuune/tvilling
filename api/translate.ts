/**
 * Función serverless de Vercel: POST /api/translate
 * Body: { text: string, targets: string[] }  →  { translations: { [code]: string } }
 *
 * La clave de DeepL se lee SOLO de la variable de entorno DEEPL_API_KEY.
 */
// Extensión .js obligatoria: en Vercel esto se ejecuta como ESM en Node.
import { handleTranslate } from '../src/server/translate.js';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'El cuerpo de la petición debe ser JSON.', code: 'BAD_REQUEST' });
  }
  const { status, body: out } = await handleTranslate(body, process.env.DEEPL_API_KEY);
  return json(status, out);
}

export function GET(): Response {
  return json(405, { error: 'Usa POST para traducir.', code: 'METHOD_NOT_ALLOWED' });
}
