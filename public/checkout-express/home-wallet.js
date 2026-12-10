// Live Apple Pay + Stripe Link on the homepage Violet phone card (#ch-order / #one-box .bx-say[data-get="1"]),
// using the exact same live payment/shipping flow as /checkout-express/live/ (live mode explicit).
const ENDPOINT = '/checkout-express/live/';
const CARD_URL = '/checkout-express/live/';
const RETURN_URL = location.origin + '/checkout-live/return/';
const ORDER_KEY = 'violet-order';
const NOT_CHARGED = ' You haven’t been charged.';
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usd = (cents) => money.format(cents / 100);
const shortUsd = (cents) => (cents % 100 === 0 ? '$' + (cents / 100) : usd(cents));

function injectStyle() {
  if (document.getElementById('violet-home-wallet-style')) return;
  const style = document.createElement('style');
  style.id = 'violet-home-wallet-style';
  style.textContent = `
.violet-home-wallet { width: 100%; align-self: stretch; display: grid; gap: 8px; margin-top: 8px; color: inherit; text-align: center; pointer-events: auto; }
.violet-home-wallet .vhw-price { font: 600 15px/1.2 var(--mono, ui-monospace, Menlo, monospace); font-variant-numeric: tabular-nums; }
.violet-home-wallet .vhw-price span { font-size: 12px; font-weight: 400; opacity: .72; }
.violet-home-wallet .vhw-slot { min-height: 44px; width: 100%; }
.violet-home-wallet .vhw-slot[hidden] { display: none !important; }
.violet-home-wallet .vhw-error { margin: 0; font-size: 12px; line-height: 1.35; color: inherit; opacity: .9; }
.violet-home-wallet .vhw-error[hidden] { display: none !important; }
.violet-home-wallet .vhw-card { display: inline-flex; align-items: center; justify-content: center; margin: 0 auto; min-height: 28px; padding: 2px 10px; color: inherit; font: 400 13px/1.2 var(--mono, ui-monospace, Menlo, monospace); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; touch-action: manipulation; }
.violet-home-wallet .vhw-card:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
html:not([data-boxat='log']) .bx-say:not(.on) .violet-home-wallet { transition: none !important; opacity: 0 !important; pointer-events: none !important; }
`;
  document.head.append(style);
}

const store = {
  get(key) { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } },
};
const remember = (order) => store.set(ORDER_KEY, { ...(store.get(ORDER_KEY) || {}), ...order, live: true, at: Date.now() });

async function post(action, payload = {}) {
  let response;
  try {
    response = await fetch(ENDPOINT + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw Object.assign(new Error('We couldn’t reach checkout. Check your connection and try again.'), { network: true });
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(result.error || 'Checkout could not continue. Please try again.'), { status: response.status });
  return result;
}

function loadStripeScript() {
  if (typeof window.Stripe === 'function') return Promise.resolve(window.Stripe);
  if (loadStripeScript.promise) return loadStripeScript.promise;
  loadStripeScript.promise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://js.stripe.com/endive/stripe.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Stripe), { once: true });
      existing.addEventListener('error', () => reject(new Error('Stripe failed to load.')), { once: true });
      return;
    }
    const tag = document.createElement('script');
    tag.src = 'https://js.stripe.com/endive/stripe.js';
    tag.async = true;
    tag.onload = () => resolve(window.Stripe);
    tag.onerror = () => reject(new Error('Stripe failed to load.'));
    document.head.append(tag);
  });
  return loadStripeScript.promise;
}

let configPromise = null;
function getConfig() {
  if (!configPromise) configPromise = post('config');
  return configPromise;
}

async function mountStripeInto(wrapper) {
  const slot = wrapper.querySelector('.vhw-slot');
  const priceEl = wrapper.querySelector('.vhw-price');
  const errEl = wrapper.querySelector('.vhw-error');
  const showError = (msg) => { errEl.textContent = msg; errEl.hidden = !msg; };

  try {
    const [{ publishableKey, deviceAmount }, StripeFn] = await Promise.all([getConfig(), loadStripeScript()]);
    const phonePrice = Number.isSafeInteger(deviceAmount) && deviceAmount > 0 ? deviceAmount : 9900;
    priceEl.innerHTML = `${shortUsd(phonePrice)} <span>+ shipping</span>`;

    const stripe = StripeFn(publishableKey);
    const elements = stripe.elements({
      mode: 'payment',
      amount: phonePrice,
      currency: 'usd',
      allowedPaymentMethodTypes: ['card', 'link'],
    });
    const wallet = elements.create('expressCheckout', {
      emailRequired: true,
      shippingAddressRequired: true,
      allowedShippingCountries: ['US'],
      buttonHeight: 44,
      buttonTheme: { applePay: 'black', googlePay: 'black' },
      buttonType: { applePay: 'buy', googlePay: 'buy' },
      layout: { maxColumns: 2, maxRows: 1, overflow: 'auto' },
      shippingRates: [{ id: 'ground', displayName: 'USPS Ground Advantage', amount: 0 }],
      paymentMethods: { applePay: 'always', googlePay: 'always', link: 'auto' },
    });

    let walletQuote = null;
    let generation = 0;

    wallet.on('ready', ({ availablePaymentMethods }) => {
      const any = availablePaymentMethods && Object.values(availablePaymentMethods).some(Boolean);
      slot.hidden = !any;
    });
    wallet.on('click', (event) => {
      walletQuote = null;
      showError('');
      elements.update({ amount: phonePrice });
      event.resolve();
    });
    wallet.on('shippingaddresschange', async (event) => {
      const version = ++generation;
      walletQuote = null;
      try {
        const result = await post('quote', { address: event.address });
        if (version !== generation) return event.reject();
        walletQuote = result.quote;
        elements.update({ amount: phonePrice + walletQuote.amount });
        event.resolve({
          shippingRates: [{ id: 'ground', displayName: walletQuote.displayName, amount: walletQuote.amount }],
          lineItems: [{ name: 'Violet phone', amount: phonePrice }],
        });
      } catch (error) {
        if (version === generation) {
          showError(error.status === 422 ? 'USPS Ground can’t deliver to that address. Choose another address in your wallet.' : error.message);
        }
        event.reject();
      }
    });
    wallet.on('cancel', () => {
      generation += 1;
      walletQuote = null;
      elements.update({ amount: phonePrice });
    });
    let confirmVeil = null;
    const setConfirming = (on, label = 'Confirming your order…') => {
      if (on) {
        if (!confirmVeil) {
          confirmVeil = document.createElement('div');
          confirmVeil.setAttribute('role', 'status');
          confirmVeil.setAttribute('aria-live', 'polite');
          confirmVeil.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(185,184,179,0.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#0f0f0f;font:400 15px/1.4 "Geist Mono Variable","Geist Mono",ui-monospace,monospace;';
          confirmVeil.innerHTML = '<div style="display:grid;justify-items:center;gap:14px;"><span style="width:24px;height:24px;border:1.5px solid rgba(15,15,15,0.2);border-top-color:#0f0f0f;border-radius:50%;animation:vc-spin 0.7s linear infinite;"></span><span data-vc-label></span></div><style>@keyframes vc-spin{to{transform:rotate(360deg)}}</style>';
          document.body.append(confirmVeil);
        }
        const lbl = confirmVeil.querySelector('[data-vc-label]');
        if (lbl) lbl.textContent = label;
        confirmVeil.hidden = false;
      } else if (confirmVeil) {
        confirmVeil.hidden = true;
      }
    };

    wallet.on('confirm', async (event) => {
      setConfirming(true, 'Confirming your order…');
      try {
        if (!walletQuote) throw new Error('Choose a shipping address to calculate the total first.');
        const reviewed = walletQuote;
        const { error: submitError } = await elements.submit();
        if (submitError) throw submitError;
        const { error, confirmationToken } = await stripe.createConfirmationToken({
          elements,
          params: { return_url: RETURN_URL },
        });
        if (error) throw error;
        const address = event.shippingAddress?.address;
        const name = event.shippingAddress?.name;
        const email = event.billingDetails?.email;
        let clientSecret;
        try {
          ({ clientSecret } = await post('intent', {
            address, name, email, quotedAmount: reviewed.amount, confirmationToken: confirmationToken.id,
          }));
        } catch (failure) {
          if (failure.status === 409) {
            throw new Error('Shipping changed. Reopen the wallet to review the new total.');
          }
          throw failure;
        }
        remember({
          secret: clientSecret,
          pk: publishableKey,
          status: 'pending',
          deviceAmount: phonePrice,
          amount: phonePrice + reviewed.amount,
          shipping: reviewed.amount,
          shippingName: reviewed.displayName,
          name, address, email,
        });
        const { error: confirmationError, paymentIntent } = await stripe.confirmPayment({
          clientSecret,
          confirmParams: { confirmation_token: confirmationToken.id, return_url: RETURN_URL },
          redirect: 'if_required',
        });
        if (confirmationError) throw confirmationError;
        if (paymentIntent) {
          remember({ id: paymentIntent.id, status: paymentIntent.status });
          if (paymentIntent.status === 'succeeded') {
            setConfirming(true, 'Order confirmed…');
            fetch('/checkout-live/complete/', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ payment_intent: paymentIntent.id, payment_intent_client_secret: clientSecret }),
              keepalive: true,
            }).catch(() => {});
          }
          location.assign(paymentIntent.status === 'succeeded' ? '/checkout-live/complete/' : RETURN_URL);
        }
      } catch (error) {
        setConfirming(false);
        const message = (error?.message || 'Checkout could not continue. Please try again.') + NOT_CHARGED;
        walletQuote = null;
        showError(message);
        event.paymentFailed({ reason: 'fail', message });
      }
    });

    wallet.mount(slot);
  } catch {
    // Keep "Pay by card" fully usable even if Stripe or /config fails to load
    slot.hidden = true;
  }
}

function scanAndMount() {
  const lists = document.querySelectorAll('#one-box .bx-say .bx-get');
  for (const list of lists) {
    const card = list.closest('.bx-say');
    if (!card || card.querySelector('.violet-home-wallet')) continue;
    const buy = card.querySelector('a[href="/checkout-express/live/"]') || card.querySelector('a.key');
    if (!buy) continue;

    injectStyle();
    const wrapper = document.createElement('div');
    wrapper.className = 'violet-home-wallet';
    wrapper.innerHTML =
      '<div class="vhw-price">$99 <span>+ shipping</span></div>' +
      '<div class="vhw-slot"></div>' +
      '<p class="vhw-error" role="alert" hidden></p>' +
      `<a class="vhw-card" href="${CARD_URL}">Pay by card</a>`;
    buy.replaceWith(wrapper);
    // Defer Stripe.js download/iframe mount until the user actually settles on the Order chapter (ch === 'order') so no scroll transition ever stalls
    let mounted = false, settleTimer = 0;
    const nearOrder = () => document.documentElement.dataset.ch === 'order' || window.scrollY > window.innerHeight * 12.4;
    const mountOnce = () => { if (mounted) return; mounted = true; clearTimeout(settleTimer); removeEventListener('scroll', onScroll); mountStripeInto(wrapper); };
    const onScroll = () => {
      if (!nearOrder()) return;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(mountOnce, 220);
    };
    if (nearOrder()) mountOnce();
    else { addEventListener('scroll', onScroll, { passive: true }); }
  }
}

function init() {
  if (location.pathname !== '/' && location.pathname !== '/index.html') return;
  scanAndMount();
  const target = document.getElementById('one-box') || document.body;
  if (target) {
    new MutationObserver(scanAndMount).observe(target, { childList: true, subtree: true });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
