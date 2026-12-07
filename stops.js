/* Fairground (walk-around, three booths and a prize stall) and hot-air balloon (fly over the whole trip). */
window.Stops = (THREE, G, H) => {
"use strict";
const { baseScene, mesh, mat, rnd, scatter, pine, pineGeo, pineMat, ground, mountain, blooms, camera, calm, parkedCar } = H;
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), TAU = Math.PI * 2;
const flat = o => { o.userData.flat = true; return o; };
const basic = c => new THREE.MeshBasicMaterial({ color: c });
const gloss = (c, sh = 60) => new THREE.MeshPhongMaterial({ color: c, specular: "#ffffff", shininess: sh });
const layer = (color, k, extra = {}) => new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k, ...extra });
const PAL = ["#b51f35", "#eea0b7", "#1a1216", "#8a5236"], GOLD = ["#ffd48a", "#ff8fb4", "#fff0cf", "#ff5a74"];
const darkMat = mat("#2b1d20");
function link(parent, a, b, r, m) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), m), d = b.clone().sub(a), len = d.length(); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); o.scale.y = len; parent.add(o); return o; }
function disc(s, x, y, z, rx, rz, color, k, extra) { const o = mesh(new THREE.CircleGeometry(1, 56), layer(color, k, extra), x, y, z, s); o.rotation.x = -Math.PI / 2; o.scale.set(rx, rz, 1); return flat(o); }
function signPlane(text, w, h, bg, fg) {
  const c = G.canvas(512, Math.round(512 * h / w), (g, cw, ch) => { g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, cw - 20, ch - 20);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; let size = 130; do { g.font = `700 ${size}px Georgia, serif`; size -= 6; } while (g.measureText(text).width > cw - 70); g.fillText(text, cw / 2, ch / 2 + 6); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}
const pulseRing = (s, x, z, color) => { const r = mesh(new THREE.TorusGeometry(.62, .03, 8, 48), basic(color), x, .05, z, s); r.rotation.x = Math.PI / 2; const h = G.halo(s, color, 1.6, x, .35, z, .4); return { r, h }; };

/* ---------- shared models ---------- */
function ferris(R) {
  const g = new THREE.Group(), wheel = new THREE.Group(), hubY = R + 1.5; wheel.position.y = hubY; g.add(wheel);
  const metal = gloss("#ede0da", 50), red = gloss("#b51f35", 40), pivots = [];
  [-.55, .55].forEach(z => { mesh(new THREE.TorusGeometry(R, .09, 8, 72), metal, 0, 0, z, wheel); mesh(new THREE.TorusGeometry(R * .55, .07, 8, 56), metal, 0, 0, z, wheel);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, sp = mesh(new THREE.BoxGeometry(R, .05, .05), metal, Math.cos(a) * R / 2, Math.sin(a) * R / 2, z, wheel); sp.rotation.z = a; } });
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; mesh(new THREE.BoxGeometry(.05, .05, 1.1), metal, Math.cos(a) * R, Math.sin(a) * R, 0, wheel); }
  mesh(new THREE.CylinderGeometry(.55, .55, 1.5, 20), red, 0, 0, 0, wheel).rotation.x = Math.PI / 2;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.14, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 72), c = new THREE.Color(), d = new THREE.Object3D();
  for (let i = 0; i < 72; i++) { const a = (i >> 1) / 36 * TAU; d.position.set(Math.cos(a) * (R + .12), Math.sin(a) * (R + .12), i % 2 ? .62 : -.62); d.updateMatrix(); bulbs.setMatrixAt(i, d.matrix); bulbs.setColorAt(i, c.set(GOLD[(i >> 1) % 4])); }
  bulbs.frustumCulled = false; wheel.add(bulbs);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .26, pv = new THREE.Group(); pv.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(pv); pivots.push(pv);
    mesh(new THREE.CylinderGeometry(.03, .03, .8, 6), metal, 0, -.4, 0, pv); const car = new THREE.Group(); car.position.y = -.95; pv.add(car);
    mesh(new THREE.BoxGeometry(1.1, .75, 1.2), gloss(PAL[i % 4], 50), 0, 0, 0, car); mesh(new THREE.BoxGeometry(1.2, .08, 1.3), darkMat, 0, .4, 0, car); mesh(new THREE.ConeGeometry(.85, .4, 4), mat("#f6e9e2"), 0, .65, 0, car).rotation.y = Math.PI / 4;
    mesh(new THREE.BoxGeometry(.9, .4, .05), basic("#ffe1a8"), 0, .05, .61, car); }
  [-1.25, 1.25].forEach(z => { link(g, V(-R * .6, 0, z), V(0, hubY, z), .13, metal); link(g, V(R * .6, 0, z), V(0, hubY, z), .13, metal); });
  mesh(new THREE.BoxGeometry(R * 1.5, .3, 3.2), darkMat, 0, .15, 0, g);
  return { group: g, wheel, spin(dt) { wheel.rotation.z -= dt * .16; pivots.forEach(p => { p.rotation.z = -wheel.rotation.z; }); } };
}
function bear(parent, x, y, z, s, color = "#a8694a") {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const m = mat(color), light = mat("#ead0b0"), eye = basic("#120a0d"), pink = mat("#ee8fae");
  mesh(new THREE.SphereGeometry(.5, 18, 14), m, 0, .5, 0, g).scale.y = 1.05; mesh(new THREE.SphereGeometry(.38, 18, 14), m, 0, 1.2, 0, g);
  [-1, 1].forEach(a => { mesh(new THREE.SphereGeometry(.13, 10, 8), m, a * .28, 1.5, 0, g); mesh(new THREE.SphereGeometry(.18, 10, 8), m, a * .5, .55, .1, g); mesh(new THREE.SphereGeometry(.2, 10, 8), m, a * .26, .08, .22, g); mesh(new THREE.SphereGeometry(.045, 8, 6), eye, a * .13, 1.27, .34, g); mesh(new THREE.SphereGeometry(.09, 8, 6), pink, a * .11, .86, .4, g).scale.x = 1.5; });
  mesh(new THREE.SphereGeometry(.15, 10, 8), light, 0, 1.13, .31, g); mesh(new THREE.SphereGeometry(.045, 8, 6), eye, 0, 1.19, .45, g); mesh(new THREE.SphereGeometry(.06, 8, 6), pink, 0, .86, .42, g);
  return g;
}

/* ---------- the fairground ---------- */
function buildFair() {
  const s = baseScene([[0, "#4d5f98"], [.3, "#9a86b8"], [.46, "#f3b3b0"], [.54, "#ffd9b0"], [.6, "#c58f8a"], [1, "#5a4650"]], "#d9a2a4", 36, 320, ["#ffe6dc", "#4b3a3a", .95], ["#ffcfa8", .75], ["#f2b6ae", .6]);
  ground(s, "#527b48"); s.userData.sunAt = V(60, 30, -300); s.userData.rays = .55;
  mountain(s, -110, -170, 90, 85, "#5a4755"); mountain(s, 115, -185, 100, 100, "#4f4254"); mountain(s, 0, -270, 90, 60, "#6a5463");
  for (let i = 0; i < 64; i++) { let x, z; do { x = rnd(-62, 62); z = rnd(-75, 22); } while (Math.abs(x) < 24 && z > -50); pine(s, x, z, rnd(.8, 1.7)); }
  disc(s, 0, .012, -6, 15, 13, "#8a735f", 1);
  const wheel = ferris(8.6); wheel.group.position.set(0, 0, -34); s.add(wheel.group);
  const wood = mat("#8a6248", { map: G.texture(G.maps.wood(), 1, 1) }), back = mat("#4a2f2c", { map: G.texture(G.maps.wood(), 2, 1) });
  function booth(x, z, r, c1, c2, title) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; s.add(g);
    mesh(new THREE.BoxGeometry(4.2, 1.05, 1.1), wood, 0, .52, 1.25, g); mesh(new THREE.BoxGeometry(4.4, 3.3, .15), back, 0, 1.65, -.45, g);
    [-2.1, 2.1].forEach(px => [-.4, 1.85].forEach(pz => mesh(new THREE.CylinderGeometry(.07, .07, 3.3, 8), wood, px, 1.65, pz, g)));
    for (let i = 0; i < 8; i++) { const sx = -2.0125 + i * .575, m = mat(i % 2 ? c2 : c1); mesh(new THREE.BoxGeometry(.575, .08, 2.8), m, sx, 3.4, .75, g).rotation.x = .27; mesh(new THREE.BoxGeometry(.575, .26, .05), m, sx, 3.0, 2.08, g); }
    const sg = signPlane(title, 3.2, .8, "#2a1a1d", "#ffd9e2"); sg.position.set(0, 4.05, .5); g.add(sg);
    return g;
  }
  const spots = { ring: { x: -6, z: -8, r: .5 }, duck: { x: -2.5, z: -10.6, r: .14 }, prize: { x: 6, z: -8, r: -.5 }, strike: { x: 2.9, z: -10 } };
  // ring toss
  const rb = spots.ring, ringB = booth(rb.x, rb.z, rb.r, "#b51f35", "#f6e9e2", "RING TOSS");
  mesh(new THREE.BoxGeometry(4, .5, .9), wood, 0, 1.3, .3, ringB); mesh(new THREE.BoxGeometry(4, .08, .6), wood, 0, 2.2, -.1, ringB);
  const tints = ["#7fc9b4", "#e88fa8", "#d9a066", "#8fb4e0"];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const x = -1.8 + i * .6, y = r ? 2.24 : 1.55; mesh(new THREE.CylinderGeometry(.08, .12, .5, 10), new THREE.MeshPhongMaterial({ color: tints[(i + r) % 4], specular: "#fff", shininess: 90, transparent: true, opacity: .85 }), x, y + .25, r ? -.1 : .3, ringB); mesh(new THREE.CylinderGeometry(.04, .05, .2, 8), mat("#f6e9e2"), x, y + .6, r ? -.1 : .3, ringB); }
  [-.7, 0, .7].forEach(x => { const t = mesh(new THREE.TorusGeometry(.22, .045, 8, 20), mat("#ee8fae"), x, 1.1, 1.3, ringB); t.rotation.x = Math.PI / 2; });
  // duck pond
  const db = spots.duck, duckB = booth(db.x, db.z, db.r, "#eea0b7", "#f6e9e2", "DUCK POND");
  mesh(new THREE.BoxGeometry(3.8, .3, .9), gloss("#2f6f8f", 40), 0, 1.15, 1.25, duckB); mesh(new THREE.BoxGeometry(3.5, .02, .65), gloss("#52a9c8", 120), 0, 1.31, 1.25, duckB);
  const ducks = []; for (let i = 0; i < 6; i++) { const d = new THREE.Group(); d.position.set(-1.4 + i * .56, 1.36, 1.25 + (i % 2 ? .12 : -.12)); duckB.add(d);
    mesh(new THREE.SphereGeometry(.2, 14, 10), mat("#ffd23f"), 0, 0, 0, d).scale.set(1, .75, 1.3); mesh(new THREE.SphereGeometry(.13, 12, 10), mat("#ffd23f"), 0, .2, .15, d); mesh(new THREE.ConeGeometry(.045, .12, 8), mat("#ff8a3d"), 0, .19, .3, d).rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(.025, 6, 5), basic("#120a0d"), .06, .24, .26, d); mesh(new THREE.SphereGeometry(.025, 6, 5), basic("#120a0d"), -.06, .24, .26, d);
    ducks.push({ g: d, x0: d.position.x, p: i * 1.3 }); }
  // prize stall and the grand prize
  const pb = spots.prize, prizeB = booth(pb.x, pb.z, pb.r, "#1a1216", "#eea0b7", "PRIZES");
  [1.7, 2.45].forEach((y, k) => { mesh(new THREE.BoxGeometry(4, .08, .6), wood, 0, y, 0, prizeB); for (let i = 0; i < 5; i++) bear(prizeB, -1.6 + i * .8, y + .04, 0, .42, ["#a8694a", "#e8a3b9", "#6b4430", "#d9b48f", "#8a1c30"][(i + k * 2) % 5]); });
  const grand = bear(prizeB, 3.4, 0, 1.4, 1.5, "#b8794f"); mesh(new THREE.CylinderGeometry(.9, 1, .25, 20), gloss("#b51f35", 40), 3.4, .12, 1.4, prizeB);
  const bow = G.halo(prizeB, "#ffd48a", 4, 3.4, 1.7, 1.6, 0); 
  // high striker
  const sb = spots.strike, str = new THREE.Group(); str.position.set(sb.x, 0, sb.z); s.add(str);
  mesh(new THREE.BoxGeometry(2, .5, 1.5), gloss("#b51f35", 40), 0, .25, 0, str); mesh(new THREE.BoxGeometry(.36, 5.2, .14), darkMat, 0, 3.1, 0, str);
  const scale = new THREE.CanvasTexture(G.canvas(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, "#3d7a4a"); gr.addColorStop(.55, "#e8c24a"); gr.addColorStop(1, "#b51f35"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.8)"; for (let i = 1; i < 14; i++) g.fillRect(i % 2 ? 14 : 4, h - i * h / 14, i % 2 ? 36 : 56, 4); }));
  mesh(new THREE.PlaneGeometry(.26, 4.8), new THREE.MeshBasicMaterial({ map: scale }), 0, 3.1, .08, str);
  const bellMesh = mesh(new THREE.SphereGeometry(.34, 18, 14), gloss("#d9a84a", 90), 0, 5.9, 0, str); G.halo(str, "#ffd48a", 1.8, 0, 5.9, .2, .5);
  const puck = mesh(new THREE.SphereGeometry(.2, 14, 10), gloss("#ff4a62", 90), 0, 1, .16, str);
  mesh(new THREE.CylinderGeometry(.06, .06, 1.6, 8), wood, 1.1, .85, .3, str).rotation.z = -.9; mesh(new THREE.BoxGeometry(.7, .4, .4), wood, 1.55, .35, .3, str);
  const ss = signPlane("STRIKER", 2.2, .6, "#2a1a1d", "#ffd9e2"); ss.position.set(-1.9, 2.3, .4); str.add(ss); mesh(new THREE.CylinderGeometry(.05, .05, 2.3, 6), wood, -1.9, 1.15, .35, str);
  // string lights, bunting poles, balloons, car
  [[-11, -4, 4.6], [11, -4, 4.6], [-11, -12.8, 5.3], [11, -12.8, 5.3]].forEach(p => mesh(new THREE.CylinderGeometry(.08, .12, p[2], 8), wood, p[0], p[2] / 2, p[1], s));
  G.lights(s, V(-11, 4.6, -4), V(11, 4.6, -4), 30, 1.3); G.lights(s, V(-11, 5.3, -12.8), V(11, 5.3, -12.8), 30, 1.1);
  const bunch = new THREE.Group(); bunch.position.set(5.2, 0, 2); s.add(bunch);
  mesh(new THREE.CylinderGeometry(.25, .3, .3, 12), darkMat, 0, .15, 0, bunch);
  const bals = ["#b51f35", "#eea0b7", "#f6e9e2", "#8a5236", "#ff4a62", "#1a1216", "#ffd48a"].map((c, i) => { const b = new THREE.Group(), a = i / 7 * TAU, h = 3 + (i % 3) * .5; b.position.set(Math.cos(a) * .35, h, Math.sin(a) * .35); bunch.add(b); b.userData.y = h;
    mesh(new THREE.SphereGeometry(.5, 18, 14), gloss(c, 100), 0, 0, 0, b).scale.y = 1.15; mesh(new THREE.ConeGeometry(.08, .12, 6), mat(c), 0, -.6, 0, b); link(bunch, V(0, .3, 0), V(b.position.x, h - .6, b.position.z), .006, darkMat); return b; });
  parkedCar(s, 10.5, 6.5);
  // confetti
  const N = 170, cp = new Float32Array(N * 3), cv = new Float32Array(N * 3), cc = new Float32Array(N * 3), cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.BufferAttribute(cp, 3)); cg.setAttribute("color", new THREE.BufferAttribute(cc, 3));
  const confetti = new THREE.Points(cg, new THREE.PointsMaterial({ size: 7, vertexColors: true, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false })); confetti.frustumCulled = false; confetti.visible = false; s.add(confetti);
  const hue = new THREE.Color(); for (let i = 0; i < N; i++) { hue.set(["#ff8fb4", "#ff3b57", "#ffd48a", "#fff3ee", "#d89a74"][i % 5]); cc.set([hue.r, hue.g, hue.b], i * 3); }
  // taps
  const front = (b, d, y = 1.5) => V(b.x + Math.sin(b.r) * d, y, b.z + Math.cos(b.r) * d), away = (b, d) => [b.x + Math.sin(b.r) * d, b.z + Math.cos(b.r) * d];
  const targets = [{ i: 0, at: front(rb, 1.3), m: pulseRing(s, ...away(rb, 3), "#fff0e8") }, { i: 1, at: front(db, 1.3), m: pulseRing(s, ...away(db, 3), "#fff0e8") }, { i: 2, at: V(sb.x, 2.4, sb.z + .4), m: pulseRing(s, sb.x, sb.z + 2.2, "#fff0e8") }, { prize: true, at: front(pb, 1.3), m: pulseRing(s, ...away(pb, 3), "#ffd48a") }];
  const api = { s, startZ: 7.4, targets, won: [false, false, false], claimed: false, bounce: 0, confettiAge: -1,
    tickets() { return this.won.filter(Boolean).length; }, win(i) { this.won[i] = true; },
    claim() { this.claimed = true; this.confettiAge = 0; confetti.visible = true; const o = front(pb, 2.2, 2.4); for (let i = 0; i < N; i++) { cp.set([o.x, o.y, o.z], i * 3); const a = Math.random() * TAU, sp = 2 + Math.random() * 5; cv.set([Math.cos(a) * sp, 4 + Math.random() * 6, Math.sin(a) * sp], i * 3); } },
    reset() { this.won = [false, false, false]; this.claimed = false; this.confettiAge = -1; confetti.visible = false; bow.material.opacity = 0; grand.position.y = 0; },
    update(dt, t) {
      wheel.spin(dt);
      ducks.forEach(d => { d.g.position.x = d.x0 + Math.sin(t * .5 + d.p) * .4; d.g.position.y = 1.36 + Math.sin(t * 2.2 + d.p) * .03; d.g.rotation.y = Math.cos(t * .5 + d.p) > 0 ? Math.PI / 2 : -Math.PI / 2; });
      bals.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * 1.1 + i) * .12; }); bunch.rotation.z = calm ? 0 : Math.sin(t * .6) * .03;
      targets.forEach((tg, i) => { const show = tg.prize ? this.tickets() === 3 && !this.claimed : !this.won[tg.i], k = Math.sin(t * 2.6 + i); tg.m.r.visible = show; tg.m.h.visible = show; tg.m.r.scale.setScalar(1 + k * .07); tg.m.h.material.opacity = .3 + k * .12; });
      const hit = this.won[2]; puck.position.y += ((hit ? 5.5 : 1 + Math.sin(t * 1.4) * .08) - puck.position.y) * Math.min(1, dt * (hit ? 3 : 1.5));
      bellMesh.rotation.z = hit && !calm ? Math.sin(t * 14) * .25 * Math.max(0, 1 - (puck.position.y > 5 ? 0 : 1)) : 0;
      if (this.claimed) { grand.position.y = Math.abs(Math.sin(t * 3.2)) * .35; bow.material.opacity = .45 + Math.sin(t * 4) * .15; }
      if (this.confettiAge >= 0) { this.confettiAge += dt; confetti.material.size = 7 * Math.min(devicePixelRatio, 2); confetti.material.opacity = Math.max(0, 1 - this.confettiAge / 4.2);
        for (let i = 0; i < N; i++) { const j = i * 3; cv[j + 1] -= dt * 7; cv[j] *= 1 - dt * .5; cv[j + 2] *= 1 - dt * .5; cp[j] += cv[j] * dt; cp[j + 1] = Math.max(.05, cp[j + 1] + cv[j + 1] * dt); cp[j + 2] += cv[j + 2] * dt; }
        cg.attributes.position.needsUpdate = true; if (this.confettiAge > 4.2) { confetti.visible = false; this.confettiAge = -1; } }
    } };
  return api;
}

/* ---------- the balloon ride ---------- */
function buildBalloon() {
  const s = baseScene([[0, "#6f90cc"], [.28, "#a9b9e2"], [.44, "#f5cbb8"], [.52, "#ffe3b9"], [.57, "#d9a88f"], [1, "#6b5b66"]], "#efcdb8", 150, 760, ["#fff0e6", "#6a5a50", 1], ["#ffe0b8", .85], ["#fff3ea", .85]);
  ground(s, "#5f9150");
  const FF = V(-80, 0, 30), LK = V(60, 0, -70), MT = V(-70, 0, -95), SE = V(30, 0, 92), FG = V(85, 0, 40);
  const keep = [[FF.x, FF.z, 40], [LK.x, LK.z, 36], [MT.x, MT.z, 46], [SE.x, SE.z, 36], [FG.x, FG.z, 36]], clear = (x, z, pad) => keep.every(k => Math.hypot(x - k[0], z - k[1]) > k[2] + pad);
  // patchwork farmland seen from above
  const stripe = new THREE.CanvasTexture(G.canvas(64, 64, g => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 64); g.fillStyle = "rgba(0,0,0,.13)"; for (let i = 0; i < 64; i += 8) g.fillRect(0, i, 64, 3); })); stripe.wrapS = stripe.wrapT = THREE.RepeatWrapping;
  const FIELD = ["#6f9b52", "#c9b45b", "#86a855", "#a88a5a", "#d6c274", "#5c8a48", "#9aa653"];
  for (let i = 0; i < 90; i++) { let x, z, w, d; do { x = rnd(-230, 230); z = rnd(-230, 85); w = rnd(12, 34); d = rnd(12, 34); } while (!clear(x, z, Math.max(w, d) / 2));
    const g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 9, uv.getY(k) * d / 9);
    const f = mesh(g, layer(FIELD[i % 7], 1, { map: stripe }), x, .01, z, s); f.rotation.x = -Math.PI / 2; f.rotation.z = rnd(-.6, .6); flat(f); }
  // the route as a ribbon of road: flowers → lake → lookout → sea → fair
  const nodes = [FF, LK, MT, SE, FG];
  for (let i = 0; i < 4; i++) { const a = nodes[i], b = nodes[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z), r = mesh(new THREE.PlaneGeometry(3, len), layer("#7a6a68", 2), (a.x + b.x) / 2, .012, (a.z + b.z) / 2, s); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.atan2(b.x - a.x, b.z - a.z) * -1 + Math.PI; flat(r); }
  // villages and forests
  const spots = []; [[-30, -20], [20, 12], [118, -32], [-125, -45], [-40, 95]].forEach(c => { for (let i = 0; i < 7; i++) { const x = c[0] + rnd(-14, 14), z = c[1] + rnd(-12, 12); if (clear(x, z, 4)) spots.push([x, z, rnd(0, 3)]); } });
  const houses = scatter(s, new THREE.BoxGeometry(2.6, 1.9, 3.2), mat("#ffffff"), spots.length, (d, i) => { d.position.set(spots[i][0], .95, spots[i][1]); d.rotation.set(0, spots[i][2], 0); d.scale.setScalar(1); });
  const roofs = scatter(s, new THREE.ConeGeometry(2.5, 1.4, 4), mat("#ffffff"), spots.length, (d, i) => { d.position.set(spots[i][0], 2.6, spots[i][1]); d.rotation.set(0, spots[i][2] + Math.PI / 4, 0); d.scale.set(1, 1, 1.12); });
  const tint = new THREE.Color(); spots.forEach((_, i) => { houses.setColorAt(i, tint.set(["#f6e9e2", "#eea0b7", "#e8c9a8"][i % 3])); roofs.setColorAt(i, tint.set(["#b51f35", "#6b4430", "#7d1a2b"][i % 3])); }); houses.instanceColor.needsUpdate = roofs.instanceColor.needsUpdate = true;
  scatter(s, pineGeo, pineMat, 260, d => { let x, z; do { x = rnd(-240, 240); z = rnd(-240, 85); } while (!clear(x, z, -4)); d.position.set(x, 0, z); d.rotation.set(0, rnd(0, 6), 0); d.scale.setScalar(rnd(2, 4.2)); }).frustumCulled = false;
  [[-300, -380, 150, 130], [-20, -470, 160, 120], [320, -400, 150, 125], [-430, -90, 140, 115], [440, -60, 140, 110]].forEach(m => mountain(s, m[0], m[1], m[2], m[3], "#6a5a72", .68, true));
  // sun and clouds
  const sun = mesh(new THREE.SphereGeometry(16, 28, 18), new THREE.MeshBasicMaterial({ color: "#fff0cc", fog: false }), 170, 95, -430, s); s.userData.sunAt = sun.position; s.userData.rays = .9; G.halo(s, "#ffb36b", 300, 170, 95, -420, .55).material.fog = false;
  const puff = G.glow("rgba(255,255,255,.95)", "rgba(255,255,255,.5)"), clouds = [];
  for (let i = 0; i < 34; i++) { const c = new THREE.Group(); c.position.set(rnd(-280, 280), rnd(7, 70), rnd(-280, 280)); s.add(c); for (let k = 0; k < 5; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: "#fff1e8", transparent: true, opacity: rnd(.4, .7), depthWrite: false })); sp.position.set(rnd(-14, 14), rnd(-2, 3), rnd(-8, 8)); sp.scale.set(rnd(26, 50), rnd(12, 22), 1); c.add(sp); } clouds.push(c); }

  // ---- landmark 1: flower field ----
  disc(s, FF.x, .015, FF.z, 24, 18, "#85b055", 3); blooms(s, 60, 3.4, d => d.position.set(FF.x + rnd(-21, 21), 0, FF.z + rnd(-15, 15)));
  // ---- landmark 2: the quiet lake (with a tiny hooded visitor) ----
  disc(s, LK.x, .02, LK.z, 25, 16.5, "#cdbf90", 3); disc(s, LK.x, .03, LK.z, 22, 14, "#2f7d98", 4, { });
  const lake = mesh(new THREE.CircleGeometry(1, 56), new THREE.MeshPhongMaterial({ color: "#2f7d98", specular: "#ffffff", shininess: 90, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), LK.x, .04, LK.z, s); lake.rotation.x = -Math.PI / 2; lake.scale.set(22, 14, 1); flat(lake);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; pine(s, LK.x + Math.cos(a) * 28 * rnd(.95, 1.25), LK.z + Math.sin(a) * 19 * rnd(.95, 1.3), rnd(1.4, 2.4)); }
  mesh(new THREE.BoxGeometry(5, 3, 4), mat("#7a4c36"), LK.x - 30, 1.5, LK.z + 4, s); mesh(new THREE.ConeGeometry(4.2, 2.4, 4), mat("#241619"), LK.x - 30, 4.2, LK.z + 4, s).rotation.y = Math.PI / 4; G.halo(s, "#ffbd66", 4, LK.x - 27.4, 1.6, LK.z + 4, .6);
  const who = new THREE.Group(); who.position.set(LK.x + 6, 0, LK.z + 16.8); s.add(who); mesh(new THREE.CylinderGeometry(.45, .6, 1.5, 10), mat("#0e0c11"), 0, .75, 0, who); mesh(new THREE.SphereGeometry(.42, 12, 10), mat("#0e0c11"), 0, 1.75, 0, who); mesh(new THREE.CylinderGeometry(.3, .3, 3, 8), mat("#4e3124"), 0, .3, .9, who).rotation.z = Math.PI / 2; G.halo(who, "#ff9a5c", 2.4, 2, .5, .6, .6);
  // ---- landmark 3: moonlit lookout peak with a lit deck ----
  mountain(s, MT.x, MT.z, 34, 72, "#55435a", .66, true);
  const dir = V(-MT.x, 0, -MT.z).normalize(), deck = new THREE.Group(); deck.position.set(MT.x + dir.x * 19.5, 30, MT.z + dir.z * 19.5); deck.rotation.y = Math.atan2(dir.x, dir.z); s.add(deck);
  mesh(new THREE.BoxGeometry(7, .6, 8), mat("#6b4430", { map: G.texture(G.maps.wood(), 2, 2) }), 0, 0, 1, deck); [-3, -1, 1, 3].forEach(x => mesh(new THREE.BoxGeometry(.2, 1.3, .2), mat("#3b261d"), x, .95, 4.8, deck)); mesh(new THREE.BoxGeometry(7, .16, .16), mat("#93644a"), 0, 1.5, 4.8, deck);
  mesh(new THREE.BoxGeometry(1.4, .9, 1.4), mat("#ffc477", { emissive: "#ffb066" }), 2.2, .7, 2.2, deck); G.halo(deck, "#ff9c55", 7, 2.2, 1, 2.2, .7); G.halo(deck, "#ff9c55", 3, -1, 1, 2, .5);
  for (let i = 0; i < 9; i++) pine(s, MT.x + rnd(-30, 30), MT.z + rnd(-10, 36), rnd(1.4, 2.4));
  // ---- landmark 4: the seaside ----
  const sea = mesh(new THREE.PlaneGeometry(1500, 520), new THREE.MeshPhongMaterial({ color: "#4a95b5", specular: "#fff1d0", shininess: 90, map: G.texture(G.maps.puddles(), 60, 20), transparent: true, opacity: .94 }), 0, -.3, 360, s); sea.rotation.x = -Math.PI / 2; flat(sea);
  const sandBand = mesh(new THREE.PlaneGeometry(1500, 16), layer("#e0c08f", 2), 0, .02, 93, s); sandBand.rotation.x = -Math.PI / 2; flat(sandBand);
  const foam = mesh(new THREE.PlaneGeometry(1500, 1.6), new THREE.MeshBasicMaterial({ color: "#fff6ee", transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 0, .03, 101.5, s); foam.rotation.x = -Math.PI / 2;
  const tower = new THREE.Group(); tower.position.set(SE.x, 0, SE.z - 6); tower.scale.setScalar(2.3); s.add(tower);
  mesh(new THREE.CylinderGeometry(1.3, 2, 13, 20), mat("#f4e2d8"), 0, 6.5, 0, tower); mesh(new THREE.CylinderGeometry(1.55, 1.65, 2.2, 20), mat("#b51f35"), 0, 8, 0, tower); mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.7, 16), basic("#ffe3a0"), 0, 13.8, 0, tower); mesh(new THREE.ConeGeometry(1.7, 1.8, 20), mat("#7d1a2b"), 0, 15.6, 0, tower);
  const beam = G.halo(tower, "#ffe3a0", 12, 0, 13.8, 1.5, .5);
  const boats = [0, 1, 2].map(i => { const b = new THREE.Group(); b.position.set(-60 + i * 70, 0, 135 + i * 22); s.add(b); b.userData.x = b.position.x; mesh(new THREE.BoxGeometry(5, 1.2, 1.8), mat("#f6e9e2"), 0, .5, 0, b); const sail = mesh(new THREE.ConeGeometry(1.8, 6, 3), mat(i % 2 ? "#eea0b7" : "#b51f35"), 0, 4, 0, b); sail.scale.z = .15; return b; });
  // ---- landmark 5: the fairground, with its own wheel and carousel ----
  disc(s, FG.x, .02, FG.z, 22, 22, "#cdb098", 3); const fer = ferris(7.5); fer.group.position.set(FG.x, 0, FG.z - 4); s.add(fer.group);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = FG.x + Math.cos(a) * 17, z = FG.z + Math.sin(a) * 15 + 3; mesh(new THREE.ConeGeometry(2.6, 2.8, 10), mat(PAL[i % 4]), x, 2.9, z, s); mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.5, 10), mat("#f6e9e2"), x, .75, z, s); }
  const merry = new THREE.Group(); merry.position.set(FG.x + 9, 0, FG.z + 7); s.add(merry); mesh(new THREE.CylinderGeometry(4, 4.2, .5, 24), gloss("#8a5236", 40), 0, .25, 0, merry); mesh(new THREE.ConeGeometry(4.8, 2.2, 24), gloss("#b51f35", 40), 0, 5.4, 0, merry); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mesh(new THREE.CylinderGeometry(.08, .08, 4, 6), gloss("#f6e9e2", 60), Math.cos(a) * 3.2, 2.3, Math.sin(a) * 3.2, merry); mesh(new THREE.SphereGeometry(.5, 10, 8), mat(PAL[i % 4]), Math.cos(a) * 3.2, 1.2, Math.sin(a) * 3.2, merry).scale.set(1, .7, 1.5); }
  G.halo(s, "#ffd48a", 28, FG.x, 12, FG.z, .35);


  // ---- atmosphere: autumn trees, smoke, a river, cloud banks, birds, drifting pollen, balloon shadow ----
  const leaf = new THREE.IcosahedronGeometry(1, 1), nt = 240, tcol = new THREE.Color();
  const tp = []; for (let i = 0; i < nt; i++) { let x, z; do { x = rnd(-250, 250); z = rnd(-250, 86); } while (!clear(x, z, -2)); tp.push([x, z, rnd(1.5, 3), rnd(0, 6)]); }
  const treesI = scatter(s, leaf, new THREE.MeshLambertMaterial({ color: "#ffffff", flatShading: true }), nt, (d, i) => { const q = tp[i]; d.position.set(q[0], q[2] * 1.35 + .9, q[1]); d.rotation.set(q[3], q[3] * 2, 0); d.scale.set(q[2], q[2] * 1.05, q[2]); });
  scatter(s, new THREE.CylinderGeometry(.16, .24, 1, 6), mat("#4a3226"), nt, (d, i) => { const q = tp[i]; d.position.set(q[0], (q[2] * .5 + .45), q[1]); d.rotation.set(0, 0, 0); d.scale.set(q[2] * .5, q[2] + .9, q[2] * .5); }).frustumCulled = false;
  for (let i = 0; i < nt; i++) treesI.setColorAt(i, tcol.set(["#c0562f", "#d98a3b", "#7da24a", "#e08aa0", "#a8412f", "#6f9b45"][i % 6]).offsetHSL(rnd(-.02, .02), 0, rnd(-.05, .05))); treesI.instanceColor.needsUpdate = true; treesI.frustumCulled = false;
  const river = new THREE.CatmullRomCurve3([V(-160, 0, -230), V(-95, 0, -120), V(-20, 0, -60), V(20, 0, 10), V(-30, 0, 70), V(-5, 0, 100)]), rg = new THREE.BufferGeometry(), rp = [], ru = [];
  for (let i = 0; i <= 60; i++) { const q = river.getPoint(i / 60), tg = river.getTangent(i / 60), w = 3.4 + Math.sin(i * .3) * .8; rp.push(q.x - tg.z * w, .05, q.z + tg.x * w, q.x + tg.z * w, .05, q.z - tg.x * w); ru.push(0, i / 4, 1, i / 4); }
  const ri = []; for (let i = 0; i < 60; i++) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute("uv", new THREE.Float32BufferAttribute(ru, 2)); rg.setIndex(ri); rg.computeVertexNormals();
  const riv = new THREE.Mesh(rg, new THREE.MeshPhongMaterial({ color: "#3d7f99", specular: "#fff1d0", shininess: 100, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, side: THREE.DoubleSide })); s.add(riv); flat(riv);
  const smoke = [], smokeTex = G.glow("rgba(255,255,255,.9)", "rgba(230,225,225,.4)");
  for (let i = 0; i < Math.min(8, spots.length); i++) for (let k = 0; k < 4; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: "#e8e0e0", transparent: true, depthWrite: false })); s.add(sp); smoke.push({ sp, x: spots[i][0], z: spots[i][1], p: k / 4 }); }
  const bank = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: "#ffe6da", transparent: true, opacity: .6, depthWrite: false, fog: false })); sp.position.set(Math.cos(a) * 520, rnd(14, 40), Math.sin(a) * 520); sp.scale.set(rnd(160, 260), rnd(40, 70), 1); s.add(sp); }
  const birds = [], wingG = new THREE.BufferGeometry(); wingG.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1.1, 0, -.15, .2, 0, .4], 3)); const birdM = new THREE.MeshBasicMaterial({ color: "#2a1d22", side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 18; i++) { const b = new THREE.Group(), l = new THREE.Mesh(wingG, birdM), r = new THREE.Mesh(wingG, birdM); r.scale.x = -1; b.add(l, r); b.scale.setScalar(.9); s.add(b); birds.push({ b, l, r, a: rnd(0, TAU), rad: 50 + (i % 6) * 14, h: 38 + (i % 5) * 7, sp: .06 + (i % 3) * .015, p: i }); }
  const M = 140, mp = new Float32Array(M * 3), mg = new THREE.BufferGeometry(); for (let i = 0; i < M; i++) mp.set([rnd(-14, 14), rnd(-8, 10), rnd(-14, 14)], i * 3); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ size: 3.2, map: G.glow("rgba(255,240,220,1)", "rgba(255,220,190,.4)"), color: "#fff0d8", sizeAttenuation: false, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); motes.frustumCulled = false; s.add(motes);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: "#12080c", transparent: true, opacity: .25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })); shadow.rotation.x = -Math.PI / 2; s.add(shadow); flat(shadow);

  // ---- the basket, envelope and burner that travel with the camera ----
  const rig = new THREE.Group(); s.add(rig);
  const wicker = mat("#b07a4c", { map: G.texture(G.maps.wood(), 3, 1) }), leather = mat("#5b3a2e", { map: G.texture(G.maps.leather(), 2, 1) }), rope = mat("#d9c3a8");
  mesh(new THREE.BoxGeometry(1.95, .12, 1.95), wicker, 0, 0, 0, rig);
  [[0, .96, 2, .1], [0, -.96, 2, .1]].forEach(w => mesh(new THREE.BoxGeometry(w[2], 1.15, w[3]), wicker, w[0], .58, w[1], rig)); [[.96, 0], [-.96, 0]].forEach(w => mesh(new THREE.BoxGeometry(.1, 1.15, 2), wicker, w[0], .58, w[1], rig));
  [[0, .96, 2.1, .14], [0, -.96, 2.1, .14]].forEach(w => mesh(new THREE.BoxGeometry(w[2], .1, w[3]), leather, w[0], 1.2, w[1], rig)); [[.96, 0], [-.96, 0]].forEach(w => mesh(new THREE.BoxGeometry(.14, .1, 2.1), leather, w[0], 1.2, w[1], rig));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => link(rig, V(c[0] * .96, 1.2, c[1] * .96), V(c[0] * 1.2, 4.2, c[1] * 1.2), .007, darkMat));
  mesh(new THREE.TorusGeometry(.5, .05, 8, 28), darkMat, 0, 3.2, 0, rig).rotation.x = Math.PI / 2; [-1, 1].forEach(x => link(rig, V(x * .5, 3.2, 0), V(x * .9, 1.2, 0), .015, darkMat));
  const flame = mesh(new THREE.ConeGeometry(.2, 1.1, 12), new THREE.MeshBasicMaterial({ color: "#ffb347", transparent: true, opacity: .9 }), 0, 3.85, 0, rig), flameGlow = G.halo(rig, "#ff8a3a", 2.6, 0, 3.7, 0, 0), burnLight = new THREE.PointLight("#ff9a4a", 0, 14, 2); burnLight.position.set(0, 3.2, 0); rig.add(burnLight);
  const prof = [[1.7, 4.1], [2.4, 5], [3.4, 6.4], [4.1, 8], [4.35, 9.6], [3.9, 11.3], [2.8, 12.6], [1.4, 13.4], [0, 13.7]].map(p => new THREE.Vector2(p[0], p[1]));
  const lg = new THREE.LatheGeometry(prof, 24).toNonIndexed(), lp = lg.attributes.position, lc = [], col = new THREE.Color();
  for (let i = 0; i < lp.count; i += 3) { const a = Math.atan2((lp.getZ(i) + lp.getZ(i + 1) + lp.getZ(i + 2)) / 3, (lp.getX(i) + lp.getX(i + 1) + lp.getX(i + 2)) / 3); col.set(PAL[Math.floor((a + Math.PI) / TAU * 12) % 4]); for (let k = 0; k < 3; k++) lc.push(col.r, col.g, col.b); }
  lg.setAttribute("color", new THREE.Float32BufferAttribute(lc, 3)); lg.computeVertexNormals();
  mesh(lg, new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: "#3a0f16", specular: "#664450", shininess: 25 }), 0, 0, 0, rig);
  rig.traverse(o => { o.userData.noShadow = true; });

  // ---- tappable pins over the five places ----
  const pinTex = new THREE.CanvasTexture(G.canvas(128, 128, g => { g.strokeStyle = "#ffd3e0"; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.stroke(); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 40); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.5, "rgba(255,150,180,.55)"); gr.addColorStop(1, "rgba(255,150,180,0)"); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 40, 0, 7); g.fill(); }));
  const pins = [V(FF.x, 4, FF.z), V(LK.x, 4, LK.z), V(deck.position.x, deck.position.y + 5, deck.position.z), V(SE.x, 36, SE.z - 6), V(FG.x, 21, FG.z - 4)].map(at => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinTex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, fog: false })); sp.position.copy(at); sp.scale.set(.1, .1, 1); sp.renderOrder = 40; s.add(sp); return { at, sp, read: false }; });

  // other balloons drifting around in the distance
  const far = [];
  { const prof = [[.9, 0], [1.8, 1.2], [2.5, 3], [2.7, 4.6], [2.2, 6.2], [1.2, 7.4], [0, 7.9]].map(p => new THREE.Vector2(p[0], p[1])), cols = [["#b51f35", "#f6e9e2"], ["#eea0b7", "#8a5236"], ["#1a1216", "#eea0b7"], ["#8a5236", "#f6e9e2"], ["#b51f35", "#1a1216"]];
    for (let i = 0; i < 7; i++) { const g = new THREE.Group(), lg = new THREE.LatheGeometry(prof, 16).toNonIndexed(), lp = lg.attributes.position, lc = [], cc = new THREE.Color(), pc = cols[i % 5];
      for (let k = 0; k < lp.count; k += 3) { const a = Math.atan2(lp.getZ(k), lp.getX(k)); cc.set(pc[Math.floor((a + Math.PI) / TAU * 8) % 2]); for (let q = 0; q < 3; q++) lc.push(cc.r, cc.g, cc.b); }
      lg.setAttribute("color", new THREE.Float32BufferAttribute(lc, 3)); lg.computeVertexNormals();
      mesh(lg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, g); mesh(new THREE.BoxGeometry(.9, .6, .9), mat("#8a6248"), 0, -.6, 0, g); mesh(new THREE.CylinderGeometry(.05, .05, .9, 5), basic("#2b1d20"), .5, -.1, .5, g);
      g.scale.setScalar(2.4); const a0 = i / 7 * TAU + .5, rad = 120 + (i % 4) * 45; g.position.set(Math.cos(a0) * rad, 28 + (i % 5) * 17, -40 + Math.sin(a0) * rad * .8); s.add(g); far.push({ g, a: a0, rad, h: g.position.y, sp: .006 + (i % 3) * .003 }); } }
  let alt = 38, vy = 0, tt = 0, burning = false;
  const api = { s, startZ: 0, pins, roll: 0, alt01: .3, vy: 0,
    read(i) { pins[i].read = true; }, count: () => pins.filter(p => p.read).length,
    reset() { alt = 38; vy = 0; tt = 0; pins.forEach(p => { p.read = false; }); },
    fly(dt, t, cam, burn) { burning = burn; tt += dt; vy += ((burn ? 7 : -2.4) - vy) * Math.min(1, dt * 1.6); alt = Math.max(15, Math.min(90, alt + vy * dt));
      const bob = calm ? 0 : Math.sin(tt * .9) * .22 + Math.sin(tt * 2.3) * .05, sh = burn && !calm ? .05 : 0; cam.position.set(Math.sin(tt * .04) * 18 + Math.sin(t * 37) * sh, alt + 1.65 + bob, 10 - Math.cos(tt * .04) * 18 + Math.cos(t * 41) * sh); this.roll = calm ? 0 : Math.sin(t * .7) * .012 + Math.sin(tt * .5) * .01; this.alt01 = (alt - 15) / 75; this.vy = vy; },
    update(dt, t) {
      rig.position.set(camera.position.x, camera.position.y - 2.35, camera.position.z);
      const k = burning ? 1 + Math.sin(t * 30) * .18 : .001; flame.scale.set(burning ? 1 : .001, k, burning ? 1 : .001); flame.position.y = 3.3 + .55 * k; flameGlow.material.opacity += ((burning ? .8 : 0) - flameGlow.material.opacity) * Math.min(1, dt * 10);
      burnLight.intensity += ((burning ? 2.2 + Math.sin(t * 31) * .5 : 0) - burnLight.intensity) * Math.min(1, dt * 8);
      shadow.position.set(camera.position.x + 6, .07, camera.position.z + 4); { const r = 3.5 + (camera.position.y - 16) * .09; shadow.scale.set(r, r * .9, 1); shadow.material.opacity = Math.max(.06, .3 - (camera.position.y - 16) * .003); }
      river.getPoint(0); riv.material.shininess = 100 + Math.sin(t) * 8;
      smoke.forEach(m => { m.p = (m.p + dt * .06) % 1; m.sp.position.set(m.x + 1 + m.p * 6, 3.4 + m.p * 11, m.z + m.p * 2); m.sp.scale.setScalar(1.2 + m.p * 6); m.sp.material.opacity = (1 - m.p) * .35; });
      birds.forEach(o => { o.a += dt * o.sp; o.b.position.set(Math.cos(o.a) * o.rad, o.h + Math.sin(o.a * 3) * 2, Math.sin(o.a) * o.rad - 40); o.b.rotation.y = -o.a; const f = calm ? .3 : Math.sin(t * 7 + o.p) * .6; o.l.rotation.z = f; o.r.rotation.z = -f; });
      { const p = mg.attributes.position, c = camera.position; for (let i = 0; i < M; i++) { let x = p.getX(i) + dt * .9, y = p.getY(i) + Math.sin(t * .5 + i) * dt * .3 + dt * .2, z = p.getZ(i) + dt * .35; if (x > 14) x -= 28; if (y > 10) y -= 18; if (z > 14) z -= 28; p.setXYZ(i, x, y, z); } p.needsUpdate = true; motes.position.copy(c); }
      clouds.forEach((c, i) => { c.position.x += dt * (.7 + (i % 3) * .35); if (c.position.x > 300) c.position.x = -300; });
      boats.forEach((b, i) => { b.position.x = b.userData.x + Math.sin(t * .15 + i) * 6; b.position.y = Math.sin(t * 1.1 + i) * .2; b.rotation.z = Math.sin(t * 1.3 + i) * .04; });
      far.forEach(o => { o.a += dt * o.sp; o.g.position.set(Math.cos(o.a) * o.rad, o.h + Math.sin(t * .4 + o.a * 9) * 1.5, -40 + Math.sin(o.a) * o.rad * .8); });
      fer.spin(dt); merry.rotation.y += dt * .5; beam.material.opacity = .25 + Math.max(0, Math.sin(t * 1.6)) * .45; foam.material.opacity = .55 + Math.sin(t * 1.2) * .25;
      pins.forEach((p, i) => { const k2 = 1 + Math.sin(t * 3 + i * 1.3) * .12; p.sp.scale.set(.1 * k2, .1 * k2, 1); p.sp.material.opacity = p.read ? .32 : 1; });
    } };
  return api;
}
return { fair: buildFair(), balloon: buildBalloon() };
};
