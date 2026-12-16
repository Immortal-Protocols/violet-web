// The game draws integer-pixel sprites. On the handset these calls target the software framebuffer.
globalThis.window = globalThis;
const colors = new Map();
function ink(css) {
  if (colors.has(css)) return colors.get(css);
  let n;
  if (css.startsWith('#')) {
    let hex = css.slice(1);
    if (hex.length === 3) hex = hex.split('').map(v => v+v).join('');
    n = hex.length === 8 ? parseInt(hex.slice(6)+hex.slice(0,6),16) : 0xff000000+parseInt(hex,16);
  } else {
    const p = css.match(/[\d.]+/g).map(Number);
    n = ((Math.round((p[3] ?? 1)*255)<<24) | (p[0]<<16) | (p[1]<<8) | p[2]) >>> 0;
  }
  colors.set(css,n);
  return n;
}
class PixelContext {
  constructor(canvas) {
    this.canvas=canvas; this.id=canvas.id; this.fillStyle='#000000';
    this.sx=this.sy=this.globalAlpha=1; this.x=this.y=0; this.stack=[];
  }
  set fillStyle(v) {this.css=v; this.color=ink(v);}
  get fillStyle(){return this.css;}
  save(){this.stack.push([this.x,this.y,this.sx,this.sy,this.color,this.css,this.globalAlpha]);}
  restore(){[this.x,this.y,this.sx,this.sy,this.color,this.css,this.globalAlpha]=this.stack.pop();}
  translate(x,y){this.x+=x*this.sx;this.y+=y*this.sy;}
  scale(x,y){this.sx*=x;this.sy*=y;}
  fillRect(x,y,w,h){
    const l=Math.round(this.x+x*this.sx), t=Math.round(this.y+y*this.sy);
    const r=Math.round(this.x+(x+w)*this.sx), b=Math.round(this.y+(y+h)*this.sy);
    nativeRect(this.id,Math.min(l,r),Math.min(t,b),Math.abs(r-l),Math.abs(b-t),this.color,this.globalAlpha*255);
  }
  drawImage(image,...args){
    let sx=0,sy=0,sw=image.width,sh=image.height,dx,dy,dw=sw,dh=sh;
    if(args.length===2) [dx,dy]=args;
    else if(args.length===4) [dx,dy,dw,dh]=args;
    else [sx,sy,sw,sh,dx,dy,dw,dh]=args;
    const x=Math.round(this.x+dx*this.sx), y=Math.round(this.y+dy*this.sy);
    nativeBlit(this.id,image.id,sx,sy,sw,sh,x,y,Math.round(this.x+(dx+dw)*this.sx)-x,Math.round(this.y+(dy+dh)*this.sy)-y,Math.round(255*this.globalAlpha));
  }
}
class PixelCanvas {
  constructor(){this.width=300;this.height=150;this.id=-1;}
  getContext(){if(!this.ctx){this.id=nativeSurface(this.width,this.height);this.ctx=new PixelContext(this);}return this.ctx;}
}
globalThis.document={createElement(){return new PixelCanvas();}};
