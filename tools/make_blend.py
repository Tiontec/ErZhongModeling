import bpy,os,math,mathutils
from mathutils import Vector
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
out=root / "generated"
out.mkdir(exist_ok=True)
spawn=json.loads((out / "spawn.json").read_text(encoding="utf-8"))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
sc.render.engine='CYCLES'
sc.cycles.samples=32
sc.cycles.use_denoising=False
sc.cycles.max_bounces=3
sc.cycles.diffuse_bounces=1
sc.cycles.glossy_bounces=1
sc.cycles.transparent_max_bounces=14
sc.render.resolution_x=3840
sc.render.resolution_y=2160
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='JPEG'
sc.render.image_settings.quality=95
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=.35
bpy.ops.import_scene.gltf(filepath=str(out/'campus.glb'),merge_vertices=False)
print('Imported',len(sc.objects),sum(len(o.data.polygons) for o in sc.objects if o.type=='MESH'))
for ob in sc.objects:
    if ob.type!='MESH':continue
    if ob.name.startswith('树冠') or ob.name.startswith('绿篱'):
        for mat in ob.data.materials:
            bs=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
            if bs:
                bs.inputs['Specular IOR Level'].default_value=.12
                if bs.inputs['Base Color'].links:
                    mat.node_tree.links.new(bs.inputs['Base Color'].links[0].from_socket,bs.inputs['Emission Color'])
                    bs.inputs['Emission Strength'].default_value=.24
bpy.ops.import_scene.gltf(filepath=str(out/'walker.glb'))
for ob in sc.objects:
    if ob.type=='ARMATURE':
        print('BONES',len(ob.data.bones), 'actions',list(bpy.data.actions.keys()))
        ob.location=Vector((spawn['x'],-spawn['z'],.016))
        ob.rotation_mode='XYZ'
        ob.rotation_euler.z=spawn['yaw']
        for action in bpy.data.actions:action.use_fake_user=True
        if ob.animation_data: ob.animation_data.action=next((a for a in bpy.data.actions if 'Idle' in a.name),None)
sc.world=bpy.data.worlds.new('晴空')
sc.world.use_nodes=True
nt=sc.world.node_tree
bg=nt.nodes.get('Background')
sky=nt.nodes.new('ShaderNodeTexEnvironment')
sky.image=bpy.data.images.load(os.path.join(root,'src/assets/sky.jpg'))
sky.location=(-620,0)
nt.links.new(sky.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.91
bpy.ops.object.light_add(type='SUN',location=(-85,56,100))
sun=bpy.context.object
sun.data.energy=3.3
sun.data.angle=math.radians(2)
sun.data.color=(1,.894,.75)
sun.rotation_euler=Vector((-120,-98,-184)).to_track_quat('-Z','Y').to_euler()
def camera(name,p,t,lens):
    bpy.ops.object.camera_add(location=(p[0],-p[2],p[1]))
    o=bpy.context.object
    o.name=name;o.data.lens=lens;o.data.clip_end=3000
    o.rotation_euler=(Vector((t[0],-t[2],t[1]))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
cams=[camera('01｜正门',(.8,4.3,-29),(1,6.64,1),22),
      camera('02｜教学区航拍',(-296,134,-93),(-103,8,55),32),
      camera('03｜综合楼',(0,3,20),(0,12,66),25),
      camera('04｜竹影小径',(spawn['x']-3.85,2.1,spawn['z']-1.65),(spawn['x'],1.49,spawn['z']),18),
      camera('05｜校园全景',(45,273,436),(-18,0,145),23),
      camera('06｜常青文化广场',(-99,3,66),(-102,9,115),25)]
sc.camera=cams[1]
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        s=a.spaces.active;s.clip_end=3500;s.region_3d.view_distance=260
        s.region_3d.view_location=Vector((0,-147,4));s.region_3d.view_perspective='CAMERA'
        s.overlay.show_overlays=False;s.shading.color_type='TEXTURE';s.shading.light='STUDIO'
sc.render.filepath='//ErZhong-4K.jpg'
bpy.ops.object.select_all(action='DESELECT')

# Keep every mesh in its original world position. Regroup only the scene links.
groups={}
for label,color in [
    ('01 建筑与连廊','COLOR_04'),('02 道路与铺装','COLOR_05'),
    ('03 球场与跑道','COLOR_02'),('04 竹林与绿化','COLOR_03'),
    ('05 校园设施与标识','COLOR_01'),('06 周边楼宇与远山','COLOR_08'),
    ('07 人物与骨骼','COLOR_07'),('08 相机与阳光','COLOR_06')]:
    coll=bpy.data.collections.new(label)
    coll.color_tag=color
    sc.collection.children.link(coll)
    groups[int(label[:2])]=coll
ground_names={'grass':'草地','path':'校道','street':'市政道路','sidewalk':'人行砖道','stone':'广场与道沿','forecourt':'广场地砖','court':'篮球场地面','run':'球场缓冲区','teal':'球场面层'}
part_names={'block':'设施构件','ball':'灯饰与装饰','ring':'篮球圈','pole':'立柱与灯杆'}
for ob in list(sc.objects):
    if any(c.name.startswith('glTF_not_exported') for c in ob.users_collection):
        continue
    name=ob.name.split('.')[0]
    if ob.type in {'CAMERA','LIGHT'}:
        group=8
        if ob.type=='LIGHT':ob.name='阳光'
    elif ob.type in {'EMPTY','ARMATURE'} or ob.parent and ob.parent.type=='ARMATURE':
        group=7
        if ob.type=='EMPTY':ob.name='漫游者'
        if ob.type=='MESH':ob.name='人物 · 校服与背包'
        if ob.type=='ARMATURE':
            ob.show_in_front=True
            ob.data.display_type='STICK'
    elif name.startswith(('竹竿','竹叶','树冠','树干','绿篱')):group=4
    elif name in ground_names:
        group=3 if name in {'court','run','teal'} else 2
        ob.name=ground_names[name]
    elif name.startswith('道路、广场、运动场'):
        w,d,h=sorted(ob.dimensions)
        if h>150:group=3;ob.name='田径场及足球场标线'
        elif h>25:group=3;ob.name='篮球场标线'
        elif h>15:group=2;ob.name='校门禁停网格'
        else:group=2;ob.name='人行横道'
    elif name in part_names:
        group=3 if name=='ring' else 6 if ob.dimensions.z>36 else 5
        ob.name='周边建筑构件' if group==6 else part_names[name]
    elif name in {'远山','校园景观'}:
        group=6
        if name=='校园景观':ob.name='校外住宅'
    elif name.startswith(('正门','综合楼','教学楼','宿舍楼','实验楼','连廊','德洋楼','仁学园','饭堂')):
        group=1
    else:group=5
    old=list(ob.users_collection)
    groups[group].objects.link(ob)
    for c in old:c.objects.unlink(ob)
    if ob.type=='MESH':ob.data.name=ob.name
sc.frame_start=0
sc.frame_end=72
sc.frame_set(1)
sc['模型说明']='高州二中校园外景 · 楼距、标高、竹林位置及周边环境为估算'
sc['坐标约定']='单位为米。正门为原点，Blender 的 +X 朝宿舍区，-Y 朝田径场，+Z 向上。'
sc['人物动作']='选中校服骨架，在动作编辑器切换 Idle / Walk / Run / Jump。移动轨迹由网页版实时计算。'
sc['漫游网址']='https://tiontec.github.io/ErZhongModeling/'
for i in bpy.data.images:
    if i.name=='sky.jpg' and i.packed_file:
        i.filepath='//textures/sky.jpg'
print('Collections',[(c.name,len(c.objects)) for c in groups.values()])
print('Cameras',len([o for o in sc.objects if o.type=='CAMERA']))
print('Unpacked',[(i.name,i.filepath) for i in bpy.data.images if i.source=='FILE' and not i.packed_file])
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'ErZhong.blend'),compress=True)
