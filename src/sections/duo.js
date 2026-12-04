// Two things the phone borrows, in one section: its signal (online through the phone you already have) and its
// compute (other people's idle Macs). Each is the section it was, set at half the width: its headline a size smaller,
// its picture a card. The two halves carry the ids of the two sections, so their own styles and scripts hold as they are.
import './duo.css';
import tether from './tether.js';
import compute from './compute.js';

export default {
  id: 'duo',
  mount(el, ctx) {
    el.innerHTML = '<div class="duo-grid"><div class="duo-half" id="tether" data-v="a"></div><div class="duo-half" id="compute" data-v="a"></div></div>';
    const sub = (v) => ({ ...ctx, onLayout: (fn) => fn(v), layout: () => v, setLayout() {} });
    tether.mount(el.querySelector('#tether'), sub('a')); compute.mount(el.querySelector('#compute'), sub('a'));
    // each half stands in its one arrangement here: the keys that would change it are left out
    el.querySelectorAll('[data-layouts]').forEach((n) => n.remove());
  },
};
