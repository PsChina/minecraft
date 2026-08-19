import { WORLD } from './config.js';

/* 本地存档:世界本身可由噪声复算,只需保存玩家改动 + 最后位置 */

export class SaveSystem {
  constructor(world, toast, getPosition) {
    this.world = world;
    this.toast = toast;
    this.getPosition = getPosition;
    this.timer = null;
  }

  /* 改动后延迟 1.5s 落盘,避免频繁写 localStorage */
  schedule() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), 1500);
  }

  save() {
    const edits = [...this.world.edits].map(([k, t]) => {
      const [x, y, z] = k.split(',').map(Number);
      return [x, y, z, t];
    });
    const pos = this.getPosition();
    try {
      localStorage.setItem(WORLD.saveKey, JSON.stringify({
        v: 1, edits,
        pos: [Math.round(pos.x * 10) / 10, Math.round(pos.y * 10) / 10, Math.round(pos.z * 10) / 10],
      }));
      this.toast(`已自动保存(${edits.length} 处改动)`);
    } catch {
      this.toast('保存失败:localStorage 不可用');
    }
  }

  /* 返回加载到的位置,无存档返回 null */
  load() {
    let raw = null;
    try { raw = localStorage.getItem(WORLD.saveKey); } catch { return null; }
    if (!raw) return null;
    try {
      const { edits = [], pos = null } = JSON.parse(raw);
      for (const [x, y, z, t] of edits) this.world.edits.set(x + ',' + y + ',' + z, t);
      return pos;
    } catch {
      return null;
    }
  }

  clear() {
    try { localStorage.removeItem(WORLD.saveKey); } catch { /* ignore */ }
  }
}
