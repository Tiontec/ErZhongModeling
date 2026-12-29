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
sc.cycles.samples=160
sc.cycles.use_adaptive_sampling=True
sc.cycles.adaptive_threshold=.012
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
# The real-time shader dome must not occlude the Cycles environment.
for ob in list(sc.objects):
    if ob.name=='薄云与天光': bpy.data.objects.remove(ob,do_unlink=True)
print('Imported',len(sc.objects),sum(len(o.data.polygons) for o in sc.objects if o.type=='MESH'))
# Give both pools editable, animated ripples in Cycles. Use object coordinates
# to keep the wavelength consistent between the rectangular and circular pools.
water=bpy.data.materials.new('水景 · 碧水流纹')
water.use_nodes=True
water.diffuse_color=(.024,.152,.136,1)
nt=water.node_tree
bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
bs.inputs['Base Color'].default_value=water.diffuse_color
bs.inputs['Roughness'].default_value=.12
bs.inputs['Transmission Weight'].default_value=.26
bs.inputs['IOR'].default_value=1.333
coords=nt.nodes.new('ShaderNodeTexCoord')
coords.location=(-1120,0)
offset=nt.nodes.new('ShaderNodeVectorMath')
offset.operation='ADD'
offset.location=(-920,0)
nt.links.new(coords.outputs['Object'],offset.inputs[0])
noise=nt.nodes.new('ShaderNodeTexNoise')
noise.location=(-710,0)
noise.noise_dimensions='4D'
noise.inputs['Scale'].default_value=3.1
noise.inputs['Detail'].default_value=2.
for frame in [0,72]:
    offset.inputs[1].default_value=(frame*.004,-frame*.003,0.)
    offset.inputs[1].keyframe_insert('default_value',frame=frame)
    noise.inputs['W'].default_value=frame*.012
    noise.inputs['W'].keyframe_insert('default_value',frame=frame)
nt.links.new(offset.outputs['Vector'],noise.inputs['Vector'])
bump=nt.nodes.new('ShaderNodeBump')
bump.location=(-380,0)
bump.inputs['Strength'].default_value=.37
bump.inputs['Distance'].default_value=.047
nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
for ob in sc.objects:
    if ob.type!='MESH':continue
    if '水面' in ob.name:
        ob.data.materials.clear()
        ob.data.materials.append(water)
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
sc.world=bpy.data.worlds.new('薄云与天光')
sc.world.use_nodes=True
nt=sc.world.node_tree
bg=nt.nodes.get('Background')
sky=nt.nodes.new('ShaderNodeTexEnvironment')
sky.image=bpy.data.images.load(os.path.join(root,'src/assets/sky.jpg'))
sky.location=(-620,0)
cloud=nt.nodes.new('ShaderNodeMixRGB')
cloud.location=(-340,0)
cloud.inputs[0].default_value=.31
cloud.inputs[2].default_value=(.62,.75,.87,1)
nt.links.new(sky.outputs[0],cloud.inputs[1])
nt.links.new(cloud.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.91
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
      camera('03｜永盛楼',(0,3,20),(0,12,66),25),
      camera('04｜竹影小径',(spawn['x']-3.85,2.1,spawn['z']-1.65),(spawn['x'],1.49,spawn['z']),18),
      camera('05｜校园全景',(45,273,436),(-18,0,145),23),
      camera('06｜常青文化广场',(-99,3,66),(-102,9,115),25),
      camera('07｜教学楼⑤水池',(-184.5,2.57,12),(-179,.95,12),21),
      camera('08｜学生饭堂',(174,3.8,198),(196,6.6,186),20),
      camera('09｜五层看庭院',(-182.7,16.67,.59),(-179,2,12),20),
      camera('10｜楼梯间',(-158.8,1.62,-2.55),(-158.85,2.59,-8.6),18),
      camera('11｜教室',(-165.3,1.63,-2.95),(-160.31,1.27,-9.42),19),
      camera('12｜球场台阶',(-9,1.72,97),(-12,2,108.5),21),
      camera('13｜⑥号楼天台',(-179,24.2,-5),(-179,23,5),20),
      camera('14｜办公室',(-169.6,1.62,-2.8),(-169.6,1.26,-10),17),
      camera('15｜男生宿舍台阶',(52,1.62,140),(66,3.8,139),15),
      camera('16｜Model 3',(-46.12,2.2,74.64),(-42.12,.78,70),34),
      camera('17｜四栋宿舍围合',(21,106,120),(114,5,183),22),
      camera('18｜球场北侧',(-36,29,84),(-10,1,117),19),
      camera('19｜⑥号楼六层外廊',(-163,20.42,1.56),(-179,18.65,.6),18),
      camera('20｜高二（25）班课桌',(-166.426,4.914,-6.975),(-165.18,4.843,-6.74),25),
      camera('21｜洗漱阳台',(-155.372,5.388,-1.19),(-153,4.639,-2.595),17),
      camera('22｜二层男厕所',(-154.065,5.417,-4.44),(-154.089,4.916,-10),16),
      camera('23｜二层女厕所',(-204.126,5.414,-4.28),(-203.82,4.908,-10),16),
      camera('24｜林间小道',(-144.7,1.63,6.3),(-144.7,1.08,-5),19),
      camera('25｜兴学东二路',(-40,1.63,260),(-50,1.79,259.4),20),
      camera('26｜羽毛球场观礼台',(5.15,2.12,253),(7.43,.32,235),19),
      camera('27｜田径场大榕树',(-46.1,1.63,224.9),(-54.07,2.1,233.7),19),
      camera('28｜成功门',(-140.49,1.64,99),(-149,1.96,99),22),
      camera('29｜西门',(-200,1.62,50.1),(-219,2.54,52),19),
      camera('30｜地下车库',(-208.44,1.62,-20.69),(-186,-2.18,-20.69),18),
      camera('31｜德洋楼锦鲤池',(-98.8,3.39,106.76),(-100.6,.92,103.3),18),
      camera('32｜林荫石阶',(34,1.63,70),(34,2.76,81),19),
      camera('33｜高三楼旁台阶',(-77.5,1.63,30.5),(-77.5,2.16,40),19),
      camera('34｜综合楼门厅',(0,3.55,65.5),(0,3.87,75),19),
      camera('35｜树人广场',(-43.32,2.2,108.85),(-80,4.3,104.7),19),
      camera('36｜田径场主席台',(-71,2.1,307.2),(-54.8,5.2,320.4),21),
      camera('37｜办公室门廊',(-169.6,16.65,1.84),(-169.6,16.58,-1.78),17),
      camera('38｜球场总览',(8,103,182),(7.996,0,182),21),
      camera('39｜教学楼①楼层索引',(-89.65,1.68,-2.91),(-92.1,1.82,-2.95),25)]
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
    ('07 人物与骨骼','COLOR_07'),('08 相机与阳光','COLOR_06'),('09 Model 3 焕新版','COLOR_01'),('10 光能装备','COLOR_02')]:
    coll=bpy.data.collections.new(label)
    coll.color_tag=color
    sc.collection.children.link(coll)
    groups[int(label[:2])]=coll
ground_names={'tileApron':'中庭铺装','grass':'草地','path':'校道','street':'市政道路','sidewalk':'人行砖道',
    'stone':'广场与道沿','forecourt':'广场地砖','inset':'花纹地砖','soil':'树下土坡',
    'court':'球场蓝色地面','run':'篮球场红色面层','green':'篮球场绿色面层','sky':'羽毛球场蓝色面层'}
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
    elif name in {'赤木 AK','银钢左轮'}:group=10
    elif name.startswith('Model 3'):group=9
    elif name.startswith(('竹竿','竹叶','树冠','树干','绿篱')):group=4
    elif name.startswith(('兴学西路 · ','清华路 · ','树人广场 · ')):group=2
    elif name.startswith('林间小道 · '):group=4 if '苏铁' in name else 5
    elif name.startswith('田径场主席台'):group=3
    elif name in ground_names:
        group=3 if name in {'court','run','green','sky'} else 2
        ob.name=ground_names[name]
    elif name.startswith('道路、广场、运动场'):
        w,d,h=sorted(ob.dimensions)
        if h>150:group=3;ob.name='田径场及足球场标线'
        elif h>80:group=3;ob.name='羽毛球场标线'
        elif h>25:group=3;ob.name='篮球场标线'
        elif abs(h-14)<.1:group=3;ob.name='羽毛球场标线'
        elif abs(h-19)<.1:group=3;ob.name='浅蓝色小场标线'
        elif h>15:group=2;ob.name='校门禁停网格'
        else:group=2;ob.name='人行横道'
    elif name in part_names:
        group=3 if name=='ring' else 6 if ob.dimensions.z>36 else 5
        ob.name='周边建筑构件' if group==6 else part_names[name]
    elif name in {'远山','校园景观'}:
        group=6
        if name=='校园景观':ob.name='校外住宅'
    elif name.startswith(('正门','永盛楼','综合楼','教学楼','学生公寓','宿舍楼','实验楼','连廊','德洋楼','饭堂')):
        group=1
    else:group=5
    old=list(ob.users_collection)
    groups[group].objects.link(ob)
    for c in old:c.objects.unlink(ob)
    if ob.type=='MESH':ob.data.name=ob.name
# A linked ceiling area light in each room lets interior cameras render
# with the roof in place. All rooms share one editable light definition.
panel=bpy.data.lights.new('教室 · 灯带',type='AREA')
panel.shape='RECTANGLE'
panel.size=5.7
panel.size_y=10.8
panel.color=(1,.955,.89)
panel.energy=960
for ob in list(groups[1].objects):
    if ob.name.startswith(('教学楼','实验楼')) and ob.name.endswith(('室','班','厕所')):
        light=bpy.data.objects.new(ob.name+' · 照明',panel)
        light.location=ob.matrix_world @ Vector((0,0,0))
        # glTF local +Z is floor depth, converted to -Y during import.
        light.location.z+=2.93
        light.location.y+=1.33 if ob.name[3] in '136' else -1.33
        groups[8].objects.link(light)
groups[10].hide_render=True
groups[10].hide_viewport=True
sc.frame_start=0
sc.frame_end=72
sc.frame_set(1)
sc['模型说明']='竹影二中 2.7.3 · 教学楼六层，按 2026–2027 学年第一学期分布图标注 98 个班。每层两间办公室，西女厕、东男厕，七楼为天台。四栋宿舍各六层，带围网和连廊。楼距、标高和室内尺寸根据实拍及简图估算。'
sc['新增视角']='相机 19 至 23 对应⑥号楼外廊、课桌和卫生间。相机 24 至 27 对应林间小道、兴学东二路、羽毛球场和田径场榕树。相机 28 至 32 对应成功门、西门、地库、德洋楼锦鲤池和林荫石阶。相机 33、34 为高三楼旁台阶和综合楼门厅。相机 35 从清华路一侧看树人广场。相机 36 从外道看升旗台与田径场主席台。相机 37–39 对应办公室门廊、球场总览和楼层索引。'
sc['坐标约定']='单位为米。正门为原点，Blender 的 +X 朝宿舍区，-Y 朝田径场，+Z 向上。'
sc['人物动作']='选中校服骨架，在动作编辑器切换 Idle / Walk / Run / Jump。移动轨迹由网页版实时计算。'
sc['漫游网址']='https://tiontec.github.io/ErZhongModeling/play/'
for i in bpy.data.images:
    if i.name=='sky.jpg' and i.packed_file:
        i.filepath='//textures/sky.jpg'
print('Collections',[(c.name,len(c.objects)) for c in groups.values()])
print('Cameras',len([o for o in sc.objects if o.type=='CAMERA']))
print('Unpacked',[(i.name,i.filepath) for i in bpy.data.images if i.source=='FILE' and not i.packed_file])
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'ErZhong.blend'),compress=True)
