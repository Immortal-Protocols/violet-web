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
.violet-home-wallet .vhw-slot { position: relative; min-height: 0; width: 100%; }
.violet-home-wallet .vhw-slot.has-ph-1 { min-height: 44px; }
.violet-home-wallet .vhw-slot.has-ph-2 { min-height: 96px; }
.violet-home-wallet .vhw-slot[hidden] { display: none !important; }
.violet-home-wallet .vhw-ece { position: relative; z-index: 1; opacity: 1; visibility: visible; width: 100%; }
.violet-home-wallet .vhw-ph { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; gap: 8px; transition: opacity .22s ease; }
.violet-home-wallet .vhw-ph.vhw-ph-hold { pointer-events: none; }
.violet-home-wallet .vhw-ph.vhw-ph-hold .vhw-ph-btn { animation: none; opacity: 1; }
.violet-home-wallet .vhw-ph.vhw-ph-done { opacity: 0; pointer-events: none; }
.violet-home-wallet .vhw-ph-btn { appearance: none; border: 0; margin: 0; padding: 0 12px; height: 44px; width: 100%; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; font: 500 17px/1 -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif; letter-spacing: -0.015em; cursor: pointer; touch-action: manipulation; animation: vhw-pulse 1.5s ease-in-out infinite; }
.violet-home-wallet .vhw-ph-apple { background: #000000; color: #ffffff; }
.violet-home-wallet .vhw-ph-link { background: #00d66f; color: #011e0f; font-size: 15px; }
.violet-home-wallet .vhw-ph-apple .vhw-ap-mark { display: inline-flex; align-items: center; gap: 1px; font-weight: 500; }
.violet-home-wallet .vhw-ph-btn svg { flex: none; display: block; transform: translateY(-1px); }
@supports (-webkit-appearance: -apple-pay-button) {
  .violet-home-wallet .vhw-ph-apple { -webkit-appearance: -apple-pay-button; -apple-pay-button-type: buy; -apple-pay-button-style: black; border-radius: 6px; font-size: 0; color: transparent; }
  .violet-home-wallet .vhw-ph-apple > * { display: none !important; }
}
@keyframes vhw-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .76; } }
@media (prefers-reduced-motion: reduce) { .violet-home-wallet .vhw-ph-btn { animation: none; } }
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
  const ece = wrapper.querySelector('.vhw-ece') || slot;
  const ph = wrapper.querySelector('.vhw-ph');
  const priceEl = wrapper.querySelector('.vhw-price');
  const errEl = wrapper.querySelector('.vhw-error');
  const showError = (msg) => { errEl.textContent = msg; errEl.hidden = !msg; };
  const clearPlaceholder = (immediate = false) => {
    if (!ph || ph.dataset.cleared) return;
    ph.dataset.cleared = '1';
    ph.setAttribute('aria-busy', 'false');
    ph.style.pointerEvents = 'none';
    ph.classList.add('vhw-ph-hold');
    if (immediate) { ph.remove(); return; }
    // Stripe's `ready` event fires 200-400ms before the cross-origin iframe paints its buttons; hold solid underneath until painted, then crossfade cleanly.
    setTimeout(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!ph.isConnected) return;
        let done = false;
        const finish = () => { if (done) return; done = true; ph.remove(); slot.classList.remove('has-ph-1', 'has-ph-2'); };
        ph.addEventListener('transitionend', finish, { once: true });
        ph.classList.add('vhw-ph-done');
        setTimeout(finish, 280);
      }));
    }, 420);
  };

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
      layout: { maxColumns: 1, maxRows: 0, overflow: 'never' },
      paymentMethodOrder: ['applePay', 'link', 'googlePay'],
      shippingRates: [{ id: 'ground', displayName: 'USPS Ground Advantage', amount: 0 }],
      paymentMethods: { applePay: 'always', googlePay: 'always', link: 'auto' },
    });

    let walletQuote = null;
    let generation = 0;
    let readyDone = false;
    const readyTimer = setTimeout(() => {
      if (readyDone) return;
      readyDone = true;
      clearPlaceholder(true);
      slot.classList.remove('has-ph-1', 'has-ph-2');
      slot.hidden = true;
    }, 8000);

    wallet.on('ready', ({ availablePaymentMethods }) => {
      readyDone = true;
      clearTimeout(readyTimer);
      const any = availablePaymentMethods && Object.values(availablePaymentMethods).some(Boolean);
      if (!any) {
        clearPlaceholder(true);
        slot.classList.remove('has-ph-1', 'has-ph-2');
        slot.hidden = true;
        return;
      }
      slot.hidden = false;
      clearPlaceholder(false);
    });
    wallet.on('loaderror', () => {
      readyDone = true;
      clearTimeout(readyTimer);
      clearPlaceholder(true);
      slot.classList.remove('has-ph-1', 'has-ph-2');
      slot.hidden = true;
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

    wallet.mount(ece);
  } catch {
    // Keep "Pay by card" fully usable even if Stripe or /config fails to load
    clearPlaceholder(true);
    slot.hidden = true;
  }
}

const APPLE_PAY_SVG = '<svg width="14" height="17" viewBox="0 0 17 20" aria-hidden="true"><path fill="currentColor" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.8-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.5 4.8 1.9 5.8 1 7.4c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.8 3.4-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-2.9-4.4zM11.5 3c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3-1.5z"/></svg>';
const LINK_ARROW_SVG = '<svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9.5" fill="currentColor"/><path d="M8.3 6.2 12.6 10l-4.3 3.8" fill="none" stroke="#00d66f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function supportsApplePayHint() {
  try {
    if (typeof window.ApplePaySession !== 'undefined') {
      return typeof window.ApplePaySession.canMakePayments === 'function' ? window.ApplePaySession.canMakePayments() : true;
    }
    const ua = navigator.userAgent || '';
    if (/iP(hone|ad|od)/i.test(ua)) return true;
    if (/Macintosh/i.test(ua) && /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/i.test(ua)) return true;
  } catch { /* ignore */ }
  return false;
}

function placeholderHtml(canApplePay) {
  const nativeBtn = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('-webkit-appearance', '-apple-pay-button');
  const appleInner = nativeBtn ? '' : `<span>Buy with</span><span class="vhw-ap-mark">${APPLE_PAY_SVG}<span>Pay</span></span>`;
  const appleBtn = canApplePay
    ? `<button type="button" class="vhw-ph-btn vhw-ph-apple" tabindex="-1" aria-label="Buy with Apple Pay">${appleInner}</button>`
    : '';
  const linkBtn = `<button type="button" class="vhw-ph-btn vhw-ph-link" tabindex="-1" aria-label="Pay with Link"><span>Pay with</span>${LINK_ARROW_SVG}<span style="font-weight:700;letter-spacing:-0.02em">link</span></button>`;
  return `<div class="vhw-ph" aria-busy="true" aria-label="Loading express checkout">${appleBtn}${linkBtn}</div>`;
}

function scanAndMount() {
  const lists = document.querySelectorAll('#one-box .bx-say .bx-get');
  for (const list of lists) {
    const card = list.closest('.bx-say');
    if (!card || card.querySelector('.violet-home-wallet')) continue;
    const buy = card.querySelector('a[href="/checkout-express/live/"]') || card.querySelector('a.key');
    if (!buy) continue;

    injectStyle();
    const canApplePay = supportsApplePayHint();
    const wrapper = document.createElement('div');
    wrapper.className = 'violet-home-wallet';
    wrapper.innerHTML =
      '<div class="vhw-price">$99 <span>+ shipping</span></div>' +
      `<div class="vhw-slot ${canApplePay ? 'has-ph-2' : 'has-ph-1'}"><div class="vhw-ece"></div>${placeholderHtml(canApplePay)}</div>` +
      '<p class="vhw-error" role="alert" hidden></p>' +
      `<a class="vhw-card" href="${CARD_URL}">Pay by card</a>`;
    buy.replaceWith(wrapper);
    // Defer Stripe.js download/iframe mount until the user actually settles on the Order chapter (ch === 'order') so no scroll transition ever stalls
    let mounted = false, settleTimer = 0;
    const nearOrder = () => document.documentElement.dataset.ch === 'order' || window.scrollY > window.innerHeight * 12.4;
    const mountOnce = () => { if (mounted) return; mounted = true; clearTimeout(settleTimer); removeEventListener('scroll', onScroll); mountStripeInto(wrapper); };
    const phEl = wrapper.querySelector('.vhw-ph');
    if (phEl) phEl.addEventListener('click', mountOnce, { once: true });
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
