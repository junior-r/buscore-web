// Copies the backend OpenAPI contract and the 3D parts catalog (parts.v1) into contracts/ and
// records their hashes in contracts.lock.
// Source: CONTRACTS_SOURCE (file path or https URL of a tagged backend release asset);
// default: the sibling checkout in the ~/dev/bus-core workspace.
// Usage: CONTRACTS_SOURCE=... CONTRACTS_TAG=v0.1.0 pnpm contracts:pull && pnpm contracts:generate
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const source = process.env.CONTRACTS_SOURCE ?? '../backend/contracts/openapi.json';
// parts.v1.json sits next to openapi.json in the backend (contracts/visual/).
const partsSource = process.env.PARTS_SOURCE ?? source.replace(/openapi\.json$/, 'visual/parts.v1.json');
const tag = process.env.CONTRACTS_TAG ?? 'workspace-local';

const text = source.startsWith('https://')
  ? await (await fetch(source)).text()
  : await readFile(source, 'utf8');
const doc = JSON.parse(text);
if (!String(doc.openapi).startsWith('3.1')) throw new Error(`expected OpenAPI 3.1, got ${doc.openapi}`);

const partsText = partsSource.startsWith('https://') ? await (await fetch(partsSource)).text() : await readFile(partsSource, 'utf8');
if (JSON.parse(partsText).schema !== 'parts.v1') throw new Error('expected parts.v1');

await writeFile('contracts/openapi.json', text);
await writeFile('contracts/parts.v1.json', partsText);
const sha256 = createHash('sha256').update(text).digest('hex');
const partsSha = createHash('sha256').update(partsText).digest('hex');
await writeFile('contracts.lock', `backend=${tag}\nopenapi.sha256=${sha256}\nparts.sha256=${partsSha}\n`);
console.log(`contracts pulled from ${source} (backend=${tag}, sha256=${sha256.slice(0, 12)}…)`);
