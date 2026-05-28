export interface AppInstallationParameters {
  relayEndpoint: string;
  defaultCurrency: string;
  titleFieldId: string;
  amountFieldId: string;
  returnUrl: string;
}

export interface RelayPayloadInput {
  title: string;
  amount: string;
  currency: string;
  returnUrl?: string;
  entryId?: string;
  contentTypeId?: string;
  spaceId?: string;
  environmentId?: string;
}

export interface RelayPayload {
  payload: {
    title: string;
    amount: string;
    currency: string;
    returnUrl?: string;
    successUrl?: string;
    failureUrl?: string;
    metadata: Record<string, string | undefined>;
  };
}

export type JsonObject = Record<string, unknown>;

export function buildRelayPayload(input: RelayPayloadInput): RelayPayload {
  if (!input.amount) {
    throw new Error('Amount is required.');
  }

  return {
    payload: {
      title: input.title,
      amount: input.amount,
      currency: input.currency || 'USD',
      returnUrl: input.returnUrl || undefined,
      successUrl: input.returnUrl || undefined,
      failureUrl: input.returnUrl || undefined,
      metadata: {
        source: 'contentful',
        entryId: input.entryId,
        contentTypeId: input.contentTypeId,
        spaceId: input.spaceId,
        environmentId: input.environmentId,
      },
    },
  };
}

export async function createPaymentLinkThroughRelay(relayEndpoint: string, relayPayload: RelayPayload): Promise<JsonObject> {
  if (!relayEndpoint || !/^https?:\/\//.test(relayEndpoint)) {
    throw new Error('A valid relay endpoint is required.');
  }

  const response = await fetch(relayEndpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify(relayPayload),
  });

  const body = (await response.json()) as JsonObject;
  if (!response.ok) {
    throw new Error(`Relay returned HTTP ${response.status}: ${JSON.stringify(body)}`);
  }

  return body;
}

export function extractPaymentLinkUrl(response: JsonObject): string | undefined {
  const link = response.paymentLink && typeof response.paymentLink === 'object'
    ? (response.paymentLink as JsonObject)
    : response;

  for (const key of ['url', 'checkoutUrl', 'paymentUrl', 'href', 'link']) {
    const value = link[key];
    if (typeof value === 'string' && /^https?:\/\//.test(value)) {
      return value;
    }
  }

  return undefined;
}

export function readFieldValue(sdk: any, fieldId: string): unknown {
  const field = sdk.entry?.fields?.[fieldId];
  if (!field?.getValue) {
    return undefined;
  }

  return field.getValue();
}
