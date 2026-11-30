import { Room, validate, type Client } from "@colyseus/core";
import { AccessToken } from "livekit-server-sdk";
import {
  InteractRequestSchema,
  JoinOptionsSchema,
  PoseUpdateSchema,
  RoomState,
  SitRequestSchema,
  type VoiceTokenMessage,
} from "@teahouse/shared";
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

const rules = rulesFromSpec(loadRoomSpec());

const livekit = {
  url: process.env.LIVEKIT_URL ?? "",
  apiKey: process.env.LIVEKIT_API_KEY ?? "",
  apiSecret: process.env.LIVEKIT_API_SECRET ?? "",
};
const voiceEnabled = Boolean(livekit.url && livekit.apiKey && livekit.apiSecret);

export class TeaHouseRoom extends Room<{ state: RoomState }> {
  state = new RoomState();
  maxClients = 16;
  patchRate = 1000 / 20;

  // Invalid payloads never reach the handlers: `validate` disconnects the client.
  messages = {
    pose: validate(PoseUpdateSchema, (client: Client, pose) => {
      applyPose(this.state, rules, client.sessionId, pose);
    }),
    sit: validate(SitRequestSchema, (client: Client, { sitPointId }) => {
      sit(this.state, rules, client.sessionId, sitPointId);
    }),
    stand: (client: Client) => {
      stand(this.state, client.sessionId);
    },
    interact: validate(InteractRequestSchema, (client: Client, { interactableId }) => {
      toggleHold(this.state, rules, client.sessionId, interactableId);
    }),
  };

  onJoin(client: Client, options: unknown) {
    // Throwing here rejects the join and the client gets the error message.
    const identity = JoinOptionsSchema.parse(options);
    addPlayer(this.state, rules, client.sessionId, identity, Date.now());
    console.log(`[teahouse] ${identity.name} joined, ${this.state.players.size} in the room`);

    if (voiceEnabled) {
      this.sendVoiceToken(client, identity.name).catch((err: unknown) => {
        console.warn("[teahouse] could not issue a LiveKit token", err);
      });
    }
  }

  onLeave(client: Client) {
    removePlayer(this.state, client.sessionId);
    console.log(`[teahouse] ${client.sessionId} left, ${this.state.players.size} in the room`);
  }

  private async sendVoiceToken(client: Client, displayName: string) {
    // Identity has to be unique per LiveKit room, so it is the session id, not the
    // display name. The client also uses it to match audio tracks to avatars.
    const token = new AccessToken(livekit.apiKey, livekit.apiSecret, {
      identity: client.sessionId,
      name: displayName,
      ttl: 60 * 60,
    });
    token.addGrant({ room: this.roomId, roomJoin: true, canPublish: true, canSubscribe: true });

    const message: VoiceTokenMessage = {
      url: livekit.url,
      token: await token.toJwt(),
      room: this.roomId,
    };
    client.send("livekit-token", message);
  }
}
