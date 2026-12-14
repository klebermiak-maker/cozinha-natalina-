import * as THREE from 'three';
import type { AvatarConfig } from '../types/game.ts';
import { createAvatarLabelTexture } from './textures.ts';

export interface ChefAvatarHandle {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  labelSprite: THREE.Sprite;
  celebrateTimer: number;
  baseY: number;
  updateLabel: (name: string, score: number, isLocal: boolean, reaction?: string) => void;
  dispose: () => void;
}

/**
 * Builds an articulated 12-part procedural 3D Chef Avatar seated behind the kitchen island.
 * Grounded at bottom-center (y = 0 at waist/stand base).
 */
export function createChefAvatar(
  config: AvatarConfig,
  score: number,
  isLocal: boolean,
  reaction?: string,
): ChefAvatarHandle {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.skinColor),
    roughness: 0.58,
    metalness: 0.02,
  });

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xf8f5ef,
    roughness: 0.72,
    metalness: 0.0,
  });

  const apronMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.apronColor),
    roughness: 0.78,
    metalness: 0.0,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.hairColor),
    roughness: 0.65,
    metalness: 0.05,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.25,
    metalness: 0.85,
  });

  // 1. Torso / Chef Coat (sculpted Lathe-like tapered cylinder + shoulders)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.64, 24), coatMat);
  torso.position.y = 0.32;
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  // Rounded shoulders collar
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.255, 24, 16), coatMat);
  shoulders.scale.set(1.18, 0.52, 0.86);
  shoulders.position.y = 0.62;
  shoulders.castShadow = true;
  group.add(shoulders);

  // 2. Customizable Apron bib + waist wrap + front pocket
  const apronBib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.08), apronMat);
  apronBib.position.set(0, 0.38, 0.21);
  apronBib.castShadow = true;
  group.add(apronBib);

  const apronWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.315, 0.26, 24, 1, false, -Math.PI * 0.65, Math.PI * 1.3), apronMat);
  apronWaist.position.y = 0.14;
  group.add(apronWaist);

  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.03), new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.apronColor).multiplyScalar(0.82),
    roughness: 0.8,
  }));
  pocket.position.set(0, 0.24, 0.255);
  group.add(pocket);

  // Brass chef coat buttons
  const btnGeo = new THREE.SphereGeometry(0.018, 10, 10);
  [-0.06, 0.06].forEach((bx) => {
    [0.48, 0.36].forEach((by) => {
      const btn = new THREE.Mesh(btnGeo, goldMat);
      btn.position.set(bx, by, 0.252);
      group.add(btn);
    });
  });

  // Festive collar bow tie
  const bowMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });
  const bowLeft = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.085, 8), bowMat);
  bowLeft.rotation.z = -Math.PI / 2;
  bowLeft.position.set(-0.04, 0.65, 0.21);
  const bowRight = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.085, 8), bowMat);
  bowRight.rotation.z = Math.PI / 2;
  bowRight.position.set(0.04, 0.65, 0.21);
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), goldMat);
  bowKnot.position.set(0, 0.65, 0.22);
  group.add(bowLeft, bowRight, bowKnot);

  // 3. Articulated Left & Right Arms
  const makeArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.31, 0.58, 0.02);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.34, 14), coatMat);
    sleeve.position.y = -0.16;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.045, 14), apronMat);
    cuff.position.y = -0.32;
    armPivot.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 14), skinMat);
    hand.position.y = -0.38;
    hand.castShadow = true;
    armPivot.add(hand);

    armPivot.rotation.z = side * 0.22;
    armPivot.rotation.x = -0.25;
    return armPivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  group.add(leftArm, rightArm);

  // 4. Head Group (Neck, Head, Facial features, Hair, Glasses, Festive Hat)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);
  group.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 0.12, 14), skinMat);
  neck.position.y = 0.02;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 28, 22), skinMat);
  head.scale.set(1.0, 1.05, 0.96);
  head.position.y = 0.24;
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  [-0.22, 0.22].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), skinMat);
    ear.position.set(ex, 0.23, -0.01);
    headGroup.add(ear);
  });

  // Expressive Eyes + glossy specular highlight
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.12, metalness: 0.1 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.082, 0.082].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), eyeMat);
    eye.position.set(ex, 0.265, 0.205);
    headGroup.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), glintMat);
    glint.position.set(ex + 0.01, 0.275, 0.228);
    headGroup.add(glint);
  });

  // Rosy warm cheeks
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf48c8c, roughness: 0.85, transparent: true, opacity: 0.55 });
  [-0.135, 0.135].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cheekMat);
    cheek.scale.set(1.1, 0.65, 0.5);
    cheek.position.set(cx, 0.21, 0.188);
    headGroup.add(cheek);
  });

  // Warm Smile (curved torus arc)
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.011, 8, 16, Math.PI * 0.8),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 }),
  );
  smile.position.set(0, 0.185, 0.208);
  smile.rotation.z = Math.PI * 1.1;
  headGroup.add(smile);

  // Optional Glasses
  if (config.hasGlasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.85 });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      transparent: true,
      opacity: 0.35,
    });
    [-0.085, 0.085].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.009, 10, 20), frameMat);
      rim.position.set(gx, 0.265, 0.225);
      headGroup.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), lensMat);
      lens.position.set(gx, 0.265, 0.225);
      headGroup.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), frameMat);
    bridge.position.set(0, 0.27, 0.225);
    headGroup.add(bridge);
  }

  // 5. Hair Styles
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.242, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 0.255, -0.015);
  headGroup.add(hairCap);

  if (config.hairStyle === 'curly') {
    for (let i = 0; i < 11; i++) {
      const a = (i / 10) * Math.PI * 1.4 - Math.PI * 0.7;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), hairMat);
      puff.position.set(Math.sin(a) * 0.23, 0.3 + (i % 2) * 0.04, -Math.cos(a) * 0.22);
      headGroup.add(puff);
    }
  } else if (config.hairStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), hairMat);
    bun.position.set(0, 0.36, -0.22);
    headGroup.add(bun);
    const scrunchy = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16), bowMat);
    scrunchy.position.set(0, 0.34, -0.18);
    scrunchy.rotation.x = Math.PI * 0.35;
    headGroup.add(scrunchy);
  } else if (config.hairStyle === 'bob') {
    [-0.21, 0.21].forEach((sx) => {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.18, 8, 12), hairMat);
      lock.position.set(sx, 0.16, -0.02);
      headGroup.add(lock);
    });
  } else {
    // Short neat fringe
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.08), hairMat);
    fringe.position.set(0, 0.37, 0.18);
    fringe.rotation.x = 0.2;
    headGroup.add(fringe);
  }

  // 6. Festive Hats
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.43, 0);
  headGroup.add(hatGroup);

  if (config.hatStyle === 'chef') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.11, 22), coatMat);
    band.position.y = 0.03;
    hatGroup.add(band);

    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.216, 0.216, 0.025, 22), bowMat);
    trim.position.y = -0.01;
    hatGroup.add(trim);

    // Pleated puff crown (5 overlapping domes)
    const crownCenter = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), coatMat);
    crownCenter.position.y = 0.18;
    hatGroup.add(crownCenter);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), coatMat);
      puff.position.set(Math.cos(angle) * 0.12, 0.16, Math.sin(angle) * 0.12);
      hatGroup.add(puff);
    }
  } else if (config.hatStyle === 'santa') {
    const velvetRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 });
    const furWhite = new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.92 });

    const furRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.055, 12, 24), furWhite);
    furRim.rotation.x = Math.PI / 2;
    furRim.position.y = 0.01;
    hatGroup.add(furRim);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.44, 22), velvetRed);
    cone.position.set(0.05, 0.22, -0.02);
    cone.rotation.z = -0.28;
    hatGroup.add(cone);

    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), furWhite);
    pom.position.set(0.16, 0.42, -0.02);
    hatGroup.add(pom);
  } else if (config.hatStyle === 'reindeer') {
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.65 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 10, 24, Math.PI), bowMat);
    band.position.y = -0.06;
    hatGroup.add(band);

    [-1, 1].forEach((side) => {
      const mainAntler = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.28, 10), antlerMat);
      mainAntler.position.set(side * 0.14, 0.16, 0);
      mainAntler.rotation.z = -side * 0.34;
      hatGroup.add(mainAntler);

      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.13, 8), antlerMat);
      branch.position.set(side * 0.19, 0.21, 0.02);
      branch.rotation.z = -side * 0.9;
      hatGroup.add(branch);
    });
  } else {
    // Golden Christmas Star Crown
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.022, 10, 24), goldMat);
    headband.rotation.x = Math.PI / 2;
    hatGroup.add(headband);

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.8,
    });
    const starOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
    starOct.position.set(0, 0.16, 0.14);
    starOct.scale.set(1, 1.2, 0.4);
    hatGroup.add(starOct);
  }

  // 7. Floating Nameplate Sprite
  let labelTex = createAvatarLabelTexture(config.name, score, isLocal, reaction);
  const spriteMat = new THREE.SpriteMaterial({
    map: labelTex,
    transparent: true,
    depthTest: false,
  });
  const labelSprite = new THREE.Sprite(spriteMat);
  labelSprite.position.set(0, 1.72, 0);
  labelSprite.scale.set(1.22, 0.38, 1);
  labelSprite.renderOrder = 20;
  group.add(labelSprite);

  const updateLabel = (newName: string, newScore: number, localFlag: boolean, newReaction?: string) => {
    const nextTex = createAvatarLabelTexture(newName, newScore, localFlag, newReaction);
    spriteMat.map = nextTex;
    spriteMat.needsUpdate = true;
    labelTex.dispose();
    labelTex = nextTex;
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    labelTex.dispose();
    spriteMat.dispose();
  };

  return {
    group,
    leftArm,
    rightArm,
    headGroup,
    labelSprite,
    celebrateTimer: 0,
    baseY: 0,
    updateLabel,
    dispose,
  };
}
