import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();

const requiredFiles = [
  'README.md',
  'package.json',
  'index.html',
  'src/App.tsx',
  'src/main.tsx',
  'src/makepay.ts',
  'src/styles.css',
  'examples/node-relay/server.mjs',
  'test/makepay.test.ts',
  'docs/SETUP.md',
  'docs/ROADMAP.md',
  'docs/REPOSITORY_PROTECTION.md',
  'SECURITY.md',
  'CONTRIBUTING.md',
  'LICENSE',
  '.github/workflows/validate.yml',
  '.github/dependabot.yml',
];

const forbidden = [
  new RegExp('Jo' + 'zef', 'i'),
  new RegExp('orange' + 'btc', 'i'),
  new RegExp('vcp' + '_[A-Za-z0-9]+'),
  new RegExp('sbp' + '_[A-Za-z0-9]+'),
  new RegExp('Payments' + '2025'),
];

function fail(message) {
  console.error(`validate: ${message}`);
  process.exitCode = 1;
}

function walk(dir) {
  const entries = [];
  for (const name of readdirSync(dir)) {
    if (['.git', 'node_modules', 'dist'].includes(name)) {
      continue;
    }

    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      entries.push(...walk(path));
    } else {
      entries.push(path);
    }
  }
  return entries;
}

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    fail(`missing ${file}`);
  }
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (pkg.name !== '@makepay/contentful-app') {
  fail('unexpected package name');
}
if (!pkg.dependencies?.['@contentful/app-sdk']) {
  fail('Contentful App SDK dependency is required');
}

const app = readFileSync(join(root, 'src/App.tsx'), 'utf8');
for (const expected of ['sdk.app.onConfigure', 'sdk.window.startAutoResizer', 'relayEndpoint']) {
  if (!app.includes(expected)) {
    fail(`App.tsx missing ${expected}`);
  }
}

const makepay = readFileSync(join(root, 'src/makepay.ts'), 'utf8');
for (const expected of ['buildRelayPayload', 'createPaymentLinkThroughRelay', 'extractPaymentLinkUrl']) {
  if (!makepay.includes(expected)) {
    fail(`makepay.ts missing ${expected}`);
  }
}

const relay = readFileSync(join(root, 'examples/node-relay/server.mjs'), 'utf8');
for (const expected of ['X-MakeCrypto-Key-Id', 'X-MakeCrypto-Key-Secret', '/api/partner/v1/makepay/payment-links']) {
  if (!relay.includes(expected)) {
    fail(`relay missing ${expected}`);
  }
}

for (const path of walk(root)) {
  const rel = relative(root, path);
  if (/\.(png|jpg|jpeg|gif|webp|zip|tar|gz)$/i.test(rel)) {
    continue;
  }

  const content = readFileSync(path, 'utf8');
  for (const pattern of forbidden) {
    if (pattern.test(content)) {
      fail(`${rel} contains forbidden pattern ${pattern}`);
    }
  }
}

if (process.exitCode) {
  process.exit();
}

console.log('validate: Contentful app metadata and safety checks passed');
