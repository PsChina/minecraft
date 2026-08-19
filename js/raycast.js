/* 体素 DDA 光线步进:从相机沿方向找第一个命中方块
   返回 {x,y,z, nx,ny,nz}(命中面法线),用于高亮与放置位置 */

export function raycastVoxel(canHit, o, d, maxDist) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const stepX = d.x >= 0 ? 1 : -1, stepY = d.y >= 0 ? 1 : -1, stepZ = d.z >= 0 ? 1 : -1;
  const tDX = d.x !== 0 ? Math.abs(1 / d.x) : Infinity;
  const tDY = d.y !== 0 ? Math.abs(1 / d.y) : Infinity;
  const tDZ = d.z !== 0 ? Math.abs(1 / d.z) : Infinity;
  let tX = d.x !== 0 ? (x + (d.x > 0 ? 1 : 0) - o.x) / d.x : Infinity;
  let tY = d.y !== 0 ? (y + (d.y > 0 ? 1 : 0) - o.y) / d.y : Infinity;
  let tZ = d.z !== 0 ? (z + (d.z > 0 ? 1 : 0) - o.z) / d.z : Infinity;
  let nx = 0, ny = 0, nz = 0, t = 0;

  for (let i = 0; i < 300; i++) {
    if (canHit(x, y, z)) return { x, y, z, nx, ny, nz };
    if (tX < tY && tX < tZ)      { x += stepX; t = tX; tX += tDX; nx = -stepX; ny = 0; nz = 0; }
    else if (tY < tZ)            { y += stepY; t = tY; tY += tDY; nx = 0; ny = -stepY; nz = 0; }
    else                         { z += stepZ; t = tZ; tZ += tDZ; nx = 0; ny = 0; nz = -stepZ; }
    if (t > maxDist) return null;
  }
  return null;
}
