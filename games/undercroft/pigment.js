// Generate bind-space diffuse colours and a relief grid at load time.
export const complexion = new Uint8Array(155 * 211 * 3)
for (let y=0; y<211; ++y) {
  for (let x=0; x<155; ++x) {
    const cheek = Math.exp(-(((Math.abs(x-77)-45)/23)**2 + ((y-121)/19)**2))
    const warmth = 1 - 0.14*((x-77)/77)**2
    const grain = 2*Math.sin(174*x+130*y)
    complexion.set([224*warmth+grain, (171-29*cheek)*warmth+grain, (144-13*cheek)*warmth+grain], 3*(x+y*155))
  }
}

function reliefGrid() {
  if (typeof document === 'undefined') return []
  const canvas=document.createElement('canvas')
  canvas.width=320
  canvas.height=220
  const c=canvas.getContext('2d')
  c.font='bold italic 105px Georgia, serif'
  c.textAlign='center'
  c.fillText('Violet',160,144,306)
  const mask=c.getImageData(0,0,320,220).data, grid=[]
  for(let i=0;i<320*220;i++){
    const a=mask[4*i+3], x=i%320, y=Math.floor(i/320)
    if(a>40) grid.push(x&255, (x>>8)|((y&127)<<1), (y>>7)|((a>>4)<<1), Math.floor(a*.74))
  }
  return new Uint8Array(grid)
}
export const imprint=reliefGrid()
