import {moves,apply as applyMove,check as inCheck,attacked,evaluate,order} from './rules.js'
const mate=30000
const keyOf=p=>p.b+':'+p.turn+':'+p.castle+':'+p.ep
const hints=new Map(),killers=[]
// Prioritize development over pushing flank pawns in the opening.
function positional(p){
 let value=evaluate(p)
 if(p.b.includes('Q')&&p.b.includes('q')){
  const home=(i,piece)=>+(p.b[i]===piece)
  const white=home(57,'N')+home(62,'N')+home(58,'B')+home(61,'B')
  const black=home(1,'n')+home(6,'n')+home(2,'b')+home(5,'b')
  value+=p.turn*13*(black-white)
 }
 return value
}

function ordered(position,list,first){
 const sorted=order(position,list)
 if(first){
  const i=sorted.findIndex(m=>m.from===first.from&&m.to===first.to)
  if(i>0)sorted.unshift(sorted.splice(i,1)[0])
 }
 return sorted
}

// Only test king safety on branches we actually search. Standing still
// is never an option in check, even at the end of a capture sequence.
function scoreLine(position,depth,ply,alpha,beta){
 const check=inCheck(position),quiet=depth<=0&&!check
 if(quiet){
  const value=positional(position)
  if(value>=beta||depth<=-5)return value
  alpha=Math.max(alpha,value)
 }
 let list=moves(position,false)
 if(quiet)list=list.filter(m=>position.b[m.to]!=='.'||m.passing||m.queen)
 const id=depth>0?keyOf(position):null
 const king=position.turn===1?'K':'k'
 let played=false
 const first=id&&(hints.get(id)||killers[ply])
 for(const move of ordered(position,list,first)){
  const next=applyMove(position,move)
  if(attacked(next.b,next.b.indexOf(king),next.turn))continue
  played=true
  // Bound consecutive forced checks, while still making the evasion.
  const value=depth<=-7?-positional(next):-scoreLine(next,depth-1,ply+1,-beta,-alpha)
  if(value>alpha){
   if(id)hints.set(id,move)
   if(value>=beta){
    if(id&&position.b[move.to]==='.')killers[ply]=move
    return value
   }
   alpha=value
  }
 }
 if(!played&&!quiet)return check?ply-mate:0
 return alpha
}

function matchMove(position,depth,history,principal){
 let best,score=-Infinity
 for(const move of ordered(position,moves(position),principal)){
  const next=applyMove(position,move)
  if(inCheck(next)&&!moves(next).length)return move
  const seen=history.get(keyOf(next))||0
  // Prefer a new line when the alternatives are close. A third visit
  // is a draw, which is still better than losing material or being mated.
  const pawn=position.b[move.from].toLowerCase()==='p'
  const centre=pawn&&[27,28,35,36].includes(move.to)
  // Integer scores keep a cut-off at exactly alpha from winning on
  // floating-point noise. Break close ties before the search.
  const bias=(centre&&history.size<7?16:0)+Math.floor(Math.random()*4)-seen*18
  const value=seen>=2?0:bias-scoreLine(next,depth-1,1,-Infinity,bias-score)
  if(value>score){score=value;best=move}
 }
 return best
}

self.onmessage=({data:{position,max,history}})=>{
 let move
 for(let depth=1;depth<=max;depth++){
  move=history?matchMove(position,depth,history,move):hp(position,depth)
  postMessage({depth,move})
 }
}
