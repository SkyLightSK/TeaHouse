import { boot, type ColyseusTestServer } from "@colyseus/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ROOM_NAME } from "@teahouse/shared";
import { createServer } from "../app.js";
import type { TeaHouseRoom } from "./TeaHouseRoom.js";

// Real seat from spec/teahouse.room.json
const SEAT = "tearoom_couch_west";

let colyseus: ColyseusTestServer;

beforeAll(async () => {
  colyseus = await boot(createServer());
});

afterAll(async () => {
  await colyseus.shutdown();
});

beforeEach(async () => {
  await colyseus.cleanup();
});

async function createRoom() {
  return colyseus.createRoom<TeaHouseRoom>(ROOM_NAME, {});
}

async function until(condition: () => boolean, timeoutMs = 2000) {
  const started = Date.now();
  while (!condition()) {
    if (Date.now() - started > timeoutMs) throw new Error("condition not met in time");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe("TeaHouseRoom", () => {
  it("adds joining players to the synced state", async () => {
    const room = await createRoom();
    const alice = await colyseus.connectTo(room, { name: "Alice" });
    await colyseus.connectTo(room, { name: "Bob" });

    await alice.waitForNextPatch();
    expect(room.state.players.size).toBe(2);
    expect(alice.state.players.get(alice.sessionId)?.name).toBe("Alice");
  });

  it("rejects a join without a name", async () => {
    const room = await createRoom();
    await expect(colyseus.connectTo(room, { name: "   " })).rejects.toThrow();
    expect(room.state.players.size).toBe(0);
  });

  it("gives a contested seat to only one player", async () => {
    const room = await createRoom();
    const alice = await colyseus.connectTo(room, { name: "Alice" });
    const bob = await colyseus.connectTo(room, { name: "Bob" });

    alice.send("sit", { sitPointId: SEAT });
    bob.send("sit", { sitPointId: SEAT });
    await until(() => room.state.seatOccupancy.has(SEAT));
    await room.waitForNextPatch();

    const seated = [alice, bob].filter(
      (c) => room.state.players.get(c.sessionId)?.sittingOn === SEAT,
    );
    expect(seated).toHaveLength(1);
  });

  it("frees the seat when the player leaves", async () => {
    const room = await createRoom();
    const alice = await colyseus.connectTo(room, { name: "Alice" });
    await colyseus.connectTo(room, { name: "Bob" });

    alice.send("sit", { sitPointId: SEAT });
    await until(() => room.state.seatOccupancy.has(SEAT));
    await alice.leave();

    await until(() => !room.state.seatOccupancy.has(SEAT));
    expect(room.state.players.size).toBe(1);
  });

  it("disconnects a client that sends a malformed pose", async () => {
    const room = await createRoom();
    const alice = await colyseus.connectTo(room, { name: "Alice" });
    const left = new Promise<number>((resolve) => alice.onLeave.once(resolve));

    // @ts-expect-error a malformed payload on purpose
    alice.send("pose", { position: { x: "not a number" } });

    expect(await left).toBeGreaterThanOrEqual(4000);
    await until(() => room.state.players.size === 0);
  });
});
