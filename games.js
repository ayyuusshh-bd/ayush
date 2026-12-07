/* Three tiny fairground games. They are built to be won: each one gets easier after a miss. */
window.Games = (cfg, sound, onWin) => {
"use strict";
const $ = id => document.getElementById(id);
let raf = 0, cur = -1, done = false;
const stop = () => { cancelAnimationFrame(raf); raf = 0; };
function finish(i, msg) { if (done) return; done = true; stop(); sound.win(); $("gameInfo").textContent = msg || ""; $("gameArea").classList.add("won"); setTimeout(() => { if (cur === i) { close(); onWin(i); } }, 900); }
function ring(i, g) {
  let x = 0, dir = 1, zone = .16, tries = 0; const bar = document.createElement("div"), z = document.createElement("div"), m = document.createElement("div"), b = $("gameGo");
  bar.className = "bar"; z.className = "zone"; m.className = "mark"; bar.append(z, m); $("gameArea").append(bar); b.hidden = false; b.textContent = g.button;
  const draw = () => { z.style.width = zone * 100 + "%"; z.style.left = (50 - zone * 50) + "%"; m.style.left = x * 100 + "%"; };
  let last = performance.now(); const loop = n => { const dt = Math.min(.05, (n - last) / 1000); last = n; x += dir * dt * .8; if (x > 1) { x = 1; dir = -1; } if (x < 0) { x = 0; dir = 1; } draw(); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
  b.onclick = () => { if (done) return; if (Math.abs(x - .5) <= zone / 2) { b.hidden = true; finish(i, g.ticket); } else { tries++; zone = Math.min(.6, zone + .1); sound.miss(); $("gameInfo").textContent = g.miss; } };
}
function ducks(i, g) {
  const area = $("gameArea"), list = []; area.classList.add("pond"); $("gameGo").hidden = true; let left = 5;
  for (let k = 0; k < 5; k++) { const d = document.createElement("button"); d.className = "duck"; d.textContent = "🦆"; d.setAttribute("aria-label", "Duck"); area.append(d); const o = { d, x: Math.random(), y: .12 + k * .16, v: (.18 + Math.random() * .12) * (k % 2 ? -1 : 1), p: k };
    d.onclick = () => { if (d.classList.contains("gone")) return; d.classList.add("gone"); sound.pop(); left--; $("gameInfo").textContent = g.info + " · " + (5 - left) + "/5"; if (!left) finish(i, g.ticket); }; list.push(o); }
  let last = performance.now(); const loop = n => { const dt = Math.min(.05, (n - last) / 1000); last = n; list.forEach(o => { o.x += o.v * dt; if (o.x > 1) o.x -= 1; if (o.x < 0) o.x += 1; o.d.style.left = `calc(${o.x * 100}% - 20px)`; o.d.style.top = `calc(${(o.y + Math.sin(n / 500 + o.p) * .02) * 100}% - 20px)`; }); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
}
function strike(i, g) {
  let v = 0; const bar = document.createElement("div"), fill = document.createElement("div"), b = $("gameGo"); bar.className = "meter"; bar.append(fill); $("gameArea").append(bar); b.hidden = false; b.textContent = g.button;
  b.onclick = () => { if (done) return; v = Math.min(1, v + .13); sound.pop(); if (v >= 1) { b.hidden = true; finish(i, g.ticket); } };
  let last = performance.now(); const loop = n => { const dt = Math.min(.05, (n - last) / 1000); last = n; v = Math.max(0, v - dt * .22); fill.style.height = v * 100 + "%"; raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
}
function close() { stop(); cur = -1; $("game").hidden = true; $("gameArea").innerHTML = ""; $("gameArea").className = ""; $("gameGo").onclick = null; }
return { close, get isOpen() { return !$("game").hidden; },
  open(i) { const g = cfg.games[i]; close(); cur = i; done = false; $("gameTitle").textContent = g.title; $("gameInfo").textContent = g.info; $("game").hidden = false; [ring, ducks, strike][i](i, g); } };
};
