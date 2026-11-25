// Copies the backend OpenAPI contract into contracts/ and records its hash in contracts.lock.
// Source: CONTRACTS_SOURCE (file path or https URL of a tagged backend release asset);
// default: the sibling checkout in the ~/dev/bus-core workspace.
// Usage: CONTRACTS_SOURCE=... CONTRACTS_TAG=v0.1.0 pnpm contracts:pull && pnpm contracts:generate
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const source = process.env.CONTRACTS_SOURCE ?? '../backend/contracts/openapi.json';
const tag = process.env.CONTRACTS_TAG ?? 'workspace-local';

const text = source.startsWith('https://')
  ? await (await fetch(source)).text()
  : await readFile(source, 'utf8');
const doc = JSON.parse(text);
if (!String(doc.openapi).startsWith('3.1')) throw new Error(`expected OpenAPI 3.1, got ${doc.openapi}`);

await writeFile('contracts/openapi.json', text);
const sha256 = createHash('sha256').update(text).digest('hex');
await writeFile('contracts.lock', `backend=${tag}\nopenapi.sha256=${sha256}\n`);
console.log(`contracts pulled from ${source} (backend=${tag}, sha256=${sha256.slice(0, 12)}…)`);
