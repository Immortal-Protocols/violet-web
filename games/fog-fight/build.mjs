import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const get=name=>readFileSync(name,'utf8');
const source=get('01_a_finger_through_fogged_glass.glsl');
const hash=createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0').update(source).digest('hex');
if(hash!=='37dbd61eb6b3e20c90c1c5227bdf5d5632913a5f')throw Error('Reference study changed');
const output=process.argv[2]||'./build';
mkdirSync(output,{recursive:true});
// Keep the reference functions for noise, film response, lamps and the quay.
// Do not compile bead(), drop runoff or the repeating demo finger.
const part=(first,last)=>source.slice(source.indexOf(first),source.indexOf(last));
const common=part('const float tau','vec2 arc')+part('// Circle of confusion','// Closest wet cap');
const surface=get('mist.glsl').replace('@STUDY@',common)
 .replace('@TEXTURE@',part('float m=noise2(p*6.', 'float w=.118'))
 .replace('@RIDGES@',part('float ridges=noise2','// Latent ridge'));
const quay=get('quay.glsl').replace('@STUDY@',common).replace('@TEXTURE@',part('float m=noise2(p*6.', 'float w=.118'));
const parts={QUAY:quay,SURFACE:surface,MASK:get('trace.glsl').replace('@SHAPE@',get('fight.glsl')),ENGINE:get('gpu.js'),MAIN:get('input.js'),LOGIC:get('fight.js'),NOTICE:get('credit.txt')};
writeFileSync(output+'/Fog Fight.html',get('app.html').replace(/@([A-Z]+)@/g,(_,k)=>parts[k]));
