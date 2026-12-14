import * as THREE from 'three';
import type { Fraction, TreatType } from '../types/game.ts';
import { fractionToFloat } from '../data/recipes.ts';
import {
  createContactShadowTexture,
  createCupLabelTexture,
  createFloorTexture,
  createMarbleTexture,
  createPitcherScaleTexture,
  createTileBacksplashTexture,
  createTimerDialTexture,
  createWalnutWoodTexture,
} from './textures.ts';

export const COUNTER_TOP_Y = 0.92;

export interface PitcherHandle {
  group: THREE.Group;
  liquidMesh: THREE.Mesh;
  liquidTopMesh: THREE.Mesh;
  targetRing: THREE.Mesh;
  liquidMaterial: THREE.MeshStandardMaterial;
  setTargetCupLevel: (cups: number) => void;
  setLiquidVisual: (cups: number, colorHex: string) => void;
}

export interface BlenderHandle {
  group: THREE.Group;
  hitbox: THREE.Mesh;
  bladesGroup: THREE.Group;
  batterMesh: THREE.Mesh;
  batterMaterial: THREE.MeshStandardMaterial;
  powerLed: THREE.Mesh;
  ledMaterial: THREE.MeshStandardMaterial;
  setBatter: (fill01: number, colorHex: string) => void;
}

export interface MeasuringCupHandle {
  fraction: Fraction;
  group: THREE.Group;
  hitbox: THREE.Mesh;
  fillMesh: THREE.Mesh;
  fillMaterial: THREE.MeshStandardMaterial;
  rimMaterial: THREE.MeshStandardMaterial;
  homePos: THREE.Vector3;
  cupRadius: number;
}

export interface OvenTimerHandle {
  ovenGroup: THREE.Group;
  ovenHitbox: THREE.Mesh;
  ovenLight: THREE.PointLight;
  ovenGlowMaterial: THREE.MeshStandardMaterial;
  timerGroup: THREE.Group;
  timerHand: THREE.Group;
  timerBell: THREE.Mesh;
}

export interface KitchenDecorHandles {
  fairyLightsMesh: THREE.InstancedMesh;
  fairyColors: THREE.Color[];
  snowPoints: THREE.Points;
  snowPositions: Float32Array;
}

/** Builds the complete festive 3D kitchen architecture, marble island, snowy window, garland, and mini tree */
export function createKitchenRoom(scene: THREE.Scene, maxAniso: number): KitchenDecorHandles {
  const marbleTex = createMarbleTexture(maxAniso);
  const walnutTex = createWalnutWoodTexture(maxAniso);
  const tileTex = createTileBacksplashTexture(maxAniso);
  const floorTex = createFloorTexture(maxAniso);

  const walnutMat = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.62, metalness: 0.04 });
  const marbleMat = new THREE.MeshPhysicalMaterial({
    map: marbleTex,
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a448, roughness: 0.22, metalness: 0.92 });
  const tileMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.32, metalness: 0.04 });

  // 1. Kitchen Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 16),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.02 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // 2. Hero Foreground Kitchen Island (where measuring pitcher, cups, blender, and timer sit)
  const islandGroup = new THREE.Group();
  scene.add(islandGroup);

  const islandBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, COUNTER_TOP_Y - 0.08, 1.75), walnutMat);
  islandBase.position.set(0, (COUNTER_TOP_Y - 0.08) / 2, 0.25);
  islandBase.castShadow = true;
  islandBase.receiveShadow = true;
  islandGroup.add(islandBase);

  // Recessed wooden cabinet panels + brass pulls on front of island
  for (let i = -2; i <= 2; i++) {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.62, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x3b2517, roughness: 0.68 }),
    );
    panel.position.set(i * 1.05, 0.44, 1.13);
    islandGroup.add(panel);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 10), brassMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(i * 1.05, 0.66, 1.17);
    islandGroup.add(handle);
  }

  // Thick Carrara Marble Countertop Slab
  const marbleSlab = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.085, 1.92), marbleMat);
  marbleSlab.position.set(0, COUNTER_TOP_Y - 0.0425, 0.25);
  marbleSlab.castShadow = true;
  marbleSlab.receiveShadow = true;
  islandGroup.add(marbleSlab);

  // Festive woven crimson table runner strip on right end of marble
  const runnerMat = new THREE.MeshStandardMaterial({ color: 0x8b1e24, roughness: 0.88 });
  const runner = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.01, 1.72), runnerMat);
  runner.position.set(2.15, COUNTER_TOP_Y + 0.005, 0.25);
  runner.receiveShadow = true;
  islandGroup.add(runner);

  // 3. Back Wall, Ceramic Backsplash & Back Counter
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(14, 5.2, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x2a241f, roughness: 0.85 }),
  );
  backWall.position.set(0, 2.6, -2.85);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const backsplash = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.4, 0.06), tileMat);
  backsplash.position.set(0, 2.05, -2.68);
  backsplash.receiveShadow = true;
  scene.add(backsplash);

  // Back Counter Unit
  const backCabinet = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.9, 1.05), walnutMat);
  backCabinet.position.set(0, 0.45, -2.25);
  backCabinet.receiveShadow = true;
  scene.add(backCabinet);

  const backMarble = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.075, 1.15), marbleMat);
  backMarble.position.set(0, 0.935, -2.22);
  backMarble.receiveShadow = true;
  scene.add(backMarble);

  // Side accent walls to frame cozy indoor kitchen
  const sideWallMat = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.88 });
  [-6.8, 6.8].forEach((x) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.2, 10), sideWallMat);
    wall.position.set(x, 2.6, 1.2);
    scene.add(wall);
  });

  // 4. Snowy Christmas Window in the Center Back Wall
  const windowGroup = new THREE.Group();
  windowGroup.position.set(0, 2.38, -2.62);
  scene.add(windowGroup);

  // Winter night sky plane behind window
  const nightSky = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 1.85),
    new THREE.MeshBasicMaterial({ color: 0x0f1d38 }),
  );
  nightSky.position.z = -0.02;
  windowGroup.add(nightSky);

  // Soft snowy hill silhouette + distant pines outside window
  const snowHill = new THREE.Mesh(
    new THREE.CircleGeometry(2.1, 24, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe }),
  );
  snowHill.scale.set(1.2, 0.32, 1);
  snowHill.position.set(0, -0.95, -0.01);
  windowGroup.add(snowHill);

  // Glowing full moon outside window
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(0.22, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
  );
  moon.position.set(0.95, 0.5, -0.01);
  windowGroup.add(moon);

  // Wooden window frame + muntin grid
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf2ebe0, roughness: 0.45 });
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.14, 0.16), frameMat);
  topBar.position.y = 0.95;
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.16, 0.24), frameMat);
  botBar.position.y = -0.95;
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 0.16), frameMat);
  leftBar.position.x = -1.7;
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 0.16), frameMat);
  rightBar.position.x = 1.7;
  const midV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.85, 0.08), frameMat);
  const midH = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.07, 0.08), frameMat);
  windowGroup.add(topBar, botBar, leftBar, rightBar, midV, midH);

  // Snowflakes falling gently right in front of the night window sky
  const snowCount = 120;
  const snowPositions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 3.15;
    snowPositions[i * 3 + 1] = 1.52 + Math.random() * 1.72;
    snowPositions[i * 3 + 2] = -2.6;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.055,
    transparent: true,
    opacity: 0.85,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  // 5. Festive Pine Garland & Instanced Twinkling Warm Fairy Lights above Window
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x164e2e, roughness: 0.85 });
  const redBaubleMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.12,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  const goldBaubleMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.14,
    metalness: 0.78,
    clearcoat: 0.8,
  });

  const garlandGroup = new THREE.Group();
  garlandGroup.position.set(0, 3.42, -2.48);
  scene.add(garlandGroup);

  const pineGeo = new THREE.ConeGeometry(0.11, 0.28, 7);
  const pineInst = new THREE.InstancedMesh(pineGeo, pineMat, 64);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 64; i++) {
    const t = i / 63;
    const x = (t - 0.5) * 6.4;
    const swag = -Math.sin(t * Math.PI * 3) * 0.18;
    dummy.position.set(x, swag + (Math.sin(i * 4.3) * 0.05), (i % 2) * 0.06);
    dummy.rotation.set(Math.sin(i) * 0.6, i * 1.2, Math.cos(i) * 0.8);
    const sc = 0.85 + (i % 4) * 0.1;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pineInst.setMatrixAt(i, dummy.matrix);
  }
  pineInst.computeBoundingSphere();
  garlandGroup.add(pineInst);

  // Baubles hanging along garland
  for (let b = 0; b < 11; b++) {
    const t = b / 10;
    const x = (t - 0.5) * 5.8;
    const swag = -Math.sin(t * Math.PI * 3) * 0.18 - 0.1;
    const bauble = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 14, 14),
      b % 2 === 0 ? redBaubleMat : goldBaubleMat,
    );
    bauble.position.set(x, swag, 0.11);
    garlandGroup.add(bauble);
  }

  // Instanced Fairy Lights across garland + shelves
  const lightCount = 34;
  const bulbGeo = new THREE.SphereGeometry(0.036, 10, 10);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const fairyLightsMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, lightCount);
  const fairyColors: THREE.Color[] = [];
  const palette = [0xffe49e, 0xffc864, 0xff9f68, 0xfff1c9];
  for (let i = 0; i < lightCount; i++) {
    const t = i / (lightCount - 1);
    const x = (t - 0.5) * 6.2;
    const swag = -Math.sin(t * Math.PI * 3) * 0.18 - 0.04;
    dummy.position.set(x, 3.42 + swag, -2.35);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fairyLightsMesh.setMatrixAt(i, dummy.matrix);
    const c = new THREE.Color(palette[i % palette.length]);
    fairyColors.push(c);
    fairyLightsMesh.setColorAt(i, c);
  }
  fairyLightsMesh.frustumCulled = false;
  scene.add(fairyLightsMesh);

  // 6. Miniature Tabletop Christmas Tree on Back Left Counter (composite 10-part model)
  const miniTree = new THREE.Group();
  miniTree.position.set(-3.15, 0.97, -2.15);
  scene.add(miniTree);

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.16, 0.24, 18),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.35 }),
  );
  pot.position.y = 0.12;
  pot.castShadow = true;
  miniTree.add(pot);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 0.25, 10),
    new THREE.MeshStandardMaterial({ color: 0x452612, roughness: 0.9 }),
  );
  trunk.position.y = 0.3;
  miniTree.add(trunk);

  [
    { y: 0.56, r: 0.44, h: 0.52 },
    { y: 0.88, r: 0.34, h: 0.46 },
    { y: 1.16, r: 0.23, h: 0.38 },
  ].forEach((tier) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 16), pineMat);
    cone.position.y = tier.y;
    cone.castShadow = true;
    miniTree.add(cone);
  });

  const treeStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xeab308, emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.7 }),
  );
  treeStar.position.y = 1.41;
  miniTree.add(treeStar);

  for (let o = 0; o < 9; o++) {
    const angle = (o / 9) * Math.PI * 2;
    const lvl = o % 3;
    const rad = [0.34, 0.25, 0.16][lvl];
    const oy = [0.46, 0.78, 1.06][lvl];
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 10, 10),
      o % 2 === 0 ? redBaubleMat : goldBaubleMat,
    );
    orb.position.set(Math.cos(angle) * rad, oy, Math.sin(angle) * rad);
    miniTree.add(orb);
  }

  // 7. Ceramic Jar of Candy Canes + Spice Jars on Back Right Shelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.38), walnutMat);
  shelf.position.set(3.2, 2.25, -2.5);
  scene.add(shelf);

  const spiceColors = [0xb45309, 0x7c2d12, 0xd97706, 0x15803d];
  spiceColors.forEach((c, idx) => {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.22, 14),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }),
    );
    jar.position.set(2.4 + idx * 0.34, 2.39, -2.48);
    scene.add(jar);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 14), brassMat);
    lid.position.set(2.4 + idx * 0.34, 2.51, -2.48);
    scene.add(lid);
  });

  // Contact shadow helper plane under main countertop props
  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.48 });
  [
    { x: -0.25, z: 0.1, s: 0.85 }, // Pitcher
    { x: 1.25, z: 0.02, s: 0.9 }, // Blender
    { x: 2.15, z: 0.15, s: 0.65 }, // Timer / Cake Stand
  ].forEach((sh) => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(sh.s, sh.s), shadowMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(sh.x, COUNTER_TOP_Y + 0.014, sh.z);
    scene.add(plane);
  });

  return { fairyLightsMesh, fairyColors, snowPoints, snowPositions };
}

/** Hero 1: Graduated Crystal Glass Measuring Pitcher with live rising liquid & target indicator */
export function createGraduatedPitcher(isSoftwareGl: boolean, maxAniso: number): PitcherHandle {
  const group = new THREE.Group();
  group.position.set(-0.22, COUNTER_TOP_Y, 0.08);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.88,
    transparent: true,
    opacity: isSoftwareGl ? 0.32 : 0.92,
    ior: 1.52,
    thickness: 0.35,
    clearcoat: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Pitcher profile via LatheGeometry (thick base -> tapered crystal wall -> flared rim)
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.25, 0.045),
    new THREE.Vector2(0.295, 0.66),
    new THREE.Vector2(0.325, 0.72),
    new THREE.Vector2(0.31, 0.73),
    new THREE.Vector2(0.275, 0.65),
    new THREE.Vector2(0.23, 0.055),
    new THREE.Vector2(0.0, 0.055),
  ];
  const bodyGeo = new THREE.LatheGeometry(pts, 36);
  const glassBody = new THREE.Mesh(bodyGeo, glassMat);
  glassBody.renderOrder = 6;
  group.add(glassBody);

  // Brass bottom trim ring for grounded silhouette
  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.242, 0.014, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0xd4a448, roughness: 0.24, metalness: 0.9 }),
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.016;
  group.add(baseRing);

  // Curved glass handle (TubeGeometry)
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.28, 0.62, 0),
    new THREE.Vector3(0.47, 0.58, 0),
    new THREE.Vector3(0.49, 0.34, 0),
    new THREE.Vector3(0.41, 0.16, 0),
    new THREE.Vector3(0.255, 0.13, 0),
  ]);
  const handleMesh = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 24, 0.028, 12, false), glassMat);
  handleMesh.renderOrder = 6;
  group.add(handleMesh);

  // Graduation Scale Decal Sleeve (sits cleanly right outside glass wall)
  const scaleTex = createPitcherScaleTexture(maxAniso);
  const scaleMat = new THREE.MeshBasicMaterial({
    map: scaleTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const scaleSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.298, 0.254, 0.61, 36, 1, true),
    scaleMat,
  );
  scaleSleeve.position.y = 0.36;
  // Rotate so UV u=0.5 faces directly towards +Z camera
  scaleSleeve.rotation.y = Math.PI;
  scaleSleeve.renderOrder = 8;
  group.add(scaleSleeve);

  // Inner Dynamic Liquid Volume (0 to 1.6 cups mapped cleanly to height 0..0.56)
  const liquidMaterial = new THREE.MeshStandardMaterial({
    color: 0xd98a1b,
    roughness: 0.22,
    metalness: 0.04,
  });
  const liquidGeo = new THREE.CylinderGeometry(0.258, 0.224, 1.0, 28);
  liquidGeo.translate(0, 0.5, 0); // Pivot at bottom!
  const liquidMesh = new THREE.Mesh(liquidGeo, liquidMaterial);
  liquidMesh.position.y = 0.06;
  liquidMesh.scale.set(1, 0.001, 1);
  liquidMesh.visible = false;
  liquidMesh.renderOrder = 3;
  group.add(liquidMesh);

  // Glossy liquid meniscus cap
  const liquidTopMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.256, 28),
    new THREE.MeshStandardMaterial({ color: 0xffe4b5, roughness: 0.15, metalness: 0.08 }),
  );
  liquidTopMesh.rotation.x = -Math.PI / 2;
  liquidTopMesh.position.y = 0.06;
  liquidTopMesh.visible = false;
  liquidTopMesh.renderOrder = 4;
  group.add(liquidTopMesh);

  // Glowing Emerald Target-Level Ring around pitcher so students visually match the target fraction!
  const targetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.305, 0.009, 10, 40),
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
  );
  targetRing.rotation.x = Math.PI / 2;
  targetRing.position.y = 0.25;
  targetRing.renderOrder = 9;
  group.add(targetRing);

  const cupToHeight = (cups: number) => {
    const clamped = Math.max(0, Math.min(1.62, cups));
    return (clamped / 1.6) * 0.56;
  };

  const setTargetCupLevel = (cups: number) => {
    const h = cupToHeight(cups);
    targetRing.position.y = 0.06 + h;
    const t = h / 0.56;
    const r = THREE.MathUtils.lerp(0.258, 0.302, t) / 0.305;
    targetRing.scale.set(r, r, 1);
  };

  const setLiquidVisual = (cups: number, colorHex: string) => {
    liquidMaterial.color.set(colorHex);
    (liquidTopMesh.material as THREE.MeshStandardMaterial).color.set(colorHex).offsetHSL(0, 0, 0.08);
    if (cups <= 0.002) {
      liquidMesh.visible = false;
      liquidTopMesh.visible = false;
      return;
    }
    const h = cupToHeight(cups);
    liquidMesh.visible = true;
    liquidTopMesh.visible = true;
    liquidMesh.scale.set(1, h, 1);
    liquidTopMesh.position.y = 0.06 + h + 0.002;
    const radRatio = THREE.MathUtils.lerp(0.87, 1.0, Math.min(1, h / 0.56));
    liquidTopMesh.scale.set(radRatio, radRatio, 1);
  };

  return {
    group,
    liquidMesh,
    liquidTopMesh,
    targetRing,
    liquidMaterial,
    setTargetCupLevel,
    setLiquidVisual,
  };
}

/** Hero 2: Vintage-Modern Festive Crimson & Chrome 3D Blender with spinning blades & swirling batter */
export function createBlender(isSoftwareGl: boolean): BlenderHandle {
  const group = new THREE.Group();
  group.position.set(1.22, COUNTER_TOP_Y, -0.02);

  const crimsonEnamel = new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    roughness: 0.16,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.14,
    metalness: 0.94,
  });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.88 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.07,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.86,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.9,
    ior: 1.5,
    thickness: 0.3,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // 1. Rubber feet (4)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.025, 12), rubberMat);
    foot.position.set(Math.cos(a) * 0.2, 0.0125, Math.sin(a) * 0.2);
    group.add(foot);
  }

  // 2. Sculpted Cast-Metal Motor Base
  const basePts = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.27, 0.02),
    new THREE.Vector2(0.28, 0.08),
    new THREE.Vector2(0.24, 0.31),
    new THREE.Vector2(0.21, 0.36),
    new THREE.Vector2(0.0, 0.36),
  ];
  const motorBase = new THREE.Mesh(new THREE.LatheGeometry(basePts, 32), crimsonEnamel);
  motorBase.castShadow = true;
  motorBase.receiveShadow = true;
  group.add(motorBase);

  // Chrome waist collar + control bezel
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.045, 28), chromeMat);
  collar.position.y = 0.36;
  group.add(collar);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.04, 24), chromeMat);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 0.18, 0.26);
  group.add(dial);

  const ledMaterial = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  const powerLed = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 12), ledMaterial);
  powerLed.position.set(0.11, 0.22, 0.245);
  group.add(powerLed);

  // 3. Stainless Steel 4-Blade Assembly inside jar
  const bladesGroup = new THREE.Group();
  bladesGroup.position.y = 0.43;
  group.add(bladesGroup);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.07, 14), chromeMat);
  bladesGroup.add(hub);

  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.036), chromeMat);
    const angle = (b / 4) * Math.PI * 2;
    blade.position.set(Math.cos(angle) * 0.075, b % 2 === 0 ? 0.015 : -0.01, Math.sin(angle) * 0.075);
    blade.rotation.y = -angle;
    blade.rotation.x = b % 2 === 0 ? 0.35 : -0.3;
    bladesGroup.add(blade);
  }

  // 4. Dynamic Batter Liquid Inside Blender Jar
  const batterMaterial = new THREE.MeshStandardMaterial({
    color: 0xb46936,
    roughness: 0.28,
    metalness: 0.04,
  });
  const batterGeo = new THREE.CylinderGeometry(0.205, 0.165, 1.0, 26);
  batterGeo.translate(0, 0.5, 0);
  const batterMesh = new THREE.Mesh(batterGeo, batterMaterial);
  batterMesh.position.y = 0.39;
  batterMesh.scale.set(1, 0.01, 1);
  batterMesh.visible = false;
  batterMesh.renderOrder = 3;
  group.add(batterMesh);

  // 5. Tall Glass Carafe
  const jarPts = [
    new THREE.Vector2(0.18, 0.38),
    new THREE.Vector2(0.245, 0.96),
    new THREE.Vector2(0.26, 1.01),
    new THREE.Vector2(0.245, 1.01),
    new THREE.Vector2(0.23, 0.95),
    new THREE.Vector2(0.17, 0.39),
  ];
  const glassJar = new THREE.Mesh(new THREE.LatheGeometry(jarPts, 28), glassMat);
  glassJar.renderOrder = 6;
  group.add(glassJar);

  // Glass Carafe Handle
  const jarHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.23, 0.93, 0),
    new THREE.Vector3(0.41, 0.88, 0),
    new THREE.Vector3(0.4, 0.56, 0),
    new THREE.Vector3(0.205, 0.48, 0),
  ]);
  const jarHandle = new THREE.Mesh(new THREE.TubeGeometry(jarHandleCurve, 20, 0.024, 10, false), glassMat);
  jarHandle.renderOrder = 6;
  group.add(jarHandle);

  // 6. Tight Rubber Lid + Clear Measuring Cap
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.258, 0.065, 26), rubberMat);
  lid.position.y = 1.02;
  lid.castShadow = true;
  group.add(lid);

  const fillerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.065, 0.07, 18), glassMat);
  fillerCap.position.y = 1.07;
  group.add(fillerCap);

  // Simplified invisible collision box for fast raycasting
  const hitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 1.15, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitbox.position.y = 0.56;
  hitbox.userData.interactiveType = 'blender';
  group.add(hitbox);

  const setBatter = (fill01: number, colorHex: string) => {
    batterMaterial.color.set(colorHex);
    if (fill01 <= 0.01) {
      batterMesh.visible = false;
      return;
    }
    batterMesh.visible = true;
    batterMesh.scale.set(1, Math.min(1, fill01) * 0.52, 1);
  };

  return {
    group,
    hitbox,
    bladesGroup,
    batterMesh,
    batterMaterial,
    powerLed,
    ledMaterial,
    setBatter,
  };
}

/** Hero 3: Interactive Brushed Copper & Steel Measuring Cup scaled proportionally to fraction */
export function createMeasuringCup(
  fraction: Fraction,
  homePos: THREE.Vector3,
  ingredientColorHex: string,
  maxAniso: number,
): MeasuringCupHandle {
  const group = new THREE.Group();
  group.position.copy(homePos);

  const val = fractionToFloat(fraction);
  // Scale radius and height organically so 1/8 looks visibly smaller than 1/2 and 1!
  const cupRadius = THREE.MathUtils.lerp(0.088, 0.165, Math.pow(Math.min(1, val), 0.45));
  const cupHeight = THREE.MathUtils.lerp(0.11, 0.21, Math.pow(Math.min(1, val), 0.45));

  const copperMat = new THREE.MeshPhysicalMaterial({
    color: 0xc97b4b,
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.35,
  });
  const rimMaterial = new THREE.MeshStandardMaterial({
    color: 0xf4d08c,
    roughness: 0.2,
    metalness: 0.92,
    emissive: 0x000000,
  });
  const steelInner = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.26,
    metalness: 0.85,
  });

  // Outer Copper Cup Bowl (LatheGeometry)
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(cupRadius * 0.82, 0.0),
    new THREE.Vector2(cupRadius, cupHeight),
    new THREE.Vector2(cupRadius * 0.92, cupHeight),
    new THREE.Vector2(cupRadius * 0.76, 0.02),
    new THREE.Vector2(0.0, 0.02),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), copperMat);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  group.add(bowl);

  // Brass Lip Rim (highlights on hover!)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(cupRadius * 0.96, 0.011, 10, 24), rimMaterial);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = cupHeight;
  group.add(rim);

  // Brushed Steel Handle extending forward-right
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.016, 0.24), steelInner);
  handle.position.set(0, cupHeight - 0.016, cupRadius + 0.1);
  handle.castShadow = true;
  group.add(handle);

  // Engraved Fraction Plaque mounted cleanly facing the student
  const labelTex = createCupLabelTexture(fraction, maxAniso);
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 0.095),
    new THREE.MeshBasicMaterial({ map: labelTex }),
  );
  plaque.position.set(0, cupHeight * 0.56, cupRadius + 0.018);
  plaque.rotation.x = -0.18;
  group.add(plaque);

  // Inner Ingredient Fill Preview (matches current recipe ingredient!)
  const fillMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(ingredientColorHex),
    roughness: 0.3,
  });
  const fillMesh = new THREE.Mesh(new THREE.CylinderGeometry(cupRadius * 0.88, cupRadius * 0.76, cupHeight * 0.76, 20), fillMaterial);
  fillMesh.position.y = cupHeight * 0.44;
  group.add(fillMesh);

  // Easy-to-click invisible raycast proxy
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(cupRadius * 2.5, cupHeight * 1.65, cupRadius * 2.5 + 0.22),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitbox.position.set(0, cupHeight * 0.6, 0.06);
  hitbox.userData.interactiveType = 'cup';
  hitbox.userData.fraction = fraction;
  group.add(hitbox);

  return {
    fraction,
    group,
    hitbox,
    fillMesh,
    fillMaterial,
    rimMaterial,
    homePos: homePos.clone(),
    cupRadius,
  };
}

/** Hero 4: Vintage Festive Christmas Countertop Oven + Mechanical Holiday Timer */
export function createFestiveOvenAndTimer(scene: THREE.Scene, maxAniso: number): OvenTimerHandle {
  // Back-counter festive red oven
  const ovenGroup = new THREE.Group();
  ovenGroup.position.set(2.85, 0.97, -2.05);
  scene.add(ovenGroup);

  const redBody = new THREE.MeshPhysicalMaterial({
    color: 0x991b1b,
    roughness: 0.24,
    metalness: 0.25,
    clearcoat: 0.7,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.22, metalness: 0.9 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45, metalness: 0.6 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.92, 0.85), redBody);
  body.position.y = 0.46;
  body.castShadow = true;
  body.receiveShadow = true;
  ovenGroup.add(body);

  const ovenGlowMaterial = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf97316,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const windowPane = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.48), ovenGlowMaterial);
  windowPane.position.set(0, 0.42, 0.432);
  ovenGroup.add(windowPane);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.58, 0.04), darkMetal);
  doorFrame.position.set(0, 0.42, 0.415);
  ovenGroup.add(doorFrame);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.84, 12), brassMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 0.75, 0.48);
  ovenGroup.add(handle);

  // Brass knobs on top strip
  [-0.42, -0.14, 0.14, 0.42].forEach((kx) => {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.04, 16), brassMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.84, 0.44);
    ovenGroup.add(knob);
  });

  const ovenLight = new THREE.PointLight(0xff8c24, 0.4, 4.0);
  ovenLight.position.set(0, 0.45, 0.65);
  ovenGroup.add(ovenLight);

  const ovenHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.05, 1.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  ovenHitbox.position.y = 0.5;
  ovenHitbox.userData.interactiveType = 'oven';
  ovenGroup.add(ovenHitbox);

  // Mechanical Festive Timer on right edge of front kitchen island!
  const timerGroup = new THREE.Group();
  timerGroup.position.set(2.15, COUNTER_TOP_Y, 0.52);
  timerGroup.rotation.y = -0.35;
  scene.add(timerGroup);

  const timerFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 20), brassMat);
  timerFoot.position.y = 0.03;
  timerGroup.add(timerFoot);

  const timerCase = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.11, 28), redBody);
  timerCase.rotation.x = Math.PI / 2;
  timerCase.position.y = 0.24;
  timerCase.castShadow = true;
  timerGroup.add(timerCase);

  const dialTex = createTimerDialTexture(maxAniso);
  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.168, 28),
    new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.3 }),
  );
  dialFace.position.set(0, 0.24, 0.058);
  timerGroup.add(dialFace);

  // Rotating pointer hand
  const timerHand = new THREE.Group();
  timerHand.position.set(0, 0.24, 0.065);
  const pointer = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.125, 0.012),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.3 }),
  );
  pointer.position.y = 0.045;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), brassMat);
  timerHand.add(pointer, pin);
  timerGroup.add(timerHand);

  // Twin brass alarm bell crown on top
  const timerBell = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    brassMat,
  );
  timerBell.position.set(0, 0.42, 0);
  timerGroup.add(timerBell);

  return {
    ovenGroup,
    ovenHitbox,
    ovenLight,
    ovenGlowMaterial,
    timerGroup,
    timerHand,
    timerBell,
  };
}

/** Hero 5: Finished 3D Christmas Treat revealed on a brass pedestal after baking! */
export function createFinishedTreat(treatType: TreatType): THREE.Group {
  const group = new THREE.Group();
  group.position.set(2.15, COUNTER_TOP_Y + 0.01, -0.08);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.22, metalness: 0.9 });
  const plateMat = new THREE.MeshPhysicalMaterial({ color: 0xfefcf8, roughness: 0.14, clearcoat: 0.8 });

  // Turned pedestal cake stand
  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 0.12, 24), brassMat);
  standBase.position.y = 0.06;
  const standPlatter = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.035, 32), plateMat);
  standPlatter.position.y = 0.135;
  standPlatter.receiveShadow = true;
  group.add(standBase, standPlatter);

  const hollyGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 });
  const berryRed = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.15, clearcoat: 0.9 });

  if (treatType === 'panetone') {
    const wrapper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.19, 0.26, 24),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.82 }),
    );
    wrapper.position.y = 0.28;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0xb4692e, roughness: 0.58 }),
    );
    dome.scale.set(1, 0.82, 1);
    dome.position.y = 0.42;
    const chocoGlaze = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshPhysicalMaterial({ color: 0x3b1d0e, roughness: 0.16, clearcoat: 0.85 }),
    );
    chocoGlaze.position.y = 0.445;
    group.add(wrapper, dome, chocoGlaze);
  } else if (treatType === 'hot_chocolate') {
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.145, 0.28, 24),
      new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.2, clearcoat: 0.9 }),
    );
    mug.position.y = 0.29;
    const cocoa = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.145, 0.04, 22),
      new THREE.MeshStandardMaterial({ color: 0x451f0e, roughness: 0.25 }),
    );
    cocoa.position.y = 0.415;
    const whip = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.72 }),
    );
    whip.position.y = 0.48;
    const cinnamon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
    );
    cinnamon.position.set(0.06, 0.49, 0);
    cinnamon.rotation.z = -0.35;
    group.add(mug, cocoa, whip, cinnamon);
  } else if (treatType === 'gingerbread') {
    const cookieMat = new THREE.MeshStandardMaterial({ color: 0xa15928, roughness: 0.78 });
    const icingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const cookie = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.032, 16), cookieMat);
      cookie.position.set(Math.cos(a) * 0.14, 0.17 + (i % 2) * 0.02, Math.sin(a) * 0.14);
      const starIcing = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.036, 5), icingMat);
      starIcing.position.copy(cookie.position);
      group.add(cookie, starIcing);
    }
  } else {
    // Festive Layered Christmas Cake / Pie / Rabanada platter
    const cakeBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.26, 0.22, 28),
      new THREE.MeshStandardMaterial({ color: treatType === 'star_pie' ? 0xd99b52 : 0xc07e44, roughness: 0.65 }),
    );
    cakeBody.position.y = 0.26;
    const frosting = new THREE.Mesh(
      new THREE.CylinderGeometry(0.262, 0.258, 0.065, 28),
      new THREE.MeshPhysicalMaterial({ color: treatType === 'star_pie' ? 0x9f1239 : 0xfffaf0, roughness: 0.28, clearcoat: 0.4 }),
    );
    frosting.position.y = 0.37;
    group.add(cakeBody, frosting);
  }

  // Festive holly berries garnish on top
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), berryRed);
    berry.position.set(Math.cos(a) * 0.04, treatType === 'panetone' ? 0.61 : 0.43, Math.sin(a) * 0.04);
    group.add(berry);
  }
  const leaf1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.045), hollyGreen);
  leaf1.position.set(0.06, treatType === 'panetone' ? 0.6 : 0.42, 0.03);
  leaf1.rotation.y = 0.5;
  group.add(leaf1);

  return group;
}
