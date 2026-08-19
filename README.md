# 我的世界 · Web 版

浏览器里跑的体素沙盒:192×192 世界、区块流式加载、昼夜循环、本地存档。

## 运行

浏览器不允许 `file://` 直接加载 ES 模块,需要本地服务器:

```sh
./run.sh          # 或 python3 -m http.server 8000
# 打开 http://localhost:8000
```

首次加载需要联网(Three.js 从 unpkg 加载)。

## 操作

| 按键 | 动作 |
| --- | --- |
| WASD / 空格 / Shift | 移动 / 跳跃(水中为游泳)/ 冲刺 |
| 鼠标左键 / 右键 | 破坏 / 放置方块(底层不可破坏) |
| 1–8 | 选择:草 泥土 石头 沙子 原木 木板 树叶 玻璃 |
| Esc | 释放鼠标 |

## 模块结构

```
index.html          入口、样式、importmap
js/config.js        常量与方块表
js/noise.js         确定性噪声(地形可复算 => 存档只存改动)
js/textures.js      16x16 像素风程序化贴图
js/world.js         世界生成、16x16 区块流式加载、暴露面剔除、InstancedMesh
js/player.js        AABB 物理、分步碰撞
js/raycast.js       体素 DDA 光线(准星/放置)
js/sky.js           昼夜循环、渐变天空盒、星空、日月
js/save.js          localStorage 自动存档(改动 + 位置)
js/ui.js            快捷栏 / 提示气泡
js/main.js          场景装配与主循环
```
