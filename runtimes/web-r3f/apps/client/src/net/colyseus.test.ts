import { describe, expect, it } from "vitest";
import { Player } from "@teahouse/shared";
import { toPlayerView } from "./colyseus.js";

describe("toPlayerView", () => {
  it("copies the synced player into a plain object", () => {
    const synced = new Player();
    synced.name = "Alice";
    synced.position.x = 1;
    synced.position.z = -2;
    synced.sittingOn = "couch";

    const view = toPlayerView("abc", synced);

    expect(view).toEqual({
      sessionId: "abc",
      name: "Alice",
      avatarUrl: "",
      position: { x: 1, y: 0, z: -2 },
      rotationY: 0,
      animationState: "idle",
      sittingOn: "couch",
      holdingPropId: undefined,
    });
    // a copy, so later schema changes don't leak into the store
    expect(view.position).not.toBe(synced.position);
  });
});
