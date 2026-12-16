
// VioletOS uses the device framebuffer directly. It shares the field coordinates,
// input actions, actor poses, menus, simulation and mixer with the Violet demo.
#[derive(Clone,Copy)]
enum Layer{Man(Runner),Kid,Beast(Hunter),Pole(V),Corn(V,u32)}
#[derive(Default)]
struct Prairie{
    atlas:land::Atlas,
    mask:Vec<u8>,
    birds:Vec<(V,f32)>
}
fn tone(c:u32,n:u32)->u32 {
    let r=((c>>16)&255)*n/256;
    let g=((c>>8)&255)*n/256;
    let b=(c&255)*n/256;
    0xff000000|(r<<16)|(g<<8)|b
}
impl Prairie {
    fn light(&mut self,c:&mut Canvas,s:&Trail,at:V){
        // Precompute the uneven falloff and follow the rider inside the frame.
        if self.mask.is_empty(){
            for y in -508..508{
                for x in -508..508{
                    let v=V(x as f32,y as f32*0.85);
                    let u=v.angle();
                    let d=v.len()*0.5+3.7*(5.*u).sin()+1.7*(13.*u).cos()+0.8*(21.*u).sin();
                    let edge=graphite::smooth(123.,212.,d);
                    self.mask.push((210.*edge+22.*graphite::smooth(170.,310.,d)) as u8);
                }
            }
        }
        let dark=(s.dark*256.) as u32;
        for (y,row) in c.px.chunks_exact_mut(720).enumerate(){
            let iy=(y as i32-at.1 as i32+508).clamp(0,1015) as usize*1016;
            let ix=(508.-at.0).clamp(0.,296.) as usize;
            let shade=&self.mask[iy+ix..iy+ix+720];
            for (col,&m) in row.iter_mut().zip(shade){
                *col=tone(*col,256-((dark*m as u32)>>8));
            }
        }
    }
    fn paint(&mut self,c:&mut Canvas,s:&Trail,r:&Ride){
        let f=&r.f;
        let offset=V(360.,800.)+(s.offset()-s.cam)*2.;
        self.atlas.blit(c,1,f.t.seed^31337,-offset.0.round() as i32,-offset.1.round() as i32);
        let (a,b)=grid(s.cam);
        let mut layers=vec![];
        let mut poles=vec![];
        let mut root=Pen::new(c);
        let mut paper=root.at(offset.0,offset.1,2.);
        let p=&mut paper;
        for i in a-1..=a+1{
            for j in b-2..=b+3{
                let v=mast_pos(i,j);
                if (v.0-s.cam.0).abs()<268. && (v.1-s.cam.1).abs()<638.{
                    p.poly(&[(v.0-5.,v.1),(v.0+4.,v.1),(v.0+90.,v.1+34.),(v.0+89.,v.1+39.)],0xff717176,0.,0);
                    layers.push((v.1,Layer::Pole(v)));poles.push((v,mast_pos(i,j+1)));
                }
                let seed=((i+3122)*8275+(j+101)*3105) as u32;
                let x=i as f32*536.+114.+(j as f32*2.2+i as f32*1.7).sin()*75.;
                let y=j as f32*284.-215.+((j*4+i)as f32).cos()*24.;
                for k in 0..8{
                    let row=V(x+ink::rnd(seed+k)*12.,y+25.*k as f32+ink::rnd(seed+37+k)*8.);
                    let d=row+V(60.,-18.)-s.cam;
                    if d.0.abs()<297.&&d.1.abs()<506.{
                        layers.push((row.1,Layer::Corn(row,seed+4099*k)));
                    }
                }
            }
        }
        for m in &s.prints{
            let mut q=p.pose(m.at.0,m.at.1,1.,1.,m.a);
            q.oval(0.,0.,4.5,1.6,land::tint(0xff49494b,(m.t*17.) as i32),0.,0);
        }
        for m in &s.stains{
            let size=m.size*(1.18-0.38*(-6.*m.t).exp());
            let mut q=p.pose(m.at.0,m.at.1,size,size,m.a);
            let ink=if m.t<5.{0xff691824}else{let a=((m.t-5.)*40.) as u32;0xff691824+(a/2<<16)+(a<<8)+a};
            q.oval(0.,0.,1.,0.44,ink,0.,0);
            if size>8.{
                for j in 0..26{
                    let u=j as f32*3.48+m.a;
                    let v=V::dir(u)*(0.67+0.66*(j as f32*13.+m.a*15.).sin());
                    let k=0.12+0.08*(j as f32*46.).cos();
                    q.oval(v.0,v.1*0.49,k*1.7,k,ink,0.,0);
                    if j%3==1{q.l(0.,0.,v.0*1.33,v.1*0.61,0.054,ink);}
                }
            }
        }
        self.light(c,s,offset+s.p*2.);
        let mut root=Pen::new(c);
        let mut field=root.at(offset.0,offset.1,ZOOM);
        let q=&mut field;
        let feeding=s.frozen(RIDER);
        let age=s.hunter.map_or(0.,|h|h.age);
        if !s.eaten && (!feeding||age<0.15){layers.push((s.p.1,Layer::Kid))}
        for &e in &s.men{
            if (s.frozen(e.id)&&age>=0.15)||(e.pos-s.cam).0.abs()>259.||(e.pos-s.cam).1.abs()>494.{continue}
            layers.push((e.pos.1,Layer::Man(e)));
        }
        if let Some(h)=s.hunter.filter(|h|h.dead<3.1){layers.push((h.pos.1+if h.feast.is_some(){42.}else{0.},Layer::Beast(h)))}
        layers.sort_by(|a,b|a.0.total_cmp(&b.0));
        for (_,l) in layers{
            match l{
                Layer::Pole(v)=>{
                    let at=v*UNIT;
                    let bend=5.*(v.0*0.06).cos()+2.25*(s.clock*2.04+v.0*0.0075).sin();
                    if (s.p.0-v.0).abs()<19. && v.1>s.p.1 && v.1-s.p.1<168.{continue}
                    homestead::standing(q,at,f.camera,405.,bend);
                    let tip=at-V(0.,358.);
                    q.l(tip.0,tip.1+65.,tip.0+52.,tip.1+61.,5.,INK);
                    q.l(tip.0+52.,tip.1+61.,tip.0+58.,tip.1+86.,5.,INK);
                    q.dot(tip.0+58.,tip.1+86.,8.,WHITE);
                    if !self.birds.iter().any(|(a,_)|*a==v){
                        for j in -1..=1{q.oval(tip.0+24.*j as f32,tip.1-8.,10.,6.,INK,0.,0);}
                    }
                }
                Layer::Corn(row,key)=>{
                    let v=row+V(60.,-18.)-s.p;
                    if v.len()>66. || row.1<s.p.1-9. {homestead::row(q,f,row*UNIT,1.,key);}
                }
                Layer::Kid=>{
                    let down=s.down>0.&&!feeding;
                    if f.horse.aboard(){f.horse.shadow(q);f.horse.paint(q,f.time);}
                    else if !down{boots::cast(q,f,f.hand());}
                    if down{boots::down(q,f)}else{action::hero(q,f)}
                }
                Layer::Man(m)=>{
                    let e=&f.foes[m.id];let at=e.p+BOOTS;
                    if let Some((fig,push,crit))=r.falls[m.id]{
                        fig.fall(m.dead,push).shadow(q,at,f.ground,0.);
                        fig.paint(q,at,Some((m.dead,push,crit)),0.);
                    }else if (s.p-m.pos).len()<204. || s.dark<0.8 {
                        let fig=tread::Figure::live(e,f.time);
                        fig.shadow(q,at,f.ground,0.);
                        posse::draw(q,e,&fig);
                    }
                }
                Layer::Beast(h)=>monster_art(q,f,&f.foes[h.id],r.fallen,h.dead),
            }
        }
        let mut paper=root.at(offset.0,offset.1,2.);
        let p=&mut paper;
        for (v,b) in poles{
            for j in -1..=1{
                let at=|t:f32|v+(b-v)*t+V(j as f32*17.+t*(1.-t)*61.,-146.+t*(1.-t)*83.);
                for k in 0..10{
                    let x=at(k as f32/10.);let y=at((k+1) as f32/10.);
                    p.l(x.0,x.1,y.0,y.1,0.8,0xff202024)
                }
            }
        }
        self.birds.retain(|(_,t)|s.clock-t<15.);
        for &(v,t) in &self.birds{
            let u=s.clock-t;
            if u>3.{continue}
            for j in -1..=1{
                let x=v.0+j as f32*(12.+u*61.);
                let y=v.1-145.-u*(52.+12.*j as f32);
                let h=((u*14.)+j as f32).sin()*7.;
                p.l(x-9.,y-h,x,y,2.,INK);p.l(x,y,x+8.,y-h,2.,INK);
            }
        }
        for b in &s.rounds{
            let u=(b.age*b.speed/b.range).min(1.);
            let v=b.pos+b.muzzle*(1.-u)-V(0.,28.*u);
            let tail=v-b.dir*(b.age*b.speed*0.46).min(25.);
            p.l(v.0,v.1,tail.0,tail.1,if b.hot{5.4}else{2.4},WHITE);p.dot(v.0,v.1,2.,WHITE);
        }
        for d in &s.ink{
            let a=d.at-V(0.,d.z);let tail=a-(d.vel-V(0.,d.dz))*0.038;
            p.l(a.0,a.1,tail.0,tail.1,d.size,0xff781221);
        }
        if s.hurt>0.{
            for y in 0..1600{c.blend_span8(y,0,720,0xff6e0814,(s.hurt*173.) as u8);}
        }
        if s.down>0.{
            let fade=((s.down-if feeding||s.eaten{2.34}else{1.05})/0.42).clamp(0.,1.);
            if fade>0.{for y in 0..1600{c.blend_span8(y,0,720,INK,(255.*fade) as u8);}}
            return;
        }
        for y in 0..219{
            let a=(255.-y as f32*1.17).max(0.) as u8;
            c.blend_span8(y,0,720,INK,a);c.blend_span8(1599-y,0,720,INK,a);
        }
        let mut q=Pen::new(c);let p=&mut q;p.script=true;
        for j in 0..5{action::heart(&mut p.at(46.+38.*j as f32,98.,0.74),j<s.hp);}
        label(p,351.,100.,25.,190.,GUNS[s.slot].0,WHITE);
        p.stroke("453 97 459 103 466 97 M 666 84 666 112 M 680 84 680 112",4.,WHITE);
        label(p,571.,100.,28.,110.,&format!("$ {}",s.earned),WHITE);
        if let Some(h)=s.hunter.filter(|h|h.dead==0.){
            label(p,360.,193.,30.,410.,book::NAMES[h.kind],WHITE);
            p.l(210.,221.,510.,221.,3.,0xff555559);
            p.l(210.,221.,210.+300.*h.life/h.max,221.,4.,WHITE);
        }
        let gap=(344./(s.cap()-1) as f32).min(24.);
        for i in 0..s.cap(){
            let x=360.+gap*(i as f32-(s.cap()-1) as f32*0.5);
            p.l(x-3.,1508.,x+3.,1480.,5.1_f32.min(gap*0.56),if i<s.shown(){WHITE}else{0xff69696a});
        }
        if s.load>0.{
            let n=(s.cap() as f32*gap*0.52).max(90.);
            p.l(360.-n,1530.,360.+n,1530.,3.,0xff57575a);
            p.l(360.-n,1530.,360.-n+2.*n*s.fill(),1530.,4.,WHITE);
        }
    }
}

fn device_sound(n:Note)->range::Cue{
    use range::Cue::*;
    let Note(id,_,x,_)=n;let pan=(x*100.) as i8;
    match id{
        1=>Human(pan,false),2=>Rupture(true,pan),3=>Land(pan,true),4=>Tread(pan,29,1),
        5=>Cry(pan,5),8=>Tap,9=>Damage,10=>Clear,11=>Gift,12=>Death,13=>Nicker,14=>Hoof(0),
        15=>Crit(pan),16=>Boss,17=>Claws(pan,52,8),18=>Snarl(pan,8),19=>Hit(pan),20=>Voice(pan,8,1),
        21=>Gulp,22=>Voice(pan,8,2),23=>Groundfall,24..=31=>Shot(book::RACK[id-24]),
        32..=39=>Handle(book::RACK[id-32],(GUNS[id-32].4*1000.) as u16),
        40..=47=>Settle(book::RACK[id-40]),_=>Click
    }
}
impl Prairie {
    fn frame(&mut self,c:&mut Canvas,s:&mut Trail,pressed:u8,t:f32,best:i32,on:bool){
        if s.state!=PLAY{s.panel(c,pressed,t,best,on);return}
        for at in s.flock.drain(..){
            let (x,y)=grid(at);
            for j in -1..=1{
                let pos=mast_pos(x,y+j);
                if (pos-at).len()<204. && !self.birds.iter().any(|(a,_)|*a==pos){self.birds.push((pos,s.clock));}
            }
        }
        with(|r|{
            r.f.dead=s.down;
            self.paint(c,s,r);
        });
    }
}
#[cfg(not(target_os="macos"))]
fn main()->std::io::Result<()>{
    use violet::device::*;
    use std::time::{Instant,Duration,UNIX_EPOCH,SystemTime};
    let mut screen=Screen::open()?;
    let events=events()?;
    let mut canvas=screen.canvas();
    let mut s=Trail::default();
    let mut prairie=Prairie::default();
    let radio=sound::Radio::start();
    let mut gesture=None;
    let mut held=0;
    let mut input=ZERO;
    let mut active=true;
    let mut next=Instant::now();let mut prev=next;
    let start=next;let mut acc=0.;
    let file="/data/moonhunt";
    let old=std::fs::read_to_string(file).unwrap_or_default();
    let mut args=old.split_whitespace();
    let mut best=args.next().and_then(|v|v.parse::<i32>().ok()).unwrap_or(0);
    let mut on=args.next()!=Some("0");
    loop {
        let timeout=if active{next.saturating_duration_since(Instant::now())}else{Duration::from_secs(60)};
        let event=match events.recv_timeout(timeout){
            Ok(v)=>Some(v),
            Err(std::sync::mpsc::RecvTimeoutError::Timeout)=>None,
            Err(_)=>break,
        };
        let mut touched=false;
        for e in event.into_iter().chain(events.try_iter().take(64)){
            if e.kind==LIFECYCLE{
                match e.value{
                    QUIT=>return Ok(()),
                    FOCUS_GAINED=>{active=true;prev=Instant::now();touched=true;}
                    FOCUS_LOST=>{active=false;radio.set(0);input=ZERO;gesture=None;held=0;if s.state==PLAY{s.state=PAUSE;}}
                    LOW_MEMORY=>prairie=Prairie::default(),
                    _=>()
                }
            }else if active{
                let v=V(e.x as f32,e.y as f32)*0.5;
                match e.kind{
                    TOUCH_DOWN=>{gesture=Some(v);held=s.touch(v.0,v.1);touched=true;}
                    TOUCH_MOVE=>if let Some(a)=gesture{
                        if s.state==PLAY && (held==0||held==REFILL){
                            let d=v-a;
                            if d.len()>44.{gesture=Some(v-d.unit()*44.);}
                            input=if d.len()>6.{held=0;d.unit()}else{ZERO};
                        }
                    },
                    TOUCH_UP=>{
                        if gesture.is_some() && s.touch(v.0,v.1)==held{
                            if held==SOUND{on=!on;let _=std::fs::write(file,format!("{} {}",best,on as u8));}
                            else{
                                if held==START_RIDE{prairie.birds.clear();}
                                s.command(held,SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_nanos() as u32);
                            }
                        }
                        gesture=None;input=ZERO;held=0;touched=true;
                    }
                    _=>()
                }
            }
        }
        if !active||(!touched&&Instant::now()<next){continue}
        let now=Instant::now();
        if s.state==PLAY{
            acc+=now.duration_since(prev).as_secs_f32().min(0.1);
            while acc>=range::STEP{s.tick(input);acc-=range::STEP;}
            if s.state!=PLAY{
                input=ZERO;held=0;gesture=None;
                if matches!(s.state,LOST|WON)&&s.earned>best{
                    best=s.earned;let _=std::fs::write(file,format!("{} {}",best,on as u8));
                }
            }
        }else{acc=0.;}
        prev=now;
        radio.set(if !on||matches!(s.state,PAUSE|RACK){0}else if s.state!=PLAY{1}else if s.dark>0.7{4}else{2});
        for note in s.sounds.drain(..){
            if note.0==9{violet::haptic("warning")}
            if on{radio.play(device_sound(note));}
        }
        prairie.frame(&mut canvas,&mut s,held,now.duration_since(start).as_secs_f32(),best,on);
        screen.show_all(&canvas);
        next=now+Duration::from_micros(if s.state==PLAY{16666}else{50000});
    }
    Ok(())
}
#[cfg(target_os="macos")]
fn main(){
    let mut c=Canvas::new(720,1600);
    let mut prairie=Prairie::default();
    let mut s=Trail::default();
    let capture=|p:&mut Prairie,s:&mut Trail,c:&mut Canvas,k:&str|{
        p.frame(c,s,0,0.62,0,true);
        let mut data=Vec::new();
        for v in &c.px{data.extend_from_slice(&v.to_le_bytes());}
        std::fs::write(format!("build/device/{k}.bgra"),data).unwrap();
    };
    capture(&mut prairie,&mut s,&mut c,"cover");
    s.command(s.touch(245.,568.),0);
    s.command(s.touch(180.,663.),0);
    assert!(s.night);
    for j in 0..2100{
        s.tick(ZERO);for n in s.sounds.drain(..){let _=device_sound(n);}
        if j==330{capture(&mut prairie,&mut s,&mut c,"night");}
        if s.state==PICK{break;}
    }
    assert_eq!(s.state,PICK);
    capture(&mut prairie,&mut s,&mut c,"pick");
    s.command(s.touch(180.,245.),1);
    assert!(s.has(0));
    for i in 0..8{
        s.command(s.touch(180.,49.),1);
        assert_eq!(s.state,RACK);
        s.command(20+i,1);assert_eq!(s.slot,i as usize);
        s.tick(ZERO);
        prairie.frame(&mut c,&mut s,0,1.,0,true);
    }
    println!("Device renderer passed: night, boss, perk and all eight slots");
}
