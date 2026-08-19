import * as THREE from 'three';
import { WORLD } from './config.js';

/* 昼夜循环 + 天空盒(渐变 shader 球) + 星空 + 日月 */

const DAY = { top: new THREE.Color(0x4a90e2), bot: new THREE.Color(0xb9dcf0) };
const NIGHT = { top: new THREE.Color(0x050810), bot: new THREE.Color(0x0d1420) };
const DUSK_BOT = new THREE.Color(0xf0803a);

export class Sky {
  constructor(scene, sun, ambient, fog) {
    this.scene = scene; this.sun = sun; this.ambient = ambient; this.fog = fog;
    this.t = 0.35;                    // 0..1 的一天,0.5 为正午
    this.tmpTop = new THREE.Color(); this.tmpBot = new THREE.Color();
    this.sunDir = new THREE.Vector3(0, 1, 0);

    // 天空盒:背向着相机的大球,渐变着色器 + 太阳辉光
    this.geo = new THREE.SphereGeometry(400, 32, 16);
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: DAY.top.clone() },
        bottomColor: { value: DAY.bot.clone() },
        sunDir: { value: this.sunDir },
        sunIntensity: { value: 1 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 sunDir;
        uniform float sunIntensity;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(bottomColor, topColor, pow(h, 0.65));
          float s = max(dot(d, sunDir), 0.0);
          col += vec3(1.0, 0.85, 0.5) * pow(s, 8.0) * 0.35 * sunIntensity;
          col += vec3(1.0, 0.95, 0.8) * pow(s, 300.0) * 1.5 * sunIntensity;
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.sky = new THREE.Mesh(this.geo, this.mat);
    this.sky.renderOrder = -1;
    scene.add(this.sky);

    // 日月(发光球,贴在天球内)
    this.sunMesh = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffd24a }));
    this.moonMesh = new THREE.Mesh(new THREE.SphereGeometry(11, 16, 16), new THREE.MeshBasicMaterial({ color: 0xd8e0ff }));
    scene.add(this.sunMesh, this.moonMesh);

    // 星空
    const n = 900, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, y = Math.random() * 0.9 + 0.1;
      const r = Math.sqrt(1 - y * y);
      arr[i * 3] = Math.cos(a) * r * 380;
      arr[i * 3 + 1] = y * 380;
      arr[i * 3 + 2] = Math.sin(a) * r * 380;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, transparent: true, opacity: 0 });
    this.stars = new THREE.Points(g, this.starMat);
    scene.add(this.stars);
  }

  dayFactor() {
    const a = (this.t - 0.25) * Math.PI * 2;
    return THREE.MathUtils.smoothstep(-0.2, 0.2, Math.sin(a));
  }

  update(dt, camPos) {
    this.t = (this.t + dt / WORLD.dayLength) % 1;
    const a = (this.t - 0.25) * Math.PI * 2;
    this.sunDir.set(Math.cos(a) * 0.8, Math.sin(a), 0.4).normalize();
    const df = this.dayFactor();
    const dusk = Math.min(1, df * (1 - df) * 4);   // 日出/日落时接近 1

    this.tmpTop.copy(NIGHT.top).lerp(DAY.top, df);
    this.tmpBot.copy(NIGHT.bot).lerp(DAY.bot, df).lerp(DUSK_BOT, dusk * 0.55);
    this.mat.uniforms.topColor.value.copy(this.tmpTop);
    this.mat.uniforms.bottomColor.value.copy(this.tmpBot);
    this.mat.uniforms.sunIntensity.value = df;
    this.fog.color.copy(this.tmpBot);

    this.ambient.intensity = 0.35 + 0.85 * df;
    this.sun.intensity = 2.2 * df;
    this.sun.position.copy(this.sunDir).multiplyScalar(100);

    this.sky.position.copy(camPos);
    this.stars.position.copy(camPos);
    this.stars.visible = df < 0.6;
    this.starMat.opacity = Math.max(0, (1 - df) * 0.9);
    this.sunMesh.position.copy(camPos).addScaledVector(this.sunDir, 350);
    this.moonMesh.position.copy(camPos).addScaledVector(this.sunDir, -350);
  }
}
