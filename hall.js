/* The great hall: a low-poly 3D title screen, rendered at roughly PS2
   resolution and upscaled without smoothing. Every texture is drawn
   procedurally at load, from a fixed seed. */
import * as THREE from "./vendor/three.module.min.js";

const canvas = document.querySelector("[data-hall]");
const hall = document.querySelector(".hall");
if (canvas && hall) start();

function start() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const posterMode = /[?&]poster\b/.test(location.search);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, antialias: false, powerPreference: "low-power",
      preserveDrawingBuffer: posterMode
    });
  } catch (e) {
    return; // no WebGL: the poster image stays
  }
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  /* ── seeded randomness ─────────────────────────────────────── */
  let seed = 1347;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function tex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    return t;
  }
  const again = (t, rx, ry) => {
    const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c;
  };

  /* ── textures ──────────────────────────────────────────────── */
  const stone = tex(256, 256, (g, w, h) => {
    g.fillStyle = "#17122e"; g.fillRect(0, 0, w, h);
    const rows = 8, bh = h / rows, bw = w / 4;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * bw / 2;
      for (let c = -1; c < 5; c++) {
        const x = c * bw + off + 2, y = r * bh + 2, ww = bw - 4, hh = bh - 4;
        g.fillStyle = `hsl(${244 + rnd() * 16} ${14 + rnd() * 12}% ${36 + rnd() * 14}%)`;
        g.fillRect(x, y, ww, hh);
        g.fillStyle = "rgba(225,215,255,.22)"; g.fillRect(x, y, ww, 2);
        g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(x, y + hh - 3, ww, 3);
        g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(x + ww - 2, y, 2, hh);
        for (let i = 0; i < 46; i++) {
          g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${rnd() * 0.22})` : `rgba(255,255,255,${rnd() * 0.1})`;
          g.fillRect(x + rnd() * ww, y + rnd() * hh, 2, 2);
        }
        if (rnd() < 0.3) {
          g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = 1;
          g.beginPath();
          let cx = x + rnd() * ww, cy = y + rnd() * hh;
          g.moveTo(cx, cy);
          for (let k = 0; k < 4; k++) { cx += (rnd() - 0.5) * 22; cy += (rnd() - 0.5) * 12; g.lineTo(cx, cy); }
          g.stroke();
        }
      }
    }
  });

  const flags = tex(256, 256, (g, w, h) => {
    g.fillStyle = "#0c0920"; g.fillRect(0, 0, w, h);
    const cells = [[0, 0, 128, 96], [128, 0, 128, 64], [128, 64, 128, 96], [0, 96, 80, 96],
      [80, 96, 48, 96], [0, 192, 128, 64], [128, 160, 72, 96], [200, 160, 56, 96]];
    for (const [x, y, ww, hh] of cells) {
      g.fillStyle = `hsl(${238 + rnd() * 14} ${10 + rnd() * 8}% ${21 + rnd() * 10}%)`;
      g.fillRect(x + 3, y + 3, ww - 6, hh - 6);
      g.fillStyle = "rgba(220,210,255,.14)"; g.fillRect(x + 3, y + 3, ww - 6, 2);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(0,0,0,${rnd() * 0.2})`;
        g.fillRect(x + 3 + rnd() * (ww - 6), y + 3 + rnd() * (hh - 6), 2, 2);
      }
    }
  });

  const wood = tex(256, 256, (g, w, h) => {
    const n = 8, pw = w / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = `hsl(${22 + rnd() * 10} ${38 + rnd() * 14}% ${20 + rnd() * 10}%)`;
      g.fillRect(i * pw, 0, pw, h);
      g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(i * pw, 0, 2, h);
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = `rgba(0,0,0,${0.12 + rnd() * 0.18})`;
        g.beginPath();
        const gx = i * pw + 4 + rnd() * (pw - 8);
        g.moveTo(gx, 0);
        g.bezierCurveTo(gx + (rnd() - 0.5) * 8, h * 0.3, gx + (rnd() - 0.5) * 8, h * 0.7, gx, h);
        g.stroke();
      }
    }
  });

  const sky = tex(512, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#07051c"); grad.addColorStop(0.45, "#1f1466");
    grad.addColorStop(0.8, "#4a2aa0"); grad.addColorStop(1, "#6d3fbf");
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      g.fillStyle = `rgba(235,230,255,${0.3 + rnd() * 0.7})`;
      const s = rnd() < 0.08 ? 2 : 1;
      g.fillRect(rnd() * w, rnd() * h * 0.62, s, s);
    }
    const mx = w * 0.64, my = h * 0.27;
    const glow = g.createRadialGradient(mx, my, 10, mx, my, 120);
    glow.addColorStop(0, "rgba(230,220,255,.55)"); glow.addColorStop(1, "rgba(230,220,255,0)");
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.fillStyle = "#f1ecff"; g.beginPath(); g.arc(mx, my, 34, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(150,130,220,.35)";
    [[-10, -6, 8], [8, 10, 6], [12, -12, 4]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(mx + dx, my + dy, r, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = "rgba(70,40,150,.55)";
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.ellipse(rnd() * w, h * (0.32 + rnd() * 0.3), 60 + rnd() * 90, 10 + rnd() * 12, 0, 0, Math.PI * 2);
      g.fill();
    }
    // distant keep: towers, spires, a few lit windows
    g.fillStyle = "#0b0722";
    const base = h * 0.86;
    [[30, 120, 46], [90, 170, 40], [150, 110, 60], [230, 210, 44], [290, 140, 56], [360, 190, 38], [410, 120, 70], [480, 160, 40]]
      .forEach(([x, th, tw]) => {
        g.fillRect(x, base - th, tw, th + 80);
        g.beginPath(); g.moveTo(x - 4, base - th); g.lineTo(x + tw / 2, base - th - tw * 1.1); g.lineTo(x + tw + 4, base - th); g.fill();
        for (let k = 0; k < 4; k++) {
          if (rnd() < 0.55) {
            g.fillStyle = rnd() < 0.7 ? "#ffb347" : "#b18cff";
            g.fillRect(x + 6 + rnd() * (tw - 14), base - th + 14 + rnd() * (th - 20), 4, 7);
            g.fillStyle = "#0b0722";
          }
        }
      });
    g.fillRect(0, base, w, h - base);
  });

  const radial = (stops) => tex(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(([o, c]) => r.addColorStop(o, c));
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
  const glowTex = radial([[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]);

  const flameTex = tex(64, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h * 0.68, 2, w / 2, h * 0.6, w * 0.5);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.28, "rgba(214,180,255,.95)");
    r.addColorStop(0.62, "rgba(140,80,255,.6)");
    r.addColorStop(1, "rgba(90,40,220,0)");
    g.fillStyle = r;
    g.beginPath();
    g.moveTo(w / 2, 4);
    g.bezierCurveTo(w * 0.95, h * 0.45, w * 0.92, h * 0.9, w / 2, h - 4);
    g.bezierCurveTo(w * 0.08, h * 0.9, w * 0.05, h * 0.45, w / 2, 4);
    g.fill();
  });

  const glintTex = tex(64, 64, (g, w, h) => {
    const c = w / 2;
    g.fillStyle = "#fff";
    g.beginPath(); g.moveTo(c, 0); g.lineTo(c + 3, c - 3); g.lineTo(w, c); g.lineTo(c + 3, c + 3);
    g.lineTo(c, h); g.lineTo(c - 3, c + 3); g.lineTo(0, c); g.lineTo(c - 3, c - 3); g.fill();
    const r = g.createRadialGradient(c, c, 0, c, c, 12);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(200,230,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });

  const rayTex = tex(64, 256, (g, w, h) => {
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, "rgba(255,255,255,0)"); v.addColorStop(0.12, "rgba(255,255,255,.9)");
    v.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = v; g.fillRect(0, 0, w, h);
    const s = g.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, "rgba(0,0,0,1)"); s.addColorStop(0.5, "rgba(0,0,0,0)"); s.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = s; g.fillRect(0, 0, w, h);
  });

  /* ── scene ─────────────────────────────────────────────────── */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0828);
  scene.fog = new THREE.FogExp2(0x160c40, 0.056);

  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 60);

  const mat = {
    stone: (rx, ry) => new THREE.MeshLambertMaterial({ map: again(stone, rx, ry) }),
    gold: new THREE.MeshPhongMaterial({ color: 0xc8922c, emissive: 0x2a1604, specular: 0xffe6a0, shininess: 70 }),
    darkGold: new THREE.MeshPhongMaterial({ color: 0x6b4614, emissive: 0x120900, specular: 0xd9b060, shininess: 40 }),
    iron: new THREE.MeshLambertMaterial({ color: 0x1b1630 })
  };

  const W = 10, LEN = 20, ZC = -2, ZFAR = -12, WALL = 6;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, LEN),
    new THREE.MeshPhongMaterial({ map: again(flags, 4, 8), specular: 0x3a2f70, shininess: 24 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, ZC);
  scene.add(floor);

  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(LEN, WALL), mat.stone(LEN / 2, WALL / 2));
    wall.rotation.y = -side * Math.PI / 2;
    wall.position.set(side * W / 2, WALL / 2, ZC);
    scene.add(wall);
  });

  // far wall, with the arched window cut out of it
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-W / 2, 0); wallShape.lineTo(W / 2, 0); wallShape.lineTo(W / 2, WALL);
  wallShape.absarc(0, WALL, W / 2, 0, Math.PI, false);
  wallShape.lineTo(-W / 2, 0);
  const archPath = (hw, y0, top, cls = THREE.Path) => {
    const p = new cls();
    p.moveTo(-hw, y0); p.lineTo(hw, y0); p.lineTo(hw, top);
    p.absarc(0, top, hw, 0, Math.PI, false);
    p.lineTo(-hw, y0);
    return p;
  };
  const WIN_HW = 1.85, WIN_Y0 = 1.15, WIN_TOP = 5.1;
  wallShape.holes.push(archPath(WIN_HW, WIN_Y0, WIN_TOP));
  const farWall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape, 24), mat.stone(0.5, 0.5));
  farWall.position.z = ZFAR;
  scene.add(farWall);

  // gilded window frame
  const frameShape = archPath(WIN_HW + 0.28, WIN_Y0 - 0.24, WIN_TOP, THREE.Shape);
  frameShape.holes.push(archPath(WIN_HW, WIN_Y0, WIN_TOP));
  const windowFrame = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 20 }), mat.gold);
  windowFrame.position.z = ZFAR - 0.1;
  scene.add(windowFrame);

  // mullions
  [-0.62, 0.62].forEach((x) => {
    const h = WIN_TOP + Math.sqrt(WIN_HW * WIN_HW - x * x) - WIN_Y0;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.08), mat.darkGold);
    bar.position.set(x, WIN_Y0 + h / 2, ZFAR);
    scene.add(bar);
  });
  [2.4, 3.6, 4.8].forEach((y) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(WIN_HW * 2, 0.08, 0.08), mat.darkGold);
    bar.position.set(0, y, ZFAR);
    scene.add(bar);
  });

  // the night beyond the window
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(16, 11),
    new THREE.MeshBasicMaterial({ map: sky, fog: false }));
  skyPlane.position.set(0, 4.2, ZFAR - 5);
  scene.add(skyPlane);

  // ribbed barrel vault
  const vaultGeo = new THREE.CylinderGeometry(W / 2, W / 2, LEN, 22, 1, true, Math.PI / 2, Math.PI);
  vaultGeo.rotateX(Math.PI / 2);
  const vault = new THREE.Mesh(vaultGeo, new THREE.MeshLambertMaterial({ map: again(wood, 6, 3), side: THREE.BackSide }));
  vault.position.set(0, WALL, ZC);
  scene.add(vault);

  const ribZ = [-11, -8, -5, -2, 1, 4, 7];
  ribZ.forEach((z) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(W / 2 - 0.08, 0.14, 5, 22, Math.PI), mat.darkGold);
    rib.position.set(0, WALL, z);
    scene.add(rib);
    [-1, 1].forEach((side) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.6, WALL, 0.6), mat.stone(0.3, 3));
      col.position.set(side * (W / 2 - 0.3), WALL / 2, z);
      scene.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.8), mat.gold);
      cap.position.set(side * (W / 2 - 0.3), WALL - 0.11, z);
      scene.add(cap);
    });
  });

  /* ── light ─────────────────────────────────────────────────── */
  scene.add(new THREE.HemisphereLight(0x5b47d6, 0x07040f, 0.6));
  const moon = new THREE.DirectionalLight(0xc9b8ff, 0.9);
  moon.position.set(0, 7, ZFAR - 4);
  moon.target.position.set(0, 0, 2);
  scene.add(moon, moon.target);

  // torches: violet fire in iron sconces
  const flames = [];
  const torchZ = [-9.5, -3.5, 2.5];
  torchZ.forEach((z, i) => {
    [-1, 1].forEach((side) => {
      const x = side * (W / 2 - 0.25);
      const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.06, 0.34, 6), mat.iron);
      sconce.position.set(x, 2.9, z);
      scene.add(sconce);
      const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      flame.scale.set(0.56, 1.02, 1);
      flame.position.set(x - side * 0.05, 3.42, z);
      scene.add(flame);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x8a5cff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      halo.scale.set(2.9, 2.9, 1);
      halo.position.copy(flame.position);
      scene.add(halo);
      let light = null;
      if (i < 2) {
        light = new THREE.PointLight(0x9b6bff, 36, 10, 1.6);
        light.position.set(x - side * 0.6, 3.4, z);
        scene.add(light);
      }
      flames.push({ flame, halo, light, phase: rnd() * 10, base: 36 });
    });
  });

  // a hanging lantern throws warm light across one side of the vault
  const lanternPos = new THREE.Vector3(2.5, 6.3, -6.5);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.4, 4), mat.iron);
  chain.position.set(lanternPos.x, lanternPos.y + 1.9, lanternPos.z);
  scene.add(chain);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffb347, fog: false }));
  lantern.position.copy(lanternPos);
  scene.add(lantern);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 6), mat.iron);
  lanternCap.position.set(lanternPos.x, lanternPos.y + 0.42, lanternPos.z);
  scene.add(lanternCap);
  const lanternGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffa040, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  lanternGlow.scale.set(2.6, 2.6, 1);
  lanternGlow.position.copy(lanternPos);
  scene.add(lanternGlow);
  const lanternLight = new THREE.PointLight(0xffa64a, 30, 11, 1.5);
  lanternLight.position.copy(lanternPos);
  scene.add(lanternLight);

  // the crystal
  const crystalGeo = new THREE.OctahedronGeometry(0.76, 0);
  crystalGeo.scale(1, 1.6, 1);
  const crystal = new THREE.Mesh(crystalGeo, new THREE.MeshPhongMaterial({
    color: 0xe6ad3c, emissive: 0x6a3c08, specular: 0xfff2c0, shininess: 110, flatShading: true
  }));
  const CRYSTAL_Y = 3.4, CRYSTAL_Z = -7.6;
  crystal.position.set(0, CRYSTAL_Y, CRYSTAL_Z);
  scene.add(crystal);
  const crystalGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc860, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  crystalGlow.scale.set(4.2, 4.2, 1);
  crystalGlow.position.set(0, CRYSTAL_Y, CRYSTAL_Z - 0.2);
  scene.add(crystalGlow);
  const crystalLight = new THREE.PointLight(0xffc35a, 14, 7, 1.6);
  crystalLight.position.set(0, CRYSTAL_Y - 0.4, CRYSTAL_Z + 0.6);
  scene.add(crystalLight);

  // diamond glints that catch on the crystal's points
  const glints = [0, 1, 2].map((i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex, color: 0xe8f4ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.set(0, 0, 1);
    scene.add(s);
    return { s, phase: i * 1.37 };
  });
  const glintOffsets = [new THREE.Vector3(0, 1.22, 0), new THREE.Vector3(0.76, 0, 0), new THREE.Vector3(0, -1.22, 0)];

  // moonlight falling through the window
  const rays = [-0.8, 0, 0.8].map((x, i) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.9 - i * 0.12, 9.2),
      new THREE.MeshBasicMaterial({ map: rayTex, color: 0xb8a4ff, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    r.rotation.x = 2.1;
    r.rotation.y = x * 0.08;
    r.position.set(x * 0.9, 2.5, -8.0);
    scene.add(r);
    return r;
  });

  // motes of light drifting up through the hall
  const MOTES = 170;
  const motePos = new Float32Array(MOTES * 3);
  const moteSeed = new Float32Array(MOTES);
  for (let i = 0; i < MOTES; i++) {
    motePos[i * 3] = (rnd() - 0.5) * 9;
    motePos[i * 3 + 1] = rnd() * 9;
    motePos[i * 3 + 2] = -11 + rnd() * 16;
    moteSeed[i] = rnd() * 100;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    color: 0xc9b4ff, size: 0.06, sizeAttenuation: true, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  scene.add(motes);

  /* ── size: PS2-ish internal resolution, upscaled pixelated ─── */
  let heroH = 1;
  function resize() {
    heroH = hall.offsetHeight || 1;
    const cw = canvas.clientWidth || hall.clientWidth;
    const ch = canvas.clientHeight || hall.clientHeight;
    const iw = Math.max(240, Math.round(Math.min(640, cw)));
    const ih = Math.max(160, Math.round(iw * ch / cw));
    renderer.setSize(iw, ih, false);
    camera.aspect = cw / ch;
    camera.fov = camera.aspect < 1 ? 74 : 58;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(hall);

  /* ── motion ────────────────────────────────────────────────── */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", (e) => {
    pointer.tx = (e.clientX / innerWidth - 0.5) * 2;
    pointer.ty = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  const look = new THREE.Vector3();
  function frame(t) {
    const p = Math.min(1, Math.max(0, scrollY / heroH));

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    camera.position.set(
      Math.sin(t * 0.07) * 0.55 + pointer.x * 0.35,
      1.75 + Math.sin(t * 0.11) * 0.07 - pointer.y * 0.18,
      6.4 - p * 4.2
    );
    look.set(pointer.x * 0.6, 3.05 - pointer.y * 0.3, -10);
    camera.lookAt(look);

    crystal.rotation.y = t * 0.55;
    crystal.position.y = CRYSTAL_Y + Math.sin(t * 1.25) * 0.13;
    crystalGlow.position.y = crystal.position.y;
    crystalGlow.material.opacity = 0.48 + Math.sin(t * 2.1) * 0.08;

    glints.forEach(({ s, phase }, i) => {
      const cyc = ((t * 0.55 + phase) % 3) / 3;
      const k = cyc < 0.16 ? Math.sin((cyc / 0.16) * Math.PI) : 0;
      const off = glintOffsets[i].clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), crystal.rotation.y);
      s.position.copy(crystal.position).add(off);
      s.scale.set(k * 0.9, k * 0.9, 1);
      s.material.rotation = t * 0.8 + i;
    });

    flames.forEach((f) => {
      const n = Math.sin(t * 9 + f.phase) * 0.5 + Math.sin(t * 13.7 + f.phase * 2) * 0.3 + Math.sin(t * 4.1 + f.phase) * 0.2;
      f.flame.scale.set(0.56 + n * 0.04, 1.02 + n * 0.1, 1);
      f.halo.material.opacity = 0.5 + n * 0.08;
      if (f.light) f.light.intensity = f.base * (0.86 + n * 0.14);
    });
    lanternLight.intensity = 30 * (0.94 + Math.sin(t * 2.3) * 0.06);

    rays.forEach((r, i) => { r.material.opacity = 0.13 + Math.sin(t * 0.4 + i * 1.7) * 0.035; });

    const a = moteGeo.attributes.position.array;
    for (let i = 0; i < MOTES; i++) {
      a[i * 3 + 1] += 0.004 + (moteSeed[i] % 1) * 0.004;
      a[i * 3] += Math.sin(t * 0.6 + moteSeed[i]) * 0.0016;
      if (a[i * 3 + 1] > 9) a[i * 3 + 1] = 0;
    }
    moteGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
  }

  /* ── loop: ~30 fps, only while the hall is on screen ───────── */
  let running = false, rafId = 0, last = 0, acc = 0, clock = 0, first = true;
  const STEP = 1 / 30;
  function loop(now) {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    acc += dt;
    if (acc < STEP) return;
    clock += acc; acc = 0;
    frame(clock);
    if (first) { first = false; hall.classList.add("is-live"); }
  }
  function setRunning(on) {
    if (on === running || reduced) return;
    running = on;
    if (on) { last = performance.now(); rafId = requestAnimationFrame(loop); }
    else cancelAnimationFrame(rafId);
  }

  // build step: export a still of the hall and the stone tile the page reuses
  if (posterMode) {
    clock = 7.3; frame(clock);
    window.__poster = canvas.toDataURL("image/jpeg", 0.86);
    window.__stone = stone.image.toDataURL("image/png");
    hall.classList.add("is-live");
    return;
  }

  if (reduced) {
    frame(4); hall.classList.add("is-live");
    addEventListener("resize", () => frame(4));
    return;
  }

  new IntersectionObserver((entries) => setRunning(entries[0].isIntersecting && !document.hidden)).observe(hall);
  document.addEventListener("visibilitychange", () => setRunning(!document.hidden && hall.getBoundingClientRect().bottom > 0));
  setRunning(true);
}
