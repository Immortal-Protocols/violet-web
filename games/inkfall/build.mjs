import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
const here=dirname(fileURLToPath(import.meta.url))
const output=process.argv[2]?resolve(process.argv[2]):resolve(here,'build')
const read=f=>readFileSync(resolve(here,f),'utf8')
const js=['audio','ink','poses','hero','shadows','art','game','screen','input','browser'].map(n=>read(n+'.js')).join('\n;\n')
new Function("'use strict';\n"+js)
const html=read('index.html').replace('/* GAME */',()=>js)
mkdirSync(output,{recursive:true})
writeFileSync(resolve(output,'Inkfall.html'),html)
console.log('Built Inkfall.html',html.length)
