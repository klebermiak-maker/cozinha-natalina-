import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CameraPreset,
  Fraction,
  KitchenPhase,
  PlayerState,
  TreatType,
} from '../types/game.ts';
import { formatFractionText, fractionKey } from '../data/recipes.ts';
import { createChefAvatar, type ChefAvatarHandle } from './avatarBuilder.ts';
import {
  COUNTER_TOP_Y,
  createBlender,
  createFestiveOvenAndTimer,
  createFinishedTreat,
  createGraduatedPitcher,
  createKitchenRoom,
  createMeasuringCup,
  type BlenderHandle,
  type KitchenDecorHandles,
  type MeasuringCupHandle,
  type OvenTimerHandle,
  type PitcherHandle,
} from './kitchenProps.ts';

export interface HoverInfo {
  label: string;
  sublabel: string;
  x: number;
  y: number;
}

export interface SceneCallbacks {
  onPourCup: (cup: Fraction) => void;
  onClickBlender: () => void;
  onClickOven: () => void;
  onHoverChange: (info: HoverInfo | null) => void;
}

interface ActivePour {
  cup: MeasuringCupHandle;
  elapsed: number;
  duration: number;
  color: THREE.Color;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  workbench: {
    pos: new THREE.Vector3(0.05, 2.38, 3.35),
    target: new THREE.Vector3(0.18, 1.32, -0.05),
  },
  pitcher: {
    pos: new THREE.Vector3(-0.38, 1.62, 1.55),
    target: new THREE.Vector3(-0.22, 1.28, 0.08),
  },
  blender: {
    pos: new THREE.Vector3(1.18, 1.78, 1.72),
    target: new THREE.Vector3(1.22, 1.38, -0.02),
  },
  chefs: {
    pos: new THREE.Vector3(0.0, 2.15, 2.95),
    target: new THREE.Vector3(0.0, 1.68, -0.95),
  },
};

// Pre-allocated math helpers outside render loop (zero GC)
const _v3 = new THREE.Vector3();
const _mouse = new THREE.Vector2();
const _cTmp = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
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

export class KitchenSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Scene handles
  private decor: KitchenDecorHandles;
  private pitcher: PitcherHandle;
  private blender: BlenderHandle;
  private ovenTimer: OvenTimerHandle;
  private cups: MeasuringCupHandle[] = [];
  private cupKeySignature = '';
  private treatGroup: THREE.Group | null = null;
  private currentTreatType: TreatType | null = null;

  // Avatars mapped by playerId
  private avatars = new Map<string, { handle: ChefAvatarHandle; sig: string }>();

  // Animation states
  private targetLiquidCups = 0;
  private displayLiquidCups = 0;
  private currentIngredientColor = '#d98a1b';
  private phase: KitchenPhase = 'measuring';
  private isBlending = false;
  private blendProgress = 0;
  private bakeRemaining = 0;
  private bakeTotal = 8;
  private activePour: ActivePour | null = null;
  private pourStreamMesh: THREE.Mesh;
  private pourStreamMat: THREE.MeshStandardMaterial;
  private sparks: SparkParticle[] = [];
  private sparkGeo = new THREE.OctahedronGeometry(0.036, 0);

  // Camera transition state
  private cameraGoalPos: THREE.Vector3 | null = null;
  private cameraGoalTarget: THREE.Vector3 | null = null;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private hoveredObject: THREE.Object3D | null = null;
  private lastHoverRaycast = 0;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    // 1. Renderer setup (Three.js PBR + Software WebGL Guard)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Fog & Procedural RoomEnvironment Reflections
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161210);
    this.scene.fog = new THREE.FogExp2(0x161210, 0.042);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 3. Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 45);
    this.camera.position.copy(CAMERA_PRESETS.workbench.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(CAMERA_PRESETS.workbench.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 1.25;
    this.controls.maxDistance = 6.2;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minAzimuthAngle = -Math.PI * 0.42;
    this.controls.maxAzimuthAngle = Math.PI * 0.42;
    this.controls.addEventListener('start', () => {
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
    });
    this.controls.update();

    // 4. Three-Point Warm/Cool Festive Studio Lighting
    const hemi = new THREE.HemisphereLight(0xcbe2ff, 0x3b2618, 0.78);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
    keyLight.position.set(2.8, 5.2, 3.6);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 4.5;
      keyLight.shadow.camera.bottom = -3.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    // Warm festive rim/garland light
    const rimLight = new THREE.PointLight(0xffb866, 1.4, 9.5);
    rimLight.position.set(-1.6, 3.1, -1.6);
    this.scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xa5c8f0, 0.55);
    fillLight.position.set(-4.0, 2.4, 2.0);
    this.scene.add(fillLight);

    // 5. Build Kitchen Architecture & Interactive Props
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.decor = createKitchenRoom(this.scene, maxAniso);
    this.pitcher = createGraduatedPitcher(this.isSoftwareGl, maxAniso);
    this.scene.add(this.pitcher.group);

    this.blender = createBlender(this.isSoftwareGl);
    this.scene.add(this.blender.group);

    this.ovenTimer = createFestiveOvenAndTimer(this.scene, maxAniso);

    // Dynamic Pouring Stream Cylinder (hidden unless pouring)
    this.pourStreamMat = new THREE.MeshStandardMaterial({
      color: 0xd98a1b,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.9,
    });
    this.pourStreamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.72, 12), this.pourStreamMat);
    this.pourStreamMesh.visible = false;
    this.scene.add(this.pourStreamMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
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
  };

  private onContextRestored = () => {
    if (!this.disposed) this.tick();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private getInteractiveHitboxes(): THREE.Object3D[] {
    const list: THREE.Object3D[] = [this.blender.hitbox, this.ovenTimer.ovenHitbox];
    for (const c of this.cups) list.push(c.hitbox);
    return list;
  }

  private updateMouse(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverRaycast < 45) return;
    this.lastHoverRaycast = now;

    this.updateMouse(e);
    this.raycaster.setFromCamera(_mouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.getInteractiveHitboxes(), false);

    // Clear previous hover tint
    for (const cup of this.cups) {
      cup.rimMaterial.emissive.setHex(0x000000);
    }

    if (hits.length > 0) {
      const hit = hits[0].object;
      this.hoveredObject = hit;
      const type = hit.userData.interactiveType as string;
      if (type === 'cup') {
        const frac = hit.userData.fraction as Fraction;
        const cupHandle = this.cups.find((c) => c.hitbox === hit);
        if (cupHandle) cupHandle.rimMaterial.emissive.setHex(0x78350f);
        this.renderer.domElement.style.cursor = this.phase === 'measuring' ? 'pointer' : 'default';
        this.callbacks.onHoverChange({
          label: `Medidor ${formatFractionText(frac, false)} xícara`,
          sublabel: this.phase === 'measuring' ? 'Clique para despejar no jarro' : 'Finalize a etapa atual',
          x: e.clientX,
          y: e.clientY,
        });
      } else if (type === 'blender') {
        this.renderer.domElement.style.cursor = this.phase === 'blending' ? 'pointer' : 'default';
        this.callbacks.onHoverChange({
          label: 'Liquidificador Natalino',
          sublabel:
            this.phase === 'blending'
              ? this.isBlending
                ? 'Batendo a massa...'
                : 'Clique para ligar e misturar!'
              : 'Meca todos os ingredientes primeiro',
          x: e.clientX,
          y: e.clientY,
        });
      } else if (type === 'oven') {
        this.renderer.domElement.style.cursor = this.phase === 'baking' ? 'pointer' : 'default';
        this.callbacks.onHoverChange({
          label: 'Forno Festivo de Natal',
          sublabel: this.phase === 'baking' ? 'Assando com temporizador festivo!' : 'Aguardando a massa batida',
          x: e.clientX,
          y: e.clientY,
        });
      }
    } else {
      if (this.hoveredObject) {
        this.hoveredObject = null;
        this.renderer.domElement.style.cursor = 'grab';
        this.callbacks.onHoverChange(null);
      }
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    // Ignore drags (OrbitControls rotations)
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 7) return;

    this.updateMouse(e);
    this.raycaster.setFromCamera(_mouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.getInteractiveHitboxes(), false);
    if (hits.length === 0) return;

    const hit = hits[0].object;
    const type = hit.userData.interactiveType as string;
    if (type === 'cup' && this.phase === 'measuring') {
      this.callbacks.onPourCup(hit.userData.fraction as Fraction);
    } else if (type === 'blender') {
      this.callbacks.onClickBlender();
    } else if (type === 'oven') {
      this.callbacks.onClickOven();
    }
  };

  /** Smoothly glide camera to a named preset */
  public setCameraPreset(preset: CameraPreset) {
    const p = CAMERA_PRESETS[preset];
    this.cameraGoalPos = p.pos.clone();
    this.cameraGoalTarget = p.target.clone();
  }

  /** Sync current recipe measuring cups row on the marble island */
  public syncMeasuringCups(availableCups: Fraction[], ingredientColorHex: string) {
    this.currentIngredientColor = ingredientColorHex;
    const sig = availableCups.map(fractionKey).join(',');
    if (sig === this.cupKeySignature) {
      for (const c of this.cups) {
        c.fillMaterial.color.set(ingredientColorHex);
      }
      return;
    }

    // Dispose old cups cleanly
    for (const c of this.cups) {
      this.scene.remove(c.group);
      c.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    this.cups = [];
    this.cupKeySignature = sig;
    this.activePour = null;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const count = availableCups.length;
    const startX = -2.35;
    const endX = -0.82;

    availableCups.forEach((frac, idx) => {
      const t = count === 1 ? 0.5 : idx / (count - 1);
      const x = THREE.MathUtils.lerp(startX, endX, t);
      const z = 0.52 - Math.sin(t * Math.PI) * 0.22;
      const cup = createMeasuringCup(frac, new THREE.Vector3(x, COUNTER_TOP_Y, z), ingredientColorHex, maxAniso);
      this.scene.add(cup.group);
      this.cups.push(cup);
    });
  }

  /** Sync pitcher, blender, oven, and finished treat states */
  public syncKitchenState(params: {
    phase: KitchenPhase;
    currentCups: number;
    targetCups: number;
    ingredientColorHex: string;
    batterColorHex: string;
    stepsCompletedRatio: number;
    isBlending: boolean;
    blendProgress: number;
    bakeRemaining: number;
    bakeTotal: number;
    treatType: TreatType;
  }) {
    this.phase = params.phase;
    this.targetLiquidCups = params.currentCups;
    this.currentIngredientColor = params.ingredientColorHex;
    this.isBlending = params.isBlending;
    this.blendProgress = params.blendProgress;
    this.bakeRemaining = params.bakeRemaining;
    this.bakeTotal = Math.max(1, params.bakeTotal);

    this.pitcher.setTargetCupLevel(params.targetCups);
    this.pitcher.targetRing.visible = params.phase === 'measuring';

    // Blender batter fills as ingredients are completed
    const blenderFill =
      params.phase === 'measuring'
        ? params.stepsCompletedRatio * 0.72
        : params.phase === 'blending'
          ? 0.85
          : 0.2;
    this.blender.setBatter(blenderFill, params.batterColorHex);

    // Reveal 3D Christmas treat when done
    if (params.phase === 'done') {
      if (!this.treatGroup || this.currentTreatType !== params.treatType) {
        if (this.treatGroup) this.scene.remove(this.treatGroup);
        this.treatGroup = createFinishedTreat(params.treatType);
        this.scene.add(this.treatGroup);
        this.currentTreatType = params.treatType;
      }
      this.treatGroup.visible = true;
    } else if (this.treatGroup) {
      this.treatGroup.visible = false;
    }
  }

  /** Sync customizable 3D Chef Avatars behind the kitchen island (1 in solo, up to 6 in multiplayer!) */
  public syncPlayers(players: PlayerState[], localPlayerId: string) {
    const activeIds = new Set(players.map((p) => p.id));

    // Remove departed players
    for (const [id, entry] of this.avatars.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(entry.handle.group);
        entry.handle.dispose();
        this.avatars.delete(id);
      }
    }

    const total = players.length;
    players.forEach((p, idx) => {
      const isLocal = p.id === localPlayerId;
      const reactionText =
        p.lastReaction && Date.now() - p.lastReaction.at < 4500
          ? `${p.lastReaction.emoji} ${p.lastReaction.label}`
          : undefined;

      const configSig = JSON.stringify(p.avatar);
      let entry = this.avatars.get(p.id);

      if (!entry || entry.sig !== configSig) {
        if (entry) {
          this.scene.remove(entry.handle.group);
          entry.handle.dispose();
        }
        const handle = createChefAvatar(p.avatar, p.score, isLocal, reactionText);
        this.scene.add(handle.group);
        entry = { handle, sig: configSig };
        this.avatars.set(p.id, entry);
      } else {
        entry.handle.updateLabel(p.avatar.name, p.score, isLocal, reactionText);
      }

      // Arrange avatars warmly behind the kitchen island facing the workbench
      const spread = total === 1 ? 0 : Math.min(3.8, (total - 1) * 1.12);
      const x = total === 1 ? 0.15 : -spread / 2 + (idx / (total - 1)) * spread;
      const z = -1.02 - Math.abs(x) * 0.08;
      entry.handle.group.position.set(x, 0.72, z);
      entry.handle.baseY = 0.72;
      entry.handle.group.rotation.y = -x * 0.14;
    });
  }

  /** Trigger visual 3D cup pouring arc & colored liquid stream */
  public triggerPourAnimation(cupFraction: Fraction, colorHex: string) {
    const key = fractionKey(cupFraction);
    const cup = this.cups.find((c) => fractionKey(c.fraction) === key);
    if (!cup) return;
    // Reset any active pour cup back home
    if (this.activePour) {
      this.activePour.cup.group.position.copy(this.activePour.cup.homePos);
      this.activePour.cup.group.rotation.set(0, 0, 0);
    }
    this.activePour = {
      cup,
      elapsed: 0,
      duration: 0.82,
      color: new THREE.Color(colorHex),
    };
  }

  /** Trigger golden festive starburst & chef arm-raise celebration! */
  public triggerCelebration(origin: 'pitcher' | 'blender' | 'treat' = 'pitcher') {
    const center =
      origin === 'blender'
        ? new THREE.Vector3(1.22, 1.95, 0)
        : origin === 'treat'
          ? new THREE.Vector3(2.15, 1.55, -0.08)
          : new THREE.Vector3(-0.22, 1.72, 0.08);

    const palette = [0xfde047, 0x34d399, 0xfb7185, 0xfbbf24, 0xffffff];
    for (let i = 0; i < 22; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: palette[i % palette.length],
        emissive: palette[i % palette.length],
        emissiveIntensity: 0.75,
        roughness: 0.25,
      });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(center);
      this.scene.add(mesh);
      const angle = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.4;
      this.sparks.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 1.4 + Math.random() * 1.5, Math.sin(angle) * spd),
        life: 0,
        maxLife: 0.95 + Math.random() * 0.45,
      });
    }

    // All chefs raise arms happily!
    for (const { handle } of this.avatars.values()) {
      handle.celebrateTimer = 1.6;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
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

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.08);
    const elapsed = this.clock.getElapsedTime();

    // 1. Smooth Camera Preset Interpolation
    if (this.cameraGoalPos && this.cameraGoalTarget) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.cameraGoalPos.x, 5.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.cameraGoalPos.y, 5.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.cameraGoalPos.z, 5.5, delta);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.cameraGoalTarget.x, 5.5, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.cameraGoalTarget.y, 5.5, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.cameraGoalTarget.z, 5.5, delta);
      if (
        this.camera.position.distanceTo(this.cameraGoalPos) < 0.015 &&
        this.controls.target.distanceTo(this.cameraGoalTarget) < 0.015
      ) {
        this.cameraGoalPos = null;
        this.cameraGoalTarget = null;
      }
    }
    this.controls.update();

    // 2. Smooth Pitcher Liquid Rise
    this.displayLiquidCups = THREE.MathUtils.damp(this.displayLiquidCups, this.targetLiquidCups, 6.5, delta);
    this.pitcher.setLiquidVisual(this.displayLiquidCups, this.currentIngredientColor);

    // Subtle target ring shimmer
    if (this.pitcher.targetRing.visible) {
      const mat = this.pitcher.targetRing.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.72 + Math.sin(elapsed * 3.8) * 0.25;
    }

    // 3. Measuring Cup Pouring Parabolic Arc & Stream
    if (this.activePour) {
      const p = this.activePour;
      p.elapsed += delta;
      const t = Math.min(1, p.elapsed / p.duration);
      const pourPos = _v3.set(-0.56, COUNTER_TOP_Y + 0.88, 0.08);

      if (t < 0.32) {
        const k = THREE.MathUtils.smoothstep(t / 0.32, 0, 1);
        p.cup.group.position.lerpVectors(p.cup.homePos, pourPos, k);
        p.cup.group.position.y += Math.sin(k * Math.PI) * 0.16;
        p.cup.group.rotation.z = THREE.MathUtils.lerp(0, -0.35, k);
        this.pourStreamMesh.visible = false;
      } else if (t < 0.72) {
        const k = (t - 0.32) / 0.4;
        p.cup.group.position.copy(pourPos);
        p.cup.group.rotation.z = -Math.sin(k * Math.PI) * 1.15 - 0.35;
        this.pourStreamMat.color.copy(p.color);
        this.pourStreamMesh.position.set(-0.28, COUNTER_TOP_Y + 0.48, 0.08);
        this.pourStreamMesh.scale.set(1, 0.85 + Math.sin(elapsed * 28) * 0.12, 1);
        this.pourStreamMesh.visible = true;
      } else {
        const k = THREE.MathUtils.smoothstep((t - 0.72) / 0.28, 0, 1);
        p.cup.group.position.lerpVectors(pourPos, p.cup.homePos, k);
        p.cup.group.rotation.z = THREE.MathUtils.lerp(-0.35, 0, k);
        this.pourStreamMesh.visible = false;
      }

      if (t >= 1) {
        p.cup.group.position.copy(p.cup.homePos);
        p.cup.group.rotation.set(0, 0, 0);
        this.pourStreamMesh.visible = false;
        this.activePour = null;
      }
    } else {
      // Gentle hover lift on hovered cup
      for (const cup of this.cups) {
        const isHovered = this.hoveredObject === cup.hitbox && this.phase === 'measuring';
        const targetY = cup.homePos.y + (isHovered ? 0.045 : 0);
        cup.group.position.y = THREE.MathUtils.damp(cup.group.position.y, targetY, 10, delta);
      }
    }

    // 4. Blender Spinning Blades, Vortex Wobble & Slight Motor Vibration
    if (this.isBlending) {
      this.blender.bladesGroup.rotation.y += delta * 34;
      this.blender.batterMesh.rotation.y += delta * 12;
      this.blender.group.position.x = 1.22 + Math.sin(elapsed * 75) * 0.0045;
      this.blender.ledMaterial.emissiveIntensity = 1.6;
      this.blender.ledMaterial.color.setHex(0x4ade80);
    } else {
      this.blender.group.position.x = THREE.MathUtils.damp(this.blender.group.position.x, 1.22, 12, delta);
      this.blender.ledMaterial.emissiveIntensity = this.phase === 'blending' ? 0.7 : 0.15;
    }

    // 5. Festive Oven Glow & Mechanical Timer Hand Rotation
    if (this.phase === 'baking') {
      const ratio = 1 - this.bakeRemaining / this.bakeTotal;
      this.ovenTimer.timerHand.rotation.z = -ratio * Math.PI * 2;
      this.ovenTimer.ovenLight.intensity = 1.6 + Math.sin(elapsed * 8) * 0.25;
      this.ovenTimer.ovenGlowMaterial.emissiveIntensity = 1.35 + Math.sin(elapsed * 6) * 0.2;
      this.ovenTimer.timerBell.rotation.z = Math.sin(elapsed * 16) * 0.04;
    } else if (this.phase === 'done') {
      this.ovenTimer.timerHand.rotation.z = 0;
      this.ovenTimer.ovenLight.intensity = 0.7;
      this.ovenTimer.ovenGlowMaterial.emissiveIntensity = 0.55;
      this.ovenTimer.timerBell.rotation.z = Math.sin(elapsed * 22) * 0.12;
      if (this.treatGroup) {
        this.treatGroup.rotation.y += delta * 0.42;
      }
    } else {
      this.ovenTimer.timerHand.rotation.z = THREE.MathUtils.damp(this.ovenTimer.timerHand.rotation.z, 0, 6, delta);
      this.ovenTimer.ovenLight.intensity = 0.35;
      this.ovenTimer.ovenGlowMaterial.emissiveIntensity = 0.25;
      this.ovenTimer.timerBell.rotation.z = 0;
    }

    // 6. Chef Avatars Breathing & Celebrations
    let idx = 0;
    for (const { handle } of this.avatars.values()) {
      const phaseOffset = idx * 1.1;
      handle.group.position.y = handle.baseY + Math.sin(elapsed * 2.1 + phaseOffset) * 0.018;
      handle.headGroup.rotation.y = Math.sin(elapsed * 0.9 + phaseOffset) * 0.12;

      if (handle.celebrateTimer > 0) {
        handle.celebrateTimer = Math.max(0, handle.celebrateTimer - delta);
        const wave = Math.sin(elapsed * 14 + phaseOffset) * 0.28;
        handle.leftArm.rotation.z = THREE.MathUtils.damp(handle.leftArm.rotation.z, -2.55 + wave, 10, delta);
        handle.rightArm.rotation.z = THREE.MathUtils.damp(handle.rightArm.rotation.z, 2.55 - wave, 10, delta);
        handle.group.position.y = handle.baseY + Math.abs(Math.sin(elapsed * 9)) * 0.11;
      } else {
        handle.leftArm.rotation.z = THREE.MathUtils.damp(handle.leftArm.rotation.z, -0.22, 6, delta);
        handle.rightArm.rotation.z = THREE.MathUtils.damp(handle.rightArm.rotation.z, 0.22, 6, delta);
      }
      idx++;
    }

    // 7. Gentle Snowfall Outside Window & Twinkling Garland Lights
    const snowArr = this.decor.snowPositions;
    for (let i = 0; i < snowArr.length; i += 3) {
      snowArr[i + 1] -= delta * 0.32;
      snowArr[i] += Math.sin(elapsed + i) * delta * 0.08;
      if (snowArr[i + 1] < 1.48) {
        snowArr[i + 1] = 3.24;
        snowArr[i] = (Math.random() - 0.5) * 3.15;
      }
    }
    this.decor.snowPoints.geometry.attributes.position.needsUpdate = true;

    for (let i = 0; i < this.decor.fairyColors.length; i++) {
      const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.8 + i * 0.9);
      _cTmp.copy(this.decor.fairyColors[i]).multiplyScalar(twinkle);
      this.decor.fairyLightsMesh.setColorAt(i, _cTmp);
    }
    if (this.decor.fairyLightsMesh.instanceColor) {
      this.decor.fairyLightsMesh.instanceColor.needsUpdate = true;
    }

    // 8. Update Celebration Spark Particles
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life += delta;
      sp.vel.y -= delta * 3.2;
      sp.mesh.position.addScaledVector(sp.vel, delta);
      sp.mesh.rotation.x += delta * 6;
      sp.mesh.rotation.y += delta * 5;
      const scale = Math.max(0.01, 1 - sp.life / sp.maxLife);
      sp.mesh.scale.setScalar(scale);
      if (sp.life >= sp.maxLife) {
        this.scene.remove(sp.mesh);
        (sp.mesh.material as THREE.Material).dispose();
        this.sparks.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this.onPointerMove);
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('pointerup', this.onPointerUp);
    el.removeEventListener('webglcontextlost', this.onContextLost);
    el.removeEventListener('webglcontextrestored', this.onContextRestored);

    for (const { handle } of this.avatars.values()) {
      handle.dispose();
    }
    this.avatars.clear();
    this.sparkGeo.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (el.parentElement === this.container) {
      this.container.removeChild(el);
    }
  }
}
