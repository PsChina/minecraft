import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { WORLD, HOTBAR, isSolid } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { raycastVoxel } from './raycast.js';
import { Sky } from './sky.js';
import { SaveSystem } from './save.js';
import { buildHud } from './ui.js';

/* ============ 场景与渲染 ============ */
const scene = new THREE.Scene();
const fog = new THREE.Fog(0xb9dcf0, 25, 55);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 400);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const ambient = new THREE.AmbientLight(0xffffff, 1.0);
const sun = new THREE.DirectionalLight(0xffffff, 2.0);
scene.add(ambient, sun);

/* ============ 世界 / 玩家 / 存档 ============ */
const world = new World(scene);
const save = new SaveSystem(world, hudToast, () => player.pos);

const hud = buildHud();
function hudToast(msg) { hud.toast(msg); }   // 存档在 hud 之前声明的占位

let spawn = world.findSpawn();
const saved = save.load();
if (saved && saved.pos && saved.pos[0] >= 0 && saved.pos[0] < WORLD.size &&
    saved.pos[2] >= 0 && saved.pos[2] < WORLD.size)
  spawn = [Math.floor(saved.pos[0]), Math.floor(saved.pos[2])];
const player = new Player(world, spawn[0], spawn[1]);
if (saved && saved.pos) {
  player.pos.x = saved.pos[0];
  player.pos.y = saved.pos[1];
  player.pos.z = saved.pos[2];
  hud.toast('已读取存档');
}

const sky = new Sky(scene, sun, ambient, fog);

/* 目标方块高亮 */
const highlight = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.001, 1.001, 1.001)),
  new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
);
highlight.visible = false;
scene.add(highlight);
let target = null;

/* ============ 控制 ============ */
const controls = new PointerLockControls(camera, renderer.domElement);
const overlay = document.getElementById('overlay');
let locked = false;
controls.addEventListener('lock', () => { locked = true; overlay.style.display = 'none'; });
controls.addEventListener('unlock', () => { locked = false; overlay.style.display = 'flex'; });
overlay.addEventListener('click', () => controls.lock());

const keys = {};
let selected = 0;
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code.startsWith('Digit')) {
    const n = +e.code.slice(5);
    if (n >= 1 && n <= HOTBAR.length) { selected = n - 1; hud.select(selected); }
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function intersectsPlayer(x, y, z) {
  const R = WORLD.playerRadius;
  return x + 1 > player.pos.x - R && x < player.pos.x + R &&
         z + 1 > player.pos.z - R && z < player.pos.z + R &&
         y + 1 > player.pos.y      && y < player.pos.y + WORLD.playerHeight;
}

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('mousedown', e => {
  if (!locked || !target) return;
  if (e.button === 0) {                              // 左键:破坏
    if (target.y === 0) return;                       // 底层不可破坏
    if (world.get(target.x, target.y, target.z) === 'water') return;
    world.edit(target.x, target.y, target.z, null);
  } else if (e.button === 2) {                        // 右键:放置
    const px = target.x + target.nx, py = target.y + target.ny, pz = target.z + target.nz;
    const cur = world.get(px, py, pz);
    if ((cur === null || cur === 'water') && !intersectsPlayer(px, py, pz))
      world.edit(px, py, pz, HOTBAR[selected]);
  } else return;
  save.schedule();
});

window.addEventListener('pagehide', () => {
  if (world.edits.size) save.save();
});
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ============ 主循环 ============ */
const clock = new THREE.Clock();
const dirVec = new THREE.Vector3(), rightVec = new THREE.Vector3(), upVec = new THREE.Vector3(0, 1, 0);

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (locked) {
    const speed = (keys['ShiftLeft'] || keys['ShiftRight']) ? WORLD.sprintSpeed : WORLD.walkSpeed;
    let f = 0, s = 0;
    if (keys['KeyW']) f += 1;
    if (keys['KeyS']) f -= 1;
    if (keys['KeyD']) s += 1;
    if (keys['KeyA']) s -= 1;
    const len = Math.hypot(f, s) || 1;
    f /= len; s /= len;
    camera.getWorldDirection(dirVec);
    dirVec.y = 0; dirVec.normalize();
    rightVec.crossVectors(dirVec, upVec);
    player.vel.x = (dirVec.x * f + rightVec.x * s) * speed;
    player.vel.z = (dirVec.z * f + rightVec.z * s) * speed;

    const inWater = world.get(Math.floor(player.pos.x), Math.floor(player.pos.y + 0.6), Math.floor(player.pos.z)) === 'water';
    if (inWater) {
      player.vel.y -= WORLD.gravity * 0.3 * dt;
      player.vel.y = Math.max(player.vel.y, -3);
      if (keys['Space']) player.vel.y = 4.5;
    } else {
      player.vel.y -= WORLD.gravity * dt;
      if (keys['Space'] && player.onGround) player.vel.y = WORLD.jumpSpeed;
    }
    player.tryMove(player.vel.x * dt, player.vel.y * dt, player.vel.z * dt);
    if (player.pos.y < -20) player.respawn();
  }
  camera.position.set(player.pos.x, player.pos.y + WORLD.eyeHeight, player.pos.z);

  world.update(player.pos.x, player.pos.z);
  sky.update(dt, camera.position);

  camera.getWorldDirection(dirVec);
  target = raycastVoxel((x, y, z) => isSolid(world.get(x, y, z)), camera.position, dirVec, WORLD.reach);
  if (target) {
    highlight.visible = true;
    highlight.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
  } else highlight.visible = false;

  renderer.render(scene, camera);
}
animate();
