// Writes the built-in order message templates as a portable JSON pack for
// developers outside this codebase: docs/message-templates/joboy-message-templates.json
//
//   npm run export:templates
//
// The output is deterministic; tests/frontend/message-templates-pack.test.js
// fails when the committed file is out of date with src/lib/messageTemplates.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SYSTEM_TEMPLATES } from '../src/lib/messageTemplates/catalog.js';
import { buildTemplatePack } from '../src/lib/messageTemplates/pack.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'docs', 'message-templates', 'joboy-message-templates.json');

const pack = buildTemplatePack(SYSTEM_TEMPLATES);
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(pack, null, 2)}\n`, 'utf8');

const customers = pack.templates.filter((template) => template.recipient === 'customer').length;
console.log(`Wrote ${pack.templates.length} templates (${customers} customer, ${pack.templates.length - customers} partner) to ${target}`);
