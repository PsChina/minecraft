/* 确定性伪随机 + 值噪声。无种子参数 => 世界每次生成都一致,
   因此存档只需保存玩家改动。 */

export function rand2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = rand2(xi, zi), b = rand2(xi + 1, zi);
  const c = rand2(xi, zi + 1), d = rand2(xi + 1, zi + 1);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

export function heightAt(x, z) {
  const h = Math.floor(vnoise(x * 0.045 + 100, z * 0.045 + 100) * 9 +
                       vnoise(x * 0.18 + 100, z * 0.18 + 100) * 3);
  return Math.max(0, Math.min(10, h));
}

export function hasTree(x, z) {
  return rand2(x * 7.3 + 3.7, z * 9.1 + 1.3) < 0.03;
}
