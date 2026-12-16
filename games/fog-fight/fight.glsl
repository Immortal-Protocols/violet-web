uniform vec2 joint[22];
float person(vec2 q,int i,float side){
 vec2 head=joint[i+2];
 if(abs(q.x-joint[i].x)>242.||q.y>50.)return 300.;
 vec2 a=normalize(head-joint[i+1]+vec2(.0001));
 vec2 face=vec2(dot(q-head,vec2(-a.y,a.x))*side,dot(q-head,-a));
 float k=length(face*vec2(.97,1.03));
 float d=abs(k-37.)-6.8;
 // Two small fingertip contacts inside the ring.
 d=min(d,length(face-vec2(-2.,-3.))-4.8);
 d=min(d,length(face-vec2(18.,-3.))-4.7);
 float body=stroke(q,joint[i],joint[i+1],8.8);
 body=min(body,stroke(q,joint[i+1],head-a*36.,7.));
 for(int j=3;j<=9;j+=2){
  vec2 start=joint[i+(j<7?1:0)],bend=joint[i+j],end=joint[i+j+1];
  body=min(body,stroke(q,start,bend,7.6));
  body=min(body,stroke(q,bend,end,7.1));
  if(j<7)body=min(body,length(q-end)-14.);
  else body=min(body,stroke(q,end,end+vec2(10.*side,1.),6.));
 }
 return min(d,body);
}
float shape(vec2 q){return min(person(q,0,1.),person(q,11,-1.));}
