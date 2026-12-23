# 竹影二中 · 高州市第二中学 3D 漫游

<img src="src/author/tiontec.jpg" width="32" height="32" alt="" align="absmiddle"> 作者：[雾峥奕](https://github.com/Tiontec)

**[下载单文件 ZIP（约 2.4 MB）](https://raw.githubusercontent.com/Tiontec/ErZhongModeling/main/ErZhong-HTML.zip)**　·　[查看压缩包](ErZhong-HTML.zip)

解压 `ErZhong-HTML.zip`，用电脑浏览器打开里面唯一的文件 `ErZhong-Play.html`。

**[进入校园，开始漫游](https://tiontec.github.io/ErZhongModeling/)**　·　[下载含许可说明的离线版，约 2.4 MB](https://github.com/Tiontec/ErZhongModeling/raw/refs/heads/main/ErZhong-Play.zip)

从竹叶下的小径出发，穿过教学区，到篮球场和田径场走走。点右上角的 **无人机** 就能从空中看校园，切回步行会回到起飞的位置。

[![竹影小径的开场画面，点图进入校园](preview/01-spawn.jpg)](https://tiontec.github.io/ErZhongModeling/)

### 手机扫码进入

<a href="https://tiontec.github.io/ErZhongModeling/"><img src="preview/play-qr.png" alt="扫码打开高州二中校园漫游" width="154"></a>

直达网址　https://tiontec.github.io/ErZhongModeling/

建议用支持 WebGL 2 的新版浏览器横屏打开。左手推摇杆，右手滑动画面转向。右下角按键控制奔跑、跳跃，飞行时改为升降。点左上角地图，可直达正门、教学楼、饭堂、运动场等 10 个地点。

![手机横屏操作](preview/07-mobile.jpg)

### 电脑操作

| 想做什么 | 操作 |
| --- | --- |
| 移动、跑步、跳跃 | W A S D 移动，按住 Shift 奔跑，空格跳跃 |
| 环顾四周 | 拖动画面或按方向键，单击锁定鼠标，Esc 释放 |
| 切换视角 | V 切换第一、第三人称，滚轮调整距离 |
| 航拍 | F 起飞或返回，E 上升，Q 下降，Shift 加速，滚轮变焦 |
| 找路 | M 打开地图，R 回到竹林 |
| 保存照片 | P 保存不带界面的 PNG |
| 调画质 | H 打开设置，可选流畅、均衡、精细 |

### 在线与离线

页面把代码、贴图和物理引擎都打包在一个 HTML 文件里，不需要登录或另装插件。若手机内置浏览器无法显示场景，可复制链接到系统浏览器。画面不流畅时，点右上角问号，把画质切到「流畅」。

中国大陆不同网络的访问速度可能有差异。电脑可下载含许可说明的离线包，解压后用浏览器打开其中的 `index.html`。仓库中也保存了[同一份离线包](ErZhong-Play.zip)。

| 无人机视角 | 教学区 |
| --- | --- |
| ![从运动区向教学区俯瞰](preview/04-aerial.jpg) | ![教学区的楼宇与连廊](preview/03-courtyards.jpg) |

### 建模范围

这是依据校园简图、实景照片和视频制作的非官方校园外景模型。现阶段可在室外道路、广场、运动区和部分台阶活动。楼内房间未建模。楼距、标高、竹林位置和部分外立面细节按画面估算，后续可用实测尺寸和标注照片校准。

### 开发与校准

- [docs/index.html](docs/index.html) 是打包后的单文件成品。仓库根目录的 `index.html` 是开发入口。
- [src/locations.js](src/locations.js) 记录出生点、朝向和竹丛坐标。以正门为原点，横向朝宿舍区为 +X，纵向朝田径场为 +Z，Y 为高度，长度单位为米。
- [src/terrain.js](src/terrain.js)、[src/architecture.js](src/architecture.js) 和 [src/campus.js](src/campus.js) 分别负责地面道路、建筑和校园设施。[src/motion.js](src/motion.js) 管理物理碰撞和地图地点。
- 使用 Three.js 和 Rapier 3D。[素材来源和许可说明](docs/licenses/credits.txt)随成品提供。

开发时建议使用 Node.js 22.12 或更新的 LTS 版本。

```sh
npm ci
npm run dev
```

执行 `npm run build` 会生成 `dist/index.html`。安装 Chromium 后可运行 `npm test` 检查人物移动、碰撞、地图、触摸和飞行。可通过 `npx playwright install chromium` 安装测试浏览器。

网站由 `gh-pages` 分支根目录发布。更新版本时，把构建产物同步到主分支的 `ErZhong-HTML.zip`（内含 `ErZhong-Play.html`）、`docs/index.html` 和发布分支的 `index.html`，同时更新离线包及同内容的网络测试页 `globalping-play.html`。

### 导出校园模型和人物动作

在项目根目录安装好依赖和 Chromium 后，可以使用随附的[导出工具](tools)重新生成 3D 文件。中文牌匾使用系统字体，建议先确认本机有中文字体。

```sh
node tools/export.mjs --views
blender -b --python-exit-code 1 -P tools/make_blend.py
```

第一步在 `generated/` 生成静态校园 `campus.glb`、带待机、行走、奔跑和跳跃动作的 `walker.glb`、出生点数据和三张 4K 画面。只需要模型时可以省略 `--views`。

第二步用 Blender 4.3.2 导入这两个 GLB 并写出 `generated/ErZhong.blend`，包含 8 个分组和 6 个机位。网页实时计算的物理碰撞、叶片摆动与路人不会随模型一起运行。再次导出前请另存手工改过的工程。
