export const clamp=x=>Math.max(0,Math.min(1,x))
export function ease(x){x=clamp(x);return x*x*(3-2*x)}
