// Match the same drawing-space dimensions that screen.js uses in a web view.
(()=>{
  const frame=new PixelCanvas(nativeWidth(),nativeHeight()),g=frame.getContext('2d');
  const scale=frame.height/800;
  W=frame.width/scale;
  touchMode=true;
  canFull=false;
  readBest=()=>Number(localStorage.getItem('best'))||0;
  writeBest=v=>localStorage.setItem('best',String(v));
  best=readBest();
  reduced=localStorage.getItem('reduce')==='1';
  muted=localStorage.getItem('muted')==='1';
  InkAudio.setMuted(muted);
  let savedMute=muted,savedReduce=reduced;
  const image={id:-1,width:0,height:0};
  function cel(g,key,x=0,y=0,sx=1,sy=sx){
    const m=inkAtlas.cels[key];
    if(!m)throw Error('Missing cel '+key);
    const [index,w,h,a,b,k]=m;
    const id=nativeCel(index);
    if(id<0)return;
    image.id=id;image.width=w;image.height=h;
    g.save();g.translate(x,y);g.scale(sx/k,sy/k);
    g.drawImage(image,a,b);
    g.restore()
  }
  globalThis.hero=(g,x,y,face,z,name,exposure=0)=>cel(g,'h'+name+(exposure&1),x,y,face*z,z);
  globalThis.shadow=(g,x,y,face,z,pose,frame=0,kind=0)=>{
    const n=inkAtlas.counts[pose];
    if(!n)pose='idle';
    if(pose==='idle')frame=Math.floor(frame/3)%4;
    else if(pose==='run')frame=frame%8;
    else if(pose==='stagger')frame=Math.floor(frame/2)%4;
    else if(pose==='rush'||pose==='drape'){kind=0;frame=0}
    else frame=Math.max(0,Math.min(n-1,frame|0));
    cel(g,'s'+pose+(kind&3)+(frame|0),x,y,face*z,z)
  };
  globalThis.scenery=g=>cel(g,'stage');
  globalThis.logo=(g,x,y,z)=>cel(g,'title',x,y,z);
  ground=(g,x,y,z,k,air=0)=>{
    const a=g.globalAlpha;
    g.globalAlpha*=Math.max(.16,1-air/320);
    cel(g,'ground'+Math.abs(k%6),x,y,z,1);
    g.globalAlpha=a;
  };
  splat=(g,x,y,id,size,f=0,white=true)=>cel(g,'ink'+(white?1:0)+Math.min(7,f|0),x,y,size);
  strike=(g,key,f)=>cel(g,'cut'+(key==='slash'?'other':key)+Math.min(2,f|0));
  // The paper rim is fixed. Re-use the touch deck while each displayed
  // value, control position, and held button stays on the same exposure.
  const deck=new PixelCanvas(frame.width,frame.height),hudPen=deck.getContext('2d');
  const rim=new PixelCanvas(frame.width,frame.height),rimPen=rim.getContext('2d');
  hudPen.scale(scale,scale);rimPen.scale(scale,scale);
  border(rimPen);
  border=g=>{
    g.save();g.resetTransform();
    const w=frame.width,h=frame.height,d=11;
    g.drawImage(rim,0,0,w,d,0,0,w,d);
    g.drawImage(rim,0,h-d,w,d,0,h-d,w,d);
    g.drawImage(rim,0,d,d,h-2*d,0,d,d,h-2*d);
    g.drawImage(rim,w-d,d,d,h-2*d,w-d,d,d,h-2*d);
    g.restore()
  };
  const originalHud=hud;
  let prevKey='',hudButtons=[];
  hud=g=>{
    const key=[boy.hp,boy.focus,score,stage,combo,Math.round(comboStamp*40),ann?.text,
      ann?Math.ceil(Math.min(1,ann.life*4)*8):0,pad.x,pad.y,muted,Math.ceil(boy.cd*21),
      liveKey('light'),liveKey('heavy'),liveKey('dash'),liveKey('jump'),liveKey('special')].join(',');
    if(key!==prevKey){
      const start=buttons.length;
      hudPen.clearRect(0,0,W,800);originalHud(hudPen);
      hudButtons=buttons.slice(start);prevKey=key
    }else buttons.push(...hudButtons);
    g.save();g.resetTransform();g.drawImage(deck,0,0);g.restore()
  };
  globalThis.gameAPI=[
    dt=>{const previous=frameAt;step(dt);return +(previous!==frameAt)},
    ()=>{
      g.setTransform(scale,0,0,scale,0,0);
      drawScreen(g);
      if(muted!==savedMute){localStorage.setItem('muted',muted?'1':'0');savedMute=muted}
      if(reduced!==savedReduce){localStorage.setItem('reduce',reduced?'1':'0');savedReduce=reduced}
    },
    (kind,id,x,y)=>{
      if(kind===1)press(x,y,id);
      if(kind===2)move(x,y,id);
      if(kind===3)release(id);
    },
    ()=>['title','play','pause','guide','over','replay'].indexOf(mode),
    ()=>frame.id,
    on=>{
      pausedAway=!on;
      if(!on){clearInputs();pause()}
      InkAudio.pause(pausedAway||mode==='pause'||mode==='guide'||mode==='replay')
    },
    ()=>score||0,()=>boy?boy.focus:0
  ];
})();
