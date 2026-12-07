/* First-person driver's seat, built in 3D and re-fitted to the screen shape on every resize. */
window.Cockpit = (THREE, G) => {
"use strict";
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .05, 20);
camera.rotation.order = "YXZ";
scene.add(new THREE.HemisphereLight("#d8b9c4", "#241318", .85));
const sun = new THREE.DirectionalLight("#ffd2c0", .75); sun.position.set(.4, 1, -.9); scene.add(sun);
const glowLight = new THREE.PointLight("#ff7f9a", .5, 1.6); scene.add(glowLight);

const grain = (rx, ry) => G.texture(G.maps.leather(), rx, ry);
const phong = (color, extra = {}) => new THREE.MeshPhongMaterial({ color, specular: "#33242a", shininess: 18, ...extra });
const M = {
  dash: phong("#5a3a36", { map: grain(5, 5) }), dark: phong("#2b1c20", { map: grain(4, 4) }),
  wheel: phong("#5b3a2e", { map: grain(14, 2), specular: "#80594a", shininess: 30 }),
  black: phong("#171013"), chrome: phong("#a9a2a6", { specular: "#ffffff", shininess: 90 }),
  red: phong("#b51f35"), stitch: new THREE.MeshBasicMaterial({ color: "#c07f91" }),
  glove: phong("#8a5a47", { map: grain(2, 2), specular: "#8a6458", shininess: 28 }), sleeve: phong("#8f1c32", { map: grain(6, 8) }),
  wood: phong("#8a5a3e", { map: G.texture(G.maps.wood(), 3, 1), specular: "#b08470", shininess: 60 })
};
const add = (geo, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
function between(o, a, b) { const d = b.clone().sub(a), len = d.length(); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); o.scale.y = len; }
function bar(p, a, b, r0, r1, m) { const o = add(new THREE.CylinderGeometry(r1, r0, 1, 18), m, p); between(o, a, b); return o; }
function tube(p, pts, r, m) { return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 10), m, p); }
function slab(p, w, h, d, r, m) { // rounded box
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -d / 2); return add(g, m, p);
}
const face = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return { c, g: c.getContext("2d"), t, m: new THREE.MeshBasicMaterial({ map: t, transparent: true }) }; };
function dialFace(label, max, step) {
  const f = face(256, 256), g = f.g;
  g.fillStyle = "#140c10"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 24px Nunito, sans-serif";
  for (let i = 0; i <= 20; i++) { const a = Math.PI * (.75 + i / 20 * 1.5), big = i % 4 === 0; g.strokeStyle = i > 16 ? "#ff5468" : "#f6d9d2"; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(128 + Math.cos(a) * (big ? 96 : 104), 128 + Math.sin(a) * (big ? 96 : 104)); g.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); g.stroke(); }
  g.fillStyle = "#f6e9e2"; for (let i = 0; i <= max; i += step) { const a = Math.PI * (.75 + i / max * 1.5); g.fillText(i, 128 + Math.cos(a) * 72, 128 + Math.sin(a) * 72); }
  g.fillStyle = "#eea0b7"; g.font = "800 20px Nunito, sans-serif"; g.fillText(label, 128, 182); return f;
}
function gauge(p, f, r, x) {
  const g = new THREE.Group(); g.position.x = x; p.add(g);
  add(new THREE.CircleGeometry(r, 40), f.m, g);
  add(new THREE.TorusGeometry(r, r * .075, 10, 48), M.chrome, g);
  const needle = new THREE.Group(); g.add(needle);
  add(new THREE.BoxGeometry(r * .8, r * .05, .002), new THREE.MeshBasicMaterial({ color: "#ff4a62" }), needle, r * .34, 0, .006);
  add(new THREE.CircleGeometry(r * .11, 20), M.chrome, g, 0, 0, .009);
  return v => { needle.rotation.z = -Math.PI * (.75 + Math.max(0, Math.min(1, v)) * 1.5); };
}
const screenFace = face(512, 288); let shown = "";
function drawScreen(title, progress) {
  const key = title + Math.round(progress * 200); if (key === shown) return; shown = key;
  const g = screenFace.g; g.fillStyle = "#160d13"; g.fillRect(0, 0, 512, 288);
  const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "#b51f35"); gr.addColorStop(1, "#eea0b7");
  const cut = title.indexOf(":"), top = title.slice(0, cut).toUpperCase(), name = title.slice(cut + 2);
  g.textAlign = "center"; g.fillStyle = "#eea0b7"; g.font = "800 34px Nunito, sans-serif"; g.fillText(top, 256, 62);
  g.fillStyle = "#fff3ee"; let size = 62; do { g.font = `700 ${size}px Fraunces, Georgia, serif`; size -= 2; } while (g.measureText(name).width > 476);
  g.fillText(name, 256, 142);
  g.fillStyle = "#3a252a"; g.fillRect(36, 206, 440, 18); g.fillStyle = gr; g.fillRect(36, 206, 440 * progress, 18);
  g.fillStyle = "#fff3ee"; g.font = "40px sans-serif"; g.fillText("✿", 36 + 440 * progress, 229);
  screenFace.t.needsUpdate = true;
}

let root = null, parts = null, pane = [];
function resize(W, H) {
  camera.aspect = W / H; camera.fov = W < H ? 76 : 62; camera.updateProjectionMatrix();
  if (root) { scene.remove(root); root.traverse(o => o.geometry && o.geometry.dispose()); }
  root = new THREE.Group(); scene.add(root);
  const tall = W < H, t = Math.tan(camera.fov * Math.PI / 360);
  const P = (sx, sy, d) => V((sx - .5) * 2 * d * t * camera.aspect, (.5 - sy) * 2 * d * t, -d); // screen fraction at depth d
  const halfW = d => d * t * camera.aspect;

  // dashboard: a padded top that falls away into the footwell
  const edge = -P(0, .715, .86).y, far = -P(0, .66, 1.2).y;
  const sh = new THREE.Shape(); sh.moveTo(1.22, -far - .06); sh.quadraticCurveTo(1.2, -far, 1.12, -far); sh.lineTo(.9, -edge + .004); sh.quadraticCurveTo(.84, -edge, .85, -edge - .045); sh.lineTo(.92, -1.5); sh.lineTo(1.22, -1.5);
  const dg = new THREE.ExtrudeGeometry(sh, { depth: 5, bevelEnabled: false, curveSegments: 10 }); dg.translate(0, 0, -2.5); dg.scale(1, 1, (halfW(1.15) + .05) / 2.5); dg.rotateY(Math.PI / 2); add(dg, M.dash, root);
  const trimY = P(0, .8, .84).y;
  const side = halfW(1.15) + .04;
  bar(root, V(-side, trimY, -.862), V(side, trimY, -.862), .011, .011, M.wood);
  bar(root, V(-side, trimY - .018, -.86), V(side, trimY - .018, -.86), .003, .003, M.stitch);
  // side doors with a window sill and armrest, seen when looking left or right
  const sill = P(0, .7, 1.15).y;
  [-1, 1].forEach(d => { const x = d * (side + .035); add(new THREE.BoxGeometry(.05, 1.1, 1.45), M.dash, root, x, sill - .55, -.45);
    bar(root, V(x - d * .025, sill, -1.17), V(x - d * .025, sill, .27), .022, .022, M.dark); bar(root, V(x - d * .04, sill - .22, -.95), V(x - d * .04, sill - .22, -.2), .026, .026, M.black);
    bar(root, V(x - d * .03, sill - .11, -.95), V(x - d * .03, sill - .11, .1), .006, .006, M.wood); });
  for (let i = -70; i <= 70; i++) if (Math.abs(i * .022) < halfW(1.15)) add(new THREE.BoxGeometry(.012, .0022, .002), M.stitch, root, i * .022, -edge - .022, -.842);

  // pillars, roof lining and sun visors
  [[0, 1], [1, -1]].forEach(([side, dir]) => {
    const low = P(side + dir * (tall ? -.025 : .012), .7, 1.15), high = P(side + dir * (tall ? .055 : .085), .02, .92);
    bar(root, low.clone().add(low.clone().sub(high).multiplyScalar(.25)), high.clone().add(high.clone().sub(low).multiplyScalar(.2)), tall ? .03 : .05, tall ? .026 : .042, M.dark);
    bar(root, low.clone().add(V(dir * (tall ? .026 : .045), 0, .005)), high.clone().add(V(dir * (tall ? .022 : .038), 0, .005)), .006, .006, M.black);
    const visor = slab(root, halfW(.9) * .38, .03, .012, .012, M.dark); visor.position.copy(P(.5 - dir * .27, .028, .88)); visor.rotation.x = .5;
  });
  const roofY = P(0, .035, .9).y; const roof = add(new THREE.BoxGeometry(5, .5, .06), M.dark, root, 0, roofY + .25, -.92); roof.rotation.x = .04;
  bar(root, V(-2.4, roofY, -.885), V(2.4, roofY, -.885), .008, .008, M.black);
  pane = [P(tall ? .0 : .035, .665, 1.12), P(tall ? .06 : .1, .04, .92), P(tall ? .94 : .9, .04, .92), P(tall ? 1 : .965, .665, 1.12)];

  // wing mirrors outside the glass
  [tall ? .035 : .055, tall ? .965 : .945].forEach(sx => { const g = new THREE.Group(); g.position.copy(P(sx, .62, 1.3)); root.add(g); const k = tall ? .55 : 1;
    slab(g, .13 * k, .075 * k, .04, .03 * k, M.red); slab(g, .105 * k, .054 * k, .006, .022 * k, phong("#5d7183", { specular: "#ffffff", shininess: 120 })).position.z = .027; });

  // rear-view mirror with a swinging flower charm
  const mirror = new THREE.Group(); mirror.position.copy(P(tall ? .7 : .665, tall ? .185 : .15, .86)); root.add(mirror);
  const mw = tall ? .15 : .24;
  slab(mirror, mw, mw * .32, .025, .025, M.black);
  slab(mirror, mw * .88, mw * .22, .004, .018, phong("#7d8d9c", { specular: "#ffffff", shininess: 130 })).position.z = .019;
  bar(mirror, V(0, mw * .16, 0), V(0, .2, -.03), .008, .008, M.black);
  const charm = new THREE.Group(); charm.position.set(0, -mw * .16, .02); mirror.add(charm);
  bar(charm, V(0, 0, 0), V(0, -.07, 0), .0013, .0013, M.chrome);
  [-.024, -.047].forEach((y, i) => add(new THREE.SphereGeometry(.006, 10, 8), i ? M.stitch : M.red, charm, 0, y, 0));
  const flower = add(G.bloomGeometry("#d4203f", "#ffd9a0", .02), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: "#3a0a12" }), charm, 0, -.09, 0);
  flower.rotation.x = Math.PI / 2; flower.scale.setScalar(.17);

  // steering position
  const k = Math.min(1, halfW(.72) / .335), wx = tall ? -.025 : -Math.min(.27, halfW(.72) * .34);
  const wheelAt = P(.5, tall ? .92 : .915, .72); wheelAt.x = wx; const R = .188 * k;

  // instrument cluster under its hood
  const cluster = new THREE.Group(); cluster.position.copy(P(.5, tall ? .765 : .79, .83)); cluster.position.x = wx * 1.12; cluster.scale.setScalar(k); root.add(cluster);
  slab(cluster, .27, .12, .02, .055, M.black).position.z = -.016;
  const speedo = gauge(cluster, dialFace("km/h", 120, 30), .056, -.064), revs = gauge(cluster, dialFace("rpm", 8, 2), .05, .07);
  tube(cluster, [V(-.155, -.01, 0), V(-.13, .056, .012), V(-.06, .077, .02), V(.02, .068, .02), V(.09, .07, .018), V(.14, .045, .01), V(.155, -.012, 0)], .014, M.dark);

  // air vents
  const vent = (x, y, s) => { const g = new THREE.Group(); g.position.set(x, y, -.838); g.scale.setScalar(s); root.add(g);
    add(new THREE.CircleGeometry(.047, 32), M.black, g); add(new THREE.TorusGeometry(.049, .006, 10, 40), M.chrome, g, 0, 0, .004);
    for (let i = -2; i <= 2; i++) add(new THREE.BoxGeometry(2 * Math.sqrt(.047 ** 2 - (i * .016) ** 2) - .008, .004, .006), M.dark, g, 0, i * .016, .006);
    add(new THREE.SphereGeometry(.008, 10, 8), M.chrome, g, 0, 0, .012); };
  const ventY = P(0, tall ? .86 : .875, .84).y;
  if (!tall) { vent(wx - .31, ventY, 1); vent(.1, ventY, .85); vent(P(.93, 0, .84).x, ventY, 1); } else vent(P(.86, 0, .84).x, ventY, .8);

  // centre screen with the next stop, plus little controls below it
  const sw = tall ? halfW(.8) * .74 : .27, screen = new THREE.Group(); screen.position.copy(P(tall ? .76 : .715, tall ? .662 : .765, .8)); screen.rotation.set(-.08, tall ? -.12 : -.22, 0); root.add(screen);
  slab(screen, sw + .016, sw * .5625 + .016, .018, .014, M.black).position.z = -.012;
  add(new THREE.PlaneGeometry(sw, sw * .5625), screenFace.m, screen, 0, 0, .003);
  for (let i = -1; i <= 1; i++) { const x = i * sw * .27, y = -sw * .4; add(new THREE.CylinderGeometry(sw * .055, sw * .06, .018, 24), M.chrome, screen, x, y, 0).rotation.x = Math.PI / 2; add(new THREE.SphereGeometry(sw * .012, 8, 6), M.stitch, screen, x, y + sw * .025, .012); }
  glowLight.position.copy(screen.position).add(V(-.05, .06, .12));

  // steering column and wheel
  bar(root, wheelAt.clone().add(V(0, -.05, -.02)), wheelAt.clone().add(V(0, -.3, -.22)), .045, .04, M.black);
  const tilt = new THREE.Group(); tilt.position.copy(wheelAt); tilt.rotation.x = -.3; root.add(tilt);
  const wheel = new THREE.Group(); tilt.add(wheel);
  add(new THREE.TorusGeometry(R, .019 * k, 20, 120), M.wheel, wheel);
  [-.62, .62].forEach(side => { const g = add(new THREE.TorusGeometry(R, .0215 * k, 16, 30, .5), M.wheel, wheel); g.rotation.z = Math.PI / 2 + side - .25; });
  for (let i = 0; i < 110; i++) { const a = i / 110 * Math.PI * 2, o = add(new THREE.BoxGeometry(.0055 * k, .0016, .001), M.stitch, wheel, Math.cos(a) * (R - .0125 * k), Math.sin(a) * (R - .0125 * k), .0155 * k); o.rotation.z = a + Math.PI / 2 + .35; }
  add(new THREE.TorusGeometry(R, .0205 * k, 16, 12, .09), M.red, wheel).rotation.z = Math.PI / 2 - .045;
  [Math.PI + .08, -.08, -Math.PI / 2].forEach(a => { const end = V(Math.cos(a) * R, Math.sin(a) * R, 0), mid = end.clone().multiplyScalar(.5).add(V(0, 0, .012));
    tube(wheel, [V(0, 0, .016), mid, end], .014 * k, M.black); tube(wheel, [V(0, 0, .032), mid.clone().add(V(0, 0, .015)), end.clone().multiplyScalar(.88).add(V(0, 0, .016))], .0038 * k, M.chrome); });
  const hub = slab(wheel, .115 * k, .084 * k, .028, .034 * k, M.dark); hub.position.z = .022;
  const badge = face(128, 128); badge.g.fillStyle = "#25161a"; badge.g.beginPath(); badge.g.arc(64, 64, 62, 0, 7); badge.g.fill(); badge.g.fillStyle = "#eea0b7"; badge.g.font = "84px serif"; badge.g.textAlign = "center"; badge.g.textBaseline = "middle"; badge.g.fillText("✿", 64, 70);
  add(new THREE.CircleGeometry(.027 * k, 32), badge.m, wheel, 0, 0, .042); add(new THREE.TorusGeometry(.028 * k, .0028 * k, 8, 36), M.red, wheel, 0, 0, .042);

  // gloved hands holding the wheel, with sleeves reaching back toward the seat
  const hands = [[-1, 2.62], [1, .52]].map(([side, a]) => {
    const grip = new THREE.Group(); grip.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); grip.rotation.z = a - Math.PI / 2; wheel.add(grip); // x runs along the rim, y points outward
    const h = new THREE.Group(); h.scale.setScalar(k); grip.add(h);
    const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => add(new THREE.SphereGeometry(r, 18, 14), M.glove, h, x, y, z).scale.set(sx, sy, sz);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .0175; // fingers curl over the outside of the rim
      tube(h, [V(x, -.012, .027), V(x, .012, .03), V(x, .029, .012), V(x, .028, -.012), V(x, .012, -.027)], .0088, M.glove); ball(.0088, x, .012, -.027); ball(.0105, x, .006, .031); }
    ball(.03, 0, -.019, .027, 1.25, .95, .62); // back of the hand
    tube(h, [V(-side * .027, -.026, .024), V(-side * .041, -.006, .027), V(-side * .047, .014, .018)], .01, M.glove); ball(.01, -side * .047, .014, .018);
    const wrist = new THREE.Object3D(); wrist.position.set(side * .006, -.042, .03); h.add(wrist);
    const elbow = V(wx + side * .36 * k, wheelAt.y - .3, -.4);
    return { wrist, elbow, cuff: bar(root, V(0, 0, 0), UP, .026 * k, .024 * k, M.black), arm: bar(root, V(0, 0, 0), UP, .052 * k, .029 * k, M.sleeve) };
  });
  parts = { wheel, hands, speedo, revs, charm, tall };
}

const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), q = V(0, 0, 0);
return { scene, camera, resize,
  update(t, speed, yaw, pitch, title, progress, calm) {
    camera.rotation.set(pitch, yaw, 0);
    const v = speed / 22, move = calm ? 0 : 1;
    root.position.y = Math.sin(t * 17) * .0011 * v * move;
    parts.wheel.rotation.z = (Math.sin(t * .9) * .09 + Math.sin(t * 2.3) * .025) * v * move;
    parts.charm.rotation.z = (Math.sin(t * 2.5) * (.07 + v * .13) + Math.sin(t * 6.1) * .02 * v) * move;
    parts.speedo(v * .72 + Math.sin(t * 3.7) * .008 * v);
    parts.revs(.1 + v * .35 + Math.sin(t * 8) * .012 * v);
    drawScreen(title, progress);
    root.updateMatrixWorld(true);
    parts.hands.forEach(h => { h.wrist.getWorldPosition(a); root.worldToLocal(a); c.copy(h.elbow).sub(a).normalize(); q.copy(a).addScaledVector(c, .05); between(h.cuff, b.copy(a).addScaledVector(c, -.008), q); between(h.arm, q, h.elbow); });
  },
  glass(W, H) { // windshield outline in screen pixels, used to keep rain on the glass
    camera.updateMatrixWorld();
    return pane.map(p => { q.copy(p).project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; });
  } };
};
