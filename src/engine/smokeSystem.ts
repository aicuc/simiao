import * as THREE from 'three';
import { createSmokeSprite, createGlowSprite } from './proceduralTextures';

interface SmokeParticle {
  x: number;
  y: number;
  z: number;
  age: number;
  maxAge: number;
  phase: number;
  speedY: number;
  spread: number;
  baseScale: number;
}

export class IncenseSmokeEmitter {
  public readonly points: THREE.Points;
  public active = false;

  private readonly count: number;
  private readonly origins: THREE.Vector3[];
  private readonly particles: SmokeParticle[] = [];
  private readonly positions: Float32Array;
  private readonly alphas: Float32Array;
  private readonly sizes: Float32Array;
  private readonly geometry: THREE.BufferGeometry;
  private readonly scaleFactor: number;

  constructor(
    origins: THREE.Vector3[],
    count = 60,
    scaleFactor = 1.0,
    tintHex = '#ebe5dc',
    initiallyActive = false,
  ) {
    this.origins = origins;
    this.count = count;
    this.scaleFactor = scaleFactor;
    this.active = initiallyActive;

    this.positions = new Float32Array(count * 3);
    this.alphas = new Float32Array(count);
    this.sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const origin = origins[i % origins.length];
      const maxAge = 2.6 + Math.random() * 1.6;
      const p: SmokeParticle = {
        x: origin.x,
        y: origin.y,
        z: origin.z,
        age: Math.random() * maxAge,
        maxAge,
        phase: Math.random() * Math.PI * 2,
        speedY: (0.28 + Math.random() * 0.16) * (0.85 + scaleFactor * 0.2),
        spread: (0.08 + Math.random() * 0.08) * scaleFactor,
        baseScale: (14 + Math.random() * 12) * scaleFactor,
      };
      this.particles.push(p);
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));

    const smokeTex = createSmokeSprite();
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uMap: { value: smokeTex },
        uColor: { value: new THREE.Color(tintHex) },
      },
      vertexShader: `
        attribute float aAlpha;
        attribute float aSize;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (280.0 / max(0.5, -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          float alpha = tex.a * vAlpha;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(uColor * tex.rgb, alpha);
        }
      `,
    });

    this.points = new THREE.Points(this.geometry, material);
    this.points.frustumCulled = false;
  }

  public update(dt: number, elapsed: number): void {
    const posAttr = this.geometry.getAttribute('position') as THREE.BufferAttribute;
    const alphaAttr = this.geometry.getAttribute('aAlpha') as THREE.BufferAttribute;
    const sizeAttr = this.geometry.getAttribute('aSize') as THREE.BufferAttribute;

    for (let i = 0; i < this.count; i++) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        if (this.active) {
          const origin = this.origins[i % this.origins.length];
          p.x = origin.x + (Math.random() - 0.5) * 0.015;
          p.y = origin.y;
          p.z = origin.z + (Math.random() - 0.5) * 0.015;
          p.age = 0;
        } else {
          this.alphas[i] = 0;
          this.sizes[i] = 0;
          continue;
        }
      }

      if (!this.active && p.age < 0.05) {
        this.alphas[i] = 0;
        continue;
      }

      const life = p.age / p.maxAge;
      const origin = this.origins[i % this.origins.length];
      const y = origin.y + p.age * p.speedY;
      const swayX = Math.sin(elapsed * 1.15 + p.phase + life * 4.2) * p.spread * (0.25 + life * 1.4);
      const swayZ = Math.cos(elapsed * 0.92 + p.phase * 1.3 + life * 3.7) * p.spread * (0.25 + life * 1.4);

      this.positions[i * 3] = origin.x + swayX;
      this.positions[i * 3 + 1] = y;
      this.positions[i * 3 + 2] = origin.z + swayZ;

      const fadeIn = Math.min(1, life / 0.14);
      const fadeOut = Math.pow(1 - life, 1.35);
      this.alphas[i] = (this.active ? 0.52 : 0) * fadeIn * fadeOut;
      this.sizes[i] = (0.14 + life * 0.72) * this.scaleFactor * (p.baseScale / 18);
    }

    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
  }
}

/**
 * Floating golden temple motes & courtyard blossom dust catching candlelight.
 */
export class FloatingMotesSystem {
  public readonly points: THREE.Points;
  private readonly count: number;
  private readonly basePositions: Float32Array;
  private readonly phases: Float32Array;
  private readonly geometry: THREE.BufferGeometry;

  constructor(count = 260) {
    this.count = count;
    this.basePositions = new Float32Array(count * 3);
    const positions = new Float32Array(count * 3);
    this.phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 34;
      const y = 0.4 + Math.random() * 5.8;
      const z = -17 + Math.random() * 32;
      this.basePositions[i * 3] = x;
      this.basePositions[i * 3 + 1] = y;
      this.basePositions[i * 3 + 2] = z;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.phases[i] = Math.random() * Math.PI * 2;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.08,
      map: createGlowSprite('rgba(255, 224, 155, 0.95)'),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, mat);
    this.points.frustumCulled = false;
  }

  public update(elapsed: number): void {
    const pos = this.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < this.count; i++) {
      const ph = this.phases[i];
      arr[i * 3] = this.basePositions[i * 3] + Math.sin(elapsed * 0.28 + ph) * 0.35;
      arr[i * 3 + 1] = this.basePositions[i * 3 + 1] + Math.sin(elapsed * 0.42 + ph * 1.7) * 0.25;
      arr[i * 3 + 2] = this.basePositions[i * 3 + 2] + Math.cos(elapsed * 0.25 + ph * 0.9) * 0.35;
    }
    pos.needsUpdate = true;
  }
}
