/* Extra set-dressing for every stop: roadside poles and signs, a windmill and butterflies in the flower field,
   a dock and bats at the lake, sand art and crabs on the beach, carts and a carousel at the fair, a banner and gifts at the party. */
window.Details = (THREE, G, H, W) => {
"use strict";
const { mesh, mat, scatter } = H;
let seed = 4242; const r = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + seed / 2147483647 * (b - a); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, ups = V(0, 1, 0);
const basic = (c, extra = {}) => new THREE.MeshBasicMaterial({ color: c, ...extra });
const gloss = (c, sh = 60) => new THREE.MeshPhongMaterial({ color: c, specular: "#ffffff", shininess: sh });
const wood = mat("#8a6248", { map: G.texture(G.maps.wood(), 1, 1) }), dark = mat("#2b1d20");
const flat = o => { o.userData.flat = true; return o; };
const PAL = ["#b51f35", "#eea0b7", "#1a1216", "#8a5236", "#f6e9e2"], GOLD = ["#ffd48a", "#ff8fb4", "#fff0cf", "#ff5a74"];
const tick = new Map(); const on = (scene, fn) => { (tick.get(scene) || tick.set(scene, []).get(scene)).push(fn); };
const tex = (w, h, draw, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(G.canvas(w, h, draw)); t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const stripes = (n, cols, w = 256, h = 32) => tex(w, h, (g, cw, ch) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(i * cw / n, 0, cw / n + 1, ch); } });
function sign(text, w, h, bg, fg) { const c = G.canvas(512, Math.round(512 * h / w), (g, cw, ch) => { g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, cw - 20, ch - 20); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; let s = 120; do { g.font = `700 ${s}px Georgia, serif`; s -= 6; } while (g.measureText(text).width > cw - 60); g.fillText(text, cw / 2, ch / 2 + 6); }); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); }
function wire(parent, pts, color = "#18121a") { const g = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color })); parent.add(l); return l; }
const sag = (a, b, dip, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * dip, a.z + (b.z - a.z) * t); });
function bulbsOnLine(s, a, b, dip, n, size = .16) { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }), n), d = new THREE.Object3D(), c = new THREE.Color(); const pts = sag(a, b, dip, n - 1); pts.forEach((p, i) => { d.position.copy(p); d.scale.set(1, 1.2, 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(GOLD[i % 4])); }); m.frustumCulled = false; s.add(m); wire(s, sag(a, b, dip, 24), "#2a1c20"); return m; }
function lantern(parent, x, y, z, color = "#ffbd66", glow = 3, op = .6) { mesh(new THREE.BoxGeometry(.2, .26, .2), basic(color), x, y, z, parent); mesh(new THREE.ConeGeometry(.17, .12, 4), dark, x, y + .2, z, parent).rotation.y = Math.PI / 4; return G.halo(parent, color, glow, x, y, z, op); }

/* ================= the road ================= */
{ const R = W.road;
  const rail = (z, side, text) => { const g = new THREE.Group(); g.position.set(side * 8.4, 0, z); mesh(new THREE.CylinderGeometry(.1, .14, 7.2, 8), wood, 0, 3.6, 0, g); mesh(new THREE.BoxGeometry(2.4, .12, .12), wood, 0, 6.7, 0, g);
    [-.95, 0, .95].forEach(x => { mesh(new THREE.CylinderGeometry(.05, .06, .2, 6), mat("#9fb4b0"), x, 6.85, 0, g); wire(g, sag(V(x, 6.95, 0), V(x, 6.95, -24), .75)); }); R.add(g); };
  for (let i = 0; i < 10; i++) rail(-i * 24, -1);
  const SIGNS = ["Ayush Birthday Road", "Caution: surprises ahead", "No speed limit on birthdays", "Almost there… (not really)"];
  SIGNS.forEach((t, i) => { const g = new THREE.Group(); g.position.set(7, 0, -22 - i * 58); g.rotation.y = -.2; mesh(new THREE.CylinderGeometry(.06, .07, 2.4, 8), mat("#cdbdb4"), 0, 1.2, 0, g); const p = sign(t, 2.1, 1.2, i % 2 ? "#b51f35" : "#1a1216", "#ffe9e2"); p.position.set(0, 2.5, .08); g.add(p); mesh(new THREE.BoxGeometry(2.2, 1.3, .06), mat("#cdbdb4"), 0, 2.5, 0, g); R.add(g); });
  [[-30, -1], [-92, 1], [-148, -1], [-205, 1]].forEach(([z, side], i) => { const g = new THREE.Group(); g.position.set(side * r(26, 33), 0, z); g.rotation.y = side * -.5; mesh(new THREE.BoxGeometry(4.2, 2.6, 3.2), mat(["#e8c9a8", "#eea0b7", "#f6e9e2", "#d9a066"][i]), 0, 1.3, 0, g); mesh(new THREE.ConeGeometry(3.7, 1.9, 4), mat("#5a2630"), 0, 3.55, 0, g).rotation.y = Math.PI / 4; mesh(new THREE.BoxGeometry(.5, 1.4, .5), mat("#4a3226"), 1.2, 3.9, .6, g);
    [[-.9, 1.7], [.9, 1.7]].forEach(([x]) => { mesh(new THREE.PlaneGeometry(.8, .8), basic("#ffbd66"), x, 1.5, 1.61, g); G.halo(g, "#ffbd66", 3, x, 1.5, 1.9, .55); }); R.add(g); });
}

/* ================= the flower field ================= */
{ const F = W.field, s = F.s;
  // windmill on the hill
  const wm = new THREE.Group(); wm.position.set(-36, 0, -58); s.add(wm);
  mesh(new THREE.CylinderGeometry(1.7, 2.9, 10, 12), mat("#e8d9c8"), 0, 5, 0, wm); mesh(new THREE.ConeGeometry(2.2, 2.6, 12), mat("#6b2a30"), 0, 11.2, 0, wm); mesh(new THREE.BoxGeometry(1.2, 1.8, .2), mat("#4a2f2c"), 0, 1, 2.45, wm).rotation.x = -.18;
  const blades = new THREE.Group(); blades.position.set(0, 8.6, 2.5); wm.add(blades); mesh(new THREE.SphereGeometry(.5, 12, 10), dark, 0, 0, 0, blades);
  for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; blades.add(arm); mesh(new THREE.BoxGeometry(.28, 8.4, .18), wood, 0, 4.4, 0, arm); mesh(new THREE.BoxGeometry(1.5, 5.6, .06), mat("#f1e4d4"), .9, 5, 0, arm); }
  on(s, (dt, t) => { blades.rotation.z -= dt * .35; });
  // picnic
  const bl = mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshLambertMaterial({ map: tex(256, 256, (g, w, h) => { g.fillStyle = "#f6e9e2"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(181,31,53,.9)"; for (let i = 0; i < 8; i += 2) { g.fillRect(i * w / 8, 0, w / 8, h); g.fillRect(0, i * h / 8, w, h / 8); } }), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), -7, .03, 1.2, s); bl.rotation.set(-Math.PI / 2, 0, .35); flat(bl);
  const bk = new THREE.Group(); bk.position.set(-7.2, .03, 1.1); s.add(bk); mesh(new THREE.BoxGeometry(.7, .38, .5), mat("#b07a4c", { map: G.texture(G.maps.wood(), 2, 1) }), 0, .19, 0, bk); const hd = mesh(new THREE.TorusGeometry(.3, .03, 6, 20, Math.PI), mat("#6b4430"), 0, .38, 0, bk);
  [[.9, .02, .5, "#b51f35"], [1.1, .02, -.2, "#eea0b7"]].forEach(([x, , z, c]) => mesh(new THREE.CylinderGeometry(.09, .07, .14, 12), gloss(c, 40), x - .5, .1, z, bk)); mesh(new THREE.SphereGeometry(.12, 12, 10), gloss("#c01a2e", 90), -.9, .12, .2, bk); mesh(new THREE.SphereGeometry(.12, 12, 10), gloss("#c01a2e", 90), -.75, .12, .45, bk);
  mesh(new THREE.SphereGeometry(.24, 12, 8), mat("#d9a066"), -.2, .1, .6, bk).scale.set(1.5, .55, .7);
  // hay bales, scarecrow, bird house
  [[13, -22, .5], [14.4, -23.5, -.4], [13.6, -21.2, 1.1], [-13, -26, .2]].forEach(([x, z, a], i) => { const b = mesh(new THREE.CylinderGeometry(.42, .42, .8, 18), mat("#c9a45a"), x, .42, z, s); b.rotation.set(Math.PI / 2 * (i % 2), a, i % 2 ? 0 : Math.PI / 2); [-.3, .3].forEach(k => { const t = mesh(new THREE.TorusGeometry(.63, .02, 6, 24), mat("#7a5a30"), 0, k, 0, b); t.rotation.x = Math.PI / 2; }); });
  const sc = new THREE.Group(); sc.position.set(10, 0, -13); sc.rotation.y = -.5; s.add(sc);
  mesh(new THREE.CylinderGeometry(.06, .08, 3.2, 8), wood, 0, 1.6, 0, sc); mesh(new THREE.CylinderGeometry(.05, .05, 2.2, 8), wood, 0, 2.3, 0, sc).rotation.z = Math.PI / 2; mesh(new THREE.CylinderGeometry(.3, .4, 1.1, 10), mat("#b88a55"), 0, 1.9, 0, sc);
  mesh(new THREE.SphereGeometry(.3, 14, 12), mat("#d8b98a"), 0, 2.85, 0, sc); mesh(new THREE.ConeGeometry(.38, .5, 10), mat("#4a3226"), 0, 3.3, 0, sc); mesh(new THREE.CylinderGeometry(.55, .55, .05, 14), mat("#4a3226"), 0, 3.08, 0, sc);
  [-.1, .1].forEach(x => mesh(new THREE.BoxGeometry(.06, .06, .03), basic("#120a0d"), x, 2.9, .28, sc)); [-1.05, 1.05].forEach(x => { for (let k = 0; k < 5; k++) mesh(new THREE.CylinderGeometry(.015, .015, .5, 4), mat("#d6b45a"), x + (k - 2) * .04 * Math.sign(x), 2.2 - k * .03, 0, sc).rotation.z = Math.sign(x) * .9; });
  const bh = new THREE.Group(); bh.position.set(-2.8, .95, -34); s.add(bh); mesh(new THREE.BoxGeometry(.34, .34, .3), mat("#d9a066"), 0, .17, 0, bh); mesh(new THREE.ConeGeometry(.3, .22, 4), mat("#8a1c30"), 0, .45, 0, bh).rotation.y = Math.PI / 4; mesh(new THREE.CircleGeometry(.07, 12), basic("#120a0d"), 0, .2, .152, bh);
  // butterflies + dandelion seeds
  const wingG = new THREE.PlaneGeometry(.2, .15); wingG.translate(.1, 0, 0); const bf = [];
  const WC = ["#ffb3c9", "#ffd48a", "#fff3ee", "#f08a3c", "#d9a7ff"];
  for (let i = 0; i < 22; i++) { const g = new THREE.Group(), m = basic(WC[i % 5], { side: THREE.DoubleSide }), a = new THREE.Mesh(wingG, m), b = new THREE.Mesh(wingG, m); b.scale.x = -1; g.add(a, b); s.add(g); bf.push({ g, a, b, x: r(-14, 14), z: r(-28, 6), y: r(.7, 1.7), p: r(0, 9), k: r(.5, 1.2) }); }
  on(s, (dt, t) => bf.forEach(o => { const q = t * .35 * o.k + o.p; o.g.position.set(o.x + Math.sin(q * 1.3) * 3.2, o.y + Math.sin(q * 2.1) * .35, o.z + Math.cos(q) * 3); o.g.rotation.y = -q * 1.3 + Math.PI / 2; const f = Math.sin(t * 16 + o.p) * .9; o.a.rotation.set(0, 0, 0); o.a.rotation.y = f; o.b.rotation.y = -f; }));
  const SN = 80, sp = new Float32Array(SN * 3), sg = new THREE.BufferGeometry(); for (let i = 0; i < SN; i++) sp.set([r(-18, 18), r(.3, 3.2), r(-30, 8)], i * 3); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const seeds = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3, map: G.glow("rgba(255,255,255,1)", "rgba(255,240,230,.4)"), color: "#fff4ec", sizeAttenuation: false, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending })); seeds.frustumCulled = false; s.add(seeds);
  on(s, (dt, t) => { const p = sg.attributes.position; for (let i = 0; i < SN; i++) { let x = p.getX(i) + dt * (.6 + Math.sin(t + i) * .3), y = p.getY(i) + Math.sin(t * .8 + i * 2) * dt * .3, z = p.getZ(i) + dt * .15; if (x > 18) x = -18; if (z > 8) z = -30; p.setXYZ(i, x, Math.max(.2, y), z); } p.needsUpdate = true; });
}

/* ================= the lake ================= */
{ const L = W.lake, s = L.s;
  const dock = new THREE.Group(); dock.position.set(14, 0, -10); s.add(dock);
  const boards = mesh(new THREE.BoxGeometry(1.9, .1, 14), mat("#6b4a34", { map: G.texture(G.maps.wood(), 1, 8) }), 0, .55, -6.2, dock);
  for (let i = 0; i < 6; i++) [-.9, .9].forEach(x => mesh(new THREE.CylinderGeometry(.09, .11, 1.9, 8), wood, x, .1, -i * 2.5 - .2, dock));
  [-1, -4.6, -8.2, -11.8].forEach(z => { mesh(new THREE.CylinderGeometry(.04, .05, 1, 6), wood, .9, 1.05, z, dock); lantern(dock, .9, 1.7, z, "#ffbd66", 3, .5); });
  const boat = new THREE.Group(); boat.position.set(16.4, .02, -17); boat.rotation.y = .3; s.add(boat);
  const hull = mesh(new THREE.SphereGeometry(1, 18, 10, 0, TAU, Math.PI / 2, Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#7a4a36", side: THREE.DoubleSide, map: G.texture(G.maps.wood(), 2, 1) }), 0, .35, 0, boat); hull.scale.set(.62, .5, 1.7); hull.rotation.x = Math.PI;
  mesh(new THREE.BoxGeometry(1, .06, .3), wood, 0, .38, .1, boat); mesh(new THREE.CylinderGeometry(.025, .025, 1.7, 6), wood, .5, .55, -.2, boat).rotation.set(.5, 0, .9); lantern(boat, 0, .6, -.8, "#ffbd66", 2.4, .5);
  on(s, (dt, t) => { boat.position.y = .02 + Math.sin(t * .9) * .03; boat.rotation.z = Math.sin(t * .7) * .035; boat.rotation.x = Math.sin(t * .6) * .02; });
  // reeds and cattails
  const clumps = []; for (let i = 0; i < 64; i++) { const a = r(.12, Math.PI - .12), x = Math.cos(a) * (38.2 + r(-1.4, .6)), z = -34 + Math.sin(a) * (24.6 + r(-1, .6)); if (Math.abs(x - 1.1) < 4.5 || Math.abs(x - 15) < 3 || Math.abs(x + 17) < 5) continue; clumps.push([x, z]); }
  const reed = G.sway ? G.sway(mat("#6b7a45", { side: THREE.DoubleSide })) : mat("#6b7a45");
  scatter(s, new THREE.ConeGeometry(.035, 1.7, 4).translate(0, .85, 0), mat("#5b6e3e"), clumps.length * 6, (d, i) => { const [x, z] = clumps[i / 6 | 0]; d.position.set(x + r(-.35, .35), 0, z + r(-.35, .35)); d.rotation.set(r(-.2, .2), r(0, 6), r(-.25, .25)); d.scale.setScalar(r(.7, 1.5)); });
  scatter(s, new THREE.CylinderGeometry(.045, .045, .3, 6), mat("#5a3a26"), clumps.length * 2, (d, i) => { const [x, z] = clumps[i >> 1]; d.position.set(x + r(-.3, .3), r(1.1, 1.8), z + r(-.3, .3)); d.rotation.set(0, 0, r(-.1, .1)); d.scale.setScalar(1); });
  // lily pads with a few flowers
  const pads = []; while (pads.length < 30) { const x = r(-34, 34), z = r(-52, -14); if ((x / 36) ** 2 + ((z + 34) / 22) ** 2 < 1 && Math.abs(x - 15) > 3.5) pads.push([x, z]); }
  scatter(s, new THREE.CircleGeometry(.5, 14, .3, 5.7).rotateX(-Math.PI / 2), mat("#3f7a4a", { side: THREE.DoubleSide }), pads.length, (d, i) => { d.position.set(pads[i][0], .06, pads[i][1]); d.rotation.set(0, r(0, 6), 0); d.scale.setScalar(r(.7, 1.5)); });
  pads.forEach(([x, z], i) => { if (i % 3) return; const f = mesh(new THREE.SphereGeometry(.16, 10, 8), mat(i % 2 ? "#f6b9cf" : "#fff0f4", { emissive: "#6a3a4a" }), x, .12, z, s); f.scale.y = .7; });
  // bats over the trees
  const bats = [], wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, .6, 0, -.1, .15, 0, .3], 3)); const bm = basic("#07080b", { side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(), a = new THREE.Mesh(wg, bm), b = new THREE.Mesh(wg, bm); b.scale.x = -1; g.add(a, b); s.add(g); bats.push({ g, a, b, p: i * .9, rad: 14 + i * 2.2, h: 7 + (i % 3) * 2.4, sp: .22 + (i % 3) * .07 }); }
  on(s, (dt, t) => bats.forEach(o => { const q = t * o.sp + o.p; o.g.position.set(Math.cos(q) * o.rad + 2, o.h + Math.sin(q * 3) * 1.2, -34 + Math.sin(q) * o.rad * .7); o.g.rotation.y = -q + Math.PI; const f = Math.sin(t * 14 + o.p) * .8; o.a.rotation.z = f; o.b.rotation.z = -f; }));
}

/* ================= the seaside ================= */
{ const S = W.sea, s = S.s;
  // a message in the sand, footprints leading to the water
  const art = G.canvas(1024, 330, (g, w, h) => { g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 130px Georgia, serif"; const t1 = "Happy Birthday", t2 = (H.name || "") + " ♥";
    [[4, 4, "rgba(110,76,44,.55)"], [-2, -2, "rgba(255,238,205,.45)"], [0, 0, "rgba(176,132,84,.35)"]].forEach(([dx, dy, c]) => { g.fillStyle = c; g.fillText(t1, w / 2 + dx, h * .3 + dy); g.font = "700 150px Georgia, serif"; g.fillText(t2, w / 2 + dx, h * .72 + dy); g.font = "700 130px Georgia, serif"; }); });
  const at = new THREE.CanvasTexture(art); at.anisotropy = 8; const sand = mesh(new THREE.PlaneGeometry(8.4, 2.7), new THREE.MeshLambertMaterial({ map: at, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 0, .012, 1.4, s); sand.rotation.x = -Math.PI / 2; flat(sand);
  const fp = new THREE.CircleGeometry(.1, 10).rotateX(-Math.PI / 2).scale(1, 1, 2.1); const prints = scatter(s, fp, new THREE.MeshBasicMaterial({ color: "#6f5036", transparent: true, opacity: .32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 26, (d, i) => { const t = i / 26; d.position.set(2.6 - t * 7 + (i % 2 ? .22 : -.22), .01, 12 - t * 15.5); d.rotation.set(0, -.4 + (i % 2) * .08, 0); d.scale.setScalar(1); });
  // umbrella, towel, ball, sandcastle, starfish
  const um = new THREE.Group(); um.position.set(-9, 0, 5.2); um.rotation.z = .08; s.add(um); mesh(new THREE.CylinderGeometry(.04, .045, 2.7, 8), mat("#e8d9c8"), 0, 1.35, 0, um);
  const can = mesh(new THREE.ConeGeometry(1.9, .75, 16, 1, true), new THREE.MeshLambertMaterial({ map: stripes(8, ["#b51f35", "#f6e9e2"]), side: THREE.DoubleSide }), 0, 2.65, 0, um); mesh(new THREE.SphereGeometry(.07, 8, 6), mat("#e8d9c8"), 0, 3.05, 0, um);
  const tw = mesh(new THREE.PlaneGeometry(1.1, 2.1), new THREE.MeshLambertMaterial({ map: tex(64, 256, (g, w, h) => { const c = ["#eea0b7", "#f6e9e2", "#1a1216", "#f6e9e2"]; for (let i = 0; i < 8; i++) { g.fillStyle = c[i % 4]; g.fillRect(0, i * h / 8, w, h / 8 + 1); } }), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), -8.3, .02, 5.7, s); tw.rotation.set(-Math.PI / 2, 0, .6); flat(tw);
  mesh(new THREE.SphereGeometry(.32, 18, 14), new THREE.MeshPhongMaterial({ map: stripes(6, ["#b51f35", "#f6e9e2", "#eea0b7", "#1a1216"]), specular: "#fff", shininess: 70 }), -3.6, .32, 3.8, s);
  const cs = new THREE.Group(); cs.position.set(3.6, 0, -1.6); s.add(cs); const sm = mat("#d9b98a", { map: G.texture(G.maps.sponge(), 2, 1) });
  mesh(new THREE.BoxGeometry(1.3, .55, 1.3), sm, 0, .27, 0, cs); [[-.65, -.65], [.65, -.65], [-.65, .65], [.65, .65]].forEach(([x, z]) => { mesh(new THREE.CylinderGeometry(.2, .24, .95, 12), sm, x, .47, z, cs); mesh(new THREE.ConeGeometry(.27, .32, 12), sm, x, 1.1, z, cs); }); mesh(new THREE.CylinderGeometry(.35, .4, .8, 12), sm, 0, .9, 0, cs); mesh(new THREE.ConeGeometry(.42, .5, 12), sm, 0, 1.55, 0, cs);
  mesh(new THREE.CylinderGeometry(.012, .012, .55, 5), mat("#e8d9c8"), 0, 2, 0, cs); mesh(new THREE.PlaneGeometry(.3, .2), basic("#b51f35", { side: THREE.DoubleSide }), .16, 2.15, 0, cs);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = i % 2 ? .1 : .26; (i ? star.lineTo : star.moveTo).call(star, Math.cos(a) * rr, Math.sin(a) * rr); }
  [[-1.5, 6, "#e8805a"], [5.8, 3.5, "#d96a4a"], [-6, 0, "#f0a070"], [9, 6, "#e8805a"], [1.2, -2.3, "#f0a070"]].forEach(([x, z, c], i) => { const m = mesh(new THREE.ShapeGeometry(star), mat(c, { side: THREE.DoubleSide }), x, .025, z, s); m.rotation.set(-Math.PI / 2, 0, i); m.scale.setScalar(1.2 + i * .12); flat(m); });
  // crabs scuttling sideways
  const crabs = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(), cm = gloss("#d9553a", 40); mesh(new THREE.SphereGeometry(.17, 12, 8), cm, 0, .1, 0, g).scale.set(1.3, .6, 1); [-1, 1].forEach(k => { mesh(new THREE.SphereGeometry(.07, 8, 6), cm, k * .27, .12, .14, g); mesh(new THREE.SphereGeometry(.025, 6, 5), basic("#120a0d"), k * .07, .22, .12, g); for (let q = 0; q < 3; q++) mesh(new THREE.CylinderGeometry(.01, .01, .2, 4), cm, k * .22, .06, -.08 + q * .08, g).rotation.z = k * 1.1; }); g.position.set(r(-9, 9), 0, r(2, 9)); s.add(g); crabs.push({ g, x0: g.position.x, p: r(0, 9), sp: r(.2, .4) }); }
  on(s, (dt, t) => crabs.forEach(c => { const q = t * c.sp + c.p, ph = Math.sin(q * 3); c.g.position.x = c.x0 + Math.sin(q) * 2.4; c.g.rotation.y = Math.cos(q) > 0 ? 0 : Math.PI; c.g.position.y = Math.abs(Math.sin(t * 14 + c.p)) * .015; }));
  // a little pier with lanterns
  const pier = new THREE.Group(); pier.position.set(19, 0, 4); s.add(pier); mesh(new THREE.BoxGeometry(2.2, .12, 40), mat("#6b4a34", { map: G.texture(G.maps.wood(), 1, 14) }), 0, .75, -17, pier);
  for (let i = 0; i < 9; i++) [-1, 1].forEach(x => { mesh(new THREE.CylinderGeometry(.09, .11, 2.4, 8), wood, x * 1.05, .15, -i * 4.6 + 1, pier); if (i % 2 === 0) lantern(pier, x * 1.05, 1.7, -i * 4.6 + 1, "#ffc477", 3.2, .5); });
  [-1, 1].forEach(x => mesh(new THREE.BoxGeometry(.06, .06, 40), wood, x * 1.05, 1.3, -17, pier));
}

/* ================= the fairground ================= */
{ const F = W.fair, s = F.s;
  const post = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); s.add(g); mesh(new THREE.CylinderGeometry(.07, .1, 4.2, 8), dark, 0, 2.1, 0, g); mesh(new THREE.SphereGeometry(.26, 12, 10), basic("#ffe3a0"), 0, 4.3, 0, g); mesh(new THREE.CylinderGeometry(.34, .1, .12, 10), dark, 0, 4.08, 0, g); G.halo(g, "#ffd48a", 5, 0, 4.3, 0, .55); const pl = mesh(new THREE.BoxGeometry(.8, .4, .5), mat("#4a2f2c"), 0, .2, 0, g); for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(.11, 8, 6), mat(PAL[k % 4]), -.3 + k * .15, .47, 0, g); };
  [[-8.6, 2], [8.6, 2], [-8.6, -3], [8.6, -3]].forEach(([x, z]) => post(x, z));
  const bench = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; s.add(g); mesh(new THREE.BoxGeometry(1.8, .08, .5), wood, 0, .5, 0, g); mesh(new THREE.BoxGeometry(1.8, .5, .07), wood, 0, .85, -.22, g).rotation.x = -.12; [-.8, .8].forEach(x2 => mesh(new THREE.BoxGeometry(.07, .5, .45), dark, x2, .25, 0, g)); };
  bench(-10.4, -.3, Math.PI / 2); bench(10.4, -.3, -Math.PI / 2);
  const cart = (x, z, ry, kind) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; s.add(g); const body = mesh(new THREE.BoxGeometry(2.2, 1.1, 1.3), new THREE.MeshLambertMaterial({ map: stripes(8, kind ? ["#b51f35", "#f6e9e2"] : ["#eea0b7", "#f6e9e2"]) }), 0, .95, 0, g);
    [-.8, .8].forEach(x2 => { const w = mesh(new THREE.CylinderGeometry(.38, .38, .12, 14), dark, x2, .38, .72, g); w.rotation.x = Math.PI / 2; const w2 = w.clone(); w2.position.z = -.72; g.add(w2); });
    mesh(new THREE.BoxGeometry(2.4, .08, 1.5), mat("#f6e9e2"), 0, 1.52, 0, g); [-1, 1].forEach(x2 => [-.6, .6].forEach(z2 => mesh(new THREE.CylinderGeometry(.04, .04, 1.5, 6), mat("#e8d9c8"), x2 * 1.0, 2.2, z2 * .75, g)));
    mesh(new THREE.ConeGeometry(1.75, .7, 4, 1, true), new THREE.MeshLambertMaterial({ color: kind ? "#b51f35" : "#eea0b7", side: THREE.DoubleSide }), 0, 3.2, 0, g).rotation.y = Math.PI / 4;
    if (kind) { mesh(new THREE.BoxGeometry(1.5, .7, .9), new THREE.MeshPhongMaterial({ color: "#cfe8f0", transparent: true, opacity: .45, shininess: 90 }), 0, 1.95, 0, g); for (let k = 0; k < 14; k++) mesh(new THREE.SphereGeometry(.13, 8, 6), mat("#fff1c8"), r(-.65, .65), 1.7 + r(0, .28), r(-.3, .3), g); }
    else for (let k = 0; k < 6; k++) { mesh(new THREE.CylinderGeometry(.012, .012, .5, 4), mat("#f6e9e2"), -.9 + k * .36, 1.8, .3, g); mesh(new THREE.SphereGeometry(.24, 12, 10), mat(k % 2 ? "#ff9fc0" : "#bfa6ff", { emissive: "#442233" }), -.9 + k * .36, 2.15, .3, g); }
    const sg = sign(kind ? "POPCORN" : "COTTON CANDY", 1.5, .4, "#2a1a1d", "#ffd9e2"); sg.position.set(0, 1.1, .67); g.add(sg); G.halo(g, "#ffd48a", 4, 0, 2.2, .9, .35); };
  cart(-10.2, 4.2, .8, 0); cart(10.2, 4.2, -.8, 1);
  // welcome arch behind the start
  const arch = new THREE.Group(); arch.position.set(0, 0, 12.6); s.add(arch); [-4.6, 4.6].forEach(x => { mesh(new THREE.BoxGeometry(.7, 5.4, .7), new THREE.MeshLambertMaterial({ map: stripes(1, ["#b51f35"]) }), x, 2.7, 0, arch); mesh(new THREE.BoxGeometry(.95, .3, .95), mat("#f6e9e2"), x, 5.5, 0, arch); });
  mesh(new THREE.BoxGeometry(10.2, .6, .6), mat("#1a1216"), 0, 5.7, 0, arch); const as = sign("BIRTHDAY FAIR", 6.6, 1.3, "#2a1a1d", "#ffd9e2"); as.position.set(0, 6.6, 0); as.rotation.y = Math.PI; arch.add(as); const as2 = sign("BIRTHDAY FAIR", 6.6, 1.3, "#2a1a1d", "#ffd9e2"); as2.position.set(0, 6.6, .02); arch.add(as2); as2.visible = false;
  bulbsOnLine(arch, V(-4.7, 5.9, -.4), V(4.7, 5.9, -.4), 0, 20, .12);
  // paper lanterns and bunting across the plaza
  const paper = (z, y0, n) => { const pts = sag(V(-11, y0, z), V(11, y0, z), 1.3, n - 1); wire(s, sag(V(-11, y0, z), V(11, y0, z), 1.3, 24), "#2a1c20"); pts.forEach((p, i) => { const L = mesh(new THREE.SphereGeometry(.34, 14, 10), basic(["#ff5a74", "#ffb36b", "#ff8fb4", "#fff0cf"][i % 4]), p.x, p.y - .35, p.z, s); L.scale.y = 1.15; G.halo(s, ["#ff5a74", "#ffb36b", "#ff8fb4", "#fff0cf"][i % 4], .9, p.x, p.y - .35, p.z, .16); }); };
  paper(2, 5.9, 11); paper(-2.5, 6.4, 11);
  const fl = new THREE.Shape(); fl.moveTo(-.2, 0); fl.lineTo(.2, 0); fl.lineTo(0, -.42); const fg = new THREE.ShapeGeometry(fl), fm = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 30), fd = new THREE.Object3D(), fc = new THREE.Color();
  sag(V(-8.6, 4.2, 6), V(8.6, 4.2, 6), 1, 29).forEach((p, i) => { fd.position.copy(p); fd.rotation.set(0, 0, 0); fd.updateMatrix(); fm.setMatrixAt(i, fd.matrix); fm.setColorAt(i, fc.set(PAL[i % 5])); }); fm.frustumCulled = false; s.add(fm); wire(s, sag(V(-8.6, 4.2, 6), V(8.6, 4.2, 6), 1, 24), "#2a1c20");
  // carousel
  const car = new THREE.Group(); car.position.set(-18, 0, -13); s.add(car); mesh(new THREE.CylinderGeometry(3.6, 3.8, .45, 28), gloss("#8a5236", 40), 0, .22, 0, car);
  const spin = new THREE.Group(); car.add(spin); mesh(new THREE.CylinderGeometry(.35, .35, 4.2, 12), gloss("#f6e9e2", 60), 0, 2.2, 0, spin); mesh(new THREE.ConeGeometry(4.3, 1.9, 28), gloss("#b51f35", 40), 0, 5.4, 0, spin); mesh(new THREE.CylinderGeometry(4.3, 4.3, .25, 28), gloss("#eea0b7", 40), 0, 4.4, 0, spin);
  const horses = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, h = new THREE.Group(); h.position.set(Math.cos(a) * 2.7, 1.5, Math.sin(a) * 2.7); h.rotation.y = -a; spin.add(h); mesh(new THREE.CylinderGeometry(.03, .03, 3, 6), gloss("#f6e9e2", 60), 0, 1.7, 0, h);
    const col = ["#f6e9e2", "#8a5236", "#1a1216", "#eea0b7"][i % 4]; mesh(new THREE.BoxGeometry(.9, .45, .35), gloss(col, 50), 0, 0, 0, h); mesh(new THREE.BoxGeometry(.3, .6, .3), gloss(col, 50), .5, .35, 0, h).rotation.z = -.3; mesh(new THREE.BoxGeometry(.38, .26, .28), gloss(col, 50), .72, .6, 0, h); [-.3, .3].forEach(x => [-.1, .1].forEach(z => mesh(new THREE.BoxGeometry(.1, .4, .1), gloss(col, 50), x, -.38, z, h))); mesh(new THREE.BoxGeometry(.5, .06, .4), gloss("#ffd48a", 90), -.05, .26, 0, h); horses.push({ h, p: i * .8 }); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; mesh(new THREE.SphereGeometry(.1, 8, 6), basic(GOLD[i % 4]), Math.cos(a) * 4.2, 4.25, Math.sin(a) * 4.2, spin); }
  G.halo(car, "#ffd48a", 14, 0, 3.5, 0, .3);
  on(s, (dt, t) => { spin.rotation.y += dt * .45; horses.forEach(o => { o.h.position.y = 1.5 + Math.sin(t * 2 + o.p) * .3; }); });
  // confetti on the ground
  const cf = new THREE.PlaneGeometry(.14, .08).rotateX(-Math.PI / 2); const cm = new THREE.InstancedMesh(cf, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 280), cd = new THREE.Object3D(), cc = new THREE.Color();
  for (let i = 0; i < 280; i++) { const a = r(0, TAU), rr = Math.sqrt(r(0, 1)) * 12; cd.position.set(Math.cos(a) * rr, .03, -6 + Math.sin(a) * rr * .9); cd.rotation.set(0, r(0, 6), 0); cd.updateMatrix(); cm.setMatrixAt(i, cd.matrix); cm.setColorAt(i, cc.set(GOLD[i % 4])); } cm.frustumCulled = false; s.add(cm);
  [[-7.5, -2.2], [7.5, -2.2]].forEach(([x, z]) => { const b = mesh(new THREE.CylinderGeometry(.3, .26, .8, 12), dark, x, .4, z, s); mesh(new THREE.CylinderGeometry(.32, .32, .08, 12), mat("#b51f35"), x, .84, z, s); });
}

/* ================= the party ================= */
{ const P = W.party, s = P.s;
  const name = (H.name || "Friend").toUpperCase(), text = "HAPPY BIRTHDAY";
  const ban = G.canvas(1600, 260, (g, w, h) => { g.strokeStyle = "#2a1c20"; g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 40; i++) { const x = i / 40 * w, y = 22 + Math.sin(Math.PI * i / 40) * 40; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    for (let i = 0; i < text.length; i++) { const t = (i + 1) / (text.length + 1), x = t * w, y = 22 + Math.sin(Math.PI * t) * 40; if (text[i] === " ") continue; g.fillStyle = PAL[i % 4]; g.beginPath(); g.moveTo(x - 46, y); g.lineTo(x + 46, y); g.lineTo(x, y + 150); g.closePath(); g.fill(); g.fillStyle = i % 4 === 2 ? "#ffd9e2" : "#fff3ee"; g.font = "700 74px Georgia, serif"; g.textAlign = "center"; g.fillText(text[i], x, y + 80); } });
  const bt = new THREE.CanvasTexture(ban); bt.anisotropy = 8; const bp = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.27), new THREE.MeshBasicMaterial({ map: bt, transparent: true, side: THREE.DoubleSide })); bp.position.set(0, 3.15, -7.05); s.add(bp);
  // gifts
  const gift = (x, z, w, h, c, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; s.add(g); mesh(new THREE.BoxGeometry(w, h, w), gloss(c, 40), 0, h / 2, 0, g); const rb = gloss(c === "#1a1216" ? "#eea0b7" : "#f6e9e2", 60); mesh(new THREE.BoxGeometry(w * 1.02, h * 1.02, w * .16), rb, 0, h / 2, 0, g); mesh(new THREE.BoxGeometry(w * .16, h * 1.02, w * 1.02), rb, 0, h / 2, 0, g); [-1, 1].forEach(k => { const b = mesh(new THREE.TorusGeometry(w * .16, w * .045, 6, 14), rb, k * w * .13, h + w * .1, 0, g); b.rotation.y = Math.PI / 2; b.scale.set(1, 1.4, 1); }); };
  [[-3.4, -2.1, .8, .6, "#b51f35", .3], [-4.2, -1.1, .55, .45, "#eea0b7", -.4], [3.5, -2.3, .9, .7, "#1a1216", -.2], [4.4, -1.1, .6, .5, "#8a5236", .5], [-1.6, -3.9, .7, .8, "#eea0b7", .2], [2, -4, .75, .55, "#b51f35", -.3]].forEach(a => gift(...a));
  // balloons tied to the poles, hay bales, ground lanterns
  const bunches = []; [[-7, -7], [7, -7], [-4.5, 3], [4.5, 3]].forEach(([x, z], bi) => { const g = new THREE.Group(); g.position.set(x, 0, z); s.add(g); const items = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + bi, hgt = 3.2 + (i % 3) * .45, b = new THREE.Group(); b.position.set(Math.cos(a) * .45, hgt, Math.sin(a) * .45); g.add(b); mesh(new THREE.SphereGeometry(.42, 16, 12), gloss(PAL[(i + bi) % 5], 100), 0, 0, 0, b).scale.y = 1.15; mesh(new THREE.ConeGeometry(.07, .1, 6), mat(PAL[(i + bi) % 5]), 0, -.5, 0, b);
    const ln = mesh(new THREE.CylinderGeometry(.006, .006, 1, 4), dark, 0, 0, 0, g); const from = V(0, .15, 0), to = V(b.position.x, hgt - .5, b.position.z), d = to.clone().sub(from); ln.position.copy(from).addScaledVector(d, .5); ln.quaternion.setFromUnitVectors(ups, d.clone().normalize()); ln.scale.y = d.length(); items.push({ b, y: hgt, p: i }); } bunches.push(items); });
  on(s, (dt, t) => bunches.forEach(it => it.forEach(o => { o.b.position.y = o.y + Math.sin(t * 1.1 + o.p) * .1; })));
  [[-5.6, -.5, .3], [5.8, -.8, -.4], [-6.4, 2.4, .8], [6.6, 2.2, -.7]].forEach(([x, z, a], i) => { const b = mesh(new THREE.CylinderGeometry(.42, .42, .8, 18), mat("#c9a45a"), x, .42, z, s); b.rotation.set(Math.PI / 2 * (i % 2), a, i % 2 ? 0 : Math.PI / 2); });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2; lantern(s, Math.cos(a) * 4.6, .3, Math.sin(a) * 4.6 - .5, ["#ffbd66", "#ff8fb4"][i % 2], 2.2, .45); }
}

return { update(sc, dt, t) { const l = tick.get(sc); if (l) for (let i = 0; i < l.length; i++) l[i](dt, t); } };
};
