import {tap} from '../taps.js'
import {ink} from './ink.js'

export function pairs(host){
 host.innerHTML='<section class="p8"><h2>Pairs</h2><output></output><main></main><button>New deal</button></section>'
 const grid=host.querySelector('main'),status=host.querySelector('output')
 const symbols=['palette','chess','hop','mail','piano','sketch']
 let timeout
 function deal(){
  clearTimeout(timeout)
  const deck=symbols.concat(symbols)
  for(let n=deck.length-1;n;n--){
   const i=Math.floor(Math.random()*(n+1))
   ;[deck[n],deck[i]]=[deck[i],deck[n]]
  }
  grid.innerHTML=deck.map((symbol,i)=>'<button aria-label="Card '+(i+1)+'"><i></i><span>'+ink(symbol,45)+'</span></button>').join('')
  let first,matched=0,turns=0,busy=false
  function paint(){status.textContent=matched===6?'All six pairs in '+turns+' turns':matched+' / 6 pairs · '+turns+(turns===1?' turn':' turns')}
  paint()
  ;[...grid.children].forEach((b,i)=>b.onclick=()=>{
   if(busy||b.dataset.up)return
   tap(first==null?440:550,210,.083)
   b.dataset.up='1';b.ariaLabel=deck[i]
   if(first==null){first=i;return}
   const n=first,a=grid.children[n]
   first=null;turns++
   if(deck[n]===deck[i]){
    a.dataset.found=b.dataset.found='1';matched++
    tap(660,660,.18,.062,.055);tap(990,990,.25,.048,.133)
   }else{
    busy=true
    timeout=setTimeout(()=>{
     delete b.dataset.up;delete a.dataset.up
     a.ariaLabel='Card '+(n+1);b.ariaLabel='Card '+(i+1)
     busy=false
    },780)
   }
   paint()
  })
 }
 host.querySelector('section>button').onclick=deal
 deal()
}
