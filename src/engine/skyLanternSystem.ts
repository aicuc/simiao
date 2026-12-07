import * as THREE from 'three';

function createLanternGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255, 246, 205, 1)');
    grad.addColorStop(0.32, 'rgba(255, 192, 85, 0.62)');
    grad.addColorStop(0.68, 'rgba(235, 120, 35, 0.18)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface LanternSlot {
  group: THREE.Group;
  halo: THREE.Sprite;
  haloMat: THREE.SpriteMaterial;
  coreMesh: THREE.Mesh;
  active: boolean;
  ambient: boolean;
  age: number;
  maxAge: number;
  baseX: number;
  baseZ: number;
  y: number;
  speedY: number;
  swayPhase: number;
  swayAmp: number;
  rotSpeed: number;
}

/**
 * 3D Floating Lotus Sky Lanterns (祈福莲花孔明灯) drifting serenely into the temple sky.
 */
export class SkyLanternSystem {
  public readonly root: THREE.Group;
  private readonly slots: LanternSlot[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly glowTex: THREE.CanvasTexture;

  constructor(poolSize = 24, ambientCount = 6) {
    this.root = new THREE.Group();
    this.root.name = 'SkyLanternSystem';
    this.glowTex = createLanternGlowTexture();

    // Sculpted paper lantern shade + lotus petal base + inner candle core
    const shadeGeo = new THREE.CylinderGeometry(0.19, 0.13, 0.34, 10, 1, false);
    const capGeo = new THREE.ConeGeometry(0.195, 0.09, 10);
    const lotusBaseGeo = new THREE.CylinderGeometry(0.22, 0.08, 0.07, 8);
    const coreGeo = new THREE.SphereGeometry(0.065, 8, 8);

    this.geometries.push(shadeGeo, capGeo, lotusBaseGeo, coreGeo);

    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0xffcf78,
      emissive: 0xff8c24,
      emissiveIntensity: 0.92,
      roughness: 0.45,
      metalness: 0.05,
      transparent: true,
      opacity: 0.92,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xb83728,
      emissive: 0x6e1b12,
      emissiveIntensity: 0.45,
      roughness: 0.6,
    });
    const lotusMat = new THREE.MeshStandardMaterial({
      color: 0xf4a4b8,
      emissive: 0xd96b43,
      emissiveIntensity: 0.55,
      roughness: 0.5,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfff7d6,
    });

    this.materials.push(shadeMat, capMat, lotusMat, coreMat);

    for (let i = 0; i < poolSize; i++) {
      const group = new THREE.Group();

      const shade = new THREE.Mesh(shadeGeo, shadeMat);
      shade.position.y = 0.17;
      group.add(shade);

      const topCap = new THREE.Mesh(capGeo, capMat);
      topCap.position.y = 0.38;
      group.add(topCap);

      const lotus = new THREE.Mesh(lotusBaseGeo, lotusMat);
      lotus.position.y = 0.02;
      group.add(lotus);

      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.y = 0.12;
      group.add(coreMesh);

      const haloMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.78,
      });
      this.materials.push(haloMat);

      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.16;
      halo.scale.set(1.25, 1.25, 1);
      group.add(halo);

      group.visible = false;
      this.root.add(group);

      this.slots.push({
        group,
        halo,
        haloMat,
        coreMesh,
        active: false,
        ambient: false,
        age: 0,
        maxAge: 22,
        baseX: 0,
        baseZ: 0,
        y: 0,
        speedY: 0.55,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.45,
        rotSpeed: (Math.random() - 0.5) * 0.4,
      });
    }

    // Seed serene ambient floating sky lanterns above the courtyard roofs
    for (let i = 0; i < Math.min(ambientCount, poolSize); i++) {
      this.seedAmbientSlot(this.slots[i], true);
    }
  }

  private seedAmbientSlot(slot: LanternSlot, initialSpread: boolean): void {
    const angle = Math.random() * Math.PI * 2;
    const radius = 3.5 + Math.random() * 10.5;
    slot.active = true;
    slot.ambient = true;
    slot.baseX = Math.cos(angle) * radius;
    slot.baseZ = -2.5 + Math.sin(angle) * radius * 0.85;
    slot.y = initialSpread ? 5.6 + Math.random() * 12.0 : 4.2 + Math.random() * 2.0;
    slot.speedY = 0.28 + Math.random() * 0.18;
    slot.age = initialSpread ? Math.random() * 12 : 0;
    slot.maxAge = 34 + Math.random() * 12;
    slot.swayPhase = Math.random() * Math.PI * 2;
    slot.swayAmp = 0.55 + Math.random() * 0.45;
    slot.group.visible = true;
  }

  /**
   * Releases 1 or more warm glowing Lotus Sky Lanterns right in front of the player!
   */
  public spawnLanterns(playerPos: THREE.Vector3, playerYaw: number, count = 1): void {
    const sinY = Math.sin(playerYaw);
    const cosY = Math.cos(playerYaw);

    for (let n = 0; n < count; n++) {
      // Find an inactive slot, or recycle the oldest non-fresh slot
      let chosen = this.slots.find((s) => !s.active);
      if (!chosen) {
        chosen = this.slots.reduce((best, cur) => (cur.age > best.age ? cur : best), this.slots[0]);
      }

      const forwardDist = 2.0 + n * 0.45 + Math.random() * 0.5;
      const lateralSpread = (n - (count - 1) / 2) * 0.85 + (Math.random() - 0.5) * 0.35;

      const spawnX = playerPos.x - sinY * forwardDist + cosY * lateralSpread;
      const spawnZ = playerPos.z - cosY * forwardDist - sinY * lateralSpread;

      chosen.active = true;
      chosen.ambient = false;
      chosen.age = 0;
      chosen.maxAge = 24 + Math.random() * 6;
      chosen.baseX = spawnX;
      chosen.baseZ = spawnZ;
      chosen.y = Math.max(1.15, playerPos.y - 0.35 + n * 0.18);
      chosen.speedY = 0.68 + Math.random() * 0.24;
      chosen.swayPhase = Math.random() * Math.PI * 2;
      chosen.swayAmp = 0.42 + Math.random() * 0.35;
      chosen.rotSpeed = (Math.random() - 0.5) * 0.55;
      chosen.group.position.set(spawnX, chosen.y, spawnZ);
      chosen.group.scale.setScalar(0.2);
      chosen.group.visible = true;
    }
  }

  public update(dt: number, elapsed: number): void {
    for (const slot of this.slots) {
      if (!slot.active) continue;

      slot.age += dt;
      slot.y += slot.speedY * dt;

      if (slot.age >= slot.maxAge || slot.y > 28) {
        if (slot.ambient) {
          this.seedAmbientSlot(slot, false);
        } else {
          slot.active = false;
          slot.group.visible = false;
          continue;
        }
      }

      const life = slot.age / slot.maxAge;
      const growIn = slot.ambient ? 1 : Math.min(1, slot.age / 0.48);
      const fadeOut = life > 0.82 ? Math.max(0, 1 - (life - 0.82) / 0.18) : 1;

      const swayX = Math.sin(elapsed * 0.55 + slot.swayPhase) * slot.swayAmp * (0.4 + life * 1.1);
      const swayZ = Math.cos(elapsed * 0.46 + slot.swayPhase * 1.3) * slot.swayAmp * (0.4 + life * 1.1);

      slot.group.position.set(slot.baseX + swayX, slot.y, slot.baseZ + swayZ);
      slot.group.rotation.y += slot.rotSpeed * dt;
      slot.group.rotation.z = Math.sin(elapsed * 1.2 + slot.swayPhase) * 0.06;

      const scale = (slot.ambient ? 0.88 : 1.02) * (0.2 + 0.8 * growIn) * (0.65 + 0.35 * fadeOut);
      slot.group.scale.setScalar(scale);

      const flicker = 0.82 + Math.sin(elapsed * 7.5 + slot.swayPhase * 3.1) * 0.14;
      slot.haloMat.opacity = 0.78 * flicker * fadeOut * growIn;
      const haloScale = (1.15 + flicker * 0.22) * fadeOut;
      slot.halo.scale.set(haloScale, haloScale, 1);
    }
  }

  public dispose(): void {
    this.glowTex.dispose();
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
