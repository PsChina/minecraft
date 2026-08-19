import * as THREE from 'three';

/* 16x16 像素风程序化贴图,每种方块返回材质(草/原木用 6 面材质数组) */

function makeTex(fill) {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  const img = g.createImageData(16, 16);
  fill(img.data);
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function noiseFill(d, base, vary) {
  for (let i = 0; i < d.length; i += 4) {
    const v = (Math.random() - 0.5) * vary;
    d[i] = base[0] + v; d[i + 1] = base[1] + v; d[i + 2] = base[2] + v; d[i + 3] = 255;
  }
}

export function buildMaterials() {
  const grassTopTex = makeTex(d => noiseFill(d, [96, 168, 62], 26));
  const dirtTex = makeTex(d => noiseFill(d, [126, 90, 58], 24));
  const grassSideTex = makeTex(d => {
    noiseFill(d, [126, 90, 58], 24);
    for (let x = 0; x < 16; x++) {
      const h = 3 + Math.floor(Math.random() * 3);
      for (let y = 0; y < h; y++) {
        const i = (y * 16 + x) * 4, v = (Math.random() - 0.5) * 22;
        d[i] = 96 + v; d[i + 1] = 168 + v; d[i + 2] = 62 + v;
      }
    }
  });
  const stoneTex = makeTex(d => noiseFill(d, [128, 128, 128], 22));
  const sandTex = makeTex(d => noiseFill(d, [216, 207, 138], 20));
  const woodSideTex = makeTex(d => {
    for (let i = 0; i < 256; i++) {
      const x = i % 16;
      const shade = x % 4 === 0 ? -18 : x % 4 === 2 ? 8 : 0;
      const v = (Math.random() - 0.5) * 14;
      const j = i * 4;
      d[j] = 105 + shade + v; d[j + 1] = 74 + shade + v; d[j + 2] = 40 + shade + v; d[j + 3] = 255;
    }
  });
  const woodTopTex = makeTex(d => noiseFill(d, [160, 132, 84], 16));
  const planksTex = makeTex(d => {
    noiseFill(d, [176, 148, 102], 18);
    for (let y = 0; y < 16; y += 4)
      for (let x = 0; x < 16; x++) {
        const i = (y * 16 + x) * 4;
        d[i] -= 26; d[i + 1] -= 26; d[i + 2] -= 22;
      }
  });
  const leafTex = makeTex(d => noiseFill(d, [58, 124, 44], 30));
  const glassTex = makeTex(d => {
    for (let i = 0; i < 256; i++) d[i * 4 + 3] = 0;                 // 全透明
    for (let p = 0; p < 16; p++) {                                  // 边框
      for (const [x, y] of [[p, 0], [p, 15], [0, p], [15, p]]) {
        const i = (y * 16 + x) * 4;
        d[i] = 190; d[i + 1] = 230; d[i + 2] = 240; d[i + 3] = 160;
      }
    }
    for (let y = 3; y < 9; y++) {                                    // 斜向高光
      const i = (y * 16 + (3 + (y - 3))) * 4;
      d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = 100;
    }
  });
  const waterTex = makeTex(d => noiseFill(d, [61, 113, 214], 30));

  const mat = t => new THREE.MeshLambertMaterial({ map: t });
  /* BoxGeometry 面顺序: +x, -x, +y(上), -y(下), +z, -z */
  return {
    grass: [mat(grassSideTex), mat(grassSideTex), mat(grassTopTex), mat(dirtTex), mat(grassSideTex), mat(grassSideTex)],
    dirt: mat(dirtTex),
    stone: mat(stoneTex),
    sand: mat(sandTex),
    wood: [mat(woodSideTex), mat(woodSideTex), mat(woodTopTex), mat(woodTopTex), mat(woodSideTex), mat(woodSideTex)],
    planks: mat(planksTex),
    leaves: mat(leafTex),
    glass: new THREE.MeshLambertMaterial({ map: glassTex, transparent: true, depthWrite: false }),
    water: new THREE.MeshLambertMaterial({ map: waterTex, transparent: true, opacity: 0.78, depthWrite: false }),
  };
}
