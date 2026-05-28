import { createServer } from 'node:http';

const port = Number(process.env.PORT || 8787);
const baseUrl = (process.env.MAKEPAY_BASE_URL || 'https://www.makecrypto.io').replace(/\/+$/, '');
const allowedOrigin = process.env.MAKEPAY_ALLOWED_ORIGIN || 'https://app.contentful.com';

function json(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json',
    'access-control-allow-origin': allowedOrigin,
    'access-control-allow-methods': 'POST,OPTIONS',
    'access-control-allow-headers': 'content-type',
  });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function createPaymentLink(payload) {
  const response = await fetch(`${baseUrl}/api/partner/v1/makepay/payment-links`, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'X-MakeCrypto-Key-Id': requiredEnv('MAKEPAY_KEY_ID'),
      'X-MakeCrypto-Key-Secret': requiredEnv('MAKEPAY_KEY_SECRET'),
    },
    body: JSON.stringify({
      status: 'active',
      sendPaymentRequestEmail: false,
      payload,
    }),
  });

  const body = await response.json();
  if (!response.ok) {
    throw new Error(`MakePay returned HTTP ${response.status}: ${JSON.stringify(body)}`);
  }

  return body;
}

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required.`);
  }
  return value;
}

createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    json(response, 204, {});
    return;
  }

  if (request.method !== 'POST' || request.url !== '/makepay/payment-links') {
    json(response, 404, { error: 'Not found' });
    return;
  }

  try {
    const body = await readJson(request);
    const paymentLink = await createPaymentLink(body.payload);
    json(response, 200, paymentLink);
  } catch (error) {
    json(response, 400, { error: error instanceof Error ? error.message : 'Unknown error' });
  }
}).listen(port, () => {
  console.log(`MakePay Contentful relay listening on http://localhost:${port}`);
});
