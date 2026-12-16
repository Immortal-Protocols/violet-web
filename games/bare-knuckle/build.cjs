const {buildSync}=require('esbuild'),fs=require('fs')
const dest=process.argv[2]||'dist'
fs.mkdirSync(dest,{recursive:true})
for(const [name,entry,help] of [
 ['Bare Knuckle','fight','A and D to move. W jumps. J strikes. Add a direction to change the attack. S blocks. Time it to counter. P opens the combo book.']
]){
 const source=buildSync({bundle:true,entryPoints:[entry+'.js'],target:'es2020',minify:true,write:false}).outputFiles[0].text
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>High Moon · ${name}</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><meta name="theme-color" content="#09090b"><style>*{margin:0;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}html,body{background:#070709;overflow:hidden;touch-action:none;overscroll-behavior:none;width:100%;height:100%}canvas{display:block;position:absolute;top:50%;left:50%;outline:none;touch-action:none}</style></head><body><canvas tabindex="0" aria-label="High Moon · ${name}. ${help}"></canvas><script>${source.replaceAll('</script','<\\/script')}</script></body></html>`
 fs.writeFileSync(dest+'/'+name+'.html',html)
 console.log(name,html.length)
}
