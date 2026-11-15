import { describe, expect, it, vi } from 'vitest';
import { DEEPL_FREE_URL, DEEPL_PRO_URL, deeplUrl, handleTranslate } from './translate';
import { POST } from '../../api/translate';

const KEY = 'test-key:fx';
const FAKE: Record<string, string> = { SV: 'Hej!', NB: 'Hei!' };

function okFetch() {
  return vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const { target_lang } = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ translations: [{ text: FAKE[target_lang] }] }), { status: 200 });
  }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

const statusFetch = (status: number) =>
  (async () => new Response('', { status })) as unknown as typeof fetch;

describe('handleTranslate', () => {
  it('traduce en paralelo a todos los idiomas pedidos', async () => {
    const f = okFetch();
    const r = await handleTranslate({ text: 'hola', targets: ['SV', 'NB'] }, KEY, f);
    expect(r).toEqual({ status: 200, body: { translations: { SV: 'Hej!', NB: 'Hei!' } } });
    expect(f).toHaveBeenCalledTimes(2);
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(DEEPL_FREE_URL);
    expect(init.headers.Authorization).toBe(`DeepL-Auth-Key ${KEY}`);
    expect(JSON.parse(init.body)).toEqual({ text: ['hola'], source_lang: 'ES', target_lang: 'SV' });
  });

  it('valida texto vacío, demasiado largo e idiomas', async () => {
    const f = okFetch();
    expect((await handleTranslate({ text: '   ', targets: ['SV'] }, KEY, f)).status).toBe(400);
    expect((await handleTranslate({ text: 'a'.repeat(301), targets: ['SV'] }, KEY, f)).body).toMatchObject({
      code: 'TEXT_TOO_LONG',
    });
    expect((await handleTranslate({ text: 'a'.repeat(300), targets: ['SV'] }, KEY, f)).status).toBe(200);
    expect((await handleTranslate({ text: 'hola', targets: [] }, KEY, f)).status).toBe(400);
    expect((await handleTranslate({ text: 'hola', targets: ['XX'] }, KEY, f)).body).toMatchObject({
      code: 'BAD_TARGETS',
    });
    expect((await handleTranslate(null, KEY, f)).status).toBe(400);
  });

  it('falla si falta la API key', async () => {
    const r = await handleTranslate({ text: 'hola', targets: ['SV'] }, undefined, okFetch());
    expect(r).toMatchObject({ status: 500, body: { code: 'MISSING_KEY' } });
  });

  it.each([
    [456, 503, 'QUOTA_EXCEEDED', /cuota/],
    [403, 500, 'INVALID_KEY', /clave/],
    [429, 429, 'TOO_MANY_REQUESTS', /Demasiadas peticiones/],
    [500, 502, 'DEEPL_ERROR', /error/],
  ])('DeepL %i → %i %s', async (deeplStatus, status, code, msg) => {
    const r = await handleTranslate({ text: 'hola', targets: ['SV', 'NB'] }, KEY, statusFetch(deeplStatus));
    expect(r.status).toBe(status);
    expect(r.body).toMatchObject({ code });
    expect((r.body as { error: string }).error).toMatch(msg);
  });

  it('error de red', async () => {
    const f = (async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    const r = await handleTranslate({ text: 'hola', targets: ['SV'] }, KEY, f);
    expect(r).toMatchObject({ status: 502, body: { code: 'NETWORK' } });
  });

  it('elige endpoint Free o Pro según la clave', () => {
    expect(deeplUrl('abc:fx')).toBe(DEEPL_FREE_URL);
    expect(deeplUrl('abc')).toBe(DEEPL_PRO_URL);
  });
});

describe('POST /api/translate', () => {
  it('rechaza JSON inválido', async () => {
    const res = await POST(new Request('http://x/api/translate', { method: 'POST', body: '{nope' }));
    expect(res.status).toBe(400);
  });

  it('responde 500 legible sin DEEPL_API_KEY', async () => {
    const prev = process.env.DEEPL_API_KEY;
    delete process.env.DEEPL_API_KEY;
    const res = await POST(
      new Request('http://x/api/translate', {
        method: 'POST',
        body: JSON.stringify({ text: 'hola', targets: ['SV'] }),
      }),
    );
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ code: 'MISSING_KEY' });
    if (prev !== undefined) process.env.DEEPL_API_KEY = prev;
  });
});
