// After the payment: the order as this tab remembers it (the checkout page keeps it in sessionStorage; nothing here
// asks the server for anything it did not already give this browser).
const ORDER_KEY = 'violet-order';
const $ = (selector) => document.querySelector(selector);
const usd = (cents) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
const read = () => { try { return JSON.parse(sessionStorage.getItem(ORDER_KEY)); } catch { return null; } };
const write = (order) => { try { sessionStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch { /* the page works without it */ } };
const order = read();

function complete() {
  if (!order || order.status !== 'succeeded' || !Number.isSafeInteger(order.amount)) return;
  if (order.id && order.secret) {
    fetch('/checkout-live/complete/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payment_intent: order.id, payment_intent_client_secret: order.secret }),
    }).catch(() => {});
  }
  try { sessionStorage.removeItem('violet-checkout-form'); } catch { /* nothing kept */ }
  $('#badge span').textContent = 'Order confirmed';
  $('#title').textContent = 'It’s yours.';
  $('#lead').textContent = order.email ? `Your Violet phone is paid for. A receipt is on its way to ${order.email}.` : 'Your Violet phone is paid for. Your receipt is on its way by email.';
  $('#receipt-note').textContent = 'Your receipt comes from Stripe; keep it for returns within 30 days.';
  $('#ref').textContent = String(order.id || '').replace(/^pi_/, '') || 'In your receipt';
  $('#ship-name').textContent = order.shippingName || 'USPS Ground Advantage';
  const itemPrice = Number.isSafeInteger(order.deviceAmount) && order.deviceAmount > 0 ? order.deviceAmount : 9900;
  const itemPriceEl = $('#item-price'); if (itemPriceEl) itemPriceEl.textContent = usd(itemPrice);
  const hasTax = Number.isSafeInteger(order.tax);
  $('#ship-paid').textContent = usd(order.shipping ?? order.amount - itemPrice - (hasTax ? order.tax : 0));
  if (hasTax && $('#tax-row')) {
    $('#tax-paid').textContent = usd(order.tax);
    $('#tax-row').hidden = false;
  }
  $('#paid').textContent = usd(order.amount);
  const to = $('#ship-to'), address = order.address;
  if (['AK', 'HI', 'PR', 'PUERTO RICO'].includes(String(address?.state).toUpperCase()) || address?.country === 'PR') {
    $('#receipt .eta').textContent = 'USPS Ground Advantage takes 10 days or longer.';
  }
  if (address?.line1) {
    const label = document.createElement('b'); label.textContent = 'Ships to'; to.append(label);
    for (const line of [order.name, address.line1, address.line2, [address.city, address.state].filter(Boolean).join(', ') + ' ' + (address.postal_code || '')]) {
      if (line && line.trim()) to.append(line.trim(), document.createElement('br'));
    }
  } else to.remove();
  $('#receipt').hidden = false;
}

function show(state) {
  for (const section of document.querySelectorAll('[id^="state-"]')) section.hidden = section.id !== 'state-' + state;
}
const script = (src) => new Promise((done, fail) => { const tag = document.createElement('script'); tag.src = src; tag.onload = done; tag.onerror = fail; document.head.append(tag); });

async function comeBack() {
  const checkout = order?.live === false ? '/checkout-express/' : '/checkout-express/live/';
  for (const link of document.querySelectorAll('a[href="/checkout-express/live/"]')) link.href = checkout;
  if (!order?.secret || !/^pk_(live|test)_/.test(order.pk || '')) return show('unknown');
  if (order.status === 'succeeded') return location.replace('/checkout-live/complete/');
  try {
    await script('https://js.stripe.com/endive/stripe.js');
    const stripe = Stripe(order.pk);
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const { paymentIntent, error } = await stripe.retrievePaymentIntent(order.secret);
      if (error || !paymentIntent) break;
      if (paymentIntent.status === 'succeeded') {
        write({ ...order, id: paymentIntent.id, status: 'succeeded' });
        await fetch('/checkout-live/complete/', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ payment_intent: paymentIntent.id, payment_intent_client_secret: order.secret }),
          signal: AbortSignal.timeout(6500),
        }).catch(() => {});
        return location.replace('/checkout-live/complete/');
      }
      if (['requires_payment_method', 'requires_action', 'requires_confirmation', 'canceled'].includes(paymentIntent.status)) {
        const why = paymentIntent.last_payment_error?.message;
        if (why) $('#failed-why').textContent = why + ' You haven’t been charged. Your details are saved in this tab, so you can try again with the same or another card.';
        return show('failed');
      }
      show('processing');
      await new Promise((wait) => setTimeout(wait, 5000));
    }
    if ($('#state-processing').hidden) show('unknown');
  } catch {
    show('unknown');
  }
}

if (document.body.dataset.page === 'complete') complete();
else comeBack();
