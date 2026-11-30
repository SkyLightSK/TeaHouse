import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { updateSpatialPositions } from "../net/livekit.js";
import type { Vec3 } from "../net/spatial.js";
import { useAppStore } from "../store.js";

// Player positions are at the feet; voices should come from the head.
const HEAD_HEIGHT = 1.55;

/** Keeps the voice panners in sync with where everyone is standing. */
export function SpatialAudio() {
  const forward = useMemo(() => new THREE.Vector3(), []);
  const speakers = useMemo(() => new Map<string, Vec3>(), []);

  useFrame(({ camera }) => {
    const { voiceConnected, players, mySessionId } = useAppStore.getState();
    if (!voiceConnected) return;

    speakers.clear();
    for (const player of players.values()) {
      if (player.sessionId === mySessionId) continue;
      const { x, y, z } = player.position;
      speakers.set(player.sessionId, { x, y: y + HEAD_HEIGHT, z });
    }

    camera.getWorldDirection(forward);
    updateSpatialPositions(camera.position, forward, speakers);
  });

  return null;
}
