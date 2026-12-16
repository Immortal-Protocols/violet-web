// Shared by VioletOS and the interactive phone. Anchor the predator to its feet.
// Its lifted prey belongs to the jaw pose from the moment the claws take hold.
fn monster_art(p:&mut Pen,f:&Fight,e:&range::Enemy,fall:Option<fall::Fall>,age:f32){
    let at=stride::foot_origin(e);
    let lean=(at-f.camera)*0.000073;
    if let Some(mut remnant)=fall{
        remnant.age=age;
        remnant.paint(p,f.style,lean);
        return;
    }
    let mut b=rig::live(e,f.time);
    if let Some(m)=f.meal {
        let hold=fall::bump(m.age,0.,0.24,0.58);
        let bite=m.bite();
        b.head=b.head+b.f*(8.*hold-8.*bite)+P(0.,0.,-14.*hold+12.*bite);
        b.chest=b.chest+b.f*(4.*hold-5.*bite);
        b.open=1.-bite;
    }
    let mesh=rig::skin(&b,lean);
    let mut q=p.at(at.0,at.1,e.scale());
    mesh.shadow_axis(&mut q,b.id,0.,V(0.48,-0.199));
    fall::grounded(&mut q,&b,f.ground,0.);
    action::foe(p,e,&b,&mesh,f.style);
    if let Some(m)=f.meal{m.paint(p,at+b.head.project(mesh.lean)*e.scale());}
}
#[derive(Clone,Copy)]
struct Hunter {
    id:usize,kind:usize,pos:V,vel:V,life:f32,max:f32,wait:f32,wind:f32,dash:f32,
    lock:V,feast:Option<usize>,age:f32,full:f32,dead:f32,land:f32,foot:f32,voice:f32
}
const RIDER:usize=usize::MAX;
impl Hunter {
    fn new(pos:V,kind:usize,wave:usize)->Self{
        let id=with(|r|{
            let f=&mut r.f;
            f.spawn(kind);r.falls.push(None);
            let i=f.foes.len()-1;
            let e=&mut f.foes[i];
            e.p=pos*UNIT-V(0.,range::FEET*e.scale());
            e.dir=(f.hero-e.p).unit();
            e.side=e.dir.side();
            e.motion.begin(pos*UNIT,e.scale(),e.dir,kind,e.id);
            i
        });
        let hp=if wave==1 {14.} else {23.+wave as f32};
        Self{id,kind,pos,vel:ZERO,life:hp,max:hp,wait:0.4,wind:0.,dash:0.,lock:ZERO,
            feast:None,age:0.,full:0.,dead:0.,land:0.,foot:0.,voice:0.}
    }
    fn grab(&mut self,s:&mut Trail,prey:usize){
        self.feast=Some(prey);self.age=0.;self.vel=ZERO;self.dash=0.;self.wind=0.;
        with(|r|{
            let f=&mut r.f;
            let victim=if prey==RIDER{None}else{Some(f.foes[prey])};
            f.meal=Some(hunger::Meal::grab(&f.foes[self.id],victim,f.hero));
        });
        s.cue(18,0.82,self.pos,0.91);
    }
    fn struck(&mut self,s:&mut Trail,b:Round,crit:bool){
        self.life-=b.power*if crit{2.}else{1.};
        let died=self.life<=0.;
        with(|r|{
            let f=&mut r.f;
            let e=&mut f.foes[self.id];
            if died{
                let fall=fall::Fall::start(e,b.dir,f.time,f.ground);
                self.land=fall.contact();r.fallen=Some(fall);
                f.meal=None;e.hp=0.;
            }else{
                e.hp=e.max*self.life/self.max;
                e.hit=1.;e.flare=if crit{0.19}else{0.105};e.critical=crit;
                e.impulse=b.dir;e.fury=1.;
            }
        });
        s.spray(self.pos,b.dir.angle(),if died{32}else{7},died);
        if died{
            if let Some(prey)=self.feast.take(){
                if self.age>=0.438 {s.consume(prey,self.pos)}
            }
            s.stain(self.pos,29.);
            s.cue(22,0.85,self.pos,0.95);s.earned+=18;s.kills+=1;self.dead=0.001;
            s.chill=0.05;
        }else{
            s.cue(19,0.7,self.pos,1.);
            if self.voice<=0.{s.cue(20,0.55,self.pos,1.);self.voice=0.61;}
        }
    }
    fn tick(&mut self,s:&mut Trail,dt:f32){
        if self.dead>0.{
            if self.dead<self.land && self.dead+dt>=self.land{s.cue(23,0.75,self.pos,0.94);}
            self.dead+=dt;return
        }
        let rel=s.p-self.pos;
        let d=rel.len();
        let old=self.pos;
        let mut facing=rel.unit();
        self.voice-=dt;
        self.wait-=dt;
        self.full-=dt;
        if let Some(j)=self.feast{
            let ds=dt*if j==RIDER{0.54}else{0.78};
            self.age+=ds;
            let target=if j==RIDER{s.p}else{s.men.iter().find(|e|e.id==j).unwrap().pos};
            facing=(target-self.pos).unit();
            if self.age<0.36 {self.pos=self.pos+(target-self.pos)*(ds*1.98);}
            for (i,b) in [0.438,0.706,0.963].into_iter().enumerate(){
                if self.age>=b && self.age-ds<b {
                    let jaw=self.pos+facing*18.;
                    s.spray(jaw,facing.angle()+if i==1{2.6}else{0.},14,true);
                    s.stain(jaw,10.+4.*i as f32);
                    s.cue(21,0.81,jaw,1.-i as f32*0.06);
                    s.kick=if j==RIDER{0.48}else{0.16};
                }
            }
            if self.age>=1.22{
                self.feast=None;self.full=2.8;self.wait=0.51;
                if j==RIDER{s.eaten=true;}else{s.consume(j,self.pos);}
                with(|r|r.f.meal=None);
            }
        }else if s.down==0.{
            if self.wind>0.{
                facing=self.lock;
                self.wind=(self.wind-dt).max(0.);
                if self.wind==0.{self.dash=0.34;self.wait=1.28;}
            }else if self.dash>0.{
                facing=self.lock;
                self.dash=(self.dash-dt).max(0.);
                self.pos=self.pos+facing*((self.dash*9.24).sin()*dt*414.);
                if (s.p-self.pos).len()<36. && s.safe<=0. && clear_path(self.pos,s.p){
                    s.damage(facing,true);self.dash=0.;self.wait=1.05;
                    if s.hp==0{self.grab(s,RIDER)}
                }
            }else{
                // Short opportunistic detours. A survivor can shoot the hunter
                // before its first bite to free a grabbed runner.
                let other=if self.full<=0. && d>58. && d<270.{
                    s.men.iter().filter(|a|a.dead==0. && (a.pos-self.pos).len()<134. &&
                        (a.pos-s.cam).0.abs()<s.width*0.38 && (a.pos-s.cam).1.abs()<340.
                        && clear_path(self.pos,a.pos))
                        .min_by(|a,b|(a.pos-self.pos).len().total_cmp(&(b.pos-self.pos).len()))
                        .map(|a|(a.id,a.pos))
                }else{None};
                let to=other.map_or(rel,|(_,p)|p-self.pos);
                let gap=to.len();
                facing=to.unit();
                if let Some((id,_))=other.filter(|_|gap<56. && (self.pos-s.cam).0.abs()<s.width*0.38){
                    self.grab(s,id)
                }else if other.is_none() && d<105. && self.wait<=0. && clear_path(self.pos,s.p) {
                    self.wind=if self.kind==8 {0.51}else{0.43};
                    self.lock=facing;
                    s.cue(18,0.89,self.pos,if self.kind==8{0.88}else{1.06});
                }else{
                    let path=if !clear_path(self.pos,self.pos+facing*47.){(facing.normal()*1.8+facing).unit()}else{facing};
                    let speed=if d>202.{206.}else if other.is_some(){151.}else if self.wait>0. && d<95.{26.}else{90.+34.*(1.-self.life/self.max)};
                    self.vel=self.vel+(path*speed-self.vel)*(dt*11.);
                    self.pos=self.pos+self.vel*dt;
                }
            }
        }
        avoid(&mut self.pos,17.);
        let dist=(self.pos-old).len();
        self.foot-=dist;
        if self.foot<0. && d<330.{
            s.cue(17,0.44*(1.-d/405.),self.pos,if self.kind==8{0.91}else{1.1});
            self.foot=17.;
        }
        with(|r|{
            let f=&mut r.f;
            if let Some(m)=f.meal.as_mut(){m.age=self.age;}
            let e=&mut f.foes[self.id];
            e.vel=(self.pos-old)*(UNIT/dt);
            e.p=self.pos*UNIT-V(0.,range::FEET*e.scale());
            e.dir=facing;e.side=e.dir.side();
            e.step=(dist/dt/100.).min(1.);
            e.cycle+=dist*0.129+dt*1.4;
            e.charge=if self.kind==8{0.51}else{0.43};
            e.wind=self.wind;e.dash=self.dash;e.travel=0.;
            e.hit=(e.hit-dt*3.5).max(0.);e.flare=(e.flare-dt).max(0.);e.fury=(e.fury-dt).max(0.);
            stride::advance(e,dt,&mut f.traces,&f.terrain);
        });
    }
}

