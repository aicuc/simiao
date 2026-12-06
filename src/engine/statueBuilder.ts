import * as THREE from 'three';
import { createSculpturePatinaTexture } from './proceduralTextures';

/**
 * Builds museum-styled 3D sculpted Bodhisattva statues (Manjushri & Guanyin)
 * with subtle antique patina micro-relief, carved anatomical facial features,
 * flowing draped bell sleeves, pleated meditation robes, and sacred attributes.
 */
export function buildSculptedBodhisattva(kind: 'wenshu' | 'guanyin'): THREE.Group {
  const root = new THREE.Group();
  const isGuanyin = kind === 'guanyin';

  const bodyPatina = isGuanyin
    ? createSculpturePatinaTexture('#e8ddd0', '#9d8974')
    : createSculpturePatinaTexture('#c89438', '#422e14');

  const bodyMat = isGuanyin
    ? new THREE.MeshStandardMaterial({
        map: bodyPatina.map,
        bumpMap: bodyPatina.bumpMap,
        bumpScale: 0.012,
        roughness: 0.34,
        metalness: 0.14,
        emissive: 0x221612,
        emissiveIntensity: 0.04,
      })
    : new THREE.MeshStandardMaterial({
        map: bodyPatina.map,
        bumpMap: bodyPatina.bumpMap,
        bumpScale: 0.018,
        roughness: 0.32,
        metalness: 0.84,
        emissive: 0x261805,
        emissiveIntensity: 0.04,
      });

  const goldPatina = createSculpturePatinaTexture('#d9a844', '#543913');
  const goldMat = new THREE.MeshStandardMaterial({
    map: goldPatina.map,
    bumpMap: goldPatina.bumpMap,
    bumpScale: 0.016,
    roughness: 0.28,
    metalness: 0.88,
    emissive: 0x291a04,
    emissiveIntensity: 0.04,
  });

  const robeAccentMat = isGuanyin
    ? new THREE.MeshStandardMaterial({
        map: bodyPatina.map,
        bumpMap: bodyPatina.bumpMap,
        bumpScale: 0.018,
        color: 0xd9cbb8,
        roughness: 0.42,
        metalness: 0.12,
      })
    : new THREE.MeshStandardMaterial({
        color: 0x7d2018,
        bumpMap: goldPatina.bumpMap,
        bumpScale: 0.02,
        roughness: 0.5,
        metalness: 0.35,
      });

  const hairMat = new THREE.MeshStandardMaterial({
    color: isGuanyin ? 0x241d19 : 0x1e1912,
    roughness: 0.65,
    metalness: 0.15,
  });

  // 1. Guardian Lion Mount (青狮坐骑) for Manjushri
  if (!isGuanyin) {
    const lionMat = new THREE.MeshStandardMaterial({
      color: 0x1f4954,
      bumpMap: goldPatina.bumpMap,
      bumpScale: 0.025,
      roughness: 0.42,
      metalness: 0.6,
    });
    const lionGroup = new THREE.Group();
    lionGroup.position.set(0, 0.08, 0.05);

    const lionBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.5, 10, 18), lionMat);
    lionBody.rotation.z = Math.PI / 2;
    lionBody.position.set(0, 0.18, 0.04);
    lionGroup.add(lionBody);

    const lionHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), goldMat);
    lionHead.position.set(-0.36, 0.33, 0.24);
    lionGroup.add(lionHead);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), goldMat);
      curl.position.set(-0.36 + Math.cos(a) * 0.2, 0.33 + Math.sin(a) * 0.2, 0.19);
      lionGroup.add(curl);
    }
    root.add(lionGroup);
  }

  const figure = new THREE.Group();
  figure.position.y = isGuanyin ? 0.0 : 0.28;
  root.add(figure);

  // 2. Pleated Lower Draped Robes cascading over the throne
  const skirtGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.84, 0.02),
      new THREE.Vector2(0.8, 0.12),
      new THREE.Vector2(0.68, 0.26),
      new THREE.Vector2(0.46, 0.42),
      new THREE.Vector2(0.28, 0.62),
    ],
    40,
  );
  // Modulate subtle radial robe drapery folds
  const sPos = skirtGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    const angle = Math.atan2(z, x);
    const ripple = Math.sin(angle * 12) * 0.024 * Math.max(0, 0.55 - y);
    sPos.setX(i, x + Math.cos(angle) * ripple);
    sPos.setZ(i, (z + Math.sin(angle) * ripple) * 0.72);
  }
  skirtGeo.computeVertexNormals();
  figure.add(new THREE.Mesh(skirtGeo, robeAccentMat));

  // Crossed lotus knees wrapped in drapery
  [-1, 1].forEach((side) => {
    const knee = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.38, 10, 18), bodyMat);
    knee.rotation.z = side * 1.32;
    knee.rotation.y = side * 0.28;
    knee.position.set(side * 0.34, 0.18, 0.2);
    figure.add(knee);
  });

  // 3. Sculpted Torso & Draped Shoulders
  const torsoGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.26, 0.44),
      new THREE.Vector2(0.21, 0.64),
      new THREE.Vector2(0.27, 0.86),
      new THREE.Vector2(0.34, 1.06),
      new THREE.Vector2(0.17, 1.16),
      new THREE.Vector2(0.105, 1.24),
    ],
    28,
  );
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.scale.set(1.06, 1.0, 0.68);
  figure.add(torso);

  // Broad draped shoulder cape / mantle
  const mantle = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.08, 12, 24, Math.PI * 1.1),
    robeAccentMat,
  );
  mantle.position.set(0, 1.03, 0.02);
  mantle.rotation.x = Math.PI * 0.48;
  mantle.rotation.z = -0.15;
  figure.add(mantle);

  // Gold-trimmed Monastic Sash & Chest Necklace
  const sashCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.27, 1.1, 0.14),
    new THREE.Vector3(-0.07, 0.88, 0.21),
    new THREE.Vector3(0.23, 0.63, 0.17),
    new THREE.Vector3(0.26, 0.84, -0.14),
    new THREE.Vector3(-0.22, 1.1, -0.13),
  ]);
  figure.add(new THREE.Mesh(new THREE.TubeGeometry(sashCurve, 32, 0.036, 10, true), goldMat));

  for (let i = 0; i < 11; i++) {
    const t = (i / 10 - 0.5) * 1.15;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), goldMat);
    bead.position.set(Math.sin(t) * 0.21, 1.01 - Math.cos(t) * 0.075, 0.19);
    figure.add(bead);
  }

  // 4. Anatomically Refined Head, Brow, Nose Bridge, Serene Lips & Crown
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.42, 0.02);
  figure.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 28, 24), bodyMat);
  head.scale.set(0.9, 1.12, 0.94);
  headGroup.add(head);

  // Subtle carved nose bridge & brow ridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 6), bodyMat);
  nose.position.set(0, 0.0, 0.17);
  nose.rotation.x = 0.28;
  headGroup.add(nose);

  const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.034, 4, 8), bodyMat);
  lips.rotation.z = Math.PI / 2;
  lips.position.set(0, -0.068, 0.162);
  headGroup.add(lips);

  // Gently sculpted meditative eye shadows (subtle bronze/ivory lids, not flat cartoons)
  [-1, 1].forEach((side) => {
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 6, 12, Math.PI * 0.72), bodyMat);
    brow.position.set(side * 0.056, 0.035, 0.155);
    brow.rotation.z = Math.PI * 0.14;
    headGroup.add(brow);

    const lid = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.028, 4, 6), hairMat);
    lid.rotation.z = Math.PI / 2 - side * 0.08;
    lid.position.set(side * 0.054, 0.016, 0.164);
    headGroup.add(lid);

    // Elongated earlobes
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.115, 6, 10), bodyMat);
    ear.position.set(side * 0.172, -0.025, 0.0);
    ear.rotation.z = side * 0.08;
    headGroup.add(ear);
  });

  // Urna forehead jewel
  const urna = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), goldMat);
  urna.position.set(0, 0.064, 0.176);
  headGroup.add(urna);

  // Sculpted Hair & Ornate Multi-Tiered Crown
  const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), hairMat);
  hairBun.position.set(0, 0.21, -0.02);
  headGroup.add(hairBun);

  if (isGuanyin) {
    // Flowing carved veil draping gently from crown behind ears to shoulders
    const veilCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.96, -0.02),
      new THREE.Vector3(-0.22, 1.38, -0.05),
      new THREE.Vector3(0, 1.66, -0.04),
      new THREE.Vector3(0.22, 1.38, -0.05),
      new THREE.Vector3(0.34, 0.96, -0.02),
    ]);
    figure.add(new THREE.Mesh(new THREE.TubeGeometry(veilCurve, 32, 0.075, 14, false), robeAccentMat));

    // Three-lobed Amitabha Golden Crown
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.155, 0.045, 20), goldMat);
    band.position.set(0, 0.135, 0.02);
    headGroup.add(band);

    [-0.36, 0, 0.36].forEach((a, idx) => {
      const crest = new THREE.Mesh(
        new THREE.ConeGeometry(idx === 1 ? 0.075 : 0.052, idx === 1 ? 0.2 : 0.14, 6),
        goldMat,
      );
      crest.position.set(Math.sin(a) * 0.15, 0.22, Math.cos(a) * 0.15);
      headGroup.add(crest);
    });
  } else {
    // Manjushri 5-Buddha Filigree Crown
    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.065, 20), goldMat);
    crownBand.position.set(0, 0.135, 0.01);
    headGroup.add(crownBand);

    for (let i = -2; i <= 2; i++) {
      const a = i * 0.4;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.18 - Math.abs(i) * 0.02, 5), goldMat);
      leaf.position.set(Math.sin(a) * 0.16, 0.22, Math.cos(a) * 0.16);
      leaf.rotation.x = 0.1;
      headGroup.add(leaf);
    }
  }

  // 5. Flowing Celestial Silk Ribbons (天衣飘带)
  [-1, 1].forEach((side) => {
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.2, 1.12, -0.1),
      new THREE.Vector3(side * 0.56, 1.18, -0.04),
      new THREE.Vector3(side * 0.72, 0.78, 0.05),
      new THREE.Vector3(side * 0.62, 0.38, 0.1),
      new THREE.Vector3(side * 0.76, 0.06, 0.04),
    ]);
    figure.add(new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 32, 0.024, 10, false), goldMat));
  });

  // 6. Draped Tapered Bell Sleeves & Hands Holding Sacred Attributes
  const makeDrapedSleeve = (pts: THREE.Vector3[], mat: THREE.Material) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const sleeve = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.078, 12, false), mat);
    figure.add(sleeve);
  };

  if (isGuanyin) {
    makeDrapedSleeve(
      [
        new THREE.Vector3(-0.27, 1.05, 0.02),
        new THREE.Vector3(-0.36, 0.84, 0.12),
        new THREE.Vector3(-0.24, 0.68, 0.25),
      ],
      robeAccentMat,
    );
    makeDrapedSleeve(
      [
        new THREE.Vector3(0.27, 1.05, 0.02),
        new THREE.Vector3(0.36, 0.86, 0.12),
        new THREE.Vector3(0.22, 0.74, 0.26),
      ],
      robeAccentMat,
    );

    // Pure White-Jade Vase (玉净瓶) & Willow Sprig
    const vase = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.055, 0.0),
          new THREE.Vector2(0.1, 0.085),
          new THREE.Vector2(0.04, 0.19),
          new THREE.Vector2(0.032, 0.28),
          new THREE.Vector2(0.048, 0.32),
        ],
        20,
      ),
      bodyMat,
    );
    vase.position.set(-0.2, 0.56, 0.3);
    figure.add(vase);

    const willow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.012, 0.3, 6),
      new THREE.MeshStandardMaterial({ color: 0x4c7c48, roughness: 0.65 }),
    );
    willow.position.set(-0.19, 0.94, 0.3);
    willow.rotation.z = -0.22;
    figure.add(willow);
  } else {
    makeDrapedSleeve(
      [
        new THREE.Vector3(0.27, 1.05, 0.02),
        new THREE.Vector3(0.42, 0.96, 0.1),
        new THREE.Vector3(0.48, 1.24, 0.16),
      ],
      bodyMat,
    );
    makeDrapedSleeve(
      [
        new THREE.Vector3(-0.27, 1.05, 0.02),
        new THREE.Vector3(-0.38, 0.86, 0.13),
        new THREE.Vector3(-0.22, 0.72, 0.25),
      ],
      bodyMat,
    );

    // Flaming Wisdom Sword (智慧金剑)
    const swordGroup = new THREE.Group();
    swordGroup.position.set(0.48, 1.34, 0.16);
    swordGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.2, 8), goldMat));
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.028, 0.04), goldMat);
    guard.position.y = 0.1;
    swordGroup.add(guard);
    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.034, 0.66, 4),
      new THREE.MeshStandardMaterial({
        color: 0xffdf7a,
        metalness: 0.92,
        roughness: 0.18,
        emissive: 0xff9f24,
        emissiveIntensity: 0.35,
      }),
    );
    blade.position.y = 0.44;
    swordGroup.add(blade);
    figure.add(swordGroup);

    // Lotus Stem + Sutra Scroll (般若经卷)
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 0.72, 0.25),
      new THREE.Vector3(-0.42, 1.0, 0.22),
      new THREE.Vector3(-0.46, 1.35, 0.18),
    ]);
    figure.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 18, 0.014, 8, false), goldMat));

    const scroll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.26, 12),
      new THREE.MeshStandardMaterial({ color: 0xf4dfa8, roughness: 0.42, emissive: 0x997022, emissiveIntensity: 0.18 }),
    );
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(-0.46, 1.38, 0.18);
    figure.add(scroll);
  }

  return root;
}
