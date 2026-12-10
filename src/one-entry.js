// Yield one animation frame so the matched Studio shell paints immediately (~215ms FCP) before Three.js + one.js initialize.
performance.mark('violet:static-hero');
const boot = () => { void import('./one.js'); };
if (typeof requestAnimationFrame === 'function') requestAnimationFrame(boot);
else setTimeout(boot, 0);
