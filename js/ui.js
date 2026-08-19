import { HOTBAR, BLOCKS } from './config.js';

/* HUD:快捷栏、覆盖层、提示气泡 */

export function buildHud() {
  const hud = document.getElementById('hud');
  HOTBAR.forEach((t, i) => {
    const d = document.createElement('div');
    d.className = 'slot' + (i === 0 ? ' active' : '');
    d.style.background = BLOCKS[t].color;
    d.title = (i + 1) + ' ' + BLOCKS[t].name;
    hud.appendChild(d);
  });

  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  return {
    select(i) {
      [...hud.children].forEach((el, j) => el.classList.toggle('active', j === i));
    },
    toast,
  };
}
