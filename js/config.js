/* 全局配置与方块定义 */

export const WORLD = {
  size: 192,          // 世界边长(格)
  chunk: 16,          // 区块边长(格)
  viewRadius: 3,      // 玩家周围加载的区块半径(区块数)
  waterLevel: 2,      // 全局水位
  maxBuildY: 40,      // 最大可渲染高度
  dayLength: 180,     // 一天长度(秒)
  gravity: 22,
  jumpSpeed: 8,
  walkSpeed: 4.5,
  sprintSpeed: 8,
  reach: 6,           // 方块交互距离
  playerRadius: 0.3,
  playerHeight: 1.8,
  eyeHeight: 1.6,
  saveKey: 'mc-web-save-v1',
};

export const BLOCKS = {
  grass:  { name: '草方块', color: '#5daa3c', solid: true,  transparent: false },
  dirt:   { name: '泥土',   color: '#7e5a3a', solid: true,  transparent: false },
  stone:  { name: '石头',   color: '#808080', solid: true,  transparent: false },
  sand:   { name: '沙子',   color: '#d8cf8a', solid: true,  transparent: false },
  wood:   { name: '原木',   color: '#69492a', solid: true,  transparent: false },
  planks: { name: '木板',   color: '#b8996a', solid: true,  transparent: false },
  leaves: { name: '树叶',   color: '#3a7c2c', solid: true,  transparent: false },
  glass:  { name: '玻璃',   color: '#bfe6f2', solid: true,  transparent: true },
  water:  { name: '水',     color: '#3d71d6', solid: false, transparent: true },
};

export const HOTBAR = ['grass', 'dirt', 'stone', 'sand', 'wood', 'planks', 'leaves', 'glass'];

export const isSolid = t => !!t && BLOCKS[t].solid;
export const isTransparent = t => !!t && BLOCKS[t].transparent;
