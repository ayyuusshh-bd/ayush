/* Cinematic finishing pass: anti-aliasing, soft bloom, colour grade, vignette and film grain. */
window.Post = (THREE, renderer) => {
"use strict";
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); quad.frustumCulled = false; scene.add(quad);
const VS = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const pass = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
const tex = t => ({ value: t });
const gl2 = renderer.capabilities.isWebGL2;
// true HDR where the GPU allows it: highlights keep their real value, so bloom, light shafts and the filmic curve all work properly
const hdr = gl2 && (renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float"));
const opts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType };
let lite = false, main, A = [], B = [], R, D, O1, O2, size = [1, 1], on = true, aoOn = true;

const bright = pass(`uniform sampler2D map; varying vec2 v;
  void main(){ vec3 c = texture2D(map, v).rgb; float l = max(c.r, max(c.g, c.b)); float k = smoothstep(.8, 1.5, l); gl_FragColor = vec4(min(c, vec3(6.)) * k, 1.); }`, { map: tex(null) });
const blur = pass(`uniform sampler2D map; uniform vec2 dir; varying vec2 v;
  void main(){ vec3 c = texture2D(map, v).rgb * .2270270270;
    c += (texture2D(map, v + dir * 1.3846153846).rgb + texture2D(map, v - dir * 1.3846153846).rgb) * .3162162162;
    c += (texture2D(map, v + dir * 3.2307692308).rgb + texture2D(map, v - dir * 3.2307692308).rgb) * .0702702703;
    gl_FragColor = vec4(c, 1.); }`, { map: tex(null), dir: { value: new THREE.Vector2() } });
const rays = pass(`uniform sampler2D map; uniform vec2 sun; varying vec2 v;
  void main(){ vec2 p = v, dl = (sun - v) / 32. * .96; vec3 c = vec3(0.); float w = 1.;
    for (int i = 0; i < 32; i++) { p += dl; vec3 t = texture2D(map, p).rgb; c += t * smoothstep(1., 1.8, max(t.r, max(t.g, t.b))) * w; w *= .945; }
    gl_FragColor = vec4(c / 12., 1.); }`, { map: tex(null), sun: { value: new THREE.Vector2(.5, .5) } });
const final = pass(`uniform sampler2D map, b1, b2, b3, sh, ao; uniform float time, amount, rayAmt, sat, aoAmt; uniform vec2 px; uniform vec3 tint, rayTint; varying vec2 v;
  float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
  void main(){
    vec2 d = v - .5; float r2 = dot(d, d);
    vec3 c = vec3(texture2D(map, v + d * r2 * .006).r, texture2D(map, v).g, texture2D(map, v - d * r2 * .006).b);
    vec3 nb = (texture2D(map, v + vec2(px.x, 0.)).rgb + texture2D(map, v - vec2(px.x, 0.)).rgb + texture2D(map, v + vec2(0., px.y)).rgb + texture2D(map, v - vec2(0., px.y)).rgb) * .25;
    c += clamp(c - nb, -.25, .25) * .55;
    c *= mix(1., texture2D(ao, v).r, aoAmt);                          // ambient occlusion: contact shadows where things meet                              // crisp edges: a light unsharp mask
    vec3 glow = texture2D(b1, v).rgb * .32 + texture2D(b2, v).rgb * .42 + texture2D(b3, v).rgb * .5;
    c += glow * amount;
    c += texture2D(sh, v).rgb * rayAmt * rayTint;                     // light shafts toward the sun
    c = mix(c / (1. + max(c - .8, 0.) * .9), aces(c * .95), .45);                                               // filmic tone curve: rich shadows, highlights that roll off instead of clipping
    float l = dot(c, vec3(.299, .587, .114));
    c = mix(vec3(l), c, sat * 1.12);
    c *= mix(tint, vec3(1.), .25 + .5 * l);                           // per-scene colour grade, strongest in the shadows
    c = mix(c, c * c * (3. - 2. * c), .32);
    c *= 1. - smoothstep(.2, .78, r2 * 1.9) * .5;                     // vignette
    c += (rnd(v * 913. + time) - .5) * .022;                          // fine grain, also hides banding
    gl_FragColor = vec4(c, 1.); }`, { map: tex(null), b1: tex(null), b2: tex(null), b3: tex(null), sh: tex(null), ao: tex(null), aoAmt: { value: 0 }, time: { value: 0 }, amount: { value: .62 }, rayAmt: { value: 0 }, sat: { value: 1.1 }, tint: { value: new THREE.Vector3(1, 1, 1) }, rayTint: { value: new THREE.Vector3(1, .8, .55) }, px: { value: new THREE.Vector2() } });
/* ---- ambient occlusion: a depth-only pre-pass, then darkening wherever surfaces crowd each other (tree bases, booth feet, wheel arches...) ---- */
const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
const UNPACK = `float zOf(sampler2D t, vec2 u, float n, float f){ vec4 c = texture2D(t, u); float d = dot(c, (255. / 256.) / vec4(256. * 256. * 256., 256. * 256., 256., 1.)); return n * f / (f - d * (f - n)); }`;
const ssao = pass(`uniform sampler2D dep; uniform float near, far, aspect, fovK, radius, strength; uniform vec2 px; varying vec2 v; ${UNPACK}
  float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    float z = zOf(dep, v, near, far); if (z > 60.) { gl_FragColor = vec4(1.); return; }
    float zl = zOf(dep, v - vec2(px.x, 0.), near, far), zr = zOf(dep, v + vec2(px.x, 0.), near, far), zd = zOf(dep, v - vec2(0., px.y), near, far), zu = zOf(dep, v + vec2(0., px.y), near, far);
    float gx = abs(zr - z) < abs(z - zl) ? zr - z : z - zl, gy = abs(zu - z) < abs(z - zd) ? zu - z : z - zd;   // surface slope, so flat ground never shades itself
    float rPx = clamp(radius * fovK / z / px.y * .5, 3., 40.), ang = rnd(v * 731.) * 6.2831, occ = 0.;
    for (int i = 0; i < 14; i++) { float fi = float(i) + .5, a = ang + fi * 2.399963, r = sqrt(fi / 14.) * rPx; vec2 o = vec2(cos(a), sin(a)) * r;
      float zs = zOf(dep, v + o * px, near, far), expect = z + gx * o.x + gy * o.y, diff = expect - zs;
      occ += smoothstep(.04 * z * .1 + .03, radius * .35, diff) * (1. - smoothstep(radius * .9, radius * 2.2, diff)); }
    gl_FragColor = vec4(vec3(1. - clamp(occ / 14. * strength, 0., .6) * (1. - smoothstep(18., 48., z))), 1.); }`,
  { dep: tex(null), near: { value: .1 }, far: { value: 100 }, aspect: { value: 1 }, fovK: { value: 1.5 }, radius: { value: .9 }, strength: { value: 1.5 }, px: { value: new THREE.Vector2() } });
const aoBlur = pass(`uniform sampler2D map, dep; uniform vec2 px; uniform float near, far; varying vec2 v; ${UNPACK}
  void main(){ float z = zOf(dep, v, near, far), sum = 0., w = 0.;
    for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 u = v + vec2(float(x), float(y)) * px * 1.5; float zs = zOf(dep, u, near, far), k = abs(zs - z) < z * .08 + .1 ? 1. : 0.; sum += texture2D(map, u).r * k; w += k; }
    gl_FragColor = vec4(vec3(w > 0. ? sum / w : 1.), 1.); }`, { map: tex(null), dep: tex(null), px: { value: new THREE.Vector2() }, near: { value: .1 }, far: { value: 100 } });
const copy = pass("uniform sampler2D map; varying vec2 v; void main(){ gl_FragColor = texture2D(map, v); }", { map: tex(null) });

function target(w, h, samples = 0) { return new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { ...opts, samples }); }
function resize(W, H, ratio) {
  [main, R, D, O1, O2, ...A, ...B].forEach(t => t && t.dispose());
  size = [W * ratio, H * ratio];
  main = target(size[0], size[1], gl2 ? (lite ? 2 : 4) : 0); main.depthBuffer = true;
  A = []; B = []; R = target(size[0] / 3, size[1] / 3);
  const hw = Math.max(2, size[0] / 2 | 0), hh = Math.max(2, size[1] / 2 | 0), mk = (depth) => new THREE.WebGLRenderTarget(hw, hh, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: depth });
  D = mk(true); O1 = mk(false); O2 = mk(false); D.texture.minFilter = D.texture.magFilter = THREE.NearestFilter;
  [4, 8, 16].forEach(f => { A.push(target(size[0] / f, size[1] / f)); B.push(target(size[0] / f, size[1] / f)); });
}
function draw(mat, out) { quad.material = mat; renderer.setRenderTarget(out); renderer.render(scene, cam); }
return {
  get enabled() { return on; }, set enabled(v) { on = v; }, resize,
  get lite() { return lite; }, set lite(v) { lite = !!v; },
  get ao() { return aoOn; }, set ao(v) { aoOn = v; },
  depthPass(sc, camera) {
    if (!on || !aoOn || !D) return; this.aoReady = false;
    if (!sc.userData.noDepth) { const l = []; sc.traverse(o => { const m = o.material; if (!o.isMesh && !o.isPoints && !o.isSprite && !o.isLine) return; if (!o.isMesh || !m || m.transparent || m.depthWrite === false || m.side === THREE.BackSide || m.isShaderMaterial || o.userData.dome || o.isInstancedMesh && m.vertexColors && false) l.push(o); }); sc.userData.noDepth = l; }
    const hid = sc.userData.noDepth.filter(o => o.visible); hid.forEach(o => { o.visible = false; });
    const bg = sc.background, fog = sc.fog, prev = new THREE.Color(); renderer.getClearColor(prev); const pa = renderer.getClearAlpha();
    sc.background = null; sc.fog = null; sc.overrideMaterial = depthMat; renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(D); renderer.clear(); renderer.render(sc, camera);
    sc.overrideMaterial = null; sc.background = bg; sc.fog = fog; renderer.setClearColor(prev, pa); hid.forEach(o => { o.visible = true; });
    const px = new THREE.Vector2(1 / D.width, 1 / D.height), u = ssao.uniforms; u.dep.value = D.texture; u.near.value = camera.near; u.far.value = camera.far; u.px.value.copy(px); u.fovK.value = 1 / Math.tan(camera.fov * Math.PI / 360);
    renderer.autoClear = true; draw(ssao, O1);
    aoBlur.uniforms.map.value = O1.texture; aoBlur.uniforms.dep.value = D.texture; aoBlur.uniforms.px.value.copy(px); aoBlur.uniforms.near.value = camera.near; aoBlur.uniforms.far.value = camera.far; draw(aoBlur, O2); this.aoReady = true;
  },
  begin() { renderer.setRenderTarget(main); renderer.clear(); },
  end(t, strength = 1, fx = {}) {
    renderer.autoClear = true;
    bright.uniforms.map.value = main.texture; draw(bright, A[0]);
    const useRays = !lite && fx.rays > 0 && fx.sun;
    if (useRays) { rays.uniforms.map.value = A[0].texture; rays.uniforms.sun.value.set(fx.sun[0], fx.sun[1]); draw(rays, R); }
    let src = A[0].texture;
    A.forEach((a, i) => {
      if (i) { copy.uniforms.map.value = src; draw(copy, a); }
      blur.uniforms.map.value = a.texture; blur.uniforms.dir.value.set(1 / a.width, 0); draw(blur, B[i]);
      blur.uniforms.map.value = B[i].texture; blur.uniforms.dir.value.set(0, 1 / a.height); draw(blur, a);
      src = a.texture;
    });
    final.uniforms.map.value = main.texture; final.uniforms.b1.value = A[0].texture; final.uniforms.b2.value = A[1].texture; final.uniforms.b3.value = A[2].texture;
    final.uniforms.ao.value = O2 ? O2.texture : null; final.uniforms.aoAmt.value = aoOn && this.aoReady ? 1 : 0; final.uniforms.sh.value = R.texture; final.uniforms.rayAmt.value = useRays ? fx.rays : 0; final.uniforms.px.value.set(1 / size[0], 1 / size[1]);
    const g = fx.grade || {}; final.uniforms.sat.value = g.sat || 1.1; final.uniforms.tint.value.set(...(g.tint || [1, 1, 1]));
    final.uniforms.time.value = t % 7; final.uniforms.amount.value = .62 * strength;
    draw(final, null);
  }
};
};
