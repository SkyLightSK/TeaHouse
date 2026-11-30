import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { RoomSpec } from "@teahouse/shared";

// Same relative path from src/ and from dist/: up to the repo root.
const DEFAULT_SPEC_PATH = fileURLToPath(
  new URL("../../../../../spec/teahouse.room.json", import.meta.url),
);

/**
 * The spec is validated against spec/room.schema.json in CI (pnpm validate:spec),
 * so here it is only parsed.
 */
export function loadRoomSpec(path = process.env.ROOM_SPEC_PATH ?? DEFAULT_SPEC_PATH): RoomSpec {
  return JSON.parse(readFileSync(path, "utf8")) as RoomSpec;
}
