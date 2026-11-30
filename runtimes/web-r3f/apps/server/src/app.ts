import { defineRoom, defineServer } from "@colyseus/core";
import { monitor } from "@colyseus/monitor";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { ROOM_NAME } from "@teahouse/shared";
import { TeaHouseRoom } from "./rooms/TeaHouseRoom.js";

export function createServer() {
  return defineServer({
    rooms: {
      [ROOM_NAME]: defineRoom(TeaHouseRoom),
    },
    transport: new WebSocketTransport(),
    greet: false,
    express: (app) => {
      app.get("/health", (_req, res) => {
        res.json({ status: "ok" });
      });
      // The monitor shows every room and player and has no auth, so only in dev.
      if (process.env.NODE_ENV !== "production") {
        app.use("/colyseus", monitor());
      }
    },
  });
}
