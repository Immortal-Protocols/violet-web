import {nightPiece,nightBoard,dusk,nightMove,ending,nightSound} from './midnight.js'
import {printBoard,figure as dayPiece} from './chess-ink.js'
import {ease,clamp} from './score.js'

const levels=['Beginner','Club','Expert','Master']
const robotLevel=levels.indexOf('Expert'),violetLevel=levels.indexOf('Master')
const names={p:'pawn',q:'queen',k:'king',b:'bishop',n:'knight',r:'rook'}
const square=i=>'abcdefgh'[i%8]+(8-(i>>3))
const dark=i=>!!((i%8+(i>>3))%2)
const timeControl=3*60*1000
const clock=ms=>{
 const seconds=Math.ceil(ms/1000)
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const key=p=>p.b+':'+p.turn+':'+p.castle+':'+p.ep

// Successive depths give us a legal best-so-far move even on a slow
// phone. Termination stops the entire search on a reset or app exit.
function search(rules,position,level,finish,history){
 const legal=rules.moves(position)
 const random=()=>legal[Math.floor(Math.random()*legal.length)]
 let worker,best,stopped=false,depth=0
 const budget=[300,520,925,1800][level]
 const stop=()=>{stopped=true;clearTimeout(deadline);worker?.terminate()}
 const done=()=>{
  if(stopped)return
  stop()
  const move=best||rules.choose(position,level<2?1:2)||random()
  finish(move.queen?{...move,piece:'q'}:move,depth)
 }
 const deadline=setTimeout(done,budget)
 if(level===0&&Math.random()<.68){best=random();queueMicrotask(done);return stop}
 try{
  const url=new URL('./chess-worker.js',import.meta.url)
  worker=new Worker(url,{type:"module"})
  worker.onmessage=({data})=>{
   if(data.move){best=data.move;depth=data.depth}
   if(depth>=level+1)done()
  }
  worker.onerror=e=>{e.preventDefault();done()}
  worker.postMessage({position,max:level+1,history})
 }catch{queueMicrotask(done)}
 return stop
}

export function mountChess(host,os,rules,position,canMove){
 const night=host.dataset.app==='midnight',figure=night?nightPiece:dayPiece
 const sound=nightSound()
 host.addEventListener('pointerdown',()=>{if(!muted)sound.unlock()},true)
 host.innerHTML=`<fp-screen no-scroll>
 <fp-display flush anchor="fill">
  <div class="ch-scene">
   <header class="st-head"><div class="st-head-name">${night?'Midnight Chess':'Chess'}</div>${night?'<button class="night-mute" aria-label="Sound" aria-pressed="true">Sound</button>':''}</header>
   <div class="ch-table" data-table>
    <div class="ch-side" data-side="-1"></div>
    <div class="ch-wrap">
     <canvas aria-hidden="true"></canvas>
     <div class="ch-board" data-board role="group" aria-label="Chess board"></div>
    </div>
    <div class="ch-side" data-side="1"></div>
   </div>
  </div>
 </fp-display>
 <div class="ch-controls" slot="deck">
   <fp-segmented full data-level options="Beginner,Club,Expert,Master" label="Difficulty" value="Club"></fp-segmented>
   <fp-button data-new shape="block" size="lg" variant="strong">New game</fp-button>
 </div>
 <fp-sheet modal label="Promote pawn" data-sheet><div class="ch-pick"></div></fp-sheet>
 </fp-screen>`
 const $=sel=>host.querySelector(sel)
 const board=$('[data-board]'),sides=[null,$('[data-side="1"]'),$('[data-side="-1"]')]
 const side=color=>sides[color===1?1:2]
 const sheet=$('[data-sheet]'),picker=$('.ch-pick')
 const say=data=>parent.postMessage({type:'violet:chess',...data},'*')
 const cell=i=>board.children[i]
 if(night){
  dusk($('.ch-scene'))
  const levelBar=$('[data-level]'),next=$('[data-new]')
  const bar=document.createElement('div')
  bar.className='night-level';bar.dataset.level=''
  bar.setAttribute('aria-label','Difficulty')
  levels.forEach((name,i)=>{
   const b=document.createElement('button');b.textContent=name
   b.setAttribute('aria-pressed',i===1)
   b.onclick=()=>{
    for(const child of bar.children)child.setAttribute('aria-pressed',child===b)
    bar.dispatchEvent(new CustomEvent('change',{detail:{index:i}}))
   }
   bar.append(b)
  })
  levelBar.replaceWith(bar)
  const replay=document.createElement('button')
  replay.dataset.new='';replay.className='night-new';replay.textContent='New game'
  next.replaceWith(replay)
 }
 let muted=false
 if(night)$('.night-mute').onclick=e=>{
  muted=!muted;e.target.setAttribute('aria-pressed',!muted);e.target.textContent=muted?'Muted':'Sound'
  if(muted)sound.stop();else{sound.unlock();sound.play('step')}
 }
 if(night)window.violetSound?.bind(()=>!muted,()=>$('.night-mute').onclick({target:$('.night-mute')}))
 const drawBoard=night?nightBoard:printBoard
 drawBoard($('.ch-wrap canvas'))
 let level=1,open=false,game,legal,selected=-1,last,clocks,running=false,result='',auto=false
 let drag,ignoreClick=false,promotion,ply=0,visits,seconds,startAt,cancelSearch,delay,animation,moving=false,serial=0
 let settleDemo
 // Short replies and longer looks at complex positions, in both colours.
 const pause=()=>Math.round(350+Math.random()**1.6*1210+(rules.check(game)?405:0))
 const finishDemo=ok=>{const resolve=settleDemo;settleDemo=null;resolve?.(ok)}
 const demo=()=>board.hasAttribute('data-demo')
 function setMatch(active){
  board.toggleAttribute('data-demo',active)
  board.dataset.difficulty=levels[active?violetLevel:level]
  if(!night)$('[data-level]').setAttribute('value',board.dataset.difficulty)
 }
 const turnEnd=()=>Boolean(result)
 const fresh=()=>({b:rules.board,turn:1,castle:'KQkq',ep:-1})
 for(let i=0;i<64;i++){
  const button=document.createElement('button')
  button.type='button';button.className='ch-sq';button.dataset.i=i
  button.toggleAttribute('data-dark',dark(i))
  board.append(button)
 }
 const showTime=()=>{
  const now=performance.now()
  // Settle the old side before a move, even between display ticks.
  const elapsed=now-startAt
  startAt=now
  if(!running||result)return
  const turn=game.turn
  clocks[turn]=Math.max(0,clocks[turn]-elapsed)
  if(!clocks[turn]){
   result=(turn===1?/[prnbq]/:/[PRNBQ]/).test(game.b)?'Time':'Draw'
   stop()
   if(promotion){promotion=null;sheet.hide()}
   selected=-1;mark();players()
   clearInterval(seconds)
   if(sound&&!muted&&result==='Time')sound.play(turn===1?'lose':'win')
   return
  }
  for(const color of [1,-1]){
   const el=side(color).querySelector('time')
   if(el&&el.textContent!==clock(clocks[color]))el.textContent=clock(clocks[color])
  }
 }
 function visibility(e){
  if(e?.type==='message'&&(e.source!==parent||typeof e.data?.cueVisible!=='boolean'))return
  showTime()
  running=open&&!document.hidden&&!(e?.type==='message'?!e.data.cueVisible:globalThis.__heroAway)
 }
 function players(){
  const check=rules.check(game)
  board.toggleAttribute('data-in-check',!!check)
  for(const n of board.children)n.toggleAttribute('data-threat',!!check&&game.b[+n.dataset.i]===(game.turn===1?'K':'k'))
  for(const color of [1,-1]){
   const row=side(color),active=color===game.turn,black=color===-1
   const name=black?'Violet':demo()?'Robot':'You'
   const state=result==='Time'?(active?'Out of time':'Won on time'):result?(result==='Draw'?'Draw':''):!active?'':check?'Check':black?'Thinking':''
   const skill=demo()?'<span class="ch-skill">'+levels[black?violetLevel:robotLevel]+'</span>':''
   row.innerHTML='<b>'+name+'</b>'+skill+'<span role="status">'+state+'</span><time>'+clock(clocks[color])+'</time><i></i>'
   if(result==='Mate')row.querySelector('[role=status]').setAttribute('aria-label',active?'Checkmate':'Winner')
   row.prepend(figure(black?'k':'K'))
   row.toggleAttribute('data-turn',result?result!=='Draw'&&!active:active)
  }
 }
 function mark(){
  const targets=legal.filter(m=>m.from===selected)
  for(let i=0;i<64;i++){
   const el=cell(i)
   el.toggleAttribute('data-from',selected===i)
   el.toggleAttribute('data-to',targets.some(m=>m.to===i))
  }
 }
 function render(){
  legal=rules.moves(game)
  if(!legal.length)result=rules.check(game)?'Mate':'Draw'
  else if(visits.get(key(game))>=3||ply>=100||/^(?:[kK.]*[bBnN]?[kK.]*)$/.test(game.b))result='Draw'
  for(let i=0;i<64;i++){
   const el=cell(i),piece=game.b[i],empty=piece==='.'
   if(el.dataset.piece!==piece){
    el.dataset.piece=piece
    el.replaceChildren()
    if(!empty)el.append(figure(piece,dark(i)))
    el.setAttribute('aria-label',square(i)+(empty?'':', '+(piece===piece.toUpperCase()?'white ':'black ')+names[piece.toLowerCase()]))
   }
   delete el.dataset.last
   if(last&&(last.from===i||last.to===i))el.dataset.last=last.to===i?'to':'from'
  }
  mark();players()
 }
 function resetFig(i){
  const p=cell(i)?.firstChild
  if(p){p.style.transform='';p.print(dark(i))}
  cell(i)?.removeAttribute('data-top')
 }
 function stop(){
  serial++;cancelSearch?.();clearTimeout(delay);cancelAnimationFrame(animation)
  if(moving)say({phase:'release'})
  finishDemo(false);moving=false;delete board.dataset.carry
  if(drag)resetFig(drag.from)
  drag=null
  for(const el of board.querySelectorAll('[data-top]'))resetFig(+el.dataset.i)
 }
 function start(){
  stop()
  board.parentElement.getAnimations({subtree:true}).forEach(a=>a.cancel())
  for(const n of board.children){n.style.zIndex='';n.replaceChildren();delete n.dataset.piece}
  if(promotion)sheet.hide()
  setMatch(false)
  delete board.dataset.depth
  selected=-1;auto=false;last=promotion=null
  clocks={1:timeControl,'-1':timeControl};game=fresh();ply=0;result=''
  visits=new Map([[key(game),1]])
  startAt=performance.now();render()
  if(open){clearInterval(seconds);seconds=setInterval(showTime,250)}
 }
 function move(m,alreadyMoved=false){
  if(!legal.some(v=>v.from===m.from&&v.to===m.to))return
  showTime()
  if(result)return
  if(game.turn===1)auto=demo()
  ply=game.b[m.from].toLowerCase()==='p'||game.b[m.to]!=='.'?0:ply+1
  const target=game.b[m.to]!=='.'?m.to:game.b[m.from].toLowerCase()==='p'&&m.from%8!==m.to%8?m.to+8*game.turn:-1
  const victim=target>=0?game.b[target]:null
  game=rules.apply(game,m)
  visits.set(key(game),(visits.get(key(game))||0)+1)
  last=m;selected=-1;render()
  function settle(a,b,held){
   const piece=cell(b).firstChild
   if(!piece||reduced())return
   const x=(a%8-b%8)*100,y=((a>>3)-(b>>3))*100
   const kind=game.b[b].toLowerCase()
   if(night)return nightMove(board,a,b,kind,held,a===m.from?victim:null,target)
   const nod=({n:11,k:3,b:7,p:8,r:2,q:5})[kind]*(x>0?-1:1)
   const lift=kind==='n'?32:kind==='r'?2:11
   piece.animate([
    {transform:held?'scale(1.07)':'translate('+x+'%,'+y+'%)',offset:0},
    {transform:'translate('+(held?0:x*.27)+'%,'+(held?-2:y*.27-lift)+'%) rotate('+nod+'deg)',offset:.44},
    {transform:'scale(1.045,.95) rotate('+(-nod*.4)+'deg)',offset:.77},
    {transform:'none'}
   ],{duration:held?184:311,easing:'ease-out'})
  }
  settle(m.from,m.to,alreadyMoved)
  if(m.rook)settle(...m.rook,false)
  if(result){
   clearInterval(seconds)
   const king=game.b.indexOf(game.turn===1?'K':'k')
   const opponent={...game,turn:-game.turn}
   const attackers=rules.moves(opponent).filter(x=>x.to===king)
   const attacker=attackers.find(x=>x.from===m.to)||attackers[0]
   ending(board,king,attacker?.from??m.to,night,result,game.turn===1)
  }
  if(sound&&!muted)sound.play(result==='Mate'?game.turn===1?'lose':'win':rules.check(game)?'check':target>=0?'take':'step')
  if(game.turn===-1&&!result)reply()
 }
 function reply(){
  if(!open||result||game.turn!==-1)return
  stop()
  think(demo()?violetLevel:level,false)
 }
 // Count search time towards the hand's thinking pause on both sides.
 function think(strength,tap){
  const ticket=serial,since=performance.now(),wait=demo()?pause():540
  cancelSearch=search(rules,game,strength,(m,depth)=>{
   if(ticket!==serial||!open||result)return
   board.dataset.depth=depth
   delay=setTimeout(()=>carry(m,ticket,tap),Math.max(0,wait-(performance.now()-since)))
  },demo()?visits:undefined)
 }
 // One clock drives the piece and the hand. The piece stays on its
 // starting square until the thumb reaches it, then travels with the pad.
 function carry(m,ticket,tap=false){
  if(ticket!==serial||!open)return
  if(reduced()){finishDemo(true);move(m);return}
  const a=cell(m.from),b=cell(m.to),paper=board.getBoundingClientRect()
  const centre=el=>{
   const r=el.getBoundingClientRect()
   return position(r.left+r.width/2,r.top+r.height/2)
  }
  const from=centre(a),to=centre(b),dx=to[0]-from[0],dy=to[1]-from[1]
  const scale=board.offsetWidth/(position(paper.right,paper.top)[0]-position(paper.left,paper.top)[0])
  const demoTurn=demo(),white=game.turn===1,distance=Math.hypot(dx,dy)
  const moveTime=(tap?215:325)+Math.min(375,distance*1.25)+(demoTurn?Math.random()*180-68:0)
  const point=a.firstChild,hand=canMove(),reach=hand?(demoTurn?295+Math.random()*210:475):0
  const press=demoTurn?(tap?140:65)+Math.random()*52:0
  const place=demoTurn?59+Math.random()*60:70
  const curve=game.b[m.from].toLowerCase()==='n'?.125:demoTurn?(Math.random()-.5)*.083:0
  board.dataset.action=tap?'tap':'drag'
  let clock=0,prev=0
  moving=true;board.dataset.carry=square(m.from)
  function frame(now){
   if(!open||ticket!==serial)return
   clock+=prev?Math.min(62,now-prev):0;prev=now
   const u=ease((clock-reach-press)/moveTime)
   const add=Math.sin(Math.PI*u)*curve
   const x=dx*u-dy*add,y=dy*u+dx*add
   if(hand)say({phase:'carry',x:from[0]+x,y:from[1]+y,reach:clamp(clock/reach),drag:u,lift:tap?.56*Math.sin(Math.PI*u):0})
   if(clock>=reach&&white&&selected!==m.from)pick(m.from)
   if(clock>=reach&&!tap){
    if(!a.hasAttribute('data-top')){a.dataset.top='';point.print(!white)}
    point.style.transform='translate('+x*scale+'px,'+y*scale+'px) scale('+(1+.085*Math.sin(Math.PI*u))+')'
   }
   if(clock<reach+press+moveTime+place){animation=requestAnimationFrame(frame);return}
   resetFig(m.from);moving=false;delete board.dataset.carry
   finishDemo(true);move(m,!tap)
   if(hand)say({phase:demo()&&!result?'hover':'release',x:to[0],y:to[1]})
  }
  animation=requestAnimationFrame(frame)
 }
 function pick(i){selected=i;mark()}
 function action(i,held=false){
  if(i<0||result||game.turn!==1||promotion)return
  const m=legal.find(v=>v.from===selected&&v.to===i)
  if(!m){pick(i!==selected&&legal.some(v=>v.from===i)?i:-1);return}
  if(!m.queen)return move(m,held)
  promotion=m;picker.replaceChildren()
  for(const p of ['q','r','b','n']){
   const b=document.createElement('button')
   b.setAttribute('aria-label',names[p]);b.append(figure(p.toUpperCase()))
   b.onclick=()=>{const chosen=promotion;promotion=null;sheet.hide();if(chosen)move({...chosen,piece:p})}
   picker.append(b)
  }
  sheet.show()
 }
 const locate=e=>{
  const r=board.getBoundingClientRect(),x=Math.floor(8*(e.clientX-r.left)/r.width),y=Math.floor(8*(e.clientY-r.top)/r.height)
  return x>=0&&x<8&&y>=0&&y<8?8*y+x:-1
 }
 board.addEventListener('pointerdown',e=>{
  ignoreClick=false
  if(e.button!==0||drag||game.turn!==1||result||promotion)return
  const from=locate(e)
  if(!legal.some(m=>m.from===from))return
  drag={from,x:e.clientX,y:e.clientY,held:false,id:e.pointerId}
  if(e.isTrusted)board.setPointerCapture?.(e.pointerId)
 })
 board.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.held&&Math.hypot(dx,dy)<4)return
  const el=cell(drag.from),scale=board.offsetWidth/board.getBoundingClientRect().width
  if(!drag.held){drag.held=true;pick(drag.from);el.dataset.top='';el.firstChild.print(false)}
  el.firstChild.style.transform='translate('+dx*scale+'px,'+dy*scale+'px) scale(1.13)'
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(event,e=>{
  if(!drag||drag.id!==e.pointerId)return
  const {from,held}=drag;drag=null
  resetFig(from);ignoreClick=true
  if(event==='pointerup')action(held?locate(e):from,held)
 })
 board.addEventListener('click',e=>{
  if(ignoreClick&&e.detail){ignoreClick=false;return}
  const button=e.target.closest('button')
  if(button)action(+button.dataset.i)
 })
 $('[data-level]').addEventListener('change',e=>{
  const n=e.detail.index
  if(!levels[n]||n===level||demo())return
  level=n;board.dataset.difficulty=levels[level]
  if(!moving&&game.turn===-1)reply()
 })
 $('[data-new]').addEventListener('click',start)
 board.player={
  available:()=>selected<0&&!promotion&&(!last||auto&&(game.turn===1||!!result)),
  start(){if(!this.available())return false;if(result)start();setMatch(true);players();return true},
  leave(){
   if(!demo())return
   if(settleDemo)stop()
   setMatch(false);pick(-1);players()
   // Let a piece already in flight land. If Violet is still thinking,
   // switch back to the visitor's own difficulty before the reply.
   if(!moving){
    say({phase:'release'})
    if(game.turn===-1)reply()
   }
  },
  play(tap){
   if(!open||!demo()||game.turn!==1||result||moving||settleDemo)return Promise.resolve(false)
   return new Promise(done=>{settleDemo=done;think(robotLevel,tap)})
  },
  white:()=>game.turn===1,over:turnEnd,key:()=>key(game),
  result:()=>result,
  rematch(){start();setMatch(true);players()}
 }
 start()
 return {
  onOpen(){
   say({phase:'seated',visible:true})
   open=true;visibility()
   document.addEventListener('visibilitychange',visibility)
   window.addEventListener('message',visibility)
   clearInterval(seconds)
   if(!result)seconds=setInterval(showTime,250)
   if(game.turn===-1)reply()
  },
  onClose(){
   open=false;visibility();clearInterval(seconds)
   document.removeEventListener('visibilitychange',visibility)
   window.removeEventListener('message',visibility)
   sound?.stop();say({phase:'seated',visible:false})
   if(promotion)sheet.hide()
   stop();pick(-1);promotion=null
  }
 }
}
