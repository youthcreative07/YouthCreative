import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ADAT_STAGE_STYLE, type AdatStageStyle } from './AdatOrnamentLayer';
import type { AdatRegionKey } from '../types';

interface AdatThreeSceneProps {
  region: AdatRegionKey;
  accentColor: string;
  bgColor: string;
  isDark: boolean;
  embedded?: boolean;
  /** Mutable ref (0..1) so scrolling never tears down or re-renders WebGL */
  scrollProgressRef: React.MutableRefObject<number>;
  className?: string;
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const info = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(info);
  } catch {
    return false;
  }
}

function createBrushedMetalTexture(baseHex: string, isDark: boolean): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = new THREE.Color(baseHex);
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, size, size);

    // Subtle brushed grain + embossed sheen lines for tactile gold/brass feel
    for (let i = 0; i < 240; i++) {
      const y = (i / 240) * size;
      const alpha = (0.03 + Math.sin(i * 0.7) * 0.025) * (isDark ? 1.2 : 0.85);
      ctx.fillStyle = i % 2 === 0 ? `rgba(255,248,225,${alpha})` : `rgba(20,12,4,${alpha * 0.9})`;
      ctx.fillRect(0, y, size, 1.2);
    }
    // Delicate hammered micro-stipple
    for (let i = 0; i < 420; i++) {
      const x = ((i * 73) % size);
      const y = ((i * 137) % size);
      const rad = 1.5 + (i % 4) * 0.9;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, 'rgba(255,250,235,0.06)');
      grad.addColorStop(1, 'rgba(255,250,235,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  return texture;
}

interface BuiltMaterials {
  gold: THREE.MeshPhysicalMaterial;
  antiqueGold: THREE.MeshStandardMaterial;
  darkBronze: THREE.MeshStandardMaterial;
  pearl: THREE.MeshPhysicalMaterial;
  glowCore: THREE.MeshStandardMaterial;
}

function buildGununganGroup(mats: BuiltMaterials): THREE.Group {
  const g = new THREE.Group();

  // Outer carved Gunungan / Kayon leaf silhouette
  const outer = new THREE.Shape();
  outer.moveTo(0, 2.05);
  outer.bezierCurveTo(0.32, 1.45, 1.12, 0.9, 1.32, -0.15);
  outer.bezierCurveTo(1.42, -0.78, 1.05, -1.25, 0.56, -1.32);
  outer.lineTo(-0.56, -1.32);
  outer.bezierCurveTo(-1.05, -1.25, -1.42, -0.78, -1.32, -0.15);
  outer.bezierCurveTo(-1.12, 0.9, -0.32, 1.45, 0, 2.05);

  const innerHole = new THREE.Path();
  innerHole.moveTo(0, 1.42);
  innerHole.bezierCurveTo(0.2, 0.98, 0.72, 0.56, 0.82, -0.16);
  innerHole.bezierCurveTo(0.86, -0.58, 0.62, -0.88, 0.34, -0.94);
  innerHole.lineTo(-0.34, -0.94);
  innerHole.bezierCurveTo(-0.62, -0.88, -0.86, -0.58, -0.82, -0.16);
  innerHole.bezierCurveTo(-0.72, 0.56, -0.2, 0.98, 0, 1.42);
  outer.holes.push(innerHole);

  const outerGeo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 24,
  });
  outerGeo.center();
  const outerMesh = new THREE.Mesh(outerGeo, mats.gold);
  g.add(outerMesh);

  // Recessed bronze backing lattice plate
  const innerPlate = new THREE.Shape();
  innerPlate.moveTo(0, 1.15);
  innerPlate.bezierCurveTo(0.18, 0.78, 0.54, 0.42, 0.62, -0.16);
  innerPlate.bezierCurveTo(0.66, -0.5, 0.44, -0.74, 0.24, -0.8);
  innerPlate.lineTo(-0.24, -0.8);
  innerPlate.bezierCurveTo(-0.44, -0.74, -0.66, -0.5, -0.62, -0.16);
  innerPlate.bezierCurveTo(-0.54, 0.42, -0.18, 0.78, 0, 1.15);
  const plateGeo = new THREE.ExtrudeGeometry(innerPlate, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 18,
  });
  plateGeo.center();
  const plateMesh = new THREE.Mesh(plateGeo, mats.darkBronze);
  plateMesh.position.z = -0.02;
  plateMesh.position.y = -0.08;
  g.add(plateMesh);

  // Central Tree-of-Life spine + branching twigs
  const trunkGeo = new THREE.CylinderGeometry(0.032, 0.055, 1.65, 12);
  const trunk = new THREE.Mesh(trunkGeo, mats.gold);
  trunk.position.set(0, -0.1, 0.08);
  g.add(trunk);

  for (let i = 0; i < 3; i++) {
    const y = -0.4 + i * 0.42;
    const len = 0.58 - i * 0.14;
    for (const dir of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, y, 0.09),
        new THREE.Vector3(dir * len * 0.55, y + 0.18, 0.11),
        new THREE.Vector3(dir * len, y + 0.34, 0.08),
      ]);
      const branch = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.022, 8, false), mats.gold);
      g.add(branch);

      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), mats.pearl);
      bud.position.set(dir * len, y + 0.34, 0.09);
      g.add(bud);
    }
  }

  // Luminous top jewel diamond
  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.glowCore);
  jewel.position.set(0, 1.0, 0.12);
  jewel.scale.set(0.8, 1.35, 0.7);
  g.add(jewel);

  // Stepped palace pedestal base
  const ped1 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 0.34), mats.antiqueGold);
  ped1.position.set(0, -1.36, 0);
  g.add(ped1);
  const ped2 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.44), mats.darkBronze);
  ped2.position.set(0, -1.5, 0);
  g.add(ped2);

  return g;
}

function buildSigerGroup(mats: BuiltMaterials): THREE.Group {
  const g = new THREE.Group();

  // Arched brow band (half torus)
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.09, 16, 48, Math.PI),
    mats.antiqueGold
  );
  band.position.y = -0.58;
  g.add(band);

  // Inner pearl brow line
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), mats.pearl);
    bead.position.set(Math.cos(a) * 1.24, -0.58 + Math.sin(a) * 1.24, 0.09);
    g.add(bead);
  }

  // 7 graduated sculpted Siger flame crests
  const heights = [0.68, 0.92, 1.22, 1.56, 1.22, 0.92, 0.68];
  const angles = [0.16, 0.42, 0.68, Math.PI / 2, Math.PI - 0.68, Math.PI - 0.42, Math.PI - 0.16];
  heights.forEach((h, idx) => {
    const a = angles[idx];
    const peakShape = new THREE.Shape();
    const w = idx === 3 ? 0.24 : 0.17;
    peakShape.moveTo(0, h);
    peakShape.quadraticCurveTo(w * 0.95, h * 0.42, w, 0);
    peakShape.lineTo(-w, 0);
    peakShape.quadraticCurveTo(-w * 0.95, h * 0.42, 0, h);

    const geo = new THREE.ExtrudeGeometry(peakShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -0.045);
    const mesh = new THREE.Mesh(geo, idx === 3 ? mats.gold : mats.antiqueGold);
    mesh.position.set(Math.cos(a) * 1.05, -0.58 + Math.sin(a) * 1.05, 0);
    mesh.rotation.z = a - Math.PI / 2;
    g.add(mesh);

    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(idx === 3 ? 0.12 : 0.07, 0), mats.glowCore);
    tip.position.set(
      Math.cos(a) * (1.05 + h + 0.06),
      -0.58 + Math.sin(a) * (1.05 + h + 0.06),
      0.04
    );
    g.add(tip);
  });

  // Hanging jasmine / ronce melati drop strands beneath sides
  for (const side of [-1, 1]) {
    for (let s = 0; s < 3; s++) {
      const x = side * (0.98 + s * 0.22);
      const count = 4 + (2 - s);
      for (let d = 0; d < count; d++) {
        const pearl = new THREE.Mesh(
          new THREE.SphereGeometry(0.055 - d * 0.004, 12, 12),
          mats.pearl
        );
        pearl.position.set(x, -0.68 - d * 0.19, 0.06 * (s % 2 === 0 ? 1 : -1));
        g.add(pearl);
      }
    }
  }

  return g;
}

function buildAtapMegahGroup(mats: BuiltMaterials): THREE.Group {
  const g = new THREE.Group();

  // Iconic sweeping upward-horned Rumah Gadang / Tongkonan roof silhouette
  const roof = new THREE.Shape();
  roof.moveTo(0, 0.58);
  roof.bezierCurveTo(0.45, 0.56, 1.38, 0.92, 1.98, 1.66);
  roof.bezierCurveTo(1.75, 0.72, 1.48, 0.08, 1.56, -0.45);
  roof.lineTo(-1.56, -0.45);
  roof.bezierCurveTo(-1.48, 0.08, -1.75, 0.72, -1.98, 1.66);
  roof.bezierCurveTo(-1.38, 0.92, -0.45, 0.56, 0, 0.58);

  const roofGeo = new THREE.ExtrudeGeometry(roof, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 24,
  });
  roofGeo.center();
  const roofMesh = new THREE.Mesh(roofGeo, mats.gold);
  roofMesh.position.y = 0.5;
  g.add(roofMesh);

  // Inner dark bronze recessed roof saddle
  const saddle = new THREE.Shape();
  saddle.moveTo(0, 0.3);
  saddle.bezierCurveTo(0.4, 0.28, 1.02, 0.55, 1.32, 0.98);
  saddle.bezierCurveTo(1.18, 0.35, 1.05, -0.05, 1.08, -0.32);
  saddle.lineTo(-1.08, -0.32);
  saddle.bezierCurveTo(-1.05, -0.05, -1.18, 0.35, -1.32, 0.98);
  saddle.bezierCurveTo(-1.02, 0.55, -0.4, 0.28, 0, 0.3);
  const saddleGeo = new THREE.ExtrudeGeometry(saddle, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 18,
  });
  saddleGeo.center();
  const saddleMesh = new THREE.Mesh(saddleGeo, mats.darkBronze);
  saddleMesh.position.set(0, 0.34, 0.02);
  g.add(saddleMesh);

  // Secondary lower twin gonjong ridge horns
  const hornGeo = new THREE.ConeGeometry(0.11, 0.65, 6);
  for (const dir of [-1, 1]) {
    const horn = new THREE.Mesh(hornGeo, mats.antiqueGold);
    horn.position.set(dir * 0.72, 1.05, 0.1);
    horn.rotation.z = -dir * 0.48;
    g.add(horn);
  }

  // Carved horizontal fascia beams
  const beam1 = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.4), mats.antiqueGold);
  beam1.position.set(0, -0.36, 0.04);
  g.add(beam1);
  const beam2 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.11, 0.32), mats.gold);
  beam2.position.set(0, -0.58, 0.06);
  g.add(beam2);

  // 4 carved pillars below
  for (const x of [-0.95, -0.34, 0.34, 0.95]) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.072, 0.85, 10),
      mats.darkBronze
    );
    pillar.position.set(x, -1.04, 0.04);
    g.add(pillar);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.08, 10), mats.gold);
    cap.position.set(x, -0.64, 0.04);
    g.add(cap);
  }

  // Central ridge crest gem
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.glowCore);
  gem.position.set(0, 0.65, 0.28);
  g.add(gem);

  return g;
}

function buildLotusMandalaGroup(mats: BuiltMaterials): THREE.Group {
  const g = new THREE.Group();

  const createPetalGeo = (width: number, height: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(width, height * 0.28, width * 0.92, height * 0.78, 0, height);
    shape.bezierCurveTo(-width * 0.92, height * 0.78, -width, height * 0.28, 0, 0);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 16,
    });
    geo.translate(0, 0, -0.0225);
    return geo;
  };

  // Outer 12-petal gilded Padma ring
  const outerPetalGeo = createPetalGeo(0.28, 1.38);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(outerPetalGeo, mats.antiqueGold);
    petal.rotation.z = angle;
    petal.rotation.x = 0.22;
    g.add(petal);
  }

  // Inner 8-petal luminous counter-ring
  const innerRing = new THREE.Group();
  innerRing.name = 'innerRing';
  const innerPetalGeo = createPetalGeo(0.24, 0.92);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const petal = new THREE.Mesh(innerPetalGeo, mats.gold);
    petal.rotation.z = angle;
    petal.position.z = 0.14;
    petal.rotation.x = 0.1;
    innerRing.add(petal);
  }
  g.add(innerRing);

  // Sacred double concentric mandala rings
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.045, 16, 64), mats.gold);
  ring1.position.z = -0.14;
  g.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.035, 12, 48), mats.darkBronze);
  ring2.position.z = 0.04;
  g.add(ring2);

  // Central pearl & glowing golden seed core
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), mats.glowCore);
  core.position.z = 0.28;
  g.add(core);

  return g;
}

function buildTenunGeometrisGroup(mats: BuiltMaterials): THREE.Group {
  const g = new THREE.Group();

  const makeDiamondFrame = (radius: number, thick: number, depth: number) => {
    const s = new THREE.Shape();
    s.moveTo(0, radius);
    s.lineTo(radius, 0);
    s.lineTo(0, -radius);
    s.lineTo(-radius, 0);
    s.closePath();

    const hole = new THREE.Path();
    const ir = radius - thick;
    hole.moveTo(0, ir);
    hole.lineTo(ir, 0);
    hole.lineTo(0, -ir);
    hole.lineTo(-ir, 0);
    hole.closePath();
    s.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  };

  // Stepped Songket/Ikat diamond relief layers
  const outer = new THREE.Mesh(makeDiamondFrame(1.62, 0.24, 0.14), mats.gold);
  g.add(outer);

  const mid = new THREE.Mesh(makeDiamondFrame(1.18, 0.18, 0.16), mats.darkBronze);
  mid.rotation.z = Math.PI / 4;
  mid.position.z = 0.12;
  mid.name = 'midFrame';
  g.add(mid);

  const inner = new THREE.Mesh(makeDiamondFrame(0.84, 0.16, 0.16), mats.antiqueGold);
  inner.position.z = 0.24;
  g.add(inner);

  // Corner brass studs
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.pearl);
    stud.position.set(Math.cos(a) * 1.48, Math.sin(a) * 1.48, 0.14);
    g.add(stud);
  }

  // Faceted radiant center gem
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mats.glowCore);
  gem.position.z = 0.34;
  g.add(gem);

  return g;
}

function buildPhinisiGroup(mats: BuiltMaterials): THREE.Group {
  const g = new THREE.Group();

  // Sleek carved Phinisi hull silhouette
  const hull = new THREE.Shape();
  hull.moveTo(-1.52, -0.35);
  hull.quadraticCurveTo(-0.85, -0.95, 0, -0.95);
  hull.quadraticCurveTo(0.95, -0.95, 1.58, -0.22);
  hull.quadraticCurveTo(0.85, -0.58, 0, -0.58);
  hull.quadraticCurveTo(-0.85, -0.58, -1.52, -0.35);

  const hullGeo = new THREE.ExtrudeGeometry(hull, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 20,
  });
  hullGeo.center();
  const hullMesh = new THREE.Mesh(hullGeo, mats.darkBronze);
  hullMesh.position.y = -0.78;
  g.add(hullMesh);

  // Twin masts
  const mainMast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.042, 2.25, 10), mats.antiqueGold);
  mainMast.position.set(-0.22, 0.32, 0);
  g.add(mainMast);

  const mizzenMast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.034, 1.72, 10), mats.antiqueGold);
  mizzenMast.position.set(0.56, 0.05, 0);
  g.add(mizzenMast);

  // Bowsprit spar
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, 1.25, 8), mats.gold);
  bow.position.set(1.52, -0.05, 0);
  bow.rotation.z = -1.08;
  g.add(bow);

  // Billowing curved main sail
  const sail1 = new THREE.Shape();
  sail1.moveTo(-0.18, 1.38);
  sail1.quadraticCurveTo(0.32, 0.65, 0.42, -0.36);
  sail1.lineTo(-0.18, -0.36);
  sail1.closePath();
  const sail1Geo = new THREE.ExtrudeGeometry(sail1, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  sail1Geo.translate(0, 0, -0.0225);
  const sail1Mesh = new THREE.Mesh(sail1Geo, mats.gold);
  sail1Mesh.position.set(0, 0, 0.04);
  sail1Mesh.rotation.y = 0.22;
  g.add(sail1Mesh);

  // Fore jib sail
  const sail2 = new THREE.Shape();
  sail2.moveTo(0.58, 0.88);
  sail2.quadraticCurveTo(1.12, 0.32, 1.24, -0.3);
  sail2.lineTo(0.58, -0.3);
  sail2.closePath();
  const sail2Geo = new THREE.ExtrudeGeometry(sail2, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  sail2Geo.translate(0, 0, -0.02);
  const sail2Mesh = new THREE.Mesh(sail2Geo, mats.pearl);
  sail2Mesh.position.set(0, 0, 0.08);
  sail2Mesh.rotation.y = 0.28;
  g.add(sail2Mesh);

  // Aft sail
  const sail3 = new THREE.Shape();
  sail3.moveTo(-0.26, 0.96);
  sail3.quadraticCurveTo(-0.92, 0.45, -1.02, -0.32);
  sail3.lineTo(-0.26, -0.32);
  sail3.closePath();
  const sail3Geo = new THREE.ExtrudeGeometry(sail3, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  sail3Geo.translate(0, 0, -0.02);
  const sail3Mesh = new THREE.Mesh(sail3Geo, mats.antiqueGold);
  sail3Mesh.position.set(0, 0, -0.04);
  sail3Mesh.rotation.y = 0.16;
  g.add(sail3Mesh);

  // Subtle brass compass horizon ring below keel
  const waveRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.03, 12, 64),
    mats.gold
  );
  waveRing.rotation.x = Math.PI / 2 - 0.18;
  waveRing.position.y = -1.16;
  g.add(waveRing);

  return g;
}

function buildRimbaSayapGroup(mats: BuiltMaterials): THREE.Group {
  const g = new THREE.Group();

  // Layered mirrored Enggang / Cenderawasih golden wing feathers
  const makeFeather = (len: number, width: number) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(width, len * 0.28, width * 0.65, len * 0.82, 0, len);
    s.bezierCurveTo(-width * 0.35, len * 0.72, -width * 0.42, len * 0.24, 0, 0);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 16,
    });
    geo.translate(0, 0, -0.0225);
    return geo;
  };

  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.name = side < 0 ? 'wingLeft' : 'wingRight';
    const lengths = [1.85, 1.56, 1.28, 1.0, 0.74];
    lengths.forEach((len, idx) => {
      const fGeo = makeFeather(len, 0.22 - idx * 0.018);
      const mesh = new THREE.Mesh(
        fGeo,
        idx % 2 === 0 ? mats.gold : mats.antiqueGold
      );
      mesh.position.set(side * 0.28, -0.18 + idx * -0.08, -idx * 0.05);
      mesh.rotation.z = side * (-0.98 - idx * 0.28);
      if (side < 0) mesh.scale.x = -1;
      wing.add(mesh);
    });
    g.add(wing);
  }

  // Carved tribal shield medallion center
  const shield = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mats.darkBronze);
  shield.scale.set(0.85, 1.25, 0.55);
  shield.position.z = 0.06;
  g.add(shield);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.glowCore);
  core.scale.set(0.8, 1.2, 0.7);
  core.position.z = 0.24;
  g.add(core);

  return g;
}

function buildCulturalSculpture(style: AdatStageStyle, mats: BuiltMaterials): THREE.Group {
  switch (style) {
    case 'melati-siger':
      return buildSigerGroup(mats);
    case 'atap-megah':
      return buildAtapMegahGroup(mats);
    case 'pura-mandala':
      return buildLotusMandalaGroup(mats);
    case 'tenun-geometris':
      return buildTenunGeometrisGroup(mats);
    case 'pelayaran-pesisir':
      return buildPhinisiGroup(mats);
    case 'rimba-sayap':
      return buildRimbaSayapGroup(mats);
    case 'keraton-gunungan':
    default:
      return buildGununganGroup(mats);
  }
}

export const AdatThreeScene: React.FC<AdatThreeSceneProps> = ({
  region,
  accentColor,
  bgColor,
  isDark,
  embedded = false,
  scrollProgressRef,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    let width = Math.max(1, container.clientWidth);
    let height = Math.max(1, container.clientHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareGl(gl);
    const gl2 =
      typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext
        ? gl
        : null;

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.18 : 1.02;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(new THREE.Color(bgColor), 0.068);

    // IBL on every device so gold/brass sculptures reflect warmly instead of going dark
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 0.25, embedded ? 8.2 : 7.4);

    // Warm key + cool opposite hemisphere fill + subtle back rim
    const keyLight = new THREE.DirectionalLight('#FFF1D0', isDark ? 2.8 : 2.2);
    keyLight.position.set(4.5, 5.2, 5.5);
    scene.add(keyLight);

    const hemi = new THREE.HemisphereLight(
      isDark ? '#7FA2C8' : '#E8EEF5',
      isDark ? '#3B2814' : '#7A6248',
      isDark ? 1.05 : 1.35
    );
    scene.add(hemi);

    const rimLight = new THREE.PointLight(new THREE.Color(accentColor), isDark ? 4.5 : 2.4, 18, 1.5);
    rimLight.position.set(-3.2, -1.5, -2.5);
    scene.add(rimLight);

    const accent = new THREE.Color(accentColor);
    const darkerBronze = accent.clone().multiplyScalar(0.32).lerp(new THREE.Color('#2B1D12'), 0.42);
    const antiqueColor = accent.clone().lerp(new THREE.Color('#D4A657'), 0.35);

    const metalTex = createBrushedMetalTexture(accentColor, isDark);

    const mats: BuiltMaterials = {
      gold: new THREE.MeshPhysicalMaterial({
        color: accent,
        map: metalTex,
        metalness: 0.88,
        roughness: 0.24,
        clearcoat: 0.45,
        clearcoatRoughness: 0.22,
        envMapIntensity: isDark ? 1.35 : 1.05,
      }),
      antiqueGold: new THREE.MeshStandardMaterial({
        color: antiqueColor,
        map: metalTex,
        metalness: 0.82,
        roughness: 0.34,
        envMapIntensity: 1.15,
      }),
      darkBronze: new THREE.MeshStandardMaterial({
        color: darkerBronze,
        metalness: 0.72,
        roughness: 0.44,
        envMapIntensity: 0.9,
      }),
      pearl: new THREE.MeshPhysicalMaterial({
        color: '#FAF3E4',
        metalness: 0.08,
        roughness: 0.18,
        clearcoat: 0.8,
        clearcoatRoughness: 0.1,
      }),
      glowCore: new THREE.MeshStandardMaterial({
        color: '#FFF3CC',
        emissive: accent,
        emissiveIntensity: isDark ? 0.9 : 0.45,
        metalness: 0.5,
        roughness: 0.18,
      }),
    };

    const style = ADAT_STAGE_STYLE[region];
    const heroGroup = buildCulturalSculpture(style, mats);
    heroGroup.position.set(0, embedded ? 1.05 : 1.28, -0.8);
    const baseScale = embedded ? 0.76 : 0.92;
    heroGroup.scale.setScalar(baseScale);
    scene.add(heroGroup);

    // Instanced floating 3D golden leaf/petal facets drifting softly in depth
    const particleCount = 44;
    const petalGeo = new THREE.OctahedronGeometry(0.065, 0);
    petalGeo.scale(1.15, 0.45, 0.9);
    const petalMat = new THREE.MeshStandardMaterial({
      color: accent,
      metalness: 0.86,
      roughness: 0.28,
      emissive: accent,
      emissiveIntensity: isDark ? 0.28 : 0.08,
    });
    const particles = new THREE.InstancedMesh(petalGeo, petalMat, particleCount);
    particles.frustumCulled = false;

    const pData = Array.from({ length: particleCount }, (_, i) => {
      const seed = (i + 1) * 1.6180339;
      return {
        x: ((Math.sin(seed * 13.7) * 0.5) * 8.6),
        y: ((i / particleCount) * 8.2) - 4.1,
        z: -3.2 + (Math.cos(seed * 7.3) * 0.5 + 0.5) * 4.2,
        speed: 0.12 + ((i * 19) % 10) * 0.018,
        drift: 0.35 + ((i * 13) % 7) * 0.08,
        phase: seed * 4.1,
        scale: 0.55 + ((i * 7) % 10) * 0.09,
      };
    });
    scene.add(particles);

    // Pointer parallax state (damped inside loop)
    let pointerX = 0;
    let pointerY = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      width = Math.max(1, Math.round(entry.contentRect.width));
      height = Math.max(1, Math.round(entry.contentRect.height));
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    });
    resizeObserver.observe(container);

    // Pre-allocated math helpers (zero allocations in frame loop)
    const dummy = new THREE.Object3D();
    let smoothedScroll = scrollProgressRef.current;
    let smoothPx = 0;
    let smoothPy = 0;
    let disposed = false;
    let rafId = 0;
    let pauseTimer = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const innerRing = heroGroup.getObjectByName('innerRing');
    const midFrame = heroGroup.getObjectByName('midFrame');
    const wingLeft = heroGroup.getObjectByName('wingLeft');
    const wingRight = heroGroup.getObjectByName('wingRight');

    const renderFrame = (dt: number) => {
      elapsed += dt;
      smoothedScroll = THREE.MathUtils.damp(smoothedScroll, scrollProgressRef.current, 3.6, dt);
      smoothPx = THREE.MathUtils.damp(smoothPx, pointerX, 3.2, dt);
      smoothPy = THREE.MathUtils.damp(smoothPy, pointerY, 3.2, dt);

      // Gentle serene cultural centerpiece motion
      const swayAmp = style === 'pelayaran-pesisir' ? 0.24 : 0.19;
      heroGroup.rotation.y = Math.sin(elapsed * 0.42) * swayAmp + smoothPx * 0.28 + smoothedScroll * Math.PI * 0.35;
      heroGroup.rotation.x = Math.sin(elapsed * 0.31) * 0.06 - smoothPy * 0.14;
      heroGroup.position.y =
        (embedded ? 1.05 : 1.28) +
        Math.sin(elapsed * 0.72) * 0.09 -
        smoothedScroll * 0.85;
      heroGroup.position.z = -0.8 - smoothedScroll * 2.2;

      const sFactor = THREE.MathUtils.lerp(baseScale, baseScale * 0.74, smoothedScroll);
      heroGroup.scale.setScalar(sFactor);

      // Signature secondary articulated motion per family
      if (innerRing) innerRing.rotation.z = -elapsed * 0.18;
      if (midFrame) midFrame.rotation.z = Math.PI / 4 + Math.sin(elapsed * 0.45) * 0.18;
      if (wingLeft && wingRight) {
        const beat = Math.sin(elapsed * 1.15) * 0.08;
        wingLeft.rotation.y = beat;
        wingRight.rotation.y = -beat;
      }

      // Soft warm rim pulse
      rimLight.intensity = (isDark ? 4.4 : 2.3) + Math.sin(elapsed * 1.3) * 0.65;

      // Update floating instanced 3D golden leaf/petal motes
      for (let i = 0; i < particleCount; i++) {
        const d = pData[i];
        const y = (((d.y + elapsed * d.speed + 4.1) % 8.2) + 8.2) % 8.2 - 4.1;
        const x = d.x + Math.sin(elapsed * d.drift + d.phase) * 0.45 + smoothPx * 0.25;
        dummy.position.set(x, y, d.z);
        dummy.rotation.set(
          elapsed * 0.45 + d.phase,
          elapsed * 0.65 + d.phase * 0.7,
          elapsed * 0.32
        );
        dummy.scale.setScalar(d.scale);
        dummy.updateMatrix();
        particles.setMatrixAt(i, dummy.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;

      camera.position.x = smoothPx * 0.35;
      camera.position.y = 0.25 - smoothPy * 0.18;
      camera.lookAt(0, heroGroup.position.y * 0.45, -0.8);

      renderer.render(scene, camera);
    };

    const afterDraw = (next: () => void) => {
      if (!isSoftwareGl || !gl2) {
        rafId = window.requestAnimationFrame(next);
        return;
      }
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      if (!sync) {
        pauseTimer = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(next);
        }, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl2.deleteSync(sync);
          return;
        }
        const status = gl2.clientWaitSync(sync, 0, 0);
        if (status === gl2.TIMEOUT_EXPIRED) {
          pauseTimer = window.setTimeout(poll, 16);
          return;
        }
        gl2.deleteSync(sync);
        pauseTimer = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(next);
        }, 80);
      };
      poll();
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      renderFrame(dt);
      afterDraw(tick);
    };

    // Initial render immediately so frame 0 is always crisp
    renderFrame(0.016);
    if (!prefersReduced) {
      afterDraw(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(pauseTimer);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      metalTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [region, accentColor, bgColor, isDark, embedded, scrollProgressRef]);

  return (
    <div
      ref={mountRef}
      className={`pointer-events-none select-none overflow-hidden ${className}`}
      aria-hidden="true"
    />
  );
};
