import * as THREE from 'three';
import {
  HALLS,
  HALL_MAP,
  getHallFacingYaw,
  hallLocalToWorld,
  type HallConfig,
  type HallId,
} from '../data/halls';

export interface PilgrimStyle {
  robeColor: number;
  trimColor: number;
  sashColor: number;
  skinColor?: number;
  hairColor?: number;
  scale?: number;
  topknot?: boolean;
  label?: string;
}

export interface AvatarPoseInput {
  position: THREE.Vector3;
  yaw: number;
  walkSpeed: number;
  isKneeling: boolean;
  bowProgress: number; // > 0 when actively bowing (0..1+)
  handsClasped?: boolean;
  statusLabel?: string;
  visible?: boolean;
}

function makeBadgeTexture(text: string, isPlayer = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const padX = 18;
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

    ctx.fillStyle = isPlayer ? 'rgba(138, 42, 26, 0.86)' : 'rgba(20, 16, 14, 0.72)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isPlayer ? 'rgba(246, 206, 128, 0.9)' : 'rgba(226, 192, 126, 0.58)';
    ctx.stroke();

    ctx.font = '600 24px "PingFang SC", "Noto Serif SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isPlayer ? '#fdf1d4' : '#f3e7cf';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Articulated 3D traditional pilgrim avatar.
 * Local forward faces -Z so setting root.rotation.y = yaw aligns directly with camera/hall yaw.
 */
export class PilgrimAvatar {
  readonly root: THREE.Group;
  private readonly bodyRoot: THREE.Group;
  private readonly torsoPivot: THREE.Group;
  private readonly headPivot: THREE.Group;
  private readonly leftArmPivot: THREE.Group;
  private readonly rightArmPivot: THREE.Group;
  private readonly leftLegPivot: THREE.Group;
  private readonly rightLegPivot: THREE.Group;
  private readonly prayerHandsGroup: THREE.Group;
  private readonly badgeSprite: THREE.Sprite | null = null;
  private readonly badgeMat: THREE.SpriteMaterial | null = null;
  private readonly badgeTextureCache = new Map<string, THREE.CanvasTexture>();
  private readonly materials: THREE.Material[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private walkPhase = Math.random() * Math.PI * 2;
  private currentLabel = '';
  private readonly isPlayer: boolean;

  constructor(style: PilgrimStyle, options?: { isPlayer?: boolean; showLabel?: boolean }) {
    this.isPlayer = Boolean(options?.isPlayer);
    this.root = new THREE.Group();
    this.bodyRoot = new THREE.Group();
    this.root.add(this.bodyRoot);

    const scale = style.scale ?? 1.0;
    this.bodyRoot.scale.setScalar(scale);

    const robeMat = new THREE.MeshStandardMaterial({
      color: style.robeColor,
      roughness: 0.85,
      metalness: 0.04,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: style.trimColor,
      roughness: 0.72,
      metalness: 0.12,
    });
    const sashMat = new THREE.MeshStandardMaterial({
      color: style.sashColor,
      roughness: 0.75,
      metalness: 0.08,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: style.skinColor ?? 0xe8bfa0,
      roughness: 0.68,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: style.hairColor ?? 0x1d1918,
      roughness: 0.9,
      metalness: 0.02,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: 0x1f1b1a,
      roughness: 0.88,
      metalness: 0.04,
    });
    this.materials.push(robeMat, trimMat, sashMat, skinMat, hairMat, shoeMat);

    // Lower legs (origin at hip height ~0.68)
    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-0.1, 0.68, 0);
    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(0.1, 0.68, 0);
    this.bodyRoot.add(this.leftLegPivot, this.rightLegPivot);

    const legGeo = new THREE.CylinderGeometry(0.068, 0.06, 0.62, 10);
    const shoeGeo = new THREE.BoxGeometry(0.11, 0.07, 0.2);
    this.geometries.push(legGeo, shoeGeo);

    for (const pivot of [this.leftLegPivot, this.rightLegPivot]) {
      const legMesh = new THREE.Mesh(legGeo, trimMat);
      legMesh.position.y = -0.31;
      legMesh.castShadow = true;
      const shoeMesh = new THREE.Mesh(shoeGeo, shoeMat);
      shoeMesh.position.set(0, -0.64, -0.04); // toes toward -Z
      shoeMesh.castShadow = true;
      pivot.add(legMesh, shoeMesh);
    }

    // Torso pivot at waist (y = 0.72)
    this.torsoPivot = new THREE.Group();
    this.torsoPivot.position.set(0, 0.72, 0);
    this.bodyRoot.add(this.torsoPivot);

    // Flowing robe skirt & chest coat
    const skirtGeo = new THREE.CylinderGeometry(0.175, 0.255, 0.56, 14);
    const chestGeo = new THREE.CylinderGeometry(0.18, 0.17, 0.52, 14);
    const sashGeo = new THREE.CylinderGeometry(0.186, 0.186, 0.09, 14);
    const collarGeo = new THREE.TorusGeometry(0.115, 0.025, 8, 16, Math.PI * 1.45);
    this.geometries.push(skirtGeo, chestGeo, sashGeo, collarGeo);

    const skirt = new THREE.Mesh(skirtGeo, robeMat);
    skirt.position.y = -0.18;
    skirt.castShadow = true;
    const chest = new THREE.Mesh(chestGeo, robeMat);
    chest.position.y = 0.26;
    chest.castShadow = true;
    const sash = new THREE.Mesh(sashGeo, sashMat);
    sash.position.y = 0.04;
    const collar = new THREE.Mesh(collarGeo, trimMat);
    collar.position.set(0, 0.51, -0.01);
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = Math.PI * 0.28;
    this.torsoPivot.add(skirt, chest, sash, collar);

    // Head pivot (y = 0.55 relative to torso -> ~1.27m shoulder, head center ~1.43m)
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.56, 0);
    this.torsoPivot.add(this.headPivot);

    const neckGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.08, 10);
    const headGeo = new THREE.SphereGeometry(0.135, 14, 12);
    const hairCapGeo = new THREE.SphereGeometry(0.141, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const eyeGeo = new THREE.SphereGeometry(0.015, 6, 6);
    this.geometries.push(neckGeo, headGeo, hairCapGeo, eyeGeo);

    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.y = 0.03;
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 0.17;
    head.castShadow = true;
    const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
    hairCap.position.set(0, 0.178, 0.012);
    hairCap.rotation.x = 0.14;
    this.headPivot.add(neck, head, hairCap);

    // Eyes on -Z face so gaze/facing direction is clear
    const leftEye = new THREE.Mesh(eyeGeo, hairMat);
    leftEye.position.set(-0.045, 0.175, -0.122);
    const rightEye = new THREE.Mesh(eyeGeo, hairMat);
    rightEye.position.set(0.045, 0.175, -0.122);
    this.headPivot.add(leftEye, rightEye);

    if (style.topknot ?? true) {
      const bunGeo = new THREE.SphereGeometry(0.052, 10, 10);
      this.geometries.push(bunGeo);
      const bun = new THREE.Mesh(bunGeo, hairMat);
      bun.position.set(0, 0.32, 0.035);
      this.headPivot.add(bun);
    }

    // Left & Right Arms (at shoulders)
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.22, 0.46, 0);
    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.22, 0.46, 0);
    this.torsoPivot.add(this.leftArmPivot, this.rightArmPivot);

    const sleeveGeo = new THREE.CylinderGeometry(0.052, 0.072, 0.42, 10);
    const cuffGeo = new THREE.CylinderGeometry(0.074, 0.076, 0.05, 10);
    const handGeo = new THREE.SphereGeometry(0.044, 8, 8);
    this.geometries.push(sleeveGeo, cuffGeo, handGeo);

    for (const pivot of [this.leftArmPivot, this.rightArmPivot]) {
      const sleeve = new THREE.Mesh(sleeveGeo, robeMat);
      sleeve.position.y = -0.2;
      sleeve.castShadow = true;
      const cuff = new THREE.Mesh(cuffGeo, trimMat);
      cuff.position.y = -0.4;
      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.y = -0.45;
      pivot.add(sleeve, cuff, hand);
    }

    // Clasped prayer hands placed cleanly in front of chest (-Z) when kneeling/praying
    this.prayerHandsGroup = new THREE.Group();
    this.prayerHandsGroup.position.set(0, 0.24, -0.25);
    const palmGeo = new THREE.BoxGeometry(0.045, 0.11, 0.085);
    this.geometries.push(palmGeo);
    const leftPalm = new THREE.Mesh(palmGeo, skinMat);
    leftPalm.position.set(-0.018, 0, 0);
    leftPalm.rotation.z = -0.14;
    const rightPalm = new THREE.Mesh(palmGeo, skinMat);
    rightPalm.position.set(0.018, 0, 0);
    rightPalm.rotation.z = 0.14;
    this.prayerHandsGroup.add(leftPalm, rightPalm);
    this.prayerHandsGroup.visible = false;
    this.torsoPivot.add(this.prayerHandsGroup);

    if (options?.showLabel ?? Boolean(style.label)) {
      const initial = style.label || (this.isPlayer ? '我' : '香客');
      this.currentLabel = initial;
      const tex = this.getOrCreateBadgeTexture(initial);
      this.badgeMat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        depthTest: true,
      });
      this.badgeSprite = new THREE.Sprite(this.badgeMat);
      this.badgeSprite.position.set(0, 1.92 * scale, 0);
      this.badgeSprite.scale.set(1.12, 0.27, 1);
      this.root.add(this.badgeSprite);
    }
  }

  private getOrCreateBadgeTexture(text: string): THREE.CanvasTexture {
    const cached = this.badgeTextureCache.get(text);
    if (cached) return cached;
    const created = makeBadgeTexture(text, this.isPlayer);
    this.badgeTextureCache.set(text, created);
    return created;
  }

  update(dt: number, pose: AvatarPoseInput): void {
    this.root.visible = pose.visible ?? true;
    this.root.position.copy(pose.position);
    this.root.rotation.y = pose.yaw;

    if (!this.root.visible) return;

    const moving = pose.walkSpeed > 0.08 && !pose.isKneeling;
    if (moving) {
      this.walkPhase += dt * Math.min(10, 4.8 + pose.walkSpeed * 2.2);
    }

    const stride = moving ? Math.sin(this.walkPhase) * Math.min(0.45, pose.walkSpeed * 0.22) : 0;

    if (pose.isKneeling) {
      // Lower body onto kneeling cushion; legs tuck back cleanly
      this.bodyRoot.position.y = THREE.MathUtils.lerp(this.bodyRoot.position.y, -0.36, Math.min(1, dt * 10));
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 1.35, Math.min(1, dt * 10));
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, 1.35, Math.min(1, dt * 10));

      // Three-kowtow bow dip synced cleanly with bowProgress (0..3 cycles or normalized wave)
      let bowAngle = 0;
      if (pose.bowProgress > 0) {
        const cycle = Math.sin(pose.bowProgress * Math.PI);
        bowAngle = Math.max(0, cycle) * 0.72;
      }

      // Lean forward toward -Z (negative rotation.x pitches upper body forward toward -Z)
      this.torsoPivot.rotation.x = THREE.MathUtils.lerp(
        this.torsoPivot.rotation.x,
        -0.1 - bowAngle,
        Math.min(1, dt * 12)
      );
      this.headPivot.rotation.x = THREE.MathUtils.lerp(
        this.headPivot.rotation.x,
        -0.14 - bowAngle * 0.35,
        Math.min(1, dt * 12)
      );

      // Raise arms forward toward clasped hands (合十)
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, -0.82, Math.min(1, dt * 10));
      this.leftArmPivot.rotation.z = THREE.MathUtils.lerp(this.leftArmPivot.rotation.z, 0.28, Math.min(1, dt * 10));
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.82, Math.min(1, dt * 10));
      this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(this.rightArmPivot.rotation.z, -0.28, Math.min(1, dt * 10));
      this.prayerHandsGroup.visible = true;
    } else {
      this.bodyRoot.position.y = THREE.MathUtils.lerp(this.bodyRoot.position.y, 0, Math.min(1, dt * 10));
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, stride, Math.min(1, dt * 12));
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, -stride, Math.min(1, dt * 12));
      this.torsoPivot.rotation.x = THREE.MathUtils.lerp(
        this.torsoPivot.rotation.x,
        moving ? -0.04 : 0,
        Math.min(1, dt * 10)
      );
      this.headPivot.rotation.x = THREE.MathUtils.lerp(this.headPivot.rotation.x, 0, Math.min(1, dt * 10));

      if (pose.handsClasped) {
        this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, -0.78, Math.min(1, dt * 10));
        this.leftArmPivot.rotation.z = THREE.MathUtils.lerp(this.leftArmPivot.rotation.z, 0.28, Math.min(1, dt * 10));
        this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.78, Math.min(1, dt * 10));
        this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(this.rightArmPivot.rotation.z, -0.28, Math.min(1, dt * 10));
        this.prayerHandsGroup.visible = true;
      } else {
        this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, -stride * 0.78, Math.min(1, dt * 12));
        this.leftArmPivot.rotation.z = THREE.MathUtils.lerp(this.leftArmPivot.rotation.z, -0.06, Math.min(1, dt * 10));
        this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, stride * 0.78, Math.min(1, dt * 12));
        this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(this.rightArmPivot.rotation.z, 0.06, Math.min(1, dt * 10));
        this.prayerHandsGroup.visible = false;
      }
    }

    if (this.badgeSprite && this.badgeMat && pose.statusLabel && pose.statusLabel !== this.currentLabel) {
      this.currentLabel = pose.statusLabel;
      this.badgeMat.map = this.getOrCreateBadgeTexture(pose.statusLabel);
      this.badgeMat.needsUpdate = true;
    }
  }

  dispose(): void {
    this.badgeTextureCache.forEach((tex) => tex.dispose());
    this.badgeTextureCache.clear();
    this.badgeMat?.dispose();
    this.materials.forEach((m) => m.dispose());
    this.geometries.forEach((g) => g.dispose());
  }
}

type PilgrimPhase =
  | 'entering_gate'
  | 'courtyard_cauldron'
  | 'walking_to_hall'
  | 'kneeling_prayer'
  | 'leaving_hall'
  | 'exiting_gate';

interface AutonomousPilgrim {
  id: string;
  baseName: string;
  avatar: PilgrimAvatar;
  pos: THREE.Vector3;
  yaw: number;
  phase: PilgrimPhase;
  phaseTimer: number;
  speed: number;
  waypoints: THREE.Vector3[];
  targetHallId: HallId;
  targetCushionIdx: number;
  bowProgress: number;
}

interface RemotePeerState {
  tabId: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  walkSpeed: number;
  isKneeling: boolean;
  bowProgress: number;
  lastSeen: number;
}

const PILGRIM_PRESETS: Array<{ name: string; style: PilgrimStyle }> = [
  { name: '林居士', style: { robeColor: 0x3b4d5e, trimColor: 0x24313d, sashColor: 0x9c7a3c, scale: 1.0 } },
  { name: '苏施主', style: { robeColor: 0x7c4338, trimColor: 0x4e2922, sashColor: 0xd8b26e, scale: 0.96 } },
  { name: '陈居士', style: { robeColor: 0x5c5244, trimColor: 0x38322a, sashColor: 0xb08b49, scale: 1.02 } },
  { name: '沈香客', style: { robeColor: 0x4c5e4e, trimColor: 0x2e3b30, sashColor: 0xc8a35d, scale: 0.95 } },
  { name: '周善信', style: { robeColor: 0x624b60, trimColor: 0x3d2e3c, sashColor: 0xd2a860, scale: 0.98 } },
  { name: '净心居士', style: { robeColor: 0x74634b, trimColor: 0x4b3f30, sashColor: 0x8f392c, scale: 0.99 } },
  { name: '赵居士', style: { robeColor: 0x374352, trimColor: 0x212933, sashColor: 0x9e7d41, scale: 1.01 } },
];

const CUSHION_OFFSETS = [-1.08, 0, 1.08];

function getCushionWorldPos(hall: HallConfig, cushionIdx: number): THREE.Vector3 {
  const lx = CUSHION_OFFSETS[cushionIdx] ?? 0;
  const lz = -hall.depth / 2 + 2.8 + 1.05;
  const [x, y, z] = hallLocalToWorld(hall, lx, 0, lz);
  return new THREE.Vector3(x, y, z);
}

function getOutsideHallPos(hall: HallConfig): THREE.Vector3 {
  const [x, y, z] = hallLocalToWorld(hall, 0, -hall.floorElevation, hall.depth / 2 + 2.85);
  return new THREE.Vector3(x, y, z);
}

function getThresholdPos(hall: HallConfig): THREE.Vector3 {
  const [x, y, z] = hallLocalToWorld(hall, 0, 0, hall.depth / 2 - 1.35);
  return new THREE.Vector3(x, y, z);
}

function getCourtyardCenterWait(seedIdx: number): THREE.Vector3 {
  const angle = (seedIdx / PILGRIM_PRESETS.length) * Math.PI * 2 + 0.5;
  const radius = 2.6 + (seedIdx % 2) * 0.65;
  return new THREE.Vector3(Math.cos(angle) * radius, 0, -0.5 + Math.sin(angle) * radius);
}

function yawBetween(from: THREE.Vector3, to: THREE.Vector3): number {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  return Math.atan2(-dx, -dz);
}

function lerpAngle(current: number, target: number, alpha: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * alpha;
}

/**
 * Manages live visiting temple pilgrims entering from the Mountain Gate,
 * touring the courtyard, opening doors, kneeling at free cushions, and syncing across open tabs.
 */
export class PilgrimCrowdManager {
  readonly root: THREE.Group;
  private readonly pilgrims: AutonomousPilgrim[] = [];
  private readonly visitorPosCache: THREE.Vector3[] = [];
  private readonly tabId = `tab_${Math.random().toString(36).slice(2, 9)}`;
  private readonly channel: BroadcastChannel | null = null;
  private readonly remotePeers = new Map<string, { state: RemotePeerState; avatar: PilgrimAvatar }>();
  private lastBroadcastAt = 0;

  constructor(scene: THREE.Scene) {
    this.root = new THREE.Group();
    this.root.name = 'PilgrimCrowdGroup';
    scene.add(this.root);

    // Initialize staggered pilgrims: 2 entering through mountain gate, 2 around cauldron, 3 visiting halls
    PILGRIM_PRESETS.forEach((preset, idx) => {
      const hall = HALLS[idx % HALLS.length];
      const avatar = new PilgrimAvatar(preset.style, { showLabel: true });
      this.root.add(avatar.root);

      const pilgrim: AutonomousPilgrim = {
        id: `npc_${idx}`,
        baseName: preset.name,
        avatar,
        pos: new THREE.Vector3(),
        yaw: 0,
        phase: 'entering_gate',
        phaseTimer: 1.5,
        speed: 1.55 + (idx % 3) * 0.18,
        waypoints: [],
        targetHallId: hall.id,
        targetCushionIdx: idx % 3,
        bowProgress: 0,
      };

      if (idx < 2) {
        // Actively walking in through the mountain gate right when the user arrives
        const laneOffset = idx === 0 ? -0.75 : 0.75;
        pilgrim.pos.set(laneOffset, 0, 19.6 + idx * 1.4);
        pilgrim.yaw = 0;
        pilgrim.phase = 'entering_gate';
        pilgrim.waypoints = [
          new THREE.Vector3(laneOffset * 0.7, 0, 15.6),
          getCourtyardCenterWait(idx),
        ];
      } else if (idx < 4) {
        pilgrim.pos.copy(getCourtyardCenterWait(idx));
        pilgrim.yaw = yawBetween(pilgrim.pos, new THREE.Vector3(0, 0, -0.5));
        pilgrim.phase = 'courtyard_cauldron';
        pilgrim.phaseTimer = 2.4 + idx * 1.3;
      } else {
        const cushionPos = getCushionWorldPos(hall, pilgrim.targetCushionIdx);
        pilgrim.pos.copy(cushionPos);
        pilgrim.yaw = getHallFacingYaw(hall);
        pilgrim.phase = 'kneeling_prayer';
        pilgrim.phaseTimer = 5.5 + (idx % 3) * 2.5;
      }

      this.pilgrims.push(pilgrim);
    });

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel('simiao_pilgrim_sync_v1');
        this.channel.onmessage = (evt: MessageEvent) => {
          const msg = evt.data as RemotePeerState & { type?: string };
          if (!msg || msg.tabId === this.tabId) return;
          if (msg.type === 'bye') {
            const existing = this.remotePeers.get(msg.tabId);
            if (existing) {
              this.root.remove(existing.avatar.root);
              existing.avatar.dispose();
              this.remotePeers.delete(msg.tabId);
            }
            return;
          }
          if (msg.type === 'pose') {
            let entry = this.remotePeers.get(msg.tabId);
            if (!entry) {
              const avatar = new PilgrimAvatar(
                {
                  robeColor: 0x8c4435,
                  trimColor: 0x5c291e,
                  sashColor: 0xe6be72,
                  label: msg.name || '同修香客',
                },
                { showLabel: true }
              );
              this.root.add(avatar.root);
              entry = { state: { ...msg, lastSeen: performance.now() }, avatar };
              this.remotePeers.set(msg.tabId, entry);
            } else {
              entry.state = { ...msg, lastSeen: performance.now() };
            }
          }
        };
      } catch {
        this.channel = null;
      }
    }
  }

  private isSpotOccupied(target: THREE.Vector3, selfId: string, playerPos: THREE.Vector3): boolean {
    if (Math.hypot(target.x - playerPos.x, target.z - playerPos.z) < 0.8) {
      return true;
    }
    for (const p of this.pilgrims) {
      if (p.id === selfId) continue;
      if (Math.hypot(p.pos.x - target.x, p.pos.z - target.z) < 0.75) {
        return true;
      }
      const lastWp = p.waypoints[p.waypoints.length - 1];
      if (lastWp && Math.hypot(lastWp.x - target.x, lastWp.z - target.z) < 0.75) {
        return true;
      }
    }
    return false;
  }

  private pickHallAndCushion(self: AutonomousPilgrim, playerPos: THREE.Vector3): { hall: HallConfig; cushionIdx: number } {
    const startIdx = Math.floor(Math.random() * HALLS.length);
    for (let hOffset = 0; hOffset < HALLS.length; hOffset++) {
      const hall = HALLS[(startIdx + hOffset) % HALLS.length];
      // Prefer left (0) and right (2) cushions first so center cushion (1) stays welcoming for user
      const preferredOrder = [0, 2, 1];
      for (const cIdx of preferredOrder) {
        const spot = getCushionWorldPos(hall, cIdx);
        if (!this.isSpotOccupied(spot, self.id, playerPos)) {
          return { hall, cushionIdx: cIdx };
        }
      }
    }
    const fallbackHall = HALLS[startIdx];
    return { hall: fallbackHall, cushionIdx: 0 };
  }

  private statusLabelFor(p: AutonomousPilgrim): string {
    const hallName = HALL_MAP[p.targetHallId]?.shortName ?? '大殿';
    switch (p.phase) {
      case 'entering_gate':
        return `${p.baseName} · 入山门`;
      case 'courtyard_cauldron':
        return `${p.baseName} · 敬香`;
      case 'walking_to_hall':
        return `${p.baseName} · 往${hallName}`;
      case 'kneeling_prayer':
        return `${p.baseName} · 礼拜中`;
      case 'leaving_hall':
        return `${p.baseName} · 游院`;
      case 'exiting_gate':
        return `${p.baseName} · 辞归`;
    }
  }

  update(
    dt: number,
    playerPose: {
      pos: THREE.Vector3;
      yaw: number;
      walkSpeed: number;
      isKneeling: boolean;
      bowProgress: number;
    }
  ): void {
    const now = performance.now();

    // Broadcast local player pose across browser tabs so multiple open tabs see each other live
    if (this.channel && now - this.lastBroadcastAt > 110) {
      this.lastBroadcastAt = now;
      this.channel.postMessage({
        type: 'pose',
        tabId: this.tabId,
        name: '同修香客',
        x: playerPose.pos.x,
        y: Math.max(0, playerPose.pos.y - 1.68),
        z: playerPose.pos.z,
        yaw: playerPose.yaw,
        walkSpeed: playerPose.walkSpeed,
        isKneeling: playerPose.isKneeling,
        bowProgress: playerPose.bowProgress,
      });
    }

    this.visitorPosCache.length = 0;

    for (const p of this.pilgrims) {
      let walkSpeed = 0;
      let handsClasped = false;
      const hall = HALL_MAP[p.targetHallId];

      if (p.waypoints.length > 0) {
        const target = p.waypoints[0];
        const dx = target.x - p.pos.x;
        const dz = target.z - p.pos.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.14) {
          p.pos.copy(target);
          p.waypoints.shift();
        } else {
          const step = Math.min(dist, p.speed * dt);
          const ratio = step / dist;
          p.pos.x += dx * ratio;
          p.pos.z += dz * ratio;
          p.pos.y = THREE.MathUtils.lerp(p.pos.y, target.y, Math.min(1, ratio * 1.35 + dt * 5));
          const targetYaw = yawBetween(p.pos, target);
          p.yaw = lerpAngle(p.yaw, targetYaw, Math.min(1, dt * 7));
          walkSpeed = p.speed;
        }
      } else {
        switch (p.phase) {
          case 'entering_gate': {
            p.phase = 'courtyard_cauldron';
            p.phaseTimer = 3.2 + Math.random() * 2.8;
            break;
          }
          case 'courtyard_cauldron': {
            const cauldronYaw = yawBetween(p.pos, new THREE.Vector3(0, 0, -0.5));
            p.yaw = lerpAngle(p.yaw, cauldronYaw, Math.min(1, dt * 5));
            handsClasped = true;
            p.phaseTimer -= dt;
            if (p.phaseTimer <= 0) {
              const chosen = this.pickHallAndCushion(p, playerPose.pos);
              p.targetHallId = chosen.hall.id;
              p.targetCushionIdx = chosen.cushionIdx;
              p.phase = 'walking_to_hall';
              p.waypoints = [
                getOutsideHallPos(chosen.hall),
                getThresholdPos(chosen.hall),
                getCushionWorldPos(chosen.hall, chosen.cushionIdx),
              ];
            }
            break;
          }
          case 'walking_to_hall': {
            p.phase = 'kneeling_prayer';
            p.phaseTimer = 8.5 + Math.random() * 4.5;
            p.bowProgress = 0;
            break;
          }
          case 'kneeling_prayer': {
            const faceYaw = getHallFacingYaw(hall);
            p.yaw = lerpAngle(p.yaw, faceYaw, Math.min(1, dt * 8));
            p.phaseTimer -= dt;
            p.bowProgress = (p.bowProgress + dt * 0.72) % 3;
            if (p.phaseTimer <= 0) {
              p.bowProgress = 0;
              p.phase = 'leaving_hall';
              const nextSpot = getCourtyardCenterWait(Math.floor(Math.random() * PILGRIM_PRESETS.length));
              p.waypoints = [getThresholdPos(hall), getOutsideHallPos(hall), nextSpot];
            }
            break;
          }
          case 'leaving_hall': {
            if (Math.random() < 0.35) {
              p.phase = 'exiting_gate';
              const lane = (Math.random() - 0.5) * 1.4;
              p.waypoints = [new THREE.Vector3(lane, 0, 15.8), new THREE.Vector3(lane, 0, 21.5)];
            } else {
              p.phase = 'courtyard_cauldron';
              p.phaseTimer = 2.6 + Math.random() * 2.5;
            }
            break;
          }
          case 'exiting_gate': {
            // Re-enter cleanly from outside the mountain gate as a new pilgrim arriving
            const lane = (Math.random() - 0.5) * 1.4;
            p.pos.set(lane, 0, 22.0);
            p.yaw = 0;
            p.phase = 'entering_gate';
            p.waypoints = [
              new THREE.Vector3(lane * 0.6, 0, 15.6),
              getCourtyardCenterWait(Math.floor(Math.random() * PILGRIM_PRESETS.length)),
            ];
            break;
          }
        }
      }

      p.avatar.update(dt, {
        position: p.pos,
        yaw: p.yaw,
        walkSpeed,
        isKneeling: p.phase === 'kneeling_prayer',
        bowProgress: p.phase === 'kneeling_prayer' ? p.bowProgress : 0,
        handsClasped,
        statusLabel: this.statusLabelFor(p),
        visible: true,
      });

      this.visitorPosCache.push(p.pos);
    }

    // Update & prune cross-tab live remote peer avatars
    for (const [tabId, entry] of this.remotePeers.entries()) {
      if (now - entry.state.lastSeen > 5000) {
        this.root.remove(entry.avatar.root);
        entry.avatar.dispose();
        this.remotePeers.delete(tabId);
        continue;
      }
      const targetPos = new THREE.Vector3(entry.state.x, entry.state.y, entry.state.z);
      entry.avatar.update(dt, {
        position: targetPos,
        yaw: entry.state.yaw,
        walkSpeed: entry.state.walkSpeed,
        isKneeling: entry.state.isKneeling,
        bowProgress: entry.state.bowProgress,
        statusLabel: entry.state.isKneeling ? '同修香客 · 礼拜中' : '同修香客',
        visible: true,
      });
      this.visitorPosCache.push(entry.avatar.root.position);
    }
  }

  getVisitorPositions(): THREE.Vector3[] {
    return this.visitorPosCache;
  }

  dispose(): void {
    if (this.channel) {
      try {
        this.channel.postMessage({ type: 'bye', tabId: this.tabId });
        this.channel.close();
      } catch {
        // Ignore close errors
      }
    }
    for (const p of this.pilgrims) {
      p.avatar.dispose();
    }
    for (const entry of this.remotePeers.values()) {
      entry.avatar.dispose();
    }
    this.remotePeers.clear();
  }
}
