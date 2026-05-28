import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildRelayPayload, extractPaymentLinkUrl } from '../src/makepay';

test('builds relay payload with Contentful metadata', () => {
  assert.deepEqual(
    buildRelayPayload({
      title: 'Launch page',
      amount: '25.00',
      currency: 'USD',
      returnUrl: 'https://example.com/return',
      entryId: 'entry_123',
      contentTypeId: 'landingPage',
      spaceId: 'space_123',
      environmentId: 'master',
    }),
    {
      payload: {
        title: 'Launch page',
        amount: '25.00',
        currency: 'USD',
        returnUrl: 'https://example.com/return',
        successUrl: 'https://example.com/return',
        failureUrl: 'https://example.com/return',
        metadata: {
          source: 'contentful',
          entryId: 'entry_123',
          contentTypeId: 'landingPage',
          spaceId: 'space_123',
          environmentId: 'master',
        },
      },
    },
  );
});

test('extracts payment link URL from MakePay responses', () => {
  assert.equal(
    extractPaymentLinkUrl({ paymentLink: { uid: 'plink_test', url: 'https://pay.example/plink_test' } }),
    'https://pay.example/plink_test',
  );
  assert.equal(extractPaymentLinkUrl({ checkoutUrl: 'https://pay.example/direct' }), 'https://pay.example/direct');
});

test('requires an amount before creating relay payloads', () => {
  assert.throws(
    () =>
      buildRelayPayload({
        title: 'Launch page',
        amount: '',
        currency: 'USD',
      }),
    /Amount is required/,
  );
});
