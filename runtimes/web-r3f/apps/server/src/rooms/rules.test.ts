import { describe, expect, it } from "vitest";
import { RoomState, type PoseUpdate, type RoomSpec } from "@teahouse/shared";
import { loadRoomSpec } from "../spec.js";
import {
  addPlayer,
  applyPose,
  removePlayer,
  rulesFromSpec,
  sit,
  stand,
  toggleHold,
} from "./rules.js";

const spec: RoomSpec = {
  version: "1",
  id: "test-room",
  name: "Test room",
  scale: "meters",
  up: "+Y",
  geometry: { shell: { src: "room.glb", format: "glb" } },
  spawnPoints: [{ id: "door", position: [0, 0, 3], rotationY: 180 }],
  sitPoints: [
    { id: "couch", position: [1, 0.4, 0], rotationY: 0, kind: "couch" },
    { id: "stool", position: [-1, 0.4, 0], rotationY: 0, kind: "stool" },
  ],
  interactables: [
    { id: "cup_1", position: [0, 0.7, 0], kind: "pickup" },
    { id: "cup_2", position: [0.2, 0.7, 0], kind: "pickup" },
  ],
  rooms: [
    { id: "hall", name: "Hall", center: [0, 0], size: [10, 8], floorY: 0, ceilingHeight: 3 },
    { id: "cellar", name: "Cellar", center: [8, 0], size: [6, 4], floorY: -1 },
  ],
};

const rules = rulesFromSpec(spec);

function roomWith(...sessionIds: string[]) {
  const state = new RoomState();
  for (const id of sessionIds) addPlayer(state, rules, id, { name: id, avatarUrl: "" }, 0);
  return state;
}

const pose = (x: number, y: number, z: number): PoseUpdate => ({
  position: { x, y, z },
  rotationY: 0.5,
  animationState: "walking",
});

describe("rulesFromSpec", () => {
  it("builds the bounds from the rooms plus a margin", () => {
    expect(rules.bounds).toEqual({
      x: { min: -6, max: 12 },
      y: { min: -2, max: 4 },
      z: { min: -5, max: 5 },
    });
  });

  it("converts the spawn rotation from degrees to radians", () => {
    expect(rules.spawn.rotationY).toBeCloseTo(Math.PI);
  });

  it("works with the real tea house spec", () => {
    const real = rulesFromSpec(loadRoomSpec());
    const { x, y, z } = real.spawn;
    expect(x).toBeGreaterThanOrEqual(real.bounds.x.min);
    expect(x).toBeLessThanOrEqual(real.bounds.x.max);
    expect(y).toBeGreaterThanOrEqual(real.bounds.y.min);
    expect(z).toBeGreaterThanOrEqual(real.bounds.z.min);
    expect(z).toBeLessThanOrEqual(real.bounds.z.max);
    expect(real.sitPointIds.size).toBeGreaterThan(0);
  });
});

describe("addPlayer / removePlayer", () => {
  it("puts a new player on the spawn point", () => {
    const state = roomWith("a");
    const player = state.players.get("a")!;
    expect([player.position.x, player.position.y, player.position.z]).toEqual([0, 0, 3]);
  });

  it("frees the seat and the held cup when a player leaves", () => {
    const state = roomWith("a", "b");
    sit(state, rules, "a", "couch");
    toggleHold(state, rules, "a", "cup_1");

    removePlayer(state, "a");

    expect(state.players.has("a")).toBe(false);
    expect(state.seatOccupancy.has("couch")).toBe(false);
    expect(state.props.get("cup_1")!.heldBy).toBe("");
    expect(sit(state, rules, "b", "couch")).toBe(true);
  });
});

describe("applyPose", () => {
  it("moves the player", () => {
    const state = roomWith("a");
    applyPose(state, rules, "a", pose(2, 0, -1));
    const player = state.players.get("a")!;
    expect([player.position.x, player.position.z]).toEqual([2, -1]);
    expect(player.animationState).toBe("walking");
  });

  it("keeps the player inside the building", () => {
    const state = roomWith("a");
    applyPose(state, rules, "a", pose(500, -40, 3));
    const player = state.players.get("a")!;
    expect(player.position.x).toBe(12);
    expect(player.position.y).toBe(-2);
  });

  it("ignores updates while the player is sitting", () => {
    const state = roomWith("a");
    sit(state, rules, "a", "couch");
    applyPose(state, rules, "a", pose(2, 0, -1));
    expect(state.players.get("a")!.position.x).toBe(0);
    expect(state.players.get("a")!.animationState).toBe("sitting");
  });
});

describe("sit / stand", () => {
  it("lets only one player sit on a seat", () => {
    const state = roomWith("a", "b");
    expect(sit(state, rules, "a", "couch")).toBe(true);
    expect(sit(state, rules, "b", "couch")).toBe(false);
    expect(state.players.get("b")!.sittingOn).toBe("");
  });

  it("frees the old seat when a player moves to another one", () => {
    const state = roomWith("a");
    sit(state, rules, "a", "couch");
    sit(state, rules, "a", "stool");
    expect(state.seatOccupancy.has("couch")).toBe(false);
    expect(state.seatOccupancy.get("stool")).toBe("a");
  });

  it("rejects seats that are not in the spec", () => {
    const state = roomWith("a");
    expect(sit(state, rules, "a", "made-up-seat")).toBe(false);
    expect(state.seatOccupancy.size).toBe(0);
  });

  it("standing up frees the seat", () => {
    const state = roomWith("a");
    sit(state, rules, "a", "couch");
    stand(state, "a");
    expect(state.seatOccupancy.has("couch")).toBe(false);
    expect(state.players.get("a")!.animationState).toBe("idle");
  });
});

describe("toggleHold", () => {
  it("picks a cup up and puts it down again", () => {
    const state = roomWith("a");
    expect(toggleHold(state, rules, "a", "cup_1")).toBe(true);
    expect(state.props.get("cup_1")!.heldBy).toBe("a");

    expect(toggleHold(state, rules, "a", "cup_1")).toBe(true);
    expect(state.props.get("cup_1")!.heldBy).toBe("");
    expect(state.players.get("a")!.holdingPropId).toBe("");
  });

  it("does not take a cup out of someone else's hand", () => {
    const state = roomWith("a", "b");
    toggleHold(state, rules, "a", "cup_1");
    expect(toggleHold(state, rules, "b", "cup_1")).toBe(false);
    expect(state.props.get("cup_1")!.heldBy).toBe("a");
  });

  it("puts the first cup down when the player picks up a second one", () => {
    const state = roomWith("a");
    toggleHold(state, rules, "a", "cup_1");
    toggleHold(state, rules, "a", "cup_2");
    expect(state.props.get("cup_1")!.heldBy).toBe("");
    expect(state.props.get("cup_2")!.heldBy).toBe("a");
  });

  it("ignores props that are not in the spec", () => {
    const state = roomWith("a");
    expect(toggleHold(state, rules, "a", "anything")).toBe(false);
    expect(state.props.size).toBe(0);
  });
});
