import * as THREE from 'three';
import fluidVert from './shaders/fluid.vert.glsl?raw';
import fluidSimFrag from './shaders/fluidSim.frag.glsl?raw';
import fluidDisplayFrag from './shaders/fluidDisplay.frag.glsl?raw';
import { SpatialVectorLayer } from './SpatialVectorLayer';

const FIXED_SIM_STEP_SEC = 1 / 60;
const STARTUP_GRACE_MS = 500;
const IMPULSE_COOLDOWN_MS = 450;

export class FluidStage {
  public readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera: THREE.OrthographicCamera;
  private readonly quadGeo: THREE.PlaneGeometry;

  private readonly simScene: THREE.Scene;
  private readonly simMaterial: THREE.ShaderMaterial;
  private readonly displayScene: THREE.Scene;
  private readonly displayMaterial: THREE.ShaderMaterial;
  private readonly vectorLayer: SpatialVectorLayer;

  private rtA: THREE.WebGLRenderTarget | null = null;
  private rtB: THREE.WebGLRenderTarget | null = null;
  private useFbo = false;

  private readonly simSize: number;
  private readonly mouseUv = new THREE.Vector2(0.5, 0.5);
  private readonly prevMouseUv = new THREE.Vector2(0.5, 0.5);
  private readonly fallbackRippleUv = new THREE.Vector2(0.5, 0.5);
  private fallbackRippleAge = 99;

  private pendingImpulse = 0;
  private pendingSectionPulse = 0;
  private sliceImpulse = 0;
  private lastSectionPulseAt = 0;
  private lastScrollSliceAt = 0;
  private lastReticleAt = 0;
  private simAccumulator = 0;

  private zoomPulse = 0;
  private smoothedScrollVel = 0;
  private scrollProgress = 0;
  private scrollDir = 1;

  public readonly themeState = {
    bgR: 7 / 255,
    bgG: 7 / 255,
    bgB: 9 / 255,
    accR: 239 / 255,
    accG: 236 / 255,
    accB: 230 / 255,
  };

  private readonly startTime = performance.now();
  private lastFrameMs = performance.now();
  private contextLost = false;
  private isDisposed = false;

  private readonly onResizeBound: () => void;
  private readonly onPointerMoveBound: (e: PointerEvent) => void;
  private readonly onTouchStartBound: (e: TouchEvent) => void;
  private readonly onTouchMoveBound: (e: TouchEvent) => void;
  private readonly onContextLostBound: (e: Event) => void;
  private readonly onContextRestoredBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const isCompact = window.innerWidth < 768;
    this.simSize = 256;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.autoClear = false;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCompact ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, Math.max(window.innerHeight, 1), false);
    this.renderer.setClearColor(0x070709, 1);

    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    this.initFboPair();

    const texel = new THREE.Vector2(1 / this.simSize, 1 / this.simSize);
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);

    this.simScene = new THREE.Scene();
    this.simMaterial = new THREE.ShaderMaterial({
      vertexShader: fluidVert,
      fragmentShader: fluidSimFrag,
      uniforms: {
        uPrevTex: { value: this.rtA?.texture ?? null },
        uTexel: { value: texel },
        uMouseUv: { value: this.mouseUv },
        uAspect: { value: aspect },
        uImpulseStrength: { value: 0 },
        uImpulseRadius: { value: 0.055 },
        uScrollVelocity: { value: 0 },
        uScrollDir: { value: 1 },
        uSectionPulse: { value: 0 },
        uTime: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.simScene.add(new THREE.Mesh(this.quadGeo, this.simMaterial));

    this.displayScene = new THREE.Scene();
    this.displayMaterial = new THREE.ShaderMaterial({
      vertexShader: fluidVert,
      fragmentShader: fluidDisplayFrag,
      uniforms: {
        uHeightTex: { value: this.rtB?.texture ?? null },
        uTexel: { value: texel },
        uTime: { value: 0 },
        uAspect: { value: aspect },
        uZoomPulse: { value: 0 },
        uScrollVelocity: { value: 0 },
        uCompact: { value: isCompact ? 1 : 0 },
        uSliceImpulse: { value: 0 },
        uAnalyticalOnly: { value: this.useFbo ? 0 : 1 },
        uFallbackRippleUv: { value: this.fallbackRippleUv },
        uFallbackRippleAge: { value: this.fallbackRippleAge },
        uBgTint: { value: new THREE.Color(this.themeState.bgR, this.themeState.bgG, this.themeState.bgB) },
        uAccentColor: { value: new THREE.Color(this.themeState.accR, this.themeState.accG, this.themeState.accB) },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.displayScene.add(new THREE.Mesh(this.quadGeo, this.displayMaterial));

    this.vectorLayer = new SpatialVectorLayer(aspect);

    this.onResizeBound = this.handleResize.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onTouchStartBound = this.handleTouchStart.bind(this);
    this.onTouchMoveBound = this.handleTouchMove.bind(this);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.onContextRestoredBound = () => {
      this.contextLost = false;
      this.clearRenderTargets();
      this.lastFrameMs = performance.now();
      this.simAccumulator = 0;
    };

    window.addEventListener('resize', this.onResizeBound, { passive: true });
    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    window.addEventListener('touchstart', this.onTouchStartBound, { passive: true });
    window.addEventListener('touchmove', this.onTouchMoveBound, { passive: true });
    this.canvas.addEventListener('webglcontextlost', this.onContextLostBound);
    this.canvas.addEventListener('webglcontextrestored', this.onContextRestoredBound);
  }

  private isFloatTargetSupported(type: THREE.TextureDataType): boolean {
    const gl = this.renderer.getContext();
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    if (isWebGL2) {
      if (!gl.getExtension('EXT_color_buffer_float')) {
        if (type === THREE.HalfFloatType && !gl.getExtension('EXT_color_buffer_half_float')) {
          return false;
        }
        if (type === THREE.FloatType) return false;
      }
    } else {
      if (type === THREE.HalfFloatType) {
        if (!gl.getExtension('OES_texture_half_float')) return false;
        gl.getExtension('OES_texture_half_float_linear');
      } else if (type === THREE.FloatType) {
        if (!gl.getExtension('OES_texture_float')) return false;
        gl.getExtension('OES_texture_float_linear');
      }
    }

    const probe = new THREE.WebGLRenderTarget(16, 16, {
      type,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this.renderer.setRenderTarget(probe);
    const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    this.renderer.setRenderTarget(null);
    probe.dispose();
    return complete;
  }

  private initFboPair(): void {
    const candidates: THREE.TextureDataType[] = [THREE.HalfFloatType, THREE.FloatType];
    const supportedType = candidates.find((t) => this.isFloatTargetSupported(t));

    if (!supportedType) {
      // Never run ping-pong wave equation on UnsignedByteType (causes white/black strobing)
      this.useFbo = false;
      this.rtA = null;
      this.rtB = null;
      return;
    }

    const rtOptions: THREE.RenderTargetOptions = {
      type: supportedType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.rtA = new THREE.WebGLRenderTarget(this.simSize, this.simSize, rtOptions);
    this.rtB = new THREE.WebGLRenderTarget(this.simSize, this.simSize, rtOptions);
    this.useFbo = true;
    this.clearRenderTargets();
  }

  private clearRenderTargets(): void {
    if (!this.rtA || !this.rtB) return;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setRenderTarget(this.rtA);
    this.renderer.clear(true, false, false);
    this.renderer.setRenderTarget(this.rtB);
    this.renderer.clear(true, false, false);
    this.renderer.setRenderTarget(null);
    this.renderer.setClearColor(0x070709, 1);
  }

  private handleResize(): void {
    if (this.isDisposed || this.contextLost) return;
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, 1);
    const isCompact = width < 768;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCompact ? 1.5 : 2));
    this.renderer.setSize(width, height, false);
    this.clearRenderTargets();

    const aspect = width / height;
    (this.simMaterial.uniforms.uAspect as THREE.IUniform<number>).value = aspect;
    (this.displayMaterial.uniforms.uAspect as THREE.IUniform<number>).value = aspect;
    (this.displayMaterial.uniforms.uCompact as THREE.IUniform<number>).value = isCompact ? 1 : 0;
    this.vectorLayer.setAspect(aspect);
  }

  private inStartupGrace(): boolean {
    return performance.now() - this.startTime < STARTUP_GRACE_MS;
  }

  private injectAtClient(clientX: number, clientY: number, minStrength = 0): void {
    if (this.inStartupGrace()) return;

    const nx = clientX / Math.max(window.innerWidth, 1);
    const ny = 1 - clientY / Math.max(window.innerHeight, 1);

    this.prevMouseUv.copy(this.mouseUv);
    this.mouseUv.set(Math.max(0.01, Math.min(0.99, nx)), Math.max(0.01, Math.min(0.99, ny)));

    const moveDist = this.mouseUv.distanceTo(this.prevMouseUv);
    const strength = Math.max(minStrength, moveDist * 6.5);
    this.pendingImpulse = Math.min(0.18, Math.max(this.pendingImpulse, strength));

    if (!this.useFbo && strength > 0.08) {
      this.fallbackRippleUv.copy(this.mouseUv);
      this.fallbackRippleAge = 0;
    }

    const now = performance.now();
    if (strength > 0.11 && now - this.lastReticleAt > IMPULSE_COOLDOWN_MS) {
      this.lastReticleAt = now;
      this.vectorLayer.spawnPulse(this.mouseUv.x, this.mouseUv.y, false);
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    this.injectAtClient(e.clientX, e.clientY);
  }

  private handleTouchStart(e: TouchEvent): void {
    if (this.inStartupGrace()) return;
    const touch = e.touches[0];
    if (touch) {
      const nx = touch.clientX / Math.max(window.innerWidth, 1);
      const ny = 1 - touch.clientY / Math.max(window.innerHeight, 1);
      this.mouseUv.set(Math.max(0.01, Math.min(0.99, nx)), Math.max(0.01, Math.min(0.99, ny)));
      this.prevMouseUv.copy(this.mouseUv);
      this.pendingImpulse = Math.min(0.18, Math.max(this.pendingImpulse, 0.16));
      if (!this.useFbo) {
        this.fallbackRippleUv.copy(this.mouseUv);
        this.fallbackRippleAge = 0;
      }
      const now = performance.now();
      if (now - this.lastReticleAt > IMPULSE_COOLDOWN_MS) {
        this.lastReticleAt = now;
        this.vectorLayer.spawnPulse(this.mouseUv.x, this.mouseUv.y, true);
      }
    }
  }

  private handleTouchMove(e: TouchEvent): void {
    const touch = e.touches[0];
    if (touch) {
      this.injectAtClient(touch.clientX, touch.clientY, 0.1);
    }
  }

  public triggerSectionPulse(): void {
    const now = performance.now();
    if (now - this.startTime < STARTUP_GRACE_MS) return;
    if (now - this.lastSectionPulseAt < IMPULSE_COOLDOWN_MS) return;
    this.lastSectionPulseAt = now;

    this.pendingSectionPulse = 0.16;
    if (!this.useFbo) {
      this.fallbackRippleUv.set(0.5, 0.5);
      this.fallbackRippleAge = 0;
    }
    this.triggerSliceImpulse(0.85);
    this.vectorLayer.spawnPulse(0.5, 0.5, true);
  }

  public triggerSliceImpulse(strength = 0.85): void {
    const now = performance.now();
    if (now - this.startTime < STARTUP_GRACE_MS) return;
    if (now - this.lastScrollSliceAt < IMPULSE_COOLDOWN_MS) return;
    this.lastScrollSliceAt = now;

    this.sliceImpulse = Math.max(this.sliceImpulse, Math.min(strength, 1.0));
  }

  public ensureActive(): void {
    if (this.isDisposed) return;
    this.lastFrameMs = performance.now();
    this.simAccumulator = 0;
    if (this.contextLost) return;
    this.render();
  }

  public setScrollState(velocity: number, zoomPulse: number, progress = this.scrollProgress): void {
    this.zoomPulse = Number.isFinite(zoomPulse) ? zoomPulse : 0;
    this.scrollProgress = Number.isFinite(progress) ? progress : 0;

    if (this.inStartupGrace()) {
      this.smoothedScrollVel = 0;
      return;
    }

    const safeVel = Number.isFinite(velocity) ? velocity : 0;
    const clampedNorm = Math.max(-1.0, Math.min(1.0, safeVel / 40));
    this.smoothedScrollVel += (clampedNorm - this.smoothedScrollVel) * 0.16;
    if (Math.abs(this.smoothedScrollVel) < 0.002) this.smoothedScrollVel = 0;

    if (Math.abs(safeVel) > 0.08) {
      this.scrollDir = safeVel >= 0 ? 1 : -1;
    }

    if (Math.abs(safeVel) > 16) {
      this.triggerSliceImpulse(0.65);
    }
  }

  public render(): void {
    if (this.isDisposed || this.contextLost) return;

    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastFrameMs) * 0.001;
    this.lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const elapsed = (nowMs - this.startTime) * 0.001;

    // Step 1: Fixed 60Hz single-step FBO wave simulation (zero sub-step lag spirals)
    if (this.useFbo && this.rtA && this.rtB) {
      this.simAccumulator += dt;
      if (this.simAccumulator >= FIXED_SIM_STEP_SEC) {
        this.simAccumulator = 0;

        (this.simMaterial.uniforms.uPrevTex as THREE.IUniform<THREE.Texture>).value = this.rtA.texture;
        (this.simMaterial.uniforms.uImpulseStrength as THREE.IUniform<number>).value = this.pendingImpulse;
        (this.simMaterial.uniforms.uScrollVelocity as THREE.IUniform<number>).value = this.smoothedScrollVel;
        (this.simMaterial.uniforms.uScrollDir as THREE.IUniform<number>).value = this.scrollDir;
        (this.simMaterial.uniforms.uSectionPulse as THREE.IUniform<number>).value = this.pendingSectionPulse;
        (this.simMaterial.uniforms.uTime as THREE.IUniform<number>).value = elapsed;

        this.renderer.setRenderTarget(this.rtB);
        this.renderer.render(this.simScene, this.camera);
        this.renderer.setRenderTarget(null);

        const tmp = this.rtA;
        this.rtA = this.rtB;
        this.rtB = tmp;

        this.pendingImpulse *= 0.45;
        this.pendingSectionPulse *= 0.5;
        if (this.pendingImpulse < 0.001) this.pendingImpulse = 0;
        if (this.pendingSectionPulse < 0.001) this.pendingSectionPulse = 0;
      }
    } else {
      this.fallbackRippleAge = Math.min(this.fallbackRippleAge + dt, 10);
    }

    // Strict linear decay to 0.0 for slice impulse
    this.sliceImpulse = Math.max(0, this.sliceImpulse - dt * 6.5);
    if (this.sliceImpulse < 0.005) this.sliceImpulse = 0;

    // Step 2: Per-pixel dark silk + halftone specular + slice-shear display
    if (this.rtA) {
      (this.displayMaterial.uniforms.uHeightTex as THREE.IUniform<THREE.Texture>).value = this.rtA.texture;
    }
    (this.displayMaterial.uniforms.uTime as THREE.IUniform<number>).value = elapsed;
    (this.displayMaterial.uniforms.uZoomPulse as THREE.IUniform<number>).value = this.zoomPulse;
    (this.displayMaterial.uniforms.uScrollVelocity as THREE.IUniform<number>).value = this.smoothedScrollVel;
    (this.displayMaterial.uniforms.uSliceImpulse as THREE.IUniform<number>).value = this.sliceImpulse;
    (this.displayMaterial.uniforms.uFallbackRippleAge as THREE.IUniform<number>).value = this.fallbackRippleAge;

    const bgColor = this.displayMaterial.uniforms.uBgTint as THREE.IUniform<THREE.Color>;
    bgColor.value.setRGB(this.themeState.bgR, this.themeState.bgG, this.themeState.bgB);

    const accColor = this.displayMaterial.uniforms.uAccentColor as THREE.IUniform<THREE.Color>;
    accColor.value.setRGB(this.themeState.accR, this.themeState.accG, this.themeState.accB);

    this.renderer.clear();
    this.renderer.render(this.displayScene, this.camera);

    // Step 3: Minimalist 3D Spatial Vector Overlay Layer
    this.vectorLayer.update(dt, this.scrollProgress, accColor.value);
    this.renderer.clearDepth();
    this.renderer.render(this.vectorLayer.scene, this.vectorLayer.camera);
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('touchstart', this.onTouchStartBound);
    window.removeEventListener('touchmove', this.onTouchMoveBound);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.rtA?.dispose();
    this.rtB?.dispose();
    this.rtA = null;
    this.rtB = null;
    this.quadGeo.dispose();
    this.simMaterial.dispose();
    this.displayMaterial.dispose();
    this.vectorLayer.dispose();
    this.renderer.dispose();
  }
}
