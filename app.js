(() => {
"use strict";
const C = window.CONFIG, $ = id => document.getElementById(id);
$("title").textContent = `A little road trip for ${C.friendName}`;
$("finalText").textContent = C.finalMessage;
$("path").textContent = C.bouquetImage;
const img = $("bouquet");
img.onload = () => { img.hidden = false; $("placeholder").hidden = true; };
img.src = C.bouquetImage;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $("world"), antialias: true }); }
catch (e) { $("start").querySelector("p").textContent = "This browser can't show 3D graphics. Please try an up-to-date Chrome, Safari or Firefox."; $("go").hidden = true; return; }
let ratio = Math.min(devicePixelRatio, 2);
renderer.setPixelRatio(ratio);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const small = Math.min(screen.width, screen.height) < 700, G = window.GFX, suns = [];
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 1200);
camera.rotation.order = "YXZ";

/* ---------- helpers ---------- */
let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const mat = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); parent && parent.add(o); return o; };
const dummy = new THREE.Object3D();
function skyTexture(stops) {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
  stops.forEach((s, i) => gr.addColorStop(s[0], s[1]));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  return new THREE.CanvasTexture(c);
}
function baseScene(sky, fog, near, far, hemi, sun, cloud = ["#d9a9a8", .5]) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(fog); s.fog = new THREE.Fog(fog, near, far);
  s.userData.dome = G.sky(skyTexture(sky).image, cloud[0], cloud[1]); s.add(s.userData.dome);
  s.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
  const d = new THREE.DirectionalLight(sun[0], sun[1]); d.position.set(-30, 50, 20); s.add(d); suns.push([s, d]);
  return s;
}
function ground(s, color) {
  const map = G.texture(G.maps.turf(), 150, 150), g = mesh(new THREE.PlaneGeometry(900, 900), mat(new THREE.Color(color).multiplyScalar(1.12), { map }), 0, -0.02, 0, s);
  g.rotation.x = -Math.PI / 2; g.userData.flat = true;
  // large, slow patches of colour so a wide meadow never reads as one repeating tile
  g.material.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <color_fragment>", `#include <color_fragment>
      { vec2 q = vWP.xz; float n = sin(q.x * .043 + sin(q.y * .031) * 2.1) * sin(q.y * .052 + sin(q.x * .027) * 1.9) * .5 + sin(q.x * .13 + q.y * .09) * sin(q.y * .11 - q.x * .07) * .25;
        diffuseColor.rgb *= vec3(1. + n * .2, 1. + n * .14, 1. - n * .1) * (.9 + .1 * sin(q.x * .31) * sin(q.y * .27)); }`);
  };
  return map;
}
function mountain(s, x, z, r, h, rock, snowAt = 0.62, sharp = false) { G.mountain(s, x, z, r, h, rock, snowAt, sharp); }
const pineGeo = G.pineGeometry(), pineMat = mat("#ffffff", { vertexColors: true, side: THREE.DoubleSide });
function pine(parent, x, z, sc = 1) {
  const t = mesh(pineGeo, pineMat, x, 0, z, parent);
  t.scale.set(sc * rnd(.9, 1.1), sc * rnd(.88, 1.18), sc * rnd(.9, 1.1)); t.rotation.y = rnd(0, 6); return t;
}
function scatter(s, geo, material, n, place) {
  const m = new THREE.InstancedMesh(geo, material, n);
  for (let i = 0; i < n; i++) { place(dummy, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }
  s.add(m); return m;
}
const tuft = G.tuftGeometry(), grassMats = {};
function grass(s, color, n, ok = () => true) {
  const m = grassMats[color] || (grassMats[color] = G.sway(mat(new THREE.Color(color).multiplyScalar(1.08), { vertexColors: true, side: THREE.DoubleSide })));
  const im = scatter(s, tuft, m, Math.round(n * (small ? 1.1 : 1.6)), d => { let x, z; do { x = rnd(-32, 32); z = rnd(-48, 18); } while (!ok(x, z)); d.position.set(x, 0, z); d.rotation.set(0, rnd(0, 6), 0); d.scale.set(1, rnd(.55, 1), 1).multiplyScalar(rnd(.6, 1.05)); });
  const c = new THREE.Color();
  for (let i = 0; i < im.count; i++) im.setColorAt(i, c.setHSL(rnd(.08, .2), rnd(0, .35), rnd(.72, .95)));
  im.userData.flat = true; im.frustumCulled = false;
}
const bloomMat = mat("#ffffff", { vertexColors: true, side: THREE.DoubleSide, emissive: "#160a0e" });
const BLOOMS = [["#f08fb0", "#8a1c30"], ["#c01a33", "#2a0d12"], ["#9a5c3c", "#eda3b8"], ["#2a1c2e", "#b9794f"]].map(c => G.bloomGeometry(c[0], c[1]));
function blooms(s, n, size, place) { // n flowers of each of the four colours
  BLOOMS.forEach(g => { scatter(s, g, bloomMat, n, d => { place(d); d.position.y = rnd(.2, .36); d.rotation.set(rnd(-.2, .2), rnd(0, 6), rnd(-.2, .2)); d.scale.setScalar(size * rnd(.7, 1.25)); }).frustumCulled = false; });
}
function falling(s, n, color, size, speed) { // soft slanted streaks that fade at the tail, plus little splash rings
  const pos = new Float32Array(n * 6), col = new Float32Array(n * 6), c = new THREE.Color(color), lean = .11;
  for (let i = 0; i < n; i++) { const x = rnd(-22, 22), y = rnd(0, 16), z = rnd(-22, 22), len = size * rnd(.7, 1.35), b = rnd(.35, 1); pos.set([x, y, z, x - len * lean, y + len, z], i * 6); col.set([c.r * b, c.g * b, c.b * b, 0, 0, 0], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending }));
  l.frustumCulled = false; s.add(l);
  const count = Math.round(n * .16), ringGeo = new THREE.RingGeometry(.82, 1, 20); ringGeo.rotateX(-Math.PI / 2);
  const rings = new THREE.InstancedMesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending }), count), drops = [], shade = new THREE.Color();
  rings.frustumCulled = false; rings.userData.noShadow = true; s.add(rings);
  const land = d => { d.x = camera.position.x + rnd(-9, 9); d.z = camera.position.z - rnd(-3, 16); d.life = rnd(.35, .7); d.r = rnd(.07, .17); d.age = 0; };
  for (let i = 0; i < count; i++) { const d = {}; land(d); d.age = rnd(0, d.life); drops.push(d); }
  return dt => {
    for (let i = 0; i < n; i++) { const j = i * 6, len = pos[j + 4] - pos[j + 1]; let y = pos[j + 1] - speed * dt, x = pos[j] + speed * dt * lean; if (y < 0) { y += 16; x -= 16 * lean; } pos[j] = x; pos[j + 1] = y; pos[j + 3] = x - len * lean; pos[j + 4] = y + len; }
    g.attributes.position.needsUpdate = true; l.position.set(camera.position.x, 0, camera.position.z);
    drops.forEach((d, i) => { d.age += dt; if (d.age > d.life) land(d); const k = d.age / d.life; dummy.position.set(d.x, .045, d.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(d.r * (.2 + k)); dummy.updateMatrix(); rings.setMatrixAt(i, dummy.matrix); rings.setColorAt(i, shade.copy(c).multiplyScalar((1 - k) * .8)); });
    rings.instanceMatrix.needsUpdate = true; rings.instanceColor.needsUpdate = true;
  };
}
function parkedCar(s, x, z) { const c = G.car(s); c.position.set(x, 0, z); c.rotation.y = -0.5; }

/* ---------- road ---------- */
function buildRoad() {
  const s = baseScene([[0, "#1b1620"], [.35, "#4a3440"], [.5, "#9a6a68"], [1, "#2a1d22"]], "#5c434c", 40, 330, ["#c9b4c4", "#2b1d18", .85], ["#ffc7ae", .55]);
  const turf = ground(s, "#26372a");
  const tar = G.texture(G.maps.asphalt(), 1, 78), wet = G.texture(G.maps.puddles(), 1, 39);
  const road = mesh(new THREE.PlaneGeometry(9, 700), new THREE.MeshPhongMaterial({ color: "#35292f", map: tar, specular: "#c79a98", specularMap: wet, shininess: 55 }), 0, 0, -250, s); road.rotation.x = -Math.PI / 2; road.userData.flat = true;
  const verge = G.texture(G.maps.turf(), .5, 175);
  [-5.4, 5.4].forEach(x => { const v = mesh(new THREE.PlaneGeometry(1.8, 700), mat("#4c3b32", { map: verge }), x, -.008, -250, s); v.rotation.x = -Math.PI / 2; v.userData.flat = true; });
  [-4.2, 4.2].forEach(x => { mesh(new THREE.BoxGeometry(.16, .02, 700), mat("#a98d80"), x, .02, -250, s); });
  mountain(s, -115, -210, 105, 120, "#43333c"); mountain(s, 118, -225, 112, 135, "#3c303d");
  mountain(s, -150, -90, 85, 70, "#35282d", .8); mountain(s, 150, -80, 90, 78, "#35282d", .8);
  mountain(s, -35, -430, 100, 80, "#554453"); mountain(s, 70, -460, 120, 95, "#4b3d4e");
  const movers = [], add = o => { s.add(o); movers.push(o); };
  for (let i = 0; i < 40; i++) add(mesh(new THREE.BoxGeometry(.18, .03, 2.6), mat("#e9d3c4"), 0, .03, -i * 6));
  for (let i = 0; i < 110; i++) add(pine(s, (i % 2 ? 1 : -1) * rnd(8, 42), -rnd(0, 240), rnd(.7, 1.7)));
  for (let i = 0; i < 300; i++) { const f = mesh(BLOOMS[i % 4], bloomMat, (i % 2 ? 1 : -1) * rnd(4.8, 10), rnd(.2, .4), -rnd(0, 240)); f.scale.setScalar(rnd(.9, 1.7)); f.rotation.y = rnd(0, 6); f.userData.flat = true; add(f); }
  const post = new THREE.CylinderGeometry(.07, .08, .8, 8), cap = new THREE.CylinderGeometry(.082, .082, .12, 8);
  for (let i = 0; i < 40; i++) { const p = mesh(post, mat("#cdbdb4"), (i % 2 ? 1 : -1) * 4.75, .4, -Math.floor(i / 2) * 12); mesh(cap, new THREE.MeshBasicMaterial({ color: "#ff8f6a" }), 0, .27, 0, p); add(p); }
  const rain = falling(s, 500, "#d5dcf0", .6, 24);
  return { s, add, move(d) { tar.offset.y += d * 78 / 700; wet.offset.y += d * 39 / 700; verge.offset.y += d * 175 / 700; turf.offset.y += d * 150 / 900; movers.forEach(o => { o.position.z += d; if (o.position.z > 8) o.position.z -= 240; }); }, update: rain };
}

/* ---------- flower field ---------- */
const FLOWER = { pink: ["#ee8fae", "#8a1c30"], black: ["#17101a", "#7a4a2f"], red: ["#bd1730", "#190f13"], brown: ["#8a5236", "#eda3b8"] };
function buildField() {
  const s = baseScene([[0, "#35303f"], [.4, "#8d6b78"], [.52, "#d9a59b"], [1, "#4a3036"]], "#9b7880", 40, 300, ["#ffe3e6", "#39442c", .95], ["#ffd8c0", .65]);
  ground(s, "#56684a"); grass(s, "#718657", 2600);
  mountain(s, -100, -170, 90, 85, "#54424d"); mountain(s, 105, -180, 100, 100, "#4b3d4c"); mountain(s, 0, -260, 90, 55, "#6a5463");
  for (let i = 0; i < 70; i++) pine(s, (i % 2 ? 1 : -1) * rnd(24, 50), rnd(-70, 22), rnd(.8, 1.6));
  const flowers = [], keys = Object.keys(FLOWER);
  const petal = G.petalGeometry(.34, .23, .085), leaf = G.petalGeometry(.34, .15, .1);
  const core = new THREE.SphereGeometry(.085, 10, 8), stem = new THREE.CylinderGeometry(.018, .025, 1, 5); stem.translate(0, .5, 0);
  const spots = [];
  // four easy-to-find blooms right in front of the starting point
  [[-1.5, 3.4], [-.5, 2.4], [.55, 3.1], [1.55, 2.2]].forEach((p, i) => spots.push([keys[i], p[0], p[1], .95, 1.5, true]));
  for (let i = 0; i < 300; i++) { let x, z; do { x = rnd(-20, 20); z = rnd(-32, 9); } while (Math.abs(x) < 3 && z > 0); spots.push([keys[i % 4], x, z, rnd(.35, .85), rnd(.75, 1.2), false]); }
  keys.forEach(key => {
    const mine = spots.filter(p => p[0] === key), [pc, cc] = FLOWER[key];
    const petals = new THREE.InstancedMesh(petal, mat(pc, { emissive: pc, emissiveIntensity: .2, vertexColors: true, side: THREE.DoubleSide }), mine.length * 11);
    let n = 0;
    mine.forEach(([, x, z, h, sc, hero]) => {
      for (let j = 0; j < 11; j++) { const inner = j >= 7, a = inner ? j * Math.PI / 2 + .4 : j * Math.PI * 2 / 7;
        dummy.position.set(x, h + (inner ? .055 : 0), z); dummy.rotation.set(0, a, inner ? .75 : .28, "YXZ"); dummy.scale.setScalar(sc * (inner ? .65 : 1)); dummy.updateMatrix(); petals.setMatrixAt(n++, dummy.matrix); }
      flowers.push({ key, pos: new THREE.Vector3(x, h + .05, z), r: .34 * sc });
      if (hero) { const ring = mesh(new THREE.TorusGeometry(.4, .012, 6, 40), new THREE.MeshBasicMaterial({ color: "#fff0e8", transparent: true, opacity: .7 }), x, .04, z, s); ring.rotation.x = Math.PI / 2; }
    });
    s.add(petals); petals.frustumCulled = false;
    dummy.rotation.order = "XYZ";
    scatter(s, leaf, mat("#5d7f45", { vertexColors: true, side: THREE.DoubleSide }), mine.length * 2, (d, i) => { const [, x, z, h, sc] = mine[i >> 1]; d.position.set(x, h * (i % 2 ? .3 : .52), z); d.rotation.set(0, i * 2.4, .45); d.scale.setScalar(sc * .9); });
    scatter(s, core, mat(cc), mine.length, (d, i) => { const [, x, z, h, sc] = mine[i]; d.position.set(x, h + .07 * sc, z); d.rotation.set(0, 0, 0); d.scale.setScalar(sc); });
    scatter(s, stem, mat("#3f5a34"), mine.length, (d, i) => { const [, x, z, h] = mine[i]; d.position.set(x, 0, z); d.rotation.set(0, 0, 0); d.scale.set(1, h, 1); });
  });
  blooms(s, 70, .8, d => { d.position.set(rnd(-24, 24), 0, rnd(-40, 14)); });
  for (let i = 0; i < 26; i++) { const x = -14 + i * 1.12, p = mesh(new THREE.BoxGeometry(.14, .9, .14), mat("#8a6248", { map: G.texture(G.maps.wood()) }), x, .45, -34, s); p.rotation.y = rnd(-.2, .2); }
  [.4, .72].forEach(y => mesh(new THREE.BoxGeometry(29, .09, .08), mat("#8a6248"), 0, y, -34, s));
  parkedCar(s, 4.8, 8);
  const rain = falling(s, 220, "#f3e6f0", .35, 13);
  return { s, flowers, startZ: 6.6, update: rain };
}

/* ---------- spooky lake ---------- */
function buildLake() {
  const s = baseScene([[0, "#07090f"], [.38, "#1d2638"], [.52, "#526070"], [1, "#151a20"]], "#2b3744", 14, 230, ["#9fb6d0", "#172016", .75], ["#b9cbff", .55], ["#6c7f9a", .7]);
  ground(s, "#24412c");
  const pool = G.water(1, small ? 512 : 1024), water = pool.mesh; water.position.set(0, .02, -34); water.scale.set(38, 24, 1); s.add(water);
  const pebble = new THREE.DodecahedronGeometry(.3);
  scatter(s, pebble, mat("#59616a", { map: G.texture(G.maps.rock()), flatShading: true }), 260, (d, i) => { const a = i / 260 * Math.PI * 2, k = rnd(.99, 1.035); d.position.set(Math.cos(a) * 38 * k, .02, -34 + Math.sin(a) * 24 * k); d.rotation.set(rnd(0, 3), rnd(0, 3), 0); d.scale.set(rnd(.5, 1.5), rnd(.3, .8), rnd(.5, 1.5)); }).frustumCulled = false;
  const inLake = (x, z) => (x / 39) ** 2 + ((z + 34) / 25) ** 2 < 1;
  grass(s, "#3d6240", 1900, (x, z) => !inLake(x, z));
  mountain(s, 6, -190, 62, 118, "#35404f", .48, true); mountain(s, -85, -175, 72, 82, "#2f3948", .55, true);
  mountain(s, 95, -165, 78, 90, "#303a48", .55, true); mountain(s, -48, -220, 65, 95, "#3a4453", .52, true); mountain(s, 55, -230, 70, 80, "#3a4453", .55, true);
  for (let i = 0; i < 110; i++) { let x, z; do { x = rnd(-65, 65); z = rnd(-85, 22); } while (inLake(x, z) || (Math.abs(x) < 11 && z > -14)); pine(s, x, z, rnd(.8, 1.7)); }
  // chalet with one lit window
  const hut = new THREE.Group(); mesh(new THREE.BoxGeometry(4, 2.6, 3), mat("#7a4c36", { map: G.texture(G.maps.wood(), 1.5, 1.5) }), 0, 1.3, 0, hut); G.halo(hut, "#ffbd66", 3, .8, 1.4, 1.7, .6); mesh(new THREE.BoxGeometry(.06, .8, .03), mat("#2c1a14"), .8, 1.4, 1.54, hut); mesh(new THREE.BoxGeometry(.8, .06, .03), mat("#2c1a14"), .8, 1.4, 1.54, hut); mesh(new THREE.BoxGeometry(.8, 1.5, .04), mat("#2e1b16"), -.8, .75, 1.52, hut);
  const roof = mesh(new THREE.ConeGeometry(3.4, 1.8, 4), mat("#241619"), 0, 3.5, 0, hut); roof.rotation.y = Math.PI / 4;
  mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ color: "#ffbd66" }), .8, 1.4, 1.52, hut);
  hut.position.set(-17, 0, -8); hut.rotation.y = .6; s.add(hut);
  // anonymous silhouette sitting on a log, facing the water
  const who = new THREE.Group(), cloth = mat("#0e0c11", { emissive: "#050408" });
  const log = mesh(new THREE.CylinderGeometry(.27, .27, 2.1, 10), mat("#7a5038", { map: G.texture(G.maps.wood(), 1, 2) }), 0, .27, .05, who); log.rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(.24, .38, .95, 10), cloth, 0, 1.0, 0, who).rotation.x = -.12;
  const head = new THREE.Group(); head.position.set(0, 1.7, -.1); who.add(head);
  mesh(new THREE.SphereGeometry(.27, 16, 12), cloth, 0, 0, 0, head);
  [-.07, .07].forEach(x => mesh(new THREE.SphereGeometry(.025, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffd9a0", fog: false }), x, .02, .26, head));
  [-.18, .18].forEach(x => { mesh(new THREE.CylinderGeometry(.11, .12, .75, 8), cloth, x, .55, -.34, who).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.09, .1, .6, 8), cloth, x, .28, -.7, who); mesh(new THREE.CylinderGeometry(.075, .08, .7, 8), cloth, x * 1.9, 1.0, -.12, who).rotation.x = .55; });
  who.position.set(1.1, 0, -7.9); s.add(who);
  const sitting = who.children.filter(o => o !== log);
  // the same faceless stranger on their feet, hooded, for the jump scare
  const tall = new THREE.Group(); tall.visible = false; tall.position.set(1.1, 0, -7.55); s.add(tall);
  mesh(new THREE.CylinderGeometry(.27, .56, 1.45, 14), cloth, 0, 1.28, 0, tall);
  mesh(new THREE.SphereGeometry(.33, 18, 14), cloth, 0, 2.2, -.03, tall);
  mesh(new THREE.ConeGeometry(.33, .5, 18), cloth, 0, 2.46, -.08, tall).rotation.x = -.35;
  [-1, 1].forEach(a => { mesh(new THREE.CylinderGeometry(.11, .13, .65, 8), cloth, a * .2, .32, 0, tall); mesh(new THREE.CylinderGeometry(.07, .11, 1.15, 8), cloth, a * .47, 1.32, .04, tall).rotation.z = a * .27;
    mesh(new THREE.SphereGeometry(.045, 12, 10), new THREE.MeshBasicMaterial({ color: "#ff5a4a", fog: false }), a * .1, 2.22, .3, tall); G.halo(tall, "#ff3b2f", .38, a * .1, 2.22, .33, .8); });
  const halo = mesh(new THREE.TorusGeometry(1.35, .018, 6, 60), new THREE.MeshBasicMaterial({ color: "#ee8fae", transparent: true }), 1.1, .06, -8.1, s); halo.rotation.x = Math.PI / 2;
  const lamp = new THREE.PointLight("#ff9a66", 1.1, 8); lamp.position.set(2.4, .8, -7.6); s.add(lamp);
  let scared = -1;
  const flame = mesh(new THREE.SphereGeometry(.14, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffb36b" }), 2.4, .22, -7.6, s); const flameGlow = G.halo(s, "#ff9a5c", 1.9, 2.4, .25, -7.6, .6);
  blooms(s, 45, .65, d => { let x, z; do { x = rnd(-18, 18); z = rnd(-12, 10); } while (inLake(x, z)); d.position.set(x, 0, z); });
  // drifting mist and fireflies
  const mc = document.createElement("canvas"); mc.width = mc.height = 128; const g = mc.getContext("2d"), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, "rgba(200,215,230,.55)"); gr.addColorStop(1, "rgba(200,215,230,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const mistTex = new THREE.CanvasTexture(mc), mists = [], flies = [];
  for (let i = 0; i < 38; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: .3, depthWrite: false })); m.position.set(rnd(-40, 40), rnd(.4, 1.5), rnd(-50, -9)); m.scale.set(rnd(8, 16), rnd(1.5, 3.5), 1); s.add(m); mists.push(m); }
  for (let i = 0; i < 36; i++) { const f = mesh(new THREE.SphereGeometry(.028, 5, 4), new THREE.MeshBasicMaterial({ color: "#f7e58c" }), rnd(-10, 10), rnd(.4, 2.6), rnd(-14, 6), s); f.userData = { y: f.position.y, p: rnd(0, 6) }; G.halo(f, "#f4e36a", .28, 0, 0, 0, .6); flies.push(f); }
  parkedCar(s, 5.2, 8);
  const rain = falling(s, 280, "#aebfda", .45, 16), flash = new THREE.AmbientLight("#cddcff", 0); s.add(flash);
  const stand = on => { tall.visible = on; sitting.forEach(o => o.visible = !on); };
  return { s, startZ: 3, pool, who: new THREE.Vector3(1.1, 1.1, -8),
    scare() { scared = 0; }, reset() { scared = -1; stand(false); tall.position.set(1.1, 0, -7.55); halo.visible = flameGlow.visible = true; flame.material.color.set("#ffb36b"); lamp.intensity = 1.1; },
    update(dt, t) {
    rain(dt); pool.update(t);
    mists.forEach((m, i) => { m.position.x += dt * (.25 + (i % 5) * .08); if (m.position.x > 45) m.position.x = -45; });
    flies.forEach(f => { f.position.y = f.userData.y + Math.sin(t * 1.4 + f.userData.p) * .25; f.visible = Math.sin(t * 2.2 + f.userData.p * 3) > -.6; });
    halo.material.opacity = .45 + Math.sin(t * 3) * .35;
    const near = camera.position.distanceTo(who.position) < 6.5;
    head.rotation.y += ((near ? 1.1 : 0) - head.rotation.y) * Math.min(1, dt * 1.2); // slowly peeks over a shoulder
    const c = t % 11; flash.intensity = !calm && (c < .09 || (c > .2 && c < .26)) ? .8 : 0;
    if (scared < 0) return;
    scared += dt; flies.forEach(f => f.visible = false); halo.visible = flameGlow.visible = false; flame.material.color.set("#2a1a14"); lamp.intensity = 0;
    const struck = scared > .9;
    stand(struck);
    flash.intensity = !struck ? 0 : calm ? .45 : (scared < 1.04 || (scared > 1.18 && scared < 1.3)) ? 2.2 : .3;
    if (state === "run") { tall.position.z = Math.min(-5.2, tall.position.z + dt * 1.5); tall.position.y = Math.abs(Math.sin(t * 7)) * .07; tall.rotation.z = Math.sin(t * 7) * .05; }
  } };
}

/* ---------- moonlit mountain lookout ---------- */
// Each letter: star positions (1 wide, 1.6 tall), lines between them, and the bright star you tap.
const GLYPHS = [
  { ch: "A", pts: [[0, 0], [.25, .8], [.5, 1.6], [.75, .8], [1, 0]], lines: [[2, 1], [1, 0], [2, 3], [3, 4], [1, 3]], key: 2 },
  { ch: "Y", pts: [[0, 1.6], [.5, .85], [1, 1.6], [.5, 0]], lines: [[1, 0], [1, 2], [1, 3]], key: 1 },
  { ch: "U", pts: [[0, 1.6], [0, .45], [.28, 0], [.72, 0], [1, .45], [1, 1.6]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]], key: 0 },
  { ch: "S", pts: [[1, 1.35], [.72, 1.6], [.25, 1.6], [0, 1.22], [.25, .9], [.75, .72], [1, .38], [.74, 0], [.27, 0], [0, .25]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]], key: 4 },
  { ch: "H", pts: [[0, 1.6], [0, .8], [0, 0], [1, 1.6], [1, .8], [1, 0]], lines: [[1, 0], [1, 2], [1, 4], [4, 3], [4, 5]], key: 4 }
];
function dotTexture(stops) {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  stops.forEach(s => gr.addColorStop(s[0], s[1])); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function moonTexture() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d");
  g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(150,138,140,${rnd(.08, .28)})`; g.beginPath(); g.arc(rnd(0, 256), rnd(10, 118), rnd(2, 13), 0, 7); g.fill(); }
  return new THREE.CanvasTexture(c);
}
function buildLookout() {
  const s = baseScene([[0, "#050716"], [.3, "#101534"], [.47, "#34305a"], [.54, "#5b4261"], [1, "#0d0b14"]], "#2c2746", 45, 420, ["#9aa8e0", "#2a1c1c", .7], ["#c4d2ff", .65], ["#6b5d8e", .38]);
  const glowTex = dotTexture([[0, "rgba(255,255,255,1)"], [.18, "rgba(255,246,232,.95)"], [.45, "rgba(238,160,183,.28)"], [1, "rgba(238,160,183,0)"]]);
  const sprite = (map, color, size, parent, opacity = 1) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); o.scale.set(size, size, 1); parent.add(o); return o; };

  // starry sky: three twinkling layers and a soft milky way
  const starDot = dotTexture([[0, "rgba(255,255,255,1)"], [.4, "rgba(255,255,255,.8)"], [1, "rgba(255,255,255,0)"]]);
  const layers = [[900, 1.8, "#cfd8ff", .7], [320, 3, "#ffffff", .9], [90, 4.4, "#ffe3cc", .9], [800, 1.4, "#d9c4ea", .45]].map(([n, size, color, opacity], k) => {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2);
      let e = Math.asin(rnd(.03, 1)), az = a;
      if (k === 3) { az = rnd(-1.9, 1.9); e = .75 + az * .28 + (rnd(-1, 1) + rnd(-1, 1)) * .09; }
      pos.set([Math.sin(az) * Math.cos(e) * 480, Math.sin(e) * 480, -Math.cos(az) * Math.cos(e) * 480], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ map: starDot, color, size, sizeAttenuation: false, transparent: true, opacity, depthWrite: false, fog: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; s.add(p); return { m, opacity, k };
  });

  // moon
  const moon = new THREE.Group(); s.add(moon);
  mesh(new THREE.SphereGeometry(5.2, 32, 24), new THREE.MeshBasicMaterial({ map: moonTexture(), fog: false }), 0, 0, 0, moon);
  sprite(dotTexture([[0, "rgba(255,244,220,.75)"], [.2, "rgba(230,215,235,.3)"], [1, "rgba(180,170,230,0)"]]), "#ffffff", 46, moon);

  // distant mountains, seen from above the valley
  const far = new THREE.Group(); far.position.y = -30; s.add(far);
  [[-150, -230, 95, 66], [-62, -285, 105, 60], [30, -250, 85, 52], [118, -265, 105, 70], [215, -180, 100, 68], [-230, -120, 100, 64]].forEach(m => mountain(far, m[0], m[1], m[2], m[3], "#27243f", .66, true));
  [[-95, -150, 55, 33], [88, -140, 60, 35], [8, -175, 70, 24]].forEach(m => mountain(far, m[0], m[1], m[2], m[3], "#17172a", .95));
  const valley = mesh(new THREE.PlaneGeometry(900, 900), mat("#111827"), 0, -30, 0, s); valley.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 90; i++) sprite(starDot, i % 4 ? "#ffbd66" : "#ffe2b0", rnd(.5, 1.1), s, .9).position.set(rnd(-38, 34) * (i % 3 ? 1 : .4), -29, rnd(-125, -55));
  const mistTex = dotTexture([[0, "rgba(180,175,220,.5)"], [1, "rgba(180,175,220,0)"]]), mists = [];
  for (let i = 0; i < 24; i++) { const m = sprite(mistTex, "#8f8bbd", 1, s, .22); m.material.blending = THREE.NormalBlending; m.position.set(rnd(-80, 80), rnd(-27, -18), rnd(-110, -35)); m.scale.set(rnd(25, 55), rnd(3, 7), 1); mists.push(m); }

  // the overlook: rocky ledge, wooden railing, bench, lantern, pines and flowers
  const rockMat = mat("#4a424f", { flatShading: true, map: G.texture(G.maps.rock(), 2, 2) });
  mesh(new THREE.BoxGeometry(34, 30, 17), rockMat, 0, -15.05, 5.2, s);
  const top = mesh(new THREE.PlaneGeometry(34, 17), mat("#37403c", { map: G.texture(G.maps.turf(), 7, 3.5) }), 0, -.035, 5.2, s); top.rotation.x = -Math.PI / 2; top.userData.flat = true;
  for (let i = 0; i < 34; i++) { const r = mesh(new THREE.DodecahedronGeometry(rnd(.5, 1.3)), rockMat, -16 + i, rnd(-1.5, -.7), rnd(-3.9, -3.4), s); r.rotation.set(rnd(0, 3), rnd(0, 3), 0); }
  grass(s, "#3c5145", 850, (x, z) => Math.abs(x) < 16 && z > -3 && z < 13);
  const wood = mat("#93644a", { map: G.texture(G.maps.wood()) }), darkWood = mat("#573a2c", { map: G.texture(G.maps.wood()) });
  [-6, 6].forEach(x => mesh(new THREE.CylinderGeometry(.07, .09, 2.5, 8), darkWood, x, 1.25, -3.05, s)); G.lights(s, new THREE.Vector3(-6, 2.45, -3.05), new THREE.Vector3(6, 2.45, -3.05), 22, .55);
  for (let x = -12; x <= 12; x += 2) mesh(new THREE.BoxGeometry(.17, 1.15, .17), darkWood, x, .57, -3, s);
  [1.08, .62].forEach(y => mesh(new THREE.BoxGeometry(24.2, .12, .13), wood, 0, y, -3, s));
  const bench = new THREE.Group(); bench.position.set(-2.1, 0, -1.3); bench.rotation.y = .3; s.add(bench);
  mesh(new THREE.BoxGeometry(2.2, .12, .65), wood, 0, .5, 0, bench); mesh(new THREE.BoxGeometry(2.2, .38, .1), wood, 0, .92, .34, bench);
  [-.9, .9].forEach(x => { mesh(new THREE.BoxGeometry(.12, .5, .55), darkWood, x, .25, 0, bench); mesh(new THREE.BoxGeometry(.1, .65, .1), darkWood, x, .76, .34, bench); });
  mesh(new THREE.BoxGeometry(.75, .07, .67), mat("#b51f35"), .45, .6, 0, bench); // folded blanket
  mesh(new THREE.CylinderGeometry(.09, .08, .2, 14), mat("#eea0b7"), -.55, .66, 0, bench); // warm mug
  const lantern = new THREE.Group(); lantern.position.set(1.7, 0, -1.8); s.add(lantern);
  mesh(new THREE.CylinderGeometry(.16, .2, .08, 12), darkWood, 0, .04, 0, lantern);
  mesh(new THREE.CylinderGeometry(.11, .11, .28, 12), new THREE.MeshBasicMaterial({ color: "#ffc477" }), 0, .22, 0, lantern);
  mesh(new THREE.ConeGeometry(.18, .13, 12), darkWood, 0, .43, 0, lantern);
  sprite(glowTex, "#ff9c55", 1.5, lantern, .55).position.y = .24;
  const lamp = new THREE.PointLight("#ff9c66", 1.2, 9); lamp.position.set(1.5, .8, -1.4); s.add(lamp);
  [[-8, -1.5, 1.3], [-11, 3, 1.6], [-6.8, 5.5, 1], [9.5, -1.2, 1.2], [12, 4, 1.7], [-13.5, -1, 1], [14, -1.8, .9]].forEach(p => pine(s, p[0], p[1], p[2]));
  blooms(s, 30, .6, d => { d.position.set(rnd(-9, 9), 0, rnd(-2.8, -1.6)); });
  parkedCar(s, 5.8, -.9);

  // the AYUSH constellation
  const sky = new THREE.Group(); s.add(sky);
  const strip = new THREE.PlaneGeometry(1, 1); strip.translate(.5, 0, 0);
  const lineMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const coreMat = lineMat("#ffe9ef", .85), haloMat = lineMat("#e8799f", .22), ringMat = lineMat("#ffc4d6", .8);
  const letters = GLYPHS.map((g, i) => {
    const x0 = -3.5 + i * 1.5, at = g.pts.map(p => new THREE.Vector3(x0 + p[0], p[1] - .8, 0));
    const stars = at.map((p, j) => { const o = sprite(glowTex, "#ffffff", .2, sky, .5); o.position.copy(p); return o; });
    const lines = g.lines.map(([a, b]) => {
      const d = at[b].clone().sub(at[a]), line = new THREE.Group(); line.position.copy(at[a]); line.rotation.z = Math.atan2(d.y, d.x);
      [[.028, coreMat], [.11, haloMat]].forEach(([w, m]) => mesh(strip, m, 0, 0, 0, line).scale.y = w);
      line.visible = false; sky.add(line); return { line, len: d.length() };
    });
    const ring = mesh(new THREE.RingGeometry(.235, .262, 40), ringMat.clone(), at[g.key].x, at[g.key].y, 0, sky);
    return { ch: g.ch, key: g.key, stars, lines, ring, at: -1 };
  });
  let now = 0;
  const shoot = mesh(strip, lineMat("#ffffff", 0), 0, 0, 0, s);
  const D = 100, EYE = new THREE.Vector3(0, 1.75, 4);
  function layout() { // keeps the whole name and the moon on screen on tall and wide displays
    const halfW = D * Math.tan(camera.fov * Math.PI / 360) * camera.aspect, k = Math.min(10.5, halfW * 1.72 / 7);
    sky.scale.setScalar(k); sky.position.set(0, EYE.y + D * .45, EYE.z - D);
    const tall = camera.aspect < 1, az = tall ? .17 : .62, el = tall ? .66 : .4;
    moon.position.set(Math.sin(az) * 120, EYE.y + Math.tan(el) * 120, EYE.z - Math.cos(az) * 120);
    moon.scale.setScalar(tall ? .75 : 1);
  }
  layout();
  return { s, eye: EYE, sky, letters, layout,
    light(i) { const l = letters[i]; if (l.at >= 0) return false; l.at = now; return true; },
    reset() { letters.forEach(l => { l.at = -1; }); },
    count: () => letters.filter(l => l.at >= 0).length,
    update(dt, t) {
      now = t; layout();
      layers.forEach(l => { l.m.opacity = l.opacity * (calm || l.k === 3 ? 1 : .82 + Math.sin(t * (1.1 + l.k * .7) + l.k * 2) * .18); });
      mists.forEach((m, i) => { m.position.x += dt * (.4 + (i % 4) * .15); if (m.position.x > 90) m.position.x = -90; });
      lamp.intensity = 1.2 + (calm ? 0 : Math.sin(t * 9) * .07);
      const done = letters.every(l => l.at >= 0);
      letters.forEach((l, i) => {
        const lit = l.at >= 0, age = lit ? t - l.at : 0, pulse = calm ? 0 : Math.sin(t * 3 + i * 1.3);
        l.stars.forEach((o, j) => { const isKey = j === l.key, size = lit ? (isKey ? .62 : .44) + pulse * .025 : isKey ? .56 + pulse * .1 : .17; o.scale.set(size, size, 1); o.material.opacity = lit || isKey ? 1 : .5; });
        l.ring.visible = !lit; l.ring.scale.setScalar(1 + pulse * .13); l.ring.material.opacity = .6 + pulse * .3;
        l.lines.forEach((e, j) => { const p = lit ? Math.min(1, Math.max(0, calm ? 1 : age * 3.2 - j * .55)) : 0; e.line.visible = p > 0; e.line.scale.x = e.len * p; });
      });
      coreMat.opacity = done && !calm ? .82 + Math.sin(t * 2) * .18 : .85;
      const c = t % 3.6; // shooting stars once the name is complete
      shoot.material.opacity = done && !calm && c < .9 ? Math.sin(c / .9 * Math.PI) * .8 : 0;
      const n = Math.floor(t / 3.6) % 3;
      shoot.position.set(-55 + n * 38 + c * 34, 88 - n * 7 - c * 15, -150); shoot.rotation.z = Math.PI - .42; shoot.scale.set(13, .3, 1);
    } };
}

/* ---------- bouquet clearing + cake ---------- */
function buildParty() {
  const s = baseScene([[0, "#160f1c"], [.4, "#4b2940"], [.52, "#b56268"], [1, "#271519"]], "#6a3c4c", 32, 270, ["#ffd9df", "#2c2219", .75], ["#ffc29a", .65], ["#e08a8c", .55]);
  ground(s, "#374a32"); grass(s, "#526d42", 1500, (x, z) => Math.hypot(x, z) > 3);
  mountain(s, -100, -180, 95, 90, "#4a3040"); mountain(s, 105, -190, 100, 105, "#432c3e");
  for (let i = 0; i < 60; i++) pine(s, (i % 2 ? 1 : -1) * rnd(12, 45), rnd(-65, 12), rnd(.8, 1.6));
  blooms(s, 130, .8, d => { let x, z; do { x = rnd(-15, 15); z = rnd(-28, 10); } while (Math.hypot(x, z) < 3); d.position.set(x, 0, z); });
  const pole = mat("#6b4430", { map: G.texture(G.maps.wood()) }), V = (x, y, z) => new THREE.Vector3(x, y, z);
  [-7, 7].forEach(x => mesh(new THREE.CylinderGeometry(.08, .11, 4.4, 8), pole, x, 2.2, -7, s));
  G.lights(s, V(-7, 4.35, -7), V(7, 4.35, -7), 34, 1.25);
  const cake = new THREE.Group(); cake.visible = false; s.add(cake);
  const sponge = G.texture(G.maps.sponge(), 4, 1), icing = G.texture(G.maps.cream(), 3, 1);
  const surface = color => color === "#eea0b7" || color === "#f6e9e2" ? new THREE.MeshPhongMaterial({ color, map: icing, specular: "#664450", shininess: 38 }) : color === "#171013" ? new THREE.MeshPhongMaterial({ color: "#241a1f", specular: "#c9a46a", shininess: 70 }) : mat(color === "#5a3424" ? "#7a4730" : "#8d513a", { map: sponge });
  const cyl = (r1, r2, h, color, y) => mesh(new THREE.CylinderGeometry(r1, r2, h, 64), surface(color), 0, y, 0, cake);
  const gold = new THREE.MeshPhongMaterial({ color: "#c99a55", specular: "#fff0c0", shininess: 90 }), pearl = new THREE.SphereGeometry(.036, 10, 8);
  [[1.51, .84, 90], [1.41, .07, 84], [1.07, .91, 64], [.69, 1.62, 44]].forEach(([r, y, n]) => { scatter(cake, pearl, gold, n, (d, i) => { const a = i / n * Math.PI * 2; d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); d.rotation.set(0, 0, 0); d.scale.setScalar(1); }).userData.flat = true; });
  cyl(1.35, 1.45, .8, "#5a3424", .4); cyl(1.5, 1.5, .08, "#171013", .84);
  cyl(1.05, 1.05, .6, "#6b3b29", 1.18); cyl(1.07, 1.07, .13, "#eea0b7", 1.52);
  cyl(.68, .68, .5, "#6b3b29", 1.83); cyl(.7, .7, .12, "#eea0b7", 2.12);
  const ball = (r, color, x, y, z) => mesh(new THREE.SphereGeometry(r, 18, 14), new THREE.MeshPhongMaterial({ color, specular: "#8a6670", shininess: 55 }), x, y, z, cake);
  for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, len = rnd(.07, .24); mesh(new THREE.CylinderGeometry(.04, .045, len, 8), surface("#eea0b7"), Math.cos(a) * .695, 2.07 - len / 2, Math.sin(a) * .695, cake); ball(.047, "#eea0b7", Math.cos(a) * .697, 2.07 - len, Math.sin(a) * .697); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; const d = ball(.09, "#eea0b7", Math.cos(a) * 1.04, 1.45 - (i % 3) * .05, Math.sin(a) * 1.04); d.scale.y = 1.6; }
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + .3; ball(.11, "#a91d32", Math.cos(a) * .87, 1.66, Math.sin(a) * .87); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ball(.085, i % 2 ? "#a91d32" : "#171013", Math.cos(a) * .52, 2.25, Math.sin(a) * .52); }
  cyl(.075, .075, .65, "#f6e9e2", 2.5); cyl(.012, .012, .12, "#171013", 2.87);
  const flame = new THREE.Group(); flame.position.y = 3.05; cake.add(flame);
  mesh(new THREE.SphereGeometry(.11, 14, 12), new THREE.MeshBasicMaterial({ color: "#ffad3d" }), 0, 0, 0, flame).scale.y = 1.8;
  mesh(new THREE.SphereGeometry(.055, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff6c9" }), 0, -.04, .08, flame).scale.y = 1.5;
  mesh(new THREE.SphereGeometry(.3, 16, 12), new THREE.MeshBasicMaterial({ color: "#ff9a4a", transparent: true, opacity: .16, depthWrite: false }), 0, 0, 0, flame);
  G.halo(flame, "#ffa04a", 1.5, 0, 0, 0, .65);
  const glow = new THREE.PointLight("#ff9c55", 1.4, 9); glow.position.y = 3.2; cake.add(glow);
  const smoke = []; for (let i = 0; i < 14; i++) { const p = mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: "#d8ccd4", transparent: true, opacity: 0, depthWrite: false }), 0, 3, 0, cake); smoke.push(p); }
  const petals = [], pg = G.petalGeometry(.24, .18, .06); pg.translate(-.12, 0, 0);
  for (let i = 0; i < 130; i++) { const m = mesh(pg, new THREE.MeshBasicMaterial({ color: ["#ffa6c2", "#d9203d", "#a8694a", "#33202c"][i % 4], vertexColors: true, side: THREE.DoubleSide }), rnd(-9, 9), rnd(0, 11), rnd(-10, 5), s); m.userData = rnd(0, 6); petals.push(m); }
  parkedCar(s, -8.6, -6.2);
  const rain = falling(s, 130, "#f0d5e0", .3, 11);
  let blownAt = -1, now = 0;
  return { s, cake, blow() { blownAt = now; flame.visible = false; glow.intensity = 0; }, reset() { blownAt = -1; flame.visible = true; glow.intensity = 1.4; cake.visible = false; smoke.forEach(p => p.material.opacity = 0); },
    update(dt, t) { now = t; rain(dt);
      petals.forEach(p => { p.position.y -= dt * (blownAt < 0 ? .45 : 1.3); p.position.x += Math.sin(t + p.userData) * dt * .4; p.rotation.x += dt * 1.3; p.rotation.z += dt; if (p.position.y < 0) p.position.y += 11; });
      if (blownAt < 0) { flame.scale.set(1 + Math.sin(t * 17) * .07, 1 + Math.sin(t * 11) * .12, 1); flame.rotation.z = Math.sin(t * 5) * .08; }
      else smoke.forEach((p, i) => { const a = t - blownAt - i * .13; if (a < 0 || a > 2) { p.material.opacity = 0; return; } p.position.set(Math.sin(a * 4 + i) * .14 * a, 2.95 + a * .75, 0); p.scale.setScalar(1 + a * 2); p.material.opacity = .55 * (1 - a / 2); });
    } };
}

/* ---------- rain on the windshield ---------- */
const rc = $("rain"), rx = rc.getContext("2d");
const bead = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), body = g.createRadialGradient(32, 26, 4, 32, 32, 30);
  body.addColorStop(0, "rgba(60,48,66,.1)"); body.addColorStop(.7, "rgba(40,32,48,.34)"); body.addColorStop(.92, "rgba(15,10,20,.42)"); body.addColorStop(1, "rgba(15,10,20,0)"); g.fillStyle = body; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();
  const low = g.createLinearGradient(0, 30, 0, 58); low.addColorStop(0, "rgba(255,225,230,0)"); low.addColorStop(1, "rgba(255,225,230,.75)"); g.fillStyle = low; g.beginPath(); g.ellipse(32, 41, 20, 15, 0, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.ellipse(23, 20, 6, 4.5, -.6, 0, 7); g.fill(); return c; })();
let trails = [];
let W = 1, H = 1, drops = [], wiperT = 0, lastA = null;
const newDrop = () => ({ x: Math.random() * W, y: Math.random() * H * .68, r: 1.1 + Math.random() ** 3 * 5.2, v: 0, a: 0 });
function windshield(dt) {
  rx.clearRect(0, 0, W, H);
  if ($("car").hidden) return;
  const target = Math.min(170, W * H / 4800);
  if (drops.length < target && Math.random() < dt * 70) drops.push(newDrop());
  wiperT += dt;
  const phase = (wiperT % 4.2) / 1.5, sweeping = phase < 1;
  const py = H * .69, len = Math.min(H * .5, W * .46), pivots = [W * .27, W * .72];
  const a = sweeping ? -Math.PI * .955 + Math.sin(phase * Math.PI) * Math.PI * .8 : -Math.PI * .955;
  if (sweeping && lastA !== null) { const lo = Math.min(a, lastA) - .04, hi = Math.max(a, lastA) + .04;
    drops = drops.filter(d => !pivots.some(px => { const q = Math.atan2(d.y - py, d.x - px), r = Math.hypot(d.x - px, d.y - py); return q > lo && q < hi && r < len && r > len * .15; })); }
  lastA = a;
  rx.save(); rx.beginPath(); cab.glass(W, H).forEach((p, i) => i ? rx.lineTo(p[0], p[1]) : rx.moveTo(p[0], p[1])); rx.closePath(); rx.clip();
  trails.forEach(s => { s.o -= dt * .14; rx.strokeStyle = `rgba(225,215,235,${Math.max(0, s.o)})`; rx.lineWidth = s.w; rx.lineCap = "round"; rx.beginPath(); rx.moveTo(s.x, s.y); rx.lineTo(s.nx, s.ny); rx.stroke(); });
  trails = trails.filter(s => s.o > 0).slice(-220);
  drops.forEach(d => {
    d.a = Math.min(1, d.a + dt * 5);
    if (d.r > 3.8 && !d.v && Math.random() < dt * .35) d.v = 25 + Math.random() * 80;
    if (d.v) { const x = d.x, y = d.y; d.y += d.v * dt; d.x += Math.sin(d.y * .07) * .3; d.v *= 1 - dt * .25; trails.push({ x, y, nx: d.x, ny: d.y, w: d.r * .75, o: .15 }); if (d.v < 14) d.v = 0; }
    rx.globalAlpha = d.a * .92; rx.drawImage(bead, d.x - d.r, d.y - d.r * 1.12, d.r * 2, d.r * 2.24); rx.globalAlpha = 1;
  });
  drops = drops.filter(d => d.y < H * .7);
  rx.lineCap = "round";
  pivots.forEach(px => { const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
    rx.strokeStyle = "#0e0a0c"; rx.lineWidth = 4; rx.beginPath(); rx.moveTo(px, py + 8); rx.lineTo(ex, ey); rx.stroke();
    rx.lineWidth = 7; rx.beginPath(); rx.moveTo(px + Math.cos(a) * len * .35, py + Math.sin(a) * len * .35); rx.lineTo(ex, ey); rx.stroke(); });
  rx.restore();
}

/* ---------- sound ---------- */
let lite = false;
function setLite(on, save = true) {
  lite = !!on; ratio = lite ? 1 : Math.min(devicePixelRatio, 2); renderer.setPixelRatio(ratio); post.lite = lite; post.enabled = true; post.ao = !lite && !small;
  suns.forEach(([, d]) => { d.castShadow = true; const n = lite || small ? 1024 : 4096; if (d.shadow.mapSize.x !== n) { d.shadow.mapSize.set(n, n); if (d.shadow.map) { d.shadow.map.dispose(); d.shadow.map = null; } } });
  resize(); $("lite").setAttribute("aria-pressed", lite); $("lite").textContent = lite ? "Lite: on" : "Lite";
  if (save) try { localStorage.setItem("lite", lite ? "1" : "0"); } catch (e) {}
}
$("lite").onclick = () => setLite(!lite);
const sound = window.Sound(); let muted = false;
$("sound").onclick = () => { muted = !muted; $("sound").textContent = muted ? "🔇" : "🔊"; sound.start(); sound.mute(muted); };

/* ---------- state ---------- */
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const road = buildRoad(), field = buildField(), lake = buildLake(), lookout = buildLookout(), sea = window.Seaside(THREE, G, { baseScene, mesh, mat, rnd, scatter, parkedCar, camera, calm }), party = buildParty(), stops = window.Stops(THREE, G, { baseScene, mesh, mat, rnd, scatter, pine, pineGeo, pineMat, ground, mountain, blooms, camera, calm, parkedCar }), fair = stops.fair, balloon = stops.balloon;
suns.find(x => x[0] === balloon.s)[1].castShadow = false;
const details = window.Details(THREE, G, { mesh, mat, scatter, name: C.friendName }, { road, field, lake, sea, fair, party });
suns.forEach(([s, d]) => G.shadows(s, d, small ? 1024 : 4096));
road.s.userData.grade = { tint: [1, .99, 1.03], sat: 1.08 }; field.s.userData.grade = { tint: [1.04, 1, .96], sat: 1.18 }; lake.s.userData.grade = { tint: [.9, 1, 1.07], sat: .98 }; lookout.s.userData.grade = { tint: [.94, .97, 1.1], sat: 1.12 };
sea.s.userData.grade = { tint: [1.06, 1, .93], sat: 1.2 }; fair.s.userData.grade = { tint: [1.05, .98, 1], sat: 1.18 }; balloon.s.userData.grade = { tint: [1.04, 1, .95], sat: 1.18 }; party.s.userData.grade = { tint: [1.03, 1, 1], sat: 1.1 };
const post = window.Post(THREE, renderer), cab = window.Cockpit(THREE, G), show = window.Celebration(THREE, G, party.s, camera, C.friendName, calm);
if (small) post.ao = false;  // phones keep the lighter pipeline; computers get ambient occlusion
{ let saved = null; try { saved = localStorage.getItem("lite"); } catch (e) {} if (C.lite || /[?&]lite\b/.test(location.search) || saved === "1") setLite(true, false); }  // Lite mode (config, ?lite link, or the Lite button)
let burning = false, state = "start", world = road, t = 0, stateT = 0, speed = 8, yaw = 0, pitch = 0, leg = 0, busy = false;
const found = new Set(), keys = {};
const LEGS = [["Flower field", 10], ["The quiet lake", 9], ["Moonlit lookout", 9], ["Seaside sunrise", 9], ["Fairground", 9], ["Hot-air balloon", 9], ["Somewhere special", 9]];
const hint = text => { $("hint").textContent = text || ""; $("hint").hidden = !text; };
function actions(...list) { $("actions").innerHTML = ""; list.forEach(([label, fn, cls]) => { const b = document.createElement("button"); b.textContent = label; if (cls) b.className = cls; b.onclick = fn; $("actions").appendChild(b); }); }
function fadeTo(fn) { if (busy) return; busy = true; $("fade").classList.add("on"); setTimeout(() => { fn(); $("fade").classList.remove("on"); busy = false; }, 600); }
function setState(n) { state = n; stateT = 0; const walk = n === "field" || n === "lake" || n === "sea" || n === "fair"; document.body.classList.toggle("flying", n === "balloon"); $("burn").hidden = n !== "balloon"; burning = false; document.body.classList.toggle("walking", walk); $("pad").hidden = !walk; $("wish").hidden = true; $("starNote").hidden = true; sound.place(n === "scare" ? "lake" : n === "lake" || n === "lookout" || n === "sea" || n === "fair" || n === "balloon" ? n : ["sky", "note", "cake", "blown", "final"].includes(n) ? "party" : "road"); document.body.classList.toggle("driving", n === "drive" || n === "arrived"); Object.keys(keys).forEach(k => keys[k] = false); }
function drive(n) {
  leg = n; world = road; setState("drive"); speed = 22; yaw = pitch = 0; $("car").hidden = false; drops = [];
  $("dest").textContent = "Next: " + LEGS[n][0]; hint("Sit back and enjoy the drive. Drag to look around.");
  actions(["Skip ahead ⏩", () => { stateT = Math.max(stateT, LEGS[leg][1] - 2); }, "ghost"]);
}
function arrive() {
  setState("arrived"); $("dest").textContent = "Arrived: " + LEGS[leg][0]; hint("We’re here!");
  actions(["Step out of the car 🚪", () => { sound.door(); fadeTo([enterField, enterLake, enterLookout, enterSea, enterFair, enterBalloon, enterParty][leg]); }]);
}
function walkIn(w, y, p) { world = w; $("car").hidden = true; camera.position.set(0, 1.65, W < H ? w.startZ + 2.1 : w.startZ); yaw = y; pitch = p; actions(); }
function enterField() { walkIn(field, 0, -.27); setState("field"); found.clear(); fieldHint(); actions(["Back to the car 🚗", () => fadeTo(() => drive(1))]); }
function fieldHint() { hint(found.size === 4 ? "You found all four colours! Head back to the car when ready." : `Tap a flower to read it · ${found.size}/4 colours found`); }
function enterLake() { lake.reset(); walkIn(lake, -.1, -.05); setState("lake"); hint("Someone is sitting by the lake… click them."); }
const L = C.lookout;
function enterLookout() {
  world = lookout; lookout.reset(); $("car").hidden = true; setState("lookout"); camera.position.copy(lookout.eye); yaw = 0; pitch = .17;
  hint(`${L.hint} · 0/5`); actions([L.backButton, () => fadeTo(() => drive(3))]);
}
function openStar(i) {
  const fresh = lookout.light(i), n = lookout.count(), letter = lookout.letters[i].ch;
  sound.star(i); if (fresh && n === 5) sound.chord();
  $("noteLetter").textContent = `✦ ${letter}`; $("noteText").textContent = L.notes[i] || "";
  const card = $("starNote"); card.hidden = false; card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
  if (fresh) hint(n === 5 ? L.completeHint : `${L.hint} · ${n}/5`);
  if (n === 5) $("actions").firstElementChild.classList.add("beckon");
}
$("noteClose").onclick = () => { $("starNote").hidden = true; };
function tapSky(x, y) {
  lookout.layout(); lookout.sky.updateMatrixWorld(true);
  let best = -1, score = Math.max(34, Math.min(56, W * .07));
  lookout.letters.forEach((l, i) => l.stars.forEach((o, j) => {
    if (l.at < 0 && j !== l.key) return; // before a letter lights up, only its ringed star responds
    const q = onScreen(o.getWorldPosition(v2)); if (!q) return;
    const d = Math.hypot(q.x - x, q.y - y); if (d < score) { score = d; best = i; }
  }));
  if (best >= 0) openStar(best); else $("starNote").hidden = true;
}
const O = C.sea;
function seaHint() { hint(sea.count() === sea.bottles.length && sea.wish.read ? O.completeHint : `${O.hint} · ${sea.count()}/${sea.bottles.length}`); }
function enterSea() {
  sea.reset(); walkIn(sea, 0, -.16); setState("sea"); seaHint();
  actions([O.backButton, () => fadeTo(() => drive(4))]);
}
const FA = C.fair, BA = C.balloon, GM = window.Games(FA, sound, i => { fair.win(i); showNote("🎟️", FA.games[i].ticket); fairHint(); });
function fairHint() { hint(fair.claimed ? FA.completeHint : `${FA.hint} · ${fair.tickets()}/3`); }
function enterFair() { fair.reset(); walkIn(fair, 0, -.1); setState("fair"); fairHint(); actions(["Back to the car 🚗".replace("Back to the car 🚗", FA.backButton), () => fadeTo(() => drive(5))]); }
function tapFair(x, y) {
  let best = null, score = 1;
  fair.targets.forEach(tg => { if (tg.prize ? fair.claimed : fair.won[tg.i]) return; const q = onScreen(tg.at); if (!q) return; const d = Math.hypot(q.x - x, q.y - y) / Math.max(48, 1.6 * q.scale); if (d < score) { score = d; best = tg; } });
  if (!best) return; if (!best.prize) { Object.keys(keys).forEach(k => keys[k] = false); $("starNote").hidden = true; sound.pluck(best.i); GM.open(best.i); return; }
  if (fair.tickets() < 3) { showNote("🎟️", FA.prizeLocked); return; }
  fair.claim(); sound.chord(); showNote(FA.prizeTitle, FA.prizeText); fairHint(); $("actions").firstElementChild.classList.add("beckon");
}
$("gameClose").textContent = FA.close; $("gameClose").onclick = () => GM.close();
function balloonHint() { hint(balloon.count() === 5 ? BA.completeHint : `${BA.hint} · ${balloon.count()}/5`); }
function enterBalloon() { balloon.reset(); world = balloon; $("car").hidden = true; setState("balloon"); camera.position.set(0, 39.65, -8); yaw = -.25; pitch = -.32; balloonHint(); $("burn").textContent = BA.burnButton; actions([BA.backButton, () => fadeTo(() => drive(6))]); }
function tapBalloon(x, y) {
  let best = -1, score = 1; balloon.pins.forEach((p, i) => { const q = onScreen(p.at); if (!q) return; const d = Math.hypot(q.x - x, q.y - y) / 44; if (d < score) { score = d; best = i; } });
  if (best < 0) return; balloon.read(best); sound.pluck(best); showNote("🎈 " + BA.names[best], BA.notes[best]); balloonHint(); if (balloon.count() === 5) $("actions").firstElementChild.classList.add("beckon");
}
{ const b = $("burn"), set = on => e => { e.preventDefault(); if (state !== "balloon") return; if (on !== burning) sound.burn(on); burning = on; if (on) b.setPointerCapture(e.pointerId); }; b.addEventListener("pointerdown", set(true)); ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => b.addEventListener(n, set(false))); b.addEventListener("contextmenu", e => e.preventDefault()); }
function showNote(title, text) { $("noteLetter").textContent = title; $("noteText").textContent = text; const card = $("starNote"); card.hidden = false; card.style.animation = "none"; void card.offsetWidth; card.style.animation = ""; }
function beckonIfDone() { if (sea.count() === sea.bottles.length && sea.wish.read) $("actions").firstElementChild.classList.add("beckon"); }
function tapBeach(x, y) {
  let best = null, score = 1;
  sea.bottles.concat(sea.wish).forEach(b => { if (b === sea.wish && b.read) return; const q = onScreen(b.at); if (!q) return; const d = Math.hypot(q.x - x, q.y - y) / Math.max(34, .55 * q.scale); if (d < score) { score = d; best = b; } });
  if (!best) { $("starNote").hidden = true; return; }
  if (best === sea.wish) { $("starNote").hidden = true; Object.keys(keys).forEach(k => keys[k] = false); $("wishText").value = ""; $("wish").hidden = false; $("wishText").focus({ preventScroll: true }); return; }
  const i = sea.bottles.indexOf(best); best.read = true; sound.pluck(i); showNote("💌 A message in a bottle", O.notes[i] || ""); seaHint(); beckonIfDone();
}
$("wishTitle").textContent = O.wishTitle; $("wishInfo").textContent = O.wishInfo; $("wishText").placeholder = O.wishPlaceholder; $("wishSend").textContent = O.wishButton; $("wishLater").textContent = O.wishCancel;
$("wishLater").onclick = () => { $("wish").hidden = true; };
$("wishSend").onclick = () => { if (state !== "sea") return; $("wishText").value = ""; $("wishText").blur(); $("wish").hidden = true; sea.send(); sound.chord(); showNote("✨", O.wishSent); seaHint(); beckonIfDone(); };
function enterParty() {
  world = party; party.reset(); $("car").hidden = true; setState("sky"); actions(); yaw = 0; pitch = .08; hint("Look up… something is falling from the sky.");
  $("sky").hidden = false; $("open").classList.remove("show");
  const ph = $("photo"); ph.style.animation = "none"; void ph.offsetWidth; ph.style.animation = "";
  setTimeout(() => { if (state === "sky") { $("open").classList.add("show"); hint("A bouquet for you."); } }, calm ? 1600 : 5000);
}
let modalDone = null;
function modal(title, button, color, done) {
  $("mTitle").textContent = title; $("mBtn").textContent = button; $("mSwatch").hidden = !color; if (color) $("mSwatch").style.background = color;
  $("modal").hidden = false; modalDone = done; Object.keys(keys).forEach(k => keys[k] = false);
  const card = $("modal").firstElementChild; card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
  $("mBtn").focus({ preventScroll: true });
}
const closeModal = () => { $("modal").hidden = true; const f = modalDone; modalDone = null; f && f(); };
$("mBtn").onclick = closeModal;
$("go").onclick = () => { sound.start(); fadeTo(() => { $("start").hidden = true; drive(0); }); };
$("open").onclick = () => { $("sky").hidden = true; hint(""); setState("note"); modal(C.bouquetNote, "One more surprise 🎂", null, () => fadeTo(() => { setState("cake"); party.cake.visible = true; hint("Tap the candle to blow it out."); $("candle").hidden = false; })); };
$("candle").onclick = () => { if (state !== "cake" || busy) return; setState("blown"); party.blow(); show.start(); sound.blow(); sound.birthday(); $("candle").hidden = true; hint("✨ Make a wish…"); };
const FV = C.finalVideo || {};
if (FV.file) {
  const v = $("clipVideo"); $("clipOpen").textContent = FV.button; $("clipOpen").hidden = false; $("clipTitle").textContent = FV.title; $("clipClose").textContent = FV.close; $("clipMissing").textContent = FV.missing;
  v.innerHTML = `<source src="${FV.file}.mp4" type="video/mp4"><source src="${FV.file}.webm" type="video/webm">`;
  const lastSrc = v.lastElementChild; lastSrc.addEventListener("error", () => { $("clipMissing").hidden = false; v.hidden = true; });
  $("clipOpen").onclick = () => { $("clip").hidden = false; $("clipMissing").hidden = true; v.hidden = false; if (sound.mute) sound.mute(true); v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  const closeClip = () => { v.pause(); $("clip").hidden = true; if (sound.mute) sound.mute(muted); };
  $("clipClose").onclick = closeClip; $("clip").addEventListener("pointerdown", e => { if (e.target === $("clip")) closeClip(); }); v.addEventListener("ended", () => { $("clipClose").classList.add("beckon"); });
}
function showFinal() { if (state !== "blown") return; setState("final"); hint(""); actions(); $("final").hidden = false; $("final").scrollTop = 0; }
$("replay").onclick = () => fadeTo(() => { $("final").hidden = true; show.stop(); party.reset(); drive(0); });
function startScare() { // silence, darkness, lightning, then the punchline
  setState("scare"); hint(""); actions(); lake.scare(); sound.hush();
  setTimeout(() => { if (state === "scare") sound.spooky(); }, 900);
}
function runAway() { sound.heartbeat(); setState("run"); hint("RUN! Back to the car!"); actions(); }

/* ---------- input ---------- */
const cv = $("world"); let down = null;
cv.addEventListener("pointerdown", e => { if (down) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener("pointermove", e => { if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.lx = e.clientX; down.ly = e.clientY;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) down.moved = true;
  if (down.moved && ["field", "lake", "lookout", "sea", "fair", "balloon", "drive", "arrived"].includes(state)) { yaw += dx * .0045; pitch = Math.max(-.7, Math.min(.5, pitch + dy * .0035)); if (state === "balloon") pitch = Math.max(-1.2, Math.min(.95, pitch)); if (state === "lookout") { yaw = Math.max(-.9, Math.min(.9, yaw)); pitch = Math.max(-.2, Math.min(.6, pitch)); } if (state === "drive" || state === "arrived") { yaw = Math.max(-.45, Math.min(.45, yaw)); pitch = Math.max(-.15, Math.min(.18, pitch)); } } });
const up = e => { if (!down || e.pointerId !== down.id) return; if (e.type === "pointerup" && !down.moved) tap(e.clientX, e.clientY); down = null; };
cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
const v = new THREE.Vector3();
function onScreen(p) { v.copy(p).applyMatrix4(camera.matrixWorldInverse); const depth = -v.z; if (depth < .2) return null; v.applyMatrix4(camera.projectionMatrix); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, depth, scale: H / (2 * Math.tan(camera.fov * Math.PI / 360) * depth) }; }
function tap(x, y) {
  if (busy || !$("modal").hidden || !$("wish").hidden || !$("game").hidden) return;
  if (state === "lookout") tapSky(x, y);
  else if (state === "fair") tapFair(x, y);
  else if (state === "balloon") tapBalloon(x, y);
  else if (state === "sea") tapBeach(x, y);
  else if (state === "field") {
    let best = null, score = 1;
    field.flowers.forEach(f => { const q = onScreen(f.pos); if (!q || q.depth > 24) return; const d = Math.hypot(q.x - x, q.y - y) / Math.max(26, f.r * q.scale) + q.depth * .004; if (d < score) { score = d; best = f; } });
    if (best) { sound.pluck(Object.keys(FLOWER).indexOf(best.key)); found.add(best.key); fieldHint(); modal(C.flowers[best.key], "Keep exploring", FLOWER[best.key][0]); }
  } else if (state === "lake") {
    const q = onScreen(lake.who); if (q && Math.abs(q.x - x) < Math.max(38, .8 * q.scale) && Math.abs(q.y - y) < Math.max(48, 1.1 * q.scale)) startScare();
  }
}
const KEY = { KeyW: "f", ArrowUp: "f", KeyS: "b", ArrowDown: "b", KeyA: "sl", KeyD: "sr", ArrowLeft: "l", ArrowRight: "r" };
addEventListener("keydown", e => { if (!$("game").hidden) { if (e.key === "Escape") GM.close(); return; } if (state === "balloon" && e.code === "Space") { e.preventDefault(); if (!burning) sound.burn(true); burning = true; return; } if (!$("wish").hidden) { if (e.key === "Escape") $("wish").hidden = true; return; } if (e.key === "Escape") $("starNote").hidden = true; if (e.key === "Escape" && !$("modal").hidden && state === "field") closeModal(); const k = KEY[e.code]; if (k && $("modal").hidden && !$("pad").hidden) { keys[k] = true; e.preventDefault(); } });
addEventListener("keyup", e => { if (e.code === "Space") burning = false; const k = KEY[e.code]; if (k) keys[k] = false; });
addEventListener("blur", () => Object.keys(keys).forEach(k => keys[k] = false));
document.querySelectorAll("#pad button").forEach(b => { const k = b.dataset.k, set = on => e => { e.preventDefault(); keys[k] = on; if (on) b.setPointerCapture(e.pointerId); };
  b.addEventListener("pointerdown", set(true)); ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => b.addEventListener(n, set(false))); b.addEventListener("contextmenu", e => e.preventDefault()); });

function resize() {
  W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); post.resize(W, H, ratio); cab.resize(W, H); camera.clearViewOffset();
  camera.aspect = W / H; camera.fov = W < H ? 76 : 62; camera.updateProjectionMatrix();
  const r = Math.min(devicePixelRatio, 1.5); rc.width = W * r; rc.height = H * r; rx.setTransform(r, 0, 0, r, 0, 0); drops = [];
}
addEventListener("resize", resize); resize();

/* ---------- loop ---------- */
function step(dt) {
  t += dt; stateT += dt;
  if (world === road) {
    let target = 8;
    if (state === "drive") { const dur = LEGS[leg][1], p = Math.min(1, stateT / dur); $("prog").style.width = p * 100 + "%"; target = stateT > dur - 2 ? Math.max(0, (dur - stateT) / 2 * 22) : 22; speed = target; if (p >= 1) arrive(); }
    else if (state === "arrived") speed = 0; else speed = target;
    road.move(speed * dt);
    const shake = calm ? 0 : Math.sin(t * 19) * .006 * (speed / 22);
    camera.position.set(1.7, 1.9 + shake, 3); camera.rotation.set(pitch - .035, yaw, 0);
    cab.update(t, speed, yaw, pitch, $("dest").textContent, (parseFloat($("prog").style.width) || 0) / 100, calm);
  } else if (world === party) {
    const cake = state === "cake" || state === "blown" || state === "final", tall = W < H;
    if (cake) {
      const dist = tall ? 6.4 / Math.min(1, camera.aspect * 1.7) : 7.2;
      const far = state === "final" && !tall ? dist * 1.32 : dist; // step back so the name and cake both fit above the card
      camera.userData.far = camera.userData.aim === undefined ? far : camera.userData.far + (far - camera.userData.far) * Math.min(1, dt * 2.5);
      camera.position.set(Math.sin(t * .25) * .35, 3.5, camera.userData.far);
      // once the message is up, aim lower so the cake sits above the card
      const aim = state === "final" ? (tall ? 2.1 - dist * .46 : 0) : state === "blown" ? 2.6 : 2;
      camera.userData.aim = camera.userData.aim === undefined ? aim : camera.userData.aim + (aim - camera.userData.aim) * Math.min(1, dt * 2.5);
      camera.lookAt(0, camera.userData.aim, 0);
      if (state === "cake") { camera.updateMatrixWorld(); const q = onScreen(v2.set(0, 2.85, 0)); if (q) { $("candle").style.left = q.x + "px"; $("candle").style.top = q.y + "px"; } }
    } else { camera.userData.aim = undefined; camera.position.set(0, 2.2, 8); camera.rotation.set(pitch, yaw, 0); }
  } else {
    if (state === "scare") { // turn to face the stranger and jerk closer when the lightning hits
      const p = camera.position, hit = stateT > .9, k = Math.min(1, dt * (hit ? 9 : 2));
      p.x += (1.1 - p.x) * k; p.z += ((hit ? -4.2 : Math.max(-4.2, Math.min(p.z, -1.5))) - p.z) * k; p.y = 1.7;
      yaw += (0 - yaw) * Math.min(1, dt * 6); pitch += ((hit ? .08 : -.1) - pitch) * Math.min(1, dt * 6);
      if (stateT > 2.5 && $("modal").hidden) modal(C.lakeReveal, C.runButton, null, runAway);
    } else if (state === "run") {
      // spin round and sprint back to the car
      yaw += (-2.23 - yaw) * Math.min(1, dt * 4); pitch *= .9;
      const k = Math.min(1, dt * 1.4); camera.position.x += (1.2 - camera.position.x) * k; camera.position.z += (4.9 - camera.position.z) * k; camera.position.y = 1.65 + (calm ? 0 : Math.abs(Math.sin(t * 11)) * .13);
      if (stateT > 2.2) fadeTo(() => drive(2));
    } else if ($("modal").hidden && $("wish").hidden && $("game").hidden && (state === "field" || state === "lake" || state === "sea" || state === "fair")) {
      yaw += ((keys.l ? 1 : 0) - (keys.r ? 1 : 0)) * dt * 1.7;
      const f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0), side = (keys.sr ? 1 : 0) - (keys.sl ? 1 : 0), sp = 3.8 * dt, p = camera.position;
      p.x += (-Math.sin(yaw) * f + Math.cos(yaw) * side) * sp; p.z += (-Math.cos(yaw) * f - Math.sin(yaw) * side) * sp;
      p.x = Math.max(-17, Math.min(17, p.x)); p.z = Math.max(state === "lake" ? -7 : state === "sea" || state === "fair" ? -4.6 : -28, Math.min(11, p.z));
      if (state === "lake") { const dx = p.x - 1.1, dz = p.z + 8, d = Math.hypot(dx, dz); if (d < 2.3) { p.x = 1.1 + dx / d * 2.3; p.z = -8 + dz / d * 2.3; } }
      p.y = 1.65 + (f || side ? Math.sin(t * 9) * .035 : 0);
    }
    if (state === "balloon") { balloon.fly(dt, t, camera, burning); sound.wind(balloon.alt01); camera.rotation.set(pitch, yaw, balloon.roll); }
    else {
    const jolt = !calm && state === "scare" && stateT > .9 && stateT < 1.5 ? (1.5 - stateT) * .05 : !calm && state === "run" ? .012 : 0;
    camera.rotation.set(pitch + Math.sin(t * 47) * jolt, yaw + Math.sin(t * 39) * jolt, Math.sin(t * 31) * jolt); }
  }
  world.update(dt, t); details.update(world.s, dt, t);
  const aside = world === party && state === "final" && W > H && H <= 500;
  if (aside !== !!(camera.view && camera.view.enabled)) { if (aside) camera.setViewOffset(W, H, W * .24, 0, W, H); else camera.clearViewOffset(); }
  sound.drive(speed, world === road && state !== "start" && state !== "arrived");
  if (world === party) { camera.updateMatrixWorld(); show.update(dt, state === "final", sound.boom);
    if (state === "blown") { if (stateT > 3.5 && !$("actions").firstChild) actions([C.readButton || "Read your message 💌", showFinal]); if (stateT > 14) showFinal(); } }
}
const v2 = new THREE.Vector3();
let prev = performance.now();
let frames = 0, spent = 0;
function adapt(ms) { // if a device struggles, trade sharpness first and shadows last
  if (ms > 500) return; frames++; spent += ms; if (spent < 4000) return;
  const slow = spent / frames > 34; frames = spent = 0; if (!slow) return;
  if (post.ao) post.ao = false;
  else if (ratio > 1) { ratio = Math.max(1, ratio - .5); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); post.resize(W, H, ratio); }
  else if (post.enabled) post.enabled = false;
  else if (suns[0][1].castShadow) suns.forEach(([, d]) => { d.castShadow = false; });
}
renderer.setAnimationLoop(now => { const dt = Math.min(.05, Math.max(0, (now - prev) / 1000)); adapt(now - prev); prev = now; step(dt); G.wind.value = calm ? 0 : t; camera.updateMatrixWorld(); world.s.userData.dome.position.copy(camera.position); if (world.pool) world.pool.reflect(renderer, world.s, camera);
  if (post.enabled) { if (post.ao) post.depthPass(world.s, camera); post.begin(); } else renderer.setRenderTarget(null);
  renderer.render(world.s, camera);
  if (!$("car").hidden) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(cab.scene, cab.camera); renderer.autoClear = true; }
  if (post.enabled) { const u = world.s.userData, fx = { grade: u.grade };
    if (u.rays && u.sunAt) { camera.updateMatrixWorld(); const q = onScreen(u.sunAt); if (q) { const k = Math.max(0, Math.min(1, 1.5 - Math.hypot(q.x / W - .5, q.y / H - .5) * 1.4)); if (k > 0) { fx.rays = u.rays * k; fx.sun = [q.x / W, 1 - q.y / H]; } } }
    post.end(t, world === party && (state === "final" || state === "blown") ? 1.25 : 1, fx); }
  windshield(dt); });
})();
