import { WORLD, isSolid } from './config.js';

/* 玩家:脚底坐标 + AABB 碰撞,分步移动防穿模 */

export class Player {
  constructor(world, x, z) {
    this.world = world;
    this.pos = { x: x + 0.5, y: 0, z: z + 0.5 };
    this.vel = { x: 0, y: 0, z: 0 };
    this.onGround = false;
    this.home = { x: x + 0.5, z: z + 0.5 };
    this.pos.y = this.groundY(x, z);
  }

  /* 该列最上方固体块的顶面 */
  groundY(x, z) {
    for (let y = WORLD.maxBuildY; y >= 0; y--)
      if (isSolid(this.world.get(x, y, z))) return y + 1;
    return WORLD.waterLevel + 1;
  }

  collides(px, py, pz) {
    const R = WORLD.playerRadius;
    const x0 = Math.floor(px - R), x1 = Math.floor(px + R);
    const y0 = Math.floor(py), y1 = Math.floor(py + WORLD.playerHeight - 0.001);
    const z0 = Math.floor(pz - R), z1 = Math.floor(pz + R);
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++)
        for (let z = z0; z <= z1; z++)
          if (isSolid(this.world.get(x, y, z))) return true;
    return false;
  }

  tryMove(dx, dy, dz) {
    const p = this.pos;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / 0.25));
    dx /= steps; dy /= steps; dz /= steps;
    let grounded = false;
    for (let s = 0; s < steps; s++) {
      p.x += dx;
      if (this.collides(p.x, p.y, p.z)) { p.x -= dx; this.vel.x = 0; }
      p.z += dz;
      if (this.collides(p.x, p.y, p.z)) { p.z -= dz; this.vel.z = 0; }
      p.y += dy;
      if (this.collides(p.x, p.y, p.z)) {
        p.y -= dy; this.vel.y = 0;
        if (dy < 0) grounded = true;
      }
    }
    this.onGround = grounded;
  }

  respawn() {
    this.pos.x = this.home.x;
    this.pos.z = this.home.z;
    this.pos.y = this.groundY(Math.floor(this.pos.x), Math.floor(this.pos.z));
    this.vel.x = this.vel.y = this.vel.z = 0;
  }
}
