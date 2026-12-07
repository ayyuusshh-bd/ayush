/* Procedural graphics: every texture and model here is generated in the browser, so no image files are needed. */
window.GFX = (() => {
"use strict";
let s = 99991;
const R = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (s / 2147483647) * (b - a); };
const clamp = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- noise ---------- */
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, z = 0, wrap = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi), w = smooth(0, 1, z - zi);
  const h = (a, b, c) => wrap ? hash(((a % wrap) + wrap) % wrap, ((b % wrap) + wrap) % wrap, c) : hash(a, b, c);
  const mix = (a, b, t) => a + (b - a) * t;
  const plane = c => mix(mix(h(xi, yi, c), h(xi + 1, yi, c), u), mix(h(xi, yi + 1, c), h(xi + 1, yi + 1, c), u), v);
  return mix(plane(zi), plane(zi + 1), w);
}
const fbm = (x, y, z = 0, oct = 4) => { let v = 0, a = .5, f = 1; for (let i = 0; i < oct; i++) { v += a * noise(x * f, y * f, z * f); f *= 2.03; a *= .5; } return v; };
const tile = (u, v, cells, oct = 4) => { let n = 0, a = .55, c = cells; for (let i = 0; i < oct; i++) { n += a * noise(u * c, v * c, i, c); c *= 2; a *= .5; } return n; };

/* ---------- canvas textures ---------- */
function canvas(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; }
function texture(c, rx = 1, ry = 1) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
function pixels(size, fn) { return canvas(size, size, g => { const d = g.createImageData(size, size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const c = fn(x / size, y / size), i = (y * size + x) * 4; d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }); }
const grey = v => { const c = Math.max(0, Math.min(255, v * 255)); return [c, c, c]; };
function strokes(c, n, len, colors, width) { // short blades or scratches that still tile
  const g = c.getContext("2d");
  for (let i = 0; i < n; i++) { const x = R(0, c.width), y = R(0, c.height), a = R(-.6, .6), l = R(len * .4, len); g.strokeStyle = colors[i % colors.length]; g.lineWidth = width;
    [-c.width, 0, c.width].forEach(ox => [-c.height, 0, c.height].forEach(oy => { if (x + ox < -len || x + ox > c.width + len || y + oy < -len || y + oy > c.height + len) return; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.sin(a) * l, y + oy - Math.cos(a) * l); g.stroke(); })); }
  return c;
}
const cache = {};
const once = (k, fn) => cache[k] || (cache[k] = fn());
const maps = {
  turf: () => once("turf", () => strokes(pixels(512, (u, v) => { const a = tile(u, v, 5), b = tile(u + .37, v + .71, 24, 3), k = .58 + a * .5 + (b - .5) * .45; return [k * 238, k * 255, k * 228]; }), 2600, 11, ["rgba(255,255,230,.35)", "rgba(20,35,20,.35)", "rgba(190,150,110,.25)"], 1.3)),
  asphalt: () => once("asphalt", () => pixels(512, (u, v) => { const wheel = Math.exp(-(((u - .27) / .07) ** 2)) + Math.exp(-(((u - .73) / .07) ** 2)); return grey(.78 + (tile(u, v, 6) - .5) * .35 + (hash(u * 512 | 0, v * 512 | 0, 3) - .5) * .42 - wheel * .12); })),
  puddles: () => once("puddles", () => pixels(256, (u, v) => grey(.12 + smooth(.5, .68, tile(u, v, 4)) * .88))),
  wood: () => once("wood", () => pixels(256, (u, v) => { const plank = Math.floor(v * 4), grain = noise(u * 6 + plank * 7, v * 96, 2) * .22 + Math.sin(v * 190 + tile(u, v, 3) * 22) * .07; return grey((v * 4) % 1 < .05 ? .45 : .8 + grain + hash(plank, 1, 1) * .12 - .06); })),
  rock: () => once("rock", () => pixels(256, (u, v) => grey(.5 + tile(u, v, 6, 5) * .85 - Math.max(0, .06 - Math.abs(tile(u + .2, v, 4) - .5)) * 4))),
  leather: () => once("leather", () => pixels(192, (u, v) => { const k = tile(u, v, 24, 3); return grey(.5 + (k - .5) * .5); })),
  sponge: () => once("sponge", () => pixels(256, (u, v) => grey(.88 + (tile(u, v, 16, 3) - .5) * .5 - (noise(u * 64, v * 64, 5, 64) > .8 ? .14 : 0)))),
  cream: () => once("cream", () => pixels(256, (u, v) => grey(.93 + Math.sin((v * 9 + tile(u, v, 4) * 1.6) * Math.PI * 2) * .045)))
};
function glow(inner, outer) { return once("glow" + inner + outer, () => new THREE.CanvasTexture(canvas(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(.25, outer); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }))); }
function halo(parent, color, size, x, y, z, opacity = .7) {
  const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow("rgba(255,255,255,1)", "rgba(255,255,255,.3)"), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  o.position.set(x, y, z); o.scale.set(size, size, 1); parent.add(o); return o;
}

/* ---------- geometry ---------- */
function merge(parts) { // [geometry, colour] pairs (colour may be a function of x, y, z) into one vertex-coloured geometry
  const pos = [], col = [], nor = [], uv = [], c = new THREE.Color();
  parts.forEach(([geo, color]) => { const g = geo.index ? geo.toNonIndexed() : geo; if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (typeof color === "function") color(c, x, y, z); else c.set(color);
      pos.push(x, y, z); col.push(c.r, c.g, c.b); nor.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)); uv.push(g.attributes.uv ? g.attributes.uv.getX(i) : 0, g.attributes.uv ? g.attributes.uv.getY(i) : 0); } });
  const out = new THREE.BufferGeometry();
  [["position", pos, 3], ["color", col, 3], ["normal", nor, 3], ["uv", uv, 2]].forEach(a => out.setAttribute(a[0], new THREE.Float32BufferAttribute(a[1], a[2])));
  return out;
}
function pineGeometry() {
  const parts = [], dark = new THREE.Color("#10241b"), light = new THREE.Color("#3d6a48");
  for (let i = 0; i < 7; i++) {
    const t = i / 6, r = 1.75 - t * 1.35, h = 1.5 - t * .5, y = 1.35 + i * .6, g = new THREE.ConeGeometry(r, h, 15, 2, true), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), py = p.getY(j), z = p.getZ(j), a = Math.atan2(z, x), edge = clamp(.5 - py / h), tooth = Math.cos(a * 7 + i * 2.1) * .2 + (noise(a * 3 + 9, i * 3.7) - .5) * .35;
      p.setXYZ(j, x * (1 + tooth * edge), py - Math.max(0, tooth) * edge * .35, z * (1 + tooth * edge)); }
    g.rotateY(i * .9); g.translate(0, y, 0); g.computeVertexNormals();
    parts.push([g, (c, x, py, z) => c.copy(dark).lerp(light, clamp(Math.hypot(x, z) / r * .65 + t * .35 + (noise(x * 4, py * 4, z * 4) - .5) * .5))]);
  }
  const trunk = new THREE.CylinderGeometry(.14, .3, 1.8, 8); trunk.translate(0, .8, 0); parts.push([trunk, "#4b3022"]);
  return merge(parts);
}
function petalGeometry(len = .34, wide = .2, cup = .09) {
  const g = new THREE.PlaneGeometry(1, 1, 8, 4), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const t = p.getX(i) + .5, side = p.getY(i) * 2, w = wide * Math.pow(Math.sin(Math.PI * Math.min(.94, t * .86 + .07)), .7);
    p.setXYZ(i, t * len, cup * t * t + side * side * w * .28 - .004, -side * w * .5);
    const k = .5 + smooth(0, .75, t) * .55 - Math.max(0, .18 - Math.abs(side)) * .6 + Math.abs(side) * .1; col.push(k, k, k); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function bloomGeometry(petal, heart, stem = .3) { // a whole little flower in one mesh
  const parts = [], base = new THREE.Color(petal);
  for (let i = 0; i < 6; i++) { const g = petalGeometry(.2, .15, .07), shade = g.attributes.color; g.rotateZ(.2); g.rotateY(i * Math.PI / 3);
    const flat = g.toNonIndexed(), k = flat.attributes.color; parts.push([flat, (() => { let n = 0; return c => { c.copy(base).multiplyScalar(k.getX(n++) * 1.08); }; })()]); }
  const core = new THREE.SphereGeometry(.05, 8, 6); core.translate(0, .025, 0); parts.push([core, heart]);
  const st = new THREE.CylinderGeometry(.012, .018, stem, 4); st.translate(0, -stem / 2, 0); parts.push([st, "#3f5a34"]);
  const leaf = petalGeometry(.2, .09, .05); leaf.rotateZ(.35); leaf.rotateY(1.3); leaf.translate(0, -stem * .65, 0); parts.push([leaf, "#4c6d3d"]);
  return merge(parts);
}
function tuftGeometry() { // a clump of curved grass blades
  const pos = [], col = [];
  for (let b = 0; b < 6; b++) { const a = b * 1.13 + R(0, .6), lean = R(.06, .22), h = R(.24, .5), ox = Math.cos(a * 2.3) * .09, oz = Math.sin(a * 1.7) * .09, w = .026;
    const at = (t, side) => { const ww = w * (1 - t * .96) * side; return [ox + Math.cos(a) * lean * t * t - Math.sin(a) * ww, h * t, oz + Math.sin(a) * lean * t * t + Math.cos(a) * ww]; };
    for (let k = 0; k < 3; k++) { const t0 = k / 3, t1 = (k + 1) / 3; [[t0, -1], [t0, 1], [t1, 1], [t0, -1], [t1, 1], [t1, -1]].forEach(([t, side]) => { pos.push(...at(t, side)); const v = .5 + t * .8; col.push(v, v, v * .9); }); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g;
}
const wind = { value: 0 };
function sway(material) {
  material.onBeforeCompile = sh => { sh.uniforms.uWind = wind; sh.vertexShader = "uniform float uWind;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x * .6 + instanceMatrix[3].z * .45;\ntransformed.x += sin(uWind * 1.7 + ph) * position.y * position.y * .45;\ntransformed.z += cos(uWind * 1.3 + ph) * position.y * position.y * .25;\n#endif"); };
  return material;
}

/* ---------- sky with drifting clouds ---------- */
function sky(gradient, cloud, amount) {
  const t = new THREE.CanvasTexture(gradient);
  const clouds = texture(pixels(256, (u, v) => grey(tile(u, v, 4, 5))));
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { map: { value: t }, noiseMap: { value: clouds }, tint: { value: new THREE.Color(cloud) }, amount: { value: amount }, time: wind, dim: { value: 1 } },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D map, noiseMap; uniform vec3 tint; uniform float amount, time, dim; varying vec3 d;
      void main(){ vec3 n = normalize(d); float e = asin(clamp(n.y, -1., 1.));
        vec3 col = texture2D(map, vec2(.5, 1. - clamp(.52 - e / 1.25, 0., 1.))).rgb;
        vec2 uv = n.xz / (n.y + .22);
        float a = texture2D(noiseMap, uv * vec2(.11, .23) + vec2(time * .0022, 0.)).r;
        float b = texture2D(noiseMap, uv * vec2(.37, .61) - vec2(time * .0035, .13)).r;
        float c = smoothstep(.47, .76, a * .72 + b * .38) * smoothstep(.0, .16, n.y);
        col = mix(col, tint * (.8 + b * .45), c * amount);
        col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 160.;
        gl_FragColor = vec4(col * dim, 1.); }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), m); dome.renderOrder = -10; dome.frustumCulled = false; return dome;
}

/* ---------- mountains ---------- */
function mountain(s, x, z, r, h, rock, snowAt, sharp) {
  const g = new THREE.ConeGeometry(r, h, sharp ? 44 : 56, 30, true), p = g.attributes.position, cols = [];
  const k = x * .137 + z * .071, base = new THREE.Color(rock), dark = base.clone().multiplyScalar(.68), snow = new THREE.Color("#e4dfea"), low = new THREE.Color("#22362a"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), t = py / h + .5;
    const big = fbm(px / r * 3 + k, py / h * 2.5, pz / r * 3 - k, 4) - .47, fine = fbm(px / r * 11 + k, py / h * 9, pz / r * 11, 3) - .44;
    const ridge = 1 - Math.abs(noise(px / r * 5 + k, py / h * 1.3, pz / r * 5) * 2 - 1);
    const f = 1 + (big * .75 + fine * .28 + (ridge - .6) * .22) * (1 - t * .35);
    p.setXYZ(i, px * f + (sharp ? t * t * r * .16 : 0), py + (big * .07 + fine * .035) * h * (t < .99 ? 1 : .3), pz * f);
    const q = t + fine * .42 + (ridge - .6) * .12;
    c.copy(dark).lerp(base, smooth(.25, .75, ridge + fine)).lerp(low, 1 - smooth(.2, .34, t + fine * .35)).lerp(snow, smooth(snowAt - .035, snowAt + .045, q));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, map: texture(maps.rock(), 9, 5) }));
  m.position.set(x, h / 2 - 2, z); m.userData.noShadow = true; s.add(m); return m;
}

/* ---------- car body ---------- */
function car(parent) {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhongMaterial({ color: "#8d1d32", specular: "#ffd0d8", shininess: 80 }), glass = new THREE.MeshPhongMaterial({ color: "#26394a", specular: "#cfe4ff", shininess: 140 });
  const trim = new THREE.MeshLambertMaterial({ color: "#151012" }), chrome = new THREE.MeshPhongMaterial({ color: "#b9bcc4", specular: "#ffffff", shininess: 90 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const shape = (pts, width, bevel, m) => { const sh = new THREE.Shape(); sh.moveTo(...pts[0]); pts.slice(1).forEach(q => q.length === 4 ? sh.quadraticCurveTo(...q) : sh.lineTo(...q));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 10 }); geo.translate(0, 0, -width / 2); geo.rotateY(Math.PI / 2); return add(geo, m, 0, 0, 0); };
  shape([[-1.9, .55], [1.9, .55], [2.0, .8, 1.96, 1.06], [1.9, 1.24, 1.4, 1.25], [-.8, 1.27], [-1.9, 1.16, -1.97, .88], [-2.0, .6, -1.9, .55]], 1.82, .13, paint);
  shape([[-1.38, 1.3], [1.05, 1.3], [.72, 1.98, .38, 2.0], [-.5, 2.0], [-.82, 1.96, -1.38, 1.3]], 1.5, .09, glass);
  shape([[-.62, 1.98], [.55, 1.98], [.25, 2.1, -.05, 2.1], [-.42, 2.09, -.62, 1.98]], 1.56, .07, paint);
  [-.86, .86].forEach(x => add(new THREE.BoxGeometry(.07, .72, .12), paint, x, 1.65, .02));
  add(new THREE.BoxGeometry(2.06, .17, .22), trim, 0, .6, -2.02); add(new THREE.BoxGeometry(2.06, .17, .22), trim, 0, .6, 2.02);
  [-1, 1].forEach(a => { add(new THREE.BoxGeometry(.2, .13, .26), paint, a * 1.14, 1.38, -.95);
    [-1.28, 1.32].forEach(b => { add(new THREE.CylinderGeometry(.47, .47, .34, 28), trim, a * .98, .47, b).rotation.z = Math.PI / 2; add(new THREE.CylinderGeometry(.27, .27, .37, 24), chrome, a * .98, .47, b).rotation.z = Math.PI / 2;
      for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(.02, .44, .07), trim, a * 1.17, .47, b).rotation.x = i * Math.PI / 5; add(new THREE.SphereGeometry(.07, 10, 8), chrome, a * 1.17, .47, b); }); });
  [-.66, .66].forEach(x => { add(new THREE.SphereGeometry(.15, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff0cf" }), x, .94, -2.03).scale.z = .45; halo(g, "#ffd9a0", 1.5, x, .94, -2.2, .55);
    add(new THREE.BoxGeometry(.36, .14, .06), new THREE.MeshBasicMaterial({ color: "#ff3347" }), x, .98, 2.09); halo(g, "#ff3347", .8, x, .98, 2.18, .4); });
  parent.add(g); return g;
}

/* ---------- string lights ---------- */
function lights(parent, a, b, n, sag) {
  const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0))); }
  parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#241a18" })));
  const curve = new THREE.CatmullRomCurve3(pts), bulb = new THREE.SphereGeometry(.05, 8, 6);
  for (let i = 1; i < n; i++) { const q = curve.getPoint(i / n), color = ["#ffd48a", "#ffa9c4", "#fff0cf"][i % 3]; const o = new THREE.Mesh(bulb, new THREE.MeshBasicMaterial({ color })); o.position.set(q.x, q.y - .07, q.z); parent.add(o); halo(parent, color, .45, q.x, q.y - .07, q.z, .6); }
}

/* ---------- reflecting water ---------- */
function water(radius, size) {
  const target = new THREE.WebGLRenderTarget(size, size), mirror = new THREE.PerspectiveCamera(), matrix = new THREE.Matrix4(), dir = new THREE.Vector3(), up = new THREE.Vector3(), at = new THREE.Vector3();
  const m = new THREE.ShaderMaterial({ fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { deep: { value: new THREE.Color("#0b1c2a") }, matrix: { value: new THREE.Matrix4() }, time: { value: 0 } }]),
    vertexShader: `uniform mat4 matrix; varying vec4 proj; varying vec3 wp;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; proj = matrix * w; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D mirrorMap; uniform vec3 deep; uniform float time; varying vec4 proj; varying vec3 wp;
      #include <fog_pars_fragment>
      float wave(vec2 p){ return sin(p.x * 1.7 + time * 1.1 + sin(p.y * .9)) * .5 + sin(p.y * 3.1 - time * 1.5 + sin(p.x * 1.3)) * .35 + sin((p.x + p.y) * 5.3 + time * 2.1) * .15; }
      void main(){ vec2 p = wp.xz; float h = wave(p), hx = wave(p + vec2(.12, 0.)) - h, hz = wave(p + vec2(0., .12)) - h;
        vec2 uv = proj.xy / proj.w + vec2(hx * .018, hz * .05);
        vec3 r = texture2D(mirrorMap, uv).rgb;
        vec3 view = normalize(cameraPosition - wp); float f = .38 + .55 * pow(1. - max(view.y, 0.), 3.);
        vec3 col = mix(deep, r * 1.08, f);
        float path = exp(-pow((wp.x + 10. - wp.z * .12) / 3.5, 2.));
        col += vec3(.55, .66, .85) * path * smoothstep(.12, .3, hz + hx * .5) * .55;
        gl_FragColor = vec4(col, 1.);
        #include <fog_fragment>
      }` });
  m.uniforms.mirrorMap = { value: target.texture };
  const o = new THREE.Mesh(new THREE.CircleGeometry(radius, 72), m); o.rotation.x = -Math.PI / 2;
  return { mesh: o, update(t) { m.uniforms.time.value = t; },
    reflect(renderer, scene, camera) {
      const y = o.position.y;
      camera.getWorldDirection(dir); up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      mirror.position.set(camera.position.x, 2 * y - camera.position.y, camera.position.z);
      mirror.up.set(up.x, -up.y, up.z); at.set(dir.x, -dir.y, dir.z).add(mirror.position); mirror.lookAt(at);
      mirror.projectionMatrix.copy(camera.projectionMatrix); mirror.updateMatrixWorld();
      matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse); m.uniforms.matrix.value.copy(matrix);
      o.visible = false; renderer.setRenderTarget(target); renderer.render(scene, mirror); renderer.setRenderTarget(null); o.visible = true;
    } };
}

/* ---------- lighting polish ---------- */
function shadows(scene, sun, size) {
  sun.castShadow = true; sun.shadow.mapSize.set(size, size);
  const c = sun.shadow.camera; c.left = c.bottom = -28; c.right = c.top = 28; c.near = 1; c.far = 150;
  sun.position.set(-26, 38, 18); sun.target.position.set(0, 0, -8); sun.position.add(sun.target.position); scene.add(sun.target);
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.shadow.radius = 3;
  scene.traverse(o => { if (!o.isMesh || o.userData.noShadow) return; const m = o.material; if (m.isMeshBasicMaterial || m.isShaderMaterial) return; o.receiveShadow = true; if (!o.userData.flat) o.castShadow = true; });
}

return { maps, texture, canvas, glow, halo, merge, pineGeometry, petalGeometry, bloomGeometry, tuftGeometry, sway, wind, sky, mountain, car, lights, water, shadows };
})();
