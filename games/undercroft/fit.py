import json,sys,struct,base64
import numpy as np
from pathlib import Path
from collections import defaultdict
here=Path(__file__).resolve().parent
src=here/'mpfb/src/mpfb/data'
groups=defaultdict(list)
verts=[]
for line in (src/'3dobjs/base.obj').open():
 if line.startswith('g '):g=line.strip()[2:]
 if line.startswith('f '):groups[g].append([int(x.split('/')[0])-1 for x in line.split()[1:]])
 if line.startswith('v '):verts.append([float(v) for v in line.split()[1:]])
basis=np.array(verts)
rig=json.load(open(src/'rigs/standard/rig.game_engine.json'))
weights=json.load(open(src/'rigs/standard/weights.game_engine.json'))['weights']
names=list(weights)
W=np.zeros((len(verts),len(names)))
for i,k in enumerate(names):
 for n,v in weights[k]: W[n,i]=v
W/=np.maximum(W.sum(axis=1,keepdims=True),.0001)
def form(male):
 v=basis.copy()
 sex='male' if male else 'female'
 def apply(name,f):
  file=name+'.target.gz'
  path=here/'shaping'/file
  if not path.exists():path=src/'targets/macrodetails'/file
  mat=np.loadtxt(str(path))
  v[mat[:,0].astype(int)]+=f*mat[:,1:]
 apply(f'caucasian-{sex}-young',1)
 tag=f'universal-{sex}-young-'
 if male:apply(tag+'maxmuscle-averageweight',.60)
 else:apply(tag+'averagemuscle-minweight',.15)
 v/=10
 def point(k):return v[np.unique(groups[k])].mean(axis=0)
 v-=point('joint-pelvis')
 joints={k:(point(o['head']['cube_name']),point(o['tail']['cube_name'])) for k,o in rig.items() if k!='Root'}
 return v,joints,point
def unit(a):return a/max(np.linalg.norm(a),.00001)
def align(d):
 v=unit(d);y=np.array([0.,-1.,0.])
 a,b,c=np.cross(v,y);cross=np.array([[0,-c,b],[c,0,-a],[-b,a,0]])
 return np.eye(3)+cross+cross@cross/(1+v@y)
if 'survey' in sys.argv:
 for male in (False,True):
  v,J,point=form(male)
  for k in ['thigh_l','calf_l','foot_l','upperarm_l','lowerarm_l','hand_l','neck_01','head','spine_03','spine_01','spine_02','clavicle_l']:
   a,b=J[k];print(k,a.round(3),round(np.linalg.norm(b-a),3))
  print('eye',point('joint-l-eye').round(3))
  R=align(J['lowerarm_l'][1]-J['lowerarm_l'][0])
  for k in ['thumb_01_l','index_01_l','middle_01_l','pinky_01_l','thumb_03_l','middle_03_l','pinky_03_l']:
   print(k,(R@(J[k][0]-J['hand_l'][0])).round(3))
  print(v[:13380].min(axis=0),v[:13380].max(axis=0))
 exit()
def assembly(male):
 v,J,point=form(male)
 T=np.zeros_like(v)
 # Repose the A-pose to a relaxed neutral in anatomical space, with hands
 # turned inwards. Preserve the original finger spacing and joint centres.
 shoulder=.201 if male else .161
 elbow=.306 if male else .283
 lower=.274 if male else .252
 height=.444 if male else .438
 handscale=.92 if male else 1.015
 posed={}
 for k in names:
  if k=='Root':continue
  a,b=J[k];s=1 if k.endswith('_l') else -1
  part=k[:-2]
  A=np.eye(3)
  size=1.006 if male else .988
  center=np.array([0,0,.008 if male else -.005])
  if part in ('upperarm','lowerarm'):
   ref=np.array([shoulder*s,height-(elbow if part=='lowerarm' else 0),0])
   length=elbow if part=='upperarm' else lower
   A=align(b-a)
   # Axial elongation only, preserve the cross section.
   mat=np.diag([size*.898,length/np.linalg.norm(b-a),size*.905])@A
   points=(v-a)@mat.T+ref
   posed[k]=ref
  elif part in ('thigh','calf'):
   ref=np.array([(.104 if male else .094)*s,0 if part=='thigh' else -.448,0])
   A=align(b-a)
   mat=np.diag([size,(.448 if part=='thigh' else .401)/np.linalg.norm(b-a),size])@A
   points=(v-a)@mat.T+ref
   posed[k]=ref
  elif part in ('foot','ball'):
   ref=J['foot'+k[-2:]][0];points=(v-ref)*size+[s*(.104 if male else .094),-.849,0]
   posed[k]=(a-ref)*size+[s*(.104 if male else .094),-.849,0]
  elif part=='hand' or k.split('_')[0] in ['pinky','middle','thumb','index','ring']:
   r,h=J['lowerarm'+k[-2:]]
   A=align(h-r)
   ref=np.array([shoulder*s,height-elbow-lower,0])
   points=(v-h)@A.T*handscale+ref
   posed[k]=A@(a-h)*handscale+ref
  elif k=='head':
   points=(v-a)*.976+[0,.628,-.011]
   posed[k]=np.array([0,.628,.005])
  else:
   points=v*np.array([size,height/J['upperarm_l'][0][1],size])-center
   posed[k]=a*np.array([size,height/J['upperarm_l'][0][1],size])-center
  T+=W[:,names.index(k),None]*points
 # Keep the underlying shoulders, elbows and wrists as one manifold.
 # The watch still wears a gambeson built from the clothing proxy.
 def wt(prefixes):
  return sum(W[:,j] for j,k in enumerate(names) if k.startswith(prefixes))
 legs=wt(('calf','thigh','foot','ball'))
 hands=wt(('hand','thumb','index','middle','ring','pinky'))
 arm=wt(('lowerarm','upperarm','clavicle'))
 face=wt(('head','neck'))
 def baseleaf(a):
  x,y,z=T[a].mean(axis=0)
  if not male:
   if y>.526:
    return int(y<.594 and abs(x)<.071 and z<.05)
   if y>.067 or arm[a].mean()>.09 or hands[a].mean()>.015:return 1
   return 0
  if hands[a].mean()>.015:return 1
  if face[a].mean()>.27 and y>.472:
   return 3
  return 0
 # Fit each surface to the rest pose before shaping fabric.
 pout=[];outw=[];labels=[];tris=[]
 def surface(tag,selected,iters):
  ids=np.unique([i for f in selected for i in f])
  idx=dict(zip(ids,range(len(ids))))
  points=T[ids];skin=W[ids]
  quads=np.array([[idx[i] for i in f] for f in selected])
  print(tag,'input',len(ids),len(quads))
  for _ in range(iters):
   edges=np.stack([quads,np.roll(quads,-1,axis=1)],axis=-1).reshape((-1,2))
   unique,inverse=np.unique(np.sort(edges,axis=1),axis=0,return_inverse=True)
   mid=inverse.reshape(quads.shape)+len(points)
   centers=np.repeat((np.arange(len(quads))+len(points)+len(unique))[:,None],4,axis=1)
   def split(data):
    return np.vstack((data,data[unique].mean(axis=1),data[quads].mean(axis=1)))
   points=split(points);skin=split(skin)
   quads=np.stack([quads,mid,centers,np.roll(mid,1,axis=1)],axis=2).reshape(-1,4)
   links=np.concatenate([np.stack([quads,np.roll(quads,i,axis=1)],axis=2).reshape(-1,2) for i in [1,-1]])
   for rep in range(3):
    totals=np.zeros_like(points)
    np.add.at(totals,links[:,0],points[links[:,1]])
    points=.53*points+.47*totals/np.bincount(links[:,0])[:,None]
  a,b,c,d=quads.T
  norms=np.zeros_like(points)
  n=np.cross(points[b]-points[d],points[c]-points[a])
  for arr in quads.T:np.add.at(norms,arr,n)
  norms/=np.maximum(1.e-9,np.linalg.norm(norms,axis=1)[:,None])
  x,y,z=points.T.copy();X=np.abs(x)
  sin,cos=np.sin,np.cos
  B=lambda x,w:np.exp(-((x/w)**2))
  C=lambda a:np.clip(a,0,1)
  sel=lambda k:sum(skin[:,j] for j,p in enumerate(names) if p.startswith(k))
  shade=np.ones(len(points))
  if tag==2:
   midarm=sel(('lowerarm','upperarm','hand'))
   cloth=1-midarm
   an=np.arctan2(X-shoulder,z)
   az=np.arctan2(x,z)
   wrist=height-elbow-lower
   f=(height-y)/(elbow+lower)
   cuff=C(1-(y-wrist)*15)
   pressure=B(f-.56,.122)
   pleats=sin(an*6+1.1*sin(f*8)+sin(3*an))
   compression=sin(f*103+2.3*cos(an-7*f)+.51*sin(9*an))*.52+sin(69*f+2.4*sin(an*2))*.43
   gathering=.0055*pleats*B(f-.21,.18)+(.001+.0048*pressure+.002*cuff)*compression+.0018*pleats
   tail=.002*sin(az*15+.71*sin(y*37+az*6))+.003*cos(az*9+4*y)
   fold=.0024*sin(y*129+4*sin(2*az)+az*2)*B(y-.215,.078)
   bulge=.011 if male else .006
   push=midarm*((.012 if male else .007)+.008*B(f-.23,.17)+gathering+.004*cuff)
   push+=cloth*(bulge+tail+fold+.004*B(y-.24,.05))
   # The bust is supported by a garment with a smooth bridge over the sternum.
   if not male:
    push+=.025*B(x,.047)*B(y-.302,.079)*C(z*17)
   else:push+=.009*B(y-.24,.17)*cloth
   points+=norms*push[:,None]
   fade=C((y-.295)*5)
   points[:,1]-=(.013 if male else .026)*fade*(1-.6*midarm)
   points[:,0]*=1-(.031 if male else .055)*cloth
   points[:,2]-=cloth*(.014 if male else .029)
   points[:,2]*=1-.052*cloth
   f=(1-midarm)*C((.225-y)/.105)
   # Cinch the under-tunic into the sash, avoiding a shell edge at the waist.
   x,y,z=points.T
   w=.155 if male else .117
   depth=.117 if male else .086
   r=np.sqrt((x/w)**2+(z/depth)**2)
   points[:,0]*=1-f+f/np.maximum(.987,r)
   points[:,2]*=1-f+f/np.maximum(.987,r)
   shade=.95+midarm*(.084*pleats+.077*compression-.13*cuff)+cloth*(tail*10+fold*14)
   shade-=.128*B(y-.17,.026)*cloth+.116*C(1-(.45-y)*9)*cloth
   shade-=.117*B(X-.123,.048)*B(y-.357,.091)
  if tag==4 and male:
   taper=1-.38*C((y+.49)*4.7)
   points[:,0]=np.sign(x)*.104+taper*(x-np.sign(x)*.104)
   points[:,2]*=taper
  if tag==1 and not male:
   # Trace the armholes by joint influence, then the two scoops of the
   # neckline across the collarbone and nape. Cut after subdivision.
   sleeve=sel(('upperarm','lowerarm','hand','thumb','index','middle','ring','pinky'))
   edge=np.minimum(.32-sleeve, (.137-X)*12+C((.399-y)*11))
   neck=.417+.028*C(-z*13)+.081*(X/.10)**2-y
   margin=np.minimum(edge,neck*11)
   linen=C(.5+margin*8)
   seam=B(margin,.131)
   az=np.arctan2(x,z)
   pleat=sin(az*16+.58*sin(y*53+az*4))
   wrinkle=cos(95*y+3*sin(az*2)+.7*sin(az*6))*B(y-.20,.09)
   lift=.007+.0025*pleat+.0027*wrinkle+.0045*seam
   lift+=.026*B(x,.042)*B(y-.307,.087)*C(z*17)
   points+=norms*(linen*lift)[:,None]
   # Bridge the linen across the upper front. Smooth its depth while
   # keeping the armhole, the back and the folded binding pinned.
   veil=linen*C((z-.019)*25)*C((.409-y)*19)*C((y-.162)*17)
   degree=np.bincount(links[:,0])
   for _ in range(10):
    smooth=np.bincount(links[:,0],points[links[:,1],2])/degree
    points[:,2]+=(smooth-points[:,2])*.7*veil
   # Blend into the same waist and yoke dimensions as the simulated skirt.
   core=(1-sleeve)*C((.49-y)/.12)
   points[:,2]-=.026*core
   points[:,0]*=1-.045*core
   points[:,2]*=1-.039*core
   f=(1-sleeve)*C((.229-y)/.099)
   r=np.hypot(points[:,0]/.118,points[:,2]/.087)
   points[:,[0,2]]*=(1-f+f/np.maximum(.987,r))[:,None]
   fabric=.978+.052*pleat+.055*wrinkle-.12*B(y-.17,.022)-.16*B(margin-.09,.084)
   dermis=.951+.076*norms[:,1]+.032*norms[:,2]-.086*seam-.115*B(y-.53,.047)
   # Share bind positions and weights along the seam. Duplicate boundary
   # vertices only where the material changes to avoid skin/linen gradients.
   clothes=margin[quads].mean(axis=1)>0
   for code,faces,light in [(1,quads[~clothes],dermis),(2,quads[clothes],fabric)]:
    ids,local=np.unique(faces,return_inverse=True)
    a,b,c,d=local.reshape(-1,4).T
    base=len(pout)
    pout.extend(points[ids]);outw.extend(skin[ids])
    labels.extend(zip(np.full(len(ids),code),light[ids]))
    tris.extend(np.stack([a,b,c,c,d,a],axis=1).reshape(-1,3)+base)
   return
  if tag==1:
   shade=.92+.125*norms[:,1]+.064*norms[:,2]-.087*B(y+.166,.031)
  if tag==3:
   eye=B(X-.03,.026)*B(y-.659,.014)
   brow=B(X-.032,.024)*B(y-.672+.141*(X-.035),.004)
   shade=.91+.123*norms[:,1]+.045*norms[:,2]-.467*eye-.455*brow
   shade-=.461*B(y-.577,.003)*B(x,.018)
   shade-=.36*C((.605-y)*29)*C((z-.03)*17)
  base=len(pout)
  pout.extend(points);outw.extend(skin);labels.extend(zip(np.full(len(points),tag),shade))
  tris.extend(np.stack([a,b,c,c,d,a],axis=1).reshape(-1,3)+base)
 data=defaultdict(list)
 for f in groups['body']:
  tag=baseleaf(f)
  if tag:data[tag].append(f)
 for tag,faces in data.items():surface(tag,faces,0 if male else 1)
 clothes=[]
 for f in groups['helper-tights']:
  x,y,z=T[f].mean(axis=0)
  if face[f].mean()>.42 or hands[f].mean()>.38:continue
  if arm[f].mean()>.185 or y>.067:clothes.append(f)
 if male:surface(2,clothes,2)
 trouser=[f for f in groups['helper-tights'] if legs[f].mean()>.12 and T[f,1].mean()>-.826 and T[f,1].mean()<.069 and (male or T[f,1].mean()<-.56)]
 surface(4,trouser,1)
 V=np.asarray(pout);I=np.array(tris)
 print('total',len(V),len(I),'range',np.min(V,axis=0).round(3),np.max(V,axis=0).round(3))
 assert len(V)<65535 and np.isfinite(V).all()
 A=np.array(outw)
 high=np.argsort(-A,axis=1)[:,:4]
 M=np.take_along_axis(A,high,axis=1)
 M/=np.maximum(.00001,M.sum(axis=1)[:,None])
 assert np.min(M.sum(axis=1))>.9
 buf=b''
 for xyz,U,m,(tag,shade) in zip(V,high,M,labels):
  buf+=struct.pack('<hhhBBBBBBBBBB',*(np.rint(xyz*24000).astype(int)),*U,*np.rint(m*255).astype(int),tag,int(np.clip(round(shade*188),0,255)))
 buf+=I.astype('<u2').tobytes()
 eye=(point('joint-l-eye')-J['head'][0])*.983+[0,.628,.005]
 return dict(joints={k:np.round(val,5).tolist() for k,val in posed.items()},eye=eye.round(5).tolist(),size=len(V),data=base64.b64encode(buf).decode())
with (here/'anatomy.js').open('w') as o:
 print('// Tailored bind geometry. Derived from CC0 MakeHuman hm08 and game_engine weights. See MakeHuman-CC0.txt.',file=o)
 print('export const names='+json.dumps(names),file=o)
 for mn in (False,True):
  print('// prettier-ignore\nexport const '+('watch' if mn else 'violet')+'='+json.dumps(assembly(mn),separators=(',',':')),file=o)
