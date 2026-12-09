import * as THREE from 'three';

interface ActiveReticle {
  group: THREE.Group;
  diamondMat: THREE.LineBasicMaterial;
  scanMat: THREE.LineBasicMaterial;
  active: boolean;
  age: number;
  duration: number;
}

/**
 * Watch Dogs 2-inspired minimalist Swiss spatial vector overlay rendered
 * cleanly over the liquid obsidian water at staggered Z-depths.
 */
export class SpatialVectorLayer {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private readonly ambientRoot: THREE.Group;
  private readonly lineMaterial: THREE.LineBasicMaterial;
  private readonly accentMaterial: THREE.LineBasicMaterial;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly reticles: ActiveReticle[] = [];

  private readonly basePositions: Array<{ mesh: THREE.Object3D; baseY: number; zDepth: number }> = [];

  constructor(aspect: number) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, Math.max(aspect, 0.4), 0.1, 40);
    this.camera.position.set(0, 0, 10);

    this.ambientRoot = new THREE.Group();
    this.scene.add(this.ambientRoot);

    this.lineMaterial = new THREE.LineBasicMaterial({
      color: 0xefece6,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    });

    this.accentMaterial = new THREE.LineBasicMaterial({
      color: 0xff2e00,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    });

    this.buildAmbientMarks();
    this.buildReticlePool();
  }

  private buildAmbientMarks(): void {
    // 1. Subtle staggered crosshair ticks (+) & corner brackets (⌜ ⌟)
    const crossVerts: number[] = [];
    const bracketVerts: number[] = [];
    const datumVerts: number[] = [];

    const anchors = [
      { x: -5.4, y: 2.6, z: -2.5 },
      { x: 5.2, y: 2.1, z: -4.0 },
      { x: -4.2, y: -1.9, z: -5.5 },
      { x: 4.5, y: -2.4, z: -3.2 },
      { x: 0.0, y: 3.1, z: -7.5 },
      { x: -6.1, y: 0.3, z: -8.5 },
      { x: 5.8, y: -0.4, z: -6.5 },
      { x: -2.2, y: -3.0, z: -10.5 },
    ];

    anchors.forEach((pt, idx) => {
      const s = 0.22;
      if (idx % 3 === 0) {
        // Crosshair (+)
        crossVerts.push(pt.x - s, pt.y, pt.z, pt.x + s, pt.y, pt.z);
        crossVerts.push(pt.x, pt.y - s, pt.z, pt.x, pt.y + s, pt.z);
      } else if (idx % 3 === 1) {
        // Bracket corner (⌜)
        bracketVerts.push(pt.x, pt.y, pt.z, pt.x + s * 1.4, pt.y, pt.z);
        bracketVerts.push(pt.x, pt.y, pt.z, pt.x, pt.y - s * 1.4, pt.z);
      } else {
        // Dashed horizontal datum tick
        datumVerts.push(pt.x - s * 1.6, pt.y, pt.z, pt.x - s * 0.4, pt.y, pt.z);
        datumVerts.push(pt.x + s * 0.4, pt.y, pt.z, pt.x + s * 1.6, pt.y, pt.z);
      }
    });

    const addSegments = (verts: number[], mat: THREE.LineBasicMaterial, zDepth: number): void => {
      if (verts.length === 0) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      this.geometries.push(geo);
      const lines = new THREE.LineSegments(geo, mat);
      this.ambientRoot.add(lines);
      this.basePositions.push({ mesh: lines, baseY: 0, zDepth });
    };

    addSegments(crossVerts, this.lineMaterial, 3.0);
    addSegments(bracketVerts, this.lineMaterial, 5.0);
    addSegments(datumVerts, this.accentMaterial, 7.0);
  }

  private buildReticlePool(): void {
    const diamondGeo = new THREE.BufferGeometry();
    const d = 0.75;
    diamondGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          0, d, 0, d, 0, 0,
          d, 0, 0, 0, -d, 0,
          0, -d, 0, -d, 0, 0,
          -d, 0, 0, 0, d, 0,
        ],
        3
      )
    );
    this.geometries.push(diamondGeo);

    const scanGeo = new THREE.BufferGeometry();
    scanGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-2.8, 0, 0, -0.95, 0, 0, 0.95, 0, 0, 2.8, 0, 0], 3)
    );
    this.geometries.push(scanGeo);

    for (let i = 0; i < 4; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const diamondMat = new THREE.LineBasicMaterial({
        color: 0xff2e00,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const scanMat = new THREE.LineBasicMaterial({
        color: 0xefece6,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });

      const diamond = new THREE.LineSegments(diamondGeo, diamondMat);
      const scan = new THREE.LineSegments(scanGeo, scanMat);
      group.add(diamond, scan);
      this.scene.add(group);

      this.reticles.push({
        group,
        diamondMat,
        scanMat,
        active: false,
        age: 0,
        duration: 0.78,
      });
    }
  }

  public spawnPulse(uvX: number, uvY: number, isAccent = false): void {
    const slot = this.reticles.find((r) => !r.active) ?? this.reticles[0];
    if (!slot) return;

    const worldX = (uvX - 0.5) * 9.5 * this.camera.aspect;
    const worldY = (uvY - 0.5) * 9.5;

    slot.group.position.set(worldX, worldY, -1.2);
    slot.group.scale.setScalar(0.24);
    slot.group.visible = true;
    slot.diamondMat.color.setHex(isAccent ? 0xff2e00 : 0xefece6);
    slot.active = true;
    slot.age = 0;
  }

  public update(dt: number, scrollProgress: number, accentColor: THREE.Color): void {
    // Sync subtle scroll parallax across staggered vector depths
    const parallaxOffset = (scrollProgress - 0.5) * 2.2;
    this.basePositions.forEach((item) => {
      item.mesh.position.y = item.baseY + parallaxOffset * (item.zDepth * 0.22);
    });

    // Blend ambient highlight line subtly toward active section accent
    this.accentMaterial.color.lerpColors(new THREE.Color(0xff2e00), accentColor, 0.35);

    this.reticles.forEach((r) => {
      if (!r.active) return;
      r.age += dt;
      const t = Math.min(r.age / r.duration, 1);
      const easeOut = 1 - Math.pow(1 - t, 3);
      r.group.scale.setScalar(0.24 + easeOut * 1.55);

      const alpha = (1 - t) * 0.22;
      r.diamondMat.opacity = alpha;
      r.scanMat.opacity = alpha * 0.78;

      if (t >= 1) {
        r.active = false;
        r.group.visible = false;
      }
    });
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = Math.max(aspect, 0.4);
    this.camera.updateProjectionMatrix();
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.lineMaterial.dispose();
    this.accentMaterial.dispose();
    this.reticles.forEach((r) => {
      r.diamondMat.dispose();
      r.scanMat.dispose();
    });
  }
}
