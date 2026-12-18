import * as THREE from "three";
import { PIXELS_PER_UNIT } from "@/manim/utils/units";
import type { Vector3Data } from "./utils/types3d";

/*
|--------------------------------------------------------------------------
| camera3d.ts
|--------------------------------------------------------------------------
|
| The single place that maps 3D world units to screen pixels.
|
| The camera orbits a focus point (`target`) using spherical/polar angles and
| is framed so that, on the focus plane, one world unit spans `PIXELS_PER_UNIT`
| (50) CSS pixels. That keeps 2D and 3D scenes visually consistent and makes
| `position` values portable between them.
|
| Angles use the common spherical convention:
| - `phi` is the polar angle from +Y (0° = top, 90° = equator, 180° = bottom)
| - `theta` is the azimuth from +Z toward +X
| The default (theta 0°, phi 90°) looks straight down -z, matching the original
| front-on view.
|
*/

export interface Camera3DOptions {
  /** Vertical field of view in degrees. Defaults to 45. */
  fov?: number;
  /** Focus point in world units. Defaults to the origin. */
  target?: Vector3Data;
  /** Azimuth angle in degrees (from +Z toward +X). Defaults to 0. */
  theta?: number;
  /** Polar angle in degrees from +Y. Defaults to 90. */
  phi?: number;
}

export class Camera3D {
  readonly camera: THREE.PerspectiveCamera;

  /** Point the camera looks at; also the centre of the focus plane. */
  readonly target = new THREE.Vector3();

  /** Azimuth angle in degrees (from +Z toward +X). */
  theta = 0;

  /** Polar angle in degrees from +Y (clamped away from the poles). */
  phi = 90;

  /** Logical (CSS pixel) viewport size. */
  width = 1;

  height = 1;

  pixelRatio = 1;

  constructor(options: Camera3DOptions = {}) {
    this.camera = new THREE.PerspectiveCamera(options.fov ?? 45, 1, 0.01, 5000);

    if (options.target) {
      this.target.set(options.target.x, options.target.y, options.target.z);
    }
    if (options.theta !== undefined) {
      this.theta = options.theta;
    }
    if (options.phi !== undefined) {
      this.phi = options.phi;
    }

    this.frame();
  }

  /** CSS-pixel distance between the viewport centre and one world unit. */
  get unitSize(): number {
    return PIXELS_PER_UNIT;
  }

  /**
   * Camera distance from the focus plane that makes one unit equal
   * `PIXELS_PER_UNIT` CSS pixels at the current viewport height.
   */
  get distance(): number {
    const halfFov = THREE.MathUtils.degToRad(this.camera.fov) / 2;

    return this.height / PIXELS_PER_UNIT / (2 * Math.tan(halfFov));
  }

  resize(width: number, height: number, pixelRatio = 1): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.pixelRatio = Math.max(1, pixelRatio);
    this.camera.aspect = this.width / this.height;
    this.frame();
  }

  setTarget(target: Vector3Data): void {
    this.target.set(target.x, target.y, target.z);
    this.frame();
  }

  setOrbit(theta: number, phi: number): void {
    this.theta = theta;
    // Clamp away from the exact poles to keep the up vector stable.
    this.phi = Math.min(179, Math.max(1, phi));
    this.frame();
  }

  /** Recompute camera placement and the projection matrix. */
  frame(): void {
    const distance = this.distance;

    // Keep the depth range proportional to the framing distance so precision
    // does not collapse when the viewport grows.
    this.camera.near = Math.max(0.01, distance / 1000);
    this.camera.far = Math.max(100, distance * 1000);

    const phiRad = THREE.MathUtils.degToRad(this.phi);
    const thetaRad = THREE.MathUtils.degToRad(this.theta);
    const sinPhi = Math.sin(phiRad);

    this.camera.position.set(
      this.target.x + distance * sinPhi * Math.sin(thetaRad),
      this.target.y + distance * Math.cos(phiRad),
      this.target.z + distance * sinPhi * Math.cos(thetaRad),
    );
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this.target);
    this.camera.updateProjectionMatrix();
  }

  /**
   * Project a world point to CSS pixels relative to the canvas top-left.
   * `project()` needs current world matrices, so refresh them first rather
   * than assuming a render has already happened.
   */
  worldToScreen(point: Vector3Data): { x: number; y: number } {
    this.camera.updateMatrixWorld();

    const projected = new THREE.Vector3(point.x, point.y, point.z).project(
      this.camera,
    );

    return {
      x: ((projected.x + 1) / 2) * this.width,
      y: ((1 - projected.y) / 2) * this.height,
    };
  }
}
