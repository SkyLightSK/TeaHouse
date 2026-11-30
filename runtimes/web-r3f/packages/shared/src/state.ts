/**
 * The synced room state. The server writes it, Colyseus sends the changes, and
 * the client decodes into the same classes, so both sides share one definition.
 */
import { schema, t, type SchemaType } from "@colyseus/schema";
import type { AnimationState } from "./protocol.js";

export const Vec3State = schema(
  {
    x: t.number().default(0),
    y: t.number().default(0),
    z: t.number().default(0),
  },
  "Vec3",
);
export type Vec3State = SchemaType<typeof Vec3State>;

export const Player = schema(
  {
    sessionId: t.string().default(""),
    name: t.string().default(""),
    avatarUrl: t.string().default(""),
    position: t.ref(Vec3State),
    /** Radians */
    rotationY: t.number().default(0),
    animationState: t.string<AnimationState>().default("idle"),
    /** Sit point id, or "" when standing */
    sittingOn: t.string().default(""),
    /** Interactable id, or "" when the hands are empty */
    holdingPropId: t.string().default(""),
    joinedAt: t.number().default(0),
  },
  "Player",
);
export type Player = SchemaType<typeof Player>;

export const PropState = schema(
  {
    id: t.string().default(""),
    /** Session id of the player holding it, or "" */
    heldBy: t.string().default(""),
  },
  "PropState",
);
export type PropState = SchemaType<typeof PropState>;

export const RoomState = schema(
  {
    players: t.map(Player),
    props: t.map(PropState),
    /** sit point id -> session id */
    seatOccupancy: t.map("string"),
  },
  "RoomState",
);
export type RoomState = SchemaType<typeof RoomState>;
