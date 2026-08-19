import * as THREE from 'three';
import { WORLD, isTransparent } from './config.js';
import { heightAt, hasTree } from './noise.js';
import { buildMaterials } from './textures.js';

/* 世界数据 = 纯函数生成(可复算) + edits(玩家改动)。
   渲染按 16x16 区块流式加载,只实例化"暴露"的方块。 */

const C = WORLD.chunk;
const chunkKey = (cx, cz) => cx + ',' + cz;

export class World {
  constructor(scene) {
    this.scene = scene;
    this.edits = new Map();      // "x,y,z" -> 类型 或 null(挖成空气)
    this.trees = new Set();      // 预计算的树柱 "x,z"
    this.mats = buildMaterials();
    this.geo = new THREE.BoxGeometry(1, 1, 1);
    this.chunks = new Map();     // "cx,cz" -> Group
    this.dirty = new Set();      // 需要重建的区块
    const S = WORLD.size;
    for (let x = 3; x < S - 3; x++)
      for (let z = 3; z < S - 3; z++)
        if (hasTree(x, z) && heightAt(x, z) > WORLD.waterLevel + 1)
          this.trees.add(x + ',' + z);
  }

  key(x, y, z) { return x + ',' + y + ',' + z; }

  /* 地形/树/水在 (x,y,z) 处的生成类型 */
  generated(x, y, z) {
    const S = WORLD.size, WL = WORLD.waterLevel;
    if (x < 0 || z < 0 || x >= S || z >= S || y < 0 || y >= WORLD.maxBuildY) return null;
    const h = heightAt(x, z);
    if (y === 0) return 'stone';
    if (y <= h) {
      if (h <= WL) return (y === h || y === h - 1) ? 'sand' : 'stone';  // 浅水:沙
      return y === h ? 'grass' : y >= h - 2 ? 'dirt' : 'stone';
    }
    if (y <= WL && h < WL) return 'water';
    // 树:查自身及 8 邻是否属于某棵树的范围
    if (y >= h + 1 && y <= h + 6) {
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) {
          if (!this.trees.has((x - dx) + ',' + (z - dz))) continue;
          const dy = y - heightAt(x - dx, z - dz);
          if (dy >= 1 && dy <= 4 && dx === 0 && dz === 0) return 'wood';
          if (dy >= 4 && dy <= 6) {
            const e = Math.abs(dx) + Math.abs(dz);
            if (dy === 4 && e === 2) continue;   // 冠底层去角
            if (dy === 6 && e > 1) continue;     // 冠顶层十字
            return 'leaves';
          }
        }
    }
    return null;
  }

  get(x, y, z) {
    const k = this.key(x, y, z);
    return this.edits.has(k) ? this.edits.get(k) : this.generated(x, y, z);
  }

  /* 是否至少有一个面暴露(用于跳过完全被埋的方块) */
  exposed(x, y, z, t) {
    const n = this;
    const check = (x, y, z) => {
      const nt = n.get(x, y, z);
      return nt === null || (nt !== t && isTransparent(nt));
    };
    return check(x + 1, y, z) || check(x - 1, y, z) ||
           check(x, y + 1, z) || check(x, y - 1, z) ||
           check(x, y, z + 1) || check(x, y, z - 1);
  }

  edit(x, y, z, t) {
    this.edits.set(this.key(x, y, z), t);
    const cx = Math.floor(x / C), cz = Math.floor(z / C);
    this.dirty.add(chunkKey(cx, cz));
    if ((x & 15) === 0) this.dirty.add(chunkKey(cx - 1, cz));
    if ((x & 15) === 15) this.dirty.add(chunkKey(cx + 1, cz));
    if ((z & 15) === 0) this.dirty.add(chunkKey(cx, cz - 1));
    if ((z & 15) === 15) this.dirty.add(chunkKey(cx, cz + 1));
  }

  buildChunk(cx, cz) {
    const x0 = cx * C, z0 = cz * C;
    const pos = {};   // type -> [x,y,z, x,y,z, ...]
    for (let x = x0; x < x0 + C; x++)
      for (let z = z0; z < z0 + C; z++)
        for (let y = 0; y < WORLD.maxBuildY; y++) {
          const t = this.get(x, y, z);
          if (!t || !this.exposed(x, y, z, t)) continue;
          (pos[t] ??= []).push(x, y, z);
        }
    const group = new THREE.Group();
    const dummy = new THREE.Object3D();
    for (const [t, arr] of Object.entries(pos)) {
      const m = new THREE.InstancedMesh(this.geo, this.mats[t], arr.length / 3);
      m.frustumCulled = false;
      m.renderOrder = t === 'water' ? 10 : t === 'glass' ? 5 : 0;
      let i = 0;
      for (let j = 0; j < arr.length; j += 3) {
        if (t === 'water') {
          dummy.scale.set(1, 0.9, 1);
          dummy.position.set(arr[j] + 0.5, arr[j + 1] + 0.45, arr[j + 2] + 0.5);
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.position.set(arr[j] + 0.5, arr[j + 1] + 0.5, arr[j + 2] + 0.5);
        }
        dummy.updateMatrix();
        m.setMatrixAt(i++, dummy.matrix);
      }
      group.add(m);
    }
    this.scene.add(group);
    this.chunks.set(chunkKey(cx, cz), group);
  }

  disposeChunk(cx, cz) {
    const k = chunkKey(cx, cz), g = this.chunks.get(k);
    if (!g) return;
    this.scene.remove(g);
    for (const m of g.children) m.dispose();
    this.chunks.delete(k);
  }

  /* 每帧调用:重建脏区块、卸载远处、按预算加载近处 */
  update(px, pz) {
    const pcx = Math.floor(px / C), pcz = Math.floor(pz / C);
    const R = WORLD.viewRadius;
    const dist = (cx, cz) => Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz));
    let budget = 3;

    for (const k of [...this.dirty]) {
      const [cx, cz] = k.split(',').map(Number);
      if (dist(cx, cz) <= R && this.chunks.has(k)) {
        if (budget-- > 0) { this.dirty.delete(k); this.disposeChunk(cx, cz); this.buildChunk(cx, cz); }
      } else this.dirty.delete(k);   // 未构建的区块加载时自然用最新数据
    }

    for (const [k] of this.chunks) {
      const [cx, cz] = k.split(',').map(Number);
      if (dist(cx, cz) > R + 1) this.disposeChunk(cx, cz);
    }

    if (budget > 0) {
      const need = [];
      for (let dx = -R; dx <= R; dx++)
        for (let dz = -R; dz <= R; dz++) {
          const cx = pcx + dx, cz = pcz + dz;
          if (cx < 0 || cz < 0 || cx >= S() || cz >= S()) continue;
          if (!this.chunks.has(chunkKey(cx, cz))) need.push([Math.abs(dx) + Math.abs(dz), cx, cz]);
        }
      need.sort((a, b) => a[0] - b[0]);
      for (const [, cx, cz] of need) {
        this.buildChunk(cx, cz);
        if (--budget <= 0) break;
      }
    }
  }

  /* 找一个不在水里的出生点 */
  findSpawn() {
    const c = WORLD.size >> 1;
    for (let d = 0; d < 64; d++)
      for (let i = -d; i <= d; i++)
        for (const [x, z] of [[c + i, c + d], [c + i, c - d], [c + d, c + i], [c - d, c + i]]) {
          if (x < 0 || z < 0 || x >= WORLD.size || z >= WORLD.size) continue;
          if (heightAt(x, z) > WORLD.waterLevel) return [x, z];
        }
    return [c, c];
  }
}

const S = () => Math.floor(WORLD.size / C);
