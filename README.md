# 我的世界 · Web 版

浏览器里跑的体素沙盒:192×192 世界、区块流式加载、昼夜循环、本地存档。

> **本项目由 Qwen 3.8 Q2 在一次对话中生成**

## 运行

### 方式一：使用项目脚本（推荐）

```sh
chmod +x run.sh
./run.sh
```

然后打开浏览器访问 `http://localhost:8000`。

### 方式二：手动启动本地服务器

如果你安装了 Python 3，可以直接运行：

```sh
python3 -m http.server 8000
```

然后打开浏览器访问 `http://localhost:8000`。

### 方式三：使用 Node.js http-server

```sh
npx http-server -p 8000
```

然后打开浏览器访问 `http://localhost:8000`。

> **注意：** 由于浏览器的安全限制，ES Module 不能通过 `file://` 协议直接加载，必须使用 HTTP/HTTPS 服务器访问。首次加载需要联网（Three.js 从 unpkg CDN 加载）。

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
