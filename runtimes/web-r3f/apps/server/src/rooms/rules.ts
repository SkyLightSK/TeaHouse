import {
  Player,
  PropState,
  type PoseUpdate,
  type RoomSpec,
  type RoomState,
} from "@teahouse/shared";

interface Range {
  min: number;
  max: number;
}

export interface Bounds {
  x: Range;
  y: Range;
  z: Range;
}

export interface RoomRules {
  sitPointIds: ReadonlySet<string>;
  interactableIds: ReadonlySet<string>;
  /** Players are kept inside this box, so a client can't teleport anywhere. */
  bounds: Bounds;
  spawn: { x: number; y: number; z: number; rotationY: number };
}

const DEFAULT_CEILING = 2.8;
// Some slack around the walls and above the ceiling for jumps.
const MARGIN = 1;

export function rulesFromSpec(spec: RoomSpec): RoomRules {
  const spawn = spec.spawnPoints[0];
  if (!spawn) throw new Error(`Room spec "${spec.id}" has no spawn points`);

  return {
    sitPointIds: new Set(spec.sitPoints?.map((s) => s.id)),
    interactableIds: new Set(spec.interactables?.map((i) => i.id)),
    bounds: boundsOf(spec),
    spawn: {
      x: spawn.position[0],
      y: spawn.position[1],
      z: spawn.position[2],
      // The spec stores degrees, the protocol uses radians.
      rotationY: (spawn.rotationY * Math.PI) / 180,
    },
  };
}

function boundsOf(spec: RoomSpec): Bounds {
  const rooms = spec.rooms ?? [];
  if (rooms.length > 0) {
    const xs = rooms.flatMap((r) => [r.center[0] - r.size[0] / 2, r.center[0] + r.size[0] / 2]);
    const zs = rooms.flatMap((r) => [r.center[1] - r.size[1] / 2, r.center[1] + r.size[1] / 2]);
    const floors = rooms.map((r) => r.floorY);
    const ceilings = rooms.map((r) => r.floorY + (r.ceilingHeight ?? DEFAULT_CEILING));
    return {
      x: { min: Math.min(...xs) - MARGIN, max: Math.max(...xs) + MARGIN },
      y: { min: Math.min(...floors) - MARGIN, max: Math.max(...ceilings) + MARGIN },
      z: { min: Math.min(...zs) - MARGIN, max: Math.max(...zs) + MARGIN },
    };
  }

  if (spec.dimensions) {
    const { width, length, height } = spec.dimensions;
    return {
      x: { min: -width / 2 - MARGIN, max: width / 2 + MARGIN },
      y: { min: -MARGIN, max: height + MARGIN },
      z: { min: -length / 2 - MARGIN, max: length / 2 + MARGIN },
    };
  }

  const open = { min: -Infinity, max: Infinity };
  return { x: open, y: open, z: open };
}

const clamp = (value: number, { min, max }: Range) => Math.min(max, Math.max(min, value));

export function addPlayer(
  state: RoomState,
  rules: RoomRules,
  sessionId: string,
  identity: { name: string; avatarUrl: string },
  now: number,
): Player {
  const player = new Player();
  player.sessionId = sessionId;
  player.name = identity.name;
  player.avatarUrl = identity.avatarUrl;
  player.position.x = rules.spawn.x;
  player.position.y = rules.spawn.y;
  player.position.z = rules.spawn.z;
  player.rotationY = rules.spawn.rotationY;
  player.joinedAt = now;
  state.players.set(sessionId, player);
  return player;
}

/** Frees the player's seat and whatever they were holding. */
export function removePlayer(state: RoomState, sessionId: string): void {
  const player = state.players.get(sessionId);
  if (!player) return;
  if (player.sittingOn) state.seatOccupancy.delete(player.sittingOn);
  if (player.holdingPropId) {
    const prop = state.props.get(player.holdingPropId);
    if (prop) prop.heldBy = "";
  }
  state.players.delete(sessionId);
}

export function applyPose(
  state: RoomState,
  rules: RoomRules,
  sessionId: string,
  pose: PoseUpdate,
): void {
  const player = state.players.get(sessionId);
  // A seated player's position is the seat's, so their own updates are ignored.
  if (!player || player.sittingOn) return;
  player.position.x = clamp(pose.position.x, rules.bounds.x);
  player.position.y = clamp(pose.position.y, rules.bounds.y);
  player.position.z = clamp(pose.position.z, rules.bounds.z);
  player.rotationY = pose.rotationY;
  player.animationState = pose.animationState;
}

/** Returns false when the seat doesn't exist or someone else is on it. */
export function sit(
  state: RoomState,
  rules: RoomRules,
  sessionId: string,
  sitPointId: string,
): boolean {
  const player = state.players.get(sessionId);
  if (!player || !rules.sitPointIds.has(sitPointId)) return false;

  const occupant = state.seatOccupancy.get(sitPointId);
  if (occupant && occupant !== sessionId) return false;

  if (player.sittingOn) state.seatOccupancy.delete(player.sittingOn);
  player.sittingOn = sitPointId;
  player.animationState = "sitting";
  state.seatOccupancy.set(sitPointId, sessionId);
  return true;
}

export function stand(state: RoomState, sessionId: string): void {
  const player = state.players.get(sessionId);
  if (!player) return;
  if (player.sittingOn) {
    state.seatOccupancy.delete(player.sittingOn);
    player.sittingOn = "";
  }
  player.animationState = "idle";
}

/**
 * Picks the prop up, or puts it down if this player already holds it.
 * Returns false when the prop doesn't exist or someone else holds it.
 */
export function toggleHold(
  state: RoomState,
  rules: RoomRules,
  sessionId: string,
  interactableId: string,
): boolean {
  const player = state.players.get(sessionId);
  if (!player || !rules.interactableIds.has(interactableId)) return false;

  let prop = state.props.get(interactableId);
  if (!prop) {
    prop = new PropState();
    prop.id = interactableId;
    state.props.set(interactableId, prop);
  }

  if (prop.heldBy === sessionId) {
    prop.heldBy = "";
    player.holdingPropId = "";
    return true;
  }
  if (prop.heldBy) return false;

  // One thing at a time: drop whatever the player was holding before.
  if (player.holdingPropId) {
    const previous = state.props.get(player.holdingPropId);
    if (previous) previous.heldBy = "";
  }
  prop.heldBy = sessionId;
  player.holdingPropId = interactableId;
  return true;
}
