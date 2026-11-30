export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// Only the parts of AudioListener / PannerNode used here, so tests can pass plain objects.
interface Param {
  value: number;
}

export interface ListenerLike {
  positionX: Param;
  positionY: Param;
  positionZ: Param;
  forwardX: Param;
  forwardY: Param;
  forwardZ: Param;
  upX: Param;
  upY: Param;
  upZ: Param;
}

export interface PannerLike {
  positionX: Param;
  positionY: Param;
  positionZ: Param;
}

export function applyListenerPose(listener: ListenerLike, position: Vec3, forward: Vec3): void {
  listener.positionX.value = position.x;
  listener.positionY.value = position.y;
  listener.positionZ.value = position.z;
  listener.forwardX.value = forward.x;
  listener.forwardY.value = forward.y;
  listener.forwardZ.value = forward.z;
  listener.upX.value = 0;
  listener.upY.value = 1;
  listener.upZ.value = 0;
}

/** Moves each panner to its speaker. Panners without a known position stay where they are. */
export function applyPannerPositions(
  panners: ReadonlyMap<string, PannerLike>,
  positions: ReadonlyMap<string, Vec3>,
): void {
  for (const [identity, panner] of panners) {
    const position = positions.get(identity);
    if (!position) continue;
    panner.positionX.value = position.x;
    panner.positionY.value = position.y;
    panner.positionZ.value = position.z;
  }
}
