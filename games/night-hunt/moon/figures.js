import bytes from './actors-data.js'

// Compile only when High Moon opens. No downloads or separate .wasm URL in the phone.
let module, pending
export function prepare(){
  return pending??=WebAssembly.compile(Uint8Array.from(atob(bytes),s=>s.charCodeAt(0))).then(m=>{module=m})
}
export function actors(seed){
  const api=new WebAssembly.Instance(module).exports
  api.begin(seed)
  // A Wasm allocation may grow memory. Read the buffer after each native call.
  const read=(offset,n)=>new Float32Array(api.memory.buffer,offset,n)
  return {api,
    move:(...args)=>read(api.chase(...args),6),
    fire:gap=>read(api.fire(gap),2)
  }
}
export function painter(){
  // Only a single transient paint surface per size. Draw in field depth order,
  // so the original figures can disappear behind the stalks and telegraph poles.
  function layer(w,h,base){
    const surface=document.createElement('canvas')
    surface.width=w;surface.height=h
    const ctx=surface.getContext('2d')
    let pixels
    return (c,api,id,x,y,age,scale)=>{
      const ptr=api.frame(id,age)
      const buf=api.memory.buffer
      if(!pixels||pixels.data.buffer!==buf||pixels.data.byteOffset!==ptr)
        pixels=new ImageData(new Uint8ClampedArray(buf,ptr,w*h*4),w,h)
      ctx.putImageData(pixels,0,0)
      c.drawImage(surface,x-w*scale/4,y-base*scale/2,w*scale/2,h*scale/2)
    }
  }
  const person=layer(272,288,171),hero=layer(432,404,261)
  let hunter
  return (c,api,id,x,y,age=0,scale=1)=>(id===-2?(hunter??=layer(664,664,395)):id<0?hero:person)(c,api,id,x,y,age,scale)
}
