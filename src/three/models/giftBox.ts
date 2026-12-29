import * as THREE from 'three';
import {
  createBrushedGoldRoughness,
  createContactShadowTexture,
  createVelvetTexture,
  createWaxSealTexture,
} from '../proceduralTextures';

export interface GiftBoxHandle {
  group: THREE.Group;
  setOpenProgress: (progress: number, time: number) => void;
  updateIdle: (time: number, isOpening: boolean) => void;
  dispose: () => void;
}

/**
 * Multi-part composite 3D Royal Gift Box:
 * - Grounded velvet base with recessed glowing golden interior chamber
 * - Brushed champagne-gold corner trim brackets & bottom plinth rail
 * - Crossed satin ribbons with beveled metallic edges
 * - Hinged overhanging velvet lid with sculpted 8-loop bow + curling ribbon tails
 * - Golden embossed seal medallion & radial interior light burst beam
 */
export function createRoyalGiftBox(): GiftBoxHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const { map: velvetMap, bumpMap: velvetBump } = createVelvetTexture('#382317', 256);
  const { map: innerGlowMap } = createVelvetTexture('#593820', 128);
  const goldRoughness = createBrushedGoldRoughness(256);
  const sealTex = createWaxSealTexture('D', 256);
  const shadowTex = createContactShadowTexture(256);
  disposables.push(velvetMap, velvetBump, innerGlowMap, goldRoughness, sealTex, shadowTex);

  const velvetMat = new THREE.MeshPhysicalMaterial({
    map: velvetMap,
    bumpMap: velvetBump,
    bumpScale: 0.015,
    roughness: 0.72,
    metalness: 0.08,
    sheen: 0.72,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color('#b87525'),
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d6a84b'),
    roughness: 0.22,
    roughnessMap: goldRoughness,
    metalness: 0.95,
    clearcoat: 0.42,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.5,
  });

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f4d58a'),
    roughness: 0.24,
    metalness: 0.8,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
    emissive: new THREE.Color('#6b420f'),
    emissiveIntensity: 0.14,
  });

  const innerGoldMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fff1d6'),
  });

  const beamMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#f4d58a'),
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const sealMat = new THREE.MeshPhysicalMaterial({
    map: sealTex,
    roughness: 0.28,
    metalness: 0.86,
    clearcoat: 0.55,
  });

  disposables.push(velvetMat, goldMat, ribbonMat, innerGoldMat, beamMat, sealMat);

  // Soft radial contact shadow grounded beneath the box
  const shadowGeo = new THREE.PlaneGeometry(4.4, 4.4);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.01;
  group.add(shadowMesh);
  disposables.push(shadowGeo, shadowMat);

  // Main body group (sits flush at y = 0)
  const boxW = 2.15;
  const boxH = 1.65;
  const wallThick = 0.1;

  const baseGroup = new THREE.Group();
  group.add(baseGroup);

  // Subtle gold base plinth trim rail
  const plinthGeo = new THREE.BoxGeometry(boxW + 0.12, 0.12, boxW + 0.12);
  const plinth = new THREE.Mesh(plinthGeo, goldMat);
  plinth.position.y = 0.06;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  baseGroup.add(plinth);
  disposables.push(plinthGeo);

  // Hollow 4-wall body so the glowing golden interior is genuinely revealed
  const bottomGeo = new THREE.BoxGeometry(boxW, wallThick, boxW);
  const bottom = new THREE.Mesh(bottomGeo, velvetMat);
  bottom.position.y = 0.12 + wallThick / 2;
  baseGroup.add(bottom);
  disposables.push(bottomGeo);

  const wallGeoX = new THREE.BoxGeometry(boxW, boxH, wallThick);
  const wallGeoZ = new THREE.BoxGeometry(wallThick, boxH, boxW - wallThick * 2);
  disposables.push(wallGeoX, wallGeoZ);

  const frontWall = new THREE.Mesh(wallGeoX, velvetMat);
  frontWall.position.set(0, 0.12 + boxH / 2, boxW / 2 - wallThick / 2);
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;
  baseGroup.add(frontWall);

  const backWall = new THREE.Mesh(wallGeoX, velvetMat);
  backWall.position.set(0, 0.12 + boxH / 2, -boxW / 2 + wallThick / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  baseGroup.add(backWall);

  const leftWall = new THREE.Mesh(wallGeoZ, velvetMat);
  leftWall.position.set(-boxW / 2 + wallThick / 2, 0.12 + boxH / 2, 0);
  leftWall.castShadow = true;
  baseGroup.add(leftWall);

  const rightWall = new THREE.Mesh(wallGeoZ, velvetMat);
  rightWall.position.set(boxW / 2 - wallThick / 2, 0.12 + boxH / 2, 0);
  rightWall.castShadow = true;
  baseGroup.add(rightWall);

  // Corner brushed-gold trim pillars
  const cornerGeo = new THREE.BoxGeometry(0.11, boxH + 0.04, 0.11);
  disposables.push(cornerGeo);
  const cornerOffset = boxW / 2 - 0.01;
  [
    [-cornerOffset, -cornerOffset],
    [cornerOffset, -cornerOffset],
    [-cornerOffset, cornerOffset],
    [cornerOffset, cornerOffset],
  ].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(cornerGeo, goldMat);
    corner.position.set(cx, 0.12 + boxH / 2, cz);
    baseGroup.add(corner);
  });

  // Crossed champagne-gold satin ribbons wrapping the base
  const ribW = 0.28;
  const ribDepth = boxW + 0.045;
  const baseRib1Geo = new THREE.BoxGeometry(ribW, boxH + 0.02, ribDepth);
  const baseRib2Geo = new THREE.BoxGeometry(ribDepth, boxH + 0.02, ribW);
  const baseRib1 = new THREE.Mesh(baseRib1Geo, ribbonMat);
  baseRib1.position.y = 0.12 + boxH / 2;
  const baseRib2 = new THREE.Mesh(baseRib2Geo, ribbonMat);
  baseRib2.position.y = 0.12 + boxH / 2;
  baseGroup.add(baseRib1, baseRib2);
  disposables.push(baseRib1Geo, baseRib2Geo);

  // Front circular monogram seal medallion
  const sealGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.06, 32);
  const seal = new THREE.Mesh(sealGeo, sealMat);
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0, 0.96, boxW / 2 + 0.045);
  baseGroup.add(seal);
  disposables.push(sealGeo);

  // Glowing golden core inside the box
  const coreGeo = new THREE.SphereGeometry(0.56, 24, 24);
  const core = new THREE.Mesh(coreGeo, innerGoldMat);
  core.position.y = 0.86;
  baseGroup.add(core);
  disposables.push(coreGeo);

  const innerLight = new THREE.PointLight('#ffdf8a', 0.2, 8.5, 1.5);
  innerLight.position.set(0, 1.25, 0);
  baseGroup.add(innerLight);

  // Volumetric upward light burst cone revealed when opening
  const beamGeo = new THREE.CylinderGeometry(1.9, 0.65, 5.2, 32, 1, true);
  beamGeo.translate(0, 2.6, 0);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = 1.45;
  baseGroup.add(beam);
  disposables.push(beamGeo);

  // Hinged overhanging lid pivoting from the rear top edge
  const lidPivot = new THREE.Group();
  const lidBaseY = 0.12 + boxH;
  lidPivot.position.set(0, lidBaseY, -boxW / 2 - 0.06);
  group.add(lidPivot);

  const lidW = boxW + 0.22;
  const lidH = 0.42;
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, lidH / 2 - 0.06, boxW / 2 + 0.06);
  lidPivot.add(lidGroup);

  const lidBodyGeo = new THREE.BoxGeometry(lidW, lidH, lidW);
  const lidBody = new THREE.Mesh(lidBodyGeo, velvetMat);
  lidBody.castShadow = true;
  lidBody.receiveShadow = true;
  lidGroup.add(lidBody);
  disposables.push(lidBodyGeo);

  // Gold lip trim around bottom rim of lid
  const lidTrimGeo = new THREE.BoxGeometry(lidW + 0.05, 0.06, lidW + 0.05);
  const lidTrim = new THREE.Mesh(lidTrimGeo, goldMat);
  lidTrim.position.y = -lidH / 2 + 0.03;
  lidGroup.add(lidTrim);
  disposables.push(lidTrimGeo);

  // Lid ribbons
  const lidRib1Geo = new THREE.BoxGeometry(ribW + 0.02, lidH + 0.05, lidW + 0.06);
  const lidRib2Geo = new THREE.BoxGeometry(lidW + 0.06, lidH + 0.05, ribW + 0.02);
  lidGroup.add(new THREE.Mesh(lidRib1Geo, ribbonMat), new THREE.Mesh(lidRib2Geo, ribbonMat));
  disposables.push(lidRib1Geo, lidRib2Geo);

  // Sculptural 8-loop satin ribbon bow atop the lid
  const bowGroup = new THREE.Group();
  bowGroup.position.y = lidH / 2 + 0.04;
  lidGroup.add(bowGroup);

  const knotGeo = new THREE.SphereGeometry(0.18, 20, 16);
  knotGeo.scale(1.1, 0.72, 1.1);
  bowGroup.add(new THREE.Mesh(knotGeo, goldMat));
  disposables.push(knotGeo);

  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0),
    new THREE.Vector3(0.32, 0.42, 0.14),
    new THREE.Vector3(0.66, 0.34, 0.0),
    new THREE.Vector3(0.56, 0.08, -0.08),
    new THREE.Vector3(0, 0.02, 0),
  ]);
  const loopGeo = new THREE.TubeGeometry(loopCurve, 26, 0.075, 12, false);
  loopGeo.scale(1, 0.9, 1.35);
  disposables.push(loopGeo);

  for (let i = 0; i < 6; i++) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.rotation.y = (i / 6) * Math.PI * 2;
    loop.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.09;
    loop.scale.setScalar(i % 2 === 0 ? 1.0 : 0.84);
    bowGroup.add(loop);
  }

  // Two gently draping ribbon tails
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.06, 0.08),
    new THREE.Vector3(0.28, 0.08, 0.48),
    new THREE.Vector3(0.46, -0.05, 0.96),
    new THREE.Vector3(0.58, -0.22, 1.24),
  ]);
  const tailGeo = new THREE.TubeGeometry(tailCurve, 20, 0.055, 8, false);
  tailGeo.scale(1.2, 0.25, 1);
  const tailR = new THREE.Mesh(tailGeo, ribbonMat);
  const tailL = new THREE.Mesh(tailGeo, ribbonMat);
  tailL.scale.x = -1.2;
  bowGroup.add(tailR, tailL);
  disposables.push(tailGeo);

  // Subtle floating gold halos around the gift pedestal
  const ringGeo = new THREE.TorusGeometry(1.85, 0.014, 12, 84);
  const ring = new THREE.Mesh(ringGeo, goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  group.add(ring);
  disposables.push(ringGeo);

  return {
    group,
    setOpenProgress(progress: number, time: number) {
      const p = THREE.MathUtils.clamp(progress, 0, 1);
      // Ease out cubic lid hinge opening backward
      const lidEase = 1 - Math.pow(1 - p, 3);
      lidPivot.rotation.x = -lidEase * 2.02; // swings backward past 115 degrees
      lidPivot.position.y = lidBaseY + lidEase * 0.28;

      // Glowing burst intensifies rapidly on open
      innerLight.intensity = 0.2 + Math.sin(p * Math.PI * 0.85) * 14 + p * 6;
      beamMat.opacity = Math.min(0.42, p * 0.52) * (0.9 + Math.sin(time * 4.5) * 0.1);
      beam.scale.set(0.6 + lidEase * 0.85, 0.3 + lidEase * 1.15, 0.6 + lidEase * 0.85);
      core.scale.setScalar(1 + lidEase * 0.55);
      bowGroup.rotation.y = Math.sin(time * 1.2) * 0.04;
      ring.scale.setScalar(1 + lidEase * 0.22);
    },
    updateIdle(time: number, isOpening: boolean) {
      group.position.y = Math.sin(time * 1.15) * 0.08;
      if (!isOpening) {
        group.rotation.y = Math.sin(time * 0.42) * 0.28 + time * 0.12;
        ring.rotation.z = time * 0.3;
        innerLight.intensity = 0.25 + Math.sin(time * 2.2) * 0.12;
      }
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
