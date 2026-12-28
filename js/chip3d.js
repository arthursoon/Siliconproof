// SiliconProof: interactive 3D wafer and BGA package (Platform hero).
// three.js comes from the import map in index.html. If it cannot load, or WebGL is
// missing, the still image already in the page simply stays visible.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const canvas = document.getElementById("sp-3d-chip");
const stage = canvas && canvas.closest("[data-stage]");
const probe = document.createElement("canvas").getContext("webgl2");
if (stage && probe) {
  const lose = probe.getExtension("WEBGL_lose_context");
  if (lose) lose.loseContext();
  // Wait for the page fonts, because the package markings are drawn with them.
  const fonts = document.fonts ? Promise.all([document.fonts.load('700 40px "Plus Jakarta Sans"'), document.fonts.load('500 40px "JetBrains Mono"')]) : Promise.resolve();
  Promise.race([fonts.catch(() => {}), new Promise((r) => setTimeout(r, 1500))]).then(() => {
    try { start(); } catch (e) { delete stage.dataset.gl; }     // the still stays
  });
}

function start() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const STATUS = { Verified: 0x10B981, Rejected: 0xF43F5E, Unknown: 0xF59E0B };
  const ACCENT = new THREE.Color(0x10B981), CRIMSON = new THREE.Color(0xF43F5E);
  const REPORT_HASH = window.POC_DATA ? window.POC_DATA.reportSha256.slice(2) : "0".repeat(64);
  const GOLD = 0xE8B65A;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 60);
  const rig = new THREE.Group();            // everything the visitor orbits
  scene.add(rig);

  /* ---- Studio lighting: soft boxes baked into an environment map ---------------- */
  {
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x04060C);
    const box = (w, h, x, y, z, color, power) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
    };
    box(7, 2.2, 0, 8, -5, 0xffffff, 4.6);      // overhead strip, behind
    box(2, 7, -9, 4, 1, 0xBFD4FF, 5);        // cool left wall
    box(1.4, 6, 9, 3, -2, 0xFFE2B8, 4);      // warm right edge
    box(9, 1.6, 0, 3, 9, 0x4ADEB0, 1.4);     // green front fill
    box(16, 3, 0, 2.6, -10, 0x9DB8F5, 1.3);  // horizon, for low viewing angles
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(studio, .03).texture;
    pmrem.dispose();
  }
  const key = new THREE.SpotLight(0xffffff, 130, 30, .42, .7);
  key.position.set(-3.5, 9, 3.5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -.0004;
  scene.add(key);
  const glowLight = new THREE.PointLight(STATUS.Verified, .8, 4.5, 1.2);
  glowLight.position.set(0, .12, 0); rig.add(glowLight);

  /* ---- 300 mm wafer: every map is drawn, so nothing has to download -------------- */
  const R = 3, S = 2048, PX = S / (2 * R);
  function sheet(fill) {
    const c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d"); g.fillStyle = fill; g.fillRect(0, 0, S, S);
    return [c, g];
  }
  function texture(c, srgb) {
    const t = new THREE.CanvasTexture(c);
    t.repeat.set(1 / (2 * R), 1 / (2 * R)); t.offset.set(.5, .5);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const [colorC, cg] = sheet("#3E4860");
  const [surfC, sg] = sheet("rgb(0,70,255)");      // green: roughness, blue: metalness
  const [filmC, fg] = sheet("rgb(0,150,0)");        // green: thin-film thickness
  const DIE = 66, Z = DIE / 92, GAP = 5, N = Math.ceil(S / DIE / 2);
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const x = S / 2 + (i - .5) * DIE, y = S / 2 + (j - .5) * DIE, w = DIE - GAP;
    const far = Math.max(...[[x, y], [x + w, y], [x, y + w], [x + w, y + w]].map(([a, b]) => Math.hypot(a - S / 2, b - S / 2)));
    if (far > S / 2 - 26) continue;                 // no partial dies at the edge
    const film = 255 * (.5 + .5 * Math.sin(Math.hypot(i + 5, j - 4) * .3)) * .8 + rand() * 14;
    fg.fillStyle = `rgb(0,${film | 0},0)`; fg.fillRect(x, y, w, w);
    cg.fillStyle = "#98A4BD"; cg.fillRect(x, y, w, w);
    sg.fillStyle = "rgb(0,46,255)"; sg.fillRect(x, y, w, w);
    const block = (bx, by, bw, bh, col, rough) => {
      cg.fillStyle = col; cg.fillRect(x + bx * Z, y + by * Z, bw * Z, bh * Z);
      sg.fillStyle = `rgb(0,${rough},255)`; sg.fillRect(x + bx * Z, y + by * Z, bw * Z, bh * Z);
    };
    // Floorplan: cache arrays, two cores, an I/O ring and a copper power grid.
    for (let k = 0; k < 4; k++) block(8, 9 + k * 9, 34, 6, "#5D6C90", 96);
    block(48, 9, 30, 15, "#B9A27A", 60); block(48, 29, 30, 15, "#7C8DB4", 82);
    block(8, 50, 16, 28, "#7082AB", 90); block(29, 50, 22, 28, "#C2CBDD", 40); block(56, 50, 22, 28, "#66769C", 96);
    cg.fillStyle = "rgba(20,26,42,.5)";
    for (let k = 0; k < 8; k++) { cg.fillRect(x + (10 + k * 4) * Z, y + 9 * Z, 1, 33 * Z); cg.fillRect(x + (57 + k * 2.6) * Z, y + 52 * Z, 1, 24 * Z); }
    cg.strokeStyle = "rgba(214,160,92,.75)"; cg.lineWidth = 1.5; cg.strokeRect(x + 3.5, y + 3.5, w - 7, w - 7);
  }

  // Gold interconnect fanning out from under the package, routed at 45 degrees.
  const routes = [];
  for (let side = 0; side < 4; side++) for (let k = 0; k < 9; k++) {
    const u = (k - 4) * .2, reach = 1.75 + ((k * 5) % 4) * .24, bend = u * .75;
    const pts = [[u, .8], [u, 1.12], [u + bend, 1.12 + Math.abs(bend)], [u + bend, reach + Math.abs(bend) * .5]];
    const a = side * Math.PI / 2;
    routes.push(pts.map(([p, q]) => [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a)]));
  }
  const draw = (g, style, width, end) => {
    g.strokeStyle = g.fillStyle = style; g.lineWidth = width; g.lineJoin = "round";
    routes.forEach((r) => {
      g.beginPath(); r.forEach(([x, z], i) => g[i ? "lineTo" : "moveTo"](S / 2 + x * PX, S / 2 + z * PX)); g.stroke();
      const [x, z] = r[r.length - 1]; g.beginPath(); g.arc(S / 2 + x * PX, S / 2 + z * PX, end, 0, 7); g.fill();
    });
  };
  draw(cg, "#1B2232", 15, 16); draw(cg, "#F2BE63", 7, 11);
  draw(sg, "rgb(0,40,255)", 9, 12); draw(fg, "rgb(0,0,0)", 15, 16);

  const outline = new THREE.Shape();
  outline.absarc(0, 0, R - .02, -Math.PI / 2 + .02, Math.PI * 1.5 - .02, false);
  outline.lineTo(0, -R + .11);                       // orientation notch
  const waferGeo = new THREE.ExtrudeGeometry(outline, { depth: .045, bevelEnabled: true, bevelSize: .02, bevelThickness: .018, bevelSegments: 3, curveSegments: 160 });
  const surf = texture(surfC), film = texture(filmC);
  const wafer = new THREE.Mesh(waferGeo, [
    new THREE.MeshPhysicalMaterial({ map: texture(colorC, true), metalness: 1, roughness: 1, roughnessMap: surf, metalnessMap: surf, envMapIntensity: 1.15,
      iridescence: .55, iridescenceIOR: 1.55, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 520, iridescenceThicknessMap: film }),
    new THREE.MeshPhysicalMaterial({ color: 0x8E9AB2, metalness: 1, roughness: .2 })
  ]);
  wafer.rotation.x = -Math.PI / 2; wafer.position.y = -.45; wafer.receiveShadow = true;
  const waferSpin = new THREE.Group(); waferSpin.add(wafer); rig.add(waferSpin);

  // Signal pulses travelling along the traces.
  const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9FF0D2 }), routes.length);
  waferSpin.add(pulses);

  /* ---- BGA package ------------------------------------------------------------------- */
  const chip = new THREE.Group(); rig.add(chip);
  const add = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; chip.add(m); return m; };
  add(new RoundedBoxGeometry(2.1, .1, 2.1, 4, .035), new THREE.MeshPhysicalMaterial({ color: 0x0C1A2E, roughness: .42, metalness: .1, clearcoat: .7, clearcoatRoughness: .25 }), 0);
  add(new RoundedBoxGeometry(1.58, .2, 1.58, 6, .045), new THREE.MeshPhysicalMaterial({ color: 0x0A0C13, roughness: .34, metalness: .25, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1.2 }), .15);
  const goldMat = new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: .2, clearcoat: .4 });
  const obj = new THREE.Object3D(), PINS = 20;
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .114, .15), goldMat, PINS * 4);
  for (let s = 0, n = 0; s < 4; s++) for (let k = 0; k < PINS; k++, n++) {
    const u = (k - (PINS - 1) / 2) * .094, a = s * Math.PI / 2;
    obj.position.set(u * Math.cos(a) + .985 * Math.sin(a), 0, -u * Math.sin(a) + .985 * Math.cos(a));
    obj.rotation.set(0, a, 0); obj.updateMatrix(); pins.setMatrixAt(n, obj.matrix);
  }
  chip.add(pins);
  const BALLS = 13, balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 14, 10), goldMat, BALLS * BALLS);
  for (let i = 0; i < BALLS * BALLS; i++) {
    obj.position.set((i % BALLS - 6) * .145, -.085, (Math.floor(i / BALLS) - 6) * .145);
    obj.rotation.set(0, 0, 0); obj.updateMatrix(); balls.setMatrixAt(i, obj.matrix);
  }
  chip.add(balls);

  // Laser marking on the lid; the lot ID changes with the selector.
  const markC = document.createElement("canvas"); markC.width = markC.height = 1024;
  const markT = new THREE.CanvasTexture(markC); markT.colorSpace = THREE.SRGBColorSpace; markT.anisotropy = 8;
  const mark = add(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshStandardMaterial({ map: markT, transparent: true, roughness: .5, metalness: .3, emissive: 0xffffff, emissiveMap: markT, emissiveIntensity: .32 }), .2525);
  mark.rotation.x = -Math.PI / 2; mark.castShadow = false;
  function engrave(lot, color) {
    const g = markC.getContext("2d"); g.clearRect(0, 0, 1024, 1024);
    g.textAlign = "center"; g.fillStyle = "#E8EDF7";
    g.lineWidth = 11; g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#E8EDF7";
    g.strokeRect(447, 216, 130, 130); g.beginPath(); g.moveTo(482, 284); g.lineTo(505, 307); g.lineTo(546, 258); g.stroke();
    for (const d of [482, 542]) { g.beginPath(); for (const [a, b] of [[190, 212], [350, 372]]) { g.moveTo(d, a); g.lineTo(d, b); } for (const [a, b] of [[421, 443], [581, 603]]) { g.moveTo(a, d - 231); g.lineTo(b, d - 231); } g.stroke(); }
    g.font = '700 104px "Plus Jakarta Sans", sans-serif'; g.fillText("SILICONPROOF", 512, 535, 860);
    g.font = '500 50px "JetBrains Mono", monospace'; g.fillStyle = "#A9B6CF"; g.fillText("AS6171 · SHA-256", 512, 625);
    g.fillStyle = color; g.font = '500 58px "JetBrains Mono", monospace'; g.fillText(lot, 512, 790, 800);
    g.beginPath(); g.arc(95, 929, 26, 0, 7); g.fillStyle = "#A9B6CF"; g.fill();   // pin 1
    markT.needsUpdate = true;
  }

  /* ---- Status ring and cryptographic orbits ------------------------------------------- */
  const flat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, depthWrite: false });
  const ringMat = flat(STATUS.Verified);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.62, .016, 10, 180), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = -.02; rig.add(ring);
  const haloC = document.createElement("canvas"); haloC.width = haloC.height = 512;
  { const g = haloC.getContext("2d"), r = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    [[.0, 0], [.55, .1], [.735, .55], [.8, .14], [1, 0]].forEach(([p, a]) => r.addColorStop(p, `rgba(255,255,255,${a})`)); g.fillStyle = r; g.fillRect(0, 0, 512, 512); }
  const haloMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(haloC), color: STATUS.Verified, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), haloMat); halo.rotation.x = -Math.PI / 2; halo.position.y = -.03; rig.add(halo);

  // Orbit 1: 64 ticks, one per hex digit of the report's SHA-256. Height is the digit.
  const orbitMat = flat(0x34D399, .9), orbitA = new THREE.Group(), orbitB = new THREE.Group();
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(.022, 1, .022), orbitMat, 64);
  for (let i = 0; i < 64; i++) {
    const a = i / 64 * Math.PI * 2, h = .04 + parseInt(REPORT_HASH[i], 16) / 15 * .26;
    obj.position.set(Math.cos(a) * 2.22, h / 2, Math.sin(a) * 2.22); obj.rotation.set(0, -a, 0); obj.scale.set(1, h, 1); obj.updateMatrix(); ticks.setMatrixAt(i, obj.matrix);
  }
  obj.scale.set(1, 1, 1);
  const thin = (r, o) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .006, 6, 200), flat(0x34D399, o)); m.rotation.x = Math.PI / 2; return m; };
  orbitA.add(ticks, thin(2.22, .6));
  // Orbit 2: eight nodes, one per recorded Sepolia transaction. Three are blocked attacks.
  const track = thin(2.62, .35); orbitB.add(track);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, m = new THREE.Mesh(new THREE.OctahedronGeometry(.055), flat(i < 5 ? 0x9FF0D2 : 0xF43F5E));
    m.position.set(Math.cos(a) * 2.62, 0, Math.sin(a) * 2.62); orbitB.add(m);
  }
  orbitA.position.y = .12; orbitA.rotation.x = .1; orbitB.position.y = .2; orbitB.rotation.set(-.3, 0, .24);
  rig.add(orbitA, orbitB);
  const spinA = new THREE.Vector3(0, 1, 0);

  /* ---- Lot selector sync --------------------------------------------------------------- */
  const target = new THREE.Color(STATUS.Verified), orbitTarget = ACCENT.clone().lerp(new THREE.Color(0xffffff), .15);
  function setLot(d) {
    const hex = STATUS[d.status] || STATUS.Unknown;
    target.setHex(hex); orbitTarget.copy(d.status === "Rejected" ? CRIMSON : ACCENT);
    engrave(d.id, "#" + new THREE.Color(hex).getHexString());
    canvas.setAttribute("aria-label", "3D silicon wafer and chip package. " + d.id + ": " + d.status + ". Drag or use the arrow keys to rotate.");
    stage.dataset.lotStatus = d.status;
    if (reduced.matches) { settle(); request(); }
  }
  document.addEventListener("sp-lot", (e) => setLot(e.detail));

  /* ---- Orbit, tilt and inertia ------------------------------------------------------------ */
  const HOME = { yaw: -.62, pitch: .68 };
  const view = { ...HOME }, goal = { ...HOME }, tilt = { x: 0, y: 0 }, tiltGoal = { x: 0, y: 0 };
  let drag = null;
  const clampPitch = (p) => Math.min(1.08, Math.max(.36, p));
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); stage.classList.add("is-dragging"); });
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    if (drag) {
      goal.yaw += (e.clientX - drag.x) * .0085;
      goal.pitch = clampPitch(goal.pitch + (e.clientY - drag.y) * .006);
      drag = { x: e.clientX, y: e.clientY };
    } else if (e.pointerType === "mouse" && !reduced.matches) {
      tiltGoal.x = (e.clientX - r.left) / r.width - .5; tiltGoal.y = (e.clientY - r.top) / r.height - .5;
    }
    request();
  });
  const drop = () => { drag = null; stage.classList.remove("is-dragging"); };
  canvas.addEventListener("pointerup", drop); canvas.addEventListener("pointercancel", drop);
  canvas.addEventListener("pointerleave", () => { tiltGoal.x = tiltGoal.y = 0; });
  canvas.addEventListener("dblclick", () => { Object.assign(goal, HOME); request(); });
  canvas.addEventListener("keydown", (e) => {
    const k = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key];
    if (!k) return;
    e.preventDefault(); goal.yaw += k[0]; goal.pitch = clampPitch(goal.pitch + k[1]); request();
  });

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.userData.dist = 10.3 * Math.max(1, 1.18 / camera.aspect);
    camera.updateProjectionMatrix(); request();
  }

  let quality = 2, time = 0, last = 0, slow = 0, visible = true, queued = false;
  function settle() { Object.assign(view, goal); ringMat.color.copy(target); orbitMat.color.copy(orbitTarget); }
  function frame(now) {
    queued = false;
    try { draw3d(now); } catch (e) { visible = false; delete stage.dataset.gl; }
  }
  function draw3d(now) {
    const raw = last ? (now - last) / 1000 : .016, dt = Math.min(.05, raw); last = now;
    if (reduced.matches) settle(); else {
      time += dt;
      // Drop the pixel ratio on slow devices rather than dropping frames.
      slow = raw > .036 && raw < .5 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 24 && quality > 1) { quality = quality > 1.5 ? 1.5 : 1; slow = 0; resize(); }
    }
    const k = 1 - Math.pow(.0012, dt);
    view.yaw += (goal.yaw - view.yaw) * k; view.pitch += (goal.pitch - view.pitch) * k;
    tilt.x += (tiltGoal.x - tilt.x) * k * .7; tilt.y += (tiltGoal.y - tilt.y) * k * .7;
    ringMat.color.lerp(target, k); orbitMat.color.lerp(orbitTarget, k);
    haloMat.color.copy(ringMat.color); glowLight.color.copy(ringMat.color);
    haloMat.opacity = .75 + .25 * Math.sin(time * 2.1);

    const p = view.pitch + tilt.y * .16, d = camera.userData.dist;
    camera.position.set(0, Math.sin(p) * d, Math.cos(p) * d); camera.lookAt(0, -.3, 0);
    rig.rotation.y = view.yaw + tilt.x * .3;
    waferSpin.rotation.y = time * .035;
    chip.position.y = .52 + Math.sin(time * 1.1) * .05;
    chip.rotation.set(tilt.y * .3 + Math.sin(time * .8) * .018, 0, -tilt.x * .3 + Math.cos(time * .7) * .018);
    ring.position.y = chip.position.y - .05; halo.position.y = chip.position.y - .07;
    ticks.rotation.y = time * .12; track.parent.rotateOnAxis(spinA, dt * .16 * (reduced.matches ? 0 : 1));
    routes.forEach((r, i) => {
      const t = ((time * .32 + i * .37) % 1) * 3, s = Math.min(2, Math.floor(t)), f = t - s;
      obj.position.set(r[s][0] + (r[s + 1][0] - r[s][0]) * f, -.375, r[s][1] + (r[s + 1][1] - r[s][1]) * f);
      obj.rotation.set(0, 0, 0); obj.updateMatrix(); pulses.setMatrixAt(i, obj.matrix);
    });
    pulses.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
    if (stage.dataset.gl !== "ready") stage.dataset.gl = "ready";
    if (!reduced.matches) request();
  }
  function request() {
    if (queued || !visible || document.hidden) return;
    queued = true; requestAnimationFrame(frame);
  }
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; last = 0; request(); }).observe(stage);
  document.addEventListener("visibilitychange", () => { last = 0; request(); });
  new ResizeObserver(resize).observe(stage);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); visible = false; delete stage.dataset.gl; });

  setLot(window.SP_LOT || { id: "LOT-A7", status: "Verified" });
  resize();
}
