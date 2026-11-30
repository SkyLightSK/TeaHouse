import { describe, expect, it } from "vitest";
import { applyListenerPose, applyPannerPositions, type PannerLike } from "./spatial.js";

const param = () => ({ value: 0 });
const panner = (): PannerLike => ({ positionX: param(), positionY: param(), positionZ: param() });

describe("applyListenerPose", () => {
  it("copies position and facing, with +Y as up", () => {
    const listener = {
      positionX: param(),
      positionY: param(),
      positionZ: param(),
      forwardX: param(),
      forwardY: param(),
      forwardZ: param(),
      upX: param(),
      upY: param(),
      upZ: param(),
    };

    applyListenerPose(listener, { x: 1, y: 1.6, z: -2 }, { x: 0, y: 0, z: -1 });

    expect([listener.positionX.value, listener.positionY.value, listener.positionZ.value]).toEqual([
      1, 1.6, -2,
    ]);
    expect([listener.forwardX.value, listener.forwardY.value, listener.forwardZ.value]).toEqual([
      0, 0, -1,
    ]);
    expect([listener.upX.value, listener.upY.value, listener.upZ.value]).toEqual([0, 1, 0]);
  });
});

describe("applyPannerPositions", () => {
  it("moves every panner to its speaker's position", () => {
    const alice = panner();
    const bob = panner();

    applyPannerPositions(
      new Map([
        ["alice", alice],
        ["bob", bob],
      ]),
      new Map([
        ["alice", { x: 2, y: 1.5, z: 3 }],
        ["bob", { x: -1, y: 1.5, z: 0 }],
      ]),
    );

    expect([alice.positionX.value, alice.positionZ.value]).toEqual([2, 3]);
    expect([bob.positionX.value, bob.positionZ.value]).toEqual([-1, 0]);
  });

  it("leaves a panner alone when its speaker has no position yet", () => {
    const carol = panner();
    carol.positionX.value = 5;

    applyPannerPositions(new Map([["carol", carol]]), new Map());

    expect(carol.positionX.value).toBe(5);
  });
});
