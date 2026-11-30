import { beforeEach, describe, expect, it } from "vitest";
import type { PlayerStateView } from "@teahouse/shared";
import { useAppStore } from "./store.js";

const player = (sessionId: string, x = 0): PlayerStateView => ({
  sessionId,
  name: sessionId,
  avatarUrl: "",
  position: { x, y: 0, z: 0 },
  rotationY: 0,
  animationState: "idle",
});

const initialState = useAppStore.getState();

beforeEach(() => {
  useAppStore.setState(initialState, true);
});

describe("app store", () => {
  it("adds and updates players by session id", () => {
    const { upsertPlayer } = useAppStore.getState();
    upsertPlayer(player("a"));
    upsertPlayer(player("a", 3));

    const { players } = useAppStore.getState();
    expect(players.size).toBe(1);
    expect(players.get("a")?.position.x).toBe(3);
  });

  it("replaces the players map instead of mutating it, so React re-renders", () => {
    const before = useAppStore.getState().players;
    useAppStore.getState().upsertPlayer(player("a"));
    expect(useAppStore.getState().players).not.toBe(before);
    expect(before.size).toBe(0);
  });

  it("removes players", () => {
    const { setPlayers, removePlayer } = useAppStore.getState();
    setPlayers([player("a"), player("b")]);
    removePlayer("a");
    expect([...useAppStore.getState().players.keys()]).toEqual(["b"]);
  });
});
