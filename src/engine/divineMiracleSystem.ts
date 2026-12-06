import * as THREE from 'three';
import { HALL_MAP, hallLocalToWorld, type HallId } from '../data/halls';
import { templeAudio } from '../audio/TempleAudioEngine';

function makeSoftGlowTexture(innerHex: string, outerHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.42, outerHex);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeParcelTagTexture(text: string, opened: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 84;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const padX = 14;
    const padY = 12;
    const w = canvas.width - padX * 2;
    const h = canvas.height - padY * 2;
    const r = h / 2;

    ctx.beginPath();
    ctx.moveTo(padX + r, padY);
    ctx.lineTo(padX + w - r, padY);
    ctx.quadraticCurveTo(padX + w, padY, padX + w, padY + r);
    ctx.lineTo(padX + w, padY + h - r);
    ctx.quadraticCurveTo(padX + w, padY + h, padX + w - r, padY + h);
    ctx.lineTo(padX + r, padY + h);
    ctx.quadraticCurveTo(padX, padY + h, padX, padY + h - r);
    ctx.lineTo(padX, padY + r);
    ctx.quadraticCurveTo(padX, padY, padX + r, padY);
    ctx.closePath();

    ctx.fillStyle = opened ? 'rgba(22, 46, 36, 0.88)' : 'rgba(56, 22, 14, 0.92)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = opened ? 'rgba(134, 239, 172, 0.85)' : 'rgba(248, 208, 118, 0.95)';
    ctx.stroke();

    ctx.font = 'bold 24px "PingFang SC", "Noto Serif SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = opened ? '#d8f9e5' : '#fff0c4';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface AscendingSpark {
  sprite: THREE.Sprite;
  progress: number;
  speed: number;
  angleOffset: number;
  radius: number;
}

interface DroppedParcel {
  index: number;
  root: THREE.Group;
  bundleGroup: THREE.Group;
  closedWrapGroup: THREE.Group;
  openedFlapsGroup: THREE.Group;
  floorRing: THREE.Mesh;
  floorRingMat: THREE.MeshBasicMaterial;
  impactWave: THREE.Mesh;
  impactWaveMat: THREE.MeshBasicMaterial;
  beaconBeam: THREE.Mesh;
  beaconBeamMat: THREE.MeshBasicMaterial;
  tagSprite: THREE.Sprite;
  tagMat: THREE.SpriteMaterial;
  hitMesh: THREE.Mesh;
  startPos: THREE.Vector3;
  landPos: THREE.Vector3;
  baseYaw: number;
  dropDelay: number;
  localTimer: number;
  landedSoundPlayed: boolean;
  bounceSoundPlayed: boolean;
  opened: boolean;
}

export type MiracleVisualState = 'idle' | 'ascending' | 'dropping' | 'resting';

const PARCEL_NUMS = ['壹', '贰', '叁'];

/**
 * 3D Immersive Prayer & Dropped Parcels System:
 * 1) Golden prayer sparks spiral up from the cushion/censer into the Deity statue
 * 2) Three tactile cloth-wrapped parcels (神赐包裹) arc out from the Deity statue,
 *    fall with real gravity & bounce onto the temple floor, kick up golden shockwave rings,
 *    and wait on the floor for the user to physically click & unwrap each one!
 */
export class DivineMiracleSystem {
  readonly root: THREE.Group;
  private state: MiracleVisualState = 'idle';
  private activeHallId: HallId | null = null;
  private stateTimer = 0;

  private readonly sparkTex: THREE.CanvasTexture;
  private readonly haloTex: THREE.CanvasTexture;
  private readonly tagTextures: THREE.CanvasTexture[] = [];
  private readonly sparks: AscendingSpark[] = [];
  private readonly deityAwakenHalo: THREE.Sprite;
  private readonly parcels: DroppedParcel[] = [];
  private readonly interactables: THREE.Object3D[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private originWorld = new THREE.Vector3();
  private deityWorld = new THREE.Vector3();

  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'DivineMiracleSystem';
    this.root.visible = false;

    this.sparkTex = makeSoftGlowTexture('rgba(255, 248, 210, 1)', 'rgba(245, 184, 65, 0.45)');
    this.haloTex = makeSoftGlowTexture('rgba(255, 236, 175, 0.92)', 'rgba(226, 155, 45, 0.25)');

    // Deity Awakening Halo
    const awakenMat = new THREE.SpriteMaterial({
      map: this.haloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0,
    });
    this.materials.push(awakenMat);
    this.deityAwakenHalo = new THREE.Sprite(awakenMat);
    this.deityAwakenHalo.scale.set(3.4, 3.4, 1);
    this.root.add(this.deityAwakenHalo);

    // Ascending Golden Sparks
    const sparkMat = new THREE.SpriteMaterial({
      map: this.sparkTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.9,
    });
    this.materials.push(sparkMat);

    for (let i = 0; i < 28; i++) {
      const sp = new THREE.Sprite(sparkMat);
      const sz = 0.14 + (i % 4) * 0.045;
      sp.scale.set(sz, sz, 1);
      this.root.add(sp);
      this.sparks.push({
        sprite: sp,
        progress: i / 28,
        speed: 0.44 + (i % 5) * 0.07,
        angleOffset: (i / 28) * Math.PI * 6,
        radius: 0.16 + (i % 3) * 0.09,
      });
    }

    // Shared Parcel Geometries
    const baseBoxGeo = new THREE.BoxGeometry(0.38, 0.24, 0.32);
    const clothFoldTopGeo = new THREE.BoxGeometry(0.4, 0.05, 0.34);
    const cordXGeo = new THREE.BoxGeometry(0.405, 0.255, 0.042);
    const cordZGeo = new THREE.BoxGeometry(0.042, 0.255, 0.345);
    const bowLoopGeo = new THREE.TorusGeometry(0.068, 0.02, 8, 16);
    const knotCenterGeo = new THREE.SphereGeometry(0.036, 10, 10);
    const paperSlipGeo = new THREE.BoxGeometry(0.11, 0.012, 0.18);
    const flapGeo = new THREE.BoxGeometry(0.34, 0.018, 0.18);
    const openCoreGeo = new THREE.OctahedronGeometry(0.095, 1);
    const floorRingGeo = new THREE.RingGeometry(0.28, 0.35, 32);
    const waveRingGeo = new THREE.RingGeometry(0.24, 0.31, 32);
    const beaconGeo = new THREE.CylinderGeometry(0.16, 0.26, 0.85, 16, 1, true);
    const hitGeo = new THREE.SphereGeometry(0.54, 10, 10);

    this.geometries.push(
      baseBoxGeo,
      clothFoldTopGeo,
      cordXGeo,
      cordZGeo,
      bowLoopGeo,
      knotCenterGeo,
      paperSlipGeo,
      flapGeo,
      openCoreGeo,
      floorRingGeo,
      waveRingGeo,
      beaconGeo,
      hitGeo,
    );

    const cordMat = new THREE.MeshStandardMaterial({
      color: 0xf7cf70,
      emissive: 0x996515,
      emissiveIntensity: 0.52,
      roughness: 0.32,
      metalness: 0.72,
    });
    const paperMat = new THREE.MeshBasicMaterial({ color: 0xfff3cf });
    const treasureCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe694 });
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.materials.push(cordMat, paperMat, treasureCoreMat, hitMat);

    const wrapColors = [0x9e2420, 0xb87324, 0x245c4b];

    for (let i = 0; i < 3; i++) {
      const parcelRoot = new THREE.Group();
      const bundleGroup = new THREE.Group();
      parcelRoot.add(bundleGroup);

      const clothMat = new THREE.MeshStandardMaterial({
        color: wrapColors[i],
        emissive: wrapColors[i],
        emissiveIntensity: 0.24,
        roughness: 0.68,
        metalness: 0.08,
      });
      this.materials.push(clothMat);

      // Base parcel body (y = 0.12 so bottom sits at y = 0)
      const body = new THREE.Mesh(baseBoxGeo, clothMat);
      body.position.y = 0.12;
      body.castShadow = true;
      body.receiveShadow = true;
      bundleGroup.add(body);

      // Closed parcel wrap (cloth fold + cords + big knotted bow + tag slip)
      const closedWrapGroup = new THREE.Group();
      const topFold = new THREE.Mesh(clothFoldTopGeo, clothMat);
      topFold.position.y = 0.245;
      const cordX = new THREE.Mesh(cordXGeo, cordMat);
      cordX.position.y = 0.13;
      const cordZ = new THREE.Mesh(cordZGeo, cordMat);
      cordZ.position.y = 0.13;

      const loopL = new THREE.Mesh(bowLoopGeo, cordMat);
      loopL.position.set(-0.062, 0.295, 0);
      loopL.rotation.set(Math.PI * 0.32, 0.2, 0.38);

      const loopR = new THREE.Mesh(bowLoopGeo, cordMat);
      loopR.position.set(0.062, 0.295, 0);
      loopR.rotation.set(Math.PI * 0.32, -0.2, -0.38);

      const knot = new THREE.Mesh(knotCenterGeo, cordMat);
      knot.position.set(0, 0.28, 0);

      const slip = new THREE.Mesh(paperSlipGeo, paperMat);
      slip.position.set(0.08, 0.275, 0.06);
      slip.rotation.y = 0.35;

      closedWrapGroup.add(topFold, cordX, cordZ, loopL, loopR, knot, slip);
      bundleGroup.add(closedWrapGroup);

      // Opened parcel state (4 unfolded cloth flaps + glowing treasure inside!)
      const openedFlapsGroup = new THREE.Group();
      openedFlapsGroup.visible = false;
      const flapDirs: Array<[number, number, number, number]> = [
        [0, 0.24, -0.2, -0.85],
        [0, 0.24, 0.2, 0.85],
        [-0.22, 0.24, 0, 0],
        [0.22, 0.24, 0, 0],
      ];
      flapDirs.forEach(([fx, fy, fz, rx], fIdx) => {
        const flap = new THREE.Mesh(flapGeo, clothMat);
        flap.position.set(fx, fy, fz);
        if (fIdx < 2) {
          flap.rotation.x = rx;
        } else {
          flap.rotation.y = Math.PI / 2;
          flap.rotation.z = fIdx === 2 ? 0.85 : -0.85;
        }
        openedFlapsGroup.add(flap);
      });

      const coreCrystal = new THREE.Mesh(openCoreGeo, treasureCoreMat);
      coreCrystal.position.set(0, 0.32, 0);
      coreCrystal.name = 'treasureCore';
      const coreGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.sparkTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.95,
        }),
      );
      coreGlow.position.set(0, 0.32, 0);
      coreGlow.scale.set(0.65, 0.65, 1);
      openedFlapsGroup.add(coreCrystal, coreGlow);
      bundleGroup.add(openedFlapsGroup);

      // Floor ring & landing impact ripple
      const floorRingMat = new THREE.MeshBasicMaterial({
        color: 0xf8cf6a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
      floorRing.rotation.x = -Math.PI / 2;
      floorRing.position.y = 0.012;
      parcelRoot.add(floorRing);

      const impactWaveMat = new THREE.MeshBasicMaterial({
        color: 0xffe89e,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const impactWave = new THREE.Mesh(waveRingGeo, impactWaveMat);
      impactWave.rotation.x = -Math.PI / 2;
      impactWave.position.y = 0.015;
      parcelRoot.add(impactWave);

      // Vertical soft golden loot-beam
      const beaconBeamMat = new THREE.MeshBasicMaterial({
        color: 0xffdf85,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beaconBeam = new THREE.Mesh(beaconGeo, beaconBeamMat);
      beaconBeam.position.y = 0.44;
      parcelRoot.add(beaconBeam);

      // Overhead 3D Tag Sprite
      const initialTex = makeParcelTagTexture(`掉落包裹·${PARCEL_NUMS[i]}（点击拆开）`, false);
      this.tagTextures.push(initialTex);
      const tagMat = new THREE.SpriteMaterial({
        map: initialTex,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      });
      const tagSprite = new THREE.Sprite(tagMat);
      tagSprite.position.set(0, 0.66, 0);
      tagSprite.scale.set(1.18, 0.26, 1);
      parcelRoot.add(tagSprite);

      this.materials.push(floorRingMat, impactWaveMat, beaconBeamMat, tagMat);

      // Generous invisible click sphere
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.26;
      hitMesh.userData.interact = {
        type: 'divine_gift',
        giftIndex: i,
        label: `拆开地上的神秘包裹·${PARCEL_NUMS[i]}`,
      };
      parcelRoot.add(hitMesh);
      this.interactables.push(hitMesh);

      parcelRoot.visible = false;
      this.root.add(parcelRoot);

      this.parcels.push({
        index: i,
        root: parcelRoot,
        bundleGroup,
        closedWrapGroup,
        openedFlapsGroup,
        floorRing,
        floorRingMat,
        impactWave,
        impactWaveMat,
        beaconBeam,
        beaconBeamMat,
        tagSprite,
        tagMat,
        hitMesh,
        startPos: new THREE.Vector3(),
        landPos: new THREE.Vector3(),
        baseYaw: 0,
        dropDelay: i * 0.22,
        localTimer: 0,
        landedSoundPlayed: false,
        bounceSoundPlayed: false,
        opened: false,
      });
    }
  }

  private resetParcelAppearance(p: DroppedParcel, hallId: HallId): void {
    const hall = HALL_MAP[hallId];
    p.opened = false;
    p.closedWrapGroup.visible = true;
    p.openedFlapsGroup.visible = false;
    p.floorRingMat.color.setHex(0xf8cf6a);
    p.beaconBeamMat.color.setHex(0xffdf85);

    const newTex = makeParcelTagTexture(`神秘包裹·${PARCEL_NUMS[p.index]} · 点击拆开`, false);
    this.tagTextures.push(newTex);
    p.tagMat.map = newTex;
    p.tagMat.opacity = 0;
    p.tagMat.needsUpdate = true;

    p.hitMesh.userData.interact = {
      type: 'divine_gift',
      hallId,
      giftIndex: p.index,
      label: `亲手拆开 · ${hall.deityName}落下的包裹·${PARCEL_NUMS[p.index]}`,
    };
  }

  private computeHallAnchors(hallId: HallId): void {
    const hall = HALL_MAP[hallId];
    const halfD = hall.depth / 2;
    const shrineZ = -halfD + 1.18;
    const cushionZ = shrineZ + 1.62 + 1.05;

    const [ox, oy, oz] = hallLocalToWorld(hall, 0, 1.05, cushionZ - 0.35);
    this.originWorld.set(ox, oy, oz);

    const [dx, dy, dz] = hallLocalToWorld(hall, 0, 2.45, shrineZ + 0.25);
    this.deityWorld.set(dx, dy, dz);
    this.deityAwakenHalo.position.copy(this.deityWorld);

    // Land the 3 parcels in a natural scattered semi-circle right on the temple floor!
    const parcelLocalCoords: Array<[number, number, number]> = [
      [-0.78, cushionZ - 0.08, 0.28],
      [0.0, cushionZ - 0.28, -0.12],
      [0.78, cushionZ - 0.08, -0.32],
    ];

    parcelLocalCoords.forEach(([lx, lz, yawJitter], idx) => {
      const [tx, ty, tz] = hallLocalToWorld(hall, lx, 0.01, lz);
      const p = this.parcels[idx];
      p.startPos.copy(this.deityWorld);
      p.landPos.set(tx, ty, tz);
      p.baseYaw = hall.rotationY + yawJitter;
      p.localTimer = -p.dropDelay;
      p.landedSoundPlayed = false;
      p.bounceSoundPlayed = false;
      this.resetParcelAppearance(p, hallId);
    });
  }

  startWishAscent(hallId: HallId): void {
    this.activeHallId = hallId;
    this.state = 'ascending';
    this.stateTimer = 0;
    this.computeHallAnchors(hallId);
    this.root.visible = true;

    this.sparks.forEach((s, idx) => {
      s.progress = idx / this.sparks.length;
      s.sprite.visible = true;
    });
    this.parcels.forEach((p) => {
      p.root.visible = false;
    });
  }

  triggerGiftDescent(hallId: HallId): void {
    if (this.activeHallId !== hallId) {
      this.computeHallAnchors(hallId);
      this.activeHallId = hallId;
    } else {
      this.parcels.forEach((p) => {
        p.localTimer = -p.dropDelay;
        p.landedSoundPlayed = false;
        p.bounceSoundPlayed = false;
        this.resetParcelAppearance(p, hallId);
      });
    }
    this.state = 'dropping';
    this.stateTimer = 0;
    this.root.visible = true;
  }

  markParcelOpened(index: number, celebrityName: string): void {
    const p = this.parcels[index];
    if (!p) return;
    p.opened = true;
    p.closedWrapGroup.visible = false;
    p.openedFlapsGroup.visible = true;
    p.floorRingMat.color.setHex(0x6ee7b7);
    p.beaconBeamMat.color.setHex(0x6ee7b7);
    p.impactWaveMat.opacity = 0.85;
    p.impactWave.scale.setScalar(0.8);

    const shortName = celebrityName.split(/[（(]/)[0].trim().slice(0, 6);
    const openedTex = makeParcelTagTexture(`✨ ${shortName}的包裹（已拆）`, true);
    this.tagTextures.push(openedTex);
    p.tagMat.map = openedTex;
    p.tagMat.needsUpdate = true;

    p.hitMesh.userData.interact = {
      type: 'divine_gift',
      hallId: this.activeHallId ?? undefined,
      giftIndex: index,
      label: `查看已拆开的「${shortName}」包裹`,
    };
  }

  clear(): void {
    this.state = 'idle';
    this.activeHallId = null;
    this.root.visible = false;
    this.parcels.forEach((p) => {
      p.root.visible = false;
    });
  }

  getInteractables(): THREE.Object3D[] {
    if (this.state !== 'dropping' && this.state !== 'resting') return [];
    return this.interactables;
  }

  update(dt: number, elapsed: number): void {
    if (this.state === 'idle' || !this.root.visible) return;
    this.stateTimer += dt;

    const haloMat = this.deityAwakenHalo.material as THREE.SpriteMaterial;

    if (this.state === 'ascending') {
      haloMat.opacity = Math.min(0.85, this.stateTimer * 0.45) * (0.82 + Math.sin(elapsed * 3.2) * 0.18);
      const pulse = 3.2 + Math.sin(elapsed * 2.6) * 0.35;
      this.deityAwakenHalo.scale.set(pulse, pulse, 1);

      for (const sp of this.sparks) {
        sp.progress += dt * sp.speed;
        if (sp.progress > 1) sp.progress -= 1;
        const t = sp.progress;
        const ease = t * t * (3 - 2 * t);
        const pos = new THREE.Vector3().lerpVectors(this.originWorld, this.deityWorld, ease);
        const swirlAngle = elapsed * 2.8 + sp.angleOffset + t * 5.0;
        const swirlR = sp.radius * Math.sin(t * Math.PI);
        pos.x += Math.cos(swirlAngle) * swirlR;
        pos.z += Math.sin(swirlAngle) * swirlR;
        pos.y += Math.sin(t * Math.PI) * 0.28;
        sp.sprite.position.copy(pos);
      }
      return;
    }

    // Dropping & Floor Bounce Physics!
    haloMat.opacity = Math.max(0.22, haloMat.opacity - dt * 0.25);

    let allSettled = true;
    const flightDur = 0.78;
    const bounce1Dur = 0.36;
    const bounce2Dur = 0.22;

    this.parcels.forEach((p, idx) => {
      p.localTimer += dt;
      if (p.localTimer < 0) {
        p.root.visible = false;
        allSettled = false;
        return;
      }
      p.root.visible = true;

      const t = p.localTimer;
      if (t < flightDur) {
        // Parabolic flight from Deity statue down to hall floor!
        allSettled = false;
        const u = t / flightDur;
        const x = THREE.MathUtils.lerp(p.startPos.x, p.landPos.x, u);
        const z = THREE.MathUtils.lerp(p.startPos.z, p.landPos.z, u);
        // High toss arc + accelerating gravity drop
        const linearY = THREE.MathUtils.lerp(p.startPos.y, p.landPos.y, u * u);
        const arcLift = Math.sin(u * Math.PI) * 0.65;
        p.root.position.set(x, linearY + arcLift, z);

        const scaleGrow = THREE.MathUtils.lerp(0.28, 1.0, Math.min(1, u * 1.4));
        p.bundleGroup.scale.setScalar(scaleGrow);
        p.bundleGroup.rotation.set(Math.sin(u * Math.PI * 2) * 0.25, p.baseYaw + (1 - u) * 2.2, 0);
        p.floorRingMat.opacity = u * 0.45;
        p.beaconBeamMat.opacity = 0;
        p.tagMat.opacity = 0;
      } else if (t < flightDur + bounce1Dur) {
        // First hit + Bounce #1!
        allSettled = false;
        if (!p.landedSoundPlayed) {
          p.landedSoundPlayed = true;
          templeAudio.playParcelDrop(idx, 1.0);
          p.impactWaveMat.opacity = 0.9;
          p.impactWave.scale.setScalar(0.75);
        }
        const bU = (t - flightDur) / bounce1Dur;
        const bounceH = Math.sin(bU * Math.PI) * 0.36;
        p.root.position.set(p.landPos.x, p.landPos.y + bounceH, p.landPos.z);

        // Squash on impact, stretch mid-bounce
        const squash = bU < 0.18 ? THREE.MathUtils.lerp(0.76, 1.06, bU / 0.18) : 1.0;
        p.bundleGroup.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
        p.bundleGroup.rotation.set(0, p.baseYaw, Math.sin(bU * Math.PI) * 0.1);
        p.floorRingMat.opacity = 0.55;
      } else if (t < flightDur + bounce1Dur + bounce2Dur) {
        // Second smaller bounce!
        allSettled = false;
        if (!p.bounceSoundPlayed) {
          p.bounceSoundPlayed = true;
          templeAudio.playParcelDrop(idx, 0.45);
        }
        const bU = (t - flightDur - bounce1Dur) / bounce2Dur;
        const bounceH = Math.sin(bU * Math.PI) * 0.11;
        p.root.position.set(p.landPos.x, p.landPos.y + bounceH, p.landPos.z);
        p.bundleGroup.scale.setScalar(1);
        p.bundleGroup.rotation.set(0, p.baseYaw, 0);
        p.beaconBeamMat.opacity = bU * 0.16;
        p.tagMat.opacity = bU * 0.95;
      } else {
        // Resting on temple floor: subtle inviting breath/wiggle if unopened, or rotating treasure crystal if opened!
        p.root.position.copy(p.landPos);
        p.tagMat.opacity = 0.96;
        p.tagSprite.position.y = 0.66 + Math.sin(elapsed * 2.8 + idx * 1.5) * 0.035;

        if (!p.opened) {
          // Periodic playful "unbox me!" wiggle on unopened parcels
          const wiggleWave = Math.sin(elapsed * 4.5 + idx * 2.1);
          const activePulse = Math.max(0, Math.sin(elapsed * 1.4 + idx * 1.9));
          p.bundleGroup.rotation.set(0, p.baseYaw, wiggleWave * activePulse * 0.055);
          const breath = 1 + activePulse * 0.035;
          p.bundleGroup.scale.set(breath, 1 / breath, breath);
          p.floorRingMat.opacity = 0.42 + Math.sin(elapsed * 3.2 + idx) * 0.16;
          p.beaconBeamMat.opacity = 0.13 + Math.sin(elapsed * 2.5 + idx) * 0.05;
        } else {
          p.bundleGroup.scale.setScalar(1);
          p.bundleGroup.rotation.set(0, p.baseYaw, 0);
          p.floorRingMat.opacity = 0.32;
          p.beaconBeamMat.opacity = 0.08;
          const crystal = p.openedFlapsGroup.getObjectByName('treasureCore');
          if (crystal) {
            crystal.rotation.y += dt * 1.6;
            crystal.position.y = 0.33 + Math.sin(elapsed * 2.6 + idx) * 0.035;
          }
        }
      }

      // Expand & fade landing shockwave ring
      if (p.impactWaveMat.opacity > 0.01) {
        p.impactWave.scale.addScalar(dt * 2.6);
        p.impactWaveMat.opacity = Math.max(0, p.impactWaveMat.opacity - dt * 1.5);
      }
    });

    // Swirl golden motes softly around the dropped parcels on the floor
    this.sparks.forEach((sp, sIdx) => {
      const targetParcel = this.parcels[sIdx % 3];
      if (!targetParcel.root.visible) {
        sp.sprite.visible = false;
        return;
      }
      sp.sprite.visible = true;
      const angle = elapsed * 1.6 + sp.angleOffset;
      const r = 0.24 + (sIdx % 3) * 0.09;
      const h = ((elapsed * 0.45 + sIdx * 0.13) % 1) * 0.68;
      sp.sprite.position.set(
        targetParcel.root.position.x + Math.cos(angle) * r,
        targetParcel.root.position.y + 0.08 + h,
        targetParcel.root.position.z + Math.sin(angle) * r,
      );
    });

    if (this.state === 'dropping' && allSettled) {
      this.state = 'resting';
    }
  }

  dispose(): void {
    this.sparkTex.dispose();
    this.haloTex.dispose();
    this.tagTextures.forEach((t) => t.dispose());
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
