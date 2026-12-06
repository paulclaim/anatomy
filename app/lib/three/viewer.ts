import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import gsap from "gsap";
import type { Hotspot } from "../../i18n/merge";
import { DEFAULT_SECTION, type SectionPlane } from "../anatomy-data";
import {
  constantToDepth,
  defaultAxisForSection,
  depthToConstant,
  normalForAxis,
  normalizedSectionConstant,
  sectionBounds,
  type SectionAxis,
  type SectionSnapshot,
  type Vec3Tuple,
} from "../section-math";
import { AnatomyAssetManager, setSectionCut, type LoadedOrgan } from "./loaders";
import { HotspotLayer } from "./hotspots";

type ViewerCallbacks = {
  onLoading: (loading: boolean, progress: number) => void;
  onSelect: (hotspot: Hotspot | null) => void;
  onOrganClick?: () => void;
  /** Quiz mode: every dot press is reported, with no selection toggling. */
  onPick?: (hotspot: Hotspot) => void;
  /** Authoring mode: a point on the mesh surface, in pivot space. */
  onAuthorPoint?: (point: { x: number; y: number; z: number }) => void;
  onSectionChange: (state: SectionSnapshot) => void;
};

const DOT_PIXELS = 34;
const CAMERA_FOV = 34;
const DEPTH_PREPASS = "depth-prepass";
const PLINTH_Y = -2.5;
const PLINTH_TOP = PLINTH_Y + 0.17;
/** Slightly above eye level, so the plinth reads as a disc the organ sits on
 *  rather than an edge-on band across the background. */
const HOME_CAMERA = { x: 0, y: 1.05, z: 8.2 };
const HOME_TARGET = { x: 0, y: 0.02, z: 0 };

export class AnatomyViewer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
  private controls: OrbitControls;
  private assets: AnatomyAssetManager;
  private hotspots = new HotspotLayer();
  private callbacks: ViewerCallbacks;
  private container: HTMLElement;
  private organ: LoadedOrgan | null = null;
  private plinth!: THREE.Mesh;
  private contactShadow!: THREE.Mesh;

  private frame = 0;
  private clock = new THREE.Clock();
  private resizeObserver: ResizeObserver;
  private intersectionObserver: IntersectionObserver;
  /** World-space copy of `sectionPlane`, rebuilt each frame for the renderer. */
  private clipPlane = new THREE.Plane();
  /** The organ's cut, in pivot space — what the data authors and hotspots use. */
  private sectionPlane = new THREE.Plane();
  private sectionTarget = 0;
  private sectionHollow = false;
  private organSection: SectionPlane = DEFAULT_SECTION;
  private sectionAxis: SectionAxis = "coronal";
  private sectionDepth = 50;
  private sectionTween: gsap.core.Tween | null = null;
  private hotspotCutTimer: number | null = null;
  private sectionRay = new THREE.Raycaster();
  /** Writes depth only — used to resolve a fading organ to one surface. */
  private depthMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, depthTest: true });
  private crossSection = false;
  /** Clipping stays on while the cut slides back out after switching off. */
  private clipping = false;
  private isolated = false;

  private width = 1;
  private height = 1;
  private isVisible = true;
  private isPageVisible = true;

  // Render-on-demand bookkeeping: the loop only draws when something moved.
  private dirty = true;
  private busyUntil = 0;
  private loadRequest = 0;

  private basePixelRatio: number;

  private autoRotateWanted = true;
  private interactionUntil = 0;
  private selectedId: string | null = null;
  private hoveredId: string | null = null;
  private hoverProbe: { x: number; y: number } | null = null;
  private pointerId: number | null = null;
  private pointerStart = { x: 0, y: 0 };
  private dragged = false;
  private calloutEl: HTMLElement | null = null;
  private fadeTween: gsap.core.Tween | null = null;
  private disposed = false;
  private quizMode = false;
  private authoring = false;
  private authorRaycaster = new THREE.Raycaster();
  private hotspotRay = new THREE.Raycaster();
  private hotspotRayDirection = new THREE.Vector3();

  constructor(container: HTMLElement, callbacks: ViewerCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const lowPower = window.matchMedia("(max-width: 780px)").matches || (navigator.hardwareConcurrency ?? 8) < 6;
    // Fixed, decided once. A dynamic controller used to live here and it was a
    // net negative: frame *intervals* are vsync-quantised, so a brief hitch read
    // as GPU load, dropped the buffer, and — because a vsync-locked 16.7ms never
    // met the step-up threshold — never recovered. The scene renders in ~2ms, so
    // there is nothing to adapt away from.
    this.basePixelRatio = Math.min(window.devicePixelRatio, lowPower ? 1.5 : 2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !lowPower,
      alpha: true,
      powerPreference: "high-performance",
      stencil: false,
      depth: true,
    });
    this.renderer.setPixelRatio(this.basePixelRatio);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    // Shadow mapping would render every organ twice per frame; a baked contact
    // shadow gives the same read for free.
    this.renderer.shadowMap.enabled = false;
    this.renderer.localClippingEnabled = true;
    // Localised by the React layer via setCanvasLabel once the dictionary is known.
    this.renderer.domElement.setAttribute("aria-label", "Interactive 3D anatomy model");
    this.renderer.domElement.tabIndex = 0;
    container.appendChild(this.renderer.domElement);

    this.camera.position.set(HOME_CAMERA.x, HOME_CAMERA.y, HOME_CAMERA.z);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.8;
    this.controls.maxDistance = 12;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.65;
    this.controls.target.set(HOME_TARGET.x, HOME_TARGET.y, HOME_TARGET.z);

    this.assets = new AnatomyAssetManager(this.renderer);
    this.buildEnvironment();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        this.isVisible = entry.isIntersecting;
        if (this.isVisible) this.dirty = true;
      },
      { rootMargin: "120px" },
    );
    this.intersectionObserver.observe(container);

    document.addEventListener("visibilitychange", this.onVisibilityChange);
    this.controls.addEventListener("start", this.onControlStart);
    const canvas = this.renderer.domElement;
    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointerleave", this.onPointerLeave);
    canvas.addEventListener("keydown", this.onKeyDown);

    this.resize();
    this.animate();
  }

  // ---------------------------------------------------------------- scene

  private buildEnvironment() {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.42));
    this.scene.add(new THREE.HemisphereLight(0xfff8ee, 0x33252d, 0.72));

    const key = new THREE.DirectionalLight(0xfff3e7, 3.5);
    key.position.set(4.8, 6.5, 6.8);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xe6ecff, 1.12);
    fill.position.set(-4.5, 1.2, 5.2);
    this.scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffb7a5, 1.6);
    rim.position.set(-4, 3.5, -5.5);
    this.scene.add(rim);
    const warm = new THREE.PointLight(0xff8d70, 0.72, 11, 2);
    warm.position.set(-3, -1.4, 3.5);
    this.scene.add(warm);
    const glow = new THREE.PointLight(0xee7c6a, 0.5, 8, 2);
    glow.name = "organ-glow";
    glow.position.set(2.8, 0.4, 2.8);
    this.scene.add(glow);

    this.scene.environment = this.buildEnvironmentMap();

    this.plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.48, 0.34, 56),
      new THREE.MeshStandardMaterial({ color: 0xead7c1, roughness: 0.78, metalness: 0 }),
    );
    this.plinth.position.y = PLINTH_Y;
    this.scene.add(this.plinth);

    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 4.2),
      new THREE.MeshBasicMaterial({
        map: contactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.62,
        toneMapped: false,
      }),
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = PLINTH_TOP + 0.005;
    this.contactShadow.renderOrder = 1;
    this.scene.add(this.contactShadow);

    const positions = new Float32Array(48 * 3);
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] = (Math.random() - 0.5) * 9;
      positions[i + 1] = (Math.random() - 0.5) * 6;
      positions[i + 2] = (Math.random() - 0.5) * 5 - 2;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.scene.add(
      new THREE.Points(
        particleGeometry,
        new THREE.PointsMaterial({ color: 0xe7a18e, size: 0.013, transparent: true, opacity: 0.16 }),
      ),
    );
  }

  /** A tiny warm-to-cool gradient probe: better material response than a bare
   *  light rig, and it costs one PMREM bake instead of per-frame work. */
  private buildEnvironmentMap() {
    const width = 16;
    const height = 32;
    const data = new Uint8Array(width * height * 4);
    const top = new THREE.Color(0xfff3e4);
    const bottom = new THREE.Color(0x6b4f45);
    const mixed = new THREE.Color();
    for (let y = 0; y < height; y += 1) {
      mixed.copy(bottom).lerp(top, Math.pow(1 - y / (height - 1), 0.7));
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        data[i] = mixed.r * 255;
        data[i + 1] = mixed.g * 255;
        data[i + 2] = mixed.b * 255;
        data[i + 3] = 255;
      }
    }
    const source = new THREE.DataTexture(data, width, height);
    source.mapping = THREE.EquirectangularReflectionMapping;
    source.colorSpace = THREE.SRGBColorSpace;
    source.needsUpdate = true;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const environment = pmrem.fromEquirectangular(source).texture;
    pmrem.dispose();
    source.dispose();
    return environment;
  }

  // ---------------------------------------------------------------- organs

  prefetch(url: string) {
    this.assets.prefetch(url);
  }

  async setOrgan(modelUrl: string, hotspots: Hotspot[], accent: string, section: SectionPlane = DEFAULT_SECTION) {
    const request = ++this.loadRequest;
    this.select(null);
    this.callbacks.onLoading(true, 0);

    const outgoing = this.organ;
    if (outgoing) {
      // Switching mid-fade would otherwise leave the tween running and the
      // depth proxies attached to a released organ.
      this.fadeTween?.kill();
      this.fadeTween = null;
      this.setDepthPrepass(outgoing, false);
      this.hotspots.clear();
      this.busy(0.8);
      await gsap.to(outgoing.pivot.scale, {
        x: 0.72, y: 0.72, z: 0.72,
        duration: 0.34,
        ease: "power2.in",
        onUpdate: () => (this.dirty = true),
      });
      if (request !== this.loadRequest || this.disposed) return;
      this.assets.release(outgoing);
      this.organ = null;
      this.dirty = true;
    }

    this.tween(this.camera.position, { z: 9.2, duration: 0.42, ease: "power2.inOut" });

    let organ: LoadedOrgan;
    try {
      organ = await this.assets.load(modelUrl, (progress) => {
        if (request === this.loadRequest) this.callbacks.onLoading(true, progress);
      });
    } catch (error) {
      if (request === this.loadRequest) this.callbacks.onLoading(false, 0);
      throw error;
    }
    if (request !== this.loadRequest || this.disposed) return;

    this.organ = organ;
    organ.pivot.scale.setScalar(1);
    organ.pivot.position.set(0, 0, 0);
    this.scene.add(organ.pivot);
    organ.pivot.updateWorldMatrix(true, true);

    // Anchor the dots while the organ is still invisible, then play the intro.
    this.hotspots.attach(organ.pivot, hotspots, organ.meshes);
    this.hotspots.setPixelSize(DOT_PIXELS, this.height, CAMERA_FOV);
    this.clearHotspotCutTimer();
    this.sectionTween?.kill();
    this.sectionTween = null;
    this.organSection = section;
    const defaultAxis = defaultAxisForSection(section);
    const unitNormal = normalForAxis(defaultAxis, section);
    const halfExtents = this.currentHalfExtents();
    const initialDepth = constantToDepth(normalizedSectionConstant(section), halfExtents, unitNormal, [15, 85]);
    this.sectionAxis = defaultAxis;
    this.sectionDepth = initialDepth;
    this.sectionPlane.normal.fromArray(unitNormal);
    this.sectionTarget = depthToConstant(initialDepth, halfExtents, unitNormal);
    this.sectionHollow = Boolean(section.hollow);
    this.sectionPlane.constant = this.crossSection ? this.sectionTarget : sectionBounds(halfExtents, unitNormal).clear;
    this.applyClipping(this.crossSection);
    this.emitSectionChange();

    const glow = this.scene.getObjectByName("organ-glow") as THREE.PointLight | undefined;
    glow?.color.set(accent);

    organ.pivot.scale.setScalar(0.58);
    organ.pivot.position.z = -1.3;
    this.busy(1.4);
    this.fade(organ, 1, 0.72);
    // The organ is on screen from here on, so the load is over as far as the UI
    // is concerned — the intro animation should play in the open, not behind a
    // loading panel.
    this.callbacks.onLoading(false, 1);
    gsap.timeline({ onUpdate: () => (this.dirty = true) })
      .to(organ.pivot.scale, { x: 1, y: 1, z: 1, duration: 0.9, ease: "back.out(1.25)" }, 0)
      .to(organ.pivot.position, { z: 0, duration: 0.85, ease: "power3.out" }, 0)
      .to(this.camera.position, { z: 8.2, duration: 0.9, ease: "power2.out" }, 0.08);
  }

  private materials(organ: LoadedOrgan) {
    const list: THREE.Material[] = [];
    organ.meshes.forEach((mesh) => {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => list.includes(material) || list.push(material));
    });
    return list;
  }

  /**
   * Fades an organ in. Depth writing stays ON throughout: these are solid,
   * closed meshes, and letting them blend in draw order instead of depth order
   * makes the far side and interior show through the front for the length of
   * the tween. A depth prepass keeps the result identical to the opaque pass —
   * only the nearest surface is ever shaded.
   */
  private fade(organ: LoadedOrgan, to: number, duration: number) {
    const materials = this.materials(organ);
    const state = { value: to >= 1 ? 0 : 1 };
    materials.forEach((material) => {
      material.transparent = true;
      material.opacity = state.value;
      material.depthWrite = true;
    });
    this.setDepthPrepass(organ, true);
    this.busy(duration + 0.1);
    this.fadeTween = gsap.to(state, {
      value: to,
      duration,
      ease: "power2.out",
      onUpdate: () => {
        materials.forEach((material) => (material.opacity = state.value));
        this.dirty = true;
      },
      onComplete: () => {
        if (to >= 1) {
          materials.forEach((material) => {
            material.transparent = false;
            material.opacity = 1;
            material.depthWrite = true;
          });
        }
        this.setDepthPrepass(organ, false);
        this.fadeTween = null;
        this.dirty = true;
      },
    });
  }

  /**
   * Lays down depth for the organ before it is shaded, so a partly transparent
   * mesh still resolves to a single nearest surface per pixel. The proxy is
   * parented to the mesh it mirrors, so it inherits the intro animation for
   * free. Opaque, therefore drawn before anything transparent. Alive only while
   * an organ fades; it costs one depth-only pass over ~120k triangles.
   */
  private setDepthPrepass(organ: LoadedOrgan, enabled: boolean) {
    organ.meshes.forEach((mesh) => {
      const existing = mesh.children.find((child) => child.name === DEPTH_PREPASS);
      if (!enabled) {
        existing?.removeFromParent();
        return;
      }
      if (existing) return;
      const proxy = new THREE.Mesh(mesh.geometry, this.depthMaterial);
      proxy.name = DEPTH_PREPASS;
      proxy.frustumCulled = mesh.frustumCulled;
      mesh.add(proxy);
    });
  }

  // ---------------------------------------------------------------- loop

  private animate = () => {
    this.frame = requestAnimationFrame(this.animate);
    if (!this.isVisible || !this.isPageVisible) return;

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const now = performance.now();

    this.applyAutoRotate(now);
    if (this.controls.update(delta)) this.dirty = true;
    if (this.assets.hasAnimation) {
      this.assets.update(delta);
      this.dirty = true;
    }
    if (!this.dirty && now >= this.busyUntil) return;

    if (!this.hotspots.update(this.camera, delta, this.selectedId, this.hoveredId)) this.dirty = true;
    else this.dirty = false;
    if (now < this.busyUntil) this.dirty = true;

    this.positionCallout();
    this.updateClipPlane();
    if (this.hoverProbe) this.resolveHover();
    this.renderer.render(this.scene, this.camera);
  };

  /** Re-expresses the pivot-space cut in world space for the renderer, so the
   *  section turns with the organ instead of staying fixed to the screen. */
  private updateClipPlane() {
    if (!this.clipping || !this.organ) return;
    this.organ.pivot.updateWorldMatrix(true, false);
    this.clipPlane.copy(this.sectionPlane).applyMatrix4(this.organ.pivot.matrixWorld);
  }

  private busy(seconds: number) {
    this.busyUntil = Math.max(this.busyUntil, performance.now() + seconds * 1000);
    this.dirty = true;
  }

  private tween(target: object, vars: gsap.TweenVars) {
    this.busy((vars.duration as number) ?? 0.5);
    return gsap.to(target, { ...vars, onUpdate: () => (this.dirty = true) });
  }

  private applyAutoRotate(now: number) {
    this.controls.autoRotate = this.autoRotateWanted && !this.selectedId && now >= this.interactionUntil;
  }

  private onVisibilityChange = () => {
    this.isPageVisible = !document.hidden;
    if (this.isPageVisible) {
      this.clock.start();
      this.dirty = true;
    }
  };

  private resize() {
    this.width = Math.max(this.container.clientWidth, 1);
    this.height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height, false);
    this.hotspots.setPixelSize(DOT_PIXELS, this.height, CAMERA_FOV);
    this.dirty = true;
  }

  // ---------------------------------------------------------------- input

  private onControlStart = () => {
    this.interactionUntil = performance.now() + 3000;
    this.dirty = true;
  };

  private onPointerDown = (event: PointerEvent) => {
    this.pointerId = event.pointerId;
    this.pointerStart = { x: event.clientX, y: event.clientY };
    this.dragged = false;
  };

  private onPointerMove = (event: PointerEvent) => {
    if (this.pointerId !== null) {
      if (Math.hypot(event.clientX - this.pointerStart.x, event.clientY - this.pointerStart.y) > 5) this.dragged = true;
      return;
    }
    this.hoverProbe = { x: event.offsetX, y: event.offsetY };
    this.dirty = true;
  };

  private onPointerUp = (event: PointerEvent) => {
    const wasDragging = this.dragged;
    this.pointerId = null;
    this.dragged = false;
    if (wasDragging) return;

    // Authoring takes precedence: it wants a point on the mesh, not a marker.
    if (this.authoring) {
      this.captureAuthorPoint(event.offsetX, event.offsetY);
      return;
    }

    const marker = this.pickHotspot(event.offsetX, event.offsetY);
    if (this.quizMode) {
      // Every press counts as an answer, so no toggling and no sticky selection.
      if (marker) this.callbacks.onPick?.(marker.hotspot);
      return;
    }
    const sameMarker = marker?.hotspot.id === this.selectedId;
    this.select(marker?.hotspot.id ?? null);
    // Repeated clicks replay the same explanation; the close button still
    // clears the selection. Empty canvas clicks stay silent.
    if (sameMarker && marker) this.callbacks.onSelect(marker.hotspot);
    if (!marker && this.organ) {
      const ndc = new THREE.Vector2((event.offsetX / this.width) * 2 - 1, -(event.offsetY / this.height) * 2 + 1);
      this.authorRaycaster.setFromCamera(ndc, this.camera);
      if (this.authorRaycaster.intersectObjects(this.organ.meshes, false).length) this.callbacks.onOrganClick?.();
    }
  };

  private pickHotspot(x: number, y: number) {
    this.camera.updateMatrixWorld();
    this.organ?.pivot.updateWorldMatrix(true, true);
    this.updateClipPlane();
    return this.hotspots.pick(x, y, this.camera, this.width, this.height, this.isHotspotOccluded);
  }

  private isHotspotOccluded = (world: THREE.Vector3) => {
    if (!this.organ) return false;
    const direction = this.hotspotRayDirection.copy(world).sub(this.camera.position);
    this.hotspotRay.far = direction.length();
    this.hotspotRay.set(this.camera.position, direction.normalize());

    // Raycasting sees clipped triangles and the interiors of wireframe faces.
    // Only geometry the renderer can draw in front of the dot blocks a pick.
    return this.hotspotRay.intersectObjects(this.organ.meshes, false).some(({ object, point, face }) => {
      if (this.clipping && this.clipPlane.distanceToPoint(point) < 0) return false;
      const mesh = object as THREE.Mesh;
      const material = Array.isArray(mesh.material) ? mesh.material[face?.materialIndex ?? 0] : mesh.material;
      return material.visible && material.depthWrite && !(material instanceof THREE.MeshStandardMaterial && material.wireframe);
    });
  };

  /**
   * Raycasts the actual mesh and reports the hit in pivot space — the same
   * coordinate system `anatomy-data.ts` authors hotspots in. Only ever runs on
   * a deliberate click in authoring mode, so its cost never touches the
   * interactive path.
   */
  private captureAuthorPoint(px: number, py: number) {
    if (!this.organ) return;
    const ndc = new THREE.Vector2((px / this.width) * 2 - 1, -(py / this.height) * 2 + 1);
    this.authorRaycaster.setFromCamera(ndc, this.camera);
    const hit = this.authorRaycaster.intersectObjects(this.organ.meshes, false)[0];
    if (!hit) return;
    const local = this.organ.pivot.worldToLocal(hit.point.clone());
    this.callbacks.onAuthorPoint?.({
      x: +local.x.toFixed(2),
      y: +local.y.toFixed(2),
      z: +local.z.toFixed(2),
    });
  }

  /** Where a dot currently sits, as a 0–1 fraction of the viewport height.
   *  Lets the UI place feedback away from the structure it is pointing at. */
  hotspotScreenY(id: string): number | null {
    const point = this.hotspots.screenPosition(id, this.camera, this.width, this.height);
    return point ? point.y / this.height : null;
  }

  setQuizMode(enabled: boolean) {
    this.quizMode = enabled;
    if (enabled && (this.crossSection || this.clipping)) {
      this.clearHotspotCutTimer();
      this.sectionTween?.kill();
      this.sectionTween = null;
      this.crossSection = false;
      this.sectionPlane.constant = this.currentClearConstant();
      this.applyClipping(false);
      this.emitSectionChange();
      this.resetView();
    }
    this.hotspots.setNumbered(enabled);
    this.select(null);
    this.hotspots.clearFlash();
    this.dirty = true;
  }

  setAuthoring(enabled: boolean) {
    this.authoring = enabled;
    this.renderer.domElement.style.cursor = enabled ? "crosshair" : "";
    this.dirty = true;
  }

  /** Green/red ring on a dot after a quiz answer. */
  flash(id: string, correct: boolean) {
    this.hotspots.flash(id, correct);
    this.busy(1.1);
  }

  private onPointerLeave = () => {
    this.pointerId = null;
    this.hoverProbe = null;
    if (this.hoveredId) {
      this.hoveredId = null;
      this.dirty = true;
    }
  };

  private resolveHover() {
    const probe = this.hoverProbe;
    this.hoverProbe = null;
    if (!probe) return;
    const marker = this.pickHotspot(probe.x, probe.y);
    const id = marker?.hotspot.id ?? null;
    if (id === this.hoveredId) return;
    this.hoveredId = id;
    this.renderer.domElement.style.cursor = id ? "pointer" : "";
    this.dirty = true;
  }

  private select(id: string | null) {
    if (this.selectedId === id) return;
    this.selectedId = id;
    this.busy(0.4);
    const marker = this.hotspots.list.find((item) => item.hotspot.id === id);
    this.callbacks.onSelect(marker?.hotspot ?? null);
  }

  clearSelection() {
    this.select(null);
  }

  /** The callout is positioned imperatively so tracking a spinning model never
   *  triggers a React render. */
  attachCallout(element: HTMLElement | null) {
    this.calloutEl = element;
    this.positionCallout();
    this.dirty = true;
  }

  private positionCallout() {
    if (!this.calloutEl || !this.selectedId) return;
    const point = this.hotspots.screenPosition(this.selectedId, this.camera, this.width, this.height);
    if (!point) return;
    this.calloutEl.style.transform = `translate3d(${Math.round(point.x)}px, ${Math.round(point.y)}px, 0)`;
    const side = point.x > this.width * 0.5 ? "left" : "right";
    this.calloutEl.dataset.side = side;
    // Children's explanations are longer. Keep the whole card inside the
    // viewport, including on narrow phones and for dots near the bottom edge.
    const body = this.calloutEl.firstElementChild as HTMLElement | null;
    if (body) {
      body.style.maxWidth = `${Math.max(120, this.width / 2 - 30)}px`;
      const desiredLeft = side === "left" ? point.x - 22 - body.offsetWidth : point.x + 22;
      const left = Math.max(8, Math.min(desiredLeft, this.width - body.offsetWidth - 8));
      const top = Math.max(8, Math.min(point.y - 30, this.height - body.offsetHeight - 8));
      body.style.left = `${left - point.x}px`;
      body.style.right = "auto";
      body.style.top = `${top - point.y}px`;
    }
    this.calloutEl.dataset.behind = point.opacity < 0.3 ? "true" : "false";
  }

  private onKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "-", "Escape"].includes(key)) return;
    if (key !== "Escape") event.preventDefault();
    const pivot = this.organ?.pivot;
    if (pivot) {
      if (key === "ArrowLeft") pivot.rotation.y -= 0.12;
      if (key === "ArrowRight") pivot.rotation.y += 0.12;
      if (key === "ArrowUp") pivot.rotation.x = Math.max(-Math.PI / 2, pivot.rotation.x - 0.12);
      if (key === "ArrowDown") pivot.rotation.x = Math.min(Math.PI / 2, pivot.rotation.x + 0.12);
    }
    if (key === "+") this.camera.position.z = Math.max(4.8, this.camera.position.z - 0.35);
    if (key === "-") this.camera.position.z = Math.min(12, this.camera.position.z + 0.35);
    if (key === "Escape") this.select(null);
    this.dirty = true;
  };

  // ---------------------------------------------------------------- tools

  setCanvasLabel(label: string) {
    this.renderer.domElement.setAttribute("aria-label", label);
  }

  setAutoRotate(enabled: boolean) {
    this.autoRotateWanted = enabled;
    if (enabled) this.interactionUntil = 0;
    this.dirty = true;
  }

  reset() {
    this.select(null);
    // The UI clears every tool highlight on reset, so the scene must match.
    if (this.crossSection) this.toggleCrossSection();
    if (this.isolated) this.toggleIsolate();
    if (this.organ && this.materials(this.organ).some((material) => material instanceof THREE.MeshStandardMaterial && material.wireframe)) {
      this.toggleLayers();
    }
    this.resetView();
  }

  private resetView() {
    this.tween(this.camera.position, { ...HOME_CAMERA, duration: 0.8, ease: "power3.out" });
    this.tween(this.controls.target, { ...HOME_TARGET, duration: 0.8, ease: "power3.out" });
    if (this.organ) this.tween(this.organ.pivot.rotation, { x: 0.05, y: -0.28, z: 0, duration: 0.8, ease: "power3.out" });
  }

  zoom(direction: 1 | -1) {
    this.tween(this.camera.position, {
      z: THREE.MathUtils.clamp(this.camera.position.z + direction * 1.2, 4.8, 12),
      duration: 0.5,
      ease: "power2.out",
    });
  }

  toggleIsolate() {
    this.isolated = !this.isolated;
    const plinth = this.plinth.material as THREE.MeshStandardMaterial;
    plinth.transparent = true;
    this.tween(plinth, { opacity: this.isolated ? 0.15 : 1, duration: 0.45 });
    this.tween(this.contactShadow.material, { opacity: this.isolated ? 0.08 : 0.55, duration: 0.45 });
    return this.isolated;
  }

  private currentHalfExtents(): Vec3Tuple {
    const h = this.organ?.halfExtents;
    return h ? [h.x, h.y, h.z] : [1.2, 1.2, 1.2];
  }

  private currentClearConstant(): number {
    const n = this.sectionPlane.normal;
    return sectionBounds(this.currentHalfExtents(), [n.x, n.y, n.z]).clear;
  }

  private emitSectionChange() {
    this.callbacks.onSectionChange({
      enabled: this.crossSection,
      axis: this.sectionAxis,
      depth: this.sectionDepth,
    });
  }

  private clearHotspotCutTimer() {
    if (this.hotspotCutTimer !== null) {
      window.clearTimeout(this.hotspotCutTimer);
      this.hotspotCutTimer = null;
    }
  }

  toggleCrossSection() {
    if (this.quizMode) return;
    this.clearHotspotCutTimer();
    this.crossSection = !this.crossSection;
    const on = this.crossSection;
    this.emitSectionChange();
    if (on) this.applyClipping(true);
    this.sectionTween?.kill();
    // Slide the cut in from outside the organ, or back out before clipping is
    // released — both directions animate.
    this.sectionTween = gsap.to(this.sectionPlane, {
      constant: on ? this.sectionTarget : this.currentClearConstant(),
      duration: 0.85,
      ease: "power2.inOut",
      onUpdate: () => (this.dirty = true),
      onComplete: () => {
        this.sectionTween = null;
        if (!this.crossSection) this.applyClipping(false);
      },
    });
    this.busy(0.95);
  }

  setSectionAxis(axis: SectionAxis) {
    if (!this.crossSection || this.quizMode) return;
    this.clearHotspotCutTimer();
    this.sectionTween?.kill();
    this.sectionTween = null;
    const halfExtents = this.currentHalfExtents();
    const unitNormal = normalForAxis(axis, this.organSection);
    const isDefaultAxis = defaultAxisForSection(this.organSection) === axis;
    const presetConstant = isDefaultAxis ? normalizedSectionConstant(this.organSection) : 0;
    const nextDepth = constantToDepth(presetConstant, halfExtents, unitNormal, [15, 85]);
    const nextTarget = depthToConstant(nextDepth, halfExtents, unitNormal);
    this.sectionAxis = axis;
    this.sectionDepth = nextDepth;
    this.sectionTarget = nextTarget;
    this.sectionPlane.normal.fromArray(unitNormal);
    this.sectionPlane.constant = sectionBounds(halfExtents, unitNormal).start;
    this.applyClipping(true);
    this.emitSectionChange();
    this.sectionTween = gsap.to(this.sectionPlane, {
      constant: nextTarget,
      duration: 0.42,
      ease: "power2.out",
      onUpdate: () => (this.dirty = true),
      onComplete: () => {
        this.sectionTween = null;
      },
    });
    this.busy(0.5);
  }

  setSectionDepth(depth: number) {
    if (!this.crossSection || this.quizMode) return;
    const clamped = Math.round(THREE.MathUtils.clamp(depth, 0, 100));
    this.sectionTween?.kill();
    this.sectionTween = null;
    const halfExtents = this.currentHalfExtents();
    const n = this.sectionPlane.normal;
    const nextConstant = depthToConstant(clamped, halfExtents, [n.x, n.y, n.z]);
    this.sectionDepth = clamped;
    this.sectionTarget = nextConstant;
    this.sectionPlane.constant = nextConstant;
    this.dirty = true;
    this.clearHotspotCutTimer();
    this.hotspotCutTimer = window.setTimeout(() => {
      this.hotspotCutTimer = null;
      if (this.clipping && !this.disposed) {
        this.hotspots.setSection(this.sectionPlane, this.cutAwayHotspots());
        this.dirty = true;
      }
    }, 90);
    this.emitSectionChange();
  }

  private applyClipping(enabled: boolean) {
    this.clipping = enabled;
    if (!this.organ) {
      this.hotspots.setSection(null);
      return;
    }
    const planes = enabled ? [this.clipPlane] : null;
    this.updateClipPlane();
    this.materials(this.organ).forEach((material) => {
      material.clippingPlanes = planes;
      setSectionCut(material, enabled, !this.sectionHollow);
    });
    this.depthMaterial.clippingPlanes = planes;
    this.depthMaterial.needsUpdate = true;
    // After the materials: the inside test needs them double-sided.
    this.hotspots.setSection(enabled ? this.sectionPlane : null, enabled ? this.cutAwayHotspots() : undefined);
    this.dirty = true;
  }

  /**
   * Hotspots on the removed side are moved onto the cut face — but only if
   * their structure actually reaches the cut there. A ray from that point into
   * the kept half that crosses some mesh an odd number of times started inside
   * it (parity, so inconsistent winding in the source models does not matter);
   * anything else (a vessel cut away, a muscle in front of the thorax) is
   * hidden. Runs once per toggle, never per frame.
   */
  private cutAwayHotspots() {
    const hidden = new Set<string>();
    if (!this.organ) return hidden;
    const pivot = this.organ.pivot;
    pivot.updateWorldMatrix(true, true);
    const target = this.sectionPlane.clone();
    target.constant = this.sectionTarget;
    const origin = new THREE.Vector3();
    const direction = target.normal.clone().transformDirection(pivot.matrixWorld);
    for (const marker of this.hotspots.list) {
      const depth = target.distanceToPoint(marker.anchor);
      if (depth >= 0) continue;
      origin.copy(marker.anchor).addScaledVector(target.normal, -depth);
      pivot.localToWorld(origin);
      this.sectionRay.set(origin, direction);
      const crossings = new Map<THREE.Object3D, number>();
      for (const { object } of this.sectionRay.intersectObjects(this.organ.meshes, false)) {
        crossings.set(object, (crossings.get(object) ?? 0) + 1);
      }
      if (![...crossings.values()].some((count) => count % 2 === 1)) hidden.add(marker.hotspot.id);
    }
    return hidden;
  }

  toggleLayers() {
    if (!this.organ) return false;
    let enabled = false;
    this.materials(this.organ).forEach((material) => {
      if (material instanceof THREE.MeshStandardMaterial) {
        material.wireframe = !material.wireframe;
        enabled = material.wireframe;
      }
    });
    this.dirty = true;
    return enabled;
  }

  dispose() {
    this.disposed = true;
    this.loadRequest += 1;
    cancelAnimationFrame(this.frame);
    this.clearHotspotCutTimer();
    this.sectionTween?.kill();
    gsap.killTweensOf(this.camera.position);
    this.controls.removeEventListener("start", this.onControlStart);
    this.controls.dispose();
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    document.removeEventListener("visibilitychange", this.onVisibilityChange);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.onPointerDown);
    canvas.removeEventListener("pointermove", this.onPointerMove);
    canvas.removeEventListener("pointerup", this.onPointerUp);
    canvas.removeEventListener("pointerleave", this.onPointerLeave);
    canvas.removeEventListener("keydown", this.onKeyDown);

    this.hotspots.dispose();
    this.depthMaterial.dispose();
    this.assets.dispose();
    this.scene.environment?.dispose();
    (this.contactShadow.material as THREE.MeshBasicMaterial).map?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
  }
}

function contactShadowTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.5);
  gradient.addColorStop(0, "rgba(94, 62, 42, 0.62)");
  gradient.addColorStop(0.45, "rgba(94, 62, 42, 0.26)");
  gradient.addColorStop(1, "rgba(94, 62, 42, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
