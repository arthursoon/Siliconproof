// The bad purchase: a tray of chips that look new, fail on the boards, and turn out to be used.
export function createTray(THREE, { camera, environment, dotMap, rounded, merge }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x04060C); scene.environment = environment;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const out = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const RED = new THREE.Color(0xFF3D60), GREEN = new THREE.Color(0x2BE3A0), SOFT = new THREE.Color(0xC9D6F0);
  const additive = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  const metal = (color, o) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: .3, envMapIntensity: .8, ...o });
  const canvas2d = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
  let seed = 5; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  scene.add(new THREE.HemisphereLight(0xBFD2FF, 0x05070E, .6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-4, 9, 5); scene.add(sun);
  const alarm = new THREE.PointLight(0xFF3D60, 0, 18, 1.6); alarm.position.set(0, 2.5, 1); scene.add(alarm);

  // The lid marking. A used part shows sanding marks and the old date code underneath.
  const marking = (used) => {
    const [c, g] = canvas2d(512);
    g.textAlign = "center";
    if (used) {
      g.lineWidth = 2;
      for (let k = 0; k < 260; k++) { const x = rand() * 512, y = rand() * 512, l = 30 + rand() * 90; g.strokeStyle = `rgba(190,200,215,${.05 + rand() * .2})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + l * .18); g.stroke(); }
      g.save(); g.translate(256, 400); g.rotate(-.05); g.fillStyle = "rgba(255,120,140,.9)"; g.font = '500 62px "JetBrains Mono", monospace'; g.fillText("OLD 1847", 0, 0); g.restore();
    }
    g.fillStyle = "#DCE6F8"; g.font = '700 64px "Plus Jakarta Sans", sans-serif'; g.fillText("MCU-32", 256, 190);
    g.font = '500 46px "JetBrains Mono", monospace'; g.fillText("LOT 9K · 2638", 256, 268);
    g.beginPath(); g.arc(70, 446, 18, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const clean = marking(false), worn = marking(true);

  const pins = [];
  for (let s = 0; s < 4; s++) for (let k = 0; k < 11; k++) pins.push(new THREE.BoxGeometry(.045, .16, .05).toNonIndexed().translate((k - 5) * .082, .53, 0).rotateZ(s * Math.PI / 2));
  const pinGeo = merge(pins), baseGeo = rounded(.98, .98, .08, .02), lidGeo = rounded(.74, .74, .15, .035), markGeo = new THREE.PlaneGeometry(.7, .7);
  const ringGeo = new THREE.TorusGeometry(.8, .016, 6, 4);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x070A12, metalness: .6, roughness: .55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.35; scene.add(floor);
  const grid = new THREE.GridHelper(40, 60, 0x1B2740, 0x111A2C); grid.position.y = -.34; scene.add(grid);
  const tray = new THREE.Mesh(rounded(7.1, .26, 5.4, .12), metal(0x141A28, { roughness: .45 })); tray.position.y = -.2; scene.add(tray);

  const BAD = [1, 3, 4, 6, 9, 10];
  const chips = Array.from({ length: 12 }, (_, n) => {
    const g = new THREE.Group(), bad = BAD.includes(n);
    const lidMat = metal(0x10131C, { metalness: .45, clearcoat: 1 });
    const mark = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ map: clean, transparent: true, toneMapped: false })); mark.position.z = .2;
    const lid = new THREE.Mesh(lidGeo, lidMat); lid.position.z = .11;
    const gold = metal(0xD9B066, { roughness: .28 });
    g.add(new THREE.Mesh(baseGeo, metal(0x123456, { metalness: .3 })), lid, mark, new THREE.Mesh(pinGeo, gold));
    g.rotation.x = -Math.PI / 2;
    const holder = new THREE.Group(); holder.add(g);
    const home = V((n % 4 - 1.5) * 1.62, 0, (Math.floor(n / 4) - 1) * 1.62);
    holder.position.copy(home); scene.add(holder);
    const ring = new THREE.Mesh(ringGeo, additive(0xFF3D60, 0)); ring.rotation.set(-Math.PI / 2, 0, Math.PI / 4); ring.position.copy(home).y = .02; scene.add(ring);
    return { n, bad, holder, home, mark, lidMat, gold, ring };
  });

  const scan = new THREE.Group(); scene.add(scan);
  scan.add(new THREE.Mesh(new THREE.BoxGeometry(.05, .05, 5.4), additive(0x8FFFE0, .95)));
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 5.4), additive(0x2BE3A0, .12)); sheet.rotation.x = -Math.PI / 2; sheet.position.x = -.55; scan.add(sheet);

  const barrier = new THREE.Mesh(new THREE.TorusGeometry(4.3, .03, 6, 6), additive(0xFF3D60, .9));
  barrier.rotation.x = -Math.PI / 2; barrier.position.y = .1; scene.add(barrier);

  const COUNT = 240, sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(COUNT * 3), 3));
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ size: .09, map: dotMap, color: 0xFF7088, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sparks.frustumCulled = false; scene.add(sparks);

  let current = null, t = 0, clock = 0, held = 0;
  const look = V(0, 0, 0);
  function render(dt, size, beat) {
    if (beat !== current) { current = beat; t = 0; }
    const still = reduced.matches;
    t += dt; clock += dt;
    const s = still ? 9 : t;
    const failing = beat === "fail", revealed = beat === "reveal" || beat === "reject", refused = beat === "reject", end = beat === "end";

    scan.visible = beat === "reveal" && s < 3.6;
    scan.position.set(-3.8 + out(s / 3.6) * 7.6, .55, 0);
    for (const c of chips) {
      const drop = beat === "arrive" && c.n !== 5 ? out((s - c.n * .12) / .8) : 1;
      const scanned = revealed && (beat !== "reveal" || scan.position.x > c.home.x || s >= 3.6);
      const hot = c.bad && (failing ? s > .5 + (c.n % 5) * .5 : scanned);
      const lift = hot && beat === "reveal" ? .45 * out(s - 3.2) : 0;
      c.lift = still ? lift : (c.lift || 0) + (lift - (c.lift || 0)) * (1 - Math.pow(.02, dt));
      c.holder.position.set(c.home.x, (1 - drop) * 5 + c.lift, c.home.z);
      if (failing && hot && !still) c.holder.position.x += Math.sin(clock * 38 + c.n) * .025;
      c.holder.visible = drop > 0;
      c.mark.material.map = c.bad && scanned ? worn : clean;
      c.lidMat.emissive.copy(RED).multiplyScalar(hot ? .22 + (failing ? .2 * Math.sin(clock * 9 + c.n) : 0) : 0);
      const tone = end ? GREEN : hot || refused ? RED : SOFT;
      c.ring.material.color.copy(tone);
      c.ring.material.opacity = end ? (c.bad ? 0 : .8) : hot ? .95 : refused ? .35 : 0;
      c.holder.visible = c.holder.visible && !(end && c.bad);
    }
    alarm.intensity = failing || refused ? 14 + Math.sin(clock * 7) * 6 : revealed ? 8 : 0;
    barrier.visible = refused;
    barrier.scale.setScalar(1 + (1 - out(s / .9)) * .9); barrier.rotation.z = still ? 0 : clock * .08;

    const p = sg.attributes.position;
    for (let k = 0; k < COUNT; k++) {
      const c = chips[BAD[k % BAD.length]], age = (clock * .9 + (k % 40) / 40) % 1, a = k * 2.4;
      p.setXYZ(k, c.home.x + Math.cos(a) * age * .9, .2 + age * (1.4 - age), c.home.z + Math.sin(a) * age * .9);
    }
    p.needsUpdate = true; sparks.visible = failing && s > .8;

    const tan = Math.tan(camera.fov * Math.PI / 360);
    const aimed = Math.max(3.6 / (tan * size.freeH), 4.3 / (tan * camera.aspect * size.freeW)) * (beat === "reveal" ? 1 - .08 * out(s / 6) : 1);
    held = still || !held ? aimed : held + (aimed - held) * (1 - Math.pow(.15, dt));
    const dist = held;
    const yaw = still ? .12 : .12 + Math.sin(clock * .14) * .14, pitch = .86;
    look.set(0, 0, size.freeH < 1 ? .7 : .9);       // leave room under the tray for the caption
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(look);
    camera.lookAt(look); camera.updateMatrixWorld();
  }
  return { scene, render };
}
