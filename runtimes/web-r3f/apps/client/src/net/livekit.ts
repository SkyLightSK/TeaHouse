import {
  RemoteAudioTrack,
  Room,
  RoomEvent,
  type RemoteParticipant,
  type RemoteTrack,
  type RemoteTrackPublication,
} from "livekit-client";
import { useAppStore } from "../store.js";
import { applyListenerPose, applyPannerPositions, type Vec3 } from "./spatial.js";

let room: Room | null = null;
let audioContext: AudioContext | null = null;

/**
 * One panner per remote participant. The key is the LiveKit identity, which the
 * server sets to the Colyseus session id, so it matches the players in the store.
 */
const panners = new Map<string, PannerNode>();

export async function connectVoice(url: string, token: string): Promise<void> {
  if (room) return;

  audioContext = new AudioContext();
  room = new Room({
    adaptiveStream: true,
    dynacast: true,
    audioCaptureDefaults: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
    // Route remote audio through our AudioContext so each track can get a panner.
    webAudioMix: { audioContext },
  });
  room.on(RoomEvent.TrackSubscribed, onTrackSubscribed);
  room.on(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);

  await room.connect(url, token);
  // The page already had a click (the join button), so the browser lets audio start.
  await audioContext.resume();
  await room.localParticipant.setMicrophoneEnabled(true);
  useAppStore.getState().setVoiceConnected(true);
}

export async function disconnectVoice(): Promise<void> {
  await room?.disconnect();
  room = null;
  panners.clear();
  await audioContext?.close();
  audioContext = null;
  useAppStore.getState().setVoiceConnected(false);
}

function onTrackSubscribed(
  track: RemoteTrack,
  _publication: RemoteTrackPublication,
  participant: RemoteParticipant,
) {
  if (!(track instanceof RemoteAudioTrack) || !audioContext) return;

  const panner = new PannerNode(audioContext, {
    panningModel: "HRTF",
    distanceModel: "inverse",
    refDistance: 1,
    rolloffFactor: 1.2,
    maxDistance: 20,
  });
  panners.set(participant.identity, panner);
  track.setWebAudioPlugins([panner]);
  // With webAudioMix the element stays muted; it only keeps the stream flowing.
  track.attach();
}

function onTrackUnsubscribed(
  track: RemoteTrack,
  _publication: RemoteTrackPublication,
  participant: RemoteParticipant,
) {
  if (!(track instanceof RemoteAudioTrack)) return;
  track.detach();
  panners.delete(participant.identity);
}

/** Called every frame with the camera pose and the other players' head positions. */
export function updateSpatialPositions(
  listenerPosition: Vec3,
  listenerForward: Vec3,
  speakerPositions: ReadonlyMap<string, Vec3>,
): void {
  if (!audioContext || panners.size === 0) return;
  applyListenerPose(audioContext.listener, listenerPosition, listenerForward);
  applyPannerPositions(panners, speakerPositions);
}
