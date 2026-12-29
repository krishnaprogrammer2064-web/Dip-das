import * as THREE from 'three';
import type { WishBalloon } from '../../config/birthdayConfig';

export interface InteractiveBalloonItem {
  id: string;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  bodyMat: THREE.MeshPhysicalMaterial;
  basePos: THREE.Vector3;
  color: THREE.Color;
  popped: boolean;
  popAnim: number;
  phase: number;
}

export interface WishBalloonsHandle {
  group: THREE.Group;
  items: InteractiveBalloonItem[];
  popBalloon: (id: string) => THREE.Vector3 | null;
  restoreAll: () => void;
  update: (time: number, dt: number, hoveredId: string | null) => void;
  dispose: () => void;
}

/**
 * Shared sculptural pear-shaped balloon profile via LatheGeometry.
 */
function buildBalloonGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 22;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 = bottom tip, 1 = top crown
    const y = (t - 0.48) * 1.48;
    // Slightly fuller upper bulb, gentle tapering lower neck
    const profile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const radius = Math.max(0.015, profile * 0.54 * (0.86 + 0.24 * t));
    pts.push(new THREE.Vector2(radius, y));
  }
  return new THREE.LatheGeometry(pts, 36);
}

export function createWishBalloons(wishes: WishBalloon[]): WishBalloonsHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const bodyGeo = buildBalloonGeometry();
  const knotGeo = new THREE.ConeGeometry(0.085, 0.14, 14);
  const hitGeo = new THREE.SphereGeometry(0.76, 12, 12);
  const stringCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.78, 0),
    new THREE.Vector3(0.06, -1.25, 0.04),
    new THREE.Vector3(-0.08, -1.8, -0.05),
    new THREE.Vector3(0.04, -2.4, 0.02),
  ]);
  const stringGeo = new THREE.TubeGeometry(stringCurve, 22, 0.012, 6, false);
  const stringMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d6a84b'),
    roughness: 0.28,
    metalness: 0.88,
  });
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(bodyGeo, knotGeo, hitGeo, stringGeo, stringMat, hitMat);

  // Elegant staggered floating arch layout
  const layout: Array<[number, number, number]> = [
    [-2.55, 0.5, -0.3],
    [-0.86, 1.15, 0.35],
    [0.86, 0.92, -0.15],
    [2.55, 0.45, 0.25],
  ];

  const items: InteractiveBalloonItem[] = wishes.map((w, idx) => {
    const itemGroup = new THREE.Group();
    const [bx, by, bz] = layout[idx] ?? [(idx - 1.5) * 1.6, 0.6, 0];
    const basePos = new THREE.Vector3(bx, by, bz);
    itemGroup.position.copy(basePos);

    const color = new THREE.Color(w.color);
    const isMetallicGold = idx === 1;
    const isAmber = idx === 2;
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: isMetallicGold ? 0.18 : 0.22,
      metalness: isMetallicGold ? 0.88 : isAmber ? 0.52 : 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      emissive: color.clone().multiplyScalar(0.14),
      emissiveIntensity: 0.4,
      envMapIntensity: 1.45,
    });
    disposables.push(bodyMat);

    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    itemGroup.add(body);

    const knot = new THREE.Mesh(knotGeo, bodyMat);
    knot.position.y = -0.74;
    itemGroup.add(knot);

    const stringMesh = new THREE.Mesh(stringGeo, stringMat);
    itemGroup.add(stringMesh);

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.userData.balloonId = w.id;
    hitMesh.layers.enable(1);
    itemGroup.add(hitMesh);

    // Subtle tiny gold collar tie ring
    const tieGeo = new THREE.TorusGeometry(0.055, 0.014, 8, 18);
    const tie = new THREE.Mesh(tieGeo, stringMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.y = -0.72;
    itemGroup.add(tie);
    disposables.push(tieGeo);

    group.add(itemGroup);
    return {
      id: w.id,
      group: itemGroup,
      hitMesh,
      bodyMat,
      basePos,
      color,
      popped: false,
      popAnim: 0,
      phase: idx * 1.55,
    };
  });

  return {
    group,
    items,
    popBalloon(id: string): THREE.Vector3 | null {
      const target = items.find((i) => i.id === id);
      if (!target || target.popped) return null;
      target.popped = true;
      target.popAnim = 0.01;
      const worldPos = new THREE.Vector3();
      target.group.getWorldPosition(worldPos);
      return worldPos;
    },
    restoreAll() {
      items.forEach((it) => {
        it.popped = false;
        it.popAnim = 0;
        it.group.visible = true;
        it.group.scale.setScalar(0.1);
      });
    },
    update(time: number, dt: number, hoveredId: string | null) {
      items.forEach((it) => {
        if (it.popped) {
          if (it.popAnim < 1) {
            it.popAnim = Math.min(1, it.popAnim + dt * 5.2);
            // Quick elastic expand-snap before vanishing
            const s = it.popAnim < 0.35 ? 1 + it.popAnim * 1.4 : Math.max(0.001, 1.49 * (1 - (it.popAnim - 0.35) / 0.65));
            it.group.scale.setScalar(s);
            if (it.popAnim >= 1) it.group.visible = false;
          }
          return;
        }
        it.group.visible = true;
        const bob = Math.sin(time * 1.45 + it.phase) * 0.22;
        const swayX = Math.sin(time * 0.9 + it.phase * 1.3) * 0.1;
        it.group.position.set(it.basePos.x + swayX, it.basePos.y + bob, it.basePos.z);
        it.group.rotation.z = Math.sin(time * 1.1 + it.phase) * 0.075;
        it.group.rotation.y = Math.sin(time * 0.55 + it.phase) * 0.24;

        const targetScale = hoveredId === it.id ? 1.13 : 1.0;
        it.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(1, dt * 8));
        it.bodyMat.emissiveIntensity = THREE.MathUtils.lerp(
          it.bodyMat.emissiveIntensity,
          hoveredId === it.id ? 1.1 : 0.45,
          Math.min(1, dt * 8),
        );
      });
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
