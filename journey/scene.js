// The LOT-A7 journey as a film. The lot is a full chip package on the party that holds it;
// the camera flies to each step. A package moves only when custody moves on-chain.
const stage = document.querySelector("[data-stage]");
const canvas = stage.querySelector("canvas");
const fail = () => { stage.classList.remove("is-ready"); stage.classList.add("is-failed"); };

try {
  const [THREE, box, composer, render, bloom, output] = await Promise.all([
    import("three"),
    import("three/addons/geometries/RoundedBoxGeometry.js"),
    import("three/addons/postprocessing/EffectComposer.js"),
    import("three/addons/postprocessing/RenderPass.js"),
    import("three/addons/postprocessing/UnrealBloomPass.js"),
    import("three/addons/postprocessing/OutputPass.js")
  ]);
  const { mergeGeometries } = await import("three/addons/utils/BufferGeometryUtils.js");
  const { createTray } = await import("./story3d.js?v=2");
  const { createGlobe } = await import("./globe.js?v=2");
  if (document.fonts) await Promise.race([Promise.all([document.fonts.load('700 40px "Plus Jakarta Sans"'), document.fonts.load('500 40px "JetBrains Mono"')]).catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  start(THREE, { ...box, ...composer, ...render, ...bloom, ...output, createGlobe, createTray, merge: mergeGeometries });
} catch (e) { console.warn("SiliconProof: 3D view unavailable", e); fail(); }

function start(THREE, X) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const small = matchMedia("(max-width: 760px)").matches;
  const GREEN = new THREE.Color(0x10B981), MINT = new THREE.Color(0x9FF0D2), AMBER = new THREE.Color(0xF5A524), RED = new THREE.Color(0xF43F5E), IDLE = new THREE.Color(0x2C3A5C);
  const HASH = (window.POC_DATA ? window.POC_DATA.reportSha256 : "0x" + "0".repeat(64)).slice(2);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03050B);
  scene.fog = new THREE.FogExp2(0x03050B, .022);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 200);

  { // Soft studio boxes, baked into the reflections: what makes metal look like metal.
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x04060C);
    const panel = (w, h, x, y, z, color, power) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
    };
    panel(7, 2.2, 0, 8, -5, 0xffffff, 4.6); panel(2, 7, -9, 4, 1, 0xBFD4FF, 5); panel(1.4, 6, 9, 3, -2, 0xFFE2B8, 4); panel(9, 1.6, 0, 3, 9, 0x4ADEB0, 1.4); panel(16, 3, 0, 2.6, -10, 0x9DB8F5, 1.3);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(studio, .03).texture;
    pmrem.dispose();
  }
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(-7, 14, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 40 });
  sun.shadow.bias = -.0004; sun.shadow.radius = 5;
  scene.add(sun);
  const rimLight = new THREE.DirectionalLight(0x6E8CFF, .9); rimLight.position.set(8, 3, -9); scene.add(rimLight);

  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, toneMapped: false, depthWrite: false });
  const additive = (color, opacity = 1) => Object.assign(flat(color, opacity), { blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: .25, ...o });
  const rounded = (w, h, d, r) => new X.RoundedBoxGeometry(w, h, d, 4, r);
  const canvas2d = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
  const texture = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  const obj = new THREE.Object3D();
  const gold = phys(0xE8B65A, { roughness: .18, clearcoat: .5 }), steel = phys(0x8D9BB8, { roughness: .28 }), graphite = phys(0x1A2033, { roughness: .4, clearcoat: .6 });

  /* ---- A 300 mm wafer, drawn once and shared by the four platforms ---- */
  const R = 3, S = small ? 1024 : 2048, K = S / 2048;
  const sheet = (fill) => { const [c, g] = canvas2d(S); g.scale(K, K); g.fillStyle = fill; g.fillRect(0, 0, 2048, 2048); return [c, g]; };
  const [colorC, cg] = sheet("#343D55"), [surfC, sg] = sheet("rgb(0,70,255)"), [filmC, fg] = sheet("rgb(0,150,0)");
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const DIE = 66, Z = DIE / 92, N = Math.ceil(1024 / DIE);
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const x = 1024 + (i - .5) * DIE, y = 1024 + (j - .5) * DIE, w = DIE - 5;
    if (Math.max(...[[x, y], [x + w, y], [x, y + w], [x + w, y + w]].map(([a, b]) => Math.hypot(a - 1024, b - 1024))) > 998) continue;
    const film = 255 * (.5 + .5 * Math.sin(Math.hypot(i + 5, j - 4) * .3)) * .8 + rand() * 14;
    fg.fillStyle = `rgb(0,${film | 0},0)`; fg.fillRect(x, y, w, w);
    cg.fillStyle = "#93A0BA"; cg.fillRect(x, y, w, w);
    sg.fillStyle = "rgb(0,46,255)"; sg.fillRect(x, y, w, w);
    const block = (bx, by, bw, bh, col, rough) => {
      cg.fillStyle = col; cg.fillRect(x + bx * Z, y + by * Z, bw * Z, bh * Z);
      sg.fillStyle = `rgb(0,${rough},255)`; sg.fillRect(x + bx * Z, y + by * Z, bw * Z, bh * Z);
    };
    for (let k = 0; k < 4; k++) block(8, 9 + k * 9, 34, 6, "#56658A", 96);
    block(48, 9, 30, 15, "#B9A27A", 60); block(48, 29, 30, 15, "#7C8DB4", 82);
    block(8, 50, 16, 28, "#7082AB", 90); block(29, 50, 22, 28, "#BEC7DA", 40); block(56, 50, 22, 28, "#60709A", 96);
    cg.strokeStyle = "rgba(214,160,92,.75)"; cg.lineWidth = 1.5; cg.strokeRect(x + 3.5, y + 3.5, w - 7, w - 7);
  }
  // Gold interconnect fanning out from under the package.
  const routes = [];
  for (let side = 0; side < 4; side++) for (let k = 0; k < 9; k++) {
    const u = (k - 4) * .2, reach = 1.75 + ((k * 5) % 4) * .24, bend = u * .75, a = side * Math.PI / 2;
    routes.push([[u, .8], [u, 1.12], [u + bend, 1.12 + Math.abs(bend)], [u + bend, reach + Math.abs(bend) * .5]].map(([p, q]) => [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a)]));
  }
  const PX = 2048 / (2 * R);
  const trace = (g, style, width, end) => {
    g.strokeStyle = g.fillStyle = style; g.lineWidth = width; g.lineJoin = "round";
    routes.forEach((r) => {
      g.beginPath(); r.forEach(([x, z], i) => g[i ? "lineTo" : "moveTo"](1024 + x * PX, 1024 + z * PX)); g.stroke();
      const [x, z] = r[r.length - 1]; g.beginPath(); g.arc(1024 + x * PX, 1024 + z * PX, end, 0, 7); g.fill();
    });
  };
  trace(cg, "#1B2232", 15, 16); trace(cg, "#F2BE63", 7, 11); trace(sg, "rgb(0,40,255)", 9, 12); trace(fg, "rgb(0,0,0)", 15, 16);
  const mapped = (c, srgb) => { const t = texture(c, srgb); t.repeat.set(1 / (2 * R), 1 / (2 * R)); t.offset.set(.5, .5); return t; };
  const outline = new THREE.Shape();
  outline.absarc(0, 0, R - .02, -Math.PI / 2 + .02, Math.PI * 1.5 - .02, false);
  outline.lineTo(0, -R + .11);
  const waferGeo = new THREE.ExtrudeGeometry(outline, { depth: .045, bevelEnabled: true, bevelSize: .02, bevelThickness: .018, bevelSegments: 3, curveSegments: 160 });
  const surf = mapped(surfC, false);
  const waferMat = [new THREE.MeshPhysicalMaterial({ map: mapped(colorC, true), metalness: 1, roughness: 1.25, roughnessMap: surf, metalnessMap: surf, envMapIntensity: .75,
    iridescence: .6, iridescenceIOR: 1.55, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 520, iridescenceThicknessMap: mapped(filmC, false) }), steel];

  const [glowC, gg] = canvas2d(512);
  { const g = gg.createRadialGradient(256, 256, 0, 256, 256, 256);
    [[0, .0], [.5, .06], [.72, .5], [.8, .12], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); gg.fillStyle = g; gg.fillRect(0, 0, 512, 512); }
  const glowMap = texture(glowC);
  const [dotC, dg] = canvas2d(64);
  { const g = dg.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "#fff"); g.addColorStop(.35, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)"); dg.fillStyle = g; dg.fillRect(0, 0, 64, 64); }
  const dotMap = texture(dotC);

  /* ---- The four platforms ---- */
  const AT = { distributor: V(-6.6, 0, 0), lab: V(0, 0, -6.2), broker: V(6.6, 0, 0), buyer: V(0, 0, 6.2) };
  const platforms = {};
  const pulseGeo = new THREE.SphereGeometry(.028, 8, 6);
  for (const [name, p] of Object.entries(AT)) {
    const g = new THREE.Group(); g.position.copy(p); scene.add(g);
    const wafer = mesh(waferGeo, waferMat, 0, -.45, 0, g); wafer.rotation.x = -Math.PI / 2; wafer.receiveShadow = true;
    mesh(new THREE.CylinderGeometry(3.12, 3.3, .34, 120), graphite, 0, -.66, 0, g).receiveShadow = true;
    mesh(new THREE.TorusGeometry(3.14, .03, 8, 180), gold, 0, -.5, 0, g).rotation.x = Math.PI / 2;
    const rim = mesh(new THREE.TorusGeometry(3.24, .014, 8, 200), flat(IDLE), 0, -.55, 0, g); rim.rotation.x = Math.PI / 2;
    const under = mesh(new THREE.PlaneGeometry(10.5, 10.5), additive(IDLE, .5), 0, -.86, 0, g); under.material.map = glowMap; under.rotation.x = -Math.PI / 2;
    const pulses = new THREE.InstancedMesh(pulseGeo, flat(MINT), routes.length); pulses.position.y = -.37; g.add(pulses);
    platforms[name] = { g, rim, under, pulses };

    // Something on the far side of each platform that says who it is.
    const prop = new THREE.Group(), dir = p.clone().normalize();
    prop.position.copy(dir).multiplyScalar(2.45); prop.position.y = -.42; prop.rotation.y = Math.atan2(-dir.x, -dir.z); g.add(prop);
    const add = (geo, mat, x, y, z) => { const m = mesh(geo, mat, x, y, z, prop); m.castShadow = true; return m; };
    const light = (w, h, d, x, y, z, color = GREEN) => mesh(rounded(w, h, d, Math.min(w, h, d) / 3), flat(color), x, y, z, prop);
    if (name === "distributor" || name === "broker") {
      const reel = (x, y, r) => {
        for (const dz of [-.13, .13]) {
          add(new THREE.TorusGeometry(r, .035, 10, 64), steel, x, y, dz);
          add(new THREE.TorusGeometry(r * .36, .028, 8, 40), steel, x, y, dz);
          for (let k = 0; k < 6; k++) { const s = add(new THREE.BoxGeometry(r * 1.32, .045, .03), steel, x, y, dz); s.rotation.z = k * Math.PI / 6; }
        }
        add(new THREE.CylinderGeometry(r * .78, r * .78, .2, 48), graphite, x, y, 0).rotation.x = Math.PI / 2;
        add(new THREE.TorusGeometry(r * .79, .025, 8, 64), gold, x, y, 0);
        light(.09, .09, .34, x, y, 0);
      };
      if (name === "distributor") { reel(-.72, .66, .6); reel(.72, .66, .6); reel(0, .46, .4); }
      else {
        for (const [x, y] of [[-.62, .2], [.12, .2], [-.25, .6]]) { add(rounded(.68, .36, .62, .05), graphite, x, y, 0); add(rounded(.7, .04, .64, .02), steel, x, y + .19, 0); light(.3, .025, .02, x, y, .32); }
        reel(.9, .55, .48);
      }
    }
    if (name === "lab") {
      for (const x of [-1.25, 1.25]) { add(rounded(.26, 2.1, .34, .08), steel, x, 1.05, 0); add(rounded(.42, .12, .5, .04), graphite, x, .06, 0); for (let k = 0; k < 6; k++) light(.05, .12, .02, x, .4 + k * .25, .18); }
      add(rounded(2.8, .3, .42, .09), graphite, 0, 2.15, 0); add(rounded(2.3, .06, .46, .02), gold, 0, 2.3, 0); light(1.9, .04, .06, 0, 1.99, .12);
      add(new THREE.CylinderGeometry(.22, .3, .3, 32), steel, 0, 1.86, .1); add(new THREE.TorusGeometry(.2, .025, 8, 40), flat(GREEN), 0, 1.69, .1).rotation.x = Math.PI / 2;
    }
    if (name === "buyer") {
      add(rounded(2.6, .09, 1.15, .03), phys(0x0C3A2C, { metalness: .3, roughness: .45, clearcoat: 1 }), 0, .1, 0);
      add(rounded(.78, .14, .78, .04), graphite, -.6, .21, 0); add(rounded(.5, .05, .5, .02), gold, -.6, .29, 0);
      for (const [x, z, w] of [[.25, -.22, .42], [.85, .2, .34], [.3, .3, .22]]) { add(rounded(w, .12, w, .02), graphite, x, .2, z); }
      for (let k = 0; k < 14; k++) add(rounded(.07, .06, .12, .01), k % 3 ? steel : gold, -1.15 + k * .175, .17, -.48);
      for (let k = 0; k < 20; k++) add(new THREE.BoxGeometry(.06, .02, .16), gold, -1.1 + k * .115, .1, .62);
      light(.08, .05, .08, 1.15, .17, -.2);
    }
  }

  /* ---- Lanes between platforms, floor grid, dust ---- */
  const route = (a, b, lift, y = .5) => new THREE.QuadraticBezierCurve3(a.clone().setY(y), a.clone().add(b).multiplyScalar(.5).setY(lift), b.clone().setY(y));
  for (const [a, b] of [["distributor", "lab"], ["distributor", "broker"], ["broker", "buyer"], ["distributor", "buyer"], ["lab", "broker"]]) {
    const from = AT[a].clone().lerp(AT[b], 3.4 / AT[a].distanceTo(AT[b])), to = AT[b].clone().lerp(AT[a], 3.4 / AT[a].distanceTo(AT[b]));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from.setY(-.6), to.setY(-.6)]), new THREE.LineBasicMaterial({ color: 0x2A4A6A, transparent: true, opacity: .7 }));
    scene.add(line);
  }
  const grid = new THREE.GridHelper(120, 90, 0x16213A, 0x0C1324); grid.position.y = -1.3; scene.add(grid);
  const dust = new THREE.BufferGeometry(), motes = [];
  for (let i = 0; i < (small ? 300 : 800); i++) motes.push((rand() - .5) * 40, rand() * 12 - 1, (rand() - .5) * 40);
  dust.setAttribute("position", new THREE.Float32BufferAttribute(motes, 3));
  const dustPoints = new THREE.Points(dust, new THREE.PointsMaterial({ color: 0x8FB8FF, size: .07, map: dotMap, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dustPoints);

  /* ---- The chip package: the lot itself ---- */
  function makePackage() {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body); scene.add(root);
    const add = (geo, mat, y, parent = body) => { const m = mesh(geo, mat, 0, y, 0, parent); m.castShadow = true; return m; };
    add(rounded(2.1, .1, 2.1, .035), phys(0x0C1A2E, { metalness: .1, roughness: .42, clearcoat: .7 }), 0);
    add(rounded(2.02, .012, 2.02, .006), gold, .048);
    add(rounded(1.98, .02, 1.98, .008), phys(0x0B1A2B, { metalness: .2, roughness: .35, clearcoat: 1 }), .052);
    add(rounded(1.58, .2, 1.58, .045), phys(0x0A0C13, { metalness: .25, roughness: .34, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1.2 }), .15);
    const PINS = 20, pins = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .114, .17), gold, PINS * 4);
    const caps = new THREE.InstancedMesh(rounded(.085, .05, .045, .008), phys(0xB99B6B, { roughness: .45 }), 9 * 4);
    for (let s = 0, n = 0, c = 0; s < 4; s++) {
      const a = s * Math.PI / 2;
      const at = (u, r, y) => { obj.position.set(u * Math.cos(a) + r * Math.sin(a), y, -u * Math.sin(a) + r * Math.cos(a)); obj.rotation.set(0, a, 0); obj.scale.set(1, 1, 1); obj.updateMatrix(); };
      for (let k = 0; k < PINS; k++) { at((k - 9.5) * .094, .995, 0); pins.setMatrixAt(n++, obj.matrix); }
      for (let k = 0; k < 9; k++) { at((k - 4) * .15, .875, .085); caps.setMatrixAt(c++, obj.matrix); }
    }
    pins.castShadow = true; body.add(pins, caps);
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 14, 10), gold, 169);
    for (let i = 0; i < 169; i++) { obj.position.set((i % 13 - 6) * .145, -.085, (Math.floor(i / 13) - 6) * .145); obj.rotation.set(0, 0, 0); obj.updateMatrix(); balls.setMatrixAt(i, obj.matrix); }
    body.add(balls);
    const [markC, g] = canvas2d(1024), markT = texture(markC);
    const mark = add(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshStandardMaterial({ map: markT, transparent: true, roughness: .5, metalness: .3, emissive: 0xffffff, emissiveMap: markT, emissiveIntensity: .45 }), .2525);
    mark.rotation.x = -Math.PI / 2; mark.castShadow = false;
    let drawn = "";
    function engrave(lot, count, color) {
      const key = lot + count + color; if (key === drawn) return; drawn = key;
      g.clearRect(0, 0, 1024, 1024);
      g.strokeStyle = g.fillStyle = "#E8EDF7"; g.lineWidth = 10; g.lineJoin = g.lineCap = "round";
      g.strokeRect(108, 118, 122, 122); g.beginPath(); g.moveTo(141, 182); g.lineTo(163, 204); g.lineTo(201, 158); g.stroke();
      g.textAlign = "left"; g.font = '700 92px "Plus Jakarta Sans", sans-serif'; g.fillText("SILICONPROOF", 108, 372, 808);
      g.font = '500 64px "JetBrains Mono", monospace'; g.fillStyle = color; g.fillText(lot, 108, 520);
      g.fillStyle = "#A9B6CF"; g.fillText(count, 108, 618);
      g.font = '500 40px "JetBrains Mono", monospace'; g.fillText("AS6171 · SHA-256", 108, 724); g.fillText(HASH.slice(0, 8) + "…" + HASH.slice(-8), 108, 786);
      for (let i = 0; i < 144; i++) if (i % 12 === 0 || i >= 132 || parseInt(HASH[i % 64], 16) + i * 7 & 1) g.fillRect(748 + (i % 12) * 14, 744 + Math.floor(i / 12) * 14, 14, 14);
      g.beginPath(); g.arc(900, 170, 24, 0, 7); g.fill();
      markT.needsUpdate = true;
    }
    // Status ring and halo; the 64 bars are the 64 digits of the lab report's SHA-256.
    const ring = add(new THREE.TorusGeometry(1.66, .018, 10, 200), flat(GREEN), -.02, root); ring.rotation.x = Math.PI / 2; ring.castShadow = false;
    const halo = mesh(new THREE.PlaneGeometry(4.6, 4.6), additive(GREEN, .5), 0, -.06, 0, root); halo.material.map = glowMap; halo.rotation.x = -Math.PI / 2;
    const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(.024, 1, .024), flat(0x34D399), 64), orbit = new THREE.Group();
    for (let i = 0; i < 64; i++) {
      const a = i / 64 * Math.PI * 2, h = .05 + parseInt(HASH[i], 16) / 15 * .34;
      obj.position.set(Math.cos(a) * 2.2, h / 2, Math.sin(a) * 2.2); obj.rotation.set(0, -a, 0); obj.scale.set(1, h, 1); obj.updateMatrix(); ticks.setMatrixAt(i, obj.matrix);
    }
    obj.scale.set(1, 1, 1);
    const thin = mesh(new THREE.TorusGeometry(2.2, .006, 6, 220), flat(0x34D399, .55), 0, 0, 0, orbit); thin.rotation.x = Math.PI / 2;
    orbit.add(ticks); root.add(orbit);
    const paint = (color) => { ring.material.color.copy(color); halo.material.color.copy(color); };
    return { root, body, engrave, ring, halo, orbit, ticks, paint };
  }
  const lot = makePackage(), child = makePackage();

  // The attempted sale: a red hologram of a package, never a real one.
  const hologram = () => {
    const g = new THREE.Group(); scene.add(g);
    const lines = new THREE.LineBasicMaterial({ color: RED, transparent: true });
    const fill = additive(RED, .16);
    for (const [w, h, y] of [[2.1, .1, 0], [1.58, .2, .15]]) {
      const geo = new THREE.BoxGeometry(w, h, w);
      mesh(geo, fill, 0, y, 0, g);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lines); e.position.y = y; g.add(e);
    }
    for (let s = 0; s < 4; s++) for (let k = 0; k < 14; k++) { const a = s * Math.PI / 2, u = (k - 6.5) * .135; mesh(new THREE.BoxGeometry(.05, .08, .16), fill, u * Math.cos(a) + 1.1 * Math.sin(a), 0, -u * Math.sin(a) + 1.1 * Math.cos(a), g).rotation.y = a; }
    const [c, x] = canvas2d(512), t = texture(c);
    const label = mesh(new THREE.PlaneGeometry(1.5, 1.5), Object.assign(flat(0xffffff), { map: t }), 0, .26, 0, g); label.rotation.x = -Math.PI / 2;
    let drawn = "";
    g.userData = { lines, fill, label, write(a, b) {
      if (drawn === a + b) return; drawn = a + b;
      x.clearRect(0, 0, 512, 512); x.fillStyle = "#FFD5DC"; x.textAlign = "center"; x.font = '500 52px "JetBrains Mono", monospace'; x.fillText(a, 256, 230); x.fillText(b, 256, 320); t.needsUpdate = true;
    } };
    return g;
  };
  const ghost = hologram(), claim = hologram();

  /* ---- Lab scan, data streams, sparks and the barrier ---- */
  const scan = new THREE.Group(); scene.add(scan);
  const sheetMat = additive(GREEN, .22);
  mesh(new THREE.PlaneGeometry(3, 1.3), sheetMat, 0, .35, 0, scan);
  mesh(new THREE.BoxGeometry(3, .025, .025), flat(0xD8FFF0), 0, -.05, 0, scan);
  const beam = mesh(new THREE.BufferGeometry(), additive(GREEN, .85));
  const sparks = (n, color, size) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: dotMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    p.frustumCulled = false; scene.add(p); return p;
  };
  const stream = sparks(48, 0xB8FFE4, .24), burst = sparks(90, 0xFFFFFF, .17);
  const dirs = Array.from({ length: 90 }, () => V(rand() - .5, rand() - .2, rand() - .5).normalize().multiplyScalar(.5 + rand()));
  const spread = (at, t, color) => {
    burst.visible = t > 0 && t < 1; if (!burst.visible) return;
    const a = burst.geometry.attributes.position, d = 1 - Math.pow(1 - t, 3);
    dirs.forEach((v, i) => a.setXYZ(i, at.x + v.x * d * 2.2, at.y + v.y * d * 2.2 - t * t, at.z + v.z * d * 2.2));
    a.needsUpdate = true; burst.material.color.copy(color); burst.material.opacity = 1 - t;
  };
  let beamKey = "";
  const flow = (curve, key, clock) => {
    beam.visible = stream.visible = true;
    if (beamKey !== key) { beamKey = key; beam.geometry.dispose(); beam.geometry = new THREE.TubeGeometry(curve, 80, .018, 6); }
    const a = stream.geometry.attributes.position, p = V(0, 0, 0);
    for (let i = 0; i < 48; i++) { curve.getPoint((clock * .28 + i / 48) % 1, p); a.setXYZ(i, p.x + Math.sin(i * 7 + clock * 3) * .06, p.y + Math.cos(i * 5 + clock * 2) * .06, p.z); }
    a.needsUpdate = true;
  };

  const barrier = new THREE.Group(); scene.add(barrier);
  const [hexC, h] = canvas2d(512);
  h.strokeStyle = "rgba(255,255,255,.9)"; h.lineWidth = 3;
  for (let row = -1; row < 12; row++) for (let col = -1; col < 11; col++) {
    const cx = col * 52 + (row % 2 ? 26 : 0), cy = row * 45;
    h.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; h[k ? "lineTo" : "moveTo"](cx + 30 * Math.cos(a), cy + 30 * Math.sin(a)); } h.closePath(); h.stroke();
  }
  const shield = additive(RED, .35); shield.map = texture(hexC);
  mesh(new THREE.CircleGeometry(1.9, 6), shield, 0, 0, 0, barrier);
  const edge = flat(RED);
  mesh(new THREE.TorusGeometry(1.9, .035, 6, 6), edge, 0, 0, 0, barrier);
  const rings = [2.15, 2.4].map((r) => mesh(new THREE.TorusGeometry(r, .008, 4, 6), flat(RED, .5), 0, 0, 0, barrier));
  const redLight = new THREE.PointLight(0xF43F5E, 0, 9, 1.4); scene.add(redLight);
  const lotLight = new THREE.PointLight(0x10B981, 1.1, 9, 1.4); scene.add(lotLight);

  /* ---- Camera: one shot per step; the visitor can orbit and zoom on top ---- */
  const D = AT.distributor, B = AT.broker;
  // [look-at x, y, z, half-width to keep in view, yaw, pitch]
  const SHOTS = [
    [D.x, .5, D.z, 3.3, .46, .56],
    [D.x + 3.1, 1, -2.9, 5.7, .28, .5],
    [0, .6, 0, 9, .02, .64],                 // follows the package
    [B.x - .9, 1.2, .7, 3.7, .3, .55],
    [B.x - 3.6, 1.2, 2.8, 5.4, .62, .48],
    [D.x + 3.7, .9, 2.2, 6.2, -.42, .46],
    [B.x - 3.7, .9, 2.2, 6.2, .42, .46]
  ];
  const HOLDER = ["distributor", "distributor", "broker", "broker", "broker", "broker", "broker"];
  const user = { yaw: 0, pitch: 0, zoom: 1 };
  const cam = { at: V(0, 0, 0), size: 14, yaw: -1, pitch: .9 };     // the opening move starts here
  let drag = null, step = window.SP_STEP || 0, since = 0, side = 1, fit = 1;
  const rest = () => Object.assign(user, { yaw: 0, pitch: 0, zoom: 1 });
  const turn = (dx, dy) => { if (inFlow()) { globe.turn(dx, dy); return request(); } user.yaw += dx; user.pitch = clamp(user.pitch + dy, -.3, .75); request(); };
  const zoom = (f) => { if (inFlow()) { globe.zoom(f); return request(); } user.zoom = clamp(user.zoom * f, .55, 1.9); request(); };
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); stage.classList.add("is-dragging"); });
  canvas.addEventListener("pointermove", (e) => { if (!drag) return; turn((drag.x - e.clientX) * .006, (e.clientY - drag.y) * .004); drag = { x: e.clientX, y: e.clientY }; });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { drag = null; stage.classList.remove("is-dragging"); });
  canvas.addEventListener("wheel", (e) => { if (innerWidth <= 760) return; e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
  canvas.addEventListener("dblclick", () => { if (inFlow()) globe.home(); else rest(); request(); });
  canvas.addEventListener("keydown", (e) => {
    const k = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key];
    if (k) { e.preventDefault(); turn(...k); }
    else if (e.key === "+" || e.key === "=") zoom(.9);
    else if (e.key === "-") zoom(1.1);
  });
  document.addEventListener("sp-step", (e) => { step = e.detail; since = 0; rest(); request(); });

  const tags = Object.fromEntries([...stage.querySelectorAll("[data-tag]")].map((el) => [el.dataset.tag, el]));
  const note = tags.note, noteAt = V(0, 0, 0);
  const say = (text, at, bad) => { if (note.textContent !== text) note.textContent = text; note.classList.toggle("is-bad", !!bad); if (at) noteAt.copy(at); };
  const move = route(D, B, 3.6, .28), resale = route(D, AT.buyer, 1.8, .8), broken = route(B, AT.buyer, 1.8, .8);
  const look = V(0, 0, 0);

  function pose(t, clock) {
    const still = reduced.matches;
    const bob = still ? 0 : Math.sin(clock * 1.1) * .06;

    // The lot.
    const moving = step === 2 ? ease(span(t, .5, 3.6)) : step > 2 ? 1 : 0;
    lot.root.position.copy(move.getPoint(moving)); lot.root.position.y += bob + (moving > 0 && moving < 1 ? .2 : 0);
    lot.body.rotation.set(Math.sin(moving * Math.PI) * .18, still ? 0 : Math.sin(clock * .25) * .12, Math.sin(moving * Math.PI) * -.3);
    const written = step === 0 ? 0 : step === 1 && !still ? Math.round(64 * ease(span(t, .9, 3))) : 64;
    lot.ticks.count = written; lot.orbit.visible = written > 0; lot.orbit.rotation.y = still ? 0 : clock * .14;
    const verified = written === 64;
    const tone = verified ? GREEN : AMBER;
    lot.paint(tone); lot.halo.material.opacity = still ? .5 : .42 + .14 * Math.sin(clock * 2);
    const count = step >= 3 ? "1,399 CHIPS" : "1,400 CHIPS";
    lot.engrave(step === 3 && t < .9 && !still ? "LOT-A7 " : "LOT-A7", step === 3 && t < .9 && !still ? "1,400 CHIPS" : count, "#" + tone.getHexString());
    lotLight.position.copy(lot.root.position).y += 2.6; lotLight.color.copy(tone);

    for (const [name, p] of Object.entries(platforms)) {
      const holds = name === HOLDER[step] && (step !== 2 || moving > .97);
      p.rim.material.color.copy(holds ? tone : IDLE); p.under.material.color.copy(holds ? tone : IDLE); p.under.material.opacity = holds ? .55 : .28;
      p.pulses.material.color.copy(holds ? MINT : IDLE);
      routes.forEach((r, i) => {
        const k = ((clock * .32 + i * .37) % 1) * 3, s = Math.min(2, Math.floor(k)), f = k - s;
        obj.position.set(r[s][0] + (r[s + 1][0] - r[s][0]) * f, 0, r[s][1] + (r[s + 1][1] - r[s][1]) * f);
        obj.rotation.set(0, 0, 0); obj.updateMatrix(); p.pulses.setMatrixAt(i, obj.matrix);
      });
      p.pulses.instanceMatrix.needsUpdate = true;
      tags[name].classList.toggle("is-on", holds);
    }
    say("", null); beam.visible = stream.visible = burst.visible = false;

    // Lab test: a light sheet reads the package while the report's hash is written onto it.
    scan.visible = step === 1 && (still || t < 3.2);
    if (step === 1) {
      scan.position.set(D.x, .45, D.z + (still ? 0 : Math.sin(t * 2.2) * 1.15));
      flow(route(AT.lab, D, 5.2, 1.3), "lab", clock);
      say("SHA-256 " + HASH.slice(0, 6) + "…", route(AT.lab, D, 5.2, 1.3).getPoint(.5).add(V(0, .45, 0)));
    }

    // Split: one chip leaves the lot and keeps its own record.
    child.root.visible = step >= 3;
    if (child.root.visible) {
      const k = step === 3 && !still ? ease(span(t, .9, 2.6)) : 1;
      child.root.position.lerpVectors(lot.root.position, V(B.x - 2, 2, 1.7), k);
      child.root.position.y += Math.sin(k * Math.PI) * 1.1 + (still ? 0 : Math.sin(clock * 1.7) * .05 * k);
      child.root.scale.setScalar(.12 + .42 * k);
      child.body.rotation.y = still ? .3 : (1 - k) * 5 + Math.sin(clock * .5) * .25;
      child.orbit.rotation.y = still ? 0 : -clock * .3;
      child.engrave("LOT-A7-1", "1 CHIP", "#10b981"); child.paint(GREEN);
      if (step === 3) { spread(lot.root.position.clone().add(V(0, .4, 0)), still ? 0 : span(t, .9, 2.1), MINT); if (k === 1) say("LOT-A7-1", child.root.position.clone().add(V(0, .85, 0))); }
    }

    // Buyer check: the buyer reads the record; the chip itself does not move.
    if (step === 4) {
      const from = AT.buyer.clone().setY(.4), mid = from.clone().add(child.root.position).multiplyScalar(.5).setY(4.6);
      flow(new THREE.QuadraticBezierCurve3(from, mid, child.root.position.clone()), "buyer", clock);
      const k = still ? 1 : span(t, 1.4, 2.4);
      if (k === 1) say("✓ Report and seal match", child.root.position.clone().add(V(0, .95, 0)));
      spread(child.root.position, k < 1 ? k : 0, MINT);
    }

    // Blocked sales: the hologram flies toward the buyer and breaks on the barrier.
    const blocked = step >= 5, curve = step === 5 ? resale : broken;
    barrier.visible = ghost.visible = blocked; claim.visible = step === 5; redLight.intensity = 0;
    if (blocked) {
      const cycle = still ? 1.9 : t % 4.2, k = ease(span(cycle, .2, 1.9)) * .5, since2 = cycle - 1.85;
      const hit = still ? 0 : Math.max(0, 1 - Math.abs(since2) * 2.4);
      ghost.position.copy(curve.getPoint(k)); ghost.scale.setScalar(.72);
      ghost.rotation.set(0, still ? 0 : Math.sin(clock * 9) * hit * .2, hit * .12);
      const fade = still ? 1 : 1 - span(cycle, 3, 3.9);
      ghost.userData.lines.opacity = fade; ghost.userData.fill.opacity = .16 * fade; ghost.userData.label.material.opacity = fade;
      ghost.visible = fade > .02;
      ghost.userData.write(step === 5 ? "LOT-A7" : "SEAL-000000", step === 5 ? "1,399 CHIPS" : "1,199 CHIPS");
      if (step === 5) { claim.position.set(D.x, .28, D.z); claim.userData.write("ALREADY", "SOLD"); claim.userData.fill.opacity = .05; claim.userData.lines.opacity = .7; claim.userData.label.material.opacity = .8; }
      barrier.position.copy(curve.getPoint(.66));
      const facing = curve.getPoint(.4).sub(barrier.position).setY(0).normalize().add(camera.position.clone().sub(barrier.position).setY(0).normalize()).add(barrier.position);
      barrier.lookAt(facing);
      barrier.scale.setScalar(.95 + hit * .1);
      shield.opacity = .22 + hit * .7;
      rings.forEach((r, i) => { const w = span(since2, i * .12, .8 + i * .12); r.scale.setScalar(1 + (since2 > 0 && !still ? w * .35 : 0)); r.material.opacity = since2 > 0 ? .7 * (1 - w) + .12 : .25; });
      spread(curve.getPoint(.62), still ? 0 : span(since2, 0, 1.1), RED);
      redLight.position.copy(barrier.position).y += 1; redLight.intensity = 6 + hit * 30;
      say(step === 5 ? "Refused: not the holder" : "Refused: wrong seal", barrier.position.clone().add(V(0, 2.55, 0)), true);
    }
  }

  let bloom = null;
  /* ---- Test lots: the replayed batch is shown on a globe, in its own scene ---- */
  const globe = X.createGlobe(THREE, { camera, renderer, stage, dotMap, environment: scene.environment, rounded, merge: X.merge });
  const tray = X.createTray(THREE, { camera, environment: scene.environment, dotMap, rounded, merge: X.merge });
  const inTray = () => window.SP_STORY || null;
  const inFlow = () => !!(window.SPFlow && window.SPFlow.on);
  const free = { freeW: 1, freeH: 1, side: 0 };
  function paintScene() {
    if (bloom) { bloom.strength = inTray() ? .3 : inFlow() ? .14 : .42; bloom.threshold = inTray() ? .9 : inFlow() ? 1 : .93; }
    if (renderPass) renderPass.scene = inTray() ? tray.scene : inFlow() ? globe.scene : scene;
  }
  function switchMode() { since = 0; say("", null); rest(); paintScene(); canvas.style.cursor = ""; queueMicrotask(resize); request(); }
  document.addEventListener("sp-mode", switchMode);
  document.addEventListener("sp-story", () => { paintScene(); resize(); });
  let press = null;
  canvas.addEventListener("pointerdown", (e) => { press = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("pointerup", (e) => {
    if (!inFlow() || !press || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 5) return;
    const tx = globe.pick(e.clientX, e.clientY, canvas.getBoundingClientRect());
    if (tx) window.open(tx.url, "_blank", "noopener");
  });
  canvas.addEventListener("pointermove", (e) => {
    canvas.style.cursor = !drag && inFlow() && globe.pick(e.clientX, e.clientY, canvas.getBoundingClientRect()) ? "pointer" : "";
  });

  function aim(dt, clock) {
    const still = reduced.matches, s = SHOTS[step], k = still ? 1 : 1 - Math.pow(.12, dt), quick = still ? 1 : 1 - Math.pow(.003, dt);
    look.set(s[0], s[1], s[2]);
    let size = s[3];
    if (step === 2) {                      // ride along with the package
      const m = still ? 1 : ease(span(since, .5, 3.6));
      look.copy(move.getPoint(m)).setY(.6 + Math.sin(m * Math.PI) * 1.1);
      size = 3.8 + Math.sin(m * Math.PI) * 4;
    }
    cam.at.lerp(look, k); cam.size += (size - cam.size) * k;
    cam.yaw += (s[4] - cam.yaw) * k; cam.pitch += (s[5] - cam.pitch) * k;
    cam.userYaw = (cam.userYaw || 0) + (user.yaw - (cam.userYaw || 0)) * quick;
    cam.userPitch = (cam.userPitch || 0) + (user.pitch - (cam.userPitch || 0)) * quick;
    cam.zoom = (cam.zoom || 1) + (user.zoom - (cam.zoom || 1)) * quick;
    const yaw = cam.yaw + cam.userYaw + (still ? 0 : Math.sin(clock * .11) * .07);
    const pitch = clamp(cam.pitch + cam.userPitch, .18, 1.35);
    const dist = cam.size * fit * cam.zoom;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist).add(cam.at);
    camera.lookAt(cam.at); camera.updateMatrixWorld();
    scene.fog.density = .55 / (dist + 18);
  }

  /* ---- Layout, labels and the loop ---- */
  const composer = new X.EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 2 : 4 }));
  const renderPass = new X.RenderPass(scene, camera);
  composer.addPass(renderPass);
  bloom = new X.UnrealBloomPass(new THREE.Vector2(512, 512), .42, .5, .93);
  composer.addPass(bloom); composer.addPass(new X.OutputPass());

  let quality = 1.6;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, quality);
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio); composer.setSize(w, h);
    // Keep the subject in the free area: right of the card and above the step bar.
    const wide = innerWidth > 760, card = [...document.querySelectorAll(".card")].find((c) => c.offsetWidth), left = wide && card ? card.offsetWidth + 32 : 0, bottom = wide ? 90 : 0;
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -left / 2, bottom / 2, w, h);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    fit = Math.max(1.02 / (tan * camera.aspect * (w - left) / w), .68 / (tan * (h - bottom) / h));
    side = left; camera.updateProjectionMatrix();
    Object.assign(free, { freeW: (w - left) / w, freeH: (h - bottom) / h, side: left }); request();
  }
  const v = new THREE.Vector3();
  function place(el, at, pin) {
    v.copy(at).project(camera);
    const half = el.offsetWidth / 2, w = stage.clientWidth, hh = stage.clientHeight;
    let x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * hh;
    const out = v.z > 1 || x < side + half || x > w - half || y < 16 || y > hh - (side ? 110 : 16);
    if (pin) { x = clamp(x, side + half + 8, w - half - 8); y = clamp(y, 24, hh - 120); }
    el.style.opacity = out && !pin ? 0 : 1;
    el.style.transform = `translate(${x - half}px, ${y - el.offsetHeight / 2}px)`;
  }

  let queued = false, visible = true, last = 0, clock = 0, slow = 0;

  /* ---- Scene changes are one camera move: down into a chip, and out of the matching chip ---- */
  const seam = document.createElement("canvas");
  Object.assign(seam.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", opacity: "0", transition: "none" });
  canvas.after(seam);
  const aimAt = new THREE.Matrix4(), turned = new THREE.Quaternion(), from = new THREE.Vector3(), box = new THREE.Box3();
  const TOP_DOWN = new THREE.Vector3(0, 0, -1), UP = new THREE.Vector3(0, 1, 0);
  function chipTarget() {
    if (inTray()) return { at: new THREE.Vector3(-.81, .2, 0), normal: UP, up: TOP_DOWN, near: .62 };
    if (inFlow()) {
      const h = globe.hero(); if (!h) return null;
      return { at: h.at.clone().addScaledVector(h.normal, .2 * h.size), normal: h.normal, up: UP, near: .62 * h.size };
    }
    box.setFromObject(lot.body);
    const mid = box.getCenter(new THREE.Vector3()), wide = box.max.x - box.min.x;
    return { at: mid.setY(box.max.y), normal: UP, up: TOP_DOWN, near: wide * .55 };
  }
  function fly() {
    const f = window.SP_PORTAL, w = stage.clientWidth, h = stage.clientHeight;
    const k = !f ? 0 : f.out != null ? ease(f.out) : 1 - ease(f["in"]);
    camera.near = k > 0 ? .01 : .1;
    camera.setViewOffset(w, h, -side * (1 - k) / 2, (side ? 90 : 0) * (1 - k) / 2, w, h);
    if (k > 0) {
      const t = chipTarget();
      if (t) {
        from.copy(camera.position).sub(t.at);
        const far = from.length(), dist = Math.exp(Math.log(far) + (Math.log(t.near) - Math.log(far)) * k);
        const dir = from.normalize().lerp(t.normal, k).normalize();
        aimAt.lookAt(t.at.clone().addScaledVector(t.normal, t.near), t.at, t.up); turned.setFromRotationMatrix(aimAt);
        camera.quaternion.slerp(turned, Math.min(1, k * 1.5));
        camera.position.copy(t.at).addScaledVector(dir, dist);
      }
    }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  function shot() {
    composer.render();
    const f = window.SP_PORTAL;
    if (f && f.out > .85) {                        // remember the last view of the scene being left
      seam.width = canvas.width; seam.height = canvas.height;
      seam.getContext("2d").drawImage(canvas, 0, 0);
    }
    seam.style.opacity = f && f["in"] != null ? Math.max(0, 1 - f["in"] / .28) : 0;
  }
  function frame(now) {
    queued = false;
    try {
      const raw = last ? (now - last) / 1000 : .016, dt = Math.min(.05, raw); last = now;
      // On a slow device, give up sharpness before smoothness.
      slow = raw > .042 && raw < .5 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 30 && quality > .75) { quality = quality > 1 ? 1 : .75; slow = 0; resize(); }
      const still = reduced.matches;
      clock += dt; since += dt;
      if (inTray()) {
        tray.render(dt, free, inTray());
        fly(); shot();
      } else if (inFlow()) {
        globe.render(dt, free);
        fly(); shot();
        globe.label(free.side);
      } else {
        pose(still ? 9 : since, still ? 0 : clock);
        aim(window.SP_PORTAL && window.SP_PORTAL["in"] != null ? 60 : dt, clock);
        dustPoints.rotation.y = still ? 0 : clock * .012;
        fly(); shot();
        for (const [name, p] of Object.entries(AT)) place(tags[name], v.clone().set(p.x, -.6, p.z + 3.55));
        place(note, noteAt, true);
      }
      stage.classList.add("is-ready");
      if (!still || inFlow() || inTray()) request();
    } catch (e) { visible = false; console.warn("SiliconProof: 3D view stopped", e); fail(); }
  }
  function request() {
    if (queued || !visible || document.hidden) return;
    queued = true; requestAnimationFrame(frame);
  }
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; last = 0; request(); }).observe(stage);
  document.addEventListener("visibilitychange", () => { last = 0; request(); });
  reduced.addEventListener("change", request);
  new ResizeObserver(resize).observe(stage);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); visible = false; fail(); });
  resize();
  switchMode();
}
