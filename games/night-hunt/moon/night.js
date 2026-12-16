import {K,line,fill,oval} from './ink.js'
const {sin}=Math

export function crow(c,x,y,s,t=0){
  c.save();c.translate(x,y);c.scale(s,s)
  if(t){
    const y=-7+sin(t)*13
    fill(c,K,0,1,-7,y*.6,-18,y,-11,y+5,-5,y*.65+4,0,4,4,y*.45+2,12,y+3,17,y,7,y*.5)
  }else{
    oval(c,K,0,0,5,3.7,-.53);oval(c,K,3,-3,2.6)
    fill(c,K,3,-4,9,-2,5,-2,-9,6,-4,0);line(c,K,.75,1,1,1,5)
  }
  c.restore()
}
