import { Callbacks, Client, type Room } from "@colyseus/sdk";
import {
  ROOM_NAME,
  RoomState,
  type JoinOptions,
  type Player,
  type PlayerStateView,
  type PoseUpdate,
  type VoiceTokenMessage,
} from "@teahouse/shared";
import { config } from "../config.js";
import { useAppStore } from "../store.js";
import type { NetworkApi } from "./networkContext.js";

let activeRoom: Room | null = null;

export async function connect(options: JoinOptions): Promise<NetworkApi> {
  const client = new Client(config.serverUrl);
  const room = await client.joinOrCreate(ROOM_NAME, options, RoomState);
  activeRoom = room;

  const store = useAppStore.getState();
  store.setSessionId(room.sessionId);

  const callbacks = Callbacks.get<RoomState>(room);

  callbacks.onAdd("players", (player, sessionId) => {
    const sync = () => useAppStore.getState().upsertPlayer(toPlayerView(sessionId, player));
    sync();
    callbacks.onChange(player, sync);
    callbacks.onChange(player.position, sync);
  });

  callbacks.onRemove("players", (_player, sessionId) => {
    useAppStore.getState().removePlayer(sessionId);
  });

  room.onMessage("livekit-token", (msg: VoiceTokenMessage) => {
    useAppStore.getState().setVoice(msg.url, msg.token);
  });

  room.onLeave(() => {
    const store = useAppStore.getState();
    store.setSessionId(null);
    store.setJoined(false);
    store.setPlayers([]);
    activeRoom = null;
  });

  return {
    sendPose: (pose: PoseUpdate) => room.send("pose", pose),
    sit: (sitPointId: string) => room.send("sit", { sitPointId }),
    stand: () => room.send("stand"),
    interact: (interactableId: string) => room.send("interact", { interactableId }),
    leave: () => void room.leave(),
  };
}

export function disconnect(): void {
  void activeRoom?.leave();
  activeRoom = null;
}

export function toPlayerView(sessionId: string, player: Player): PlayerStateView {
  return {
    sessionId,
    name: player.name,
    avatarUrl: player.avatarUrl,
    position: { x: player.position.x, y: player.position.y, z: player.position.z },
    rotationY: player.rotationY,
    animationState: player.animationState,
    sittingOn: player.sittingOn || undefined,
    holdingPropId: player.holdingPropId || undefined,
  };
}
