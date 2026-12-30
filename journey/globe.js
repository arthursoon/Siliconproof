// The test lots on a glowing line globe. The SiliconProof chip package flies between cities as the
// replay reaches each transfer, and every event is named where it happens.
export function createGlobe(THREE, { camera, renderer, stage, dotMap, environment, rounded, merge }) {
  const R = 5, DEG = Math.PI / 180;
  const K = .4;   // size of everything that sits on the map, for the close view of Southeast Asia
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x01050A); scene.environment = environment;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const GREEN = new THREE.Color(0x2BE3A0), MINT = new THREE.Color(0xB8FFE4), AMBER = new THREE.Color(0xFFB238), RED = new THREE.Color(0xFF3D60);
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const onSphere = (lat, lon, r = R) => V(Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.sin(lat * DEG), -Math.cos(lat * DEG) * Math.sin(lon * DEG)).multiplyScalar(r);
  const additive = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  const canvas2d = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
  let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const sun = new THREE.DirectionalLight(0xffffff, .7); scene.add(sun, new THREE.HemisphereLight(0x9FE8D0, 0x040A12, .5));

  /* ---- The globe: a dark glass core, coastlines and borders in light, land as a field of dots ---- */
  const rimShader = (color, power, strength, side) => new THREE.ShaderMaterial({
    side, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) } },
    vertexShader: `varying vec3 vN; varying vec3 vP; void main() { vN = normalize(mat3(modelMatrix) * normal); vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: `uniform vec3 c; varying vec3 vN; varying vec3 vP; void main() { float f = dot(normalize(vN), normalize(cameraPosition - vP));
      float rim = ${side === THREE.BackSide ? "clamp(-f / .46, 0., 1.)" : "1. - clamp(f, 0., 1.)"}; gl_FragColor = vec4(c * pow(rim, ${power}) * ${strength}, 1.); }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * .992, 96, 72), new THREE.MeshBasicMaterial({ color: 0x03101A, transparent: true, opacity: .88 })));
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * .999, 96, 72), rimShader(0x12B981, "3.2", ".3", THREE.FrontSide)));
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 96, 72), rimShader(0x10B981, "4.0", ".48", THREE.BackSide)));

  // A line layer drawn twice: crisp on the near side, faintly through the glass on the far side.
  const lineLayer = (points, color, near, far) => {
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    for (const [opacity, depthTest] of [[near, true], [far, false]]) {
      const l = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthTest, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      l.renderOrder = 1; scene.add(l);
    }
  };
  const graticule = [];
  for (let lat = -75; lat <= 75; lat += 15) for (let lon = -180; lon < 180; lon += 4) graticule.push(onSphere(lat, lon, R), onSphere(lat, lon + 4, R));
  for (let lon = -180; lon < 180; lon += 15) for (let lat = -84; lat < 84; lat += 4) graticule.push(onSphere(lat, lon, R), onSphere(lat + 4, lon, R));
  lineLayer(graticule, 0x1C6E66, .34, .06);
  fetch("img/countries.json").then((r) => r.json()).then((topo) => {
    const { scale, translate } = topo.transform, seg = [];
    for (const arc of topo.arcs) {
      let x = 0, y = 0, prev = null;
      for (const [dx, dy] of arc) {
        x += dx; y += dy;
        const ll = [x * scale[0] + translate[0], y * scale[1] + translate[1]];
        if (prev && Math.abs(ll[0] - prev[0]) < 90) seg.push(onSphere(prev[1], prev[0], R * 1.003), onSphere(ll[1], ll[0], R * 1.003));
        prev = ll;
      }
    }
    lineLayer(seg, 0x5CF2C0, .85, .09);
  }).catch((e) => console.warn("SiliconProof: coastlines unavailable", e));
  const mask = new Image();
  mask.onload = () => {
    const [c, g] = canvas2d(mask.width, mask.height); g.drawImage(mask, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data;
    const at = (lat, lon) => px[(Math.floor((90 - lat) / 180 * (c.height - 1)) * c.width + Math.floor((lon + 180) / 360 * (c.width - 1))) * 4];
    const ocean = at(0, -150), pos = [];
    for (let lat = -58; lat <= 80; lat += 1.25) for (let lon = -180; lon < 180; lon += 1.25 / Math.max(.2, Math.cos(lat * DEG)))
      if (Math.abs(at(lat, lon) - ocean) > 100 && !(lat > -13 && lat < 29 && lon > 90 && lon < 135)) pos.push(...onSphere(lat, lon, R * 1.001).toArray());
    const near = [];
    for (let lat = -13; lat < 29; lat += .45) for (let lon = 90; lon < 135; lon += .45) if (Math.abs(at(lat, lon) - ocean) > 100) near.push(...onSphere(lat, lon, R * 1.001).toArray());
    const nearGeo = new THREE.BufferGeometry(); nearGeo.setAttribute("position", new THREE.Float32BufferAttribute(near, 3));
    scene.add(new THREE.Points(nearGeo, new THREE.PointsMaterial({ color: 0x1FBF8B, size: .026, map: dotMap, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending })));
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x1FBF8B, size: .065, map: dotMap, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending })));
  };
  mask.src = "img/earth-water.png";

  // Two tilted instrument rings around the globe.
  const orbits = [[R * 1.34, .42, .25], [R * 1.5, -.3, -.5]].map(([radius, x, z]) => {
    const g = new THREE.Group(); g.rotation.set(x, 0, z); scene.add(g);
    const spin = new THREE.Group(); g.add(spin);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .006, 4, 260), additive(0x2BE3A0, .28)); ring.rotation.x = Math.PI / 2; spin.add(ring);
    const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .13, .012), additive(0x2BE3A0, .5), 120), o = new THREE.Object3D();
    for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2; o.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius); o.scale.y = i % 10 ? .5 : 1.8; o.updateMatrix(); ticks.setMatrixAt(i, o.matrix); }
    spin.add(ticks);
    return spin;
  });

  const points = (count, size, additiveBlend = true, map = dotMap) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, depthWrite: false, blending: additiveBlend ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false }));
    p.frustumCulled = false; p.renderOrder = 2; scene.add(p);
    let n = 0;
    return { object: p, start() { n = 0; }, add(at, c, k = 1) { if (n >= count) return; g.attributes.position.setXYZ(n, at.x, at.y, at.z); g.attributes.color.setXYZ(n, c.r * k, c.g * k, c.b * k); n++; },
      end() { g.setDrawRange(0, n); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } };
  };
  orbits.forEach((o) => { o.parent.visible = false; });   // they would cut across the close view
  const stars = points(1800, .5); stars.start();
  for (let i = 0; i < 1800; i++) stars.add(V(rand() - .5, rand() - .5, rand() - .5).normalize().multiplyScalar(70 + rand() * 30), MINT, .1 + rand() * .6);
  stars.end();
  const [pip, pg] = canvas2d(64);
  pg.fillStyle = "rgba(1,8,12,.9)"; pg.beginPath(); pg.arc(32, 32, 30, 0, 7); pg.fill(); pg.fillStyle = "#fff"; pg.beginPath(); pg.arc(32, 32, 19, 0, 7); pg.fill();
  const rest = points(900, .2 * K, false, new THREE.CanvasTexture(pip)), glow = points(1800, .2 * K), comet = points(2400, .14 * K);
  glow.object.material.opacity = .4; comet.object.material.opacity = .75;

  /* ---- The chip: the same package as the hero, built to be copied many times ---- */
  const MAX = 64;
  const inst = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, MAX); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
  const box = (w, h, d, x, y, z, r) => (r ? rounded(w, h, d, r) : new THREE.BoxGeometry(w, h, d).toNonIndexed()).translate(x, y, z);
  const metal = (color, o) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: .32, envMapIntensity: .55, ...o });
  const gold = metal(0xE8B65A, { emissive: 0x6B4A14, emissiveIntensity: .12 });
  const pins = [];
  for (let s = 0; s < 4; s++) for (let k = 0; k < 11; k++) pins.push(box(.045, .15, .05, (k - 5) * .082, .53, 0).rotateZ(s * Math.PI / 2));
  const [mc, mg] = canvas2d(512);
  mg.strokeStyle = mg.fillStyle = "#EAF2FF"; mg.lineWidth = 14; mg.lineJoin = mg.lineCap = "round"; mg.textAlign = "center";
  mg.strokeRect(186, 70, 140, 140); mg.beginPath(); mg.moveTo(222, 142); mg.lineTo(248, 168); mg.lineTo(294, 114); mg.stroke();
  mg.font = '700 68px "Plus Jakarta Sans", sans-serif'; mg.fillText("SILICONPROOF", 256, 312, 460);
  mg.font = '500 38px "JetBrains Mono", monospace'; mg.fillStyle = "#8AF0CF"; mg.fillText("AS6171 · SHA-256", 256, 388);
  mg.fillStyle = "#A9B6CF"; mg.beginPath(); mg.arc(56, 456, 18, 0, 7); mg.fill();
  const markT = new THREE.CanvasTexture(mc); markT.colorSpace = THREE.SRGBColorSpace; markT.anisotropy = 8;
  const base = inst(rounded(.98, .98, .08, .02), metal(0x123456, { metalness: .3, roughness: .4, clearcoat: 1 }));
  const trim = inst(box(.93, .93, .016, 0, 0, .046), gold);
  const lid = inst(box(.74, .74, .15, 0, 0, .12, .035), metal(0x0B0E18, { metalness: .5, roughness: .24, clearcoat: 1 }));
  const mark = inst(new THREE.PlaneGeometry(.7, .7).translate(0, 0, .198), new THREE.MeshBasicMaterial({ map: markT, transparent: true, toneMapped: false }));
  const legs = inst(merge(pins), gold);
  const halo = inst(new THREE.TorusGeometry(.82, .022, 6, 72), additive(0xffffff, .22));
  const bars = [];
  for (let i = 0; i < 40; i++) { const h = .05 + ((i * 7) % 11) / 11 * .17, a = i / 40 * Math.PI * 2; bars.push(box(.018, h, .018, 0, 1.0 + h / 2, 0).rotateZ(a)); }
  const orbit = inst(merge(bars), additive(0xffffff, .14));
  const parts = [base, trim, lid, mark, legs], rings = [halo, orbit];
  const owner = [];
  let chips = 0, clockNow = 0;
  const o = new THREE.Object3D(), facing = V(), spinQ = new THREE.Quaternion(), tiltX = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -.42), Z = V(0, 0, 1);
  // Each chip leans toward the viewer so its lid and pins can be read anywhere on the globe.
  const chip = (at, scale, spin, tone, tx) => {
    if (chips >= MAX || scale < .02) return;
    facing.copy(camera.position).sub(at).normalize().multiplyScalar(1.6).add(o.position.copy(at).normalize()).normalize();
    o.position.copy(at); o.quaternion.setFromUnitVectors(Z, facing).multiply(tiltX).multiply(spinQ.setFromAxisAngle(Z, spin)); o.scale.setScalar(scale * 1.6 * K); o.updateMatrix();
    for (const m of parts) m.setMatrixAt(chips, o.matrix);
    halo.setMatrixAt(chips, o.matrix); halo.setColorAt(chips, tone);
    o.quaternion.multiply(spinQ.setFromAxisAngle(Z, clockNow * 1.1 - spin)); o.updateMatrix();
    orbit.setMatrixAt(chips, o.matrix); orbit.setColorAt(chips, tone);
    owner[chips] = tx; chips++;
  };

  /* ---- Barriers that stop a blocked sale ---- */
  const [hc, h] = canvas2d(256);
  h.strokeStyle = "#fff"; h.lineWidth = 2;
  for (let row = -1; row < 13; row++) for (let col = -1; col < 11; col++) {
    const cx = col * 26 + (row % 2 ? 13 : 0), cy = row * 22.5;
    h.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; h[k ? "lineTo" : "moveTo"](cx + 15 * Math.cos(a), cy + 15 * Math.sin(a)); } h.closePath(); h.stroke();
  }
  const hexMap = new THREE.CanvasTexture(hc);
  const shields = Array.from({ length: 6 }, () => {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const fill = additive(0xFF3D60, .4); fill.map = hexMap;
    g.add(new THREE.Mesh(new THREE.CircleGeometry(.62, 6), fill), new THREE.Mesh(new THREE.TorusGeometry(.62, .022, 4, 6), additive(0xFF3D60, 1)));
    return g;
  });

  const path = (a, b) => {
    const u = a.clone().normalize(), v = b.clone().normalize(), angle = u.angleTo(v), axis = u.clone().cross(v).normalize();
    return (t, out = V()) => out.copy(u).applyAxisAngle(axis, angle * t).multiplyScalar(R * (1.006 + Math.sin(Math.PI * t) * (.015 + angle * .2)));
  };
  const dot = V();
  const trail = (p, from, to, color, strength = 1) => {
    for (let j = 0; j <= 46; j++) { const t = from + (to - from) * j / 46; if (to > from) comet.add(p(t, dot), color, strength * (.08 + .92 * (j / 46) ** 2)); }
  };
  const ringBurst = (center, radius, color, fade) => {
    const n = center.clone().normalize(), x = V(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x), q = V();
    const r = (radius + .55) * K; for (let j = 0; j < 30; j++) { const a = j / 30 * Math.PI * 2; glow.add(q.copy(center).addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r), color, fade * .55); }
  };
  const sparks = (at, age, color) => { const q = V(); for (let j = 0; j < 40; j++) { const a = j * 2.4, d = age * (.5 + (j % 5) * .28) * K; glow.add(q.set(Math.cos(a) * d, Math.sin(j * 1.7) * d, Math.sin(a) * d).add(at), color, 1 - age); } };

  /* ---- City beacons, their labels, and the callouts that name each event ---- */
  let hubs = null;
  const tags = stage.querySelector(".tags");
  const calls = Array.from({ length: 9 }, () => { const el = document.createElement("span"); el.className = "call"; el.setAttribute("aria-hidden", "true"); tags.append(el); return el; });
  let wanted = [];
  function setup() {
    const F = window.SPFlow;
    hubs = F.hubs.map((hub) => {
      const at = onSphere(hub.lat, hub.lon);
      const el = document.createElement("button"); el.type = "button"; el.className = "hub"; el.textContent = hub.city;
      el.setAttribute("aria-label", hub.city + ", " + hub.role.toLowerCase());
      el.addEventListener("click", () => { F.select(hub); if (F.picked() === hub) face(hub); });
      tags.append(el);
      const height = (.25 + Math.sqrt(hub.count) * .06) * K;
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(.008 * K, .06 * K, height, 12, 1, true).translate(0, height / 2, 0), additive(0x7CFFD0, .7));
      pin.position.copy(at); pin.quaternion.setFromUnitVectors(V(0, 1, 0), at.clone().normalize()); scene.add(pin);
      return { h: hub, at, el, tip: at.clone().multiplyScalar(1 + (height + .04) / R) };
    });
    const used = new Map();
    for (const lot of F.lots) {
      const i = used.get(lot.holder) || 0; used.set(lot.holder, i + 1);
      const r = .16 * Math.sqrt(i + 1), a = i * 2.39996;
      lot.rest = onSphere(clamp(lot.holder.lat + r * Math.sin(a), -85, 85), lot.holder.lon + r * Math.cos(a) / Math.cos(lot.holder.lat * DEG), R * 1.012);
    }
  }

  /* ---- Camera: slow spin, drag to turn, wheel to zoom ---- */
  const HOME = { yaw: (111 + 90) * DEG, pitch: .15, zoom: 1 };
  const goal = { ...HOME }, view = { yaw: HOME.yaw - 1.6, pitch: .7, zoom: 3 };
  let idle = 9;
  const turn = (dx, dy) => { goal.yaw += dx; goal.pitch = clamp(goal.pitch + dy, -1.2, 1.2); idle = 0; };
  const zoom = (f) => { goal.zoom = clamp(goal.zoom * f, .5, 3.6); idle = 0; };
  const home = () => { Object.assign(goal, HOME); if (window.SPFlow && window.SPFlow.picked()) window.SPFlow.select(window.SPFlow.picked()); };
  function face(hub) {
    const yaw = (hub.lon + 90) * DEG, turns = Math.round((goal.yaw - yaw) / (Math.PI * 2));
    goal.yaw = yaw + turns * Math.PI * 2; goal.pitch = clamp(hub.lat * DEG * .8, -1, 1); idle = -8;
  }

  const p = V(), proj = V(), toCam = V();
  let hero = null;
  function render(dt, size) {
    if (!hubs) setup();
    const F = window.SPFlow, T = F.time(), D = F.duration, STEP = F.step, still = reduced.matches, picked = F.picked();
    if (!still) clockNow += dt;

    // Camera first, so the chips can lean toward where it is now.
    idle += dt;
    const sway = idle > 4 && !picked && !still ? Math.sin(clockNow * .12) * .07 : 0;
    const k = still ? 1 : 1 - Math.pow(.12, dt);
    for (const key of ["yaw", "pitch", "zoom"]) view[key] += (goal[key] - view[key]) * k;
    const tan = Math.tan(camera.fov * DEG / 2);
    const dist = R + Math.max(2.6 / (tan * size.freeH), 2.6 / (tan * camera.aspect * size.freeW)) * view.zoom;
    camera.position.set(Math.sin(view.yaw + sway) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw + sway) * Math.cos(view.pitch)).multiplyScalar(dist);
    camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    sun.position.set(-.5, .6, .8).applyQuaternion(camera.quaternion);
    orbits[0].rotation.y = clockNow * .07; orbits[1].rotation.y = -clockNow * .05;

    chips = 0; rest.start(); glow.start(); comet.start(); wanted = [];
    let shieldsUsed = 0;
    const call = (tx, at, age, rank) => wanted.push({ tx, at: at.clone(), age, rank });

    for (const lot of F.lots) {
      const t = ((T - lot.start) % D + D) % D;
      if (t > lot.life) { rest.add(lot.rest, lot.rejected ? RED : GREEN, !picked || picked === lot.holder ? 1 : .18); continue; }
      const step = {}; lot.txs.forEach((tx, j) => { step[tx.kind] = { s: t - j * STEP, tx }; });
      const s = (kind) => (step[kind] ? step[kind].s : -1);
      const { d, lab, b, u } = lot.at;
      const D0 = onSphere(d.lat, d.lon), L0 = onSphere(lab.lat, lab.lon), B0 = onSphere(b.lat, b.lon), U0 = onSphere(u.lat, u.lon);
      const show = (tx) => !picked || tx.hubs.includes(picked);
      const leave = 1 - clamp(t - lot.life + 1);
      // Lots sharing a city sit in a small cluster so their chips do not stack.
      const beside = (center, i, height) => { const a = i * 2.39996, r = (.45 + (i % 4) * .32) * K, n = center.clone().normalize(), x = V(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x); return n.multiplyScalar(R * height).addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r); };

      const reg = s("register");
      if (step.register && reg >= 0 && reg < 1.8 && show(step.register.tx)) { ringBurst(D0, .1 + reg * .45, AMBER, 1 - reg / 1.8); call(step.register.tx, D0, reg, 2); }
      for (const kind of ["test", "reject"]) {
        const x = s(kind);
        if (x >= 0 && x < 2.4 && show(step[kind].tx)) {
          const c = kind === "test" ? GREEN : RED, arc = path(L0, D0), head = clamp(x / 1.3);
          trail(arc, clamp(head - .55), head, c, 1 - clamp((x - 1.6) / .8));
          if (x > 1.3) { ringBurst(D0, .1 + (x - 1.3) * .6, c, 1 - (x - 1.3) / 1.1); if (kind === "reject") sparks(beside(D0, lot.i, 1.05), clamp((x - 1.3) / 1.1), RED); call(step[kind].tx, D0, x - 1.3, kind === "reject" ? 0 : 2); }
        }
      }
      const move = s("transfer");
      if (move >= 0 && move < 3.2 && show(step.transfer.tx)) {
        const arc = path(D0, B0), head = clamp(move / 3.2), e = ease(head);
        trail(arc, clamp(e - .5), e, MINT);
        arc(e, p); chip(p, .34 + Math.sin(Math.PI * e) * .34, Math.sin(Math.PI * e) * .7, GREEN, step.transfer.tx);
        if (move > 2.5) call(step.transfer.tx, p, move - 2.5, 1);
      } else if (move >= 3.2 && show(step.transfer.tx)) {
        if (move < 4.4) { ringBurst(B0, .15 + (move - 3.2) * .5, GREEN, 1 - (move - 3.2) / 1.2); call(step.transfer.tx, B0, move - 2.5, 1); }
        chip(beside(B0, lot.i, 1.06), .24 * leave, 0, GREEN, step.transfer.tx);
      } else if (move < 0 && reg >= 0 && show(step.register.tx)) {                        // waiting at the distributor
        const tone = s("reject") > 1.3 ? RED : s("test") > 1.3 ? GREEN : AMBER;
        chip(beside(D0, lot.i, 1.06 + (1 - clamp(reg / .9)) * .25), clamp(reg / .6) * .28 * leave, 0, tone, s("reject") > 0 ? step.reject.tx : lot.txs[0]);
      }
      const split = s("split");
      if (split >= 0 && show(step.split.tx)) {
        const m = ease(clamp(split / 1.3)), from = beside(B0, lot.i, 1.06), to = beside(B0, lot.i + 5, 1.16);
        chip(from.lerp(to, m), (.1 + .08 * m) * leave, split * 1.5 * (1 - m), MINT, step.split.tx);
        if (split < 1.8) { ringBurst(B0, .1 + split * .4, MINT, 1 - split / 1.8); call(step.split.tx, B0, split, 2); }
      }
      const check = s("check");
      if (check >= 0 && check < 2.6 && show(step.check.tx)) {
        const arc = path(U0, B0), head = clamp(check / 1.6);
        trail(arc, clamp(head - .5), head, MINT, 1 - clamp((check - 1.8) / .8));
        if (check > 1.6) { ringBurst(B0, .1 + (check - 1.6) * .7, GREEN, 1 - (check - 1.6)); call(step.check.tx, B0, check - 1.6, 1); }
      }
      const bad = s("blocked");
      if (bad >= 0 && bad < 3.4 && show(step.blocked.tx)) {                              // a red attempt, stopped by the barrier
        const tx = step.blocked.tx, arc = path(tx.why === "seal" ? B0 : D0, U0), head = ease(clamp(bad / 1.5)) * .5, fade = 1 - clamp(bad - 2.4);
        trail(arc, clamp(head - .35), head, RED, fade);
        arc(head, p); chip(p, fade * .46, bad > 1.5 ? Math.sin(bad * 26) * .2 * fade : bad * 3, RED, tx);
        if (shieldsUsed < shields.length && bad > .5) {
          const g = shields[shieldsUsed++], hit = Math.max(0, 1 - Math.abs(bad - 1.5) * 2);
          arc(head + .09, g.position); g.lookAt(p); g.scale.setScalar(K * clamp((bad - .5) / .4) * fade * (1 + hit * .35) + .001); g.visible = true;
        }
        if (bad > 1.45) { sparks(p, clamp((bad - 1.45) / 1.3), RED); ringBurst(p, .2 + (bad - 1.45) * .7, RED, 1 - (bad - 1.45) / 1.9); call(tx, p, bad - 1.45, 0); }
      }
    }
    for (let i = shieldsUsed; i < shields.length; i++) shields[i].visible = false;
    const fly = window.SP_PORTAL;
    if (fly && fly.out != null) {
      const at = onSphere(1.35, 103.8).multiplyScalar(1.14), size = .5 * Math.min(1, fly.out * 2.5);
      chip(at, Math.max(.03, size), 0, MINT, null);
      hero = { at, normal: facing.clone(), size: .5 * 1.6 * K };
    }
    for (const m of [...parts, ...rings]) { m.count = chips; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.boundingSphere = null; }
    rest.end(); glow.end(); comet.end();
  }

  // Callouts first (blocked sales above all), then the city names that still fit.
  function label(side) {
    if (!hubs) return;
    const F = window.SPFlow, picked = F.picked(), w = stage.clientWidth, height = stage.clientHeight, taken = [];
    toCam.copy(camera.position).normalize();
    const fits = (el, at, lift) => {
      proj.copy(at).project(camera);
      const half = el.offsetWidth / 2, x = (proj.x + 1) / 2 * w, y = (1 - proj.y) / 2 * height - lift, box = [x - half - 3, y - 15, x + half + 3, y + 15];
      const ok = at.dot(toCam) / R > .25 && x - half > side && x + half < w - 6 && y > 40 && y < height - (side ? 104 : 14) && !taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]);
      if (ok) { taken.push(box); el.style.transform = `translate(${x - half}px, ${y - 14}px)`; }
      return ok;
    };
    const limit = side ? calls.length : 3;
    wanted.sort((a, b) => a.rank - b.rank || a.age - b.age);
    let used = 0;
    for (const want of wanted) {
      if (used >= limit) break;
      const el = calls[used], text = (want.rank === 0 ? "✕ " : "") + want.tx.tag + (side ? " · " + want.tx.lot : "");
      if (el.textContent !== text) el.textContent = text;
      el.className = "call is-" + want.tx.tone;
      if (fits(el, want.at, 34)) { el.style.visibility = "visible"; used++; }
    }
    for (let i = used; i < calls.length; i++) calls[i].style.visibility = "hidden";
    const order = hubs.slice().sort((a, b) => (b.h === picked) - (a.h === picked) || b.at.dot(toCam) - a.at.dot(toCam));
    for (const hub of order) {
      hub.el.style.visibility = fits(hub.el, hub.tip, 14) ? "visible" : "hidden";
      hub.el.classList.toggle("is-on", hub.h === picked);
    }
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y, rect) {
    ndc.set((x - rect.left) / rect.width * 2 - 1, -(y - rect.top) / rect.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const found = ray.intersectObjects([base, lid], false)[0];
    return found ? owner[found.instanceId] : null;
  }
  return { scene, render, label, pick, turn, zoom, home, hero: () => hero };
}
