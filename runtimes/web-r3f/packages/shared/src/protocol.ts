/**
 * Messages between the Colyseus client and server.
 *
 * The zod schemas are the source of truth: the server validates every
 * incoming message against them, and the TypeScript types are inferred.
 */
import { z } from "zod";

export const ROOM_NAME = "teahouse" as const;
export const POSE_HZ = 15;
export const MAX_NAME_LENGTH = 32;

export const AnimationStateSchema = z.enum(["idle", "walking", "running", "sitting", "wave"]);
export type AnimationState = z.infer<typeof AnimationStateSchema>;

// z.number() rejects NaN and Infinity, so a broken client can't poison positions.
export const Vec3Schema = z.object({ x: z.number(), y: z.number(), z: z.number() });
export type Vec3Value = z.infer<typeof Vec3Schema>;

const idSchema = z.string().min(1).max(64);

export const PoseUpdateSchema = z.object({
  position: Vec3Schema,
  /** Yaw in radians, same as three.js `rotation.y`. */
  rotationY: z.number(),
  animationState: AnimationStateSchema,
});
export type PoseUpdate = z.infer<typeof PoseUpdateSchema>;

export const JoinOptionsSchema = z.object({
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  avatarUrl: z.union([z.url({ protocol: /^https?$/ }), z.literal("")]).default(""),
});
/** What the client sends; avatarUrl may be left out. */
export type JoinOptions = z.input<typeof JoinOptionsSchema>;

export const SitRequestSchema = z.object({ sitPointId: idSchema });
export type SitRequest = z.infer<typeof SitRequestSchema>;

export const InteractRequestSchema = z.object({ interactableId: idSchema });
export type InteractRequest = z.infer<typeof InteractRequestSchema>;

/** Sent by the server to a client right after it joins, when voice is configured. */
export interface VoiceTokenMessage {
  url: string;
  token: string;
  room: string;
}

/** A player as the client sees it, mapped out of the synced Colyseus state. */
export interface PlayerStateView {
  sessionId: string;
  name: string;
  avatarUrl: string;
  position: Vec3Value;
  rotationY: number;
  animationState: AnimationState;
  sittingOn?: string;
  holdingPropId?: string;
}
