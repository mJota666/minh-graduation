import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js";

const COLORS = {
  ink: 0x17354a,
  background: 0xc3d1d8,
  campus: 0xf2ebdd,
  middle: 0xb9c9d0,
  road: 0x2f4254,
  sidewalk: 0xd6dfe1,
  paving: 0xb7c7ca,
  lane: 0x9caebb,
  bridge: 0x7894a6,
  bridgeRail: 0x38566c,
  callout: "#f6fbfd",
  hcmus: "#006a69",
  nowzone: "#174acf",
};

const BUILDINGS = {
  campus: { walls: 0x6598b0, trim: 0x294c64, roof: 0x28617f, glass: 0x1c405b },
  neighbors: { walls: 0xb98261, trim: 0x70462f, roof: 0x875133, glass: 0x63432f },
  nowzone: { walls: 0x677fb4, trim: 0x2d3e6f, roof: 0x354881, glass: 0x202d59 },
};

export function createCampusMap(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.append(renderer.domElement);
  container.querySelector(".map-loading")?.setAttribute("hidden", "");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.background);
  const camera = new THREE.OrthographicCamera(-15, 15, 20, -20, 0.1, 100);
  camera.up.set(0, 0, -1);
  scene.add(new THREE.HemisphereLight(0xf5fbff, 0x788c95, 1.15));
  const sun = new THREE.DirectionalLight(0xfff8ee, 1.55);
  sun.position.set(-12, 24, 16);
  scene.add(sun);

  const root = new THREE.Group();
  scene.add(root);

  const facadePanels = [];
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const shadowContext = shadowCanvas.getContext("2d");
  shadowContext.shadowBlur = 18;
  shadowContext.shadowColor = "#244958";
  shadowContext.fillStyle = "#244958";
  shadowContext.fillRect(20, 20, 88, 88);
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false, opacity: .29,
  });

  function slab(width, depth, x, z, color, height = .12) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0 }),
    );
    mesh.position.set(x, height / 2, z);
    root.add(mesh);
    return mesh;
  }

  function building(label, x, z, width, depth, height = 1.7, finish = BUILDINGS.campus) {
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.46, depth * 1.46), shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x + .14, .172, z + .18);
    root.add(shadow);

    const walls = slab(width, depth, x, z, finish.walls, height - .19);
    walls.position.y += .19;
    slab(width, depth, x, z, finish.trim, .19);
    const roofEdge = slab(width + .04, depth + .04, x, z, finish.trim, .14);
    roofEdge.position.y = height - .015;
    const roof = slab(width - .15, depth - .15, x, z, finish.roof, .075);
    roof.position.y = height + .085;
    for (let y = .43; y < height - .25; y += .43) {
      facadePanels.push(
        [x, y, z + depth / 2, width * .83, .17, .022, finish.glass],
        [x, y, z - depth / 2, width * .83, .17, .022, finish.glass],
        [x + width / 2, y, z, .022, .17, depth * .77, finish.glass],
        [x - width / 2, y, z, .022, .17, depth * .77, finish.glass],
      );
    }
    const labelSize = label.length > 7
      ? Math.min(width / 5.1, 1.65)
      : THREE.MathUtils.clamp(Math.min(width, depth) * .43, .54, .96);
    addLabel(label, x, z, height + .18, { size: labelSize, color: "#ffffff" });
  }

  function labelTexture(text, color, background) {
    const lines = text.split("\n");
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 160 * lines.length;
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (background) {
      context.fillStyle = background;
      context.beginPath();
      context.roundRect(20, 18, 728, canvas.height - 36, 36);
      context.fill();
    }
    context.fillStyle = color;
    context.textAlign = "center";
    context.textBaseline = "middle";
    lines.forEach((line, index) => {
      const fontSize = line.length > 18 ? 82 : 108;
      context.font = `600 ${fontSize}px 'Be Vietnam Pro', sans-serif`;
      context.fillText(line, 384, 82 + index * 160, 700);
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    return texture;
  }

  function addLabel(text, x, z, y = .4, { size = 1.4, color = "#071a2f", background = null } = {}) {
    const texture = labelTexture(text, color, background);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    }));
    sprite.position.set(x, y, z);
    sprite.scale.set(size * 5.1, size * 1.15 * texture.image.height / 160, 1);
    sprite.renderOrder = 10;
    root.add(sprite);
    return sprite;
  }

  slab(22.3, 18.64, -4.51, .92, COLORS.campus);
  slab(12.4, 3.2, -1.8, -15.1, COLORS.middle);
  slab(12.4, 5.2, -1.8, -19.4, COLORS.campus);
  slab(3.5, 43, 8.6, -4, COLORS.road, .1);
  slab(.9, 43, 6.35, -4, COLORS.sidewalk, .13);

  for (let z = -24; z <= 17; z += 2.2) slab(.06, 1.15, 8.6, z, COLORS.lane, .13);
  const roadLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 1.25),
    new THREE.MeshBasicMaterial({ map: labelTexture("NGUYỄN VĂN CỪ", "#ffffff"), transparent: true, depthWrite: false }),
  );
  roadLabel.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  roadLabel.position.set(8.6, .17, 3.8);
  root.add(roadLabel);

  building("Lê Hồng Phong · 235", -1.8, -19.6, 9.2, 3.5, 2.15, BUILDINGS.neighbors);
  building("Nhà xuất bản Giáo dục · 231", -1.8, -15.1, 9.2, 1.7, 1.1, BUILDINGS.neighbors);

  // Trace the supplied plan in image coordinates. Rotate once so NVC is on the right.
  const planScale = .04;
  const planX = (imageY) => (imageY - 395) * planScale;
  const planZ = (imageX) => (275 - imageX) * planScale;
  function planRect(left, top, right, bottom) {
    return [
      planX((top + bottom) / 2),
      planZ((left + right) / 2),
      (bottom - top) * planScale,
      (right - left) * planScale,
    ];
  }

  const [schoolX, schoolZ, schoolWidth, schoolDepth] = planRect(0, 28, 28, 544);
  slab(schoolWidth, schoolDepth, schoolX, schoolZ, COLORS.middle, .15);

  [
    ["Giảng\nđường 2", 48, 15, 105, 83, 1.05],
    ["H", 61, 118, 105, 170, .85],
    ["F", 108, 101, 427, 152, 1.5],
    ["CĂN TIN", 73, 180, 103, 336, .9],
    ["C", 130, 152, 165, 336, 1.45],
    ["B", 216, 152, 252, 336, 1.45],
    ["A", 318, 152, 352, 336, 1.45],
    ["E", 399, 152, 433, 336, 1.45],
    ["I", 128, 345, 228, 503, 2.05],
    ["Giảng\nđường 1", 328, 381, 387, 438, 1.55],
    ["Văn phòng\nthông tin", 337, 438, 388, 495, .95],
    ["Trung tâm\ntin học", 418, 487, 466, 544, 1],
  ].forEach(([label, left, top, right, bottom, height]) => {
    building(label, ...planRect(left, top, right, bottom), height);
  });

  [
    [40, 92, 53, 173],
    [40, 173, 114, 186],
    [103, 186, 114, 512],
    [260, 171, 302, 340], // Courtyard between B and A.
    [114, 340, 416, 350],
    [259, 350, 302, 544], // Walkway in from the main gate.
    [117, 512, 259, 528],
    [302, 512, 416, 528],
    [398, 350, 416, 512], // Parking access beside GD1.
    [398, 528, 416, 544],
  ].forEach((bounds) => {
    const [x, z, width, depth] = planRect(...bounds);
    slab(width, depth, x, z, COLORS.paving, .15);
  });

  const trunkGeometry = new THREE.CylinderGeometry(.075, .11, .48, 8);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x806d59, roughness: 1 });
  const crownGeometry = new THREE.IcosahedronGeometry(.46, 2);
  const crownMaterials = [0x28724b, 0x39865a, 0x216647].map(color => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  const meetingX = planX(465);
  const meetingZ = planZ(240);
  for (const imageX of [240, 314]) {
    const z = planZ(imageX);
    slab(5.6, .78, planX(424), z, 0x81a17c, .16);
    for (let imageY = 365; imageY <= 485; imageY += 20) {
      const x = planX(imageY);
      const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
      trunk.position.set(x, .37, z);
      const crown = new THREE.Mesh(crownGeometry, crownMaterials[((imageY - 365) / 20) % crownMaterials.length]);
      crown.position.set(x, .78, z);
      crown.scale.set(1.08, 1, .91);
      root.add(trunk, crown);
    }
  }
  const meetingRing = new THREE.Mesh(
    new THREE.RingGeometry(.56, .71, 32),
    new THREE.MeshBasicMaterial({ color: 0xe18d0b, side: THREE.DoubleSide }),
  );
  meetingRing.rotation.x = -Math.PI / 2;
  meetingRing.position.set(meetingX, .22, meetingZ);
  root.add(meetingRing);
  addLabel("ĐIỂM HẸN", meetingX - .3, meetingZ + .9, 1.15, {
    size: .88, color: "#382308", background: "#ffbf49",
  });

  const flagpole = new THREE.Mesh(
    new THREE.CylinderGeometry(.05, .1, .85, 12),
    new THREE.MeshStandardMaterial({ color: COLORS.ink, roughness: .7 }),
  );
  flagpole.position.set(planX(317), .52, planZ(286));
  root.add(flagpole);
  const flag = slab(.12, .44, flagpole.position.x, planZ(291), 0xc03e35, .25);
  flag.position.y = .87;
  addLabel("CỘT CỜ", flagpole.position.x, flagpole.position.z, 1, { size: .57, background: COLORS.callout });

  const mainGateZ = planZ(280);
  const parkingGateZ = planZ(406);
  [[30, 97], [115, 259], [302, 393]].forEach(([left, right]) => {
    slab(.1, (right - left) * planScale, planX(530), planZ((left + right) / 2), COLORS.ink, .38);
  });
  slab(1, 1.72, 6.35, mainGateZ, COLORS.paving, .16);
  addLabel("CỔNG CHÍNH", 5.06, mainGateZ, .55, { size: .74, background: COLORS.callout });

  function parkingMarker(label, x, z, labelX = x - 1.25, labelZ = z) {
    const marker = new THREE.Mesh(
      new THREE.CylinderGeometry(.48, .48, .16, 32),
      new THREE.MeshStandardMaterial({ color: COLORS.ink, roughness: .7 }),
    );
    marker.position.set(x, .28, z);
    root.add(marker);
    addLabel("P", x, z, .75, { size: .72, color: "#ffffff" });
    if (label) addLabel(label, labelX, labelZ, .55, { size: .68, background: "rgba(248,252,255,.9)" });
  }

  slab(1.45, 1.1, 6.05, parkingGateZ, COLORS.paving, .16);
  parkingMarker("BÃI XE", 6.05, parkingGateZ, 4.25, parkingGateZ);

  const schoolSide = 6.35;
  const mallSide = 11.1;
  const bridgeZ = -19.15;
  const bridgeRise = 2.2;
  const bridgeWidth = 1.2;
  const stairsTopZ = bridgeZ - bridgeWidth / 2;
  const stairsFootZ = stairsTopZ - 2.2;
  const schoolWalkX = 5.48;
  const schoolTurnZ = bridgeZ + bridgeWidth / 2 + .35;
  // From Nguyễn Văn Cừ, the left end of the Nowzone frontage is toward -z.
  const parkingZ = -23.35;
  const mallParkingX = 13.9;
  slab(1.6, 10.6, mallSide, -19.15, COLORS.sidewalk, .13);
  slab(.9, schoolTurnZ - stairsFootZ + .8, 5.45, (schoolTurnZ + stairsFootZ) / 2 - .1, COLORS.sidewalk, .13);
  building("NOWZONE", 14.3, -19.25, 4.7, 5.6, 2.7, BUILDINGS.nowzone);
  const windows = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ roughness: .58 }),
    facadePanels.length,
  );
  const panel = new THREE.Object3D();
  facadePanels.forEach(([x, y, z, width, height, depth, color], index) => {
    panel.position.set(x, y, z);
    panel.scale.set(width, height, depth);
    panel.updateMatrix();
    windows.setMatrixAt(index, panel.matrix);
    windows.setColorAt(index, new THREE.Color(color));
  });
  root.add(windows);
  slab(4.3, 1.45, 13.15, parkingZ, COLORS.sidewalk, .16);
  const ramp = slab(2.6, 1.35, mallParkingX, parkingZ, 0x536b78, .12);
  ramp.position.y = .41;
  ramp.rotation.z = -.18;
  parkingMarker("XUỐNG HẦM", mallParkingX, parkingZ, mallParkingX + .8, parkingZ + .9);
  slab(.22, 1.05, 12.06, -21.15, 0xb92027, .95);
  addLabel("HAIDILAO", 13.35, -21.15, 1.18, { size: .78, color: "#ffffff", background: "#b92027" });

  const bridgeCenterX = (schoolSide + mallSide) / 2;
  const bridgeSpan = mallSide - schoolSide + bridgeWidth;
  const bridgeDeck = slab(bridgeSpan, bridgeWidth, bridgeCenterX, bridgeZ, COLORS.bridge, .24);
  bridgeDeck.position.y = bridgeRise;
  for (const edge of [-1, 1]) {
    const railSpan = edge < 0 ? bridgeSpan - 2 * bridgeWidth : bridgeSpan;
    const rail = slab(railSpan, .09, bridgeCenterX, bridgeZ + edge * (bridgeWidth / 2 - .07), COLORS.bridgeRail, .38);
    rail.position.y = bridgeRise + .28;
  }
  for (const x of [schoolSide, mallSide]) {
    slab(.22, .3, x, bridgeZ, COLORS.bridgeRail, bridgeRise);
    const tread = (stairsTopZ - stairsFootZ) / 9;
    for (let step = 0; step < 9; step++) {
      const z = stairsFootZ + (step + .5) * tread;
      slab(bridgeWidth, tread, x, z, 0xb8c7cf, .13 + (step + .5) * bridgeRise / 9);
    }
  }
  addLabel("CẦU ĐI BỘ", bridgeCenterX, bridgeZ - 1.05, bridgeRise + .2, { size: .83, background: COLORS.callout });

  function routeLine(points, color, dashed = false) {
    const xs = points.map(([x]) => x);
    const zs = points.map(([, z]) => z);
    const minX = Math.min(...xs) - .4;
    const minZ = Math.min(...zs) - .4;
    const width = Math.max(...xs) - minX + .4;
    const depth = Math.max(...zs) - minZ + .4;
    const pixelsPerUnit = 48;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * pixelsPerUnit);
    canvas.height = Math.ceil(depth * pixelsPerUnit);
    const context = canvas.getContext("2d");
    context.scale(canvas.width / width, canvas.height / depth);
    context.lineCap = "round";
    context.lineJoin = "round";
    points.forEach(([x, z], index) => {
      if (index === 0) context.moveTo(x - minX, z - minZ);
      else context.lineTo(x - minX, z - minZ);
    });

    if (dashed) context.setLineDash([.5, .38]);
    context.strokeStyle = "#fff9ef";
    context.lineWidth = dashed ? .33 : .52;
    context.stroke();
    context.strokeStyle = color;
    context.lineWidth = dashed ? .2 : .33;
    context.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(minX + width / 2, dashed ? .29 : .24, minZ + depth / 2);
    line.renderOrder = dashed ? 2 : 1;
    return line;
  }

  function bridgeWalkLine(segments, color) {
    const line = new THREE.Group();
    const dashGeometry = new THREE.BoxGeometry(1, .05, .21);
    const material = new THREE.MeshBasicMaterial({ color });
    const axis = new THREE.Vector3(1, 0, 0);
    for (const segment of segments) {
      const length = segment.getLength();
      const direction = segment.getTangent(0);
      for (let start = 0; start < length; start += .82) {
        const end = Math.min(start + .5, length);
        const dash = new THREE.Mesh(dashGeometry, material);
        dash.scale.x = end - start;
        dash.position.copy(segment.getPoint((start + end) / (2 * length)));
        dash.position.y -= .66;
        dash.quaternion.setFromUnitVectors(axis, direction);
        line.add(dash);
      }
    }
    return line;
  }

  function makeRoute(entry, walk, color) {
    const group = new THREE.Group();
    const path = new THREE.CurvePath();
    const waypoints = walk.map(([x, z, rise = 0]) => new THREE.Vector3(x, .95 + rise, z));
    waypoints.slice(1).forEach((point, index) => {
      path.add(new THREE.LineCurve3(waypoints[index], point));
    });
    if (entry) group.add(routeLine(entry, color), routeLine(walk, color, true));
    else group.add(bridgeWalkLine(path.curves, color));
    root.add(group);
    return { group, path, duration: path.getLength() / 2.65 };
  }

  const arrival = [[meetingX, mainGateZ], [meetingX, meetingZ - .48]];
  const routes = {
    hcmus: makeRoute(
      [[9.8, parkingGateZ], [6.05, parkingGateZ]],
      [[5.58, parkingGateZ], [5, parkingGateZ], [5, mainGateZ], ...arrival],
      COLORS.hcmus,
    ),
    nowzone: makeRoute(
      null,
      [
        [mallParkingX, parkingZ], [mallSide, parkingZ], [mallSide, stairsFootZ],
        [mallSide, stairsTopZ, bridgeRise], [mallSide, bridgeZ, bridgeRise],
        [schoolSide, bridgeZ, bridgeRise], [schoolSide, stairsTopZ, bridgeRise],
        [schoolSide, stairsFootZ], [schoolSide, stairsFootZ - .3],
        [schoolWalkX, stairsFootZ - .3], [schoolWalkX, schoolTurnZ],
        [schoolSide, schoolTurnZ], [schoolSide, mainGateZ], ...arrival,
      ],
      COLORS.nowzone,
    ),
  };

  function walkerFrame(stride) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d");
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(31, 25);
    context.lineTo(29, 39);
    context.lineTo(29 - stride, 48);
    context.lineTo(29 - stride * 1.5, 56);
    context.moveTo(29, 39);
    context.lineTo(31 + stride, 49);
    context.lineTo(31 + stride * 1.4, 56);
    context.moveTo(25 - stride, 39);
    context.lineTo(31, 25);
    context.lineTo(37 + stride, 37);
    context.strokeStyle = "#fff9ef";
    context.lineWidth = 10;
    context.stroke();
    context.strokeStyle = "#071a2f";
    context.lineWidth = 5.5;
    context.stroke();
    context.beginPath();
    context.arc(33, 14, 6.5, 0, Math.PI * 2);
    context.fillStyle = "#fff9ef";
    context.fill();
    context.beginPath();
    context.arc(33, 14, 4.8, 0, Math.PI * 2);
    context.fillStyle = "#071a2f";
    context.fill();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  const walkerFrames = [0, 5, 9, 5, 0, -5, -9, -5].map(walkerFrame);
  const walker = new THREE.Sprite(new THREE.SpriteMaterial({
    map: walkerFrames[0], transparent: true, depthTest: false, depthWrite: false,
  }));
  walker.scale.set(2.4, 2.4, 1);
  walker.renderOrder = 11;
  root.add(walker);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let activeRoute = "hcmus";
  let isVisible = false;
  let lastFrame = null;
  let walkTime = 0;
  let walkFacing = 1;

  function setRoute(route) {
    activeRoute = route;
    container.dataset.route = route;
    Object.entries(routes).forEach(([name, value]) => { value.group.visible = name === route; });
    walkTime = motion.matches ? routes[route].duration : 0;
    walkFacing = 1;
    lastFrame = null;
    updateWalker();
    resize();
  }

  function updateCamera() {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;
    const overview = activeRoute === "nowzone";
    const centerX = overview ? 1.2 : -2.5;
    const centerZ = overview ? -6.55 : .9;
    const halfHeight = Math.max(overview ? 18.4 : 10, (overview ? 17.6 : 13.6) / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.position.set(centerX, 38, centerZ + 13);
    camera.lookAt(centerX, 0, centerZ);
    camera.updateProjectionMatrix();
  }

  function resize() {
    updateCamera();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }

  new ResizeObserver(resize).observe(container);

  function updateWalker() {
    const { path, duration } = routes[activeRoute];
    const progress = walkTime / duration;
    walker.position.copy(path.getPoint(progress));
    const direction = path.getTangent(progress);
    if (Math.abs(direction.x) > .1) walkFacing = Math.sign(direction.x);
    const step = Math.floor(walkTime * 12) % walkerFrames.length;
    const frame = walkerFrames[progress === 1 ? 0 : step];
    frame.repeat.x = walkFacing;
    frame.offset.x = walkFacing < 0 ? 1 : 0;
    walker.material.map = frame;
  }

  function draw(now) {
    requestAnimationFrame(draw);
    if (!isVisible) return;
    const { duration } = routes[activeRoute];
    if (walkTime >= duration) return;
    walkTime = motion.matches ? duration : Math.min(duration, walkTime + (now - (lastFrame ?? now)) / 1000);
    lastFrame = now;
    updateWalker();
    renderer.render(scene, camera);
  }

  new IntersectionObserver(([entry]) => {
    isVisible = entry.intersectionRatio >= .25;
    lastFrame = null;
  }, { threshold: .25 }).observe(container);
  setRoute("hcmus");
  requestAnimationFrame(draw);

  return { setRoute };
}
