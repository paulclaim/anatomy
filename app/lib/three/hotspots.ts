import * as THREE from "three";
import type { Hotspot } from "../../i18n/merge";

export type SurfaceHotspot = Hotspot & { position: NonNullable<Hotspot["position"]> };

type Marker = {
  hotspot: Hotspot;
  dot: THREE.Sprite;
  pulse: THREE.Sprite;
  /** The point on the mesh this marker belongs to, in pivot space. */
  anchor: THREE.Vector3;
  /** Outward surface normal at the anchor, in pivot space. */
  normal: THREE.Vector3;
  /** Current facing/occlusion fade, 0–1. */
  opacity: number;
  /** Hover + selection emphasis, 0–1. */
  emphasis: number;
};

const TAU = Math.PI * 2;
/** A hair off the mesh, just enough to avoid z-fighting with the skin. */
const SURFACE_LIFT = 0.02;
/**
 * Markers are additionally floated along the view ray. Moving towards the
 * camera leaves the on-screen position untouched — so a dot never drifts off a
 * thin ureter — while giving it enough depth clearance that local relief (a
 * gyrus, a coronary vessel) cannot nibble the billboard. Real geometry in
 * front, like a loop of bowel, still occludes it.
 */
const VIEW_LIFT = 0.3;
/** The selection ring beats for a few seconds and then rests, so an open
 *  callout does not keep the renderer awake indefinitely. */
const PULSE_SECONDS = 4.5;
/** How long a quiz answer stays tinted on the dot. */
const FLASH_SECONDS = 1.8;
const FLASH_CORRECT = "#5c9e6b";
const FLASH_WRONG = "#d1584f";
/** How far behind the section plane a dot may sit and still be moved onto the
 *  cut face; anything deeper belongs to a part the cut removed entirely. */
const SECTION_REACH = 1.2;

function rgba(color: THREE.Color, alpha: number) {
  const r = Math.round(color.r * 255);
  const g = Math.round(color.g * 255);
  const b = Math.round(color.b * 255);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function dotTexture(hex: string, number?: number) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  const color = new THREE.Color(hex);

  const halo = ctx.createRadialGradient(c, c, size * 0.3, c, c, size * 0.5);
  halo.addColorStop(0, rgba(color, 0.4));
  halo.addColorStop(0.5, rgba(color, 0.14));
  halo.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, TAU);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(c, c, size * 0.3, 0, TAU);
  ctx.fillStyle = "rgba(48, 32, 24, 0.22)";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(c, c, size * 0.285, 0, TAU);
  ctx.fillStyle = "rgba(255, 253, 249, 0.97)";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(c, c, size * 0.185, 0, TAU);
  ctx.fillStyle = rgba(color, 1);
  ctx.fill();

  if (number !== undefined) {
    ctx.beginPath();
    ctx.arc(c, c, size * 0.29, 0, TAU);
    ctx.fillStyle = "#fffdf9";
    ctx.fill();
    ctx.strokeStyle = hex;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.font = "700 58px system-ui";
    ctx.fillStyle = "#2d2423";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(number), c, c + 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function ringTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 1)";
  ctx.lineWidth = size * 0.035;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.42, 0, TAU);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Draws the anatomy labels as dots that live in the 3D scene rather than as
 * DOM overlays. Occlusion comes from the depth buffer plus a per-frame facing
 * test, so nothing has to raycast the mesh while the model spins.
 */
export class HotspotLayer {
  private markers: Marker[] = [];
  private numbered = false;
  private ring = ringTexture();
  private group = new THREE.Group();
  private pixelScale = 0.021;
  private time = 0;
  private selectedAt = -PULSE_SECONDS;
  private lastSelectedId: string | null = null;
  /** Quiz answer feedback. Holds more than one dot so a wrong answer can mark
   *  the miss in red *and* the real answer in green at the same time. */
  private flashes = new Map<string, { correct: boolean; until: number }>();

  private readonly world = new THREE.Vector3();
  private readonly toCamera = new THREE.Vector3();
  private readonly outward = new THREE.Vector3();
  private readonly center = new THREE.Vector3();
  private readonly projected = new THREE.Vector3();
  private readonly localCamera = new THREE.Vector3();
  private readonly lift = new THREE.Vector3();
  private readonly cutAnchor = new THREE.Vector3();
  private readonly cutNormal = new THREE.Vector3();
  private readonly surfaceNormal = new THREE.Vector3();
  /** Live reference to the viewer's pivot-space cut, or null when uncut. */
  private section: THREE.Plane | null = null;
  /** Dots whose structure the cut removed outright (see AnatomyViewer). */
  private cutAway = new Set<string>();

  constructor() {
    this.group.name = "hotspot-layer";
    this.group.renderOrder = 10;
  }

  get list(): readonly Marker[] {
    return this.markers;
  }

  attach(pivot: THREE.Group, structures: Hotspot[], meshes: THREE.Mesh[]) {
    this.clear();
    const hotspots = structures.filter((spot): spot is SurfaceHotspot => spot.position !== undefined);
    if (!hotspots.length) return;

    const snapped = snapToSurface(hotspots, pivot, meshes);
    const anchors = snapped.map(({ point }) => point);
    hotspots.forEach((hotspot, index) => {
      const dot = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: dotTexture(hotspot.color, this.numbered ? index + 1 : undefined),
          transparent: true,
          depthWrite: false,
          depthTest: true,
          sizeAttenuation: false,
          toneMapped: false,
          // Bias the billboard towards the camera so it is not nibbled by the
          // surface it is sitting on.
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -12,
        }),
      );
      dot.position.copy(anchors[index]);
      dot.renderOrder = 11;

      const pulse = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.ring,
          color: new THREE.Color(hotspot.color),
          transparent: true,
          opacity: 0,
          depthWrite: false,
          depthTest: true,
          sizeAttenuation: false,
          toneMapped: false,
        }),
      );
      pulse.position.copy(anchors[index]);
      pulse.renderOrder = 10;

      this.group.add(pulse, dot);
      this.markers.push({ hotspot, dot, pulse, anchor: anchors[index].clone(), normal: snapped[index].normal, opacity: 0, emphasis: 0 });
    });

    this.group.position.set(0, 0, 0);
    pivot.add(this.group);
    this.applyScale();
  }

  setNumbered(enabled: boolean) {
    if (this.numbered === enabled) return;
    this.numbered = enabled;
    this.markers.forEach(({ dot, hotspot }, index) => {
      const material = dot.material;
      material.map?.dispose();
      material.map = dotTexture(hotspot.color, enabled ? index + 1 : undefined);
      material.needsUpdate = true;
    });
    this.applyScale();
  }

  /** Dots on the removed side slide onto the cut face (or hide if their part
   *  is gone), so none are left floating where the organ used to be. */
  setSection(plane: THREE.Plane | null, cutAway = new Set<string>()) {
    this.section = plane;
    this.cutAway = cutAway;
  }

  flash(id: string, correct: boolean) {
    this.flashes.set(id, { correct, until: this.time + FLASH_SECONDS });
  }

  clearFlash() {
    this.flashes.clear();
  }

  /** Keeps dots at a constant on-screen size regardless of zoom or viewport. */
  setPixelSize(pixels: number, viewportHeight: number, fovDegrees: number) {
    const fov = THREE.MathUtils.degToRad(fovDegrees);
    this.pixelScale = 2 * (pixels / Math.max(viewportHeight, 1)) * Math.tan(fov / 2);
    this.applyScale();
  }

  private applyScale() {
    this.markers.forEach((marker) => {
      // Dots keep most of their size as they fade so they stay readable right
      // up to the silhouette instead of shrinking into specks.
      const scale = this.pixelScale * (this.numbered ? 1.4 : 1) * (1 + marker.emphasis * 0.3) * (0.74 + 0.26 * marker.opacity);
      marker.dot.scale.setScalar(scale);
    });
  }

  /**
   * Fades markers that have rotated to the far side and animates the selected
   * ring. Returns false while values are still easing so the viewer knows it
   * has to schedule another frame.
   */
  update(camera: THREE.Camera, delta: number, selectedId: string | null, hoveredId: string | null) {
    if (!this.markers.length) return true;
    this.time += delta;
    this.group.updateWorldMatrix(true, false);
    this.group.getWorldPosition(this.center);
    this.localCamera.copy(camera.position);
    this.group.worldToLocal(this.localCamera);

    if (selectedId !== this.lastSelectedId) {
      this.lastSelectedId = selectedId;
      this.selectedAt = this.time;
    }
    const beating = this.time - this.selectedAt < PULSE_SECONDS;
    // The cut face looks towards the removed side.
    if (this.section) this.cutNormal.copy(this.section.normal).negate().transformDirection(this.group.matrixWorld);

    let settled = true;
    for (const marker of this.markers) {
      let anchor = marker.anchor;
      let onCut = false;
      let removed = false;
      const depth = this.section ? this.section.distanceToPoint(anchor) : 0;
      if (depth < 0) {
        removed = depth < -SECTION_REACH || this.cutAway.has(marker.hotspot.id);
        anchor = this.cutAnchor.copy(anchor).addScaledVector(this.section!.normal, -depth);
        onCut = true;
      }

      // Float along the view ray: same pixel, more depth clearance.
      this.lift.copy(this.localCamera).sub(anchor);
      const span = this.lift.length();
      if (span > 1e-4) this.lift.multiplyScalar(VIEW_LIFT / span);
      else this.lift.set(0, 0, 0);
      marker.dot.position.copy(anchor).add(this.lift);
      marker.pulse.position.copy(marker.dot.position);

      marker.dot.getWorldPosition(this.world);
      this.toCamera.copy(camera.position).sub(this.world).normalize();
      let facing: number;
      if (onCut) {
        facing = this.cutNormal.dot(this.toCamera);
      } else {
        this.outward.copy(this.world).sub(this.center);
        const radius = this.outward.length();
        facing = radius > 1e-4 ? this.outward.divideScalar(radius).dot(this.toCamera) : 1;
        // On long organs (the spinal cord) a dot near one end points away from
        // the centre even when its surface faces the camera; trust the surface.
        const surface = this.surfaceNormal.copy(marker.normal).transformDirection(this.group.matrixWorld).dot(this.toCamera);
        facing = Math.max(facing, surface);
      }
      const target = removed ? 0 : THREE.MathUtils.smoothstep(facing, -0.05, 0.3);

      const active = marker.hotspot.id === selectedId || marker.hotspot.id === hoveredId;
      const emphasisTarget = active ? 1 : 0;
      const ease = 1 - Math.exp(-delta * 12);

      if (Math.abs(target - marker.opacity) > 0.002) settled = false;
      if (Math.abs(emphasisTarget - marker.emphasis) > 0.002) settled = false;
      marker.opacity += (target - marker.opacity) * ease;
      marker.emphasis += (emphasisTarget - marker.emphasis) * ease;

      marker.dot.material.opacity = marker.opacity;
      marker.dot.visible = marker.opacity > 0.01;

      const pending = this.flashes.get(marker.hotspot.id);
      const flash = pending && this.time < pending.until ? pending : null;
      if (flash) {
        const life = (flash.until - this.time) / FLASH_SECONDS;
        marker.pulse.visible = true;
        marker.pulse.material.color.set(flash.correct ? FLASH_CORRECT : FLASH_WRONG);
        // Holds near full strength, then releases — a quick fade is easy to miss.
        marker.pulse.material.opacity = Math.min(1, life * 2.2) * marker.opacity;
        marker.pulse.scale.setScalar(this.pixelScale * (1.35 + (1 - life) * 2.1));
        settled = false;
      } else if (marker.emphasis > 0.01) {
        marker.pulse.material.color.set(marker.hotspot.color);
        marker.pulse.visible = true;
        if (beating || marker.hotspot.id === hoveredId) {
          const beat = (this.time * 0.75) % 1;
          marker.pulse.material.opacity = marker.emphasis * marker.opacity * (1 - beat) * 0.85;
          marker.pulse.scale.setScalar(this.pixelScale * (1.15 + beat * 1.5));
          settled = false;
        } else {
          marker.pulse.material.opacity = marker.emphasis * marker.opacity * 0.42;
          marker.pulse.scale.setScalar(this.pixelScale * 1.6);
        }
      } else if (marker.pulse.visible) {
        marker.pulse.material.color.set(marker.hotspot.color);
        marker.pulse.visible = false;
      }
    }
    this.applyScale();
    return settled;
  }

  /** Only test mesh occlusion for nearby candidates that can win the pick. */
  pick(x: number, y: number, camera: THREE.Camera, width: number, height: number, isOccluded: (world: THREE.Vector3) => boolean) {
    let best: Marker | null = null;
    let bestDistance = 24;
    for (const marker of this.markers) {
      if (marker.opacity < 0.35) continue;
      marker.dot.getWorldPosition(this.world);
      this.projected.copy(this.world).project(camera);
      if (Math.abs(this.projected.z) > 1) continue;
      const px = (this.projected.x * 0.5 + 0.5) * width;
      const py = (-this.projected.y * 0.5 + 0.5) * height;
      const distance = Math.hypot(px - x, py - y);
      if (distance < bestDistance && !isOccluded(this.world)) {
        bestDistance = distance;
        best = marker;
      }
    }
    return best;
  }

  screenPosition(id: string, camera: THREE.PerspectiveCamera, width: number, height: number) {
    const marker = this.markers.find((item) => item.hotspot.id === id);
    if (!marker) return null;
    marker.dot.getWorldPosition(this.projected).project(camera);
    return {
      x: (this.projected.x * 0.5 + 0.5) * width,
      y: (-this.projected.y * 0.5 + 0.5) * height,
      opacity: marker.opacity,
    };
  }

  clear() {
    this.markers.forEach((marker) => {
      marker.dot.material.map?.dispose();
      marker.dot.material.dispose();
      marker.pulse.material.dispose();
    });
    this.markers = [];
    this.group.clear();
    this.group.removeFromParent();
  }

  dispose() {
    this.clear();
    this.ring.dispose();
  }
}

/** Cones, tightest first, used to keep a dot on the side of the organ the
 *  anatomy data actually points at. The last one accepts anything. */
const DIRECTION_CONES = [0.94, 0.82, 0.6, -1.1];

type Candidate = { distance: number; mesh: THREE.Mesh; index: number; point: THREE.Vector3 };

/**
 * Moves each authored hotspot onto the mesh shell so dots sit on the organ
 * instead of floating inside it. Picking the nearest vertex alone can snap a
 * dot through to the far side, so candidates are first filtered by direction
 * from the organ's centre and only then by distance.
 *
 * One linear pass over the vertices, run once per organ — far cheaper and
 * steadier than raycasting a mesh every frame.
 */
function snapToSurface(hotspots: SurfaceHotspot[], pivot: THREE.Group, meshes: THREE.Mesh[]) {
  const targets = hotspots.map((hotspot) => new THREE.Vector3(...hotspot.position));
  const directions = targets.map((target) => target.clone().normalize());
  const tiers: (Candidate | null)[][] = hotspots.map(() => DIRECTION_CONES.map(() => null));
  if (!meshes.length) return targets.map((point) => ({ point, normal: point.clone().normalize() }));

  pivot.updateWorldMatrix(true, true);
  const toPivot = new THREE.Matrix4().copy(pivot.matrixWorld).invert();
  const local = new THREE.Matrix4();
  const vertex = new THREE.Vector3();

  for (const mesh of meshes) {
    const position = mesh.geometry.getAttribute("position");
    if (!position) continue;
    local.multiplyMatrices(toPivot, mesh.matrixWorld);

    for (let i = 0; i < position.count; i += 1) {
      vertex.fromBufferAttribute(position, i).applyMatrix4(local);
      const radius = vertex.length();
      for (let h = 0; h < targets.length; h += 1) {
        const distance = vertex.distanceToSquared(targets[h]);
        const cosine = radius > 1e-5 ? vertex.dot(directions[h]) / radius : 1;
        for (let t = 0; t < DIRECTION_CONES.length; t += 1) {
          if (cosine < DIRECTION_CONES[t]) continue;
          const best = tiers[h][t];
          if (best && best.distance <= distance) continue;
          if (best) {
            best.distance = distance;
            best.mesh = mesh;
            best.index = i;
            best.point.copy(vertex);
          } else {
            tiers[h][t] = { distance, mesh, index: i, point: vertex.clone() };
          }
        }
      }
    }
  }

  const normalMatrix = new THREE.Matrix3();
  return targets.map((target, h) => {
    const normal = new THREE.Vector3();
    const chosen = tiers[h].find(Boolean);
    if (!chosen) return { point: target, normal: normal.copy(target).normalize() };
    const normals = chosen.mesh.geometry.getAttribute("normal");
    if (normals) {
      local.multiplyMatrices(toPivot, chosen.mesh.matrixWorld);
      normalMatrix.getNormalMatrix(local);
      normal.fromBufferAttribute(normals, chosen.index).applyMatrix3(normalMatrix).normalize();
    } else {
      normal.copy(chosen.point).normalize();
    }
    // Lift outwards even when the nearest triangle happens to face inwards.
    if (normal.dot(chosen.point) < 0) normal.negate();
    return { point: chosen.point.addScaledVector(normal, SURFACE_LIFT), normal };
  });
}
