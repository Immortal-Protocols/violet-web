
// Browser bridge. The original actor code stays in the Outlands modules.
// One WebAssembly instance owns one ride. Browser coordinates are boot contacts.
use crate::{range::{Fight,V,ZERO,ZOOM}, graphite::P, plant::BOOTS, ink::Pen};
use std::cell::RefCell;
use violet::Canvas;
const UNIT:f32=2./ZOOM;
fn foot(x:f32,y:f32)->V { V(x,y)*UNIT }
struct Sheet { black:Canvas, white:Canvas, anchor:V }
impl Sheet {
    fn new(w:usize,h:usize,base:f32)->Self {
        Self{black:Canvas::new(w,h),white:Canvas::new(w,h),anchor:V(w as f32/2.,base)}
    }
    // Draw on both backgrounds so the original anti-aliasing, fading ink and
    // hand-painted wash can be composited on any patch of the browser field.
    fn capture(&mut self, at:V, draw:impl Fn(&mut Pen)) -> *const u32 {
        let v=self.anchor-at*ZOOM;
        for (layer,bg) in [(&mut self.black,0xff000000),(&mut self.white,0xffffffff)] {
            layer.px.fill(bg);
            draw(&mut Pen::new(layer).at(v.0,v.1,ZOOM));
        }
        for (col,&w) in self.black.px.iter_mut().zip(self.white.px.iter()) {
            let b=*col;
            if b==0xff000000 && w==0xffffffff {*col=0; continue;}
            if b==w && (b&0xff)==((b>>8)&255) && (b&0xff)==((b>>16)&255){continue;}
            let alpha=255-((w>>8)&255).saturating_sub((b>>8)&255);
            let channel=|shift:u32| ((((b>>shift)&255)*255+alpha/2)/alpha.max(1)).min(255);
            let l=(channel(16)+2*channel(8)+channel(0))>>2;
            *col=if channel(16)>channel(8)+38 {
               channel(16)|(channel(8)<<8)|(channel(0)<<16)|(alpha<<24)
            }else{ l*0x10101|(alpha<<24) };
        }
        self.black.px.as_ptr()
    }
}
struct Ride {
    f:Fight,
    beast:Option<Sheet>, fallen:Option<fall::Fall>, people:Sheet, kid:Sheet, row:Sheet, mast:Sheet, tile:Canvas,
    result:[f32;6],
    falls:Vec<Option<(tread::Figure,P,bool)>>,
}
thread_local!{ static RIDE:RefCell<Option<Ride>>=const {RefCell::new(None)}; }
fn with<T>(call:impl FnOnce(&mut Ride)->T)->T{
    RIDE.with(|v| call(v.borrow_mut().as_mut().unwrap()))
}
#[no_mangle]
pub fn begin(seed:u32){
    let mut ticket=book::Save::default().fresh(seed);
    ticket.gun=book::RACK[0];
    let mut f=Fight::new(ticket);
    f.hero=ZERO-BOOTS;
    f.camera=f.hero;
    f.flash_age=9.;
    f.ground=1;
    f.aim=V::dir(0.25);
    f.boots.step(ZERO,range::STEP);
    RIDE.with(|v|*v.borrow_mut()=Some(Ride{
        f, beast:None, fallen:None, people:Sheet::new(272,288,171.),kid:Sheet::new(432,404,261.),
        row:Sheet::new(392,208,179.), mast:Sheet::new(208,448,412.),
        tile:Canvas::new(384,384),result:[0.;6], falls:vec![],
    }));
}
#[no_mangle]
pub fn reset_posts(){with(|r|r.f.terrain.reset_posts())}
#[no_mangle]
pub fn post(x:f32,y:f32){with(|r|r.f.terrain.post(foot(x,y)-BOOTS))}
#[no_mangle]
pub fn enter(x:f32,y:f32,role:u8)->usize {
    with(|r|{
        let f=&mut r.f;
        f.turned(role);
        let i=f.foes.len()-1;
        let e=&mut f.foes[i];
        e.p=foot(x,y)-BOOTS;
        e.dir=(f.hero-e.p).unit();
        e.side=e.dir.side();
        e.soles.advance(e.p+BOOTS,range::STEP,role,e.id,e.dir);
        r.falls.push(None);
        i
    })
}
#[no_mangle]
pub fn ride(x:f32,y:f32,angle:f32,dt:f32,t:f32,spin:f32,mounted:bool,walking:bool,safe:f32){
    with(|r|{
        let f=&mut r.f;
        let at=foot(x,y);
        let delta=at-BOOTS-f.hero;
        f.time=t; f.velocity=delta*(1./dt); f.hero=at-BOOTS; f.camera=f.hero;
        f.aim=V::dir(angle); f.grip=f.hand();
        f.run=(f.run+if walking {14.*dt} else {-19.*dt}).clamp(0.,1.);
        f.gait+=delta.len()*0.081;
        f.safe=safe; f.t.hp=5;
        f.recoil=(f.recoil-6.9*dt).max(0.);
        f.hurt=(f.hurt-1.88*dt).max(0.);
        f.reload=if spin>0. {(1.-spin)*f.g.reload}else{0.};
        f.flash_age+=dt;
        f.acting.advance(dt,f.aim.1);
        f.boots.step(at,dt);
        if mounted {
            if !f.horse.mounted { f.horse=horse::Horse::new(at); f.horse.mounted=true; }
            f.horse.high=(f.horse.high+dt*3.9).min(1.);
            f.horse.advance(at,dt,&mut f.cues,false);
        } else {f.horse.high=0.; f.horse.mounted=false;}
        f.traces.clear(); f.cues.clear(); f.fx.clear();
        f.boot_wait=(f.boot_wait-dt).max(0.);
    })
}
#[no_mangle]
pub fn fire(gap:f32)->*const f32{
    with(|r|{
        let f=&mut r.f;
        f.fired+=1;
        f.acting.weapon=f.t.gun;
        f.acting.fire(f.rider,gap);
        f.acting.offhand=f.fired%2==0;
        f.recoil=1.; f.flash_age=0.;
        let side=f.hand();
        let v=f.aim;
        let a=v.1.atan2(v.0*side);
        let (x,y)=cast::grasp(f.t.gun,a);
        let (sx,sy)=cast::socket(f.t.gun,a);
        let lift=if f.horse.aboard(){f.horse.rider_offset()}else{ZERO};
        let tip=(lift-BOOTS+(V(side*(x+1.),y-16.)+v*(sx+3.)+v.normal()*(side*(sy-3.)))*boots::SIZE)*(1./UNIT);
        r.result[0]=tip.0; r.result[1]=tip.1;
        r.result.as_ptr()
    })
}
#[no_mangle]
pub fn chase(i:usize,x:f32,y:f32,dt:f32,pace:f32)->*const f32{
    with(|r|{
        let f=&mut r.f;
        let mut e=f.foes[i];
        e.p=foot(x,y)-BOOTS;
        e.hit=(e.hit-dt*2.65).max(0.);
        e.flare=(e.flare-dt).max(0.);
        e.stagger=(e.stagger-dt).max(0.);
        let wind=e.wind;
        let hp=f.t.hp;
        let n=f.traces.len();
        let step=if e.stagger>0.{dt*0.25}else{dt};
        f.shamble(&mut e,dt,step,pace);
        f.foes[i]=e;
        let to=(e.p+BOOTS)*(1./UNIT);
        r.result=[to.0,to.1, e.dir.angle(), (wind==0. && e.wind>0.) as u8 as f32,
                  (f.t.hp<hp) as u8 as f32,(n<f.traces.len()) as u8 as f32];
        r.result.as_ptr()
    })
}
#[no_mangle]
pub fn strike(i:usize,a:f32,crit:bool,life:f32)->f32{
    with(|r|{
        let e=&mut r.f.foes[i];
        if life<=0. {
            let fig=tread::Figure::live(e,r.f.time);
            let mut push=P::ground(V::dir(a)).unit();
            if push.0.abs()<0.4 {
                push=(push+P(if e.id%2==0{-0.51}else{0.51},0.,0.)).unit();
            }
            r.falls[i]=Some((fig,push,crit));
            e.outlaw=0; // Ignore the grounded pose in shamble separation.
            e.hp=0.;
            return fig.contact();
        }
        e.hp=e.max*life;
        e.flare=if crit{0.226}else{0.153};
        e.hit=1.;
        e.critical=crit;
        e.stagger=0.14;
        0.
    })
}
#[no_mangle]
pub fn frame(i:i32,age:f32)->*const u32 {
    with(|r|{
        let f=&mut r.f;
        if i == -2 {
            let e=f.foes.iter().find(|e|e.k>=7).unwrap();
            let pos=stride::foot_origin(e);
            let sheet=r.beast.get_or_insert_with(||Sheet::new(664,664,395.));
            return sheet.capture(pos,|p|monster_art(p,f,e,r.fallen,age));
        }
        if i<0 {
            f.dead=age;
            return r.kid.capture(f.hero+BOOTS,|p|{
                if f.horse.aboard(){f.horse.shadow(p); f.horse.paint(p,f.time);}
                else if age==0.{boots::cast(p,f,f.hand());}
                if age>0. {boots::down(p,f)}else{action::hero(p,f)}
            });
        }
        let e=&f.foes[i as usize];
        let at=e.p+BOOTS;
        if let Some((a,push,crit))=r.falls[i as usize] {
            let fallen=a.fall(age,push);
            r.people.capture(at,|p|{
                fallen.shadow(p,at,f.ground,0.);
                a.paint(p,at,Some((age,push,crit)),0.);
            })
        }else{
            let a=tread::Figure::live(e,f.time);
            r.people.capture(at,|p|{
                a.shadow(p,at,f.ground,0.);
                posse::draw(p,e,&a);
            })
        }
    })
}


// Outlands' own title plate and lettering. The browser build omits the spectre
// call in dusk::still, leaving the moon, moving charcoal, scarf and lantern.
thread_local! {static COVER:RefCell<Option<(Canvas,Canvas)>>=const {RefCell::new(None)};}
#[no_mangle]
pub fn cover(time:f32,down:bool)->*const u32{
    COVER.with(|slot|{
        let mut state=slot.borrow_mut();
        let (bg,out)=state.get_or_insert_with(||{
            let mut c=Canvas::new(720,1600);
            dusk::plate(&mut c,0);
            let mut p=Pen::new(&mut c);
            p.left(45.,120.,23.,403.,"DEAD RUN",etching::PAPER);
            (c,Canvas::new(720,1600))
        });
        out.px.copy_from_slice(&bg.px);
        let mut q=Pen::new(out);
        q.script=true; q.etch=1+(((time*6.) as u32%5) as u8);
        for n in [0.,1.] {
            cinder::title(&mut q,360.+1.6*n,230.-0.5*n,580.,101.,"HIGH MOON",etching::PAPER,time+0.22*n);
        }
        dusk::still(&mut q,time);
        let mut b=q.at(360.,1326.,if down{0.955}else{1.});
        etching::button(&mut b,570.,116.);
        b.text(0.,1.,47.,386.,"RIDE OUT",etching::BLACK,0.,1.68);
        for v in out.px.iter_mut() {
            let l=(((*v>>16)&255)+2*((*v>>8)&255)+(*v&255))>>2;
            *v=0xff000000 | l*0x10101;
        }
        out.px.as_ptr()
    })
}

#[no_mangle]
pub fn dirt_tile(i:i32,j:i32)->*const u32 {
    with(|r|{
        let ox=i*384;
        let oy=j*384;
        let seed=r.f.t.seed^31337;
        let c=&mut r.tile;
        land::tone(c,r.f.ground,ox,oy,seed);
        let mut p=Pen::new(c);
        land::relief(&mut p.at(-ox as f32,-oy as f32,1.),r.f.ground,ox,oy,seed);
        for v in c.px.iter_mut(){
            let l=(((*v>>16)&255)+2*((*v>>8)&255)+(*v&255))>>2;
            *v=0xff000000|l*0x10101;
        }
        c.px.as_ptr()
    })
}
#[no_mangle]
pub fn corn(x:f32,y:f32,seed:u32)->*const u32 {
    with(|r|{
        let a=foot(x,y);
        let f=&r.f;
        r.row.capture(a+V(147.,0.),|p|homestead::row(p,f,a,1.,seed))
    })
}
#[no_mangle]
pub fn mast(x:f32,y:f32,height:f32,bend:f32)->*const u32 {
    with(|r|{
        let at=foot(x,y);
        r.mast.capture(at,|p|homestead::standing(p,at,r.f.camera,height,bend))
    })
}
