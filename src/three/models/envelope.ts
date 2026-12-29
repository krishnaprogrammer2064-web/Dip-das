import * as THREE from 'three';
import { createVelvetTexture, createWaxSealTexture } from '../proceduralTextures';

export interface EnvelopeHandle {
  group: THREE.Group;
  setOpenProgress: (progress: number, time: number) => void;
  dispose: () => void;
}

/**
 * Cinematic 3D Royal Envelope crafted from dark chocolate linen with
 * champagne-gold bevel borders, embossed circular royal gold wax seal ("K"), hinged top flap,
 * and sliding warm ivory parchment letter sheet inside.
 */
export function createRoyalEnvelope(): EnvelopeHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const { map: velvetMap, bumpMap: velvetBump } = createVelvetTexture('#382317', 256);
  const sealTex = createWaxSealTexture('K', 256);
  disposables.push(velvetMap, velvetBump, sealTex);

  const envMat = new THREE.MeshPhysicalMaterial({
    map: velvetMap,
    bumpMap: velvetBump,
    bumpScale: 0.012,
    roughness: 0.68,
    metalness: 0.12,
    sheen: 0.62,
    sheenColor: new THREE.Color('#b87525'),
    side: THREE.DoubleSide,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d6a84b'),
    roughness: 0.22,
    metalness: 0.94,
    clearcoat: 0.42,
    envMapIntensity: 1.48,
  });

  const sealMat = new THREE.MeshPhysicalMaterial({
    map: sealTex,
    roughness: 0.26,
    metalness: 0.88,
    clearcoat: 0.55,
  });

  const parchmentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff1d6'),
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  disposables.push(envMat, goldMat, sealMat, parchmentMat);

  const w = 3.4;
  const h = 2.25;

  // Back wall
  const backGeo = new THREE.BoxGeometry(w, h, 0.05);
  const back = new THREE.Mesh(backGeo, envMat);
  back.position.z = -0.04;
  group.add(back);
  disposables.push(backGeo);

  // Thin brushed-gold outer border frame
  const edgeTopGeo = new THREE.BoxGeometry(w + 0.04, 0.04, 0.08);
  const edgeSideGeo = new THREE.BoxGeometry(0.04, h + 0.04, 0.08);
  const topEdge = new THREE.Mesh(edgeTopGeo, goldMat);
  topEdge.position.set(0, h / 2, -0.02);
  const botEdge = new THREE.Mesh(edgeTopGeo, goldMat);
  botEdge.position.set(0, -h / 2, -0.02);
  const lEdge = new THREE.Mesh(edgeSideGeo, goldMat);
  lEdge.position.set(-w / 2, 0, -0.02);
  const rEdge = new THREE.Mesh(edgeSideGeo, goldMat);
  rEdge.position.set(w / 2, 0, -0.02);
  group.add(topEdge, botEdge, lEdge, rEdge);
  disposables.push(edgeTopGeo, edgeSideGeo);

  // Cream parchment letter sheet sliding gracefully upward
  const letterGeo = new THREE.BoxGeometry(w - 0.36, h - 0.24, 0.025);
  const letterMesh = new THREE.Mesh(letterGeo, parchmentMat);
  letterMesh.position.set(0, 0, 0.0);
  // Decorative gold horizontal rule lines drawn via thin strips on the letter face
  const lineGeo = new THREE.BoxGeometry(w * 0.56, 0.025, 0.03);
  const linesGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const ln = new THREE.Mesh(lineGeo, goldMat);
    ln.position.set(0, 0.52 - i * 0.22, 0.01);
    linesGroup.add(ln);
  }
  letterMesh.add(linesGroup);
  group.add(letterMesh);
  disposables.push(letterGeo, lineGeo);

  // Front triangular pocket flaps (left, right, bottom)
  const makeTriShape = (pts: Array<[number, number]>) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: false });
  };

  const bottomFlapGeo = makeTriShape([
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [0, 0.14],
  ]);
  const bottomFlap = new THREE.Mesh(bottomFlapGeo, envMat);
  bottomFlap.position.z = 0.045;
  group.add(bottomFlap);

  const leftFlapGeo = makeTriShape([
    [-w / 2, -h / 2],
    [-w / 2, h / 2],
    [0.08, 0],
  ]);
  const leftFlap = new THREE.Mesh(leftFlapGeo, envMat);
  leftFlap.position.z = 0.03;
  group.add(leftFlap);

  const rightFlapGeo = makeTriShape([
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-0.08, 0],
  ]);
  const rightFlap = new THREE.Mesh(rightFlapGeo, envMat);
  rightFlap.position.z = 0.03;
  group.add(rightFlap);
  disposables.push(bottomFlapGeo, leftFlapGeo, rightFlapGeo);

  // Top hinged triangular flap pivoting along y = h / 2
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, h / 2, 0.062);
  group.add(flapPivot);

  const topFlapGeo = makeTriShape([
    [-w / 2, 0],
    [w / 2, 0],
    [0, -h * 0.57],
  ]);
  const topFlap = new THREE.Mesh(topFlapGeo, envMat);
  flapPivot.add(topFlap);
  disposables.push(topFlapGeo);

  // Gold edge trim along the top flap V-lines
  const diagLen = Math.hypot(w / 2, h * 0.57);
  const diagGeo = new THREE.BoxGeometry(diagLen, 0.028, 0.038);
  const diagAngle = Math.atan2(h * 0.57, w / 2);
  const diagL = new THREE.Mesh(diagGeo, goldMat);
  diagL.position.set(-w / 4, -h * 0.285, 0.015);
  diagL.rotation.z = -diagAngle;
  const diagR = new THREE.Mesh(diagGeo, goldMat);
  diagR.position.set(w / 4, -h * 0.285, 0.015);
  diagR.rotation.z = diagAngle;
  flapPivot.add(diagL, diagR);
  disposables.push(diagGeo);

  // Wax seal medallion positioned right at the flap tip
  const sealGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.08, 32);
  const sealMesh = new THREE.Mesh(sealGeo, sealMat);
  sealMesh.rotation.x = Math.PI / 2;
  sealMesh.position.set(0, -h * 0.57 + 0.06, 0.06);
  flapPivot.add(sealMesh);
  disposables.push(sealGeo);

  // Subtle rim glow light
  const accentLight = new THREE.PointLight('#f5d78c', 1.4, 7, 1.8);
  accentLight.position.set(0, 1.4, 2.2);
  group.add(accentLight);

  return {
    group,
    setOpenProgress(progress: number, time: number) {
      const p = THREE.MathUtils.clamp(progress, 0, 1);

      // Phase 1: Seal pops loose & fades slightly (0..0.28)
      const sealP = THREE.MathUtils.clamp(p / 0.3, 0, 1);
      sealMesh.position.z = 0.06 + sealP * 0.75;
      sealMesh.position.y = -h * 0.57 + 0.06 - sealP * 0.35;
      sealMesh.scale.setScalar(Math.max(0.01, 1 - sealP * 0.85));
      sealMesh.visible = sealP < 0.96;

      // Phase 2: Flap swings upward (0.15..0.58)
      const flapP = THREE.MathUtils.clamp((p - 0.14) / 0.44, 0, 1);
      const flapEase = 1 - Math.pow(1 - flapP, 3);
      flapPivot.rotation.x = -flapEase * 2.85;

      // Phase 3: Letter glides smoothly out of pocket (0.45..1.0)
      const slideP = THREE.MathUtils.clamp((p - 0.42) / 0.58, 0, 1);
      const slideEase = 1 - Math.pow(1 - slideP, 3);
      letterMesh.position.y = slideEase * 1.95;
      letterMesh.position.z = 0.0 + slideEase * 0.48;
      letterMesh.rotation.x = -slideEase * 0.12;

      // Gentle float & breathing tilt
      group.position.y = Math.sin(time * 1.1) * 0.08 - slideEase * 0.35;
      group.rotation.y = Math.sin(time * 0.45) * 0.16;
      group.rotation.x = Math.sin(time * 0.6) * 0.035;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
