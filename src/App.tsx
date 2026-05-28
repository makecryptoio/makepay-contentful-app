import { useEffect, useMemo, useState } from 'react';
import {
  AppInstallationParameters,
  buildRelayPayload,
  createPaymentLinkThroughRelay,
  extractPaymentLinkUrl,
  readFieldValue,
} from './makepay';
import './styles.css';

type ContentfulSdk = any;

interface AppProps {
  sdk: ContentfulSdk;
}

const emptyParameters: AppInstallationParameters = {
  relayEndpoint: '',
  defaultCurrency: 'USD',
  titleFieldId: 'title',
  amountFieldId: 'amount',
  returnUrl: '',
};

export function App({ sdk }: AppProps) {
  const [parameters, setParameters] = useState<AppInstallationParameters>({
    ...emptyParameters,
    ...(sdk.parameters?.installation ?? {}),
  });
  const [message, setMessage] = useState('');
  const isConfig = sdk.location?.is?.('app-config');

  useEffect(() => {
    sdk.window.startAutoResizer();

    if (isConfig) {
      sdk.app.onConfigure(async () => ({
        parameters,
        targetState: await sdk.app.getCurrentState(),
      }));
      sdk.app.setReady();
    }
  }, [isConfig, parameters, sdk]);

  const entryValues = useMemo(
    () => ({
      title: readFieldValue(sdk, parameters.titleFieldId),
      amount: readFieldValue(sdk, parameters.amountFieldId),
    }),
    [parameters.amountFieldId, parameters.titleFieldId, sdk],
  );

  if (isConfig) {
    return <ConfigurationForm parameters={parameters} setParameters={setParameters} />;
  }

  async function createLink() {
    setMessage('');

    try {
      const relayPayload = buildRelayPayload({
        title: String(entryValues.title || 'Contentful entry'),
        amount: String(entryValues.amount || ''),
        currency: parameters.defaultCurrency,
        returnUrl: parameters.returnUrl,
        entryId: sdk.entry?.getSys?.().id ?? sdk.ids?.entry,
        contentTypeId: sdk.contentType?.sys?.id,
        spaceId: sdk.ids?.space,
        environmentId: sdk.ids?.environment,
      });

      const response = await createPaymentLinkThroughRelay(parameters.relayEndpoint, relayPayload);
      const url = extractPaymentLinkUrl(response);

      if (url && sdk.field?.setValue) {
        await sdk.field.setValue(url);
      }

      setMessage(url ? `Created MakePay link: ${url}` : 'Created MakePay link.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to create MakePay link.');
    }
  }

  return (
    <main className="makepay-shell">
      <header>
        <h1>MakePay</h1>
        <p>Create hosted payment links from this Contentful entry.</p>
      </header>

      <dl>
        <div>
          <dt>Title</dt>
          <dd>{String(entryValues.title || 'Not mapped')}</dd>
        </div>
        <div>
          <dt>Amount</dt>
          <dd>{String(entryValues.amount || 'Not mapped')}</dd>
        </div>
        <div>
          <dt>Currency</dt>
          <dd>{parameters.defaultCurrency}</dd>
        </div>
      </dl>

      <button type="button" onClick={createLink} disabled={!parameters.relayEndpoint}>
        Create Payment Link
      </button>

      {message && <p className="message">{message}</p>}
      {!parameters.relayEndpoint && <p className="message error">Configure a relay endpoint before use.</p>}
    </main>
  );
}

function ConfigurationForm({
  parameters,
  setParameters,
}: {
  parameters: AppInstallationParameters;
  setParameters: (parameters: AppInstallationParameters) => void;
}) {
  function update(key: keyof AppInstallationParameters, value: string) {
    setParameters({ ...parameters, [key]: value });
  }

  return (
    <main className="makepay-shell">
      <header>
        <h1>MakePay Configuration</h1>
        <p>Use a merchant-hosted relay endpoint. Do not store MakePay secrets in Contentful.</p>
      </header>

      <label>
        Relay endpoint
        <input
          value={parameters.relayEndpoint}
          onChange={(event) => update('relayEndpoint', event.target.value)}
          placeholder="https://api.example.com/makepay/payment-links"
        />
      </label>

      <label>
        Default currency
        <input value={parameters.defaultCurrency} onChange={(event) => update('defaultCurrency', event.target.value)} />
      </label>

      <label>
        Title field ID
        <input value={parameters.titleFieldId} onChange={(event) => update('titleFieldId', event.target.value)} />
      </label>

      <label>
        Amount field ID
        <input value={parameters.amountFieldId} onChange={(event) => update('amountFieldId', event.target.value)} />
      </label>

      <label>
        Return URL
        <input value={parameters.returnUrl} onChange={(event) => update('returnUrl', event.target.value)} />
      </label>
    </main>
  );
}
