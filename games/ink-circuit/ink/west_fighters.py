"""Original frontier flipbook cast. All distances are in playfield pixels.

The same pen drawings supply unlettered portraits and the heads of the cels.
Facing and mirroring are handled by the game, so our drawing always faces right.
"""
from PIL import Image, ImageDraw
import math

INK = (23, 23, 23, 255)
WHITE = (255, 255, 255, 255)
PAPER = (249, 249, 249, 255)
AXIS = (82, 123)
SAMPLE = 3
# Body height, head width and head height. Wide and lanky silhouettes retain
# their thinner line weights just as they would on a hand-drawn model sheet.
CAST = {
    'ryu': (1, 1, 1), 'honda': (.97, 1.19, .96), 'blanka': (.96, .98, .96),
    'guile': (1.04, .97, 1), 'ken': (1.01, .95, 1.01), 'chunli': (1, .97, .99),
    'zangief': (1.09, 1.15, 1.04), 'dhalsim': (1.08, .91, 1.02),
    'balrog': (1.03, 1.12, .94), 'vega': (1.05, .96, 1.02),
    'sagat': (1.09, 1.13, 1.04), 'bison': (1.04, .99, .99), 'nib': (.97, 1, 1),
}
ALIASES = {'hadoken':'cast','sonicboom':'cast','tiger':'cast','lowtiger':'cast','yogafire':'cast','yogaflame':'cast','shoryuken':'upper','rushupper':'upper','tigerupper':'upper','tatsu':'spin','flashkick':'spin','spinningbird':'spin','scissor':'spin','lightninglegs':'flurry','hundredhands':'handstorm','headbutt':'dash','rollingattack':'ball','clawroll':'ball','crusher':'dash','walldive':'dash','rush':'dash','lariat':'whirl','piledriver':'throw','electricity':'shock'}

def mix(a,b,t):
    return tuple(x+(y-x)*t for x,y in zip(a,b))

class Pen:
    def __init__(self, image, origin, scale=1, aspect=1):
        self.d = ImageDraw.Draw(image)
        self.ox, self.oy = origin
        self.s, self.aspect = scale, aspect

    def pixel(self, xy):
        x,y = xy
        return (round((self.ox + x*self.s*self.aspect)*SAMPLE), round((self.oy + y*self.s)*SAMPLE))

    def mark(self, points, w=1.35, fill=None, outline=INK, curve=False):
        """A mildly rounded ink path with pen-end caps; filled contours close."""
        vertices = list(points)
        if fill is not None and vertices[-1] != vertices[0]:
            vertices.append(vertices[0])
        if curve and len(vertices)>2:
            sampled=[]
            for i,(a,b) in enumerate(zip(vertices,vertices[1:])):
                p=vertices[i-1] if i else (vertices[-2] if fill is not None else a)
                q=vertices[i+2] if i+2<len(vertices) else (vertices[1] if fill is not None else b)
                for t in (0,.25,.5,.75):
                    sampled.append(tuple(.5*(2*x+(-v+y)*t+(2*v-5*x+4*y-z)*t*t+(-v+3*x-3*y+z)*t*t*t) for v,x,y,z in zip(p,a,b,q)))
            vertices=sampled+[vertices[-1]]
        pts=[self.pixel(p) for p in vertices]
        if fill is not None:self.d.polygon(pts,fill=fill)
        if outline is None:return
        width=max(1,round(w*self.s*SAMPLE));self.d.line(pts,fill=outline,width=width,joint='curve')
        if fill is None and width>=3:
            r=(width-1)/2
            for x,y in (pts[0],pts[-1]):self.d.ellipse((x-r,y-r,x+r,y+r),fill=outline)

    def ellipse(self,x,y,rx,ry,fill=WHITE,w=1.36):
        pts=[(x+rx*math.cos(a*math.pi/10),y+ry*math.sin(a*math.pi/10)) for a in range(20)]
        self.mark(pts,w,fill)

    def dot(self,x,y,r=.9):
        a,b=self.pixel((x-r,y-r));c,d=self.pixel((x+r,y+r));self.d.ellipse((a,b,c,d),fill=INK)


def joints(id,pose,n,count):
 wave=(0,1,2,1,0)[n]
 H=(-4,-35); K0=(-16,-19);F0=(-22,-1);K1=(11,-21);F1=(18,-1)
 S=(0,-59);E0=(-11,-46);A0=(8,-59);E1=(15,-46);A1=(23,-61)
 lift=0;headTilt=0; action=ALIASES.get(pose,pose)
 if action=='idle':
  H=(-4,-34-wave);S=(n%2,-58-wave);E0=(-10,-47-wave);A0=(5,-61-wave);E1=(15,-47-wave);A1=(24+n%2,-62-wave)
 elif action=='walk':
  walk=(-1,-.4,.55,1,.25)[n];H=(-3,-35-wave);S=(1,-59-wave)
  K0=(-8-8*walk,-20+4*walk);F0=(-3-20*walk,-1-min(0,walk)*-6)
  K1=(8+9*walk,-21-3*walk);F1=(1+21*walk,-1-max(0,walk)*5);A0=(8-walk*3,-61);A1=(22+walk*4,-59)
 elif action=='crouch' or action.startswith('c_'):
  H=(-7,-18);K0=(-21,-9);K1=(13,-16);F0=(-25,-1);F1=(20,-1)
  S=(-3,-38);E0=(-14,-30);A0=(3,-39);E1=(10,-25);A1=(20,-38)
 elif action=='jump' or action.startswith('j_'):
  H=(-4,-34);S=(0,-59);K0=(-16,-23);F0=(-9,-12);K1=(15,-35);F1=(16,-19);E0=(-16,-55);A0=(-7,-69);E1=(18,-56);A1=(18,-71)
 if action=='block':
  H=(-7,-32);S=(-7,-55);E0=(-13,-45);A0=(0,-67);E1=(13,-48);A1=(8,-73);headTilt=-4
 if action=='hit' or action=='ko':
  S=(-11-wave*2,-58+wave);H=(-2,-33);E0=(-22,-54);A0=(-23,-65);E1=(12,-48);A1=(22,-53);K1=(16,-18);F1=(27,-3);headTilt=-4
 if action=='win':
  S=(0,-63-wave);H=(0,-36);E0=(-15,-70-wave);A0=(-19,-82-wave);E1=(13,-73-wave);A1=(14,-91-wave);F0=(-18,-1);F1=(14,-1)
 if action=='throw':
  S=(7,-58);H=(-1,-32);E0=(-6,-49);A0=(12+wave*3,-55-wave*4);E1=(16,-60);A1=(24+wave*3,-63-wave*6)
 isP=action.endswith(('lp','mp','hp')) or action in ('cast','upper','dash','handstorm','whirl')
 isK=action.endswith(('lk','mk','hk')) or action in ('spin','flurry')
 ext=(0,.32,1,.76,0)[n] if count==5 else 0
 if isP:
  length=28 if action.endswith('lp') else 37 if action.endswith('mp') else 46
  if id=='dhalsim' and action.endswith('hp'):length=81
  floor=S[1]+(9 if action.startswith('c_') else 0)
  S=(S[0]+ext*7,S[1]);H=(H[0]+ext*3,H[1]);E1=mix(E1,(length*.55,floor+2),ext);A1=mix(A1,(length+7,floor-1),ext)
  if action in ('cast','handstorm'):E0=mix(E0,(length*.42,floor+4),ext);A0=mix(A0,(length+2,floor+6),ext)
  elif action=='upper':E1=mix(E1,(19,-76),ext);A1=mix(A1,(17,-95),ext);K1=mix(K1,(18,-34),ext);F1=mix(F1,(19,-19),ext);S=(S[0],S[1]-5*ext)
  elif action=='whirl':A0=mix(A0,(-48,-52),ext);E0=mix(E0,(-25,-50),ext)
  elif action=='dash':S=(S[0]+10*ext,S[1]+3*ext);F0=mix(F0,(-34,-7),ext)
 if isK:
  length=33 if action.endswith('lk') else 43 if action.endswith('mk') else 53
  if id=='dhalsim' and action.endswith('hk'):length=86
  if action.startswith('c_'):top=-6
  elif action=='spin':top=-64
  else:top=-31 if action.endswith('lk') else -48 if action.endswith('mk') else -60
  K1=mix(K1,(length*.56,top-6),ext);F1=mix(F1,(length,top),ext);S=(S[0]-7*ext,S[1]+3*ext);H=(H[0]+6*ext,H[1]);A1=mix(A1,(14,-61),ext)
 if action in ('idle','walk'):
  # Establish a distinct resting silhouette while preserving strike contacts.
  if id=='honda':
   H=(H[0]-1,H[1]+4);S=(S[0]+2,S[1]+4);K0=(K0[0]-5,K0[1]);K1=(K1[0]+5,K1[1])
   E0=(-17,-39-wave);A0=(-6,-48-wave);E1=(18,-44);A1=(29,-48-wave)
  if id=='zangief':
   S=(S[0]+2,S[1]+2);K0=(K0[0]-4,K0[1]);E0=(-21,-47);A0=(-12,-55-wave);E1=(20,-47);A1=(29,-55-wave)
  if id=='blanka':
   if action!='crouch':H=(-7,-26);S=(5,-44-wave)
   E0=(-8,-31);A0=(-3,-25);E1=(18,-34-wave);A1=(31,-38);K0=(-23,-12);F0=(-27,-1)
  if id=='dhalsim':
   E0=(-16,-43);A0=(-17,-57-wave);E1=(14,-46-wave);A1=(25,-55);S=(-1,-65-wave)
  if id=='bison':
   E0=(-16,-37);A0=(-22,-48);E1=(15,-51-wave);A1=(28,-60-wave);S=(0,-64-wave)
  if id=='chunli':E0=(-14,-42);A0=(-17,-53-wave);E1=(14,-50);A1=(24,-60-wave);S=(-2,-56-wave)
  if id=='vega':E0=(-18,-49-wave);A0=(-10,-40-wave);E1=(19,-49);A1=(33,-58-wave)
  if id=='sagat':E0=(-16,-50);A0=(-7,-64-wave);E1=(18,-54);A1=(24,-70-wave)
  if id=='guile':E0=(-12,-42);A0=(-8,-36);E1=(16,-52);A1=(25,-57-wave)
  if id=='nib':E0=(-15,-45);A0=(-7,-56-wave)
 if action=='shock':
  E0=(-18,-54+wave);A0=(-24,-66-wave);E1=(19,-54+wave);A1=(25,-68-wave)
 if action=='ball':H=(-5,-35);S=(-1,-54);K0=(-13,-38);F0=(0,-24);K1=(13,-43);F1=(8,-25);E0=(-14,-40);A0=(0,-41);E1=(15,-39);A1=(8,-44)
 return H,K0,F0,K1,F1,S,E0,A0,E1,A1,headTilt


def head(p, who, emotion='idle', boil=0):
    """Every face is drawn with a different ink silhouette and three face marks."""
    draw=p.mark
    def stroke(*vertices,w=1.25):draw(vertices,w,curve=True)
    def shape(*vertices,color=WHITE,w=1.35):draw(vertices,w,color,curve=True)
    def dark(*vertices):draw(vertices,.85,INK,curve=True)
    # Hair hanging behind the head is laid in first, preserving the white face.
    if who=='ryu':
        dark((-8,-6),(-12,-10),(-16,-8),(-16,-3),(-13,0),(-14,5),(-11,2),(-9,3))
    elif who=='chunli':
        dark((-9,-8),(-14,-9),(-18,-4),(-17,2),(-18,8),(-20,10),(-15,10),(-11,6),(-10,-1))
    elif who=='vega':
        dark((-8,-8),(-11,-4),(-13,12),(-8,13),(-6,1),(7,-2),(9,11),(13,11),(12,-4),(9,-10))
    # A slightly lopsided oval avoids the tracing-template look. The boil moves
    # only the top-left/cheek by a fraction of a pixel, never the eye spacing.
    shift=(0,.34,-.24,.16,-.15)[boil%5]
    shape((-10.7,-3),(-8.8+shift,-9.3),(-2.8,-12),(4.9,-11.1),(9.6,-7.6),
          (11,-1.2),(10.25+shift,5.3),(6.1,10.1),(.3,11.2),(-6.4,9.4),(-10.2,4.8))
    if who=='ryu':
        dark((-10,-1),(-11,-7),(-9,-12),(-4,-15),(1,-13),(4,-15),(8,-12),(9,-9),
             (4,-8),(0,-7),(-2,-4),(-6,-5),(-7,0),(-9,2))
        stroke((-10,-8),(-4,-9),(6,-10),w=2.2)
        p.ellipse(-1.8,-9.6,3,2.6);p.ellipse(5.6,-10.2,3.1,2.5)
        stroke((-.9,-11),(-2.1,-9.6),w=.7);stroke((6.5,-11.5),(5.4,-10.1),w=.7)
    elif who=='honda':
        shape((-11,-6),(-12,-11),(-16,-16),(-13,-20),(-9,-20),(-7,-23),(-3,-24),
              (1,-22),(7,-23),(12,-20),(12,-17),(15,-16),(14,-12),(10,-9),(10,-5))
        stroke((-11,-10),(-4,-9.4),(3,-9.8),(10,-9.5),w=1)
        stroke((-7,-19),(-7.5,-16),w=.8);stroke((6,-19),(4.5,-15.5),w=.8)
    elif who=='blanka':
        draw([(-11,0),(-15,-3),(-12,-6),(-19,-9),(-12,-10),(-16,-15),(-8,-13),
              (-9,-18),(-3,-14),(-1,-20),(2,-14),(8,-17),(7,-12),(13,-13),
              (9,-8),(12,-7),(6,-6),(3,-8),(0,-6),(-3,-8),(-7,-4)],1.3,WHITE)
        stroke((-10,-11),(-7,-10),(-5,-10.4),w=.8)
        stroke((7.5,5),(14,4),(17.5,1),w=1);stroke((15.3,3),(16.7,4.2),w=.7)
    elif who=='guile':
        shape((-10,-4),(-12,-8),(-9,-13),(-4,-15.5),(2,-15),(7,-13.5),(9,-8),(15,-7),
              (18,-5.4),(13,-4.5),(6,-5),(1,-6),(-7,-3))
        stroke((-9,-5.5),(-3,-8.2),(3,-8.6),(9,-8),w=1)
        stroke((-5,-13),(-6,-10),w=.9)
    elif who=='ken':
        dark((-10,0),(-11,-7),(-15,-10),(-9,-9),(-14,-17),(-5,-13),(-7,-21),
             (-.5,-15),(2,-19),(4,-13),(9,-16),(9,-9),(7,-6),(-2,-7),(-8,-2))
        shape((-10,-6),(-5,-7),(7,-7.5),(9,-6),(8,-4.8),(0,-5),(-8,-3.3),w=1)
        draw([(-10,-5),(-13,-4),(-17,-1),(-13,-1),(-17,3),(-12,.5),(-9,-3)],1,WHITE)
    elif who=='chunli':
        dark((-11,-2),(-10,-10),(-5,-14),(0,-14.5),(5,-13),(9,-10),(10,-6),
             (6,-7),(3,-8),(0,-8),(-4,-4),(-8,-2),(-9,1))
        p.ellipse(.2,.3,3.1,3.1,WHITE,.9);p.ellipse(7.8,-.1,2.9,3,WHITE,.9)
        stroke((3.3,.1),(4.8,-.7),w=.9);stroke((-2.9,-.1),(-7,-.9),w=.9)
    elif who=='zangief':
        shape((-11,-5),(-11,-10),(-8,-14.1),(-3,-16.5),(3,-16),(8,-13),(10,-9),(10,-6))
        shape((-12,-7),(-6,-9),(5,-9),(10,-8),(10,-5.2),(2,-5.7),(-7,-5),(-11,-4))
        stroke((-6,-13),(-7,-11.2),w=.85);stroke((1,-14),(1,-12),w=.8)
        dark((-10,1),(-8.2,3),(-6.8,3.4),(-5.2,5),(-2,6),(0,4.6),(2.6,4),
             (4.8,4.8),(7,4.3),(10,2.5),(9.5,6.5),(6.5,11),(.4,14),(-6,11.4),(-10,6))
    elif who=='dhalsim':
        shape((-11,-8),(-10,-11),(-8,-16),(-5,-18),(1,-18.5),(6,-16.5),(8,-11),
              (11,-9),(14,-9),(13,-7),(4,-6),(-6,-6),(-13,-7),(-14,-8))
        stroke((-8,-10),(0,-9.4),(8,-10),w=1)
        stroke((-11,2),(-12,2.7),(-13,1.2),w=1);p.ellipse(-14,2,1.7,2.7,WHITE,.9)
        stroke((-7,6),(-6,8.3),(-.5,9.2),w=1)
    elif who=='balrog':
        dark((-10,-2),(-11,-10),(-9,-14),(-7,-12.9),(-5,-14.5),(-2,-13.8),
             (0,-15),(3,-13.6),(7,-14),(10,-12),(9,-6.2),(2,-7),(-6,-7),(-7,-2.2))
        dark((-3,0),(-1.5,-1.3),(.6,-1),(1.2,1),(.2,2.8),(-1.7,2.8),(-3,1.7))
    elif who=='vega':
        dark((-10,-4),(-10,-10),(-4,-15),(2,-14.5),(8,-12),(11,-8),(11,-6),
             (6,-7.6),(1,-7),(-1.5,-3),(-5,0),(-7,2),(-7,1))
        stroke((-9,-8),(-6,-10),(-3,-11),w=.7)
    elif who=='sagat':
        shape((-11,-5),(-12,-8),(-8,-13),(-4,-14),(4,-15),(9,-11),(11,-7),(9,-5),(3,-6),(-6,-5))
        shape((-8,-7),(-9,-11),(-7,-14),(-5,-15),(-2,-13),(-1,-8),w=1)
        p.ellipse(-5,-11,2,2,WHITE,.9)
        stroke((7,2.7),(5.6,4.7),(7.8,4.6),(6.8,7),w=.8)
    elif who=='bison':
        shape((-10,-8),(-10.5,-14),(-9.5,-25),(-5,-25.6),(3,-26),(7,-25.1),(9,-7))
        dark((-10,-11.5),(-4,-11),(7.9,-12),(8.4,-8),(-1,-7.6),(-10,-8))
        stroke((-15,-7.7),(-9,-7.2),(-2,-7.3),(9,-8),(14,-9),w=1.5)
        # Hand-drawn stitched cross-hatch patches on Vellum's tall frontier top hat.
        stroke((-8,-16.5),(-3.5,-17),(-4,-13),(-8.2,-13),w=.7)
        stroke((-7.4,-16.5),(-5.5,-13.2),w=.6);stroke((-5.6,-16.8),(-4,-13.4),w=.6);stroke((-8,-14.8),(-3.8,-15),w=.6)
        stroke((1.5,-23.5),(5.8,-23.8),(5.4,-19.8),(1.2,-20.2),w=.7)
        stroke((2.2,-23.5),(4.8,-20),w=.6);stroke((1.4,-21.7),(5.6,-22),w=.6)
        for x,y in [(-6,-22),(-4,-22),(-6.5,-20),(4,-16),(3,-14.5)]:p.dot(x,y,.65)
    elif who=='nib':
        shape((-11,-6),(-10,-11),(-9,-18),(-7,-20),(-4,-18.5),(-1,-16),(1,-15.5),
              (5,-19),(7,-20),(8.6,-17.4),(10,-7))
        # Solid black cowboy hatband.
        dark((-10.2,-9.8),(-4,-9.5),(4,-9.3),(9.6,-10),(10.1,-6.8),(3,-6.3),(-4,-6.5),(-10.8,-6.2))
        stroke((-18,-10),(-16,-7),(-11,-5.7),(-4,-6.2),(3,-6),(12,-6.6),(16,-8.1),(18,-10.6),w=1.65)
    # Expressions deliberately stay dry even at full extension.
    if emotion in ('hit','ko'):
        stroke((-1.7,.1),(-.4,-.5),(1,.2),w=1);stroke((5.2,-.4),(6.7,-1),(7.8,-.2),w=1)
        stroke((.3,6),(2.4,4.9),(5.6,5.6),w=1.1)
    else:
        if who!='balrog':p.dot(.2,-.05,.85)
        p.dot(6.6,-.45,.85)
        if who in ('honda','bison','sagat'):
            stroke((-1.4,-2.7),(.8,-3.6),w=.8);stroke((5.6,-3.8),(7.4,-2.8),w=.8)
        if who=='zangief':p.mark([(1.1,5.9),(3.8,5.9),(5.8,5.4)],.62,outline=WHITE,curve=True)
        elif who=='honda':dark((-1,5),(0,3.6),(2.4,3.5),(4,4.6),(6.6,3.4),(8,4.7),(5.6,5.7),(3.8,5.4),(2,5.9))
        elif who in ('nib','balrog','vega','bison'):stroke((-.8,6.5),(1.7,5.0),(4.6,4.9),(6.6,5.9),w=1.05)
        elif who in ('guile','blanka','sagat'):stroke((1.3,5.4),(4.2,5.4),(6,5.8),w=1)
        else:stroke((.5,5.6),(3,5.7),(6,4.8),w=1.05)


def finish(page, size):
    image=page.resize(size,Image.Resampling.LANCZOS)
    # A short alpha ramp is sufficient for these ink strokes; discard faint
    # resampling fringes so a transparent texel cannot enlarge the cel box.
    ramp=[0 if i<17 else min(255,round(i/17)*17) for i in range(256)]
    image.putalpha(image.getchannel('A').point(ramp))
    return image


def fighter(id, pose, n, count=4):
    """Return a transparent 208×142 animation cel, with ground registration."""
    body,head_w,head_h=CAST[id]
    H,K0,F0,K1,F1,S,E0,A0,E1,A1,tilt=joints(id,pose,n,count)
    action=ALIASES.get(pose,pose);wob=(0,.48,-.38,.2,-.12)[n]
    ext=(0,.32,1,.76,0)[n] if count==5 else 0
    if action=='dash' and id in ('honda','bison','vega'):
        # A head-first dive has its own silhouette while the wrist still lands
        # at the same collision mark as the other rushing moves.
        H=mix(H,(-10,-45),ext);S=mix(S,(17,-52),ext)
        K0=mix(K0,(-22,-37),ext);F0=mix(F0,(-37,-31),ext)
        K1=mix(K1,(-14,-29),ext);F1=mix(F1,(-28,-22),ext)
    if action=='spin' and id=='chunli':
        # Orbit cartwheels into the kick with her head under the leg line.
        S=mix(S,(-9,-30),ext);H=mix(H,(3,-55),ext)
        K0=mix(K0,(-13,-54),ext);F0=mix(F0,(-35,-53),ext)
        E0=mix(E0,(-17,-22),ext);A0=mix(A0,(-19,-14),ext)
        E1=mix(E1,(0,-21),ext);A1=mix(A1,(2,-12),ext)
    cx,cy=H;sx,sy=S
    page=Image.new('RGBA',(208*SAMPLE,142*SAMPLE));p=Pen(page,AXIS)
    def vertical(q):return (q[0],q[1]*body)
    def limb(points,seed=0,width=1.65):
        # Keep the endpoints at the gameplay joints. Place a subpixel wrist kink
        # along each stroke, with a stable phase shared by the mirrored version.
        drawn=[]
        for j,(start,end) in enumerate(zip(points,points[1:])):
            dx,dy=end[0]-start[0],end[1]-start[1];length=math.hypot(dx,dy) or 1
            amt=wob+(.37 if (j+seed)%2 else -.31)
            drawn.extend((vertical(start),vertical(((start[0]+end[0])*.5+amt*dy/length,(start[1]+end[1])*.5-amt*dx/length))))
        drawn.append(vertical(points[-1]));p.mark(drawn,width)
    def glove(loc):
        x,y=vertical(loc);p.mark([(x-3.1,y+1),(x-3.3,y-2),(x-1.2,y-4),(x+1.5,y-3.6),
            (x+3.3,y-2),(x+3.3,y+.7),(x+1,y+2.3),(x-.2,y+2.7),(x-2,y+2.5)],1.25,WHITE,curve=True)
    def hand(elbow,at):
        if id=='balrog':glove(at)
        elif id=='dhalsim':
            x,y=vertical(elbow);p.ellipse(x,y,1.35,1.35,WHITE,.85)
    # Separate the resting arms from the torso. The far hand can hang down
    # during idle whereas contact poses still land at their exact strike reach.
    if action=='idle':
        if id in ('ryu','ken','nib'):
            E0=(sx-8,sy+12);A0=(sx-9+wob,sy+20);E1=(sx+11,sy+12);A1=(sx+17,sy+7+wob)
        elif id=='honda':E0=(sx-13,sy+9);A0=(sx-9,sy+17);E1=(sx+13,sy+8);A1=(sx+21,sy+7+wob)
    limb([H,K0,F0],0);limb([S,E0,A0],1);hand(E0,A0)
    limb([H,K1,F1],1);limb([H,S],0,1.8)
    hx=sx+2.2+tilt;hy=sy*body-12.2*head_h
    hp=Pen(page,(AXIS[0]+hx,AXIS[1]+hy),head_h,head_w/head_h)
    if action=='spin' and id=='chunli' and ext>=.7:
        # Rotate the same drawing around the shoulder like a hinged paper cel.
        head_plate=Image.new('RGBA',page.size);head(Pen(head_plate,(AXIS[0]+hx,AXIS[1]+hy),head_h,head_w/head_h),id,action,n)
        pivot=((AXIS[0]+sx)*SAMPLE,(AXIS[1]+sy*body)*SAMPLE)
        page.alpha_composite(head_plate.rotate(180,center=pivot))
    else:head(hp,id,action,n)
    if id in ('ryu','nib'):
        y=sy*body;p.mark([(sx-3,y-.2),(sx+3.2,y+.4),(sx+.1,y+4.9),(sx-1.5,y+2),
                          (sx-8.8,y+5+wob),(sx-5.7,y+1.8),(sx-9,y+1)],.95,INK if id=='ryu' else WHITE)
    elif id=='guile':
        limb([(sx-1,sy+1),(cx+3,cy-1)],1,.8);x,y=vertical((cx+2,cy));p.mark([(x-2,y-3),(x+3.4,y-2),(x+3,y+1.4),(x-2.4,y+1)],.85,WHITE)
    elif id=='dhalsim':
        x,y=vertical(H);p.ellipse(x,y,1.55,1.55,WHITE,.85)
    elif id=='bison':
        y=sy*body;p.mark([(sx-3,y-.2),(sx,y+1.4),(sx+3,y-.2),(sx+2.7,y+3.4),(sx,y+2.2),(sx-3,y+3.8)],.8,INK)
    limb([S,E1,A1],0);hand(E1,A1)
    if action=='shock':
        for side in (-1,1):
            p.mark([vertical((sx+side*16,sy-15)),vertical((sx+side*(20+wob),sy-7)),vertical((sx+side*17,sy-8)),vertical((sx+side*22,sy))],1.1)
    im=finish(page,(208,142))
    if action=='ko' and n>0:
        angle=(0,25,58,84,90)[n];rot=im.rotate(angle,Image.Resampling.BICUBIC,center=(AXIS[0],AXIS[1]-36))
        bounds=rot.getbbox();im=Image.new('RGBA',im.size)
        if bounds:
            cut=rot.crop(bounds);im.alpha_composite(cut,(AXIS[0]-cut.width//2,AXIS[1]-cut.height))
    return im,AXIS


def portrait(id):
    """A square paper portrait using the exact hat and face from the fight cel."""
    _,head_w,head_h=CAST[id];scale=2.17 if id not in ('honda','bison','nib') else 2.03
    page=Image.new('RGBA',(112*SAMPLE,112*SAMPLE),PAPER)
    center=(56,63 if id not in ('bison','honda') else 66)
    p=Pen(page,center,scale*head_h,head_w/head_h)
    p.mark([(0,10.7),(-.9,18),(-.2,26),(-.6,30)],1.44)
    p.mark([(-.65,17),(-4.4,21.5),(-8,28)],1.35)
    p.mark([(-.65,17),(4.2,21.2),(8.5,26.2)],1.35)
    head(p,id)
    if id in ('nib','ryu'):
        p.mark([(-3,11),(3,11.4),(.1,15.8),(-1.8,13),(-8.2,15),(-6.1,12.5),(-9.1,12.1)],1,INK if id=='ryu' else WHITE)
    if id=='bison':p.mark([(-3,12),(0,13.6),(3,12),(2.8,15.6),(0,14),(-3.2,15.7)],1,INK)
    return finish(page,(112,112))
