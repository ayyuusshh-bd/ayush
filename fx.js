/* Sound (all generated in the browser, no audio files) and the birthday celebration. */
window.Sound = () => {
"use strict";
let air, airF, flameG, ctx, master, rain, muffle, surf, engine, music, noise, muted = false, level = .5, nextGull = 0, place = "start", timer, beat = 0, nextBeat = 0, nextChirp = 0;
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function tone(note, at, len, vol, type = "sine", out = master) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz(note);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .015); g.gain.exponentialRampToValueAtTime(.0001, at + len);
  o.connect(g).connect(out); o.start(at); o.stop(at + len + .05);
}
const bell = (note, at, vol, len = 1.6, out) => { tone(note, at, len, vol, "sine", out); tone(note + 12, at, len * .45, vol * .28, "sine", out); tone(note + 19.02, at, len * .2, vol * .12, "sine", out); };
function hiss(at, len, vol, type, from, to) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = type;
  f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + len);
  s.connect(f).connect(g).connect(master); s.start(at, Math.random() * 2); s.stop(at + len + .05);
}
// an original, gentle music-box loop
const CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], PATTERN = [0, 2, 1, 3, 2, 3, 1, 2];
// soft rain: a hushed bed of air plus many separate little drops, built once and looped
function rainBuffer() {
  const sr = ctx.sampleRate, len = sr * 9, out = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) { const d = out.getChannelData(ch), fade = sr >> 1, bed = new Float32Array(len + fade);
    let a = 0, b = 0; for (let i = 0; i < bed.length; i++) { const w = Math.random() * 2 - 1; a += (w - a) * .16; b += (a - b) * .012; bed[i] = (a - b) * .075; }
    for (let i = 0; i < len; i++) d[i] = i < fade ? bed[i] * Math.sqrt(i / fade) + bed[len + i] * Math.sqrt(1 - i / fade) : bed[i];
    const drop = (count, lo, hi, amp, decay) => { for (let k = 0; k < count; k++) { const at = Math.random() * len | 0, f = lo * Math.pow(hi / lo, Math.random()), v = amp * (.15 + Math.random() ** 3), n = sr * decay * 5 | 0; let ph = 0;
      for (let i = 0; i < n; i++) { ph += 6.2832 * f * (1 + i / n * .25) / sr; d[(at + i) % len] += Math.sin(ph) * v * Math.exp(-i / (sr * decay)) * Math.min(1, i / 24); } } };
    drop(1500, 900, 3200, .028, .0035); // light patter
    drop(260, 350, 900, .045, .008);    // fuller drops
    drop(22, 140, 260, .075, .018);     // the odd heavy tap on the roof
  }
  return out;
}
function schedule() {
  const now = ctx.currentTime;
  if (nextBeat < now) nextBeat = now + .05;
  while (nextBeat < now + .5) {
    const chord = CHORDS[Math.floor(beat / 8) % 4], i = beat % 8;
    if (place !== "party" && place !== "scare") {
      bell(chord[PATTERN[i]] + 12, nextBeat, i % 4 ? .026 : .036, 1.5, music);
      if (i === 0) { tone(chord[0] - 12, nextBeat, 3.4, .05, "sine", music); chord.slice(1, 3).forEach(n => tone(n, nextBeat, 3.4, .012, "triangle", music)); }
    }
    beat++; nextBeat += .43;
  }
  if (place === "sea" && nextGull < now) { gull(now + .1); gull(now + .55); nextGull = now + 4 + Math.random() * 6; }
  if ((place === "lake" || place === "lookout") && nextChirp < now) {
    const at = now + .05, f = 107 + Math.random() * 3;
    for (let k = 0; k < 3 + (Math.random() * 3 | 0); k++) tone(f, at + k * .065, .045, .006);
    nextChirp = now + .35 + Math.random() * .9;
  }
}
function gull(at) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(1150, at); o.frequency.linearRampToValueAtTime(1500, at + .09); o.frequency.exponentialRampToValueAtTime(820, at + .34); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.014, at + .05); g.gain.exponentialRampToValueAtTime(.0001, at + .36); o.connect(g).connect(master); o.start(at); o.stop(at + .4); }
function apply() {
  if (!ctx) return;
  master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .03);
  rain.gain.setTargetAtTime(level, ctx.currentTime, .5);
  muffle.frequency.setTargetAtTime(place === "road" || place === "start" ? 1500 : 3200, ctx.currentTime, .3); // muffled inside the car
  surf.gain.setTargetAtTime(place === "sea" ? 1 : 0, ctx.currentTime, .6);
  air.gain.setTargetAtTime(place === "balloon" ? .5 : 0, ctx.currentTime, .6);
  music.gain.setTargetAtTime(place === "lake" ? .45 : 1, ctx.currentTime, .6);
}
const live = () => ctx && ctx.state === "running" && !muted;
return {
  start() {
    if (ctx) return ctx.resume();
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); const limit = ctx.createDynamicsCompressor(); master.connect(limit).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = rainBuffer(); src.loop = true; rain = ctx.createGain(); rain.gain.value = level; muffle = ctx.createBiquadFilter(); muffle.type = "lowpass"; muffle.frequency.value = 1500; muffle.Q.value = .4; src.connect(muffle).connect(rain).connect(master); src.start();
    // waves: filtered noise that swells and draws back
    surf = ctx.createGain(); surf.gain.value = 0; surf.connect(master);
    air = ctx.createGain(); air.gain.value = 0; air.connect(master); { const w = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); w.buffer = noise; w.loop = true; f.type = "bandpass"; f.frequency.value = 380; f.Q.value = .5; g.gain.value = .05; airF = f; w.connect(f).connect(g).connect(air); w.start(0, 1); }
    { const w = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); w.buffer = noise; w.loop = true; f.type = "bandpass"; f.frequency.value = 520; f.Q.value = .7; g.gain.value = 0; flameG = g; w.connect(f).connect(g).connect(master); w.start(0, .5); }
    [[520, .09, .11, 0], [900, .13, .05, 2]].forEach(([freq, speed, vol, offset]) => { const w = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain(); w.buffer = noise; w.loop = true; f.type = "lowpass"; f.frequency.value = freq; g.gain.value = vol; lfo.frequency.value = speed; depth.gain.value = vol * .85; lfo.connect(depth).connect(g.gain); w.connect(f).connect(g).connect(surf); w.start(0, offset); lfo.start(); });
    engine = { gain: ctx.createGain(), osc: [ctx.createOscillator(), ctx.createOscillator()] };
    const low = ctx.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 170; engine.gain.gain.value = 0;
    engine.osc.forEach((o, i) => { o.type = "sawtooth"; o.frequency.value = 40 + i * .7; o.connect(low); o.start(); }); low.connect(engine.gain).connect(master);
    music = ctx.createGain(); music.connect(master);
    apply(); timer = setInterval(schedule, 120);
  },
  mute(v) { muted = v; apply(); },
  place(name) { place = name; if (flameG) flameG.gain.setTargetAtTime(0, ctx.currentTime, .1); level = name === "lookout" || name === "sea" || name === "fair" || name === "balloon" ? 0 : name === "party" ? .22 : name === "road" || name === "start" ? .5 : .4; apply(); },
  win() { if (live()) [76, 79, 83, 88].forEach((n, i) => bell(n, ctx.currentTime + i * .09, .09, 1.6)); },
  miss() { if (live()) tone(52, ctx.currentTime, .22, .07, "triangle"); },
  pop() { if (live()) bell(88 + Math.random() * 6 | 0, ctx.currentTime, .06, .5); },
  burn(on) { if (!ctx) return; flameG.gain.setTargetAtTime(on && !muted ? .16 : 0, ctx.currentTime, on ? .05 : .35); },
  wind(a) { if (!ctx || place !== "balloon") return; airF.frequency.setTargetAtTime(260 + a * 520, ctx.currentTime, .4); air.gain.setTargetAtTime(.3 + a * .6, ctx.currentTime, .6); },
  hush() { if (!ctx) return; const t = ctx.currentTime; place = "scare"; rain.gain.setTargetAtTime(.02, t, .08); music.gain.setTargetAtTime(0, t, .08); },
  heartbeat() { if (!live()) return; const t = ctx.currentTime; for (let i = 0; i < 6; i++) { const at = t + i * .4; tone(31, at, .16, .45); tone(29, at + .14, .14, .3); } },
  drive(speed, on) { if (!ctx) return; const t = ctx.currentTime; engine.gain.gain.setTargetAtTime(on ? .012 + speed / 22 * .018 : 0, t, .2); engine.osc.forEach((o, i) => o.frequency.setTargetAtTime(36 + speed * 1.5 + i * .8, t, .2)); },
  pluck(i = 0) { if (live()) { const t = ctx.currentTime; bell([76, 79, 81, 84][i % 4], t, .09); bell([83, 86, 88, 91][i % 4], t + .09, .05); } },
  star(i) { if (live()) { const t = ctx.currentTime, n = [72, 74, 76, 79, 81][i]; bell(n, t, .12, 2.2); bell(n + 7, t + .12, .07, 2); } },
  chord() { if (live()) [72, 76, 79, 84, 88].forEach((n, i) => bell(n, ctx.currentTime + .5 + i * .13, .08, 2.6)); },
  spooky() { if (!live()) return; const t = ctx.currentTime; [38, 39, 44].forEach(n => tone(n, t, 1.7, .12, "sawtooth")); hiss(t, 1.1, .2, "bandpass", 200, 2400); },
  door() { if (live()) hiss(ctx.currentTime, .22, .22, "lowpass", 600, 90); },
  blow() { if (live()) hiss(ctx.currentTime, .9, .25, "bandpass", 1500, 250); },
  birthday() { // "Happy Birthday to You" (public domain melody) on a music box
    if (!live()) return; let at = ctx.currentTime + 1.1;
    [[67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2], [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2], [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2], [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 3]]
      .forEach(([n, len]) => { bell(n + 5, at, .13, Math.max(.6, len * .8)); if (len >= 1) tone(n - 19, at, len * .45, .035, "triangle"); at += len * .42; });
  },
  boom() { if (!live()) return; const t = ctx.currentTime; hiss(t, .7, .16, "lowpass", 900, 70); for (let i = 0; i < 9; i++) hiss(t + .12 + Math.random() * .6, .035, .045, "highpass", 3500, 5000); }
};
};

window.Celebration = (THREE, G, scene, camera, name, calm) => {
"use strict";
const dot = G.glow("rgba(255,255,255,1)", "rgba(255,255,255,.55)");
const points = (n, color, size) => {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, color, size, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false, blending: THREE.AdditiveBlending }));
  p.frustumCulled = false; p.renderOrder = 20; scene.add(p); return p;
};
const ratio = () => Math.min(devicePixelRatio, 2);
// fireworks
const COLORS = ["#ff8fb4", "#ff3b57", "#ffd48a", "#fff3ee", "#d89a74"];
const bursts = Array.from({ length: 9 }, (_, i) => ({ p: points(110, COLORS[i % 5], 7), v: new Float32Array(330), age: 9 }));
// the name, written in points of light
const c = document.createElement("canvas"); c.width = 600; c.height = 150; const g = c.getContext("2d");
g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; let size = 128; do { g.font = `700 ${size}px Fraunces, Georgia, serif`; size -= 4; } while (g.measureText(name.toUpperCase()).width > 560);
g.fillText(name.toUpperCase(), 300, 78);
const data = g.getImageData(0, 0, 600, 150).data, targets = [];
for (let y = 0; y < 150; y += 5) for (let x = 0; x < 600; x += 5) if (data[(y * 600 + x) * 4 + 3] > 128) targets.push([(x - 300) / 600, (75 - y) / 600]);
const letters = points(targets.length, "#ff4f86", 8), cores = new THREE.Points(letters.geometry, new THREE.PointsMaterial({ map: dot, color: "#fff6f8", sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false })), from = targets.map(() => [(Math.random() - .5) * 1.8, (Math.random() - .5) * 1.2]);
cores.frustumCulled = false; cores.renderOrder = 21; scene.add(cores);
// night falls while the fireworks play
const lamps = scene.children.filter(o => o.isHemisphereLight || o.isDirectionalLight).map(o => [o, o.intensity]), fog = scene.fog.color.clone(), dusk = new THREE.Color("#1c1026");
let night = 0;
const darken = v => { night = v; lamps.forEach(([o, i]) => o.intensity = i * (1 - v * .4)); scene.fog.color.copy(fog).lerp(dusk, v * .75); scene.userData.dome.material.uniforms.dim.value = 1 - v * .58; };
// petals bursting from the cake
const petalGeo = G.petalGeometry(.2, .15, .05);
const petals = Array.from({ length: calm ? 50 : 150 }, (_, i) => { const m = new THREE.Mesh(petalGeo, new THREE.MeshBasicMaterial({ color: ["#ff9fbe", "#d9203d", "#a8694a", "#3a2432"][i % 4], vertexColors: true, side: THREE.DoubleSide })); m.visible = false; m.userData.v = new THREE.Vector3(); scene.add(m); return m; });
let age = -1, wait = 0, shot = 0;
const v = new THREE.Vector3();
const view = (sx, sy, d) => { const t = Math.tan(camera.fov * Math.PI / 360); return v.set((sx - .5) * 2 * d * t * camera.aspect, (.5 - sy) * 2 * d * t, -d).applyMatrix4(camera.matrixWorld); };
function burst(onBoom) {
  const b = bursts[shot++ % bursts.length], tall = camera.aspect < 1, d = 22, span = 2 * d * Math.tan(camera.fov * Math.PI / 360);
  const o = view(.14 + Math.random() * .72, .12 + Math.random() * .26, d), pos = b.p.geometry.attributes.position, reach = span * (tall ? .085 : .17);
  for (let i = 0; i < 110; i++) { pos.setXYZ(i, o.x, o.y, o.z); const u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = reach * (i % 3 ? 1 : .6) * (.85 + Math.random() * .3), r = Math.sqrt(1 - u * u); b.v.set([Math.cos(a) * r * s * 1.9, u * s * 1.9, Math.sin(a) * r * s * 1.9], i * 3); }
  b.age = 0; onBoom();
}
return {
  start() { age = 0; wait = .5; petals.forEach(p => { p.visible = true; p.position.set(0, 2.5, 0); const a = Math.random() * 6.283, s = .6 + Math.random() * 2.6; p.userData.v.set(Math.cos(a) * s, 1.5 + Math.random() * 4, Math.sin(a) * s); p.rotation.set(Math.random() * 6, Math.random() * 6, 0); }); },
  stop() { age = -1; darken(0); letters.material.opacity = cores.material.opacity = 0; bursts.forEach(b => { b.age = 9; b.p.material.opacity = 0; }); petals.forEach(p => p.visible = false); },
  update(dt, final, onBoom) {
    if (age < 0) return;
    age += dt; wait -= dt; if (night < 1) darken(Math.min(1, night + dt * .6));
    if (wait <= 0) { burst(onBoom); wait = (calm ? 2.2 : final ? 1.3 : .55) * (.7 + Math.random() * .6); }
    camera.updateMatrixWorld();
    bursts.forEach(b => { if (b.age > 2.2) { b.p.material.opacity = 0; return; } b.age += dt; const pos = b.p.geometry.attributes.position, drag = Math.exp(-dt * 1.9);
      for (let i = 0; i < 110; i++) { const j = i * 3; b.v[j] *= drag; b.v[j + 1] = b.v[j + 1] * drag - dt * 1.5; b.v[j + 2] *= drag; pos.setXYZ(i, pos.getX(i) + b.v[j] * dt, pos.getY(i) + b.v[j + 1] * dt, pos.getZ(i) + b.v[j + 2] * dt); }
      pos.needsUpdate = true; b.p.material.size = 7 * ratio(); b.p.material.opacity = Math.max(0, 1 - b.age / 2.2) * (final ? .75 : 1); });
    const k = Math.max(0, Math.min(1, (age - 1.4) / 1.8)), e = 1 - Math.pow(1 - k, 3), tall = camera.aspect < 1;
    if (k > 0) {
      const d = 16, wide = tall ? .94 : Math.min(.62, .95 / camera.aspect), cy = final ? (tall ? .085 : .105) : .24, pos = letters.geometry.attributes.position;
      targets.forEach((p, i) => { const x = from[i][0] * (1 - e) + p[0] * wide * e, y = from[i][1] * (1 - e); const q = view(.5 + x, cy - p[1] * wide * camera.aspect * e + y, d); pos.setXYZ(i, q.x, q.y, q.z); });
      pos.needsUpdate = true; const px = Math.max(3.2, innerWidth * wide / 105) * ratio() * (final && !tall ? .72 : 1); letters.material.size = px * 2.3; cores.material.size = px * 1.15; cores.material.opacity = Math.min(1, k * 1.4); letters.material.opacity = cores.material.opacity * (calm ? .6 : .55 + Math.sin(age * 5) * .12);
    }
    petals.forEach(p => { if (!p.visible) return; const u = p.userData.v; u.y -= dt * 3.2; u.multiplyScalar(Math.exp(-dt * .9)); p.position.addScaledVector(u, dt); p.rotation.x += dt * 3; p.rotation.z += dt * 2; if (p.position.y < .03) p.visible = false; });
  } };
};
