// Violet checkout: the wallets and the card form on one page, one Stripe Elements group behind both.
// The Worker's endpoints are used exactly as before: config, quote, intent, then /checkout-live/complete/.
let phonePrice = 9900;
const live = location.pathname === '/checkout-express/live/';
const endpoint = '/checkout-express/' + (live ? 'live/' : '');
const returnUrl = location.origin + (live ? '/checkout-live/return/' : '/checkout-test/?complete=1');
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usd = (cents) => money.format(cents / 100);
const $ = (selector) => document.querySelector(selector);
const root = document.documentElement;
const form = $('#card-form');
const payButton = $('#pay');
const payLabel = $('[data-pay-label]');
const formError = $('#form-error');
const ship = $('#ship');
const shipNote = $('[data-ship-note]');
const shippingCell = $('[data-shipping]');
const totalCell = $('[data-total]');
const FORM_KEY = 'violet-checkout-form';
const ORDER_KEY = 'violet-order';
const NOT_CHARGED = ' You haven’t been charged.';

const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
const NOT_SHIPPED = new Set(['AK', 'HI']);
form.elements.state.append(...Object.entries(STATES).map(([code, name]) => new Option(name, code)));

const store = {
  get(key) { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: the page works without it */ } },
};

async function post(action, payload = {}) {
  let response;
  try {
    response = await fetch(endpoint + action, {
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

// ---- the form's own fields -------------------------------------------------------------------------------------
const fields = ['email', 'name', 'line1', 'line2', 'city', 'state', 'zip'];
const value = (name) => form.elements[name].value.trim();
const problems = {
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : v ? 'That email doesn’t look right. Check it for typos.' : 'Enter your email, so we can send your receipt.'),
  name: (v) => (v ? '' : 'Enter the name for the shipping label.'),
  line1: (v) => (v ? '' : 'Enter your street address.'),
  line2: () => '',
  city: (v) => (v ? '' : 'Enter your city.'),
  state: (v) => (!v ? 'Choose your state.' : NOT_SHIPPED.has(v) ? `We can’t ship to ${STATES[v]} yet, only the contiguous United States.` : ''),
  zip: (v) => (/^\d{5}(-\d{4})?$/.test(v) ? '' : v ? 'A ZIP code is 5 digits.' : 'Enter your ZIP code.'),
};
function mark(name, show = true) {
  const input = form.elements[name], label = input.closest('.f'), problem = problems[name](value(name));
  let message = label.querySelector('.msg');
  if (problem && show) {
    if (!message) { message = document.createElement('p'); message.className = 'msg'; message.id = 'msg-' + name; label.append(message); }
    message.textContent = problem;
    label.classList.add('bad'); input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', message.id);
  } else if (!problem) {
    message?.remove(); label.classList.remove('bad'); input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby');
  }
  return !problem;
}
function shippingAddress() {
  return { line1: value('line1'), line2: value('line2'), city: value('city'), state: value('state'), postal_code: value('zip'), country: 'US' };
}
const addressComplete = () => ['line1', 'city', 'state', 'zip'].every((name) => !problems[name](value(name)));

// what was typed is kept for this tab, so a declined card or a trip to the bank's page and back never empties the form
const saved = store.get(FORM_KEY);
if (saved) for (const name of fields) if (typeof saved[name] === 'string' && !form.elements[name].value) form.elements[name].value = saved[name];
const keep = () => store.set(FORM_KEY, Object.fromEntries(fields.map((name) => [name, form.elements[name].value])));

// ---- shipping and the total ------------------------------------------------------------------------------------
let formQuote = null, quotedFor = '', quoting = null, quoteTimer = 0, quoteRun = 0;
let walletQuote = null, walletOpen = false;
let elements = null, cardElements = null;
let busy = false, ready = false;

function render() {
  const quote = walletOpen ? walletQuote : formQuote;
  shippingCell.textContent = quote ? usd(quote.amount) : quoting ? 'calculating…' : 'from your address';
  shippingCell.classList.toggle('wait', !quote);
  totalCell.textContent = usd(phonePrice + (quote?.amount ?? 0));
  if (!busy) payLabel.textContent = formQuote ? 'Pay ' + usd(phonePrice + formQuote.amount) : 'Pay ' + usd(phonePrice) + ' + shipping';
  elements?.update({ amount: phonePrice + (quote?.amount ?? 0) });
  cardElements?.update({ amount: phonePrice + (formQuote?.amount ?? 0) });
}
function shipState(text, bad = false, retry = false) {
  ship.classList.toggle('bad', bad);
  shipNote.textContent = text;
  if (retry) {
    const again = document.createElement('button'); again.type = 'button'; again.textContent = 'Try again';
    again.addEventListener('click', () => { quotedFor = ''; requestQuote(); });
    shipNote.append(again);
  }
}
function requestQuote() {
  clearTimeout(quoteTimer);
  if (!addressComplete()) { quoteRun += 1; formQuote = null; quotedFor = ''; quoting = null; shipState('From your address'); render(); return null; }
  const address = shippingAddress(), key = JSON.stringify(address);
  if (key === quotedFor && (formQuote || quoting)) return quoting;
  const run = ++quoteRun; quotedFor = key; formQuote = null;
  shipState('Calculating…');
  quoting = post('quote', { address }).then(({ quote }) => {
    if (run !== quoteRun) return quoting;
    formQuote = quote; quoting = null; shipState(usd(quote.amount)); render();
    return quote;
  }, (error) => {
    if (run !== quoteRun) return quoting;
    quoting = null; quotedFor = '';
    shipState(error.status === 422 ? 'USPS Ground can’t deliver to that address. Check the street, city and ZIP.' : error.message, true, error.status !== 422);
    render();
    throw Object.assign(error, { shown: true });
  });
  quoting.catch(() => {});
  render();
  return quoting;
}
const queueQuote = () => { clearTimeout(quoteTimer); quoteTimer = setTimeout(requestQuote, 500); };

form.addEventListener('input', (event) => {
  const name = event.target.name; if (!fields.includes(name)) return;
  keep(); mark(name, false);
  if (['line1', 'line2', 'city', 'state', 'zip'].includes(name)) queueQuote();
});
form.addEventListener('change', (event) => {   // (autofill and the state's menu report here)
  const name = event.target.name; if (!fields.includes(name)) return;
  keep(); mark(name, event.target.value !== '' || name === 'state');
  if (['line1', 'line2', 'city', 'state', 'zip'].includes(name)) requestQuote();
});
form.addEventListener('focusout', (event) => {
  const name = event.target.name; if (fields.includes(name) && event.target.value) mark(name);
});

// ---- paying ----------------------------------------------------------------------------------------------------
function setBusy(on, label) {
  busy = on;
  payButton.disabled = on || !ready;
  if (on) payButton.setAttribute('aria-busy', 'true'); else payButton.removeAttribute('aria-busy');
  if (on) payLabel.textContent = label; else render();
}
function showError(message, ...links) {
  formError.textContent = message;
  for (const [text, href] of links) { const a = document.createElement('a'); a.href = href; a.textContent = text; formError.append(' ', a); }
  formError.hidden = false;
  formError.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
const clearError = () => { formError.hidden = true; formError.textContent = ''; };
function explain(error) {
  if (error?.network) return error.message + NOT_CHARGED;
  if (error?.type === 'card_error') return (error.message || 'Your card was declined.') + NOT_CHARGED + ' Check the details or try another card.';
  if (error?.type === 'validation_error') return '';   // (Stripe shows these under its own fields)
  return (error?.message || 'Checkout could not continue. Please try again.') + NOT_CHARGED;
}
function remember(order) { store.set(ORDER_KEY, { ...(store.get(ORDER_KEY) || {}), ...order, live, at: Date.now() }); }

let confirmVeil = null;
function setConfirming(on, label = 'Confirming your order…') {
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
}

// A paid customer's confirmation must work even if the immediate order write fails.
async function finish(paymentIntent, clientSecret) {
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
  location.assign(paymentIntent.status === 'succeeded' ? '/checkout-live/complete/' : returnUrl);
}

async function start() {
  const { publishableKey, deviceAmount } = await post('config');
  if (Number.isSafeInteger(deviceAmount) && deviceAmount > 0) phonePrice = deviceAmount;
  for (const el of document.querySelectorAll('[data-item-price]')) el.textContent = usd(phonePrice);
  render();
  const stripe = Stripe(publishableKey);
  const mono = '"Geist Mono Variable", "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace';
  const group = (types) => stripe.elements({
    mode: 'payment', amount: phonePrice, currency: 'usd', ...types,
    fonts: [{ family: 'Geist Mono Variable', src: `url(${location.origin}/checkout-express/fonts/geist-mono.woff2)`, weight: '100 900' }],
    appearance: {
      theme: 'flat',
      variables: {
        fontFamily: mono, fontSizeBase: '16px', fontSizeSm: '13px', fontWeightNormal: '400', fontLineHeight: '22px',
        colorPrimary: '#0f0f0f', colorText: '#0f0f0f', colorTextSecondary: 'rgba(15, 15, 15, 0.62)', colorTextPlaceholder: 'rgba(15, 15, 15, 0.45)',
        colorBackground: '#e6e5e2', colorDanger: '#0f0f0f', colorIcon: '#0f0f0f',
        borderRadius: '0px', spacingUnit: '4px', gridRowSpacing: '12px', gridColumnSpacing: '12px',
      },
      rules: {
        '.Label': { fontSize: '13px', lineHeight: '17px', color: 'rgba(15, 15, 15, 0.62)', marginBottom: '4px' },
        '.Input': { backgroundColor: 'rgba(255, 255, 255, 0.3)', border: '1.5px solid transparent', boxShadow: 'none', padding: '11.5px 16px', lineHeight: '22px' },
        '.Input:focus': { backgroundColor: 'rgba(255, 255, 255, 0.5)', borderColor: '#0f0f0f', boxShadow: 'none', outline: 'none' },
        '.Input--invalid': { borderColor: '#ff6200', boxShadow: 'none', color: '#0f0f0f' },
        '.Error': { fontSize: '13px', lineHeight: '17px', color: '#0f0f0f', marginTop: '6px' },
        '.Tab, .Block, .AccordionItem': { border: '1px solid #0f0f0f', boxShadow: 'none', backgroundColor: 'rgba(255, 255, 255, 0.72)' },
        '.Tab--selected, .Tab--selected:focus': { backgroundColor: '#0f0f0f', color: '#f2f1ec', boxShadow: 'none' },
        '.TermsText': { fontSize: '13px', color: 'rgba(15, 15, 15, 0.62)' },
      },
    },
  });
  elements = group({ allowedPaymentMethodTypes: ['card', 'link'] });
  // the card form is its own group with the card alone, so Stripe offers no "save my information" block in it
  cardElements = group({ allowedPaymentMethodTypes: ['card'] });

  // -- the wallets --
  const wallet = elements.create('expressCheckout', {
    emailRequired: true, shippingAddressRequired: true, allowedShippingCountries: ['US'],
    buttonHeight: 50,
    buttonTheme: { applePay: 'black', googlePay: 'black' },
    buttonType: { applePay: 'buy', googlePay: 'buy' },
    layout: { maxColumns: 2, maxRows: 1, overflow: 'auto' },
    shippingRates: [{ id: 'ground', displayName: 'USPS Ground Advantage', amount: 0 }],
    paymentMethods: { applePay: 'always', googlePay: 'always', link: 'auto' },
  });
  let generation = 0;
  wallet.on('ready', ({ availablePaymentMethods }) => {
    const any = availablePaymentMethods && Object.values(availablePaymentMethods).some(Boolean);
    root.dataset.wallets = any ? 'ready' : 'none';
    $('#wallet-none').hidden = !!any;
  });
  wallet.on('click', (event) => { walletOpen = true; walletQuote = null; clearError(); render(); event.resolve(); });
  wallet.on('shippingaddresschange', async (event) => {
    const version = ++generation;
    walletQuote = null;
    try {
      const result = await post('quote', { address: event.address });
      if (version !== generation) return event.reject();
      walletQuote = result.quote;
      render();
      event.resolve({
        shippingRates: [{ id: 'ground', displayName: walletQuote.displayName, amount: walletQuote.amount }],
        lineItems: [{ name: 'Violet phone', amount: phonePrice }],
      });
    } catch (error) {
      if (version === generation) showError(error.status === 422 ? 'USPS Ground can’t deliver to that address. Choose another address in your wallet.' : error.message);
      event.reject();
    }
  });
  wallet.on('cancel', () => {
    generation += 1;
    walletQuote = null; walletOpen = false;
    render();
  });
  wallet.on('confirm', async (event) => {
    setConfirming(true, 'Confirming your order…');
    try {
      if (!walletQuote) throw new Error('Choose a shipping address to calculate the total first.');
      const reviewed = walletQuote;
      const { error: submitError } = await elements.submit();
      if (submitError) throw submitError;
      const { error, confirmationToken } = await stripe.createConfirmationToken({
        elements, params: { return_url: returnUrl },
      });
      if (error) throw error;
      const address = event.shippingAddress?.address, name = event.shippingAddress?.name, email = event.billingDetails?.email;
      const { clientSecret } = await post('intent', {
        address, name, email, quotedAmount: reviewed.amount, confirmationToken: confirmationToken.id,
      });
      remember({ secret: clientSecret, pk: publishableKey, status: 'pending', deviceAmount: phonePrice, amount: phonePrice + reviewed.amount, shipping: reviewed.amount, shippingName: reviewed.displayName, name, address, email });
      const { error: confirmationError, paymentIntent } = await stripe.confirmPayment({
        clientSecret, confirmParams: { confirmation_token: confirmationToken.id, return_url: returnUrl },
        ...(live ? { redirect: 'if_required' } : {}),
      });
      if (confirmationError) throw confirmationError;
      if (live && paymentIntent) await finish(paymentIntent, clientSecret);
    } catch (error) {
      setConfirming(false);
      const message = explain(error) || error.message;
      walletOpen = false; walletQuote = null; render();
      showError(message);
      event.paymentFailed({ reason: 'fail', message });
    }
  });
  wallet.mount('#wallets');

  // -- the card --
  const payment = cardElements.create('payment', {
    layout: { type: 'tabs', defaultCollapsed: false },
    wallets: { applePay: 'never', googlePay: 'never', link: 'never' },
  });
  payment.on('ready', () => { root.dataset.payment = 'ready'; });
  payment.on('change', clearError);
  payment.mount('#payment');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    clearError();
    const wrong = fields.filter((name) => !mark(name));
    if (wrong.length) { form.elements[wrong[0]].focus(); return; }
    setBusy(true, 'Checking shipping…');
    try {
      const quote = formQuote || await requestQuote();
      walletOpen = false; render();
      setBusy(true, 'Processing…');
      const { error: submitError } = await cardElements.submit();
      if (submitError) throw submitError;
      const name = value('name'), email = value('email'), address = shippingAddress();
      if (!address.line2) delete address.line2;
      const { error, confirmationToken } = await stripe.createConfirmationToken({
        elements: cardElements,
        params: { return_url: returnUrl, shipping: { name, address }, payment_method_data: { billing_details: { name, email } } },
      });
      if (error) throw error;
      let clientSecret;
      try {
        ({ clientSecret } = await post('intent', { address, name, email, quotedAmount: quote.amount, confirmationToken: confirmationToken.id }));
      } catch (failure) {
        if (failure.status !== 409) throw failure;
        // the carrier's price moved between the quote and the payment: show the new total and let the buyer decide
        quotedFor = ''; formQuote = null;
        const fresh = await requestQuote();
        throw new Error(`Shipping for this address is now ${usd(fresh.amount)}, so the total is ${usd(phonePrice + fresh.amount)}. Press pay again to accept it.`);
      }
      remember({ secret: clientSecret, pk: publishableKey, status: 'pending', deviceAmount: phonePrice, amount: phonePrice + quote.amount, shipping: quote.amount, shippingName: quote.displayName, name, address, email });
      const { error: confirmationError, paymentIntent } = await stripe.confirmPayment({
        clientSecret, confirmParams: { confirmation_token: confirmationToken.id, return_url: returnUrl },
        ...(live ? { redirect: 'if_required' } : {}),
      });
      if (confirmationError) throw confirmationError;
      if (live && paymentIntent) { await finish(paymentIntent, clientSecret); return; }   // (the key stays busy while the next page loads)
    } catch (error) {
      if (!error?.shown) { const message = explain(error); if (message) showError(message); }
      else ship.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    setBusy(false);
  });

  ready = true;
  setBusy(false);
  if (addressComplete()) requestQuote();
}

// coming back with the browser's back key must not leave the key spinning
addEventListener('pageshow', (event) => { if (event.persisted) setBusy(false); });

render();
start().catch((error) => {
  root.dataset.wallets = 'none'; root.dataset.payment = 'ready';
  $('#wallet-none').hidden = false;
  $('#wallet-none').textContent = 'Checkout didn’t load.';
  showError(error?.message || 'Checkout didn’t load.', ['Reload the page', location.href], ['Use the simple checkout', '/checkout/']);
});
