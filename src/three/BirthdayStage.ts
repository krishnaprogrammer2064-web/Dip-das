import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { BirthdayConfig, PhotoMemory, SceneId } from '../config/birthdayConfig';
import {
  createGlowTexture,
  createGoldTitleTexture,
  createMemoryPlaceholderTexture,
  createPetalTexture,
  createWalnutWoodTexture,
  loadImageTexture,
} from './proceduralTextures';
import { createRoyalGiftBox, type GiftBoxHandle } from './models/giftBox';
import { createBirthdayCake, type BirthdayCakeHandle } from './models/birthdayCake';
import { createWishBalloons, type WishBalloonsHandle } from './models/balloons';
import { createRoyalEnvelope, type EnvelopeHandle } from './models/envelope';

export interface StageCallbacks {
  onSelectPhoto: (photoId: string) => void;
  onPopBalloon: (balloonId: string) => void;
  onFireworkBurst?: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

interface BurstParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
  gravity: number;
}

interface MemoryFrameRef {
  id: string;
  slot: number;
  group: THREE.Group;
  photoMesh: THREE.Mesh;
  backPhotoMesh?: THREE.Mesh;
  frameMat: THREE.MeshPhysicalMaterial;
  photoMat: THREE.MeshBasicMaterial;
  borderMeshes: THREE.Mesh[];
  hitMesh: THREE.Mesh;
  baseOrbitAngle: number;
  orbitRadius: number;
  orbitY: number;
  tilt: number;
  innerW: number;
  innerH: number;
  isHero: boolean;
  currentTexture: THREE.Texture | null;
  loadedSrc: string;
}

interface RisingBalloon {
  mesh: THREE.Group;
  speed: number;
  swayPhase: number;
  baseX: number;
  baseZ: number;
}

const MAX_BURST_PARTICLES = 1200;
const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BirthdayStage {
  private container: HTMLElement;
  private config: BirthdayConfig;
  private callbacks: StageCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private elapsed = 0;
  private reducedMotion = false;

  // Scene state
  private activeScene: SceneId = 'intro';
  private giftOpenTarget = 0;
  private giftOpenCurrent = 0;
  private envelopeOpenTarget = 0;
  private envelopeOpenCurrent = 0;
  private cameraTransitionActive = false;
  private desiredCamPos = new THREE.Vector3(0, 2.6, 8.2);
  private desiredCamLook = new THREE.Vector3(0, 1.0, 0);
  private pointerNDC = new THREE.Vector2(-10, -10);
  private raycaster = new THREE.Raycaster();
  private lastRaycastTime = 0;
  private hoveredBalloonId: string | null = null;
  private hoveredPhotoId: string | null = null;
  private galleryOffsetAngle = 0;
  private galleryTargetAngle = 0;
  private galleryRevealTime = 0;

  // Persistent cosmos
  private starPoints!: THREE.Points;
  private dustPoints!: THREE.Points;
  private petalInst!: THREE.InstancedMesh;
  private petalData: Array<{ x: number; y: number; z: number; rx: number; ry: number; rz: number; speed: number; drift: number; scale: number }> = [];

  // Scene groups
  private introGroup = new THREE.Group();
  private storyGroup = new THREE.Group();
  private revealGroup = new THREE.Group();
  private galleryGroup = new THREE.Group();
  private cakeGroup = new THREE.Group();
  private wishesGroup = new THREE.Group();
  private letterGroup = new THREE.Group();
  private universeGroup = new THREE.Group();
  private finaleGroup = new THREE.Group();

  // Models
  private giftBox!: GiftBoxHandle;
  private cakeModel!: BirthdayCakeHandle;
  private balloonsModel!: WishBalloonsHandle;
  private envelopeModel!: EnvelopeHandle;

  // Story orbital rings
  private storyRings: THREE.Mesh[] = [];

  // Reveal & Finale plaques & rising balloons
  private revealTitleMesh!: THREE.Mesh;
  private finaleTitleMesh!: THREE.Mesh;
  private risingBalloons: RisingBalloon[] = [];

  // Memory frames (personal photos in gallery + universe)
  private galleryFrames: MemoryFrameRef[] = [];
  private universeFrames: MemoryFrameRef[] = [];
  private universeOrbitalGroup = new THREE.Group();

  // Dynamic burst particles (fireworks, confetti, gold sparkles)
  private burstParticles: BurstParticle[] = [];
  private burstPositions = new Float32Array(MAX_BURST_PARTICLES * 3);
  private burstColors = new Float32Array(MAX_BURST_PARTICLES * 3);
  private burstGeo = new THREE.BufferGeometry();
  private burstPoints!: THREE.Points;
  private fireworkTimer = 0;
  private activeBurstCursor = 0;

  // Shared disposables
  private disposables: Array<{ dispose: () => void }> = [];
  private glowTexture!: THREE.CanvasTexture;
  private resizeObserver: ResizeObserver;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(container: HTMLElement, config: BirthdayConfig, callbacks: StageCallbacks) {
    this.container = container;
    this.config = config;
    this.callbacks = callbacks;
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D birthday celebration stage for Dip Das');
    container.appendChild(this.renderer.domElement);

    // Scene & horizon fog (Deep Espresso Brown)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#21130e');
    this.scene.fog = new THREE.FogExp2('#21130e', 0.024);

    // Camera
    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);
    this.camera.position.set(0, 2.7, 8.6);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 18;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.minPolarAngle = Math.PI * 0.16;
    this.controls.target.set(0, 1.0, 0);
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });

    // Procedural Studio Environment Map for crisp gold/glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmrem.dispose();

    // Shared warm champagne glow sprite texture
    this.glowTexture = createGlowTexture('#FFF1D6', '#D6A84B', 128);
    this.disposables.push(this.glowTexture);

    // Post-processing subtle warm bloom on GPUs only
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, width / 2), Math.max(1, height / 2)),
        0.28,
        0.52,
        0.84,
      );
      this.composer.addPass(this.bloomPass);
    }

    // Build lighting, cosmos, particle pools, and all 9 scene groups
    this.setupLighting();
    this.setupCosmos();
    this.setupBurstSystem();
    this.setupScenes();

    // Add groups to scene
    this.scene.add(
      this.introGroup,
      this.storyGroup,
      this.revealGroup,
      this.galleryGroup,
      this.cakeGroup,
      this.wishesGroup,
      this.letterGroup,
      this.universeGroup,
      this.finaleGroup,
    );

    // Initialize visibility & camera for initial scene
    this.setScene('intro', true);

    // Pre-compile shaders on GPUs to eliminate first-frame hitch
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Start loop
    this.clock.start();
    this.tick();
  }

  private setupLighting(): void {
    // Warm golden-hour sky / deep espresso ground ambient balance
    const hemi = new THREE.HemisphereLight('#f4d58a', '#2b1810', 0.78);
    this.scene.add(hemi);

    // Warm champagne directional key light
    const keyLight = new THREE.DirectionalLight('#fff1d6', 2.45);
    keyLight.position.set(5.5, 9.5, 6.5);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      const d = 7;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    // Warm amber rim backlight for crisp royal silhouette separation
    const rimAmber = new THREE.DirectionalLight('#c9852e', 1.5);
    rimAmber.position.set(-6, 4.5, -5.5);
    this.scene.add(rimAmber);

    // Soft bronze-gold fill light from right
    const fillLight = new THREE.DirectionalLight('#d6a84b', 0.72);
    fillLight.position.set(6, 2.8, -2.2);
    this.scene.add(fillLight);

    // Burnished dark espresso floor reflecting warm highlights
    const floorGeo = new THREE.CircleGeometry(28, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2a1811'),
      roughness: 0.36,
      metalness: 0.42,
      transparent: true,
      opacity: 0.62,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.disposables.push(floorGeo, floorMat);
  }

  private setupCosmos(): void {
    // 1. Deep multi-color twinkling starfield
    const starCount = 2400;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color('#fff1d6'),
      new THREE.Color('#f4d58a'),
      new THREE.Color('#d6a84b'),
      new THREE.Color('#b87525'),
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 16 + Math.random() * 68;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) * 0.72 + 4;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[i % palette.length];
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.25,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.starPoints = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starPoints);
    this.disposables.push(starGeo, starMat);

    // 2. Floating ambient champagne-gold dust particles
    const dustCount = 280;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 26;
      dustPos[i * 3 + 1] = Math.random() * 11 - 1;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 26;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: new THREE.Color('#f4d58a'),
      size: 0.16,
      map: this.glowTexture,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dustPoints);
    this.disposables.push(dustGeo, dustMat);

    // 3. Delicate drifting gold-leaf flecks via InstancedMesh
    const petalTex = createPetalTexture(64);
    const petalGeo = new THREE.PlaneGeometry(0.2, 0.24, 2, 2);
    const pAttr = petalGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const px = pAttr.getX(i);
      const py = pAttr.getY(i);
      pAttr.setZ(i, Math.sin(px * 8) * 0.025 + py * py * 0.3);
    }
    petalGeo.computeVertexNormals();
    const petalMat = new THREE.MeshBasicMaterial({
      map: petalTex,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const petalCount = 72;
    this.petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    this.petalInst.frustumCulled = false;
    for (let i = 0; i < petalCount; i++) {
      this.petalData.push({
        x: (Math.random() - 0.5) * 24,
        y: Math.random() * 14,
        z: (Math.random() - 0.5) * 22,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        speed: 0.32 + Math.random() * 0.5,
        drift: 0.38 + Math.random() * 0.85,
        scale: 0.65 + Math.random() * 0.7,
      });
    }
    this.scene.add(this.petalInst);
    this.disposables.push(petalTex, petalGeo, petalMat);

    // 4. Subtle distant warm amber atmospheric light haze
    const nebMatAmber = new THREE.SpriteMaterial({
      map: createGlowTexture('rgba(184,117,37,0.2)', 'rgba(89,56,32,0.09)', 256),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const neb1 = new THREE.Sprite(nebMatAmber);
    neb1.position.set(-14, 7, -28);
    neb1.scale.set(36, 24, 1);
    const neb2 = new THREE.Sprite(nebMatAmber);
    neb2.position.set(16, 4, -30);
    neb2.scale.set(32, 22, 1);
    this.scene.add(neb1, neb2);
    this.disposables.push(nebMatAmber.map!, nebMatAmber);
  }

  private setupBurstSystem(): void {
    for (let i = 0; i < MAX_BURST_PARTICLES; i++) {
      this.burstParticles.push({
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0,
        color: new THREE.Color('#d6a84b'),
        gravity: 2.5,
      });
      this.burstPositions[i * 3 + 1] = -100;
    }

    this.burstGeo.setAttribute('position', new THREE.BufferAttribute(this.burstPositions, 3));
    this.burstGeo.setAttribute('color', new THREE.BufferAttribute(this.burstColors, 3));
    const burstMat = new THREE.PointsMaterial({
      size: 0.24,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.burstPoints = new THREE.Points(this.burstGeo, burstMat);
    this.burstPoints.frustumCulled = false;
    this.scene.add(this.burstPoints);
    this.disposables.push(this.burstGeo, burstMat);
  }

  private setupScenes(): void {
    // 1. INTRO — Royal Gift Box
    this.giftBox = createRoyalGiftBox();
    this.introGroup.add(this.giftBox.group);

    // 2. STORY — Concentric royal gold & warm amber orbital rings
    const ringMatGold = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#d6a84b'),
      transparent: true,
      opacity: 0.3,
    });
    const ringMatAmber = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#b87525'),
      transparent: true,
      opacity: 0.22,
    });
    this.disposables.push(ringMatGold, ringMatAmber);
    [2.6, 3.6, 4.75, 6.0].forEach((radius, idx) => {
      const geo = new THREE.TorusGeometry(radius, 0.015, 12, 96);
      const mesh = new THREE.Mesh(geo, idx % 2 === 0 ? ringMatGold : ringMatAmber);
      mesh.rotation.x = Math.PI * 0.42 + idx * 0.14;
      mesh.rotation.y = idx * 0.28;
      mesh.position.y = 1.1;
      this.storyRings.push(mesh);
      this.storyGroup.add(mesh);
      this.disposables.push(geo);
    });

    // 3. REVEAL — Metallic champagne-gold 3D title plaque + architectural gold arch
    const revealTex = createGoldTitleTexture(
      this.config.revealHeadline,
      'A celebration crafted specially by Krishna',
      1024,
      560,
    );
    const revealGeo = new THREE.PlaneGeometry(7.2, 3.94);
    const revealMat = new THREE.MeshBasicMaterial({
      map: revealTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.revealTitleMesh = new THREE.Mesh(revealGeo, revealMat);
    this.revealTitleMesh.position.set(0, 3.5, -1.8);
    this.revealGroup.add(this.revealTitleMesh);
    this.disposables.push(revealTex, revealGeo, revealMat);

    // Ornate brushed royal gold & warm amber halo arches
    const haloGoldGeo = new THREE.TorusGeometry(4.1, 0.032, 16, 100);
    const haloGoldMat = new THREE.MeshStandardMaterial({
      color: '#d6a84b',
      emissive: '#b87525',
      emissiveIntensity: 0.48,
      metalness: 0.94,
      roughness: 0.2,
    });
    const haloGold = new THREE.Mesh(haloGoldGeo, haloGoldMat);
    haloGold.position.set(0, 2.35, -2.5);
    this.revealGroup.add(haloGold);

    const haloAmberGeo = new THREE.TorusGeometry(4.55, 0.02, 12, 100);
    const haloAmberMat = new THREE.MeshStandardMaterial({
      color: '#f4d58a',
      emissive: '#8f591c',
      emissiveIntensity: 0.36,
      metalness: 0.85,
      roughness: 0.26,
    });
    const haloAmber = new THREE.Mesh(haloAmberGeo, haloAmberMat);
    haloAmber.position.set(0, 2.35, -2.65);
    this.revealGroup.add(haloAmber);
    this.disposables.push(haloGoldGeo, haloGoldMat, haloAmberGeo, haloAmberMat);

    // Shared Hero 3D Cake (re-parented smoothly depending on active scene)
    this.cakeModel = createBirthdayCake();
    this.cakeGroup.add(this.cakeModel.group);

    // Rising celebratory balloons shared by reveal & finale & gift burst
    this.setupRisingBalloons();

    // 4. GALLERY — Curved amphitheater of 10 ornate gold-framed photos
    this.setupMemoryFrames(this.galleryGroup, this.galleryFrames, 'gallery');

    // 6. WISHES — 4 interactive satin balloons
    this.balloonsModel = createWishBalloons(this.config.wishes);
    this.wishesGroup.add(this.balloonsModel.group);

    // 7. LETTER — Royal 3D Envelope
    this.envelopeModel = createRoyalEnvelope();
    this.envelopeModel.group.position.set(0, 1.05, 0);
    this.letterGroup.add(this.envelopeModel.group);

    // 8. UNIVERSE — Floating memory universe with glowing golden orbital pathways
    this.universeGroup.add(this.universeOrbitalGroup);
    this.setupUniversePathways();
    this.setupMemoryFrames(this.universeOrbitalGroup, this.universeFrames, 'universe');

    // 9. FINALE — Massive golden 3D typography centerpiece above cake + fireworks
    const finaleTex = createGoldTitleTexture(
      this.config.finaleHeadline,
      'Stay Happy · Stay Blessed · Keep Shining',
      1024,
      512,
    );
    const finaleGeo = new THREE.PlaneGeometry(8.2, 4.1);
    const finaleMat = new THREE.MeshBasicMaterial({
      map: finaleTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.finaleTitleMesh = new THREE.Mesh(finaleGeo, finaleMat);
    this.finaleTitleMesh.position.set(0, 4.9, -2.8);
    this.finaleGroup.add(this.finaleTitleMesh);
    this.disposables.push(finaleTex, finaleGeo, finaleMat);
  }

  private setupRisingBalloons(): void {
    const colors = ['#382317', '#d6a84b', '#593820', '#b87525', '#f4d58a'];
    const bodyGeo = new THREE.SphereGeometry(0.42, 20, 18);
    bodyGeo.scale(0.88, 1.12, 0.88);
    const knotGeo = new THREE.ConeGeometry(0.06, 0.1, 10);
    const stringGeo = new THREE.CylinderGeometry(0.008, 0.008, 1.4, 6);
    const stringMat = new THREE.MeshBasicMaterial({ color: '#d6a84b', transparent: true, opacity: 0.7 });
    this.disposables.push(bodyGeo, knotGeo, stringGeo, stringMat);

    for (let i = 0; i < 16; i++) {
      const grp = new THREE.Group();
      const hex = colors[i % colors.length];
      const isGold = hex === '#d6a84b' || hex === '#f4d58a';
      const mat = new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: isGold ? 0.18 : 0.24,
        metalness: isGold ? 0.86 : 0.26,
        clearcoat: 0.92,
      });
      this.disposables.push(mat);

      const body = new THREE.Mesh(bodyGeo, mat);
      const knot = new THREE.Mesh(knotGeo, mat);
      knot.position.y = -0.46;
      const line = new THREE.Mesh(stringGeo, stringMat);
      line.position.y = -1.16;
      grp.add(body, knot, line);

      const baseX = (Math.random() - 0.5) * 14;
      const baseZ = -2 - Math.random() * 8;
      grp.position.set(baseX, -3 + Math.random() * 14, baseZ);
      this.revealGroup.add(grp);
      this.risingBalloons.push({
        mesh: grp,
        speed: 0.65 + Math.random() * 0.75,
        swayPhase: Math.random() * Math.PI * 2,
        baseX,
        baseZ,
      });
    }
  }

  private setupUniversePathways(): void {
    const pathColors = ['#d6a84b', '#b87525', '#f4d58a'];
    [4.4, 6.4, 8.6].forEach((rad, i) => {
      const pts: THREE.Vector3[] = [];
      const steps = 48;
      for (let s = 0; s <= steps; s++) {
        const a = (s / steps) * Math.PI * 2;
        const y = Math.sin(a * 2 + i * 1.1) * 0.9 + (i - 1) * 0.75 + 1.0;
        pts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      const tubeGeo = new THREE.TubeGeometry(curve, 128, 0.022, 8, true);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: pathColors[i % pathColors.length],
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.universeOrbitalGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
      this.disposables.push(tubeGeo, tubeMat);
    });
  }

  private setupMemoryFrames(
    parent: THREE.Group,
    targetList: MemoryFrameRef[],
    mode: 'gallery' | 'universe',
  ): void {
    const count = this.config.photos.length;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const { map: walnutMap, bumpMap: walnutBump } = createWalnutWoodTexture(256);
    const walnutMat = new THREE.MeshStandardMaterial({
      map: walnutMap,
      bumpMap: walnutBump,
      bumpScale: 0.014,
      roughness: 0.44,
      metalness: 0.08,
    });
    const sharedGoldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#d6a84b'),
      roughness: 0.22,
      metalness: 0.94,
      clearcoat: 0.46,
      envMapIntensity: 1.5,
    });
    const backMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2c1a11'),
      roughness: 0.68,
      metalness: 0.12,
    });
    this.disposables.push(walnutMap, walnutBump, walnutMat, sharedGoldMat, backMat);

    const cornerGeo = new THREE.BoxGeometry(0.16, 0.16, 0.135);
    const champagneMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f4d58a'),
      roughness: 0.16,
      metalness: 0.96,
      clearcoat: 0.6,
      envMapIntensity: 1.7,
    });
    this.disposables.push(cornerGeo, champagneMat);

    this.config.photos.forEach((photo, idx) => {
      const fGroup = new THREE.Group();
      const isPortrait = photo.aspectHint === 'portrait';
      const innerW = isPortrait ? 1.56 : 2.08;
      const innerH = isPortrait ? 2.08 : 1.56;
      const isHero = Boolean(photo.isHero);

      const placeholderTex = createMemoryPlaceholderTexture(photo, maxAniso);
      this.disposables.push(placeholderTex);

      const photoMat = new THREE.MeshBasicMaterial({
        map: placeholderTex,
        side: THREE.DoubleSide,
      });
      const photoGeo = new THREE.PlaneGeometry(innerW, innerH);
      const photoMesh = new THREE.Mesh(photoGeo, photoMat);
      photoMesh.position.z = 0.036;
      fGroup.add(photoMesh);

      // Backing dark walnut wood plate
      const backGeo = new THREE.BoxGeometry(innerW + 0.2, innerH + 0.2, 0.05);
      const back = new THREE.Mesh(backGeo, backMat);
      back.position.z = 0;
      fGroup.add(back);

      // Double-sided photograph for floating Universe frames so they never show a blank back
      let backPhotoMesh: THREE.Mesh | undefined;
      if (mode === 'universe') {
        backPhotoMesh = new THREE.Mesh(photoGeo, photoMat);
        backPhotoMesh.position.z = -0.032;
        backPhotoMesh.rotation.y = Math.PI;
        fGroup.add(backPhotoMesh);
      }

      // Outer dark walnut wooden frame bars + inner metallic gold fillet trim
      const woodT = 0.11;
      const woodD = 0.11;
      const woodHGeo = new THREE.BoxGeometry(innerW + woodT * 2 + 0.06, woodT, woodD);
      const woodVGeo = new THREE.BoxGeometry(woodT, innerH + 0.06, woodD);
      const wTop = new THREE.Mesh(woodHGeo, walnutMat);
      wTop.position.set(0, innerH / 2 + 0.03 + woodT / 2, 0.025);
      const wBot = new THREE.Mesh(woodHGeo, walnutMat);
      wBot.position.set(0, -innerH / 2 - 0.03 - woodT / 2, 0.025);
      const wLeft = new THREE.Mesh(woodVGeo, walnutMat);
      wLeft.position.set(-innerW / 2 - 0.03 - woodT / 2, 0, 0.025);
      const wRight = new THREE.Mesh(woodVGeo, walnutMat);
      wRight.position.set(innerW / 2 + 0.03 + woodT / 2, 0, 0.025);
      fGroup.add(wTop, wBot, wLeft, wRight);

      const frameMat = isHero ? champagneMat : sharedGoldMat;
      const frameT = isHero ? 0.046 : 0.036;
      const frameD = 0.128;
      const hBarGeo = new THREE.BoxGeometry(innerW + frameT * 2, frameT, frameD);
      const vBarGeo = new THREE.BoxGeometry(frameT, innerH, frameD);
      const topB = new THREE.Mesh(hBarGeo, frameMat);
      topB.position.set(0, innerH / 2 + frameT / 2, 0.028);
      const botB = new THREE.Mesh(hBarGeo, frameMat);
      botB.position.set(0, -innerH / 2 - frameT / 2, 0.028);
      const leftB = new THREE.Mesh(vBarGeo, frameMat);
      leftB.position.set(-innerW / 2 - frameT / 2, 0, 0.028);
      const rightB = new THREE.Mesh(vBarGeo, frameMat);
      rightB.position.set(innerW / 2 + frameT / 2, 0, 0.028);
      fGroup.add(topB, botB, leftB, rightB);

      // Sculpted metallic gold corner brackets
      const cOffX = innerW / 2 + woodT + 0.01;
      const cOffY = innerH / 2 + woodT + 0.01;
      [
        [-cOffX, cOffY],
        [cOffX, cOffY],
        [-cOffX, -cOffY],
        [cOffX, -cOffY],
      ].forEach(([cx, cy]) => {
        const corner = new THREE.Mesh(cornerGeo, frameMat);
        corner.position.set(cx, cy, 0.026);
        fGroup.add(corner);
      });

      // Hero portrait receives an extra outer champagne-gold fillet line
      if (isHero) {
        const outerW = innerW + woodT * 2 + 0.1;
        const outerH = innerH + woodT * 2 + 0.1;
        const hHaloGeo = new THREE.BoxGeometry(outerW, 0.024, 0.14);
        const vHaloGeo = new THREE.BoxGeometry(0.024, outerH, 0.14);
        const hTop = new THREE.Mesh(hHaloGeo, champagneMat);
        hTop.position.set(0, outerH / 2, 0.028);
        const hBot = new THREE.Mesh(hHaloGeo, champagneMat);
        hBot.position.set(0, -outerH / 2, 0.028);
        const hLeft = new THREE.Mesh(vHaloGeo, champagneMat);
        hLeft.position.set(-outerW / 2, 0, 0.028);
        const hRight = new THREE.Mesh(vHaloGeo, champagneMat);
        hRight.position.set(outerW / 2, 0, 0.028);
        fGroup.add(hTop, hBot, hLeft, hRight);
        this.disposables.push(hHaloGeo, vHaloGeo);
      }

      this.disposables.push(woodHGeo, woodVGeo);

      // Subtle warm gallery glass reflection sheen
      const glassGeo = new THREE.PlaneGeometry(innerW, innerH);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: '#fff1d6',
        transparent: true,
        opacity: 0.06,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false,
      });
      const glass = new THREE.Mesh(glassGeo, glassMat);
      glass.position.z = 0.055;
      fGroup.add(glass);

      // Invisible hit proxy for smooth mobile/mouse raycasting
      const hitGeo = new THREE.BoxGeometry(innerW + 0.25, innerH + 0.25, 0.24);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData.photoId = photo.id;
      hitMesh.layers.enable(1);
      fGroup.add(hitMesh);

      this.disposables.push(photoGeo, photoMat, backGeo, hBarGeo, vBarGeo, glassGeo, glassMat, hitGeo, hitMat);

      let orbitAngle: number;
      let orbitRadius: number;
      let orbitY: number;
      let tilt: number;

      if (mode === 'gallery') {
        orbitAngle = (idx / count) * Math.PI * 2;
        orbitRadius = 5.15;
        orbitY = 1.48 + Math.sin(idx * 1.4) * 0.14;
        tilt = 0;
        fGroup.position.set(Math.sin(orbitAngle) * orbitRadius, orbitY, -Math.cos(orbitAngle) * orbitRadius);
        fGroup.lookAt(0, orbitY, 0);
      } else {
        orbitAngle = (idx / count) * Math.PI * 2;
        orbitRadius = 5.3 + (idx % 3) * 1.65;
        orbitY = 1.15 + Math.sin(idx * 1.85) * 1.55;
        tilt = (idx % 2 === 0 ? 1 : -1) * 0.07;
        fGroup.position.set(Math.cos(orbitAngle) * orbitRadius, orbitY, Math.sin(orbitAngle) * orbitRadius);
        fGroup.lookAt(0, 1.0, 0);
        fGroup.rotation.z += tilt;
      }

      parent.add(fGroup);

      const ref: MemoryFrameRef = {
        id: photo.id,
        slot: photo.slot,
        group: fGroup,
        photoMesh,
        backPhotoMesh,
        frameMat,
        photoMat,
        borderMeshes: [topB, botB, leftB, rightB],
        hitMesh,
        baseOrbitAngle: orbitAngle,
        orbitRadius,
        orbitY,
        tilt,
        innerW,
        innerH,
        isHero,
        currentTexture: placeholderTex,
        loadedSrc: '',
      };
      targetList.push(ref);

      // Attempt loading real configured photo asynchronously
      this.applyTextureToFrame(ref, photo);
    });
  }

  private applyTextureToFrame(ref: MemoryFrameRef, photo: PhotoMemory): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    if (!photo.src) {
      const placeholder = createMemoryPlaceholderTexture(photo, maxAniso);
      this.replaceFrameTexture(ref, placeholder);
      ref.loadedSrc = '';
      return;
    }
    if (ref.loadedSrc === photo.src) return;
    ref.loadedSrc = photo.src;

    loadImageTexture(photo.src, maxAniso)
      .then(({ texture, aspect }) => {
        if (this.disposed) {
          texture.dispose();
          return;
        }
        // Preserve natural photo aspect ratio inside frame (contain fit, zero cropping or distortion)
        this.replaceFrameTexture(ref, texture);
        const frameAspect = ref.innerW / ref.innerH;
        let sx = 1;
        let sy = 1;
        if (aspect > frameAspect) {
          sy = frameAspect / aspect;
        } else if (aspect < frameAspect) {
          sx = aspect / frameAspect;
        }
        ref.photoMesh.scale.set(sx, sy, 1);
        if (ref.backPhotoMesh) {
          ref.backPhotoMesh.scale.set(sx, sy, 1);
        }
      })
      .catch(() => {
        if (this.disposed) return;
        const placeholder = createMemoryPlaceholderTexture(photo, maxAniso);
        this.replaceFrameTexture(ref, placeholder);
      });
  }

  private replaceFrameTexture(ref: MemoryFrameRef, tex: THREE.Texture): void {
    if (ref.currentTexture) ref.currentTexture.dispose();
    ref.currentTexture = tex;
    ref.photoMat.map = tex;
    ref.photoMat.needsUpdate = true;
  }

  public updatePhotos(photos: PhotoMemory[]): void {
    this.config = { ...this.config, photos };
    photos.forEach((p) => {
      const gRef = this.galleryFrames.find((f) => f.id === p.id);
      if (gRef) {
        this.applyTextureToFrame(gRef, p);
      }
      const uRef = this.universeFrames.find((f) => f.id === p.id);
      if (uRef) {
        this.applyTextureToFrame(uRef, p);
      }
    });
  }

  public setScene(sceneId: SceneId, instant = false): void {
    this.activeScene = sceneId;

    this.introGroup.visible = sceneId === 'intro';
    this.storyGroup.visible = sceneId === 'story';
    this.revealGroup.visible = sceneId === 'reveal' || sceneId === 'finale';
    this.galleryGroup.visible = sceneId === 'gallery';
    this.cakeGroup.visible = sceneId === 'cake' || sceneId === 'reveal' || sceneId === 'finale';
    this.wishesGroup.visible = sceneId === 'wishes';
    this.letterGroup.visible = sceneId === 'letter';
    this.universeGroup.visible = sceneId === 'universe';
    this.finaleGroup.visible = sceneId === 'finale';

    // Adjust shared cake scale/position per scene
    if (sceneId === 'reveal') {
      this.cakeModel.group.position.set(0, -0.3, 0.25);
      this.cakeModel.group.scale.setScalar(0.84);
      this.revealTitleMesh.visible = true;
    } else if (sceneId === 'cake') {
      this.cakeModel.group.position.set(0, 0, 0);
      this.cakeModel.group.scale.setScalar(1.08);
    } else if (sceneId === 'finale') {
      this.cakeModel.group.position.set(0, 0.05, 0);
      this.cakeModel.group.scale.setScalar(0.95);
      this.revealTitleMesh.visible = false;
    }

    // Scene-tailored camera framing
    const isNarrow = this.container.clientWidth < 768;
    const zBoost = isNarrow ? 2.4 : 0;

    switch (sceneId) {
      case 'intro':
        this.desiredCamPos.set(0, 2.75, 7.6 + zBoost);
        this.desiredCamLook.set(0, 1.05, 0);
        this.controls.enableRotate = true;
        this.controls.enableZoom = false;
        break;
      case 'story':
        this.desiredCamPos.set(0, 2.4, 8.8 + zBoost);
        this.desiredCamLook.set(0, 1.15, 0);
        this.controls.enableRotate = false;
        this.controls.enableZoom = false;
        break;
      case 'reveal':
        this.desiredCamPos.set(0, 3.1, 9.8 + zBoost * 1.15);
        this.desiredCamLook.set(0, 2.1, -0.4);
        this.controls.enableRotate = true;
        this.controls.enableZoom = true;
        break;
      case 'gallery':
        this.galleryRevealTime = this.reducedMotion ? 5 : 0;
        this.desiredCamPos.set(0, 1.56, isNarrow ? 2.15 : 0.85);
        this.desiredCamLook.set(0, 1.48, -5.15);
        this.controls.enableRotate = false;
        this.controls.enableZoom = false;
        break;
      case 'cake':
        this.desiredCamPos.set(0, 3.45, 6.9 + zBoost);
        this.desiredCamLook.set(0, 1.65, 0);
        this.controls.enableRotate = true;
        this.controls.enableZoom = true;
        break;
      case 'wishes':
        this.desiredCamPos.set(0, 1.65, 7.8 + zBoost * 1.25);
        this.desiredCamLook.set(0, 0.85, 0);
        this.controls.enableRotate = true;
        this.controls.enableZoom = false;
        break;
      case 'letter':
        this.desiredCamPos.set(0, 1.55, 6.2 + zBoost * 0.95);
        this.desiredCamLook.set(0, 1.15, 0);
        this.controls.enableRotate = true;
        this.controls.enableZoom = false;
        break;
      case 'universe':
        this.desiredCamPos.set(0, 4.4, 12.2 + zBoost * 1.2);
        this.desiredCamLook.set(0, 1.0, 0);
        this.controls.enableRotate = true;
        this.controls.enableZoom = true;
        break;
      case 'finale':
        this.desiredCamPos.set(0, 4.3, 12.6 + zBoost * 1.2);
        this.desiredCamLook.set(0, 2.6, -0.5);
        this.controls.enableRotate = true;
        this.controls.enableZoom = true;
        this.launchFirework(0, 5.8, -4.5);
        break;
    }

    if (instant) {
      this.camera.position.copy(this.desiredCamPos);
      this.controls.target.copy(this.desiredCamLook);
      this.controls.update();
      this.cameraTransitionActive = false;
    } else {
      this.cameraTransitionActive = true;
    }

    if (this.bloomPass) {
      this.bloomPass.strength = sceneId === 'finale' ? 0.44 : sceneId === 'reveal' ? 0.36 : 0.26;
    }
  }

  public rotateGalleryStep(deltaStep: number): void {
    const stepRad = (Math.PI * 2) / this.config.photos.length;
    this.galleryTargetAngle += deltaStep * stepRad;
  }

  public focusGallerySlot(slotIndex: number): void {
    const stepRad = (Math.PI * 2) / this.config.photos.length;
    this.galleryTargetAngle = -slotIndex * stepRad;
  }

  public setGiftOpened(opened: boolean): void {
    this.giftOpenTarget = opened ? 1 : 0;
    if (opened) {
      this.spawnBurst(0, 1.8, 0, 220, ['#f4d58a', '#fff1d6', '#d6a84b', '#b87525'], 5.8, 1.8);
      this.cameraTransitionActive = true;
      this.desiredCamPos.set(0, 3.6, 5.8);
      this.desiredCamLook.set(0, 1.9, 0);
    }
  }

  public triggerCelebrationBurst(): void {
    this.spawnBurst(0, 3.2, 0.5, 280, ['#d6a84b', '#f4d58a', '#b87525', '#fff1d6'], 7.4, 2.8);
    this.launchFirework(-3.2, 5.5, -3.5);
    this.launchFirework(3.2, 5.9, -3.5);
  }

  public setWishGranted(granted: boolean): void {
    this.cakeModel.setWishState(granted);
    if (granted) {
      this.spawnBurst(0, 3.5, 0, 190, ['#fff1d6', '#f4d58a', '#d6a84b', '#b87525'], 5.2, 0.9);
    }
  }

  public popWishBalloon(id: string): boolean {
    const pos = this.balloonsModel.popBalloon(id);
    if (!pos) return false;
    const wishMeta = this.config.wishes.find((w) => w.id === id);
    const col = wishMeta ? wishMeta.color : '#d6a84b';
    this.spawnBurst(pos.x, pos.y, pos.z, 110, [col, '#d6a84b', '#fff1d6', '#b87525'], 4.8, 2.6);
    return true;
  }

  public restoreWishBalloons(): void {
    this.balloonsModel.restoreAll();
  }

  public setEnvelopeOpened(opened: boolean): void {
    this.envelopeOpenTarget = opened ? 1 : 0;
    if (opened) {
      this.spawnBurst(0, 1.4, 0.6, 95, ['#f4d58a', '#fff1d6', '#d6a84b'], 3.2, 1.0);
    }
  }

  public resetAll(): void {
    this.giftOpenTarget = 0;
    this.giftOpenCurrent = 0;
    this.envelopeOpenTarget = 0;
    this.envelopeOpenCurrent = 0;
    this.cakeModel.setWishState(false);
    this.balloonsModel.restoreAll();
    this.galleryTargetAngle = 0;
    this.galleryOffsetAngle = 0;
    this.setScene('intro', false);
  }

  private spawnBurst(
    cx: number,
    cy: number,
    cz: number,
    count: number,
    hexColors: string[],
    speed: number,
    gravity: number,
  ): void {
    const cols = hexColors.map((h) => new THREE.Color(h));
    for (let i = 0; i < count; i++) {
      const p = this.burstParticles[this.activeBurstCursor];
      this.activeBurstCursor = (this.activeBurstCursor + 1) % MAX_BURST_PARTICLES;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = speed * (0.4 + Math.random() * 0.72);

      p.x = cx;
      p.y = cy;
      p.z = cz;
      p.vx = Math.sin(phi) * Math.cos(theta) * spd;
      p.vy = Math.cos(phi) * spd + 1.25;
      p.vz = Math.sin(phi) * Math.sin(theta) * spd;
      p.life = 0;
      p.maxLife = 1.4 + Math.random() * 1.4;
      p.gravity = gravity;
      p.color.copy(cols[i % cols.length]);
    }
  }

  private launchFirework(x: number, y: number, z: number): void {
    const sets = [
      ['#f4d58a', '#fff1d6', '#d6a84b'],
      ['#d6a84b', '#b87525', '#fff1d6'],
      ['#f4d58a', '#c9852e', '#e5b95b'],
    ];
    const chosen = sets[Math.floor(Math.random() * sets.length)];
    this.spawnBurst(x, y, z, 150, chosen, 6.2, 2.4);
    this.callbacks.onFireworkBurst?.();
  }

  private bindEvents(): void {
    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('webglcontextlost', this.onContextLost);
    el.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.callbacks.onContextLost?.();
  };

  private onContextRestored = () => {
    this.callbacks.onContextRestored?.();
    this.tick();
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const now = performance.now();
    if (now - this.lastRaycastTime < 45) return;
    this.lastRaycastTime = now;

    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    let cursor = 'default';
    this.hoveredBalloonId = null;
    this.hoveredPhotoId = null;

    if (this.activeScene === 'wishes') {
      const targets = this.balloonsModel.items.filter((i) => !i.popped).map((i) => i.hitMesh);
      const hits = this.raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        this.hoveredBalloonId = hits[0].object.userData.balloonId;
        cursor = 'pointer';
      }
    } else if (this.activeScene === 'gallery' || this.activeScene === 'universe') {
      const list = this.activeScene === 'gallery' ? this.galleryFrames : this.universeFrames;
      const hits = this.raycaster.intersectObjects(
        list.map((f) => f.hitMesh),
        false,
      );
      if (hits.length > 0) {
        this.hoveredPhotoId = hits[0].object.userData.photoId;
        cursor = 'pointer';
      }
    }
    this.renderer.domElement.style.cursor = cursor;
  };

  private onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 8) return; // user dragged camera instead of clicking

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    if (this.activeScene === 'wishes') {
      const targets = this.balloonsModel.items.filter((i) => !i.popped).map((i) => i.hitMesh);
      const hits = this.raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const bId = hits[0].object.userData.balloonId as string;
        this.callbacks.onPopBalloon(bId);
      }
    } else if (this.activeScene === 'gallery' || this.activeScene === 'universe') {
      const list = this.activeScene === 'gallery' ? this.galleryFrames : this.universeFrames;
      const hits = this.raycaster.intersectObjects(
        list.map((f) => f.hitMesh),
        false,
      );
      if (hits.length > 0) {
        const pId = hits[0].object.userData.photoId as string;
        this.callbacks.onSelectPhoto(pId);
      }
    }
  };

  private handleResize(): void {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, width / 2), Math.max(1, height / 2));
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.08);
    const motionScale = this.reducedMotion ? 0.25 : 1.0;
    this.elapsed += dt * motionScale;
    const t = this.elapsed;

    // Smooth camera choreography transition
    if (this.cameraTransitionActive) {
      const k = 1 - Math.exp(-3.4 * dt);
      this.camera.position.lerp(this.desiredCamPos, k);
      this.controls.target.lerp(this.desiredCamLook, k);
      if (
        this.camera.position.distanceTo(this.desiredCamPos) < 0.04 &&
        this.controls.target.distanceTo(this.desiredCamLook) < 0.04
      ) {
        this.cameraTransitionActive = false;
      }
    }
    this.controls.update();

    // Subtle galaxy motion
    this.starPoints.rotation.y = t * 0.015;
    this.dustPoints.rotation.y = -t * 0.035;
    this.dustPoints.position.y = Math.sin(t * 0.35) * 0.28;

    // Update drifting golden flecks
    for (let i = 0; i < this.petalData.length; i++) {
      const p = this.petalData[i];
      p.y -= p.speed * dt * motionScale;
      if (p.y < -1.5) p.y = 12.5;
      const ox = p.x + Math.sin(t * p.drift + i) * 0.65;
      const oz = p.z + Math.cos(t * p.drift * 0.8 + i) * 0.55;
      _dummy.position.set(ox, p.y, oz);
      _dummy.rotation.set(p.rx + t * 0.65, p.ry + t * 0.5, p.rz + Math.sin(t + i) * 0.4);
      _dummy.scale.setScalar(p.scale);
      _dummy.updateMatrix();
      this.petalInst.setMatrixAt(i, _dummy.matrix);
    }
    this.petalInst.instanceMatrix.needsUpdate = true;

    // Active scene animations
    if (this.introGroup.visible) {
      this.giftOpenCurrent = THREE.MathUtils.damp(this.giftOpenCurrent, this.giftOpenTarget, 2.8, dt);
      this.giftBox.setOpenProgress(this.giftOpenCurrent, t);
      this.giftBox.updateIdle(t, this.giftOpenTarget > 0.5);
    }

    if (this.storyGroup.visible) {
      this.storyRings.forEach((ring, i) => {
        ring.rotation.z = t * (0.08 + i * 0.025) * (i % 2 === 0 ? 1 : -1);
        ring.rotation.x = Math.PI * 0.42 + i * 0.14 + Math.sin(t * 0.4 + i) * 0.05;
      });
    }

    if (this.revealGroup.visible) {
      this.risingBalloons.forEach((rb) => {
        rb.mesh.position.y += rb.speed * dt * motionScale;
        if (rb.mesh.position.y > 12.5) rb.mesh.position.y = -3.2;
        rb.mesh.position.x = rb.baseX + Math.sin(t * 0.85 + rb.swayPhase) * 0.45;
        rb.mesh.position.z = rb.baseZ;
        rb.mesh.rotation.z = Math.sin(t * 1.1 + rb.swayPhase) * 0.08;
      });
      if (this.revealTitleMesh.visible) {
        this.revealTitleMesh.position.y = 3.55 + Math.sin(t * 1.1) * 0.12;
      }
    }

    if (this.galleryGroup.visible) {
      this.galleryRevealTime += dt;
      this.galleryOffsetAngle = THREE.MathUtils.damp(this.galleryOffsetAngle, this.galleryTargetAngle, 5.2, dt);
      this.galleryFrames.forEach((f, idx) => {
        const ang = f.baseOrbitAngle + this.galleryOffsetAngle;
        const bob = Math.sin(t * 1.15 + idx * 0.85) * 0.07;

        // Smooth staggered 3D flip-reveal entrance when entering the gallery chapter
        const rawP = Math.max(0, Math.min(1, (this.galleryRevealTime - idx * 0.07) / 0.82));
        const revealEase = 1 - Math.pow(1 - rawP, 3);
        const revealDrop = (1 - revealEase) * -0.9;
        const revealFlip = (1 - revealEase) * (Math.PI * 0.55);

        f.group.position.set(
          Math.sin(ang) * f.orbitRadius,
          f.orbitY + bob + revealDrop,
          -Math.cos(ang) * f.orbitRadius,
        );
        f.group.lookAt(0, f.orbitY + bob, 0);

        const isHovered = this.hoveredPhotoId === f.id;
        // Subtle 3D rotation settle on hover and gentle flip entrance
        const hoverTiltY = isHovered ? Math.sin(t * 1.8) * 0.08 : 0;
        const hoverTiltX = isHovered ? -0.04 : 0;
        f.group.rotation.y += revealFlip + hoverTiltY;
        f.group.rotation.x += hoverTiltX;

        const baseScale = f.isHero ? 1.06 : 1.0;
        const s = (isHovered ? baseScale * 1.07 : baseScale) * (0.82 + 0.18 * revealEase);
        _vec3.set(s, s, s);
        f.group.scale.lerp(_vec3, Math.min(1, dt * 8));
      });
    }

    if (this.cakeGroup.visible) {
      this.cakeModel.update(t, dt);
      if (this.activeScene === 'cake' || this.activeScene === 'reveal' || this.activeScene === 'finale') {
        this.cakeModel.group.rotation.y = Math.sin(t * 0.25) * 0.22;
      }
    }

    if (this.wishesGroup.visible) {
      this.balloonsModel.update(t, dt, this.hoveredBalloonId);
    }

    if (this.letterGroup.visible) {
      this.envelopeOpenCurrent = THREE.MathUtils.damp(this.envelopeOpenCurrent, this.envelopeOpenTarget, 2.2, dt);
      this.envelopeModel.setOpenProgress(this.envelopeOpenCurrent, t);
    }

    if (this.universeGroup.visible) {
      this.universeOrbitalGroup.rotation.y = t * 0.075;
      this.universeFrames.forEach((f, idx) => {
        const bob = Math.sin(t * 1.0 + idx) * 0.16;
        f.group.position.y = f.orbitY + bob;
        _targetPos.copy(this.camera.position);
        _targetLook.copy(f.group.position);
        f.group.lookAt(0, 1.0, 0);
        f.group.rotation.z = f.tilt;
        const s = this.hoveredPhotoId === f.id ? 1.12 : 1.0;
        _vec3.set(s, s, s);
        f.group.scale.lerp(_vec3, Math.min(1, dt * 8));
      });
    }

    if (this.finaleGroup.visible) {
      this.finaleTitleMesh.position.y = 4.9 + Math.sin(t * 1.0) * 0.16;
      this.fireworkTimer += dt;
      if (this.fireworkTimer >= (this.reducedMotion ? 3.2 : 1.55)) {
        this.fireworkTimer = 0;
        const fx = (Math.random() - 0.5) * 11;
        const fy = 4.0 + Math.random() * 4.2;
        const fz = -3.2 - Math.random() * 5.0;
        this.launchFirework(fx, fy, fz);
      }
    }

    // Update burst particles (confetti / fireworks / sparkles)
    let dirtyBurst = false;
    for (let i = 0; i < MAX_BURST_PARTICLES; i++) {
      const p = this.burstParticles[i];
      if (p.maxLife <= 0) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.maxLife = 0;
        this.burstPositions[i * 3 + 1] = -100;
        dirtyBurst = true;
        continue;
      }
      p.vy -= p.gravity * dt;
      p.vx *= 0.99;
      p.vz *= 0.99;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const fade = 1 - p.life / p.maxLife;
      this.burstPositions[i * 3] = p.x;
      this.burstPositions[i * 3 + 1] = p.y;
      this.burstPositions[i * 3 + 2] = p.z;
      this.burstColors[i * 3] = p.color.r * fade;
      this.burstColors[i * 3 + 1] = p.color.g * fade;
      this.burstColors[i * 3 + 2] = p.color.b * fade;
      dirtyBurst = true;
    }
    if (dirtyBurst) {
      (this.burstGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.burstGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    }

    // Render frame
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this.onPointerMove);
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('pointerup', this.onPointerUp);
    el.removeEventListener('webglcontextlost', this.onContextLost);
    el.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.giftBox.dispose();
    this.cakeModel.dispose();
    this.balloonsModel.dispose();
    this.envelopeModel.dispose();
    this.galleryFrames.forEach((f) => f.currentTexture?.dispose());
    this.universeFrames.forEach((f) => f.currentTexture?.dispose());
    this.disposables.forEach((d) => d.dispose());
    this.controls.dispose();
    if (this.composer) {
      this.composer.dispose();
    }
    this.renderer.dispose();
    if (el.parentElement) {
      el.parentElement.removeChild(el);
    }
  }
}
