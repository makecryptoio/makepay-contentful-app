# Setup

## Contentful App

1. Build the app with `npm run build`.
2. Upload `dist/` to Contentful app hosting or deploy it to a static host.
3. Create a private app definition in Contentful.
4. Enable the app in entry sidebar and short-text field locations.
5. Install the app in the target space and environment.
6. Configure field IDs and the relay endpoint.

## Relay

The relay is required because MakePay key secrets must not run in the
Contentful browser iframe.

```bash
MAKEPAY_KEY_ID=...
MAKEPAY_KEY_SECRET=...
MAKEPAY_BASE_URL=https://www.makecrypto.io
MAKEPAY_ALLOWED_ORIGIN=https://app.contentful.com
node examples/node-relay/server.mjs
```
