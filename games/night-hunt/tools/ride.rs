// One deterministic clock and one set of rules for the device and phone preview.
// Coordinates here are the soles in a field 800 units high.
const WAVES:[usize;10]=[6,7,8,9,10,10,11,12,13,14];
const GUNS:[(&str,&str,i32,f32,f32,f32,f32);8]=[
    ("MAGNUM","HEAVY SINGLE",6,0.308,0.98,1.,160.),
    ("TOMMY GUN","RAPID FIRE",20,0.107,1.45,0.63,145.),
    ("R5","LONG REACH",15,0.159,1.29,0.84,187.),
    ("BLUNDERBUSS","WIDE SPREAD",2,0.44,1.18,1.,133.),
    ("BAR","HEAVY BURST",10,0.25,1.41,1.55,192.),
    ("TWIN REVOLVERS","ALTERNATING",12,0.186,1.39,1.,156.),
    ("MINIGUN","SLOW TO MOVE",32,0.078,2.13,0.57,158.),
    ("FLAMETHROWER","PIERCING FIRE",28,0.088,1.78,0.72,115.)];
const BONUSES:[(&str,&str);12]=[
    ("QUICK SPIN","Reload 40% faster"),("DEAD EYE","Critical chance rises to 38%"),("BRACKEN","Ride until you take a hit"),
    ("QUICK DRAW","Fire 25% faster"),("PIERCING","Shoot through another target"),("SECOND WIND","Recover two lives"),
    ("TWIN SHOT","Also shoot at a second foe"),("LONG SIGHT","Reach 25% farther"),("LIGHT FEET","Run 18% faster"),
    ("LAST STAND","Survive one fatal blow"),("COLD STEEL","Critical hits deal triple damage"),("DEEP POCKETS","Carry 50% more rounds")];
const PICKS:[usize;4]=[1,3,6,9];
const TITLE:u8=0;const PLAY:u8=1;const PAUSE:u8=2;const RACK:u8=3;const PICK:u8=4;const LOST:u8=5;const WON:u8=6;
fn mast_pos(i:i32,j:i32)->V{
    let (a,b)=(i as f32,j as f32);
    V(a*536.-121.+(b*1.7+a*4.).sin()*25.,b*284.-55.+(a*2.7).sin()*48.)
}
fn grid(p:V)->(i32,i32){(((p.0+121.)/536.).round() as i32,((p.1+55.)/284.).round() as i32)}
fn near_post(p:V)->V{let (a,b)=grid(p);mast_pos(a,b)}
fn avoid(p:&mut V,d:f32){
    let at=near_post(*p);let v=*p-at;
    if v.len()<d {*p=at+if v.len()<0.001{V(d,0.)}else{v.unit()*d}}
}
fn ray(a:V,b:V,c:V,r:f32)->f32{
    let d=b-a;let v=c-a;
    let t=((v.0*d.0+v.1*d.1)/(d.0*d.0+d.1*d.1).max(0.0001)).clamp(0.,1.);
    if (v-d*t).len()<=r{t}else{2.}
}
fn clear_path(a:V,b:V)->bool{
    // Aim and feeding never exceed one post spacing.
    let (i,j)=grid((a+b)*0.5);
    (-1..=1).all(|v|ray(a,b,mast_pos(i,j+v),6.)>1.)
}
#[derive(Clone,Copy)]
struct Runner{id:usize,role:u8,pos:V,vel:V,hp:f32,max:f32,pace:f32,dead:f32,land:f32}
#[derive(Clone,Copy)]
struct Round{pos:V,dir:V,muzzle:V,age:f32,speed:f32,range:f32,hits:u8,prev:usize,power:f32,hot:bool}
#[derive(Clone,Copy)]
struct DropInk{at:V,z:f32,vel:V,dz:f32,size:f32}
#[derive(Clone,Copy)]
struct Mark{at:V,size:f32,t:f32,a:f32}
#[derive(Clone,Copy)]
struct Note(usize,f32,f32,f32);
#[derive(Default)]
struct Trail{
    state:u8,clock:f32,width:f32,night:bool,dark:f32,seed:u32,cam:V,p:V,vel:V,aim:f32,dir:f32,stride:f32,
    hp:i32,hurt:f32,safe:f32,pony:bool,down:f32,eaten:bool,kick:f32,chill:f32,
    slot:usize,ammo:i32,load:f32,total:f32,start_ammo:i32,cool:f32,
    wave:usize,issued:usize,timer:f32,rest:f32,perks:Vec<usize>,rescued:bool,earned:i32,kills:usize,
    step:f32,crowd:f32,grid:Option<(i32,i32)>,men:Vec<Runner>,rounds:Vec<Round>,ink:Vec<DropInk>,
    stains:Vec<Mark>,prints:Vec<Mark>,sounds:Vec<Note>,flock:Vec<V>,hunter:Option<Hunter>,arrival:usize,taken:usize
}
impl Trail{
    fn start(seed:u32,night:bool)->Self{
        begin(seed);
        let mut s=Self{seed,state:PLAY,night,width:360.,dark:if night{1.}else{0.12},cam:V(0.,-10.),dir:0.25,aim:0.25,
            hp:5,ammo:6,cool:0.06,wave:1,timer:0.18,..Default::default()};
        s.arrival=if night{1}else{5+(s.rand()*5.) as usize};
        s
    }
    fn rand(&mut self)->f32{self.seed=self.seed.wrapping_mul(1664525).wrapping_add(1013904223);(self.seed>>8) as f32/16777216.}
    fn cue(&mut self,n:usize,vol:f32,pos:V,pitch:f32){
        self.sounds.push(Note(n,vol,((pos.0-self.p.0)/255.).clamp(-0.85,0.85),pitch));
    }
    fn has(&self,i:usize)->bool{self.perks.contains(&i)}
    fn cap(&self)->i32{let n=GUNS[self.slot].2;if self.has(11){n+n/2}else{n}}
    fn equip(&mut self,slot:usize){
        if self.slot==slot||slot>=8{return}
        self.slot=slot;
        with(|r|{
            let f=&mut r.f;
            f.t.gun=book::RACK[slot];f.g=f.t.stat();f.recoil=0.;f.flash_age=9.;
            f.acting=Default::default();f.acting.weapon=f.t.gun;
        });
        self.cool=0.;self.load=0.;self.ammo=0;
        self.reload();
    }
    fn reload(&mut self){
        if self.load>0.||self.ammo>=self.cap()||self.down>0.{return}
        self.start_ammo=self.ammo;
        self.total=GUNS[self.slot].4*if self.has(0){0.6}else{1.};
        self.load=self.total;
        self.cue(32+self.slot,0.55,self.p,if self.has(0){1.19}else{1.});
    }
    fn fill(&self)->f32{if self.load>0.{1.-self.load/self.total}else{0.}}
    fn shown(&self)->i32{
        if self.load>0.{self.start_ammo+((self.cap()-self.start_ammo) as f32*self.fill()) as i32}else{self.ammo}
    }
    fn next(&mut self){
        if self.wave==10{self.state=WON;return}
        self.wave+=1;self.issued=0;self.timer=0.15;self.rest=0.;self.state=PLAY;
        self.ammo=self.cap();self.load=0.;
    }
    fn choice(&self)->usize{PICKS.iter().position(|&w|self.wave==w).unwrap_or(0)*3}
    fn choose(&mut self,i:usize){
        if self.state!=PICK||i>=3{return}
        let id=self.choice()+i;self.perks.push(id);
        if id==2{self.pony=true;self.cue(13,0.64,self.p,1.)}
        if id==5{self.hp=(self.hp+2).min(5)}
        self.cue(11,0.57,self.p,1.);self.next();
    }
    fn spawn(&mut self){
        let wave=self.wave as f32;
        let a=self.issued as f32*2.4+wave*1.2+self.rand()*1.25;
        let dist=((self.width*0.5+44.)/a.cos().abs()).min(480./a.sin().abs())+12.;
        let pos=self.cam+V::dir(a)*dist;
        let role=4+(self.rand()*5.) as u8;
        let hp=1.+(role==6||role==8) as u8 as f32+(wave>=4.&&self.rand()<0.031*wave) as u8 as f32;
        let id=enter(pos.0,pos.1,role);
        let pace=1.10+self.rand()*0.24+wave*0.049;
        self.men.push(Runner{id,pos,role,hp,max:hp,vel:ZERO,pace,dead:0.,land:0.});
        self.issued+=1;
        self.timer=if self.issued%4==0{0.59}else{0.096}+(0.242-wave*0.024).max(0.013)+self.rand()*0.06;
        if self.hunter.is_none() && self.wave==self.arrival && self.issued==2 && self.dark>0.91 {
            let side=if self.men.iter().filter(|m|m.dead==0.).any(|m|m.pos.0<self.p.0){-1.}else{1.};
            let at=self.cam+V(side*(self.width*0.5+117.),self.rand()*112.-56.);
            self.hunter=Some(Hunter::new(at,7+(self.rand()*3.) as usize,self.wave));
            self.cue(16,0.68,at,0.94);
        }
    }
    fn spray(&mut self,at:V,a:f32,n:usize,big:bool){
        for i in 0..n{
            let b=a+(self.rand()-0.5)*if i%4==0{6.}else{2.5};
            let s=(28.+self.rand()*133.)*if big{1.22}else{0.63};
            let d=DropInk{at,z:12.+self.rand()*16.,vel:V(b.cos()*s,b.sin()*s*0.63),dz:15.+self.rand()*85.,size:1.+self.rand()*if big{3.}else{1.55}};
            self.ink.push(d);
        }
    }
    fn stain(&mut self,at:V,size:f32){
        let a=self.rand()*0.96-0.48;
        self.stains.push(Mark{at,size,t:0.,a});
        if self.stains.len()>175{self.stains.remove(0);}
    }
    fn consume(&mut self,id:usize,at:V){
        if id==RIDER{return}
        self.men.retain(|m|m.id!=id);self.taken+=1;self.stain(at,19.);
        with(|r|{let e=&mut r.f.foes[id];e.outlaw=0;e.hp=0.;});
    }
    fn hit_man(&mut self,i:usize,b:Round,crit:bool){
        let mult=if !crit{1.}else if self.has(10){3.}else{2.};
        let m=&mut self.men[i];
        m.hp-=mult*b.power;
        let a=b.dir.angle();let at=m.pos;
        let dead=m.hp<=0.;
        m.land=strike(m.id,a,crit,m.hp/m.max);
        if dead{m.dead=0.001;self.kills+=1;self.earned+=if crit{2}else{1};self.chill=0.025;}
        else{m.vel=m.vel+b.dir*154.;}
        self.spray(at,a,if dead{14}else{6},dead);
        self.cue(if dead{2}else{1},0.71,at,1.);
        if crit {self.cue(15,0.38,at,1.06);}
        if self.rand()<if dead{0.15}else{0.32}{self.cue(5,0.27,at,0.89);}
    }
    fn damage(&mut self,a:V,monster:bool){
        if self.safe>0.||self.down>0.{return}
        self.hurt=0.4;self.safe=1.44;self.kick=1.;
        if self.pony{self.pony=false;self.cue(13,0.63,self.p,1.);}
        else if self.hp==1 && self.has(9)&&!self.rescued{self.rescued=true;self.safe=2.6;}
        else {self.hp-=1;}
        self.vel=self.vel+a*204.;
        if monster{with(|r|{r.f.hurt=1.;r.f.wounds+=1;r.f.impact=a;});}
        self.cue(9,0.93,self.p,1.);self.spray(self.p,a.angle(),11,false);
        if self.hp<=0{self.down=0.001;if !monster{self.cue(12,0.63,self.p,1.);}}
    }
    fn frozen(&self,id:usize)->bool{self.hunter.is_some_and(|h|h.feast==Some(id))}
    fn people(&mut self,dt:f32){
        for i in 0..self.men.len(){
            let mut e=self.men[i];
            if e.dead>0.{
                if e.dead<e.land && e.dead+dt>=e.land{
                    self.stain(e.pos,18.);self.cue(3,0.53,e.pos,1.);
                }
                e.dead+=dt;
            }else if !self.frozen(e.id) && self.down==0.{
                let rel=e.pos-self.p;
                let rush=1.+((rel.len()-205.)/172.).clamp(0.,1.)*0.77;
                let at=e.pos+e.vel*dt;
                chase(e.id,at.0,at.1,dt,e.pace*rush);
                let [x,y,a,alert,hit,tread]=with(|r|r.result);
                e.pos=V(x,y);e.vel=e.vel*(-10.*dt).exp();
                if alert>0.{self.cue(5,0.24,e.pos,1.);}
                if hit>0.{self.damage(V::dir(a),false);}
                if tread>0. && rel.len()<193. && self.crowd<=0.{
                    self.cue(4,0.19,e.pos,1.);self.crowd=0.18+self.rand()*0.08;
                }
            }
            self.men[i]=e;
        }
        self.men.retain(|e|e.dead<3.1);
    }

    fn targets(&self)->[Option<V>;2]{
        let mut ret=[None,None];
        let reach=GUNS[self.slot].6*if self.has(7){1.25}else{1.};
        let mut d=[reach;2];
        let mut check=|v:V|{
            let r=(v-self.p).len();
            if r>=d[1] || (v-self.cam).0.abs()>self.width*0.5+5. || !clear_path(self.p,v){return}
            let k=if r<d[0]{d[1]=d[0];ret[1]=ret[0];0}else{1};
            d[k]=r;ret[k]=Some(v);
        };
        for e in &self.men{if e.dead==0.&&!self.frozen(e.id){check(e.pos)}}
        if let Some(h)=self.hunter.filter(|h|h.dead==0.){check(h.pos)}
        ret
    }
    fn shoot(&mut self,v:V,second:Option<V>){
        let slot=self.slot;let gun=GUNS[slot];
        self.cool=gun.3*if self.has(3){0.8}else{1.};
        self.ammo-=1;
        fire(self.cool);
        let [x,y,..]=with(|r|r.result);
        self.cue(24+slot,if slot==6||slot==7{0.39}else{0.69},self.p,1.);
        self.flock.push(self.p);
        let n=if slot==3{5}else{1};
        for j in 0..n+usize::from(self.has(6)){
            let extra=j==n;
            let to=if extra{second.unwrap_or(v)}else{v}-self.p;
            let offset=if extra&&second.is_none(){0.13}else if !extra&&n==5{(j as f32-2.)*0.148}else{0.};
            let a=to.angle()+offset;
            self.rounds.push(Round{pos:self.p,dir:V::dir(a),muzzle:V(x,y),age:0.,range:to.len().max(1.),
                speed:if slot==7{470.}else{725.},hits:1+self.has(4) as u8+u8::from(slot==7),prev:RIDER,power:gun.5,hot:slot==7});
        }
    }
    fn shots(&mut self,dt:f32){
        let mut rounds=std::mem::take(&mut self.rounds);
        rounds.retain_mut(|b|{
            let end=b.pos+b.dir*(b.speed*dt);
            let mut d=ray(b.pos,end,near_post(b.pos),5.);
            let mut who=None;
            for (i,e) in self.men.iter().enumerate(){
                if e.dead>0.||self.frozen(e.id)||e.id==b.prev{continue}
                let r=ray(b.pos,end,e.pos,13.);
                if r<d{d=r;who=Some(i);}
            }
            if let Some(h)=self.hunter.filter(|h|h.id!=b.prev&&h.dead==0.){
                if ray(b.pos,end,h.pos,27.)<d{who=Some(RIDER);}
            }
            if let Some(i)=who{
                let crit=self.rand()<if self.has(1){0.38}else{0.16};
                if i==RIDER{
                    let mut h=self.hunter.take().unwrap();b.prev=h.id;
                    let mut impact=*b;
                    if crit&&self.has(10){impact.power*=1.5;}
                    h.struck(self,impact,crit);self.hunter=Some(h);
                }else{
                    b.prev=self.men[i].id;self.hit_man(i,*b,crit);
                }
                b.hits-=1;
            }else if d<=1.{return false}
            b.pos=end;b.age+=dt;
            b.hits>0&&b.age<if b.hot{0.32}else{0.68}
        });
        self.rounds=rounds;
    }
    fn effects(&mut self,dt:f32){
        let mut ink=std::mem::take(&mut self.ink);
        ink.retain_mut(|d|{
            d.at=d.at+d.vel*dt;d.z+=d.dz*dt;d.dz-=835.*dt;
            if d.z<=0.{self.stain(d.at,d.size);}
            d.z>0.
        });
        self.ink=ink;
        self.prints.retain_mut(|m|{m.t+=dt;m.t<4.6});
        self.stains.retain_mut(|m|{m.t+=dt;m.t<8.2});
    }
    fn offset(&self)->V{
        let t=self.clock;
        V((t*117.).sin()*5.2+(t*43.).sin()*1.7,(t*94.).cos()*4.1)*self.kick
    }
    fn walk(&mut self,input:V,dt:f32){
        let speed=if self.pony{202.}else{144.}*if self.slot==6{0.83}else{1.}*if self.has(8){1.18}else{1.};
        self.vel=self.vel+(input.unit()*speed-self.vel)*(1.-(-15.*dt).exp());
        let old=self.p;
        self.p=self.p+self.vel*dt;avoid(&mut self.p,14.);
        let moved=(self.p-old).len();
        self.stride+=moved/if self.pony{11.}else{7.4};
        if input!=ZERO{self.dir+=stride::turn(self.dir,input.angle())*(dt*16.).min(1.);}
        self.step-=moved;
        if self.step<=0.&&moved>0.01{
            let pos=self.p-V::dir(self.dir).normal()*(self.stride.cos()*4.);
            self.prints.push(Mark{at:pos,t:0.,size:4.,a:self.dir});
            self.step=if self.pony{27.}else{19.};
            self.cue(if self.pony{14}else{4},if self.pony{0.32}else{0.125},pos,1.);
        }
        self.cam=self.cam+(self.p-V(0.,8.)-self.cam)*(dt*7.5).min(1.);
        let (a,b)=grid(self.p);
        if self.grid!=Some((a,b)){
            self.grid=Some((a,b));reset_posts();
            for i in -1..=1{for j in -3..=3{let v=mast_pos(a+i,b+j);post(v.0,v.1);}}
        }
    }
    fn tick(&mut self,input:V){
        if self.state!=PLAY{return}
        let mut dt=range::STEP;
        if self.chill>0.{self.chill-=dt;dt*=0.21;}
        self.clock+=dt;self.crowd-=dt;
        self.dark=if self.night{1.}else{0.12+0.88*graphite::smooth(4.,17.,self.clock)};
        self.hurt=(self.hurt-dt).max(0.);self.kick=(self.kick-3.4*dt).max(0.);
        self.effects(dt);
        if self.down>0.{
            self.down+=dt;self.rounds.clear();
            if self.eaten || self.frozen(RIDER){
                if let Some(mut h)=self.hunter.take(){
                    if !self.eaten {h.tick(self,dt);}
                    self.hunter=Some(h);
                }
                if self.down>2.86{self.state=LOST;}
            }else{
                if self.down>=0.64 && self.down-dt<0.64{self.stain(self.p,18.);self.cue(3,0.7,self.p,0.92);}
                if self.down>1.48{self.state=LOST;}
            }
            return;
        }
        let walking=input.len()>0.04;
        self.walk(if walking{input}else{ZERO},dt);
        self.safe=(self.safe-dt).max(0.);self.cool=(self.cool-dt).max(0.);
        if self.load>0.{
            self.load=(self.load-dt).max(0.);
            if self.load==0.{self.ammo=self.cap();self.cue(40+self.slot,0.47,self.p,1.);}
        }
        if ((walking && self.ammo*3<=self.cap()*2)||self.ammo==0)&&self.cool<=0.{self.reload();}
        self.timer-=dt;
        if self.timer<=0.&&self.issued<WAVES[self.wave-1]{self.spawn();}
        let targets=self.targets();
        let goal=if walking{self.dir}else{targets[0].map_or(self.aim,|v|(v-self.p).angle())};
        self.aim+=stride::turn(self.aim,goal).clamp(-17.*dt,17.*dt);
        ride(self.p.0,self.p.1,self.aim,dt,self.clock,self.fill(),self.pony,walking,self.safe);
        if let Some(mut h)=self.hunter.take(){
            h.tick(self,dt);
            self.hunter=Some(h);
        }
        self.people(dt);
        if self.down>0.{return}
        if !walking&&self.ammo>0&&self.cool==0.&&self.load==0.&&stride::turn(self.aim,goal).abs()<0.19{
            if let Some(v)=targets[0]{self.shoot(v,targets[1]);}
        }
        self.shots(dt);
        if self.issued==WAVES[self.wave-1]&&!self.men.iter().any(|e|e.dead==0.)&&!self.hunter.is_some_and(|h|h.dead==0.){
            if self.rest==0.{self.cue(10,0.4,self.p,1.)}
            self.rest+=dt;
            if self.rest>1.48{
                if PICKS.contains(&self.wave){self.state=PICK}else{self.next()}
            }
        }
    }
}

