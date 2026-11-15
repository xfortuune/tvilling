#!/usr/bin/env node
// Busca claves de DeepL en los archivos que irían al repo (versionados o no ignorados).
// Uso: npm run check-secrets  (también se ejecuta en el hook pre-commit)
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const files = execSync('git ls-files -z --cached --others --exclude-standard', { encoding: 'utf8' })
  .split('\0')
  .filter((f) => f && !f.startsWith('node_modules/') && f !== 'package-lock.json');

const RULES = [
  // Clave con formato DeepL: UUID, opcionalmente con ":fx" (Free)
  [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?::fx)?/i, 'clave con formato DeepL'],
  // Cualquier cadena larga terminada en ":fx"
  [/[0-9a-z-]{16,}:fx\b/i, 'valor terminado en ":fx"'],
  // "DeepL-Auth-Key <valor literal>" (permitidos: ${variable} y <placeholder>)
  [/DeepL-Auth-Key\s+(?![$<{`])[A-Za-z0-9:-]{8,}/, 'cabecera DeepL-Auth-Key con valor real'],
  // DEEPL_API_KEY=valor en archivos de entorno o similares
  [/DEEPL_API_KEY\s*=\s*["']?(?![<$])[A-Za-z0-9:-]{8,}/, 'DEEPL_API_KEY con valor'],
];

const hits = [];
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  text.split(/\r?\n/).forEach((line, i) => {
    for (const [re, what] of RULES) if (re.test(line)) hits.push(`${file}:${i + 1}  (${what})`);
  });
}

if (hits.length) {
  console.error('✖ Posible API key en el código. Commit bloqueado:\n  ' + hits.join('\n  '));
  process.exit(1);
}
console.log(`✓ Sin API keys en ${files.length} archivos.`);
