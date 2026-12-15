const PADDLE_SCRIPT_URL = 'https://cdn.paddle.com/paddle/v2/paddle.js';

let scriptPromise = null;
let initializedToken = '';
let paddleEventHandler = null;

function loadPaddleScript() {
  if (window.Paddle) return Promise.resolve(window.Paddle);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = PADDLE_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(window.Paddle);
    script.onerror = () => reject(new Error('No se pudo cargar Paddle.js.'));
    document.head.appendChild(script);
  });

  return scriptPromise;
}

async function getPaddleClient() {
  const token = import.meta.env.VITE_PADDLE_CLIENT_TOKEN || '';
  const environment = String(import.meta.env.VITE_PADDLE_ENV || 'sandbox').toLowerCase();

  if (!token.trim()) {
    throw new Error('Falta configurar VITE_PADDLE_CLIENT_TOKEN en la web.');
  }

  const Paddle = await loadPaddleScript();
  if (!Paddle) throw new Error('Paddle.js no está disponible.');

  if (initializedToken !== token) {
    if (environment === 'sandbox' && Paddle.Environment?.set) {
      Paddle.Environment.set('sandbox');
    }

    Paddle.Initialize({
      token,
      eventCallback: (event) => {
        if (paddleEventHandler) paddleEventHandler(event);

        const eventName = String(event?.name || '').toLowerCase();
        if (eventName.includes('error')) {
          console.error('Paddle checkout error', event);
        }
      },
    });

    initializedToken = token;
  }

  return Paddle;
}

export async function previewPaddlePrices({ items, countryCode } = {}) {
  const cleanItems = Array.isArray(items)
    ? items.filter((item) => String(item?.priceId || '').trim()).map((item) => ({
        priceId: String(item.priceId).trim(),
        quantity: Math.max(1, Number(item.quantity) || 1),
      }))
    : [];

  if (!cleanItems.length) throw new Error('No hay precios de Paddle para consultar.');

  const Paddle = await getPaddleClient();
  const preview = await Paddle.PricePreview({
    items: cleanItems,
    ...(countryCode ? { address: { countryCode: String(countryCode).toUpperCase() } } : {}),
  });
  const lineItems = preview?.data?.details?.lineItems || [];

  return lineItems.map((item) => {
    const currency = String(
      item?.price?.unitPrice?.currencyCode ||
      item?.price?.unitPrice?.currency_code ||
      preview?.data?.currencyCode ||
      'PEN'
    ).toUpperCase();
    const totalInMinorUnits = Number(item?.totals?.total);
    const zeroDecimalCurrencies = new Set([
      'BIF', 'CLP', 'DJF', 'GNF', 'ISK', 'JPY', 'KMF', 'KRW', 'PYG', 'RWF',
      'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF',
    ]);
    const amount = Number.isFinite(totalInMinorUnits)
      ? totalInMinorUnits / (zeroDecimalCurrencies.has(currency) ? 1 : 100)
      : 0;

    return {
      priceId: String(item?.price?.id || item?.priceId || ''),
      amount,
      currency,
      formattedTotal: String(item?.formattedTotals?.total || ''),
    };
  });
}

export async function openPaddleCheckout({
  priceId,
  tenantId,
  plan,
  billingCycle,
  currency,
  onEvent,
}) {
  paddleEventHandler = typeof onEvent === 'function' ? onEvent : null;
  const Paddle = await getPaddleClient();
  const environment = String(import.meta.env.VITE_PADDLE_ENV || 'sandbox').toLowerCase();

  const checkoutOptions = {
    items: [
      {
        priceId,
        quantity: 1,
      },
    ],
    customData: {
      tenantId: String(tenantId || ''),
      plan: String(plan || ''),
      billingCycle: String(billingCycle || ''),
      currency: String(currency || ''),
    },
  };

  console.info('Opening Paddle checkout', {
    priceId,
    environment,
    tenantId: tenantId || null,
    plan,
    billingCycle,
    currency,
  });

  Paddle.Checkout.open({
    settings: {
      displayMode: 'overlay',
      theme: 'light',
    },
    ...checkoutOptions,
  });
}
