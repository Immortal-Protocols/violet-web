# Run from the game directory after exporting the posed mesh.
import bpy, math, os, sys, random
from pathlib import Path
from mathutils import Vector
from math import sin, cos
root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine='CYCLES'
S.cycles.samples=int(os.environ.get('COVER_SAMPLES',6))
S.cycles.use_denoising=True
S.cycles.max_bounces=5
S.render.resolution_x=int(os.environ.get("COVER_WIDTH",900))
S.render.resolution_y=int(S.render.resolution_x*.667)
S.render.resolution_percentage=100
S.view_settings.view_transform='Standard'
S.world=bpy.data.worlds.new("Night sea")
S.world.color=(.004,.014,.034)
S.render.film_transparent=False
def surface(name,base,rough=.54,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*base,1)
 p.inputs['Roughness'].default_value=rough
 p.inputs['Metallic'].default_value=metal
 return m
def glow(name,col):
 m=surface(name,(0,0,0));t=m.node_tree
 e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*col,1)
 t.links.new(e.outputs[0],t.nodes.get("Material Output").inputs[0])
 return m
def assign(o,m):
 o.data.materials.append(m);return o
def prism(title,loc,dims,m,bevel=.003):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 o=bpy.context.object;o.name=title;o.dimensions=dims
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  mod=o.modifiers.new("Edge","BEVEL");mod.segments=3;mod.width=bevel
 return assign(o,m)
def mesh(title,points,polys):
 data=bpy.data.meshes.new(title)
 data.from_pydata(points,[],polys);data.update()
 o=bpy.data.objects.new(title,data);S.collection.objects.link(o)
 return o
def face(o,where):
 o.rotation_euler=(Vector(where)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,aim,col,power,size):
 d=bpy.data.lights.new(name,'AREA');d.color=col;d.energy=power;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);S.collection.objects.link(o);o.location=p;face(o,aim)
 return o
cloth=surface('Graphite wool',(.009,.013,.017),.66)
skin=surface('Skin',(.26,.116,.063),.6)
hair=surface('Hair',(.006,.004,.004),.64)
leather=surface('Black hide',(.01,.009,.008),.47)
trouser=surface('Black twill',(.009,.012,.016),.63)
shirt=surface('Shirt',(.43,.48,.52))
satin=surface('Silk',(.13,.017,.012))
lining=surface('Lining',(.021,.021,.025))
mats=[cloth,skin,hair,leather,leather,trouser,shirt,satin,lining]
with open(root/'build/cover.mesh') as f:
 for _ in range(5):
  title,n,nt=f.readline().split()
  points=[];ids=[]
  for i in range(int(n)):
   x,y,z,mat=map(float,f.readline().split())
   if title=='jacket':
    # Slight flare of the lower vent in the draught.
    flare=max(0,min(1,(1.06-z)*4.9)) if mat!=5 else 0
    if x<0 and z<1.174:
     x=max(x,-.181-.11*max(0,1.15-z))
    x*=1+.20*flare
    if x<0:z-=max(0,-x)*.245*flare
    y-=.043*flare*(1.35+sin(33*x))
   points.append((x,y,z));ids.append(int(mat))
  tris=[list(map(int,f.readline().split())) for i in range(int(nt))]
  obj=mesh(title,points,tris)
  for m in mats:assign(obj,m)
  for poly in obj.data.polygons:
   poly.use_smooth=True
   poly.material_index=ids[poly.vertices[0]]
  mod=obj.modifiers.new('Tailoring','SUBSURF')
  mod.levels=1;mod.render_levels=2
metal=surface('Anodised steel',(.032,.046,.057),.32,.7)
enamel=surface('Enamel',(.015,.022,.026),.39,.2)
stone=surface('Window reveal',(.145,.162,.163),.64)
track=surface('Door return',(.008,.015,.02),.47)
steel=surface('Sill',(.11,.17,.21),.25,.65)
tile=surface('Damp slate',(.046,.09,.126),.178,.29)
# Sliding bay. The open central section catches blue light along the rails.
for x in [-.756,.798]:
 prism('Jamb',(x,.44,1.5),(.057,.149,3.16),metal)
 prism('Rail',(x-.022,.36,1.5),(.009,.023,3.16),enamel)
prism('Reveal',(-.917,.505,1.5),(.195,.423,3.16),stone)
prism('Recess',(-.82,.384,1.5),(.033,.085,3.16),track)
prism('Handle',(-.705,.304,1.138),(.023,.027,.382),metal,.009)
for z in [.971,1.302]:
 prism('Handle shoe',(-.726,.354,z),(.071,.114,.018),metal)
for i in range(3):prism('Door track',(0,.312+i*.071,.014),(8,.026,.024),steel)
for i in range(-6,7):
 for j in range(6):
  prism('Stone terrace',(i*.773,.3+j*.63,-.033),(.769,.625,.055),tile)
# Real glazing panels with a light reflective surface.
glass=surface("Glass",(.08,.25,.39),.15,.72)
t=glass.node_tree;n=t.nodes
mix=n.new("ShaderNodeMixShader");mix.inputs[0].default_value=.117
trans=n.new('ShaderNodeBsdfTransparent');trans.inputs[0].default_value=(.74,.92,1,1)
t.links.new(trans.outputs[0],mix.inputs[1]);t.links.new(n.get('Principled BSDF').outputs[0],mix.inputs[2])
t.links.new(mix.outputs[0],n.get('Material Output').inputs[0])
for x in [-1.54,1.6]:
 prism("Side light",(x,.485,1.5),(1.513,.013,3.01),glass,0)
for i in range(-3,4):
 x=.14+i*1.215
 prism("Balustrade",(x,3.32,.519),(1.204,.021,1.004),glass,.002)
 prism("Shoe",(x,3.32,.038),(1.214,.084,.056),steel)
 prism("Clip",(x-.605,3.32,.994),(.038,.048,.067),steel)
 prism("Top rail",(x,3.32,1.023),(1.212,.031,.012),steel)
# A luminous blue-hour backdrop with altitude and azimuth variation.
sky=glow("Dusk",(.001,.06,.26));t=sky.node_tree;n=t.nodes
uv=n.new("ShaderNodeTexCoord");split=n.new("ShaderNodeSeparateXYZ")
t.links.new(uv.outputs["Generated"],split.inputs[0])
ramp=n.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color=(.001,.123,.399,1)
ramp.color_ramp.elements[1].color=(.001,.008,.061,1)
ramp.color_ramp.elements.new(.29).color=(.001,.058,.267,1)
t.links.new(split.outputs[2],ramp.inputs[0])
r=n.new("ShaderNodeMath");r.operation="MULTIPLY";r.inputs[1].default_value=-1.32
b=n.new("ShaderNodeMath");b.operation="ADD";b.inputs[1].default_value=1.626
t.links.new(split.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],b.inputs[0])
t.links.new(b.outputs[0],n.get('Emission').inputs[1])
t.links.new(ramp.outputs[0],n.get('Emission').inputs[0])
prism("Twilight",(0,314,53),(380,.2,146),sky,0)
water=surface('Open water',(.004,.041,.102),.223,.12)
pts=[];faces=[];random.seed(88)
for j in range(160):
 y=4+j*.221+.0112*j*j
 for i in range(121):
  x=(i-60)*(.31+y*.0069)
  pts.append((x,y,-2.85+.043*sin(y*8+x*.46)+random.uniform(-.041,.041)))
  k=j*121+i
  if i and j:faces.append((k-122,k-121,k,k-1))
sea=assign(mesh('Sea',pts,faces),water)
for f in sea.data.polygons:f.use_smooth=True
light('Moonlight',(-1.25,1.83,2.91),(-.11,.01,1.34),(.12,.49,1),46,1.09)
light('Sky bounce',(1.34,3,3.11),(0,.3,1.25),(.059,.28,1),18,3.11)
light('Room',(-1.74,-1.08,1.84),(-.63,.35,1.15),(.154,.427,.511),3.6,.98)
bpy.ops.object.camera_add(location=(-.132,-3.97,1.029))
S.camera=bpy.context.object
face(S.camera,(-.102,0,1.137))
S.camera.data.lens=65
S.render.image_settings.file_format='PNG'
S.render.filepath=str(root/'build'/os.environ.get("COVER_FILE","blue.png"))
bpy.ops.render.render(write_still=True)
