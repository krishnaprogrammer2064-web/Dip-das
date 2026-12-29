import * as THREE from 'three';
import { createBrushedGoldRoughness, createContactShadowTexture } from '../proceduralTextures';

export interface BirthdayCakeHandle {
  group: THREE.Group;
  setWishState: (blownOut: boolean) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

interface FlameRef {
  outer: THREE.Mesh;
  inner: THREE.Mesh;
  light: THREE.PointLight;
  baseScale: number;
  phase: number;
  smokePuff: THREE.Mesh;
  smokeAge: number;
}

/**
 * Highly detailed composite 3D Three-Tier Luxury Birthday Cake:
 * - Fluted porcelain & champagne-gold pedestal stand seated flush at y = 0
 * - 3 tiered layers (dark chocolate ganache, smooth walnut chocolate, warm champagne ivory)
 * - Scalloped frosting pearl piping via InstancedMesh across all tiers
 * - Dripping gold ganache collars & sculptural gold arch halo topper
 * - 7 ivory & gold-striped candles with animated dual-layer glowing flames & smoke curls
 */
export function createBirthdayCake(): BirthdayCakeHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const goldRough = createBrushedGoldRoughness(256);
  const shadowTex = createContactShadowTexture(256);
  disposables.push(goldRough, shadowTex);

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d6a84b'),
    roughness: 0.2,
    roughnessMap: goldRough,
    metalness: 0.95,
    clearcoat: 0.48,
    envMapIntensity: 1.55,
  });

  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f5e8d1'),
    roughness: 0.22,
    metalness: 0.06,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
  });

  const tier1Mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#301a11'), // rich dark chocolate ganache
    roughness: 0.48,
    metalness: 0.08,
    sheen: 0.45,
    sheenColor: new THREE.Color('#b87525'),
    clearcoat: 0.22,
  });

  const tier2Mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#593820'), // smooth walnut chocolate velvet
    roughness: 0.52,
    metalness: 0.05,
    clearcoat: 0.2,
  });

  const tier3Mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f7ebd6'), // warm champagne ivory frosting
    roughness: 0.46,
    metalness: 0.04,
    clearcoat: 0.25,
  });

  const frostingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff1d6'),
    roughness: 0.42,
    metalness: 0.03,
  });

  const candleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff1d6'),
    roughness: 0.34,
    metalness: 0.06,
  });

  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#e08a22'),
    transparent: true,
    opacity: 0.92,
  });

  const flameInnerMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fff4cc'),
    transparent: true,
    opacity: 0.98,
  });

  const smokeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#d8c8b0'),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const truffleMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#b87525'), // gilded amber chocolate truffle accents
    roughness: 0.24,
    metalness: 0.62,
    clearcoat: 0.8,
  });

  disposables.push(
    goldMat,
    porcelainMat,
    tier1Mat,
    tier2Mat,
    tier3Mat,
    frostingMat,
    candleMat,
    flameOuterMat,
    flameInnerMat,
    smokeMat,
    truffleMat,
  );

  // Soft contact shadow directly under stand
  const shadowGeo = new THREE.PlaneGeometry(4.8, 4.8);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.01;
  group.add(shadowMesh);
  disposables.push(shadowGeo, shadowMat);

  // Sculpted Lathe pedestal stand
  const standPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.08, 0.0),
    new THREE.Vector2(1.0, 0.12),
    new THREE.Vector2(0.45, 0.24),
    new THREE.Vector2(0.32, 0.56),
    new THREE.Vector2(0.42, 0.7),
    new THREE.Vector2(1.88, 0.76),
    new THREE.Vector2(1.94, 0.84),
    new THREE.Vector2(1.82, 0.86),
    new THREE.Vector2(0.0, 0.86),
  ];
  const standGeo = new THREE.LatheGeometry(standPoints, 56);
  const stand = new THREE.Mesh(standGeo, porcelainMat);
  stand.castShadow = true;
  stand.receiveShadow = true;
  group.add(stand);
  disposables.push(standGeo);

  // Gold edge trim around stand plate
  const standTrimGeo = new THREE.TorusGeometry(1.92, 0.032, 12, 64);
  const standTrim = new THREE.Mesh(standTrimGeo, goldMat);
  standTrim.rotation.x = Math.PI / 2;
  standTrim.position.y = 0.82;
  group.add(standTrim);
  disposables.push(standTrimGeo);

  const cakeBaseY = 0.86;
  const tiers = [
    { r: 1.48, h: 0.78, y: cakeBaseY + 0.39, mat: tier1Mat, beads: 32 },
    { r: 1.06, h: 0.68, y: cakeBaseY + 0.78 + 0.34, mat: tier2Mat, beads: 24 },
    { r: 0.68, h: 0.56, y: cakeBaseY + 0.78 + 0.68 + 0.28, mat: tier3Mat, beads: 18 },
  ];

  // Shared bead piping geometry (InstancedMesh for crisp performance)
  const beadGeo = new THREE.SphereGeometry(0.068, 12, 10);
  const totalBeads = tiers.reduce((acc, t) => acc + t.beads, 0);
  const pipingInst = new THREE.InstancedMesh(beadGeo, frostingMat, totalBeads);
  const dummy = new THREE.Object3D();
  let beadIdx = 0;

  // Gold decorative drip collar pearls
  const goldBeadGeo = new THREE.SphereGeometry(0.048, 12, 10);
  const totalGoldBeads = tiers.reduce((acc, t) => acc + Math.floor(t.beads / 2), 0);
  const goldInst = new THREE.InstancedMesh(goldBeadGeo, goldMat, totalGoldBeads);
  let goldIdx = 0;
  disposables.push(beadGeo, goldBeadGeo);

  tiers.forEach((tier, tIdx) => {
    const cylGeo = new THREE.CylinderGeometry(tier.r, tier.r * 1.01, tier.h, 52);
    const mesh = new THREE.Mesh(cylGeo, tier.mat);
    mesh.position.y = tier.y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    disposables.push(cylGeo);

    // Metallic champagne gold base band around each tier
    const bandGeo = new THREE.TorusGeometry(tier.r + 0.015, 0.025, 10, 56);
    const band = new THREE.Mesh(bandGeo, goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = tier.y - tier.h / 2 + 0.03;
    group.add(band);
    disposables.push(bandGeo);

    // Dripping frosting collar along upper rim of each tier
    const rimY = tier.y + tier.h / 2;
    for (let i = 0; i < tier.beads; i++) {
      const angle = (i / tier.beads) * Math.PI * 2;
      const x = Math.cos(angle) * (tier.r + 0.01);
      const z = Math.sin(angle) * (tier.r + 0.01);
      dummy.position.set(x, rimY - 0.015, z);
      dummy.scale.set(1, 0.85, 1);
      dummy.updateMatrix();
      pipingInst.setMatrixAt(beadIdx++, dummy.matrix);

      // Alternating sculpted gold ganache drops
      if (i % 2 === 0 && goldIdx < totalGoldBeads) {
        const dropLen = 0.08 + ((i * 7 + tIdx * 3) % 4) * 0.045;
        dummy.position.set(Math.cos(angle) * (tier.r + 0.022), rimY - dropLen, Math.sin(angle) * (tier.r + 0.022));
        dummy.scale.set(0.95, 1.35 + (i % 3) * 0.25, 0.95);
        dummy.updateMatrix();
        goldInst.setMatrixAt(goldIdx++, dummy.matrix);
      }
    }

    // Gilded amber chocolate truffle accents on bottom & middle tier shoulders
    if (tIdx < 2) {
      const accentGeo = new THREE.SphereGeometry(0.085, 14, 12);
      disposables.push(accentGeo);
      const count = tIdx === 0 ? 6 : 4;
      for (let k = 0; k < count; k++) {
        const ang = (k / count) * Math.PI * 2 + 0.35;
        const truffle = new THREE.Mesh(accentGeo, truffleMat);
        truffle.position.set(Math.cos(ang) * (tier.r - 0.14), rimY + 0.055, Math.sin(ang) * (tier.r - 0.14));
        truffle.scale.set(1.1, 0.82, 1.1);
        group.add(truffle);
      }
    }
  });

  pipingInst.instanceMatrix.needsUpdate = true;
  pipingInst.computeBoundingSphere();
  goldInst.instanceMatrix.needsUpdate = true;
  goldInst.computeBoundingSphere();
  group.add(pipingInst, goldInst);

  // Delicate floating golden halo arch framing the top tier
  const topY = cakeBaseY + 0.78 + 0.68 + 0.56;
  const archGeo = new THREE.TorusGeometry(0.92, 0.02, 12, 64, Math.PI * 1.12);
  const arch = new THREE.Mesh(archGeo, goldMat);
  arch.position.set(0, topY + 0.35, -0.05);
  arch.rotation.z = -Math.PI * 0.06;
  group.add(arch);
  disposables.push(archGeo);

  // 7 Tapered Candles arranged in a royal crown pattern on the top tier
  const candleGeo = new THREE.CylinderGeometry(0.042, 0.048, 0.44, 16);
  const stripeGeo = new THREE.TorusGeometry(0.045, 0.008, 8, 18);
  const wickGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.07, 6);
  const flameOuterGeo = new THREE.ConeGeometry(0.045, 0.16, 12);
  flameOuterGeo.translate(0, 0.08, 0);
  const flameInnerGeo = new THREE.ConeGeometry(0.022, 0.095, 10);
  flameInnerGeo.translate(0, 0.045, 0);
  const smokeGeo = new THREE.SphereGeometry(0.065, 10, 8);
  disposables.push(candleGeo, stripeGeo, wickGeo, flameOuterGeo, flameInnerGeo, smokeGeo);

  const flames: FlameRef[] = [];
  const candlePositions: Array<[number, number, number]> = [[0, 0, 0.52]]; // slightly taller center candle
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    candlePositions.push([Math.cos(angle) * 0.42, Math.sin(angle) * 0.42, 0.44]);
  }

  candlePositions.forEach(([cx, cz, h], idx) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(cx, topY, cz);
    group.add(cGroup);

    const scaleH = h / 0.44;
    const candle = new THREE.Mesh(candleGeo, candleMat);
    candle.position.y = h / 2;
    candle.scale.y = scaleH;
    candle.castShadow = true;
    cGroup.add(candle);

    const goldRing = new THREE.Mesh(stripeGeo, goldMat);
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = h * 0.58;
    cGroup.add(goldRing);

    const goldRingBase = new THREE.Mesh(stripeGeo, goldMat);
    goldRingBase.rotation.x = Math.PI / 2;
    goldRingBase.position.y = 0.02;
    cGroup.add(goldRingBase);

    const wick = new THREE.Mesh(wickGeo, new THREE.MeshBasicMaterial({ color: '#1b141a' }));
    wick.position.y = h + 0.03;
    cGroup.add(wick);

    const outer = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    outer.position.y = h + 0.055;
    cGroup.add(outer);

    const inner = new THREE.Mesh(flameInnerGeo, flameInnerMat);
    inner.position.y = h + 0.06;
    cGroup.add(inner);

    const puff = new THREE.Mesh(smokeGeo, smokeMat.clone());
    puff.position.y = h + 0.14;
    cGroup.add(puff);
    disposables.push(puff.material as THREE.Material);

    // Only place real dynamic point lights on center + 2 alternating outer candles to keep lighting smooth
    const light = idx === 0 || idx === 2 || idx === 5
      ? new THREE.PointLight('#ffbd63', idx === 0 ? 1.8 : 0.9, 4.5, 1.8)
      : new THREE.PointLight('#ffbd63', 0, 1);
    light.position.y = h + 0.2;
    if (idx === 0 || idx === 2 || idx === 5) {
      cGroup.add(light);
    }

    flames.push({
      outer,
      inner,
      light,
      baseScale: idx === 0 ? 1.15 : 0.95,
      phase: idx * 1.4,
      smokePuff: puff,
      smokeAge: 99,
    });
  });

  let isBlownOut = false;

  return {
    group,
    setWishState(blownOut: boolean) {
      if (blownOut && !isBlownOut) {
        flames.forEach((f) => {
          f.smokeAge = 0;
        });
      }
      isBlownOut = blownOut;
    },
    update(time: number, dt: number) {
      arch.rotation.z = -Math.PI * 0.06 + Math.sin(time * 0.7) * 0.025;

      flames.forEach((f, idx) => {
        if (!isBlownOut) {
          const flicker =
            0.88 +
            Math.sin(time * 13.5 + f.phase) * 0.08 +
            Math.sin(time * 23.0 + f.phase * 1.7) * 0.05;
          const sway = Math.sin(time * 8.5 + f.phase) * 0.09;
          f.outer.visible = true;
          f.inner.visible = true;
          f.outer.scale.set(f.baseScale * (0.94 + Math.sin(time * 11 + f.phase) * 0.06), f.baseScale * flicker, f.baseScale);
          f.inner.scale.setScalar(f.baseScale * (0.9 + flicker * 0.1));
          f.outer.rotation.z = sway;
          f.inner.rotation.z = sway * 0.6;
          if (idx === 0 || idx === 2 || idx === 5) {
            f.light.intensity = (idx === 0 ? 1.85 : 0.95) * flicker;
          }
          (f.smokePuff.material as THREE.MeshBasicMaterial).opacity = 0;
        } else {
          f.outer.scale.lerp(new THREE.Vector3(0.001, 0.001, 0.001), Math.min(1, dt * 9));
          f.inner.scale.lerp(new THREE.Vector3(0.001, 0.001, 0.001), Math.min(1, dt * 9));
          if (f.outer.scale.y < 0.05) {
            f.outer.visible = false;
            f.inner.visible = false;
          }
          f.light.intensity = THREE.MathUtils.lerp(f.light.intensity, 0, Math.min(1, dt * 6));

          // Wispy curl of smoke rising after extinguishing
          if (f.smokeAge < 2.8) {
            f.smokeAge += dt;
            const prog = f.smokeAge / 2.8;
            f.smokePuff.position.y = 0.56 + prog * 1.15;
            f.smokePuff.position.x = Math.sin(prog * 7 + f.phase) * 0.12;
            f.smokePuff.scale.setScalar(0.75 + prog * 2.1);
            (f.smokePuff.material as THREE.MeshBasicMaterial).opacity = Math.sin(prog * Math.PI) * 0.34;
          } else {
            (f.smokePuff.material as THREE.MeshBasicMaterial).opacity = 0;
          }
        }
      });
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
