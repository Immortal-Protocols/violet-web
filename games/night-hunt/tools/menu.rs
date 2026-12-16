// A shared touch layout for the home-screen app and VioletOS.
const START_RIDE:u8=1;
const FREEZE:u8=2;
const LEAVE:u8=3;
const ARMS:u8=4;
const NIGHT:u8=5;
const SOUND:u8=6;
const REFILL:u8=7;
const BACK:u8=8;
const RESUME:u8=9;
const PICK0:u8=10;
const WEAPON0:u8=20;
const INK:u32=0xff0b0b0b;
const WHITE:u32=0xfff6f6f6;
const SILVER:u32=0xffbcbcbc;
fn label(p:&mut Pen,x:f32,y:f32,h:f32,max:f32,line:&str,c:u32){
    p.text(x,y,h,max,line,c,0.,1.31)
}
fn keycap(p:&mut Pen,y:f32,text:&str,down:bool){
    let mut q=p.at(360.,y,if down{0.95}else{1.});
    etching::button(&mut q,518.,102.);
    q.text(0.,1.,41.,380.,text,INK,0.,1.72);
}
impl Trail{
    fn touch(&self,x:f32,y:f32)->u8{
        if y<87. && x>295. {return if self.state==PLAY{FREEZE}else{SOUND}}
        let middle=(x-180.).abs()<143.;
        match self.state{
            TITLE if middle && (y-663.).abs()<40.=>START_RIDE,
            TITLE if middle && (y-568.).abs()<32. && (x>=180.)!=self.night=>NIGHT,
            PLAY if (x-180.).abs()<62. && y<85.=>ARMS,
            PLAY if (x-180.).abs()<99. && y>712.=>REFILL,
            PAUSE if middle && (y-330.).abs()<39.=>ARMS,
            PAUSE if middle && (y-611.).abs()<38.=>RESUME,
            PAUSE if middle && (y-695.).abs()<34.=>LEAVE,
            RACK if (185.0..641.0).contains(&y) => WEAPON0+2*((y-185.)/114.) as u8+(x>=180.) as u8,
            RACK if (y-700.).abs()<45.=>BACK,
            PICK if middle && (207.0..627.0).contains(&y)=>PICK0+((y-207.)/140.) as u8,
            LOST|WON if middle && (y-472.).abs()<42.=>START_RIDE,
            LOST|WON if middle && (y-552.).abs()<35.=>LEAVE,
            _=>0,
        }
    }
    fn command(&mut self,k:u8,seed:u32){
        match k{
            START_RIDE if matches!(self.state,TITLE|LOST|WON)=>{
                *self=Self::start(seed,self.night);
                self.cue(8,0.71,self.p,1.);
            }
            NIGHT if self.state==TITLE=>{self.night=!self.night;self.cue(8,0.46,self.p,0.84);}
            FREEZE|RESUME if self.state==PAUSE=>self.state=PLAY,
            FREEZE if self.state==PLAY=>self.state=PAUSE,
            ARMS if matches!(self.state,PLAY|PAUSE)&&self.down==0.=>self.state=RACK,
            BACK|FREEZE if self.state==RACK=>self.state=PAUSE,
            20..=27 if self.state==RACK=>{self.equip((k-WEAPON0) as usize);self.state=PLAY;}
            10..=12 if self.state==PICK=>self.choose((k-PICK0) as usize),
            LEAVE if matches!(self.state,PAUSE|LOST|WON)=>*self=Self{night:self.night,..Default::default()},
            REFILL if self.state==PLAY=>self.reload(),
            _=>()
        }
    }
    fn panel(&self,c:&mut Canvas,pressed:u8,time:f32,best:i32,on:bool){
        if self.state==TITLE{
            cover(time,pressed==START_RIDE);
            COVER.with(|v|c.px.copy_from_slice(&v.borrow().as_ref().unwrap().1.px));
        }else{
            c.px.fill(INK);
            for (i,row) in c.px.chunks_mut(720).enumerate(){
                let v=(12.+9.*(1.-((i as f32-750.)/790.).abs())) as u32;
                row.fill(0xff000000+v*0x010101);
            }
        }
        let mut q=Pen::new(c);let p=&mut q;p.script=true;
        match self.state{
            TITLE=>{
                if best>0{label(p,360.,109.,22.,180.,&format!("BEST {best}"),SILVER);}
                let x=if self.night{478.}else{242.};
                label(p,242.,1134.,29.,191.,"DUSK",if self.night{SILVER}else{WHITE});
                label(p,478.,1134.,29.,192.,"NIGHT HUNT",if self.night{WHITE}else{SILVER});
                p.l(360.,1113.,360.,1154.,1.7,0xff666666);
                p.l(x-59.,1170.,x+63.,1166.,3.2,WHITE);
                p.l(x-69.,1171.,x+45.,1169.,1.7,WHITE);
                label(p,360.,1455.,24.,615.,"DRAG TO RUN  /  RELEASE TO FIRE",WHITE);
            }
            PAUSE=>{
                p.etch=1;label(p,360.,305.,100.,508.,"PAUSED",WHITE);p.etch=0;
                label(p,360.,427.,29.,543.,&format!("{} DOWN    /    {} GOLD",self.kills,self.earned),SILVER);
                label(p,360.,565.,27.,366.,GUNS[self.slot].0,SILVER);
                keycap(p,660.,"CHANGE GUN",pressed==ARMS);
                label(p,360.,813.,25.,465.,"PERKS",SILVER);
                if self.perks.is_empty(){label(p,360.,909.,27.,570.,"FIRST CHOICE AFTER THIS FIGHT",WHITE);}
                for (i,&a) in self.perks.iter().enumerate(){
                    label(p,360.,896.+i as f32*57.,33.,509.,BONUSES[a].0,WHITE);
                }
                keycap(p,1222.,"RESUME",pressed==RESUME);
                label(p,360.,1390.,30.,375.,"END RIDE",SILVER);
            }
            RACK=>{
                p.etch=2;label(p,360.,213.,84.,580.,"CHANGE GUN",WHITE);p.etch=0;
                label(p,360.,319.,25.,620.,"TAP TO EQUIP AND RESUME",SILVER);
                for (i,gun) in GUNS.iter().enumerate(){
                    let x=192.+336.*(i%2) as f32;
                    let y=464.+228.*(i/2) as f32;
                    let chosen=i==self.slot;
                    let scale=if i==5{0.39}else if pressed==WEAPON0+i as u8{0.46}else{0.52};
                    camp::exhibit(&mut p.at(x,y-21.,scale),book::RACK[i]);
                    label(p,x,y+73.,31.,293.,gun.0,WHITE);
                    label(p,x,y+114.,21.,270.,if chosen{"EQUIPPED"}else{gun.1},if chosen{WHITE}else{SILVER});
                    if chosen{p.l(x-67.,y+143.,x+64.,y+140.,3.,WHITE);}
                }
                label(p,360.,1400.,34.,310.,"BACK",WHITE);
            }
            PICK=>{
                p.etch=1;label(p,360.,260.,99.,570.,"PICK ONE",WHITE);p.etch=0;
                label(p,360.,367.,25.,520.,"FOR THE REST OF THIS RIDE",SILVER);
                for i in 0..3{
                    let (title,copy)=BONUSES[self.choice()+i];
                    let y=524.+i as f32*280.;
                    keycap(p,y,title,pressed==PICK0+i as u8);
                    label(p,360.,y+101.,30.,587.,&copy.to_uppercase(),WHITE);
                }
            }
            _=>{
                p.etch=2;label(p,360.,549.,115.,550.,if self.state==WON{"DAWN"}else{"FALLEN"},WHITE);p.etch=0;
                label(p,360.,720.,30.,550.,&format!("{} DOWN    /    {} GOLD",self.kills,self.earned),WHITE);
                keycap(p,944.,"RIDE AGAIN",pressed==START_RIDE);
                label(p,360.,1104.,33.,370.,"TITLE",WHITE);
                label(p,360.,1300.,28.,360.,&format!("BEST {best}"),SILVER);
            }
        }
        let mut a=p.at(658.,98.,1.);
        a.stroke("-23 -7 -12 -7 1 -18 1 18 -12 7 -23 7 -23 -7",3.5,WHITE);
        a.stroke(if on{"9 -11 Q 19 0 9 11 M 16 -17 Q 32 0 16 17"}else{"10 -7 23 8 M 23 -7 10 8"},3.,WHITE);
    }
}

thread_local!{
    static RUN:RefCell<Trail>=RefCell::new(Trail::default());
    static WINDOW:RefCell<Canvas>=RefCell::new(Canvas::new(720,1600));
    static PACKET:RefCell<Vec<f32>>=RefCell::new(Vec::with_capacity(4096));
}
#[no_mangle]
pub fn point(x:f32,y:f32)->u8{RUN.with(|s|s.borrow().touch(x,y))}
#[no_mangle]
pub fn command(k:u8,seed:u32)->u8{RUN.with(|s|{let mut g=s.borrow_mut();g.command(k,seed);g.state})}
#[no_mangle]
pub fn panel(pressed:u8,time:f32,best:i32,on:bool)->*const u32{
    WINDOW.with(|w|{
        let mut out=w.borrow_mut();
        RUN.with(|s|s.borrow().panel(&mut out,pressed,time,best,on));
        out.px.as_ptr()
    })
}
#[no_mangle]
pub fn advance(x:f32,y:f32,w:f32,steps:u8)->u8{
    RUN.with(|s|{
        let mut g=s.borrow_mut();g.width=w;
        for _ in 0..steps{g.tick(V(x,y));}
        g.state
    })
}
#[no_mangle]
pub fn packet()->*const f32{
    RUN.with(|s|PACKET.with(|buf|{
        let mut g=s.borrow_mut();let mut p=buf.borrow_mut();
        p.clear();
        let v=g.offset();
        p.extend([g.state as f32,g.clock,g.wave as f32,g.p.0,g.p.1,g.cam.0,g.cam.1,g.hp as f32,
            g.hurt,g.down,g.pony as u8 as f32,g.slot as f32,g.ammo as f32,g.shown() as f32,g.cap() as f32,
            g.fill(),g.dark,v.0,v.1,g.earned as f32,g.kills as f32,g.taken as f32,g.issued as f32,
            g.night as u8 as f32,g.eaten as u8 as f32,g.arrival as f32]);
        let mut hide=RIDER;
        if let Some(h)=g.hunter.filter(|h|h.dead<3.1){
            let prey=h.feast.map_or(-3.,|j|if j==RIDER{-1.}else{j as f32});
            if h.age>=0.15{hide=h.feast.unwrap_or(RIDER);}
            p.extend([1.,h.pos.0,h.pos.1,h.kind as f32,h.life/h.max,h.dead,prey,h.age,h.wind]);
        }else{p.push(0.);}
        p.push(g.men.len() as f32);
        for e in &g.men{p.extend([e.id as f32,e.role as f32,e.pos.0,e.pos.1,e.dead,(e.id==hide) as u8 as f32]);}
        p.push(g.rounds.len() as f32);
        for b in &g.rounds{p.extend([b.pos.0,b.pos.1,b.dir.0,b.dir.1,b.muzzle.0,b.muzzle.1,b.age,b.range,b.speed,b.hot as u8 as f32]);}
        for list in [&g.stains,&g.prints]{
            p.push(list.len() as f32);
            for m in list{p.extend([m.at.0,m.at.1,m.size,m.t,m.a]);}
        }
        p.push(g.ink.len() as f32);
        for d in &g.ink{p.extend([d.at.0,d.at.1,d.z,d.vel.0,d.vel.1,d.dz,d.size]);}
        p.push(g.sounds.len() as f32);
        for Note(n,v,pan,rate) in g.sounds.drain(..){p.extend([n as f32,v,pan,rate]);}
        p.push(g.flock.len() as f32);
        for v in g.flock.drain(..){p.extend([v.0,v.1]);}
        p.as_ptr()
    }))
}

