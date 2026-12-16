"""Original black-ink frontier stage plates and the torn-paper title sign."""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

PAPER=249
INK=24
HERE=Path(__file__).resolve().parent
TITLES=['RIVET STATION','KETTLE CREEK','THISTLE GULCH','WINDY CROSSING','THE LAST SALOON','MOON RIDGE','DRY FERRY','SPOOL MILL','BRICK CORRAL','SHEAR CANYON','KEYSTONE MINE','THE COUNTY PRESS']
S=3

class Drawing:
    def __init__(self, seed):
        self.im=Image.new('L',(384*S,224*S),PAPER)
        self.d=ImageDraw.Draw(self.im)
        self.r=random.Random(seed)
    def path(self, points, fill=None, line=INK, width=1.1, close=False, wobble=.46):
        pts=[]
        seq=list(points)+([points[0]] if close or fill is not None else [])
        for (x,y),(u,v) in zip(seq,seq[1:]):
            length=math.hypot(u-x,v-y)
            count=max(1,round(length/8))
            for j in range(count):
                t=j/count
                shift=self.r.uniform(-wobble,wobble) if j else 0
                pts.append((round(S*(x+(u-x)*t+shift*(v-y)/(length or 1))),round(S*(y+(v-y)*t-shift*(u-x)/(length or 1)))))
        pts.append(tuple(round(S*x) for x in seq[-1]))
        if fill is not None:self.d.polygon(pts,fill=fill)
        if line is not None:self.d.line(pts,fill=line,width=max(1,round(width*S)),joint='curve')
    def oval(self,x,y,w,h,fill=None,line=INK,width=1):
        points=[(x+w*(.5+.5*math.cos(a*math.pi/14)),y+h*(.5+.5*math.sin(a*math.pi/14))) for a in range(28)]
        self.path(points,fill,line,width,True,.1)
    def word(self,x,y,word,sz,color=INK,display=False,anchor='mm'):
        font=ImageFont.truetype(str(HERE/'source/fonts'/('Rye-Regular.ttf' if display else 'BarlowCondensed-Bold.ttf')),round(S*sz))
        self.d.text((round(x*S),round(y*S)),word,font=font,fill=color,anchor=anchor)
    def result(self):
        return self.im.resize((384,224),Image.Resampling.LANCZOS).convert('RGBA')

def cloud(p,x,y,size=1):
    pts=[(0,10),(7,8),(10,4),(15,3),(20,4),(23,0),(29,-1),(35,1),(38,5),(42,4),(48,6),(49,8),(55,9),(58,11),(34,11),(20,10),(5,11)]
    p.path([(x+a*size,y+b*size) for a,b in pts],PAPER,70,.9)
    p.path([(x+19*size,y+5*size),(x+23*size,y+4*size),(x+26*size,y+6*size)],line=95,width=.8)

def cactus(p,x,y,s=1,shade=PAPER):
    outline=[(-3,0),(-3,-18),(-8,-19),(-12,-23),(-13,-35),(-11,-37),(-9,-35),(-8,-27),(-6,-25),(-3,-25),(-3,-46),(-1,-50),(2,-50),(4,-46),(4,-31),(7,-33),(8,-40),(10,-41),(12,-39),(11,-29),(8,-25),(4,-24),(4,0)]
    p.path([(x+a*s,y+b*s) for a,b in outline],shade,INK if shade==PAPER else None,1.25)
    if shade==PAPER:
        for a,b in [(1,-37),(-1,-28),(2,-16),(-1,-10),(-11,-30),(9,-37),(0,-48)]:
            p.path([(x+(a-1)*s,y+(b-1)*s),(x+(a+1)*s,y+(b+2)*s)],line=64,width=.65)
        p.path([(x-5*s,y+1),(x,y),(x+8*s,y+1)],width=.8)

def building(p,x,y,w,h,sign,kind='store'):
    top=y-h
    pts=[(x,y),(x,top+11),(x+4,top+10),(x+4,top),(x+w-4,top-1),(x+w-4,top+10),(x+w,top+10),(x+w,y)]
    p.path(pts,239,36,1.3)
    p.path([(x+2,top+12),(x+w-1,top+12)],width=.8)
    p.word(x+w*.5,top+6,sign,8,39)
    p.path([(x-3,top+23),(x+1,top+17),(x+w-2,top+16),(x+w+4,top+22)],238,39)
    for a in (1,w-2):p.path([(x+a,top+23),(x+a-.5,y)],line=50)
    dx=x+w*.55
    p.path([(dx-5,y),(dx-5,y-17),(dx+6,y-17),(dx+6,y)],line=58,width=.9)
    p.path([(x+6,y-17),(x+15,y-17),(x+15,y-8),(x+6,y-8)],fill=210,line=70)
    for off in (5,11):p.path([(x+w-3,y-off),(x+w-8,y-off+.5)],line=111,width=.6)
    if kind=='press':p.path([(x+w-13,top),(x+w-13,top-12),(x+w-8,top-12),(x+w-8,top)],fill=210,line=50)

def windmill(p,x,y,size):
    def pts(a):return [(x+u*size,y+v*size) for u,v in a]
    p.path(pts([(-10,0),(0,-52),(11,0)]),line=62,width=1.2)
    p.path(pts([(-7,-13),(6,-27),(-4,-31),(3,-42)]),line=78,width=.8)
    for n in range(8):
        a=math.pi*n/4+.2
        def blade(r,b):return (math.cos(a+b)*r, -51+math.sin(a+b)*r)
        p.path(pts([blade(3,0),blade(16,-.12),blade(16,.24),blade(6,.26)]),218,64,.75)
    p.oval(x-2*size,y-53*size,4*size,4*size,53,None)

def fence(p,x,y,count,step=16):
    for h in (4,9):
        p.path([(x-1,y-h)]+[(x+j*step,y-h+(j%3-1)) for j in range(1,count)],line=95,width=1)
    for j in range(count):
        xx=x+j*step
        p.path([(xx,y),(xx-1,y-13-j%3),(xx+1,y-15-j%3),(xx+2,y)],fill=211,line=74,width=.8)

def wagon(p,x,y):
    for dx in (8,34):
        p.oval(x+dx-5,y-10,10,10,PAPER)
        p.path([(x+dx-4,y-7),(x+dx+4,y-3)],width=.7)
    p.path([(x,y-17),(x+43,y-18),(x+39,y-9),(x+4,y-9)],fill=225)
    p.path([(x+39,y-11),(x+54,y-8)],width=1.2)
    p.path([(x+4,y-17),(x+6,y-30),(x+12,y-34),(x+29,y-34),(x+35,y-31),(x+38,y-18)],fill=PAPER)
    p.path([(x+29,y-33),(x+32,y-28),(x+33,y-19)],width=.75)
def rock(p,x,y,s=1):
    p.path([(x,y),(x+3*s,y-3*s),(x+8*s,y-4*s),(x+12*s,y-1*s),(x+10*s,y)],fill=235,line=73,width=.85)
def windtree(p,x,y,h):
    p.path([(x-2,y),(x+2,y-h*.46),(x-1,y-h*.65),(x-12,y-h*.76),(x-15,y-h*.9),(x-12,y-h*.85),(x-10,y-h*.91),(x-9,y-h*.8),(x,y-h*.72),(x+5,y-h),(x+7,y-h*.99),(x+5,y-h*.68),(x+12,y-h*.74),(x+15,y-h*.85),(x+16,y-h*.82),(x+14,y-h*.7),(x+4,y-h*.59),(x+4,y)],fill=109,line=None)

def arena(index):
    p=Drawing(1900+index);r=p.r
    horizon=145+(index%3)*3
    # Flat mesas and a darker, low ridge leave a white field behind faces and arms.
    ridge=[(-10,horizon)]
    for x in range(-5,400,27):
        ridge.append((x,horizon-6-r.randrange(1,11)))
    p.path(ridge+[(395,177),(-10,177)],fill=219,line=None)
    for k in range(2):
        x=(-14 if k==0 else 254)+r.randrange(-25,45);w=r.randrange(56,105);h=r.randrange(22,54);y=horizon-5
        p.path([(x-15,y),(x+2,y-4),(x+7,y-8),(x+10,y-h+8),(x+13,y-h+1),(x+w*.54,y-h),(x+w*.63,y-h+3),(x+w*.66,y-h*.43),(x+w*.81,y-h*.41),(x+w*.85,y-7),(x+w+7,y)],fill=209,line=None)
    ridge=[(-5,horizon+4)]+[(x,horizon+2+6*math.sin(x/51+index)) for x in range(0,397,16)]
    p.path(ridge+[(397,182),(-5,182)],fill=180,line=None)
    cloud(p,45+(index*19)%114,51+(index*7)%18,.63+(index%3)*.13)
    cloud(p,229+(index*5)%60,47+(index%4)*5,.50+(index%4)*.08)
    for j in range(3):cactus(p,(index*23+j*127+45)%384,horizon+5,(.20+(j%2)*.11),164)
    y=161
    if index==0:
        building(p,267,y,79,57,'STATION');fence(p,-5,y,6)
        for x in (19,72):
            p.path([(x,y),(x+1,y-58),(x+4,y-59),(x+3,y)],fill=160,line=78)
            p.path([(x-5,y-53),(x+10,y-53)],line=69)
        p.path([(-3,106),(20,107),(48,111),(74,107),(94,108)],line=117,width=.8)
    elif index==1:
        building(p,21,y,65,56,'CANTEEN');windmill(p,320,y,.83);fence(p,329,y,4)
    elif index==2:
        cactus(p,36,y,1.15);cactus(p,55,y,.60);cactus(p,321,y,.84);rock(p,302,y)
    elif index==3:
        windmill(p,49,y,1.36);fence(p,0,y,6);wagon(p,283,y)
    elif index==4:
        building(p,15,y,81,60,'SALOON');building(p,294,y,67,47,'FEED');fence(p,368,y,3)
    elif index==5:
        windtree(p,338,y,62);rock(p,293,y,1.5);cactus(p,48,y,.72)
        p.oval(302,41,15,15,226,None);p.oval(308,38,14,14,PAPER,None)
    elif index==6:
        p.path([(-3,152),(27,148),(72,150),(87,154),(64,156),(39,155),(-2,158)],fill=230,line=83,width=.7);wagon(p,311,y)
        p.path([(34,155),(35,119),(56,120)],line=69,width=2)
        p.path([(39,122),(53,123),(52,135),(39,134)],fill=232);p.word(46,129,'F',7)
    elif index==7:
        building(p,274,y,81,55,'SPOOL MILL',kind='press');windmill(p,56,y,.78)
    elif index==8:
        fence(p,-2,y,7);fence(p,278,y,8)
        p.path([(16,150),(16,113),(76,113),(76,151)],line=62,width=2.4)
        p.path([(20,109),(74,110),(73,118),(20,119)],fill=230);p.word(47,114,'CORRAL',7)
    elif index==9:
        for x,h in [(18,44),(49,30),(324,52),(359,33)]:
            p.path([(x-22,y),(x-4,y-h+4),(x+7,y-h),(x+15,y-h*.60),(x+26,y)],fill=204,line=117,width=.7)
        cactus(p,303,y,.62)
    elif index==10:
        p.path([(0,y),(14,135),(30,123),(48,99),(60,106),(69,125),(88,135),(103,y)],fill=184,line=119)
        p.path([(37,y),(37,140),(58,139),(60,y)],fill=99,line=72)
        p.path([(34,y),(34,136),(61,135),(63,y)],line=54,width=2.2)
        wagon(p,304,y)
    else:
        building(p,279,y,80,61,'COUNTY PRESS',kind='press');fence(p,-3,y,5);cactus(p,81,y,.62)
    ground=[(-5,164)]+[(x,163+1.5*math.sin(x/62+index)+r.uniform(-.6,.6)) for x in range(0,396,11)]
    p.path(ground+[(399,230),(-4,230)],fill=PAPER,line=None)
    p.path(ground,line=45,width=1.23)
    for j in range(47):
        x,y=r.randrange(0,384),r.randrange(168,224)
        if j%11==0:rock(p,x,y,.34+r.random()*.29)
        elif j%5==0:p.path([(x-1,y),(x,y-2),(x+1,y),(x+3,y-1.5)],line=104,width=.8)
        else:p.oval(x,y,.7+r.random()*1.0,.7+r.random(),fill=68+r.randrange(54),line=None)
    return p

def cover():
    p=arena(2)
    # Two ink borders and nail holes give the title a printed, tacked-up edge.
    board=[(86,11),(141,10),(205,12),(297,9),(295,21),(299,22),(296,30),(298,48),(292,49),(298,53),(296,84),(243,86),(181,85),(86,87),(88,73),(84,70),(87,66),(84,43),(89,40),(84,37)]
    p.path([(x+2,y+3) for x,y in board],fill=144,line=None)
    p.path(board,fill=PAPER,line=INK,width=1.5)
    for x,y in [(93,17),(289,16),(94,80),(289,79)]:p.oval(x-1,y-1,2,2,INK,None)
    p.word(192,34,'INK',43,display=True);p.word(192,67,'CIRCUIT',35,display=True)
    p.path([(107,40),(131,40)],line=35,width=.8);p.path([(254,39),(277,39)],line=35,width=.8)
    return p.result()
