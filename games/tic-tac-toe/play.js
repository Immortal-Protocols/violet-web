import {tap} from '../taps.js'
// Coordinates are relative to the 300-unit page, including the win stroke.
const triples=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
export const win=cells=>triples.find(([a,b,c])=>cells[a]&&cells[a]===cells[b]&&cells[a]===cells[c])
export function reply(cells){
 const empty=cells.flatMap((v,i)=>v?[]:[i])
 for(const mark of ['O','X'])for(const i of empty){
  const next=cells.slice();next[i]=mark
  if(win(next))return i
 }
 const corners=empty.filter(i=>!(i%2)&&i!==4)
 if(!cells[4]&&Math.random()<.76)return 4
 const pool=corners.length?corners:empty
 return pool[Math.floor(Math.random()*pool.length)]
}
function pen(paths,cls=''){
 return '<svg class="vg-pen '+cls+'" viewBox="0 0 100 100" aria-hidden="true">'+paths.map((d,i)=>
  '<g style="--delay:'+i*108+'ms"><path pathLength="1" d="'+d+'"/></g>').join('')+'</svg>'
}
const board=pen(['M34 4 C33 19 33.7 26 33 46 Q32 83 33 97','M67 3 C66 12 66.6 54 66.9 72 L67 96','M3 34 Q25 32 50 33 T96 33','M4 68 C21 66 45 66 62 66 L97 65'],'vg-rules')
const letters={
 X:pen(['M21 21 Q36 31 80 81','M78 18 Q45 53 19 78']),
 O:pen(['M57 18 C21 9 5 69 37 81 C76 97 101 28 53 20 Q48 19 42 21'])
}
// Drive the 3D lead and the visible stroke from the same arc length.
function boardPen(host){
 const send=data=>parent.postMessage({type:'violet:game',...data},'*')
 let cancel,resolveReady
 const ready=e=>{if(e.source===parent&&e.data?.pencilReady)resolveReady?.()}
 async function write(svg){
  const rows=[...svg.querySelectorAll('path')]
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  for(const path of rows){
   path.style.strokeDasharray='1'
   path.style.strokeDashoffset='1'
   path.style.visibility='hidden'
  }
  let stopped=false,frame=0,finish
  const whenReady=new Promise(r=>{resolveReady=r})
  const timeout=setTimeout(()=>resolveReady?.(),2600)
  window.addEventListener('message',ready)
  cancel=()=>{stopped=true;resolveReady?.();cancelAnimationFrame(frame);finish?.();send({done:true})}
  send({check:true})
  if(parent!==window)await whenReady
  window.removeEventListener('message',ready)
  clearTimeout(timeout);resolveReady=null
  if(stopped)return
  const box=host.closest('.os-screen')?.getBoundingClientRect()||{left:0,top:0,width:360,height:800}
  const curves=rows.map(p=>{
   const matrix=p.getScreenCTM(),len=p.getTotalLength()
   return f=>{
    const a=p.getPointAtLength(f*len).matrixTransform(matrix)
    return [(a.x-box.left)*360/box.width,(a.y-box.top)*800/box.height]
   }
  })
  function run(ms,step){
   return new Promise(r=>{
    finish=r
    let last=0,time=0
    function tick(now){
     if(!host.isConnected||host.hidden){cancel();return}
     if(last)time+=Math.min(55,now-last)
     last=now
     const f=Math.min(1,time/ms)
     step(f*f*(3-2*f))
     if(time>=ms)r()
     else frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
   })
  }
  for(let i=0;i<rows.length&&!stopped;i++){
   const dest=curves[i](0),from=i&&curves[i-1](1)
   await run(i?137:246,u=>send({
    travel:i?1:u,lift:.34*Math.sin(u*Math.PI),
    point:i?dest.map((v,k)=>from[k]+(v-from[k])*u):dest
   }))
   if(stopped)break
   await run(rows.length===2?206:svg.classList.contains('vg-win')?493:472,u=>{
    const path=rows[i]
    path.style.visibility='visible';path.style.strokeDashoffset=1-u
    send({point:curves[i](u),travel:1,lift:0})
   })
  }
  if(!stopped){cancel=null;send({done:true})}
 }
 return {write,stop:()=>cancel?.()}
}
export function ticTacToe(host){
 host.innerHTML=`<section class="vg"><h2>Tic-tac-toe</h2>
  <div class="vg-score"><div>${letters.X}<output>0</output></div><div>${letters.O}<output>0</output></div></div>
  <div class="vg-board">${board}${Array.from({length:9},(_,i)=>'<button data-cell="'+i+'"></button>').join('')}</div>
  <p role="status"></p>
  <div class="vg-pick"><button>Play Violet</button><button>Two players</button></div>
  <button class="vg-new">New round</button></section>`
 const q=s=>host.querySelector(s),pencil=boardPen(host)
 const squares=[...host.querySelectorAll('[data-cell]')],modes=[...host.querySelectorAll('.vg-pick button')]
 const score=[...host.querySelectorAll('output')]
 let cells,turn,solo=true,done,busy,thinking,round=0
 function prompt(){
  q('[role=status]').textContent=solo?(turn==='X'?'Your turn':'Violet’s turn'):turn+' to play'
  for(const [i,button] of squares.entries()){
   button.disabled=done||busy||!!cells[i]||solo&&turn==='O'
   button.setAttribute('aria-label','Row '+(1+Math.floor(i/3))+', column '+(1+i%3)+', '+(cells[i]||'empty'))
  }
 }
 async function mark(i){
  if(busy||done||cells[i]||i==null)return
  const session=round
  tap(turn==='X'?390:295,turn==='X'?185:425,.096)
  if(turn==='X')tap(515,243,.09,.05,.077)
  busy=true;cells[i]=turn;prompt()
  q('[role=status]').textContent='Drawing '+turn+'…'
  squares[i].style.setProperty('--tilt',((i*7+round*17)%15-7)+'deg')
  squares[i].dataset.ink=turn
  squares[i].innerHTML=letters[turn].replace(/ d="([^"]+)"/g,(_,s)=>' d="'+s.replace(/\d+/g,(n,j)=>(Number(n)+Math.sin(i*6.97+round*3.2+j)*3.7).toFixed(1))+'"')
  await pencil.write(squares[i].firstChild)
  if(session!==round)return
  const won=win(cells)
  busy=false;done=!!won||cells.every(Boolean)
  if(!done)turn=turn==='X'?'O':'X'
  prompt()
  if(won){
   tap(493,495,.155);tap(740,742,.233,.05,.091)
   const out=score[turn==='X'?0:1]
   out.value=String(Number(out.value)+1)
   q('[role=status]').textContent=solo?(turn==='X'?'You win!':'Violet wins!'):turn+' wins!'
   const [a,,b]=won,at=i=>[i%3*100+50,Math.floor(i/3)*100+50]
   const [x,y]=at(a),[u,v]=at(b),dx=(u-x)*.16,dy=(v-y)*.16
   q('.vg-board').insertAdjacentHTML('beforeend','<svg class="vg-win" viewBox="0 0 300 300" aria-hidden="true"><path pathLength="1" d="M'+(x-dx)+' '+(y-dy)+' Q'+((x+u)/2-3)+' '+((y+v)/2+4)+' '+(u+dx)+' '+(v+dy)+'"/></svg>')
   await pencil.write(q('.vg-win'))
  }else if(done)q('[role=status]').textContent='A draw.'
  else if(solo&&turn==='O')thinking=setTimeout(()=>mark(reply(cells)),360)
 }
 function reset(){
  clearTimeout(thinking);pencil.stop()
  cells=Array(9).fill('');done=busy=false;turn='X';round++
  q('.vg-win')?.remove()
  squares.forEach(b=>b.replaceChildren())
  modes.forEach((b,i)=>b.setAttribute('aria-pressed',solo===(i===0)))
  prompt()
 }
 squares.forEach((b,i)=>b.onclick=()=>mark(i))
 modes.forEach((b,i)=>b.onclick=()=>{
  if(solo===(i===0))return
  solo=i===0;score.forEach(s=>s.value='0');reset()
 })
 q('.vg-new').onclick=reset
 function equip(){parent.postMessage({type:'violet:nib',mode:'game'},'*')}
 reset();equip()
 return {onOpen:equip,onClose(){if(busy||!done&&turn==='O')reset();else pencil.stop()}}
}
