const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const threeStage = document.querySelector("#threeStage");
const ENABLE_THREE_BOUQUET = false;
const scoreEl = document.querySelector("#score");
const targetEl = document.querySelector("#target");
const timeEl = document.querySelector("#time");
const stageLabel = document.querySelector("#stageLabel");
const stageTitle = document.querySelector("#stageTitle");
const hint = document.querySelector("#hint");
const startOverlay = document.querySelector("#startOverlay");
const finishOverlay = document.querySelector("#finishOverlay");
const finalBouquetCanvas = document.querySelector("#finalBouquet");
const finalBouquetCtx = finalBouquetCanvas.getContext("2d");
const overlayText = document.querySelector("#overlayText");
const mainButton = document.querySelector("#mainButton");
const restartButton = document.querySelector("#restartButton");
const resetButton = document.querySelector("#resetButton");
const confirmButton = document.querySelector("#confirmButton");
const stepEls = [...document.querySelectorAll(".step")];
const finishTitle = document.querySelector(".flower-panel h2");
const finishText = document.querySelector(".flower-panel p");

const stages = [
  {
    mode: "catch",
    title: "เก็บกลีบดอกไม้",
    target: 8,
    time: 22,
    hint: "ลากตะกร้าหรือใช้ลูกศรซ้ายขวา เก็บดอกไม้สีสดให้ครบ",
    intro: "ด่าน 1: เก็บดอกไม้ให้ครบ 8 ดอกก่อนหมดเวลา",
  },
  {
    mode: "rhythm",
    title: "กดจังหวะบาน",
    target: 5,
    time: 20,
    hint: "กด Space หรือแตะจอ ตอนดอกไม้เข้าในวงแหวนสีทอง",
    intro: "ด่าน 2: กดให้ตรงจังหวะดอกไม้ 5 ดอก",
  },
  {
    mode: "bouquet",
    title: "จัดช่อดอกไม้",
    target: 6,
    time: 50,
    hint: "ใบไม้ใส่ให้แล้ว จัดกระดาษห่อ 1 ชิ้น ดอกไม้ 4 ดอก และของตกแต่ง 1 ชิ้น แล้วกดตกลง",
    intro: "ด่าน 3: เลือกของจากถาด แล้วจัดเป็นช่อให้นีโม่",
  },
];

const keys = new Set();
const colors = ["#ef5f91", "#ffd66e", "#8b68df", "#ff9a6a", "#ffffff", "#ff8fbd"];
const copy = {
  rhythmGuide: "กดตอนดอกไม้อยู่ในวงนะะ",
  rhythmPerfect: "เก่งเกิ้น",
  rhythmGood: "ดีมั้ก",
  rhythmEarly: "เร็วไปนิด",
  rhythmLate: "ช้าไปนะ",
  rhythmMiss: "พลาดอ่า",
  finalTitle: "ช่อดอกไม้ให้นีโม่นะะ",
  finalText: "ชอบมากเลยนะคั้บ อยากให้ยิ้มเย้อๆ",
};

Object.assign(stages[0], {
  title: "เก็บกลีบ~",
  hint: "ลากตะกร้าหรือใช้ลูกศรซ้ายขวา เก็บดอกไม้สีสดให้ครบนะะ",
  intro: "ด่าน 1: เก็บดอกไม้ให้ครบ 8 ดอกก่อนหมดเวลานะะ",
});
Object.assign(stages[1], {
  title: "กดจังหวะบาน~",
  hint: "กด Space หรือแตะจอ ตอนดอกไม้เข้าในวงแหวนสีทองนะะ",
  intro: "ด่าน 2: กดให้ตรงจังหวะดอกไม้ 5 ดอกน้า",
});
Object.assign(stages[2], {
  title: "จัดช่อดอกไม้~",
});
finishTitle.textContent = copy.finalTitle;
finishText.textContent = copy.finalText;

let stageIndex = 0;
let score = 0;
let timeLeft = stages[0].time;
let running = false;
let waitingForNext = false;
let completionPending = false;
let lastTime = 0;
let basket = { x: 480, y: 500, width: 128, height: 48, speed: 580 };
let falling = [];
let rhythmNotes = [];
let rhythmMessage = "";
let rhythmMessageLife = 0;
let bouquetSlots = [];
let bouquetPieces = [];
let placedPieces = [];
let draggingPiece = null;
let sparkles = [];
let floatingPetals = [];
let threeWorld = null;
let finalBouquetFrame = null;

function field() {
  const box = canvas.getBoundingClientRect();
  return { width: box.width, height: box.height };
}

function resizeGame() {
  const box = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(box.width * ratio);
  canvas.height = Math.round(box.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  basket.y = box.height - 76;
  basket.x = clamp(basket.x, basket.width / 2, box.width - basket.width / 2);
  seedPetals();
  resizeThreeStage();
}

function currentStage() {
  return stages[stageIndex];
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function updateHud() {
  const stage = currentStage();
  stageLabel.textContent = `เกม ${stageIndex + 1} / ${stages.length}`;
  stageTitle.textContent = stage.title;
  hint.textContent = stage.hint;
  scoreEl.textContent = score;
  targetEl.textContent = `/ ${stage.target}`;
  timeEl.textContent = Math.max(0, Math.ceil(timeLeft));
  stepEls.forEach((step, index) => {
    step.classList.toggle("active", index === stageIndex);
    step.classList.toggle("done", index < stageIndex);
  });
  confirmButton.classList.toggle("hidden", stage.mode !== "bouquet");
  confirmButton.disabled = !bouquetComplete();
  const useThree = ENABLE_THREE_BOUQUET && stage.mode === "bouquet" && threeWorld?.ready;
  canvas.classList.toggle("game-hidden", useThree);
  threeStage?.classList.toggle("hidden", !useThree);
  if (useThree) resizeThreeStage();
}

function bouquetComplete() {
  return currentStage().mode === "bouquet" && bouquetSlots.length > 0 && bouquetSlots.every((slot) => slot.piece);
}

function bouquetScore() {
  return placedPieces.filter((piece) => !piece.auto).length;
}

function seedPetals() {
  const { width, height } = field();
  const total = Math.max(20, Math.floor(width / 28));
  floatingPetals = Array.from({ length: total }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 5 + Math.random() * 8,
    speed: 8 + Math.random() * 18,
    drift: -9 + Math.random() * 18,
    color: Math.random() > 0.5 ? "rgba(255,127,175,.32)" : "rgba(255,214,110,.28)",
  }));
}

function makeFallingItem(kind = Math.random() < 0.12 ? "bonus" : "flower") {
  const { width } = field();
  return {
    kind,
    x: 42 + Math.random() * Math.max(60, width - 84),
    y: -50 - Math.random() * 260,
    radius: kind === "bonus" ? 18 : 17 + Math.random() * 6,
    speed: kind === "bonus" ? 160 : 125 + Math.random() * 105,
    sway: Math.random() * Math.PI * 2,
    color: kind === "bonus" ? "#ffd66e" : colors[Math.floor(Math.random() * colors.length)],
  };
}

function setupCatch() {
  falling = Array.from({ length: 7 }, () => makeFallingItem());
  basket.x = field().width / 2;
}

function setupRhythm() {
  const { width, height } = field();
  const laneY = height * 0.52;
  const gap = Math.max(190, width * 0.27);
  rhythmMessage = "";
  rhythmMessageLife = 0;
  rhythmNotes = Array.from({ length: 5 }, (_, index) => ({
    x: width + 120 + index * gap,
    y: laneY,
    radius: 25,
    speed: Math.max(190, width * 0.31),
    color: colors[index % colors.length],
    hit: false,
    sway: Math.random() * Math.PI * 2,
  }));
}

function setupBouquet() {
  const { width, height } = field();
  const cx = width / 2;
  const compact = height < 560;
  const cy = compact ? height * 0.31 : height * 0.38;
  const trayTop = height - (width < 680 ? 148 : 112);

  bouquetSlots = [
    { kind: "flower", label: "ดอก", x: cx - 112, y: cy - 18, radius: 35 },
    { kind: "flower", label: "ดอก", x: cx - 38, y: cy - 82, radius: 35 },
    { kind: "flower", label: "ดอก", x: cx + 38, y: cy - 82, radius: 35 },
    { kind: "flower", label: "ดอก", x: cx + 112, y: cy - 18, radius: 35 },
    { kind: "leaf", label: "ใบ", x: cx - 82, y: cy + 58, radius: 33 },
    { kind: "leaf", label: "ใบ", x: cx + 82, y: cy + 58, radius: 33 },
    { kind: "decor", label: "แต่ง", x: cx, y: cy + 82, radius: 31 },
    { kind: "vase", label: "ห่อช่อ", x: cx, y: cy + 130, radius: 46 },
  ].map((slot) => ({ ...slot, piece: null }));

  const choices = [
    { kind: "vase", color: "#cf4f86", variant: "round" },
    { kind: "vase", color: "#8b68df", variant: "tall" },
    { kind: "vase", color: "#ff9a6a", variant: "wide" },
    { kind: "flower", color: "#ef5f91" },
    { kind: "flower", color: "#ffd66e" },
    { kind: "flower", color: "#8b68df" },
    { kind: "flower", color: "#ff8fbd" },
    { kind: "flower", color: "#ffffff" },
    { kind: "ribbon", color: "#c23378" },
    { kind: "star", color: "#ffd66e" },
    { kind: "heart", color: "#ef5f91" },
  ];

  const columns = width < 680 ? 7 : choices.length;
  const gap = Math.min(66, Math.max(42, (width - 90) / Math.max(1, columns - 1)));
  const startX = (width - gap * (columns - 1)) / 2;
  bouquetPieces = choices.map((choice, index) => ({
    ...choice,
    x: startX + (index % columns) * gap,
    y: trayTop + 38 + Math.floor(index / columns) * 42,
    startX: startX + (index % columns) * gap,
    startY: trayTop + 38 + Math.floor(index / columns) * 42,
    radius: choice.kind === "vase" ? 25 : 22,
    placed: false,
    slot: null,
  }));
  placedPieces = [];
  draggingPiece = null;
  bouquetSlots
    .filter((slot) => slot.kind === "leaf")
    .forEach((slot, index) => {
      const piece = {
        kind: "leaf",
        color: index % 2 ? "#62ba8f" : "#41a676",
        x: slot.x,
        y: slot.y,
        startX: slot.x,
        startY: slot.y,
        radius: 22,
        placed: true,
        slot,
        auto: true,
        sway: Math.random() * Math.PI * 2,
      };
      slot.piece = piece;
      placedPieces.push(piece);
    });
  score = bouquetScore();
  if (ENABLE_THREE_BOUQUET) {
    initThreeStage();
    buildThreeBouquet();
  }
}

function initThreeStage() {
  if (!threeStage || threeWorld?.ready || typeof THREE === "undefined") return;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  threeStage.appendChild(renderer.domElement);

  threeWorld = {
    ready: true,
    renderer,
    scene: new THREE.Scene(),
    camera: new THREE.OrthographicCamera(-4.8, 4.8, 3, -3, 0.1, 100),
    raycaster: new THREE.Raycaster(),
    pointer: new THREE.Vector2(),
    plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
    hitPoint: new THREE.Vector3(),
    offset: new THREE.Vector3(),
    pieceGroups: [],
    viewWidth: 9.6,
    dragging: null,
  };
  threeWorld.camera.position.set(0, -0.55, 8);
  threeWorld.camera.lookAt(0, 0, 0);
  resizeThreeStage();
}

function resizeThreeStage() {
  if (!threeWorld?.ready) return;
  const { width, height } = field();
  if (!width || !height) return;
  const aspect = width / height;
  const viewHeight = 6;
  const viewWidth = viewHeight * aspect;
  threeWorld.viewWidth = viewWidth;
  threeWorld.camera.left = -viewWidth / 2;
  threeWorld.camera.right = viewWidth / 2;
  threeWorld.camera.top = viewHeight / 2;
  threeWorld.camera.bottom = -viewHeight / 2;
  threeWorld.camera.updateProjectionMatrix();
  threeWorld.renderer.setSize(width, height, false);
}

function clearThreeScene() {
  if (!threeWorld?.ready) return;
  while (threeWorld.scene.children.length) {
    const child = threeWorld.scene.children.pop();
    disposeThreeObject(child);
  }
  threeWorld.pieceGroups = [];
}

function disposeThreeObject(object) {
  object.traverse?.((child) => {
    child.geometry?.dispose?.();
    if (Array.isArray(child.material)) child.material.forEach((material) => material.dispose?.());
    else child.material?.dispose?.();
  });
}

function buildThreeBouquet() {
  if (!threeWorld?.ready) return;
  clearThreeScene();
  resizeThreeStage();

  const scene = threeWorld.scene;
  scene.background = null;

  const ambient = new THREE.HemisphereLight(0xffffff, 0xf5a9c7, 2.8);
  scene.add(ambient);

  const key = new THREE.DirectionalLight(0xffffff, 3.2);
  key.position.set(-3, 3.5, 7);
  key.castShadow = true;
  scene.add(key);

  const fill = new THREE.PointLight(0xffb6d1, 2.3, 12);
  fill.position.set(3, -1.5, 4);
  scene.add(fill);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(5.2, threeWorld.viewWidth - 0.5), 3.65, 0.12),
    new THREE.MeshStandardMaterial({
      color: 0xfff6fa,
      roughness: 0.74,
      metalness: 0.02,
      transparent: true,
      opacity: 0.9,
    })
  );
  board.position.set(0, 0.15, -0.18);
  board.receiveShadow = true;
  scene.add(board);

  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(4.4, threeWorld.viewWidth - 0.65), 0.9, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, transparent: true, opacity: 0.92 })
  );
  tray.position.set(0, -2.46, -0.1);
  tray.receiveShadow = true;
  scene.add(tray);

  const slotPositions = [
    [-1.65, 0.85],
    [-0.55, 1.38],
    [0.55, 1.38],
    [1.65, 0.85],
    [-1.2, 0.05],
    [1.2, 0.05],
    [0, 0.45],
    [0, -1.05],
  ];

  bouquetSlots.forEach((slot, index) => {
    slot.wx = slotPositions[index][0];
    slot.wy = slotPositions[index][1];
    slot.piece = null;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(slot.kind === "vase" ? 0.42 : slot.kind === "decor" ? 0.29 : 0.34, 0.026, 12, 64),
      new THREE.MeshStandardMaterial({
        color: slot.kind === "vase" ? 0xa92f68 : 0xd96a9d,
        roughness: 0.6,
        transparent: true,
        opacity: 0.55,
      })
    );
    ring.position.set(slot.wx, slot.wy, 0.02);
    scene.add(ring);
  });

  const guideMaterial = new THREE.LineBasicMaterial({ color: 0xd96a9d, transparent: true, opacity: 0.35 });
  bouquetSlots
    .filter((slot) => slot.kind === "flower" || slot.kind === "leaf")
    .forEach((slot) => {
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(slot.wx, slot.wy - 0.25, -0.02),
        new THREE.Vector3(0, bouquetSlots.find((item) => item.kind === "vase").wy + 0.15, -0.02),
      ]);
      scene.add(new THREE.Line(geometry, guideMaterial));
    });

  const columns = threeWorld.viewWidth < 6 ? 5 : 7;
  const gap = Math.min(0.72, (threeWorld.viewWidth - 0.8) / Math.max(1, columns - 1));
  const startX = (-gap * (columns - 1)) / 2;
  const startY = -2.3;
  bouquetPieces.forEach((piece, index) => {
    piece.wx = startX + (index % columns) * gap;
    piece.wy = startY - Math.floor(index / columns) * 0.43;
    piece.startWx = piece.wx;
    piece.startWy = piece.wy;
    piece.placed = false;
    piece.slot = null;

    const group = createThreePiece(piece);
    group.position.set(piece.wx, piece.wy, 0.25);
    group.userData.piece = piece;
    piece.group = group;
    scene.add(group);
    threeWorld.pieceGroups.push(group);
  });
}

function createThreePiece(piece) {
  if (piece.kind === "flower") return createThreeFlower(piece.color);
  if (piece.kind === "vase") return createThreeVase(piece.color, piece.variant);
  if (piece.kind === "leaf") return createThreeLeaf(piece.color);
  if (piece.kind === "ribbon") return createThreeRibbon(piece.color);
  if (piece.kind === "star") return createThreeStar(piece.color);
  return createThreeHeart(piece.color);
}

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.48,
    metalness: options.metalness ?? 0.03,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
  });
}

function createThreeFlower(color) {
  const group = new THREE.Group();
  const petalMat = material(color);
  const centerMat = material(0xffd66e, { roughness: 0.32 });
  const petalGeo = new THREE.SphereGeometry(0.16, 24, 14);
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.scale.set(0.82, 1.28, 0.34);
    petal.position.set(Math.cos(angle) * 0.23, Math.sin(angle) * 0.23, 0.05);
    petal.rotation.z = angle;
    petal.castShadow = true;
    group.add(petal);
  }
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 12), centerMat);
  center.position.z = 0.13;
  center.castShadow = true;
  group.add(center);
  group.userData.radius = 0.38;
  return group;
}

function createThreeVase(color, variant = "round") {
  const group = new THREE.Group();
  const vaseMat = material(color, { roughness: 0.38 });
  const body =
    variant === "tall"
      ? new THREE.CylinderGeometry(0.24, 0.34, 0.82, 36)
      : variant === "wide"
        ? new THREE.CylinderGeometry(0.42, 0.54, 0.58, 36)
        : new THREE.CylinderGeometry(0.31, 0.48, 0.68, 36);
  const mesh = new THREE.Mesh(body, vaseMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(variant === "wide" ? 0.42 : 0.3, 0.035, 12, 48), material(0xffffff, { transparent: true, opacity: 0.5 }));
  rim.position.y = variant === "wide" ? 0.29 : 0.36;
  rim.rotation.x = Math.PI / 2;
  group.add(rim);
  group.scale.set(0.72, 0.72, 0.72);
  group.userData.radius = 0.42;
  return group;
}

function createThreeLeaf(color) {
  const group = new THREE.Group();
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 14), material(color));
  leaf.scale.set(0.55, 1.45, 0.22);
  leaf.rotation.z = -0.65;
  leaf.castShadow = true;
  group.add(leaf);
  group.userData.radius = 0.32;
  return group;
}

function createThreeRibbon(color) {
  const group = new THREE.Group();
  const ribbonMat = material(color, { roughness: 0.35 });
  const left = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 3), ribbonMat);
  left.rotation.z = Math.PI / 2;
  left.position.x = -0.19;
  const right = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 3), ribbonMat);
  right.rotation.z = -Math.PI / 2;
  right.position.x = 0.19;
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 10), material(0xa92f68));
  group.add(left, right, center);
  group.userData.radius = 0.35;
  return group;
}

function createThreeStar(color) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? 0.28 : 0.12;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015 }), material(color, { roughness: 0.3 }));
  const group = new THREE.Group();
  mesh.position.z = -0.04;
  group.add(mesh);
  group.userData.radius = 0.34;
  return group;
}

function createThreeHeart(color) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.2);
  shape.bezierCurveTo(-0.44, 0.1, -0.24, 0.42, 0, 0.22);
  shape.bezierCurveTo(0.24, 0.42, 0.44, 0.1, 0, -0.2);
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 }), material(color, { roughness: 0.34 }));
  const group = new THREE.Group();
  group.add(mesh);
  group.userData.radius = 0.34;
  return group;
}

function setupStage(index) {
  stageIndex = index;
  score = 0;
  timeLeft = currentStage().time;
  completionPending = false;
  falling = [];
  rhythmNotes = [];
  bouquetSlots = [];
  bouquetPieces = [];
  placedPieces = [];
  draggingPiece = null;
  sparkles = [];

  if (currentStage().mode === "catch") setupCatch();
  if (currentStage().mode === "rhythm") setupRhythm();
  if (currentStage().mode === "bouquet") setupBouquet();
  updateHud();
}

function showPanel(text, buttonText) {
  overlayText.textContent = text;
  mainButton.textContent = buttonText;
  startOverlay.classList.remove("hidden");
}

function hidePanels() {
  stopFinalBouquetAnimation();
  startOverlay.classList.add("hidden");
  finishOverlay.classList.add("hidden");
}

function startStage() {
  hidePanels();
  running = true;
  waitingForNext = false;
  lastTime = performance.now();
}

function passStage() {
  running = false;
  if (stageIndex === stages.length - 1) {
    confirmButton.classList.add("hidden");
    startFinalBouquetAnimation();
    finishOverlay.classList.remove("hidden");
    return;
  }
  waitingForNext = true;
  setupStage(stageIndex + 1);
  showPanel(currentStage().intro, "เล่นด่านต่อไป");
}

function completeStageIfNeeded(delay = 0) {
  if (!running || currentStage().mode === "bouquet" || score < currentStage().target) return false;
  if (completionPending) return true;
  if (delay > 0) {
    completionPending = true;
    const completedStage = stageIndex;
    window.setTimeout(() => {
      if (running && stageIndex === completedStage && score >= currentStage().target) passStage();
    }, delay);
    return true;
  }
  passStage();
  return true;
}

function failStage() {
  running = false;
  showPanel("หมดเวลาแล้ว ลองด่านนี้ใหม่อีกที", "ลองใหม่");
}

function resetAll() {
  stopFinalBouquetAnimation();
  running = false;
  waitingForNext = false;
  setupStage(0);
  finishOverlay.classList.add("hidden");
  showPanel("ถึงนีโม่~ ลองเล่นดู~~", "เริ่มเกม");
}

function drawScene(width, height) {
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#12071d");
  bg.addColorStop(0.48, "#2a1139");
  bg.addColorStop(1, "#541a55");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const moonGlow = ctx.createRadialGradient(width - 96, 78, 2, width - 96, 78, 78);
  moonGlow.addColorStop(0, "rgba(255,235,171,.95)");
  moonGlow.addColorStop(0.42, "rgba(255,214,110,.45)");
  moonGlow.addColorStop(1, "rgba(255,214,110,0)");
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(width - 96, 78, 78, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffedb3";
  ctx.beginPath();
  ctx.arc(width - 96, 78, 34, 0, Math.PI * 2);
  ctx.fill();

  drawCloud(92, 86, 1);
  drawCloud(width * 0.56, 112, 0.84);

  ctx.fillStyle = "rgba(255,255,255,.72)";
  for (let i = 0; i < 42; i += 1) {
    const x = (i * 97) % width;
    const y = 26 + ((i * 53) % Math.max(80, height * 0.42));
    const twinkle = 0.45 + Math.sin(performance.now() / 700 + i) * 0.25;
    ctx.globalAlpha = twinkle;
    ctx.beginPath();
    ctx.arc(x, y, i % 5 === 0 ? 1.9 : 1.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const petal of floatingPetals) {
    ctx.save();
    ctx.translate(petal.x, petal.y);
    ctx.rotate(Math.sin(performance.now() / 900 + petal.x) * 0.8);
    ctx.fillStyle = petal.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, petal.size, petal.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCloud(x, y, scale) {
  ctx.fillStyle = "rgba(255,221,242,.18)";
  ctx.beginPath();
  ctx.arc(x, y, 22 * scale, 0, Math.PI * 2);
  ctx.arc(x + 28 * scale, y - 12 * scale, 30 * scale, 0, Math.PI * 2);
  ctx.arc(x + 64 * scale, y, 22 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlower(item, glow = false) {
  const pulse = Math.sin(performance.now() / 520 + (item.x || 0) * 0.04) * 0.08;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(Math.sin(item.sway || 0) * 0.32 + pulse);
  if (glow) {
    ctx.shadowColor = item.color;
    ctx.shadowBlur = 34;
  }
  const petalGradient = ctx.createRadialGradient(0, 0, 2, 0, 0, item.radius * 2.05);
  petalGradient.addColorStop(0, "#fff7fb");
  petalGradient.addColorStop(0.28, item.color);
  petalGradient.addColorStop(1, shadeColor(item.color, -18));
  ctx.fillStyle = petalGradient;
  for (let i = 0; i < 8; i += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.ellipse(0, -item.radius * (1.04 + pulse), item.radius * 0.42, item.radius * 1.06, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.82;
  for (let i = 0; i < 8; i += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.ellipse(0, -item.radius * 0.66, item.radius * 0.34, item.radius * 0.72, 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  const center = ctx.createRadialGradient(0, 0, 1, 0, 0, item.radius * 0.62);
  center.addColorStop(0, "#fff7c8");
  center.addColorStop(1, "#f3b23b");
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, item.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(112,74,40,.24)";
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * item.radius * 0.18, Math.sin(a) * item.radius * 0.18, item.radius * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function shadeColor(hex, percent) {
  if (!hex || !hex.startsWith("#")) return hex;
  const value = parseInt(hex.slice(1), 16);
  const amount = Math.round(2.55 * percent);
  const r = clamp((value >> 16) + amount, 0, 255);
  const g = clamp(((value >> 8) & 0xff) + amount, 0, 255);
  const b = clamp((value & 0xff) + amount, 0, 255);
  return `rgb(${r},${g},${b})`;
}

function drawStar(item, glow = false) {
  ctx.save();
  ctx.translate(item.x, item.y);
  if (glow) {
    ctx.shadowColor = "#ffd66e";
    ctx.shadowBlur = 26;
  }
  ctx.fillStyle = "#ffd66e";
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? item.radius * 1.2 : item.radius * 0.55;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBasket() {
  const { x, y, width, height } = basket;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(255,255,255,.36)";
  ctx.beginPath();
  ctx.ellipse(0, height / 2 + 8, width * 0.5, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#b97845";
  ctx.beginPath();
  ctx.roundRect(-width / 2, -height / 2, width, height, 17);
  ctx.fill();
  ctx.strokeStyle = "#70471f";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -height / 2, width * 0.34, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.28)";
  ctx.lineWidth = 2;
  for (let i = -44; i <= 44; i += 22) {
    ctx.beginPath();
    ctx.moveTo(i, -height / 2 + 8);
    ctx.lineTo(i + 18, height / 2 - 8);
    ctx.stroke();
  }
  ctx.restore();
}

function addSparkles(x, y, color, amount = 14) {
  for (let i = 0; i < amount; i += 1) {
    sparkles.push({
      x,
      y,
      vx: -145 + Math.random() * 290,
      vy: -210 + Math.random() * 130,
      life: 0.62,
      color,
    });
  }
}

function updateCatch(dt) {
  const { width, height } = field();
  if (keys.has("ArrowLeft") || keys.has("a")) basket.x -= basket.speed * dt;
  if (keys.has("ArrowRight") || keys.has("d")) basket.x += basket.speed * dt;
  basket.x = clamp(basket.x, basket.width / 2, width - basket.width / 2);

  for (const item of falling) {
    item.y += item.speed * dt;
    item.sway += dt * 3.6;
    const insideX = Math.abs(item.x - basket.x) < basket.width / 2 + item.radius;
    const insideY = Math.abs(item.y - basket.y) < basket.height / 2 + item.radius;
    if (insideX && insideY) {
      const gain = item.kind === "bonus" ? 2 : 1;
      score = Math.min(currentStage().target, score + gain);
      if (item.kind === "bonus") timeLeft += 1.5;
      addSparkles(item.x, item.y, item.color, item.kind === "bonus" ? 24 : 14);
      Object.assign(item, makeFallingItem());
    }
    if (item.y > height + 48) Object.assign(item, makeFallingItem());
  }
}

function updateRhythm(dt) {
  const { width } = field();
  const hitX = width * 0.24;
  rhythmMessageLife = Math.max(0, rhythmMessageLife - dt);
  for (const note of rhythmNotes) {
    if (note.hit) continue;
    note.x -= note.speed * dt;
    note.sway += dt * 5;
    if (note.x < hitX - 76) {
      note.x = width + 140;
      note.sway = Math.random() * Math.PI * 2;
      timeLeft = Math.max(0, timeLeft - 1.2);
      rhythmMessage = copy.rhythmMiss;
      rhythmMessageLife = 0.5;
    }
  }
}

function updateBouquet(dt) {
  if (draggingPiece) draggingPiece.sway = (draggingPiece.sway || 0) + dt * 5;
  placedPieces.forEach((piece, index) => {
    if (piece.kind === "flower" || piece.kind === "leaf") {
      piece.sway = (piece.sway || index) + dt * (1.8 + index * 0.08);
    }
  });
}

function updateSparkles(dt) {
  for (const sparkle of sparkles) {
    sparkle.x += sparkle.vx * dt;
    sparkle.y += sparkle.vy * dt;
    sparkle.vy += 380 * dt;
    sparkle.life -= dt;
  }
  sparkles = sparkles.filter((sparkle) => sparkle.life > 0);
}

function updatePetals(dt) {
  const { width, height } = field();
  for (const petal of floatingPetals) {
    petal.y += petal.speed * dt;
    petal.x += petal.drift * dt;
    if (petal.y > height + 20) {
      petal.y = -20;
      petal.x = Math.random() * width;
    }
  }
}

function update(dt) {
  if (completionPending) {
    updatePetals(dt);
    updateSparkles(dt);
    updateHud();
    return;
  }
  timeLeft -= dt;
  updatePetals(dt);
  if (currentStage().mode === "catch") updateCatch(dt);
  if (currentStage().mode === "rhythm") updateRhythm(dt);
  if (currentStage().mode === "bouquet") updateBouquet(dt);
  updateSparkles(dt);
  updateHud();
  completeStageIfNeeded(900);
  if (running && timeLeft <= 0) failStage();
}

function drawCatchStage(width, height) {
  ctx.fillStyle = "rgba(216,103,154,.84)";
  ctx.fillRect(0, height - 48, width, 48);
  ctx.fillStyle = "rgba(255,255,255,.23)";
  for (let x = 10; x < width; x += 28) ctx.fillRect(x, height - 34 - Math.sin(x) * 4, 4, 18);
  falling.forEach((item) => (item.kind === "bonus" ? drawStar(item, true) : drawFlower(item)));
  drawBasket();
}

function drawRhythmStage(width, height) {
  const hitX = width * 0.24;
  const laneY = height * 0.52;
  ctx.save();
  ctx.strokeStyle = "rgba(169,47,104,.22)";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(hitX, laneY);
  ctx.lineTo(width - 62, laneY);
  ctx.stroke();
  ctx.strokeStyle = "#ffd66e";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(hitX, laneY, 49 + Math.sin(performance.now() / 150) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#5e344b";
  ctx.font = "800 22px Kanit, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(copy.rhythmGuide, width / 2, 76);
  ctx.restore();

  rhythmNotes.forEach((note) => {
    if (!note.hit) drawFlower(note, Math.abs(note.x - hitX) < 52);
  });

  for (let i = 0; i < rhythmNotes.length; i += 1) {
    ctx.fillStyle = rhythmNotes[i].hit ? "#a92f68" : "rgba(169,47,104,.18)";
    ctx.beginPath();
    ctx.arc(width / 2 - 56 + i * 28, 112, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (rhythmMessageLife > 0) {
    ctx.globalAlpha = rhythmMessageLife / 0.5;
    ctx.fillStyle = [copy.rhythmPerfect, copy.rhythmGood].includes(rhythmMessage) ? "#a92f68" : "#c0454f";
    ctx.font = "800 38px Kanit, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(rhythmMessage, width / 2, height * 0.3);
    ctx.globalAlpha = 1;
  }
}

function drawBouquetStage(width, height) {
  const cx = width / 2;
  const trayHeight = width < 680 ? 134 : 92;
  const trayTop = height - trayHeight - 26;
  const vaseSlot = bouquetSlots.find((slot) => slot.kind === "vase");
  const t = performance.now() / 1000;

  ctx.save();
  const spotlight = ctx.createRadialGradient(cx, height * 0.36, 20, cx, height * 0.42, Math.min(390, width * 0.48));
  spotlight.addColorStop(0, "rgba(255,214,237,.34)");
  spotlight.addColorStop(0.55, "rgba(155,124,255,.18)");
  spotlight.addColorStop(1, "rgba(255,198,229,0)");
  ctx.fillStyle = spotlight;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(35,13,48,.24)";
  ctx.strokeStyle = "rgba(255,186,223,.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(Math.max(24, cx - 270), 56, Math.min(540, width - 48), trayTop - 78, 30);
  ctx.fill();
  ctx.stroke();

  if (vaseSlot) {
    ctx.fillStyle = "rgba(255,255,255,.08)";
    ctx.beginPath();
    ctx.ellipse(cx, vaseSlot.y + 44, Math.min(190, width * 0.27), 30, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(Math.sin(t * 1.2) * 2, Math.sin(t * 0.9) * 1.5);
    const paper = ctx.createLinearGradient(cx - 135, vaseSlot.y - 118, cx + 135, vaseSlot.y + 92);
    paper.addColorStop(0, "rgba(255,249,253,.42)");
    paper.addColorStop(0.46, "rgba(255,154,202,.22)");
    paper.addColorStop(1, "rgba(155,124,255,.22)");
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.moveTo(cx - 148, vaseSlot.y - 122);
    ctx.quadraticCurveTo(cx - 70, vaseSlot.y - 64, cx, vaseSlot.y - 38);
    ctx.quadraticCurveTo(cx + 70, vaseSlot.y - 64, cx + 148, vaseSlot.y - 122);
    ctx.lineTo(cx + 76, vaseSlot.y + 74);
    ctx.quadraticCurveTo(cx, vaseSlot.y + 106, cx - 76, vaseSlot.y + 74);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255,226,244,.36)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 125, vaseSlot.y - 96);
    ctx.quadraticCurveTo(cx, vaseSlot.y - 22, cx + 125, vaseSlot.y - 96);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = "rgba(255,255,255,.07)";
  ctx.beginPath();
  ctx.ellipse(cx, trayTop - 4, Math.min(220, width * 0.28), 24, 0, 0, Math.PI * 2);
  ctx.fill();

  if (vaseSlot) {
    ctx.strokeStyle = "rgba(124,235,184,.42)";
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    bouquetSlots
      .filter((slot) => slot.kind === "flower" || slot.kind === "leaf")
      .forEach((slot) => {
        const sway = Math.sin(t * 1.7 + slot.x * 0.02) * 8;
        ctx.beginPath();
        ctx.moveTo(vaseSlot.x, vaseSlot.y - 20);
        ctx.bezierCurveTo(vaseSlot.x + sway * 0.5, vaseSlot.y - 72, slot.x - sway, slot.y + 46, slot.x, slot.y + 16);
        ctx.stroke();
      });
  }

  ctx.strokeStyle = "rgba(255,154,202,.42)";
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 7]);
  bouquetSlots
    .filter((slot) => !slot.piece)
    .forEach((slot) => {
      ctx.beginPath();
      if (slot.kind === "vase") {
        ctx.moveTo(slot.x - 54, slot.y - 38);
        ctx.quadraticCurveTo(slot.x, slot.y - 62, slot.x + 54, slot.y - 38);
        ctx.lineTo(slot.x + 36, slot.y + 42);
        ctx.quadraticCurveTo(slot.x, slot.y + 58, slot.x - 36, slot.y + 42);
        ctx.closePath();
      } else {
        ctx.arc(slot.x, slot.y, slot.radius, 0, Math.PI * 2);
      }
      ctx.fillStyle = "rgba(255,255,255,.1)";
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,232,245,.82)";
      ctx.font = "800 13px Kanit, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(slot.label, slot.x, slot.y + 5);
      ctx.setLineDash([8, 7]);
    });
  ctx.setLineDash([]);

  const tray = ctx.createLinearGradient(24, trayTop, width - 24, trayTop + trayHeight);
  tray.addColorStop(0, "rgba(255,245,251,.94)");
  tray.addColorStop(0.58, "rgba(255,225,242,.94)");
  tray.addColorStop(1, "rgba(237,221,255,.94)");
  ctx.fillStyle = tray;
  ctx.strokeStyle = "rgba(255,255,255,.56)";
  ctx.beginPath();
  ctx.roundRect(24, trayTop, width - 48, trayHeight, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fff4fb";
  ctx.font = "800 19px Kanit, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("จัดช่อดอกไม้ให้นีโม่", cx, 48);
  ctx.font = "700 13px Kanit, sans-serif";
  ctx.fillStyle = "#8d5c76";
  ctx.fillText("ถาดตัวเลือก", cx, trayTop + 20);
  ctx.restore();

  placedPieces
    .slice()
    .sort((a, b) => pieceLayer(a) - pieceLayer(b))
    .forEach((piece) => drawBouquetPiece(piece, piece === draggingPiece));
  bouquetPieces.forEach((piece) => {
    if (!piece.placed) drawBouquetPiece(piece, piece === draggingPiece);
  });
}

function pieceLayer(piece) {
  if (piece.kind === "leaf") return 1;
  if (piece.kind === "flower") return 2;
  if (piece.kind === "vase") return 3;
  return 4;
}

function drawBouquetPiece(piece, glow = false) {
  if (!piece.placed && !glow) {
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,.72)";
    ctx.strokeStyle = "rgba(217,76,155,.12)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(piece.x - 27, piece.y - 27, 54, 54, 14);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (piece.kind === "flower") {
    const wind = piece.placed ? Math.sin(performance.now() / 850 + piece.x * 0.025) : 0;
    return drawFlower(
      {
        ...piece,
        x: piece.x + wind * 4,
        y: piece.y + Math.sin(performance.now() / 1050 + piece.y * 0.02) * (piece.placed ? 2 : 0),
        radius: piece.placed ? 24 : piece.radius,
        sway: (piece.sway || 0) + performance.now() / 760,
      },
      glow
    );
  }
  ctx.save();
  ctx.translate(piece.x, piece.y);
  if (!piece.placed) ctx.scale(0.78, 0.78);
  if (glow) {
    ctx.shadowColor = piece.color;
    ctx.shadowBlur = 24;
  }
  ctx.fillStyle = piece.color;
  if (piece.kind === "vase") {
    const wrapGlow = ctx.createLinearGradient(-42, -52, 42, 50);
    wrapGlow.addColorStop(0, "#fff4fb");
    wrapGlow.addColorStop(0.34, piece.color);
    wrapGlow.addColorStop(1, shadeColor(piece.color, -24));
    ctx.fillStyle = wrapGlow;

    if (piece.variant === "tall") {
      ctx.beginPath();
      ctx.moveTo(-36, -44);
      ctx.quadraticCurveTo(-8, -20, 0, -8);
      ctx.quadraticCurveTo(8, -20, 36, -44);
      ctx.lineTo(28, 42);
      ctx.quadraticCurveTo(0, 55, -28, 42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.28)";
      ctx.beginPath();
      ctx.moveTo(-28, -24);
      ctx.quadraticCurveTo(0, -2, 28, -24);
      ctx.strokeStyle = "rgba(255,255,255,.42)";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (piece.variant === "wide") {
      ctx.beginPath();
      ctx.moveTo(-46, -30);
      ctx.quadraticCurveTo(-16, -50, 0, -24);
      ctx.quadraticCurveTo(16, -50, 46, -30);
      ctx.lineTo(32, 38);
      ctx.quadraticCurveTo(0, 55, -32, 38);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.22)";
      ctx.beginPath();
      ctx.moveTo(-40, -22);
      ctx.lineTo(36, 28);
      ctx.moveTo(40, -22);
      ctx.lineTo(-36, 28);
      ctx.strokeStyle = "rgba(255,255,255,.34)";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-42, -36);
      ctx.quadraticCurveTo(-12, -48, 0, -18);
      ctx.quadraticCurveTo(12, -48, 42, -36);
      ctx.lineTo(30, 38);
      ctx.quadraticCurveTo(0, 55, -30, 38);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.34)";
      ctx.beginPath();
      ctx.moveTo(-27, -20);
      ctx.quadraticCurveTo(0, -2, 27, -20);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255,255,255,.42)";
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(255,255,255,.46)";
    ctx.beginPath();
    ctx.roundRect(-22, 2, 44, 8, 999);
    ctx.fill();
  }
  if (piece.kind === "leaf") {
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 36, Math.PI / 4 + Math.sin(performance.now() / 900 + piece.x) * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 20);
    ctx.lineTo(8, -20);
    ctx.stroke();
  }
  if (piece.kind === "ribbon") {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-32, -18);
    ctx.lineTo(-32, 18);
    ctx.closePath();
    ctx.moveTo(0, 0);
    ctx.lineTo(32, -18);
    ctx.lineTo(32, 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (piece.kind === "star") drawStar({ x: 0, y: 0, radius: 20, color: piece.color }, glow);
  if (piece.kind === "heart") {
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.bezierCurveTo(-28, -4, -16, -28, 0, -12);
    ctx.bezierCurveTo(16, -28, 28, -4, 0, 18);
    ctx.fill();
  }
  ctx.restore();
}

function drawSparkles() {
  for (const sparkle of sparkles) {
    ctx.globalAlpha = Math.max(0, sparkle.life / 0.62);
    ctx.fillStyle = sparkle.color;
    ctx.beginPath();
    ctx.arc(sparkle.x, sparkle.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function startFinalBouquetAnimation() {
  stopFinalBouquetAnimation();
  const tick = (now) => {
    renderFinalBouquet(now);
    finalBouquetFrame = window.requestAnimationFrame(tick);
  };
  finalBouquetFrame = window.requestAnimationFrame(tick);
}

function stopFinalBouquetAnimation() {
  if (finalBouquetFrame) {
    window.cancelAnimationFrame(finalBouquetFrame);
    finalBouquetFrame = null;
  }
}

function renderFinalBouquet(now = performance.now()) {
  const out = finalBouquetCtx;
  const width = finalBouquetCanvas.width;
  const height = finalBouquetCanvas.height;
  out.clearRect(0, 0, width, height);

  const vaseSlot = bouquetSlots.find((slot) => slot.kind === "vase");
  const chosenVase = placedPieces.find((piece) => piece.kind === "vase");
  const chosenDecor = placedPieces.find((piece) => ["ribbon", "star", "heart"].includes(piece.kind));
  const placed = placedPieces.filter((piece) => piece.slot);
  const sway = Math.sin(now / 900) * 5;

  out.save();
  out.translate(width / 2, 0);
  const baseY = 294;
  const scale = 0.78;
  const sourceCenterX = vaseSlot?.x ?? field().width / 2;
  const sourceBaseY = vaseSlot?.y ?? field().height * 0.62;
  const mappedPieces = placed.map((piece, index) => ({
    piece,
    x: (piece.slot.x - sourceCenterX) * scale + Math.sin(now / 1000 + index) * (piece.kind === "flower" ? 4 : 2),
    y:
      baseY +
      (piece.slot.y - sourceBaseY) * scale +
      (piece.kind === "leaf" ? -46 : 0) +
      Math.sin(now / 1200 + index * 0.7) * (piece.kind === "flower" ? 5 : 2),
  }));

  out.strokeStyle = "#3f9b73";
  out.lineWidth = 5.5;
  out.lineCap = "round";
  mappedPieces
    .filter(({ piece }) => piece.kind === "flower" || piece.kind === "leaf")
    .forEach(({ piece, x, y }, index) => {
    out.beginPath();
    out.moveTo(0, baseY - 22);
    out.bezierCurveTo(sway * 0.4, baseY - 86, x * 0.65 - sway, y + 66, x, y + 22);
    out.stroke();
  });

  mappedPieces
    .filter(({ piece }) => piece.kind === "leaf")
    .forEach(({ piece, x, y }, index) => drawFinalLeaf(out, x, y, index % 2 ? 48 + sway : -48 + sway, piece.color));

  drawFinalWrap(out, chosenVase?.color || "#d94c9b", chosenVase?.variant || "round", now);

  mappedPieces
    .filter(({ piece }) => piece.kind === "flower")
    .forEach(({ piece, x, y }, index) => {
      drawFinalFlower(out, x, y, 24 + (index % 2) * 2, piece.color, now / 700 + index);
    });

  const decorMapped = mappedPieces.find(({ piece }) => ["ribbon", "star", "heart"].includes(piece.kind));
  const decorDrift = Math.sin(now / 850) * 2.4;
  if (decorMapped?.piece.kind === "star") drawFinalStar(out, decorMapped.x + decorDrift, decorMapped.y - 2, 23, decorMapped.piece.color);
  else if (decorMapped?.piece.kind === "heart") drawFinalHeart(out, decorMapped.x + decorDrift, decorMapped.y - 2, 25, decorMapped.piece.color);
  else drawFinalRibbon(out, (decorMapped?.x ?? 0) + decorDrift, decorMapped?.y ?? 248, decorMapped?.piece.color || "#c23378");

  out.restore();
}

function drawFinalFlower(out, x, y, radius, color, sway = 0) {
  out.save();
  out.translate(x, y);
  out.rotate(Math.sin(sway) * 0.08);
  const gradient = out.createRadialGradient(0, 0, 2, 0, 0, radius * 2.1);
  gradient.addColorStop(0, "#fff8fc");
  gradient.addColorStop(0.3, color);
  gradient.addColorStop(1, shadeColor(color, -16));
  out.fillStyle = gradient;
  for (let i = 0; i < 9; i += 1) {
    out.rotate((Math.PI * 2) / 9);
    out.beginPath();
    out.ellipse(0, -radius, radius * 0.42, radius * 1.08, 0, 0, Math.PI * 2);
    out.fill();
  }
  out.globalAlpha = 0.84;
  for (let i = 0; i < 9; i += 1) {
    out.rotate((Math.PI * 2) / 9);
    out.beginPath();
    out.ellipse(0, -radius * 0.64, radius * 0.31, radius * 0.68, 0.05, 0, Math.PI * 2);
    out.fill();
  }
  out.globalAlpha = 1;
  out.fillStyle = "#ffd66e";
  out.beginPath();
  out.arc(0, 0, radius * 0.44, 0, Math.PI * 2);
  out.fill();
  out.fillStyle = "rgba(112,74,40,.22)";
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    out.beginPath();
    out.arc(Math.cos(a) * radius * 0.18, Math.sin(a) * radius * 0.18, radius * 0.045, 0, Math.PI * 2);
    out.fill();
  }
  out.restore();
}

function drawFinalLeaf(out, x, y, angle, color) {
  out.save();
  out.translate(x, y);
  out.rotate((angle * Math.PI) / 180);
  out.fillStyle = color;
  out.beginPath();
  out.ellipse(0, 0, 16, 42, 0, 0, Math.PI * 2);
  out.fill();
  out.strokeStyle = "rgba(255,255,255,.42)";
  out.lineWidth = 2;
  out.beginPath();
  out.moveTo(0, 30);
  out.lineTo(0, -30);
  out.stroke();
  out.restore();
}

function drawFinalWrap(out, color, variant = "round", now = 0) {
  out.save();
  out.translate(Math.sin(now / 1200) * 1.4, Math.sin(now / 1500) * 0.8);
  const left = out.createLinearGradient(-120, 182, 0, 350);
  left.addColorStop(0, "#fff7fc");
  left.addColorStop(0.42, "#ffd7eb");
  left.addColorStop(1, shadeColor(color, 16));
  const right = out.createLinearGradient(120, 182, 0, 350);
  right.addColorStop(0, "#fff7fc");
  right.addColorStop(0.42, shadeColor(color, 28));
  right.addColorStop(1, shadeColor(color, -4));
  const front = out.createLinearGradient(-78, 220, 78, 350);
  front.addColorStop(0, "#fff4fb");
  front.addColorStop(0.55, "#ffd8eb");
  front.addColorStop(1, shadeColor(color, 10));

  const topLift = variant === "tall" ? -14 : variant === "wide" ? 8 : 0;
  const spread = variant === "wide" ? 128 : variant === "tall" ? 94 : 112;

  out.fillStyle = left;
  out.beginPath();
  out.moveTo(-spread, 198 + topLift);
  out.quadraticCurveTo(-58, 172 + topLift, 0, 224);
  out.lineTo(-36, 346);
  out.quadraticCurveTo(-12, 358, 0, 346);
  out.closePath();
  out.fill();

  out.fillStyle = right;
  out.beginPath();
  out.moveTo(spread, 198 + topLift);
  out.quadraticCurveTo(58, 172 + topLift, 0, 224);
  out.lineTo(36, 346);
  out.quadraticCurveTo(12, 358, 0, 346);
  out.closePath();
  out.fill();

  out.fillStyle = front;
  out.beginPath();
  out.moveTo(-92, 224);
  out.quadraticCurveTo(0, 270, 92, 224);
  out.lineTo(42, 342);
  out.quadraticCurveTo(0, 372, -42, 342);
  out.closePath();
  out.fill();

  out.strokeStyle = "rgba(255,255,255,.46)";
  out.lineWidth = 2;
  out.beginPath();
  out.moveTo(-spread + 18, 204 + topLift);
  out.quadraticCurveTo(-48, 188 + topLift, -4, 228);
  out.moveTo(spread - 18, 204 + topLift);
  out.quadraticCurveTo(48, 188 + topLift, 4, 228);
  out.stroke();

  out.strokeStyle = "rgba(217,76,155,.28)";
  out.lineWidth = 4;
  out.beginPath();
  out.moveTo(-74, 252);
  out.quadraticCurveTo(0, 288, 74, 252);
  out.stroke();

  out.fillStyle = "rgba(255,255,255,.34)";
  out.beginPath();
  out.roundRect(-38, 270, 76, 9, 999);
  out.fill();
  out.restore();
}

function drawFinalRibbon(out, x, y, color) {
  out.save();
  out.translate(x, y);
  out.fillStyle = color;
  out.beginPath();
  out.moveTo(0, 0);
  out.bezierCurveTo(-30, -28, -76, -16, -86, 18);
  out.bezierCurveTo(-45, 22, -20, 16, 0, 0);
  out.fill();
  out.beginPath();
  out.moveTo(0, 0);
  out.bezierCurveTo(30, -28, 76, -16, 86, 18);
  out.bezierCurveTo(45, 22, 20, 16, 0, 0);
  out.fill();
  out.fillStyle = shadeColor(color, -18);
  out.beginPath();
  out.arc(0, 0, 15, 0, Math.PI * 2);
  out.fill();
  out.restore();
}

function drawFinalStar(out, x, y, radius, color) {
  out.save();
  out.translate(x, y);
  out.fillStyle = color;
  out.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    out.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  out.closePath();
  out.fill();
  out.restore();
}

function drawFinalHeart(out, x, y, radius, color) {
  out.save();
  out.translate(x, y);
  out.scale(radius / 28, radius / 28);
  out.fillStyle = color;
  out.beginPath();
  out.moveTo(0, 18);
  out.bezierCurveTo(-30, -5, -17, -30, 0, -14);
  out.bezierCurveTo(17, -30, 30, -5, 0, 18);
  out.fill();
  out.restore();
}

function frame(now) {
  const dt = Math.min(0.034, (now - lastTime) / 1000 || 0);
  lastTime = now;
  const { width, height } = field();
  if (ENABLE_THREE_BOUQUET && currentStage().mode === "bouquet" && threeWorld?.ready) {
    if (running) update(dt);
    renderThreeBouquet(now);
    requestAnimationFrame(frame);
    return;
  }
  ctx.clearRect(0, 0, width, height);
  drawScene(width, height);
  if (running) update(dt);
  if (currentStage().mode === "catch") drawCatchStage(width, height);
  if (currentStage().mode === "rhythm") drawRhythmStage(width, height);
  if (currentStage().mode === "bouquet") drawBouquetStage(width, height);
  drawSparkles();
  requestAnimationFrame(frame);
}

function renderThreeBouquet(now) {
  if (!threeWorld?.ready) return;
  threeWorld.scene.rotation.y = Math.sin(now / 2400) * 0.055;
  threeWorld.scene.rotation.x = Math.sin(now / 3200) * 0.018;
  bouquetPieces.forEach((piece) => {
    if (!piece.group) return;
    if (piece.kind === "flower" && !piece.placed) piece.group.rotation.z = Math.sin(now / 500 + piece.startWx) * 0.08;
    if (piece === draggingPiece) piece.group.rotation.z += 0.035;
  });
  threeWorld.renderer.render(threeWorld.scene, threeWorld.camera);
}

function moveBasketTo(clientX) {
  const rect = canvas.getBoundingClientRect();
  basket.x = clamp(clientX - rect.left, basket.width / 2, rect.width - basket.width / 2);
}

function hitRhythm() {
  if (!running || currentStage().mode !== "rhythm") return;
  const { width } = field();
  const hitX = width * 0.24;
  const note = rhythmNotes
    .filter((item) => !item.hit)
    .sort((a, b) => Math.abs(a.x - hitX) - Math.abs(b.x - hitX))[0];
  if (!note) return;
  const distance = Math.abs(note.x - hitX);
  if (distance <= 52) {
    note.hit = true;
    score += 1;
    rhythmMessage = distance <= 24 ? copy.rhythmPerfect : copy.rhythmGood;
    rhythmMessageLife = 0.5;
    addSparkles(note.x, note.y, note.color, distance <= 24 ? 26 : 16);
    updateHud();
    completeStageIfNeeded(900);
  } else {
    rhythmMessage = note.x > hitX ? copy.rhythmEarly : copy.rhythmLate;
    rhythmMessageLife = 0.5;
    timeLeft = Math.max(0, timeLeft - 0.8);
  }
}

function grabBouquetPiece(clientX, clientY) {
  if (!running || currentStage().mode !== "bouquet") return;
  if (ENABLE_THREE_BOUQUET && threeWorld?.ready) return grabThreePiece(clientX, clientY);
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const allPieces = [...placedPieces, ...bouquetPieces].reverse();
  const piece = allPieces.find((item) => !item.auto && Math.hypot(x - item.x, y - item.y) <= item.radius + 24);
  if (!piece) return;
  if (piece.placed) {
    piece.slot.piece = null;
    piece.slot = null;
    piece.placed = false;
    placedPieces = placedPieces.filter((item) => item !== piece);
    score = bouquetScore();
  }
  draggingPiece = piece;
  updateHud();
}

function dragBouquetPiece(clientX, clientY) {
  if (!draggingPiece) return;
  if (ENABLE_THREE_BOUQUET && threeWorld?.ready) return dragThreePiece(clientX, clientY);
  const rect = canvas.getBoundingClientRect();
  draggingPiece.x = clientX - rect.left;
  draggingPiece.y = clientY - rect.top;
}

function dropBouquetPiece() {
  if (!draggingPiece) return;
  if (ENABLE_THREE_BOUQUET && threeWorld?.ready) return dropThreePiece();
  const slot = bouquetSlots.find((item) => {
    if (item.piece) return false;
    if (!canPlaceInSlot(draggingPiece, item)) return false;
    return Math.hypot(draggingPiece.x - item.x, draggingPiece.y - item.y) <= item.radius + 22;
  });
  if (slot) {
    draggingPiece.placed = true;
    draggingPiece.slot = slot;
    draggingPiece.x = slot.x;
    draggingPiece.y = slot.y;
    slot.piece = draggingPiece;
    placedPieces.push(draggingPiece);
    score = bouquetScore();
    addSparkles(slot.x, slot.y, draggingPiece.color, 16);
  } else {
    draggingPiece.x = draggingPiece.startX;
    draggingPiece.y = draggingPiece.startY;
  }
  draggingPiece = null;
  updateHud();
}

function pointerToThreePoint(clientX, clientY) {
  const rect = threeStage.getBoundingClientRect();
  threeWorld.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  threeWorld.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  threeWorld.raycaster.setFromCamera(threeWorld.pointer, threeWorld.camera);
  threeWorld.raycaster.ray.intersectPlane(threeWorld.plane, threeWorld.hitPoint);
  return threeWorld.hitPoint;
}

function pieceFromObject(object) {
  let current = object;
  while (current) {
    if (current.userData?.piece) return current.userData.piece;
    current = current.parent;
  }
  return null;
}

function grabThreePiece(clientX, clientY) {
  const point = pointerToThreePoint(clientX, clientY);
  threeWorld.raycaster.setFromCamera(threeWorld.pointer, threeWorld.camera);
  const hits = threeWorld.raycaster.intersectObjects(threeWorld.pieceGroups, true);
  const piece = hits.map((hit) => pieceFromObject(hit.object)).find(Boolean);
  if (!piece || piece.auto) return;

  if (piece.placed) {
    piece.slot.piece = null;
    piece.slot = null;
    piece.placed = false;
    placedPieces = placedPieces.filter((item) => item !== piece);
    score = bouquetScore();
  }

  draggingPiece = piece;
  threeWorld.dragging = piece;
  threeWorld.offset.copy(piece.group.position).sub(point);
  piece.group.position.z = 0.72;
  updateHud();
}

function dragThreePiece(clientX, clientY) {
  if (!draggingPiece || !threeWorld?.ready) return;
  const point = pointerToThreePoint(clientX, clientY);
  const halfW = threeWorld.viewWidth / 2;
  draggingPiece.group.position.x = clamp(point.x + threeWorld.offset.x, -halfW + 0.3, halfW - 0.3);
  draggingPiece.group.position.y = clamp(point.y + threeWorld.offset.y, -2.85, 2.2);
  draggingPiece.wx = draggingPiece.group.position.x;
  draggingPiece.wy = draggingPiece.group.position.y;
}

function dropThreePiece() {
  if (!draggingPiece || !threeWorld?.ready) return;
  const piece = draggingPiece;
  const slot = bouquetSlots.find((item) => {
    if (item.piece) return false;
    if (!canPlaceInSlot(piece, item)) return false;
    return Math.hypot(piece.group.position.x - item.wx, piece.group.position.y - item.wy) <= 0.58;
  });

  if (slot) {
    piece.placed = true;
    piece.slot = slot;
    piece.group.position.set(slot.wx, slot.wy, slot.kind === "vase" ? 0.24 : slot.kind === "decor" ? 0.62 : 0.46);
    slot.piece = piece;
    placedPieces.push(piece);
    score = bouquetScore();
    addSparkles(field().width / 2, field().height / 2, piece.color, 18);
  } else {
    piece.group.position.set(piece.startWx, piece.startWy, 0.25);
    piece.wx = piece.startWx;
    piece.wy = piece.startWy;
  }

  draggingPiece = null;
  threeWorld.dragging = null;
  updateHud();
}

function canPlaceInSlot(piece, slot) {
  if (slot.kind === "vase") return piece.kind === "vase";
  if (slot.kind === "flower") return piece.kind === "flower";
  if (slot.kind === "leaf") return piece.kind === "leaf";
  if (slot.kind === "decor") return ["ribbon", "star", "heart"].includes(piece.kind);
  return false;
}

canvas.addEventListener("pointerdown", (event) => {
  canvas.setPointerCapture(event.pointerId);
  if (currentStage().mode === "catch") moveBasketTo(event.clientX);
  if (currentStage().mode === "rhythm") hitRhythm();
  if (currentStage().mode === "bouquet") grabBouquetPiece(event.clientX, event.clientY);
});

canvas.addEventListener("pointermove", (event) => {
  if (event.buttons && currentStage().mode === "catch") moveBasketTo(event.clientX);
  if (event.buttons && currentStage().mode === "bouquet") dragBouquetPiece(event.clientX, event.clientY);
});

canvas.addEventListener("pointerup", dropBouquetPiece);
canvas.addEventListener("pointercancel", dropBouquetPiece);

if (threeStage) {
  threeStage.addEventListener("pointerdown", (event) => {
    if (currentStage().mode !== "bouquet") return;
    event.preventDefault();
    threeStage.setPointerCapture(event.pointerId);
    grabBouquetPiece(event.clientX, event.clientY);
  });

  threeStage.addEventListener("pointermove", (event) => {
    if (!event.buttons || currentStage().mode !== "bouquet") return;
    event.preventDefault();
    dragBouquetPiece(event.clientX, event.clientY);
  });

  threeStage.addEventListener("pointerup", (event) => {
    if (currentStage().mode !== "bouquet") return;
    event.preventDefault();
    dropBouquetPiece();
  });

  threeStage.addEventListener("pointercancel", dropBouquetPiece);
}

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  keys.add(event.key);
  if (event.code === "Space") {
    event.preventDefault();
    hitRhythm();
  }
});

window.addEventListener("keyup", (event) => keys.delete(event.key));
window.addEventListener("resize", () => {
  resizeGame();
  if (!finishOverlay.classList.contains("hidden")) {
    startFinalBouquetAnimation();
    return;
  }
  if (!running) {
    setupStage(stageIndex);
    if (!waitingForNext) {
      showPanel(stageIndex === 0 ? "ถึงนีโม่~ ลองเล่นดู~~" : currentStage().intro, stageIndex === 0 ? "เริ่มเกม" : "เล่นด่านต่อไป");
    }
  }
});

mainButton.addEventListener("click", () => {
  if (!waitingForNext && !running && timeLeft <= 0) setupStage(stageIndex);
  startStage();
});

restartButton.addEventListener("click", resetAll);
resetButton.addEventListener("click", resetAll);
confirmButton.addEventListener("click", () => {
  if (running && bouquetComplete()) passStage();
});

resizeGame();
resetAll();
requestAnimationFrame(frame);
