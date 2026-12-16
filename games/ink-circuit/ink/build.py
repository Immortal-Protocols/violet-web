"""Bake the Ink Circuit pen-drawn roster, frontier stages, signs and effects."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import base64,io,json,math,struct,zlib
from west_fighters import CAST,ALIASES,fighter,portrait
SPECIALS={'ryu':['hadoken','shoryuken','tatsu'],'ken':['hadoken','shoryuken','tatsu'],'nib':['hadoken','shoryuken','tatsu'],'honda':['hundredhands','headbutt'],'blanka':['rollingattack','electricity'],'guile':['sonicboom','flashkick'],'chunli':['lightninglegs','spinningbird'],'zangief':['piledriver','lariat'],'dhalsim':['yogafire','yogaflame'],'balrog':['rush','rushupper'],'vega':['walldive','clawroll'],'sagat':['tiger','lowtiger','tigerupper'],'bison':['scissor','crusher']}
from frontier import arena,cover
P=Path(__file__).resolve().parent
IMG=P/'source'; OUT=P/'review'
INK='#181818'; PAPER='#f9f9f9'
assets={};frames={};fonts={}
def js(obj):return json.dumps(obj,separators=(',',':'))
def font(sz,heavy=False):return ImageFont.truetype(str(IMG/'fonts'/('Rye-Regular.ttf' if heavy else 'BarlowCondensed-Bold.ttf')),sz)
def asset(key,im,ncolor=96):
 # Preserve antialiased pen lines in an indexed neutral palette identical on both players.
 im=im.convert('RGBA')
 alpha=im.getchannel('A')
 if alpha.getextrema()[0]<255:
  luma=im.convert('L').point([round(i/17)*17 for i in range(256)])
  alpha=alpha.point([round(i/17)*17 for i in range(256)])
  luma.paste(0,mask=alpha.point(lambda a:255 if a==0 else 0))
 else:
  luma=im.convert('L').point([round(i/4)*4 if i<254 else 255 for i in range(256)])
 assets[key]=Image.merge('RGBA',(luma,luma,luma,alpha))
def titlepage():asset('cover',cover())
def fighters():
 for id in CAST:
  actions=['idle','walk','crouch','jump','block','hit','ko','win','throw']+[p+k for p in ('','c_','j_') for k in ('lp','mp','hp','lk','mk','hk')]+list(dict.fromkeys(ALIASES[s] for s in SPECIALS[id]))
  acts={};allcel=[];offset={};unique={}
  for pose in actions:
   count=2 if pose in ('crouch','block','hit') else 4 if pose in ('idle','jump','win') else 5
   seq=[]
   for n in range(count):
    im,axis=fighter(id,pose,n,count)
    box=im.getbbox();sp=im.crop(box);ax=axis[0]-box[0];ay=axis[1]-box[1]
    key=(sp.size,sp.tobytes(),ax,ay)
    if key not in unique:unique[key]=len(allcel);allcel.append((sp,ax,ay))
    seq.append(unique[key])
   acts[pose]=seq
  # Integer rectangles are packed tightly without ever scaling gameplay art.
  rects=[None]*len(allcel);x=y=rh=0;ordered=sorted(range(len(allcel)),key=lambda i:-allcel[i][0].height)
  for i in ordered:
   sp,ax,ay=allcel[i]
   if x+sp.width>624:x=0;y+=rh;rh=0
   rects[i]=[x,y,sp.width,sp.height,ax,ay];x+=sp.width;rh=max(rh,sp.height)
  sheet=Image.new('RGBA',(624,y+rh))
  for i,(sp,_,_) in enumerate(allcel):sheet.alpha_composite(sp,tuple(rects[i][:2]))
  asset('fighters_'+id,sheet,256)
  frames[id]=[acts,rects]
def lettering():
 chars="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?./-:+' "
 for style,sz,col,heavy in [('small',10,PAPER,False),('dark',10,INK,False),('mid',17,PAPER,False),('big',30,PAPER,True),('title',25,INK,True),('western',17,INK,True),('print',15,INK,False)]:
  f=font(sz,heavy);adv=[max(2,round(f.getlength(c)))+1 for c in chars]
  height=sz+4; im=Image.new('RGBA',(sum(adv),height));d=ImageDraw.Draw(im);x=0;cells={}
  for c,w in zip(chars,adv):
   d.text((x,1),c,font=f,fill=col,anchor='la');cells[c]=[x,w];x+=w
  asset('font_'+style,im,64);fonts[style]=[height,cells]
def embellishments():
 for name in ['bolt','splash','star','guard','spark','rocket','barrel','drum']:
  for frame in range(3):
   w,h=(126,68) if name=='rocket' else (55,55) if name in ('barrel','drum') else (55,37)
   im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im);x=w//2;y=h//2;phase=frame
   if name in ('bolt','splash','star','spark','guard'):
    color={'bolt':PAPER,'splash':'#aaaaaa','star':PAPER,'spark':PAPER,'guard':'#cccccc'}[name]
    if name in ('guard','spark'):
     pts=[]
     for k in range(16):
      a=k*math.pi/8;radius=(13+frame*2) if k%2==0 else (4+frame)
      pts.append((x+int(math.cos(a)*radius*1.3),y+int(math.sin(a)*radius)))
     d.polygon(pts,fill=color,outline=INK,width=2);d.line((x-3,y+6,x+4,y-5),fill=INK,width=2)
    else:
     d.polygon([(3,y+6),(9,y),(3,y-3),(20,y-4),(13,y-8),(27,y-8),(30,y-12),(44,y-8),(51,y-2),(47,y+6),(35,y+12),(17,y+9),(20,y+6)],fill=color,outline=INK,width=2)
     d.arc((27,y-8,47,y+8),-80,130,fill=PAPER,width=3);d.line((5+frame,y+13,17+frame,y+10),fill=INK,width=2)
   elif name=='rocket':
    # A stagecoach and its progressively broken canopy.
    for x in (25,99):
     d.ellipse((x-10,39,x+10,59),fill=PAPER,outline=INK,width=2)
     for angle in range(0,360,45):
      a=math.radians(angle);d.line((x,49,x+8*math.cos(a),49+8*math.sin(a)),fill=INK)
    d.polygon([(13,32),(21,20),(41,23),(46,32),(79,32),(88,26),(110,30),(106,44),(21,46)], fill=PAPER,outline=INK,width=2)
    d.polygon([(39,30),(39,12),(45,7),(77,7),(83,13),(82,30)],fill=PAPER,outline=INK,width=2)
    d.rectangle((45,14,57,25),outline=INK);d.rectangle((64,14,76,25),outline=INK)
    d.line((105,36,123,32),fill=INK,width=2)
    if frame:d.line((47,8,53,12,48,18,57,26),fill=INK,width=2)
    if frame==2:d.rectangle((66,5,81,21),fill=(0,0,0,0))
   else:
    d.rounded_rectangle((10,8,45,49),6,fill=PAPER,outline=INK,width=2)
    d.ellipse((10,4,45,17),fill=PAPER,outline=INK,width=2)
    for x in (15,26,39):d.line((x,17,x+1,42),fill='#888888')
    for y in (19,40):d.line((11,y,43,y+1),fill=INK,width=3)
    if frame:d.line((15,12,26,20,19,24,25,36),fill=INK,width=2)
   asset(name+str(frame),im,256)
def backdrops():
 for i,id in enumerate(list(CAST)[:12]):asset('stage_'+id,arena(i).result())
 for id in CAST:asset('face_'+id,portrait(id))
def encode():
 streams=[];refs={};sizes={}
 for i,(key,im) in enumerate(assets.items()):
  # Transparent cells can store arbitrary RGB; zero them before indexing.
  colors=im.getcolors(256)
  if colors is None:im=im.quantize(colors=250,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).convert('RGBA')
  colors=sorted(set(im.getdata()));ids={v:i for i,v in enumerate(colors)}
  palette=b''.join(bytes(c) for c in colors);indices=bytes(ids[c] for c in im.getdata())
  streams.append(struct.pack('<HHH',im.width,im.height,len(colors))+palette+zlib.compress(indices,9))
  png=Image.new('P',im.size);png.putdata(indices);png.putpalette([v for c in colors for v in c[:3]]+[0]*(768-3*len(colors)));png.info['transparency']=bytes(c[3] for c in colors)
  buf=io.BytesIO();png.save(buf,format='PNG',optimize=True)
  refs[key]=base64.b64encode(buf.getvalue()).decode();sizes[key]=[im.width,im.height,i]
  if key.startswith(('stage_','face_')) or key=='cover':im.save(OUT/(key+'.png'))
 header=4+len(streams)*8;at=header;table=bytearray()
 for b in streams:table.extend(struct.pack('<II',at,len(b)));at+=len(b)
 (P/'packed.bin').write_bytes(struct.pack('<I',len(streams))+table+b''.join(streams))
 common='window.InkCatalog='+js(sizes)+';window.InkFrames='+js(frames)+';window.InkGlyphs='+js(fonts)+';\n'
 (P/'native.js').write_text(common)
 (P/'data.js').write_text(common+'window.InkPNGs='+js(refs)+';\n')
 print(len(streams),'sheets;',len((P/'packed.bin').read_bytes()),'native bytes;',sum(len(f[1]) for f in frames.values()),'sprite cels')
if __name__=='__main__':
 OUT.mkdir(exist_ok=True);fighters();lettering();embellishments();titlepage();backdrops();encode()
