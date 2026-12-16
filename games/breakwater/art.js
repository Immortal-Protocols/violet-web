// Original BREAKWATER artwork. The stage and each cel are rasterized once.
window.Art = (() => {
  const W = 384, H = 216;
  const surface = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };
  function pen(c) {
    let ink;
    const set = v => { if (ink !== v) { ink = v; c.fillStyle = v; } };
    const box = (v,x,y,w,h) => { set(v); c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
    const line = (v,x1,y1,x2,y2,width=1) => {
      x1=Math.round(x1); y1=Math.round(y1); x2=Math.round(x2); y2=Math.round(y2);
      const dx=Math.abs(x2-x1), sx=x1<x2?1:-1, dy=-Math.abs(y2-y1), sy=y1<y2?1:-1;
      let err=dx+dy;
      set(v);
      for (;;) {
        c.fillRect(x1,y1,width,width);
        if (x1===x2&&y1===y2) break;
        const e=2*err;
        if(e>=dy){err+=dy;x1+=sx;} if(e<=dx){err+=dx;y1+=sy;}
      }
    };
    const poly = (v,coords) => {
      let lo=Infinity,hi=-Infinity;
      for(let j=1;j<coords.length;j+=2){lo=Math.min(lo,coords[j]);hi=Math.max(hi,coords[j]);}
      set(v);
      for(let y=Math.ceil(lo-.5);y<hi-.5;y++){
        const p=y+.5,hits=[];
        for(let i=0,k=coords.length-2;i<coords.length;k=i,i+=2){
          const a=coords[k+1],b=coords[i+1];
          if((p>=a&&p<b)||(p>=b&&p<a))hits.push(coords[k]+(p-a)*(coords[i]-coords[k])/(b-a));
        }
        hits.sort((a,b)=>a-b);
        for(let i=0;i<hits.length-1;i+=2){const a=Math.ceil(hits[i]-.5);c.fillRect(a,y,Math.ceil(hits[i+1]-.5)-a,1);}
      }
    };
    const disk=(v,x,y,rx,ry=rx)=>{
      set(v);
      for(let j=-ry;j<=ry;j++){const half=Math.round(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry))));c.fillRect(x-half,y+j,half*2+1,1);}
    };
    return {box,poly,line,disk};
  }
  const glyph={
    A:'010101111101101',B:'110101110101110',E:'111100110100111',I:'111010010010111',
    K:'101101110101101',P:'110101110100100',R:'110101110101101',
    '0':'111101101101111','7':'111001010010010',' ':'000000000000000','-':'000000111000000',
  };
  function lettering(p,str,x,y,ink,scale=1){
    for(const ch of str){const g=glyph[ch]||glyph[' '];for(let i=0;i<15;i++)if(g[i]==='1')p.box(ink,x+i%3*scale,y+Math.floor(i/3)*scale,scale,scale);x+=4*scale;}
  }
  function paintStage(){
    const c=surface(W,H),p=pen(c.getContext('2d'));
    let seed=181223;
    const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
    const sky=['#393553','#46405e','#594863','#70506b','#865a70','#a76674','#bd757b','#d68680','#e39a89','#edab90','#f4be95'];
    for(let i=0;i<sky.length;i++)p.box(sky[i],0,i*10,W,11);
    // Overlapping ridges of cloud; a few warm, broken pixel edges catch the light.
    for(let i=0;i<39;i++){
      const y=14+rng(73),x=rng(420)-30,len=13+rng(79),j=Math.floor(y/10);
      const k=sky[Math.max(0,j-1)];
      p.poly(k,[x,y+2,x+len*.24,y+1,x+len*.33,y-1,x+len*.51,y-1,x+len*.56,y-3,x+len*.72,y-3,x+len*.79,y,x+len*.95,y+1,x+len,y+3,x+len*.26,y+3]);
    }
    p.disk('#f8c094',260,80,23);p.disk('#fbd3a0',260,79,21);
    p.box('#dd9385',235,83,30,1);p.box('#d98c82',250,86,40,2);p.box('#e4a38d',236,91,40,2);
    p.poly('#b07983',[0,97,24,91,43,95,65,87,71,87,94,96,116,89,137,94,158,85,175,90,196,86,216,96,244,90,263,93,285,87,306,92,324,86,338,88,361,78,384,87,384,105,0,105]);
    for(let x=-2;x<W;){
      const w=3+rng(12),y=91+rng(10),ink=rng(2)?'#986e80':'#a77987';
      p.box(ink,x,y,w,109-y);if(rng(4)===0)p.box(ink,x+1,y-3,1,4);
      x+=w+1+rng(3);
    }
    for(const [x,y] of [[16,79],[23,82],[139,75],[147,82],[323,72],[333,81]]){
      p.poly('#916e81',[x,101,x+1,y,x+3,y,x+5,101]);
      p.box('#bd8285',x+1,y+4,3,2);
    }
    const crane=(x,y,s,mirror,col,lit)=>{
      const X=a=>x+a*s*mirror,Y=a=>y+a*s;
      const L=(a,b,d,e,color=col,w=1)=>p.line(color,X(a),Y(b),X(d),Y(e),w);
      const P=(ink,a)=>p.poly(ink,a.map((v,i)=>i%2?Y(v):X(v)));
      P(col,[-8,61,-5,34,0,19,4,19,9,61,6,61,1,32,-4,61]);
      L(-4,40,7,51);L(-5,51,5,39);L(0,24,7,37);
      P(col,[-12,22,-9,16,3,16,5,12,9,11,10,16,6,22]);
      L(-21,12,40,-3,col,2);L(-20,15,41,0);L(-21,12,-16,16);
      for(let k=-17;k<38;k+=7){const h=12-(k+21)*.245;L(k,h,k+4,h+2);L(k+4,h+2,k+7,h-2);}
      L(-21,11,39,-4,lit);L(1,17,37,-4);L(-12,15,0,4);L(0,4,6,14);
      L(36,-2,36,24);L(37,24,35,26);L(36,26,34,26);
      P(lit,[-7,17,-2,17,-3,19,-8,19]);
    };
    crane(101,76,.53,1,'#886d80','#bd898a');crane(178,79,.43,-1,'#967789','#bb8b92');
    p.box('#8b798b',0,105,W,34);
    for(let y=106;y<139;y++){
      const shades=['#a9929b','#888195','#6f748a','#a99198','#b5a3a5'];
      for(let i=0;i<12;i++)p.box(shades[rng(shades.length)],rng(390)-5,y,1+rng(15+(y-105)/3),1);
      if(y%3===0)p.box('#ceaaa2',244+rng(26),y,4+rng(19),1);
    }
    // A moored freighter forms a midground silhouette below the cranes.
    p.poly('#4a536a',[81,112,102,113,111,111,219,111,242,106,250,106,243,118,235,124,101,124,87,119]);
    p.poly('#694f64',[91,119,236,119,244,114,238,123,230,125,101,125]);p.line('#a67b84',91,115,226,115);
    p.poly('#697085',[105,111,105,95,110,95,110,90,121,90,121,84,123,84,123,91,132,91,132,97,138,97,138,111]);
    p.box('#96909c',107,97,28,2);p.box('#8a8796',109,101,26,1);
    for(let i=0;i<5;i++)p.box('#454d65',111+i*4,93,2,2);
    p.box('#56596f',141,96,6,13);p.box('#a4787a',141,98,6,3);p.box('#504f64',141,95,6,2);
    for(let i=0;i<9;i++){p.box(i%3===0?'#806a78':'#726b7d',151+i*8,104-rng(4),7,8);}
    crane(48,62,1.05,1,'#555367','#b38a89');crane(309,69,.8,-1,'#716173','#c08e89');
    // Foreground gantry frames the play area, while the inner bay stays open.
    function gantry(x,mirror){
      const X=a=>x+mirror*a;
      const P=(ink,a)=>p.poly(ink,a.map((v,i)=>i%2?v:X(v)));
      const L=(a,b,d,e,ink,w=1)=>p.line(ink,X(a),b,X(d),e,w);
      P('#282e43',[-10,-3,7,-3,16,150,12,157,-8,157]);P('#49495c',[4,0,8,0,17,149,12,149]);
      P('#282d40',[1,20,61,0,77,0,2,43]);P('#514754',[7,22,68,0,72,0,7,26]);
      L(4,37,70,2,'#756364');L(6,39,70,3,'#22283a',2);
      for(let y=8;y<141;y+=17){L(0,y,7,y+8,'#555465');L(1,y+14,7,y+9,'#4c4959');p.box('#8f7575',X(4),y,1,2);}
      L(27,16,27,39,'#373847');L(31,15,31,38,'#373847');
      P('#353749',[23,39,34,39,36,43,21,43]);L(22,43,35,43,'#eed0a2');
    }
    gantry(5,1);gantry(380,-1);
    // Suspended power cable and seven hangers.
    let cy=56;for(let x=12;x<=373;x++){const y=Math.round(45+18*Math.sin((x-12)/361*Math.PI));p.line('#515164',x-1,cy,x,y);cy=y;}
    for(const x of [43,91,139,187,235,283,331]){
      const y=Math.round(45+18*Math.sin((x-12)/361*Math.PI));p.box('#555165',x,y,1,3);p.box('#b99b97',x-1,y+3,3,1);
    }
    // Cargo stacks and edge equipment.
    const container=(x,y,w,h,col,edge,lit)=>{
      p.box('#343748',x,y,w,h);p.box(col,x+2,y+2,w-3,h-3);
      for(let i=4;i<w-3;i+=5){p.box(edge,x+i,y+3,2,h-6);p.box(lit,x+i+2,y+3,1,h-6);}
      p.box(lit,x+1,y+1,w-2,1);p.box(edge,x+1,y+h-3,w-2,1);
    };
    container(-12,120,50,22,'#795761','#5e4958','#9a7372');container(-8,102,35,18,'#62647a','#4e5369','#858598');
    container(337,119,52,24,'#586775','#47566a','#76828a');container(354,104,35,15,'#8c666b','#705360','#a57d7c');
    p.box('#364755',0,142,W,4);p.box('#566473',0,142,W,1);
    // Pier rail and worn cast-metal bollards.
    for(let x=17;x<W;x+=49){p.box('#333b4c',x,128,3,22);p.box('#8c7c84',x,128,1,18);p.box('#b39a94',x,127,3,1);}
    p.box('#394455',0,129,W,2);p.box('#8b8790',0,128,W,1);p.box('#475266',0,137,W,1);
    // Painted enamel sign, fixed to the railing.
    p.box('#323948',161,129,60,11);p.box('#6d6269',162,130,58,9);p.box('#373a49',163,131,56,7);
    lettering(p,'BREAKER PIER',167,132,'#d1b69b');p.box('#dec3a2',163,131,1,1);p.box('#dec3a2',218,137,1,1);
    p.poly('#514951',[0,147,384,147,384,216,0,216]);p.box('#aa8780',0,147,W,1);
    const floor=['#77646a','#756168','#735f65','#80696d','#856b6c','#8b6e6c','#8e716d','#98796f'];
    for(let i=0;i<8;i++)p.box(floor[i],0,149+i*9,W,9);
    for(let i=0;i<480;i++){const x=rng(W),y=150+rng(66);p.box(rng(3)?'#826d70':'#9b7e78',x,y,1+rng(4),1);}
    for(const y of [152,160,173,192,213]){p.box('#5e555e',0,y,W,1);p.box('#a1837d',0,y+1,W,1);}
    for(let i=-5;i<=5;i++){
      const far=191+i*27,near=185+i*93;
      p.line('#655962',far,148,near,216);p.line('#ac8b7e',far+1,149,near+2,216);
    }
    for(let x=-18;x<400;x+=16){
      p.poly('#b18c73',[x,155,x+8,155,x+3,158,x-5,158]);
      p.box('#726169',x+2,156,2,1);
    }
    const drain=(x,y,n)=>{
      p.poly('#514e58',[x,y,x+n,y,x+n-5,y+6,x-7,y+6]);
      for(let k=2;k<n-2;k+=4)p.line('#a48a7f',x+k,y+1,x+k-4,y+4);
    };
    drain(11,182,25);drain(337,182,25);
    // Inset plates with the hard specular highlights of a working pier.
    for(const [x,y] of [[59,175],[177,166],[292,198],[127,205],[361,164]]){
      p.line('#a18379',x-5,y,x+5,y);p.box('#58515a',x-4,y-1,2,1);p.box('#5e5660',x+3,y+1,2,1);
    }
    return c;
  }
  const outline='#232535';
  const palette=[
    {skin:'#b96857',shade:'#794455',light:'#e49870',shine:'#f5b88a',hair:'#292a39',hair2:'#4a3d49',hair3:'#6b5051',cloth:'#e4a13c',cDark:'#9e5b35',cLight:'#ffce67',pants:'#315f65',pDark:'#243f4c',pLight:'#528380',wrap:'#efcc8a',wrapD:'#b38060',boot:'#403b47',sole:'#b19978'},
    {skin:'#be8584',shade:'#835b71',light:'#deb0a1',shine:'#f4ceae',hair:'#9396ad',hair2:'#68738c',hair3:'#d8d6c7',cloth:'#525775',cDark:'#383a59',cLight:'#8386a2',pants:'#a94447',pDark:'#6a3448',pLight:'#d16b58',wrap:'#585577',wrapD:'#39394f',boot:'#353544',sole:'#8e8192'},
  ];
  // Pixel-art face used for the in-ring head and HUD busts.
  function head(p,x,y,id){
    const a=palette[id],poly=(v,pts)=>p.poly(v,pts.map((n,i)=>n+(i%2?y:x)));
    const b=(v,l,t,w,h)=>p.box(v,l+x,t+y,w,h);
    poly(outline,[-7,-5,-4,-9,3,-10,7,-7,8,-4,7,0,9,3,7,4,6,9,1,10,-4,7,-7,3,-8,-2]);
    poly(a.shade,[-6,-4,-1,-7,5,-6,7,-3,6,0,8,3,6,4,5,8,1,8,-4,5]);
    poly(a.skin,[-3,-4,4,-6,6,-4,6,0,8,3,5,3,5,6,2,7,-2,5,-1,2,-4,0]);
    poly(a.light,[0,-4,5,-4,5,-1,3,-1,2,1,5,1,5,3,2,5,0,4,-1,1]);
    b(a.shine,6,1,1,2);b(outline,5,4,2,1);b(a.light,3,6,2,1);
    poly(outline,[0,-2,6,-3,6,-1,2,0]);b('#f6d6ad',3,-1,2,1);b(outline,4,-1,1,1);
    b(a.shade,-4,-1,2,4);b(a.light,-4,-1,2,1);
    if(!id){
      poly(outline,[-8,-5,-6,-6,-6,-8,-2,-10,2,-10,3,-11,4,-9,7,-9,8,-6,9,-5,6,-3,3,-3,2,-1,0,-2,-2,0,-3,-1,-4,2,-4,4,-6,3,-7,0,-9,-2]);
      poly(a.hair2,[-7,-5,-3,-9,2,-9,4,-8,6,-8,8,-6,5,-5,2,-5,1,-4,-1,-5,-4,-3,-5,0]);
      poly(a.hair3,[-5,-6,-2,-8,1,-8,-1,-7,-2,-6]);
      b(a.cLight,-5,3,2,2);b(a.shine,2,2,1,1);
    }else{
      poly(outline,[-8,0,-9,-6,-7,-5,-6,-10,-4,-8,-2,-12,0,-10,2,-13,3,-10,7,-12,7,-9,10,-10,9,-7,6,-4,1,-4,-1,-3,-3,-1,-4,-3,-6,1]);
      poly(a.hair2,[-7,-3,-7,-6,-5,-5,-5,-9,-3,-6,-2,-10,0,-8,2,-11,3,-8,6,-10,6,-8,9,-9,7,-6,2,-5,-1,-4,-3,-2,-4,-4,-5,-1]);
      poly(a.hair,[0,-8,2,-11,3,-8,6,-10,6,-8,9,-9,7,-7,2,-6,-2,-5]);b(a.hair3,2,-9,1,2);b(a.hair3,4,-8,2,1);
      poly(a.shade,[-3,3,0,5,3,6,6,5,5,8,1,9,-2,7]);b(a.light,1,6,2,1);b(a.shine,2,1,1,1);
    }
  }
  function drawFighter(id,pose,f){
    const c=surface(148,96),p=pen(c.getContext('2d')),a=palette[id];
    const ox=68,oy=83;
    const local=Object.fromEntries(['box','line','disk','poly'].map(k=>[k,(color,...v)=>{
      if(k==='poly')p.poly(color,v[0].map((n,i)=>n+(i%2?oy:ox)));
      if(k==='box'||k==='disk')p[k](color,v[0]+ox,v[1]+oy,...v.slice(2));
      if(k==='line')p.line(color,v[0]+ox,v[1]+oy,v[2]+ox,v[3]+oy,...v.slice(4));
    }]));
    const {poly,box,line}=local;
    // A tapered, faceted limb from joint to joint. The palette facets stay
    // aligned with the form through swings, kicks and crouches.
    function segment(from,to,r1,r2,colors,detail=1){
      const [x,y]=from,dx=to[0]-x,dy=to[1]-y,len=Math.hypot(dx,dy)||1;
      let nx=-dy/len,ny=dx/len;if(nx*.45+ny*.9>0){nx=-nx;ny=-ny;}
      const pt=(u,v)=>[x+dx*u+nx*v,y+dy*u+ny*v];
      const Q=(ink,uv)=>poly(ink,uv.flatMap(v=>pt(...v)));
      const edge=(r,s,ink)=>Q(ink,[[-.07,r*.25],[.03,r*.85],[.25,r],[.54,(r+s)*.49],[.87,s],[1.02,s*.7],[1.08,-s*.12],[.96,-s*.77],[.69,-(r+s)*.5],[.35,-r],[.04,-r*.75]]);
      edge(r1+1.3,r2+1.2,outline);edge(r1,r2,colors[0]);
      Q(colors[1],[[.12,-r1*.35],[.38,-r1*.4],[.62,-r2*.25],[.80,-r2*.45],[.96,-r2*.14],[.96,-r2*.7],[.67,-(r1+r2)*.46],[.38,-r1*.88]]);
      if(detail)Q(colors[2],[[.14,r1*.36],[.31,r1*.75],[.59,r2*.67],[.79,r2*.39],[.58,r2*.22],[.34,r1*.32]]);
    }
    function shoe(x,y){
      poly(outline,[x-5,y-6,x,y-8,x+4,y-5,x+6,y-3,x+10,y-2,x+11,y,x+9,y+1,x-6,y+1,x-7,y-1]);
      poly(a.boot,[x-5,y-5,x,y-6,x+3,y-4,x+4,y-2,x+9,y-1,x+8,y,x-5,y]);
      line(a.sole,x-5,y-1,x+8,y-1);box(a.wrapD,x-3,y-5,5,1);box(a.wrap,x-1,y-5,2,1);
    }
    function leg(hip,knee,foot,back){
      const thigh=back?[a.pDark,'#252e3d',a.pants]:[a.pants,a.pDark,a.pLight];
      const r=id?8.2:7;
      segment(hip,knee,r,r*.82,thigh);segment(knee,[foot[0]-1,foot[1]-4],r*.83,4,thigh);
      const q=knee;
      poly(back?a.pants:a.pLight,[q[0]-4,q[1]-1,q[0]+1,q[1]-3,q[0]+5,q[1]-1,q[0]+1,q[1]-1,q[0]-2,q[1]+1]);
      if(!back){line(a.pDark,q[0]-3,q[1]+3,q[0]+2,q[1]+1);line(id?'#ed8b65':'#8aa48b',hip[0]+2,hip[1]+1,(hip[0]+knee[0])*.5+2,(hip[1]+knee[1])*.5);}
      shoe(foot[0],foot[1]);
    }
    function glove(x,y,back,straight){
      const pts=straight?[x-4,y-4,x+2,y-5,x+7,y-4,x+8,y-1,x+6,y+3,x-1,y+3,x-4,y+1]:
        [x-5,y-3,x-2,y-6,x+2,y-6,x+5,y-3,x+5,y+1,x+1,y+4,x-4,y+3,x-6,y];
      poly(outline,pts);const ux=straight?2:0,light=back?a.wrapD:a.wrap;
      poly(light,[x-4,y-2,x-1,y-4,x+2+ux,y-4,x+4+ux,y-2,x+4+ux,y+1,x+1,y+2,x-3,y+2]);
      box(back?a.skin:a.shine,x-1,y-4,3,1);line(a.wrapD,x-3,y+1,x-1,y-1);
      if(!id){box(a.shade,x+2+ux,y-2,2,2);box(a.skin,x+3+ux,y-2,1,1);}
    }
    function arm(shoulder,elbow,fist,back,straight=false){
      const color=back?[a.shade,'#604354',a.skin]:[a.skin,a.shade,a.light];
      segment(shoulder,elbow,id?6.3:5.2,id?4.7:3.9,color);segment(elbow,fist,id?4.8:4.2,3.7,color);
      const cuff=[elbow[0]*.38+fist[0]*.62,elbow[1]*.38+fist[1]*.62];
      segment(cuff,fist,4.3,3.9,back?[a.wrapD,a.shade,a.wrap]:[a.wrap,a.wrapD,id?a.cLight:a.shine]);
      if(!id){const mid=[shoulder[0]*.39+elbow[0]*.61,shoulder[1]*.39+elbow[1]*.61];segment(shoulder,mid,6.6,5.6,back?[a.cDark,a.shade,a.cloth]:[a.cloth,a.cDark,a.cLight]);}
      glove(fist[0],fist[1],back,straight);
    }
    let hx=-1,hy=id?-32:-31,sx=0,sy=id?-52:-50;
    let fk=[10,-17],ff=[13,-1],bk=[-15,-17],bf=[-20,-1],fe=[2,-34],fh=[13,-44],be=[13,-38],bh=[20,-49];
    const bob=[0,-1,-2,-1,0,1][f],wave=[0,1,2,1,0,-1][f];
    // Different frame counts for banked motions; limb locations are keyed in pixel units.
    if(pose==='idle'||pose==='walk'){
      sy+=bob;hy+=Math.round(bob*.6);fh[1]+=bob;bh[1]+=wave;fe[1]+=bob;be[1]+=wave;
      if(pose==='walk'){
        const stride=[-9,-5,2,8,4,-2][f];ff[0]+=stride;bf[0]-=stride;
        fk[0]+=stride*.6;bk[0]-=stride*.6;ff[1]-=f===1||f===2?3:0;bf[1]-=f===4||f===5?3:0;
      }
    }else if(pose==='crouch'){
      hy=-18;hx=-5;sx=-3;sy=-37;fk=[12,-15];ff=[10,-1];bk=[-18,-12];bf=[-23,-1];fe=[1,-22];fh=[11,-32];be=[14,-26];bh=[20,-37];
    }else if(pose==='jump'){
      sy-=2;sx=0;hx=1;fk=[15,-31];ff=[10,-17];bk=[-17,-22];bf=[-21,-10];fe=[-11,-42];fh=[-9,-53];be=[12,-53];bh=[14,-62];
    }else if(pose==='punch'||pose==='special'){
      const reach=[0,.18,.87,1,.61,.18][f];sx+=Math.round(10*reach);hx+=Math.round(3*reach);sy+=Math.round(4*reach);
      fe=[1+25*reach,-34-10*reach];fh=[12+26*reach,-44-2*reach];be=[10,-36];bh=[15,-49+reach*2];fk=[12,-19];bf=[-23,-1];
      if(pose==='special'){be=[12+13*reach,-35-5*reach];bh=[19+16*reach,-46+6*reach];fh[1]-=4;sy+=2;ff=[18,-1];}
    }else if(pose==='kick'){
      const ext=[0,.15,.83,1,.66,.18][f];sx=-6*ext;sy-=ext;hx+=3*ext;
      fk=[11+13*ext,-18-21*ext];ff=[11+33*ext,-3-35*ext];bf=[-15,-1];bk=[-12,-18];
      fe=[-2-11*ext,-35+4*ext];fh=[9-14*ext,-47+6*ext];be=[12,-39];bh=[16,-49];
    }else if(pose==='block'){
      sx=-5;sy+=4;hy+=3;fe=[0,-34];fh=[7,-50];be=[10,-36];bh=[10,-53];ff=[12,-1];bf=[-22,-1];
    }else if(pose==='hit'){
      sx=-10;sy+=4;hx=-3;fe=[-12,-32];fh=[-18,-40];be=[7,-42];bh=[17,-48];ff=[16,-1];bf=[-18,-1];
    }else if(pose==='ko'){
      const a=f/5;
      sy=-48+41*a;sx=-9-21*a;hy=-29+21*a;hx=-4;fk=[11,-19+15*a];ff=[15+8*a,-1];bk=[-16+23*a,-15+8*a];bf=[-19+28*a,-1];
      fe=[sx-7,sy+9];fh=[sx-15,sy+4];be=[sx+8,sy+5];bh=[sx+14,sy-1];
    }else if(pose==='win'){
      sy+=bob;fe=[-11,-55+bob];fh=[-9,-68+bob];be=[13,-44];bh=[17,-53];fk=[8,-18];ff=[6,-1];
    }
    // Transform all torso/clothing detailing with the same shoulder-to-hip axis.
    const torso=(v,coords)=>poly(v,coords.map((n,i)=>{
      const k=i-i%2,yy=coords[k+1],u=yy/20;
      if(i%2)return sy+(hy-sy)*u;
      return sx+(hx-sx)*u+n;
    }));
    const shoulderBack=[sx+6,sy+2],shoulderFront=[sx-5,sy+2];
    leg([hx-3,hy],bk,bf,true);
    if(pose!=='kick')leg([hx+3,hy],fk,ff,false);
    arm(shoulderBack,be,bh,true,pose==='special'&&f===3);
    if(id){
      torso(outline,[-9,-2,-4,-4,6,-4,11,0,12,5,8,15,8,20,2,23,-7,21,-7,17,-10,9,-12,3]);
      torso(a.cloth,[-8,-1,-2,-3,5,-3,9,0,10,5,7,11,5,19,-4,20,-6,14,-8,8,-10,4]);
      torso(a.cDark,[-8,5,-4,8,1,10,2,13,6,10,5,17,2,19,-4,18,-6,13]);
      torso(a.cLight,[-7,1,-3,-2,0,-2,-4,2,-9,5]);torso(a.cLight,[1,3,8,0,9,2,8,4,3,5]);
      torso(a.cDark,[-2,0,2,-4,6,-3,4,0,3,2]);torso(a.pLight,[-6,-2,-4,-3,1,19,-1,19]);torso(a.pDark,[-4,-1,-3,-2,3,18,1,19]);
      torso('#c7aa7e',[-3,8,1,7,2,10,-2,11]);torso(a.cDark,[-1,9,0,9,0,10,-1,10]);
      torso(outline,[-6,18,6,16,7,20,-6,22]);torso('#ada094',[1,18,4,18,4,20,1,21]);
    }else{
      torso(outline,[-9,-1,-3,-4,5,-3,8,0,10,6,6,11,4,16,6,19,1,22,-6,21,-8,16,-8,11,-11,5]);
      torso(a.skin,[-6,0,5,-2,8,4,6,10,3,14,4,19,0,21,-5,19,-6,12]);
      torso(a.shade,[-5,11,3,11,5,14,0,15,-1,17,-4,16]);torso(a.light,[-2,16,1,16,1,19,-1,19]);
      torso('#343546',[-4,-1,4,-2,8,2,7,8,4,11,-4,11,-7,6]);
      torso('#616173',[-2,2,5,-1,6,1,3,3,0,4]);
      torso(a.cloth,[-10,2,-7,-1,-4,-3,0,-3,-3,1,-5,5,-4,10,-6,14,-9,12,-8,8]);
      torso(a.cLight,[-8,1,-4,-2,-1,-2,-4,1,-6,5,-7,4]);
      torso(a.cDark,[-8,6,-6,5,-5,10,-6,14,-8,12]);torso(a.cloth,[5,-2,8,0,9,3,8,6,5,3,3,0]);
      torso('#ded3b4',[-7,18,4,17,6,19,-1,22,-7,21]);torso('#8f8f8c',[-7,21,3,19,5,20,-1,23,-7,22]);
      torso('#e9d7af',[-5,20,-7,26,-12,29,-10,25,-9,20]);
    }
    const fall=pose==='ko'?f/5:0;
    const headX=Math.round(sx+2-6*fall),headY=Math.round(sy-7+3*fall);
    head(local,headX,headY,id);
    if(pose==='kick')leg([hx+3,hy],fk,ff,false);
    arm(shoulderFront,fe,fh,false,(pose==='punch'||pose==='special')&&f>=2&&f<=4);
    return c;
  }
  const stageImage=paintStage(), banks=[new Map(),new Map()], portraits=[];
  function makePortrait(id){
    const cv=surface(24,26),p=pen(cv.getContext('2d')),a=palette[id];
    p.box(id?'#694451':'#29474d',0,0,24,26);
    p.poly(id?'#965950':'#3d6669',[1,25,24,2,24,26]);p.poly(id?'#b77665':'#51817d',[7,26,24,9,24,12,10,26]);
    p.poly(outline,[0,26,0,22,5,19,12,17,18,18,21,21,24,22,24,26]);
    p.poly(a.cloth,[0,26,1,22,7,20,13,19,17,19,21,22,23,23,24,26]);
    p.poly(a.cLight,[0,25,4,22,9,21,7,23,4,24,2,26]);
    p.poly(a.shade,[9,17,14,16,18,18,17,21,13,23,9,21]);p.poly(a.skin,[12,17,18,17,16,21,14,21]);
    head(p,12,12,id);
    return cv;
  }
  // Prepaint animations at load. Play only blits completed raster sprites.
  const poses=['idle','walk','jump','crouch','punch','kick','special','block','hit','ko','win'];
  const steady=new Set(['crouch','block','hit','jump']);
  for(let id=0;id<2;id++){
    portraits.push(makePortrait(id));
    for(const pose of poses){
      const frames=[];
      for(let i=0;i<(steady.has(pose)?1:6);i++)frames.push(drawFighter(id,pose,i));
      banks[id].set(pose,frames);
    }
  }
  function stage(ctx,t=0){
    ctx.drawImage(stageImage,0,0);
    const f=Math.floor(t/8)%8;
    ctx.fillStyle='#c0a4a0';
    ctx.fillRect(267+f*2,113,7,1);ctx.fillRect(63+((7-f)%6)*2,124,4,1);
    ctx.fillStyle=f<2?'#f1a48c':'#ab757d';ctx.fillRect(89,59,1,1);ctx.fillRect(278,66,1,1);
  }
  function fighter(ctx,x,y,facing,id,pose,phase=0,t=0){
    const bank=banks[id===1?1:0],frames=bank.get(pose)||bank.get('idle');
    const f=Math.min(frames.length-1,Math.max(0,Math.floor((Number.isFinite(phase)?phase:0)*frames.length)));
    x=Math.round(x);y=Math.round(y);
    if(facing<0){ctx.save();ctx.translate(x,y);ctx.scale(-1,1);ctx.drawImage(frames[f],-68,-83);ctx.restore();}
    else ctx.drawImage(frames[f],x-68,y-83);
  }
  function portrait(ctx,x,y,id,scale=1){
    ctx.save();
    if(id===1){ctx.translate(x+24*scale,y);ctx.scale(-1,1);x=0;y=0;}
    ctx.drawImage(portraits[id===1?1:0],x,y,24*scale,26*scale);ctx.restore();
  }
  return {stage,fighter,portrait};
})();
