"""DUNE / 01 — metric product model. Run in Blender 4.5 LTS with -b -t 32 -P build.py."""
import bpy
import argparse, hashlib, json, math, os, struct, sys, time, zipfile
from math import cos, sin, pi, radians, sqrt
from mathutils import Euler, Vector, geometry
from pathlib import Path

T0=time.perf_counter()
parser=argparse.ArgumentParser()
parser.add_argument("--out", type=Path,default=Path(__file__).resolve().parent)
parser.add_argument("--preview", action="store_true")
parser.add_argument("--verify", action="store_true")
parser.add_argument("--turn", action="store_true")
args=parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
OUT=args.out.resolve()
OUT.mkdir(parents=True,exist_ok=True)
MM=.001
FRONT=(0,0,0)
TOP=(-pi/2,0,0)
RIGHT=(0,0,pi/2)
BACK=(0,0,pi)
BOTTOM=(pi/2,0,0)
times={}
begin=T0
def stamp(label):
    global begin
    t=time.perf_counter()
    times[label]=round(t-begin,3)
    print("DUNE",label,times[label],flush=True)
    begin=t

def mm(values):
    return tuple(n*MM for n in values)

def lin(code):
    def c(i):
        v=int(code[i:i+2],16)/255
        return v/12.92 if v<=0.04045 else ((v+.055)/1.055)**2.4
    return (c(0),c(2),c(4),1)

def material(name,hexcode,roughness=.45,metallic=0,coat=0,emission=0):
    m=bpy.data.materials.new(name)
    rgba=lin(hexcode)
    m.diffuse_color=rgba
    m.roughness=roughness
    m.metallic=metallic
    m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=rgba
    bs.inputs["Roughness"].default_value=roughness
    bs.inputs["Metallic"].default_value=metallic
    bs.inputs["Coat Weight"].default_value=coat
    bs.inputs["Coat Roughness"].default_value=.28
    if emission:
        bs.inputs["Emission Color"].default_value=rgba
        bs.inputs["Emission Strength"].default_value=emission
    return m

def group(name,parent=None):
    c=bpy.data.collections.new(name)
    (parent if parent is not None else scene.collection).children.link(c)
    return c

def obj(name,mesh,loc,mat=None,ori=FRONT,group=None):
    o=bpy.data.objects.new(name,mesh)
    (group or layer).objects.link(o)
    o.location=mm(loc)
    o.rotation_euler=ori
    if mat:o.data.materials.append(mat)
    return o

def mesh(name,loc,v,f,mat,ori=FRONT,smooth=None):
    data=bpy.data.meshes.new(name)
    data.from_pydata([mm(p) for p in v],[],f)
    data.update()
    if smooth is True:
        data.polygons.foreach_set("use_smooth",[True]*len(f))
    elif smooth:
        data.polygons.foreach_set("use_smooth",smooth)
    return obj(name,data,loc,mat,ori)

def outline(w,h,r,n=10):
    for j,(dx,dz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for k in range(n+1):
            a=(j+k/n)*pi/2
            yield dx*(w/2-r)+r*cos(a),dz*(h/2-r)+r*sin(a)

def shell(name,loc,size,r,edge,mat,ori=FRONT,n=10,k=5,rear=None):
    """Extrude a rounded rectangle, then roll the front and rear edges independently."""
    w,d,h=size
    b=min(edge,r-.001,d*.498)
    shape=[]
    for i in range(k+1):
        a=i*pi/2/k
        shape.append((-d/2+b-b*cos(a),b-b*sin(a)))
    q=b if rear is None else min(rear,r-.001,d*.498)
    for i in range(k,-1,-1):
        a=i*pi/2/k
        shape.append((d/2-q+q*cos(a),q-q*sin(a)))
    v=[];f=[]
    total=4*(n+1)
    for i,(y,shrink) in enumerate(shape):
        for x,z in outline(w-2*shrink,h-2*shrink,r-shrink,n):
            v.append((x,y,z))
        if i:
            for j in range(total):
                a=(i-1)*total+j
                b=(i-1)*total+(j+1)%total
                f.append((a,a+total,b+total,b))
    f.append(tuple(range(total)))
    f.append(tuple(reversed(range(len(v)-total,len(v)))))
    return mesh(name,loc,v,f,mat,ori,[True]*(len(f)-2)+[False,False])

def radial(name,loc,profile,mat,ori=FRONT,n=96,caps=True):
    # profile is a section of the rim in (radius, axial depth), front to back.
    v=[];f=[]
    for i,(r,y) in enumerate(profile):
        for j in range(n):
            a=j*2*pi/n
            v.append((r*cos(a),y,r*sin(a)))
            if i:
                s=(i-1)*n+j;e=(i-1)*n+(j+1)%n
                f.append((s,s+n,e+n,e))
    if caps:
        f.extend((tuple(range(n)),tuple(reversed(range(len(v)-n,len(v))))))
    return mesh(name,loc,v,f,mat,ori,[True]*(len(f)-2)+[False,False] if caps else True)

def disc(name,loc,r,d,mat,b=.14,ori=FRONT,n=72):
    b=min(b,d*.46,r*.35)
    part=[(r-b+b*sin(i*pi/6),-d/2+b-b*cos(i*pi/6)) for i in range(4)]
    return radial(name,loc,part+[(r,-y) for r,y in reversed(part)],mat,ori,n)

def bead(name,loc,r,b,mat,ori=FRONT,n=96):
    return radial(name,loc,[(r+b*cos(i*pi/6),b*sin(i*pi/6)) for i in range(13)],mat,ori,n,False)

def mark(name,value,loc,size,mat,spacing=1.,ori=FRONT):
    # The built-in Blender font is converted into portable editable mesh outlines.
    font=bpy.data.curves.new(name,"FONT")
    font.body=value
    font.align_x="CENTER"
    font.align_y="CENTER"
    font.space_character=spacing
    font.extrude=.022*MM
    font.resolution_u=5
    font.size=size*MM
    o=obj(name,font,loc,mat)
    o.rotation_euler=(Euler(ori).to_matrix() @ Euler((pi/2,0,0)).to_matrix()).to_euler()
    deps=bpy.context.evaluated_depsgraph_get()
    geo=bpy.data.meshes.new_from_object(o.evaluated_get(deps))
    rot=o.rotation_euler.copy()
    bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.curves.remove(font)
    return obj(name,geo,loc,ori=rot)

def bars(name,base,items,mat,ori=FRONT):
    """One mesh of indexed strokes. A stroke is (x,z,width,height,rotation)."""
    verts=[];faces=[]
    for x,z,w,h,angle in items:
        start=len(verts)
        for xx,zz in ((-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)):
            verts.append((x+xx*cos(angle)-zz*sin(angle),0,z+xx*sin(angle)+zz*cos(angle)))
        faces.append(tuple(range(start,start+4)))
    return mesh(name,base,verts,faces,mat,ori)

def speaker(x,y,z):
    # True openings in a single face, with chamfered bores and a separate acoustic backing.
    radial("Speaker · rolled flange",(x,y,z),[(37.2,.55),(37.7,.06),(38,.01),(38.45,.12),(38.9,.59),(39.2,1.52)],ivory,n=144,caps=False)
    bead("Speaker · perimeter reveal",(x,y+.95,z),39.08,.34,metal,n=144)
    disc("Speaker · felt liner",(x,y+1.39,z),38,.31,dark,.08,n=120)
    V=[];edges=[];rings=[]
    def contour(cx,cz,r,n):
        start=len(V)
        V.extend(Vector((cx+r*cos(i*2*pi/n),cz+r*sin(i*2*pi/n))) for i in range(n))
        return list(range(start,start+n))
    for a in range(144):edges.append((a,(a+1)%144))
    contour(0,0,37.55,144)
    pitch=2.96
    for row in range(-15,16):
        for col in range(-13,14):
            cx=(col+(row%2)*.5)*pitch
            cz=row*pitch*sqrt(.75)
            if cx*cx+cz*cz<=35.58**2:
                rings.append(contour(cx,cz,1.075,14))
    verts,_,tris,vmap,_,fmap=geometry.delaunay_2d_cdt(V,edges,rings,1,.000005,True)
    # Delaunay triangulation retains coordinates, but may reorder vertex IDs.
    mapping={id:i for i,ids in enumerate(vmap) for id in ids}
    v=[(p[0],0,p[1]) for p in verts]
    f=[tuple(t) for t,m in zip(tris,fmap) if not m]
    count=len(f)
    for ring in rings:
        cx=sum(V[i][0] for i in ring)/len(ring)
        cz=sum(V[i][1] for i in ring)/len(ring)
        prev=[mapping[i] for i in ring]
        for r,depth in ((.928,.14),(.928,1.12)):
            start=len(v)
            cur=list(range(start,start+len(ring)))
            v.extend((cx+(V[i][0]-cx)*r/1.075,depth,cz+(V[i][1]-cz)*r/1.075) for i in ring)
            for i in range(len(ring)):
                j=(i+1)%len(ring)
                f.append((prev[i],prev[j],cur[j],cur[i]))
            prev=cur
    grate=mesh("Grille · %d through holes"%len(rings),(x,y,z),v,f,ivory)
    grate.data.materials.append(dark)
    for i,p in enumerate(grate.data.polygons):
        if i>=count and (i-count)%28>=14:
            p.material_index=1
            p.use_smooth=True
    return len(rings)


def build():
    global scene,layer,radio,studio,ivory,metal,dark,perforations,clay
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.name="DUNE 01 | Product studio"
    scene.unit_settings.system="METRIC"
    scene.unit_settings.length_unit="MILLIMETERS"
    radio=group("DUNE 01 | radio")
    studio=group("Studio | lights, floor and camera")
    ivory=material("01 | warm ceramic","FFF1D4",.33,0,.15)
    citrus=material("02 | tangerine ABS","FF5405",.34,0,.29)
    amber=material("03 | vermilion trim","BC3912",.39)
    metal=material("04 | champagne alloy","D8C3A2",.31,.78)
    ink=material("05 | ink","342B27",.51)
    dark=material("06 | acoustic felt","151413",.92)
    rubber=material("07 | graphite silicone","282522",.65)
    glass=material("08 | dial window","211F1C",.3,.04,.25)
    light=material("09 | tuning signal","FF5F04",.28,0,.24,2.55)
    paper=material("10 | sand inlay","DCCAAD",.42)
    matte=material("11 | burnt orange","C74719",.39,0,.10)
    clay=material("12 | unpainted clay","E0DFDB",.63)
    layer=group("01 | case and feet",radio)
    # 180 wide, 90 deep (incl. tuning knob), 100 high (incl. push keys and feet).
    shell("Monocoque",(0,-.5,50.9),(179.2,73.8,93),18.8,5.5,citrus,n=16,k=8,rear=.56)
    shell("Rear join gasket",(0,36.66,50.9),(179.1,.8,92.2),18.6,.19,amber)
    shell("Tail cap",(0,40.95,50.9),(179.2,8.1,93),18.8,.58,citrus,n=16,k=8,rear=3.98)
    shell("Front recess",(0,-36.99,50.9),(171,1.15,84.7),15.9,.39,amber)
    shell("Ivory baffle",(0,-37.54,50.9),(169.9,1.74,83.7),15.25,.79,ivory,n=14)
    for x in (-62,62):
        for y in (-24,28):
            shell("Foot · isolator",(x,y,2.28),(20,4.56,12.5),5.8,1.12,rubber,TOP)
    # A recessed round detail on the right, like a carved-in side stamp.
    disc("Wave · seat",(90.03,1,50.9),14.1,.36,amber,.12,RIGHT)
    disc("Wave · enamel",(90.21,1,50.9),13.48,.39,citrus,.12,RIGHT)
    for i,h in enumerate((5,10,15,9,5)):
        shell("Wave · rib",(90.5,1+(i-2)*3.0,50.9),(1.62,.58,h),.78,.23,ivory,RIGHT,n=4,k=3)
    # Flush side stamp still needs to stay inside the 180 mm envelope.
    for o in layer.objects:
        if o.name.startswith("Wave"):
            o.location.x-=.39*MM
    layer=group("02 | perforated speaker",radio)
    perforations=speaker(-36.65,-40.01,50.9)
    layer=group("03 | analogue tuning scale",radio)
    x=43.1
    mark("Dune logotype","DUNE",(x-3,-38.495,85.95),6.55,ink,1.34)
    mark("Edition","01",(x+11.6,-38.495,85.98),4.65,amber,1.05)
    disc("Pilot · LED bezel",(17.25,-38.575,85.9),1.51,.52,metal,.17,n=40)
    disc("Pilot · orange LED",(17.25,-38.935,85.9),1.09,.52,light,.25,n=40)
    z=70.65
    shell("Scale · outer bezel",(x,-38.545,z),(62.2,.91,16.63),5.55,.42,metal)
    shell("Scale · inset",(x,-39.04,z),(61.1,.61,15.64),5.18,.29,ink)
    shell("Scale · smoked dial",(x,-39.32,z),(59.95,.58,14.39),4.7,.28,glass)
    ticks=[(i*.954,-1.64 if not i%5 else -2.31,.18 if i%5 else .32,1.46 if i%5 else 2.8,0) for i in range(-25,26)]
    ticks.append((0,-3.94,49,.14,0))
    bars("FM · calibration",(x,-39.685,z),ticks,ivory)
    for i,num in enumerate(["88","92","96","100","104","108"]):
        mark("Frequency · "+num,num,(x-23.85+9.54*i,-39.71,z+2.51),3.9,ivory)
    shell("Needle · FM 97.5",(x-1.2,-39.83,z),(.56,.3,11.3),.245,.14,light,n=3,k=2)
    layer=group("04 | tuning wheel",radio)
    z=36
    disc("Dial · dark shadow",(x,-38.55,z),18.91,.64,ink,.29)
    disc("Dial · alloy collar",(x,-39.07,z),18.36,.92,metal,.25)
    disc("Dial · fluted base",(x,-41.54,z),16.94,4.5,metal,.38,n=120)
    # Coarse rolled grip in a single mesh.
    v=[];f=[]
    n=104
    for i in range(n):
        a=2*pi*i/n
        for j,(r,depth) in enumerate(((16.71,-39.69),(17.11,-40.08),(17.11,-43.24),(16.71,-43.49))):
            for side in (-1,1):
                t=a+side*.0138
                v.append((r*cos(t),depth,r*sin(t)))
        at=i*8
        for j in range(3):
            a=at+2*j
            f.append((a,a+1,a+3,a+2))
            f.append((a,a+2,(a+10)%(n*8),(a+8)%(n*8)))
            f.append((a+1,(a+9)%(n*8),(a+11)%(n*8),a+3))
    mesh("Dial · 104 grip flutes",(x,0,z),v,f,metal)
    disc("Dial · rolled edge",(x,-43.24,z),16.82,1.69,ivory,.76,n=120)
    disc("Dial · ivory touch",(x,-44.05,z),15.97,1.48,ivory,.7,n=120)
    bead("Dial · circular inlay",(x,-44.75,z),14.49,.108,paper)
    a=radians(-32)
    pointer=shell("Dial · orange pointer",(x-11.9*sin(a),-44.87,z+11.9*cos(a)),(1.83,.26,5.53),.87,.12,citrus)
    pointer.rotation_euler.y=-a
    ticks=[]
    for i in range(-14,15):
        angle=radians(i*9)
        h=2.85 if i%2==0 else 1.27
        r=22.6-h/2
        ticks.append((-r*sin(angle),r*cos(angle),.50 if i%2==0 else .36,h,angle))
    bars("Dial · gain marks",(x,-38.48,z),ticks,ink)
    mark("Volume · low","-",(x-18.5,-38.491,z-15.8),6.8,ink)
    mark("Volume · high","+",(x+18.5,-38.491,z-15.8),5.6,ink)
    mark("Control · tuning","TUNE",(x,-38.495,13.45),3.78,ink,1.33)
    layer=group("05 | keys and rear interface",radio)
    for i in range(3):
        kx=19+18*i
        ky=-12
        shell("Preset · contour",(kx,ky,97.28),(16.65,.9,10.8),3.32,.39,amber,TOP,n=6)
        shell("Preset · key",(kx,ky,98.51),(14.78,2.86,9.43),2.84,1.15,ivory,TOP,n=6)
        mark("Preset · legend",("FM","AM","AUX")[i],(kx,ky,99.96),2.99,ink,1.0,TOP)
    # Top surface rocker switch with a discrete marker.
    shell("Power · trim",(-56,-11,97.37),(24,1.29,10.7),5.33,.59,amber,TOP)
    shell("Power · recess",(-56,-11,97.95),(22.64,.42,9.3),4.63,.15,ink,TOP)
    shell("Power · switch",(-50.37,-11,98.91),(9.88,2.18,7.91),3.93,.94,ivory,TOP)
    disc("Power · indicator",(-62.26,-11,98.22),1.38,.23,light,.07,TOP,n=24)
    for x in (-67,67):
        for z in (23,78):
            disc("Screw · seat",(x,45.05,z),2.23,.26,amber,.1,BACK,n=28)
            disc("Screw · pan",(x,45.21,z),1.68,.28,metal,.1,BACK,n=28)
            bars("Screw · slot",(x,45.375,z),[(0,0,2.33,.39,.63)],ink,BACK)
    for i in range(11):
        shell("Vent · slot",((i-5)*5.51,45.08,66.5),(2.11,.23,13.0),1.05,.11,amber,BACK,n=4,k=2)
    shell("Interface · rear panel",(0,45.1,33.8),(91,.65,24.42),6.83,.28,matte,BACK)
    mark("Serial · DUNE","DUNE    /    01",(-18,45.49,37.53),6.33,ivory,1.23,BACK)
    mark("Serial · type","FM   AM      RADIO",(-18,45.49,30.74),3.11,ivory,1.17,BACK)
    shell("Power · port",(25,45.51,35.9),(10,.4,4.8),2.36,.14,metal,BACK,n=5)
    shell("Power · socket",(25,45.74,35.9),(8.98,.36,3.7),1.81,.14,ink,BACK,n=5)
    shell("Power · connector",(25,45.91,35.9),(6.9,.18,1.0),.48,.08,metal,BACK,n=4,k=2)
    mark("Power · legend","USB-C",(25,45.52,29.65),2.91,ivory,1.,BACK)
    # Recess the rear details and the cap to leave precisely 90 mm front-to-back.
    for o in layer.objects:
        if o.location.y>43*MM:o.location.y-=1*MM
    first=radio.children[0].objects["Tail cap"]
    first.location.y-=1*MM
    # Preserve the rear joint after setting in the back panel.
    first.scale.y=7.1/8.1
    first.location.y+=.5*MM
    bpy.context.view_layer.update()


def camera(az=28,elevation=18,range_mm=431):
    a=radians(az);b=radians(elevation)
    target=Vector(mm((0,0,45.5)))
    scene.camera.location=target+range_mm*MM*Vector((sin(a)*cos(b),-cos(a)*cos(b),sin(b)))
    scene.camera.rotation_euler=(target-scene.camera.location).to_track_quat('-Z','Y').to_euler()

def setup():
    global layer
    layer=studio
    scene.render.engine="CYCLES"
    scene.cycles.device='CPU'
    scene.cycles.samples=28
    scene.cycles.use_adaptive_sampling=True
    scene.cycles.adaptive_threshold=.05
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=5
    scene.cycles.diffuse_bounces=3
    scene.cycles.glossy_bounces=3
    scene.render.resolution_x=1440
    scene.render.resolution_y=1080
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="JPEG"
    scene.render.image_settings.quality=94
    scene.render.image_settings.color_mode="RGB"
    scene.view_settings.view_transform="AgX"
    scene.view_settings.look="AgX - Medium High Contrast"
    scene.view_settings.exposure=-1.27
    scene.render.filepath="//hero.jpg"
    scene.world=bpy.data.worlds.new('Studio ambience')
    scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes["Background"]
    bg.inputs['Color'].default_value=(.78,.86,1,1)
    bg.inputs['Strength'].default_value=.69
    mat=material("13 | studio mist","C7BFB3",.85)
    floor=mesh("Studio · cyclorama",(0,0,-.02),[(-4500,-4500,0),(4500,-4500,0),(4500,4500,0),(-4500,4500,0)],[(0,1,2,3)],mat)
    def softbox(name,loc,w,d,energy,col):
        data=bpy.data.lights.new(name,"AREA")
        data.energy=energy
        data.shape='RECTANGLE'
        data.size=w*MM
        data.size_y=d*MM
        data.color=col
        l=obj(name,data,loc)
        l.rotation_euler=(Vector((0,0,.045))-l.location).to_track_quat('-Z','Y').to_euler()
    softbox('Key · silk',(-255,-248,369),210,234,6.12,(1,.886,.763))
    softbox('Fill · vertical strip',(322,-212,214),207,318,2.25,(.88,.94,1))
    softbox('Rim · horizon',(34,290,327),362,172,5.7,(1,.91,.84))
    cam=bpy.data.cameras.new('Portrait · 65 mm')
    cam.lens=65
    cam.clip_start=.002
    cam.clip_end=50
    scene.camera=obj('Camera',cam,(0,0,0))
    camera()
    # The file opens framed on the active camera, with textures enabled in material view.
    for s in bpy.data.screens:
        for area in s.areas:
            if area.type=="VIEW_3D":
                v=area.spaces.active
                v.clip_start=.001
                v.clip_end=50
                v.region_3d.view_distance=.32
                v.region_3d.view_location=(0,0,.045)
                v.region_3d.view_perspective='CAMERA'
                v.overlay.show_overlays=False
                v.shading.color_type='MATERIAL'
    bpy.context.view_layer.update()

def save():
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"scene.blend"),compress=True)
    stamp("saveBlend")
    for o in radio.all_objects:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/"model.glb"),export_format='GLB',
                              use_selection=True,export_yup=True,export_normals=True,
                              export_materials='EXPORT',export_animations=False,export_extras=False)
    stamp("exportGlb")

def render(name,w=1440,samples=28):
    scene.render.resolution_x=w
    scene.render.resolution_y=w*3//4
    scene.cycles.samples=samples
    scene.render.filepath=str(OUT/(name+".jpg"))
    bpy.ops.render.render(write_still=True)
    stamp(name)


def spin():
    import subprocess, tempfile
    # Orbit the real scene once without a duplicate seam frame.
    frames=144
    scene.render.resolution_x=896
    scene.render.resolution_y=672
    scene.render.image_settings.quality=96
    scene.cycles.samples=5
    scene.render.use_persistent_data=True
    with tempfile.TemporaryDirectory(prefix="dune-frames-",dir=os.getenv("DUNE_TEMP")) as tmp:
        for i in range(frames):
            camera(28+i*360/frames,18,445)
            scene.render.filepath=str(Path(tmp)/("%04d.jpg"%i))
            bpy.ops.render.render(write_still=True)
        stamp("turntableRender")
        subprocess.run([os.getenv("FFMPEG","ffmpeg"),"-y","-v","error","-framerate","24",
                        "-i",str(Path(tmp)/"%04d.jpg"),"-an","-c:v","libx264","-crf","17",
                        "-threads","8","-pix_fmt","yuv420p","-movflags","+faststart",
                        str(OUT/"turntable.mp4")],check=True)
    stamp("turntableEncode")
    return dict(frames=frames,fps=24,seconds=6,width=896,height=672,samples=5,codec="H.264",audio=False)

def clay_study():
    # AO emphasizes the real perforated geometry. It has no effect on the saved materials.
    tree=clay.node_tree
    ao=tree.nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value=.009
    ao.inputs["Color"].default_value=lin("C4C9CA")
    ao.samples=6
    tree.links.new(ao.outputs['Color'],tree.nodes.get("Principled BSDF").inputs['Base Color'])
    for o in radio.all_objects:
        for slot in o.material_slots:slot.material=clay
    floor=studio.objects["Studio · cyclorama"]
    floor.data.materials[0]=material("Slate background","526271",.91)
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value=.28
    studio.objects['Key · silk'].location=mm((-364,-106,212))
    key=studio.objects['Key · silk']
    key.rotation_euler=(Vector((0,0,.045))-key.location).to_track_quat('-Z','Y').to_euler()
    key.data.size=.135
    key.data.size_y=.19
    key.data.energy=6.5
    studio.objects["Fill · vertical strip"].data.energy=1.2
    studio.objects["Rim · horizon"].data.energy=5.9
    camera(-29,24,442)

def dimensions(objects):
    pts=[o.matrix_world @ Vector(corner) for o in objects if o.type=='MESH' for corner in o.bound_box]
    return [round((max(p[i] for p in pts)-min(p[i] for p in pts))/MM,3) for i in range(3)]

def verify():
    bpy.ops.wm.open_mainfile(filepath=str(OUT/"scene.blend"),load_ui=False,use_scripts=False)
    scene=bpy.context.scene
    radio=bpy.data.collections["DUNE 01 | radio"]
    size=dimensions(radio.all_objects)
    files=bpy.utils.blend_paths(absolute=True,packed=False)
    if files:raise ValueError("External dependencies in blend: "+str(files))
    if not scene.camera or scene.render.engine!='CYCLES':
        raise ValueError("Scene does not reopen with render camera and Cycles")
    if any(abs(a-b)>.05 for a,b in zip(size,(180,90,100))):
        raise ValueError("Unexpected product dimensions: "+str(size))
    count=len(radio.all_objects)
    holes=next(int(o.name.split(" · ")[1].split()[0]) for o in radio.all_objects if o.name.startswith("Grille · "))
    report=dict(blendReopened=True,externalFiles=files,meshObjects=count,perforations=holes,
                dimensionsMm=dict(zip(["width","depth","height"],size)),
                cameraMm=scene.camera.data.lens,lights=sum(o.type=="LIGHT" for o in scene.objects))
    stamp("verifyBlend")
    glb=OUT/"model.glb"
    with glb.open("rb") as f:
        magic,version,length,json_len,kind=struct.unpack("<4sIII4s",f.read(20))
        if (magic,version,length,kind)!=(b"glTF",2,glb.stat().st_size,b"JSON"):
            raise ValueError("Invalid GLB format")
        spec=json.loads(f.read(json_len))
    if any(key in spec for key in ("cameras","images","animations")) or len(spec["meshes"])!=count:
        raise ValueError("Model should contain only the product")
    tris=sum(spec["accessors"][p["indices"]]["count"]//3 for m in spec["meshes"] for p in m["primitives"])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    bpy.context.view_layer.update()
    imported=dimensions(bpy.context.scene.objects)
    if any(abs(a-b)>.02 for a,b in zip(size,imported)):
        raise ValueError(f"GLB bounds differ: {size} vs {imported}")
    report.update(glbReimported=True,glbDimensionsMm=dict(zip(["width","depth","height"],imported)),
                  glbTriangles=tris,glbMeshes=len(spec["meshes"]),glbMaterials=len(spec["materials"]),
                  glbAxes="Y up, +Z front, metres")
    stamp("verifyGlb")
    images={}
    for filename,dimensions_px in [("hero.jpg",[1440,1080]),("wire.jpg",[1280,960])]:
        img=bpy.data.images.load(str(OUT/filename))
        images[filename]=list(img.size)
        if list(img.size)!=dimensions_px:raise ValueError("Invalid image dimensions: "+filename)
    report["imagePixels"]=images
    stamp("verifyImages")
    return report

def record(stats):
    stats['files']={}
    files=["scene.blend","model.glb","hero.jpg","wire.jpg"]
    if stats.get('video'):files.append('turntable.mp4')
    for name in files:
        asset=OUT/name
        stats['files'][name]=dict(bytes=asset.stat().st_size,sha256=hashlib.sha256(asset.read_bytes()).hexdigest())
    metrics=OUT/"metrics.json"
    metrics.write_text(json.dumps(stats,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    with zipfile.ZipFile(OUT/"blender.zip","w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for name in files+[metrics.name]:
            z.write(OUT/name,name)
        for name in ["README.md","build.py"]:
            source=Path(__file__).resolve().parent/name
            if source.is_file():z.write(source,name)

def main():
    if args.verify:
        print(json.dumps(verify(),indent=2,ensure_ascii=False),flush=True)
        return
    build()
    stamp("modeling")
    setup()
    stamp("lighting")
    if args.preview:
        render("preview",880,8)
        return
    stats=dict(title="DUNE / 01",software=bpy.app.version_string,renderer="Cycles CPU",
               threads=scene.render.threads,heroSamples=28,claySamples=18)
    save()
    render("hero")
    if args.turn:
        stats["video"]=spin()
        scene.render.use_persistent_data=False
        scene.render.image_settings.quality=94
    clay_study()
    render("wire",1280,18)
    stats.update(verify())
    stats["seconds"]=times
    stats["totalSeconds"]=round(sum(times.values()),3)
    record(stats)

if __name__=="__main__":
    main()
