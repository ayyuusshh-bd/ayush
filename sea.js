/* Seaside sunrise: beach, rolling waves, a rising sun, message bottles and one bottle for a wish. */
window.Seaside = (THREE, G, H) => {
"use strict";
const { baseScene, mesh, mat, rnd, scatter, parkedCar, camera, calm } = H;
const s = baseScene([[0, "#3b4a78"], [.26, "#8c79a6"], [.4, "#f0a0a2"], [.5, "#ffd3a0"], [.56, "#c98b86"], [1, "#4a3a44"]], "#d9a59c", 70, 520, ["#ffe6dc", "#6a4a3c", .88], ["#ffc890", .75], ["#ffc2ac", .6]);
const sandMap = G.texture(G.maps.sponge(), 90, 90);
const sand = mesh(new THREE.PlaneGeometry(900, 460), mat("#d2a680", { map: sandMap }), 0, -.02, 222, s); sand.rotation.x = -Math.PI / 2; sand.userData.flat = true;
const wet = mesh(new THREE.PlaneGeometry(900, 3.4), mat("#8f6a5c", { map: G.texture(G.maps.sponge(), 130, 1), transparent: true, opacity: .85 }), 0, -.006, -6.2, s); wet.rotation.x = -Math.PI / 2; wet.userData.flat = true;

// the sea
const water = new THREE.ShaderMaterial({ transparent: true,
  uniforms: { time: { value: 0 }, sun: { value: new THREE.Vector3(0, .05, -1) } },
  vertexShader: "varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `uniform float time; uniform vec3 sun; varying vec3 wp;
    float h(vec2 p){ return sin(p.y * .9 + time * 1.4 + sin(p.x * .23)) * .5 + sin(p.y * 2.3 + p.x * .7 + time * 1.9) * .24 + sin(p.x * 1.9 - p.y * 1.3 + time * 2.4) * .14 + sin(p.x * 5.1 + p.y * 4.3 - time * 3.) * .07; }
    void main(){ vec2 p = wp.xz; float d = length(wp - cameraPosition);
      float shore = -6.4 + sin(time * .75 + p.x * .17) * .75 + sin(time * 1.3 + p.x * .61) * .22 + sin(p.x * 2.7 + time) * .08;
      if (p.y > shore) discard;
      float e = .25, k = .2 / (1. + d * .022); vec3 n = normalize(vec3((h(p) - h(p + vec2(e, 0.))) * k / e, 1., (h(p) - h(p + vec2(0., e))) * k / e));
      vec3 v = normalize(cameraPosition - wp), r = reflect(-v, n); float f = pow(1. - max(dot(n, v), 0.), 4.);
      vec3 sky = mix(vec3(1., .72, .58), vec3(.42, .4, .62), smoothstep(0., .35, r.y));
      vec3 col = mix(vec3(.055, .2, .27), sky, clamp(.12 + f * .92, 0., 1.));
      float g = max(dot(r, normalize(sun)), 0.); col += vec3(1., .78, .45) * (pow(g, 260.) * 2.2 + pow(g, 24.) * .2);
      float edge = smoothstep(shore - 1.1, shore, p.y) * (.65 + .35 * sin(p.x * 7. + h(p * 3.) * 4.));
      float roll = fract((p.y + sin(p.x * .21) * 1.2) / 7. - time * .14);
      float band = smoothstep(.9, .985, roll) * (1. - smoothstep(.985, 1., roll)) * smoothstep(-30., -9., p.y) * (.6 + .4 * sin(p.x * 3.3 + p.y * 2.));
      col = mix(col, vec3(1., .94, .9), clamp(edge + band * .8, 0., 1.));
      col = mix(col, vec3(.9, .66, .62), smoothstep(80., 430., d));
      gl_FragColor = vec4(col, smoothstep(0., .5, shore - p.y) * .35 + .65); }` });
const sea = mesh(new THREE.PlaneGeometry(900, 460), water, 0, .015, -234, s); sea.rotation.x = -Math.PI / 2;

// sunrise
const sun = new THREE.Group(); s.add(sun); s.userData.sunAt = sun.position; s.userData.rays = .85;
const disc = mesh(new THREE.SphereGeometry(11, 40, 24), new THREE.MeshBasicMaterial({ color: "#ffe9bd", fog: false }), 0, 0, 0, sun);
[[70, "#ffb36b", .75], [170, "#ff8f8a", .34]].forEach(([size, c, o]) => G.halo(sun, c, size, 0, 0, 2, o).material.fog = false);

// headlands, lighthouse, rocks, shells, dune grass and driftwood
const land = mat("#5b4656", { flatShading: true, map: G.texture(G.maps.rock(), 4, 2) });
const hill = (x, z, rx, ry, rz) => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 7 + p.getZ(i) * 5) * .1 + Math.sin(p.getY(i) * 11 + p.getX(i) * 3) * .07; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); const o = mesh(g, land, x, -1, z, s); o.scale.set(rx, ry, rz); o.userData.noShadow = true; };
hill(-120, -190, 62, 24, 40); hill(-78, -170, 34, 11, 22); hill(130, -230, 80, 30, 45); hill(-34, -150, 11, 4, 8);
const tower = new THREE.Group(); tower.position.set(-78, 9, -170); s.add(tower);
mesh(new THREE.CylinderGeometry(1.3, 2, 13, 20), mat("#f4e2d8"), 0, 6.5, 0, tower); mesh(new THREE.CylinderGeometry(1.55, 1.65, 2.2, 20), mat("#b51f35"), 0, 8, 0, tower);
mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.7, 16), new THREE.MeshBasicMaterial({ color: "#ffe3a0" }), 0, 13.8, 0, tower); mesh(new THREE.ConeGeometry(1.7, 1.8, 20), mat("#7d1a2b"), 0, 15.6, 0, tower);
const beam = G.halo(tower, "#ffe3a0", 12, 0, 13.8, 1.5, .5);
const rock = mat("#7a6670", { flatShading: true, map: G.texture(G.maps.rock()) });
[[-6.5, -4.6, 1.2], [-7.7, -3.7, .7], [7.4, -5.8, 1.5], [8.8, -4.4, .8], [-12, -7, 2], [13, -8, 1.8]].forEach(([x, z, r]) => { const o = mesh(new THREE.DodecahedronGeometry(r, 1), rock, x, r * .25, z, s); o.scale.y = .65; o.rotation.y = rnd(0, 6); });
const shell = new THREE.SphereGeometry(.07, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
["#f6d9cc", "#eea0b7", "#c98f6c"].forEach(c => scatter(s, shell, mat(c), 70, d => { d.position.set(rnd(-14, 14), -.015, rnd(-5, 12)); d.rotation.set(rnd(-.2, .2), rnd(0, 6), rnd(-.2, .2)); d.scale.set(rnd(.4, 1), rnd(.3, .7), rnd(.6, 1.2)); }));
const dune = G.sway(mat("#b09a62", { vertexColors: true, side: THREE.DoubleSide }));
const tufts = scatter(s, G.tuftGeometry(), dune, 420, (d, i) => { const side = i % 2 ? 1 : -1; d.position.set(side * rnd(6, 26), 0, rnd(-3.5, 18)); d.rotation.set(0, rnd(0, 6), 0); d.scale.setScalar(rnd(.8, 1.9)); }); tufts.userData.flat = true; tufts.frustumCulled = false;
const drift = mat("#8d6a55", { map: G.texture(G.maps.wood()) });
const log = mesh(new THREE.CylinderGeometry(.2, .28, 3.2, 10), drift, -4.6, .2, .6, s); log.rotation.set(0, .5, Math.PI / 2);
mesh(new THREE.CylinderGeometry(.07, .11, 1, 8), drift, -4, .5, .3, s).rotation.z = -.8;
parkedCar(s, 6.8, 6.5);

// gulls
const gulls = [];
const wingGeo = new THREE.BufferGeometry(); wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -.12, 1, 0, .1, 0, 0, .16], 3));
for (let i = 0; i < 6; i++) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: "#3f2f45", side: THREE.DoubleSide }); const a = mesh(wingGeo, m, 0, 0, 0, g), b = mesh(wingGeo, m, 0, 0, 0, g); b.scale.x = -1; g.scale.setScalar(rnd(.55, .9)); s.add(g); gulls.push({ g, a, b, p: rnd(0, 6), r: rnd(7, 18), y: rnd(7, 13), z: rnd(-45, -28) }); }

// bottles
const profile = [[0, 0], [.15, 0], [.17, .04], [.17, .36], [.13, .44], [.06, .5], [.055, .64], [.07, .66], [.07, .68]].map(p => new THREE.Vector2(p[0], p[1]));
const glassGeo = new THREE.LatheGeometry(profile, 28);
function bottle(x, z, tint, lean, ring) {
  const g = new THREE.Group(), body = new THREE.Group(); g.position.set(x, 0, z); s.add(g); g.add(body);
  const glass = mesh(glassGeo, new THREE.MeshPhongMaterial({ color: tint, specular: "#ffffff", shininess: 120, transparent: true, opacity: .52, side: THREE.DoubleSide, depthWrite: false }), 0, -.34, 0, body); glass.userData.noShadow = true;
  const paper = mesh(new THREE.CylinderGeometry(.055, .055, .33, 14), mat("#fff1e0", { emissive: "#5a4030" }), .012, -.12, 0, body); paper.rotation.z = .12;
  mesh(new THREE.CylinderGeometry(.062, .062, .06, 14), mat("#b51f35"), .012, -.12, 0, body).rotation.z = .12;
  mesh(new THREE.CylinderGeometry(.05, .045, .09, 12), mat("#9a6a45"), 0, .36, 0, body);
  body.rotation.set(0, rnd(-.5, .5), lean); body.position.y = .27;
  const circle = mesh(new THREE.TorusGeometry(.52, .016, 6, 48), new THREE.MeshBasicMaterial({ color: ring, transparent: true, opacity: .8 }), 0, .03, 0, g); circle.rotation.x = Math.PI / 2;
  const spark = G.halo(g, ring, .9, 0, .35, .1, .4);
  return { g, body, circle, spark, read: false, at: new THREE.Vector3(x, .3, z) };
}
const bottles = [bottle(-1.75, -1.1, "#7fc9b4", -.85, "#fff0e8"), bottle(-.7, -3.2, "#e88fa8", .6, "#fff0e8"), bottle(.85, -2.4, "#c98f6c", -.55, "#fff0e8"), bottle(1.85, -.5, "#8fb4e0", .9, "#fff0e8")];
const wish = bottle(.05, -.1, "#ffd48a", .12, "#ffd48a"); wish.g.scale.setScalar(1.2);

let rise = 0, sentAt = -1, now = 0;
return { s, startZ: 4.4, bottles, wish,
  reset() { rise = 0; sentAt = -1; bottles.forEach(b => b.read = false); wish.read = false; wish.g.position.set(.05, 0, -.1); wish.at.set(.05, .36, -.1); },
  send() { wish.read = true; sentAt = now; },
  count: () => bottles.filter(b => b.read).length,
  update(dt, t) {
    now = t; water.uniforms.time.value = calm ? t * .4 : t;
    const goal = .3 + bottles.filter(b => b.read).length * .15 + (wish.read ? .1 : 0); rise += (goal - rise) * Math.min(1, dt * .7);
    sun.position.set(-8, -5 + rise * 40, -330); water.uniforms.sun.value.set(sun.position.x - camera.position.x, Math.max(6, sun.position.y), sun.position.z - camera.position.z).normalize();
    s.userData.dome.material.uniforms.dim.value = .84 + rise * .22;
    beam.material.opacity = .25 + Math.max(0, Math.sin(t * 1.6)) * .45;
    gulls.forEach((b, i) => { const a = t * (.12 + i * .012) + b.p; b.g.position.set(Math.cos(a) * b.r + (i - 3) * 2.5, b.y + Math.sin(a * 2.3) * .6, b.z + Math.sin(a) * 7); b.g.rotation.y = -a; const flap = Math.sin(t * 5 + b.p * 3) * .45; b.a.rotation.z = flap; b.b.rotation.z = -flap; });
    bottles.concat(wish).forEach((b, i) => { b.circle.visible = !b.read; const pulse = Math.sin(t * 2.6 + i); b.circle.scale.setScalar(1 + pulse * .07); b.spark.material.opacity = b.read ? .08 : .3 + pulse * .15; });
    if (sentAt >= 0) { // the wish bottle slides to the water and drifts toward the sunrise
      const a = t - sentAt, k = Math.min(1, a / 3), far = Math.max(0, a - 3);
      wish.g.position.set(.05 - k * .2 - far * .22, Math.sin(t * 2.2) * .06 * k, -.1 - k * k * 8.2 - far * 1.5); wish.body.rotation.z = .12 + Math.sin(t * 1.7) * .22; wish.spark.material.opacity = .75; wish.spark.scale.setScalar(1.4 + far * .12);
    }
  } };
};
