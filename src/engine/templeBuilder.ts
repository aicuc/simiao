import * as THREE from 'three';
import { HALLS, hallLocalToWorld, type HallConfig, type HallId } from '../data/halls';
import {
  createFlagstoneTextures,
  createRoofTileTextures,
  createWoodTexture,
  createHallFloorTexture,
  createPlaqueTexture,
  createCoupletTexture,
  createTapestryTexture,
  createCushionTexture,
  createGlowSprite,
  createMandalaHaloTexture,
} from './proceduralTextures';
import { IncenseSmokeEmitter } from './smokeSystem';
import { buildSculptedBodhisattva } from './statueBuilder';

export type InteractType =
  | 'door'
  | 'cushion'
  | 'incense'
  | 'woodfish'
  | 'bowl'
  | 'fortune'
  | 'deity'
  | 'courtyard_cauldron'
  | 'divine_gift';

export type TimeMode = 'auto' | 'dawn' | 'day' | 'dusk' | 'night';
export type TimePhase = 'dawn' | 'day' | 'dusk' | 'night';

export interface AutoTimeInfo {
  phase: TimePhase;
  label: string;
  clockText: string;
}

export function resolveTimePhaseFromDate(date: Date = new Date()): AutoTimeInfo {
  const hours = date.getHours();
  const mins = date.getMinutes();
  const dec = hours + mins / 60;
  const clockText = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  if (dec >= 5.5 && dec < 7.5) return { phase: 'dawn', label: '晨钟破晓', clockText };
  if (dec >= 7.5 && dec < 17.0) return { phase: 'day', label: '白昼晴空', clockText };
  if (dec >= 17.0 && dec < 19.0) return { phase: 'dusk', label: '暮鼓晚照', clockText };
  return { phase: 'night', label: '星月禅夜', clockText };
}

interface TimePalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  dirColor: string;
  dirIntensity: number;
  dirPos: [number, number, number];
  celestialColor: string;
  celestialGlowOpacity: number;
  celestialPos: [number, number, number];
  starsOpacity: number;
  mountainColor: string;
  lanternEmissiveScale: number;
  archScale: number;
}

const TIME_PALETTES: Record<TimePhase, TimePalette> = {
  dawn: {
    skyTop: '#243a66',
    skyMid: '#98697c',
    skyHorizon: '#f2a365',
    fogColor: '#3a2c33',
    fogDensity: 0.011,
    hemiSky: '#ffd8b8',
    hemiGround: '#8c6b58',
    hemiIntensity: 1.85,
    dirColor: '#ffc994',
    dirIntensity: 2.35,
    dirPos: [38, 22, 28],
    celestialColor: '#ffe0a3',
    celestialGlowOpacity: 0.9,
    celestialPos: [36, 17, -64],
    starsOpacity: 0.14,
    mountainColor: '#4a4358',
    lanternEmissiveScale: 0.75,
    archScale: 1.45,
  },
  day: {
    skyTop: '#2c68a8',
    skyMid: '#68a4d6',
    skyHorizon: '#cfe5f0',
    fogColor: '#8cb2c9',
    fogDensity: 0.0068,
    hemiSky: '#ffffff',
    hemiGround: '#b8aa96',
    hemiIntensity: 2.55,
    dirColor: '#fff5df',
    dirIntensity: 3.4,
    dirPos: [22, 48, 38],
    celestialColor: '#fff9e6',
    celestialGlowOpacity: 0.95,
    celestialPos: [26, 48, -56],
    starsOpacity: 0.0,
    mountainColor: '#526e85',
    lanternEmissiveScale: 0.25,
    archScale: 1.95,
  },
  dusk: {
    skyTop: '#1c1d3d',
    skyMid: '#7d3f52',
    skyHorizon: '#e87f43',
    fogColor: '#2f2027',
    fogDensity: 0.0125,
    hemiSky: '#ffb48a',
    hemiGround: '#754e3e',
    hemiIntensity: 1.6,
    dirColor: '#ff9b54',
    dirIntensity: 2.15,
    dirPos: [-38, 20, 26],
    celestialColor: '#ffad61',
    celestialGlowOpacity: 0.88,
    celestialPos: [-38, 15, -64],
    starsOpacity: 0.22,
    mountainColor: '#3d2f42',
    lanternEmissiveScale: 1.05,
    archScale: 1.32,
  },
  night: {
    skyTop: '#070b17',
    skyMid: '#181928',
    skyHorizon: '#3b2822',
    fogColor: '#110e15',
    fogDensity: 0.0155,
    hemiSky: '#7c8fb8',
    hemiGround: '#241811',
    hemiIntensity: 0.78,
    dirColor: '#c2d4ff',
    dirIntensity: 0.95,
    dirPos: [-18, 28, 24],
    celestialColor: '#fff0cf',
    celestialGlowOpacity: 0.72,
    celestialPos: [-28, 34, -68],
    starsOpacity: 0.65,
    mountainColor: '#151822',
    lanternEmissiveScale: 1.35,
    archScale: 0.76,
  },
};

interface ArchMatEntry {
  mat: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
}

type ArchMatRegistrar = (mat: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial;

export interface InteractMeta {
  type: InteractType;
  hallId?: HallId;
  cushionIndex?: number;
  giftIndex?: number;
  label: string;
}

export interface HallRuntime {
  config: HallConfig;
  group: THREE.Group;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  doorOpenProgress: number;
  targetDoorOpen: boolean;
  lanternPivot: THREE.Group;
  haloMesh: THREE.Mesh;
  haloOuterMesh: THREE.Mesh;
  hallLight: THREE.PointLight;
  candleFlames: THREE.Mesh[];
  incenseSticks: THREE.Group;
  incenseEmbers: THREE.Mesh[];
  smokeEmitter: IncenseSmokeEmitter;
  malletGroup: THREE.Group;
  malletAnimTime: number;
  bowlRingMesh: THREE.Mesh;
  bowlPulseTime: number;
  fortuneCupGroup: THREE.Group;
  fortuneStickPop: THREE.Mesh;
  fortuneAnimTime: number;
  /** World coordinates of the 3 kneeling cushions [x, y, z] */
  cushionWorldPositions: [number, number, number][];
  /** World entry position just inside the doorway */
  entryWorldPosition: [number, number, number];
  /** World outside porch position */
  outsideWorldPosition: [number, number, number];
  /** World center of deity face for gaze alignment */
  deityFocusWorld: [number, number, number];
}

export interface TempleWorld {
  root: THREE.Group;
  halls: Record<HallId, HallRuntime>;
  interactables: THREE.Object3D[];
  courtyardSmoke: IncenseSmokeEmitter;
  bambooStems: THREE.Group[];
  setTimePhase: (phase: TimePhase) => void;
  update: (dt: number, elapsed: number, playerPos: THREE.Vector3, visitorPositions?: THREE.Vector3[]) => void;
}

/**
 * Generates curved Chinese swept roof geometry with upturned flying eaves (飞檐).
 */
function createChineseRoofGeometry(width: number, depth: number, ridgeHeight: number): THREE.BufferGeometry {
  const segX = 20;
  const segZ = 16;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (width / 2); // -1 .. 1
    const nz = z / (depth / 2); // -1 .. 1

    const absZ = Math.abs(nz);
    const absX = Math.abs(nx);

    // Traditional concave sag curve from ridge (z=0) down to eaves (|nz|=1)
    const sagProfile = Math.pow(Math.max(0, 1 - absZ), 1.38);
    let y = ridgeHeight * sagProfile;

    // Subtle hip taper at extreme X edges + signature upturned corner eaves
    const cornerFactor = Math.pow(absX, 2.2) * Math.pow(absZ, 1.8);
    const eaveCurl = Math.pow(absZ, 3.0) * 0.14 + cornerFactor * 0.42;
    y += eaveCurl;

    // Slight hip bevel at far left/right sides
    if (absX > 0.72) {
      const sideT = (absX - 0.72) / 0.28;
      y -= sideT * ridgeHeight * 0.28 * (1 - absZ);
    }

    pos.setY(i, y);
  }
  geo.computeVertexNormals();
  return geo;
}

function tagInteractable(obj: THREE.Object3D, meta: InteractMeta): void {
  obj.userData.interact = meta;
  obj.traverse((child) => {
    child.userData.interact = meta;
  });
}

function buildStatueMesh(
  hall: HallConfig,
  textureLoader: THREE.TextureLoader,
  width = 2.05,
  height = 2.55,
): THREE.Mesh {
  // High-subdivision geometry displaced in Z by statue depth map for true parallax relief
  const geo = new THREE.PlaneGeometry(width, height, 56, 56);

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    roughness: 0.34,
    metalness: hall.id === 'guanyin' ? 0.18 : 0.72,
    transparent: true,
    alphaTest: 0.42,
    side: THREE.FrontSide,
    emissive: new THREE.Color(hall.lightColor),
    emissiveIntensity: 0.03,
  });

  textureLoader.load(
    hall.statueImage,
    (mapTex) => {
      mapTex.colorSpace = THREE.SRGBColorSpace;
      mapTex.anisotropy = 4;
      mat.map = mapTex;
      mat.needsUpdate = true;
    },
    undefined,
    () => {
      // Graceful fallback emissive golden silhouette if image not found
      mat.color = new THREE.Color(hall.accentColor);
      mat.emissiveIntensity = 0.45;
      mat.needsUpdate = true;
    },
  );

  textureLoader.load(
    hall.statueDepthImage,
    (depthTex) => {
      depthTex.colorSpace = THREE.NoColorSpace;
      mat.displacementMap = depthTex;
      mat.displacementScale = 0.34;
      mat.displacementBias = -0.05;
      mat.needsUpdate = true;
    },
    undefined,
    () => {},
  );

  textureLoader.load(
    hall.statueNormalImage,
    (normTex) => {
      normTex.colorSpace = THREE.NoColorSpace;
      mat.normalMap = normTex;
      mat.normalScale = new THREE.Vector2(1.15, 1.15);
      mat.needsUpdate = true;
    },
    undefined,
    () => {},
  );

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

function buildLotusPedestal(accentHex: string): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8973a'),
    metalness: 0.78,
    roughness: 0.32,
  });
  const darkBaseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2c1810'),
    roughness: 0.65,
    metalness: 0.15,
  });

  // Lower dark carved Sumeru plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.34, 0.56, 24), darkBaseMat);
  plinth.position.y = 0.28;
  group.add(plinth);

  const trim = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.08, 24), goldMat);
  trim.position.y = 0.58;
  group.add(trim);

  // Upper golden lotus seat
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 0.88, 0.24, 24), goldMat);
  seat.position.y = 0.74;
  group.add(seat);

  // Ring of 18 sculpted rounded golden lotus petals
  const petalGeo = new THREE.SphereGeometry(0.18, 12, 10);
  petalGeo.scale(0.82, 1.35, 0.28);
  const petalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    metalness: 0.78,
    roughness: 0.3,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.05,
  });

  const petalCount = 18;
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.position.set(Math.cos(a) * 0.96, 0.72, Math.sin(a) * 0.96);
    petal.rotation.y = -a + Math.PI / 2;
    petal.rotation.x = 0.62;
    group.add(petal);
  }

  return group;
}

function buildOfferingsForTheme(theme: HallConfig['offeringTheme']): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b84c,
    metalness: 0.88,
    roughness: 0.22,
  });

  if (theme === 'wealth') {
    // 聚宝盆 + 元宝
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.16, 20), goldMat);
    basin.position.set(-0.55, 0.08, 0.08);
    g.add(basin);
    for (let i = 0; i < 4; i++) {
      const ingot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), goldMat);
      ingot.scale.set(1.5, 0.7, 0.85);
      ingot.position.set(-0.55 + (i - 1.5) * 0.05, 0.16 + (i % 2) * 0.03, 0.08 + (i % 2 ? 0.04 : -0.04));
      g.add(ingot);
    }
  } else if (theme === 'healing') {
    // 琉璃药钵
    const lapisMat = new THREE.MeshStandardMaterial({
      color: 0x2679b8,
      metalness: 0.35,
      roughness: 0.12,
      emissive: 0x165288,
      emissiveIntensity: 0.55,
    });
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), lapisMat);
    bowl.position.set(-0.58, 0.11, 0.06);
    g.add(bowl);
  } else if (theme === 'wisdom') {
    // 经卷与毛笔架
    const scrollMat = new THREE.MeshStandardMaterial({ color: 0xd9c298, roughness: 0.7 });
    for (let i = 0; i < 3; i++) {
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 12), scrollMat);
      scroll.rotation.z = Math.PI / 2;
      scroll.position.set(-0.56, 0.035 + i * 0.052, 0.05 + (i === 2 ? 0.02 : 0));
      g.add(scroll);
    }
  } else if (theme === 'lotus') {
    // 白玉净瓶与杨柳枝
    const jadeMat = new THREE.MeshStandardMaterial({
      color: 0xf4eee6,
      roughness: 0.18,
      metalness: 0.08,
      emissive: 0x3b2c2c,
      emissiveIntensity: 0.12,
    });
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.26, 16), jadeMat);
    vase.position.set(-0.58, 0.13, 0.08);
    g.add(vase);
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.012, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0x4b7748, roughness: 0.7 }),
    );
    branch.position.set(-0.58, 0.31, 0.08);
    branch.rotation.z = 0.22;
    g.add(branch);
  } else {
    // 供果金盘
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.12, 0.06, 20), goldMat);
    plate.position.set(-0.58, 0.03, 0.08);
    g.add(plate);
    const fruitMat = new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.4 });
    for (let i = 0; i < 3; i++) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), fruitMat);
      fruit.position.set(-0.58 + (i - 1) * 0.06, 0.09, 0.08 + (i === 1 ? 0.04 : -0.02));
      g.add(fruit);
    }
  }

  return g;
}

function buildHall(
  config: HallConfig,
  textureLoader: THREE.TextureLoader,
  roofTextures: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture },
  cushionTex: THREE.CanvasTexture,
  interactables: THREE.Object3D[],
  registerArchMat: ArchMatRegistrar,
): HallRuntime {
  const group = new THREE.Group();
  group.position.set(config.position[0], 0, config.position[1]);
  group.rotation.y = config.rotationY;

  const { width, depth, wallHeight, floorElevation } = config;
  const halfW = width / 2;
  const halfD = depth / 2;

  const pillarWoodTex = createWoodTexture(config.pillarColor, 1, 2);
  const darkWoodTex = createWoodTexture('#24140e', 2, 1);
  const floorTex = createHallFloorTexture(config.accentColor);

  const stoneMat = registerArchMat(new THREE.MeshStandardMaterial({ color: 0x767470, roughness: 0.85, metalness: 0.05 }));
  const pillarMat = registerArchMat(new THREE.MeshStandardMaterial({ map: pillarWoodTex, roughness: 0.36, metalness: 0.12 }));
  const darkWoodMat = registerArchMat(new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.52, metalness: 0.1 }));
  const wallMat = registerArchMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(config.wallColor), roughness: 0.82 }));
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a448, metalness: 0.82, roughness: 0.28 });
  const roofMat = registerArchMat(new THREE.MeshStandardMaterial({
    map: roofTextures.map,
    bumpMap: roofTextures.bumpMap,
    bumpScale: 0.08,
    roughness: 0.65,
    metalness: 0.18,
    side: THREE.DoubleSide,
  }));

  // 1. Stone Terrace Plinth & Front Steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 1.2, floorElevation, depth + 1.6), stoneMat);
  plinth.position.set(0, floorElevation / 2, 0.4);
  plinth.receiveShadow = true;
  group.add(plinth);

  const stepCount = config.doubleEave ? 3 : 2;
  for (let s = 0; s < stepCount; s++) {
    const stepH = floorElevation / stepCount;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, stepH, 0.48),
      stoneMat,
    );
    step.position.set(0, stepH * (stepCount - s - 0.5), halfD + 1.2 + s * 0.45);
    step.receiveShadow = true;
    group.add(step);
  }

  // Interior floor group sits at y = floorElevation
  const interior = new THREE.Group();
  interior.position.y = floorElevation;
  group.add(interior);

  // Interior polished stone floor
  const floorMat = registerArchMat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45, metalness: 0.12 }));
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.2, depth - 0.2),
    floorMat,
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.01;
  floorMesh.receiveShadow = true;
  interior.add(floorMesh);

  // Back wall & Side walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, 0.28), wallMat);
  backWall.position.set(0, wallHeight / 2, -halfD + 0.14);
  backWall.receiveShadow = true;
  interior.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, wallHeight, depth), wallMat);
  leftWall.position.set(-halfW + 0.14, wallHeight / 2, 0);
  interior.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, wallHeight, depth), wallMat);
  rightWall.position.set(halfW - 0.14, wallHeight / 2, 0);
  interior.add(rightWall);

  // Coffered Dark Wood Ceiling (藻井)
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), darkWoodMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallHeight;
  interior.add(ceiling);

  // Ceiling wooden beams
  for (let bz = -halfD + 1.8; bz <= halfD - 1.2; bz += 2.2) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(width - 0.4, 0.22, 0.22), darkWoodMat);
    beam.position.set(0, wallHeight - 0.12, bz);
    interior.add(beam);
  }

  // Front Wall Flanking Sections & Illuminated Lattice Windows (Door opening width = 3.0m, height = 3.2m)
  const doorClearW = 3.0;
  const doorClearH = 3.25;
  const frontSideW = (width - doorClearW) / 2;

  [-1, 1].forEach((side) => {
    const cx = side * (doorClearW / 2 + frontSideW / 2);
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(frontSideW, 1.1, 0.24), wallMat);
    lowerWall.position.set(cx, 0.55, halfD - 0.25);
    interior.add(lowerWall);

    const upperWall = new THREE.Mesh(new THREE.BoxGeometry(frontSideW, wallHeight - 3.1, 0.24), wallMat);
    upperWall.position.set(cx, 3.1 + (wallHeight - 3.1) / 2, halfD - 0.25);
    interior.add(upperWall);

    // Warm glowing lattice window
    const winPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(frontSideW - 0.55, 1.85),
      new THREE.MeshStandardMaterial({
        color: 0xffd79a,
        emissive: new THREE.Color(config.lightColor),
        emissiveIntensity: 0.72,
        roughness: 0.6,
        side: THREE.DoubleSide,
      }),
    );
    winPanel.position.set(cx, 2.1, halfD - 0.25);
    interior.add(winPanel);

    // Lattice wood grid bars
    for (let g = -1; g <= 1; g++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.85, 0.06), darkWoodMat);
      bar.position.set(cx + g * ((frontSideW - 0.7) * 0.3), 2.1, halfD - 0.25);
      interior.add(bar);
    }
  });

  // Lintel above front doorway
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorClearW + 0.4, wallHeight - doorClearH, 0.28), darkWoodMat);
  lintel.position.set(0, doorClearH + (wallHeight - doorClearH) / 2, halfD - 0.25);
  interior.add(lintel);

  // Wooden threshold (门槛)
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(doorClearW + 0.2, 0.12, 0.26), darkWoodMat);
  threshold.position.set(0, 0.06, halfD - 0.25);
  interior.add(threshold);

  // Vermilion Columns along front porch & corners
  const colPositions: [number, number][] = [
    [-halfW + 0.35, halfD + 0.65],
    [-doorClearW / 2 - 0.18, halfD + 0.65],
    [doorClearW / 2 + 0.18, halfD + 0.65],
    [halfW - 0.35, halfD + 0.65],
    [-halfW + 0.35, halfD - 0.25],
    [halfW - 0.35, halfD - 0.25],
    [-halfW + 0.35, -halfD + 0.35],
    [halfW - 0.35, -halfD + 0.35],
  ];
  colPositions.forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, wallHeight + 0.15, 14), pillarMat);
    col.position.set(px, (wallHeight + 0.15) / 2, pz);
    col.castShadow = true;
    interior.add(col);
  });

  // Hall Name Plaque (匾额) above doorway
  const plaqueTex = createPlaqueTexture(config.name, config.domain);
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.88, 0.12),
    [
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        emissive: new THREE.Color('#ffbe55'),
        emissiveMap: plaqueTex,
        emissiveIntensity: 0.42,
        roughness: 0.35,
      }),
      darkWoodMat,
    ],
  );
  plaque.position.set(0, wallHeight - 0.55, halfD + 0.72);
  plaque.rotation.x = 0.08;
  interior.add(plaque);
  tagInteractable(plaque, { type: 'door', hallId: config.id, label: `走入「${config.name}」` });

  // Flanking Couplets (对联)
  const leftCouplet = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 2.35, 0.06),
    new THREE.MeshStandardMaterial({
      map: createCoupletTexture(config.coupletLeft),
      emissive: new THREE.Color('#5a2c0c'),
      emissiveIntensity: 0.28,
      roughness: 0.5,
    }),
  );
  leftCouplet.position.set(-doorClearW / 2 - 0.45, 2.0, halfD - 0.1);
  interior.add(leftCouplet);

  const rightCouplet = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 2.35, 0.06),
    new THREE.MeshStandardMaterial({
      map: createCoupletTexture(config.coupletRight),
      emissive: new THREE.Color('#5a2c0c'),
      emissiveIntensity: 0.28,
      roughness: 0.5,
    }),
  );
  rightCouplet.position.set(doorClearW / 2 + 0.45, 2.0, halfD - 0.1);
  interior.add(rightCouplet);

  // Twin Hinged Carved Lattice Doors
  const buildDoorLeaf = (isLeft: boolean): THREE.Group => {
    const pivot = new THREE.Group();
    const leafW = doorClearW / 2 - 0.04;
    const leafH = doorClearH - 0.12;
    pivot.position.set(isLeft ? -doorClearW / 2 : doorClearW / 2, 0.12, halfD - 0.25);

    const offsetSign = isLeft ? 1 : -1;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.08), darkWoodMat);
    frame.position.set(offsetSign * (leafW / 2), leafH / 2, 0);
    pivot.add(frame);

    // Translucent warm shoji upper lattice
    const latticeGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(leafW - 0.24, leafH * 0.54),
      new THREE.MeshStandardMaterial({
        color: 0xffdeb0,
        emissive: new THREE.Color(config.lightColor),
        emissiveIntensity: 0.48,
        roughness: 0.7,
        side: THREE.DoubleSide,
      }),
    );
    latticeGlow.position.set(offsetSign * (leafW / 2), leafH * 0.65, 0.045);
    pivot.add(latticeGlow);

    const latticeGlowBack = latticeGlow.clone();
    latticeGlowBack.position.z = -0.045;
    pivot.add(latticeGlowBack);

    // Brass ring door knocker
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 8, 16), goldMat);
    ring.position.set(offsetSign * (leafW - 0.24), leafH * 0.42, 0.06);
    pivot.add(ring);

    tagInteractable(pivot, { type: 'door', hallId: config.id, label: `推门进入「${config.name}」` });
    interactables.push(pivot);
    return pivot;
  };

  const leftDoorPivot = buildDoorLeaf(true);
  const rightDoorPivot = buildDoorLeaf(false);
  interior.add(leftDoorPivot);
  interior.add(rightDoorPivot);

  // Sweeping Curved Chinese Roof (plus double eave for 大雄宝殿)
  const roofGeo = createChineseRoofGeometry(width + 2.4, depth + 2.8, config.doubleEave ? 2.1 : 1.75);
  const mainRoof = new THREE.Mesh(roofGeo, roofMat);
  mainRoof.position.set(0, wallHeight + (config.doubleEave ? 1.15 : 0.0), 0.15);
  interior.add(mainRoof);

  if (config.doubleEave) {
    const lowerEaveGeo = createChineseRoofGeometry(width + 3.2, depth + 3.4, 1.05);
    const lowerEave = new THREE.Mesh(lowerEaveGeo, roofMat);
    lowerEave.position.set(0, wallHeight - 0.05, 0.15);
    interior.add(lowerEave);
  }

  // Golden Roof Ridge Beam
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, width - 0.6, 8), goldMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, wallHeight + (config.doubleEave ? 3.25 : 1.75), 0.15);
  interior.add(ridge);

  // Exterior Porch Lanterns
  [-1, 1].forEach((side) => {
    const lMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.15, 0.42, 10),
      new THREE.MeshStandardMaterial({
        color: 0xcc2c1d,
        emissive: 0xff6222,
        emissiveIntensity: 1.4,
        roughness: 0.4,
      }),
    );
    lMesh.position.set(side * (doorClearW / 2 + 0.55), wallHeight - 0.65, halfD + 0.72);
    interior.add(lMesh);
  });

  // Interior Side Wall Tapestry Scrolls (幢幡)
  const tapestryTex = createTapestryTexture(config.accentColor, config.deityName);
  const tapestryMat = new THREE.MeshStandardMaterial({
    map: tapestryTex,
    roughness: 0.75,
    emissive: new THREE.Color(config.accentColor),
    emissiveIntensity: 0.08,
  });
  [-1, 1].forEach((side) => {
    [-1.8, 1.2].forEach((zOff) => {
      const scroll = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 2.35), tapestryMat);
      scroll.position.set(side * (halfW - 0.3), 2.35, zOff);
      scroll.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      interior.add(scroll);
    });
  });

  // Interior Swaying Palace Lantern (大宫灯)
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0, wallHeight - 0.2, 0.9);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 6), goldMat);
  cord.position.y = -0.375;
  lanternPivot.add(cord);

  const lanternBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.22, 0.48, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd28c,
      emissive: new THREE.Color(config.lightColor),
      emissiveIntensity: 1.25,
      roughness: 0.4,
    }),
  );
  lanternBody.position.y = -0.92;
  lanternPivot.add(lanternBody);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.16, 8), darkWoodMat);
  lanternCap.position.y = -0.66;
  lanternPivot.add(lanternCap);

  const hallLight = new THREE.PointLight(new THREE.Color(config.lightColor), 4.6, 13.5, 1.45);
  hallLight.position.set(0, -1.0, 0);
  lanternPivot.add(hallLight);
  interior.add(lanternPivot);

  // Recessed Carved Shrine Niche (佛龛) at Back Wall
  const shrineZ = -halfD + 1.18;
  const nicheGroup = new THREE.Group();
  nicheGroup.position.set(0, 0, shrineZ);
  interior.add(nicheGroup);

  // Niche dark carved backdrop arch & side pillars
  const nicheBack = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 4.1, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x100907, roughness: 0.85 }),
  );
  nicheBack.position.set(0, 2.05, -0.58);
  nicheGroup.add(nicheBack);

  [-1.72, 1.72].forEach((nx) => {
    const nCol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 4.0, 12), goldMat);
    nCol.position.set(nx, 2.0, -0.32);
    nicheGroup.add(nCol);
  });

  const nicheTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 0.65), darkWoodMat);
  nicheTop.position.set(0, 4.05, -0.3);
  nicheGroup.add(nicheTop);

  // 3D Rotating Mandala Halo (背光佛光轮)
  const haloTex = createMandalaHaloTexture(config.haloColor);
  const haloMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const haloMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), haloMat);
  haloMesh.position.set(0, 2.35, -0.4);
  nicheGroup.add(haloMesh);

  const haloOuterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.55, 3.55),
    new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  haloOuterMesh.position.set(0, 2.35, -0.44);
  nicheGroup.add(haloOuterMesh);

  // Volumetric God-Ray Cone shining down onto the Buddha
  const rayMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(config.lightColor),
    transparent: true,
    opacity: 0.065,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const lightShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.55, 3.8, 20, 1, true), rayMat);
  lightShaft.position.set(0, 2.45, 0.12);
  nicheGroup.add(lightShaft);

  // Raised Sumeru Shrine Platform (须弥高台) so the full Buddha & lotus throne soar cleanly above the altar table
  const riserMat = new THREE.MeshStandardMaterial({ color: 0x26140d, roughness: 0.62 });
  const shrineRiser = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.56, 1.55), riserMat);
  shrineRiser.position.set(0, 0.28, 0);
  nicheGroup.add(shrineRiser);
  const riserTrim = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 1.6), goldMat);
  riserTrim.position.set(0, 0.56, 0);
  nicheGroup.add(riserTrim);

  // 3D Golden Lotus Pedestal perched atop the Sumeru riser
  const lotusPedestal = buildLotusPedestal(config.accentColor);
  lotusPedestal.position.set(0, 0.58, -0.02);
  nicheGroup.add(lotusPedestal);

  // Sacred Deity Statue (Relief-displaced AI Sculpture or Sculpted 3D Bodhisattva)
  let statueObj: THREE.Object3D;
  if (config.statueMode === 'sculpted' && (config.id === 'wenshu' || config.id === 'guanyin')) {
    const bodhisattva = buildSculptedBodhisattva(config.id);
    bodhisattva.position.set(0, 1.43, 0.02);
    bodhisattva.scale.setScalar(1.16);
    statueObj = bodhisattva;
  } else {
    const statueMesh = buildStatueMesh(config, textureLoader, 2.08, 2.6);
    statueMesh.position.set(0, 2.64, 0.04);
    statueObj = statueMesh;
  }
  nicheGroup.add(statueObj);
  tagInteractable(statueObj, {
    type: 'deity',
    hallId: config.id,
    label: `向「${config.deityName}」祈愿对话`,
  });
  interactables.push(statueObj);

  // Rosewood Altar Table (供桌) directly in front of shrine
  const altarZ = shrineZ + 1.62;
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, 0, altarZ);
  interior.add(altarGroup);

  const tableHeight = 0.74;
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.08, 0.76), darkWoodMat);
  tableTop.position.y = tableHeight;
  altarGroup.add(tableTop);

  // Altar front embroidered crimson-gold skirt (桌围)
  const skirt = new THREE.Mesh(
    new THREE.BoxGeometry(2.68, tableHeight - 0.06, 0.72),
    new THREE.MeshStandardMaterial({
      color: 0x521210,
      roughness: 0.78,
    }),
  );
  skirt.position.y = (tableHeight - 0.06) / 2;
  altarGroup.add(skirt);

  const skirtTrim = new THREE.Mesh(new THREE.BoxGeometry(2.71, 0.05, 0.75), goldMat);
  skirtTrim.position.y = tableHeight - 0.08;
  altarGroup.add(skirtTrim);

  // Altar Tabletop Props sit at y = tableHeight + 0.045
  const propsGroup = new THREE.Group();
  propsGroup.position.y = tableHeight + 0.045;
  altarGroup.add(propsGroup);

  // Bronze Tri-Legged Incense Burner (三足铜香炉)
  const censerGroup = new THREE.Group();
  censerGroup.position.set(0, 0, 0.05);
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x8b6732, metalness: 0.82, roughness: 0.34 });
  const censerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.18, 18), bronzeMat);
  censerBody.position.y = 0.12;
  censerGroup.add(censerBody);
  const censerRim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.022, 8, 20), bronzeMat);
  censerRim.rotation.x = Math.PI / 2;
  censerRim.position.y = 0.21;
  censerGroup.add(censerRim);
  // Ash bed inside censer
  const ash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, 0.02, 16),
    new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 0.95 }),
  );
  ash.position.y = 0.2;
  censerGroup.add(ash);

  // 3 Interactive Incense Sticks
  const incenseSticks = new THREE.Group();
  const incenseEmbers: THREE.Mesh[] = [];
  const smokeLocalOrigins: THREE.Vector3[] = [];
  [-0.05, 0, 0.05].forEach((ix, idx) => {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.006, 0.28, 6),
      new THREE.MeshStandardMaterial({ color: 0x9c6a3c, roughness: 0.85 }),
    );
    stick.position.set(ix, 0.33, idx === 1 ? -0.015 : 0.01);
    stick.rotation.z = ix * -0.45;
    incenseSticks.add(stick);

    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff5e1a }),
    );
    ember.position.set(ix * 1.35, 0.47, idx === 1 ? -0.015 : 0.01);
    incenseSticks.add(ember);
    incenseEmbers.push(ember);

    const [wx, wy, wz] = hallLocalToWorld(
      config,
      ix * 1.35,
      tableHeight + 0.045 + 0.48,
      altarZ + 0.05 + (idx === 1 ? -0.015 : 0.01),
    );
    smokeLocalOrigins.push(new THREE.Vector3(wx, wy, wz));
  });
  incenseSticks.visible = false;
  censerGroup.add(incenseSticks);
  propsGroup.add(censerGroup);
  tagInteractable(censerGroup, {
    type: 'incense',
    hallId: config.id,
    label: `敬奉三炷清香（${config.name}）`,
  });
  interactables.push(censerGroup);

  const smokeEmitter = new IncenseSmokeEmitter(smokeLocalOrigins, 76, 1.12, '#f5efe6', false);

  // Flickering Red Candles & Lotus Lamps
  const candleFlames: THREE.Mesh[] = [];
  const glowTex = createGlowSprite('rgba(255, 220, 140, 0.92)');

  [-0.96, 0.96].forEach((cx) => {
    const candleHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.14, 12), goldMat);
    candleHolder.position.set(cx, 0.07, -0.05);
    propsGroup.add(candleHolder);

    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.038, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: 0xb51f1f, roughness: 0.45 }),
    );
    candle.position.set(cx, 0.24, -0.05);
    propsGroup.add(candle);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.018, 0.065, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd275 }),
    );
    flame.position.set(cx, 0.39, -0.05);
    propsGroup.add(flame);
    candleFlames.push(flame);

    const haloSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    haloSprite.scale.set(0.32, 0.32, 1);
    haloSprite.position.set(cx, 0.4, -0.05);
    propsGroup.add(haloSprite);
  });

  // Hall-specific offerings
  propsGroup.add(buildOfferingsForTheme(config.offeringTheme));

  // Interactive Wooden Fish (木鱼) on Right Side of Altar
  const woodfishGroup = new THREE.Group();
  woodfishGroup.position.set(0.58, 0.09, 0.14);
  const woodfishBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0x6b3219, roughness: 0.4, metalness: 0.08 }),
  );
  woodfishBody.scale.set(1.15, 0.85, 1.0);
  woodfishGroup.add(woodfishBody);
  const cushionSmall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.14, 0.04, 14),
    new THREE.MeshStandardMaterial({ color: 0x7b1d1d, roughness: 0.8 }),
  );
  cushionSmall.position.y = -0.07;
  woodfishGroup.add(cushionSmall);

  const malletGroup = new THREE.Group();
  malletGroup.position.set(0.14, 0.06, 0.08);
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b1f10, roughness: 0.6 }),
  );
  handle.rotation.z = Math.PI / 2.2;
  handle.position.set(-0.08, 0.02, 0);
  malletGroup.add(handle);
  const malletTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xc29c64, roughness: 0.7 }),
  );
  malletTip.position.set(-0.18, 0.035, 0);
  malletGroup.add(malletTip);
  woodfishGroup.add(malletGroup);

  propsGroup.add(woodfishGroup);
  tagInteractable(woodfishGroup, { type: 'woodfish', hallId: config.id, label: '敲木鱼积功德 (+1)' });
  interactables.push(woodfishGroup);

  // Interactive Singing Bowl (颂钵) on Left-Center of Altar
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(-0.34, 0.07, 0.16);
  const singingBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.068, 0.11, 20, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xd9a845,
      metalness: 0.88,
      roughness: 0.24,
      side: THREE.DoubleSide,
    }),
  );
  bowlGroup.add(singingBowl);
  const bowlRingMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.12, 0.15, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    }),
  );
  bowlRingMesh.rotation.x = -Math.PI / 2;
  bowlRingMesh.position.y = 0.06;
  bowlGroup.add(bowlRingMesh);
  propsGroup.add(bowlGroup);
  tagInteractable(bowlGroup, { type: 'bowl', hallId: config.id, label: '轻叩铜颂钵静心' });
  interactables.push(bowlGroup);

  // Interactive Bamboo Fortune Cup (签筒) on Right-Front Corner
  const fortuneCupGroup = new THREE.Group();
  fortuneCupGroup.position.set(1.06, 0, 0.18);
  const cupBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.068, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0x5c3618, roughness: 0.55 }),
  );
  cupBody.position.y = 0.11;
  fortuneCupGroup.add(cupBody);
  const stickMat = new THREE.MeshStandardMaterial({ color: 0xd6b87c, roughness: 0.65 });
  for (let s = 0; s < 12; s++) {
    const a = (s / 12) * Math.PI * 2;
    const r = 0.02 + (s % 3) * 0.015;
    const fStick = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.28, 0.005), stickMat);
    fStick.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r);
    fStick.rotation.z = (Math.random() - 0.5) * 0.14;
    fStick.rotation.x = (Math.random() - 0.5) * 0.14;
    fortuneCupGroup.add(fStick);
  }
  const fortuneStickPop = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.34, 0.008),
    new THREE.MeshStandardMaterial({
      color: 0xffdf8e,
      emissive: 0xd49b2e,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    }),
  );
  fortuneStickPop.position.set(0, 0.22, 0);
  fortuneStickPop.visible = false;
  fortuneCupGroup.add(fortuneStickPop);
  propsGroup.add(fortuneCupGroup);
  tagInteractable(fortuneCupGroup, { type: 'fortune', hallId: config.id, label: '摇签筒 · 求神灵签' });
  interactables.push(fortuneCupGroup);

  // Halo sits aligned behind elevated Buddha statue
  haloMesh.position.set(0, 2.86, -0.4);
  haloOuterMesh.position.set(0, 2.86, -0.44);
  lightShaft.position.set(0, 2.95, 0.12);

  // Prayer Mat & 3 Woven Straw Kneeling Cushions (蒲团)
  const cushionZ = altarZ + 2.08;
  const prayerMat = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.03, 1.35),
    new THREE.MeshStandardMaterial({ color: 0x451212, roughness: 0.9 }),
  );
  prayerMat.position.set(0, 0.015, cushionZ);
  prayerMat.receiveShadow = true;
  interior.add(prayerMat);

  const cushionOffsets = [-1.3, 0, 1.3];
  const cushionWorldPositions: [number, number, number][] = [];
  const cushionMat = new THREE.MeshStandardMaterial({
    map: cushionTex,
    roughness: 0.88,
    metalness: 0.02,
  });

  cushionOffsets.forEach((cx, idx) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(cx, 0.03, cushionZ);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.12, 24), cushionMat);
    pad.position.y = 0.06;
    pad.castShadow = true;
    pad.receiveShadow = true;
    cGroup.add(pad);

    // Subtle warm golden floor ring around center cushion as visual invitation
    if (idx === 1) {
      const inviteRing = new THREE.Mesh(
        new THREE.RingGeometry(0.49, 0.54, 32),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(config.accentColor),
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide,
        }),
      );
      inviteRing.rotation.x = -Math.PI / 2;
      inviteRing.position.y = 0.015;
      cGroup.add(inviteRing);
    }

    interior.add(cGroup);
    tagInteractable(cGroup, {
      type: 'cushion',
      hallId: config.id,
      cushionIndex: idx,
      label: `跪上蒲团拜「${config.deityName}」`,
    });
    interactables.push(cGroup);
    cushionWorldPositions.push(hallLocalToWorld(config, cx, 0, cushionZ));
  });

  const entryWorldPosition = hallLocalToWorld(config, 0, 0, halfD - 1.35);
  const outsideWorldPosition = hallLocalToWorld(config, 0, -floorElevation, halfD + 2.6);
  const deityFocusWorld = hallLocalToWorld(config, 0, 2.35, shrineZ + 0.04);

  return {
    config,
    group,
    leftDoorPivot,
    rightDoorPivot,
    doorOpenProgress: 0,
    targetDoorOpen: false,
    lanternPivot,
    haloMesh,
    haloOuterMesh,
    hallLight,
    candleFlames,
    incenseSticks,
    incenseEmbers,
    smokeEmitter,
    malletGroup,
    malletAnimTime: 0,
    bowlRingMesh,
    bowlPulseTime: 0,
    fortuneCupGroup,
    fortuneStickPop,
    fortuneAnimTime: 0,
    cushionWorldPositions,
    entryWorldPosition,
    outsideWorldPosition,
    deityFocusWorld,
  };
}

interface SkyHandles {
  group: THREE.Group;
  skyMat: THREE.ShaderMaterial;
  celestialMesh: THREE.Mesh;
  celestialGlow: THREE.Sprite;
  starsMat: THREE.PointsMaterial;
  mountainMat: THREE.MeshStandardMaterial;
}

function buildSkyAndMountains(initialPalette: TimePalette, glowTex: THREE.CanvasTexture): SkyHandles {
  const g = new THREE.Group();

  // Dynamic dusk-to-dawn sky dome
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(initialPalette.skyTop) },
      uMidColor: { value: new THREE.Color(initialPalette.skyMid) },
      uHorizonColor: { value: new THREE.Color(initialPalette.skyHorizon) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      varying vec3 vPos;
      void main() {
        float h = normalize(vPos).y;
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.04, 0.26, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.82, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 24), skyMat);
  g.add(skyDome);

  // Dynamic Sun / Moon orb across dawn, day, dusk & night
  const celestialMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 24, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(initialPalette.celestialColor) }),
  );
  celestialMesh.position.set(...initialPalette.celestialPos);
  g.add(celestialMesh);

  const celestialGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: initialPalette.celestialGlowOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  celestialGlow.scale.set(20, 20, 1);
  celestialGlow.position.copy(celestialMesh.position);
  g.add(celestialGlow);

  // Subtle starfield (fades out at dawn/day)
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 105;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starsMat = new THREE.PointsMaterial({
    color: 0xf7ebd2,
    size: 0.28,
    transparent: true,
    opacity: initialPalette.starsOpacity,
  });
  const stars = new THREE.Points(starGeo, starsMat);
  g.add(stars);

  // Distant misty mountain ring silhouettes
  const mountainMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.mountainColor),
    roughness: 1.0,
    metalness: 0,
  });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const dist = 56 + (i % 3) * 10;
    const h = 11 + Math.sin(i * 2.1) * 5 + (i % 2) * 4;
    const r = 16 + (i % 4) * 3;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mountainMat);
    peak.position.set(Math.cos(a) * dist, h / 2 - 2, Math.sin(a) * dist);
    peak.rotation.y = i * 0.6;
    g.add(peak);
  }

  return { group: g, skyMat, celestialMesh, celestialGlow, starsMat, mountainMat };
}

function buildBambooCluster(x: number, z: number): THREE.Group {
  const cluster = new THREE.Group();
  cluster.position.set(x, 0, z);
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x2d4a2a, roughness: 0.65 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x355832, roughness: 0.78, side: THREE.DoubleSide });

  for (let i = 0; i < 5; i++) {
    const h = 3.6 + Math.random() * 2.4;
    const ox = (Math.random() - 0.5) * 1.1;
    const oz = (Math.random() - 0.5) * 1.1;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.048, h, 7), stalkMat);
    stalk.position.set(ox, h / 2, oz);
    stalk.rotation.z = (Math.random() - 0.5) * 0.08;
    cluster.add(stalk);

    for (let l = 0; l < 4; l++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 4), leafMat);
      leaf.position.set(ox + (Math.random() - 0.5) * 0.35, h * (0.65 + l * 0.09), oz + (Math.random() - 0.5) * 0.35);
      leaf.rotation.set(Math.random() * 0.8, Math.random() * Math.PI, Math.random() * 0.8);
      cluster.add(leaf);
    }
  }
  return cluster;
}

function buildStoneLantern(
  x: number,
  z: number,
  glowTex: THREE.CanvasTexture,
  lanternBoxMats: THREE.MeshStandardMaterial[],
  lanternSprites: THREE.Sprite[],
  registerArchMat: ArchMatRegistrar,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stoneMat = registerArchMat(new THREE.MeshStandardMaterial({ color: 0x5c5b58, roughness: 0.9 }));

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.85, 6), stoneMat);
  base.position.y = 0.425;
  g.add(base);

  const boxMat = new THREE.MeshStandardMaterial({
    color: 0xffd78c,
    emissive: 0xff9e3d,
    emissiveIntensity: 1.35,
  });
  lanternBoxMats.push(boxMat);
  const box = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 4), boxMat);
  box.position.y = 1.0;
  g.add(box);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.25, 6), stoneMat);
  cap.position.y = 1.28;
  g.add(cap);

  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glowSprite.scale.set(1.3, 1.3, 1);
  glowSprite.position.y = 1.02;
  g.add(glowSprite);
  lanternSprites.push(glowSprite);

  return g;
}

export function buildTempleWorld(sceneFog?: THREE.FogExp2): TempleWorld {
  const root = new THREE.Group();
  const textureLoader = new THREE.TextureLoader();
  const interactables: THREE.Object3D[] = [];
  const archMats: ArchMatEntry[] = [];
  const registerArchMat: ArchMatRegistrar = (mat) => {
    archMats.push({ mat, baseColor: mat.color.clone() });
    return mat;
  };
  let currentPhase: TimePhase = resolveTimePhaseFromDate().phase;
  const initPal = TIME_PALETTES[currentPhase];
  const sharedGlowTex = createGlowSprite('rgba(255, 226, 150, 0.92)');

  if (sceneFog) {
    sceneFog.color.set(initPal.fogColor);
    sceneFog.density = initPal.fogDensity;
  }

  // Lighting: dynamic sunrise/day/sunset/moonlight sky fill
  const hemiLight = new THREE.HemisphereLight(
    new THREE.Color(initPal.hemiSky),
    new THREE.Color(initPal.hemiGround),
    initPal.hemiIntensity,
  );
  root.add(hemiLight);

  const moonDirLight = new THREE.DirectionalLight(new THREE.Color(initPal.dirColor), initPal.dirIntensity);
  moonDirLight.position.set(...initPal.dirPos);
  root.add(moonDirLight);

  // Sky & Mountains
  const sky = buildSkyAndMountains(initPal, sharedGlowTex);
  root.add(sky.group);

  // Courtyard Ground Flagstones
  const flagTex = createFlagstoneTextures();
  const groundMat = registerArchMat(new THREE.MeshStandardMaterial({
    map: flagTex.map,
    bumpMap: flagTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.72,
    metalness: 0.08,
  }));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Central Ceremonial Stone Path (御道) from Mountain Gate to 大雄宝殿
  const roadMat = registerArchMat(new THREE.MeshStandardMaterial({ color: 0x4d4c49, roughness: 0.75 }));
  const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 25), roadMat);
  mainRoad.position.set(0, 0.015, 4.5);
  mainRoad.receiveShadow = true;
  root.add(mainRoad);

  // Side Paths to East & West Halls
  [-6.5, 4.5].forEach((pz) => {
    const crossPath = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.025, 2.2), roadMat);
    crossPath.position.set(0, 0.012, pz);
    root.add(crossPath);
  });

  // Courtyard Perimeter Walls
  const wallMat = registerArchMat(new THREE.MeshStandardMaterial({ color: 0x522e24, roughness: 0.85 }));
  const roofTex = createRoofTileTextures();
  const copeMat = registerArchMat(new THREE.MeshStandardMaterial({ color: 0x353c45, roughness: 0.65 }));

  // South entrance wall & Mountain Gate (山门牌坊) at z = +16.4
  [-9.0, 9.0].forEach((wx) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.4, 0.4), wallMat);
    seg.position.set(wx, 1.2, 16.4);
    root.add(seg);
    const cope = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.22, 0.65), copeMat);
    cope.position.set(wx, 2.45, 16.4);
    root.add(cope);
  });

  // East & West Cloister Courtyard Walls connecting the halls seamlessly
  [-9.2, 9.2].forEach((cx) => {
    const segs: [number, number][] = [
      [12.6, 7.6], // between South Wall (16.4) and South Hall (8.7)
      [-1.0, 2.8], // between South Hall (0.3) and North-Side Hall (-2.3)
      [-12.1, 2.8], // between North-Side Hall (-10.7) and North Wall (-13.5)
    ];
    segs.forEach(([cz, len]) => {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.4, len), wallMat);
      seg.position.set(cx, 1.2, cz);
      root.add(seg);
      const cope = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, len + 0.15), copeMat);
      cope.position.set(cx, 2.45, cz);
      root.add(cope);
    });
  });

  // North side corner walls flanking 大雄宝殿
  [-7.75, 7.75].forEach((nx) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 0.4), wallMat);
    seg.position.set(nx, 1.2, -13.3);
    root.add(seg);
    const cope = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 0.65), copeMat);
    cope.position.set(nx, 2.45, -13.3);
    root.add(cope);
  });

  // Mountain Gate Archway
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, 16.4);
  const gatePillarMat = registerArchMat(new THREE.MeshStandardMaterial({ color: 0x8a2222, roughness: 0.42 }));
  [-2.4, 2.4].forEach((gx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 4.6, 12), gatePillarMat);
    col.position.set(gx, 2.3, 0);
    gateGroup.add(col);
  });
  const gateRoofGeo = createChineseRoofGeometry(7.2, 2.4, 1.15);
  const gateRoofMat = registerArchMat(new THREE.MeshStandardMaterial({ map: roofTex.map, bumpMap: roofTex.bumpMap, roughness: 0.68, side: THREE.DoubleSide }));
  const gateRoof = new THREE.Mesh(
    gateRoofGeo,
    gateRoofMat,
  );
  gateRoof.position.set(0, 4.4, 0);
  gateGroup.add(gateRoof);

  const gatePlaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.85, 0.14),
    new THREE.MeshStandardMaterial({
      map: createPlaqueTexture('云禅古寺', '清净禅境 · 诚心礼佛'),
      emissive: 0xffc660,
      emissiveIntensity: 0.28,
      roughness: 0.4,
    }),
  );
  gatePlaque.position.set(0, 3.85, -0.22);
  gatePlaque.rotation.y = Math.PI;
  gateGroup.add(gatePlaque);
  root.add(gateGroup);

  // Central Bronze Incense Cauldron (大宝鼎香炉) at (0, 0, -0.5)
  const cauldronGroup = new THREE.Group();
  cauldronGroup.position.set(0, 0, -0.5);
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x5c4728, metalness: 0.72, roughness: 0.42 });
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.4, 12), roadMat);
  cBase.position.y = 0.2;
  cauldronGroup.add(cBase);
  const cPot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.48, 0.68, 20), bronzeMat);
  cPot.position.y = 0.74;
  cauldronGroup.add(cPot);
  const cEmber = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b1f14, emissive: 0xff5a18, emissiveIntensity: 0.75 }),
  );
  cEmber.position.y = 1.07;
  cauldronGroup.add(cEmber);
  const cLight = new THREE.PointLight(0xff8438, 3.0, 9.0, 1.5);
  cLight.position.y = 1.35;
  cauldronGroup.add(cLight);
  root.add(cauldronGroup);
  tagInteractable(cauldronGroup, { type: 'courtyard_cauldron', label: '庭院大宝鼎 · 叩钟上香祈平安' });
  interactables.push(cauldronGroup);

  const courtyardSmoke = new IncenseSmokeEmitter([new THREE.Vector3(0, 1.25, -0.5)], 85, 1.65, '#e8e4dc', true);
  root.add(courtyardSmoke.points);

  // Stone Lanterns around courtyard (additive halo sprites + dynamic emissive intensity)
  const lanternBoxMats: THREE.MeshStandardMaterial[] = [];
  const lanternSprites: THREE.Sprite[] = [];
  const lanternCoords: [number, number][] = [
    [-3.6, 8.8],
    [3.6, 8.8],
    [-4.2, -3.5],
    [4.2, -3.5],
  ];
  lanternCoords.forEach(([lx, lz]) =>
    root.add(buildStoneLantern(lx, lz, sharedGlowTex, lanternBoxMats, lanternSprites, registerArchMat)),
  );

  // Bamboo Clusters in courtyard corners
  const bambooStems: THREE.Group[] = [];
  const bambooCoords: [number, number][] = [
    [-7.6, 11.4],
    [7.6, 11.4],
    [-7.8, -1.0],
    [7.8, -1.0],
    [-7.4, -10.4],
    [7.4, -10.4],
  ];
  bambooCoords.forEach(([bx, bz]) => {
    const b = buildBambooCluster(bx, bz);
    bambooStems.push(b);
    root.add(b);
  });

  // Build all 5 Enterable Halls
  const cushionTex = createCushionTexture();
  const halls = {} as Record<HallId, HallRuntime>;
  HALLS.forEach((cfg) => {
    const runtime = buildHall(cfg, textureLoader, roofTex, cushionTex, interactables, registerArchMat);
    halls[cfg.id] = runtime;
    root.add(runtime.group);
    root.add(runtime.smokeEmitter.points);
  });

  // Single shared statue spotlight dynamically tracks the nearest hall to reduce shader light count
  const activeSpotTarget = new THREE.Object3D();
  root.add(activeSpotTarget);
  const activeStatueSpot = new THREE.SpotLight(0xffe2a8, 5.8, 10.5, Math.PI / 3.0, 0.6, 1.4);
  activeStatueSpot.target = activeSpotTarget;
  root.add(activeStatueSpot);

  // Reusable scratch values for zero-allocation frame transitions
  const targetSkyTop = new THREE.Color();
  const targetSkyMid = new THREE.Color();
  const targetSkyHorizon = new THREE.Color();
  const targetFogCol = new THREE.Color();
  const targetHemiSky = new THREE.Color();
  const targetHemiGround = new THREE.Color();
  const targetDirCol = new THREE.Color();
  const targetCelestialCol = new THREE.Color();
  const targetMountainCol = new THREE.Color();
  const targetDirPos = new THREE.Vector3();
  const targetCelestialPos = new THREE.Vector3();
  let curLanternScale = initPal.lanternEmissiveScale;
  let curArchScale = initPal.archScale;
  let lastSpotHallId: HallId | null = null;

  archMats.forEach(({ mat, baseColor }) => {
    mat.color.copy(baseColor).multiplyScalar(curArchScale);
  });

  const update = (dt: number, elapsed: number, playerPos: THREE.Vector3, visitorPositions: THREE.Vector3[] = []) => {
    const pal = TIME_PALETTES[currentPhase];
    const tLerp = Math.min(1, dt * 2.4);

    // Smoothly transition sky dome, celestial orb, stars, fog & natural sunlight/moonlight
    targetSkyTop.set(pal.skyTop);
    targetSkyMid.set(pal.skyMid);
    targetSkyHorizon.set(pal.skyHorizon);
    (sky.skyMat.uniforms.uTopColor.value as THREE.Color).lerp(targetSkyTop, tLerp);
    (sky.skyMat.uniforms.uMidColor.value as THREE.Color).lerp(targetSkyMid, tLerp);
    (sky.skyMat.uniforms.uHorizonColor.value as THREE.Color).lerp(targetSkyHorizon, tLerp);

    if (sceneFog) {
      targetFogCol.set(pal.fogColor);
      sceneFog.color.lerp(targetFogCol, tLerp);
      sceneFog.density += (pal.fogDensity - sceneFog.density) * tLerp;
    }

    targetHemiSky.set(pal.hemiSky);
    targetHemiGround.set(pal.hemiGround);
    hemiLight.color.lerp(targetHemiSky, tLerp);
    hemiLight.groundColor.lerp(targetHemiGround, tLerp);
    hemiLight.intensity += (pal.hemiIntensity - hemiLight.intensity) * tLerp;

    targetDirCol.set(pal.dirColor);
    targetDirPos.set(...pal.dirPos);
    moonDirLight.color.lerp(targetDirCol, tLerp);
    moonDirLight.intensity += (pal.dirIntensity - moonDirLight.intensity) * tLerp;
    moonDirLight.position.lerp(targetDirPos, tLerp);

    targetCelestialCol.set(pal.celestialColor);
    targetCelestialPos.set(...pal.celestialPos);
    (sky.celestialMesh.material as THREE.MeshBasicMaterial).color.lerp(targetCelestialCol, tLerp);
    sky.celestialMesh.position.lerp(targetCelestialPos, tLerp);
    sky.celestialGlow.position.copy(sky.celestialMesh.position);
    const cGlowMat = sky.celestialGlow.material as THREE.SpriteMaterial;
    cGlowMat.opacity += (pal.celestialGlowOpacity - cGlowMat.opacity) * tLerp;
    sky.starsMat.opacity += (pal.starsOpacity - sky.starsMat.opacity) * tLerp;

    targetMountainCol.set(pal.mountainColor);
    sky.mountainMat.color.lerp(targetMountainCol, tLerp);

    curLanternScale += (pal.lanternEmissiveScale - curLanternScale) * tLerp;
    lanternBoxMats.forEach((m) => {
      m.emissiveIntensity = curLanternScale;
    });
    lanternSprites.forEach((sp) => {
      (sp.material as THREE.SpriteMaterial).opacity = Math.min(0.65, curLanternScale * 0.36);
    });

    curArchScale += (pal.archScale - curArchScale) * tLerp;
    archMats.forEach(({ mat, baseColor }) => {
      mat.color.copy(baseColor).multiplyScalar(curArchScale);
    });

    courtyardSmoke.update(dt, elapsed);

    // Gentle bamboo wind sway
    bambooStems.forEach((b, idx) => {
      b.rotation.z = Math.sin(elapsed * 0.9 + idx) * 0.025;
      b.rotation.x = Math.cos(elapsed * 0.7 + idx * 1.3) * 0.018;
    });

    // Track nearest hall to aim the shared statue spotlight
    let nearestHall: HallConfig = HALLS[0];
    let nearestDistSq = Infinity;

    HALLS.forEach((cfg, hIdx) => {
      const distSq =
        (playerPos.x - cfg.position[0]) * (playerPos.x - cfg.position[0]) +
        (playerPos.z - cfg.position[1]) * (playerPos.z - cfg.position[1]);
      if (distSq < nearestDistSq) {
        nearestDistSq = distSq;
        nearestHall = cfg;
      }

      const h = halls[cfg.id];
      // Door auto-open if player or visiting pilgrims stand near doorway
      const doorWorld = hallLocalToWorld(cfg, 0, 0, cfg.depth / 2);
      const distToDoor = Math.hypot(playerPos.x - doorWorld[0], playerPos.z - doorWorld[2]);
      const visitorNearDoor = visitorPositions.some(
        (v) => Math.hypot(v.x - doorWorld[0], v.z - doorWorld[2]) < 3.8
      );
      const openGoal = h.targetDoorOpen || distToDoor < 4.3 || visitorNearDoor ? 1 : 0;
      h.doorOpenProgress += (openGoal - h.doorOpenProgress) * Math.min(1, dt * 4.5);

      const swingAngle = h.doorOpenProgress * (Math.PI * 0.56);
      h.leftDoorPivot.rotation.y = swingAngle;
      h.rightDoorPivot.rotation.y = -swingAngle;

      // Lantern gentle sway
      h.lanternPivot.rotation.z = Math.sin(elapsed * 1.15 + hIdx) * 0.032;
      h.lanternPivot.rotation.x = Math.cos(elapsed * 0.85 + hIdx) * 0.02;

      // Halo subtle rotation
      h.haloMesh.rotation.z = elapsed * 0.07;
      h.haloOuterMesh.rotation.z = -elapsed * 0.045;

      // Realistic candle flicker shared between altar candle flames and hall warm light
      const hallFlicker =
        Math.sin(elapsed * 7.5 + hIdx) * 0.22 + Math.sin(elapsed * 13.7 + hIdx * 1.9) * 0.12;
      h.hallLight.intensity = 4.6 + hallFlicker;
      h.candleFlames.forEach((flame, cIdx) => {
        const f =
          Math.sin(elapsed * 7.5 + cIdx * 2.4 + hIdx) * 0.18 +
          Math.sin(elapsed * 13.7 + cIdx * 4.1) * 0.1;
        flame.scale.set(1 + f * 0.18, 1 + f * 0.35, 1 + f * 0.18);
      });

      // Incense ember glow pulse & smoke update
      h.smokeEmitter.update(dt, elapsed);
      if (h.incenseSticks.visible) {
        const pulse = 0.8 + Math.sin(elapsed * 5.2 + hIdx) * 0.25;
        h.incenseEmbers.forEach((em) => em.scale.setScalar(pulse));
      }

      // Wooden fish mallet strike animation
      if (h.malletAnimTime > 0) {
        h.malletAnimTime = Math.max(0, h.malletAnimTime - dt * 5.2);
        const strike = Math.sin(h.malletAnimTime * Math.PI);
        h.malletGroup.rotation.z = -strike * 0.55;
      } else {
        h.malletGroup.rotation.z = 0;
      }

      // Singing bowl ring shimmer
      if (h.bowlPulseTime > 0) {
        h.bowlPulseTime = Math.max(0, h.bowlPulseTime - dt * 0.75);
        const progress = 1 - h.bowlPulseTime;
        const scale = 1 + progress * 2.4;
        h.bowlRingMesh.scale.set(scale, scale, 1);
        (h.bowlRingMesh.material as THREE.MeshBasicMaterial).opacity = h.bowlPulseTime * 0.75;
      }

      // Fortune cup shake & popping bamboo stick
      if (h.fortuneAnimTime > 0) {
        h.fortuneAnimTime = Math.max(0, h.fortuneAnimTime - dt);
        if (h.fortuneAnimTime > 0.45) {
          const shake = Math.sin(elapsed * 38) * 0.16;
          h.fortuneCupGroup.rotation.z = shake;
          h.fortuneCupGroup.rotation.x = Math.cos(elapsed * 32) * 0.1;
        } else {
          h.fortuneCupGroup.rotation.set(0, 0, 0);
          h.fortuneStickPop.visible = true;
          const rise = Math.min(1, (0.45 - h.fortuneAnimTime) / 0.35);
          h.fortuneStickPop.position.y = 0.22 + rise * 0.22;
        }
      }
    });

    if (nearestHall.id !== lastSpotHallId) {
      lastSpotHallId = nearestHall.id;
      const shrineZ = -nearestHall.depth / 2 + 1.18;
      const spotPos = hallLocalToWorld(nearestHall, 0, 4.45, shrineZ + 2.25);
      activeStatueSpot.position.set(...spotPos);
      activeStatueSpot.color.set(nearestHall.lightColor);
      activeSpotTarget.position.set(...halls[nearestHall.id].deityFocusWorld);
      activeSpotTarget.updateMatrixWorld();
    }
  };

  return {
    root,
    halls,
    interactables,
    courtyardSmoke,
    bambooStems,
    setTimePhase: (phase: TimePhase) => {
      currentPhase = phase;
    },
    update,
  };
}
